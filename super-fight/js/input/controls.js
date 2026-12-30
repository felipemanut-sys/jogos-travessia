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
export const touchDoubleTap = new Set();

const lastTap = {};
const lastTouchDirTap = { left: 0, right: 0 };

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
  touchDoubleTap.clear();
}

const activePointers = new Map();
const stickActs = new Set();
let stickPointerId = null;
let stickElRef = null;
let stickKnobRef = null;

function syncTouchDown() {
  touchDown.clear();
  for (const act of stickActs) touchDown.add(act);
  for (const entry of activePointers.values()) {
    for (const act of entry.acts) touchDown.add(act);
  }
}

function resetStick() {
  stickPointerId = null;
  stickActs.clear();
  if (stickElRef) {
    stickElRef.classList.remove('active', 'dir-left', 'dir-right', 'dir-up', 'dir-down');
  }
  if (stickKnobRef) {
    stickKnobRef.style.transform = 'translate(0px, 0px)';
  }
  syncTouchDown();
}

function clearAllInputs() {
  keysDown.clear();
  for (const entry of activePointers.values()) {
    entry.btn.classList.remove('pressed');
  }
  activePointers.clear();
  resetStick();
}

export function initTouchControls({ onFirstTouch } = {}) {
  const stick = document.getElementById('touchStick');
  const knob = document.getElementById('touchStickKnob');
  stickElRef = stick;
  stickKnobRef = knob;

  if (stick && knob) {
    const updateStickFromPoint = (clientX, clientY, isInitial = false) => {
      const rect = stick.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.34;
      const dead = 12;

      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

      const next = new Set();
      if (dist >= dead) {
        const ang = Math.atan2(dy, dx);
        const deg = (ang * 180) / Math.PI;
        if (deg > -67.5 && deg < 67.5) next.add('right');
        if (deg > 112.5 || deg < -112.5) next.add('left');
        if (deg < -22.5 && deg > -157.5) next.add('up');
        if (deg > 22.5 && deg < 157.5) next.add('down');
      }

      // Detecta toque duplo para Dash (esquerda/direita) e registra transições em touchJust
      const now = performance.now();
      for (const dir of next) {
        if (!stickActs.has(dir)) {
          touchJust.add(dir);
          if (isInitial && (dir === 'left' || dir === 'right')) {
            if (lastTouchDirTap[dir] && now - lastTouchDirTap[dir] < 270) {
              touchDoubleTap.add(dir);
              lastTouchDirTap[dir] = 0;
            } else {
              lastTouchDirTap[dir] = now;
            }
          }
        }
      }

      stickActs.clear();
      for (const dir of next) stickActs.add(dir);

      stick.classList.toggle('dir-left', stickActs.has('left'));
      stick.classList.toggle('dir-right', stickActs.has('right'));
      stick.classList.toggle('dir-up', stickActs.has('up'));
      stick.classList.toggle('dir-down', stickActs.has('down'));
      syncTouchDown();
    };

    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (onFirstTouch) onFirstTouch();
      stickPointerId = e.pointerId;
      stick.classList.add('active');
      try {
        stick.setPointerCapture(e.pointerId);
      } catch {
        // Ignora captura não suportada
      }
      updateStickFromPoint(e.clientX, e.clientY, true);
    });

    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPointerId) return;
      e.preventDefault();
      updateStickFromPoint(e.clientX, e.clientY, false);
    });

    const releaseStick = (e) => {
      if (e.pointerId !== stickPointerId) return;
      resetStick();
    };
    stick.addEventListener('pointerup', releaseStick);
    stick.addEventListener('pointercancel', releaseStick);
    stick.addEventListener('lostpointercapture', releaseStick);
    stick.addEventListener('contextmenu', (e) => e.preventDefault());
  }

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
