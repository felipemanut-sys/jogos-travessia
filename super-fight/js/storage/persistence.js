import { RECORDS_KEY, SESSION_KEY } from '../constants.js';
import { game } from '../state.js';
import { getMedalById } from '../data/medals.js';

const DEFAULT_RECORDS = () => ({
  top: [],
  totalWins: 0,
  maxCombo: 0,
  bossesDefeated: 0,
  bossesUnlocked: false,
  bestSurvival: { streak: 0, hero: '' },
  medals: []
});

const HAPTIC_KEY = 'super_fight_haptic_v1';
let recordsData = DEFAULT_RECORDS();
let savedSession = null;
let hapticEnabled = true;

try {
  const savedHaptic = localStorage.getItem(HAPTIC_KEY);
  if (savedHaptic === '0') hapticEnabled = false;
} catch {
  // Ignora falha de acesso ao localStorage
}

export function isHapticEnabled() {
  return hapticEnabled;
}

export function toggleHaptic() {
  hapticEnabled = !hapticEnabled;
  try {
    localStorage.setItem(HAPTIC_KEY, hapticEnabled ? '1' : '0');
  } catch {
    // Ignora falha de acesso ao localStorage
  }
  if (hapticEnabled) triggerHaptic(14);
  return hapticEnabled;
}

export function triggerHaptic(pattern = 16) {
  if (!hapticEnabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignora ambientes sem suporte a vibração
  }
}

export function getRecords() {
  return recordsData;
}

export function saveRecords() {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(recordsData));
  } catch {
    // Ignora falha de acesso ao localStorage
  }
}

export function loadRecords() {
  try {
    const d = JSON.parse(localStorage.getItem(RECORDS_KEY) || 'null');
    if (d && Array.isArray(d.top)) {
      recordsData = {
        ...DEFAULT_RECORDS(),
        ...d,
        bestSurvival: d.bestSurvival && typeof d.bestSurvival.streak === 'number'
          ? { streak: d.bestSurvival.streak, hero: d.bestSurvival.hero || '' }
          : { streak: 0, hero: '' },
        medals: Array.isArray(d.medals) ? [...new Set(d.medals)] : []
      };
    }
  } catch {
    // Ignora falha de leitura
  }
}

export function clearRecords() {
  const unlocked = !!recordsData.bossesUnlocked;
  recordsData = DEFAULT_RECORDS();
  recordsData.bossesUnlocked = unlocked;
  saveRecords();
}

export function hasMedal(medalId) {
  return Array.isArray(recordsData.medals) && recordsData.medals.includes(medalId);
}

export function unlockMedal(medalId) {
  if (!medalId || hasMedal(medalId)) return false;
  if (!Array.isArray(recordsData.medals)) recordsData.medals = [];
  recordsData.medals.push(medalId);
  saveRecords();
  const medal = getMedalById(medalId);
  if (medal) {
    game.medalToast = {
      icon: medal.icon,
      name: medal.name,
      timer: 3.1,
      maxTimer: 3.1
    };
  }
  return true;
}

export function areBossesUnlocked() {
  return !!(recordsData.bossesUnlocked || recordsData.bossesDefeated > 0);
}

export function unlockBosses() {
  const wasUnlocked = areBossesUnlocked();
  recordsData.bossesUnlocked = true;
  saveRecords();
  return !wasUnlocked;
}

export function registerSurvivalRecord(heroName, streak) {
  if (streak > (recordsData.bestSurvival?.streak || 0)) {
    recordsData.bestSurvival = { streak, hero: heroName };
    saveRecords();
    return true;
  }
  return false;
}

export function getSavedSession() {
  return savedSession;
}

export function saveSession() {
  try {
    const payload = {
      mode: game.mode,
      difficulty: game.difficulty,
      p1Id: game.p1Id,
      p2Id: game.p2Id,
      p1Alt: !!game.p1Alt,
      p2Alt: !!game.p2Alt,
      stageChoice: game.stageChoice,
      arcade: game.arcade.active ? { ...game.arcade, ladder: [...game.arcade.ladder] } : null,
      updatedAt: Date.now()
    };
    savedSession = payload;
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch {
    // Ignora falha de acesso ao localStorage
  }
}

export function loadSavedSession() {
  try {
    const d = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (d && d.p1Id) savedSession = d;
  } catch {
    // Ignora falha de leitura
  }
}

export function registerArcadeRecord(heroName, score, diffLabel, resultText) {
  recordsData.top.push({ hero: heroName, score, diff: diffLabel, result: resultText });
  recordsData.top.sort((a, b) => b.score - a.score);
  recordsData.top = recordsData.top.slice(0, 5);
  saveRecords();
}
