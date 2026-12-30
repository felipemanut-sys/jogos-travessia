import { W, GROUND_Y, MAX_SUPER, ROUND_TIME, clamp } from '../constants.js';
import { game, focusGameCanvas } from '../state.js';
import { HERO_ORDER, BOSS_LIST, HERO_SPECS, AI_PROFILES, STAGES, getVictoryQuote } from '../data/roster.js';
import { getRivalIntroDialogue } from '../data/comic-callouts.js';
import { SFX } from '../audio/sfx.js';
import {
  getRecords,
  saveRecords,
  saveSession,
  registerArcadeRecord,
  registerSurvivalRecord,
  unlockBosses,
  unlockMedal,
  triggerHaptic
} from '../storage/persistence.js';
import { keysJust, touchJust, getP1Keys } from '../input/controls.js';
import { updateProjectiles, spawnComicImpact, spawnSparks, spawnArc, spawnCrack } from './combat.js';
import { Fighter, registerFighterCallbacks } from './fighter.js';

let uiCallbacks = {
  showOverlay: () => {},
  updateControlsFooter: () => {},
  renderVictory: () => {}
};

export function registerMatchUICallbacks(callbacks = {}) {
  uiCallbacks = { ...uiCallbacks, ...callbacks };
}

export function pickStageName() {
  if (game.stageChoice === 'random') return STAGES[Math.floor(Math.random() * STAGES.length)];
  return game.stageChoice;
}

export function buildArcadeLadder(heroId) {
  const heroSpec = HERO_SPECS[heroId] || HERO_SPECS.vulto;
  const heroUni = heroSpec.universe;
  const rivals = HERO_ORDER.filter((id) => id !== heroSpec.id && HERO_SPECS[id].universe !== heroUni).sort(() => Math.random() - 0.5);
  const bossPool = BOSS_LIST.filter((b) => b !== heroSpec.id);
  const boss = bossPool[Math.floor(Math.random() * bossPool.length)] || BOSS_LIST[0];
  return [...rivals.slice(0, 3), boss];
}

function pickSurvivalEnemy() {
  const fightNum = game.survival.streak + 1;
  const last = game.survival.lastEnemyId;
  // A cada 5 vitórias (luta 5, 10, 15...), entra um dos 4 Chefões
  if (fightNum % 5 === 0) {
    const bossPool = BOSS_LIST.filter((b) => b !== last);
    return bossPool[Math.floor(Math.random() * bossPool.length)] || BOSS_LIST[0];
  }
  const pool = HERO_ORDER.filter((id) => id !== last);
  return pool[Math.floor(Math.random() * pool.length)] || 'seiva';
}

function applySurvivalDifficulty() {
  const order = ['easy', 'medium', 'hard'];
  const baseIdx = Math.max(0, order.indexOf(game.survival.baseDifficulty || 'medium'));
  const step = Math.floor(game.survival.streak / 3);
  game.difficulty = order[Math.min(order.length - 1, baseIdx + step)];
}

export function launchNextSurvivalFight(isFirst = false) {
  applySurvivalDifficulty();
  const enemyId = pickSurvivalEnemy();
  game.survival.lastEnemyId = enemyId;
  game.p2Id = enemyId;
  game.currentStage = STAGES[Math.floor(Math.random() * STAGES.length)];
  const enemyAlt = enemyId === game.p1Id ? !game.p1Alt : Math.random() < 0.3;

  let p1;
  if (isFirst || !game.fighters[0]) {
    p1 = new Fighter(game.p1Id, 0, false, game.p1Alt);
  } else {
    p1 = game.fighters[0];
    const heal = Math.round(p1.maxHp * 0.28);
    p1.hp = clamp(p1.hp + heal, 1, p1.maxHp);
    p1.displayHp = p1.hp;
    p1.wins = 0;
  }

  const p2 = new Fighter(enemyId, 1, true, enemyAlt);
  game.fighters = [p1, p2];
  game.round = 1;
  game.screen = 'playing';
  game.hasActiveMatch = true;
  uiCallbacks.showOverlay(null);
  uiCallbacks.updateControlsFooter();
  startRound(isFirst, !isFirst);
  if (!isFirst) {
    game.bannerText = `DESAFIANTE #${game.survival.streak + 1}`;
    game.bannerSub = `${p2.spec.name} • +28% VIDA!`;
  }
  focusGameCanvas();
}

export function startMatch() {
  if (game.mode === 'arcade') {
    game.survival.active = false;
    game.arcade = {
      active: true,
      stageIdx: 0,
      ladder: buildArcadeLadder(game.p1Id),
      score: 0,
      perfects: 0,
      maxCombo: 0,
      continues: 0
    };
    launchCurrentArcadeFight();
    return;
  }
  if (game.mode === 'survival') {
    game.arcade.active = false;
    game.survival = {
      active: true,
      streak: 0,
      lastEnemyId: null,
      baseDifficulty: game.difficulty
    };
    launchNextSurvivalFight(true);
    return;
  }
  game.arcade.active = false;
  game.survival.active = false;
  game.currentStage = pickStageName();
  const isTrain = game.mode === 'training';
  const p2Alt = game.p1Id === game.p2Id ? !game.p1Alt : game.p2Alt;
  const p1 = new Fighter(game.p1Id, 0, false, game.p1Alt);
  const p2 = new Fighter(game.p2Id, 1, game.mode === '1p' || isTrain, p2Alt);
  if (isTrain) {
    p1.superMeter = MAX_SUPER;
    p2.isDummy = true;
    p2.dummyHealTimer = 0;
  }
  game.fighters = [p1, p2];
  game.round = 1;
  game.screen = 'playing';
  game.hasActiveMatch = true;
  if (!isTrain) saveSession();
  uiCallbacks.showOverlay(null);
  uiCallbacks.updateControlsFooter();
  startRound(!isTrain);
  if (isTrain) {
    game.bannerText = 'MODO TREINO!';
    game.bannerSub = 'TESTE COMBOS E ESPECIAIS!';
    game.phaseTimer = 0.9;
  }
  focusGameCanvas();
}

export function launchCurrentArcadeFight() {
  const idx = game.arcade.stageIdx;
  const enemyId = game.arcade.ladder[idx] || 'eclipse';
  game.p2Id = enemyId;
  game.currentStage = STAGES[Math.min(idx, STAGES.length - 1)];
  const enemyAlt = enemyId === game.p1Id ? !game.p1Alt : false;
  game.fighters = [
    new Fighter(game.p1Id, 0, false, game.p1Alt),
    new Fighter(enemyId, 1, true, enemyAlt)
  ];
  game.round = 1;
  game.screen = 'playing';
  game.hasActiveMatch = true;
  saveSession();
  uiCallbacks.showOverlay(null);
  uiCallbacks.updateControlsFooter();
  startRound(true);
  focusGameCanvas();
}

export function startRound(showDialogue = false, preserveP1Hp = false) {
  game.fighters.forEach((f, idx) => f.resetForRound(preserveP1Hp && idx === 0));
  game.projectiles = [];
  game.effects = [];
  game.hitstop = 0;
  game.superFlash = null;
  game.finisher = null;
  game.shake = 0;
  game.koFlash = 0;
  game.koContrastFlash = 0;
  game.slowMo = 0;
  game.skipIntroRequested = false;
  if (game.round === 1) game.usedFinisher = false;
  game.arenaItem = null;
  game.arenaItemSpawned = false;
  game.arenaItemTimer = 10 + Math.random() * 4;
  game.timer = ROUND_TIME;
  game.phase = 'intro';
  game.introWalkDur = showDialogue ? 0.78 : 0;
  game.introElapsed = 0;
  game.phaseTimer = showDialogue ? 3.35 : 1.4;
  game.introTotal = game.phaseTimer;
  game.victoryBubble = null;
  game.bannerText = game.arcade.active && game.arcade.stageIdx === 3 && game.round === 1 ? 'CHEFÃO FINAL!' : `ROUND ${game.round}`;
  game.bannerSub = 'PREPARE-SE!';
  game.introBubbles = showDialogue ? getRivalIntroDialogue(game.fighters[0].spec.id, game.fighters[1].spec.id) : null;
  SFX.bell();
}

function isDecisiveMatchRound(winner) {
  if (game.survival.active) return true;
  return winner.wins >= 1;
}

function completeKO(winner, loser, opts = {}) {
  game.phase = 'ko';
  game.phaseTimer = opts.fromFinisher ? 1.85 : 1.95;
  game.slowMo = 0.55;
  game.koFlash = 0.52;
  game.koContrastFlash = opts.fromFinisher ? 0.28 : 0.22;
  game.finisher = null;
  game.arenaItem = null;
  winner.wins++;
  winner.state = 'win';
  const isPerfect = winner.hp === winner.maxHp;
  if (winner.slot === 0) {
    if (isPerfect) {
      if (game.arcade.active) game.arcade.perfects++;
      unlockMedal('untouchable');
    }
    if (winner.hp > 0 && winner.hp / winner.maxHp < 0.2) {
      unlockMedal('comeback');
    }
  }
  game.bannerText = opts.fromTimeout
    ? 'TEMPO ESGOTADO!'
    : opts.fromFinisher
      ? 'FINALIZADOR K.O.!'
      : isPerfect
        ? 'PERFECT K.O.!'
        : 'K.O.!';
  game.bannerSub = `${winner.spec.name} VENCE O ROUND!`;
  game.victoryBubble = { fighter: winner, text: getVictoryQuote(winner.spec.id) };
  if (!opts.fromFinisher) {
    SFX.ko();
    triggerHaptic([35, 25, 45]);
  }
  return 'ko';
}

export function handleKO(winner, loser, opts = {}) {
  if (opts.forceKO && game.phase === 'finishWindow') {
    return completeKO(winner, loser, { fromFinisher: false });
  }
  if (game.phase !== 'fight') return 'ignored';

  if (!opts.fromTimeout && !winner.isAI && isDecisiveMatchRound(winner)) {
    game.phase = 'finishWindow';
    game.phaseTimer = 3.0;
    game.projectiles = [];
    game.arenaItem = null;
    game.bannerText = '';
    game.bannerSub = '';
    game.finisher = {
      winner,
      loser,
      stage: 'prompt',
      timer: 3.0,
      maxTimer: 3.0,
      execTimer: 0,
      duration: 1.35,
      struck: false
    };
    SFX.stun();
    return 'finishWindow';
  }

  return completeKO(winner, loser, opts);
}

function triggerHQFinisher(fin) {
  const { winner, loser } = fin;
  fin.stage = 'cinematic';
  fin.execTimer = 0;
  fin.struck = false;
  game.phase = 'finisher';
  game.usedFinisher = true;
  winner.state = 'attack';
  winner.attack = {
    name: 'superAtk',
    dur: fin.duration,
    active0: 0.55,
    active1: 1.05,
    elapsed: 0,
    reach: 0,
    isSuper: true
  };
  winner.attackHit = true;
  winner.vx = 0;
  winner.vy = 0;
  winner.y = GROUND_Y;
  winner.facing = loser.x >= winner.x ? 1 : -1;
  game.superFlash = { fighter: winner, timer: 0.65, maxTimer: 0.65, isFinisher: true };
  if (winner.slot === 0) unlockMedal('maxPower');
  SFX.superFlash();
}

function computeMatchRank(winner) {
  const hpPct = Math.round(clamp(winner.hp / winner.maxHp, 0, 1) * 100);
  const maxCombo = winner.matchMaxCombo || 0;
  const score = Math.round((hpPct / 100) * 70) + Math.min(30, maxCombo * 6) + (game.usedFinisher ? 8 : 0);
  let grade = 'C';
  let label = 'SOBREVIVEU!';
  if (score >= 82) {
    grade = 'S';
    label = 'LENDÁRIO!';
  } else if (score >= 62) {
    grade = 'A';
    label = 'HEROICO!';
  } else if (score >= 42) {
    grade = 'B';
    label = 'BOM COMBATE!';
  }
  return { grade, label, hpPct, maxCombo };
}

export function finishMatch(winner, loser) {
  game.phase = 'matchOver';
  game.screen = 'victory';
  game.hitstop = 0;
  game.superFlash = null;
  game.finisher = null;
  game.koContrastFlash = 0;
  game.introBubbles = null;
  game.arenaItem = null;
  game.arenaItemSpawned = false;
  SFX.win();

  const p1Won = winner.slot === 0;
  if (p1Won) {
    const recordsData = getRecords();
    recordsData.totalWins++;
    if (loser.spec.isBoss) recordsData.bossesDefeated++;
    if (winner.spec.isAlt) unlockMedal('altStyle');
    if (winner.spec.isBoss) unlockMedal('cosmicForce');
    saveRecords();
  }

  const rankInfo = computeMatchRank(winner);

  let victoryInfo = {
    winnerId: winner.spec.id,
    winnerAlt: !!winner.spec.isAlt,
    winnerName: winner.spec.name,
    winnerColor: winner.spec.primary,
    winnerAccent: winner.spec.accent,
    rank: rankInfo.grade,
    rankLabel: rankInfo.label,
    hpPct: rankInfo.hpPct,
    maxCombo: rankInfo.maxCombo,
    usedFinisher: !!game.usedFinisher,
    scoreLine: `Placar final: ${game.fighters[0].wins} x ${game.fighters[1].wins}`,
    quote: `"${getVictoryQuote(winner.spec.id)}"`,
    tag: 'EDIÇÃO ESPECIAL • FIM DE COMBATE!',
    showScoreBox: false,
    scoreHtml: '',
    showNextArcade: game.mode === '1p' && !game.arcade.active && !game.survival.active,
    nextArcadeText: game.mode === '1p' ? 'Próximo Rival →' : ''
  };

  if (game.arcade.active) {
    const isFinal = game.arcade.stageIdx >= game.arcade.ladder.length - 1;
    const timeBonus = Math.round(game.timer) * 40;
    const hpBonus = p1Won ? Math.round(winner.hp) * 35 : 0;
    const bossBonus = p1Won && isFinal ? 5000 : 0;
    const roundScore = p1Won ? 1500 + timeBonus + hpBonus + bossBonus : 0;
    game.arcade.score += roundScore;

    victoryInfo.showScoreBox = true;
    victoryInfo.scoreHtml = `
      <div class="score-row"><span>Luta ${game.arcade.stageIdx + 1}/4 (${game.fighters[1].spec.name})</span><span>+${roundScore.toLocaleString('pt-BR')}</span></div>
      <div class="score-row"><span>Bônus Vida / Tempo / Chefão</span><span>${hpBonus} / ${timeBonus} / ${bossBonus}</span></div>
      <div class="score-row"><span>PONTUAÇÃO DO TORNEIO</span><span>${game.arcade.score.toLocaleString('pt-BR')} PTS</span></div>`;

    if (p1Won && !isFinal) {
      victoryInfo.tag = `VITÓRIA NA LUTA ${game.arcade.stageIdx + 1}/4!`;
      victoryInfo.nextArcadeText =
        game.arcade.stageIdx === 2
          ? 'ENFRENTAR CHEFÃO FINAL!'
          : `Próximo Rival (${game.arcade.stageIdx + 2}/4)`;
      victoryInfo.showNextArcade = true;
    } else if (p1Won && isFinal) {
      const newlyUnlocked = unlockBosses();
      unlockMedal('arcadeChamp');
      victoryInfo.tag = 'CAMPEÃO DO MULTIVERSO!';
      if (newlyUnlocked) {
        victoryInfo.scoreHtml += `<div class="score-row"><span>🏆 DESBLOQUEIO ESPECIAL</span><span>4 CHEFÕES LIBERADOS!</span></div>`;
      }
      registerArcadeRecord(winner.spec.name, game.arcade.score, AI_PROFILES[game.difficulty].label, 'CAMPEÃO!');
      game.arcade.active = false;
      saveSession();
    } else {
      victoryInfo.tag = 'DERROTA NO TORNEIO!';
      victoryInfo.nextArcadeText = 'CONTINUE (-25% pts)';
      victoryInfo.showNextArcade = true;
      registerArcadeRecord(
        game.fighters[0].spec.name,
        game.arcade.score,
        AI_PROFILES[game.difficulty].label,
        `Luta ${game.arcade.stageIdx + 1}/4`
      );
    }
  } else if (game.survival.active) {
    const heroName = game.fighters[0].spec.name;
    const streak = game.survival.streak;
    const isNewRecord = registerSurvivalRecord(heroName, streak);
    const best = getRecords().bestSurvival;
    victoryInfo.tag = isNewRecord && streak > 0 ? 'NOVO RECORDE NA SOBREVIVÊNCIA!' : 'FIM DA SOBREVIVÊNCIA!';
    victoryInfo.scoreLine = `Sequência alcançada: ${streak} ${streak === 1 ? 'vitória' : 'vitórias'} com ${heroName}`;
    victoryInfo.showScoreBox = true;
    victoryInfo.scoreHtml = `
      <div class="score-row"><span>Vitórias Seguidas</span><span>${streak}</span></div>
      <div class="score-row"><span>Herói Utilizado</span><span>${heroName}</span></div>
      <div class="score-row"><span>Recorde de Sobrevivência</span><span>${best.streak} (${best.hero || heroName})</span></div>`;
    game.difficulty = game.survival.baseDifficulty || game.difficulty;
    game.survival.active = false;
    saveSession();
  }

  uiCallbacks.renderVictory(victoryInfo);
  uiCallbacks.showOverlay('victory');
}

function tickEffects(rawDt) {
  for (let i = game.effects.length - 1; i >= 0; i--) {
    const e = game.effects[i];
    e.life -= rawDt;
    if (e.kind === 'dust') {
      e.x += e.vx * rawDt;
      e.y += e.vy * rawDt;
    }
    if (e.life <= 0) game.effects.splice(i, 1);
  }
}

function updateArenaItem(dt, f1, f2) {
  if (!f1 || !f2 || f1.hp <= 0 || f2.hp <= 0) return;

  if (!game.arenaItemSpawned) {
    game.arenaItemTimer -= dt;
    if (game.arenaItemTimer <= 0) {
      const types = ['heal', 'super', 'shield'];
      const type = types[Math.floor(Math.random() * types.length)];
      game.arenaItemSpawned = true;
      game.arenaItem = {
        type,
        x: W * 0.5 + (Math.random() - 0.5) * 200,
        y: 112,
        groundY: GROUND_Y - 26,
        landed: false,
        age: 0,
        life: 14
      };
    }
    return;
  }

  const item = game.arenaItem;
  if (!item) return;

  item.age += dt;
  item.life -= dt;
  if (!item.landed) {
    item.y += 185 * dt;
    item.x += Math.sin(item.age * 4) * 22 * dt;
    if (item.y >= item.groundY) {
      item.y = item.groundY;
      item.landed = true;
    }
  }

  for (const f of [f1, f2]) {
    if (f.hp <= 0) continue;
    if (Math.abs(f.x - item.x) < 58 && Math.abs((f.y - 84) - item.y) < 96) {
      if (item.type === 'heal') {
        const heal = Math.round(f.maxHp * 0.18);
        f.hp = clamp(f.hp + heal, 1, f.maxHp);
        f.displayHp = Math.max(f.displayHp, f.hp);
        spawnComicImpact(f.x, f.y - 165, '+VIDA!', '#4ade80');
        spawnSparks(f.x, f.y - 95, '#4ade80', 8, 85);
      } else if (item.type === 'super') {
        f.superMeter = clamp(f.superMeter + Math.round(MAX_SUPER * 0.4), 0, MAX_SUPER);
        spawnComicImpact(f.x, f.y - 165, '+SUPER!', '#38bdf8');
        spawnSparks(f.x, f.y - 95, '#38bdf8', 8, 85);
      } else {
        f.itemShield = true;
        spawnComicImpact(f.x, f.y - 165, 'ESCUDO!', '#facc15');
        spawnSparks(f.x, f.y - 95, '#facc15', 8, 85);
      }
      SFX.combo(3);
      game.arenaItem = null;
      return;
    }
  }

  if (item.life <= 0) {
    game.arenaItem = null;
  }
}

function isFinisherTriggered(winner) {
  if (touchJust.has('super') || keysJust.has('KeyI') || keysJust.has('Space')) return true;
  if (winner.slot === 0) {
    const k = getP1Keys();
    return keysJust.has(k.super);
  }
  return keysJust.has('Numpad5');
}

export function updateMatch(rawDt) {
  if (game.medalToast) {
    game.medalToast.timer -= rawDt;
    if (game.medalToast.timer <= 0) game.medalToast = null;
  }
  if (game.superFlash) {
    game.superFlash.timer -= rawDt;
    if (game.superFlash.timer <= 0) game.superFlash = null;
  }
  if (game.koFlash > 0) game.koFlash = Math.max(0, game.koFlash - rawDt);
  if (game.koContrastFlash > 0) game.koContrastFlash = Math.max(0, game.koContrastFlash - rawDt);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - rawDt * 45);
  if (game.hitstop > 0) {
    game.hitstop = Math.max(0, game.hitstop - rawDt);
    tickEffects(rawDt);
    return;
  }

  const dt = game.slowMo > 0 ? ((game.slowMo = Math.max(0, game.slowMo - rawDt)), rawDt * 0.26) : rawDt;
  const [f1, f2] = game.fighters;

  if (game.phase === 'intro') {
    game.introElapsed = (game.introElapsed || 0) + rawDt;
    game.phaseTimer -= rawDt;
    const anyInput = game.introElapsed > 0.14 && (keysJust.size > 0 || touchJust.size > 0 || game.skipIntroRequested);
    if (anyInput) {
      game.skipIntroRequested = false;
      game.introWalkDur = 0;
      game.introBubbles = null;
      game.phase = 'fight';
      game.phaseTimer = 0;
      game.bannerText = '';
      game.bannerSub = '';
    } else if (game.phaseTimer <= 0.5) {
      game.bannerText = 'LUTAR!';
      game.bannerSub = '';
      game.introBubbles = null;
    }
    if (game.phase === 'intro' && game.phaseTimer <= 0) {
      game.phase = 'fight';
      game.bannerText = '';
    }
  } else if (game.phase === 'fight') {
    if (game.mode === 'training') {
      if (f1 && f1.state !== 'attack') {
        f1.superMeter = clamp(f1.superMeter + dt * 45, 0, MAX_SUPER);
      }
      if (f2 && f2.hp < f2.maxHp && f2.state !== 'hitstun' && f2.state !== 'knockdown') {
        f2.dummyHealTimer = Math.max(0, (f2.dummyHealTimer || 0) - dt);
        if (f2.dummyHealTimer <= 0) {
          f2.hp = Math.min(f2.maxHp, f2.hp + dt * 110);
          f2.trailHp = Math.max(f2.trailHp || f2.hp, f2.hp);
          f2.displayHp = f2.trailHp;
        }
      }
    } else {
      game.timer = Math.max(0, game.timer - dt);
      updateArenaItem(dt, f1, f2);
      if (game.timer <= 0) {
        const w = f1.hp >= f2.hp ? f1 : f2;
        const l = w === f1 ? f2 : f1;
        handleKO(w, l, { fromTimeout: true });
      }
    }
  } else if (game.phase === 'finishWindow' && game.finisher) {
    const fin = game.finisher;
    fin.timer = Math.max(0, fin.timer - rawDt);
    if (isFinisherTriggered(fin.winner)) {
      triggerHQFinisher(fin);
    } else if (fin.timer <= 0) {
      fin.loser.state = 'knockdown';
      fin.loser.stateTimer = 2.5;
      fin.loser.vx = -fin.loser.facing * 320;
      fin.loser.vy = -420;
      completeKO(fin.winner, fin.loser, { fromFinisher: false });
    }
  } else if (game.phase === 'finisher' && game.finisher) {
    const fin = game.finisher;
    const { winner, loser } = fin;
    fin.execTimer += rawDt;
    if (fin.execTimer < 0.56) {
      const targetX = clamp(loser.x - winner.facing * 92, 90, W - 90);
      winner.x += (targetX - winner.x) * Math.min(1, rawDt * 12);
    }
    if (fin.execTimer >= 0.58 && !fin.struck) {
      fin.struck = true;
      game.shake = 26;
      game.koContrastFlash = 0.28;
      game.hitstop = 0.11;
      SFX.hitHeavy();
      SFX.ko();
      triggerHaptic([40, 20, 50]);
      spawnComicImpact(loser.x, loser.y - 125, 'KRA-KOOM!', '#ffd21f', { giant: true, life: 1.05, rot: -0.06 });
      spawnSparks(loser.x, loser.y - 105, '#ffd21f', 16, 150, 0.55);
      spawnSparks(loser.x, loser.y - 105, '#c084fc', 12, 130, 0.5);
      spawnArc(loser.x, loser.y - 105, '#fde047', 110);
      spawnCrack(loser.x);
      loser.state = 'knockdown';
      loser.stateTimer = 2.6;
      loser.vx = -loser.facing * 520;
      loser.vy = -560;
    }
    if (fin.execTimer >= fin.duration) {
      completeKO(winner, loser, { fromFinisher: true });
    }
  } else if (game.phase === 'ko') {
    game.phaseTimer -= rawDt;
    if (game.phaseTimer <= 0) {
      game.phase = 'roundOver';
      game.phaseTimer = 0.8;
    }
  } else if (game.phase === 'roundOver') {
    game.phaseTimer -= rawDt;
    if (game.phaseTimer <= 0) {
      if (game.survival.active) {
        if (f1.wins >= 1) {
          game.survival.streak++;
          const recordsData = getRecords();
          recordsData.totalWins++;
          if (f2.spec.isBoss) recordsData.bossesDefeated++;
          if (f1.spec.isAlt) unlockMedal('altStyle');
          if (f1.spec.isBoss) unlockMedal('cosmicForce');
          if (game.survival.streak >= 5) unlockMedal('survivor5');
          registerSurvivalRecord(f1.spec.name, game.survival.streak);
          saveRecords();
          launchNextSurvivalFight(false);
        } else {
          finishMatch(f2, f1);
        }
      } else if (f1.wins >= 2 || f2.wins >= 2) {
        finishMatch(f1.wins >= 2 ? f1 : f2, f1.wins >= 2 ? f2 : f1);
      } else {
        game.round++;
        startRound(false);
      }
    }
  }

  const canF1 = game.phase === 'fight' || (game.phase === 'finishWindow' && game.finisher && game.finisher.winner === f1);
  const canF2 = game.phase === 'fight' || (game.phase === 'finishWindow' && game.finisher && game.finisher.winner === f2);
  f1.update(dt, f2, canF1);
  f2.update(dt, f1, canF2);

  // Empurrão suave para não sobrepor lutadores
  const overlap = 82 - Math.abs(f1.x - f2.x);
  if (overlap > 0 && Math.abs(f1.y - f2.y) < 110) {
    const push = overlap * 0.5;
    if (f1.x < f2.x) {
      f1.x = clamp(f1.x - push, 72, W - 72);
      f2.x = clamp(f2.x + push, 72, W - 72);
    } else {
      f1.x = clamp(f1.x + push, 72, W - 72);
      f2.x = clamp(f2.x - push, 72, W - 72);
    }
  }

  updateProjectiles(dt);
  tickEffects(rawDt);

  // Sincroniza brilho reativo do botão SUPER no celular (apenas quando o estado muda)
  const supBtn = document.getElementById('btnTouchSuper');
  if (supBtn && f1) {
    const finNow = game.phase === 'finishWindow' && !!(game.finisher && game.finisher.winner === f1);
    const readyNow = finNow || f1.superMeter >= MAX_SUPER;
    if (supBtn.dataset.ready !== String(readyNow)) {
      supBtn.dataset.ready = String(readyNow);
      supBtn.classList.toggle('super-ready', readyNow);
    }
    if (supBtn.dataset.fin !== String(finNow)) {
      supBtn.dataset.fin = String(finNow);
      supBtn.classList.toggle('finalize-now', finNow);
      supBtn.textContent = finNow ? 'FINALIZE!' : 'SUPER';
    }
  }
}

registerFighterCallbacks({ onKO: handleKO });
