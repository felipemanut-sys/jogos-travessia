import { W, H, GROUND_Y } from '../constants.js';
import { game } from '../state.js';
import { drawIllustratedArena } from './arenas.js';

function drawCloud(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, h * 0.45, 0, 0, Math.PI * 2);
  ctx.ellipse(x - w * 0.28, y + h * 0.12, w * 0.32, h * 0.35, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.28, y + h * 0.12, w * 0.32, h * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStage(ctx, name) {
  const t = performance.now() * 0.001;
  const midX = game.fighters.length === 2 ? (game.fighters[0].x + game.fighters[1].x) * 0.5 : W * 0.5;
  const px = ((midX - W * 0.5) / (W * 0.5)) * 28;

  // Tenta desenhar a arena ilustrada; se não carregou ou falhou, usa o cenário geométrico abaixo
  if (drawIllustratedArena(ctx, name, px)) return;

  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  if (name === 'gotham') {
    g.addColorStop(0, '#090d1f');
    g.addColorStop(1, '#1e2948');
  } else if (name === 'newyork') {
    g.addColorStop(0, '#4c1d95');
    g.addColorStop(0.55, '#ea580c');
    g.addColorStop(1, '#fde047');
  } else if (name === 'metropolis') {
    g.addColorStop(0, '#0284c7');
    g.addColorStop(1, '#bae6fd');
  } else {
    g.addColorStop(0, '#090418');
    g.addColorStop(0.6, '#3b0764');
    g.addColorStop(1, '#7e22ce');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Retícula sutil de HQ no céu
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 20; x < W; x += 38) {
    for (let y = 20; y < 320; y += 38) {
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Camada de fundo com paralaxe suave (0.35x)
  ctx.save();
  ctx.translate(-px * 0.35, 0);

  if (name === 'gotham') {
    // Lua cheia
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(980, 145, 58, 0, Math.PI * 2);
    ctx.fill();

    // Feixe do Bat-Sinal varrendo suavemente
    const sweep = Math.sin(t * 0.65) * 140;
    ctx.fillStyle = 'rgba(254,240,138,0.16)';
    ctx.beginPath();
    ctx.moveTo(220, GROUND_Y);
    ctx.lineTo(890 + sweep - 75, 95);
    ctx.lineTo(1065 + sweep, 185);
    ctx.closePath();
    ctx.fill();

    // Emblema no feixe
    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.ellipse(980 + sweep * 0.65, 145, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === 'newyork') {
    // Sol poente e nuvens douradas passando
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(640, 290, 88, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const cx = ((t * (18 + i * 5) + i * 370) % (W + 260)) - 130;
      drawCloud(ctx, cx, 110 + i * 42, 160 + (i % 2) * 50, 38, 'rgba(254,215,170,0.42)');
    }

    // Ponte suspensa nítida ao fundo
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-60, 445);
    ctx.quadraticCurveTo(320, 295, 640, 445);
    ctx.quadraticCurveTo(960, 295, W + 60, 445);
    ctx.stroke();

    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(320, 280);
    ctx.lineTo(320, GROUND_Y);
    ctx.moveTo(960, 280);
    ctx.lineTo(960, GROUND_Y);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    for (let sx = 60; sx < W + 40; sx += 58) {
      const distTower = Math.min(Math.abs(sx - 320), Math.abs(sx - 960));
      const cableY = 295 + (distTower * distTower) / 760;
      if (cableY < 455) {
        ctx.beginPath();
        ctx.moveTo(sx, cableY);
        ctx.lineTo(sx, 458);
        ctx.stroke();
      }
    }
  } else if (name === 'metropolis') {
    // Nuvens estilizadas passando
    for (let i = 0; i < 4; i++) {
      const cx = ((t * (22 + i * 6) + i * 360) % (W + 280)) - 140;
      drawCloud(ctx, cx, 95 + i * 38, 170 + (i % 2) * 40, 42, 'rgba(255,255,255,0.68)');
    }

    // Planeta Diário com brilho animado no globo
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(585, 250, 110, 362);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 220, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const gleam = 0.28 + Math.sin(t * 2.6) * 0.16;
    ctx.strokeStyle = `rgba(255,255,255,${gleam})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(640, 220, 62, 16, -0.2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Estrelas pulsando
    for (let i = 0; i < 24; i++) {
      const sx = (i * 197) % W;
      const sy = (i * 83) % 340;
      const r = 1.6 + Math.sin(t * 2.2 + i) * 1.1;
      ctx.fillStyle = i % 3 === 0 ? '#fde047' : '#e9d5ff';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.8, r), 0, Math.PI * 2);
      ctx.fill();
    }

    // Planeta cósmico com anéis animados
    ctx.fillStyle = '#c084fc';
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 210, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(640, 210, 168, 32, -0.22 + Math.sin(t * 0.6) * 0.05, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Camada de prédios / monólitos com paralaxe média (0.7x)
  ctx.save();
  ctx.translate(-px * 0.7, 0);
  const bCol = name === 'metropolis' ? '#0f172a' : name === 'cosmic' ? '#1e1b4b' : '#111827';
  const heights = [260, 340, 210, 390, 280, 240, 360, 290, 320, 230];
  heights.forEach((bh, i) => {
    const bx = i * 130 - 15;
    const floatOff = name === 'cosmic' ? Math.sin(t * 1.4 + i) * 10 : 0;
    const topY = GROUND_Y - bh + floatOff;
    ctx.fillStyle = bCol;
    ctx.strokeStyle = '#0b0c12';
    ctx.lineWidth = 3;
    ctx.fillRect(bx, topY, 118, bh - floatOff);
    ctx.strokeRect(bx, topY, 118, bh - floatOff);
    ctx.fillStyle = name === 'cosmic' ? '#a855f7' : '#fde047';
    for (let wy = topY + 20; wy < GROUND_Y - 30; wy += 32) {
      if ((i + Math.round(wy)) % 3 !== 0) ctx.fillRect(bx + 18, wy, 18, 12);
      if ((i + Math.round(wy)) % 2 === 0) ctx.fillRect(bx + 72, wy, 18, 12);
    }
  });
  ctx.restore();

  // Chuva diagonal sutil em Gotham
  if (name === 'gotham') {
    ctx.save();
    ctx.strokeStyle = 'rgba(203,213,225,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 97 + t * 240) % (W + 120)) - 60;
      const ry = ((i * 73 + t * 520) % GROUND_Y);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 26);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Chão estilo terraço HQ
  ctx.fillStyle = name === 'cosmic' ? '#312e81' : '#334155';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(W, GROUND_Y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(11,12,18,0.35)';
  ctx.lineWidth = 3;
  for (let x = 0; x < W; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 45, H);
    ctx.stroke();
  }
}

// Vinheta e moldura sutil de quadrinho (desenhada fora do zoom)
export function drawComicFrame(ctx) {
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(11,12,18,0)');
  v.addColorStop(1, 'rgba(11,12,18,0.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#0b0c12';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(13, 13, W - 26, H - 26);
}
