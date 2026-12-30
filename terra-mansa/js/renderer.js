/* ============================================================================
   TERRA MANSA v2 — Renderizador 2.5D Isométrico em Canvas HD
   Montanhas panorâmicas, chuva/neblina, pássaros, carroças, luzes noturnas,
   40 sprites procedurais e minimapa interativo
   ============================================================================ */

import { GRID_SIZE, BUILDINGS } from './data.js';
import { evaluateNeighborSynergies } from './simulation.js';
import { SpriteLoader, BACKGROUND_MANIFEST, getTreeSpriteKey } from './sprites.js';

const TILE_W = 68;
const TILE_H = 34;
const ELEV_H = 14;

function tileHash(x, y, salt = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function shadeHex(hex, delta) {
  const num = parseInt(hex.slice(1), 16);
  const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const r = clampByte(((num >> 16) & 255) + delta);
  const g = clampByte(((num >> 8) & 255) + Math.round(delta * 1.1));
  const b = clampByte((num & 255) + Math.round(delta * 0.7));
  return `rgb(${r},${g},${b})`;
}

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
    ctx.scale(this.dpr, this.dpr);

    const season = this.sim.getSeason();
    const weather = this.sim.getWeather();
    const light = this.getDaylight();

    this.drawSkyAndMountains(ctx, season, weather, light, dt);

    const order = this.getDrawOrder();
    for (const tile of order) {
      this.drawTile(ctx, tile, season, light);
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

    ctx.restore();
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
    off.width = 64;
    off.height = 64;
    const octx = off.getContext('2d');
    if (!octx) return null;
    for (let i = 0; i < 42; i++) {
      const rx = tileHash(i, 3, 101) * 64;
      const ry = tileHash(i, 7, 202) * 64;
      const rw = 6 + tileHash(i, 11, 303) * 10;
      const rh = 1.6 + tileHash(i, 13, 404) * 2.2;
      const light = tileHash(i, 17, 505) > 0.48;
      octx.fillStyle = light ? 'rgba(255, 250, 220, 0.065)' : 'rgba(18, 40, 16, 0.075)';
      octx.beginPath();
      octx.ellipse(rx, ry, rw * 0.5, rh * 0.5, (tileHash(i, 19, 606) - 0.5) * 0.5, 0, Math.PI * 2);
      octx.fill();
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
    const dy = (h - dh) * 0.4;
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

      // Pássaros suaves no céu diurno
      if (!light.isNight && weather.id !== 'chuva') {
        ctx.strokeStyle = 'rgba(25, 42, 48, 0.48)';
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

      // Névoa suave no fundo do vale para integrar a maquete ao horizonte
      ctx.fillStyle = light.isNight ? 'rgba(14, 28, 42, 0.28)' : 'rgba(225, 240, 232, 0.16)';
      ctx.fillRect(0, h * 0.42, w, h * 0.58);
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

    // Montanhas panorâmicas em 3 camadas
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

  getTerrainColors(tile, season) {
    if (tile.terrain === 'agua') {
      const shift = Math.round((tileHash(tile.x, tile.y, 11) - 0.5) * 10);
      return { top: shadeHex('#3c96c8', shift), left: '#26688f', right: '#1d5273' };
    }
    if (tile.terrain === 'rocha') {
      const shift = Math.round((tileHash(tile.x, tile.y, 17) - 0.5) * 14);
      return { top: shadeHex('#8c9496', shift), left: '#697173', right: '#52595b' };
    }
    const seasonShift = season.id;
    const toneDelta = Math.round((tileHash(tile.x, tile.y, 3) - 0.5) * 16);
    if (tile.terrain === 'fertil') {
      if (seasonShift === 'outono') return { top: shadeHex('#7e994f', toneDelta), left: '#5f4936', right: '#4a3829' };
      if (seasonShift === 'inverno') return { top: shadeHex('#839b78', toneDelta), left: '#5f4e3d', right: '#4a3c2f' };
      return { top: shadeHex('#63a84a', toneDelta), left: '#614a35', right: '#4b3828' };
    }
    if (tile.terrain === 'encosta') {
      if (seasonShift === 'outono') return { top: shadeHex('#9da65a', toneDelta), left: '#6d5841', right: '#564532' };
      if (seasonShift === 'inverno') return { top: shadeHex('#95a98b', toneDelta), left: '#6c5c4a', right: '#55483a' };
      return { top: shadeHex('#7cb558', toneDelta), left: '#6c553d', right: '#54422f' };
    }
    if (seasonShift === 'outono') return { top: shadeHex('#95a852', toneDelta), left: '#6b543c', right: '#53412e' };
    if (seasonShift === 'inverno') return { top: shadeHex('#8da681', toneDelta), left: '#685644', right: '#524436' };
    return { top: shadeHex('#73b352', toneDelta), left: '#6a523a', right: '#533f2c' };
  }

  drawRiverBanks(ctx, tile, sx, sy, hw, hh, z) {
    if (tile.terrain === 'agua') return;
    const rot = this.rotation & 3;
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 }
    ];
    const verts = [
      [sx, sy - hh],
      [sx + hw, sy],
      [sx, sy + hh],
      [sx - hw, sy]
    ];

    let hasBank = false;
    for (let i = 0; i < 4; i++) {
      const d = dirs[i];
      const nt = this.sim.tiles[tile.y + d.dy]?.[tile.x + d.dx];
      if (!nt || nt.terrain !== 'agua') continue;
      hasBank = true;
      const edgeIdx = (i + rot) & 3;
      const a = verts[edgeIdx];
      const b = verts[(edgeIdx + 1) & 3];
      ctx.strokeStyle = 'rgba(204, 184, 138, 0.72)';
      ctx.lineWidth = Math.max(2.2, 4.2 * z);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();

      // Pedregulhos sutis na margem
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;
      ctx.fillStyle = 'rgba(138, 132, 118, 0.55)';
      ctx.beginPath();
      ctx.arc(mx + (tileHash(tile.x, tile.y, 21 + i) - 0.5) * 8 * z, my + (tileHash(tile.x, tile.y, 31 + i) - 0.5) * 4 * z, 1.8 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hasBank) {
      ctx.fillStyle = 'rgba(209, 191, 146, 0.16)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - hh);
      ctx.lineTo(sx + hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx - hw, sy);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawOrganicGroundDetails(ctx, tile, sx, sy, z, season) {
    const h1 = tileHash(tile.x, tile.y, 7);
    const h2 = tileHash(tile.x, tile.y, 13);

    // Tufos discretos de capim em parte dos tiles vazios
    if (tile.terrain !== 'rocha' && h1 < 0.58) {
      const gx = sx + (h2 - 0.5) * 26 * z;
      const gy = sy + (tileHash(tile.x, tile.y, 19) - 0.5) * 12 * z;
      ctx.strokeStyle = season.id === 'outono'
        ? 'rgba(118, 116, 48, 0.42)'
        : season.id === 'inverno'
          ? 'rgba(104, 128, 96, 0.38)'
          : 'rgba(54, 108, 42, 0.42)';
      ctx.lineWidth = Math.max(0.8, 1.1 * z);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 2.2 * z, gy - 4.2 * z);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 1.8 * z, gy - 4.6 * z);
      ctx.stroke();
    }

    // Pedrinhas ocasionais
    if (h2 > 0.72) {
      const px = sx + (h1 - 0.5) * 28 * z;
      const py = sy + (tileHash(tile.x, tile.y, 29) - 0.5) * 12 * z;
      ctx.fillStyle = 'rgba(128, 132, 124, 0.48)';
      ctx.beginPath();
      ctx.ellipse(px, py, 2.2 * z, 1.3 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flores silvestres
    if (tile.flowers && season.id !== 'inverno') {
      const fColor = season.id === 'primavera' ? '#fef08a' : season.id === 'outono' ? '#fdba74' : '#ffffff';
      ctx.fillStyle = fColor;
      ctx.beginPath();
      ctx.arc(sx - 7 * z, sy - 1 * z, 1.8 * z, 0, Math.PI * 2);
      ctx.arc(sx + 6 * z, sy + 3 * z, 1.6 * z, 0, Math.PI * 2);
      ctx.arc(sx + 1 * z, sy - 4 * z, 1.5 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    if (tile.rock) {
      const rockKey = tileHash(tile.x, tile.y, 41) < 0.5 ? 'rocha-1' : 'rocha-2';
      const rockSprite = this.sprites.get(rockKey);
      if (rockSprite) {
        const flipX = tileHash(tile.x, tile.y, 53) < 0.5;
        this.drawSpriteWithShadow(ctx, rockSprite, sx, sy, z, { flipX });
      } else {
        ctx.fillStyle = '#8b9396';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 2 * z, 8 * z, 5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#adb5b8';
        ctx.beginPath();
        ctx.ellipse(sx - 2 * z, sy - 4 * z, 4 * z, 2.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawRiverSurface(ctx, tile, sx, sy, hw, hh, z, light) {
    // Profundidade central mais escura
    ctx.fillStyle = light.isNight ? 'rgba(12, 34, 58, 0.36)' : 'rgba(18, 72, 112, 0.24)';
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh * 0.68);
    ctx.lineTo(sx + hw * 0.68, sy);
    ctx.lineTo(sx, sy + hh * 0.68);
    ctx.lineTo(sx - hw * 0.68, sy);
    ctx.closePath();
    ctx.fill();

    // Reflexo do horário do dia
    const blend = this.getTimeBlend();
    let sheenColor = 'rgba(220, 244, 255, 0.22)';
    if (light.isNight) sheenColor = 'rgba(140, 178, 224, 0.16)';
    else if (blend.to === 'porDoSol' || blend.from === 'porDoSol') sheenColor = 'rgba(255, 204, 148, 0.28)';
    else if (blend.to === 'amanhecer' || blend.from === 'amanhecer') sheenColor = 'rgba(255, 214, 208, 0.24)';

    const shimmer = Math.sin(this.time * 1.9 + tile.x * 1.1 + tile.y * 0.8) * 3.5 * z;
    ctx.fillStyle = sheenColor;
    ctx.beginPath();
    ctx.ellipse(sx + shimmer * 0.6, sy - 2 * z, 11 * z, 3.2 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    // Correnteza animada
    const wave = Math.sin(this.time * 2.6 + tile.x * 0.9 + tile.y * 0.7) * 3 * z;
    ctx.strokeStyle = light.isNight ? 'rgba(180, 212, 245, 0.3)' : 'rgba(232, 249, 255, 0.5)';
    ctx.lineWidth = Math.max(0.9, 1.3 * z);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 11 * z + wave, sy - 2.5 * z);
    ctx.lineTo(sx + 5 * z + wave, sy - 2.5 * z);
    ctx.moveTo(sx - 4 * z - wave, sy + 4.5 * z);
    ctx.lineTo(sx + 10 * z - wave, sy + 4.5 * z);
    ctx.stroke();

    // Espuma leve nas bordas em contato com terra
    const rot = this.rotation & 3;
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 }
    ];
    const verts = [
      [sx, sy - hh],
      [sx + hw, sy],
      [sx, sy + hh],
      [sx - hw, sy]
    ];
    ctx.strokeStyle = light.isNight ? 'rgba(195, 222, 245, 0.28)' : 'rgba(240, 250, 255, 0.62)';
    ctx.lineWidth = Math.max(1.0, 1.8 * z);
    for (let i = 0; i < 4; i++) {
      const nt = this.sim.tiles[tile.y + dirs[i].dy]?.[tile.x + dirs[i].dx];
      if (!nt || nt.terrain === 'agua') continue;
      const edgeIdx = (i + rot) & 3;
      const a = verts[edgeIdx];
      const b = verts[(edgeIdx + 1) & 3];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }

  drawTile(ctx, tile, season, light) {
    const { sx, sy } = this.tileToScreen(tile.x, tile.y, tile.elev);
    const z = this.zoom;
    const hw = TILE_W * 0.5 * z;
    const hh = TILE_H * 0.5 * z;
    const blockH = (tile.elev * ELEV_H + 14) * z;

    const colors = this.getTerrainColors(tile, season);

    // Face lateral esquerda em camadas (terra + rocha em relevos altos + borda de grama)
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh + blockH);
    ctx.lineTo(sx - hw, sy + blockH);
    ctx.closePath();
    ctx.fillStyle = colors.left;
    ctx.fill();

    // Face lateral direita
    ctx.beginPath();
    ctx.moveTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh + blockH);
    ctx.lineTo(sx + hw, sy + blockH);
    ctx.closePath();
    ctx.fillStyle = colors.right;
    ctx.fill();

    // Camada rochosa inferior em relevos altos (elev >= 2)
    if (tile.terrain !== 'agua' && tile.elev >= 2) {
      const rockStart = Math.min(blockH * 0.52, 16 * z);
      ctx.fillStyle = 'rgba(84, 92, 96, 0.42)';
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy + rockStart);
      ctx.lineTo(sx, sy + hh + rockStart);
      ctx.lineTo(sx, sy + hh + blockH);
      ctx.lineTo(sx - hw, sy + blockH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(58, 66, 70, 0.48)';
      ctx.beginPath();
      ctx.moveTo(sx + hw, sy + rockStart);
      ctx.lineTo(sx, sy + hh + rockStart);
      ctx.lineTo(sx, sy + hh + blockH);
      ctx.lineTo(sx + hw, sy + blockH);
      ctx.closePath();
      ctx.fill();
    }

    // Borda de grama caída nas laterais de terrenos verdes
    if (tile.terrain !== 'agua' && tile.terrain !== 'rocha') {
      const lipH = Math.max(2.5, 4.2 * z);
      ctx.fillStyle = shadeHex('#5a9842', season.id === 'outono' ? 8 : season.id === 'inverno' ? -4 : 0);
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx, sy + hh + lipH);
      ctx.lineTo(sx - hw, sy + lipH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shadeHex('#487f35', season.id === 'outono' ? 6 : season.id === 'inverno' ? -4 : 0);
      ctx.beginPath();
      ctx.moveTo(sx + hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx, sy + hh + lipH);
      ctx.lineTo(sx + hw, sy + lipH);
      ctx.closePath();
      ctx.fill();
    }

    // Face superior do losango
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.fillStyle = colors.top;
    ctx.fill();

    // Textura offscreen de pincelada em prado, várzea fértil e encosta alta
    if (this.brushPattern && (tile.terrain === 'prado' || tile.terrain === 'fertil' || tile.terrain === 'encosta')) {
      ctx.fillStyle = this.brushPattern;
      ctx.fill();
    }

    // Borda sutil para suavizar a malha isométrica
    ctx.strokeStyle = tile.terrain === 'agua' ? 'rgba(255,255,255,0.12)' : 'rgba(22, 48, 28, 0.07)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Margem arenosa / pedregulhos onde o terreno encosta no rio
    this.drawRiverBanks(ctx, tile, sx, sy, hw, hh, z);

    if (tile.terrain === 'agua') {
      this.drawRiverSurface(ctx, tile, sx, sy, hw, hh, z, light);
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
      this.drawNativeTree(ctx, sx, sy, z, tile.tree, season, tile.x + tile.y);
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
    const drawW = TILE_W * meta.widthScale * z;
    const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
    const drawH = drawW * aspect;
    const dx = sx - drawW * 0.5;
    const dy = sy + TILE_H * 0.5 * z - drawH * meta.anchorY + (opts.offsetY || 0) * z;

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;

    if (!opts.skipShadow) {
      ctx.fillStyle = 'rgba(20, 32, 18, 0.22)';
      ctx.beginPath();
      ctx.ellipse(
        sx,
        sy + (meta.shadowOffY ?? 2) * z,
        (meta.shadowRx ?? 22) * z,
        (meta.shadowRy ?? 11) * z,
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

  drawNativeTree(ctx, sx, sy, z, kind, season, seed) {
    const spriteKey = getTreeSpriteKey(kind);
    if (spriteKey) {
      const entry = this.sprites.get(spriteKey);
      if (entry) {
        const swayY = Math.sin(this.time * 1.4 + seed) * 0.6;
        this.drawSpriteWithShadow(ctx, entry, sx, sy, z, { offsetY: swayY });
        return;
      }
    }

    const sway = Math.sin(this.time * 1.4 + seed) * 1.4 * z;
    ctx.fillStyle = 'rgba(15, 35, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(sx + 4 * z, sy + 2 * z, 11 * z, 5.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 1) {
      ctx.strokeStyle = '#6b472b';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 2 * z);
      ctx.lineTo(sx + sway * 0.4, sy - 24 * z);
      ctx.stroke();

      ctx.fillStyle = season.id === 'inverno' ? '#2c5b48' : '#245c3c';
      ctx.beginPath();
      ctx.ellipse(sx + sway, sy - 25 * z, 14 * z, 5.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#33754e';
      ctx.beginPath();
      ctx.ellipse(sx + sway - 2 * z, sy - 27 * z, 10 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 2) {
      ctx.strokeStyle = '#634329';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 2 * z);
      ctx.lineTo(sx + sway * 0.3, sy - 14 * z);
      ctx.stroke();

      const c1 = season.id === 'primavera' ? (seed % 2 === 0 ? '#facc15' : '#f472b6')
        : season.id === 'outono' ? '#d97706' : '#3b8244';
      const c2 = season.id === 'primavera' ? (seed % 2 === 0 ? '#fde047' : '#f9a8d4')
        : season.id === 'outono' ? '#f59e0b' : '#529c59';

      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(sx + sway, sy - 18 * z, 10.5 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(sx + sway - 3 * z, sy - 21 * z, 7 * z, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (const [ox, oy, sc] of [[-5, 2, 0.85], [5, -1, 1.0]]) {
        const px = sx + ox * z;
        const py = sy + oy * z;
        ctx.fillStyle = '#5c3c24';
        ctx.fillRect(px - 1.5 * z, py - 6 * z, 3 * z, 7 * z);
        ctx.fillStyle = '#2b613f';
        ctx.beginPath();
        ctx.moveTo(px + sway * 0.5, py - 24 * z * sc);
        ctx.lineTo(px + 9 * z * sc, py - 5 * z);
        ctx.lineTo(px - 9 * z * sc, py - 5 * z);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  drawIsoHouse(ctx, sx, sy, z, opts) {
    const {
      w = 18, h = 14,
      wallL = '#efe3cc', wallR = '#d6c3a5',
      roof = '#b8543a', roofDark = '#943e29',
      chimney = false, windows = true, isNight = false
    } = opts;
    const hw = w * z;
    const hh = w * 0.5 * z;
    const bh = h * z;

    ctx.fillStyle = 'rgba(18, 30, 20, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx + 5 * z, sy + 4 * z, hw * 1.15, hh * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = wallL;
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - bh);
    ctx.lineTo(sx - hw, sy - bh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = wallR;
    ctx.beginPath();
    ctx.moveTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - bh);
    ctx.lineTo(sx + hw, sy - bh);
    ctx.closePath();
    ctx.fill();

    const peakY = sy - bh - 10 * z;
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(sx, peakY);
    ctx.lineTo(sx - hw - 2 * z, sy - bh + 1 * z);
    ctx.lineTo(sx, sy + hh - bh + 2 * z);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(sx, peakY);
    ctx.lineTo(sx + hw + 2 * z, sy - bh + 1 * z);
    ctx.lineTo(sx, sy + hh - bh + 2 * z);
    ctx.closePath();
    ctx.fill();

    if (windows) {
      ctx.fillStyle = isNight ? '#fde047' : '#4a6b7c';
      ctx.fillRect(sx - hw * 0.62, sy - bh * 0.55, 4 * z, 4.5 * z);
      ctx.fillRect(sx + hw * 0.28, sy - bh * 0.55, 4 * z, 4.5 * z);
    }

    if (chimney) {
      ctx.fillStyle = '#7c5040';
      ctx.fillRect(sx + 4 * z, peakY + 1 * z, 4 * z, 8 * z);
      const puff = (this.time * 0.7 + sx * 0.02) % 1;
      ctx.fillStyle = `rgba(245, 245, 245, ${0.55 * (1 - puff)})`;
      ctx.beginPath();
      ctx.arc(sx + 6 * z + puff * 7 * z, peakY - 2 * z - puff * 16 * z, (2.5 + puff * 4) * z, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBuilding(ctx, tile, sx, sy, z, season, light) {
    const type = tile.building.type;
    const hw = TILE_W * 0.5 * z;
    const hh = TILE_H * 0.5 * z;

    if (type === 'estrada_terra' || type === 'estrada_pedra' || type === 'ponte') {
      const isDirt = type === 'estrada_terra';
      const isStone = type === 'estrada_pedra';
      const roadColor = isDirt ? '#be9968' : isStone ? '#a2aab0' : '#8f5d34';
      const borderColor = isDirt ? '#8f6b41' : isStone ? '#6e767c' : '#57361c';
      const edgeW = (isDirt ? 13 : 11.5) * z;

      ctx.beginPath();
      ctx.moveTo(sx, sy - hh * 0.72);
      ctx.lineTo(sx + hw * 0.72, sy);
      ctx.lineTo(sx, sy + hh * 0.72);
      ctx.lineTo(sx - hw * 0.72, sy);
      ctx.closePath();
      ctx.fillStyle = roadColor;
      ctx.fill();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = (isDirt ? 1.0 : 1.4) * z;
      ctx.stroke();

      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      ctx.lineCap = 'round';
      for (const [dx, dy] of dirs) {
        const nt = this.sim.tiles[tile.y + dy]?.[tile.x + dx];
        if (nt && nt.building && BUILDINGS[nt.building.type]?.isRoad) {
          const npos = this.tileToScreen(nt.x, nt.y, nt.elev);
          const mx = (sx + npos.sx) * 0.5;
          const my = (sy + npos.sy) * 0.5;
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = edgeW + 2 * z;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(mx, my);
          ctx.stroke();

          ctx.strokeStyle = roadColor;
          ctx.lineWidth = edgeW;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(mx, my);
          ctx.stroke();
        }
      }

      // Detalhes orgânicos: cascalho (terra) ou lajotas (pedra)
      if (isDirt) {
        ctx.fillStyle = 'rgba(130, 94, 52, 0.35)';
        for (let k = 0; k < 3; k++) {
          const ox = (tileHash(tile.x, tile.y, 61 + k) - 0.5) * 18 * z;
          const oy = (tileHash(tile.x, tile.y, 71 + k) - 0.5) * 9 * z;
          ctx.beginPath();
          ctx.arc(sx + ox, sy + oy, 1.3 * z, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isStone) {
        ctx.fillStyle = 'rgba(235, 240, 245, 0.32)';
        for (let k = 0; k < 4; k++) {
          const ox = (tileHash(tile.x, tile.y, 81 + k) - 0.5) * 18 * z;
          const oy = (tileHash(tile.x, tile.y, 91 + k) - 0.5) * 9 * z;
          ctx.beginPath();
          ctx.ellipse(sx + ox, sy + oy, 3.0 * z, 1.6 * z, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return;
    }

    const spriteEntry = this.sprites.get(type);

    if (spriteEntry) {
      this.drawSpriteWithShadow(ctx, spriteEntry, sx, sy, z);
    } else switch (type) {
      case 'poste_solar':
        ctx.strokeStyle = '#5c4028';
        ctx.lineWidth = 2.6 * z;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2 * z);
        ctx.lineTo(sx, sy - 20 * z);
        ctx.stroke();
        ctx.fillStyle = light.isNight ? '#fef08a' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(sx, sy - 22 * z, 4 * z, 0, Math.PI * 2);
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
        ctx.fillStyle = '#8b9296';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 2 * z, 9 * z, 5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 4 * z, 6 * z, 3.2 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 2.2 * z;
        ctx.beginPath();
        ctx.moveTo(sx - 7 * z, sy - 3 * z);
        ctx.lineTo(sx - 7 * z, sy - 16 * z);
        ctx.moveTo(sx + 7 * z, sy - 3 * z);
        ctx.lineTo(sx + 7 * z, sy - 16 * z);
        ctx.stroke();
        ctx.fillStyle = '#9c4a32';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 23 * z);
        ctx.lineTo(sx - 11 * z, sy - 14 * z);
        ctx.lineTo(sx + 11 * z, sy - 14 * z);
        ctx.closePath();
        ctx.fill();
        break;

      case 'roda_agua': {
        this.drawIsoHouse(ctx, sx - 4 * z, sy, z, {
          w: 13, h: 13, wallL: '#c79b6b', wallR: '#a67b4f', roof: '#6b4226', roofDark: '#52311b', windows: false
        });
        const ang = this.time * 2.2;
        ctx.save();
        ctx.translate(sx + 11 * z, sy - 6 * z);
        ctx.strokeStyle = '#5c381f';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.arc(0, 0, 8 * z, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = ang + (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 8 * z, Math.sin(a) * 8 * z);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      case 'solar':
        for (const [ox, oy] of [[-9, -3], [6, 2]]) {
          ctx.fillStyle = '#1e3a5f';
          ctx.beginPath();
          ctx.moveTo(sx + ox * z, sy + oy * z - 10 * z);
          ctx.lineTo(sx + (ox + 12) * z, sy + oy * z - 5 * z);
          ctx.lineTo(sx + (ox + 8) * z, sy + oy * z + 2 * z);
          ctx.lineTo(sx + (ox - 4) * z, sy + oy * z - 3 * z);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 1.1 * z;
          ctx.stroke();
        }
        break;

      case 'eolica': {
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 3 * z;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2 * z);
        ctx.lineTo(sx, sy - 30 * z);
        ctx.stroke();
        const a0 = this.time * 2.6;
        ctx.save();
        ctx.translate(sx, sy - 30 * z);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4 * z;
        for (let i = 0; i < 3; i++) {
          const a = a0 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 14 * z, Math.sin(a) * 14 * z);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      case 'biodigestor':
        ctx.fillStyle = '#477a57';
        ctx.beginPath();
        ctx.arc(sx, sy - 6 * z, 11 * z, Math.PI, 0);
        ctx.lineTo(sx + 11 * z, sy + 2 * z);
        ctx.lineTo(sx - 11 * z, sy + 2 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.arc(sx, sy - 10 * z, 4 * z, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'horta':
      case 'lavoura_graos':
      case 'cafezal':
      case 'vinhedo':
      case 'campo_girassol': {
        const prog = tile.building.progress || 0.5;
        for (let r = -1.5; r <= 1.5; r += 1) {
          const ry = sy + r * 4.5 * z;
          ctx.strokeStyle = '#5c4028';
          ctx.lineWidth = 3 * z;
          ctx.beginPath();
          ctx.moveTo(sx - 15 * z + r * 3 * z, ry - 4 * z);
          ctx.lineTo(sx + 11 * z + r * 3 * z, ry + 5 * z);
          ctx.stroke();

          const cropColor =
            type === 'lavoura_graos' ? (prog > 0.65 ? '#eab308' : '#84cc16')
            : type === 'cafezal' ? '#166534'
            : type === 'vinhedo' ? '#7e22ce'
            : type === 'campo_girassol' ? '#facc15'
            : '#22c55e';
          ctx.fillStyle = season.id === 'inverno' ? '#7a8f74' : cropColor;
          for (let k = -2; k <= 2; k++) {
            const cx = sx + k * 5 * z + r * 3 * z;
            const cy = ry + k * 1.8 * z - (2 + prog * 4) * z;
            ctx.beginPath();
            ctx.arc(cx, cy, (2.2 + prog * 1.5) * z, 0, Math.PI * 2);
            ctx.fill();
            if (type === 'campo_girassol' && season.id !== 'inverno') {
              ctx.fillStyle = '#713f12';
              ctx.beginPath();
              ctx.arc(cx, cy, 1.1 * z, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = cropColor;
            }
          }
        }
        break;
      }

      case 'pomar': {
        const fruitColor = season.id === 'primavera' ? '#fbcfe8' : season.id === 'inverno' ? '#6b8e6e' : '#ef4444';
        for (const [ox, oy] of [[-9, -2], [8, -1], [0, 5]]) {
          const px = sx + ox * z;
          const py = sy + oy * z;
          ctx.fillStyle = '#6b4226';
          ctx.fillRect(px - 1.5 * z, py - 8 * z, 3 * z, 8 * z);
          ctx.fillStyle = '#2f7a3e';
          ctx.beginPath();
          ctx.arc(px, py - 12 * z, 7 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = fruitColor;
          ctx.beginPath();
          ctx.arc(px - 2.5 * z, py - 13 * z, 1.7 * z, 0, Math.PI * 2);
          ctx.arc(px + 2.5 * z, py - 10 * z, 1.7 * z, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'estufa':
        ctx.fillStyle = 'rgba(219, 245, 255, 0.72)';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4 * z;
        ctx.beginPath();
        ctx.ellipse(sx, sy - 6 * z, 17 * z, 11 * z, 0, Math.PI, 0);
        ctx.lineTo(sx + 17 * z, sy + 2 * z);
        ctx.lineTo(sx - 17 * z, sy + 2 * z);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx - 11 * z, sy - 3 * z, 22 * z, 3.5 * z);
        break;

      case 'apiario':
        for (const [ox, oy] of [[-8, 0], [0, -4], [8, 1]]) {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(sx + (ox - 3) * z, sy + (oy - 8) * z, 6 * z, 8 * z);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(sx + (ox - 4) * z, sy + (oy - 10) * z, 8 * z, 2.5 * z);
        }
        break;

      case 'galinheiro':
      case 'pasto_vacas':
      case 'aprisco':
      case 'cabras':
      case 'haras':
        ctx.strokeStyle = '#7c502d';
        ctx.lineWidth = 1.8 * z;
        ctx.beginPath();
        ctx.moveTo(sx, sy - hh * 0.78);
        ctx.lineTo(sx + hw * 0.78, sy);
        ctx.lineTo(sx, sy + hh * 0.78);
        ctx.lineTo(sx - hw * 0.78, sy);
        ctx.closePath();
        ctx.stroke();
        this.drawIsoHouse(ctx, sx - 9 * z, sy - 5 * z, z, {
          w: 8, h: 7, wallL: '#b87a4b', wallR: '#965e36', roof: '#7c2d12', roofDark: '#5c1f0b', windows: false
        });
        break;

      case 'piscicultura':
        ctx.fillStyle = '#2e88b8';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 18 * z, 10 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a18668';
        ctx.lineWidth = 2.2 * z;
        ctx.stroke();
        break;

      case 'moinho': {
        this.drawIsoHouse(ctx, sx, sy, z, {
          w: 15, h: 20, wallL: '#f3e7d0', wallR: '#dacab0', roof: '#8f472f', roofDark: '#6e3421', isNight: light.isNight
        });
        const ma = this.time * 1.4;
        ctx.save();
        ctx.translate(sx - 8 * z, sy - 16 * z);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.4 * z;
        for (let i = 0; i < 4; i++) {
          const a = ma + (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 12 * z, Math.sin(a) * 12 * z);
          ctx.stroke();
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
        for (const [ox, oy, col] of [[-9, -2, '#dc2626'], [7, -3, '#16a34a'], [0, 5, '#d97706']]) {
          ctx.fillStyle = '#8c5a32';
          ctx.fillRect(sx + (ox - 5) * z, sy + (oy - 5) * z, 10 * z, 5 * z);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(sx + (ox - 7) * z, sy + (oy - 6) * z);
          ctx.lineTo(sx + ox * z, sy + (oy - 12) * z);
          ctx.lineTo(sx + (ox + 7) * z, sy + (oy - 6) * z);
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
        ctx.fillStyle = '#cfc7ba';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 21 * z, 11 * z, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#9e9585';
        ctx.lineWidth = 2 * z;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 15 * z, 8 * z, 0, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#8c5a32';
        ctx.fillRect(sx - 9 * z, sy - 2 * z, 18 * z, 4 * z);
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
        ctx.fillStyle = '#8c5a32';
        ctx.fillRect(sx - 13 * z, sy - 8 * z, 26 * z, 5 * z);
        ctx.strokeStyle = '#5c3a1e';
        ctx.lineWidth = 2 * z;
        ctx.beginPath();
        ctx.moveTo(sx - 10 * z, sy - 3 * z);
        ctx.lineTo(sx - 10 * z, sy + 5 * z);
        ctx.moveTo(sx + 10 * z, sy - 3 * z);
        ctx.lineTo(sx + 10 * z, sy + 5 * z);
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
    const z = this.zoom;
    for (const a of this.animals) {
      const tile = this.sim.tiles[a.ty]?.[a.tx];
      if (!tile) continue;
      const { sx, sy } = this.tileToScreen(a.tx + a.ox, a.ty + a.oy, tile.elev);
      const hop = Math.abs(Math.sin(a.phase)) * 1.4 * z;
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
    const z = this.zoom;
    for (const c of this.sim.carts) {
      const tx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.x)));
      const ty = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.y)));
      const tile = this.sim.tiles[ty]?.[tx];
      if (!tile) continue;
      const { sx, sy } = this.tileToScreen(c.x - 0.5, c.y - 0.5, tile.elev);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1 * z, 6 * z, 3 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c4a26';
      ctx.fillRect(sx - 5 * z, sy - 5 * z, 10 * z, 5 * z);
      ctx.fillStyle = c.cargoColor;
      ctx.fillRect(sx - 3.5 * z, sy - 7.5 * z, 7 * z, 3 * z);
    }
  }

  drawCitizens(ctx) {
    const z = this.zoom;
    for (const c of this.sim.citizens) {
      const tx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.x)));
      const ty = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(c.y)));
      const tile = this.sim.tiles[ty]?.[tx];
      if (!tile) continue;
      const { sx, sy } = this.tileToScreen(c.x - 0.5, c.y - 0.5, tile.elev);
      const bob = Math.abs(Math.sin(c.phase)) * 1.8 * z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1 * z, 3 * z, 1.5 * z, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.shirt;
      ctx.fillRect(sx - 2 * z, sy - 6 * z - bob, 4 * z, 5.5 * z);
      ctx.fillStyle = '#f3d0b5';
      ctx.beginPath();
      ctx.arc(sx, sy - 8 * z - bob, 2.2 * z, 0, Math.PI * 2);
      ctx.fill();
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

    const previewSprite = this.sprites.get(this.activeTool);
    if (previewSprite) {
      this.drawSpriteWithShadow(ctx, previewSprite, sx, sy, z, {
        alpha: check.ok ? 0.66 : 0.36
      });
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
      ctx.fillStyle = 'rgba(12, 24, 46, 0.28)';
      ctx.fillRect(0, 0, w, h);
    } else if (blend.from === 'porDoSol' || blend.to === 'porDoSol') {
      const warmAlpha = blend.to === 'porDoSol' ? blend.mix * 0.14 : (1 - blend.mix) * 0.14;
      ctx.fillStyle = `rgba(242, 146, 82, ${warmAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (blend.from === 'amanhecer' && blend.mix < 0.65) {
      const roseAlpha = (1 - blend.mix / 0.65) * 0.1;
      ctx.fillStyle = `rgba(255, 198, 186, ${roseAlpha.toFixed(3)})`;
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
