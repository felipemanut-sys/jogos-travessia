import { CloudSync, AudioFX } from './cloud-audio.js';
import {
  getClubBadgeSVG,
  showScreen,
  openModal,
  closeModal,
  showToast,
  preloadMatchAssets,
  getMesaImage,
  renderEventSealHTML,
  drawMesaFallback,
  drawButtonPlayer,
  drawBoxKeeper
} from './visual.js';
import {
  getClub,
  TRAITS,
  FORMATIONS,
  POSTURES,
  STYLES,
  DEFAULT_TACTICS,
  getTacticProfile,
  posCompat,
  calcTeamPower,
  clamp,
  fmtMoney
} from './clubs.js';
import {
  App,
  addLedger,
  calcMatchTicketRevenue,
  grantManagerXp,
  updateBoardConfidenceAfterMatch,
  openFiredModal,
  getClubTacticalProfile,
  resolveOnPitchRole,
  getMatchImportance,
  updateCareerRecordsAfterMatch,
  advanceCalendarAfterMyMatch,
  maybeTriggerBetweenRoundEvent,
  recordH2H,
  checkAchievements
} from './season.js';
import {
  renderSubModalHTML,
  renderTimelineMarkersHTML,
  renderStaffAlertsHTML
} from './ui.js';

const matchHooks = {
  onExit: () => { maybeTriggerBetweenRoundEvent(); }
};

export function registerMatchHooks(hooks = {}) {
  if (typeof hooks.onExit === 'function') matchHooks.onExit = hooks.onExit;
}

const POSTURE_LABELS = {
  retranca: 'Segurar Resultado',
  equilibrado: 'Equilibrado',
  pressao: 'Tudo ou Nada'
};

/* =====================================================================
   11. MOTOR DE PARTIDA 2D AO VIVO (FUTEBOL DE BOTÃO + CRISES + PÊNALTIS)
   ===================================================================== */
const MatchEngine = (() => {
  let st = null, raf = null, lastT = 0, crisisTimer = null, tipTimer = null;

  function fmtMin(m) {
    return m > 90 ? `90+${Math.floor(m - 90)}'` : `${String(Math.floor(m)).padStart(2, '0')}'`;
  }

  function horizPos(formKey, isHome, posture, tac = null) {
    const slots = FORMATIONS[formKey] || FORMATIONS['4-3-3'];
    const shPost = posture === 'pressao' ? 0.11 : posture === 'retranca' ? -0.11 : 0;
    const compress = posture === 'retranca' ? 0.86 : posture === 'pressao' ? 1.06 : 1;
    const shLine = tac && tac.lineHeight === 'alta' ? 0.05 : tac && tac.lineHeight === 'baixa' ? -0.05 : 0;
    const sh = shPost + shLine;
    return slots.map((s, i) => {
      let hx;
      if (i === 0) {
        hx = 0.045;
      } else {
        const base = (1 - s.y / 100) * compress;
        hx = Math.max(0.11, Math.min(0.88, base + sh));
      }
      let hy = s.x / 100;
      if (!isHome) { hx = 1 - hx; hy = 1 - hy; }
      return { x: hx, y: hy };
    });
  }

  function ensureLoop() {
    if (!st) return;
    if (!raf) {
      lastT = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }

  function spawnImpact(x, y, maxR = 26, color = 'rgba(255,255,255,0.85)') {
    if (!st) return;
    st.impacts.push({ x, y, r: 4, maxR, alpha: 0.92, color });
    if (st.impacts.length > 10) st.impacts.shift();
  }

  function addTimelineEvent(min, type, icon, label) {
    if (!st) return;
    st.timelineEvents.push({ min: Math.max(1, Math.floor(min)), type, icon, label });
  }

  function showEventSeal(type, subtitle = '', duration = 2.0) {
    const banner = document.getElementById('goalBanner');
    const host = document.getElementById('goalSealHost');
    if (!banner || !host) return;
    host.innerHTML = renderEventSealHTML(type, subtitle);
    banner.classList.add('show');
    if (st) st.bannerTimer = duration;
  }

  function closeSubModalDOM() {
    const m = document.getElementById('sub-modal');
    if (m) m.classList.add('hidden');
  }

  function openSubModalDOM(html) {
    const body = document.getElementById('subModalBody');
    const m = document.getElementById('sub-modal');
    if (body) body.innerHTML = html;
    if (m) m.classList.remove('hidden');
  }

  function start(ctx) {
    preloadMatchAssets();
    if (crisisTimer) { clearTimeout(crisisTimer); crisisTimer = null; }
    if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
    closeSubModalDOM();

    const s = App.save, m = ctx.match;
    const hClub = getClub(m.h), aClub = getClub(m.a);
    const userIsHome = m.h === s.myClubId;
    const hSq = s.squads[m.h].map(p => ({ ...p, yCard: false, red: false, subbedOut: false, injuredInMatch: false, offPitch: false }));
    const aSq = s.squads[m.a].map(p => ({ ...p, yCard: false, red: false, subbedOut: false, injuredInMatch: false, offPitch: false }));
    const defSpd = CloudSync.getSpeed() || 1;
    const aiClub = userIsHome ? aClub : hClub;
    const aiProf = getClubTacticalProfile(aiClub);

    st = {
      ctx, hClub, aClub, userIsHome, hSq, aSq,
      hForm: userIsHome ? s.formation : aiProf.formation,
      aForm: !userIsHome ? s.formation : aiProf.formation,
      hPost: userIsHome ? s.posture : aiProf.posture,
      aPost: !userIsHome ? s.posture : aiProf.posture,
      hStyle: userIsHome ? s.style : aiProf.style,
      aStyle: !userIsHome ? s.style : aiProf.style,
      hTac: userIsHome ? { ...DEFAULT_TACTICS, ...(s.tactics || {}) } : { ...DEFAULT_TACTICS },
      aTac: !userIsHome ? { ...DEFAULT_TACTICS, ...(s.tactics || {}) } : { ...DEFAULT_TACTICS },
      min: 0, acc: 0, extra: 2 + Math.floor(Math.random() * 3),
      period: '1º Tempo', speed: defSpd, _prevSpd: defSpd, _htPrevSpd: defSpd, _inSubs: false,
      htTalk: null,
      hg: 0, ag: 0, subs: 0,
      aiSubs: 0, aiLastSubMin: 0, aiPostureLog: '',
      possH: 1, possA: 1,
      shotsH: 0, shotsOnH: 0, shotsA: 0, shotsOnA: 0,
      cornersH: 0, cornersA: 0,
      foulsH: 0, foulsA: 0,
      redsH: 0, redsA: 0,
      homeEvents: [], awayEvents: [], userMatchScorers: {},
      timelineEvents: [],
      pendingSubs: [], subMobileTab: 'pitch', crisis: null, gkFixed: false,
      ball: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, team: 'h', idx: 6, fast: 0, rebound: null },
      ballTrail: [],
      impacts: [],
      netShake: { side: null, t: 0 },
      hNodes: [], aNodes: [], bannerTimer: 0
    };

    st.hNodes = horizPos(st.hForm, true, st.hPost, st.hTac).map((p, i) => ({ ...p, num: hSq[i].num }));
    st.aNodes = horizPos(st.aForm, false, st.aPost, st.aTac).map((p, i) => ({ ...p, num: aSq[i].num }));

    document.getElementById('sbHomeBadge').innerHTML = getClubBadgeSVG(hClub, 44);
    document.getElementById('sbAwayBadge').innerHTML = getClubBadgeSVG(aClub, 44);
    document.getElementById('sbHomeAbbr').textContent = hClub.name;
    document.getElementById('sbAwayAbbr').textContent = aClub.name;
    const hBar = document.getElementById('sbHomeBar');
    const aBar = document.getElementById('sbAwayBar');
    if (hBar) hBar.style.background = hClub.c1;
    if (aBar) aBar.style.background = aClub.c1;
    const extraLbl = document.getElementById('sbExtraLbl');
    if (extraLbl) extraLbl.textContent = `+${st.extra}'`;

    st.imp = getMatchImportance(s, ctx);
    document.getElementById('matchCompTag').textContent = st.imp.badge ? `${st.imp.badge} • ${ctx.label}` : ctx.label;
    document.getElementById('matchFeed').innerHTML = '';
    document.getElementById('halftimeBar').classList.add('hidden');
    document.getElementById('goalBanner').classList.remove('show');
    const td = document.getElementById('sbTimelineDetail');
    if (td) td.classList.add('hidden');
    showScreen('screenMatch');
    resize();
    updateUI();
    AudioFX.whistle(false);
    addFeed(0, '⚽', `Bola rolando em ${hClub.stadium}! ${hClub.name} × ${aClub.name}.`);
    if (st.imp.isClassic) addFeed(0, '🔥', `Clima quente de clássico regional! Estádio lotado e rivalidade à flor da pele!`);
    else if (st.imp.isDecisive) addFeed(0, '🏆', `Jogo decisivo! Cada lance vale muito nesta reta final!`);
    lastT = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function formatEvents(list) {
    if (!list.length) return '';
    return list.map(ev => {
      if (ev.type === 'goal') {
        return `<span class="sb-ev sb-ev-goal">⚽ ${ev.name} ${ev.min}'${ev.pen ? ' (P)' : ''}</span>`;
      }
      return `<span class="sb-ev sb-ev-red">🟥 ${ev.name} ${ev.min}'</span>`;
    }).join('');
  }

  function updateXrayBar(barId, valH, valA) {
    const hEl = document.getElementById(`${barId}HBar`);
    const aEl = document.getElementById(`${barId}ABar`);
    const total = valH + valA;
    const hp = total > 0 ? Math.round((valH / total) * 100) : 50;
    if (hEl) { hEl.style.width = `${hp}%`; hEl.style.background = st.hClub.c1; }
    if (aEl) { aEl.style.width = `${100 - hp}%`; aEl.style.background = st.aClub.c1; }
  }

  function updateUI() {
    if (!st) return;
    document.getElementById('sbScore').textContent = `${st.hg} × ${st.ag}`;
    document.getElementById('sbClock').textContent = `${fmtMin(st.min)} • ${st.period}`;

    const hEvEl = document.getElementById('sbHomeEvents');
    const aEvEl = document.getElementById('sbAwayEvents');
    if (hEvEl) hEvEl.innerHTML = formatEvents(st.homeEvents);
    if (aEvEl) aEvEl.innerHTML = formatEvents(st.awayEvents);

    // Linha de progresso dos 90 minutos + acréscimos
    const totalMax = 90 + st.extra;
    const regPct = Math.min(90, st.min) / totalMax * 100;
    const extPct = st.min > 90 ? (Math.min(st.min, totalMax) - 90) / totalMax * 100 : 0;
    const pFill = document.getElementById('sbProgressFill');
    const pExtra = document.getElementById('sbProgressExtra');
    if (pFill) pFill.style.width = `${regPct}%`;
    if (pExtra) pExtra.style.width = `${extPct}%`;
    const halfTick = document.getElementById('sbHalfTick');
    if (halfTick) halfTick.style.left = `${(45 / totalMax) * 100}%`;
    const n90Tick = document.getElementById('sb90Tick');
    if (n90Tick) n90Tick.style.left = `${(90 / totalMax) * 100}%`;
    const tmEl = document.getElementById('sbTimelineMarkers');
    if (tmEl) tmEl.innerHTML = renderTimelineMarkersHTML(st.timelineEvents, totalMax);

    // Raio-X da partida (4 barras comparativas)
    const totPoss = st.possH + st.possA;
    const hp = Math.round((st.possH / totPoss) * 100);
    document.getElementById('possH').textContent = `${hp}%`;
    document.getElementById('possA').textContent = `${100 - hp}%`;
    updateXrayBar('poss', st.possH, st.possA);

    const shHEl = document.getElementById('xrShotsH');
    const shAEl = document.getElementById('xrShotsA');
    if (shHEl) shHEl.textContent = `${st.shotsH} (${st.shotsOnH})`;
    if (shAEl) shAEl.textContent = `${st.shotsA} (${st.shotsOnA})`;
    updateXrayBar('xrShots', st.shotsH, st.shotsA);

    const coHEl = document.getElementById('xrCornersH');
    const coAEl = document.getElementById('xrCornersA');
    if (coHEl) coHEl.textContent = `${st.cornersH}`;
    if (coAEl) coAEl.textContent = `${st.cornersA}`;
    updateXrayBar('xrCorners', st.cornersH, st.cornersA);

    const foHEl = document.getElementById('xrFoulsH');
    const foAEl = document.getElementById('xrFoulsA');
    if (foHEl) foHEl.textContent = `${st.foulsH}`;
    if (foAEl) foAEl.textContent = `${st.foulsA}`;
    updateXrayBar('xrFouls', st.foulsH, st.foulsA);

    document.getElementById('subLbl').textContent = `${st.subs}/5`;

    const uPost = st.userIsHome ? st.hPost : st.aPost;
    const uStyle = st.userIsHome ? st.hStyle : st.aStyle;
    document.querySelectorAll('#speedGroup .seg-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.val) === st.speed));
    document.querySelectorAll('#quickPostureBar .qp-btn').forEach(b => b.classList.toggle('active', b.dataset.val === uPost));
    document.querySelectorAll('#liveStyleGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === uStyle));

    // Alertas da comissão técnica (energia < 40% ou pendurado com amarelo)
    const alertBar = document.getElementById('staffAlertsBar');
    if (alertBar) {
      const userSq = st.userIsHome ? st.hSq : st.aSq;
      const alertHtml = st.period !== 'Fim de Jogo' ? renderStaffAlertsHTML(userSq) : '';
      if (alertHtml) {
        alertBar.innerHTML = alertHtml;
        alertBar.classList.remove('hidden');
      } else {
        alertBar.classList.add('hidden');
      }
    }
  }

  function addFeed(min, icon, txt, cls = '') {
    const el = document.getElementById('matchFeed');
    const d = document.createElement('div');
    d.className = `feed-item ${cls}`.trim();
    d.innerHTML = `<span class="tabular feed-min">${fmtMin(min)}</span><span>${icon} ${txt}</span>`;
    el.prepend(d);
  }

  function runAiCoachMinute() {
    if (!st || st.period === 'Intervalo' || st.period === 'Fim de Jogo') return;
    const aiIsHome = !st.userIsHome;
    const aiClub = aiIsHome ? st.hClub : st.aClub;
    const aiSq = aiIsHome ? st.hSq : st.aSq;
    const aiNodes = aiIsHome ? st.hNodes : st.aNodes;
    const diff = aiIsHome ? (st.hg - st.ag) : (st.ag - st.hg);

    // 1. Mudança de postura tática conforme placar e minuto
    if (st.min >= 60 && diff < 0) {
      const curPost = aiIsHome ? st.hPost : st.aPost;
      if (curPost !== 'pressao') {
        if (aiIsHome) st.hPost = 'pressao'; else st.aPost = 'pressao';
        if (st.aiPostureLog !== 'pressao') {
          st.aiPostureLog = 'pressao';
          addFeed(st.min, '📋', `${aiClub.name} adianta o time e vai para a pressão!`);
        }
      }
      if (st.min >= 72) {
        if (aiIsHome) st.hStyle = 'aerea'; else st.aStyle = 'aerea';
      }
    } else if (st.min >= 75 && diff === 1) {
      const curPost = aiIsHome ? st.hPost : st.aPost;
      if (curPost !== 'retranca') {
        if (aiIsHome) { st.hPost = 'retranca'; st.hStyle = 'contra'; }
        else { st.aPost = 'retranca'; st.aStyle = 'contra'; }
        if (st.aiPostureLog !== 'retranca') {
          st.aiPostureLog = 'retranca';
          addFeed(st.min, '📋', `${aiClub.name} fecha a defesa para segurar a vitória!`);
        }
      }
    }

    // 2. Substituições reais da IA no 2º tempo (até 5, sem travar o relógio)
    if (st.min < 54 || st.min > 88 || st.aiSubs >= 5) return;
    if (st.min - st.aiLastSubMin < 6) return;

    // Prioridade: lesionado -> cansado (<64%) ou amarelado -> energia <76% após 68'
    let outIdx = -1;
    let worstScore = -999;
    for (let i = 1; i < 11; i++) {
      const p = aiSq[i];
      if (!p || p.red || p.subbedOut) continue;
      let urgency = 0;
      if (p.injury > 0) urgency = 1000;
      else if (p.energy < 64) urgency = 200 + (64 - p.energy);
      else if (p.yCard) urgency = 140 + (100 - p.energy);
      else if (st.min >= 68 && st.aiSubs < 3 && p.energy < 76) urgency = 80 + (76 - p.energy);
      if (urgency > worstScore) { worstScore = urgency; outIdx = i; }
    }
    if (outIdx < 1 || worstScore <= 0) return;

    const outP = aiSq[outIdx];
    const maxBench = Math.min(18, aiSq.length);
    let inIdx = -1;
    let bestScore = -1;
    for (let j = 11; j < maxBench; j++) {
      const cand = aiSq[j];
      if (!cand || cand.subbedOut || cand.red || cand.pos === 'GOL') continue;
      const comp = posCompat(cand.pos, outP.pos);
      if (comp < 0.65) continue;
      const score = comp * (cand.ovr + cand.energy * 0.15);
      if (score > bestScore) { bestScore = score; inIdx = j; }
    }
    if (inIdx < 11) return;

    const inP = aiSq[inIdx];
    aiSq[outIdx] = inP;
    aiSq[inIdx] = outP;
    outP.subbedOut = true;
    st.aiSubs++;
    st.aiLastSubMin = st.min;
    if (aiNodes[outIdx]) aiNodes[outIdx].num = inP.num;
    addFeed(st.min, '🔄', `${aiClub.name}: Entra ${inP.short}, sai ${outP.short}.`, 'sub');
    addTimelineEvent(st.min, 'sub', '🔄', `${aiClub.name}: Entra ${inP.short}, sai ${outP.short}`);
  }

  function simMinute() {
    runAiCoachMinute();
    const h11 = st.hSq.slice(0, 11), a11 = st.aSq.slice(0, 11);
    const tb = App.save && App.save.trainingBonus ? App.save.trainingBonus : null;
    const hProf = getTacticProfile(st.hPost, st.hStyle, st.hTac);
    const aProf = getTacticProfile(st.aPost, st.aStyle, st.aTac);
    const tacLvl = (App.save && App.save.manager && App.save.manager.skills && App.save.manager.skills.tatica) || 1;
    const hp = calcTeamPower(h11, st.hForm, st.hPost, st.hStyle, true, st.userIsHome ? tb : null, st.hTac, st.userIsHome ? tacLvl : 1);
    const ap = calcTeamPower(a11, st.aForm, st.aPost, st.aStyle, false, !st.userIsHome ? tb : null, st.aTac, !st.userIsHome ? tacLvl : 1);

    // Desgaste físico (respeitando traço Pulmão, instruções táticas e conversa no intervalo)
    const uTalk = st.period === '2º Tempo' ? st.htTalk : null;
    const talkFatH = (st.userIsHome && uTalk === 'raca') ? 1.12 : 1;
    const talkFatA = (!st.userIsHome && uTalk === 'raca') ? 1.12 : 1;
    const fatH = 0.27 * POSTURES[st.hPost].fat * hProf.fatMult * talkFatH;
    const fatA = 0.27 * POSTURES[st.aPost].fat * aProf.fatMult * talkFatA;
    h11.forEach((p, i) => { if (!p.red) p.energy = Math.max(12, p.energy - fatH * (i === 0 ? 0.3 : p.trait === 'pulmao' ? 0.7 : 1)); });
    a11.forEach((p, i) => { if (!p.red) p.energy = Math.max(12, p.energy - fatA * (i === 0 ? 0.3 : p.trait === 'pulmao' ? 0.7 : 1)); });

    const talkPossH = (st.userIsHome && uTalk === 'calma') ? 1.09 : 1;
    const talkPossA = (!st.userIsHome && uTalk === 'calma') ? 1.09 : 1;
    const hPossW = hp.mei * hProf.possMult * talkPossH;
    const aPossW = ap.mei * aProf.possMult * talkPossA;
    const homeBall = Math.random() < (hPossW / (hPossW + aPossW));
    if (homeBall) st.possH++; else st.possA++;
    st.ball.team = homeBall ? 'h' : 'a';
    st.ball.idx = 4 + Math.floor(Math.random() * 7);
    const prevBx = st.ball.x, prevBy = st.ball.y;
    st.ball.tx = homeBall ? (0.5 + Math.random() * 0.36) : (0.14 + Math.random() * 0.36);
    st.ball.ty = 0.16 + Math.random() * 0.68;
    // Palhetada leve em passes de meio-campo
    if (Math.random() < 0.45) spawnImpact(prevBx, prevBy, 18, 'rgba(255,255,255,0.55)');

    const avgTempo = (hProf.tempoMult + aProf.tempoMult) / 2;
    const atkThresh = 0.21 * avgTempo;
    const cardThresh = atkThresh + 0.035 * ((hProf.foulMult + aProf.foulMult) / 2);
    const roll = Math.random();
    if (roll < atkThresh) {
      // Lance de ataque
      const isUserAtt = homeBall === st.userIsHome;
      const attC = homeBall ? st.hClub : st.aClub, defC = homeBall ? st.aClub : st.hClub;
      const att11 = (homeBall ? h11 : a11).filter(p => !p.red && !p.offPitch);
      const def11 = (homeBall ? a11 : h11).filter(p => !p.red && !p.offPitch);
      const attP = homeBall ? hp : ap, defP = homeBall ? ap : hp;
      const attTac = homeBall ? st.hTac : st.aTac;
      const defProf = homeBall ? aProf : hProf;
      const keeper = (homeBall ? a11[0] : h11[0]);
      const keeperActive = keeper && !keeper.red && !keeper.offPitch ? keeper : null;
      const roles = (App.save && App.save.roles) || {};

      if (homeBall) st.shotsH++; else st.shotsA++;
      // Palhetada forte de finalização + rastro leve na bola
      spawnImpact(st.ball.x, st.ball.y, 28, 'rgba(253,224,71,0.88)');
      st.ball.fast = 0.55;
      st.ball.tx = homeBall ? 0.92 : 0.08; st.ball.ty = 0.36 + Math.random() * 0.28;

      const r2 = Math.random();
      const isPen = r2 < 0.025;
      const isSetPiece = !isPen && r2 < 0.08;

      // Prioridade real de batedores (com fallback seguro se não estiver em campo)
      let shooter = att11[Math.min(att11.length - 1, 5 + Math.floor(Math.random() * 6))] || att11[att11.length - 1];
      if (isUserAtt && isPen) {
        shooter = resolveOnPitchRole(att11, roles.penaltyId, 'penalty') || shooter;
      } else if (isUserAtt && isSetPiece) {
        shooter = resolveOnPitchRole(att11, roles.freeKickId, 'freeKick') || shooter;
      }

      let gProb = 0.15 + (attP.atq - defP.def) / 180;
      if (!keeperActive) gProb += 0.18; // Sem goleiro no gol
      else if (keeperActive.pos !== 'GOL') gProb += 0.08; // Jogador de linha improvisado no gol
      if (isPen) {
        gProb += isUserAtt ? (0.04 + Math.max(0, (shooter.atq - 65) / 400)) : 0.02;
      } else if (isSetPiece && isUserAtt) {
        gProb += 0.025 + Math.max(0, ((shooter.mei || 65) - 65) / 500);
      }
      if (isUserAtt && uTalk === 'raca') gProb += 0.035;
      else if (isUserAtt && uTalk === 'calma') gProb += 0.015;
      else if (isUserAtt && uTalk === 'elogio') gProb += 0.02;
      else if (!isUserAtt && uTalk === 'calma') gProb -= 0.025;

      const userDiff = st.userIsHome ? (st.hg - st.ag) : (st.ag - st.hg);
      if (userDiff < 0) {
        const user11 = st.userIsHome ? h11 : a11;
        const cap = resolveOnPitchRole(user11, roles.captainId, 'captain');
        if (cap && (cap.trait === 'lider' || (cap.age || 24) >= 27 || (cap.moral || 75) >= 80)) {
          if (isUserAtt) gProb += 0.02; else gProb -= 0.015;
        }
      }

      if (defProf.counterRisk > 0 && (attTac.passing === 'direto' || (homeBall ? st.hStyle : st.aStyle) === 'contra')) {
        gProb += defProf.counterRisk;
      }
      if (shooter.trait === 'matador') gProb += 0.04;
      if (shooter.trait === 'decisivo' && st.min >= 75) gProb += 0.05;
      if (keeperActive && keeperActive.trait === 'paredao') gProb -= 0.035;
      gProb = Math.max(0.06, Math.min(0.55, gProb));

      if (r2 < gProb) {
        if (homeBall) { st.hg++; st.shotsOnH++; st.homeEvents.push({ type: 'goal', name: shooter.short, min: Math.floor(st.min), pen: isPen }); }
        else { st.ag++; st.shotsOnA++; st.awayEvents.push({ type: 'goal', name: shooter.short, min: Math.floor(st.min), pen: isPen }); }
        if (isUserAtt && shooter && shooter.id) {
          if (!st.userMatchScorers) st.userMatchScorers = {};
          const prev = st.userMatchScorers[shooter.id];
          st.userMatchScorers[shooter.id] = { id: shooter.id, name: shooter.short, goals: (prev ? prev.goals : 0) + 1 };
        }
        st.ball.tx = homeBall ? 0.985 : 0.015; st.ball.ty = 0.44 + Math.random() * 0.12;
        st.ball.fast = 0.7;
        st.netShake = { side: homeBall ? 'right' : 'left', t: 0.75 };
        spawnImpact(st.ball.tx, st.ball.ty, 36, 'rgba(229,185,76,0.95)');
        shooter.goals++;
        shooter._mg = (shooter._mg || 0) + 1;
        let assister = att11.find(p => p !== shooter && (p.trait === 'maestro' || p.pos === 'MEI' || p.pos === 'PON'));
        if (isUserAtt && isSetPiece) {
          const fk = resolveOnPitchRole(att11, roles.freeKickId, 'freeKick');
          if (fk && fk !== shooter) assister = fk;
        }
        if (assister && !isPen && Math.random() < (isSetPiece && isUserAtt ? 0.85 : 0.72)) {
          assister.assists++;
          assister._ma = (assister._ma || 0) + 1;
        }
        const tInfo = shooter.trait && TRAITS[shooter.trait] ? TRAITS[shooter.trait] : null;
        const tTag = tInfo ? ` (${tInfo.icon} ${tInfo.name})` : '';
        const extraTxt = isPen ? 'de pênalti!' : isSetPiece ? 'em cobrança ensaiada!' : 'com categoria!';
        const hypeTxt = (st.imp && (st.imp.isClassic || st.imp.isDecisive)) ? ' EXPLODE A TORCIDA!' : '';
        addFeed(st.min, '⚽', `GOL DO ${attC.name}! ${shooter.short}${tTag} marca ${extraTxt}${hypeTxt}`, 'goal');
        addTimelineEvent(st.min, 'goal', '⚽', `Gol do ${attC.name}: ${shooter.short}${isPen ? ' (P)' : ''}`);
        showEventSeal('gol', `${attC.name} • ${shooter.short} (${Math.floor(st.min)}')`, 2.1);
        AudioFX.goal();
      } else if (r2 < gProb + 0.09) {
        if (homeBall) st.shotsOnH++; else st.shotsOnA++;
        // Quique firme na trave com rebote para a área
        const postX = homeBall ? 0.965 : 0.035;
        const postY = Math.random() < 0.5 ? 0.38 : 0.62;
        st.ball.tx = postX; st.ball.ty = postY;
        st.ball.fast = 0.65;
        st.ball.rebound = {
          tx: homeBall ? 0.78 : 0.22,
          ty: postY < 0.5 ? 0.28 : 0.72,
          delay: 0.16
        };
        spawnImpact(postX, postY, 32, 'rgba(255,255,255,0.95)');
        addFeed(st.min, '💥', `NA TRAVE! ${shooter.short} (${attC.name}) solta a bomba e carimba o poste!`, 'save');
        AudioFX.post();
      } else if (r2 < gProb + 0.36) {
        if (homeBall) st.shotsOnH++; else st.shotsOnA++;
        if (Math.random() < 0.38) {
          if (homeBall) st.cornersH++; else st.cornersA++;
        }
        spawnImpact(homeBall ? 0.93 : 0.07, st.ball.ty, 22, 'rgba(56,189,248,0.88)');
        const kTag = keeperActive && keeperActive.trait === 'paredao' ? ' (🧤 Paredão)' : '';
        addFeed(st.min, '🧤', `${keeperActive ? keeperActive.short : 'Goleiro'}${kTag} (${defC.name}) faz grande defesa no chute de ${shooter.short}!`, 'save');
      } else if (isSetPiece) {
        if (homeBall) st.cornersH++; else st.cornersA++;
        addFeed(st.min, '🚩', `Cobrança perigosa de ${shooter.short} (${attC.name}), mas a zaga afasta.`);
      } else {
        if (Math.random() < 0.25) {
          if (homeBall) st.cornersH++; else st.cornersA++;
        }
        addFeed(st.min, '🎯', `${shooter.short} (${attC.name}) finaliza forte, mas a bola sai por cima.`);
      }
    } else if (roll < cardThresh) {
      // Cartões (amarelo / 2º amarelo / vermelho direto)
      const isH = Math.random() < (hProf.foulMult / (hProf.foulMult + aProf.foulMult));
      if (isH) st.foulsH++; else st.foulsA++;
      const team11 = isH ? h11 : a11;
      const isUserTeam = isH === st.userIsHome;
      // Pequena chance de expulsão de goleiro (6%), demais lances em jogadores de linha
      const candList = team11.map((p, idx) => ({ p, idx })).filter(x => x.p && !x.p.red && !x.p.offPitch && (x.idx > 0 || Math.random() < 0.06));
      const pick = candList[Math.floor(Math.random() * candList.length)];
      const cl = isH ? st.hClub : st.aClub;
      if (pick) {
        const { p, idx: pIdx } = pick;
        if (p.yCard || Math.random() < 0.14) {
          p.red = true; p.susp = 1;
          if (isH) { st.redsH++; st.homeEvents.push({ type: 'red', name: p.short, min: Math.floor(st.min) }); }
          else { st.redsA++; st.awayEvents.push({ type: 'red', name: p.short, min: Math.floor(st.min) }); }
          addFeed(st.min, '🟥', `EXPULSO! ${p.short} (${cl.name}) recebe cartão vermelho e deixa o time com um a menos!`, 'card-r');
          addTimelineEvent(st.min, 'red', '🟥', `Expulsão (${cl.name}): ${p.short}`);
          showEventSeal('expulsao', `${cl.name} • ${p.short} (${Math.floor(st.min)}')`, 2.1);
          AudioFX.whistle(true);
          if (isUserTeam) {
            triggerCrisisPause({ type: 'red', playerIdx: pIdx, playerName: p.short, isGK: pIdx === 0 });
          }
        } else {
          p.yCard = true;
          addFeed(st.min, '🟨', `Cartão amarelo para ${p.short} (${cl.name}) por falta tática.`, 'card-y');
          addTimelineEvent(st.min, 'yellow', '🟨', `Amarelo (${cl.name}): ${p.short}`);
        }
      }
    } else if (roll < 0.253) {
      // Lesão em campo
      const isH = Math.random() < 0.5;
      const team11 = isH ? h11 : a11;
      const isUserTeam = isH === st.userIsHome;
      const candList = team11.map((p, idx) => ({ p, idx })).filter(x => x.p && !x.p.red && !x.p.offPitch && x.idx > 0);
      const pick = candList[Math.floor(Math.random() * candList.length)];
      const cl = isH ? st.hClub : st.aClub;
      if (pick) {
        const { p, idx: pIdx } = pick;
        p.injury = 4 + Math.floor(Math.random() * 15);
        p.energy = Math.max(12, p.energy - 35);
        p.injuredInMatch = true;
        addFeed(st.min, '🚑', `${p.short} (${cl.name}) sente lesão muscular e não pode continuar (~${p.injury} dias fora).`, 'card-r');
        addTimelineEvent(st.min, 'injury', '🚑', `Lesão (${cl.name}): ${p.short}`);
        showEventSeal('lesao', `${cl.name} • ${p.short} (${Math.floor(st.min)}')`, 2.1);
        if (isUserTeam) {
          AudioFX.whistle(true);
          triggerCrisisPause({ type: 'injury', playerIdx: pIdx, playerName: p.short });
        }
      }
    } else if (roll < 0.31) {
      if (Math.random() < 0.5) st.foulsH++; else st.foulsA++;
    } else if (roll < 0.345) {
      if (homeBall) st.cornersH++; else st.cornersA++;
    }
  }

  function triggerCrisisPause(crisisObj) {
    if (!st) return;
    st._prevSpd = st.speed > 0 ? st.speed : (st._prevSpd || CloudSync.getSpeed() || 1);
    st.speed = 0;
    st.acc = 0;
    st._inSubs = true;
    updateUI();
    if (crisisTimer) clearTimeout(crisisTimer);
    crisisTimer = setTimeout(() => {
      crisisTimer = null;
      if (st && st.period !== 'Fim de Jogo') {
        if (!st._fastSim) openSubs(crisisObj);
      }
    }, 550);
  }

  function loop(now) {
    if (!st) { raf = null; return; }
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;

    if (st.bannerTimer > 0) {
      st.bannerTimer -= dt;
      if (st.bannerTimer <= 0) document.getElementById('goalBanner').classList.remove('show');
    }

    if (st.netShake && st.netShake.t > 0) {
      st.netShake.t = Math.max(0, st.netShake.t - dt);
    }

    // Atualiza anéis de impacto da palhetada
    if (st.impacts && st.impacts.length) {
      for (let i = st.impacts.length - 1; i >= 0; i--) {
        const imp = st.impacts[i];
        imp.r += dt * (imp.maxR * 2.9);
        imp.alpha -= dt * 2.6;
        if (imp.alpha <= 0 || imp.r >= imp.maxR) st.impacts.splice(i, 1);
      }
    }

    if (st.speed > 0 && (st.period === '1º Tempo' || st.period === '2º Tempo')) {
      st.acc += dt * (1.7 * st.speed);
      while (st.acc >= 1 && st.speed > 0) {
        st.acc -= 1; st.min += 1;
        simMinute();
        if (st.speed === 0) break; // Crise pausou imediatamente
        if (st.period === '1º Tempo' && st.min >= 45) {
          st.min = 45; st.period = 'Intervalo';
          st._htPrevSpd = st.speed > 0 ? st.speed : (st._prevSpd || CloudSync.getSpeed() || 1);
          AudioFX.whistle(true);
          addFeed(45, '⏸', 'Fim do 1º tempo!');
          showEventSeal('intervalo', `${st.hClub.name} ${st.hg} × ${st.ag} ${st.aClub.name}`, 1.9);
          const htLbl = document.getElementById('htScoreLbl');
          if (htLbl) htLbl.textContent = `${st.hClub.name} ${st.hg} × ${st.ag} ${st.aClub.name}`;
          const htBar = document.getElementById('halftimeBar');
          if (htBar) htBar.classList.remove('hidden');
          break;
        }
        if (st.period === '2º Tempo' && st.min >= 90 + st.extra) {
          st.period = 'Fim de Jogo';
          AudioFX.whistle(true);
          endMatch();
          break;
        }
      }
      updateUI();
    }

    // Quique na trave (rebote firme após breve impacto)
    if (st.ball.rebound) {
      st.ball.rebound.delay -= dt;
      if (st.ball.rebound.delay <= 0) {
        st.ball.tx = st.ball.rebound.tx;
        st.ball.ty = st.ball.rebound.ty;
        st.ball.rebound = null;
      }
    }

    // Atualiza posições suaves (bola + rastro + botões + goleiro de caixinha deslizando)
    const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);
    const spd = st.speed === 0 ? 0.5 : (2.6 + st.speed * 0.7);
    const ballSpd = st.ball.fast > 0 ? spd * 3.1 : spd * 1.45;
    st.ball.x = lerp(st.ball.x, st.ball.tx, dt * ballSpd);
    st.ball.y = lerp(st.ball.y, st.ball.ty, dt * ballSpd);
    if (st.ball.fast > 0) {
      st.ball.fast = Math.max(0, st.ball.fast - dt);
      st.ballTrail.push({ x: st.ball.x, y: st.ball.y, a: 0.52 });
      if (st.ballTrail.length > 7) st.ballTrail.shift();
    } else if (st.ballTrail.length) {
      st.ballTrail.shift();
    }

    const hb = horizPos(st.hForm, true, st.hPost, st.hTac), ab = horizPos(st.aForm, false, st.aPost, st.aTac);
    const bx = (st.ball.x - 0.5) * 0.22, by = (st.ball.y - 0.5) * 0.14;
    const gkTargetY = clamp(st.ball.y * 100, 35, 65) / 100;
    const hGkClose = st.ball.x < 0.34 ? 0.068 : 0.042;
    const aGkClose = st.ball.x > 0.66 ? 0.932 : 0.958;

    st.hNodes.forEach((n, i) => {
      if (i === 0) {
        n.x = lerp(n.x, hGkClose, dt * spd * 1.4);
        n.y = lerp(n.y, gkTargetY, dt * spd * 2.1);
      } else {
        n.x = lerp(n.x, clamp((hb[i].x + bx) * 100, 8, 92) / 100, dt * spd);
        n.y = lerp(n.y, clamp((hb[i].y + by) * 100, 7, 93) / 100, dt * spd);
      }
      n.num = st.hSq[i].num;
    });
    st.aNodes.forEach((n, i) => {
      if (i === 0) {
        n.x = lerp(n.x, aGkClose, dt * spd * 1.4);
        n.y = lerp(n.y, gkTargetY, dt * spd * 2.1);
      } else {
        n.x = lerp(n.x, clamp((ab[i].x + bx) * 100, 8, 92) / 100, dt * spd);
        n.y = lerp(n.y, clamp((ab[i].y + by) * 100, 7, 93) / 100, dt * spd);
      }
      n.num = st.aSq[i].num;
    });

    draw();
    raf = requestAnimationFrame(loop);
  }

  function resize() {
    const c = document.getElementById('matchCanvas');
    if (!c) return;
    const r = c.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(300, Math.floor(r.width * dpr));
    c.height = Math.max(180, Math.floor(r.height * dpr));
  }

  function drawGoalNet(ctx, x, y, nw, nh, side) {
    const shaking = st && st.netShake && st.netShake.side === side && st.netShake.t > 0;
    const bulge = shaking ? Math.sin(st.netShake.t * 34) * nw * 0.42 : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = Math.max(1, nw * 0.08);
    ctx.beginPath();
    if (side === 'left') {
      ctx.moveTo(x + nw, y);
      ctx.quadraticCurveTo(x - bulge, y + nh / 2, x + nw, y + nh);
      ctx.lineTo(x, y + nh);
      ctx.lineTo(x, y);
    } else {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + nw + bulge, y + nh / 2, x, y + nh);
      ctx.lineTo(x + nw, y + nh);
      ctx.lineTo(x + nw, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    const c = document.getElementById('matchCanvas');
    if (!c || !st) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height;
    const padX = w * 0.042, padY = h * 0.068;
    const pw = w - padX * 2, ph = h - padY * 2;

    // 1. Mesa de futebol de botão (WebP leve + fallback nativo)
    const mesaImg = getMesaImage();
    if (mesaImg) {
      ctx.drawImage(mesaImg, 0, 0, w, h);
    } else {
      drawMesaFallback(ctx, w, h, padX, padY, pw, ph);
    }

    // 2. Redes dos gols com balanço visual no gol
    const goalY = padY + ph * 0.35;
    const goalH = ph * 0.30;
    const netW = Math.max(8, padX * 0.56);
    drawGoalNet(ctx, padX - netW, goalY, netW, goalH, 'left');
    drawGoalNet(ctx, w - padX, goalY, netW, goalH, 'right');

    // 3. Anéis de impacto (palhetada / chute / trave)
    if (st.impacts && st.impacts.length) {
      st.impacts.forEach(imp => {
        const ix = padX + imp.x * pw;
        const iy = padY + imp.y * ph;
        ctx.save();
        ctx.globalAlpha = Math.max(0, imp.alpha);
        ctx.beginPath();
        ctx.arc(ix, iy, imp.r, 0, Math.PI * 2);
        ctx.strokeStyle = imp.color;
        ctx.lineWidth = Math.max(1.5, w * 0.0028);
        ctx.stroke();
        ctx.restore();
      });
    }

    // 4. Botões de acrílico + Goleiro de caixinha (zero shadowBlur)
    const rad = Math.max(8.5, Math.min(w, h) * 0.031);
    const drawTeam = (nodes, sq, club, isUserTeam) => {
      nodes.forEach((n, i) => {
        const pl = sq[i];
        if (pl && (pl.red || pl.offPitch)) return;
        const x = padX + n.x * pw, y = padY + n.y * ph;
        const num = pl ? pl.num : n.num;
        const isYel = Boolean(pl && pl.yCard);
        const ene = pl ? pl.energy : null;
        if (i === 0) {
          drawBoxKeeper(ctx, x, y, rad, club.c1, club.c2, num, isYel, isUserTeam, ene);
        } else {
          drawButtonPlayer(ctx, x, y, rad, club.c1, club.c2, num, isYel, isUserTeam, ene);
        }
      });
    };
    drawTeam(st.hNodes, st.hSq, st.hClub, st.userIsHome);
    drawTeam(st.aNodes, st.aSq, st.aClub, !st.userIsHome);

    // 5. Rastro leve da bola em chutes fortes
    const br = Math.max(4, rad * 0.42);
    if (st.ballTrail && st.ballTrail.length) {
      st.ballTrail.forEach((pt, idx) => {
        const frac = (idx + 1) / st.ballTrail.length;
        ctx.beginPath();
        ctx.arc(padX + pt.x * pw, padY + pt.y * ph, br * (0.45 + frac * 0.45), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(frac * 0.34).toFixed(2)})`;
        ctx.fill();
      });
    }

    // 6. Bola (pastilha clássica de futebol de botão)
    const bx = padX + st.ball.x * pw, by = padY + st.ball.y * ph;
    ctx.beginPath();
    ctx.arc(bx + 1, by + 1.5, br, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, br * 0.28);
    ctx.strokeStyle = '#071a12';
    ctx.stroke();
  }

  function endMatch() {
    // Disputa de pênaltis na Copa do Brasil em caso de empate
    if (st.ctx.type === 'COPA' && st.hg === st.ag) {
      runPenaltyShootout();
      return;
    }
    finalizePostMatch(null, null);
  }

  function runPenaltyShootout() {
    const log = [];
    const user11 = st.userIsHome ? st.hSq.slice(0, 11) : st.aSq.slice(0, 11);
    const roles = (App.save && App.save.roles) || {};
    const penTaker = resolveOnPitchRole(user11, roles.penaltyId, 'penalty');
    const takerProb = penTaker ? Math.min(0.92, 0.72 + Math.max(0, (penTaker.atq - 65) / 160)) : 0.76;

    let ph = 0, pa = 0;
    for (let i = 1; i <= 5; i++) {
      const gh = Math.random() < (i === 1 && st.userIsHome ? takerProb : 0.76);
      const ga = Math.random() < (i === 1 && !st.userIsHome ? takerProb : 0.76);
      if (gh) ph++; if (ga) pa++;
      const tag = (i === 1 && penTaker) ? ` (${penTaker.short})` : '';
      log.push(`Cobrança ${i}${tag}: ${st.hClub.name} ${gh ? '⚽' : '❌'} × ${ga ? '⚽' : '❌'} ${st.aClub.name}`);
    }
    let alt = 6;
    while (ph === pa && alt < 12) {
      const gh = Math.random() < 0.74, ga = Math.random() < 0.74;
      if (gh) ph++; if (ga) pa++;
      log.push(`Alternada ${alt++}: ${st.hClub.name} ${gh ? '⚽' : '❌'} × ${ga ? '⚽' : '❌'} ${st.aClub.name}`);
    }
    if (ph === pa) ph++;
    openModal(`
      <span class="kicker">⚡ Disputa de Pênaltis • Copa do Brasil</span>
      <h3 style="text-align:center;font-size:1.5rem;margin:8px 0;">${st.hClub.name} ${ph} × ${pa} ${st.aClub.name}</h3>
      <div class="card" style="background:var(--bg-2);font-size:0.8rem;display:flex;flex-direction:column;gap:4px;margin-bottom:14px;">
        ${log.map(l => `<div>${l}</div>`).join('')}
      </div>
      <button class="btn btn-primary" style="width:100%;" data-action="pen-done" data-ph="${ph}" data-pa="${pa}">Ver Resumo da Partida</button>
    `);
  }

  function finalizePostMatch(penH, penA) {
    const s = App.save;
    const syncBack = (cid, playedSq) => {
      const idxMap = new Map(playedSq.map((p, idx) => [p.id, { x: p, idx }]));
      s.squads[cid].forEach(p => {
        const entry = idxMap.get(p.id);
        if (!entry) return;
        const { x, idx } = entry;
        if (idx < 11 || x.subbedOut) p.games = (Number(p.games) || 0) + 1;
        if (x.yCard && !x.red) p.yellows = (Number(p.yellows) || 0) + 1;
        if (x.red) p.yellows = 0;
        p.goals = x.goals; p.assists = x.assists; p.energy = Math.round(x.energy);
        if (x.susp) p.susp = Math.max(p.susp, x.susp);
        if (x.injury) p.injury = Math.max(p.injury, x.injury);
      });
    };
    syncBack(st.hClub.id, st.hSq);
    syncBack(st.aClub.id, st.aSq);

    const myG = st.userIsHome ? st.hg : st.ag, oppG = st.userIsHome ? st.ag : st.hg;
    const win = myG > oppG || (myG === oppG && penH !== null && ((st.userIsHome && penH > penA) || (!st.userIsHome && penA > penH)));
    const draw = myG === oppG && penH === null;

    const myClub = st.userIsHome ? st.hClub : st.aClub;
    const oppClub = st.userIsHome ? st.aClub : st.hClub;
    const gestaoLvl = (s.manager && s.manager.skills && s.manager.skills.gestao) || 1;
    const mySqMain = s.squads[s.myClubId] || [];

    const imp = st.imp || { isClassic: false, isDecisive: false, ticketMult: 1, xpBonus: 0, boardMult: 1 };
    const isBig = imp.isClassic || imp.isDecisive;

    s.career.games++;
    let xpGain = 0;
    let bonusHtml = '';
    if (win) {
      s.career.wins++; s.career.streak++; s.career.bestStreak = Math.max(s.career.bestStreak, s.career.streak);
      s.career.rep = Math.min(99, s.career.rep + (isBig ? 2 : 1));
      s.fansSupport = Math.min(100, s.fansSupport + (isBig ? 5 : 3));
      const mGain = (gestaoLvl >= 2 ? 2 : 1) + (isBig ? 2 : 0);
      mySqMain.forEach(p => { p.moral = Math.min(100, (p.moral || 75) + mGain); });
      if (myG - oppG > s.career.biggestWin.diff) s.career.biggestWin = { diff: myG - oppG, txt: `${st.hClub.name} ${st.hg}×${st.ag} ${st.aClub.name}` };

      xpGain = 25 + (imp.xpBonus || 0);
      if (!st.userIsHome) xpGain += 10;
      if (oppClub.baseOvr > myClub.baseOvr) xpGain += 15;
      if (st.ctx.type === 'COPA') xpGain += 15;

      if (s.finance && s.finance.sponsor && s.finance.sponsor.winBonus > 0) {
        const wb = s.finance.sponsor.winBonus;
        addLedger(`Bônus vitória (${s.finance.sponsor.name})`, wb);
        bonusHtml += `<div style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(229,185,76,0.14);font-size:0.78rem;">💼 Bônus patrocínio: <strong style="color:var(--gold);">+${fmtMoney(wb)}</strong></div>`;
      }
    } else if (draw) {
      s.career.draws++; s.career.streak = 0;
      if (!st.userIsHome && oppClub.baseOvr > myClub.baseOvr) xpGain = 10;
    } else {
      s.career.losses++; s.career.streak = 0;
      const drop = Math.max(1, (isBig ? 5 : 3) - Math.floor((gestaoLvl - 1) / 2));
      s.fansSupport = Math.max(20, s.fansSupport - drop);
      if (isBig) mySqMain.forEach(p => { p.moral = Math.max(30, (p.moral || 75) - 3); });
    }

    let xpHtml = '';
    if (xpGain > 0) {
      const xpRes = grantManagerXp(s, xpGain, isBig ? 'Clássico / Decisivo' : 'Partida');
      xpHtml = `<div style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(56,189,248,0.14);font-size:0.78rem;">🏅 Técnico: <strong>+${xpGain} XP</strong>${xpRes.leveledUp ? ` • <strong style="color:var(--gold);">Subiu para o Nível ${xpRes.newLevel}! (+${xpRes.gainedPoints} pt)</strong>` : ''}</div>`;
    }

    let ticketHtml = '';
    let homeFans = 0, homeRev = 0;
    if (st.userIsHome) {
      const tk = calcMatchTicketRevenue(s, st.hClub, oppClub, imp.ticketMult || 1);
      homeFans = tk.fans; homeRev = tk.rev;
      addLedger(`Bilheteria (${homeFans.toLocaleString('pt-BR')} torc.)`, homeRev);
      ticketHtml = `<div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:rgba(16,185,129,0.14);font-size:0.8rem;">🎟️ Público: <strong>${homeFans.toLocaleString('pt-BR')}</strong> • Renda: <strong style="color:var(--gold);">${fmtMoney(homeRev)}</strong></div>`;
    }

    const others = advanceCalendarAfterMyMatch(st.ctx, { hg: st.hg, ag: st.ag, penH, penA });
    updateBoardConfidenceAfterMatch(s, st.ctx, win, draw, st.userIsHome, imp);
    recordH2H(s, oppClub.id, myG, oppG);
    updateCareerRecordsAfterMatch(s, {
      myClub, oppClub, myG, oppG, win, draw,
      isHome: st.userIsHome, fans: homeFans, rev: homeRev,
      matchScorers: Object.values(st.userMatchScorers || {}),
      year: s.season.year
    });
    const newAchs = checkAchievements(s, { myG, oppG, win, draw });
    const achHtml = newAchs.length ? newAchs.map(a =>
      `<div style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(229,185,76,0.18);border:1px solid rgba(229,185,76,0.45);font-size:0.78rem;">🎖️ <strong>Conquista:</strong> ${a.icon} ${a.name} (+50 XP)</div>`
    ).join('') : '';
    const pressHtml = `
      <div class="post-press-box" id="postPressBox">
        <div class="kicker" style="margin-bottom:6px;">🎙️ Coletiva Pós-Jogo (1 clique)</div>
        <div class="post-press-btns">
          <button type="button" class="btn btn-secondary btn-sm" data-action="post-press" data-val="praise">👏 Elogiar grupo</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="post-press" data-val="focus">🔥 Cobrar foco</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="post-press" data-val="fans">🏟️ Valorizar torcida</button>
        </div>
      </div>`;
    CloudSync.save(s);
    const tot = st.possH + st.possA, hp = Math.round(st.possH / tot * 100);

    // Notas individuais (0-10) e Craque do Jogo (MVP)
    const ratePlayer = (p, isWinner, isDraw, conceded) => {
      let r = 6.0 + ((p.ovr || 70) - 68) * 0.035;
      if (isWinner) r += 0.5;
      else if (!isDraw) r -= 0.4;
      r += (p._mg || 0) * 1.15;
      r += (p._ma || 0) * 0.75;
      if (p.pos === 'GOL' || p.pos === 'ZAG' || p.pos === 'LAT') {
        if (conceded === 0) r += 0.65;
        else if (conceded >= 3) r -= 0.55;
      }
      if (p.yCard) r -= 0.35;
      if (p.red) r -= 1.6;
      r += ((p.energy || 70) - 65) * 0.008;
      return Math.max(3.5, Math.min(10, Math.round(r * 10) / 10));
    };

    const hWon = st.hg > st.ag || (st.hg === st.ag && penH !== null && penH > penA);
    const aWon = st.ag > st.hg || (st.hg === st.ag && penH !== null && penA > penH);
    const isDrw = st.hg === st.ag && penH === null;

    const collectRatings = (sq, club, won, drw, conc) =>
      sq.filter((p, idx) => idx < 11 || p.subbedOut).map(p => ({
        name: p.name || p.short,
        pos: p.pos,
        clubName: club.name,
        isMine: club.id === s.myClubId,
        g: p._mg || 0,
        a: p._ma || 0,
        red: !!p.red,
        yCard: !!p.yCard,
        rating: ratePlayer(p, won, drw, conc)
      }));

    const hRated = collectRatings(st.hSq, st.hClub, hWon, isDrw, st.ag);
    const aRated = collectRatings(st.aSq, st.aClub, aWon, isDrw, st.hg);
    const myRated = (st.userIsHome ? hRated : aRated).sort((a, b) => b.rating - a.rating);
    const mvp = [...hRated, ...aRated].sort((a, b) => b.rating - a.rating)[0];
    const mvpHtml = mvp ? `
      <div class="pm-mvp-box">
        <span>⭐ <strong>Craque do Jogo:</strong> ${mvp.name} (${mvp.pos} • ${mvp.clubName})${mvp.g ? ` • ${mvp.g}G` : ''}${mvp.a ? ` ${mvp.a}A` : ''}</span>
        <strong class="pm-rate hi tabular">${mvp.rating.toFixed(1)}</strong>
      </div>` : '';
    const ratingsHtml = myRated.length ? `
      <div class="pm-ratings-card">
        <div class="kicker" style="margin-bottom:6px;">📊 Notas do Elenco</div>
        <div class="pm-ratings-grid tabular">
          ${myRated.map(p => {
            const cls = p.rating >= 7.5 ? 'hi' : p.rating < 6.0 ? 'lo' : 'mid';
            const tags = `${p.g ? ` ⚽${p.g > 1 ? p.g : ''}` : ''}${p.a ? ` 👟${p.a > 1 ? p.a : ''}` : ''}${p.red ? ' 🟥' : p.yCard ? ' 🟨' : ''}`;
            return `<div class="pm-rate-row">
              <span class="pos-b pos-${p.pos}">${p.pos}</span>
              <span class="pm-r-name">${p.name}${tags}</span>
              <strong class="pm-rate ${cls}">${p.rating.toFixed(1)}</strong>
            </div>`;
          }).join('')}
        </div>
      </div>` : '';

    openModal(`
      <div style="text-align:center;">
        <span class="kicker">Fim de Jogo • ${st.ctx.label}</span>
        <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin:12px 0;">
          <div>${getClubBadgeSVG(st.hClub, 48)}<div style="font-weight:800;font-size:0.8rem;">${st.hClub.name}</div></div>
          <div class="tabular" style="font-size:2.1rem;font-weight:900;">${st.hg} × ${st.ag}</div>
          <div>${getClubBadgeSVG(st.aClub, 48)}<div style="font-weight:800;font-size:0.8rem;">${st.aClub.name}</div></div>
        </div>
        ${penH !== null ? `<div style="font-size:0.82rem;color:var(--gold);font-weight:800;margin-bottom:8px;">Pênaltis: ${penH} × ${penA}</div>` : ''}
      </div>
      <div class="card tabular" style="background:var(--bg-2);font-size:0.82rem;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;justify-content:space-between;"><strong>${hp}%</strong><span style="color:var(--muted);">Posse de Bola</span><strong>${100 - hp}%</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.shotsH} (${st.shotsOnH})</strong><span style="color:var(--muted);">Finalizações (no gol)</span><strong>${st.shotsA} (${st.shotsOnA})</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.cornersH}</strong><span style="color:var(--muted);">Escanteios</span><strong>${st.cornersA}</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.foulsH}</strong><span style="color:var(--muted);">Faltas</span><strong>${st.foulsA}</strong></div>
      </div>
      ${mvpHtml}${ratingsHtml}
      ${pressHtml}
      ${ticketHtml}${bonusHtml}${xpHtml}${achHtml}
      ${others.length ? `<div style="margin-top:10px;font-size:0.75rem;color:var(--muted);"><strong>Outros resultados:</strong> ${others.join(' • ')}</div>` : ''}
      <button class="btn btn-primary" style="width:100%;margin-top:14px;" data-action="ft-done">Continuar Temporada</button>
    `);
  }

  function renderSubsModal() {
    if (!st) return;
    const sq = st.userIsHome ? st.hSq : st.aSq;
    const form = st.userIsHome ? st.hForm : st.aForm;
    openSubModalDOM(renderSubModalHTML({
      sq,
      form,
      subsUsed: st.subs,
      maxSubs: 5,
      pendingSubs: st.pendingSubs,
      selectedOut: App._subOut,
      mobileTab: st.subMobileTab,
      crisis: st.crisis,
      gkFixed: st.gkFixed
    }));
  }

  function openSubs(crisisObj = null) {
    if (!st || st.period === 'Fim de Jogo') return;
    if (!st._inSubs) {
      st._prevSpd = st.speed > 0 ? st.speed : (st._prevSpd || CloudSync.getSpeed() || 1);
      st._inSubs = true;
    }
    st.speed = 0;
    st.acc = 0;
    st.pendingSubs = [];
    st.crisis = crisisObj || null;
    st.gkFixed = false;
    if (crisisObj && crisisObj.type === 'injury') {
      App._subOut = crisisObj.playerIdx;
      st.subMobileTab = 'bench';
    } else {
      App._subOut = null;
      st.subMobileTab = 'pitch';
    }
    App._subIn = null;
    updateUI();
    renderSubsModal();
  }

  function resumeAfterSubs() {
    App._subOut = null;
    App._subIn = null;
    closeSubModalDOM();
    if (!st) return;
    st.pendingSubs = [];
    st.crisis = null;
    st.gkFixed = false;
    st._inSubs = false;
    if (st.period !== 'Intervalo' && st.period !== 'Fim de Jogo') {
      st.speed = st._prevSpd || CloudSync.getSpeed() || 1;
    }
    lastT = performance.now();
    updateUI();
    draw();
    ensureLoop();
  }

  return {
    start, resize,
    isActive: () => !!(st && st.period !== 'Fim de Jogo' && !st._inSubs),
    togglePause: () => {
      if (!st || st.period === 'Fim de Jogo' || st.period === 'Intervalo' || st._inSubs) return;
      if (st.speed > 0) {
        st._prevSpd = st.speed;
        st.speed = 0;
      } else {
        st.speed = st._prevSpd || CloudSync.getSpeed() || 1;
      }
      updateUI();
      ensureLoop();
    },
    simulateToEnd: () => {
      if (!st || st.period === 'Fim de Jogo') return;
      st._fastSim = true;
      st._inSubs = false;
      closeSubModalDOM();
      const htBar = document.getElementById('halftimeBar');
      if (htBar) htBar.classList.add('hidden');
      if (st.period === 'Intervalo') st.period = '2º Tempo';
      const endMin = 90 + (st.extra || 3);
      while (st.min < endMin) {
        st.min += 1;
        if (st.period === '1º Tempo' && st.min >= 45) {
          st.period = '2º Tempo';
        }
        simMinute();
      }
      st.period = 'Fim de Jogo';
      st.speed = 0;
      st._fastSim = false;
      updateUI();
      endMatch();
    },
    setSpeed: v => {
      if (!st) return;
      st.speed = v;
      if (v > 0 && !st._inSubs) st._prevSpd = v;
      updateUI();
      ensureLoop();
    },
    setPosture: v => {
      if (!st) return;
      if (st.userIsHome) st.hPost = v; else st.aPost = v;
      App.save.posture = v;
      updateUI();
      addFeed(st.min, '📋', `Postura alterada para ${POSTURE_LABELS[v] || POSTURES[v].lbl}.`);
    },
    setStyle: v => {
      if (!st) return;
      if (st.userIsHome) st.hStyle = v; else st.aStyle = v;
      App.save.style = v;
      updateUI();
      addFeed(st.min, '📋', `Estilo alterado para ${STYLES[v].lbl}.`);
    },
    showTimelineTip: tip => {
      const el = document.getElementById('sbTimelineDetail');
      if (!el || !tip) return;
      el.textContent = tip;
      el.classList.remove('hidden');
      if (tipTimer) clearTimeout(tipTimer);
      tipTimer = setTimeout(() => { el.classList.add('hidden'); }, 3500);
    },
    halftimeTalk: (choice = 'skip') => {
      if (!st) return;
      const user11 = st.userIsHome ? st.hSq.slice(0, 11) : st.aSq.slice(0, 11);
      if (choice === 'raca') {
        st.htTalk = 'raca';
        addFeed(45, '🗣️', 'Intervalo: Técnico cobra mais raça e intensidade do elenco!');
      } else if (choice === 'calma') {
        st.htTalk = 'calma';
        addFeed(45, '🗣️', 'Intervalo: Técnico pede calma, posse de bola e organização defensiva!');
      } else if (choice === 'elogio') {
        st.htTalk = 'elogio';
        user11.forEach(p => { if (p && !p.red && !p.offPitch) p.energy = Math.min(100, Math.round(p.energy + 5)); });
        addFeed(45, '🗣️', 'Intervalo: Técnico elogia o grupo e renova o fôlego dos titulares (+5% energia)!');
      } else {
        st.htTalk = null;
      }

      st.period = '2º Tempo';
      st.speed = st._htPrevSpd || st._prevSpd || CloudSync.getSpeed() || 1;
      const htBar = document.getElementById('halftimeBar');
      if (htBar) htBar.classList.add('hidden');
      AudioFX.whistle(false);
      addFeed(45, '⚽', 'Começa o 2º tempo!');
      lastT = performance.now();
      updateUI();
      ensureLoop();
    },
    resume2H: () => {
      if (MatchEngine && typeof MatchEngine.halftimeTalk === 'function') {
        MatchEngine.halftimeTalk('skip');
      }
    },
    openSubs: () => openSubs(null),
    setSubTab: tab => {
      if (!st) return;
      st.subMobileTab = tab === 'bench' ? 'bench' : 'pitch';
      renderSubsModal();
    },
    pickSubOut: i => {
      if (!st) return;
      const idx = Number(i);
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const p = sq[idx];
      if (!p || idx < 0 || idx >= 11 || p.red || p.offPitch) return;
      // Se já estava na fila, remove da fila para permitir nova escolha
      const existing = st.pendingSubs.findIndex(x => x.outIdx === idx);
      if (existing >= 0) {
        const rem = st.pendingSubs.splice(existing, 1)[0];
        if (rem && rem.forGk) st.gkFixed = false;
      }
      App._subOut = idx;
      st.subMobileTab = 'bench';
      renderSubsModal();
    },
    pickSubIn: i => {
      if (!st) return;
      const idx = Number(i);
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const inP = sq[idx];
      if (!inP || idx < 11 || inP.subbedOut || inP.red) return;

      // Clicar novamente num reserva já enfileirado remove a troca pendente
      const existing = st.pendingSubs.findIndex(x => x.inIdx === idx);
      if (existing >= 0) {
        const rem = st.pendingSubs.splice(existing, 1)[0];
        if (rem && rem.forGk) st.gkFixed = false;
        renderSubsModal();
        return;
      }

      if (st.subs + st.pendingSubs.length >= 5) {
        showToast('Limite de 5 substituições atingido.');
        return;
      }

      const isGkCrisis = Boolean(st.crisis && st.crisis.type === 'red' && st.crisis.isGK && !st.gkFixed);
      if (App._subOut === null) {
        if (isGkCrisis) {
          showToast('Escolha um titular de linha para sair e colocar o goleiro.');
          st.subMobileTab = 'pitch';
          renderSubsModal();
        } else {
          showToast('Selecione primeiro o titular que vai sair.');
          st.subMobileTab = 'pitch';
          renderSubsModal();
        }
        return;
      }

      const outIdx = App._subOut;
      // Substitui troca anterior do mesmo titular, se houver
      const prevOut = st.pendingSubs.findIndex(x => x.outIdx === outIdx);
      if (prevOut >= 0) st.pendingSubs.splice(prevOut, 1);

      const forGk = Boolean(isGkCrisis && outIdx > 0);
      st.pendingSubs.push({ outIdx, inIdx: idx, forGk });
      if (forGk) st.gkFixed = true;
      App._subOut = null;
      st.subMobileTab = 'pitch';
      renderSubsModal();
    },
    removePendingSub: k => {
      if (!st) return;
      const idx = Number(k);
      if (idx >= 0 && idx < st.pendingSubs.length) {
        const rem = st.pendingSubs.splice(idx, 1)[0];
        if (rem && rem.forGk) st.gkFixed = false;
        renderSubsModal();
      }
    },
    improviseGk: i => {
      if (!st || !st.crisis || !st.crisis.isGK) return;
      const idx = Number(i);
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const nodes = st.userIsHome ? st.hNodes : st.aNodes;
      if (idx < 1 || idx >= 11 || !sq[idx] || sq[idx].red || sq[idx].offPitch) return;
      const tmp = sq[0];
      sq[0] = sq[idx];
      sq[idx] = tmp;
      if (nodes[0]) nodes[0].num = sq[0].num;
      if (nodes[idx]) nodes[idx].num = sq[idx].num;
      st.gkFixed = true;
      // Remove qualquer troca pendente envolvendo o índice improvisado
      st.pendingSubs = st.pendingSubs.filter(x => x.outIdx !== idx && !x.forGk);
      addFeed(st.min, '🧤', `${sq[0].short} vai improvisado para o gol após a expulsão!`, 'sub');
      renderSubsModal();
    },
    confirmSubsBatch: () => {
      if (!st) return;
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const nodes = st.userIsHome ? st.hNodes : st.aNodes;
      const myAbbr = (st.userIsHome ? st.hClub : st.aClub).name;

      if (st.crisis && st.crisis.type === 'red' && st.crisis.isGK && !st.gkFixed) {
        showToast('Coloque um goleiro reserva ou improvise um titular no gol antes de voltar.');
        return;
      }
      if (st.crisis && st.crisis.type === 'injury') {
        const hasSwap = st.pendingSubs.some(x => x.outIdx === st.crisis.playerIdx);
        if (!hasSwap) {
          showToast('Substitua o jogador lesionado para voltar ao jogo.');
          return;
        }
      }

      st.pendingSubs.forEach(item => {
        if (st.subs >= 5) return;
        const { outIdx, inIdx, forGk } = item;
        const outP = sq[outIdx], inP = sq[inIdx];
        if (!outP || !inP || outIdx < 0 || outIdx >= 11 || inIdx < 11 || inP.subbedOut) return;

        if (forGk && sq[0] && sq[0].red) {
          const expelledGk = sq[0];
          sq[0] = inP;
          sq[outIdx] = expelledGk;
          sq[inIdx] = outP;
          outP.subbedOut = true;
          outP.injuredInMatch = false;
          st.subs++;
          if (nodes[0]) nodes[0].num = inP.num;
          addFeed(st.min, '🔄', `Entra ${inP.short} (🧤 Gol), sai ${outP.short}.`, 'sub');
          addTimelineEvent(st.min, 'sub', '🔄', `${myAbbr}: Entra ${inP.short} (Gol), sai ${outP.short}`);
        } else {
          sq[outIdx] = inP;
          sq[inIdx] = outP;
          outP.subbedOut = true;
          outP.injuredInMatch = false;
          st.subs++;
          if (nodes[outIdx]) nodes[outIdx].num = inP.num;
          addFeed(st.min, '🔄', `Entra ${inP.short}, sai ${outP.short}.`, 'sub');
          addTimelineEvent(st.min, 'sub', '🔄', `${myAbbr}: Entra ${inP.short}, sai ${outP.short}`);
        }
      });

      resumeAfterSubs();
    },
    continueWithTen: () => {
      if (!st || !st.crisis || st.crisis.type !== 'injury') return;
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const p = sq[st.crisis.playerIdx];
      if (p) {
        p.offPitch = true;
        p.injuredInMatch = false;
      }
      const myAbbr = (st.userIsHome ? st.hClub : st.aClub).name;
      addFeed(st.min, '⚠️', `${myAbbr} sem substituições disponíveis: segue com 10 jogadores em campo!`, 'card-r');
      resumeAfterSubs();
    },
    confirmSub: () => MatchEngine.confirmSubsBatch(),
    closeSubs: () => {
      if (st && st.crisis && (st.crisis.type === 'injury' || (st.crisis.type === 'red' && st.crisis.isGK && !st.gkFixed))) {
        showToast('Resolva a situação em campo antes de retomar a partida.');
        return;
      }
      resumeAfterSubs();
    },
    penDone: (ph, pa) => finalizePostMatch(ph, pa),
    exit: () => {
      if (raf) cancelAnimationFrame(raf);
      if (crisisTimer) { clearTimeout(crisisTimer); crisisTimer = null; }
      if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
      raf = null;
      st = null;
      closeSubModalDOM();
      closeModal();
      matchHooks.onExit();
      if (App.save && App.save.board && App.save.board.fired) {
        openFiredModal();
      }
    }
  };
})();

export { MatchEngine };
