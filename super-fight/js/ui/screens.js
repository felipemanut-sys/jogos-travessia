import { $ } from '../constants.js';
import { game, focusGameCanvas } from '../state.js';
import { HERO_ORDER, HERO_SPECS, AI_PROFILES } from '../data/roster.js';
import { BOSS_ORDER, ALT_COSTUMES } from '../data/alt-costumes.js';
import { MEDALS } from '../data/medals.js';
import { getSpecialCallout } from '../data/comic-callouts.js';
import {
  SFX,
  isSoundEnabled,
  toggleSound,
  isMusicEnabled,
  toggleMusic,
  getMusicVolume,
  setMusicVolume,
  getSfxVolume,
  setSfxVolume,
  unlockAudio
} from '../audio/sfx.js';
import { getRecords, clearRecords, getSavedSession, areBossesUnlocked, hasMedal, isHapticEnabled, toggleHaptic } from '../storage/persistence.js';
import {
  KEY_PRESETS,
  ACTION_LABELS,
  getP1Keys,
  setP1Keys,
  getActiveScheme,
  setActiveScheme,
  getListeningAction,
  setListeningAction,
  prettyKey,
  saveKeys,
  initTouchControls
} from '../input/controls.js';
import { startMatch, launchCurrentArcadeFight } from '../engine/match.js';
import { drawPortrait } from '../render/fighters.js';
import { onSpriteAssetLoaded } from '../render/sprites.js';

let overlays = null;

function getOverlays() {
  if (!overlays) {
    overlays = {
      home: $('homeOverlay'),
      setup: $('setupOverlay'),
      challenge: $('challengeOverlay'),
      pause: $('pauseOverlay'),
      settings: $('settingsOverlay'),
      victory: $('victoryOverlay'),
      records: $('recordsOverlay')
    };
  }
  return overlays;
}

export function showOverlay(name) {
  const map = getOverlays();
  Object.entries(map).forEach(([k, el]) => el.classList.toggle('hidden', k !== name));
  document.body.classList.toggle('clean-screen', name === 'home' || name === 'setup' || name === 'challenge');
  if (name === 'home' || name === 'setup' || name === 'challenge') {
    game.hitstop = 0;
    game.superFlash = null;
    game.finisher = null;
    game.koContrastFlash = 0;
    game.introBubbles = null;
    game.arenaItem = null;
    game.arenaItemSpawned = false;
    game.medalToast = null;
  }
  if (name === 'home') updateHomeButtons();
}

export function updateHomeButtons() {
  const canResume = game.hasActiveMatch || !!getSavedSession();
  $('btnHomeContinue').classList.toggle('hidden', !canResume);
}

export function continueSavedGame() {
  if (game.hasActiveMatch && game.fighters.length === 2 && game.phase !== 'matchOver') {
    game.screen = 'playing';
    showOverlay(null);
    updateControlsFooter();
    focusGameCanvas();
    return;
  }
  const saved = getSavedSession();
  if (saved) {
    game.mode = saved.mode || 'arcade';
    game.difficulty = saved.difficulty || 'medium';
    game.p1Id = HERO_SPECS[saved.p1Id] ? saved.p1Id : 'vulto';
    game.p2Id = HERO_SPECS[saved.p2Id] ? saved.p2Id : 'seiva';
    game.p1Alt = !!saved.p1Alt;
    game.p2Alt = !!saved.p2Alt;
    game.stageChoice = saved.stageChoice || 'gotham';
    updateDifficultyButtons();
    updateStageButtons();
    const validLadder =
      saved.arcade &&
      saved.arcade.active &&
      Array.isArray(saved.arcade.ladder) &&
      saved.arcade.ladder.every((id) => !!HERO_SPECS[id]);
    if (validLadder) {
      game.arcade = { ...saved.arcade, ladder: [...saved.arcade.ladder] };
      launchCurrentArcadeFight();
      return;
    }
    startMatch();
  }
}

export function togglePause() {
  if (game.screen === 'playing') {
    game.screen = 'paused';
    updatePauseMoves();
    showOverlay('pause');
  } else if (game.screen === 'paused') {
    game.screen = 'playing';
    showOverlay(null);
    focusGameCanvas();
  }
}

export function updateSchemeButtons() {
  const scheme = getActiveScheme();
  $('btnKeysSplit').classList.toggle('active-pick', scheme === 'split');
  $('btnKeysArrows').classList.toggle('active-pick', scheme === 'arrows');
}

export function updateDifficultyButtons() {
  document.querySelectorAll('.diff-btn').forEach((b) => {
    b.classList.toggle('active-pick', b.dataset.diff === game.difficulty);
  });
}

export function updateStageButtons() {
  document.querySelectorAll('.stage-btn').forEach((b) => {
    b.classList.toggle('active-pick', b.dataset.stage === game.stageChoice);
  });
}

export function updateControlsFooter() {
  if (game.mode === '2p') {
    $('controlsFooter').innerHTML =
      '<strong>J1:</strong> WASD mover • F Soco • G Chute • H Especial • T Super &nbsp;|&nbsp; <strong>J2:</strong> Setas mover • J/Num1 Soco • K/Num2 Chute • L/Num3 Especial • I/Num5 Super &nbsp;|&nbsp; <strong>P:</strong> Pausa';
  } else {
    const k = getP1Keys();
    $('controlsFooter').innerHTML =
      `<strong>Mover:</strong> ${prettyKey(k.left)}/${prettyKey(k.right)}/${prettyKey(k.up)}/${prettyKey(k.down)} &nbsp;|&nbsp; <strong>Soco:</strong> ${prettyKey(k.punch)} &nbsp;•&nbsp; <strong>Chute:</strong> ${prettyKey(k.kick)} &nbsp;•&nbsp; <strong>Especial:</strong> ${prettyKey(k.special)} &nbsp;•&nbsp; <strong>Super:</strong> ${prettyKey(k.super)} / Espaço &nbsp;|&nbsp; <strong>Agarrar:</strong> Soco+Chute perto`;
  }
}

export function updatePauseMoves() {
  const list =
    game.fighters.length === 2
      ? game.fighters.map((f) => f.spec)
      : [HERO_SPECS[game.p1Id], HERO_SPECS[game.p2Id]];

  const quick = $('pauseQuickCard');
  if (quick) {
    const k = getP1Keys();
    const p1 = list[0];
    const spCallout = getSpecialCallout(p1.id);
    quick.innerHTML = `
      <div class="quick-row">
        <span class="quick-badge">⌨️ TECLADO</span>
        <span><strong>${prettyKey(k.left)}/${prettyKey(k.right)}</strong> Mover (Trás defende) • <strong>${prettyKey(k.up)}</strong> Pular • <strong>${prettyKey(k.punch)}</strong> Soco • <strong>${prettyKey(k.kick)}</strong> Chute • <strong>${prettyKey(k.special)}</strong> Especial • <strong>${prettyKey(k.super)}</strong> Super</span>
      </div>
      <div class="quick-row">
        <span class="quick-badge">📱 TOQUE</span>
        <span><strong>D-Pad</strong> Mover/Pular/Defender • <strong>SOCO / CHUTE / ESP. / SUPER / AGARRAR</strong> na direita</span>
      </div>
      <div class="quick-row special-row">
        <span class="quick-badge hot">💥 ESPECIAL (${p1.name})</span>
        <span><strong>${spCallout.name}</strong> — Barra de Super em 100%</span>
      </div>`;
  }

  $('pauseMovesGrid').innerHTML = list
    .map(
      (sp, i) => `
      <div class="moves-card">
        <h4>${i === 0 ? 'J1' : game.mode === '2p' ? 'J2' : 'RIVAL'}: ${sp.name}</h4>
        <ul>${sp.moves.map(([m, cmd]) => `<li><strong>${m}</strong><span>${cmd}</span></li>`).join('')}</ul>
      </div>`
    )
    .join('');
}

export function renderKeysTable() {
  const listeningAction = getListeningAction();
  const p1Keys = getP1Keys();
  $('keysListenMsg').textContent = listeningAction
    ? `Pressione agora a nova tecla para "${ACTION_LABELS[listeningAction]}" (ESC cancela)...`
    : 'Clique em "Alterar" e pressione a tecla desejada (salvo automaticamente).';
  $('keysTableBody').innerHTML = Object.entries(ACTION_LABELS)
    .map(
      ([act, lbl]) => `
      <tr>
        <td><strong>${lbl}</strong></td>
        <td>${prettyKey(p1Keys[act])}</td>
        <td><button class="comic-btn ${listeningAction === act ? 'danger' : 'blue'}" data-rebind="${act}" type="button">${listeningAction === act ? 'Aguardando...' : 'Alterar'}</button></td>
      </tr>`
    )
    .join('');
  $('keysTableBody')
    .querySelectorAll('[data-rebind]')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        setListeningAction(btn.dataset.rebind);
        renderKeysTable();
      });
    });
}

export function renderRecordsModal() {
  const recordsData = getRecords();
  const surv = recordsData.bestSurvival || { streak: 0, hero: '' };
  const survText = surv.streak > 0 ? `${surv.streak} (${surv.hero})` : '0';
  $('careerStatsStrip').innerHTML = `
    <span>Vitórias: <strong>${recordsData.totalWins}</strong></span>
    <span>Maior Combo: <strong>${recordsData.maxCombo} hits</strong></span>
    <span>Chefões Derrotados: <strong>${recordsData.bossesDefeated}</strong></span>
    <span>Sobrevivência: <strong>${survText}</strong></span>`;
  const tbody = $('recordsTableBody');
  tbody.innerHTML = recordsData.top.length
    ? recordsData.top
        .map(
          (r, i) =>
            `<tr><td><strong>#${i + 1}</strong></td><td>${r.hero}</td><td><strong>${r.score.toLocaleString('pt-BR')}</strong></td><td>${r.diff}</td><td>${r.result}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="5">Nenhum torneio registrado ainda. Jogue o Modo Torneio Fliperama!</td></tr>';

  const medalsGrid = $('medalsGrid');
  const medalsCount = $('medalsCount');
  if (medalsGrid) {
    let unlockedTotal = 0;
    medalsGrid.innerHTML = MEDALS.map((m) => {
      const done = hasMedal(m.id);
      if (done) unlockedTotal++;
      return `
        <div class="medal-item ${done ? 'unlocked' : 'locked'}">
          <span class="medal-icon">${done ? m.icon : '🔒'}</span>
          <div class="medal-info">
            <strong>${m.name}</strong>
            <span>${m.desc}</span>
          </div>
        </div>`;
    }).join('');
    if (medalsCount) medalsCount.textContent = `${unlockedTotal}/${MEDALS.length}`;
  }
}

export function renderVictoryModal(info) {
  const overlay = $('victoryOverlay');
  const panel = overlay ? overlay.querySelector('.comic-panel') : null;
  if (panel) panel.classList.add('victory-cover-panel');

  $('victoryTag').textContent = info.tag;
  $('victoryWinner').textContent = `${info.winnerName} VENCE!`;
  $('victorySub').textContent = info.scoreLine;
  $('victoryQuote').textContent = info.quote;

  if (panel) {
    let coverRow = $('victoryCoverRow');
    if (!coverRow) {
      coverRow = document.createElement('div');
      coverRow.id = 'victoryCoverRow';
      coverRow.className = 'victory-cover-row';
      const tagEl = $('victoryTag');
      if (tagEl && tagEl.nextSibling) {
        panel.insertBefore(coverRow, tagEl.nextSibling);
      } else {
        panel.prepend(coverRow);
      }
    }
    const rank = (info.rank || 'B').toUpperCase();
    const rankClass = `rank-${rank.toLowerCase()}`;
    const wid = info.winnerId || 'vulto';
    coverRow.innerHTML = `
      <div class="victory-portrait-frame" style="--winner-accent:${info.winnerAccent || '#ffd21f'}">
        <img class="victory-portrait-img" src="assets/portraits/${wid}.webp" alt="${info.winnerName}" decoding="async" />
        ${info.winnerAlt ? '<span class="victory-alt-chip">TRAJE ALT</span>' : ''}
      </div>
      <div class="victory-cover-stats">
        <div class="victory-rank-wrap">
          <div class="victory-rank-badge ${rankClass}" aria-label="Nota ${rank}">${rank}</div>
          <div class="victory-rank-meta">
            <span class="victory-rank-title">NOTA DA PARTIDA</span>
            <strong>${info.rankLabel || 'COMBATE!'}</strong>
          </div>
        </div>
        <div class="victory-meta-pills">
          <span>❤️ Vida: <strong>${info.hpPct ?? 100}%</strong></span>
          <span>💥 Maior Combo: <strong>${info.maxCombo ?? 0} hits</strong></span>
          ${info.usedFinisher ? '<span class="pill-finisher">⚡ FINALIZADOR HQ!</span>' : ''}
        </div>
      </div>`;

    const imgEl = coverRow.querySelector('img');
    if (imgEl) {
      imgEl.addEventListener('error', () => {
        const fb = document.createElement('canvas');
        fb.width = 96;
        fb.height = 96;
        fb.className = 'victory-portrait-img';
        drawPortrait(fb.getContext('2d'), wid, 0, 0, 96, !!info.winnerAlt);
        imgEl.replaceWith(fb);
      });
    }
  }

  const scoreBox = $('victoryScoreBox');
  const nextBtn = $('btnNextArcade');
  scoreBox.classList.toggle('hidden', !info.showScoreBox);
  if (info.showScoreBox) scoreBox.innerHTML = info.scoreHtml;

  nextBtn.classList.toggle('hidden', !info.showNextArcade);
  if (info.showNextArcade) nextBtn.textContent = info.nextArcadeText;
}

function refreshVSPortraits() {
  const isArc = game.mode === 'arcade';
  const isSurv = game.mode === 'survival';
  const isSoloPick = isArc || isSurv;
  const s1 = HERO_SPECS[game.p1Id] || HERO_SPECS.vulto;
  const s2 = isArc
    ? HERO_SPECS[s1.universe === 'VANGUARDA' ? 'eclipse' : 'tita']
    : isSurv
      ? HERO_SPECS.eclipse
      : (HERO_SPECS[game.p2Id] || HERO_SPECS.seiva);
  const effectiveP2Alt = !isSoloPick && game.p1Id === game.p2Id ? !game.p1Alt : game.p2Alt;
  const c1 = $('slotCanvasP1');
  const c2 = $('slotCanvasP2');
  if (c1) drawPortrait(c1.getContext('2d'), s1.id, 0, 0, 64, !!game.p1Alt);
  if (c2) drawPortrait(c2.getContext('2d'), s2.id, 0, 0, 64, !isSoloPick && !!effectiveP2Alt);
}

onSpriteAssetLoaded((kind) => {
  if (kind === 'portrait' && game.screen === 'challenge') {
    refreshVSPortraits();
  }
});

export function renderSelectScreen() {
  if (!HERO_SPECS[game.p1Id]) game.p1Id = 'vulto';
  if (!HERO_SPECS[game.p2Id]) game.p2Id = 'seiva';

  const isArc = game.mode === 'arcade';
  const isSurv = game.mode === 'survival';
  const isTrain = game.mode === 'training';
  const isSoloPick = isArc || isSurv;
  const bossesFree = areBossesUnlocked();

  $('selectModeTag').textContent = isArc
    ? `DESAFIO • TORNEIO FLIPERAMA (${AI_PROFILES[game.difficulty].label})`
    : isSurv
      ? `DESAFIO • SOBREVIVÊNCIA (${AI_PROFILES[game.difficulty].label})`
      : isTrain
        ? 'DESAFIO • MODO TREINO (PRÁTICA LIVRE)'
        : game.mode === '1p'
          ? `DESAFIO • LUTA LIVRE 1P (${AI_PROFILES[game.difficulty].label})`
          : 'DESAFIO • VERSUS 2 JOGADORES';
  $('selectStageBar').classList.toggle('hidden', isSoloPick);
  $('arcadeRouteBar').classList.toggle('hidden', !isArc);
  $('btnStartFight').textContent = isArc
    ? 'INICIAR TORNEIO!'
    : isSurv
      ? 'INICIAR SOBREVIVÊNCIA!'
      : isTrain
        ? 'INICIAR TREINO!'
        : 'IR PARA A LUTA!';

  const s1 = HERO_SPECS[game.p1Id];
  const s2 = isArc
    ? HERO_SPECS[s1.universe === 'VANGUARDA' ? 'eclipse' : 'tita']
    : isSurv
      ? HERO_SPECS.eclipse
      : HERO_SPECS[game.p2Id];

  // Se P1 e P2 escolherem o mesmo personagem, P2 usa automaticamente o traje oposto
  const effectiveP2Alt = !isSoloPick && game.p1Id === game.p2Id ? !game.p1Alt : game.p2Alt;

  $('slotCardP1').classList.toggle('targeting', isSoloPick || game.selectingSlot === 0);
  $('slotCardP2').classList.toggle('targeting', !isSoloPick && game.selectingSlot === 1);
  $('slotLabelP1').textContent = isSoloPick || game.selectingSlot === 0 ? 'SEU HERÓI (ESCOLHENDO)' : 'JOGADOR 1';
  $('slotLabelP2').textContent = isArc
    ? 'CHEFÃO FINAL DO TORNEIO'
    : isSurv
      ? 'FILA INFINITA'
      : (isTrain ? 'BONECO DE TREINO' : game.mode === '1p' ? 'COMPUTADOR' : 'JOGADOR 2') + (game.selectingSlot === 1 ? ' (ESCOLHENDO)' : '');
  $('slotNameP1').textContent = s1.name;
  $('slotHintP1').textContent = s1.styleHint;
  $('slotNameP2').textContent = isSurv ? 'RIVAIS ALEATÓRIOS' : isArc ? 'CHEFÃO DO CAOS' : s2.name;
  $('slotHintP2').textContent = isArc
    ? '3 rivais da facção oposta + 1 dos 4 Chefões!'
    : isSurv
      ? 'Recupera +28% vida por vitória • Chefões a cada 5!'
      : s2.styleHint;

  const btnAltP1 = $('btnAltP1');
  const btnAltP2 = $('btnAltP2');
  if (btnAltP1) {
    const alt1 = ALT_COSTUMES[s1.id];
    btnAltP1.textContent = game.p1Alt && alt1 ? `Traje: ${alt1.label}` : 'Traje: Clássico';
    btnAltP1.classList.toggle('alt-on', !!game.p1Alt);
  }
  if (btnAltP2) {
    btnAltP2.classList.toggle('hidden', isSoloPick);
    const alt2 = ALT_COSTUMES[s2.id];
    btnAltP2.textContent = effectiveP2Alt && alt2 ? `Traje: ${alt2.label}` : 'Traje: Clássico';
    btnAltP2.classList.toggle('alt-on', !!effectiveP2Alt);
  }

  refreshVSPortraits();

  const hintEl = $('bossUnlockHint');
  if (hintEl) {
    hintEl.classList.toggle('hidden', bossesFree);
  }

  const grid = $('rosterGrid');
  grid.innerHTML = '';
  const fullOrder = [...HERO_ORDER, ...BOSS_ORDER];
  fullOrder.forEach((hid) => {
    const sp = HERO_SPECS[hid];
    const isBoss = !!sp.isBoss;
    const isLocked = isBoss && !bossesFree;
    const isP1 = game.p1Id === hid;
    const isP2 = !isSoloPick && game.p2Id === hid;
    const card = document.createElement('div');
    card.className = `hero-card ${sp.universe.toLowerCase()} ${isBoss ? 'boss' : ''} ${isLocked ? 'locked' : ''} ${isP1 && isP2 ? 'picked-both' : isP1 ? 'picked-p1' : isP2 ? 'picked-p2' : ''}`;
    card.title = isLocked ? 'Vença o Torneio Fliperama para desbloquear este Chefão!' : sp.name;
    card.innerHTML = `
      ${isP1 ? '<span class="pick-pip p1">J1</span>' : ''}
      ${isP2 ? `<span class="pick-pip p2">${game.mode === '1p' ? 'PC' : 'J2'}</span>` : ''}
      ${isBoss ? `<span class="boss-pip">${isLocked ? '🔒' : 'CHEFÃO'}</span>` : ''}
      <img class="hero-portrait-img" src="assets/portraits/${hid}.webp" alt="${sp.name}" decoding="async" />
      <span class="hero-card-name">${sp.name}</span>
      <span class="hero-card-uni">${isBoss ? 'CHEFÃO' : sp.universe}</span>`;
    const imgEl = card.querySelector('img');
    imgEl.addEventListener('error', () => {
      const fb = document.createElement('canvas');
      fb.width = 64;
      fb.height = 64;
      drawPortrait(fb.getContext('2d'), hid, 0, 0, 64, false);
      imgEl.replaceWith(fb);
    });
    card.addEventListener('click', () => {
      if (isLocked) {
        if (hintEl) {
          hintEl.classList.remove('pulse');
          void hintEl.offsetWidth;
          hintEl.classList.add('pulse');
        }
        return;
      }
      if (isSoloPick) game.p1Id = hid;
      else if (game.selectingSlot === 0) {
        game.p1Id = hid;
        game.selectingSlot = 1;
      } else {
        game.p2Id = hid;
        game.selectingSlot = 0;
      }
      renderSelectScreen();
      updateControlsFooter();
    });
    grid.appendChild(card);
  });
}

export function bindUI() {
  const map = getOverlays();

  const updateMuteBtn = () => {
    const enabled = isSoundEnabled();
    const vol = getSfxVolume();
    $('btnSettingsMute').textContent = enabled ? 'LIGADOS' : 'MUDO';
    $('btnSettingsMute').classList.toggle('primary', enabled);
    $('btnSettingsMute').classList.toggle('danger', !enabled);
    const s = $('sliderSfxVol');
    const l = $('labelSfxVol');
    if (s) s.value = String(vol);
    if (l) l.textContent = `${vol}%`;
  };
  const updateMusicBtn = () => {
    const enabled = isMusicEnabled();
    const vol = getMusicVolume();
    const btn = $('btnSettingsMusic');
    if (btn) {
      btn.textContent = enabled ? 'LIGADA' : 'MUDO';
      btn.classList.toggle('primary', enabled);
      btn.classList.toggle('danger', !enabled);
    }
    const s = $('sliderMusicVol');
    const l = $('labelMusicVol');
    if (s) s.value = String(vol);
    if (l) l.textContent = `${vol}%`;
  };
  const updateHapticBtn = () => {
    const enabled = isHapticEnabled();
    const btn = $('btnSettingsHaptic');
    if (!btn) return;
    btn.textContent = enabled ? 'Vibração: LIGADA' : 'Vibração: DESLIGADA';
    btn.classList.toggle('primary', enabled);
    btn.classList.toggle('danger', !enabled);
  };
  updateMuteBtn();
  updateMusicBtn();
  updateHapticBtn();

  $('btnSettingsMute').addEventListener('click', () => {
    toggleSound();
    updateMuteBtn();
  });
  const musicBtn = $('btnSettingsMusic');
  if (musicBtn) {
    musicBtn.addEventListener('click', () => {
      toggleMusic();
      updateMusicBtn();
    });
  }
  const sliderMusic = $('sliderMusicVol');
  if (sliderMusic) {
    sliderMusic.addEventListener('input', () => {
      setMusicVolume(sliderMusic.value);
      updateMusicBtn();
    });
  }
  const sliderSfx = $('sliderSfxVol');
  if (sliderSfx) {
    sliderSfx.addEventListener('input', () => {
      setSfxVolume(sliderSfx.value);
      updateMuteBtn();
    });
  }
  const hapticBtn = $('btnSettingsHaptic');
  if (hapticBtn) {
    hapticBtn.addEventListener('click', () => {
      toggleHaptic();
      updateHapticBtn();
    });
  }

  // Som de clique/navegação e desbloqueio da trilha no primeiro clique/toque
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, .mode-card, .hero-card, .slot-card');
    if (!btn || btn.classList.contains('touch-btn')) return;
    SFX.uiClick();
  });

  const dismissRotate = $('btnDismissRotate');
  if (dismissRotate) {
    dismissRotate.addEventListener('click', () => {
      const hint = $('rotateHint');
      if (hint) hint.classList.add('dismissed');
    });
  }

  // Tela cheia (aplicada em document.documentElement para manter controles touch visíveis)
  const fsButtons = [$('btnFullscreenHome'), $('btnFullscreenTop')].filter(Boolean);
  const rootEl = document.documentElement;
  const fsSupported = Boolean(rootEl.requestFullscreen || rootEl.webkitRequestFullscreen);
  const ENTER_FS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  const EXIT_FS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>';

  const isFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFullscreenIcons = () => {
    const active = isFullscreen();
    document.body.classList.toggle('is-fullscreen', active);
    fsButtons.forEach((btn) => {
      btn.innerHTML = active ? EXIT_FS_SVG : ENTER_FS_SVG;
      const label = active ? 'Sair da tela cheia' : 'Tela cheia';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    });
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  };

  if (!fsSupported) {
    fsButtons.forEach((btn) => btn.classList.add('hidden'));
  } else {
    syncFullscreenIcons();
    const toggleFullscreen = () => {
      if (isFullscreen()) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (rootEl.requestFullscreen) rootEl.requestFullscreen().catch(() => {});
        else if (rootEl.webkitRequestFullscreen) rootEl.webkitRequestFullscreen();
      }
    };
    fsButtons.forEach((btn) => btn.addEventListener('click', toggleFullscreen));
    document.addEventListener('fullscreenchange', syncFullscreenIcons);
    document.addEventListener('webkitfullscreenchange', syncFullscreenIcons);
  }

  const setMode = (m) => {
    game.mode = m;
    const modeMap = [
      ['arcade', 'cardModeArcade', 'btnModeArcade', 'Escolher Torneio'],
      ['survival', 'cardModeSurvival', 'btnModeSurvival', 'Escolher Sobrev.'],
      ['1p', 'cardMode1P', 'btnMode1P', 'Escolher 1P'],
      ['2p', 'cardMode2P', 'btnMode2P', 'Escolher 2P'],
      ['training', 'cardModeTraining', 'btnModeTraining', 'Escolher Treino']
    ];
    modeMap.forEach(([key, cardId, btnId, idleTxt]) => {
      const active = m === key;
      const card = $(cardId);
      const btn = $(btnId);
      if (card) card.classList.toggle('selected', active);
      if (btn) {
        btn.classList.toggle('active-pick', active);
        btn.textContent = active ? 'Selecionado ✓' : idleTxt;
      }
    });
    const noDiff = m === '2p' || m === 'training';
    $('selectDiffBar').classList.toggle('hidden', noDiff);
    $('pvpDiffNote').classList.toggle('hidden', !noDiff);
    const noteEl = $('pvpDiffNoteText');
    if (noteEl) {
      noteEl.textContent = m === 'training'
        ? '🥊 Modo Treino: tempo infinito, vida regenerativa e Super sempre carregado para praticar combos!'
        : '⚔️ Modo Versus 2P: confronto direto entre dois jogadores no mesmo teclado!';
    }
    renderSelectScreen();
    updateControlsFooter();
  };

  $('cardModeArcade').addEventListener('click', () => setMode('arcade'));
  $('cardModeSurvival').addEventListener('click', () => setMode('survival'));
  $('cardMode1P').addEventListener('click', () => setMode('1p'));
  $('cardMode2P').addEventListener('click', () => setMode('2p'));
  const trainCard = $('cardModeTraining');
  if (trainCard) trainCard.addEventListener('click', () => setMode('training'));

  const btnAltP1 = $('btnAltP1');
  if (btnAltP1) {
    btnAltP1.addEventListener('click', (e) => {
      e.stopPropagation();
      game.p1Alt = !game.p1Alt;
      renderSelectScreen();
    });
  }
  const btnAltP2 = $('btnAltP2');
  if (btnAltP2) {
    btnAltP2.addEventListener('click', (e) => {
      e.stopPropagation();
      if (game.p1Id === game.p2Id) {
        game.p1Alt = !game.p1Alt;
      } else {
        game.p2Alt = !game.p2Alt;
      }
      renderSelectScreen();
    });
  }

  const applyPreset = (name) => {
    setP1Keys(KEY_PRESETS[name]);
    setActiveScheme(name);
    saveKeys();
    updateSchemeButtons();
    renderKeysTable();
    updateControlsFooter();
  };
  $('btnKeysSplit').addEventListener('click', () => applyPreset('split'));
  $('btnKeysArrows').addEventListener('click', () => applyPreset('arrows'));

  document.querySelectorAll('.diff-btn').forEach((b) =>
    b.addEventListener('click', () => {
      game.difficulty = b.dataset.diff;
      updateDifficultyButtons();
      renderSelectScreen();
    })
  );
  document.querySelectorAll('.stage-btn').forEach((b) =>
    b.addEventListener('click', () => {
      game.stageChoice = b.dataset.stage;
      updateStageButtons();
    })
  );

  const openHome = () => {
    game.screen = 'home';
    showOverlay('home');
  };
  const openSetup = () => {
    game.screen = 'setup';
    setMode(game.mode);
    showOverlay('setup');
  };
  const openChallenge = () => {
    game.screen = 'challenge';
    game.selectingSlot = 0;
    renderSelectScreen();
    showOverlay('challenge');
  };
  const openSettings = () => {
    setListeningAction(null);
    updateMuteBtn();
    updateMusicBtn();
    updateSchemeButtons();
    renderKeysTable();
    map.settings.classList.remove('hidden');
  };
  const openRecords = () => {
    renderRecordsModal();
    map.records.classList.remove('hidden');
  };

  // Tela 1 (Início)
  $('btnHomePlay').addEventListener('click', openSetup);
  $('btnHomeContinue').addEventListener('click', continueSavedGame);
  $('btnBackToGames').addEventListener('click', () => {
    const exitEvent = new CustomEvent('superfight:exitToGames', { cancelable: true });
    window.dispatchEvent(exitEvent);
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'SUPER_FIGHT_EXIT_TO_GAMES' }, '*');
      } catch {
        // Ignora erro cross-origin
      }
      return;
    }
    if (!exitEvent.defaultPrevented) {
      window.location.href = '/';
    }
  });

  // Tela 2 (Modos e Dificuldade)
  $('btnSetupBack').addEventListener('click', openHome);
  $('btnOpenSettings').addEventListener('click', openSettings);
  $('btnOpenRecords').addEventListener('click', openRecords);
  $('btnGoChallenge').addEventListener('click', openChallenge);

  // Tela 3 (Tela de Desafio)
  $('btnChallengeBack').addEventListener('click', openSetup);
  $('btnChallengeSettings').addEventListener('click', openSettings);
  $('btnStartFight').addEventListener('click', startMatch);

  $('slotCardP1').addEventListener('click', () => {
    game.selectingSlot = 0;
    renderSelectScreen();
  });
  $('slotCardP2').addEventListener('click', () => {
    if (game.mode !== 'arcade') {
      game.selectingSlot = 1;
      renderSelectScreen();
    }
  });
  $('btnRandomPair').addEventListener('click', () => {
    const pool = [...HERO_ORDER].sort(() => Math.random() - 0.5);
    game.p1Id = pool[0];
    game.p2Id = pool[1];
    renderSelectScreen();
  });

  // Tela 4 (A Luta, Pausa e Vitória)
  $('btnPause').addEventListener('click', togglePause);
  $('btnResume').addEventListener('click', togglePause);
  $('btnConfigTop').addEventListener('click', () => {
    if (game.screen === 'playing') togglePause();
    openSettings();
  });
  $('btnPauseSettings').addEventListener('click', openSettings);
  $('btnChallengeTop').addEventListener('click', openChallenge);
  $('btnPauseChallenge').addEventListener('click', openChallenge);
  $('btnVictoryChallenge').addEventListener('click', openChallenge);
  $('btnSetupTop').addEventListener('click', openSetup);
  $('btnPauseSetup').addEventListener('click', openSetup);
  $('btnVictorySetup').addEventListener('click', openSetup);
  $('btnHomeTop').addEventListener('click', openHome);
  $('btnPauseHome').addEventListener('click', openHome);
  $('btnVictoryHome').addEventListener('click', openHome);
  $('btnRestart').addEventListener('click', () => {
    if (game.screen === 'playing' || game.screen === 'paused' || game.screen === 'victory') {
      startMatch();
    }
  });
  $('btnRematch').addEventListener('click', startMatch);

  // Fechar modais discretos
  $('btnCloseSettings').addEventListener('click', () => {
    setListeningAction(null);
    map.settings.classList.add('hidden');
  });
  $('btnCloseRecords').addEventListener('click', () => map.records.classList.add('hidden'));
  $('btnClearRecords').addEventListener('click', () => {
    clearRecords();
    renderRecordsModal();
  });

  $('btnNextArcade').addEventListener('click', () => {
    if (game.arcade.active) {
      const [f1] = game.fighters;
      if (f1.wins >= 2) game.arcade.stageIdx++;
      else {
        game.arcade.continues++;
        game.arcade.score = Math.round(game.arcade.score * 0.75);
      }
      launchCurrentArcadeFight();
      return;
    }
    if (game.mode === '1p') {
      const pool = HERO_ORDER.filter((id) => id !== game.p2Id && id !== game.p1Id);
      game.p2Id = pool[Math.floor(Math.random() * pool.length)] || HERO_ORDER[0];
      game.p2Alt = Math.random() < 0.25;
      startMatch();
    }
  });

  // Toque ou clique direto na arena pula a entrada do Round 1 imediatamente
  const canvasEl = $('gameCanvas');
  if (canvasEl) {
    canvasEl.addEventListener('pointerdown', () => {
      if (game.screen === 'playing' && game.phase === 'intro' && (game.introElapsed || 0) > 0.14) {
        game.skipIntroRequested = true;
      }
    });
  }

  // Controles de toque multi-touch (Pointer Events)
  initTouchControls({ onFirstTouch: unlockAudio });
}
