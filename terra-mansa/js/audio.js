/* ============================================================================
   TERRA MANSA — Áudio Procedural Suave (Web Audio API, zero assets pesados)
   ============================================================================ */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, duration = 0.12, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBuild() {
    this.tone(330, 0.09, 'triangle', 0.09, 0);
    this.tone(494, 0.12, 'triangle', 0.07, 0.055);
  }

  playPlant() {
    this.tone(392, 0.08, 'sine', 0.07, 0);
    this.tone(523, 0.11, 'sine', 0.07, 0.05);
    this.tone(659, 0.14, 'sine', 0.05, 0.1);
  }

  playDemolish() {
    this.tone(180, 0.14, 'sawtooth', 0.05, 0);
    this.tone(125, 0.16, 'triangle', 0.06, 0.05);
  }

  playClick() {
    this.tone(540, 0.045, 'sine', 0.04, 0);
  }

  playError() {
    this.tone(220, 0.11, 'triangle', 0.06, 0);
    this.tone(185, 0.14, 'triangle', 0.06, 0.08);
  }

  playSynergy() {
    this.tone(523.25, 0.14, 'sine', 0.065, 0);
    this.tone(659.25, 0.16, 'sine', 0.06, 0.045);
    this.tone(783.99, 0.22, 'triangle', 0.055, 0.09);
  }

  playMilestone() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.08, i * 0.09));
  }
}
