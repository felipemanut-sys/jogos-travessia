import { SOUND_KEY } from '../constants.js';
import { game } from '../state.js';

let soundEnabled = true;
try {
  if (localStorage.getItem(SOUND_KEY) === 'off') soundEnabled = false;
} catch {
  // Ignora falha de acesso ao localStorage
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  try {
    localStorage.setItem(SOUND_KEY, soundEnabled ? 'on' : 'off');
  } catch {
    // Ignora falha de acesso ao localStorage
  }
  return soundEnabled;
}

export const SFX = (() => {
  let ac = null;
  let bgmTimer = null;
  let bgmStep = 0;

  const BASS_LINE = [110, 110, 130.81, 110, 146.83, 130.81, 98, 123.47];

  const getCtx = () => {
    if (!soundEnabled) return null;
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) ac = new C();
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  };

  const playBgmNote = (freq, dur, type = 'triangle', gainVal = 0.028) => {
    if (!soundEnabled || !ac || ac.state !== 'running' || game.screen !== 'playing') return;
    const now = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(now);
    o.stop(now + dur);
  };

  const ensureBgmLoop = () => {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (!soundEnabled || game.screen !== 'playing' || !ac || ac.state !== 'running') return;
      const bass = BASS_LINE[bgmStep % BASS_LINE.length];
      playBgmNote(bass, 0.12, 'triangle', 0.032);
      if (bgmStep % 2 === 0) playBgmNote(bass * 2, 0.06, 'square', 0.012);
      bgmStep++;
    }, 165);
  };

  const tone = (freq, endFreq, dur, type = 'square', gainVal = 0.12) => {
    const c = getCtx();
    if (!c) return;
    ensureBgmLoop();
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + dur);
  };

  const noise = (dur, gainVal = 0.14) => {
    const c = getCtx();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = buf;
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(c.destination);
    src.start();
  };

  return {
    hitLight: () => { tone(260, 90, 0.08, 'square', 0.12); noise(0.05, 0.1); },
    hitHeavy: () => { tone(180, 48, 0.16, 'sawtooth', 0.18); noise(0.11, 0.18); },
    block: () => tone(520, 320, 0.07, 'triangle', 0.11),
    jump: () => tone(210, 460, 0.11, 'sine', 0.08),
    beam: () => { tone(760, 260, 0.22, 'sawtooth', 0.13); tone(420, 180, 0.22, 'square', 0.08); },
    web: () => { tone(620, 960, 0.1, 'triangle', 0.09); noise(0.06, 0.08); },
    claws: () => { tone(920, 280, 0.1, 'sawtooth', 0.12); noise(0.07, 0.12); },
    smoke: () => noise(0.16, 0.12),
    grab: () => tone(310, 140, 0.12, 'square', 0.13),
    clash: () => { tone(880, 220, 0.18, 'square', 0.15); noise(0.1, 0.14); },
    stun: () => {
      tone(520, 740, 0.12, 'sine', 0.1);
      setTimeout(() => tone(740, 520, 0.12, 'sine', 0.1), 110);
    },
    superFlash: () => { tone(240, 960, 0.32, 'sawtooth', 0.18); tone(120, 480, 0.35, 'square', 0.14); },
    bell: () => { ensureBgmLoop(); tone(880, 860, 0.32, 'triangle', 0.15); tone(1320, 1290, 0.26, 'sine', 0.1); },
    ko: () => { tone(160, 35, 0.45, 'sawtooth', 0.22); noise(0.32, 0.22); },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f * 1.01, 0.16, 'triangle', 0.12), i * 110));
    }
  };
})();
