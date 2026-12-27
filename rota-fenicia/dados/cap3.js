// Dados históricos, econômicos e narrativos — Capítulo 3 (300 – 265 a.C.)
// Protagonista: Arishat Zakar (O Auge em Cartago e a Véspera da Primeira Guerra Púnica)

export const STORAGE_KEY = 'rota_fenicia_cap3_v1';

export const PORTS = {
  cartago: {
    id: 'cartago',
    nome: 'Cartago',
    regiao: 'Norte da África (Porto Duplo)',
    x: 175,
    y: 360,
    desc: 'Auge do Porto Duplo (Cothon): centro de tinta púrpura, azeite e vidro refinado, faminto por papiro, trigo e ferro.',
    compra: ['purpura', 'azeite', 'vidro_refinado']
  },
  siracusa: {
    id: 'siracusa',
    nome: 'Siracusa',
    regiao: 'Sicília',
    x: 345,
    y: 270,
    desc: 'Rica cidade siciliana de vinho e cerâmica fina, ponto de tensão crescente entre Cartago e Roma.',
    compra: ['vinho', 'ceramica']
  },
  ostia: {
    id: 'ostia',
    nome: 'Óstia',
    regiao: 'Porto de Roma (Itália)',
    x: 275,
    y: 120,
    desc: 'Porto comercial de Roma em rápida ascensão: exporta ferro e sal, e compra azeite, vinho e púrpura.',
    compra: ['ferro', 'sal']
  },
  atenas: {
    id: 'atenas',
    nome: 'Atenas',
    regiao: 'Grécia (Pireu)',
    x: 645,
    y: 215,
    desc: 'Porto do Pireu: produz azeite fino, cerâmica e prata. Pela lei ateniense, mulheres precisam de um representante local para contratos públicos.',
    compra: ['azeite_fino', 'ceramica', 'prata']
  },
  alexandria: {
    id: 'alexandria',
    nome: 'Alexandria',
    regiao: 'Egito Helenístico',
    x: 845,
    y: 445,
    desc: 'Metrópole do Farol e da Biblioteca: trigo abundante e papiro barato. Aqui mulheres assinam contratos livremente com o próprio selo.',
    compra: ['trigo', 'papiro']
  }
};

export const PRODUCTS = {
  purpura:        { nome: 'Tinta Púrpura',  emoji: '🟣', compra: { cartago: 4 },              venda: { alexandria: 8, ostia: 7, atenas: 7, siracusa: 6, cartago: 4 } },
  azeite:         { nome: 'Azeite Púnico',  emoji: '🫒', compra: { cartago: 2 },              venda: { ostia: 5, alexandria: 5, siracusa: 4, atenas: 4, cartago: 2 } },
  vidro_refinado: { nome: 'Vidro Refinado', emoji: '🫧', compra: { cartago: 3 },              venda: { atenas: 6, alexandria: 6, ostia: 6, siracusa: 5, cartago: 3 } },
  vinho:          { nome: 'Vinho Siciliano',emoji: '🍷', compra: { siracusa: 2 },             venda: { ostia: 5, alexandria: 5, cartago: 4, atenas: 4, siracusa: 2 } },
  ceramica:       { nome: 'Cerâmica Fina',  emoji: '🏺', compra: { siracusa: 3, atenas: 3 },  venda: { cartago: 6, ostia: 6, alexandria: 6, siracusa: 3, atenas: 3 } },
  ferro:          { nome: 'Ferro Romano',   emoji: '⚒️', compra: { ostia: 3 },                venda: { cartago: 7, alexandria: 7, atenas: 6, siracusa: 5, ostia: 3 } },
  sal:            { nome: 'Sal do Tirreno', emoji: '🧂', compra: { ostia: 2 },                venda: { cartago: 4, siracusa: 4, atenas: 4, alexandria: 4, ostia: 2 } },
  azeite_fino:    { nome: 'Azeite Fino',    emoji: '🫙', compra: { atenas: 4 },               venda: { cartago: 7, ostia: 7, alexandria: 7, siracusa: 6, atenas: 4 } },
  prata:          { nome: 'Prata Ática',    emoji: '⚪', compra: { atenas: 4 },               venda: { alexandria: 9, siracusa: 8, cartago: 8, ostia: 7, atenas: 4 } },
  trigo:          { nome: 'Trigo do Nilo',  emoji: '🌾', compra: { alexandria: 1 },           venda: { atenas: 5, cartago: 4, siracusa: 3, ostia: 3, alexandria: 1 } },
  papiro:         { nome: 'Rolos de Papiro',emoji: '📜', compra: { alexandria: 2 },           venda: { cartago: 6, atenas: 6, siracusa: 5, ostia: 5, alexandria: 2 } }
};

export const ROUTES = {
  'cartago-siracusa':    { dias: 3, risco: 'Baixo (Estreito da Sicília)', pts: [[175, 360], [260, 325], [345, 270]] },
  'cartago-ostia':       { dias: 5, risco: 'Médio (Mar Tirreno)',         pts: [[175, 360], [210, 240], [275, 120]] },
  'siracusa-ostia':      { dias: 4, risco: 'Médio (Sul da Itália)',       pts: [[345, 270], [315, 195], [275, 120]] },
  'cartago-atenas':      { dias: 8, risco: 'Alto (Mar Jônico)',           pts: [[175, 360], [415, 330], [545, 280], [645, 215]] },
  'siracusa-atenas':     { dias: 6, risco: 'Médio (Mar Jônico)',          pts: [[345, 270], [495, 265], [645, 215]] },
  'ostia-atenas':        { dias: 7, risco: 'Alto (Sul da Itália/Jônico)', pts: [[275, 120], [360, 245], [510, 260], [645, 215]] },
  'cartago-alexandria':  { dias: 9, risco: 'Alto (Costa / Creta)',        pts: [[175, 360], [430, 415], [650, 410], [845, 445]] },
  'siracusa-alexandria': { dias: 8, risco: 'Alto (Mar de Creta)',         pts: [[345, 270], [540, 345], [705, 390], [845, 445]] },
  'ostia-alexandria':    { dias: 9, risco: 'Alto (Longa)',                pts: [[275, 120], [375, 275], [600, 365], [845, 445]] },
  'atenas-alexandria':   { dias: 6, risco: 'Médio (Mar de Creta)',        pts: [[645, 215], [745, 325], [845, 445]] }
};

export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];

export const BOATOS_POR_PORTO = {
  cartago: {
    char: 'hasdrubal',
    nome: 'Hasdrúbal (Almirante do Porto Duplo)',
    texto: 'Nossa Tinta Púrpura (4 siclos), Azeite (2 siclos) e Vidro Refinado (3 siclos) têm saída garantida em Óstia e Alexandria. Em troca, Cartago paga 7 siclos por Ferro, 6 por Papiro e 4 por Trigo!',
    resumo: 'Cartago vende Púrpura (4 siclos), Azeite (2 siclos) e Vidro Refinado (3 siclos). Paga 7 por Ferro, 6 por Papiro e 4 por Trigo.'
  },
  siracusa: {
    char: 'arishat',
    nome: 'Corretor de Siracusa',
    texto: 'Nosso Vinho Siciliano (2 siclos) rende 5 siclos em Óstia e Alexandria. E quando as rotas do leste abrirem, Siracusa paga 8 siclos pela Prata Ática e 5 pelos Rolos de Papiro!',
    resumo: 'Siracusa vende Vinho (2 siclos) e Cerâmica Fina (3 siclos). Paga 8 siclos por Prata Ática e 5 por Papiro.'
  },
  ostia: {
    char: 'quinto_fabio',
    nome: 'Quinto Fábio (Mercador Romano em Óstia)',
    texto: 'Roma constrói estradas e navios sem parar: nosso Ferro sai por 3 siclos e vale 7 em Cartago e Alexandria! Aqui pagamos 7 siclos por Púrpura e 5 por Azeite ou Vinho.',
    resumo: 'Óstia vende Ferro (3 siclos) e Sal (2 siclos). Paga 7 siclos por Púrpura e 5 por Azeite Púnico e Vinho.'
  },
  atenas: {
    char: 'nicias',
    nome: 'Nicias (Parceiro Comercial em Atenas)',
    texto: 'Atenas produz Prata Ática (4 siclos) que chega a valer 9 siclos em Alexandria e 8 em Cartago ou Siracusa! E pagamos 5 siclos pelo Trigo e 6 pelo Papiro do Egito.',
    resumo: 'Atenas vende Azeite Fino (4 siclos), Cerâmica (3 siclos) e Prata Ática (4 siclos). Paga 5 por Trigo e 6 por Papiro.'
  },
  alexandria: {
    char: 'demetrio',
    nome: 'Demétrio (Escriba da Biblioteca de Alexandria)',
    texto: 'O Nilo nos dá Trigo a 1 siclo e Papiro a 2 siclos — ouro puro em Atenas e Cartago! Aqui em Alexandria pagamos 9 siclos pela Prata Ática, 8 pela Púrpura e 7 pelo Ferro.',
    resumo: 'Alexandria vende Trigo (1 siclo) e Papiro (2 siclos). Paga 9 siclos por Prata Ática, 8 por Púrpura e 7 por Ferro.'
  }
};

export const MELHORIAS_INFO = [
  {
    id: 'porao',
    nome: 'Porão do Porto Duplo',
    custo: 14,
    atoMin: 1,
    emoji: '📦',
    muda: 'Aumenta o porão em +4 espaços para carregar mais trigo, papiro, ferro e suprimentos nas travessias longas.',
    historia: 'Os estaleiros do Cothon de Cartago padronizaram navios mercantes de grande calado.'
  },
  {
    id: 'casco',
    nome: 'Casco Reforçado do Cothon',
    custo: 16,
    atoMin: 1,
    emoji: '🛡️',
    muda: 'Corta pela metade todo dano sofrido em tempestades no Mar Jônico, ataques de piratas e manobras arriscadas.',
    historia: 'Pranchas duplas de cedro e pinho protegiam o casco contra rochas e abalroamentos.'
  },
  {
    id: 'velas',
    nome: 'Velas de Alto-Mar de Cartago',
    custo: 18,
    atoMin: 1,
    emoji: '⛵',
    muda: 'Diminui em 1 dia todas as viagens, gastando menos água e ativando bônus de velocidade nas vendas.',
    historia: 'Velas largas permitiam cruzar de Cartago a Alexandria em uma única estação favorável.'
  },
  {
    id: 'remos',
    nome: 'Remos de Escolta do Jônico',
    custo: 16,
    atoMin: 2,
    emoji: '🚣',
    muda: 'Anula atrasos de calmaria e permite vencer ventos contrários sem danificar o casco.',
    historia: 'Remadores treinados davam agilidade para escapar de piratas perto de Creta.'
  }
];

export const OFERTAS_ENCOMENDA = {
  cartago: {
    char: 'hasdrubal',
    nome: 'Hasdrúbal (Almirante do Porto Duplo)',
    texto: 'Preciso enviar 2 caixas de vidro refinado até Óstia para um tratado comercial com senadores romanos. Pago 6 siclos agora e mais 6 siclos se chegarem intactas.',
    enc: {
      id: 'vidro',
      origem: 'cartago',
      destino: 'ostia',
      produto: null,
      qtd: 0,
      bonus: 6,
      fragil: true,
      estado: 'intacto',
      descricao: 'Vidro Refinado até Óstia (2 espaços)'
    },
    adiantamento: 6
  },
  ostia: {
    char: 'quinto_fabio',
    nome: 'Quinto Fábio (Mercador Romano em Óstia)',
    texto: 'Os estaleiros de Cartago encomendaram 3 lotes de Ferro Romano. Leve-os até lá e receba 9 siclos de bônus extra na balança!',
    enc: {
      id: 'ferro_cartago',
      origem: 'ostia',
      destino: 'cartago',
      produto: 'ferro',
      qtd: 3,
      bonus: 9,
      descricao: 'Entregar 3 Ferros Romanos em Cartago'
    },
    adiantamento: 0
  },
  siracusa: {
    char: 'arishat',
    nome: 'Mercador de Siracusa',
    texto: 'As oficinas de Siracusa precisam de 2 lotes de Azeite Púnico vindos de Cartago. Traga-os aqui e pagaremos 6 siclos de bônus extra!',
    enc: {
      id: 'azeite_siracusa',
      origem: 'siracusa',
      destino: 'siracusa',
      produto: 'azeite',
      qtd: 2,
      bonus: 6,
      descricao: 'Entregar 2 Azeites Púnicos em Siracusa'
    },
    adiantamento: 0
  },
  atenas: {
    char: 'nicias',
    nome: 'Nicias (Parceiro Comercial em Atenas)',
    texto: 'Atenas precisa de 3 cargas de Trigo do Nilo vindas de Alexandria. Entregue aqui no Pireu e pagarei 9 siclos de bônus extra!',
    enc: {
      id: 'trigo_atenas',
      origem: 'atenas',
      destino: 'atenas',
      produto: 'trigo',
      qtd: 3,
      bonus: 9,
      descricao: 'Entregar 3 Trigos do Nilo em Atenas'
    },
    adiantamento: 0,
    atoMin: 2
  },
  alexandria: {
    char: 'demetrio',
    nome: 'Demétrio (Biblioteca de Alexandria)',
    texto: 'A Biblioteca busca pergaminhos e 2 carregamentos de Rolos de Papiro copiados para os arquivos de Cartago — leve 3 Rolos de Papiro até Cartago e receba 10 siclos de bônus!',
    enc: {
      id: 'papiro_biblioteca',
      origem: 'alexandria',
      destino: 'cartago',
      produto: 'papiro',
      qtd: 3,
      bonus: 10,
      descricao: 'Entregar 3 Rolos de Papiro em Cartago'
    },
    adiantamento: 0,
    atoMin: 2
  }
};

export const GLOSSARIO = [
  ['Porto Duplo (Cothon)', 'Famoso complexo portuário de Cartago com bacia externa mercante e bacia circular interna protegida para navios de guerra.'],
  ['Óstia', 'Porto marítimo na foz do rio Tibre que conectava Roma às rotas do Mediterrâneo.'],
  ['Pireu (Atenas)', 'Principal porto de Atenas. Na lei ateniense clássica, mulheres não podiam firmar grandes contratos públicos sem um representante masculino (kyrios).'],
  ['Alexandria', 'Metrópole fundada no Egito helenístico, célebre pelo Farol e pela Grande Biblioteca; sob leis egípcias e ptolomaicas, mulheres tinham ampla autonomia contratual.'],
  ['Primeira Guerra Púnica', 'Conflito iniciado em 264 a.C. entre Roma e Cartago pelo controle da Sicília e das rotas do Mediterrâneo.'],
  ['Siclo', 'Medida antiga de peso para prata na balança usada no comércio fenício e cartaginês.'],
  ['Mare Clausum', 'Período de inverno em que tempestades fechavam o mar para viagens comerciais seguras.']
];

export const LEGADOS = {
  frota: 'Arishat reforçou a frota mercante de Cartago para furar bloqueios. No Capítulo 4, Mago inicia as Guerras Púnicas com casco reforçado e maior velocidade.',
  alexandria: 'Arishat escondeu parte das reservas e cartas náuticas em Alexandria com aliados egípcios. No Capítulo 4, Mago começa com mais siclos de reserva e porto seguro no leste.',
  diplomacia: 'Arishat preservou pontes diplomáticas com famílias mercantes da Sicília e de Roma. No Capítulo 4, Mago começa com taxas menores em portos neutros e melhor reputação.'
};

export const HERANCAS_CAP2 = {
  conselho: {
    titulo: 'Herança de Hanon: Apoio do Conselho',
    resumo: 'Taxa portuária em Cartago reduzida em 1 siclo e +10 siclos iniciais; reputação inicial menor com gregos.'
  },
  kallisto: {
    titulo: 'Herança de Hanon: Casa Mista Cartago–Siracusa',
    resumo: 'Descontos e +2 de reputação inicial em Siracusa e Atenas; taxa portuária em Cartago +1 siclo.'
  },
  porto_duplo: {
    titulo: 'Herança de Hanon: Porto Duplo de Cartago',
    resumo: 'Começa com porão ampliado (+2 espaços) e reputação equilibrada em todos os portos.'
  }
};

export const CAPITULO_DATA = {
  id: 'cap3',
  numero: 3,
  mapRegion: 'completo',
  titulo: 'Rota Fenícia: Eras do Mediterrâneo',
  subtitulo: 'Capítulo 3 · 300 – 265 a.C.',
  mapaTitulo: '🗺️ Mapa Náutico · Mediterrâneo Completo (300 – 265 a.C.)',
  storageKey: STORAGE_KEY,
  protagonista: 'Arishat Zakar (Casa Zakar)',
  navio: 'Soberana de Cartago',
  anoInicial: 300,
  portoInicial: 'cartago',
  portosAto1: ['cartago', 'siracusa', 'ostia'],
  metaAto1Siclos: 45,
  ports: PORTS,
  products: PRODUCTS,
  routes: ROUTES,
  estacoes: ESTACOES,
  boatos: BOATOS_POR_PORTO,
  melhorias: MELHORIAS_INFO,
  ofertasEncomenda: OFERTAS_ENCOMENDA,
  glossario: GLOSSARIO,
  legados: LEGADOS,
  herancasCap2: HERANCAS_CAP2,
  dialogoInicial: [
    { char: 'hasdrubal', nome: 'Hasdrúbal (Almirante do Porto Duplo)', texto: 'O Porto Duplo de Cartago nunca viu tantos navios, Arishat Zakar. Mas Roma cresce rápido em Óstia e já olha para a Sicília.' },
    { char: 'quinto_fabio', nome: 'Quinto Fábio (Mercador de Óstia)', texto: 'Por enquanto somos parceiros comerciais, Arishat! Traga púrpura e azeite até Óstia e leve nosso ferro de volta.' },
    { char: 'arishat', nome: 'Arishat Zakar (Casa Zakar)', texto: 'Vamos aproveitar o auge de Cartago entre Siracusa e Óstia, acumular 45 siclos e abrir nossas rotas até Atenas e Alexandria!' }
  ],
  roloInicial: [
    {
      titulo: '300 a.C. · Cartago, Porto Duplo',
      texto: 'Arishat Zakar comanda a frota da família no auge de Cartago. Objetivo inicial: expandir o comércio com Siracusa e Óstia até acumular 45 siclos.'
    }
  ]
};
