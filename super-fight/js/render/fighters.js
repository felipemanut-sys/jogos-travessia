import { W, GROUND_Y, clamp } from '../constants.js';
import { game } from '../state.js';
import { HERO_SPECS } from '../data/roster.js';

const BODY_PROFILES = {
  batman:      { shoulder: 33, waist: 23, torsoH: 72, legW: 19, armW: 16, headR: 23 },
  superman:    { shoulder: 36, waist: 24, torsoH: 74, legW: 21, armW: 18, headR: 23 },
  wonderwoman: { shoulder: 27, waist: 19, torsoH: 68, legW: 17, armW: 14, headR: 22 },
  spiderman:   { shoulder: 26, waist: 18, torsoH: 66, legW: 16, armW: 14, headR: 22 },
  wolverine:   { shoulder: 34, waist: 25, torsoH: 64, legW: 20, armW: 18, headR: 23 },
  ironman:     { shoulder: 33, waist: 22, torsoH: 72, legW: 20, armW: 17, headR: 23 },
  flash:       { shoulder: 28, waist: 19, torsoH: 68, legW: 17, armW: 15, headR: 22 },
  greenlantern:{ shoulder: 34, waist: 23, torsoH: 72, legW: 19, armW: 17, headR: 23 },
  thor:        { shoulder: 39, waist: 25, torsoH: 74, legW: 21, armW: 19, headR: 23 },
  hulk:        { shoulder: 50, waist: 30, torsoH: 78, legW: 27, armW: 25, headR: 24 },
  thanos:      { shoulder: 42, waist: 29, torsoH: 78, legW: 24, armW: 22, headR: 25 },
  darkseid:    { shoulder: 42, waist: 30, torsoH: 78, legW: 24, armW: 22, headR: 24 }
};

function drawCape(ctx, color, shoulderY, sway, wave, lengthScale = 1) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, shoulderY);
  ctx.bezierCurveTo(
    -58 - sway * 0.5, shoulderY + 34,
    -76 - sway - wave * 0.6, -54 * lengthScale,
    -72 - sway - wave, -12
  );
  ctx.lineTo(-42 - wave * 0.4, -22);
  ctx.lineTo(-22 - wave * 0.25, -10);
  ctx.lineTo(-6, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sombra chapada em nanquim na dobra da capa
  ctx.fillStyle = 'rgba(11,12,18,0.28)';
  ctx.beginPath();
  ctx.moveTo(-18, shoulderY);
  ctx.lineTo(-56 - sway * 0.5, -16);
  ctx.lineTo(-34 - sway * 0.3, -20);
  ctx.closePath();
  ctx.fill();
}

function drawLimb(ctx, x1, y1, x2, y2, w, color, bootOrGlove = null) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = w + 7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (bootOrGlove) {
    ctx.strokeStyle = '#0b0c12';
    ctx.fillStyle = bootOrGlove;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x2, y2, w * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarburst(ctx, x, y, outerR, innerR, points, fill, stroke = '#0b0c12') {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.68;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

export function drawPortrait(pctx, heroId, x, y, size) {
  const s = HERO_SPECS[heroId] || HERO_SPECS.batman;
  pctx.save();
  pctx.translate(x, y);

  // Fundo HQ radial com retícula
  const bg = pctx.createRadialGradient(size * 0.5, size * 0.35, 2, size * 0.5, size * 0.5, size * 0.72);
  if (s.universe === 'DC') {
    bg.addColorStop(0, '#3b82f6');
    bg.addColorStop(1, '#172554');
  } else {
    bg.addColorStop(0, '#ef4444');
    bg.addColorStop(1, '#7f1d1d');
  }
  pctx.fillStyle = bg;
  pctx.fillRect(0, 0, size, size);

  pctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let dx = 6; dx < size; dx += 10) {
    for (let dy = 6; dy < size; dy += 10) {
      pctx.beginPath();
      pctx.arc(dx, dy, 1.3, 0, Math.PI * 2);
      pctx.fill();
    }
  }

  // Ombros no retrato
  const cx = size * 0.5;
  const cy = size * 0.52;
  const r = size * 0.31;
  pctx.fillStyle = s.c1;
  pctx.strokeStyle = '#0b0c12';
  pctx.lineWidth = 2.5;
  pctx.beginPath();
  pctx.moveTo(size * 0.08, size);
  pctx.lineTo(size * 0.22, size * 0.76);
  pctx.lineTo(size * 0.78, size * 0.76);
  pctx.lineTo(size * 0.92, size);
  pctx.closePath();
  pctx.fill();
  pctx.stroke();

  // Cabeça estilizada HQ
  pctx.fillStyle = ['batman', 'spiderman', 'ironman', 'flash'].includes(s.id) ? s.c1 : s.skin;
  pctx.beginPath();
  pctx.arc(cx, cy, r, 0, Math.PI * 2);
  pctx.fill();
  pctx.stroke();

  // Sombra lateral em nanquim no rosto
  pctx.fillStyle = 'rgba(11,12,18,0.22)';
  pctx.beginPath();
  pctx.arc(cx, cy, r, Math.PI * 0.55, Math.PI * 1.45);
  pctx.fill();

  if (s.id === 'batman') {
    pctx.fillStyle = s.c1;
    pctx.beginPath();
    pctx.moveTo(cx - r * 0.85, cy - r * 0.35);
    pctx.lineTo(cx - r * 0.65, cy - r * 1.32);
    pctx.lineTo(cx - r * 0.14, cy - r * 0.72);
    pctx.closePath();
    pctx.fill();
    pctx.stroke();
    pctx.beginPath();
    pctx.moveTo(cx + r * 0.85, cy - r * 0.35);
    pctx.lineTo(cx + r * 0.65, cy - r * 1.32);
    pctx.lineTo(cx + r * 0.14, cy - r * 0.72);
    pctx.closePath();
    pctx.fill();
    pctx.stroke();
    pctx.fillStyle = s.skin;
    pctx.fillRect(cx - r * 0.52, cy + r * 0.14, r * 1.04, r * 0.55);
  } else if (s.id === 'wolverine') {
    pctx.fillStyle = '#0b0c12';
    pctx.beginPath();
    pctx.moveTo(cx - r * 0.95, cy + r * 0.05);
    pctx.lineTo(cx - r * 1.28, cy - r * 1.15);
    pctx.lineTo(cx - r * 0.24, cy - r * 0.38);
    pctx.closePath();
    pctx.fill();
    pctx.beginPath();
    pctx.moveTo(cx + r * 0.95, cy + r * 0.05);
    pctx.lineTo(cx + r * 1.28, cy - r * 1.15);
    pctx.lineTo(cx + r * 0.24, cy - r * 0.38);
    pctx.closePath();
    pctx.fill();
    pctx.fillStyle = s.skin;
    pctx.fillRect(cx - r * 0.45, cy + r * 0.15, r * 0.9, r * 0.5);
  } else if (s.id === 'wonderwoman') {
    pctx.fillStyle = '#0b0c12';
    pctx.beginPath();
    pctx.arc(cx, cy - r * 0.25, r * 1.05, Math.PI * 0.92, Math.PI * 2.08);
    pctx.fill();
    pctx.fillStyle = '#facc15';
    pctx.fillRect(cx - r * 0.98, cy - r * 0.65, r * 1.96, r * 0.34);
    pctx.strokeRect(cx - r * 0.98, cy - r * 0.65, r * 1.96, r * 0.34);
    pctx.fillStyle = '#ef4444';
    pctx.beginPath();
    pctx.moveTo(cx, cy - r * 0.72);
    pctx.lineTo(cx - 4, cy - r * 0.38);
    pctx.lineTo(cx + 4, cy - r * 0.38);
    pctx.closePath();
    pctx.fill();
  } else if (s.id === 'superman') {
    pctx.fillStyle = '#0b0c12';
    pctx.beginPath();
    pctx.arc(cx, cy - r * 0.38, r * 0.96, Math.PI, 0);
    pctx.fill();
    pctx.beginPath();
    pctx.arc(cx - r * 0.15, cy - r * 0.38, r * 0.16, 0, Math.PI * 1.3);
    pctx.stroke();
  } else if (s.id === 'ironman') {
    pctx.fillStyle = '#facc15';
    pctx.fillRect(cx - r * 0.66, cy - r * 0.58, r * 1.32, r * 1.18);
    pctx.strokeRect(cx - r * 0.66, cy - r * 0.58, r * 1.32, r * 1.18);
  } else if (s.id === 'spiderman') {
    pctx.strokeStyle = 'rgba(11,12,18,0.55)';
    pctx.lineWidth = 1.4;
    pctx.beginPath();
    pctx.moveTo(cx, cy - r);
    pctx.lineTo(cx, cy + r);
    pctx.moveTo(cx - r, cy);
    pctx.lineTo(cx + r, cy);
    pctx.stroke();
  } else if (s.id === 'flash') {
    pctx.fillStyle = '#dc2626';
    pctx.beginPath();
    pctx.arc(cx, cy, r, Math.PI * 0.95, Math.PI * 2.05);
    pctx.fill();
    pctx.stroke();
    pctx.fillStyle = '#facc15';
    pctx.beginPath();
    pctx.moveTo(cx - r, cy - r * 0.1);
    pctx.lineTo(cx - r * 1.55, cy - r * 0.35);
    pctx.lineTo(cx - r, cy - r * 0.45);
    pctx.closePath();
    pctx.fill();
    pctx.stroke();
    pctx.beginPath();
    pctx.moveTo(cx + r, cy - r * 0.1);
    pctx.lineTo(cx + r * 1.55, cy - r * 0.35);
    pctx.lineTo(cx + r, cy - r * 0.45);
    pctx.closePath();
    pctx.fill();
    pctx.stroke();
  } else if (s.id === 'greenlantern') {
    pctx.fillStyle = '#0b0c12';
    pctx.beginPath();
    pctx.arc(cx, cy - r * 0.38, r * 0.96, Math.PI, 0);
    pctx.fill();
    pctx.fillStyle = '#16a34a';
    pctx.fillRect(cx - r * 0.85, cy - r * 0.35, r * 1.7, r * 0.5);
    pctx.strokeRect(cx - r * 0.85, cy - r * 0.35, r * 1.7, r * 0.5);
  } else if (s.id === 'thor') {
    pctx.fillStyle = '#facc15';
    pctx.beginPath();
    pctx.arc(cx, cy - r * 0.2, r * 1.05, Math.PI * 0.9, Math.PI * 2.1);
    pctx.lineTo(cx + r * 0.9, cy + r * 1.1);
    pctx.lineTo(cx - r * 0.9, cy + r * 1.1);
    pctx.closePath();
    pctx.fill();
    pctx.fillStyle = s.skin;
    pctx.beginPath();
    pctx.arc(cx, cy + r * 0.05, r * 0.75, 0, Math.PI * 2);
    pctx.fill();
    pctx.fillStyle = '#e2e8f0';
    pctx.fillRect(cx - r * 1.25, cy - r * 1.0, r * 0.38, r * 0.7);
    pctx.fillRect(cx + r * 0.87, cy - r * 1.0, r * 0.38, r * 0.7);
  } else if (s.id === 'hulk') {
    pctx.fillStyle = '#14532d';
    pctx.beginPath();
    pctx.arc(cx, cy - r * 0.2, r * 1.0, Math.PI, 0);
    pctx.fill();
    pctx.lineWidth = 3.5;
    pctx.beginPath();
    pctx.moveTo(cx - r * 0.7, cy - r * 0.3);
    pctx.lineTo(cx + r * 0.7, cy - r * 0.2);
    pctx.stroke();
  } else if (s.id === 'thanos') {
    pctx.fillStyle = '#eab308';
    pctx.fillRect(cx - r * 0.95, cy - r * 0.85, r * 1.9, r * 0.45);
    pctx.strokeRect(cx - r * 0.95, cy - r * 0.85, r * 1.9, r * 0.45);
  } else if (s.id === 'darkseid') {
    pctx.strokeStyle = '#0b0c12';
    pctx.lineWidth = 2;
    pctx.beginPath();
    pctx.moveTo(cx - r * 0.6, cy + r * 0.35);
    pctx.lineTo(cx + r * 0.6, cy + r * 0.35);
    pctx.stroke();
  }

  // Olhos expressivos HQ
  pctx.fillStyle = s.id === 'darkseid' ? '#ef4444' : s.id === 'ironman' ? '#38bdf8' : s.id === 'thanos' ? '#fde047' : '#fff';
  pctx.strokeStyle = '#0b0c12';
  pctx.lineWidth = 1.6;
  pctx.fillRect(cx - r * 0.56, cy - r * 0.2, r * 0.42, r * 0.22);
  pctx.strokeRect(cx - r * 0.56, cy - r * 0.2, r * 0.42, r * 0.22);
  pctx.fillRect(cx + r * 0.14, cy - r * 0.2, r * 0.42, r * 0.22);
  pctx.strokeRect(cx + r * 0.14, cy - r * 0.2, r * 0.42, r * 0.22);

  pctx.restore();
}

export function drawFighter(ctx, f) {
  const s = f.spec;
  const bp = BODY_PROFILES[s.id] || BODY_PROFILES.batman;
  const scale = s.isBoss ? 1.15 : s.id === 'hulk' ? 1.14 : 1.0;
  const crouchOff = f.state === 'crouch' ? 40 : 0;
  const idleBob = f.state === 'idle' ? Math.sin(f.animT * 6.5) * 3 : 0;
  const walkCycle = f.state === 'walk' ? Math.sin(f.animT * 13) : 0;
  const bob = f.state === 'walk' ? Math.abs(walkCycle) * 5 : idleBob;
  const floatY =
    f.state === 'win' && (s.id === 'superman' || s.id === 'ironman' || s.isBoss)
      ? -24 - Math.sin(f.animT * 5) * 8
      : 0;

  // Determinar fase do golpe (startup / active / recovery)
  let atkPhase = 'none';
  let atkProg = 0;
  let kicking = false;
  let punching = false;
  if (f.state === 'attack' && f.attack) {
    const a = f.attack;
    kicking = a.name === 'kick' || a.name === 'sweep' || a.name === 'airKick';
    punching = !kicking;
    if (a.elapsed < a.active0) {
      atkPhase = 'startup';
      atkProg = a.active0 > 0 ? a.elapsed / a.active0 : 1;
    } else if (a.elapsed <= a.active1) {
      atkPhase = 'active';
      atkProg = a.active1 > a.active0 ? (a.elapsed - a.active0) / (a.active1 - a.active0) : 1;
    } else {
      atkPhase = 'recovery';
      atkProg = a.dur > a.active1 ? (a.elapsed - a.active1) / (a.dur - a.active1) : 1;
    }
  }

  // Sombra no chão
  const airH = clamp((GROUND_Y - f.y) / 280, 0, 1);
  ctx.fillStyle = `rgba(0,0,0,${0.44 * (1 - airH * 0.65)})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 4, (bp.shoulder + 22) * scale * (1 - airH * 0.45), 12 * (1 - airH * 0.4), 0, 0, Math.PI * 2);
  ctx.fill();

  // Entrada dinâmica no Round 1 (apenas visual)
  let entryX = 0;
  let entryY = 0;
  if (game.round === 1 && game.phase === 'intro' && f.animT < 0.7) {
    const e = 1 - Math.pow(1 - f.animT / 0.7, 3);
    entryX = (1 - e) * (f.slot === 0 ? -520 : 520);
    entryY = -(1 - e) * 90;
  }

  ctx.save();
  ctx.translate(f.x + entryX, f.y + floatY + entryY);
  ctx.scale(f.facing * scale, scale);

  // Inclinação corporal por estado / fase de golpe
  if (f.state === 'knockdown') {
    ctx.translate(0, -24);
    ctx.rotate(-1.38);
  } else if (f.state === 'hitstun') {
    ctx.rotate(-0.2);
  } else if (f.state === 'dizzy') {
    ctx.rotate(Math.sin(f.animT * 5) * 0.12);
  } else if (atkPhase === 'startup') {
    ctx.rotate(-0.12 * atkProg);
  } else if (atkPhase === 'active') {
    ctx.rotate(kicking ? -0.1 : 0.14);
  } else if (atkPhase === 'recovery') {
    ctx.rotate(0.1 * (1 - atkProg));
  }

  // Aura de Chefão ou Lentidão (Gelo / Teia)
  if (s.isBoss) {
    const pulse = 0.2 + Math.sin(f.animT * 6) * 0.08;
    ctx.fillStyle = s.id === 'thanos' ? `rgba(192,132,252,${pulse})` : `rgba(239,68,68,${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -90, 68, 102, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (f.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(-44, -166 + crouchOff, 88, 162 - crouchOff);
    ctx.setLineDash([]);
  }

  const hipY = -72 + crouchOff * 0.65 + bob;
  const torsoTopY = hipY - bp.torsoH;
  const shoulderY = torsoTopY + 14;
  const headY = torsoTopY - 22;
  const bootColor = s.id === 'batman' || s.id === 'spiderman' ? s.c2 : s.id === 'ironman' ? s.c2 : s.id === 'superman' ? '#dc2626' : s.c2;

  // Capa ondulando (Batman / Superman)
  if (s.cape) {
    const sway = (Math.abs(f.vx) * 0.04) + (atkPhase === 'active' ? 18 : 0);
    const wave = Math.sin(f.animT * 8) * 10;
    drawCape(ctx, s.cape, shoulderY - 4, sway, wave, s.id === 'batman' ? 1.05 : 0.95);
  }

  // Pernas articuladas (trás e frente)
  const backLegSwing = f.state === 'walk' ? -walkCycle * 22 : f.state === 'jump' ? -14 : 0;
  const frontLegSwing = f.state === 'walk' ? walkCycle * 22 : f.state === 'jump' ? 16 : 0;

  // Perna de trás
  drawLimb(ctx, -12, hipY, -18 + backLegSwing * 0.4, hipY + 34 - crouchOff * 0.25, bp.legW * 0.92, s.c2);
  drawLimb(ctx, -18 + backLegSwing * 0.4, hipY + 34 - crouchOff * 0.25, -20 + backLegSwing * 0.8, -6, bp.legW * 0.82, bootColor, bootColor);

  // Braço de trás (em guarda)
  drawLimb(ctx, -bp.shoulder * 0.55, shoulderY, -bp.shoulder * 0.72, shoulderY + 30, bp.armW * 0.85, s.c1, s.id === 'ironman' ? s.c2 : s.c1);

  // Perna da frente (com chute articulado e rastro HQ)
  if (kicking) {
    const reach = atkPhase === 'startup' ? 30 : atkPhase === 'active' ? (f.attack.name === 'sweep' ? 92 : 84) : 48;
    const kickY = f.attack.name === 'sweep' ? -18 : f.attack.name === 'airKick' ? hipY + 6 : hipY - 12;
    if (atkPhase === 'active') {
      ctx.save();
      ctx.strokeStyle = s.accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(10, hipY, reach * 0.9, -0.5, 0.25);
      ctx.stroke();
      ctx.restore();
    }
    drawLimb(ctx, 10, hipY, 10 + reach * 0.5, (hipY + kickY) * 0.5, bp.legW, s.c2);
    drawLimb(ctx, 10 + reach * 0.5, (hipY + kickY) * 0.5, 10 + reach, kickY, bp.legW * 0.85, bootColor, bootColor);
  } else {
    drawLimb(ctx, 10, hipY, 14 + frontLegSwing * 0.45, hipY + 34 - crouchOff * 0.25, bp.legW, s.c2);
    drawLimb(ctx, 14 + frontLegSwing * 0.45, hipY + 34 - crouchOff * 0.25, 16 + frontLegSwing * 0.85, -6, bp.legW * 0.85, bootColor, bootColor);
  }

  // Tronco / Peitoral trapezoidal estilo HQ
  ctx.fillStyle = s.c1;
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-bp.shoulder, torsoTopY);
  ctx.lineTo(bp.shoulder, torsoTopY);
  ctx.lineTo(bp.waist, hipY + 6);
  ctx.lineTo(-bp.waist, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sombra chapada em nanquim no lado esquerdo do tronco
  ctx.fillStyle = 'rgba(11,12,18,0.22)';
  ctx.beginPath();
  ctx.moveTo(-bp.shoulder, torsoTopY);
  ctx.lineTo(-2, torsoTopY);
  ctx.lineTo(-6, hipY + 6);
  ctx.lineTo(-bp.waist, hipY + 6);
  ctx.closePath();
  ctx.fill();

  // Cinto / Faixa de utilidades
  ctx.fillStyle = s.id === 'batman' || s.id === 'wonderwoman' || s.id === 'superman' ? s.accent : s.c2;
  ctx.fillRect(-bp.waist, hipY - 8, bp.waist * 2, 12);
  ctx.strokeRect(-bp.waist, hipY - 8, bp.waist * 2, 12);

  // Emblema no peito por personagem
  ctx.fillStyle = s.accent;
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 2.5;
  if (s.id === 'batman') {
    ctx.beginPath();
    ctx.ellipse(4, torsoTopY + 26, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.ellipse(4, torsoTopY + 26, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.id === 'superman') {
    ctx.beginPath();
    ctx.moveTo(-8, torsoTopY + 18);
    ctx.lineTo(16, torsoTopY + 18);
    ctx.lineTo(20, torsoTopY + 26);
    ctx.lineTo(4, torsoTopY + 40);
    ctx.lineTo(-12, torsoTopY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'ironman') {
    ctx.beginPath();
    ctx.arc(5, torsoTopY + 26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(5, torsoTopY + 26, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.id === 'flash') {
    ctx.beginPath();
    ctx.arc(4, torsoTopY + 26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(8, torsoTopY + 16);
    ctx.lineTo(-2, torsoTopY + 28);
    ctx.lineTo(4, torsoTopY + 28);
    ctx.lineTo(0, torsoTopY + 37);
    ctx.lineTo(11, torsoTopY + 24);
    ctx.lineTo(5, torsoTopY + 24);
    ctx.closePath();
    ctx.fill();
  } else if (s.id === 'hulk') {
    ctx.strokeStyle = 'rgba(11,12,18,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, torsoTopY + 12);
    ctx.lineTo(4, torsoTopY + 44);
    ctx.moveTo(-16, torsoTopY + 30);
    ctx.lineTo(24, torsoTopY + 30);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(4, torsoTopY + 26, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cabeça
  ctx.fillStyle = ['batman', 'spiderman', 'ironman', 'flash'].includes(s.id) ? s.c1 : s.skin;
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(2, headY, bp.headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Detalhes da cabeça por personagem
  if (s.id === 'batman') {
    ctx.fillStyle = s.c1;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 12);
    ctx.lineTo(-10, headY - 38);
    ctx.lineTo(-2, headY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, headY - 12);
    ctx.lineTo(10, headY - 38);
    ctx.lineTo(2, headY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.skin;
    ctx.fillRect(-4, headY + 4, 20, 12);
  } else if (s.id === 'wolverine') {
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.moveTo(-12, headY - 6);
    ctx.lineTo(-22, headY - 32);
    ctx.lineTo(0, headY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, headY - 6);
    ctx.lineTo(24, headY - 32);
    ctx.lineTo(4, headY - 16);
    ctx.closePath();
    ctx.fill();
  } else if (s.id === 'wonderwoman') {
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.arc(-2, headY - 4, bp.headR + 1, Math.PI * 0.85, Math.PI * 1.9);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-bp.headR + 4, headY - 13, bp.headR * 1.8, 7);
    ctx.strokeRect(-bp.headR + 4, headY - 13, bp.headR * 1.8, 7);
  } else if (s.id === 'superman') {
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.arc(2, headY - 7, bp.headR - 2, Math.PI, 0);
    ctx.fill();
  } else if (s.id === 'ironman') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, headY - 12, 22, 24);
    ctx.strokeRect(-4, headY - 12, 22, 24);
  } else if (s.id === 'flash') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-18, headY - 4);
    ctx.lineTo(-38, headY - 12);
    ctx.lineTo(-18, headY - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, headY + 8);
    ctx.lineTo(-34, headY + 6);
    ctx.lineTo(-16, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.skin;
    ctx.fillRect(4, headY - 2, 16, 12);
  } else if (s.id === 'greenlantern') {
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.arc(2, headY - 8, bp.headR - 1, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-2, headY - 8, 24, 10);
    ctx.strokeRect(-2, headY - 8, 24, 10);
  } else if (s.id === 'thor') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(2, headY - 6, bp.headR + 1, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(-10, headY + 14);
    ctx.lineTo(-18, headY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-16, headY - 28, 8, 14);
    ctx.strokeRect(-16, headY - 28, 8, 14);
    ctx.fillRect(10, headY - 28, 8, 14);
    ctx.strokeRect(10, headY - 28, 8, 14);
  } else if (s.id === 'hulk') {
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(2, headY - 6, bp.headR, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, headY - 10);
    ctx.lineTo(22, headY - 14);
    ctx.stroke();
  } else if (s.id === 'thanos') {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-bp.headR + 4, headY - 18, bp.headR * 1.8, 9);
    ctx.strokeRect(-bp.headR + 4, headY - 18, bp.headR * 1.8, 9);
  }

  ctx.fillStyle = s.id === 'darkseid' ? '#ef4444' : s.id === 'ironman' ? '#38bdf8' : s.id === 'thanos' ? '#fde047' : '#fff';
  ctx.fillRect(8, headY - 6, 12, 6);

  // Braço da frente articulado (guarda / startup / active / recovery / vitória)
  const gloveColor = s.id === 'ironman' ? s.c2 : s.id === 'thanos' ? '#eab308' : s.id === 'wonderwoman' ? '#facc15' : s.id === 'thor' ? '#94a3b8' : s.id === 'greenlantern' ? '#f8fafc' : s.id === 'flash' ? '#facc15' : s.id === 'hulk' ? s.skin : s.c1;
  if (f.state === 'block') {
    drawLimb(ctx, bp.shoulder * 0.5, shoulderY, 20, shoulderY + 18, bp.armW, s.c1);
    drawLimb(ctx, 20, shoulderY + 18, 22, shoulderY - 12, bp.armW, gloveColor, gloveColor);
  } else if (punching) {
    let fistX = 28;
    let fistY = shoulderY + 10;
    if (atkPhase === 'startup') {
      fistX = -18 * atkProg;
      fistY = shoulderY + 6;
    } else if (atkPhase === 'active') {
      const ext = f.attack.name === 'superAtk' ? 92 : 76;
      fistX = ext;
      fistY = shoulderY + 6;
      // Arco/rastro de movimento em soco
      ctx.save();
      ctx.strokeStyle = s.accent;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(16, shoulderY + 6);
      ctx.lineTo(ext + 14, shoulderY + 6);
      ctx.stroke();
      ctx.restore();
    } else {
      fistX = 48 * (1 - atkProg * 0.55);
      fistY = shoulderY + 14;
    }

    drawLimb(ctx, bp.shoulder * 0.5, shoulderY, (bp.shoulder * 0.5 + fistX) * 0.5, shoulderY + 12, bp.armW, s.c1);
    drawLimb(ctx, (bp.shoulder * 0.5 + fistX) * 0.5, shoulderY + 12, fistX, fistY, bp.armW, gloveColor, gloveColor);

    // Garras do Wolverine com rastro de corte HQ
    if (s.id === 'wolverine') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.5;
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(fistX + 4, fistY - 6 + g * 6);
        ctx.lineTo(fistX + 38, fistY - 9 + g * 6);
        ctx.stroke();
      }
      if (atkPhase === 'active') {
        ctx.save();
        ctx.strokeStyle = '#e0f2fe';
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(fistX + 8, fistY, 34, -1.0, 0.9);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Feixe gigante de Super (Superman / Iron Man / Chefões)
    if (f.attack.beam && f.attack.elapsed >= f.attack.active0) {
      ctx.fillStyle = s.id === 'ironman' ? '#38bdf8' : s.id === 'thanos' ? '#c084fc' : s.id === 'greenlantern' ? '#22c55e' : s.id === 'thor' ? '#93c5fd' : '#ef4444';
      ctx.fillRect(fistX - 10, torsoTopY + 2, f.attack.reach, 48);
      ctx.fillStyle = '#fff';
      ctx.fillRect(fistX - 10, torsoTopY + 16, f.attack.reach, 20);
      if (s.id === 'thor') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        for (let k = 0; k < 4; k++) {
          const bx = fistX + 60 + k * 120;
          ctx.beginPath();
          ctx.moveTo(bx, torsoTopY - 140);
          ctx.lineTo(bx - 16, torsoTopY - 70);
          ctx.lineTo(bx + 10, torsoTopY - 50);
          ctx.lineTo(bx - 6, torsoTopY + 6);
          ctx.stroke();
        }
      }
    }

    // Itens por herói: Mjolnir (Thor) e construto/anel (Lanterna Verde)
    if (s.id === 'thor') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(fistX - 2, fistY - 4, 34, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(fistX + 26, fistY - 16, 26, 32);
      ctx.strokeRect(fistX + 26, fistY - 16, 26, 32);
    } else if (s.id === 'greenlantern' && atkPhase === 'active') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#14532d';
      ctx.fillRect(fistX + 6, fistY - 26, 70, 52);
      ctx.strokeRect(fistX + 6, fistY - 26, 70, 52);
      ctx.restore();
    } else if (s.id === 'flash' && atkPhase === 'active') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(-30 - k * 26, shoulderY + k * 14);
        ctx.lineTo(-6 - k * 26, shoulderY + 6 + k * 14);
        ctx.stroke();
      }
    }

    // Laço da Mulher-Maravilha com ondulação dourada
    if (f.attack.pull && atkPhase !== 'recovery') {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(fistX, fistY);
      ctx.quadraticCurveTo(fistX + 95, fistY - 26 * Math.sin(f.animT * 18), 245, fistY + 4);
      ctx.stroke();
      ctx.restore();
    }
  } else if (f.state === 'win') {
    drawLimb(ctx, bp.shoulder * 0.5, shoulderY, 22, shoulderY - 12, bp.armW, s.c1);
    drawLimb(ctx, 22, shoulderY - 12, 26, shoulderY - 48, bp.armW, gloveColor, gloveColor);
  } else {
    const guardBob = Math.sin(f.animT * 6.5) * 4;
    drawLimb(ctx, bp.shoulder * 0.45, shoulderY, 24, shoulderY + 22 + guardBob, bp.armW, s.c1);
    drawLimb(ctx, 24, shoulderY + 22 + guardBob, 36, shoulderY + 4 + guardBob, bp.armW, gloveColor, gloveColor);
    if (s.id === 'thor') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(34, shoulderY + 6 + guardBob, 8, 40);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(22, shoulderY - 12 + guardBob, 32, 18);
      ctx.strokeRect(22, shoulderY - 12 + guardBob, 32, 18);
    } else if (s.id === 'greenlantern') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(40, shoulderY + 6 + guardBob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();

  // Estrelinhas girando quando tonto (Dizzy)
  if (f.state === 'dizzy') {
    for (let i = 0; i < 3; i++) {
      const ang = f.animT * 6.5 + i * ((Math.PI * 2) / 3);
      ctx.fillStyle = '#ffd21f';
      ctx.strokeStyle = '#0b0c12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(ang) * 36, f.y - 188 + Math.sin(ang) * 10, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function drawProjectiles(ctx) {
  game.projectiles.forEach((p) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.col;
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 3;
    if (p.kind === 'beam' || p.kind === 'omega') {
      ctx.fillRect(-38, -9, 76, 18);
      ctx.strokeRect(-38, -9, 76, 18);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-26, -3, 52, 6);
    } else if (p.kind === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(-34, -4);
      ctx.lineTo(-6, -14);
      ctx.lineTo(-10, -2);
      ctx.lineTo(30, -6);
      ctx.lineTo(4, 14);
      ctx.lineTo(8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'lanternBlast') {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.6, p.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 0.9, p.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'mjolnir') {
      ctx.rotate(performance.now() * 0.02);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-4, -4, 36, 8);
      ctx.strokeRect(-4, -4, 36, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-26, -16, 30, 32);
      ctx.strokeRect(-26, -16, 30, 32);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(-20, -4, 18, 8);
    } else if (p.kind === 'shockwave') {
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#0b0c12';
      ctx.beginPath();
      ctx.arc(-10, 0, p.r, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-10, 0, p.r, -1.1, 1.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-24, 0, p.r * 0.7, -1.1, 1.1);
      ctx.stroke();
    } else if (p.kind === 'batarang' || p.kind === 'tiara') {
      ctx.rotate(performance.now() * 0.018);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.15, p.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-p.r * 0.25, -p.r * 0.25, p.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function drawEffects(ctx) {
  game.effects.forEach((e) => {
    const alpha = clamp(e.life / e.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (e.kind === 'spark') {
      const k = 1 - alpha;
      const sx = e.x + e.dx * e.dist * k;
      const sy = e.y + e.dy * e.dist * k;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + e.dx * e.len, sy + e.dy * e.len);
      ctx.stroke();
    } else if (e.kind === 'arc') {
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let px = e.x;
      let py = e.y;
      ctx.moveTo(px, py);
      for (let i = 1; i <= 5; i++) {
        const t = i / 5;
        px = e.x + Math.cos(e.ang) * e.len * t + Math.sin(e.seed * i * 7.3) * 9;
        py = e.y + Math.sin(e.ang) * e.len * t + Math.cos(e.seed * i * 5.1) * 9;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (e.kind === 'shield') {
      const k = 1 - alpha;
      ctx.translate(e.x, e.y);
      ctx.scale(e.facing, 1);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(10, -48);
      ctx.lineTo(24 + k * 16, -24);
      ctx.lineTo(24 + k * 16, 24);
      ctx.lineTo(10, 48);
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (e.kind === 'crack') {
      ctx.strokeStyle = '#0b0c12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      let cx = e.x;
      let cy = e.y + 4;
      ctx.moveTo(cx, cy);
      for (let i = 1; i <= 7; i++) {
        cx += (i % 2 ? 26 : -18) + Math.sin(e.seed + i) * 8;
        cy += 5 + Math.abs(Math.cos(e.seed * i)) * 6;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(e.x, e.y + 4);
      ctx.lineTo(e.x - 60, e.y + 14);
      ctx.lineTo(e.x - 110, e.y + 40);
      ctx.stroke();
    } else if (e.kind === 'dust') {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const popScale = alpha > 0.72 ? 1.25 : 0.96 + alpha * 0.2;
      ctx.translate(e.x, e.y - (1 - alpha) * 26);
      ctx.rotate(e.rot);
      ctx.scale(popScale, popScale);
      const burstFill = e.color === '#38bdf8' ? '#0ea5e9' : e.color === '#fb923c' ? '#b91c1c' : '#e52521';
      drawStarburst(ctx, 0, -10, 62, 34, 9, burstFill, '#0b0c12');
      ctx.font = '44px Bangers, Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#0b0c12';
      ctx.strokeText(e.text, 0, 4);
      ctx.fillStyle = e.color;
      ctx.fillText(e.text, 0, 4);
    }
    ctx.restore();
  });
}

export function drawSpeechBubble(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 17px "Chakra Petch", sans-serif';
  const w = Math.min(360, ctx.measureText(text).width + 30);
  const bx = clamp(x - w / 2, 24, W - w - 24);
  const by = clamp(y - 224, 130, 340);
  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, 46, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0b0c12';
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + w / 2, by + 29);
  ctx.restore();
}
