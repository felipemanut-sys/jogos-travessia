// Grid Zero 2.0 — Utilitários e motor de áudio WebAudio

export const $ = (id) => document.getElementById(id);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function showToast(msg, ms = 2800) {
  const el = $('toastBox');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), ms);
}

export function formatLapTime(sec) {
  if (!isFinite(sec) || sec <= 0) return '--:--.-';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function formatLapMs(ms) {
  if (!isFinite(ms) || ms <= 0) return '--:--.---';
  const totalSec = ms / 1000;
  const m = Math.floor(totalSec / 60);
  const s = totalSec - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

export const audio = {
  ctx: null,
  muted: false,
  engineOsc1: null,
  engineOsc2: null,
  engineSub: null,
  engineFilter: null,
  engineGain: null,
  noiseFilter: null,
  noiseGain: null,
  screechFilter: null,
  screechGain: null,
  curbOsc: null,
  curbGain: null,
  rainGain: null,

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      const gSub = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const master = this.ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      sub.type = 'sine';
      osc1.frequency.value = 78;
      osc2.frequency.value = 117;
      sub.frequency.value = 39;

      g1.gain.value = 0.56;
      g2.gain.value = 0.14;
      gSub.gain.value = 0.52;

      filter.type = 'lowpass';
      filter.frequency.value = 360;
      filter.Q.value = 0.85;
      master.gain.value = 0;

      osc1.connect(g1); osc2.connect(g2); sub.connect(gSub);
      g1.connect(filter); g2.connect(filter); gSub.connect(filter);
      filter.connect(master); master.connect(this.ctx.destination);
      osc1.start(); osc2.start(); sub.start();

      const bufLen = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) ch[i] = (Math.random() * 2 - 1) * 0.5;

      const makeNoise = (type, freq, q) => {
        const src = this.ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const flt = this.ctx.createBiquadFilter();
        flt.type = type;
        flt.frequency.value = freq;
        flt.Q.value = q;
        const gn = this.ctx.createGain();
        gn.gain.value = 0;
        src.connect(flt); flt.connect(gn); gn.connect(this.ctx.destination);
        src.start();
        return { flt, gn };
      };

      const ex = makeNoise('bandpass', 500, 1.2);
      const sc = makeNoise('bandpass', 1800, 4.0);
      const rn = makeNoise('lowpass', 1200, 0.7);

      const curbOsc = this.ctx.createOscillator();
      const curbGain = this.ctx.createGain();
      curbOsc.type = 'triangle';
      curbOsc.frequency.value = 46;
      curbGain.gain.value = 0;
      curbOsc.connect(curbGain);
      curbGain.connect(this.ctx.destination);
      curbOsc.start();

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineSub = sub;
      this.engineFilter = filter;
      this.engineGain = master;
      this.noiseFilter = ex.flt;
      this.noiseGain = ex.gn;
      this.screechFilter = sc.flt;
      this.screechGain = sc.gn;
      this.rainGain = rn.gn;
      this.curbOsc = curbOsc;
      this.curbGain = curbGain;
    } catch (e) {}
  },

  updateEngine(speedRatio, active, drsOpen = false, extra = {}) {
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.noiseGain) this.noiseGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.curbGain) this.curbGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.rainGain) this.rainGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const r = clamp(speedRatio, 0, 1.18);
    // Warm, rich F1-like pitch curve without harsh shrill highs at top speed
    const baseFreq = 68 + Math.pow(r, 0.88) * 215 + (drsOpen ? 18 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.045);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.498, now, 0.045);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(280 + r * 720 + (drsOpen ? 220 : 0), now, 0.05);
    this.engineGain.gain.setTargetAtTime(0.055 + r * 0.075, now, 0.05);

    if (this.noiseGain && this.noiseFilter) {
      this.noiseFilter.frequency.setTargetAtTime(380 + r * 980 + (drsOpen ? 460 : 0), now, 0.06);
      this.noiseGain.gain.setTargetAtTime((drsOpen ? 0.055 : 0.012) + r * 0.022, now, 0.06);
    }

    if (this.screechGain && this.screechFilter) {
      const slip = extra.slip || 0;
      const screech = (extra.braking && r > 0.35 ? 0.025 : 0) + clamp((slip - 38) / 90, 0, 0.05);
      this.screechFilter.frequency.setTargetAtTime(1400 + r * 620, now, 0.04);
      this.screechGain.gain.setTargetAtTime(screech, now, 0.04);
    }

    if (this.curbGain) {
      this.curbGain.gain.setTargetAtTime(extra.onCurb && r > 0.25 ? 0.045 : 0, now, 0.03);
    }

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime((extra.wetness || 0) * 0.032, now, 0.12);
    }
  },

  beep(freq = 640, dur = 0.09, vol = 0.07) {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gn = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gn.gain.setValueAtTime(vol, now);
      gn.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gn); gn.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch (e) {}
  },

  wheelGun() {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      [0, 0.36, 0.85, 1.25].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const gn = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now + offset);
        osc.frequency.linearRampToValueAtTime(980, now + offset + 0.09);
        osc.frequency.linearRampToValueAtTime(420, now + offset + 0.18);
        gn.gain.setValueAtTime(0.04, now + offset);
        gn.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
        osc.connect(gn); gn.connect(this.ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.22);
      });
    } catch (e) {}
  }
};
