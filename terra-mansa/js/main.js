/* ============================================================================
   TERRA MANSA v2 — Loop Principal, Controles, Políticas, Encomendas,
   Upgrades Nível 2, Minimapa, Modo Foto e HUD
   ============================================================================ */

import {
  GRID_SIZE,
  MAP_PRESETS,
  CATEGORIES,
  BUILDINGS,
  RESOURCE_META,
  FOOD_KEYS,
  POLICIES,
  MILESTONES
} from './data.js';
import { TerraMansaSimulation, SAVE_STORAGE_KEY, evaluateNeighborSynergies } from './simulation.js';
import { IsometricRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';
import { SPRITE_MANIFEST } from './sprites.js';

const UI_THUMB_OVERRIDES = {
  estrada_terra: './assets/sprites/estrada-terra-ne-sw.webp',
  estrada_pedra: './assets/sprites/estrada-pedra-reta.webp',
  ponte: SPRITE_MANIFEST['ponte-madeira']?.src || './assets/sprites/ponte-madeira.webp',
  reflorestamento: SPRITE_MANIFEST['araucaria']?.src || './assets/sprites/araucaria.webp'
};

function getBuildingThumbSrc(buildingId) {
  if (!buildingId) return null;
  return SPRITE_MANIFEST[buildingId]?.src || UI_THUMB_OVERRIDES[buildingId] || null;
}

function renderThumbHtml(buildingId, emoji = '🏡') {
  const src = getBuildingThumbSrc(buildingId);
  if (!src) {
    return `<span class="thumb-fallback">${emoji}</span>`;
  }
  return `<img class="sprite-thumb" src="${src}" alt="" loading="lazy" decoding="async" /><span class="thumb-fallback hidden">${emoji}</span>`;
}

function bindThumbFallbacks(container) {
  if (!container) return;
  container.querySelectorAll('img.sprite-thumb').forEach((img) => {
    const showFallback = () => {
      img.classList.add('hidden');
      const fb = img.nextElementSibling;
      if (fb) fb.classList.remove('hidden');
    };
    img.addEventListener('error', showFallback, { once: true });
    if (img.complete && img.naturalWidth === 0) showFallback();
  });
}

const canvas = document.getElementById('gameCanvas');
const minimapCanvas = document.getElementById('minimapCanvas');
const sim = new TerraMansaSimulation();
const renderer = new IsometricRenderer(canvas, sim);
const sound = new SoundEngine();

let selectedPreset = MAP_PRESETS[0];
let activeCategory = 'caminhos';
let started = false;
let photoMode = false;
let dockCollapsed = false;
let minimapCollapsed = window.innerWidth <= 768;
let lastFrameTime = performance.now();
let hudAccum = 0;
let autoSaveAccum = 0;
let lastMilestoneCount = sim.achievedMilestones.length;

const keys = new Set();
let isPanning = false;
let isPainting = false;
let panStart = { x: 0, y: 0, camX: 0, camY: 0 };
let lastPaintedKey = '';

// Estado de toque (arraste com 1 dedo + pinça com 2 dedos)
const TOUCH_DRAG_THRESHOLD = 10;
const activeTouches = new Map();
let touchPrimaryId = null;
let touchStart = { x: 0, y: 0, camX: 0, camY: 0 };
let touchDragged = false;
let touchWasPinch = false;
let pinchStart = { dist: 0, zoom: 1, midX: 0, midY: 0, camX: 0, camY: 0 };

// ==================== TELA INICIAL ====================
function renderPresets() {
  const grid = document.getElementById('presetGrid');
  grid.innerHTML = MAP_PRESETS.map((p) => `
    <button type="button" class="preset-card ${p.id === selectedPreset.id ? 'selected' : ''}" data-preset="${p.id}">
      <strong>${p.name}</strong>
      <span>${p.difficulty}</span>
      <p>${p.subtitle}</p>
    </button>
  `).join('');

  grid.querySelectorAll('.preset-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      selectedPreset = MAP_PRESETS.find((x) => x.id === btn.dataset.preset) || MAP_PRESETS[0];
      const nameVal = (document.getElementById('villageNameInput').value || 'Terra Mansa').trim();
      sim.reset(selectedPreset.id, selectedPreset.seed, nameVal);
      renderer.centerOnTile(sim.startX, sim.startY);
      renderPresets();
    });
  });
}

async function checkExistingSave() {
  let hasSave = false;
  try {
    if (localStorage.getItem(SAVE_STORAGE_KEY)) hasSave = true;
  } catch { /* noop */ }

  if (!hasSave) {
    try {
      const res = await fetch('/api/saves?game=terra-mansa', { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) hasSave = true;
      }
    } catch { /* noop */ }
  }

  const btnContinue = document.getElementById('btnContinue');
  if (hasSave) btnContinue.classList.remove('hidden');
}

document.getElementById('btnContinue').addEventListener('click', async () => {
  sound.playClick();
  const ok = await sim.loadCloudOrLocal();
  if (!ok) {
    const nameVal = (document.getElementById('villageNameInput').value || 'Terra Mansa').trim();
    sim.reset(selectedPreset.id, selectedPreset.seed, nameVal);
  }
  startGame();
});

document.getElementById('btnNewGame').addEventListener('click', () => {
  sound.playClick();
  const nameVal = (document.getElementById('villageNameInput').value || 'Terra Mansa').trim();
  sim.reset(selectedPreset.id, selectedPreset.seed, nameVal);
  startGame();
});

function syncMinimapVisibility() {
  const card = document.getElementById('minimapCard');
  const btn = document.getElementById('btnMinimapToggle');
  if (card) card.classList.toggle('minimap-collapsed', minimapCollapsed);
  if (btn) btn.classList.toggle('active', !minimapCollapsed);
  if (!minimapCollapsed && started) {
    renderer.renderMinimap(minimapCanvas);
  }
}

function syncDockCollapse() {
  const dock = document.getElementById('buildDock');
  const btn = document.getElementById('btnToggleDock');
  const icon = document.getElementById('dockToggleIcon');
  const label = document.getElementById('dockToggleLabel');
  const pill = document.getElementById('activeToolPill');
  if (dock) dock.classList.toggle('collapsed', dockCollapsed);
  if (btn) btn.setAttribute('aria-expanded', String(!dockCollapsed));
  if (icon) icon.textContent = dockCollapsed ? '▴' : '▾';
  if (label) label.textContent = dockCollapsed ? 'Construir' : 'Recolher';
  if (pill) pill.classList.toggle('dock-is-collapsed', dockCollapsed);
}

function updateActiveToolPill() {
  const pill = document.getElementById('activeToolPill');
  const thumbEl = document.getElementById('activeToolThumb');
  const textEl = document.getElementById('activeToolText');
  if (!pill || !thumbEl || !textEl) return;

  const tool = renderer.activeTool;
  if (!tool) {
    pill.classList.add('hidden');
    pill.classList.remove('demolish');
    return;
  }

  pill.classList.remove('hidden');
  pill.classList.toggle('dock-is-collapsed', dockCollapsed);
  if (tool === 'demolir') {
    pill.classList.add('demolish');
    thumbEl.innerHTML = '<span class="thumb-fallback" style="font-size:16px">🪓</span>';
    textEl.textContent = 'Modo Demolir · Toque para remover';
    return;
  }

  pill.classList.remove('demolish');
  const def = BUILDINGS[tool];
  if (def) {
    const cost = sim.getBuildingCost(def.id);
    thumbEl.innerHTML = renderThumbHtml(def.id, def.icon);
    bindThumbFallbacks(thumbEl);
    textEl.textContent = `${def.name} (${cost} 🪙)`;
  } else {
    thumbEl.innerHTML = '';
    textEl.textContent = 'Construindo...';
  }
}

function startGame() {
  started = true;
  lastMilestoneCount = sim.achievedMilestones.length;
  document.getElementById('titleScreen').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  syncMinimapVisibility();
  syncDockCollapse();
  renderDock();
  updateHud();
  renderer.resize();
  renderer.centerOnTile(sim.startX, sim.startY);
  renderer.render(0);
  if (!minimapCollapsed) renderer.renderMinimap(minimapCanvas);
}

function togglePhotoMode(force) {
  if (!started) return;
  photoMode = typeof force === 'boolean' ? force : !photoMode;
  document.getElementById('hud').classList.toggle('hidden', photoMode);
  document.getElementById('btnExitPhoto').classList.toggle('hidden', !photoMode);
}

document.getElementById('btnPhoto').addEventListener('click', () => {
  sound.playClick();
  closeTopPopovers();
  togglePhotoMode(true);
});
document.getElementById('btnExitPhoto').addEventListener('click', () => { sound.playClick(); togglePhotoMode(false); });

// ==================== DOCK DE CONSTRUÇÃO ====================
function setTool(toolId) {
  renderer.activeTool = toolId;
  if (toolId) {
    renderer.selectedTile = null;
    document.getElementById('inspector').classList.add('hidden');
  }
  renderDock();
  updateActiveToolPill();
}

function renderDock() {
  const tabsEl = document.getElementById('dockTabs');
  const itemsEl = document.getElementById('dockItems');

  const inspectActive = renderer.activeTool === null;
  const demolishActive = renderer.activeTool === 'demolir';

  tabsEl.innerHTML = `
    <button type="button" class="dock-tab ${inspectActive ? 'active' : ''}" data-tool-direct="inspect" title="Inspecionar (Esc)">🔍 Inspecionar</button>
    ${CATEGORIES.map((c) => `
      <button type="button" class="dock-tab ${!inspectActive && !demolishActive && activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">
        ${c.icon} ${c.label}
      </button>
    `).join('')}
    <button type="button" class="dock-tab tool-demolish ${demolishActive ? 'active' : ''}" data-tool-direct="demolir" title="Demolir (X)">🪓 Demolir</button>
  `;

  tabsEl.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      activeCategory = btn.dataset.cat;
      if (renderer.activeTool === null || renderer.activeTool === 'demolir') {
        const first = Object.values(BUILDINGS).find((b) => b.category === activeCategory);
        renderer.activeTool = first ? first.id : null;
      }
      renderDock();
      updateActiveToolPill();
    });
  });

  tabsEl.querySelector('[data-tool-direct="inspect"]').addEventListener('click', () => {
    sound.playClick();
    setTool(null);
  });

  tabsEl.querySelector('[data-tool-direct="demolir"]').addEventListener('click', () => {
    sound.playClick();
    setTool('demolir');
  });

  const list = Object.values(BUILDINGS).filter((b) => b.category === activeCategory);
  itemsEl.innerHTML = list.map((b) => {
    const active = renderer.activeTool === b.id;
    const cost = sim.getBuildingCost(b.id);
    const cantAfford = sim.money < cost;
    let meta = '';
    if (b.housing) meta = `👥 +${b.housing} moradores`;
    else if (b.waterSupply) meta = `💧 +${b.waterSupply} água`;
    else if (b.energySupply) meta = `⚡ +${b.energySupply} limpa`;
    else if (b.produces) {
      const firstKey = Object.keys(b.produces)[0];
      meta = `${RESOURCE_META[firstKey]?.icon || ''} ${RESOURCE_META[firstKey]?.name || ''}`;
    } else if (b.community) meta = `💚 +${b.community} convívio`;
    else if (b.health) meta = `❤️ +${b.health} saúde`;
    else if (b.education) meta = `📚 +${b.education} ensino`;
    else if (b.storageBonus) meta = `📦 +${b.storageBonus} estoque`;
    else meta = b.isRoad ? '🛤️ Acesso viário' : '🌲 Natureza';

    return `
      <button type="button" class="build-card ${active ? 'active' : ''} ${cantAfford ? 'cant-afford' : ''}" data-build="${b.id}" title="${b.desc}">
        <div class="build-card-top">
          <span class="build-card-thumb">${renderThumbHtml(b.id, b.icon)}</span>
          <span class="build-card-cost">${cost} 🪙</span>
        </div>
        <div class="build-card-name">${b.name}</div>
        <div class="build-card-meta">${meta}</div>
      </button>
    `;
  }).join('');

  bindThumbFallbacks(itemsEl);

  itemsEl.querySelectorAll('[data-build]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      const id = btn.dataset.build;
      setTool(renderer.activeTool === id ? null : id);
    });
  });

  updateActiveToolPill();
}

// ==================== INSPEÇÃO DE TILE & UPGRADE NÍVEL 2 ====================
function renderConnectionsBlock(syn) {
  const capHtml = syn.capped ? '<span class="conn-cap-badge">Teto +50% atingido</span>' : '';
  const itemsHtml = syn.links.length > 0
    ? `<div class="conn-list">${syn.links.map((l) => {
        const cls = l.kind === 'positive' ? 'pos' : 'neg';
        const prefix = l.direction === 'outgoing' ? '↗ ' : '';
        return `<div class="conn-item ${cls}"><strong>${prefix}${l.label}</strong><small>${l.targetName || ''}</small></div>`;
      }).join('')}</div>`
    : '<div class="conn-empty">Sem sinergias ou atritos no raio próximo.</div>';

  return `
    <div class="insp-conn-head">
      <span class="insp-conn-title">🌿 Conexões no Vale</span>
      ${capHtml}
    </div>
    ${itemsHtml}
  `;
}

function showInspector(tile) {
  renderer.selectedTile = tile;
  const el = document.getElementById('inspector');
  const thumbEl = document.getElementById('inspThumb');
  const titleEl = document.getElementById('inspTitle');
  const bodyEl = document.getElementById('inspBody');
  const connEl = document.getElementById('inspConnections');
  const actionsEl = document.getElementById('inspActions');
  el.classList.remove('hidden');

  const terrainNames = {
    agua: 'Rio da Serra',
    fertil: 'Várzea Fértil (+35% colheita)',
    prado: 'Prado Verde',
    encosta: 'Encosta Serrana (+40% café/vinhedo/eólica)',
    rocha: 'Topo Rochoso'
  };

  if (tile.building) {
    const def = BUILDINGS[tile.building.type];
    const lv = tile.building.level || 1;
    const syn = tile.building.synergy || evaluateNeighborSynergies(sim, tile.building.type, tile.x, tile.y, tile.building.id);

    if (thumbEl) {
      thumbEl.innerHTML = renderThumbHtml(def.id, def.icon);
      bindThumbFallbacks(thumbEl);
      thumbEl.classList.remove('hidden');
    }
    titleEl.textContent = `${def.name} ${lv >= 2 ? '⭐' : ''}`;
    const tags = [`<span class="tag">Nível ${lv}</span>`];
    if (def.needsRoad) tags.push(`<span class="tag ${tile.hasRoad ? 'ok' : 'bad'}">${tile.hasRoad ? '✓ Estrada' : '✕ Sem estrada'}</span>`);
    if (def.waterUse || def.housing) tags.push(`<span class="tag ${tile.hasWater ? 'ok' : 'bad'}">${tile.hasWater ? '💧 Água OK' : '💧 Sem água'}</span>`);
    if (def.energyUse || def.housing) tags.push(`<span class="tag ${tile.hasEnergy ? 'ok' : 'bad'}">${tile.hasEnergy ? '⚡ Energia OK' : '⚡ Sem energia'}</span>`);

    let extra = '';
    if (def.housing) {
      extra += `
        <div style="margin-top:8px;font-size:12.5px;">
          <strong>Família ${tile.building.familyName || 'Oliveira'}</strong> · Bem-estar local: <strong style="color:var(--leaf)">${tile.qolLocal}/100</strong>
        </div>
        <div class="thought-box">“${sim.getTileThought(tile)}”</div>
      `;
    } else if (def.produces) {
      const mult = (lv >= 2 ? 1.35 : 1) * (1 + (syn.positiveBonus || 0));
      const prodStr = Object.entries(def.produces)
        .map(([k, v]) => `${RESOURCE_META[k]?.icon || ''} ${RESOURCE_META[k]?.name || k} (${(v * mult).toFixed(1)}/d)`)
        .join(' · ');
      extra += `<div style="margin-top:8px;font-size:12px;color:var(--cream-soft);">Produz: <strong style="color:var(--cream)">${prodStr}</strong></div>`;
    }

    bodyEl.innerHTML = `
      <p style="font-size:12.5px;color:var(--cream-soft);line-height:1.45;">${def.desc}</p>
      <div class="insp-tags">${tags.join('')}</div>
      <div style="font-size:12px;color:var(--cream-soft);margin-top:6px;">
        Terreno: ${terrainNames[tile.terrain]} · Beleza: ${tile.beauty}/100
      </div>
      ${extra}
    `;

    connEl.innerHTML = renderConnectionsBlock(syn);
    connEl.classList.remove('hidden');

    const upCost = sim.getUpgradeCost(tile);
    const upBtn = upCost > 0
      ? `<button id="inspUpgradeBtn" type="button" class="btn-primary" style="width:100%;padding:8px;font-size:12px;">⭐ Aprimorar Nível 2 (${upCost} 🪙)</button>`
      : '';

    actionsEl.innerHTML = `
      ${upBtn}
      <button id="inspDemolishBtn" type="button" class="btn-secondary" style="width:100%;padding:7px;font-size:12px;border-color:rgba(248,113,113,0.45);color:#fecaca;">
        🪓 Remover (+${Math.round(def.cost * 0.45)} 🪙)
      </button>
    `;
    actionsEl.classList.remove('hidden');

    const upEl = document.getElementById('inspUpgradeBtn');
    if (upEl) {
      upEl.addEventListener('click', () => {
        const res = sim.upgradeBuilding(tile.x, tile.y);
        if (res.ok) {
          sound.playMilestone();
          showInspector(tile);
          updateHud();
          renderDock();
        } else {
          sound.playError();
          showToast(`⚠️ ${res.reason}`, 'warn');
        }
      });
    }

    document.getElementById('inspDemolishBtn').addEventListener('click', () => {
      const res = sim.demolish(tile.x, tile.y);
      if (res.ok) {
        sound.playDemolish();
        showToast(`🪓 ${res.label} removido (+${res.refund} 🪙).`, 'info');
        el.classList.add('hidden');
        renderer.selectedTile = null;
        updateHud();
        renderer.renderMinimap(minimapCanvas);
      }
    });
  } else {
    if (thumbEl) {
      if (tile.tree > 0) {
        thumbEl.innerHTML = renderThumbHtml('reflorestamento', '🌲');
        bindThumbFallbacks(thumbEl);
        thumbEl.classList.remove('hidden');
      } else {
        thumbEl.innerHTML = '';
        thumbEl.classList.add('hidden');
      }
    }
    titleEl.textContent = tile.tree > 0 ? 'Mata Nativa' : `🌿 ${terrainNames[tile.terrain]}`;
    bodyEl.innerHTML = `
      <div class="insp-tags">
        <span class="tag">Altitude: ${tile.elev}</span>
        <span class="tag">Fertilidade: ${tile.fertility}%</span>
        <span class="tag">Beleza: ${tile.beauty}/100</span>
      </div>
      <p style="font-size:12.5px;color:var(--cream-soft);line-height:1.45;margin-top:6px;">
        ${tile.tree > 0
          ? 'Árvores nativas preservam a água da serra, abrigam lavouras e formam barreiras verdes.'
          : tile.terrain === 'fertil'
            ? 'Solo escuro de várzea! Excelente para hortas e campos de milho/trigo.'
            : tile.terrain === 'encosta'
              ? 'Encosta ventilada! Dá bônus de +40% para Cafezal, Vinhedo, Pomar, Aprisco, Capril e Catavento.'
              : 'Terreno disponível para moradias, pastos ou espaços comunitários.'}
      </p>
    `;
    if (tile.tree > 0) {
      const forestSyn = evaluateNeighborSynergies(sim, 'reflorestamento', tile.x, tile.y);
      if (forestSyn.links.length > 0) {
        connEl.innerHTML = renderConnectionsBlock(forestSyn);
        connEl.classList.remove('hidden');
      } else {
        connEl.classList.add('hidden');
      }
    } else {
      connEl.classList.add('hidden');
    }
    actionsEl.innerHTML = '';
    actionsEl.classList.add('hidden');
  }
}

document.getElementById('inspClose').addEventListener('click', () => {
  document.getElementById('inspector').classList.add('hidden');
  renderer.selectedTile = null;
});

// ==================== ATUALIZAÇÃO DA HUD ====================
function updateHud() {
  const m = MILESTONES.find((x) => x.level === sim.milestoneLevel) || MILESTONES[0];
  document.getElementById('hudVillageName').textContent = sim.villageName;
  document.getElementById('hudMilestone').textContent = m.title;

  const qolEl = document.getElementById('hudQol');
  qolEl.textContent = sim.qol;
  qolEl.style.color = sim.qol >= 75 ? '#52d681' : sim.qol >= 55 ? '#f6cf65' : '#f87171';

  document.getElementById('hudPop').textContent = `${sim.population}/${sim.housingCap}`;
  document.getElementById('hudMoney').textContent = Math.round(sim.money);
  const net = sim.lastDailyIncome - sim.lastDailyUpkeep;
  const incEl = document.getElementById('hudIncome');
  incEl.textContent = `${net >= 0 ? '+' : ''}${net}/d`;
  incEl.style.color = net >= 0 ? '#86efac' : '#fca5a5';

  const totalFood = Math.round(FOOD_KEYS.reduce((acc, k) => acc + (sim.inventory[k] || 0), 0));
  document.getElementById('hudFood').textContent = totalFood;
  document.getElementById('hudFoodTypes').textContent = `(${sim.availableFoodTypes} tipos)`;
  document.getElementById('chipFood').classList.toggle('warn', totalFood < sim.population * 1.2);

  document.getElementById('hudWater').textContent = `${sim.waterProduced}/${sim.waterNeeded}`;
  document.getElementById('chipWater').classList.toggle('warn', sim.waterProduced < sim.waterNeeded);

  document.getElementById('hudEnergy').textContent = `${sim.energyProduced}/${sim.energyNeeded}`;
  document.getElementById('chipEnergy').classList.toggle('warn', sim.energyProduced < sim.energyNeeded);

  const s = sim.getSeason();
  const w = sim.getWeather();
  const nw = sim.getNextWeather();
  const seasonEl = document.getElementById('hudSeason');
  seasonEl.textContent = `${s.icon} ${s.name} · ${w.icon} · Dia ${sim.day} · Ano ${sim.year}`;
  seasonEl.title = `Hoje: ${w.name} (${w.desc}) | Amanhã: ${nw.icon} ${nw.name}`;

  document.getElementById('advisorBar').textContent = sim.getAdvisorTip();

  // Destacar Encomenda (no menu e no indicador do botão Menu) quando pronta para entregar!
  const ord = sim.activeOrder;
  const orderReady = ord && Math.floor(sim.inventory[ord.resource] || 0) >= ord.qty;
  document.getElementById('btnOrders').classList.toggle('has-badge', !!orderReady);
  const menuBadge = document.getElementById('topMenuBadge');
  if (menuBadge) menuBadge.classList.toggle('hidden', !orderReady);

  if (sim.achievedMilestones.length > lastMilestoneCount) {
    lastMilestoneCount = sim.achievedMilestones.length;
    sound.playMilestone();
  }

  if (sim.activeEvent && document.getElementById('modalEvent').classList.contains('hidden')) {
    openEventModal(sim.activeEvent);
  }

  renderToasts();
  if (!minimapCollapsed) {
    renderer.renderMinimap(minimapCanvas);
  }
}

function showToast(text, tone = 'info') {
  sim.pushNotification(text, tone);
  renderToasts();
}

function renderToasts() {
  const stack = document.getElementById('toastStack');
  const now = performance.now();
  const recent = sim.notifications.filter((n) => now - n.createdAt < 5200).slice(0, 3);
  stack.innerHTML = recent.map((n) => `<div class="toast ${n.tone}">${n.text}</div>`).join('');
}

// ==================== MODAIS ====================
function renderSparklineSvg(values) {
  const pts = values.length >= 2 ? values : [values[0] || 70, values[0] || 70];
  const w = 560;
  const h = 54;
  const step = w / Math.max(1, pts.length - 1);
  const coords = pts.map((v, i) => `${(i * step).toFixed(1)},${(h - (v / 100) * (h - 10) - 5).toFixed(1)}`).join(' ');
  return `
    <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--cream-soft);margin-bottom:4px;">
      <span>Evolução da Qualidade de Vida (IQV)</span>
      <strong style="color:var(--leaf)">Atual: ${sim.qol}/100</strong>
    </div>
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:54px;display:block;">
      <polyline fill="none" stroke="#4ade80" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${coords}" />
    </svg>
  `;
}

function openQolModal() {
  document.getElementById('qolSparkline').innerHTML = renderSparklineSvg(sim.qolHistory);

  const names = {
    moradia: '🏡 Moradia & Aconchego',
    alimentacao: '🧺 Alimentação Variada',
    saude: '❤️ Saúde & Saneamento',
    comunidade: '🎻 Comunidade & Cultura',
    natureza: '🌲 Natureza & Paisagem',
    trabalho: '🌾 Trabalho Digno',
    sustentabilidade: '☀️ Sustentabilidade'
  };
  document.getElementById('pillarsContainer').innerHTML = Object.entries(sim.pillars).map(([k, v]) => {
    const col = v >= 78 ? '#4ade80' : v >= 56 ? '#facc15' : '#f87171';
    return `
      <div class="pillar-row">
        <span>${names[k]}</span>
        <div class="pillar-bar"><div class="pillar-fill" style="width:${v}%;background:${col}"></div></div>
        <span style="text-align:right;color:${col}">${v}</span>
      </div>
    `;
  }).join('');

  const b = sim.budgetBreakdown;
  document.getElementById('budgetContainer').innerHTML = `
    <div class="budget-card"><span>🏡 Famílias</span><strong style="color:#86efac">+${b.families} 🪙</strong></div>
    <div class="budget-card"><span>🧺 Feira/Exced.</span><strong style="color:#86efac">+${b.exports} 🪙</strong></div>
    <div class="budget-card"><span>🏔️ Turismo</span><strong style="color:#86efac">+${b.tourism} 🪙</strong></div>
    <div class="budget-card"><span>🔧 Manutenção</span><strong style="color:#fca5a5">-${b.upkeep} 🪙</strong></div>
    <div class="budget-card"><span>📜 Políticas</span><strong style="color:#fca5a5">-${b.policies} 🪙</strong></div>
  `;

  document.getElementById('pantryContainer').innerHTML = Object.entries(RESOURCE_META).map(([k, meta]) => `
    <div class="pantry-item">
      <span>${meta.icon} ${meta.name}</span>
      <span>${Math.floor(sim.inventory[k] || 0)}</span>
    </div>
  `).join('');

  document.getElementById('chronicleContainer').innerHTML = sim.chronicle.length > 0
    ? sim.chronicle.map((line) => `<div>• ${line}</div>`).join('')
    : '<div>• A história do vale está apenas começando.</div>';

  document.getElementById('modalQol').classList.remove('hidden');
}

function openPoliciesModal() {
  const cont = document.getElementById('policiesContainer');
  cont.innerHTML = POLICIES.map((p) => {
    const active = sim.hasPolicy(p.id);
    return `
      <div class="policy-card ${active ? 'active' : ''}">
        <div>
          <strong>${p.icon} ${p.name}</strong>
          <div style="font-size:12px;color:var(--cream-soft);margin-top:3px;">${p.desc}</div>
          <div style="font-size:11px;color:var(--gold);margin-top:3px;">${p.upkeep > 0 ? `Custo: ${p.upkeep} 🪙/dia` : 'Sem custo diário'}</div>
        </div>
        <button type="button" class="policy-toggle" data-policy="${p.id}">
          ${active ? '✓ Ativa' : 'Ativar'}
        </button>
      </div>
    `;
  }).join('');

  cont.querySelectorAll('[data-policy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      sim.togglePolicy(btn.dataset.policy);
      openPoliciesModal();
      updateHud();
      renderDock();
    });
  });

  document.getElementById('modalPolicies').classList.remove('hidden');
}

function openOrdersModal() {
  const ord = sim.activeOrder;
  const cont = document.getElementById('orderContainer');
  if (!ord) {
    cont.innerHTML = '<p>Nenhuma encomenda ativa no momento.</p>';
  } else {
    const meta = RESOURCE_META[ord.resource];
    const have = Math.floor(sim.inventory[ord.resource] || 0);
    const pct = Math.min(100, Math.round((have / ord.qty) * 100));
    const ready = have >= ord.qty;
    cont.innerHTML = `
      <div class="order-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <strong style="font-size:16px;">${ord.icon} ${ord.title}</strong>
          <span style="color:var(--gold);font-weight:800;">+${ord.reward} 🪙 · +${ord.morale} Bem-Estar</span>
        </div>
        <div style="margin-top:10px;font-size:13px;color:var(--cream-soft);">
          Entregar <strong>${ord.qty}× ${meta?.icon || ''} ${meta?.name || ord.resource}</strong> (em estoque: <strong>${have}</strong>)
        </div>
        <div class="pillar-bar" style="margin-top:10px;height:12px;">
          <div class="pillar-fill" style="width:${pct}%;background:${ready ? '#4ade80' : '#e8b04b'}"></div>
        </div>
        <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;color:var(--cream-soft);">Encomendas concluídas: <strong>${sim.ordersCompleted}</strong></span>
          <button id="btnFulfillOrder" type="button" class="btn-primary" style="padding:10px 18px;font-size:13.5px;${ready ? '' : 'opacity:0.5;'}">
            ${ready ? '📦 Entregar Encomenda!' : 'Produzindo...'}
          </button>
        </div>
      </div>
    `;
    document.getElementById('btnFulfillOrder').addEventListener('click', () => {
      const res = sim.fulfillOrder();
      if (res.ok) {
        sound.playMilestone();
        openOrdersModal();
        updateHud();
      } else {
        sound.playError();
        showToast(`⚠️ ${res.reason}`, 'warn');
      }
    });
  }
  document.getElementById('modalOrders').classList.remove('hidden');
}

function openMilestonesModal() {
  const container = document.getElementById('milestonesContainer');
  container.innerHTML = MILESTONES.map((m) => {
    const done = sim.achievedMilestones.includes(m.level);
    return `
      <div class="milestone-item ${done ? 'done' : ''}">
        <div>
          <strong>${done ? '✅' : '🌱'} Nível ${m.level}: ${m.title}</strong>
          <div style="font-size:12.5px;color:var(--cream-soft);margin-top:3px;">${m.subtitle}</div>
        </div>
        <div style="font-size:12px;font-weight:800;color:var(--gold);white-space:nowrap;">
          ${done ? 'Alcançado!' : m.reward ? `+${m.reward} 🪙` : 'Início'}
        </div>
      </div>
    `;
  }).join('');
  document.getElementById('modalMilestones').classList.remove('hidden');
}

function openEventModal(ev) {
  document.getElementById('eventTitle').textContent = `${ev.icon} ${ev.title}`;
  document.getElementById('eventDesc').textContent = ev.desc;
  const list = document.getElementById('eventChoices');
  list.innerHTML = ev.choices.map((c, idx) => `
    <button type="button" class="choice-btn" data-choice="${idx}">${c.label}</button>
  `).join('');
  list.querySelectorAll('.choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = sim.resolveEvent(Number(btn.dataset.choice));
      if (res && res.ok) {
        sound.playPlant();
        document.getElementById('modalEvent').classList.add('hidden');
        updateHud();
      } else if (res) {
        sound.playError();
        showToast(res.reason, 'warn');
      }
    });
  });
  document.getElementById('modalEvent').classList.remove('hidden');
}

// ==================== MENUS E POPOVERS DA HUD ====================
function setTopMenuOpen(open) {
  const dropdown = document.getElementById('topMenuDropdown');
  const trigger = document.getElementById('btnTopMenu');
  if (!dropdown || !trigger) return;
  dropdown.classList.toggle('hidden', !open);
  trigger.setAttribute('aria-expanded', String(open));
}

function setLayersMenuOpen(open) {
  const menu = document.getElementById('layersMenu');
  const trigger = document.getElementById('btnLayersToggle');
  if (!menu || !trigger) return;
  menu.classList.toggle('hidden', !open);
  trigger.setAttribute('aria-expanded', String(open));
}

function closeTopPopovers() {
  setTopMenuOpen(false);
  setLayersMenuOpen(false);
}

function hasOpenPopover() {
  const topMenu = document.getElementById('topMenuDropdown');
  const layersMenu = document.getElementById('layersMenu');
  return Boolean((topMenu && !topMenu.classList.contains('hidden')) || (layersMenu && !layersMenu.classList.contains('hidden')));
}

document.getElementById('btnTopMenu').addEventListener('click', (e) => {
  e.stopPropagation();
  sound.playClick();
  const dropdown = document.getElementById('topMenuDropdown');
  const nextOpen = dropdown.classList.contains('hidden');
  setLayersMenuOpen(false);
  setTopMenuOpen(nextOpen);
});

document.getElementById('btnLayersToggle').addEventListener('click', (e) => {
  e.stopPropagation();
  sound.playClick();
  const menu = document.getElementById('layersMenu');
  const nextOpen = menu.classList.contains('hidden');
  setTopMenuOpen(false);
  setLayersMenuOpen(nextOpen);
});

document.addEventListener('click', (e) => {
  if (!hasOpenPopover()) return;
  const topWrap = document.getElementById('btnTopMenu')?.closest('.top-menu-wrap');
  const layersWrap = document.getElementById('btnLayersToggle')?.closest('.layers-wrap');
  if (topWrap && !topWrap.contains(e.target)) setTopMenuOpen(false);
  if (layersWrap && !layersWrap.contains(e.target)) setLayersMenuOpen(false);
});

document.getElementById('btnToggleDock').addEventListener('click', () => {
  sound.playClick();
  dockCollapsed = !dockCollapsed;
  syncDockCollapse();
});

document.getElementById('btnMinimapToggle').addEventListener('click', () => {
  sound.playClick();
  minimapCollapsed = !minimapCollapsed;
  syncMinimapVisibility();
});

document.getElementById('btnCancelTool').addEventListener('click', () => {
  sound.playClick();
  setTool(null);
});

// Bind botões da HUD
document.getElementById('btnOpenQol').addEventListener('click', () => { sound.playClick(); closeTopPopovers(); openQolModal(); });
document.getElementById('btnPolicies').addEventListener('click', () => { sound.playClick(); closeTopPopovers(); openPoliciesModal(); });
document.getElementById('btnOrders').addEventListener('click', () => { sound.playClick(); closeTopPopovers(); openOrdersModal(); });
document.getElementById('btnMilestones').addEventListener('click', () => { sound.playClick(); closeTopPopovers(); openMilestonesModal(); });
document.getElementById('btnHelp').addEventListener('click', () => { sound.playClick(); closeTopPopovers(); document.getElementById('modalHelp').classList.remove('hidden'); });
document.getElementById('btnSave').addEventListener('click', async () => {
  sound.playClick();
  closeTopPopovers();
  const payload = sim.saveLocal();
  await sim.saveCloud(payload);
  showToast('💾 Comunidade salva com sucesso!', 'good');
});
document.getElementById('btnMute').addEventListener('click', () => {
  sound.muted = !sound.muted;
  const iconEl = document.getElementById('muteIcon');
  const labelEl = document.getElementById('muteLabel');
  if (iconEl) iconEl.textContent = sound.muted ? '🔇' : '🔊';
  if (labelEl) labelEl.textContent = sound.muted ? 'Som: Mudo' : 'Som: Ligado';
});

document.querySelectorAll('.modal-close').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop && backdrop.id !== 'modalEvent') {
      backdrop.classList.add('hidden');
    }
  });
});

document.querySelectorAll('.speed-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    sim.speed = Number(btn.dataset.speed);
    document.querySelectorAll('.speed-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

document.querySelectorAll('[data-overlay]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    renderer.overlay = btn.dataset.overlay;
    document.querySelectorAll('[data-overlay]').forEach((b) => b.classList.toggle('active', b === btn));
    const iconEl = document.getElementById('activeLayerIcon');
    if (iconEl && btn.dataset.icon) iconEl.textContent = btn.dataset.icon;
    setLayersMenuOpen(false);
  });
});

document.getElementById('camZoomIn').addEventListener('click', () => { renderer.zoom = Math.min(1.85, renderer.zoom * 1.15); });
document.getElementById('camZoomOut').addEventListener('click', () => { renderer.zoom = Math.max(0.55, renderer.zoom / 1.15); });
document.getElementById('camRotL').addEventListener('click', () => { renderer.rotation = (renderer.rotation + 3) & 3; });
document.getElementById('camRotR').addEventListener('click', () => { renderer.rotation = (renderer.rotation + 1) & 3; });
document.getElementById('camCenter').addEventListener('click', () => { renderer.centerOnTile(sim.startX, sim.startY); });

// Clique no minimapa para centralizar câmera
minimapCanvas.addEventListener('click', (e) => {
  const rect = minimapCanvas.getBoundingClientRect();
  const tx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(((e.clientX - rect.left) / rect.width) * GRID_SIZE)));
  const ty = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(((e.clientY - rect.top) / rect.height) * GRID_SIZE)));
  sound.playClick();
  renderer.centerOnTile(tx, ty);
});

// ==================== INTERAÇÃO NO CANVAS (MOUSE + TOQUE) ====================
function applyToolAt(tile) {
  if (!tile) return;
  const key = `${tile.x},${tile.y}`;
  if (isPainting && key === lastPaintedKey) return;
  lastPaintedKey = key;

  if (!renderer.activeTool) {
    sound.playClick();
    showInspector(tile);
    return;
  }

  if (renderer.activeTool === 'demolir') {
    const res = sim.demolish(tile.x, tile.y);
    if (res.ok) {
      sound.playDemolish();
      showToast(`🪓 ${res.label} removido (+${res.refund} 🪙).`, 'info');
      updateHud();
      renderDock();
    }
    return;
  }

  const res = sim.build(tile.x, tile.y, renderer.activeTool);
  if (res.ok) {
    const posLinks = (res.synergy?.links || []).filter((l) => l.kind === 'positive');
    if (posLinks.length > 0) {
      sound.playSynergy();
      renderer.triggerSynergyGlow([
        { x: tile.x, y: tile.y },
        ...posLinks.map((l) => ({ x: l.targetX, y: l.targetY }))
      ]);
    } else if (res.planted) {
      sound.playPlant();
    } else {
      sound.playBuild();
    }
    updateHud();
    renderDock();
  } else if (!isPainting) {
    sound.playError();
    showToast(`⚠️ ${res.reason}`, 'warn');
  }
}

function beginPinchGesture() {
  const pts = Array.from(activeTouches.values());
  if (pts.length < 2) return;
  const dx = pts[1].x - pts[0].x;
  const dy = pts[1].y - pts[0].y;
  pinchStart = {
    dist: Math.max(12, Math.hypot(dx, dy)),
    zoom: renderer.zoom,
    midX: (pts[0].x + pts[1].x) * 0.5,
    midY: (pts[0].y + pts[1].y) * 0.5,
    camX: renderer.camX,
    camY: renderer.camY
  };
  touchWasPinch = true;
  touchDragged = true;
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  if (!started) return;
  closeTopPopovers();

  // Fluxo dedicado para toque (1 dedo arrasta ou toca com limiar; 2 dedos fazem pinça)
  if (e.pointerType === 'touch') {
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouches.size === 1) {
      touchPrimaryId = e.pointerId;
      touchStart = { x: e.clientX, y: e.clientY, camX: renderer.camX, camY: renderer.camY };
      touchDragged = false;
      touchWasPinch = false;
      const rect = canvas.getBoundingClientRect();
      renderer.hoverTile = renderer.pickTile(e.clientX - rect.left, e.clientY - rect.top);
    } else if (activeTouches.size === 2) {
      beginPinchGesture();
    }
    return;
  }

  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (e.button === 2 || e.button === 1 || e.shiftKey) {
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY, camX: renderer.camX, camY: renderer.camY };
    return;
  }

  const tile = renderer.pickTile(sx, sy);
  renderer.hoverTile = tile;
  if (tile) {
    const def = renderer.activeTool ? BUILDINGS[renderer.activeTool] : null;
    if (def && (def.isRoad || def.isForestPlant)) {
      isPainting = true;
      lastPaintedKey = '';
    }
    applyToolAt(tile);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') {
    if (!started || !activeTouches.has(e.pointerId)) return;
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activeTouches.size >= 2) {
      const pts = Array.from(activeTouches.values());
      const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const nextZoom = Math.max(0.55, Math.min(1.85, pinchStart.zoom * (dist / pinchStart.dist)));
      renderer.zoom = nextZoom;
      renderer.camX = pinchStart.camX - (midX - pinchStart.midX) / nextZoom;
      renderer.camY = pinchStart.camY - (midY - pinchStart.midY) / nextZoom;
      return;
    }

    if (e.pointerId === touchPrimaryId && !touchWasPinch) {
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      if (!touchDragged && Math.hypot(dx, dy) >= TOUCH_DRAG_THRESHOLD) {
        touchDragged = true;
      }
      if (touchDragged) {
        renderer.camX = touchStart.camX - dx / renderer.zoom;
        renderer.camY = touchStart.camY - dy / renderer.zoom;
      }
    }
    return;
  }

  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (isPanning) {
    renderer.camX = panStart.camX - (e.clientX - panStart.x) / renderer.zoom;
    renderer.camY = panStart.camY - (e.clientY - panStart.y) / renderer.zoom;
    return;
  }

  if (!started) return;
  const tile = renderer.pickTile(sx, sy);
  renderer.hoverTile = tile;
  if (isPainting && tile) applyToolAt(tile);
});

function handlePointerEnd(e, cancelled = false) {
  if (e.pointerType === 'touch') {
    const wasTracked = activeTouches.has(e.pointerId);
    activeTouches.delete(e.pointerId);

    if (wasTracked && !cancelled && !touchDragged && !touchWasPinch && e.pointerId === touchPrimaryId && started) {
      const rect = canvas.getBoundingClientRect();
      const tile = renderer.pickTile(e.clientX - rect.left, e.clientY - rect.top);
      renderer.hoverTile = tile;
      if (tile) applyToolAt(tile);
    }

    if (activeTouches.size === 1) {
      // Transição suave após soltar um dedo da pinça
      const [remId, remPos] = activeTouches.entries().next().value;
      touchPrimaryId = remId;
      touchStart = { x: remPos.x, y: remPos.y, camX: renderer.camX, camY: renderer.camY };
    } else if (activeTouches.size === 0) {
      touchPrimaryId = null;
      touchDragged = false;
      touchWasPinch = false;
    }
    return;
  }

  isPanning = false;
  isPainting = false;
  lastPaintedKey = '';
}

window.addEventListener('pointerup', (e) => handlePointerEnd(e, false));
window.addEventListener('pointercancel', (e) => handlePointerEnd(e, true));

canvas.addEventListener('wheel', (e) => {
  if (!started) return;
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.09 : 0.92;
  renderer.zoom = Math.max(0.55, Math.min(1.85, renderer.zoom * factor));
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (!started) return;
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'escape') {
    if (hasOpenPopover()) {
      closeTopPopovers();
      return;
    }
    const openModal = Array.from(document.querySelectorAll('.modal-backdrop')).find((m) => !m.classList.contains('hidden') && m.id !== 'modalEvent');
    if (openModal) {
      openModal.classList.add('hidden');
      return;
    }
    if (photoMode) togglePhotoMode(false);
    else setTool(null);
  }
  if (k === 'h') togglePhotoMode();
  if (k === 'x') setTool('demolir');
  if (k === 'q') renderer.rotation = (renderer.rotation + 3) & 3;
  if (k === 'e') renderer.rotation = (renderer.rotation + 1) & 3;
  if (k === 'c') renderer.centerOnTile(sim.startX, sim.startY);
  if (e.code === 'Space') {
    e.preventDefault();
    sim.speed = sim.speed === 0 ? 1 : 0;
    document.querySelectorAll('.speed-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === sim.speed));
  }
});

window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('resize', () => renderer.resize());

// ==================== LOOP PRINCIPAL ====================
function loop(now) {
  try {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (started) {
      const panSpeed = 360 / renderer.zoom;
      if (keys.has('w') || keys.has('arrowup')) renderer.camY -= panSpeed * dt;
      if (keys.has('s') || keys.has('arrowdown')) renderer.camY += panSpeed * dt;
      if (keys.has('a') || keys.has('arrowleft')) renderer.camX -= panSpeed * dt;
      if (keys.has('d') || keys.has('arrowright')) renderer.camX += panSpeed * dt;

      sim.step(dt);
      hudAccum += dt;
      if (hudAccum >= 0.35) {
        hudAccum = 0;
        updateHud();
      }

      autoSaveAccum += dt;
      if (autoSaveAccum >= 25) {
        autoSaveAccum = 0;
        const payload = sim.saveLocal();
        sim.saveCloud(payload);
      }
    } else {
      sim.timeOfDay = 0.34 + Math.sin(now * 0.00015) * 0.04;
    }

    renderer.render(dt);
  } catch (err) {
    console.error('[Terra Mansa] Erro no loop:', err);
  } finally {
    requestAnimationFrame(loop);
  }
}

// Inicialização
renderer.resize();
renderPresets();
renderDock();
checkExistingSave();
requestAnimationFrame(loop);
