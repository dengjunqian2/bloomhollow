// All sound is synthesised with the Web Audio API — no audio files.
// The context is created on the player's first gesture (key or click) and
// stays silent until then. M toggles mute.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambientTimer = null;
  let ambientKind = null; // 'spring' | 'summer' | null

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.25, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.15, when = 0, filterFreq = 1200) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const api = {
    ensure,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    plant() { tone(520, 0.12, 'sine', 0.3); tone(780, 0.1, 'sine', 0.18, 0.05); },
    water() { noise(0.18, 0.1, 0, 2400); tone(900, 0.15, 'sine', 0.05, 0, 1400); },
    harvest() { tone(660, 0.12, 'sine', 0.28); tone(880, 0.14, 'sine', 0.28, 0.07); tone(1320, 0.2, 'sine', 0.2, 0.14); },
    coin() { tone(1240, 0.08, 'triangle', 0.25); tone(1560, 0.18, 'triangle', 0.25, 0.06); },
    buzz() { tone(180, 0.25, 'sawtooth', 0.1, 0, 90); },
    rustle() { noise(0.22, 0.18, 0, 900); },
    shoo() { tone(300, 0.12, 'square', 0.08, 0, 520); },
    dawn() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.2, i * 0.09)); },
    win() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.25, i * 0.11)); },
    lose() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.5, 'sine', 0.2, i * 0.16)); },
    click() { tone(700, 0.06, 'sine', 0.15); },
    refill() { tone(440, 0.15, 'sine', 0.15, 0, 880); },
    golden() { tone(880, 0.15, 'sine', 0.22); tone(1175, 0.2, 'sine', 0.22, 0.08); tone(1568, 0.3, 'sine', 0.18, 0.16); },

    // Gentle ambient life: a birdsong-like arpeggio in Spring, soft
    // crickets in Summer. Quiet, and it stops when muted or out of season.
    setAmbient(kind) {
      if (kind === ambientKind) return;
      ambientKind = kind;
      if (ambientTimer) { clearInterval(ambientTimer); ambientTimer = null; }
      if (!kind) return;
      ambientTimer = setInterval(() => {
        if (!ctx || muted || ctx.state !== 'running') return;
        if (kind === 'spring') {
          const base = 1800 + Math.random() * 900;
          const n = 3 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) {
            tone(base + (Math.random() * 500 - 150), 0.09, 'sine', 0.035, i * 0.09);
          }
        } else if (kind === 'summer') {
          for (let i = 0; i < 5; i++) {
            tone(4200 + Math.random() * 300, 0.05, 'sine', 0.018, i * 0.07);
          }
        }
      }, kind === 'spring' ? 4200 : 2600);
    },
  };
  return api;
}
