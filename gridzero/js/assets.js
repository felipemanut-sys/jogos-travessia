// Grid Zero 2.0 — Carregador de Assets (Sprites PNG + Texturas WebP) & Tintura Dinâmica por Equipe

const ASSET_MANIFEST = {
  carF1: './assets/car_f1_base.png',
  carSafety: './assets/car_safety.png',
  pitBuilding: './assets/prop_pit_building.png',
  grandstand: './assets/prop_grandstand.png',
  texAsphaltCircuit: './assets/tex_asphalt_circuit.webp',
  texAsphaltStreet: './assets/tex_asphalt_street.webp',
  texGrass: './assets/tex_grass.webp',
  texGravel: './assets/tex_gravel.webp',
  texDesert: './assets/tex_desert.webp',
  texSnow: './assets/tex_snow.webp',
  texWater: './assets/tex_water.webp',
  propTree: './assets/prop_tree_green.png',
  propPalm: './assets/prop_palm.png',
  propPineSnow: './assets/prop_pine_snow.png',
  propYacht: './assets/prop_yacht.png',
  lmFerrisWheel: './assets/lm_ferris_wheel.png',
  lmWindmill: './assets/lm_windmill.png',
  lmLighthouse: './assets/lm_lighthouse.png',
  lmHotelMarina: './assets/lm_hotel_marina.png'
};

export const assets = {
  ready: false,
  version: 0,
  carF1: null,
  carSafety: null,
  pitBuilding: null,
  grandstand: null,
  texAsphaltCircuit: null,
  texAsphaltStreet: null,
  texGrass: null,
  texGravel: null,
  texDesert: null,
  texSnow: null,
  texWater: null,
  propTree: null,
  propPalm: null,
  propPineSnow: null,
  propYacht: null,
  lmFerrisWheel: null,
  lmWindmill: null,
  lmLighthouse: null,
  lmHotelMarina: null
};

const _tintedCarCache = new Map();
let _preloading = false;

export function preloadAssets() {
  if (_preloading || typeof Image === 'undefined') return;
  _preloading = true;
  const entries = Object.entries(ASSET_MANIFEST);
  let settled = 0;

  entries.forEach(([key, url]) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      assets[key] = img;
      if (key === 'carF1') _tintedCarCache.clear();
      assets.version++;
      settled++;
      if (settled >= entries.length) assets.ready = true;
    };
    img.onerror = () => {
      settled++;
      if (settled >= entries.length) assets.ready = true;
    };
    img.src = url;
  });
}

function parseHexColor(hex) {
  const clean = String(hex || '#ef4444').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) || 220,
    parseInt(full.slice(2, 4), 16) || 50,
    parseInt(full.slice(4, 6), 16) || 60
  ];
}

// Smoothly tints only the neutral white painted bodywork of car_f1_base.png
// while keeping dark carbon fiber, wings, halo, suspension and tires photorealistic.
export function getTintedCarSprite(primaryHex) {
  const base = assets.carF1;
  if (!base || !base.complete || !base.naturalWidth || typeof document === 'undefined') return null;

  const key = String(primaryHex || '#ef4444').toLowerCase();
  if (_tintedCarCache.has(key)) return _tintedCarCache.get(key);

  const w = base.naturalWidth;
  const h = base.naturalHeight;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(base, 0, 0);

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const [tr, tg, tb] = parseHexColor(key);

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 12) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const lum = (r + g + b) / 3;

      // Tint neutral bright/mid-bright bodywork pixels (white/light silver paint)
      // while preserving dark carbon fiber floor, wings, halo, suspension and tires
      if (lum > 118 && sat < 45) {
        const tRaw = Math.max(0, Math.min(1, (lum - 118) / 52));
        const blend = tRaw * tRaw * (3 - 2 * tRaw) * 0.96;
        const shade = Math.min(1.12, (lum / 228));
        const nr = Math.min(255, tr * shade);
        const ng = Math.min(255, tg * shade);
        const nb = Math.min(255, tb * shade);
        data[i] = Math.round(r + (nr - r) * blend);
        data[i + 1] = Math.round(g + (ng - g) * blend);
        data[i + 2] = Math.round(b + (nb - b) * blend);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch (e) {
    // Fallback to untinted sprite if canvas readback fails
  }

  _tintedCarCache.set(key, cv);
  return cv;
}

export function makeScaledPattern(ctx, img, scale = 0.5) {
  if (!img || !img.complete || !img.naturalWidth || !ctx || typeof ctx.createPattern !== 'function') return null;
  const pat = ctx.createPattern(img, 'repeat');
  if (pat && typeof pat.setTransform === 'function' && typeof DOMMatrix !== 'undefined') {
    try {
      pat.setTransform(new DOMMatrix().scale(scale, scale));
    } catch (e) {}
  }
  return pat;
}
