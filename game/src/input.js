// Keyboard and mouse input: thrust keys, scan, launch/restart, click-to-set-waypoint.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    waypoint: null,
    scanQueued: false,
    launchQueued: false,
    restartQueued: false,
    /** Thrust direction from the held keys, -1..1 on each axis. */
    direction() {
      let x = 0, y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      return { x, y };
    },
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') { input.scanQueued = true; event.preventDefault(); }
    if (event.code === 'Enter') input.launchQueued = true;
    if (event.code === 'KeyR') input.restartQueued = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    input.launchQueued = true;
  });
  return input;
}
