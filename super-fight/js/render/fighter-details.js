import { INK } from './fighter-hq.js';

// Brilho leve por camadas semi-transparentes (alta performance no mobile)
export function drawSoftGlow(ctx, x, y, r, color, coreColor = '#ffffff', alpha = 0.34) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha * 0.55;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (coreColor) {
    ctx.fillStyle = coreColor;
    ctx.globalAlpha = Math.min(1, alpha * 2.2);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Ombreiras especiais por personagem
export function drawShoulderArmor(ctx, s, x, y, r, isFront) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';

  if (s.id === 'wolverine') {
    // Ombreiras azuis pontudas
    ctx.fillStyle = s.c2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.9, y - r * 0.45);
    ctx.lineTo(x + r * 0.95, y - r * 0.85);
    ctx.lineTo(x + r * 1.15, y + r * 0.2);
    ctx.lineTo(x - r * 0.65, y + r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x - r * 0.3, y - r * 0.55, r * 0.9, r * 0.25);
    ctx.stroke();
  } else if (s.id === 'thanos') {
    // Ombreiras douradas largas de armadura
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(x - r * 1.15, y - r * 0.65);
    ctx.quadraticCurveTo(x, y - r * 1.35, x + r * 1.35, y - r * 0.55);
    ctx.lineTo(x + r * 1.1, y + r * 0.45);
    ctx.lineTo(x - r * 1.0, y + r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.2, y - r * 0.55, r * 0.6, r * 0.22, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'darkseid') {
    // Ombreiras geométricas azul-escuras
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(x - r * 1.1, y - r * 0.5);
    ctx.lineTo(x - r * 0.3, y - r * 1.15);
    ctx.lineTo(x + r * 1.2, y - r * 0.75);
    ctx.lineTo(x + r * 1.05, y + r * 0.4);
    ctx.lineTo(x - r * 0.95, y + r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.3);
    ctx.lineTo(x + r * 0.8, y - r * 0.3);
    ctx.stroke();
  } else if (s.id === 'ironman') {
    // Placa metálica vermelha/dourada no ombro
    ctx.fillStyle = isFront ? '#b91c1c' : '#991b1b';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.06, Math.PI * 0.9, Math.PI * 2.15);
    ctx.lineTo(x + r * 0.75, y + r * 0.45);
    ctx.lineTo(x - r * 0.75, y + r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y + r * 0.15);
    ctx.lineTo(x + r * 0.6, y + r * 0.15);
    ctx.stroke();
  }
  ctx.restore();
}

// Acabamentos exclusivos no tronco e cintura por personagem
export function drawTorsoDetails(ctx, s, bp, torsoTopY, hipY, f) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';

  if (s.id === 'batman') {
    // Cinto de utilidades dourado com cápsulas detalhadas
    ctx.fillStyle = '#eab308';
    ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      const cx = i * 8.5 - 3;
      ctx.fillRect(cx, hipY - 7, 6.5, 11);
      ctx.strokeRect(cx, hipY - 7, 6.5, 11);
    }
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-4, hipY - 6, 9, 9);
    ctx.strokeRect(-4, hipY - 6, 9, 9);
  } else if (s.id === 'wonderwoman') {
    // Saia/armadura azul com estrelas brancas
    ctx.fillStyle = '#1e40af';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-bp.hipW - 3, hipY - 2);
    ctx.lineTo(bp.hipW + 3, hipY - 2);
    ctx.lineTo(bp.hipW + 9, hipY + 26);
    ctx.lineTo(8, hipY + 20);
    ctx.lineTo(0, hipY + 27);
    ctx.lineTo(-10, hipY + 20);
    ctx.lineTo(-bp.hipW - 8, hipY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Estrelas brancas na saia
    ctx.fillStyle = '#ffffff';
    for (const [sx, sy] of [[-12, hipY + 11], [2, hipY + 13], [14, hipY + 11]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Laço dourado enrolado preso à cintura (quando não está arremessando)
    const throwingLasso = f.state === 'attack' && f.attack && f.attack.pull;
    if (!throwingLasso) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(-bp.hipW + 1, hipY + 8, 6.5, 10, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  } else if (s.id === 'flash') {
    // Cinto em formato de raio dourado
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-bp.waist, hipY - 5);
    ctx.lineTo(-4, hipY - 5);
    ctx.lineTo(2, hipY + 2);
    ctx.lineTo(8, hipY - 5);
    ctx.lineTo(bp.waist, hipY - 5);
    ctx.stroke();
  } else if (s.id === 'spiderman') {
    // Linhas de teia no peito vermelho
    ctx.strokeStyle = 'rgba(11,12,18,0.45)';
    ctx.lineWidth = 1.5;
    const cx = 4;
    const cy = torsoTopY + 24;
    ctx.beginPath();
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 24, cy + Math.sin(ang) * 22);
    }
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.id === 'wolverine') {
    // Listras pretas laterais clássicas no tronco amarelo
    ctx.fillStyle = INK;
    for (let i = 0; i < 3; i++) {
      const sy = torsoTopY + 18 + i * 13;
      ctx.beginPath();
      ctx.moveTo(-bp.chestW + 2, sy);
      ctx.lineTo(-bp.chestW + 17, sy + 3);
      ctx.lineTo(-bp.chestW + 4, sy + 7);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(bp.chestW - 2, sy);
      ctx.lineTo(bp.chestW - 17, sy + 3);
      ctx.lineTo(bp.chestW - 4, sy + 7);
      ctx.closePath();
      ctx.fill();
    }
  } else if (s.id === 'ironman') {
    // Placas metálicas douradas/vermelhas e linhas de divisão no tronco
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-bp.chestW * 0.72, torsoTopY + 12);
    ctx.lineTo(-4, torsoTopY + 24);
    ctx.lineTo(-bp.waist * 0.85, hipY - 8);
    ctx.moveTo(bp.chestW * 0.72, torsoTopY + 12);
    ctx.lineTo(14, torsoTopY + 24);
    ctx.lineTo(bp.waist * 0.85, hipY - 8);
    ctx.stroke();

    // Abdômen metálico dourado
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-bp.waist * 0.58, hipY - 24, bp.waist * 1.18, 14);
    ctx.strokeRect(-bp.waist * 0.58, hipY - 24, bp.waist * 1.18, 14);

    // Brilho azul no reator Arc
    drawSoftGlow(ctx, 6, torsoTopY + 24, 12, '#38bdf8', '#e0f2fe', 0.42);
  } else if (s.id === 'hulk') {
    // Marcas fortes de musculatura/abdominais em nanquim
    ctx.strokeStyle = 'rgba(11,12,18,0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, torsoTopY + 46);
    ctx.lineTo(20, torsoTopY + 46);
    ctx.moveTo(-12, torsoTopY + 58);
    ctx.lineTo(18, torsoTopY + 58);
    ctx.moveTo(3, torsoTopY + 38);
    ctx.lineTo(3, hipY - 10);
    ctx.stroke();

    // Barra rasgada do calção roxo com costura/dobra
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-bp.hipW - 4, hipY + 18);
    ctx.lineTo(-14, hipY + 11);
    ctx.lineTo(-4, hipY + 20);
    ctx.lineTo(8, hipY + 11);
    ctx.lineTo(18, hipY + 20);
    ctx.lineTo(bp.hipW + 4, hipY + 15);
    ctx.stroke();
  } else if (s.id === 'thanos') {
    // Peitoral dourado da armadura do Titã
    ctx.fillStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bp.chestW * 0.85, torsoTopY + 4);
    ctx.lineTo(bp.chestW * 0.85, torsoTopY + 4);
    ctx.lineTo(bp.waist * 0.72, torsoTopY + 42);
    ctx.lineTo(2, torsoTopY + 50);
    ctx.lineTo(-bp.waist * 0.72, torsoTopY + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(-8, torsoTopY + 18, 20, 12);
    ctx.strokeRect(-8, torsoTopY + 18, 20, 12);
  } else if (s.id === 'darkseid') {
    // Armadura geométrica azul-escura com linhas de placa
    ctx.fillStyle = '#1e3a8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bp.chestW * 0.82, torsoTopY + 6);
    ctx.lineTo(bp.chestW * 0.82, torsoTopY + 6);
    ctx.lineTo(bp.waist * 0.9, hipY - 8);
    ctx.lineTo(-bp.waist * 0.9, hipY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, torsoTopY + 14);
    ctx.lineTo(20, torsoTopY + 14);
    ctx.lineTo(4, torsoTopY + 46);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

// Detalhes exclusivos nas botas (recorte em V do Superman, raios do Flash, placas Iron Man)
export function drawBootDetails(ctx, s, kx, ky, fx, fy, calfW) {
  const dx = fx - kx;
  const dy = fy - ky;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = kx + dx * 0.24;
  const cy = ky + dy * 0.24;
  const hw = calfW * 0.56;

  ctx.save();
  if (s.id === 'superman') {
    // Recorte em "V" clássico nas botas vermelhas
    ctx.fillStyle = s.c1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - nx * hw * 0.55, cy - ny * hw * 0.55);
    ctx.lineTo(cx + nx * hw * 0.55, cy + ny * hw * 0.55);
    ctx.lineTo(cx + dx * 0.16, cy + dy * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'flash') {
    // Asinha/raio dourado no cano da bota
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - nx * hw, cy - ny * hw);
    ctx.lineTo(cx - nx * hw * 1.9 - dx * 0.12, cy - ny * hw * 1.9 - dy * 0.12);
    ctx.lineTo(cx - nx * hw * 0.8 + dx * 0.14, cy - ny * hw * 0.8 + dy * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.id === 'wonderwoman') {
    // Friso dourado no topo da bota vermelha
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - nx * hw, cy - ny * hw);
    ctx.lineTo(cx + nx * hw, cy + ny * hw);
    ctx.stroke();
  } else if (s.id === 'ironman') {
    // Divisória metálica dourada na canela
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - nx * hw * 0.85, cy - ny * hw * 0.85);
    ctx.lineTo(cx + nx * hw * 0.85, cy + ny * hw * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

// Acabamentos exclusivos nos antebraços, mãos e armas
export function drawForearmDetails(ctx, s, elbX, elbY, fistX, fistY, f, atkPhase, isFront) {
  const dx = fistX - elbX;
  const dy = fistY - elbY;
  const ang = Math.atan2(dy, dx);
  const len = Math.hypot(dx, dy) || 1;
  const mx = (elbX + fistX) * 0.5;
  const my = (elbY + fistY) * 0.5;
  const isAttacking = f.state === 'attack' && atkPhase !== 'none';

  ctx.save();
  if (s.id === 'batman') {
    // 3 barbatanas pretas nos antebraços
    ctx.translate(mx, my);
    ctx.rotate(ang);
    ctx.fillStyle = '#0b0c12';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    for (let i = -1; i <= 1; i++) {
      const fx = i * 7;
      ctx.beginPath();
      ctx.moveTo(fx - 3, 5);
      ctx.lineTo(fx - 7, 14);
      ctx.lineTo(fx + 3, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (s.id === 'wonderwoman') {
    // Braceletes metálicos prateados com brilho
    ctx.translate(elbX + dx * 0.62, elbY + dy * 0.62);
    ctx.rotate(ang);
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fillRect(-8, -7, 15, 14);
    ctx.strokeRect(-8, -7, 15, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -5, 10, 3.5);
  } else if (s.id === 'greenlantern') {
    // Anel brilhante + aura esmeralda leve nas mãos durante ataques
    if (isFront) {
      drawSoftGlow(ctx, fistX + 3, fistY, isAttacking ? 16 : 9, '#22c55e', '#dcfce7', isAttacking ? 0.52 : 0.36);
    } else if (isAttacking) {
      drawSoftGlow(ctx, fistX, fistY, 11, '#22c55e', '#dcfce7', 0.32);
    }
  } else if (s.id === 'ironman') {
    // Linha de armadura no antebraço + brilho de plasma azul na palma
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 4, my - 5);
    ctx.lineTo(mx + 4, my + 5);
    ctx.stroke();
    drawSoftGlow(ctx, fistX + 2, fistY, isAttacking ? 14 : 8, '#38bdf8', '#e0f2fe', isAttacking ? 0.5 : 0.32);
  } else if (s.id === 'wolverine' && isFront) {
    // 3 garras metálicas com brilho saindo do punho (sempre visíveis, maiores no ataque)
    const clawLen = isAttacking ? 38 : 24;
    ctx.translate(fistX, fistY);
    ctx.rotate(isAttacking ? 0 : -0.35);
    for (let g = -1; g <= 1; g++) {
      const cy = g * 5.5;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(4, cy);
      ctx.lineTo(4 + clawLen, cy - 2);
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(4, cy);
      ctx.lineTo(4 + clawLen, cy - 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(10, cy - 1);
      ctx.lineTo(2 + clawLen, cy - 2.5);
      ctx.stroke();
    }
  } else if (s.id === 'thor' && isFront) {
    // Martelo Mjolnir detalhado com cabo, alça e faíscas elétricas nos ataques
    ctx.translate(fistX, fistY);
    if (!isAttacking && f.state !== 'win') ctx.rotate(Math.PI * 0.5);
    else if (f.state === 'win') ctx.rotate(-Math.PI * 0.5);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    // Alça de couro + cabo envolto
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-10, -4, 38, 8);
    ctx.strokeRect(-10, -4, 38, 8);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.8;
    for (let w = -4; w <= 20; w += 6) {
      ctx.beginPath();
      ctx.moveTo(w, -4);
      ctx.lineTo(w + 3, 4);
      ctx.stroke();
    }
    // Cabeça metálica chanfrada do Mjolnir
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(26, -15);
    ctx.lineTo(50, -15);
    ctx.lineTo(54, -10);
    ctx.lineTo(54, 10);
    ctx.lineTo(50, 15);
    ctx.lineTo(26, 15);
    ctx.lineTo(22, 10);
    ctx.lineTo(22, -10);
    ctx.closePath();
    ctx.fill();
    // Cel-shading metálico no martelo
    ctx.fillStyle = 'rgba(11,12,18,0.22)';
    ctx.fillRect(23, 2, 30, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(27, -12, 22, 5);
    ctx.stroke();

    // Faíscas elétricas azul-claras ao atacar
    if (isAttacking) {
      drawSoftGlow(ctx, 38, 0, 18, '#38bdf8', '#e0f2fe', 0.34);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.4;
      const pulse = Math.sin(f.animT * 36) * 5;
      ctx.beginPath();
      ctx.moveTo(26, -16);
      ctx.lineTo(36, -25 + pulse);
      ctx.lineTo(48, -17);
      ctx.moveTo(28, 16);
      ctx.lineTo(40, 26 - pulse);
      ctx.lineTo(50, 16);
      ctx.stroke();
    }
  } else if (s.id === 'thanos' && isFront) {
    // Manopla do Infinito dourada com as 6 Joias coloridas brilhando
    ctx.translate(fistX, fistY);
    ctx.rotate(ang);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-22, -12, 26, 24, 5);
    ctx.fill();
    ctx.stroke();

    // As 6 Joias do Infinito
    const stones = [
      [-10, -7, '#a855f7'], // Poder
      [-3, -7, '#3b82f6'],  // Espaço
      [3, -4, '#ef4444'],   // Realidade
      [-10, 5, '#f97316'],  // Alma
      [-3, 7, '#22c55e'],   // Tempo
      [-14, 0, '#fef08a']   // Mente
    ];
    for (const [gx, gy, gcol] of stones) {
      drawSoftGlow(ctx, gx, gy, 4.2, gcol, '#ffffff', 0.45);
      ctx.fillStyle = gcol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (s.id === 'hulk') {
    // Marcas de músculo/veia nos braços
    ctx.strokeStyle = 'rgba(11,12,18,0.48)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(elbX + dx * 0.15, elbY + dy * 0.15);
    ctx.lineTo(elbX + dx * 0.65, elbY + dy * 0.65 - 3);
    ctx.stroke();
  } else if (s.id === 'darkseid' && len > 12) {
    // Rachaduras sutis de pedra nos braços
    ctx.strokeStyle = 'rgba(11,12,18,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mx - 4, my - 4);
    ctx.lineTo(mx, my + 1);
    ctx.lineTo(mx + 4, my - 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Linhas cinéticas de velocidade para o Flash ao correr ou atacar
export function drawSpeedTrails(ctx, f, bp, shoulderY, hipY, atkPhase) {
  if (f.spec.id !== 'flash') return;
  const fastRun = f.state === 'walk' || Math.abs(f.vx) > 180;
  const activeAtk = f.state === 'attack' && atkPhase === 'active';
  if (!fastRun && !activeAtk) return;

  ctx.save();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = activeAtk ? 3.5 : 2.5;
  ctx.globalAlpha = activeAtk ? 0.72 : 0.48;
  const base = -bp.shoulder - 8;
  const shift = (f.animT * 90) % 24;
  for (let i = 0; i < 4; i++) {
    const y = shoulderY - 8 + i * ((hipY - shoulderY + 34) / 3);
    const len = (activeAtk ? 44 : 30) + (i % 2) * 14;
    const x0 = base - (i * 7 + shift * 0.4);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 - len * 0.5, y - 4);
    ctx.lineTo(x0 - len * 0.42, y + 3);
    ctx.lineTo(x0 - len, y);
    ctx.stroke();
  }
  ctx.restore();
}
