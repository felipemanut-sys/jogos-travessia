import { CloudSync, AudioFX } from './cloud-audio.js';
import { getClubBadgeSVG, getTrophySVG, openModal, closeModal, showToast } from './visual.js';
import {
  CLUBS,
  getClub,
  isRivalry,
  POSTURES,
  STYLES,
  FORMATIONS,
  DEFAULT_TACTICS,
  TRAINING_INTENSITIES,
  MANAGER_ORIGINS,
  TV_RIGHTS_MONTHLY,
  makePlayer,
  generateSquad,
  autoLineupSquad,
  posCompat,
  calcTeamPower,
  fmtMoney
} from './clubs.js';

const seasonHooks = {
  onRenderHub: () => {}
};

export function registerSeasonHooks(hooks = {}) {
  if (typeof hooks.onRenderHub === 'function') seasonHooks.onRenderHub = hooks.onRenderHub;
}

/* =====================================================================
   CALENDÁRIO REAL (UTC), JANELAS DE TRANSFERÊNCIAS E MIGRAÇÃO DE SAVE
   ===================================================================== */
const DOW_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MON_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MON_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const COPA_STEPS = [4, 10, 16, 22, 28];
const TOTAL_STEPS = 43; // 38 rodadas liga + 5 fases Copa do Brasil

function pad2(n) { return String(n).padStart(2, '0'); }

function makeISO(y, m, d) {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function parseISO(iso) {
  const [y, m, d] = String(iso || '2026-01-12').split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), dow: dt.getUTCDay() };
}

function addDays(iso, n) {
  const p = parseISO(iso);
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + n));
  return makeISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function diffDays(isoA, isoB) {
  const a = parseISO(isoA), b = parseISO(isoB);
  const ta = Date.UTC(a.y, a.m - 1, a.d);
  const tb = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((tb - ta) / 86_400_000);
}

function formatShortDate(iso) {
  const p = parseISO(iso);
  return `${DOW_SHORT[p.dow]}, ${pad2(p.d)} ${MON_SHORT[p.m - 1]} ${p.y}`;
}

function formatDayMonth(iso) {
  const p = parseISO(iso);
  return `${pad2(p.d)}/${MON_SHORT[p.m - 1]}`;
}

function formatMonthYear(y, m) {
  return `${MON_FULL[m - 1]} ${y}`;
}

function buildSeasonDates(year) {
  // Coleta todos os domingos e quartas de 21/Jan a 06/Dez
  const start = makeISO(year, 1, 21);
  const end = makeISO(year, 12, 6);
  const sundays = [];
  const wednesdays = [];
  let cur = start;
  while (cur <= end) {
    const p = parseISO(cur);
    if (p.dow === 0) sundays.push(cur);
    else if (p.dow === 3) wednesdays.push(cur);
    cur = addDays(cur, 1);
  }

  // Usa todos os domingos (~45 disponíveis, escolhe os primeiros 32 espaçados)
  // + quartas selecionadas para criar semanas cheias (Qua+Dom) e semanas livres
  const pool = [...sundays];
  // Adiciona 12 quartas distribuídas ao longo da temporada (inclui as 5 fases da Copa)
  const wedPick = [];
  for (let i = 0; i < 12; i++) {
    const idx = Math.min(wednesdays.length - 1, Math.round((i * (wednesdays.length - 1)) / 11));
    const d = wednesdays[idx];
    if (d && !wedPick.includes(d)) wedPick.push(d);
  }
  const merged = [...new Set([...pool, ...wedPick])].sort();

  // Seleciona exatamente TOTAL_STEPS (43) datas uniformemente espaçadas e em ordem
  const out = [];
  if (merged.length <= TOTAL_STEPS) {
    return merged.slice(0, TOTAL_STEPS);
  }
  for (let i = 0; i < TOTAL_STEPS; i++) {
    const idx = Math.round((i * (merged.length - 1)) / (TOTAL_STEPS - 1));
    out.push(merged[idx]);
  }
  // Garante que as 5 datas da Copa do Brasil caiam em quartas reais
  COPA_STEPS.forEach((stepIdx, k) => {
    const target = out[stepIdx];
    const prevD = stepIdx > 0 ? out[stepIdx - 1] : makeISO(year, 1, 14);
    const nextD = stepIdx < out.length - 1 ? out[stepIdx + 1] : makeISO(year, 12, 10);
    const cand = wednesdays.find(w => w > prevD && w < nextD && diffDays(target, w) <= 6 && diffDays(w, target) <= 6);
    if (cand) out[stepIdx] = cand;
    else if (k < wednesdays.length && wednesdays[k] > prevD && wednesdays[k] < nextD) out[stepIdx] = wednesdays[k];
  });
  return out.sort();
}

function getTransferWindowStatus(isoDate) {
  const { y, m, d } = parseISO(isoDate);
  const md = m * 100 + d; // ex.: 115, 331, 701, 831
  if (md >= 115 && md <= 331) {
    const ends = makeISO(y, 3, 31);
    return {
      open: true,
      windowNum: 1,
      ends,
      nextOpen: makeISO(y, 7, 1),
      label: `Janela Aberta (fecha em ${formatDayMonth(ends)})`,
      shortLabel: `Aberta até ${formatDayMonth(ends)}`
    };
  }
  if (md >= 701 && md <= 831) {
    const ends = makeISO(y, 8, 31);
    return {
      open: true,
      windowNum: 2,
      ends,
      nextOpen: makeISO(y + 1, 1, 15),
      label: `Janela Aberta (fecha em ${formatDayMonth(ends)})`,
      shortLabel: `Aberta até ${formatDayMonth(ends)}`
    };
  }
  if (md < 115) {
    const nextOpen = makeISO(y, 1, 15);
    return {
      open: false,
      windowNum: 0,
      ends: null,
      nextOpen,
      label: `Janela Fechada (abre em ${formatDayMonth(nextOpen)})`,
      shortLabel: `Abre ${formatDayMonth(nextOpen)}`
    };
  }
  if (md > 331 && md < 701) {
    const nextOpen = makeISO(y, 7, 1);
    return {
      open: false,
      windowNum: 0,
      ends: null,
      nextOpen,
      label: `Janela Fechada (reabre em ${formatDayMonth(nextOpen)})`,
      shortLabel: `Reabre ${formatDayMonth(nextOpen)}`
    };
  }
  const nextOpen = makeISO(y + 1, 1, 15);
  return {
    open: false,
    windowNum: 0,
    ends: null,
    nextOpen,
    label: `Janela Fechada (reabre em ${formatDayMonth(nextOpen)}/${y + 1})`,
    shortLabel: `Reabre ${formatDayMonth(nextOpen)}`
  };
}

function isWindowBoundaryDate(isoDate) {
  const { y, m, d } = parseISO(isoDate);
  const md = m * 100 + d;
  if (md === 115) return { type: 'open', label: `Janela de Transferências Aberta (até 31/Mar/${y})!` };
  if (md === 331) return { type: 'close', label: `Último dia da Janela! Fecha hoje (reabre em 01/Jul).` };
  if (md === 701) return { type: 'open', label: `Janela de Meio de Ano Aberta (até 31/Ago/${y})!` };
  if (md === 831) return { type: 'close', label: `Último dia da Janela de Meio de Ano! Fecha hoje.` };
  return null;
}

/* =====================================================================
   6. GERADOR DE TABELAS (BRASILEIRÃO A/B, SÉRIE C FIEL E COPA DO BRASIL)
   ===================================================================== */
function buildRoundRobin(teamIds, doubleRound = true) {
  const ids = [...teamIds];
  const n = ids.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const h = (r % 2 === 0 && i === 0) ? ids[n - 1 - i] : ids[i];
      const a = (r % 2 === 0 && i === 0) ? ids[i] : ids[n - 1 - i];
      matches.push({ h, a, hg: null, ag: null });
    }
    rounds.push(matches);
    ids.splice(1, 0, ids.pop());
  }
  if (!doubleRound) return rounds;
  const second = rounds.map(ms => ms.map(m => ({ h: m.a, a: m.h, hg: null, ag: null })));
  return [...rounds, ...second];
}

function initTable(ids) {
  const t = {};
  ids.forEach(id => { t[id] = { id, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }; });
  return t;
}

function sortTable(tblObj) {
  return Object.values(tblObj).sort((a, b) => b.pts - a.pts || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp);
}

function createSeasonData(divMap, squads, year) {
  const makeLeague = (div, dbl) => ({
    ids: [...divMap[div]],
    table: initTable(divMap[div]),
    rounds: buildRoundRobin(divMap[div], dbl),
    roundIdx: 0,
    phase: div === 'C' ? 'fase1' : 'pontos', // C: fase1 -> quad -> final -> done
    quad: null,
    finalC: null,
    champion: null
  });

  // Copa do Brasil: 32 clubes (20 Série A + 12 melhores da Série B)
  const copaIds = [...divMap.A, ...divMap.B.slice(0, 12)].sort(() => Math.random() - 0.5);
  const copaPairs = [];
  for (let i = 0; i < copaIds.length; i += 2) copaPairs.push({ h: copaIds[i], a: copaIds[i + 1], hg: null, ag: null, penH: null, penA: null, winner: null });
  const copaBracket = [
    copaPairs.map(m => ({ ...m })),
    Array.from({ length: 8 }, () => ({ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null })),
    Array.from({ length: 4 }, () => ({ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null })),
    Array.from({ length: 2 }, () => ({ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null })),
    [{ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null }]
  ];

  // Zera jogos/gols/assistências da temporada
  Object.values(squads).forEach(sq => sq.forEach(p => { p.games = 0; p.goals = 0; p.assists = 0; p.yellows = 0; p.susp = 0; p.injury = 0; }));

  return {
    year,
    date: makeISO(year, 1, 12),
    stepDates: buildSeasonDates(year),
    myLog: [],
    step: 0,
    leagues: { A: makeLeague('A', true), B: makeLeague('B', true), C: makeLeague('C', false) },
    copa: {
      round: 0,
      names: ['16-avas de Final', 'Oitavas de Final', 'Quartas de Final', 'Semifinal', 'Final'],
      matches: copaPairs,
      bracket: copaBracket,
      champion: null,
      active: true
    },
    copaSteps: [...COPA_STEPS],
    seasonEnded: false
  };
}

/* =====================================================================
   FINANÇAS MENSAIS (FOLHA, SÓCIO-TORCEDOR, TV, PATROCÍNIO) & TÉCNICO
   ===================================================================== */
function getMonthlyPayroll(save) {
  if (!save || !save.squads || !save.squads[save.myClubId]) return 0;
  return save.squads[save.myClubId].reduce((acc, p) => acc + (Number(p.salary) || 0), 0);
}

function getMonthlyMaintenance(save) {
  if (!save || !save.infra) return 0;
  const lvSum = (save.infra.stadium || 1) + (save.infra.ct || 1) + (save.infra.youth || 1);
  const perLv = save.myDiv === 'A' ? 65000 : save.myDiv === 'B' ? 35000 : 18000;
  return lvSum * perLv;
}

function getMonthlyTvRights(div) {
  return TV_RIGHTS_MONTHLY[div] || TV_RIGHTS_MONTHLY.C;
}

function getMonthlySocioRevenue(save) {
  if (!save || !save.season) return { rev: 0, members: 0 };
  const club = getClub(save.myClubId) || { cap: 20000 };
  const divBase = save.myDiv === 'A' ? 380000 : save.myDiv === 'B' ? 150000 : 55000;
  const sizeFactor = 0.72 + Math.min(0.65, ((club.cap || 20000) / 60000) * 0.65);
  const fansFactor = 0.65 + ((save.fansSupport || 70) / 100) * 0.7;

  let posFactor = 1;
  const lg = save.season.leagues && save.season.leagues[save.myDiv];
  if (lg && lg.table) {
    const tbl = sortTable(lg.table);
    const idx = tbl.findIndex(x => x.id === save.myClubId);
    if (idx >= 0 && tbl[idx].j >= 2) {
      if (idx < 4) posFactor = 1.12;
      else if (idx >= 16) posFactor = 0.88;
    }
  }
  const rev = Math.round(divBase * sizeFactor * fansFactor * posFactor);
  const ticketPerMember = save.myDiv === 'A' ? 58 : save.myDiv === 'B' ? 38 : 24;
  const members = Math.max(800, Math.round(rev / ticketPerMember));
  return { rev, members };
}

function calcMatchTicketRevenue(save, homeClub, oppClub = null, importanceMult = 1) {
  const club = homeClub || getClub(save.myClubId) || { cap: 20000, initDiv: 'C' };
  const stadLv = (save && save.infra && save.infra.stadium) || 1;
  const cap = Math.round((club.cap || 20000) * (1 + (stadLv - 1) * 0.12));
  const div = (save && save.myDiv) || club.initDiv || 'C';
  const fansSup = (save && save.fansSupport) || 70;

  const baseOcc = div === 'A'
    ? 0.30 + (fansSup / 100) * 0.34
    : div === 'B'
      ? 0.25 + (fansSup / 100) * 0.30
      : 0.20 + (fansSup / 100) * 0.26;

  const divRef = div === 'A' ? 78 : div === 'B' ? 71 : 66;
  const oppOvr = oppClub ? (oppClub.baseOvr || divRef) : divRef;
  const oppFactor = Math.max(0.80, Math.min(1.22, 0.96 + ((oppOvr - divRef) / 14) * 0.24));
  const impMult = Math.max(1, Number(importanceMult) || 1);

  const fans = Math.max(1200, Math.min(cap, Math.round(cap * baseOcc * oppFactor * impMult)));
  const netYield = div === 'A'
    ? 26 + (stadLv - 1) * 2.5
    : div === 'B'
      ? 15 + (stadLv - 1) * 1.5
      : 9.5 + (stadLv - 1) * 1.0;

  const rawRev = Math.round(fans * netYield);
  const ceil = div === 'A' ? 2150000 : div === 'B' ? 550000 : 180000;
  const floor = div === 'A' ? 320000 : div === 'B' ? 110000 : 35000;
  const rev = Math.min(ceil, Math.max(fans > 6000 || div !== 'A' ? floor : rawRev, rawRev));
  return { fans, rev };
}

function generateSponsorOffers(div, rep = 50) {
  const base = div === 'A' ? 900000 : div === 'B' ? 380000 : 150000;
  const repMult = 0.92 + Math.min(0.24, Math.max(0, (rep - 35) / 260));
  const m = v => Math.round((v * repMult) / 1000) * 1000;
  const stamp = `${div}_${Math.floor(Math.random() * 999)}`;
  const winBase = div === 'A' ? 120000 : div === 'B' ? 55000 : 24000;
  const titleBase = div === 'A' ? 2600000 : div === 'B' ? 1050000 : 450000;

  return [
    {
      id: `sp_fix_${stamp}`,
      name: 'Banco Atlântico',
      tagline: 'Fixo alto e previsível todo mês',
      monthly: m(base * 1.0),
      winBonus: 0,
      titleBonus: 0
    },
    {
      id: `sp_bal_${stamp}`,
      name: 'Verde Energia',
      tagline: 'Fixo equilibrado + bônus por vitórias e título',
      monthly: m(base * 0.82),
      winBonus: m(winBase),
      titleBonus: m(titleBase)
    },
    {
      id: `sp_prf_${stamp}`,
      name: 'BetNacional Pro',
      tagline: 'Aposta em resultados: bônus altos em vitórias',
      monthly: m(base * 0.65),
      winBonus: m(winBase * 1.9),
      titleBonus: m(titleBase * 1.75)
    }
  ];
}

function getFinanceForecast(save) {
  const payroll = getMonthlyPayroll(save);
  const maintenance = getMonthlyMaintenance(save);
  const socioInfo = getMonthlySocioRevenue(save);
  const tv = getMonthlyTvRights(save.myDiv);
  const sponsorMonthly = (save.finance && save.finance.sponsor && save.finance.sponsor.monthly) ? save.finance.sponsor.monthly : 0;
  const fixedIncome = socioInfo.rev + tv + sponsorMonthly;
  const fixedExpense = payroll + maintenance;
  const netMonthly = fixedIncome - fixedExpense;

  const club = getClub(save.myClubId) || { cap: 20000, initDiv: 'C' };
  const avgTicketHome = calcMatchTicketRevenue(save, club, null).rev;

  return {
    payroll,
    maintenance,
    socio: socioInfo.rev,
    sociosCount: socioInfo.members,
    tv,
    sponsorMonthly,
    fixedIncome,
    fixedExpense,
    netMonthly,
    avgTicketHome
  };
}

function processMonthlyClosing(save, prevYM) {
  if (!save || !save.finance) return null;
  const [py, pm] = String(prevYM || save.season.date.slice(0, 7)).split('-').map(Number);
  const monthLabel = `${MON_SHORT[(pm || 1) - 1]}/${py}`;
  const fc = getFinanceForecast(save);

  const pushTo = (txt, val) => {
    if (save === App.save) {
      addLedger(txt, val);
    } else {
      save.cash += val;
      if (!Array.isArray(save.ledger)) save.ledger = [];
      save.ledger.unshift({ txt, val, date: save.season ? save.season.date : null });
      if (save.ledger.length > 25) save.ledger.length = 25;
    }
  };

  pushTo(`Folha salarial (${monthLabel})`, -fc.payroll);
  pushTo(`Manutenção de estrutura (${monthLabel})`, -fc.maintenance);
  pushTo(`Sócio-Torcedor (${monthLabel})`, fc.socio);
  pushTo(`Direitos de TV • Série ${save.myDiv} (${monthLabel})`, fc.tv);
  if (save.finance.sponsor && save.finance.sponsor.monthly > 0) {
    pushTo(`Patrocínio Máster • ${save.finance.sponsor.name} (${monthLabel})`, save.finance.sponsor.monthly);
  }

  save.finance.lastProcessedMonth = save.season.date.slice(0, 7);
  save.finance.totalMonthlyClosings = (save.finance.totalMonthlyClosings || 0) + 1;

  // Evolução mensal gradual de jovens atletas (acelerada por CT e intensidade de treino)
  const mySq = (save.squads && save.squads[save.myClubId]) || [];
  const ctLv = (save.infra && save.infra.ct) || 1;
  const intenKey = save.trainingIntensity || 'normal';
  const evoChance = 0.14 + ctLv * 0.04 + (intenKey === 'pesada' ? 0.08 : intenKey === 'normal' ? 0.03 : 0);
  let evolved = 0;
  mySq.forEach(p => {
    if (!p || p.injury > 0 || p.age > 22 || p.ovr >= p.pot || evolved >= 2) return;
    if (Math.random() < evoChance) {
      p.ovr = Math.min(p.pot, p.ovr + 1);
      p.atq = Math.min(99, p.atq + 1);
      p.mei = Math.min(99, p.mei + 1);
      p.def = Math.min(99, p.def + 1);
      p.ovrDelta = (Number(p.ovrDelta) || 0) + 1;
      evolved++;
      pushNews(save, `📈 Evolução: ${p.short} subiu para OVR ${p.ovr} (+1)!`);
    }
  });

  // Olheiros: salário mensal e relatório automático
  if (Array.isArray(save.scouts) && save.scouts.length > 0) {
    const scoutPayroll = save.scouts.reduce((acc, sc) => acc + ((SCOUT_TIERS[sc.tier] && SCOUT_TIERS[sc.tier].monthlyCost) || 0), 0);
    if (scoutPayroll > 0) {
      pushTo(`Olheiros (${save.scouts.length} ativo${save.scouts.length > 1 ? 's' : ''}) • ${monthLabel}`, -scoutPayroll);
    }
    runMonthlyScouting(save);
  }

  const sign = fc.netMonthly >= 0 ? '+' : '';
  pushNews(save, `💰 Fechamento ${monthLabel}: saldo ${sign}${fmtMoney(fc.netMonthly)} (Entradas ${fmtMoney(fc.fixedIncome)} • Saídas ${fmtMoney(fc.fixedExpense)}).`);
  return { monthLabel, net: fc.netMonthly, income: fc.fixedIncome, expense: fc.fixedExpense };
}

function xpForNextLevel(level) {
  return 100 + (Math.max(1, Number(level) || 1) - 1) * 60;
}

function createDefaultManager(name = 'Técnico', origin = 'estrategista', avatar = 'av1') {
  const safeOrigin = MANAGER_ORIGINS[origin] ? origin : 'estrategista';
  const skills = { tatica: 1, negociacao: 1, gestao: 1, olheiro: 1 };
  const bonusKey = MANAGER_ORIGINS[safeOrigin].skill;
  if (skills[bonusKey] !== undefined) skills[bonusKey] = 2;
  return {
    name: String(name || 'Técnico').trim().slice(0, 32) || 'Técnico',
    origin: safeOrigin,
    avatar: avatar || 'av1',
    level: 1,
    xp: 0,
    points: 1,
    skills
  };
}

function grantManagerXp(save, amount, reason = '') {
  if (!save) return { leveledUp: false, newLevel: 1, gainedPoints: 0 };
  if (!save.manager) save.manager = createDefaultManager();
  const mgr = save.manager;
  mgr.xp = (Number(mgr.xp) || 0) + Math.max(0, Number(amount) || 0);
  let leveledUp = false;
  let gainedPoints = 0;
  while (mgr.xp >= xpForNextLevel(mgr.level)) {
    mgr.xp -= xpForNextLevel(mgr.level);
    mgr.level = (Number(mgr.level) || 1) + 1;
    mgr.points = (Number(mgr.points) || 0) + 1;
    gainedPoints++;
    leveledUp = true;
    pushNews(save, `🏅 Nível ${mgr.level} alcançado! +1 ponto de habilidade${reason ? ` (${reason})` : ''}.`);
  }
  return { leveledUp, newLevel: mgr.level, gainedPoints };
}

/* =====================================================================
   MERCADO VIVO ENTRE CLUBES DA IA & CONFIANÇA DA DIRETORIA / ULTIMATO
   ===================================================================== */
function simulateAiTransfers(save) {
  if (!save || !save.season || !getTransferWindowStatus(save.season.date).open) return null;
  if (!Array.isArray(save.leagueTransfers)) save.leagueTransfers = [];

  const aiClubs = CLUBS.filter(c => c.id !== save.myClubId && save.squads[c.id] && save.squads[c.id].length > 0);
  if (aiClubs.length < 4) return null;

  const myDivIds = (save.divMap && save.divMap[save.myDiv]) || [];
  let record = null;

  // ~30% chance de contratação de Agente Livre; ~70% transferência entre clubes da IA
  if (Math.random() < 0.30 && Array.isArray(save.freeAgents) && save.freeAgents.length > 0) {
    const candidates = aiClubs.filter(c => save.squads[c.id].length < 23);
    if (!candidates.length) return null;
    const buyer = candidates[Math.floor(Math.random() * candidates.length)];
    const idx = Math.floor(Math.random() * save.freeAgents.length);
    const [p] = save.freeAgents.splice(idx, 1);
    if (!p) return null;
    p.forSale = false;
    p.num = 22 + Math.floor(Math.random() * 68);
    save.squads[buyer.id].push(p);
    record = { date: save.season.date, name: p.short, pos: p.pos, ovr: p.ovr, fromId: 'FA', toId: buyer.id, fee: 0 };
  } else {
    const buyers = aiClubs.filter(c => save.squads[c.id].length < 23);
    const sellers = aiClubs.filter(c => save.squads[c.id].length >= 18);
    if (!buyers.length || !sellers.length) return null;
    const buyer = buyers[Math.floor(Math.random() * buyers.length)];
    const seller = sellers.filter(c => c.id !== buyer.id)[Math.floor(Math.random() * Math.max(1, sellers.length - 1))];
    if (!seller || seller.id === buyer.id) return null;

    const sSq = save.squads[seller.id];
    const maxBudget = Math.max(300000, Math.round((buyer.budget || 1200000) * 0.75));
    // Prioriza atletas listados à venda ou reservas/bons nomes que caibam no orçamento aproximado
    const pool = sSq.map((p, i) => ({ p, i }))
      .filter(({ p }) => p && p.value > 0 && p.value <= maxBudget);
    if (!pool.length) return null;
    const pick = pool.find(x => x.p.forSale) || pool[Math.floor(Math.random() * pool.length)];
    const [p] = sSq.splice(pick.i, 1);
    p.forSale = false;
    p.num = 22 + Math.floor(Math.random() * 68);
    save.squads[buyer.id].push(p);
    const fee = Math.round(pick.p.value * (0.92 + Math.random() * 0.22));
    record = { date: save.season.date, name: p.short, pos: p.pos, ovr: p.ovr, fromId: seller.id, toId: buyer.id, fee };
  }

  if (record) {
    save.leagueTransfers.unshift(record);
    if (save.leagueTransfers.length > 18) save.leagueTransfers.length = 18;
    const inMyDiv = myDivIds.includes(record.toId) || myDivIds.includes(record.fromId);
    if (inMyDiv && (record.ovr >= 76 || record.fee >= 6000000)) {
      const fromLbl = record.fromId === 'FA' ? 'Livre' : getClub(record.fromId).name;
      const toLbl = getClub(record.toId).name;
      const feeLbl = record.fee > 0 ? fmtMoney(record.fee) : 'Grátis';
      pushNews(save, `🔁 Mercado: ${record.name} (${record.ovr}) • ${fromLbl} → ${toLbl} (${feeLbl}).`);
    }
  }
  return record;
}

function updateBoardConfidenceAfterMatch(save, ctx, win, draw, isHome, importance = null) {
  if (!save || !save.season) return;
  if (!save.board || typeof save.board !== 'object') {
    save.board = { confidence: 68, ultimatum: null, fired: false };
  }
  const b = save.board;
  if (b.fired) return;

  const club = getClub(save.myClubId) || { goal: 'Permanência' };
  const lg = save.season.leagues && save.season.leagues[save.myDiv];
  const tbl = lg && lg.table ? sortTable(lg.table) : [];
  const myRow = tbl.find(x => x.id === save.myClubId);
  const myPos = tbl.findIndex(x => x.id === save.myClubId) + 1;
  const leagueGames = myRow ? myRow.j : 0;

  // 1. Ajuste por resultado da partida (ampliado em Clássicos/Jogos Decisivos)
  let delta = 0;
  if (win) {
    delta += 4;
    if (!isHome) delta += 2;
    if (ctx && ctx.type === 'COPA') delta += 3;
  } else if (draw) {
    delta += isHome ? -1 : 1;
  } else {
    delta -= 5;
    if (save.career && save.career.streak === 0 && (save.career.losses || 0) >= 2) {
      delta -= 2;
    }
    if (ctx && ctx.type === 'COPA') delta -= 4;
  }
  if (importance && importance.boardMult && importance.boardMult > 1) {
    delta = Math.round(delta * importance.boardMult);
  }

  // 2. Ajuste por posição relativa à meta da diretoria (apenas após 6 rodadas)
  if (leagueGames >= 6 && myPos > 0) {
    const goal = club.goal || 'Permanência';
    if (goal === 'Título') {
      if (myPos <= 2) delta += 3;
      else if (myPos > 8) delta -= 3;
    } else if (goal === 'G-4' || goal === 'Acesso') {
      if (myPos <= 4) delta += 2;
      else if (myPos > 10) delta -= 3;
    } else {
      if (myPos <= 12) delta += 1;
      else if (myPos >= 17) delta -= 3;
    }
  }

  b.confidence = Math.max(0, Math.min(100, Math.round((Number(b.confidence) || 68) + delta)));

  // 3. Avaliação do Ultimato ativo (se houver)
  if (b.ultimatum) {
    const pts = win ? 3 : draw ? 1 : 0;
    b.ultimatum.earnedPts = (Number(b.ultimatum.earnedPts) || 0) + pts;
    b.ultimatum.gamesLeft = Math.max(0, (Number(b.ultimatum.gamesLeft) || 1) - 1);

    if (b.ultimatum.earnedPts >= b.ultimatum.targetPts) {
      b.confidence = Math.max(48, b.confidence);
      b.ultimatum = null;
      pushNews(save, `✅ Ultimato superado! A diretoria renovou a confiança no seu trabalho.`);
    } else if (b.ultimatum.gamesLeft <= 0) {
      b.fired = true;
      pushNews(save, `🚨 Você foi demitido do ${club.name} após não cumprir o ultimato.`);
    }
    return;
  }

  // 4. Disparo de demissão ou Ultimato após início justo (>= 6 rodadas)
  if (b.confidence <= 0) {
    b.fired = true;
    pushNews(save, `🚨 A diretoria perdeu totalmente a confiança e encerrou seu ciclo no ${club.name}.`);
  } else if (leagueGames >= 6 && b.confidence <= 25) {
    b.ultimatum = {
      targetPts: 4,
      gamesLeft: 3,
      earnedPts: 0,
      reason: 'Desempenho abaixo da meta da diretoria'
    };
    pushNews(save, `🚨 ULTIMATO: Conquiste pelo menos 4 pontos nos próximos 3 jogos ou será demitido.`);
  }
}

function getFiredRecoveryClubs(save) {
  const curId = save.myClubId;
  const curDiv = save.myDiv || 'C';
  const nextDiv = curDiv === 'A' ? 'B' : 'C';
  const sameDivLow = (save.divMap[curDiv] || [])
    .filter(id => id !== curId)
    .map(id => getClub(id))
    .sort((a, b) => a.baseOvr - b.baseOvr)
    .slice(0, 3);
  const lowerDiv = (save.divMap[nextDiv] || [])
    .filter(id => id !== curId)
    .map(id => getClub(id))
    .sort((a, b) => b.baseOvr - a.baseOvr)
    .slice(0, 3);

  const pool = [...sameDivLow.slice(0, 1), ...lowerDiv.slice(0, 2)];
  const unique = [];
  const seen = new Set();
  pool.forEach(c => {
    if (c && !seen.has(c.id)) { seen.add(c.id); unique.push(c); }
  });
  return unique.length ? unique : CLUBS.filter(c => c.id !== curId && c.initDiv === 'C').slice(0, 3);
}

function openFiredModal() {
  const s = App.save;
  if (!s) return;
  const oldClub = getClub(s.myClubId);
  const lg = s.season.leagues && s.season.leagues[s.myDiv];
  const tbl = lg && lg.table ? sortTable(lg.table) : [];
  const pos = Math.max(1, tbl.findIndex(x => x.id === s.myClubId) + 1);

  if (!s._firedLogged) {
    s.career.history.unshift({ year: s.season.year, club: oldClub.name, div: s.myDiv, pos: `${pos}º (Demitido)` });
    s.career.rep = Math.max(25, (Number(s.career.rep) || 50) - 8);
    s._firedLogged = true;
    CloudSync.save(s);
  }

  const offers = getFiredRecoveryClubs(s);
  const mgr = s.manager || { name: 'Técnico', level: 1 };
  openModal(`
    <div style="text-align:center;margin-bottom:10px;">
      <span class="kicker" style="color:#fca5a5;">🚨 Fim de Ciclo</span>
      <h3 style="font-size:1.3rem;margin:6px 0;">Você foi demitido do ${oldClub.name}</h3>
      <p style="font-size:0.84rem;color:var(--muted);">
        A diretoria optou por uma troca no comando. Seu perfil (<strong>${mgr.name}</strong> • Nível ${mgr.level}), habilidades, XP, histórico e <strong>${s.career.trophies.length}</strong> troféu(s) continuam intactos!
      </p>
    </div>
    <div style="margin-top:12px;">
      <span class="kicker">Escolha um novo clube para seguir carreira</span>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
        ${offers.map(o => {
          const oDiv = s.divMap.A.includes(o.id) ? 'A' : s.divMap.B.includes(o.id) ? 'B' : 'C';
          return `<button type="button" class="btn btn-primary" style="justify-content:space-between;" data-action="accept-fired-job" data-cid="${o.id}">
            <span>${o.name}</span>
            <span style="font-size:0.74rem;opacity:0.9;">Série ${oDiv} • OVR ${o.baseOvr}</span>
          </button>`;
        }).join('')}
      </div>
    </div>
  `);
}

function acceptNewJobAfterFiring(newClubId) {
  const s = App.save;
  if (!s) return;
  const club = getClub(newClubId);
  if (!club) return;

  s.myClubId = newClubId;
  s.myDiv = s.divMap.A.includes(newClubId) ? 'A' : s.divMap.B.includes(newClubId) ? 'B' : 'C';
  s.cash = club.budget;
  s.fansSupport = 65;
  s.board = { confidence: 62, ultimatum: null, fired: false };
  s._firedLogged = false;
  s.finance = {
    sponsor: null,
    sponsorOffers: generateSponsorOffers(s.myDiv, s.career.rep),
    lastProcessedMonth: s.season.date.slice(0, 7),
    totalMonthlyClosings: (s.finance && s.finance.totalMonthlyClosings) || 0
  };
  s.trainingBonus = { type: s.trainingFocus || 'equilibrado', val: 0 };
  s.roles = pickDefaultRoles(s.squads[newClubId] || []);
  s.ledger = [{ txt: `Orçamento inicial no ${club.name}`, val: club.budget, date: s.season.date }];
  pushNews(s, `👔 Novo desafio! Você assumiu o comando do ${club.name} (Série ${s.myDiv}).`);

  App.activeTab = 'central';
  App.compView = s.myDiv;
  App.selectedSquadIdx = null;
  closeModal();
  CloudSync.save(s);
  showToast(`Bem-vindo ao ${club.name}!`);
  seasonHooks.onRenderHub();
}

/* =====================================================================
   RELATÓRIO DO ADVERSÁRIO (PRÉ-JOGO) & FUNÇÕES DO ELENCO (CAPITÃO/BATEDORES)
   ===================================================================== */
const AI_FORMATIONS = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '4-1-4-1'];

function getClubTacticalProfile(club) {
  const c = club || { id: 'fla', baseOvr: 72 };
  const hash = Array.from(String(c.id || 'x')).reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const formation = AI_FORMATIONS[hash % AI_FORMATIONS.length];
  let posture = 'equilibrado';
  if (c.baseOvr >= 79) posture = hash % 3 === 0 ? 'equilibrado' : 'pressao';
  else if (c.baseOvr <= 68) posture = hash % 3 === 0 ? 'equilibrado' : 'retranca';
  else posture = ['retranca', 'equilibrado', 'pressao'][hash % 3];
  const style = ['toque', 'contra', 'aerea'][(hash + (c.baseOvr || 70)) % 3];
  return { formation, posture, style };
}

function getOpponentReport(save, oppId) {
  const club = getClub(oppId);
  const prof = getClubTacticalProfile(club);
  const sq = (save && save.squads && save.squads[oppId]) || [];
  const starP = [...sq].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0] || null;
  const star = starP ? { name: starP.short || starP.name, pos: starP.pos, ovr: starP.ovr } : { name: '—', pos: '—', ovr: club.baseOvr };

  // Posição e últimos 5 resultados na liga do adversário
  const div = save && save.divMap
    ? (save.divMap.A.includes(oppId) ? 'A' : save.divMap.B.includes(oppId) ? 'B' : 'C')
    : club.initDiv || 'C';
  const lg = save && save.season && save.season.leagues && save.season.leagues[div];
  let pos = null, pts = 0, games = 0;
  const form = [];
  if (lg && lg.table) {
    const tbl = sortTable(lg.table);
    const idx = tbl.findIndex(x => x.id === oppId);
    if (idx >= 0) {
      pos = idx + 1;
      pts = tbl[idx].pts;
      games = tbl[idx].j;
    }
    if (Array.isArray(lg.rounds)) {
      const played = [];
      for (let r = 0; r < lg.rounds.length; r++) {
        const m = lg.rounds[r].find(x => (x.h === oppId || x.a === oppId) && x.hg !== null && x.ag !== null);
        if (m) played.push(m);
      }
      played.slice(-5).forEach(m => {
        const isH = m.h === oppId;
        const mg = isH ? m.hg : m.ag;
        const og = isH ? m.ag : m.hg;
        form.push(mg > og ? 'W' : mg < og ? 'L' : 'D');
      });
    }
  }

  let tip = 'Jogo equilibrado — mantenha boa compactação e aproveite o mando de campo.';
  if (prof.posture === 'pressao') {
    tip = 'Time de pressão alta — contra-ataque em passe direto pode explorar os espaços nas costas.';
  } else if (prof.posture === 'retranca') {
    tip = 'Defesa fechada — posse de bola, toque curto e paciência ajudam a furar o bloqueio.';
  } else if (prof.style === 'aerea') {
    tip = 'Forte no jogo aéreo — evite faltas perto da área e dispute a segunda bola.';
  } else if (prof.style === 'contra') {
    tip = 'Aposta em contra-ataques rápidos — evite linha defensiva muito alta.';
  }

  return {
    clubId: oppId,
    clubName: club.name,
    abbr: club.name,
    div,
    formation: prof.formation,
    posture: prof.posture,
    postureLbl: (POSTURES[prof.posture] && POSTURES[prof.posture].lbl) || 'Equilibrado',
    style: prof.style,
    styleLbl: (STYLES[prof.style] && STYLES[prof.style].lbl) || 'Toque Curto',
    star,
    pos,
    pts,
    games,
    form,
    tip,
    h2h: (save && save.career && save.career.h2h && save.career.h2h[oppId]) || null
  };
}

function pickDefaultRoles(squad) {
  const list = Array.isArray(squad) ? squad.filter(Boolean) : [];
  if (!list.length) return { captainId: null, penaltyId: null, freeKickId: null };
  const outfield = list.filter(p => p.pos !== 'GOL');
  const pool = outfield.length ? outfield : list;

  const cap = [...list].sort((a, b) => {
    const sa = (a.trait === 'lider' ? 20 : 0) + (a.age || 24) * 0.6 + (a.ovr || 60) * 0.8;
    const sb = (b.trait === 'lider' ? 20 : 0) + (b.age || 24) * 0.6 + (b.ovr || 60) * 0.8;
    return sb - sa;
  })[0];
  const pen = [...pool].sort((a, b) => (b.atq || 0) - (a.atq || 0) || (b.ovr || 0) - (a.ovr || 0))[0];
  const fk = [...pool].sort((a, b) => ((b.mei || 0) * 0.55 + (b.atq || 0) * 0.45) - ((a.mei || 0) * 0.55 + (a.atq || 0) * 0.45))[0];

  return {
    captainId: cap ? cap.id : null,
    penaltyId: pen ? pen.id : null,
    freeKickId: fk ? fk.id : null
  };
}

function ensureValidRoles(save) {
  if (!save || !save.squads) return;
  const sq = save.squads[save.myClubId] || [];
  const ids = new Set(sq.map(p => p && p.id));
  const defs = pickDefaultRoles(sq);
  const cur = (save.roles && typeof save.roles === 'object') ? save.roles : {};
  save.roles = {
    captainId: ids.has(cur.captainId) ? cur.captainId : defs.captainId,
    penaltyId: ids.has(cur.penaltyId) ? cur.penaltyId : defs.penaltyId,
    freeKickId: ids.has(cur.freeKickId) ? cur.freeKickId : defs.freeKickId
  };
}

function resolveOnPitchRole(onPitch11, roleId, kind = 'penalty') {
  const active = (Array.isArray(onPitch11) ? onPitch11 : []).filter(p => p && !p.red);
  if (!active.length) return null;
  if (roleId) {
    const chosen = active.find(p => p.id === roleId);
    if (chosen) return chosen;
  }
  const outfield = active.filter(p => p.pos !== 'GOL');
  const pool = outfield.length ? outfield : active;
  if (kind === 'captain') {
    return [...active].sort((a, b) => ((b.trait === 'lider' ? 20 : 0) + (b.age || 24) * 0.6 + (b.ovr || 60) * 0.8) - ((a.trait === 'lider' ? 20 : 0) + (a.age || 24) * 0.6 + (a.ovr || 60) * 0.8))[0];
  }
  if (kind === 'freeKick') {
    return [...pool].sort((a, b) => ((b.mei || 0) * 0.55 + (b.atq || 0) * 0.45) - ((a.mei || 0) * 0.55 + (a.atq || 0) * 0.45))[0];
  }
  return [...pool].sort((a, b) => (b.atq || 0) - (a.atq || 0) || (b.ovr || 0) - (a.ovr || 0))[0];
}

/* =====================================================================
   CLÁSSICOS REGIONAIS / JOGOS DECISIVOS & SISTEMA DE EMPRÉSTIMOS
   ===================================================================== */
function getMatchImportance(save, fixture) {
  const neutral = { isClassic: false, isDecisive: false, level: 'normal', badge: '', ticketMult: 1, xpBonus: 0, boardMult: 1 };
  if (!save || !fixture) return neutral;
  const m = fixture.match || fixture;
  if (!m || !m.h || !m.a) return neutral;

  const isClassic = isRivalry(m.h, m.a);
  let isDecisive = false;
  const sea = save.season;
  if (fixture.type === 'COPA' && sea && sea.copa && sea.copa.round >= 3) {
    isDecisive = true;
  } else if (fixture.type === 'QUAD' || fixture.type === 'FINALC') {
    isDecisive = true;
  } else if ((fixture.type === 'LEAGUE' || fixture.comp === `Série ${save.myDiv}`) && sea && sea.leagues && sea.leagues[save.myDiv]) {
    const lg = sea.leagues[save.myDiv];
    const remaining = (lg.rounds ? lg.rounds.length : 38) - (lg.roundIdx || 0);
    if (remaining <= 4) {
      const tbl = sortTable(lg.table);
      const pos = tbl.findIndex(x => x.id === save.myClubId) + 1;
      if (pos > 0 && (pos <= 6 || pos >= 15)) isDecisive = true;
    }
  }

  if (isClassic && isDecisive) {
    return { isClassic: true, isDecisive: true, level: 'decisive', badge: '🔥 Clássico Decisivo', ticketMult: 1.25, xpBonus: 25, boardMult: 1.6 };
  }
  if (isDecisive) {
    return { isClassic: false, isDecisive: true, level: 'decisive', badge: '🏆 Jogo Decisivo', ticketMult: 1.22, xpBonus: 20, boardMult: 1.5 };
  }
  if (isClassic) {
    return { isClassic: true, isDecisive: false, level: 'classic', badge: '🔥 Clássico Regional', ticketMult: 1.18, xpBonus: 15, boardMult: 1.4 };
  }
  return neutral;
}

function loanOutPlayer(save, idx) {
  if (!save || !save.season) return { ok: false, msg: 'Save inválido.' };
  const win = getTransferWindowStatus(save.season.date);
  if (!win.open) return { ok: false, msg: win.label };
  const sq = save.squads[save.myClubId];
  if (!Array.isArray(sq) || sq.length <= 15) return { ok: false, msg: 'Elenco mínimo de 15 atletas atingido.' };
  const p = sq[idx];
  if (!p) return { ok: false, msg: 'Jogador não encontrado.' };
  if (p.loan) return { ok: false, msg: 'Este jogador já está em contrato de empréstimo.' };

  const candidates = CLUBS.filter(c => c.id !== save.myClubId && save.squads[c.id] && save.squads[c.id].length < 23);
  const dest = candidates[Math.floor(Math.random() * candidates.length)] || CLUBS.find(c => c.id !== save.myClubId);
  sq.splice(idx, 1);
  p.forSale = false;
  p.loan = { dir: 'out', fromId: save.myClubId, toId: dest.id, returnYear: save.season.year + 1 };
  if (!Array.isArray(save.loansOut)) save.loansOut = [];
  save.loansOut.push(p);
  ensureValidRoles(save);
  pushNews(save, `🤝 ${p.short} emprestado ao ${dest.name} por 1 temporada.`);
  return { ok: true, player: p, destClub: dest };
}

function loanInPlayer(save, pid, cid, fee) {
  if (!save || !save.season) return { ok: false, msg: 'Save inválido.' };
  const win = getTransferWindowStatus(save.season.date);
  if (!win.open) return { ok: false, msg: win.label };
  if (cid === 'FA' || !save.squads[cid]) return { ok: false, msg: 'Apenas jogadores de clubes podem vir por empréstimo.' };
  const src = save.squads[cid];
  const idx = src.findIndex(x => x.id === pid);
  if (idx < 0) return { ok: false, msg: 'Jogador indisponível.' };
  const safeFee = Math.max(0, Number(fee) || 0);
  if (save.cash < safeFee) return { ok: false, msg: 'Caixa insuficiente para a taxa de empréstimo.' };

  const [p] = src.splice(idx, 1);
  p.forSale = false;
  p.num = 22 + Math.floor(Math.random() * 68);
  p.loan = {
    dir: 'in',
    fromId: cid,
    toId: save.myClubId,
    buyOption: Math.round((p.value || 500000) * 0.92),
    returnYear: save.season.year + 1
  };
  save.squads[save.myClubId].push(p);
  if (safeFee > 0) addLedger(`Taxa empréstimo: ${p.short}`, -safeFee);
  if (!Array.isArray(save.leagueTransfers)) save.leagueTransfers = [];
  save.leagueTransfers.unshift({ date: save.season.date, name: p.short, pos: p.pos, ovr: p.ovr, fromId: cid, toId: save.myClubId, fee: safeFee });
  if (save.leagueTransfers.length > 18) save.leagueTransfers.length = 18;
  pushNews(save, `🤝 ${p.short} chegou por empréstimo (${getClub(cid).name}).`);
  return { ok: true, player: p };
}

function buyLoanedPlayer(save, idx) {
  if (!save || !save.season) return { ok: false, msg: 'Save inválido.' };
  const sq = save.squads[save.myClubId];
  const p = sq && sq[idx];
  if (!p || !p.loan || p.loan.dir !== 'in') return { ok: false, msg: 'Jogador não está emprestado ao clube.' };
  const cost = Math.max(0, Number(p.loan.buyOption) || Math.round((p.value || 500000) * 0.92));
  if (save.cash < cost) return { ok: false, msg: 'Caixa insuficiente para compra definitiva.' };
  addLedger(`Compra definitiva: ${p.short}`, -cost);
  delete p.loan;
  pushNews(save, `✅ ${p.short} comprado em definitivo por ${fmtMoney(cost)}!`);
  return { ok: true, player: p, cost };
}

/* =====================================================================
   RECORDES DA CARREIRA (PRESERVADOS ENTRE CLUBES E DEMISSÕES)
   ===================================================================== */
function createDefaultRecords(career = null) {
  const bw = career && career.biggestWin && career.biggestWin.diff > 0
    ? { diff: Number(career.biggestWin.diff) || 0, gf: Number(career.biggestWin.gf) || 0, txt: career.biggestWin.txt || '—' }
    : { diff: 0, gf: 0, txt: '—' };
  return {
    biggestWin: bw,
    bestStreak: (career && Number(career.bestStreak)) || 0,
    topScorer: { name: '—', goals: 0, club: '' },
    topScorersMap: {},
    biggestCrowd: { fans: 0, rev: 0, txt: '—' }
  };
}

function ensureCareerRecords(save) {
  if (!save || !save.career) return;
  const c = save.career;
  if (!c.records || typeof c.records !== 'object') {
    c.records = createDefaultRecords(c);
    return;
  }
  const r = c.records;
  if (!r.biggestWin || typeof r.biggestWin !== 'object') {
    r.biggestWin = (c.biggestWin && c.biggestWin.diff > 0) ? { ...c.biggestWin, gf: 0 } : { diff: 0, gf: 0, txt: '—' };
  }
  r.bestStreak = Math.max(Number(r.bestStreak) || 0, Number(c.bestStreak) || 0);
  if (!r.topScorer || typeof r.topScorer !== 'object') r.topScorer = { name: '—', goals: 0, club: '' };
  if (!r.topScorersMap || typeof r.topScorersMap !== 'object') r.topScorersMap = {};
  if (!r.biggestCrowd || typeof r.biggestCrowd !== 'object') r.biggestCrowd = { fans: 0, rev: 0, txt: '—' };
}

function updateCareerRecordsAfterMatch(save, info) {
  if (!save || !save.career || !info) return;
  ensureCareerRecords(save);
  const c = save.career;
  const rec = c.records;
  const { myClub, oppClub, myG = 0, oppG = 0, win, isHome, fans = 0, rev = 0, matchScorers = [], year } = info;
  const yr = year || (save.season && save.season.year) || 2026;
  const myAbbr = (myClub && myClub.name) || '—';
  const oppAbbr = (oppClub && oppClub.name) || '—';

  // 1. Maior Goleada
  if (win) {
    const diff = myG - oppG;
    if (diff > (rec.biggestWin.diff || 0) || (diff === (rec.biggestWin.diff || 0) && myG > (rec.biggestWin.gf || 0))) {
      const txt = `${myG}×${oppG} vs. ${oppAbbr} (${myAbbr} · ${yr})`;
      rec.biggestWin = { diff, gf: myG, txt };
      c.biggestWin = { diff, txt };
    }
  }

  // 2. Maior Sequência de Vitórias
  rec.bestStreak = Math.max(Number(rec.bestStreak) || 0, Number(c.bestStreak) || 0);

  // 3. Maior Artilheiro sob seu Comando (mapa compacto, podado no top 25)
  if (Array.isArray(matchScorers) && matchScorers.length > 0) {
    matchScorers.forEach(sc => {
      if (!sc || !sc.id || !sc.goals) return;
      const prev = rec.topScorersMap[sc.id];
      const total = (prev ? (Number(prev.g) || 0) : 0) + Number(sc.goals);
      rec.topScorersMap[sc.id] = { n: sc.name || 'Atleta', g: total, c: myAbbr };
    });
    const entries = Object.entries(rec.topScorersMap).sort((a, b) => (b[1].g || 0) - (a[1].g || 0));
    if (entries.length > 25) {
      rec.topScorersMap = Object.fromEntries(entries.slice(0, 25));
    }
    const top = entries[0];
    if (top && top[1].g > (rec.topScorer.goals || 0)) {
      rec.topScorer = { name: top[1].n, goals: top[1].g, club: top[1].c };
    }
  }

  // 4. Maior Público / Bilheteria em Casa
  if (isHome && fans > 0) {
    if (fans > (rec.biggestCrowd.fans || 0) || rev > (rec.biggestCrowd.rev || 0)) {
      const bestFans = Math.max(fans, rec.biggestCrowd.fans || 0);
      const bestRev = Math.max(rev, rec.biggestCrowd.rev || 0);
      rec.biggestCrowd = {
        fans: bestFans,
        rev: bestRev,
        txt: `${fans.toLocaleString('pt-BR')} torc. • ${fmtMoney(rev)} vs. ${oppAbbr} (${yr})`
      };
    }
  }
}

function migrateSave(save) {
  if (!save || !save.season) return save;
  const sea = save.season;
  const year = Number(sea.year) || 2026;

  if (!Array.isArray(sea.stepDates) || sea.stepDates.length < TOTAL_STEPS) {
    sea.stepDates = buildSeasonDates(year);
  }
  if (!Array.isArray(sea.copaSteps) || sea.copaSteps.length !== 5) {
    sea.copaSteps = [...COPA_STEPS];
  }
  if (!sea.date || !/^\d{4}-\d{2}-\d{2}$/.test(sea.date)) {
    const step = Number(sea.step) || 0;
    if (step > 0) {
      const prevIdx = Math.min(step - 1, sea.stepDates.length - 1);
      sea.date = addDays(sea.stepDates[prevIdx], 1);
    } else {
      sea.date = makeISO(year, 1, 12);
    }
  }
  if (!Array.isArray(sea.myLog)) {
    sea.myLog = [];
  }
  if (!save.trainingFocus) {
    save.trainingFocus = 'equilibrado';
  }
  if (!save.trainingBonus || typeof save.trainingBonus !== 'object') {
    save.trainingBonus = { type: save.trainingFocus, val: 0 };
  }
  if (save.lastEventDate === undefined) {
    save.lastEventDate = null;
  }
  if (!Array.isArray(save.recentNews)) {
    save.recentNews = [];
  }
  save.tactics = { ...DEFAULT_TACTICS, ...(save.tactics || {}) };
  if (!save.trainingIntensity || !TRAINING_INTENSITIES[save.trainingIntensity]) {
    save.trainingIntensity = 'normal';
  }
  if (!save.finance || typeof save.finance !== 'object') {
    const offers = generateSponsorOffers(save.myDiv || 'C', (save.career && save.career.rep) || 50);
    save.finance = {
      sponsor: offers[1],
      sponsorOffers: offers,
      lastProcessedMonth: (sea.date || makeISO(year, 1, 12)).slice(0, 7),
      totalMonthlyClosings: 0
    };
  } else {
    if (!Array.isArray(save.finance.sponsorOffers) || !save.finance.sponsorOffers.length) {
      save.finance.sponsorOffers = generateSponsorOffers(save.myDiv || 'C', (save.career && save.career.rep) || 50);
    }
    if (!save.finance.lastProcessedMonth) {
      save.finance.lastProcessedMonth = (sea.date || makeISO(year, 1, 12)).slice(0, 7);
    }
  }
  if (!save.manager || typeof save.manager !== 'object') {
    save.manager = createDefaultManager('Técnico', 'estrategista', 'av1');
  } else {
    const base = createDefaultManager(save.manager.name, save.manager.origin, save.manager.avatar);
    save.manager.name = base.name;
    save.manager.origin = base.origin;
    save.manager.avatar = save.manager.avatar || 'av1';
    save.manager.level = Math.max(1, Number(save.manager.level) || 1);
    save.manager.xp = Math.max(0, Number(save.manager.xp) || 0);
    save.manager.points = Math.max(0, Number(save.manager.points) ?? 0);
    const sk = save.manager.skills || {};
    save.manager.skills = {
      tatica: Math.max(1, Math.min(5, Number(sk.tatica) || 1)),
      negociacao: Math.max(1, Math.min(5, Number(sk.negociacao) || 1)),
      gestao: Math.max(1, Math.min(5, Number(sk.gestao) || 1)),
      olheiro: Math.max(1, Math.min(5, Number(sk.olheiro) || 1))
    };
  }
  if (!save.calendarMigrated) {
    // Converte lesões antigas (contadas em rodadas 1..3) para dias corridos.
    // Suspensões (p.susp) permanecem estritamente por PARTIDAS!
    if (save.squads && typeof save.squads === 'object') {
      Object.values(save.squads).forEach(sq => {
        if (!Array.isArray(sq)) return;
        sq.forEach(p => {
          if (p && p.injury > 0 && p.injury <= 3) {
            p.injury = p.injury * 4;
          }
        });
      });
    }
    save.calendarMigrated = true;
  }
  if (!save.board || typeof save.board !== 'object') {
    save.board = { confidence: 68, ultimatum: null, fired: false };
  } else {
    save.board.confidence = Math.max(0, Math.min(100, Number(save.board.confidence) ?? 68));
    if (save.board.ultimatum === undefined) save.board.ultimatum = null;
    save.board.fired = Boolean(save.board.fired);
  }
  if (!Array.isArray(save.leagueTransfers)) {
    save.leagueTransfers = [];
  }
  if (!Array.isArray(save.loansOut)) {
    save.loansOut = [];
  }
  if (save.squads && typeof save.squads === 'object') {
    Object.values(save.squads).forEach(sq => {
      if (!Array.isArray(sq)) return;
      sq.forEach(p => {
        if (!p) return;
        if (p.ovrDelta === undefined) p.ovrDelta = 0;
        if (p.games === undefined) p.games = 0;
        if (p.yellows === undefined) p.yellows = 0;
        if (p.name && (!p.short || /\s[A-Z]\.$/.test(p.short))) p.short = p.name;
      });
    });
  }
  if (Array.isArray(save.loansOut)) {
    save.loansOut.forEach(p => {
      if (!p) return;
      if (p.ovrDelta === undefined) p.ovrDelta = 0;
      if (p.games === undefined) p.games = 0;
      if (p.yellows === undefined) p.yellows = 0;
      if (p.name && (!p.short || /\s[A-Z]\.$/.test(p.short))) p.short = p.name;
    });
  }
  if (save.guideDismissed === undefined) {
    save.guideDismissed = false;
  } else {
    save.guideDismissed = Boolean(save.guideDismissed);
  }
  if (save.season && save.season.copa) {
    const copa = save.season.copa;
    if (!Array.isArray(copa.bracket) || copa.bracket.length !== 5) {
      copa.bracket = [16, 8, 4, 2, 1].map(len =>
        Array.from({ length: len }, () => ({ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null }))
      );
      if (Array.isArray(copa.matches) && copa.round >= 0 && copa.round < 5) {
        copa.bracket[copa.round] = copa.matches.map(m => ({ ...m }));
      }
    }
  }
  ensureCareerRecords(save);
  ensureScoutingState(save);
  ensureValidRoles(save);
  seedAiForSale(save);
  return save;
}

function seedAiForSale(save) {
  if (!save || !save.squads) return;
  const hasAny = Object.entries(save.squads).some(([cid, sq]) => cid !== save.myClubId && Array.isArray(sq) && sq.some(p => p && p.forSale));
  if (hasAny) return;
  const others = Object.keys(save.squads).filter(cid => cid !== save.myClubId);
  let marked = 0;
  for (let i = 0; i < others.length && marked < 18; i++) {
    const sq = save.squads[others[i]];
    if (!Array.isArray(sq) || sq.length < 15) continue;
    const p = sq[11 + (i % 4)] || sq[sq.length - 1];
    if (p) { p.forSale = true; marked++; }
  }
}

/* =====================================================================
   7. ESTADO GLOBAL DA CARREIRA
   ===================================================================== */
const App = {
  save: null,
  divFilter: 'A',
  selectedClubId: null,
  _newMgrOrigin: 'estrategista',
  activeTab: 'central',
  tacticsSubTab: 'tatica',
  squadSector: 'ALL',
  squadSort: 'pos',
  mktMode: 'all',
  mktSort: 'ovr',
  compView: 'A',
  selectedSquadIdx: null,
  calViewYear: null,
  calViewMonth: null,
  calSelectedDate: null,
  _advancing: false
};

function createNewCareer(clubId, managerOpts = null) {
  const divMap = {
    A: CLUBS.filter(c => c.initDiv === 'A').map(c => c.id),
    B: CLUBS.filter(c => c.initDiv === 'B').map(c => c.id),
    C: CLUBS.filter(c => c.initDiv === 'C').map(c => c.id),
    D: CLUBS.filter(c => c.initDiv === 'D').map(c => c.id)
  };
  const squads = {};
  CLUBS.forEach(c => { squads[c.id] = generateSquad(c); });
  const club = getClub(clubId);
  const youth = Array.from({ length: 4 }, (_, i) => makePlayer(`y_${Date.now()}_${i}`, ['GOL', 'ZAG', 'MEI', 'ATA'][i], club.baseOvr - 12, true));
  const freeAgents = Array.from({ length: 14 }, (_, i) => {
    const p = makePlayer(`fa_${i}`, ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'PON', 'ATA'][i % 7], 64 + Math.floor(Math.random() * 14));
    p.value = 0;
    return p;
  });

  const season = createSeasonData(divMap, squads, 2026);
  const pDate = parseISO(season.date);
  const rep = club.initDiv === 'A' ? 65 : club.initDiv === 'B' ? 50 : 38;
  const sponsorOffers = generateSponsorOffers(club.initDiv, rep);
  const mgrName = (managerOpts && managerOpts.name) || 'Técnico';
  const mgrOrigin = (managerOpts && managerOpts.origin) || 'estrategista';
  const mgrAvatar = (managerOpts && managerOpts.avatar) || 'av1';

  App.save = {
    myClubId: clubId,
    myDiv: club.initDiv,
    divMap,
    squads,
    freeAgents,
    youth,
    scoutCooldown: 0,
    formation: '4-3-3',
    posture: 'equilibrado',
    style: 'toque',
    tactics: { ...DEFAULT_TACTICS },
    trainingFocus: 'equilibrado',
    trainingIntensity: 'normal',
    trainingBonus: { type: 'equilibrado', val: 0 },
    lastEventDate: null,
    recentNews: [
      { date: season.date, txt: `💼 3 propostas de Patrocínio Máster aguardam sua escolha em Finanças.` },
      { date: season.date, txt: `🏁 Temporada ${season.year} iniciada no ${club.name}.` }
    ],
    calendarMigrated: true,
    cash: club.budget,
    fansSupport: 72,
    infra: { stadium: 1, ct: 1, youth: 1 },
    finance: {
      sponsor: null,
      sponsorOffers,
      lastProcessedMonth: season.date.slice(0, 7),
      totalMonthlyClosings: 0
    },
    manager: createDefaultManager(mgrName, mgrOrigin, mgrAvatar),
    board: { confidence: 68, ultimatum: null, fired: false },
    leagueTransfers: [],
    loansOut: [],
    guideDismissed: false,
    roles: pickDefaultRoles(squads[clubId] || []),
    ledger: [{ txt: 'Orçamento inicial da diretoria', val: club.budget, date: season.date }],
    season,
    career: {
      rep,
      games: 0, wins: 0, draws: 0, losses: 0, streak: 0, bestStreak: 0,
      biggestWin: { diff: 0, txt: '—' }, biggestSale: { val: 0, txt: '—' },
      records: createDefaultRecords(),
      trophies: [], history: []
    }
  };
  seedAiForSale(App.save);
  App.activeTab = 'central';
  App.tacticsSubTab = 'tatica';
  App.compView = club.initDiv;
  App.selectedSquadIdx = null;
  App.calViewYear = pDate.y;
  App.calViewMonth = pDate.m;
  App.calSelectedDate = season.stepDates[0] || season.date;
  CloudSync.save(App.save);
}

function addLedger(txt, val) {
  const s = App.save;
  s.cash += val;
  if (!Array.isArray(s.ledger)) s.ledger = [];
  s.ledger.unshift({ txt, val, date: (s.season && s.season.date) || null });
  if (s.ledger.length > 25) s.ledger.length = 25;
}

function getStepDate(stepIdx) {
  const sea = App.save && App.save.season;
  if (!sea || !Array.isArray(sea.stepDates)) return null;
  const clamped = Math.max(0, Math.min(stepIdx, sea.stepDates.length - 1));
  return sea.stepDates[clamped];
}

function getMyNextMatch() {
  const s = App.save, sea = s.season;
  if (sea.seasonEnded) return null;
  const stepDate = getStepDate(sea.step);

  // Verifica se o próximo step é rodada da Copa do Brasil
  if (sea.copa.active && sea.copaSteps[sea.copa.round] === sea.step) {
    const m = sea.copa.matches.find(x => (x.h === s.myClubId || x.a === s.myClubId) && x.hg === null);
    if (m) return { type: 'COPA', label: `Copa do Brasil • ${sea.copa.names[sea.copa.round]}`, match: m, date: stepDate };
  }
  // Liga do usuário
  const lg = sea.leagues[s.myDiv];
  if (lg.phase === 'pontos' || lg.phase === 'fase1') {
    if (lg.roundIdx < lg.rounds.length) {
      const m = lg.rounds[lg.roundIdx].find(x => x.h === s.myClubId || x.a === s.myClubId);
      if (m) return { type: 'LEAGUE', div: s.myDiv, label: `Série ${s.myDiv} • Rodada ${lg.roundIdx + 1}/${lg.rounds.length}`, match: m, date: stepDate };
    }
  } else if (lg.phase === 'quad' && lg.quad) {
    for (const gKey of ['g1', 'g2']) {
      const g = lg.quad[gKey];
      if (g.roundIdx < g.rounds.length) {
        const m = g.rounds[g.roundIdx].find(x => x.h === s.myClubId || x.a === s.myClubId);
        if (m) return { type: 'QUAD', gKey, label: `Série C • Quadrangular (${gKey === 'g1' ? 'Grupo A' : 'Grupo B'}) Rod. ${g.roundIdx + 1}/6`, match: m, date: stepDate };
      }
    }
  } else if (lg.phase === 'final' && lg.finalC) {
    const leg = lg.finalC.leg;
    const m = lg.finalC.legs[leg];
    if (m && (m.h === s.myClubId || m.a === s.myClubId)) {
      return { type: 'FINALC', leg, label: `Final da Série C • Jogo ${leg + 1}/2`, match: m, date: stepDate };
    }
  }
  return { type: 'SIM_ONLY', label: 'Rodada sem jogo do seu clube', date: stepDate };
}

function isTodayMatchDay() {
  const s = App.save;
  if (!s || !s.season || s.season.seasonEnded) return false;
  const nxt = getMyNextMatch();
  if (!nxt || !nxt.match || !nxt.date) return false;
  return s.season.date >= nxt.date;
}

function getDaysToNextMatch() {
  const s = App.save;
  if (!s || !s.season || s.season.seasonEnded) return { days: null, matchCtx: null, date: null };
  const nxt = getMyNextMatch();
  if (!nxt || !nxt.date) return { days: null, matchCtx: null, date: null };
  const days = Math.max(0, diffDays(s.season.date, nxt.date));
  return { days, matchCtx: nxt, date: nxt.date };
}

function getMonthEvents(year, month) {
  const s = App.save;
  const map = new Map();
  if (!s || !s.season) return map;
  const sea = s.season;
  const prefix = `${year}-${pad2(month)}-`;

  const putEvent = (iso, ev) => {
    if (!iso || !iso.startsWith(prefix)) return;
    const existing = map.get(iso);
    if (!existing) map.set(iso, ev);
    else if (existing.kind === 'window' && ev.kind !== 'window') {
      ev.windowNote = existing.label;
      map.set(iso, ev);
    } else if (existing.kind !== 'window' && ev.kind === 'window') {
      existing.windowNote = ev.label;
    }
  };

  // Marcos das janelas de transferências
  [
    [1, 15, 'open', 'Abertura da Janela'],
    [3, 31, 'close', 'Fechamento da Janela'],
    [7, 1, 'open', 'Abertura da Janela'],
    [8, 31, 'close', 'Fechamento da Janela']
  ].forEach(([m, d, type, label]) => {
    const iso = makeISO(year, m, d);
    putEvent(iso, { kind: 'window', type, label, date: iso });
  });

  // Jogos já disputados pelo usuário (myLog)
  (sea.myLog || []).forEach(entry => {
    const isHome = entry.h === s.myClubId;
    const oppId = isHome ? entry.a : entry.h;
    const myG = isHome ? entry.hg : entry.ag;
    const oppG = isHome ? entry.ag : entry.hg;
    let res = myG > oppG ? 'W' : myG < oppG ? 'L' : 'D';
    if (res === 'D' && entry.penH !== null && entry.penA !== null) {
      const myPen = isHome ? entry.penH : entry.penA;
      const oppPen = isHome ? entry.penA : entry.penH;
      res = myPen > oppPen ? 'W' : 'L';
    }
    putEvent(entry.date, {
      kind: 'match',
      status: 'played',
      comp: entry.comp,
      isCopa: entry.comp === 'COPA',
      label: entry.label,
      h: entry.h, a: entry.a,
      hg: entry.hg, ag: entry.ag,
      penH: entry.penH, penA: entry.penA,
      isHome, oppId, result: res,
      date: entry.date
    });
  });

  // Jogos futuros agendados (projetados sob demanda a partir de stepDates)
  if (!sea.seasonEnded && Array.isArray(sea.stepDates)) {
    const lg = sea.leagues[s.myDiv];
    let simLeagueIdx = lg.roundIdx;
    let simQuadIdx = lg.quad ? lg.quad.g1.roundIdx : 0;
    let simFinalLeg = lg.finalC ? lg.finalC.leg : 0;

    for (let stp = sea.step; stp < sea.stepDates.length; stp++) {
      const iso = sea.stepDates[stp];
      const copaIdx = sea.copaSteps.indexOf(stp);
      if (copaIdx >= 0 && sea.copa.active && copaIdx === sea.copa.round) {
        const cm = sea.copa.matches.find(x => (x.h === s.myClubId || x.a === s.myClubId) && x.hg === null);
        if (cm) {
          const isHome = cm.h === s.myClubId;
          putEvent(iso, {
            kind: 'match',
            status: 'scheduled',
            comp: 'COPA',
            isCopa: true,
            label: `Copa do Brasil • ${sea.copa.names[sea.copa.round]}`,
            h: cm.h, a: cm.a, isHome, oppId: isHome ? cm.a : cm.h,
            date: iso
          });
        }
        continue;
      }
      if (copaIdx >= 0) continue; // Futura fase da Copa (adversário ainda não sorteado)

      if (lg.phase === 'pontos' || lg.phase === 'fase1') {
        if (simLeagueIdx < lg.rounds.length) {
          const lm = lg.rounds[simLeagueIdx].find(x => x.h === s.myClubId || x.a === s.myClubId);
          if (lm) {
            const isHome = lm.h === s.myClubId;
            putEvent(iso, {
              kind: 'match',
              status: 'scheduled',
              comp: `Série ${s.myDiv}`,
              isCopa: false,
              label: `Série ${s.myDiv} • Rodada ${simLeagueIdx + 1}/${lg.rounds.length}`,
              h: lm.h, a: lm.a, isHome, oppId: isHome ? lm.a : lm.h,
              date: iso
            });
          }
          simLeagueIdx++;
        }
      } else if (lg.phase === 'quad' && lg.quad && simQuadIdx < 6) {
        for (const gk of ['g1', 'g2']) {
          const g = lg.quad[gk];
          if (g.ids.includes(s.myClubId) && simQuadIdx < g.rounds.length) {
            const qm = g.rounds[simQuadIdx].find(x => x.h === s.myClubId || x.a === s.myClubId);
            if (qm) {
              const isHome = qm.h === s.myClubId;
              putEvent(iso, {
                kind: 'match',
                status: 'scheduled',
                comp: 'Série C',
                isCopa: false,
                label: `Série C • Quadrangular Rod. ${simQuadIdx + 1}/6`,
                h: qm.h, a: qm.a, isHome, oppId: isHome ? qm.a : qm.h,
                date: iso
              });
            }
          }
        }
        simQuadIdx++;
      } else if (lg.phase === 'final' && lg.finalC && simFinalLeg < 2) {
        const fm = lg.finalC.legs[simFinalLeg];
        if (fm && (fm.h === s.myClubId || fm.a === s.myClubId)) {
          const isHome = fm.h === s.myClubId;
          putEvent(iso, {
            kind: 'match',
            status: 'scheduled',
            comp: 'Série C',
            isCopa: false,
            label: `Final da Série C • Jogo ${simFinalLeg + 1}/2`,
            h: fm.h, a: fm.a, isHome, oppId: isHome ? fm.a : fm.h,
            date: iso
          });
        }
        simFinalLeg++;
      }
    }
  }

  return map;
}

/* =====================================================================
   8. SIMULAÇÃO RÁPIDA DE OUTROS JOGOS, RECUPERAÇÃO DIÁRIA E AVANÇO
   ===================================================================== */
function quickSim(hId, aId, allowDraw = true) {
  const s = App.save;
  const hSq = s.squads[hId], aSq = s.squads[aId];
  const hPow = calcTeamPower(hSq.slice(0, 11), '4-3-3', 'equilibrado', 'toque', true);
  const aPow = calcTeamPower(aSq.slice(0, 11), '4-3-3', 'equilibrado', 'toque', false);
  const diff = (hPow.ovr - aPow.ovr) / 18;
  let hg = Math.max(0, Math.round(Math.random() * 2.3 + Math.max(0, diff * 0.9) - 0.35));
  let ag = Math.max(0, Math.round(Math.random() * 2.1 + Math.max(0, -diff * 0.9) - 0.45));
  let penH = null, penA = null;
  if (!allowDraw && hg === ag) {
    penH = 3 + Math.floor(Math.random() * 3);
    penA = 3 + Math.floor(Math.random() * 3);
    if (penH === penA) penH++;
  }
  const assign = (sq, goals) => {
    for (let i = 0; i < goals; i++) {
      const sc = sq[6 + Math.floor(Math.random() * 5)] || sq[9];
      const as = sq[4 + Math.floor(Math.random() * 6)] || sq[7];
      sc.goals++; if (as !== sc && Math.random() < 0.7) as.assists++;
    }
  };
  assign(hSq, hg); assign(aSq, ag);
  return { hg, ag, penH, penA };
}

function applyTableResult(tbl, m) {
  const H = tbl[m.h], A = tbl[m.a];
  if (!H || !A) return;
  H.j++; A.j++; H.gp += m.hg; H.gc += m.ag; A.gp += m.ag; A.gc += m.hg;
  if (m.hg > m.ag) { H.v++; H.pts += 3; A.d++; }
  else if (m.hg < m.ag) { A.v++; A.pts += 3; H.d++; }
  else { H.e++; H.pts++; A.e++; A.pts++; }
}

function advanceCalendarAfterMyMatch(playedCtx, result) {
  const s = App.save, sea = s.season;
  const otherResults = [];

  // 1. Aplica o resultado do usuário se jogou e registra no log compacto do calendário
  if (playedCtx && playedCtx.match) {
    const m = playedCtx.match;
    m.hg = result.hg; m.ag = result.ag;
    if (playedCtx.type === 'COPA') {
      m.penH = result.penH; m.penA = result.penA;
      m.winner = (m.hg > m.ag || (m.hg === m.ag && m.penH > m.penA)) ? m.h : m.a;
    }
    if (!Array.isArray(sea.myLog)) sea.myLog = [];
    sea.myLog.push({
      date: sea.date,
      comp: playedCtx.type === 'COPA' ? 'COPA' : `Série ${s.myDiv}`,
      label: playedCtx.label,
      h: m.h, a: m.a,
      hg: result.hg, ag: result.ag,
      penH: result.penH ?? null,
      penA: result.penA ?? null
    });
    const isH = m.h === s.myClubId;
    const opp = getClub(isH ? m.a : m.h);
    const myG = isH ? result.hg : result.ag;
    const opG = isH ? result.ag : result.hg;
    const resWord = myG > opG ? 'Vitória' : myG < opG ? 'Derrota' : 'Empate';
    pushNews(s, `⚽ ${resWord} (${result.hg}×${result.ag}) vs ${opp.name} — ${playedCtx.label}`);
  }

  // 2. Processa Copa do Brasil se for dia de Copa
  if (sea.copa.active && sea.copaSteps[sea.copa.round] === sea.step) {
    sea.copa.matches.forEach(m => {
      if (m.hg === null) {
        const r = quickSim(m.h, m.a, false);
        m.hg = r.hg; m.ag = r.ag; m.penH = r.penH; m.penA = r.penA;
        m.winner = (m.hg > m.ag || (m.hg === m.ag && m.penH > m.penA)) ? m.h : m.a;
        if (otherResults.length < 4) otherResults.push(`${getClub(m.h).name} ${m.hg}×${m.ag} ${getClub(m.a).name}`);
      }
    });
    const winners = sea.copa.matches.map(m => m.winner);
    if (!Array.isArray(sea.copa.bracket) || sea.copa.bracket.length !== 5) {
      sea.copa.bracket = [16, 8, 4, 2, 1].map(len => Array.from({ length: len }, () => ({ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null })));
    }
    sea.copa.bracket[sea.copa.round] = sea.copa.matches.map(m => ({ ...m }));
    if (winners.length === 1) {
      sea.copa.champion = winners[0];
      sea.copa.active = false;
      if (winners[0] === s.myClubId) {
        s.career.trophies.push({ year: sea.year, title: 'Copa do Brasil', club: getClub(s.myClubId).name });
        addLedger('Premiação Título Copa do Brasil', 6000000);
        if (s.finance && s.finance.sponsor && s.finance.sponsor.titleBonus > 0) {
          addLedger(`Bônus título (${s.finance.sponsor.name})`, s.finance.sponsor.titleBonus);
        }
        grantManagerXp(s, 120, 'Título Copa do Brasil');
        AudioFX.fanfare();
      }
    } else {
      if (winners.includes(s.myClubId)) {
        const roundPrizes = [350000, 600000, 1000000, 1800000];
        const prize = roundPrizes[sea.copa.round] || 350000;
        addLedger(`Premiação Copa do Brasil (${sea.copa.names[sea.copa.round]})`, prize);
        grantManagerXp(s, 30, 'Avanço na Copa do Brasil');
      }
      sea.copa.round++;
      const next = [];
      for (let i = 0; i < winners.length; i += 2) next.push({ h: winners[i], a: winners[i + 1], hg: null, ag: null, penH: null, penA: null, winner: null });
      sea.copa.matches = next;
      sea.copa.bracket[sea.copa.round] = next.map(m => ({ ...m }));
    }
  } else {
    // 3. Processa rodadas das Ligas A, B e C
    ['A', 'B', 'C'].forEach(div => {
      const lg = sea.leagues[div];
      if (lg.phase === 'pontos' || lg.phase === 'fase1') {
        if (lg.roundIdx < lg.rounds.length) {
          lg.rounds[lg.roundIdx].forEach(m => {
            if (m.hg === null) {
              const r = quickSim(m.h, m.a, true);
              m.hg = r.hg; m.ag = r.ag;
              if (div === s.myDiv && otherResults.length < 4) otherResults.push(`${getClub(m.h).name} ${m.hg}×${m.ag} ${getClub(m.a).name}`);
            }
            applyTableResult(lg.table, m);
          });
          lg.roundIdx++;
          if (lg.roundIdx >= lg.rounds.length) {
            if (div === 'C') {
              const top8 = sortTable(lg.table).slice(0, 8).map(x => x.id);
              const g1Ids = [top8[0], top8[3], top8[4], top8[7]];
              const g2Ids = [top8[1], top8[2], top8[5], top8[6]];
              lg.phase = 'quad';
              lg.quad = {
                g1: { ids: g1Ids, table: initTable(g1Ids), rounds: buildRoundRobin(g1Ids, true), roundIdx: 0 },
                g2: { ids: g2Ids, table: initTable(g2Ids), rounds: buildRoundRobin(g2Ids, true), roundIdx: 0 }
              };
            } else {
              lg.phase = 'done';
              lg.champion = sortTable(lg.table)[0].id;
            }
          }
        }
      } else if (lg.phase === 'quad' && lg.quad) {
        ['g1', 'g2'].forEach(gk => {
          const g = lg.quad[gk];
          if (g.roundIdx < g.rounds.length) {
            g.rounds[g.roundIdx].forEach(m => {
              if (m.hg === null) { const r = quickSim(m.h, m.a, true); m.hg = r.hg; m.ag = r.ag; }
              applyTableResult(g.table, m);
            });
            g.roundIdx++;
          }
        });
        if (lg.quad.g1.roundIdx >= 6 && lg.quad.g2.roundIdx >= 6) {
          const l1 = sortTable(lg.quad.g1.table)[0].id;
          const l2 = sortTable(lg.quad.g2.table)[0].id;
          lg.phase = 'final';
          lg.finalC = { leg: 0, legs: [{ h: l1, a: l2, hg: null, ag: null }, { h: l2, a: l1, hg: null, ag: null }] };
        }
      } else if (lg.phase === 'final' && lg.finalC) {
        const m = lg.finalC.legs[lg.finalC.leg];
        if (m.hg === null) { const r = quickSim(m.h, m.a, true); m.hg = r.hg; m.ag = r.ag; }
        lg.finalC.leg++;
        if (lg.finalC.leg >= 2) {
          const [m1, m2] = lg.finalC.legs;
          const tot1 = m1.hg + m2.ag, tot2 = m1.ag + m2.hg;
          lg.champion = tot1 >= tot2 ? m1.h : m1.a;
          lg.phase = 'done';
        }
      }
    });
  }

  // 4. Suspensões (POR PARTIDAS!), reset bônus de treino e cooldown base
  // (Folha salarial, manutenção, sócio-torcedor, TV e patrocínio fecham mensalmente!)
  const mySq = s.squads[s.myClubId];
  mySq.forEach(p => {
    if (p.susp > 0) p.susp--; // Suspensão sempre por PARTIDA!
    p.energy = Math.min(100, Math.round(p.energy + 4)); // Recuperação principal ocorre nos dias avançados
  });
  s.trainingBonus = { type: s.trainingFocus || 'equilibrado', val: 0 };
  if (s.scoutCooldown > 0) s.scoutCooldown--;
  sea.step++;

  // Verifica se todas as competições encerraram
  if (sea.leagues.A.phase === 'done' && sea.leagues.B.phase === 'done' && sea.leagues.C.phase === 'done' && !sea.copa.active) {
    sea.seasonEnded = true;
  }

  CloudSync.save(s);
  return otherResults;
}

function applyDailyTick(s, dayIdx, summary) {
  const ct = (s.infra && s.infra.ct) || 1;
  const focus = s.trainingFocus || 'equilibrado';
  const inten = TRAINING_INTENSITIES[s.trainingIntensity || 'normal'] || TRAINING_INTENSITIES.normal;
  const gestaoLvl = (s.manager && s.manager.skills && s.manager.skills.gestao) || 1;
  const mySq = s.squads[s.myClubId] || [];

  const baseGain = focus === 'recuperacao'
    ? 9 + ct * 2
    : focus === 'equilibrado'
      ? 5 + ct * 1.5
      : 4 + ct * 1.2;
  const eGain = (baseGain + (gestaoLvl - 1) * 0.7) * inten.energyMult;

  mySq.forEach(p => {
    if (p.energy < 100) {
      p.energy = Math.min(100, Math.round(p.energy + eGain));
    }
    if ((focus === 'equilibrado' && dayIdx % 2 === 1 && p.moral < 100) || (gestaoLvl >= 2 && dayIdx % 2 === 0 && p.moral < 95)) {
      p.moral = Math.min(100, p.moral + 1);
    }
    // Lesão é contada em DIAS (acelerada pelo CT). Suspensão (p.susp) NÃO muda aqui!
    if (p.injury > 0) {
      const healStep = ct >= 4 ? 2 : (ct >= 2 && dayIdx % 2 === 0 ? 2 : 1);
      p.injury = Math.max(0, p.injury - healStep);
      if (p.injury === 0) summary.recovered.push(p.short);
    }
  });

  // Pequeno risco de desconforto leve apenas em treino Pesado para atleta cansado
  if (inten.injuryRisk > 0 && Math.random() < inten.injuryRisk) {
    const tired = mySq.filter(p => p.injury === 0 && p.energy < 55);
    if (tired.length) {
      const victim = tired[Math.floor(Math.random() * tired.length)];
      victim.injury = 3 + Math.floor(Math.random() * 3);
      pushNews(s, `🚑 ${victim.short} sentiu desconforto no treino (${victim.injury}d).`);
    }
  }

  if (focus === 'ofensivo' || focus === 'defensivo') {
    const prev = (s.trainingBonus && s.trainingBonus.type === focus) ? (Number(s.trainingBonus.val) || 0) : 0;
    const step = inten.key === 'leve' ? (dayIdx % 2 === 0 ? 1 : 0) : 1;
    s.trainingBonus = { type: focus, val: Math.min(inten.bonusCap, prev + step) };
  } else {
    s.trainingBonus = { type: focus, val: 0 };
  }
}

function advanceDaysAnimated(onDateTick, opts = {}) {
  const s = App.save;
  if (!s || !s.season || App._advancing) return;
  const sea = s.season;
  if (sea.seasonEnded) { openEndOfSeasonModal(); return; }

  const toMatch = Boolean(opts && opts.toMatch);
  App._advancing = true;
  const summary = { days: 0, recovered: [], stopReason: 'limit', windowMsg: null, monthlyClose: null };
  const steppedDates = [];
  const maxDays = toMatch ? 45 : 21;

  for (let i = 1; i <= maxDays; i++) {
    const prevYM = sea.date.slice(0, 7);
    sea.date = addDays(sea.date, 1);
    const curYM = sea.date.slice(0, 7);
    summary.days++;
    steppedDates.push(sea.date);

    if (curYM !== prevYM && (!s.finance || s.finance.lastProcessedMonth !== curYM)) {
      summary.monthlyClose = processMonthlyClosing(s, prevYM);
    }

    if (getTransferWindowStatus(sea.date).open && Math.random() < 0.32) {
      simulateAiTransfers(s);
    }

    // Se caiu numa rodada SIM_ONLY (usuário fora da fase atual), simula silenciosamente
    let nxt = getMyNextMatch();
    while (nxt && nxt.type === 'SIM_ONLY' && nxt.date && sea.date >= nxt.date && !sea.seasonEnded) {
      advanceCalendarAfterMyMatch(null, null);
      nxt = getMyNextMatch();
    }

    applyDailyTick(s, i, summary);

    if (sea.seasonEnded) { summary.stopReason = 'eos'; break; }

    nxt = getMyNextMatch();
    if (nxt && nxt.match && nxt.date && sea.date >= nxt.date) {
      summary.stopReason = 'match';
      break;
    }

    if (!toMatch) {
      const winBoundary = isWindowBoundaryDate(sea.date);
      if (winBoundary) {
        summary.stopReason = 'window';
        summary.windowMsg = winBoundary.label;
        break;
      }

      // Eventos aleatórios com cooldown para não interromper toda hora
      const daysSinceEvent = s.lastEventDate ? diffDays(s.lastEventDate, sea.date) : 99;
      const winStatus = getTransferWindowStatus(sea.date);
      if (daysSinceEvent >= 7 && winStatus.open && s.squads[s.myClubId].length > 16 && Math.random() < 0.06) {
        s.lastEventDate = sea.date;
        summary.stopReason = 'offer';
        break;
      }
      if (daysSinceEvent >= 6 && Math.random() < 0.05) {
        s.lastEventDate = sea.date;
        summary.stopReason = 'dilemma';
        break;
      }
    }
  }

  const totalAnimMs = Math.min(820, Math.max(380, steppedDates.length * 75));
  const intervalMs = Math.max(55, Math.floor(totalAnimMs / Math.max(1, steppedDates.length)));
  let idx = 0;

  const finish = () => {
    App._advancing = false;
    const pNow = parseISO(sea.date);
    App.calViewYear = pNow.y;
    App.calViewMonth = pNow.m;
    CloudSync.save(s);
    seasonHooks.onRenderHub();

    const parts = [];
    if (summary.days > 0) parts.push(`+${summary.days} dia${summary.days > 1 ? 's' : ''}`);
    if (summary.monthlyClose) {
      const sign = summary.monthlyClose.net >= 0 ? '+' : '';
      parts.push(`💰 Fech. ${summary.monthlyClose.monthLabel}: ${sign}${fmtMoney(summary.monthlyClose.net)}`);
    }
    if (summary.recovered.length) parts.push(`🏥 Recuperado(s): ${summary.recovered.join(', ')}`);
    if (summary.stopReason === 'window' && summary.windowMsg) parts.push(summary.windowMsg);
    else if (summary.stopReason === 'match') parts.push('⚽ Dia de Jogo!');
    else parts.push('Energia recuperada nos treinos.');
    showToast(parts.join(' • '));

    if (summary.stopReason === 'eos') openEndOfSeasonModal();
    else if (summary.stopReason === 'offer') triggerAiOfferModal();
    else if (summary.stopReason === 'dilemma') triggerDilemmaModal();
    if (opts && typeof opts.onDone === 'function') opts.onDone(summary);
  };

  const timer = setInterval(() => {
    if (idx >= steppedDates.length) {
      clearInterval(timer);
      finish();
      return;
    }
    if (typeof onDateTick === 'function') onDateTick(steppedDates[idx]);
    idx++;
  }, intervalMs);
}

/* =====================================================================
   9. DILEMAS DE VESTIÁRIO E PROPOSTAS INESPERADAS DA IA
   ===================================================================== */
const DILEMMAS = [
  {
    title: '🎙️ Pressão na Coletiva',
    text: 'Um repórter questiona a intensidade do elenco nos últimos treinos. Como você responde?',
    opts: [
      { lbl: 'Defender o grupo (+6 Moral)', fn: s => { s.squads[s.myClubId].forEach(p => p.moral = Math.min(100, p.moral + 6)); } },
      { lbl: 'Cobrar mais foco (+4 Torcida, -3 Moral)', fn: s => { s.fansSupport = Math.min(100, s.fansSupport + 4); s.squads[s.myClubId].forEach(p => p.moral = Math.max(30, p.moral - 3)); } }
    ]
  },
  {
    title: '🤝 Ação com Sócios-Torcedores',
    text: 'O departamento de marketing propõe um treino aberto antes do próximo jogo.',
    opts: [
      { lbl: 'Fazer treino aberto (+R$ 250k, +5 Torcida)', fn: s => { addLedger('Evento com sócios-torcedores', 250000); s.fansSupport = Math.min(100, s.fansSupport + 5); } },
      { lbl: 'Manter treino fechado (+8 Energia elenco)', fn: s => { s.squads[s.myClubId].forEach(p => p.energy = Math.min(100, p.energy + 8)); } }
    ]
  },
  {
    title: '🏥 Bônus de Recuperação',
    text: 'O departamento médico sugere investir em crioterapia para acelerar a recuperação do elenco.',
    opts: [
      { lbl: 'Investir R$ 150k (+12 Energia a todos)', fn: s => { addLedger('Sessão de crioterapia', -150000); s.squads[s.myClubId].forEach(p => p.energy = Math.min(100, p.energy + 12)); } },
      { lbl: 'Segurar o caixa (sem alteração)', fn: () => {} }
    ]
  }
];

function triggerDilemmaModal() {
  const d = DILEMMAS[Math.floor(Math.random() * DILEMMAS.length)];
  App._dilemma = d;
  openModal(`
    <span class="kicker">Bastidores do Clube</span>
    <h3 style="margin:6px 0 8px;font-size:1.15rem;">${d.title}</h3>
    <p style="font-size:0.86rem;color:var(--muted);margin-bottom:16px;">${d.text}</p>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${d.opts.map((o, i) => `<button class="btn btn-secondary" style="justify-content:flex-start;" data-action="pick-dilemma" data-idx="${i}">${o.lbl}</button>`).join('')}
    </div>
  `);
}

function triggerAiOfferModal() {
  const s = App.save;
  const sq = s.squads[s.myClubId];
  const forSaleP = sq.find(p => p.forSale);
  const hotP = [...sq].sort((a, b) => ((b.goals || 0) * 3 + b.ovr) - ((a.goals || 0) * 3 + a.ovr))[0];
  const target = forSaleP || (Math.random() < 0.55 && hotP ? hotP : sq[Math.floor(Math.random() * Math.min(11, sq.length))]);
  const buyer = CLUBS.filter(c => c.id !== s.myClubId)[Math.floor(Math.random() * 25)];
  const negLvl = (s.manager && s.manager.skills && s.manager.skills.negociacao) || 1;
  const offer = Math.round(target.value * (1.05 + Math.random() * 0.35) * (1 + (negLvl - 1) * 0.04));
  const counterOffer = Math.round(offer * 1.2);
  App._aiOffer = { playerId: target.id, buyerId: buyer.id, offer, counterOffer, countered: false };
  openModal(`
    <span class="kicker">📩 Proposta Oficial Recebida</span>
    <h3 style="margin:6px 0 8px;">${buyer.name} quer ${target.name}</h3>
    <p style="font-size:0.86rem;color:var(--muted);margin-bottom:14px;">
      Posição: <strong>${target.pos}</strong> • OVR <strong>${target.ovr}</strong> • Idade ${target.age} anos${target.goals ? ` • ${target.goals} gols` : ''}.<br/>
      Valor ofertado: <strong style="color:var(--gold);font-size:1rem;">${fmtMoney(offer)}</strong>
    </p>
    <div style="display:flex;flex-direction:column;gap:8px;">
      <button class="btn btn-primary" data-action="accept-ai-offer">✅ Aceitar Venda (${fmtMoney(offer)})</button>
      <button class="btn btn-gold" data-action="counter-ai-offer">💬 Pedir +20% (${fmtMoney(counterOffer)})</button>
      <button class="btn btn-secondary btn-sm" data-action="close-modal">Recusar</button>
    </div>
  `);
}

function maybeTriggerBetweenRoundEvent() {
  const s = App.save;
  if (s.season.seasonEnded) { openEndOfSeasonModal(); return; }
  const r = Math.random();
  if (r < 0.22) triggerDilemmaModal();
  else if (r < 0.34 && s.squads[s.myClubId].length > 16 && getTransferWindowStatus(s.season.date).open) triggerAiOfferModal();
}

/* =====================================================================
   10. VIRADA DE TEMPORADA (CAMPEÕES, ACESSO/REBAIXAMENTO, PROPOSTAS)
   ===================================================================== */
function openEndOfSeasonModal() {
  const s = App.save, sea = s.season;
  const tblA = sortTable(sea.leagues.A.table), tblB = sortTable(sea.leagues.B.table), tblC = sortTable(sea.leagues.C.table);
  const cA = sea.leagues.A.champion, cB = sea.leagues.B.champion, cC = sea.leagues.C.champion, cCopa = sea.copa.champion;

  let topScorer = { name: '—', goals: 0, club: '' };
  Object.entries(s.squads).forEach(([cid, sq]) => sq.forEach(p => {
    if (p.goals > topScorer.goals) topScorer = { name: p.short, goals: p.goals, club: getClub(cid).name };
  }));

  if ([cA, cB, cC].includes(s.myClubId)) {
    const divName = cA === s.myClubId ? 'Série A' : cB === s.myClubId ? 'Série B' : 'Série C';
    s.career.trophies.push({ year: sea.year, title: `Brasileirão ${divName}`, club: getClub(s.myClubId).name });
    s.career.rep = Math.min(99, s.career.rep + 10);
    if (s.finance && s.finance.sponsor && s.finance.sponsor.titleBonus > 0) {
      addLedger(`Bônus título (${s.finance.sponsor.name})`, s.finance.sponsor.titleBonus);
    }
    if (s.manager) s.manager.points = (s.manager.points || 0) + 1;
    grantManagerXp(s, 120, `Título ${divName}`);
    AudioFX.fanfare();
  }

  const myTbl = s.myDiv === 'A' ? tblA : s.myDiv === 'B' ? tblB : tblC;
  const myPos = myTbl.findIndex(x => x.id === s.myClubId) + 1;
  s.career.history.unshift({ year: sea.year, club: getClub(s.myClubId).name, div: s.myDiv, pos: `${myPos}º` });

  const awards = computeSeasonAwards(s);

  // XP por acesso / objetivo cumprido
  if ((s.myDiv === 'B' || s.myDiv === 'C') && myPos <= 4) {
    grantManagerXp(s, 80, `Acesso na Série ${s.myDiv}`);
  } else if (myPos <= 10) {
    grantManagerXp(s, 60, 'Meta da diretoria cumprida');
  }

  const offers = CLUBS.filter(c => c.id !== s.myClubId && (s.career.rep >= 65 ? c.initDiv === 'A' : c.initDiv !== 'D'))
    .sort(() => Math.random() - 0.5).slice(0, 3);
  App._jobOffers = offers;

  openModal(`
    <span class="kicker">🏁 Fim da Temporada ${sea.year}</span>
    <h3 style="font-size:1.25rem;margin:4px 0 12px;">Resumo do Ano</h3>
    <div class="card" style="background:var(--bg-2);margin-bottom:10px;font-size:0.84rem;display:flex;flex-direction:column;gap:6px;">
      <div>🏆 <strong>Série A:</strong> ${getClub(cA).name}</div>
      <div>🥇 <strong>Série B:</strong> ${getClub(cB).name}</div>
      <div>🥇 <strong>Série C:</strong> ${getClub(cC).name}</div>
      <div>🏆 <strong>Copa do Brasil:</strong> ${getClub(cCopa).name}</div>
      <div>📊 <strong>Sua campanha:</strong> ${myPos}º na Série ${s.myDiv}</div>
    </div>
    <div class="card" style="background:rgba(229,185,76,0.08);border:1px solid rgba(229,185,76,0.28);margin-bottom:12px;font-size:0.82rem;display:flex;flex-direction:column;gap:5px;">
      <span class="kicker" style="color:var(--gold);">🏅 Prêmios da Série ${s.myDiv} (${sea.year})</span>
      <div>⚽ <strong>Artilheiro:</strong> ${awards.scorer}</div>
      <div>⭐ <strong>Craque do Campeonato:</strong> ${awards.mvp}</div>
      <div>👔 <strong>Melhor Técnico:</strong> ${awards.coach}${awards.wonCoach ? ' <span style="color:var(--emerald);font-weight:800;">(Você!)</span>' : ''}</div>
    </div>
    <div style="margin-bottom:14px;">
      <span class="kicker">Propostas para ${sea.year + 1}</span>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
        <button class="btn btn-primary" data-action="next-season" data-cid="${s.myClubId}">Continuar no ${getClub(s.myClubId).name}</button>
        ${offers.map(o => `<button class="btn btn-secondary btn-sm" data-action="next-season" data-cid="${o.id}">Assumir ${o.name} (OVR ${o.baseOvr})</button>`).join('')}
      </div>
    </div>
  `);
}

function startNextSeason(chosenClubId) {
  const s = App.save, sea = s.season;
  const tblA = sortTable(sea.leagues.A.table), tblB = sortTable(sea.leagues.B.table), tblC = sortTable(sea.leagues.C.table);
  const downA = tblA.slice(16).map(x => x.id), upB = tblB.slice(0, 4).map(x => x.id);
  const downB = tblB.slice(16).map(x => x.id);
  const upC = [
    ...sortTable(sea.leagues.C.quad.g1.table).slice(0, 2).map(x => x.id),
    ...sortTable(sea.leagues.C.quad.g2.table).slice(0, 2).map(x => x.id)
  ];
  const downC = tblC.slice(16).map(x => x.id), upD = [...s.divMap.D];

  s.divMap.A = [...tblA.slice(0, 16).map(x => x.id), ...upB];
  s.divMap.B = [...downA, ...tblB.slice(4, 16).map(x => x.id), ...upC];
  s.divMap.C = [...downB, ...tblC.slice(0, 16).filter(x => !upC.includes(x.id)).map(x => x.id), ...upD];
  s.divMap.D = downC;

  // 1. Devolve jogadores emprestados para fora (com evolução acelerada!) ao clube anterior
  if (Array.isArray(s.loansOut) && s.loansOut.length > 0) {
    const oldSq = s.squads[s.myClubId];
    while (s.loansOut.length > 0) {
      const lp = s.loansOut.pop();
      if (!lp) continue;
      const destId = lp.loan && lp.loan.fromId ? lp.loan.fromId : s.myClubId;
      delete lp.loan;
      if (lp.age <= 24 && lp.ovr < lp.pot) {
        const bonus = 1 + Math.floor(Math.random() * 2); // +1 ou +2 extra de empréstimo
        lp.ovr = Math.min(lp.pot, lp.ovr + bonus);
        lp.atq = Math.min(99, lp.atq + bonus);
        lp.mei = Math.min(99, lp.mei + bonus);
        lp.def = Math.min(99, lp.def + bonus);
        lp.ovrDelta = (Number(lp.ovrDelta) || 0) + bonus;
      }
      const targetSq = s.squads[destId] || oldSq;
      if (targetSq) targetSq.push(lp);
      pushNews(s, `🔄 Retorno de empréstimo: ${lp.short} voltou ao elenco (OVR ${lp.ovr}).`);
    }
  }

  // 2. Devolve jogadores emprestados para dentro aos clubes de origem
  Object.entries(s.squads).forEach(([cid, sq]) => {
    for (let i = sq.length - 1; i >= 0; i--) {
      const p = sq[i];
      if (p && p.loan && p.loan.dir === 'in' && p.loan.fromId && s.squads[p.loan.fromId]) {
        const origId = p.loan.fromId;
        delete p.loan;
        sq.splice(i, 1);
        s.squads[origId].push(p);
      }
    }
  });

  // 2b. Efetiva pré-contratos (Lei Bosman) assinados na temporada anterior
  if (Array.isArray(s.preContracts) && s.preContracts.length > 0) {
    s.preContracts.forEach(pc => {
      if (!pc || !pc.pid) return;
      const destCid = pc.toCid || s.myClubId;
      const destSq = s.squads[destCid];
      if (!destSq) return;
      let moved = null;
      for (const [cid, sq] of Object.entries(s.squads)) {
        const idx = sq.findIndex(x => x.id === pc.pid);
        if (idx >= 0) {
          moved = sq.splice(idx, 1)[0];
          break;
        }
      }
      if (!moved && Array.isArray(s.freeAgents)) {
        const fIdx = s.freeAgents.findIndex(x => x.id === pc.pid);
        if (fIdx >= 0) moved = s.freeAgents.splice(fIdx, 1)[0];
      }
      if (moved) {
        delete moved.preContractTo;
        moved.forSale = false;
        moved.contract = 3;
        destSq.push(moved);
        if (destCid === chosenClubId) {
          pushNews(s, `✍️ Chegada por pré-contrato: ${moved.name} (${moved.pos} • OVR ${moved.ovr}) reforça o elenco!`);
        }
      }
    });
    s.preContracts = [];
  }

  // 3. Envelhecimento anual, renovação de base e registro de ovrDelta
  Object.entries(s.squads).forEach(([cid, sq]) => {
    for (let i = sq.length - 1; i >= 0; i--) {
      const p = sq[i];
      const prevOvr = p.ovr;
      p.age++; p.contract = Math.max(1, p.contract - 1);
      if (p.age <= 23 && p.ovr < p.pot) { const g = 1 + Math.floor(Math.random() * 3); p.ovr = Math.min(p.pot, p.ovr + g); p.atq += g; p.mei += g; p.def += g; }
      else if (p.age >= 32) { p.ovr = Math.max(50, p.ovr - 2); p.fis = Math.max(40, p.fis - 3); }
      p.ovrDelta = (Number(p.ovrDelta) || 0) + (p.ovr - prevOvr);
      if (p.age >= 36 && sq.length > 17) sq.splice(i, 1);
    }
    while (sq.length < 18) sq.push(makePlayer(`reg_${Date.now()}_${Math.random()}`, 'MEI', getClub(cid).baseOvr - 4, true));
  });

  s.myClubId = chosenClubId;
  s.myDiv = s.divMap.A.includes(chosenClubId) ? 'A' : s.divMap.B.includes(chosenClubId) ? 'B' : 'C';
  ensureValidRoles(s);
  addLedger(`Premiação de encerramento ${sea.year}`, s.myDiv === 'A' ? 3000000 : s.myDiv === 'B' ? 1200000 : 500000);
  s.season = createSeasonData(s.divMap, s.squads, sea.year + 1);
  s.finance = {
    sponsor: null,
    sponsorOffers: generateSponsorOffers(s.myDiv, s.career.rep),
    lastProcessedMonth: s.season.date.slice(0, 7),
    totalMonthlyClosings: (s.finance && s.finance.totalMonthlyClosings) || 0
  };
  pushNews(s, `💼 Novas propostas de Patrocínio Máster disponíveis para ${s.season.year} em Finanças.`);
  s.trainingBonus = { type: s.trainingFocus || 'equilibrado', val: 0 };
  s.lastEventDate = null;
  const pNew = parseISO(s.season.date);
  App.calViewYear = pNew.y;
  App.calViewMonth = pNew.m;
  App.calSelectedDate = s.season.stepDates[0] || s.season.date;
  App.compView = s.myDiv;
  closeModal();
  CloudSync.save(s);
  showToast(`Temporada ${s.season.year} iniciada! Escolha seu patrocinador em Finanças.`);
  seasonHooks.onRenderHub();
}

function pushNews(s, txt) {
  if (!s) return;
  if (!Array.isArray(s.recentNews)) s.recentNews = [];
  const d = (s.season && s.season.date) || null;
  s.recentNews.unshift({ date: d, txt });
  if (s.recentNews.length > 5) s.recentNews.length = 5;
}

function getWeekEvents(startIso) {
  const s = App.save;
  if (!s || !s.season) return [];
  const base = startIso || s.season.date;
  const cache = new Map();
  const fetchMonth = (y, m) => {
    const k = `${y}-${m}`;
    if (!cache.has(k)) cache.set(k, getMonthEvents(y, m));
    return cache.get(k);
  };
  const days = [];
  for (let i = 0; i < 7; i++) {
    const iso = addDays(base, i);
    const p = parseISO(iso);
    const ev = fetchMonth(p.y, p.m).get(iso) || null;
    days.push({
      iso,
      dowLbl: DOW_SHORT[p.dow],
      dayNum: p.d,
      monLbl: MON_SHORT[p.m - 1],
      isToday: iso === s.season.date,
      event: ev
    });
  }
  return days;
}

/* =====================================================================
   RODADA 6A: ATALHOS TÁTICOS & POUPAR CANSADOS
   ===================================================================== */
const TACTIC_PRESETS = {
  'pressao-casa': {
    lbl: 'Pressão em Casa',
    posture: 'pressao',
    style: 'toque',
    tactics: { lineHeight: 'alta', passing: 'curto', tempo: 'intenso', pressing: 'alta' }
  },
  'contra-ataque': {
    lbl: 'Contra-Ataque',
    posture: 'retranca',
    style: 'contra',
    tactics: { lineHeight: 'baixa', passing: 'direto', tempo: 'intenso', pressing: 'bola' }
  },
  posse: {
    lbl: 'Posse Controlada',
    posture: 'equilibrado',
    style: 'toque',
    tactics: { lineHeight: 'media', passing: 'curto', tempo: 'cadenciado', pressing: 'bola' }
  },
  fechar: {
    lbl: 'Fechar a Casinha',
    posture: 'retranca',
    style: 'contra',
    tactics: { lineHeight: 'baixa', passing: 'direto', tempo: 'cadenciado', pressing: 'zonal' }
  }
};

function restTiredSquad(squad, formKey = '4-3-3', threshold = 65) {
  if (!Array.isArray(squad) || squad.length <= 11) return { squad, count: 0 };
  const next = [...squad];
  const slots = FORMATIONS[formKey] || FORMATIONS['4-3-3'];
  const usedBench = new Set();
  let count = 0;

  for (let i = 0; i < 11; i++) {
    const starter = next[i];
    if (!starter || starter.energy >= threshold) continue;
    const slotPos = slots[i] ? slots[i].r : starter.pos;

    let bestJ = -1;
    let bestScore = -1;
    for (let j = 11; j < next.length; j++) {
      if (usedBench.has(j)) continue;
      const cand = next[j];
      if (!cand || cand.susp > 0 || cand.injury > 0) continue;
      if (cand.energy < threshold && cand.energy <= starter.energy + 10) continue;
      const compat = posCompat(cand.pos, slotPos);
      if (compat < 0.72) continue;
      const energyBonus = cand.energy >= threshold ? 1.08 : 0.85;
      const score = cand.ovr * compat * (0.65 + cand.energy / 280) * energyBonus;
      if (score > bestScore) {
        bestScore = score;
        bestJ = j;
      }
    }

    if (bestJ >= 11) {
      usedBench.add(bestJ);
      const tmp = next[i];
      next[i] = next[bestJ];
      next[bestJ] = tmp;
      count++;
    }
  }
  return { squad: next, count };
}

const SCOUT_TIERS = {
  regional: {
    key: 'regional',
    name: 'Olheiro Regional',
    icon: '🔍',
    monthlyCost: 45000,
    hireCost: 60000,
    count: 4,
    maxOvrCap: 76,
    desc: 'Monitora Séries B e C e agentes livres. Traz até 4 indicações/mês.'
  },
  nacional: {
    key: 'nacional',
    name: 'Olheiro Nacional',
    icon: '🔭',
    monthlyCost: 95000,
    hireCost: 140000,
    count: 6,
    maxOvrCap: 84,
    desc: 'Acompanha todos os 63 clubes das Séries A, B e C. Traz até 6 indicações/mês.'
  },
  elite: {
    key: 'elite',
    name: 'Olheiro de Elite',
    icon: '🌟',
    monthlyCost: 160000,
    hireCost: 260000,
    count: 8,
    maxOvrCap: 99,
    desc: 'Rede completa com foco em craques, barganhas e joias jovens. Até 8 indicações/mês.'
  }
};

function ensureScoutingState(save) {
  if (!save) return;
  if (!Array.isArray(save.scouts)) save.scouts = [];
  if (!Array.isArray(save.watchlist)) save.watchlist = [];
  if (save.watchlist.length > 40) save.watchlist.length = 40;
  if (!Array.isArray(save.preContracts)) save.preContracts = [];
  if (save.preContracts.length > 15) save.preContracts.length = 15;
  if (save.career && !Array.isArray(save.career.seasonAwards)) save.career.seasonAwards = [];
  if (save.career && (!save.career.h2h || typeof save.career.h2h !== 'object')) save.career.h2h = {};
  if (save.career && !Array.isArray(save.career.achievements)) save.career.achievements = [];
}

function toggleWatchlist(save, pid) {
  if (!save || !pid) return false;
  ensureScoutingState(save);
  const idx = save.watchlist.indexOf(pid);
  if (idx >= 0) {
    save.watchlist.splice(idx, 1);
    return false;
  }
  if (save.watchlist.length >= 40) save.watchlist.pop();
  save.watchlist.unshift(pid);
  return true;
}

function findMarketPlayer(save, pid, cid = null) {
  if (!save || !pid) return null;
  if (cid === 'FA') {
    const p = (save.freeAgents || []).find(x => x.id === pid);
    return p ? { p, cid: 'FA' } : null;
  }
  if (cid && save.squads && save.squads[cid]) {
    const p = save.squads[cid].find(x => x.id === pid);
    if (p) return { p, cid };
  }
  const fa = (save.freeAgents || []).find(x => x.id === pid);
  if (fa) return { p: fa, cid: 'FA' };
  for (const [k, sq] of Object.entries(save.squads || {})) {
    const p = sq.find(x => x.id === pid);
    if (p) return { p, cid: k };
  }
  return null;
}

function runScoutReport(save, scout) {
  if (!save || !scout) return [];
  const tier = SCOUT_TIERS[scout.tier] || SCOUT_TIERS.regional;
  const f = scout.filter || {};
  const pos = f.pos || 'ALL';
  const maxAge = Number(f.maxAge) || 0;
  const minOvr = Number(f.minOvr) || 0;
  const mode = f.mode || 'all';
  const olheiroLvl = (save.manager && save.manager.skills && save.manager.skills.olheiro) || 1;

  const pool = [];
  if (mode === 'all' || mode === 'fa') {
    (save.freeAgents || []).forEach(p => pool.push({ p, cid: 'FA' }));
  }
  if (mode !== 'fa') {
    Object.entries(save.squads || {}).forEach(([cid, sq]) => {
      if (cid === save.myClubId) return;
      const club = getClub(cid);
      if (tier.key === 'regional' && club && club.div === 'A') return;
      sq.forEach(p => {
        if (mode === 'sale' && !p.forSale) return;
        if (mode === 'expiring' && (p.contract || 2) > 1) return;
        pool.push({ p, cid });
      });
    });
  }

  const filtered = pool.filter(({ p }) => {
    if (p.ovr > tier.maxOvrCap) return false;
    if (pos !== 'ALL' && p.pos !== pos) return false;
    if (maxAge > 0 && p.age > maxAge) return false;
    if (minOvr > 0 && p.ovr < minOvr) return false;
    return true;
  });

  const scored = filtered.map(({ p, cid }) => {
    const potBonus = tier.key === 'elite' ? Math.max(0, (p.pot || p.ovr) - p.ovr) * 1.4 : Math.max(0, (p.pot || p.ovr) - p.ovr) * 0.6;
    const bargainBonus = cid === 'FA' ? 6 : (p.forSale ? 4 : ((p.contract || 2) <= 1 ? 3 : 0));
    const ageBonus = p.age <= 22 ? 4 : (p.age <= 26 ? 2 : 0);
    const score = p.ovr + potBonus + bargainBonus + ageBonus + olheiroLvl * 0.8 + Math.random() * 2.5;
    let tag = 'Observado';
    if (cid === 'FA') tag = 'Sem Contrato';
    else if (p.age <= 21 && (p.pot || p.ovr) >= p.ovr + 4) tag = 'Joia Jovem';
    else if (p.forSale) tag = 'À Venda';
    else if ((p.contract || 2) <= 1) tag = 'Fim de Contrato';
    else if (p.ovr >= 74) tag = 'Reforço Imediato';
    else tag = 'Barganha';
    return {
      score,
      item: {
        pid: p.id,
        cid,
        name: p.name,
        short: p.short,
        pos: p.pos,
        age: p.age,
        ovr: p.ovr,
        pot: p.pot || p.ovr,
        value: p.value || 0,
        salary: p.salary || 0,
        contract: p.contract || 0,
        tag
      }
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const picked = scored.slice(0, tier.count).map(x => x.item);
  scout.reports = picked;
  scout.lastReportDate = (save.season && save.season.date) || null;
  return picked;
}

function runMonthlyScouting(save) {
  if (!save || !Array.isArray(save.scouts) || !save.scouts.length) return 0;
  let total = 0;
  save.scouts.forEach(sc => {
    total += runScoutReport(save, sc).length;
  });
  if (total > 0) {
    pushNews(save, `🔭 Olheiros: ${total} jogador${total === 1 ? '' : 'es'} observado${total === 1 ? '' : 's'} no relatório mensal.`);
  }
  return total;
}

function hireScout(save, tierKey) {
  ensureScoutingState(save);
  const tier = SCOUT_TIERS[tierKey];
  if (!tier) return { ok: false, msg: 'Especialidade inválida.' };
  if (save.scouts.length >= 3) return { ok: false, msg: 'Limite de 3 olheiros ativos atingido.' };
  if (save.cash < tier.hireCost) return { ok: false, msg: `Caixa insuficiente (${fmtMoney(tier.hireCost)}).` };
  if (save === App.save) addLedger(`Contratação de ${tier.name}`, -tier.hireCost);
  else save.cash -= tier.hireCost;
  const scout = {
    id: `sc_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    tier: tier.key,
    name: `${tier.name} #${save.scouts.length + 1}`,
    filter: { pos: 'ALL', maxAge: tier.key === 'elite' ? 24 : 0, minOvr: 0, mode: 'all' },
    reports: [],
    lastReportDate: null
  };
  runScoutReport(save, scout);
  save.scouts.push(scout);
  return { ok: true, scout };
}

function fireScout(save, scoutId) {
  ensureScoutingState(save);
  const before = save.scouts.length;
  save.scouts = save.scouts.filter(sc => sc.id !== scoutId);
  return save.scouts.length < before;
}

function updateScoutFilter(save, scoutId, patch = {}) {
  ensureScoutingState(save);
  const sc = save.scouts.find(x => x.id === scoutId);
  if (!sc) return null;
  sc.filter = Object.assign({ pos: 'ALL', maxAge: 0, minOvr: 0, mode: 'all' }, sc.filter || {}, patch);
  return sc;
}

function signPreContract(save, pid, cid) {
  if (!save || !pid || !cid || cid === 'FA' || cid === save.myClubId) {
    return { ok: false, msg: 'Jogador não elegível para pré-contrato.' };
  }
  ensureScoutingState(save);
  const sq = save.squads && save.squads[cid];
  const p = sq ? sq.find(x => x.id === pid) : null;
  if (!p) return { ok: false, msg: 'Jogador não encontrado.' };
  if ((p.contract || 2) > 1) return { ok: false, msg: 'Pré-contrato só é permitido no último ano de contrato.' };
  if (save.preContracts.some(x => x.pid === pid)) return { ok: false, msg: 'Você já assinou pré-contrato com este atleta.' };
  if (save.preContracts.length >= 15) return { ok: false, msg: 'Limite de 15 pré-contratos simultâneos atingido.' };

  p.preContractTo = save.myClubId;
  save.preContracts.push({
    pid: p.id,
    fromCid: cid,
    toCid: save.myClubId,
    name: p.name,
    pos: p.pos,
    age: p.age,
    ovr: p.ovr,
    salary: p.salary || 0,
    arriveYear: (save.season ? save.season.year : 2026) + 1
  });
  pushNews(save, `✍️ Pré-contrato (Lei Bosman): ${p.name} (${p.pos} • OVR ${p.ovr}) chega de graça em ${(save.season ? save.season.year : 2026) + 1}!`);
  return { ok: true, player: p };
}

function computeSeasonAwards(save) {
  ensureScoutingState(save);
  const sea = save.season;
  const div = save.myDiv || 'A';
  const divClubs = (save.divMap && save.divMap[div]) || [];
  let topScorer = { name: '—', goals: -1, club: '' };
  let mvp = { name: '—', score: -1, club: '', ovr: 0, goals: 0, assists: 0 };

  const scanIds = divClubs.length ? divClubs : Object.keys(save.squads || {});
  scanIds.forEach(cid => {
    const cl = getClub(cid);
    const cname = cl ? cl.name : cid;
    ((save.squads && save.squads[cid]) || []).forEach(p => {
      const g = Number(p.goals) || 0;
      const a = Number(p.assists) || 0;
      if (g > topScorer.goals) {
        topScorer = { name: p.name || p.short, goals: g, club: cname };
      }
      const sc = (p.ovr || 60) + g * 1.6 + a * 1.2;
      if (sc > mvp.score) {
        mvp = { name: p.name || p.short, score: sc, club: cname, ovr: p.ovr, goals: g, assists: a };
      }
    });
  });

  const lg = sea && sea.leagues && sea.leagues[div];
  const champId = lg && lg.champion ? lg.champion : (lg && lg.table && sortTable(lg.table)[0] ? sortTable(lg.table)[0].id : save.myClubId);
  const wonCoach = champId === save.myClubId;
  const champClub = getClub(champId);
  const coachName = wonCoach
    ? `${(save.manager && save.manager.name) || 'Você'} (${champClub ? champClub.name : ''})`
    : `Técnico do ${champClub ? champClub.name : champId}`;

  if (wonCoach) {
    grantManagerXp(save, 60, `Melhor Técnico Série ${div}`);
  }

  const record = {
    year: sea ? sea.year : 2026,
    div,
    scorer: `${topScorer.name} (${topScorer.club}) — ${Math.max(0, topScorer.goals)} gols`,
    mvp: `${mvp.name} (${mvp.club}) — OVR ${mvp.ovr}, ${mvp.goals}G/${mvp.assists}A`,
    coach: coachName,
    wonCoach
  };
  if (save.career) {
    if (!Array.isArray(save.career.seasonAwards)) save.career.seasonAwards = [];
    save.career.seasonAwards.unshift(record);
    if (save.career.seasonAwards.length > 12) save.career.seasonAwards.length = 12;
  }
  return record;
}

const ACHIEVEMENTS = [
  { id: 'first_win', icon: '🎯', name: 'Primeira Vitória', desc: 'Conquiste sua primeira vitória na carreira.' },
  { id: 'streak_5', icon: '🔥', name: 'Embalado (5V)', desc: 'Vença 5 partidas consecutivas.' },
  { id: 'streak_10', icon: '⚡', name: 'Imparável (10V)', desc: 'Vença 10 partidas consecutivas.' },
  { id: 'goleada_4', icon: '💥', name: 'Show de Bola', desc: 'Vença uma partida por 4 ou mais gols de diferença.' },
  { id: 'clean_sheet_5', icon: '🧤', name: 'Muralha', desc: 'Alcance 5 vitórias sem sofrer gols na carreira.' },
  { id: 'big_sale', icon: '💎', name: 'Negociador Nato', desc: 'Venda um jogador por R$ 5M ou mais.' },
  { id: 'bosman', icon: '✍️', name: 'Olho no Mercado', desc: 'Assine seu primeiro pré-contrato (Lei Bosman).' },
  { id: 'scouts_3', icon: '🔭', name: 'Rede Completa', desc: 'Mantenha 3 olheiros ativos simultaneamente.' },
  { id: 'copa_title', icon: '🏆', name: 'Rei do Mata-Mata', desc: 'Conquiste o título da Copa do Brasil.' },
  { id: 'league_title', icon: '👑', name: 'Campeão Nacional', desc: 'Conquiste o título de qualquer Série do Brasileirão.' }
];

function recordH2H(save, oppId, myG, oppG) {
  if (!save || !oppId) return null;
  ensureScoutingState(save);
  const map = save.career.h2h;
  const cur = map[oppId] || { w: 0, d: 0, l: 0, last: '' };
  if (myG > oppG) cur.w++;
  else if (myG < oppG) cur.l++;
  else cur.d++;
  cur.last = `${myG}×${oppG}`;
  map[oppId] = cur;
  return cur;
}

function checkAchievements(save, ctx = {}) {
  if (!save || !save.career) return [];
  ensureScoutingState(save);
  const unlocked = new Set(save.career.achievements);
  const newly = [];
  const grant = id => {
    if (unlocked.has(id)) return;
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def) return;
    unlocked.add(id);
    save.career.achievements.push(id);
    newly.push(def);
    grantManagerXp(save, 50, `Conquista: ${def.name}`);
    pushNews(save, `🎖️ Conquista desbloqueada: ${def.icon} ${def.name} (+50 XP)!`);
  };

  if ((save.career.wins || 0) >= 1) grant('first_win');
  if ((save.career.bestStreak || 0) >= 5) grant('streak_5');
  if ((save.career.bestStreak || 0) >= 10) grant('streak_10');
  if (ctx.myG !== undefined && ctx.oppG !== undefined && (ctx.myG - ctx.oppG) >= 4) grant('goleada_4');
  if (ctx.win && ctx.oppG === 0) {
    save.career.cleanSheets = (Number(save.career.cleanSheets) || 0) + 1;
  }
  if ((save.career.cleanSheets || 0) >= 5) grant('clean_sheet_5');
  if (save.career.biggestSale && save.career.biggestSale.val >= 5_000_000) grant('big_sale');
  if (Array.isArray(save.preContracts) && save.preContracts.length > 0) grant('bosman');
  if (Array.isArray(save.scouts) && save.scouts.length >= 3) grant('scouts_3');
  const trophies = Array.isArray(save.career.trophies) ? save.career.trophies : [];
  if (trophies.some(t => /Copa do Brasil/i.test(t.title || ''))) grant('copa_title');
  if (trophies.some(t => /Brasileirão/i.test(t.title || ''))) grant('league_title');
  return newly;
}

export {
  ACHIEVEMENTS,
  recordH2H,
  checkAchievements,
  SCOUT_TIERS,
  ensureScoutingState,
  toggleWatchlist,
  findMarketPlayer,
  runScoutReport,
  runMonthlyScouting,
  hireScout,
  fireScout,
  updateScoutFilter,
  signPreContract,
  computeSeasonAwards,
  TACTIC_PRESETS,
  restTiredSquad,
  makeISO,
  parseISO,
  addDays,
  diffDays,
  formatShortDate,
  formatDayMonth,
  formatMonthYear,
  buildSeasonDates,
  getTransferWindowStatus,
  isWindowBoundaryDate,
  buildRoundRobin,
  initTable,
  sortTable,
  createSeasonData,
  getMonthlyPayroll,
  getMonthlyMaintenance,
  getMonthlyTvRights,
  getMonthlySocioRevenue,
  calcMatchTicketRevenue,
  generateSponsorOffers,
  getFinanceForecast,
  processMonthlyClosing,
  xpForNextLevel,
  createDefaultManager,
  grantManagerXp,
  simulateAiTransfers,
  updateBoardConfidenceAfterMatch,
  openFiredModal,
  acceptNewJobAfterFiring,
  getClubTacticalProfile,
  getOpponentReport,
  pickDefaultRoles,
  ensureValidRoles,
  resolveOnPitchRole,
  getMatchImportance,
  loanOutPlayer,
  loanInPlayer,
  buyLoanedPlayer,
  createDefaultRecords,
  ensureCareerRecords,
  updateCareerRecordsAfterMatch,
  migrateSave,
  App,
  createNewCareer,
  addLedger,
  getMyNextMatch,
  isTodayMatchDay,
  getDaysToNextMatch,
  getMonthEvents,
  getWeekEvents,
  pushNews,
  quickSim,
  applyTableResult,
  advanceCalendarAfterMyMatch,
  advanceDaysAnimated,
  DILEMMAS,
  maybeTriggerBetweenRoundEvent,
  openEndOfSeasonModal,
  startNextSeason
};
