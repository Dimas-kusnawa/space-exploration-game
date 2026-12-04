// Tiny synthesized sound effects: no audio files, just WebAudio oscillators.
export function createSound() {
  let ctx = null;
  let muted = false;
  function audio() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
  return {
    toggleMute() { muted = !muted; return muted; },
    thrust() { tone(90, 0.12, 'sawtooth', 0.03, 60); },
    scan() { tone(880, 0.5, 'sine', 0.08, 1760); },
    found() {
      tone(523, 0.18, 'triangle', 0.1);
      setTimeout(() => tone(659, 0.18, 'triangle', 0.1), 120);
      setTimeout(() => tone(784, 0.4, 'triangle', 0.12), 240);
    },
    dock() { tone(440, 0.25, 'triangle', 0.08, 660); },
    hit() { tone(160, 0.25, 'square', 0.09, 60); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.1), i * 140));
    },
  };
}
