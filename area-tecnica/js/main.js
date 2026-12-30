import { CloudSync, AudioFX } from './cloud-audio.js';
import { closeModal, toggleSidebar, closeSidebar, showToast } from './visual.js';
import {
  getClub,
  DEFAULT_TACTICS,
  makePlayer,
  autoLineupSquad,
  fmtMoney
} from './clubs.js';
import {
  App,
  parseISO,
  formatShortDate,
  getTransferWindowStatus,
  migrateSave,
  createNewCareer,
  addLedger,
  getMyNextMatch,
  isTodayMatchDay,
  advanceDaysAnimated,
  openEndOfSeasonModal,
  startNextSeason,
  acceptNewJobAfterFiring,
  loanOutPlayer,
  loanInPlayer,
  buyLoanedPlayer,
  TACTIC_PRESETS,
  restTiredSquad,
  toggleWatchlist,
  hireScout,
  fireScout,
  updateScoutFilter,
  runScoutReport,
  signPreContract,
  checkAchievements,
  registerSeasonHooks
} from './season.js';
import { MatchEngine, registerMatchHooks } from './match-engine.js';
import {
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
  renderMarket,
  openMarketPlayerModal,
  openCompareModal,
  openNegotiation,
  renderYouth,
  renderFinance,
  renderCareer,
  openSettingsModal,
  openHowToPlayModal
} from './ui.js';

// Conexão de callbacks para manter os módulos sem importação circular
registerSeasonHooks({ onRenderHub: renderHub });
registerMatchHooks({
  onExit: () => {
    renderHub();
  }
});

// Aviso discreto temporário apenas quando o save cair para o aparelho (offline)
CloudSync.setOnOfflineFallback(() => {
  showToast('Sem conexão — progresso salvo localmente no aparelho.');
});

/* =====================================================================
   13. DELEGAÇÃO ÚNICA DE EVENTOS (SEM SOM DE CLIQUE NA INTERFACE)
   ===================================================================== */
document.addEventListener('click', e => {
  if (App.openRolePicker && !e.target.closest('.role-picker')) {
    App.openRolePicker = null;
    if (App.save && App.activeTab === 'tactics' && (App.tacticsSubTab || 'tatica') === 'tatica') {
      renderTacticsBoard();
    }
  }
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const act = el.dataset.action;

  switch (act) {
    case 'toggle-sidebar': toggleSidebar(); break;
    case 'close-sidebar': closeSidebar(); break;
    case 'go-new': App.selectedClubId = null; renderClubSelect(); break;
    case 'go-load':
      if (App.save) {
        migrateSave(App.save);
        App.activeTab = 'central';
        renderHub();
      }
      break;
    case 'go-home':
      if (App.save) CloudSync.save(App.save);
      closeSidebar();
      renderHome();
      break;
    case 'open-settings': closeSidebar(); openSettingsModal(); break;
    case 'open-guide': closeSidebar(); openHowToPlayModal(); break;
    case 'dismiss-guide':
      if (App.save) {
        App.save.guideDismissed = true;
        CloudSync.save(App.save);
        renderCentral();
      }
      break;
    case 'close-modal': closeModal(); break;
    case 'toggle-sound': AudioFX.toggle(); break;
    case 'toggle-sound-modal': AudioFX.toggle(); openSettingsModal(); break;
    case 'set-def-speed': CloudSync.setSpeed(Number(el.dataset.val)); openSettingsModal(); break;
    case 'filter-div': App.divFilter = el.dataset.div; renderClubSelect(); break;
    case 'pick-club': App.selectedClubId = el.dataset.cid; renderClubSelect(); break;
    case 'pick-new-origin':
      App._newMgrOrigin = el.dataset.val;
      document.querySelectorAll('#newMgrOriginGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === App._newMgrOrigin));
      break;
    case 'confirm-club':
      if (App.selectedClubId) {
        const nameEl = document.getElementById('newMgrName');
        const mgrName = nameEl && nameEl.value ? nameEl.value.trim() : 'Técnico';
        createNewCareer(App.selectedClubId, { name: mgrName, origin: App._newMgrOrigin || 'estrategista' });
        renderHub();
      }
      break;
    case 'switch-tab':
      App.activeTab = el.dataset.tab;
      closeSidebar();
      renderHub();
      break;

    // Calendário mensal & Foco de Treino
    case 'cal-prev': {
      if (!App.calViewMonth) break;
      App.calViewMonth--;
      if (App.calViewMonth < 1) { App.calViewMonth = 12; App.calViewYear--; }
      renderCalendar();
      break;
    }
    case 'cal-next': {
      if (!App.calViewMonth) break;
      App.calViewMonth++;
      if (App.calViewMonth > 12) { App.calViewMonth = 1; App.calViewYear++; }
      renderCalendar();
      break;
    }
    case 'cal-today': {
      if (!App.save) break;
      const pNow = parseISO(App.save.season.date);
      App.calViewYear = pNow.y;
      App.calViewMonth = pNow.m;
      App.calSelectedDate = App.save.season.date;
      renderCalendar();
      break;
    }
    case 'cal-pick-day': {
      const iso = el.dataset.iso;
      App.calSelectedDate = iso;
      document.querySelectorAll('#calGrid .cal-cell.selected, #calMonthList .cal-match-row.selected').forEach(node => node.classList.remove('selected'));
      document.querySelectorAll(`#calGrid .cal-cell[data-iso="${iso}"], #calMonthList .cal-match-row[data-iso="${iso}"]`).forEach(node => node.classList.add('selected'));
      renderCalendarDayDetail(iso);
      break;
    }
    case 'set-training': {
      const val = el.dataset.val;
      App.save.trainingFocus = val;
      if (val !== 'ofensivo' && val !== 'defensivo') {
        App.save.trainingBonus = { type: val, val: 0 };
      } else if (!App.save.trainingBonus || App.save.trainingBonus.type !== val) {
        App.save.trainingBonus = { type: val, val: 0 };
      }
      CloudSync.save(App.save);
      if (App.activeTab === 'calendar') renderCalendar();
      if (App.activeTab === 'tactics' && App.tacticsSubTab === 'treinos') renderTrainingSubTab();
      showToast('Foco de treino atualizado!');
      break;
    }
    case 'set-training-intensity': {
      if (!App.save) break;
      App.save.trainingIntensity = el.dataset.val;
      CloudSync.save(App.save);
      renderTrainingSubTab();
      showToast('Intensidade do treino atualizada!');
      break;
    }

    // Jogar Partida (avança direto até o próximo jogo se necessário)
    case 'play-or-advance-match': {
      if (!App.save || App._advancing || App.save.season.seasonEnded) break;
      const nxt = getMyNextMatch();
      if (!nxt || !nxt.match) break;
      if (isTodayMatchDay()) {
        MatchEngine.start(nxt);
        break;
      }
      const playBtn = document.getElementById('btnCentralPlay');
      const cenBtn = document.getElementById('btnCentralAdvance');
      const cenDate = document.getElementById('centralDateText');
      if (playBtn) { playBtn.disabled = true; playBtn.textContent = '⏳ Indo...'; }
      if (cenBtn) { cenBtn.disabled = true; cenBtn.textContent = '⏳ Avançando...'; }
      if (cenDate) cenDate.classList.add('pulse');

      advanceDaysAnimated(iso => {
        const txt = formatShortDate(iso);
        if (cenDate) cenDate.textContent = txt;
        highlightWeekStripDate(iso);
      }, {
        toMatch: true,
        onDone: summary => {
          if (cenDate) cenDate.classList.remove('pulse');
          if (summary && summary.stopReason === 'match') {
            const m = getMyNextMatch();
            if (m && m.match) MatchEngine.start(m);
          }
        }
      });
      break;
    }

    // Avanço inteligente de dias (sincroniza Central + faixa de 7 dias)
    case 'advance-days': {
      if (!App.save || App._advancing) break;
      if (isTodayMatchDay()) {
        const nxt = getMyNextMatch();
        if (nxt && nxt.match) MatchEngine.start(nxt);
        break;
      }
      const hdrBtn = document.getElementById('btnHdrAdvance');
      const cenBtn = document.getElementById('btnCentralAdvance');
      const playBtn = document.getElementById('btnCentralPlay');
      const hdrDate = document.getElementById('hdrDateText');
      const cenDate = document.getElementById('centralDateText');
      [hdrBtn, cenBtn].forEach(b => { if (b) { b.disabled = true; b.textContent = '⏳ Avançando...'; } });
      if (playBtn) playBtn.disabled = true;
      [hdrDate, cenDate].forEach(d => { if (d) d.classList.add('pulse'); });

      advanceDaysAnimated(iso => {
        const txt = formatShortDate(iso);
        if (hdrDate) hdrDate.textContent = txt;
        if (cenDate) cenDate.textContent = txt;
        highlightWeekStripDate(iso);
      });
      setTimeout(() => {
        [hdrDate, cenDate].forEach(d => { if (d) d.classList.remove('pulse'); });
      }, 900);
      break;
    }

    // Prancheta (3 sub-abas: Tática, Elenco, Treinos)
    case 'set-tactics-subtab':
      App.tacticsSubTab = el.dataset.val;
      renderTactics();
      break;
    case 'set-tactics-mobile-tab':
      App.tacticsMobileTab = el.dataset.val === 'bench' ? 'bench' : 'pitch';
      renderTacticsBoard();
      break;
    case 'apply-tactic-preset': {
      if (!App.save) break;
      const pr = TACTIC_PRESETS[el.dataset.val];
      if (!pr) break;
      App.save.posture = pr.posture;
      App.save.style = pr.style;
      App.save.tactics = { ...DEFAULT_TACTICS, ...pr.tactics };
      CloudSync.save(App.save);
      renderTacticsBoard();
      showToast(`Atalho aplicado: ${pr.lbl}`);
      break;
    }
    case 'set-tactic-inst': {
      if (!App.save) break;
      App.save.tactics = { ...DEFAULT_TACTICS, ...(App.save.tactics || {}) };
      App.save.tactics[el.dataset.key] = el.dataset.val;
      CloudSync.save(App.save);
      renderTacticsBoard();
      break;
    }
    case 'set-squad-sector':
      App.squadSector = el.dataset.val;
      renderSquadFull();
      break;
    case 'set-squad-filter':
      App.squadFilter = el.dataset.val;
      renderSquadFull();
      break;
    case 'sort-squad':
      App.squadSort = el.dataset.val;
      renderSquadFull();
      break;
    case 'set-player-role': {
      if (!App.save) break;
      const idx = Number(el.dataset.idx);
      const roleKey = el.dataset.role;
      const p = App.save.squads[App.save.myClubId][idx];
      if (!p || !['captainId', 'penaltyId', 'freeKickId'].includes(roleKey)) break;
      if (!App.save.roles) App.save.roles = {};
      App.save.roles[roleKey] = p.id;
      CloudSync.save(App.save);
      const rLbl = roleKey === 'captainId' ? 'Capitão' : roleKey === 'penaltyId' ? 'Batedor de Pênaltis' : 'Batedor de Faltas';
      showToast(`${p.short} definido como ${rLbl}!`);
      if (App.activeTab === 'tactics' && (App.tacticsSubTab || 'tatica') === 'tatica') renderTacticsBoard();
      openPlayerModal(idx);
      break;
    }
    case 'toggle-role-picker': {
      const rKey = el.dataset.role;
      App.openRolePicker = App.openRolePicker === rKey ? null : rKey;
      renderTacticsBoard();
      break;
    }
    case 'pick-role-opt': {
      if (!App.save) break;
      const roleKey = el.dataset.role;
      const pid = el.dataset.pid;
      const p = App.save.squads[App.save.myClubId].find(x => x.id === pid);
      if (!p || !['captainId', 'penaltyId', 'freeKickId'].includes(roleKey)) break;
      if (!App.save.roles) App.save.roles = {};
      App.save.roles[roleKey] = pid;
      App.openRolePicker = null;
      CloudSync.save(App.save);
      const rLbl = roleKey === 'captainId' ? 'Capitão' : roleKey === 'penaltyId' ? 'Batedor de Pênaltis' : 'Batedor de Faltas';
      showToast(`${p.name} definido como ${rLbl}!`);
      renderTacticsBoard();
      break;
    }

    case 'set-form': App.save.formation = el.dataset.val; CloudSync.save(App.save); renderTacticsBoard(); break;
    case 'set-posture': App.save.posture = el.dataset.val; CloudSync.save(App.save); renderTacticsBoard(); break;
    case 'set-style': App.save.style = el.dataset.val; CloudSync.save(App.save); renderTacticsBoard(); break;
    case 'auto-lineup':
      App.save.squads[App.save.myClubId] = autoLineupSquad(App.save.squads[App.save.myClubId], App.save.formation);
      App.selectedSquadIdx = null;
      CloudSync.save(App.save);
      renderTacticsBoard();
      showToast('Melhor 11 escalado para a formação!');
      break;
    case 'rest-tired': {
      if (!App.save) break;
      const res = restTiredSquad(App.save.squads[App.save.myClubId], App.save.formation, 65);
      App.save.squads[App.save.myClubId] = res.squad;
      App.selectedSquadIdx = null;
      CloudSync.save(App.save);
      renderTacticsBoard();
      showToast(res.count > 0 ? `${res.count} titular(es) cansado(s) poupado(s)!` : 'Nenhum titular abaixo de 65% com reserva apto.');
      break;
    }
    case 'click-player': {
      const idx = Number(el.dataset.idx);
      if (App.selectedSquadIdx === null) { App.selectedSquadIdx = idx; renderTacticsBoard(); }
      else if (App.selectedSquadIdx === idx) { App.selectedSquadIdx = null; renderTacticsBoard(); }
      else {
        const sq = App.save.squads[App.save.myClubId];
        [sq[App.selectedSquadIdx], sq[idx]] = [sq[idx], sq[App.selectedSquadIdx]];
        App.selectedSquadIdx = null; CloudSync.save(App.save); renderTacticsBoard();
      }
      break;
    }
    case 'open-player': e.stopPropagation(); openPlayerModal(Number(el.dataset.idx)); break;
    case 'renew-p': {
      const idx = Number(el.dataset.idx), yrs = Number(el.dataset.yrs), p = App.save.squads[App.save.myClubId][idx];
      const negLvl = (App.save.manager && App.save.manager.skills && App.save.manager.skills.negociacao) || 1;
      const hike = Math.max(0.015, 0.04 - (negLvl - 1) * 0.006);
      p.contract += yrs; p.salary = Math.round(p.salary * (1 + yrs * hike)); p.moral = Math.min(100, p.moral + 6);
      CloudSync.save(App.save); showToast(`Contrato renovado (+${yrs} ano)!`); openPlayerModal(idx);
      break;
    }
    case 'toggle-sale': {
      const idx = Number(el.dataset.idx), p = App.save.squads[App.save.myClubId][idx];
      p.forSale = !p.forSale; CloudSync.save(App.save); openPlayerModal(idx);
      if (App.activeTab === 'tactics' && App.tacticsSubTab === 'elenco') renderSquadFull();
      break;
    }
    case 'sell-p': {
      const win = getTransferWindowStatus(App.save.season.date);
      if (!win.open) { showToast(win.label); return; }
      const idx = Number(el.dataset.idx), sq = App.save.squads[App.save.myClubId], p = sq[idx];
      if (sq.length <= 15) return;
      const negLvl = (App.save.manager && App.save.manager.skills && App.save.manager.skills.negociacao) || 1;
      const val = Math.round(p.value * 0.85 * (1 + (negLvl - 1) * 0.04));
      sq.splice(idx, 1); addLedger(`Venda de ${p.short}`, val);
      if (val > App.save.career.biggestSale.val) App.save.career.biggestSale = { val, txt: `${p.short} (${fmtMoney(val)})` };
      CloudSync.save(App.save); closeModal(); renderHub(); showToast(`${p.short} vendido por ${fmtMoney(val)}!`);
      break;
    }
    case 'loan-out-p': {
      const res = loanOutPlayer(App.save, Number(el.dataset.idx));
      if (!res.ok) { showToast(res.msg); return; }
      CloudSync.save(App.save); closeModal(); renderHub();
      showToast(`${res.player.short} emprestado ao ${res.destClub.name} por 1 temporada!`);
      break;
    }
    case 'buy-loaned-p': {
      const idx = Number(el.dataset.idx);
      const res = buyLoanedPlayer(App.save, idx);
      if (!res.ok) { showToast(res.msg); return; }
      CloudSync.save(App.save); openPlayerModal(idx);
      if (App.activeTab === 'tactics' && App.tacticsSubTab === 'elenco') renderSquadFull();
      showToast(`${res.player.short} comprado em definitivo por ${fmtMoney(res.cost)}!`);
      break;
    }
    case 'set-comp-view': App.compView = el.dataset.val; renderComps(); break;
    case 'set-mkt-subtab': App.mktSubTab = el.dataset.sub; renderMarket(); break;
    case 'set-mkt-mode': App.mktMode = el.dataset.val; renderMarket(); break;
    case 'open-mkt-player': openMarketPlayerModal(el.dataset.pid, el.dataset.cid); break;
    case 'open-compare': openCompareModal(el.dataset.pid, el.dataset.cid); break;
    case 'sign-pre-contract': {
      const res = signPreContract(App.save, el.dataset.pid, el.dataset.cid);
      if (!res.ok) { showToast(res.msg); break; }
      checkAchievements(App.save);
      CloudSync.save(App.save);
      closeModal();
      renderMarket();
      showToast(`✍️ Pré-contrato assinado com ${res.player.name}! Chega na próxima temporada.`);
      break;
    }
    case 'toggle-watch': {
      const added = toggleWatchlist(App.save, el.dataset.pid);
      CloudSync.save(App.save);
      showToast(added ? '⭐ Adicionado à lista de observação' : 'Removido dos observados');
      if (el.dataset.refreshModal !== undefined) {
        openMarketPlayerModal(el.dataset.pid, el.dataset.refreshModal);
      }
      renderMarket();
      break;
    }
    case 'hire-scout': {
      const res = hireScout(App.save, el.dataset.tier);
      if (!res.ok) { showToast(res.msg); break; }
      checkAchievements(App.save);
      CloudSync.save(App.save);
      showToast(`🔭 ${res.scout.name} contratado! Relatório inicial pronto.`);
      renderHub();
      renderMarket();
      break;
    }
    case 'fire-scout': {
      if (fireScout(App.save, el.dataset.sid)) {
        CloudSync.save(App.save);
        showToast('Olheiro dispensado.');
        renderMarket();
      }
      break;
    }
    case 'refresh-scout': {
      const sc = (App.save.scouts || []).find(x => x.id === el.dataset.sid);
      if (sc) {
        runScoutReport(App.save, sc);
        CloudSync.save(App.save);
        showToast(`📋 Lista de ${sc.name} atualizada (${sc.reports.length} atletas).`);
        renderMarket();
      }
      break;
    }
    case 'clear-mkt-filters': {
      const sEl = document.getElementById('mktSearch'); if (sEl) sEl.value = '';
      const pEl = document.getElementById('mktPos'); if (pEl) pEl.value = 'ALL';
      const aEl = document.getElementById('mktAge'); if (aEl) aEl.value = 'ALL';
      const oEl = document.getElementById('mktOvr'); if (oEl) oEl.value = '0';
      const prEl = document.getElementById('mktPrice'); if (prEl) prEl.value = 'ALL';
      const soEl = document.getElementById('mktSort'); if (soEl) soEl.value = 'ovr';
      App.mktMode = 'all';
      App.mktSort = 'ovr';
      renderMarket();
      break;
    }
    case 'open-nego': openNegotiation(el.dataset.pid, el.dataset.cid); break;
    case 'do-buy': {
      const amt = Number(el.dataset.amt), baseCh = Number(el.dataset.chance), { pid, cid } = App._nego;
      const win = getTransferWindowStatus(App.save.season.date);
      if (cid !== 'FA' && !win.open) { closeModal(); showToast(win.label); return; }
      if (App.save.cash < amt) return;
      const yearsEl = document.getElementById('negoYears');
      const salEl = document.getElementById('negoSalaryMult');
      const years = yearsEl ? Math.max(1, Math.min(4, Number(yearsEl.value) || 3)) : 3;
      const salMult = salEl ? (Number(salEl.value) || 1) : 1;
      const salBonus = salMult > 1 ? 0.12 : salMult < 1 ? -0.10 : 0;
      const ch = baseCh >= 1 ? 1 : Math.max(0.1, Math.min(0.98, baseCh + salBonus));
      if (Math.random() <= ch) {
        const src = cid === 'FA' ? App.save.freeAgents : App.save.squads[cid];
        const idx = src.findIndex(x => x.id === pid);
        if (idx >= 0) {
          const [p] = src.splice(idx, 1);
          p.num = 21 + Math.floor(Math.random() * 70);
          p.contract = years;
          const baseSal = p.salary || Math.max(15000, Math.round((p.ovr - 50) * 6500));
          p.salary = Math.round(baseSal * salMult);
          App.save.squads[App.save.myClubId].push(p);
          if (amt > 0) addLedger(`Contratação de ${p.short}`, -amt);
          CloudSync.save(App.save); closeModal(); renderMarket(); showToast(`${p.name} contratado (${years}a • ${fmtMoney(p.salary)}/mês)!`);
        }
      } else {
        closeModal(); showToast('Proposta recusada pelo clube/empresário!');
      }
      break;
    }
    case 'do-loan-in': {
      const amt = Number(el.dataset.amt), { pid, cid } = App._nego;
      const res = loanInPlayer(App.save, pid, cid, amt);
      if (!res.ok) { closeModal(); showToast(res.msg); return; }
      CloudSync.save(App.save); closeModal(); renderMarket();
      showToast(`${res.player.short} contratado por empréstimo!`);
      break;
    }
    case 'scout-youth': {
      const s = App.save;
      if (s.scoutCooldown > 0 || s.cash < 120000) { showToast('Caixa insuficiente ou peneira em recarga.'); return; }
      addLedger('Peneira da Categoria de Base', -120000);
      s.scoutCooldown = 3;
      const scoutLvl = (s.manager && s.manager.skills && s.manager.skills.olheiro) || 1;
      const base = getClub(s.myClubId).baseOvr - 12 + (s.infra.youth * 2) + (scoutLvl - 1) * 2;
      for (let i = 0; i < 2; i++) {
        const y = makePlayer(`y_${Date.now()}_${i}`, ['ZAG', 'LAT', 'VOL', 'MEI', 'PON', 'ATA'][Math.floor(Math.random() * 6)], base, true);
        y.pot = Math.min(95, y.pot + (scoutLvl - 1) * 2);
        s.youth.push(y);
      }
      CloudSync.save(s); renderYouth(); showToast('Novos talentos revelados na base!');
      break;
    }
    case 'promote-youth': {
      const i = Number(el.dataset.idx), [p] = App.save.youth.splice(i, 1);
      p.num = 30 + Math.floor(Math.random() * 60);
      App.save.squads[App.save.myClubId].push(p);
      CloudSync.save(App.save); renderYouth(); showToast(`${p.short} promovido ao profissional!`);
      break;
    }
    case 'pick-sponsor': {
      const s = App.save;
      if (!s || !s.finance || !Array.isArray(s.finance.sponsorOffers)) break;
      const sp = s.finance.sponsorOffers.find(x => x.id === el.dataset.id);
      if (!sp) break;
      s.finance.sponsor = { ...sp };
      CloudSync.save(s);
      renderFinance();
      showToast(`Patrocínio assinado: ${sp.name}!`);
      break;
    }
    case 'save-mgr-name': {
      const s = App.save;
      if (!s || !s.manager) break;
      const inp = document.getElementById('mgrNameInput');
      const val = (inp && inp.value ? inp.value.trim() : '').slice(0, 32);
      if (!val) { showToast('Digite um nome válido para o técnico.'); break; }
      s.manager.name = val;
      CloudSync.save(s);
      renderCareer();
      showToast('Nome do técnico atualizado!');
      break;
    }
    case 'pick-mgr-avatar': {
      const s = App.save;
      if (!s || !s.manager) break;
      s.manager.avatar = el.dataset.val;
      CloudSync.save(s);
      renderCareer();
      break;
    }
    case 'upgrade-mgr-skill': {
      const s = App.save;
      if (!s || !s.manager) break;
      const k = el.dataset.key;
      const cur = (s.manager.skills && s.manager.skills[k]) || 1;
      if (s.manager.points <= 0 || cur >= 5) break;
      s.manager.points--;
      s.manager.skills[k] = cur + 1;
      const ptsBadge = document.getElementById('sbCareerPtsBadge');
      if (ptsBadge) {
        ptsBadge.textContent = String(s.manager.points);
        ptsBadge.classList.toggle('hidden', s.manager.points <= 0);
      }
      CloudSync.save(s);
      renderCareer();
      showToast(`Habilidade evoluída para Nível ${cur + 1}!`);
      break;
    }
    case 'upgrade-infra': {
      const k = el.dataset.key, s = App.save, cost = s.infra[k] * 1400000;
      if (s.infra[k] >= 5 || s.cash < cost) return;
      s.infra[k]++; addLedger(`Obra de estrutura (${k.toUpperCase()} Nv.${s.infra[k]})`, -cost);
      CloudSync.save(s); renderFinance(); showToast('Estrutura evoluída!');
      break;
    }
    case 'play-next': {
      const nxt = getMyNextMatch();
      if (nxt && nxt.match) MatchEngine.start(nxt);
      break;
    }
    case 'open-eos': openEndOfSeasonModal(); break;
    case 'next-season': startNextSeason(el.dataset.cid); break;
    case 'accept-fired-job': acceptNewJobAfterFiring(el.dataset.cid); break;
    case 'pick-dilemma':
      if (App._dilemma) { App._dilemma.opts[Number(el.dataset.idx)].fn(App.save); CloudSync.save(App.save); closeModal(); renderHub(); }
      break;
    case 'accept-ai-offer': {
      const o = App._aiOffer, sq = App.save.squads[App.save.myClubId];
      const idx = sq.findIndex(p => p.id === o.playerId);
      if (idx >= 0) {
        const [p] = sq.splice(idx, 1);
        App.save.squads[o.buyerId].push(p);
        addLedger(`Venda de ${p.short} para ${getClub(o.buyerId).name}`, o.offer);
        if (o.offer > App.save.career.biggestSale.val) App.save.career.biggestSale = { val: o.offer, txt: `${p.short} (${fmtMoney(o.offer)})` };
        checkAchievements(App.save);
        CloudSync.save(App.save); showToast(`Venda concluída: ${fmtMoney(o.offer)}!`);
      }
      closeModal(); renderHub();
      break;
    }
    case 'counter-ai-offer': {
      const o = App._aiOffer;
      if (!o) { closeModal(); break; }
      const negLvl = (App.save.manager && App.save.manager.skills && App.save.manager.skills.negociacao) || 1;
      const chance = Math.min(0.85, 0.52 + (negLvl - 1) * 0.06);
      if (Math.random() <= chance) {
        const sq = App.save.squads[App.save.myClubId];
        const idx = sq.findIndex(p => p.id === o.playerId);
        if (idx >= 0) {
          const [p] = sq.splice(idx, 1);
          const finalAmt = o.counterOffer || Math.round(o.offer * 1.2);
          App.save.squads[o.buyerId].push(p);
          addLedger(`Venda de ${p.short} para ${getClub(o.buyerId).name} (+20%)`, finalAmt);
          if (finalAmt > App.save.career.biggestSale.val) App.save.career.biggestSale = { val: finalAmt, txt: `${p.short} (${fmtMoney(finalAmt)})` };
          checkAchievements(App.save);
          CloudSync.save(App.save); showToast(`💬 Contraproposta aceita! Vendido por ${fmtMoney(finalAmt)}!`);
        }
      } else {
        showToast(`${getClub(o.buyerId).name} recusou a contraproposta e desistiu do negócio.`);
      }
      closeModal(); renderHub();
      break;
    }
    case 'post-press': {
      const s = App.save;
      const val = el.dataset.val;
      const mySq = (s.squads && s.squads[s.myClubId]) || [];
      let headline = '';
      if (val === 'praise') {
        mySq.forEach(p => { p.moral = Math.min(100, (p.moral || 75) + 3); });
        headline = '👏 "Orgulho deste grupo!" — Moral do elenco +3';
      } else if (val === 'focus') {
        if (s.board) s.board.confidence = Math.min(100, (s.board.confidence || 68) + 3);
        headline = '🔥 "Temos que manter o foco total." — Confiança da Diretoria +3%';
      } else {
        s.fansSupport = Math.min(100, (s.fansSupport || 70) + 4);
        headline = '🏟️ "A torcida foi o 12º jogador!" — Apoio da Torcida +4%';
      }
      const box = document.getElementById('postPressBox');
      if (box) box.innerHTML = `<div class="kicker" style="margin-bottom:4px;">🎙️ Coletiva Pós-Jogo</div><div style="font-size:0.78rem;color:var(--emerald);font-weight:700;">${headline}</div>`;
      CloudSync.save(s);
      break;
    }
    // Controles da partida
    case 'm-speed': MatchEngine.setSpeed(Number(el.dataset.val)); break;
    case 'm-sim-end': MatchEngine.simulateToEnd(); break;
    case 'm-posture': MatchEngine.setPosture(el.dataset.val); break;
    case 'm-style': MatchEngine.setStyle(el.dataset.val); break;
    case 'm-timeline-tip': MatchEngine.showTimelineTip(el.dataset.tip); break;
    case 'resume-2h': MatchEngine.resume2H(); break;
    case 'ht-talk': MatchEngine.halftimeTalk(el.dataset.val); break;
    case 'open-subs': MatchEngine.openSubs(); break;
    case 'sub-tab': MatchEngine.setSubTab(el.dataset.val); break;
    case 'pick-sub-out': MatchEngine.pickSubOut(Number(el.dataset.idx)); break;
    case 'pick-sub-in': MatchEngine.pickSubIn(Number(el.dataset.idx)); break;
    case 'sub-remove-pending': e.stopPropagation(); MatchEngine.removePendingSub(Number(el.dataset.idx)); break;
    case 'sub-improv-gk': e.stopPropagation(); MatchEngine.improviseGk(Number(el.dataset.idx)); break;
    case 'sub-confirm-batch': MatchEngine.confirmSubsBatch(); break;
    case 'sub-continue-ten': MatchEngine.continueWithTen(); break;
    case 'confirm-sub': MatchEngine.confirmSub(); break;
    case 'close-subs': MatchEngine.closeSubs(); break;
    case 'pen-done': MatchEngine.penDone(Number(el.dataset.ph), Number(el.dataset.pa)); break;
    case 'ft-done': MatchEngine.exit(); break;
    // Save Export/Import/Reset
    case 'export-save': {
      const blob = new Blob([JSON.stringify(App.save, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `area-tecnica-save.json`; a.click();
      showToast('Save exportado!');
      break;
    }
    case 'import-save': document.getElementById('importSaveInput').click(); break;
    case 'reset-career':
      CloudSync.clearLocal(); App.save = null; closeModal(); renderHome(); showToast('Carreira reiniciada.');
      break;
  }
});

// Filtros e Importação
['mktPos', 'mktOvr', 'mktAge', 'mktPrice'].forEach(id => document.getElementById(id).addEventListener('change', renderMarket));
const roleMap = [
  ['roleCaptainSelect', 'captainId', 'Capitão definido!'],
  ['rolePenaltySelect', 'penaltyId', 'Batedor de pênaltis definido!'],
  ['roleFreeKickSelect', 'freeKickId', 'Batedor de faltas definido!']
];
roleMap.forEach(([elId, key, msg]) => {
  const sel = document.getElementById(elId);
  if (sel) sel.addEventListener('change', e => {
    if (!App.save) return;
    if (!App.save.roles) App.save.roles = {};
    App.save.roles[key] = e.target.value;
    CloudSync.save(App.save);
    renderTacticsBoard();
    showToast(msg);
  });
});
const mktSearchEl = document.getElementById('mktSearch');
if (mktSearchEl) mktSearchEl.addEventListener('input', renderMarket);
const mktSortEl = document.getElementById('mktSort');
if (mktSortEl) mktSortEl.addEventListener('change', e => { App.mktSort = e.target.value; renderMarket(); });
document.addEventListener('change', e => {
  const el = e.target;
  if (!el) return;
  if (el.id === 'compareSelectB' && App._compareA) {
    const [pidB, cidB] = String(el.value || '').split('|');
    if (pidB) openCompareModal(App._compareA.pid, App._compareA.cid, pidB, cidB);
    return;
  }
  if (!el.dataset || !el.dataset.scoutFilter || !el.dataset.sid) return;
  const key = el.dataset.scoutFilter;
  const val = (key === 'maxAge' || key === 'minOvr') ? Number(el.value) : el.value;
  updateScoutFilter(App.save, el.dataset.sid, { [key]: val });
  CloudSync.save(App.save);
});

// Atalhos rápidos de teclado na partida (Espaço = pausar/retomar, 1/2/3 = 1x/2x/4x)
document.addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const matchScr = document.getElementById('screenMatch');
  if (!matchScr || matchScr.classList.contains('hidden')) return;
  const modalOv = document.getElementById('modalOverlay');
  if (modalOv && !modalOv.classList.contains('hidden')) return;
  if (!MatchEngine.isActive || !MatchEngine.isActive()) return;
  if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    MatchEngine.togglePause();
  } else if (e.key === '1') {
    MatchEngine.setSpeed(1);
  } else if (e.key === '2') {
    MatchEngine.setSpeed(2);
  } else if (e.key === '3') {
    MatchEngine.setSpeed(4);
  }
});
const squadSortEl = document.getElementById('squadSortSelect');
if (squadSortEl) squadSortEl.addEventListener('change', e => { App.squadSort = e.target.value; renderSquadFull(); });
document.getElementById('clubSearch').addEventListener('input', renderClubSelect);
document.getElementById('importSaveInput').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data && data.myClubId && data.season) {
        App.save = migrateSave(data);
        const pNow = parseISO(App.save.season.date);
        App.calViewYear = pNow.y;
        App.calViewMonth = pNow.m;
        App.activeTab = 'central';
        CloudSync.save(App.save); closeModal(); renderHub(); showToast('Save importado com sucesso!');
      } else showToast('Arquivo de save inválido.');
    } catch (err) { showToast('Erro ao ler arquivo JSON.'); }
  };
  reader.readAsText(f);
  e.target.value = '';
});
window.addEventListener('resize', () => MatchEngine.resize());

// Inicialização segura para script type="module"
async function boot() {
  renderHome();
  const loaded = await CloudSync.load();
  if (loaded && loaded.myClubId && loaded.season) {
    App.save = migrateSave(loaded);
    const pNow = parseISO(App.save.season.date);
    App.calViewYear = pNow.y;
    App.calViewMonth = pNow.m;
    App.calSelectedDate = App.save.season.date;
    App.activeTab = 'central';
  }
  renderHome();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
