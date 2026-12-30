import { W, H, MAX_SUPER, MAX_STUN, clamp } from '../constants.js';
import { game } from '../state.js';
import { drawPortrait, drawSpeechBubble } from './fighters.js';
import { getSpecialCallout } from '../data/comic-callouts.js';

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
    drawPortrait(ctx, f.spec.id, px, 18, 64, !!f.spec.isAlt);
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

    const trailVal = f.trailHp ?? f.displayHp;
    const dispW = bw * clamp(trailVal / f.maxHp, 0, 1);
    const hpW = bw * clamp(f.hp / f.maxHp, 0, 1);
    const isFury = f.hp > 0 && f.hp / f.maxHp <= 0.25;
    if (dispW > hpW) {
      const tx = left ? bx : bx + bw - dispW;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(tx, by, dispW, bh);
      ctx.fillStyle = 'rgba(254, 202, 202, 0.55)';
      ctx.fillRect(tx, by, dispW, 7);
    }
    ctx.fillStyle = isFury ? '#f97316' : '#ffd21f';
    ctx.fillRect(left ? bx : bx + bw - hpW, by, hpW, bh);

    // Alerta de Modo Fúria (<= 25% de HP)
    if (isFury) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
      ctx.save();
      ctx.strokeStyle = `rgba(249, 115, 22, ${(0.28 + pulse * 0.34).toFixed(3)})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(bx - 5, by - 5, bw + 10, bh + 10);
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + pulse * 0.45).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 4, by - 4, bw + 8, bh + 8);
      ctx.font = '18px Bangers, Impact, sans-serif';
      ctx.textAlign = left ? 'right' : 'left';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0b0c12';
      const labelX = left ? bx + bw : bx;
      ctx.strokeText('FÚRIA! +25% SUPER', labelX, by + 44);
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.7 + pulse * 0.3).toFixed(3)})`;
      ctx.fillText('FÚRIA! +25% SUPER', labelX, by + 44);
      ctx.restore();
    }

    // Barras de Tontura (Dizzy) e Guarda (Guard Break)
    const stunW = 148;
    const guardW = 138;
    const stunX = left ? bx : bx + bw - stunW;
    const guardX = left ? bx + stunW + 10 : bx + bw - stunW - 10 - guardW;
    const barY = by + 35;

    ctx.fillStyle = '#0b0c12';
    ctx.fillRect(stunX - 2, barY - 2, stunW + 4, 13);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(stunX, barY, stunW, 9);
    const stunFill = stunW * clamp(f.stun / MAX_STUN, 0, 1);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(left ? stunX : stunX + stunW - stunFill, barY, stunFill, 9);

    const guardPct = clamp((f.guard ?? 100) / 100, 0, 1);
    const guardLow = guardPct < 0.3;
    const gPulse = guardLow ? 0.5 + 0.5 * Math.sin(performance.now() * 0.018) : 0;
    ctx.fillStyle = guardLow && gPulse > 0.5 ? '#ef4444' : '#0b0c12';
    ctx.fillRect(guardX - 2, barY - 2, guardW + 4, 13);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(guardX, barY, guardW, 9);
    const guardFill = guardW * guardPct;
    ctx.fillStyle = guardLow ? (gPulse > 0.5 ? '#ef4444' : '#f97316') : '#38bdf8';
    ctx.fillRect(left ? guardX : guardX + guardW - guardFill, barY, guardFill, 9);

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
  const isTrain = game.mode === 'training';
  ctx.fillStyle = !isTrain && game.timer <= 15 ? '#ef4444' : '#ffd21f';
  ctx.fillText(isTrain ? '∞' : String(Math.ceil(game.timer)).padStart(2, '0'), W / 2, 66);

  if (game.arcade.active) {
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`TORNEIO ${game.arcade.stageIdx + 1}/4 • ${game.arcade.score.toLocaleString('pt-BR')} PTS`, W / 2, 102);
  } else if (game.survival.active) {
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`SOBREVIVÊNCIA • VITÓRIAS: ${game.survival.streak} • LUTA #${game.survival.streak + 1}`, W / 2, 102);
  } else if (isTrain) {
    ctx.font = 'bold 15px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#86efac';
    ctx.fillText(`MODO TREINO • VIDA E SUPER INFINITOS • MELHOR COMBO: ${f1.matchMaxCombo || 0} HITS`, W / 2, 102);
  }

  // Barras cinematográficas finas e balões de fala HQ na entrada do Round 1 (ambos os lutadores)
  if (game.phase === 'intro' && game.round === 1) {
    const walkDur = game.introWalkDur || 0;
    const elapsed = game.introElapsed || 0;
    const barEnv = clamp((game.phaseTimer - 0.35) / 0.35, 0, 1);
    if (barEnv > 0.01 && (walkDur > 0 || game.introBubbles)) {
      const barH = Math.round(20 * barEnv);
      ctx.save();
      ctx.fillStyle = '#0b0c12';
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
      ctx.restore();
    }
    if (game.introBubbles && elapsed >= walkDur * 0.85) {
      const lines = Array.isArray(game.introBubbles) ? game.introBubbles : game.introBubbles.lines;
      if (lines && lines.length >= 2) {
        if (game.phaseTimer > 1.55) {
          drawSpeechBubble(ctx, f1.x, f1.y, lines[0]);
        } else if (game.phaseTimer > 0.5) {
          drawSpeechBubble(ctx, f2.x, f2.y, lines[1]);
        }
      }
    }
    if (game.phaseTimer > 0.52 && (walkDur > 0 || game.introBubbles)) {
      ctx.save();
      ctx.font = 'bold 15px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0b0c12';
      const hint = 'Pressione qualquer tecla ou toque para pular';
      ctx.strokeText(hint, W / 2, H - 28);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillText(hint, W / 2, H - 28);
      ctx.restore();
    }
  }
  if (game.victoryBubble) {
    drawSpeechBubble(ctx, game.victoryBubble.fighter.x, game.victoryBubble.fighter.y, game.victoryBubble.text);
  }

  // Escurecimento HQ da arena durante execução do Finalizador
  if (game.phase === 'finisher' && game.finisher) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 8, 15, 0.48)';
    ctx.fillRect(0, 0, W, H);
    drawSpeedLines(ctx, '#ffd21f', 32, 0.28);
    ctx.restore();
  }

  // Aviso dramático "FINALIZE!" (3 segundos no round decisivo)
  if (game.phase === 'finishWindow' && game.finisher) {
    const fin = game.finisher;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.018);
    const pct = clamp(fin.timer / (fin.maxTimer || 3), 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(11, 12, 18, 0.26)';
    ctx.fillRect(0, 0, W, H);
    drawSpeedLines(ctx, '#ef4444', 24, 0.16 + pulse * 0.14);

    // Faixa central "FINALIZE!"
    const cy = 225;
    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.scale(1 + pulse * 0.06, 1 + pulse * 0.06);
    ctx.rotate(-0.03);
    ctx.font = 'italic 900 104px Bangers, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#0b0c12';
    ctx.fillText('FINALIZE!', 7, 8);
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#0b0c12';
    ctx.strokeText('FINALIZE!', 0, 0);
    ctx.fillStyle = pulse > 0.5 ? '#ffd21f' : '#f97316';
    ctx.fillText('FINALIZE!', 0, 0);
    ctx.restore();

    // Barra de contagem de 3s
    const bw = 340;
    const bh = 16;
    const bx = W / 2 - bw / 2;
    const by = cy + 22;
    ctx.fillStyle = '#0b0c12';
    ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = pct > 0.35 ? '#ffd21f' : '#ef4444';
    ctx.fillRect(bx, by, bw * pct, bh);

    // Dica clara de 1 toque (botão Super / tecla I ou Espaço)
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 260, by + 26, 520, 40, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = 'bold 20px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('1 TOQUE: BOTÃO SUPER  •  TECLA I  •  ESPAÇO', W / 2, by + 53);
    ctx.restore();
  }

  // Flash curto de impacto em alto contraste + Speed lines no K.O.
  if (game.koContrastFlash > 0) {
    const p = clamp(game.koContrastFlash / 0.24, 0, 1);
    ctx.save();
    ctx.fillStyle = p > 0.55 ? `rgba(255, 255, 255, ${(p * 0.78).toFixed(3)})` : `rgba(253, 224, 71, ${(p * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(11, 12, 18, ${(p * 0.45).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 74 * p);
    ctx.lineTo(0, 118 * p);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(W, H);
    ctx.lineTo(W, H - 118 * p);
    ctx.lineTo(0, H - 74 * p);
    ctx.closePath();
    ctx.fill();
    drawSpeedLines(ctx, '#0b0c12', 28, p * 0.55);
    ctx.restore();
  }
  if (game.koFlash > 0) {
    drawSpeedLines(ctx, '#ffd21f', 26, Math.min(0.55, game.koFlash * 1.1));
  }

  // Corte/Faixa diagonal de gibi no Golpe Especial (~0.68s, cor tema e texto proporcional)
  if (game.superFlash) {
    const sf = game.superFlash.fighter;
    const isFin = !!game.superFlash.isFinisher;
    const maxT = game.superFlash.maxTimer || 0.68;
    const p = clamp(1 - game.superFlash.timer / maxT, 0, 1);
    const enter = p < 0.16 ? p / 0.16 : 1;
    const exit = p > 0.84 ? 1 - (p - 0.84) / 0.16 : 1;
    const anim = Math.min(enter, exit);
    const slideX = (1 - enter) * (sf.slot === 0 ? -240 : 240);
    const callout = getSpecialCallout(sf.spec.id);

    ctx.save();
    ctx.globalAlpha = (isFin ? 0.78 : 0.66) * anim;
    ctx.fillStyle = '#0b0c12';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = anim;

    drawSpeedLines(ctx, callout.accent, 30, 0.34 * anim);

    ctx.save();
    ctx.translate(slideX, 0);

    // Faixa diagonal principal com borda preta grossa
    ctx.fillStyle = callout.band;
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-24, 268);
    ctx.lineTo(W + 24, 206);
    ctx.lineTo(W + 24, 384);
    ctx.lineTo(-24, 446);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Friso interno de contraste HQ
    ctx.strokeStyle = callout.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, 282);
    ctx.lineTo(W + 24, 220);
    ctx.moveTo(-24, 432);
    ctx.lineTo(W + 24, 370);
    ctx.stroke();

    // Retrato emoldurado em nanquim
    const px = 96;
    const py = 278;
    const pSize = 112;
    ctx.fillStyle = '#0b0c12';
    ctx.fillRect(px - 6, py - 6, pSize + 12, pSize + 12);
    drawPortrait(ctx, sf.spec.id, px, py, pSize, !!sf.spec.isAlt);
    ctx.strokeStyle = callout.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(px - 2, py - 2, pSize + 4, pSize + 4);

    // Nome do personagem + nome do Golpe Especial com ajuste proporcional para nunca cortar
    const textCenterX = W * 0.5 + 62;
    const maxTextW = W - 290;

    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.font = 'bold 24px "Chakra Petch", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0b0c12';
    const subTxt = isFin ? `${sf.spec.name} • FINALIZADOR HQ!` : `${sf.spec.name} • GOLPE ESPECIAL`;
    ctx.strokeText(subTxt, textCenterX, 292, maxTextW);
    ctx.fillStyle = isFin ? '#ffd21f' : '#ffffff';
    ctx.fillText(subTxt, textCenterX, 292, maxTextW);

    let titleSize = 70;
    ctx.font = `italic 900 ${titleSize}px Bangers, Impact, sans-serif`;
    const measured = ctx.measureText(callout.name).width;
    if (measured > maxTextW) {
      titleSize = Math.max(40, Math.floor(titleSize * (maxTextW / measured)));
      ctx.font = `italic 900 ${titleSize}px Bangers, Impact, sans-serif`;
    }

    // Sombra dura em nanquim + contorno preto grosso
    ctx.fillStyle = '#0b0c12';
    ctx.fillText(callout.name, textCenterX + 5, 366, maxTextW);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0b0c12';
    ctx.strokeText(callout.name, textCenterX, 360, maxTextW);
    ctx.fillStyle = callout.text;
    ctx.fillText(callout.name, textCenterX, 360, maxTextW);

    ctx.restore();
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

  // Aviso discreto no topo ao destravar uma nova medalha
  if (game.medalToast) {
    const mt = game.medalToast;
    const p = clamp(1 - mt.timer / (mt.maxTimer || 3.1), 0, 1);
    const slide = p < 0.12 ? p / 0.12 : p > 0.85 ? 1 - (p - 0.85) / 0.15 : 1;
    const w = 370;
    const h = 44;
    const bx = W / 2 - w / 2;
    const by = 112 - (1 - slide) * 28;
    ctx.save();
    ctx.globalAlpha = clamp(slide, 0, 1);
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 4, w, h, 10);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b0c12';
    ctx.font = 'bold 16px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${mt.icon} MEDALHA: ${mt.name.toUpperCase()}!`, W / 2, by + 28, w - 20);
    ctx.restore();
  }
}
