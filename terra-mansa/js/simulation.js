/* ============================================================================
   TERRA MANSA v2 — Motor de Simulação Rural, Clima, Políticas, Encomendas,
   Upgrades Nível 2, Carroças e 7 Pilares da Qualidade de Vida
   ============================================================================ */

import {
  GRID_SIZE,
  DAYS_PER_SEASON,
  SEASONS,
  WEATHERS,
  BUILDINGS,
  RESOURCE_META,
  FOOD_KEYS,
  POLICIES,
  REGIONAL_ORDERS,
  MILESTONES,
  COMMUNITY_EVENTS,
  FAMILY_NAMES,
  CITIZEN_THOUGHTS,
  MAX_POSITIVE_SYNERGY,
  NEIGHBOR_SYNERGY_RULES,
  NEIGHBOR_FRICTION_RULES
} from './data.js';
import { generateValleyMap } from './mapgen.js';

export const SAVE_STORAGE_KEY = 'terra_mansa_save_v1';

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
];

function isIgnoredTile(tile, nx, ny, ignoreId) {
  if (ignoreId === undefined || ignoreId === null) return false;
  if (tile?.building?.id && tile.building.id === ignoreId) return true;
  return `${nx},${ny}` === String(ignoreId);
}

function isBosqueTile(tile, nx, ny, virtualForestPos, ignoreId) {
  if (virtualForestPos && virtualForestPos.x === nx && virtualForestPos.y === ny) return true;
  if (!tile || isIgnoredTile(tile, nx, ny, ignoreId)) return false;
  if (tile.building) return tile.building.type === 'reflorestamento';
  return tile.tree > 0;
}

function hasGreenBarrierBetween(tiles, sx, sy, hx, hy, virtualForestPos = null, ignoreId = null) {
  const minX = Math.min(sx, hx);
  const maxX = Math.max(sx, hx);
  const minY = Math.min(sy, hy);
  const maxY = Math.max(sy, hy);
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy);
  if (len === 0) return false;

  for (let ty = minY; ty <= maxY; ty++) {
    const row = tiles[ty];
    if (!row) continue;
    for (let tx = minX; tx <= maxX; tx++) {
      if ((tx === sx && ty === sy) || (tx === hx && ty === hy)) continue;
      const perpDist = Math.abs(dy * tx - dx * ty + hx * sy - hy * sx) / len;
      if (perpDist < 1.0 && isBosqueTile(row[tx], tx, ty, virtualForestPos, ignoreId)) {
        return true;
      }
    }
  }
  return false;
}

function ruleMatchesTarget(rule, targetType) {
  if (!targetType) return false;
  if (rule.targets && rule.targets.includes(targetType)) return true;
  if (rule.targetCategory && BUILDINGS[targetType]?.category === rule.targetCategory) return true;
  return false;
}

/**
 * Avalia de forma pura todas as sinergias positivas e atritos ambientais
 * para `buildingType` posicionado em `(x, y)`.
 */
export function evaluateNeighborSynergies(state, buildingType, x, y, ignoreId) {
  const tiles = Array.isArray(state) ? state : state?.tiles;
  if (!tiles || !buildingType || !tiles.length) {
    return {
      positiveBonus: 0,
      negativePenalty: 0,
      netModifier: 0,
      capped: false,
      links: [],
      comfortPenalty: 0,
      healthPenalty: 0,
      hasForestShelter: false
    };
  }

  const rows = tiles.length;
  const cols = tiles[0]?.length || 0;
  const selfSourceKey =
    buildingType === 'reflorestamento' || buildingType === 'bosque_nativo'
      ? 'bosque_nativo'
      : buildingType;

  let rawPositive = 0;
  let rawNegative = 0;
  let comfortPenalty = 0;
  let healthPenalty = 0;
  let hasForestShelter = false;
  const links = [];

  const scanRadius = (radius, fn) => {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(rows - 1, y + radius);
    const x0 = Math.max(0, x - radius);
    const x1 = Math.min(cols - 1, x + radius);
    for (let ny = y0; ny <= y1; ny++) {
      for (let nx = x0; nx <= x1; nx++) {
        if (nx === x && ny === y) continue;
        const nt = tiles[ny]?.[nx];
        if (!nt || isIgnoredTile(nt, nx, ny, ignoreId)) continue;
        const dist = Math.max(Math.abs(nx - x), Math.abs(ny - y));
        if (dist >= 1 && dist <= radius) {
          fn(nt, nx, ny, dist);
        }
      }
    }
  };

  // 1. Sinergias Positivas recebidas por (buildingType, x, y)
  for (const rule of NEIGHBOR_SYNERGY_RULES) {
    if (!ruleMatchesTarget(rule, buildingType)) continue;
    const dedupeSet = new Set(rule.dedupeTerrainTypes || []);
    const closestTerrain = new Map();

    scanRadius(rule.radius, (nt, nx, ny, dist) => {
      if (nt.terrain === 'agua' && rule.sources.includes('rio')) {
        if (dedupeSet.has('rio')) {
          const prev = closestTerrain.get('rio');
          if (!prev || dist < prev.dist) {
            closestTerrain.set('rio', { nx, ny, dist, targetName: 'Rio da Serra' });
          }
        } else {
          rawPositive += rule.bonus;
          links.push({
            targetX: nx,
            targetY: ny,
            label: rule.shortLabel,
            value: rule.bonus,
            kind: 'positive',
            direction: 'incoming',
            ruleId: rule.id,
            effect: rule.effect,
            targetName: 'Rio da Serra'
          });
        }
      }

      if (isBosqueTile(nt, nx, ny, null, ignoreId) && rule.sources.includes('bosque_nativo')) {
        if (dedupeSet.has('bosque_nativo')) {
          const prev = closestTerrain.get('bosque_nativo');
          if (!prev || dist < prev.dist) {
            closestTerrain.set('bosque_nativo', { nx, ny, dist, targetName: 'Bosque Nativo' });
          }
        } else {
          rawPositive += rule.bonus;
          if (rule.coldProtection) hasForestShelter = true;
          links.push({
            targetX: nx,
            targetY: ny,
            label: rule.shortLabel,
            value: rule.bonus,
            kind: 'positive',
            direction: 'incoming',
            ruleId: rule.id,
            effect: rule.effect,
            targetName: 'Bosque Nativo'
          });
        }
      }

      if (nt.building && nt.building.type !== 'reflorestamento' && rule.sources.includes(nt.building.type)) {
        rawPositive += rule.bonus;
        links.push({
          targetX: nx,
          targetY: ny,
          label: rule.shortLabel,
          value: rule.bonus,
          kind: 'positive',
          direction: 'incoming',
          ruleId: rule.id,
          effect: rule.effect,
          targetName: BUILDINGS[nt.building.type]?.name || nt.building.type
        });
      }
    });

    for (const [tKey, hit] of closestTerrain.entries()) {
      rawPositive += rule.bonus;
      if (tKey === 'bosque_nativo' && rule.coldProtection) hasForestShelter = true;
      links.push({
        targetX: hit.nx,
        targetY: hit.ny,
        label: rule.shortLabel,
        value: rule.bonus,
        kind: 'positive',
        direction: 'incoming',
        ruleId: rule.id,
        effect: rule.effect,
        targetName: hit.targetName
      });
    }
  }

  // 2. Sinergias Positivas fornecidas aos vizinhos (útil para preview no mapa e inspeção)
  for (const rule of NEIGHBOR_SYNERGY_RULES) {
    if (!rule.sources.includes(selfSourceKey)) continue;
    scanRadius(rule.radius, (nt, nx, ny) => {
      if (!nt.building) return;
      if (ruleMatchesTarget(rule, nt.building.type)) {
        links.push({
          targetX: nx,
          targetY: ny,
          label: rule.shortLabel,
          value: rule.bonus,
          kind: 'positive',
          direction: 'outgoing',
          ruleId: rule.id,
          effect: rule.effect,
          targetName: BUILDINGS[nt.building.type]?.name || nt.building.type
        });
      }
    });
  }

  // 3. Atrito Ambiental 1: Odor Rural e mitigação por Barreira Verde
  const odorRule = NEIGHBOR_FRICTION_RULES.odorRural;
  if (odorRule.targets.includes(buildingType)) {
    scanRadius(odorRule.radius, (nt, nx, ny) => {
      if (!nt.building || !odorRule.sources.includes(nt.building.type)) return;
      const mitigated = hasGreenBarrierBetween(tiles, nx, ny, x, y, null, ignoreId);
      const pen = mitigated ? odorRule.mitigatedPenalty : odorRule.penalty;
      comfortPenalty += pen;
      rawNegative += pen;
      links.push({
        targetX: nx,
        targetY: ny,
        label: mitigated ? odorRule.mitigatedLabel : odorRule.shortLabel,
        value: -pen,
        kind: mitigated ? 'mitigated' : 'negative',
        direction: 'incoming',
        ruleId: odorRule.id,
        effect: 'comfort',
        targetName: BUILDINGS[nt.building.type]?.name || nt.building.type
      });
    });
  }

  if (odorRule.sources.includes(buildingType)) {
    scanRadius(odorRule.radius, (nt, nx, ny) => {
      if (!nt.building || !odorRule.targets.includes(nt.building.type)) return;
      const mitigated = hasGreenBarrierBetween(tiles, x, y, nx, ny, null, ignoreId);
      const pen = mitigated ? odorRule.mitigatedPenalty : odorRule.penalty;
      links.push({
        targetX: nx,
        targetY: ny,
        label: mitigated ? odorRule.mitigatedLabel : odorRule.shortLabel,
        value: -pen,
        kind: mitigated ? 'mitigated' : 'negative',
        direction: 'outgoing',
        ruleId: odorRule.id,
        effect: 'comfort',
        targetName: BUILDINGS[nt.building.type]?.name || nt.building.type
      });
    });
  }

  // Se estiver posicionando um Bosque Nativo entre fonte de odor e moradia, exibir a mitigação no preview
  if (selfSourceKey === 'bosque_nativo') {
    const nearbySources = [];
    const nearbyHouses = [];
    scanRadius(odorRule.radius, (nt, nx, ny) => {
      if (!nt.building) return;
      if (odorRule.sources.includes(nt.building.type)) nearbySources.push({ nx, ny });
      if (odorRule.targets.includes(nt.building.type)) nearbyHouses.push({ nx, ny, type: nt.building.type });
    });
    const seenHouses = new Set();
    for (const h of nearbyHouses) {
      for (const s of nearbySources) {
        const pairDist = Math.max(Math.abs(h.nx - s.nx), Math.abs(h.ny - s.ny));
        if (pairDist <= odorRule.radius && hasGreenBarrierBetween(tiles, s.nx, s.ny, h.nx, h.ny, { x, y }, ignoreId)) {
          const key = `${h.nx},${h.ny}`;
          if (!seenHouses.has(key)) {
            seenHouses.add(key);
            links.push({
              targetX: h.nx,
              targetY: h.ny,
              label: odorRule.mitigatedLabel,
              value: -odorRule.mitigatedPenalty,
              kind: 'mitigated',
              direction: 'outgoing',
              ruleId: 'barreira_verde',
              effect: 'comfort',
              targetName: BUILDINGS[h.type]?.name || h.type
            });
          }
        }
      }
    }
  }

  // 4. Atrito Ambiental 2: Proteção da Beira do Rio / Mata Ciliar
  const riverRule = NEIGHBOR_FRICTION_RULES.mataCiliar;
  if (riverRule.targets.includes(buildingType)) {
    let closestRiver = null;
    scanRadius(riverRule.radius, (nt, nx, ny, dist) => {
      if (nt.terrain === 'agua') {
        if (!closestRiver || dist < closestRiver.dist) {
          closestRiver = { nx, ny, dist };
        }
      }
    });
    if (closestRiver) {
      healthPenalty += riverRule.penalty;
      rawNegative += riverRule.penalty;
      links.push({
        targetX: closestRiver.nx,
        targetY: closestRiver.ny,
        label: riverRule.shortLabel,
        value: -riverRule.penalty,
        kind: 'negative',
        direction: 'incoming',
        ruleId: riverRule.id,
        effect: 'health',
        targetName: 'Rio da Serra'
      });
    }
  }

  const capped = rawPositive >= MAX_POSITIVE_SYNERGY - 1e-9;
  const positiveBonus = Number(Math.min(MAX_POSITIVE_SYNERGY, rawPositive).toFixed(4));
  const negativePenalty = Number(rawNegative.toFixed(4));
  const netModifier = Number((positiveBonus - negativePenalty).toFixed(4));

  return {
    positiveBonus,
    negativePenalty,
    netModifier,
    capped,
    links,
    comfortPenalty: Number(comfortPenalty.toFixed(4)),
    healthPenalty: Number(healthPenalty.toFixed(4)),
    hasForestShelter
  };
}

export class TerraMansaSimulation {
  constructor() {
    this.synergyVersion = 0;
    this.reset('araucarias', 104729, 'Terra Mansa');
  }

  reset(presetId = 'araucarias', seed = 104729, villageName = 'Terra Mansa') {
    const generated = generateValleyMap(seed, presetId);
    this.presetId = presetId;
    this.seed = seed;
    this.villageName = villageName;
    this.tiles = generated.tiles;
    this.startX = generated.startX;
    this.startY = generated.startY;

    this.money = 1050;
    this.day = 1;
    this.seasonIndex = 0;
    this.year = 1;
    this.timeOfDay = 0.32;
    this.speed = 1;
    this.dayAccum = 0;

    this.weather = 'ensolarado';
    this.nextWeather = 'nublado';

    this.inventory = {
      graos: 18,
      hortalicas: 22,
      frutas: 8,
      uvas: 0,
      ovos: 6,
      leite: 4,
      mel: 0,
      peixe: 0,
      pao: 6,
      queijo: 0,
      cafe: 0,
      cafe_torr: 0,
      la: 0,
      mantas: 0,
      adubo: 10
    };

    this.population = 8;
    this.housingCap = 8;
    this.jobsTotal = 0;
    this.jobsFilled = 0;
    this.storageCap = 240;

    this.waterProduced = 0;
    this.waterNeeded = 0;
    this.energyProduced = 0;
    this.energyNeeded = 0;
    this.cleanEnergyRatio = 1;

    this.lastDailyIncome = 0;
    this.lastDailyUpkeep = 0;
    this.lastDailyFoodNet = 0;
    this.budgetBreakdown = {
      families: 0,
      exports: 0,
      tourism: 0,
      upkeep: 0,
      policies: 0
    };

    this.activePolicies = [];
    this.activeOrder = this.createOrder(0);
    this.ordersCompleted = 0;

    this.moraleEventBoost = 0;
    this.ecoEventBonus = 0;
    this.cropBuffDays = 0;

    this.pillars = {
      moradia: 72,
      alimentacao: 68,
      saude: 65,
      comunidade: 55,
      natureza: 88,
      trabalho: 75,
      sustentabilidade: 80
    };
    this.qol = 72;
    this.qolHistory = [72];

    this.milestoneLevel = 1;
    this.achievedMilestones = [1];
    this.activeEvent = null;
    this.nextEventDay = 8;
    this.usedEvents = [];

    this.notifications = [];
    this.chronicle = [];
    this.citizens = [];
    this.animals = [];
    this.carts = [];

    this.assignFamilyNames();
    this.recomputeAllSynergies();
    this.recomputeWorld();
    this.rebuildAgents();
    this.pushNotification('🌄 Bem-vindo a Terra Mansa! Cuide do bem-estar, das lavouras e da natureza.', 'good');
    this.addChronicle(`Fundação de ${this.villageName} no coração da serra.`);
  }

  recomputeAllSynergies() {
    const rows = this.tiles.length;
    const cols = this.tiles[0]?.length || 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const b = this.tiles[y][x].building;
        if (!b) continue;
        if (!b.id) b.id = `b_${x}_${y}`;
        b.synergy = evaluateNeighborSynergies(this, b.type, x, y, b.id);
      }
    }
    this.synergyVersion = (this.synergyVersion || 0) + 1;
  }

  getSeason() {
    return SEASONS[this.seasonIndex];
  }

  getWeather() {
    return WEATHERS[this.weather] || WEATHERS.ensolarado;
  }

  getNextWeather() {
    return WEATHERS[this.nextWeather] || WEATHERS.nublado;
  }

  hasPolicy(id) {
    return this.activePolicies.includes(id);
  }

  togglePolicy(id) {
    const def = POLICIES.find((p) => p.id === id);
    if (!def) return false;
    if (this.hasPolicy(id)) {
      this.activePolicies = this.activePolicies.filter((p) => p !== id);
      this.pushNotification(`📜 Política encerrada: ${def.name}.`, 'info');
    } else {
      this.activePolicies.push(id);
      this.pushNotification(`📜 Política ativada: ${def.name}!`, 'good');
      this.addChronicle(`Assembleia aprovou: ${def.name}.`);
    }
    this.recomputeWorld();
    return true;
  }

  createOrder(idx) {
    const tpl = REGIONAL_ORDERS[idx % REGIONAL_ORDERS.length];
    return { ...tpl, createdYear: this.year };
  }

  fulfillOrder() {
    const ord = this.activeOrder;
    if (!ord) return { ok: false, reason: 'Nenhuma encomenda ativa.' };
    const have = Math.floor(this.inventory[ord.resource] || 0);
    if (have < ord.qty) {
      return { ok: false, reason: `Faltam ${ord.qty - have} de ${RESOURCE_META[ord.resource]?.name || ord.resource}.` };
    }
    this.inventory[ord.resource] -= ord.qty;
    this.money += ord.reward;
    this.moraleEventBoost += ord.morale;
    this.ordersCompleted++;
    this.pushNotification(`📦 Encomenda entregue: ${ord.title}! (+${ord.reward} 🪙)`, 'good');
    this.addChronicle(`Entregue "${ord.title}" para a feira regional (+${ord.reward} 🪙).`);
    this.activeOrder = this.createOrder(this.ordersCompleted + Math.floor(Math.random() * 3));
    this.recomputeWorld();
    return { ok: true };
  }

  addChronicle(text) {
    const s = this.getSeason();
    this.chronicle.unshift(`Ano ${this.year} · ${s.name} (Dia ${this.day}) — ${text}`);
    if (this.chronicle.length > 24) this.chronicle.length = 24;
  }

  pushNotification(text, tone = 'info') {
    this.notifications.unshift({
      id: Date.now() + Math.random(),
      text,
      tone,
      day: this.day,
      year: this.year,
      createdAt: performance.now ? performance.now() : Date.now()
    });
    if (this.notifications.length > 18) this.notifications.length = 18;
  }

  assignFamilyNames() {
    let idx = 0;
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const b = this.tiles[y][x].building;
        if (b && BUILDINGS[b.type]?.housing && !b.familyName) {
          b.familyName = FAMILY_NAMES[idx % FAMILY_NAMES.length];
          idx++;
        }
      }
    }
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < GRID_SIZE && y < GRID_SIZE;
  }

  isNearWater(x, y) {
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (this.inBounds(nx, ny) && this.tiles[ny][nx].terrain === 'agua') {
        return true;
      }
    }
    return false;
  }

  hasAdjacentRoad(x, y) {
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (this.inBounds(nx, ny)) {
        const b = this.tiles[ny][nx].building;
        if (b && BUILDINGS[b.type]?.isRoad) return true;
      }
    }
    return false;
  }

  getBuildingCost(typeId) {
    const def = BUILDINGS[typeId];
    if (!def) return 0;
    if (def.isForestPlant && this.hasPolicy('mata_protegida')) {
      return Math.round(def.cost * 0.5);
    }
    return def.cost;
  }

  canBuild(x, y, typeId) {
    if (!this.inBounds(x, y)) return { ok: false, reason: 'Fora do vale.' };
    const tile = this.tiles[y][x];
    const def = BUILDINGS[typeId];
    if (!def) return { ok: false, reason: 'Construção desconhecida.' };

    const cost = this.getBuildingCost(typeId);
    if (this.money < cost) {
      return { ok: false, reason: `Faltam ${cost - Math.floor(this.money)} 🪙 no fundo comunitário.` };
    }

    if (def.isForestPlant) {
      if (tile.terrain === 'agua' || tile.terrain === 'rocha') {
        return { ok: false, reason: 'Não é possível plantar árvores na água ou rocha.' };
      }
      if (tile.building) return { ok: false, reason: 'Já existe uma construção neste terreno.' };
      if (tile.tree > 0) return { ok: false, reason: 'Já existe mata nativa aqui.' };
      return { ok: true };
    }

    if (def.onWater) {
      if (tile.terrain !== 'agua') return { ok: false, reason: 'A ponte deve ser construída sobre o rio.' };
      if (tile.building) return { ok: false, reason: 'Já existe uma ponte aqui.' };
      return { ok: true };
    }

    if (tile.terrain === 'agua') {
      return { ok: false, reason: 'Não é possível construir sobre a água (use Ponte de Madeira).' };
    }

    if (tile.terrain === 'rocha' && !def.isRoad && typeId !== 'mirante' && typeId !== 'eolica' && typeId !== 'poste_solar') {
      return { ok: false, reason: 'Terreno muito rochoso. Ideal para Mirante ou Catavento!' };
    }

    if (tile.building) {
      if (tile.building.type === 'estrada_terra' && typeId === 'estrada_pedra') {
        return { ok: true, upgrade: true };
      }
      return { ok: false, reason: 'Terreno já ocupado.' };
    }

    if (def.nearWater && !this.isNearWater(x, y)) {
      return { ok: false, reason: 'Precisa ficar exatamente na margem do rio.' };
    }

    return { ok: true };
  }

  build(x, y, typeId) {
    const check = this.canBuild(x, y, typeId);
    if (!check.ok) return check;

    const tile = this.tiles[y][x];
    const def = BUILDINGS[typeId];
    this.money -= this.getBuildingCost(typeId);

    if (def.isForestPlant) {
      tile.tree = Math.random() < 0.65 ? 1 : 2;
      tile.flowers = true;
      this.recomputeAllSynergies();
      this.recomputeWorld();
      const synergy = evaluateNeighborSynergies(this, typeId, x, y);
      return { ok: true, planted: true, synergy };
    }

    tile.tree = 0;
    tile.rock = false;
    tile.building = {
      id: `b_${x}_${y}`,
      type: typeId,
      level: 1,
      builtDay: this.day + (this.year - 1) * 48,
      progress: def.isFarm ? 0.1 : 0,
      familyName: def.housing ? FAMILY_NAMES[Math.floor(Math.random() * FAMILY_NAMES.length)] : null
    };

    this.recomputeAllSynergies();
    this.recomputeWorld();
    this.rebuildAgents();
    return { ok: true, synergy: tile.building.synergy };
  }

  getUpgradeCost(tile) {
    if (!tile?.building) return 0;
    const def = BUILDINGS[tile.building.type];
    if (!def || !def.upgradable || (tile.building.level || 1) >= 2) return 0;
    return Math.round(def.cost * 0.85);
  }

  upgradeBuilding(x, y) {
    if (!this.inBounds(x, y)) return { ok: false, reason: 'Fora do vale.' };
    const tile = this.tiles[y][x];
    if (!tile.building) return { ok: false, reason: 'Nenhuma construção aqui.' };
    const def = BUILDINGS[tile.building.type];
    if (!def?.upgradable) return { ok: false, reason: 'Esta estrutura já está em sua forma ideal.' };
    if ((tile.building.level || 1) >= 2) return { ok: false, reason: 'Já está no Nível 2 (Artesanal).' };
    const cost = this.getUpgradeCost(tile);
    if (this.money < cost) return { ok: false, reason: `Faltam ${cost - Math.floor(this.money)} 🪙.` };

    this.money -= cost;
    tile.building.level = 2;
    this.recomputeAllSynergies();
    this.recomputeWorld();
    this.rebuildAgents();
    this.pushNotification(`⭐ ${def.name} aprimorado para Nível 2!`, 'good');
    return { ok: true, label: def.name };
  }

  demolish(x, y) {
    if (!this.inBounds(x, y)) return { ok: false, reason: 'Fora do vale.' };
    const tile = this.tiles[y][x];
    if (tile.building) {
      const def = BUILDINGS[tile.building.type];
      const refund = Math.round((def?.cost || 0) * 0.45);
      this.money += refund;
      tile.building = null;
      this.recomputeAllSynergies();
      this.recomputeWorld();
      this.rebuildAgents();
      return { ok: true, refund, label: def?.name || 'Estrutura' };
    }
    if (tile.tree > 0) {
      tile.tree = 0;
      this.recomputeAllSynergies();
      this.recomputeWorld();
      return { ok: true, refund: 0, label: 'Árvores removidas' };
    }
    return { ok: false, reason: 'Nada para remover aqui.' };
  }

  recomputeWorld() {
    let totalWaterSup = 0;
    let totalWaterUse = 0;
    let totalEnergySup = 0;
    let totalEnergyUse = 0;
    let cleanEnergySup = 0;
    let housingCap = 0;
    let jobsTotal = 0;
    let storageBonus = 0;
    let treeCount = 0;
    let buildCount = 0;
    let civicCount = 0;
    let hasSchool = false;
    let riverHealthPenaltySum = 0;

    const waterSources = [];
    const energySources = [];
    const beautySources = [];
    const serviceSources = [];
    const riverViolations = [];

    const season = this.getSeason();
    const weather = this.getWeather();

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        t.hasRoad = false;
        t.hasWater = false;
        t.hasEnergy = false;
        t.beauty = t.terrain === 'agua' ? 14 : t.tree > 0 ? 12 : t.elev >= 3 ? 6 : 2;
        t.odor = 0;

        if (t.tree > 0) treeCount++;

        if (t.building) {
          const def = BUILDINGS[t.building.type];
          if (!def) continue;
          if (!t.building.id) t.building.id = `b_${x}_${y}`;
          if (!t.building.synergy) {
            t.building.synergy = evaluateNeighborSynergies(this, t.building.type, x, y, t.building.id);
          }
          const syn = t.building.synergy;
          const lv = t.building.level || 1;
          const lvMod = lv >= 2 ? 1.35 : 1.0;
          buildCount++;

          if (syn.healthPenalty > 0) {
            riverHealthPenaltySum += syn.healthPenalty;
            riverViolations.push({ x, y, pen: syn.healthPenalty });
          }

          if (def.id === 'escola') hasSchool = true;
          if (def.housing) housingCap += Math.round(def.housing * (lv >= 2 ? 1.25 : 1));
          if (def.jobs) jobsTotal += def.jobs;
          if (def.storageBonus) storageBonus += Math.round(def.storageBonus * lvMod);
          if (def.waterUse) totalWaterUse += def.waterUse;
          if (def.energyUse) totalEnergyUse += def.energyUse;
          if (def.education || def.health) civicCount++;

          if (def.waterSupply) {
            totalWaterSup += Math.round(def.waterSupply * lvMod);
            waterSources.push({ x, y, r: (def.radius || 5) + (lv >= 2 ? 1 : 0) });
          }
          if (def.energySupply) {
            let e = def.energySupply * lvMod;
            if (def.highlandBonus && t.elev >= 3) e *= 1.4;
            if (def.id === 'solar') e *= (season.id === 'verao' ? 1.2 : season.id === 'inverno' ? 0.8 : 1) * weather.solarMod;
            e = Math.round(e);
            totalEnergySup += e;
            if (def.cleanEnergy) cleanEnergySup += e;
            energySources.push({ x, y, r: (def.radius || 6) + (lv >= 2 ? 1 : 0) });
          }
          if (def.beauty) {
            beautySources.push({ x, y, val: def.beauty * (lv >= 2 ? 1.25 : 1), r: def.radius || 3 });
          }
          if (def.community || def.health || def.education || def.sanitation || def.isMarket) {
            serviceSources.push({
              x,
              y,
              def,
              lv,
              r: (def.radius || 6) + (lv >= 2 ? 1 : 0),
              commMult: def.id === 'praca' ? 1 + (syn.positiveBonus || 0) : 1,
              healthMult: Math.max(0.5, 1 - (syn.healthPenalty || 0))
            });
          }
        }
      }
    }

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        if (t.building && BUILDINGS[t.building.type]?.isRoad) {
          t.hasRoad = true;
        } else {
          t.hasRoad = this.hasAdjacentRoad(x, y);
        }
      }
    }

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];

        for (const s of waterSources) {
          if (Math.hypot(x - s.x, y - s.y) <= s.r) {
            t.hasWater = true;
            break;
          }
        }
        if (!t.hasWater && t.terrain !== 'agua' && this.isNearWater(x, y)) {
          t.hasWater = true;
        }

        for (const s of energySources) {
          if (Math.hypot(x - s.x, y - s.y) <= s.r) {
            t.hasEnergy = true;
            break;
          }
        }

        let bSum = t.beauty;
        for (const s of beautySources) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d <= s.r) bSum += s.val * (1 - d / (s.r + 1));
        }
        for (const [dx, dy] of DIRS) {
          const nt = this.tiles[y + dy]?.[x + dx];
          if (nt) {
            if (nt.tree > 0) bSum += 4;
            if (nt.terrain === 'agua') bSum += 5;
          }
        }
        t.beauty = Math.max(0, Math.min(100, Math.round(bSum * 2.2)));
      }
    }

    let houseScoreSum = 0;
    let houseCount = 0;
    let healthCov = 0;
    let commCov = 0;
    let eduCov = 0;
    let sanitCov = 0;
    let marketCov = 0;

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        const b = t.building;
        if (!b) {
          t.qolLocal = Math.min(100, Math.round(t.beauty * 0.8 + (t.hasWater ? 10 : 0) + (t.hasEnergy ? 10 : 0)));
          continue;
        }
        const def = BUILDINGS[b.type];
        const syn = b.synergy || { positiveBonus: 0, comfortPenalty: 0, healthPenalty: 0 };
        if (syn.comfortPenalty > 0) {
          t.odor = Math.round(syn.comfortPenalty * 100);
        }

        if (!def?.housing) {
          const tourBoost = def?.id === 'pousada' ? Math.round((syn.positiveBonus - syn.comfortPenalty) * 30) : 0;
          t.qolLocal = Math.max(10, Math.min(100, Math.round(50 + t.beauty * 0.4 + (t.hasRoad ? 10 : -15) + tourBoost)));
          continue;
        }

        houseCount++;
        const lvBonus = (b.level || 1) >= 2 ? 7 : 0;
        let hScore = def.comfort * 0.45 + lvBonus;
        if (t.hasRoad) hScore += 14; else hScore -= 18;
        if (t.hasWater) hScore += 16; else hScore -= 16;
        if (t.hasEnergy) hScore += 12; else hScore -= 10;
        hScore += Math.min(16, t.beauty * 0.22);
        // Penalidade unificada de Odor Rural / Barreira Verde (-15% ou -7% no conforto)
        hScore -= def.comfort * (syn.comfortPenalty || 0);

        let localHealth = 0;
        let localComm = 0;
        let localEdu = 0;
        let localSanit = 0;
        let localMarket = 0;

        for (const s of serviceSources) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d <= s.r) {
            if (s.def.health) localHealth = Math.max(localHealth, s.healthMult);
            if (s.def.community) localComm = Math.max(localComm, s.commMult);
            if (s.def.education) localEdu = Math.max(localEdu, 1);
            if (s.def.sanitation) localSanit = Math.max(localSanit, s.healthMult);
            if (s.def.isMarket) localMarket = Math.max(localMarket, 1);
          }
        }

        for (const rv of riverViolations) {
          if (Math.hypot(x - rv.x, y - rv.y) <= 5) {
            localHealth *= Math.max(0.6, 1 - rv.pen);
          }
        }

        healthCov += localHealth;
        commCov += localComm;
        eduCov += localEdu;
        sanitCov += localSanit;
        marketCov += localMarket;

        hScore += localComm * 6 + localHealth * 5 + localMarket * 5;
        t.qolLocal = Math.max(10, Math.min(100, Math.round(hScore)));
        houseScoreSum += t.qolLocal;
      }
    }

    this.housingCap = housingCap;
    this.jobsTotal = jobsTotal;
    this.jobsFilled = Math.min(jobsTotal, Math.round(this.population * 0.72));
    this.storageCap = 240 + storageBonus;
    this.waterProduced = totalWaterSup;
    this.waterNeeded = Math.max(1, Math.round(totalWaterUse * season.waterMod * weather.waterMod));
    this.energyProduced = totalEnergySup;
    this.energyNeeded = Math.max(1, Math.round(totalEnergyUse * season.energyMod));
    this.cleanEnergyRatio = totalEnergySup > 0 ? cleanEnergySup / totalEnergySup : 1;
    this.hasSchool = hasSchool;

    const clamp = (v) => Math.max(5, Math.min(100, Math.round(v)));

    const moradia = (houseCount > 0 ? houseScoreSum / houseCount : 55) + (this.hasPolicy('jornada_justa') ? 6 : 0);

    const availableFoods = FOOD_KEYS.filter((k) => (this.inventory[k] || 0) >= 2).length;
    const totalFood = FOOD_KEYS.reduce((acc, k) => acc + (this.inventory[k] || 0), 0);
    const foodDays = this.population > 0 ? totalFood / Math.max(1, this.population * 0.35) : 10;
    const varietyScore = Math.min(62, availableFoods * 9.2);
    const stockScore = Math.min(30, foodDays * 3.2);
    const marketBonus = houseCount > 0 ? (marketCov / houseCount) * 12 : 0;
    const alimentacao = varietyScore + stockScore + marketBonus + (this.hasPolicy('feira_solidaria') ? 12 : 0);

    const waterRatio = Math.min(1, this.waterProduced / this.waterNeeded);
    const healthRatio = houseCount > 0 ? healthCov / houseCount : 0;
    const sanitRatio = houseCount > 0 ? sanitCov / houseCount : 0;
    const riverHealthFactor = Math.max(0.55, 1 - riverHealthPenaltySum);
    const saude = 26 + (waterRatio * 28 + healthRatio * 28 + sanitRatio * 18) * riverHealthFactor +
      (this.hasPolicy('agroecologia') ? 8 : 0);

    const commRatio = houseCount > 0 ? Math.min(1.5, commCov / houseCount) : 0;
    const eduRatio = houseCount > 0 ? eduCov / houseCount : 0;
    const comunidade = 24 + commRatio * 36 + eduRatio * 28 + Math.min(12, civicCount * 4) +
      this.moraleEventBoost * 0.5 + (this.hasPolicy('feira_solidaria') ? 10 : 0);

    const treeRatio = Math.min(1, treeCount / 115);
    const sprawlPenalty = Math.max(0, (buildCount - 78) * 0.45);
    const natureza = 32 + treeRatio * 58 + this.ecoEventBonus - sprawlPenalty +
      (this.hasPolicy('agroecologia') ? 10 : 0) + (this.hasPolicy('mata_protegida') ? 12 : 0);

    const workforce = Math.max(1, Math.round(this.population * 0.72));
    const empRatio = Math.min(1, this.jobsTotal / workforce);
    const overworkPenalty = this.jobsTotal > workforce * 1.65 ? Math.min(18, (this.jobsTotal - workforce * 1.65) * 1.4) : 0;
    const trabalho = 35 + empRatio * 55 + eduRatio * 10 - overworkPenalty + (this.hasPolicy('jornada_justa') ? 12 : 0);

    const energyRatio = Math.min(1, this.energyProduced / this.energyNeeded);
    const financeHealth = this.money >= 200 ? 15 : this.money >= 0 ? 8 : -15;
    const sustentabilidade = 22 + energyRatio * 34 + this.cleanEnergyRatio * 20 + sanitRatio * 14 + financeHealth;

    this.pillars = {
      moradia: clamp(moradia),
      alimentacao: clamp(alimentacao),
      saude: clamp(saude),
      comunidade: clamp(comunidade),
      natureza: clamp(natureza),
      trabalho: clamp(trabalho),
      sustentabilidade: clamp(sustentabilidade)
    };

    const avg =
      this.pillars.moradia * 0.16 +
      this.pillars.alimentacao * 0.18 +
      this.pillars.saude * 0.15 +
      this.pillars.comunidade * 0.14 +
      this.pillars.natureza * 0.15 +
      this.pillars.trabalho * 0.11 +
      this.pillars.sustentabilidade * 0.11;

    this.qol = clamp(avg + this.moraleEventBoost * 0.35);
    this.availableFoodTypes = availableFoods;
    this.civicCount = civicCount;
    this.treeCount = treeCount;
  }

  getAdvisorTip() {
    if (this.energyProduced < this.energyNeeded) {
      return '⚡ Sua comunidade precisa de energia limpa! Construa uma Roda d\'Água no rio, Painel Solar ou Catavento.';
    }
    if (this.waterProduced < this.waterNeeded) {
      return '💧 O abastecimento de água está apertado. Instale outro Poço & Caixa d\'Água ou aprimore o existente.';
    }
    if (this.pillars.comunidade < 55) {
      return '⛲ Construa uma Praça com Coreto, Feira ou Escola Rural para aproximar os vizinhos.';
    }
    if (this.pillars.saude < 62) {
      return '🏥 Um Posto de Saúde ou Biodigestor elevará muito a Saúde e o Saneamento do vale.';
    }
    if (this.availableFoodTypes < 5) {
      return '🧺 Diversifique a mesa! Combine Horta, Pomar, Galinheiro, Pasto de Vacas, Moinho e Queijaria.';
    }
    if (this.seasonIndex === 2 && this.day >= 7) {
      return '❄️ O inverno está chegando! Garanta um Paiol Comunitário e uma Estufa de Inverno.';
    }
    if (this.pillars.natureza < 75) {
      return '🌲 Plante Bosques Nativos nas encostas para preservar o rio e elevar a beleza do vale.';
    }
    return '🌿 Excelente equilíbrio! Aprimore construções para Nível 2 e cumpra Encomendas da Feira Regional.';
  }

  rebuildAgents() {
    const roadTiles = [];
    const houseTiles = [];
    const animalList = [];

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const b = this.tiles[y][x].building;
        if (!b) continue;
        const def = BUILDINGS[b.type];
        if (!def) continue;
        if (def.isRoad) roadTiles.push({ x, y });
        if (def.housing) houseTiles.push({ x, y, familyName: b.familyName || 'Oliveira' });
        if (def.animalType) {
          const count = def.animalType === 'chicken' ? 4 : def.animalType === 'horse' ? 2 : 3;
          for (let i = 0; i < count; i++) {
            animalList.push({
              tx: x,
              ty: y,
              type: def.animalType,
              ox: (Math.random() - 0.5) * 0.55,
              oy: (Math.random() - 0.5) * 0.55,
              vx: (Math.random() - 0.5) * 0.18,
              vy: (Math.random() - 0.5) * 0.18,
              phase: Math.random() * Math.PI * 2
            });
          }
        }
      }
    }
    this.animals = animalList;

    const desiredCitizens = Math.min(30, Math.max(4, Math.round(this.population * 0.5)));
    while (this.citizens.length < desiredCitizens && roadTiles.length > 0) {
      const start = roadTiles[Math.floor(Math.random() * roadTiles.length)];
      const house = houseTiles[Math.floor(Math.random() * Math.max(1, houseTiles.length))];
      const colors = ['#d9534f', '#3b82f6', '#e09f3e', '#8b5cf6', '#10b981', '#ec4899'];
      this.citizens.push({
        x: start.x + 0.5,
        y: start.y + 0.5,
        tx: start.x,
        ty: start.y,
        targetX: start.x,
        targetY: start.y,
        speed: 0.9 + Math.random() * 0.55,
        shirt: colors[Math.floor(Math.random() * colors.length)],
        familyName: house ? house.familyName : 'Nogueira',
        phase: Math.random() * Math.PI * 2
      });
    }
    if (this.citizens.length > desiredCitizens) this.citizens.length = desiredCitizens;

    // Carroças rurais circulando nas estradas
    const desiredCarts = Math.min(5, Math.floor(roadTiles.length / 8));
    while (this.carts.length < desiredCarts && roadTiles.length > 2) {
      const start = roadTiles[Math.floor(Math.random() * roadTiles.length)];
      this.carts.push({
        x: start.x + 0.5,
        y: start.y + 0.5,
        tx: start.x,
        ty: start.y,
        targetX: start.x,
        targetY: start.y,
        prevX: start.x,
        prevY: start.y,
        speed: 1.55,
        cargoColor: ['#eab308', '#22c55e', '#f97316', '#f8fafc'][Math.floor(Math.random() * 4)]
      });
    }
    if (this.carts.length > desiredCarts) this.carts.length = desiredCarts;
  }

  step(dt) {
    if (this.speed === 0 || this.activeEvent) return;

    const scaledDt = dt * this.speed;
    const dayFraction = scaledDt / 9.0;
    this.timeOfDay += dayFraction;
    this.dayAccum += dayFraction;

    this.updateRoadWalkers(this.citizens, scaledDt, false);
    this.updateRoadWalkers(this.carts, scaledDt, true);
    this.updateAnimals(scaledDt);

    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.advanceDay();
    }
  }

  updateRoadWalkers(list, dt, avoidBacktrack) {
    for (const c of list) {
      if (c.phase !== undefined) c.phase += dt * 7;
      const dx = c.targetX + 0.5 - c.x;
      const dy = c.targetY + 0.5 - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.08) {
        const oldX = c.tx;
        const oldY = c.ty;
        c.tx = c.targetX;
        c.ty = c.targetY;
        const neighbors = [];
        for (const [ox, oy] of DIRS) {
          const nx = c.tx + ox;
          const ny = c.ty + oy;
          if (this.inBounds(nx, ny)) {
            const b = this.tiles[ny][nx].building;
            if (b && BUILDINGS[b.type]?.isRoad) {
              neighbors.push({ x: nx, y: ny });
            }
          }
        }
        if (neighbors.length > 0) {
          let pool = neighbors;
          if (avoidBacktrack && neighbors.length > 1) {
            const forward = neighbors.filter((n) => !(n.x === c.prevX && n.y === c.prevY));
            if (forward.length > 0) pool = forward;
          }
          c.prevX = oldX;
          c.prevY = oldY;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          c.targetX = pick.x;
          c.targetY = pick.y;
        }
      } else {
        const step = Math.min(dist, c.speed * dt);
        c.x += (dx / dist) * step;
        c.y += (dy / dist) * step;
      }
    }
  }

  updateAnimals(dt) {
    for (const a of this.animals) {
      a.phase += dt * 3;
      a.ox += a.vx * dt;
      a.oy += a.vy * dt;
      if (Math.abs(a.ox) > 0.32) a.vx *= -1;
      if (Math.abs(a.oy) > 0.32) a.vy *= -1;
      if (Math.random() < dt * 0.4) {
        a.vx = (Math.random() - 0.5) * 0.22;
        a.vy = (Math.random() - 0.5) * 0.22;
      }
    }
  }

  rollNextWeather(seasonIdx) {
    const r = Math.random();
    if (seasonIdx === 0) return r < 0.45 ? 'ensolarado' : r < 0.72 ? 'chuva' : 'nublado';
    if (seasonIdx === 1) return r < 0.62 ? 'ensolarado' : r < 0.85 ? 'nublado' : 'chuva';
    if (seasonIdx === 2) return r < 0.38 ? 'ensolarado' : r < 0.65 ? 'nublado' : r < 0.85 ? 'neblina' : 'chuva';
    return r < 0.3 ? 'ensolarado' : r < 0.6 ? 'neblina' : r < 0.82 ? 'nublado' : 'chuva';
  }

  advanceDay() {
    this.day++;
    if (this.day > DAYS_PER_SEASON) {
      this.day = 1;
      this.seasonIndex = (this.seasonIndex + 1) % 4;
      if (this.seasonIndex === 0) this.year++;
      const s = this.getSeason();
      this.pushNotification(`${s.icon} Chegou a estação: ${s.name} (Ano ${this.year})!`, 'info');
      this.addChronicle(`Início da estação ${s.name}.`);
    }

    // Atualizar clima
    this.weather = this.nextWeather;
    this.nextWeather = this.rollNextWeather(this.seasonIndex);

    if (this.cropBuffDays > 0) this.cropBuffDays--;
    if (this.moraleEventBoost > 0) this.moraleEventBoost = Math.max(0, this.moraleEventBoost - 0.4);
    if (this.moraleEventBoost < 0) this.moraleEventBoost = Math.min(0, this.moraleEventBoost + 0.5);

    const season = this.getSeason();
    const weather = this.getWeather();
    const eduMod = 1 + (this.pillars.comunidade / 100) * 0.15;
    const laborMod = (this.jobsTotal > 0 ? Math.min(1, Math.max(0.45, this.jobsFilled / this.jobsTotal)) : 1) *
      (this.hasPolicy('jornada_justa') ? 0.92 : 1.0);

    let dailyUpkeep = 0;
    let familyIncome = 0;
    let tourismIncome = 0;
    let exportIncome = 0;
    let foodProducedToday = 0;
    let hasMarket = false;

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        const b = t.building;
        if (!b) continue;
        const def = BUILDINGS[b.type];
        if (!def) continue;
        const lv = b.level || 1;
        const lvMod = lv >= 2 ? 1.35 : 1.0;

        dailyUpkeep += def.upkeep || 0;
        if (def.isMarket) hasMarket = true;

        if (def.tourism && t.hasRoad) {
          const tourPol = this.hasPolicy('turismo_suave') && this.qol >= 75 ? 1.35 : 1.0;
          const mistBonus = weather.id === 'neblina' ? 1.15 : 1.0;
          const syn = b.synergy || { positiveBonus: 0, comfortPenalty: 0 };
          const synTourMod = Math.max(0.3, 1 + (syn.positiveBonus || 0) - (syn.comfortPenalty || 0));
          tourismIncome += Math.round((this.qol * 0.42 + t.beauty * 0.25) * lvMod * tourPol * mistBonus * synTourMod);
        }

        if (def.housing && t.hasRoad) {
          familyIncome += Math.round(def.housing * (1.5 + this.qol / 85) * (lv >= 2 ? 1.2 : 1));
        }

        if (def.produces) {
          const needsRoadOk = !def.needsRoad || t.hasRoad;
          const waterOk = !def.waterUse || t.hasWater || weather.id === 'chuva';
          const energyOk = !def.energyUse || t.hasEnergy;
          if (!needsRoadOk) continue;

          const syn = b.synergy || { positiveBonus: 0, hasForestShelter: false };
          const synProdMod = 1 + (syn.positiveBonus || 0);

          let mult = laborMod * eduMod * lvMod * synProdMod;
          if (!waterOk) mult *= 0.45;
          if (!energyOk) mult *= 0.55;
          if (def.isCraft && this.hasPolicy('escola_oficios') && this.hasSchool) mult *= 1.25;

          if (def.isFarm) {
            const seasonBase = season.id === 'inverno' && syn.hasForestShelter
              ? Math.max(season.cropMod, 0.38)
              : season.cropMod;
            const sMod = def.allSeason ? 1.0 : seasonBase * weather.cropMod;
            const fertMod = 0.72 + (t.fertility / 100) * 0.55;
            const highMod = def.highlandBonus && t.elev >= 3 ? 1.4 : 1.0;
            const buffMod = this.cropBuffDays > 0 ? 1.25 : 1.0;
            const aduboMod = def.fertilizerBonus && this.inventory.adubo >= 0.4 ? 1.18 : 1.0;
            if (aduboMod > 1) this.inventory.adubo = Math.max(0, this.inventory.adubo - 0.35);
            mult *= sMod * fertMod * highMod * buffMod * aduboMod;

            b.progress = ((b.progress || 0) + 0.22 * sMod) % 1;
          } else if (def.highlandBonus && t.elev >= 3) {
            mult *= 1.3;
          }

          let canProcess = true;
          if (def.consumes) {
            for (const [res, amt] of Object.entries(def.consumes)) {
              if ((this.inventory[res] || 0) < amt * 0.5) {
                canProcess = false;
                break;
              }
            }
            if (canProcess) {
              for (const [res, amt] of Object.entries(def.consumes)) {
                this.inventory[res] = Math.max(0, (this.inventory[res] || 0) - amt * mult);
              }
            } else {
              mult *= 0.15;
            }
          }

          for (const [res, baseAmt] of Object.entries(def.produces)) {
            const gain = baseAmt * mult;
            this.inventory[res] = (this.inventory[res] || 0) + gain;
            if (RESOURCE_META[res]?.food) foodProducedToday += gain;
          }
        }
      }
    }

    // Consumo de alimentos pela população
    let foodNeeded = this.population * 0.34;
    const available = FOOD_KEYS.filter((k) => (this.inventory[k] || 0) > 0.2);
    if (available.length > 0) {
      const share = foodNeeded / available.length;
      for (const k of available) {
        const take = Math.min(this.inventory[k], share);
        this.inventory[k] -= take;
        foodNeeded -= take;
      }
      if (foodNeeded > 0.05) {
        for (const k of FOOD_KEYS) {
          if (foodNeeded <= 0) break;
          const take = Math.min(this.inventory[k] || 0, foodNeeded);
          this.inventory[k] = Math.max(0, (this.inventory[k] || 0) - take);
          foodNeeded -= take;
        }
      }
    }

    // Venda de excedentes
    const exportBonus = (hasMarket ? 1.25 : 0.85) * (this.hasPolicy('agroecologia') ? 1.15 : 1.0);
    for (const [key, meta] of Object.entries(RESOURCE_META)) {
      const qty = this.inventory[key] || 0;
      const reserveForOrder = this.activeOrder && this.activeOrder.resource === key ? this.activeOrder.qty : 0;
      if (!meta.food && key !== 'adubo' && qty > reserveForOrder + 2) {
        const sell = Math.floor(qty - reserveForOrder);
        this.inventory[key] -= sell;
        exportIncome += Math.round(sell * meta.price * exportBonus);
      } else if (meta.food) {
        const safeReserve = Math.max(14, Math.round(this.population * 0.65), reserveForOrder);
        if (qty > safeReserve + 8) {
          const excess = Math.floor((qty - safeReserve) * 0.45);
          this.inventory[key] -= excess;
          exportIncome += Math.round(excess * meta.price * 0.75 * exportBonus);
        }
      }
    }

    const totalStored = Object.values(this.inventory).reduce((a, b) => a + b, 0);
    if (totalStored > this.storageCap) {
      const factor = this.storageCap / totalStored;
      for (const k of Object.keys(this.inventory)) this.inventory[k] *= factor;
    }

    const policyUpkeep = this.activePolicies.reduce((acc, id) => {
      const p = POLICIES.find((x) => x.id === id);
      return acc + (p?.upkeep || 0);
    }, 0);

    const dailyIncome = familyIncome + tourismIncome + exportIncome;
    const totalOut = dailyUpkeep + policyUpkeep;

    this.budgetBreakdown = {
      families: familyIncome,
      exports: exportIncome,
      tourism: tourismIncome,
      upkeep: dailyUpkeep,
      policies: policyUpkeep
    };
    this.lastDailyIncome = dailyIncome;
    this.lastDailyUpkeep = totalOut;
    this.lastDailyFoodNet = Math.round((foodProducedToday - this.population * 0.34) * 10) / 10;
    this.money = Math.max(-200, this.money + dailyIncome - totalOut);

    if (this.population < this.housingCap && this.qol >= 52) {
      const arrival = this.qol >= 78 ? 2 : 1;
      this.population = Math.min(this.housingCap, this.population + arrival);
      this.rebuildAgents();
    } else if (this.population > this.housingCap) {
      this.population = this.housingCap;
      this.rebuildAgents();
    } else if (this.qol < 35 && this.population > 4 && Math.random() < 0.35) {
      this.population--;
      this.pushNotification('😟 Uma família deixou o vale por baixa qualidade de vida.', 'warn');
      this.rebuildAgents();
    }

    this.recomputeWorld();
    this.qolHistory.push(this.qol);
    if (this.qolHistory.length > 36) this.qolHistory.shift();

    this.checkMilestones();

    const totalDays = (this.year - 1) * 48 + this.seasonIndex * DAYS_PER_SEASON + this.day;
    if (totalDays >= this.nextEventDay && !this.activeEvent) {
      this.triggerRandomEvent();
      this.nextEventDay = totalDays + 14 + Math.floor(Math.random() * 8);
    }
  }

  checkMilestones() {
    for (const m of MILESTONES) {
      if (this.achievedMilestones.includes(m.level)) continue;
      const r = m.req;
      const minPillar = Math.min(...Object.values(this.pillars));
      const ok =
        this.population >= (r.pop || 0) &&
        this.qol >= (r.qol || 0) &&
        this.availableFoodTypes >= (r.foods || 0) &&
        (!r.civic || this.civicCount >= r.civic) &&
        (!r.clean || this.cleanEnergyRatio >= 0.99) &&
        (!r.minPillar || minPillar >= r.minPillar);

      if (ok) {
        this.achievedMilestones.push(m.level);
        this.milestoneLevel = Math.max(this.milestoneLevel, m.level);
        if (m.reward) this.money += m.reward;
        this.pushNotification(`🏆 Marco alcançado: ${m.title}! (+${m.reward || 0} 🪙)`, 'good');
        this.addChronicle(`Reconhecimento conquistado: ${m.title}!`);
      }
    }
  }

  triggerRandomEvent() {
    const pool = COMMUNITY_EVENTS.filter((e) => !this.usedEvents.includes(e.id));
    const list = pool.length > 0 ? pool : COMMUNITY_EVENTS;
    const ev = list[Math.floor(Math.random() * list.length)];
    this.usedEvents.push(ev.id);
    if (this.usedEvents.length >= COMMUNITY_EVENTS.length) this.usedEvents = [];
    this.activeEvent = ev;
  }

  resolveEvent(choiceIdx) {
    if (!this.activeEvent) return null;
    const choice = this.activeEvent.choices[choiceIdx];
    if (!choice) return null;
    if (choice.cost > 0 && this.money < choice.cost) {
      return { ok: false, reason: 'Recursos insuficientes no fundo comunitário.' };
    }
    this.money -= choice.cost;
    const ef = choice.effect || {};
    if (ef.moraleBoost) this.moraleEventBoost += ef.moraleBoost;
    if (ef.ecoBonus) this.ecoEventBonus += ef.ecoBonus;
    if (ef.cropBuffDays) this.cropBuffDays += ef.cropBuffDays;
    if (ef.moneyBonus) this.money += ef.moneyBonus;
    if (ef.addFood) {
      for (const [k, v] of Object.entries(ef.addFood)) {
        this.inventory[k] = (this.inventory[k] || 0) + v;
      }
    }
    if (ef.plantTrees) {
      let planted = 0;
      for (let tries = 0; tries < 80 && planted < ef.plantTrees; tries++) {
        const rx = Math.floor(Math.random() * GRID_SIZE);
        const ry = Math.floor(Math.random() * GRID_SIZE);
        const t = this.tiles[ry][rx];
        if (!t.building && t.tree === 0 && t.terrain !== 'agua' && t.terrain !== 'rocha') {
          t.tree = Math.random() < 0.5 ? 1 : 2;
          planted++;
        }
      }
      if (planted > 0) this.recomputeAllSynergies();
    }

    const evTitle = this.activeEvent.title;
    const msg = choice.msg;
    this.activeEvent = null;
    this.recomputeWorld();
    this.pushNotification(msg, 'good');
    this.addChronicle(`${evTitle}: ${choice.label}`);
    return { ok: true, msg };
  }

  getTileThought(tile) {
    if (tile.qolLocal >= 78) {
      return CITIZEN_THOUGHTS.happy[(tile.x * 7 + tile.y * 3) % CITIZEN_THOUGHTS.happy.length];
    }
    if (tile.qolLocal >= 55) {
      return CITIZEN_THOUGHTS.ok[(tile.x * 5 + tile.y) % CITIZEN_THOUGHTS.ok.length];
    }
    return CITIZEN_THOUGHTS.unhappy[(tile.x + tile.y * 5) % CITIZEN_THOUGHTS.unhappy.length];
  }

  serialize() {
    const compactTiles = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        compactTiles.push([
          t.elev,
          t.terrain,
          t.fertility,
          t.tree,
          t.rock ? 1 : 0,
          t.flowers ? 1 : 0,
          t.building
            ? [t.building.type, t.building.builtDay || 1, Math.round((t.building.progress || 0) * 100), t.building.familyName || '', t.building.level || 1]
            : null
        ]);
      }
    }

    return {
      v: 2,
      updatedAt: Date.now(),
      presetId: this.presetId,
      seed: this.seed,
      villageName: this.villageName,
      money: Math.round(this.money),
      day: this.day,
      seasonIndex: this.seasonIndex,
      year: this.year,
      timeOfDay: Number(this.timeOfDay.toFixed(3)),
      weather: this.weather,
      nextWeather: this.nextWeather,
      population: this.population,
      qol: this.qol,
      milestoneLevel: this.milestoneLevel,
      achievedMilestones: this.achievedMilestones,
      activePolicies: this.activePolicies,
      activeOrder: this.activeOrder,
      ordersCompleted: this.ordersCompleted,
      chronicle: this.chronicle.slice(0, 15),
      inventory: this.inventory,
      qolHistory: this.qolHistory,
      moraleEventBoost: this.moraleEventBoost,
      ecoEventBonus: this.ecoEventBonus,
      cropBuffDays: this.cropBuffDays,
      nextEventDay: this.nextEventDay,
      tiles: compactTiles
    };
  }

  loadFromData(data) {
    if (!data || !Array.isArray(data.tiles) || data.tiles.length !== GRID_SIZE * GRID_SIZE) {
      return false;
    }
    this.presetId = data.presetId || 'araucarias';
    this.seed = data.seed || 104729;
    this.villageName = data.villageName || 'Terra Mansa';
    this.money = Number(data.money ?? 1050);
    this.day = Number(data.day ?? 1);
    this.seasonIndex = Number(data.seasonIndex ?? 0);
    this.year = Number(data.year ?? 1);
    this.timeOfDay = Number(data.timeOfDay ?? 0.32);
    this.weather = data.weather || 'ensolarado';
    this.nextWeather = data.nextWeather || 'nublado';
    this.population = Number(data.population ?? 8);
    this.milestoneLevel = Number(data.milestoneLevel ?? 1);
    this.achievedMilestones = Array.isArray(data.achievedMilestones) ? data.achievedMilestones : [1];
    this.activePolicies = Array.isArray(data.activePolicies) ? data.activePolicies : [];
    this.activeOrder = data.activeOrder || this.createOrder(0);
    this.ordersCompleted = Number(data.ordersCompleted ?? 0);
    this.chronicle = Array.isArray(data.chronicle) ? data.chronicle : [];
    this.inventory = { ...this.inventory, ...(data.inventory || {}) };
    this.qolHistory = Array.isArray(data.qolHistory) ? data.qolHistory : [72];
    this.moraleEventBoost = Number(data.moraleEventBoost ?? 0);
    this.ecoEventBonus = Number(data.ecoEventBonus ?? 0);
    this.cropBuffDays = Number(data.cropBuffDays ?? 0);
    this.nextEventDay = Number(data.nextEventDay ?? 12);
    this.activeEvent = null;

    this.tiles = [];
    let i = 0;
    for (let y = 0; y < GRID_SIZE; y++) {
      const row = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        const c = data.tiles[i++];
        const bRaw = c[6];
        row.push({
          x,
          y,
          elev: c[0],
          terrain: c[1],
          fertility: c[2],
          tree: c[3],
          rock: !!c[4],
          flowers: !!c[5],
          building: bRaw
            ? {
                id: `b_${x}_${y}`,
                type: bRaw[0],
                builtDay: bRaw[1],
                progress: (bRaw[2] || 0) / 100,
                familyName: bRaw[3] || null,
                level: bRaw[4] || 1
              }
            : null,
          hasRoad: false,
          hasWater: false,
          hasEnergy: false,
          beauty: 0,
          odor: 0,
          qolLocal: 0
        });
      }
      this.tiles.push(row);
    }

    this.recomputeAllSynergies();
    this.recomputeWorld();
    this.rebuildAgents();
    return true;
  }

  saveLocal() {
    const payload = this.serialize();
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch { /* noop */ }
    return payload;
  }

  async saveCloud(payload) {
    try {
      const data = payload || this.serialize();
      await fetch('/api/saves', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: 'terra-mansa',
          updatedAt: data.updatedAt,
          data
        })
      });
    } catch { /* noop */ }
  }

  async loadCloudOrLocal() {
    let local = null;
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) local = JSON.parse(raw);
    } catch {
      local = null;
    }

    let remote = null;
    try {
      const res = await fetch('/api/saves?game=terra-mansa', { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) {
          remote = { ...json.data, updatedAt: json.updatedAt || json.data.updatedAt || 0 };
        }
      }
    } catch {
      remote = null;
    }

    const best =
      remote && (!local || (remote.updatedAt || 0) >= (local.updatedAt || 0))
        ? remote
        : local;

    if (best && this.loadFromData(best)) return true;
    return false;
  }
}
