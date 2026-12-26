import { CloudSync, AudioFX } from './cloud-audio.js';
import { getClubBadgeSVG, getTrophySVG, openModal, closeModal, showToast } from './visual.js';
import {
  CLUBS,
  getClub,
  makePlayer,
  generateSquad,
  autoLineupSquad,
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
  ids.forEach(id => { t[id] = { id, j:0, v:0, e:0, d:0, gp:0, gc:0, pts:0 }; });
  return t;
}

function sortTable(tblObj) {
  return Object.values(tblObj).sort((a,b) => b.pts - a.pts || b.v - a.v || (b.gp-b.gc) - (a.gp-a.gc) || b.gp - a.gp);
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
  for (let i = 0; i < copaIds.length; i += 2) copaPairs.push({ h: copaIds[i], a: copaIds[i+1], hg: null, ag: null, penH: null, penA: null, winner: null });

  // Zera gols/assistências da temporada
  Object.values(squads).forEach(sq => sq.forEach(p => { p.goals = 0; p.assists = 0; p.yellows = 0; p.susp = 0; p.injury = 0; }));

  return {
    year,
    step: 0,
    leagues: { A: makeLeague('A', true), B: makeLeague('B', true), C: makeLeague('C', false) },
    copa: { round: 0, names: ['16-avas de Final','Oitavas de Final','Quartas de Final','Semifinal','Final'], matches: copaPairs, champion: null, active: true },
    copaSteps: [4, 10, 16, 22, 28],
    seasonEnded: false
  };
}

/* =====================================================================
   7. ESTADO GLOBAL DA CARREIRA
   ===================================================================== */
const App = {
  save: null,
  divFilter: 'A',
  selectedClubId: null,
  activeTab: 'tactics',
  compView: 'A',
  selectedSquadIdx: null
};

function createNewCareer(clubId) {
  const divMap = {
    A: CLUBS.filter(c=>c.initDiv==='A').map(c=>c.id),
    B: CLUBS.filter(c=>c.initDiv==='B').map(c=>c.id),
    C: CLUBS.filter(c=>c.initDiv==='C').map(c=>c.id),
    D: CLUBS.filter(c=>c.initDiv==='D').map(c=>c.id)
  };
  const squads = {};
  CLUBS.forEach(c => { squads[c.id] = generateSquad(c); });
  const club = getClub(clubId);
  const youth = Array.from({length: 4}, (_, i) => makePlayer(`y_${Date.now()}_${i}`, ['GOL','ZAG','MEI','ATA'][i], club.baseOvr - 12, true));
  const freeAgents = Array.from({length: 14}, (_, i) => {
    const p = makePlayer(`fa_${i}`, ['GOL','ZAG','LAT','VOL','MEI','PON','ATA'][i%7], 64 + Math.floor(Math.random()*14));
    p.value = 0;
    return p;
  });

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
    cash: club.budget,
    fansSupport: 72,
    infra: { stadium: 1, ct: 1, youth: 1 },
    ledger: [{ txt: 'Orçamento inicial da diretoria', val: club.budget }],
    season: createSeasonData(divMap, squads, 2026),
    career: {
      rep: club.initDiv==='A' ? 65 : club.initDiv==='B' ? 50 : 38,
      games: 0, wins: 0, draws: 0, losses: 0, streak: 0, bestStreak: 0,
      biggestWin: { diff: 0, txt: '—' }, biggestSale: { val: 0, txt: '—' },
      trophies: [], history: []
    }
  };
  App.compView = club.initDiv;
  App.selectedSquadIdx = null;
  CloudSync.save(App.save);
}

function addLedger(txt, val) {
  const s = App.save;
  s.cash += val;
  s.ledger.unshift({ txt, val });
  if (s.ledger.length > 15) s.ledger.pop();
}

function getMyNextMatch() {
  const s = App.save, sea = s.season;
  if (sea.seasonEnded) return null;
  // Verifica se hoje é rodada da Copa do Brasil
  if (sea.copa.active && sea.copaSteps[sea.copa.round] === sea.step) {
    const m = sea.copa.matches.find(x => (x.h === s.myClubId || x.a === s.myClubId) && x.hg === null);
    if (m) return { type: 'COPA', label: `Copa do Brasil • ${sea.copa.names[sea.copa.round]}`, match: m };
  }
  // Liga do usuário
  const lg = sea.leagues[s.myDiv];
  if (lg.phase === 'pontos' || lg.phase === 'fase1') {
    if (lg.roundIdx < lg.rounds.length) {
      const m = lg.rounds[lg.roundIdx].find(x => x.h === s.myClubId || x.a === s.myClubId);
      if (m) return { type: 'LEAGUE', div: s.myDiv, label: `Série ${s.myDiv} • Rodada ${lg.roundIdx + 1}/${lg.rounds.length}`, match: m };
    }
  } else if (lg.phase === 'quad' && lg.quad) {
    for (const gKey of ['g1','g2']) {
      const g = lg.quad[gKey];
      if (g.roundIdx < g.rounds.length) {
        const m = g.rounds[g.roundIdx].find(x => x.h === s.myClubId || x.a === s.myClubId);
        if (m) return { type: 'QUAD', gKey, label: `Série C • Quadrangular (${gKey==='g1'?'Grupo A':'Grupo B'}) Rod. ${g.roundIdx+1}/6`, match: m };
      }
    }
  } else if (lg.phase === 'final' && lg.finalC) {
    const leg = lg.finalC.leg;
    const m = lg.finalC.legs[leg];
    if (m && (m.h === s.myClubId || m.a === s.myClubId)) {
      return { type: 'FINALC', leg, label: `Final da Série C • Jogo ${leg+1}/2`, match: m };
    }
  }
  return { type: 'SIM_ONLY', label: 'Avançar Calendário (Fases Finais)' };
}

/* =====================================================================
   8. SIMULAÇÃO RÁPIDA DE OUTROS JOGOS & AVANÇO DE RODADA
   ===================================================================== */
function quickSim(hId, aId, allowDraw = true) {
  const s = App.save;
  const hSq = s.squads[hId], aSq = s.squads[aId];
  const hPow = calcTeamPower(hSq.slice(0,11), '4-3-3', 'equilibrado', 'toque', true);
  const aPow = calcTeamPower(aSq.slice(0,11), '4-3-3', 'equilibrado', 'toque', false);
  const diff = (hPow.ovr - aPow.ovr) / 18;
  let hg = Math.max(0, Math.round(Math.random() * 2.3 + Math.max(0, diff * 0.9) - 0.35));
  let ag = Math.max(0, Math.round(Math.random() * 2.1 + Math.max(0, -diff * 0.9) - 0.45));
  let penH = null, penA = null;
  if (!allowDraw && hg === ag) {
    penH = 3 + Math.floor(Math.random() * 3);
    penA = 3 + Math.floor(Math.random() * 3);
    if (penH === penA) penH++;
  }
  // Atribui gols e assistências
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

  // 1. Aplica o resultado do usuário se jogou
  if (playedCtx && playedCtx.match) {
    const m = playedCtx.match;
    m.hg = result.hg; m.ag = result.ag;
    if (playedCtx.type === 'COPA') {
      m.penH = result.penH; m.penA = result.penA;
      m.winner = (m.hg > m.ag || (m.hg === m.ag && m.penH > m.penA)) ? m.h : m.a;
    }
  }

  // 2. Processa Copa do Brasil se for dia de Copa
  if (sea.copa.active && sea.copaSteps[sea.copa.round] === sea.step) {
    sea.copa.matches.forEach(m => {
      if (m.hg === null) {
        const r = quickSim(m.h, m.a, false);
        m.hg = r.hg; m.ag = r.ag; m.penH = r.penH; m.penA = r.penA;
        m.winner = (m.hg > m.ag || (m.hg === m.ag && m.penH > m.penA)) ? m.h : m.a;
        if (otherResults.length < 4) otherResults.push(`${getClub(m.h).abbr} ${m.hg}×${m.ag} ${getClub(m.a).abbr}`);
      }
    });
    const winners = sea.copa.matches.map(m => m.winner);
    if (winners.length === 1) {
      sea.copa.champion = winners[0];
      sea.copa.active = false;
      if (winners[0] === s.myClubId) {
        s.career.trophies.push({ year: sea.year, title: 'Copa do Brasil', club: getClub(s.myClubId).name });
        addLedger('Premiação Título Copa do Brasil', 6000000);
        AudioFX.fanfare();
      }
    } else {
      sea.copa.round++;
      const next = [];
      for (let i = 0; i < winners.length; i += 2) next.push({ h: winners[i], a: winners[i+1], hg: null, ag: null, penH: null, penA: null, winner: null });
      sea.copa.matches = next;
    }
  } else {
    // 3. Processa rodadas das Ligas A, B e C
    ['A','B','C'].forEach(div => {
      const lg = sea.leagues[div];
      if (lg.phase === 'pontos' || lg.phase === 'fase1') {
        if (lg.roundIdx < lg.rounds.length) {
          lg.rounds[lg.roundIdx].forEach(m => {
            if (m.hg === null) {
              const r = quickSim(m.h, m.a, true);
              m.hg = r.hg; m.ag = r.ag;
              if (div === s.myDiv && otherResults.length < 4) otherResults.push(`${getClub(m.h).abbr} ${m.hg}×${m.ag} ${getClub(m.a).abbr}`);
            }
            applyTableResult(lg.table, m);
          });
          lg.roundIdx++;
          if (lg.roundIdx >= lg.rounds.length) {
            if (div === 'C') {
              // Monta Quadrangular do Acesso (Top 8 em 2 grupos de 4)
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
        ['g1','g2'].forEach(gk => {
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

  // 4. Folha salarial, patrocínio, recuperação física (CT) e cooldown base
  const mySq = s.squads[s.myClubId];
  const payroll = mySq.reduce((acc, p) => acc + p.salary, 0);
  const sponsor = s.myDiv==='A' ? 420000 : s.myDiv==='B' ? 190000 : 85000;
  addLedger('Folha salarial da rodada', -payroll);
  addLedger('Cota de patrocínio', sponsor);

  const ctBonus = (s.infra.ct - 1) * 5;
  mySq.forEach(p => {
    if (p.susp > 0) p.susp--;
    if (p.injury > 0) p.injury = Math.max(0, p.injury - (s.infra.ct >= 4 ? 2 : 1));
    p.energy = Math.min(100, Math.round(p.energy + 22 + ctBonus));
  });
  if (s.scoutCooldown > 0) s.scoutCooldown--;
  sea.step++;

  // Verifica se todas as competições encerraram
  if (sea.leagues.A.phase === 'done' && sea.leagues.B.phase === 'done' && sea.leagues.C.phase === 'done' && !sea.copa.active) {
    sea.seasonEnded = true;
  }

  CloudSync.save(s);
  return otherResults;
}

/* =====================================================================
   9. DILEMAS DE VESTIÁRIO E PROPOSTAS INESPERADAS DA IA
   ===================================================================== */
const DILEMMAS = [
  {
    title: '🎙️ Pressão na Coletiva',
    text: 'Um repórter questiona a intensidade do elenco nos últimos treinos. Como você responde?',
    opts: [
      { lbl: 'Defender o grupo (+6 Moral)', fn: s => { s.squads[s.myClubId].forEach(p=>p.moral=Math.min(100,p.moral+6)); } },
      { lbl: 'Cobrar mais foco (+4 Torcida, -3 Moral)', fn: s => { s.fansSupport=Math.min(100,s.fansSupport+4); s.squads[s.myClubId].forEach(p=>p.moral=Math.max(30,p.moral-3)); } }
    ]
  },
  {
    title: '🤝 Ação com Sócios-Torcedores',
    text: 'O departamento de marketing propõe um treino aberto antes do próximo jogo.',
    opts: [
      { lbl: 'Fazer treino aberto (+R$ 250k, +5 Torcida)', fn: s => { addLedger('Evento com sócios-torcedores', 250000); s.fansSupport=Math.min(100,s.fansSupport+5); } },
      { lbl: 'Manter treino fechado (+8 Energia elenco)', fn: s => { s.squads[s.myClubId].forEach(p=>p.energy=Math.min(100,p.energy+8)); } }
    ]
  },
  {
    title: '🏥 Bônus de Recuperação',
    text: 'O departamento médico sugere investir em crioterapia para acelerar a recuperação do elenco.',
    opts: [
      { lbl: 'Investir R$ 150k (+12 Energia a todos)', fn: s => { addLedger('Sessão de crioterapia', -150000); s.squads[s.myClubId].forEach(p=>p.energy=Math.min(100,p.energy+12)); } },
      { lbl: 'Segurar o caixa (sem alteração)', fn: () => {} }
    ]
  }
];

function maybeTriggerBetweenRoundEvent() {
  const s = App.save;
  if (s.season.seasonEnded) { openEndOfSeasonModal(); return; }
  const r = Math.random();
  if (r < 0.22) {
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
  } else if (r < 0.34 && s.squads[s.myClubId].length > 16) {
    // Proposta inesperada da IA por um jogador
    const sq = s.squads[s.myClubId];
    const target = sq.find(p => p.forSale) || sq[Math.floor(Math.random() * 11)];
    const buyer = CLUBS.filter(c => c.id !== s.myClubId)[Math.floor(Math.random() * 25)];
    const offer = Math.round(target.value * (1.05 + Math.random() * 0.35));
    App._aiOffer = { playerId: target.id, buyerId: buyer.id, offer };
    openModal(`
      <span class="kicker">📩 Proposta Oficial Recebida</span>
      <h3 style="margin:6px 0 8px;">${buyer.name} quer ${target.name}</h3>
      <p style="font-size:0.86rem;color:var(--muted);margin-bottom:14px;">
        Posição: <strong>${target.pos}</strong> • OVR <strong>${target.ovr}</strong> • Idade ${target.age} anos.<br/>
        Valor ofertado: <strong style="color:var(--gold);font-size:1rem;">${fmtMoney(offer)}</strong>
      </p>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button class="btn btn-secondary" data-action="close-modal">Recusar</button>
        <button class="btn btn-primary" data-action="accept-ai-offer">Aceitar Venda</button>
      </div>
    `);
  }
}

/* =====================================================================
   10. VIRADA DE TEMPORADA (CAMPEÕES, ACESSO/REBAIXAMENTO, PROPOSTAS)
   ===================================================================== */
function openEndOfSeasonModal() {
  const s = App.save, sea = s.season;
  const tblA = sortTable(sea.leagues.A.table), tblB = sortTable(sea.leagues.B.table), tblC = sortTable(sea.leagues.C.table);
  const cA = sea.leagues.A.champion, cB = sea.leagues.B.champion, cC = sea.leagues.C.champion, cCopa = sea.copa.champion;

  // Artilheiro geral
  let topScorer = { name: '—', goals: 0, club: '' };
  Object.entries(s.squads).forEach(([cid, sq]) => sq.forEach(p => {
    if (p.goals > topScorer.goals) topScorer = { name: p.short, goals: p.goals, club: getClub(cid).abbr };
  }));

  // Verifica se usuário foi campeão da liga
  if ([cA, cB, cC].includes(s.myClubId)) {
    const divName = cA===s.myClubId ? 'Série A' : cB===s.myClubId ? 'Série B' : 'Série C';
    s.career.trophies.push({ year: sea.year, title: `Brasileirão ${divName}`, club: getClub(s.myClubId).name });
    s.career.rep = Math.min(99, s.career.rep + 10);
    AudioFX.fanfare();
  }

  // Posição final do usuário
  const myTbl = s.myDiv==='A'?tblA:s.myDiv==='B'?tblB:tblC;
  const myPos = myTbl.findIndex(x => x.id === s.myClubId) + 1;
  s.career.history.unshift({ year: sea.year, club: getClub(s.myClubId).name, div: s.myDiv, pos: `${myPos}º` });

  // Propostas de emprego (até 3)
  const offers = CLUBS.filter(c => c.id !== s.myClubId && (s.career.rep >= 65 ? c.initDiv==='A' : c.initDiv!=='D'))
    .sort(() => Math.random() - 0.5).slice(0, 3);
  App._jobOffers = offers;

  openModal(`
    <span class="kicker">🏁 Fim da Temporada ${sea.year}</span>
    <h3 style="font-size:1.25rem;margin:4px 0 12px;">Resumo do Ano</h3>
    <div class="card" style="background:var(--bg-2);margin-bottom:12px;font-size:0.84rem;display:flex;flex-direction:column;gap:6px;">
      <div>🏆 <strong>Série A:</strong> ${getClub(cA).name}</div>
      <div>🥇 <strong>Série B:</strong> ${getClub(cB).name}</div>
      <div>🥇 <strong>Série C:</strong> ${getClub(cC).name}</div>
      <div>🏆 <strong>Copa do Brasil:</strong> ${getClub(cCopa).name}</div>
      <div>⚽ <strong>Artilheiro:</strong> ${topScorer.name} (${topScorer.club}) — ${topScorer.goals} gols</div>
      <div>📊 <strong>Sua campanha:</strong> ${myPos}º na Série ${s.myDiv}</div>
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
  const downA = tblA.slice(16).map(x=>x.id), upB = tblB.slice(0,4).map(x=>x.id);
  const downB = tblB.slice(16).map(x=>x.id);
  const upC = [
    ...sortTable(sea.leagues.C.quad.g1.table).slice(0,2).map(x=>x.id),
    ...sortTable(sea.leagues.C.quad.g2.table).slice(0,2).map(x=>x.id)
  ];
  const downC = tblC.slice(16).map(x=>x.id), upD = [...s.divMap.D];

  s.divMap.A = [...tblA.slice(0,16).map(x=>x.id), ...upB];
  s.divMap.B = [...downA, ...tblB.slice(4,16).map(x=>x.id), ...upC];
  s.divMap.C = [...downB, ...tblC.slice(0,16).filter(x=>!upC.includes(x.id)).map(x=>x.id), ...upD];
  s.divMap.D = downC;

  // Evolução de jovens, declínio/aposentadoria de veteranos e contratos
  Object.entries(s.squads).forEach(([cid, sq]) => {
    for (let i = sq.length - 1; i >= 0; i--) {
      const p = sq[i];
      p.age++; p.contract = Math.max(1, p.contract - 1);
      if (p.age <= 23 && p.ovr < p.pot) { const g = 1 + Math.floor(Math.random()*3); p.ovr=Math.min(p.pot,p.ovr+g); p.atq+=g; p.mei+=g; p.def+=g; }
      else if (p.age >= 32) { p.ovr = Math.max(50, p.ovr - 2); p.fis = Math.max(40, p.fis - 3); }
      if (p.age >= 36 && sq.length > 17) sq.splice(i, 1);
    }
    while (sq.length < 18) sq.push(makePlayer(`reg_${Date.now()}_${Math.random()}`, 'MEI', getClub(cid).baseOvr - 4, true));
  });

  s.myClubId = chosenClubId;
  s.myDiv = s.divMap.A.includes(chosenClubId) ? 'A' : s.divMap.B.includes(chosenClubId) ? 'B' : 'C';
  addLedger(`Premiação de encerramento ${sea.year}`, s.myDiv==='A'?3000000:s.myDiv==='B'?1200000:500000);
  s.season = createSeasonData(s.divMap, s.squads, sea.year + 1);
  App.compView = s.myDiv;
  closeModal();
  CloudSync.save(s);
  showToast(`Temporada ${s.season.year} iniciada!`);
  seasonHooks.onRenderHub();
}

export {
  buildRoundRobin,
  initTable,
  sortTable,
  createSeasonData,
  App,
  createNewCareer,
  addLedger,
  getMyNextMatch,
  quickSim,
  applyTableResult,
  advanceCalendarAfterMyMatch,
  DILEMMAS,
  maybeTriggerBetweenRoundEvent,
  openEndOfSeasonModal,
  startNextSeason
};
