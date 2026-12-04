// Screenshot scenes behind ?shot=title|play|scan|win. Each one plays the real rules forward from a
// fresh world, steered by a simple autopilot, so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { STEP, SHIP, PLANETS } from './config.js';
import { createWorld, stepWorld, startExpedition, wondersFound, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_OVER, EVENT_FOUND } from './world.js';

const SAMPLE = STEP;

/** Steer toward `target` with braking: desired speed grows with distance, so the ship slows to dock. */
function autopilot(world) {
  const ship = world.ship;
  let target = null;
  if (world.fuel < 32) {
    let best = null, bestD = Infinity;
    for (const p of world.planets) {
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    target = best;
  } else {
    const remaining = world.wonders.filter((w) => !w.found);
    if (remaining.length > 0) {
      let best = null, bestD = Infinity;
      for (const w of remaining) {
        const d = Math.hypot(w.x - ship.x, w.y - ship.y);
        if (d < bestD) { bestD = d; best = w; }
      }
      target = best;
    } else {
      target = PLANETS[0];
    }
  }
  const dx = target.x - ship.x, dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.min(200, dist * 0.55);
  const dvx = (dx / (dist || 1)) * want - ship.vx;
  const dvy = (dy / (dist || 1)) * want - ship.vy;
  const mag = Math.hypot(dvx, dvy);
  if (mag < 12) return { x: 0, y: 0 };
  return { x: dvx / mag, y: dvy / mag };
}

function runAutopilot(world, maxSeconds, stopWhen) {
  for (let i = 0; i < maxSeconds / SAMPLE; i += 1) {
    const ship = world.ship;
    let scan = false;
    const remaining = world.wonders.filter((w) => !w.found);
    for (const w of remaining) {
      if (Math.hypot(w.x - ship.x, w.y - ship.y) <= SHIP.scanRange * 0.85) { scan = true; break; }
    }
    const events = stepWorld(world, autopilot(world), scan, SAMPLE);
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) return events;
    if (stopWhen && stopWhen(events, world)) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: the opening screen over the Reach. play: mid-expedition, thrusting between worlds.
 * scan: the moment a scan lands on a wonder. win: the completed expedition.
 */
export function stageShot(name, world) {
  const fresh = createWorld(world.seed);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  if (name === 'title') {
    world.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  startExpedition(world);
  if (name === 'play') {
    // Mid-expedition: a couple of wonders found, deep in the Reach, still flying.
    runAutopilot(world, 20, () => wondersFound(world) >= 2);
    return SCREEN_PLAY;
  }
  if (name === 'scan') {
    runAutopilot(world, 240, (events) => (events & EVENT_FOUND) !== 0);
    // A few more steps so the scan ring is mid-expand and the banner is up.
    for (let i = 0; i < 9; i += 1) stepWorld(world, { x: 0, y: 0 }, false, SAMPLE);
    return SCREEN_PLAY;
  }
  // win: play the whole expedition to the end.
  runAutopilot(world, 470);
  return world.screen;
}
