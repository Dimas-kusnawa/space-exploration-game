// The expedition state: ship physics, fuel, hull, time, planets, wonders, asteroids and the log.
// Nothing here draws anything; render.js reads this state.
import { WORLD, SHIP, MISSION, PLANETS, WONDERS, ASTEROID_COUNT, STAR_COUNT, STEP } from './config.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

export const EVENT_SCAN = 1;
export const EVENT_FOUND = 2;
export const EVENT_DOCK = 4;
export const EVENT_HIT = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;

function makeStars(random) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({ x: random() * WORLD.width, y: random() * WORLD.height, r: 0.6 + random() * 1.7, tw: random() * Math.PI * 2 });
  }
  return stars;
}

function makeAsteroids(random) {
  const rocks = [];
  let guard = 0;
  while (rocks.length < ASTEROID_COUNT && guard < 4000) {
    guard += 1;
    const x = 200 + random() * (WORLD.width - 400);
    const y = 200 + random() * (WORLD.height - 400);
    let clear = true;
    for (const p of PLANETS) {
      const dx = x - p.x, dy = y - p.y;
      if (dx * dx + dy * dy < (p.r + 90) * (p.r + 90)) { clear = false; break; }
    }
    if (!clear) continue;
    const home = PLANETS[0];
    if ((x - home.x) ** 2 + (y - home.y) ** 2 < 200 * 200) continue;
    rocks.push({ x, y, r: 10 + random() * 14, vx: (random() - 0.5) * 22, vy: (random() - 0.5) * 22, rot: random() * Math.PI * 2, spin: (random() - 0.5) * 0.6 });
  }
  return rocks;
}

/** A fresh expedition, seeded so screenshots replay exactly. */
export function createWorld(seed = 20261204) {
  const random = mulberry32(seed);
  return {
    seed,
    screen: SCREEN_TITLE,
    time: 0,
    timeLeft: MISSION.timeLimit,
    fuel: MISSION.startFuel,
    hull: MISSION.maxHull,
    score: 0,
    ship: { x: 300, y: 760, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    planets: PLANETS.map((p) => ({ ...p })),
    wonders: WONDERS.map((w) => ({ ...w, found: false })),
    asteroids: makeAsteroids(random),
    stars: makeStars(random),
    log: [{ t: 0, text: 'Launched from Beaconhome. Chart 6 wonders, then come home.' }],
    scanPulse: null, // {x, y, r, max} expanding ring after a scan
    scanFlash: 0,
    foundFlash: null, // wonder just found, for the discovery banner
    dockedAt: null,
    waypoint: null, // {x, y} set by mouse click
    particles: [],
    message: '',
    messageT: 0,
    best: 0,
  };
}

export function wondersFound(world) {
  return world.wonders.filter((w) => w.found).length;
}

function addLog(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 9) world.log.shift();
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function timeLeftText(world) {
  return fmtTime(world.timeLeft);
}

/** Thrust in a direction: burns fuel, pushes the ship, leaves exhaust particles. */
function applyThrust(world, dx, dy, dt) {
  const ship = world.ship;
  if (world.fuel <= 0) return;
  const len = Math.hypot(dx, dy);
  if (len === 0) return;
  ship.vx += (dx / len) * SHIP.thrust * dt;
  ship.vy += (dy / len) * SHIP.thrust * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.angle = Math.atan2(dy, dx);
  ship.thrusting = true;
  world.fuel = Math.max(0, world.fuel - SHIP.fuelBurn * dt);
  for (let i = 0; i < 2; i += 1) {
    world.particles.push({
      x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      life: 0.35, max: 0.35, size: 3,
    });
  }
}

/** Fire the scanner: reveals any unfound wonder inside range and costs fuel. */
export function fireScan(world) {
  if (world.screen !== SCREEN_PLAY || world.fuel < SHIP.scanCost) return 0;
  world.fuel -= SHIP.scanCost;
  world.scanPulse = { x: world.ship.x, y: world.ship.y, r: 20, max: SHIP.scanRange };
  world.scanFlash = 0.5;
  let events = EVENT_SCAN;
  let foundAny = false;
  for (const w of world.wonders) {
    if (w.found) continue;
    const d = Math.hypot(w.x - world.ship.x, w.y - world.ship.y);
    if (d <= SHIP.scanRange) {
      w.found = true;
      foundAny = true;
      events |= EVENT_FOUND;
      world.score += 100;
      world.foundFlash = { name: w.name, t: 2.2 };
      addLog(world, `DISCOVERED ${w.name} — ${w.hint}`);
    }
  }
  if (!foundAny) addLog(world, 'Scan complete — nothing new in range. Push further out.');
  return events;
}

function nearestPlanet(world) {
  let best = null, bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(world.ship.x - p.x, world.ship.y - p.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, dist: bestD };
}

/** One fixed step of the expedition. `input` is {x, y} thrust direction, `scan` fires the scanner. */
export function stepWorld(world, input, scan, dt = STEP) {
  if (world.screen !== SCREEN_PLAY) return 0;
  let events = 0;
  world.time += dt;
  world.timeLeft = Math.max(0, world.timeLeft - dt);
  const ship = world.ship;
  ship.thrusting = false;
  if (input.x !== 0 || input.y !== 0) applyThrust(world, input.x, input.y, dt);
  // Drift: velocity persists, drag only gently bleeds it off.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // World edge: bounce softly back in.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Planets: gravity is gentle, docking refuels and repairs when slow and close.
  for (const p of world.planets) {
    const dx = p.x - ship.x, dy = p.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > p.r + 4 && d < p.r + 260) {
      const pull = 26 * (1 - (d - p.r) / 260);
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
    if (d < p.r + ship.radius) {
      // Push out of the planet body.
      const nx = dx / (d || 1), ny = dy / (d || 1);
      ship.x = p.x - nx * (p.r + ship.radius);
      ship.y = p.y - ny * (p.r + ship.radius);
      const into = ship.vx * nx + ship.vy * ny;
      if (into > 0) { ship.vx -= nx * into * 1.4; ship.vy -= ny * into * 1.4; }
    }
  }
  const { planet, dist } = nearestPlanet(world);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (planet && dist < SHIP.dockRange && speed < SHIP.dockSpeed) {
    if (world.dockedAt !== planet.id) {
      world.dockedAt = planet.id;
      events |= EVENT_DOCK;
      world.fuel = MISSION.maxFuel;
      world.hull = MISSION.maxHull;
      world.score += 25;
      addLog(world, `Docked at ${planet.name} — tanks filled, hull patched.`);
    }
  } else if (world.dockedAt && dist > SHIP.dockRange + 30) {
    world.dockedAt = null;
  }

  // Asteroids drift and hurt on impact (with a short grace after each hit).
  world.hitGrace = Math.max(0, (world.hitGrace || 0) - dt);
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 0) a.x += WORLD.width;
    if (a.x > WORLD.width) a.x -= WORLD.width;
    if (a.y < 0) a.y += WORLD.height;
    if (a.y > WORLD.height) a.y -= WORLD.height;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.r + ship.radius && world.hitGrace <= 0) {
      world.hull = Math.max(0, world.hull - MISSION.asteroidDamage);
      world.hitGrace = 1.2;
      events |= EVENT_HIT;
      ship.vx += ((ship.x - a.x) / (d || 1)) * 160;
      ship.vy += ((ship.y - a.y) / (d || 1)) * 160;
      addLog(world, `Hull hit by debris — ${MISSION.asteroidDamage}% damage. Dock to repair.`);
      for (let i = 0; i < 10; i += 1) {
        world.particles.push({ x: ship.x, y: ship.y, vx: (Math.random() - 0.5) * 240, vy: (Math.random() - 0.5) * 240, life: 0.5, max: 0.5, size: 2 });
      }
    }
  }

  if (scan) events |= fireScan(world);

  // Scan pulse and flashes decay.
  if (world.scanPulse) {
    world.scanPulse.r += 900 * dt;
    if (world.scanPulse.r >= world.scanPulse.max) world.scanPulse = null;
  }
  world.scanFlash = Math.max(0, world.scanFlash - dt);
  if (world.foundFlash) {
    world.foundFlash.t -= dt;
    if (world.foundFlash.t <= 0) world.foundFlash = null;
  }
  if (world.messageT > 0) world.messageT -= dt;

  // Particles decay.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  // Win: all wonders charted and home again. Lose: hull gone, fuel gone adrift, or time out.
  if (wondersFound(world) >= MISSION.wondersToWin && world.dockedAt === 'beaconhome') {
    world.screen = SCREEN_WIN;
    world.score += Math.round(world.timeLeft) + Math.round(world.fuel);
    addLog(world, 'Expedition complete — all wonders charted. Beaconhome welcomes you home.');
    return events | EVENT_WIN;
  }
  if (world.hull <= 0) {
    world.screen = SCREEN_OVER;
    addLog(world, 'Hull lost. The Reach keeps its secrets — for now.');
    return events | EVENT_OVER;
  }
  if (world.timeLeft <= 0) {
    world.screen = SCREEN_OVER;
    addLog(world, 'Mission clock ran out. The expedition ends here.');
    return events | EVENT_OVER;
  }
  if (world.fuel <= 0 && speed < 8) {
    world.screen = SCREEN_OVER;
    addLog(world, 'Out of fuel, adrift in the dark. A rescue beacon is lit.');
    return events | EVENT_OVER;
  }
  return events;
}

/** Start a fresh run from the title screen. */
export function startExpedition(world) {
  const fresh = createWorld(world.seed);
  fresh.screen = SCREEN_PLAY;
  fresh.best = world.best;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
}
