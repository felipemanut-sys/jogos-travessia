import { CloudSync, AudioFX } from './cloud-audio.js';
import { getOfficialLogoSVG, getClubBadgeSVG, getTrophySVG, getManagerAvatarSVG, showScreen, openModal } from './visual.js';
import {
  CLUBS,
  getClub,
  TRAITS,
  FORMATIONS,
  POSTURES,
  STYLES,
  TRAINING_FOCUSES,
  TACTIC_INSTRUCTIONS,
  DEFAULT_TACTICS,
  TRAINING_INTENSITIES,
  MANAGER_ORIGINS,
  MANAGER_SKILLS,
  MANAGER_AVATARS,
  getTacticProfile,
  fmtMoney,
  posCompat,
  calcTeamPower
} from './clubs.js';
import {
  App,
  makeISO,
  parseISO,
  formatShortDate,
  formatDayMonth,
  formatMonthYear,
  getTransferWindowStatus,
  getFinanceForecast,
  xpForNextLevel,
  getOpponentReport,
  getClubTacticalProfile,
  TACTIC_PRESETS,
  ensureValidRoles,
  getMatchImportance,
  migrateSave,
  getMyNextMatch,
  isTodayMatchDay,
  getDaysToNextMatch,
  getMonthEvents,
  getWeekEvents,
  sortTable,
  SCOUT_TIERS,
  ensureScoutingState,
  findMarketPlayer,
  ACHIEVEMENTS
} from './season.js';

const DOW_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function fmtOvrDelta(d) {
  const n = Number(d) || 0;
  if (n > 0) return `<span class="ovr-delta up" title="Evolução na temporada">▲+${n}</span>`;
  if (n < 0) return `<span class="ovr-delta down" title="Queda na temporada">▼${n}</span>`;
  return '';
}

/* =====================================================================
   12. RENDERIZAÇÃO DE TELAS & MODAIS
   ===================================================================== */
function renderHome() {
  document.getElementById('homeLogoSlot').innerHTML =
    `<img src="assets/logo-area-tecnica.webp" alt="Área Técnica" loading="eager" fetchpriority="high" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />` +
    `<div style="display:none;">${getOfficialLogoSVG()}</div>`;
  const btnLoad = document.getElementById('btnHomeLoad');
  const sub = document.getElementById('homeLoadSub');
  if (App.save && App.save.myClubId) {
    btnLoad.disabled = false;
    const c = getClub(App.save.myClubId);
    sub.textContent = `${c.name} • Série ${App.save.myDiv} (${App.save.season.year})`;
  } else {
    btnLoad.disabled = true;
    sub.textContent = 'Nenhum save encontrado';
  }
  showScreen('screenHome');
}

function renderClubSelect() {
  const q = (document.getElementById('clubSearch').value || '').trim().toLowerCase();
  document.querySelectorAll('#divTabs .div-tab').forEach(b => b.classList.toggle('active', b.dataset.div === App.divFilter));
  const list = CLUBS.filter(c => c.initDiv === App.divFilter && (!q || c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)));
  document.getElementById('clubsGrid').innerHTML = list.map(c => `
    <article class="card club-card ${App.selectedClubId === c.id ? 'selected' : ''}" data-action="pick-club" data-cid="${c.id}">
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="width:46px;height:46px;flex-shrink:0;">${getClubBadgeSVG(c, 46)}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-weight:900;font-size:0.94rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.name}</div>
          <div style="font-size:0.74rem;color:var(--muted);">${c.city} • OVR ${c.baseOvr}</div>
          <div style="font-size:0.7rem;color:#6ee7b7;">🏟 ${c.stadium} (${(c.cap / 1000).toFixed(0)}k)</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:0.72rem;color:var(--muted);border-top:1px solid var(--border);padding-top:7px;">
        <span>💰 ${fmtMoney(c.budget)}</span><span>🎯 ${c.goal}</span>
      </div>
    </article>
  `).join('') || '<p style="color:var(--muted);">Nenhum clube encontrado.</p>';

  const bar = document.getElementById('clubConfirmBar');
  if (App.selectedClubId) {
    const c = getClub(App.selectedClubId);
    document.getElementById('confirmBadge').innerHTML = getClubBadgeSVG(c, 42);
    document.getElementById('confirmName').textContent = c.name;
    document.getElementById('confirmMeta').textContent = `Série ${c.initDiv} • ${c.stadium} • Objetivo: ${c.goal}`;
    bar.classList.remove('hidden');
  } else bar.classList.add('hidden');
  showScreen('screenSelectClub');
}

function updateAdvanceButton(btn) {
  if (!btn) return;
  const s = App.save;
  if (!s || !s.season) return;
  if (s.season.seasonEnded) {
    btn.dataset.action = 'open-eos';
    btn.textContent = btn.id === 'btnCentralAdvance' ? '🏁 Encerrar Temporada' : '🏁 Encerrar';
    btn.classList.add('match-ready');
    btn.disabled = false;
  } else if (isTodayMatchDay()) {
    btn.dataset.action = 'play-next';
    btn.textContent = '⚽ Jogar Partida';
    btn.classList.add('match-ready');
    btn.disabled = false;
  } else {
    btn.dataset.action = 'advance-days';
    btn.textContent = '⏩ Avançar';
    btn.classList.remove('match-ready');
    btn.disabled = Boolean(App._advancing);
  }
}

function updateHeaderClock() {
  const s = App.save;
  if (!s || !s.season) return;
  const dateTxt = formatShortDate(s.season.date);
  const dateEl = document.getElementById('hdrDateText');
  const cdEl = document.getElementById('hdrCountdown');
  const cDateEl = document.getElementById('centralDateText');
  const cCdEl = document.getElementById('centralCountdown');

  if (dateEl) dateEl.textContent = dateTxt;
  if (cDateEl) cDateEl.textContent = dateTxt;

  let cdTxt = 'Fim da tabela';
  if (s.season.seasonEnded) cdTxt = 'Temporada encerrada';
  else if (isTodayMatchDay()) cdTxt = '⚽ Dia de Jogo!';
  else {
    const info = getDaysToNextMatch();
    if (info.days !== null) {
      cdTxt = info.days === 0 ? 'Hoje: rodada' : info.days === 1 ? 'Próx. jogo amanhã' : `Próx. jogo em ${info.days}d`;
    }
  }
  if (cdEl) cdEl.textContent = cdTxt;
  if (cCdEl) cCdEl.textContent = cdTxt;

  updateAdvanceButton(document.getElementById('btnHdrAdvance'));
  updateAdvanceButton(document.getElementById('btnCentralAdvance'));

  const playBtn = document.getElementById('btnCentralPlay');
  if (playBtn) {
    const nxt = getMyNextMatch();
    const hasMatch = Boolean(!s.season.seasonEnded && nxt && nxt.match);
    playBtn.disabled = !hasMatch || Boolean(App._advancing);
    playBtn.classList.toggle('hidden', !hasMatch);
    playBtn.textContent = '⚽ Jogar Partida';
  }
}

function highlightWeekStripDate(iso) {
  document.querySelectorAll('#centralWeekStrip .week-day').forEach(el => {
    el.classList.toggle('anim-active', el.dataset.iso === iso);
  });
}

function renderSidebarIdentity(c, s) {
  const logoSlot = document.getElementById('sidebarLogoSlot');
  if (logoSlot && !logoSlot.dataset.loaded) {
    logoSlot.innerHTML =
      `<img src="assets/logo-area-tecnica.webp" alt="Área Técnica" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />` +
      `<div style="display:none;">${getOfficialLogoSVG()}</div>`;
    logoSlot.dataset.loaded = '1';
  }
  const b = document.getElementById('sbClubBadge');
  const n = document.getElementById('sbClubName');
  const m = document.getElementById('sbClubMeta');
  if (b) b.innerHTML = getClubBadgeSVG(c, 32);
  if (n) n.textContent = c.name;
  if (m) m.textContent = `Série ${s.myDiv} • ${s.season.year}`;
  const ptsBadge = document.getElementById('sbCareerPtsBadge');
  if (ptsBadge) {
    const pts = (s.manager && s.manager.points) || 0;
    ptsBadge.textContent = String(pts);
    ptsBadge.classList.toggle('hidden', pts <= 0);
  }
}

function renderHub() {
  const s = App.save;
  if (!s) { renderHome(); return; }
  migrateSave(s);
  const c = getClub(s.myClubId);

  renderSidebarIdentity(c, s);
  const mobTitle = document.getElementById('hdrMobileTitle');
  if (mobTitle) mobTitle.textContent = c.name;
  const hb = document.getElementById('hdrBadge');
  const ht = document.getElementById('hdrTitle');
  const hm = document.getElementById('hdrMeta');
  if (hb) hb.innerHTML = getClubBadgeSVG(c, 34);
  if (ht) ht.textContent = c.name;
  if (hm) hm.textContent = `Série ${s.myDiv} • ${s.season.year} • ${fmtMoney(s.cash)}`;
  updateHeaderClock();

  if (!App.calViewYear || !App.calViewMonth) {
    const pNow = parseISO(s.season.date);
    App.calViewYear = pNow.y;
    App.calViewMonth = pNow.m;
  }

  ['central', 'calendar', 'tactics', 'comps', 'market', 'youth', 'finance', 'career'].forEach(t => {
    const cap = t[0].toUpperCase() + t.slice(1);
    const sec = document.getElementById('tab' + cap);
    if (sec) sec.classList.toggle('hidden', App.activeTab !== t);
  });
  document.querySelectorAll('.side-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === App.activeTab));

  if (App.activeTab === 'central') renderCentral();
  else if (App.activeTab === 'calendar') renderCalendar();
  else if (App.activeTab === 'tactics') renderTactics();
  else if (App.activeTab === 'comps') renderComps();
  else if (App.activeTab === 'market') renderMarket();
  else if (App.activeTab === 'youth') renderYouth();
  else if (App.activeTab === 'finance') renderFinance();
  else if (App.activeTab === 'career') renderCareer();

  showScreen('screenHub');
}

function renderCentral() {
  const s = App.save, sea = s.season, myClub = getClub(s.myClubId);
  const sq = s.squads[s.myClubId];

  const wb = document.getElementById('centralWelcomeBanner');
  if (wb) {
    if (!s.guideDismissed) {
      wb.classList.remove('hidden');
      wb.innerHTML = `
        <span>👋 Primeira vez por aqui? Aprenda a comandar seu clube em menos de 1 minuto.</span>
        <div class="welcome-strip-actions">
          <button type="button" class="btn btn-gold btn-sm" data-action="open-guide">📖 Ver guia rápido</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="dismiss-guide">Entendi</button>
        </div>
      `;
    } else {
      wb.classList.add('hidden');
      wb.innerHTML = '';
    }
  }

  // Faixa horizontal de 7 dias
  const week = getWeekEvents(sea.date);
  document.getElementById('centralWeekStrip').innerHTML = week.map(d => {
    const ev = d.event;
    const isMatch = ev && ev.kind === 'match';
    const isCopa = isMatch && ev.isCopa;
    const cls = [
      'week-day',
      d.isToday ? 'today' : '',
      isMatch ? (isCopa ? 'has-copa' : 'has-match') : ''
    ].filter(Boolean).join(' ');

    let tag = `<span class="wd-tag rest">Livre</span>`;
    if (isMatch) {
      const opp = getClub(ev.oppId);
      const loc = ev.isHome ? 'C' : 'F';
      tag = `<span class="wd-tag ${isCopa ? 'copa' : 'league'}">${isCopa ? '🏆' : loc} ${opp.name}</span>`;
    } else if (ev && ev.kind === 'window') {
      tag = `<span class="wd-tag win">${ev.type === 'open' ? 'Abre Jan.' : 'Fecha Jan.'}</span>`;
    }

    return `<div class="${cls}" data-iso="${d.iso}">
      <span class="wd-dow">${d.dowLbl}</span>
      <span class="wd-num tabular">${d.dayNum}</span>
      <span class="wd-mon">${d.monLbl}</span>
      ${tag}
    </div>`;
  }).join('');

  // Card 1: Próxima Partida
  const nxt = getMyNextMatch();
  const nextBox = document.getElementById('centralNextMatch');
  if (!nxt) {
    nextBox.innerHTML = `
      <div class="central-card-head"><span class="kicker">⚽ Próxima Partida</span></div>
      <p style="font-size:0.84rem;color:var(--muted);">Todas as competições de ${sea.year} foram encerradas!</p>
      <button class="btn btn-gold btn-sm" data-action="open-eos">🏁 Ver Resumo da Temporada</button>
    `;
  } else if (nxt.type === 'SIM_ONLY') {
    nextBox.innerHTML = `
      <div class="central-card-head"><span class="kicker">⚽ Próxima Partida</span></div>
      <p style="font-size:0.84rem;color:var(--muted);">Seu clube não atua na próxima rodada. Clique em Avançar para continuar.</p>
    `;
  } else {
    const h = getClub(nxt.match.h), a = getClub(nxt.match.a);
    const isHome = nxt.match.h === s.myClubId;
    const opp = isHome ? a : h;
    const tacLvl = (s.manager && s.manager.skills && s.manager.skills.tatica) || 1;
    const myPow = calcTeamPower(sq.slice(0, 11), s.formation, s.posture, s.style, isHome, s.trainingBonus, s.tactics, tacLvl);
    const oppPow = calcTeamPower(s.squads[opp.id].slice(0, 11), '4-3-3', 'equilibrado', 'toque', !isHome);
    const rep = getOpponentReport(s, opp.id);
    const imp = getMatchImportance(s, nxt);
    const impPill = imp.badge ? `<span class="match-imp-pill ${imp.isClassic ? 'classic' : 'decisive'}">${imp.badge}</span>` : '';
    const formHtml = rep.form.length
      ? rep.form.map(r => `<span class="form-pill ${r}">${r === 'W' ? 'V' : r === 'D' ? 'E' : 'D'}</span>`).join('')
      : `<span style="font-size:0.68rem;color:var(--muted);">${rep.pos ? `${rep.pos}º na Série ${rep.div}` : 'Início de temporada'}</span>`;
    nextBox.innerHTML = `
      <div class="central-card-head">
        <span class="kicker">⚽ Próxima Partida</span>
        <span style="font-size:0.7rem;font-weight:700;color:var(--gold);">${nxt.date ? formatShortDate(nxt.date) : ''}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:0.76rem;color:var(--muted);">
        <span>${nxt.label} • ${isHome ? 'Em Casa' : 'Fora de Casa'} (${h.stadium})</span>${impPill}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;background:var(--bg-2);padding:10px 12px;border-radius:10px;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          ${getClubBadgeSVG(myClub, 36)}
          <div><div style="font-weight:900;font-size:0.86rem;">${myClub.name}</div><div class="tabular" style="font-size:0.72rem;color:#6ee7b7;">OVR ${myPow.ovr}</div></div>
        </div>
        <span style="font-weight:900;color:var(--muted);">×</span>
        <div style="display:flex;align-items:center;gap:8px;text-align:right;min-width:0;">
          <div><div style="font-weight:900;font-size:0.86rem;">${opp.name}</div><div class="tabular" style="font-size:0.72rem;color:#fde68a;">OVR ${oppPow.ovr}</div></div>
          ${getClubBadgeSVG(opp, 36)}
        </div>
      </div>
      <div class="rival-report-mini">
        ${rep.h2h ? `<div class="rr-row tabular"><span>⚔️ <strong>Confronto Direto (H2H):</strong> ${rep.h2h.w}V ${rep.h2h.d}E ${rep.h2h.l}D • Último: <strong>${rep.h2h.last}</strong></span></div>` : ''}
        <div class="rr-row">
          <span><strong>${rep.formation}</strong> • ${rep.postureLbl} (${rep.styleLbl})</span>
          <span class="tabular" style="color:var(--gold);font-weight:800;">⭐ ${rep.star.name} (${rep.star.pos} ${rep.star.ovr})</span>
        </div>
        <div class="rr-row">
          <span style="color:var(--muted);">${rep.pos ? `${rep.pos}º (${rep.pts} pts)` : `Série ${rep.div}`}</span>
          <div class="form-pills">${formHtml}</div>
        </div>
        <div class="rr-tip">💡 ${rep.tip}</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-secondary btn-sm" style="flex:1;" data-action="switch-tab" data-tab="tactics">📋 Ir para Prancheta</button>
        ${isTodayMatchDay() ? `<button class="btn btn-primary btn-sm" style="flex:1;" data-action="play-next">⚽ Jogar Agora</button>` : ''}
      </div>
    `;
  }

  // Card 2: Situação no Campeonato
  const tbl = sortTable(sea.leagues[s.myDiv].table);
  const posIdx = tbl.findIndex(x => x.id === s.myClubId);
  const row = tbl[posIdx] || { pts: 0, j: 0, v: 0, e: 0, d: 0 };
  const last5 = (sea.myLog || []).slice(-5).map(entry => {
    const isH = entry.h === s.myClubId;
    const mg = isH ? entry.hg : entry.ag;
    const og = isH ? entry.ag : entry.hg;
    let r = mg > og ? 'W' : mg < og ? 'L' : 'D';
    if (r === 'D' && entry.penH !== null && entry.penA !== null) {
      r = ((isH ? entry.penH : entry.penA) > (isH ? entry.penA : entry.penH)) ? 'W' : 'L';
    }
    return `<span class="form-pill ${r}">${r === 'W' ? 'V' : r === 'D' ? 'E' : 'D'}</span>`;
  }).join('');
  const inCopa = sea.copa.active && sea.copa.matches.some(m => m.h === s.myClubId || m.a === s.myClubId);
  const copaTxt = sea.copa.champion === s.myClubId
    ? '🏆 Campeão!'
    : inCopa
      ? `Ativo (${sea.copa.names[sea.copa.round]})`
      : sea.copa.active ? 'Eliminado' : `Encerrada`;

  // Recorte compacto de 5 times centralizado no clube do usuário
  let startIdx = Math.max(0, (posIdx >= 0 ? posIdx : 0) - 2);
  let endIdx = Math.min(tbl.length, startIdx + 5);
  if (endIdx - startIdx < 5) startIdx = Math.max(0, endIdx - 5);
  const sliceRows = tbl.slice(startIdx, endIdx).map((r, offset) => {
    const pos = startIdx + offset + 1;
    const cl = getClub(r.id);
    const sg = (r.gp || 0) - (r.gc || 0);
    const isMe = r.id === s.myClubId;
    return `<tr class="${isMe ? 'me-row' : ''}">
      <td class="tabular">${pos}º</td>
      <td class="mt-club">${cl ? cl.name : r.id}</td>
      <td class="tabular">${r.j || 0}</td>
      <td class="tabular">${sg > 0 ? `+${sg}` : sg}</td>
      <td class="tabular"><strong>${r.pts || 0}</strong></td>
    </tr>`;
  }).join('');

  const miniTableHtml = tbl.length ? `
    <table class="mini-table" aria-label="Recorte da classificação">
      <thead><tr><th>#</th><th>Clube</th><th>J</th><th>SG</th><th>Pts</th></tr></thead>
      <tbody>${sliceRows}</tbody>
    </table>` : '';

  document.getElementById('centralStanding').innerHTML = `
    <div class="central-card-head">
      <span class="kicker">🏆 Situação no Campeonato</span>
      <button class="btn btn-secondary btn-sm" data-action="switch-tab" data-tab="comps">Ver Tabela</button>
    </div>
    <div style="display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;" class="tabular">
      <div><span style="font-size:1.65rem;font-weight:900;color:var(--gold);">${posIdx >= 0 ? `${posIdx + 1}º` : '—'}</span> <span style="font-size:0.8rem;color:var(--muted);">Série ${s.myDiv}</span></div>
      <div style="font-size:0.86rem;"><strong>${row.pts} pts</strong> <span style="color:var(--muted);">(${row.j}j • ${row.v}V ${row.e}E ${row.d}D)</span></div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.78rem;">
      <span style="color:var(--muted);">Últimos 5:</span>
      <div class="form-pills">${last5 || '<span style="color:var(--muted);font-size:0.72rem;">Sem jogos ainda</span>'}</div>
    </div>
    ${miniTableHtml}
    <div style="font-size:0.78rem;color:var(--muted);border-top:1px solid var(--border);padding-top:8px;">
      Copa do Brasil: <strong style="color:var(--text);">${copaTxt}</strong>
    </div>
  `;

  // Card 3: Resumo do Clube
  const win = getTransferWindowStatus(sea.date);
  const focus = TRAINING_FOCUSES[s.trainingFocus || 'equilibrado'] || TRAINING_FOCUSES.equilibrado;
  const injuredCount = sq.filter(p => p.injury > 0).length;
  const suspCount = sq.filter(p => p.susp > 0).length;

  const board = s.board || { confidence: 68, ultimatum: null };
  const bConf = Math.max(0, Math.min(100, Number(board.confidence) ?? 68));
  const bCol = bConf >= 60 ? '#10b981' : bConf >= 35 ? '#f59e0b' : '#ef4444';
  const ultHtml = board.ultimatum
    ? `<div class="ultimatum-box"><strong>🚨 ULTIMATO DA DIRETORIA:</strong> Conquiste pelo menos <strong>${board.ultimatum.targetPts} pts</strong> nos próximos <strong>${board.ultimatum.gamesLeft}</strong> jogo(s) (atual: ${board.ultimatum.earnedPts} pts).</div>`
    : '';

  document.getElementById('centralClubSummary').innerHTML = `
    <div class="central-card-head">
      <span class="kicker">📊 Resumo do Clube</span>
      <span class="window-pill ${win.open ? 'open' : 'closed'}">${win.open ? '🟢 Janela Aberta' : '🔴 Janela Fechada'}</span>
    </div>
    <div class="board-conf-box tabular">
      <div class="board-conf-head"><span>🏛️ Confiança da Diretoria</span><strong style="color:${bCol};">${bConf}%</strong></div>
      <div class="board-conf-track"><div class="board-conf-fill" style="width:${bConf}%;background:${bCol};"></div></div>
    </div>
    ${ultHtml}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;" class="tabular">
      <div style="background:var(--bg-2);padding:8px 10px;border-radius:9px;">
        <div style="font-size:0.68rem;color:var(--muted);">Caixa Atual</div>
        <div style="font-weight:900;font-size:0.98rem;color:var(--gold);">${fmtMoney(s.cash)}</div>
      </div>
      <div style="background:var(--bg-2);padding:8px 10px;border-radius:9px;">
        <div style="font-size:0.68rem;color:var(--muted);">DM / Suspensos</div>
        <div style="font-weight:900;font-size:0.92rem;">🚑 ${injuredCount} • 🟥 ${suspCount}</div>
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.78rem;background:var(--bg-2);padding:8px 10px;border-radius:9px;">
      <span>Treino: <strong>${focus.icon} ${focus.lbl}</strong></span>
      <button class="btn btn-secondary btn-sm" style="padding:4px 8px;font-size:0.7rem;" data-action="switch-tab" data-tab="calendar">Trocar</button>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-secondary btn-sm" style="flex:1;" data-action="switch-tab" data-tab="finance">💰 Finanças</button>
      <button class="btn btn-secondary btn-sm" style="flex:1;" data-action="switch-tab" data-tab="market">🔁 Mercado</button>
    </div>
  `;

  // Card 4: Caixa de Avisos / Pendências
  const alerts = [];
  if (board.ultimatum) alerts.push({ date: 'Urgente', txt: `🚨 Ultimato: faça ${board.ultimatum.targetPts} pts em ${board.ultimatum.gamesLeft} jogo(s) (atual: ${board.ultimatum.earnedPts}).`, hl: true });
  if (isTodayMatchDay()) alerts.push({ date: 'Hoje', txt: '⚽ Dia de jogo! Confira sua escalação e entre em campo.', hl: true });
  else if (sea.seasonEnded) alerts.push({ date: 'Fim', txt: '🏁 Temporada encerrada — veja o resumo e propostas.', hl: true });
  if (win.open) alerts.push({ date: formatDayMonth(win.ends), txt: `🟢 ${win.label}`, hl: false });
  (s.recentNews || []).slice(0, 4).forEach(n => {
    alerts.push({ date: n.date ? formatDayMonth(n.date) : '', txt: n.txt, hl: false });
  });

  document.getElementById('centralNotices').innerHTML = `
    <div class="central-card-head">
      <span class="kicker">📬 Avisos &amp; Pendências</span>
      <button class="btn btn-secondary btn-sm" data-action="switch-tab" data-tab="calendar">Ver Agenda</button>
    </div>
    <div class="notice-list">
      ${alerts.slice(0, 4).map(a => `
        <div class="notice-item ${a.hl ? 'highlight' : ''}">
          <span>${a.txt}</span>
          ${a.date ? `<span class="notice-date tabular">${a.date}</span>` : ''}
        </div>
      `).join('') || `<div class="notice-item"><span>Sem pendências no momento. Avance os dias!</span></div>`}
    </div>
  `;
}

function renderCalendar() {
  const s = App.save, sea = s.season;
  const pNow = parseISO(sea.date);
  const year = App.calViewYear || pNow.y;
  const month = App.calViewMonth || pNow.m;

  document.getElementById('calMonthTitle').textContent = formatMonthYear(year, month);
  const win = getTransferWindowStatus(sea.date);
  const winPill = document.getElementById('calWindowPill');
  if (winPill) {
    winPill.className = `window-pill ${win.open ? 'open' : 'closed'}`;
    winPill.textContent = win.open ? `🟢 ${win.shortLabel}` : `🔴 ${win.shortLabel}`;
  }

  const events = getMonthEvents(year, month);
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  let html = '';
  for (let i = 0; i < firstDow; i++) html += `<div class="cal-cell empty"></div>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = makeISO(year, month, d);
    const ev = events.get(iso);
    const isToday = iso === sea.date;
    const isSel = iso === App.calSelectedDate;
    const cls = [
      'cal-cell',
      isToday ? 'today' : '',
      isSel ? 'selected' : '',
      ev ? 'has-match' : ''
    ].filter(Boolean).join(' ');

    let inner = `<span class="cal-day-num tabular">${d}</span>`;
    if (ev && ev.kind === 'match') {
      const opp = getClub(ev.oppId);
      const loc = ev.isHome ? 'C' : 'F';
      if (ev.status === 'played') {
        const resLbl = ev.result === 'W' ? 'V' : ev.result === 'D' ? 'E' : 'D';
        inner += `<span class="cal-chip res-${ev.result}">${resLbl} ${ev.hg}×${ev.ag} ${opp.name}</span>`;
      } else {
        inner += `<span class="cal-chip ${ev.isCopa ? 'copa' : 'league'}">${ev.isCopa ? '🏆' : loc} ${opp.name}</span>`;
      }
      if (ev.windowNote) inner += `<span class="cal-win-dot">● Janela</span>`;
    } else if (ev && ev.kind === 'window') {
      inner += `<span class="cal-win-dot">${ev.type === 'open' ? '🟢 Jan.' : '🔴 Jan.'}</span>`;
    }

    html += `<button type="button" class="${cls}" data-action="cal-pick-day" data-iso="${iso}">${inner}</button>`;
  }

  document.getElementById('calGrid').innerHTML = html;

  // Lista cronológica completa de Jogos do Mês (coluna direita)
  const monthMatches = Array.from(events.values())
    .filter(ev => ev.kind === 'match')
    .sort((a, b) => a.date.localeCompare(b.date));

  const countEl = document.getElementById('calMonthCount');
  if (countEl) countEl.textContent = `${monthMatches.length} jogo${monthMatches.length === 1 ? '' : 's'}`;

  const listEl = document.getElementById('calMonthList');
  if (listEl) {
    listEl.innerHTML = monthMatches.length ? monthMatches.map(ev => {
      const p = parseISO(ev.date);
      const opp = getClub(ev.oppId);
      const dateStr = `${DOW_SHORT[p.dow]}, ${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}`;
      const compTxt = ev.isCopa ? 'Copa do Brasil' : ev.comp;
      const locTxt = ev.isHome ? 'Casa' : 'Fora';
      const isSel = ev.date === App.calSelectedDate;
      const isToday = ev.date === sea.date;

      let badgeHtml = '';
      if (ev.status === 'played') {
        const resLbl = ev.result === 'W' ? 'V' : ev.result === 'D' ? 'E' : 'D';
        badgeHtml = `<span class="cmr-badge tabular ${ev.result}">${resLbl} ${ev.hg}×${ev.ag}</span>`;
      } else if (isToday) {
        badgeHtml = `<span class="cmr-badge today">Hoje</span>`;
      } else {
        badgeHtml = `<span class="cmr-badge pending">A disputar</span>`;
      }

      return `<button type="button" class="cal-match-row ${isSel ? 'selected' : ''} ${isToday ? 'today-row' : ''}" data-action="cal-pick-day" data-iso="${ev.date}">
        <div style="width:28px;height:28px;flex-shrink:0;">${getClubBadgeSVG(opp, 28)}</div>
        <div class="cmr-info">
          <div class="cmr-top tabular">${dateStr} • ${compTxt} (${locTxt})</div>
          <div class="cmr-opp">${opp.name}</div>
        </div>
        ${badgeHtml}
      </button>`;
    }).join('') : `<p style="font-size:0.8rem;color:var(--muted);">Nenhum jogo agendado neste mês.</p>`;
  }

  renderCalendarDayDetail(App.calSelectedDate || sea.date, events);
}

function renderCalendarDayDetail(iso, eventsMap = null) {
  const box = document.getElementById('calDayDetail');
  if (!box) return;
  const p = parseISO(iso);
  const events = eventsMap || getMonthEvents(p.y, p.m);
  const ev = events.get(iso);

  if (!ev) {
    box.innerHTML = `
      <span class="kicker">${formatShortDate(iso)}</span>
      <p style="font-size:0.8rem;color:var(--muted);margin-top:6px;">Dia livre para descanso, recuperação física e ajustes táticos no CT.</p>
    `;
    return;
  }

  if (ev.kind === 'window') {
    box.innerHTML = `
      <span class="kicker">${formatShortDate(iso)}</span>
      <h4 style="margin:6px 0 4px;">${ev.type === 'open' ? '🟢' : '🔴'} ${ev.label}</h4>
      <p style="font-size:0.78rem;color:var(--muted);">Negociações entre clubes ficam ${ev.type === 'open' ? 'liberadas' : 'encerradas'}. Agentes livres, renovações e base seguem ativos o ano todo.</p>
    `;
    return;
  }

  const h = getClub(ev.h), a = getClub(ev.a);
  const imp = getMatchImportance(App.save, ev);
  const impPill = imp.badge ? `<span class="match-imp-pill ${imp.isClassic ? 'classic' : 'decisive'}" style="margin-top:4px;">${imp.badge}</span>` : '';
  const isPlayed = ev.status === 'played';
  const resTxt = isPlayed
    ? (ev.result === 'W' ? 'Vitória' : ev.result === 'D' ? 'Empate' : 'Derrota')
    : (ev.isHome ? 'Em Casa' : 'Fora de Casa');
  const resCol = isPlayed
    ? (ev.result === 'W' ? 'var(--emerald)' : ev.result === 'D' ? '#cbd5e1' : '#fca5a5')
    : 'var(--gold)';

  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
      <span class="kicker">${ev.label}</span>
      <span style="font-size:0.72rem;font-weight:800;color:${resCol};">${resTxt}</span>
    </div>
    ${impPill}
    <div style="font-size:0.74rem;color:var(--muted);margin-top:2px;">${formatShortDate(iso)} • 🏟 ${h.stadium}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin:10px 0;background:var(--bg-2);padding:10px;border-radius:10px;">
      <div style="text-align:center;flex:1;">${getClubBadgeSVG(h, 36)}<div style="font-weight:800;font-size:0.76rem;margin-top:3px;">${h.name}</div></div>
      <div class="tabular" style="font-weight:900;font-size:1.2rem;padding:0 8px;">${isPlayed ? `${ev.hg} × ${ev.ag}` : '×'}</div>
      <div style="text-align:center;flex:1;">${getClubBadgeSVG(a, 36)}<div style="font-weight:800;font-size:0.76rem;margin-top:3px;">${a.name}</div></div>
    </div>
    ${isPlayed && ev.penH !== null ? `<div style="text-align:center;font-size:0.74rem;color:var(--gold);font-weight:800;">Pênaltis: ${ev.penH} × ${ev.penA}</div>` : ''}
    ${!isPlayed && iso === App.save.season.date && isTodayMatchDay()
      ? `<button class="btn btn-primary btn-sm" style="width:100%;" data-action="play-next">⚽ Jogar Partida ao Vivo</button>`
      : ''}
  `;
}

const SQUAD_SECTOR_MAP = {
  GOL: ['GOL'],
  DEF: ['ZAG', 'LAT'],
  MEI: ['VOL', 'MEI'],
  ATA: ['PON', 'ATA']
};
const POS_ORDER = { GOL: 0, ZAG: 1, LAT: 2, VOL: 3, MEI: 4, PON: 5, ATA: 6 };

function renderTactics() {
  const sub = App.tacticsSubTab || 'tatica';
  document.querySelectorAll('#tacticsSubTabBar .subtab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.val === sub);
  });
  const elTac = document.getElementById('subTacticsTatica');
  const elEle = document.getElementById('subTacticsElenco');
  const elTre = document.getElementById('subTacticsTreinos');
  if (elTac) elTac.classList.toggle('hidden', sub !== 'tatica');
  if (elEle) elEle.classList.toggle('hidden', sub !== 'elenco');
  if (elTre) elTre.classList.toggle('hidden', sub !== 'treinos');

  if (sub === 'elenco') renderSquadFull();
  else if (sub === 'treinos') renderTrainingSubTab();
  else renderTacticsBoard();
}

function renderTacticsBoard() {
  const s = App.save, c = getClub(s.myClubId), sq = s.squads[s.myClubId];
  const tactics = { ...DEFAULT_TACTICS, ...(s.tactics || {}) };
  s.tactics = tactics;
  const slots = FORMATIONS[s.formation] || FORMATIONS['4-3-3'];

  // Abas mobile (Titulares / Reservas)
  const mobTab = App.tacticsMobileTab === 'bench' ? 'bench' : 'pitch';
  const mainGrid = document.getElementById('tacticsMainGrid');
  if (mainGrid) {
    mainGrid.classList.toggle('show-pitch', mobTab === 'pitch');
    mainGrid.classList.toggle('show-bench', mobTab === 'bench');
  }
  document.querySelectorAll('.tac-mtab').forEach(b => {
    b.classList.toggle('active', b.dataset.val === mobTab);
  });
  const benchTabCount = document.getElementById('tacBenchTabCount');
  if (benchTabCount) benchTabCount.textContent = String(Math.max(0, sq.length - 11));

  document.querySelectorAll('#formGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.formation));
  document.querySelectorAll('#postureGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.posture));
  document.querySelectorAll('#styleGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.style));

  // Destaque de atalho tático ativo
  document.querySelectorAll('#tacticPresetsBox .tac-preset-btn').forEach(b => {
    const pr = TACTIC_PRESETS[b.dataset.val];
    const match = pr
      && s.posture === pr.posture
      && s.style === pr.style
      && Object.keys(pr.tactics).every(k => tactics[k] === pr.tactics[k]);
    b.classList.toggle('active', Boolean(match));
  });

  const tacLvl = (s.manager && s.manager.skills && s.manager.skills.tatica) || 1;
  const pow = calcTeamPower(sq.slice(0, 11), s.formation, s.posture, s.style, true, s.trainingBonus, tactics, tacLvl);
  document.getElementById('teamRatingsBar').innerHTML = `
    <span>ATQ <strong style="color:var(--text);">${pow.atq}</strong></span>
    <span>MEI <strong style="color:var(--text);">${pow.mei}</strong></span>
    <span>DEF <strong style="color:var(--text);">${pow.def}</strong></span>
    <span>OVR <strong style="color:var(--gold);">${pow.ovr}</strong></span>
  `;

  // Alerta discreto de coerência em 1 linha
  const cohEl = document.getElementById('tacticCoherenceAlert');
  if (cohEl) {
    const starters = sq.slice(0, 11);
    const tiredCount = starters.filter(p => p && p.energy < 65).length;
    const unavailCount = starters.filter(p => p && (p.injury > 0 || p.susp > 0)).length;
    let alertMsg = '';
    if (unavailCount > 0) {
      alertMsg = `⚠️ ${unavailCount} titular(es) indisponível(is) (lesão/suspensão) — clique em "Melhor 11" ou troque na mesa.`;
    } else if ((s.posture === 'pressao' || tactics.pressing === 'alta' || tactics.tempo === 'intenso') && tiredCount >= 3) {
      alertMsg = `⚠️ Tática exigente com ${tiredCount} titulares abaixo de 65% de energia — considere poupar ou reduzir o ritmo.`;
    } else if (s.posture === 'retranca' && tactics.lineHeight === 'alta') {
      alertMsg = `⚠️ Retranca com linha alta abre espaço nas costas — ajuste a linha defensiva para Baixa ou Média.`;
    }
    if (alertMsg) {
      cohEl.textContent = alertMsg;
      cohEl.classList.remove('hidden');
    } else {
      cohEl.classList.add('hidden');
    }
  }

  // Raio-X por Setor vs Próximo Rival
  const nxt = getMyNextMatch();
  const xrayEl = document.getElementById('tacticsSectorXray');
  if (xrayEl) {
    if (nxt && nxt.match) {
      const isHome = nxt.match.h === s.myClubId;
      const oppId = isHome ? nxt.match.a : nxt.match.h;
      const oppClub = getClub(oppId);
      const oppProf = getClubTacticalProfile(oppClub);
      const oppPow = calcTeamPower(
        s.squads[oppId].slice(0, 11),
        oppProf.formation,
        oppProf.posture,
        oppProf.style,
        !isHome
      );
      const sectors = [
        { lbl: 'Ataque', me: pow.atq, opp: oppPow.atq },
        { lbl: 'Meio-Campo', me: pow.mei, opp: oppPow.mei },
        { lbl: 'Defesa', me: pow.def, opp: oppPow.def }
      ];
      xrayEl.innerHTML = `
        <div class="xray-head">
          <span class="kicker">📊 Raio-X por Setor vs ${oppClub.name}</span>
          <span class="tabular" style="font-size:0.7rem;color:var(--muted);">${c.name} ${pow.ovr} × ${oppPow.ovr} ${oppClub.name}</span>
        </div>
        <div class="sector-xray-list tabular">
          ${sectors.map(sc => {
            const total = Math.max(1, sc.me + sc.opp);
            const mePct = Math.round((sc.me / total) * 100);
            const diff = sc.me - sc.opp;
            const dCol = diff > 0 ? '#6ee7b7' : diff < 0 ? '#fca5a5' : 'var(--muted)';
            const dTxt = diff > 0 ? `+${diff}` : String(diff);
            return `
              <div class="sx-row">
                <div class="sx-top">
                  <strong>${sc.me}</strong>
                  <span>${sc.lbl} <em style="color:${dCol};">(${dTxt})</em></span>
                  <strong>${sc.opp}</strong>
                </div>
                <div class="sx-track">
                  <div class="sx-me" style="width:${mePct}%;"></div>
                  <div class="sx-opp" style="width:${100 - mePct}%;"></div>
                </div>
              </div>`;
          }).join('')}
        </div>
      `;
    } else {
      xrayEl.innerHTML = `
        <span class="kicker">📊 Raio-X por Setor</span>
        <p style="font-size:0.78rem;color:var(--muted);margin-top:8px;">Sem próximo adversário agendado no momento.</p>
      `;
    }
  }

  // 4 instruções táticas
  const instBox = document.getElementById('tacticInstructionsBox');
  if (instBox) {
    instBox.innerHTML = Object.entries(TACTIC_INSTRUCTIONS).map(([key, cfg]) => `
      <div class="tactic-inst-row">
        <div class="tactic-inst-lbl">${cfg.lbl}</div>
        <div class="seg-group" style="width:100%;">
          ${cfg.opts.map(opt => `
            <button type="button" class="seg-btn ${tactics[key] === opt.val ? 'active' : ''}" data-action="set-tactic-inst" data-key="${key}" data-val="${opt.val}">${opt.lbl}</button>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  // Resumo visual de impacto da tática
  const impactBox = document.getElementById('tacticImpactSummary');
  if (impactBox) {
    const { summary } = getTacticProfile(s.posture, s.style, tactics);
    const items = [
      { lbl: 'Ataque', val: summary.atq, col: '#10b981' },
      { lbl: 'Defesa', val: summary.def, col: '#38bdf8' },
      { lbl: 'Posse', val: summary.poss, col: '#f59e0b' },
      { lbl: 'Desgaste Físico', val: summary.fat, col: summary.fat >= 72 ? '#ef4444' : summary.fat >= 55 ? '#f59e0b' : '#10b981' }
    ];
    impactBox.innerHTML = items.map(it => `
      <div class="ti-row">
        <span class="ti-lbl">${it.lbl}</span>
        <div class="ti-track"><div class="ti-fill" style="width:${it.val}%;background:${it.col};"></div></div>
        <span class="ti-val">${it.val}</span>
      </div>
    `).join('');
  }

  // Relatório do Rival (sempre aberto)
  ensureValidRoles(s);
  const roles = s.roles || {};
  const rrEl = document.getElementById('tacticsRivalReport');
  if (rrEl) {
    if (nxt && nxt.match) {
      const oppId = nxt.match.h === s.myClubId ? nxt.match.a : nxt.match.h;
      const rep = getOpponentReport(s, oppId);
      const fHtml = rep.form.length
        ? rep.form.map(r => `<span class="form-pill ${r}">${r === 'W' ? 'V' : r === 'D' ? 'E' : 'D'}</span>`).join('')
        : `<span style="color:var(--muted);font-size:0.72rem;">Sem jogos ainda</span>`;
      rrEl.innerHTML = `
        <div class="rr-open-head">
          <span class="kicker">🔍 Relatório do Rival: ${rep.clubName}</span>
        </div>
        <div class="rr-body tabular">
          <div class="rr-row"><span><strong>Formação / Estilo:</strong> ${rep.formation} • ${rep.postureLbl} (${rep.styleLbl})</span></div>
          <div class="rr-row"><span><strong>Principal Destaque:</strong> ⭐ ${rep.star.name} (${rep.star.pos} • OVR ${rep.star.ovr})</span></div>
          <div class="rr-row"><span><strong>Situação:</strong> ${rep.pos ? `${rep.pos}º na Série ${rep.div} (${rep.pts} pts)` : `Série ${rep.div}`}</span><div class="form-pills">${fHtml}</div></div>
          <div class="rr-row"><span><strong>⚔️ Histórico (H2H):</strong> ${rep.h2h ? `${rep.h2h.w}V ${rep.h2h.d}E ${rep.h2h.l}D • Último: ${rep.h2h.last}` : 'Primeiro confronto na carreira'}</span></div>
          <div class="rr-tip">💡 ${rep.tip}</div>
        </div>
      `;
    } else {
      rrEl.innerHTML = `<div class="rr-open-head"><span class="kicker">🔍 Relatório do Rival</span></div><div class="rr-body" style="color:var(--muted);">Nenhum adversário agendado no momento.</div>`;
    }
  }

  // Seletores customizados de Capitão, Pênalti e Falta (sem bug de select nativo)
  const rolesBox = document.getElementById('squadRolesBox');
  if (rolesBox) {
    const defs = [
      { key: 'captainId', lbl: '©️ Capitão', outfield: false },
      { key: 'penaltyId', lbl: '⚽ Batedor de Pênaltis', outfield: true },
      { key: 'freeKickId', lbl: '🎯 Batedor de Faltas', outfield: true }
    ];
    rolesBox.innerHTML = defs.map(d => {
      const pool = sq.filter(p => !d.outfield || p.pos !== 'GOL');
      const cur = pool.find(p => p.id === roles[d.key]) || pool[0];
      const isOpen = App.openRolePicker === d.key;
      return `
        <div class="role-field role-picker ${isOpen ? 'open' : ''}">
          <span class="role-field-lbl">${d.lbl}</span>
          <button type="button" class="role-picker-btn" data-action="toggle-role-picker" data-role="${d.key}" aria-expanded="${isOpen ? 'true' : 'false'}">
            <span class="rp-cur">${cur ? `${cur.pos} • ${cur.name} (${cur.ovr})` : 'Selecionar'}</span>
            <span class="rp-chev">▾</span>
          </button>
          ${isOpen ? `
            <div class="role-picker-menu" role="listbox">
              ${pool.map(p => `
                <button type="button" class="role-picker-opt ${p.id === roles[d.key] ? 'active' : ''}" data-action="pick-role-opt" data-role="${d.key}" data-pid="${p.id}">
                  <span class="pos-b pos-${p.pos}">${p.pos}</span>
                  <span class="rp-opt-name">${p.name}</span>
                  <strong class="tabular rp-opt-ovr">${p.ovr}</strong>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>`;
    }).join('');
  }

  // Mesa Tática: 11 titulares com selos diretos (C, P, F, Suspensão, DM)
  const pitch = document.getElementById('tacticalPitch');
  pitch.querySelectorAll('.pitch-node').forEach(n => n.remove());
  sq.slice(0, 11).forEach((p, i) => {
    const sl = slots[i];
    const comp = posCompat(p.pos, sl.r);
    const dotCol = (p.susp > 0 || p.injury > 0) ? '#ef4444' : comp === 1 ? '#10b981' : comp >= 0.85 ? '#f59e0b' : '#ef4444';
    const roleMarks = [];
    if (p.id === roles.captainId) roleMarks.push('<span class="role-chip rc-c" title="Capitão">C</span>');
    if (p.id === roles.penaltyId) roleMarks.push('<span class="role-chip rc-p" title="Batedor de Pênaltis">P</span>');
    if (p.id === roles.freeKickId) roleMarks.push('<span class="role-chip rc-f" title="Batedor de Faltas">F</span>');
    const statusChip = p.injury > 0
      ? `<span class="node-status ns-dm" title="Lesionado (${p.injury}d)">DM</span>`
      : p.susp > 0
        ? `<span class="node-status ns-red" title="Suspenso (${p.susp}j)">🟥</span>`
        : '';

    const div = document.createElement('div');
    div.className = `pitch-node ${App.selectedSquadIdx === i ? 'selected' : ''}`;
    div.style.left = `${sl.x}%`; div.style.top = `${sl.y}%`;
    div.dataset.action = 'click-player'; div.dataset.idx = i;
    div.innerHTML = `
      <div class="jersey tabular" style="background:${sl.r === 'GOL' ? '#d97706' : c.c1};">
        ${p.num}<span class="compat-dot" style="background:${dotCol};"></span>${statusChip}
        ${roleMarks.length ? `<div class="role-chips-row">${roleMarks.join('')}</div>` : ''}
      </div>
      <div class="node-lbl">${p.short} <span style="color:var(--gold);">${p.ovr}</span></div>
      <div class="e-bar"><div style="width:${p.energy}%;background:${p.energy > 65 ? '#10b981' : p.energy > 38 ? '#f59e0b' : '#ef4444'};"></div></div>
    `;
    pitch.appendChild(div);
  });

  // Painel Lateral: SOMENTE reservas (índice 11+)
  const selIdx = App.selectedSquadIdx;
  const comparingStarter = selIdx !== null && selIdx >= 0 && selIdx < 11 && sq[selIdx] ? sq[selIdx] : null;
  const compareSlot = comparingStarter && slots[selIdx] ? slots[selIdx].r : null;
  const hintEl = document.getElementById('benchCompareHint');
  if (hintEl) {
    if (comparingStarter) {
      hintEl.innerHTML = `Trocando <strong style="color:var(--gold);">${comparingStarter.short}</strong> (${compareSlot} ${comparingStarter.ovr}) <button type="button" class="btn btn-secondary btn-xs" data-action="open-player" data-idx="${selIdx}">ℹ️ Ver Ficha</button>`;
    } else if (selIdx !== null && selIdx >= 11 && sq[selIdx]) {
      hintEl.innerHTML = `<strong style="color:var(--gold);">${sq[selIdx].short}</strong> <button type="button" class="btn btn-secondary btn-xs" data-action="open-player" data-idx="${selIdx}">ℹ️ Ver Ficha</button>`;
    } else {
      hintEl.textContent = 'Toque em 2 jogadores para trocar';
    }
  }

  const renderReserveRow = (p, i, subNum = null) => {
    const ene = Math.round(p.energy);
    const eneCol = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
    let compareHtml = '';
    if (comparingStarter && compareSlot) {
      const fit = getFitBadge(p.pos, compareSlot);
      const diff = p.ovr - comparingStarter.ovr;
      const dCls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'eq';
      const dTxt = diff > 0 ? `+${diff}` : diff === 0 ? '=' : String(diff);
      compareHtml = `<div class="res-compare">
        <span class="sub-fit-pill ${fit.cls}">${fit.label}</span>
        <span class="ovr-delta-pill ${dCls}">${dTxt}</span>
      </div>`;
    }
    const roleTags = [
      p.id === roles.captainId ? '<span class="cap-pill" title="Capitão">C</span>' : '',
      p.id === roles.penaltyId ? '<span class="cap-pill" title="Pênalti">P</span>' : '',
      p.id === roles.freeKickId ? '<span class="cap-pill" title="Falta">F</span>' : ''
    ].filter(Boolean).join('');

    return `
      <div class="squad-row res-row ${App.selectedSquadIdx === i ? 'selected' : ''}" data-action="click-player" data-idx="${i}">
        ${subNum !== null ? `<span class="res-num tabular">${subNum}</span>` : ''}
        <span class="pos-b pos-${p.pos}">${p.pos}</span>
        <div class="res-main">
          <div class="res-name">
            ${p.short}${roleTags} ${p.trait ? TRAITS[p.trait].icon : ''}
            ${p.susp ? `<span style="color:#fca5a5;font-size:0.66rem;">🟥${p.susp}j</span>` : ''}
            ${p.injury ? `<span style="color:#fcd34d;font-size:0.66rem;">DM ${p.injury}d</span>` : ''}
          </div>
          ${compareHtml}
        </div>
        <span class="tabular" style="font-weight:800;font-size:0.82rem;color:var(--gold);">${p.ovr}</span>
        <span class="tabular" style="font-size:0.72rem;color:${eneCol};font-weight:700;min-width:32px;text-align:right;">${ene}%</span>
        <button type="button" class="icon-pill" style="width:26px;height:26px;font-size:0.72rem;" data-action="open-player" data-idx="${i}" title="Ficha">ℹ️</button>
      </div>`;
  };

  const related = sq.slice(11, 22);
  const unrelated = sq.slice(22);
  const benchHtml = [
    `<div class="bench-section-hdr"><span>Relacionados para o Jogo (${related.length})</span><span class="bench-sec-tag">Banco</span></div>`,
    related.length
      ? related.map((p, k) => renderReserveRow(p, 11 + k, k + 1)).join('')
      : `<div class="bench-empty">Nenhum reserva relacionado.</div>`,
    unrelated.length ? `<div class="bench-section-hdr bench-sec-div"><span>Não Relacionados (${unrelated.length})</span><span class="bench-sec-tag muted">Fora</span></div>` : '',
    unrelated.map((p, k) => renderReserveRow(p, 22 + k, null)).join('')
  ].join('');

  document.getElementById('benchList').innerHTML = benchHtml;
}

function getSquadStatusInfo(p, origIdx) {
  if (p.injury > 0) return { cls: 'inj', lbl: `🚑 ${p.injury}d` };
  if (p.susp > 0) return { cls: 'susp', lbl: `🟥 ${p.susp}j` };
  if (origIdx < 11) return { cls: 'starter', lbl: 'Titular' };
  return { cls: 'bench', lbl: 'Banco' };
}

function renderSquadFull() {
  const s = App.save, sq = s.squads[s.myClubId];
  const sector = App.squadSector || 'ALL';
  const groupFilter = App.squadFilter || 'all';
  const sortBy = App.squadSort || 'pos';

  document.querySelectorAll('#squadSectorGroup .seg-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.val === sector);
  });
  document.querySelectorAll('#squadFilterGroup .sf-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.val === groupFilter);
  });
  const sortSel = document.getElementById('squadSortSelect');
  if (sortSel && sortSel.value !== sortBy) sortSel.value = sortBy;

  const list = sq
    .map((p, origIdx) => ({ p, origIdx }))
    .filter(({ p, origIdx }) => {
      if (sector !== 'ALL' && !(SQUAD_SECTOR_MAP[sector] && SQUAD_SECTOR_MAP[sector].includes(p.pos))) return false;
      if (groupFilter === 'starters') return origIdx < 11;
      if (groupFilter === 'bench') return origIdx >= 11 && origIdx < 22;
      if (groupFilter === 'unrelated') return origIdx >= 22;
      if (groupFilter === 'tired_dm') return p.energy < 65 || p.injury > 0 || p.susp > 0;
      if (groupFilter === 'loaned') return Boolean(p.loan && p.loan.dir === 'in');
      return true;
    });

  list.sort((a, b) => {
    if (sortBy === 'ovr') return b.p.ovr - a.p.ovr || a.origIdx - b.origIdx;
    if (sortBy === 'age') return a.p.age - b.p.age || b.p.ovr - a.p.ovr;
    if (sortBy === 'energy') return b.p.energy - a.p.energy || b.p.ovr - a.p.ovr;
    if (sortBy === 'salary') return (b.p.salary || 0) - (a.p.salary || 0) || b.p.ovr - a.p.ovr;
    if (sortBy === 'moral') return b.p.moral - a.p.moral || b.p.ovr - a.p.ovr;
    return (POS_ORDER[a.p.pos] ?? 9) - (POS_ORDER[b.p.pos] ?? 9) || b.p.ovr - a.p.ovr;
  });

  const loansOut = Array.isArray(s.loansOut) ? s.loansOut : [];
  const badge = document.getElementById('squadCountBadge');
  if (badge) {
    const totalShown = list.length + (groupFilter === 'loaned' ? loansOut.length : 0);
    badge.textContent = `${totalShown} atleta${totalShown === 1 ? '' : 's'}`;
  }

  const container = document.getElementById('fullSquadContainer');
  if (!container) return;

  const sortArrow = key => sortBy === key ? ' ▼' : '';
  const thSort = (key, lbl) => `<th class="sq-th-sort ${sortBy === key ? 'active' : ''}" data-action="sort-squad" data-val="${key}">${lbl}${sortArrow(key)}</th>`;

  const desktopRows = list.map(({ p, origIdx }) => {
    const st = getSquadStatusInfo(p, origIdx);
    const eCol = p.energy > 65 ? '#10b981' : p.energy > 40 ? '#f59e0b' : '#ef4444';
    const tr = p.trait ? `<span title="${TRAITS[p.trait].name}">${TRAITS[p.trait].icon}</span>` : '—';
    const loanTag = p.loan && p.loan.dir === 'in' ? ` <span class="loan-badge in" title="Origem: ${getClub(p.loan.fromId).name}">Emprestado</span>` : '';
    return `<tr class="sq-table-row" data-action="open-player" data-idx="${origIdx}">
      <td><span class="pos-b pos-${p.pos}">${p.pos}</span></td>
      <td><strong>#${p.num} ${p.name}</strong>${loanTag}${p.forSale ? ` <span class="sale-badge">À venda</span>` : ''}</td>
      <td>${p.age}</td>
      <td>${p.foot}</td>
      <td><strong style="color:var(--gold);">${p.ovr}</strong>${fmtOvrDelta(p.ovrDelta)}</td>
      <td>
        <div class="sq-energy-wrap">
          <div class="sq-energy-bar"><div style="width:${p.energy}%;background:${eCol};"></div></div>
          <span>${p.energy}%</span>
        </div>
      </td>
      <td>${p.moral}%</td>
      <td>${tr}</td>
      <td><span class="sq-status-pill ${st.cls}">${st.lbl}</span></td>
      <td>${fmtMoney(p.salary)}</td>
      <td>${p.contract}a</td>
    </tr>`;
  }).join('');

  const mobileCards = list.map(({ p, origIdx }) => {
    const st = getSquadStatusInfo(p, origIdx);
    const eCol = p.energy > 65 ? '#10b981' : p.energy > 40 ? '#f59e0b' : '#ef4444';
    const tr = p.trait ? `${TRAITS[p.trait].icon} ${TRAITS[p.trait].name}` : '';
    const loanTag = p.loan && p.loan.dir === 'in' ? `<span class="loan-badge in">Emprestado</span>` : '';
    return `<button type="button" class="sq-card" data-action="open-player" data-idx="${origIdx}">
      <div class="sq-card-top">
        <span class="pos-b pos-${p.pos}">${p.pos}</span>
        <strong class="sq-card-name">#${p.num} ${p.name}</strong>
        <span class="tabular" style="font-weight:900;color:var(--gold);">${p.ovr}${fmtOvrDelta(p.ovrDelta)}</span>
      </div>
      <div class="sq-card-mid">
        <span class="sq-status-pill ${st.cls}">${st.lbl}</span>
        ${loanTag}
        ${p.forSale ? `<span class="sale-badge">À venda</span>` : ''}
        <span>${p.age}a • ${p.foot}</span>
        <span>Moral ${p.moral}%</span>
        ${tr ? `<span>${tr}</span>` : ''}
      </div>
      <div class="sq-card-bot tabular">
        <div class="sq-energy-wrap" style="flex:1;">
          <div class="sq-energy-bar"><div style="width:${p.energy}%;background:${eCol};"></div></div>
          <span>${p.energy}%</span>
        </div>
        <span style="color:var(--muted);">${fmtMoney(p.salary)}/mês • ${p.contract}a</span>
      </div>
    </button>`;
  }).join('');

  const showLoansOut = (groupFilter === 'all' || groupFilter === 'loaned') && loansOut.length > 0;
  const loansOutHtml = showLoansOut ? `
    <div class="loans-out-box">
      <span class="kicker">🤝 Emprestados a Outros Clubes (${loansOut.length})</span>
      ${loansOut.map(lp => `
        <div class="loans-out-row tabular">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <span class="pos-b pos-${lp.pos}">${lp.pos}</span>
            <strong>${lp.short}</strong>
            <span style="color:var(--gold);font-weight:800;">${lp.ovr}</span>${fmtOvrDelta(lp.ovrDelta)}
            <span class="loan-badge out">→ ${lp.loan && lp.loan.toId ? getClub(lp.loan.toId).name : '—'}</span>
          </div>
          <span style="font-size:0.72rem;color:var(--muted);">Retorno em ${lp.loan ? lp.loan.returnYear : s.season.year + 1}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  container.innerHTML = (list.length ? `
    <div class="table-wrap squad-desktop-wrap">
      <table class="tabular">
        <thead>
          <tr>${thSort('pos', 'Pos')}<th>Jogador</th>${thSort('age', 'Ida')}<th>Pé</th>${thSort('ovr', 'OVR')}${thSort('energy', 'Energia')}<th>Moral</th><th>Traço</th><th>Status</th>${thSort('salary', 'Salário')}<th>Cont.</th></tr>
        </thead>
        <tbody>${desktopRows}</tbody>
      </table>
    </div>
    <div class="squad-mobile-cards">${mobileCards}</div>
  ` : (showLoansOut ? '' : `<p style="font-size:0.84rem;color:var(--muted);padding:12px 0;">Nenhum atleta encontrado para este filtro.</p>`)) + loansOutHtml;
}

function renderTrainingSubTab() {
  const s = App.save, sq = s.squads[s.myClubId];
  const activeFocus = s.trainingFocus || 'equilibrado';
  const activeInt = s.trainingIntensity || 'normal';
  const intCfg = TRAINING_INTENSITIES[activeInt] || TRAINING_INTENSITIES.normal;
  const focusObj = TRAINING_FOCUSES[activeFocus] || TRAINING_FOCUSES.equilibrado;
  const tb = s.trainingBonus;
  const ctLv = (s.infra && s.infra.ct) || 1;
  const baseRec = Math.round(((activeFocus === 'recuperacao' ? 6 : 3.5) + ctLv * 0.8) * intCfg.energyMult * 10) / 10;

  const badge = document.getElementById('pranchetaBonusBadge');
  if (badge) {
    badge.textContent = tb && tb.val > 0
      ? (tb.type === 'ofensivo' ? `+${tb.val} ATQ temp.` : `+${tb.val} DEF temp.`)
      : `CT Nível ${ctLv}`;
  }

  const focusBox = document.getElementById('pranchetaFocusBox');
  if (focusBox) {
    const focusHints = {
      equilibrado: `~+${Math.round((3.5 + ctLv * 0.8) * intCfg.energyMult * 10) / 10}%/dia • Moral`,
      recuperacao: `~+${Math.round((6 + ctLv * 0.8) * intCfg.energyMult * 10) / 10}%/dia • Descanso`,
      ofensivo: `Até +${intCfg.bonusCap} ATQ em semanas livres`,
      defensivo: `Até +${intCfg.bonusCap} DEF em semanas livres`
    };
    focusBox.innerHTML = Object.values(TRAINING_FOCUSES).map(f => `
      <button type="button" class="focus-card tr-focus-card ${activeFocus === f.key ? 'active' : ''}" data-action="set-training" data-val="${f.key}">
        <div class="focus-card-title">${f.icon} ${f.lbl}</div>
        <div class="focus-card-desc">${f.desc}</div>
        <div class="tr-meta-chip">${focusHints[f.key] || ''}</div>
      </button>
    `).join('');
  }

  const intBox = document.getElementById('trainingIntensityBox');
  if (intBox) {
    intBox.innerHTML = Object.values(TRAINING_INTENSITIES).map(it => {
      const recEst = Math.round(((activeFocus === 'recuperacao' ? 6 : 3.5) + ctLv * 0.8) * it.energyMult * 10) / 10;
      const riskLbl = it.injuryRisk === 0 ? 'Zero risco' : it.injuryRisk < 0.008 ? 'Risco baixo' : 'Risco moderado';
      const riskCls = it.injuryRisk === 0 ? 'good' : it.injuryRisk < 0.008 ? 'mid' : 'high';
      return `
        <button type="button" class="focus-card tr-int-card ${activeInt === it.key ? 'active' : ''}" data-action="set-training-intensity" data-val="${it.key}">
          <div class="focus-card-title">${it.icon} ${it.lbl}</div>
          <div class="focus-card-desc">${it.desc}</div>
          <div class="tr-badges">
            <span class="tr-badge good">+${recEst}%/dia</span>
            <span class="tr-badge ${riskCls}">${riskLbl}</span>
            <span class="tr-badge info">Bônus +${it.bonusCap}</span>
          </div>
        </button>`;
    }).join('');
  }

  const panel = document.getElementById('trainingFitnessPanel');
  if (panel) {
    const starters = sq.slice(0, 11);
    const avgE = Math.round(starters.reduce((a, p) => a + p.energy, 0) / Math.max(1, starters.length));
    const avgCol = avgE > 75 ? '#10b981' : avgE > 55 ? '#f59e0b' : '#ef4444';
    const tiredList = sq.map((p, origIdx) => ({ p, origIdx })).filter(x => x.p.energy < 70).sort((a, b) => a.p.energy - b.p.energy);
    const injuredList = sq.map((p, origIdx) => ({ p, origIdx })).filter(x => x.p.injury > 0).sort((a, b) => b.p.injury - a.p.injury);
    const tiredStarters = starters.filter(p => p.energy < 70).length;

    const nextInfo = getDaysToNextMatch();
    let coachTip = `Semana equilibrada! Mantendo ${focusObj.lbl} em carga ${intCfg.lbl} para evoluir o grupo.`;
    if (tiredStarters >= 3 && nextInfo.days !== null && nextInfo.days <= 3) {
      coachTip = `Jogo em ${nextInfo.days === 0 ? 'hoje' : `${nextInfo.days} dia(s)`} com ${tiredStarters} titulares cansados — mude para Recuperação Física + Leve!`;
    } else if (nextInfo.days !== null && nextInfo.days >= 5 && avgE >= 80) {
      coachTip = `Janela livre de ${nextInfo.days} dias com elenco inteiro! Ótimo momento para Foco Ofensivo/Defensivo e carga Pesada.`;
    } else if (injuredList.length >= 2) {
      coachTip = `${injuredList.length} atletas no Departamento Médico — evite carga Pesada até esvaziar o DM.`;
    }

    const evolved = sq.map((p, origIdx) => ({ p, origIdx }))
      .filter(x => (Number(x.p.ovrDelta) || 0) > 0)
      .sort((a, b) => b.p.ovrDelta - a.p.ovrDelta)
      .slice(0, 4);
    const listEvo = evolved.length
      ? evolved
      : sq.map((p, origIdx) => ({ p, origIdx }))
          .filter(x => x.p.age <= 22)
          .sort((a, b) => (b.p.pot - b.p.ovr) - (a.p.pot - a.p.ovr))
          .slice(0, 4);
    const evoTitle = evolved.length ? '📈 Destaques de Evolução' : '🌱 Promessas em Observação';

    panel.innerHTML = `
      <span class="kicker">🩺 Condição Física &amp; Preparação</span>
      <div class="tr-coach-tip">💡 <strong>Preparador Físico:</strong> ${coachTip}</div>

      <div class="fitness-kpi-row tabular">
        <div class="fit-kpi">
          <span class="kicker">Energia Titulares</span>
          <div style="font-size:1.45rem;font-weight:900;color:${avgCol};">${avgE}%</div>
          <div class="attr-track"><div class="attr-fill" style="width:${avgE}%;background:${avgCol};"></div></div>
        </div>
        <div class="fit-kpi">
          <span class="kicker">Recup. / Dia</span>
          <div style="font-size:1.45rem;font-weight:900;color:#6ee7b7;">+${baseRec}%</div>
          <div style="font-size:0.66rem;color:var(--muted);">CT Nível ${ctLv}</div>
        </div>
        <div class="fit-kpi">
          <span class="kicker">Cansados / DM</span>
          <div style="font-size:1.45rem;font-weight:900;color:${(tiredList.length || injuredList.length) ? '#fcd34d' : '#10b981'};">${tiredList.length} / ${injuredList.length}</div>
          <div style="font-size:0.66rem;color:var(--muted);">&lt;70% • lesões</div>
        </div>
      </div>

      <div class="fit-sub-block">
        <span class="kicker">😮‍💨 Jogadores Cansados (&lt; 70%)</span>
        ${tiredList.length ? tiredList.slice(0, 6).map(({ p, origIdx }) => {
          const eCol = p.energy < 45 ? '#ef4444' : '#f59e0b';
          return `<button type="button" class="fit-list-row tr-click-row" data-action="open-player" data-idx="${origIdx}">
            <span class="tr-row-left"><span class="pos-b pos-${p.pos}">${p.pos}</span> <span>${p.name}</span></span>
            <span class="tr-row-right tabular">
              <span class="sq-energy-bar tr-mini-bar"><span style="width:${p.energy}%;background:${eCol};display:block;height:100%;"></span></span>
              <strong style="color:${eCol};min-width:34px;text-align:right;">${p.energy}%</strong>
            </span>
          </button>`;
        }).join('') : `<div class="fit-empty">Todo o elenco está com boa energia!</div>`}
      </div>

      <div class="fit-sub-block">
        <span class="kicker">🚑 Departamento Médico</span>
        ${injuredList.length ? injuredList.map(({ p, origIdx }) => `
          <button type="button" class="fit-list-row tr-click-row" data-action="open-player" data-idx="${origIdx}">
            <span class="tr-row-left"><span class="pos-b pos-${p.pos}">${p.pos}</span> <span>${p.name}</span></span>
            <strong class="tabular" style="color:#fcd34d;">~${p.injury} dia(s)</strong>
          </button>
        `).join('') : `<div class="fit-empty">Departamento médico vazio.</div>`}
      </div>

      <div class="evo-highlights-box">
        <span class="kicker">${evoTitle}</span>
        ${listEvo.length ? listEvo.map(({ p, origIdx }) => `
          <button type="button" class="fit-list-row tr-click-row" data-action="open-player" data-idx="${origIdx}">
            <span class="tr-row-left"><span class="pos-b pos-${p.pos}">${p.pos}</span> <span>${p.name}</span> <span style="font-size:0.7rem;color:var(--muted);">(${p.age}a)</span></span>
            <strong class="tabular" style="color:var(--gold);">${p.ovr}${evolved.length ? fmtOvrDelta(p.ovrDelta) : ` <span style="font-size:0.68rem;color:#6ee7b7;">Pot ${p.pot}</span>`}</strong>
          </button>
        `).join('') : `<div class="fit-empty">Mantenha os treinos para evoluir jovens talentos.</div>`}
      </div>
    `;
  }
}

function getCompatiblePositions(mainPos) {
  const all = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'PON', 'ATA'];
  return all.filter(pos => pos !== mainPos && posCompat(mainPos, pos) >= 0.85);
}

function getDerivedAttributes(p) {
  const clampAttr = v => Math.max(25, Math.min(99, Math.round(Number(v) || 50)));
  if (p.pos === 'GOL') {
    const gk = clampAttr(p.def || p.ovr);
    return [
      { k: 'Defesa / Goleiro', v: gk, col: '#10b981' },
      { k: 'Reflexos', v: clampAttr(gk * 0.65 + (p.fis || p.ovr) * 0.35), col: '#38bdf8' },
      { k: 'Reposição', v: clampAttr((p.mei || p.ovr) * 0.55 + gk * 0.45), col: '#f59e0b' },
      { k: 'Físico / Energia', v: clampAttr((p.fis || p.ovr) * 0.5 + (p.energy || 80) * 0.5), col: p.energy < 45 ? '#ef4444' : '#34d399' }
    ];
  }
  return [
    { k: 'Ataque', v: clampAttr(p.atq || p.ovr), col: '#f59e0b' },
    { k: 'Criação / Passe', v: clampAttr(p.mei || p.ovr), col: '#38bdf8' },
    { k: 'Defesa', v: clampAttr(p.def || p.ovr), col: '#10b981' },
    { k: 'Físico / Energia', v: clampAttr((p.fis || p.ovr) * 0.5 + (p.energy || 80) * 0.5), col: p.energy < 45 ? '#ef4444' : '#34d399' }
  ];
}

function openPlayerModal(idx) {
  const s = App.save, sq = s.squads[s.myClubId], p = sq[idx];
  if (!p) return;
  ensureValidRoles(s);
  const roles = s.roles || {};
  const win = getTransferWindowStatus(s.season.date);
  const tr = p.trait ? `${TRAITS[p.trait].icon} <strong>${TRAITS[p.trait].name}</strong> — ${TRAITS[p.trait].desc}` : 'Sem traço especial';
  const negLvl = (s.manager && s.manager.skills && s.manager.skills.negociacao) || 1;
  const quickSale = Math.round(p.value * 0.85 * (1 + (negLvl - 1) * 0.04));

  const isLoanedIn = Boolean(p.loan && p.loan.dir === 'in');
  const isLoanedOut = Boolean(p.loan && p.loan.dir === 'out');
  const statusTag = isLoanedIn
    ? `<span class="loan-badge in">Emprestado (${getClub(p.loan.fromId).name})</span>`
    : isLoanedOut
      ? `<span class="loan-badge out">Emprestado fora</span>`
      : `<span class="pf-own-badge">Próprio</span>`;
  const loanInfoHtml = isLoanedIn
    ? `<div class="pf-note info">🤝 Emprestado pelo <strong>${getClub(p.loan.fromId).name}</strong> (retorno em ${p.loan.returnYear}) • Opção de compra: <strong>${fmtMoney(p.loan.buyOption || Math.round(p.value * 0.92))}</strong></div>`
    : '';

  const compatPos = getCompatiblePositions(p.pos);
  const attrs = getDerivedAttributes(p);
  const ene = Math.max(0, Math.min(100, Math.round(p.energy || 0)));
  const eneCol = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
  const yellows = Number(p.yellows) || 0;
  const isPendurado = p.susp === 0 && yellows > 0 && yellows % 3 === 2;

  const isCap = roles.captainId === p.id;
  const isPen = roles.penaltyId === p.id;
  const isFk = roles.freeKickId === p.id;

  openModal(`
    <div class="pf-head">
      <div style="min-width:0;">
        <div class="pf-badges">
          <span class="pos-b pos-${p.pos}">${p.pos}</span>
          ${statusTag}
          ${p.forSale ? `<span class="sale-badge">À venda</span>` : ''}
        </div>
        <h3 class="pf-name">#${p.num} ${p.name}</h3>
        <div class="pf-meta">${p.age} anos • Pé ${p.foot} • Potencial ${p.pot} • Contrato: ${p.contract} ano(s)</div>
        ${compatPos.length ? `<div class="pf-compat">Improvisado: ${compatPos.map(cp => `<span class="pos-b pos-${cp} pf-compat-chip">${cp}</span>`).join(' ')}</div>` : ''}
      </div>
      <div class="pf-ovr-box">
        <span class="kicker">OVR</span>
        <div class="tabular pf-ovr">${p.ovr}${fmtOvrDelta(p.ovrDelta)}</div>
      </div>
    </div>

    <div class="pf-fin-line tabular">
      <span>Salário: <strong>${fmtMoney(p.salary)}/mês</strong></span>
      <span>Valor: <strong style="color:var(--gold);">${fmtMoney(p.value)}</strong></span>
      <span>Moral: <strong>${p.moral}%</strong></span>
    </div>

    <div class="pf-attrs tabular">
      ${attrs.map(a => `
        <div class="pf-attr-row">
          <span class="pf-attr-lbl">${a.k}</span>
          <div class="attr-track"><div class="attr-fill" style="width:${a.v}%;background:${a.col};"></div></div>
          <strong class="pf-attr-val">${a.v}</strong>
        </div>
      `).join('')}
    </div>

    <div class="pf-status-section tabular">
      <div class="pf-ene-row">
        <span>Energia atual</span>
        <div class="sq-energy-bar" style="flex:1;"><div style="width:${ene}%;background:${eneCol};"></div></div>
        <strong style="color:${eneCol};">${ene}%</strong>
      </div>
      ${isPendurado ? `<div class="pf-note warn">⚠️ <strong>Pendurado:</strong> a 1 cartão amarelo de suspensão (${yellows} no acumulado).</div>` : yellows > 0 ? `<div class="pf-note muted">🟨 Cartões amarelos na temporada: <strong>${yellows}</strong></div>` : ''}
      ${p.susp > 0 ? `<div class="pf-note danger">🟥 Suspenso: <strong>${p.susp} partida(s)</strong> restante(s).</div>` : ''}
      ${p.injury > 0 ? `<div class="pf-note warn">🚑 Departamento Médico: <strong>~${p.injury} dia(s)</strong> para retorno.</div>` : ''}
      ${loanInfoHtml}
      <div class="pf-note muted">${tr}</div>
    </div>

    <div class="pf-stats-row tabular">
      <div><span>Jogos</span><strong>${Number(p.games) || 0}</strong></div>
      <div><span>Gols</span><strong>${Number(p.goals) || 0}</strong></div>
      <div><span>Assistências</span><strong>${Number(p.assists) || 0}</strong></div>
    </div>

    <div class="pf-roles-bar">
      <button type="button" class="btn btn-sm ${isCap ? 'btn-gold' : 'btn-secondary'}" data-action="set-player-role" data-role="captainId" data-idx="${idx}">${isCap ? '✓ ©️ Capitão' : '©️ Definir Capitão'}</button>
      ${p.pos !== 'GOL' ? `
        <button type="button" class="btn btn-sm ${isPen ? 'btn-gold' : 'btn-secondary'}" data-action="set-player-role" data-role="penaltyId" data-idx="${idx}">${isPen ? '✓ ⚽ Pênaltis' : '⚽ Batedor Pênalti'}</button>
        <button type="button" class="btn btn-sm ${isFk ? 'btn-gold' : 'btn-secondary'}" data-action="set-player-role" data-role="freeKickId" data-idx="${idx}">${isFk ? '✓ 🎯 Faltas' : '🎯 Batedor Faltas'}</button>
      ` : ''}
    </div>

    <div class="pf-actions">
      ${isLoanedIn ? `
        <button class="btn btn-gold btn-sm" data-action="buy-loaned-p" data-idx="${idx}" ${s.cash < (p.loan.buyOption || Math.round(p.value * 0.92)) ? 'disabled' : ''}>💸 Comprar em Definitivo (${fmtMoney(p.loan.buyOption || Math.round(p.value * 0.92))})</button>
      ` : `
        <button class="btn btn-secondary btn-sm" data-action="renew-p" data-idx="${idx}" data-yrs="1">Renovar +1a</button>
        <button class="btn btn-secondary btn-sm" data-action="renew-p" data-idx="${idx}" data-yrs="2">+2a</button>
        <button class="btn btn-secondary btn-sm" data-action="renew-p" data-idx="${idx}" data-yrs="3">+3a</button>
        <button class="btn btn-gold btn-sm" data-action="toggle-sale" data-idx="${idx}">${p.forSale ? 'Retirar da Venda' : '🏷️ Listar à Venda'}</button>
        <button class="btn btn-secondary btn-sm" data-action="loan-out-p" data-idx="${idx}" ${sq.length <= 15 || !win.open ? 'disabled' : ''}>${win.open ? '🤝 Emprestar (1 temp.)' : '🔒 Empréstimo (Janela fechada)'}</button>
      `}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;">
      ${isLoanedIn
        ? `<span style="font-size:0.74rem;color:var(--muted);">Retorno automático na virada do ano.</span>`
        : `<button class="btn btn-danger btn-sm" data-action="sell-p" data-idx="${idx}" ${sq.length <= 15 || !win.open ? 'disabled' : ''}>${win.open ? `💸 Vender (${fmtMoney(quickSale)})` : `🔒 ${win.shortLabel}`}</button>`}
      <button class="btn btn-primary btn-sm" data-action="close-modal">Fechar</button>
    </div>
  `);
}

function renderComps() {
  const s = App.save, sea = s.season;
  document.querySelectorAll('#compViewTabs .div-tab').forEach(b => b.classList.toggle('active', b.dataset.val === App.compView));
  const box = document.getElementById('compContent');
  const lbl = document.getElementById('compStatusLabel');

  if (['A', 'B', 'C'].includes(App.compView)) {
    const lg = sea.leagues[App.compView];
    lbl.textContent = `Temporada ${sea.year} • ${lg.phase === 'quad' ? 'Quadrangular do Acesso' : lg.phase === 'final' ? 'Final Ida e Volta' : `Rodada ${Math.min(lg.roundIdx + 1, lg.rounds.length)}/${lg.rounds.length}`}`;
    let html = '';
    if (App.compView === 'C' && lg.quad) {
      html += `<div class="hub-grid" style="margin-bottom:14px;">${['g1', 'g2'].map((gk, idx) => `
        <div class="card" style="background:var(--bg-2);">
          <span class="kicker">Quadrangular • Grupo ${idx === 0 ? 'A' : 'B'} (Top 2 sobem)</span>
          <div class="table-wrap">${buildTableHTML(sortTable(lg.quad[gk].table), s.myClubId, 2, 99)}</div>
        </div>`).join('')}</div>`;
    }
    const sortedTbl = sortTable(lg.table);
    html += `<div class="table-wrap">${buildTableHTML(sortedTbl, s.myClubId, App.compView === 'C' ? 8 : 4, 17)}</div>`;

    // Estatísticas da Divisão: Artilharia + Melhores Ataques/Defesas
    const divClubIds = (s.divMap && s.divMap[App.compView]) || sortedTbl.map(x => x.id);
    const scorers = [];
    divClubIds.forEach(cid => {
      const cl = getClub(cid);
      ((s.squads && s.squads[cid]) || []).forEach(p => {
        if ((p.goals || 0) > 0) scorers.push({ p, c: cl });
      });
    });
    scorers.sort((a, b) => (b.p.goals - a.p.goals) || ((b.p.assists || 0) - (a.p.assists || 0)));
    const topScorers = scorers.slice(0, 5);
    const bestAtk = [...sortedTbl].sort((a, b) => (b.gf - a.gf) || (b.pts - a.pts)).slice(0, 5);
    const bestDef = [...sortedTbl].sort((a, b) => (a.ga - b.ga) || (b.pts - a.pts)).slice(0, 5);

    html += `
      <div class="div-stats-grid">
        <div class="div-stat-box">
          <span class="kicker">⚽ Artilharia • Série ${App.compView}</span>
          ${topScorers.length ? topScorers.map((x, i) => `
            <div class="div-stat-row tabular">
              <span><strong>${i + 1}.</strong> ${x.p.name} <small style="color:var(--muted);">(${x.c ? x.c.name : ''})</small></span>
              <strong style="color:var(--gold);">${x.p.goals}G</strong>
            </div>`).join('') : '<div style="font-size:0.75rem;color:var(--muted);margin-top:6px;">Nenhum gol marcado ainda.</div>'}
        </div>
        <div class="div-stat-box">
          <span class="kicker">🔥 Melhores Ataques</span>
          ${bestAtk.map((t, i) => {
            const cl = getClub(t.id);
            return `<div class="div-stat-row tabular ${t.id === s.myClubId ? 'is-me' : ''}">
              <span><strong>${i + 1}.</strong> ${cl ? cl.name : t.id}</span>
              <strong style="color:var(--emerald);">${t.gf} GP</strong>
            </div>`;
          }).join('')}
        </div>
        <div class="div-stat-box">
          <span class="kicker">🛡️ Melhores Defesas</span>
          ${bestDef.map((t, i) => {
            const cl = getClub(t.id);
            return `<div class="div-stat-row tabular ${t.id === s.myClubId ? 'is-me' : ''}">
              <span><strong>${i + 1}.</strong> ${cl ? cl.name : t.id}</span>
              <strong style="color:#7dd3fc;">${t.ga} GC</strong>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    box.innerHTML = html;
  } else if (App.compView === 'COPA') {
    const copa = sea.copa;
    const bracket = Array.isArray(copa.bracket) && copa.bracket.length === 5
      ? copa.bracket
      : [16, 8, 4, 2, 1].map((len, ri) =>
          ri === copa.round && Array.isArray(copa.matches)
            ? copa.matches
            : Array.from({ length: len }, () => ({ h: null, a: null, hg: null, ag: null, penH: null, penA: null, winner: null }))
        );
    lbl.textContent = copa.active
      ? `${copa.names[copa.round]} • Mata-mata até a Final`
      : `Campeão: ${getClub(copa.champion).name}`;

    const renderTeamLine = (cid, score, pen, isWinner, isPlayed) => {
      if (!cid) return `<div class="cb-team tbd"><span>A definir</span><span class="cb-sc">—</span></div>`;
      const cl = getClub(cid);
      const isMe = cid === s.myClubId;
      const cls = ['cb-team', isMe ? 'is-me' : '', isPlayed && isWinner ? 'is-win' : '', isPlayed && !isWinner ? 'is-lose' : ''].filter(Boolean).join(' ');
      return `<div class="${cls}">
        <span class="cb-tname">${cl ? cl.name : cid}</span>
        <span class="cb-sc tabular">${score !== null && score !== undefined ? score : '—'}${pen !== null && pen !== undefined ? ` <small>(${pen})</small>` : ''}</span>
      </div>`;
    };

    const colsHtml = bracket.map((roundMatches, rIdx) => {
      const rName = copa.names[rIdx] || `Fase ${rIdx + 1}`;
      const isCur = copa.active && rIdx === copa.round;
      const matchesHtml = roundMatches.map(m => {
        const played = m && m.hg !== null && m.hg !== undefined;
        const hWin = played && m.winner === m.h;
        const aWin = played && m.winner === m.a;
        const hasMe = m && (m.h === s.myClubId || m.a === s.myClubId);
        return `<div class="cb-match ${hasMe ? 'has-me' : ''} ${played ? 'played' : ''}">
          ${renderTeamLine(m ? m.h : null, m ? m.hg : null, m ? m.penH : null, hWin, played)}
          ${renderTeamLine(m ? m.a : null, m ? m.ag : null, m ? m.penA : null, aWin, played)}
        </div>`;
      }).join('');
      return `<div class="cb-round cb-r${rIdx} ${isCur ? 'is-cur' : ''}">
        <div class="cb-round-hdr">${rName}${isCur ? ' • Atual' : ''}</div>
        <div class="cb-round-list">${matchesHtml}</div>
      </div>`;
    }).join('');

    const champClub = copa.champion ? getClub(copa.champion) : null;
    const champHtml = `<div class="cb-round cb-champ-col">
      <div class="cb-round-hdr">🏆 Campeão</div>
      <div class="cb-round-list">
        <div class="cb-champ-card ${champClub && champClub.id === s.myClubId ? 'is-me' : ''}">
          <div class="cb-trophy">🏆</div>
          <strong>${champClub ? champClub.name : 'A definir'}</strong>
          <span>${champClub ? `Temporada ${sea.year}` : 'Copa do Brasil'}</span>
        </div>
      </div>
    </div>`;

    box.innerHTML = `<div class="copa-bracket-wrap"><div class="copa-bracket">${colsHtml}${champHtml}</div></div>`;
  } else {
    lbl.textContent = `Destaques da Temporada ${sea.year}`;
    const all = [];
    Object.entries(s.squads).forEach(([cid, sq]) => sq.forEach(p => { if (p.goals > 0 || p.assists > 0) all.push({ p, c: getClub(cid) }); }));
    const topG = [...all].sort((a, b) => b.p.goals - a.p.goals).slice(0, 12);
    const topA = [...all].sort((a, b) => b.p.assists - a.p.assists).slice(0, 12);
    box.innerHTML = `
      <div class="hub-grid">
        <div><span class="kicker">⚽ Artilharia</span><table><thead><tr><th>Jogador</th><th>Clube</th><th>Gols</th></tr></thead><tbody>${topG.map(x => `<tr><td>${x.p.short}</td><td>${x.c.name}</td><td class="tabular"><strong>${x.p.goals}</strong></td></tr>`).join('') || '<tr><td colspan="3">Sem gols ainda</td></tr>'}</tbody></table></div>
        <div><span class="kicker">🎯 Garçons (Assistências)</span><table><thead><tr><th>Jogador</th><th>Clube</th><th>Ass.</th></tr></thead><tbody>${topA.map(x => `<tr><td>${x.p.short}</td><td>${x.c.name}</td><td class="tabular"><strong>${x.p.assists}</strong></td></tr>`).join('') || '<tr><td colspan="3">Sem assistências ainda</td></tr>'}</tbody></table></div>
      </div>`;
  }
}

function buildTableHTML(rows, myId, topCut, botStart) {
  return `<table class="tabular"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr></thead><tbody>
    ${rows.map((r, i) => {
      const c = getClub(r.id);
      const cls = `${r.id === myId ? 'my-row' : ''} ${i < topCut ? 'zone-g4' : (i + 1 >= botStart ? 'zone-z4' : '')}`;
      return `<tr class="${cls}"><td>${i + 1}</td><td>${c.name}</td><td><strong>${r.pts}</strong></td><td>${r.j}</td><td>${r.v}</td><td>${r.e}</td><td>${r.d}</td><td>${r.gp - r.gc}</td></tr>`;
    }).join('')}
  </tbody></table>`;
}

function renderMarket() {
  const s = App.save;
  ensureScoutingState(s);
  const win = getTransferWindowStatus(s.season.date);
  const sub = App.mktSubTab || 'search';

  // Atualiza barra de sub-abas
  document.querySelectorAll('#mktSubtabBar .subtab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.sub === sub);
  });
  const scoutBadge = document.getElementById('mktScoutCountBadge');
  if (scoutBadge) scoutBadge.textContent = `${s.scouts.length}/3`;
  const watchBadge = document.getElementById('mktWatchCountBadge');
  if (watchBadge) watchBadge.textContent = `${s.watchlist.length}`;

  const elSearch = document.getElementById('mktSubSearch');
  const elScouts = document.getElementById('mktSubScouts');
  const elWatch = document.getElementById('mktSubWatch');
  if (elSearch) elSearch.classList.toggle('hidden', sub !== 'search');
  if (elScouts) elScouts.classList.toggle('hidden', sub !== 'scouts');
  if (elWatch) elWatch.classList.toggle('hidden', sub !== 'watch');

  if (sub === 'scouts') {
    renderScoutsHub();
    return;
  }
  if (sub === 'watch') {
    renderWatchlistAndLeague(win);
    return;
  }

  const banner = document.getElementById('marketWindowBanner');
  if (banner) {
    banner.className = `window-banner ${win.open ? 'open' : 'closed'}`;
    banner.innerHTML = win.open
      ? `<span><strong>🟢 ${win.label}</strong></span><span style="font-size:0.72rem;opacity:0.9;">Negociações entre clubes liberadas</span>`
      : `<span><strong>🔴 ${win.label}</strong></span><span style="font-size:0.72rem;opacity:0.9;">Apenas Agentes Livres, renovações e base liberados</span>`;
  }

  const mode = App.mktMode || 'all';
  const sortBy = App.mktSort || 'ovr';
  document.querySelectorAll('#mktModeGroup .seg-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.val === mode);
  });
  const sortEl = document.getElementById('mktSort');
  if (sortEl && sortEl.value !== sortBy) sortEl.value = sortBy;

  const q = ((document.getElementById('mktSearch') && document.getElementById('mktSearch').value) || '').trim().toLowerCase();
  const pos = document.getElementById('mktPos').value;
  const ageVal = document.getElementById('mktAge').value;
  const minO = Number(document.getElementById('mktOvr').value) || 0;
  const priceVal = document.getElementById('mktPrice').value;
  const maxP = priceVal === 'ALL' ? Infinity : (priceVal === 'CASH' ? s.cash : Number(priceVal));

  // Pesquisa ampliada: todos os agentes livres + TODOS os jogadores dos 63 clubes rivais
  const pool = [];
  (s.freeAgents || []).forEach(p => pool.push({ p, cid: 'FA' }));
  Object.entries(s.squads || {}).forEach(([cid, sq]) => {
    if (cid === s.myClubId) return;
    sq.forEach(p => pool.push({ p, cid }));
  });

  const list = pool.filter(({ p, cid }) => {
    if (mode === 'fa' && cid !== 'FA') return false;
    if (mode === 'sale' && !p.forSale) return false;
    if (mode === 'expiring' && (cid === 'FA' || (p.contract || 2) > 1)) return false;
    if (pos !== 'ALL' && p.pos !== pos) return false;
    if (ageVal === '30+' && p.age < 30) return false;
    if (ageVal !== 'ALL' && ageVal !== '30+' && p.age > Number(ageVal)) return false;
    if (p.ovr < minO) return false;
    if (p.value > maxP) return false;
    if (q) {
      const club = cid === 'FA' ? null : getClub(cid);
      const hay = `${p.name} ${p.short} ${club ? club.name : 'agente livre'}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (sortBy === 'price') return a.p.value - b.p.value || b.p.ovr - a.p.ovr;
    if (sortBy === 'age') return a.p.age - b.p.age || b.p.ovr - a.p.ovr;
    if (sortBy === 'salary') return (a.p.salary || 0) - (b.p.salary || 0) || b.p.ovr - a.p.ovr;
    return b.p.ovr - a.p.ovr || a.p.value - b.p.value;
  });

  const countEl = document.getElementById('mktResultCount');
  if (countEl) countEl.textContent = `${list.length} jogador${list.length === 1 ? '' : 'es'} encontrado${list.length === 1 ? '' : 's'}`;

  const watchSet = new Set(s.watchlist);
  const shown = list.slice(0, 60);
  document.getElementById('marketList').innerHTML = `
    <table class="tabular"><thead><tr><th>Pos</th><th>Jogador</th><th>Clube</th><th>Ida</th><th>OVR</th><th>Salário</th><th>Contr.</th><th>Preço</th><th></th></tr></thead><tbody>
    ${shown.map(x => {
      const locked = x.cid !== 'FA' && !win.open;
      const saleTag = x.p.forSale ? ` <span class="sale-badge">À venda</span>` : '';
      const expTag = (x.cid !== 'FA' && (x.p.contract || 2) <= 1) ? ` <span class="exp-badge">Fim</span>` : '';
      const isFav = watchSet.has(x.p.id);
      const clubName = x.cid === 'FA' ? '<span style="color:#6ee7b7;">Agente Livre</span>' : getClub(x.cid).name;
      return `
      <tr>
        <td><span class="pos-b pos-${x.p.pos}">${x.p.pos}</span></td>
        <td>
          <button type="button" class="mkt-player-link" data-action="open-mkt-player" data-pid="${x.p.id}" data-cid="${x.cid}">
            <strong>${x.p.name}</strong>
          </button> ${x.p.trait ? TRAITS[x.p.trait].icon : ''}${saleTag}${expTag}
        </td>
        <td>${clubName}</td>
        <td>${x.p.age}</td>
        <td><strong style="color:var(--gold);">${x.p.ovr}</strong></td>
        <td style="font-size:0.74rem;color:var(--muted);">${x.p.salary ? fmtMoney(x.p.salary) : '—'}</td>
        <td style="font-size:0.74rem;">${x.cid === 'FA' ? '—' : `${x.p.contract || 2}a`}</td>
        <td>${x.p.value === 0 ? 'Grátis' : fmtMoney(x.p.value)}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn-star ${isFav ? 'active' : ''}" data-action="toggle-watch" data-pid="${x.p.id}" title="${isFav ? 'Remover dos observados' : 'Observar jogador'}">${isFav ? '★' : '☆'}</button>
          <button class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="open-nego" data-pid="${x.p.id}" data-cid="${x.cid}" ${locked ? 'disabled' : ''}>${locked ? '🔒 Fechada' : 'Negociar'}</button>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="9" style="color:var(--muted);text-align:center;padding:18px;">Nenhum atleta encontrado com esses filtros.</td></tr>'}
    </tbody></table>`;
}

function renderScoutsHub() {
  const s = App.save;
  ensureScoutingState(s);
  const box = document.getElementById('scoutsHubContainer');
  if (!box) return;
  const win = getTransferWindowStatus(s.season.date);
  const watchSet = new Set(s.watchlist);

  const hireCards = Object.values(SCOUT_TIERS).map(t => {
    const canHire = s.scouts.length < 3 && s.cash >= t.hireCost;
    return `
      <div class="scout-tier-card">
        <div class="scout-tier-head">
          <span class="scout-tier-ico">${t.icon}</span>
          <div>
            <strong>${t.name}</strong>
            <div style="font-size:0.72rem;color:var(--muted);">Salário: ${fmtMoney(t.monthlyCost)}/mês</div>
          </div>
        </div>
        <p style="font-size:0.76rem;color:var(--muted);margin:6px 0 10px;">${t.desc}</p>
        <button type="button" class="btn btn-primary btn-sm" style="width:100%;" data-action="hire-scout" data-tier="${t.key}" ${!canHire ? 'disabled' : ''}>
          ${s.scouts.length >= 3 ? 'Limite atingido (3/3)' : `Contratar (${fmtMoney(t.hireCost)})`}
        </button>
      </div>`;
  }).join('');

  const activeHtml = s.scouts.length ? s.scouts.map(sc => {
    const tier = SCOUT_TIERS[sc.tier] || SCOUT_TIERS.regional;
    const f = sc.filter || { pos: 'ALL', maxAge: 0, minOvr: 0, mode: 'all' };
    const reports = Array.isArray(sc.reports) ? sc.reports : [];
    return `
      <div class="card scout-active-card" style="margin-top:12px;">
        <div class="scout-active-head">
          <div>
            <span class="kicker">${tier.icon} ${sc.name}</span>
            <div style="font-size:0.72rem;color:var(--muted);margin-top:2px;">
              ${fmtMoney(tier.monthlyCost)}/mês • Último relatório: ${sc.lastReportDate ? formatDayMonth(sc.lastReportDate) : '—'} • ${reports.length} indicado${reports.length === 1 ? '' : 's'}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" data-action="refresh-scout" data-sid="${sc.id}">⚡ Atualizar Lista</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="fire-scout" data-sid="${sc.id}">Dispensar</button>
          </div>
        </div>

        <div class="scout-filter-row">
          <label>Posição
            <select data-scout-filter="pos" data-sid="${sc.id}">
              <option value="ALL" ${f.pos === 'ALL' ? 'selected' : ''}>Todas</option>
              ${['GOL','ZAG','LAT','VOL','MEI','PON','ATA'].map(p => `<option value="${p}" ${f.pos === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </label>
          <label>Idade Máx.
            <select data-scout-filter="maxAge" data-sid="${sc.id}">
              <option value="0" ${!f.maxAge ? 'selected' : ''}>Qualquer</option>
              <option value="21" ${Number(f.maxAge) === 21 ? 'selected' : ''}>Até 21</option>
              <option value="24" ${Number(f.maxAge) === 24 ? 'selected' : ''}>Até 24</option>
              <option value="28" ${Number(f.maxAge) === 28 ? 'selected' : ''}>Até 28</option>
            </select>
          </label>
          <label>OVR Mín.
            <select data-scout-filter="minOvr" data-sid="${sc.id}">
              <option value="0" ${!f.minOvr ? 'selected' : ''}>Qualquer</option>
              <option value="65" ${Number(f.minOvr) === 65 ? 'selected' : ''}>65+</option>
              <option value="70" ${Number(f.minOvr) === 70 ? 'selected' : ''}>70+</option>
              <option value="75" ${Number(f.minOvr) === 75 ? 'selected' : ''}>75+</option>
            </select>
          </label>
          <label>Foco
            <select data-scout-filter="mode" data-sid="${sc.id}">
              <option value="all" ${f.mode === 'all' ? 'selected' : ''}>Todos</option>
              <option value="fa" ${f.mode === 'fa' ? 'selected' : ''}>Agentes Livres</option>
              <option value="sale" ${f.mode === 'sale' ? 'selected' : ''}>À Venda</option>
              <option value="expiring" ${f.mode === 'expiring' ? 'selected' : ''}>Fim de Contrato</option>
            </select>
          </label>
        </div>

        <div class="table-wrap" style="margin-top:10px;">
          <table class="tabular"><thead><tr><th>Pos</th><th>Jogador</th><th>Selo</th><th>Clube</th><th>Ida</th><th>OVR/Pot</th><th>Preço</th><th></th></tr></thead><tbody>
          ${reports.length ? reports.map(r => {
            const clubName = r.cid === 'FA' ? '<span style="color:#6ee7b7;">Livre</span>' : (getClub(r.cid) ? getClub(r.cid).name : '—');
            const isFav = watchSet.has(r.pid);
            const locked = r.cid !== 'FA' && !win.open;
            return `<tr>
              <td><span class="pos-b pos-${r.pos}">${r.pos}</span></td>
              <td><button type="button" class="mkt-player-link" data-action="open-mkt-player" data-pid="${r.pid}" data-cid="${r.cid}"><strong>${r.name}</strong></button></td>
              <td><span class="scout-tag">${r.tag}</span></td>
              <td>${clubName}</td>
              <td>${r.age}</td>
              <td><strong style="color:var(--gold);">${r.ovr}</strong><span style="color:var(--muted);font-size:0.7rem;">/${r.pot}</span></td>
              <td>${r.value === 0 ? 'Grátis' : fmtMoney(r.value)}</td>
              <td style="white-space:nowrap;">
                <button type="button" class="btn-star ${isFav ? 'active' : ''}" data-action="toggle-watch" data-pid="${r.pid}">${isFav ? '★' : '☆'}</button>
                <button class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="open-nego" data-pid="${r.pid}" data-cid="${r.cid}" ${locked ? 'disabled' : ''}>${locked ? '🔒' : 'Negociar'}</button>
              </td>
            </tr>`;
          }).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:14px;">Nenhum jogador encontrado com este filtro. Ajuste e clique em Atualizar Lista.</td></tr>'}
          </tbody></table>
        </div>
      </div>`;
  }).join('') : `<div class="card" style="margin-top:12px;text-align:center;padding:22px;color:var(--muted);font-size:0.84rem;">Você ainda não contratou nenhum olheiro. Escolha um profissional acima para receber listas mensais de jogadores observados!</div>`;

  box.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <span class="kicker">🔭 Departamento de Olheiros</span>
          <p style="font-size:0.78rem;color:var(--muted);margin-top:2px;">Contrate até 3 olheiros. Todo fechamento de mês eles trazem uma lista filtrada automaticamente.</p>
        </div>
        <span class="tabular" style="font-size:0.76rem;color:var(--gold);font-weight:700;">Ativos: ${s.scouts.length}/3</span>
      </div>
      <div class="scout-tiers-grid">${hireCards}</div>
    </div>
    ${activeHtml}
  `;
}

function renderWatchlistAndLeague(win) {
  const s = App.save;
  ensureScoutingState(s);
  const wCard = document.getElementById('watchlistCard');
  if (wCard) {
    const items = s.watchlist.map(pid => findMarketPlayer(s, pid)).filter(Boolean);
    wCard.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <span class="kicker">⭐ Lista de Observação (Favoritos)</span>
        <span class="tabular" style="font-size:0.72rem;color:var(--muted);">${items.length} jogador${items.length === 1 ? '' : 'es'}</span>
      </div>
      ${items.length ? `
        <div class="table-wrap"><table class="tabular"><thead><tr><th>Pos</th><th>Jogador</th><th>Clube</th><th>Ida</th><th>OVR</th><th>Salário</th><th>Preço</th><th></th></tr></thead><tbody>
        ${items.map(({ p, cid }) => {
          const locked = cid !== 'FA' && !win.open;
          const isMine = cid === s.myClubId;
          return `<tr>
            <td><span class="pos-b pos-${p.pos}">${p.pos}</span></td>
            <td><button type="button" class="mkt-player-link" data-action="open-mkt-player" data-pid="${p.id}" data-cid="${cid}"><strong>${p.name}</strong></button></td>
            <td>${cid === 'FA' ? '<span style="color:#6ee7b7;">Agente Livre</span>' : getClub(cid).name}</td>
            <td>${p.age}</td>
            <td><strong style="color:var(--gold);">${p.ovr}</strong></td>
            <td style="font-size:0.74rem;color:var(--muted);">${p.salary ? fmtMoney(p.salary) : '—'}</td>
            <td>${p.value === 0 ? 'Grátis' : fmtMoney(p.value)}</td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn-star active" data-action="toggle-watch" data-pid="${p.id}" title="Remover">★</button>
              ${isMine ? '<span style="font-size:0.72rem;color:#6ee7b7;">No elenco</span>' : `<button class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="open-nego" data-pid="${p.id}" data-cid="${cid}" ${locked ? 'disabled' : ''}>${locked ? '🔒' : 'Negociar'}</button>`}
            </td>
          </tr>`;
        }).join('')}
        </tbody></table></div>
      ` : `<p style="font-size:0.8rem;color:var(--muted);">Clique na estrela (☆) na aba Pesquisa ou nos relatórios de Olheiros para salvar alvos aqui.</p>`}
      ${Array.isArray(s.preContracts) && s.preContracts.length ? `
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="kicker">✍️ Pré-Contratos Assinados (Chegam em ${(s.season ? s.season.year : 2026) + 1})</span>
            <span class="tabular" style="font-size:0.72rem;color:var(--emerald);">${s.preContracts.length} confirmado${s.preContracts.length === 1 ? '' : 's'}</span>
          </div>
          <div class="lt-list">
            ${s.preContracts.map(pc => `
              <div class="lt-row tabular">
                <span class="pos-b pos-${pc.pos}">${pc.pos}</span>
                <strong>${pc.name}</strong>
                <span style="color:var(--gold);font-weight:800;font-size:0.72rem;">${pc.ovr}</span>
                <span class="lt-route">${getClub(pc.fromCid) ? getClub(pc.fromCid).name : pc.fromCid} → Seu Clube (${pc.arriveYear})</span>
                <span class="lt-fee free">Grátis</span>
              </div>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  const ltCard = document.getElementById('leagueTransfersCard');
  if (ltCard) {
    const moves = Array.isArray(s.leagueTransfers) ? s.leagueTransfers : [];
    ltCard.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span class="kicker">📰 Últimas Transferências da Liga</span>
        <span class="tabular" style="font-size:0.72rem;color:var(--muted);">${moves.length} movimentação${moves.length === 1 ? '' : 'ões'}</span>
      </div>
      <div class="lt-list">
        ${moves.length ? moves.map(mv => {
          const fromLbl = mv.fromId === 'FA' ? 'Livre' : getClub(mv.fromId).name;
          const toLbl = getClub(mv.toId).name;
          const feeTxt = mv.fee > 0 ? fmtMoney(mv.fee) : 'Livre';
          return `<div class="lt-row tabular">
            <span style="font-size:0.68rem;color:var(--muted);min-width:44px;">${mv.date ? formatDayMonth(mv.date) : ''}</span>
            <span class="pos-b pos-${mv.pos}">${mv.pos}</span>
            <strong>${mv.name}</strong>
            <span style="color:var(--gold);font-weight:800;font-size:0.72rem;">${mv.ovr}</span>
            <span class="lt-route">${fromLbl} → ${toLbl}</span>
            <span class="lt-fee ${mv.fee === 0 ? 'free' : ''}">${feeTxt}</span>
          </div>`;
        }).join('') : `<p style="font-size:0.8rem;color:var(--muted);margin-top:6px;">Nenhuma movimentação registrada ainda. Avance os dias durante a janela aberta para acompanhar o mercado!</p>`}
      </div>
    `;
  }
}

function openMarketPlayerModal(pid, cid) {
  const s = App.save;
  ensureScoutingState(s);
  const found = findMarketPlayer(s, pid, cid);
  if (!found) return;
  const { p, cid: realCid } = found;
  const club = realCid === 'FA' ? null : getClub(realCid);
  const isFav = s.watchlist.includes(p.id);
  const win = getTransferWindowStatus(s.season.date);
  const locked = realCid !== 'FA' && !win.open;
  const isExpiring = realCid !== 'FA' && realCid !== s.myClubId && (p.contract || 2) <= 1;
  const hasPre = s.preContracts.some(x => x.pid === p.id);
  const potLbl = p.pot ? `${p.pot}` : `${p.ovr}`;
  const attrs = p.pos === 'GOL'
    ? [['Goleiro', Math.min(99, p.def + 4)], ['Saída/Passe', p.mei], ['Físico', Math.round((p.ovr + 70) / 2)]]
    : [['Ataque', p.atq], ['Criação/Passe', p.mei], ['Defesa', p.def], ['Físico', Math.min(99, Math.max(45, p.ovr - Math.max(0, p.age - 28) * 2))]];

  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
      <div>
        <span class="kicker">Ficha de Mercado • ${club ? club.name : 'Agente Livre'}</span>
        <h3 style="margin:4px 0 2px;">${p.name}</h3>
        <div style="font-size:0.78rem;color:var(--muted);">
          <span class="pos-b pos-${p.pos}">${p.pos}</span> • ${p.age} anos • Pé ${p.foot || 'Destro'}
          ${p.trait ? ` • ${TRAITS[p.trait].icon} ${TRAITS[p.trait].label}` : ''}
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:1.5rem;font-weight:900;color:var(--gold);line-height:1;">${p.ovr}</div>
        <div style="font-size:0.68rem;color:var(--muted);">Pot. ${potLbl}</div>
      </div>
    </div>

    <div class="mkt-profile-stats tabular">
      <div><span>Valor</span><strong>${p.value === 0 ? 'Grátis' : fmtMoney(p.value)}</strong></div>
      <div><span>Salário/mês</span><strong>${p.salary ? fmtMoney(p.salary) : '—'}</strong></div>
      <div><span>Contrato</span><strong>${realCid === 'FA' ? 'Sem vínculo' : `${p.contract || 2} temp.`}</strong></div>
      <div><span>Situação</span><strong>${realCid === 'FA' ? 'Livre' : (hasPre ? 'Pré-contrato' : (p.forSale ? 'À Venda' : (isExpiring ? 'Fim de contrato' : 'Vinculado')))}</strong></div>
    </div>

    <div style="display:flex;flex-direction:column;gap:7px;margin:12px 0;">
      ${attrs.map(([lbl, val]) => `
        <div style="display:grid;grid-template-columns:100px 1fr 30px;gap:8px;align-items:center;font-size:0.76rem;">
          <span style="color:var(--muted);">${lbl}</span>
          <div style="height:7px;background:rgba(255,255,255,0.08);border-radius:999px;overflow:hidden;"><div style="height:100%;width:${Math.max(10, Math.min(100, val))}%;background:linear-gradient(90deg,var(--accent),var(--gold));"></div></div>
          <strong class="tabular" style="text-align:right;">${val}</strong>
        </div>`).join('')}
    </div>

    ${isExpiring && !hasPre ? `
      <button type="button" class="btn btn-gold" style="width:100%;margin-top:6px;" data-action="sign-pre-contract" data-pid="${p.id}" data-cid="${realCid}">
        ✍️ Assinar Pré-Contrato (Grátis • Chega em ${(s.season ? s.season.year : 2026) + 1})
      </button>
    ` : ''}

    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
      <button type="button" class="btn btn-secondary" style="flex:1;" data-action="toggle-watch" data-pid="${p.id}" data-refresh-modal="${realCid}">
        ${isFav ? '★ Observando' : '☆ Observar'}
      </button>
      <button type="button" class="btn btn-secondary" style="flex:1;" data-action="open-compare" data-pid="${p.id}" data-cid="${realCid}">
        ⚖️ Comparar
      </button>
      <button type="button" class="btn ${locked ? 'btn-secondary' : 'btn-primary'}" style="flex:1;" data-action="open-nego" data-pid="${p.id}" data-cid="${realCid}" ${locked ? 'disabled' : ''}>
        ${locked ? '🔒 Janela Fechada' : 'Negociar'}
      </button>
    </div>
    <button type="button" class="btn btn-secondary btn-sm" style="width:100%;margin-top:8px;" data-action="close-modal">Fechar</button>
  `);
}

function openCompareModal(pidA, cidA, pidB = null, cidB = null) {
  const s = App.save;
  const fA = findMarketPlayer(s, pidA, cidA);
  if (!fA) return;
  const pA = fA.p;
  const mySq = (s.squads && s.squads[s.myClubId]) || [];
  let fB = pidB ? findMarketPlayer(s, pidB, cidB) : null;
  if (!fB) {
    const samePos = mySq.filter(x => x.pos === pA.pos).sort((a, b) => b.ovr - a.ovr)[0] || mySq[0];
    if (samePos) fB = { p: samePos, cid: s.myClubId };
  }
  const pB = fB ? fB.p : pA;
  const clubA = fA.cid === 'FA' ? 'Agente Livre' : (getClub(fA.cid) ? getClub(fA.cid).name : fA.cid);
  const clubB = fB && fB.cid === 'FA' ? 'Agente Livre' : (fB && getClub(fB.cid) ? getClub(fB.cid).name : 'Seu Clube');

  const phys = p => Math.min(99, Math.max(45, p.ovr - Math.max(0, p.age - 28) * 2));
  const rows = [
    ['OVR', pA.ovr, pB.ovr, true],
    ['Potencial', pA.pot || pA.ovr, pB.pot || pB.ovr, true],
    ['Idade', pA.age, pB.age, false],
    ['Ataque', pA.atq || pA.ovr, pB.atq || pB.ovr, true],
    ['Criação', pA.mei || pA.ovr, pB.mei || pB.ovr, true],
    ['Defesa', pA.def || pA.ovr, pB.def || pB.ovr, true],
    ['Físico', phys(pA), phys(pB), true],
    ['Salário/mês', pA.salary || 0, pB.salary || 0, false, true],
    ['Valor', pA.value || 0, pB.value || 0, false, true]
  ];

  const myOpts = mySq.map(x => `<option value="${x.id}|${s.myClubId}" ${pB.id === x.id ? 'selected' : ''}>${x.pos} • ${x.name} (OVR ${x.ovr})</option>`).join('');
  const watchOpts = (s.watchlist || [])
    .map(id => findMarketPlayer(s, id))
    .filter(x => x && x.p.id !== pA.id && x.cid !== s.myClubId)
    .map(x => `<option value="${x.p.id}|${x.cid}" ${pB.id === x.p.id ? 'selected' : ''}>⭐ ${x.p.pos} • ${x.p.name} (OVR ${x.p.ovr})</option>`)
    .join('');

  App._compareA = { pid: pA.id, cid: fA.cid };
  openModal(`
    <span class="kicker">⚖️ Comparador de Jogadores</span>
    <div style="margin:8px 0 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <label style="font-size:0.74rem;color:var(--muted);">Comparar com:</label>
      <select id="compareSelectB" style="flex:1;min-width:180px;font-size:0.78rem;padding:5px 8px;">
        <optgroup label="Seu Elenco">${myOpts}</optgroup>
        ${watchOpts ? `<optgroup label="Observados">${watchOpts}</optgroup>` : ''}
      </select>
    </div>
    <div class="cmp-head">
      <div class="cmp-col">
        <span class="pos-b pos-${pA.pos}">${pA.pos}</span>
        <strong>${pA.name}</strong>
        <small>${clubA}</small>
      </div>
      <div class="cmp-vs">VS</div>
      <div class="cmp-col">
        <span class="pos-b pos-${pB.pos}">${pB.pos}</span>
        <strong>${pB.name}</strong>
        <small>${clubB}</small>
      </div>
    </div>
    <div class="cmp-table tabular">
      ${rows.map(([lbl, vA, vB, higherBetter, isMoney]) => {
        const aWin = higherBetter ? vA > vB : vA < vB;
        const bWin = higherBetter ? vB > vA : vB < vA;
        const fAVal = isMoney ? (vA === 0 ? 'Grátis' : fmtMoney(vA)) : vA;
        const fBVal = isMoney ? (vB === 0 ? 'Grátis' : fmtMoney(vB)) : vB;
        return `<div class="cmp-row">
          <strong class="${aWin ? 'cmp-win' : ''}">${fAVal}</strong>
          <span class="cmp-lbl">${lbl}</span>
          <strong class="${bWin ? 'cmp-win' : ''}">${fBVal}</strong>
        </div>`;
      }).join('')}
    </div>
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button type="button" class="btn btn-secondary" style="flex:1;" data-action="open-mkt-player" data-pid="${pA.id}" data-cid="${fA.cid}">← Voltar à Ficha</button>
      <button type="button" class="btn btn-primary" style="flex:1;" data-action="close-modal">Fechar</button>
    </div>
  `);
}

function openNegotiation(pid, cid) {
  const s = App.save;
  ensureScoutingState(s);
  const win = getTransferWindowStatus(s.season.date);
  const src = cid === 'FA' ? s.freeAgents : s.squads[cid];
  const p = src ? src.find(x => x.id === pid) : null;
  if (!p) return;
  const isExpiring = cid !== 'FA' && cid !== s.myClubId && (p.contract || 2) <= 1;
  const hasPre = s.preContracts.some(x => x.pid === p.id);

  if (cid !== 'FA' && !win.open) {
    openModal(`
      <span class="kicker">🔒 Janela Fechada</span>
      <h3 style="margin:6px 0;">Transferências imediatas bloqueadas</h3>
      <p style="font-size:0.84rem;color:var(--muted);margin-bottom:14px;">${win.label}. ${isExpiring && !hasPre ? 'Como este jogador está no último ano de contrato, você já pode assinar um Pré-Contrato gratuito para a próxima temporada!' : 'Enquanto isso, você pode contratar Agentes Livres, assinar pré-contratos ou promover atletas da Base.'}</p>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${isExpiring && !hasPre ? `<button class="btn btn-gold" data-action="sign-pre-contract" data-pid="${p.id}" data-cid="${cid}">✍️ Assinar Pré-Contrato (Grátis • ${s.season.year + 1})</button>` : ''}
        <button class="btn btn-primary" style="width:100%;" data-action="close-modal">Entendi</button>
      </div>
    `);
    return;
  }
  App._nego = { pid, cid };
  const negLvl = (s.manager && s.manager.skills && s.manager.skills.negociacao) || 1;
  const disc = Math.max(0.82, 1 - (negLvl - 1) * 0.04);
  const low = Math.round(p.value * 0.85 * disc), fair = Math.round(p.value * disc), high = Math.round(p.value * 1.18 * disc);
  const loanFee = Math.max(40000, Math.round(p.value * 0.12 * disc));
  const baseSal = p.salary || Math.max(15000, Math.round((p.ovr - 50) * 6500));
  openModal(`
    <span class="kicker">Negociação de Transferência</span>
    <h3 style="margin:6px 0;">${p.name} (${p.pos} • OVR ${p.ovr})</h3>
    <p style="font-size:0.82rem;color:var(--muted);margin-bottom:10px;">
      Clube atual: ${cid === 'FA' ? 'Agente Livre' : getClub(cid).name} • Seu caixa: <strong style="color:var(--gold);">${fmtMoney(s.cash)}</strong>
    </p>
    <div class="nego-terms-grid">
      <label>Duração do Contrato
        <select id="negoYears">
          <option value="1">1 temporada</option>
          <option value="2">2 temporadas</option>
          <option value="3" selected>3 temporadas</option>
          <option value="4">4 temporadas</option>
        </select>
      </label>
      <label>Proposta Salarial/mês
        <select id="negoSalaryMult">
          <option value="0.9">Econômico (${fmtMoney(Math.round(baseSal * 0.9))}) • -10% aceite</option>
          <option value="1" selected>Padrão (${fmtMoney(baseSal)})</option>
          <option value="1.15">Generoso (${fmtMoney(Math.round(baseSal * 1.15))}) • +12% aceite</option>
        </select>
      </label>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
      ${p.value === 0 ? `<button class="btn btn-primary" data-action="do-buy" data-amt="0" data-chance="1">Assinar Contrato Gratuito</button>` : `
        <button class="btn btn-secondary" data-action="do-buy" data-amt="${low}" data-chance="0.35" ${s.cash < low ? 'disabled' : ''}>Oferta Abaixo — ${fmtMoney(low)} (35% chance)</button>
        <button class="btn btn-primary" data-action="do-buy" data-amt="${fair}" data-chance="0.78" ${s.cash < fair ? 'disabled' : ''}>Oferta Justa — ${fmtMoney(fair)} (78% chance)</button>
        <button class="btn btn-gold" data-action="do-buy" data-amt="${high}" data-chance="1" ${s.cash < high ? 'disabled' : ''}>Irrecusável — ${fmtMoney(high)} (100%)</button>
        ${cid !== 'FA' ? `<button class="btn btn-secondary" style="border-color:rgba(56,189,248,0.55);color:#7dd3fc;" data-action="do-loan-in" data-amt="${loanFee}" ${s.cash < loanFee ? 'disabled' : ''}>🤝 Propor Empréstimo (1 temp.) — taxa ${fmtMoney(loanFee)} + salário</button>` : ''}
        ${isExpiring && !hasPre ? `<button class="btn btn-gold" data-action="sign-pre-contract" data-pid="${p.id}" data-cid="${cid}">✍️ Pré-Contrato (Grátis • chega em ${s.season.year + 1})</button>` : ''}
      `}
      <button class="btn btn-secondary btn-sm" data-action="close-modal">Cancelar</button>
    </div>
  `);
}

function renderYouth() {
  const s = App.save;
  const btn = document.getElementById('btnScoutYouth');
  btn.disabled = s.scoutCooldown > 0;
  btn.textContent = s.scoutCooldown > 0 ? `🔍 Peneira (aguarde ${s.scoutCooldown} rod.)` : '🔍 Fazer Peneira (R$ 120k)';
  document.getElementById('youthList').innerHTML = s.youth.map((p, i) => {
    const stars = '★'.repeat(Math.max(1, Math.min(5, Math.round((p.pot - 60) / 7))));
    return `
      <div class="card" style="background:var(--bg-2);display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="pos-b pos-${p.pos}">${p.pos}</span>
          <span style="color:var(--gold);font-size:0.82rem;">${stars}</span>
        </div>
        <div style="font-weight:800;">${p.name} ${p.trait ? TRAITS[p.trait].icon : ''}</div>
        <div style="font-size:0.76rem;color:var(--muted);">${p.age} anos • OVR ${p.ovr} • Pot. ${p.pot}</div>
        <button class="btn btn-primary btn-sm" data-action="promote-youth" data-idx="${i}">⬆️ Promover ao Profissional</button>
      </div>`;
  }).join('') || '<p style="color:var(--muted);">Faça uma peneira para revelar novos talentos.</p>';
}

function renderFinance() {
  const s = App.save;
  const fc = getFinanceForecast(s);
  const netCol = fc.netMonthly >= 0 ? 'var(--emerald)' : '#fca5a5';
  const netSign = fc.netMonthly >= 0 ? '+' : '';

  document.getElementById('financeKpis').innerHTML = `
    <div class="card"><span class="kicker">Caixa Atual</span><div style="font-size:1.28rem;font-weight:900;color:var(--gold);margin-top:4px;">${fmtMoney(s.cash)}</div></div>
    <div class="card"><span class="kicker">Folha Salarial Mensal</span><div style="font-size:1.28rem;font-weight:900;color:#fca5a5;margin-top:4px;">-${fmtMoney(fc.payroll)}</div><div style="font-size:0.68rem;color:var(--muted);">+ ${fmtMoney(fc.maintenance)} manut.</div></div>
    <div class="card"><span class="kicker">Receita Mensal Fixa</span><div style="font-size:1.28rem;font-weight:900;color:var(--emerald);margin-top:4px;">+${fmtMoney(fc.fixedIncome)}</div><div style="font-size:0.68rem;color:var(--muted);">Sócio + TV + Patrocínio</div></div>
    <div class="card"><span class="kicker">Balanço Mensal Previsto</span><div style="font-size:1.28rem;font-weight:900;color:${netCol};margin-top:4px;">${netSign}${fmtMoney(fc.netMonthly)}</div><div style="font-size:0.68rem;color:var(--muted);">Sem bilheteria/vendas</div></div>
  `;

  const revCard = document.getElementById('financeRevenueCard');
  if (revCard) {
    const sp = s.finance && s.finance.sponsor;
    const offers = (s.finance && s.finance.sponsorOffers) || [];
    const sponsorBlock = sp
      ? `<div class="sponsor-active-box">
          <div>
            <strong>💼 Patrocínio Máster Ativo: ${sp.name}</strong>
            <div style="font-size:0.72rem;color:var(--muted);">${sp.tagline}</div>
          </div>
          <div class="tabular" style="text-align:right;">
            <div style="color:var(--emerald);font-weight:900;">+${fmtMoney(sp.monthly)}/mês</div>
            <div style="font-size:0.68rem;color:var(--muted);">${sp.winBonus > 0 ? `Vitória: +${fmtMoney(sp.winBonus)}` : 'Sem bônus por vitória'}${sp.titleBonus > 0 ? ` • Título: +${fmtMoney(sp.titleBonus)}` : ''}</div>
          </div>
        </div>`
      : `<div style="margin-top:12px;">
          <span class="kicker">💼 Escolha seu Patrocínio Máster para ${s.season.year}</span>
          <div class="sponsor-offers-grid">
            ${offers.map(o => `
              <div class="sponsor-offer-card tabular">
                <strong>${o.name}</strong>
                <span style="font-size:0.72rem;color:var(--muted);">${o.tagline}</span>
                <div style="font-size:0.9rem;font-weight:900;color:var(--emerald);">+${fmtMoney(o.monthly)} / mês</div>
                <div style="font-size:0.7rem;color:var(--muted);">
                  ${o.winBonus > 0 ? `Vitória: +${fmtMoney(o.winBonus)}` : 'Sem bônus por vitória'}<br/>
                  ${o.titleBonus > 0 ? `Título: +${fmtMoney(o.titleBonus)}` : 'Sem bônus por título'}
                </div>
                <button type="button" class="btn btn-gold btn-sm" data-action="pick-sponsor" data-id="${o.id}">Assinar Contrato</button>
              </div>
            `).join('')}
          </div>
        </div>`;

    revCard.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
        <span class="kicker">📊 Fontes de Renda do Clube</span>
        <span style="font-size:0.72rem;color:var(--muted);">Fechamento automático na virada de cada mês</span>
      </div>
      <div class="fin-sources-grid tabular">
        <div class="fin-src-box">
          <span class="fin-src-lbl">🎟️ Bilheteria</span>
          <span class="fin-src-val">~${fmtMoney(fc.avgTicketHome)}</span>
          <span class="fin-src-sub">Por jogo em casa</span>
        </div>
        <div class="fin-src-box">
          <span class="fin-src-lbl">🏟️ Sócio-Torcedor</span>
          <span class="fin-src-val">+${fmtMoney(fc.socio)}</span>
          <span class="fin-src-sub">~${fc.sociosCount.toLocaleString('pt-BR')} sócios ativos/mês</span>
        </div>
        <div class="fin-src-box">
          <span class="fin-src-lbl">📺 Direitos de TV</span>
          <span class="fin-src-val">+${fmtMoney(fc.tv)}</span>
          <span class="fin-src-sub">Cota fixa • Série ${s.myDiv}/mês</span>
        </div>
        <div class="fin-src-box">
          <span class="fin-src-lbl">💼 Patrocínio Máster</span>
          <span class="fin-src-val">${sp ? `+${fmtMoney(sp.monthly)}` : 'R$ 0'}</span>
          <span class="fin-src-sub">${sp ? sp.name : 'Sem contrato ativo'}</span>
        </div>
        <div class="fin-src-box">
          <span class="fin-src-lbl">🏆 Prêmios &amp; Vendas</span>
          <span class="fin-src-val" style="color:var(--gold);">Variável</span>
          <span class="fin-src-sub">Copa, liga e mercado</span>
        </div>
      </div>
      ${sponsorBlock}
    `;
  }

  const items = [
    ['stadium', '🏟 Estádio', 'Aumenta capacidade e renda de bilheteria'],
    ['ct', '🏋️ Centro de Treinamento', 'Acelera recuperação física e de lesões'],
    ['youth', '🌱 Academia da Base', 'Revela jovens com maior potencial']
  ];
  document.getElementById('infraList').innerHTML = items.map(([k, name, desc]) => {
    const lv = s.infra[k], cost = lv * 1400000;
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-radius:10px;background:var(--bg-2);border:1px solid var(--border);">
        <div><div style="font-weight:800;font-size:0.88rem;">${name} • Nível ${lv}/5</div><div style="font-size:0.74rem;color:var(--muted);">${desc}</div></div>
        <button class="btn btn-gold btn-sm" data-action="upgrade-infra" data-key="${k}" ${lv >= 5 || s.cash < cost ? 'disabled' : ''}>${lv >= 5 ? 'Máx.' : fmtMoney(cost)}</button>
      </div>`;
  }).join('');

  document.getElementById('ledgerList').innerHTML = s.ledger.map(l => `
    <div class="ledger-row ${l.val >= 0 ? 'in' : 'out'} tabular">
      <div class="ledger-meta">
        <span>${l.txt}</span>
        ${l.date ? `<em>${formatDayMonth(l.date)}</em>` : ''}
      </div>
      <strong>${l.val >= 0 ? '+' : ''}${fmtMoney(l.val)}</strong>
    </div>`).join('');
}

function renderCareer() {
  const s = App.save;
  const c = s.career;
  const mgr = s.manager || { name: 'Técnico', origin: 'estrategista', avatar: 'av1', level: 1, xp: 0, points: 0, skills: { tatica: 1, negociacao: 1, gestao: 1, olheiro: 1 } };
  const originObj = MANAGER_ORIGINS[mgr.origin] || MANAGER_ORIGINS.estrategista;
  const needXp = xpForNextLevel(mgr.level);
  const xpPct = Math.min(100, Math.round((mgr.xp / Math.max(1, needXp)) * 100));
  const club = getClub(s.myClubId);
  const board = s.board || { confidence: 68, ultimatum: null };
  const bConf = Math.max(0, Math.min(100, Number(board.confidence) ?? 68));
  const bCol = bConf >= 60 ? '#10b981' : bConf >= 35 ? '#f59e0b' : '#ef4444';
  const ultHtml = board.ultimatum
    ? `<div class="ultimatum-box"><strong>🚨 ULTIMATO:</strong> Conquiste <strong>${board.ultimatum.targetPts} pts</strong> em <strong>${board.ultimatum.gamesLeft}</strong> jogo(s) (atual: ${board.ultimatum.earnedPts}).</div>`
    : '';

  const profCard = document.getElementById('managerProfileCard');
  if (profCard) {
    profCard.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
        <span class="kicker">👔 Perfil do Técnico &amp; Habilidades</span>
        <span class="window-pill ${mgr.points > 0 ? 'open' : 'closed'} tabular">
          ${mgr.points > 0 ? `⭐ ${mgr.points} ponto${mgr.points > 1 ? 's' : ''} disponível${mgr.points > 1 ? 'is' : ''}` : 'Sem pontos livres'}
        </span>
      </div>
      <div class="mgr-profile-grid">
        <div class="mgr-id-col">
          <div class="mgr-id-head">
            <div style="flex-shrink:0;">${getManagerAvatarSVG(mgr.avatar, 64)}</div>
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${mgr.name}</div>
              <div style="font-size:0.74rem;color:var(--gold);font-weight:700;">${originObj.icon} ${originObj.lbl} • Nível ${mgr.level}</div>
              <div style="font-size:0.7rem;color:var(--muted);">Objetivo: ${club.goal}</div>
            </div>
          </div>
          <div class="board-conf-box tabular">
            <div class="board-conf-head"><span>🏛️ Confiança da Diretoria</span><strong style="color:${bCol};">${bConf}%</strong></div>
            <div class="board-conf-track"><div class="board-conf-fill" style="width:${bConf}%;background:${bCol};"></div></div>
          </div>
          ${ultHtml}
          <div class="mgr-xp-wrap tabular">
            <div style="display:flex;justify-content:space-between;font-size:0.7rem;color:var(--muted);">
              <span>Progresso de Nível</span><span>${mgr.xp} / ${needXp} XP</span>
            </div>
            <div class="mgr-xp-track"><div class="mgr-xp-fill" style="width:${xpPct}%;"></div></div>
          </div>
          <div class="mgr-name-row">
            <input id="mgrNameInput" type="text" maxlength="32" value="${mgr.name.replace(/"/g, '&quot;')}" placeholder="Nome do técnico" />
            <button type="button" class="btn btn-secondary btn-sm" data-action="save-mgr-name">Salvar</button>
          </div>
          <div class="mgr-avatar-picker" title="Escolha seu avatar">
            ${MANAGER_AVATARS.map(av => `
              <button type="button" class="mgr-av-btn ${mgr.avatar === av.id ? 'active' : ''}" data-action="pick-mgr-avatar" data-val="${av.id}" title="${av.lbl}">
                ${getManagerAvatarSVG(av.id, 34)}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="mgr-skills-grid">
          ${MANAGER_SKILLS.map(sk => {
            const lv = (mgr.skills && mgr.skills[sk.key]) || 1;
            const canUp = mgr.points > 0 && lv < 5;
            return `
              <div class="mgr-skill-card">
                <div class="mgr-skill-head">
                  <strong style="font-size:0.86rem;">${sk.icon} ${sk.lbl}</strong>
                  <span class="tabular" style="font-size:0.76rem;color:var(--gold);font-weight:800;">Nv.${lv}/5</span>
                </div>
                <div class="mgr-skill-pips">
                  ${[1, 2, 3, 4, 5].map(n => `<span class="mgr-pip ${n <= lv ? 'on' : ''}"></span>`).join('')}
                </div>
                <div class="mgr-skill-desc">${sk.desc}</div>
                <button type="button" class="btn ${canUp ? 'btn-gold' : 'btn-secondary'} btn-sm" data-action="upgrade-mgr-skill" data-key="${sk.key}" ${canUp ? '' : 'disabled'}>
                  ${lv >= 5 ? 'Nível Máximo' : '+1 Evoluir'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const apr = c.games ? Math.round(((c.wins * 3 + c.draws) / (c.games * 3)) * 100) : 0;
  document.getElementById('careerKpis').innerHTML = `
    <div class="card"><span class="kicker">Reputação</span><div style="font-size:1.35rem;font-weight:900;color:var(--gold);margin-top:4px;">${c.rep}/99</div></div>
    <div class="card"><span class="kicker">Jogos / Vitórias</span><div style="font-size:1.35rem;font-weight:900;margin-top:4px;">${c.games} / ${c.wins}</div></div>
    <div class="card"><span class="kicker">Aproveitamento</span><div style="font-size:1.35rem;font-weight:900;color:var(--emerald);margin-top:4px;">${apr}%</div></div>
    <div class="card"><span class="kicker">Títulos</span><div style="font-size:1.35rem;font-weight:900;color:var(--gold);margin-top:4px;">${c.trophies.length}</div></div>
  `;
  document.getElementById('trophyShelf').innerHTML = c.trophies.length ? c.trophies.map(t => `
    <div class="card" style="background:var(--bg-2);text-align:center;min-width:130px;padding:12px;">
      ${getTrophySVG()}
      <div style="font-weight:800;font-size:0.8rem;margin-top:4px;">${t.title}</div>
      <div style="font-size:0.72rem;color:var(--muted);">${t.club} • ${t.year}</div>
    </div>`).join('') : '<p style="font-size:0.84rem;color:var(--muted);">Conquiste títulos nacionais para preencher sua estante de taças.</p>';

  const rec = c.records || { biggestWin: c.biggestWin || { txt: '—' }, bestStreak: c.bestStreak || 0, topScorer: { name: '—', goals: 0, club: '' }, biggestCrowd: { fans: 0, rev: 0, txt: '—' } };
  const bigWinTxt = (rec.biggestWin && rec.biggestWin.txt) || (c.biggestWin && c.biggestWin.txt) || '—';
  const bestStr = Math.max(Number(rec.bestStreak) || 0, Number(c.bestStreak) || 0);
  const topSc = rec.topScorer && rec.topScorer.goals > 0 ? `${rec.topScorer.name} (${rec.topScorer.goals} gols · ${rec.topScorer.club})` : '—';
  const bigCrowdTxt = (rec.biggestCrowd && rec.biggestCrowd.fans > 0 && rec.biggestCrowd.txt) ? rec.biggestCrowd.txt : '—';

  document.getElementById('careerRecords').innerHTML = `
    <span class="kicker">🏅 Recordes da Carreira</span>
    <div class="records-grid tabular">
      <div class="record-tile">
        <span class="record-lbl">🔥 Maior Goleada</span>
        <span class="record-val">${bigWinTxt}</span>
      </div>
      <div class="record-tile">
        <span class="record-lbl">📈 Sequência de Vitórias</span>
        <span class="record-val">${bestStr} seguida(s)</span>
        <span class="record-sub">Atual: ${c.streak || 0} vitória(s)</span>
      </div>
      <div class="record-tile">
        <span class="record-lbl">⚽ Maior Artilheiro</span>
        <span class="record-val">${topSc}</span>
      </div>
      <div class="record-tile">
        <span class="record-lbl">🎟️ Maior Público / Renda</span>
        <span class="record-val">${bigCrowdTxt}</span>
      </div>
      <div class="record-tile">
        <span class="record-lbl">💰 Maior Venda</span>
        <span class="record-val">${c.biggestSale.txt}</span>
      </div>
      <div class="record-tile">
        <span class="record-lbl">📊 Resumo Geral</span>
        <span class="record-val">${c.games}J • ${c.wins}V ${c.draws}E ${c.losses}D</span>
        <span class="record-sub">Aproveitamento: ${apr}%</span>
      </div>
    </div>
    ${Array.isArray(c.seasonAwards) && c.seasonAwards.length ? `
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);">
        <span class="kicker" style="color:var(--gold);">🏆 Prêmios de Fim de Temporada</span>
        <div class="awards-list">
          ${c.seasonAwards.map(aw => `
            <div class="award-row">
              <strong>${aw.year} • Série ${aw.div}</strong>
              <div>⚽ Artilheiro: ${aw.scorer}</div>
              <div>⭐ Craque: ${aw.mvp}</div>
              <div>👔 Melhor Técnico: ${aw.coach}${aw.wonCoach ? ' <span style="color:var(--emerald);font-weight:800;">(Você!)</span>' : ''}</div>
            </div>`).join('')}
        </div>
      </div>
    ` : ''}
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span class="kicker">🎖️ Conquistas do Técnico</span>
        <span class="tabular" style="font-size:0.72rem;color:var(--gold);font-weight:800;">${(c.achievements || []).length}/${ACHIEVEMENTS.length}</span>
      </div>
      <div class="ach-grid">
        ${ACHIEVEMENTS.map(a => {
          const got = Array.isArray(c.achievements) && c.achievements.includes(a.id);
          return `<div class="ach-tile ${got ? 'unlocked' : ''}">
            <span class="ach-ico">${a.icon}</span>
            <div>
              <strong>${a.name}</strong>
              <div style="font-size:0.68rem;color:var(--muted);">${a.desc}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
  `;
  document.getElementById('careerHistory').innerHTML = c.history.length ? `
    <table><thead><tr><th>Ano</th><th>Clube</th><th>Divisão</th><th>Pos.</th></tr></thead><tbody>
    ${c.history.map(h => `<tr><td>${h.year}</td><td>${h.club}</td><td>Série ${h.div}</td><td><strong>${h.pos}</strong></td></tr>`).join('')}
    </tbody></table>` : '<p style="font-size:0.78rem;color:var(--muted);margin-top:8px;">Complete uma temporada para registrar seu histórico.</p>';
}

function openHowToPlayModal() {
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
      <div>
        <span class="kicker">Guia Rápido</span>
        <h3 style="margin:2px 0 0;">📖 Como Jogar</h3>
      </div>
      <button class="btn btn-secondary btn-sm" data-action="close-modal">Fechar</button>
    </div>
    <div class="guide-cards">
      <div class="guide-card">
        <strong>1. ⏩ Ritmo da Temporada</strong>
        <p>Na <strong>Central</strong>, acompanhe a faixa de 7 dias e clique em <strong>⏩ Avançar</strong>. O tempo avança sozinho e para automaticamente em dias de jogo, abertura/fechamento de janela e decisões importantes.</p>
      </div>
      <div class="guide-card">
        <strong>2. 📋 Tática, Elenco e Treinos</strong>
        <p>Na <strong>Prancheta</strong>, consulte o <strong>Relatório do Rival</strong>, escolha formação e instruções táticas, defina <strong>Capitão</strong> e batedores de pênalti/falta e ajuste o <strong>Foco e Intensidade</strong> dos treinos.</p>
      </div>
      <div class="guide-card">
        <strong>3. ⚽ Partida ao Vivo</strong>
        <p>Altere postura e velocidade (1x, 2x ou 4x) durante o jogo. Fique de olho nas barrinhas de energia para substituir no momento certo e use a <strong>Conversa no Intervalo</strong> para mudar o 2º tempo.</p>
      </div>
      <div class="guide-card">
        <strong>4. 🔁 Mercado, Base e Empréstimos</strong>
        <p>Use os filtros do <strong>Mercado</strong> para contratar durante as janelas abertas. Fora da janela, <strong>Agentes Livres</strong>, renovações e a <strong>Base</strong> seguem disponíveis. Você também pode emprestar jovens ou trazer reforços por 1 temporada.</p>
      </div>
      <div class="guide-card">
        <strong>5. 💰 Finanças e Diretoria</strong>
        <p>Acompanhe a folha salarial mensal contra suas receitas (Bilheteria, Sócio-Torcedor, TV e Patrocínio Máster). Evolua Estádio, CT e Base e mantenha a <strong>Confiança da Diretoria</strong> alta para evitar ultimato e demissão.</p>
      </div>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:12px;" data-action="close-modal">Entendi, vamos jogar!</button>
  `);
}

function openSettingsModal() {
  const spd = CloudSync.getSpeed();
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3>⚙️ Configurações</h3>
      <button class="btn btn-secondary btn-sm" data-action="close-modal">Fechar</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span>Efeitos Sonoros (Partida ao Vivo)</span>
        <button class="btn btn-secondary btn-sm" data-action="toggle-sound-modal">${AudioFX.isOn() ? '🔊 Ligado' : '🔇 Mudo'}</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span>Velocidade Padrão da Partida</span>
        <div class="seg-group">
          ${[1, 2, 4].map(v => `<button class="seg-btn ${spd === v ? 'active' : ''}" data-action="set-def-speed" data-val="${v}">${v}x</button>`).join('')}
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.84rem;color:var(--muted);">
        <span>Status CloudSync</span><strong>${CloudSync.getStatus() === 'cloud' ? '☁️ Sincronizado' : '💾 LocalStorage'}</strong>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px solid var(--border);">
        <button class="btn btn-secondary btn-sm" data-action="export-save" ${!App.save ? 'disabled' : ''}>⬇️ Exportar Save (.json)</button>
        <button class="btn btn-secondary btn-sm" data-action="import-save">⬆️ Importar Save (.json)</button>
        <button class="btn btn-danger btn-sm" data-action="reset-career" ${!App.save ? 'disabled' : ''}>🗑️ Reiniciar Carreira</button>
      </div>
    </div>
  `);
}

/* =====================================================================
   RODADA 5: AUXILIARES DE UI DA PARTIDA (SUB-MODAL, TIMELINE, ALERTAS)
   ===================================================================== */
function getFitBadge(playerPos, targetPos) {
  if (!targetPos) return { label: 'Ideal', cls: 'fit-ideal' };
  const c = posCompat(playerPos, targetPos);
  if (c >= 0.95) return { label: 'Ideal', cls: 'fit-ideal' };
  if (c >= 0.72) return { label: 'Improvisado', cls: 'fit-improv' };
  return { label: 'Fora de Posição', cls: 'fit-out' };
}

function renderSubModalHTML(opts) {
  const {
    sq,
    form = '4-3-3',
    subsUsed = 0,
    maxSubs = 5,
    pendingSubs = [],
    selectedOut = null,
    mobileTab = 'pitch',
    crisis = null,
    gkFixed = false
  } = opts;

  const slots = FORMATIONS[form] || FORMATIONS['4-3-3'];
  const totalQueued = subsUsed + pendingSubs.length;
  const subsLeft = Math.max(0, maxSubs - totalQueued);
  const bench = sq.slice(11, 22).map((p, i) => ({ p, idx: 11 + i })).filter(x => x.p && !x.p.subbedOut && !x.p.red);

  const pendingByOut = new Map(pendingSubs.map((s, k) => [s.outIdx, { ...s, k }]));
  const pendingByIn = new Map(pendingSubs.map((s, k) => [s.inIdx, { ...s, k }]));

  const isInjuryCrisis = crisis && crisis.type === 'injury';
  const isRedCrisis = crisis && crisis.type === 'red';
  const isGkCrisis = Boolean(isRedCrisis && crisis.isGK && !gkFixed);
  const injuredIdx = isInjuryCrisis ? crisis.playerIdx : -1;
  const injuryResolved = !isInjuryCrisis || pendingByOut.has(injuredIdx);
  const noSubsForInjury = isInjuryCrisis && !injuryResolved && (subsLeft <= 0 || bench.length === 0);

  // Posição-alvo para calcular selo de encaixe do banco
  let targetSlotPos = null;
  if (selectedOut !== null && slots[selectedOut]) {
    targetSlotPos = slots[selectedOut].r;
  } else if (isGkCrisis) {
    targetSlotPos = 'GOL';
  } else if (isInjuryCrisis && slots[injuredIdx]) {
    targetSlotPos = slots[injuredIdx].r;
  }

  let crisisBanner = '';
  if (isInjuryCrisis) {
    crisisBanner = `
      <div class="sub-crisis-banner crisis-injury">
        <strong>🚑 LESÃO EM CAMPO!</strong>
        <span>${sq[injuredIdx] ? sq[injuredIdx].short : 'Atleta'} não pode continuar.${
          noSubsForInjury
            ? ' Todas as 5 trocas já foram usadas (ou sem reservas). Você precisará seguir com 10 em campo.'
            : ' Selecione um reserva no banco para substituí-lo e voltar ao jogo.'
        }</span>
      </div>`;
  } else if (isRedCrisis) {
    crisisBanner = `
      <div class="sub-crisis-banner crisis-red">
        <strong>🟥 EXPULSÃO! ${crisis.playerName || ''}</strong>
        <span>${isGkCrisis
          ? 'Seu goleiro foi expulso! Coloque um goleiro reserva (sacrificando um jogador de linha) ou improvise um titular no gol para continuar.'
          : 'Seu time ficou com um a menos. Reorganize a equipe ou confirme para voltar ao jogo.'}</span>
      </div>`;
  }

  const startersHTML = sq.slice(0, 11).map((p, i) => {
    const slotPos = slots[i] ? slots[i].r : p.pos;
    const ene = Math.max(0, Math.min(100, Math.round(p.energy)));
    const eneCol = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
    const q = pendingByOut.get(i);
    const inPlayer = q ? sq[q.inIdx] : null;
    const isSel = selectedOut === i;
    const isInj = Boolean(p.injuredInMatch);
    const isRed = Boolean(p.red);
    const isOff = Boolean(p.offPitch);
    const rowCls = [
      'sub-row',
      isSel ? 'selected' : '',
      q ? 'queued' : '',
      isInj ? 'is-injured' : '',
      isRed || isOff ? 'is-red' : '',
      !isRed && !isInj && ene < 40 ? 'is-tired' : '',
      !isRed && p.yCard ? 'is-booked' : ''
    ].filter(Boolean).join(' ');

    const badges = [
      isInj ? '<span class="sub-tag tag-inj">🚑 Lesão</span>' : '',
      isRed ? '<span class="sub-tag tag-red">🟥 Expulso</span>' : '',
      isOff && !isRed ? '<span class="sub-tag tag-red">Fora</span>' : '',
      !isRed && p.yCard ? '<span class="sub-tag tag-yel">🟨</span>' : '',
      !isRed && !isInj && ene < 40 ? '<span class="sub-tag tag-low">Exausto</span>' : ''
    ].filter(Boolean).join('');

    const gkImprovBtn = (isGkCrisis && i > 0 && !isRed && !isInj && !isOff)
      ? `<button type="button" class="btn btn-gold btn-xs" data-action="sub-improv-gk" data-idx="${i}">🧤 No Gol</button>`
      : '';

    const canSelect = !isRed && !isOff;
    return `
      <div class="${rowCls}" ${canSelect ? `data-action="pick-sub-out" data-idx="${i}"` : ''}>
        <div class="sub-row-top">
          <span class="pos-b pos-${p.pos}">${p.pos}</span>
          <span class="sub-name">${p.short} <small class="sub-slot-lbl">(${slotPos})</small></span>
          <span class="sub-badges">${badges}</span>
          <span class="tabular sub-ovr">${p.ovr}</span>
          ${gkImprovBtn}
        </div>
        <div class="sub-row-bot">
          <div class="sub-ene-track"><div class="sub-ene-fill" style="width:${ene}%;background:${eneCol};"></div></div>
          <span class="tabular sub-ene-num" style="color:${eneCol};">${ene}%</span>
          ${inPlayer ? `<span class="sub-queued-chip">→ ${inPlayer.short}</span>` : ''}
        </div>
      </div>`;
  }).join('');

  const benchHTML = bench.length ? bench.map(({ p, idx }) => {
    const ene = Math.max(0, Math.min(100, Math.round(p.energy)));
    const eneCol = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
    const q = pendingByIn.get(idx);
    const outPlayer = q ? sq[q.outIdx] : null;
    const fit = getFitBadge(p.pos, targetSlotPos || p.pos);
    const disabled = (!q && subsLeft <= 0) || (selectedOut === null && !isGkCrisis && !q);
    const rowCls = [
      'sub-row bench-row',
      q ? 'queued' : '',
      disabled ? 'is-dim' : ''
    ].filter(Boolean).join(' ');

    return `
      <div class="${rowCls}" data-action="pick-sub-in" data-idx="${idx}">
        <div class="sub-row-top">
          <span class="pos-b pos-${p.pos}">${p.pos}</span>
          <span class="sub-name">${p.short}</span>
          <span class="sub-fit-pill ${fit.cls}">${fit.label}</span>
          <span class="tabular sub-ovr">${p.ovr}</span>
        </div>
        <div class="sub-row-bot">
          <div class="sub-ene-track"><div class="sub-ene-fill" style="width:${ene}%;background:${eneCol};"></div></div>
          <span class="tabular sub-ene-num" style="color:${eneCol};">${ene}%</span>
          ${outPlayer ? `<span class="sub-queued-chip">Entra por ${outPlayer.short}</span>` : ''}
        </div>
      </div>`;
  }).join('') : `<div style="font-size:0.78rem;color:var(--muted);padding:12px;text-align:center;">Sem reservas disponíveis no banco.</div>`;

  const pendingHTML = pendingSubs.length ? `
    <div class="sub-pending-list">
      ${pendingSubs.map((item, k) => {
        const op = sq[item.outIdx], ip = sq[item.inIdx];
        return `<span class="sub-pending-chip">
          🔄 <strong>${op ? op.short : '?'}</strong> → <strong style="color:var(--emerald);">${ip ? ip.short : '?'}</strong>${item.forGk ? ' (🧤 Gol)' : ''}
          <button type="button" class="sub-chip-x" data-action="sub-remove-pending" data-idx="${k}" aria-label="Remover troca">✕</button>
        </span>`;
      }).join('')}
    </div>` : '';

  const canConfirm = !isGkCrisis && (!isInjuryCrisis || injuryResolved);
  const canCloseWithoutSwap = !isGkCrisis && !isInjuryCrisis;

  return `
    <div class="sub-modal-head">
      <div>
        <h3 id="subModalTitle" style="margin:0;font-size:1.05rem;">🔄 Substituições &amp; Reorganização</h3>
        <div class="tabular sub-modal-meta">
          Trocas: <strong>${totalQueued}/${maxSubs}</strong> • Restam <strong>${subsLeft}</strong>
          ${selectedOut !== null && sq[selectedOut] ? ` • Selecionado: <strong style="color:var(--gold);">${sq[selectedOut].short}</strong>` : ''}
        </div>
      </div>
      ${canCloseWithoutSwap ? `<button type="button" class="btn btn-secondary btn-sm" data-action="close-subs">Fechar</button>` : ''}
    </div>

    ${crisisBanner}

    <div class="sub-mobile-tabs" role="tablist">
      <button type="button" class="sub-mtab ${mobileTab === 'pitch' ? 'active' : ''}" data-action="sub-tab" data-val="pitch">Em Campo (11)</button>
      <button type="button" class="sub-mtab ${mobileTab === 'bench' ? 'active' : ''}" data-action="sub-tab" data-val="bench">Banco (${bench.length})</button>
    </div>

    <div class="sub-cols ${mobileTab === 'bench' ? 'show-bench' : 'show-pitch'}">
      <div class="sub-col sub-col-pitch">
        <div class="sub-col-hdr">
          <span class="kicker">Titulares (11)</span>
          <span style="font-size:0.68rem;color:var(--muted);">Toque para escolher quem sai</span>
        </div>
        <div class="sub-list">${startersHTML}</div>
      </div>
      <div class="sub-col sub-col-bench">
        <div class="sub-col-hdr">
          <span class="kicker">Banco de Reservas</span>
          <span style="font-size:0.68rem;color:var(--muted);">${targetSlotPos ? `Encaixe p/ ${targetSlotPos}` : 'Selecione um titular'}</span>
        </div>
        <div class="sub-list">${benchHTML}</div>
      </div>
    </div>

    ${pendingHTML}

    <div class="sub-modal-foot">
      ${noSubsForInjury
        ? `<button type="button" class="btn btn-danger" style="width:100%;" data-action="sub-continue-ten">⚠️ Seguir com 10 em campo</button>`
        : `<button type="button" class="btn btn-primary" style="width:100%;" data-action="sub-confirm-batch" ${!canConfirm ? 'disabled' : ''}>
            ${pendingSubs.length > 0 ? `✅ Confirmar (${pendingSubs.length}) e Voltar ao Jogo` : '▶️ Confirmar e Voltar ao Jogo'}
          </button>`}
    </div>
  `;
}

function renderTimelineMarkersHTML(events, totalMax) {
  if (!Array.isArray(events) || !events.length) return '';
  const max = Math.max(90, totalMax || 92);
  return events.map((ev, i) => {
    const pct = Math.max(1, Math.min(99, (ev.min / max) * 100));
    const tip = `${ev.min}' • ${ev.label}`;
    const safeTip = tip.replace(/"/g, '&quot;');
    return `<button type="button" class="sb-tm-pin pin-${ev.type}" style="left:${pct.toFixed(2)}%;" title="${safeTip}" data-action="m-timeline-tip" data-tip="${safeTip}" aria-label="${safeTip}">${ev.icon}</button>`;
  }).join('');
}

function renderStaffAlertsHTML(sq) {
  if (!Array.isArray(sq)) return '';
  const alerts = [];
  sq.slice(0, 11).forEach(p => {
    if (!p || p.red || p.offPitch) return;
    const ene = Math.round(p.energy);
    if (ene < 40) alerts.push(`🔋 ${p.short} (${ene}%)`);
    else if (p.yCard) alerts.push(`🟨 ${p.short} (pendurado)`);
  });
  if (!alerts.length) return '';
  const shown = alerts.slice(0, 3).join(' • ');
  const more = alerts.length > 3 ? ` +${alerts.length - 3}` : '';
  return `<span class="staff-alert-lead">📋 Comissão:</span> <span class="staff-alert-items">${shown}${more}</span> <span class="staff-alert-cta">Substituir →</span>`;
}

export {
  renderHome,
  renderClubSelect,
  renderHub,
  renderCentral,
  highlightWeekStripDate,
  renderCalendar,
  renderCalendarDayDetail,
  renderTactics,
  renderTacticsBoard,
  renderSquadFull,
  renderTrainingSubTab,
  openPlayerModal,
  renderComps,
  buildTableHTML,
  renderMarket,
  renderScoutsHub,
  renderWatchlistAndLeague,
  openMarketPlayerModal,
  openCompareModal,
  openNegotiation,
  renderYouth,
  renderFinance,
  renderCareer,
  openHowToPlayModal,
  openSettingsModal,
  getFitBadge,
  renderSubModalHTML,
  renderTimelineMarkersHTML,
  renderStaffAlertsHTML
};
