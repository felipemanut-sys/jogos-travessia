/* =========================================================================
   ERA DOS REINOS — ETAPA 4 (VERSÃO FINAL COMPLETA DO PROTÓTIPO HTML)
   ========================================================================= */

// ---------- FALLBACK SEGURO DE ARMAZENAMENTO (LOCALSTORAGE + MEMÓRIA) ----------
const SafeStorage = {
  mem: {},
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return this.mem[key] || null;
    }
  },
  set(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      this.mem[key] = val;
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      delete this.mem[key];
    }
  }
};

// ---------- ÁUDIO SINTETIZADO (WEB AUDIO API COM FALLBACK SEGURO) ----------
const Sound = {
  ctx: null,
  enabled: true,
  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) {}
  },
  toggle() {
    this.enabled = !this.enabled;
    const icon = this.enabled ? '🔊' : '🔇';
    const bStart = document.getElementById('btn-sound-start');
    const bMenu = document.getElementById('btn-sound-menu');
    if (bStart) bStart.textContent = icon;
    if (bMenu) bMenu.textContent = this.enabled ? '🔊 Som: Ligado' : '🔇 Som: Desligado';
    if (this.enabled) this.play('click');
  },
  play(type) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      const playTone = (freq, start, dur, wave, peakGain) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = wave || 'triangle';
        o.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peakGain, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(start);
        o.stop(start + dur + 0.02);
      };

      if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.05);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now); osc.stop(now + 0.06);
      } else if (type === 'explore' || type === 'caravan') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.14);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now); osc.stop(now + 0.16);
      } else if (type === 'build') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.setValueAtTime(390, now + 0.07);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now); osc.stop(now + 0.2);
      } else if (type === 'era') {
        // Fanfarra curta medieval (quinta justa + oitava: Ré4 -> Lá4 -> Ré5)
        playTone(293.66, now, 0.22, 'triangle', 0.075);
        playTone(440.00, now + 0.10, 0.24, 'triangle', 0.08);
        playTone(587.33, now + 0.21, 0.36, 'triangle', 0.085);
        playTone(293.66, now + 0.21, 0.36, 'sine', 0.045);
      } else if (type === 'pact' || type === 'mission') {
        // Acorde diplomático suave (Dó4 - Mi4 - Sol4 - Dó5)
        playTone(261.63, now, 0.28, 'sine', 0.055);
        playTone(329.63, now + 0.06, 0.28, 'sine', 0.055);
        playTone(392.00, now + 0.12, 0.30, 'triangle', 0.06);
        playTone(523.25, now + 0.19, 0.34, 'sine', 0.05);
      } else if (type === 'victory') {
        // Celebração curta ao concluir a Maravilha
        [293.66, 369.99, 440.00, 587.33].forEach((freq, i) => {
          playTone(freq, now + i * 0.09, 0.32, 'triangle', 0.08);
        });
        playTone(440.00, now + 0.34, 0.50, 'sine', 0.05);
        playTone(587.33, now + 0.34, 0.50, 'triangle', 0.075);
        playTone(880.00, now + 0.38, 0.48, 'sine', 0.045);
      } else if (type === 'turn') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now); osc.stop(now + 0.11);
      }
    } catch (e) {}
  }
};

// ---------- CONSTANTES E DADOS HISTÓRICOS ----------
const SAVE_KEY = 'era_dos_reinos_save_v4';
const MEDALS_KEY = 'era_dos_reinos_medalhas_v1';
const CODEX_KEY = 'era_dos_reinos_codice_v1';

const MEDALS = [
  { id: 'cartographer', icon: '🗺️', name: 'Cartógrafo Real', desc: 'Explorar 15 ou mais territórios no mapa.' },
  { id: 'route_master', icon: '🐪', name: 'Mestre das Rotas', desc: 'Completar 3 caravanas comerciais.' },
  { id: 'peace_guardian', icon: '🕊️', name: 'Guardião da Paz', desc: 'Alcançar relação 85+ com ambos os vizinhos.' },
  { id: 'house_of_sages', icon: '📚', name: 'Casa dos Sábios', desc: 'Pesquisar todas as 6 invenções históricas.' },
  { id: 'unbreakable_wall', icon: '🛡️', name: 'Muralha Inabalável', desc: 'Atingir 30 ou mais de Defesa do Reino.' },
  { id: 'master_architect', icon: '🏗️', name: 'Arquiteto Mestre', desc: 'Evoluir 4 construções para o Nível 2.' },
  { id: 'wonder_builder', icon: '🏛️', name: 'Construtor de Maravilha', desc: 'Concluir a Maravilha na Era 3.' },
  { id: 'sovereign_strategist', icon: '⚔️', name: 'Soberano Estrategista', desc: 'Vencer uma partida no modo Estrategista.' }
];

const CODEX_ENTRIES = [
  {
    id: 'heavy_plow',
    category: 'Invenção',
    period: 'Séculos IX–X',
    title: 'Arado Pesado de Ferro',
    text: 'Com relha de ferro e rodas, o arado pesado revolvia solos úmidos e fundos do norte europeu. Isso ampliou as colheitas de trigo e ajudou a sustentar vilas maiores.',
    hint: 'Pesquise a invenção Arado Pesado de Ferro.'
  },
  {
    id: 'watermill',
    category: 'Invenção',
    period: 'Séculos IX–XI',
    title: 'Moinho d’Água',
    text: 'Movido pela força dos rios, o moinho hidráulico moía grãos muito mais depressa que o trabalho manual e passou a ser usado também em serrarias e oficinas.',
    hint: 'Pesquise a invenção Moinho d’Água.'
  },
  {
    id: 'paper',
    category: 'Invenção',
    period: 'Séculos VIII–X',
    title: 'Papel de Samarcanda',
    text: 'A técnica chinesa de fabricar papel chegou a Samarcanda e Bagdá no século VIII. Mais leve e barato que o pergaminho, multiplicou bibliotecas e registros administrativos.',
    hint: 'Pesquise a invenção Papel de Samarcanda.'
  },
  {
    id: 'astrolabe',
    category: 'Invenção',
    period: 'Séculos IX–XI',
    title: 'Álgebra e Astrolábio',
    text: 'Em Bagdá, Al-Khwarizmi organizou a álgebra como disciplina própria, enquanto astrônomos aperfeiçoaram o astrolábio para orientar viajantes, navios e cálculos de hora.',
    hint: 'Pesquise a invenção Álgebra e Astrolábio.'
  },
  {
    id: 'guilds',
    category: 'Invenção',
    period: 'Séculos XI–XII',
    title: 'Guildas de Artesãos',
    text: 'Com o crescimento das cidades, mestres e aprendizes formaram corporações de ofício. Elas definiam padrões de qualidade, preços justos e ensino técnico nas oficinas.',
    hint: 'Pesquise a invenção Guildas de Artesãos.'
  },
  {
    id: 'wall_eng',
    category: 'Invenção',
    period: 'Séculos IX–XII',
    title: 'Engenharia de Muralhas',
    text: 'Muralhas duplas, fossos e torres redondas reduziam o impacto de aríetes e catapultas. Constantinopla e fortalezas medievais resistiram a cercos graças a essa técnica.',
    hint: 'Pesquise a invenção Engenharia de Muralhas.'
  },
  {
    id: 'wonder_franks',
    category: 'Maravilha',
    period: 'Século IX',
    title: 'Catedral de Aquisgrão',
    text: 'Erguida a pedido de Carlos Magno como capela palatina em Aquisgrão, uniu engenharia romana e inspiração bizantina, tornando-se o grande símbolo do Império Carolíngio.',
    hint: 'Construa a Catedral de Aquisgrão ou conclua eventos francos.'
  },
  {
    id: 'wonder_abbasids',
    category: 'Maravilha',
    period: 'Século IX',
    title: 'Grande Casa da Sabedoria',
    text: 'Em Bagdá, a Bayt al-Hikma reuniu sábios de diversas línguas e religiões para traduzir, debater e ampliar textos de matemática, medicina, óptica e astronomia.',
    hint: 'Construa a Grande Casa da Sabedoria ou conclua eventos abássidas.'
  },
  {
    id: 'wonder_byzantines',
    category: 'Maravilha',
    period: 'Séculos IX–XII',
    title: 'Basílica de Santa Sofia',
    text: 'Com sua cúpula monumental iluminada por dezenas de janelas em Constantinopla, Santa Sofia foi durante séculos a maior igreja do mundo cristão e referência arquitetônica.',
    hint: 'Construa a Basílica de Santa Sofia ou conclua eventos bizantinos.'
  },
  {
    id: 'carolingian_renaissance',
    category: 'Reino Franco',
    period: 'Séculos IX–XI',
    title: 'Renascimento Carolíngio e Feiras',
    text: 'Carlos Magno incentivou escolas em mosteiros com Alcuíno de Iorque e difundiu a escrita minúscula carolíngia. Ao mesmo tempo, feiras como a de Saint-Denis ligaram mercadores de toda a Europa.',
    hint: 'Conclua um evento exclusivo do Reino Franco ou a Embaixada de Abul-Abbas.'
  },
  {
    id: 'abbasid_golden_age',
    category: 'Califado Abássida',
    period: 'Séculos IX–X',
    title: 'Traduções e Observatórios de Bagdá',
    text: 'Sob o califa Al-Mamun, astrônomos em Bagdá construíram observatórios e calcularam com notável precisão o comprimento de um grau do meridiano terrestre.',
    hint: 'Conclua um evento exclusivo do Califado Abássida.'
  },
  {
    id: 'byzantine_silk_law',
    category: 'Império Bizantino',
    period: 'Séculos IX–XI',
    title: 'Seda Imperial e Basílicas',
    text: 'Constantinopla controlava oficinas de seda púrpura cobiçadas em todo o Mediterrâneo. No mesmo período, o imperador Leão VI reuniu as leis do império em grego nas Basílicas.',
    hint: 'Conclua um evento exclusivo do Império Bizantino.'
  }
];

const ERA_MISSIONS = {
  1: {
    id: 'era1_harvest',
    era: 1,
    title: 'Colheita Segura',
    desc: 'Atingir +12 Comida/turno ou erguer 3 construções.',
    reward: { food: 20, wood: 15 },
    rewardText: '+20 🌾 e +15 🪵'
  },
  2: {
    id: 'era2_bridges',
    era: 2,
    title: 'Pontes e Caravanas',
    desc: 'Enviar 1 caravana comercial ou aceitar 1 proposta diplomática.',
    reward: { gold: 25, knowledge: 10 },
    rewardText: '+25 🪙 e +10 📜'
  },
  3: {
    id: 'era3_shield',
    era: 3,
    title: 'Escudo do Reino',
    desc: 'Alcançar Defesa 15 ou pesquisar 4 invenções.',
    reward: { gold: 30, stone: 20 },
    rewardText: '+30 🪙 e +20 🪨'
  }
};

const DIFFICULTIES = {
  explorer: {
    id: 'explorer',
    name: 'Aprendiz',
    startMult: 1.25,
    costMult: 0.85,
    penaltyMult: 0.65,
    maintenanceMult: 0.5,
    defenseReqMult: 0.75
  },
  strategist: {
    id: 'strategist',
    name: 'Estrategista',
    startMult: 1.0,
    costMult: 1.0,
    penaltyMult: 1.0,
    maintenanceMult: 1.0,
    defenseReqMult: 1.0
  },
  grandmaster: {
    id: 'grandmaster',
    name: 'Grão-Mestre',
    startMult: 0.9,
    costMult: 1.15,
    penaltyMult: 1.35,
    maintenanceMult: 1.4,
    defenseReqMult: 1.3
  }
};

const ROYAL_DECREES = {
  agrarian: {
    id: 'agrarian',
    icon: '🌾',
    name: 'Fomento Agrário',
    short: '+20% Comida, -10% Ouro',
    desc: 'Incentiva lavouras e celeiros em todo o reino.'
  },
  free_fair: {
    id: 'free_fair',
    icon: '🪙',
    name: 'Feira Franca',
    short: '+25% Ouro, -2 Defesa',
    desc: 'Reduz tarifas nas feiras e atrai mercadores.'
  },
  patronage: {
    id: 'patronage',
    icon: '📜',
    name: 'Mecenato Imperial',
    short: '+25% Saber, -2 Ouro/t',
    desc: 'Financia escribas, astrônomos e bibliotecas.'
  },
  border_guard: {
    id: 'border_guard',
    icon: '🛡️',
    name: 'Guarda de Fronteira',
    short: '+6 Defesa, -2 Comida/t',
    desc: 'Mantém patrulhas constantes nas muralhas.'
  }
};

const CIVILIZATIONS = {
  franks: {
    id: 'franks',
    name: 'Reino Franco',
    capital: 'Aquisgrão',
    bonusText: '+20% Comida em Fazendas e +Defesa inicial.',
    wonderName: 'Catedral de Aquisgrão',
    historySummary: 'O Reino Franco unificou grande parte da Europa Ocidental sob Carlos Magno, incentivou a agricultura, abriu escolas em mosteiros e ergueu a Catedral (Capela Palatina) de Aquisgrão.',
    names: {
      farm: 'Fazenda',
      lumber: 'Serraria',
      quarry: 'Pedreira',
      market: 'Feira Medieval',
      scholar: 'Mosteiro',
      defense: 'Muralha e Guarnição',
      wonder: 'Catedral de Aquisgrão'
    },
    emblemSvg: `<svg viewBox="0 0 40 40" class="w-6 h-6"><path d="M20 4 L34 10 V21 C34 29 27 34 20 37 C13 34 6 29 6 21 V10 Z" fill="#1d4ed8" stroke="#d4a84f" stroke-width="2"/><path d="M20 11 C22 15 22 19 20 25 C18 19 18 15 20 11 Z M13 18 C16 17 18 19 20 22 C17 22 14 21 13 18 Z M27 18 C24 17 22 19 20 22 C23 22 26 21 27 18 Z" fill="#facc15"/></svg>`
  },
  abbasids: {
    id: 'abbasids',
    name: 'Califado Abássida',
    capital: 'Bagdá',
    bonusText: '+25% Conhecimento em Casas da Sabedoria e desconto em Invenções.',
    wonderName: 'Grande Casa da Sabedoria',
    historySummary: 'Com capital na cidade circular de Bagdá, o Califado Abássida viveu a Era de Ouro Islâmica, reunindo cientistas de várias culturas na Casa da Sabedoria e conectando rotas da Ásia ao Mediterrâneo.',
    names: {
      farm: 'Irrigação',
      lumber: 'Carpintaria',
      quarry: 'Pedreira',
      market: 'Bazar',
      scholar: 'Casa da Sabedoria',
      defense: 'Muralha e Guarnição',
      wonder: 'Grande Casa da Sabedoria'
    },
    emblemSvg: `<svg viewBox="0 0 40 40" class="w-6 h-6"><circle cx="20" cy="20" r="15" fill="#15803d" stroke="#d4a84f" stroke-width="2"/><path d="M23 11 A9 9 0 1 0 23 29 A7 7 0 1 1 23 11 Z" fill="#facc15"/><polygon points="26,16 27.3,19 30.5,19.3 28,21.4 28.8,24.5 26,22.8 23.2,24.5 24,21.4 21.5,19.3 24.7,19" fill="#facc15"/></svg>`
  },
  byzantines: {
    id: 'byzantines',
    name: 'Império Bizantino',
    capital: 'Constantinopla',
    bonusText: '+25% Ouro em Mercados/Caravanas e Muralhas mais fortes.',
    wonderName: 'Basílica de Santa Sofia',
    historySummary: 'Herdeiro do Império Romano do Oriente, o Império Bizantino fez de Constantinopla a ponte comercial entre Europa e Ásia, protegida por muralhas lendárias e coroada pela Basílica de Santa Sofia.',
    names: {
      farm: 'Fazenda Imperial',
      lumber: 'Carpintaria Naval',
      quarry: 'Pedreira de Mármore',
      market: 'Mercado do Bósforo',
      scholar: 'Escola Imperial',
      defense: 'Muralha Teodosiana',
      wonder: 'Basílica de Santa Sofia'
    },
    emblemSvg: `<svg viewBox="0 0 40 40" class="w-6 h-6"><path d="M20 4 L34 10 V21 C34 29 27 34 20 37 C13 34 6 29 6 21 V10 Z" fill="#7e22ce" stroke="#d4a84f" stroke-width="2"/><rect x="18" y="10" width="4" height="20" rx="1" fill="#facc15"/><rect x="11" y="17" width="18" height="4" rx="1" fill="#facc15"/></svg>`
  }
};

const ERAS = {
  1: {
    name: 'Aldeias e Reinos',
    century: 'Séc. VIII–IX',
    desc: 'Novos reinos se firmam na Europa enquanto Bagdá e Constantinopla lideram o saber e o comércio.',
    requiredTechs: 2,
    nextCost: { food: 26, wood: 22, gold: 18 }
  },
  2: {
    name: 'Cidades Muradas',
    century: 'Séc. X–XI',
    desc: 'Feiras, guildas e rotas marítimas conectam povos e multiplicam o conhecimento.',
    requiredTechs: 4,
    nextCost: { food: 36, stone: 28, gold: 32 }
  },
  3: {
    name: 'Grandes Rotas e Cruzadas',
    century: 'Séc. XII–XIII',
    desc: 'Europa, Bizâncio e o Mundo Islâmico se encontram no Oriente entre tensões, tratados e trocas culturais.',
    requiredTechs: 0,
    nextCost: null
  }
};

const TERRAINS = {
  plains: { name: 'Planície', bonus: '🌾 +2 Comida para Fazenda' },
  forest: { name: 'Floresta', bonus: '🪵 +2 Madeira para Serraria/Oficina' },
  mountain: { name: 'Montanha', bonus: '🪨 +2 Pedra para Pedreira • 🛡️ +2 Defesa para Muralha' },
  river: { name: 'Rio / Oásis', bonus: '🌾 +3 Comida para Fazenda • 🪙 +2 Ouro para Mercado' }
};

const BUILDINGS = {
  farm: {
    id: 'farm',
    icon: '🌾',
    cost: { wood: 10 },
    upgradeCost: { wood: 14, stone: 10, gold: 8 },
    upgradeEra: 1,
    baseYield: { food: 5 },
    desc: 'Produz Comida para explorar terras e enviar caravanas.',
    eraRequired: 1
  },
  lumber: {
    id: 'lumber',
    icon: '🪵',
    cost: { food: 8 },
    upgradeCost: { wood: 10, stone: 12, gold: 8 },
    upgradeEra: 1,
    baseYield: { wood: 5 },
    desc: 'Produz Madeira para construções e reformas.',
    eraRequired: 1
  },
  quarry: {
    id: 'quarry',
    icon: '🪨',
    cost: { wood: 10, food: 6 },
    upgradeCost: { wood: 14, stone: 10, gold: 10 },
    upgradeEra: 2,
    baseYield: { stone: 5 },
    desc: 'Extrai Pedra para muralhas, Nível 2 e a Maravilha.',
    eraRequired: 1
  },
  market: {
    id: 'market',
    icon: '🪙',
    cost: { wood: 12, stone: 6 },
    upgradeCost: { wood: 16, stone: 14, gold: 12 },
    upgradeEra: 2,
    baseYield: { gold: 5 },
    desc: 'Gera Ouro para diplomacia, caravanas e grandes obras.',
    eraRequired: 1
  },
  scholar: {
    id: 'scholar',
    icon: '📜',
    cost: { wood: 10, stone: 10 },
    upgradeCost: { wood: 14, stone: 16, gold: 14 },
    upgradeEra: 2,
    baseYield: { knowledge: 5 },
    desc: 'Gera Conhecimento para pesquisar invenções reais.',
    eraRequired: 1
  },
  defense: {
    id: 'defense',
    icon: '🛡️',
    cost: { wood: 8, stone: 12 },
    upgradeCost: { stone: 16, gold: 12 },
    upgradeEra: 2,
    baseYield: { defense: 8 },
    desc: 'Aumenta a Defesa do Reino para proteger a população nas Cruzadas.',
    eraRequired: 1
  },
  wonder: {
    id: 'wonder',
    icon: '🏛️',
    cost: { food: 40, wood: 40, stone: 45, gold: 45 },
    upgradeCost: null,
    upgradeEra: 3,
    baseYield: { knowledge: 10 },
    desc: 'Obra máxima da sua civilização na Era 3. Conclui a partida com vitória!',
    eraRequired: 3
  }
};

const TECHS = [
  {
    id: 'heavy_plow',
    era: 1,
    name: 'Arado Pesado de Ferro',
    cost: 12,
    fact: 'O arado de ferro permitiu cultivar solos mais fundos na Europa, aumentando muito as colheitas.',
    effectText: '+2 Comida em todas as Fazendas.'
  },
  {
    id: 'watermill',
    era: 1,
    name: 'Moinho d’Água',
    cost: 14,
    fact: 'Rodas movidas pelos rios moíam grãos mais rápido e levavam água para as plantações.',
    effectText: '+2 Comida em Rios/Oásis e +2 Madeira em Serrarias.'
  },
  {
    id: 'paper',
    era: 1,
    name: 'Papel de Samarcanda',
    cost: 16,
    fact: 'Mais barato que o pergaminho, o papel chegou ao mundo islâmico no séc. VIII e espalhou livros.',
    effectText: '+2 Conhecimento em todas as Casas da Sabedoria/Mosteiros.'
  },
  {
    id: 'astrolabe',
    era: 2,
    name: 'Álgebra e Astrolábio',
    cost: 20,
    fact: 'A álgebra de Al-Khwarizmi e o astrolábio tornaram as rotas comerciais e cálculos muito mais precisos.',
    effectText: '+30% Ouro nas Caravanas e exploração custa 7 Comida.'
  },
  {
    id: 'guilds',
    era: 2,
    name: 'Guildas de Artesãos',
    cost: 22,
    fact: 'Associações de mestres e aprendizes elevaram a qualidade das construções nas cidades medievais.',
    effectText: '-15% no custo de evolução para Nível 2 em todas as construções.'
  },
  {
    id: 'wall_eng',
    era: 2,
    name: 'Engenharia de Muralhas',
    cost: 24,
    fact: 'Torres redondas e muralhas duplas protegiam as cidades durante cercos e expedições.',
    effectText: '+4 Defesa extra em todas as Muralhas e Guarnições.'
  }
];

const DISCOVERIES = [
  { title: 'Ruínas romanas antigas', text: 'Blocos de pedra bem talhados de uma antiga estrada foram reaproveitados.', res: 'stone', amount: 15, icon: '🪨' },
  { title: 'Fonte termal fértil', text: 'Uma nascente de água limpa ajudou a abastecer os celeiros da região.', res: 'food', amount: 15, icon: '🌾' },
  { title: 'Rota antiga de seda', text: 'Viajantes deixaram mapas e moedas de troca ao passar pela fronteira.', res: 'gold', amount: 15, icon: '🪙' },
  { title: 'Manuscrito perdido', text: 'Sábios encontraram anotações antigas de astronomia e medicina.', res: 'knowledge', amount: 12, icon: '📜' }
];

// ---------- 14 EVENTOS HISTÓRICOS REAIS ----------
const EVENTS = [
  {
    id: 'abul_abbas',
    minEra: 1,
    title: 'Embaixada do Elefante Abul-Abbas (802)',
    desc: 'Embaixadores chegam com presentes raros e um elefante branco para celebrar a amizade entre Ocidente e Oriente.',
    fact: 'Em 802, o califa Harun al-Rashid enviou o elefante real Abul-Abbas como presente diplomático ao imperador Carlos Magno.',
    choices: [
      {
        label: 'Receber a embaixada com festa (-8 🌾, +14 Relação, +10 🪙)',
        apply: (s) => { s.resources.food = Math.max(0, s.resources.food - 8); Game.changeAllRelations(14); s.resources.gold += 10; return 'A diplomacia brilhou e os reinos vizinhos ficaram mais próximos!'; }
      },
      {
        label: 'Retribuir com mapas e livros (+12 📜, +10 Relação)',
        apply: (s) => { s.resources.knowledge += 12; Game.changeAllRelations(10); return 'Os presentes culturais fortaleceram a confiança mútua.'; }
      }
    ]
  },
  {
    id: 'baghdad_classics',
    minEra: 1,
    title: 'Tradução dos Clássicos em Bagdá',
    desc: 'Tradutores de várias culturas estão reunindo obras gregas, persas e indianas na Casa da Sabedoria.',
    fact: 'Fundada pelos califas abássidas em Bagdá, a Casa da Sabedoria preservou e ampliou a ciência da Antiguidade.',
    choices: [
      {
        label: 'Enviar estudiosos para colaborar (-10 🪙, +20 📜, +8 Relação)',
        apply: (s) => { s.resources.gold = Math.max(0, s.resources.gold - 10); s.resources.knowledge += 20; Game.changeAllRelations(8); return 'A troca científica aproximou os reinos e trouxe novos livros!'; }
      },
      {
        label: 'Trocar alimentos por tratados médicos (-8 🌾, +15 📜)',
        apply: (s) => { s.resources.food = Math.max(0, s.resources.food - 8); s.resources.knowledge += 15; return 'Seus médicos aprenderam novos cuidados para a população.'; }
      }
    ]
  },
  {
    id: 'constantinople_silk',
    minEra: 1,
    title: 'Comércio de Seda em Constantinopla',
    desc: 'Oficinas imperiais e mercadores do Bósforo oferecem tecidos de seda raros em troca de parceria comercial.',
    fact: 'Constantinopla controlava o comércio de seda no Mediterrâneo, gerando grande riqueza para o Império Bizantino.',
    choices: [
      {
        label: 'Abrir entreposto de tecidos (+20 🪙, +6 Relação)',
        apply: (s) => { s.resources.gold += 20; Game.changeAllRelations(6); return 'Os tecidos atraíram compradores de toda a região!'; }
      },
      {
        label: 'Trocar ouro por pedra e madeira nobre (-10 🪙, +16 🪨, +14 🪵)',
        apply: (s) => { s.resources.gold = Math.max(0, s.resources.gold - 10); s.resources.stone += 16; s.resources.wood += 14; return 'Materiais excelentes chegaram para suas construções.'; }
      }
    ]
  },
  {
    id: 'fertile_flood',
    minEra: 1,
    title: 'Cheia Fértil dos Rios',
    desc: 'As chuvas da estação irrigaram os vales sem causar estragos, prometendo uma colheita abundante.',
    fact: 'Na Idade Média, boas cheias e sistemas de irrigação garantiam fartura e crescimento das vilas.',
    choices: [
      {
        label: 'Encher os celeiros da capital (+22 🌾)',
        apply: (s) => { s.resources.food += 22; return 'Os celeiros ficaram cheios para novas explorações!'; }
      },
      {
        label: 'Exportar o excedente para vizinhos (+12 🌾, +12 🪙, +6 Relação)',
        apply: (s) => { s.resources.food += 12; s.resources.gold += 12; Game.changeAllRelations(6); return 'A colheita rendeu alimento, moedas e boa vizinhança.'; }
      }
    ]
  },
  {
    id: 'severe_drought',
    minEra: 1,
    title: 'Seca Severa',
    desc: 'Meses sem chuva diminuíram as colheitas da região. O povo pede apoio imediato do governante.',
    fact: 'Secas prolongadas eram um grande desafio na Idade Média e exigiam bons estoques de grãos, canais de irrigação e comércio ativo.',
    choices: [
      {
        label: (s) => `Distribuir estoques dos celeiros (-${Math.round(12 * Game.getDifficultyConfig(s.difficulty).penaltyMult)} 🌾, +8 Relação)`,
        apply: (s) => {
          const loss = Math.round(12 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
          s.resources.food = Math.max(0, s.resources.food - loss);
          Game.changeAllRelations(8);
          return `Você abriu os celeiros (-${loss} 🌾) e manteve o povo unido e respeitado.`;
        }
      },
      {
        label: (s) => {
          const goldCost = Math.round(12 * Game.getDifficultyConfig(s.difficulty).costMult);
          return `Comprar grãos de vizinhos (-${goldCost} 🪙, +18 🌾)`;
        },
        apply: (s) => {
          const goldCost = Math.round(12 * Game.getDifficultyConfig(s.difficulty).costMult);
          if (s.resources.gold >= goldCost) {
            s.resources.gold -= goldCost;
            s.resources.food += 18;
            return `As caravanas trouxeram alimento a tempo (-${goldCost} 🪙, +18 🌾)!`;
          }
          const loss = Math.round(10 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
          s.resources.food = Math.max(0, s.resources.food - loss);
          return `Faltou Ouro para importar grãos! A seca reduziu os estoques (-${loss} 🌾).`;
        }
      },
      {
        label: 'Aplicar técnicas hidráulicas de irrigação (usa 10 📜 → +14 🌾 e +10 🪙)',
        apply: (s) => {
          if (s.resources.knowledge >= 10) {
            s.resources.knowledge -= 10;
            s.resources.food += 14;
            s.resources.gold += 10;
            return 'Seus engenheiros abriram canais de irrigação, transformando a seca em safra (+14 🌾, +10 🪙)!';
          }
          s.resources.knowledge += 6;
          const loss = Math.round(8 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
          s.resources.food = Math.max(0, s.resources.food - loss);
          return `Faltava Saber (10 📜) para concluir os canais (-${loss} 🌾), mas os estudos renderam +6 📜.`;
        }
      }
    ]
  },
  {
    id: 'spice_caravan',
    minEra: 1,
    title: 'Caravana de Especiarias',
    desc: 'Mercadores chegam trazendo canela, cravo, pimenta e mapas de terras distantes.',
    fact: 'Especiarias vindas da Ásia eram tão valiosas na Idade Média que impulsionavam rotas comerciais por terra e mar.',
    choices: [
      {
        label: 'Realizar grande feira livre (+18 🪙, +6 Relação)',
        apply: (s) => { s.resources.gold += 18; Game.changeAllRelations(6); return 'A feira movimentou a cidade e encheu o tesouro!'; }
      },
      {
        label: 'Adquirir mapas e livros raros (-8 🪙, +18 📜)',
        apply: (s) => { s.resources.gold = Math.max(0, s.resources.gold - 8); s.resources.knowledge += 18; return 'Os novos mapas ampliaram o conhecimento dos seus sábios.'; }
      }
    ]
  },
  {
    id: 'avicenna_medicine',
    minEra: 2,
    title: 'Avicena e a Medicina',
    desc: 'O famoso Cânone da Medicina de Ibn Sina (Avicena) chega às bibliotecas, ensinando higiene e cuidados médicos.',
    fact: 'Escrito por volta de 1025, o Cânone da Medicina de Avicena foi usado em universidades da Europa e do Oriente por séculos.',
    choices: [
      {
        label: 'Traduzir e aplicar nos hospitais (-10 🪙, +18 📜, +12 🌾)',
        apply: (s) => { s.resources.gold = Math.max(0, s.resources.gold - 10); s.resources.knowledge += 18; s.resources.food += 12; return 'A saúde da população melhorou e o saber médico avançou!'; }
      },
      {
        label: 'Compartilhar cópias com vizinhos (+12 📜, +10 Relação)',
        apply: (s) => { s.resources.knowledge += 12; Game.changeAllRelations(10); return 'Os reinos vizinhos agradeceram o gesto de cooperação científica.'; }
      }
    ]
  },
  {
    id: 'champagne_fairs',
    minEra: 2,
    title: 'Feiras de Champagne',
    desc: 'Mercadores da Europa e do Oriente se reúnem em grandes feiras para trocar tecidos, lã e especiarias.',
    fact: 'Entre os séculos XII e XIII, as Feiras de Champagne foram o principal ponto de encontro comercial da Europa Ocidental.',
    choices: [
      {
        label: 'Reduzir taxas para atrair visitantes (+20 🪙, +8 Relação)',
        apply: (s) => { s.resources.gold += 20; Game.changeAllRelations(8); return 'A feira ficou famosa e atraiu viajantes de longe!'; }
      },
      {
        label: 'Garantir segurança nas estradas (+6 🛡️, +10 🪙)',
        apply: (s) => { s.bonusDefense += 6; s.resources.gold += 10; return 'As rotas ficaram mais seguras e sua Defesa aumentou!'; }
      }
    ]
  },
  {
    id: 'frontier_raiders',
    minEra: 2,
    title: 'Salteadores nas Rotas Comerciais',
    desc: 'Bandos armados ameaçam interceptar mercadores e cobradores de impostos na fronteira do reino.',
    fact: 'A segurança das estradas medievais dependia de guarnições nas muralhas, acordos locais ou escoltas pagas pelos mercadores.',
    choices: [
      {
        label: (s) => `Repelir com as Muralhas e Guarnição (exige ${Game.getScaledDefenseReq(16)} 🛡️ → +18 🪙 e +8 🪵)`,
        apply: (s) => {
          const req = Game.getScaledDefenseReq(16);
          if (Game.getTotalDefense() >= req) {
            s.resources.gold += 18;
            s.resources.wood += 8;
            return `Guarnições firmes (${Game.getTotalDefense()}/${req} 🛡️) expulsaram os salteadores e recuperaram cargas (+18 🪙, +8 🪵)!`;
          }
          const loss = Math.round(14 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
          s.resources.gold = Math.max(0, s.resources.gold - loss);
          s.bonusDefense += 3;
          return `Defesa insuficiente (${Game.getTotalDefense()}/${req} 🛡️): perdemos ${loss} 🪙, mas reforçamos a patrulha (+3 🛡️).`;
        }
      },
      {
        label: (s) => {
          const bribe = Math.round(14 * Game.getDifficultyConfig(s.difficulty).costMult);
          return `Pagar salvo-conduto para evitar saques (-${bribe} 🪙, protege estoques)`;
        },
        apply: (s) => {
          const bribe = Math.round(14 * Game.getDifficultyConfig(s.difficulty).costMult);
          s.resources.gold = Math.max(0, s.resources.gold - bribe);
          return `O acordo custou ${bribe} 🪙, mas manteve os mercadores a salvo sem perdas de suprimentos.`;
        }
      },
      {
        label: 'Traçar rotas alternativas com cartógrafos (usa 12 📜 → +16 🪙 e +10 Relação)',
        apply: (s) => {
          if (s.resources.knowledge >= 12) {
            s.resources.knowledge -= 12;
            s.resources.gold += 16;
            Game.changeAllRelations(10);
            return 'Novas cartas geográficas desviaram os bandos e abriram rotas mais lucrativas (+16 🪙, +10 Relação)!';
          }
          const loss = Math.round(10 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
          s.resources.food = Math.max(0, s.resources.food - loss);
          return `Sem 12 📜 para mapear rotas seguras, um comboio atrasou (-${loss} 🌾).`;
        }
      }
    ]
  },
  {
    id: 'schism_dialogue',
    minEra: 2,
    title: 'Cisma e Diálogo (1054)',
    desc: 'Divergências religiosas entre Roma e Constantinopla geram tensão diplomática, mas estudiosos propõem diálogo.',
    fact: 'Em 1054 ocorreu o Grande Cisma entre a Igreja Católica Romana e a Igreja Ortodoxa Oriental, marcando a história medieval.',
    choices: [
      {
        label: 'Promover encontro de sábios e diplomatas (+12 Relação, +14 📜)',
        apply: (s) => { Game.changeAllRelations(12); s.resources.knowledge += 14; return 'O diálogo manteve as portas abertas para o comércio e o saber.'; }
      },
      {
        label: 'Reforçar a autonomia e a defesa local (+6 🛡️, +10 🪙)',
        apply: (s) => { s.bonusDefense += 6; s.resources.gold += 10; return 'Seu reino se manteve firme e protegido em tempos incertos.'; }
      }
    ]
  },
  {
    id: 'crusades_call',
    minEra: 3,
    title: 'Convocação das Cruzadas (1095)',
    desc: 'Grandes expedições partem rumo ao Mediterrâneo Oriental. A tensão cresce nas fronteiras e exige sabedoria.',
    fact: 'Em 1095, o Concílio de Clermont deu início às Cruzadas, um período de conflitos, mas também de intenso contato entre Europa e Oriente.',
    choices: [
      {
        label: (s) => `Manter fronteira firme com Muralhas (exige ${Game.getScaledDefenseReq(18)} 🛡️ ou Aliança → +14 🪨, +12 📜)`,
        apply: (s) => {
          const def = Game.getTotalDefense();
          const req = Game.getScaledDefenseReq(18);
          if (def >= req || Game.hasAnyAlliance()) {
            s.resources.stone += 14;
            s.resources.knowledge += 12;
            return `Sua Defesa (${def}/${req} 🛡️) e acordos protegeram o reino sem perdas (+14 🪨, +12 📜)!`;
          } else {
            const loss = Math.round(14 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
            s.resources.food = Math.max(0, s.resources.food - loss);
            s.bonusDefense += 4;
            return `Defesa abaixo de ${req} 🛡️ exigiu suprimentos extras (-${loss} 🌾), mas reforçou as muralhas (+4 🛡️).`;
          }
        }
      },
      {
        label: (s) => {
          const cost = Math.round(16 * Game.getDifficultyConfig(s.difficulty).costMult);
          return `Apaziguar expedições com tributo e salvo-conduto (-${cost} 🪙, +14 Relação)`;
        },
        apply: (s) => {
          const cost = Math.round(16 * Game.getDifficultyConfig(s.difficulty).costMult);
          s.resources.gold = Math.max(0, s.resources.gold - cost);
          Game.changeAllRelations(14);
          return `O acordo diplomático custou ${cost} 🪙 e evitou confrontos nas fronteiras (+14 Relação).`;
        }
      },
      {
        label: 'Mediação cultural de sábios e tradutores (usa 14 📜 → +20 🪙, +12 Relação)',
        apply: (s) => {
          if (s.resources.knowledge >= 14) {
            s.resources.knowledge -= 14;
            s.resources.gold += 20;
            Game.changeAllRelations(12);
            return 'Seus sábios transformaram a tensão em intercâmbio comercial seguro (+20 🪙, +12 Relação)!';
          }
          s.resources.food = Math.max(0, s.resources.food - 10);
          s.resources.knowledge += 10;
          return 'Faltou Saber (14 📜) para mediar toda a expedição (-10 🌾), mas você reuniu relatos (+10 📜).';
        }
      }
    ]
  },
  {
    id: 'siege_and_walls',
    minEra: 3,
    title: 'Cerco e Muralhas',
    desc: 'Batedores avisam que tropas rivais se aproximam de uma cidade comercial aliada. Como responder?',
    fact: 'Muralhas bem planejadas e estoques de água e grãos eram decisivos para resistir a cercos na Idade Média.',
    choices: [
      {
        label: (s) => `Defender com a força das Muralhas (exige ${Game.getScaledDefenseReq(20)} 🛡️ ou Aliança → +20 🪙, +12 🪨)`,
        apply: (s) => {
          const def = Game.getTotalDefense();
          const req = Game.getScaledDefenseReq(20);
          if (def >= req || Game.hasAnyAlliance()) {
            s.resources.gold += 20;
            s.resources.stone += 12;
            return `Suas muralhas inabaláveis (${def}/${req} 🛡️) repeliram o cerco sem perdas (+20 🪙, +12 🪨)!`;
          } else {
            const loss = Math.round(14 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
            s.resources.wood = Math.max(0, s.resources.wood - loss);
            s.bonusDefense += 4;
            return `Defesa abaixo de ${req} 🛡️: você improvisou barreiras (-${loss} 🪵) e reforçou a guarnição (+4 🛡️).`;
          }
        }
      },
      {
        label: (s) => {
          const cost = Math.round(14 * Game.getDifficultyConfig(s.difficulty).costMult);
          return `Pagar resgate diplomático para encerrar o cerco (-${cost} 🪙, +10 Relação, +4 🛡️)`;
        },
        apply: (s) => {
          const cost = Math.round(14 * Game.getDifficultyConfig(s.difficulty).costMult);
          s.resources.gold = Math.max(0, s.resources.gold - cost);
          Game.changeAllRelations(10);
          s.bonusDefense += 4;
          return `O acordo (-${cost} 🪙) evitou o confronto e reforçou a guarda (+4 🛡️).`;
        }
      },
      {
        label: 'Aplicar engenharia defensiva e contraminas (usa 12 📜 → +8 🛡️ e +14 🪨)',
        apply: (s) => {
          if (s.resources.knowledge >= 12) {
            s.resources.knowledge -= 12;
            s.bonusDefense += 8;
            s.resources.stone += 14;
            return 'A engenharia de cerco transformou a crise em fortaleza (+8 🛡️, +14 🪨)!';
          }
          const loss = Math.round(10 * Game.getDifficultyConfig(s.difficulty).penaltyMult);
          s.resources.wood = Math.max(0, s.resources.wood - loss);
          return `Sem 12 📜 para a engenharia completa, os reparos consumiram ${loss} 🪵.`;
        }
      }
    ]
  },
  {
    id: 'mediterranean_routes',
    minEra: 3,
    title: 'Rotas Marítimas do Mediterrâneo',
    desc: 'Navios mercantes ligam portos italianos, bizantinos e árabes usando astrolábios e mapas portulanos.',
    fact: 'As rotas marítimas do Mediterrâneo conectaram culturas durante as Cruzadas, espalhando ciência, papel e especiarias.',
    choices: [
      {
        label: 'Equipar navios e caravanas (+22 🪙, +10 📜)',
        apply: (s) => { s.resources.gold += 22; s.resources.knowledge += 10; return 'As viagens ficaram mais rápidas e lucrativas!'; }
      },
      {
        label: 'Compartilhar cartas náuticas com vizinhos (+14 Relação, +16 📜)',
        apply: (s) => { Game.changeAllRelations(14); s.resources.knowledge += 16; return 'A cartografia aproximou portos europeus, bizantinos e árabes.'; }
      }
    ]
  },
  {
    id: 'medieval_universities',
    minEra: 3,
    title: 'Universidades Medievais',
    desc: 'Mestres e estudantes se organizam em centros permanentes de ensino inspirados em Al-Qarawiyyin, Bolonha e Paris.',
    fact: 'Al-Qarawiyyin (859), Bolonha (1088) e Paris (séc. XII) estão entre as universidades mais antigas do mundo.',
    choices: [
      {
        label: 'Fundar faculdades de ciências e artes (-12 🪙, +26 📜)',
        apply: (s) => { s.resources.gold = Math.max(0, s.resources.gold - 12); s.resources.knowledge += 26; return 'Estudantes de vários reinos vieram aprender em sua capital!'; }
      },
      {
        label: 'Formar arquitetos para a Grande Maravilha (+18 🪨, +16 🪵)',
        apply: (s) => { s.resources.stone += 18; s.resources.wood += 16; return 'Mestres construtores aceleraram as obras do reino!'; }
      }
    ]
  },
  {
    id: 'treaty_of_jaffa',
    minEra: 3,
    title: 'Tratado de Jaffa (1192)',
    desc: 'Líderes negociam uma trégua duradoura que garante passagem segura para peregrinos e comerciantes.',
    fact: 'Em 1192, Saladino e Ricardo Coração de Leão firmaram o Tratado de Jaffa, encerrando a Terceira Cruzada por meio da diplomacia.',
    choices: [
      {
        label: 'Assinar o acordo de livre passagem (+15 Relação, +18 🪙, +12 📜)',
        apply: (s) => { Game.changeAllRelations(15); s.resources.gold += 18; s.resources.knowledge += 12; return 'A paz reabriu as rotas e trouxe prosperidade para todos!'; }
      },
      {
        label: 'Apoiar o tratado mantendo muralhas atentas (+10 Relação, +6 🛡️)',
        apply: (s) => { Game.changeAllRelations(10); s.bonusDefense += 6; return 'A trégua trouxe calma sem descuidar da proteção da cidade.'; }
      }
    ]
  },
  // ---------- 6 EVENTOS EXCLUSIVOS POR CIVILIZAÇÃO (2 POR POVO) ----------
  {
    id: 'frank_carolingian_schools',
    civId: 'franks',
    minEra: 1,
    codexId: 'carolingian_renaissance',
    title: 'Escolas do Renascimento Carolíngio',
    desc: 'O sábio Alcuíno de Iorque propõe abrir novas escolas em Aquisgrão e nos mosteiros para ensinar leitura, escrita clara e cálculo.',
    fact: 'No século IX, Carlos Magno convidou Alcuíno de Iorque para organizar escolas palatinas e difundir a escrita minúscula carolíngia.',
    choices: [
      {
        label: 'Financiar escolas e copistas (-10 🪙, +20 📜, +6 Relação)',
        apply: (s) => {
          const cost = Math.max(6, Math.round(10 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.gold = Math.max(0, s.resources.gold - cost);
          s.resources.knowledge += 20;
          Game.changeAllRelations(6);
          return `As escolas de Aquisgrão floresceram (-${cost} 🪙, +20 📜)!`;
        }
      },
      {
        label: 'Apoiar os mosteiros com mantimentos (-8 🌾, +14 📜)',
        apply: (s) => {
          const cost = Math.max(5, Math.round(8 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.food = Math.max(0, s.resources.food - cost);
          s.resources.knowledge += 14;
          return `Os monges copiaram novos livros para o reino (-${cost} 🌾, +14 📜).`;
        }
      }
    ]
  },
  {
    id: 'frank_saint_denis',
    civId: 'franks',
    minEra: 2,
    codexId: 'wonder_franks',
    title: 'Rotas da Feira de Saint-Denis',
    desc: 'Mercadores da Europa e do Mediterrâneo pedem proteção real nas estradas para chegar à grande feira anual de Saint-Denis.',
    fact: 'A Feira de Saint-Denis, próxima a Paris, foi uma das mais importantes feiras medievais dos séculos IX a XI, atraindo comerciantes de vinho, lã e especiarias.',
    choices: [
      {
        label: 'Garantir escolta e pousadas (-10 🪵, +24 🪙, +8 Relação)',
        apply: (s) => {
          const cost = Math.max(6, Math.round(10 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.wood = Math.max(0, s.resources.wood - cost);
          s.resources.gold += 24;
          Game.changeAllRelations(8);
          return `A Feira de Saint-Denis lotou de mercadores (+24 🪙 e +8 Relação)!`;
        }
      },
      {
        label: 'Cobrar pedágio justo e reforçar pontes (+16 🪙, +4 🛡️)',
        apply: (s) => {
          s.resources.gold += 16;
          s.bonusDefense += 4;
          return 'As estradas francas ficaram mais seguras e lucrativas (+16 🪙, +4 🛡️).';
        }
      }
    ]
  },
  {
    id: 'abbasid_translations',
    civId: 'abbasids',
    minEra: 1,
    codexId: 'abbasid_golden_age',
    title: 'Traduções da Casa da Sabedoria',
    desc: 'Caravanas trouxeram manuscritos gregos, persas e indianos de medicina e matemática para os tradutores de Bagdá.',
    fact: 'No século IX, tradutores como Hunayn ibn Ishaq verteram centenas de obras científicas para o árabe na Casa da Sabedoria em Bagdá.',
    choices: [
      {
        label: 'Patrocinar toda a equipe de tradução (-10 🪙, +24 📜)',
        apply: (s) => {
          const cost = Math.max(6, Math.round(10 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.gold = Math.max(0, s.resources.gold - cost);
          s.resources.knowledge += 24;
          return `Novos tratados de medicina e matemática foram concluídos (+24 📜)!`;
        }
      },
      {
        label: 'Compartilhar cópias com reinos vizinhos (+14 📜, +12 Relação)',
        apply: (s) => {
          s.resources.knowledge += 14;
          Game.changeAllRelations(12);
          return 'A generosidade científica de Bagdá foi admirada em todo o Mediterrâneo!';
        }
      }
    ]
  },
  {
    id: 'abbasid_observatory',
    civId: 'abbasids',
    minEra: 2,
    codexId: 'wonder_abbasids',
    title: 'Observatório Astronômico de Al-Mamun',
    desc: 'Astrônomos de Bagdá propõem erguer instrumentos de bronze para mapear as estrelas e medir o tamanho da Terra.',
    fact: 'No século IX, o califa Al-Mamun financiou o Observatório de Al-Shammasiyya em Bagdá, produzindo tabelas astronômicas usadas por séculos.',
    choices: [
      {
        label: 'Construir os instrumentos de precisão (-12 🪨, +22 📜, +12 🪙)',
        apply: (s) => {
          const cost = Math.max(7, Math.round(12 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.stone = Math.max(0, s.resources.stone - cost);
          s.resources.knowledge += 22;
          s.resources.gold += 12;
          return `Os mapas estelares tornaram nossas rotas mais seguras (+22 📜, +12 🪙)!`;
        }
      },
      {
        label: 'Publicar tábuas de navegação para mercadores (+16 📜, +10 🌾)',
        apply: (s) => {
          s.resources.knowledge += 16;
          s.resources.food += 10;
          return 'Os calendários agrícolas e de caravanas ficaram mais exatos!';
        }
      }
    ]
  },
  {
    id: 'byzantine_silk_workshops',
    civId: 'byzantines',
    minEra: 1,
    codexId: 'byzantine_silk_law',
    title: 'Oficinas Imperiais de Seda no Bósforo',
    desc: 'Os tecelões de Constantinopla apresentam rolos de seda púrpura prontos para comércio ou presentes diplomáticos.',
    fact: 'Entre os séculos IX e XI, as oficinas imperiais de seda de Constantinopla eram famosas pela qualidade e usadas como símbolo de prestígio em acordos diplomáticos.',
    choices: [
      {
        label: 'Vender o lote nos portos do Bósforo (+26 🪙, -6 🪵)',
        apply: (s) => {
          const cost = Math.max(4, Math.round(6 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.wood = Math.max(0, s.resources.wood - cost);
          s.resources.gold += 26;
          return `A seda púrpura rendeu alto lucro nos mercados (+26 🪙)!`;
        }
      },
      {
        label: 'Enviar sedas como presente aos reinos vizinhos (+14 🪙, +12 Relação)',
        apply: (s) => {
          s.resources.gold += 14;
          Game.changeAllRelations(12);
          return 'Os presentes de seda reforçaram a amizade com os vizinhos!';
        }
      }
    ]
  },
  {
    id: 'byzantine_basilika_law',
    civId: 'byzantines',
    minEra: 2,
    codexId: 'wonder_byzantines',
    title: 'Reforma do Direito Bizantino (Basílicas)',
    desc: 'Juristas de Constantinopla propõem organizar todas as leis do império em livros claros em grego para facilitar a justiça e o comércio.',
    fact: 'No fim do século IX, o imperador Leão VI publicou as Basílicas, uma grande compilação das leis romanas em grego que organizou a administração bizantina.',
    choices: [
      {
        label: 'Publicar os novos códigos em todo o império (-10 🪙, +18 📜, +6 🛡️)',
        apply: (s) => {
          const cost = Math.max(6, Math.round(10 * Game.getDifficultyConfig(s.difficulty).costMult));
          s.resources.gold = Math.max(0, s.resources.gold - cost);
          s.resources.knowledge += 18;
          s.bonusDefense += 6;
          return `Leis claras trouxeram ordem e estabilidade (+18 📜, +6 🛡️)!`;
        }
      },
      {
        label: 'Garantir regras justas aos mercadores estrangeiros (+16 🪙, +10 Relação)',
        apply: (s) => {
          s.resources.gold += 16;
          Game.changeAllRelations(10);
          return 'Mercadores confiaram ainda mais nos tribunais de Constantinopla!';
        }
      }
    ]
  }
];

// ---------- SVGS INLINE ----------
const SVG = {
  fog(explorable, exploreCost) {
    if (!explorable) return '';
    const cost = Number.isFinite(exploreCost) ? exploreCost : 10;
    return `<span class="fog-marker-wrap">` +
      `<span class="fog-cost-compact">` +
        `<svg viewBox="0 0 20 20" class="fog-wheat-svg" fill="none" aria-hidden="true">` +
          `<path d="M10 17.5V5.5" stroke="#5a3b1b" stroke-width="1.6" stroke-linecap="round"/>` +
          `<path d="M10 4C11.4 4.8 11.8 6.4 10 7.6C8.2 6.4 8.6 4.8 10 4Z" fill="#6b4620"/>` +
          `<path d="M10 8.2C7.7 7.6 6.3 8.9 6.6 10.7C8.4 10.9 9.6 9.9 10 8.2Z" fill="#6b4620"/>` +
          `<path d="M10 8.2C12.3 7.6 13.7 8.9 13.4 10.7C11.6 10.9 10.4 9.9 10 8.2Z" fill="#7c5226"/>` +
          `<path d="M10 11.6C7.6 11.1 6.2 12.4 6.6 14.1C8.4 14.3 9.6 13.3 10 11.6Z" fill="#5e3d1c"/>` +
          `<path d="M10 11.6C12.4 11.1 13.8 12.4 13.4 14.1C11.6 14.3 10.4 13.3 10 11.6Z" fill="#6b4620"/>` +
        `</svg>` +
        `<span>${cost}</span>` +
      `</span>` +
      `<span class="fog-explore-full">Explorar • ${cost}</span>` +
    `</span>`;
  },
  terrainBg(type, flipX, civId) {
    let svg;
    if (type === 'plains') {
      svg = `<svg viewBox="0 0 64 64" class="w-full h-full opacity-35 absolute inset-0 pointer-events-none">
        <path d="M8 46 Q20 40 32 46 T56 46" fill="none" stroke="#86efac" stroke-width="2"/>
        <path d="M14 54 Q26 49 38 54 T58 54" fill="none" stroke="#86efac" stroke-width="1.5"/>
      </svg>`;
    } else if (type === 'forest') {
      svg = `<svg viewBox="0 0 64 64" class="w-full h-full opacity-45 absolute inset-0 pointer-events-none">
        <polygon points="16,46 25,22 34,46" fill="#15803d"/>
        <polygon points="34,50 44,20 54,50" fill="#166534"/>
        <rect x="24" y="46" width="2" height="6" fill="#78350f"/>
        <rect x="43" y="50" width="2" height="6" fill="#78350f"/>
      </svg>`;
    } else if (type === 'mountain') {
      svg = `<svg viewBox="0 0 64 64" class="w-full h-full opacity-50 absolute inset-0 pointer-events-none">
        <polygon points="6,52 24,18 42,52" fill="#64748b"/>
        <polygon points="24,18 19,28 24,26 29,28" fill="#f3e7cf"/>
        <polygon points="26,52 44,24 60,52" fill="#475569"/>
      </svg>`;
    } else {
      svg = `<svg viewBox="0 0 64 64" class="w-full h-full opacity-55 absolute inset-0 pointer-events-none">
        <path d="M0 24 Q16 16 32 24 T64 24" fill="none" stroke="#7dd3fc" stroke-width="3"/>
        <path d="M0 40 Q16 32 32 40 T64 40" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
      </svg>`;
    }
    const wrapClass = flipX ? 'tile-terrain-wrap terrain-flip-x' : 'tile-terrain-wrap';
    return window.EraAssets && window.EraAssets.renderTerrainBg
      ? window.EraAssets.renderTerrainBg(civId || (state && state.civId) || 'franks', type, svg, flipX)
      : `<span class="${wrapClass}">${svg}</span>`;
  },
  cityCenter(era, civId, lazy) {
    let svg;
    if (era === 1) {
      svg = `<svg viewBox="0 0 64 64" class="w-10 h-10 sm:w-11 sm:h-11 drop-shadow">
        <rect x="14" y="28" width="36" height="24" rx="2" fill="#c27829" stroke="#f3e7cf" stroke-width="2"/>
        <polygon points="10,28 32,12 54,28" fill="#8c4316" stroke="#f3e7cf" stroke-width="2"/>
        <rect x="27" y="38" width="10" height="14" rx="1" fill="#2c1608"/>
      </svg>`;
    } else if (era === 2) {
      svg = `<svg viewBox="0 0 64 64" class="w-10 h-10 sm:w-11 sm:h-11 drop-shadow">
        <rect x="12" y="24" width="40" height="28" rx="2" fill="#cbd5e1" stroke="#d4a853" stroke-width="2"/>
        <rect x="10" y="18" width="10" height="34" fill="#94a3b8" stroke="#d4a853" stroke-width="1.5"/>
        <rect x="44" y="18" width="10" height="34" fill="#94a3b8" stroke="#d4a853" stroke-width="1.5"/>
        <polygon points="22,24 32,10 42,24" fill="#b45309" stroke="#d4a853" stroke-width="1.5"/>
        <rect x="27" y="38" width="10" height="14" rx="5" fill="#0f1b24"/>
      </svg>`;
    } else {
      svg = `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow">
        <rect x="10" y="24" width="44" height="28" rx="2" fill="#f3e7cf" stroke="#d4a853" stroke-width="2"/>
        <path d="M18 24 Q32 4 46 24 Z" fill="#d4a853" stroke="#fff7dc" stroke-width="1.5"/>
        <rect x="8" y="16" width="8" height="36" fill="#cbd5e1" stroke="#d4a853" stroke-width="1.5"/>
        <rect x="48" y="16" width="8" height="36" fill="#cbd5e1" stroke="#d4a853" stroke-width="1.5"/>
        <rect x="26" y="36" width="12" height="16" rx="6" fill="#0f1b24"/>
      </svg>`;
    }
    const activeCiv = civId || (state && state.civId) || 'franks';
    return window.EraAssets && window.EraAssets.renderBuildingSprite
      ? window.EraAssets.renderBuildingSprite(activeCiv, 'capital', svg, lazy ? 'w-full h-full object-contain' : 'tile-sprite-img tile-sprite-capital', `Capital Era ${era}`, Boolean(lazy))
      : svg;
  },
  building(type, level, civId, lazy) {
    const lv2 = level >= 2;
    const stroke = lv2 ? '#ecc470' : '#f3e7cf';
    const extraTower = lv2 ? `<rect x="45" y="13" width="9" height="37" rx="1" fill="#d4a853" stroke="#fff7dc" stroke-width="1.3"/><polygon points="44,13 49.5,5 55,13" fill="#b45309"/>` : '';

    const map = {
      farm: `<svg viewBox="0 0 64 64" class="w-9 h-9 sm:w-10 sm:h-10 drop-shadow">${extraTower}<rect x="10" y="34" width="38" height="16" rx="3" fill="#eab308" stroke="${stroke}" stroke-width="2"/><path d="M14 42 H44 M20 34 V50 M30 34 V50 M38 34 V50" stroke="#a16207" stroke-width="2"/><polygon points="18,34 29,18 40,34" fill="#b45309" stroke="${stroke}" stroke-width="1.5"/></svg>`,
      lumber: `<svg viewBox="0 0 64 64" class="w-9 h-9 sm:w-10 sm:h-10 drop-shadow">${extraTower}<rect x="12" y="30" width="36" height="20" rx="2" fill="#92400e" stroke="${stroke}" stroke-width="2"/><polygon points="8,30 30,14 52,30" fill="#78350f" stroke="${stroke}" stroke-width="1.5"/><circle cx="22" cy="42" r="4" fill="#d97706"/><circle cx="32" cy="42" r="4" fill="#d97706"/><circle cx="42" cy="42" r="4" fill="#d97706"/></svg>`,
      quarry: `<svg viewBox="0 0 64 64" class="w-9 h-9 sm:w-10 sm:h-10 drop-shadow">${extraTower}<polygon points="10,50 24,22 42,50" fill="#94a3b8" stroke="${stroke}" stroke-width="2"/><polygon points="28,50 42,28 54,50" fill="#64748b" stroke="${stroke}" stroke-width="1.5"/><path d="M20 28 L32 18" stroke="#ecc470" stroke-width="3" stroke-linecap="round"/></svg>`,
      market: `<svg viewBox="0 0 64 64" class="w-9 h-9 sm:w-10 sm:h-10 drop-shadow">${extraTower}<rect x="12" y="30" width="36" height="20" rx="2" fill="#f3e7cf" stroke="${stroke}" stroke-width="2"/><path d="M8 30 L14 18 H46 L52 30 Z" fill="#b84a54" stroke="#f3e7cf" stroke-width="2"/><circle cx="30" cy="40" r="5" fill="#d4a853"/></svg>`,
      scholar: `<svg viewBox="0 0 64 64" class="w-9 h-9 sm:w-10 sm:h-10 drop-shadow">${extraTower}<rect x="12" y="28" width="36" height="22" rx="2" fill="#334155" stroke="${stroke}" stroke-width="2"/><path d="M14 28 Q30 10 46 28 Z" fill="#0284c7" stroke="${stroke}" stroke-width="2"/><rect x="25" y="36" width="10" height="14" rx="5" fill="#ecc470"/></svg>`,
      defense: `<svg viewBox="0 0 64 64" class="w-9 h-9 sm:w-10 sm:h-10 drop-shadow">${extraTower}<rect x="14" y="20" width="32" height="32" rx="2" fill="#94a3b8" stroke="${stroke}" stroke-width="2"/><path d="M14 20 V14 H20 V20 H27 V14 H33 V20 H40 V14 H46 V20" fill="#cbd5e1" stroke="${stroke}" stroke-width="1.5"/><path d="M30 28 L38 32 V39 C38 44 34 47 30 49 C26 47 22 44 22 39 V32 Z" fill="#b84a54" stroke="#ecc470" stroke-width="1.5"/></svg>`,
      wonder: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow"><rect x="10" y="26" width="44" height="26" rx="2" fill="#f3e7cf" stroke="#b45309" stroke-width="2"/><path d="M16 26 Q32 2 48 26 Z" fill="#d4a853" stroke="#fff7dc" stroke-width="2"/><circle cx="32" cy="10" r="3" fill="#fff7dc"/><rect x="26" y="36" width="12" height="16" rx="6" fill="#78350f"/></svg>`
    };
    const svg = map[type] || '';
    if (!svg) return '';
    const activeCiv = civId || (state && state.civId) || 'franks';
    const imgCls = lazy
      ? 'w-full h-full object-contain'
      : (type === 'wonder' ? 'tile-sprite-img tile-sprite-wonder' : 'tile-sprite-img');
    return window.EraAssets && window.EraAssets.renderBuildingSprite
      ? window.EraAssets.renderBuildingSprite(activeCiv, type, svg, imgCls, type, Boolean(lazy))
      : svg;
  }
};

// ---------- LÓGICA PRINCIPAL DO JOGO ----------
let selectedDifficulty = 'explorer';
let selectedMode = 'classic';
const CRUSADE_MAX_TURNS = 15;
let journalFilter = 'all';
let panelTab = 'tile';
let state = null;
let _anim = { revealedTile: null, builtTile: null, upgradedTile: null };
let activeNeighborOffer = null;

const Codex = {
  getUnlocked() {
    try {
      const raw = SafeStorage.get(CODEX_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },
  mergeUnlocked(remoteList) {
    if (!Array.isArray(remoteList) || remoteList.length === 0) return false;
    const localList = this.getUnlocked();
    const merged = Array.from(new Set([...localList, ...remoteList]));
    if (merged.length !== localList.length) {
      SafeStorage.set(CODEX_KEY, JSON.stringify(merged));
      UI.updateCodexCount();
      return true;
    }
    return false;
  },
  unlock(id, silent = false) {
    if (!id || !CODEX_ENTRIES.some(c => c.id === id)) return false;
    const list = this.getUnlocked();
    if (list.includes(id)) return false;
    list.push(id);
    SafeStorage.set(CODEX_KEY, JSON.stringify(list));
    UI.updateCodexCount();
    const entry = CODEX_ENTRIES.find(c => c.id === id);
    if (entry && !silent) {
      UI.toast(`📖 Nova ficha no Códice: ${entry.title}!`);
    }
    if (window.EraDosReinosCloudSync) {
      window.EraDosReinosCloudSync.scheduleSave(state, Medals.getUnlocked(), list);
    }
    return true;
  },
  unlockForEvent(ev) {
    if (!ev) return;
    if (ev.codexId) {
      this.unlock(ev.codexId);
      return;
    }
    if (ev.id === 'abul_abbas') this.unlock('carolingian_renaissance');
    if (ev.id === 'baghdad_classics') this.unlock('wonder_abbasids');
  }
};

const Medals = {
  getUnlocked() {
    try {
      const raw = SafeStorage.get(MEDALS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },
  mergeUnlocked(remoteList) {
    if (!Array.isArray(remoteList) || remoteList.length === 0) return false;
    const localList = this.getUnlocked();
    const merged = Array.from(new Set([...localList, ...remoteList]));
    if (merged.length !== localList.length) {
      SafeStorage.set(MEDALS_KEY, JSON.stringify(merged));
      UI.updateMedalCount();
      return true;
    }
    return false;
  },
  unlock(id) {
    const list = this.getUnlocked();
    if (list.includes(id)) return false;
    list.push(id);
    SafeStorage.set(MEDALS_KEY, JSON.stringify(list));
    const m = MEDALS.find(x => x.id === id);
    if (m) {
      Sound.play('era');
      UI.toast(`🏅 Medalha desbloqueada: ${m.name}!`);
    }
    UI.updateMedalCount();
    if (window.EraDosReinosCloudSync) {
      window.EraDosReinosCloudSync.scheduleSave(state, list, Codex.getUnlocked());
    }
    return true;
  },
  checkAll() {
    if (!state) return;
    const revealedCount = state.tiles.filter(t => t.revealed).length;
    if (revealedCount >= 15) this.unlock('cartographer');
    if ((state.caravansCompleted || 0) >= 3) this.unlock('route_master');
    const rels = Object.values(state.diplomacy).map(d => d.relation);
    if (rels.length >= 2 && rels.every(r => r >= 85)) this.unlock('peace_guardian');
    if (state.techs.length >= TECHS.length) this.unlock('house_of_sages');
    if (Game.getTotalDefense() >= 30) this.unlock('unbreakable_wall');
    const lv2Count = state.tiles.filter(t => t.building && t.level >= 2).length;
    if (lv2Count >= 4) this.unlock('master_architect');
    if (state.won) {
      this.unlock('wonder_builder');
      if (state.difficulty === 'strategist' || state.difficulty === 'grandmaster') {
        this.unlock('sovereign_strategist');
      }
    }
  }
};

const Game = {
  init() {
    this.setMode('classic');
    this.setDifficulty('explorer');
    this.checkSavedGame();
    UI.updateMedalCount();
    UI.updateCodexCount();
    this.initCloudSync();
  },

  getDifficultyConfig(diffId) {
    return DIFFICULTIES[diffId] || DIFFICULTIES.explorer;
  },

  getScaledDefenseReq(baseReq) {
    const cfg = this.getDifficultyConfig(state && state.difficulty);
    return Math.max(6, Math.round(baseReq * (cfg.defenseReqMult || 1.0)));
  },

  ensureStateDefaults(targetState) {
    const s = targetState || state;
    if (!s) return s;
    if (!s.mode) s.mode = 'classic';
    if (!s.difficulty || !DIFFICULTIES[s.difficulty]) s.difficulty = 'explorer';
    if (s.activeDecree === undefined || (s.activeDecree !== null && !ROYAL_DECREES[s.activeDecree])) {
      s.activeDecree = null;
    }
    if (!Number.isFinite(s.decreeCooldown) || s.decreeCooldown < 0) {
      s.decreeCooldown = 0;
    }
    if (typeof s.supplyCrisis !== 'boolean') {
      s.supplyCrisis = false;
    }
    if (!Array.isArray(s.completedMissions)) s.completedMissions = [];
    if (!Array.isArray(s.techs)) s.techs = [];
    if (!Array.isArray(s.caravans)) s.caravans = [];
    if (!s.diplomacy || typeof s.diplomacy !== 'object') s.diplomacy = {};
    return s;
  },

  setMode(modeId) {
    selectedMode = modeId === 'crusade15' ? 'crusade15' : 'classic';
    const classicBtn = document.getElementById('mode-classic');
    const crusadeBtn = document.getElementById('mode-crusade15');
    if (classicBtn) {
      classicBtn.className = `mode-pill-btn${selectedMode === 'classic' ? ' active-classic' : ''}`;
    }
    if (crusadeBtn) {
      crusadeBtn.className = `mode-pill-btn${selectedMode === 'crusade15' ? ' active-crusade' : ''}`;
    }
  },

  isCrusadeMode() {
    return Boolean(state && state.mode === 'crusade15');
  },

  initCloudSync() {
    if (!window.EraDosReinosCloudSync) return;
    window.EraDosReinosCloudSync.init({
      onRemoteLoaded: (remote) => {
        if (!remote) return;
        if (Array.isArray(remote.medals)) {
          Medals.mergeUnlocked(remote.medals);
        }
        if (Array.isArray(remote.codex)) {
          Codex.mergeUnlocked(remote.codex);
        }
        if (remote.game_state && remote.game_state.civId && CIVILIZATIONS[remote.game_state.civId]) {
          let localUpdatedAt = 0;
          try {
            const raw = SafeStorage.get(SAVE_KEY);
            if (raw) {
              const parsed = JSON.parse(raw);
              localUpdatedAt = Number(parsed && parsed.updatedAt) || 0;
            }
          } catch (e) {}
          const remoteUpdatedAt = Number(remote.updatedAt || remote.game_state.updatedAt) || 0;
          if (!localUpdatedAt || remoteUpdatedAt > localUpdatedAt) {
            const mergedState = { ...remote.game_state, updatedAt: remoteUpdatedAt || Date.now() };
            SafeStorage.set(SAVE_KEY, JSON.stringify(mergedState));
            this.checkSavedGame();
          }
        }
      }
    });
  },

  setDifficulty(diffId) {
    selectedDifficulty = DIFFICULTIES[diffId] ? diffId : 'explorer';
    const expBtn = document.getElementById('diff-explorer');
    const strBtn = document.getElementById('diff-strategist');
    const gmBtn = document.getElementById('diff-grandmaster');
    const idleCls = 'text-left p-2.5 rounded-xl border-2 border-slate-700 bg-[#162633] transition';
    if (expBtn) expBtn.className = selectedDifficulty === 'explorer'
      ? 'text-left p-2.5 rounded-xl border-2 border-[#2e8b6e] bg-[#142b26] transition'
      : idleCls;
    if (strBtn) strBtn.className = selectedDifficulty === 'strategist'
      ? 'text-left p-2.5 rounded-xl border-2 border-[#d4a853] bg-[#2a2318] transition'
      : idleCls;
    if (gmBtn) gmBtn.className = selectedDifficulty === 'grandmaster'
      ? 'text-left p-2.5 rounded-xl border-2 border-[#b84a54] bg-[#2c171b] transition'
      : idleCls;
  },

  checkSavedGame() {
    try {
      const raw = SafeStorage.get(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && saved.civId && CIVILIZATIONS[saved.civId]) {
          const civ = CIVILIZATIONS[saved.civId];
          const diff = this.getDifficultyConfig(saved.difficulty);
          const isCrusade = saved.mode === 'crusade15';
          const modeTag = isCrusade ? ' • Desafio 15t' : '';
          document.getElementById('continue-info').textContent =
            `${civ.name} • Era ${saved.era} • Turno ${saved.turn}${isCrusade ? '/15' : ''} (${diff.name})${modeTag}`;
          document.getElementById('continue-banner').classList.remove('hidden');
        }
      }
    } catch (e) {}
  },

  clearSave() {
    SafeStorage.remove(SAVE_KEY);
    document.getElementById('continue-banner').classList.add('hidden');
    if (window.EraDosReinosCloudSync) {
      window.EraDosReinosCloudSync.scheduleSave(null, Medals.getUnlocked(), Codex.getUnlocked());
    }
    UI.toast('Partida salva apagada.');
  },

  save() {
    if (!state) return;
    try {
      state.updatedAt = Date.now();
      SafeStorage.set(SAVE_KEY, JSON.stringify(state));
      if (window.EraDosReinosCloudSync) {
        window.EraDosReinosCloudSync.scheduleSave(state, Medals.getUnlocked(), Codex.getUnlocked());
      }
    } catch (e) {}
  },

  loadSavedGame() {
    try {
      const raw = SafeStorage.get(SAVE_KEY);
      if (!raw) return;
      state = this.ensureStateDefaults(JSON.parse(raw));
      Sound.play('click');
      this.enterGameScreen();
    } catch (e) {
      UI.toast('Não foi possível carregar a partida salva.');
    }
  },

  generateMap(extraRevealedCount = 0) {
    const terrainsPool = [
      'plains','plains','plains','plains','plains','plains','plains','plains','plains','plains','plains','plains',
      'forest','forest','forest','forest','forest','forest','forest','forest','forest','forest',
      'mountain','mountain','mountain','mountain','mountain','mountain','mountain','mountain',
      'river','river','river','river','river','river','river','river','river','plains'
    ];
    for (let i = terrainsPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [terrainsPool[i], terrainsPool[j]] = [terrainsPool[j], terrainsPool[i]];
    }
    const centerIdx = 19;
    const initialRevealed = new Set([10, 11, 12, 18, 19, 20, 26, 27, 28]);
    const extraRing = [17, 21, 3, 35];
    for (let k = 0; k < Math.min(extraRevealedCount, extraRing.length); k++) {
      initialRevealed.add(extraRing[k]);
    }

    const tiles = terrainsPool.map((terrain, index) => ({
      index,
      terrain,
      building: null,
      level: 1,
      isCityCenter: index === centerIdx,
      revealed: initialRevealed.has(index)
    }));

    tiles[centerIdx].terrain = 'plains';
    tiles[18].terrain = 'river';
    tiles[20].terrain = 'forest';
    tiles[11].terrain = 'plains';
    tiles[27].terrain = 'mountain';
    return tiles;
  },

  getNeighbors(index) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    const isOdd = (row % 2) === 1;
    const deltas = isOdd
      ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]]
      : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    const res = [];
    deltas.forEach(([dr, dc]) => {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < 5 && nc >= 0 && nc < 8) {
        res.push(nr * 8 + nc);
      }
    });
    return res;
  },

  isExplorable(index) {
    const tile = state.tiles[index];
    if (!tile || tile.revealed) return false;
    return this.getNeighbors(index).some(n => state.tiles[n].revealed);
  },

  getExploreCost() {
    return state.techs.includes('astrolabe') ? 7 : 10;
  },

  scaleCost(cost) {
    if (!cost) return null;
    const mult = this.getDifficultyConfig(state && state.difficulty).costMult;
    const scaled = {};
    Object.entries(cost).forEach(([k, v]) => {
      scaled[k] = Math.max(4, Math.round(v * mult));
    });
    return scaled;
  },

  startNewGame(civId) {
    const civ = CIVILIZATIONS[civId];
    const diff = this.getDifficultyConfig(selectedDifficulty);
    const m = diff.startMult;
    const isCrusade = selectedMode === 'crusade15';
    Sound.play('era');

    const diplomacy = {};
    Object.keys(CIVILIZATIONS).forEach((id) => {
      if (id !== civId) {
        diplomacy[id] = {
          relation: selectedDifficulty === 'explorer' ? 50 : (selectedDifficulty === 'grandmaster' ? 35 : 40),
          allied: false
        };
      }
    });

    state = {
      civId,
      mode: isCrusade ? 'crusade15' : 'classic',
      difficulty: diff.id,
      year: isCrusade ? 1095 : 780,
      turn: 1,
      era: isCrusade ? 2 : 1,
      selectedTile: 19,
      resources: isCrusade
        ? {
            food: Math.round(38 * m),
            wood: Math.round(34 * m),
            stone: Math.round(26 * m),
            gold: Math.round(36 * m),
            knowledge: Math.round(14 * m)
          }
        : {
            food: Math.round(24 * m),
            wood: Math.round(20 * m),
            stone: Math.round(12 * m),
            gold: Math.round(18 * m),
            knowledge: Math.round(8 * m)
          },
      bonusDefense: (civId === 'franks' ? 8 : 4) + (isCrusade ? 4 : 0),
      activeDecree: null,
      decreeCooldown: 0,
      supplyCrisis: false,
      techs: [],
      usedEvents: [],
      turnsSinceEvent: isCrusade ? 1 : 0,
      turnsSinceOffer: isCrusade ? 1 : 0,
      nextOfferInterval: isCrusade ? 3 : 4,
      exploredCount: 0,
      caravansSent: 0,
      caravansCompleted: 0,
      offersAccepted: 0,
      completedMissions: [],
      diplomacy,
      caravans: [],
      won: false,
      challengeEnded: false,
      tutorial: isCrusade
        ? { dismissed: true, explored: true, built: true, turnOrCaravan: true }
        : { dismissed: false, explored: false, built: false, turnOrCaravan: false },
      tiles: this.generateMap(isCrusade ? 2 : 0),
      journal: [
        isCrusade
          ? {
              year: 1095,
              type: 'milestone',
              title: `Desafio 15t: ${civ.name} nas Cruzadas`,
              text: `Em 1095 d.C., ${civ.capital} entra em alerta! Em até 15 turnos, alcance Defesa 18, Relação 60 com um vizinho e 3 invenções (ou 35 Conhecimento).`
            }
          : {
              year: 780,
              type: 'milestone',
              title: `Fundação em ${civ.capital} (${diff.name})`,
              text: `Iniciamos nossa jornada com o ${civ.name} na ${ERAS[1].name} (${ERAS[1].century}). ${ERAS[1].desc}`
            }
      ]
    };
    this.save();
    this.enterGameScreen();
  },

  getCrusadePillars() {
    if (!state) return null;
    const def = this.getTotalDefense();
    const relValues = Object.values(state.diplomacy || {}).map(d => d.relation);
    const maxRel = relValues.length ? Math.max(...relValues) : 0;
    const techs = state.techs ? state.techs.length : 0;
    const knowledge = state.resources ? (state.resources.knowledge || 0) : 0;
    const defenseOk = def >= 18;
    const relationOk = maxRel >= 60;
    const saberOk = techs >= 3 || knowledge >= 35;
    return {
      allMet: defenseOk && relationOk && saberOk,
      defenseOk,
      relationOk,
      saberOk,
      def,
      maxRel,
      techs,
      knowledge
    };
  },

  checkCrusadeStatus(justAdvancedTurn = false) {
    if (!this.isCrusadeMode() || !state || state.won || state.challengeEnded) return false;
    const pillars = this.getCrusadePillars();
    if (!pillars) return false;

    if (pillars.allMet && state.turn <= CRUSADE_MAX_TURNS) {
      state.won = true;
      state.challengeEnded = true;
      const civ = CIVILIZATIONS[state.civId];
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: `Desafio das Cruzadas concluído!`,
        text: `${civ.name} superou a crise de 1095 d.C. em ${state.turn}/15 turnos cumprindo os 3 pilares (Defesa ${pillars.def}, Relação ${pillars.maxRel}, ${pillars.techs} invenções / ${pillars.knowledge} 📜)!`
      });
      Sound.play('victory');
      Medals.checkAll();
      this.save();
      UI.renderAll();
      UI.showVictoryModal();
      return true;
    }

    if (justAdvancedTurn && state.turn > CRUSADE_MAX_TURNS) {
      state.turn = CRUSADE_MAX_TURNS;
      state.challengeEnded = true;
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: 'Fim dos 15 turnos do Desafio',
        text: `Os 15 turnos terminaram com Defesa ${pillars.def}/18, Relação ${pillars.maxRel}/60 e ${pillars.techs}/3 invenções (${pillars.knowledge}/35 📜).`
      });
      this.save();
      UI.renderAll();
      UI.showChallengeEndModal(pillars);
      return true;
    }
    return false;
  },

  retryChallenge() {
    if (!state) return;
    const civId = state.civId;
    selectedMode = 'crusade15';
    selectedDifficulty = state.difficulty || 'explorer';
    this.setMode('crusade15');
    this.setDifficulty(selectedDifficulty);
    UI.closeModal('challenge-end-modal');
    this.startNewGame(civId);
  },

  enterGameScreen() {
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    UI.renderAll();
  },

  confirmNewGame() {
    Sound.play('click');
    UI.openModal('newgame-modal');
  },

  returnToMenu() {
    Sound.play('click');
    UI.closeModal('newgame-modal');
    UI.closeModal('victory-modal');
    UI.closeModal('challenge-end-modal');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('start-screen').classList.remove('hidden');
    this.checkSavedGame();
  },

  canAfford(cost) {
    if (!cost) return false;
    return Object.entries(cost).every(([k, v]) => (state.resources[k] || 0) >= v);
  },

  spend(cost) {
    Object.entries(cost).forEach(([k, v]) => {
      state.resources[k] = Math.max(0, (state.resources[k] || 0) - v);
    });
  },

  getTotalDefense() {
    this.ensureStateDefaults();
    let def = state.bonusDefense || 0;
    const wallTechBonus = state.techs.includes('wall_eng') ? 4 : 0;
    state.tiles.forEach((t) => {
      if (t.revealed && t.building === 'defense') {
        const adj = this.getAdjacencyBonus(t.index, 'defense');
        def += (8 * (t.level >= 2 ? 2 : 1)) + (t.terrain === 'mountain' ? 2 : 0) + wallTechBonus + (adj.defense || 0);
      }
    });
    Object.values(state.diplomacy || {}).forEach((d) => {
      if (d.allied) def += 5;
    });
    if (state.civId === 'byzantines') {
      def = Math.round(def * 1.2);
    }
    if (state.activeDecree === 'free_fair') def -= 2;
    if (state.activeDecree === 'border_guard') def += 6;
    return Math.max(0, def);
  },

  setDecree(decreeId) {
    this.ensureStateDefaults();
    if (decreeId && !ROYAL_DECREES[decreeId]) return;
    if ((state.decreeCooldown || 0) > 0) {
      UI.toast(`⏳ Aguarde ${state.decreeCooldown} turno(s) para alterar o Decreto Real.`);
      return;
    }
    if (state.activeDecree === decreeId) {
      const old = ROYAL_DECREES[decreeId];
      state.activeDecree = null;
      state.decreeCooldown = 3;
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: `Decreto Revogado: ${old.name}`,
        text: `O Decreto Real "${old.name}" foi encerrado. Novo decreto disponível em 3 turnos.`
      });
      Sound.play('click');
      UI.toast(`📜 Decreto "${old.name}" revogado (recarga de 3 turnos).`);
    } else {
      const dec = ROYAL_DECREES[decreeId];
      state.activeDecree = decreeId;
      state.decreeCooldown = 3;
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: `Decreto Real: ${dec.name}`,
        text: `Promulgado o decreto "${dec.name}" (${dec.short}). Próxima troca liberada em 3 turnos.`
      });
      Sound.play('pact');
      UI.toast(`👑 Decreto ativo: ${dec.name} (${dec.short})!`);
    }
    this.checkEraMissions();
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
  },

  hasAnyAlliance() {
    return Object.values(state.diplomacy).some(d => d.allied);
  },

  changeRelation(targetId, delta) {
    if (!state.diplomacy[targetId]) return;
    const cur = state.diplomacy[targetId].relation;
    state.diplomacy[targetId].relation = Math.max(0, Math.min(100, cur + delta));
  },

  changeAllRelations(delta) {
    Object.keys(state.diplomacy).forEach(id => this.changeRelation(id, delta));
  },

  getRelationLabel(val, allied) {
    if (allied || val >= 80) return { text: 'Aliado', cls: 'text-emerald-300' };
    if (val >= 60) return { text: 'Amigável', cls: 'text-sky-300' };
    if (val >= 30) return { text: 'Neutro', cls: 'text-[#ecc470]' };
    return { text: 'Hostil', cls: 'text-rose-300' };
  },

  // ---------- AÇÕES DE DIPLOMACIA & ROTAS ----------
  sendCaravan(targetId) {
    const cost = { food: 20, gold: 15 };
    if (!this.canAfford(cost)) {
      UI.toast('Precisa de 20 Comida (🌾) e 15 Ouro (🪙) para enviar uma caravana.');
      return;
    }
    this.spend(cost);

    const dip = state.diplomacy[targetId];
    let mult = 1.0;
    if (dip.allied || state.techs.includes('astrolabe')) mult += 0.30;
    if (state.civId === 'byzantines') mult += 0.25;

    const goldReward = Math.round(30 * mult);
    const knowledgeReward = Math.round(10 * mult);

    state.caravans.push({
      targetId,
      turnsLeft: 2,
      goldReward,
      knowledgeReward
    });
    state.caravansSent = (state.caravansSent || 0) + 1;
    state.tutorial.turnOrCaravan = true;

    Sound.play('caravan');
    UI.toast(`🐪 Caravana enviada para ${CIVILIZATIONS[targetId].capital}! Retorna em 2 turnos.`);
    this.checkEraMissions();
    this.save();
    UI.renderAll();
    UI.openDiplomacyModal();
  },

  exchangeScholars(targetId) {
    const cost = { gold: 25 };
    if (!this.canAfford(cost)) {
      UI.toast('Precisa de 25 Ouro (🪙) para o Intercâmbio de Sábios.');
      return;
    }
    this.spend(cost);
    state.resources.knowledge += 18;
    this.changeRelation(targetId, 12);

    const targetName = CIVILIZATIONS[targetId].name;
    state.journal.unshift({
      year: state.year,
      type: 'milestone',
      title: `Intercâmbio com ${targetName}`,
      text: `Sábios trocaram manuscritos com ${targetName} (+18 📜 Conhecimento e +12 Relação).`
    });

    Sound.play('era');
    UI.toast(`📜 Intercâmbio concluído com ${targetName}: +18 📜 e +12 Relação!`);
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
    UI.openDiplomacyModal();
  },

  signPact(targetId) {
    const dip = state.diplomacy[targetId];
    if (!dip || dip.allied) return;
    if (dip.relation < 65) {
      UI.toast('A Relação precisa ser de pelo menos 65 para firmar um Pacto de Paz.');
      return;
    }
    const cost = { gold: 30 };
    if (!this.canAfford(cost)) {
      UI.toast('Precisa de 30 Ouro (🪙) para firmar o Pacto de Paz.');
      return;
    }
    this.spend(cost);
    dip.allied = true;
    this.changeRelation(targetId, 15);

    const targetName = CIVILIZATIONS[targetId].name;
    state.journal.unshift({
      year: state.year,
      type: 'milestone',
      title: `Pacto de Paz com ${targetName}`,
      text: `Firmamos aliança com o ${targetName}! Caravanas agora rendem +30% e nossa Defesa aumentou (+5 🛡️).`
    });

    Sound.play('pact');
    UI.toast(`🤝 Pacto de Paz firmado com o ${targetName}!`);
    this.checkEraMissions();
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
    UI.openDiplomacyModal();
  },

  // ---------- MISSÕES DE ERA & PERFIL DO GOVERNANTE ----------
  getEraMissionProgress(eraNum) {
    const mission = ERA_MISSIONS[eraNum];
    if (!mission || !state) return null;
    const completed = Array.isArray(state.completedMissions) ? state.completedMissions : [];
    const alreadyDone = completed.includes(mission.id);

    if (eraNum === 1) {
      const foodInc = this.getTotalTurnIncome().food;
      const builtCount = state.tiles.filter(t => t.building).length;
      const pct = alreadyDone ? 100 : Math.min(100, Math.round(Math.max((foodInc / 12) * 100, (builtCount / 3) * 100)));
      const met = foodInc >= 12 || builtCount >= 3;
      return {
        mission,
        done: alreadyDone,
        met,
        pct,
        progressText: `Comida +${foodInc}/12 • Obras ${builtCount}/3`
      };
    }

    if (eraNum === 2) {
      const caravansCount = (state.caravansSent || 0) + (state.caravansCompleted || 0) + (state.caravans ? state.caravans.length : 0);
      const offersCount = state.offersAccepted || 0;
      const met = caravansCount >= 1 || offersCount >= 1;
      const pct = (alreadyDone || met) ? 100 : 0;
      return {
        mission,
        done: alreadyDone,
        met,
        pct,
        progressText: `Caravanas ${Math.min(1, caravansCount)}/1 • Propostas ${Math.min(1, offersCount)}/1`
      };
    }

    const def = this.getTotalDefense();
    const techCount = state.techs ? state.techs.length : 0;
    const pct = alreadyDone ? 100 : Math.min(100, Math.round(Math.max((def / 15) * 100, (techCount / 4) * 100)));
    const met = def >= 15 || techCount >= 4;
    return {
      mission,
      done: alreadyDone,
      met,
      pct,
      progressText: `Defesa ${def}/15 • Invenções ${techCount}/4`
    };
  },

  checkEraMissions() {
    if (!state) return;
    if (!Array.isArray(state.completedMissions)) {
      state.completedMissions = [];
    }
    for (let eNum = 1; eNum <= state.era; eNum++) {
      const info = this.getEraMissionProgress(eNum);
      if (info && !info.done && info.met) {
        const m = info.mission;
        state.completedMissions.push(m.id);
        Object.entries(m.reward).forEach(([k, v]) => {
          state.resources[k] = (state.resources[k] || 0) + v;
        });
        state.journal.unshift({
          year: state.year,
          type: 'milestone',
          title: `Missão de Era: ${m.title}`,
          text: `Cumprimos a missão da Era ${m.era} e recebemos ${m.rewardText}!`
        });
        Sound.play('mission');
        UI.toast(`🎯 Missão concluída: ${m.title} (${m.rewardText})!`);
      }
    }
  },

  computeRulerProfile() {
    if (!state) {
      return {
        icon: '👑',
        title: 'Construtor de Impérios',
        desc: 'Equilibrou crescimento urbano, exploração territorial e gestão dos recursos do reino.'
      };
    }
    const scholars = state.tiles.filter(t => t.building === 'scholar').length;
    const markets = state.tiles.filter(t => t.building === 'market').length;
    const defenses = state.tiles.filter(t => t.building === 'defense').length;
    const lv2Count = state.tiles.filter(t => t.building && t.level >= 2).length;
    const revealed = state.tiles.filter(t => t.revealed).length;
    const inc = this.getTotalTurnIncome();
    const totalDef = this.getTotalDefense();
    const caravansTotal = (state.caravansSent || 0) + (state.caravansCompleted || 0);
    const offersTotal = state.offersAccepted || 0;
    const dipValues = Object.values(state.diplomacy || {});
    const pacts = dipValues.filter(d => d.allied).length;
    const avgRel = dipValues.length ? dipValues.reduce((sum, d) => sum + d.relation, 0) / dipValues.length : 50;

    const scores = [
      {
        id: 'sage',
        score: (state.techs.length * 4) + (scholars * 5) + Math.floor(inc.knowledge / 3),
        icon: '📚',
        title: 'Sábio das Bibliotecas',
        desc: 'Priorizou invenções históricas, bibliotecas e o avanço do conhecimento ao longo das três Eras.'
      },
      {
        id: 'routes',
        score: (caravansTotal * 5) + (offersTotal * 4) + (markets * 4) + (pacts * 6) + Math.floor((avgRel - 50) / 8),
        icon: '🐪',
        title: 'Mestre das Rotas',
        desc: 'Destacou-se no comércio de caravanas, mercados ativos e alianças diplomáticas com os reinos vizinhos.'
      },
      {
        id: 'walls',
        score: Math.floor(totalDef * 0.9) + (defenses * 5) + (avgRel >= 65 ? 4 : 0),
        icon: '🛡️',
        title: 'Guardião das Muralhas',
        desc: 'Protegeu o povo com muralhas sólidas e manteve a estabilidade do reino mesmo durante as tensões das Cruzadas.'
      },
      {
        id: 'empire',
        score: (lv2Count * 5) + Math.floor(revealed * 0.9) + 4,
        icon: '🏛️',
        title: 'Construtor de Impérios',
        desc: 'Conduziu uma expansão equilibrada, combinando exploração do mapa e estruturas evoluídas ao Nível 2.'
      }
    ];
    scores.sort((a, b) => b.score - a.score);
    return scores[0];
  },

  // ---------- PRODUÇÃO, SINERGIAS HEXAGONAIS E MANUTENÇÃO ----------
  getAdjacencyBonus(tileIndex, buildingId) {
    const bonus = { food: 0, wood: 0, stone: 0, gold: 0, knowledge: 0, defense: 0, reasons: [] };
    if (!state || !Array.isArray(state.tiles) || !buildingId) return bonus;
    const neighborIds = this.getNeighbors(tileIndex);
    const neighbors = neighborIds
      .map(idx => state.tiles[idx])
      .filter(n => n && n.revealed);

    if (buildingId === 'farm') {
      if (neighbors.some(n => n.terrain === 'river')) {
        bonus.food += 1;
        bonus.reasons.push('+1 🌾 (vizinha de Rio)');
      }
      if (neighbors.some(n => n.building === 'farm')) {
        bonus.food += 1;
        bonus.reasons.push('+1 🌾 (vizinha de Fazenda)');
      }
    } else if (buildingId === 'lumber') {
      if (neighbors.some(n => n.terrain === 'forest')) {
        bonus.wood += 1;
        bonus.reasons.push('+1 🪵 (vizinha de Floresta)');
      }
      if (neighbors.some(n => n.building === 'farm' || n.building === 'quarry')) {
        bonus.wood += 1;
        bonus.reasons.push('+1 🪵 (vizinha de Fazenda/Pedreira)');
      }
    } else if (buildingId === 'quarry') {
      if (neighbors.some(n => n.terrain === 'mountain')) {
        bonus.stone += 1;
        bonus.reasons.push('+1 🪨 (vizinha de Montanha)');
      }
      if (neighbors.some(n => n.building === 'defense')) {
        bonus.stone += 1;
        bonus.reasons.push('+1 🪨 (vizinha de Muralha)');
      }
    } else if (buildingId === 'market') {
      let goldGain = 0;
      if (neighbors.some(n => n.isCityCenter)) {
        goldGain += 2;
        bonus.reasons.push('+2 🪙 (vizinho da Capital)');
      }
      const tradeNeighbors = neighbors.filter(
        n => n.building === 'market' || n.building === 'farm' || n.building === 'lumber'
      ).length;
      if (tradeNeighbors > 0) {
        goldGain += tradeNeighbors;
        bonus.reasons.push(`+${tradeNeighbors} 🪙 (${tradeNeighbors} obra${tradeNeighbors > 1 ? 's' : ''} comercial/rural)`);
      }
      if (goldGain > 4) {
        goldGain = 4;
        bonus.reasons = ['+4 🪙 (teto de sinergia comercial)'];
      }
      bonus.gold = goldGain;
    } else if (buildingId === 'scholar') {
      if (neighbors.some(n => n.isCityCenter || n.building === 'market')) {
        bonus.knowledge += 2;
        bonus.reasons.push('+2 📜 (vizinha de Capital/Mercado)');
      }
      if (neighbors.some(n => n.building === 'scholar')) {
        bonus.knowledge += 1;
        bonus.reasons.push('+1 📜 (vizinha de Biblioteca)');
      }
    } else if (buildingId === 'defense') {
      const defNeighbors = neighbors.filter(n => n.isCityCenter || n.building === 'defense').length;
      if (defNeighbors > 0) {
        bonus.defense = defNeighbors * 2;
        bonus.reasons.push(`+${bonus.defense} 🛡️ (linha defensiva: ${defNeighbors} vizinho${defNeighbors > 1 ? 's' : ''})`);
      }
    }

    return bonus;
  },

  getTileMaintenanceRaw(tile) {
    const m = { food: 0, gold: 0 };
    if (!tile || !tile.revealed || !tile.building) return m;
    if (tile.level >= 2) m.food += 1;
    if (tile.building === 'scholar') m.gold += 1;
    if (tile.building === 'defense') m.food += 1;
    return m;
  },

  getTotalMaintenance() {
    this.ensureStateDefaults();
    const raw = { food: 0, gold: 0 };
    state.tiles.forEach((t) => {
      const m = this.getTileMaintenanceRaw(t);
      raw.food += m.food;
      raw.gold += m.gold;
    });
    const mult = this.getDifficultyConfig(state.difficulty).maintenanceMult || 1.0;
    const scaleUpkeep = (val) => {
      if (val <= 0) return 0;
      if (mult < 1) return Math.floor(val * mult);
      if (mult > 1) return Math.ceil(val * mult);
      return val;
    };
    return {
      food: scaleUpkeep(raw.food),
      gold: scaleUpkeep(raw.gold),
      rawFood: raw.food,
      rawGold: raw.gold
    };
  },

  getTileYieldBreakdown(tile) {
    const empty = () => ({ food: 0, wood: 0, stone: 0, gold: 0, knowledge: 0 });
    const base = empty();
    const terrain = empty();
    const tech = empty();
    const adjacency = empty();
    const total = empty();
    if (!tile || !tile.revealed) return { base, terrain, tech, adjacency, total };

    if (tile.isCityCenter) {
      base.food = 4;
      base.wood = 3;
      base.gold = 3 + state.era;
      base.knowledge = 2;
      Object.assign(total, base);
      return { base, terrain, tech, adjacency, total };
    }
    if (!tile.building || tile.building === 'defense') {
      return { base, terrain, tech, adjacency, total };
    }

    const b = BUILDINGS[tile.building];
    const mult = tile.level >= 2 ? 2 : 1;
    Object.entries(b.baseYield).forEach(([k, v]) => {
      if (k !== 'defense') base[k] = (base[k] || 0) + v * mult;
    });

    if (tile.building === 'farm' && tile.terrain === 'plains') terrain.food += 2;
    if (tile.building === 'farm' && tile.terrain === 'river') terrain.food += 3;
    if (tile.building === 'lumber' && tile.terrain === 'forest') terrain.wood += 2;
    if (tile.building === 'quarry' && tile.terrain === 'mountain') terrain.stone += 2;
    if (tile.building === 'market' && tile.terrain === 'river') terrain.gold += 2;

    if (state.techs.includes('heavy_plow') && tile.building === 'farm') tech.food += 2;
    if (state.techs.includes('watermill') && tile.building === 'farm' && tile.terrain === 'river') tech.food += 2;
    if (state.techs.includes('watermill') && tile.building === 'lumber') tech.wood += 2;
    if (state.techs.includes('paper') && tile.building === 'scholar') tech.knowledge += 2;

    const adj = this.getAdjacencyBonus(tile.index, tile.building);
    adjacency.food = adj.food;
    adjacency.wood = adj.wood;
    adjacency.stone = adj.stone;
    adjacency.gold = adj.gold;
    adjacency.knowledge = adj.knowledge;

    ['food', 'wood', 'stone', 'gold', 'knowledge'].forEach((k) => {
      total[k] = base[k] + terrain[k] + tech[k] + adjacency[k];
    });

    // Bônus das civilizações
    if (state.civId === 'franks' && tile.building === 'farm') total.food = Math.round(total.food * 1.2);
    if (state.civId === 'abbasids' && tile.building === 'scholar') total.knowledge = Math.round(total.knowledge * 1.25);
    if (state.civId === 'byzantines' && tile.building === 'market') total.gold = Math.round(total.gold * 1.25);

    return { base, terrain, tech, adjacency, adjReasons: adj.reasons, total };
  },

  getTileYield(tile) {
    return this.getTileYieldBreakdown(tile).total;
  },

  getTechCost(tech) {
    return state.civId === 'abbasids' ? Math.max(8, Math.round(tech.cost * 0.85)) : tech.cost;
  },

  getUpgradeCost(buildingId) {
    const base = this.scaleCost(BUILDINGS[buildingId].upgradeCost);
    if (!base) return null;
    if (state.techs.includes('guilds')) {
      const discounted = {};
      Object.entries(base).forEach(([k, v]) => {
        discounted[k] = Math.max(4, Math.round(v * 0.85));
      });
      return discounted;
    }
    return base;
  },

  getTotalTurnIncomeBreakdown() {
    this.ensureStateDefaults();
    const gross = { food: 0, wood: 0, stone: 0, gold: 0, knowledge: 0 };
    state.tiles.forEach((t) => {
      const y = this.getTileYield(t);
      Object.keys(gross).forEach((k) => { gross[k] += y[k]; });
    });

    // Efeitos percentuais do Decreto Real ativo
    const decreeMod = { food: 0, wood: 0, stone: 0, gold: 0, knowledge: 0 };
    if (state.activeDecree === 'agrarian') {
      decreeMod.food += Math.round(gross.food * 0.2);
      decreeMod.gold -= Math.round(gross.gold * 0.1);
    } else if (state.activeDecree === 'free_fair') {
      decreeMod.gold += Math.round(gross.gold * 0.25);
    } else if (state.activeDecree === 'patronage') {
      decreeMod.knowledge += Math.round(gross.knowledge * 0.25);
    }

    // Penalidade de Crise de Abastecimento (-25% Ouro e Saber)
    const crisisMod = { food: 0, wood: 0, stone: 0, gold: 0, knowledge: 0 };
    if (state.supplyCrisis) {
      crisisMod.gold = -Math.round(Math.max(0, gross.gold + decreeMod.gold) * 0.25);
      crisisMod.knowledge = -Math.round(Math.max(0, gross.knowledge + decreeMod.knowledge) * 0.25);
    }

    // Manutenção de estruturas + custo fixo do Decreto Real
    const maintenance = this.getTotalMaintenance();
    const decreeUpkeep = { food: 0, gold: 0 };
    if (state.activeDecree === 'patronage') decreeUpkeep.gold = 2;
    if (state.activeDecree === 'border_guard') decreeUpkeep.food = 2;

    const net = {
      food: gross.food + decreeMod.food - maintenance.food - decreeUpkeep.food,
      wood: gross.wood + decreeMod.wood,
      stone: gross.stone + decreeMod.stone,
      gold: gross.gold + decreeMod.gold + crisisMod.gold - maintenance.gold - decreeUpkeep.gold,
      knowledge: gross.knowledge + decreeMod.knowledge + crisisMod.knowledge
    };

    return { gross, decreeMod, crisisMod, maintenance, decreeUpkeep, net };
  },

  getTotalTurnIncome() {
    return this.getTotalTurnIncomeBreakdown().net;
  },

  selectTile(index, openMobileSheet = false) {
    const tile = state.tiles[index];
    if (!tile.revealed && !this.isExplorable(index)) {
      UI.toast('Explore primeiro uma terra vizinha para alcançar esta região.');
      return;
    }
    state.selectedTile = index;
    panelTab = 'tile';
    Sound.play('click');
    UI.renderMap();
    UI.renderSidePanel();
    if (openMobileSheet && window.innerWidth < 768) {
      UI.openMobileTileSheet();
    } else if (openMobileSheet && window.innerWidth >= 768) {
      UI.setCounselorCollapsed(false);
    }
  },

  exploreSelected() {
    const tile = state.tiles[state.selectedTile];
    if (!tile || tile.revealed || !this.isExplorable(tile.index)) return;

    const cost = this.getExploreCost();
    if (state.resources.food < cost) {
      UI.toast(`Precisa de ${cost} Comida (🌾) para explorar.`);
      return;
    }

    state.resources.food -= cost;
    tile.revealed = true;
    state.exploredCount += 1;
    state.tutorial.explored = true;
    _anim.revealedTile = tile.index;
    Sound.play('explore');

    let floatingReward = null;
    if (Math.random() < 0.45) {
      const found = DISCOVERIES[Math.floor(Math.random() * DISCOVERIES.length)];
      state.resources[found.res] += found.amount;
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: `Achado: ${found.title}`,
        text: `${found.text} (+${found.amount} ${found.icon})`
      });
      UI.toast(`🧭 ${found.title}: +${found.amount} ${found.icon}!`);
      floatingReward = `+${found.amount}${found.icon}`;
    } else {
      UI.toast(`🧭 Nova terra descoberta: ${TERRAINS[tile.terrain].name}!`);
    }

    Medals.checkAll();
    this.save();
    UI.renderAll();
    if (floatingReward) {
      UI.spawnFloatingText(tile.index, floatingReward);
    }
  },

  buildOnSelected(buildingId) {
    const tile = state.tiles[state.selectedTile];
    if (!tile || !tile.revealed || tile.isCityCenter || tile.building) return;

    const b = BUILDINGS[buildingId];
    if (state.era < b.eraRequired) {
      UI.toast(`Disponível na Era ${b.eraRequired}!`);
      return;
    }
    const cost = this.scaleCost(b.cost);
    if (!this.canAfford(cost)) {
      UI.toast('Recursos insuficientes para construir.');
      return;
    }

    this.spend(cost);
    tile.building = buildingId;
    tile.level = 1;
    state.tutorial.built = true;
    _anim.builtTile = tile.index;

    Sound.play(buildingId === 'wonder' ? 'victory' : 'build');
    UI.closeModal('mobile-tile-modal');

    if (buildingId === 'wonder') {
      state.won = true;
      const civ = CIVILIZATIONS[state.civId];
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: `Maravilha: ${civ.wonderName}`,
        text: `Concluímos a ${civ.wonderName} em ${civ.capital}, eternizando o legado do ${civ.name}!`
      });
      Codex.unlock(`wonder_${state.civId}`, true);
      Medals.checkAll();
      this.save();
      UI.renderAll();
      UI.showVictoryModal();
      return;
    }

    this.checkEraMissions();
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
  },

  upgradeSelected() {
    const tile = state.tiles[state.selectedTile];
    if (!tile || !tile.building || tile.level >= 2) return;

    const b = BUILDINGS[tile.building];
    if (state.era < b.upgradeEra) {
      UI.toast(`Evolução para Nível 2 liberada na Era ${b.upgradeEra}!`);
      return;
    }
    const cost = this.getUpgradeCost(tile.building);
    if (!cost || !this.canAfford(cost)) {
      UI.toast('Recursos insuficientes para evoluir ao Nível 2.');
      return;
    }

    this.spend(cost);
    tile.level = 2;
    _anim.upgradedTile = tile.index;
    Sound.play('build');
    UI.closeModal('mobile-tile-modal');
    UI.toast(`✨ ${CIVILIZATIONS[state.civId].names[tile.building]} evoluiu para Nível 2!`);
    this.checkEraMissions();
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
  },

  canAdvanceEra() {
    if (state.era >= 3) return { ok: false, reason: 'Era máxima atingida.' };
    const eraObj = ERAS[state.era];
    if (state.techs.length < eraObj.requiredTechs) {
      return { ok: false, reason: `Pesquise pelo menos ${eraObj.requiredTechs} invenções.` };
    }
    const cost = this.scaleCost(eraObj.nextCost);
    if (!this.canAfford(cost)) {
      return { ok: false, reason: 'Junte os recursos necessários.' };
    }
    return { ok: true, reason: '' };
  },

  advanceEra() {
    const check = this.canAdvanceEra();
    if (!check.ok) {
      UI.toast(check.reason);
      return;
    }
    this.spend(this.scaleCost(ERAS[state.era].nextCost));
    state.era += 1;
    Sound.play('era');

    const nextEra = ERAS[state.era];
    state.journal.unshift({
      year: state.year,
      type: 'milestone',
      title: `Era ${state.era}: ${nextEra.name} (${nextEra.century})`,
      text: nextEra.desc
    });

    UI.toast(`🎉 Bem-vindo à Era ${state.era}: ${nextEra.name}!`);
    this.checkEraMissions();
    this.save();
    UI.renderAll();
    UI.flashEraHeader();
  },

  researchTech(techId) {
    if (state.techs.includes(techId)) return;
    const tech = TECHS.find(t => t.id === techId);
    if (!tech) return;
    const cost = this.getTechCost(tech);
    if (state.resources.knowledge < cost) {
      UI.toast('Conhecimento (📜) insuficiente para esta invenção.');
      return;
    }

    state.resources.knowledge -= cost;
    state.techs.push(techId);
    state.journal.unshift({
      year: state.year,
      type: 'milestone',
      title: `Invenção: ${tech.name}`,
      text: tech.fact
    });

    Sound.play('era');
    Codex.unlock(techId);
    this.checkEraMissions();
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
    UI.openTechModal();
  },

  createNeighborOffer() {
    const neighborIds = Object.keys(state.diplomacy || {});
    if (neighborIds.length === 0) return null;
    const neighborId = neighborIds[Math.floor(Math.random() * neighborIds.length)];
    const civ = CIVILIZATIONS[neighborId];
    if (!civ) return null;

    const mult = this.getDifficultyConfig(state.difficulty).costMult;
    const scaleAmt = (n) => Math.max(4, Math.round(n * mult));
    const templates = [
      () => {
        const giveAmt = scaleAmt(12);
        return {
          neighborId,
          title: 'Troca Justa de Recursos',
          desc: `Mercadores de ${civ.capital} oferecem uma troca direta para equilibrar os estoques dos dois reinos.`,
          cost: { wood: giveAmt },
          reward: { gold: 18, food: 8 },
          relationAccept: 6,
          relationDecline: -3,
          summaryHtml: `<div><strong>Você envia:</strong> ${giveAmt} 🪵 Madeira</div><div class="text-emerald-300"><strong>Você recebe:</strong> +18 🪙 Ouro, +8 🌾 Comida e +6 Relação</div><div class="text-[11px] text-[#9eb1c2]">Recusar educadamente: -3 Relação</div>`
        };
      },
      () => {
        const giveAmt = scaleAmt(14);
        return {
          neighborId,
          title: 'Pedido de Auxílio nas Fronteiras',
          desc: `${civ.name} pede apoio de mantimentos para abastecer viajantes e promete retribuir em moedas e amizade.`,
          cost: { food: giveAmt },
          reward: { gold: 22 },
          relationAccept: 12,
          relationDecline: -3,
          summaryHtml: `<div><strong>Você envia:</strong> ${giveAmt} 🌾 Comida</div><div class="text-emerald-300"><strong>Você recebe:</strong> +22 🪙 Ouro e +12 Relação</div><div class="text-[11px] text-[#9eb1c2]">Recusar educadamente: -3 Relação</div>`
        };
      },
      () => {
        const giveAmt = scaleAmt(12);
        return {
          neighborId,
          title: 'Parceria Temporária de Sábios',
          desc: `Estudiosos de ${civ.capital} desejam visitar suas bibliotecas e compartilhar manuscritos e técnicas de cálculo.`,
          cost: { gold: giveAmt },
          reward: { knowledge: 18 },
          relationAccept: 10,
          relationDecline: -3,
          summaryHtml: `<div><strong>Você envia:</strong> ${giveAmt} 🪙 Ouro</div><div class="text-sky-300"><strong>Você recebe:</strong> +18 📜 Conhecimento e +10 Relação</div><div class="text-[11px] text-[#9eb1c2]">Recusar educadamente: -3 Relação</div>`
        };
      }
    ];
    return templates[Math.floor(Math.random() * templates.length)]();
  },

  respondNeighborOffer(accepted) {
    const offer = activeNeighborOffer;
    if (!offer || !state) {
      UI.closeModal('neighbor-offer-modal');
      return;
    }
    const civ = CIVILIZATIONS[offer.neighborId];
    if (accepted) {
      if (!this.canAfford(offer.cost)) {
        UI.toast('Recursos insuficientes para aceitar esta proposta.');
        return;
      }
      this.spend(offer.cost);
      const rewardParts = [];
      const icons = { food: '🌾', wood: '🪵', stone: '🪨', gold: '🪙', knowledge: '📜' };
      Object.entries(offer.reward).forEach(([k, v]) => {
        state.resources[k] = (state.resources[k] || 0) + v;
        rewardParts.push(`+${v}${icons[k] || ''}`);
      });
      this.changeRelation(offer.neighborId, offer.relationAccept);
      state.offersAccepted = (state.offersAccepted || 0) + 1;
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: `Acordo com ${civ.name}`,
        text: `Aceitamos "${offer.title}" (${rewardParts.join(' ')}, +${offer.relationAccept} Relação).`
      });
      Sound.play('pact');
      UI.toast(`🤝 Proposta de ${civ.name} aceita (${rewardParts.join(' ')})!`);
      activeNeighborOffer = null;
      UI.closeModal('neighbor-offer-modal');
      this.checkEraMissions();
      Medals.checkAll();
      if (this.checkCrusadeStatus(false)) return;
      this.save();
      UI.renderAll();
      const capitalTile = state.tiles.find(t => t.isCityCenter);
      if (capitalTile && rewardParts.length > 0) {
        UI.spawnFloatingText(capitalTile.index, rewardParts.slice(0, 2).join(' '));
      }
      return;
    }

    this.changeRelation(offer.neighborId, offer.relationDecline);
    state.journal.unshift({
      year: state.year,
      type: 'milestone',
      title: `Proposta de ${civ.name} recusada`,
      text: `Recusamos educadamente "${offer.title}" (${offer.relationDecline} Relação).`
    });
    Sound.play('click');
    UI.toast(`Proposta de ${civ.name} recusada educadamente (${offer.relationDecline} Relação).`);
    activeNeighborOffer = null;
    UI.closeModal('neighbor-offer-modal');
    this.save();
    UI.renderAll();
  },

  nextTurn() {
    this.ensureStateDefaults();
    Sound.play('turn');
    state.turn += 1;
    state.year += this.isCrusadeMode() ? 5 : 20;
    state.turnsSinceEvent += 1;
    state.turnsSinceOffer = (state.turnsSinceOffer || 0) + 1;
    state.decreeCooldown = Math.max(0, (state.decreeCooldown || 0) - 1);
    if (state.tutorial) state.tutorial.turnOrCaravan = true;

    // 1. Calcular saldo líquido (produção + sinergias + decreto - manutenção - crise)
    const breakdown = this.getTotalTurnIncomeBreakdown();
    const net = breakdown.net;
    const pendingFloats = [];
    state.tiles.forEach((tile) => {
      const y = this.getTileYield(tile);
      const parts = [];
      if (y.food) parts.push(`+${y.food}🌾`);
      if (y.wood) parts.push(`+${y.wood}🪵`);
      if (y.stone) parts.push(`+${y.stone}🪨`);
      if (y.gold) parts.push(`+${y.gold}🪙`);
      if (y.knowledge) parts.push(`+${y.knowledge}📜`);
      if (parts.length > 0) {
        pendingFloats.push({ index: tile.index, text: parts.slice(0, 2).join(' ') });
      }
    });

    const foodAfter = (state.resources.food || 0) + net.food;
    state.resources.food = Math.max(0, foodAfter);
    state.resources.wood = Math.max(0, (state.resources.wood || 0) + net.wood);
    state.resources.stone = Math.max(0, (state.resources.stone || 0) + net.stone);
    state.resources.gold = Math.max(0, (state.resources.gold || 0) + net.gold);
    state.resources.knowledge = Math.max(0, (state.resources.knowledge || 0) + net.knowledge);

    // 1.5 Verificar Crise de Abastecimento
    let turnFeedback = '';
    if (net.food < 0 && foodAfter <= 0) {
      if (!state.supplyCrisis) {
        state.journal.unshift({
          year: state.year,
          type: 'event',
          title: 'Crise de Abastecimento',
          text: 'Os celeiros zeraram com saldo negativo de Comida! No próximo turno, a produção de Ouro e Saber cai 25% até a Comida voltar a ficar positiva.'
        });
      }
      state.supplyCrisis = true;
      turnFeedback = '⚠️ Crise de abastecimento! Comida zerada (-25% Ouro e Saber no próximo turno).';
    } else if (state.supplyCrisis && state.resources.food > 0 && net.food > 0) {
      state.supplyCrisis = false;
      state.journal.unshift({
        year: state.year,
        type: 'milestone',
        title: 'Abastecimento Normalizado',
        text: 'A produção de Comida voltou a ficar positiva e os celeiros foram reabastecidos. Ouro e Saber voltaram ao normal!'
      });
      turnFeedback = '🌾 Abastecimento normalizado! Ouro e Saber restaurados.';
    } else if (state.supplyCrisis) {
      turnFeedback = '⚠️ Alerta de abastecimento (-25% Ouro e Saber): garanta saldo positivo de Comida!';
    } else if (state.activeDecree && ROYAL_DECREES[state.activeDecree]) {
      const dec = ROYAL_DECREES[state.activeDecree];
      turnFeedback = `${dec.icon} Decreto ativo: ${dec.name} (${dec.short}).`;
    }

    // 2. Processar Caravanas
    const stillTraveling = [];
    const capitalTile = state.tiles.find(t => t.isCityCenter);
    let caravanReturned = false;
    state.caravans.forEach((c) => {
      c.turnsLeft -= 1;
      if (c.turnsLeft <= 0) {
        caravanReturned = true;
        state.resources.gold += c.goldReward;
        state.resources.knowledge += c.knowledgeReward;
        state.caravansCompleted = (state.caravansCompleted || 0) + 1;
        this.changeRelation(c.targetId, 8);
        const targetName = CIVILIZATIONS[c.targetId].name;
        state.journal.unshift({
          year: state.year,
          type: 'milestone',
          title: `Caravana retornou de ${CIVILIZATIONS[c.targetId].capital}`,
          text: `Nossa caravana com o ${targetName} voltou trazendo +${c.goldReward} 🪙 Ouro, +${c.knowledgeReward} 📜 Conhecimento e +8 Relação.`
        });
        UI.toast(`🐪 Caravana voltou de ${CIVILIZATIONS[c.targetId].capital}: +${c.goldReward}🪙 +${c.knowledgeReward}📜!`);
        if (capitalTile) {
          pendingFloats.push({ index: capitalTile.index, text: `+${c.goldReward}🪙 +${c.knowledgeReward}📜` });
        }
      } else {
        stillTraveling.push(c);
      }
    });
    state.caravans = stillTraveling;
    this.checkEraMissions();
    Medals.checkAll();

    // 2.5 Verificar vitória ou encerramento do Desafio de 15 Turnos
    if (this.checkCrusadeStatus(true)) {
      pendingFloats.forEach(f => UI.spawnFloatingText(f.index, f.text));
      return;
    }

    // 3. Disparar Evento Histórico Real (incluindo eventos exclusivos da civilização)
    const isCrusade = this.isCrusadeMode();
    if (state.turnsSinceEvent >= 2) {
      const available = EVENTS.filter(
        e => e.minEra <= state.era && (!e.civId || e.civId === state.civId) && !state.usedEvents.includes(e.id)
      );
      const triggerChance = isCrusade ? 0.8 : 0.65;
      if (available.length > 0 && (state.turnsSinceEvent >= 3 || Math.random() < triggerChance)) {
        const crusadePool = isCrusade ? available.filter(e => e.minEra >= 2) : [];
        const pool = crusadePool.length > 0 ? crusadePool : available;
        const ev = pool[Math.floor(Math.random() * pool.length)];
        state.usedEvents.push(ev.id);
        state.turnsSinceEvent = 0;
        this.save();
        UI.renderAll();
        pendingFloats.forEach(f => UI.spawnFloatingText(f.index, f.text));
        UI.openEventModal(ev);
        return;
      }
    }

    // 4. Proposta diplomática de vizinho (nunca no mesmo turno de evento)
    const minOfferTurn = isCrusade ? 3 : 4;
    const offerInterval = state.nextOfferInterval || (isCrusade ? 3 : 4);
    if (state.turn >= minOfferTurn && state.turnsSinceOffer >= offerInterval) {
      const offer = this.createNeighborOffer();
      if (offer) {
        state.turnsSinceOffer = 0;
        state.nextOfferInterval = isCrusade
          ? (3 + Math.floor(Math.random() * 2))
          : (4 + Math.floor(Math.random() * 2));
        activeNeighborOffer = offer;
        this.save();
        UI.renderAll();
        pendingFloats.forEach(f => UI.spawnFloatingText(f.index, f.text));
        UI.openNeighborOfferModal(offer);
        return;
      }
    }

    this.save();
    UI.renderAll();
    pendingFloats.forEach(f => UI.spawnFloatingText(f.index, f.text));
    if (!caravanReturned && turnFeedback) {
      UI.toast(turnFeedback);
    }
  },

  chooseEventOption(ev, choiceIndex) {
    const feedback = ev.choices[choiceIndex].apply(state);
    state.journal.unshift({
      year: state.year,
      type: 'event',
      title: ev.title,
      text: `${feedback} (Fato: ${ev.fact})`
    });
    Sound.play('click');
    UI.closeModal('event-modal');
    UI.toast(feedback);
    Codex.unlockForEvent(ev);
    this.checkEraMissions();
    Medals.checkAll();
    if (this.checkCrusadeStatus(false)) return;
    this.save();
    UI.renderAll();
  }
};

// ---------- INTERFACE (UI) ----------
const UI = {
  _expandedFallback: false,

  isFullscreenActive() {
    return Boolean(document.fullscreenElement || this._expandedFallback);
  },

  updateFullscreenButton() {
    const active = this.isFullscreenActive();
    if (document.documentElement) {
      document.documentElement.classList.toggle('expanded-mode', active);
    }
    if (document.body) {
      document.body.classList.toggle('expanded-mode', active);
    }
    const btn = document.getElementById('btn-fullscreen-hud');
    if (btn) {
      const expandSvg = '<svg viewBox="0 0 20 20" class="hud-svg-icon" fill="none" stroke="#f5d588" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5V3.5H7.5M12.5 3.5H16.5V7.5M16.5 12.5V16.5H12.5M7.5 16.5H3.5V12.5"/></svg>';
      const collapseSvg = '<svg viewBox="0 0 20 20" class="hud-svg-icon" fill="none" stroke="#f5d588" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 3.5V7.5H3.5M16.5 7.5H12.5V3.5M12.5 16.5V12.5H16.5M3.5 12.5H7.5V16.5"/></svg>';
      btn.innerHTML = active ? collapseSvg : expandSvg;
      btn.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Ativar tela cheia');
      btn.setAttribute('title', active ? 'Sair da tela cheia' : 'Tela Cheia');
    }
  },

  toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {
            this._expandedFallback = false;
            this.updateFullscreenButton();
          });
        }
        return;
      }
      if (this._expandedFallback) {
        this._expandedFallback = false;
        this.updateFullscreenButton();
        return;
      }
      if (document.documentElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().then(() => {
          this.updateFullscreenButton();
        }).catch(() => {
          this._expandedFallback = true;
          this.updateFullscreenButton();
        });
      } else {
        this._expandedFallback = true;
        this.updateFullscreenButton();
      }
    } catch (e) {
      this._expandedFallback = !this._expandedFallback;
      this.updateFullscreenButton();
    }
  },

  updateMedalCount() {
    const count = Medals.getUnlocked().length;
    const el = document.getElementById('start-medals-count');
    const elMenu = document.getElementById('menu-medals-count');
    if (el) el.textContent = `${count}/${MEDALS.length}`;
    if (elMenu) elMenu.textContent = `${count}/${MEDALS.length}`;
  },

  updateCodexCount() {
    const count = Codex.getUnlocked().length;
    const el = document.getElementById('start-codex-count');
    const elMenu = document.getElementById('menu-codex-count');
    if (el) el.textContent = `${count}/${CODEX_ENTRIES.length}`;
    if (elMenu) elMenu.textContent = `${count}/${CODEX_ENTRIES.length}`;
  },

  toggleHeaderMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('header-menu-dropdown');
    if (menu) menu.classList.toggle('hidden');
  },

  closeHeaderMenu() {
    const menu = document.getElementById('header-menu-dropdown');
    if (menu) menu.classList.add('hidden');
  },

  setPanelTab(tab) {
    panelTab = tab;
    Sound.play('click');
    this.renderSidePanel();
  },

  formatCost(cost) {
    if (!cost) return '';
    const icons = { food: '🌾', wood: '🪵', stone: '🪨', gold: '🪙', knowledge: '📜' };
    return Object.entries(cost).map(([k, v]) => `${v}${icons[k]}`).join(' ');
  },

  toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  },

  openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  },

  closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  },

  renderAll() {
    this.renderHud();
    this.renderNextTurnPreview();
    this.renderMap();
    this.renderSidePanel();
  },

  formatSigned(val) {
    const n = Number(val) || 0;
    return `${n >= 0 ? '+' : ''}${n}`;
  },

  renderNextTurnPreview() {
    const bd = Game.getTotalTurnIncomeBreakdown();
    const inc = bd.net;
    const yearsStep = Game.isCrusadeMode() ? 5 : 20;
    const hasTechReady = TECHS.some(t => !state.techs.includes(t.id) && state.resources.knowledge >= Game.getTechCost(t));
    const canEra = state.era < 3 && Game.canAdvanceEra().ok;
    const showAlert = hasTechReady || canEra;

    const alertD = document.getElementById('next-turn-alert-desktop');
    const alertM = document.getElementById('next-turn-alert-mobile');
    if (alertD) alertD.classList.toggle('hidden', !showAlert);
    if (alertM) alertM.classList.toggle('hidden', !showAlert);

    const yearsD = document.getElementById('next-turn-years-desktop');
    const yearsM = document.getElementById('next-turn-years-mobile');
    if (yearsD) yearsD.textContent = `(+${yearsStep} anos)`;
    if (yearsM) yearsM.textContent = `(+${yearsStep} anos)`;

    const medSummary = document.getElementById('next-turn-medallion-summary');
    if (medSummary) {
      medSummary.textContent = `${this.formatSigned(inc.food)}🌾 ${this.formatSigned(inc.gold)}🪙 ${this.formatSigned(inc.knowledge)}📜`;
    }

    let caravanHtml = '';
    if (state.caravans && state.caravans.length > 0) {
      const soonest = [...state.caravans].sort((a, b) => a.turnsLeft - b.turnsLeft)[0];
      const dest = CIVILIZATIONS[soonest.targetId] ? CIVILIZATIONS[soonest.targetId].capital : 'vizinho';
      const plural = soonest.turnsLeft === 1 ? 'turno' : 'turnos';
      caravanHtml = `<div class="next-turn-caravan">🐪 Caravana (${dest}) chega em ${soonest.turnsLeft} ${plural}</div>`;
    }

    const totalUpkeepFood = (bd.maintenance.food || 0) + (bd.decreeUpkeep.food || 0);
    const totalUpkeepGold = (bd.maintenance.gold || 0) + (bd.decreeUpkeep.gold || 0);
    const upkeepParts = [];
    if (totalUpkeepFood > 0) upkeepParts.push(`-${totalUpkeepFood}🌾`);
    if (totalUpkeepGold > 0) upkeepParts.push(`-${totalUpkeepGold}🪙`);
    const metaNotes = [];
    if (state.supplyCrisis) metaNotes.push('<span class="text-rose-300 font-bold">⚠️ Crise: -25% 🪙/📜</span>');
    if (state.activeDecree && ROYAL_DECREES[state.activeDecree]) {
      const dec = ROYAL_DECREES[state.activeDecree];
      metaNotes.push(`<span>${dec.icon} ${dec.name}</span>`);
    }
    if (upkeepParts.length > 0) metaNotes.push(`<span>Manut.: ${upkeepParts.join(' ')}</span>`);
    const metaHtml = metaNotes.length > 0
      ? `<div class="next-turn-meta">${metaNotes.join(' • ')}</div>`
      : '';

    const html = `
      <div class="next-turn-preview-header">
        <span class="text-[10px] font-bold uppercase tracking-wider text-[#ecc470]">Próximo turno (líquido)</span>
        <span class="text-[10px] text-[#9eb1c2]">+${yearsStep} anos</span>
      </div>
      <div class="next-turn-yields">
        <span class="${inc.food < 0 ? 'inc-negative' : 'text-emerald-300'}">${this.formatSigned(inc.food)} 🌾</span>
        <span class="${inc.wood < 0 ? 'inc-negative' : 'text-amber-200'}">${this.formatSigned(inc.wood)} 🪵</span>
        <span class="${inc.stone < 0 ? 'inc-negative' : 'text-slate-200'}">${this.formatSigned(inc.stone)} 🪨</span>
        <span class="${inc.gold < 0 ? 'inc-negative' : 'text-[#ecc470]'}">${this.formatSigned(inc.gold)} 🪙</span>
        <span class="${inc.knowledge < 0 ? 'inc-negative' : 'text-sky-300'}">${this.formatSigned(inc.knowledge)} 📜</span>
      </div>
      ${metaHtml}
      ${caravanHtml}
    `;
    const boxD = document.getElementById('next-turn-preview-desktop');
    const boxM = document.getElementById('next-turn-preview-mobile');
    if (boxD) boxD.innerHTML = html;
    if (boxM) boxM.innerHTML = html;
  },

  renderHud() {
    Game.ensureStateDefaults();
    const civ = CIVILIZATIONS[state.civId];
    const eraObj = ERAS[state.era];
    const diff = Game.getDifficultyConfig(state.difficulty);

    document.getElementById('hud-emblem').innerHTML = window.EraAssets
      ? window.EraAssets.renderEmblem(state.civId, civ.emblemSvg, 'era-emblem-img', civ.name, false)
      : civ.emblemSvg;
    document.getElementById('hud-civ-name').textContent = civ.name;
    document.getElementById('hud-era-badge').textContent = `Era ${state.era}`;
    document.getElementById('hud-diff-badge').textContent = diff.name;
    const challengeBadge = document.getElementById('hud-challenge-badge');
    if (challengeBadge) {
      if (Game.isCrusadeMode()) {
        challengeBadge.textContent = `Turno ${Math.min(state.turn, CRUSADE_MAX_TURNS)}/${CRUSADE_MAX_TURNS} • Desafio Cruzadas`;
        challengeBadge.classList.remove('hidden');
      } else {
        challengeBadge.classList.add('hidden');
      }
    }
    document.getElementById('hud-turn-label').textContent = Game.isCrusadeMode()
      ? `Turno ${Math.min(state.turn, CRUSADE_MAX_TURNS)}/${CRUSADE_MAX_TURNS}`
      : `Turno ${state.turn}`;
    document.getElementById('hud-year').textContent = `${state.year} d.C.`;
    document.getElementById('hud-era-name').textContent = `${eraObj.name}`;
    const inc = Game.getTotalTurnIncome();
    const setInc = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = `${this.formatSigned(val)}/t`;
      el.classList.toggle('inc-negative', val < 0);
    };
    document.getElementById('res-food').textContent = state.resources.food;
    setInc('inc-food', inc.food);
    document.getElementById('res-wood').textContent = state.resources.wood;
    setInc('inc-wood', inc.wood);
    document.getElementById('res-stone').textContent = state.resources.stone;
    setInc('inc-stone', inc.stone);
    document.getElementById('res-gold').textContent = state.resources.gold;
    setInc('inc-gold', inc.gold);
    document.getElementById('res-knowledge').textContent = state.resources.knowledge;
    setInc('inc-knowledge', inc.knowledge);
    document.getElementById('res-defense').textContent = Game.getTotalDefense();

    // Badge de caravanas ativas
    const badge = document.getElementById('caravan-badge');
    if (state.caravans.length > 0) {
      badge.textContent = state.caravans.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    // Ponto azul em Invenções quando houver pesquisa disponível
    const techDot = document.getElementById('tech-ready-dot');
    const hasTechReady = TECHS.some(t => !state.techs.includes(t.id) && state.resources.knowledge >= Game.getTechCost(t));
    if (techDot) {
      techDot.classList.toggle('hidden', !hasTechReady);
    }

    // Botões de Avançar Era
    const eraBtnD = document.getElementById('btn-advance-era-desktop');
    const eraBtnM = document.getElementById('btn-advance-era-mobile');
    if (state.era < 3) {
      const check = Game.canAdvanceEra();
      const scaledCost = Game.scaleCost(eraObj.nextCost);
      eraBtnD.classList.toggle('opacity-60', !check.ok);
      eraBtnM.classList.toggle('opacity-60', !check.ok);
      eraBtnD.classList.toggle('era-ready-glow', check.ok);
      eraBtnM.classList.toggle('era-ready-glow', check.ok);
      document.getElementById('era-btn-label-desktop').textContent =
        check.ok ? `✨ Pronto! Avançar Era ${state.era + 1}` : `⬆️ Era ${state.era + 1} (${state.techs.length}/${eraObj.requiredTechs} 💡)`;
      document.getElementById('era-btn-cost-desktop').textContent = this.formatCost(scaledCost);
      eraBtnM.textContent = check.ok ? `✨ Era ${state.era + 1}!` : `⬆️ Era ${state.era + 1}`;
    } else {
      eraBtnD.classList.add('opacity-60');
      eraBtnM.classList.add('opacity-60');
      eraBtnD.classList.remove('era-ready-glow');
      eraBtnM.classList.remove('era-ready-glow');
      document.getElementById('era-btn-label-desktop').textContent = '✨ Era 3 (Cruzadas)';
      document.getElementById('era-btn-cost-desktop').textContent = 'Maravilha liberada!';
      eraBtnM.textContent = '✨ Era 3';
    }
  },

  setCounselorCollapsed(collapsed) {
    const panel = document.getElementById('counselor-panel-desktop');
    const reopenBtn = document.getElementById('btn-reopen-counselor');
    const playfield = document.getElementById('game-playfield');
    if (!panel) return;
    panel.classList.toggle('is-collapsed', Boolean(collapsed));
    if (reopenBtn) reopenBtn.classList.toggle('hidden', !collapsed);
    if (playfield) playfield.classList.toggle('counselor-is-collapsed', Boolean(collapsed));
  },

  toggleCounselorPanel() {
    const panel = document.getElementById('counselor-panel-desktop');
    if (!panel) return;
    const next = !panel.classList.contains('is-collapsed');
    Sound.play('click');
    this.setCounselorCollapsed(next);
  },

  renderMap() {
    const grid = document.getElementById('map-grid');
    grid.className = `map-grid hex-board civ-${state.civId}`;
    grid.innerHTML = '';
    const civ = CIVILIZATIONS[state.civId];
    const exploreCost = Game.getExploreCost();

    // Regra da ponte única: apenas a casa de rio mais próxima da Capital usa a arte com ponte ("rio"); demais usam "rio-simples"
    const capitalTile = state.tiles.find(t => t.isCityCenter);
    const capIdx = capitalTile ? capitalTile.index : 19;
    const capR = Math.floor(capIdx / 8);
    const capC = capIdx % 8;
    let bridgeRiverIdx = -1;
    let bestDist = Infinity;
    state.tiles.forEach((t) => {
      if (t.terrain !== 'river') return;
      const r = Math.floor(t.index / 8);
      const c = t.index % 8;
      const dist = Math.hypot(r - capR, c - capC);
      if (dist < bestDist) {
        bestDist = dist;
        bridgeRiverIdx = t.index;
      }
    });

    for (let row = 0; row < 5; row++) {
      const rowEl = document.createElement('div');
      rowEl.className = `hex-row ${row % 2 === 1 ? 'hex-row-odd' : 'hex-row-even'}`;

      for (let col = 0; col < 8; col++) {
        const idx = row * 8 + col;
        const tile = state.tiles[idx];
        const isSelected = state.selectedTile === tile.index;

        const cell = document.createElement('div');
        const terrainLayer = document.createElement('div');
        terrainLayer.className = 'hex-terrain-layer';
        const div = document.createElement('div');
        div.id = `tile-${tile.index}`;

        if (!tile.revealed) {
          const explorable = Game.isExplorable(tile.index);
          cell.className = [
            'hex-cell',
            explorable ? 'hex-cell-fog-explorable' : 'hex-cell-fog-locked',
            isSelected ? 'is-selected' : ''
          ].filter(Boolean).join(' ');
          div.className = `tile tile-fog ${explorable ? 'tile-fog-explorable' : 'tile-fog-locked'} ${isSelected ? 'selected' : ''}`;
          if (explorable) {
            div.tabIndex = 0;
            div.setAttribute('role', 'button');
            div.setAttribute('aria-label', `Explorar território por ${exploreCost} Comida`);
            div.onclick = () => Game.selectTile(tile.index, true);
          }
          div.innerHTML = SVG.fog(explorable, exploreCost);
          terrainLayer.appendChild(div);
          cell.appendChild(terrainLayer);
          rowEl.appendChild(cell);
          continue;
        }

        const hasStructure = tile.isCityCenter || Boolean(tile.building);
        const specialCls = tile.isCityCenter
          ? 'tile-capital'
          : (tile.building === 'wonder' ? 'tile-wonder' : '');
        const animCls = [
          _anim.revealedTile === tile.index ? 'tile-just-revealed' : '',
          _anim.builtTile === tile.index ? 'tile-just-built' : '',
          _anim.upgradedTile === tile.index ? 'tile-just-upgraded' : ''
        ].filter(Boolean).join(' ');

        cell.className = [
          'hex-cell',
          'hex-cell-revealed',
          hasStructure ? 'has-structure' : '',
          tile.isCityCenter ? 'is-capital' : '',
          tile.building === 'wonder' ? 'is-wonder' : '',
          isSelected ? 'is-selected' : '',
          animCls
        ].filter(Boolean).join(' ');

        div.className = [
          'tile',
          `terrain-${tile.terrain}`,
          hasStructure ? 'has-structure' : '',
          specialCls,
          isSelected ? 'selected' : ''
        ].filter(Boolean).join(' ');
        div.onclick = () => Game.selectTile(tile.index, true);

        const terrainArtKey = tile.terrain === 'river' && tile.index !== bridgeRiverIdx
          ? 'river-simple'
          : tile.terrain;
        const shouldFlip = tile.terrain !== 'river' && (((tile.index * 7 + row * 3) % 2) === 1);
        div.innerHTML = SVG.terrainBg(terrainArtKey, shouldFlip, state.civId);
        terrainLayer.appendChild(div);
        cell.appendChild(terrainLayer);

        if (tile.isCityCenter || tile.building) {
          const structLayer = document.createElement('div');
          structLayer.className = 'hex-structure-layer';
          if (tile.isCityCenter) {
            structLayer.innerHTML = `<div class="tile-structure">
              ${SVG.cityCenter(state.era, state.civId, false)}
              <span class="tile-capital-label">${civ.capital}</span>
            </div>`;
          } else {
            const lv2Cls = tile.level >= 2 ? ' tile-lv2' : '';
            structLayer.innerHTML = `<div class="tile-structure${lv2Cls}">
              ${SVG.building(tile.building, tile.level, state.civId, false)}
              ${tile.level >= 2 ? `<span class="tile-lv2-badge">Nv.2</span>` : ''}
            </div>`;
          }
          cell.appendChild(structLayer);
        }

        rowEl.appendChild(cell);
      }

      grid.appendChild(rowEl);
    }

    _anim.revealedTile = null;
    _anim.builtTile = null;
    _anim.upgradedTile = null;
  },

  flashEraHeader() {
    const header = document.getElementById('game-header');
    if (!header) return;
    header.classList.remove('era-advance-glow');
    void header.offsetWidth;
    header.classList.add('era-advance-glow');
    setTimeout(() => header.classList.remove('era-advance-glow'), 1250);
  },

  spawnFloatingText(tileIndex, text) {
    const tileEl = document.getElementById(`tile-${tileIndex}`);
    if (!tileEl) return;
    const host = tileEl.closest('.hex-cell') || tileEl;
    const span = document.createElement('span');
    span.className = 'floating-yield';
    span.textContent = text;
    host.appendChild(span);
    setTimeout(() => span.remove(), 1300);
  },

  getTerrainRecommendation(terrain, buildingId) {
    if (terrain === 'plains' && buildingId === 'farm') return '+2 🌾';
    if (terrain === 'river' && buildingId === 'farm') return '+3 🌾';
    if (terrain === 'river' && buildingId === 'market') return '+2 🪙';
    if (terrain === 'forest' && buildingId === 'lumber') return '+2 🪵';
    if (terrain === 'mountain' && buildingId === 'quarry') return '+2 🪨';
    if (terrain === 'mountain' && buildingId === 'defense') return '+2 🛡️';
    return null;
  },

  updatePanelTabButtons() {
    const activeCls = 'counselor-tab-btn is-active';
    const idleCls = 'counselor-tab-btn';
    ['desktop', 'mobile'].forEach((prefix) => {
      const tBtn = document.getElementById(`tab-${prefix}-tile`);
      const kBtn = document.getElementById(`tab-${prefix}-kingdom`);
      if (tBtn) tBtn.className = panelTab === 'tile' ? activeCls : idleCls;
      if (kBtn) kBtn.className = panelTab === 'kingdom' ? activeCls : idleCls;
    });
    const mTitle = document.getElementById('mobile-sheet-title');
    if (mTitle) mTitle.textContent = panelTab === 'tile' ? 'Ações do Terreno' : 'Resumo do Meu Reino';
  },

  renderEraMissionBanner() {
    const info = Game.getEraMissionProgress(state.era);
    const dEl = document.getElementById('era-mission-section-desktop');
    const mEl = document.getElementById('era-mission-section-mobile');
    if (!info || panelTab !== 'kingdom') {
      if (dEl) { dEl.classList.add('hidden'); dEl.innerHTML = ''; }
      if (mEl) { mEl.classList.add('hidden'); mEl.innerHTML = ''; }
      return;
    }
    const m = info.mission;
    const html = `
      <div class="era-mission-box ${info.done ? 'completed' : ''}">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-bold uppercase tracking-wider text-[#ecc470]">🎯 Missão da Era ${m.era}</span>
          ${info.done
            ? `<span class="era-mission-done-badge">✓ Concluída</span>`
            : `<span class="text-[10px] text-emerald-300 font-semibold">${m.rewardText}</span>`}
        </div>
        <div class="text-xs font-bold text-[#f4ebd9] mt-0.5">${m.title}</div>
        <div class="text-[11px] text-[#c8d4df] leading-snug mt-0.5">${m.desc}</div>
        <div class="era-mission-bar-track">
          <div class="era-mission-bar-fill" style="width:${info.pct}%"></div>
        </div>
        <div class="text-[10px] text-[#9eb1c2] mt-1">${info.done ? `Recompensa recebida (${m.rewardText})` : info.progressText}</div>
      </div>
    `;
    if (dEl) { dEl.innerHTML = html; dEl.classList.remove('hidden'); }
    if (mEl) { mEl.innerHTML = html; mEl.classList.remove('hidden'); }
  },

  renderSidePanel() {
    this.updatePanelTabButtons();
    this.renderEraMissionBanner();
    if (panelTab === 'kingdom') {
      const html = this.buildKingdomTabHtml();
      document.getElementById('desktop-panel-content').innerHTML = html;
      document.getElementById('mobile-panel-content').innerHTML = html;
      return;
    }
    this.renderTilePanel();
  },

  formatAdjacencyTag(adj) {
    if (!adj) return '';
    const parts = [];
    if (adj.food) parts.push(`+${adj.food} 🌾`);
    if (adj.wood) parts.push(`+${adj.wood} 🪵`);
    if (adj.stone) parts.push(`+${adj.stone} 🪨`);
    if (adj.gold) parts.push(`+${adj.gold} 🪙`);
    if (adj.knowledge) parts.push(`+${adj.knowledge} 📜`);
    if (adj.defense) parts.push(`+${adj.defense} 🛡️`);
    return parts.join(' ');
  },

  buildKingdomTabHtml() {
    Game.ensureStateDefaults();
    const civ = CIVILIZATIONS[state.civId];
    const bd = Game.getTotalTurnIncomeBreakdown();
    const inc = bd.net;
    const def = Game.getTotalDefense();
    const revealed = state.tiles.filter(t => t.revealed).length;

    const crisisBannerHtml = state.supplyCrisis
      ? `
        <div class="supply-crisis-banner">
          <div class="font-bold text-xs">⚠️ Crise de Abastecimento</div>
          <div class="text-[11px] leading-snug mt-0.5">Comida zerada com saldo negativo: Ouro e Saber caem 25% até a Comida voltar a ficar positiva.</div>
        </div>
      `
      : '';

    const cd = state.decreeCooldown || 0;
    const decreesHtml = Object.values(ROYAL_DECREES).map((d) => {
      const isActive = state.activeDecree === d.id;
      const locked = cd > 0;
      const statusText = isActive
        ? (locked ? `Ativo (${cd}t)` : 'Ativo • Clique p/ revogar')
        : (locked ? `Aguarde ${cd}t` : 'Ativar');
      return `
        <button onclick="Game.setDecree('${d.id}')" ${locked ? 'disabled' : ''} class="decree-card ${isActive ? 'is-active' : ''} ${locked ? 'is-cooldown' : ''}">
          <div class="flex items-center justify-between gap-1.5">
            <span class="font-bold text-xs truncate">${d.icon} ${d.name}</span>
            <span class="decree-status-pill">${statusText}</span>
          </div>
          <div class="text-[11px] font-semibold mt-0.5 decree-effect-line">${d.short}</div>
        </button>
      `;
    }).join('');

    const upkeepParts = [];
    const totalFoodUpkeep = (bd.maintenance.food || 0) + (bd.decreeUpkeep.food || 0);
    const totalGoldUpkeep = (bd.maintenance.gold || 0) + (bd.decreeUpkeep.gold || 0);
    if (totalFoodUpkeep > 0) upkeepParts.push(`-${totalFoodUpkeep} 🌾/t`);
    if (totalGoldUpkeep > 0) upkeepParts.push(`-${totalGoldUpkeep} 🪙/t`);
    const upkeepSummaryHtml = upkeepParts.length > 0
      ? `<div class="mt-2 pt-1.5 border-t border-slate-800 text-[11px] text-[#9eb1c2] flex items-center justify-between">
           <span>Manutenção e Decretos:</span>
           <span class="font-bold text-rose-300">${upkeepParts.join(' • ')}</span>
         </div>`
      : '';

    const erasHtml = [1, 2, 3].map((eNum) => {
      const active = state.era === eNum;
      const done = state.era > eNum;
      return `
        <div class="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg border ${active ? 'bg-[#1d3142] border-[#d4a84f] text-[#ecc470]' : done ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300' : 'bg-[#0f1b24] border-slate-800 text-[#9eb1c2]'}">
          <span class="font-semibold">${done ? '✅' : active ? '⭐' : '🔒'} Era ${eNum}: ${ERAS[eNum].name}</span>
          <span class="text-[10px]">${ERAS[eNum].century}</span>
        </div>
      `;
    }).join('');

    const caravansHtml = state.caravans.length === 0
      ? `<div class="text-xs text-[#9eb1c2]">Nenhuma caravana viajando agora.</div>`
      : state.caravans.map(c => `
          <div class="text-xs flex items-center justify-between py-1 border-b border-slate-800 last:border-0">
            <span>🐪 ${CIVILIZATIONS[c.targetId].capital} (+${c.goldReward}🪙)</span>
            <span class="text-[#ecc470] font-bold">${c.turnsLeft}t</span>
          </div>
        `).join('');

    return `
      <div class="space-y-3">
        ${crisisBannerHtml}

        <!-- Decretos Reais -->
        <div class="counselor-card rounded-xl p-3">
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-xs font-bold uppercase tracking-wider text-[#ecc470]">👑 Decretos Reais</span>
            <span class="text-[10px] text-[#9eb1c2]">${cd > 0 ? `⏳ Troca em ${cd}t` : '1 ativo por vez'}</span>
          </div>
          <div class="space-y-1.5">
            ${decreesHtml}
          </div>
        </div>

        <!-- Produção Líquida por Turno -->
        <div class="counselor-card rounded-xl p-3">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold uppercase tracking-wider text-[#ecc470]">Saldo por Turno</span>
            <span class="text-[11px] text-[#9eb1c2]">🗺️ ${revealed}/40 terras</span>
          </div>
          <div class="grid grid-cols-3 gap-1.5 text-xs text-center">
            <div class="bg-[#162633] rounded-lg p-1.5 border border-slate-700/70"><div class="text-[10px] text-[#9eb1c2]">Comida</div><div class="font-bold ${inc.food < 0 ? 'inc-negative' : 'text-emerald-300'}">${this.formatSigned(inc.food)} 🌾</div></div>
            <div class="bg-[#162633] rounded-lg p-1.5 border border-slate-700/70"><div class="text-[10px] text-[#9eb1c2]">Madeira</div><div class="font-bold ${inc.wood < 0 ? 'inc-negative' : 'text-amber-200'}">${this.formatSigned(inc.wood)} 🪵</div></div>
            <div class="bg-[#162633] rounded-lg p-1.5 border border-slate-700/70"><div class="text-[10px] text-[#9eb1c2]">Pedra</div><div class="font-bold ${inc.stone < 0 ? 'inc-negative' : 'text-slate-200'}">${this.formatSigned(inc.stone)} 🪨</div></div>
            <div class="bg-[#162633] rounded-lg p-1.5 border border-slate-700/70"><div class="text-[10px] text-[#9eb1c2]">Ouro</div><div class="font-bold ${inc.gold < 0 ? 'inc-negative' : 'text-[#ecc470]'}">${this.formatSigned(inc.gold)} 🪙</div></div>
            <div class="bg-[#162633] rounded-lg p-1.5 border border-slate-700/70"><div class="text-[10px] text-[#9eb1c2]">Saber</div><div class="font-bold ${inc.knowledge < 0 ? 'inc-negative' : 'text-sky-300'}">${this.formatSigned(inc.knowledge)} 📜</div></div>
            <div class="bg-[#1b1620] rounded-lg p-1.5 border border-[#b84a54]/50"><div class="text-[10px] text-rose-200/80">Defesa</div><div class="font-bold text-rose-300">${def} 🛡️</div></div>
          </div>
          ${upkeepSummaryHtml}
        </div>

        <!-- Progresso das 3 Eras -->
        <div class="counselor-card rounded-xl p-3 space-y-1.5">
          <div class="text-xs font-bold uppercase tracking-wider text-[#ecc470] mb-1">Progresso das Eras</div>
          ${erasHtml}
        </div>

        <!-- Resumo de Caravanas -->
        <div class="counselor-card rounded-xl p-3">
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-xs font-bold uppercase tracking-wider text-emerald-300">Rotas & Caravanas</span>
            <button onclick="UI.openDiplomacyModal()" class="text-[11px] text-[#ecc470] underline underline-offset-2">Abrir</button>
          </div>
          ${caravansHtml}
        </div>

        <!-- Legenda Rápida dos Ícones -->
        <div class="counselor-card rounded-xl p-3">
          <div class="text-xs font-bold uppercase tracking-wider text-[#9eb1c2] mb-2">Legenda Rápida</div>
          <div class="grid grid-cols-2 gap-1.5 text-[11px] text-[#c8d4df]">
            <div>🌾 <strong>Comida:</strong> explorar e caravanas</div>
            <div>🪵 <strong>Madeira:</strong> obras iniciais</div>
            <div>🪨 <strong>Pedra:</strong> muralhas e Nível 2</div>
            <div>🪙 <strong>Ouro:</strong> diplomacia e obras</div>
            <div>📜 <strong>Saber:</strong> invenções reais</div>
            <div>🛡️ <strong>Defesa:</strong> protege nas Cruzadas</div>
          </div>
          <div class="mt-2 pt-2 border-t border-slate-800 text-[11px] text-[#ecc470]">
            <strong>${civ.name}:</strong> ${civ.bonusText}
          </div>
          <div class="mt-2.5 pt-2.5 border-t border-slate-800 space-y-1.5">
            <div class="text-[11px] font-bold text-[#ecc470]">🏛️ Grande Maravilha: ${civ.wonderName}</div>
            ${window.EraAssets ? window.EraAssets.renderWonder(state.civId, SVG.building('wonder', 1), 'era-wonder-img', civ.wonderName) : ''}
          </div>
        </div>
      </div>
    `;
  },

  renderTilePanel() {
    const tile = state.tiles[state.selectedTile];
    const civ = CIVILIZATIONS[state.civId];
    const mobileBtn = document.getElementById('btn-mobile-tile');
    let html = '';

    if (!tile.revealed) {
      const cost = Game.getExploreCost();
      const can = state.resources.food >= cost;
      mobileBtn.textContent = `🧭 Terra Desconhecida • Explorar (${cost}🌾)`;
      html = `
        <div class="counselor-card rounded-xl p-4 space-y-3">
          <div class="flex items-center gap-2">
            <span class="text-2xl">🧭</span>
            <div>
              <h4 class="font-medieval font-bold text-[#ecc470] text-sm">Terra Desconhecida</h4>
              <p class="text-[11px] text-[#9eb1c2]">Coberta pela neblina do mapa</p>
            </div>
          </div>
          <p class="text-xs text-[#d6e0e9] leading-relaxed">
            Envie batedores para revelar este terreno e descobrir rios, montanhas ou achados históricos reais.
          </p>
          <button onclick="Game.exploreSelected()" ${can ? '' : 'disabled'} class="${can ? 'btn-gold' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} w-full py-2.5 rounded-xl text-xs font-bold">
            🧭 Explorar Terra (${cost} 🌾 Comida)
          </button>
        </div>
      `;
      document.getElementById('desktop-panel-content').innerHTML = html;
      document.getElementById('mobile-panel-content').innerHTML = html;
      return;
    }

    const terrain = TERRAINS[tile.terrain];
    if (tile.isCityCenter) {
      mobileBtn.textContent = `🏰 ${civ.capital}`;
    } else if (tile.building) {
      mobileBtn.textContent = `${BUILDINGS[tile.building].icon} ${civ.names[tile.building]} (Nv.${tile.level})`;
    } else {
      mobileBtn.textContent = `🗺️ ${terrain.name} • Construir`;
    }

    const headerThumb = tile.isCityCenter
      ? `<div class="panel-sprite-thumb">${SVG.cityCenter(state.era, state.civId, true)}</div>`
      : (tile.building ? `<div class="panel-sprite-thumb">${SVG.building(tile.building, tile.level, state.civId, true)}</div>` : '');

    html += `
      <div class="counselor-card rounded-xl p-3 mb-3">
        <div class="flex items-center gap-2.5">
          ${headerThumb}
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medieval font-bold text-[#ecc470] text-sm truncate">${tile.isCityCenter ? civ.capital : terrain.name}</span>
              <span class="text-[11px] text-[#9eb1c2] shrink-0">${tile.isCityCenter ? 'Capital' : `Casa #${tile.index + 1}`}</span>
            </div>
            <p class="text-xs text-[#c8d4df] mt-1">${tile.isCityCenter ? `Coração do ${civ.name}. Evolui visualmente nas 3 Eras.` : terrain.bonus}</p>
          </div>
        </div>
      </div>
    `;

    if (tile.isCityCenter) {
      const y = Game.getTileYield(tile);
      html += `
        <div class="text-xs text-[#f3e7cf] counselor-card-soft p-3 rounded-xl space-y-2">
          <div class="font-bold text-[#ecc470]">Produção da Capital por turno:</div>
          <div>+${y.food} 🌾 • +${y.wood} 🪵 • +${y.gold} 🪙 • +${y.knowledge} 📜</div>
          <div class="pt-2 border-t border-slate-600/60 text-[#c8d4df]">
            <strong>Bônus da civilização:</strong> ${civ.bonusText}
          </div>
        </div>
      `;
    } else if (tile.building) {
      const b = BUILDINGS[tile.building];
      const bName = civ.names[tile.building];
      const detail = Game.getTileYieldBreakdown(tile);
      const y = detail.total;
      const adj = Game.getAdjacencyBonus(tile.index, tile.building);
      const rawUpkeep = Game.getTileMaintenanceRaw(tile);

      let yieldStr = '';
      let breakdownLines = [];
      if (tile.building === 'defense') {
        const baseDef = 8 * (tile.level >= 2 ? 2 : 1);
        const terrDef = tile.terrain === 'mountain' ? 2 : 0;
        const techDef = state.techs.includes('wall_eng') ? 4 : 0;
        const adjDef = adj.defense || 0;
        const totalDef = baseDef + terrDef + techDef + adjDef;
        yieldStr = `🛡️ +${totalDef} Defesa ativa`;
        breakdownLines.push(`Base +${baseDef}`);
        if (terrDef) breakdownLines.push(`Terreno +${terrDef}`);
        if (adjDef) breakdownLines.push(`Vizinhança +${adjDef}`);
        if (techDef) breakdownLines.push(`Invenção +${techDef}`);
      } else {
        yieldStr = `${y.food ? `+${y.food}🌾 ` : ''}${y.wood ? `+${y.wood}🪵 ` : ''}${y.stone ? `+${y.stone}🪨 ` : ''}${y.gold ? `+${y.gold}🪙 ` : ''}${y.knowledge ? `+${y.knowledge}📜` : ''}/turno`;
        const sumRes = (obj) => {
          const p = [];
          if (obj.food) p.push(`+${obj.food}🌾`);
          if (obj.wood) p.push(`+${obj.wood}🪵`);
          if (obj.stone) p.push(`+${obj.stone}🪨`);
          if (obj.gold) p.push(`+${obj.gold}🪙`);
          if (obj.knowledge) p.push(`+${obj.knowledge}📜`);
          return p.join(' ');
        };
        const baseStr = sumRes(detail.base);
        const terrStr = sumRes(detail.terrain);
        const adjStr = sumRes(detail.adjacency);
        const techStr = sumRes(detail.tech);
        if (baseStr) breakdownLines.push(`Base ${baseStr}`);
        if (terrStr) breakdownLines.push(`Terreno ${terrStr}`);
        if (adjStr) breakdownLines.push(`Vizinhança ${adjStr}`);
        if (techStr) breakdownLines.push(`Invenção ${techStr}`);
      }

      const upkeepLineParts = [];
      if (rawUpkeep.food) upkeepLineParts.push(`-${rawUpkeep.food} 🌾/t`);
      if (rawUpkeep.gold) upkeepLineParts.push(`-${rawUpkeep.gold} 🪙/t`);
      const upkeepBadgeHtml = upkeepLineParts.length > 0
        ? `<div class="upkeep-badge">Manutenção base: ${upkeepLineParts.join(' • ')}</div>`
        : '';

      const adjReasonsHtml = adj.reasons && adj.reasons.length > 0
        ? `<div class="text-[11px] text-emerald-300">🔗 ${adj.reasons.join(' • ')}</div>`
        : '';

      const upCost = Game.getUpgradeCost(tile.building);
      const canUpgrade = tile.level < 2 && upCost && state.era >= b.upgradeEra && Game.canAfford(upCost);

      html += `
        <div class="counselor-card-soft rounded-xl p-3 space-y-2">
          <div class="flex items-center justify-between">
            <div class="font-bold text-[#f3e7cf] text-sm">${b.icon} ${bName}</div>
            <span class="text-[11px] px-2 py-0.5 rounded-full bg-[#d4a853]/25 text-[#ecc470] font-bold">Nível ${tile.level}</span>
          </div>
          ${tile.building === 'wonder' && window.EraAssets ? window.EraAssets.renderWonder(state.civId, SVG.building('wonder', 1), 'era-wonder-img', civ.wonderName) : ''}
          <p class="text-xs text-[#c8d4df]">${b.desc}</p>
          <div class="text-xs font-semibold text-emerald-300">Efeito: ${yieldStr}</div>
          ${breakdownLines.length > 0 ? `<div class="yield-breakdown-box">${breakdownLines.join(' • ')}</div>` : ''}
          ${adjReasonsHtml}
          ${upkeepBadgeHtml}
          ${tile.level < 2 && upCost ? `
            <button onclick="Game.upgradeSelected()" class="w-full mt-1 py-2.5 px-3 rounded-xl text-xs font-bold ${canUpgrade ? 'btn-gold' : 'bg-[#0f1b24] text-[#9eb1c2] border border-slate-700'}">
              ${state.era < b.upgradeEra
                ? `🔒 Evoluir para Nível 2 (Libera na Era ${b.upgradeEra})`
                : `⬆️ Evoluir para Nível 2 (${this.formatCost(upCost)})`}
            </button>
          ` : `<div class="text-[11px] text-[#ecc470] pt-1 font-semibold">✨ Estrutura no nível máximo!</div>`}
        </div>
      `;
    } else {
      html += `<div class="text-xs font-bold uppercase tracking-wider text-[#9eb1c2] mb-2">Construir neste terreno:</div><div class="space-y-2">`;

      // Ordenar: construções com bônus neste terreno ou vizinhança primeiro, depois liberadas, depois bloqueadas
      const sortedBuildings = Object.values(BUILDINGS).sort((a, b) => {
        const recA = this.getTerrainRecommendation(tile.terrain, a.id) ? 1 : 0;
        const recB = this.getTerrainRecommendation(tile.terrain, b.id) ? 1 : 0;
        if (recA !== recB) return recB - recA;
        const adjA = this.formatAdjacencyTag(Game.getAdjacencyBonus(tile.index, a.id)) ? 1 : 0;
        const adjB = this.formatAdjacencyTag(Game.getAdjacencyBonus(tile.index, b.id)) ? 1 : 0;
        if (adjA !== adjB) return adjB - adjA;
        const lockA = state.era < a.eraRequired ? 1 : 0;
        const lockB = state.era < b.eraRequired ? 1 : 0;
        return lockA - lockB;
      });

      sortedBuildings.forEach((b) => {
        const locked = state.era < b.eraRequired;
        const cost = Game.scaleCost(b.cost);
        const can = !locked && Game.canAfford(cost);
        const bName = civ.names[b.id];
        const recBonus = this.getTerrainRecommendation(tile.terrain, b.id);
        const adjObj = Game.getAdjacencyBonus(tile.index, b.id);
        const adjTag = this.formatAdjacencyTag(adjObj);
        const upkeepHint = b.id === 'scholar' ? 'Manut. -1 🪙/t' : (b.id === 'defense' ? 'Manut. -1 🌾/t' : '');
        const highlightCls = (recBonus || adjTag) && !locked
          ? (can ? 'bg-[#1d3832] hover:bg-[#23453d] border-[#2e8b6e] hover:border-[#ecc470]' : 'bg-[#132623] border-[#2e8b6e]/50 opacity-75')
          : (can ? 'bg-[#1d3142] hover:bg-[#274056] border-slate-600 hover:border-[#d4a853]' : 'bg-[#111e29] border-slate-800 opacity-60');
        const wonderPreview = b.id === 'wonder' && window.EraAssets
          ? `<div class="era-wonder-preview-mini">${window.EraAssets.renderWonder(state.civId, SVG.building('wonder', 1), 'era-wonder-img', civ.wonderName)}</div>`
          : '';

        html += `
          <button onclick="Game.buildOnSelected('${b.id}')" class="w-full text-left p-2.5 rounded-xl border transition ${highlightCls}">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-bold text-[#f3e7cf] truncate">${b.icon} ${bName}</span>
                  ${recBonus && !locked ? `<span class="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-900/80 border border-emerald-500/50 text-emerald-200 font-bold shrink-0">⭐ Ideal (${recBonus})</span>` : ''}
                  ${adjTag && !locked ? `<span class="adj-badge">🔗 ${adjTag} por vizinho</span>` : ''}
                </div>
                <div class="text-[11px] text-[#9eb1c2] truncate mt-0.5">${locked ? `🔒 Libera na Era ${b.eraRequired}` : `${b.desc}${upkeepHint ? ` • ${upkeepHint}` : ''}`}</div>
              </div>
              <div class="text-[11px] font-bold ${can ? 'text-[#ecc470]' : 'text-rose-300/80'} shrink-0 text-right">
                ${this.formatCost(cost)}
              </div>
            </div>
            ${wonderPreview}
          </button>
        `;
      });
      html += `</div>`;
    }

    document.getElementById('desktop-panel-content').innerHTML = html;
    document.getElementById('mobile-panel-content').innerHTML = html;
  },

  openMobileTileSheet() {
    this.renderSidePanel();
    this.openModal('mobile-tile-modal');
  },

  openDiplomacyModal() {
    // 1. Caravanas em Trânsito
    const carList = document.getElementById('active-caravans-list');
    if (state.caravans.length === 0) {
      carList.innerHTML = `<span class="text-[#9eb1c2]">Nenhuma caravana viajando no momento. Envie uma para lucrar com Ouro e Conhecimento!</span>`;
    } else {
      carList.innerHTML = state.caravans.map(c => `
        <div class="flex items-center justify-between py-1 border-b border-slate-800 last:border-0">
          <span>🐪 Rota para <strong>${CIVILIZATIONS[c.targetId].capital}</strong> (+${c.goldReward}🪙, +${c.knowledgeReward}📜)</span>
          <span class="text-[#ecc470] font-bold">Volta em ${c.turnsLeft} turno(s)</span>
        </div>
      `).join('');
    }

    // 2. Cards dos 2 Reinos Vizinhos
    const neighborsEl = document.getElementById('neighbors-list');
    neighborsEl.innerHTML = Object.entries(state.diplomacy).map(([id, dip]) => {
      const civ = CIVILIZATIONS[id];
      const status = Game.getRelationLabel(dip.relation, dip.allied);
      const canCaravan = state.resources.food >= 20 && state.resources.gold >= 15;
      const canScholars = state.resources.gold >= 25;
      const canPact = !dip.allied && dip.relation >= 65 && state.resources.gold >= 30;

      return `
        <div class="bg-[#0f1b24] border ${dip.allied ? 'border-[#2e8b6e]' : 'border-slate-700'} rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <div class="flex items-center gap-2">
                <div class="w-9 h-9 rounded-lg bg-[#162633] border border-[#d4a853]/40 flex items-center justify-center shrink-0 overflow-hidden p-0.5">${window.EraAssets ? window.EraAssets.renderEmblem(nId, civ.emblemSvg, 'era-emblem-img', civ.name, true) : civ.emblemSvg}</div>
                <div>
                  <h4 class="font-medieval font-bold text-sm text-[#f3e7cf]">${civ.name}</h4>
                  <div class="text-[11px] text-[#9eb1c2]">Capital: ${civ.capital}</div>
                </div>
              </div>
              <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-[#162633] border border-slate-700 ${status.cls}">${status.text}</span>
            </div>

            <!-- Barra de Relação -->
            <div class="mb-2">
              <div class="flex justify-between text-[11px] mb-1">
                <span class="text-[#c8d4df]">Relação Diplomática</span>
                <span class="font-bold text-[#ecc470]">${dip.relation}/100</span>
              </div>
              <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div class="h-full ${dip.allied ? 'bg-emerald-400' : 'bg-[#d4a853]'}" style="width:${dip.relation}%"></div>
              </div>
            </div>
          </div>

          <div class="space-y-2 pt-2 border-t border-slate-800">
            <button onclick="Game.sendCaravan('${id}')" ${canCaravan ? '' : 'disabled'} class="${canCaravan ? 'btn-gold' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-between">
              <span>🐪 Enviar Caravana (2 turnos)</span>
              <span>20🌾 15🪙</span>
            </button>
            <button onclick="Game.exchangeScholars('${id}')" ${canScholars ? '' : 'disabled'} class="btn-soft w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-between">
              <span>📜 Intercâmbio de Sábios (+18📜)</span>
              <span class="text-[#ecc470]">25🪙</span>
            </button>
            ${dip.allied
              ? `<div class="text-center text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-700/50 py-2 rounded-lg">🤝 Pacto de Paz Ativo (+30% Caravanas • +5 🛡️)</div>`
              : `<button onclick="Game.signPact('${id}')" ${canPact ? '' : 'disabled'} class="btn-soft w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-between">
                  <span>🤝 Pacto de Paz (Relação 65+)</span>
                  <span class="text-[#ecc470]">30🪙</span>
                </button>`
            }
          </div>
        </div>
      `;
    }).join('');

    this.openModal('diplomacy-modal');
  },

  openTechModal() {
    const list = document.getElementById('tech-list');
    list.innerHTML = TECHS.map((t) => {
      const owned = state.techs.includes(t.id);
      const cost = Game.getTechCost(t);
      const can = !owned && state.resources.knowledge >= cost;
      return `
        <div class="bg-[#0f1b24] border ${owned ? 'border-emerald-500/60' : 'border-slate-700'} rounded-xl p-3 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1">
              <h4 class="font-bold text-sm text-[#ecc470]">${t.name}</h4>
              ${owned
                ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-900/70 text-emerald-300 font-bold">Pesquisada</span>`
                : `<span class="text-xs font-bold text-sky-300">${cost} 📜</span>`}
            </div>
            <p class="text-xs text-[#c8d4df] mb-2">${t.fact}</p>
            <div class="text-[11px] font-semibold text-emerald-300 mb-3">Efeito: ${t.effectText}</div>
          </div>
          ${owned ? '' : `
            <button onclick="Game.researchTech('${t.id}')" ${can ? '' : 'disabled'} class="${can ? 'btn-gold' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} w-full py-1.5 rounded-lg text-xs font-bold">
              ${can ? 'Pesquisar Invenção' : 'Precisa de mais 📜'}
            </button>
          `}
        </div>
      `;
    }).join('');
    this.openModal('tech-modal');
  },

  setJournalFilter(filter) {
    journalFilter = filter;
    ['all', 'event', 'milestone'].forEach(f => {
      const btn = document.getElementById(`jfilter-${f}`);
      if (btn) {
        btn.className = f === filter
          ? 'px-3 py-1 rounded-lg text-xs font-bold bg-[#d4a84f] text-[#0f1b24]'
          : 'px-3 py-1 rounded-lg text-xs font-semibold bg-[#0f1b24] text-[#c8d4df] border border-slate-700';
      }
    });
    this.renderJournalList();
  },

  renderJournalList() {
    const list = document.getElementById('journal-list');
    const entries = state.journal.filter(e => journalFilter === 'all' || (e.type || 'milestone') === journalFilter);
    if (entries.length === 0) {
      list.innerHTML = `<div class="text-xs text-[#9eb1c2] text-center py-6">Nenhum registro nesta categoria ainda.</div>`;
      return;
    }
    list.innerHTML = entries.map(entry => `
      <div class="bg-[#0f1b24] border border-slate-700 rounded-xl p-3">
        <div class="flex items-center justify-between gap-2">
          <div class="text-[11px] font-bold text-[#ecc470]">${entry.year} d.C. • ${entry.title}</div>
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#162633] text-[#9eb1c2]">${entry.type === 'event' ? 'Evento' : 'Marco'}</span>
        </div>
        <p class="text-xs text-[#f4ebd9] mt-1">${entry.text}</p>
      </div>
    `).join('');
  },

  openJournalModal() {
    this.setJournalFilter(journalFilter);
    this.openModal('journal-modal');
  },

  openMedalsModal() {
    const unlocked = Medals.getUnlocked();
    const list = document.getElementById('medals-list');
    list.innerHTML = MEDALS.map(m => {
      const ok = unlocked.includes(m.id);
      return `
        <div class="bg-[#0f1b24] border ${ok ? 'border-[#d4a84f]' : 'border-slate-800 opacity-65'} rounded-xl p-3 flex items-start gap-3">
          <div class="text-2xl shrink-0 ${ok ? '' : 'grayscale'}">${m.icon}</div>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h4 class="font-bold text-sm ${ok ? 'text-[#ecc470]' : 'text-slate-300'}">${m.name}</h4>
              ${ok ? `<span class="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-900/70 text-emerald-300 font-bold">Desbloqueada</span>` : ''}
            </div>
            <p class="text-xs text-[#c8d4df] mt-0.5">${m.desc}</p>
          </div>
        </div>
      `;
    }).join('');
    this.openModal('medals-modal');
  },

  openEventModal(ev) {
    document.getElementById('event-year').textContent = `${state.year} d.C.`;
    document.getElementById('event-title').textContent = ev.title;
    document.getElementById('event-desc').textContent = ev.desc;
    document.getElementById('event-fact').textContent = ev.fact;
    const container = document.getElementById('event-choices');
    container.innerHTML = '';
    ev.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'w-full text-left p-3 rounded-xl bg-[#0f1b24] hover:bg-[#1d3142] border border-[#d4a853]/45 hover:border-[#ecc470] text-xs sm:text-sm font-semibold text-[#f3e7cf] transition';
      btn.textContent = typeof choice.label === 'function' ? choice.label(state) : choice.label;
      btn.onclick = () => Game.chooseEventOption(ev, idx);
      container.appendChild(btn);
    });
    this.openModal('event-modal');
  },

  openCodexModal() {
    const unlocked = Codex.getUnlocked();
    const label = document.getElementById('codex-progress-label');
    if (label) {
      label.textContent = `${unlocked.length} de ${CODEX_ENTRIES.length} fichas históricas desbloqueadas • Colecione fatos reais dos séculos VIII a XII.`;
    }
    const list = document.getElementById('codex-list');
    if (list) {
      list.innerHTML = CODEX_ENTRIES.map((entry) => {
        const ok = unlocked.includes(entry.id);
        if (ok) {
          return `
            <article class="codex-card unlocked">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-bold uppercase tracking-wider text-[#ecc470]">${entry.category} • ${entry.period}</span>
                <span class="codex-fact-badge">✓ Fato histórico real</span>
              </div>
              <h4 class="font-medieval text-sm font-bold text-[#f4ebd9]">${entry.title}</h4>
              <p class="text-xs text-[#d6e0e9] leading-relaxed">${entry.text}</p>
            </article>
          `;
        }
        return `
          <article class="codex-card locked">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${entry.category} • ${entry.period}</span>
              <span class="text-[10px] text-slate-400 font-semibold">🔒 Bloqueada</span>
            </div>
            <h4 class="font-medieval text-sm font-bold text-slate-300">${entry.title}</h4>
            <p class="text-xs text-[#9eb1c2] leading-relaxed">Como desbloquear: ${entry.hint}</p>
          </article>
        `;
      }).join('');
    }
    this.openModal('codex-modal');
  },

  openNeighborOfferModal(offer) {
    if (!offer || !state) return;
    const civ = CIVILIZATIONS[offer.neighborId];
    const dip = state.diplomacy && state.diplomacy[offer.neighborId];
    if (!civ) return;

    const emblemEl = document.getElementById('offer-emblem');
    if (emblemEl) {
      emblemEl.innerHTML = window.EraAssets
        ? window.EraAssets.renderEmblem(offer.neighborId, civ.emblemSvg, 'era-emblem-img', civ.name, true)
        : civ.emblemSvg;
    }
    document.getElementById('offer-sender').textContent = `${civ.name} (${civ.capital})`;
    document.getElementById('offer-relation').textContent = dip ? `Relação atual: ${dip.relation}/100` : '';
    document.getElementById('offer-title').textContent = offer.title;
    document.getElementById('offer-desc').textContent = offer.desc;
    document.getElementById('offer-summary').innerHTML = offer.summaryHtml;

    const acceptBtn = document.getElementById('btn-offer-accept');
    if (acceptBtn) {
      const can = Game.canAfford(offer.cost);
      acceptBtn.disabled = !can;
      acceptBtn.textContent = can ? 'Aceitar proposta' : 'Recursos insuficientes';
    }
    this.openModal('neighbor-offer-modal');
  },

  showVictoryModal() {
    const civ = CIVILIZATIONS[state.civId];
    const unlockedCount = Medals.getUnlocked().length;
    const codexCount = Codex.getUnlocked().length;
    const missionsCount = Array.isArray(state.completedMissions) ? state.completedMissions.length : 0;
    const revealedCount = state.tiles.filter(t => t.revealed).length;
    const profile = Game.computeRulerProfile();

    const isCrusade = Game.isCrusadeMode();
    document.getElementById('victory-subtitle').textContent = isCrusade
      ? `${civ.name} (${civ.capital}) • Desafio Tensão das Cruzadas concluído em ${state.turn}/${CRUSADE_MAX_TURNS} turnos (${state.year} d.C.)`
      : `${civ.name} (${civ.capital}) • ${civ.wonderName} concluída em ${state.year} d.C.`;
    const challengeWinBadge = document.getElementById('victory-challenge-badge');
    if (challengeWinBadge) {
      if (isCrusade) {
        challengeWinBadge.textContent = `⚔️ Desafio Cruzadas 15t concluído em ${state.turn}/${CRUSADE_MAX_TURNS} turnos!`;
        challengeWinBadge.classList.remove('hidden');
      } else {
        challengeWinBadge.classList.add('hidden');
      }
    }
    const wonderArtEl = document.getElementById('victory-wonder-art');
    if (wonderArtEl) {
      wonderArtEl.innerHTML = window.EraAssets
        ? window.EraAssets.renderWonder(state.civId, SVG.building('wonder', 1), 'era-wonder-img', civ.wonderName)
        : '';
    }
    const profileCard = document.getElementById('victory-ruler-profile');
    const rulerTitle = document.getElementById('victory-ruler-title');
    const rulerDesc = document.getElementById('victory-ruler-desc');
    const codexEl = document.getElementById('victory-codex-count');
    const missionsEl = document.getElementById('victory-missions-count');
    if (profileCard) profileCard.classList.remove('hidden');
    if (rulerTitle) rulerTitle.textContent = `${profile.icon} ${profile.title}`;
    if (rulerDesc) rulerDesc.textContent = profile.desc;
    if (codexEl) codexEl.textContent = `${codexCount}/${CODEX_ENTRIES.length}`;
    if (missionsEl) missionsEl.textContent = `${missionsCount}/3`;

    const copyBtn = document.getElementById('btn-copy-summary');
    if (copyBtn) copyBtn.textContent = '📋 Copiar resumo da partida';

    document.getElementById('victory-history').textContent = civ.historySummary;

    document.getElementById('victory-stats').innerHTML = `
      <div><div class="text-[#9eb1c2]">Turnos</div><div class="text-base font-bold text-[#f4ebd9]">${state.turn}</div></div>
      <div><div class="text-[#9eb1c2]">Territórios</div><div class="text-base font-bold text-emerald-300">${revealedCount}/40</div></div>
      <div><div class="text-[#9eb1c2]">Invenções</div><div class="text-base font-bold text-sky-300">${state.techs.length}/${TECHS.length}</div></div>
      <div><div class="text-[#9eb1c2]">Medalhas</div><div class="text-base font-bold text-[#ecc470]">🏅 ${unlockedCount}/${MEDALS.length}</div></div>
    `;

    const timeline = document.getElementById('victory-timeline');
    timeline.innerHTML = [...state.journal].reverse().slice(0, 10).map(e => `
      <div class="bg-[#0f1b24] border border-slate-700/80 rounded-lg px-3 py-2 text-xs">
        <span class="font-bold text-[#ecc470]">${e.year} d.C.</span> — <strong class="text-[#f4ebd9]">${e.title}</strong>
      </div>
    `).join('');

    this.openModal('victory-modal');
  },

  copyMatchSummary() {
    if (!state) return;
    const civ = CIVILIZATIONS[state.civId];
    const diff = Game.getDifficultyConfig(state.difficulty);
    const profile = Game.computeRulerProfile();
    const medalsCount = Medals.getUnlocked().length;
    const codexCount = Codex.getUnlocked().length;
    const missionsCount = Array.isArray(state.completedMissions) ? state.completedMissions.length : 0;

    const modeLabel = Game.isCrusadeMode()
      ? `Desafio: Cruzadas 15t (${state.turn}/${CRUSADE_MAX_TURNS} turnos)`
      : 'Campanha Clássica (3 Eras)';

    const summary = [
      'Era dos Reinos — Resumo da Partida',
      `Modo: ${modeLabel}`,
      `Civilização: ${civ.name} (${civ.capital})`,
      `Dificuldade: ${diff.name}`,
      `Turnos: ${state.turn} (Ano ${state.year} d.C.)`,
      `Perfil do Governante: ${profile.title}`,
      `Maravilha: ${civ.wonderName}`,
      `Missões de Era: ${missionsCount}/3`,
      `Medalhas: ${medalsCount}/${MEDALS.length}`,
      `Códice Medieval: ${codexCount}/${CODEX_ENTRIES.length}`
    ].join('\n');

    const markCopied = () => {
      const btn = document.getElementById('btn-copy-summary');
      if (btn) {
        btn.textContent = '✓ Resumo copiado!';
        setTimeout(() => { btn.textContent = '📋 Copiar resumo da partida'; }, 2200);
      }
      Sound.play('click');
      this.toast('📋 Resumo copiado!');
    };

    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = summary;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) {
          markCopied();
        } else {
          this.toast('Não foi possível copiar automaticamente neste navegador.');
        }
      } catch (e) {
        this.toast('Não foi possível copiar automaticamente neste navegador.');
      }
    };

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(summary).then(markCopied).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    } catch (e) {
      fallbackCopy();
    }
  },

  showChallengeEndModal(pillars) {
    if (!state || !pillars) return;
    const civ = CIVILIZATIONS[state.civId];
    const sub = document.getElementById('challenge-end-subtitle');
    if (sub) sub.textContent = `${civ.name} (${civ.capital}) • Ano ${state.year} d.C.`;

    const list = document.getElementById('challenge-end-pillars');
    if (list) {
      const rows = [
        {
          ok: pillars.defenseOk,
          label: '🛡️ Defesa do Reino (meta: 18)',
          status: pillars.defenseOk ? `Cumprido (${pillars.def})` : `Faltaram ${18 - pillars.def} pts (${pillars.def}/18)`
        },
        {
          ok: pillars.relationOk,
          label: '🤝 Relação com 1 vizinho (meta: 60)',
          status: pillars.relationOk ? `Cumprido (${pillars.maxRel})` : `Melhor relação: ${pillars.maxRel}/60`
        },
        {
          ok: pillars.saberOk,
          label: '💡 3 Invenções ou 35 Conhecimento',
          status: pillars.saberOk
            ? `Cumprido (${pillars.techs} inv. / ${pillars.knowledge} 📜)`
            : `${pillars.techs}/3 inv. • ${pillars.knowledge}/35 📜`
        }
      ];
      list.innerHTML = rows.map(r => `
        <div class="challenge-pillar-row ${r.ok ? 'met' : 'missed'}">
          <span class="font-semibold text-[#f4ebd9]">${r.ok ? '✅' : '❌'} ${r.label}</span>
          <span class="text-[11px] font-bold ${r.ok ? 'text-emerald-300' : 'text-rose-300'}">${r.status}</span>
        </div>
      `).join('');
    }
    this.openModal('challenge-end-modal');
  }
};

// Fecha o menu suspenso do cabeçalho ao clicar fora
document.addEventListener('click', (e) => {
  const menu = document.getElementById('header-menu-dropdown');
  const btn = document.getElementById('btn-header-menu');
  if (menu && !menu.classList.contains('hidden') && !menu.contains(e.target) && (!btn || !btn.contains(e.target))) {
    menu.classList.add('hidden');
  }
});

document.addEventListener('fullscreenchange', () => {
  UI.updateFullscreenButton();
});

window.onload = () => {
  Game.init();
  UI.updateFullscreenButton();
};
  
