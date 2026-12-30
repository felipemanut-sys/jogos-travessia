import { W, GROUND_Y, clamp } from '../constants.js';
import { game } from '../state.js';
import { HERO_ORDER, BOSS_LIST } from '../data/roster.js';
import { getFighterSpec } from '../data/alt-costumes.js';
import { preloadSprites, drawPortraitImage, drawFighterSprite, GROUND_SETTLE_PX } from './sprites.js';
import {
  INK,
  getBodyProfile,
  getExpression,
  drawSegmentHQ,
  drawShoulderHQ,
  drawFistHQ,
  drawBootLegHQ,
  drawDynamicCapeHQ,
  drawTorsoHQ,
  drawEmblemHQ,
  drawHeadHQ
} from './fighter-hq.js';
import {
  drawShoulderArmor,
  drawTorsoDetails,
  drawBootDetails,
  drawForearmDetails,
  drawSpeedTrails
} from './fighter-details.js';

preloadSprites([...HERO_ORDER, ...BOSS_LIST]);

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

export function drawPortrait(pctx, heroId, x, y, size, alt = false) {
  const s = getFighterSpec(heroId, alt, false);
  pctx.save();
  pctx.translate(x, y);

  // Tenta desenhar o retrato ilustrado WebP (recorte cover + center top); fallback vetorial automático se ainda carregando ou falhar
  if (drawPortraitImage(pctx, s.id, 0, 0, size, alt)) {
    pctx.restore();
    return;
  }

  // Fundo HQ radial com retícula (fallback vetorial)
  const bg = pctx.createRadialGradient(size * 0.5, size * 0.35, 2, size * 0.5, size * 0.5, size * 0.72);
  if (s.universe === 'VANGUARDA' || s.universe === 'DC') {
    bg.addColorStop(0, '#3b82f6');
    bg.addColorStop(1, '#172554');
  } else if (s.universe === 'CAOS') {
    bg.addColorStop(0, '#9333ea');
    bg.addColorStop(1, '#3b0764');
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

function isIntroWalking() {
  return game.round === 1 && game.phase === 'intro' && (game.introWalkDur || 0) > 0 && (game.introElapsed || 0) < game.introWalkDur;
}

function resolveSpritePose(f) {
  if (isIntroWalking()) return 1;
  if (f.state === 'block' || f.state === 'crouch' || f.state === 'hitstun' || f.state === 'knockdown') return 5;
  if (f.state === 'jump') return 3;
  if (f.state === 'walk' || f.state === 'dash') return 1;
  if (f.state === 'attack' && f.attack) {
    const name = f.attack.name;
    if (name === 'airKick' || !f.isGrounded()) return 3;
    if (name === 'superAtk' || name.startsWith('spec')) return 4;
    return 2;
  }
  return 0; // idle, win, dizzy
}

function drawDizzyStars(ctx, f) {
  if (f.state !== 'dizzy') return;
  for (let i = 0; i < 3; i++) {
    const ang = f.animT * 6.5 + i * ((Math.PI * 2) / 3);
    ctx.fillStyle = '#ffd21f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(ang) * 36, f.y - 188 + Math.sin(ang) * 10, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawFighter(ctx, f) {
  const s = f.spec;
  const bp = getBodyProfile(s.id);
  const introWalking = isIntroWalking();
  let introZoom = 1;
  if (game.round === 1 && game.phase === 'intro' && game.introBubbles) {
    const zEnv = clamp((game.phaseTimer - 0.45) / 0.5, 0, 1);
    introZoom = 1 + 0.055 * zEnv;
  }
  const scale = (s.isBoss ? 1.15 : s.isHeavy ? 1.1 : (bp.scale || 1.0)) * introZoom;
  const crouchOff = f.state === 'crouch' ? 40 : 0;
  const idleBob = f.state === 'idle' && !introWalking ? Math.sin(f.animT * 6.5) * 3 : 0;
  const walkCycle = f.state === 'walk' || introWalking ? Math.sin(f.animT * 14) : 0;
  const bob = f.state === 'walk' || introWalking ? Math.abs(walkCycle) * 5 : idleBob;
  const floatY =
    f.state === 'win' && (['helios', 'forja', 'nebula', 'prisma', 'valkiria'].includes(s.id) || s.isBoss)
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

  // Entrada correndo/andando das laterais no Round 1
  let entryX = 0;
  let entryY = 0;
  if (introWalking) {
    const p = clamp((game.introElapsed || 0) / game.introWalkDur, 0, 1);
    const e = 1 - Math.pow(1 - p, 2.2);
    entryX = (1 - e) * (f.slot === 0 ? -420 : 420);
    entryY = -Math.abs(Math.sin(p * Math.PI * 5)) * 7;
  }

  // Sombra translúcida suave centralizada em GROUND_Y (encolhe e clareia no pulo)
  const airH = clamp((GROUND_Y - (f.y + entryY + floatY)) / 280, 0, 1);
  const shX = f.x + entryX;
  const shY = GROUND_Y;
  const shRx = (bp.shoulder + 34) * scale * (1 - airH * 0.44);
  const shRy = 14 * (1 - airH * 0.4);
  const shAlpha = 1 - airH * 0.64;
  ctx.save();
  ctx.fillStyle = `rgba(6, 8, 15, ${(0.24 * shAlpha).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(shX, shY, shRx * 1.16, shRy * 1.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(6, 8, 15, ${(0.42 * shAlpha).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(shX, shY, shRx * 0.84, shRy * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.hp > 0 && f.hp / f.maxHp <= 0.25) {
    const fPulse = 0.5 + 0.5 * Math.sin(f.animT * 10);
    const fRx = shRx * (1.18 + fPulse * 0.14);
    const fRy = shRy * (1.28 + fPulse * 0.16);
    ctx.fillStyle = `rgba(249, 115, 22, ${((0.16 + fPulse * 0.14) * shAlpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(shX, shY, fRx, fRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(253, 224, 71, ${((0.42 + fPulse * 0.34) * shAlpha).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(shX, shY, fRx * 0.92, fRy * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Pós-imagens (afterimages) leves em dashes, especiais e Modo Fúria
  if (f.afterimages && f.afterimages.length > 0 && game.phase !== 'intro') {
    for (let i = 0; i < f.afterimages.length; i++) {
      const a = f.afterimages[i];
      const alpha = clamp(a.life / (a.maxLife || 0.16), 0, 1) * (a.fury ? 0.34 : 0.26);
      if (alpha <= 0.02) continue;
      const aPose = a.pose ?? 1;
      const aSettle = aPose === 3 ? 0 : GROUND_SETTLE_PX;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.x, a.y);
      ctx.scale(a.facing * scale, scale);
      ctx.translate(0, aSettle);
      drawFighterSprite(ctx, s.id, aPose, 236, !!s.isAlt, 0);
      ctx.restore();
    }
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
    ctx.rotate(-0.1 * atkProg);
  } else if (atkPhase === 'active') {
    ctx.rotate(kicking ? -0.08 : 0.1);
  } else if (atkPhase === 'recovery') {
    ctx.rotate(0.08 * (1 - atkProg));
  }

  // Aura de Chefão, Super Armor de Tanque ou Lentidão (Gelo / Teia)
  if (s.isBoss) {
    const pulse = 0.2 + Math.sin(f.animT * 6) * 0.08;
    ctx.fillStyle = s.id === 'eclipse' ? `rgba(192,132,252,${pulse})` : s.id === 'tita' ? `rgba(250,204,21,${pulse})` : `rgba(239,68,68,${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -90, 68, 102, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if ((f.armorFlash || 0) > 0 || (f.hasSuperArmor && f.hasSuperArmor())) {
    const flashing = (f.armorFlash || 0) > 0;
    ctx.save();
    ctx.fillStyle = flashing ? 'rgba(251, 191, 36, 0.34)' : 'rgba(245, 158, 11, 0.15)';
    ctx.strokeStyle = flashing ? '#fef08a' : 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = flashing ? 5 : 3;
    ctx.beginPath();
    ctx.ellipse(0, -90 + crouchOff * 0.3, 62, 98 - crouchOff * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (f.slowTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(-44, -166 + crouchOff, 88, 162 - crouchOff);
    ctx.setLineDash([]);
  }
  if (f.itemShield) {
    const sp = 0.22 + Math.sin(f.animT * 9) * 0.08;
    ctx.save();
    ctx.fillStyle = `rgba(250, 204, 21, ${sp.toFixed(3)})`;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -90 + crouchOff * 0.35, 58, 96 - crouchOff * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Sprite ilustrado WebP: sola real (362/384) assentada ~3px no centro da sombra (pose aérea 3 sobe livre)
  const poseIdx = resolveSpritePose(f);
  const footSettle = poseIdx === 3 ? 0 : GROUND_SETTLE_PX;
  ctx.save();
  ctx.translate(0, footSettle);
  if (f.state === 'crouch') {
    ctx.scale(1.04, 0.84);
  } else if (f.state === 'idle') {
    // Respiração leve ancorada na base dos pés (cresce apenas para cima, sem descolar do chão)
    const breath = 1 + (0.5 + 0.5 * Math.sin(f.animT * 5.2)) * 0.022;
    ctx.scale(1, breath);
  } else if (f.state === 'walk') {
    // Passo dinâmico ancorado na base dos pés
    ctx.scale(1, 1 + Math.abs(walkCycle) * 0.024);
  }
  const drewSprite = drawFighterSprite(ctx, s.id, poseIdx, 236, !!s.isAlt, 0);
  ctx.restore();

  if (drewSprite) {
    // Efeitos de combate sobre o sprite (feixe de super, corrente/vinha de puxão e arco de golpe ativo)
    if (f.state === 'attack' && f.attack) {
      if (atkPhase === 'active' && !f.attack.beam && !f.attack.pull) {
        ctx.save();
        ctx.strokeStyle = s.accent || '#ffd21f';
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 7;
        ctx.beginPath();
        if (kicking) {
          ctx.arc(16, -74, 72, -0.55, 0.35);
        } else {
          ctx.moveTo(28, -118);
          ctx.lineTo(98, -118);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (f.attack.beam && f.attack.elapsed >= f.attack.active0) {
        ctx.fillStyle = s.accent || '#38bdf8';
        ctx.fillRect(46, -138, f.attack.reach, 46);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(46, -124, f.attack.reach, 18);
      }
      if (f.attack.pull && atkPhase !== 'recovery') {
        ctx.save();
        ctx.strokeStyle = s.accent || '#facc15';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(46, -112);
        ctx.quadraticCurveTo(145, -136 * Math.sin(f.animT * 18) * 0.18 - 112, 245, -108);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    drawDizzyStars(ctx, f);
    return;
  }

  // Fallback vetorial automático caso o sprite WebP ainda esteja carregando ou falhe
  const hipY = -72 + crouchOff * 0.65 + bob;
  const torsoTopY = hipY - bp.torsoH;
  const shoulderY = torsoTopY + 13;
  const headY = torsoTopY - 23;

  // Paleta anatômica por personagem (coxa, bota, braço, luva)
  const thighColor =
    s.id === 'wonderwoman' ? s.skin :
    s.id === 'superman' ? s.c1 :
    s.id === 'flash' ? s.c1 :
    s.id === 'greenlantern' ? '#111827' :
    s.id === 'hulk' ? s.c2 :
    s.c2;

  const bootColor =
    s.id === 'hulk' ? s.skin :
    s.isAlt ? s.c2 :
    s.id === 'superman' ? '#dc2626' :
    s.id === 'wonderwoman' ? '#b91c1c' :
    s.id === 'flash' ? '#facc15' :
    s.id === 'greenlantern' ? '#16a34a' :
    s.id === 'thor' ? '#475569' :
    s.id === 'batman' ? '#111827' :
    s.id === 'spiderman' ? '#dc2626' :
    s.c2;

  const armColor =
    s.id === 'wonderwoman' || s.id === 'thor' || s.id === 'wolverine' || s.id === 'hulk'
      ? s.skin
      : s.c1;

  const gloveColor =
    s.id === 'hulk' ? s.skin :
    s.isAlt ? (s.id === 'spiderman' || s.id === 'superman' ? s.c1 : s.c2) :
    s.id === 'ironman' ? s.c2 :
    s.id === 'thanos' ? '#eab308' :
    s.id === 'wonderwoman' ? '#facc15' :
    s.id === 'thor' ? '#94a3b8' :
    s.id === 'greenlantern' ? '#f8fafc' :
    s.id === 'flash' ? '#facc15' :
    s.id === 'batman' ? '#111827' :
    s.id === 'wolverine' ? s.c2 :
    s.c1;

  const barefoot = s.id === 'hulk';
  const cuffColor = s.id === 'wonderwoman' ? '#facc15' : bootColor;

  // Capa dinâmica fluida (Batman, Superman, Thor) e linhas cinéticas (Flash)
  if (s.cape) {
    drawDynamicCapeHQ(ctx, f, s.cape, shoulderY);
  }
  drawSpeedTrails(ctx, f, bp, shoulderY, hipY, atkPhase);

  // Pernas articuladas com coxas e botas marcadas
  const backLegSwing = f.state === 'walk' ? -walkCycle * 22 : f.state === 'jump' ? -14 : 0;
  const frontLegSwing = f.state === 'walk' ? walkCycle * 22 : f.state === 'jump' ? 16 : 0;

  // Perna de trás
  const bKneeX = -18 + backLegSwing * 0.4;
  const bKneeY = hipY + 34 - crouchOff * 0.25;
  const bFootX = -20 + backLegSwing * 0.8;
  drawSegmentHQ(ctx, -11, hipY + 4, bKneeX, bKneeY, bp.thighW * 0.94, bp.calfW * 0.94, thighColor, 0.18);
  drawBootLegHQ(ctx, bKneeX, bKneeY, bFootX, -6, bp.calfW * 0.9, bootColor, cuffColor, barefoot, false);
  drawBootDetails(ctx, s, bKneeX, bKneeY, bFootX, -6, bp.calfW * 0.9);

  // Braço de trás (em guarda com ombro, bíceps, antebraço e punho)
  const bShX = -bp.shoulder * 0.62;
  const bElbX = -bp.shoulder * 0.82;
  const bElbY = shoulderY + 22;
  const bFistX = -bp.shoulder * 0.45;
  const bFistY = shoulderY + 14;
  drawShoulderHQ(ctx, bShX, shoulderY, bp.upperArmW * 0.62, s.id === 'hulk' ? s.skin : s.c1);
  drawShoulderArmor(ctx, s, bShX, shoulderY, bp.upperArmW * 0.62, false);
  drawSegmentHQ(ctx, bShX, shoulderY, bElbX, bElbY, bp.upperArmW * 0.88, bp.foreArmW * 0.88, armColor, 0.16);
  drawSegmentHQ(ctx, bElbX, bElbY, bFistX, bFistY, bp.foreArmW * 0.88, bp.foreArmW * 0.72, gloveColor, 0.1);
  drawFistHQ(ctx, bFistX, bFistY, bp.foreArmW * 0.56, gloveColor, -0.2);
  drawForearmDetails(ctx, s, bElbX, bElbY, bFistX, bFistY, f, atkPhase, false);

  // Perna da frente (com chute articulado e rastro HQ)
  if (kicking) {
    const reach = atkPhase === 'startup' ? 30 : atkPhase === 'active' ? (f.attack.name === 'sweep' ? 92 : 84) : 48;
    const kickY = f.attack.name === 'sweep' ? -16 : f.attack.name === 'airKick' ? hipY + 6 : hipY - 12;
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
    const fKneeX = 10 + reach * 0.48;
    const fKneeY = (hipY + kickY) * 0.5;
    drawSegmentHQ(ctx, 10, hipY + 2, fKneeX, fKneeY, bp.thighW, bp.calfW, thighColor, 0.18);
    drawBootLegHQ(ctx, fKneeX, fKneeY, 10 + reach, kickY, bp.calfW * 0.94, bootColor, cuffColor, barefoot, true);
    drawBootDetails(ctx, s, fKneeX, fKneeY, 10 + reach, kickY, bp.calfW * 0.94);
  } else {
    const fKneeX = 14 + frontLegSwing * 0.45;
    const fKneeY = hipY + 34 - crouchOff * 0.25;
    const fFootX = 16 + frontLegSwing * 0.85;
    drawSegmentHQ(ctx, 10, hipY + 4, fKneeX, fKneeY, bp.thighW, bp.calfW, thighColor, 0.18);
    drawBootLegHQ(ctx, fKneeX, fKneeY, fFootX, -6, bp.calfW * 0.94, bootColor, cuffColor, barefoot, false);
    drawBootDetails(ctx, s, fKneeX, fKneeY, fFootX, -6, bp.calfW * 0.94);
  }

  // Tronco anatômico em "V" + cel-shading + detalhes exclusivos + emblema
  drawTorsoHQ(ctx, s, bp, torsoTopY, hipY);
  drawTorsoDetails(ctx, s, bp, torsoTopY, hipY, f);
  drawEmblemHQ(ctx, s, torsoTopY);

  // Cabeça anatômica + cel-shading + expressão facial reativa
  const expr = getExpression(f, atkPhase);
  drawHeadHQ(ctx, s, bp, headY, expr);

  // Braço da frente articulado (ombro, bíceps, antebraço e punho fechado)
  const fShX = bp.shoulder * 0.58;
  drawShoulderHQ(ctx, fShX, shoulderY, bp.upperArmW * 0.68, s.id === 'hulk' ? s.skin : s.c1);
  drawShoulderArmor(ctx, s, fShX, shoulderY, bp.upperArmW * 0.68, true);

  if (f.state === 'block') {
    drawSegmentHQ(ctx, fShX, shoulderY, 22, shoulderY + 18, bp.upperArmW, bp.foreArmW, armColor, 0.18);
    drawSegmentHQ(ctx, 22, shoulderY + 18, 24, shoulderY - 12, bp.foreArmW, bp.foreArmW * 0.82, gloveColor, 0.12);
    drawFistHQ(ctx, 24, shoulderY - 14, bp.foreArmW * 0.64, gloveColor, -1.2);
    drawForearmDetails(ctx, s, 22, shoulderY + 18, 24, shoulderY - 14, f, atkPhase, true);
  } else if (punching) {
    let fistX = 28;
    let fistY = shoulderY + 10;
    let elbowX = (fShX + fistX) * 0.5;
    let elbowY = shoulderY + 14;
    if (atkPhase === 'startup') {
      fistX = -16 * atkProg;
      fistY = shoulderY + 8;
      elbowX = -8 * atkProg;
      elbowY = shoulderY + 18;
    } else if (atkPhase === 'active') {
      const ext = f.attack.name === 'superAtk' ? 94 : 78;
      fistX = ext;
      fistY = shoulderY + 4;
      elbowX = (fShX + ext) * 0.52;
      elbowY = shoulderY + 7;
      // Arco/rastro de movimento em soco
      ctx.save();
      ctx.strokeStyle = s.accent;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(16, shoulderY + 4);
      ctx.lineTo(ext + 14, shoulderY + 4);
      ctx.stroke();
      ctx.restore();
    } else {
      fistX = 48 * (1 - atkProg * 0.55);
      fistY = shoulderY + 14;
      elbowX = (fShX + fistX) * 0.5;
      elbowY = shoulderY + 16;
    }

    drawSegmentHQ(ctx, fShX, shoulderY, elbowX, elbowY, bp.upperArmW, bp.foreArmW, armColor, 0.18);
    drawSegmentHQ(ctx, elbowX, elbowY, fistX, fistY, bp.foreArmW, bp.foreArmW * 0.82, gloveColor, 0.12);
    drawFistHQ(ctx, fistX, fistY, bp.foreArmW * 0.66, gloveColor, 0);
    drawForearmDetails(ctx, s, elbowX, elbowY, fistX, fistY, f, atkPhase, true);

    // Rastro de corte HQ das garras do Wolverine
    if (s.id === 'wolverine' && atkPhase === 'active') {
      ctx.save();
      ctx.strokeStyle = '#e0f2fe';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(fistX + 8, fistY, 34, -1.0, 0.9);
      ctx.stroke();
      ctx.restore();
    }

    // Feixe gigante de Super (Superman / Iron Man / Lanterna / Thor / Chefões)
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

    // Construto esmeralda do Lanterna Verde durante golpe ativo
    if (s.id === 'greenlantern' && atkPhase === 'active') {
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 3;
      ctx.fillRect(fistX + 6, fistY - 26, 70, 52);
      ctx.strokeRect(fistX + 6, fistY - 26, 70, 52);
      ctx.restore();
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
    drawSegmentHQ(ctx, fShX, shoulderY, 24, shoulderY - 12, bp.upperArmW, bp.foreArmW, armColor, 0.18);
    drawSegmentHQ(ctx, 24, shoulderY - 12, 28, shoulderY - 48, bp.foreArmW, bp.foreArmW * 0.82, gloveColor, 0.12);
    drawFistHQ(ctx, 28, shoulderY - 50, bp.foreArmW * 0.66, gloveColor, -1.5);
    drawForearmDetails(ctx, s, 24, shoulderY - 12, 28, shoulderY - 50, f, atkPhase, true);
  } else {
    const guardBob = Math.sin(f.animT * 6.5) * 4;
    const elbY = shoulderY + 22 + guardBob;
    const handY = shoulderY + 4 + guardBob;
    drawSegmentHQ(ctx, fShX, shoulderY, 24, elbY, bp.upperArmW, bp.foreArmW, armColor, 0.18);
    drawSegmentHQ(ctx, 24, elbY, 37, handY, bp.foreArmW, bp.foreArmW * 0.82, gloveColor, 0.12);
    drawFistHQ(ctx, 38, handY, bp.foreArmW * 0.64, gloveColor, -0.35);
    drawForearmDetails(ctx, s, 24, elbY, 38, handY, f, atkPhase, true);
  }

  ctx.restore();

  // Estrelinhas girando quando tonto (Dizzy)
  if (f.state === 'dizzy') {
    for (let i = 0; i < 3; i++) {
      const ang = f.animT * 6.5 + i * ((Math.PI * 2) / 3);
      ctx.fillStyle = '#ffd21f';
      ctx.strokeStyle = INK;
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
      // Onomatopeias de gibi estilizadas (pulso rápido de ~18 frames / 0.32s)
      const rawTag = String(e.text || 'POW!').toUpperCase();
      const isGiant = !!e.giant;
      let label = rawTag;
      let outerFill = '#e52521';
      let innerFill = '#facc15';
      let textFill = e.color || '#ffd21f';
      let isMajor = isGiant;

      if (isGiant) {
        label = rawTag;
        outerFill = '#dc2626';
        innerFill = '#facc15';
        textFill = '#ffffff';
      } else if (['TROVÃO!', 'KRA-KOOM!', 'WHOOM!', 'VONTADE!', 'CONSTRUTO!', 'ESCUDO!', 'ZZZT!', 'ZAP!', 'PEW!', 'TEMPESTADE!'].includes(rawTag)) {
        label = 'ZZZAP!';
        outerFill = e.color === '#4ade80' ? '#16a34a' : '#0284c7';
        innerFill = e.color === '#4ade80' ? '#86efac' : '#7dd3fc';
        textFill = '#fef08a';
        isMajor = true;
      } else if (['MEGA K.O.!', 'BOOM!', 'HULK ESMAGA!', 'ESMAGA!', 'TERREMOTO!', 'INFINITO!', 'POWER!', 'ÔMEGA!'].includes(rawTag)) {
        label = 'KABOOM!';
        outerFill = '#dc2626';
        innerFill = '#f97316';
        textFill = '#ffd21f';
        isMajor = true;
      } else if (['CRASH!', 'SLAM!', 'SMASH!', 'ASGARD!'].includes(rawTag)) {
        label = 'CRASH!';
        outerFill = '#ea580c';
        innerFill = '#facc15';
        textFill = '#ffffff';
        isMajor = true;
      } else if (['WHAM!', 'BAM!', 'SLASH!', 'SNIKT!'].includes(rawTag)) {
        label = 'BAM!';
        outerFill = '#e11d48';
        innerFill = '#fde047';
        textFill = '#ffffff';
      } else if (rawTag === 'POW!' || rawTag === 'ZING!' || rawTag === 'CLANG!') {
        label = 'POW!';
        outerFill = '#e52521';
        innerFill = '#facc15';
        textFill = '#ffd21f';
      } else if (rawTag.startsWith('BLOQ') || rawTag === 'CLASH!' || rawTag === 'ESCAPOU!') {
        outerFill = '#0284c7';
        innerFill = '#38bdf8';
        textFill = '#ffffff';
      } else if (rawTag === 'COUNTER!' || rawTag === 'QUEBRA DE GUARDA!') {
        outerFill = '#b91c1c';
        innerFill = '#fb923c';
        textFill = '#fef08a';
        isMajor = true;
      }

      // Animação rápida de 15–20 frames (0.32s para impactos, 0.45s para especiais/callouts, 0.95s para Finalizador gigante)
      const animDur = isGiant ? 0.95 : isMajor ? 0.36 : 0.30;
      const elapsed = e.maxLife - e.life;
      if (elapsed >= animDur) {
        ctx.restore();
        return;
      }
      const p = clamp(elapsed / animDur, 0, 1);
      // Pulsa na entrada (0 -> 0.25), estabiliza (0.25 -> 0.7), some rápido (0.7 -> 1)
      let popScale = 1;
      let fxAlpha = 1;
      if (p < 0.25) {
        const k = p / 0.25;
        popScale = 0.55 + k * 0.82;
      } else if (p < 0.72) {
        const k = (p - 0.25) / 0.47;
        popScale = 1.37 - k * 0.3;
      } else {
        const k = (p - 0.72) / 0.28;
        popScale = 1.07 - k * 0.25;
        fxAlpha = 1 - k;
      }

      const sizeMult = isGiant ? 1.65 : isMajor ? 1.12 : 1.0;
      ctx.globalAlpha = fxAlpha;
      ctx.translate(e.x, e.y - p * (isGiant ? 34 : 22));
      ctx.rotate(e.rot || -0.09);
      ctx.scale(popScale * sizeMult, popScale * sizeMult);

      // Balão de impacto em dupla camada (estrela externa + miolo vibrante)
      const spikes = isGiant ? 16 : isMajor ? 12 : 9;
      drawStarburst(ctx, 0, -10, isMajor ? 74 : 62, isMajor ? 40 : 34, spikes, outerFill, '#0b0c12');
      drawStarburst(ctx, 0, -10, isMajor ? 52 : 44, isMajor ? 28 : 24, spikes, innerFill, '#0b0c12');

      ctx.font = `italic 900 ${isMajor ? 46 : 42}px Bangers, Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      // Sombra dura de nanquim deslocada + borda preta grossa
      ctx.fillStyle = '#0b0c12';
      ctx.fillText(label, 4, 9);
      ctx.lineWidth = isGiant ? 10 : 8.5;
      ctx.strokeStyle = '#0b0c12';
      ctx.strokeText(label, 0, 5);
      ctx.fillStyle = textFill;
      ctx.fillText(label, 0, 5);
    }
    ctx.restore();
  });
}

export function drawSpeechBubble(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 18px "Chakra Petch", sans-serif';
  const padX = 32;
  const maxW = 460;
  const w = Math.min(maxW, Math.max(150, ctx.measureText(text).width + padX));
  const h = 48;
  const bx = clamp(x - w / 2, 24, W - w - 24);
  const by = clamp(y - 236, 128, 336);
  const tailX = clamp(x, bx + 26, bx + w - 26);

  // Sombra dura de gibi
  ctx.fillStyle = '#0b0c12';
  ctx.beginPath();
  ctx.roundRect(bx + 5, by + 5, w, h, 14);
  ctx.fill();

  // Corpo do balão + ponta apontando para o lutador
  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(tailX - 10, by + h - 2);
  ctx.lineTo(tailX, by + h + 15);
  ctx.lineTo(tailX + 12, by + h - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Limpa linha interna na junção da ponta
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(tailX - 8, by + h - 5, 18, 6);

  ctx.fillStyle = '#0b0c12';
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + w / 2, by + 30, w - 22);
  ctx.restore();
}

export function drawArenaItem(ctx) {
  const item = game.arenaItem;
  if (!item) return;

  const bob = item.landed ? Math.sin(item.age * 6) * 5 : 0;
  const x = item.x;
  const y = item.y + bob;
  const blink = item.life < 3 && Math.floor(item.age * 10) % 2 === 0;
  if (blink) return;

  const theme =
    item.type === 'heal'
      ? { body: '#22c55e', glow: 'rgba(34,197,94,0.28)', label: '+', tag: 'VIDA' }
      : item.type === 'super'
        ? { body: '#38bdf8', glow: 'rgba(56,189,248,0.28)', label: '⚡', tag: 'SUPER' }
        : { body: '#facc15', glow: 'rgba(250,204,21,0.28)', label: '🛡️', tag: 'ESCUDO' };

  ctx.save();
  // Sombra no chão
  const hFactor = clamp((GROUND_Y - y) / 480, 0, 1);
  ctx.fillStyle = `rgba(6,8,15,${(0.32 * (1 - hFactor * 0.65)).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 4, 24 * (1 - hFactor * 0.4), 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Paraquedas leve enquanto desce
  if (!item.landed) {
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 42);
    ctx.lineTo(x - 8, y - 16);
    ctx.moveTo(x + 18, y - 42);
    ctx.lineTo(x + 8, y - 16);
    ctx.stroke();

    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    ctx.arc(x, y - 42, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Halo leve por camada translúcida
  ctx.fillStyle = theme.glow;
  ctx.beginPath();
  ctx.arc(x, y, 30 + Math.sin(item.age * 7) * 3, 0, Math.PI * 2);
  ctx.fill();

  // Cápsula tática HQ
  ctx.fillStyle = theme.body;
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x - 20, y - 22, 40, 44, 14);
  ctx.fill();
  ctx.stroke();

  // Faixa de brilho
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.fillRect(x - 13, y - 16, 8, 30);

  // Ícone + etiqueta curta
  ctx.fillStyle = '#0b0c12';
  ctx.font = 'bold 22px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(theme.label, x, y + 8);

  ctx.font = 'bold 14px Bangers, Impact, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0b0c12';
  ctx.strokeText(theme.tag, x, y - 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(theme.tag, x, y - 28);
  ctx.restore();
}
