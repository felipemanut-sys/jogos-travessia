import { W, GROUND_Y, GRAVITY, MAX_SUPER, MAX_STUN, clamp } from '../constants.js';
import { game } from '../state.js';
import { HERO_SPECS, AI_PROFILES } from '../data/roster.js';
import { getFighterSpec } from '../data/alt-costumes.js';
import { SFX } from '../audio/sfx.js';
import { getRecords, saveRecords, unlockMedal, triggerHaptic } from '../storage/persistence.js';
import { getP1Keys, keysDown, keysJust, touchDown, touchJust, doubleTap, touchDoubleTap } from '../input/controls.js';
import { spawnComicImpact, spawnDust, spawnSparks, spawnArc, spawnBlockShield, spawnCrack, spawnThemeFx } from './combat.js';
import { updateFighterAI } from './ai.js';

const GLOBAL_DMG_SCALE = 0.70;
const COMBO_SCALING = [1.0, 0.88, 0.76, 0.65];
const COMBO_SCALE_MIN = 0.50;
const MAX_GUARD = 100;
const TANK_IDS = new Set(['kodiak', 'forja', 'karkas', 'tita']);
const ARMOR_MOVES = new Set(['kick', 'specRush', 'specUp', 'superAtk']);

let onKORequested = () => {};

export function registerFighterCallbacks({ onKO } = {}) {
  if (onKO) onKORequested = onKO;
}

export class Fighter {
  constructor(heroId, slot, isAI, alt = false) {
    this.spec = getFighterSpec(heroId, alt, !isAI);
    this.slot = slot;
    this.isAI = isAI;
    this.alt = !!alt;
    this.wins = 0;
    this.matchMaxCombo = 0;
    this.resetForRound();
  }

  resetForRound(preserveHp = false) {
    this.x = this.slot === 0 ? 340 : W - 340;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.slot === 0 ? 1 : -1;
    this.maxHp = this.spec.hp;
    if (!preserveHp) {
      this.hp = this.maxHp;
      this.displayHp = this.maxHp;
    } else {
      this.hp = clamp(this.hp, 1, this.maxHp);
      this.displayHp = this.hp;
    }
    this.trailHp = this.hp;
    this.trailDelay = 0;
    this.guard = MAX_GUARD;
    this.guardRegenDelay = 0;
    this.armorFlash = 0;
    this.armorUsed = false;
    this.afterimages = [];
    this.afterimageTimer = 0;
    this.superMeter = clamp(this.superMeter || 0, 0, MAX_SUPER);
    this.stun = 0;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.itemShield = false;
    this.state = 'idle'; // idle|walk|crouch|jump|dash|attack|block|hitstun|knockdown|dizzy|win
    this.stateTimer = 0;
    this.attack = null;
    this.attackHit = false;
    this.comboCount = 0;
    this.comboDamage = 0;
    this.comboTimer = 0;
    this.aiTimer = 0.2;
    this.aiWant = null;
    this.animT = 0;
  }

  isFury() {
    return this.hp > 0 && this.hp / this.maxHp <= 0.25;
  }

  isTank() {
    return !!(this.spec.isHeavy || TANK_IDS.has(this.spec.id));
  }

  hasSuperArmor() {
    if (!this.isTank() || this.armorUsed || this.state !== 'attack' || !this.attack) return false;
    return (
      ARMOR_MOVES.has(this.attack.name) &&
      this.attack.elapsed >= this.attack.active0 * 0.35 &&
      this.attack.elapsed <= this.attack.active1
    );
  }

  gainSuper(amount) {
    if (amount <= 0) return;
    const mult = this.isFury() ? 1.25 : 1;
    this.superMeter = clamp(this.superMeter + amount * mult, 0, MAX_SUPER);
  }

  isGrounded() {
    return this.y >= GROUND_Y - 1;
  }

  bodyBox() {
    const h = this.state === 'crouch' ? 112 : 168;
    return { x: this.x - 42, y: this.y - h, w: 84, h };
  }

  readInput() {
    if (this.isAI) {
      return {
        left: false,
        right: false,
        up: false,
        down: false,
        punch: false,
        kick: false,
        special: false,
        superBtn: false,
        dashDir: 0
      };
    }

    if (game.mode === '2p') {
      if (this.slot === 0) {
        const dL = doubleTap.has('KeyA');
        const dR = doubleTap.has('KeyD');
        return {
          left: keysDown.has('KeyA'),
          right: keysDown.has('KeyD'),
          up: keysDown.has('KeyW'),
          down: keysDown.has('KeyS'),
          punch: keysJust.has('KeyF'),
          kick: keysJust.has('KeyG'),
          special: keysJust.has('KeyH'),
          superBtn: keysJust.has('KeyT'),
          dashDir: dR ? 1 : dL ? -1 : 0
        };
      }
      const dL = doubleTap.has('ArrowLeft');
      const dR = doubleTap.has('ArrowRight');
      return {
        left: keysDown.has('ArrowLeft'),
        right: keysDown.has('ArrowRight'),
        up: keysDown.has('ArrowUp'),
        down: keysDown.has('ArrowDown'),
        punch: keysJust.has('KeyJ') || keysJust.has('Numpad1'),
        kick: keysJust.has('KeyK') || keysJust.has('Numpad2'),
        special: keysJust.has('KeyL') || keysJust.has('Numpad3'),
        superBtn: keysJust.has('KeyI') || keysJust.has('Numpad5'),
        dashDir: dR ? 1 : dL ? -1 : 0
      };
    }

    const k = getP1Keys();
    const dL = doubleTap.has(k.left) || touchDoubleTap.has('left');
    const dR = doubleTap.has(k.right) || touchDoubleTap.has('right');
    return {
      left: keysDown.has(k.left) || touchDown.has('left'),
      right: keysDown.has(k.right) || touchDown.has('right'),
      up: keysDown.has(k.up) || touchDown.has('up'),
      down: keysDown.has(k.down) || touchDown.has('down'),
      punch: keysJust.has(k.punch) || touchJust.has('punch'),
      kick: keysJust.has(k.kick) || touchJust.has('kick'),
      special: keysJust.has(k.special) || touchJust.has('special'),
      superBtn: keysJust.has(k.super) || keysJust.has('Space') || touchJust.has('super'),
      grab: touchJust.has('grab'),
      dashDir: dR ? 1 : dL ? -1 : 0
    };
  }

  startAttack(kind, opponent) {
    const p = this.spec.power;
    const defs = {
      punch: { name: 'punch', dur: 0.25, active0: 0.07, active1: 0.16, reach: 96, dmg: 7 * p, stun: 10, level: 'mid', kb: 190, tag: 'POW!', heavy: false, cancelTo: ['kick', 'special', 'super'] },
      kick: { name: 'kick', dur: 0.34, active0: 0.1, active1: 0.22, reach: 112, dmg: 11 * p, stun: 15, level: 'mid', kb: 270, tag: 'WHAM!', heavy: true, cancelTo: ['special', 'super'] },
      sweep: { name: 'sweep', dur: 0.42, active0: 0.12, active1: 0.26, reach: 118, dmg: 11 * p, stun: 14, level: 'low', kb: 220, knock: true, tag: 'ZAP!', heavy: true, cancelTo: ['special'] },
      airKick: { name: 'airKick', dur: 0.36, active0: 0.08, active1: 0.28, reach: 104, dmg: 10 * p, stun: 14, level: 'high', kb: 220, tag: 'BAM!', heavy: false, cancelTo: [] },
      specUp: { name: 'specUp', dur: 0.48, active0: 0.1, active1: 0.34, reach: 116, dmg: 15 * p, stun: 22, level: 'mid', kb: 320, knock: true, vy: -640, vx: 260, tag: 'BOOM!', heavy: true, cancelTo: ['super'] },
      specRush: { name: 'specRush', dur: 0.44, active0: 0.1, active1: 0.32, reach: 118, dmg: 14 * p, stun: 18, level: 'mid', kb: 310, vx: 560, tag: 'CRASH!', heavy: true, cancelTo: ['super'] },
      specProj: { name: 'specProj', dur: 0.38, active0: 0.14, active1: 0.16, reach: 0, proj: true, cancelTo: ['super'] },
      specBack: { name: 'specBack', dur: 0.4, active0: 0.12, active1: 0.28, reach: 145, dmg: 10 * p, stun: 14, level: 'mid', kb: 160, tag: 'WHOOSH!', heavy: false, cancelTo: [] },
      superAtk: { name: 'superAtk', dur: 0.72, active0: 0.18, active1: 0.56, reach: 380, dmg: 26 * p, stun: 34, level: 'mid', kb: 480, knock: true, vx: 420, tag: 'MEGA K.O.!', heavy: true, isSuper: true, cancelTo: [] }
    };

    const atk = { ...defs[kind], elapsed: 0 };
    this.state = 'attack';
    this.attack = atk;
    this.attackHit = false;
    this.armorUsed = false;
    this.gainSuper(kind.startsWith('spec') ? 7 : 3);

    if (atk.vy) this.vy = atk.vy;
    if (atk.vx) this.vx = this.facing * atk.vx;

    // Comportamentos exclusivos de Especial (Trás + Esp.)
    if (kind === 'specBack') {
      const sid = this.spec.id;
      if (sid === 'vulto' || sid === 'nebula' || sid === 'eclipse') {
        SFX.smoke();
        spawnDust(this.x, this.y - 60, this.spec.accent, 10);
        this.x = clamp(this.x - this.facing * 170, 90, W - 90);
        spawnDust(this.x, this.y - 60, '#94a3b8', 8);
        spawnComicImpact(this.x, this.y - 120, 'POOF!', '#e2e8f0');
        atk.reach = 0;
      } else if (sid === 'aurea' || sid === 'seiva' || sid === 'cobra') {
        atk.pull = true;
        atk.reach = 260;
        atk.tag = sid === 'seiva' ? 'VINHA!' : sid === 'cobra' ? 'BOTE!' : 'CORRENTE!';
        SFX.web();
      } else if (sid === 'helios' || sid === 'abissal' || sid === 'sonica' || sid === 'phobos') {
        atk.slow = true;
        atk.reach = 230;
        atk.tag = sid === 'sonica' ? 'ONDA!' : sid === 'phobos' ? 'TERROR!' : 'PULSO!';
        SFX.beam();
      } else if (sid === 'lince') {
        this.vx = this.facing * 620;
        this.vy = -340;
        atk.reach = 115;
        atk.tag = 'ZAP!';
        SFX.web();
      } else if (sid === 'quimera') {
        this.vx = this.facing * 640;
        atk.reach = 122;
        atk.tag = 'SLASH!';
        SFX.claws();
      } else if (sid === 'centelha') {
        spawnDust(this.x, this.y - 40, '#fde047', 8);
        this.x = clamp(this.x + this.facing * 190, 90, W - 90);
        spawnDust(this.x, this.y - 40, '#facc15', 8);
        spawnComicImpact(this.x, this.y - 120, 'ZZZT!', '#fde047');
        atk.reach = 125;
        atk.tag = 'ZZZT!';
        SFX.jump();
      } else if (sid === 'prisma' || sid === 'xenon') {
        atk.reach = 190;
        atk.kb = 520;
        atk.dmg = 8 * this.spec.power;
        atk.tag = 'ESCUDO!';
        spawnComicImpact(this.x + this.facing * 90, this.y - 110, 'ESCUDO!', this.spec.accent);
        SFX.beam();
      } else if (sid === 'valkiria' || sid === 'tita') {
        this.vx = this.facing * 500;
        atk.reach = 140;
        atk.dmg = 13 * this.spec.power;
        atk.tag = 'CRASH!';
        SFX.claws();
      } else if (sid === 'kodiak' || sid === 'karkas') {
        atk.reach = 170;
        atk.level = 'low';
        atk.knock = true;
        atk.stun = 22;
        atk.dmg = 13 * this.spec.power;
        atk.tag = 'TERREMOTO!';
        spawnDust(this.x + this.facing * 90, this.y, '#a16207', 12);
        game.hitstop = Math.max(game.hitstop || 0, 0.06);
      } else {
        atk.proj = true;
        atk.reach = 0;
        SFX.beam();
      }
    }

    if (kind === 'specUp') {
      const sid = this.spec.id;
      if (sid === 'valkiria' || sid === 'xenon') {
        atk.reach = 130; atk.vy = -720; this.vy = -720; atk.tag = 'TROVÃO!';
        spawnComicImpact(this.x + this.facing * 60, this.y - 220, 'KRA-KOOM!', '#93c5fd');
      } else if (sid === 'kodiak' || sid === 'karkas') {
        atk.dmg *= 1.2; atk.stun = 28; atk.reach = 130; atk.tag = 'ESMAGA!';
        spawnDust(this.x, this.y, '#a16207', 10);
      } else if (sid === 'prisma') {
        atk.reach = 175; atk.tag = 'CONSTRUTO!'; atk.dmg *= 1.1;
        spawnComicImpact(this.x + this.facing * 100, this.y - 130, 'CONSTRUTO!', '#5eead4');
      } else if (sid === 'centelha') {
        atk.reach = 125; atk.dur = 0.4; atk.tag = 'TORNADO!'; atk.vx = 380; this.vx = this.facing * 380;
      }
    }

    if (kind === 'specProj' || atk.proj) {
      this.spawnSpecialProjectile();
    } else if (kind === 'specUp' || kind === 'specRush') {
      if (this.spec.id === 'quimera' || this.spec.id === 'valkiria') SFX.claws();
      else if (['forja', 'helios', 'prisma', 'xenon', 'sonica'].includes(this.spec.id) || this.spec.isBoss) SFX.beam();
      else SFX.jump();
    }

    if (kind === 'superAtk') {
      this.superMeter = 0;
      game.hitstop = 0.095;
      game.superFlash = { timer: 0.68, maxTimer: 0.68, fighter: this };
      SFX.superFlash();
      if (['helios', 'forja', 'prisma', 'xenon', 'sonica', 'eclipse', 'phobos', 'tita'].includes(this.spec.id)) {
        atk.reach = 760;
        atk.vx = 0;
        atk.beam = true;
      } else if (this.spec.id === 'valkiria' || this.spec.id === 'abissal') {
        atk.reach = 620;
        atk.vx = 0;
        atk.beam = true;
        atk.tag = 'TEMPESTADE!';
      } else if (this.spec.id === 'centelha' || this.spec.id === 'lince' || this.spec.id === 'cobra') {
        atk.reach = 520;
        atk.vx = 900;
        this.vx = this.facing * 900;
        atk.tag = 'INFINITO!';
      } else if (this.spec.id === 'kodiak' || this.spec.id === 'karkas') {
        atk.reach = 440;
        atk.vx = 700;
        this.vx = this.facing * 700;
        atk.dmg *= 1.1;
        atk.tag = 'ESMAGA!';
      }
    }

    // Agarrão de perto: tratado em tryGrab()
    if (opponent && kind === 'grab') this.tryGrab(opponent);
  }

  spawnSpecialProjectile() {
    const id = this.spec.id;
    const styles = {
      vulto:    { kind: 'batarang',     col: '#f59e0b', speed: 750, r: 22, dmg: 9,  tag: 'ZING!' },
      helios:   { kind: 'beam',         col: '#facc15', speed: 940, r: 20, dmg: 11, tag: 'ZAP!' },
      aurea:    { kind: 'tiara',        col: '#facc15', speed: 710, r: 20, dmg: 10, boomerang: true, tag: 'CLANG!' },
      centelha: { kind: 'bolt',         col: '#fde047', speed: 1100, r: 18, dmg: 8, tag: 'ZAP!' },
      lince:    { kind: 'web',          col: '#f8fafc', speed: 790, r: 18, dmg: 8,  slow: true, tag: 'ZING!' },
      prisma:   { kind: 'lanternBlast', col: '#5eead4', speed: 820, r: 26, dmg: 11, tag: 'WHOOM!' },
      kodiak:   { kind: 'shockwave',    col: '#f59e0b', speed: 520, r: 46, dmg: 13, dy: 50, stun: 20, kb: 300, tag: 'SMASH!' },
      forja:    { kind: 'repulsor',     col: '#38bdf8', speed: 880, r: 22, dmg: 10, tag: 'PEW!' },
      seiva:    { kind: 'web',          col: '#a3e635', speed: 760, r: 20, dmg: 9,  slow: true, tag: 'ZING!' },
      nebula:   { kind: 'orb',          col: '#c084fc', speed: 740, r: 24, dmg: 10, tag: 'POWER!' },
      quimera:  { kind: 'clawWave',     col: '#fb923c', speed: 690, r: 24, dmg: 10, tag: 'SLASH!' },
      xenon:    { kind: 'bolt',         col: '#22d3ee', speed: 920, r: 20, dmg: 10, tag: 'ZAP!' },
      valkiria: { kind: 'mjolnir',      col: '#cbd5e1', speed: 700, r: 28, dmg: 13, boomerang: true, stun: 18, kb: 280, tag: 'KRA-KOOM!' },
      abissal:  { kind: 'shockwave',    col: '#38bdf8', speed: 640, r: 38, dmg: 11, stun: 15, kb: 260, tag: 'CRASH!' },
      sonica:   { kind: 'shockwave',    col: '#f472b6', speed: 800, r: 32, dmg: 9,  slow: true, tag: 'ZAP!' },
      cobra:    { kind: 'batarang',     col: '#84cc16', speed: 840, r: 18, dmg: 9,  slow: true, tag: 'ZING!' },
      eclipse:  { kind: 'orb',          col: '#c084fc', speed: 740, r: 28, dmg: 13, tag: 'POWER!' },
      karkas:   { kind: 'shockwave',    col: '#fb923c', speed: 580, r: 44, dmg: 14, dy: 42, stun: 20, kb: 300, tag: 'BOOM!' },
      phobos:   { kind: 'omega',        col: '#f43f5e', speed: 860, r: 24, dmg: 13, slow: true, tag: 'ÔMEGA!' },
      tita:     { kind: 'omega',        col: '#facc15', speed: 840, r: 26, dmg: 13, tag: 'POWER!' }
    };
    const s = styles[id] || styles.vulto;
    if (id === 'lince' || id === 'seiva' || id === 'cobra') SFX.web();
    else if (id === 'quimera' || id === 'valkiria') SFX.claws();
    else SFX.beam();
    game.projectiles.push({
      owner: this,
      x: this.x + this.facing * 56,
      y: this.y - (s.dy ? 108 - s.dy : 108),
      vx: this.facing * s.speed,
      life: 1.5,
      ...s,
      dmg: s.dmg * this.spec.power
    });
  }

  tryGrab(opponent) {
    if (Math.abs(this.x - opponent.x) > 118 || !opponent.isGrounded() || opponent.state === 'knockdown') {
      return false;
    }
    const techChance = opponent.isAI ? AI_PROFILES[game.difficulty].tech : 0;
    if (
      (opponent.state === 'attack' && opponent.attack && opponent.attack.elapsed < 0.14) ||
      (opponent.isAI && Math.random() < techChance)
    ) {
      SFX.clash();
      this.vx = -this.facing * 320;
      opponent.vx = this.facing * 320;
      this.state = 'idle';
      opponent.state = 'idle';
      spawnComicImpact((this.x + opponent.x) / 2, this.y - 110, 'ESCAPOU!', '#38bdf8');
      return true;
    }
    SFX.grab();
    this.state = 'attack';
    this.attack = { name: 'grab', dur: 0.42, active0: 1, active1: 1, elapsed: 0, reach: 0 };
    opponent.receiveHit(this, {
      dmg: 14 * this.spec.power,
      stun: 18,
      level: 'throw',
      kb: 420,
      knock: true,
      tag: 'SLAM!',
      heavy: true
    });
    spawnComicImpact(opponent.x, opponent.y - 135, 'AGARROU!', '#ffd21f');
    return true;
  }

  receiveHit(attacker, atk) {
    if (this.state === 'knockdown' || this.hp <= 0) return;

    const input = this.readInput();
    const holdingBack = (this.facing === 1 && input.left) || (this.facing === -1 && input.right);
    const aiBlocking =
      this.isAI &&
      (this.state === 'block' ||
        ((this.state === 'idle' || this.state === 'walk' || this.state === 'crouch') &&
          Math.random() < AI_PROFILES[game.difficulty].block));
    const canBlock =
      (this.state === 'idle' || this.state === 'walk' || this.state === 'crouch' || this.state === 'block') &&
      this.isGrounded() &&
      atk.level !== 'throw';
    const isCrouching = this.state === 'crouch' || input.down;

    let blocked = false;
    if (canBlock && (holdingBack || aiBlocking)) {
      if (atk.level === 'low' && !isCrouching && !this.isAI) {
        spawnComicImpact(this.x, this.y - 165, 'BAIXO!', '#f97316');
      } else if (atk.level === 'high' && isCrouching && !this.isAI) {
        spawnComicImpact(this.x, this.y - 165, 'AÉREO!', '#f97316');
      } else {
        blocked = true;
      }
    }

    if (blocked) {
      const chip = atk.isSuper ? Math.max(1, Math.round(atk.dmg * GLOBAL_DMG_SCALE * 0.22)) : atk.heavy ? 2 : 1;
      this.hp = Math.max(1, this.hp - chip);
      this.trailDelay = Math.max(this.trailDelay, 0.35);
      const guardLoss = atk.isSuper ? 38 : atk.heavy ? 26 : 15;
      this.guard = Math.max(0, this.guard - guardLoss);
      this.guardRegenDelay = 1.1;
      this.gainSuper(6);
      attacker.gainSuper(4);

      if (this.guard <= 0) {
        this.guard = MAX_GUARD;
        this.guardRegenDelay = 0;
        this.state = 'dizzy';
        this.stateTimer = 1.05;
        this.vx = -this.facing * 220;
        game.hitstop = 0.085;
        game.shake = 12;
        SFX.stun();
        triggerHaptic([28, 20, 28]);
        spawnComicImpact(this.x, this.y - 170, 'QUEBRA DE GUARDA!', '#f97316');
        spawnSparks(this.x, this.y - 110, '#f97316', 10, 100);
        return;
      }

      this.state = 'block';
      this.stateTimer = atk.heavy ? 0.22 : 0.15;
      this.vx = -this.facing * (atk.kb * 0.55);
      SFX.block();
      spawnComicImpact(this.x + this.facing * 20, this.y - 110, isCrouching ? 'BLOQ↓' : 'BLOQ!', '#38bdf8');
      spawnBlockShield(this.x + this.facing * 34, this.y - 105, this.facing);
      return;
    }

    // Escudo rápido (cápsula tática): absorve/reduz fortemente o próximo golpe sofrido
    if (this.itemShield) {
      this.itemShield = false;
      const reduced = Math.max(1, Math.round(atk.dmg * GLOBAL_DMG_SCALE * 0.25));
      this.hp = Math.max(1, this.hp - reduced);
      this.trailDelay = Math.max(this.trailDelay, 0.35);
      this.vx = -this.facing * (atk.kb * 0.45);
      SFX.block();
      spawnBlockShield(this.x + this.facing * 26, this.y - 105, this.facing);
      spawnComicImpact(this.x, this.y - 145, 'ESCUDO!', '#facc15');
      spawnSparks(this.x, this.y - 105, '#facc15', 8, 85);
      return;
    }

    // Golpe comum durante a janela FINALIZE!: encerra a luta com K.O. normal
    if (game.phase === 'finishWindow') {
      if (game.finisher && game.finisher.loser === this) {
        this.hp = 0;
        this.state = 'knockdown';
        this.stateTimer = 2.5;
        this.vx = -this.facing * 360;
        this.vy = -480;
        spawnComicImpact(this.x, this.y - 110, atk.tag || 'POW!', '#ffd21f');
        spawnSparks(this.x, this.y - 105, '#fde047', 10, 95);
        onKORequested(attacker, this, { forceKO: true, isSuper: !!atk.isSuper });
      }
      return;
    }

    // Super Armor nos Tanques (absorve 1 golpe não-Super durante golpes pesados/especiais sem interromper o ataque)
    if (!atk.isSuper && atk.level !== 'throw' && this.hasSuperArmor()) {
      this.armorUsed = true;
      this.armorFlash = 0.24;
      const armorDmg = Math.max(1, Math.round(atk.dmg * GLOBAL_DMG_SCALE * 0.65));
      this.hp = Math.max(1, this.hp - armorDmg);
      this.trailDelay = Math.max(this.trailDelay, 0.45);
      this.gainSuper(6);
      attacker.gainSuper(6);
      game.hitstop = 0.045;
      game.shake = 5;
      SFX.block();
      triggerHaptic(18);
      spawnComicImpact(this.x, this.y - 165, 'ARMADURA!', '#f59e0b');
      spawnSparks(this.x, this.y - 105, '#fde047', 7, 80);
      return;
    }

    // Acerto limpo
    const counter = (this.state === 'attack' && !!this.attack && atk.level !== 'throw') || false;
    const comboScale = attacker.comboCount < COMBO_SCALING.length
      ? COMBO_SCALING[attacker.comboCount]
      : COMBO_SCALE_MIN;
    const dmg = Math.max(1, Math.round(atk.dmg * GLOBAL_DMG_SCALE * comboScale * (counter ? 1.15 : 1)));
    this.hp = this.isDummy ? Math.max(1, this.hp - dmg) : Math.max(0, this.hp - dmg);
    if (this.isDummy) this.dummyHealTimer = 1.8;
    this.trailDelay = 0.52;
    this.gainSuper(8);
    attacker.gainSuper(atk.isSuper ? 0 : 10);

    // Combo
    attacker.comboCount++;
    attacker.matchMaxCombo = Math.max(attacker.matchMaxCombo || 0, attacker.comboCount);
    attacker.comboDamage += dmg;
    attacker.comboTimer = 1.6;
    if (attacker.comboCount >= 3) SFX.combo(attacker.comboCount);
    if (attacker.slot === 0 && game.mode !== 'training') {
      const recordsData = getRecords();
      if (attacker.comboCount > recordsData.maxCombo) {
        recordsData.maxCombo = attacker.comboCount;
        saveRecords();
      }
      if (attacker.comboCount >= 4) unlockMedal('comboMaster');
      if (game.arcade.active && attacker.comboCount > game.arcade.maxCombo) {
        game.arcade.maxCombo = attacker.comboCount;
      }
    }

    // Efeitos especiais (puxar laço / lentidão gelo e teia)
    if (atk.pull) this.x = clamp(attacker.x + attacker.facing * 92, 80, W - 80);
    if (atk.slow) this.slowTimer = 2.4;

    // Tontura (Dizzy)
    if (this.state === 'dizzy') {
      this.stun = 0;
      this.stunTimer = 0;
    } else {
      this.stun = clamp(this.stun + (atk.stun || 12), 0, MAX_STUN);
    }

    // Pausa de impacto (hitstop): apenas em golpes fortes, especiais, final de combo ou counter (~45ms a 95ms)
    const isSpecialHit = !!(atk.name && atk.name.startsWith('spec'));
    const isComboFinisher = attacker.comboCount >= 3;
    if (atk.isSuper) {
      game.hitstop = 0.095;
      triggerHaptic(28);
    } else if (atk.heavy || atk.knock || isSpecialHit || isComboFinisher || counter) {
      const baseStop = atk.heavy || atk.knock ? 0.068 : 0.048;
      game.hitstop = Math.min(0.095, baseStop + (counter ? 0.02 : 0) + (isComboFinisher ? 0.012 : 0));
      triggerHaptic(16);
    }
    game.shake = atk.isSuper ? 16 : atk.heavy ? 9 : 4;
    (atk.heavy || atk.isSuper ? SFX.hitHeavy : SFX.hitLight)();
    spawnComicImpact(this.x, this.y - 108, atk.tag || 'POW!', atk.isSuper ? '#c084fc' : '#ffd21f');
    spawnDust(this.x, this.y - 90, '#fff', atk.heavy ? 8 : 4);
    spawnSparks(this.x, this.y - 105, atk.isSuper ? '#c084fc' : '#fde047', atk.heavy ? 9 : 6, atk.heavy ? 90 : 65);
    const aid = attacker.spec.id;
    if (aid === 'valkiria' || aid === 'xenon') spawnArc(this.x, this.y - 105, '#bae6fd', 80);
    else if (aid === 'prisma' || aid === 'seiva') spawnSparks(this.x, this.y - 105, attacker.spec.accent, 6, 80);
    else if (aid === 'quimera' || aid === 'lince') spawnSparks(this.x, this.y - 105, '#f1f5f9', 7, 85);
    else if (aid === 'forja' || aid === 'abissal' || aid === 'sonica') spawnSparks(this.x, this.y - 105, attacker.spec.accent, 5, 75);
    else if (aid === 'centelha') spawnArc(this.x, this.y - 105, '#fde047', 60);
    else if ((aid === 'kodiak' || aid === 'karkas') && (atk.isSuper || atk.tag === 'TERREMOTO!' || atk.tag === 'ESMAGA!')) spawnCrack(this.x);
    if (counter) {
      spawnComicImpact(this.x, this.y - 200, 'COUNTER!', '#fb923c');
      spawnSparks(this.x, this.y - 110, '#fb923c', 8, 100);
    }

    if (this.hp <= 0) {
      if (attacker.slot === 0 && atk.isSuper) unlockMedal('maxPower');
      const koMode = onKORequested(attacker, this, { isSuper: !!atk.isSuper });
      if (koMode === 'finishWindow') {
        this.y = GROUND_Y;
        this.vx = 0;
        this.vy = 0;
        this.state = 'dizzy';
        this.stateTimer = 3.5;
        this.attack = null;
        return;
      }
      this.state = 'knockdown';
      this.stateTimer = 2.5;
      this.vx = -this.facing * 360;
      this.vy = -480;
      return;
    }

    if (this.stun >= MAX_STUN) {
      this.stun = 0;
      this.state = 'dizzy';
      this.stateTimer = 2.6;
      this.vx = -this.facing * 180;
      SFX.stun();
      spawnComicImpact(this.x, this.y - 175, 'TONTO!', '#facc15');
    } else if (atk.knock) {
      this.state = 'knockdown';
      this.stateTimer = 0.85;
      this.vx = -this.facing * (atk.kb || 280);
      this.vy = -420;
    } else {
      this.state = 'hitstun';
      this.stateTimer = atk.heavy ? 0.34 : 0.24;
      this.vx = -this.facing * (atk.kb || 210);
    }
  }

  update(dt, opp, canControl) {
    this.animT += dt;
    if (this.armorFlash > 0) this.armorFlash = Math.max(0, this.armorFlash - dt);

    // Pós-imagens (afterimages) leves em dashes, especiais/super e Modo Fúria
    if (this.afterimages && this.afterimages.length > 0) {
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].life -= dt;
        if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
      }
    }
    const isSpecOrSuper = this.state === 'attack' && this.attack && (this.attack.name === 'superAtk' || this.attack.name.startsWith('spec'));
    const wantTrail =
      game.phase === 'fight' &&
      (this.state === 'dash' || isSpecOrSuper || (this.isFury() && (Math.abs(this.vx) > 220 || this.state === 'attack')));
    if (wantTrail) {
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.045;
        const pose = !this.isGrounded()
          ? 3
          : isSpecOrSuper
            ? 4
            : this.state === 'attack'
              ? 2
              : 1;
        this.afterimages.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          pose,
          fury: this.isFury(),
          life: 0.16,
          maxLife: 0.16
        });
        if (this.afterimages.length > 3) this.afterimages.shift();
      }
    } else {
      this.afterimageTimer = 0;
    }

    // Efeitos temáticos leves (rastro de corrida e golpes ativos)
    if (game.phase === 'fight') {
      if (this.spec.id === 'centelha' && Math.abs(this.vx) > 250 && Math.random() < 0.5) {
        spawnSparks(this.x - this.facing * 20, this.y - 40 - Math.random() * 60, '#fde047', 1, 40, 0.22);
      }
      if (this.state === 'attack' && this.attack && this.attack.elapsed >= this.attack.active0 && this.attack.elapsed <= this.attack.active1 && Math.random() < 0.45) {
        spawnThemeFx(this);
      }
    }
    if (this.trailHp < this.hp) {
      this.trailHp = this.hp;
      this.trailDelay = 0;
    } else if (this.trailHp > this.hp) {
      if (this.state === 'hitstun') {
        this.trailDelay = Math.max(this.trailDelay, 0.28);
      } else if (this.trailDelay > 0) {
        this.trailDelay = Math.max(0, this.trailDelay - dt);
      } else {
        this.trailHp = Math.max(this.hp, this.trailHp - dt * 42);
      }
    }
    this.displayHp = this.trailHp;
    if (this.state !== 'block') {
      if (this.guardRegenDelay > 0) {
        this.guardRegenDelay = Math.max(0, this.guardRegenDelay - dt);
      } else if (this.guard < MAX_GUARD) {
        this.guard = Math.min(MAX_GUARD, this.guard + dt * 24);
      }
    }
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.comboDamage = 0;
      }
    }
    if (this.stun > 0 && this.state !== 'hitstun') this.stun = Math.max(0, this.stun - dt * 7);

    // Física vertical e horizontal
    if (!this.isGrounded() || this.vy < 0) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        if (this.state === 'jump' || (this.state === 'attack' && this.attack && this.attack.name === 'airKick')) {
          this.state = 'idle';
          this.attack = null;
          spawnDust(this.x, GROUND_Y, '#cbd5e1', 5);
        }
      }
    }
    this.x = clamp(this.x + this.vx * dt, 72, W - 72);
    if (this.state !== 'walk' && this.state !== 'dash' && !(this.state === 'attack' && this.attack && this.attack.vx)) {
      this.vx *= Math.pow(0.001, dt);
    }

    if (this.isGrounded() && (this.state === 'idle' || this.state === 'walk' || this.state === 'crouch')) {
      this.facing = opp.x >= this.x ? 1 : -1;
    }

    // Timers de estados bloqueados
    if (['block', 'hitstun', 'knockdown', 'dizzy', 'dash'].includes(this.state)) {
      if (this.state === 'dizzy' && game.phase === 'finishWindow' && game.finisher && game.finisher.loser === this) {
        this.vx = 0;
        this.vy = 0;
        this.y = GROUND_Y;
        return;
      }
      this.stateTimer -= dt;
      if (this.state === 'dizzy' && !this.isAI) {
        const inp = this.readInput();
        if (inp.punch || inp.kick || inp.special) this.stateTimer -= 0.14;
      }
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.vx = 0;
      }
      return;
    }

    // Golpe em andamento + janela de cancelamento de combo
    if (this.state === 'attack' && this.attack) {
      this.attack.elapsed += dt;
      const a = this.attack;
      if (!this.attackHit && a.reach > 0 && a.elapsed >= a.active0 && a.elapsed <= a.active1) {
        const hx = this.facing === 1 ? this.x : this.x - a.reach;
        const ob = opp.bodyBox();
        const hitX = hx < ob.x + ob.w && hx + a.reach > ob.x;
        const hitY = Math.abs(this.y - opp.y) < 130;
        if (hitX && hitY) {
          this.attackHit = true;
          opp.receiveHit(this, a);
        }
      }

      if (canControl && this.attackHit && a.cancelTo && a.cancelTo.length) {
        if (!this.isAI) {
          const inp = this.readInput();
          if (inp.superBtn && this.superMeter >= MAX_SUPER && a.cancelTo.includes('super')) {
            this.startAttack('superAtk', opp);
            return;
          }
          if (inp.special && a.cancelTo.includes('special')) {
            this.startAttack('specRush', opp);
            return;
          }
          if (inp.kick && a.cancelTo.includes('kick')) {
            this.startAttack('kick', opp);
            return;
          }
        } else if (Math.random() < AI_PROFILES[game.difficulty].combo * dt * 12) {
          const next = a.cancelTo[0];
          if (next === 'kick') {
            this.startAttack('kick', opp);
            return;
          }
          if (next === 'special') {
            this.startAttack('specRush', opp);
            return;
          }
        }
      }

      if (a.elapsed >= a.dur) {
        this.state = this.isGrounded() ? 'idle' : 'jump';
        this.attack = null;
      }
      return;
    }

    if (!canControl || this.state === 'win') {
      this.vx = 0;
      return;
    }

    if (this.isAI) {
      if (this.isDummy) {
        this.vx = 0;
        if (this.isGrounded()) this.state = 'idle';
        return;
      }
      updateFighterAI(this, opp, dt);
      return;
    }

    const inp = this.readInput();
    const spd = this.spec.speed * (this.slowTimer > 0 ? 0.55 : 1);

    // Golpe aéreo
    if (!this.isGrounded()) {
      if (inp.punch || inp.kick) this.startAttack('airKick', opp);
      return;
    }

    // Super Golpe
    if (inp.superBtn && this.superMeter >= MAX_SUPER) {
      this.startAttack('superAtk', opp);
      return;
    }

    // Agarrão (Soco + Chute ou botão AGARRAR somente perto do rival no chão)
    const p1Keys = getP1Keys();
    const inGrabRange = Math.abs(this.x - opp.x) <= 112 && opp.isGrounded() && opp.state !== 'knockdown';
    if (
      inGrabRange &&
      (inp.grab || (inp.punch && inp.kick) || (this.slot === 0 && game.mode !== '2p' && inp.punch && keysDown.has(p1Keys.kick)))
    ) {
      if (this.tryGrab(opp)) return;
    }

    // Especiais direcionais
    if (inp.special) {
      const fwd = (this.facing === 1 && inp.right) || (this.facing === -1 && inp.left);
      const back = (this.facing === 1 && inp.left) || (this.facing === -1 && inp.right);
      if (inp.up || fwd) this.startAttack('specUp', opp);
      else if (back) this.startAttack('specBack', opp);
      else this.startAttack('specProj', opp);
      return;
    }

    if (inp.kick) {
      this.startAttack(inp.down ? 'sweep' : 'kick', opp);
      return;
    }
    if (inp.punch) {
      this.startAttack('punch', opp);
      return;
    }

    // Dash com toque duplo
    if (inp.dashDir !== 0) {
      this.state = 'dash';
      this.stateTimer = 0.16;
      this.vx = inp.dashDir * spd * 1.95;
      spawnDust(this.x, GROUND_Y, '#fff', 5);
      return;
    }

    if (inp.up) {
      this.vy = -this.spec.jump;
      this.vx = (inp.right ? 1 : inp.left ? -1 : 0) * spd * 0.85;
      this.state = 'jump';
      SFX.jump();
      return;
    }

    if (inp.down) {
      this.state = 'crouch';
      this.vx = 0;
      return;
    }
    if (inp.left) {
      this.state = 'walk';
      this.vx = -spd;
    } else if (inp.right) {
      this.state = 'walk';
      this.vx = spd;
    } else {
      this.state = 'idle';
      this.vx = 0;
    }
  }
}
