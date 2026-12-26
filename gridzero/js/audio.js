// Grid Zero 2.0 — Utilitários e Motor de Áudio Dinâmico WebAudio (F1 Hybrid 8 Marchas)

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
  turboOsc: null,
  turboGain: null,
  engineFilter: null,
  engineGain: null,
  noiseFilter: null,
  noiseGain: null,
  screechFilter: null,
  screechGain: null,
  gravelFilter: null,
  gravelGain: null,
  curbOsc: null,
  curbGain: null,
  rainGain: null,
  _lastGear: 0,
  _lastShiftTime: 0,
  _smoothThrottle: 0,
  _smoothSpeed: 0,

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // 3-oscillator rich V6 hybrid core + subtle turbo/MGU-H whine
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const turbo = this.ctx.createOscillator();

      const g1 = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      const gSub = this.ctx.createGain();
      const gTurbo = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const master = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      sub.type = 'sine';
      turbo.type = 'sine';

      osc1.frequency.value = 65;
      osc2.frequency.value = 130;
      sub.frequency.value = 32.5;
      turbo.frequency.value = 320;

      g1.gain.value = 0.30;
      g2.gain.value = 0.45;
      gSub.gain.value = 0.50;
      gTurbo.gain.value = 0;

      filter.type = 'lowpass';
      filter.frequency.value = 320;
      filter.Q.value = 1.35;
      master.gain.value = 0;

      osc1.connect(g1); osc2.connect(g2); sub.connect(gSub);
      g1.connect(filter); g2.connect(filter); gSub.connect(filter);
      filter.connect(master); master.connect(this.ctx.destination);

      turbo.connect(gTurbo);
      gTurbo.connect(this.ctx.destination);

      osc1.start(); osc2.start(); sub.start(); turbo.start();

      // Reusable 2s white noise buffer for air/DRS, tire screech, gravel, rain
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

      const ex = makeNoise('bandpass', 340, 0.85);
      const sc = makeNoise('bandpass', 1480, 4.6);
      const gr = makeNoise('bandpass', 240, 1.4);
      const rn = makeNoise('highpass', 1800, 0.5);

      const curbOsc = this.ctx.createOscillator();
      const curbGain = this.ctx.createGain();
      curbOsc.type = 'triangle';
      curbOsc.frequency.value = 54;
      curbGain.gain.value = 0;
      curbOsc.connect(curbGain);
      curbGain.connect(this.ctx.destination);
      curbOsc.start();

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineSub = sub;
      this.turboOsc = turbo;
      this.turboGain = gTurbo;
      this.engineFilter = filter;
      this.engineGain = master;
      this.noiseFilter = ex.flt;
      this.noiseGain = ex.gn;
      this.screechFilter = sc.flt;
      this.screechGain = sc.gn;
      this.gravelFilter = gr.flt;
      this.gravelGain = gr.gn;
      this.rainGain = rn.gn;
      this.curbOsc = curbOsc;
      this.curbGain = curbGain;
    } catch (e) {}
  },

  _shiftPop(isUpshift) {
    if (!this.ctx || this.muted || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (now - this._lastShiftTime < 0.14) return;
    this._lastShiftTime = now;

    if (isUpshift) {
      // Crisp 35ms F1 ignition-cut dip on upshift
      this.engineGain.gain.setTargetAtTime(0.025, now, 0.008);
      // Subtle exhaust crackle
      try {
        const osc = this.ctx.createOscillator();
        const gn = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.045);
        gn.gain.setValueAtTime(0.055, now);
        gn.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gn); gn.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 0.055);
      } catch (e) {}
    } else {
      // Authentic F1 downshift throttle-blip bark!
      try {
        const osc = this.ctx.createOscillator();
        const gn = this.ctx.createGain();
        osc.type = 'sawtooth';
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 520;
        osc.frequency.setValueAtTime(185, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.075);
        gn.gain.setValueAtTime(0.048, now);
        gn.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(flt); flt.connect(gn); gn.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 0.085);
      } catch (e) {}
    }
  },

  updateEngine(speedRatio, active, drsOpen = false, extra = {}) {
    if (!this.ctx || !this.engineGain) return;
    if (this.ctx.state === 'suspended' && active && !this.muted) this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.noiseGain) this.noiseGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.gravelGain) this.gravelGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.curbGain) this.curbGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.rainGain) this.rainGain.gain.setTargetAtTime(0, now, 0.05);
      this._lastGear = 0;
      return;
    }

    const rawSr = clamp(speedRatio, 0, 1.08);
    this._smoothSpeed = lerp(this._smoothSpeed, rawSr, 0.28);
    const sr = this._smoothSpeed;

    const throttle = extra && typeof extra.throttle === 'number' ? clamp(extra.throttle, 0, 1) : (sr > 0.05 ? 1 : 0);
    const braking = Boolean(extra && extra.braking);
    this._smoothThrottle = lerp(this._smoothThrottle, throttle, throttle > this._smoothThrottle ? 0.28 : 0.16);
    const load = this._smoothThrottle;

    // 8 realistic F1 gears spanning 0 -> 1.08 so corners genuinely downshift through 7->6->5->4->3->2!
    const gearBreaks = [0, 0.13, 0.25, 0.37, 0.50, 0.63, 0.76, 0.89, 1.15];
    let gearIdx = 0;
    for (let i = 0; i < 8; i++) {
      if (sr >= gearBreaks[i]) gearIdx = i;
    }

    // Trigger upshift cut or downshift blip when gear changes
    if (sr > 0.12 && gearIdx !== this._lastGear) {
      if (gearIdx > this._lastGear && load > 0.3) this._shiftPop(true);
      else if (gearIdx < this._lastGear) this._shiftPop(false);
    }
    this._lastGear = gearIdx;

    const gStart = gearBreaks[gearIdx];
    const gEnd = gearBreaks[gearIdx + 1];
    const gearFrac = clamp((sr - gStart) / Math.max(0.01, gEnd - gStart), 0, 1);

    // RPM visibly drops when lifting off throttle or braking in corners!
    const idleRpm = 0.16;
    const baseRpm = sr < 0.03 ? idleRpm : (0.28 + gearFrac * 0.68);
    const loadOffset = load * 0.10 - (braking ? 0.08 : 0);
    const rpm = clamp(baseRpm + loadOffset, 0.14, 0.99);

    const topPurr = (sr > 0.95 && load > 0.5) ? Math.sin(now * 28) * 2.2 : 0;
    const baseFreq = 50 + gearIdx * 12 + rpm * 86 + (drsOpen ? 10 : 0) + topPurr;

    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.04);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.045);

    // Filter opens wide under throttle, closes warm & muffled when coasting/braking into corners
    const targetCutoff = 210 + rpm * 340 + load * 360 + (drsOpen ? 140 : 0) - (braking ? 110 : 0);
    this.engineFilter.frequency.setTargetAtTime(clamp(targetCutoff, 160, 1250), now, 0.055);

    // Volume reacts strongly to throttle load so lifting off or cornering is immediately audible
    const baseVol = 0.052 + rpm * 0.045 + load * 0.062;
    const finalVol = baseVol * (sr > 0.96 ? 0.9 : 1.0);
    this.engineGain.gain.setTargetAtTime(finalVol, now, 0.055);

    // Subtle F1 Turbo / MGU-H electric whine under load
    if (this.turboOsc && this.turboGain) {
      this.turboOsc.frequency.setTargetAtTime(340 + rpm * 620 + sr * 260, now, 0.06);
      this.turboGain.gain.setTargetAtTime(load * sr * 0.016, now, 0.08);
    }

    // Aerodynamic wind & DRS air rush
    if (this.noiseGain && this.noiseFilter) {
      this.noiseFilter.frequency.setTargetAtTime(drsOpen ? 820 : (200 + sr * 420), now, 0.07);
      this.noiseGain.gain.setTargetAtTime((0.008 + sr * sr * 0.026) + (drsOpen ? 0.028 : 0), now, 0.07);
    }

    // Tire screech on hard cornering slip or heavy braking
    if (this.screechGain && this.screechFilter) {
      const slipAmt = extra ? clamp(((extra.slip || 0) - 34) / 80, 0, 1) : 0;
      const brakeScreech = (braking && sr > 0.45) ? 0.32 : 0;
      const wet = extra ? clamp(extra.wetness ?? extra.rain ?? 0, 0, 1) : 0;
      const screechLvl = Math.max(slipAmt, brakeScreech) * (wet > 0.4 ? 0.4 : 1);
      this.screechFilter.frequency.setTargetAtTime(1350 + sr * 560, now, 0.04);
      this.screechGain.gain.setTargetAtTime(screechLvl * 0.048, now, 0.04);
    }

    // Gravel trap crunch
    if (this.gravelGain && this.gravelFilter) {
      const inGravel = Boolean(extra && extra.inGravel && sr > 0.08);
      this.gravelFilter.frequency.setTargetAtTime(180 + sr * 240, now, 0.05);
      this.gravelGain.gain.setTargetAtTime(inGravel ? 0.085 : 0, now, 0.04);
    }

    // Curb vibration rumble
    if (this.curbOsc && this.curbGain) {
      this.curbOsc.frequency.setTargetAtTime(44 + sr * 38, now, 0.035);
      this.curbGain.gain.setTargetAtTime(extra && extra.onCurb && sr > 0.18 ? 0.075 : 0, now, 0.03);
    }

    // Rain ambience
    if (this.rainGain) {
      const wet = extra ? clamp(extra.wetness ?? extra.rain ?? 0, 0, 1) : 0;
      this.rainGain.gain.setTargetAtTime(wet > 0.2 ? wet * 0.024 : 0, now, 0.25);
    }
  },

  drsWhoosh() {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gn = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
      gn.gain.setValueAtTime(0.05, now);
      gn.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gn); gn.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.17);
    } catch (e) {}
  },

  impact(strength = 0.5) {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const s = clamp(strength, 0.15, 1.0);
      const osc = this.ctx.createOscillator();
      const gn = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      gn.gain.setValueAtTime(0.16 * s, now);
      gn.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gn); gn.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.19);
    } catch (e) {}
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
      for (let i = 0; i < 4; i++) {
        const t0 = now + i * 0.24;
        const osc = this.ctx.createOscillator();
        const gn = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520 + i * 40, t0);
        osc.frequency.exponentialRampToValueAtTime(240, t0 + 0.14);
        gn.gain.setValueAtTime(0.055, t0);
        gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
        osc.connect(gn); gn.connect(this.ctx.destination);
        osc.start(t0); osc.stop(t0 + 0.16);
      }
    } catch (e) {}
  }
};
