/* ============================================================================
   TERRA MANSA — Loop Principal, Controles de Câmera, Construção e HUD
   ============================================================================ */

import {
  MAP_PRESETS,
  CATEGORIES,
  BUILDINGS,
  RESOURCE_META,
  FOOD_KEYS,
  MILESTONES
} from './data.js';
import { TerraMansaSimulation, SAVE_STORAGE_KEY } from './simulation.js';
import { IsometricRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('gameCanvas');
const sim = new TerraMansaSimulation();
const renderer = new IsometricRenderer(canvas, sim);
const sound = new SoundEngine();

let selectedPreset = MAP_PRESETS[0];
let activeCategory = 'caminhos';
let started = false;
let lastFrameTime = performance.now();
let hudAccum = 0;
let autoSaveAccum = 0;
let lastMilestoneCount = sim.achievedMilestones.length;

// Estado de câmera e input
const keys = new Set();
let isPanning = false;
let isPainting = false;
let panStart = { x: 0, y: 0, camX: 0, camY: 0 };
let lastPaintedKey = '';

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
      sim.reset(selectedPreset.id, selectedPreset.seed, 'Terra Mansa');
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
  if (hasSave) {
    btnContinue.classList.remove('hidden');
  }
}

document.getElementById('btnContinue').addEventListener('click', async () => {
  sound.playClick();
  const ok = await sim.loadCloudOrLocal();
  if (!ok) {
    sim.reset(selectedPreset.id, selectedPreset.seed, 'Terra Mansa');
  }
  startGame();
});

document.getElementById('btnNewGame').addEventListener('click', () => {
  sound.playClick();
  sim.reset(selectedPreset.id, selectedPreset.seed, 'Terra Mansa');
  startGame();
});

function startGame() {
  started = true;
  lastMilestoneCount = sim.achievedMilestones.length;
  document.getElementById('titleScreen').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  renderDock();
  updateHud();
  renderer.resize();
  renderer.centerOnTile(sim.startX, sim.startY);
  renderer.render(0);
}

// ==================== DOCK DE CONSTRUÇÃO ====================
function setTool(toolId) {
  renderer.activeTool = toolId;
  if (toolId) {
    renderer.selectedTile = null;
    document.getElementById('inspector').classList.add('hidden');
  }
  renderDock();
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
    const cantAfford = sim.money < b.cost;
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
          <span class="build-card-icon">${b.icon}</span>
          <span class="build-card-cost">${b.cost} 🪙</span>
        </div>
        <div class="build-card-name">${b.name}</div>
        <div class="build-card-meta">${meta}</div>
      </button>
    `;
  }).join('');

  itemsEl.querySelectorAll('[data-build]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      const id = btn.dataset.build;
      setTool(renderer.activeTool === id ? null : id);
    });
  });
}

// ==================== INSPEÇÃO DE TILE ====================
function showInspector(tile) {
  renderer.selectedTile = tile;
  const el = document.getElementById('inspector');
  const titleEl = document.getElementById('inspTitle');
  const bodyEl = document.getElementById('inspBody');
  el.classList.remove('hidden');

  const terrainNames = {
    agua: 'Rio da Serra',
    fertil: 'Várzea Fértil (+35% colheita)',
    prado: 'Prado Verde',
    encosta: 'Encosta Serrana (+40% café/eólica)',
    rocha: 'Topo Rochoso'
  };

  if (tile.building) {
    const def = BUILDINGS[tile.building.type];
    titleEl.textContent = `${def.icon} ${def.name}`;
    const tags = [];
    if (def.needsRoad) tags.push(`<span class="tag ${tile.hasRoad ? 'ok' : 'bad'}">${tile.hasRoad ? '✓ Estrada' : '✕ Sem estrada'}</span>`);
    if (def.waterUse || def.housing) tags.push(`<span class="tag ${tile.hasWater ? 'ok' : 'bad'}">${tile.hasWater ? '💧 Água OK' : '💧 Sem água'}</span>`);
    if (def.energyUse || def.housing) tags.push(`<span class="tag ${tile.hasEnergy ? 'ok' : 'bad'}">${tile.hasEnergy ? '⚡ Energia OK' : '⚡ Sem energia'}</span>`);
    if (tile.pollinated && def.isFarm) tags.push(`<span class="tag ok">🐝 Polinizado +25%</span>`);

    let extra = '';
    if (def.housing) {
      extra += `
        <div style="margin-top:8px;font-size:12.5px;">
          <strong>Família ${tile.building.familyName || 'Oliveira'}</strong> · Bem-estar local: <strong style="color:var(--leaf)">${tile.qolLocal}/100</strong>
        </div>
        <div class="thought-box">“${sim.getTileThought(tile)}”</div>
      `;
    } else if (def.produces) {
      const prodStr = Object.entries(def.produces)
        .map(([k, v]) => `${RESOURCE_META[k]?.icon || ''} ${RESOURCE_META[k]?.name || k} (${v}/d)`)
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
      <button id="inspDemolishBtn" type="button" class="btn-secondary" style="width:100%;margin-top:12px;padding:8px;font-size:12px;border-color:rgba(248,113,113,0.45);color:#fecaca;">
        🪓 Remover (+${Math.round(def.cost * 0.45)} 🪙)
      </button>
    `;

    document.getElementById('inspDemolishBtn').addEventListener('click', () => {
      const res = sim.demolish(tile.x, tile.y);
      if (res.ok) {
        sound.playDemolish();
        showToast(`🪓 ${res.label} removido (+${res.refund} 🪙).`, 'info');
        el.classList.add('hidden');
        renderer.selectedTile = null;
        updateHud();
      }
    });
  } else {
    titleEl.textContent = tile.tree > 0 ? '🌲 Mata Nativa' : `🌿 ${terrainNames[tile.terrain]}`;
    bodyEl.innerHTML = `
      <div class="insp-tags">
        <span class="tag">Altitude: ${tile.elev}</span>
        <span class="tag">Fertilidade: ${tile.fertility}%</span>
        <span class="tag">Beleza: ${tile.beauty}/100</span>
      </div>
      <p style="font-size:12.5px;color:var(--cream-soft);line-height:1.45;margin-top:6px;">
        ${tile.tree > 0
          ? 'Árvores nativas preservam a água da serra, atraem pássaros e elevam a Qualidade de Vida.'
          : tile.terrain === 'fertil'
            ? 'Solo escuro de várzea! Excelente para hortas e campos de milho/trigo.'
            : tile.terrain === 'encosta'
              ? 'Encosta ventilada! Dá bônus de +40% para Cafezal, Pomar, Aprisco e Catavento.'
              : 'Terreno disponível para moradias, pastos ou espaços comunitários.'}
      </p>
    `;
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
  qolEl.style.color = sim.qol >= 75 ? '#4ade80' : sim.qol >= 55 ? '#facc15' : '#f87171';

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
  document.getElementById('hudSeason').textContent = `${s.icon} ${s.name} · Dia ${sim.day} · Ano ${sim.year}`;

  // Verificar se um novo marco foi conquistado
  if (sim.achievedMilestones.length > lastMilestoneCount) {
    lastMilestoneCount = sim.achievedMilestones.length;
    sound.playMilestone();
  }

  // Verificar evento comunitário pendente
  if (sim.activeEvent && document.getElementById('modalEvent').classList.contains('hidden')) {
    openEventModal(sim.activeEvent);
  }

  renderToasts();
}

let shownNotifIds = new Set();
function showToast(text, tone = 'info') {
  sim.pushNotification(text, tone);
  renderToasts();
}

function renderToasts() {
  const stack = document.getElementById('toastStack');
  const now = performance.now();
  const recent = sim.notifications.filter((n) => now - n.createdAt < 5200).slice(0, 3);
  stack.innerHTML = recent.map((n) => `<div class="toast ${n.tone}">${n.text}</div>`).join('');
  recent.forEach((n) => shownNotifIds.add(n.id));
}

// ==================== MODAIS ====================
function openQolModal() {
  const names = {
    moradia: '🏡 Moradia & Aconchego',
    alimentacao: '🧺 Alimentação Variada',
    saude: '❤️ Saúde & Saneamento',
    comunidade: '🎻 Comunidade & Cultura',
    natureza: '🌲 Natureza & Paisagem',
    trabalho: '🌾 Trabalho Digno',
    sustentabilidade: '☀️ Sustentabilidade'
  };
  const pc = document.getElementById('pillarsContainer');
  pc.innerHTML = Object.entries(sim.pillars).map(([k, v]) => {
    const col = v >= 78 ? '#4ade80' : v >= 56 ? '#facc15' : '#f87171';
    return `
      <div class="pillar-row">
        <span>${names[k]}</span>
        <div class="pillar-bar"><div class="pillar-fill" style="width:${v}%;background:${col}"></div></div>
        <span style="text-align:right;color:${col}">${v}</span>
      </div>
    `;
  }).join('');

  const pantry = document.getElementById('pantryContainer');
  pantry.innerHTML = Object.entries(RESOURCE_META).map(([k, meta]) => `
    <div class="pantry-item">
      <span>${meta.icon} ${meta.name}</span>
      <span>${Math.floor(sim.inventory[k] || 0)}</span>
    </div>
  `).join('');

  document.getElementById('modalQol').classList.remove('hidden');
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

// Bind botões da HUD
document.getElementById('btnOpenQol').addEventListener('click', () => { sound.playClick(); openQolModal(); });
document.getElementById('btnMilestones').addEventListener('click', () => { sound.playClick(); openMilestonesModal(); });
document.getElementById('btnHelp').addEventListener('click', () => { sound.playClick(); document.getElementById('modalHelp').classList.remove('hidden'); });
document.getElementById('btnSave').addEventListener('click', async () => {
  sound.playClick();
  const payload = sim.saveLocal();
  await sim.saveCloud(payload);
  showToast('💾 Comunidade salva com sucesso!', 'good');
});
document.getElementById('btnMute').addEventListener('click', (e) => {
  sound.muted = !sound.muted;
  e.currentTarget.textContent = sound.muted ? '🔇' : '🔊';
});

document.querySelectorAll('.modal-close').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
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
  });
});

document.getElementById('camZoomIn').addEventListener('click', () => { renderer.zoom = Math.min(1.85, renderer.zoom * 1.15); });
document.getElementById('camZoomOut').addEventListener('click', () => { renderer.zoom = Math.max(0.55, renderer.zoom / 1.15); });
document.getElementById('camRotL').addEventListener('click', () => { renderer.rotation = (renderer.rotation + 3) & 3; });
document.getElementById('camRotR').addEventListener('click', () => { renderer.rotation = (renderer.rotation + 1) & 3; });
document.getElementById('camCenter').addEventListener('click', () => { renderer.centerOnTile(sim.startX, sim.startY); });

// ==================== INTERAÇÃO NO CANVAS ====================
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
    if (res.planted) sound.playPlant();
    else sound.playBuild();
    updateHud();
    renderDock();
  } else if (!isPainting) {
    sound.playError();
    showToast(`⚠️ ${res.reason}`, 'warn');
  }
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  if (!started) return;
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
  if (isPainting && tile) {
    applyToolAt(tile);
  }
});

window.addEventListener('pointerup', () => {
  isPanning = false;
  isPainting = false;
  lastPaintedKey = '';
});

canvas.addEventListener('wheel', (e) => {
  if (!started) return;
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.09 : 0.92;
  renderer.zoom = Math.max(0.55, Math.min(1.85, renderer.zoom * factor));
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (!started) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'escape') setTool(null);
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

window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

window.addEventListener('resize', () => renderer.resize());

// ==================== LOOP PRINCIPAL ====================
function loop(now) {
  try {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // Movimento suave de câmera por teclado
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
      // Na tela inicial, girar lentamente o céu/nuvens para dar vida ao fundo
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
