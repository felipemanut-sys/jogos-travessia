// Motor principal de Rota Fenícia: Eras do Mediterrâneo (ES Module)
// Saga completa das 5 gerações: Batnoam (Cap. 1), Hanon (Cap. 2), Arishat (Cap. 3), Mago (Cap. 4) e Aurelia (Cap. 5)

import {
  CAPITULO_DATA as CAP1_DATA,
  CAPITULOS_META,
  DIFICULDADES,
  STORAGE_KEY as CAP1_STORAGE_KEY
} from './dados/cap1.js';
import {
  CAPITULO_DATA as CAP2_DATA,
  STORAGE_KEY as CAP2_STORAGE_KEY
} from './dados/cap2.js';
import {
  CAPITULO_DATA as CAP3_DATA,
  STORAGE_KEY as CAP3_STORAGE_KEY
} from './dados/cap3.js';
import {
  CAPITULO_DATA as CAP4_DATA,
  STORAGE_KEY as CAP4_STORAGE_KEY
} from './dados/cap4.js';
import { CAPITULO_DATA as CAP5_DATA } from './dados/cap5.js';
import { getPortraitSVG } from './arte/retratos.js';
import { getPortSVG, getMapSVG, getEffectivePortPos, getEffectiveRoutePts } from './arte/cenarios.js';

const CAPA_IMAGE = './assets/capa.webp';
const DADO_SPRITE_IMAGE = './assets/sprites/dado.webp';
const SINETE_IMAGE = './assets/retratos/sinete.webp';

const PRODUCT_SPRITES = {
  // Onda 1
  purpura:        './assets/sprites/purpura.webp',
  cedro:          './assets/sprites/cedro.webp',
  papiro:         './assets/sprites/papiro.webp',
  cobre:          './assets/sprites/cobre.webp',
  vinho:          './assets/sprites/vinho.webp',
  vidro:          './assets/sprites/vidro.webp',

  // Onda 3 (Caps. 1 a 5)
  trigo:          './assets/sprites/trigo.webp',
  azeite:         './assets/sprites/azeite.webp',
  sal:            './assets/sprites/sal.webp',
  ervas:          './assets/sprites/ervas.webp',
  bronze:         './assets/sprites/bronze.webp',
  ferro:          './assets/sprites/ferro.webp',
  prata_bruta:    './assets/sprites/prata_bruta.webp',
  prata:          './assets/sprites/prata.webp',
  estanho:        './assets/sprites/estanho.webp',
  marmore:        './assets/sprites/marmore.webp',
  linho:          './assets/sprites/linho.webp',
  ceramica:       './assets/sprites/ceramica.webp',
  azeite_fino:    './assets/sprites/azeite_fino.webp',
  vidro_refinado: './assets/sprites/vidro_refinado.webp',
  artesanato:     './assets/sprites/artesanato.webp',
  garum:          './assets/sprites/garum.webp'
};

function getProductIconHTML(pid, fallbackEmoji = '', sizeClass = 'w-7 h-7') {
  const src = PRODUCT_SPRITES[pid];
  if (src) {
    return `<img src="${src}" alt="" class="${sizeClass} sprite-icon inline-block align-middle shrink-0" loading="lazy" decoding="async" />`;
  }
  return `<span class="inline-block align-middle">${fallbackEmoji}</span>`;
}

const CHAPTER_REGISTRY = {
  cap1: async () => CAP1_DATA,
  cap2: async () => CAP2_DATA,
  cap3: async () => CAP3_DATA,
  cap4: async () => CAP4_DATA,
  cap5: async () => CAP5_DATA
};

// Chave de desenvolvimento: enquanto `true`, todas as 5 eras ficam liberadas diretamente na tela de Eras.
// Ao mudar para `false` na versão final, os capítulos 2 a 5 voltam a exigir a conclusão do capítulo anterior.
const DESBLOQUEAR_TODAS_ERAS = true;

const CHAPTER_DATA_MAP = {
  cap1: CAP1_DATA,
  cap2: CAP2_DATA,
  cap3: CAP3_DATA,
  cap4: CAP4_DATA,
  cap5: CAP5_DATA
};

const CHAPTER_ORDER = ['cap1', 'cap2', 'cap3', 'cap4', 'cap5'];

// Libera metadados dos 5 capítulos sem alterar dados/cap1.js a cap4.js
const CAPITULOS_LISTA = CAPITULOS_META.map(c => {
  if (c.id === 'cap2') return { ...c, titulo: 'Cap. 2 · Hanon — A Rota da Prata', periodo: '580 – 540 a.C.', disponivel: true };
  if (c.id === 'cap3') return { ...c, titulo: 'Cap. 3 · Arishat — O Auge em Cartago', periodo: '300 – 265 a.C.', disponivel: true };
  if (c.id === 'cap4') return { ...c, titulo: 'Cap. 4 · Mago — Guerras Púnicas', periodo: '210 – 146 a.C.', disponivel: true };
  if (c.id === 'cap5') return { ...c, titulo: 'Cap. 5 · Aurelia — Sob o Mar Romano', periodo: '44 a.C. – 15 d.C.', disponivel: true };
  return c;
});

let CAP = CAP1_DATA;
let selectedChapterId = 'cap1';
let selectedDifficulty = 'mercador';

function isCap2() { return CAP.id === 'cap2'; }
function isCap3() { return CAP.id === 'cap3'; }
function isCap4() { return CAP.id === 'cap4'; }
function isCap5() { return CAP.id === 'cap5'; }

// ==================== HERANÇAS ENTRE CAPÍTULOS ====================
function lerSavePorChave(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function lerHerancaCap1() {
  const p = lerSavePorChave(CAP1_STORAGE_KEY);
  return (p && ['purpura', 'batedora', 'vizinhos'].includes(p.escolhaFinal)) ? p.escolhaFinal : null;
}

function lerHerancaCap2() {
  const p = lerSavePorChave(CAP2_STORAGE_KEY);
  return (p && ['conselho', 'kallisto', 'porto_duplo'].includes(p.escolhaFinal)) ? p.escolhaFinal : null;
}

function lerHerancaCap3() {
  const p = lerSavePorChave(CAP3_STORAGE_KEY);
  return (p && ['frota', 'alexandria', 'diplomacia'].includes(p.escolhaFinal)) ? p.escolhaFinal : null;
}

function lerHerancaCap4() {
  const p = lerSavePorChave(CAP4_STORAGE_KEY);
  return (p && ['gadir', 'alexandria', 'salvo_conduto'].includes(p.escolhaFinal)) ? p.escolhaFinal : null;
}

// ==================== PONTE DE SINCRONIZAÇÃO EM NUVEM (PORTAL) ====================
const cloudBridge = {
  load: null,
  save: null
};

async function hydrateFromCloud() {
  if (typeof cloudBridge.load !== 'function') return false;
  try {
    const remote = await cloudBridge.load();
    if (isValidSaveData(remote)) {
      const local = readLocalSave();
      const remoteTs = Number(remote.updatedAt || 0);
      const localTs = Number(local?.updatedAt || 0);
      if (!local || remoteTs >= localTs) {
        try {
          localStorage.setItem(CAP.storageKey, JSON.stringify(remote));
        } catch (e) {}
        if (state.screen === 'title') render();
        return true;
      }
    }
  } catch (e) {}
  return false;
}

if (typeof window !== 'undefined') {
  window.RotaFeniciaCloudSync = {
    connect({ load, save } = {}) {
      cloudBridge.load = typeof load === 'function' ? load : null;
      cloudBridge.save = typeof save === 'function' ? save : null;
      hydrateFromCloud();
      return {
        connected: Boolean(cloudBridge.load || cloudBridge.save),
        disconnect() {
          cloudBridge.load = null;
          cloudBridge.save = null;
        },
        syncNow() {
          saveGame();
        }
      };
    }
  };
}

export async function carregarCapitulo(capId) {
  const meta = CAPITULOS_LISTA.find(c => c.id === capId);
  if (!meta || !meta.disponivel) return false;

  if (CHAPTER_REGISTRY[capId]) {
    CAP = await CHAPTER_REGISTRY[capId]();
    selectedChapterId = capId;
    state = createInitialState(selectedDifficulty);
    return true;
  }

  try {
    const mod = await import(meta.modulo);
    if (mod && mod.CAPITULO_DATA) {
      CHAPTER_REGISTRY[capId] = async () => mod.CAPITULO_DATA;
      CAP = mod.CAPITULO_DATA;
      selectedChapterId = capId;
      state = createInitialState(selectedDifficulty);
      return true;
    }
  } catch (e) {}
  return false;
}

// ==================== ÁUDIO: AMBIENTAÇÃO + EFEITOS NARRATIVOS (ZERO CLIQUE) ====================
let soundOn = true;
let audioCtx = null;
let ambientGain = null;
let ambientFilter = null;
let ambientStarted = false;

function initAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!ambientStarted) {
      const bufferSize = audioCtx.sampleRate * 3;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.8;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      ambientFilter = audioCtx.createBiquadFilter();
      ambientFilter.type = 'lowpass';
      ambientFilter.frequency.value = 280;

      ambientGain = audioCtx.createGain();
      ambientGain.gain.value = soundOn ? 0.025 : 0;

      noise.connect(ambientFilter);
      ambientFilter.connect(ambientGain);
      ambientGain.connect(audioCtx.destination);
      noise.start();
      ambientStarted = true;
    }
  } catch (e) {}
}

function updateAmbientMode() {
  if (!ambientStarted || !ambientGain || !ambientFilter || !audioCtx) return;
  const now = audioCtx.currentTime;
  if (!soundOn) {
    ambientGain.gain.setTargetAtTime(0, now, 0.2);
    return;
  }
  if (state.screen === 'sea') {
    ambientFilter.frequency.setTargetAtTime(420, now, 0.4);
    ambientGain.gain.setTargetAtTime(0.042, now, 0.4);
  } else {
    ambientFilter.frequency.setTargetAtTime(220, now, 0.4);
    ambientGain.gain.setTargetAtTime(0.018, now, 0.4);
  }
}

function syncSoundUI() {
  const label = document.getElementById('menu-som-label');
  if (label) label.textContent = soundOn ? 'Som: Ligado' : 'Som: Desligado';
  const iconOn = document.getElementById('sound-icon-on');
  const iconOff = document.getElementById('sound-icon-off');
  const btn = document.getElementById('btn-sound-top');
  if (iconOn) iconOn.classList.toggle('hidden', !soundOn);
  if (iconOff) iconOff.classList.toggle('hidden', soundOn);
  if (btn) btn.title = soundOn ? 'Desligar som' : 'Ligar som';
}

function toggleSound() {
  soundOn = !soundOn;
  syncSoundUI();
  if (soundOn) initAudio();
  updateAmbientMode();
}

function isFullscreenActive() {
  try {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  } catch (e) {
    return false;
  }
}

function syncFullscreenUI() {
  const active = isFullscreenActive();
  const iconEnter = document.getElementById('fs-icon-enter');
  const iconExit = document.getElementById('fs-icon-exit');
  const btn = document.getElementById('btn-fullscreen');
  const menuLabel = document.getElementById('menu-fs-label');

  if (iconEnter) iconEnter.classList.toggle('hidden', active);
  if (iconExit) iconExit.classList.toggle('hidden', !active);
  if (btn) btn.title = active ? 'Sair da tela cheia' : 'Tela cheia';
  if (menuLabel) menuLabel.textContent = active ? 'Sair tela cheia' : 'Tela cheia';
}

function toggleFullscreen() {
  try {
    if (isFullscreenActive()) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFn) Promise.resolve(exitFn.call(document)).catch(() => {});
    } else {
      const el = document.documentElement;
      const reqFn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (reqFn) Promise.resolve(reqFn.call(el)).catch(() => {});
    }
  } catch (e) {}
}

function playNarrativeSound(type) {
  if (!soundOn) return;
  initAudio();
  if (!audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    if (type === 'sail') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.35);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'dice') {
      [0, 0.09, 0.19].forEach((offset, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280 + i * 75, now + offset);
        gain.gain.setValueAtTime(0.055, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.06);
      });
    } else if (type === 'sale') {
      [0, 0.08].forEach((offset, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(i === 0 ? 740 : 980, now + offset);
        gain.gain.setValueAtTime(0.05, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
    } else if (type === 'storm') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.45);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'lyre') {
      [293.66, 369.99, 440.0, 587.33].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.045, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.65);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.65);
      });
    }
  } catch (e) {}
}

// ==================== ESTADO E PERSISTÊNCIA ====================
function getDifficultyConfig(diffId = state?.dificuldade || selectedDifficulty) {
  return DIFICULDADES[diffId] || DIFICULDADES.mercador;
}

function createEmptyCargo() {
  const cargo = {};
  Object.keys(CAP.products).forEach(k => { cargo[k] = 0; });
  return cargo;
}

function createInitialState(diffId = selectedDifficulty) {
  const diff = getDifficultyConfig(diffId);
  const startPort = CAP.ports[CAP.portoInicial];
  const fallbackDest = Object.keys(CAP.ports).find(id => id !== CAP.portoInicial) || CAP.portoInicial;
  const destPort = CAP.ports[fallbackDest];

  const cargo = createEmptyCargo();
  const melhorias = { porao: false, casco: false, velas: false, remos: false };
  let prata = diff.prataInicial;
  let reputacao = 0;
  let poraoExtra = 0;
  const herancaCap1 = isCap2() ? lerHerancaCap1() : null;
  const herancaCap2 = isCap3() ? lerHerancaCap2() : null;
  const herancaCap3 = isCap4() ? lerHerancaCap3() : null;
  const herancaCap4 = isCap5() ? lerHerancaCap4() : null;

  const extrato = [
    { motivo: `Reserva inicial da Casa Zakar em ${startPort.nome} (${diff.nome})`, delta: prata, saldo: prata }
  ];
  const rolo = CAP.roloInicial.map(item => ({ ...item }));

  if (isCap2() && herancaCap1) {
    if (herancaCap1 === 'purpura') {
      cargo.purpura = 2;
      rolo.push({
        titulo: 'Herança de Batnoam · Oficinas de Púrpura',
        texto: 'As oficinas fundadas por Batnoam garantem taxa portuária reduzida em 1 siclo em Cartago e 2 cargas iniciais de Tinta Púrpura no porão.'
      });
    } else if (herancaCap1 === 'batedora') {
      prata += 8;
      melhorias.casco = true;
      extrato.unshift({ motivo: 'Herança de Batnoam (mapas e prata)', delta: 8, saldo: prata });
      rolo.push({
        titulo: 'Herança de Batnoam · Mapas e Prata',
        texto: 'As reservas e cartas náuticas de Batnoam rendem +8 siclos iniciais e o Casco Reforçado de Cartago já instalado.'
      });
    } else if (herancaCap1 === 'vizinhos') {
      reputacao += 1;
      rolo.push({
        titulo: 'Herança de Batnoam · Tripulação Leal',
        texto: 'Os descendentes dos marinheiros resgatados por Batnoam servem Hanon: desgaste no mar reduzido em 25% e +1 reputação inicial em Cartago.'
      });
    }
  }

  if (isCap3() && herancaCap2) {
    if (herancaCap2 === 'conselho') {
      prata += 10;
      extrato.unshift({ motivo: 'Herança de Hanon (apoio do Conselho)', delta: 10, saldo: prata });
      rolo.push({
        titulo: 'Herança de Hanon · Apoio do Conselho',
        texto: 'A lealdade de Hanon ao Conselho garante +10 siclos iniciais e taxa portuária reduzida em 1 siclo em Cartago, mas os portos gregos cobram taxa maior no início.'
      });
    } else if (herancaCap2 === 'kallisto') {
      reputacao += 2;
      rolo.push({
        titulo: 'Herança de Hanon · Casa Mista Cartago–Siracusa',
        texto: 'A união de Hanon e Kallisto garante descontos e +2 de reputação inicial em Siracusa e Atenas, enquanto o Conselho cobra +1 siclo na taxa de Cartago.'
      });
    } else if (herancaCap2 === 'porto_duplo') {
      poraoExtra = 2;
      reputacao += 1;
      rolo.push({
        titulo: 'Herança de Hanon · Porto Duplo de Cartago',
        texto: 'Os investimentos de Hanon no Cothon deram a Arishat um navio com +2 espaços extras de porão e reputação equilibrada em todos os portos.'
      });
    }
  }

  if (isCap4() && herancaCap3) {
    if (herancaCap3 === 'frota') {
      melhorias.casco = true;
      rolo.push({
        titulo: 'Herança de Arishat · Frota Reforçada',
        texto: 'Os preparativos de Arishat garantem Casco Reforçado Anti-Bloqueio desde o início e –1 dia de viagem em todas as rotas bloqueadas.'
      });
    } else if (herancaCap3 === 'alexandria') {
      prata += 14;
      extrato.unshift({ motivo: 'Herança de Arishat (reservas em Alexandria)', delta: 14, saldo: prata });
      rolo.push({
        titulo: 'Herança de Arishat · Reservas em Alexandria',
        texto: 'A prata escondida por Arishat no Egito rende +14 siclos iniciais e taxa portuária zerada em Alexandria.'
      });
    } else if (herancaCap3 === 'diplomacia') {
      reputacao += 2;
      rolo.push({
        titulo: 'Herança de Arishat · Pontes Diplomáticas',
        texto: 'As alianças de Arishat reduzem a zero as taxas nos portos neutros (Gadir e Alexandria) e garantem +2 de reputação inicial.'
      });
    }
  }

  if (isCap5() && herancaCap4) {
    if (herancaCap4 === 'gadir') {
      reputacao += 2;
      rolo.push({
        titulo: 'Herança de Mago · Diário Completo em Gadir',
        texto: 'O Rolo das Rotas salvo por Mago garante +2 de reputação no oeste e +1 denário extra por unidade vendida em todos os portos.'
      });
    } else if (herancaCap4 === 'alexandria') {
      prata += 15;
      melhorias.velas = true;
      extrato.unshift({ motivo: 'Herança de Mago (reservas em Alexandria)', delta: 15, saldo: prata });
      rolo.push({
        titulo: 'Herança de Mago · Reservas em Alexandria',
        texto: 'As reservas e cartas náuticas salvas em Alexandria rendem +15 denários iniciais e as Velas da Pax Romana já instaladas.'
      });
    } else if (herancaCap4 === 'salvo_conduto') {
      reputacao += 2;
      rolo.push({
        titulo: 'Herança de Mago · Salvo-Conduto Romano',
        texto: 'O salvo-conduto negociado por Mago garante +2 de reputação inicial com Roma e taxa portuária reduzida em Óstia.'
      });
    }
  }

  return {
    chapterId: CAP.id,
    dificuldade: diff.id,
    herancaCap1,
    herancaCap2,
    herancaCap3,
    herancaCap4,
    poraoExtra,
    screen: 'title',
    ato: 1,
    ano: CAP.anoInicial,
    estacaoIdx: 0,
    viagensNaEstacao: 0,
    port: CAP.portoInicial,
    portTab: 'conversar',
    roloTab: 'diario',

    prata,
    suprimentos: 4,
    casco: 100,
    reputacao,
    cargo,
    melhorias,

    encomenda: null,

    viagensTotais: 0,
    portosVisitados: [CAP.portoInicial],
    boatosDescobertos: [],
    dividaPaga: false,
    amizadeNeferet: false,
    amizadeKallisto: false,
    parceiroNicias: false,
    amizadeBerenice: false,
    amizadeClaudia: false,
    ensinouAlfabeto: false,
    segredoGuardado: true,
    escolhaFinal: null,

    dadoMercado: null,
    bonusVelocidade: false,
    taxaPagaNoPorto: false,

    dialog: null,

    sailFrom: CAP.portoInicial,
    sailTo: fallbackDest,
    sailDay: 0,
    sailTarget: 6,
    sailPts: [[startPort.x, startPort.y], [destPort.x, destPort.y]],
    shipPos: { x: startPort.x, y: startPort.y },
    seaEvent: null,
    seaEventDone: false,
    riscoInverno: false,

    extrato,
    rolo,
    lastSnapshot: null,
    updatedAt: Date.now()
  };
}

let state = createInitialState();
let resumoLegadoAtual = '';
let toastTimer = null;

function isValidSaveData(parsed, targetCap = CAP) {
  return Boolean(
    parsed &&
    typeof parsed === 'object' &&
    typeof parsed.prata === 'number' &&
    parsed.port &&
    targetCap.ports[parsed.port] &&
    parsed.cargo &&
    typeof parsed.cargo === 'object'
  );
}

function readLocalSave(targetCap = CAP) {
  try {
    const raw = localStorage.getItem(targetCap.storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidSaveData(parsed, targetCap) ? parsed : null;
  } catch (e) {
    return null;
  }
}

function hasValidSave(targetCap = CAP) {
  return Boolean(readLocalSave(targetCap));
}

function serializeState() {
  return {
    ...state,
    chapterId: CAP.id,
    dialog: null,
    seaEvent: null,
    updatedAt: Date.now()
  };
}

function saveGame() {
  const toSave = serializeState();
  state.updatedAt = toSave.updatedAt;
  try {
    localStorage.setItem(CAP.storageKey, JSON.stringify(toSave));
  } catch (e) {}

  if (typeof cloudBridge.save === 'function') {
    try {
      Promise.resolve(cloudBridge.save(toSave)).catch(() => {});
    } catch (e) {}
  }
}

function applyLoadedSave(parsed) {
  if (!isValidSaveData(parsed, CAP)) return false;
  const diffId = DIFICULDADES[parsed.dificuldade] ? parsed.dificuldade : 'mercador';
  selectedDifficulty = diffId;
  const base = createInitialState(diffId);
  state = {
    ...base,
    ...parsed,
    dificuldade: diffId,
    cargo: { ...createEmptyCargo(), ...(parsed.cargo || {}) },
    melhorias: { ...base.melhorias, ...(parsed.melhorias || {}) },
    screen: 'port',
    dialog: null,
    seaEvent: null
  };
  return true;
}

function loadGame() {
  const parsed = readLocalSave(CAP);
  if (!parsed) return false;
  return applyLoadedSave(parsed);
}

function saveSnapshot() {
  try {
    state.lastSnapshot = JSON.stringify({
      port: state.port,
      prata: state.prata,
      suprimentos: Math.max(4, state.suprimentos),
      casco: Math.max(55, state.casco),
      cargo: state.cargo,
      encomenda: state.encomenda
    });
  } catch (e) {}
  saveGame();
}

function exportarProgresso() {
  try {
    const payload = serializeState();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rota-fenicia-${CAP.id}-progresso.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Progresso exportado em .json!');
  } catch (e) {
    showToast('Não foi possível exportar o progresso.');
  }
}

function importarProgressoArquivo(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      if (parsed && parsed.chapterId && parsed.chapterId !== CAP.id && CHAPTER_REGISTRY[parsed.chapterId]) {
        await carregarCapitulo(parsed.chapterId);
      }
      if (!applyLoadedSave(parsed)) {
        showToast('Arquivo inválido para Rota Fenícia.');
        return;
      }
      saveGame();
      closeModal('modal-rolo');
      updateAmbientMode();
      render();
      showToast('Progresso importado com sucesso!');
    } catch (e) {
      showToast('Erro ao ler o arquivo .json.');
    }
  };
  reader.onerror = () => showToast('Erro ao carregar o arquivo.');
  reader.readAsText(file);
}

// ==================== HELPERS DE TEXTO E REGRAS ====================
function fmtMoeda(n) {
  const sing = CAP.moedaSingular || 'siclo';
  const plur = CAP.moedaPlural || 'siclos';
  const abs = Math.abs(n);
  return `${n} ${abs === 1 ? sing : plur}`;
}

function fmtAno(ano) {
  if (CAP.usaEraDC) {
    return ano < 0 ? `${Math.abs(ano)} a.C.` : `${ano} d.C.`;
  }
  return `${ano} a.C.`;
}

function isPortoAvanco() {
  if (Array.isArray(CAP.portosAvanco)) return CAP.portosAvanco.includes(state.port);
  return state.port === CAP.portoInicial;
}

function getMaxPorao() {
  return (state.melhorias.porao ? 14 : 10) + (state.poraoExtra || 0);
}

function getPoraoUsado() {
  const itens = Object.values(state.cargo).reduce((a, b) => a + (b || 0), 0);
  const espFragil = (state.encomenda && state.encomenda.id === 'vidro') ? 2 : 0;
  return itens + espFragil + Math.max(0, state.suprimentos - 4);
}

function getEspacoLivre() {
  return getMaxPorao() - getPoraoUsado();
}

function getEstacao() {
  return CAP.estacoes[state.estacaoIdx % CAP.estacoes.length];
}

function getTaxaPorto(id) {
  const extra = getDifficultyConfig().taxaExtra || 0;
  let base = 1;
  if (isCap5()) {
    if (id === 'ostia') {
      base = state.herancaCap4 === 'salvo_conduto' ? 1 : 2;
    } else if (id === 'alexandria') {
      base = state.amizadeClaudia ? 0 : 1;
    } else if (id === 'nova_cartago') {
      base = 1;
    } else if (id === 'gadir' || id === 'tiro') {
      base = 1;
    }
  } else if (isCap4()) {
    if (id === 'cartago') base = state.ato === 1 ? 2 : state.ato === 2 ? 4 : 3;
    else if (id === 'siracusa') base = 4;
    else if (id === 'utica') base = 2;
    else if (id === 'gadir') base = state.herancaCap3 === 'diplomacia' ? 0 : 1;
    else if (id === 'alexandria') base = (state.amizadeBerenice || state.herancaCap3 === 'alexandria' || state.herancaCap3 === 'diplomacia') ? 0 : 1;
  } else if (isCap3()) {
    if (id === 'cartago') {
      base = state.ato === 1 ? 2 : state.ato === 2 ? 3 : 4;
      if (state.herancaCap2 === 'conselho') base = Math.max(0, base - 1);
      if (state.herancaCap2 === 'kallisto') base += 1;
    } else if (id === 'siracusa') {
      base = 2;
      if (state.herancaCap2 === 'kallisto') base = Math.max(0, base - 1);
      if (state.herancaCap2 === 'conselho') base += 1;
    } else if (id === 'atenas') {
      base = state.parceiroNicias ? 1 : 2;
      if (state.herancaCap2 === 'kallisto') base = Math.max(0, base - 1);
      if (state.herancaCap2 === 'conselho' && !state.parceiroNicias) base += 1;
    } else if (id === 'ostia') {
      base = state.ato === 3 ? 3 : 2;
    } else if (id === 'alexandria') {
      base = 1;
    }
  } else if (isCap2()) {
    if (id === 'cartago') {
      base = state.ato === 1 ? 2 : state.ato === 2 ? 3 : 4;
      if (state.herancaCap1 === 'purpura') base = Math.max(0, base - 1);
    } else if (id === 'siracusa') {
      base = state.amizadeKallisto ? 1 : 2;
    }
  } else {
    if (id === 'tiro') base = state.ato === 1 ? 2 : state.ato === 2 ? 3 : 4;
    else if (id === 'tanis') base = state.amizadeNeferet ? 1 : 2;
  }
  return Math.max(0, base + extra);
}

function alterarPrata(delta, motivo) {
  const antes = state.prata;
  state.prata = Math.max(0, state.prata + delta);
  const real = state.prata - antes;
  state.extrato.unshift({ motivo, delta: real, saldo: state.prata });
}

function alterarCasco(delta, riscoMar = false) {
  let d = delta;
  if (d < 0) {
    const multDiff = getDifficultyConfig().multDano;
    const multHeranca = (isCap2() && state.herancaCap1 === 'vizinhos') ? 0.75 : 1;
    const multTotal = multDiff * multHeranca;
    if (multTotal !== 1) d = Math.round(d * multTotal);
    if (riscoMar && state.melhorias.casco) d = Math.ceil(d / 2);
  }
  state.casco = Math.max(0, Math.min(100, state.casco + d));
  if (d < 0) playNarrativeSound('storm');
}

function addRolo(titulo, texto) {
  if (!state.rolo.some(n => n.titulo === titulo)) {
    state.rolo.push({ titulo, texto });
  }
}

function temCargaVendavel() {
  const merc = Object.keys(state.cargo).some(k => state.cargo[k] > 0 && !CAP.products[k].compra[state.port]);
  const fragilAqui = state.encomenda && state.encomenda.id === 'vidro' && state.port === state.encomenda.destino;
  return merc || fragilAqui;
}

function getRoute(a, b) {
  const k1 = `${a}-${b}`;
  const k2 = `${b}-${a}`;
  const region = CAP.mapRegion || 'oriental';
  if (CAP.routes[k1]) {
    return {
      dias: CAP.routes[k1].dias,
      risco: CAP.routes[k1].risco,
      bloqueada: Boolean(CAP.routes[k1].bloqueada),
      pts: getEffectiveRoutePts(a, b, CAP.routes[k1].pts, region)
    };
  }
  if (CAP.routes[k2]) {
    return {
      dias: CAP.routes[k2].dias,
      risco: CAP.routes[k2].risco,
      bloqueada: Boolean(CAP.routes[k2].bloqueada),
      pts: getEffectiveRoutePts(a, b, [...CAP.routes[k2].pts].reverse(), region)
    };
  }
  const pa = getEffectivePortPos(a, CAP.ports[a], region);
  const pb = getEffectivePortPos(b, CAP.ports[b], region);
  return { dias: 5, risco: 'Médio', bloqueada: false, pts: [[pa.x, pa.y], [pb.x, pb.y]] };
}

function getDiasViagem(orig, dest) {
  const r = getRoute(orig, dest);
  let dias = r.dias;
  if (state.melhorias.velas && dias > 2) dias--;
  if (isCap4() && state.herancaCap3 === 'frota' && r.bloqueada && dias > 1) dias--;
  return dias;
}

function showToast(msg) {
  const el = document.getElementById('toast-box');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function openModal(id) {
  if (id === 'modal-rolo') renderRoloModal();
  if (id === 'modal-extrato') renderExtratoModal();
  if (id === 'modal-mapa') {
    const titulo = document.getElementById('modal-mapa-titulo');
    if (titulo) titulo.textContent = String(CAP.mapaTitulo || 'Mapa Náutico').replace(/^[^\p{L}\p{N}]+/u, '').trim();
    document.getElementById('modal-mapa-body').innerHTML = getMapSVG({
      state,
      ports: CAP.ports,
      routes: CAP.routes,
      portosAto1: CAP.portosAto1,
      mapRegion: CAP.mapRegion || 'oriental',
      isModal: true
    });
  }
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

// ==================== FLUXO INICIAL ====================
function iniciarNovaJornada() {
  initAudio();
  state = createInitialState(selectedDifficulty);
  state.screen = 'port';
  state.dialog = {
    idx: 0,
    lines: CAP.dialogoInicial.map(l => ({ ...l }))
  };
  updateAmbientMode();
  saveSnapshot();
  render();
}

function continuarJornada() {
  initAudio();
  if (loadGame()) {
    updateAmbientMode();
    render();
  } else {
    iniciarNovaJornada();
  }
}

function reiniciarJornadaConfirmado() {
  closeModal('modal-menu');
  try { localStorage.removeItem(CAP.storageKey); } catch (e) {}
  iniciarNovaJornada();
}

function voltarTelaInicial() {
  closeModal('modal-menu');
  state.screen = 'title';
  state.dialog = null;
  state.seaEvent = null;
  updateAmbientMode();
  render();
}

function retomarUltimoPorto() {
  try {
    if (state.lastSnapshot) {
      const snap = JSON.parse(state.lastSnapshot);
      state.port = snap.port || CAP.portoInicial;
      state.prata = snap.prata ?? 10;
      state.suprimentos = Math.max(4, snap.suprimentos ?? 4);
      state.casco = Math.max(60, snap.casco ?? 60);
      state.cargo = { ...createEmptyCargo(), ...(snap.cargo || {}) };
      state.encomenda = snap.encomenda || null;
    } else {
      state.casco = 60;
      state.suprimentos = 4;
    }
  } catch (e) {
    state.casco = 60;
  }
  state.screen = 'port';
  state.portTab = 'conversar';
  state.seaEvent = null;
  state.dialog = null;
  updateAmbientMode();
  render();
}

// ==================== POPUP DO DADO DE MERCADO + VENDA INTEGRADA ====================
function calcularResumoVenda(comDescontoAlianca = false) {
  const d = state.dadoMercado ?? 3;
  const ajDado = d === 1 ? -1 : d === 6 ? 1 : 0;
  const ajOutono = getEstacao() === 'Outono' ? 1 : 0;
  const ajDiario = (isCap5() && state.herancaCap4 === 'gadir') ? 1 : 0;

  let base = 0;
  let qtdTotal = 0;
  const linhas = [];

  Object.keys(state.cargo).forEach(k => {
    const q = state.cargo[k];
    if (q > 0 && !CAP.products[k].compra[state.port]) {
      const precoBase = CAP.products[k].venda[state.port] || 2;
      const unit = Math.max(1, precoBase + ajDado + ajOutono + ajDiario);
      base += precoBase * q;
      qtdTotal += q;
      linhas.push({ k, nome: CAP.products[k].nome, emoji: CAP.products[k].emoji, q, precoBase, unit, sub: unit * q });
    }
  });

  const somaItens = linhas.reduce((acc, l) => acc + l.sub, 0);
  const bonusVel = (qtdTotal > 0 && state.bonusVelocidade) ? 2 : 0;
  const temAliancaAqui = isCap5()
    ? (state.port === 'alexandria' && state.amizadeClaudia)
    : isCap4()
    ? (state.port === 'alexandria' && state.amizadeBerenice)
    : isCap3()
    ? ((state.port === 'atenas' && state.parceiroNicias) || ((state.port === 'siracusa' || state.port === 'atenas') && state.herancaCap2 === 'kallisto'))
    : isCap2()
    ? (state.port === 'siracusa' && state.amizadeKallisto)
    : (state.port === 'tanis' && state.amizadeNeferet);
  const bonusAlianca = (qtdTotal > 0 && temAliancaAqui) ? 1 : 0;

  let bruto = somaItens + bonusVel + bonusAlianca;
  let descontoAlianca = 0;
  if (comDescontoAlianca && bruto > 0) {
    descontoAlianca = Math.floor(bruto * 0.2);
    bruto -= descontoAlianca;
  }

  let bonusEncomenda = 0;
  let msgEncomenda = '';
  if (state.encomenda && state.encomenda.destino === state.port) {
    if (state.encomenda.id === 'vidro') {
      const b = state.encomenda.bonus || 4;
      if (state.encomenda.estado === 'intacto') {
        bonusEncomenda = b;
        msgEncomenda = `Entrega intacta: ${state.encomenda.descricao} (+${fmtMoeda(b)})`;
      } else {
        bonusEncomenda = -2;
        msgEncomenda = `Multa: ${state.encomenda.descricao} danificada (–${fmtMoeda(2)})`;
      }
    } else if (state.cargo[state.encomenda.produto] >= state.encomenda.qtd) {
      bonusEncomenda = state.encomenda.bonus;
      msgEncomenda = `Encomenda concluída: ${state.encomenda.descricao} (+${fmtMoeda(state.encomenda.bonus)})`;
    }
  }

  const taxaExtra = getDifficultyConfig().taxaExtra || 0;
  const taxaAlianca = (isCap4() || isCap5()) ? taxaExtra : (1 + taxaExtra);
  const taxa = state.taxaPagaNoPorto ? 0 : (comDescontoAlianca ? taxaAlianca : getTaxaPorto(state.port));
  const liquido = bruto + bonusEncomenda - taxa;

  return { d, ajDado, ajOutono, ajDiario, linhas, qtdTotal, base, bonusVel, bonusAlianca, descontoAlianca, bonusEncomenda, msgEncomenda, taxa, liquido };
}

function abrirPopupDado() {
  document.getElementById('dado-titulo').textContent = `Dado de Mercado · ${CAP.ports[state.port].nome}`;
  renderDadoBody();
  document.getElementById('modal-dado').classList.remove('hidden');
}

function renderDadoBody() {
  const body = document.getElementById('dado-body');
  const d = state.dadoMercado;
  const unid = CAP.moedaSingular || 'siclo';

  const itens = Object.keys(state.cargo)
    .filter(k => state.cargo[k] > 0 && !CAP.products[k].compra[state.port])
    .map(k => `<span class="inline-flex items-center gap-1">${getProductIconHTML(k, CAP.products[k].emoji, 'w-5 h-5')}<span>${state.cargo[k]}x ${CAP.products[k].nome}</span></span>`);
  if (state.encomenda && state.encomenda.id === 'vidro' && state.port === state.encomenda.destino) {
    itens.push(`<span class="inline-flex items-center gap-1">${getProductIconHTML('vidro', '🏺', 'w-5 h-5')}<span>${state.encomenda.descricao} (${state.encomenda.estado})</span></span>`);
  }

  if (d === null) {
    body.innerHTML = `
      <p class="text-xs sm:text-sm text-[#e7dbc4]">
        Os mercadores de <strong class="text-[#fde68a]">${CAP.ports[state.port].nome}</strong> examinam sua carga no cais. Role o dado para definir a procura do dia:
      </p>
      <div class="petroleo-card rounded-xl p-2.5 text-xs text-[#f4ead5] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
        <strong class="text-[#c9a25e]">No porão para venda:</strong> ${itens.length ? itens.join(' · ') : 'Nenhuma mercadoria para venda aqui'}
      </div>
      <div class="flex justify-center py-2">
        <div id="dice-box" class="w-20 h-20 rounded-2xl bg-[#6e2753] text-[#fde68a] border-2 border-[#c9a25e] shadow-lg flex items-center justify-center p-2">
          <img src="${DADO_SPRITE_IMAGE}" alt="Dado de Mercado" class="w-full h-full sprite-icon" />
        </div>
      </div>
      <div class="text-[11px] text-[#d9ccb3] petroleo-card-soft rounded-xl p-2">
        <strong class="text-[#fde68a]">1:</strong> Porto abastecido (–1 ${unid}/unid) · <strong class="text-[#fde68a]">2–5:</strong> Procura normal · <strong class="text-[#fde68a]">6:</strong> Grande escassez (+1 ${unid}/unid)
      </div>
      <div class="space-y-2">
        <button data-action="rolar-dado" class="btn-purpura w-full py-3 rounded-xl font-bold text-sm shadow-md">Rolar Dado de Mercado</button>
        <button data-action="close-modal" data-modal="modal-dado" class="w-full py-1.5 text-xs font-semibold text-[#c9bca4] hover:text-[#fde68a]">Manter carga por enquanto</button>
      </div>`;
    return;
  }

  const r = calcularResumoVenda(false);
  const info = d === 1
    ? { t: 'Porto Abastecido', e: `–1 ${unid} por unidade`, c: 'text-rose-200 bg-rose-950/55 border-rose-500/45' }
    : d === 6
    ? { t: 'Grande Escassez!', e: `+1 ${unid} por unidade`, c: 'text-emerald-200 bg-emerald-950/55 border-emerald-500/45' }
    : { t: 'Procura Normal', e: 'Preço base de mercado', c: 'text-[#fde68a] bg-[#162c40] border-[#c9a25e]/45' };

  const podeAliancaNeferet = !isCap2() && !isCap3() && !isCap4() && !isCap5() && state.port === 'tanis' && !state.amizadeNeferet && state.cargo.cedro > 0;
  const podeAliancaKallisto = isCap2() && state.port === 'siracusa' && !state.amizadeKallisto && r.qtdTotal > 0;
  const podeParceiroNicias = isCap3() && state.port === 'atenas' && !state.parceiroNicias && r.qtdTotal > 0;
  const podeAliancaBerenice = isCap4() && state.port === 'alexandria' && !state.amizadeBerenice && r.qtdTotal > 0;
  const podeAliancaClaudia = isCap5() && state.port === 'alexandria' && !state.amizadeClaudia && r.qtdTotal > 0;
  const podeAlianca = podeAliancaNeferet || podeAliancaKallisto || podeParceiroNicias || podeAliancaBerenice || podeAliancaClaudia;
  const rAlianca = podeAlianca ? calcularResumoVenda(true) : null;

  const aliancaNome = isCap5() ? 'Cláudia Helena (Alexandria)' : isCap4() ? 'Berenice (Alexandria)' : isCap3() ? 'Nicias (Atenas)' : isCap2() ? 'Kallisto' : 'Neferet';
  const aliancaBeneficio = isCap5()
    ? 'Taxa zerada em Alexandria e +1 denário em vendas futuras no Egito romano'
    : isCap4()
    ? 'Porto seguro neutro: taxa zerada em Alexandria e +1 siclo em vendas futuras no Egito'
    : isCap3()
    ? 'Lei de Atenas: Nicias assina contratos públicos no Pireu, reduz sua taxa e dá +1 siclo nas vendas futuras'
    : isCap2()
    ? 'Metade da taxa em Siracusa e +1 siclo em vendas futuras na Sicília'
    : 'Metade da taxa no Egito e +1 siclo em vendas futuras';

  const avisoAtenas = podeParceiroNicias
    ? '<div class="bg-sky-950/60 border border-sky-400/40 rounded-xl p-2 text-left text-[11px] text-sky-100"><strong>Lei de Atenas:</strong> Diferente de Alexandria, em Atenas uma mulher precisa de representante local para contratos públicos. Você pode firmar parceria permanente com Nicias abaixo.</div>'
    : '';

  body.innerHTML = `
    <div class="flex items-center justify-center gap-4">
      <div class="w-16 h-16 rounded-2xl bg-[#0b1824] text-[#fde68a] border-2 border-[#c9a25e] shadow-lg flex items-center justify-center text-3xl font-extrabold shrink-0">${d}</div>
      <div class="rounded-xl border px-3.5 py-2 text-left flex-1 ${info.c}">
        <div class="font-bold text-sm">${info.t}</div>
        <div class="text-xs font-semibold opacity-90">${info.e}</div>
      </div>
    </div>

    ${avisoAtenas}

    <div class="petroleo-card rounded-xl p-3 text-left text-xs space-y-1.5 text-[#f4ead5]">
      <div class="font-bold text-[#fde68a] border-b border-[#c9a25e]/30 pb-1">Detalhamento da Balança</div>
      ${r.linhas.map(l => `<div class="flex items-center justify-between gap-2"><span class="inline-flex items-center gap-1.5">${getProductIconHTML(l.k, l.emoji, 'w-5 h-5')}<span>${l.q}x ${l.nome} (${fmtMoeda(l.unit)}/unid)</span></span><strong class="text-[#fde68a]">+${fmtMoeda(l.sub)}</strong></div>`).join('')}
      ${r.bonusVel > 0 ? `<div class="flex justify-between text-emerald-300"><span>★ Bônus de Velocidade</span><strong>+${fmtMoeda(2)}</strong></div>` : ''}
      ${r.ajDiario > 0 ? `<div class="flex justify-between text-emerald-300"><span>Diário completo de Gadir (já incluído)</span><strong>+1 ${unid}/unid</strong></div>` : ''}
      ${r.ajOutono > 0 ? `<div class="flex justify-between text-amber-300"><span>Alta procura de Outono (já incluído)</span><strong>+1 ${unid}/unid</strong></div>` : ''}
      ${r.bonusAlianca > 0 ? `<div class="flex justify-between text-emerald-300"><span>Aliança comercial local</span><strong>+${fmtMoeda(1)}</strong></div>` : ''}
      ${r.msgEncomenda ? `<div class="flex justify-between ${r.bonusEncomenda >= 0 ? 'text-emerald-300' : 'text-rose-300'}"><span>${r.msgEncomenda}</span><strong>${r.bonusEncomenda >= 0 ? '+' : ''}${fmtMoeda(r.bonusEncomenda)}</strong></div>` : ''}
      ${r.taxa > 0 ? `<div class="flex justify-between text-rose-300"><span>Taxa portuária de ${CAP.ports[state.port].nome}</span><strong>–${fmtMoeda(r.taxa)}</strong></div>` : ''}
      <div class="flex justify-between pt-1.5 border-t border-[#c9a25e]/30 text-sm font-extrabold text-[#f4ead5]">
        <span>Saldo líquido da venda</span>
        <span class="${r.liquido >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${r.liquido >= 0 ? '+' : ''}${fmtMoeda(r.liquido)}</span>
      </div>
    </div>

    <div class="space-y-2 pt-1">
      ${podeAlianca ? `
        <button data-action="concluir-venda" data-alianca="0" class="btn-purpura w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md">
          Vender pelo preço cheio (${r.liquido >= 0 ? '+' : ''}${fmtMoeda(r.liquido)})
        </button>
        <button data-action="concluir-venda" data-alianca="1" class="btn-ouro w-full py-2.5 rounded-xl font-extrabold text-xs sm:text-sm shadow-md">
          Desconto de 20% e selar parceria com ${aliancaNome} (${rAlianca.liquido >= 0 ? '+' : ''}${fmtMoeda(rAlianca.liquido)})
          <div class="text-[10px] font-semibold opacity-90">${aliancaBeneficio}</div>
        </button>
      ` : `
        <button data-action="concluir-venda" data-alianca="0" class="btn-purpura w-full py-3 rounded-xl font-bold text-sm shadow-md">
          Vender toda a carga (${r.liquido >= 0 ? '+' : ''}${fmtMoeda(r.liquido)})
        </button>
      `}
      <button data-action="close-modal" data-modal="modal-dado" class="w-full py-1.5 text-xs font-semibold text-[#c9bca4] hover:text-[#fde68a]">
        Manter carga por enquanto
      </button>
    </div>`;
}

function rolarDado() {
  playNarrativeSound('dice');
  const el = document.getElementById('dice-box');
  if (el) el.classList.add('dice-rolling');
  setTimeout(() => {
    state.dadoMercado = Math.floor(Math.random() * 6) + 1;
    renderDadoBody();
    saveGame();
  }, 420);
}

function concluirVendaNoPopup(selarAlianca) {
  const r = calcularResumoVenda(selarAlianca);

  r.linhas.forEach(l => { state.cargo[l.k] = 0; });
  if (r.bonusVel > 0) state.bonusVelocidade = false;

  if (state.encomenda && state.encomenda.destino === state.port && r.msgEncomenda) {
    if (['cedro_neferet', 'prata_kallisto', 'papiro_biblioteca', 'trigo_socorro', 'cedro_reconstrucao'].includes(state.encomenda.id)) state.reputacao++;
    state.encomenda = null;
  }

  if (selarAlianca) {
    state.reputacao++;
    if (isCap5()) {
      state.amizadeClaudia = true;
      addRolo('Parceria com Cláudia Helena (Alexandria)', 'Aurelia firmou sociedade comercial com Cláudia Helena no Egito romano, zerando a taxa de Alexandria e garantindo +1 denário nas vendas futuras.');
    } else if (isCap4()) {
      state.amizadeBerenice = true;
      addRolo('Refúgio com Berenice (Alexandria)', 'Berenice abriu os armazéns neutros de Alexandria para a Casa Zakar, zerando a taxa portuária e garantindo +1 siclo nas vendas futuras.');
    } else if (isCap3()) {
      state.parceiroNicias = true;
      addRolo('Representação em Atenas (Nicias)', 'Na Atenas antiga, mulheres precisavam de um representante local para contratos públicos. Arishat firmou parceria com Nicias no Pireu, em contraste com Alexandria, onde assinava contratos diretamente.');
    } else if (isCap2()) {
      state.amizadeKallisto = true;
      addRolo('Parceria com Kallisto (Siracusa)', 'Apesar da desconfiança do Conselho de Cartago, Hanon firmou parceria comercial com Kallisto em Siracusa, reduzindo taxas na Sicília e ganhando +1 siclo em vendas futuras.');
    } else {
      state.amizadeNeferet = true;
      addRolo('Aliança com Neferet (Tânis)', 'No Egito Antigo, mulheres administravam bens e assinavam contratos. Neferet reduziu nossa taxa portuária pela metade e garantiu +1 siclo nas vendas futuras.');
    }
    playNarrativeSound('lyre');
  } else {
    playNarrativeSound('sale');
  }

  state.taxaPagaNoPorto = true;
  alterarPrata(r.liquido, `Venda em ${CAP.ports[state.port].nome} (Dado ${r.d})`);

  closeModal('modal-dado');
  state.portTab = 'conversar';
  showToast(`Venda concluída: ${r.liquido >= 0 ? '+' : ''}${fmtMoeda(r.liquido)}!`);
  saveSnapshot();
  render();
}

// ==================== MERCADO E BARCO ====================
function setPortTab(tab) {
  if (state.dialog) return;
  state.portTab = tab;
  render();
}

function comprarProduto(pid, delta) {
  const preco = CAP.products[pid]?.compra[state.port];
  if (!preco) return;
  if (delta > 0) {
    if (getEspacoLivre() <= 0) { showToast('Porão cheio!'); return; }
    if (state.prata < preco) { showToast('Saldo insuficiente!'); return; }
    state.cargo[pid]++;
    alterarPrata(-preco, `Compra: 1 ${CAP.products[pid].nome} em ${CAP.ports[state.port].nome}`);
  } else if (delta < 0 && state.cargo[pid] > 0) {
    state.cargo[pid]--;
    alterarPrata(preco, `Devolução: 1 ${CAP.products[pid].nome}`);
  }
  saveGame();
  render();
}

function ajustarAgua(delta) {
  if (delta > 0) {
    if (state.suprimentos >= 4 && getEspacoLivre() <= 0) { showToast('Porão cheio!'); return; }
    if (state.prata < 1) { showToast('Sem saldo! Use o escambo de água se precisar.'); return; }
    state.suprimentos++;
    alterarPrata(-1, 'Compra: 1 dia de água e comida');
  } else if (delta < 0 && state.suprimentos > 4) {
    state.suprimentos--;
    alterarPrata(1, 'Devolução: 1 dia de água e comida');
  }
  saveGame();
  render();
}

function escamboAgua() {
  const k = Object.keys(state.cargo).find(x => state.cargo[x] > 0);
  if (k) {
    state.cargo[k]--;
    state.suprimentos += 3;
    state.extrato.unshift({ motivo: `Escambo: 1 ${CAP.products[k].nome} por 3 dias de água`, delta: 0, saldo: state.prata });
    showToast('Escambo feito: +3 dias de água!');
  } else {
    state.suprimentos += 2;
    showToast('Marinheiros do cais ajudaram com +2 dias de água.');
  }
  saveGame();
  render();
}

function consertarCasco() {
  if (state.casco >= 100 || state.prata < 1) return;
  alterarCasco(10);
  alterarPrata(-1, 'Reparo de casco (+10%)');
  saveGame();
  render();
}

function comprarMelhoria(id) {
  const info = CAP.melhorias.find(m => m.id === id);
  if (!info || state.melhorias[id]) return;
  if (state.ato < info.atoMin) { showToast(`Libera no Ato ${info.atoMin}!`); return; }
  if (state.prata < info.custo) { showToast(`Precisa de ${fmtMoeda(info.custo)}!`); return; }
  state.melhorias[id] = true;
  alterarPrata(-info.custo, `Melhoria: ${info.nome}`);
  playNarrativeSound('lyre');
  showToast(`${info.nome} instalada!`);
  saveSnapshot();
  render();
}

// ==================== CONVERSAS RICAS, BOATOS, ENCOMENDAS E ATOS ====================
function ouvirBoato() {
  const b = CAP.boatos[state.port];
  if (!b) return;
  if (!state.boatosDescobertos.includes(state.port)) {
    state.boatosDescobertos.push(state.port);
  }
  state.dialog = {
    idx: 0,
    lines: [{ char: b.char, nome: b.nome, texto: b.texto }]
  };
  saveGame();
  render();
}

function abrirEncomendaPorto() {
  if (!isCap2() && !isCap3() && !isCap4() && !isCap5() && state.port === 'rodes' && state.ato >= 2 && !state.ensinouAlfabeto) {
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'nikias', nome: 'Nikias (Mercador de Rodes)', texto: 'Vi você anotar toda a carga usando apenas 22 letras! Se passar 1 dia aqui me ensinando esse alfabeto fenício, pago 5 siclos.' }
      ],
      choices: [
        {
          label: 'Passar 1 dia ensinando o alfabeto fenício a Nikias',
          tags: ['+5 siclos', 'Aliança Grega', 'Registra no Rolo'],
          fn: () => {
            alterarPrata(5, 'Recompensa de Nikias pelo alfabeto fenício');
            state.ensinouAlfabeto = true;
            state.reputacao++;
            addRolo('O Alfabeto em Rodes', 'Os gregos adotaram o alfabeto fenício pelo comércio marítimo, adaptando-o para sua própria língua.');
            playNarrativeSound('lyre');
            state.dialog = null;
            saveSnapshot();
            render();
          }
        },
        {
          label: 'Deixar para uma próxima visita',
          tags: ['Sem alterações'],
          fn: () => { state.dialog = null; render(); }
        }
      ]
    };
    render();
    return;
  }

  const speaker = isCap5()
    ? { char: 'aurelia', nome: 'Aurelia Zakar (Casa Zakar)' }
    : isCap4()
    ? { char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)' }
    : isCap3()
    ? { char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)' }
    : isCap2()
    ? { char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)' }
    : { char: 'adon', nome: 'Adon (Timoneiro)' };

  if (state.encomenda) {
    state.dialog = {
      idx: 0,
      lines: [{ ...speaker, texto: `Já temos uma encomenda ativa: ${state.encomenda.descricao}. Vamos entregá-la em ${CAP.ports[state.encomenda.destino].nome} antes de aceitar outra.` }]
    };
    render();
    return;
  }

  const of = CAP.ofertasEncomenda[state.port];
  if (!of || (of.atoMin && state.ato < of.atoMin)) {
    state.dialog = {
      idx: 0,
      lines: [{ ...speaker, texto: 'Não há encomendas especiais disponíveis neste porto agora. Que tal ouvir os boatos de preços?' }]
    };
    render();
    return;
  }

  state.dialog = {
    idx: 0,
    lines: [{ char: of.char, nome: of.nome, texto: of.texto }],
    choices: [
      {
        label: `Aceitar encomenda: ${of.enc.descricao}`,
        tags: of.adiantamento
          ? [`+${fmtMoeda(of.adiantamento)} agora`, `+${fmtMoeda(of.enc.bonus)} na entrega`]
          : [`+${fmtMoeda(of.enc.bonus)} na entrega`],
        fn: () => {
          if (of.enc.id === 'vidro' && getEspacoLivre() < 2) {
            showToast('Precisa de 2 espaços livres no porão!');
            return;
          }
          state.encomenda = { ...of.enc };
          if (of.adiantamento > 0) alterarPrata(of.adiantamento, `Adiantamento: ${of.enc.descricao}`);
          state.dialog = null;
          showToast('Encomenda aceita!');
          saveSnapshot();
          render();
        }
      },
      {
        label: 'Recusar por enquanto',
        tags: ['Sem compromisso'],
        fn: () => { state.dialog = null; render(); }
      }
    ]
  };
  render();
}

function conversaHistoricaPorto() {
  const cenasCap1 = {
    tiro: state.ato === 1
      ? [
          { char: 'milki', nome: 'Milki (Fiscal de Tiro)', texto: 'Os reis assírios cobram tributos pesados em prata e madeira. Por isso o porto cobra 2 siclos para entrar.' },
          { char: 'batnoam', nome: 'Batnoam (Casa Zakar)', texto: 'Quando eu quitar a dívida de 15 siclos do meu pai, terei liberdade para expandir nossas rotas pelo mar.' }
        ]
      : state.ato === 2
      ? [
          { char: 'milki', nome: 'Milki (Fiscal de Tiro)', texto: 'Os impostos assírios dobraram e a taxa de Tiro subiu para 3 siclos. Muitas famílias fenícias estão olhando para colônias no oeste.' },
          { char: 'adon', nome: 'Adon (Timoneiro)', texto: 'Chipre (Cítio) e Rodes estão abertas! O cobre e o vinho dão lucros excelentes para enfrentar essas taxas.' }
        ]
      : [
          { char: 'elissa', nome: 'Emissária de Elissa', texto: 'O rei Pigmalião entrou em conflito aberto com a princesa Elissa. Nos becos do cais, famílias preparam navios em segredo.' },
          { char: 'elissa', nome: 'Emissária de Elissa', texto: 'Partiremos para o norte da África fundar Qart-Hadasht — a "Cidade Nova" (Cartago). Quando estiver pronta, decida como partirá.' }
        ],
    biblos: [{ char: 'biblos_mestre', nome: 'Mestre Eshmun (Biblos)', texto: 'Biblos negocia madeira de cedro e papiro com o Egito há mais de mil anos. Nosso nome ficará para sempre ligado aos rolos de papel!' }],
    tanis: [{ char: 'neferet', nome: 'Neferet (Armazéns de Amon)', texto: 'Aqui no Egito, a lei permite que mulheres administrem terras e assinem contratos com o próprio selo. Se o barco é seu, negociamos de igual para igual.' }],
    citio: [{ char: 'citio_merc', nome: 'Baalshillem (Cítio)', texto: 'Cítio é nossa primeira grande colônia fenícia fora do continente. Daqui sai o cobre que abastece todo o Mediterrâneo Oriental.' }],
    rodes: [{ char: 'nikias', nome: 'Nikias (Rodes)', texto: 'Os navios fenícios trazem vidro, púrpura e uma escrita rápida de 22 letras. Logo toda a Grécia vai querer aprender esse alfabeto!' }]
  };

  const cenasCap2 = {
    cartago: state.ato === 1
      ? [
          { char: 'bomilcar', nome: 'Bomílcar (Conselho de Cartago)', texto: 'Cartago cresceu graças aos pactos com Útica e com as cidades etruscas. Junte 30 siclos para financiar uma expedição digna até Gadir.' },
          { char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)', texto: 'A prata da Ibéria tornará a Casa Zakar indispensável no Conselho. Vamos consolidar nossas viagens pelo Tirreno.' }
        ]
      : state.ato === 2
      ? [
          { char: 'bomilcar', nome: 'Bomílcar (Conselho de Cartago)', texto: 'Ouça bem, Hanon: o Segredo de Rota até Gadir é lei de Estado. Jamais revele as correntes do Estreito aos mercadores gregos de Siracusa.' },
          { char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)', texto: 'Mas Kallisto de Siracusa paga muito bem por prata e trigo... equilibrar lealdade e comércio será o maior desafio.' }
        ]
      : [
          { char: 'bomilcar', nome: 'Bomílcar (Conselho de Cartago)', texto: 'Em 545 a.C., frotas de Cartago e da Etrúria se reúnem contra o avanço grego perto da Córsega — todos temem uma grande batalha naval.' },
          { char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)', texto: 'A véspera de Alália exige uma escolha definitiva. Quando estiver pronto em Cartago, decidirei o legado da Casa Zakar.' }
        ],
    utica: [{ char: 'hanon', nome: 'Feitor de Útica', texto: 'Útica é ainda mais antiga que Cartago. Nossos armazéns de trigo e sal garantem abrigo seguro quando o mar fecha.' }],
    caere: [{ char: 'aruns', nome: 'Aruns (Artesão Etrusco de Caere)', texto: 'Etruscos e cartagineses escrevem tratados lado a lado em lâminas de ouro. Nosso bronze precisa do estanho que só vocês trazem do oeste!' }],
    siracusa: [{ char: 'kallisto', nome: 'Kallisto (Mercadora de Siracusa)', texto: 'Os conselheiros de Cartago só veem rivais, Hanon, mas o mar pertence a quem sabe trocar. Se trabalharmos juntos, uniremos a Sicília à Ibéria.' }],
    gadir: [{ char: 'mago_gadir', nome: 'Mago de Gadir (Feitor na Ibéria)', texto: 'Aqui além do Estreito, o oceano respira com marés gigantescas. Da serra ibérica descem a prata bruta e o estanho que movem o Mediterrâneo.' }]
  };

  const cenasCap3 = {
    cartago: state.ato === 1
      ? [
          { char: 'hasdrubal', nome: 'Hasdrúbal (Almirante do Porto Duplo)', texto: 'Nosso Porto Duplo abriga centenas de navios mercantes na bacia externa e a frota de guerra na ilha circular interna. Junte 45 siclos para ampliar sua frota!' },
          { char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'Cartago está no auge, mas precisamos de reservas fortes antes de abrir rotas até Atenas e Alexandria.' }
        ]
      : state.ato === 2
      ? [{ char: 'hasdrubal', nome: 'Hasdrúbal (Almirante do Porto Duplo)', texto: 'Atenas e Alexandria estão abertas, Arishat! Note como cada cidade trata mulheres mercadoras de modo distinto — e vigie as patrulhas romanas perto da Itália.' }]
      : [
          { char: 'hasdrubal', nome: 'Hasdrúbal (Almirante do Porto Duplo)', texto: '265 a.C.: a crise na Sicília explodiu. Roma não quer mais ser só parceira comercial — quer disputar o domínio do mar contra Cartago!' },
          { char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'A Primeira Guerra Púnica está às portas. Quando estiver pronta em Cartago, decidirei como preparar a Casa Zakar para Mago.' }
        ],
    siracusa: [{ char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'Siracusa fica bem no meio entre Cartago e Roma. Cada navio que atraca aqui sente a tensão crescente pelo controle da Sicília.' }],
    ostia: [{ char: 'quinto_fabio', nome: 'Quinto Fábio (Mercador Romano em Óstia)', texto: 'Por décadas, tratados entre Roma e Cartago garantiram paz no comércio. Mas jovens senadores em Roma já falam em construir frotas próprias de guerra.' }],
    atenas: [{ char: 'nicias', nome: 'Nicias (Parceiro Comercial em Atenas)', texto: 'No Pireu, a lei ateniense exige que um cidadão homem assine contratos públicos em nome de mulheres estrangeiras. Conte comigo como representante, Arishat.' }],
    alexandria: [{ char: 'demetrio', nome: 'Demétrio (Biblioteca de Alexandria)', texto: 'Bem-vinda a Alexandria, Arishat! Aqui, sob o brilho do Farol e da Biblioteca, mulheres assinam contratos livremente com o próprio selo, sem precisar de tutor.' }]
  };

  const cenasCap4 = {
    cartago: state.ato === 1
      ? [
          { char: 'hamilcar', nome: 'Hamilcar (Ferreiro de Cartago)', texto: '210 a.C.: a Segunda Guerra Púnica consome tudo. Sem trigo e ferro, o porto não aguenta o cerco romano.' },
          { char: 'sofonisba', nome: 'Sofonisba (Irmã de Mago)', texto: 'Junte 50 siclos para manter nosso navio firme, Mago. O futuro da Casa Zakar depende de atravessarmos esta tempestade.' }
        ]
      : state.ato === 2
      ? [
          { char: 'hamilcar', nome: 'Hamilcar (Ferreiro de Cartago)', texto: '170 a.C.: a paz que Roma impôs cobra tributos esmagadores em prata todo ano — por isso a taxa de Cartago subiu para 4 siclos.' },
          { char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)', texto: 'Gadir e Alexandria estão abertas como portos de fôlego e refúgio. Precisamos preparar o barco antes que Roma ataque de novo.' }
        ]
      : [
          { char: 'sofonisba', nome: 'Sofonisba (Irmã de Mago)', texto: '146 a.C.: as muralhas estão cercadas por Cipião e as chamas já alcançam o porto. Não dá mais para enriquecer, Mago — é hora de salvar o que resta!' },
          { char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)', texto: 'Quando o navio estiver pronto em Cartago, decidirei para onde fugiremos com nossa família e o Rolo das Rotas.' }
        ],
    utica: [{ char: 'sofonisba', nome: 'Sofonisba (Irmã de Mago)', texto: 'Útica cedeu à pressão romana para evitar ser destruída. Aqui ainda trocamos azeite e sal, mas sob olhares desconfiados.' }],
    siracusa: [{ char: 'cipiao', nome: 'Oficial Romano em Siracusa', texto: 'Siracusa agora responde a Roma. Todo barco púnico que atraca aqui paga taxa de guerra e está sujeito a inspeção.' }],
    gadir: [{ char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)', texto: 'Gadir foi fundada por nossos ancestrais fenícios séculos atrás. Mesmo longe, suas docas oferecem refúgio para o Rolo das Rotas.' }],
    alexandria: [{ char: 'berenice', nome: 'Berenice (Aliada em Alexandria)', texto: 'O Egito mantém neutralidade diante de Roma. Se Cartago cair, Mago, Alexandria sempre guardará as cartas náuticas de Arishat.' }]
  };

  const cenasCap5 = {
    gadir: [
      { char: 'aurelia', nome: 'Aurelia Zakar (Casa Zakar)', texto: 'Em Gadir ainda se fala púnico nos becos perto do mar, mas os contratos já são escritos em latim e pagos em denários romanos.' }
    ],
    nova_cartago: state.ato === 3
      ? [
          { char: 'hiempsal', nome: 'Hiempsal (Mestre de Obras em Nova Cartago)', texto: '14 d.C.: o novo cais de Cartago está pronto! Você foi convidada a entregar a carga simbólica da inauguração e decidir o destino final do Rolo das Rotas.' }
        ]
      : [
          { char: 'hiempsal', nome: 'Hiempsal (Mestre de Obras em Nova Cartago)', texto: 'Sobre as antigas pedras de Cartago erguemos uma nova metrópole portuária. Cada viga de cedro e cada barra de ferro reconstrói nossa história.' }
        ],
    ostia: [
      { char: 'marco_lucio', nome: 'Marco Lúcio (Procurador em Óstia)', texto: 'Sob a Pax Romana, um mesmo denário compra trigo no Egito, garum em Gadir e púrpura em Tiro. O Mediterrâneo virou o Mare Nostrum.' }
    ],
    alexandria: [
      { char: 'claudia_helena', nome: 'Cláudia Helena (Alexandria)', texto: 'Os comboios de trigo de Alexandria alimentam Roma inteira. E a Grande Biblioteca continua sendo o lugar mais seguro para guardar 850 anos de mapas.' }
    ],
    tiro: [
      { char: 'abdalonimo', nome: 'Abdalônimo (Velho Tintureiro em Tiro)', texto: 'Você traz o Sinete de Cornalina de volta a Tiro depois de oito séculos, Aurelia Zakar! O mar mudou de impérios, mas o cheiro da púrpura e o saber das estrelas permanecem.' }
    ]
  };

  const map = isCap5() ? cenasCap5 : isCap4() ? cenasCap4 : isCap3() ? cenasCap3 : isCap2() ? cenasCap2 : cenasCap1;
  state.dialog = { idx: 0, lines: map[state.port] || Object.values(map)[0] };
  render();
}

function cumprirMetaAto1() {
  const meta = isCap5() ? (CAP.metaAto1Siclos || 60) : isCap4() ? (CAP.metaAto1Siclos || 50) : isCap3() ? (CAP.metaAto1Siclos || 45) : isCap2() ? (CAP.metaAto1Siclos || 30) : 15;
  if (state.prata < meta || state.dividaPaga) return;

  const motivo = isCap5()
    ? 'Licença comercial imperial para todo o Mare Nostrum'
    : isCap4()
    ? 'Reforço emergencial e provisões de guerra em Cartago'
    : isCap3()
    ? 'Expansão da frota da Casa Zakar no Porto Duplo'
    : isCap2()
    ? 'Financiamento da expedição ao oeste em Cartago'
    : 'Quitação da dívida do pai em Tiro';

  alterarPrata(-meta, motivo);
  state.dividaPaga = true;
  playNarrativeSound('lyre');

  if (isCap5()) {
    addRolo('44 a.C. · Licença Imperial Obtida', 'Aurelia firmou licença comercial sob leis romanas por 60 denários. Agora pode navegar livremente ou avançar para 27 a.C. (Ato 2) em Gadir ou Nova Cartago.');
    showToast('Licença imperial obtida! Avance para 27 a.C. quando quiser.');
  } else if (isCap4()) {
    addRolo('210 a.C. · Bloqueio Superado', 'Mago garantiu 50 siclos para manter a embarcação inteira e abastecer Cartago. Agora pode continuar navegando ou avançar para 170 a.C. (Ato 2).');
    showToast('Frota mantida inteira! Você escolhe quando avançar para 170 a.C.');
  } else if (isCap3()) {
    addRolo('300 a.C. · Frota Expandida no Porto Duplo', 'Arishat investiu 45 siclos no auge de Cartago. Agora pode continuar negociando ou avançar para 285 a.C. (Ato 2) quando quiser.');
    showToast('Frota expandida! Você escolhe quando avançar para 285 a.C.');
  } else if (isCap2()) {
    addRolo('580 a.C. · Expedição Financiada', 'Hanon reuniu 30 siclos em Cartago para financiar a expedição ao Mediterrâneo Ocidental. Agora pode continuar navegando ou avançar para 565 a.C. (Ato 2).');
    showToast('Expedição financiada! Você escolhe quando avançar para 565 a.C.');
  } else {
    addRolo('830 a.C. · Dívida Quitada', 'Batnoam quitou a dívida do pai em Tiro. Agora pode continuar navegando livremente ou avançar para 822 a.C. (Ato 2) quando quiser.');
    showToast('Dívida quitada! Você escolhe quando avançar para 822 a.C.');
  }
  saveSnapshot();
  render();
}

function avancarAto2() {
  state.ato = 2;
  state.estacaoIdx = 0;
  state.viagensNaEstacao = 0;
  playNarrativeSound('lyre');

  if (isCap5()) {
    state.ano = -27;
    addRolo('27 a.C. · Pax Romana sob Augusto (Ato 2)', 'Alexandria e Tiro foram abertas! Aurelia pode finalmente voltar à terra natal de Batnoam com o Sinete de Cornalina.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'marco_lucio', nome: 'Marco Lúcio (Procurador em Óstia)', texto: 'Augusto instaurou a Pax Romana: patrulhas limparam os piratas e todo o Mediterrâneo está aberto até Alexandria e Tiro!' },
        { char: 'aurelia', nome: 'Aurelia Zakar (Casa Zakar)', texto: 'Tiro... onde nossa ancestral Batnoam começou há mais de 800 anos! Vamos explorar todo o Mare Nostrum no nosso ritmo.' }
      ]
    };
  } else if (isCap4()) {
    state.ano = 170;
    addRolo('170 a.C. · Paz Tensa e Dívida de Guerra (Ato 2)', 'Após a derrota na Segunda Guerra Púnica, Roma cobra tributos pesados de Cartago. Gadir e Alexandria foram abertas como rotas de sobrevivência e refúgio.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'hamilcar', nome: 'Hamilcar (Ferreiro de Cartago)', texto: 'A paz assinada com Roma nos sufoca em tributos: a taxa portuária de Cartago subiu para 4 siclos.' },
        { char: 'berenice', nome: 'Berenice (Aliada em Alexandria)', texto: 'Gadir no oeste e Alexandria no leste estão abertas, Mago. Use os portos neutros para recuperar fôlego!' }
      ]
    };
  } else if (isCap3()) {
    state.ano = 285;
    addRolo('285 a.C. · Rotas de Atenas e Alexandria (Ato 2)', 'Atenas (Pireu) e Alexandria (Egito helenístico) foram abertas! Em Alexandria mulheres assinam contratos livremente; em Atenas é preciso representante local.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'Nossas velas agora alcançam todo o Mediterrâneo! Atenas e Alexandria estão abertas para negócios.' },
        { char: 'demetrio', nome: 'Demétrio (Biblioteca de Alexandria)', texto: 'Os armazéns de trigo e papiro de Alexandria esperam seu selo, Arishat — e cuidado com os piratas perto de Creta!' }
      ]
    };
  } else if (isCap2()) {
    state.ano = 565;
    addRolo('565 a.C. · A Rota da Prata (Ato 2)', 'Siracusa (Sicília) e Gadir (sul da Espanha) foram abertas! O Conselho de Cartago impõe o Segredo de Rota contra os gregos.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'bomilcar', nome: 'Bomílcar (Conselho de Cartago)', texto: 'Sua frota está pronta, Hanon! Gadir (na Espanha) e Siracusa (na Sicília) estão abertas. Proteja o Segredo de Rota até a prata!' },
        { char: 'kallisto', nome: 'Kallisto (Mercadora de Siracusa)', texto: 'Se suas velas aportarem em Siracusa, encontraremos negócios que nem o Conselho imagina. Navegue no seu ritmo!' }
      ]
    };
  } else {
    state.ano = 822;
    addRolo('822 a.C. · Mar Aberto (Ato 2)', 'Cítio (Chipre) e Rodes (Mar Egeu) foram abertas. Os tributos assírios elevaram a taxa de Tiro para 3 siclos.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'batnoam', nome: 'Batnoam (Casa Zakar)', texto: 'Oito anos se passaram! Os assírios dobraram a pressão sobre Tiro, mas agora dominamos a navegação em mar aberto.' },
        { char: 'adon', nome: 'Adon (Timoneiro)', texto: 'Cítio (Chipre), Rodes (Egeu) e a melhoria de Remos Duplos estão liberados. Explore no seu ritmo!' }
      ]
    };
  }
  saveSnapshot();
  render();
}

function avancarAto3() {
  state.ato = 3;
  state.estacaoIdx = 2;
  state.viagensNaEstacao = 0;
  playNarrativeSound('lyre');

  if (isCap5()) {
    state.ano = 14;
    addRolo('14 d.C. · O Novo Cais de Cartago (Ato 3)', 'Nova Cartago inaugura seu grande cais reconstruído. Aurelia Zakar é convidada a entregar a carga simbólica e decidir o destino final do Rolo das Rotas.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'hiempsal', nome: 'Hiempsal (Mestre de Obras em Nova Cartago)', texto: '14 d.C.: o novo cais de Cartago está erguido! Os armazéns brilham ao sol e o convite de honra é seu, Aurelia Zakar.' },
        { char: 'aurelia', nome: 'Aurelia Zakar (Casa Zakar)', texto: 'Oito séculos depois de Batnoam, encerrarei a saga da Casa Zakar em Gadir ou Nova Cartago quando estiver pronta.' }
      ]
    };
  } else if (isCap4()) {
    state.ano = 146;
    addRolo('146 a.C. · O Cerco Final de Cartago (Ato 3)', 'Na Terceira Guerra Púnica, Cartago está cercada e prestes a cair. O objetivo passa a ser preparar o barco para a fuga final e salvar a Casa Zakar.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'sofonisba', nome: 'Sofonisba (Irmã de Mago)', texto: '146 a.C.: Cipião fechou o cerco em torno de Cartago! O porto está em chamas — não há mais tempo para lucro, só para sobreviver.' },
        { char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)', texto: 'Prepare o casco e a água se quiser fazer uma última viagem, e avise em Cartago quando estiver pronto para a fuga final.' }
      ]
    };
  } else if (isCap3()) {
    state.ano = 265;
    addRolo('265 a.C. · Crise na Sicília (Ato 3)', 'Às vésperas da Primeira Guerra Púnica (264 a.C.), Roma deixa de ser apenas parceira comercial e disputa o controle da Sicília com Cartago.');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'hasdrubal', nome: 'Hasdrúbal (Almirante do Porto Duplo)', texto: 'A crise na Sicília rompeu os tratados antigos! Roma prepara navios de guerra contra Cartago.' },
        { char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'Farei minhas últimas viagens de preparação e decidirei em Cartago como proteger o legado da Casa Zakar para Mago.' }
      ]
    };
  } else if (isCap2()) {
    state.ano = 545;
    addRolo('545 a.C. · Véspera de Alália (Ato 3)', 'A disputa pelo Mar Tirreno entre cartagineses, etruscos e gregos chega ao limite às vésperas da Batalha de Alália (c. 540 a.C.).');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'bomilcar', nome: 'Bomílcar (Conselho de Cartago)', texto: 'Os mares perto da Córsega fervem, Hanon! Cartago e os etruscos preparam a frota contra os colonos gregos.' },
        { char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)', texto: 'Faça suas últimas travessias de preparação e decida em Cartago o destino da Casa Zakar e do Segredo de Rota.' }
      ]
    };
  } else {
    state.ano = 814;
    addRolo('814 a.C. · Crise em Tiro (Ato 3)', 'O conflito entre o rei Pigmalião e a princesa Elissa divide Tiro. Famílias preparam navios para fundar Qart-Hadasht (Cartago).');
    state.dialog = {
      idx: 0,
      lines: [
        { char: 'elissa', nome: 'Emissária de Elissa', texto: 'Fale baixo, Batnoam. O rei Pigmalião cercou a princesa Elissa. Partiremos rumo ao oeste para fundar Cartago.' },
        { char: 'elissa', nome: 'Emissária de Elissa', texto: 'Faça suas últimas viagens de preparação e avise-nos em Tiro quando estiver pronta para a decisão final.' }
      ]
    };
  }
  saveSnapshot();
  render();
}

function abrirDilemaFinal() {
  if (isCap5()) {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'aurelia', nome: 'Aurelia Zakar (Casa Zakar)', texto: 'Na inauguração do Novo Cais de Cartago (15 d.C.), encerro oito séculos de rotas da nossa família. Qual será o destino final do Rolo das Rotas e do nome Zakar?' }],
      choices: [
        {
          label: '1. Assumir abertamente o sobrenome Zakar nos novos armazéns de Cartago',
          tags: ['Memória fenícia viva', 'Orgulho no Império Romano'],
          fn: () => finalizarCap('zakar')
        },
        {
          label: '2. Doar o Rolo das Rotas completo à Biblioteca de Alexandria',
          tags: ['850 anos preservados', 'Saber para futuros navegadores'],
          fn: () => finalizarCap('biblioteca')
        },
        {
          label: '3. Fundar uma escola de navegação unindo Tiro e Óstia',
          tags: ['Fecha o círculo de Batnoam', 'Ensina o mar e as estrelas'],
          fn: () => finalizarCap('escola')
        }
      ]
    };
  } else if (isCap4()) {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)', texto: 'Cartago cai em chamas em 146 a.C. Sob a fumaça do porto, qual rota de fuga garantirá o futuro da Casa Zakar para Aurelia (Capítulo 5)?' }],
      choices: [
        {
          label: '1. Fugir para Gadir levando sobreviventes e o Rolo das Rotas intacto',
          tags: ['Maior reputação no oeste (Cap. 5)', 'Diário completo com bônus de mercado'],
          fn: () => finalizarCap('gadir')
        },
        {
          label: '2. Fugir para Alexandria levando a prata e as cartas náuticas de Arishat',
          tags: ['+15 denários no Cap. 5', 'Barco bem equipado'],
          fn: () => finalizarCap('alexandria')
        },
        {
          label: '3. Negociar salvo-conduto em Siracusa para proteger a irmã Sofonisba',
          tags: ['Melhor relação com Roma (Cap. 5)', 'Taxas reduzidas em Óstia'],
          fn: () => finalizarCap('salvo_conduto')
        }
      ]
    };
  } else if (isCap3()) {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'Em 265 a.C., a guerra com Roma parece inevitável. Como prepararei a Casa Zakar para o futuro Capítulo 4 (Mago nas Guerras Púnicas)?' }],
      choices: [
        {
          label: '1. Reforçar a frota mercante de Cartago para furar futuros bloqueios',
          tags: ['Casco reforçado no Cap. 4', 'Maior velocidade'],
          fn: () => finalizarCap('frota')
        },
        {
          label: '2. Esconder parte das reservas e cartas náuticas em Alexandria',
          tags: ['Mais siclos de reserva no Cap. 4', 'Porto seguro no leste'],
          fn: () => finalizarCap('alexandria')
        },
        {
          label: '3. Manter pontes diplomáticas com famílias mercantes da Sicília e de Roma',
          tags: ['Taxas menores em portos neutros', 'Melhor reputação no Cap. 4'],
          fn: () => finalizarCap('diplomacia')
        }
      ]
    };
  } else if (isCap2()) {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)', texto: 'Às vésperas da Batalha de Alália (540 a.C.), o Conselho cobra posição sobre a Rota da Prata e Siracusa. Qual será o legado da Casa Zakar para Arishat?' }],
      choices: [
        {
          label: '1. Guardar o segredo para o Conselho de Cartago e romper com Siracusa',
          tags: ['Alta influência em Cartago no Cap. 3', 'Menor reputação grega'],
          fn: () => finalizarCap('conselho')
        },
        {
          label: '2. Casar-se com Kallisto e firmar casa mercantil mista Cartago–Siracusa',
          tags: ['Descontos e aliados gregos no Cap. 3', 'Taxa extra em Cartago'],
          fn: () => finalizarCap('kallisto')
        },
        {
          label: '3. Registrar as rotas no Rolo e doar prata para o porto duplo de Cartago',
          tags: ['Navio maior no Cap. 3', 'Reputação equilibrada'],
          fn: () => finalizarCap('porto_duplo')
        }
      ]
    };
  } else {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'batnoam', nome: 'Batnoam (Casa Zakar)', texto: 'A frota de Elissa zarpa esta noite sob a Estrela Fenícia. Como a Casa Zakar deixará Tiro rumo a Cartago?' }],
      choices: [
        { label: '1. Embarcar com Elissa salvando os artesãos da púrpura', tags: ['Prestígio político em Cartago', 'Oficinas de púrpura no Cap. 2'], fn: () => finalizarCap('purpura') },
        { label: '2. Partir como batedora independente com mapas e prata', tags: ['Mais prata inicial no Cap. 2', 'Rotas preservadas'], fn: () => finalizarCap('batedora') },
        { label: '3. Ficar uma última noite resgatando vizinhos endividados', tags: ['Tripulação extremamente leal', 'Alta reputação popular'], fn: () => finalizarCap('vizinhos') }
      ]
    };
  }
  render();
}

function finalizarCap(escolha) {
  state.escolhaFinal = escolha;
  if (isCap5()) state.ano = 15;
  state.dialog = null;
  state.screen = 'epilogue';
  playNarrativeSound('lyre');
  saveGame();
  render();
}

function avancarDialogo() {
  if (!state.dialog) return;
  if (state.dialog.idx < state.dialog.lines.length - 1) {
    state.dialog.idx++;
  } else if (!state.dialog.choices) {
    state.dialog = null;
  }
  render();
}

function execDialogChoice(idx) {
  if (state.dialog && state.dialog.choices && state.dialog.choices[idx]) {
    state.dialog.choices[idx].fn();
  }
}

// ==================== NAVEGAÇÃO, INVERNO (MARE CLAUSUM) E EVENTOS ====================
function tentarZarpar(destId) {
  if (destId === state.port) return;
  if (state.suprimentos < 2) {
    showToast('Compre água na aba Barco antes de zarpar!');
    return;
  }

  if (getEstacao() === 'Inverno') {
    const body = document.getElementById('inverno-body');
    body.innerHTML = `
      <p>Estamos no <strong>Inverno (Mare Clausum — mar fechado)</strong>. Na Antiguidade, quase nenhum navio zarpava nessa estação por causa das tempestades severas.</p>
      <div class="space-y-2 pt-1">
        <button data-action="invernar" class="btn-mar w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm">
          ⚓ Invernar no porto (${state.prata >= 2 ? fmtMoeda(2) : 'sem saldo — abrigo simples'}) — pula seguro para a Primavera
        </button>
        <button data-action="arriscar-inverno" data-dest="${destId}" class="btn-terracota w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm">
          🌊 Arriscar navegar para ${CAP.ports[destId].nome} mesmo no Inverno
        </button>
      </div>`;
    openModal('modal-inverno');
    return;
  }

  iniciarViagem(destId, false);
}

function invernarNoPorto() {
  closeModal('modal-inverno');
  if (state.prata >= 2) alterarPrata(-2, `Estadia de inverno (Mare Clausum) em ${CAP.ports[state.port].nome}`);
  state.estacaoIdx = 0;
  state.viagensNaEstacao = 0;
  addRolo('Mare Clausum (Inverno)', 'No Mediterrâneo Antigo, o inverno era chamado de Mare Clausum ("mar fechado"), quando os barcos aguardavam a primavera em porto seguro.');
  showToast('A primavera chegou! O mar está aberto novamente.');
  saveSnapshot();
  render();
}

function iniciarViagem(destId, riscoInverno) {
  playNarrativeSound('sail');
  const r = getRoute(state.port, destId);
  const dias = getDiasViagem(state.port, destId);

  state.sailFrom = state.port;
  state.sailTo = destId;
  state.sailDay = 0;
  state.sailTarget = dias;
  state.sailPts = r.pts;
  state.shipPos = { x: r.pts[0][0], y: r.pts[0][1] };
  state.seaEvent = null;
  state.seaEventDone = false;
  state.bonusVelocidade = !!state.melhorias.velas;
  state.riscoInverno = !!riscoInverno;
  state.screen = 'sea';
  updateAmbientMode();
  render();
  passoMar();
}

function interpPts(pts, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const idx = clamped * (pts.length - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(pts.length - 1, i0 + 1);
  const f = idx - i0;
  return {
    x: pts[i0][0] + (pts[i1][0] - pts[i0][0]) * f,
    y: pts[i0][1] + (pts[i1][1] - pts[i0][1]) * f
  };
}

function passoMar() {
  if (state.screen !== 'sea' || state.seaEvent) return;
  setTimeout(() => {
    if (state.screen !== 'sea' || state.seaEvent) return;
    state.sailDay++;
    if (state.suprimentos > 0) state.suprimentos--;
    else {
      alterarCasco(-15, false);
      showToast('Sem água! Casco danificado!');
    }

    if (state.casco <= 0) {
      state.screen = 'shipwreck';
      updateAmbientMode();
      render();
      return;
    }

    state.shipPos = interpPts(state.sailPts, state.sailDay / state.sailTarget);
    const shipG = document.getElementById('map-ship-group');
    if (shipG) shipG.setAttribute('transform', `translate(${state.shipPos.x}, ${state.shipPos.y})`);
    updateHUD();

    const meio = Math.max(2, Math.floor(state.sailTarget / 2));
    if (!state.seaEventDone && state.sailDay === meio && state.sailTarget >= 4) {
      state.seaEventDone = true;
      sortearEventoMar();
      return;
    }

    if (state.sailDay >= state.sailTarget) {
      if (!isCap2() && !isCap3() && !isCap4() && !isCap5() && state.sailTo === 'tanis') {
        state.seaEvent = 'delta';
        setAtmosphere('fog');
        render();
        return;
      }
      if (isCap2() && state.sailTo === 'gadir') {
        state.seaEvent = 'neblina_estreito';
        setAtmosphere('fog');
        render();
        return;
      }
      if (isCap4() && state.sailTo === 'cartago') {
        state.seaEvent = 'bloqueio_cartago';
        setAtmosphere('night');
        render();
        return;
      }
      atracar(state.sailTo);
      return;
    }
    passoMar();
  }, 650);
}

function sortearEventoMar() {
  const est = getEstacao();
  const r = Math.random();

  if (isCap5()) {
    if (state.riscoInverno || (est === 'Outono' && r < 0.45)) {
      state.seaEvent = 'tempestade_outono';
      setAtmosphere('wind');
      playNarrativeSound('storm');
    } else if (r < 0.45) {
      state.seaEvent = 'patrulha_antipirataria';
      setAtmosphere('normal');
    } else if (r < 0.78) {
      state.seaEvent = 'comboio_imperial';
      setAtmosphere('normal');
    } else {
      state.seaEvent = 'calmaria';
      setAtmosphere('normal');
    }
    render();
    return;
  }

  if (isCap4()) {
    if (state.riscoInverno || (est === 'Outono' && r < 0.42)) {
      state.seaEvent = 'inverno';
      setAtmosphere('wind');
      playNarrativeSound('storm');
    } else if ((state.sailTo === 'siracusa' || state.sailFrom === 'siracusa' || state.sailTo === 'utica' || state.sailFrom === 'cartago') && r < 0.58) {
      state.seaEvent = 'inspecao_romana';
      setAtmosphere('wind');
    } else if (r < 0.55) {
      state.seaEvent = 'vento';
      setAtmosphere('wind');
    } else {
      state.seaEvent = 'calmaria';
      setAtmosphere('normal');
    }
    render();
    return;
  }

  if (isCap3()) {
    if (state.riscoInverno || (est === 'Outono' && r < 0.42)) {
      state.seaEvent = 'tempestade_jonico';
      setAtmosphere('wind');
      playNarrativeSound('storm');
    } else if ((state.sailTo === 'alexandria' || state.sailFrom === 'alexandria' || state.sailTo === 'atenas') && r < 0.5) {
      state.seaEvent = 'piratas_creta';
      setAtmosphere('night');
    } else if ((state.sailTo === 'ostia' || state.sailFrom === 'ostia' || state.sailTo === 'siracusa') && r < 0.55) {
      state.seaEvent = 'patrulha_romana';
      setAtmosphere('wind');
    } else if (r < 0.55) {
      state.seaEvent = 'tempestade_jonico';
      setAtmosphere('wind');
      playNarrativeSound('storm');
    } else {
      state.seaEvent = 'calmaria';
      setAtmosphere('normal');
    }
    render();
    return;
  }

  if (isCap2()) {
    if (state.riscoInverno || (est === 'Outono' && r < 0.42)) {
      state.seaEvent = 'tempestade_tirreno';
      setAtmosphere('wind');
      playNarrativeSound('storm');
    } else if (state.ato >= 2 && (state.sailTo === 'gadir' || state.sailFrom === 'gadir' || state.sailTo === 'siracusa') && r < 0.5) {
      state.seaEvent = 'navios_gregos';
      setAtmosphere('night');
    } else if ((state.sailTo === 'caere' || state.sailFrom === 'caere') && r < 0.5) {
      state.seaEvent = 'tempestade_tirreno';
      setAtmosphere('wind');
      playNarrativeSound('storm');
    } else if (r < 0.55) {
      state.seaEvent = 'calmaria';
      setAtmosphere('normal');
    } else {
      state.seaEvent = 'vento';
      setAtmosphere('wind');
    }
    render();
    return;
  }

  if (state.riscoInverno || (est === 'Outono' && r < 0.45)) {
    state.seaEvent = 'inverno';
    setAtmosphere('wind');
    playNarrativeSound('storm');
  } else if (state.ato >= 2 && (state.sailFrom === 'tiro' || state.sailTo === 'tiro') && r < 0.4) {
    state.seaEvent = 'coletores';
    setAtmosphere('wind');
  } else if ((state.sailTo === 'rodes' || state.sailFrom === 'rodes') && r < 0.4) {
    state.seaEvent = 'grego';
    setAtmosphere('normal');
  } else if ((state.sailTo === 'rodes' || state.sailTo === 'citio') && r < 0.65) {
    state.seaEvent = 'calmaria';
    setAtmosphere('normal');
  } else if (r < 0.5) {
    state.seaEvent = 'estrela';
    setAtmosphere('night');
  } else {
    state.seaEvent = 'vento';
    setAtmosphere('wind');
  }
  render();
}

function resolverEventoMar(ev, op) {
  if (ev === 'estrela') {
    if (op === 'A') state.sailTarget += 1;
    else {
      state.sailTarget = Math.max(state.sailDay + 1, state.sailTarget - 1);
      state.bonusVelocidade = true;
      alterarCasco(-15, true);
      if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'trincado';
      addRolo('Estrela Fenícia', 'Os fenícios navegavam à noite guiados pela Estrela Polar, chamada pelos gregos de Estrela Fenícia.');
    }
  } else if (ev === 'delta') {
    if (op === 'A' && state.prata >= 3) {
      alterarPrata(-3, 'Prático egípcio no Delta do Nilo');
      state.reputacao++;
    } else if (op === 'B' && state.cargo.cedro >= 1) {
      state.cargo.cedro--;
      state.reputacao++;
      state.extrato.unshift({ motivo: 'Escambo no Delta: 1 cedro pelo prático', delta: 0, saldo: state.prata });
    } else {
      alterarCasco(-20, false);
      if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'quebrado';
      if (state.suprimentos > 0) state.suprimentos--;
    }
  } else if (ev === 'neblina_estreito') {
    if (op === 'A' && state.prata >= 3) {
      alterarPrata(-3, 'Prático das correntes do Estreito em Gadir');
      state.reputacao++;
    } else if (op === 'B') {
      if (!state.melhorias.remos) state.sailTarget += 1;
      else showToast('Remos do Estreito venceram a neblina sem atraso!');
    } else {
      alterarCasco(-20, true);
      if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'quebrado';
    }
  } else if (ev === 'patrulha_antipirataria') {
    if (op === 'A' && state.prata >= 3) {
      alterarPrata(-3, 'Imposto alfandegário de patrulha romana antipirataria');
      state.reputacao++;
    } else if (op === 'B' && state.reputacao >= 2) {
      showToast('Sua reputação romana liberou passagem sem taxas!');
    } else {
      state.sailTarget += 1;
      showToast('Aguardando vistoria completa da patrulha (+1 dia).');
    }
  } else if (ev === 'comboio_imperial') {
    if (op === 'A') {
      state.sailTarget += 1;
      state.reputacao++;
      showToast('Navegando em segurança sob escolta do comboio imperial.');
    } else {
      state.sailTarget = Math.max(state.sailDay + 1, state.sailTarget - 1);
      state.bonusVelocidade = true;
      alterarCasco(-12, true);
    }
  } else if (ev === 'bloqueio_cartago') {
    if (op === 'A') {
      if (state.melhorias.remos) {
        showToast('Remos Silenciosos furaram o bloqueio sem dano!');
        state.bonusVelocidade = true;
      } else {
        alterarCasco(-18, true);
        if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'trincado';
      }
    } else if (op === 'B' && state.prata >= 4) {
      alterarPrata(-4, 'Suborno a fiscal romano no bloqueio de Cartago');
    } else {
      const k = Object.keys(state.cargo).find(x => state.cargo[x] > 0);
      if (k) {
        state.cargo[k]--;
        state.extrato.unshift({ motivo: `Bloqueio de Cartago: 1 ${CAP.products[k].nome} lançado como distração`, delta: 0, saldo: state.prata });
      }
    }
  } else if (ev === 'inspecao_romana') {
    if (op === 'A' && state.prata >= 4) {
      alterarPrata(-4, 'Taxa de inspeção de carga em alto-mar (Roma)');
    } else if (op === 'B') {
      const k = Object.keys(state.cargo).find(x => state.cargo[x] > 0);
      if (k) {
        state.cargo[k]--;
        state.extrato.unshift({ motivo: `Inspeção romana: 1 ${CAP.products[k].nome} apreendido`, delta: 0, saldo: state.prata });
      }
    } else {
      alterarCasco(-15, true);
      if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'trincado';
    }
  } else if (ev === 'navios_gregos') {
    if (op === 'A') {
      state.sailTarget += 2;
      state.reputacao++;
      addRolo('Segredo de Rota Preservado', 'Hanon mudou o rumo na escuridão para despistar navios gregos que seguiam o rastro da prata até Gadir.');
      showToast('Rastro despistado! Segredo de Rota preservado.');
    } else {
      state.segredoGuardado = false;
      alterarPrata(3, 'Troca rápida de sinais e água com barco grego');
      addRolo('Contato Grego em Alto-Mar', 'Hanon aceitou trocar sinais com mercadores gregos em alto-mar, arriscando o sigilo exigido pelo Conselho de Cartago.');
    }
  } else if (ev === 'piratas_creta') {
    if (op === 'A' && state.prata >= 4) {
      alterarPrata(-4, 'Resgate para afastar piratas perto de Creta');
    } else if (op === 'B') {
      if (state.melhorias.remos) showToast('Remos de Escolta escaparam dos piratas sem dano!');
      else {
        alterarCasco(-18, true);
        if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'trincado';
      }
    } else {
      const k = Object.keys(state.cargo).find(x => state.cargo[x] > 0);
      if (k) {
        state.cargo[k]--;
        state.extrato.unshift({ motivo: `Piratas de Creta: 1 ${CAP.products[k].nome} entregue`, delta: 0, saldo: state.prata });
      }
    }
  } else if (ev === 'patrulha_romana') {
    if (op === 'A' && state.prata >= 3) alterarPrata(-3, 'Inspeção de patrulha naval romana no sul da Itália');
    else {
      state.sailTarget += 2;
      showToast('Contornando patrulha romana pelo mar aberto (+2 dias).');
    }
  } else if (ev === 'tempestade_tirreno' || ev === 'tempestade_jonico' || ev === 'tempestade_outono' || ev === 'inverno') {
    if (op === 'A') {
      const k = Object.keys(state.cargo).find(x => state.cargo[x] > 0);
      if (k) {
        state.cargo[k]--;
        state.extrato.unshift({ motivo: `Tempestade: 1 ${CAP.products[k].nome} lançado ao mar`, delta: 0, saldo: state.prata });
      }
    } else {
      alterarCasco(-20, true);
      if (state.encomenda && state.encomenda.fragil) state.encomenda.estado = 'quebrado';
    }
  } else if (ev === 'coletores') {
    if (op === 'A' && state.prata >= 3) alterarPrata(-3, 'Tributo a coletores assírios no mar');
    else state.sailTarget += 2;
  } else if (ev === 'vento') {
    if (op === 'A') {
      if (!state.melhorias.remos) alterarCasco(-15, true);
      else showToast('Remos venceram o vento sem dano!');
    } else {
      state.sailTarget += 2;
    }
  } else if (ev === 'calmaria') {
    if (op === 'A') {
      if (!state.melhorias.remos) state.sailTarget += 1;
      else showToast('Remos anularam o atraso da calmaria!');
    } else {
      if (!state.melhorias.remos) alterarCasco(-10, true);
    }
  } else if (ev === 'grego') {
    if (op === 'A') {
      state.sailTarget += 1;
      alterarPrata(3, 'Recompensa por socorrer barco grego à deriva');
      state.reputacao++;
      playNarrativeSound('lyre');
    }
  }

  if (state.casco <= 0) {
    state.screen = 'shipwreck';
    updateAmbientMode();
    render();
    return;
  }
  setAtmosphere('normal');
  state.seaEvent = null;
  if (ev === 'delta') { atracar('tanis'); return; }
  if (ev === 'neblina_estreito') { atracar('gadir'); return; }
  if (ev === 'bloqueio_cartago') { atracar('cartago'); return; }
  render();
  passoMar();
}

function atracar(portId) {
  setAtmosphere('normal');
  state.screen = 'port';
  state.port = portId;
  state.portTab = 'conversar';
  state.dadoMercado = null;
  state.taxaPagaNoPorto = false;
  state.viagensTotais++;
  if (!state.portosVisitados.includes(portId)) state.portosVisitados.push(portId);

  state.viagensNaEstacao += (state.sailTarget >= 7 ? 2 : 1);
  if (state.viagensNaEstacao >= 2) {
    state.viagensNaEstacao = 0;
    state.estacaoIdx = (state.estacaoIdx + 1) % CAP.estacoes.length;
  }

  updateAmbientMode();
  saveSnapshot();
  render();

  if (temCargaVendavel()) {
    abrirPopupDado();
  } else {
    const taxa = getTaxaPorto(portId);
    if (state.prata >= taxa) alterarPrata(-taxa, `Taxa portuária em ${CAP.ports[portId].nome}`);
    state.taxaPagaNoPorto = true;
    saveSnapshot();
    updateHUD();
  }
}

function setAtmosphere(mode) {
  const el = document.getElementById('scene-atmosphere');
  if (!el) return;
  if (mode === 'night') el.style.background = 'radial-gradient(circle at 50% 20%, rgba(12,26,56,0.42), rgba(5,12,28,0.75))';
  else if (mode === 'fog') el.style.background = 'linear-gradient(180deg, rgba(220,210,185,0.28), rgba(165,145,105,0.48))';
  else if (mode === 'wind') el.style.background = 'linear-gradient(135deg, rgba(16,44,73,0.45), rgba(10,24,42,0.58))';
  else el.style.background = 'transparent';
}

// ==================== CRÔNICA COMPLETA DAS 5 GERAÇÕES ====================
function montarCronica5Geracoes() {
  const s1 = lerSavePorChave(CAP1_STORAGE_KEY);
  const s2 = lerSavePorChave(CAP2_STORAGE_KEY);
  const s3 = lerSavePorChave(CAP3_STORAGE_KEY);
  const s4 = lerSavePorChave(CAP4_STORAGE_KEY);

  return [
    {
      gen: '1ª Geração · 830 – 814 a.C.',
      nome: 'Batnoam Zakar (Tiro → Cartago)',
      legado: s1?.escolhaFinal && CAP1_DATA.legados[s1.escolhaFinal]
        ? CAP1_DATA.legados[s1.escolhaFinal]
        : 'Capítulo 1 ainda não concluído neste navegador.'
    },
    {
      gen: '2ª Geração · 580 – 540 a.C.',
      nome: 'Hanon Zakar (A Rota da Prata)',
      legado: s2?.escolhaFinal && CAP2_DATA.legados[s2.escolhaFinal]
        ? CAP2_DATA.legados[s2.escolhaFinal]
        : 'Capítulo 2 ainda não concluído neste navegador.'
    },
    {
      gen: '3ª Geração · 300 – 265 a.C.',
      nome: 'Arishat Zakar (O Auge em Cartago)',
      legado: s3?.escolhaFinal && CAP3_DATA.legados[s3.escolhaFinal]
        ? CAP3_DATA.legados[s3.escolhaFinal]
        : 'Capítulo 3 ainda não concluído neste navegador.'
    },
    {
      gen: '4ª Geração · 210 – 146 a.C.',
      nome: 'Mago Zakar (Guerras Púnicas)',
      legado: s4?.escolhaFinal && CAP4_DATA.legados[s4.escolhaFinal]
        ? CAP4_DATA.legados[s4.escolhaFinal]
        : 'Capítulo 4 ainda não concluído neste navegador.'
    },
    {
      gen: '5ª Geração · 44 a.C. – 15 d.C.',
      nome: 'Aurelia Zakar (Sob o Mar Romano)',
      legado: state.escolhaFinal && CAP5_DATA.legados[state.escolhaFinal]
        ? CAP5_DATA.legados[state.escolhaFinal]
        : 'Capítulo 5 concluído.'
    }
  ];
}

// ==================== RENDERIZAÇÃO PRINCIPAL ====================
function updateHUD() {
  document.getElementById('hud-prata').textContent = fmtMoeda(state.prata);
  document.getElementById('hud-porao').textContent = `${getPoraoUsado()}/${getMaxPorao()}`;
  document.getElementById('hud-sup').textContent = `${state.suprimentos} ${state.suprimentos === 1 ? 'dia' : 'dias'}`;
  document.getElementById('hud-casco').textContent = `${state.casco}%`;
  const bar = document.getElementById('hud-casco-bar');
  bar.style.width = `${state.casco}%`;
  bar.className = `h-full transition-all duration-300 ${state.casco > 50 ? 'bg-emerald-400' : state.casco > 25 ? 'bg-amber-400' : 'bg-rose-500'}`;
  document.getElementById('hud-era').textContent = `${getEstacao()} · ${fmtAno(state.ano)}`;
  document.getElementById('badge-rolo').textContent = state.rolo.length;
}

const ERA_DESCRICOES = {
  cap1: 'Batnoam parte de Tiro para quitar a dívida do pai e traça as primeiras rotas entre o Levante, Chipre, Egito e Rodes.',
  cap2: 'Em Cartago, Hanon disputa o segredo da Rota da Prata até Gadir enquanto tensões crescem entre cartagineses, etruscos e gregos.',
  cap3: 'No auge do Porto Duplo, Arishat conecta Cartago, Óstia, Atenas e Alexandria antes da crise que antecede as Guerras Púnicas.',
  cap4: 'Em meio ao cerco de Roma, Mago fura bloqueios navais para abastecer Cartago e decidir como salvar a família e o Rolo.',
  cap5: 'Sob o Mare Nostrum romano, Aurelia liga Gadir, Nova Cartago, Óstia, Alexandria e Tiro para encerrar a saga de 850 anos.'
};

function getEraSaveData(capId) {
  const data = CHAPTER_DATA_MAP[capId];
  if (!data || !data.storageKey) return null;
  const raw = lerSavePorChave(data.storageKey);
  if (!raw || !isValidSaveData(raw, data)) return null;
  return raw;
}

function isEraConcluida(capId) {
  const save = getEraSaveData(capId);
  return Boolean(save && save.escolhaFinal);
}

function isEraDesbloqueada(capId) {
  if (DESBLOQUEAR_TODAS_ERAS) return true;
  const idx = CHAPTER_ORDER.indexOf(capId);
  if (idx <= 0) return true;
  if (getEraSaveData(capId)) return true;
  const prevId = CHAPTER_ORDER[idx - 1];
  return isEraConcluida(prevId);
}

function getHerancaParaEra(capId) {
  if (capId === 'cap2') {
    const h = lerHerancaCap1();
    return h && CAP2_DATA.herancasCap1?.[h] ? CAP2_DATA.herancasCap1[h] : null;
  }
  if (capId === 'cap3') {
    const h = lerHerancaCap2();
    return h && CAP3_DATA.herancasCap2?.[h] ? CAP3_DATA.herancasCap2[h] : null;
  }
  if (capId === 'cap4') {
    const h = lerHerancaCap3();
    return h && CAP4_DATA.herancasCap3?.[h] ? CAP4_DATA.herancasCap3[h] : null;
  }
  if (capId === 'cap5') {
    const h = lerHerancaCap4();
    return h && CAP5_DATA.herancasCap4?.[h] ? CAP5_DATA.herancasCap4[h] : null;
  }
  return null;
}

function getSaveAtivoCapa() {
  let melhor = null;
  for (const id of CHAPTER_ORDER) {
    const save = getEraSaveData(id);
    if (!save || save.escolhaFinal) continue;
    const ts = Number(save.updatedAt || 0);
    if (!melhor || ts >= melhor.ts) {
      const capData = CHAPTER_DATA_MAP[id];
      const portNome = capData?.ports?.[save.port]?.nome || capData?.ports?.[capData.portoInicial]?.nome || '';
      const num = CHAPTER_ORDER.indexOf(id) + 1;
      melhor = { capId: id, save, ts, capLabel: `Cap. ${num}`, portNome };
    }
  }
  return melhor;
}

function renderTitleOverlay(overlay) {
  const saveAtivo = getSaveAtivoCapa();
  const hasContinuar = Boolean(saveAtivo);
  const subSave = hasContinuar
    ? `${saveAtivo.capLabel}${saveAtivo.portNome ? ` · ${saveAtivo.portNome}` : ''}`
    : '';

  overlay.innerHTML = `
    <div class="w-full h-full flex items-end md:items-center justify-start px-5 sm:px-10 lg:px-16 pb-8 sm:pb-12 md:pb-0 pt-16">
      <div class="max-w-md w-full space-y-5 text-left">
        <div class="flex items-center gap-3.5">
          <div class="capa-emblema shrink-0">
            <img src="${SINETE_IMAGE}" alt="Sinete de Cornalina da Casa Zakar" class="w-full h-full rounded-full object-cover" />
          </div>
          <div class="min-w-0">
            <div class="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e2bf79]">Casa Zakar · Saga Interativa</div>
            <div class="text-xs sm:text-[13px] text-[#d9ccb3] font-medium mt-0.5">Eras do Mediterrâneo · 830 a.C. – 15 d.C.</div>
          </div>
        </div>

        <div class="space-y-2">
          <h1 class="capa-titulo font-serif-title text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-wide leading-[1.05]">ROTA FENÍCIA</h1>
          <p class="text-sm sm:text-[15px] text-[#e7dbc4] leading-relaxed drop-shadow">
            Navegue pelo mar antigo, negocie sob o vento das estações e conduza cinco gerações de mercadores entre Tiro, Cartago e Roma.
          </p>
        </div>

        <div class="flex flex-col gap-2.5 max-w-xs sm:max-w-[300px] pt-1">
          ${hasContinuar
            ? `<button data-action="continuar-capa" data-chapter="${saveAtivo.capId}" class="capa-btn-primario w-full px-5 py-3 rounded-xl text-left flex items-center justify-between gap-3">
                <div>
                  <div class="font-extrabold text-sm sm:text-[15px] leading-tight">Continuar Jornada</div>
                  <div class="text-[11px] font-semibold text-[#2d1e0c] mt-0.5">${subSave}</div>
                </div>
                <span class="text-lg font-bold">→</span>
              </button>`
            : `<button data-action="iniciar-jogo" class="capa-btn-primario w-full px-5 py-3 rounded-xl font-extrabold text-sm sm:text-[15px] flex items-center justify-between gap-3">
                <span>Iniciar Jornada</span>
                <span class="text-lg font-bold">→</span>
              </button>`
          }
          <button data-action="abrir-eras" class="capa-btn-secundario w-full px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-between gap-3">
            <span>Eras do Mediterrâneo</span>
            <span class="text-[#c9a25e] text-xs font-semibold">5 gerações</span>
          </button>
          <button data-action="open-modal" data-modal="modal-ajuda" class="capa-btn-terciario w-full px-5 py-2 rounded-xl font-semibold text-xs sm:text-[13px] flex items-center justify-between gap-3">
            <span>Como jogar</span>
            <span class="text-[#c9a25e]/80">Guia rápido</span>
          </button>
        </div>
      </div>
    </div>`;
}

function renderErasOverlay(overlay) {
  const cards = CAPITULOS_LISTA.map((meta, idx) => {
    const capId = meta.id;
    const capData = CHAPTER_DATA_MAP[capId] || {};
    const num = idx + 1;
    const periodo = meta.periodo || capData.periodo || '';
    const tituloCurto = (meta.titulo || `Cap. ${num}`).replace(/^Cap\.\s*\d+\s*·\s*/i, '');
    const protagonista = capData.protagonista || 'Casa Zakar';
    const desc = ERA_DESCRICOES[capId] || capData.subtitulo || '';
    const desbloqueada = isEraDesbloqueada(capId);
    const save = getEraSaveData(capId);
    const concluida = Boolean(save && save.escolhaFinal);
    const emAndamento = Boolean(save && !save.escolhaFinal);
    const heranca = getHerancaParaEra(capId);

    let statusBadge = '';
    if (!desbloqueada) {
      statusBadge = '<span class="px-2 py-0.5 rounded-full bg-black/40 border border-white/15 text-[#b7aa95] text-[10px] font-bold">Bloqueada</span>';
    } else if (concluida) {
      statusBadge = '<span class="px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/45 text-emerald-200 text-[10px] font-bold">Concluída</span>';
    } else if (emAndamento) {
      statusBadge = '<span class="px-2 py-0.5 rounded-full bg-[#6e2753]/90 border border-[#e2bf79]/60 text-[#fde68a] text-[10px] font-bold">Em andamento</span>';
    } else {
      statusBadge = '<span class="px-2 py-0.5 rounded-full bg-[#193854] border border-[#c9a25e]/45 text-[#fde68a] text-[10px] font-bold">Disponível</span>';
    }

    const portoAtual = emAndamento && capData.ports?.[save.port]?.nome ? ` · Porto: ${capData.ports[save.port].nome}` : '';

    return `
      <article class="era-card ${desbloqueada ? '' : 'era-card-locked'} rounded-2xl p-4 flex flex-col justify-between gap-3">
        <div class="space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#c9a25e]">Era ${num} · ${periodo}</div>
              <h3 class="font-serif-title text-sm sm:text-base font-extrabold text-[#f6ecd9] leading-snug mt-0.5">${tituloCurto}</h3>
            </div>
            ${statusBadge}
          </div>

          <div class="text-[11px] font-semibold text-[#e2bf79]">Protagonista: <span class="text-[#f4ead5]">${protagonista}</span>${portoAtual}</div>
          <p class="text-xs text-[#d5c8b0] leading-relaxed">${desc}</p>

          ${heranca
            ? `<div class="rounded-lg bg-[#0b1824]/75 border border-[#c9a25e]/35 px-2.5 py-1.5 text-[11px] text-[#e7dbc4]">
                <span class="font-bold text-[#fde68a]">Herança ativa:</span> ${heranca.titulo}
              </div>`
            : num > 1 && desbloqueada
            ? `<div class="rounded-lg bg-[#0b1824]/55 border border-[#c9a25e]/20 px-2.5 py-1.5 text-[11px] text-[#c9bca4]">
                Início equilibrado padrão disponível (sem exigir save anterior).
              </div>`
            : ''
          }
        </div>

        <div class="pt-1">
          ${!desbloqueada
            ? `<button disabled class="w-full py-2 rounded-xl bg-black/35 border border-white/15 text-[#b7aa95] text-xs font-bold cursor-not-allowed">Bloqueado · Conclua a era anterior</button>`
            : emAndamento
            ? `<div class="grid grid-cols-[1fr_auto] gap-2">
                <button data-action="continuar-era" data-chapter="${capId}" class="btn-ouro py-2 px-3 rounded-xl text-xs font-extrabold">Continuar</button>
                <button data-action="jogar-era" data-chapter="${capId}" class="btn-bronze-outline py-2 px-3 rounded-xl text-xs font-bold">Reiniciar</button>
              </div>`
            : `<button data-action="jogar-era" data-chapter="${capId}" class="${concluida ? 'btn-mar' : 'btn-ouro'} w-full py-2 rounded-xl text-xs font-extrabold">${concluida ? 'Rejogar Era' : 'Jogar Era'}</button>`
          }
        </div>
      </article>`;
  }).join('');

  overlay.innerHTML = `
    <div class="eras-backdrop w-full h-full flex flex-col overflow-hidden">
      <header class="hud-glass px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 shrink-0">
        <button data-action="voltar-titulo" class="hud-btn px-3 py-1.5 rounded-lg text-[#fde68a] text-xs font-semibold flex items-center gap-1.5 shrink-0">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
          <span>Voltar à Capa</span>
        </button>

        <h2 class="font-serif-title text-sm sm:text-lg font-extrabold text-[#fde68a] tracking-wide truncate">Eras do Mediterrâneo</h2>

        <div class="flex items-center gap-2 shrink-0">
          ${DESBLOQUEAR_TODAS_ERAS
            ? '<span class="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#6e2753]/85 border border-[#c9a25e]/55 text-[#fde68a] text-[10.5px] font-bold">Modo teste: 5 eras liberadas</span>'
            : '<span class="hidden sm:inline text-[11px] text-[#c9bca4] font-semibold">5 Gerações</span>'}
        </div>
      </header>

      <div class="flex-1 overflow-y-auto thin-scroll px-4 sm:px-6 lg:px-10 py-5 sm:py-7">
        <div class="max-w-6xl mx-auto space-y-4">
          <div class="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p class="text-xs sm:text-sm text-[#d9ccb3]">Escolha uma era da Casa Zakar para iniciar sua travessia ou retomar uma jornada salva.</p>
            </div>
            ${DESBLOQUEAR_TODAS_ERAS ? '<span class="sm:hidden inline-flex items-center px-2.5 py-1 rounded-full bg-[#6e2753]/85 border border-[#c9a25e]/55 text-[#fde68a] text-[10.5px] font-bold">Modo teste: 5 eras liberadas</span>' : ''}
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            ${cards}
          </div>
        </div>
      </div>
    </div>`;
}

function render() {
  try {
    updateHUD();
    const header = document.getElementById('hud-header');
    const visual = document.getElementById('scene-visual');
    const overlay = document.getElementById('scene-overlay');
    const panel = document.getElementById('bottom-panel');
    const floating = document.getElementById('stage-floating');
    const btnMapa = document.getElementById('btn-ver-mapa');
    const encPill = document.getElementById('stage-encomenda-pill');
    const hudStats = document.getElementById('hud-stats');
    const btnSoundTop = document.getElementById('btn-sound-top');
    const btnRolo = document.getElementById('hud-rolo-btn');
    const btnMenu = document.getElementById('hud-menu-btn');

    const isTitle = state.screen === 'title';
    const isEras = state.screen === 'eras';

    if (header) header.classList.toggle('hidden', isEras);
    if (hudStats) hudStats.classList.toggle('hidden', isTitle || isEras);
    if (btnSoundTop) btnSoundTop.classList.toggle('hidden', !isTitle);
    if (btnRolo) btnRolo.classList.toggle('hidden', isTitle || isEras);
    if (btnMenu) btnMenu.classList.toggle('hidden', isTitle || isEras);

    if (state.encomenda) {
      encPill.textContent = `Encomenda: ${state.encomenda.descricao}`;
      encPill.classList.remove('hidden');
    } else {
      encPill.classList.add('hidden');
    }

    const mapMarkup = () => getMapSVG({
      state,
      ports: CAP.ports,
      routes: CAP.routes,
      portosAto1: CAP.portosAto1,
      mapRegion: CAP.mapRegion || 'oriental',
      isModal: false
    });

    if (isTitle) {
      visual.innerHTML = `<div class="relative w-full h-full overflow-hidden">
        <img src="${CAPA_IMAGE}" alt="Rota Fenícia: Eras do Mediterrâneo" class="w-full h-full object-cover object-right md:object-center block" loading="eager" decoding="async" />
        <div class="title-backdrop-scrim pointer-events-none absolute inset-0"></div>
      </div>`;
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.className = 'absolute inset-0 z-20 overflow-y-auto';
      renderTitleOverlay(overlay);
      return;
    }

    if (isEras) {
      visual.innerHTML = '';
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.className = 'absolute inset-0 z-20 overflow-hidden';
      renderErasOverlay(overlay);
      return;
    }

    overlay.className = 'hidden absolute inset-0 z-20 flex items-center justify-center p-2.5 sm:p-4 pt-14 overflow-y-auto bg-black/35';

    if (state.screen === 'shipwreck') {
      visual.innerHTML = mapMarkup();
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.classList.remove('hidden');
      const navio = CAP.navio || 'Estrela de Tiro';
      const protag = isCap5() ? 'Aurelia Zakar' : isCap4() ? 'Mago Zakar' : isCap3() ? 'Arishat Zakar' : isCap2() ? 'Hanon Zakar' : 'Batnoam';
      overlay.innerHTML = `
        <div class="petroleo-modal rounded-2xl max-w-md w-full p-6 text-center space-y-4">
          <h2 class="text-xl font-extrabold text-rose-300">O Casco Não Resistiu!</h2>
          <p class="text-xs sm:text-sm text-[#e7dbc4]">O <em>${navio}</em> foi rebocado ao último porto seguro, mas ${protag} salvou o Sinete de Cornalina e o Rolo das Rotas.</p>
          <button data-action="retomar-porto" class="btn-ouro w-full py-3 rounded-xl font-extrabold text-sm">Retomar do Último Porto</button>
        </div>`;
      return;
    }

    if (state.screen === 'epilogue') {
      visual.innerHTML = mapMarkup();
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.classList.remove('hidden');

      if (isCap5()) {
        const cronica = montarCronica5Geracoes();
        resumoLegadoAtual = [
          'CRÔNICA COMPLETA DA CASA ZAKAR (830 a.C. – 15 d.C.)',
          'Rota Fenícia: Eras do Mediterrâneo — Saga das 5 Gerações',
          `Dificuldade (Cap. 5): ${getDifficultyConfig().nome} | Viagens: ${state.viagensTotais} | Saldo final: ${fmtMoeda(state.prata)} | Portos: ${state.portosVisitados.length}/5`,
          '',
          ...cronica.map(item => `• ${item.gen} — ${item.nome}\n  ${item.legado}`)
        ].join('\n');

        overlay.innerHTML = `
          <div class="petroleo-modal rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-3.5 max-h-[84dvh] overflow-y-auto thin-scroll">
            <div class="flex items-center justify-between border-b border-[#c9a25e]/35 pb-3">
              <div>
                <div class="text-xs font-bold text-[#c9a25e] uppercase">Saga Encerrada · 830 a.C. – 15 d.C.</div>
                <h2 class="text-lg sm:text-xl font-extrabold text-[#fde68a]">Crônica Completa da Casa Zakar</h2>
              </div>
              <div class="sinete w-12 h-12 rounded-full overflow-hidden border-2 border-[#c9a25e] shrink-0"><img src="${SINETE_IMAGE}" alt="Sinete de Cornalina" class="w-full h-full object-cover" /></div>
            </div>

            <p class="text-xs sm:text-sm italic text-[#e7dbc4] petroleo-card-soft p-3 rounded-xl">
              "De Batnoam em Tiro até Aurelia no Mare Nostrum: 850 anos de viagens, línguas, moedas e escolhas que atravessaram todo o Mediterrâneo."
            </p>

            <div class="grid grid-cols-3 gap-2 text-center text-xs">
              <div class="petroleo-card p-2 rounded-xl"><div class="font-bold text-[#fde68a] text-base">${state.viagensTotais}</div>Viagens (Cap. 5)</div>
              <div class="petroleo-card p-2 rounded-xl"><div class="font-bold text-[#fde68a] text-base">${fmtMoeda(state.prata)}</div>Saldo Final</div>
              <div class="petroleo-card p-2 rounded-xl"><div class="font-bold text-emerald-300 text-base">${state.portosVisitados.length}/5</div>Portos</div>
            </div>

            <div class="space-y-2 text-left">
              <div class="text-[11px] font-bold uppercase tracking-wide text-[#c9a25e]">Linha do Tempo das 5 Gerações (Batnoam → Hanon → Arishat → Mago → Aurelia)</div>
              ${cronica.map(item => `
                <div class="petroleo-card rounded-xl p-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-1">
                    <span class="font-bold text-xs text-[#fde68a]">${item.nome}</span>
                    <span class="text-[10px] font-bold text-[#c9a25e]">${item.gen}</span>
                  </div>
                  <p class="text-[11px] text-[#d9ccb3] mt-0.5 leading-snug">${item.legado}</p>
                </div>`).join('')}
            </div>

            <div class="flex flex-wrap gap-2 justify-end pt-1">
              <button data-action="copiar-resumo" class="btn-mar px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm">Copiar Crônica de Estudos</button>
              <button data-action="voltar-titulo" class="btn-ouro px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm shadow">Seleção de Capítulos</button>
              <button data-action="iniciar-jogo" class="btn-purpura px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm">Rejogar Cap. 5</button>
            </div>
          </div>`;
      } else {
        const epMeta = isCap4()
          ? {
              tag: '146 a.C. · Rolo das Rotas (Cap. 4)',
              titulo: 'Legado de Mago Zakar',
              citacao: '"Cartago arde atrás de nós, mas as rotas e o sangue da Casa Zakar sobrevivem ao cerco. Que Aurelia encontre um novo amanhecer no Mar Romano." — Mago Zakar',
              rotuloLegado: 'Herança gravada para o Cap. 5 (Aurelia):',
              nextAction: 'iniciar-cap5-heranca',
              nextLabel: 'Seguir para o Cap. 5 (Aurelia)',
              resumo: `ROTA FENÍCIA: ERAS DO MEDITERRÂNEO — CAPÍTULO 4 CONCLUÍDO (146 a.C.)\nProtagonista: Mago Zakar (Casa Zakar) | Dificuldade: ${getDifficultyConfig().nome}\nViagens: ${state.viagensTotais} | Prata final: ${fmtMoeda(state.prata)} | Portos: ${state.portosVisitados.length}/5\nAliada: ${state.amizadeBerenice ? 'Berenice (Alexandria)' : '—'}\nLegado para Aurelia (Cap. 5): ${CAP.legados[state.escolhaFinal] || ''}`
            }
          : isCap3()
          ? {
              tag: '265 a.C. · Rolo das Rotas (Cap. 3)',
              titulo: 'Legado de Arishat Zakar',
              citacao: '"De Cartago a Alexandria, de Óstia a Atenas, vi o auge do nosso mar e a tempestade que Roma traz. Mago, use o que preparei para atravessar a guerra." — Arishat Zakar',
              rotuloLegado: 'Herança gravada para o Cap. 4 (Mago):',
              nextAction: 'iniciar-cap4-heranca',
              nextLabel: 'Seguir para o Cap. 4 (Mago)',
              resumo: `ROTA FENÍCIA: ERAS DO MEDITERRÂNEO — CAPÍTULO 3 CONCLUÍDO (265 a.C.)\nProtagonista: Arishat Zakar (Casa Zakar) | Dificuldade: ${getDifficultyConfig().nome}\nViagens: ${state.viagensTotais} | Prata final: ${fmtMoeda(state.prata)} | Portos: ${state.portosVisitados.length}/5\nParceria: ${state.parceiroNicias ? 'Nicias (Atenas)' : '—'}\nLegado para Mago (Cap. 4): ${CAP.legados[state.escolhaFinal] || ''}`
            }
          : isCap2()
          ? {
              tag: '540 a.C. · Rolo das Rotas (Cap. 2)',
              titulo: 'Legado de Hanon Zakar',
              citacao: '"Das minas de Gadir aos cais de Cartago e Siracusa, a Casa Zakar cruzou todo o mar ocidental. Guarde este Rolo, Arishat: o próximo capítulo pertence a você." — Hanon Zakar',
              rotuloLegado: 'Herança gravada para o Cap. 3 (Arishat):',
              nextAction: 'iniciar-cap3-heranca',
              nextLabel: 'Seguir para o Cap. 3 (Arishat)',
              resumo: `ROTA FENÍCIA: ERAS DO MEDITERRÂNEO — CAPÍTULO 2 CONCLUÍDO (540 a.C.)\nProtagonista: Hanon Zakar (Casa Zakar) | Dificuldade: ${getDifficultyConfig().nome}\nViagens: ${state.viagensTotais} | Prata final: ${fmtMoeda(state.prata)} | Portos: ${state.portosVisitados.length}/5\nParceria: ${state.amizadeKallisto ? 'Kallisto (Siracusa)' : '—'}\nLegado para Arishat (Cap. 3): ${CAP.legados[state.escolhaFinal] || ''}`
            }
          : {
              tag: '814 a.C. · Rolo das Rotas',
              titulo: 'Legado da Casa Zakar',
              citacao: '"Deixo Tiro sob a Estrela Fenícia rumo a Qart-Hadasht (Cartago). Que meus descendentes guardem estas rotas e nunca esqueçam os povos que este mar uniu." — Batnoam',
              rotuloLegado: 'Decisão Final:',
              nextAction: 'iniciar-cap2-heranca',
              nextLabel: 'Seguir para o Cap. 2 (Cartago)',
              resumo: `ROTA FENÍCIA: ERAS DO MEDITERRÂNEO — CAPÍTULO 1 CONCLUÍDO (814 a.C.)\nProtagonista: Batnoam (Casa Zakar) | Dificuldade: ${getDifficultyConfig().nome}\nViagens: ${state.viagensTotais} | Prata final: ${fmtMoeda(state.prata)} | Portos: ${state.portosVisitados.length}/5\nAlianças: ${state.amizadeNeferet ? 'Neferet (Egito)' : '—'} | ${state.ensinouAlfabeto ? 'Alfabeto em Rodes' : '—'}\nLegado para Cartago (Cap. 2): ${CAP.legados[state.escolhaFinal] || ''}`
            };

        resumoLegadoAtual = epMeta.resumo;
        overlay.innerHTML = `
          <div class="petroleo-modal rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 max-h-[84dvh] overflow-y-auto thin-scroll">
            <div class="flex items-center justify-between border-b border-[#c9a25e]/35 pb-3">
              <div>
                <div class="text-xs font-bold text-[#c9a25e] uppercase">${epMeta.tag}</div>
                <h2 class="text-xl font-extrabold text-[#fde68a]">${epMeta.titulo}</h2>
              </div>
              <div class="sinete w-12 h-12 rounded-full overflow-hidden border-2 border-[#c9a25e] shrink-0"><img src="${SINETE_IMAGE}" alt="Sinete de Cornalina" class="w-full h-full object-cover" /></div>
            </div>
            <p class="text-xs sm:text-sm italic text-[#e7dbc4] petroleo-card-soft p-3 rounded-xl">${epMeta.citacao}</p>
            <div class="grid grid-cols-3 gap-2 text-center text-xs">
              <div class="petroleo-card p-2 rounded-xl"><div class="font-bold text-[#fde68a] text-base">${state.viagensTotais}</div>Viagens</div>
              <div class="petroleo-card p-2 rounded-xl"><div class="font-bold text-[#fde68a] text-base">${fmtMoeda(state.prata)}</div>Prata Final</div>
              <div class="petroleo-card p-2 rounded-xl"><div class="font-bold text-emerald-300 text-base">${state.portosVisitados.length}/5</div>Portos</div>
            </div>
            <div class="text-xs sm:text-sm petroleo-card p-3 rounded-xl text-[#f4ead5]">
              <strong class="text-[#fde68a]">${epMeta.rotuloLegado}</strong> ${CAP.legados[state.escolhaFinal] || ''}
            </div>
            <div class="flex flex-wrap gap-2 justify-end pt-1">
              <button data-action="copiar-resumo" class="btn-mar px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm">Copiar Resumo</button>
              <button data-action="${epMeta.nextAction}" class="btn-ouro px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm shadow">${epMeta.nextLabel}</button>
              <button data-action="iniciar-jogo" class="btn-purpura px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm">Jogar Novamente</button>
            </div>
          </div>`;
      }
      return;
    }

    overlay.classList.add('hidden');
    floating.classList.remove('hidden');
    panel.classList.remove('hidden');

    if (state.screen === 'port') {
      visual.innerHTML = getPortSVG(state.port, CAP.id);
      btnMapa.classList.remove('hidden');
      document.getElementById('stage-pill').textContent = `${CAP.ports[state.port].nome} · ${CAP.ports[state.port].regiao} — Ato ${state.ato} · ${fmtAno(state.ano)}`;
      if (state.dialog) renderDialogPanel(panel);
      else renderPortPanel(panel);
    } else if (state.screen === 'sea') {
      visual.innerHTML = mapMarkup();
      btnMapa.classList.add('hidden');
      document.getElementById('stage-pill').textContent = `No Mar: ${CAP.ports[state.sailFrom].nome} → ${CAP.ports[state.sailTo].nome} — Dia ${state.sailDay} de ${state.sailTarget}`;
      renderSeaPanel(panel);
    }
  } catch (err) {
    console.error('Erro de renderização:', err);
  }
}

function copiarResumo() {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(resumoLegadoAtual).then(() => {
        showToast(isCap5() ? 'Crônica de estudos copiada!' : 'Resumo do legado copiado!');
      }).catch(() => fallbackCopy());
    } else {
      fallbackCopy();
    }
  } catch (e) {
    showToast('Não foi possível copiar.');
  }
}

function fallbackCopy() {
  const ta = document.createElement('textarea');
  ta.value = resumoLegadoAtual;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  showToast(isCap5() ? 'Crônica de estudos copiada!' : 'Resumo do legado copiado!');
}

function renderDialogPanel(panel) {
  const d = state.dialog;
  const line = d.lines[d.idx];
  const isLast = d.idx === d.lines.length - 1;
  const choicesHTML = (isLast && d.choices)
    ? `<div class="grid sm:grid-cols-${d.choices.length > 2 ? '3' : '2'} gap-2.5 pt-2">
        ${d.choices.map((c, i) => `
          <button data-action="dialog-choice" data-idx="${i}" class="choice-btn text-left p-3 rounded-xl">
            <div class="font-bold text-xs sm:text-sm text-[#fde68a]">${c.label}</div>
            <div class="flex flex-wrap gap-1 mt-1">${c.tags.map(t => `<span class="px-2 py-0.5 rounded-full bg-[#c9a25e]/20 border border-[#c9a25e]/40 text-[#fde68a] text-[10px] font-semibold">${t}</span>`).join('')}</div>
          </button>`).join('')}
      </div>`
    : `<div class="flex justify-end pt-2">
        <button data-action="avancar-dialogo" class="btn-ouro px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shadow">${isLast ? 'Continuar ✓' : 'Próximo →'}</button>
      </div>`;

  panel.innerHTML = `
    <div class="p-3 sm:p-4 overflow-y-auto thin-scroll flex-1 flex items-center">
      <div class="panel-inner-wide space-y-2.5">
        <div class="flex items-start gap-3.5 sm:gap-4">
          <div class="shrink-0">
            <div class="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl p-0.5 bg-gradient-to-br from-[#f2d089] via-[#c9a25e] to-[#785524] shadow-xl">
              <div class="w-full h-full rounded-[14px] overflow-hidden bg-[#0b1824]">
                ${getPortraitSVG(line.char)}
              </div>
            </div>
          </div>
          <div class="petroleo-card rounded-2xl p-3.5 sm:p-4 flex-1 min-w-0">
            <div class="text-xs sm:text-[13px] font-extrabold text-[#c9a25e] uppercase tracking-wider">${line.nome}</div>
            <p class="text-sm sm:text-[15.5px] font-medium text-[#f6ecd9] mt-1.5 leading-relaxed">"${line.texto}"</p>
          </div>
        </div>
        ${choicesHTML}
      </div>
    </div>`;
}

function getPortConversationPortrait() {
  const protagonist = isCap5() ? 'aurelia' : isCap4() ? 'mago_zakar' : isCap3() ? 'arishat' : isCap2() ? 'hanon' : 'batnoam';
  if (state.port === CAP.portoInicial) {
    return { id: protagonist, label: CAP.protagonista || 'Capitã' };
  }
  const boato = CAP.boatos && CAP.boatos[state.port];
  if (boato && boato.char) {
    return { id: boato.char, label: boato.nome || CAP.ports[state.port]?.nome || '' };
  }
  return { id: protagonist, label: CAP.protagonista || 'Capitã' };
}

function renderPortPanel(panel) {
  const p = CAP.ports[state.port];
  const tab = (id, label) => `<button data-action="port-tab" data-tab="${id}" class="px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition ${state.portTab === id ? 'border-[#e2bf79] text-[#fde68a] bg-[#13283b]/90' : 'border-transparent text-[#c9bca4] hover:text-[#f4ead5] hover:bg-[#13283b]/45'}">${label}</button>`;
  let body = '';

  if (state.portTab === 'conversar') {
    const noPortoAvanco = isPortoAvanco();
    const metaValor = isCap5() ? (CAP.metaAto1Siclos || 60) : isCap4() ? (CAP.metaAto1Siclos || 50) : isCap3() ? (CAP.metaAto1Siclos || 45) : isCap2() ? (CAP.metaAto1Siclos || 30) : 15;
    const podeAto2 = noPortoAvanco && state.ato === 1 && state.dividaPaga;
    const podeAto3 = isCap5()
      ? (noPortoAvanco && state.ato === 2 && (state.portosVisitados.includes('tiro') || state.portosVisitados.includes('alexandria') || state.viagensTotais >= 3))
      : isCap4()
      ? (noPortoAvanco && state.ato === 2 && (state.portosVisitados.includes('gadir') || state.portosVisitados.includes('alexandria') || state.viagensTotais >= 3))
      : isCap3()
      ? (noPortoAvanco && state.ato === 2 && (state.portosVisitados.includes('atenas') || state.portosVisitados.includes('alexandria') || state.viagensTotais >= 3))
      : isCap2()
      ? (noPortoAvanco && state.ato === 2 && (state.portosVisitados.includes('siracusa') || state.portosVisitados.includes('gadir') || state.viagensTotais >= 3))
      : (noPortoAvanco && state.ato === 2 && (state.portosVisitados.includes('citio') || state.portosVisitados.includes('rodes') || state.viagensTotais >= 3));

    const meta = isCap5()
      ? (state.ato === 1
          ? (!state.dividaPaga ? 'Objetivo: Junte 60 denários e firme a licença imperial em Gadir ou Nova Cartago.' : 'Licença obtida! Navegue no seu ritmo ou avance para 27 a.C. (Ato 2) em Gadir ou Nova Cartago.')
          : state.ato === 2
          ? 'Ato 2 (27 a.C.): Explore Alexandria e Tiro sob a Pax Romana e avance para 14 d.C. em Gadir ou Nova Cartago.'
          : 'Ato 3 (14 d.C.): O Novo Cais de Cartago. Entregue a carga simbólica e decida o destino final do Rolo das Rotas.')
      : isCap4()
      ? (state.ato === 1
          ? (!state.dividaPaga ? 'Objetivo: Fure o bloqueio, abasteça Cartago e junte 50 siclos para manter o barco inteiro.' : 'Frota preservada! Navegue no seu ritmo ou avance para 170 a.C. (Ato 2) em Cartago.')
          : state.ato === 2
          ? 'Ato 2 (170 a.C.): Use Gadir e Alexandria para sobreviver à dívida de guerra e avance para 146 a.C. em Cartago.'
          : 'Ato 3 (146 a.C.): O Cerco Final de Cartago. Prepare seu barco e decida a rota de fuga da Casa Zakar.')
      : isCap3()
      ? (state.ato === 1
          ? (!state.dividaPaga ? 'Objetivo: Expanda os negócios entre Cartago, Siracusa e Óstia até acumular 45 siclos.' : 'Frota expandida! Navegue no seu ritmo ou avance para 285 a.C. (Ato 2) em Cartago.')
          : state.ato === 2
          ? 'Ato 2 (285 a.C.): Explore Atenas e Alexandria no seu ritmo e avance para 265 a.C. em Cartago quando quiser.'
          : 'Ato 3 (265 a.C.): Crise na Sicília (véspera da 1ª Guerra Púnica). Decida o destino da Casa Zakar em Cartago.')
      : isCap2()
      ? (state.ato === 1
          ? (!state.dividaPaga ? 'Objetivo: Consolide a frota e junte 30 siclos em Cartago para financiar a expedição ao oeste.' : 'Expedição financiada! Navegue no seu ritmo ou avance para 565 a.C. (Ato 2) em Cartago.')
          : state.ato === 2
          ? 'Ato 2 (565 a.C.): Explore Siracusa e Gadir, negocie a Rota da Prata e avance para 545 a.C. em Cartago quando quiser.'
          : 'Ato 3 (545 a.C.): Véspera da Batalha de Alália. Prepare sua frota e decida o legado da Casa Zakar em Cartago.')
      : (state.ato === 1
          ? (!state.dividaPaga ? 'Objetivo: Junte 15 siclos e quite a dívida do pai em Tiro.' : 'Dívida quitada! Navegue no seu ritmo ou avance para 822 a.C. (Ato 2) em Tiro.')
          : state.ato === 2
          ? 'Ato 2 (822 a.C.): Explore Chipre e Rodes no seu ritmo antes de avançar para 814 a.C.'
          : 'Ato 3 (814 a.C.): Prepare seu barco e decida em Tiro como partir para fundar Cartago.');

    const labelMetaBtn = isCap5()
      ? 'Firmar Licença Imperial (60 denários)'
      : isCap4()
      ? 'Garantir Provisões e Barco (50 siclos)'
      : isCap3()
      ? 'Expandir Frota do Porto Duplo (45 siclos)'
      : isCap2()
      ? 'Financiar Expedição ao Oeste (30 siclos)'
      : 'Pagar Dívida do Pai (15 siclos)';
    const labelAto2 = isCap5() ? '★ Avançar para 27 a.C. (Ato 2)' : isCap4() ? '★ Avançar para 170 a.C. (Ato 2)' : isCap3() ? '★ Avançar para 285 a.C. (Ato 2)' : isCap2() ? '★ Avançar para 565 a.C. (Ato 2)' : '★ Avançar para 822 a.C. (Ato 2)';
    const labelAto3 = isCap5() ? '★ Avançar para 14 d.C. (Ato 3)' : isCap4() ? '★ Avançar para 146 a.C. (Ato 3)' : isCap3() ? '★ Avançar para 265 a.C. (Ato 3)' : isCap2() ? '★ Avançar para 545 a.C. (Ato 3)' : '★ Avançar para 814 a.C. (Ato 3)';
    const labelFinal = isCap5() ? 'Decidir o Destino do Rolo das Rotas' : isCap4() ? 'Decidir a Fuga Final de Cartago' : isCap3() ? 'Decidir o Futuro para Mago' : isCap2() ? 'Decidir o Destino da Casa Zakar' : 'Decidir a Partida para Cartago';

    const portraitInfo = getPortConversationPortrait();
    const acaoPrincipalHTML = noPortoAvanco && state.ato === 1 && !state.dividaPaga
      ? `<button data-action="pagar-divida" ${state.prata < metaValor ? 'disabled' : ''} class="btn-ouro w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-extrabold shadow disabled:opacity-45">${labelMetaBtn}</button>`
      : podeAto2
      ? `<button data-action="avancar-ato2" class="btn-ouro w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-extrabold shadow">${labelAto2}</button>`
      : podeAto3
      ? `<button data-action="avancar-ato3" class="btn-ouro w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-extrabold shadow">${labelAto3}</button>`
      : noPortoAvanco && state.ato === 3
      ? `<button data-action="dilema-final" class="btn-terracota w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-extrabold shadow">${labelFinal}</button>`
      : '';

    body = `
      <div class="panel-inner-wide h-full flex items-center">
        <div class="petroleo-card rounded-2xl p-3.5 sm:p-4 lg:p-5 w-full flex flex-col md:flex-row md:items-center gap-4 lg:gap-5">
          <div class="flex items-center gap-3.5 md:contents">
            <div class="shrink-0 flex flex-col items-center gap-1.5">
              <div class="w-24 h-24 sm:w-[120px] sm:h-[120px] lg:w-[126px] lg:h-[126px] rounded-2xl p-[3px] bg-gradient-to-br from-[#f2d089] via-[#c9a25e] to-[#785524] shadow-xl">
                <div class="w-full h-full rounded-[13px] overflow-hidden bg-[#0b1824]">
                  ${getPortraitSVG(portraitInfo.id)}
                </div>
              </div>
              <span class="text-[11px] font-semibold text-[#d9ccb3] tracking-wide max-w-[126px] truncate">${portraitInfo.label}</span>
            </div>
            <div class="flex-1 min-w-0 space-y-2.5">
              <p class="text-[13px] sm:text-[15px] font-medium text-[#f6ecd9] leading-relaxed">${p.desc}</p>
              <div class="rounded-xl bg-[#0b1824]/80 border border-[#c9a25e]/40 border-l-[3px] border-l-[#e2bf79] px-3.5 py-2.5 text-xs sm:text-[13.5px] font-semibold text-[#fde68a] leading-snug">
                ${meta}
              </div>
            </div>
          </div>
          <div class="flex flex-col gap-2 shrink-0 md:w-64 lg:w-72">
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 gap-2">
              <button data-action="ouvir-boato" class="btn-mar px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold text-left flex items-center justify-between gap-2">
                <span>Boatos e preços</span>
                <span class="text-[#e2bf79] text-xs">→</span>
              </button>
              <button data-action="abrir-encomenda" class="btn-purpura px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold text-left flex items-center justify-between gap-2">
                <span>Encomenda Especial</span>
                <span class="text-[#fde68a] text-xs">→</span>
              </button>
              <button data-action="historia-local" class="btn-bronze-outline col-span-2 sm:col-span-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold text-left flex items-center justify-between gap-2">
                <span>História local</span>
                <span class="text-[#e2bf79] text-xs">→</span>
              </button>
            </div>
            ${acaoPrincipalHTML}
          </div>
        </div>
      </div>`;
  } else if (state.portTab === 'mercado') {
    const poraoItens = Object.entries(state.cargo || {})
      .filter(([pid, q]) => q > 0 && CAP.products[pid])
      .map(([pid, qty]) => ({ pid, qty, pr: CAP.products[pid] }));
    const maxP = getMaxPorao();
    const usado = Math.max(0, maxP - getEspacoLivre());
    const aguaExtra = Math.max(0, state.suprimentos - 4);
    const encEspaco = (state.encomenda && state.encomenda.id === 'vidro') ? 2 : 0;
    const temEncomendaAtiva = Boolean(state.encomenda);
    const encDestinoNome = state.encomenda && CAP.ports[state.encomenda.destino] ? CAP.ports[state.encomenda.destino].nome : '';
    const encDescricao = state.encomenda ? (state.encomenda.descricao || `Entrega em ${encDestinoNome || 'destino'}`) : '';
    const encEspacoLabel = encEspaco > 0 ? `${encEspaco} esp.` : 'Contrato';

    body = `
      <div class="panel-inner-wide h-full flex flex-col justify-center gap-2.5">
        <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] gap-3 items-start">
          <!-- Coluna Esquerda (~62%): Mercadorias do Porto -->
          <div class="space-y-2.5 min-w-0">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs sm:text-[13px] text-[#d9ccb3]">
                Mercadorias locais para comércio (taxa portuária aqui: <strong class="text-[#fde68a]">${fmtMoeda(getTaxaPorto(state.port))}</strong>).
              </div>
              ${temCargaVendavel() ? '<button data-action="abrir-dado" class="btn-purpura px-4 py-2 rounded-xl text-xs font-bold shadow">Rolar Dado / Vender Carga</button>' : ''}
            </div>
            <div class="mercado-cards-grid">
              ${p.compra.map(pid => {
                const pr = CAP.products[pid];
                const preco = pr.compra[state.port];
                return `<div class="petroleo-card rounded-xl p-3 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-12 h-12 rounded-xl bg-[#0b1824] border border-[#c9a25e]/45 flex items-center justify-center shrink-0">
                      ${getProductIconHTML(pid, pr.emoji, 'w-11 h-11')}
                    </div>
                    <div class="min-w-0">
                      <div class="font-bold text-xs sm:text-[14px] text-[#f6ecd9] leading-snug">${pr.nome}</div>
                      <div class="text-xs text-[#d9ccb3] mt-0.5 leading-snug">Compra: <strong class="text-[#fde68a]">${fmtMoeda(preco)}</strong></div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button data-action="comprar-produto" data-pid="${pid}" data-delta="-1" class="w-8 h-8 rounded-lg bg-[#0b1824] border border-[#c9a25e]/45 text-[#f4ead5] text-sm font-bold hover:border-[#fde68a]">−</button>
                    <span class="w-6 text-center font-extrabold text-sm sm:text-base text-[#fde68a]">${state.cargo[pid] || 0}</span>
                    <button data-action="comprar-produto" data-pid="${pid}" data-delta="1" class="w-8 h-8 rounded-lg bg-[#c9a25e] text-[#0b1824] text-sm font-extrabold hover:bg-[#e2bf79]">+</button>
                  </div>
                </div>`;
              }).join('')}
            </div>
          </div>

          <!-- Coluna Direita (~38%): Seu Porão -->
          <div class="petroleo-card-soft rounded-2xl p-3 sm:p-3.5 space-y-2.5 min-w-0">
            <div class="flex items-center justify-between gap-2 border-b border-[#c9a25e]/25 pb-2">
              <div class="font-bold text-xs sm:text-[13px] text-[#fde68a] tracking-wide uppercase">Seu Porão</div>
              <span class="text-[11px] sm:text-xs font-semibold text-[#d9ccb3]">${usado}/${maxP} espaços</span>
            </div>
            ${poraoItens.length || aguaExtra > 0 || temEncomendaAtiva
              ? `<div class="space-y-1.5">
                  ${poraoItens.map(({ pid, qty, pr }) => `
                    <div class="flex items-center justify-between gap-2 rounded-lg bg-[#0b1824]/70 border border-[#c9a25e]/20 px-2.5 py-1.5">
                      <div class="flex items-center gap-2 min-w-0">
                        <div class="w-8 h-8 rounded-md bg-[#13283b] border border-[#c9a25e]/30 flex items-center justify-center shrink-0">
                          ${getProductIconHTML(pid, pr.emoji, 'w-6 h-6')}
                        </div>
                        <span class="text-xs sm:text-[13px] font-semibold text-[#f4ead5]">${pr.nome}</span>
                      </div>
                      <span class="text-xs font-bold text-[#fde68a] shrink-0">${qty} unid (${qty} esp.)</span>
                    </div>`).join('')}
                  ${temEncomendaAtiva ? `
                    <div class="flex items-center justify-between gap-2 rounded-lg bg-[#6e2753]/35 border border-[#c9a25e]/40 px-2.5 py-1.5">
                      <span class="text-xs font-semibold text-[#fde68a]">Encomenda: ${encDescricao}</span>
                      <span class="text-xs font-bold text-[#fde68a] shrink-0">${encEspacoLabel}</span>
                    </div>` : ''}
                  ${aguaExtra > 0 ? `
                    <div class="flex items-center justify-between gap-2 rounded-lg bg-[#0b1824]/70 border border-[#c9a25e]/20 px-2.5 py-1.5">
                      <span class="text-xs font-semibold text-[#c9bca4]">Água e comida extras</span>
                      <span class="text-xs font-bold text-[#fde68a] shrink-0">${aguaExtra} ${aguaExtra === 1 ? 'dia' : 'dias'} (${aguaExtra} esp.)</span>
                    </div>` : ''}
                </div>`
              : `<div class="rounded-xl bg-[#0b1824]/55 border border-dashed border-[#c9a25e]/25 px-3 py-4 text-center">
                  <p class="text-xs sm:text-[13px] text-[#c9bca4]">Porão vazio no momento.</p>
                  <p class="text-[11px] text-[#a89b84] mt-0.5">Compre mercadorias ao lado para lucrar em outros portos.</p>
                </div>`
            }
          </div>
        </div>
      </div>`;
  } else {
    const destinos = Object.keys(CAP.ports).filter(id => id !== state.port && (state.ato >= 2 || CAP.portosAto1.includes(id)));
    const unid = CAP.moedaSingular || 'siclo';
    body = `
      <div class="panel-inner-wide space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <div class="petroleo-card rounded-xl px-3.5 py-2 flex items-center gap-2.5">
              <span class="text-xs sm:text-[13px] font-bold text-[#f4ead5]">Casco ${state.casco}%</span>
              <button data-action="consertar-casco" ${state.prata < 1 || state.casco >= 100 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg bg-[#c9a25e] text-[#0d1b28] text-[11px] sm:text-xs font-extrabold disabled:opacity-40">+10% (1 ${unid})</button>
            </div>
            <div class="petroleo-card rounded-xl px-3.5 py-2 flex items-center gap-2">
              <span class="text-xs sm:text-[13px] font-bold text-[#f4ead5]">Água e Comida (${state.suprimentos} dias)</span>
              <button data-action="ajustar-agua" data-delta="-1" class="w-7 h-7 rounded bg-[#0d1b28] border border-[#c9a25e]/40 text-[#f4ead5] font-bold text-xs">−</button>
              <button data-action="ajustar-agua" data-delta="1" class="w-7 h-7 rounded bg-[#c9a25e] text-[#0d1b28] font-extrabold text-xs">+</button>
              <span class="text-[11px] text-[#c9bca4]">(1 ${unid}/dia)</span>
            </div>
            ${state.prata < 2 && state.suprimentos < 5 ? '<button data-action="escambo-agua" class="btn-terracota px-3.5 py-2 rounded-xl text-xs font-bold">Escambo de Água</button>' : ''}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs sm:text-[13px] font-bold text-[#c9a25e]">Zarpar para:</span>
          ${destinos.map(id => {
            const d = getDiasViagem(state.port, id);
            const temEnc = state.encomenda && state.encomenda.destino === id;
            return `<button data-action="zarpar" data-dest="${id}" class="btn-mar px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-bold flex items-center gap-1.5">
              <span>${CAP.ports[id].nome}</span>
              <span class="text-[#fde68a]">(${d} ${d === 1 ? 'dia' : 'dias'})</span>
              ${temEnc ? '<span class="px-1.5 py-0.5 rounded bg-[#6e2753] text-[#fde68a] text-[10px]">Encomenda</span>' : ''}
            </button>`;
          }).join('')}
        </div>

        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          ${CAP.melhorias.map(m => {
            const jaTem = state.melhorias[m.id];
            const bloqueada = state.ato < m.atoMin;
            return `<div class="${jaTem ? 'bg-emerald-950/35 border border-emerald-400/50' : 'petroleo-card'} rounded-xl p-3 flex flex-col justify-between gap-1.5">
              <div class="flex items-start justify-between gap-2">
                <div class="font-bold text-xs sm:text-[13px] text-[#fde68a]">${m.nome}</div>
                ${jaTem
                  ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold shrink-0">✓ Instalada</span>'
                  : bloqueada
                  ? `<span class="px-2 py-0.5 rounded-full bg-[#0d1b28] border border-[#c9a25e]/30 text-[#c9bca4] text-[10px] font-bold shrink-0">Ato ${m.atoMin}</span>`
                  : `<button data-action="comprar-melhoria" data-id="${m.id}" ${state.prata < m.custo ? 'disabled' : ''} class="btn-ouro px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 disabled:opacity-45">${fmtMoeda(m.custo)}</button>`
                }
              </div>
              <p class="text-[11px] sm:text-xs text-[#f4ead5] leading-snug"><strong class="text-[#c9a25e]">O que muda:</strong> ${m.muda}</p>
              <p class="text-[10.5px] text-[#c9bca4] italic leading-snug">Na história: ${m.historia}</p>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  panel.innerHTML = `
    <div class="flex items-center justify-between px-4 sm:px-6 border-b border-[#c9a25e]/28 bg-[#091520]/90 shrink-0">
      <div class="panel-inner-wide flex items-center justify-between">
        <div class="flex items-center gap-1">${tab('conversar', 'Conversar')}${tab('mercado', 'Mercado')}${tab('barco', 'Barco')}</div>
        <span class="hidden sm:inline text-xs font-semibold text-[#c9bca4]">Porão livre: <strong class="text-[#fde68a]">${getEspacoLivre()} de ${getMaxPorao()} espaços</strong></span>
      </div>
    </div>
    <div class="p-3 sm:p-3.5 overflow-y-auto thin-scroll flex-1">${body}</div>`;
}

function renderSeaPanel(panel) {
  if (!state.seaEvent) {
    panel.innerHTML = `<div class="p-4 flex-1 flex items-center justify-center text-center">
      <div class="space-y-1">
        <div class="font-bold text-sm text-[#fde68a]">Navegando de ${CAP.ports[state.sailFrom].nome} para ${CAP.ports[state.sailTo].nome}</div>
        <p class="text-xs text-[#c9bca4]">Dia ${state.sailDay} de ${state.sailTarget} · ${getEstacao()} · A tripulação mantém o rumo sob as velas.</p>
      </div>
    </div>`;
    return;
  }

  const charPadrao = isCap5() ? 'aurelia' : isCap4() ? 'mago_zakar' : isCap3() ? 'arishat' : isCap2() ? 'hanon' : 'adon';
  const evData = {
    estrela: {
      char: 'adon',
      titulo: 'Noite Sem Lua · Estrela Fenícia',
      texto: 'O céu escureceu. Encostamos na praia até amanhecer ou seguimos à noite guiados pela Estrela Fenícia?',
      ops: [
        { k: 'A', l: 'Parar na praia até amanhecer', t: ['+1 dia', '0% dano'] },
        { k: 'B', l: 'Navegar pela Estrela Fenícia', t: ['–1 dia', '–15% casco', '+2 siclos na venda'] }
      ]
    },
    delta: {
      char: 'pratico',
      titulo: 'Bancos de Areia · Delta do Nilo',
      texto: 'Um prático egípcio oferece guiar o casco pela lama do Nilo até Tânis por 3 siclos ou 1 madeira de cedro.',
      ops: [
        { k: 'A', l: 'Pagar prático (3 siclos)', t: ['–3 siclos', 'Seguro', '+1 Reputação'], dis: state.prata < 3 },
        { k: 'B', l: 'Escambo: 1 madeira de cedro', t: ['–1 cedro', 'Seguro', '+1 Reputação'], dis: state.cargo.cedro < 1 },
        { k: 'C', l: 'Entrar sozinho medindo o fundo', t: ['–20% casco', '–1 dia água'] }
      ]
    },
    neblina_estreito: {
      char: 'mago_gadir',
      titulo: 'Neblina no Estreito · Rumo a Gadir',
      texto: 'Uma neblina espessa cobre as correntes do Estreito! Um prático de Gadir oferece guiar o barco por 3 siclos.',
      ops: [
        { k: 'A', l: 'Contratar prático de Gadir (3 siclos)', t: ['–3 siclos', 'Seguro', '+1 Reputação'], dis: state.prata < 3 },
        { k: 'B', l: 'Esperar a maré e remar devagar', t: [state.melhorias.remos ? '0 dias (Remos do Estreito)' : '+1 dia', '0% dano'] },
        { k: 'C', l: 'Cruzar a neblina na coragem', t: ['–20% casco'] }
      ]
    },
    patrulha_antipirataria: {
      char: 'marco_lucio',
      titulo: 'Patrulha Naval Romana · Antipirataria',
      texto: 'Uma esquadra romana que patrulha o Mare Nostrum contra piratas para seu navio para fiscalização de impostos.',
      ops: [
        { k: 'A', l: 'Pagar taxa alfandegária (3 denários)', t: ['–3 denários', '+1 Reputação'], dis: state.prata < 3 },
        { k: 'B', l: 'Apresentar credenciais romanas', t: ['0 denários', 'Exige 2+ Reputação'], dis: state.reputacao < 2 },
        { k: 'C', l: 'Aguardar vistoria completa da carga', t: ['+1 dia', '0% dano'] }
      ]
    },
    comboio_imperial: {
      char: 'claudia_helena',
      titulo: 'Comboio Imperial · Mediterrâneo Central',
      texto: 'Um grande comboio de trigo rumo a Óstia cruza sua rota! Navegamos sob escolta ou aceleramos por fora?',
      ops: [
        { k: 'A', l: 'Seguir na escolta imperial', t: ['+1 dia', '0% dano', '+1 Reputação'] },
        { k: 'B', l: 'Acelerar por fora do comboio', t: ['–1 dia', '–12% casco', '+2 denários na venda'] }
      ]
    },
    tempestade_outono: {
      char: 'aurelia',
      titulo: 'Tempestade de Outono no Mare Nostrum',
      texto: 'Ventos fortes de outono agitam o mar aberto! Aliviamos 1 carga ou seguramos toda a mercadoria?',
      ops: [
        { k: 'A', l: 'Lançar 1 carga ao mar', t: ['–1 carga', '0% dano'] },
        { k: 'B', l: 'Segurar toda a carga', t: ['–20% casco'] }
      ]
    },
    bloqueio_cartago: {
      char: 'cipiao',
      titulo: 'Bloqueio Naval Romano · Entrada de Cartago',
      texto: 'Galés romanas fecham a barra de Cartago sob tochas acesas! Como furar o cerco até o cais?',
      ops: [
        { k: 'A', l: 'Furar o bloqueio no escuro', t: [state.melhorias.remos ? '0% dano + Bônus (Remos Silenciosos)' : '–18% casco'] },
        { k: 'B', l: 'Subornar barco fiscal (4 siclos)', t: ['–4 siclos', '0% dano'], dis: state.prata < 4 },
        { k: 'C', l: 'Lançar 1 carga como distração', t: ['–1 carga', '0% dano'] }
      ]
    },
    inspecao_romana: {
      char: 'cipiao',
      titulo: 'Inspeção de Carga em Alto-Mar',
      texto: 'Um oficial romano intercepta seu barco buscando ferro e mantimentos destinados a Cartago!',
      ops: [
        { k: 'A', l: 'Pagar taxa de guerra (4 siclos)', t: ['–4 siclos', '0% dano'], dis: state.prata < 4 },
        { k: 'B', l: 'Ceder 1 carga para liberar o barco', t: ['–1 carga', '0% dano'] },
        { k: 'C', l: 'Fugir a todo pano contra o vento', t: ['–15% casco'] }
      ]
    },
    navios_gregos: {
      char: 'kallisto',
      titulo: 'Navios Gregos Seguindo o Rastro',
      texto: 'Vigias avistam velas gregas acompanhando nossa rota oeste! O Conselho exige guardar o Segredo de Rota.',
      ops: [
        { k: 'A', l: 'Desviar pelo mar aberto na escuridão', t: ['+2 dias', '+1 Reputação', 'Segredo guardado'] },
        { k: 'B', l: 'Trocar sinais e suprimentos no mar', t: ['+3 siclos', 'Arrisca o sigilo'] }
      ]
    },
    piratas_creta: {
      char: 'hasdrubal',
      titulo: 'Piratas Perto de Creta',
      texto: 'Embarcações leves saem das enseadas de Creta tentando cercar nosso navio! Como reagir?',
      ops: [
        { k: 'A', l: 'Pagar resgate de passagem (4 siclos)', t: ['–4 siclos', '0% dano'], dis: state.prata < 4 },
        { k: 'B', l: 'Forçar os remos e romper o cerco', t: [state.melhorias.remos ? '0% dano (Remos de Escolta)' : '–18% casco'] },
        { k: 'C', l: 'Lançar 1 carga como distração', t: ['–1 carga', '0% dano'] }
      ]
    },
    patrulha_romana: {
      char: 'quinto_fabio',
      titulo: 'Patrulha Naval Romana · Sul da Itália',
      texto: 'Uma galé romana exige taxa de inspeção de 3 siclos perto da costa italiana.',
      ops: [
        { k: 'A', l: 'Pagar 3 siclos e seguir sem atraso', t: ['–3 siclos'], dis: state.prata < 3 },
        { k: 'B', l: 'Contornar pelo mar aberto', t: ['+2 dias'] }
      ]
    },
    tempestade_tirreno: {
      char: 'aruns',
      titulo: 'Tempestade no Mar Tirreno',
      texto: 'Rajadas fortes levantam ondas entre a Sardenha e a Itália! Aliviamos 1 carga ao mar ou seguramos tudo?',
      ops: [
        { k: 'A', l: 'Lançar 1 carga ao mar', t: ['–1 carga', '0% dano'] },
        { k: 'B', l: 'Segurar toda a carga', t: ['–20% casco'] }
      ]
    },
    tempestade_jonico: {
      char: 'arishat',
      titulo: 'Tempestade no Mar Jônico',
      texto: 'Ventos ciclônicos varrem o Mar Jônico! Aliviamos 1 carga ao mar ou enfrentamos as ondas?',
      ops: [
        { k: 'A', l: 'Lançar 1 carga ao mar', t: ['–1 carga', '0% dano'] },
        { k: 'B', l: 'Segurar toda a carga', t: ['–20% casco'] }
      ]
    },
    coletores: {
      char: 'milki',
      titulo: 'Coletores de Tributo Assírio',
      texto: 'Um barco fiscal perto de Tiro exige 3 siclos para o tributo assírio.',
      ops: [
        { k: 'A', l: 'Pagar 3 siclos e seguir', t: ['–3 siclos'], dis: state.prata < 3 },
        { k: 'B', l: 'Desviar pelo mar aberto', t: ['+2 dias'] }
      ]
    },
    vento: {
      char: charPadrao,
      titulo: 'Vento Contrário na Costa',
      texto: 'O vento virou contra a proa! Forçamos os remos ou esperamos o vento virar na enseada?',
      ops: [
        { k: 'A', l: 'Forçar os remos', t: [state.melhorias.remos ? '0% dano (Remos)' : '–15% casco'] },
        { k: 'B', l: 'Esperar o vento virar', t: ['+2 dias'] }
      ]
    },
    calmaria: {
      char: charPadrao,
      titulo: isCap5() ? 'Calmaria no Mare Nostrum' : isCap4() ? 'Calmaria sob Vigilância' : isCap3() ? 'Calmaria no Mar Jônico' : isCap2() ? 'Calmaria no Mediterrâneo Ocidental' : 'Calmaria no Mar Egeu',
      texto: 'A vela murchou completamente. Esperamos a brisa ou remamos em ritmo forte?',
      ops: [
        { k: 'A', l: 'Aguardar a brisa', t: [state.melhorias.remos ? '0 dias (Remos)' : '+1 dia'] },
        { k: 'B', l: 'Remar em ritmo forte', t: [state.melhorias.remos ? '0% dano (Remos)' : '–10% casco'] }
      ]
    },
    grego: {
      char: 'nikias',
      titulo: 'Barco Mercante Grego à Deriva',
      texto: 'Um barco de Rodes quebrou o leme! Ajudamos a rebocá-lo até águas calmas por 3 siclos?',
      ops: [
        { k: 'A', l: 'Rebocar o barco grego', t: ['+3 siclos', '+1 dia', '+1 Reputação'] },
        { k: 'B', l: 'Seguir nossa rota', t: ['Sem alterações'] }
      ]
    },
    inverno: {
      char: charPadrao,
      titulo: 'Tempestade de Inverno no Mediterrâneo',
      texto: 'Ondas fortes atingem o casco! Aliviamos 1 carga ao mar ou seguramos tudo?',
      ops: [
        { k: 'A', l: 'Lançar 1 carga ao mar', t: ['–1 carga', '0% dano'] },
        { k: 'B', l: 'Segurar toda a carga', t: ['–20% casco'] }
      ]
    }
  }[state.seaEvent];

  panel.innerHTML = `<div class="p-3 sm:p-4 overflow-y-auto thin-scroll flex-1 flex items-center">
    <div class="max-w-6xl mx-auto w-full space-y-2.5">
      <div class="flex items-center gap-3">
        <div class="w-16 h-16 shrink-0">${getPortraitSVG(evData.char)}</div>
        <div class="petroleo-card rounded-xl p-2.5 flex-1">
          <div class="text-xs font-bold text-[#c9a25e] uppercase tracking-wide">${evData.titulo}</div>
          <p class="text-xs sm:text-sm text-[#f4ead5] mt-0.5 leading-relaxed">"${evData.texto}"</p>
        </div>
      </div>
      <div class="grid sm:grid-cols-${evData.ops.length} gap-2">
        ${evData.ops.map(o => `
          <button data-action="evento-mar" data-ev="${state.seaEvent}" data-op="${o.k}" ${o.dis ? 'disabled' : ''} class="choice-btn petroleo-card text-left p-2.5 rounded-xl disabled:opacity-45">
            <div class="font-bold text-xs sm:text-sm text-[#fde68a]">${o.k}. ${o.l}</div>
            <div class="flex flex-wrap gap-1 mt-1">${o.t.map(tag => `<span class="px-2 py-0.5 rounded-full bg-[#c9a25e]/20 border border-[#c9a25e]/40 text-[#fde68a] text-[10px] font-bold">${tag}</span>`).join('')}</div>
          </button>`).join('')}
      </div>
    </div>
  </div>`;
}

// ==================== ROLO DAS ROTAS (3 ABAS) E EXTRATO ====================
function setRoloTab(t) {
  state.roloTab = t;
  renderRoloModal();
}

function renderRoloModal() {
  const diarioBtn = document.getElementById('rtab-diario');
  if (diarioBtn) {
    diarioBtn.textContent = isCap5() ? 'Diário de Aurelia' : isCap4() ? 'Diário de Mago' : isCap3() ? 'Diário de Arishat' : isCap2() ? 'Diário de Hanon' : 'Diário de Batnoam';
  }

  ['diario', 'boatos', 'glossario'].forEach(t => {
    const el = document.getElementById(`rtab-${t}`);
    if (el) {
      el.className = `px-3 py-2 text-xs font-bold border-b-2 transition ${state.roloTab === t ? 'border-[#c9a25e] text-[#fde68a] bg-[#132638]/85' : 'border-transparent text-[#c9bca4] hover:text-[#f4ead5]'}`;
    }
  });
  const content = document.getElementById('rolo-content');

  if (state.roloTab === 'diario') {
    const badges = [];
    if (isCap5()) {
      if (state.herancaCap4 && CAP.herancasCap4?.[state.herancaCap4]) {
        badges.push(`★ ${CAP.herancasCap4[state.herancaCap4].titulo}`);
      }
      if (state.dividaPaga) badges.push('✓ Licença imperial obtida');
      if (state.amizadeClaudia) badges.push('Sociedade com Cláudia Helena (Alexandria)');
    } else if (isCap4()) {
      if (state.herancaCap3 && CAP.herancasCap3?.[state.herancaCap3]) {
        badges.push(`★ ${CAP.herancasCap3[state.herancaCap3].titulo}`);
      }
      if (state.dividaPaga) badges.push('✓ Bloqueio superado');
      if (state.amizadeBerenice) badges.push('Refúgio com Berenice (Alexandria)');
    } else if (isCap3()) {
      if (state.herancaCap2 && CAP.herancasCap2?.[state.herancaCap2]) {
        badges.push(`★ ${CAP.herancasCap2[state.herancaCap2].titulo}`);
      }
      if (state.dividaPaga) badges.push('✓ Frota expandida no Porto Duplo');
      if (state.parceiroNicias) badges.push('Representação com Nicias (Atenas)');
    } else if (isCap2()) {
      if (state.herancaCap1 && CAP.herancasCap1?.[state.herancaCap1]) {
        badges.push(`★ ${CAP.herancasCap1[state.herancaCap1].titulo}`);
      }
      if (state.dividaPaga) badges.push('✓ Expedição ao oeste financiada');
      if (state.amizadeKallisto) badges.push('Parceria com Kallisto (Siracusa)');
    } else {
      if (state.dividaPaga) badges.push('✓ Dívida do pai quitada');
      if (state.amizadeNeferet) badges.push('Aliança com Neferet (Egito)');
      if (state.ensinouAlfabeto) badges.push('Alfabeto ensinado em Rodes');
    }
    content.innerHTML = `
      ${badges.length ? `<div class="flex flex-wrap gap-1.5 mb-2">${badges.map(b => `<span class="px-2.5 py-1 rounded-full bg-[#c9a25e]/20 border border-[#c9a25e]/40 text-[#fde68a] text-xs font-bold">${b}</span>`).join('')}</div>` : ''}
      ${state.rolo.map(n => `<div class="petroleo-card p-3 rounded-xl"><div class="font-bold text-[#fde68a]">${n.titulo}</div><p class="text-[#c9bca4] mt-0.5">${n.texto}</p></div>`).join('')}`;
  } else if (state.roloTab === 'boatos') {
    if (!state.boatosDescobertos.length) {
      content.innerHTML = '<p class="text-[#c9bca4] petroleo-card p-4 rounded-xl">Você ainda não ouviu boatos comerciais. Na aba <strong class="text-[#fde68a]">Conversar</strong> de qualquer porto, clique em <strong class="text-[#fde68a]">Boatos e preços</strong> para registrar dicas aqui.</p>';
    } else {
      content.innerHTML = state.boatosDescobertos.map(pid => `
        <div class="petroleo-card p-3 rounded-xl">
          <div class="font-bold text-[#fde68a]">${CAP.ports[pid].nome} (${CAP.ports[pid].regiao})</div>
          <p class="text-[#c9bca4] mt-0.5">${CAP.boatos[pid].resumo}</p>
        </div>`).join('');
    }
  } else {
    content.innerHTML = `<div class="grid sm:grid-cols-2 gap-2">${CAP.glossario.map(([k, v]) => `<div class="petroleo-card p-2.5 rounded-xl text-[#c9bca4]"><strong class="text-[#fde68a]">${k}:</strong> ${v}</div>`).join('')}</div>`;
  }
}

function renderExtratoModal() {
  const titulo = document.querySelector('#modal-extrato h2');
  if (titulo) titulo.textContent = `Extrato de Contas (em ${CAP.moedaPlural || 'siclos'})`;
  document.getElementById('extrato-tbody').innerHTML = state.extrato.map(e => `
    <tr>
      <td class="p-2 text-[#f4ead5]">${e.motivo}</td>
      <td class="p-2 text-right font-bold ${e.delta > 0 ? 'text-emerald-300' : e.delta < 0 ? 'text-rose-300' : 'text-[#c9bca4]'}">${e.delta > 0 ? '+' : ''}${fmtMoeda(e.delta)}</td>
      <td class="p-2 text-right font-bold text-[#fde68a]">${fmtMoeda(e.saldo)}</td>
    </tr>`).join('');
}

// ==================== DELEGAÇÃO DE EVENTOS E INICIALIZAÇÃO ====================
function handleGlobalClick(e) {
  const target = e.target.closest('[data-action]');
  if (!target) return;

  const action = target.dataset.action;
  switch (action) {
    case 'open-modal':
      openModal(target.dataset.modal);
      break;
    case 'close-modal':
      closeModal(target.dataset.modal);
      break;
    case 'toggle-sound':
      toggleSound();
      break;
    case 'toggle-fullscreen':
      toggleFullscreen();
      break;
    case 'menu-ajuda':
      closeModal('modal-menu');
      openModal('modal-ajuda');
      break;
    case 'menu-extrato':
      closeModal('modal-menu');
      openModal('modal-extrato');
      break;
    case 'menu-eras':
      closeModal('modal-menu');
      state.screen = 'eras';
      state.dialog = null;
      state.seaEvent = null;
      updateAmbientMode();
      render();
      break;
    case 'abrir-eras':
      state.screen = 'eras';
      state.dialog = null;
      state.seaEvent = null;
      render();
      break;
    case 'continuar-capa':
    case 'continuar-era': {
      const capId = target.dataset.chapter || selectedChapterId;
      if (!isEraDesbloqueada(capId)) break;
      carregarCapitulo(capId).then(() => continuarJornada());
      break;
    }
    case 'jogar-era': {
      const capId = target.dataset.chapter || selectedChapterId;
      if (!isEraDesbloqueada(capId)) break;
      carregarCapitulo(capId).then(() => iniciarNovaJornada());
      break;
    }
    case 'set-difficulty':
      if (DIFICULDADES[target.dataset.diff]) {
        selectedDifficulty = target.dataset.diff;
        render();
      }
      break;
    case 'select-chapter':
      carregarCapitulo(target.dataset.chapter).then(() => render());
      break;
    case 'iniciar-cap2-heranca':
      carregarCapitulo('cap2').then(() => iniciarNovaJornada());
      break;
    case 'iniciar-cap3-heranca':
      carregarCapitulo('cap3').then(() => iniciarNovaJornada());
      break;
    case 'iniciar-cap4-heranca':
      carregarCapitulo('cap4').then(() => iniciarNovaJornada());
      break;
    case 'iniciar-cap5-heranca':
      carregarCapitulo('cap5').then(() => iniciarNovaJornada());
      break;
    case 'iniciar-jogo':
      iniciarNovaJornada();
      break;
    case 'continuar-jogo':
      continuarJornada();
      break;
    case 'voltar-titulo':
      voltarTelaInicial();
      break;
    case 'reiniciar-jornada':
      reiniciarJornadaConfirmado();
      break;
    case 'retomar-porto':
      retomarUltimoPorto();
      break;
    case 'rolo-tab':
      setRoloTab(target.dataset.tab);
      break;
    case 'export-save':
      exportarProgresso();
      break;
    case 'import-save': {
      const input = document.getElementById('input-import-save');
      if (input) {
        input.value = '';
        input.click();
      }
      break;
    }
    case 'rolar-dado':
      rolarDado();
      break;
    case 'concluir-venda':
      concluirVendaNoPopup(target.dataset.alianca === '1');
      break;
    case 'abrir-dado':
      abrirPopupDado();
      break;
    case 'port-tab':
      setPortTab(target.dataset.tab);
      break;
    case 'ouvir-boato':
      ouvirBoato();
      break;
    case 'abrir-encomenda':
      abrirEncomendaPorto();
      break;
    case 'historia-local':
      conversaHistoricaPorto();
      break;
    case 'pagar-divida':
      cumprirMetaAto1();
      break;
    case 'avancar-ato2':
      avancarAto2();
      break;
    case 'avancar-ato3':
      avancarAto3();
      break;
    case 'dilema-final':
      abrirDilemaFinal();
      break;
    case 'comprar-produto':
      comprarProduto(target.dataset.pid, Number(target.dataset.delta));
      break;
    case 'consertar-casco':
      consertarCasco();
      break;
    case 'ajustar-agua':
      ajustarAgua(Number(target.dataset.delta));
      break;
    case 'escambo-agua':
      escamboAgua();
      break;
    case 'comprar-melhoria':
      comprarMelhoria(target.dataset.id);
      break;
    case 'zarpar':
      tentarZarpar(target.dataset.dest);
      break;
    case 'zarpar-mapa':
      closeModal('modal-mapa');
      tentarZarpar(target.dataset.port);
      break;
    case 'invernar':
      invernarNoPorto();
      break;
    case 'arriscar-inverno':
      closeModal('modal-inverno');
      iniciarViagem(target.dataset.dest, true);
      break;
    case 'evento-mar':
      resolverEventoMar(target.dataset.ev, target.dataset.op);
      break;
    case 'avancar-dialogo':
      avancarDialogo();
      break;
    case 'dialog-choice':
      execDialogChoice(Number(target.dataset.idx));
      break;
    case 'copiar-resumo':
      copiarResumo();
      break;
    default:
      break;
  }
}

function setupHubBackButton() {
  const btn = document.getElementById('btn-voltar-hub');
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    try {
      if (window.parent && window.parent !== window) {
        e.preventDefault();
        window.parent.postMessage({ type: 'TRAVESSIA_BACK_TO_HUB' }, '*');
      }
    } catch (err) {}
  });
}

function setupImportListener() {
  const input = document.getElementById('input-import-save');
  if (!input) return;
  input.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importarProgressoArquivo(file);
  });
}

function bootstrap() {
  document.addEventListener('click', handleGlobalClick);
  document.addEventListener('fullscreenchange', syncFullscreenUI);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUI);
  setupHubBackButton();
  setupImportListener();
  syncSoundUI();
  syncFullscreenUI();
  render();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
