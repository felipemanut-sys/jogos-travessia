import { RECORDS_KEY, SESSION_KEY } from '../constants.js';
import { game } from '../state.js';

let recordsData = { top: [], totalWins: 0, maxCombo: 0, bossesDefeated: 0 };
let savedSession = null;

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
    if (d && Array.isArray(d.top)) recordsData = d;
  } catch {
    // Ignora falha de leitura
  }
}

export function clearRecords() {
  recordsData = { top: [], totalWins: 0, maxCombo: 0, bossesDefeated: 0 };
  saveRecords();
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
