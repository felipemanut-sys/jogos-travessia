// Grid Zero 2.0 — Bootstrap & Event Listeners

import { preloadAssets } from './assets.js';
import { $, audio, showToast } from './audio.js';
import { TEAMS, TIRES, TRACKS } from './data.js';
import {
  keys, openSeasonEndModal, race, resetKeys, resizeCanvas, setCareerDifficulty,
  startSession, toggleFullscreen, togglePause, togglePlayerDrs, toggleRacingLine,
  toggleRepairInPit, updateHudControlsState
} from './engine.js';
import {
  cloudSync, createNewCareer, loadLocalCareer, renderCreateScreen, renderHub,
  renderHubStandingsTab, renderTitleScreen, saveCareer, showScreen, state
} from './paddock.js';

function bindEvents() {
  // Title screen
  $('titleContinueBtn').onclick = () => {
    audio.init();
    if (state.career) {
      showScreen('hub');
      renderHub();
    }
  };
  $('titleNewGameBtn').onclick = () => {
    audio.init();
    showScreen('create');
    renderCreateScreen();
  };

  // Create screen
  $('createBackBtn').onclick = () => {
    showScreen('title');
    renderTitleScreen();
  };
  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.onclick = () => {
      state.createSelection.diff = btn.dataset.diff;
      renderCreateScreen();
    };
  });
  document.querySelectorAll('.pat-btn').forEach((btn) => {
    btn.onclick = () => {
      state.createSelection.pattern = btn.dataset.pat;
      renderCreateScreen();
    };
  });
  ['inpHelmetColor', 'inpVisorColor', 'inpAccentColor'].forEach((id) => {
    const el = $(id);
    if (el) el.oninput = () => renderCreateScreen();
  });
  $('startCareerBtn').onclick = () => {
    audio.init();
    const name = ($('inpDriverName').value || 'Piloto').trim();
    const code = ($('inpDriverCode').value || 'PIL').trim().toUpperCase().slice(0, 3);
    const num = Math.max(1, Math.min(99, parseInt($('inpDriverNum').value, 10) || 27));
    createNewCareer(
      name, code, num,
      state.createSelection.diff,
      state.createSelection.teamId,
      $('inpHelmetColor').value,
      $('inpVisorColor').value,
      $('inpAccentColor').value,
      state.createSelection.pattern
    );
    showScreen('hub');
    renderHub();
    showToast(`Bem-vindo à equipe! Boa sorte na temporada.`);
  };

  // Hub navigation
  document.querySelectorAll('.hub-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      state.activeHubTab = btn.dataset.tab;
      renderHub();
    };
  });
  $('hubHomeBtn').onclick = () => {
    audio.updateEngine(0, false);
    showScreen('title');
    renderTitleScreen();
  };
  $('standDriversBtn').onclick = () => {
    state.standingsMode = 'drivers';
    renderHubStandingsTab();
  };
  $('standTeamsBtn').onclick = () => {
    state.standingsMode = 'teams';
    renderHubStandingsTab();
  };
  $('syncCloudNowBtn').onclick = () => cloudSync.pushSave(true);

  // Race HUD buttons
  $('toggleTowerBtn').onclick = () => {
    race.towerExpanded = !race.towerExpanded;
    $('toggleTowerBtn').textContent = race.towerExpanded ? 'Top 6' : 'Ver 16';
  };
  $('muteBtn').onclick = () => {
    audio.muted = !audio.muted;
    $('muteBtn').textContent = audio.muted ? '🔇 Mudo' : '🔊 Som';
    if (audio.muted) audio.updateEngine(0, false);
  };
  if ($('fullscreenBtn')) $('fullscreenBtn').onclick = () => toggleFullscreen();
  if ($('racingLineBtn')) $('racingLineBtn').onclick = () => toggleRacingLine();
  if ($('pauseRacingLineBtn')) $('pauseRacingLineBtn').onclick = () => toggleRacingLine();
  if ($('pitRepairBtn')) $('pitRepairBtn').onclick = () => toggleRepairInPit();

  // Mobile collapsible panels
  if ($('mobileTowerToggle')) {
    $('mobileTowerToggle').onclick = () => {
      const box = $('hudTowerPanelBody');
      if (box) box.classList.toggle('hidden');
    };
  }
  if ($('mobilePitToggle')) {
    $('mobilePitToggle').onclick = () => {
      const box = $('hudPitPanelBody');
      if (box) box.classList.toggle('hidden');
    };
  }

  $('pauseBtn').onclick = () => togglePause();
  $('resumeRaceBtn').onclick = () => togglePause();
  $('restartSessionBtn').onclick = () => {
    audio.init();
    startSession(race.mode);
  };
  $('quitToHubBtn').onclick = () => {
    race.active = false;
    race.paused = false;
    if (race.rafId) cancelAnimationFrame(race.rafId);
    audio.updateEngine(0, false);
    resetKeys();
    $('pauseModal').classList.add('hidden');
    showScreen('hub');
    renderHub();
  };
  document.querySelectorAll('.pause-diff-btn').forEach((btn) => {
    btn.onclick = () => setCareerDifficulty(btn.dataset.pauseDiff);
  });

  // DRS / Pit / Pace / Next Tire
  $('drsBtn').onclick = () => togglePlayerDrs();
  $('pitCallBtn').onclick = () => {
    const p = race.playerCar;
    if (!p || !race.active || p.inPit) return;
    p.pitRequested = !p.pitRequested;
    updateHudControlsState();
    showToast(p.pitRequested ? 'Box solicitado! Vire à direita na reta.' : 'Chamada de box cancelada.');
  };
  document.querySelectorAll('.pace-btn').forEach((btn) => {
    btn.onclick = () => {
      const p = race.playerCar;
      if (!p) return;
      p.paceMode = Number(btn.dataset.pace);
      updateHudControlsState();
      const labels = ['Poupar', 'Normal', 'Ataque'];
      showToast(`Ritmo: ${labels[p.paceMode]}`);
    };
  });
  document.querySelectorAll('.next-tire-btn').forEach((btn) => {
    btn.onclick = () => {
      const p = race.playerCar;
      if (!p) return;
      p.nextTire = btn.dataset.tire;
      updateHudControlsState();
      showToast(`Próximo pneu no box: ${TIRES[p.nextTire].name}`);
    };
  });

  // Results & Season End modals
  $('startFromQualiBtn').onclick = () => {
    $('resultsModal').classList.add('hidden');
    audio.init();
    startSession('race');
  };
  $('continueAfterRaceBtn').onclick = () => {
    $('resultsModal').classList.add('hidden');
    if (state.career && state.career.raceIndex >= TRACKS.length) {
      openSeasonEndModal();
    } else {
      showScreen('hub');
      renderHub();
    }
  };
  $('startNextSeasonBtn').onclick = () => {
    const c = state.career;
    if (!c) return;
    c.season++;
    c.raceIndex = 0;
    c.lastQualiGrid = null;
    c.selectedSponsor = null;
    c.teammateDuel = { qualiWins: 0, qualiLosses: 0, raceWins: 0, raceLosses: 0, isNumberOne: false };
    c.roster.forEach((r) => { r.points = 0; });
    c.teamPoints = {};
    TEAMS.forEach((t) => { c.teamPoints[t.id] = 0; });
    saveCareer(false);
    $('seasonEndModal').classList.add('hidden');
    showScreen('hub');
    renderHub();
    showToast(`Temporada ${c.season} iniciada!`);
  };

  // Keyboard controls (right-hand cluster near P!)
  window.addEventListener('keydown', (e) => {
    if (!race.active) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();

    if (k === 'escape') { togglePause(); return; }
    if (race.paused || race.finished) return;

    if (k === 'w' || k === 'arrowup') keys.up = true;
    if (k === 's' || k === 'arrowdown') keys.down = true;
    if (k === 'a' || k === 'arrowleft') keys.left = true;
    if (k === 'd' || k === 'arrowright') keys.right = true;

    if (e.repeat) return;
    if (k === 'o' || e.key === 'Shift') { togglePlayerDrs(); }
    if (k === 'p') { $('pitCallBtn').click(); }
    if (k === 't') { toggleRacingLine(); }
    if (k === '8') { const b = document.querySelector('.pace-btn[data-pace="0"]'); if (b) b.click(); }
    if (k === '9') { const b = document.querySelector('.pace-btn[data-pace="1"]'); if (b) b.click(); }
    if (k === '0') { const b = document.querySelector('.pace-btn[data-pace="2"]'); if (b) b.click(); }
    if (k === 'h') { const b = document.querySelector('.next-tire-btn[data-tire="MAC"]'); if (b) b.click(); }
    if (k === 'j') { const b = document.querySelector('.next-tire-btn[data-tire="MED"]'); if (b) b.click(); }
    if (k === 'k') { const b = document.querySelector('.next-tire-btn[data-tire="DUR"]'); if (b) b.click(); }
    if (k === 'l') { const b = document.querySelector('.next-tire-btn[data-tire="CHU"]'); if (b) b.click(); }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') keys.up = false;
    if (k === 's' || k === 'arrowdown') keys.down = false;
    if (k === 'a' || k === 'arrowleft') keys.left = false;
    if (k === 'd' || k === 'arrowright') keys.right = false;
  });

  // Safety reset on window blur / visibility change
  window.addEventListener('blur', () => { resetKeys(); audio.updateEngine(0, false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resetKeys(); audio.updateEngine(0, false); }
  });
  window.addEventListener('resize', () => {
    resizeCanvas();
    updateMobileControlsVisibility();
  });

  // Mobile touch bindings
  const bindTouch = (id, keyProp) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); keys[keyProp] = true; });
    el.addEventListener('pointerup', (e) => { e.preventDefault(); keys[keyProp] = false; });
    el.addEventListener('pointercancel', () => { keys[keyProp] = false; });
    el.addEventListener('pointerleave', () => { keys[keyProp] = false; });
  };
  bindTouch('touchLeft', 'touchLeft');
  bindTouch('touchRight', 'touchRight');
  bindTouch('touchBrake', 'touchDown');
  bindTouch('touchGas', 'touchUp');
}

function updateMobileControlsVisibility() {
  const isTouch = window.innerWidth < 768 || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  const mc = $('mobileControls');
  if (mc) mc.classList.toggle('hidden', !isTouch);
}

// Boot
state.onStartSession = (mode) => {
  audio.init();
  startSession(mode);
};

preloadAssets();
loadLocalCareer();
bindEvents();
updateMobileControlsVisibility();
showScreen('title');
renderTitleScreen();
cloudSync.init();
