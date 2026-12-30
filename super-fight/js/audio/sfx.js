import { SOUND_KEY, MUSIC_KEY } from '../constants.js';
import { game } from '../state.js';

const MUSIC_VOL_KEY = 'super_fight_bgm_vol_v1';
const SFX_VOL_KEY = 'super_fight_sfx_vol_v1';

let soundEnabled = true;
let musicEnabled = true;
let musicVolume = 80;
let sfxVolume = 85;

try {
  if (localStorage.getItem(SOUND_KEY) === 'off') soundEnabled = false;
  if (localStorage.getItem(MUSIC_KEY) === 'off') musicEnabled = false;
  const mv = Number(localStorage.getItem(MUSIC_VOL_KEY));
  if (Number.isFinite(mv) && mv >= 0 && mv <= 100 && localStorage.getItem(MUSIC_VOL_KEY) !== null) musicVolume = Math.round(mv);
  const sv = Number(localStorage.getItem(SFX_VOL_KEY));
  if (Number.isFinite(sv) && sv >= 0 && sv <= 100 && localStorage.getItem(SFX_VOL_KEY) !== null) sfxVolume = Math.round(sv);
} catch {
  // Ignora falha de acesso ao localStorage
}

let ac = null;
let bgmTimer = null;
let bgmStep = 0;
let activeTheme = null;
let lastStepAt = 0;

const THEMES = {
  menu: {
    stepMs: 185,
    bass: [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 196.0, 220.0],
    lead: [261.63, 0, 329.63, 392.0, 293.66, 0, 392.0, 440.0],
    bassType: 'triangle',
    leadType: 'sine',
    bassGain: 0.022,
    leadGain: 0.014
  },
  combat: {
    stepMs: 145,
    bass: [110.0, 110.0, 130.81, 110.0, 146.83, 130.81, 98.0, 123.47],
    lead: [220.0, 261.63, 0, 293.66, 329.63, 0, 246.94, 293.66],
    bassType: 'triangle',
    leadType: 'square',
    bassGain: 0.028,
    leadGain: 0.011
  },
  boss: {
    stepMs: 128,
    bass: [82.41, 82.41, 87.31, 82.41, 116.54, 110.0, 98.0, 87.31],
    lead: [164.81, 0, 233.08, 220.0, 196.0, 0, 174.61, 164.81],
    bassType: 'sawtooth',
    leadType: 'square',
    bassGain: 0.026,
    leadGain: 0.014
  }
};

function ensureAudioContext() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) ac = new C();
  }
  if (ac && ac.state === 'suspended' && !document.hidden) {
    ac.resume().catch(() => {});
  }
  return ac;
}

function getDesiredTheme() {
  if (!musicEnabled || document.hidden) return null;
  if (game.screen === 'home' || game.screen === 'setup' || game.screen === 'challenge') {
    return 'menu';
  }
  if (game.screen === 'playing') {
    if (game.phase === 'ko' || game.phase === 'roundOver' || game.phase === 'matchOver') return null;
    const rival = game.fighters[1];
    return rival && rival.spec && rival.spec.isBoss ? 'boss' : 'combat';
  }
  return null;
}

function playBgmNote(freq, dur, type, gainVal) {
  if (!freq || !musicEnabled || musicVolume <= 0 || document.hidden || !ac || ac.state !== 'running') return;
  const scaled = Math.max(0.0009, gainVal * (musicVolume / 100));
  const now = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(scaled, now);
  g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(now);
  o.stop(now + dur);
}

function ensureBgmLoop() {
  if (bgmTimer) return;
  lastStepAt = performance.now();
  bgmTimer = setInterval(() => {
    const themeName = getDesiredTheme();
    if (!themeName || !ac || ac.state !== 'running') {
      activeTheme = null;
      return;
    }
    const theme = THEMES[themeName];
    if (activeTheme !== themeName) {
      activeTheme = themeName;
      bgmStep = 0;
      lastStepAt = 0;
    }
    const now = performance.now();
    if (now - lastStepAt < theme.stepMs) return;
    lastStepAt = now;

    const idx = bgmStep % theme.bass.length;
    playBgmNote(theme.bass[idx], (theme.stepMs * 0.8) / 1000, theme.bassType, theme.bassGain);
    if (theme.lead[idx]) {
      playBgmNote(theme.lead[idx], (theme.stepMs * 0.55) / 1000, theme.leadType, theme.leadGain);
    }
    bgmStep++;
  }, 40);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) {
      ac.suspend().catch(() => {});
    } else if (soundEnabled || musicEnabled) {
      ac.resume().catch(() => {});
    }
  });
}

export function unlockAudio() {
  if (!soundEnabled && !musicEnabled) return;
  ensureAudioContext();
  ensureBgmLoop();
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
  if (soundEnabled) unlockAudio();
  return soundEnabled;
}

export function isMusicEnabled() {
  return musicEnabled;
}

export function toggleMusic() {
  musicEnabled = !musicEnabled;
  try {
    localStorage.setItem(MUSIC_KEY, musicEnabled ? 'on' : 'off');
  } catch {
    // Ignora falha de acesso ao localStorage
  }
  if (musicEnabled) unlockAudio();
  return musicEnabled;
}

export function getMusicVolume() {
  return musicVolume;
}

export function setMusicVolume(v) {
  musicVolume = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  if (musicVolume > 0 && !musicEnabled) {
    musicEnabled = true;
    try { localStorage.setItem(MUSIC_KEY, 'on'); } catch { /* ignore */ }
    unlockAudio();
  }
  try {
    localStorage.setItem(MUSIC_VOL_KEY, String(musicVolume));
  } catch {
    // Ignora falha de acesso ao localStorage
  }
  return musicVolume;
}

export function getSfxVolume() {
  return sfxVolume;
}

export function setSfxVolume(v) {
  sfxVolume = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  if (sfxVolume > 0 && !soundEnabled) {
    soundEnabled = true;
    try { localStorage.setItem(SOUND_KEY, 'on'); } catch { /* ignore */ }
    unlockAudio();
  }
  try {
    localStorage.setItem(SFX_VOL_KEY, String(sfxVolume));
  } catch {
    // Ignora falha de acesso ao localStorage
  }
  return sfxVolume;
}

export const SFX = (() => {
  const getCtx = () => {
    if (!soundEnabled || sfxVolume <= 0 || document.hidden) return null;
    const c = ensureAudioContext();
    if (musicEnabled) ensureBgmLoop();
    return c;
  };

  const tone = (freq, endFreq, dur, type = 'square', gainVal = 0.12) => {
    const c = getCtx();
    if (!c) return;
    const scaled = Math.max(0.0012, gainVal * (sfxVolume / 100));
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    g.gain.setValueAtTime(scaled, now);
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
    g.gain.value = gainVal * (sfxVolume / 100);
    src.connect(g);
    g.connect(c.destination);
    src.start();
  };

  return {
    uiClick: () => {
      unlockAudio();
      tone(540, 760, 0.055, 'triangle', 0.08);
    },
    combo: (hits = 3) => {
      const base = Math.min(980, 440 + Math.max(0, hits - 2) * 85);
      tone(base, base * 1.25, 0.09, 'triangle', 0.11);
      setTimeout(() => tone(base * 1.25, base * 1.5, 0.11, 'sine', 0.09), 55);
    },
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
    bell: () => {
      unlockAudio();
      tone(880, 860, 0.32, 'triangle', 0.15);
      tone(1320, 1290, 0.26, 'sine', 0.1);
    },
    ko: () => {
      activeTheme = null;
      tone(180, 34, 0.48, 'sawtooth', 0.22);
      noise(0.32, 0.22);
      setTimeout(() => tone(95, 42, 0.28, 'triangle', 0.14), 140);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f * 1.01, 0.16, 'triangle', 0.12), i * 110));
    }
  };
})();
