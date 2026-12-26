// Grid Zero 2.0 — Construção das 14 pistas (horárias e anti-horárias), projeção contínua, texturas em cache & SVG preview

import { clamp, lerp } from './audio.js';
import { assets, makeScaledPattern } from './assets.js';

export function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
  ];
}

export function buildTrack(def) {
  const raw = [];
  const scale = 2.15;
  const ySign = def.ccw ? -1 : 1; // CCW espelha o circuito para -Y, mantendo reta principal e pit lane livres em +Y
  const scaled = def.shape.map((p) => [p[0] * scale, p[1] * scale * ySign]);
  const n = scaled.length;

  for (let i = 0; i < n; i++) {
    const p0 = scaled[(i - 1 + n) % n];
    const p1 = scaled[i];
    const p2 = scaled[(i + 1) % n];
    const p3 = scaled[(i + 2) % n];
    const steps = i === 0 ? 44 : 28;
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      if (i === 0) {
        raw.push([lerp(p1[0], p2[0], t), 0]);
      } else {
        raw.push(catmullRom(p0, p1, p2, p3, t));
      }
    }
  }

  // Uniform resampling (~32px)
  const pts = [];
  let totalLen = 0;
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    totalLen += Math.hypot(b[0] - a[0], b[1] - a[1]);
    cum.push(totalLen);
  }
  const count = Math.floor(totalLen / 32);
  let seg = 0;
  for (let i = 0; i < count; i++) {
    const targetS = (i / count) * totalLen;
    while (seg < raw.length - 1 && cum[seg + 1] < targetS) seg++;
    const a = raw[seg];
    const b = raw[(seg + 1) % raw.length];
    const segLen = Math.max(0.001, cum[seg + 1] - cum[seg]);
    const f = (targetS - cum[seg]) / segLen;
    pts.push({ x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f), s: targetS, tx: 1, ty: 0, nx: 0, ny: 1, curv: 0, signedCurv: 0 });
  }

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const cur = pts[i];
    const next = pts[(i + 1) % pts.length];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const d = Math.hypot(dx, dy) || 1;
    cur.tx = dx / d; cur.ty = dy / d;
    cur.nx = -cur.ty; cur.ny = cur.tx;
    const a1 = Math.atan2(cur.y - prev.y, cur.x - prev.x);
    const a2 = Math.atan2(next.y - cur.y, next.x - cur.x);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    cur.signedCurv = da * 6.5;
    cur.curv = Math.abs(cur.signedCurv);
    if (cur.x < minX) minX = cur.x; if (cur.x > maxX) maxX = cur.x;
    if (cur.y < minY) minY = cur.y; if (cur.y > maxY) maxY = cur.y;
  }

  const width = def.width || 150;
  const startIdx = 28;
  const shifted = [...pts.slice(startIdx), ...pts.slice(0, startIdx)];
  let sAcc = 0;
  for (let i = 0; i < shifted.length; i++) {
    if (i > 0) sAcc += Math.hypot(shifted[i].x - shifted[i - 1].x, shifted[i].y - shifted[i - 1].y);
    shifted[i].s = sAcc;
  }

  // Smooth parallel pit lane always on +Y of the straightaway (free in both CW and CCW!)
  const pitY = width * 0.5 + 88;
  const shoulderY = width * 0.5 - 4;
  const pitStartX = shifted[0].x - 780;
  const pitEndX = shifted[0].x + 760;
  const pitPts = [];
  const pitSteps = 56;
  const smooth = (u) => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
  for (let i = 0; i <= pitSteps; i++) {
    const t = i / pitSteps;
    const x = lerp(pitStartX, pitEndX, t);
    let y = pitY;
    if (t < 0.22) y = lerp(shoulderY, pitY, smooth(t / 0.22));
    else if (t > 0.78) y = lerp(pitY, shoulderY, smooth((t - 0.78) / 0.22));
    pitPts.push({ x, y, tx: 1, ty: 0 });
  }
  const pitBox = {
    xStart: pitStartX,
    xEnd: pitEndX,
    straightStartX: lerp(pitStartX, pitEndX, 0.22),
    straightEndX: lerp(pitStartX, pitEndX, 0.78),
    pitY,
    pitWallY: width * 0.5 + 22,
    garageY: pitY + 34,
    laneWidth: 52
  };

  // Gravel traps on outer side of sharp corners (classic circuits)
  const gravelZones = [];
  if (def.escapeType === 'gravel') {
    for (let i = 30; i < shifted.length - 30; i += 2) {
      const p = shifted[i];
      if (p.curv > 0.26) {
        const outSide = -Math.sign(p.signedCurv || 1);
        gravelZones.push({
          x: p.x + p.nx * outSide * (width * 0.72),
          y: p.y + p.ny * outSide * (width * 0.72),
          r: width * 0.42
        });
      }
    }
  }

  // Braking distance boards (100m / 50m) entering heavy corners
  const brakingBoards = [];
  for (let i = 40; i < shifted.length - 40; i++) {
    const p = shifted[i];
    const prev = shifted[i - 1];
    if (p.curv >= 0.28 && prev.curv < 0.28) {
      const outSide = -Math.sign(p.signedCurv || 1);
      [6, 3].forEach((back, bi) => {
        const bp = shifted[(i - back + shifted.length) % shifted.length];
        brakingBoards.push({
          x: bp.x + bp.nx * outSide * (width * 0.64),
          y: bp.y + bp.ny * outSide * (width * 0.64),
          angle: Math.atan2(bp.ty, bp.tx),
          label: bi === 0 ? '100' : '50'
        });
      });
      i += 14;
    }
  }

  // Scenery props around track
  const props = [];
  for (let gx = shifted[0].x - 520; gx <= shifted[0].x + 420; gx += 290) {
    props.push({ type: 'stand', x: gx, y: -width * 1.18, angle: 0 });
  }
  for (let i = 0; i < shifted.length; i += 6) {
    const pt = shifted[i];
    for (const side of [-1, 1]) {
      const dist = width * 1.28 + (i * 37 % 140);
      const px = pt.x + pt.nx * side * dist;
      const py = pt.y + pt.ny * side * dist;
      if (py > -width * 1.6 && py < pitY + 130 && px > pitStartX - 200 && px < pitEndX + 200) continue;
      let tooClose = false;
      for (let k = 0; k < shifted.length; k += 4) {
        if (Math.hypot(px - shifted[k].x, py - shifted[k].y) < width * 0.88) { tooClose = true; break; }
      }
      if (tooClose) continue;
      let kind = 'tree';
      if (def.biome === 'desert') kind = (i % 12 === 0) ? 'cactus' : 'rock';
      else if (def.biome === 'water') kind = (i % 18 === 0) ? 'yacht' : 'palm';
      else if (def.biome === 'street') kind = 'building';
      else if (def.biome === 'flowers') kind = (i % 12 === 0) ? 'flowers' : 'tree';
      else if (def.biome === 'snow') kind = (i % 12 === 0) ? 'pine' : 'snowrock';
      else kind = (i % 18 === 0) ? 'palm' : 'tree';
      props.push({ type: kind, x: px, y: py, size: 18 + (i * 13 % 18), night: Boolean(def.night) });
    }
  }

  // Unique landmark placement in infield center
  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const landmark = def.landmark ? { type: def.landmark, x: centerX, y: centerY } : null;

  // Tunnel segment (Baía dos Ventos)
  let tunnel = null;
  if (def.tunnel) {
    const startIdxT = Math.floor(shifted.length * def.tunnel.startFrac);
    const endIdxT = Math.floor(shifted.length * def.tunnel.endFrac);
    tunnel = {
      startIdx: startIdxT,
      endIdx: endIdxT,
      startS: shifted[startIdxT].s,
      endS: shifted[endIdxT].s
    };
  }

  const drs2StartS = def.drs2 ? totalLen * 0.44 : null;
  const drs2EndS = def.drs2 ? totalLen * 0.44 + 740 : null;

  return {
    def,
    pts: shifted,
    length: totalLen,
    width,
    bounds: { minX, maxX, minY, maxY },
    drsStartS: 0,
    drsEndS: 860,
    drs2StartS,
    drs2EndS,
    pitEntryS: totalLen - 840,
    pitExitS: 760,
    pitPts,
    pitBox,
    props,
    gravelZones,
    brakingBoards,
    landmark,
    tunnel,
    isStreet: Boolean(def.street),
    isWater: def.biome === 'water',
    isNight: Boolean(def.night) || def.timeOfDay === 'night',
    timeOfDay: def.timeOfDay || (def.night ? 'night' : 'morning'),
    ambientTemp: def.ambientTemp || 24,
    gripMult: def.grip || 1.0
  };
}

export function projectToTrack(track, x, y, hintIdx = 0) {
  const pts = track.pts;
  const n = pts.length;
  let bestIdx = ((hintIdx % n) + n) % n;
  let bestD2 = Infinity;
  for (let off = -18; off <= 18; off++) {
    const idx = (bestIdx + off + n) % n;
    const dx = x - pts[idx].x;
    const dy = y - pts[idx].y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) { bestD2 = d2; bestIdx = idx; }
  }
  if (bestD2 > 260 * 260) {
    for (let i = 0; i < n; i++) {
      const dx = x - pts[i].x;
      const dy = y - pts[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
  }
  const pt = pts[bestIdx];
  const lateral = (x - pt.x) * pt.nx + (y - pt.y) * pt.ny;
  const along = (x - pt.x) * pt.tx + (y - pt.y) * pt.ty;
  const len = track.length || 1;
  const s = ((pt.s + along) % len + len) % len;
  return { idx: bestIdx, pt, lateral, s, dist: Math.sqrt(bestD2) };
}

export function sampleTrackAtS(track, s) {
  const pts = track.pts;
  const len = track.length;
  const wrapS = ((s % len) + len) % len;
  const fIdx = (wrapS / len) * pts.length;
  const i0 = Math.floor(fIdx) % pts.length;
  const i1 = (i0 + 1) % pts.length;
  const f = fIdx - Math.floor(fIdx);
  const a = pts[i0];
  const b = pts[i1];
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const tx = Math.cos(angle);
  const ty = Math.sin(angle);
  const nx = -ty;
  const ny = tx;
  return {
    x: lerp(a.x, b.x, f),
    y: lerp(a.y, b.y, f),
    angle,
    tx,
    ty,
    nx,
    ny,
    idx: i0
  };
}

export function renderTrackPreviewSvg(def) {
  const tr = buildTrack(def);
  const pts = tr.pts;
  const b = tr.bounds;
  const pad = 180;
  const vw = Math.max(100, (b.maxX - b.minX) + pad * 2);
  const vh = Math.max(100, (b.maxY - b.minY) + pad * 2);
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ') + ' Z';
  const curbA = (def.curbColors && def.curbColors[0]) || '#ef4444';
  const s0 = pts[0];
  const drsPts = pts.filter((p) => p.s >= tr.drsStartS && p.s <= tr.drsEndS);
  const drsD = drsPts.length > 1 ? drsPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ') : '';
  const drs2Pts = tr.drs2StartS ? pts.filter((p) => p.s >= tr.drs2StartS && p.s <= tr.drs2EndS) : [];
  const drs2D = drs2Pts.length > 1 ? drs2Pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ') : '';
  return `
    <svg viewBox="${(b.minX - pad).toFixed(0)} ${(b.minY - pad).toFixed(0)} ${vw.toFixed(0)} ${vh.toFixed(0)}" class="w-full h-36 sm:h-40 rounded-xl bg-slate-950/90 border border-slate-800 p-2" xmlns="http://www.w3.org/2000/svg">
      <path d="${pathD}" fill="none" stroke="${curbA}" stroke-opacity="0.45" stroke-width="112" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${pathD}" fill="none" stroke="#334155" stroke-width="78" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${pathD}" fill="none" stroke="#e2e8f0" stroke-opacity="0.22" stroke-width="12" stroke-linejoin="round"/>
      ${drsD ? `<path d="${drsD}" fill="none" stroke="#34d399" stroke-width="86" stroke-linecap="round" stroke-opacity="0.72"/>` : ''}
      ${drs2D ? `<path d="${drs2D}" fill="none" stroke="#34d399" stroke-width="86" stroke-linecap="round" stroke-opacity="0.72"/>` : ''}
      <line x1="${s0.x}" y1="${s0.y - 65}" x2="${s0.x}" y2="${s0.y + 65}" stroke="#ffffff" stroke-width="26"/>
      <circle cx="${s0.x}" cy="${s0.y}" r="36" fill="#38bdf8" stroke="#0f172a" stroke-width="14"/>
    </svg>
  `;
}

// Offscreen procedural texture cache (asphalt grain + biome ground)
const _texCache = new Map();

export function getTrackTextures(ctx, track) {
  const key = `${track.def.id}_v${assets.version}`;
  if (_texCache.has(key)) return _texCache.get(key);

  const make = (w, h, fn) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    return ctx.createPattern(c, 'repeat');
  };

  // Prefer loaded WebP asphalt texture
  const asphaltImg = track.isStreet ? assets.texAsphaltStreet : assets.texAsphaltCircuit;
  let asphalt = makeScaledPattern(ctx, asphaltImg, 0.45);
  if (!asphalt) {
    asphalt = make(96, 96, (pCtx, w, h) => {
      pCtx.fillStyle = track.isNight ? '#1c2230' : track.isStreet ? '#262d3a' : '#2b3240';
      pCtx.fillRect(0, 0, w, h);
      for (let i = 0; i < 360; i++) {
        const x = (i * 37) % w;
        const y = (i * 53) % h;
        pCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
        pCtx.fillRect(x, y, 2, 2);
      }
    });
  }

  // Prefer loaded WebP biome ground texture
  let groundImg = assets.texGrass;
  if (track.def.biome === 'desert') groundImg = assets.texDesert;
  else if (track.def.biome === 'snow') groundImg = assets.texSnow;
  else if (track.def.biome === 'water') groundImg = assets.texWater;
  else if (track.def.biome === 'street') groundImg = assets.texAsphaltStreet;

  let ground = makeScaledPattern(ctx, groundImg, 0.58);
  if (!ground) {
    const [c1, c2] = track.def.theme || ['#163522', '#1e462d'];
    ground = make(128, 128, (pCtx, w, h) => {
      pCtx.fillStyle = c1;
      pCtx.fillRect(0, 0, w, h);
      pCtx.fillStyle = c2;
      if (track.def.biome === 'grass' || track.def.biome === 'flowers') {
        pCtx.fillRect(0, 0, w / 2, h);
      } else if (track.def.biome === 'desert') {
        pCtx.beginPath(); pCtx.ellipse(32, 32, 38, 12, 0.2, 0, Math.PI * 2); pCtx.fill();
        pCtx.beginPath(); pCtx.ellipse(96, 96, 42, 14, -0.15, 0, Math.PI * 2); pCtx.fill();
      } else if (track.def.biome === 'street') {
        pCtx.fillRect(6, 6, 52, 52); pCtx.fillRect(70, 70, 52, 52);
      } else if (track.def.biome === 'snow') {
        pCtx.beginPath(); pCtx.arc(28, 42, 24, 0, Math.PI * 2); pCtx.fill();
        pCtx.beginPath(); pCtx.arc(98, 92, 28, 0, Math.PI * 2); pCtx.fill();
      } else {
        pCtx.fillRect(0, 0, w, h / 2);
      }
    });
  }

  const gravel = makeScaledPattern(ctx, assets.texGravel, 0.36) || '#c2a679';

  const bundle = { asphalt, ground, gravel, version: assets.version };
  _texCache.set(key, bundle);
  return bundle;
}
