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

      const ex = makeNoise('bandpass', 320, 0.9);
      const sc = makeNoise('bandpass', 1420, 5.0);
      const rn = makeNoise('highpass', 1800, 0.5);

      const curbOsc = this.ctx.createOscillator();
      const curbGain = this.ctx.createGain();
      curbOsc.type = 'triangle';
      curbOsc.frequency.value = 52;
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
    if (this.ctx.state === 'suspended' && active && !this.muted) this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.noiseGain) this.noiseGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.curbGain) this.curbGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.rainGain) this.rainGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const sr = clamp(speedRatio, 0, 1.12);
    const gearBreaks = [0, 0.14, 0.28, 0.43, 0.58, 0.73, 0.88, 1.16];
    let gearIdx = 0;
    for (let i = 0; i < 7; i++) {
      if (sr >= gearBreaks[i]) gearIdx = i;
    }
    const gStart = gearBreaks[gearIdx];
    const gEnd = gearBreaks[gearIdx + 1];
    const gearFrac = clamp((sr - gStart) / Math.max(0.01, gEnd - gStart), 0, 1);
    const rpm = clamp(0.28 + gearFrac * 0.68, 0.28, 0.96);

    // Gentle natural purr at top speed instead of a shrill static tone
    const topPurr = sr > 0.96 ? Math.sin(now * 26) * 2.5 : 0;
    const baseFreq = 58 + gearIdx * 13 + rpm * 74 + (drsOpen ? 9 : 0) + topPurr;
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.055);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.055);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.055);
    this.engineFilter.frequency.setTargetAtTime(260 + rpm * 340 + sr * 120, now, 0.07);
    const vol = (0.095 + rpm * 0.065) * (sr > 0.96 ? 0.88 : 1.0);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.07);

    if (this.noiseGain && this.noiseFilter) {
      this.noiseFilter.frequency.setTargetAtTime(drsOpen ? 760 : (220 + sr * 380), now, 0.08);
      this.noiseGain.gain.setTargetAtTime((0.012 + sr * 0.024) + (drsOpen ? 0.025 : 0), now, 0.08);
    }

    if (this.screechGain && this.screechFilter) {
      const slipAmt = extra ? clamp(((extra.slip || 0) - 38) / 85, 0, 1) : 0;
      const brakeScreech = (extra && extra.braking && sr > 0.55) ? 0.35 : 0;
      const wet = extra ? clamp(extra.wetness ?? extra.rain ?? 0, 0, 1) : 0;
      const screechLvl = Math.max(slipAmt, brakeScreech) * (wet > 0.4 ? 0.45 : 1);
      this.screechFilter.frequency.setTargetAtTime(1420 + sr * 520, now, 0.04);
      this.screechGain.gain.setTargetAtTime(screechLvl * 0.045, now, 0.04);
    }

    if (this.curbOsc && this.curbGain) {
      this.curbOsc.frequency.setTargetAtTime(42 + sr * 34, now, 0.04);
      this.curbGain.gain.setTargetAtTime(extra && extra.onCurb && sr > 0.2 ? 0.075 : 0, now, 0.03);
    }

    if (this.rainGain) {
      const wet = extra ? clamp(extra.wetness ?? extra.rain ?? 0, 0, 1) : 0;
      this.rainGain.gain.setTargetAtTime(wet > 0.2 ? wet * 0.024 : 0, now, 0.25);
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
