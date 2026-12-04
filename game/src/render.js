// Everything the player sees: starfield, nebulae, planets, ship, scan pulse, HUD, log and screens.
// All drawing is canvas 2D; the camera follows the ship across the world.
import { VIEW, WORLD, SHIP, MISSION } from './config.js';
import { wondersFound, timeLeftText, SCREEN_TITLE, SCREEN_WIN, SCREEN_OVER } from './world.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';
const MONO = '"Courier New", monospace';

function cameraFor(world) {
  const cx = Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, world.ship.x));
  const cy = Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, world.ship.y));
  return { x: cx - VIEW.width / 2, y: cy - VIEW.height / 2 };
}

function drawStars(ctx, world, cam, t) {
  for (const s of world.stars) {
    const sx = s.x - cam.x, sy = s.y - cam.y;
    if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
    const a = 0.45 + 0.4 * Math.sin(t * 1.5 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function nebula(ctx, x, y, r, c1, c2) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawNebulae(ctx, cam) {
  nebula(ctx, 900 - cam.x, 500 - cam.y, 420, 'rgba(90,40,140,0.20)', 'rgba(90,40,140,0)');
  nebula(ctx, 1900 - cam.x, 1250 - cam.y, 460, 'rgba(20,90,120,0.18)', 'rgba(20,90,120,0)');
  nebula(ctx, 400 - cam.x, 1400 - cam.y, 360, 'rgba(160,60,40,0.12)', 'rgba(160,60,40,0)');
}

function drawPlanet(ctx, p, cam, t) {
  const x = p.x - cam.x, y = p.y - cam.y;
  if (x < -p.r - 140 || x > VIEW.width + p.r + 140 || y < -p.r - 140 || y > VIEW.height + p.r + 140) return;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, p.r * 0.8, x, y, p.r * 1.5);
  glow.addColorStop(0, p.base + '44');
  glow.addColorStop(1, p.base + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, p.r * 1.5, 0, Math.PI * 2);
  ctx.fill();
  if (p.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232,192,120,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,192,120,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.95, p.r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Body with bands.
  const body = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.4, p.r * 0.15, x, y, p.r);
  body.addColorStop(0, p.band);
  body.addColorStop(0.55, p.base);
  body.addColorStop(1, '#0a0d18');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = p.band;
  for (let i = -2; i <= 2; i += 1) {
    const by = y + i * p.r * 0.38 + Math.sin(t * 0.4 + i) * 3;
    ctx.fillRect(x - p.r, by - p.r * 0.09, p.r * 2, p.r * 0.18);
  }
  ctx.globalAlpha = 1;
  // Night shadow on one side.
  const shade = ctx.createLinearGradient(x - p.r, y, x + p.r, y);
  shade.addColorStop(0, 'rgba(0,0,10,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
  ctx.restore();
  if (p.kind === 'station') {
    // Home station: docking ring and blinking beacon.
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, p.r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = Math.sin(t * 4) > 0 ? '#ffd76a' : '#8a6a20';
    ctx.beginPath();
    ctx.arc(x, y - p.r - 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Label, unless it would hide under the HUD bar.
  if (y + p.r + 47 < 74) return;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(230,238,255,0.95)';
  ctx.fillText(p.name, x, y + p.r + 30);
  ctx.font = `12px ${MONO}`;
  ctx.fillStyle = 'rgba(160,180,220,0.8)';
  ctx.fillText(p.kind.toUpperCase(), x, y + p.r + 47);
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#8a7f74';
  ctx.strokeStyle = '#5d554e';
  for (const a of world.asteroids) {
    const x = a.x - cam.x, y = a.y - cam.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = a.r * (0.8 + 0.25 * Math.sin(i * 2.7 + a.r));
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawWonders(ctx, world, cam, t) {
  for (const w of world.wonders) {
    if (!w.found) continue;
    const x = w.x - cam.x, y = w.y - cam.y;
    if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
    const pulse = 0.6 + 0.4 * Math.sin(t * 3);
    ctx.strokeStyle = `rgba(255,215,106,${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 16 + 4 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(w.name, x, y - 26);
  }
}

function drawShip(ctx, world, cam, t) {
  const s = world.ship;
  const x = s.x - cam.x, y = s.y - cam.y;
  // Exhaust flame while thrusting.
  if (s.thrusting) {
    const fl = 16 + Math.random() * 12;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s.angle);
    const g = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
    g.addColorStop(0, 'rgba(255,200,80,0.95)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The survey ship: a long dart silhouette with twin wings and a gold stripe.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle + Math.PI / 2);
  ctx.fillStyle = '#e8eef7';
  ctx.strokeStyle = '#8fa3c0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(7, 8);
  ctx.lineTo(16, 14);
  ctx.lineTo(6, 12);
  ctx.lineTo(0, 8);
  ctx.lineTo(-6, 12);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(-2, -12, 4, 14);
  ctx.fillStyle = '#59c2d8';
  ctx.beginPath();
  ctx.arc(0, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scan pulse.
  if (world.scanPulse) {
    const p = world.scanPulse;
    ctx.strokeStyle = `rgba(120,220,255,${Math.max(0, 1 - p.r / p.max)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Waypoint marker.
  if (world.waypoint) {
    const wx = world.waypoint.x - cam.x, wy = world.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(255,215,106,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx - 10, wy);
    ctx.lineTo(wx + 10, wy);
    ctx.moveTo(wx, wy - 10);
    ctx.lineTo(wx, wy + 10);
    ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(8,12,24,0.72)';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 24);
  ctx.strokeStyle = 'rgba(140,170,220,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 6, y - 6, w + 12, h + 24);
  ctx.fillStyle = '#101828';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText(label, x, y + h + 14);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y + h + 14);
}

function drawHud(ctx, world) {
  const found = wondersFound(world);
  // Top bar.
  ctx.fillStyle = 'rgba(5,8,18,0.78)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.strokeStyle = 'rgba(140,170,220,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW.width, 64);
  ctx.stroke();
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('ASTRAL SURVEYOR', 16, 26);
  ctx.font = `12px ${MONO}`;
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('EXPEDITION TO THE VEIL REACH', 16, 46);
  bar(ctx, 330, 14, 150, 12, world.fuel / MISSION.maxFuel, world.fuel > 25 ? '#59c2d8' : '#e05a3d', 'FUEL', `${Math.round(world.fuel)}%`);
  bar(ctx, 510, 14, 150, 12, world.hull / MISSION.maxHull, world.hull > 30 ? '#7ed07a' : '#e05a3d', 'HULL', `${Math.round(world.hull)}%`);
  ctx.font = `bold 16px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe9ff';
  ctx.fillText(`TIME ${timeLeftText(world)}`, 690, 30);
  ctx.fillText(`WONDERS ${found}/${MISSION.wondersToWin}`, 690, 50);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${world.score}`, VIEW.width - 16, 30);
  ctx.font = `12px ${MONO}`;
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('WASD thrust · SPACE scan · CLICK set waypoint', VIEW.width - 16, 50);

  // Discovery log, bottom-left.
  const logX = 16, logY = VIEW.height - 24 - world.log.length * 20 - 8;
  ctx.fillStyle = 'rgba(5,8,18,0.72)';
  ctx.fillRect(logX - 8, logY - 22, 470, world.log.length * 20 + 30);
  ctx.strokeStyle = 'rgba(140,170,220,0.4)';
  ctx.strokeRect(logX - 8, logY - 22, 470, world.log.length * 20 + 30);
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('EXPEDITION LOG', logX, logY - 6);
  ctx.font = `13px ${MONO}`;
  world.log.forEach((entry, i) => {
    ctx.fillStyle = i === world.log.length - 1 ? '#ffffff' : '#a9bcd9';
    const line = entry.text.length > 56 ? `${entry.text.slice(0, 55)}…` : entry.text;
    ctx.fillText(`› ${line}`, logX, logY + 14 + i * 20);
  });

  drawMinimap(ctx, world);
}

function drawMinimap(ctx, world) {
  const mw = 190, mh = 124, mx = VIEW.width - mw - 16, my = VIEW.height - mh - 16;
  ctx.fillStyle = 'rgba(5,8,18,0.78)';
  ctx.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
  ctx.strokeStyle = 'rgba(140,170,220,0.5)';
  ctx.strokeRect(mx - 6, my - 6, mw + 12, mh + 12);
  const sx = mw / WORLD.width, sy = mh / WORLD.height;
  for (const p of world.planets) {
    ctx.fillStyle = p.base;
    ctx.beginPath();
    ctx.arc(mx + p.x * sx, my + p.y * sy, Math.max(3, p.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const w of world.wonders) {
    if (!w.found) continue;
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(mx + w.x * sx - 2, my + w.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.strokeRect(mx + (world.ship.x - VIEW.width / 2) * sx, my + (world.ship.y - VIEW.height / 2) * sy, VIEW.width * sx, VIEW.height * sy);
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('VEIL REACH — CHART', mx, my - 10);
}

function drawBanner(ctx, world) {
  if (!world.foundFlash) return;
  const f = world.foundFlash;
  const a = Math.min(1, f.t);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(5,8,18,0.85)';
  ctx.fillRect(VIEW.width / 2 - 300, 84, 600, 64);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW.width / 2 - 300, 84, 600, 64);
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('★ WONDER DISCOVERED ★', VIEW.width / 2, 108);
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(f.name, VIEW.width / 2, 136);
  ctx.globalAlpha = 1;
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3,5,12,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `bold 54px ${FONT}`;
  ctx.fillText(title, VIEW.width / 2, 190);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#dfe9ff';
  let y = 250;
  for (const line of lines) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 34;
  }
}

export function renderWorld(ctx, world, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#070b1a');
  g.addColorStop(1, '#03040a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = cameraFor(world);
  drawNebulae(ctx, cam);
  drawStars(ctx, world, cam, t);
  for (const p of world.planets) drawPlanet(ctx, p, cam, t);
  drawAsteroids(ctx, world, cam);
  drawWonders(ctx, world, cam, t);
  drawShip(ctx, world, cam, t);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === SCREEN_TITLE) {
    overlay(ctx, 'ASTRAL SURVEYOR', [
      'Expedition to the Veil Reach',
      'Fly with WASD · SPACE scans for hidden wonders · Dock at planets to refuel',
      'Chart all 6 wonders, then return to Beaconhome before the clock runs out.',
      '',
      'Press ENTER or click to launch',
    ], '#ffd76a');
  } else if (world.screen === SCREEN_WIN) {
    overlay(ctx, 'EXPEDITION COMPLETE', [
      `All ${MISSION.wondersToWin} wonders charted — the Veil Reach is mapped.`,
      `Score ${world.score} · Fuel left ${Math.round(world.fuel)}% · Time to spare ${timeLeftText(world)}`,
      '',
      'Press R to fly again',
    ], '#7ed07a');
  } else if (world.screen === SCREEN_OVER) {
    overlay(ctx, 'EXPEDITION ENDED', [
      `Wonders charted: ${wondersFound(world)} of ${MISSION.wondersToWin} · Score ${world.score}`,
      'The Reach keeps its secrets — for now.',
      '',
      'Press R to try again',
    ], '#e05a3d');
  }
}
