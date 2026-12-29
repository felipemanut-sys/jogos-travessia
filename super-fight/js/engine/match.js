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
  unlockMedal
} from '../storage/persistence.js';
import { updateProjectiles, spawnComicImpact, spawnSparks } from './combat.js';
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
  const p2Alt = game.p1Id === game.p2Id ? !game.p1Alt : game.p2Alt;
  game.fighters = [
    new Fighter(game.p1Id, 0, false, game.p1Alt),
    new Fighter(game.p2Id, 1, game.mode === '1p', p2Alt)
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
  game.shake = 0;
  game.koFlash = 0;
  game.slowMo = 0;
  game.arenaItem = null;
  game.arenaItemSpawned = false;
  game.arenaItemTimer = 10 + Math.random() * 4;
  game.timer = ROUND_TIME;
  game.phase = 'intro';
  game.phaseTimer = showDialogue ? 2.8 : 1.5;
  game.victoryBubble = null;
  game.bannerText = game.arcade.active && game.arcade.stageIdx === 3 && game.round === 1 ? 'CHEFÃO FINAL!' : `ROUND ${game.round}`;
  game.bannerSub = 'PREPARE-SE!';
  game.introBubbles = showDialogue ? getRivalIntroDialogue(game.fighters[0].spec.id, game.fighters[1].spec.id) : null;
  SFX.bell();
}

export function handleKO(winner) {
  if (game.phase !== 'fight') return;
  game.phase = 'ko';
  game.phaseTimer = 2.0;
  game.slowMo = 0.9;
  game.koFlash = 0.5;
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
  game.bannerText = isPerfect ? 'PERFECT K.O.!' : 'K.O.!';
  game.bannerSub = `${winner.spec.name} VENCE O ROUND!`;
  game.victoryBubble = { fighter: winner, text: getVictoryQuote(winner.spec.id) };
  SFX.ko();
}

export function finishMatch(winner, loser) {
  game.phase = 'matchOver';
  game.screen = 'victory';
  game.hitstop = 0;
  game.superFlash = null;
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

  let victoryInfo = {
    winnerName: winner.spec.name,
    scoreLine: `Placar final: ${game.fighters[0].wins} x ${game.fighters[1].wins}`,
    quote: `"${getVictoryQuote(winner.spec.id)}"`,
    tag: 'FIM DE COMBATE!',
    showScoreBox: false,
    scoreHtml: '',
    showNextArcade: false,
    nextArcadeText: ''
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
          : `Próxima Luta (${game.arcade.stageIdx + 2}/4)`;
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
  if (game.shake > 0) game.shake = Math.max(0, game.shake - rawDt * 45);
  if (game.hitstop > 0) {
    game.hitstop = Math.max(0, game.hitstop - rawDt);
    tickEffects(rawDt);
    return;
  }

  const dt = game.slowMo > 0 ? ((game.slowMo -= rawDt), rawDt * 0.32) : rawDt;
  const [f1, f2] = game.fighters;

  if (game.phase === 'intro') {
    game.phaseTimer -= rawDt;
    if (game.phaseTimer < 0.7) {
      game.bannerText = 'LUTEM!';
      game.bannerSub = '';
      game.introBubbles = null;
    }
    if (game.phaseTimer <= 0) {
      game.phase = 'fight';
      game.bannerText = '';
    }
  } else if (game.phase === 'fight') {
    game.timer = Math.max(0, game.timer - dt);
    updateArenaItem(dt, f1, f2);
    if (game.timer <= 0) {
      const w = f1.hp >= f2.hp ? f1 : f2;
      const l = w === f1 ? f2 : f1;
      handleKO(w, l);
      game.bannerText = 'TEMPO ESGOTADO!';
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

  const canControl = game.phase === 'fight';
  f1.update(dt, f2, canControl);
  f2.update(dt, f1, canControl);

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
}

registerFighterCallbacks({ onKO: handleKO });
