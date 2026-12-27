import { STORAGE_KEY } from '../constants.js';
import { game } from '../state.js';

export const KEY_PRESETS = {
  split: {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW',
    down: 'KeyS',
    punch: 'KeyJ',
    kick: 'KeyK',
    special: 'KeyL',
    super: 'KeyI'
  },
  arrows: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    punch: 'KeyZ',
    kick: 'KeyX',
    special: 'KeyC',
    super: 'KeyV'
  }
};

export const ACTION_LABELS = {
  left: 'Esquerda',
  right: 'Direita',
  up: 'Pular',
  down: 'Agachar',
  punch: 'Soco',
  kick: 'Chute',
  special: 'Especial',
  super: 'Super Golpe'
};

let p1Keys = { ...KEY_PRESETS.split };
let activeScheme = 'split';
let listeningAction = null;

export const keysDown = new Set();
export const keysJust = new Set();
export const touchDown = new Set();
export const touchJust = new Set();
export const doubleTap = new Set();

const lastTap = {};

export function getP1Keys() {
  return p1Keys;
}

export function setP1Keys(nextKeys) {
  p1Keys = { ...nextKeys };
}

export function getActiveScheme() {
  return activeScheme;
}

export function setActiveScheme(scheme) {
  activeScheme = scheme;
}

export function getListeningAction() {
  return listeningAction;
}

export function setListeningAction(action) {
  listeningAction = action;
}

export function prettyKey(code) {
  if (!code) return '-';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    ArrowLeft: '◀',
    ArrowRight: '▶',
    ArrowUp: '▲',
    ArrowDown: '▼',
    Space: 'Espaço',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift D'
  };
  return map[code] || code;
}

export function saveKeys() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ scheme: activeScheme, keys: p1Keys }));
  } catch {
    // Ignora falha de acesso ao localStorage
  }
}

export function loadKeys() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d && d.keys) {
      p1Keys = { ...KEY_PRESETS.split, ...d.keys };
      activeScheme = d.scheme || 'custom';
    }
  } catch {
    // Ignora falha de leitura
  }
}

export function clearFrameInputs() {
  keysJust.clear();
  touchJust.clear();
  doubleTap.clear();
}

export function initInputHandlers({ onPauseToggle, onKeyRebound } = {}) {
  window.addEventListener('keydown', (e) => {
    if (listeningAction) {
      e.preventDefault();
      if (e.code !== 'Escape') {
        p1Keys[listeningAction] = e.code;
        activeScheme = 'custom';
        saveKeys();
      }
      listeningAction = null;
      if (onKeyRebound) onKeyRebound();
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (game.screen === 'playing' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
    }

    if ((e.code === 'KeyP' || e.code === 'Escape') && (game.screen === 'playing' || game.screen === 'paused')) {
      if (onPauseToggle) onPauseToggle();
      return;
    }

    if (!keysDown.has(e.code)) {
      keysJust.add(e.code);
      const now = performance.now();
      if (lastTap[e.code] && now - lastTap[e.code] < 240) doubleTap.add(e.code);
      lastTap[e.code] = now;
    }
    keysDown.add(e.code);
  });

  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('blur', () => {
    keysDown.clear();
    touchDown.clear();
  });
}
