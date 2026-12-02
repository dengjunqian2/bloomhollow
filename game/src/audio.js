// Every sound is synthesised with the Web Audio API: no audio files.
// The context is created on the first key press or click, never before,
// and M mutes the master gain.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let lastWaterTick = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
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

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx || !master) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ctx || !master) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    plant() {
      if (!ensure()) return;
      tone(520, 0.12, 'sine', 0.25, 0, 780);
      tone(780, 0.1, 'sine', 0.15, 0.06);
    },
    waterTick(now) {
      if (!ensure()) return;
      if (now - lastWaterTick < 0.18) return;
      lastWaterTick = now;
      noise(0.12, 0.08, 2400 + Math.random() * 1200);
      tone(900 + Math.random() * 500, 0.08, 'sine', 0.05, 0, 1400);
    },
    harvest() {
      if (!ensure()) return;
      tone(660, 0.12, 'sine', 0.22);
      tone(880, 0.14, 'sine', 0.22, 0.08);
      tone(1320, 0.18, 'sine', 0.15, 0.16);
    },
    coin() {
      if (!ensure()) return;
      tone(1567, 0.09, 'triangle', 0.2);
      tone(2093, 0.16, 'triangle', 0.18, 0.07);
    },
    buy() {
      if (!ensure()) return;
      tone(880, 0.1, 'triangle', 0.18);
      tone(1174, 0.14, 'triangle', 0.16, 0.06);
    },
    buzz() {
      if (!ensure()) return;
      tone(180, 0.25, 'sawtooth', 0.06, 0, 140);
    },
    rustle() {
      if (!ensure()) return;
      noise(0.22, 0.14, 900);
    },
    shoo() {
      if (!ensure()) return;
      noise(0.15, 0.1, 3000);
      tone(700, 0.1, 'sine', 0.12, 0.05, 1100);
    },
    dawn() {
      if (!ensure()) return;
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => tone(f, 0.35, 'sine', 0.16, i * 0.12));
    },
    win() {
      if (!ensure()) return;
      const notes = [523, 659, 784, 1046, 784, 1046, 1318];
      notes.forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.13));
    },
    lose() {
      if (!ensure()) return;
      const notes = [392, 370, 349, 311];
      notes.forEach((f, i) => tone(f, 0.4, 'sine', 0.16, i * 0.18));
    },
    refill() {
      if (!ensure()) return;
      tone(440, 0.15, 'sine', 0.12, 0, 880);
    },
    // Gentle birdsong: a few quick chirps, Spring only, subtle.
    birdsong() {
      if (!ensure() || muted) return;
      const base = 2200 + Math.random() * 800;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        tone(base + Math.random() * 400, 0.07, 'sine', 0.045, i * 0.09, base * 1.2);
      }
    },
    // Soft crickets: a short high trill, Summer only, very quiet.
    cricket() {
      if (!ensure() || muted) return;
      const f = 4200 + Math.random() * 300;
      for (let i = 0; i < 3; i++) tone(f, 0.03, 'sine', 0.025, i * 0.05);
    },
  };
}
