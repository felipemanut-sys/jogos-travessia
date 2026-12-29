/* ============================================================================
   TERRA MANSA — Gerador procedural de vale montanhoso 24x24
   ============================================================================ */

import { GRID_SIZE } from './data.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise2D(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const hash = (ix, iy) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const aa = hash(xi, yi);
  const ba = hash(xi + 1, yi);
  const ab = hash(xi, yi + 1);
  const bb = hash(xi + 1, yi + 1);

  return (aa * (1 - u) + ba * u) * (1 - v) + (ab * (1 - u) + bb * u) * v;
}

export function generateValleyMap(seed = 104729, presetId = 'araucarias') {
  const rand = mulberry32(seed);
  const tiles = [];

  // 1. Traçar o curso do rio da serra (do norte/oeste para sul/leste)
  const riverMask = new Set();
  const riverCenterX = [];
  const amp = presetId === 'riacho' ? 4.4 : presetId === 'ipes' ? 2.8 : 3.2;
  const phase = rand() * Math.PI * 2;
  const baseCol = presetId === 'ipes' ? 14 : 11;

  for (let y = 0; y < GRID_SIZE; y++) {
    const cx = Math.round(baseCol + Math.sin(y * 0.27 + phase) * amp + Math.cos(y * 0.13) * 1.1);
    const clamped = Math.max(4, Math.min(GRID_SIZE - 5, cx));
    riverCenterX.push(clamped);
    riverMask.add(`${clamped},${y}`);
    if (y > 2 && y < GRID_SIZE - 2 && rand() < 0.38) {
      riverMask.add(`${Math.min(GRID_SIZE - 3, clamped + 1)},${y}`);
    }
    if (y > 0) {
      const prev = riverCenterX[y - 1];
      if (Math.abs(clamped - prev) >= 1) {
        riverMask.add(`${prev},${y}`);
      }
    }
  }

  // 2. Gerar relevo de vale (bordas altas = encostas das montanhas, centro = vale fértil)
  for (let y = 0; y < GRID_SIZE; y++) {
    const row = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const isWater = riverMask.has(`${x},${y}`);
      const distRiver = Math.abs(x - riverCenterX[y]);

      // Distância das bordas do mapa para criar efeito de vale cercado por colinas
      const edgeNorth = Math.max(0, 1 - y / 7);
      const edgeWest = Math.max(0, 1 - x / 6.5);
      const edgeEast = Math.max(0, 1 - (GRID_SIZE - 1 - x) / 6.5);
      const edgeSouth = Math.max(0, 1 - (GRID_SIZE - 1 - y) / 4.5) * 0.55;
      const bowl = Math.max(edgeNorth * 1.15, edgeWest * 0.9, edgeEast * 0.95, edgeSouth);

      const n1 = valueNoise2D(x * 0.18, y * 0.18, seed);
      const n2 = valueNoise2D(x * 0.36 + 7, y * 0.36 + 13, seed + 91);
      const rough = presetId === 'ipes' ? 1.28 : 1.0;

      let elev = 1;
      if (isWater) {
        elev = 0;
      } else {
        const raw = (bowl * 2.55 + n1 * 1.35 + n2 * 0.55) * rough;
        if (distRiver <= 2 && y > 3) {
          elev = 1; // várzea plana e fértil
        } else if (raw < 1.35) {
          elev = 1;
        } else if (raw < 2.25) {
          elev = 2;
        } else if (raw < 3.05) {
          elev = 3;
        } else {
          elev = 4; // pico rochoso / encosta alta
        }
      }

      // Fertilidade: máxima perto do rio e em terreno baixo
      let fertility = 0.55 + n1 * 0.25;
      if (isWater) {
        fertility = 0;
      } else if (distRiver <= 2) {
        fertility = 0.92 + rand() * 0.08;
      } else if (distRiver <= 4) {
        fertility = 0.74 + rand() * 0.14;
      } else if (elev >= 3) {
        fertility = 0.42 + rand() * 0.16;
      }

      // Tipo de terreno
      let terrain = 'prado';
      if (isWater) {
        terrain = 'agua';
      } else if (elev >= 4) {
        terrain = 'rocha';
      } else if (fertility >= 0.85) {
        terrain = 'fertil';
      } else if (elev === 3) {
        terrain = 'encosta';
      }

      // Mata nativa inicial (mais densa nas encostas e longe do centro inicial)
      let tree = 0; // 0 = sem árvore, 1 = pinheiro/araucária, 2 = ipê florido, 3 = bosque misto
      if (!isWater && terrain !== 'rocha') {
        const treeNoise = valueNoise2D(x * 0.28 + 31, y * 0.28 + 19, seed + 333);
        const centerClear = Math.hypot(x - (riverCenterX[14] - 4), y - 14) < 3.8;
        if (!centerClear) {
          const threshold = elev >= 3 ? 0.36 : distRiver <= 1 ? 0.52 : 0.62;
          if (treeNoise > threshold) {
            const r = rand();
            tree = r < 0.55 ? 1 : r < 0.78 ? 2 : 3;
          }
        }
      }

      // Pedras decorativas ocasionais em encostas altas
      const rock = !isWater && tree === 0 && elev >= 3 && rand() < 0.22;
      const flowers = !isWater && tree === 0 && !rock && elev <= 2 && rand() < 0.28;

      row.push({
        x,
        y,
        elev,
        terrain,
        fertility: Math.round(fertility * 100),
        tree,
        rock,
        flowers,
        building: null,
        // Campos dinâmicos recalculados na simulação
        hasRoad: false,
        hasWater: false,
        hasEnergy: false,
        beauty: 0,
        odor: 0,
        qolLocal: 0,
        cropProgress: 0
      });
    }
    tiles.push(row);
  }

  // 3. Criar estrada regional de acesso e pequeno núcleo inicial acolhedor
  const startY = 14;
  const startX = Math.max(3, Math.min(8, riverCenterX[startY] - 4));

  // Estrada vinda da borda oeste até o núcleo inicial
  for (let x = 0; x <= startX + 2; x++) {
    const t = tiles[startY][x];
    if (t.terrain !== 'agua') {
      t.tree = 0;
      t.rock = false;
      t.elev = Math.min(t.elev, 2);
      if (t.terrain === 'rocha') t.terrain = 'prado';
      t.building = { type: 'estrada_terra', builtDay: 1, level: 1 };
    }
  }

  // Pequena bifurcação inicial
  for (let dy = -1; dy <= 1; dy++) {
    const t = tiles[startY + dy]?.[startX];
    if (t && t.terrain !== 'agua' && !t.building) {
      t.tree = 0;
      t.rock = false;
      t.building = { type: 'estrada_terra', builtDay: 1, level: 1 };
    }
  }

  // Estruturas iniciais da vila nascente: 2 chalés, 1 poço, 1 horta
  const placeStarter = (tx, ty, type) => {
    const t = tiles[ty]?.[tx];
    if (!t || t.terrain === 'agua') return;
    t.tree = 0;
    t.rock = false;
    t.elev = Math.min(t.elev, 2);
    if (t.terrain === 'rocha') t.terrain = 'prado';
    t.building = {
      type,
      builtDay: 1,
      progress: type === 'horta' ? 0.55 : 0,
      familyName: null
    };
  };

  placeStarter(startX - 1, startY - 1, 'chale');
  placeStarter(startX + 1, startY - 1, 'chale');
  placeStarter(startX - 1, startY + 1, 'poco');
  placeStarter(startX + 1, startY + 1, 'horta');

  return { tiles, startX, startY };
}
