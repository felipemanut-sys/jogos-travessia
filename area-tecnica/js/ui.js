import { CloudSync, AudioFX } from './cloud-audio.js';
import { getOfficialLogoSVG, getClubBadgeSVG, getTrophySVG, showScreen, openModal } from './visual.js';
import {
  CLUBS,
  getClub,
  TRAITS,
  FORMATIONS,
  POSTURES,
  STYLES,
  TRAINING_FOCUSES,
  fmtMoney,
  posCompat,
  calcTeamPower
} from './clubs.js';
import {
  App,
  makeISO,
  parseISO,
  formatShortDate,
  formatMonthYear,
  getTransferWindowStatus,
  migrateSave,
  getMyNextMatch,
  isTodayMatchDay,
  getDaysToNextMatch,
  getMonthEvents,
  sortTable
} from './season.js';

/* =====================================================================
   12. RENDERIZAÇÃO DE TELAS & MODAIS
   ===================================================================== */
function renderHome() {
  document.getElementById('homeLogoSlot').innerHTML =
    `<img src="assets/logo-area-tecnica.webp" alt="Área Técnica" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />` +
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
    <article class="card club-card ${App.selectedClubId===c.id?'selected':''}" data-action="pick-club" data-cid="${c.id}">
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="width:46px;height:46px;flex-shrink:0;">${getClubBadgeSVG(c, 46)}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-weight:900;font-size:0.94rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.name}</div>
          <div style="font-size:0.74rem;color:var(--muted);">${c.city} • OVR ${c.baseOvr}</div>
          <div style="font-size:0.7rem;color:#6ee7b7;">🏟 ${c.stadium} (${(c.cap/1000).toFixed(0)}k)</div>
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

function updateHeaderClock() {
  const s = App.save;
  if (!s || !s.season) return;
  const dateEl = document.getElementById('hdrDateText');
  const cdEl = document.getElementById('hdrCountdown');
  const btnAdv = document.getElementById('btnHdrAdvance');
  if (dateEl) dateEl.textContent = formatShortDate(s.season.date);

  if (s.season.seasonEnded) {
    if (cdEl) cdEl.textContent = 'Temporada encerrada';
    if (btnAdv) {
      btnAdv.dataset.action = 'open-eos';
      btnAdv.textContent = '🏁 Encerrar';
      btnAdv.classList.add('match-ready');
      btnAdv.disabled = false;
    }
    return;
  }

  const info = getDaysToNextMatch();
  const matchToday = isTodayMatchDay();
  if (matchToday) {
    if (cdEl) cdEl.textContent = '⚽ Dia de Jogo!';
    if (btnAdv) {
      btnAdv.dataset.action = 'play-next';
      btnAdv.textContent = '⚽ Jogar Partida';
      btnAdv.classList.add('match-ready');
      btnAdv.disabled = false;
    }
  } else {
    if (cdEl) {
      cdEl.textContent = info.days !== null
        ? (info.days === 0 ? 'Hoje: rodada' : info.days === 1 ? 'Próx. jogo amanhã' : `Próx. jogo em ${info.days}d`)
        : 'Fim da tabela';
    }
    if (btnAdv) {
      btnAdv.dataset.action = 'advance-days';
      btnAdv.textContent = '⏩ Avançar';
      btnAdv.classList.remove('match-ready');
      btnAdv.disabled = Boolean(App._advancing);
    }
  }
}

function renderHub() {
  const s = App.save;
  if (!s) { renderHome(); return; }
  migrateSave(s);
  const c = getClub(s.myClubId);
  document.getElementById('hdrBadge').innerHTML = getClubBadgeSVG(c, 36);
  document.getElementById('hdrTitle').textContent = c.name;
  document.getElementById('hdrMeta').textContent = `Série ${s.myDiv} • ${s.season.year} • ${fmtMoney(s.cash)}`;
  updateHeaderClock();

  if (!App.calViewYear || !App.calViewMonth) {
    const pNow = parseISO(s.season.date);
    App.calViewYear = pNow.y;
    App.calViewMonth = pNow.m;
  }

  ['calendar','tactics','comps','market','youth','finance','career'].forEach(t => {
    const cap = t[0].toUpperCase() + t.slice(1);
    document.getElementById('tab' + cap).classList.toggle('hidden', App.activeTab !== t);
  });
  document.querySelectorAll('.nav-btn, .mob-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === App.activeTab));

  if (App.activeTab === 'calendar') renderCalendar();
  else if (App.activeTab === 'tactics') renderTactics();
  else if (App.activeTab === 'comps') renderComps();
  else if (App.activeTab === 'market') renderMarket();
  else if (App.activeTab === 'youth') renderYouth();
  else if (App.activeTab === 'finance') renderFinance();
  else if (App.activeTab === 'career') renderCareer();

  showScreen('screenHub');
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
        inner += `<span class="cal-chip res-${ev.result}">${resLbl} ${ev.hg}×${ev.ag} ${opp.abbr}</span>`;
      } else {
        inner += `<span class="cal-chip ${ev.isCopa ? 'copa' : 'league'}">${ev.isCopa ? '🏆' : loc} ${opp.abbr}</span>`;
      }
      if (ev.windowNote) inner += `<span class="cal-win-dot">● Janela</span>`;
    } else if (ev && ev.kind === 'window') {
      inner += `<span class="cal-win-dot">${ev.type === 'open' ? '🟢 Jan.' : '🔴 Jan.'}</span>`;
    }

    html += `<button type="button" class="${cls}" data-action="cal-pick-day" data-iso="${iso}">${inner}</button>`;
  }

  document.getElementById('calGrid').innerHTML = html;

  // Renderiza Foco de Treino (1 clique)
  const activeFocus = s.trainingFocus || 'equilibrado';
  const tb = s.trainingBonus;
  const bonusBadge = document.getElementById('trainingBonusBadge');
  if (bonusBadge) {
    bonusBadge.textContent = tb && tb.val > 0
      ? (tb.type === 'ofensivo' ? `+${tb.val} ATQ temp.` : `+${tb.val} DEF temp.`)
      : '';
  }
  document.getElementById('trainingFocusBox').innerHTML = Object.values(TRAINING_FOCUSES).map(f => `
    <button type="button" class="focus-card ${activeFocus === f.key ? 'active' : ''}" data-action="set-training" data-val="${f.key}">
      <div class="focus-card-title">${f.icon} ${f.lbl}</div>
      <div class="focus-card-desc">${f.desc}</div>
    </button>
  `).join('');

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
      <p style="font-size:0.82rem;color:var(--muted);margin-top:6px;">Dia livre para descanso, recuperação física e ajustes táticos no CT.</p>
    `;
    return;
  }

  if (ev.kind === 'window') {
    box.innerHTML = `
      <span class="kicker">${formatShortDate(iso)}</span>
      <h4 style="margin:6px 0 4px;">${ev.type === 'open' ? '🟢' : '🔴'} ${ev.label}</h4>
      <p style="font-size:0.8rem;color:var(--muted);">Negociações entre clubes ficam ${ev.type === 'open' ? 'liberadas' : 'encerradas'}. Agentes livres, renovações e base seguem ativos o ano todo.</p>
    `;
    return;
  }

  const h = getClub(ev.h), a = getClub(ev.a);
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
    <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${formatShortDate(iso)} • 🏟 ${h.stadium}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin:10px 0;background:var(--bg-2);padding:10px;border-radius:10px;">
      <div style="text-align:center;flex:1;">${getClubBadgeSVG(h, 38)}<div style="font-weight:800;font-size:0.78rem;margin-top:3px;">${h.abbr}</div></div>
      <div class="tabular" style="font-weight:900;font-size:1.25rem;padding:0 8px;">${isPlayed ? `${ev.hg} × ${ev.ag}` : '×'}</div>
      <div style="text-align:center;flex:1;">${getClubBadgeSVG(a, 38)}<div style="font-weight:800;font-size:0.78rem;margin-top:3px;">${a.abbr}</div></div>
    </div>
    ${isPlayed && ev.penH !== null ? `<div style="text-align:center;font-size:0.74rem;color:var(--gold);font-weight:800;">Pênaltis: ${ev.penH} × ${ev.penA}</div>` : ''}
    ${!isPlayed && iso === App.save.season.date && isTodayMatchDay()
      ? `<button class="btn btn-primary btn-sm" style="width:100%;" data-action="play-next">⚽ Jogar Partida ao Vivo</button>`
      : ''}
  `;
}

function renderTactics() {
  const s = App.save, c = getClub(s.myClubId), sq = s.squads[s.myClubId];
  document.querySelectorAll('#formGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.formation));
  document.querySelectorAll('#postureGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.posture));
  document.querySelectorAll('#styleGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.style));

  const pow = calcTeamPower(sq.slice(0, 11), s.formation, s.posture, s.style, true, s.trainingBonus);
  document.getElementById('teamRatingsBar').innerHTML = `
    <span>ATQ <strong style="color:var(--text);">${pow.atq}</strong></span>
    <span>MEI <strong style="color:var(--text);">${pow.mei}</strong></span>
    <span>DEF <strong style="color:var(--text);">${pow.def}</strong></span>
    <span>OVR <strong style="color:var(--gold);">${pow.ovr}</strong></span>
  `;

  // Campo 2D
  const pitch = document.getElementById('tacticalPitch');
  pitch.querySelectorAll('.pitch-node').forEach(n => n.remove());
  const slots = FORMATIONS[s.formation];
  sq.slice(0, 11).forEach((p, i) => {
    const sl = slots[i];
    const comp = posCompat(p.pos, sl.r);
    const dotCol = (p.susp > 0 || p.injury > 0) ? '#ef4444' : comp === 1 ? '#10b981' : comp >= 0.85 ? '#f59e0b' : '#ef4444';
    const div = document.createElement('div');
    div.className = `pitch-node ${App.selectedSquadIdx === i ? 'selected' : ''}`;
    div.style.left = `${sl.x}%`; div.style.top = `${sl.y}%`;
    div.dataset.action = 'click-player'; div.dataset.idx = i;
    div.innerHTML = `
      <div class="jersey tabular" style="background:${sl.r === 'GOL' ? '#d97706' : c.c1};">
        ${p.num}<span class="compat-dot" style="background:${dotCol};"></span>
      </div>
      <div class="node-lbl">${p.short} <span style="color:var(--gold);">${p.ovr}</span></div>
      <div class="e-bar"><div style="width:${p.energy}%;background:${p.energy > 65 ? '#10b981' : p.energy > 38 ? '#f59e0b' : '#ef4444'};"></div></div>
    `;
    pitch.appendChild(div);
  });

  // Banco & Reservas (mostra lesão em dias e suspensão em jogos)
  document.getElementById('benchList').innerHTML = sq.map((p, i) => `
    <div class="squad-row ${App.selectedSquadIdx === i ? 'selected' : ''}" data-action="click-player" data-idx="${i}">
      <span class="pos-b pos-${p.pos}">${p.pos}</span>
      <div style="flex:1;min-width:0;">
        <div style="font-size:0.82rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${i < 11 ? '★ ' : ''}${p.short} ${p.trait ? TRAITS[p.trait].icon : ''} ${p.susp ? `<span style="color:#fca5a5;font-size:0.68rem;">🟥${p.susp}j</span>` : ''} ${p.injury ? `<span style="color:#fcd34d;font-size:0.68rem;">🚑${p.injury}d</span>` : ''}
        </div>
      </div>
      <span class="tabular" style="font-weight:800;font-size:0.82rem;color:var(--gold);">${p.ovr}</span>
      <span class="tabular" style="font-size:0.74rem;color:var(--muted);min-width:34px;text-align:right;">${p.energy}%</span>
      <button class="icon-pill" style="width:28px;height:28px;font-size:0.76rem;" data-action="open-player" data-idx="${i}" title="Ficha">ℹ️</button>
    </div>
  `).join('');

  // Próximo Jogo
  const nxt = getMyNextMatch();
  const box = document.getElementById('nextMatchCard');
  if (!nxt) {
    box.innerHTML = `<span class="kicker">Temporada Concluída</span><button class="btn btn-gold" style="width:100%;margin-top:10px;" data-action="open-eos">🏁 Encerrar Temporada ${s.season.year}</button>`;
  } else if (nxt.type === 'SIM_ONLY') {
    box.innerHTML = `<span class="kicker">${nxt.label}</span><p style="font-size:0.82rem;color:var(--muted);margin:8px 0 12px;">Seu time não atua nesta data. Avance o calendário.</p><button class="btn btn-primary" style="width:100%;" data-action="advance-days">⏩ Avançar Calendário</button>`;
  } else {
    const h = getClub(nxt.match.h), a = getClub(nxt.match.a);
    const matchToday = isTodayMatchDay();
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span class="kicker">${nxt.label}</span>
        ${nxt.date ? `<span style="font-size:0.7rem;color:var(--gold);font-weight:700;">${formatShortDate(nxt.date)}</span>` : ''}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin:12px 0;background:var(--bg-2);padding:12px;border-radius:10px;">
        <div style="text-align:center;flex:1;">${getClubBadgeSVG(h, 44)}<div style="font-weight:800;font-size:0.82rem;margin-top:4px;">${h.name}</div></div>
        <div style="font-weight:900;color:var(--muted);padding:0 8px;">×</div>
        <div style="text-align:center;flex:1;">${getClubBadgeSVG(a, 44)}<div style="font-weight:800;font-size:0.82rem;margin-top:4px;">${a.name}</div></div>
      </div>
      ${matchToday
        ? `<button class="btn btn-primary" style="width:100%;" data-action="play-next">⚽ Jogar Partida ao Vivo</button>`
        : `<button class="btn btn-secondary" style="width:100%;" data-action="advance-days">⏩ Avançar até o Jogo</button>`}
    `;
  }
}

function openPlayerModal(idx) {
  const s = App.save, sq = s.squads[s.myClubId], p = sq[idx];
  if (!p) return;
  const win = getTransferWindowStatus(s.season.date);
  const tr = p.trait ? `${TRAITS[p.trait].icon} <strong>${TRAITS[p.trait].name}</strong> — ${TRAITS[p.trait].desc}` : 'Sem traço especial';
  const quickSale = Math.round(p.value * 0.85);
  openModal(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
      <div>
        <span class="pos-b pos-${p.pos}">${p.pos}</span>
        <h3 style="margin-top:4px;font-size:1.15rem;">#${p.num} ${p.name}</h3>
        <div style="font-size:0.78rem;color:var(--muted);">${p.age} anos • Pé ${p.foot} • Potencial ${p.pot} • Contrato: ${p.contract} ano(s)</div>
      </div>
      <div style="text-align:right;"><span class="kicker">OVR</span><div class="tabular" style="font-size:1.6rem;font-weight:900;color:var(--gold);">${p.ovr}</div></div>
    </div>
    <div class="kpi-grid tabular" style="grid-template-columns:repeat(4,1fr);margin-bottom:12px;">
      ${[['ATQ', p.atq], ['MEI', p.mei], ['DEF', p.def], ['FIS', p.fis]].map(([k, v]) => `
        <div class="card" style="padding:8px;text-align:center;background:var(--bg-2);">
          <span class="kicker">${k}</span><div style="font-weight:900;">${v}</div>
          <div class="attr-track"><div class="attr-fill" style="width:${v}%;"></div></div>
        </div>
      `).join('')}
    </div>
    <div class="card" style="background:var(--bg-2);padding:10px;font-size:0.8rem;margin-bottom:12px;">
      <div>${tr}</div>
      <div style="margin-top:6px;color:var(--muted);">Gols: <strong style="color:#fff;">${p.goals}</strong> • Assistências: <strong style="color:#fff;">${p.assists}</strong> • Moral: <strong style="color:#fff;">${p.moral}%</strong> • Energia: <strong style="color:#fff;">${p.energy}%</strong></div>
      ${p.injury > 0 ? `<div style="margin-top:4px;color:#fcd34d;">🚑 Lesionado: ~${p.injury} dia(s) para retorno</div>` : ''}
      ${p.susp > 0 ? `<div style="margin-top:4px;color:#fca5a5;">🟥 Suspenso: ${p.susp} partida(s)</div>` : ''}
      <div style="margin-top:4px;color:var(--muted);">Valor: <strong style="color:var(--gold);">${fmtMoney(p.value)}</strong> • Salário: <strong style="color:#fff;">${fmtMoney(p.salary)}/rod</strong></div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
      <button class="btn btn-secondary btn-sm" data-action="renew-p" data-idx="${idx}" data-yrs="1">Renovar +1 ano</button>
      <button class="btn btn-secondary btn-sm" data-action="renew-p" data-idx="${idx}" data-yrs="2">+2 anos</button>
      <button class="btn btn-secondary btn-sm" data-action="renew-p" data-idx="${idx}" data-yrs="3">+3 anos</button>
      <button class="btn btn-gold btn-sm" data-action="toggle-sale" data-idx="${idx}">${p.forSale ? 'Retirar da Venda' : '🏷️ Listar à Venda'}</button>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <button class="btn btn-danger btn-sm" data-action="sell-p" data-idx="${idx}" ${sq.length <= 15 || !win.open ? 'disabled' : ''}>${win.open ? `💸 Vender (${fmtMoney(quickSale)})` : `🔒 ${win.shortLabel}`}</button>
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
    html += `<div class="table-wrap">${buildTableHTML(sortTable(lg.table), s.myClubId, App.compView === 'C' ? 8 : 4, 17)}</div>`;
    box.innerHTML = html;
  } else if (App.compView === 'COPA') {
    lbl.textContent = sea.copa.active ? sea.copa.names[sea.copa.round] : `Campeão: ${getClub(sea.copa.champion).name}`;
    box.innerHTML = `<div class="clubs-grid" style="margin-top:0;">${sea.copa.matches.map(m => `
      <div class="card" style="background:var(--bg-2);padding:10px;display:flex;align-items:center;justify-content:space-between;font-size:0.82rem;">
        <span><strong>${getClub(m.h).abbr}</strong></span>
        <span class="tabular" style="color:var(--gold);font-weight:900;">${m.hg !== null ? `${m.hg} × ${m.ag}` : 'vs'}${m.penH !== null ? ` (${m.penH}×${m.penA})` : ''}</span>
        <span><strong>${getClub(m.a).abbr}</strong></span>
      </div>`).join('')}</div>`;
  } else {
    lbl.textContent = `Destaques da Temporada ${sea.year}`;
    const all = [];
    Object.entries(s.squads).forEach(([cid, sq]) => sq.forEach(p => { if (p.goals > 0 || p.assists > 0) all.push({ p, c: getClub(cid) }); }));
    const topG = [...all].sort((a, b) => b.p.goals - a.p.goals).slice(0, 12);
    const topA = [...all].sort((a, b) => b.p.assists - a.p.assists).slice(0, 12);
    box.innerHTML = `
      <div class="hub-grid">
        <div><span class="kicker">⚽ Artilharia</span><table><thead><tr><th>Jogador</th><th>Clube</th><th>Gols</th></tr></thead><tbody>${topG.map(x => `<tr><td>${x.p.short}</td><td>${x.c.abbr}</td><td class="tabular"><strong>${x.p.goals}</strong></td></tr>`).join('') || '<tr><td colspan="3">Sem gols ainda</td></tr>'}</tbody></table></div>
        <div><span class="kicker">🎯 Garçons (Assistências)</span><table><thead><tr><th>Jogador</th><th>Clube</th><th>Ass.</th></tr></thead><tbody>${topA.map(x => `<tr><td>${x.p.short}</td><td>${x.c.abbr}</td><td class="tabular"><strong>${x.p.assists}</strong></td></tr>`).join('') || '<tr><td colspan="3">Sem assistências ainda</td></tr>'}</tbody></table></div>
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
  const win = getTransferWindowStatus(s.season.date);
  const banner = document.getElementById('marketWindowBanner');
  if (banner) {
    banner.className = `window-banner ${win.open ? 'open' : 'closed'}`;
    banner.innerHTML = win.open
      ? `<span><strong>🟢 ${win.label}</strong></span><span style="font-size:0.72rem;opacity:0.9;">Negociações entre clubes liberadas</span>`
      : `<span><strong>🔴 ${win.label}</strong></span><span style="font-size:0.72rem;opacity:0.9;">Apenas Agentes Livres, renovações e base liberados</span>`;
  }

  const pos = document.getElementById('mktPos').value, minO = Number(document.getElementById('mktOvr').value);
  const maxA = Number(document.getElementById('mktAge').value), maxP = Number(document.getElementById('mktPrice').value);
  const pool = [];
  s.freeAgents.forEach(p => pool.push({ p, cid: 'FA' }));
  Object.entries(s.squads).forEach(([cid, sq]) => { if (cid !== s.myClubId) sq.slice(0, 3).forEach(p => pool.push({ p, cid })); });
  const list = pool.filter(x => (pos === 'ALL' || x.p.pos === pos) && x.p.ovr >= minO && x.p.age <= maxA && x.p.value <= maxP)
    .sort((a, b) => b.p.ovr - a.p.ovr).slice(0, 22);

  document.getElementById('marketList').innerHTML = `
    <table class="tabular"><thead><tr><th>Pos</th><th>Jogador</th><th>Clube</th><th>Ida</th><th>OVR</th><th>Preço</th><th></th></tr></thead><tbody>
    ${list.map(x => {
      const locked = x.cid !== 'FA' && !win.open;
      return `
      <tr>
        <td><span class="pos-b pos-${x.p.pos}">${x.p.pos}</span></td>
        <td><strong>${x.p.short}</strong> ${x.p.trait ? TRAITS[x.p.trait].icon : ''}</td>
        <td>${x.cid === 'FA' ? '<span style="color:#6ee7b7;">Livre</span>' : getClub(x.cid).abbr}</td>
        <td>${x.p.age}</td><td><strong style="color:var(--gold);">${x.p.ovr}</strong></td>
        <td>${x.p.value === 0 ? 'Grátis' : fmtMoney(x.p.value)}</td>
        <td><button class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="open-nego" data-pid="${x.p.id}" data-cid="${x.cid}" ${locked ? 'disabled' : ''}>${locked ? '🔒 Fechada' : 'Negociar'}</button></td>
      </tr>`;
    }).join('') || '<tr><td colspan="7">Nenhum atleta encontrado.</td></tr>'}
    </tbody></table>`;
}

function openNegotiation(pid, cid) {
  const s = App.save;
  const win = getTransferWindowStatus(s.season.date);
  if (cid !== 'FA' && !win.open) {
    openModal(`
      <span class="kicker">🔒 Janela Fechada</span>
      <h3 style="margin:6px 0;">Transferências entre clubes bloqueadas</h3>
      <p style="font-size:0.84rem;color:var(--muted);margin-bottom:14px;">${win.label}. Enquanto isso, você pode contratar Agentes Livres, renovar contratos ou promover atletas da Base.</p>
      <button class="btn btn-primary" style="width:100%;" data-action="close-modal">Entendi</button>
    `);
    return;
  }
  const src = cid === 'FA' ? s.freeAgents : s.squads[cid];
  const p = src.find(x => x.id === pid);
  if (!p) return;
  App._nego = { pid, cid };
  const low = Math.round(p.value * 0.85), fair = p.value, high = Math.round(p.value * 1.18);
  openModal(`
    <span class="kicker">Negociação de Transferência</span>
    <h3 style="margin:6px 0;">${p.name} (${p.pos} • OVR ${p.ovr})</h3>
    <p style="font-size:0.82rem;color:var(--muted);margin-bottom:14px;">
      Clube atual: ${cid === 'FA' ? 'Agente Livre' : getClub(cid).name} • Seu caixa: <strong style="color:var(--gold);">${fmtMoney(s.cash)}</strong>
    </p>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${p.value === 0 ? `<button class="btn btn-primary" data-action="do-buy" data-amt="0" data-chance="1">Assinar Contrato Gratuito</button>` : `
        <button class="btn btn-secondary" data-action="do-buy" data-amt="${low}" data-chance="0.35" ${s.cash < low ? 'disabled' : ''}>Oferta Abaixo — ${fmtMoney(low)} (35% chance)</button>
        <button class="btn btn-primary" data-action="do-buy" data-amt="${fair}" data-chance="0.78" ${s.cash < fair ? 'disabled' : ''}>Oferta Justa — ${fmtMoney(fair)} (78% chance)</button>
        <button class="btn btn-gold" data-action="do-buy" data-amt="${high}" data-chance="1" ${s.cash < high ? 'disabled' : ''}>Irrecusável — ${fmtMoney(high)} (100%)</button>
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
  const s = App.save, payroll = s.squads[s.myClubId].reduce((a, p) => a + p.salary, 0);
  document.getElementById('financeKpis').innerHTML = `
    <div class="card"><span class="kicker">Caixa Atual</span><div style="font-size:1.3rem;font-weight:900;color:var(--gold);margin-top:4px;">${fmtMoney(s.cash)}</div></div>
    <div class="card"><span class="kicker">Folha / Rodada</span><div style="font-size:1.3rem;font-weight:900;color:#fca5a5;margin-top:4px;">${fmtMoney(payroll)}</div></div>
    <div class="card"><span class="kicker">Apoio da Torcida</span><div style="font-size:1.3rem;font-weight:900;color:var(--emerald);margin-top:4px;">${s.fansSupport}%</div></div>
  `;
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
    <div class="tabular" style="display:flex;justify-content:space-between;font-size:0.78rem;padding:6px 0;border-bottom:1px solid var(--border);">
      <span style="color:var(--muted);">${l.txt}</span>
      <strong style="color:${l.val >= 0 ? 'var(--emerald)' : '#fca5a5'};">${l.val >= 0 ? '+' : ''}${fmtMoney(l.val)}</strong>
    </div>`).join('');
}

function renderCareer() {
  const c = App.save.career;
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

  document.getElementById('careerRecords').innerHTML = `
    <div>🔥 <strong>Maior goleada:</strong> ${c.biggestWin.txt}</div>
    <div style="margin-top:4px;">📈 <strong>Maior série invicta:</strong> ${c.bestStreak} vitórias seguidas</div>
    <div style="margin-top:4px;">💰 <strong>Maior venda:</strong> ${c.biggestSale.txt}</div>
  `;
  document.getElementById('careerHistory').innerHTML = c.history.length ? `
    <table><thead><tr><th>Ano</th><th>Clube</th><th>Divisão</th><th>Pos.</th></tr></thead><tbody>
    ${c.history.map(h => `<tr><td>${h.year}</td><td>${h.club}</td><td>Série ${h.div}</td><td><strong>${h.pos}</strong></td></tr>`).join('')}
    </tbody></table>` : '<p style="font-size:0.78rem;color:var(--muted);margin-top:8px;">Complete uma temporada para registrar seu histórico.</p>';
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
        <span>Efeitos Sonoros (Web Audio)</span>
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

export {
  renderHome,
  renderClubSelect,
  renderHub,
  renderCalendar,
  renderCalendarDayDetail,
  renderTactics,
  openPlayerModal,
  renderComps,
  buildTableHTML,
  renderMarket,
  openNegotiation,
  renderYouth,
  renderFinance,
  renderCareer,
  openSettingsModal
};
