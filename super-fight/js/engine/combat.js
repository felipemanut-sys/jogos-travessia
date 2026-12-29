import { W, GROUND_Y, rand } from '../constants.js';
import { game } from '../state.js';
import { SFX } from '../audio/sfx.js';

export function spawnComicImpact(x, y, text, color = '#ffd21f', opts = {}) {
  const life = opts.life || (opts.giant ? 1.05 : 0.55);
  game.effects.push({
    kind: 'comic',
    x,
    y,
    text,
    color,
    life,
    maxLife: life,
    rot: opts.rot ?? rand(-0.2, 0.2),
    giant: !!opts.giant
  });
}

export function spawnDust(x, y, color = '#fff', count = 5) {
  for (let i = 0; i < count; i++) {
    game.effects.push({
      kind: 'dust',
      x,
      y,
      vx: rand(-160, 160),
      vy: rand(-180, -30),
      r: rand(5, 13),
      color,
      life: 0.35,
      maxLife: 0.35
    });
  }
}

const MAX_FX = 150;
function pushFx(e) {
  if (game.effects.length < MAX_FX) game.effects.push(e);
}

// Faíscas radiais (movimento calculado no desenho a partir da vida restante)
export function spawnSparks(x, y, color = '#fde047', count = 6, dist = 70, life = 0.32) {
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    pushFx({ kind: 'spark', x, y, dx: Math.cos(a), dy: Math.sin(a), dist: dist * rand(0.5, 1), len: rand(8, 18), color, life, maxLife: life });
  }
}

// Arco elétrico (Thor / Flash)
export function spawnArc(x, y, color = '#bae6fd', len = 60) {
  pushFx({ kind: 'arc', x, y, ang: rand(-Math.PI, Math.PI), len, seed: rand(0, 1000), color, life: 0.22, maxLife: 0.22 });
}

// Onda/escudo azul geométrico no ponto do bloqueio
export function spawnBlockShield(x, y, facing) {
  pushFx({ kind: 'shield', x, y, facing, life: 0.3, maxLife: 0.3 });
}

// Rachadura temporária no chão (Hulk)
export function spawnCrack(x) {
  pushFx({ kind: 'crack', x, y: GROUND_Y, seed: rand(0, 1000), life: 1.5, maxLife: 1.5 });
}

// Efeito temático leve por herói durante a fase ativa de golpes
export function spawnThemeFx(f) {
  const id = f.spec.id;
  const fx = f.x + f.facing * 70;
  const fy = f.y - 105;
  if (id === 'centelha') spawnSparks(f.x - f.facing * 10, f.y - 70, '#fde047', 2, 50, 0.25);
  else if (id === 'prisma' || id === 'seiva') spawnSparks(fx, fy, f.spec.accent, 2, 55, 0.3);
  else if (id === 'valkiria' || id === 'xenon') spawnArc(fx, fy, '#bae6fd', 55);
  else if (id === 'quimera' || id === 'lince') spawnSparks(fx, fy, '#e2e8f0', 3, 60, 0.26);
  else if (id === 'forja' || id === 'abissal' || id === 'sonica') spawnSparks(fx, fy, f.spec.accent, 2, 50, 0.3);
  else if (f.spec.isBoss) spawnSparks(fx, fy, f.spec.accent, 2, 55, 0.28);
}

export function updateProjectiles(dt) {
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    p.x += p.vx * dt;
    p.life -= dt;
    if (p.boomerang && p.life < 0.85 && Math.sign(p.vx) === p.owner.facing) {
      p.vx = -p.vx;
    }

    // Choque de projéteis (CLASH!)
    let clashed = false;
    for (let j = i - 1; j >= 0; j--) {
      const q = game.projectiles[j];
      if (p.owner !== q.owner && Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r + 12) {
        SFX.clash();
        spawnComicImpact((p.x + q.x) / 2, p.y - 10, 'CLASH!', '#38bdf8');
        game.projectiles.splice(i, 1);
        game.projectiles.splice(j, 1);
        i--;
        clashed = true;
        break;
      }
    }
    if (clashed) continue;

    const target = game.fighters.find((f) => f !== p.owner);
    if (target) {
      const b = target.bodyBox();
      if (p.x + p.r > b.x && p.x - p.r < b.x + b.w && p.y + p.r > b.y && p.y - p.r < b.y + b.h) {
        target.receiveHit(p.owner, {
          dmg: p.dmg,
          stun: p.stun || 12,
          level: 'mid',
          kb: p.kb || 200,
          tag: p.tag,
          slow: p.slow,
          heavy: !!p.stun
        });
        game.projectiles.splice(i, 1);
        continue;
      }
    }

    if (p.life <= 0 || p.x < -80 || p.x > W + 80) {
      game.projectiles.splice(i, 1);
    }
  }
}
