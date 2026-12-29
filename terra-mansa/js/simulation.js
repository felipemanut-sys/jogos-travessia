/* ============================================================================
   TERRA MANSA — Motor de Simulação Rural, Agropecuária e Qualidade de Vida
   ============================================================================ */

import {
  GRID_SIZE,
  DAYS_PER_SEASON,
  SEASONS,
  BUILDINGS,
  RESOURCE_META,
  FOOD_KEYS,
  MILESTONES,
  COMMUNITY_EVENTS,
  FAMILY_NAMES,
  CITIZEN_THOUGHTS
} from './data.js';
import { generateValleyMap } from './mapgen.js';

export const SAVE_STORAGE_KEY = 'terra_mansa_save_v1';

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
];

export class TerraMansaSimulation {
  constructor() {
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

    this.money = 980;
    this.day = 1;
    this.seasonIndex = 0; // 0 primavera, 1 verao, 2 outono, 3 inverno
    this.year = 1;
    this.timeOfDay = 0.32; // 0..1 (0.25 amanhecer, 0.5 meio-dia, 0.78 por do sol)
    this.speed = 1; // 0 pausado, 1 normal, 2 rapido, 3 muito rapido
    this.dayAccum = 0;

    this.inventory = {
      graos: 18,
      hortalicas: 22,
      frutas: 8,
      ovos: 6,
      leite: 4,
      mel: 0,
      peixe: 0,
      pao: 6,
      queijo: 0,
      cafe: 0,
      la: 0,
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
    this.nextEventDay = 9;
    this.usedEvents = [];

    this.notifications = [];
    this.citizens = [];
    this.animals = [];
    this.carts = [];

    this.assignFamilyNames();
    this.recomputeWorld();
    this.rebuildAgents();
    this.pushNotification('🌄 Bem-vindo a Terra Mansa! Cuide do bem-estar, das lavouras e da natureza.', 'good');
  }

  getSeason() {
    return SEASONS[this.seasonIndex];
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

  canBuild(x, y, typeId) {
    if (!this.inBounds(x, y)) return { ok: false, reason: 'Fora do vale.' };
    const tile = this.tiles[y][x];
    const def = BUILDINGS[typeId];
    if (!def) return { ok: false, reason: 'Construção desconhecida.' };

    if (this.money < def.cost) {
      return { ok: false, reason: `Faltam ${def.cost - Math.floor(this.money)} 🪙 no fundo comunitário.` };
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

    if (tile.terrain === 'rocha' && !def.isRoad && typeId !== 'mirante' && typeId !== 'eolica') {
      return { ok: false, reason: 'Terreno muito rochoso. Ideal para Mirante ou Catavento!' };
    }

    if (tile.building) {
      // Permitir upgrade de estrada de terra -> pedra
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
    this.money -= def.cost;

    if (def.isForestPlant) {
      tile.tree = Math.random() < 0.65 ? 1 : 2;
      tile.flowers = true;
      this.recomputeWorld();
      return { ok: true, planted: true };
    }

    tile.tree = 0;
    tile.rock = false;
    tile.building = {
      type: typeId,
      builtDay: this.day + (this.year - 1) * 48,
      progress: def.isFarm ? 0.1 : 0,
      familyName: def.housing ? FAMILY_NAMES[Math.floor(Math.random() * FAMILY_NAMES.length)] : null
    };

    this.recomputeWorld();
    this.rebuildAgents();
    return { ok: true };
  }

  demolish(x, y) {
    if (!this.inBounds(x, y)) return { ok: false, reason: 'Fora do vale.' };
    const tile = this.tiles[y][x];
    if (tile.building) {
      const def = BUILDINGS[tile.building.type];
      const refund = Math.round((def?.cost || 0) * 0.45);
      this.money += refund;
      tile.building = null;
      this.recomputeWorld();
      this.rebuildAgents();
      return { ok: true, refund, label: def?.name || 'Estrutura' };
    }
    if (tile.tree > 0) {
      tile.tree = 0;
      this.recomputeWorld();
      return { ok: true, refund: 0, label: 'Árvores removidas' };
    }
    return { ok: false, reason: 'Nada para remover aqui.' };
  }

  recomputeWorld() {
    // 1. Limpar campos derivados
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

    const waterSources = [];
    const energySources = [];
    const beautySources = [];
    const serviceSources = [];
    const odorSources = [];
    const pollinators = [];

    const season = this.getSeason();

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        t.hasRoad = false;
        t.hasWater = false;
        t.hasEnergy = false;
        t.beauty = t.terrain === 'agua' ? 14 : t.tree > 0 ? 12 : t.elev >= 3 ? 6 : 2;
        t.odor = 0;
        t.pollinated = false;

        if (t.tree > 0) treeCount++;

        if (t.building) {
          const def = BUILDINGS[t.building.type];
          if (!def) continue;
          buildCount++;

          if (def.housing) housingCap += def.housing;
          if (def.jobs) jobsTotal += def.jobs;
          if (def.storageBonus) storageBonus += def.storageBonus;
          if (def.waterUse) totalWaterUse += def.waterUse;
          if (def.energyUse) totalEnergyUse += def.energyUse;
          if (def.education || def.health) civicCount++;

          if (def.waterSupply) {
            totalWaterSup += def.waterSupply;
            waterSources.push({ x, y, r: def.radius || 5 });
          }
          if (def.energySupply) {
            let e = def.energySupply;
            if (def.highlandBonus && t.elev >= 3) e = Math.round(e * 1.4);
            if (def.id === 'solar') e = Math.round(e * (season.id === 'verao' ? 1.25 : season.id === 'inverno' ? 0.8 : 1));
            totalEnergySup += e;
            if (def.cleanEnergy) cleanEnergySup += e;
            energySources.push({ x, y, r: def.radius || 6 });
          }
          if (def.beauty) {
            beautySources.push({ x, y, val: def.beauty, r: def.radius || 3 });
          }
          if (def.community || def.health || def.education || def.sanitation || def.isMarket) {
            serviceSources.push({ x, y, def, r: def.radius || 6 });
          }
          if (def.odor) {
            odorSources.push({ x, y, val: def.odor, r: 3 });
          }
          if (def.pollinator) {
            pollinators.push({ x, y, r: def.radius || 3 });
          }
        }
      }
    }

    // 2. Conectividade de estradas a partir da entrada oeste (ou qualquer estrada)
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

    // 3. Propagar raios de água, energia, beleza, polinização e odores
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];

        for (const s of waterSources) {
          if (Math.hypot(x - s.x, y - s.y) <= s.r) {
            t.hasWater = true;
            break;
          }
        }
        // Perto do rio também tem acesso natural para lavouras
        if (!t.hasWater && t.terrain !== 'agua' && this.isNearWater(x, y)) {
          t.hasWater = true;
        }

        for (const s of energySources) {
          if (Math.hypot(x - s.x, y - s.y) <= s.r) {
            t.hasEnergy = true;
            break;
          }
        }

        for (const p of pollinators) {
          if (Math.hypot(x - p.x, y - p.y) <= p.r) {
            t.pollinated = true;
            break;
          }
        }

        let bSum = t.beauty;
        for (const s of beautySources) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d <= s.r) {
            bSum += s.val * (1 - d / (s.r + 1));
          }
        }
        // Bônus de árvores vizinhas (paisagem verde)
        for (const [dx, dy] of DIRS) {
          const nt = this.tiles[y + dy]?.[x + dx];
          if (nt) {
            if (nt.tree > 0) bSum += 4;
            if (nt.terrain === 'agua') bSum += 5;
          }
        }
        t.beauty = Math.max(0, Math.min(100, Math.round(bSum * 2.2)));

        let odor = 0;
        for (const o of odorSources) {
          const d = Math.hypot(x - o.x, y - o.y);
          if (d > 0 && d <= o.r) odor += o.val * (1 - d / (o.r + 0.5));
        }
        t.odor = Math.max(0, Math.round(odor * 10));
      }
    }

    // 4. Calcular qualidade local de cada moradia e os 7 pilares da comunidade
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
        if (!def?.housing) {
          t.qolLocal = Math.min(100, Math.round(50 + t.beauty * 0.4 + (t.hasRoad ? 10 : -15)));
          continue;
        }

        houseCount++;
        let hScore = def.comfort * 0.45;
        if (t.hasRoad) hScore += 14; else hScore -= 18;
        if (t.hasWater) hScore += 16; else hScore -= 16;
        if (t.hasEnergy) hScore += 12; else hScore -= 10;
        hScore += Math.min(16, t.beauty * 0.22);
        hScore -= Math.min(18, t.odor * 1.4);

        let localHealth = 0;
        let localComm = 0;
        let localEdu = 0;
        let localSanit = 0;
        let localMarket = 0;

        for (const s of serviceSources) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d <= s.r) {
            if (s.def.health) localHealth = Math.max(localHealth, 1);
            if (s.def.community) localComm = Math.max(localComm, 1);
            if (s.def.education) localEdu = Math.max(localEdu, 1);
            if (s.def.sanitation) localSanit = Math.max(localSanit, 1);
            if (s.def.isMarket) localMarket = Math.max(localMarket, 1);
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
    this.waterNeeded = Math.max(1, Math.round(totalWaterUse * season.waterMod));
    this.energyProduced = totalEnergySup;
    this.energyNeeded = Math.max(1, Math.round(totalEnergyUse * season.energyMod));
    this.cleanEnergyRatio = totalEnergySup > 0 ? cleanEnergySup / totalEnergySup : 1;

    // 5. Os 7 Pilares da Qualidade de Vida (0..100)
    const clamp = (v) => Math.max(5, Math.min(100, Math.round(v)));

    // Pilar 1: Moradia & Aconchego
    const moradia = houseCount > 0 ? houseScoreSum / houseCount : 55;

    // Pilar 2: Alimentação Fresca & Variada
    const availableFoods = FOOD_KEYS.filter((k) => (this.inventory[k] || 0) >= 2).length;
    const totalFood = FOOD_KEYS.reduce((acc, k) => acc + (this.inventory[k] || 0), 0);
    const foodDays = this.population > 0 ? totalFood / Math.max(1, this.population * 0.35) : 10;
    const varietyScore = Math.min(62, availableFoods * 9.5);
    const stockScore = Math.min(30, foodDays * 3.2);
    const marketBonus = houseCount > 0 ? (marketCov / houseCount) * 12 : 0;
    const alimentacao = varietyScore + stockScore + marketBonus;

    // Pilar 3: Saúde & Saneamento
    const waterRatio = Math.min(1, this.waterProduced / this.waterNeeded);
    const healthRatio = houseCount > 0 ? healthCov / houseCount : 0;
    const sanitRatio = houseCount > 0 ? sanitCov / houseCount : 0;
    const saude = 26 + waterRatio * 28 + healthRatio * 28 + sanitRatio * 18;

    // Pilar 4: Comunidade & Cultura
    const commRatio = houseCount > 0 ? commCov / houseCount : 0;
    const eduRatio = houseCount > 0 ? eduCov / houseCount : 0;
    const comunidade = 24 + commRatio * 36 + eduRatio * 28 + Math.min(12, civicCount * 4) + this.moraleEventBoost * 0.5;

    // Pilar 5: Natureza & Paisagem (penaliza excesso de concreto/desmatamento!)
    const treeRatio = Math.min(1, treeCount / 115);
    const sprawlPenalty = Math.max(0, (buildCount - 75) * 0.45);
    const natureza = 32 + treeRatio * 58 + this.ecoEventBonus - sprawlPenalty;

    // Pilar 6: Trabalho Digno & Equilíbrio
    const workforce = Math.max(1, Math.round(this.population * 0.72));
    const empRatio = Math.min(1, this.jobsTotal / workforce);
    const overworkPenalty = this.jobsTotal > workforce * 1.65 ? Math.min(18, (this.jobsTotal - workforce * 1.65) * 1.4) : 0;
    const trabalho = 35 + empRatio * 55 + eduRatio * 10 - overworkPenalty;

    // Pilar 7: Sustentabilidade & Autonomia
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

  rebuildAgents() {
    // Reconstruir lista de animais nos cercados e moradores nas estradas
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
          const count = def.animalType === 'chicken' ? 4 : 3;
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

    const desiredCitizens = Math.min(28, Math.max(4, Math.round(this.population * 0.5)));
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
    if (this.citizens.length > desiredCitizens) {
      this.citizens.length = desiredCitizens;
    }
  }

  step(dt) {
    if (this.speed === 0 || this.activeEvent) return;

    const scaledDt = dt * this.speed;
    // 1 dia dura ~9 segundos na velocidade 1x
    const dayFraction = scaledDt / 9.0;
    this.timeOfDay += dayFraction;
    this.dayAccum += dayFraction;

    // Atualizar animação dos moradores caminhando pelas estradas
    this.updateCitizens(scaledDt);
    this.updateAnimals(scaledDt);

    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.advanceDay();
    }
  }

  updateCitizens(dt) {
    for (const c of this.citizens) {
      c.phase += dt * 7;
      const dx = c.targetX + 0.5 - c.x;
      const dy = c.targetY + 0.5 - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.08) {
        c.tx = c.targetX;
        c.ty = c.targetY;
        // Escolher próximo tile de estrada vizinho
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
          const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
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

  advanceDay() {
    this.day++;
    if (this.day > DAYS_PER_SEASON) {
      this.day = 1;
      this.seasonIndex = (this.seasonIndex + 1) % 4;
      if (this.seasonIndex === 0) this.year++;
      const s = this.getSeason();
      this.pushNotification(`${s.icon} Chegou a estação: ${s.name} (Ano ${this.year})!`, 'info');
    }

    if (this.cropBuffDays > 0) this.cropBuffDays--;
    if (this.moraleEventBoost > 0) this.moraleEventBoost = Math.max(0, this.moraleEventBoost - 0.4);
    if (this.moraleEventBoost < 0) this.moraleEventBoost = Math.min(0, this.moraleEventBoost + 0.5);

    const season = this.getSeason();
    const eduMod = 1 + (this.pillars.comunidade / 100) * 0.15;
    const laborMod = this.jobsTotal > 0 ? Math.min(1, Math.max(0.45, this.jobsFilled / this.jobsTotal)) : 1;

    let dailyUpkeep = 0;
    let dailyIncome = 0;
    let foodProducedToday = 0;
    let hasMarket = false;

    // 1. Produção diária de lavouras, animais e oficinas
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.tiles[y][x];
        const b = t.building;
        if (!b) continue;
        const def = BUILDINGS[b.type];
        if (!def) continue;

        dailyUpkeep += def.upkeep || 0;
        if (def.isMarket) hasMarket = true;

        // Pousada gera renda proporcional à beleza e qualidade de vida
        if (def.tourism && t.hasRoad && t.hasWater) {
          dailyIncome += Math.round((this.qol * 0.42 + t.beauty * 0.25) * (season.id === 'inverno' ? 1.2 : 1.0));
        }

        // Contribuição comunitária das moradias (pequena taxa cooperativa proporcional ao bem-estar)
        if (def.housing && t.hasRoad) {
          dailyIncome += Math.round(def.housing * (1.5 + this.qol / 85));
        }

        // Produção agropecuária / artesanal
        if (def.produces) {
          const needsRoadOk = !def.needsRoad || t.hasRoad;
          const waterOk = !def.waterUse || t.hasWater;
          const energyOk = !def.energyUse || t.hasEnergy;
          if (!needsRoadOk) continue;

          let mult = laborMod * eduMod;
          if (!waterOk) mult *= 0.45;
          if (!energyOk) mult *= 0.55;

          if (def.isFarm) {
            const sMod = def.allSeason ? 1.0 : season.cropMod;
            const fertMod = 0.72 + (t.fertility / 100) * 0.55;
            const highMod = def.highlandBonus && t.elev >= 3 ? 1.4 : 1.0;
            const pollMod = t.pollinated ? 1.25 : 1.0;
            const buffMod = this.cropBuffDays > 0 ? 1.25 : 1.0;
            const aduboMod = def.fertilizerBonus && this.inventory.adubo >= 0.4 ? 1.18 : 1.0;
            if (aduboMod > 1) this.inventory.adubo = Math.max(0, this.inventory.adubo - 0.35);
            mult *= sMod * fertMod * highMod * pollMod * buffMod * aduboMod;

            b.progress = ((b.progress || 0) + 0.22 * sMod) % 1;
          } else if (def.highlandBonus && t.elev >= 3) {
            mult *= 1.3;
          }

          // Verificar insumos (ex: moinho consome grãos, queijaria consome leite)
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

    // 2. Consumo de alimentos pela população (priorizando diversidade!)
    let foodNeeded = this.population * 0.34;
    const available = FOOD_KEYS.filter((k) => (this.inventory[k] || 0) > 0.2);
    if (available.length > 0) {
      const share = foodNeeded / available.length;
      for (const k of available) {
        const take = Math.min(this.inventory[k], share);
        this.inventory[k] -= take;
        foodNeeded -= take;
      }
      // Se ainda faltar, completar com o que sobrar
      if (foodNeeded > 0.05) {
        for (const k of FOOD_KEYS) {
          if (foodNeeded <= 0) break;
          const take = Math.min(this.inventory[k] || 0, foodNeeded);
          this.inventory[k] = Math.max(0, (this.inventory[k] || 0) - take);
          foodNeeded -= take;
        }
      }
    }

    // 3. Venda automática de excedentes (café, lã e alimentos acima do estoque seguro)
    const exportBonus = hasMarket ? 1.25 : 0.85;
    for (const [key, meta] of Object.entries(RESOURCE_META)) {
      const qty = this.inventory[key] || 0;
      if (!meta.food && key !== 'adubo' && qty >= 2) {
        const sell = Math.floor(qty);
        this.inventory[key] -= sell;
        dailyIncome += Math.round(sell * meta.price * exportBonus);
      } else if (meta.food) {
        const safeReserve = Math.max(14, Math.round(this.population * 0.65));
        if (qty > safeReserve + 8) {
          const excess = Math.floor((qty - safeReserve) * 0.45);
          this.inventory[key] -= excess;
          dailyIncome += Math.round(excess * meta.price * 0.75 * exportBonus);
        }
      }
    }

    // Limitar estoque total ao paiol
    const totalStored = Object.values(this.inventory).reduce((a, b) => a + b, 0);
    if (totalStored > this.storageCap) {
      const factor = this.storageCap / totalStored;
      for (const k of Object.keys(this.inventory)) {
        this.inventory[k] *= factor;
      }
    }

    this.lastDailyIncome = dailyIncome;
    this.lastDailyUpkeep = dailyUpkeep;
    this.lastDailyFoodNet = Math.round((foodProducedToday - this.population * 0.34) * 10) / 10;
    this.money = Math.max(-200, this.money + dailyIncome - dailyUpkeep);

    // 4. Crescimento natural e equilibrado da população (atraída pela qualidade de vida!)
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

    // 5. Recalcular IQV e histórico
    this.recomputeWorld();
    this.qolHistory.push(this.qol);
    if (this.qolHistory.length > 30) this.qolHistory.shift();

    // 6. Verificar Marcos do Bem Viver
    this.checkMilestones();

    // 7. Disparar evento comunitário periódico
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
    }

    const msg = choice.msg;
    this.activeEvent = null;
    this.recomputeWorld();
    this.pushNotification(msg, 'good');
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
    // Salvar de forma compacta para caber facilmente no limite de 150KB da nuvem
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
          t.building ? [t.building.type, t.building.builtDay || 1, Math.round((t.building.progress || 0) * 100), t.building.familyName || ''] : null
        ]);
      }
    }

    return {
      v: 1,
      updatedAt: Date.now(),
      presetId: this.presetId,
      seed: this.seed,
      villageName: this.villageName,
      money: Math.round(this.money),
      day: this.day,
      seasonIndex: this.seasonIndex,
      year: this.year,
      timeOfDay: Number(this.timeOfDay.toFixed(3)),
      population: this.population,
      qol: this.qol,
      milestoneLevel: this.milestoneLevel,
      achievedMilestones: this.achievedMilestones,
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
    this.money = Number(data.money ?? 980);
    this.day = Number(data.day ?? 1);
    this.seasonIndex = Number(data.seasonIndex ?? 0);
    this.year = Number(data.year ?? 1);
    this.timeOfDay = Number(data.timeOfDay ?? 0.32);
    this.population = Number(data.population ?? 8);
    this.milestoneLevel = Number(data.milestoneLevel ?? 1);
    this.achievedMilestones = Array.isArray(data.achievedMilestones) ? data.achievedMilestones : [1];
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
          building: bRaw ? { type: bRaw[0], builtDay: bRaw[1], progress: (bRaw[2] || 0) / 100, familyName: bRaw[3] || null } : null,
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

    this.recomputeWorld();
    this.rebuildAgents();
    return true;
  }

  saveLocal() {
    const payload = this.serialize();
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignorar se quota excedida
    }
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
    } catch {
      // modo offline/visitante silencioso
    }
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

    if (best && this.loadFromData(best)) {
      return true;
    }
    return false;
  }
}
