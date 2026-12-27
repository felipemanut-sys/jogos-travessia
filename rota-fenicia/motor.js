// Motor principal de Rota Fenícia: Eras do Mediterrâneo (ES Module)
import { CAPITULO_DATA, CAPITULOS_META, DIFICULDADES } from './dados/cap1.js';
import { getPortraitSVG } from './arte/retratos.js';
import { getPortSVG, getMapSVG } from './arte/cenarios.js';

// Registro de capítulos preparado para expansão (cap2.js a cap5.js) sem reescrever o motor
const CHAPTER_REGISTRY = {
  cap1: async () => CAPITULO_DATA
};

let CAP = CAPITULO_DATA;
let selectedChapterId = 'cap1';
let selectedDifficulty = 'mercador';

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
  const meta = CAPITULOS_META.find(c => c.id === capId);
  if (!meta || !meta.disponivel) return false;

  if (CHAPTER_REGISTRY[capId]) {
    CAP = await CHAPTER_REGISTRY[capId]();
    selectedChapterId = capId;
    return true;
  }

  try {
    const mod = await import(meta.modulo);
    if (mod && mod.CAPITULO_DATA) {
      CHAPTER_REGISTRY[capId] = async () => mod.CAPITULO_DATA;
      CAP = mod.CAPITULO_DATA;
      selectedChapterId = capId;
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

function toggleSound() {
  soundOn = !soundOn;
  const icon = document.getElementById('som-icon');
  if (icon) icon.textContent = soundOn ? '🔊' : '🔇';
  if (soundOn) initAudio();
  updateAmbientMode();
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
  return {
    chapterId: CAP.id,
    dificuldade: diff.id,
    screen: 'title',
    ato: 1,
    ano: CAP.anoInicial,
    estacaoIdx: 0,
    viagensNaEstacao: 0,
    port: CAP.portoInicial,
    portTab: 'conversar',
    roloTab: 'diario',

    prata: diff.prataInicial,
    suprimentos: 4,
    casco: 100,
    reputacao: 0,
    cargo: createEmptyCargo(),

    melhorias: { porao: false, casco: false, velas: false, remos: false },

    encomenda: null,

    viagensTotais: 0,
    portosVisitados: [CAP.portoInicial],
    boatosDescobertos: [],
    dividaPaga: false,
    amizadeNeferet: false,
    ensinouAlfabeto: false,
    escolhaFinal: null,

    dadoMercado: null,
    bonusVelocidade: false,
    taxaPagaNoPorto: false,

    dialog: null,

    sailFrom: CAP.portoInicial,
    sailTo: 'tanis',
    sailDay: 0,
    sailTarget: 7,
    sailPts: [[startPort.x, startPort.y], [CAP.ports.tanis.x, CAP.ports.tanis.y]],
    shipPos: { x: startPort.x, y: startPort.y },
    seaEvent: null,
    seaEventDone: false,
    riscoInverno: false,

    extrato: [{ motivo: `Reserva inicial da Casa Zakar em ${startPort.nome} (${diff.nome})`, delta: diff.prataInicial, saldo: diff.prataInicial }],
    rolo: CAP.roloInicial.map(item => ({ ...item })),
    lastSnapshot: null,
    updatedAt: Date.now()
  };
}

let state = createInitialState();
let resumoLegadoAtual = '';
let toastTimer = null;

function isValidSaveData(parsed) {
  return Boolean(
    parsed &&
    typeof parsed === 'object' &&
    typeof parsed.prata === 'number' &&
    parsed.port &&
    CAP.ports[parsed.port] &&
    parsed.cargo &&
    typeof parsed.cargo === 'object'
  );
}

function readLocalSave() {
  try {
    const raw = localStorage.getItem(CAP.storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidSaveData(parsed) ? parsed : null;
  } catch (e) {
    return null;
  }
}

function hasValidSave() {
  return Boolean(readLocalSave());
}

function serializeState() {
  return {
    ...state,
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
  if (!isValidSaveData(parsed)) return false;
  const diffId = DIFICULDADES[parsed.dificuldade] ? parsed.dificuldade : 'mercador';
  selectedDifficulty = diffId;
  const base = createInitialState(diffId);
  state = {
    ...base,
    ...parsed,
    dificuldade: diffId,
    cargo: { ...base.cargo, ...(parsed.cargo || {}) },
    melhorias: { ...base.melhorias, ...(parsed.melhorias || {}) },
    screen: 'port',
    dialog: null,
    seaEvent: null
  };
  return true;
}

function loadGame() {
  const parsed = readLocalSave();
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
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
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
function fmtSiclos(n) {
  const abs = Math.abs(n);
  return `${n} ${abs === 1 ? 'siclo' : 'siclos'}`;
}

function getMaxPorao() {
  return state.melhorias.porao ? 14 : 10;
}

function getPoraoUsado() {
  const itens = Object.values(state.cargo).reduce((a, b) => a + (b || 0), 0);
  const espVidro = (state.encomenda && state.encomenda.id === 'vidro') ? 2 : 0;
  return itens + espVidro + Math.max(0, state.suprimentos - 4);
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
  if (id === 'tiro') base = state.ato === 1 ? 2 : state.ato === 2 ? 3 : 4;
  else if (id === 'tanis') base = state.amizadeNeferet ? 1 : 2;
  return base + extra;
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
    const mult = getDifficultyConfig().multDano;
    if (mult !== 1) d = Math.round(d * mult);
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
  const vidroAqui = state.encomenda && state.encomenda.id === 'vidro' && state.port === 'tanis';
  return merc || vidroAqui;
}

function getRoute(a, b) {
  const k1 = `${a}-${b}`;
  const k2 = `${b}-${a}`;
  if (CAP.routes[k1]) return { dias: CAP.routes[k1].dias, risco: CAP.routes[k1].risco, pts: CAP.routes[k1].pts };
  if (CAP.routes[k2]) return { dias: CAP.routes[k2].dias, risco: CAP.routes[k2].risco, pts: [...CAP.routes[k2].pts].reverse() };
  return { dias: 5, risco: 'Médio', pts: [[CAP.ports[a].x, CAP.ports[a].y], [CAP.ports[b].x, CAP.ports[b].y]] };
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
    if (titulo) titulo.textContent = CAP.mapaTitulo;
    document.getElementById('modal-mapa-body').innerHTML = getMapSVG({
      state,
      ports: CAP.ports,
      routes: CAP.routes,
      portosAto1: CAP.portosAto1,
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
function calcularResumoVenda(comDescontoNeferet = false) {
  const d = state.dadoMercado ?? 3;
  const ajDado = d === 1 ? -1 : d === 6 ? 1 : 0;
  const ajOutono = getEstacao() === 'Outono' ? 1 : 0;

  let base = 0;
  let qtdTotal = 0;
  const linhas = [];

  Object.keys(state.cargo).forEach(k => {
    const q = state.cargo[k];
    if (q > 0 && !CAP.products[k].compra[state.port]) {
      const precoBase = CAP.products[k].venda[state.port] || 2;
      const unit = Math.max(1, precoBase + ajDado + ajOutono);
      base += precoBase * q;
      qtdTotal += q;
      linhas.push({ k, nome: CAP.products[k].nome, emoji: CAP.products[k].emoji, q, precoBase, unit, sub: unit * q });
    }
  });

  const somaItens = linhas.reduce((acc, l) => acc + l.sub, 0);
  const bonusVel = (qtdTotal > 0 && state.bonusVelocidade) ? 2 : 0;
  const bonusAlianca = (qtdTotal > 0 && state.port === 'tanis' && state.amizadeNeferet) ? 1 : 0;

  let bruto = somaItens + bonusVel + bonusAlianca;
  let descontoNeferet = 0;
  if (comDescontoNeferet && bruto > 0) {
    descontoNeferet = Math.floor(bruto * 0.2);
    bruto -= descontoNeferet;
  }

  let bonusEncomenda = 0;
  let msgEncomenda = '';
  if (state.encomenda && state.encomenda.destino === state.port) {
    if (state.encomenda.id === 'vidro') {
      if (state.encomenda.estado === 'intacto') {
        bonusEncomenda = 4;
        msgEncomenda = 'Entrega do Frete de Vidro intacto (+4 siclos)';
      } else {
        bonusEncomenda = -2;
        msgEncomenda = 'Multa: Frete de Vidro danificado (–2 siclos)';
      }
    } else if (state.cargo[state.encomenda.produto] >= state.encomenda.qtd) {
      bonusEncomenda = state.encomenda.bonus;
      msgEncomenda = `Encomenda concluída: ${state.encomenda.descricao} (+${state.encomenda.bonus} siclos)`;
    }
  }

  const taxaExtra = getDifficultyConfig().taxaExtra || 0;
  const taxa = state.taxaPagaNoPorto ? 0 : (comDescontoNeferet ? 1 + taxaExtra : getTaxaPorto(state.port));
  const liquido = bruto + bonusEncomenda - taxa;

  return { d, ajDado, ajOutono, linhas, qtdTotal, base, bonusVel, bonusAlianca, descontoNeferet, bonusEncomenda, msgEncomenda, taxa, liquido };
}

function abrirPopupDado() {
  document.getElementById('dado-titulo').textContent = `🎲 Dado de Mercado · ${CAP.ports[state.port].nome}`;
  renderDadoBody();
  document.getElementById('modal-dado').classList.remove('hidden');
}

function renderDadoBody() {
  const body = document.getElementById('dado-body');
  const d = state.dadoMercado;

  const itens = Object.keys(state.cargo)
    .filter(k => state.cargo[k] > 0 && !CAP.products[k].compra[state.port])
    .map(k => `${CAP.products[k].emoji} ${state.cargo[k]}x ${CAP.products[k].nome}`);
  if (state.encomenda && state.encomenda.id === 'vidro' && state.port === 'tanis') {
    itens.push(`🏺 Frete de Vidro (${state.encomenda.estado})`);
  }

  if (d === null) {
    body.innerHTML = `
      <p class="text-xs sm:text-sm text-[#4a3b2c]">
        Os mercadores de <strong>${CAP.ports[state.port].nome}</strong> examinam sua carga no cais. Role o dado para definir a procura do dia:
      </p>
      <div class="bg-white/80 border border-[#d5c19c] rounded-xl p-2.5 text-xs text-[#2a2016]">
        <strong>No porão para venda:</strong> ${itens.length ? itens.join(' · ') : 'Nenhuma mercadoria para venda aqui'}
      </div>
      <div class="flex justify-center py-2">
        <div id="dice-box" class="w-20 h-20 rounded-2xl bg-[#6e2753] text-[#fde68a] border-4 border-[#c8963e] shadow-lg flex items-center justify-center text-4xl font-extrabold">🎲</div>
      </div>
      <div class="text-[11px] text-[#5a4225] bg-white/75 rounded-xl p-2 border border-[#d5c19c]">
        <strong>1:</strong> Porto abastecido (–1 siclo/unid) · <strong>2–5:</strong> Procura normal · <strong>6:</strong> Grande escassez (+1 siclo/unid)
      </div>
      <div class="space-y-2">
        <button data-action="rolar-dado" class="btn-purpura w-full py-3 rounded-xl font-bold text-sm shadow-md">🎲 Rolar Dado de Mercado</button>
        <button data-action="close-modal" data-modal="modal-dado" class="w-full py-1.5 text-xs font-semibold text-[#5a4225] hover:underline">Manter carga por enquanto</button>
      </div>`;
    return;
  }

  const r = calcularResumoVenda(false);
  const info = d === 1
    ? { t: 'Porto Abastecido', e: '–1 siclo por unidade', c: 'text-rose-800 bg-rose-50 border-rose-200' }
    : d === 6
    ? { t: 'Grande Escassez!', e: '+1 siclo por unidade', c: 'text-emerald-800 bg-emerald-50 border-emerald-200' }
    : { t: 'Procura Normal', e: 'Preço base de mercado', c: 'text-[#132c42] bg-amber-50 border-amber-200' };

  const podeAliancaNeferet = state.port === 'tanis' && !state.amizadeNeferet && state.cargo.cedro > 0;
  const rNeferet = podeAliancaNeferet ? calcularResumoVenda(true) : null;

  body.innerHTML = `
    <div class="flex items-center justify-center gap-4">
      <div class="w-16 h-16 rounded-2xl bg-[#132c42] text-[#fde68a] border-4 border-[#c8963e] shadow-lg flex items-center justify-center text-3xl font-extrabold shrink-0">${d}</div>
      <div class="rounded-xl border px-3.5 py-2 text-left flex-1 ${info.c}">
        <div class="font-bold text-sm">${info.t}</div>
        <div class="text-xs font-semibold">${info.e}</div>
      </div>
    </div>

    <div class="bg-white/90 border border-[#d5c19c] rounded-xl p-3 text-left text-xs space-y-1.5">
      <div class="font-bold text-[#132c42] border-b border-[#e6d7ba] pb-1">Detalhamento da Balança</div>
      ${r.linhas.map(l => `<div class="flex justify-between"><span>${l.emoji} ${l.q}x ${l.nome} (${fmtSiclos(l.unit)}/unid)</span><strong>+${fmtSiclos(l.sub)}</strong></div>`).join('')}
      ${r.bonusVel > 0 ? '<div class="flex justify-between text-emerald-800"><span>★ Bônus de Velocidade (Estrela Fenícia)</span><strong>+2 siclos</strong></div>' : ''}
      ${r.ajOutono > 0 ? '<div class="flex justify-between text-amber-800"><span>🍂 Alta procura de Outono (já incluído)</span><strong>+1 siclo/unid</strong></div>' : ''}
      ${r.bonusAlianca > 0 ? '<div class="flex justify-between text-emerald-800"><span>🤝 Aliança com Neferet</span><strong>+1 siclo</strong></div>' : ''}
      ${r.msgEncomenda ? `<div class="flex justify-between ${r.bonusEncomenda >= 0 ? 'text-emerald-800' : 'text-rose-800'}"><span>📜 ${r.msgEncomenda}</span><strong>${r.bonusEncomenda >= 0 ? '+' : ''}${fmtSiclos(r.bonusEncomenda)}</strong></div>` : ''}
      ${r.taxa > 0 ? `<div class="flex justify-between text-rose-800"><span>🏛️ Taxa portuária de ${CAP.ports[state.port].nome}</span><strong>–${fmtSiclos(r.taxa)}</strong></div>` : ''}
      <div class="flex justify-between pt-1.5 border-t border-[#d5c19c] text-sm font-extrabold text-[#132c42]">
        <span>Saldo líquido da venda</span>
        <span class="${r.liquido >= 0 ? 'text-emerald-700' : 'text-rose-700'}">${r.liquido >= 0 ? '+' : ''}${fmtSiclos(r.liquido)}</span>
      </div>
    </div>

    <div class="space-y-2 pt-1">
      ${podeAliancaNeferet ? `
        <button data-action="concluir-venda" data-neferet="0" class="btn-purpura w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md">
          ⚖️ Vender pelo preço cheio (${r.liquido >= 0 ? '+' : ''}${fmtSiclos(r.liquido)})
        </button>
        <button data-action="concluir-venda" data-neferet="1" class="btn-ouro w-full py-2.5 rounded-xl font-extrabold text-xs sm:text-sm shadow-md">
          🤝 Desconto de 20% e selar aliança com Neferet (${rNeferet.liquido >= 0 ? '+' : ''}${fmtSiclos(rNeferet.liquido)})
          <div class="text-[10px] font-semibold opacity-90">Metade da taxa no Egito e +1 siclo em vendas futuras</div>
        </button>
      ` : `
        <button data-action="concluir-venda" data-neferet="0" class="btn-purpura w-full py-3 rounded-xl font-bold text-sm shadow-md">
          ⚖️ Vender toda a carga (${r.liquido >= 0 ? '+' : ''}${fmtSiclos(r.liquido)})
        </button>
      `}
      <button data-action="close-modal" data-modal="modal-dado" class="w-full py-1.5 text-xs font-semibold text-[#5a4225] hover:underline">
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

function concluirVendaNoPopup(selarNeferet) {
  const r = calcularResumoVenda(selarNeferet);

  r.linhas.forEach(l => { state.cargo[l.k] = 0; });
  if (r.bonusVel > 0) state.bonusVelocidade = false;

  if (state.encomenda && state.encomenda.destino === state.port && r.msgEncomenda) {
    if (state.encomenda.id === 'cedro_neferet') state.reputacao++;
    state.encomenda = null;
  }

  if (selarNeferet) {
    state.amizadeNeferet = true;
    state.reputacao++;
    addRolo('Aliança com Neferet (Tânis)', 'No Egito Antigo, mulheres administravam bens e assinavam contratos. Neferet reduziu nossa taxa portuária pela metade e garantiu +1 siclo nas vendas futuras.');
    playNarrativeSound('lyre');
  } else {
    playNarrativeSound('sale');
  }

  state.taxaPagaNoPorto = true;
  alterarPrata(r.liquido, `Venda em ${CAP.ports[state.port].nome} (Dado ${r.d})`);

  closeModal('modal-dado');
  state.portTab = 'conversar';
  showToast(`Venda concluída: ${r.liquido >= 0 ? '+' : ''}${fmtSiclos(r.liquido)}!`);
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
    if (state.prata < preco) { showToast('Prata insuficiente!'); return; }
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
    if (state.prata < 1) { showToast('Sem prata! Use o escambo de água se precisar.'); return; }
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
  if (state.prata < info.custo) { showToast(`Precisa de ${fmtSiclos(info.custo)}!`); return; }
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
  if (state.port === 'rodes' && state.ato >= 2 && !state.ensinouAlfabeto) {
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

  if (state.encomenda) {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'adon', nome: 'Adon (Timoneiro)', texto: `Já temos uma encomenda ativa: ${state.encomenda.descricao}. Vamos entregá-la em ${CAP.ports[state.encomenda.destino].nome} antes de aceitar outra.` }]
    };
    render();
    return;
  }

  const of = CAP.ofertasEncomenda[state.port];
  if (!of || (of.atoMin && state.ato < of.atoMin)) {
    state.dialog = {
      idx: 0,
      lines: [{ char: 'adon', nome: 'Adon (Timoneiro)', texto: 'Não há encomendas especiais disponíveis neste porto agora. Que tal ouvir os boatos de preços?' }]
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
          ? [`+${fmtSiclos(of.adiantamento)} agora`, `+${fmtSiclos(of.enc.bonus)} na entrega`]
          : [`+${fmtSiclos(of.enc.bonus)} na entrega`],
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
  const cenas = {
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
    biblos: [
      { char: 'biblos_mestre', nome: 'Mestre Eshmun (Biblos)', texto: 'Biblos negocia madeira de cedro e papiro com o Egito há mais de mil anos. Nosso nome ficará para sempre ligado aos rolos de papel!' }
    ],
    tanis: [
      { char: 'neferet', nome: 'Neferet (Armazéns de Amon)', texto: 'Aqui no Egito, a lei permite que mulheres administrem terras e assinem contratos com o próprio selo. Se o barco é seu, negociamos de igual para igual.' }
    ],
    citio: [
      { char: 'citio_merc', nome: 'Baalshillem (Cítio)', texto: 'Cítio é nossa primeira grande colônia fenícia fora do continente. Daqui sai o cobre que abastece todo o Mediterrâneo Oriental.' }
    ],
    rodes: [
      { char: 'nikias', nome: 'Nikias (Rodes)', texto: 'Os navios fenícios trazem vidro, púrpura e uma escrita rápida de 22 letras. Logo toda a Grécia vai querer aprender esse alfabeto!' }
    ]
  };
  state.dialog = { idx: 0, lines: cenas[state.port] || cenas.tiro };
  render();
}

function pagarDivida() {
  if (state.prata < 15 || state.dividaPaga) return;
  alterarPrata(-15, 'Quitação da dívida do pai em Tiro');
  state.dividaPaga = true;
  playNarrativeSound('lyre');
  addRolo('830 a.C. · Dívida Quitada', 'Batnoam quitou a dívida do pai em Tiro. Agora pode continuar navegando livremente ou avançar para 822 a.C. (Ato 2) quando quiser.');
  showToast('Dívida quitada! Você escolhe quando avançar para 822 a.C.');
  saveSnapshot();
  render();
}

function avancarAto2() {
  state.ato = 2;
  state.ano = 822;
  state.estacaoIdx = 0;
  state.viagensNaEstacao = 0;
  playNarrativeSound('lyre');
  addRolo('822 a.C. · Mar Aberto (Ato 2)', 'Cítio (Chipre) e Rodes (Mar Egeu) foram abertas. Os tributos assírios elevaram a taxa de Tiro para 3 siclos.');
  state.dialog = {
    idx: 0,
    lines: [
      { char: 'batnoam', nome: 'Batnoam (Casa Zakar)', texto: 'Oito anos se passaram! Os assírios dobraram a pressão sobre Tiro, mas agora dominamos a navegação em mar aberto.' },
      { char: 'adon', nome: 'Adon (Timoneiro)', texto: 'Cítio (Chipre), Rodes (Egeu) e a melhoria de Remos Duplos estão liberados. Explore no seu ritmo!' }
    ]
  };
  saveSnapshot();
  render();
}

function avancarAto3() {
  state.ato = 3;
  state.ano = 814;
  state.estacaoIdx = 2;
  state.viagensNaEstacao = 0;
  playNarrativeSound('lyre');
  addRolo('814 a.C. · Crise em Tiro (Ato 3)', 'O conflito entre o rei Pigmalião e a princesa Elissa divide Tiro. Famílias preparam navios para fundar Qart-Hadasht (Cartago).');
  state.dialog = {
    idx: 0,
    lines: [
      { char: 'elissa', nome: 'Emissária de Elissa', texto: 'Fale baixo, Batnoam. O rei Pigmalião cercou a princesa Elissa. Partiremos rumo ao oeste para fundar Cartago.' },
      { char: 'elissa', nome: 'Emissária de Elissa', texto: 'Faça suas últimas viagens de preparação e avise-nos em Tiro quando estiver pronta para a decisão final.' }
    ]
  };
  saveSnapshot();
  render();
}

function abrirDilemaCartago() {
  state.dialog = {
    idx: 0,
    lines: [{ char: 'batnoam', nome: 'Batnoam (Casa Zakar)', texto: 'A frota de Elissa zarpa esta noite sob a Estrela Fenícia. Como a Casa Zakar deixará Tiro rumo a Cartago?' }],
    choices: [
      { label: '1. Embarcar com Elissa salvando os artesãos da púrpura', tags: ['Prestígio político em Cartago', 'Oficinas de púrpura no Cap. 2'], fn: () => finalizarCap('purpura') },
      { label: '2. Partir como batedora independente com mapas e prata', tags: ['Mais prata inicial no Cap. 2', 'Rotas preservadas'], fn: () => finalizarCap('batedora') },
      { label: '3. Ficar uma última noite resgatando vizinhos endividados', tags: ['Tripulação extremamente leal', 'Alta reputação popular'], fn: () => finalizarCap('vizinhos') }
    ]
  };
  render();
}

function finalizarCap(escolha) {
  state.escolhaFinal = escolha;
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
          ⚓ Invernar no porto (${state.prata >= 2 ? '2 siclos' : 'sem prata — abrigo simples'}) — pula seguro para a Primavera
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
  let dias = r.dias;
  if (state.melhorias.velas && dias > 2) dias--;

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
      if (state.sailTo === 'tanis') {
        state.seaEvent = 'delta';
        setAtmosphere('fog');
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
  } else if (ev === 'coletores') {
    if (op === 'A' && state.prata >= 3) alterarPrata(-3, 'Tributo a coletores assírios no mar');
    else state.sailTarget += 2;
  } else if (ev === 'vento') {
    if (op === 'A') {
      if (!state.melhorias.remos) alterarCasco(-15, true);
      else showToast('Remos Duplos venceram o vento sem dano!');
    } else {
      state.sailTarget += 2;
    }
  } else if (ev === 'calmaria') {
    if (op === 'A') {
      if (!state.melhorias.remos) state.sailTarget += 1;
      else showToast('Remos Duplos anularam o atraso da calmaria!');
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
  } else if (ev === 'inverno') {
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
  }

  if (state.casco <= 0) {
    state.screen = 'shipwreck';
    updateAmbientMode();
    render();
    return;
  }
  setAtmosphere('normal');
  state.seaEvent = null;
  if (ev === 'delta') {
    atracar('tanis');
    return;
  }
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

// ==================== RENDERIZAÇÃO PRINCIPAL ====================
function updateHUD() {
  document.getElementById('hud-prata').textContent = fmtSiclos(state.prata);
  document.getElementById('hud-porao').textContent = `${getPoraoUsado()}/${getMaxPorao()}`;
  document.getElementById('hud-sup').textContent = `${state.suprimentos} ${state.suprimentos === 1 ? 'dia' : 'dias'}`;
  document.getElementById('hud-casco').textContent = `${state.casco}%`;
  const bar = document.getElementById('hud-casco-bar');
  bar.style.width = `${state.casco}%`;
  bar.className = `h-full transition-all duration-300 ${state.casco > 50 ? 'bg-emerald-400' : state.casco > 25 ? 'bg-amber-400' : 'bg-rose-500'}`;
  document.getElementById('hud-era').textContent = `${getEstacao()} · ${state.ano} a.C.`;
  document.getElementById('badge-rolo').textContent = state.rolo.length;
}

function renderTitleOverlay(overlay) {
  const temSave = hasValidSave();
  const diffAtual = getDifficultyConfig(selectedDifficulty);

  const diffButtons = Object.values(DIFICULDADES).map(d => {
    const active = selectedDifficulty === d.id;
    return `<button data-action="set-difficulty" data-diff="${d.id}" class="diff-pill px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${active ? 'active' : 'bg-white/80 text-[#2a2016] border-[#d5c19c] hover:border-[#c8963e]'}">
      ${d.nome}
    </button>`;
  }).join('');

  const chapterButtons = CAPITULOS_META.map(c => {
    const isSelected = selectedChapterId === c.id;
    if (c.disponivel) {
      return `<button data-action="select-chapter" data-chapter="${c.id}" class="text-left px-2.5 py-1.5 rounded-xl border-2 text-xs transition ${isSelected ? 'border-[#6e2753] bg-white shadow-sm' : 'border-[#d5c19c] bg-white/75'}">
        <div class="flex items-center justify-between gap-1">
          <span class="font-bold text-[#132c42]">Cap. ${c.numero} · Tiro e o Levante</span>
          <span class="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Jogável</span>
        </div>
        <div class="text-[10px] text-[#6b5740]">${c.periodo}</div>
      </button>`;
    }
    return `<div class="text-left px-2.5 py-1.5 rounded-xl border border-[#d5c19c]/80 bg-[#efe1c6]/60 text-xs opacity-70 cursor-not-allowed">
      <div class="flex items-center justify-between gap-1">
        <span class="font-semibold text-[#5a4225] truncate">${c.titulo}</span>
        <span class="px-1.5 py-0.5 rounded-full bg-[#d5c19c]/70 text-[#4a3b2c] text-[10px] font-bold shrink-0">Em breve</span>
      </div>
    </div>`;
  }).join('');

  overlay.innerHTML = `
    <div id="title-card" class="pergaminho-modal rounded-2xl max-w-xl w-full p-4 sm:p-5 text-center space-y-3 max-h-[86dvh] overflow-y-auto thin-scroll">
      <div class="space-y-1">
        <div class="inline-block px-3 py-0.5 rounded-full bg-[#6e2753] text-[#fde68a] text-[11px] font-bold tracking-wide">${CAP.subtitulo.toUpperCase()}</div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-[#132c42] leading-tight">Rota Fenícia:<br><span class="text-[#6e2753]">Eras do Mediterrâneo</span></h1>
      </div>

      <div class="flex flex-col sm:flex-row gap-2 justify-center">
        <button data-action="iniciar-jogo" class="btn-purpura px-6 py-2.5 rounded-xl font-bold text-sm shadow-md">⛵ Jogar</button>
        ${temSave ? '<button data-action="continuar-jogo" class="btn-mar px-6 py-2.5 rounded-xl font-bold text-sm shadow-md">🧭 Continuar Jogo</button>' : ''}
      </div>

      <div class="bg-white/75 border border-[#d5c19c] rounded-xl p-2.5 space-y-1.5 text-left">
        <div class="flex flex-wrap items-center justify-between gap-1.5">
          <span class="text-[11px] font-bold uppercase tracking-wide text-[#5a4225]">Dificuldade</span>
          <div class="flex items-center gap-1.5">${diffButtons}</div>
        </div>
        <div class="text-[11px] text-[#4a3b2c] text-right">${diffAtual.resumo}</div>
      </div>

      <div class="text-left space-y-1.5">
        <div class="text-[11px] font-bold uppercase tracking-wide text-[#5a4225]">Capítulos da Saga</div>
        <div class="grid sm:grid-cols-2 gap-1.5">
          ${chapterButtons}
        </div>
      </div>
    </div>`;
}

function render() {
  try {
    updateHUD();
    const visual = document.getElementById('scene-visual');
    const overlay = document.getElementById('scene-overlay');
    const panel = document.getElementById('bottom-panel');
    const floating = document.getElementById('stage-floating');
    const btnMapa = document.getElementById('btn-ver-mapa');
    const encPill = document.getElementById('stage-encomenda-pill');
    const hudStats = document.getElementById('hud-stats');

    if (hudStats) {
      hudStats.classList.toggle('hidden', state.screen === 'title');
    }

    if (state.encomenda) {
      encPill.textContent = `📜 Encomenda: ${state.encomenda.descricao}`;
      encPill.classList.remove('hidden');
    } else {
      encPill.classList.add('hidden');
    }

    const mapMarkup = () => getMapSVG({
      state,
      ports: CAP.ports,
      routes: CAP.routes,
      portosAto1: CAP.portosAto1,
      isModal: false
    });

    if (state.screen === 'title') {
      visual.innerHTML = mapMarkup();
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.classList.remove('hidden');
      renderTitleOverlay(overlay);
      return;
    }

    if (state.screen === 'shipwreck') {
      visual.innerHTML = mapMarkup();
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.classList.remove('hidden');
      overlay.innerHTML = `
        <div class="pergaminho-modal rounded-2xl max-w-md w-full p-6 text-center space-y-4">
          <div class="text-4xl">🌊</div>
          <h2 class="text-xl font-extrabold text-[#943d22]">O Casco Não Resistiu!</h2>
          <p class="text-xs sm:text-sm text-[#4a3b2c]">O <em>Estrela de Tiro</em> foi rebocado ao último porto seguro, mas Batnoam salvou o Sinete de Cornalina e o Rolo das Rotas.</p>
          <button data-action="retomar-porto" class="btn-mar w-full py-3 rounded-xl font-bold text-sm">⚓ Retomar do Último Porto</button>
        </div>`;
      return;
    }

    if (state.screen === 'epilogue') {
      visual.innerHTML = mapMarkup();
      floating.classList.add('hidden');
      panel.classList.add('hidden');
      overlay.classList.remove('hidden');
      resumoLegadoAtual = `ROTA FENÍCIA: ERAS DO MEDITERRÂNEO — CAPÍTULO 1 CONCLUÍDO (814 a.C.)\nProtagonista: Batnoam (Casa Zakar) | Dificuldade: ${getDifficultyConfig().nome}\nViagens: ${state.viagensTotais} | Prata final: ${fmtSiclos(state.prata)} | Portos: ${state.portosVisitados.length}/5\nAlianças: ${state.amizadeNeferet ? 'Neferet (Egito)' : '—'} | ${state.ensinouAlfabeto ? 'Alfabeto em Rodes' : '—'}\nLegado para Cartago (Cap. 2): ${CAP.legados[state.escolhaFinal] || ''}`;
      overlay.innerHTML = `
        <div class="pergaminho-modal rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 max-h-[88dvh] overflow-y-auto thin-scroll">
          <div class="flex items-center justify-between border-b border-[#d5c19c] pb-3">
            <div>
              <div class="text-xs font-bold text-[#6e2753] uppercase">814 a.C. · Rolo das Rotas</div>
              <h2 class="text-xl font-extrabold text-[#132c42]">Legado da Casa Zakar</h2>
            </div>
            <div class="sinete w-12 h-12 rounded-full flex items-center justify-center text-[#fde68a] text-xl font-bold">★</div>
          </div>
          <p class="text-xs sm:text-sm italic text-[#4a3b2c] bg-white/75 p-3 rounded-xl border border-[#d5c19c]">
            "Deixo Tiro sob a Estrela Fenícia rumo a Qart-Hadasht (Cartago). Que meus descendentes guardem estas rotas e nunca esqueçam os povos que este mar uniu." — Batnoam
          </p>
          <div class="grid grid-cols-3 gap-2 text-center text-xs">
            <div class="bg-white/85 p-2 rounded-xl border border-[#d5c19c]"><div class="font-bold text-[#132c42] text-base">${state.viagensTotais}</div>Viagens</div>
            <div class="bg-white/85 p-2 rounded-xl border border-[#d5c19c]"><div class="font-bold text-[#6e2753] text-base">${fmtSiclos(state.prata)}</div>Prata Final</div>
            <div class="bg-white/85 p-2 rounded-xl border border-[#d5c19c]"><div class="font-bold text-emerald-700 text-base">${state.portosVisitados.length}/5</div>Portos</div>
          </div>
          <div class="text-xs sm:text-sm bg-amber-50 border border-amber-200 p-3 rounded-xl text-[#2a2016]">
            <strong>Decisão Final:</strong> ${CAP.legados[state.escolhaFinal] || ''}
          </div>
          <div class="flex flex-wrap gap-2 justify-end pt-1">
            <button data-action="copiar-resumo" class="btn-mar px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm">📋 Copiar Resumo</button>
            <button data-action="iniciar-jogo" class="btn-purpura px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm">🔄 Jogar Novamente</button>
          </div>
        </div>`;
      return;
    }

    overlay.classList.add('hidden');
    floating.classList.remove('hidden');
    panel.classList.remove('hidden');

    if (state.screen === 'port') {
      visual.innerHTML = getPortSVG(state.port);
      btnMapa.classList.remove('hidden');
      document.getElementById('stage-pill').textContent = `${CAP.ports[state.port].nome} (${CAP.ports[state.port].regiao}) · Ato ${state.ato} · ${state.ano} a.C.`;
      if (state.dialog) renderDialogPanel(panel);
      else renderPortPanel(panel);
    } else if (state.screen === 'sea') {
      visual.innerHTML = mapMarkup();
      btnMapa.classList.add('hidden');
      document.getElementById('stage-pill').textContent = `No Mar: ${CAP.ports[state.sailFrom].nome} → ${CAP.ports[state.sailTo].nome} (Dia ${state.sailDay} de ${state.sailTarget})`;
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
        showToast('Resumo do legado copiado!');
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
  showToast('Resumo do legado copiado!');
}

function renderDialogPanel(panel) {
  const d = state.dialog;
  const line = d.lines[d.idx];
  const isLast = d.idx === d.lines.length - 1;
  const choicesHTML = (isLast && d.choices)
    ? `<div class="grid sm:grid-cols-${d.choices.length > 2 ? '3' : '2'} gap-2 pt-2">
        ${d.choices.map((c, i) => `
          <button data-action="dialog-choice" data-idx="${i}" class="choice-btn text-left p-2.5 rounded-xl bg-white/95 border-2 border-[#d5c19c]">
            <div class="font-bold text-xs sm:text-sm text-[#132c42]">${c.label}</div>
            <div class="flex flex-wrap gap-1 mt-1">${c.tags.map(t => `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">${t}</span>`).join('')}</div>
          </button>`).join('')}
      </div>`
    : `<div class="flex justify-end pt-2">
        <button data-action="avancar-dialogo" class="btn-mar px-5 py-2 rounded-xl text-xs sm:text-sm font-bold">${isLast ? 'Continuar ✓' : 'Próximo →'}</button>
      </div>`;

  panel.innerHTML = `
    <div class="p-3 sm:p-4 overflow-y-auto thin-scroll flex-1 flex items-center">
      <div class="max-w-5xl mx-auto w-full space-y-2">
        <div class="flex items-start gap-3">
          <div class="w-14 h-14 sm:w-16 sm:h-16 shrink-0">${getPortraitSVG(line.char)}</div>
          <div class="bg-white/92 border border-[#d5c19c] rounded-xl p-3 flex-1">
            <div class="text-xs font-bold text-[#6e2753] uppercase">${line.nome}</div>
            <p class="text-xs sm:text-sm text-[#2a2016] mt-0.5 leading-relaxed">"${line.texto}"</p>
          </div>
        </div>
        ${choicesHTML}
      </div>
    </div>`;
}

function renderPortPanel(panel) {
  const p = CAP.ports[state.port];
  const tab = (id, label) => `<button data-action="port-tab" data-tab="${id}" class="px-3.5 py-2 text-xs sm:text-sm font-bold border-b-2 transition ${state.portTab === id ? 'border-[#6e2753] text-[#6e2753] bg-white/65' : 'border-transparent text-[#5a4225] hover:bg-white/30'}">${label}</button>`;
  let body = '';

  if (state.portTab === 'conversar') {
    const podeAto2 = state.port === 'tiro' && state.ato === 1 && state.dividaPaga;
    const podeAto3 = state.port === 'tiro' && state.ato === 2 && (state.portosVisitados.includes('citio') || state.portosVisitados.includes('rodes') || state.viagensTotais >= 3);
    const meta = state.ato === 1
      ? (!state.dividaPaga ? 'Objetivo: Junte 15 siclos e quite a dívida do pai em Tiro.' : 'Dívida quitada! Navegue no seu ritmo ou avance para 822 a.C. (Ato 2) em Tiro.')
      : state.ato === 2
      ? 'Ato 2 (822 a.C.): Explore Chipre e Rodes no seu ritmo antes de avançar para 814 a.C.'
      : 'Ato 3 (814 a.C.): Prepare seu barco e decida em Tiro como partir para fundar Cartago.';

    body = `
      <div class="max-w-5xl mx-auto w-full space-y-2.5">
        <div class="bg-white/88 border border-[#d5c19c] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="font-bold text-xs sm:text-sm text-[#132c42]">${p.nome} — ${p.regiao}</div>
            <p class="text-xs text-[#4a3b2c]">${p.desc}</p>
            <div class="text-[11px] font-semibold text-[#6e2753] mt-1">🎯 ${meta}</div>
          </div>
          <div class="flex flex-wrap gap-1.5 shrink-0">
            <button data-action="ouvir-boato" class="btn-mar px-3 py-2 rounded-xl text-xs font-bold">🗣️ Boatos e preços</button>
            <button data-action="abrir-encomenda" class="btn-purpura px-3 py-2 rounded-xl text-xs font-bold">📜 Encomenda Especial</button>
            <button data-action="historia-local" class="px-3 py-2 rounded-xl text-xs font-bold bg-[#efe1c6] border border-[#c8963e] text-[#2a2016]">🏛️ História local</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${state.port === 'tiro' && state.ato === 1 && !state.dividaPaga ? `<button data-action="pagar-divida" ${state.prata < 15 ? 'disabled' : ''} class="btn-purpura px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45">⚖️ Pagar Dívida do Pai (15 siclos)</button>` : ''}
          ${podeAto2 ? '<button data-action="avancar-ato2" class="btn-ouro px-4 py-2 rounded-xl text-xs font-extrabold shadow">★ Avançar para 822 a.C. (Ato 2)</button>' : ''}
          ${podeAto3 ? '<button data-action="avancar-ato3" class="btn-ouro px-4 py-2 rounded-xl text-xs font-extrabold shadow">★ Avançar para 814 a.C. (Ato 3)</button>' : ''}
          ${state.port === 'tiro' && state.ato === 3 ? '<button data-action="dilema-cartago" class="btn-terracota px-4 py-2 rounded-xl text-xs font-extrabold shadow">⛵ Decidir a Partida para Cartago</button>' : ''}
        </div>
      </div>`;
  } else if (state.portTab === 'mercado') {
    body = `
      <div class="max-w-5xl mx-auto w-full space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="text-xs text-[#4a3b2c]">
            Compre mercadorias locais para levar a outros portos (taxa portuária aqui: <strong>${fmtSiclos(getTaxaPorto(state.port))}</strong>).
          </div>
          ${temCargaVendavel() ? '<button data-action="abrir-dado" class="btn-purpura px-4 py-2 rounded-xl text-xs font-bold shadow">🎲 Rolar Dado / Vender Carga</button>' : ''}
        </div>
        <div class="grid sm:grid-cols-3 gap-2">
          ${p.compra.map(pid => {
            const pr = CAP.products[pid];
            const preco = pr.compra[state.port];
            return `<div class="bg-white/92 border border-[#d5c19c] rounded-xl p-2.5 flex items-center justify-between">
              <div>
                <div class="font-bold text-xs sm:text-sm">${pr.emoji} ${pr.nome}</div>
                <div class="text-[11px] text-[#6b5740]">Compra: <strong>${fmtSiclos(preco)}</strong></div>
              </div>
              <div class="flex items-center gap-1.5">
                <button data-action="comprar-produto" data-pid="${pid}" data-delta="-1" class="w-7 h-7 rounded-lg bg-[#e6d7ba] font-bold">−</button>
                <span class="w-5 text-center font-bold text-sm">${state.cargo[pid] || 0}</span>
                <button data-action="comprar-produto" data-pid="${pid}" data-delta="1" class="w-7 h-7 rounded-lg bg-[#132c42] text-white font-bold">+</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  } else {
    const destinos = Object.keys(CAP.ports).filter(id => id !== state.port && (state.ato >= 2 || CAP.portosAto1.includes(id)));
    body = `
      <div class="max-w-5xl mx-auto w-full space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <div class="bg-white/90 border border-[#d5c19c] rounded-xl px-3 py-1.5 flex items-center gap-2">
              <span class="text-xs font-bold">🛠️ Casco ${state.casco}%</span>
              <button data-action="consertar-casco" ${state.prata < 1 || state.casco >= 100 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg bg-[#132c42] text-white text-[11px] font-bold disabled:opacity-40">+10% (1 siclo)</button>
            </div>
            <div class="bg-white/90 border border-[#d5c19c] rounded-xl px-3 py-1.5 flex items-center gap-2">
              <span class="text-xs font-bold">💧 Água e Comida (${state.suprimentos} dias)</span>
              <button data-action="ajustar-agua" data-delta="-1" class="w-6 h-6 rounded bg-[#e6d7ba] font-bold text-xs">−</button>
              <button data-action="ajustar-agua" data-delta="1" class="w-6 h-6 rounded bg-[#132c42] text-white font-bold text-xs">+</button>
              <span class="text-[10px] text-[#6b5740]">(1 siclo/dia)</span>
            </div>
            ${state.prata < 2 && state.suprimentos < 5 ? '<button data-action="escambo-agua" class="btn-terracota px-3 py-1.5 rounded-xl text-xs font-bold">🤝 Escambo de Água</button>' : ''}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-bold text-[#5a4225]">🧭 Zarpar para:</span>
          ${destinos.map(id => {
            const r = getRoute(state.port, id);
            const d = (state.melhorias.velas && r.dias > 2) ? r.dias - 1 : r.dias;
            const temEnc = state.encomenda && state.encomenda.destino === id;
            return `<button data-action="zarpar" data-dest="${id}" class="btn-mar px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <span>${CAP.ports[id].nome}</span>
              <span class="text-[#fde68a]">(${d} dias)</span>
              ${temEnc ? '<span class="px-1.5 py-0.5 rounded bg-[#6e2753] text-[10px]">📜</span>' : ''}
            </button>`;
          }).join('')}
        </div>

        <div class="grid sm:grid-cols-2 gap-2">
          ${CAP.melhorias.map(m => {
            const jaTem = state.melhorias[m.id];
            const bloqueada = state.ato < m.atoMin;
            return `<div class="bg-white/90 border ${jaTem ? 'border-emerald-400 bg-emerald-50/40' : 'border-[#d5c19c]'} rounded-xl p-2.5 flex flex-col justify-between gap-1.5">
              <div class="flex items-start justify-between gap-2">
                <div class="font-bold text-xs text-[#132c42]">${m.emoji} ${m.nome}</div>
                ${jaTem
                  ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">✓ Instalada</span>'
                  : bloqueada
                  ? `<span class="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 text-[10px] font-bold shrink-0">Ato ${m.atoMin}</span>`
                  : `<button data-action="comprar-melhoria" data-id="${m.id}" ${state.prata < m.custo ? 'disabled' : ''} class="btn-ouro px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 disabled:opacity-45">${fmtSiclos(m.custo)}</button>`
                }
              </div>
              <p class="text-[11px] text-[#2a2016] leading-snug"><strong>O que muda:</strong> ${m.muda}</p>
              <p class="text-[10px] text-[#6b5740] italic leading-snug">Na história: ${m.historia}</p>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  panel.innerHTML = `
    <div class="flex items-center justify-between px-3 sm:px-5 border-b border-[#d5c19c] bg-[#efe1c6]/85 shrink-0">
      <div class="flex items-center gap-1">${tab('conversar', '💬 Conversar')}${tab('mercado', '⚖️ Mercado')}${tab('barco', '⛵ Barco')}</div>
      <span class="hidden sm:inline text-[11px] font-semibold text-[#6b5740]">Porão livre: <strong>${getEspacoLivre()} de ${getMaxPorao()} espaços</strong></span>
    </div>
    <div class="p-3 sm:p-4 overflow-y-auto thin-scroll flex-1">${body}</div>`;
}

function renderSeaPanel(panel) {
  if (!state.seaEvent) {
    panel.innerHTML = `<div class="p-4 flex-1 flex items-center justify-center text-center">
      <div class="space-y-1">
        <div class="font-bold text-sm text-[#132c42]">⛵ Navegando de ${CAP.ports[state.sailFrom].nome} para ${CAP.ports[state.sailTo].nome}</div>
        <p class="text-xs text-[#5a4225]">Dia ${state.sailDay} de ${state.sailTarget} · ${getEstacao()} · A tripulação mantém o rumo sob as velas.</p>
      </div>
    </div>`;
    return;
  }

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
      char: 'neferet',
      titulo: 'Bancos de Areia · Delta do Nilo',
      texto: 'Um prático egípcio oferece guiar o casco pela lama do Nilo até Tânis por 3 siclos ou 1 madeira de cedro.',
      ops: [
        { k: 'A', l: 'Pagar prático (3 siclos)', t: ['–3 siclos', 'Seguro', '+1 Reputação'], dis: state.prata < 3 },
        { k: 'B', l: 'Escambo: 1 madeira de cedro', t: ['–1 cedro', 'Seguro', '+1 Reputação'], dis: state.cargo.cedro < 1 },
        { k: 'C', l: 'Entrar sozinho medindo o fundo', t: ['–20% casco', '–1 dia água'] }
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
      char: 'adon',
      titulo: 'Vento Contrário na Costa',
      texto: 'O vento virou contra a proa! Forçamos os remos ou esperamos o vento virar na enseada?',
      ops: [
        { k: 'A', l: 'Forçar os remos', t: [state.melhorias.remos ? '0% dano (Remos Duplos)' : '–15% casco'] },
        { k: 'B', l: 'Esperar o vento virar', t: ['+2 dias'] }
      ]
    },
    calmaria: {
      char: 'adon',
      titulo: 'Calmaria no Mar Egeu',
      texto: 'A vela murchou completamente. Esperamos a brisa ou remamos em ritmo forte?',
      ops: [
        { k: 'A', l: 'Aguardar a brisa', t: [state.melhorias.remos ? '0 dias (Remos Duplos)' : '+1 dia'] },
        { k: 'B', l: 'Remar em ritmo forte', t: [state.melhorias.remos ? '0% dano (Remos Duplos)' : '–10% casco'] }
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
      char: 'adon',
      titulo: 'Tempestade no Mediterrâneo',
      texto: 'Ondas fortes atingem o casco! Aliviamos 1 carga ao mar ou seguramos tudo?',
      ops: [
        { k: 'A', l: 'Lançar 1 carga ao mar', t: ['–1 carga', '0% dano'] },
        { k: 'B', l: 'Segurar toda a carga', t: ['–20% casco'] }
      ]
    }
  }[state.seaEvent];

  panel.innerHTML = `<div class="p-3 sm:p-4 overflow-y-auto thin-scroll flex-1 flex items-center">
    <div class="max-w-5xl mx-auto w-full space-y-2.5">
      <div class="flex items-center gap-3">
        <div class="w-14 h-14 shrink-0">${getPortraitSVG(evData.char)}</div>
        <div>
          <div class="text-xs font-bold text-[#6e2753] uppercase">${evData.titulo}</div>
          <p class="text-xs sm:text-sm text-[#2a2016]">"${evData.texto}"</p>
        </div>
      </div>
      <div class="grid sm:grid-cols-${evData.ops.length} gap-2">
        ${evData.ops.map(o => `
          <button data-action="evento-mar" data-ev="${state.seaEvent}" data-op="${o.k}" ${o.dis ? 'disabled' : ''} class="choice-btn text-left p-2.5 rounded-xl bg-white/95 border-2 border-[#d5c19c] disabled:opacity-45">
            <div class="font-bold text-xs sm:text-sm text-[#132c42]">${o.k}. ${o.l}</div>
            <div class="flex flex-wrap gap-1 mt-1">${o.t.map(tag => `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">${tag}</span>`).join('')}</div>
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
  ['diario', 'boatos', 'glossario'].forEach(t => {
    const el = document.getElementById(`rtab-${t}`);
    if (el) {
      el.className = `px-3 py-2 text-xs font-bold border-b-2 transition ${state.roloTab === t ? 'border-[#6e2753] text-[#6e2753] bg-white/60' : 'border-transparent text-[#5a4225]'}`;
    }
  });
  const content = document.getElementById('rolo-content');

  if (state.roloTab === 'diario') {
    const badges = [];
    if (state.dividaPaga) badges.push('✓ Dívida do pai quitada');
    if (state.amizadeNeferet) badges.push('🤝 Aliança com Neferet (Egito)');
    if (state.ensinouAlfabeto) badges.push('✍️ Alfabeto ensinado em Rodes');
    content.innerHTML = `
      ${badges.length ? `<div class="flex flex-wrap gap-1.5 mb-2">${badges.map(b => `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">${b}</span>`).join('')}</div>` : ''}
      ${state.rolo.map(n => `<div class="bg-white/85 p-3 rounded-xl border border-[#d5c19c]"><div class="font-bold text-[#6e2753]">${n.titulo}</div><p class="text-[#4a3b2c] mt-0.5">${n.texto}</p></div>`).join('')}`;
  } else if (state.roloTab === 'boatos') {
    if (!state.boatosDescobertos.length) {
      content.innerHTML = '<p class="text-[#5a4225] bg-white/80 p-4 rounded-xl border border-[#d5c19c]">Você ainda não ouviu boatos comerciais. Na aba <strong>Conversar</strong> de qualquer porto, clique em <strong>Boatos e preços</strong> para registrar dicas aqui.</p>';
    } else {
      content.innerHTML = state.boatosDescobertos.map(pid => `
        <div class="bg-white/85 p-3 rounded-xl border border-[#d5c19c]">
          <div class="font-bold text-[#132c42]">⚓ ${CAP.ports[pid].nome} (${CAP.ports[pid].regiao})</div>
          <p class="text-[#4a3b2c] mt-0.5">${CAP.boatos[pid].resumo}</p>
        </div>`).join('');
    }
  } else {
    content.innerHTML = `<div class="grid sm:grid-cols-2 gap-2">${CAP.glossario.map(([k, v]) => `<div class="bg-white/85 p-2.5 rounded-xl border border-[#d5c19c]"><strong>${k}:</strong> ${v}</div>`).join('')}</div>`;
  }
}

function renderExtratoModal() {
  document.getElementById('extrato-tbody').innerHTML = state.extrato.map(e => `
    <tr>
      <td class="p-2">${e.motivo}</td>
      <td class="p-2 text-right font-bold ${e.delta > 0 ? 'text-emerald-700' : e.delta < 0 ? 'text-rose-700' : 'text-[#6b5740]'}">${e.delta > 0 ? '+' : ''}${fmtSiclos(e.delta)}</td>
      <td class="p-2 text-right font-bold">${fmtSiclos(e.saldo)}</td>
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
    case 'set-difficulty':
      if (DIFICULDADES[target.dataset.diff]) {
        selectedDifficulty = target.dataset.diff;
        render();
      }
      break;
    case 'select-chapter':
      carregarCapitulo(target.dataset.chapter).then(() => render());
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
      concluirVendaNoPopup(target.dataset.neferet === '1');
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
      pagarDivida();
      break;
    case 'avancar-ato2':
      avancarAto2();
      break;
    case 'avancar-ato3':
      avancarAto3();
      break;
    case 'dilema-cartago':
      abrirDilemaCartago();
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
  setupHubBackButton();
  setupImportListener();
  render();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
