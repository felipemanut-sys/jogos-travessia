// Dados históricos, econômicos e narrativos — Capítulo 4 (210 – 146 a.C.)
// Protagonista: Mago Zakar (A Tempestade das Guerras Púnicas)

export const STORAGE_KEY = 'rota_fenicia_cap4_v1';

export const PORTS = {
  cartago: {
    id: 'cartago',
    nome: 'Cartago',
    regiao: 'Base Sitiada (Norte da África)',
    x: 420,
    y: 390,
    desc: 'Cartago sob pressão e bloqueio romano: produz restos de púrpura e artesanato fino, e paga valores altíssimos por trigo, ervas e ferro.',
    compra: ['purpura', 'artesanato']
  },
  utica: {
    id: 'utica',
    nome: 'Útica',
    regiao: 'Golfo de Túnis (Pressão Romana)',
    x: 365,
    y: 345,
    desc: 'Porto vizinho sob forte pressão de Roma: fornece azeite e sal, e paga bem por ferro, trigo e papiro com notícias.',
    compra: ['azeite', 'sal']
  },
  siracusa: {
    id: 'siracusa',
    nome: 'Siracusa',
    regiao: 'Sicília (Controle Romano)',
    x: 560,
    y: 290,
    desc: 'Porto sob domínio romano (alto risco e taxa pesada): vende vinho e ferro, e paga bem por púrpura e artesanato.',
    compra: ['vinho', 'ferro']
  },
  gadir: {
    id: 'gadir',
    nome: 'Gadir',
    regiao: 'Espanha (Rota de Refúgio)',
    x: 105,
    y: 315,
    desc: 'Antigo porto fenício no oeste: refúgio de prata e estanho, pagando muito bem por azeite e artesanato fino.',
    compra: ['prata', 'estanho']
  },
  alexandria: {
    id: 'alexandria',
    nome: 'Alexandria',
    regiao: 'Egito Neutro (Porto Seguro)',
    x: 875,
    y: 445,
    desc: 'Porto neutro e seguro no leste: oferece trigo abundante, ervas medicinais e papiro, pagando muito bem por prata e púrpura.',
    compra: ['trigo', 'ervas', 'papiro']
  }
};

export const PRODUCTS = {
  purpura:    { nome: 'Restos de Púrpura', emoji: '🟣', compra: { cartago: 4 },    venda: { alexandria: 9, siracusa: 8, gadir: 7, utica: 5, cartago: 4 } },
  artesanato: { nome: 'Artesanato Fino',   emoji: '🏺', compra: { cartago: 3 },    venda: { gadir: 7, siracusa: 7, alexandria: 6, utica: 5, cartago: 3 } },
  azeite:     { nome: 'Azeite Púnico',     emoji: '🫒', compra: { utica: 2 },      venda: { gadir: 6, alexandria: 5, siracusa: 4, cartago: 4, utica: 2 } },
  sal:        { nome: 'Sal Marinho',       emoji: '🧂', compra: { utica: 2 },      venda: { siracusa: 4, gadir: 4, alexandria: 4, cartago: 4, utica: 2 } },
  vinho:      { nome: 'Vinho Siciliano',   emoji: '🍷', compra: { siracusa: 3 },   venda: { cartago: 6, utica: 5, gadir: 6, alexandria: 5, siracusa: 3 } },
  ferro:      { nome: 'Ferro e Armas',     emoji: '⚒️', compra: { siracusa: 3 },   venda: { cartago: 9, utica: 7, alexandria: 6, gadir: 6, siracusa: 3 } },
  prata:      { nome: 'Prata Ibérica',     emoji: '⚪', compra: { gadir: 4 },      venda: { alexandria: 9, cartago: 8, siracusa: 7, utica: 7, gadir: 4 } },
  estanho:    { nome: 'Estanho do Oeste',  emoji: '⚙️', compra: { gadir: 3 },      venda: { cartago: 7, siracusa: 6, alexandria: 6, utica: 6, gadir: 3 } },
  trigo:      { nome: 'Trigo Abundante',   emoji: '🌾', compra: { alexandria: 1 }, venda: { cartago: 7, utica: 5, siracusa: 4, gadir: 4, alexandria: 1 } },
  ervas:      { nome: 'Remédios e Ervas',  emoji: '🌿', compra: { alexandria: 2 }, venda: { cartago: 8, utica: 5, siracusa: 5, gadir: 5, alexandria: 2 } },
  papiro:     { nome: 'Papiro e Notícias', emoji: '📜', compra: { alexandria: 2 }, venda: { utica: 6, cartago: 5, siracusa: 5, gadir: 5, alexandria: 2 } }
};

export const ROUTES = {
  'cartago-utica':       { dias: 2,  risco: 'Médio (Bloqueio)',    bloqueada: true,  pts: [[420, 390], [392, 368], [365, 345]] },
  'cartago-siracusa':    { dias: 4,  risco: 'Alto (Bloqueio)',     bloqueada: true,  pts: [[420, 390], [495, 345], [560, 290]] },
  'utica-siracusa':      { dias: 4,  risco: 'Alto (Patrulhas)',    bloqueada: true,  pts: [[365, 345], [468, 315], [560, 290]] },
  'cartago-gadir':       { dias: 8,  risco: 'Alto (Bloqueio)',     bloqueada: true,  pts: [[420, 390], [290, 368], [190, 345], [105, 315]] },
  'utica-gadir':         { dias: 7,  risco: 'Médio (Costa oeste)', bloqueada: false, pts: [[365, 345], [245, 338], [105, 315]] },
  'siracusa-gadir':      { dias: 9,  risco: 'Alto (Longa)',        bloqueada: true,  pts: [[560, 290], [385, 295], [230, 310], [105, 315]] },
  'cartago-alexandria':  { dias: 9,  risco: 'Alto (Bloqueio)',     bloqueada: true,  pts: [[420, 390], [585, 425], [735, 430], [875, 445]] },
  'utica-alexandria':    { dias: 9,  risco: 'Médio (Costa leste)', bloqueada: false, pts: [[365, 345], [545, 405], [720, 425], [875, 445]] },
  'siracusa-alexandria': { dias: 7,  risco: 'Alto (Mar aberto)',   bloqueada: true,  pts: [[560, 290], [705, 365], [875, 445]] },
  'gadir-alexandria':    { dias: 11, risco: 'Alto (Travessia)',    bloqueada: false, pts: [[105, 315], [345, 355], [645, 415], [875, 445]] }
};

export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];

export const BOATOS_POR_PORTO = {
  cartago: {
    char: 'hamilcar',
    nome: 'Hamilcar (Ferreiro de Cartago)',
    texto: 'Com a guerra, falta tudo aqui dentro: pagamos 9 siclos por Ferro e Armas, 8 por Remédios e Ervas, e 7 por Trigo! Leve nossos Restos de Púrpura (4 siclos) para Siracusa ou Alexandria.',
    resumo: 'Cartago vende Púrpura (4 siclos) e Artesanato (3 siclos). Paga 9 por Ferro, 8 por Ervas e 7 por Trigo.'
  },
  utica: {
    char: 'sofonisba',
    nome: 'Sofonisba (Irmã de Mago)',
    texto: 'Útica tenta sobreviver entre Cartago e Roma: nosso Azeite (2 siclos) rende 6 siclos em Gadir, e aqui pagamos 7 siclos por Ferro e 6 por Papiro com notícias do leste.',
    resumo: 'Útica vende Azeite (2 siclos) e Sal (2 siclos). Paga 7 por Ferro, 6 por Papiro e 5 por Trigo.'
  },
  siracusa: {
    char: 'cipiao',
    nome: 'Contato no Cais de Siracusa',
    texto: 'Os romanos controlam Siracusa e cobram taxa pesada, mas pagam 8 siclos pela Púrpura e 7 pelo Artesanato de Cartago. E o Ferro sai por 3 siclos — ouro puro se conseguir furar o bloqueio de volta!',
    resumo: 'Siracusa vende Vinho (3 siclos) e Ferro (3 siclos). Paga 8 por Púrpura e 7 por Artesanato (taxa portuária alta).'
  },
  gadir: {
    char: 'mago_zakar',
    nome: 'Mercador Refugiado em Gadir',
    texto: 'Aqui em Gadir ainda respiramos longe do cerco. Nossa Prata Ibérica (4 siclos) rende 9 em Alexandria e 8 em Cartago. Pagamos 7 siclos por Artesanato Fino e 6 por Azeite!',
    resumo: 'Gadir vende Prata (4 siclos) e Estanho (3 siclos). Paga 7 por Artesanato e 6 por Azeite.'
  },
  alexandria: {
    char: 'berenice',
    nome: 'Berenice (Aliada Mercante em Alexandria)',
    texto: 'Alexandria permanece neutra, Mago. Nosso Trigo (1 siclo) e Ervas Medicinais (2 siclos) salvam vidas em Cartago e rendem fortuna. Aqui pagamos 9 siclos por Prata e Púrpura!',
    resumo: 'Alexandria (neutro) vende Trigo (1 siclo), Ervas (2 siclos) e Papiro (2 siclos). Paga 9 por Prata e Púrpura.'
  }
};

export const MELHORIAS_INFO = [
  {
    id: 'porao',
    nome: 'Porão Camuflado de Fuga',
    custo: 14,
    atoMin: 1,
    emoji: '📦',
    muda: 'Aumenta o porão em +4 espaços para levar mais trigo, remédios, ferro e suprimentos.',
    historia: 'Mercadores púnicos criavam fundos falsos para transportar mantimentos e cartas em tempos de bloqueio.'
  },
  {
    id: 'casco',
    nome: 'Casco Reforçado Anti-Bloqueio',
    custo: 16,
    atoMin: 1,
    emoji: '🛡️',
    muda: 'Corta pela metade o dano de abalroamentos, tempestades e tentativas de furar o bloqueio naval romano.',
    historia: 'Madeiras duplas protegiam navios mercantes que precisavam cruzar linhas de galés inimigas.'
  },
  {
    id: 'velas',
    nome: 'Velas Escuras de Fuga Noturna',
    custo: 18,
    atoMin: 1,
    emoji: '⛵',
    muda: 'Reduz em 1 dia todas as viagens, economizando água e garantindo bônus de velocidade nas vendas.',
    historia: 'Velas tingidas em tons escuros dificultavam que vigias romanos avistassem barcos à noite.'
  },
  {
    id: 'remos',
    nome: 'Remos Silenciosos de Fuga',
    custo: 16,
    atoMin: 2,
    emoji: '🚣',
    muda: 'Anula atrasos de calmaria e permite deslizar pelo bloqueio e ventos contrários sem danificar o casco.',
    historia: 'Remos envoltos em couro abafavam o som na água durante travessias furtivas.'
  }
];

export const OFERTAS_ENCOMENDA = {
  cartago: {
    char: 'hamilcar',
    nome: 'Hamilcar (Ferreiro de Cartago)',
    texto: 'Preciso enviar 2 caixas de relíquias e artesanato frágil para fora do cerco, até Útica, antes que caiam em mãos romanas. Pago 6 siclos agora e mais 6 na entrega intacta.',
    enc: {
      id: 'vidro',
      origem: 'cartago',
      destino: 'utica',
      produto: null,
      qtd: 0,
      bonus: 6,
      fragil: true,
      estado: 'intacto',
      descricao: 'Relíquias de Cartago até Útica (2 espaços)'
    },
    adiantamento: 6
  },
  utica: {
    char: 'sofonisba',
    nome: 'Sofonisba (Irmã de Mago)',
    texto: 'Os artesãos de Útica precisam de 2 carregamentos de Ferro vindos de Siracusa para reparar barcos de pesca. Entregue aqui e receba 8 siclos de bônus!',
    enc: {
      id: 'ferro_utica',
      origem: 'utica',
      destino: 'utica',
      produto: 'ferro',
      qtd: 2,
      bonus: 8,
      descricao: 'Entregar 2 Ferros em Útica'
    },
    adiantamento: 0
  },
  siracusa: {
    char: 'hamilcar',
    nome: 'Contato Secreto em Siracusa',
    texto: 'As oficinas de Cartago esperam 2 cargas de Ferro e Armas com urgência. Se conseguir furar o bloqueio e entregar em Cartago, pagam 10 siclos de bônus extra!',
    enc: {
      id: 'ferro_cartago_guerra',
      origem: 'siracusa',
      destino: 'cartago',
      produto: 'ferro',
      qtd: 2,
      bonus: 10,
      descricao: 'Entregar 2 Ferros em Cartago'
    },
    adiantamento: 0
  },
  gadir: {
    char: 'mago_zakar',
    nome: 'Conselho de Refugiados de Gadir',
    texto: 'Precisamos enviar 2 cargas de Prata Ibérica até Alexandria para comprar trigo e remédios. Entregue em Alexandria e receba 10 siclos de bônus!',
    enc: {
      id: 'prata_alexandria',
      origem: 'gadir',
      destino: 'alexandria',
      produto: 'prata',
      qtd: 2,
      bonus: 10,
      descricao: 'Entregar 2 Pratas em Alexandria'
    },
    adiantamento: 0,
    atoMin: 2
  },
  alexandria: {
    char: 'berenice',
    nome: 'Berenice (Aliada em Alexandria)',
    texto: 'Cartago precisa de socorro urgente: leve 3 cargas de Trigo Abundante até Cartago e a comunidade mercantil paga 12 siclos de bônus extra!',
    enc: {
      id: 'trigo_socorro',
      origem: 'alexandria',
      destino: 'cartago',
      produto: 'trigo',
      qtd: 3,
      bonus: 12,
      descricao: 'Entregar 3 Trigos em Cartago'
    },
    adiantamento: 0,
    atoMin: 2
  }
};

export const GLOSSARIO = [
  ['Guerras Púnicas', 'Série de três grandes guerras (264–146 a.C.) entre Roma e Cartago pelo controle do Mediterrâneo Ocidental.'],
  ['Bloqueio Naval', 'Cerco feito por navios de guerra romanos na entrada do porto de Cartago para impedir a entrada de trigo, armas e notícias.'],
  ['Dívida de Guerra', 'Após a Segunda Guerra Púnica (201 a.C.), Roma impôs pesados tributos anuais em prata a Cartago durante 50 anos.'],
  ['Cerco de 146 a.C.', 'Terceira Guerra Púnica: cerco final liderado por Cipião Emiliano que levou à destruição da antiga Cartago.'],
  ['Gadir (Cádis)', 'Antiga cidade fenícia no sul da Espanha que manteve fortes laços culturais e comerciais púnicos mesmo após a queda de Cartago.'],
  ['Alexandria', 'Grande porto neutro do Egito ptolomaico, refúgio seguro para mercadores e arquivos durante os conflitos no oeste.'],
  ['Siclo', 'Medida antiga de peso para prata na balança usada pelos mercadores fenícios e cartagineses.']
];

export const LEGADOS = {
  gadir: 'Mago fugiu para Gadir levando sobreviventes e o Rolo das Rotas intacto. No Capítulo 5, Aurelia inicia com maior reputação no oeste e o diário completo com bônus de mercado.',
  alexandria: 'Mago fugiu para Alexandria levando a prata e as cartas náuticas de Arishat. No Capítulo 5, Aurelia inicia com +15 siclos e barco bem equipado.',
  salvo_conduto: 'Mago negociou salvo-conduto com mercadores de Siracusa para proteger a irmã Sofonisba. No Capítulo 5, Aurelia inicia com melhor relação inicial com Roma e taxas reduzidas em Óstia.'
};

export const HERANCAS_CAP3 = {
  frota: {
    titulo: 'Herança de Arishat: Frota Reforçada',
    resumo: 'Começa com Casco Reforçado Anti-Bloqueio já ativo e –1 dia em todas as rotas bloqueadas.'
  },
  alexandria: {
    titulo: 'Herança de Arishat: Reservas em Alexandria',
    resumo: '+14 siclos iniciais e taxa portuária zerada em Alexandria.'
  },
  diplomacia: {
    titulo: 'Herança de Arishat: Pontes Diplomáticas',
    resumo: 'Taxas portuárias reduzidas em portos neutros (Gadir e Alexandria) e +2 de reputação inicial.'
  }
};

export const CAPITULO_DATA = {
  id: 'cap4',
  numero: 4,
  mapRegion: 'punicas',
  titulo: 'Rota Fenícia: Eras do Mediterrâneo',
  subtitulo: 'Capítulo 4 · 210 – 146 a.C.',
  mapaTitulo: '🗺️ Mapa Náutico · Guerras Púnicas (210 – 146 a.C.)',
  storageKey: STORAGE_KEY,
  protagonista: 'Mago Zakar (Casa Zakar)',
  navio: 'Fugitiva de Cartago',
  anoInicial: 210,
  portoInicial: 'cartago',
  portosAto1: ['cartago', 'utica', 'siracusa'],
  metaAto1Siclos: 50,
  ports: PORTS,
  products: PRODUCTS,
  routes: ROUTES,
  estacoes: ESTACOES,
  boatos: BOATOS_POR_PORTO,
  melhorias: MELHORIAS_INFO,
  ofertasEncomenda: OFERTAS_ENCOMENDA,
  glossario: GLOSSARIO,
  legados: LEGADOS,
  herancasCap3: HERANCAS_CAP3,
  dialogoInicial: [
    { char: 'sofonisba', nome: 'Sofonisba (Irmã de Mago)', texto: 'As galés romanas patrulham o golfo, Mago! Cartago precisa de ferro, trigo e remédios para resistir à guerra.' },
    { char: 'hamilcar', nome: 'Hamilcar (Ferreiro de Cartago)', texto: 'O bloqueio está apertando entre Útica e Siracusa. Se conseguir juntar 50 siclos mantendo o barco inteiro, resistiremos aos próximos anos.' },
    { char: 'mago_zakar', nome: 'Mago Zakar (Casa Zakar)', texto: 'Nossa avó Arishat nos preparou para esta tempestade. Vou furar o bloqueio, abastecer Cartago e proteger nossa família!' }
  ],
  roloInicial: [
    {
      titulo: '210 a.C. · Cartago, Segunda Guerra Púnica',
      texto: 'Mago Zakar, neto de Arishat, tenta manter Cartago abastecida sob bloqueio naval romano. Objetivo inicial: furar o bloqueio e reunir 50 siclos para manter a frota inteira.'
    }
  ]
};
