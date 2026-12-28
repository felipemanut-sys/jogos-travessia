import { W, H, GROUND_Y } from '../constants.js';

const ARENA_SOURCES = {
  gotham: 'assets/arenas/gotham.webp',
  newyork: 'assets/arenas/nova-york.webp',
  metropolis: 'assets/arenas/metropolis.webp',
  cosmic: 'assets/arenas/fortaleza-cosmica.webp'
};

const arenaCache = {};

function getArenaEntry(name) {
  const key = ARENA_SOURCES[name] ? name : 'gotham';
  if (!arenaCache[key]) {
    const img = new Image();
    const entry = { img, loaded: false, failed: false };
    img.decoding = 'async';
    img.onload = () => {
      entry.loaded = true;
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = ARENA_SOURCES[key];
    arenaCache[key] = entry;
  }
  return arenaCache[key];
}

// Pré-carrega as 4 arenas ilustradas em segundo plano
export function preloadArenas() {
  Object.keys(ARENA_SOURCES).forEach(getArenaEntry);
}

preloadArenas();

// Desenha a arena ilustrada preenchida na tela com alinhamento no chão.
// Retorna false se a imagem ainda não carregou ou falhou (acionando fallback geométrico).
export function drawIllustratedArena(ctx, name, parallaxX = 0) {
  const entry = getArenaEntry(name);
  if (!entry || !entry.loaded || entry.failed || !entry.img.naturalWidth) {
    return false;
  }

  const bleed = 22;
  const offsetX = Math.max(-bleed, Math.min(bleed, -parallaxX * 0.45));

  ctx.save();
  ctx.drawImage(entry.img, -bleed + offsetX, 0, W + bleed * 2, H);

  // Ancoragem sutil de perspectiva na faixa do chão para destacar lutadores e sombras
  const floorGrad = ctx.createLinearGradient(0, GROUND_Y - 18, 0, H);
  floorGrad.addColorStop(0, 'rgba(11, 12, 18, 0)');
  floorGrad.addColorStop(0.28, 'rgba(11, 12, 18, 0.14)');
  floorGrad.addColorStop(1, 'rgba(11, 12, 18, 0.34)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, GROUND_Y - 18, W, H - GROUND_Y + 18);

  // Chuva diagonal leve em Gotham por cima da arte
  if (name === 'gotham') {
    const t = performance.now() * 0.001;
    ctx.strokeStyle = 'rgba(203,213,225,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const rx = ((i * 97 + t * 240) % (W + 120)) - 60;
      const ry = (i * 73 + t * 520) % GROUND_Y;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 24);
    }
    ctx.stroke();
  }

  ctx.restore();
  return true;
}
