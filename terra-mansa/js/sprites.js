/* ============================================================================
   TERRA MANSA — Manifesto e Carregador de Sprites WebP de Diorama (com fallback)
   Para adicionar novos lotes, basta incluir novas entradas em SPRITE_MANIFEST.
   ============================================================================ */

export const SPRITE_MANIFEST = {
  chale: {
    src: './assets/sprites/chale.webp',
    widthScale: 1.07,
    anchorY: 0.93,
    shadowRx: 28,
    shadowRy: 14,
    shadowOffY: 2
  },
  horta: {
    src: './assets/sprites/horta.webp',
    widthScale: 1.09,
    anchorY: 0.88,
    shadowRx: 30,
    shadowRy: 14.5,
    shadowOffY: 1
  },
  praca: {
    src: './assets/sprites/praca.webp',
    widthScale: 1.09,
    anchorY: 0.89,
    shadowRx: 31,
    shadowRy: 15,
    shadowOffY: 1
  },
  araucaria: {
    src: './assets/sprites/araucaria.webp',
    widthScale: 0.74,
    anchorY: 0.95,
    shadowRx: 17,
    shadowRy: 8.5,
    shadowOffY: 2
  },
  ipe: {
    src: './assets/sprites/ipe.webp',
    widthScale: 0.82,
    anchorY: 0.92,
    shadowRx: 21,
    shadowRy: 10.5,
    shadowOffY: 2
  },
  // Lote Visual 1 — Moradias e Comunidade
  sitio: {
    src: './assets/sprites/casa-sitio.webp',
    widthScale: 1.09,
    anchorY: 0.93,
    shadowRx: 29,
    shadowRy: 14.5,
    shadowOffY: 2
  },
  vila_pedra: {
    src: './assets/sprites/vila-pedra.webp',
    widthScale: 1.06,
    anchorY: 0.93,
    shadowRx: 28,
    shadowRy: 14,
    shadowOffY: 2
  },
  pousada: {
    src: './assets/sprites/pousada.webp',
    widthScale: 1.12,
    anchorY: 0.93,
    shadowRx: 31,
    shadowRy: 15,
    shadowOffY: 2
  },
  escola: {
    src: './assets/sprites/escola.webp',
    widthScale: 1.10,
    anchorY: 0.92,
    shadowRx: 30,
    shadowRy: 15,
    shadowOffY: 2
  },
  posto_saude: {
    src: './assets/sprites/posto-saude.webp',
    widthScale: 1.08,
    anchorY: 0.93,
    shadowRx: 29,
    shadowRy: 14.5,
    shadowOffY: 2
  },
  biblioteca: {
    src: './assets/sprites/casa-cultura.webp',
    widthScale: 1.08,
    anchorY: 0.93,
    shadowRx: 29,
    shadowRy: 14.5,
    shadowOffY: 2
  },
  // Rochas de cenário
  'rocha-1': {
    src: './assets/sprites/rocha-1.webp',
    widthScale: 1.02,
    anchorY: 0.87,
    shadowRx: 26,
    shadowRy: 12.5,
    shadowOffY: 2
  },
  'rocha-2': {
    src: './assets/sprites/rocha-2.webp',
    widthScale: 1.06,
    anchorY: 0.89,
    shadowRx: 27,
    shadowRy: 13,
    shadowOffY: 2
  }
};

export const BACKGROUND_MANIFEST = {
  amanhecer: { src: './assets/backgrounds/fundo-amanhecer.webp' },
  meioDia:   { src: './assets/backgrounds/fundo-meio-dia.webp' },
  porDoSol:  { src: './assets/backgrounds/fundo-por-do-sol.webp' },
  noite:     { src: './assets/backgrounds/fundo-noite.webp' }
};

export class SpriteLoader {
  constructor(manifest = SPRITE_MANIFEST) {
    this.manifest = manifest;
    this.entries = new Map();
    this.preloadAll();
  }

  preloadAll() {
    const hasImage = typeof Image === 'function';
    for (const [key, meta] of Object.entries(this.manifest)) {
      const entry = {
        key,
        meta,
        img: null,
        ready: false,
        failed: false
      };
      this.entries.set(key, entry);

      if (!hasImage || !meta?.src) continue;

      try {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          entry.ready = img.complete && img.naturalWidth > 0;
        };
        img.onerror = () => {
          entry.failed = true;
          entry.ready = false;
        };
        img.src = meta.src;
        entry.img = img;
      } catch {
        entry.failed = true;
        entry.ready = false;
      }
    }
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry || entry.failed || !entry.img) return null;
    if (entry.img.complete && entry.img.naturalWidth > 0) {
      entry.ready = true;
      return entry;
    }
    return null;
  }

  hasReady(key) {
    return this.get(key) !== null;
  }
}

export function getTreeSpriteKey(kind) {
  if (kind === 1) return 'araucaria';
  if (kind === 2) return 'ipe';
  return null;
}
