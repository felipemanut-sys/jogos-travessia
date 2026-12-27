// Dados históricos, econômicos e narrativos — Capítulo 2 (580 – 540 a.C.)
// Protagonista: Hanon Zakar (tataraneto de Batnoam, em Cartago)

export const STORAGE_KEY = 'rota_fenicia_cap2_v1';

export const PORTS = {
  cartago: {
    id: 'cartago',
    nome: 'Cartago',
    regiao: 'Norte da África',
    x: 615,
    y: 420,
    desc: 'Potência fenícia no golfo de Túnis, famosa pela tinta púrpura, azeite e pelo grande porto comercial.',
    compra: ['purpura', 'azeite']
  },
  utica: {
    id: 'utica',
    nome: 'Útica',
    regiao: 'Golfo de Túnis',
    x: 565,
    y: 365,
    desc: 'Antiga cidade fenícia vizinha de Cartago, rota costeira segura rica em trigo e sal marinho.',
    compra: ['trigo', 'sal']
  },
  caere: {
    id: 'caere',
    nome: 'Caere',
    regiao: 'Etrúria (Itália)',
    x: 745,
    y: 155,
    desc: 'Próspera cidade etrusca aliada de Cartago, célebre pelo bronze trabalhado e pelos vinhedos.',
    compra: ['bronze', 'vinho']
  },
  siracusa: {
    id: 'siracusa',
    nome: 'Siracusa',
    regiao: 'Sicília (Colônia Grega)',
    x: 840,
    y: 365,
    desc: 'Rico porto grego na Sicília, produtor de cerâmica pintada e azeite fino — lar da mercadora Kallisto.',
    compra: ['ceramica', 'azeite_fino']
  },
  gadir: {
    id: 'gadir',
    nome: 'Gadir',
    regiao: 'Sul da Ibéria (Estreito)',
    x: 115,
    y: 355,
    desc: 'Entreposto fenício além do Estreito (atual Cádis), porta de saída da prata bruta e do estanho do Atlântico.',
    compra: ['prata_bruta', 'estanho']
  }
};

export const PRODUCTS = {
  purpura:     { nome: 'Tinta Púrpura',    emoji: '🟣', compra: { cartago: 4 },  venda: { caere: 7, gadir: 8, siracusa: 7, utica: 5, cartago: 4 } },
  azeite:      { nome: 'Azeite Púnico',    emoji: '🫒', compra: { cartago: 2 },  venda: { caere: 5, gadir: 5, siracusa: 4, utica: 3, cartago: 2 } },
  trigo:       { nome: 'Trigo de Útica',   emoji: '🌾', compra: { utica: 1 },    venda: { siracusa: 4, caere: 3, gadir: 3, cartago: 2, utica: 1 } },
  sal:         { nome: 'Sal Marinho',      emoji: '🧂', compra: { utica: 2 },    venda: { caere: 4, siracusa: 4, gadir: 4, cartago: 3, utica: 2 } },
  bronze:      { nome: 'Bronze Etrusco',   emoji: '🛡️', compra: { caere: 3 },    venda: { utica: 6, cartago: 6, siracusa: 5, gadir: 6, caere: 3 } },
  vinho:       { nome: 'Vinho Etrusco',    emoji: '🍷', compra: { caere: 3 },    venda: { cartago: 5, utica: 5, gadir: 6, siracusa: 4, caere: 3 } },
  ceramica:    { nome: 'Cerâmica Pintada', emoji: '🏺', compra: { siracusa: 3 }, venda: { utica: 6, gadir: 7, cartago: 6, caere: 5, siracusa: 3 } },
  azeite_fino: { nome: 'Azeite Fino',      emoji: '🫙', compra: { siracusa: 4 }, venda: { cartago: 7, caere: 7, gadir: 8, utica: 6, siracusa: 4 } },
  prata_bruta: { nome: 'Prata Bruta',      emoji: '⚪', compra: { gadir: 4 },    venda: { cartago: 9, siracusa: 8, caere: 7, utica: 7, gadir: 4 } },
  estanho:     { nome: 'Estanho Ibérico',  emoji: '⚙️', compra: { gadir: 3 },    venda: { cartago: 8, caere: 7, siracusa: 6, utica: 6, gadir: 3 } }
};

export const ROUTES = {
  'cartago-utica':    { dias: 2,  risco: 'Baixo (costa)',         pts: [[615, 420], [590, 392], [565, 365]] },
  'cartago-caere':    { dias: 6,  risco: 'Médio (Mar Tirreno)',   pts: [[615, 420], [655, 315], [690, 230], [745, 155]] },
  'utica-caere':      { dias: 6,  risco: 'Médio (Mar Tirreno)',   pts: [[565, 365], [625, 285], [685, 215], [745, 155]] },
  'cartago-siracusa': { dias: 4,  risco: 'Médio (Sicília)',       pts: [[615, 420], [730, 415], [840, 365]] },
  'utica-siracusa':   { dias: 5,  risco: 'Médio (Sicília)',       pts: [[565, 365], [710, 390], [840, 365]] },
  'caere-siracusa':   { dias: 5,  risco: 'Médio (Mar Tirreno)',   pts: [[745, 155], [775, 255], [840, 365]] },
  'cartago-gadir':    { dias: 9,  risco: 'Alto (Estreito)',       pts: [[615, 420], [455, 395], [290, 385], [115, 355]] },
  'utica-gadir':      { dias: 8,  risco: 'Alto (Estreito)',       pts: [[565, 365], [420, 372], [265, 375], [115, 355]] },
  'caere-gadir':      { dias: 9,  risco: 'Alto (Mar aberto)',     pts: [[745, 155], [510, 225], [310, 315], [115, 355]] },
  'siracusa-gadir':   { dias: 10, risco: 'Alto (Longa)',          pts: [[840, 365], [615, 435], [360, 405], [115, 355]] }
};

export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];

export const BOATOS_POR_PORTO = {
  cartago: {
    char: 'bomilcar',
    nome: 'Bomílcar (Conselho de Cartago)',
    texto: 'Nossa Tinta Púrpura (4 siclos) e o Azeite Púnico (2 siclos) têm enorme procura em Caere e em Gadir. Quando abrir a rota da Espanha, traga Prata Bruta e Estanho: Cartago paga até 9 e 8 siclos!',
    resumo: 'Cartago produz Púrpura (4 siclos) e Azeite (2 siclos). Paga 9 siclos por Prata Bruta e 8 siclos por Estanho vindos de Gadir.'
  },
  utica: {
    char: 'hanon',
    nome: 'Feitor de Útica',
    texto: 'Útica é o celeiro seguro ao lado de Cartago: vendemos Trigo por 1 siclo e Sal por 2 siclos. Pagamos 6 siclos pelo Bronze Etrusco de Caere e pela Cerâmica de Siracusa!',
    resumo: 'Útica vende Trigo (1 siclo) e Sal (2 siclos) e paga 6 siclos por Bronze Etrusco e Cerâmica Pintada.'
  },
  caere: {
    char: 'aruns',
    nome: 'Aruns (Artesão Etrusco de Caere)',
    texto: 'Os nobres etruscos adoram a Tinta Púrpura (7 siclos) e o Azeite de Cartago (5 siclos). Em troca, leve nosso Bronze Etrusco (3 siclos) para Útica ou Cartago e dobre seu capital!',
    resumo: 'Caere (Etrúria) vende Bronze Etrusco (3 siclos) e Vinho (3 siclos). Paga 7 siclos por Púrpura e 5 siclos por Azeite.'
  },
  siracusa: {
    char: 'kallisto',
    nome: 'Kallisto (Mercadora de Siracusa)',
    texto: 'Nossa Cerâmica Pintada (3 siclos) rende 7 siclos em Gadir e 6 em Cartago ou Útica. Aqui em Siracusa, pagamos 8 siclos pela Prata Bruta e 4 pelo Trigo de Útica!',
    resumo: 'Siracusa vende Cerâmica (3 siclos) e Azeite Fino (4 siclos). Paga 8 siclos por Prata Bruta e 4 siclos por Trigo.'
  },
  gadir: {
    char: 'mago_gadir',
    nome: 'Mago de Gadir (Feitor na Ibéria)',
    texto: 'A Prata Bruta (4 siclos) e o Estanho (3 siclos) saem baratos das minas ibéricas, mas aqui faltam luxos do centro do mar: pagamos 8 siclos por Púrpura e Azeite Fino, e 7 por Cerâmica!',
    resumo: 'Gadir (Espanha) vende Prata Bruta (4 siclos) e Estanho (3 siclos). Paga 8 siclos por Púrpura/Azeite Fino e 7 por Cerâmica.'
  }
};

export const MELHORIAS_INFO = [
  {
    id: 'porao',
    nome: 'Porão de Carga Oceânica',
    custo: 12,
    atoMin: 1,
    emoji: '📦',
    muda: 'Aumenta o espaço do barco de 10 para 14 espaços para transportar mais prata, estanho e água.',
    historia: 'Navios mercantes cartagineses tinham porões fundos para atravessar todo o Mediterrâneo Ocidental.'
  },
  {
    id: 'casco',
    nome: 'Casco Reforçado de Cartago',
    custo: 14,
    atoMin: 1,
    emoji: '🛡️',
    muda: 'Corta pela metade o dano sofrido em tempestades no Mar Tirreno, neblinas e manobras arriscadas.',
    historia: 'Estaleiros púnicos usavam encaixes de madeira numerados para dar firmeza contra grandes ondas.'
  },
  {
    id: 'velas',
    nome: 'Velas Largas do Tirreno',
    custo: 16,
    atoMin: 1,
    emoji: '⛵',
    muda: 'Reduz em 1 dia todas as travessias, economizando água e garantindo bônus de velocidade nas vendas.',
    historia: 'Velas bem ajustadas permitiam cruzar da Sicília à Ibéria antes da virada dos ventos de outono.'
  },
  {
    id: 'remos',
    nome: 'Remos de Travessia do Estreito',
    custo: 14,
    atoMin: 2,
    emoji: '🚣',
    muda: 'Anula atrasos de calmaria e permite vencer ventos contrários e correntes do Estreito sem dano ao casco.',
    historia: 'As correntes perto de Gadir exigiam remadores treinados para manobrar sem depender só do vento.'
  }
];

export const OFERTAS_ENCOMENDA = {
  cartago: {
    char: 'bomilcar',
    nome: 'Bomílcar (Conselho de Cartago)',
    texto: 'Precisamos enviar 2 caixas de ânforas de púrpura real até Caere para selar o pacto com os etruscos. Pago 5 siclos agora e mais 5 siclos se chegarem intactas.',
    enc: {
      id: 'vidro',
      origem: 'cartago',
      destino: 'caere',
      produto: null,
      qtd: 0,
      bonus: 5,
      fragil: true,
      estado: 'intacto',
      descricao: 'Ânforas de Púrpura até Caere (2 espaços)'
    },
    adiantamento: 5
  },
  utica: {
    char: 'hanon',
    nome: 'Feitor de Útica',
    texto: 'As oficinas de Útica precisam de 3 lotes de Bronze Etrusco vindos de Caere. Entregue aqui e receba 7 siclos de bônus extra!',
    enc: {
      id: 'bronze_utica',
      origem: 'utica',
      destino: 'utica',
      produto: 'bronze',
      qtd: 3,
      bonus: 7,
      descricao: 'Entregar 3 Bronzes Etruscos em Útica'
    },
    adiantamento: 0
  },
  caere: {
    char: 'aruns',
    nome: 'Aruns (Artesão Etrusco de Caere)',
    texto: 'Os templos etruscos encomendam 2 carregamentos de Azeite Fino de Siracusa. Traga-os até Caere e pagarei 8 siclos de bônus extra!',
    enc: {
      id: 'azeite_caere',
      origem: 'caere',
      destino: 'caere',
      produto: 'azeite_fino',
      qtd: 2,
      bonus: 8,
      descricao: 'Entregar 2 Azeites Finos em Caere'
    },
    adiantamento: 0,
    atoMin: 2
  },
  siracusa: {
    char: 'kallisto',
    nome: 'Kallisto (Mercadora de Siracusa)',
    texto: 'Os ourives de Siracusa precisam de 2 carregamentos de Prata Bruta de Gadir. Se trouxer para minha casa comercial, pago 10 siclos de bônus extra!',
    enc: {
      id: 'prata_kallisto',
      origem: 'siracusa',
      destino: 'siracusa',
      produto: 'prata_bruta',
      qtd: 2,
      bonus: 10,
      descricao: 'Entregar 2 Pratas Brutas em Siracusa'
    },
    adiantamento: 0,
    atoMin: 2
  },
  gadir: {
    char: 'mago_gadir',
    nome: 'Mago de Gadir (Feitor na Ibéria)',
    texto: 'Cartago aguarda 3 lingotes de Estanho Ibérico para suas fundições de bronze. Entregue em Cartago e receba 9 siclos de bônus extra!',
    enc: {
      id: 'estanho_cartago',
      origem: 'gadir',
      destino: 'cartago',
      produto: 'estanho',
      qtd: 3,
      bonus: 9,
      descricao: 'Entregar 3 Estanhos Ibéricos em Cartago'
    },
    adiantamento: 0,
    atoMin: 2
  }
};

export const GLOSSARIO = [
  ['Cartago', 'Qart-Hadasht ("Cidade Nova"), fundada por fenícios de Tiro no Norte da África e tornada potência naval do Mediterrâneo Ocidental.'],
  ['Gadir', 'Atual Cádis, no sul da Espanha. Entreposto fenício famoso pelo comércio de prata ibérica e estanho atlântico.'],
  ['Etrúria (Caere)', 'Região da Península Itálica cujas cidades-estado, ricas em bronze e ferro, mantinham forte aliança comercial com Cartago.'],
  ['Siracusa', 'Poderosa colônia grega na Sicília, ponto de encontro — e de rivalidade — entre mercadores gregos e cartagineses.'],
  ['Segredo de Rota', 'Cartago protegia rigorosamente os mapas e correntes até Gadir para evitar que navegadores rivais chegassem às minas de prata.'],
  ['Batalha de Alália', 'Confronto naval por volta de 540 a.C. em que cartagineses e etruscos uniram frotas contra colonos gregos no Mar Tirreno.'],
  ['Siclo', 'Medida antiga de peso para prata na balança usada no comércio fenício e púnico.'],
  ['Mare Clausum', 'Expressão em latim ("mar fechado") para o inverno, quando as tempestades fechavam as rotas marítimas.']
];

export const LEGADOS = {
  conselho: 'Hanon guardou o Segredo de Rota para o Conselho de Cartago e rompeu a parceria em Siracusa. No Capítulo 3, Arishat inicia com alta influência política em Cartago, mas menor reputação entre os portos gregos.',
  kallisto: 'Hanon casou-se com Kallisto e firmou uma casa mercantil mista entre Cartago e Siracusa. No Capítulo 3, Arishat começa com descontos e aliados gregos, mas paga uma taxa extra imposta pelo Conselho de Cartago.',
  porto_duplo: 'Hanon registrou as rotas no Rolo das Rotas e doou prata para erguer o porto duplo de Cartago. No Capítulo 3, Arishat inicia com um navio maior e reputação equilibrada por todo o Mediterrâneo.'
};

export const HERANCAS_CAP1 = {
  purpura: {
    titulo: 'Herança de Batnoam: Oficinas de Púrpura',
    resumo: 'Taxa portuária em Cartago reduzida em 1 siclo e +2 Tintas Púrpuras iniciais no porão.'
  },
  batedora: {
    titulo: 'Herança de Batnoam: Mapas e Prata',
    resumo: '+8 siclos iniciais e melhoria Casco Reforçado de Cartago já instalada.'
  },
  vizinhos: {
    titulo: 'Herança de Batnoam: Tripulação Leal',
    resumo: 'Desgaste no mar reduzido em 25% e +1 reputação inicial em Cartago.'
  }
};

export const CAPITULO_DATA = {
  id: 'cap2',
  numero: 2,
  mapRegion: 'ocidental',
  titulo: 'Rota Fenícia: Eras do Mediterrâneo',
  subtitulo: 'Capítulo 2 · 580 – 540 a.C.',
  mapaTitulo: '🗺️ Mapa Náutico · Mediterrâneo Ocidental (580 – 540 a.C.)',
  storageKey: STORAGE_KEY,
  protagonista: 'Hanon Zakar (Casa Zakar)',
  navio: 'Estrela de Cartago',
  anoInicial: 580,
  portoInicial: 'cartago',
  portosAto1: ['cartago', 'utica', 'caere'],
  metaAto1Siclos: 30,
  ports: PORTS,
  products: PRODUCTS,
  routes: ROUTES,
  estacoes: ESTACOES,
  boatos: BOATOS_POR_PORTO,
  melhorias: MELHORIAS_INFO,
  ofertasEncomenda: OFERTAS_ENCOMENDA,
  glossario: GLOSSARIO,
  legados: LEGADOS,
  herancasCap1: HERANCAS_CAP1,
  dialogoInicial: [
    { char: 'bomilcar', nome: 'Bomílcar (Conselho de Cartago)', texto: 'Dois séculos após sua tataravó Batnoam deixar Tiro, Cartago domina o oeste, Hanon Zakar. Mas os gregos avançam pela Sicília.' },
    { char: 'aruns', nome: 'Aruns (Emissário de Caere)', texto: 'As forjas etruscas em Caere esperam a púrpura e o azeite de Cartago. Nosso bronze renderá prata suficiente para equipar uma expedição longa.' },
    { char: 'hanon', nome: 'Hanon Zakar (Casa Zakar)', texto: 'Com o Rolo das Rotas de Batnoam a bordo, vamos consolidar nossa frota entre Cartago, Útica e Caere e juntar 30 siclos para abrir a Rota da Prata até Gadir!' }
  ],
  roloInicial: [
    {
      titulo: '580 a.C. · Cartago, Norte da África',
      texto: 'Hanon Zakar, tataraneto de Batnoam, assume a frota da família em Cartago. O objetivo é reunir 30 siclos para financiar a grande expedição até as minas de prata de Gadir.'
    }
  ]
};
