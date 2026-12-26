// Grid Zero 2.0 — Motor de Física, IA, Clima, Pista, Landmarks & Renderização Canvas

import { assets, getTintedCarSprite } from './assets.js';
import { $, audio, clamp, formatLapMs, formatLapTime, lerp, showToast } from './audio.js';
import {
  DIFFICULTIES, POINTS_TABLE, PRESS_EVENTS, SPONSOR_TEMPLATES, TEAMS, TIRES, TRACKS,
  getFlagEmoji, xpForLevel
} from './data.js';
import {
  ensureCareerSetup, ensureWeekendForm, getEffectiveTeamStats, getTeam,
  recordsApi, saveCareer, showScreen, state
} from './paddock.js';
import { buildTrack, getTrackTextures, projectToTrack, sampleTrackAtS } from './tracks.js';

export const keys = {
  up: false, down: false, left: false, right: false,
  touchUp: false, touchDown: false, touchLeft: false, touchRight: false
};

export function resetKeys() {
  keys.up = keys.down = keys.left = keys.right = false;
  keys.touchUp = keys.touchDown = keys.touchLeft = keys.touchRight = false;
}

export const race = {
  active: false,
  paused: false,
  finished: false,
  mode: 'race',
  track: null,
  textures: null,
  cars: [],
  playerCar: null,
  targetCar: null,
  behindCar: null,
  particles: [],
  skidMarks: [],
  rainDrops: [],
  weather: 'dry',
  rainIntensity: 0,
  wetness: 0,
  nextWeatherChange: 45,
  pendingWeather: null,
  radarWarned: false,
  startTimer: 0,
  lightsCount: 0,
  goTimer: 0,
  sessionTime: 0,
  totalLaps: 15,
  scState: 'none', // none | active | returning | pit_in
  scCar: null,
  scTimer: 0,
  scCooldown: 30,
  scLapsLeft: 0,
  scLeaderCar: null,
  towerExpanded: false,
  radioTimer: 0,
  radioCooldown: 0,
  liveEventTimer: 0,
  fastestLapTime: Infinity,
  fastestLapCarId: null,
  camera: { x: 0, y: 0, zoom: 0.9, shake: 0 },
  hudTick: 0,
  rafId: null,
  lastTs: 0,
  // Qualifying
  qualiPhase: 'flying',
  qualiTargetPole: 50,
  qualiSectorBest: [Infinity, Infinity, Infinity],
  qualiSectorTimes: [0, 0, 0],
  qualiLastSector: 0,
  // New Grid Zero 2.0 options
  showRacingLine: true,
  repairInPit: true,
  hasStartedAtLeastOnce: false,
  lastStartTime: 0
};

function getDifficulty() {
  const k = (state.career && state.career.difficulty) || 'hard';
  return DIFFICULTIES[k] || DIFFICULTIES.hard;
}

export function setCareerDifficulty(diffKey) {
  if (!DIFFICULTIES[diffKey]) return;
  if (state.career) {
    state.career.difficulty = diffKey;
    saveCareer(false);
  }
  syncPauseDifficultyUI();
  showToast(`Dificuldade: ${DIFFICULTIES[diffKey].label}`);
}

export function syncPauseDifficultyUI() {
  const cur = (state.career && state.career.difficulty) || 'hard';
  document.querySelectorAll('.pause-diff-btn').forEach((btn) => {
    const active = btn.dataset.pauseDiff === cur;
    btn.className = active
      ? 'pause-diff-btn py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition bg-rose-500/25 border-rose-400 text-rose-200'
      : 'pause-diff-btn py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500';
  });
}

function getTalentLevel(id) {
  return (state.career && state.career.driver && state.career.driver.talents && state.career.driver.talents[id]) || 0;
}

function getDeptLevel(id) {
  return (state.career && state.career.departments && state.career.departments[id]) || 1;
}

function getPlayerSkill(id) {
  return (state.career && state.career.driver && state.career.driver.skills && state.career.driver.skills[id]) || 72;
}

function getCarTeamStats(car) {
  return getEffectiveTeamStats(car.teamId);
}

function showRadio(sender, msg, duration = 4.2) {
  const box = $('hudRadioBox');
  if (!box) return;
  $('hudRadioSender').textContent = sender;
  $('hudRadioMsg').textContent = msg;
  box.classList.remove('hidden');
  race.radioTimer = duration;
}

function showLiveEvent(text, colorClass = 'bg-amber-400 text-slate-950 border-slate-900', duration = 2.6) {
  const el = $('hudLiveEvent');
  if (!el) return;
  el.textContent = text;
  el.className = `rounded-full px-4 py-1 text-xs font-extrabold tracking-wide shadow-xl border ${colorClass}`;
  el.classList.remove('hidden');
  race.liveEventTimer = duration;
}

function spawnParticle(x, y, vx, vy, life, size, color, type = 'smoke') {
  if (race.particles.length > 260) race.particles.shift();
  race.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, type });
}

function spawnSparks(x, y, dirAngle, count = 6) {
  for (let i = 0; i < count; i++) {
    const a = dirAngle + Math.PI + (Math.random() - 0.5) * 1.1;
    const sp = 90 + Math.random() * 190;
    spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.22 + Math.random() * 0.2, 2.2, '#fde047', 'spark');
  }
}

export function resizeCanvas() {
  const canvas = $('raceCanvas');
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function isInDrsZone(track, s) {
  if (s >= track.drsStartS && s <= track.drsEndS) return true;
  if (track.drs2StartS !== null && s >= track.drs2StartS && s <= track.drs2EndS) return true;
  return false;
}

function isInTunnel(track, s) {
  if (!track.tunnel) return false;
  return s >= track.tunnel.startS && s <= track.tunnel.endS;
}

function getCurvatureAt(track, idx) {
  const pts = track.pts;
  const n = pts.length;
  const a = pts[(idx - 3 + n) % n];
  const b = pts[(idx + 3) % n];
  const dot = clamp(a.tx * b.tx + a.ty * b.ty, -1, 1);
  return Math.acos(dot);
}

export function toggleRacingLine() {
  race.showRacingLine = !race.showRacingLine;
  if (state.career) {
    state.career.options = Object.assign({ racingLine: false, repairInPit: true }, state.career.options || {});
    state.career.options.racingLine = race.showRacingLine;
    saveCareer(false);
  }
  const lbl = race.showRacingLine ? 'Linha: ON' : 'Linha: OFF';
  if ($('racingLineBtn')) $('racingLineBtn').textContent = `〰 ${lbl}`;
  if ($('pauseRacingLineBtn')) $('pauseRacingLineBtn').textContent = `Linha de Traçado [T]: ${race.showRacingLine ? 'Ligada' : 'Desligada'}`;
  showToast(race.showRacingLine ? 'Linha de traçado ativada.' : 'Linha de traçado ocultada.');
}

export function toggleRepairInPit() {
  race.repairInPit = !race.repairInPit;
  if (state.career) {
    state.career.options = Object.assign({ racingLine: false, repairInPit: true }, state.career.options || {});
    state.career.options.repairInPit = race.repairInPit;
    saveCareer(false);
  }
  updateHudControlsState();
  showToast(race.repairInPit ? 'Reparo nos boxes: SIM' : 'Reparo nos boxes: NÃO (só pneus)');
}

export function toggleFullscreen() {
  const doc = document;
  if (!doc.fullscreenElement) {
    (doc.documentElement.requestFullscreen && doc.documentElement.requestFullscreen().catch(() => {}));
  } else {
    (doc.exitFullscreen && doc.exitFullscreen().catch(() => {}));
  }
}

export function togglePlayerDrs() {
  const p = race.playerCar;
  if (!p || !race.active || race.paused || race.finished) return;
  if (race.startTimer > 0) return;
  if (race.scState === 'active' || race.scState === 'returning') {
    showToast('DRS desativado durante o Safety Car.');
    return;
  }
  if (race.weather === 'rain' || race.wetness > 0.45) {
    showToast('DRS desativado em pista molhada.');
    return;
  }
  if (p.inDrsZone && p.drsEligible) {
    p.drsOpen = !p.drsOpen;
    p.drsArmed = p.drsOpen;
    if (p.drsOpen) audio.drsWhoosh();
    showToast(p.drsOpen ? 'DRS ABERTO!' : 'DRS fechado.');
  } else {
    p.drsArmed = !p.drsArmed;
    showToast(p.drsArmed ? 'DRS armado (abre ao entrar na zona verde).' : 'DRS desarmado.');
  }
  updateHudControlsState();
}

export function updateHudControlsState() {
  const p = race.playerCar;
  if (!p) return;

  // Pace buttons
  document.querySelectorAll('.pace-btn').forEach((btn) => {
    const mode = Number(btn.dataset.pace);
    const active = p.paceMode === mode;
    const activeCls = mode === 0
      ? 'bg-sky-500/30 border-sky-400 text-sky-200'
      : mode === 2
        ? 'bg-rose-500/30 border-rose-400 text-rose-200'
        : 'bg-emerald-500/25 border-emerald-400 text-emerald-200';
    btn.className = `pace-btn hud-panel py-1.5 rounded-lg text-[10px] font-bold cursor-pointer border transition ${active ? activeCls : 'border-slate-700 text-slate-400 hover:text-white'}`;
  });

  // Next pit tire buttons
  document.querySelectorAll('.next-tire-btn').forEach((btn) => {
    const tKey = btn.dataset.tire;
    const active = p.nextTire === tKey;
    const t = TIRES[tKey];
    btn.className = `next-tire-btn py-1 rounded text-[10px] font-bold border cursor-pointer transition ${active ? 'bg-white/15 border-white text-white' : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:border-slate-500'}`;
    if (active && t) btn.style.borderColor = t.color;
    else btn.style.borderColor = '';
  });

  // Pit button with damage/repair info
  const pitBtn = $('pitCallBtn');
  if (pitBtn) {
    const dmgLoss = Math.max(0, 100 - Math.round(p.damage));
    const repairExtra = (race.repairInPit && dmgLoss > 10) ? Math.min(4.2, dmgLoss * 0.055) : 0;
    if (p.inPit) {
      pitBtn.textContent = 'Nos Boxes...';
      pitBtn.className = 'w-full py-2 rounded-xl bg-amber-400 text-slate-950 border border-amber-300 text-xs font-extrabold cursor-pointer transition';
    } else if (p.pitRequested) {
      pitBtn.textContent = `BOX SOLICITADO [P]${repairExtra > 0 ? ` (+${repairExtra.toFixed(1)}s)` : ''}`;
      pitBtn.className = 'w-full py-2 rounded-xl bg-amber-500/30 hover:bg-amber-500/40 border border-amber-400 text-amber-200 text-xs font-extrabold cursor-pointer transition';
    } else {
      pitBtn.textContent = dmgLoss > 20
        ? `Chamar Box [P] • Reparo +${repairExtra.toFixed(1)}s`
        : 'Chamar Box [P]';
      pitBtn.className = dmgLoss > 20
        ? 'w-full py-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/70 text-rose-200 text-xs font-bold cursor-pointer transition'
        : 'w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white cursor-pointer transition';
    }
  }

  // Optional pit repair toggle button
  const repairBtn = $('pitRepairBtn');
  if (repairBtn) {
    const needs = p.damage < 88;
    repairBtn.classList.toggle('hidden', !needs);
    repairBtn.textContent = race.repairInPit ? '🔧 Reparar chassi no box: SIM' : '🔧 Reparar chassi no box: NÃO';
    repairBtn.className = `${needs ? '' : 'hidden '}w-full py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer transition ${race.repairInPit ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`;
  }

  // DRS button
  const drsBtn = $('drsBtn');
  const drsTxt = $('hudDrsStatus');
  if (drsBtn && drsTxt) {
    if (p.drsOpen) {
      drsTxt.textContent = 'ABERTO!';
      drsTxt.className = 'text-emerald-300 font-extrabold';
      drsBtn.classList.add('border-emerald-400');
      drsBtn.classList.remove('border-sky-400', 'border-amber-400');
    } else if (p.drsArmed) {
      drsTxt.textContent = 'ARMADO';
      drsTxt.className = 'text-sky-300 font-bold';
      drsBtn.classList.add('border-sky-400');
      drsBtn.classList.remove('border-emerald-400', 'border-amber-400');
    } else if (p.inDrsZone && p.drsEligible) {
      drsTxt.textContent = 'DISPONÍVEL';
      drsTxt.className = 'text-amber-300 font-bold';
      drsBtn.classList.add('border-amber-400');
      drsBtn.classList.remove('border-emerald-400', 'border-sky-400');
    } else {
      drsTxt.textContent = 'FECHADO';
      drsTxt.className = 'text-slate-500';
      drsBtn.classList.remove('border-emerald-400', 'border-sky-400', 'border-amber-400');
    }
  }
}

export function togglePause() {
  if (!race.active || race.finished) return;
  race.paused = !race.paused;
  resetKeys();
  $('pauseModal').classList.toggle('hidden', !race.paused);
  if (race.paused) {
    audio.updateEngine(0, false);
    syncPauseDifficultyUI();
    if ($('pauseRacingLineBtn')) {
      $('pauseRacingLineBtn').textContent = `Linha de Traçado [T]: ${race.showRacingLine ? 'Ligada' : 'Desligada'}`;
    }
  }
}

function updateStartLightsUI(count, text) {
  const ov = $('startLightsOverlay');
  if (!ov) return;
  if (count < 0) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const lamps = document.querySelectorAll('#startLightsRow .light-lamp');
  lamps.forEach((lamp, i) => {
    if (count === 0) {
      lamp.className = 'light-lamp w-8 h-8 rounded-full bg-emerald-400 border-2 border-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.9)]';
    } else if (i < count) {
      lamp.className = 'light-lamp w-8 h-8 rounded-full bg-rose-500 border-2 border-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.9)]';
    } else {
      lamp.className = 'light-lamp w-8 h-8 rounded-full bg-slate-800 border-2 border-slate-700';
    }
  });
  const txtEl = $('startLightsText');
  if (txtEl) txtEl.textContent = text || '';
}

function makeCar(entry, idx, gridPos, track, mode, startTire) {
  const team = getTeam(entry.teamId);
  const isPlayer = Boolean(entry.isPlayer);
  const cols = 2;
  let x, y, angle, s, lap = 1, lastIdx = 0;

  if (mode === 'qualifying') {
    s = (track.length - 620) % track.length;
    const sp = sampleTrackAtS(track, s);
    x = sp.x; y = sp.y; angle = Math.atan2(sp.ty, sp.tx);
    lastIdx = sp.idx;
  } else {
    const row = Math.floor(gridPos / cols);
    const col = gridPos % cols;
    s = (track.length - 135 - row * 72 + track.length) % track.length;
    const sp = sampleTrackAtS(track, s);
    const lat = (col === 0 ? -1 : 1) * Math.min(28, track.width * 0.22);
    x = sp.x + sp.nx * lat;
    y = sp.y + sp.ny * lat;
    angle = Math.atan2(sp.ty, sp.tx);
    lastIdx = sp.idx;
  }

  const formMap = ensureWeekendForm();
  const weekendForm = formMap[entry.id] || 1.0;

  return {
    id: entry.id,
    name: entry.name,
    code: entry.code || entry.name.slice(0, 3).toUpperCase(),
    flag: entry.flag || 'BR',
    num: entry.num || (idx + 1),
    teamId: entry.teamId,
    isPlayer,
    primary: team.color || '#ef4444',
    secondary: team.secondary || '#111827',
    accent: isPlayer ? (state.career.driver.liveryAccent || team.accent) : team.accent,
    helmet: isPlayer ? (state.career.driver.helmetColor || '#38bdf8') : (entry.helmet || '#f8fafc'),
    visor: isPlayer ? (state.career.driver.visorColor || '#0f172a') : '#0f172a',
    liveryPattern: isPlayer ? (state.career.driver.liveryPattern || 'stripe') : (team.liveryPattern || 'stripe'),
    rimColor: isPlayer ? (state.career.driver.rimColor || '#cbd5e1') : '#cbd5e1',
    skills: isPlayer
      ? {
          pace: getPlayerSkill('pace'),
          cornering: getPlayerSkill('cornering'),
          rain: getPlayerSkill('rain'),
          tyreMgmt: getPlayerSkill('tyreMgmt')
        }
      : (entry.skills || { pace: 78, cornering: 78, rain: 78, tyreMgmt: 78 }),
    weekendForm,
    x, y, vx: 0, vy: 0, angle, speed: mode === 'qualifying' ? 280 : 0,
    s, lastIdx, totalProgress: mode === 'qualifying' ? -620 : -rowDist(gridPos),
    lap,
    lapStartTime: 0,
    lastLapTime: 0,
    bestLapTime: Infinity,
    finished: false,
    finishTime: 0,
    dnf: false,
    tire: startTire,
    nextTire: startTire,
    tireWear: 100,
    tireTemp: track.ambientTemp + 32,
    fuel: mode === 'qualifying' ? 22 : 100,
    damage: 100,
    paceMode: 1,
    drsOpen: false,
    drsArmed: false,
    drsEligible: false,
    inDrsZone: false,
    slipstream: false,
    onCurb: false,
    offTrack: false,
    inGravel: false,
    inTunnel: false,
    pitRequested: false,
    inPit: false,
    pitPhase: null, // entry | stop | exit
    pitT: 0,
    pitStopTimer: 0,
    pitCount: 0,
    pitCooldown: 0,
    aiLaneOffset: (Math.random() - 0.5) * 26,
    aiTargetSpeedFactor: 0.985 + Math.random() * 0.03,
    position: gridPos + 1
  };
}

function rowDist(gridPos) {
  return 135 + Math.floor(gridPos / 2) * 72;
}

export function startSession(mode = 'race') {
  if (!state.career) return;
  if (mode === 'quali') mode = 'qualifying';
  resetKeys();
  race.showRacingLine = Boolean(state.career?.options?.racingLine);
  race.repairInPit = state.career?.options?.repairInPit !== false;
  if ($('racingLineBtn')) $('racingLineBtn').textContent = `〰 ${race.showRacingLine ? 'Linha: ON' : 'Linha: OFF'}`;
  const trackDef = TRACKS[state.career.raceIndex % TRACKS.length];
  const track = buildTrack(trackDef);
  race.track = track;
  race.mode = mode;
  race.active = true;
  race.paused = false;
  race.finished = false;
  race.particles = [];
  race.skidMarks = [];
  race.rainDrops = [];
  race.sessionTime = 0;
  race.fastestLapTime = Infinity;
  race.fastestLapCarId = null;
  race.scState = 'none';
  race.scCar = null;
  race.scTimer = 0;
  race.scCooldown = 28;
  race.scLapsLeft = 0;
  race.scLeaderCar = null;
  race.radioTimer = 0;
  race.liveEventTimer = 0;
  race.qualiPhase = 'outlap';
  race.qualiSectorBest = [Infinity, Infinity, Infinity];
  race.qualiSectorTimes = [0, 0, 0];
  race.qualiLastSector = 0;
  race.lastStartTime = 0;
  race.radarWarned = false;
  race.pendingWeather = null;
  race.totalLaps = mode === 'qualifying' ? 1 : (trackDef.laps || 15);

  // Weather setup
  const wChoice = Math.random();
  const rainBias = trackDef.timeOfDay === 'overcast' ? 0.55 : 0.2;
  if (wChoice < rainBias) {
    race.weather = 'rain';
    race.rainIntensity = 0.85;
    race.wetness = 0.82;
  } else {
    race.weather = 'dry';
    race.rainIntensity = 0;
    race.wetness = 0;
  }
  race.nextWeatherChange = 38 + Math.random() * 48;

  // Build ordered grid
  const roster = state.career.roster.slice();
  if (mode === 'race' && state.career.lastQualiGrid && state.career.lastQualiGrid.length === roster.length) {
    const orderMap = new Map();
    state.career.lastQualiGrid.forEach((id, i) => orderMap.set(id, i));
    roster.sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
  } else if (mode === 'race') {
    roster.sort((a, b) => {
      const sa = getEffectiveTeamStats(a.teamId);
      const sb = getEffectiveTeamStats(b.teamId);
      return (sb.engine + sb.aero) - (sa.engine + sa.aero);
    });
  }

  const startTire = race.weather === 'rain' ? 'CHU' : (mode === 'qualifying' ? 'MAC' : (state.career.startTire || 'MED'));
  race.cars = roster.map((entry, idx) => {
    const tire = entry.isPlayer ? startTire : (race.weather === 'rain' ? 'CHU' : (idx < 6 ? 'MAC' : 'MED'));
    return makeCar(entry, idx, idx, track, mode, tire);
  });
  race.playerCar = race.cars.find((c) => c.isPlayer) || race.cars[0];
  race.targetCar = null;
  race.behindCar = null;

  // Qualifying: only player drives on screen for clean 1-lap flying shoot-out
  if (mode === 'qualifying') {
    race.cars.forEach((c) => {
      if (!c.isPlayer) {
        c.speed = 0;
      }
    });
    const baseRef = track.length / 515;
    race.qualiTargetPole = clamp(baseRef * (getDifficulty().aiPace - 0.04) * 1.12, 22, 58);
    const sp = sampleTrackAtS(track, race.playerCar.s);
    race.playerCar.vx = sp.tx * 290;
    race.playerCar.vy = sp.ty * 290;
    race.playerCar.speed = 290;
    race.startTimer = 0;
    race.lightsCount = -1;
    updateStartLightsUI(-1, '');
    $('qualiSectorStrip').classList.remove('hidden');
    $('qualiTargetPole').textContent = formatLapTime(race.qualiTargetPole);
    ['qualiS1', 'qualiS2', 'qualiS3'].forEach((id, i) => {
      const el = $(id);
      if (el) {
        el.textContent = `S${i + 1} --`;
        el.className = 'px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400 font-bold';
      }
    });
    showLiveEvent('VOLTA RÁPIDA DE CLASSIFICAÇÃO!', 'bg-sky-400 text-slate-950 border-sky-200', 3.0);
  } else {
    $('qualiSectorStrip').classList.add('hidden');
    race.startTimer = 3.8;
    race.lightsCount = 0;
    race.goTimer = 0;
    updateStartLightsUI(0, 'Prepare-se...');
    if (track.isNight) {
      showRadio('Engenheiro', 'Corrida noturna sob refletores! Atenção aos pontos de frenagem.', 4.5);
    } else if (track.def.ccw) {
      showRadio('Engenheiro', 'Circuito anti-horário! Cuide dos pneus do lado direito.', 4.5);
    } else if (race.weather === 'rain') {
      showRadio('Engenheiro', 'Pista molhada na largada. Pneus de chuva equipados!', 4.5);
    } else {
      showRadio('Engenheiro', 'Boa sorte! Use [O] para DRS e [P] para chamar box.', 4.5);
    }
  }

  // Init cached procedural textures
  showScreen('race');
  resizeCanvas();
  const canvas = $('raceCanvas');
  const ctx = canvas.getContext('2d');
  race.textures = getTrackTextures(ctx, track);

  race.camera.x = race.playerCar.x;
  race.camera.y = race.playerCar.y;
  const mobileScale = window.innerWidth < 768 ? 0.84 : 1.0;
  race.camera.zoom = 1.08 * mobileScale;
  race.camera.shake = 0;

  $('pauseModal').classList.add('hidden');
  $('resultsModal').classList.add('hidden');
  $('seasonEndModal').classList.add('hidden');
  $('hudScBanner').classList.add('hidden');
  updateHudControlsState();
  updateHUD();
  renderMinimap();
  audio.init();

  if (race.rafId) cancelAnimationFrame(race.rafId);
  race.lastTs = performance.now();
  race.rafId = requestAnimationFrame(gameLoop);
}

function enterPitLane(car) {
  if (car.inPit) return;
  const pts = race.track && race.track.pitPts;
  car.inPit = true;
  car.pitRequested = false;
  car.pitPhase = 'entry';
  if (pts && pts.length >= 2) {
    const span = Math.max(1, pts[pts.length - 1].x - pts[0].x);
    car.pitT = clamp((car.x - pts[0].x) / span, 0, 0.16);
  } else {
    car.pitT = 0;
  }
  car.drsOpen = false;
  car.pitCooldown = 14;
  if (car.isPlayer) {
    showLiveEvent('ENTRANDO NOS BOXES', 'bg-amber-400 text-slate-950 border-slate-900', 2.0);
  }
}

function updatePitCar(car, dt) {
  const track = race.track;
  const pts = track.pitPts;
  if (!pts || pts.length < 2) {
    car.inPit = false;
    return;
  }
  const teamIdx = Math.max(0, TEAMS.findIndex((t) => t.id === car.teamId));
  const midT = 0.28 + (teamIdx / Math.max(1, TEAMS.length - 1)) * 0.44;
  const pitCrewLv = car.isPlayer ? getDeptLevel('pitCrew') : 2;
  const baseStop = 3.35 - (pitCrewLv - 1) * 0.32; // ~3.35s → ~2.07s
  const dmgLoss = Math.max(0, 100 - car.damage);
  const repairTime = (dmgLoss > 10 && (!car.isPlayer || race.repairInPit))
    ? Math.min(4.2, dmgLoss * 0.055)
    : 0;

  if (car.pitPhase === 'entry') {
    car.pitT += dt * 0.28;
    if (car.pitT >= midT) {
      car.pitT = midT;
      car.pitPhase = 'stop';
      car.pitStopTimer = baseStop + repairTime;
      if (car.isPlayer) audio.wheelGun();
    }
  } else if (car.pitPhase === 'stop') {
    car.speed = 0;
    car.vx = 0;
    car.vy = 0;
    car.pitStopTimer -= dt;
    if (car.pitStopTimer <= 0) {
      car.tire = car.nextTire || 'MED';
      car.tireWear = 100;
      car.tireTemp = Math.max(68, track.ambientTemp + 46);
      car.fuel = Math.min(100, car.fuel + 60);
      if (dmgLoss > 10 && (!car.isPlayer || race.repairInPit)) {
        car.damage = Math.min(100, car.damage + 65);
      }
      car.pitCount++;
      car.pitPhase = 'exit';
      if (car.isPlayer) {
        showRadio('Pit Crew', `Troca concluída (${TIRES[car.tire].name})! Volta para a pista.`, 2.8);
      }
    }
  } else if (car.pitPhase === 'exit') {
    car.pitT += dt * 0.32;
    if (car.pitT >= 1) {
      car.inPit = false;
      car.pitPhase = null;
      const last = pts[pts.length - 1];
      car.x = last.x;
      car.y = last.y;
      car.angle = 0;
      car.speed = 230;
      car.vx = 230;
      car.vy = 0;
      const projExit = projectToTrack(track, car.x, car.y, car.lastIdx);
      car.lastIdx = projExit.idx;
      car.s = projExit.s;
      car.totalProgress = (car.lap - 1) * track.length + car.s;
      return;
    }
  }

  const idxFloat = clamp(car.pitT, 0, 1) * (pts.length - 1);
  const i0 = Math.floor(idxFloat);
  const i1 = Math.min(pts.length - 1, i0 + 1);
  const f = idxFloat - i0;
  const p0 = pts[i0];
  const p1 = pts[i1];
  car.x = lerp(p0.x, p1.x, f);
  car.y = lerp(p0.y, p1.y, f);
  car.angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
  car.speed = car.pitPhase === 'stop' ? 0 : 145;
  car.vx = Math.cos(car.angle) * car.speed;
  car.vy = Math.sin(car.angle) * car.speed;

  const prevS = car.s;
  const proj = projectToTrack(track, car.x, car.y, car.lastIdx);
  car.lastIdx = proj.idx;
  car.s = proj.s;

  const ds = car.s - prevS;
  if (ds < -track.length * 0.55 && race.mode === 'race' && race.sessionTime > 12) {
    const lapTime = race.sessionTime - car.lapStartTime;
    if (car.lapStartTime > 0 && lapTime > 10) {
      car.lastLapTime = lapTime;
      if (lapTime < car.bestLapTime) car.bestLapTime = lapTime;
      if (lapTime < race.fastestLapTime) {
        race.fastestLapTime = lapTime;
        race.fastestLapCarId = car.id;
        if (car.isPlayer) showLiveEvent(`VOLTA RÁPIDA: ${formatLapTime(lapTime)}`, 'bg-purple-500 text-white border-purple-200', 2.4);
      }
    }
    car.lapStartTime = race.sessionTime;
    car.lap++;
    if (car.lap > race.totalLaps && !car.finished) {
      car.finished = true;
      car.finishTime = race.sessionTime;
      if (car.isPlayer) finishSession();
    }
  }
  car.totalProgress = (car.lap - 1) * track.length + car.s;
  if (car.lap === 1 && car.s > track.length * 0.72 && race.sessionTime < 14) {
    car.totalProgress = car.s - track.length;
  }
}

function updateSafetyCar(dt) {
  const track = race.track;
  if (race.mode !== 'race') return;

  if (race.scState === 'none') {
    race.scCooldown -= dt;
    return;
  }

  if (!race.scCar) return;
  const sc = race.scCar;

  if (race.scState === 'pit_in') {
    sc.pitT += dt * 0.36;
    const pts = track.pitPts;
    const idxF = clamp(sc.pitT, 0, 1) * (pts.length - 1);
    const i0 = Math.floor(idxF);
    const i1 = Math.min(pts.length - 1, i0 + 1);
    const f = idxF - i0;
    sc.x = lerp(pts[i0].x, pts[i1].x, f);
    sc.y = lerp(pts[i0].y, pts[i1].y, f);
    sc.angle = Math.atan2(pts[i1].y - pts[i0].y, pts[i1].x - pts[i0].x);
    if (sc.pitT >= 1) {
      race.scState = 'none';
      race.scCar = null;
      race.scCooldown = 50;
      $('hudScBanner').classList.add('hidden');
      showLiveEvent('BANDEIRA VERDE! CORRIDA LIBERADA', 'bg-emerald-400 text-slate-950 border-emerald-200', 2.8);
    }
    return;
  }

  const scSpeed = 248;
  sc.s = (sc.s + scSpeed * dt) % track.length;
  const sp = sampleTrackAtS(track, sc.s);
  sc.x = sp.x;
  sc.y = sp.y;
  sc.angle = Math.atan2(sp.ty, sp.tx);
  sc.flashTimer += dt;

  race.scTimer -= dt;
  if (race.scState === 'active' && race.scTimer <= 0) {
    race.scState = 'returning';
    sc.lightsOn = false;
    showRadio('Direção de Prova', 'Safety Car recolhe nesta volta. Prepare a relargada!', 4.0);
  } else if (race.scState === 'returning' && sc.s >= track.pitEntryS && sc.s <= track.pitEntryS + 180) {
    race.scState = 'pit_in';
    sc.pitT = 0;
  }
}

function triggerSafetyCar(reason) {
  if (race.mode !== 'race' || race.scState !== 'none' || race.scCooldown > 0) return;
  const leader = race.cars.filter((c) => !c.dnf && !c.finished).sort((a, b) => b.totalProgress - a.totalProgress)[0];
  if (!leader) return;
  const startS = (leader.s + 130) % race.track.length;
  const sp = sampleTrackAtS(race.track, startS);
  race.scState = 'active';
  race.scTimer = 18;
  race.scCar = {
    x: sp.x, y: sp.y, angle: Math.atan2(sp.ty, sp.tx),
    s: startS, lightsOn: true, flashTimer: 0, pitT: 0
  };
  $('hudScBanner').classList.remove('hidden');
  showRadio('Direção de Prova', `SAFETY CAR: ${reason}`, 4.5);
  showLiveEvent('⚠ SAFETY CAR ACIONADO', 'bg-amber-400 text-slate-950 border-slate-900', 3.0);
}

function updateWeather(dt) {
  if (race.mode === 'qualifying') return;
  race.nextWeatherChange -= dt;

  const radarLv = getDeptLevel('weatherRadar');
  if (radarLv >= 2 && !race.radarWarned && race.nextWeatherChange < 10 && race.nextWeatherChange > 0) {
    race.radarWarned = true;
    const willRain = race.weather === 'dry' ? Math.random() < 0.42 : false;
    const willClear = race.weather === 'rain' ? Math.random() < 0.6 : false;
    if (willRain) {
      race.pendingWeather = 'rain';
      showRadio('Radar Meteorológico', 'Previsão: chuva se aproximando em ~10s! Planeje pneus CHU.', 4.5);
    } else if (willClear) {
      race.pendingWeather = 'dry';
      showRadio('Radar Meteorológico', 'Previsão: a chuva vai parar em breve! Pista vai secar.', 4.5);
    } else {
      race.pendingWeather = race.weather;
    }
  }

  if (race.nextWeatherChange <= 0) {
    const next = race.pendingWeather || (race.weather === 'dry'
      ? (Math.random() < 0.34 ? 'rain' : 'dry')
      : (Math.random() < 0.58 ? 'dry' : 'rain'));
    race.pendingWeather = null;
    race.radarWarned = false;
    race.nextWeatherChange = 40 + Math.random() * 48;

    if (next !== race.weather) {
      race.weather = next;
      if (next === 'rain') {
        showRadio('Engenheiro', 'COMEÇOU A CHOVER! Chame box [P] para pneus CHU [L].', 4.5);
        showLiveEvent('🌧 CHUVA NA PISTA', 'bg-sky-500 text-slate-950 border-sky-200', 2.8);
      } else {
        showRadio('Engenheiro', 'A chuva parou! A pista está secando.', 4.0);
        showLiveEvent('☀ PISTA SECANDO', 'bg-amber-300 text-slate-950 border-amber-100', 2.6);
      }
    }
  }

  const targetRain = race.weather === 'rain' ? 0.9 : 0;
  race.rainIntensity = lerp(race.rainIntensity, targetRain, dt * 0.45);
  const dryRate = race.weather === 'rain' ? 0.045 : -0.022;
  race.wetness = clamp(race.wetness + dryRate * dt, 0, 1);

  if (race.rainIntensity > 0.05) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < Math.floor(race.rainIntensity * 6); i++) {
      race.rainDrops.push({ x: Math.random() * w, y: -10, len: 12 + Math.random() * 14, sp: 580 + Math.random() * 240 });
    }
    if (race.rainDrops.length > 180) race.rainDrops.splice(0, race.rainDrops.length - 180);
  }
  for (let i = race.rainDrops.length - 1; i >= 0; i--) {
    const d = race.rainDrops[i];
    d.y += d.sp * dt;
    d.x -= 95 * dt;
    if (d.y > window.innerHeight + 20) race.rainDrops.splice(i, 1);
  }
}

function getTireGripFactor(car) {
  const t = TIRES[car.tire] || TIRES.MED;
  const wearPenalty = 1 - (1 - car.tireWear / 100) * 0.34;
  let wetPenalty = 1;
  if (race.wetness > 0.25) {
    wetPenalty = car.tire === 'CHU' ? (0.96 - race.wetness * 0.08) : (1 - race.wetness * 0.44);
  } else if (car.tire === 'CHU') {
    wetPenalty = 0.84;
  }
  const coldPenalty = car.tireTemp < 60 ? 0.92 : (car.tireTemp > 112 ? 0.91 : 1.0);
  return t.grip * wearPenalty * wetPenalty * coldPenalty;
}

function updateCarPhysics(car, dt, throttle, brake, steer) {
  const track = race.track;
  const diff = getDifficulty();
  const teamStats = getCarTeamStats(car);
  const setup = car.isPlayer ? ensureCareerSetup() : { aero: 0, suspension: 0, gears: 0, brakes: 0 };

  if (car.pitCooldown > 0) car.pitCooldown -= dt;

  // Engine / Aero / Setup modifiers
  const engineBonus = (teamStats.engine - 72) * 0.0046;
  const aeroBonus = (teamStats.aero - 72) * 0.0042;
  const paceSkillBonus = ((car.skills.pace || 75) - 75) * 0.0032;
  const cornerSkillBonus = ((car.skills.cornering || 75) - 75) * 0.0034;

  const setupTopSpeed = 1 + setup.gears * 0.012 - setup.aero * 0.008;
  const setupGrip = 1 + setup.aero * 0.016 + setup.suspension * 0.01;
  const setupBrake = 1 + setup.brakes * 0.025;

  // XP Talents (player)
  const launchBoost = (car.isPlayer && race.mode === 'race' && race.sessionTime < 5.0)
    ? 1 + getTalentLevel('launch') * 0.065
    : 1;
  const qualiBoost = (car.isPlayer && race.mode === 'qualifying')
    ? 1 + getTalentLevel('qualiFocus') * 0.009
    : 1;
  const rainTalent = car.isPlayer ? getTalentLevel('rainKing') * 0.032 : 0;
  const softHandsMult = car.isPlayer ? (1 - getTalentLevel('softHands') * 0.04) : 1;

  const paceTop = car.paceMode === 2 ? 1.038 : car.paceMode === 0 ? 0.945 : 1.0;
  const paceWear = car.paceMode === 2 ? 1.32 : car.paceMode === 0 ? 0.72 : 1.0;
  const paceFuel = car.paceMode === 2 ? 1.24 : car.paceMode === 0 ? 0.78 : 1.0;

  // DRS & slipstream
  car.inDrsZone = isInDrsZone(track, car.s);
  car.drsEligible = race.mode === 'qualifying' || (race.scState === 'none' && race.wetness < 0.45 && race.sessionTime > 4);
  if (car.isPlayer && car.drsArmed && car.inDrsZone && car.drsEligible && !car.drsOpen) {
    car.drsOpen = true;
    audio.drsWhoosh();
  }
  if ((!car.inDrsZone || !car.drsEligible) && car.drsOpen) {
    car.drsOpen = false;
  }
  const drsTopMult = car.drsOpen ? 1.13 : 1.0;
  const drsAccMult = car.drsOpen ? 1.16 : 1.0;
  const slipMult = car.slipstream ? (car.isPlayer ? 1.045 + getTalentLevel('slipstreamMaster') * 0.012 : 1.038) : 1.0;

  // Damage penalty
  const dmgFactor = car.damage < 45 ? 0.78 + (car.damage / 45) * 0.22 : 1;
  const aiDiffFactor = car.isPlayer ? 1.0 : diff.aiPace * car.aiTargetSpeedFactor * car.weekendForm;
  const aiCornerMult = car.isPlayer ? 1.0 : (diff.aiCorner || 1.0);
  const fuelWeight = 1 + (100 - car.fuel) * 0.00055;

  const baseTopSpeed = 485 * (1 + engineBonus + paceSkillBonus) * setupTopSpeed * paceTop * drsTopMult * slipMult * fuelWeight * dmgFactor * aiDiffFactor * qualiBoost;
  const wetGripBonus = race.wetness > 0.25 ? (1 + ((car.skills.rain || 75) - 75) * 0.0038 + rainTalent) : 1;
  const gripBase = getTireGripFactor(car) * track.gripMult * setupGrip * (1 + aeroBonus + cornerSkillBonus) * wetGripBonus * aiCornerMult;

  // Forward / lateral decomposition
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx;

  let fwd = car.vx * fx + car.vy * fy;
  let lat = car.vx * rx + car.vy * ry;

  // Surface penalties
  const gravelFactor = car.inGravel ? 0.48 : 1.0;
  const offFactor = car.offTrack && !car.inGravel ? 0.74 : 1.0;
  const maxAllowedSpeed = baseTopSpeed * gravelFactor * offFactor;

  if (race.scState === 'active' && !car.isPlayer) {
    // AI obeys SC speed
    const targetSc = 242;
    if (fwd > targetSc) fwd = lerp(fwd, targetSc, dt * 3);
  }

  // Acceleration / braking / reverse
  const accelPower = 385 * (1 + engineBonus) * drsAccMult * launchBoost * (car.offTrack ? 0.65 : 1);
  if (throttle > 0) {
    fwd += throttle * accelPower * dt;
  }
  if (brake > 0) {
    if (fwd > 12) {
      fwd -= brake * 520 * setupBrake * dt;
    } else {
      fwd -= brake * 175 * dt; // Reverse!
    }
  }
  if (throttle === 0 && brake === 0) {
    fwd *= Math.max(0, 1 - dt * 0.55);
  }

  // Drag
  if (fwd > maxAllowedSpeed) {
    fwd = lerp(fwd, maxAllowedSpeed, dt * (car.inGravel ? 3.8 : 2.1));
  }
  fwd = clamp(fwd, -140, maxAllowedSpeed * 1.06);

  // Steering (works smoothly even at low speed and reverse!)
  const steerSpeedFactor = clamp(Math.abs(fwd) / 85, 0.25, 1.0);
  const highSpeedStability = 1 / (1 + Math.abs(fwd) * 0.0012);
  const reverseSign = fwd < -5 ? -1 : 1;
  const turnRate = (2.85 + Math.min(0.65, (gripBase - 0.8) * 1.1)) * steerSpeedFactor * highSpeedStability;
  car.angle += steer * turnRate * reverseSign * dt;

  // Re-project lateral friction after turning
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nrx = -nfy;
  const nry = nfx;
  const latGrip = clamp(gripBase * (car.offTrack ? 3.2 : 6.4), 2.2, 9.5);
  lat = lerp(lat, 0, clamp(latGrip * dt, 0, 1));

  car.vx = nfx * fwd + nrx * lat;
  car.vy = nfy * fwd + nry * lat;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);

  // Slip & dynamic 8-gear hybrid audio
  if (car.isPlayer) {
    const speedNorm = car.speed / Math.max(480, baseTopSpeed * 1.02);
    audio.updateEngine(
      speedNorm,
      race.active && !race.paused && !race.finished && !car.dnf,
      car.drsOpen,
      {
        throttle,
        slip: Math.abs(lat),
        braking: brake > 0,
        onCurb: car.onCurb,
        inGravel: car.inGravel,
        wetness: race.wetness,
        rain: race.rainIntensity
      }
    );
  }

  // Projection onto track & barrier sliding (zero trap!)
  const prevS = car.s;
  const proj = projectToTrack(track, car.x, car.y, car.lastIdx);
  car.lastIdx = proj.idx;
  car.s = proj.s;
  car.inTunnel = isInTunnel(track, car.s);

  const halfW = track.width * 0.5;
  const absDist = Math.abs(proj.lateral);
  car.onCurb = absDist > halfW - 10 && absDist <= halfW + 10;
  car.offTrack = absDist > halfW + 6;

  // Gravel trap detection
  car.inGravel = false;
  if (car.offTrack && track.gravelZones && track.gravelZones.length > 0) {
    for (let i = 0; i < track.gravelZones.length; i++) {
      const g = track.gravelZones[i];
      if (Math.hypot(car.x - g.x, car.y - g.y) < g.r) {
        car.inGravel = true;
        break;
      }
    }
  }

  if (car.inGravel && car.speed > 55 && Math.random() < 0.45) {
    spawnParticle(car.x, car.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.55, 7 + Math.random() * 6, '#d6b482', 'dust');
  }

  // Outer barrier limit (slide along wall — never trap or shake!)
  const barrierLimit = halfW + (track.isStreet ? 16 : 68);
  const canEnterPit = car.pitRequested && !car.inPit && car.pitCooldown <= 0 &&
    car.s >= track.pitEntryS - 120 && car.s <= track.pitEntryS + 320 && proj.lateral > halfW * 0.18;

  if (canEnterPit && (car.isPlayer ? steer > 0.1 || proj.lateral > halfW - 12 : true)) {
    enterPitLane(car);
    return;
  }

  if (absDist > barrierLimit && !car.inPit) {
    const sign = Math.sign(proj.lateral) || 1;
    const pt = track.pts[proj.idx];
    car.x = pt.x + pt.nx * sign * (barrierLimit - 1);
    car.y = pt.y + pt.ny * sign * (barrierLimit - 1);

    // Re-project velocity onto wall tangent: remove ONLY outward normal component
    const vOut = car.vx * (pt.nx * sign) + car.vy * (pt.ny * sign);
    if (vOut > 0) {
      car.vx -= pt.nx * sign * vOut;
      car.vy -= pt.ny * sign * vOut;
      car.vx *= 0.96;
      car.vy *= 0.96;
      // Apply real damage only on hard impact
      if (vOut > 62) {
        const dmg = clamp((vOut - 55) * 0.16, 1.5, 22);
        car.damage = Math.max(0, car.damage - dmg);
        spawnSparks(car.x, car.y, car.angle, 8);
        if (car.isPlayer) {
          race.camera.shake = Math.min(7, vOut * 0.032);
          audio.impact(clamp(vOut / 180, 0.25, 1));
          showLiveEvent(`COLISÃO! CHASSI ${Math.round(car.damage)}%`, 'bg-rose-500 text-white border-rose-300', 1.6);
        }
        if (car.damage <= 0) {
          handleCarDnf(car, 'acidente forte');
        }
      }
    }
  }

  // Skid marks / sparks when sliding hard or DRS
  if (Math.abs(lat) > 78 && !car.inGravel && car.speed > 130 && Math.random() < 0.45) {
    race.skidMarks.push({ x: car.x, y: car.y, a: car.angle, life: 1 });
    if (race.skidMarks.length > 260) race.skidMarks.shift();
  }
  if (car.drsOpen && Math.random() < 0.55) {
    spawnParticle(car.x - nfx * 18, car.y - nfy * 18, -nfx * 35, -nfy * 35, 0.2, 2.4, '#34d399', 'drs');
  }

  // Tire wear, temperature & fuel
  const tDef = TIRES[car.tire] || TIRES.MED;
  const tyreSkillMult = 1 - ((car.skills.tyreMgmt || 75) - 75) * 0.0045;
  const wearRate = tDef.wear * (track.def.wearMult || 1.0) * paceWear * tyreSkillMult * softHandsMult * (car.offTrack ? 1.5 : 1);
  if (race.mode === 'race' && race.sessionTime > 2) {
    car.tireWear = Math.max(4, car.tireWear - wearRate * dt * 0.55);
    car.fuel = Math.max(0, car.fuel - (0.36 * paceFuel * dt));
    if (car.fuel <= 0) {
      car.speed = Math.min(car.speed, 130);
      car.vx *= 0.94;
      car.vy *= 0.94;
    }
  }
  const targetTemp = track.ambientTemp + 38 + (car.speed / 480) * 34 + (car.paceMode === 2 ? 12 : car.paceMode === 0 ? -8 : 0) - race.wetness * 14;
  const warmupSpeed = track.ambientTemp < 14 ? 0.22 : 0.42; // Cold alpine tracks warm up slower!
  car.tireTemp = lerp(car.tireTemp, targetTemp, dt * warmupSpeed);

  // Qualifying sector splits (S1 / S2 / S3)
  if (race.mode === 'qualifying' && car.isPlayer && race.qualiPhase === 'flying' && car.lapStartTime > 0) {
    const sFrac = car.s / track.length;
    const elapsed = race.sessionTime - car.lapStartTime;
    if (race.qualiLastSector === 0 && sFrac >= 0.333 && sFrac < 0.6) {
      race.qualiLastSector = 1;
      race.qualiSectorTimes[0] = elapsed;
      updateQualiSectorBadge(1, elapsed, race.qualiTargetPole * 0.333);
    } else if (race.qualiLastSector === 1 && sFrac >= 0.666 && sFrac < 0.92) {
      race.qualiLastSector = 2;
      const s2 = elapsed - race.qualiSectorTimes[0];
      race.qualiSectorTimes[1] = s2;
      updateQualiSectorBadge(2, s2, race.qualiTargetPole * 0.333);
    }
  }

  // Continuous lap & wraparound-safe progress
  const ds = car.s - prevS;
  if (ds < -track.length * 0.55) {
    // Crossed finish line forward!
    if (race.mode === 'qualifying' && car.isPlayer) {
      if (race.qualiPhase === 'outlap') {
        race.qualiPhase = 'flying';
        car.lapStartTime = race.sessionTime;
        race.qualiLastSector = 0;
        showLiveEvent('VOLTA RÁPIDA VALENDO!', 'bg-emerald-400 text-slate-950 border-emerald-200', 2.0);
      } else if (race.qualiPhase === 'flying' && car.lapStartTime > 0) {
        const lapTime = race.sessionTime - car.lapStartTime;
        if (lapTime > 8) {
          const s3 = lapTime - race.qualiSectorTimes[0] - race.qualiSectorTimes[1];
          race.qualiSectorTimes[2] = s3;
          updateQualiSectorBadge(3, s3, race.qualiTargetPole * 0.334);
          car.bestLapTime = lapTime;
          car.lastLapTime = lapTime;
          car.finished = true;
          finishSession();
          return;
        }
      }
    }
    const lapTime = race.sessionTime - car.lapStartTime;
    if (race.mode === 'race' && race.sessionTime > 12) {
      if (car.lapStartTime > 0 && lapTime > 10) {
        car.lastLapTime = lapTime;
        if (lapTime < car.bestLapTime) car.bestLapTime = lapTime;
        if (lapTime < race.fastestLapTime) {
          race.fastestLapTime = lapTime;
          race.fastestLapCarId = car.id;
          if (car.isPlayer) showLiveEvent(`VOLTA RÁPIDA: ${formatLapTime(lapTime)}`, 'bg-purple-500 text-white border-purple-200', 2.4);
        }
      }
      car.lapStartTime = race.sessionTime;
      car.lap++;
      if (car.lap > race.totalLaps && !car.finished) {
        car.finished = true;
        car.finishTime = race.sessionTime;
        if (car.isPlayer) finishSession();
      }
    }
  }
  car.totalProgress = (car.lap - 1) * track.length + car.s;
  // Guard negative start offset before first finish line crossing
  if (car.lap === 1 && car.s > track.length * 0.72 && race.sessionTime < 14) {
    car.totalProgress = car.s - track.length;
  }
}

function updateQualiSectorBadge(sectorIdx, timeSec, refSec) {
  const el = $(`qualiS${sectorIdx}`);
  if (!el) return;
  el.textContent = `S${sectorIdx} ${timeSec.toFixed(1)}s`;
  if (timeSec <= refSec * 0.995) {
    el.className = 'px-2 py-0.5 rounded bg-purple-500/30 border border-purple-400 text-purple-200 font-bold';
  } else if (timeSec <= refSec * 1.035) {
    el.className = 'px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400 text-emerald-200 font-bold';
  } else {
    el.className = 'px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400 text-amber-200 font-bold';
  }
}

function handleCarDnf(car, reason) {
  if (car.dnf) return;
  car.dnf = true;
  car.speed = 0;
  car.vx = 0;
  car.vy = 0;
  if (car.isPlayer) {
    showRadio('Engenheiro', `Chassi zerado! Abandono por ${reason}.`, 4.0);
    setTimeout(() => { if (race.active && !race.finished) finishSession(); }, 1600);
  } else {
    showLiveEvent(`${car.code} ABANDONOU (${reason.toUpperCase()})`, 'bg-rose-500 text-white border-rose-200', 2.4);
    if (Math.random() < 0.6) triggerSafetyCar(`Carro de ${car.code} parado na pista.`);
  }
}

function updateAiInput(car) {
  const track = race.track;
  // Decide pit stop
  if (!car.inPit && !car.pitRequested && race.mode === 'race' && car.lap < race.totalLaps) {
    const needRainTire = race.wetness > 0.55 && car.tire !== 'CHU';
    const needDryTire = race.wetness < 0.22 && car.tire === 'CHU';
    const worn = car.tireWear < 28;
    const damaged = car.damage < 42;
    if (needRainTire || needDryTire || worn || damaged) {
      car.pitRequested = true;
      car.nextTire = race.wetness > 0.45 ? 'CHU' : (race.totalLaps - car.lap > 5 ? 'MED' : 'MAC');
    }
  }

  // Lookahead steering
  const lookAhead = 155 + car.speed * 0.22;
  const sp = sampleTrackAtS(track, (car.s + lookAhead) % track.length);

  // Dynamic avoidance of nearby cars ahead
  let avoidLat = car.aiLaneOffset;
  if (car.pitRequested && car.s >= track.pitEntryS - 260 && car.s <= track.pitEntryS + 220) {
    avoidLat = track.width * 0.42;
  } else {
    for (let i = 0; i < race.cars.length; i++) {
      const o = race.cars[i];
      if (o === car || o.dnf || o.inPit) continue;
      const dx = o.x - car.x;
      const dy = o.y - car.y;
      const d = Math.hypot(dx, dy);
      if (d < 92) {
        const fwdDot = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
        if (fwdDot > 15) {
          const latDot = dx * -Math.sin(car.angle) + dy * Math.cos(car.angle);
          avoidLat += latDot >= 0 ? -36 : 36;
          break;
        }
      }
    }
  }
  avoidLat = clamp(avoidLat, -track.width * 0.36, track.width * 0.38);

  const tx = sp.x + sp.nx * avoidLat;
  const ty = sp.y + sp.ny * avoidLat;
  const desiredAngle = Math.atan2(ty - car.y, tx - car.x);
  let diffAngle = desiredAngle - car.angle;
  while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;
  while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;

  const steer = clamp(diffAngle * 2.5, -1, 1);

  // Corner braking
  const curv = getCurvatureAt(track, (car.lastIdx + 10) % track.pts.length);
  let throttle = 1;
  let brake = 0;
  if (curv > 0.48 && car.speed > 265) {
    throttle = 0.25;
    brake = 0.85;
  } else if (curv > 0.28 && car.speed > 345) {
    throttle = 0.55;
    brake = 0.45;
  }

  // Prevent rear-ending slower car ahead
  for (let i = 0; i < race.cars.length; i++) {
    const o = race.cars[i];
    if (o === car || o.dnf || o.inPit) continue;
    const dx = o.x - car.x;
    const dy = o.y - car.y;
    const fwdDot = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
    const latDot = Math.abs(dx * -Math.sin(car.angle) + dy * Math.cos(car.angle));
    if (fwdDot > 10 && fwdDot < 56 && latDot < 20 && car.speed > o.speed) {
      throttle = 0.2;
      brake = Math.max(brake, 0.55);
      break;
    }
  }

  // AI DRS
  car.drsOpen = car.inDrsZone && car.drsEligible && curv < 0.14;
  return { throttle, brake, steer };
}

function resolveCarCollisions() {
  const cars = race.cars;
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i];
    if (a.dnf || a.inPit) continue;
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j];
      if (b.dnf || b.inPit) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = 26;
      if (dist > 0.01 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.52;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const relNorm = rvx * nx + rvy * ny;
        if (relNorm < 0) {
          const imp = -relNorm * 0.55;
          a.vx -= nx * imp;
          a.vy -= ny * imp;
          b.vx += nx * imp;
          b.vy += ny * imp;
          if (Math.abs(relNorm) > 58) {
            const dmg = clamp((Math.abs(relNorm) - 52) * 0.12, 1, 14);
            a.damage = Math.max(0, a.damage - dmg);
            b.damage = Math.max(0, b.damage - dmg);
            spawnSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, a.angle, 5);
            if (a.isPlayer || b.isPlayer) {
              race.camera.shake = Math.min(5, Math.abs(relNorm) * 0.03);
              audio.impact(clamp(Math.abs(relNorm) / 160, 0.2, 0.9));
            }
            if (a.damage <= 0) handleCarDnf(a, 'colisão');
            if (b.damage <= 0) handleCarDnf(b, 'colisão');
          }
        }
      }
    }
  }
}

function updateSlipstream() {
  const slipRange = 175 + getTalentLevel('slipstreamMaster') * 28;
  for (let i = 0; i < race.cars.length; i++) {
    const a = race.cars[i];
    a.slipstream = false;
    if (a.dnf || a.inPit || a.speed < 200) continue;
    const fx = Math.cos(a.angle);
    const fy = Math.sin(a.angle);
    for (let j = 0; j < race.cars.length; j++) {
      if (i === j) continue;
      const b = race.cars[j];
      if (b.dnf || b.inPit) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const fwdDot = dx * fx + dy * fy;
      const latDot = Math.abs(dx * -fy + dy * fx);
      if (fwdDot > 42 && fwdDot < slipRange && latDot < 34) {
        a.slipstream = true;
        break;
      }
    }
  }
}

function updateStandingsOrder() {
  const sorted = race.cars.slice().sort((a, b) => {
    if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    return b.totalProgress - a.totalProgress;
  });
  sorted.forEach((c, i) => { c.position = i + 1; });

  const pIdx = sorted.indexOf(race.playerCar);
  race.targetCar = pIdx > 0 ? sorted[pIdx - 1] : null;
  race.behindCar = pIdx >= 0 && pIdx < sorted.length - 1 ? sorted[pIdx + 1] : null;
  return sorted;
}

function step(dt) {
  if (!race.active || race.paused || race.finished) return;

  // Start lights countdown
  if (race.startTimer > 0) {
    race.startTimer -= dt;
    const elapsed = 3.8 - race.startTimer;
    const targetLights = Math.min(5, Math.floor(elapsed / 0.62) + 1);
    if (targetLights !== race.lightsCount && race.startTimer > 0.35) {
      race.lightsCount = targetLights;
      updateStartLightsUI(targetLights, `Luzes ${targetLights}/5...`);
      audio.beep(420, 0.11);
    }
    if (race.startTimer <= 0) {
      race.startTimer = 0;
      race.goTimer = 0.85;
      updateStartLightsUI(0, 'VAI!');
      audio.beep(880, 0.25);
    }
    return;
  }

  if (race.goTimer > 0) {
    race.goTimer -= dt;
    if (race.goTimer <= 0) updateStartLightsUI(-1, '');
  }

  race.sessionTime += dt;
  updateWeather(dt);
  updateSafetyCar(dt);

  for (let i = 0; i < race.cars.length; i++) {
    const car = race.cars[i];
    if (car.dnf || car.finished) continue;
    if (race.mode === 'qualifying' && !car.isPlayer) continue;

    if (car.inPit) {
      updatePitCar(car, dt);
      continue;
    }

    if (car.isPlayer) {
      const th = (keys.up || keys.touchUp) ? 1 : 0;
      const br = (keys.down || keys.touchDown) ? 1 : 0;
      const st = ((keys.right || keys.touchRight) ? 1 : 0) - ((keys.left || keys.touchLeft) ? 1 : 0);
      updateCarPhysics(car, dt, th, br, st);
    } else {
      const ai = updateAiInput(car);
      updateCarPhysics(car, dt, ai.throttle, ai.brake, ai.steer);
    }
  }

  if (race.mode === 'race') {
    resolveCarCollisions();
    updateSlipstream();
    updateStandingsOrder();
  }

  // Particles & skidmarks
  for (let i = race.particles.length - 1; i >= 0; i--) {
    const p = race.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) race.particles.splice(i, 1);
  }
  for (let i = race.skidMarks.length - 1; i >= 0; i--) {
    race.skidMarks[i].life -= dt * 0.14;
    if (race.skidMarks[i].life <= 0) race.skidMarks.splice(i, 1);
  }

  // Smooth camera with subtle look-ahead (restored close-up zoom)
  const p = race.playerCar;
  const lookX = p.x + Math.cos(p.angle) * (p.speed * 0.14);
  const lookY = p.y + Math.sin(p.angle) * (p.speed * 0.14);
  race.camera.x = lerp(race.camera.x, lookX, clamp(dt * 9, 0, 1));
  race.camera.y = lerp(race.camera.y, lookY, clamp(dt * 9, 0, 1));
  const mobileScale = window.innerWidth < 768 ? 0.84 : 1.0;
  const targetZoom = clamp((1.16 - (p.speed / 480) * 0.18) * mobileScale, 0.78, 1.16);
  race.camera.zoom = lerp(race.camera.zoom, targetZoom, clamp(dt * 4.5, 0, 1));
  if (race.camera.shake > 0) race.camera.shake = Math.max(0, race.camera.shake - dt * 16);

  // Radio / banner timers
  if (race.radioTimer > 0) {
    race.radioTimer -= dt;
    if (race.radioTimer <= 0) $('hudRadioBox').classList.add('hidden');
  }
  if (race.liveEventTimer > 0) {
    race.liveEventTimer -= dt;
    if (race.liveEventTimer <= 0) $('hudLiveEvent').classList.add('hidden');
  }

  // Throttled HUD updates
  race.hudTick += dt;
  if (race.hudTick >= 0.08) {
    race.hudTick = 0;
    updateHUD();
    renderMinimap();
  }
}

// =========================================================================
// RENDERING: LANDMARKS, TRACK, RACING LINE, CARS, LIGHTING
// =========================================================================
function drawLandmark(ctx, track, timeSec) {
  const lm = track.landmark;
  if (!lm) return;
  ctx.save();
  ctx.translate(lm.x, lm.y);

  switch (lm.type) {
    case 'lake':
      ctx.fillStyle = '#0284c7';
      ctx.beginPath(); ctx.ellipse(0, 0, 210, 120, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 170 + Math.sin(timeSec) * 6, 90, -0.15, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'lighthouse':
      if (assets.lmLighthouse && assets.lmLighthouse.complete && assets.lmLighthouse.naturalWidth) {
        ctx.drawImage(assets.lmLighthouse, -170, -170, 340, 340);
      } else {
        ctx.fillStyle = '#0369a1';
        ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.rotate(timeSec * 0.9);
      ctx.fillStyle = 'rgba(254,240,138,0.22)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 220, -0.18, 0.18); ctx.closePath(); ctx.fill();
      break;
    case 'tower':
      ctx.fillStyle = '#334155'; ctx.fillRect(-30, -30, 60, 60);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(-22, -22, 44, 44);
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 14px Inter'; ctx.textAlign = 'center'; ctx.fillText('SERRA', 0, 5);
      break;
    case 'desert_towers':
      for (const ox of [-90, 0, 90]) {
        ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(ox, 0, 28, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(ox, 0, 14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(254,243,199,0.8)'; ctx.fillRect(-130, 48, 260, 32);
      break;
    case 'ferris_wheel':
      if (assets.lmFerrisWheel && assets.lmFerrisWheel.complete && assets.lmFerrisWheel.naturalWidth) {
        ctx.rotate(timeSec * 0.12);
        ctx.drawImage(assets.lmFerrisWheel, -170, -170, 340, 340);
      } else {
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 12; i++) {
          const a = timeSec * 0.28 + (i * Math.PI * 2) / 12;
          ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 108, Math.sin(a) * 108); ctx.stroke();
          ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#facc15';
          ctx.beginPath(); ctx.arc(Math.cos(a) * 108, Math.sin(a) * 108, 7, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    case 'bridge':
      ctx.fillStyle = '#0ea5e9'; ctx.fillRect(-260, -70, 520, 140);
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-36, -110, 72, 220);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(-36, -12, 72, 24);
      break;
    case 'windmill':
      if (assets.lmWindmill && assets.lmWindmill.complete && assets.lmWindmill.naturalWidth) {
        ctx.drawImage(assets.lmWindmill, -180, -180, 360, 360);
      } else {
        ctx.fillStyle = '#ec4899'; ctx.fillRect(-170, -80, 110, 50);
        ctx.fillStyle = '#facc15'; ctx.fillRect(-170, -20, 110, 50);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(-170, 40, 110, 50);
        ctx.translate(70, 0);
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(timeSec * 0.7);
        ctx.fillStyle = '#e2e8f0';
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillRect(-5, 0, 10, 82);
        }
      }
      break;
    case 'canyon_arch':
      ctx.fillStyle = '#9a3412';
      ctx.beginPath(); ctx.ellipse(-40, 0, 160, 85, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c2410c';
      ctx.beginPath(); ctx.ellipse(-40, 0, 110, 55, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath(); ctx.ellipse(-40, 0, 62, 30, 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'marina_tunnel':
      ctx.fillStyle = '#0284c7';
      ctx.beginPath(); ctx.ellipse(0, 0, 220, 110, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-120, -14, 240, 28);
      for (const ox of [-75, 0, 75]) {
        if (assets.propYacht && assets.propYacht.complete && assets.propYacht.naturalWidth) {
          ctx.drawImage(assets.propYacht, ox - 34, 28, 68, 30);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(ox, 42, 22, 9, 0.1, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    case 'neon_arch':
      ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'chalets':
      for (const [ox, oy] of [[-70, -30], [30, -20], [-20, 45]]) {
        ctx.fillStyle = '#78350f'; ctx.fillRect(ox - 28, oy - 20, 56, 40);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(ox - 32, oy - 24, 64, 14);
      }
      break;
    case 'hangars':
      ctx.fillStyle = '#475569'; ctx.fillRect(-130, -70, 110, 64); ctx.fillRect(20, -70, 110, 64);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
      ctx.strokeRect(-130, -70, 110, 64); ctx.strokeRect(20, -70, 110, 64);
      break;
    case 'river':
      ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 54; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-240, -60); ctx.bezierCurveTo(-80, 90, 90, -110, 240, 60); ctx.stroke();
      break;
    case 'hotel_marina':
      ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.ellipse(0, 20, 210, 110, 0, 0, Math.PI * 2); ctx.fill();
      if (assets.lmHotelMarina && assets.lmHotelMarina.complete && assets.lmHotelMarina.naturalWidth) {
        ctx.drawImage(assets.lmHotelMarina, -190, -115, 380, 220);
      } else {
        ctx.fillStyle = '#38bdf8'; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.roundRect(-110, -85, 220, 65, 30); ctx.fill();
        ctx.globalAlpha = 1;
      }
      break;
  }
  ctx.restore();
}

function drawTrackSurface(ctx, track) {
  const pts = track.pts;
  const w = track.width;
  const [curbA, curbB] = track.def.curbColors || ['#ef4444', '#f8fafc'];

  const strokeLoop = (lw, color) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.stroke();
  };

  // Biome outer barrier / escape apron
  const barrierColor = track.isStreet ? '#38bdf8' : track.def.escapeType === 'painted' ? '#1e3a8a' : track.def.escapeType === 'snow' ? '#e2e8f0' : '#334155';
  strokeLoop(w + (track.isStreet ? 34 : 118), track.isStreet ? '#1e293b' : 'rgba(15,23,42,0.45)');
  strokeLoop(w + (track.isStreet ? 32 : 122), barrierColor);
  strokeLoop(w + (track.isStreet ? 24 : 108), track.def.escapeType === 'painted' ? '#1e293b' : track.def.theme[0]);

  // Gravel traps on classic circuits
  if (track.gravelZones && track.gravelZones.length > 0) {
    ctx.fillStyle = (race.textures && race.textures.gravel) ? race.textures.gravel : '#c2a679';
    for (const g of track.gravelZones) {
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pit lane asphalt drawn BEFORE main track border/asphalt so entry/exit merge seamlessly
  if (track.pitPts && track.pitPts.length > 2) {
    ctx.beginPath();
    ctx.moveTo(track.pitPts[0].x, track.pitPts[0].y);
    for (let i = 1; i < track.pitPts.length; i++) ctx.lineTo(track.pitPts[i].x, track.pitPts[i].y);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = (track.pitBox ? track.pitBox.laneWidth : 52) + 8;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = track.pitBox ? track.pitBox.laneWidth : 52;
    ctx.stroke();
  }

  // Asphalt base
  const asphaltFill = (race.textures && race.textures.asphalt) ? race.textures.asphalt : '#2b3240';
  strokeLoop(w + 6, '#f8fafc');
  strokeLoop(w, asphaltFill);

  // Subtle dashed center racing line when wet
  if (race.wetness > 0.2) {
    ctx.save();
    ctx.globalAlpha = race.wetness * 0.28;
    strokeLoop(w * 0.85, '#38bdf8');
    ctx.restore();
  }

  // Curbs ONLY on corners (straights stay clean!)
  ctx.lineWidth = 9;
  for (let i = 0; i < pts.length; i++) {
    const curv = getCurvatureAt(track, i);
    if (curv < 0.16) continue;
    const p0 = pts[i];
    const p1 = pts[(i + 1) % pts.length];
    const color = (Math.floor(i / 2) % 2 === 0) ? curbA : curbB;
    ctx.strokeStyle = color;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p0.x + p0.nx * side * (w * 0.5 + 1), p0.y + p0.ny * side * (w * 0.5 + 1));
      ctx.lineTo(p1.x + p1.nx * side * (w * 0.5 + 1), p1.y + p1.ny * side * (w * 0.5 + 1));
      ctx.stroke();
    }
  }

  // Pit lane markings, Pit Wall, Speed-limit lines & 8 Team Garages / Pit Stalls
  if (track.pitPts && track.pitPts.length > 2 && track.pitBox) {
    const pb = track.pitBox;
    // Yellow dashed centerline
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(track.pitPts[0].x, track.pitPts[0].y);
    for (let i = 1; i < track.pitPts.length; i++) ctx.lineTo(track.pitPts[i].x, track.pitPts[i].y);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Entry & exit white speed-limit lines
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    for (const lx of [pb.straightStartX, pb.straightEndX]) {
      ctx.beginPath();
      ctx.moveTo(lx, pb.pitY - pb.laneWidth * 0.5);
      ctx.lineTo(lx, pb.pitY + pb.laneWidth * 0.5);
      ctx.stroke();
    }

    // Painted PIT ▶ label at entry
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 12px Inter';
    ctx.textAlign = 'left';
    ctx.fillText('PIT ▶', pb.straightStartX + 10, pb.pitY + 4);

    // Concrete Pit Wall with alternating red/white safety segments
    const wallLen = pb.straightEndX - pb.straightStartX;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(pb.straightStartX, pb.pitWallY - 5, wallLen, 10);
    const segW = 28;
    for (let sx = pb.straightStartX; sx < pb.straightEndX; sx += segW) {
      const idxSeg = Math.floor((sx - pb.straightStartX) / segW);
      ctx.fillStyle = idxSeg % 2 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(sx, pb.pitWallY - 3, Math.min(segW, pb.straightEndX - sx), 6);
    }

    // Dark pit garage building backdrop + photorealistic pit building roof sprite
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(pb.straightStartX - 18, pb.garageY, wallLen + 36, 72);
    if (assets.pitBuilding && assets.pitBuilding.complete && assets.pitBuilding.naturalWidth) {
      ctx.drawImage(assets.pitBuilding, pb.straightStartX - 20, pb.garageY - 2, wallLen + 40, 76);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pb.straightStartX - 18, pb.garageY, wallLen + 36, 72);
    }

    // 8 Team Garages & Stopping Boxes
    const stallSpan = pb.xEnd - pb.xStart;
    const playerNeedsPit = Boolean(race.playerCar && (race.playerCar.pitRequested || race.playerCar.inPit));
    const playerTeamId = state.career ? state.career.teamId : null;
    TEAMS.forEach((team, idx) => {
      const tPos = 0.28 + (idx / Math.max(1, TEAMS.length - 1)) * 0.44;
      const cx = pb.xStart + tPos * stallSpan;
      const isPlayerTeam = team.id === playerTeamId;
      const pulse = 0.55 + 0.45 * Math.sin(race.sessionTime * 6);

      // Stopping box painted on pit apron
      ctx.strokeStyle = (isPlayerTeam && playerNeedsPit)
        ? `rgba(52, 211, 153, ${pulse.toFixed(2)})`
        : 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = (isPlayerTeam && playerNeedsPit) ? 3 : 2;
      ctx.strokeRect(cx - 26, pb.pitY - 12, 52, 26);

      // Team bay canopy badge at front of pit building
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fillRect(cx - 28, pb.garageY + 2, 56, 22);
      ctx.fillStyle = team.color || '#ef4444';
      ctx.fillRect(cx - 28, pb.garageY + 2, 56, 6);

      // Team code on garage front
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(team.short, cx, pb.garageY + 19);

      if (isPlayerTeam && playerNeedsPit) {
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 10px Inter';
        ctx.fillText('SEU BOX', cx, pb.pitY - 18);
      }
    });
    ctx.restore();
  }

  // Start / Finish checkered line
  const sp0 = pts[0];
  ctx.save();
  ctx.translate(sp0.x, sp0.y);
  ctx.rotate(Math.atan2(sp0.ty, sp0.tx));
  const sq = 12;
  const rows = Math.floor(w / sq);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(c * sq - sq, -w * 0.5 + r * sq, sq, sq);
    }
  }
  ctx.restore();

  // DRS zone markers (green strips)
  const drawDrsStrip = (s0, s1) => {
    const a = sampleTrackAtS(track, s0);
    const b = sampleTrackAtS(track, s1);
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  };
  drawDrsStrip(track.drsStartS, track.drsEndS);
  if (track.drs2StartS !== null) drawDrsStrip(track.drs2StartS, track.drs2EndS);

  // Braking distance boards (100m / 50m)
  if (track.brakingBoards) {
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    for (const b of track.brakingBoards) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, -9, 32, 18);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-16, -9, 32, 18);
      ctx.fillStyle = b.label === '50m' ? '#f43f5e' : '#facc15';
      ctx.fillText(b.label, 0, 4);
      ctx.restore();
    }
  }

  // Optional dynamic racing line (green = flat, yellow = lift, red = brake)
  if (race.showRacingLine) {
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < pts.length; i += 2) {
      const curv = getCurvatureAt(track, (i + 6) % pts.length);
      ctx.strokeStyle = curv > 0.44 ? 'rgba(244,63,94,0.62)' : curv > 0.24 ? 'rgba(250,204,21,0.58)' : 'rgba(52,211,153,0.42)';
      const p0 = pts[i];
      const p1 = pts[(i + 2) % pts.length];
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }
}

function drawTunnelRoof(ctx, track) {
  if (!track.tunnel) return;
  const pts = track.pts;
  ctx.save();
  ctx.beginPath();
  for (let i = track.tunnel.startIdx; i <= track.tunnel.endIdx; i++) {
    const pt = pts[i % pts.length];
    if (i === track.tunnel.startIdx) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.lineWidth = track.width + 24;
  ctx.lineCap = 'butt';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 22]);
  ctx.stroke();
  ctx.restore();
}

function drawCar(ctx, car) {
  if (car.dnf) {
    ctx.globalAlpha = 0.55;
  }
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  // Night headlight cone
  if (race.track.isNight && !car.dnf) {
    const grd = ctx.createLinearGradient(12, 0, 155, 0);
    grd.addColorStop(0, 'rgba(254,249,195,0.38)');
    grd.addColorStop(1, 'rgba(254,249,195,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(155, -42);
    ctx.lineTo(155, 42);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(-2, 3, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tires (4 open wheels) + Tinted F1 Sprite (or vector fallback)
  const tireColor = (TIRES[car.tire] || TIRES.MED).color;
  const carSprite = getTintedCarSprite(car.primary);
  if (carSprite) {
    ctx.drawImage(carSprite, -28, -12, 56, 24);
    // Subtle tire compound stripes on front/rear tires
    ctx.fillStyle = tireColor;
    ctx.fillRect(-20, -11.5, 6, 1.1);
    ctx.fillRect(-20, 10.4, 6, 1.1);
    ctx.fillRect(10, -11.2, 5.5, 1.1);
    ctx.fillRect(10, 10.1, 5.5, 1.1);
    // Driver helmet tint inside cockpit
    ctx.fillStyle = car.helmet;
    ctx.beginPath();
    ctx.arc(-1, 0, 2.7, 0, Math.PI * 2);
    ctx.fill();
    // Glowing green DRS rear wing bar when open
    if (car.drsOpen) {
      ctx.fillStyle = '#34d399';
      ctx.fillRect(-26, -8.5, 3, 17);
    }
  } else {
    ctx.fillStyle = '#0f172a';
    const wheels = [[-13, -10.5], [-13, 6.5], [9, -10], [9, 6]];
    for (const [wx, wy] of wheels) {
      ctx.fillRect(wx, wy, 9, 4.2);
      ctx.fillStyle = tireColor;
      ctx.fillRect(wx + 1, wy + (wy < 0 ? 0.5 : 3), 7, 0.8);
      ctx.fillStyle = '#0f172a';
    }

    // Main chassis
    ctx.fillStyle = car.primary;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(14, -5.5);
    ctx.lineTo(-4, -8.5);
    ctx.lineTo(-18, -7);
    ctx.lineTo(-18, 7);
    ctx.lineTo(-4, 8.5);
    ctx.lineTo(14, 5.5);
    ctx.closePath();
    ctx.fill();

    // Livery accent stripe
    ctx.fillStyle = car.accent;
    ctx.fillRect(-10, -2, 24, 4);

    // Rear wing (flashes green on DRS open)
    ctx.fillStyle = car.drsOpen ? '#34d399' : car.secondary;
    ctx.fillRect(-20, -9, 5, 18);

    // Front wing
    ctx.fillStyle = car.secondary;
    ctx.fillRect(17, -10, 4, 20);

    // Driver helmet
    ctx.fillStyle = car.helmet;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1.5, -2.5, 2.5, 5);
  }

  // Rain / night rear red LED
  if (race.track.isNight || race.wetness > 0.35) {
    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(carSprite ? -27 : -20, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.globalAlpha = 1;

  // Floating highlight ring/label for target ahead & car behind
  if (car === race.targetCar || car === race.behindCar) {
    ctx.save();
    const isAhead = car === race.targetCar;
    ctx.fillStyle = isAhead ? '#facc15' : '#f472b6';
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(isAhead ? `▲ ${car.code}` : `▼ ${car.code}`, car.x, car.y - 22);
    ctx.restore();
  }

  // Pit crew mechanics & stop countdown timer
  if (car.inPit && car.pitPhase === 'stop') {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    ctx.fillStyle = car.primary;
    for (const [mx, my] of [[-12, -16], [12, -16], [-12, 16], [12, 16]]) {
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(car.x - 30, car.y - 34, 60, 16);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(car.x - 30, car.y - 34, 60, 16);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(`BOX ${Math.max(0, car.pitStopTimer).toFixed(1)}s`, car.x, car.y - 22);
    ctx.restore();
  }
}

function drawSafetyCar(ctx) {
  const sc = race.scCar;
  if (!sc) return;
  ctx.save();
  ctx.translate(sc.x, sc.y);
  ctx.rotate(sc.angle);
  if (assets.carSafety && assets.carSafety.complete && assets.carSafety.naturalWidth) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(-1, 3, 24, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(assets.carSafety, -26, -13, 52, 26);
  } else {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.roundRect(-20, -10, 40, 20, 5); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -8, 12, 16);
  }
  if (sc.lightsOn) {
    const flash = Math.floor(sc.flashTimer * 6) % 2 === 0;
    ctx.fillStyle = flash ? 'rgba(250, 204, 21, 0.9)' : 'rgba(249, 115, 22, 0.9)';
    ctx.beginPath(); ctx.arc(-2, -5, 4.5, 0, Math.PI * 2); ctx.arc(-2, 5, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function render() {
  const canvas = $('raceCanvas');
  if (!canvas || !race.track) return;
  const ctx = canvas.getContext('2d');
  const w = window.innerWidth;
  const h = window.innerHeight;
  const track = race.track;

  // Refresh WebP textures automatically as soon as images finish loading
  if (!race.textures || race.textures.version !== assets.version) {
    race.textures = getTrackTextures(ctx, track);
  }

  ctx.clearRect(0, 0, w, h);

  // Camera transform
  ctx.save();
  const sx = (Math.random() - 0.5) * race.camera.shake;
  const sy = (Math.random() - 0.5) * race.camera.shake;
  ctx.translate(w * 0.5 + sx, h * 0.5 + sy);
  ctx.scale(race.camera.zoom, race.camera.zoom);
  ctx.translate(-race.camera.x, -race.camera.y);

  // Ground texture
  ctx.fillStyle = (race.textures && race.textures.ground) ? race.textures.ground : track.def.theme[0];
  ctx.fillRect(race.camera.x - w * 1.4, race.camera.y - h * 1.4, w * 2.8, h * 2.8);

  // Landmark in infield
  drawLandmark(ctx, track, race.sessionTime);

  // Track surface & markings
  drawTrackSurface(ctx, track);

  // Skid marks
  for (const m of race.skidMarks) {
    ctx.fillStyle = `rgba(15,23,42,${m.life * 0.35})`;
    ctx.beginPath(); ctx.arc(m.x, m.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  // Scenery props
  for (const pr of track.props) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (pr.type === 'stand') {
      if (assets.grandstand && assets.grandstand.complete && assets.grandstand.naturalWidth) {
        ctx.drawImage(assets.grandstand, -125, -42, 250, 76);
      } else {
        ctx.fillStyle = '#334155'; ctx.fillRect(-110, -24, 220, 48);
        ctx.fillStyle = '#e11d48'; ctx.fillRect(-100, -18, 200, 10);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(-100, -2, 200, 10);
      }
    } else if (pr.type === 'building') {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-26, -26, 52, 52);
      if (pr.night) {
        ctx.fillStyle = '#fef08a';
        for (let wy = -18; wy <= 10; wy += 12) {
          ctx.fillRect(-16, wy, 8, 6); ctx.fillRect(8, wy, 8, 6);
        }
      }
    } else if (pr.type === 'pine') {
      if (assets.propPineSnow && assets.propPineSnow.complete && assets.propPineSnow.naturalWidth) {
        const s = pr.size * 2.1;
        ctx.drawImage(assets.propPineSnow, -s * 0.5, -s * 0.5, s, s);
      } else {
        ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.arc(0, 0, pr.size * 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, 0, pr.size * 0.32, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pr.type === 'palm') {
      if (assets.propPalm && assets.propPalm.complete && assets.propPalm.naturalWidth) {
        const s = pr.size * 2.3;
        ctx.drawImage(assets.propPalm, -s * 0.5, -s * 0.5, s, s);
      } else {
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(0, 0, pr.size * 0.65, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pr.type === 'yacht') {
      if (assets.propYacht && assets.propYacht.complete && assets.propYacht.naturalWidth) {
        ctx.drawImage(assets.propYacht, -42, -12, 84, 24);
      } else {
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pr.type === 'tree') {
      if (assets.propTree && assets.propTree.complete && assets.propTree.naturalWidth) {
        const s = pr.size * 2.2;
        ctx.drawImage(assets.propTree, -s * 0.5, -s * 0.5, s, s);
      } else {
        ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.arc(0, 0, pr.size * 0.65, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = pr.type === 'cactus' ? '#15803d' : pr.type === 'rock' ? '#78716c' : '#166534';
      ctx.beginPath(); ctx.arc(0, 0, pr.size * 0.65, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Safety car & race cars
  drawSafetyCar(ctx);
  for (const car of race.cars) {
    if (race.mode === 'qualifying' && !car.isPlayer) continue;
    drawCar(ctx, car);
  }

  // Tunnel roof drawn OVER cars (Baía dos Ventos)
  drawTunnelRoof(ctx, track);

  // Particles
  for (const p of race.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // 4 Time-of-day lighting overlays
  if (track.timeOfDay === 'sunset') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.14)';
    ctx.fillRect(0, 0, w, h);
  } else if (track.timeOfDay === 'overcast') {
    ctx.fillStyle = 'rgba(51, 65, 85, 0.16)';
    ctx.fillRect(0, 0, w, h);
  } else if (track.timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
    ctx.fillRect(0, 0, w, h);
  }

  // Brief darkening when inside tunnel
  if (race.playerCar && race.playerCar.inTunnel) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.fillRect(0, 0, w, h);
  }

  // Rain streaks
  if (race.rainIntensity > 0.05) {
    ctx.strokeStyle = `rgba(186,230,253,${race.rainIntensity * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of race.rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + d.len);
    }
    ctx.stroke();
  }
}

function renderMinimap() {
  const cv = $('minimapCanvas');
  if (!cv || !race.track) return;
  const ctx = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);

  const b = race.track.bounds;
  const pad = 12;
  const spanX = Math.max(10, b.maxX - b.minX);
  const spanY = Math.max(10, b.maxY - b.minY);
  const sc = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
  const ox = (w - spanX * sc) * 0.5 - b.minX * sc;
  const oy = (h - spanY * sc) * 0.5 - b.minY * sc;

  ctx.beginPath();
  race.track.pts.forEach((pt, i) => {
    const mx = pt.x * sc + ox;
    const my = pt.y * sc + oy;
    if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(148,163,184,0.65)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Dots
  for (const c of race.cars) {
    if (c.dnf || (race.mode === 'qualifying' && !c.isPlayer)) continue;
    const mx = c.x * sc + ox;
    const my = c.y * sc + oy;
    ctx.fillStyle = c.isPlayer ? '#38bdf8' : c === race.targetCar ? '#facc15' : c === race.behindCar ? '#f472b6' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(mx, my, c.isPlayer ? 4.2 : (c === race.targetCar || c === race.behindCar ? 3.5 : 2.3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function updateHUD() {
  const p = race.playerCar;
  if (!p) return;

  const kmh = Math.round(p.speed * 0.66);
  $('hudSpeed').textContent = kmh;
  $('hudGear').textContent = kmh < 5 ? 'N' : String(clamp(Math.floor(kmh / 42) + 1, 1, 8));

  const leds = document.querySelectorAll('#rpmLeds > div');
  const ratio = clamp((kmh % 46) / 46, 0, 1);
  leds.forEach((led, i) => {
    const lit = i < Math.round(ratio * 10);
    led.className = lit
      ? (i >= 8 ? 'h-1.5 rounded-full bg-rose-500' : i >= 5 ? 'h-1.5 rounded-full bg-amber-400' : 'h-1.5 rounded-full bg-emerald-400')
      : 'h-1.5 rounded-full bg-slate-800';
  });

  $('hudPos').textContent = `P${p.position}`;
  $('hudLap').textContent = race.mode === 'qualifying' ? 'QUALI' : `${Math.min(p.lap, race.totalLaps)} / ${race.totalLaps}`;
  const curLapSec = p.lapStartTime > 0 ? race.sessionTime - p.lapStartTime : 0;
  $('hudTimes').textContent = `${formatLapTime(curLapSec)} | ${formatLapTime(p.bestLapTime)}`;
  $('hudWeather').textContent = race.weather === 'rain' ? '🌧 Chuva' : race.wetness > 0.25 ? '⛅ Úmida' : '☀ Seco';

  // Fuel / Damage
  const fuelPct = Math.round(p.fuel);
  $('hudFuelTxt').textContent = `${fuelPct}%`;
  $('hudFuelBar').style.width = `${fuelPct}%`;
  const dmgPct = Math.round(p.damage);
  $('hudDmgTxt').textContent = `${dmgPct}%`;
  $('hudDmgBar').style.width = `${dmgPct}%`;
  $('hudDmgBar').className = dmgPct < 40 ? 'h-full bg-rose-500' : dmgPct < 70 ? 'h-full bg-amber-400' : 'h-full bg-sky-400';

  // Tires
  const t = TIRES[p.tire] || TIRES.MED;
  $('hudTireDot').style.background = t.color;
  $('hudTireName').textContent = t.name;
  const wearPct = Math.round(p.tireWear);
  $('hudTireWearTxt').textContent = `${wearPct}%`;
  $('hudTireWearBar').style.width = `${wearPct}%`;
  $('hudTireWearBar').className = wearPct < 30 ? 'h-full bg-rose-500 transition-all' : wearPct < 60 ? 'h-full bg-amber-400 transition-all' : 'h-full bg-emerald-400 transition-all';
  const tempState = p.tireTemp < 62 ? 'Frio' : p.tireTemp > 108 ? 'Quente' : 'Ideal';
  $('hudTireTempTxt').textContent = `${Math.round(p.tireTemp)}°C • ${tempState}`;

  // Slipstream badge
  $('hudSlipstreamBadge').classList.toggle('hidden', !p.slipstream);

  // Target ahead / behind cards
  const tc = race.targetCar;
  if (tc && race.mode === 'race') {
    const gap = Math.max(0.1, (tc.totalProgress - p.totalProgress) / 420);
    $('hudTargetCard').classList.remove('hidden');
    $('hudTargetName').textContent = `P${tc.position} ${tc.code}`;
    $('hudTargetGap').textContent = `+${gap.toFixed(1)}s`;
  } else {
    $('hudTargetCard').classList.add('hidden');
  }
  const bc = race.behindCar;
  if (bc && race.mode === 'race') {
    const gap = Math.max(0.1, (p.totalProgress - bc.totalProgress) / 420);
    $('hudBehindCard').classList.remove('hidden');
    $('hudBehindName').textContent = `P${bc.position} ${bc.code}`;
    $('hudBehindGap').textContent = `-${gap.toFixed(1)}s`;
  } else {
    $('hudBehindCard').classList.add('hidden');
  }

  // Timing Tower
  const tower = $('hudTowerList');
  if (tower && race.mode === 'race') {
    const sorted = updateStandingsOrder();
    const slice = race.towerExpanded ? sorted : sorted.slice(0, 6);
    tower.innerHTML = slice.map((c) => `
      <div class="flex items-center justify-between px-1.5 py-0.5 rounded ${c.isPlayer ? 'bg-sky-500/25 text-sky-200 font-bold' : 'text-slate-300'}">
        <span class="truncate"><span class="text-slate-500 mr-1">${c.position}</span>${c.code}</span>
        <span class="text-[10px] ${c.dnf ? 'text-rose-400' : 'text-slate-400'}">${c.dnf ? 'OUT' : c.inPit ? 'BOX' : TIRES[c.tire].short}</span>
      </div>
    `).join('');
  } else if (tower && race.mode === 'qualifying') {
    tower.innerHTML = `
      <div class="px-1.5 py-1 rounded bg-sky-500/15 text-sky-200">
        <div class="font-bold">Volta Lançada</div>
        <div class="text-[10px] text-slate-300">Fase: ${race.qualiPhase === 'outlap' ? 'Preparação' : 'Cronometrada'}</div>
      </div>
      <div class="flex items-center justify-between px-1.5 py-0.5 text-slate-300">
        <span>Alvo Pole</span>
        <span class="font-bold text-purple-300">${formatLapTime(race.qualiTargetPole)}</span>
      </div>
    `;
  }

  updateHudControlsState();
}

function gameLoop(ts) {
  if (!race.active) return;
  const rawDt = (ts - race.lastTs) / 1000;
  race.lastTs = ts;
  const dt = clamp(rawDt, 0.001, 0.05);
  step(dt);
  render();
  race.rafId = requestAnimationFrame(gameLoop);
}

// =========================================================================
// POST-SESSION: RESULTS, SPONSOR, DUEL, XP, TROPHIES, RECORDS, SILLY SEASON
// =========================================================================
function evaluateSponsorGoal(goalId, pos, teammatePos, playerCar, gotFastestLap) {
  if (!goalId) return null;
  const tpl = SPONSOR_TEMPLATES.find((s) => s.id === goalId);
  if (!tpl) return null;
  let passed = false;
  if (goalId === 'safe') passed = pos < teammatePos;
  else if (goalId === 'balanced') passed = pos <= 8 && playerCar.damage >= 70;
  else if (goalId === 'bold') passed = pos <= 3 || gotFastestLap;
  return { tpl, passed };
}

export function finishSession() {
  if (race.finished) return;
  race.finished = true;
  race.active = false;
  if (race.rafId) cancelAnimationFrame(race.rafId);
  audio.updateEngine(0, false);
  resetKeys();

  const c = state.career;
  const track = race.track;
  const p = race.playerCar;

  if (race.mode === 'qualifying') {
    const pTime = p.bestLapTime < Infinity ? p.bestLapTime : race.qualiTargetPole * 1.1;
    const times = race.cars.map((car) => {
      if (car.isPlayer) return { car, time: pTime };
      const st = getEffectiveTeamStats(car.teamId);
      const strength = (st.engine + st.aero) / 160;
      const skill = ((car.skills.pace || 78) + (car.skills.cornering || 78)) / 160;
      const rnd = 0.985 + Math.random() * 0.045;
      const t = race.qualiTargetPole * (1.09 / (strength * skill)) * rnd * car.weekendForm;
      return { car, time: t };
    }).sort((a, b) => a.time - b.time);

    c.lastQualiGrid = times.map((x) => x.car.id);
    const pPos = times.findIndex((x) => x.car.isPlayer) + 1;
    const teammateIdx = times.findIndex((x) => !x.car.isPlayer && x.car.teamId === c.teamId);
    if (teammateIdx >= 0) {
      if (pPos < teammateIdx + 1) c.teammateDuel.qualiWins++;
      else c.teammateDuel.qualiLosses++;
    }
    if (pPos === 1) c.stats.poles = (c.stats.poles || 0) + 1;
    c.pd = (c.pd || 0) + (pPos <= 3 ? 20 : 10);

    // Record personal best & school record
    const lapMs = Math.round(pTime * 1000);
    if (lapMs > 8000 && lapMs < 300000) {
      if (!c.personalRecords[track.def.id] || lapMs < c.personalRecords[track.def.id]) {
        c.personalRecords[track.def.id] = lapMs;
      }
      recordsApi.submit(track.def.id, lapMs, c.driver.name, getTeam(c.teamId).short);
    }

    saveCareer(false);

    $('resBadge').textContent = 'Classificação Oficial';
    $('resTitle').textContent = `${track.def.name} — Grid de Largada`;
    $('resRewards').innerHTML = `<div class="font-bold text-sky-300">P${pPos} no grid</div><div class="text-emerald-300">+${pPos <= 3 ? 20 : 10} PD</div>`;
    $('resPodiumWrap').classList.add('hidden');
    $('resTableWrap').innerHTML = `
      <table class="w-full text-xs text-left tabular">
        <thead class="text-[10px] uppercase text-slate-500 border-b border-slate-800">
          <tr><th class="py-1.5">Pos</th><th>Piloto</th><th class="text-right">Tempo</th></tr>
        </thead>
        <tbody>
          ${times.map((row, idx) => `
            <tr class="border-b border-slate-800/50 ${row.car.isPlayer ? 'bg-sky-500/15 text-sky-200 font-bold' : 'text-slate-300'}">
              <td class="py-1.5 font-bold">${idx + 1}</td>
              <td>${getFlagEmoji(row.car.flag)} ${row.car.name} <span class="text-[10px] text-slate-500">${getTeam(row.car.teamId).short}</span></td>
              <td class="text-right font-bold">${formatLapTime(row.time)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    $('startFromQualiBtn').classList.remove('hidden');
    $('continueAfterRaceBtn').textContent = 'Voltar ao Painel';
    $('resultsModal').classList.remove('hidden');
    return;
  }

  // RACE FINISH
  const sorted = updateStandingsOrder();
  const pPos = sorted.indexOf(p) + 1;
  const teammate = sorted.find((car) => !car.isPlayer && car.teamId === c.teamId);
  const matePos = teammate ? sorted.indexOf(teammate) + 1 : 99;
  const gotFL = race.fastestLapCarId === p.id;

  // Championship points
  c.teamPoints = c.teamPoints || {};
  sorted.forEach((car, idx) => {
    const pts = car.dnf ? 0 : (POINTS_TABLE[idx] || 0) + (race.fastestLapCarId === car.id && idx < 10 ? 1 : 0);
    const entry = c.roster.find((r) => r.id === car.id);
    if (entry) entry.points = (entry.points || 0) + pts;
    c.teamPoints[car.teamId] = (c.teamPoints[car.teamId] || 0) + pts;
  });

  // Teammate duel + Piloto Nº1 bonus
  if (teammate) {
    if (pPos < matePos) c.teammateDuel.raceWins++;
    else c.teammateDuel.raceLosses++;
  }
  const isNo1 = (c.teammateDuel.qualiWins + c.teammateDuel.raceWins) >= (c.teammateDuel.qualiLosses + c.teammateDuel.raceLosses);
  c.teammateDuel.isNumberOne = isNo1;

  // Rewards (PD, Skill Points, XP, Rep, Trophies)
  let pdGain = p.dnf ? 15 : Math.max(25, 105 - pPos * 5);
  if (isNo1) pdGain = Math.round(pdGain * 1.15);
  if (gotFL) pdGain += 18;

  const sp = evaluateSponsorGoal(c.selectedSponsor, pPos, matePos, p, gotFL);
  let sponsorMsg = '';
  if (sp && sp.passed) {
    pdGain += sp.tpl.bonusPd;
    c.reputation = clamp((c.reputation || 20) + sp.tpl.bonusRep, 0, 100);
    sponsorMsg = `🎯 Meta "${sp.tpl.tier}" cumprida! +${sp.tpl.bonusPd} PD`;
  } else if (sp) {
    sponsorMsg = `Meta "${sp.tpl.tier}" não cumprida.`;
  }

  const skillPtsGain = pPos <= 3 ? 3 : pPos <= 8 ? 2 : 1;
  const xpGain = 45 + (p.dnf ? 10 : Math.max(10, (17 - pPos) * 14)) + (gotFL ? 35 : 0);
  c.pd = (c.pd || 0) + pdGain;
  c.driver.skillPoints = (c.driver.skillPoints || 0) + skillPtsGain;
  c.stats.races = (c.stats.races || 0) + 1;
  c.stats.points = (c.stats.points || 0) + (p.dnf ? 0 : (POINTS_TABLE[pPos - 1] || 0));
  if (pPos === 1) c.stats.wins = (c.stats.wins || 0) + 1;
  if (pPos <= 3) {
    c.stats.podiums = (c.stats.podiums || 0) + 1;
    c.trophies.push({ season: c.season, trackId: track.def.id, trackName: track.def.name, pos: pPos });
  }
  c.reputation = clamp((c.reputation || 20) + (pPos <= 3 ? 8 : pPos <= 8 ? 4 : 1), 0, 100);

  // XP & level up
  c.driver.xp = (c.driver.xp || 0) + xpGain;
  let leveledUp = false;
  while (c.driver.xp >= xpForLevel(c.driver.level || 1)) {
    c.driver.xp -= xpForLevel(c.driver.level || 1);
    c.driver.level = (c.driver.level || 1) + 1;
    c.driver.talentPoints = (c.driver.talentPoints || 0) + 1;
    leveledUp = true;
  }

  // Personal best & School Record D1
  if (p.bestLapTime < Infinity) {
    const lapMs = Math.round(p.bestLapTime * 1000);
    if (!c.personalRecords[track.def.id] || lapMs < c.personalRecords[track.def.id]) {
      c.personalRecords[track.def.id] = lapMs;
    }
    recordsApi.submit(track.def.id, lapMs, c.driver.name, getTeam(c.teamId).short);
  }

  // History
  const racePts = p.dnf ? 0 : (POINTS_TABLE[pPos - 1] || 0);
  c.history.push({ season: c.season, round: c.raceIndex + 1, track: track.def.name, team: getTeam(c.teamId).short, pos: pPos, pts: racePts, dnf: p.dnf });
  c.selectedSponsor = null;
  c.lastQualiGrid = null;
  c.raceIndex++;

  // Contract offers based on reputation (from round 3 onward)
  if (c.raceIndex >= 3) {
    const eligible = TEAMS
      .filter((t) => t.id !== c.teamId && (c.reputation || 0) >= (t.minRep || 0))
      .sort((a, b) => (b.minRep || 0) - (a.minRep || 0));
    c.offers = eligible.slice(0, 3).map((t) => t.id);
  }

  // Press dilemma every 2-3 races
  if (c.raceIndex < TRACKS.length && !c.activeEvent && c.raceIndex % 2 === 0 && Math.random() < 0.72) {
    c.activeEvent = PRESS_EVENTS[Math.floor(Math.random() * PRESS_EVENTS.length)];
  }

  saveCareer(false);

  // Render Results Modal
  $('resBadge').textContent = `Resultado Final • ${track.def.name}`;
  $('resTitle').textContent = p.dnf ? 'Abandono (DNF)' : `Você terminou em P${pPos}!`;
  $('resRewards').innerHTML = `
    <div class="font-bold text-emerald-300">+${pdGain} PD • +${skillPtsGain} Pt. Hab.</div>
    <div class="text-sky-300">+${xpGain} XP${leveledUp ? ' • SUBIU DE NÍVEL!' : ''}</div>
    ${sponsorMsg ? `<div class="text-[10px] text-amber-300 mt-0.5">${sponsorMsg}</div>` : ''}
  `;

  // Top 3 podium showcase
  const pWrap = $('resPodiumWrap');
  if (sorted.length >= 3) {
    const order = [sorted[1], sorted[0], sorted[2]];
    const heights = ['min-h-[96px]', 'min-h-[118px]', 'min-h-[84px]'];
    const labels = ['2º', '1º', '3º'];
    const trophyImgs = ['trophy_silver.png', 'trophy_gold.png', 'trophy_bronze.png'];
    pWrap.classList.remove('hidden');
    pWrap.innerHTML = order.map((car, idx) => `
      <div class="rounded-xl p-2.5 border ${idx === 1 ? 'bg-amber-500/20 border-amber-400/60' : 'bg-slate-900 border-slate-700'} ${heights[idx]} flex flex-col justify-end items-center">
        <img src="./assets/${trophyImgs[idx]}" alt="${labels[idx]}" class="${idx === 1 ? 'w-11 h-11' : 'w-8 h-8'} object-contain mb-1 drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]" />
        <div class="text-sm font-display font-bold text-white leading-none">${labels[idx]}</div>
        <div class="text-xs font-bold text-slate-100 truncate max-w-full mt-0.5">${getFlagEmoji(car.flag)} ${car.code}</div>
        <div class="text-[10px] text-slate-400 truncate max-w-full">${getTeam(car.teamId).short}</div>
      </div>
    `).join('');
  }

  $('resTableWrap').innerHTML = `
    <table class="w-full text-xs text-left tabular">
      <thead class="text-[10px] uppercase text-slate-500 border-b border-slate-800">
        <tr><th class="py-1.5">Pos</th><th>Piloto</th><th class="text-right">Pts</th><th class="text-right">Melhor Volta</th></tr>
      </thead>
      <tbody>
        ${sorted.map((car, idx) => `
          <tr class="border-b border-slate-800/50 ${car.isPlayer ? 'bg-sky-500/15 text-sky-200 font-bold' : 'text-slate-300'}">
            <td class="py-1.5 font-bold">${car.dnf ? 'OUT' : idx + 1}</td>
            <td>${getFlagEmoji(car.flag)} ${car.name} <span class="text-[10px] text-slate-500">${getTeam(car.teamId).short}</span></td>
            <td class="text-right text-emerald-300 font-bold">${car.dnf ? 0 : (POINTS_TABLE[idx] || 0)}</td>
            <td class="text-right text-slate-400">${formatLapTime(car.bestLapTime)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  $('startFromQualiBtn').classList.add('hidden');
  $('continueAfterRaceBtn').textContent = c.raceIndex >= TRACKS.length ? 'Ver Fim de Temporada →' : 'Voltar ao Painel →';
  $('resultsModal').classList.remove('hidden');
}

export function openSeasonEndModal() {
  const c = state.career;
  const sorted = c.roster.slice().sort((a, b) => (b.points || 0) - (a.points || 0));
  const pPos = sorted.findIndex((r) => r.isPlayer) + 1;
  const champ = sorted[0];

  if (pPos === 1) {
    c.stats.titles = (c.stats.titles || 0) + 1;
    $('seasonEndTrophy').innerHTML = '<img src="./assets/trophy_gold.png" alt="Campeão" class="w-20 h-20 object-contain mx-auto drop-shadow-[0_6px_18px_rgba(250,204,21,0.45)]" />';
    $('seasonEndTitle').textContent = 'CAMPEÃO MUNDIAL!';
  } else {
    const tf = pPos === 2 ? 'trophy_silver.png' : pPos === 3 ? 'trophy_bronze.png' : null;
    $('seasonEndTrophy').innerHTML = tf
      ? `<img src="./assets/${tf}" alt="${pPos}º" class="w-16 h-16 object-contain mx-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]" />`
      : '🏁';
    $('seasonEndTitle').textContent = `Fim da Temporada ${c.season} — P${pPos}`;
  }

  // Record timeline
  c.teamHistory.push({ season: c.season, teamId: c.teamId, teamName: getTeam(c.teamId).name, pos: pPos });

  // Silly Season: 2-3 AI driver swaps
  const aiList = c.roster.filter((r) => !r.isPlayer);
  const transfers = [];
  const swaps = Math.min(3, Math.floor(aiList.length / 4));
  for (let i = 0; i < swaps; i++) {
    const a = aiList[Math.floor(Math.random() * aiList.length)];
    const b = aiList[Math.floor(Math.random() * aiList.length)];
    if (a && b && a.id !== b.id && a.teamId !== b.teamId) {
      const tmp = a.teamId;
      a.teamId = b.teamId;
      b.teamId = tmp;
      transfers.push(`${a.name} → ${getTeam(a.teamId).short}`);
    }
  }
  c.seasonTransfers = transfers;

  // AI Team R&D evolution between seasons
  c.aiTeamBonus = c.aiTeamBonus || {};
  TEAMS.forEach((t) => {
    if (t.id !== c.teamId) {
      c.aiTeamBonus[t.id] = clamp((c.aiTeamBonus[t.id] || 0) + 2 + Math.floor(Math.random() * 2), 0, 14);
    }
  });

  $('seasonEndSub').textContent = `Temporada ${c.season} • ${champ ? champ.name : ''} campeão`;
  $('seasonEndSummary').innerHTML = transfers.length
    ? `<div>Mercado de Pilotos: <strong class="text-sky-300">${transfers.join(' • ')}</strong></div>`
    : 'Todas as equipes mantiveram suas duplas.';

  $('seasonEndPodium').innerHTML = sorted.slice(0, 3).map((r, i) => `
    <div class="rounded-xl p-2.5 bg-slate-900 border border-slate-700">
      <div class="text-amber-300 font-bold">${i + 1}º</div>
      <div class="font-bold text-white truncate">${getFlagEmoji(r.flag)} ${r.name}</div>
      <div class="text-[10px] text-slate-400">${r.points || 0} pts</div>
    </div>
  `).join('');

  $('seasonEndStats').innerHTML = `
    <div class="rounded-xl p-2 bg-slate-900 border border-slate-800"><div class="text-[10px] text-slate-400">Vitórias</div><div class="font-bold text-white">${c.stats.wins}</div></div>
    <div class="rounded-xl p-2 bg-slate-900 border border-slate-800"><div class="text-[10px] text-slate-400">Pódios</div><div class="font-bold text-white">${c.stats.podiums}</div></div>
    <div class="rounded-xl p-2 bg-slate-900 border border-slate-800"><div class="text-[10px] text-slate-400">Títulos</div><div class="font-bold text-amber-300">${c.stats.titles}</div></div>
  `;

  $('resultsModal').classList.add('hidden');
  $('seasonEndModal').classList.remove('hidden');
  saveCareer(false);
}
