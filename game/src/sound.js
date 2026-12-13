// Lantern Tide sound: every noise is synthesized with WebAudio — no files,
// no network. A soft plucked-string loop under the water sounds.

export class PondAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.noteIndex = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = "sine", gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain = 0.15, filterFreq = 900, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.35, 0.12, 1400); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, big ? 0.3 : 0.16, big ? 700 : 1100); }
  nibble() { this.tone(620, 0.09, "sine", 0.08, 480); }
  bite() { this.tone(880, 0.16, "triangle", 0.22, 1320); this.tone(1320, 0.2, "triangle", 0.16, null, 0.08); }
  hookSet() { this.noise(0.18, 0.2, 1800); this.tone(240, 0.2, "triangle", 0.2, 420); }
  reelClick() { this.tone(1500 + Math.random() * 500, 0.03, "square", 0.03); }
  strain() { this.tone(140, 0.25, "sawtooth", 0.05, 110); }
  snap() { this.noise(0.12, 0.3, 2600); this.tone(900, 0.3, "triangle", 0.18, 220); }
  escape() { this.splash(true); this.tone(520, 0.4, "sine", 0.12, 260); }
  catchFanfare(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f, 0.35, "triangle", 0.18, null, i * 0.09));
    if (rarity >= 4) [1319, 1568].forEach((f, i) => this.tone(f, 0.5, "sine", 0.16, null, 0.38 + i * 0.12));
    this.splash(true);
  }
  coin() { this.tone(1568, 0.12, "square", 0.06); this.tone(2093, 0.22, "square", 0.06, null, 0.07); }
  uiClick() { this.tone(740, 0.06, "triangle", 0.08); }
  denied() { this.tone(220, 0.18, "square", 0.07, 180); }

  // Gentle pentatonic plucks, one note every couple of seconds.
  updateMusic(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 1.6 + Math.random() * 1.8;
    const scale = [262, 294, 330, 392, 440, 523, 587];
    const steps = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 2];
    const note = scale[steps[this.noteIndex % steps.length] % scale.length];
    this.noteIndex++;
    this.tone(note, 1.4, "triangle", 0.055);
    this.tone(note * 2, 0.9, "sine", 0.02);
  }
}
