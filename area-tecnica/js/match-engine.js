import { CloudSync, AudioFX } from './cloud-audio.js';
import { getClubBadgeSVG, showScreen, openModal, closeModal } from './visual.js';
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
  maybeTriggerBetweenRoundEvent
} from './season.js';

const matchHooks = {
  onExit: () => { maybeTriggerBetweenRoundEvent(); }
};

export function registerMatchHooks(hooks = {}) {
  if (typeof hooks.onExit === 'function') matchHooks.onExit = hooks.onExit;
}

/* =====================================================================
   11. MOTOR DE PARTIDA 2D AO VIVO (CANVAS + PÊNALTIS)
   ===================================================================== */
const MatchEngine = (() => {
  let st = null, raf = null, lastT = 0;

  function fmtMin(m) {
    return m > 90 ? `90+${Math.floor(m - 90)}'` : `${String(Math.floor(m)).padStart(2, '0')}'`;
  }

  function horizPos(formKey, isHome, posture, tac = null) {
    const slots = FORMATIONS[formKey] || FORMATIONS['4-3-3'];
    const shPost = posture === 'pressao' ? 0.08 : posture === 'retranca' ? -0.08 : 0;
    const shLine = tac && tac.lineHeight === 'alta' ? 0.05 : tac && tac.lineHeight === 'baixa' ? -0.05 : 0;
    const sh = shPost + shLine;
    return slots.map((s, i) => {
      let hx = Math.max(0.06, Math.min(0.86, (1 - s.y / 100) + (i === 0 ? 0 : sh)));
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

  function showBanner(title, subtitle, bgColor, borderColor = '#e5b94c') {
    const banner = document.getElementById('goalBanner');
    const ribbon = document.getElementById('goalRibbon');
    const titleEl = document.getElementById('goalTitle');
    const textEl = document.getElementById('goalText');
    if (!banner || !ribbon || !textEl) return;
    ribbon.style.background = bgColor;
    ribbon.style.borderColor = borderColor;
    if (titleEl) titleEl.textContent = title;
    textEl.textContent = subtitle;
    banner.classList.add('show');
    if (st) st.bannerTimer = 2.1;
  }

  function start(ctx) {
    const s = App.save, m = ctx.match;
    const hClub = getClub(m.h), aClub = getClub(m.a);
    const userIsHome = m.h === s.myClubId;
    const hSq = s.squads[m.h].map(p => ({ ...p, yCard: false, red: false, subbedOut: false }));
    const aSq = s.squads[m.a].map(p => ({ ...p, yCard: false, red: false, subbedOut: false }));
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
      ball: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, team: 'h', idx: 6 },
      hNodes: [], aNodes: [], bannerTimer: 0
    };

    st.hNodes = horizPos(st.hForm, true, st.hPost, st.hTac).map((p, i) => ({ ...p, num: hSq[i].num }));
    st.aNodes = horizPos(st.aForm, false, st.aPost, st.aTac).map((p, i) => ({ ...p, num: aSq[i].num }));

    document.getElementById('sbHomeBadge').innerHTML = getClubBadgeSVG(hClub, 44);
    document.getElementById('sbAwayBadge').innerHTML = getClubBadgeSVG(aClub, 44);
    document.getElementById('sbHomeAbbr').textContent = hClub.abbr;
    document.getElementById('sbAwayAbbr').textContent = aClub.abbr;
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
    document.querySelectorAll('#livePostureGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === uPost));
    document.querySelectorAll('#liveStyleGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === uStyle));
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
          addFeed(st.min, '📋', `${aiClub.abbr} adianta o time e vai para a pressão!`);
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
          addFeed(st.min, '📋', `${aiClub.abbr} fecha a defesa para segurar a vitória!`);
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
    addFeed(st.min, '🔄', `${aiClub.abbr}: Entra ${inP.short}, sai ${outP.short}.`, 'sub');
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
    st.ball.tx = homeBall ? (0.5 + Math.random() * 0.36) : (0.14 + Math.random() * 0.36);
    st.ball.ty = 0.16 + Math.random() * 0.68;

    const avgTempo = (hProf.tempoMult + aProf.tempoMult) / 2;
    const atkThresh = 0.21 * avgTempo;
    const cardThresh = atkThresh + 0.035 * ((hProf.foulMult + aProf.foulMult) / 2);
    const roll = Math.random();
    if (roll < atkThresh) {
      // Lance de ataque
      const isUserAtt = homeBall === st.userIsHome;
      const attC = homeBall ? st.hClub : st.aClub, defC = homeBall ? st.aClub : st.hClub;
      const att11 = (homeBall ? h11 : a11).filter(p => !p.red), def11 = (homeBall ? a11 : h11).filter(p => !p.red);
      const attP = homeBall ? hp : ap, defP = homeBall ? ap : hp;
      const attTac = homeBall ? st.hTac : st.aTac;
      const defProf = homeBall ? aProf : hProf;
      const keeper = def11[0];
      const roles = (App.save && App.save.roles) || {};

      if (homeBall) st.shotsH++; else st.shotsA++;
      st.ball.tx = homeBall ? 0.91 : 0.09; st.ball.ty = 0.36 + Math.random() * 0.28;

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
      if (isPen) {
        gProb += isUserAtt ? (0.04 + Math.max(0, (shooter.atq - 65) / 400)) : 0.02;
      } else if (isSetPiece && isUserAtt) {
        gProb += 0.025 + Math.max(0, ((shooter.mei || 65) - 65) / 500);
      }
      // Efeito da conversa no intervalo
      if (isUserAtt && uTalk === 'raca') gProb += 0.035;
      else if (isUserAtt && uTalk === 'calma') gProb += 0.015;
      else if (isUserAtt && uTalk === 'elogio') gProb += 0.02;
      else if (!isUserAtt && uTalk === 'calma') gProb -= 0.025;

      // Estabilidade emocional do Capitão quando o time do usuário está atrás no placar
      const userDiff = st.userIsHome ? (st.hg - st.ag) : (st.ag - st.hg);
      if (userDiff < 0) {
        const user11 = st.userIsHome ? h11 : a11;
        const cap = resolveOnPitchRole(user11, roles.captainId, 'captain');
        if (cap && (cap.trait === 'lider' || (cap.age || 24) >= 27 || (cap.moral || 75) >= 80)) {
          if (isUserAtt) gProb += 0.02; else gProb -= 0.015;
        }
      }

      // Risco de contra-ataque quando linha defensiva adversária é Alta
      if (defProf.counterRisk > 0 && (attTac.passing === 'direto' || (homeBall ? st.hStyle : st.aStyle) === 'contra')) {
        gProb += defProf.counterRisk;
      }
      if (shooter.trait === 'matador') gProb += 0.04;
      if (shooter.trait === 'decisivo' && st.min >= 75) gProb += 0.05;
      if (keeper && keeper.trait === 'paredao') gProb -= 0.035;
      gProb = Math.max(0.06, Math.min(0.42, gProb));

      if (r2 < gProb) {
        if (homeBall) { st.hg++; st.shotsOnH++; st.homeEvents.push({ type: 'goal', name: shooter.short, min: Math.floor(st.min), pen: isPen }); }
        else { st.ag++; st.shotsOnA++; st.awayEvents.push({ type: 'goal', name: shooter.short, min: Math.floor(st.min), pen: isPen }); }
        if (isUserAtt && shooter && shooter.id) {
          if (!st.userMatchScorers) st.userMatchScorers = {};
          const prev = st.userMatchScorers[shooter.id];
          st.userMatchScorers[shooter.id] = { id: shooter.id, name: shooter.short, goals: (prev ? prev.goals : 0) + 1 };
        }
        st.ball.tx = homeBall ? 0.97 : 0.03; st.ball.ty = 0.5;
        shooter.goals++;
        let assister = att11.find(p => p !== shooter && (p.trait === 'maestro' || p.pos === 'MEI' || p.pos === 'PON'));
        if (isUserAtt && isSetPiece) {
          const fk = resolveOnPitchRole(att11, roles.freeKickId, 'freeKick');
          if (fk && fk !== shooter) assister = fk;
        }
        if (assister && !isPen && Math.random() < (isSetPiece && isUserAtt ? 0.85 : 0.72)) assister.assists++;
        const tInfo = shooter.trait && TRAITS[shooter.trait] ? TRAITS[shooter.trait] : null;
        const tTag = tInfo ? ` (${tInfo.icon} ${tInfo.name})` : '';
        const extraTxt = isPen ? 'de pênalti!' : isSetPiece ? 'em cobrança ensaiada!' : 'com categoria!';
        const hypeTxt = (st.imp && (st.imp.isClassic || st.imp.isDecisive)) ? ' EXPLODE A TORCIDA!' : '';
        addFeed(st.min, '⚽', `GOL DO ${attC.abbr}! ${shooter.short}${tTag} marca ${extraTxt}${hypeTxt}`, 'goal');
        showBanner(
          isPen ? 'GOL DE PÊNALTI!' : 'GOOOOL!',
          `${attC.abbr} • ${shooter.short} (${Math.floor(st.min)}')`,
          attC.c1,
          '#e5b94c'
        );
        AudioFX.goal();
      } else if (r2 < gProb + 0.09) {
        if (homeBall) st.shotsOnH++; else st.shotsOnA++;
        addFeed(st.min, '💥', `NA TRAVE! ${shooter.short} (${attC.abbr}) solta a bomba e carimba o poste!`, 'save');
        AudioFX.post();
      } else if (r2 < gProb + 0.36) {
        if (homeBall) st.shotsOnH++; else st.shotsOnA++;
        if (Math.random() < 0.38) {
          if (homeBall) st.cornersH++; else st.cornersA++;
        }
        const kTag = keeper && keeper.trait === 'paredao' ? ' (🧤 Paredão)' : '';
        addFeed(st.min, '🧤', `${keeper ? keeper.short : 'Goleiro'}${kTag} (${defC.abbr}) faz grande defesa no chute de ${shooter.short}!`, 'save');
      } else if (isSetPiece) {
        if (homeBall) st.cornersH++; else st.cornersA++;
        addFeed(st.min, '🚩', `Cobrança perigosa de ${shooter.short} (${attC.abbr}), mas a zaga afasta.`);
      } else {
        if (Math.random() < 0.25) {
          if (homeBall) st.cornersH++; else st.cornersA++;
        }
        addFeed(st.min, '🎯', `${shooter.short} (${attC.abbr}) finaliza forte, mas a bola sai por cima.`);
      }
    } else if (roll < cardThresh) {
      // Cartões (amarelo / 2º amarelo / vermelho direto)
      const isH = Math.random() < (hProf.foulMult / (hProf.foulMult + aProf.foulMult));
      if (isH) st.foulsH++; else st.foulsA++;
      const sq = (isH ? h11 : a11).filter(p => !p.red && p.pos !== 'GOL');
      const p = sq[Math.floor(Math.random() * sq.length)];
      const cl = isH ? st.hClub : st.aClub;
      if (p) {
        if (p.yCard || Math.random() < 0.14) {
          p.red = true; p.susp = 1;
          if (isH) { st.redsH++; st.homeEvents.push({ type: 'red', name: p.short, min: Math.floor(st.min) }); }
          else { st.redsA++; st.awayEvents.push({ type: 'red', name: p.short, min: Math.floor(st.min) }); }
          addFeed(st.min, '🟥', `EXPULSO! ${p.short} (${cl.abbr}) recebe cartão vermelho e deixa o time com um a menos!`, 'card-r');
          showBanner('EXPULSO!', `${cl.abbr} • ${p.short} (${Math.floor(st.min)}')`, '#991b1b', '#fca5a5');
          AudioFX.whistle(true);
        } else {
          p.yCard = true;
          addFeed(st.min, '🟨', `Cartão amarelo para ${p.short} (${cl.abbr}) por falta tática.`, 'card-y');
        }
      }
    } else if (roll < 0.253) {
      // Lesão curta rara
      const isH = Math.random() < 0.5;
      const sq = (isH ? h11 : a11).filter(p => !p.red && p.pos !== 'GOL');
      const p = sq[Math.floor(Math.random() * sq.length)];
      if (p) {
        p.injury = 4 + Math.floor(Math.random() * 15);
        p.energy = Math.max(15, p.energy - 35);
        addFeed(st.min, '🚑', `${p.short} (${isH ? st.hClub.abbr : st.aClub.abbr}) sente lesão muscular e deve ficar fora por ~${p.injury} dias.`);
      }
    } else if (roll < 0.31) {
      // Falta comum de meio-campo
      if (Math.random() < 0.5) st.foulsH++; else st.foulsA++;
    } else if (roll < 0.345) {
      // Escanteio de pressão ofensiva
      if (homeBall) st.cornersH++; else st.cornersA++;
    }
  }

  function loop(now) {
    if (!st) { raf = null; return; }
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;

    if (st.bannerTimer > 0) {
      st.bannerTimer -= dt;
      if (st.bannerTimer <= 0) document.getElementById('goalBanner').classList.remove('show');
    }

    if (st.speed > 0 && (st.period === '1º Tempo' || st.period === '2º Tempo')) {
      st.acc += dt * (1.7 * st.speed);
      while (st.acc >= 1) {
        st.acc -= 1; st.min += 1;
        simMinute();
        if (st.period === '1º Tempo' && st.min >= 45) {
          st.min = 45; st.period = 'Intervalo';
          st._htPrevSpd = st.speed > 0 ? st.speed : (st._prevSpd || CloudSync.getSpeed() || 1);
          AudioFX.whistle(true);
          addFeed(45, '⏸', 'Fim do 1º tempo!');
          const htLbl = document.getElementById('htScoreLbl');
          if (htLbl) htLbl.textContent = `${st.hClub.abbr} ${st.hg} × ${st.ag} ${st.aClub.abbr}`;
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

    // Atualiza posições suaves
    const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);
    const spd = st.speed === 0 ? 0.5 : (2.6 + st.speed * 0.7);
    st.ball.x = lerp(st.ball.x, st.ball.tx, dt * spd * 1.4);
    st.ball.y = lerp(st.ball.y, st.ball.ty, dt * spd * 1.4);
    const hb = horizPos(st.hForm, true, st.hPost, st.hTac), ab = horizPos(st.aForm, false, st.aPost, st.aTac);
    const bx = (st.ball.x - 0.5) * 0.22, by = (st.ball.y - 0.5) * 0.14;
    st.hNodes.forEach((n, i) => { n.x = lerp(n.x, clamp((hb[i].x + (i ? bx : 0)) * 100, 4, 96) / 100, dt * spd); n.y = lerp(n.y, clamp((hb[i].y + (i ? by : 0)) * 100, 6, 94) / 100, dt * spd); n.num = st.hSq[i].num; });
    st.aNodes.forEach((n, i) => { n.x = lerp(n.x, clamp((ab[i].x + (i ? bx : 0)) * 100, 4, 96) / 100, dt * spd); n.y = lerp(n.y, clamp((ab[i].y + (i ? by : 0)) * 100, 6, 94) / 100, dt * spd); n.num = st.aSq[i].num; });

    draw();
    raf = requestAnimationFrame(loop);
  }

  function resize() {
    const c = document.getElementById('matchCanvas');
    if (!c) return;
    const r = c.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.max(300, Math.floor(r.width * dpr));
    c.height = Math.max(180, Math.floor(r.height * dpr));
  }

  function draw() {
    const c = document.getElementById('matchCanvas');
    if (!c || !st) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height;
    const pad = Math.min(w, h) * 0.045, pw = w - pad * 2, ph = h - pad * 2;

    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#166534' : '#1b7a40';
      ctx.fillRect((w / 10) * i, 0, w / 10 + 1, h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1.5, w * 0.0025);
    ctx.strokeRect(pad, pad, pw, ph);
    ctx.beginPath(); ctx.moveTo(w / 2, pad); ctx.lineTo(w / 2, h - pad); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, ph * 0.16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(pad, h / 2 - ph * 0.26, pw * 0.15, ph * 0.52);
    ctx.strokeRect(w - pad - pw * 0.15, h / 2 - ph * 0.26, pw * 0.15, ph * 0.52);

    const rad = Math.max(8, Math.min(w, h) * 0.025);
    const drawTeam = (nodes, sq, col, isUserTeam) => {
      nodes.forEach((n, i) => {
        const pl = sq[i];
        if (pl && pl.red) return; // Expulso sai do campo!
        const x = pad + n.x * pw, y = pad + n.y * ph;

        // Sombra suave
        ctx.beginPath();
        ctx.arc(x, y + 2, rad, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fill();

        // Círculo da camisa
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#d97706' : col;
        ctx.fill();
        ctx.lineWidth = pl && pl.yCard ? Math.max(2.2, rad * 0.16) : 2;
        ctx.strokeStyle = pl && pl.yCard ? '#facc15' : '#fff';
        ctx.stroke();

        // Número da camisa
        ctx.fillStyle = '#fff';
        ctx.font = `900 ${Math.max(8, Math.floor(rad * 0.92))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(pl ? pl.num : n.num), x, y + 0.5);

        // Barrinha discreta de energia abaixo dos jogadores do usuário
        if (isUserTeam && pl) {
          const ene = Math.max(0, Math.min(100, Math.round(pl.energy)));
          const bw = rad * 2.15;
          const bh = Math.max(3, rad * 0.26);
          const bxBar = x - bw / 2;
          const byBar = y + rad + Math.max(2.5, rad * 0.22);
          ctx.fillStyle = 'rgba(4, 15, 10, 0.78)';
          ctx.fillRect(bxBar, byBar, bw, bh);
          ctx.fillStyle = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
          ctx.fillRect(bxBar, byBar, bw * (ene / 100), bh);
        }
      });
    };
    drawTeam(st.hNodes, st.hSq, st.hClub.c1, st.userIsHome);
    drawTeam(st.aNodes, st.aSq, st.aClub.c1, !st.userIsHome);

    const bx = pad + st.ball.x * pw, by = pad + st.ball.y * ph, br = Math.max(4, rad * 0.46);
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#071a12'; ctx.stroke();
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
      log.push(`Cobrança ${i}${tag}: ${st.hClub.abbr} ${gh ? '⚽' : '❌'} × ${ga ? '⚽' : '❌'} ${st.aClub.abbr}`);
    }
    let alt = 6;
    while (ph === pa && alt < 12) {
      const gh = Math.random() < 0.74, ga = Math.random() < 0.74;
      if (gh) ph++; if (ga) pa++;
      log.push(`Alternada ${alt++}: ${st.hClub.abbr} ${gh ? '⚽' : '❌'} × ${ga ? '⚽' : '❌'} ${st.aClub.abbr}`);
    }
    if (ph === pa) ph++;
    openModal(`
      <span class="kicker">⚡ Disputa de Pênaltis • Copa do Brasil</span>
      <h3 style="text-align:center;font-size:1.5rem;margin:8px 0;">${st.hClub.abbr} ${ph} × ${pa} ${st.aClub.abbr}</h3>
      <div class="card" style="background:var(--bg-2);font-size:0.8rem;display:flex;flex-direction:column;gap:4px;margin-bottom:14px;">
        ${log.map(l => `<div>${l}</div>`).join('')}
      </div>
      <button class="btn btn-primary" style="width:100%;" data-action="pen-done" data-ph="${ph}" data-pa="${pa}">Ver Resumo da Partida</button>
    `);
  }

  function finalizePostMatch(penH, penA) {
    const s = App.save;
    const syncBack = (cid, playedSq) => {
      const map = new Map(playedSq.map(p => [p.id, p]));
      s.squads[cid].forEach(p => {
        const x = map.get(p.id);
        if (!x) return;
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
      if (myG - oppG > s.career.biggestWin.diff) s.career.biggestWin = { diff: myG - oppG, txt: `${st.hClub.abbr} ${st.hg}×${st.ag} ${st.aClub.abbr}` };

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
    updateCareerRecordsAfterMatch(s, {
      myClub, oppClub, myG, oppG, win, draw,
      isHome: st.userIsHome, fans: homeFans, rev: homeRev,
      matchScorers: Object.values(st.userMatchScorers || {}),
      year: s.season.year
    });
    CloudSync.save(s);
    const tot = st.possH + st.possA, hp = Math.round(st.possH / tot * 100);

    openModal(`
      <div style="text-align:center;">
        <span class="kicker">Fim de Jogo • ${st.ctx.label}</span>
        <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin:12px 0;">
          <div>${getClubBadgeSVG(st.hClub, 48)}<div style="font-weight:800;font-size:0.8rem;">${st.hClub.abbr}</div></div>
          <div class="tabular" style="font-size:2.1rem;font-weight:900;">${st.hg} × ${st.ag}</div>
          <div>${getClubBadgeSVG(st.aClub, 48)}<div style="font-weight:800;font-size:0.8rem;">${st.aClub.abbr}</div></div>
        </div>
        ${penH !== null ? `<div style="font-size:0.82rem;color:var(--gold);font-weight:800;margin-bottom:8px;">Pênaltis: ${penH} × ${penA}</div>` : ''}
      </div>
      <div class="card tabular" style="background:var(--bg-2);font-size:0.82rem;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;justify-content:space-between;"><strong>${hp}%</strong><span style="color:var(--muted);">Posse de Bola</span><strong>${100 - hp}%</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.shotsH} (${st.shotsOnH})</strong><span style="color:var(--muted);">Finalizações (no gol)</span><strong>${st.shotsA} (${st.shotsOnA})</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.cornersH}</strong><span style="color:var(--muted);">Escanteios</span><strong>${st.cornersA}</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.foulsH}</strong><span style="color:var(--muted);">Faltas</span><strong>${st.foulsA}</strong></div>
      </div>
      ${ticketHtml}${bonusHtml}${xpHtml}
      ${others.length ? `<div style="margin-top:10px;font-size:0.75rem;color:var(--muted);"><strong>Outros resultados:</strong> ${others.join(' • ')}</div>` : ''}
      <button class="btn btn-primary" style="width:100%;margin-top:14px;" data-action="ft-done">Continuar Temporada</button>
    `);
  }

  function openSubs() {
    if (!st || st.period === 'Fim de Jogo') return;
    if (!st._inSubs) {
      st._prevSpd = st.speed > 0 ? st.speed : (st._prevSpd || CloudSync.getSpeed() || 1);
      st._inSubs = true;
    }
    st.speed = 0;
    updateUI();
    App._subOut = null; App._subIn = null;
    renderSubsModal(st.userIsHome ? st.hSq : st.aSq);
  }

  function renderSubsModal(sq) {
    const outPick = App._subOut !== null ? sq[App._subOut] : null;
    const inPick = App._subIn !== null ? sq[App._subIn] : null;
    const bench = sq.slice(11, 18).map((p, i) => ({ p, idx: 11 + i })).filter(x => !x.p.subbedOut);

    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div>
          <h3 style="margin:0;">Substituições (${st.subs}/5)</h3>
          <div style="font-size:0.72rem;color:var(--muted);">Escolha quem sai e quem entra (2 toques)</div>
        </div>
        <button class="btn btn-secondary btn-sm" data-action="close-subs">Voltar</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <span class="kicker">Sai (Em Campo)</span>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;max-height:270px;overflow-y:auto;">
            ${sq.slice(0, 11).map((p, i) => {
              if (p.red) return '';
              const ene = Math.round(p.energy);
              const isTired = ene < 60;
              const eneCls = ene < 40 ? 'ene-low' : isTired ? 'ene-mid' : 'ene-ok';
              const rowCls = [
                'squad-row',
                App._subOut === i ? 'selected' : '',
                isTired ? 'sub-tired' : '',
                p.yCard ? 'sub-booked' : ''
              ].filter(Boolean).join(' ');
              return `<div class="${rowCls}" data-action="pick-sub-out" data-idx="${i}">
                <span class="pos-b pos-${p.pos}">${p.pos}</span>
                <span style="flex:1;font-size:0.76rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.yCard ? '🟨 ' : ''}${p.short}</span>
                <span class="tabular sub-ene-pill ${eneCls}">${ene}%</span>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div>
          <span class="kicker">Entra (Banco)</span>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;max-height:270px;overflow-y:auto;">
            ${bench.length ? bench.map(({ p, idx }) => {
              const ene = Math.round(p.energy);
              return `<div class="squad-row ${App._subIn === idx ? 'selected' : ''}" data-action="pick-sub-in" data-idx="${idx}">
                <span class="pos-b pos-${p.pos}">${p.pos}</span>
                <span style="flex:1;font-size:0.76rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.short}</span>
                <span class="tabular" style="font-size:0.72rem;color:var(--gold);font-weight:800;">${p.ovr}</span>
                <span class="tabular" style="font-size:0.68rem;color:#6ee7b7;">${ene}%</span>
              </div>`;
            }).join('') : `<div style="font-size:0.76rem;color:var(--muted);padding:8px;">Sem reservas disponíveis.</div>`}
          </div>
        </div>
      </div>
      <div class="sub-summary">${outPick || inPick
        ? `Sai: <strong>${outPick ? outPick.short : '—'}</strong> → Entra: <strong style="color:var(--emerald);">${inPick ? inPick.short : '—'}</strong>`
        : 'Dica: jogadores com energia < 60% ou cartão amarelo ficam destacados.'}
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:10px;" data-action="confirm-sub" ${(st.subs >= 5 || App._subOut === null || App._subIn === null) ? 'disabled' : ''}>Confirmar Substituição</button>
    `);
  }

  return {
    start, resize,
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
      addFeed(st.min, '📋', `Postura alterada para ${POSTURES[v].lbl}.`);
    },
    setStyle: v => {
      if (!st) return;
      if (st.userIsHome) st.hStyle = v; else st.aStyle = v;
      App.save.style = v;
      updateUI();
      addFeed(st.min, '📋', `Estilo alterado para ${STYLES[v].lbl}.`);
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
        user11.forEach(p => { if (p && !p.red) p.energy = Math.min(100, Math.round(p.energy + 5)); });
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
    openSubs,
    pickSubOut: i => {
      if (!st) return;
      App._subOut = Number(i);
      renderSubsModal(st.userIsHome ? st.hSq : st.aSq);
    },
    pickSubIn: i => {
      if (!st) return;
      App._subIn = Number(i);
      renderSubsModal(st.userIsHome ? st.hSq : st.aSq);
    },
    confirmSub: () => {
      if (!st || st.subs >= 5 || App._subOut === null || App._subIn === null) return;
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const outIdx = App._subOut, inIdx = App._subIn;
      const outP = sq[outIdx], inP = sq[inIdx];
      if (!outP || !inP || outIdx < 0 || outIdx >= 11 || inIdx < 11 || outP.red || inP.subbedOut) return;

      sq[outIdx] = inP;
      sq[inIdx] = outP;
      outP.subbedOut = true;
      st.subs++;

      // Atualiza imediatamente o número/nó desenhado no campo 2D
      const nodes = st.userIsHome ? st.hNodes : st.aNodes;
      if (nodes[outIdx]) nodes[outIdx].num = inP.num;

      addFeed(st.min, '🔄', `Entra ${inP.short}, sai ${outP.short}.`, 'sub');

      App._subOut = null;
      App._subIn = null;
      st._inSubs = false;
      closeModal();

      if (st.period !== 'Intervalo' && st.period !== 'Fim de Jogo') {
        st.speed = st._prevSpd || CloudSync.getSpeed() || 1;
      }
      lastT = performance.now();
      updateUI();
      draw();
      ensureLoop();
    },
    closeSubs: () => {
      closeModal();
      App._subOut = null;
      App._subIn = null;
      if (st) {
        st._inSubs = false;
        if (st.period !== 'Intervalo' && st.period !== 'Fim de Jogo') {
          st.speed = st._prevSpd || CloudSync.getSpeed() || 1;
        }
        lastT = performance.now();
        updateUI();
        ensureLoop();
      }
    },
    penDone: (ph, pa) => finalizePostMatch(ph, pa),
    exit: () => {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      st = null;
      closeModal();
      matchHooks.onExit();
      if (App.save && App.save.board && App.save.board.fired) {
        openFiredModal();
      }
    }
  };
})();

export { MatchEngine };
