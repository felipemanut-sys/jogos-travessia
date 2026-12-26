import { CloudSync, AudioFX } from './cloud-audio.js';
import { getClubBadgeSVG, showScreen, openModal, closeModal } from './visual.js';
import {
  getClub,
  FORMATIONS,
  POSTURES,
  STYLES,
  autoLineupSquad,
  calcTeamPower,
  clamp,
  fmtMoney
} from './clubs.js';
import {
  App,
  addLedger,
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

  function horizPos(formKey, isHome, posture) {
    const slots = FORMATIONS[formKey] || FORMATIONS['4-3-3'];
    const sh = posture==='pressao' ? 0.08 : posture==='retranca' ? -0.08 : 0;
    return slots.map((s, i) => {
      let hx = Math.max(0.06, Math.min(0.86, (1 - s.y/100) + (i===0?0:sh)));
      let hy = s.x / 100;
      if (!isHome) { hx = 1 - hx; hy = 1 - hy; }
      return { x: hx, y: hy };
    });
  }

  function start(ctx) {
    const s = App.save, m = ctx.match;
    const hClub = getClub(m.h), aClub = getClub(m.a);
    const userIsHome = m.h === s.myClubId;
    const hSq = s.squads[m.h].map(p => ({ ...p, yCard: false, red: false }));
    const aSq = s.squads[m.a].map(p => ({ ...p, yCard: false, red: false }));

    st = {
      ctx, hClub, aClub, userIsHome, hSq, aSq,
      hForm: userIsHome ? s.formation : '4-3-3',
      aForm: !userIsHome ? s.formation : '4-3-3',
      hPost: userIsHome ? s.posture : 'equilibrado',
      aPost: !userIsHome ? s.posture : 'equilibrado',
      hStyle: userIsHome ? s.style : 'toque',
      aStyle: !userIsHome ? s.style : 'toque',
      min: 0, acc: 0, extra: 2 + Math.floor(Math.random()*3),
      period: '1º Tempo', speed: CloudSync.getSpeed(),
      hg: 0, ag: 0, subs: 0,
      possH: 1, possA: 1, shotsH: 0, shotsA: 0, redsH: 0, redsA: 0,
      ball: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, team: 'h', idx: 6 },
      hNodes: [], aNodes: [], goalTimer: 0, scorers: []
    };

    st.hNodes = horizPos(st.hForm, true, st.hPost).map((p, i) => ({ ...p, num: hSq[i].num }));
    st.aNodes = horizPos(st.aForm, false, st.aPost).map((p, i) => ({ ...p, num: aSq[i].num }));

    document.getElementById('sbHomeBadge').innerHTML = getClubBadgeSVG(hClub, 40);
    document.getElementById('sbAwayBadge').innerHTML = getClubBadgeSVG(aClub, 40);
    document.getElementById('sbHomeAbbr').textContent = hClub.abbr;
    document.getElementById('sbAwayAbbr').textContent = aClub.abbr;
    document.getElementById('matchCompTag').textContent = ctx.label;
    document.getElementById('matchFeed').innerHTML = '';
    document.getElementById('halftimeBar').classList.add('hidden');
    document.getElementById('goalBanner').classList.remove('show');
    showScreen('screenMatch');
    resize();
    updateUI();
    AudioFX.whistle(false);
    addFeed(0, '⚽', `Bola rolando em ${hClub.stadium}! ${hClub.name} × ${aClub.name}.`);
    lastT = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function updateUI() {
    if (!st) return;
    document.getElementById('sbScore').textContent = `${st.hg} × ${st.ag}`;
    const mTxt = st.min > 90 ? `90+${Math.floor(st.min-90)}'` : `${String(Math.floor(st.min)).padStart(2,'0')}'`;
    document.getElementById('sbClock').textContent = `${mTxt} • ${st.period}`;
    document.getElementById('sbHomeCards').textContent = '🟥'.repeat(st.redsH);
    document.getElementById('sbAwayCards').textContent = '🟥'.repeat(st.redsA);
    const tot = st.possH + st.possA, hp = Math.round(st.possH/tot*100);
    document.getElementById('possH').textContent = `${hp}%`;
    document.getElementById('possA').textContent = `${100-hp}%`;
    document.getElementById('possHBar').style.width = `${hp}%`;
    document.getElementById('possABar').style.width = `${100-hp}%`;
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
    d.className = `feed-item ${cls}`;
    const mTxt = min > 90 ? `90+${Math.floor(min-90)}'` : `${String(Math.floor(min)).padStart(2,'0')}'`;
    d.innerHTML = `<span class="tabular" style="font-weight:800;min-width:34px;color:var(--gold);">${mTxt}</span><span>${icon} ${txt}</span>`;
    el.prepend(d);
  }

  function simMinute() {
    const h11 = st.hSq.slice(0,11), a11 = st.aSq.slice(0,11);
    const hp = calcTeamPower(h11, st.hForm, st.hPost, st.hStyle, true);
    const ap = calcTeamPower(a11, st.aForm, st.aPost, st.aStyle, false);

    // Desgaste físico (respeitando traço Pulmão)
    const fatH = 0.27 * POSTURES[st.hPost].fat, fatA = 0.27 * POSTURES[st.aPost].fat;
    h11.forEach((p,i) => { if(!p.red) p.energy = Math.max(12, p.energy - fatH * (i===0?0.3:p.trait==='pulmao'?0.7:1)); });
    a11.forEach((p,i) => { if(!p.red) p.energy = Math.max(12, p.energy - fatA * (i===0?0.3:p.trait==='pulmao'?0.7:1)); });

    const homeBall = Math.random() < (hp.mei / (hp.mei + ap.mei));
    if (homeBall) st.possH++; else st.possA++;
    st.ball.team = homeBall ? 'h' : 'a';
    st.ball.idx = 4 + Math.floor(Math.random()*7);
    st.ball.tx = homeBall ? (0.5 + Math.random()*0.36) : (0.14 + Math.random()*0.36);
    st.ball.ty = 0.16 + Math.random()*0.68;

    const roll = Math.random();
    if (roll < 0.21) {
      // Lance de ataque
      const attC = homeBall ? st.hClub : st.aClub, defC = homeBall ? st.aClub : st.hClub;
      const att11 = (homeBall ? h11 : a11).filter(p => !p.red), def11 = (homeBall ? a11 : h11).filter(p => !p.red);
      const attP = homeBall ? hp : ap, defP = homeBall ? ap : hp;
      const shooter = att11[Math.min(att11.length-1, 5 + Math.floor(Math.random()*6))] || att11[att11.length-1];
      const keeper = def11[0];

      if (homeBall) st.shotsH++; else st.shotsA++;
      st.ball.tx = homeBall ? 0.91 : 0.09; st.ball.ty = 0.36 + Math.random()*0.28;

      let gProb = 0.15 + (attP.atq - defP.def) / 180;
      if (shooter.trait === 'matador') gProb += 0.04;
      if (shooter.trait === 'decisivo' && st.min >= 75) gProb += 0.05;
      if (keeper && keeper.trait === 'paredao') gProb -= 0.035;
      gProb = Math.max(0.06, Math.min(0.34, gProb));

      const r2 = Math.random();
      const isPen = r2 < 0.025;
      const isSetPiece = !isPen && r2 < 0.08;

      if (r2 < gProb) {
        if (homeBall) st.hg++; else st.ag++;
        st.ball.tx = homeBall ? 0.97 : 0.03; st.ball.ty = 0.5;
        shooter.goals++;
        const assister = att11.find(p => p !== shooter && (p.trait==='maestro' || p.pos==='MEI' || p.pos==='PON'));
        if (assister && !isPen && Math.random() < 0.72) assister.assists++;
        const tTag = shooter.trait ? ` (${TRAITS[shooter.trait].icon} ${TRAITS[shooter.trait].name})` : '';
        const extraTxt = isPen ? 'de pênalti!' : isSetPiece ? 'em cobrança ensaiada!' : 'com categoria!';
        addFeed(st.min, '⚽', `GOL DO ${attC.abbr}! ${shooter.short}${tTag} marca ${extraTxt}`, 'goal');
        document.getElementById('goalRibbon').style.background = attC.c1;
        document.getElementById('goalText').textContent = `${shooter.short} • ${Math.floor(st.min)}'`;
        document.getElementById('goalBanner').classList.add('show');
        st.goalTimer = 2.0;
        AudioFX.goal();
      } else if (r2 < gProb + 0.09) {
        addFeed(st.min, '💥', `NA TRAVE! ${shooter.short} (${attC.abbr}) solta a bomba e carimba o poste!`);
        AudioFX.post();
      } else if (r2 < gProb + 0.36) {
        const kTag = keeper && keeper.trait === 'paredao' ? ' (🧤 Paredão)' : '';
        addFeed(st.min, '🧤', `${keeper ? keeper.short : 'Goleiro'}${kTag} (${defC.abbr}) faz grande defesa no chute de ${shooter.short}!`);
      } else if (isSetPiece) {
        addFeed(st.min, '🚩', `Escanteio perigoso para o ${attC.abbr}, mas a zaga afasta.`);
      } else {
        addFeed(st.min, '🎯', `${shooter.short} (${attC.abbr}) finaliza forte, mas a bola sai por cima.`);
      }
    } else if (roll < 0.245) {
      // Cartões (amarelo / 2º amarelo / vermelho direto)
      const isH = Math.random() < 0.5;
      const sq = (isH ? h11 : a11).filter(p => !p.red && p.pos !== 'GOL');
      const p = sq[Math.floor(Math.random()*sq.length)];
      const cl = isH ? st.hClub : st.aClub;
      if (p) {
        if (p.yCard || Math.random() < 0.14) {
          p.red = true; p.susp = 1;
          if (isH) st.redsH++; else st.redsA++;
          addFeed(st.min, '🟥', `EXPULSO! ${p.short} (${cl.abbr}) recebe cartão vermelho e deixa o time com um a menos!`, 'card-r');
          AudioFX.whistle(true);
        } else {
          p.yCard = true;
          addFeed(st.min, '🟨', `Cartão amarelo para ${p.short} (${cl.abbr}) por falta tática.`);
        }
      }
    } else if (roll < 0.253) {
      // Lesão curta rara
      const isH = Math.random() < 0.5;
      const sq = (isH ? h11 : a11).filter(p => !p.red && p.pos !== 'GOL');
      const p = sq[Math.floor(Math.random()*sq.length)];
      if (p) {
        p.injury = 2; p.energy = Math.max(15, p.energy - 35);
        addFeed(st.min, '🚑', `${p.short} (${isH?st.hClub.abbr:st.aClub.abbr}) sente desconforto muscular e precisará de cuidados.`);
      }
    }
  }

  function loop(now) {
    if (!st) return;
    const dt = Math.min(0.05, (now - lastT)/1000);
    lastT = now;

    if (st.goalTimer > 0) {
      st.goalTimer -= dt;
      if (st.goalTimer <= 0) document.getElementById('goalBanner').classList.remove('show');
    }

    if (st.speed > 0 && (st.period === '1º Tempo' || st.period === '2º Tempo')) {
      st.acc += dt * (1.7 * st.speed);
      while (st.acc >= 1) {
        st.acc -= 1; st.min += 1;
        simMinute();
        if (st.period === '1º Tempo' && st.min >= 45) {
          st.min = 45; st.period = 'Intervalo';
          AudioFX.whistle(true);
          addFeed(45, '⏸', 'Fim do 1º tempo!');
          document.getElementById('halftimeBar').classList.remove('hidden');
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
    const lerp = (a,b,t) => a + (b-a)*Math.min(1,t);
    const spd = st.speed === 0 ? 0.5 : (2.6 + st.speed*0.7);
    st.ball.x = lerp(st.ball.x, st.ball.tx, dt*spd*1.4);
    st.ball.y = lerp(st.ball.y, st.ball.ty, dt*spd*1.4);
    const hb = horizPos(st.hForm, true, st.hPost), ab = horizPos(st.aForm, false, st.aPost);
    const bx = (st.ball.x - 0.5)*0.22, by = (st.ball.y - 0.5)*0.14;
    st.hNodes.forEach((n,i) => { n.x = lerp(n.x, clamp((hb[i].x+(i?bx:0))*100,4,96)/100, dt*spd); n.y = lerp(n.y, clamp((hb[i].y+(i?by:0))*100,6,94)/100, dt*spd); n.num = st.hSq[i].num; });
    st.aNodes.forEach((n,i) => { n.x = lerp(n.x, clamp((ab[i].x+(i?bx:0))*100,4,96)/100, dt*spd); n.y = lerp(n.y, clamp((ab[i].y+(i?by:0))*100,6,94)/100, dt*spd); n.num = st.aSq[i].num; });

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
    const pad = Math.min(w,h)*0.045, pw = w-pad*2, ph = h-pad*2;

    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i%2===0 ? '#166534' : '#1b7a40';
      ctx.fillRect((w/10)*i, 0, w/10+1, h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1.5, w*0.0025);
    ctx.strokeRect(pad, pad, pw, ph);
    ctx.beginPath(); ctx.moveTo(w/2, pad); ctx.lineTo(w/2, h-pad); ctx.stroke();
    ctx.beginPath(); ctx.arc(w/2, h/2, ph*0.16, 0, Math.PI*2); ctx.stroke();
    ctx.strokeRect(pad, h/2-ph*0.26, pw*0.15, ph*0.52);
    ctx.strokeRect(w-pad-pw*0.15, h/2-ph*0.26, pw*0.15, ph*0.52);

    const rad = Math.max(7, Math.min(w,h)*0.024);
    const drawTeam = (nodes, sq, col) => {
      nodes.forEach((n,i) => {
        if (sq[i] && sq[i].red) return; // Expulso sai do campo!
        const x = pad + n.x*pw, y = pad + n.y*ph;
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI*2);
        ctx.fillStyle = i===0 ? '#d97706' : col; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.max(8,Math.floor(rad*0.9))}px system-ui`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(n.num), x, y+0.5);
      });
    };
    drawTeam(st.hNodes, st.hSq, st.hClub.c1);
    drawTeam(st.aNodes, st.aSq, st.aClub.c1);

    const bx = pad + st.ball.x*pw, by = pad + st.ball.y*ph, br = Math.max(4, rad*0.46);
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI*2);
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
    let ph = 0, pa = 0;
    for (let i = 1; i <= 5; i++) {
      const gh = Math.random() < 0.76, ga = Math.random() < 0.76;
      if (gh) ph++; if (ga) pa++;
      log.push(`Cobrança ${i}: ${st.hClub.abbr} ${gh?'⚽':'❌'} × ${ga?'⚽':'❌'} ${st.aClub.abbr}`);
    }
    let alt = 6;
    while (ph === pa && alt < 12) {
      const gh = Math.random() < 0.74, ga = Math.random() < 0.74;
      if (gh) ph++; if (ga) pa++;
      log.push(`Alternada ${alt++}: ${st.hClub.abbr} ${gh?'⚽':'❌'} × ${ga?'⚽':'❌'} ${st.aClub.abbr}`);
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
    // Sincroniza gols, assistências, energia, suspensões e lesões de volta ao elenco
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

    // Estatísticas de carreira e bilheteria
    const myG = st.userIsHome ? st.hg : st.ag, oppG = st.userIsHome ? st.ag : st.hg;
    const win = myG > oppG || (myG === oppG && penH !== null && ((st.userIsHome && penH > penA) || (!st.userIsHome && penA > penH)));
    const draw = myG === oppG && penH === null;

    s.career.games++;
    if (win) {
      s.career.wins++; s.career.streak++; s.career.bestStreak = Math.max(s.career.bestStreak, s.career.streak);
      s.career.rep = Math.min(99, s.career.rep + 1);
      s.fansSupport = Math.min(100, s.fansSupport + 3);
      if (myG - oppG > s.career.biggestWin.diff) s.career.biggestWin = { diff: myG-oppG, txt: `${st.hClub.abbr} ${st.hg}×${st.ag} ${st.aClub.abbr}` };
    } else if (draw) { s.career.draws++; s.career.streak = 0; }
    else { s.career.losses++; s.career.streak = 0; s.fansSupport = Math.max(20, s.fansSupport - 3); }

    let ticketHtml = '';
    if (st.userIsHome) {
      const cap = Math.round(st.hClub.cap * (1 + (s.infra.stadium - 1) * 0.18));
      const occ = Math.min(0.96, 0.35 + (s.fansSupport / 160));
      const fans = Math.round(cap * occ);
      const ticketPrice = s.myDiv==='A' ? 65 : s.myDiv==='B' ? 42 : 28;
      const rev = fans * ticketPrice;
      addLedger(`Bilheteria (${fans.toLocaleString('pt-BR')} torc.)`, rev);
      ticketHtml = `<div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:rgba(16,185,129,0.14);font-size:0.8rem;">🎟️ Público: <strong>${fans.toLocaleString('pt-BR')}</strong> • Renda: <strong style="color:var(--gold);">${fmtMoney(rev)}</strong></div>`;
    }

    const others = advanceCalendarAfterMyMatch(st.ctx, { hg: st.hg, ag: st.ag, penH, penA });
    const tot = st.possH + st.possA, hp = Math.round(st.possH/tot*100);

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
        <div style="display:flex;justify-content:space-between;"><strong>${hp}%</strong><span style="color:var(--muted);">Posse de Bola</span><strong>${100-hp}%</strong></div>
        <div style="display:flex;justify-content:space-between;"><strong>${st.shotsH}</strong><span style="color:var(--muted);">Finalizações</span><strong>${st.shotsA}</strong></div>
      </div>
      ${ticketHtml}
      ${others.length ? `<div style="margin-top:10px;font-size:0.75rem;color:var(--muted);"><strong>Outros resultados:</strong> ${others.join(' • ')}</div>` : ''}
      <button class="btn btn-primary" style="width:100%;margin-top:14px;" data-action="ft-done">Continuar Temporada</button>
    `);
  }

  function openSubs() {
    if (!st || st.period === 'Fim de Jogo') return;
    st._prevSpd = st.speed; st.speed = 0; updateUI();
    const sq = st.userIsHome ? st.hSq : st.aSq;
    App._subOut = null; App._subIn = null;
    renderSubsModal(sq);
  }

  function renderSubsModal(sq) {
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3>Substituições (${st.subs}/5)</h3>
        <button class="btn btn-secondary btn-sm" data-action="close-subs">Voltar</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <span class="kicker">Sai (Em Campo)</span>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;max-height:260px;overflow-y:auto;">
            ${sq.slice(0,11).map((p,i) => p.red ? '' : `<div class="squad-row ${App._subOut===i?'selected':''}" data-action="pick-sub-out" data-idx="${i}"><span class="pos-b pos-${p.pos}">${p.pos}</span><span style="flex:1;font-size:0.78rem;">${p.short}</span><span class="tabular" style="font-size:0.75rem;">${Math.round(p.energy)}%</span></div>`).join('')}
          </div>
        </div>
        <div>
          <span class="kicker">Entra (Banco)</span>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;max-height:260px;overflow-y:auto;">
            ${sq.slice(11,18).map((p,i) => { const idx=11+i; return `<div class="squad-row ${App._subIn===idx?'selected':''}" data-action="pick-sub-in" data-idx="${idx}"><span class="pos-b pos-${p.pos}">${p.pos}</span><span style="flex:1;font-size:0.78rem;">${p.short}</span><span class="tabular" style="font-size:0.75rem;">${p.ovr}</span></div>`; }).join('')}
          </div>
        </div>
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:12px;" data-action="confirm-sub" ${(st.subs>=5||App._subOut===null||App._subIn===null)?'disabled':''}>Confirmar Substituição</button>
    `);
  }

  return {
    start, resize,
    setSpeed: v => { if(!st)return; st.speed=v; AudioFX.click(); updateUI(); },
    setPosture: v => { if(!st)return; if(st.userIsHome)st.hPost=v;else st.aPost=v; App.save.posture=v; AudioFX.click(); updateUI(); addFeed(st.min,'📋',`Postura alterada para ${POSTURES[v].lbl}.`); },
    setStyle: v => { if(!st)return; if(st.userIsHome)st.hStyle=v;else st.aStyle=v; App.save.style=v; AudioFX.click(); updateUI(); addFeed(st.min,'📋',`Estilo alterado para ${STYLES[v].lbl}.`); },
    resume2H: () => { if(!st)return; st.period='2º Tempo'; if(st.speed===0)st.speed=CloudSync.getSpeed(); document.getElementById('halftimeBar').classList.add('hidden'); AudioFX.whistle(false); addFeed(45,'⚽','Começa o 2º tempo!'); updateUI(); },
    openSubs,
    pickSubOut: i => { App._subOut = i; renderSubsModal(st.userIsHome?st.hSq:st.aSq); },
    pickSubIn: i => { App._subIn = i; renderSubsModal(st.userIsHome?st.hSq:st.aSq); },
    confirmSub: () => {
      if (!st || st.subs>=5 || App._subOut===null || App._subIn===null) return;
      const sq = st.userIsHome ? st.hSq : st.aSq;
      const outP = sq[App._subOut], inP = sq[App._subIn];
      sq[App._subOut] = inP; sq[App._subIn] = outP; st.subs++;
      addFeed(st.min, '🔄', `Substituição: sai ${outP.short}, entra ${inP.short}.`);
      App._subOut = null; App._subIn = null; updateUI(); renderSubsModal(sq);
    },
    closeSubs: () => { closeModal(); if(st && st.period!=='Intervalo' && st.period!=='Fim de Jogo'){ st.speed = st._prevSpd||1; updateUI(); } },
    penDone: (ph, pa) => finalizePostMatch(ph, pa),
    exit: () => { cancelAnimationFrame(raf); st = null; closeModal(); matchHooks.onExit(); }
  };
})();

export { MatchEngine };
