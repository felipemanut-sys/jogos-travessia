import { GROUND_Y, clamp } from '../constants.js';

export const INK = '#0b0c12';

const ARCHETYPES = {
  athletic: {
    archetype: 'athletic',
    shoulder: 35,
    chestW: 32,
    waist: 20,
    hipW: 23,
    torsoH: 72,
    upperArmW: 16,
    foreArmW: 13,
    thighW: 21,
    calfW: 16,
    headR: 22,
    neckW: 12,
    scale: 1.0
  },
  agile: {
    archetype: 'agile',
    shoulder: 29,
    chestW: 27,
    waist: 17,
    hipW: 19,
    torsoH: 67,
    upperArmW: 13,
    foreArmW: 11,
    thighW: 17,
    calfW: 13,
    headR: 21,
    neckW: 10,
    scale: 1.0
  },
  slender: {
    archetype: 'slender',
    shoulder: 27,
    chestW: 25,
    waist: 15,
    hipW: 21,
    torsoH: 68,
    upperArmW: 12,
    foreArmW: 10,
    thighW: 18,
    calfW: 13,
    headR: 21,
    neckW: 9,
    scale: 1.0
  },
  heavy: {
    archetype: 'heavy',
    shoulder: 46,
    chestW: 43,
    waist: 29,
    hipW: 31,
    torsoH: 78,
    upperArmW: 23,
    foreArmW: 19,
    thighW: 26,
    calfW: 21,
    headR: 24,
    neckW: 17,
    scale: 1.14
  }
};

const HERO_PROFILES = {
  batman:       { ...ARCHETYPES.athletic, shoulder: 35, waist: 20 },
  superman:     { ...ARCHETYPES.athletic, shoulder: 38, chestW: 35, torsoH: 74, upperArmW: 18, thighW: 22 },
  wonderwoman:  { ...ARCHETYPES.slender },
  spiderman:    { ...ARCHETYPES.agile, torsoH: 66 },
  wolverine:    { ...ARCHETYPES.athletic, shoulder: 35, waist: 23, torsoH: 64, upperArmW: 18, foreArmW: 15, thighW: 21 },
  ironman:      { ...ARCHETYPES.athletic, shoulder: 35, waist: 19 },
  flash:        { ...ARCHETYPES.agile, shoulder: 30, torsoH: 68, upperArmW: 14 },
  greenlantern: { ...ARCHETYPES.athletic, shoulder: 35, waist: 20 },
  thor:         { ...ARCHETYPES.athletic, shoulder: 40, chestW: 37, torsoH: 75, upperArmW: 19, foreArmW: 16, thighW: 23 },
  hulk:         { ...ARCHETYPES.heavy, shoulder: 51, chestW: 47, waist: 31, upperArmW: 26, foreArmW: 22, thighW: 28, calfW: 22, scale: 1.15 },
  thanos:       { ...ARCHETYPES.heavy, shoulder: 45, waist: 29, headR: 25, scale: 1.15 },
  darkseid:     { ...ARCHETYPES.heavy, shoulder: 46, waist: 30, headR: 24, scale: 1.15 }
};

export function getBodyProfile(heroId) {
  return HERO_PROFILES[heroId] || ARCHETYPES.athletic;
}

export function getExpression(f, atkPhase) {
  if (f.state === 'dizzy') return 'dizzy';
  if (f.state === 'hitstun' || f.state === 'knockdown') return 'hurt';
  if (f.state === 'win') return 'win';
  if (f.state === 'block') return 'block';
  if (f.state === 'attack' && f.attack) {
    if (f.attack.isSuper || f.attack.name.startsWith('spec')) return 'super';
    if (atkPhase === 'active') return 'attack';
    return 'attack';
  }
  return 'idle';
}

// Segmento anatômico com contorno de nanquim + cel-shading (sombra dura + brilho)
export function drawSegmentHQ(ctx, x1, y1, x2, y2, w1, w2, color, bulge = 0.16) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const r1 = w1 * 0.5;
  const r2 = w2 * 0.5;
  const rm = (r1 + r2) * 0.5 * (1 + bulge);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.quadraticCurveTo(mx + nx * rm, my + ny * rm, x2 + nx * r2, y2 + ny * r2);
  ctx.lineTo(x2 - nx * r2, y2 - ny * r2);
  ctx.quadraticCurveTo(mx - nx * rm * 0.92, my - ny * rm * 0.92, x1 - nx * r1, y1 - ny * r1);
  ctx.closePath();

  // Cor base
  ctx.fillStyle = color;
  ctx.fill();

  // Cel-shading dentro do contorno (camadas leves)
  ctx.save();
  ctx.clip();
  // Faixa de sombra dura (lado traseiro)
  ctx.fillStyle = 'rgba(11,12,18,0.28)';
  ctx.beginPath();
  ctx.moveTo(x1 - nx * r1 * 0.1, y1 - ny * r1 * 0.1);
  ctx.lineTo(x2 - nx * r2 * 0.1, y2 - ny * r2 * 0.1);
  ctx.lineTo(x2 - nx * r2 * 1.4, y2 - ny * r2 * 1.4);
  ctx.lineTo(x1 - nx * r1 * 1.4, y1 - ny * r1 * 1.4);
  ctx.closePath();
  ctx.fill();

  // Ponto de luz / brilho simples (borda frontal)
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1 * 0.55, y1 + ny * r1 * 0.55);
  ctx.lineTo(x2 + nx * r2 * 0.55, y2 + ny * r2 * 0.55);
  ctx.lineTo(x2 + nx * r2 * 0.95, y2 + ny * r2 * 0.95);
  ctx.lineTo(x1 + nx * r1 * 0.95, y1 + ny * r1 * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Contorno de nanquim
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// Articulação de ombro/deltoide com cel-shading
export function drawShoulderHQ(ctx, x, y, r, color) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(11,12,18,0.26)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y + r * 0.25, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.28, y - r * 0.32, r * 0.42, r * 0.22, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
}

// Punho fechado estilo HQ
export function drawFistHQ(ctx, x, y, r, color, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, -r * 0.72);
  ctx.lineTo(r * 0.78, -r * 0.78);
  ctx.lineTo(r * 1.05, -r * 0.22);
  ctx.lineTo(r * 0.92, r * 0.55);
  ctx.lineTo(r * 0.2, r * 0.88);
  ctx.lineTo(-r * 0.82, r * 0.72);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  // Sombra dura inferior + brilho nos nós dos dedos
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(11,12,18,0.28)';
  ctx.fillRect(-r * 1.2, r * 0.1, r * 2.4, r);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-r * 0.3, -r * 0.72, r * 0.9, r * 0.32);
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Linha dos dedos dobrados
  ctx.beginPath();
  ctx.moveTo(r * 0.15, -r * 0.25);
  ctx.lineTo(r * 0.88, -r * 0.18);
  ctx.moveTo(-r * 0.1, r * 0.22);
  ctx.lineTo(r * 0.72, r * 0.22);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// Perna inferior + bota marcada de HQ
export function drawBootLegHQ(ctx, kx, ky, fx, fy, calfW, bootColor, cuffColor, barefoot = false, kicking = false) {
  drawSegmentHQ(ctx, kx, ky, fx, fy, calfW, calfW * 0.76, bootColor, 0.14);

  // Cano da bota (dobra HQ)
  if (!barefoot && cuffColor) {
    const dx = fx - kx;
    const dy = fy - ky;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const cx = kx + dx * 0.22;
    const cy = ky + dy * 0.22;
    const hw = calfW * 0.58;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - nx * hw, cy - ny * hw);
    ctx.lineTo(cx + nx * hw, cy + ny * hw);
    ctx.stroke();
    ctx.restore();
  }

  // Pé / Bota
  ctx.save();
  ctx.translate(fx, fy);
  if (kicking) ctx.rotate(-0.18);
  const fw = calfW * 1.48;
  const fh = calfW * 0.72;
  ctx.beginPath();
  ctx.moveTo(-calfW * 0.45, -fh * 0.55);
  ctx.lineTo(calfW * 0.35, -fh * 0.55);
  ctx.quadraticCurveTo(fw * 0.92, -fh * 0.25, fw * 0.92, fh * 0.42);
  ctx.lineTo(-calfW * 0.52, fh * 0.42);
  ctx.closePath();

  ctx.fillStyle = bootColor;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Sola escura + brilho na biqueira
  ctx.fillStyle = 'rgba(11,12,18,0.34)';
  ctx.fillRect(-calfW, fh * 0.08, fw * 2, fh * 0.5);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.beginPath();
  ctx.ellipse(fw * 0.45, -fh * 0.12, fw * 0.24, fh * 0.18, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// Capa dinâmica que reage à velocidade horizontal, pulo/queda e ataques
export function drawDynamicCapeHQ(ctx, f, color, shoulderY) {
  const s = f.spec;
  const speedX = Math.abs(f.vx);
  const movingForward = f.vx * f.facing > 20;
  const airLift = clamp((GROUND_Y - f.y) * 0.16, 0, 38);
  const vyLift = clamp(-f.vy * 0.032, -26, 30);
  const atkBurst = f.state === 'attack' ? 24 : 0;
  const sway = clamp(speedX * 0.075 + atkBurst + (movingForward ? 12 : 0), 0, 62);
  const wave1 = Math.sin(f.animT * 8.5) * (9 + speedX * 0.015);
  const wave2 = Math.cos(f.animT * 11.2) * (6 + speedX * 0.012);
  const hemY = -10 - airLift * 0.55 + vyLift;
  const lenScale = s.id === 'batman' ? 1.06 : s.id === 'thor' ? 0.96 : 1.0;

  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';

  // Silhueta principal da capa
  ctx.beginPath();
  ctx.moveTo(-10, shoulderY - 6);
  ctx.lineTo(-22, shoulderY + 2);
  ctx.bezierCurveTo(
    -54 - sway * 0.55, shoulderY + 28 - vyLift * 0.3,
    -76 - sway - wave1 * 0.65, (hemY - 40) * lenScale,
    -78 - sway - wave1, hemY
  );
  if (s.id === 'batman') {
    // Pontas recortadas estilo morcego
    ctx.quadraticCurveTo(-60 - sway * 0.65, hemY - 22 + wave2 * 0.4, -48 - sway * 0.5 - wave2 * 0.4, hemY + 4);
    ctx.quadraticCurveTo(-34 - sway * 0.3, hemY - 20 - wave1 * 0.3, -22 - sway * 0.2, hemY + 2);
    ctx.quadraticCurveTo(-12, hemY - 14, -4, hemY - 20);
  } else {
    ctx.bezierCurveTo(
      -54 - sway * 0.55, hemY - 10 + wave2,
      -30 - sway * 0.25, hemY + 6 - wave2 * 0.6,
      -4, hemY - 16
    );
  }
  ctx.closePath();
  ctx.fill();

  // Cel-shading interno da capa (forro escuro + dobra de sombra + brilho no topo)
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(11,12,18,0.34)';
  ctx.beginPath();
  ctx.moveTo(-14, shoulderY);
  ctx.quadraticCurveTo(-48 - sway * 0.45, shoulderY + 46, -54 - sway * 0.65, hemY + 12);
  ctx.lineTo(-4, hemY + 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(-22, shoulderY + 2);
  ctx.bezierCurveTo(-50 - sway * 0.5, shoulderY + 18, -68 - sway * 0.85, (hemY - 38) * lenScale, -74 - sway - wave1, hemY - 16);
  ctx.lineTo(-62 - sway * 0.85, hemY - 14);
  ctx.bezierCurveTo(-56 - sway * 0.65, (hemY - 36) * lenScale, -40 - sway * 0.35, shoulderY + 22, -16, shoulderY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.stroke();

  // Gola / broche nos ombros
  if (s.id === 'thor') {
    ctx.fillStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-14, shoulderY + 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, shoulderY + 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// Tronco anatômico em "V" com peitoral, cintura, cel-shading e cinto
export function drawTorsoHQ(ctx, s, bp, torsoTopY, hipY) {
  const midY = torsoTopY + bp.torsoH * 0.46;

  // Pescoço anatômico
  ctx.save();
  ctx.fillStyle = ['batman', 'spiderman', 'ironman', 'flash'].includes(s.id) ? s.c1 : s.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-bp.neckW * 0.55 + 2, torsoTopY - 12, bp.neckW * 1.1, 18, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(11,12,18,0.28)';
  ctx.fillRect(-bp.neckW * 0.55 + 2, torsoTopY - 12, bp.neckW * 0.5, 16);
  ctx.stroke();
  ctx.restore();

  // Silhueta anatômica do tronco em "V" (ombros largos -> peitoral -> cintura -> quadril)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-bp.shoulder * 0.88, torsoTopY + 3);
  ctx.quadraticCurveTo(0, torsoTopY - 6, bp.shoulder * 0.88, torsoTopY + 3);
  ctx.quadraticCurveTo(bp.chestW * 1.08, midY - 6, bp.waist, hipY - 4);
  ctx.lineTo(bp.hipW, hipY + 12);
  ctx.quadraticCurveTo(0, hipY + 18, -bp.hipW, hipY + 12);
  ctx.lineTo(-bp.waist, hipY - 4);
  ctx.quadraticCurveTo(-bp.chestW * 1.06, midY - 6, -bp.shoulder * 0.88, torsoTopY + 3);
  ctx.closePath();

  ctx.fillStyle = s.c1;
  ctx.fill();

  // Cel-shading duro no tronco
  ctx.save();
  ctx.clip();
  // Faixa de sombra dura do lado traseiro
  ctx.fillStyle = 'rgba(11,12,18,0.27)';
  ctx.beginPath();
  ctx.moveTo(-bp.shoulder - 8, torsoTopY - 8);
  ctx.lineTo(-2, torsoTopY - 8);
  ctx.quadraticCurveTo(-8, midY, -4, hipY + 20);
  ctx.lineTo(-bp.shoulder - 8, hipY + 20);
  ctx.closePath();
  ctx.fill();

  // Sombra sob o peitoral
  ctx.fillStyle = 'rgba(11,12,18,0.2)';
  ctx.beginPath();
  ctx.moveTo(-bp.chestW * 0.72, torsoTopY + 34);
  ctx.quadraticCurveTo(4, torsoTopY + 42, bp.chestW * 0.78, torsoTopY + 32);
  ctx.lineTo(bp.chestW * 0.65, torsoTopY + 41);
  ctx.quadraticCurveTo(4, torsoTopY + 48, -bp.chestW * 0.65, torsoTopY + 41);
  ctx.closePath();
  ctx.fill();

  // Ponto de luz/brilho no peitoral frontal direito
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(bp.chestW * 0.36, torsoTopY + 16, bp.chestW * 0.32, 9, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Calção rasgado do Hulk / Sunga clássica / Cinto
  if (s.id === 'hulk') {
    ctx.fillStyle = s.c2;
    ctx.beginPath();
    ctx.moveTo(-bp.hipW - 4, hipY - 8);
    ctx.lineTo(bp.hipW + 4, hipY - 8);
    ctx.lineTo(bp.hipW + 4, hipY + 20);
    ctx.lineTo(10, hipY + 12);
    ctx.lineTo(0, hipY + 20);
    ctx.lineTo(-12, hipY + 13);
    ctx.lineTo(-bp.hipW - 4, hipY + 20);
    ctx.closePath();
    ctx.fill();
  } else if (s.id === 'superman' || s.id === 'wonderwoman') {
    ctx.fillStyle = s.c2;
    ctx.fillRect(-bp.hipW - 4, hipY - 2, (bp.hipW + 4) * 2, 22);
  }
  ctx.restore();

  // Contorno de nanquim do tronco
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Linhas sutis de musculatura/armadura em nanquim
  ctx.strokeStyle = 'rgba(11,12,18,0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(3, torsoTopY + 14);
  ctx.lineTo(3, torsoTopY + 34);
  ctx.moveTo(-bp.chestW * 0.45, torsoTopY + 33);
  ctx.quadraticCurveTo(3, torsoTopY + 38, bp.chestW * 0.62, torsoTopY + 32);
  ctx.stroke();

  // Cinto / Faixa de utilidades (exceto Hulk)
  if (s.id !== 'hulk') {
    const beltCol =
      s.id === 'batman' || s.id === 'wonderwoman' || s.id === 'superman' || s.id === 'flash'
        ? s.accent
        : s.c2;
    ctx.fillStyle = beltCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bp.waist - 1, hipY - 8);
    ctx.lineTo(bp.waist + 1, hipY - 8);
    ctx.lineTo(bp.hipW, hipY + 3);
    ctx.lineTo(2, hipY + 8);
    ctx.lineTo(-bp.hipW, hipY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fivela / bolsos táticos
    ctx.fillStyle = s.id === 'batman' ? '#ca8a04' : s.accent;
    ctx.fillRect(-5, hipY - 7, 12, 10);
    ctx.strokeRect(-5, hipY - 7, 12, 10);
  }
  ctx.restore();
}

// Emblemas no peito em estilo HQ
export function drawEmblemHQ(ctx, s, torsoTopY) {
  ctx.save();
  ctx.fillStyle = s.accent;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  const cy = torsoTopY + 24;

  if (s.id === 'batman') {
    ctx.beginPath();
    ctx.ellipse(5, cy, 16, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-7, cy - 1);
    ctx.lineTo(-1, cy - 5.5);
    ctx.lineTo(3, cy - 2.5);
    ctx.lineTo(5, cy - 6);
    ctx.lineTo(7, cy - 2.5);
    ctx.lineTo(11, cy - 5.5);
    ctx.lineTo(17, cy - 1);
    ctx.lineTo(11, cy + 4.5);
    ctx.lineTo(5, cy + 2);
    ctx.lineTo(-1, cy + 4.5);
    ctx.closePath();
    ctx.fill();
  } else if (s.id === 'superman') {
    // Escudo diamante vermelho/amarelo com "S" definido
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-7, cy - 9);
    ctx.lineTo(17, cy - 9);
    ctx.lineTo(22, cy - 1);
    ctx.lineTo(5, cy + 15);
    ctx.lineTo(-12, cy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Letra "S" estilizada
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(13, cy - 5);
    ctx.lineTo(0, cy - 5);
    ctx.lineTo(-2, cy - 1);
    ctx.lineTo(11, cy + 2);
    ctx.lineTo(9, cy + 7);
    ctx.lineTo(-2, cy + 7);
    ctx.stroke();
  } else if (s.id === 'ironman') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(6, cy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(6, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.id === 'flash') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, cy, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(9, cy - 11);
    ctx.lineTo(-2, cy + 1);
    ctx.lineTo(5, cy + 1);
    ctx.lineTo(0, cy + 12);
    ctx.lineTo(13, cy - 2);
    ctx.lineTo(6, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'greenlantern') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, cy, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(5, cy, 5, 0, Math.PI * 2);
    ctx.moveTo(-2, cy - 6.5);
    ctx.lineTo(12, cy - 6.5);
    ctx.moveTo(-2, cy + 6.5);
    ctx.lineTo(12, cy + 6.5);
    ctx.stroke();
  } else if (s.id === 'thor') {
    // 6 discos metálicos na armadura de Asgard
    for (const [dx, dy] of [[-9, -6], [15, -6], [-7, 7], [13, 7], [-5, 19], [11, 19]]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(dx, cy + dy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dx + 1, cy + dy - 1, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (s.id === 'spiderman') {
    // Aranha preta nítida com 8 pernas
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(5, cy - 4.5, 3.2, 0, Math.PI * 2);
    ctx.ellipse(5, cy + 3, 4.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (const dir of [-1, 1]) {
      ctx.moveTo(5 + dir * 2, cy - 2);
      ctx.lineTo(5 + dir * 10, cy - 8);
      ctx.lineTo(5 + dir * 12, cy - 13);
      ctx.moveTo(5 + dir * 3, cy);
      ctx.lineTo(5 + dir * 12, cy - 3);
      ctx.moveTo(5 + dir * 3, cy + 2);
      ctx.lineTo(5 + dir * 12, cy + 5);
      ctx.moveTo(5 + dir * 2, cy + 5);
      ctx.lineTo(5 + dir * 9, cy + 12);
    }
    ctx.stroke();
  } else if (s.id === 'wonderwoman') {
    // Águia dourada no topo do corpete
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-14, cy - 8);
    ctx.lineTo(-4, cy + 5);
    ctx.lineTo(5, cy - 2);
    ctx.lineTo(14, cy + 5);
    ctx.lineTo(24, cy - 8);
    ctx.lineTo(19, cy - 12);
    ctx.lineTo(13, cy - 2);
    ctx.lineTo(5, cy - 10);
    ctx.lineTo(-3, cy - 2);
    ctx.lineTo(-9, cy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'wolverine') {
    // Detalhe central sutil (listras laterais ficam em fighter-details.js)
    ctx.strokeStyle = 'rgba(11,12,18,0.45)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(4, cy - 6);
    ctx.lineTo(4, cy + 10);
    ctx.stroke();
  } else if (s.id === 'hulk') {
    // Peitoral forte com sombras em nanquim
    ctx.strokeStyle = 'rgba(11,12,18,0.58)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(4, cy - 12);
    ctx.lineTo(4, cy + 16);
    ctx.moveTo(-22, cy + 9);
    ctx.quadraticCurveTo(4, cy + 18, 30, cy + 9);
    ctx.stroke();
  } else if (s.id === 'darkseid') {
    // Insígnia Ômega sutil no peito
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(5, cy + 1, 6.5, Math.PI * 0.78, Math.PI * 2.22);
    ctx.moveTo(-3, cy + 7);
    ctx.lineTo(2, cy + 7);
    ctx.moveTo(8, cy + 7);
    ctx.lineTo(13, cy + 7);
    ctx.stroke();
  }
  ctx.restore();
}

// Cabeça anatômica + cel-shading + detalhes do herói + expressão facial reativa
export function drawHeadHQ(ctx, s, bp, headY, expr) {
  const r = bp.headR;
  const cx = 2;
  const fullMask = ['batman', 'spiderman', 'ironman', 'flash', 'wolverine'].includes(s.id);
  const headBase = fullMask ? s.c1 : s.skin;

  ctx.save();
  // Forma anatômica da cabeça (crânio + maxilar heroico)
  ctx.beginPath();
  ctx.arc(cx, headY - 2, r, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(cx + r * 0.88, headY + r * 0.42);
  ctx.quadraticCurveTo(cx + r * 0.2, headY + r * 1.08, cx - r * 0.65, headY + r * 0.72);
  ctx.quadraticCurveTo(cx - r * 1.02, headY + r * 0.35, cx - r * 0.98, headY - 2);
  ctx.closePath();

  ctx.fillStyle = headBase;
  ctx.fill();

  // Cel-shading no rosto/cabeça
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(11,12,18,0.24)';
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.2, headY - r * 1.2);
  ctx.lineTo(cx - r * 0.05, headY - r * 1.2);
  ctx.quadraticCurveTo(cx - r * 0.28, headY, cx - r * 0.08, headY + r * 1.2);
  ctx.lineTo(cx - r * 1.2, headY + r * 1.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.36, headY - r * 0.48, r * 0.34, r * 0.18, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Detalhes específicos da cabeça por personagem
  if (s.id === 'batman') {
    ctx.fillStyle = s.c1;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 12);
    ctx.lineTo(-11, headY - 43);
    ctx.lineTo(-2, headY - 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, headY - 12);
    ctx.lineTo(12, headY - 43);
    ctx.lineTo(3, headY - 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Maxilar exposto
    ctx.fillStyle = s.skin;
    ctx.beginPath();
    ctx.moveTo(-2, headY + 3);
    ctx.lineTo(cx + r * 0.85, headY + 3);
    ctx.lineTo(cx + r * 0.62, headY + r * 0.86);
    ctx.lineTo(-2, headY + r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (s.id === 'wolverine') {
    // Abas pretas pontudas laterais na máscara amarela + maxilar exposto
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 4);
    ctx.lineTo(-27, headY - 36);
    ctx.lineTo(1, headY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, headY - 4);
    ctx.lineTo(27, headY - 36);
    ctx.lineTo(4, headY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = s.skin;
    ctx.beginPath();
    ctx.moveTo(-1, headY + 3);
    ctx.lineTo(cx + r * 0.84, headY + 3);
    ctx.lineTo(cx + r * 0.62, headY + r * 0.86);
    ctx.lineTo(-1, headY + r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (s.id === 'wonderwoman') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-4, headY - 4, r + 2, Math.PI * 0.78, Math.PI * 1.92);
    ctx.lineTo(-r * 0.95, headY + 20);
    ctx.closePath();
    ctx.fill();
    // Tiara dourada com ponta central e estrela vermelha
    ctx.fillStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r + 5, headY - 10);
    ctx.lineTo(cx + 6, headY - 19);
    ctx.lineTo(cx + r * 0.88, headY - 10);
    ctx.lineTo(cx + r * 0.88, headY - 5);
    ctx.lineTo(-r + 5, headY - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cx + 6, headY - 16);
    ctx.lineTo(cx + 9, headY - 11);
    ctx.lineTo(cx + 6, headY - 7);
    ctx.lineTo(cx + 3, headY - 11);
    ctx.closePath();
    ctx.fill();
  } else if (s.id === 'superman') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx, headY - 8, r - 1, Math.PI * 0.92, Math.PI * 2.04);
    ctx.fill();
    // Cacho clássico em "S" na testa
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx + 10, headY - 12, 5, -0.3, Math.PI * 1.25);
    ctx.stroke();
  } else if (s.id === 'spiderman') {
    // Linhas de teia nítidas na máscara
    ctx.strokeStyle = 'rgba(11,12,18,0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + 8, headY - r);
    ctx.lineTo(cx + 8, headY + r * 0.9);
    ctx.moveTo(cx - r * 0.85, headY - 3);
    ctx.lineTo(cx + r * 0.92, headY - 3);
    ctx.moveTo(cx - r * 0.5, headY - r * 0.72);
    ctx.lineTo(cx + r * 0.72, headY + r * 0.55);
    ctx.moveTo(cx - r * 0.55, headY + r * 0.45);
    ctx.lineTo(cx + r * 0.72, headY - r * 0.65);
    ctx.stroke();
  } else if (s.id === 'ironman') {
    // Placas metálicas douradas e linhas do capacete
    ctx.fillStyle = '#facc15';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-2, headY - 14);
    ctx.lineTo(cx + r * 0.82, headY - 12);
    ctx.lineTo(cx + r * 0.74, headY + r * 0.75);
    ctx.lineTo(2, headY + r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, headY + 8);
    ctx.lineTo(cx + r * 0.65, headY + 8);
    ctx.stroke();
  } else if (s.id === 'flash') {
    // Asinhas douradas de raio no capacete
    ctx.fillStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 4);
    ctx.lineTo(-38, headY - 16);
    ctx.lineTo(-16, headY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11, headY + 6);
    ctx.lineTo(-34, headY + 3);
    ctx.lineTo(-14, headY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.skin;
    ctx.beginPath();
    ctx.moveTo(2, headY + 2);
    ctx.lineTo(cx + r * 0.82, headY + 2);
    ctx.lineTo(cx + r * 0.58, headY + r * 0.82);
    ctx.lineTo(2, headY + r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'greenlantern') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx, headY - 9, r - 1, Math.PI, 0);
    ctx.fill();
    // Máscara verde definida
    ctx.fillStyle = '#16a34a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, headY - 11);
    ctx.lineTo(cx + r * 0.88, headY - 10);
    ctx.lineTo(cx + r * 0.82, headY);
    ctx.lineTo(cx + 6, headY - 2);
    ctx.lineTo(-2, headY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'thor') {
    // Cabelo loiro esvoaçante sob o elmo alado metálico
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx - 2, headY - 5, r + 2, Math.PI * 0.85, Math.PI * 2.02);
    ctx.lineTo(-9, headY + 20);
    ctx.lineTo(-20, headY + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Elmo metálico prateado
    ctx.fillStyle = '#cbd5e1';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, headY - 7, r - 1, Math.PI * 0.98, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Asas laterais metálicas do elmo
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-14, headY - 11);
    ctx.lineTo(-26, headY - 32);
    ctx.lineTo(-5, headY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, headY - 13);
    ctx.lineTo(20, headY - 32);
    ctx.lineTo(17, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'hulk') {
    // Cabelo preto despenteado estilo gibi
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(cx - r, headY - 4);
    ctx.lineTo(cx - r * 0.85, headY - r * 1.15);
    ctx.lineTo(cx - r * 0.35, headY - r * 0.88);
    ctx.lineTo(cx - r * 0.05, headY - r * 1.25);
    ctx.lineTo(cx + r * 0.35, headY - r * 0.92);
    ctx.lineTo(cx + r * 0.72, headY - r * 1.15);
    ctx.lineTo(cx + r * 0.95, headY - 6);
    ctx.lineTo(cx + r * 0.55, headY - 11);
    ctx.lineTo(cx - r * 0.2, headY - 9);
    ctx.closePath();
    ctx.fill();
  } else if (s.id === 'thanos') {
    // Elmo dourado com faixa frontal + 3 sulcos característicos no queixo
    ctx.fillStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, headY - 7, r + 1, Math.PI * 0.96, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx + 3, headY - r - 3, 6, 13);
    ctx.strokeRect(cx + 3, headY - r - 3, 6, 13);
    ctx.strokeStyle = 'rgba(11,12,18,0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(6, headY + 11);
    ctx.lineTo(6, headY + 20);
    ctx.moveTo(11, headY + 11);
    ctx.lineTo(11, headY + 21);
    ctx.moveTo(16, headY + 11);
    ctx.lineTo(16, headY + 19);
    ctx.stroke();
  } else if (s.id === 'darkseid') {
    // Elmo azul-escuro geométrico + rachaduras de pele cinza-pedra
    ctx.fillStyle = '#1e3a8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, headY - 6, r + 1, Math.PI * 0.82, Math.PI * 2.08);
    ctx.lineTo(cx + r * 0.85, headY - 12);
    ctx.lineTo(cx - r * 0.35, headY - 12);
    ctx.lineTo(cx - r * 0.85, headY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rachaduras sutis de gibi na pele cinza-pedra
    ctx.strokeStyle = 'rgba(11,12,18,0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, headY + 2);
    ctx.lineTo(4, headY + 6);
    ctx.lineTo(1, headY + 11);
    ctx.moveTo(15, headY + 3);
    ctx.lineTo(18, headY + 7);
    ctx.stroke();
  }

  // Expressão facial reativa (olhos, sobrancelhas e boca)
  const eyeColor =
    expr === 'super'
      ? (s.id === 'greenlantern' ? '#4ade80' : s.id === 'thor' ? '#bae6fd' : s.id === 'darkseid' ? '#ef4444' : '#fef08a')
      : s.id === 'darkseid'
      ? '#ef4444'
      : s.id === 'ironman'
      ? '#38bdf8'
      : s.id === 'thanos'
      ? '#fde047'
      : '#ffffff';

  const ex = 9;
  const ey = headY - 6;

  // Brilho leve por camadas nos olhos (Darkseid Ômega / Iron Man / Super)
  if (s.id === 'darkseid' || s.id === 'ironman' || expr === 'super') {
    ctx.save();
    ctx.fillStyle = s.id === 'darkseid' ? '#ef4444' : s.id === 'ironman' ? '#38bdf8' : eyeColor;
    ctx.globalAlpha = s.id === 'darkseid' ? 0.38 : 0.28;
    ctx.beginPath();
    ctx.ellipse(ex + 6, ey + 1, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (s.id === 'darkseid') {
      // Rastro sutil Ômega nos olhos vermelhos
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(ex + 10, ey + 1);
      ctx.lineTo(ex + 22, ey - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Olho
  ctx.save();
  ctx.fillStyle = eyeColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = s.id === 'spiderman' ? 3.2 : 2.2;
  if (expr === 'hurt') {
    // Olho apertado de dor (><)
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - 2, ey - 3);
    ctx.lineTo(ex + 9, ey + 1);
    ctx.lineTo(ex - 2, ey + 5);
    ctx.stroke();
  } else if (expr === 'dizzy') {
    ctx.beginPath();
    ctx.arc(ex + 5, ey + 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex + 6, ey + 1, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.id === 'spiderman') {
    // Lente branca grande e expressiva com contorno preto grosso
    const lensH = expr === 'super' ? 11 : expr === 'attack' || expr === 'block' ? 7 : 9;
    ctx.beginPath();
    ctx.moveTo(ex - 3, ey - lensH * 0.55);
    ctx.quadraticCurveTo(ex + 8, ey - lensH * 0.85, ex + 14, ey - 1);
    ctx.quadraticCurveTo(ex + 10, ey + lensH * 0.65, ex - 2, ey + lensH * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const eyeH = expr === 'super' ? 8 : expr === 'attack' || expr === 'block' ? 5 : 6;
    const tilt = expr === 'attack' || expr === 'super' ? 2.5 : expr === 'win' ? -1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(ex - 1, ey - eyeH * 0.4 - tilt);
    ctx.lineTo(ex + 12, ey - eyeH * 0.4 + tilt);
    ctx.lineTo(ex + 11, ey + eyeH * 0.6 + 1);
    ctx.lineTo(ex, ey + eyeH * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Sobrancelha expressiva (para quem não tem viseira rígida fechada)
  if (s.id !== 'spiderman' && s.id !== 'ironman') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = s.id === 'hulk' || s.id === 'darkseid' ? 4 : 2.8;
    ctx.beginPath();
    if (expr === 'win') {
      ctx.moveTo(ex - 2, ey - 6);
      ctx.quadraticCurveTo(ex + 6, ey - 10, ex + 13, ey - 6);
    } else if (expr === 'hurt' || expr === 'dizzy') {
      ctx.moveTo(ex - 2, ey - 5);
      ctx.lineTo(ex + 12, ey - 9);
    } else if (expr === 'attack' || expr === 'super' || expr === 'block') {
      ctx.moveTo(ex - 3, ey - 9);
      ctx.lineTo(ex + 13, ey - 3);
    } else {
      ctx.moveTo(ex - 2, ey - 7);
      ctx.lineTo(ex + 12, ey - 5);
    }
    ctx.stroke();
  }

  // Boca expressiva (somente personagens sem máscara cobrindo a boca)
  if (s.id !== 'spiderman' && s.id !== 'ironman') {
    const mx = 7;
    const my = headY + 9;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    if (expr === 'super' || (expr === 'attack' && (s.id === 'hulk' || s.id === 'wolverine'))) {
      // Grito de batalha
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.roundRect(mx, my - 2, 12, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx + 1.5, my - 1, 9, 2.5);
    } else if (expr === 'attack' || expr === 'block') {
      // Dentes cerrados
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx, my - 1, 11, 4.5);
      ctx.strokeRect(mx, my - 1, 11, 4.5);
    } else if (expr === 'hurt') {
      // Careta de dor
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(mx + 6, my + 2, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'dizzy') {
      ctx.beginPath();
      ctx.moveTo(mx, my + 2);
      ctx.quadraticCurveTo(mx + 3, my - 2, mx + 6, my + 2);
      ctx.quadraticCurveTo(mx + 9, my + 5, mx + 12, my + 1);
      ctx.stroke();
    } else if (expr === 'win') {
      // Sorriso confiante
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx + 6, my + 6, mx + 13, my - 1);
      ctx.stroke();
    } else {
      // Expressão focada/firme
      ctx.beginPath();
      ctx.moveTo(mx + 1, my + 1);
      ctx.lineTo(mx + 11, my);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.restore();
}
