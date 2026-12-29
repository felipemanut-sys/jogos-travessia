/* ============================================================================
   TERRA MANSA v2 — Catálogo de 40 construções, recursos, clima, políticas,
   encomendas da feira, marcos e eventos comunitários
   ============================================================================ */

export const GRID_SIZE = 24;
export const DAYS_PER_SEASON = 12;

export const SEASONS = [
  { id: 'primavera', name: 'Primavera', icon: '🌸', temp: '21°C', cropMod: 1.15, waterMod: 0.9,  energyMod: 1.0,  skyTop: '#5ca9e6', skyBottom: '#cfe9f7' },
  { id: 'verao',     name: 'Verão',     icon: '☀️', temp: '28°C', cropMod: 1.25, waterMod: 1.3,  energyMod: 1.15, skyTop: '#3d90db', skyBottom: '#bfe2f5' },
  { id: 'outono',    name: 'Outono',    icon: '🍂', temp: '19°C', cropMod: 1.0,  waterMod: 1.0,  energyMod: 0.95, skyTop: '#5b8fb8', skyBottom: '#edd3b4' },
  { id: 'inverno',   name: 'Inverno',   icon: '❄️', temp: '11°C', cropMod: 0.25, waterMod: 0.85, energyMod: 1.25, skyTop: '#6c849c', skyBottom: '#d7e2eb' }
];

export const WEATHERS = {
  ensolarado: { id: 'ensolarado', name: 'Ensolarado', icon: '☀️', cropMod: 1.05, solarMod: 1.2,  waterMod: 1.05, desc: 'Céu límpido na serra. Painéis solares em alta!' },
  nublado:    { id: 'nublado',    name: 'Nublado',    icon: '⛅', cropMod: 1.0,  solarMod: 0.85, waterMod: 0.95, desc: 'Brisa fresca e nuvens macias sobre as montanhas.' },
  chuva:      { id: 'chuva',      name: 'Chuva mansa',icon: '🌧️', cropMod: 1.18, solarMod: 0.65, waterMod: 0.7,  desc: 'Chuva boa para a roça! Rega natural e menos consumo de água.' },
  neblina:    { id: 'neblina',    name: 'Neblina',    icon: '🌫️', cropMod: 0.95, solarMod: 0.75, waterMod: 0.85, desc: 'Névoa poética nas encostas — charme serrano para pousadas.' }
};

export const MAP_PRESETS = [
  {
    id: 'araucarias',
    name: 'Vale das Araucárias',
    subtitle: 'Rio calmo no centro, várzeas férteis e serra imponente ao fundo.',
    seed: 104729,
    difficulty: 'Acolhedor'
  },
  {
    id: 'riacho',
    name: 'Serra do Riacho Claro',
    subtitle: 'Meandros sinuosos e colinas ensolaradas ideais para pomares, vinhedos e café.',
    seed: 318211,
    difficulty: 'Equilibrado'
  },
  {
    id: 'ipes',
    name: 'Colinas do Ipê',
    subtitle: 'Relevo acidentado com encostas altas, mirantes e matas fechadas.',
    seed: 791933,
    difficulty: 'Serrano'
  }
];

export const RESOURCE_META = {
  graos:      { name: 'Grãos',      icon: '🌾', food: true,  price: 4 },
  hortalicas: { name: 'Hortaliças', icon: '🥬', food: true,  price: 5 },
  frutas:     { name: 'Frutas',     icon: '🍎', food: true,  price: 6 },
  uvas:       { name: 'Uvas',       icon: '🍇', food: true,  price: 8 },
  ovos:       { name: 'Ovos',       icon: '🥚', food: true,  price: 5 },
  leite:      { name: 'Leite',      icon: '🥛', food: true,  price: 6 },
  mel:        { name: 'Mel',        icon: '🍯', food: true,  price: 10 },
  peixe:      { name: 'Peixe',      icon: '🐟', food: true,  price: 7 },
  pao:        { name: 'Pão Fresco', icon: '🍞', food: true,  price: 9 },
  queijo:     { name: 'Queijo',     icon: '🧀', food: true,  price: 12 },
  cafe:       { name: 'Café',       icon: '☕', food: false, price: 14 },
  cafe_torr:  { name: 'Café Serra', icon: '🫖', food: false, price: 22 },
  la:         { name: 'Lã',         icon: '🧶', food: false, price: 11 },
  mantas:     { name: 'Mantas',     icon: '🧣', food: false, price: 24 },
  adubo:      { name: 'Adubo Org.', icon: '🌱', food: false, price: 3 }
};

export const FOOD_KEYS = ['graos', 'hortalicas', 'frutas', 'uvas', 'ovos', 'leite', 'mel', 'peixe', 'pao', 'queijo'];

export const CATEGORIES = [
  { id: 'caminhos',  label: 'Caminhos & Redes', icon: '🛤️' },
  { id: 'moradias',  label: 'Moradias',         icon: '🏡' },
  { id: 'lavouras',  label: 'Plantações',       icon: '🌾' },
  { id: 'animais',   label: 'Animais',          icon: '🐄' },
  { id: 'artesanal', label: 'Oficinas & Feira', icon: '🧀' },
  { id: 'comunidade',label: 'Comunidade',       icon: '🌳' }
];

export const POLICIES = [
  {
    id: 'jornada_justa',
    name: 'Jornada Rural Justa (6h)',
    icon: '⏳',
    upkeep: 0,
    desc: 'Mais tempo livre com a família. +12 Trabalho Digno e +6 Moradia, mas -8% produção bruta.'
  },
  {
    id: 'agroecologia',
    name: 'Selo 100% Agroecológico',
    icon: '🌿',
    upkeep: 12,
    desc: 'Cultivo totalmente orgânico. +10 Natureza, +8 Saúde e +15% no valor da feira.'
  },
  {
    id: 'feira_solidaria',
    name: 'Feira Solidária Subsidiada',
    icon: '🧺',
    upkeep: 24,
    desc: 'Garante cestas variadas para todas as famílias. +12 Alimentação e +10 Comunidade.'
  },
  {
    id: 'mata_protegida',
    name: 'Proteção das Nascentes',
    icon: '🌲',
    upkeep: 10,
    desc: 'Programa comunitário de cuidado florestal. +12 Natureza e Reflorestamento pela metade do custo.'
  },
  {
    id: 'turismo_suave',
    name: 'Roteiro de Turismo Rural',
    icon: '🏔️',
    upkeep: 8,
    desc: 'Divulga a paz da serra. +35% renda em Pousadas e Mirantes quando o IQV for ≥ 75.'
  },
  {
    id: 'escola_oficios',
    name: 'Oficinas de Artesanato',
    icon: '🎨',
    upkeep: 14,
    desc: 'Mestres ensinam na escola. +25% produção em Moinho, Queijaria, Tecelagem e Torrefação.'
  }
];

export const REGIONAL_ORDERS = [
  { id: 'ord_queijo',  title: 'Feira de Queijos da Serra', icon: '🧀', resource: 'queijo',    qty: 14, reward: 320, morale: 6 },
  { id: 'ord_pao',     title: 'Festa do Pão Artesanal',    icon: '🍞', resource: 'pao',       qty: 18, reward: 290, morale: 5 },
  { id: 'ord_frutas',  title: 'Cesta de Frutas Serranas',  icon: '🍎', resource: 'frutas',    qty: 22, reward: 260, morale: 5 },
  { id: 'ord_mel',     title: 'Encomenda de Mel Silvestre',icon: '🍯', resource: 'mel',       qty: 10, reward: 300, morale: 6 },
  { id: 'ord_cafe',    title: 'Safra de Café Especial',    icon: '☕', resource: 'cafe',      qty: 12, reward: 360, morale: 6 },
  { id: 'ord_mantas',  title: 'Mantas de Inverno da Serra',icon: '🧣', resource: 'mantas',    qty: 8,  reward: 420, morale: 8 },
  { id: 'ord_uvas',    title: 'Colheita de Uvas do Vale',  icon: '🍇', resource: 'uvas',      qty: 16, reward: 310, morale: 6 },
  { id: 'ord_horta',   title: 'Cesta Orgânica Regional',   icon: '🥬', resource: 'hortalicas',qty: 26, reward: 250, morale: 5 }
];

export const BUILDINGS = {
  // === CAMINHOS & REDES ===
  estrada_terra: {
    id: 'estrada_terra',
    name: 'Estrada de Terra',
    category: 'caminhos',
    icon: '🟫',
    cost: 15,
    upkeep: 0,
    isRoad: true,
    roadSpeed: 1.0,
    beauty: 0,
    desc: 'Caminho rural de terra batida. Conecta moradias, lavouras e serviços.'
  },
  estrada_pedra: {
    id: 'estrada_pedra',
    name: 'Estrada de Pedra',
    category: 'caminhos',
    icon: '🪨',
    cost: 40,
    upkeep: 1,
    isRoad: true,
    roadSpeed: 1.45,
    beauty: 4,
    desc: 'Calçamento serrano durável. Agiliza carroças e embeleza o vilarejo.'
  },
  ponte: {
    id: 'ponte',
    name: 'Ponte de Madeira',
    category: 'caminhos',
    icon: '🌉',
    cost: 90,
    upkeep: 2,
    isRoad: true,
    onWater: true,
    roadSpeed: 1.2,
    beauty: 6,
    desc: 'Atravessa o rio da serra conectando as duas margens do vale.'
  },
  poste_solar: {
    id: 'poste_solar',
    name: 'Poste Solar',
    category: 'caminhos',
    icon: '🏮',
    cost: 45,
    upkeep: 0,
    lightSource: true,
    radius: 3,
    beauty: 8,
    community: 5,
    desc: 'Ilumina suavemente a vila à noite com energia solar. Eleva beleza e segurança.'
  },
  poco: {
    id: 'poco',
    name: 'Poço & Caixa d\'Água',
    category: 'caminhos',
    icon: '💧',
    cost: 120,
    upkeep: 4,
    waterSupply: 28,
    radius: 5,
    beauty: 3,
    upgradable: true,
    desc: 'Abastece moradias, hortas e animais com água pura da nascente.'
  },
  roda_agua: {
    id: 'roda_agua',
    name: 'Roda d\'Água',
    category: 'caminhos',
    icon: '⚙️',
    cost: 170,
    upkeep: 4,
    nearWater: true,
    energySupply: 24,
    cleanEnergy: true,
    radius: 6,
    beauty: 8,
    upgradable: true,
    desc: 'Instalada junto ao rio. Gera energia limpa e traz encanto ao vale.'
  },
  solar: {
    id: 'solar',
    name: 'Painel Solar',
    category: 'caminhos',
    icon: '☀️',
    cost: 210,
    upkeep: 3,
    energySupply: 26,
    cleanEnergy: true,
    radius: 6,
    beauty: 1,
    upgradable: true,
    desc: 'Energia limpa silenciosa para a comunidade (rende mais em dias ensolarados).'
  },
  eolica: {
    id: 'eolica',
    name: 'Catavento Serrano',
    category: 'caminhos',
    icon: '🌬️',
    cost: 240,
    upkeep: 5,
    energySupply: 30,
    cleanEnergy: true,
    highlandBonus: true,
    radius: 7,
    beauty: 4,
    upgradable: true,
    desc: 'Aproveita os ventos das montanhas. Rende +40% em terrenos altos!'
  },
  biodigestor: {
    id: 'biodigestor',
    name: 'Biodigestor & Composto',
    category: 'caminhos',
    icon: '♻️',
    cost: 190,
    upkeep: 5,
    jobs: 2,
    sanitation: 35,
    radius: 6,
    produces: { adubo: 3.5 },
    energySupply: 8,
    cleanEnergy: true,
    beauty: -2,
    upgradable: true,
    desc: 'Trata resíduos orgânicos, protege o rio e produz adubo natural.'
  },

  // === MORADIAS ===
  chale: {
    id: 'chale',
    name: 'Chalé de Madeira',
    category: 'moradias',
    icon: '🏡',
    cost: 130,
    upkeep: 0,
    housing: 4,
    comfort: 92,
    waterUse: 2,
    energyUse: 2,
    beauty: 6,
    needsRoad: true,
    upgradable: true,
    desc: 'Lar aconchegante para 4 moradores. Alto conforto e silêncio rural.'
  },
  sitio: {
    id: 'sitio',
    name: 'Casa de Sítio',
    category: 'moradias',
    icon: '🏠',
    cost: 220,
    upkeep: 0,
    housing: 7,
    comfort: 86,
    waterUse: 4,
    energyUse: 3,
    beauty: 5,
    needsRoad: true,
    upgradable: true,
    produces: { hortalicas: 0.7 },
    desc: 'Casa ampla com quintal produtivo para 7 moradores.'
  },
  vila_pedra: {
    id: 'vila_pedra',
    name: 'Vila de Pedra',
    category: 'moradias',
    icon: '🏘️',
    cost: 320,
    upkeep: 2,
    housing: 11,
    comfort: 78,
    waterUse: 6,
    energyUse: 5,
    beauty: 3,
    needsRoad: true,
    upgradable: true,
    desc: 'Conjunto serrano acolhedor para 11 moradores perto da praça.'
  },
  pousada: {
    id: 'pousada',
    name: 'Pousada da Serra',
    category: 'moradias',
    icon: '🛎️',
    cost: 360,
    upkeep: 8,
    jobs: 3,
    tourism: true,
    lightSource: true,
    waterUse: 5,
    energyUse: 5,
    beauty: 10,
    needsRoad: true,
    upgradable: true,
    desc: 'Hospeda viajantes que vêm admirar o vale. Gera renda proporcional à beleza e IQV.'
  },

  // === PLANTAÇÕES ===
  horta: {
    id: 'horta',
    name: 'Horta Agroecológica',
    category: 'lavouras',
    icon: '🥬',
    cost: 95,
    upkeep: 2,
    jobs: 2,
    isFarm: true,
    waterUse: 3,
    produces: { hortalicas: 4.5 },
    fertilizerBonus: true,
    beauty: 6,
    needsRoad: true,
    upgradable: true,
    desc: 'Verduras e legumes frescos sem agrotóxicos. Rende mais em solo fértil.'
  },
  lavoura_graos: {
    id: 'lavoura_graos',
    name: 'Campo de Milho e Trigo',
    category: 'lavouras',
    icon: '🌾',
    cost: 110,
    upkeep: 2,
    jobs: 2,
    isFarm: true,
    waterUse: 3,
    produces: { graos: 5.5 },
    fertilizerBonus: true,
    beauty: 5,
    needsRoad: true,
    upgradable: true,
    desc: 'Grãos essenciais para o moinho, padaria e nutrição da vila.'
  },
  pomar: {
    id: 'pomar',
    name: 'Pomar da Serra',
    category: 'lavouras',
    icon: '🍎',
    cost: 150,
    upkeep: 2,
    jobs: 2,
    isFarm: true,
    waterUse: 3,
    produces: { frutas: 4.2 },
    highlandBonus: true,
    beauty: 12,
    ecology: 6,
    needsRoad: true,
    upgradable: true,
    desc: 'Árvores frutíferas floridas na primavera. Embeleza o vale e atrai pássaros.'
  },
  vinhedo: {
    id: 'vinhedo',
    name: 'Vinhedo & Parreiral',
    category: 'lavouras',
    icon: '🍇',
    cost: 175,
    upkeep: 3,
    jobs: 2,
    isFarm: true,
    waterUse: 3,
    produces: { uvas: 3.8 },
    highlandBonus: true,
    beauty: 13,
    needsRoad: true,
    upgradable: true,
    desc: 'Parreiras nas encostas ensolaradas. Uvas frescas para a feira e alto charme rural.'
  },
  cafezal: {
    id: 'cafezal',
    name: 'Cafezal de Encosta',
    category: 'lavouras',
    icon: '☕',
    cost: 185,
    upkeep: 3,
    jobs: 3,
    isFarm: true,
    waterUse: 3,
    produces: { cafe: 3.4 },
    highlandBonus: true,
    beauty: 9,
    needsRoad: true,
    upgradable: true,
    desc: 'Café especial de altitude. Rende +40% nas encostas e abastece a Torrefação.'
  },
  campo_girassol: {
    id: 'campo_girassol',
    name: 'Campo de Girassóis',
    category: 'lavouras',
    icon: '🌻',
    cost: 105,
    upkeep: 1,
    jobs: 1,
    isFarm: true,
    radius: 3,
    waterUse: 2,
    produces: { graos: 2.2, mel: 0.8 },
    beauty: 16,
    ecology: 7,
    needsRoad: true,
    desc: 'Mar dourado de flores! Embeleza muito a paisagem e ajuda abelhas e lavouras.'
  },
  estufa: {
    id: 'estufa',
    name: 'Estufa de Inverno',
    category: 'lavouras',
    icon: '🪴',
    cost: 260,
    upkeep: 6,
    jobs: 2,
    isFarm: true,
    allSeason: true,
    waterUse: 4,
    energyUse: 4,
    produces: { hortalicas: 4.0, frutas: 1.8 },
    beauty: 4,
    needsRoad: true,
    upgradable: true,
    desc: 'Garante colheitas frescas mesmo nos dias gelados de inverno.'
  },
  apiario: {
    id: 'apiario',
    name: 'Apiário & Flores',
    category: 'lavouras',
    icon: '🐝',
    cost: 135,
    upkeep: 1,
    jobs: 1,
    isFarm: true,
    radius: 3,
    produces: { mel: 2.4 },
    beauty: 9,
    ecology: 8,
    upgradable: true,
    desc: 'Produz mel puro e aumenta em +25% a colheita das plantações vizinhas.'
  },

  // === ANIMAIS ===
  galinheiro: {
    id: 'galinheiro',
    name: 'Galinheiro Caipira',
    category: 'animais',
    icon: '🐓',
    cost: 115,
    upkeep: 2,
    jobs: 2,
    isLivestock: true,
    animalType: 'chicken',
    waterUse: 2,
    consumes: { graos: 0.8 },
    produces: { ovos: 4.0, adubo: 0.8 },
    beauty: 2,
    needsRoad: true,
    upgradable: true,
    desc: 'Galinhas criadas soltas no quintal. Produzem ovos frescos e adubo.'
  },
  pasto_vacas: {
    id: 'pasto_vacas',
    name: 'Pasto de Vacas',
    category: 'animais',
    icon: '🐄',
    cost: 190,
    upkeep: 3,
    jobs: 2,
    isLivestock: true,
    animalType: 'cow',
    waterUse: 4,
    consumes: { graos: 1.2 },
    produces: { leite: 4.4, adubo: 1.6 },
    beauty: 5,
    needsRoad: true,
    upgradable: true,
    desc: 'Vacas leiteiras em pasto aberto. Abastece a queijaria e as famílias.'
  },
  aprisco: {
    id: 'aprisco',
    name: 'Aprisco de Ovelhas',
    category: 'animais',
    icon: '🐑',
    cost: 175,
    upkeep: 3,
    jobs: 2,
    isLivestock: true,
    animalType: 'sheep',
    waterUse: 3,
    highlandBonus: true,
    produces: { la: 3.0, leite: 1.4 },
    beauty: 7,
    needsRoad: true,
    upgradable: true,
    desc: 'Ovelhas nas colinas serranas. Produzem lã artesanal e leite.'
  },
  cabras: {
    id: 'cabras',
    name: 'Capril Serrano',
    category: 'animais',
    icon: '🐐',
    cost: 165,
    upkeep: 2,
    jobs: 2,
    isLivestock: true,
    animalType: 'goat',
    waterUse: 2,
    highlandBonus: true,
    produces: { leite: 3.2, queijo: 0.9 },
    beauty: 6,
    needsRoad: true,
    upgradable: true,
    desc: 'Cabras dóceis nas encostas altas. Produzem leite rico e queijo fresco.'
  },
  haras: {
    id: 'haras',
    name: 'Pasto de Cavalos',
    category: 'animais',
    icon: '🐎',
    cost: 225,
    upkeep: 4,
    jobs: 2,
    isLivestock: true,
    animalType: 'horse',
    waterUse: 3,
    community: 12,
    tourism: true,
    beauty: 14,
    radius: 5,
    needsRoad: true,
    desc: 'Cavalos livres no prado! Encanta famílias e visitantes e valoriza passeios na serra.'
  },
  piscicultura: {
    id: 'piscicultura',
    name: 'Tanque de Peixes',
    category: 'animais',
    icon: '🐟',
    cost: 165,
    upkeep: 3,
    jobs: 2,
    isLivestock: true,
    nearWater: true,
    produces: { peixe: 3.6 },
    beauty: 6,
    needsRoad: true,
    upgradable: true,
    desc: 'Criação sustentável de trutas e tilápias junto às águas limpas do rio.'
  },

  // === OFICINAS & FEIRA ===
  moinho: {
    id: 'moinho',
    name: 'Moinho & Padaria',
    category: 'artesanal',
    icon: '🍞',
    cost: 220,
    upkeep: 5,
    jobs: 3,
    isCraft: true,
    energyUse: 3,
    waterUse: 2,
    consumes: { graos: 2.5 },
    produces: { pao: 4.5 },
    beauty: 8,
    radius: 4,
    needsRoad: true,
    upgradable: true,
    desc: 'Transforma grãos em pão artesanal quentinho. Eleva muito a nutrição!'
  },
  queijaria: {
    id: 'queijaria',
    name: 'Queijaria da Serra',
    category: 'artesanal',
    icon: '🧀',
    cost: 250,
    upkeep: 6,
    jobs: 3,
    isCraft: true,
    energyUse: 3,
    waterUse: 3,
    consumes: { leite: 2.6 },
    produces: { queijo: 3.8 },
    beauty: 7,
    needsRoad: true,
    upgradable: true,
    desc: 'Produz queijos artesanais premiados. Alto valor na feira e ótimo alimento.'
  },
  tecelagem: {
    id: 'tecelagem',
    name: 'Oficina de Tecelagem',
    category: 'artesanal',
    icon: '🧣',
    cost: 240,
    upkeep: 5,
    jobs: 3,
    isCraft: true,
    energyUse: 2,
    consumes: { la: 2.2 },
    produces: { mantas: 2.6 },
    community: 8,
    beauty: 8,
    needsRoad: true,
    upgradable: true,
    desc: 'Tece mantas quentinhas de lã serrana. Excelente renda e aconchego no inverno!'
  },
  cafeteria: {
    id: 'cafeteria',
    name: 'Torrefação & Café',
    category: 'artesanal',
    icon: '🫖',
    cost: 235,
    upkeep: 5,
    jobs: 2,
    isCraft: true,
    lightSource: true,
    energyUse: 2,
    waterUse: 2,
    consumes: { cafe: 2.0 },
    produces: { cafe_torr: 2.4 },
    community: 14,
    radius: 5,
    beauty: 10,
    needsRoad: true,
    upgradable: true,
    desc: 'Torra o café das encostas e serve um cafezinho fresco aos vizinhos.'
  },
  armazem: {
    id: 'armazem',
    name: 'Paiol Comunitário',
    category: 'artesanal',
    icon: '🏚️',
    cost: 150,
    upkeep: 3,
    jobs: 1,
    storageBonus: 180,
    beauty: 2,
    needsRoad: true,
    upgradable: true,
    desc: 'Amplia o estoque de alimentos para a comunidade passar o inverno tranquila.'
  },
  feira: {
    id: 'feira',
    name: 'Feira & Cooperativa',
    category: 'artesanal',
    icon: '🧺',
    cost: 230,
    upkeep: 5,
    jobs: 3,
    isMarket: true,
    lightSource: true,
    radius: 6,
    community: 14,
    beauty: 9,
    needsRoad: true,
    upgradable: true,
    desc: 'Distribui alimentos variados aos vizinhos e vende excedentes para o fundo comum.'
  },

  // === COMUNIDADE & NATUREZA ===
  praca: {
    id: 'praca',
    name: 'Praça com Coreto',
    category: 'comunidade',
    icon: '⛲',
    cost: 160,
    upkeep: 4,
    lightSource: true,
    community: 26,
    radius: 6,
    beauty: 18,
    ecology: 4,
    needsRoad: true,
    desc: 'Coração da vila: música no coreto, bancos à sombra e encontros ao pôr do sol.'
  },
  escola: {
    id: 'escola',
    name: 'Escola Rural',
    category: 'comunidade',
    icon: '🏫',
    cost: 290,
    upkeep: 10,
    jobs: 4,
    education: 32,
    community: 16,
    waterUse: 3,
    energyUse: 3,
    radius: 7,
    beauty: 10,
    needsRoad: true,
    upgradable: true,
    desc: 'Ensino de qualidade e agroecologia. Eleva cultura e eficiência das lavouras.'
  },
  posto_saude: {
    id: 'posto_saude',
    name: 'Posto de Saúde',
    category: 'comunidade',
    icon: '🏥',
    cost: 300,
    upkeep: 11,
    jobs: 4,
    health: 36,
    waterUse: 3,
    energyUse: 4,
    radius: 7,
    beauty: 6,
    needsRoad: true,
    upgradable: true,
    desc: 'Cuidado próximo para todas as famílias. Essencial para a qualidade de vida.'
  },
  biblioteca: {
    id: 'biblioteca',
    name: 'Casa de Cultura',
    category: 'comunidade',
    icon: '📚',
    cost: 240,
    upkeep: 7,
    jobs: 2,
    lightSource: true,
    community: 24,
    education: 18,
    waterUse: 2,
    energyUse: 2,
    radius: 6,
    beauty: 12,
    needsRoad: true,
    upgradable: true,
    desc: 'Biblioteca, cinema comunitário e ateliê de artesanato rural.'
  },
  anfiteatro: {
    id: 'anfiteatro',
    name: 'Anfiteatro da Serra',
    category: 'comunidade',
    icon: '🎭',
    cost: 280,
    upkeep: 6,
    jobs: 2,
    lightSource: true,
    community: 32,
    radius: 7,
    beauty: 18,
    needsRoad: true,
    desc: 'Palco de pedra ao ar livre para música caipira, teatro e festas das estações.'
  },
  mirante: {
    id: 'mirante',
    name: 'Mirante da Serra',
    category: 'comunidade',
    icon: '🏔️',
    cost: 145,
    upkeep: 2,
    highlandBonus: true,
    community: 12,
    tourism: true,
    beauty: 22,
    ecology: 5,
    radius: 6,
    desc: 'Deck de madeira voltado para as montanhas. Traz paz e encanta visitantes.'
  },
  reflorestamento: {
    id: 'reflorestamento',
    name: 'Bosque Nativo',
    category: 'comunidade',
    icon: '🌲',
    cost: 35,
    upkeep: 0,
    isForestPlant: true,
    beauty: 10,
    ecology: 12,
    desc: 'Planta araucárias e ipês nativos. Protege nascentes e restaura a paisagem.'
  }
};

export const MILESTONES = [
  {
    level: 1,
    title: 'Pouso na Serra',
    subtitle: 'Primeiras famílias chegando ao vale',
    req: { pop: 0, qol: 0, foods: 0 }
  },
  {
    level: 2,
    title: 'Vila Acolhedora',
    subtitle: '14+ moradores, IQV ≥ 62 e 3+ tipos de alimento',
    req: { pop: 14, qol: 62, foods: 3 },
    reward: 350
  },
  {
    level: 3,
    title: 'Comunidade Próspera',
    subtitle: '28+ moradores, IQV ≥ 74, 5+ alimentos e Escola ou Saúde',
    req: { pop: 28, qol: 74, foods: 5, civic: 1 },
    reward: 550
  },
  {
    level: 4,
    title: 'Vale Sustentável',
    subtitle: '42+ moradores, IQV ≥ 82, 6+ alimentos e 100% energia limpa',
    req: { pop: 42, qol: 82, foods: 6, clean: true },
    reward: 800
  },
  {
    level: 5,
    title: 'Santuário do Bem Viver',
    subtitle: '55+ moradores, IQV ≥ 90 e todos os 7 pilares ≥ 78!',
    req: { pop: 55, qol: 90, foods: 7, minPillar: 78 },
    reward: 1200
  }
];

export const COMMUNITY_EVENTS = [
  {
    id: 'festa_colheita',
    title: 'Festa da Colheita na Praça',
    icon: '🎻',
    desc: 'Os moradores querem organizar uma noite de viola, broa de milho e partilha na praça. Isso fortalece muito os laços comunitários.',
    choices: [
      { label: 'Apoiar com o fundo comum (-140 🪙)', cost: 140, effect: { moraleBoost: 14 }, msg: 'A praça ficou iluminada e cheia de música! Todos estão radiantes.' },
      { label: 'Fazer um encontro simples (Grátis)', cost: 0, effect: { moraleBoost: 5 }, msg: 'Foi um encontro singelo e gostoso ao redor da fogueira.' }
    ]
  },
  {
    id: 'sementes_crioulas',
    title: 'Feira de Sementes Crioulas',
    icon: '🌱',
    desc: 'Agricultores de um vale vizinho vieram trocar sementes antigas e resistentes ao frio da serra.',
    choices: [
      { label: 'Investir no banco de sementes (-120 🪙)', cost: 120, effect: { cropBuffDays: 18, addFood: { hortalicas: 18, graos: 18 } }, msg: 'As lavouras ganharam vigor extra pelos próximos 18 dias!' },
      { label: 'Trocar apenas mudas excedentes (Grátis)', cost: 0, effect: { addFood: { frutas: 10 } }, msg: 'Ganhamos mudas de frutas da serra para o estoque.' }
    ]
  },
  {
    id: 'mutirao_nascente',
    title: 'Mutirão das Nascentes',
    icon: '💧',
    desc: 'As crianças da comunidade propuseram um sábado de plantio de mudas nativas e limpeza das margens do rio.',
    choices: [
      { label: 'Fornecer mudas e lanche (-100 🪙)', cost: 100, effect: { plantTrees: 6, moraleBoost: 10 }, msg: 'Seis novos bosques nativos brotaram nas encostas!' },
      { label: 'Agradecer e adiar para outra estação', cost: 0, effect: { moraleBoost: -3 }, msg: 'A turma guardou a ideia para o próximo ciclo.' }
    ]
  },
  {
    id: 'proposta_mineracao',
    title: 'Oferta de Pedreira Industrial',
    icon: '⛰️',
    desc: 'Uma empresa externa ofereceu 650 🪙 para abrir uma pedreira na encosta do vale. Traz dinheiro rápido, mas prejudica o sossego e a paisagem.',
    choices: [
      { label: 'Recusar e proteger a serra (+Bem-Estar)', cost: 0, effect: { moraleBoost: 12, ecoBonus: 8 }, msg: 'A comunidade aplaudiu! O vale escolheu a paz das montanhas.' },
      { label: 'Aceitar o contrato (+650 🪙, -Qualidade)', cost: -650, effect: { moraleBoost: -18, ecoBonus: -14 }, msg: 'O caixa cresceu, mas o barulho nas montanhas entristeceu os moradores.' }
    ]
  },
  {
    id: 'oficina_queijos',
    title: 'Mestra Queijeira Visitante',
    icon: '🧀',
    desc: 'Uma artesã renomada da serra passou pelo vale e ofereceu uma oficina sobre maturação de queijos e pães de fermentação natural.',
    choices: [
      { label: 'Promover a oficina comunitária (-130 🪙)', cost: 130, effect: { addFood: { queijo: 14, pao: 16 }, moraleBoost: 9 }, msg: 'O cheiro de pão e queijo curado tomou conta do vilarejo!' },
      { label: 'Apenas convidá-la para um café (Grátis)', cost: 0, effect: { moraleBoost: 4 }, msg: 'Uma boa prosa na varanda trouxe ótimas ideias.' }
    ]
  },
  {
    id: 'coro_criancas',
    title: 'Festival de Música na Serra',
    icon: '🎶',
    desc: 'Músicos e crianças da escola querem montar uma roda de violão e coro ao pôr do sol para celebrar a estação.',
    choices: [
      { label: 'Preparar lanches e lanternas (-110 🪙)', cost: 110, effect: { moraleBoost: 12, addFood: { uvas: 10, mel: 6 } }, msg: 'A música ecoou pelo vale inteiro ao entardecer!' },
      { label: 'Fazer um ensaio aberto (Grátis)', cost: 0, effect: { moraleBoost: 5 }, msg: 'Os vizinhos adoraram ouvir as canções da varanda.' }
    ]
  },
  {
    id: 'revista_ecologica',
    title: 'Reportagem sobre o Bem Viver',
    icon: '📰',
    desc: 'Uma revista de vida sustentável quer visitar a vila para contar como vocês equilibram roça, animais e floresta.',
    choices: [
      { label: 'Receber com café e queijos da casa (-80 🪙)', cost: 80, effect: { moraleBoost: 10, moneyBonus: 260 }, msg: 'A matéria foi um sucesso e trouxe novos apoiadores (+260 🪙)!' },
      { label: 'Manter a rotina discreta e sossegada', cost: 0, effect: { ecoBonus: 5, moraleBoost: 4 }, msg: 'O vale preservou seu ritmo tranquilo e íntimo.' }
    ]
  },
  {
    id: 'geada_serrana',
    title: 'Noite de Geada na Serra',
    icon: '🧣',
    desc: 'Uma frente fria inesperada desceu das montanhas. A comunidade pode se unir para proteger as hortas e aquecer os idosos.',
    choices: [
      { label: 'Distribuir cobertores e cobrir canteiros (-120 🪙)', cost: 120, effect: { moraleBoost: 10, cropBuffDays: 8 }, msg: 'O cuidado mútuo aqueceu todos os lares e salvou as hortas!' },
      { label: 'Cada família se vira com o que tem', cost: 0, effect: { moraleBoost: -6 }, msg: 'O frio castigou um pouco as hortas abertas.' }
    ]
  }
];

export const FAMILY_NAMES = [
  'Oliveira', 'Nogueira', 'Azevedo', 'Siqueira', 'Mendes', 'Carvalho',
  'Pereira', 'Figueiredo', 'Ribeiro', 'Teixeira', 'Camargo', 'Duarte',
  'Lacerda', 'Bastos', 'Guimarães', 'Cavalcanti', 'Santana', 'Rocha',
  'Moreira', 'Almeida', 'Borges', 'Rezende', 'Vianna', 'Furtado'
];

export const CITIZEN_THOUGHTS = {
  happy: [
    'Que paz ouvir os pássaros e o barulho do rio de manhã.',
    'A comida da feira está fresquinha e cheia de sabor!',
    'Adoro encontrar os vizinhos no coreto no fim da tarde.',
    'O ar puro das montanhas renova a energia da família.',
    'Ver as crianças crescendo perto da natureza não tem preço.',
    'O cheirinho de pão fresco e café torrado abraça a vila inteira!'
  ],
  ok: [
    'A vida aqui é boa, mas um pouco mais de variedade na feira seria ótimo.',
    'Seria bom ter uma praça ou casa de cultura mais perto.',
    'O trabalho na roça rende melhor com água e energia estáveis.'
  ],
  unhappy: [
    'Falta água limpa ou energia elétrica chegando em casa.',
    'Estamos precisando de mais alimentos variados no estoque.',
    'A estrada ou os serviços básicos ainda não alcançam nosso lar.',
    'A paisagem perdeu muitas árvores — precisamos reflorestar!'
  ]
};

/* ============================================================================
   COMBINAÇÕES DE VIZINHANÇA / AGROECOLOGIA NO MAPA (Distância Chebyshev: max(|dx|,|dy|))
   ============================================================================ */

export const MAX_POSITIVE_SYNERGY = 0.5;

export const NEIGHBOR_SYNERGY_RULES = [
  {
    id: 'polinizacao',
    name: 'Polinização',
    radius: 3,
    sources: ['apiario', 'campo_girassol'],
    targets: ['horta', 'pomar', 'vinhedo', 'cafezal'],
    bonus: 0.25,
    effect: 'crop',
    shortLabel: '+25% polinização'
  },
  {
    id: 'adubacao_organica',
    name: 'Adubação Orgânica',
    radius: 2,
    sources: ['biodigestor', 'galinheiro', 'pasto_vacas', 'aprisco'],
    targets: ['horta', 'lavoura_graos', 'pomar', 'estufa'],
    bonus: 0.20,
    effect: 'crop',
    shortLabel: '+20% adubo'
  },
  {
    id: 'abrigo_mata',
    name: 'Abrigo de Mata',
    radius: 2,
    sources: ['bosque_nativo'],
    targetCategory: 'lavouras',
    bonus: 0.10,
    effect: 'crop',
    coldProtection: true,
    dedupeTerrainTypes: ['bosque_nativo'],
    shortLabel: '+10% abrigo de mata'
  },
  {
    id: 'cadeia_moinho',
    name: 'Cadeia Curta',
    radius: 3,
    sources: ['lavoura_graos'],
    targets: ['moinho'],
    bonus: 0.20,
    effect: 'production',
    shortLabel: '+20% cadeia curta'
  },
  {
    id: 'cadeia_queijaria',
    name: 'Cadeia Curta',
    radius: 3,
    sources: ['pasto_vacas', 'aprisco', 'cabras'],
    targets: ['queijaria'],
    bonus: 0.20,
    effect: 'production',
    shortLabel: '+20% cadeia curta'
  },
  {
    id: 'cadeia_tecelagem',
    name: 'Cadeia Curta',
    radius: 3,
    sources: ['aprisco'],
    targets: ['tecelagem'],
    bonus: 0.20,
    effect: 'production',
    shortLabel: '+20% cadeia curta'
  },
  {
    id: 'cadeia_cafe',
    name: 'Cadeia Curta',
    radius: 3,
    sources: ['cafezal'],
    targets: ['cafeteria'],
    bonus: 0.20,
    effect: 'production',
    shortLabel: '+20% cadeia curta'
  },
  {
    id: 'ponto_encontro',
    name: 'Ponto de Encontro',
    radius: 2,
    sources: ['cafeteria', 'feira', 'biblioteca'],
    targets: ['praca'],
    bonus: 0.15,
    effect: 'community',
    shortLabel: '+15% encontro'
  },
  {
    id: 'paisagem_encantadora',
    name: 'Paisagem Encantadora',
    radius: 3,
    sources: ['mirante', 'haras', 'campo_girassol', 'bosque_nativo', 'rio'],
    targets: ['pousada'],
    bonus: 0.25,
    effect: 'tourism',
    dedupeTerrainTypes: ['bosque_nativo', 'rio'],
    shortLabel: '+25% paisagem'
  }
];

export const NEIGHBOR_FRICTION_RULES = {
  odorRural: {
    id: 'odor_rural',
    name: 'Odor Rural',
    radius: 2,
    sources: ['pasto_vacas', 'galinheiro', 'biodigestor'],
    targets: ['chale', 'sitio', 'vila_pedra', 'pousada'],
    penalty: 0.15,
    mitigatedPenalty: 0.07,
    effect: 'comfort',
    shortLabel: '-15% odor',
    mitigatedLabel: '-7% barreira verde'
  },
  mataCiliar: {
    id: 'mata_ciliar',
    name: 'Proteção da Beira do Rio',
    radius: 1,
    sources: ['rio'],
    targets: ['pasto_vacas', 'biodigestor'],
    penalty: 0.10,
    effect: 'health',
    dedupeTerrainTypes: ['rio'],
    shortLabel: '-10% beira do rio'
  }
};

export const NEIGHBOR_RULES = {
  maxPositiveBonus: MAX_POSITIVE_SYNERGY,
  synergies: NEIGHBOR_SYNERGY_RULES,
  frictions: NEIGHBOR_FRICTION_RULES
};
