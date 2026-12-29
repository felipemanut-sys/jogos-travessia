// Motor de retratos e sprites ilustrados WebP (folhas 3x2 com 6 poses)
// Com pré-carregamento em segundo plano e cache único fora da tela para traje alternativo.

export const CELL_W = 384;
export const CELL_H = 384;
export const FOOT_Y = 362;
export const FOOT_RATIO = FOOT_Y / CELL_H; // 362 / 384 (22/384 de margem transparente abaixo da sola)
export const GROUND_SETTLE_PX = 3;

const portraitCache = {};
const sheetCache = {};
const altPortraitCache = {};
const altSheetCache = {};
const loadListeners = new Set();

// Deslocamento de matiz (graus) + ajuste leve de saturação para traje alternativo
const ALT_HUE_DEGREES = {
  vulto: 205,
  helios: 195,
  aurea: 290,
  centelha: 170,
  lince: 190,
  prisma: 120,
  kodiak: 200,
  forja: 185,
  seiva: 265,
  nebula: 145,
  quimera: 165,
  xenon: 130,
  valkiria: 215,
  abissal: 140,
  sonica: 175,
  cobra: 235,
  eclipse: 155,
  karkas: 195,
  phobos: 160,
  tita: 180
};

export function onSpriteAssetLoaded(fn) {
  if (typeof fn === 'function') loadListeners.add(fn);
}

function notifyLoaded(kind, id) {
  loadListeners.forEach((fn) => {
    try {
      fn(kind, id);
    } catch {
      // Ignora erro em callback de UI
    }
  });
}

function ensurePortrait(id) {
  if (!id) return null;
  if (!portraitCache[id]) {
    const img = new Image();
    const entry = { img, loaded: false, failed: false };
    img.decoding = 'async';
    img.onload = () => {
      entry.loaded = true;
      notifyLoaded('portrait', id);
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = `assets/portraits/${id}.webp`;
    portraitCache[id] = entry;
  }
  return portraitCache[id];
}

function ensureSheet(id) {
  if (!id) return null;
  if (!sheetCache[id]) {
    const img = new Image();
    const entry = { img, loaded: false, failed: false };
    img.decoding = 'async';
    img.onload = () => {
      entry.loaded = true;
      notifyLoaded('sheet', id);
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = `assets/fighters/${id}.webp`;
    sheetCache[id] = entry;
  }
  return sheetCache[id];
}

// Pré-carrega retratos e folhas dos 20 lutadores em segundo plano
export function preloadSprites(ids = []) {
  ids.forEach((id) => {
    ensurePortrait(id);
    ensureSheet(id);
  });
}

// Gera UMA cópia fora da tela com paleta alternativa (preservando contornos de nanquim)
function buildAltCanvas(img, hueDeg) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return null;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  octx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = octx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const rad = (hueDeg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);

    // Matriz de rotação de matiz RGB (rápida, executada 1 única vez por personagem)
    const m00 = 0.213 + cosA * 0.787 - sinA * 0.213;
    const m01 = 0.715 - cosA * 0.715 - sinA * 0.715;
    const m02 = 0.072 - cosA * 0.072 + sinA * 0.928;
    const m10 = 0.213 - cosA * 0.213 + sinA * 0.143;
    const m11 = 0.715 + cosA * 0.285 + sinA * 0.14;
    const m12 = 0.072 - cosA * 0.072 - sinA * 0.283;
    const m20 = 0.213 - cosA * 0.213 - sinA * 0.787;
    const m21 = 0.715 - cosA * 0.715 + sinA * 0.715;
    const m22 = 0.072 + cosA * 0.928 + sinA * 0.072;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 16) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      // Preserva contornos pretos de nanquim e brilhos brancos puros
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      if (maxC < 44 || (minC > 224 && maxC - minC < 18)) continue;

      const nr = r * m00 + g * m01 + b * m02;
      const ng = r * m10 + g * m11 + b * m12;
      const nb = r * m20 + g * m21 + b * m22;
      d[i] = nr < 0 ? 0 : nr > 255 ? 255 : nr;
      d[i + 1] = ng < 0 ? 0 : ng > 255 ? 255 : ng;
      d[i + 2] = nb < 0 ? 0 : nb > 255 ? 255 : nb;
    }
    octx.putImageData(imgData, 0, 0);
  } catch {
    // Em caso de canvas tainted (file://), devolve cópia sem erro
  }
  return off;
}

export function getPortraitSource(id, alt = false) {
  const entry = ensurePortrait(id);
  if (!entry || !entry.loaded || entry.failed || !entry.img.naturalWidth) return null;
  if (!alt) return entry.img;
  if (!altPortraitCache[id]) {
    altPortraitCache[id] = buildAltCanvas(entry.img, ALT_HUE_DEGREES[id] || 175) || entry.img;
  }
  return altPortraitCache[id];
}

export function getSheetSource(id, alt = false) {
  const entry = ensureSheet(id);
  if (!entry || !entry.loaded || entry.failed || !entry.img.naturalWidth) return null;
  if (!alt) return entry.img;
  if (!altSheetCache[id]) {
    altSheetCache[id] = buildAltCanvas(entry.img, ALT_HUE_DEGREES[id] || 175) || entry.img;
  }
  return altSheetCache[id];
}

// Desenha retrato no canvas replicando object-fit: cover + object-position: center top
export function drawPortraitImage(pctx, id, x, y, size, alt = false) {
  const src = getPortraitSource(id, alt);
  if (!src) return false;
  const sw = src.naturalWidth || src.width;
  const sh = src.naturalHeight || src.height;
  if (!sw || !sh) return false;
  const crop = Math.min(sw, sh);
  const sx = (sw - crop) * 0.5;
  const sy = 0; // center top
  pctx.drawImage(src, sx, sy, crop, crop, x, y, size, size);
  return true;
}

// Desenha pose (0..5) da folha 3x2 ancorada pelo centro horizontal e pela linha real dos pés (362/384)
export function drawFighterSprite(ctx, id, poseIdx, drawSize, alt = false, footOffsetY = 0) {
  const src = getSheetSource(id, alt);
  if (!src) return false;
  const idx = poseIdx >= 0 && poseIdx < 6 ? poseIdx : 0;
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  const sx = col * CELL_W;
  const sy = row * CELL_H;
  const dx = -drawSize * 0.5;
  const dy = -drawSize * FOOT_RATIO + footOffsetY;
  ctx.drawImage(src, sx, sy, CELL_W, CELL_H, dx, dy, drawSize, drawSize);
  return true;
}
