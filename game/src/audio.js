// Synthetic sounds only: short WebAudio oscillator envelopes, no audio files.
// The context is created on the first user gesture, so autoplay rules never block it.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    return context;
  }

  function tone(freq, start, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + start + duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, ctx.currentTime + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + duration + 0.05);
  }

  return {
    unlock() { ensure(); },
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
    click() { tone(660, 0, 0.06, 'triangle', 0.06); },
    plant() { tone(300, 0, 0.12, 'sine', 0.12, 180); tone(520, 0.07, 0.1, 'sine', 0.08); },
    water() { tone(900, 0, 0.22, 'sine', 0.07, 320); tone(1200, 0.05, 0.18, 'sine', 0.04, 500); },
    harvest() { tone(523, 0, 0.1, 'triangle', 0.12); tone(784, 0.08, 0.14, 'triangle', 0.12); },
    coin() { tone(988, 0, 0.09, 'square', 0.05); tone(1319, 0.08, 0.16, 'square', 0.05); },
    chime() { tone(523, 0, 0.25, 'sine', 0.1); tone(659, 0.12, 0.25, 'sine', 0.1); tone(784, 0.24, 0.4, 'sine', 0.1); },
    win() {
      tone(523, 0, 0.2, 'triangle', 0.12);
      tone(659, 0.15, 0.2, 'triangle', 0.12);
      tone(784, 0.3, 0.2, 'triangle', 0.12);
      tone(1047, 0.45, 0.45, 'triangle', 0.14);
    },
  };
}
