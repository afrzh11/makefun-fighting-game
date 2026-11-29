// Clash of Embers — synthesized sound effects.
// One clear job: every sound the game makes, built with the Web Audio API so
// the game ships no audio files and plays fully offline. Nothing here loads
// over the network; the context is created on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  // A short burst of filtered noise (the thud of a hit, the whoosh of a swing).
  noise(when, dur, freq, gain) {
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(when);
  }

  // A pitched blip (menu clicks, the round bell, the KO gong's body).
  tone(when, freq, dur, gain, type = 'sine') {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  play(name) {
    if (!this.enabled || !this.ensure()) return;
    const t = this.ctx.currentTime;
    if (name === 'jab') { this.noise(t, 0.08, 900, 0.5); this.tone(t, 220, 0.06, 0.25, 'square'); }
    else if (name === 'kick') { this.noise(t, 0.12, 500, 0.7); this.tone(t, 140, 0.1, 0.35, 'square'); }
    else if (name === 'block') { this.tone(t, 520, 0.07, 0.3, 'triangle'); this.noise(t, 0.05, 2400, 0.25); }
    else if (name === 'special') { this.noise(t, 0.3, 1600, 0.4); this.tone(t, 180, 0.28, 0.2, 'sawtooth'); }
    else if (name === 'jump') { this.tone(t, 320, 0.12, 0.12, 'sine'); }
    else if (name === 'bell') { this.tone(t, 880, 0.5, 0.4); this.tone(t, 1320, 0.4, 0.2); }
    else if (name === 'ko') { this.tone(t, 110, 0.9, 0.6, 'sawtooth'); this.tone(t, 55, 1.1, 0.5, 'sine'); this.noise(t, 0.4, 300, 0.5); }
    else if (name === 'click') { this.tone(t, 660, 0.05, 0.2, 'triangle'); }
    else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => this.tone(t + i * 0.12, f, 0.25, 0.3, 'triangle')); }
  }
}
