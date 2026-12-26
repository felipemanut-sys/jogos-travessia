// Grid Zero 2.0 — Estado de Carreira, Sync D1, Recordes da Escola & Telas do Paddock

import { $, clamp, formatLapMs, showToast } from './audio.js';
import {
  AI_DRIVERS_BASE, DEPARTMENTS, DIFFICULTIES, FLAGS, HELMET_STYLES, LIVERY_PATTERNS,
  PRESS_EVENTS, SAVE_STORAGE_KEY, SPONSOR_TEMPLATES, TALENTS, TEAMS, TIRES, TRACKS,
  VISOR_FINISHES, getBrandLogoSvg, getFlagEmoji, migrateCareerSave,
  renderCarPreviewSvg, renderHelmetSvg, renderTeamBadge, xpForLevel
} from './data.js';
import { renderTrackPreviewSvg } from './tracks.js';

export const state = {
  career: null,
  schoolRecords: {},
  activeHubTab: 'race',
  standingsMode: 'drivers',
  createSelection: { diff: 'hard', teamId: 'calango', pattern: 'stripe' },
  onStartSession: null
};

export function getTeam(id) {
  return TEAMS.find((t) => t.id === id) || TEAMS[0];
}

export function getEffectiveTeamStats(teamId) {
  const t = getTeam(teamId);
  const upg = (state.career && state.career.teamId === teamId)
    ? state.career.upgrades
    : { engine: 0, aero: 0, chassis: 0, reliability: 0 };
  const aiBonus = (state.career && state.career.teamId !== teamId && state.career.aiTeamBonus)
    ? (state.career.aiTeamBonus[teamId] || 0)
    : 0;
  return {
    engine: clamp(t.stats.engine + upg.engine * 3 + aiBonus, 50, 99),
    aero: clamp(t.stats.aero + upg.aero * 3 + aiBonus, 50, 99),
    chassis: clamp(t.stats.chassis + upg.chassis * 3 + aiBonus, 50, 99),
    reliability: clamp(t.stats.reliability + upg.reliability * 3 + aiBonus, 50, 99)
  };
}

export function ensureCareerSetup() {
  if (!state.career) return { aero: 0, suspension: 0, gears: 0, brakes: 0 };
  if (!state.career.setup) state.career.setup = { aero: 0, suspension: 0, gears: 0, brakes: 0 };
  return state.career.setup;
}

export function ensureWeekendForm() {
  if (!state.career) return {};
  const key = `${state.career.season}-${state.career.raceIndex}`;
  if (!state.career.weekendForm || state.career.weekendFormKey !== key) {
    const map = {};
    (state.career.roster || []).forEach((r) => {
      map[r.id] = 0.962 + Math.random() * 0.076;
    });
    state.career.weekendFormKey = key;
    state.career.weekendForm = map;
  }
  return state.career.weekendForm;
}

export const recordsApi = {
  async fetchAll() {
    if (window.location.protocol === 'file:') return;
    try {
      const res = await fetch('/api/records', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.records) {
        state.schoolRecords = data.records;
        if (state.career && state.activeHubTab === 'race' && !$('hubScreen').classList.contains('hidden')) {
          renderHubRaceTab();
        }
      }
    } catch (e) {}
  },
  async submit(trackId, bestLapMs, driverName, teamShort) {
    if (window.location.protocol === 'file:') return null;
    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId, bestLapMs: Math.round(bestLapMs), driverName, teamShort })
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.schoolRecord) {
        state.schoolRecords[trackId] = data.schoolRecord;
      }
      return data;
    } catch (e) {
      return null;
    }
  }
};

export const cloudSync = {
  user: null,
  syncing: false,
  setStatus(text, isCloud = false) {
    const badge = $('titleCloudBadge');
    const hubBadge = $('hubCloudStatus');
    if (badge) {
      badge.textContent = text;
      badge.className = `px-3 py-1 rounded-full text-[11px] font-semibold border ${isCloud ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300' : 'bg-slate-900/80 border-slate-700/80 text-slate-300'}`;
    }
    if (hubBadge) {
      hubBadge.textContent = text;
      hubBadge.className = `hidden md:flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${isCloud ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-300'}`;
    }
  },
  async init() {
    if (window.location.protocol === 'file:') {
      this.setStatus('💾 Local', false);
      return;
    }
    try {
      const res = await fetch('/api/auth', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.authenticated && data.user) {
          this.user = data.user;
          this.setStatus(`☁ ${data.user.name.split(' ')[0]}`, true);
          await this.pull();
          await recordsApi.fetchAll();
          return;
        }
      }
    } catch (e) {}
    this.setStatus('💾 Local', false);
  },
  async pull() {
    if (!this.user) return;
    try {
      const res = await fetch('/api/saves?game=gridzero', { credentials: 'include' });
      if (res.ok) {
        const payload = await res.json();
        if (payload && payload.data && (!state.career || (payload.updatedAt || 0) > (state.career.updatedAt || 0))) {
          state.career = migrateCareerSave(payload.data);
          if (state.career) {
            localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state.career));
            renderTitleScreen();
          }
        }
      }
    } catch (e) {}
  },
  async push(notify = false) {
    if (!state.career) return;
    state.career.updatedAt = Date.now();
    try { localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state.career)); } catch (e) {}
    if (!this.user) {
      if (notify) showToast('Progresso salvo localmente neste navegador.');
      return;
    }
    if (this.syncing) return;
    this.syncing = true;
    try {
      const res = await fetch('/api/saves', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'gridzero', updatedAt: state.career.updatedAt, data: state.career })
      });
      if (res.ok) {
        this.setStatus(`☁ Salvo (${this.user.name.split(' ')[0]})`, true);
        if (notify) showToast('Carreira sincronizada na nuvem com sucesso!');
      }
    } catch (e) {
      if (notify) showToast('Sem conexão com a nuvem — salvo localmente.');
    } finally {
      this.syncing = false;
    }
  }
};

export function saveCareer(notify = false) {
  cloudSync.push(notify);
}

export function loadLocalCareer() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const migrated = migrateCareerSave(parsed);
      if (migrated) state.career = migrated;
    }
  } catch (e) {}
}

export function createNewCareer(name, code, num, diff, teamId, helmet, visor, accent, pattern) {
  const starterSkills = { pace: 72, cornering: 72, rain: 70, tyreMgmt: 70 };
  const roster = AI_DRIVERS_BASE.map((d) => ({ ...d, skills: { ...d.skills }, isPlayer: false, points: 0 }));
  const replaceIdx = roster.findIndex((d) => d.teamId === teamId);
  const playerEntry = {
    id: 'player',
    isPlayer: true,
    name: name.trim() || 'Piloto',
    code: (code.trim().toUpperCase() || 'PIL').slice(0, 3),
    num: clamp(parseInt(num, 10) || 27, 1, 99),
    teamId,
    flag: 'BR',
    skill: 71,
    skills: { ...starterSkills },
    helmet,
    points: 0
  };
  if (replaceIdx >= 0) roster[replaceIdx] = playerEntry;
  else roster[0] = playerEntry;

  const teamPoints = {};
  TEAMS.forEach((t) => { teamPoints[t.id] = 0; });

  state.career = migrateCareerSave({
    version: 5,
    updatedAt: Date.now(),
    season: 1,
    raceIndex: 0,
    difficulty: diff,
    teamId,
    pd: 120,
    reputation: 20,
    startTire: 'MED',
    setup: { aero: 0, suspension: 0, gears: 0, brakes: 0 },
    upgrades: { engine: 0, aero: 0, chassis: 0, reliability: 0 },
    departments: { pitCrew: 1, weatherRadar: 1, setupSim: 1 },
    teammateDuel: { qualiWins: 0, qualiLosses: 0, raceWins: 0, raceLosses: 0, isNumberOne: false },
    driver: {
      name: playerEntry.name,
      code: playerEntry.code,
      num: playerEntry.num,
      flag: 'BR',
      suitColor: getTeam(teamId).color,
      helmetColor: helmet,
      helmetStyle: 'classic',
      helmetGraphicColor: '#f8fafc',
      visorFinish: 'smoke',
      visorColor: visor,
      liveryAccent: accent,
      liveryPattern: pattern,
      rimColor: '#cbd5e1',
      skills: { ...starterSkills },
      skillPoints: 3,
      xp: 0,
      level: 1,
      talentPoints: 1,
      talents: { launch: 0, softHands: 0, rainKing: 0, qualiFocus: 0, slipstreamMaster: 0 }
    },
    roster,
    teamPoints,
    teamHistory: [{ season: 1, teamId }],
    stats: { races: 0, wins: 0, podiums: 0, poles: 0, points: 0, titles: 0 },
    history: [],
    trophies: [],
    offers: [],
    personalRecords: {},
    aiTeamBonus: {},
    options: { racingLine: false, repairInPit: true }
  });
  saveCareer(false);
}

export function showScreen(name) {
  ['titleScreen', 'createScreen', 'hubScreen', 'raceScreen'].forEach((id) => {
    const el = $(id);
    if (el) el.classList.add('hidden');
  });
  if (name === 'title') { $('titleScreen').classList.remove('hidden'); renderTitleScreen(); }
  else if (name === 'create') { $('createScreen').classList.remove('hidden'); renderCreateScreen(); }
  else if (name === 'hub') { $('hubScreen').classList.remove('hidden'); renderHub(); }
  else if (name === 'race') { $('raceScreen').classList.remove('hidden'); }
}

export function renderTitleScreen() {
  $('titleBrandLogo').innerHTML = getBrandLogoSvg(74);
  const card = $('titleSavedCard');
  const contBtn = $('titleContinueBtn');
  const newBtn = $('titleNewGameBtn');
  if (state.career) {
    const c = state.career;
    const team = getTeam(c.teamId);
    const nextTrack = TRACKS[c.raceIndex] || TRACKS[0];
    card.classList.remove('hidden');
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          ${renderTeamBadge(team, 34)}
          <div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-sky-300">Carreira Ativa • Temp. ${c.season}</div>
            <div class="text-sm font-bold text-white mt-0.5">${getFlagEmoji(c.driver.flag)} ${c.driver.name} <span class="text-slate-400">#${c.driver.num}</span></div>
            <div class="text-xs mt-0.5" style="color:${team.color}">${team.name} • Próxima: ${nextTrack.name}</div>
          </div>
        </div>
        <div class="text-right tabular">
          <div class="text-lg font-display font-bold text-white">${c.stats.points}</div>
          <div class="text-[10px] text-slate-400">pts</div>
        </div>
      </div>
    `;
    contBtn.classList.remove('hidden');
    newBtn.className = 'w-full py-3 px-5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm cursor-pointer transition';
  } else {
    card.classList.add('hidden');
    contBtn.classList.add('hidden');
    newBtn.className = 'w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-bold text-sm sm:text-base shadow-xl shadow-rose-500/25 cursor-pointer transition';
  }
}

export function renderCreateScreen() {
  document.querySelectorAll('.diff-btn').forEach((btn) => {
    const active = btn.dataset.diff === state.createSelection.diff;
    btn.className = `diff-btn py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${active ? 'bg-rose-500/20 border-rose-400 text-rose-200' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'}`;
  });
  document.querySelectorAll('.pat-btn').forEach((btn) => {
    const active = btn.dataset.pat === state.createSelection.pattern;
    btn.className = `pat-btn py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${active ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-900 border-slate-800 text-slate-400'}`;
  });

  const starters = TEAMS.filter((t) => t.tier === 1);
  $('starterTeamsGrid').innerHTML = starters.map((t) => {
    const sel = t.id === state.createSelection.teamId;
    return `
      <button type="button" data-starter="${t.id}" class="starter-team-btn text-left p-3 rounded-xl border cursor-pointer transition ${sel ? 'bg-slate-900 border-amber-400 shadow-lg shadow-amber-500/10' : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'}">
        <div class="flex items-center gap-2.5">
          ${renderTeamBadge(t, 28)}
          <div>
            <div class="text-xs font-bold text-white leading-tight">${t.name}</div>
            <div class="text-[10px] font-semibold" style="color:${t.color}">${t.motto || ''}</div>
          </div>
        </div>
        <p class="text-[11px] text-slate-400 mt-1.5 leading-snug">${t.desc}</p>
      </button>
    `;
  }).join('');

  document.querySelectorAll('.starter-team-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.createSelection.teamId = btn.dataset.starter;
      renderCreateScreen();
    });
  });

  const t = getTeam(state.createSelection.teamId);
  $('createCarPreview').innerHTML = renderCarPreviewSvg(
    t.color, t.secondary, $('inpAccentColor').value, $('inpHelmetColor').value, $('inpVisorColor').value, state.createSelection.pattern
  );
}

export function renderHub() {
  if (!state.career) return showScreen('title');
  migrateCareerSave(state.career);
  const c = state.career;
  const team = getTeam(c.teamId);
  $('hubMiniLogo').innerHTML = getBrandLogoSvg(32);
  $('hubSeasonBadge').textContent = `T${c.season}`;
  $('hubDriverMeta').innerHTML = `<span class="inline-flex items-center gap-1.5 align-middle">${renderTeamBadge(team, 18)}<span>${getFlagEmoji(c.driver.flag)} ${c.driver.name} (#${c.driver.num}) • <span style="color:${team.color}">${team.name}</span>${c.teammateDuel.isNumberOne ? ' <span class="text-amber-300 font-bold">Nº1</span>' : ''}</span></span>`;
  $('hubPdPill').textContent = `${c.pd} PD`;
  $('hubOffersDot').classList.toggle('hidden', !(c.offers && c.offers.length > 0));

  document.querySelectorAll('.hub-tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === state.activeHubTab;
    btn.className = `hub-tab-btn px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition flex items-center gap-1.5 ${
      active ? 'bg-slate-800/90 text-white border border-rose-500/40' : 'text-slate-400 hover:text-white'
    }`;
  });
  document.querySelectorAll('.hub-tab-section').forEach((sec) => sec.classList.add('hidden'));
  $(`tab-${state.activeHubTab}`).classList.remove('hidden');

  if (state.activeHubTab === 'race') renderHubRaceTab();
  else if (state.activeHubTab === 'team') renderHubTeamTab();
  else if (state.activeHubTab === 'standings') renderHubStandingsTab();
  else if (state.activeHubTab === 'career') renderHubCareerTab();
  else if (state.activeHubTab === 'offers') renderHubOffersTab();
}

export function renderHubRaceTab() {
  const c = state.career;
  const track = TRACKS[c.raceIndex] || TRACKS[0];
  const team = getTeam(c.teamId);
  const stats = getEffectiveTeamStats(c.teamId);
  const avgRating = Math.round((stats.engine + stats.aero + stats.chassis + stats.reliability) / 4);
  const rainPct = Math.round(track.rainChance * 100);
  const setup = ensureCareerSetup();
  const fmtBal = (v, negLbl, posLbl) => (v === 0 ? 'Equilibrado (0)' : v < 0 ? `${negLbl} (${v})` : `${posLbl} (+${v})`);
  const todLabel = track.timeOfDay === 'night' ? '🌙 Noturna' : track.timeOfDay === 'sunset' ? '🌅 Pôr do Sol' : track.timeOfDay === 'overcast' ? '☁ Nublada' : '☀ Manhã';
  const schoolRec = state.schoolRecords[track.id];
  const myRec = c.personalRecords[track.id];
  const hasSim = (c.departments.setupSim || 1) >= 2;
  const ev = c.activeEvent;

  const sponsorStyles = {
    emerald: { active: 'bg-emerald-500/15 border-emerald-400', badge: 'text-emerald-300' },
    sky: { active: 'bg-sky-500/15 border-sky-400', badge: 'text-sky-300' },
    amber: { active: 'bg-amber-500/15 border-amber-400', badge: 'text-amber-300' }
  };

  const bannerMap = {
    morning: './assets/banner_morning.webp',
    sunset: './assets/banner_sunset.webp',
    overcast: './assets/banner_overcast.webp',
    night: './assets/banner_night.webp'
  };
  const bannerUrl = bannerMap[track.timeOfDay] || bannerMap.morning;

  $('nextRaceCard').innerHTML = `
    ${ev ? `
      <div class="glass-card rounded-2xl p-4 bg-indigo-500/10 border-indigo-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-widest text-indigo-300">📰 Evento de Paddock</div>
          <div class="text-sm font-bold text-white mt-0.5">${ev.title}</div>
          <p class="text-xs text-slate-300 mt-0.5">${ev.desc}</p>
        </div>
        <div class="flex flex-wrap gap-2 shrink-0">
          <button type="button" data-ev-choice="a" class="ev-choice-btn px-3 py-2 rounded-xl bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-bold text-xs cursor-pointer transition">${ev.a.label}</button>
          <button type="button" data-ev-choice="b" class="ev-choice-btn px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-xs cursor-pointer transition">${ev.b.label}</button>
        </div>
      </div>
    ` : ''}

    <!-- ZONA 1: HERO DO GRANDE PRÊMIO -->
    <div class="glass-card rounded-2xl p-5 sm:p-6 relative overflow-hidden" style="background-image: linear-gradient(95deg, rgba(9,13,24,0.93) 0%, rgba(9,13,24,0.78) 58%, rgba(9,13,24,0.88) 100%), url('${bannerUrl}'); background-size: cover; background-position: center;">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div class="space-y-3.5 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
              Etapa ${c.raceIndex + 1} de ${TRACKS.length}
            </span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300">🌍 ${track.country}</span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300">🔁 ${track.laps} voltas</span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300">${track.ccw ? '↺ Anti-horária' : '↻ Horária'}</span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 font-semibold ${rainPct >= 35 ? 'text-sky-300' : 'text-amber-300'}">${rainPct >= 35 ? '🌧' : '☀'} Chuva ${rainPct}%</span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 font-semibold text-indigo-300">${todLabel}</span>
          </div>

          <div>
            <h2 class="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">${track.name}</h2>
            <p class="text-xs text-slate-300 mt-1.5 max-w-xl">💡 <strong class="text-amber-200">Engenheiro:</strong> ${track.tip}</p>
          </div>

          <!-- DNA da Pista -->
          <div class="grid grid-cols-3 gap-2.5 max-w-md">
            ${[
              ['⚡ Retas', track.dna.straights, 'bg-amber-400'],
              ['🔄 Curvas', track.dna.corners, 'bg-sky-400'],
              ['🔥 Desgaste', track.dna.wear, 'bg-rose-400']
            ].map(([lbl, val, cls]) => `
              <div class="rounded-xl bg-slate-950/75 border border-slate-800 px-3 py-2">
                <div class="flex justify-between text-[10px] mb-1"><span class="text-slate-400 font-semibold">${lbl}</span><span class="font-bold text-white tabular">${val}</span></div>
                <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${cls}" style="width:${val}%"></div></div>
              </div>
            `).join('')}
          </div>

          <!-- Recordes da Pista -->
          <div class="flex flex-wrap gap-2 text-[11px]">
            <span class="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 tabular">
              🏫 Recorde da Escola: <strong>${schoolRec ? `${formatLapMs(schoolRec.bestLapMs)} (${schoolRec.driverName})` : 'Seja o 1º!'}</strong>
            </span>
            <span class="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300 tabular">
              ⏱ Seu Recorde: <strong class="text-emerald-300">${myRec ? formatLapMs(myRec) : '--:--.--'}</strong>
            </span>
          </div>
        </div>

        <div class="w-full lg:w-72 space-y-2.5 shrink-0">
          ${renderTrackPreviewSvg(track)}
          <div class="flex items-center justify-between text-[10px] text-slate-400 px-1">
            <span>Perfil: <strong class="text-sky-300">${track.affinity === 'engine' ? 'Alta Velocidade' : track.affinity === 'aero' ? 'Técnica / Curvas' : track.affinity === 'rain' ? 'Chuva' : 'Equilibrada'}</strong></span>
            <span class="text-emerald-300 font-semibold">${track.drs2 ? '2 zonas DRS' : '1 zona DRS'}</span>
          </div>
          <button id="btnStartQuali" type="button" class="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 hover:brightness-110 text-slate-950 font-bold text-sm shadow-lg shadow-sky-500/20 cursor-pointer transition">
            ⏱ Disputar Classificação (1 Volta)
          </button>
          <button id="btnStartRaceDirect" type="button" class="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 hover:brightness-110 text-slate-950 font-bold text-sm shadow-lg shadow-rose-500/20 cursor-pointer transition">
            🏁 Ir Direto para a Corrida
          </button>
        </div>
      </div>
    </div>

    <!-- ZONA 2: ESTRATÉGIA & ACERTO EM 2 COLUNAS -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <!-- Card Esquerdo: Estratégia & Meta -->
      <div class="glass-card rounded-2xl p-5 space-y-4">
        <div class="pb-2.5 border-b border-slate-800">
          <h3 class="text-sm font-bold text-white">🎯 Estratégia & Meta da Etapa</h3>
          <p class="text-[11px] text-slate-400">Defina pneu, dificuldade e objetivo do patrocinador.</p>
        </div>

        <div class="space-y-3">
          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Pneu de Largada</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              ${Object.keys(TIRES).map((k) => {
                const tr = TIRES[k];
                const active = c.startTire === k;
                return `<button type="button" data-start-tire="${k}" class="start-tire-btn px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${active ? 'bg-slate-800 border-sky-400 text-white' : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'}"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${tr.color}"></span>${tr.name}</button>`;
              }).join('')}
            </div>
          </div>

          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Dificuldade da IA</div>
            <div class="grid grid-cols-3 gap-1.5">
              ${Object.keys(DIFFICULTIES).map((k) => {
                const d = DIFFICULTIES[k];
                const active = c.difficulty === k;
                return `<button type="button" data-hub-diff="${k}" class="hub-diff-btn px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${active ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'}">${d.label}</button>`;
              }).join('')}
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Meta de Patrocinador</div>
              <span class="text-[10px] text-slate-500">Escolha 1</span>
            </div>
            <div class="space-y-2">
              ${SPONSOR_TEMPLATES.map((sp) => {
                const active = c.selectedSponsor === sp.id;
                const sty = sponsorStyles[sp.color] || sponsorStyles.sky;
                return `
                  <button type="button" data-sponsor="${sp.id}" class="sponsor-btn w-full text-left p-2.5 rounded-xl border cursor-pointer transition ${active ? sty.active : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'}">
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-extrabold uppercase ${sty.badge}">${active ? '✓ ' : ''}${sp.tier}</span>
                      <span class="text-[10px] font-bold text-emerald-300">+${sp.bonusPd} PD • +${sp.bonusRep} Rep</span>
                    </div>
                    <div class="text-[11px] text-slate-200 mt-0.5">${sp.desc}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Card Direito: Acerto do Carro -->
      <div class="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <h3 class="text-sm font-bold text-white">⚙ Acerto & Balanceamento</h3>
              <p class="text-[11px] text-slate-400 mt-0.5">${hasSim && track.idealSetup ? `💻 Simulador: Asa ${track.idealSetup.aero} • Susp. ${track.idealSetup.suspension} • Marchas ${track.idealSetup.gears} • Freio ${track.idealSetup.brakes}` : 'Evolua o Simulador na aba Equipe para ver o setup ideal.'}</p>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5 my-3">
            <button type="button" data-preset="balanced" class="setup-preset-btn px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer transition">⚖ Equilibrado</button>
            <button type="button" data-preset="speed" class="setup-preset-btn px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-amber-300 cursor-pointer transition">⚡ Velocidade</button>
            <button type="button" data-preset="downforce" class="setup-preset-btn px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-sky-300 cursor-pointer transition">🔄 Curvas</button>
            <button type="button" data-preset="wet" class="setup-preset-btn px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-cyan-300 cursor-pointer transition">🌧 Chuva</button>
          </div>

          <div class="space-y-2.5">
            <div class="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
              <div class="flex justify-between text-xs mb-1.5"><span class="font-semibold text-slate-200">🪶 Asas / Aerodinâmica</span><span id="lblSetupAero" class="font-bold text-sky-300 tabular">${fmtBal(setup.aero, 'Retas', 'Curvas')}</span></div>
              <input id="rngSetupAero" type="range" min="-5" max="5" step="1" value="${setup.aero}" class="w-full accent-sky-400 cursor-pointer" />
            </div>
            <div class="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
              <div class="flex justify-between text-xs mb-1.5"><span class="font-semibold text-slate-200">🔩 Suspensão</span><span id="lblSetupSusp" class="font-bold text-emerald-300 tabular">${fmtBal(setup.suspension, 'Macia', 'Rígida')}</span></div>
              <input id="rngSetupSusp" type="range" min="-5" max="5" step="1" value="${setup.suspension}" class="w-full accent-emerald-400 cursor-pointer" />
            </div>
            <div class="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
              <div class="flex justify-between text-xs mb-1.5"><span class="font-semibold text-slate-200">⚙ Relação de Marchas</span><span id="lblSetupGears" class="font-bold text-amber-300 tabular">${fmtBal(setup.gears, 'Curta', 'Longa')}</span></div>
              <input id="rngSetupGears" type="range" min="-5" max="5" step="1" value="${setup.gears}" class="w-full accent-amber-400 cursor-pointer" />
            </div>
            <div class="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
              <div class="flex justify-between text-xs mb-1.5"><span class="font-semibold text-slate-200">🛑 Balanço de Freios</span><span id="lblSetupBrakes" class="font-bold text-rose-300 tabular">${fmtBal(setup.brakes, 'Estável', 'Agressivo')}</span></div>
              <input id="rngSetupBrakes" type="range" min="-5" max="5" step="1" value="${setup.brakes}" class="w-full accent-rose-400 cursor-pointer" />
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('.ev-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = c.activeEvent[btn.dataset.evChoice];
      if (!choice) return;
      if (choice.effect.pd) c.pd += choice.effect.pd;
      if (choice.effect.rep) c.reputation += choice.effect.rep;
      if (choice.effect.xp) c.driver.xp = (c.driver.xp || 0) + choice.effect.xp;
      if (choice.effect.skill) c.driver.skills[choice.effect.skill] = Math.min(99, (c.driver.skills[choice.effect.skill] || 70) + choice.effect.amount);
      c.activeEvent = null;
      saveCareer(false);
      showToast(choice.msg);
      renderHub();
    });
  });

  document.querySelectorAll('.sponsor-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      c.selectedSponsor = btn.dataset.sponsor;
      saveCareer(false);
      renderHubRaceTab();
    });
  });
  document.querySelectorAll('.start-tire-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      c.startTire = btn.dataset.startTire;
      saveCareer(false);
      renderHubRaceTab();
    });
  });
  document.querySelectorAll('.hub-diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      c.difficulty = btn.dataset.hubDiff;
      saveCareer(false);
      renderHubRaceTab();
      showToast(`Dificuldade ajustada para ${DIFFICULTIES[c.difficulty].label}.`);
    });
  });
  const updateSetup = () => {
    c.setup = {
      aero: parseInt($('rngSetupAero').value, 10),
      suspension: parseInt($('rngSetupSusp').value, 10),
      gears: parseInt($('rngSetupGears').value, 10),
      brakes: parseInt($('rngSetupBrakes').value, 10)
    };
    $('lblSetupAero').textContent = fmtBal(c.setup.aero, 'Retas', 'Curvas');
    $('lblSetupSusp').textContent = fmtBal(c.setup.suspension, 'Macia', 'Rígida');
    $('lblSetupGears').textContent = fmtBal(c.setup.gears, 'Curta', 'Longa');
    $('lblSetupBrakes').textContent = fmtBal(c.setup.brakes, 'Estável', 'Agressivo');
    saveCareer(false);
  };
  ['rngSetupAero', 'rngSetupSusp', 'rngSetupGears', 'rngSetupBrakes'].forEach((id) => $(id).addEventListener('input', updateSetup));
  const presets = {
    balanced: { aero: 0, suspension: 0, gears: 0, brakes: 0 },
    speed: { aero: -4, suspension: 1, gears: 4, brakes: 1 },
    downforce: { aero: 4, suspension: 3, gears: -3, brakes: 3 },
    wet: { aero: 4, suspension: -4, gears: -2, brakes: -3 }
  };
  document.querySelectorAll('.setup-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      c.setup = { ...presets[btn.dataset.preset] };
      saveCareer(false);
      renderHubRaceTab();
    });
  });
  $('btnStartQuali').addEventListener('click', () => state.onStartSession && state.onStartSession('qualifying'));
  $('btnStartRaceDirect').addEventListener('click', () => state.onStartSession && state.onStartSession('race'));
}

export function renderHubTeamTab() {
  const c = state.career;
  const team = getTeam(c.teamId);
  const stats = getEffectiveTeamStats(c.teamId);
  const mate = c.roster.find((r) => r.teamId === c.teamId && !r.isPlayer);
  const duel = c.teammateDuel;

  $('teamOverviewCard').innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-center gap-3.5">
        ${renderTeamBadge(team, 52)}
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-xl font-bold text-white">${team.name}</h2>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">Nível ${team.tier}</span>
            ${duel.isNumberOne ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">👑 Piloto Nº 1 (+15% PD)</span>' : ''}
          </div>
          <p class="text-xs text-slate-400 mt-0.5">${team.desc}</p>
        </div>
      </div>
      <div class="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 text-right shrink-0">
        <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-300">💰 Saldo P&D</div>
        <div class="font-display text-2xl font-bold text-emerald-300 tabular">${c.pd} PD</div>
      </div>
    </div>

    <div class="mt-4 p-3 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div class="flex items-center gap-1.5">
        <span class="text-amber-300 font-bold">⚔ Duelo Interno</span>
        <span class="text-slate-400">vs.</span>
        <strong class="text-white">${mate ? `${getFlagEmoji(mate.flag)} ${mate.name}` : 'Companheiro'}</strong>
      </div>
      <div class="flex items-center gap-4 tabular">
        <span>Classificação: <strong class="text-sky-300">${duel.qualiWins}</strong> × <strong class="text-rose-300">${duel.qualiLosses}</strong></span>
        <span>Corrida: <strong class="text-emerald-300">${duel.raceWins}</strong> × <strong class="text-rose-300">${duel.raceLosses}</strong></span>
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
      ${[
        ['⚡ Motor', stats.engine, 'text-rose-400'],
        ['🪶 Aerodinâmica', stats.aero, 'text-sky-400'],
        ['🛡 Chassi', stats.chassis, 'text-amber-300'],
        ['⚙ Confiabilidade', stats.reliability, 'text-emerald-400']
      ].map(([label, val, col]) => `
        <div class="rounded-xl bg-slate-950/80 border border-slate-800 p-3 tabular">
          <div class="text-[10px] uppercase font-bold text-slate-400">${label}</div>
          <div class="font-display text-2xl font-bold ${col} mt-0.5">${val}</div>
          <div class="h-1.5 rounded-full bg-slate-800 mt-1.5 overflow-hidden"><div class="h-full bg-current ${col}" style="width:${val}%"></div></div>
        </div>
      `).join('')}
    </div>
  `;

  const areas = [
    { key: 'engine', icon: '⚡', name: 'Unidade de Potência (Motor)', desc: 'Aumenta velocidade máxima e aceleração em retas.', accent: 'text-rose-300', bar: 'bg-rose-400' },
    { key: 'aero', icon: '🪶', name: 'Asas & Aerodinâmica', desc: 'Melhora velocidade em curvas e eficiência de DRS.', accent: 'text-sky-300', bar: 'bg-sky-400' },
    { key: 'chassis', icon: '🛡', name: 'Chassi & Suspensão', desc: 'Reduz desgaste de pneus e melhora frenagem.', accent: 'text-amber-300', bar: 'bg-amber-400' },
    { key: 'reliability', icon: '⚙', name: 'Confiabilidade & Economia', desc: 'Reduz consumo de combustível e risco de avarias.', accent: 'text-emerald-300', bar: 'bg-emerald-400' }
  ];
  const deptIcons = { pitCrew: '🔧', weatherRadar: '📡', setupSim: '💻' };

  $('teamUpgradesGrid').innerHTML = `
    <div>
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-white">🔧 Desenvolvimento do Carro (P&D)</h3>
        <span class="text-[11px] text-slate-400">Cada melhoria dá <strong class="text-emerald-300">+3</strong> no atributo</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${areas.map((a) => {
          const lvl = c.upgrades[a.key] || 0;
          const cost = 45 + lvl * 35;
          const maxed = lvl >= 6;
          const canAfford = c.pd >= cost && !maxed;
          return `
            <div class="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div class="flex items-center justify-between">
                  <h4 class="text-sm font-bold text-white">${a.icon} ${a.name}</h4>
                  <span class="text-xs font-bold ${a.accent} tabular">Nv. ${lvl}/6</span>
                </div>
                <p class="text-xs text-slate-400 mt-1">${a.desc}</p>
                <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2.5"><div class="h-full ${a.bar}" style="width:${Math.round((lvl / 6) * 100)}%"></div></div>
              </div>
              <button type="button" data-upg="${a.key}" ${canAfford ? '' : 'disabled'} class="buy-upg-btn w-full py-2.5 rounded-xl text-xs font-bold transition ${canAfford ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer' : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'}">
                ${maxed ? '✓ Nível Máximo Atingido' : `Melhorar (+3) — ${cost} PD`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="pt-4 border-t border-slate-800">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-white">🏢 Departamentos de Operação</h3>
        <span class="text-[11px] text-slate-400">Infraestrutura da equipe</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        ${DEPARTMENTS.map((dep) => {
          const lvl = c.departments[dep.key] || 1;
          const cost = dep.baseCost + (lvl - 1) * dep.stepCost;
          const maxed = lvl >= dep.max;
          const can = c.pd >= cost && !maxed;
          return `
            <div class="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div class="flex items-center justify-between">
                  <div class="text-xs font-bold text-white">${deptIcons[dep.key] || '🏢'} ${dep.label}</div>
                  <span class="text-[11px] font-bold text-sky-300 tabular">Nv. ${lvl}/${dep.max}</span>
                </div>
                <p class="text-[11px] text-slate-400 mt-1">${dep.desc}</p>
                <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2.5"><div class="h-full bg-sky-400" style="width:${Math.round((lvl / dep.max) * 100)}%"></div></div>
              </div>
              <button type="button" data-dep="${dep.key}" ${can ? '' : 'disabled'} class="buy-dep-btn w-full py-2 rounded-xl text-[11px] font-bold transition ${can ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer' : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'}">
                ${maxed ? '✓ Máximo' : `Evoluir — ${cost} PD`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.querySelectorAll('.buy-upg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.upg;
      const lvl = c.upgrades[k] || 0;
      const cost = 45 + lvl * 35;
      if (lvl >= 6 || c.pd < cost) return;
      c.pd -= cost;
      c.upgrades[k] = lvl + 1;
      saveCareer(false);
      showToast('Melhoria instalada no carro!');
      renderHub();
    });
  });
  document.querySelectorAll('.buy-dep-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dep = DEPARTMENTS.find((d) => d.key === btn.dataset.dep);
      if (!dep) return;
      const lvl = c.departments[dep.key] || 1;
      const cost = dep.baseCost + (lvl - 1) * dep.stepCost;
      if (lvl >= dep.max || c.pd < cost) return;
      c.pd -= cost;
      c.departments[dep.key] = lvl + 1;
      saveCareer(false);
      showToast(`${dep.label} atualizado para Nv. ${lvl + 1}!`);
      renderHub();
    });
  });
}

export function renderHubStandingsTab() {
  const c = state.career;
  const isDrv = state.standingsMode === 'drivers';
  const rankBadge = (i) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`);
  $('standingsSubtitle').textContent = `Temporada ${c.season} • Etapa ${Math.min(c.raceIndex + 1, TRACKS.length)}/${TRACKS.length}`;
  $('standDriversBtn').className = `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${isDrv ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'}`;
  $('standTeamsBtn').className = `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${!isDrv ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'}`;

  if (isDrv) {
    const sorted = [...c.roster].sort((a, b) => (b.points || 0) - (a.points || 0));
    $('standingsTableWrap').innerHTML = `
      <table class="w-full text-xs text-left tabular">
        <thead class="text-[10px] uppercase text-slate-400 border-b border-slate-800">
          <tr><th class="py-2 px-2">Pos</th><th class="py-2 px-2">Piloto</th><th class="py-2 px-2">Equipe</th><th class="py-2 px-2 text-right">Pts</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-800/70">
          ${sorted.map((d, i) => {
            const t = getTeam(d.teamId);
            return `
              <tr class="${d.isPlayer ? 'bg-sky-500/15 font-bold' : i < 3 ? 'bg-slate-900/40' : ''}">
                <td class="py-2 px-2 text-slate-200 font-semibold">${rankBadge(i)}</td>
                <td class="py-2 px-2 text-white">${getFlagEmoji(d.flag)} ${d.name} ${d.isPlayer ? '<span class="text-[9px] ml-1 px-1.5 py-0.5 rounded bg-sky-400 text-slate-950">VOCÊ</span>' : ''}</td>
                <td class="py-2 px-2"><span class="inline-flex items-center gap-1.5">${renderTeamBadge(t, 16)}<span class="text-slate-300">${t.short}</span></span></td>
                <td class="py-2 px-2 text-right font-bold text-white">${d.points || 0}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  } else {
    const sorted = [...TEAMS].sort((a, b) => (c.teamPoints[b.id] || 0) - (c.teamPoints[a.id] || 0));
    $('standingsTableWrap').innerHTML = `
      <table class="w-full text-xs text-left tabular">
        <thead class="text-[10px] uppercase text-slate-400 border-b border-slate-800">
          <tr><th class="py-2 px-2">Pos</th><th class="py-2 px-2">Construtor</th><th class="py-2 px-2">Nível</th><th class="py-2 px-2 text-right">Pts</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-800/70">
          ${sorted.map((t, i) => `
            <tr class="${t.id === c.teamId ? 'bg-sky-500/15 font-bold' : i < 3 ? 'bg-slate-900/40' : ''}">
              <td class="py-2 px-2 text-slate-200 font-semibold">${rankBadge(i)}</td>
              <td class="py-2 px-2 text-white"><span class="inline-flex items-center gap-2">${renderTeamBadge(t, 20)}<span>${t.name}</span></span></td>
              <td class="py-2 px-2 text-slate-400">Nível ${t.tier}</td>
              <td class="py-2 px-2 text-right font-bold text-white">${c.teamPoints[t.id] || 0}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  $('calendarStrip').innerHTML = TRACKS.map((tr, idx) => {
    const done = idx < c.raceIndex;
    const cur = idx === c.raceIndex;
    return `
      <div class="rounded-xl p-2.5 border text-[11px] ${cur ? 'bg-rose-500/15 border-rose-400/50 text-white' : done ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200' : 'bg-slate-950/60 border-slate-800 text-slate-400'}">
        <div class="flex items-center justify-between text-[10px] font-bold opacity-85">
          <span>E${idx + 1} ${done ? '✓' : cur ? '▶ PRÓX' : ''}</span>
          <span>${tr.night ? '🌙' : ''}${tr.ccw ? '↺' : ''}</span>
        </div>
        <div class="font-semibold truncate mt-0.5">${tr.name}</div>
      </div>
    `;
  }).join('');
}

export function renderHubCareerTab() {
  const c = state.career;
  const team = getTeam(c.teamId);
  const d = c.driver;
  const s = c.stats;
  const hasTitle = (s.titles || 0) >= 1;
  const has5Wins = (s.wins || 0) >= 5;
  const needXp = xpForLevel(d.level || 1);

  $('customizerLivePreview').innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div class="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-center gap-3">
        <div class="w-full rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-center">
          ${renderCarPreviewSvg(team.color, team.secondary, d.liveryAccent, d.helmetColor, d.visorColor, d.liveryPattern, d.rimColor)}
        </div>
        <div class="w-full rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-center gap-4">
          ${renderHelmetSvg(d.helmetColor, d.helmetGraphicColor, d.helmetStyle, d.visorFinish, 68)}
          <div class="text-xs space-y-1">
            <div class="font-bold text-white">${getFlagEmoji(d.flag)} ${d.name} #${d.num}</div>
            <div class="text-slate-400">Equipe: <strong class="text-slate-200">${team.short}</strong></div>
            <div class="text-slate-400">Macacão: <span class="inline-block w-3 h-3 rounded align-middle border border-white/20" style="background:${d.suitColor}"></span></div>
          </div>
        </div>
      </div>
      <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Nacionalidade</label>
          <select id="hubFlagSel" class="w-full h-9 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white">
            ${FLAGS.map((f) => `<option value="${f.code}" ${d.flag === f.code ? 'selected' : ''}>${f.emoji} ${f.label}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Estilo Capacete</label>
          <select id="hubHelmetStyleSel" class="w-full h-9 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white">
            ${HELMET_STYLES.map((hs) => `<option value="${hs.id}" ${d.helmetStyle === hs.id ? 'selected' : ''}>${hs.label}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Viseira</label>
          <select id="hubVisorSel" class="w-full h-9 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white">
            ${Object.entries(VISOR_FINISHES).map(([k, v]) => `<option value="${k}" ${d.visorFinish === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Cor Capacete</label>
          <input id="hubHelmetInp" type="color" value="${d.helmetColor}" class="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer" />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Grafismo</label>
          <input id="hubHelmetGfxInp" type="color" value="${d.helmetGraphicColor}" class="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer" />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Macacão</label>
          <input id="hubSuitInp" type="color" value="${d.suitColor}" class="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer" />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Detalhe Carro</label>
          <input id="hubAccentInp" type="color" value="${d.liveryAccent}" class="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer" />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Aro da Roda</label>
          <input id="hubRimInp" type="color" value="${d.rimColor}" class="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer" />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">Número</label>
          <input id="hubNumInp" type="number" min="1" max="99" value="${d.num}" class="w-full h-9 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-bold" />
        </div>
        <div class="col-span-2 sm:col-span-3">
          <label class="block text-[10px] text-slate-400 mb-1">Pintura do Carro (7 bases + 2 desbloqueáveis)</label>
          <select id="hubPatternSel" class="w-full h-9 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white">
            ${LIVERY_PATTERNS.map((lp) => {
              const locked = (lp.unlock === 'title' && !hasTitle) || (lp.unlock === 'wins5' && !has5Wins);
              const lockTag = lp.unlock === 'title' ? ' (1 Título)' : lp.unlock === 'wins5' ? ' (5 Vitórias)' : '';
              return `<option value="${lp.id}" ${d.liveryPattern === lp.id ? 'selected' : ''} ${locked ? 'disabled' : ''}>${locked ? '🔒 ' : ''}${lp.label}${locked ? lockTag : ''}</option>`;
            }).join('')}
          </select>
        </div>
      </div>
    </div>
  `;

  const bindCust = () => {
    d.flag = $('hubFlagSel').value;
    d.helmetStyle = $('hubHelmetStyleSel').value;
    d.visorFinish = $('hubVisorSel').value;
    d.visorColor = (VISOR_FINISHES[d.visorFinish] || VISOR_FINISHES.smoke).color;
    d.helmetColor = $('hubHelmetInp').value;
    d.helmetGraphicColor = $('hubHelmetGfxInp').value;
    d.suitColor = $('hubSuitInp').value;
    d.liveryAccent = $('hubAccentInp').value;
    d.rimColor = $('hubRimInp').value;
    d.liveryPattern = $('hubPatternSel').value;
    d.num = clamp(parseInt($('hubNumInp').value, 10) || d.num, 1, 99);
    const pRow = c.roster.find((r) => r.isPlayer);
    if (pRow) { pRow.helmet = d.helmetColor; pRow.num = d.num; pRow.flag = d.flag; }
    saveCareer(false);
    renderHub();
  };
  ['hubFlagSel', 'hubHelmetStyleSel', 'hubVisorSel', 'hubHelmetInp', 'hubHelmetGfxInp', 'hubSuitInp', 'hubAccentInp', 'hubRimInp', 'hubPatternSel', 'hubNumInp']
    .forEach((id) => $(id).addEventListener('change', bindCust));

  $('careerStatsGrid').innerHTML = [
    ['🏁', 'Corridas', s.races, 'text-white'],
    ['🏆', 'Vitórias', s.wins, 'text-amber-300'],
    ['🥇', 'Pódios', s.podiums, 'text-sky-300'],
    ['⏱', 'Poles', s.poles, 'text-purple-300'],
    ['👑', 'Títulos', s.titles || 0, 'text-yellow-300'],
    ['⭐', 'Reputação', c.reputation, 'text-rose-300']
  ].map(([ic, l, v, col]) => `
    <div class="glass-card rounded-2xl p-3.5 text-center tabular">
      <div class="text-base leading-none mb-1">${ic}</div>
      <div class="font-display text-2xl font-bold ${col}">${v}</div>
      <div class="text-[10px] uppercase tracking-wider font-bold text-slate-400 mt-0.5">${l}</div>
    </div>
  `).join('');

  const sk = d.skills;
  const sp = d.skillPoints || 0;
  const tp = d.talentPoints || 0;
  const skillMeta = [
    { key: 'pace', icon: '⚡', label: 'Ritmo & Velocidade', desc: 'Aumenta velocidade máxima e aceleração', color: 'text-amber-300', bar: 'bg-amber-400' },
    { key: 'cornering', icon: '🔄', label: 'Curvas & Aderência', desc: 'Mais grip em curvas e frenagens tardias', color: 'text-sky-300', bar: 'bg-sky-400' },
    { key: 'rain', icon: '🌧', label: 'Mestre da Chuva', desc: 'Maior controle em pista molhada', color: 'text-cyan-300', bar: 'bg-cyan-400' },
    { key: 'tyreMgmt', icon: '🛞', label: 'Gestão de Pneus', desc: 'Reduz o desgaste durante a corrida', color: 'text-emerald-300', bar: 'bg-emerald-400' }
  ];

  const hist = c.history || [];
  const trophies = c.trophies || [];
  $('careerHistoryCard').innerHTML = `
    <!-- EVOLUÇÃO: ATRIBUTOS & TALENTOS LADO A LADO -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
          <div>
            <h3 class="text-sm font-bold text-white">⚡ Atributos do Piloto</h3>
            <p class="text-[11px] text-slate-400">Evolua seus atributos (+2 por ponto).</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-extrabold ${sp > 0 ? 'bg-amber-500/20 border border-amber-400/50 text-amber-300' : 'bg-slate-900 border border-slate-700 text-slate-400'}">${sp} pt${sp === 1 ? '' : 's'}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${skillMeta.map((m) => {
            const val = sk[m.key] || 70;
            const maxed = val >= 99;
            return `
              <div class="rounded-xl bg-slate-950/75 border border-slate-800 p-3 space-y-2">
                <div class="flex items-center justify-between">
                  <div><div class="text-xs font-bold text-white">${m.icon} ${m.label}</div><div class="text-[10px] text-slate-400">${m.desc}</div></div>
                  <span class="font-display text-lg font-bold ${m.color} tabular">${val}</span>
                </div>
                <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${m.bar}" style="width:${val}%"></div></div>
                <button type="button" data-upgrade-skill="${m.key}" ${sp <= 0 || maxed ? 'disabled' : ''} class="upgrade-skill-btn w-full py-1.5 rounded-lg text-[11px] font-bold ${sp > 0 && !maxed ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer' : 'bg-slate-900 text-slate-500 cursor-not-allowed'}">${maxed ? '✓ Máximo (99)' : sp > 0 ? 'Evoluir (+2)' : 'Ganhe pontos correndo'}</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="glass-card rounded-2xl p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800">
          <div>
            <h3 class="text-sm font-bold text-white">🌟 Árvore de Talentos</h3>
            <p class="text-[11px] text-slate-400">Nível <strong class="text-purple-300">${d.level}</strong> • ${d.xp}/${needXp} XP — acompanham você ao mudar de equipe</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-extrabold ${tp > 0 ? 'bg-purple-500/20 border border-purple-400/50 text-purple-300' : 'bg-slate-900 border border-slate-700 text-slate-400'}">${tp} talento${tp === 1 ? '' : 's'}</span>
        </div>
        <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden mb-3"><div class="h-full bg-gradient-to-r from-sky-400 to-purple-400" style="width:${Math.min(100, Math.round((d.xp / Math.max(1, needXp)) * 100))}%"></div></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${TALENTS.map((tl) => {
            const lvl = (d.talents && d.talents[tl.id]) || 0;
            const maxed = lvl >= tl.max;
            return `
              <div class="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col justify-between gap-2">
                <div>
                  <div class="flex items-center justify-between"><span class="text-xs font-bold text-white">${tl.label}</span><span class="text-[10px] font-bold text-purple-300">Nv. ${lvl}/${tl.max}</span></div>
                  <p class="text-[10px] text-slate-400 mt-0.5">${tl.desc}</p>
                </div>
                <button type="button" data-upgrade-talent="${tl.id}" ${tp <= 0 || maxed ? 'disabled' : ''} class="upgrade-talent-btn w-full py-1.5 rounded-lg text-[10px] font-bold ${tp > 0 && !maxed ? 'bg-purple-400 hover:bg-purple-300 text-slate-950 cursor-pointer' : 'bg-slate-900 text-slate-500 cursor-not-allowed'}">${maxed ? '✓ Dominado' : tp > 0 ? 'Desbloquear Nv. ' + (lvl + 1) : 'Suba de nível'}</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- CONQUISTAS & TRAJETÓRIA -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-5">
        <h3 class="text-sm font-bold text-white mb-3">🏆 Sala de Troféus (${trophies.length})</h3>
        ${trophies.length === 0
          ? '<p class="text-xs text-slate-400">Conquiste um pódio (Top 3) para exibir seu primeiro troféu aqui!</p>'
          : `<div class="flex flex-wrap gap-2.5">${trophies.slice(-14).reverse().map((tr) => {
              const tFile = tr.pos === 1 ? 'trophy_gold.png' : tr.pos === 2 ? 'trophy_silver.png' : 'trophy_bronze.png';
              return `
              <div class="px-3 py-2 rounded-xl border text-center min-w-[78px] ${tr.pos === 1 ? 'bg-amber-500/15 border-amber-400/50 text-amber-200' : tr.pos === 2 ? 'bg-slate-700/30 border-slate-400/40 text-slate-200' : 'bg-orange-900/25 border-orange-400/40 text-orange-200'}">
                <img src="./assets/${tFile}" alt="Troféu ${tr.pos}º" class="w-10 h-10 object-contain mx-auto mb-1 drop-shadow-[0_3px_10px_rgba(0,0,0,0.55)]" />
                <div class="text-[10px] font-bold leading-tight">${tr.trackName || tr.track}</div>
                <div class="text-[9px] opacity-75">T${tr.season} • ${tr.pos}º</div>
              </div>
            `;
            }).join('')}</div>`}
      </div>

      <div class="glass-card rounded-2xl p-5">
        <h3 class="text-sm font-bold text-white mb-3">🧭 Linha do Tempo de Equipes</h3>
        <div class="flex flex-wrap gap-2">
          ${(c.teamHistory || []).map((th) => {
            const tm = getTeam(th.teamId);
            return `<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800 text-xs">${renderTeamBadge(tm, 18)}<strong>T${th.season}</strong> <span style="color:${tm.color}">${tm.name}</span></span>`;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- RECORDES & HISTÓRICO -->
    <div class="glass-card rounded-2xl p-5 space-y-5">
      <div>
        <h3 class="text-sm font-bold text-white mb-2.5">⏱ Livro de Recordes Pessoais (14 Pistas)</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs tabular">
          ${TRACKS.map((tr) => `
            <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800">
              <span class="text-slate-300 truncate">${tr.night ? '🌙 ' : ''}${tr.name}</span>
              <span class="font-bold ${c.personalRecords[tr.id] ? 'text-emerald-300' : 'text-slate-600'} ml-2">${c.personalRecords[tr.id] ? formatLapMs(c.personalRecords[tr.id]) : '--:--.--'}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="pt-4 border-t border-slate-800">
        <h3 class="text-sm font-bold text-white mb-2.5">📋 Histórico Recente</h3>
        ${hist.length === 0
          ? '<p class="text-xs text-slate-400">Nenhuma corrida finalizada ainda.</p>'
          : `<div class="space-y-1.5 text-xs">${hist.slice(-8).reverse().map((h) => `
              <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800">
                <span><strong class="text-white">T${h.season} • ${h.track}</strong> ${h.team ? `<span class="text-slate-400">(${h.team})</span>` : ''}</span>
                <span class="font-bold ${h.pos <= 3 ? 'text-amber-300' : 'text-slate-200'}">${h.dnf ? 'OUT' : `P${h.pos}`}${typeof h.pts === 'number' ? ` • +${h.pts} pts` : ''}</span>
              </div>
            `).join('')}</div>`}
      </div>
    </div>
  `;

  document.querySelectorAll('.upgrade-skill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.upgradeSkill;
      if ((d.skillPoints || 0) <= 0 || d.skills[k] >= 99) return;
      d.skills[k] = Math.min(99, (d.skills[k] || 70) + 2);
      d.skillPoints -= 1;
      migrateCareerSave(c);
      saveCareer(false);
      showToast('Atributo do piloto evoluído!');
      renderHubCareerTab();
    });
  });

  document.querySelectorAll('.upgrade-talent-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.upgradeTalent;
      const meta = TALENTS.find((x) => x.id === k);
      if (!meta || (d.talentPoints || 0) <= 0 || (d.talents[k] || 0) >= meta.max) return;
      d.talents[k] = (d.talents[k] || 0) + 1;
      d.talentPoints -= 1;
      saveCareer(false);
      showToast(`Talento "${meta.label}" evoluído para Nv. ${d.talents[k]}!`);
      renderHubCareerTab();
    });
  });
}

export function renderHubOffersTab() {
  const c = state.career;
  const offers = c.offers || [];
  const marketHeader = `
    <div class="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-base font-bold text-white">📩 Mercado de Pilotos</h2>
        <p class="text-xs text-slate-400 mt-0.5">Equipes Nível 2 costumam abrir portas com <strong class="text-sky-300">40+ Rep</strong> e Nível 3 com <strong class="text-amber-300">70+ Rep</strong>.</p>
      </div>
      <div class="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-400/30 text-right shrink-0">
        <div class="text-[10px] font-bold uppercase text-rose-300">⭐ Reputação</div>
        <div class="font-display text-2xl font-bold text-rose-300 tabular">${c.reputation}/100</div>
      </div>
    </div>
  `;

  if (offers.length === 0) {
    $('offersContainer').innerHTML = `
      ${marketHeader}
      <div class="glass-card rounded-2xl p-6 text-center">
        <div class="text-3xl mb-2">📭</div>
        <h3 class="text-base font-bold text-white">Nenhuma proposta na mesa ainda</h3>
        <p class="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          Complete etapas, bata seu companheiro de equipe e cumpra metas de patrocinadores para receber propostas oficiais!
        </p>
      </div>
    `;
    return;
  }

  $('offersContainer').innerHTML = `
    ${marketHeader}
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${offers.map((tid) => {
        const t = getTeam(tid);
        const mate = c.roster.find((r) => r.teamId === t.id && !r.isPlayer);
        return `
          <div class="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 border-amber-400/30">
            <div>
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2.5">
                  ${renderTeamBadge(t, 40)}
                  <div>
                    <div class="text-sm font-bold text-white">${t.name}</div>
                    <div class="text-[11px] text-amber-300">Proposta Oficial • Nível ${t.tier}</div>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-bold text-slate-200 tabular">Média ${Math.round((t.stats.engine + t.stats.aero + t.stats.chassis + t.stats.reliability) / 4)}</span>
              </div>
              <p class="text-xs text-slate-400 mt-2.5">${t.desc}</p>
              <div class="mt-3 grid grid-cols-3 gap-2 text-[10px] bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 text-center">
                <div><div class="text-slate-500">🎯 Meta</div><div class="font-bold text-white mt-0.5">Top ${t.targetRank || 8}</div></div>
                <div><div class="text-slate-500">💰 Bônus Pódio</div><div class="font-bold text-emerald-300 mt-0.5">+${t.podiumBonus || 50} PD</div></div>
                <div><div class="text-slate-500">🤝 Companheiro</div><div class="font-bold text-sky-300 truncate mt-0.5">${mate ? mate.name.split(' ')[0] : '---'}</div></div>
              </div>
            </div>
            <button type="button" data-accept-team="${t.id}" class="accept-offer-btn w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer transition">
              Assinar com ${t.name} →
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.querySelectorAll('.accept-offer-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTeamId = btn.dataset.acceptTeam;
      const oldTeamId = c.teamId;
      const pRow = c.roster.find((r) => r.isPlayer);
      const displaced = c.roster.find((r) => r.teamId === nextTeamId && !r.isPlayer);
      if (displaced) displaced.teamId = oldTeamId;
      if (pRow) pRow.teamId = nextTeamId;
      c.teamId = nextTeamId;
      c.upgrades = { engine: 0, aero: 0, chassis: 0, reliability: 0 };
      c.teammateDuel = { qualiWins: 0, qualiLosses: 0, raceWins: 0, raceLosses: 0, isNumberOne: false };
      c.teamHistory.push({ season: c.season, teamId: nextTeamId });
      c.offers = [];
      saveCareer(false);
      showToast(`Bem-vindo(a) à ${getTeam(nextTeamId).name}!`);
      state.activeHubTab = 'team';
      renderHub();
    });
  });
}

export { PRESS_EVENTS, SPONSOR_TEMPLATES };
