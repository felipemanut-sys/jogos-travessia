import { MAX_SUPER, rand } from '../constants.js';
import { game } from '../state.js';
import { AI_PROFILES } from '../data/roster.js';
import { SFX } from '../audio/sfx.js';

function pickVaried(fighter, options) {
  const filtered = options.filter((opt) => opt !== fighter.lastAiMove);
  const pool = filtered.length ? filtered : options;
  const choice = pool[Math.floor(Math.random() * pool.length)];
  fighter.lastAiMove = choice;
  return choice;
}

export function updateFighterAI(fighter, opp, dt) {
  const prof = AI_PROFILES[game.difficulty];
  fighter.aiTimer -= dt;
  const dist = Math.abs(opp.x - fighter.x);
  const dir = opp.x > fighter.x ? 1 : -1;

  // Defesa reativa contra projéteis e golpes próximos
  const incomingProj = game.projectiles.some((p) => p.owner !== fighter && Math.abs(p.x - fighter.x) < 175);
  if (
    (incomingProj || (opp.state === 'attack' && dist < 150)) &&
    fighter.isGrounded() &&
    (fighter.state === 'idle' || fighter.state === 'walk')
  ) {
    if (Math.random() < prof.block * dt * 13) {
      fighter.state = 'block';
      fighter.stateTimer = 0.25;
      fighter.vx = 0;
      return;
    }
  }

  if (fighter.aiTimer > 0) {
    if (fighter.state === 'walk') {
      fighter.vx = (fighter.aiWant === 'back' ? -dir : dir) * fighter.spec.speed * 0.9;
    }
    return;
  }

  fighter.aiTimer = prof.react * rand(0.7, 1.25);

  if (fighter.superMeter >= MAX_SUPER && dist < 360 && Math.random() < prof.special) {
    fighter.lastAiMove = 'superAtk';
    fighter.startAttack('superAtk', opp);
    return;
  }
  if (opp.state === 'dizzy' && dist < 140) {
    const fin = pickVaried(fighter, ['kick', 'specRush', 'specUp']);
    fighter.startAttack(fin, opp);
    return;
  }
  if (dist < 110) {
    const moves = prof.combo > 0.35
      ? ['punch', 'kick', 'sweep', 'specUp', 'grab']
      : ['punch', 'kick', 'sweep'];
    const choice = pickVaried(fighter, moves);
    if (choice === 'grab') fighter.tryGrab(opp);
    else fighter.startAttack(choice, opp);
    return;
  }
  if (dist < 265) {
    const r = Math.random();
    if (r < prof.special * 0.62) {
      fighter.startAttack(pickVaried(fighter, ['specRush', 'specProj', 'specBack']), opp);
    } else if (r < 0.78) {
      fighter.state = 'walk';
      fighter.aiWant = 'fwd';
    } else if (r < 0.92 && fighter.isGrounded()) {
      fighter.vy = -fighter.spec.jump;
      fighter.vx = dir * 260;
      fighter.state = 'jump';
      fighter.lastAiMove = 'jump';
      SFX.jump();
    } else {
      fighter.state = 'walk';
      fighter.aiWant = 'back';
    }
    return;
  }
  if (Math.random() < prof.special * 0.85 && fighter.lastAiMove !== 'specProj') {
    fighter.lastAiMove = 'specProj';
    fighter.startAttack('specProj', opp);
  } else {
    fighter.state = 'walk';
    fighter.aiWant = 'fwd';
  }
}
