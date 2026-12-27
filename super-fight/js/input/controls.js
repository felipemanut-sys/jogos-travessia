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

const activePointers = new Map();

function syncTouchDown() {
  touchDown.clear();
  for (const entry of activePointers.values()) {
    for (const act of entry.acts) touchDown.add(act);
  }
}

function clearAllInputs() {
  keysDown.clear();
  for (const entry of activePointers.values()) {
    entry.btn.classList.remove('pressed');
  }
  activePointers.clear();
  touchDown.clear();
}

export function initTouchControls({ onFirstTouch } = {}) {
  const buttons = document.querySelectorAll('.touch-btn');
  buttons.forEach((btn) => {
    const rawAct = btn.dataset.act || '';
    const acts = rawAct.split('-').filter(Boolean);
    if (!acts.length) return;

    const releasePointer = (e) => {
      const entry = activePointers.get(e.pointerId);
      if (!entry) return;
      activePointers.delete(e.pointerId);
      let stillHeld = false;
      for (const other of activePointers.values()) {
        if (other.btn === entry.btn) {
          stillHeld = true;
          break;
        }
      }
      if (!stillHeld) entry.btn.classList.remove('pressed');
      syncTouchDown();
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (onFirstTouch) onFirstTouch();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Ignora captura não suportada
      }
      activePointers.set(e.pointerId, { btn, acts });
      btn.classList.add('pressed');
      for (const act of acts) {
        touchJust.add(act);
      }
      syncTouchDown();
    });

    btn.addEventListener('pointerup', releasePointer);
    btn.addEventListener('pointercancel', releasePointer);
    btn.addEventListener('lostpointercapture', releasePointer);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });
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
  window.addEventListener('blur', clearAllInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearAllInputs();
  });
}
