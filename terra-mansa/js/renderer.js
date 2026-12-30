/* ============================================================================
   TERRA MANSA v2 — Renderizador 2.5D Isométrico em Canvas HD
   Diorama pintado à mão: relevo suave com oclusão ambiental, rio vivo,
   estradas isométricas orgânicas, sprites WebP, florestas variadas e clima
   ============================================================================ */

import { GRID_SIZE, BUILDINGS } from './data.js';
import { evaluateNeighborSynergies } from './simulation.js';
import { SpriteLoader, BACKGROUND_MANIFEST, getTreeSpriteKey } from './sprites.js';

const TILE_W = 68;
const TILE_H = 34;
const ELEV_H = 10;

const CARDINAL_DIRS = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 }
];

function tileHash(x, y, salt = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function shadeHex(hex, delta) {
  const num = parseInt(hex.slice(1), 16);
  const r = clampByte(((num >> 16) & 255) + delta);
  const g = clampByte(((num >> 8) & 255) + Math.round(delta * 1.08));
  const b = clampByte((num & 255) + Math.round(delta * 0.72));
  return `rgb(${r},${g},${b})`;
}

function rgbStr(r, g, b, delta = 0) {
  return `rgb(${clampByte(r + delta)},${clampByte(g + Math.round(delta * 1.08))},${clampByte(b + Math.round(delta * 0.72))})`;
}

const SEASON_GRASS_RGB = {
  primavera: {
    prado:   [112, 174, 78],
    fertil:  [94, 160, 68],
    encosta: [122, 179, 86]
  },
  verao: {
    prado:   [104, 168, 72],
    fertil:  [86, 154, 62],
    encosta: [116, 174, 80]
  },
  outono: {
    prado:   [134, 158, 76],
    fertil:  [118, 146, 68],
    encosta: [144, 162, 82]
  },
  inverno: {
    prado:   [130, 156, 118],
    fertil:  [118, 146, 108],
    encosta: [142, 166, 130]
  }
};

export class IsometricRenderer {
  constructor(canvas, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = sim;

    this.camX = 0;
    this.camY = -40;
    this.zoom = 1.0;
    this.rotation = 0;

    this.hoverTile = null;
    this.selectedTile = null;
    this.activeTool = null;
    this.overlay = 'normal';

    this.sprites = new SpriteLoader();
    this.backgrounds = new SpriteLoader(BACKGROUND_MANIFEST);
    this.brushPattern = this.buildBrushPattern();
    this.dirtPattern = this.buildDirtPattern();
    this.stonePattern = this.buildStonePattern();
    this.synergyBursts = [];
    this._previewCache = { key: '', result: null };

    this.time = 0;
    this.clouds = Array.from({ length: 8 }, (_, i) => ({
      x: i * 260 + Math.random() * 140,
      y: 38 + Math.random() * 110,
      scale: 0.7 + Math.random() * 0.85,
      speed: 7 + Math.random() * 8
    }));
    this.birds = Array.from({ length: 6 }, (_, i) => ({
      x: 100 + i * 190,
      y: 65 + (i % 3) * 32,
      speed: 28 + (i % 3) * 8,
      wing: Math.random() * Math.PI * 2
    }));
    this.particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.025,
      vy: 0.015 + Math.random() * 0.025,
      size: 2 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2
    }));
    this.raindrops = Array.from({ length: 95 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + Math.random() * 10,
      speed: 0.75 + Math.random() * 0.45
    }));

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this.centerOnTile(sim.startX, sim.startY);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, rect.width);
    this.height = Math.max(320, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  rotateCoord(x, y) {
    const n = GRID_SIZE - 1;
    switch (this.rotation & 3) {
      case 1: return { rx: n - y, ry: x };
      case 2: return { rx: n - x, ry: n - y };
      case 3: return { rx: y, ry: n - x };
      default: return { rx: x, ry: y };
    }
  }

  getScreenNeighbors(tile) {
    const rot = this.rotation & 3;
    const at = (edgeIdx) => {
      const d = CARDINAL_DIRS[(edgeIdx - rot + 4) & 3];
      return this.sim.tiles[tile.y + d.dy]?.[tile.x + d.dx] || null;
    };
    return {
      backRight: at(0),  // V0 -> V1
      frontRight: at(1), // V1 -> V2 (face direita)
      frontLeft: at(2),  // V2 -> V3 (face esquerda)
      backLeft: at(3)    // V3 -> V0
    };
  }

  tileToScreen(x, y, elev = 0) {
    const { rx, ry } = this.rotateCoord(x, y);
    const isoX = (rx - ry) * (TILE_W * 0.5);
    const isoY = (rx + ry) * (TILE_H * 0.5) - elev * ELEV_H;
    return {
      sx: this.width * 0.5 + (isoX - this.camX) * this.zoom,
      sy: this.height * 0.34 + (isoY - this.camY) * this.zoom
    };
  }

  centerOnTile(x, y) {
    const tile = this.sim.tiles[y]?.[x];
    const elev = tile ? tile.elev : 1;
    const { rx, ry } = this.rotateCoord(x, y);
    this.camX = (rx - ry) * (TILE_W * 0.5);
    this.camY = (rx + ry) * (TILE_H * 0.5) - elev * ELEV_H - 60;
  }

  pickTile(screenX, screenY) {
    const order = this.getDrawOrder();
    const hw = (TILE_W * 0.5) * this.zoom;
    const hh = (TILE_H * 0.5) * this.zoom;

    for (let i = order.length - 1; i >= 0; i--) {
      const tile = order[i];
      const { sx, sy } = this.tileToScreen(tile.x, tile.y, tile.elev);
      const dx = Math.abs(screenX - sx) / hw;
      const dy = Math.abs(screenY - sy) / hh;
      if (dx + dy <= 1.02) return tile;
    }
    return null;
  }

  getDrawOrder() {
    const list = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const { rx, ry } = this.rotateCoord(x, y);
        list.push({ tile: this.sim.tiles[y][x], depth: rx + ry });
      }
    }
    list.sort((a, b) => a.depth - b.depth);
    return list.map((item) => item.tile);
  }

  getDaylight() {
    const t = this.sim.timeOfDay;
    const sun = Math.sin((t - 0.18) * Math.PI * 1.45);
    const dayAmount = Math.max(0.18, Math.min(1, sun * 0.85 + 0.45));
    const dusk = Math.max(0, 1 - Math.abs(t - 0.78) * 8) + Math.max(0, 1 - Math.abs(t - 0.24) * 8);
    const isNight = dayAmount < 0.42;
    return { dayAmount, dusk: Math.min(1, dusk), isNight };
  }

  render(dt) {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();
    try {
      ctx.scale(this.dpr, this.dpr);

      const season = this.sim.getSeason();
      const weather = this.sim.getWeather();
      const light = this.getDaylight();

      // Ancora texturas pictóricas no espaço do mundo (não deslizam ao mover a câmera)
      if (typeof DOMMatrix === 'function') {
        const ox = this.width * 0.5 - this.camX * this.zoom;
        const oy = this.height * 0.34 - this.camY * this.zoom;
        const m = new DOMMatrix().translate(ox, oy).scale(this.zoom, this.zoom);
        if (this.brushPattern && typeof this.brushPattern.setTransform === 'function') {
          this.brushPattern.setTransform(m);
        }
        if (this.dirtPattern && typeof this.dirtPattern.setTransform === 'function') {
          this.dirtPattern.setTransform(m);
        }
        if (this.stonePattern && typeof this.stonePattern.setTransform === 'function') {
          this.stonePattern.setTransform(m);
        }
      }

      this.drawSkyAndMountains(ctx, season, weather, light, dt);

      const order = this.getDrawOrder();
      for (const tile of order) {
        this.drawTile(ctx, tile, season, weather, light);
      }

      this.drawAnimals(ctx);
      this.drawCarts(ctx);
      this.drawCitizens(ctx);

      if (light.isNight || light.dusk > 0.45) {
        this.drawNightLights(ctx, order, light);
      }

      if (this.synergyBursts.length > 0) {
        this.drawSynergyBursts(ctx, dt);
      }

      if (this.hoverTile) {
        this.drawHoverAndPreview(ctx, this.hoverTile);
      }
      if (this.selectedTile) {
        this.drawTileHighlight(ctx, this.selectedTile, '#fde68a', 2.6);
      }

      this.drawAtmosphere(ctx, season, weather, light, dt);
    } finally {
      ctx.restore();
    }
  }

  triggerSynergyGlow(coords) {
    if (!Array.isArray(coords)) return;
    const seen = new Set();
    for (const c of coords) {
      const key = `${c.x},${c.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      this.synergyBursts.push({ x: c.x, y: c.y, elapsed: 0, duration: 0.6 });
    }
  }

  drawSynergyBursts(ctx, dt) {
    const z = this.zoom;
    const hw = TILE_W * 0.5 * z;
    const hh = TILE_H * 0.5 * z;

    for (let i = this.synergyBursts.length - 1; i >= 0; i--) {
      const b = this.synergyBursts[i];
      b.elapsed += dt;
      if (b.elapsed >= b.duration) {
        this.synergyBursts.splice(i, 1);
        continue;
      }
      const tile = this.sim.tiles[b.y]?.[b.x];
      if (!tile) continue;
      const t = b.elapsed / b.duration;
      const alpha = (1 - t) * 0.88;
      const { sx, sy } = this.tileToScreen(b.x, b.y, tile.elev);

      ctx.beginPath();
      ctx.moveTo(sx, sy - hh);
      ctx.lineTo(sx + hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx - hw, sy);
      ctx.closePath();
      ctx.fillStyle = `rgba(74, 222, 128, ${(alpha * 0.28).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(134, 239, 172, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      const lift = t * 14 * z;
      const sc = 0.72 + t * 0.24;
      ctx.beginPath();
      ctx.moveTo(sx, sy - lift - hh * sc);
      ctx.lineTo(sx + hw * sc, sy - lift);
      ctx.lineTo(sx, sy - lift + hh * sc);
      ctx.lineTo(sx - hw * sc, sy - lift);
      ctx.closePath();
      ctx.strokeStyle = `rgba(187, 247, 208, ${(alpha * 0.8).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  renderMinimap(miniCanvas) {
    if (!miniCanvas) return;
    const mctx = miniCanvas.getContext('2d');
    const mw = miniCanvas.width;
    const mh = miniCanvas.height;
    const cell = mw / GRID_SIZE;

    mctx.clearRect(0, 0, mw, mh);
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.sim.tiles[y][x];
        let col = '#4f8b45';
        if (t.terrain === 'agua') col = '#38bdf8';
        else if (t.terrain === 'rocha') col = '#7c878c';
        else if (t.terrain === 'fertil') col = '#3f7d3a';
        else if (t.elev >= 3) col = '#6b9a54';

        if (t.tree > 0) col = '#1f5434';
        if (t.building) {
          const def = BUILDINGS[t.building.type];
          if (def?.isRoad) col = '#c9a675';
          else if (def?.housing) col = '#f59e0b';
          else if (def?.isFarm) col = '#a3e635';
          else if (def?.isLivestock) col = '#fb923c';
          else col = '#e2e8f0';
        }
        mctx.fillStyle = col;
        mctx.fillRect(x * cell, y * cell, cell + 0.4, cell + 0.4);
      }
    }
  }

  buildBrushPattern() {
    if (typeof document === 'undefined' || !this.ctx) return null;
    const off = document.createElement('canvas');
    off.width = 256;
    off.height = 256;
    const octx = off.getContext('2d');
    if (!octx) return null;

    // Micro pinceladas de guache e grão suave de grama (sem manchas circulares/ovais!)
    octx.lineCap = 'round';
    for (let i = 0; i < 240; i++) {
      const rx = tileHash(i, 3, 101) * 256;
      const ry = tileHash(i, 7, 202) * 256;
      const len = 3.5 + tileHash(i, 11, 303) * 6.5;
      const ang = (tileHash(i, 19, 606) - 0.5) * 0.55;
      const light = tileHash(i, 17, 505) > 0.48;
      octx.strokeStyle = light ? 'rgba(255, 252, 224, 0.036)' : 'rgba(24, 52, 20, 0.034)';
      octx.lineWidth = 1.0 + tileHash(i, 13, 404) * 1.1;
      octx.beginPath();
      octx.moveTo(rx, ry);
      octx.lineTo(rx + Math.cos(ang) * len, ry + Math.sin(ang) * len);
      octx.stroke();
    }
    return this.ctx.createPattern(off, 'repeat');
  }

  buildDirtPattern() {
    if (typeof document === 'undefined' || !this.ctx) return null;
    const off = document.createElement('canvas');
    off.width = 128;
    off.height = 128;
    const octx = off.getContext('2d');
    if (!octx) return null;

    // Base ocre/sienna quente em aquarela com variação orgânica de solo batido
    octx.fillStyle = '#bd925d';
    octx.fillRect(0, 0, 128, 128);

    for (let i = 0; i < 42; i++) {
      const rx = tileHash(i, 4, 701) * 128;
      const ry = tileHash(i, 8, 709) * 128;
      const rw = 8 + tileHash(i, 12, 719) * 16;
      const rh = 4 + tileHash(i, 16, 727) * 9;
      const warm = tileHash(i, 20, 733) > 0.48;
      octx.fillStyle = warm ? 'rgba(232, 198, 146, 0.22)' : 'rgba(122, 82, 44, 0.18)';
      octx.beginPath();
      octx.ellipse(rx, ry, rw * 0.5, rh * 0.5, (tileHash(i, 24, 739) - 0.5) * 1.4, 0, Math.PI * 2);
      octx.fill();
    }
    // Granulação fina de areia e pedrinhas sutis
    for (let i = 0; i < 210; i++) {
      const rx = tileHash(i, 3, 751) * 128;
      const ry = tileHash(i, 7, 757) * 128;
      const rad = 0.6 + tileHash(i, 11, 761) * 1.3;
      const tone = tileHash(i, 15, 769);
      octx.fillStyle = tone > 0.66
        ? 'rgba(244, 224, 186, 0.30)'
        : tone > 0.30
          ? 'rgba(116, 78, 42, 0.24)'
          : 'rgba(78, 52, 28, 0.26)';
      octx.beginPath();
      octx.arc(rx, ry, rad, 0, Math.PI * 2);
      octx.fill();
    }
    return this.ctx.createPattern(off, 'repeat');
  }

  buildStonePattern() {
    if (typeof document === 'undefined' || !this.ctx) return null;
    const off = document.createElement('canvas');
    off.width = 128;
    off.height = 128;
    const octx = off.getContext('2d');
    if (!octx) return null;

    // Rejunte marrom-acinzentado fino (harmonizando com vila-pedra.webp e praca.webp)
    octx.fillStyle = '#6e6353';
    octx.fillRect(0, 0, 128, 128);

    // Paleta quente: bege-areia, ocre claro e cinza-pedra suave
    const stoneTones = ['#cdbda1', '#c4b396', '#d4c6ac', '#b9ae98', '#c8b89b', '#b5aa94', '#d1c2a5'];
    const rows = 22;
    const rowH = 128 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 3.1 + (tileHash(r, 1, 811) - 0.5) * 1.4;
      let x = -8 + offset;
      let col = 0;
      while (x < 134) {
        const w = 4.6 + tileHash(r, col, 821) * 2.6; // ~4.6–7.2 px por pedra em 1x
        const h = rowH - 1.05;
        const tone = stoneTones[Math.floor(tileHash(r, col, 829) * stoneTones.length)];
        const jitterY = (tileHash(r, col, 839) - 0.5) * 0.45;
        const sw = w - 0.95;
        const sx = x + 0.45;
        const sy = y + 0.52 + jitterY;
        const rr = Math.min(1.25, sw * 0.28, h * 0.28);

        // Paralelepípedo pequeno e irregular com cantos suavemente arredondados
        octx.fillStyle = tone;
        octx.beginPath();
        octx.moveTo(sx + rr, sy);
        octx.lineTo(sx + sw - rr, sy);
        octx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + rr);
        octx.lineTo(sx + sw, sy + h - rr);
        octx.quadraticCurveTo(sx + sw, sy + h, sx + sw - rr, sy + h);
        octx.lineTo(sx + rr, sy + h);
        octx.quadraticCurveTo(sx, sy + h, sx, sy + h - rr);
        octx.lineTo(sx, sy + rr);
        octx.quadraticCurveTo(sx, sy, sx + rr, sy);
        octx.closePath();
        octx.fill();

        // Brilho quente discreto na face superior-esquerda
        octx.fillStyle = 'rgba(255, 248, 232, 0.20)';
        octx.fillRect(sx + 0.8, sy + 0.6, Math.max(1.2, sw * 0.55), Math.max(0.8, h * 0.28));

        // Micro pontinhos de musgo em alguns rejuntes
        if (tileHash(r, col, 863) > 0.82) {
          octx.fillStyle = 'rgba(92, 122, 58, 0.44)';
          octx.beginPath();
          octx.arc(x + 0.35, y + 0.45, 0.85, 0, Math.PI * 2);
          octx.fill();
        }

        x += w;
        col++;
      }
    }
    return this.ctx.createPattern(off, 'repeat');
  }

  getTimeBlend() {
    const t = ((this.sim.timeOfDay % 1) + 1) % 1;
    // Keyframes: 0.0 noite, 0.24 amanhecer, 0.5 meioDia, 0.78 porDoSol, 1.0 noite
    if (t < 0.24) {
      const k = t / 0.24;
      return { from: 'noite', to: 'amanhecer', mix: k };
    }
    if (t < 0.5) {
      const k = (t - 0.24) / 0.26;
      return { from: 'amanhecer', to: 'meioDia', mix: k };
    }
    if (t < 0.78) {
      const k = (t - 0.5) / 0.28;
      return { from: 'meioDia', to: 'porDoSol', mix: k };
    }
    const k = (t - 0.78) / 0.22;
    return { from: 'porDoSol', to: 'noite', mix: k };
  }

  drawBackgroundCover(ctx, img, w, h, alpha = 1) {
    if (!img || alpha <= 0.01) return;
    const iw = img.naturalWidth || 1280;
    const ih = img.naturalHeight || 720;
    const scale = Math.max((w + 28) / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const pShift = Math.max(-14, Math.min(14, -this.camX * 0.015));
    const dx = (w - dw) * 0.5 + pShift;
    const dy = (h - dh) * 0.36;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  drawSkyAndMountains(ctx, season, weather, light, dt) {
    const w = this.width;
    const h = this.height;

    const blend = this.getTimeBlend();
    const bgFrom = this.backgrounds.get(blend.from);
    const bgTo = this.backgrounds.get(blend.to);
    const hasBg = bgFrom || bgTo;

    if (hasBg) {
      ctx.fillStyle = light.isNight ? '#0f1c32' : '#4e7c9e';
      ctx.fillRect(0, 0, w, h);
      if (bgFrom) this.drawBackgroundCover(ctx, bgFrom.img, w, h, 1);
      if (bgTo) this.drawBackgroundCover(ctx, bgTo.img, w, h, bgFrom ? blend.mix : 1);

      // Véu nublado suave quando está chovendo ou com neblina serrana
      if (weather.id === 'chuva' && !light.isNight) {
        ctx.fillStyle = 'rgba(64, 88, 106, 0.34)';
        ctx.fillRect(0, 0, w, h);
      } else if (weather.id === 'neblina' && !light.isNight) {
        ctx.fillStyle = 'rgba(218, 232, 236, 0.22)';
        ctx.fillRect(0, 0, w, h);
      }

      // Pássaros suaves no céu diurno
      if (!light.isNight && weather.id !== 'chuva') {
        ctx.strokeStyle = 'rgba(25, 42, 48, 0.42)';
        ctx.lineWidth = 1.3;
        for (const b of this.birds) {
          b.x += b.speed * dt;
          b.wing += dt * 7;
          if (b.x > w + 60) b.x = -60;
          const flap = Math.sin(b.wing) * 3.5;
          ctx.beginPath();
          ctx.moveTo(b.x - 6, b.y + flap);
          ctx.quadraticCurveTo(b.x - 2, b.y - 3, b.x, b.y);
          ctx.quadraticCurveTo(b.x + 2, b.y - 3, b.x + 6, b.y + flap);
          ctx.stroke();
        }
      }

      // Gradiente suave fundindo o horizonte e acolhendo a base do diorama
      const haze = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.85);
      if (light.isNight) {
        haze.addColorStop(0, 'rgba(18, 30, 48, 0)');
        haze.addColorStop(0.5, 'rgba(20, 34, 50, 0.34)');
        haze.addColorStop(1, 'rgba(12, 22, 32, 0.62)');
      } else if (weather.id === 'chuva') {
        haze.addColorStop(0, 'rgba(170, 192, 202, 0)');
        haze.addColorStop(0.5, 'rgba(154, 178, 186, 0.30)');
        haze.addColorStop(1, 'rgba(92, 122, 114, 0.46)');
      } else {
        haze.addColorStop(0, 'rgba(225, 240, 234, 0)');
        haze.addColorStop(0.5, 'rgba(195, 222, 210, 0.24)');
        haze.addColorStop(1, 'rgba(104, 140, 114, 0.40)');
      }
      ctx.fillStyle = haze;
      ctx.fillRect(0, h * 0.24, w, h * 0.76);
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    if (light.isNight) {
      grad.addColorStop(0, '#0f1c32');
      grad.addColorStop(0.55, '#1d324d');
      grad.addColorStop(1, '#2d4659');
    } else if (weather.id === 'chuva') {
      grad.addColorStop(0, '#4f6578');
      grad.addColorStop(1, '#98acb8');
    } else if (light.dusk > 0.35) {
      grad.addColorStop(0, '#3a5f8a');
      grad.addColorStop(0.55, '#d98a64');
      grad.addColorStop(1, '#f4cfa0');
    } else {
      grad.addColorStop(0, season.skyTop);
      grad.addColorStop(1, season.skyBottom);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sol / Lua
    const celestialX = w * (0.14 + this.sim.timeOfDay * 0.72);
    const celestialY = h * (0.24 - Math.sin(this.sim.timeOfDay * Math.PI) * 0.14);
    if (light.isNight) {
      ctx.fillStyle = 'rgba(255, 250, 230, 0.75)';
      for (let i = 0; i < 36; i++) {
        const sx = (i * 197.3) % w;
        const sy = (i * 73.1) % (h * 0.28);
        ctx.beginPath();
        ctx.arc(sx, sy, i % 3 === 0 ? 1.6 : 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef6d8';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.14, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (weather.id !== 'chuva') {
      const sunGlow = ctx.createRadialGradient(celestialX, celestialY, 6, celestialX, celestialY, 72);
      sunGlow.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
      sunGlow.addColorStop(0.35, 'rgba(255, 224, 145, 0.38)');
      sunGlow.addColorStop(1, 'rgba(255, 224, 145, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nuvens
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > w + 180) c.x = -180;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = light.isNight
        ? 'rgba(180, 200, 225, 0.14)'
        : weather.id === 'chuva'
          ? 'rgba(100, 118, 134, 0.68)'
          : light.dusk > 0.35
            ? 'rgba(255, 222, 195, 0.55)'
            : 'rgba(255, 255, 255, 0.62)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.arc(24, -6, 30, 0, Math.PI * 2);
      ctx.arc(54, 0, 22, 0, Math.PI * 2);
      ctx.arc(26, 8, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pássaros voando no céu diurno
    if (!light.isNight && weather.id !== 'chuva') {
      ctx.strokeStyle = 'rgba(30, 50, 55, 0.55)';
      ctx.lineWidth = 1.4;
      for (const b of this.birds) {
        b.x += b.speed * dt;
        b.wing += dt * 7;
        if (b.x > w + 60) b.x = -60;
        const flap = Math.sin(b.wing) * 3.5;
        ctx.beginPath();
        ctx.moveTo(b.x - 6, b.y + flap);
        ctx.quadraticCurveTo(b.x - 2, b.y - 3, b.x, b.y);
        ctx.quadraticCurveTo(b.x + 2, b.y - 3, b.x + 6, b.y + flap);
        ctx.stroke();
      }
    }

    // Montanhas panorâmicas em 3 camadas (fallback sem imagem)
    const pShift = -this.camX * 0.04;
    const mBaseY = h * 0.42;

    const layers = [
      {
        color: light.isNight ? '#1b2e43' : season.id === 'outono' ? '#6c879f' : '#6b94b4',
        amp: 78, yOff: -55, freq: 0.0026, phase: 0.5, parallax: 0.3
      },
      {
        color: light.isNight ? '#17313d' : season.id === 'inverno' ? '#5c7c8e' : '#4c7c79',
        amp: 62, yOff: -12, freq: 0.0038, phase: 2.1, parallax: 0.6
      },
      {
        color: light.isNight ? '#14292d' : season.id === 'outono' ? '#516f53' : '#35664c',
        amp: 44, yOff: 28, freq: 0.0052, phase: 4.0, parallax: 0.95
      }
    ];

    for (const L of layers) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 24; x += 24) {
        const wx = x - pShift * L.parallax;
        const ridge =
          Math.sin(wx * L.freq + L.phase) * L.amp +
          Math.sin(wx * L.freq * 2.3 + L.phase * 1.7) * (L.amp * 0.36) +
          Math.cos(wx * L.freq * 0.6) * (L.amp * 0.25);
        ctx.lineTo(x, mBaseY + L.yOff - Math.abs(ridge));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = L.color;
      ctx.fill();
    }

    const mist = ctx.createLinearGradient(0, h * 0.28, 0, h * 0.62);
    mist.addColorStop(0, 'rgba(235, 245, 240, 0)');
    mist.addColorStop(0.55, light.isNight ? 'rgba(20, 38, 48, 0.45)' : 'rgba(230, 244, 238, 0.32)');
    mist.addColorStop(1, light.isNight ? 'rgba(15, 29, 36, 0.92)' : 'rgba(179, 209, 186, 0.85)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.28, w, h * 0.72);
  }

  getTerrainColors(tile, season, weather, light) {
    // Ondulação cromática suave de baixa frequência (zero efeito xadrez!)
    const wave =
      Math.sin(tile.x * 0.31 + tile.y * 0.21) * 4.8 +
      Math.cos(tile.x * 0.19 - tile.y * 0.29) * 3.4 +
      (tileHash(tile.x, tile.y, 3) - 0.5) * 2.0;
    const toneDelta = Math.round(wave);

    if (tile.terrain === 'agua') {
      const shift = Math.round(Math.sin(tile.x * 0.45 + tile.y * 0.38) * 5);
      const baseWater = light?.isNight
        ? '#215475'
        : weather?.id === 'chuva'
          ? '#327699'
          : '#3184ab';
      return {
        top: shadeHex(baseWater, shift),
        left: '#215b7a',
        right: '#17445e',
        lipL: null,
        lipR: null
      };
    }

    // Mistura suave 3x3 entre prado, várzea fértil, encosta e base natural das rochas (zero placa cinza!)
    const pal = SEASON_GRASS_RGB[season.id] || SEASON_GRASS_RGB.primavera;
    const isRockTile = tile.terrain === 'rocha';
    const baseSelf = isRockTile ? pal.encosta : (pal[tile.terrain] || pal.prado);
    let r = baseSelf[0] * 1.4;
    let g = baseSelf[1] * 1.4;
    let b = baseSelf[2] * 1.4;
    let wSum = 1.4;

    for (let i = 0; i < 4; i++) {
      const nt = this.sim.tiles[tile.y + CARDINAL_DIRS[i].dy]?.[tile.x + CARDINAL_DIRS[i].dx];
      if (nt && nt.terrain !== 'agua') {
        const nc = nt.terrain === 'rocha' ? pal.encosta : (pal[nt.terrain] || pal.prado);
        r += nc[0] * 0.35;
        g += nc[1] * 0.35;
        b += nc[2] * 0.35;
        wSum += 0.35;
      }
    }
    // Toque terroso-pedregoso muito sutil sob afloramentos de encosta alta, mantendo a grama integrada
    const ar = r / wSum + (isRockTile ? 3 : 0);
    const ag = g / wSum - (isRockTile ? 4 : 0);
    const ab = b / wSum + (isRockTile ? 1 : 0);
    const elevLight = (tile.elev - 1) * 3.0;

    // Paredes de relevo em terra quente mais macia e menos geométrica
    const leftWall = season.id === 'outono' ? '#8c6e50' : season.id === 'inverno' ? '#80705e' : '#8a6c4e';
    const rightWall = season.id === 'outono' ? '#69513b' : season.id === 'inverno' ? '#605245' : '#664f39';
    const lipL = rgbStr(ar - 12, ag - 10, ab - 8, 3);
    const lipR = rgbStr(ar - 28, ag - 24, ab - 20, 0);

    return {
      top: rgbStr(ar, ag, ab, Math.round(toneDelta + elevLight)),
      left: leftWall,
      right: rightWall,
      lipL,
      lipR
    };
  }

  drawRiverBanks(ctx, tile, sx, sy, hw, hh, z, season) {
    if (tile.terrain === 'agua') return;
    const rot = this.rotation & 3;
    const verts = [
      [sx, sy - hh],
      [sx + hw, sy],
      [sx, sy + hh],
      [sx - hw, sy]
    ];

    for (let i = 0; i < 4; i++) {
      const nt = this.sim.tiles[tile.y + CARDINAL_DIRS[i].dy]?.[tile.x + CARDINAL_DIRS[i].dx];
      if (!nt || nt.terrain !== 'agua') continue;
      const edgeIdx = (i + rot) & 3;
      const a = verts[edgeIdx];
      const b = verts[(edgeIdx + 1) & 3];
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;

      // Margem suave de areia/terra úmida recuada para dentro da grama
      const inX = sx + (mx - sx) * 0.84;
      const inY = sy + (my - sy) * 0.84;
      ctx.fillStyle = 'rgba(164, 142, 102, 0.34)';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(sx + (b[0] - sx) * 0.82, sy + (b[1] - sy) * 0.82);
      ctx.lineTo(sx + (a[0] - sx) * 0.82, sy + (a[1] - sy) * 0.82);
      ctx.closePath();
      ctx.fill();

      // Pedrinhas lisas de rio quebrando a linha reta da margem
      const h = tileHash(tile.x, tile.y, 131 + i);
      if (h > 0.28) {
        const px = a[0] * 0.38 + b[0] * 0.62 + (sx - mx) * 0.14;
        const py = a[1] * 0.38 + b[1] * 0.62 + (sy - my) * 0.14;
        ctx.fillStyle = 'rgba(128, 132, 120, 0.62)';
        ctx.beginPath();
        ctx.ellipse(px, py, 2.7 * z, 1.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(168, 166, 152, 0.55)';
        ctx.beginPath();
        ctx.ellipse(px + 3.6 * z, py + 1.2 * z, 1.8 * z, 1.1 * z, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tufos delicados de junco/taboa na beira d'água (quando não há construção nem árvore)
      if (!tile.building && tile.tree === 0 && h < 0.66) {
        const sway = Math.sin(this.time * 1.9 + tile.x + tile.y + i) * 1.1 * z;
        ctx.strokeStyle = season.id === 'outono' ? 'rgba(116, 118, 48, 0.72)' : 'rgba(48, 102, 46, 0.74)';
        ctx.lineWidth = Math.max(0.9, 1.25 * z);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(inX - 2.5 * z, inY + 0.5 * z);
        ctx.lineTo(inX - 4.2 * z + sway, inY - 5.2 * z);
        ctx.moveTo(inX, inY);
        ctx.lineTo(inX + 0.8 * z + sway, inY - 6.4 * z);
        ctx.moveTo(inX + 2.5 * z, inY + 0.6 * z);
        ctx.lineTo(inX + 4.4 * z + sway, inY - 4.6 * z);
        ctx.stroke();
        if (h < 0.34) {
          ctx.fillStyle = '#6f4a28';
          ctx.beginPath();
          ctx.ellipse(inX + 0.8 * z + sway, inY - 6.8 * z, 1.1 * z, 2.2 * z, 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  drawOrganicGroundDetails(ctx, tile, sx, sy, z, season) {
    const h1 = tileHash(tile.x, tile.y, 7);
    const h2 = tileHash(tile.x, tile.y, 13);
    const h3 = tileHash(tile.x, tile.y, 23);

    // 1. Afloramentos rochosos integrados diretamente sobre a encosta verde (sem placa cinza!)
    if (tile.terrain === 'rocha') {
      if (tile.rock || h1 < 0.72) {
        const rockKey = tileHash(tile.x, tile.y, 41) < 0.5 ? 'rocha-1' : 'rocha-2';
        const rockSprite = this.sprites.get(rockKey);
        const rScale = tile.rock ? 0.94 + h2 * 0.18 : 0.76 + h2 * 0.24;
        const rx = sx + (h3 - 0.5) * 8 * z;
        const ry = sy + (h2 - 0.5) * 3.5 * z;
        if (rockSprite) {
          const flipX = tileHash(tile.x, tile.y, 53) < 0.5;
          this.drawSpriteWithShadow(ctx, rockSprite, rx, ry, z, { flipX, scale: rScale, shadowAlpha: 0.16 });
          if (h3 > 0.70) {
            const subKey = rockKey === 'rocha-1' ? 'rocha-2' : 'rocha-1';
            const subSprite = this.sprites.get(subKey);
            if (subSprite) {
              this.drawSpriteWithShadow(ctx, subSprite, sx - (h3 - 0.5) * 13 * z, sy + 3 * z, z, {
                flipX: !flipX,
                scale: 0.54,
                shadowAlpha: 0.14
              });
            }
          }
        } else {
          ctx.fillStyle = '#7c8277';
          ctx.beginPath();
          ctx.ellipse(rx, ry - 2 * z, 9 * z, 5.2 * z, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#a4aa9c';
          ctx.beginPath();
          ctx.ellipse(rx - 2 * z, ry - 4 * z, 5 * z, 2.8 * z, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Pequenas pedrinhas e tufos discretos de altitude nos vãos entre rochas
        ctx.fillStyle = 'rgba(128, 124, 108, 0.42)';
        ctx.beginPath();
        ctx.ellipse(sx - 4 * z, sy + 1 * z, 2.4 * z, 1.3 * z, 0.2, 0, Math.PI * 2);
        ctx.ellipse(sx + 5 * z, sy - 1 * z, 1.8 * z, 1.0 * z, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = season.id === 'outono' ? 'rgba(98, 108, 44, 0.38)' : 'rgba(48, 96, 40, 0.36)';
        ctx.lineWidth = Math.max(0.8, 1.0 * z);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx - 1.5 * z, sy - 2.6 * z, sx - 3 * z, sy - 3.6 * z);
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + 1 * z, sy - 2.8 * z, sx + 2.4 * z, sy - 3.8 * z);
        ctx.stroke();
      }
      return;
    }

    // 2. Micro tufos discretos de capim em arco (baixíssimo contraste, zero manchas redondas!)
    if (h1 < 0.36) {
      const gx = sx + (h2 - 0.5) * 26 * z;
      const gy = sy + (tileHash(tile.x, tile.y, 19) - 0.5) * 11 * z;
      ctx.strokeStyle = season.id === 'outono'
        ? 'rgba(98, 108, 42, 0.32)'
        : season.id === 'inverno'
          ? 'rgba(86, 112, 82, 0.28)'
          : 'rgba(46, 98, 38, 0.30)';
      ctx.lineWidth = Math.max(0.75, 0.95 * z);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx - 1.4 * z, gy - 2.4 * z, gx - 2.8 * z, gy - 3.4 * z);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 0.5 * z, gy - 2.8 * z, gx + 1.6 * z, gy - 3.8 * z);
      if (h3 > 0.55) {
        ctx.moveTo(gx + 1.2 * z, gy + 0.2 * z);
        ctx.quadraticCurveTo(gx + 2.6 * z, gy - 1.6 * z, gx + 3.4 * z, gy - 2.4 * z);
      }
      ctx.stroke();
    }

    // 3. Pedras de encosta
    if (tile.rock) {
      const rockKey = tileHash(tile.x, tile.y, 41) < 0.5 ? 'rocha-1' : 'rocha-2';
      const rockSprite = this.sprites.get(rockKey);
      if (rockSprite) {
        const flipX = tileHash(tile.x, tile.y, 53) < 0.5;
        this.drawSpriteWithShadow(ctx, rockSprite, sx, sy, z, { flipX, scale: 0.86 + h2 * 0.20, shadowAlpha: 0.16 });
      } else {
        ctx.fillStyle = '#80877f';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 2 * z, 8 * z, 5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a8afa4';
        ctx.beginPath();
        ctx.ellipse(sx - 2 * z, sy - 4 * z, 4 * z, 2.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // 4. Pequenos seixos discretos no campo
    if (h2 > 0.90) {
      const px = sx + (h1 - 0.5) * 22 * z;
      const py = sy + (tileHash(tile.x, tile.y, 29) - 0.5) * 10 * z;
      ctx.fillStyle = 'rgba(118, 118, 104, 0.36)';
      ctx.beginPath();
      ctx.ellipse(px, py, 1.9 * z, 1.1 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Pequenas flores silvestres delicadas (sem disco verde escuro de fundo)
    if (tile.flowers && season.id !== 'inverno' && h1 > 0.48) {
      const fx = sx + (tileHash(tile.x, tile.y, 37) - 0.5) * 22 * z;
      const fy = sy + (tileHash(tile.x, tile.y, 43) - 0.5) * 10 * z;

      const palette = season.id === 'primavera'
        ? ['rgba(252, 236, 134, 0.82)', 'rgba(246, 194, 214, 0.78)', 'rgba(228, 220, 250, 0.76)']
        : season.id === 'outono'
          ? ['rgba(240, 206, 118, 0.68)', 'rgba(228, 170, 98, 0.66)', 'rgba(240, 230, 188, 0.64)']
          : ['rgba(250, 238, 162, 0.74)', 'rgba(240, 244, 226, 0.68)', 'rgba(214, 230, 250, 0.70)'];
      const colA = palette[Math.floor(h2 * palette.length) % palette.length];
      const colB = palette[Math.floor(h3 * palette.length) % palette.length];

      ctx.fillStyle = colA;
      ctx.beginPath();
      ctx.arc(fx - 1.2 * z, fy - 0.3 * z, 1.05 * z, 0, Math.PI * 2);
      ctx.arc(fx + 2.8 * z, fy + 0.7 * z, 0.95 * z, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colB;
      ctx.beginPath();
      ctx.arc(fx + 1.0 * z, fy - 1.3 * z, 0.95 * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRiverSurface(ctx, tile, sx, sy, hw, hh, z, weather, light, neighbors) {
    const verts = [
      [sx, sy - hh], // 0: Top
      [sx + hw, sy], // 1: Right
      [sx, sy + hh], // 2: Bottom
      [sx - hw, sy]  // 3: Left
    ];

    // 1. Profundidade de margem: sombra de barranco nas bordas traseiras (backLeft/backRight)
    // e raso cristalino quente nas bordas frontais (frontLeft/frontRight)
    const bankDepth = 0.28;
    const drawEdgeBand = (vA, vB, fill) => {
      const ixA = vA[0] + (sx - vA[0]) * bankDepth;
      const iyA = vA[1] + (sy - vA[1]) * bankDepth;
      const ixB = vB[0] + (sx - vB[0]) * bankDepth;
      const iyB = vB[1] + (sy - vB[1]) * bankDepth;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(vA[0], vA[1]);
      ctx.lineTo(vB[0], vB[1]);
      ctx.lineTo(ixB, iyB);
      ctx.lineTo(ixA, iyA);
      ctx.closePath();
      ctx.fill();
    };

    const isLand = (nt) => nt && nt.terrain !== 'agua';
    if (isLand(neighbors.backRight)) {
      drawEdgeBand(verts[0], verts[1], 'rgba(14, 48, 66, 0.34)');
    }
    if (isLand(neighbors.backLeft)) {
      drawEdgeBand(verts[3], verts[0], 'rgba(18, 56, 74, 0.26)');
    }
    if (isLand(neighbors.frontRight)) {
      drawEdgeBand(verts[1], verts[2], 'rgba(104, 184, 186, 0.24)');
    }
    if (isLand(neighbors.frontLeft)) {
      drawEdgeBand(verts[2], verts[3], 'rgba(116, 194, 192, 0.28)');
    }

    // 2. Direção orgânica da correnteza seguindo os tiles vizinhos de rio
    let flowX = 1;
    let flowY = 0.5;
    if (neighbors.frontLeft?.terrain === 'agua') { flowX = -1; flowY = 0.5; }
    else if (neighbors.frontRight?.terrain === 'agua') { flowX = 1; flowY = 0.5; }
    else if (neighbors.backLeft?.terrain === 'agua') { flowX = 1; flowY = 0.5; }
    const flen = Math.hypot(flowX, flowY) || 1;
    const fx = flowX / flen;
    const fy = flowY / flen;
    const px = -fy;
    const py = fx;

    const phase = (this.time * 0.48 + tileHash(tile.x, tile.y, 67)) % 1;
    const drift = (phase - 0.5) * 14 * z;
    const ribbonAlpha = Math.sin(phase * Math.PI) * (light.isNight ? 0.24 : 0.40);

    // 3. Fitas fluidas e brilhantes da correnteza
    ctx.strokeStyle = light.isNight
      ? `rgba(176, 214, 245, ${ribbonAlpha.toFixed(3)})`
      : `rgba(224, 248, 255, ${ribbonAlpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(0.9, 1.35 * z);
    ctx.lineCap = 'round';
    const cx = sx + fx * drift;
    const cy = sy + fy * drift;
    const seg = 9.5 * z;
    ctx.beginPath();
    ctx.moveTo(cx - fx * seg, cy - fy * seg);
    ctx.quadraticCurveTo(cx + px * 2.2 * z, cy + py * 2.2 * z, cx + fx * seg, cy + fy * seg);
    ctx.stroke();

    const phase2 = (this.time * 0.42 + tileHash(tile.x, tile.y, 73) + 0.5) % 1;
    const drift2 = (phase2 - 0.5) * 12 * z;
    const alpha2 = Math.sin(phase2 * Math.PI) * (light.isNight ? 0.18 : 0.30);
    ctx.strokeStyle = `rgba(205, 242, 255, ${alpha2.toFixed(3)})`;
    const c2x = sx + px * 5.2 * z + fx * drift2;
    const c2y = sy + py * 3.0 * z + fy * drift2;
    ctx.beginPath();
    ctx.moveTo(c2x - fx * 7 * z, c2y - fy * 7 * z);
    ctx.quadraticCurveTo(c2x - px * 1.6 * z, c2y - py * 1.6 * z, c2x + fx * 7 * z, c2y + fy * 7 * z);
    ctx.stroke();

    // 4. Cintilação pontual do sol ou pingos de chuva no espelho d'água
    if (weather?.id === 'chuva') {
      const rp = (this.time * 1.3 + tileHash(tile.x, tile.y, 97)) % 1;
      if (tileHash(tile.x, tile.y, 101) > 0.38) {
        const rx = sx + (tileHash(tile.x, tile.y, 103) - 0.5) * 18 * z;
        const ry = sy + (tileHash(tile.x, tile.y, 107) - 0.5) * 9 * z;
        ctx.strokeStyle = `rgba(220, 244, 255, ${((1 - rp) * 0.45).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.7, 0.9 * z);
        ctx.beginPath();
        ctx.ellipse(rx, ry, (2 + rp * 7) * z, (1 + rp * 3.5) * z, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (!light.isNight) {
      const glint = Math.sin(this.time * 2.8 + tile.x * 2.1 + tile.y * 1.7);
      if (glint > 0.72) {
        const gx = sx + (tileHash(tile.x, tile.y, 109) - 0.5) * 16 * z;
        const gy = sy + (tileHash(tile.x, tile.y, 113) - 0.5) * 8 * z;
        ctx.fillStyle = `rgba(255, 253, 232, ${((glint - 0.72) * 2.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(gx, gy, 2.2 * z, 1.0 * z, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Espuma orgânica quebrada e recuada perto das margens (sem linhas retas brancas!)
    const landEdges = [
      [neighbors.backRight, verts[0], verts[1]],
      [neighbors.frontRight, verts[1], verts[2]],
      [neighbors.frontLeft, verts[2], verts[3]],
      [neighbors.backLeft, verts[3], verts[0]]
    ];
    ctx.strokeStyle = light.isNight ? 'rgba(186, 218, 242, 0.20)' : 'rgba(232, 249, 255, 0.42)';
    ctx.lineWidth = Math.max(0.85, 1.25 * z);
    const foamPulse = Math.sin(this.time * 2.1 + tile.x + tile.y) * 0.03;
    for (let i = 0; i < 4; i++) {
      const [nt, a, b] = landEdges[i];
      if (!isLand(nt)) continue;
      const inset = 0.14 + foamPulse;
      const p1x = a[0] * 0.78 + b[0] * 0.22;
      const p1y = a[1] * 0.78 + b[1] * 0.22;
      const p2x = a[0] * 0.24 + b[0] * 0.76;
      const p2y = a[1] * 0.24 + b[1] * 0.76;
      const m1x = p1x + (sx - p1x) * inset;
      const m1y = p1y + (sy - p1y) * inset;
      const m2x = p2x + (sx - p2x) * inset;
      const m2y = p2y + (sy - p2y) * inset;
      const cmx = (m1x + m2x) * 0.5 + (sx - (m1x + m2x) * 0.5) * 0.08;
      const cmy = (m1y + m2y) * 0.5 + (sy - (m1y + m2y) * 0.5) * 0.08;
      ctx.beginPath();
      ctx.moveTo(m1x, m1y);
      ctx.quadraticCurveTo(cmx, cmy, m2x, m2y);
      ctx.stroke();
    }
  }

  drawCliffFace(ctx, isLeft, sx, sy, hw, hh, pad, blockH, dropH, isOuter, tile, colors, z) {
    const xOut = isLeft ? sx - hw - pad : sx + hw + pad;
    const xMid = sx;
    const yOutTop = sy;
    const yMidTop = sy + hh + pad;

    // 1. Sombra atmosférica suave abaixo da saia externa da maquete
    if (isOuter) {
      const shH = 9 * z;
      ctx.fillStyle = 'rgba(12, 24, 20, 0.24)';
      ctx.beginPath();
      ctx.moveTo(xOut, yOutTop + blockH);
      ctx.lineTo(xMid, yMidTop + blockH);
      ctx.lineTo(xMid, yMidTop + blockH + shH);
      ctx.lineTo(xOut, yOutTop + blockH + shH);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Corpo principal da face lateral
    ctx.beginPath();
    ctx.moveTo(xOut, yOutTop);
    ctx.lineTo(xMid, yMidTop);
    ctx.lineTo(xMid, yMidTop + blockH);
    ctx.lineTo(xOut, yOutTop + blockH);
    ctx.closePath();
    ctx.fillStyle = isLeft ? colors.left : colors.right;
    ctx.fill();

    // 3. Estratos suaves na borda da maquete ou em barrancos altos
    if (tile.terrain !== 'agua' && (isOuter || dropH >= 14 * z)) {
      const rockStart = isOuter ? Math.min(blockH * 0.50, 16 * z) : Math.min(dropH * 0.48, 12 * z);
      const rockEnd = isOuter ? blockH : Math.min(blockH, dropH + 4 * z);
      if (rockEnd > rockStart + 2) {
        ctx.fillStyle = isLeft ? 'rgba(98, 84, 68, 0.38)' : 'rgba(66, 54, 44, 0.42)';
        ctx.beginPath();
        ctx.moveTo(xOut, yOutTop + rockStart);
        ctx.lineTo(xMid, yMidTop + rockStart);
        ctx.lineTo(xMid, yMidTop + rockEnd);
        ctx.lineTo(xOut, yOutTop + rockEnd);
        ctx.closePath();
        ctx.fill();
      }
      if (isOuter) {
        const baseY = blockH * 0.78;
        ctx.fillStyle = isLeft ? 'rgba(64, 54, 46, 0.48)' : 'rgba(42, 36, 32, 0.54)';
        ctx.beginPath();
        ctx.moveTo(xOut, yOutTop + baseY);
        ctx.lineTo(xMid, yMidTop + baseY);
        ctx.lineTo(xMid, yMidTop + blockH);
        ctx.lineTo(xOut, yOutTop + blockH);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 4. Franja orgânica e suave de grama caindo sobre a crista do barranco
    if (tile.terrain !== 'agua' && colors.lipL && (isOuter || dropH > 2 * z)) {
      const lipBase = Math.max(1.8, 2.8 * z);
      const h = tileHash(tile.x, tile.y, isLeft ? 173 : 181);
      ctx.fillStyle = isLeft ? colors.lipL : colors.lipR;
      ctx.beginPath();
      ctx.moveTo(xOut, yOutTop);
      ctx.lineTo(xMid, yMidTop);
      const p80x = xMid * 0.8 + xOut * 0.2;
      const p80y = yMidTop * 0.8 + yOutTop * 0.2;
      const p55x = xMid * 0.55 + xOut * 0.45;
      const p55y = yMidTop * 0.55 + yOutTop * 0.45;
      const p30x = xMid * 0.3 + xOut * 0.7;
      const p30y = yMidTop * 0.3 + yOutTop * 0.7;
      ctx.lineTo(xMid, yMidTop + lipBase * 0.85);
      ctx.quadraticCurveTo(p80x, p80y + lipBase * (1.25 + h * 0.55), p55x, p55y + lipBase * 0.82);
      ctx.quadraticCurveTo(p30x, p30y + lipBase * (1.35 - h * 0.35), xOut, yOutTop + lipBase * 0.85);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawTile(ctx, tile, season, weather, light) {
    const { sx, sy } = this.tileToScreen(tile.x, tile.y, tile.elev);
    const z = this.zoom;
    const hw = TILE_W * 0.5 * z;
    const hh = TILE_H * 0.5 * z;
    const pad = 0.7; // fecha frestas sub-pixel entre tiles adjacentes
    const n = this.getScreenNeighbors(tile);

    const outerLeft = !n.frontLeft;
    const outerRight = !n.frontRight;
    const dropLeft = outerLeft ? (tile.elev * ELEV_H + 22) * z : Math.max(0, (tile.elev - n.frontLeft.elev) * ELEV_H * z);
    const dropRight = outerRight ? (tile.elev * ELEV_H + 22) * z : Math.max(0, (tile.elev - n.frontRight.elev) * ELEV_H * z);
    const blockH = (outerLeft || outerRight)
      ? (tile.elev * ELEV_H + 22) * z
      : (tile.elev * ELEV_H + 12) * z;

    const colors = this.getTerrainColors(tile, season, weather, light);

    // Faces laterais (desenha sólido sempre; adiciona detalhamento geológico e franja onde visível)
    if (outerLeft || dropLeft > 0) {
      this.drawCliffFace(ctx, true, sx, sy, hw, hh, pad, blockH, dropLeft, outerLeft, tile, colors, z);
    } else {
      ctx.beginPath();
      ctx.moveTo(sx - hw - pad, sy);
      ctx.lineTo(sx, sy + hh + pad);
      ctx.lineTo(sx, sy + hh + blockH);
      ctx.lineTo(sx - hw - pad, sy + blockH);
      ctx.closePath();
      ctx.fillStyle = colors.left;
      ctx.fill();
    }

    if (outerRight || dropRight > 0) {
      this.drawCliffFace(ctx, false, sx, sy, hw, hh, pad, blockH, dropRight, outerRight, tile, colors, z);
    } else {
      ctx.beginPath();
      ctx.moveTo(sx + hw + pad, sy);
      ctx.lineTo(sx, sy + hh + pad);
      ctx.lineTo(sx, sy + hh + blockH);
      ctx.lineTo(sx + hw + pad, sy + blockH);
      ctx.closePath();
      ctx.fillStyle = colors.right;
      ctx.fill();
    }

    // Face superior expandida (zero frestas e zero grade!)
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh - pad);
    ctx.lineTo(sx + hw + pad, sy);
    ctx.lineTo(sx, sy + hh + pad);
    ctx.lineTo(sx - hw - pad, sy);
    ctx.closePath();
    ctx.fillStyle = colors.top;
    ctx.fill();

    // Textura pictórica ancorada ao mundo unificando todos os tiles de grama
    if (this.brushPattern && tile.terrain !== 'agua') {
      ctx.fillStyle = this.brushPattern;
      ctx.fill();
    }

    // Oclusão Ambiental (AO) 3D: barrancos mais altos atrás projetam sombra macia sobre o terraço inferior
    if (tile.terrain !== 'agua') {
      const aoLeft = n.backLeft && n.backLeft.elev > tile.elev ? (n.backLeft.elev - tile.elev) : 0;
      const aoRight = n.backRight && n.backRight.elev > tile.elev ? (n.backRight.elev - tile.elev) : 0;
      if (aoLeft > 0) {
        const w = Math.min(0.42, 0.24 + aoLeft * 0.08);
        ctx.fillStyle = `rgba(22, 42, 24, ${Math.min(0.28, 0.13 + aoLeft * 0.06).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(sx - hw, sy);
        ctx.lineTo(sx, sy - hh);
        ctx.lineTo(sx + (0) * w, sy - hh + hh * w);
        ctx.lineTo(sx - hw + hw * w, sy);
        ctx.closePath();
        ctx.fill();
      }
      if (aoRight > 0) {
        const w = Math.min(0.46, 0.26 + aoRight * 0.09);
        ctx.fillStyle = `rgba(18, 36, 26, ${Math.min(0.32, 0.16 + aoRight * 0.07).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy - hh);
        ctx.lineTo(sx + hw, sy);
        ctx.lineTo(sx + hw - hw * w, sy);
        ctx.lineTo(sx, sy - hh + hh * w);
        ctx.closePath();
        ctx.fill();
      }

      // Realce sutil de sol na crista de terraços expostos
      if (dropLeft > 0) {
        ctx.strokeStyle = 'rgba(255, 250, 212, 0.24)';
        ctx.lineWidth = Math.max(0.9, 1.3 * z);
        ctx.beginPath();
        ctx.moveTo(sx - hw, sy);
        ctx.lineTo(sx, sy + hh);
        ctx.stroke();
      }
      if (dropRight > 0) {
        ctx.strokeStyle = 'rgba(240, 248, 220, 0.11)';
        ctx.lineWidth = Math.max(0.8, 1.1 * z);
        ctx.beginPath();
        ctx.moveTo(sx + hw, sy);
        ctx.lineTo(sx, sy + hh);
        ctx.stroke();
      }
    }

    // Margem orgânica com seixos e juncos onde o terreno encosta no rio
    this.drawRiverBanks(ctx, tile, sx, sy, hw, hh, z, season);

    if (tile.terrain === 'agua') {
      this.drawRiverSurface(ctx, tile, sx, sy, hw, hh, z, weather, light, n);
    }

    if (!tile.building && tile.tree === 0 && tile.terrain !== 'agua') {
      this.drawOrganicGroundDetails(ctx, tile, sx, sy, z, season);
    }

    if (this.overlay !== 'normal') {
      const ovColor = this.getOverlayColor(tile);
      if (ovColor) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - hh);
        ctx.lineTo(sx + hw, sy);
        ctx.lineTo(sx, sy + hh);
        ctx.lineTo(sx - hw, sy);
        ctx.closePath();
        ctx.fillStyle = ovColor;
        ctx.fill();
      }
    }

    if (tile.tree > 0 && !tile.building) {
      this.drawNativeTree(ctx, tile, sx, sy, z, tile.tree, season, tile.x * 31 + tile.y * 17, n);
    }

    if (tile.building) {
      this.drawBuilding(ctx, tile, sx, sy, z, season, light);
    }
  }

  getOverlayColor(tile) {
    if (tile.terrain === 'agua') return null;
    if (this.overlay === 'qol') {
      const v = tile.qolLocal || 50;
      if (v >= 78) return 'rgba(34, 197, 94, 0.45)';
      if (v >= 56) return 'rgba(250, 204, 21, 0.42)';
      return 'rgba(239, 68, 68, 0.44)';
    }
    if (this.overlay === 'water') {
      if (tile.hasWater) return 'rgba(56, 189, 248, 0.46)';
      return tile.fertility >= 85 ? 'rgba(74, 222, 128, 0.25)' : 'rgba(217, 119, 6, 0.22)';
    }
    if (this.overlay === 'energy') {
      if (tile.hasEnergy) return 'rgba(250, 204, 21, 0.46)';
      return tile.hasRoad ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.16)';
    }
    if (this.overlay === 'nature') {
      if (tile.odor > 3) return 'rgba(239, 68, 68, 0.48)';
      if (tile.beauty >= 60) return 'rgba(16, 185, 129, 0.48)';
      if (tile.beauty >= 30) return 'rgba(132, 204, 22, 0.32)';
      return 'rgba(245, 158, 11, 0.2)';
    }
    return null;
  }

  drawSpriteWithShadow(ctx, entry, sx, sy, z, opts = {}) {
    const { meta, img } = entry;
    const alpha = opts.alpha ?? 1;
    const sc = opts.scale ?? 1;
    const drawW = TILE_W * meta.widthScale * sc * z;
    const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
    const drawH = drawW * aspect;
    const dx = sx - drawW * 0.5;
    const dy = sy + TILE_H * 0.5 * z * (0.75 + 0.25 * sc) - drawH * meta.anchorY + (opts.offsetY || 0) * z;

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;

    if (!opts.skipShadow) {
      const shAlpha = opts.shadowAlpha ?? 0.20;
      ctx.fillStyle = `rgba(20, 32, 18, ${shAlpha})`;
      ctx.beginPath();
      ctx.ellipse(
        sx + 1.5 * z,
        sy + (meta.shadowOffY ?? 2) * z,
        (meta.shadowRx ?? 22) * sc * z,
        (meta.shadowRy ?? 11) * sc * z,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    if (opts.flipX) {
      ctx.translate(sx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -drawW * 0.5, dy, drawW, drawH);
    } else {
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }
    ctx.restore();
    return { dx, dy, drawW, drawH };
  }

  drawNativeTree(ctx, tile, sx, sy, z, kind, season, seed, neighbors) {
    const hFlip = tileHash(tile.x, tile.y, 59);
    const hScale = tileHash(tile.x, tile.y, 61);
    const hOx = tileHash(tile.x, tile.y, 67);
    const hOy = tileHash(tile.x, tile.y, 71);

    // Pétalas/folhas douradas sutis sob ipês (sem disco circular escuro no gramado!)
    if (kind === 2 && season.id !== 'inverno') {
      ctx.fillStyle = season.id === 'outono' ? 'rgba(232, 168, 52, 0.42)' : 'rgba(248, 212, 72, 0.40)';
      for (let k = 0; k < 4; k++) {
        const px = sx + (tileHash(tile.x, tile.y, 191 + k) - 0.5) * 22 * z;
        const py = sy + (tileHash(tile.x, tile.y, 197 + k) - 0.5) * 9 * z + 1.5 * z;
        ctx.beginPath();
        ctx.ellipse(px, py, 1.6 * z, 0.9 * z, k * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tx = sx + (hOx - 0.5) * 8.5 * z;
    const ty = sy + (hOy - 0.5) * 3.8 * z;
    const treeScale = 0.86 + hScale * 0.28;

    const spriteKey = getTreeSpriteKey(kind);
    if (spriteKey) {
      const entry = this.sprites.get(spriteKey);
      if (entry) {
        const swayY = Math.sin(this.time * 1.4 + seed) * 0.5;
        this.drawSpriteWithShadow(ctx, entry, tx, ty, z, {
          offsetY: swayY,
          flipX: hFlip < 0.5,
          scale: treeScale,
          shadowAlpha: 0.16
        });
        return;
      }
    }

    const sway = Math.sin(this.time * 1.4 + seed) * 1.2 * z;
    ctx.fillStyle = 'rgba(20, 32, 18, 0.16)';
    ctx.beginPath();
    ctx.ellipse(tx + 2 * z, ty + 2 * z, 12 * z * treeScale, 6 * z * treeScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 1) {
      ctx.strokeStyle = '#6b472b';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 2 * z);
      ctx.lineTo(tx + sway * 0.4, ty - 24 * z * treeScale);
      ctx.stroke();

      ctx.fillStyle = season.id === 'inverno' ? '#2c5b48' : '#245c3c';
      ctx.beginPath();
      ctx.ellipse(tx + sway, ty - 25 * z * treeScale, 14 * z * treeScale, 5.5 * z * treeScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#33754e';
      ctx.beginPath();
      ctx.ellipse(tx + sway - 2 * z, ty - 27 * z * treeScale, 10 * z * treeScale, 4 * z * treeScale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 2) {
      ctx.strokeStyle = '#634329';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 2 * z);
      ctx.lineTo(tx + sway * 0.3, ty - 14 * z * treeScale);
      ctx.stroke();

      const c1 = season.id === 'primavera' ? (seed % 2 === 0 ? '#facc15' : '#f472b6')
        : season.id === 'outono' ? '#d97706' : '#3b8244';
      const c2 = season.id === 'primavera' ? (seed % 2 === 0 ? '#fde047' : '#f9a8d4')
        : season.id === 'outono' ? '#f59e0b' : '#529c59';

      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(tx + sway, ty - 18 * z * treeScale, 10.5 * z * treeScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(tx + sway - 3 * z, ty - 21 * z * treeScale, 7 * z * treeScale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Mata Atlântica / capão nativo pintado em camadas orgânicas (harmonizado com araucária e ipê)
      const isAut = season.id === 'outono';
      const isWin = season.id === 'inverno';
      const deepCol = isAut ? '#28452c' : isWin ? '#24473c' : '#1e4a31';
      const midCol = isAut ? '#3b6236' : isWin ? '#34634e' : '#2d6a3e';
      const warmCol = isAut ? '#5e7e3e' : isWin ? '#4c8062' : '#4a8c4a';
      const hiCol = isAut ? '#899c4a' : isWin ? '#6ca17d' : '#73b058';

      const stems = hFlip < 0.5
        ? [[-6.5, 2.2, 0.86], [4.5, -0.5, 1.04]]
        : [[6.5, 2.2, 0.88], [-4.5, -0.5, 1.02]];

      for (const [ox, oy, sc] of stems) {
        const px = tx + ox * z;
        const py = ty + oy * z;
        const s = sc * treeScale;

        // Sombra individual sob o tronco
        ctx.fillStyle = 'rgba(18, 34, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 2 * z, py + 1.5 * z, 9.5 * z * s, 4.8 * z * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tronco orgânico com bifurcação e casca iluminada à esquerda
        ctx.strokeStyle = '#573b24';
        ctx.lineWidth = Math.max(1.8, 3.0 * z * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py + 1 * z);
        ctx.quadraticCurveTo(px - 0.8 * z, py - 6 * z * s, px + sway * 0.25, py - 14 * z * s);
        ctx.stroke();

        ctx.strokeStyle = '#785436';
        ctx.lineWidth = Math.max(0.8, 1.1 * z * s);
        ctx.beginPath();
        ctx.moveTo(px - 0.9 * z, py);
        ctx.lineTo(px - 1.1 * z + sway * 0.2, py - 11 * z * s);
        ctx.stroke();

        // Copa pictórica irregular em tufos sobrepostos (sombra -> corpo -> sol -> luz de topo)
        const cx = px + sway * 0.45;
        ctx.fillStyle = deepCol;
        ctx.beginPath();
        ctx.arc(cx + 3.8 * z * s, py - 11.5 * z * s, 6.2 * z * s, 0, Math.PI * 2);
        ctx.arc(cx - 2.6 * z * s, py - 10.8 * z * s, 5.8 * z * s, 0, Math.PI * 2);
        ctx.arc(cx + 0.8 * z * s, py - 15.8 * z * s, 6.0 * z * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = midCol;
        ctx.beginPath();
        ctx.arc(cx - 4.2 * z * s, py - 13.5 * z * s, 5.4 * z * s, 0, Math.PI * 2);
        ctx.arc(cx + 3.2 * z * s, py - 15.2 * z * s, 5.2 * z * s, 0, Math.PI * 2);
        ctx.arc(cx - 0.4 * z * s, py - 19.6 * z * s, 5.8 * z * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = warmCol;
        ctx.beginPath();
        ctx.arc(cx - 3.6 * z * s, py - 16.5 * z * s, 4.3 * z * s, 0, Math.PI * 2);
        ctx.arc(cx + 1.4 * z * s, py - 18.8 * z * s, 4.1 * z * s, 0, Math.PI * 2);
        ctx.arc(cx - 1.2 * z * s, py - 22.8 * z * s, 4.4 * z * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hiCol;
        ctx.beginPath();
        ctx.arc(cx - 3.8 * z * s, py - 18.6 * z * s, 2.6 * z * s, 0, Math.PI * 2);
        ctx.arc(cx - 1.8 * z * s, py - 23.8 * z * s, 2.8 * z * s, 0, Math.PI * 2);
        ctx.fill();

        // Pequenos toques de floração de manacá-da-serra na primavera ou folhas douradas no outono
        if ((season.id === 'primavera' || isAut) && hScale > 0.52) {
          ctx.fillStyle = season.id === 'primavera' ? 'rgba(232, 180, 245, 0.85)' : 'rgba(236, 178, 72, 0.78)';
          ctx.beginPath();
          ctx.arc(cx - 2.6 * z * s, py - 20.5 * z * s, 1.3 * z * s, 0, Math.PI * 2);
          ctx.arc(cx + 2.2 * z * s, py - 16.2 * z * s, 1.2 * z * s, 0, Math.PI * 2);
          ctx.arc(cx - 0.6 * z * s, py - 23.0 * z * s, 1.1 * z * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  drawIsoHouse(ctx, sx, sy, z, opts) {
    const {
      w = 18, h = 14,
      wallL = '#efe3cc', wallR = '#d6c3a5',
      roof = '#b8543a', roofDark = '#943e29',
      chimney = false, windows = true, isNight = false, door = true
    } = opts;
    const hw = w * z;
    const hh = w * 0.5 * z;
    const bh = h * z;

    // Sombra de contato macia e base de pedra
    ctx.fillStyle = 'rgba(18, 30, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx + 3.5 * z, sy + 3 * z, hw * 1.16, hh * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // Parede esquerda (iluminada pelo sol)
    ctx.fillStyle = wallL;
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - bh);
    ctx.lineTo(sx - hw, sy - bh);
    ctx.closePath();
    ctx.fill();

    // Parede direita (sombreada)
    ctx.fillStyle = wallR;
    ctx.beginPath();
    ctx.moveTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - bh);
    ctx.lineTo(sx + hw, sy - bh);
    ctx.closePath();
    ctx.fill();

    // Alicerce de pedra na base das paredes
    const plinth = Math.min(bh * 0.24, 3.4 * z);
    ctx.fillStyle = '#8b8a7e';
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - plinth);
    ctx.lineTo(sx - hw, sy - plinth);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6d6d63';
    ctx.beginPath();
    ctx.moveTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - plinth);
    ctx.lineTo(sx + hw, sy - plinth);
    ctx.closePath();
    ctx.fill();

    // Vigas de madeira nos cantos e beiral
    ctx.strokeStyle = 'rgba(84, 54, 32, 0.55)';
    ctx.lineWidth = Math.max(0.8, 1.15 * z);
    ctx.beginPath();
    ctx.moveTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - bh);
    ctx.moveTo(sx - hw, sy);
    ctx.lineTo(sx - hw, sy - bh);
    ctx.moveTo(sx + hw, sy);
    ctx.lineTo(sx + hw, sy - bh);
    ctx.stroke();

    // Porta de madeira acolhedora
    if (door && w >= 12) {
      ctx.fillStyle = '#6b4226';
      ctx.beginPath();
      ctx.moveTo(sx - hw * 0.36, sy + hh * 0.64);
      ctx.lineTo(sx - hw * 0.14, sy + hh * 0.86);
      ctx.lineTo(sx - hw * 0.14, sy + hh * 0.86 - bh * 0.48);
      ctx.lineTo(sx - hw * 0.36, sy + hh * 0.64 - bh * 0.48);
      ctx.closePath();
      ctx.fill();
    }

    // Janelas com moldura e brilho quente à noite
    if (windows) {
      const winCol = isNight ? '#fde047' : '#436273';
      const frameCol = '#6e492c';
      // Esquerda
      ctx.fillStyle = frameCol;
      ctx.fillRect(sx - hw * 0.72 - 0.6 * z, sy - bh * 0.56 - 0.6 * z, 4.8 * z, 5.2 * z);
      ctx.fillStyle = winCol;
      ctx.fillRect(sx - hw * 0.72, sy - bh * 0.56, 3.6 * z, 4.0 * z);
      // Direita
      ctx.fillStyle = frameCol;
      ctx.fillRect(sx + hw * 0.28 - 0.6 * z, sy - bh * 0.52 - 0.6 * z, 4.8 * z, 5.2 * z);
      ctx.fillStyle = winCol;
      ctx.fillRect(sx + hw * 0.28, sy - bh * 0.52, 3.6 * z, 4.0 * z);
    }

    // Telhado de duas águas com beiral e textura de telhas
    const peakY = sy - bh - (w * 0.56) * z;
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(sx, peakY);
    ctx.lineTo(sx - hw - 2.6 * z, sy - bh + 1.4 * z);
    ctx.lineTo(sx, sy + hh - bh + 2.6 * z);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(sx, peakY);
    ctx.lineTo(sx + hw + 2.6 * z, sy - bh + 1.4 * z);
    ctx.lineTo(sx, sy + hh - bh + 2.6 * z);
    ctx.closePath();
    ctx.fill();

    // Linhas sutis de telhas e cumeeira iluminada
    ctx.strokeStyle = 'rgba(255, 240, 215, 0.22)';
    ctx.lineWidth = Math.max(0.7, 0.9 * z);
    ctx.beginPath();
    ctx.moveTo(sx, peakY);
    ctx.lineTo(sx, sy + hh - bh + 2.2 * z);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(40, 18, 10, 0.18)';
    ctx.lineWidth = Math.max(0.6, 0.8 * z);
    for (const frac of [0.38, 0.68]) {
      ctx.beginPath();
      ctx.moveTo(sx - (hw + 2 * z) * frac, peakY + (sy - bh + 1.4 * z - peakY) * frac);
      ctx.lineTo(sx, peakY + (sy + hh - bh + 2.4 * z - peakY) * frac);
      ctx.lineTo(sx + (hw + 2 * z) * frac, peakY + (sy - bh + 1.4 * z - peakY) * frac);
      ctx.stroke();
    }

    if (chimney) {
      ctx.fillStyle = '#8b5a46';
      ctx.fillRect(sx + 3.5 * z, peakY + 0.5 * z, 4.2 * z, 8.5 * z);
      ctx.fillStyle = '#633d2e';
      ctx.fillRect(sx + 6.0 * z, peakY + 0.5 * z, 1.8 * z, 8.5 * z);
      ctx.fillStyle = '#523225';
      ctx.fillRect(sx + 3.0 * z, peakY - 0.5 * z, 5.2 * z, 1.6 * z);
      const puff = (this.time * 0.65 + sx * 0.02) % 1;
      ctx.fillStyle = `rgba(248, 246, 240, ${(0.48 * (1 - puff)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx + 5.6 * z + puff * 8 * z, peakY - 2.5 * z - puff * 16 * z, (2.2 + puff * 4.2) * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBridgeSprite(ctx, tile, sx, sy, z, alpha = 1) {
    const isRoadTile = (nt) => Boolean(nt && nt.building && BUILDINGS[nt.building.type]?.isRoad);
    const n = this.getScreenNeighbors(tile);
    const ne = isRoadTile(n.backRight);
    const se = isRoadTile(n.frontRight);
    const sw = isRoadTile(n.frontLeft);
    const nw = isRoadTile(n.backLeft);

    const axisNESW = (ne ? 1 : 0) + (sw ? 1 : 0);
    const axisNWSE = (nw ? 1 : 0) + (se ? 1 : 0);
    const landNESW = (n.backRight && n.backRight.terrain !== 'agua' ? 1 : 0) + (n.frontLeft && n.frontLeft.terrain !== 'agua' ? 1 : 0);
    const landNWSE = (n.backLeft && n.backLeft.terrain !== 'agua' ? 1 : 0) + (n.frontRight && n.frontRight.terrain !== 'agua' ? 1 : 0);

    let flipX = false;
    if (axisNWSE !== axisNESW) {
      flipX = axisNWSE > axisNESW;
    } else if (landNWSE !== landNESW) {
      flipX = landNWSE > landNESW;
    } else {
      const waterNESW = (n.backRight?.terrain === 'agua' ? 1 : 0) + (n.frontLeft?.terrain === 'agua' ? 1 : 0);
      const waterNWSE = (n.backLeft?.terrain === 'agua' ? 1 : 0) + (n.frontRight?.terrain === 'agua' ? 1 : 0);
      flipX = waterNESW > waterNWSE;
    }

    // Sombra suave projetada na água logo abaixo do tabuleiro da ponte
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(sx, sy + 5.5 * z);
    ctx.fillStyle = 'rgba(10, 32, 46, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 27 * z, 10.5 * z, flipX ? 0.44 : -0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const entry = this.sprites.get('ponte-madeira');
    if (entry) {
      const { meta, img } = entry;
      const drawW = TILE_W * meta.widthScale * z;
      const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
      const drawH = drawW * aspect;
      const offY = (meta.anchorY - 0.5) * drawH;

      ctx.save();
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.translate(sx, sy - 2 * z);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5 - offY, drawW, drawH);
      ctx.restore();
      return;
    }

    // Fallback geométrico caso ponte-madeira.webp ainda não tenha carregado
    const ang = flipX ? Math.atan2(TILE_H, TILE_W) : Math.atan2(-TILE_H, TILE_W);
    const len = 21 * z;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    const px = -Math.sin(ang) * 9.0 * z;
    const py = Math.cos(ang) * 9.0 * z;
    const deckY = -2.2 * z;

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.fillStyle = '#5e391c';
    ctx.beginPath();
    ctx.moveTo(sx - dx + px, sy - dy + py + deckY);
    ctx.lineTo(sx + dx + px, sy + dy + py + deckY);
    ctx.lineTo(sx + dx + px, sy + dy + py + deckY + 2.8 * z);
    ctx.lineTo(sx - dx + px, sy - dy + py + deckY + 2.8 * z);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#a36e3e';
    ctx.beginPath();
    ctx.moveTo(sx - dx - px, sy - dy - py + deckY);
    ctx.lineTo(sx + dx - px, sy + dy - py + deckY);
    ctx.lineTo(sx + dx + px, sy + dy + py + deckY);
    ctx.lineTo(sx - dx + px, sy - dy + py + deckY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(68, 38, 16, 0.52)';
    ctx.lineWidth = Math.max(0.9, 1.3 * z);
    for (let k = -4; k <= 4; k++) {
      const f = k / 4.4;
      ctx.beginPath();
      ctx.moveTo(sx + dx * f - px, sy + dy * f - py + deckY);
      ctx.lineTo(sx + dx * f + px, sy + dy * f + py + deckY);
      ctx.stroke();
    }

    for (const side of [-1, 1]) {
      const ox = px * side;
      const oy = py * side;
      ctx.strokeStyle = '#5a3519';
      ctx.lineWidth = Math.max(1.5, 2.2 * z);
      ctx.lineCap = 'round';
      for (const f of [-0.9, -0.3, 0.3, 0.9]) {
        ctx.beginPath();
        ctx.moveTo(sx + dx * f + ox, sy + dy * f + oy + deckY + 0.5 * z);
        ctx.lineTo(sx + dx * f + ox, sy + dy * f + oy + deckY - 6.8 * z);
        ctx.stroke();
      }
      ctx.strokeStyle = '#7c4c26';
      ctx.lineWidth = Math.max(1.3, 1.9 * z);
      ctx.beginPath();
      ctx.moveTo(sx - dx * 0.94 + ox, sy - dy * 0.94 + oy + deckY - 5.6 * z);
      ctx.lineTo(sx + dx * 0.94 + ox, sy + dy * 0.94 + oy + deckY - 5.6 * z);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRoad(ctx, tile, sx, sy, z, type, alpha = 1) {
    if (type === 'ponte') {
      this.drawBridgeSprite(ctx, tile, sx, sy, z, alpha);
      return;
    }

    const isDirt = type === 'estrada_terra';
    const isStone = type === 'estrada_pedra';
    const isRoadTile = (nt) => Boolean(nt && nt.building && BUILDINGS[nt.building.type]?.isRoad);

    // Bitmask completo de 4 bits (NE=1, SE=2, SW=4, NW=8) no espaço da câmera (rotação 0..3)
    const n = this.getScreenNeighbors(tile);
    const nArr = [n.backRight, n.frontRight, n.frontLeft, n.backLeft];
    let mask = 0;
    const pts = [null, null, null, null];
    const dirMeta = [null, null, null, null];
    let count = 0;

    for (let i = 0; i < 4; i++) {
      const nt = nArr[i];
      if (!isRoadTile(nt)) continue;
      mask |= (1 << i);
      count++;
      const npos = this.tileToScreen(nt.x, nt.y, nt.elev);
      const px = (npos.sx - sx) * 0.5;
      const py = npos.sy - sy; // em espaço scale(1, 0.5) projeta exatamente em (sy + npos.sy)/2
      const len = Math.hypot(px, py) || 1;
      const ux = px / len;
      const uy = py / len;
      const stepElev = nt.elev - tile.elev;
      const overlap = stepElev === 0 ? 1.4 * z : 0.4 * z;
      pts[i] = { x: px + ux * overlap, y: py + uy * overlap, ex: px, ey: py, ux, uy, len };
      dirMeta[i] = { nt, type: nt.building.type, stepElev };
    }

    const hRoad = tileHash(tile.x, tile.y, 47);
    // Largura proporcional à vila (~38% da aresta isométrica, nunca cobrindo o tile inteiro)
    const roadW = (isDirt ? 18.2 + (hRoad - 0.5) * 1.0 : 18.6) * z;
    const halfW = roadW * 0.5;

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(sx, sy);
    ctx.scale(1, 0.5);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';

    // Traça exatamente os 16 estados do bitmask (0..15) sem pontas sobrando nem emendas transversais
    const strokeBitmask = (style, width) => {
      ctx.strokeStyle = style;
      ctx.fillStyle = style;
      ctx.lineWidth = width;

      if (mask === 0) {
        // Estado 0: isolado (clareira/largo arredondado orgânico)
        ctx.beginPath();
        ctx.arc(0, 0, width * 0.56, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (count === 1) {
        // Estados 1, 2, 4, 8: 4 fins de rua com ponta arredondada APENAS no extremo desconectado (0,0)
        const idx = mask === 1 ? 0 : mask === 2 ? 1 : mask === 4 ? 2 : 3;
        const p = pts[idx];
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(0, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, width * 0.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (mask === 5 || mask === 10) {
        // Estados 5 (NE-SW) e 10 (NW-SE): 2 retas contínuas sem borda transversal nas arestas
        const a = mask === 5 ? pts[0] : pts[1];
        const b = mask === 5 ? pts[2] : pts[3];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        return;
      }

      if (count === 2) {
        // Estados 3, 6, 12, 9: 4 curvas 90° suaves com quadraticCurveTo
        const idxs = [];
        for (let i = 0; i < 4; i++) if (mask & (1 << i)) idxs.push(i);
        const a = pts[idxs[0]];
        const b = pts[idxs[1]];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(0, 0, b.x, b.y);
        ctx.stroke();
        return;
      }

      if (count === 3) {
        // Estados 7, 14, 13, 11: 4 entroncamentos em T exatos (sem ponta morta no 4º lado)
        const has02 = (mask & 5) === 5;
        const a = has02 ? pts[0] : pts[1];
        const b = has02 ? pts[2] : pts[3];
        const stemIdx = has02 ? ((mask & 2) ? 1 : 3) : ((mask & 1) ? 0 : 2);
        const c = pts[stemIdx];

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(0, 0, c.x, c.y);
        ctx.moveTo(b.x, b.y);
        ctx.quadraticCurveTo(0, 0, c.x, c.y);
        ctx.stroke();
        return;
      }

      // Estado 15: cruzamento completo em "+" com cantos suavemente abertos
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.moveTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      for (let i = 0; i < 4; i++) {
        const a = pts[i];
        const b = pts[(i + 1) & 3];
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(0, 0, b.x, b.y);
      }
      ctx.stroke();
    };

    if (isDirt) {
      const soilDelta = Math.round((hRoad - 0.5) * 10);
      // Camada 1: borda suave e contorno marrom-escuro contínuo (sem fechar arestas conectadas)
      strokeBitmask('rgba(104, 82, 46, 0.22)', roadW + 4.8 * z);
      strokeBitmask('rgba(72, 48, 28, 0.42)', roadW + 1.8 * z);
      // Camada 2: miolo contínuo em ocre/sienna + textura offscreen ancorada ao mundo
      strokeBitmask(shadeHex('#bd925d', soilDelta), roadW);
      if (this.dirtPattern) {
        strokeBitmask(this.dirtPattern, roadW);
      }

      // 5. Dois trilhos suaves de carroça acompanhando exatamente o bitmask conectado
      const rutOff = 3.5 * z;
      ctx.strokeStyle = 'rgba(98, 64, 34, 0.26)';
      ctx.lineWidth = Math.max(0.95, 1.4 * z);
      if (count === 1) {
        const idx = mask === 1 ? 0 : mask === 2 ? 1 : mask === 4 ? 2 : 3;
        const p = pts[idx];
        const nx = -p.uy * rutOff;
        const ny = p.ux * rutOff;
        ctx.beginPath();
        ctx.moveTo(p.x + nx, p.y + ny);
        ctx.lineTo(p.ex * 0.22 + nx, p.ey * 0.22 + ny);
        ctx.moveTo(p.x - nx, p.y - ny);
        ctx.lineTo(p.ex * 0.22 - nx, p.ey * 0.22 - ny);
        ctx.stroke();
      } else if (mask === 5 || mask === 10) {
        const a = mask === 5 ? pts[0] : pts[1];
        const b = mask === 5 ? pts[2] : pts[3];
        const nx = -a.uy * rutOff;
        const ny = a.ux * rutOff;
        ctx.beginPath();
        ctx.moveTo(a.x + nx, a.y + ny);
        ctx.lineTo(b.x + nx, b.y + ny);
        ctx.moveTo(a.x - nx, a.y - ny);
        ctx.lineTo(b.x - nx, b.y - ny);
        ctx.stroke();
      } else if (count === 2) {
        const idxs = [];
        for (let i = 0; i < 4; i++) if (mask & (1 << i)) idxs.push(i);
        const a = pts[idxs[0]];
        const b = pts[idxs[1]];
        const cinX = (a.ux + b.ux) * rutOff;
        const cinY = (a.uy + b.uy) * rutOff;
        ctx.beginPath();
        // Trilho interno da curva
        ctx.moveTo(a.x + b.ux * rutOff, a.y + b.uy * rutOff);
        ctx.quadraticCurveTo(cinX, cinY, b.x + a.ux * rutOff, b.y + a.uy * rutOff);
        // Trilho externo da curva
        ctx.moveTo(a.x - b.ux * rutOff, a.y - b.uy * rutOff);
        ctx.quadraticCurveTo(-cinX, -cinY, b.x - a.ux * rutOff, b.y - a.uy * rutOff);
        ctx.stroke();
      } else if (count === 3) {
        const has02 = (mask & 5) === 5;
        const a = has02 ? pts[0] : pts[1];
        const b = has02 ? pts[2] : pts[3];
        const stemIdx = has02 ? ((mask & 2) ? 1 : 3) : ((mask & 1) ? 0 : 2);
        const c = pts[stemIdx];
        const nx = -a.uy * rutOff;
        const ny = a.ux * rutOff;
        const cnx = -c.uy * rutOff;
        const cny = c.ux * rutOff;
        ctx.beginPath();
        ctx.moveTo(a.x + nx, a.y + ny);
        ctx.lineTo(b.x + nx, b.y + ny);
        ctx.moveTo(a.x - nx, a.y - ny);
        ctx.lineTo(b.x - nx, b.y - ny);
        ctx.moveTo(c.x + cnx, c.y + cny);
        ctx.lineTo(c.ex * 0.40 + cnx, c.ey * 0.40 + cny);
        ctx.moveTo(c.x - cnx, c.y - cny);
        ctx.lineTo(c.ex * 0.40 - cnx, c.ey * 0.40 - cny);
        ctx.stroke();
      } else if (mask === 15) {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const p = pts[i];
          const nx = -p.uy * rutOff;
          const ny = p.ux * rutOff;
          ctx.moveTo(p.x + nx, p.y + ny);
          ctx.lineTo(p.ex * 0.40 + nx, p.ey * 0.40 + ny);
          ctx.moveTo(p.x - nx, p.y - ny);
          ctx.lineTo(p.ex * 0.40 - nx, p.ey * 0.40 - ny);
        }
        ctx.stroke();
      }
    } else if (isStone) {
      // 1. Acostamento discreto com musgo
      strokeBitmask('rgba(78, 92, 58, 0.24)', roadW + 4.4 * z);
      // 2. Meio-fio rústico escuro em pedra (combinando com vila-pedra.webp)
      strokeBitmask('rgba(68, 58, 46, 0.56)', roadW + 2.2 * z);
      // 3. Base de calçamento quente
      strokeBitmask('#afa691', roadW);
      // 4. Textura offscreen de paralelepípedos irregulares bege/cinza-musgo ancorada ao mundo
      if (this.stonePattern) {
        strokeBitmask(this.stonePattern, roadW);
      }

      // 5. Transição suave onde a estrada de pedra encontra estrada de terra
      for (let i = 0; i < 4; i++) {
        if (dirMeta[i]?.type === 'estrada_terra') {
          const p = pts[i];
          const nx = -p.uy;
          const ny = p.ux;
          ctx.fillStyle = 'rgba(186, 144, 92, 0.52)';
          ctx.beginPath();
          ctx.ellipse(p.ex * 0.88, p.ey * 0.88, halfW * 0.92, 4.4 * z, Math.atan2(ny, nx), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(184, 174, 152, 0.72)';
          for (let s = -1; s <= 1; s++) {
            const sx2 = p.ex * 0.82 + nx * s * 4.2 * z;
            const sy2 = p.ey * 0.82 + ny * s * 4.2 * z;
            ctx.beginPath();
            ctx.ellipse(sx2, sy2, 2.2 * z, 1.5 * z, s * 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 6. Micro tufos de grama e pedrinhas determinísticas nas margens não conectadas
    const edgeDirs = [[1, -1], [1, 1], [-1, 1], [-1, -1]]; // NE, SE, SW, NW em espaço local
    for (let i = 0; i < 4; i++) {
      if (mask & (1 << i)) continue;
      const d = edgeDirs[i];
      const inv = 1 / Math.SQRT2;
      const ux = d[0] * inv;
      const uy = d[1] * inv;
      const tx = -uy;
      const ty = ux;
      const off = (tileHash(tile.x, tile.y, 137 + i) - 0.5) * 9 * z;
      const bx = ux * (halfW + 1.6 * z) + tx * off;
      const by = uy * (halfW + 1.6 * z) + ty * off;

      // Tufo de grama ou musgo na borda
      ctx.strokeStyle = isStone ? 'rgba(84, 118, 54, 0.52)' : 'rgba(68, 112, 44, 0.56)';
      ctx.lineWidth = Math.max(0.8, 1.1 * z);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - ux * 2.1 * z - tx * 1.4 * z, by - uy * 2.1 * z - ty * 1.4 * z);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - ux * 2.6 * z + tx * 0.8 * z, by - uy * 2.6 * z + ty * 0.8 * z);
      ctx.stroke();

      // Pedrinha ocasional no acostamento
      if (tileHash(tile.x, tile.y, 163 + i) > 0.45) {
        const px2 = ux * (halfW + 2.2 * z) - tx * off * 0.65;
        const py2 = uy * (halfW + 2.2 * z) - ty * off * 0.65;
        ctx.fillStyle = isStone ? 'rgba(154, 146, 128, 0.58)' : 'rgba(126, 108, 82, 0.46)';
        ctx.beginPath();
        ctx.ellipse(px2, py2, 1.5 * z, 1.0 * z, i * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. Soleira discreta quando a estrada vence um desnível
    for (let i = 0; i < 4; i++) {
      if (dirMeta[i]?.stepElev) {
        const p = pts[i];
        const rx = p.ex * 0.76;
        const ry = p.ey * 0.76;
        const nx = -p.uy * (halfW * 0.86);
        const ny = p.ux * (halfW * 0.86);
        ctx.strokeStyle = isStone ? 'rgba(72, 66, 56, 0.52)' : 'rgba(92, 62, 34, 0.46)';
        ctx.lineWidth = Math.max(1.4, 2.1 * z);
        ctx.beginPath();
        ctx.moveTo(rx - nx, ry - ny);
        ctx.lineTo(rx + nx, ry + ny);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawBuilding(ctx, tile, sx, sy, z, season, light) {
    const type = tile.building.type;
    const hw = TILE_W * 0.5 * z;
    const hh = TILE_H * 0.5 * z;

    if (type === 'estrada_terra' || type === 'estrada_pedra' || type === 'ponte') {
      this.drawRoad(ctx, tile, sx, sy, z, type);
      return;
    }

    const spriteEntry = this.sprites.get(type);

    if (spriteEntry) {
      if (type === 'roda_agua') {
        // Ondulação e espuma leve na água em contato com a base da Roda d'Água
        const pulse = Math.sin(this.time * 4.2 + tile.x * 1.3 + tile.y) * 1.4 * z;
        ctx.strokeStyle = 'rgba(218, 245, 255, 0.46)';
        ctx.lineWidth = Math.max(0.9, 1.3 * z);
        ctx.beginPath();
        ctx.ellipse(sx, sy + 4.5 * z, 20 * z + pulse * 0.5, 8.5 * z + pulse * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(235, 250, 255, 0.58)';
        ctx.beginPath();
        ctx.ellipse(sx - 5 * z, sy + 5.5 * z, 6.5 * z + pulse * 0.3, 2.5 * z, 0, 0, Math.PI * 2);
        ctx.ellipse(sx + 6 * z, sy + 4.0 * z, 5.2 * z - pulse * 0.2, 2.0 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        this.drawSpriteWithShadow(ctx, spriteEntry, sx, sy - 2 * z, z, { shadowAlpha: 0.14 });
      } else {
        this.drawSpriteWithShadow(ctx, spriteEntry, sx, sy, z);
      }
    } else switch (type) {
      case 'poste_solar':
        ctx.fillStyle = 'rgba(18, 30, 18, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx + 2 * z, sy + 2 * z, 7 * z, 3.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7e837c';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1 * z, 4.5 * z, 2.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5c4028';
        ctx.lineWidth = 2.6 * z;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy + 1 * z);
        ctx.lineTo(sx, sy - 20 * z);
        ctx.stroke();
        // Chapéu solar + lanterna quente
        ctx.fillStyle = '#2d4766';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 23.5 * z, 5.2 * z, 2.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = light.isNight ? '#fef08a' : '#f1f5f9';
        ctx.beginPath();
        ctx.arc(sx, sy - 20.5 * z, 3.4 * z, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'chale':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 16, h: 13, wallL: '#d9a875', wallR: '#bd8957', roof: '#8f432b', roofDark: '#6e311e', chimney: true, isNight: light.isNight
        });
        break;
      case 'sitio':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 20, h: 15, wallL: '#f5ebd6', wallR: '#dfd1b6', roof: '#b95134', roofDark: '#913c24', chimney: true, isNight: light.isNight
        });
        break;
      case 'vila_pedra':
        this.drawIsoHouse(ctx, sx - 6 * z, sy - 2 * z, z, {
          w: 13, h: 16, wallL: '#d8d4cb', wallR: '#bab4a8', roof: '#9a4f3a', roofDark: '#753928', isNight: light.isNight
        });
        this.drawIsoHouse(ctx, sx + 8 * z, sy + 2 * z, z, {
          w: 13, h: 19, wallL: '#e5dfd3', wallR: '#c8c0b1', roof: '#b55c42', roofDark: '#8c432e', chimney: true, isNight: light.isNight
        });
        break;
      case 'pousada':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 22, h: 20, wallL: '#f7e9c8', wallR: '#e3cf9e', roof: '#336b58', roofDark: '#234e40', chimney: true, isNight: light.isNight
        });
        break;

      case 'poco':
        // Calçamento de pedras e sombra de contato
        ctx.fillStyle = 'rgba(18, 30, 18, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx + 2 * z, sy + 3 * z, 15 * z, 7.8 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c5bca8';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1.5 * z, 13.5 * z, 6.8 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(105, 96, 80, 0.45)';
        ctx.lineWidth = Math.max(0.8, 1.0 * z);
        ctx.stroke();

        // Parede cilíndrica de alvenaria de pedra
        ctx.fillStyle = '#7e8079';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1.2 * z, 9.6 * z, 4.8 * z, 0, 0, Math.PI);
        ctx.lineTo(sx - 9.6 * z, sy - 5.5 * z);
        ctx.lineTo(sx + 9.6 * z, sy - 5.5 * z);
        ctx.closePath();
        ctx.fill();

        // Lado iluminado da pedra + rejunte
        ctx.fillStyle = '#9ca094';
        ctx.beginPath();
        ctx.ellipse(sx - 1.5 * z, sy - 2.2 * z, 6.2 * z, 3.6 * z, 0, 0, Math.PI * 2);
        ctx.fill();

        // Borda superior de pedra e espelho d'água profundo (natural, sem neon!)
        ctx.fillStyle = '#b4b2a4';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 5.5 * z, 9.8 * z, 5.0 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#235e78';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 5.6 * z, 6.8 * z, 3.3 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 245, 0.55)';
        ctx.lineWidth = Math.max(0.7, 1.0 * z);
        ctx.beginPath();
        ctx.arc(sx - 1 * z, sy - 5.6 * z, 3.2 * z, 0.2, 2.2);
        ctx.stroke();

        // Pilares de madeira + sarilho com corda e balde
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = Math.max(1.6, 2.4 * z);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx - 7.8 * z, sy - 4.5 * z);
        ctx.lineTo(sx - 7.8 * z, sy - 17.5 * z);
        ctx.moveTo(sx + 7.8 * z, sy - 4.5 * z);
        ctx.lineTo(sx + 7.8 * z, sy - 17.5 * z);
        ctx.stroke();

        ctx.strokeStyle = '#8b5a34';
        ctx.lineWidth = Math.max(1.2, 1.7 * z);
        ctx.beginPath();
        ctx.moveTo(sx - 7.5 * z, sy - 12.5 * z);
        ctx.lineTo(sx + 7.5 * z, sy - 12.5 * z);
        ctx.stroke();
        ctx.strokeStyle = '#c8b08a';
        ctx.lineWidth = Math.max(0.8, 1.0 * z);
        ctx.beginPath();
        ctx.moveTo(sx, sy - 12.5 * z);
        ctx.lineTo(sx, sy - 8.2 * z);
        ctx.stroke();
        ctx.fillStyle = '#7c4a26';
        ctx.fillRect(sx - 2.2 * z, sy - 9.0 * z, 4.4 * z, 3.2 * z);

        // Telhadinho de telha cerâmica de duas águas (combinando com os chalés!)
        ctx.fillStyle = '#b95838';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 25.5 * z);
        ctx.lineTo(sx - 12.2 * z, sy - 15.8 * z);
        ctx.lineTo(sx, sy - 14.2 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8e3d24';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 25.5 * z);
        ctx.lineTo(sx + 12.2 * z, sy - 15.8 * z);
        ctx.lineTo(sx, sy - 14.2 * z);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 200, 0.25)';
        ctx.lineWidth = Math.max(0.7, 0.9 * z);
        ctx.beginPath();
        ctx.moveTo(sx, sy - 25.5 * z);
        ctx.lineTo(sx, sy - 14.2 * z);
        ctx.stroke();
        break;

      case 'roda_agua': {
        // Estacas e deck de madeira à beira do rio
        ctx.fillStyle = '#5c3b20';
        ctx.fillRect(sx - 14 * z, sy + 2 * z, 2.4 * z, 8 * z);
        ctx.fillRect(sx + 10 * z, sy + 3 * z, 2.4 * z, 7 * z);
        ctx.fillStyle = '#8f6038';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 10 * z);
        ctx.lineTo(sx + 19 * z, sy);
        ctx.lineTo(sx, sy + 10 * z);
        ctx.lineTo(sx - 19 * z, sy);
        ctx.closePath();
        ctx.fill();

        // Casa do moinho d'água em madeira e telha
        this.drawIsoHouse(ctx, sx - 4 * z, sy - 1 * z, z, {
          w: 13.5, h: 13, wallL: '#d4a672', wallR: '#ae8152', roof: '#9a462c', roofDark: '#73311d', windows: true, isNight: light.isNight
        });

        // Roda d'água de madeira detalhada com pás e espuma animada
        const ang = this.time * 2.1;
        const wx = sx + 11.5 * z;
        const wy = sy - 5.5 * z;

        // Espuma borbulhante na base da roda
        const sp = Math.sin(this.time * 5.2 + tile.x) * 1.4 * z;
        ctx.fillStyle = 'rgba(232, 249, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(wx + 1 * z, wy + 8.5 * z, 8.2 * z + sp * 0.4, 3.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(wx - 4 * z + sp, wy + 7.2 * z, 1.8 * z, 0, Math.PI * 2);
        ctx.arc(wx + 5 * z - sp, wy + 8.0 * z, 1.6 * z, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(0.82, 1);
        ctx.strokeStyle = '#4e2e16';
        ctx.lineWidth = 3.0 * z;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5 * z, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#8b572e';
        ctx.lineWidth = 1.6 * z;
        ctx.beginPath();
        ctx.arc(0, 0, 7.6 * z, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = ang + (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 10.6 * z, Math.sin(a) * 10.6 * z);
          ctx.stroke();
        }
        ctx.fillStyle = '#3c2210';
        ctx.beginPath();
        ctx.arc(0, 0, 2.4 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'solar':
        ctx.fillStyle = 'rgba(18, 30, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2 * z, 19 * z, 9.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const [ox, oy] of [[-10, -3], [5, 2]]) {
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.6 * z;
          ctx.beginPath();
          ctx.moveTo(sx + (ox + 3) * z, sy + oy * z);
          ctx.lineTo(sx + (ox + 3) * z, sy + oy * z + 5 * z);
          ctx.stroke();
          ctx.fillStyle = '#1b3b66';
          ctx.beginPath();
          ctx.moveTo(sx + ox * z, sy + oy * z - 10 * z);
          ctx.lineTo(sx + (ox + 13) * z, sy + oy * z - 4.5 * z);
          ctx.lineTo(sx + (ox + 9) * z, sy + oy * z + 2.5 * z);
          ctx.lineTo(sx + (ox - 4) * z, sy + oy * z - 3 * z);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 1.1 * z;
          ctx.stroke();
        }
        break;

      case 'eolica': {
        ctx.fillStyle = 'rgba(18, 30, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(sx + 3 * z, sy + 2 * z, 10 * z, 5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1 * z, 6 * z, 3 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3.2 * z;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy + 1 * z);
        ctx.lineTo(sx, sy - 31 * z);
        ctx.stroke();
        const a0 = this.time * 2.5;
        ctx.save();
        ctx.translate(sx, sy - 31 * z);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4 * z;
        for (let i = 0; i < 3; i++) {
          const a = a0 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 14.5 * z, Math.sin(a) * 14.5 * z);
          ctx.stroke();
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'biodigestor':
        ctx.fillStyle = 'rgba(18, 30, 18, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx + 2 * z, sy + 3 * z, 15 * z, 7.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c756c';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2 * z, 12.5 * z, 6 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f7250';
        ctx.beginPath();
        ctx.arc(sx, sy - 5 * z, 11.5 * z, Math.PI, 0);
        ctx.lineTo(sx + 11.5 * z, sy + 2 * z);
        ctx.lineTo(sx - 11.5 * z, sy + 2 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5fa170';
        ctx.beginPath();
        ctx.arc(sx - 3 * z, sy - 8 * z, 5.5 * z, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.arc(sx, sy - 10 * z, 3.4 * z, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'horta':
      case 'lavoura_graos':
      case 'cafezal':
      case 'vinhedo':
      case 'campo_girassol': {
        const prog = tile.building.progress || 0.5;
        // Canteiro de terra lavrada fértil
        ctx.fillStyle = '#6c4d30';
        ctx.beginPath();
        ctx.moveTo(sx, sy - hh * 0.78);
        ctx.lineTo(sx + hw * 0.78, sy);
        ctx.lineTo(sx, sy + hh * 0.78);
        ctx.lineTo(sx - hw * 0.78, sy);
        ctx.closePath();
        ctx.fill();

        for (let r = -1.5; r <= 1.5; r += 1) {
          const ry = sy + r * 4.4 * z;
          ctx.strokeStyle = '#4e351e';
          ctx.lineWidth = 2.6 * z;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx - 14 * z + r * 3 * z, ry - 4 * z);
          ctx.lineTo(sx + 11 * z + r * 3 * z, ry + 4.8 * z);
          ctx.stroke();

          const cropColor =
            type === 'lavoura_graos' ? (prog > 0.65 ? '#e0b034' : '#78b836')
            : type === 'cafezal' ? '#1e6637'
            : type === 'vinhedo' ? '#6d28a8'
            : type === 'campo_girassol' ? '#f5c528'
            : '#2c9e4b';
          const cropHi =
            type === 'lavoura_graos' ? (prog > 0.65 ? '#f5d266' : '#a4db54')
            : type === 'cafezal' ? '#368a4d'
            : type === 'vinhedo' ? '#9348c9'
            : type === 'campo_girassol' ? '#fde047'
            : '#52c46d';

          for (let k = -2; k <= 2; k++) {
            const cx = sx + k * 5 * z + r * 3 * z;
            const cy = ry + k * 1.7 * z - (2 + prog * 3.8) * z;
            ctx.fillStyle = season.id === 'inverno' ? '#7a8f74' : cropColor;
            ctx.beginPath();
            ctx.arc(cx, cy, (2.3 + prog * 1.4) * z, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = season.id === 'inverno' ? '#93a68d' : cropHi;
            ctx.beginPath();
            ctx.arc(cx - 0.8 * z, cy - 0.8 * z, (1.1 + prog * 0.6) * z, 0, Math.PI * 2);
            ctx.fill();
            if (type === 'campo_girassol' && season.id !== 'inverno') {
              ctx.fillStyle = '#6b3a12';
              ctx.beginPath();
              ctx.arc(cx, cy, 1.15 * z, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        break;
      }

      case 'pomar': {
        const fruitColor = season.id === 'primavera' ? '#fbcfe8' : season.id === 'inverno' ? '#6b8e6e' : '#dc3e2e';
        for (const [ox, oy] of [[-10, -2], [9, -1], [-1, 5.5]]) {
          const px = sx + ox * z;
          const py = sy + oy * z;
          ctx.fillStyle = 'rgba(18, 32, 16, 0.22)';
          ctx.beginPath();
          ctx.ellipse(px + 1.5 * z, py + 1 * z, 7.5 * z, 3.8 * z, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#664024';
          ctx.fillRect(px - 1.5 * z, py - 8.5 * z, 3 * z, 9 * z);
          ctx.fillStyle = '#256134';
          ctx.beginPath();
          ctx.arc(px + 1.5 * z, py - 11.5 * z, 6.8 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#388246';
          ctx.beginPath();
          ctx.arc(px - 1.5 * z, py - 13.5 * z, 6.2 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#57a35a';
          ctx.beginPath();
          ctx.arc(px - 3 * z, py - 15 * z, 3.4 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = fruitColor;
          ctx.beginPath();
          ctx.arc(px - 2.6 * z, py - 13.2 * z, 1.5 * z, 0, Math.PI * 2);
          ctx.arc(px + 2.4 * z, py - 10.6 * z, 1.5 * z, 0, Math.PI * 2);
          ctx.arc(px + 0.2 * z, py - 15.0 * z, 1.3 * z, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'estufa':
        ctx.fillStyle = 'rgba(18, 32, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(sx + 2 * z, sy + 3 * z, 20 * z, 10 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(sx - 13 * z, sy - 2 * z, 26 * z, 4 * z);
        ctx.fillStyle = '#2d9e4d';
        ctx.fillRect(sx - 11.5 * z, sy - 4 * z, 23 * z, 3.5 * z);
        ctx.fillStyle = 'rgba(218, 245, 255, 0.66)';
        ctx.strokeStyle = '#6e818c';
        ctx.lineWidth = 1.4 * z;
        ctx.beginPath();
        ctx.ellipse(sx, sy - 5.5 * z, 17.5 * z, 11.5 * z, 0, Math.PI, 0);
        ctx.lineTo(sx + 17.5 * z, sy + 2.5 * z);
        ctx.lineTo(sx - 17.5 * z, sy + 2.5 * z);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Arcos estruturais da estufa
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.0 * z;
        ctx.beginPath();
        ctx.moveTo(sx - 6 * z, sy + 2 * z);
        ctx.quadraticCurveTo(sx - 6 * z, sy - 14 * z, sx, sy - 16.5 * z);
        ctx.moveTo(sx + 6 * z, sy + 2 * z);
        ctx.quadraticCurveTo(sx + 6 * z, sy - 14 * z, sx, sy - 16.5 * z);
        ctx.stroke();
        break;

      case 'apiario':
        ctx.fillStyle = 'rgba(244, 212, 110, 0.22)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1 * z, 18 * z, 9 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const [ox, oy] of [[-9, 0.5], [0, -4.5], [9, 1.5]]) {
          ctx.fillStyle = 'rgba(18, 30, 18, 0.22)';
          ctx.beginPath();
          ctx.ellipse(sx + (ox + 1) * z, sy + (oy + 1.5) * z, 5 * z, 2.5 * z, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#eab308';
          ctx.fillRect(sx + (ox - 3.5) * z, sy + (oy - 8) * z, 7 * z, 8 * z);
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(sx + ox * z, sy + (oy - 8) * z, 3.5 * z, 8 * z);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(sx + (ox - 4.5) * z, sy + (oy - 10) * z, 9 * z, 2.4 * z);
        }
        break;

      case 'galinheiro':
      case 'pasto_vacas':
      case 'aprisco':
      case 'cabras':
      case 'haras': {
        // Cerca rústica de madeira com mourões
        const fVerts = [
          [sx, sy - hh * 0.8],
          [sx + hw * 0.8, sy],
          [sx, sy + hh * 0.8],
          [sx - hw * 0.8, sy]
        ];
        ctx.strokeStyle = '#7c502d';
        ctx.lineWidth = Math.max(1.2, 1.7 * z);
        ctx.beginPath();
        ctx.moveTo(fVerts[0][0], fVerts[0][1] - 3.5 * z);
        for (let i = 1; i < 4; i++) ctx.lineTo(fVerts[i][0], fVerts[i][1] - 3.5 * z);
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#5e3b1f';
        ctx.lineWidth = Math.max(1.5, 2.1 * z);
        for (const [vx, vy] of fVerts) {
          ctx.beginPath();
          ctx.moveTo(vx, vy + 0.5 * z);
          ctx.lineTo(vx, vy - 5.2 * z);
          ctx.stroke();
        }
        // Fardo de feno dourado + abrigo de madeira
        ctx.fillStyle = '#d4a644';
        ctx.beginPath();
        ctx.ellipse(sx + 10 * z, sy + 2 * z, 4.2 * z, 2.6 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        this.drawIsoHouse(ctx, sx - 8.5 * z, sy - 4.5 * z, z, {
          w: 9, h: 8, wallL: '#c08250', wallR: '#986137', roof: '#85351b', roofDark: '#632410', windows: false, door: false
        });
        break;
      }

      case 'piscicultura':
        ctx.fillStyle = '#9e8d70';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 20.5 * z, 11.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#297fa8';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 0.5 * z, 17.5 * z, 9.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(220, 246, 255, 0.45)';
        ctx.lineWidth = 1.1 * z;
        ctx.beginPath();
        ctx.arc(sx - 4 * z, sy - 1 * z, 4.5 * z, 0.2, 2.4);
        ctx.stroke();
        break;

      case 'moinho': {
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 15, h: 20, wallL: '#f3e7d0', wallR: '#dacab0', roof: '#8f472f', roofDark: '#6e3421', isNight: light.isNight
        });
        const ma = this.time * 1.4;
        ctx.save();
        ctx.translate(sx - 8 * z, sy - 16 * z);
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 2.2 * z;
        for (let i = 0; i < 4; i++) {
          const a = ma + (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 13 * z, Math.sin(a) * 13 * z);
          ctx.stroke();
          ctx.fillStyle = 'rgba(250, 244, 232, 0.9)';
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 3.5 * z, Math.sin(a) * 3.5 * z);
          ctx.lineTo(Math.cos(a) * 12.5 * z, Math.sin(a) * 12.5 * z);
          ctx.lineTo(Math.cos(a + 0.22) * 12 * z, Math.sin(a + 0.22) * 12 * z);
          ctx.lineTo(Math.cos(a + 0.22) * 3.5 * z, Math.sin(a + 0.22) * 3.5 * z);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        break;
      }

      case 'queijaria':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 18, h: 15, wallL: '#fef3c7', wallR: '#f3dfa2', roof: '#d97706', roofDark: '#b45309', chimney: true, isNight: light.isNight
        });
        break;

      case 'tecelagem':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 18, h: 15, wallL: '#fde6e8', wallR: '#f3c6cc', roof: '#9d174d', roofDark: '#831843', chimney: true, isNight: light.isNight
        });
        break;

      case 'cafeteria':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 18, h: 15, wallL: '#f5e1c8', wallR: '#dec2a0', roof: '#6b3e26', roofDark: '#4a2918', chimney: true, isNight: light.isNight
        });
        break;

      case 'armazem':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 19, h: 16, wallL: '#b0533c', wallR: '#8f3f2c', roof: '#573626', roofDark: '#3f261b', windows: false
        });
        break;

      case 'feira':
        ctx.fillStyle = 'rgba(176, 158, 122, 0.42)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1 * z, 22 * z, 11 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const [ox, oy, col, hi] of [[-9.5, -2.5, '#c8342d', '#f8e6d8'], [8, -3, '#258a48', '#e6f5e6'], [0, 5.5, '#d6821c', '#fef3c7']]) {
          ctx.fillStyle = 'rgba(18, 30, 18, 0.22)';
          ctx.beginPath();
          ctx.ellipse(sx + ox * z, sy + (oy + 1.5) * z, 7.5 * z, 3.6 * z, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8c5a32';
          ctx.fillRect(sx + (ox - 5) * z, sy + (oy - 5) * z, 10 * z, 5 * z);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(sx + (ox - 7.5) * z, sy + (oy - 6) * z);
          ctx.lineTo(sx + ox * z, sy + (oy - 12.5) * z);
          ctx.lineTo(sx + (ox + 7.5) * z, sy + (oy - 6) * z);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = hi;
          ctx.beginPath();
          ctx.moveTo(sx + (ox - 2.5) * z, sy + (oy - 6) * z);
          ctx.lineTo(sx + ox * z, sy + (oy - 12.5) * z);
          ctx.lineTo(sx + (ox + 2.5) * z, sy + (oy - 6) * z);
          ctx.closePath();
          ctx.fill();
        }
        break;

      case 'praca':
        ctx.fillStyle = '#d6cfc2';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 19 * z, 10 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx - 6 * z, sy - 11 * z, 12 * z, 10 * z);
        ctx.fillStyle = '#2c6b53';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 20 * z);
        ctx.lineTo(sx - 10 * z, sy - 11 * z);
        ctx.lineTo(sx + 10 * z, sy - 11 * z);
        ctx.closePath();
        ctx.fill();
        break;

      case 'anfiteatro':
        ctx.fillStyle = 'rgba(18, 30, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2 * z, 23 * z, 12 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d2c9b8';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 21 * z, 11 * z, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#9e9585';
        ctx.lineWidth = 2 * z;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 15.5 * z, 8 * z, 0, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#8c5a32';
        ctx.fillRect(sx - 10 * z, sy - 2.5 * z, 20 * z, 4.5 * z);
        break;

      case 'escola':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 22, h: 17, wallL: '#fef9e7', wallR: '#ebdcb8', roof: '#2b6cb0', roofDark: '#1e4e8c', isNight: light.isNight
        });
        break;

      case 'posto_saude':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 20, h: 16, wallL: '#ffffff', wallR: '#e2e8f0', roof: '#dc2626', roofDark: '#b91c1c', isNight: light.isNight
        });
        break;

      case 'biblioteca':
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 20, h: 18, wallL: '#f3e2c7', wallR: '#d8c09c', roof: '#6d28d9', roofDark: '#5b21b6', isNight: light.isNight
        });
        break;

      case 'mirante':
        ctx.fillStyle = 'rgba(18, 30, 18, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx + 2 * z, sy + 3 * z, 18 * z, 9 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5c3a1e';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.moveTo(sx - 11 * z, sy - 3 * z);
        ctx.lineTo(sx - 11 * z, sy + 5 * z);
        ctx.moveTo(sx + 11 * z, sy - 3 * z);
        ctx.lineTo(sx + 11 * z, sy + 5 * z);
        ctx.stroke();
        ctx.fillStyle = '#9c683a';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 13 * z);
        ctx.lineTo(sx + 16 * z, sy - 5 * z);
        ctx.lineTo(sx, sy + 2 * z);
        ctx.lineTo(sx - 16 * z, sy - 5 * z);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 1.6 * z;
        ctx.stroke();
        break;

      default:
        this.drawIsoHouse(ctx, sx, sy, z, { w: 16, h: 14, isNight: light.isNight });
    }

    // Estrela dourada para construções Nível 2
    if ((tile.building.level || 1) >= 2) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(sx + 12 * z, sy - 22 * z, 3.6 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1 * z;
      ctx.stroke();
    }

    const def = BUILDINGS[type];
    if (def?.needsRoad && !tile.hasRoad) {
      this.drawFloatingAlert(ctx, sx, sy - 28 * z, '!', '#ef4444', z);
    } else if (def?.housing && !tile.hasWater) {
      this.drawFloatingAlert(ctx, sx, sy - 28 * z, '💧', '#38bdf8', z);
    }
  }

  drawNightLights(ctx, order, light) {
    const alpha = light.isNight ? 0.34 : 0.16;
    const z = this.zoom;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const tile of order) {
      if (!tile.building) continue;
      const def = BUILDINGS[tile.building.type];
      if (!def?.lightSource && !def?.housing) continue;
      const { sx, sy } = this.tileToScreen(tile.x, tile.y, tile.elev);
      const r = (def.lightSource ? 46 : 24) * z;
      const g = ctx.createRadialGradient(sx, sy - 8 * z, 2, sx, sy - 8 * z, r);
      g.addColorStop(0, `rgba(255, 226, 130, ${alpha})`);
      g.addColorStop(1, 'rgba(255, 226, 130, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy - 8 * z, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawFloatingAlert(ctx, x, y, text, bg, z) {
    const bob = Math.sin(this.time * 4) * 2.5 * z;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x, y + bob, 7.5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(9, Math.round(10 * z))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + bob + 0.5);
  }

  drawAnimals(ctx) {
    const list = this.sim?.animals;
    if (!Array.isArray(list) || list.length === 0) return;
    const z = this.zoom;
    for (const a of list) {
      const tile = this.sim.tiles[a.ty]?.[a.tx];
      if (!tile) continue;
      const { sx, sy } = this.tileToScreen(a.tx + a.ox, a.ty + a.oy, tile.elev);
      const hop = Math.abs(Math.sin(a.phase)) * 1.4 * z;

      ctx.fillStyle = 'rgba(18, 30, 18, 0.22)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 0.8 * z, 4.2 * z, 2.0 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      if (a.type === 'cow') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 3 * z - hop, 4.8 * z, 3 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(sx + 1.5 * z, sy - 3.5 * z - hop, 1.6 * z, 0, Math.PI * 2);
        ctx.fill();
      } else if (a.type === 'horse') {
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 4 * z - hop, 5.5 * z, 3.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(sx + 4.5 * z, sy - 6 * z - hop, 2.2 * z, 0, Math.PI * 2);
        ctx.fill();
      } else if (a.type === 'sheep' || a.type === 'goat') {
        ctx.fillStyle = a.type === 'goat' ? '#e7e5e4' : '#fef9ef';
        ctx.beginPath();
        ctx.arc(sx, sy - 3 * z - hop, 3.6 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(sx + 3 * z, sy - 3 * z - hop, 1.4 * z, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(sx, sy - 2 * z - hop, 2.2 * z, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawCarts(ctx) {
    const list = this.sim?.carts;
    if (!Array.isArray(list) || list.length === 0) return;
    const z = this.zoom;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const tx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.x)));
      const ty = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.y)));
      const tile = this.sim.tiles[ty]?.[tx];
      if (!tile) continue;
      const { sx, sy } = this.tileToScreen(c.x - 0.5, c.y - 0.5, tile.elev);

      // Determina a direção real do movimento em espaço de tela isométrico
      let vx = (c.targetX !== undefined ? c.targetX + 0.5 : c.x) - c.x;
      let vy = (c.targetY !== undefined ? c.targetY + 0.5 : c.y) - c.y;
      if (Math.hypot(vx, vy) < 0.04 && c.prevX !== undefined && c.prevY !== undefined) {
        vx = (c.targetX ?? c.tx ?? tx) - c.prevX;
        vy = (c.targetY ?? c.ty ?? ty) - c.prevY;
      }
      const p0 = this.tileToScreen(0, 0, 0);
      const p1 = this.tileToScreen(vx || 1, vy || 0, 0);
      const dirX = p1.sx - p0.sx;
      const dirY = p1.sy - p0.sy;
      const facingRight = dirX >= 0;
      const bob = Math.abs(Math.sin((c.phase || 0) * 0.9)) * 0.55 * z;
      const cargoKind = ((c.id ?? i) + (tileHash(i, 7, 307) > 0.5 ? 1 : 0)) % 2;

      ctx.save();
      ctx.translate(sx, sy);

      // Sombra suave no chão acompanhando a direção da carroça
      ctx.fillStyle = 'rgba(20, 32, 18, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0.5 * z, 1.4 * z, 8.2 * z, 3.6 * z, (dirY / Math.max(1, Math.hypot(dirX, dirY))) * 0.35, 0, Math.PI * 2);
      ctx.fill();

      if (!facingRight) ctx.scale(-1, 1);

      // Varal dianteiro em madeira apontando para frente
      ctx.strokeStyle = '#5c381c';
      ctx.lineWidth = Math.max(1.0, 1.4 * z);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(5.0 * z, -2.6 * z - bob);
      ctx.lineTo(10.0 * z, -1.6 * z - bob * 0.4);
      ctx.stroke();

      // Roda traseira (ligeiramente mais escura para dar volume)
      ctx.fillStyle = '#3c2412';
      ctx.beginPath();
      ctx.arc(-3.6 * z, -1.6 * z, 2.2 * z, 0, Math.PI * 2);
      ctx.fill();

      // Caixa/carroceria de madeira marrom quente
      ctx.fillStyle = '#8b572d';
      ctx.fillRect(-6.0 * z, -6.2 * z - bob, 11.4 * z, 4.8 * z);
      ctx.fillStyle = '#6e4220';
      ctx.fillRect(-6.0 * z, -2.8 * z - bob, 11.4 * z, 1.4 * z);
      // Ripas laterais sutis
      ctx.strokeStyle = '#543218';
      ctx.lineWidth = Math.max(0.6, 0.85 * z);
      ctx.beginPath();
      ctx.moveTo(-6.0 * z, -4.2 * z - bob);
      ctx.lineTo(5.4 * z, -4.2 * z - bob);
      ctx.stroke();

      // Carga pequena: sacos bege de grãos ou caixotes de colheita
      if (cargoKind === 0) {
        ctx.fillStyle = '#d8c398';
        ctx.beginPath();
        ctx.ellipse(-2.0 * z, -6.8 * z - bob, 2.8 * z, 2.0 * z, -0.1, 0, Math.PI * 2);
        ctx.ellipse(2.0 * z, -6.6 * z - bob, 2.6 * z, 1.9 * z, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ede0c0';
        ctx.beginPath();
        ctx.ellipse(-2.4 * z, -7.2 * z - bob, 1.5 * z, 0.9 * z, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#b9834b';
        ctx.fillRect(-4.2 * z, -8.8 * z - bob, 4.2 * z, 3.0 * z);
        ctx.fillStyle = '#c9965c';
        ctx.fillRect(0.2 * z, -8.4 * z - bob, 3.8 * z, 2.6 * z);
        ctx.strokeStyle = '#6c4220';
        ctx.lineWidth = Math.max(0.5, 0.7 * z);
        ctx.strokeRect(-4.2 * z, -8.8 * z - bob, 4.2 * z, 3.0 * z);
        ctx.strokeRect(0.2 * z, -8.4 * z - bob, 3.8 * z, 2.6 * z);
      }

      // Roda dianteira escura com cubo central claro
      ctx.fillStyle = '#472a14';
      ctx.beginPath();
      ctx.arc(3.0 * z, -1.2 * z, 2.4 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a07246';
      ctx.beginPath();
      ctx.arc(3.0 * z, -1.2 * z, 0.8 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8f6239';
      ctx.beginPath();
      ctx.arc(-3.6 * z, -1.6 * z, 0.7 * z, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawCitizens(ctx) {
    const list = this.sim?.citizens;
    if (!Array.isArray(list) || list.length === 0) return;
    const z = this.zoom;
    const outfits = ['#c8943a', '#b55b3e', '#627842', '#476484', '#966d48'];
    const pants = ['#524132', '#3d4f63', '#5c4e3e', '#46523a'];
    const hairTones = ['#3c291b', '#523824', '#2f2118'];
    const ink = '#3b2a1a';
    const outlineW = Math.max(0.75, 1.0 * z);

    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const tx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.x)));
      const ty = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.y)));
      const tile = this.sim.tiles[ty]?.[tx];
      if (!tile) continue;
      const { sx, sy } = this.tileToScreen(c.x - 0.5, c.y - 0.5, tile.elev);

      const seed = Number.isFinite(c.id) ? c.id : i;
      const moving = c.targetX !== undefined && c.targetY !== undefined
        ? Math.hypot(c.targetX + 0.5 - c.x, c.targetY + 0.5 - c.y) > 0.04
        : true;
      const phase = c.phase || 0;
      const step = moving ? Math.sin(phase) : 0;
      const bob = moving ? Math.abs(step) * 0.85 * z : 0;

      const tunicColor = outfits[Math.floor(tileHash(seed, 3, 401) * outfits.length)];
      const legColor = pants[Math.floor(tileHash(seed, 5, 409) * pants.length)];
      const hairColor = hairTones[Math.floor(tileHash(seed, 7, 415) * hairTones.length)];
      const hasStrawHat = tileHash(seed, 9, 419) < 0.55;

      // Sombra elíptica discreta nos pés
      ctx.fillStyle = 'rgba(20, 32, 18, 0.22)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 0.9 * z, 3.1 * z, 1.4 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      // Perninhas com balanço suave ao caminhar
      ctx.fillStyle = legColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(0.6, 0.75 * z);
      const lY = sy - 2.4 * z + step * 0.65 * z;
      const rY = sy - 2.4 * z - step * 0.65 * z;
      ctx.fillRect(sx - 1.5 * z, lY, 1.2 * z, 2.5 * z);
      ctx.fillRect(sx + 0.3 * z, rY, 1.2 * z, 2.5 * z);

      // Corpo mais encorpado (túnica/casaco em paleta terrosa com contorno fino marrom-escuro)
      ctx.fillStyle = tunicColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = outlineW;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 4.2 * z - bob, 2.35 * z, 2.45 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cabeça proporcional com tom de pele quente e contorno fino
      ctx.fillStyle = '#e8be96';
      ctx.beginPath();
      ctx.arc(sx, sy - 7.3 * z - bob, 1.65 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Chapéu de palha em tom ocre dourado quente (#d6b26a) ou cabelo castanho/escuro
      if (hasStrawHat) {
        ctx.fillStyle = '#d6b26a';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 8.3 * z - bob, 2.95 * z, 1.0 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#c49b4f';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 8.55 * z - bob, 1.55 * z, 0.95 * z, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(sx, sy - 7.65 * z - bob, 1.68 * z, Math.PI * 0.95, Math.PI * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  drawTileHighlight(ctx, tile, color, lineWidth = 2) {
    const { sx, sy } = this.tileToScreen(tile.x, tile.y, tile.elev);
    const hw = TILE_W * 0.5 * this.zoom;
    const hh = TILE_H * 0.5 * this.zoom;
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  getPreviewSynergies(tile, toolId) {
    const ver = this.sim.synergyVersion || 0;
    const key = `${toolId}:${tile.x},${tile.y}:${ver}`;
    if (this._previewCache.key === key && this._previewCache.result) {
      return this._previewCache.result;
    }
    const ignoreId = tile.building?.id || `${tile.x},${tile.y}`;
    const result = evaluateNeighborSynergies(this.sim, toolId, tile.x, tile.y, ignoreId);
    this._previewCache = { key, result };
    return result;
  }

  drawRoundedLabel(ctx, x, y, text, isPositive) {
    ctx.font = '700 11px "Plus Jakarta Sans", -apple-system, sans-serif';
    const padX = 7;
    const tw = ctx.measureText(text).width;
    const bw = tw + padX * 2;
    const bh = 19;
    const bx = x - bw * 0.5;
    const by = y - bh * 0.5;
    const r = 6;

    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.lineTo(bx + bw - r, by);
    ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
    ctx.lineTo(bx + bw, by + bh - r);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
    ctx.lineTo(bx + r, by + bh);
    ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
    ctx.lineTo(bx, by + r);
    ctx.quadraticCurveTo(bx, by, bx + r, by);
    ctx.closePath();

    ctx.fillStyle = isPositive ? 'rgba(11, 34, 24, 0.9)' : 'rgba(42, 20, 10, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isPositive ? 'rgba(74, 222, 128, 0.82)' : 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = isPositive ? '#86efac' : '#fdba74';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
  }

  drawHoverAndPreview(ctx, tile) {
    if (!this.activeTool) {
      this.drawTileHighlight(ctx, tile, 'rgba(255, 255, 255, 0.85)', 2);
      return;
    }

    if (this.activeTool === 'demolir') {
      this.drawTileHighlight(ctx, tile, '#ef4444', 2.8);
      return;
    }

    const def = BUILDINGS[this.activeTool];
    if (!def) return;
    const check = this.sim.canBuild(tile.x, tile.y, this.activeTool);
    const { sx, sy } = this.tileToScreen(tile.x, tile.y, tile.elev);
    const z = this.zoom;

    if (def.radius) {
      ctx.save();
      ctx.strokeStyle = check.ok ? 'rgba(56, 189, 248, 0.7)' : 'rgba(239, 68, 68, 0.55)';
      ctx.fillStyle = check.ok ? 'rgba(56, 189, 248, 0.12)' : 'rgba(239, 68, 68, 0.09)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sx, sy, def.radius * TILE_W * 0.5 * z, def.radius * TILE_H * 0.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    this.drawTileHighlight(ctx, tile, check.ok ? '#4ade80' : '#ef4444', 2.6);

    if (def.isRoad) {
      this.drawRoad(ctx, tile, sx, sy, z, this.activeTool, check.ok ? 0.68 : 0.36);
    } else {
      const previewSprite = this.sprites.get(this.activeTool);
      if (previewSprite) {
        this.drawSpriteWithShadow(ctx, previewSprite, sx, sy, z, {
          alpha: check.ok ? 0.66 : 0.36
        });
      }
    }

    if (!def.isRoad) {
      const preview = this.getPreviewSynergies(tile, this.activeTool);
      if (preview.links.length > 0) {
        const targetOffsets = new Map();
        ctx.save();
        for (const link of preview.links) {
          const nt = this.sim.tiles[link.targetY]?.[link.targetX];
          if (!nt) continue;
          const isPos = link.kind === 'positive';
          const lineColor = isPos ? 'rgba(74, 222, 128, 0.92)' : 'rgba(251, 146, 60, 0.94)';
          const npos = this.tileToScreen(link.targetX, link.targetY, nt.elev);

          this.drawTileHighlight(ctx, nt, isPos ? 'rgba(74, 222, 128, 0.75)' : 'rgba(251, 146, 60, 0.8)', 1.8);

          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 6 * z);
          ctx.lineTo(npos.sx, npos.sy - 6 * z);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = isPos ? '#4ade80' : '#fb923c';
          ctx.beginPath();
          ctx.arc(npos.sx, npos.sy - 6 * z, 3.2 * z, 0, Math.PI * 2);
          ctx.fill();

          const tKey = `${link.targetX},${link.targetY}`;
          const stackIdx = targetOffsets.get(tKey) || 0;
          targetOffsets.set(tKey, stackIdx + 1);

          const lx = sx * 0.38 + npos.sx * 0.62;
          const ly = (sy + npos.sy) * 0.5 - 14 * z - stackIdx * 21;
          this.drawRoundedLabel(ctx, lx, ly, link.label, isPos);
        }
        ctx.restore();
      }
    }
  }

  drawAtmosphere(ctx, season, weather, light, dt) {
    const w = this.width;
    const h = this.height;
    const blend = this.getTimeBlend();

    if (light.isNight) {
      ctx.fillStyle = 'rgba(14, 26, 48, 0.16)';
      ctx.fillRect(0, 0, w, h);
    } else if (blend.from === 'porDoSol' || blend.to === 'porDoSol') {
      const warmAlpha = (blend.to === 'porDoSol' ? blend.mix : 1 - blend.mix) * 0.07;
      ctx.fillStyle = `rgba(242, 158, 92, ${warmAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (blend.from === 'amanhecer' && blend.mix < 0.65) {
      const roseAlpha = (1 - blend.mix / 0.65) * 0.05;
      ctx.fillStyle = `rgba(255, 206, 188, ${roseAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Neblina serrana
    if (weather.id === 'neblina') {
      ctx.fillStyle = 'rgba(230, 242, 245, 0.16)';
      ctx.fillRect(0, 0, w, h);
    }

    // Chuva mansa animada
    if (weather.id === 'chuva') {
      ctx.strokeStyle = 'rgba(210, 235, 255, 0.42)';
      ctx.lineWidth = 1.1;
      for (const r of this.raindrops) {
        r.y += r.speed * dt;
        r.x -= r.speed * 0.18 * dt;
        if (r.y > 1) { r.y = -0.05; r.x = Math.random(); }
        if (r.x < 0) r.x = 1;
        const rx = r.x * w;
        const ry = r.y * h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + r.len);
        ctx.stroke();
      }
      return;
    }

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 3;
      if (p.y > 1) { p.y = -0.02; p.x = Math.random(); }
      if (p.x < 0) p.x = 1;
      if (p.x > 1) p.x = 0;

      const px = p.x * w;
      const py = p.y * h;

      if (light.isNight) {
        const glow = 0.25 + 0.65 * Math.abs(Math.sin(p.phase));
        ctx.fillStyle = `rgba(252, 234, 122, ${glow.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * 0.78, 0, Math.PI * 2);
        ctx.fill();
      } else if (season.id === 'primavera') {
        ctx.fillStyle = 'rgba(254, 215, 226, 0.65)';
        ctx.beginPath();
        ctx.ellipse(px, py, p.size, p.size * 0.55, p.phase, 0, Math.PI * 2);
        ctx.fill();
      } else if (season.id === 'outono') {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.55)';
        ctx.beginPath();
        ctx.ellipse(px, py, p.size * 1.1, p.size * 0.5, p.phase, 0, Math.PI * 2);
        ctx.fill();
      } else if (season.id === 'inverno') {
        ctx.fillStyle = 'rgba(240, 248, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(px, py, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
