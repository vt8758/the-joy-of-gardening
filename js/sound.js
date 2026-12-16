'use strict';
/* Small synthesised sounds and a slow, wandering tune. No audio files. */
const Sound = {
  on: true, ctx: null, next: 0, step: 0,
  wake() {
    if (!this.on) return;
    try {
      if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createGain(); this.out.gain.value = .5; this.out.connect(this.ctx.destination); }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  },
  set(on) { this.on = on; if (on) this.wake(); else if (this.ctx) this.ctx.suspend().catch(() => {}); },
  tone(f, at, len, vol, type = 'triangle', to) {
    const c = this.ctx; if (!c || !this.on || c.state !== 'running') return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .02);
  },
  hiss(len, vol, freq) {
    const c = this.ctx; if (!c || !this.on || c.state !== 'running') return;
    const n = Math.floor(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(this.out); s.start();
  },
  play(n) {
    const T = (...a) => this.tone(...a);
    ({
      water: () => { this.hiss(.34, .22, 2400); T(700, .02, .12, .05, 'sine', 1200); T(900, .12, .12, .05, 'sine', 1500); },
      weed: () => { this.hiss(.1, .3, 900); T(240, .03, .13, .2, 'triangle', 520); },
      plant: () => { T(330, 0, .12, .18); T(494, .08, .16, .16); },
      fill: () => { for (let i = 0; i < 5; i++) T(300 + i * 90, i * .07, .12, .09, 'sine', 500 + i * 120); },
      treat: () => { T(523, 0, .1, .14); T(659, .07, .12, .14); },
      care: () => { T(659, 0, .16, .16); T(784, .09, .16, .16); T(1047, .18, .28, .16); },
      hello: () => { T(880, 0, .12, .1, 'sine', 1180); T(990, .16, .14, .1, 'sine', 1320); },
      bloom: () => { T(784, 0, .2, .09, 'sine'); T(1175, .1, .34, .09, 'sine'); },
      rank: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, i * .1, .4, .16)); },
      no: () => { T(220, 0, .12, .13); T(185, .1, .16, .13); },
      tap: () => T(600, 0, .05, .08),
    })[n]?.();
  },
  tune(season) {
    const c = this.ctx; if (!c || !this.on || c.state !== 'running' || c.currentTime < this.next) return;
    const root = [261.6, 293.7, 220, 246.9][season], scale = season === 3 ? [0, 3, 5, 7, 10] : season === 2 ? [0, 2, 3, 7, 9] : [0, 2, 4, 7, 9], hz = n => root * 2 ** ((scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
    this.step += Math.round(Math.random() * 4 - 2); this.step = Math.max(-2, Math.min(9, this.step));
    this.tone(hz(this.step), 0, 1.3, .045, 'triangle'); if (Math.random() < .3) this.tone(hz(this.step + 2), .02, 1.3, .03, 'sine'); if (Math.random() < .25) this.tone(hz(-5), 0, 2.4, .05, 'sine');
    this.next = c.currentTime + [.36, .36, .72, .72, 1.44][Math.floor(Math.random() * 5)] * (season === 3 ? 1.3 : 1);
  },
};
