// Entry point: game loop, screens, input wiring, screenshot staging via ?shot=.
import { VIEW, STEP, WORLD } from './config.js';
import { createWorld, stepWorld, startExpedition, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_OVER, EVENT_SCAN, EVENT_FOUND, EVENT_DOCK, EVENT_HIT, EVENT_WIN, EVENT_OVER } from './world.js';
import { renderWorld } from './render.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = createWorld(20261204);
const input = createInput(canvas);
const sound = createSound();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let shotMode = false;
if (shot) {
  shotMode = true;
  stageShot(shot, world);
  // Draw on the next animation frame (after layout settles) and again on any resize:
  // resizing the canvas clears it, so a single draw at module time can be wiped.
  const drawShot = () => renderWorld(ctx, world, shot === 'title' ? 2.5 : 12);
  drawShot();
  requestAnimationFrame(drawShot);
  window.addEventListener('resize', () => { fitCanvas(); drawShot(); });
  window.__shotReady = true;
  status.textContent = `Astral Surveyor screenshot scene: ${shot}.`;
} else {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') sound.toggleMute();
  });
}

let last = performance.now();
let acc = 0;
let thrustSoundT = 0;

function frame(now) {
  if (shotMode) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  const t = now / 1000;

  if (input.launchQueued) {
    input.launchQueued = false;
    if (world.screen === SCREEN_TITLE) {
      startExpedition(world);
      status.textContent = 'Expedition launched. Chart all 6 wonders, then return to Beaconhome.';
    }
  }
  if (input.restartQueued) {
    input.restartQueued = false;
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) {
      startExpedition(world);
    }
  }
  // Click sets a waypoint on the map (converts screen point back through the camera).
  if (input.click) {
    const click = input.click;
    input.click = null;
    if (world.screen === SCREEN_PLAY) {
      const camX = Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, world.ship.x)) - VIEW.width / 2;
      const camY = Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, world.ship.y)) - VIEW.height / 2;
      world.waypoint = { x: click.x + camX, y: click.y + camY };
    }
  }

  while (acc >= STEP) {
    acc -= STEP;
    if (world.screen === SCREEN_PLAY) {
      const scan = input.scanQueued;
      input.scanQueued = false;
      const events = stepWorld(world, input.direction(), scan, STEP);
      if (events & EVENT_SCAN) sound.scan();
      if (events & EVENT_FOUND) sound.found();
      if (events & EVENT_DOCK) sound.dock();
      if (events & EVENT_HIT) sound.hit();
      if (events & EVENT_WIN) sound.win();
      if (events & EVENT_OVER) status.textContent = 'Expedition ended. Press R to try again.';
      if (world.ship.thrusting) {
        thrustSoundT -= STEP;
        if (thrustSoundT <= 0) {
          sound.thrust();
          thrustSoundT = 0.14;
        }
      }
    }
  }
  renderWorld(ctx, world, t);
  requestAnimationFrame(frame);
}
if (!shotMode) requestAnimationFrame(frame);
