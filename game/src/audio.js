// All sound is synthesised with WebAudio: no audio files, no network. Each
// effect is a short envelope over an oscillator, or filtered noise for water.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, freq, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() { tone(660, 0.06, 'triangle', 0.25); },
    till() { noise(0.18, 0.5, 900); tone(180, 0.12, 'sine', 0.3, 0, 120); },
    plant() { tone(520, 0.09, 'sine', 0.35, 0, 760); tone(780, 0.12, 'sine', 0.25, 0.07); },
    water() { noise(0.45, 0.4, 2400); tone(300, 0.3, 'sine', 0.12, 0.05, 520); },
    spray() { noise(0.22, 0.45, 3800); },
    fertilize() { tone(440, 0.1, 'triangle', 0.3); tone(660, 0.14, 'triangle', 0.3, 0.08); },
    harvest() { tone(523, 0.12, 'triangle', 0.35); tone(659, 0.12, 'triangle', 0.35, 0.09); tone(784, 0.2, 'triangle', 0.35, 0.18); },
    coin() { tone(988, 0.1, 'square', 0.16); tone(1319, 0.22, 'square', 0.16, 0.08); },
    error() { tone(160, 0.18, 'sawtooth', 0.25, 0, 110); },
    pest() { tone(220, 0.12, 'sawtooth', 0.2, 0, 330); tone(220, 0.12, 'sawtooth', 0.2, 0.14, 330); },
    day() { tone(392, 0.14, 'triangle', 0.3); tone(523, 0.14, 'triangle', 0.3, 0.12); tone(659, 0.24, 'triangle', 0.3, 0.24); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.35, i * 0.13)); },
  };
}
