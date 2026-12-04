// World constants and the Veil Reach itself: every planet, wonder and rule number in one place.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1700 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 260,
  turn: 0, // thrust is directional (WASD), the ship points along its velocity
  drag: 0.35,
  maxSpeed: 340,
  fuelBurn: 6, // fuel per second while thrusting
  scanCost: 3,
  scanRange: 330,
  dockRange: 74,
  dockSpeed: 60,
};

export const MISSION = {
  timeLimit: 480, // seconds of mission time
  startFuel: 100,
  maxFuel: 100,
  maxHull: 100,
  wondersToWin: 6,
  asteroidDamage: 14,
};

// Planets: name, position, radius, palette, blurb shown when docked. Colours are chosen so each
// world reads as a different place in one frame.
export const PLANETS = [
  { id: 'beaconhome', name: 'BEACONHOME', x: 300, y: 850, r: 52, base: '#3f7fbf', band: '#7fb2e5', ring: false, kind: 'station', note: 'Home station. Hull repaired, tanks filled.' },
  { id: 'emberfall', name: 'EMBERFALL', x: 820, y: 380, r: 46, base: '#c33d1e', band: '#ff8a3d', ring: false, kind: 'lava', note: 'Magma seas under a cracked crust.' },
  { id: 'tideglass', name: 'TIDEGLASS', x: 1180, y: 1080, r: 58, base: '#1e7fa8', band: '#59c2d8', ring: false, kind: 'ocean', note: 'One endless ocean, no land at all.' },
  { id: 'varkesh', name: 'VARKESH', x: 1750, y: 420, r: 72, base: '#b98a3e', band: '#e8c078', ring: true, kind: 'giant', note: 'Ringed gas giant. Storms wider than worlds.' },
  { id: 'hollowspire', name: 'HOLLOWSPIRE', x: 2050, y: 1150, r: 50, base: '#8fb7c9', band: '#e8f4f8', ring: false, kind: 'ice', note: 'Ice spires sing in the wind.' },
  { id: 'cinderbloom', name: 'CINDERBLOOM', x: 2350, y: 700, r: 44, base: '#7a4a9e', band: '#c98ae0', ring: false, kind: 'spore', note: 'Glowing spores drift for kilometres.' },
  { id: 'duskharbour', name: 'DUSKHARBOUR', x: 1450, y: 700, r: 40, base: '#4a6b4f', band: '#9ec98a', ring: false, kind: 'jungle', note: 'Twilight forests under a dim sun.' },
];

// Hidden wonders: found only by scanning near them. Each one changes the next move — the log
// tells you where the next lead points.
export const WONDERS = [
  { id: 'choir', name: 'THE CHOIR RELIC', x: 640, y: 1250, hint: 'A signal hums near Tideglass, low and patient.' },
  { id: 'garden', name: 'THE GLASS GARDEN', x: 1010, y: 620, hint: 'Something glints between Emberfall and Duskharbour.' },
  { id: 'ark', name: 'THE SLEEPER ARK', x: 1620, y: 900, hint: 'A cold hull drifts in the dark heart of the Reach.' },
  { id: 'well', name: 'THE SINGING WELL', x: 1980, y: 640, hint: 'Varkesh rings with a note no storm should make.' },
  { id: 'spire', name: 'THE FIRST SPIRE', x: 2280, y: 1420, hint: 'Hollowspire hides a tower older than its ice.' },
  { id: 'bloom', name: 'THE BLOOM HEART', x: 2490, y: 980, hint: 'Cinderbloom keeps one bright secret close.' },
];

export const ASTEROID_COUNT = 26;
export const STAR_COUNT = 260;
