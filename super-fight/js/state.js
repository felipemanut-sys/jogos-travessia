import { $, ROUND_TIME } from './constants.js';

export const game = {
  screen: 'home', // home | setup | challenge | playing | paused | victory
  mode: 'arcade', // arcade | survival | 1p | 2p
  difficulty: 'medium',
  p1Id: 'batman',
  p2Id: 'spiderman',
  p1Alt: false,
  p2Alt: false,
  selectingSlot: 0,
  stageChoice: 'gotham',
  currentStage: 'gotham',
  hasActiveMatch: false,
  round: 1,
  timer: ROUND_TIME,
  phase: 'intro', // intro | fight | ko | roundOver | matchOver
  phaseTimer: 0,
  bannerText: '',
  bannerSub: '',
  hitstop: 0,
  shake: 0,
  slowMo: 0,
  koFlash: 0,
  superFlash: null,
  introBubbles: null,
  victoryBubble: null,
  fighters: [],
  projectiles: [],
  effects: [],
  arcade: {
    active: false,
    stageIdx: 0,
    ladder: [],
    score: 0,
    perfects: 0,
    maxCombo: 0,
    continues: 0
  },
  survival: {
    active: false,
    streak: 0,
    lastEnemyId: null,
    baseDifficulty: 'medium'
  },
  medalToast: null,
  arenaItem: null,
  arenaItemSpawned: false,
  arenaItemTimer: 0
};

export let canvas = null;
export let ctx = null;

export function initCanvas() {
  canvas = $('gameCanvas');
  ctx = canvas ? canvas.getContext('2d') : null;
  return { canvas, ctx };
}

export function resizeCanvas() {
  if (!canvas || !canvas.parentElement) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(640, Math.round(rect.width * dpr));
  canvas.height = Math.max(360, Math.round(rect.height * dpr));
}

export function focusGameCanvas() {
  if (!canvas) return;
  try {
    canvas.focus({ preventScroll: true });
  } catch {
    canvas.focus();
  }
}
