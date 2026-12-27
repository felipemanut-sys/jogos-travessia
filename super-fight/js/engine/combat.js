import { W, rand } from '../constants.js';
import { game } from '../state.js';
import { SFX } from '../audio/sfx.js';

export function spawnComicImpact(x, y, text, color = '#ffd21f') {
  game.effects.push({
    kind: 'comic',
    x,
    y,
    text,
    color,
    life: 0.55,
    maxLife: 0.55,
    rot: rand(-0.2, 0.2)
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
