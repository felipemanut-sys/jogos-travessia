import { W, H, MAX_SUPER, MAX_STUN, clamp } from '../constants.js';
import { game } from '../state.js';
import { drawPortrait, drawSpeechBubble } from './fighters.js';

function drawSpeedLines(ctx, color, count = 24, alpha = 0.38) {
  const cx = W * 0.5;
  const cy = H * 0.5;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (performance.now() * 0.002);
    const spread = 0.032 + (i % 3) * 0.014;
    const innerR = 230 + (i % 4) * 38;
    const outerR = 920;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
    ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawHUD(ctx) {
  const [f1, f2] = game.fighters;
  if (!f1 || !f2) return;

  const drawBar = (f, left) => {
    const px = left ? 22 : W - 86;
    drawPortrait(ctx, f.spec.id, px, 18, 64);
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, 18, 64, 64);

    const bx = left ? 96 : W - 96 - 470;
    const bw = 470;
    const by = 26;
    const bh = 30;
    ctx.fillStyle = '#0b0c12';
    ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(bx, by, bw, bh);

    const dispW = bw * clamp(f.displayHp / f.maxHp, 0, 1);
    const hpW = bw * clamp(f.hp / f.maxHp, 0, 1);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(left ? bx : bx + bw - dispW, by, dispW, bh);
    ctx.fillStyle = f.hp / f.maxHp < 0.25 ? '#f97316' : '#ffd21f';
    ctx.fillRect(left ? bx : bx + bw - hpW, by, hpW, bh);

    // Alerta de PERIGO! (< 25% de HP)
    if (f.hp > 0 && f.hp / f.maxHp < 0.25) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
      ctx.save();
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 8 + pulse * 18;
      ctx.strokeStyle = `rgba(239,68,68,${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(bx - 4, by - 4, bw + 8, bh + 8);
      ctx.restore();
      ctx.save();
      ctx.font = '18px Bangers, Impact, sans-serif';
      ctx.textAlign = left ? 'right' : 'left';
      ctx.fillStyle = `rgba(252,165,165,${0.6 + pulse * 0.4})`;
      ctx.fillText('PERIGO!', left ? bx + bw : bx, by + 43);
      ctx.restore();
    }

    // Barra de Tontura (Dizzy)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx, by + 35, 180, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx, by + 35, 180 * (f.stun / MAX_STUN), 9);

    // Nome e bolinhas de Round
    ctx.font = '26px Bangers, Impact, sans-serif';
    ctx.textAlign = left ? 'left' : 'right';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b0c12';
    const nx = left ? bx : bx + bw;
    ctx.strokeText(f.spec.name, nx, by + 68);
    ctx.fillStyle = '#fff';
    ctx.fillText(f.spec.name, nx, by + 68);

    for (let i = 0; i < 2; i++) {
      const rx = left ? bx + bw - 14 - i * 24 : bx + 14 + i * 24;
      ctx.fillStyle = i < f.wins ? '#ffd21f' : '#1e293b';
      ctx.beginPath();
      ctx.arc(rx, by + 56, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Barra de Super no rodapé
    const sx = left ? 36 : W - 36 - 340;
    const sy = H - 46;
    const sw = 340;
    const sh = 22;
    ctx.fillStyle = '#0b0c12';
    ctx.fillRect(sx - 3, sy - 3, sw + 6, sh + 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx, sy, sw, sh);
    const spW = sw * (f.superMeter / MAX_SUPER);
    ctx.fillStyle = f.superMeter >= MAX_SUPER ? '#facc15' : '#38bdf8';
    ctx.fillRect(left ? sx : sx + sw - spW, sy, spW, sh);
    ctx.font = '18px Bangers, Impact, sans-serif';
    ctx.textAlign = left ? 'left' : 'right';
    ctx.fillStyle = f.superMeter >= MAX_SUPER ? '#ffd21f' : '#fff';
    ctx.fillText(
      f.superMeter >= MAX_SUPER ? `SUPER PRONTO: ${f.spec.superName}!` : 'SUPER',
      left ? sx : sx + sw,
      sy - 6
    );

    // Contador de Combos HQ
    if (f.comboCount >= 2) {
      const cx = left ? 110 : W - 110;
      ctx.save();
      ctx.translate(cx, 175);
      ctx.rotate(left ? -0.08 : 0.08);
      ctx.font = '46px Bangers, Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0b0c12';
      ctx.strokeText(`${f.comboCount} HITS!`, 0, 0);
      ctx.fillStyle = '#ffd21f';
      ctx.fillText(`${f.comboCount} HITS!`, 0, 0);
      ctx.font = 'bold 16px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${f.comboDamage} DANO`, 0, 22);
      ctx.restore();
    }
  };

  drawBar(f1, true);
  drawBar(f2, false);

  // Relógio central
  ctx.fillStyle = '#1b1f33';
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 44, 16, 88, 66, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = '48px Bangers, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = game.timer <= 15 ? '#ef4444' : '#ffd21f';
  ctx.fillText(String(Math.ceil(game.timer)).padStart(2, '0'), W / 2, 66);

  if (game.arcade.active) {
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`TORNEIO ${game.arcade.stageIdx + 1}/4 • ${game.arcade.score.toLocaleString('pt-BR')} PTS`, W / 2, 102);
  }

  // Balões de fala HQ
  if (game.introBubbles) {
    drawSpeechBubble(ctx, f1.x, f1.y, game.introBubbles[0]);
    drawSpeechBubble(ctx, f2.x, f2.y, game.introBubbles[1]);
  }
  if (game.victoryBubble) {
    drawSpeechBubble(ctx, game.victoryBubble.fighter.x, game.victoryBubble.fighter.y, game.victoryBubble.text);
  }

  // Speed lines no instante de K.O.
  if (game.koFlash > 0) {
    drawSpeedLines(ctx, '#ffd21f', 26, Math.min(0.55, game.koFlash * 1.1));
  }

  // Faixa de Super Golpe + Speed Lines
  if (game.superFlash) {
    const sf = game.superFlash.fighter;
    ctx.save();
    ctx.fillStyle = 'rgba(11,12,18,0.68)';
    ctx.fillRect(0, 0, W, H);
    drawSpeedLines(ctx, '#ffffff', 28, 0.34);
    ctx.fillStyle = '#ffd21f';
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 260);
    ctx.lineTo(W, 210);
    ctx.lineTo(W, 390);
    ctx.lineTo(0, 440);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawPortrait(ctx, sf.spec.id, 130, 275, 110);
    ctx.font = '68px Bangers, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(`${sf.spec.superName}!`, W / 2 + 50, 345);
    ctx.fillStyle = '#e52521';
    ctx.fillText(`${sf.spec.superName}!`, W / 2 + 50, 345);
    ctx.restore();
  }

  // Banner central (ROUND / LUTEM / K.O.)
  if (game.bannerText) {
    ctx.save();
    ctx.font = '92px Bangers, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0b0c12';
    ctx.strokeText(game.bannerText, W / 2, 310);
    ctx.fillStyle = '#ffd21f';
    ctx.fillText(game.bannerText, W / 2, 310);
    if (game.bannerSub) {
      ctx.font = '34px Bangers, Impact, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(game.bannerSub, W / 2, 360);
      ctx.fillStyle = '#fff';
      ctx.fillText(game.bannerSub, W / 2, 360);
    }
    ctx.restore();
  }
}
