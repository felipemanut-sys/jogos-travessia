// Dados históricos, econômicos e narrativos — Capítulo 1 (830 – 814 a.C.)

export const STORAGE_KEY = 'rota_fenicia_cap1_v4';

export const DIFICULDADES = {
  explorador: {
    id: 'explorador',
    nome: 'Explorador',
    resumo: '24 siclos iniciais · –30% dano no casco',
    prataInicial: 24,
    multDano: 0.7,
    taxaExtra: 0
  },
  mercador: {
    id: 'mercador',
    nome: 'Mercador',
    resumo: 'Padrão · 18 siclos iniciais',
    prataInicial: 18,
    multDano: 1,
    taxaExtra: 0
  },
  mestre: {
    id: 'mestre',
    nome: 'Mestre',
    resumo: '14 siclos iniciais · +1 siclo nas taxas',
    prataInicial: 14,
    multDano: 1,
    taxaExtra: 1
  }
};

export const CAPITULOS_META = [
  {
    id: 'cap1',
    numero: 1,
    titulo: 'Capítulo 1 · Tiro e o Levante',
    periodo: '830 – 814 a.C.',
    disponivel: true,
    modulo: './dados/cap1.js'
  },
  {
    id: 'cap2',
    numero: 2,
    titulo: 'Capítulo 2 · Fundação de Cartago',
    periodo: '814 – 780 a.C.',
    disponivel: false,
    modulo: './dados/cap2.js'
  },
  {
    id: 'cap3',
    numero: 3,
    titulo: 'Capítulo 3 · Rotas do Estanho',
    periodo: '750 – 700 a.C.',
    disponivel: false,
    modulo: './dados/cap3.js'
  },
  {
    id: 'cap4',
    numero: 4,
    titulo: 'Capítulo 4 · Colunas de Héracles',
    periodo: '680 – 620 a.C.',
    disponivel: false,
    modulo: './dados/cap4.js'
  },
  {
    id: 'cap5',
    numero: 5,
    titulo: 'Capítulo 5 · O Mar de Todas as Línguas',
    periodo: '600 – 550 a.C.',
    disponivel: false,
    modulo: './dados/cap5.js'
  }
];

export const PORTS = {
  tiro: {
    id: 'tiro',
    nome: 'Tiro',
    regiao: 'Fenícia',
    x: 810,
    y: 280,
    desc: 'Cidade-ilha muralhada famosa pela madeira de cedro, oficinas de tinta púrpura e vidro.',
    compra: ['cedro', 'purpura']
  },
  biblos: {
    id: 'biblos',
    nome: 'Biblos',
    regiao: 'Fenícia',
    x: 825,
    y: 170,
    desc: 'Porto antigo ligado aos cedros do Líbano e ao comércio milenar de papiro egípcio.',
    compra: ['cedro']
  },
  tanis: {
    id: 'tanis',
    nome: 'Tânis',
    regiao: 'Egito (Delta)',
    x: 540,
    y: 455,
    desc: 'Grande porto no Delta do Nilo, rico em trigo, rolos de papiro e linho fino.',
    compra: ['trigo', 'papiro', 'linho']
  },
  citio: {
    id: 'citio',
    nome: 'Cítio',
    regiao: 'Chipre',
    x: 535,
    y: 195,
    desc: 'Colônia fenícia em Chipre famosa pelas minas e forjas de cobre.',
    compra: ['cobre']
  },
  rodes: {
    id: 'rodes',
    nome: 'Rodes',
    regiao: 'Mar Egeu',
    x: 205,
    y: 145,
    desc: 'Ilha grega de vinho, cerâmica pintada e mercadores fascinados pelo alfabeto fenício.',
    compra: ['vinho']
  }
};

export const PRODUCTS = {
  cedro:   { nome: 'Madeira de Cedro', emoji: '🪵', compra: { tiro: 2, biblos: 2 }, venda: { tanis: 4, citio: 3, rodes: 4, tiro: 2, biblos: 2 } },
  purpura: { nome: 'Tinta Púrpura',    emoji: '🟣', compra: { tiro: 5 },            venda: { tanis: 8, rodes: 9, citio: 7, biblos: 5, tiro: 5 } },
  trigo:   { nome: 'Trigo Egípcio',    emoji: '🌾', compra: { tanis: 1 },           venda: { tiro: 3, biblos: 3, citio: 2, rodes: 3, tanis: 1 } },
  papiro:  { nome: 'Rolos de Papiro',  emoji: '📜', compra: { tanis: 2 },           venda: { tiro: 4, biblos: 4, rodes: 5, citio: 4, tanis: 2 } },
  linho:   { nome: 'Linho Fino',       emoji: '🧵', compra: { tanis: 3 },           venda: { tiro: 5, biblos: 5, rodes: 6, citio: 5, tanis: 3 } },
  cobre:   { nome: 'Cobre de Chipre',  emoji: '🟠', compra: { citio: 3 },           venda: { tiro: 6, tanis: 5, biblos: 5, rodes: 5, citio: 3 } },
  vinho:   { nome: 'Vinho e Cerâmica', emoji: '🏺', compra: { rodes: 3 },           venda: { tiro: 6, tanis: 6, citio: 5, biblos: 5, rodes: 3 } }
};

export const ROUTES = {
  'tiro-biblos':  { dias: 2, risco: 'Baixo (costa)',      pts: [[810, 280], [822, 225], [825, 170]] },
  'tiro-tanis':   { dias: 7, risco: 'Médio (Delta)',      pts: [[810, 280], [775, 355], [675, 425], [540, 455]] },
  'biblos-tanis': { dias: 8, risco: 'Médio (Delta)',      pts: [[825, 170], [800, 285], [730, 390], [540, 455]] },
  'tiro-citio':   { dias: 4, risco: 'Médio (mar aberto)', pts: [[810, 280], [675, 235], [535, 195]] },
  'biblos-citio': { dias: 4, risco: 'Médio (mar aberto)', pts: [[825, 170], [680, 180], [535, 195]] },
  'tanis-citio':  { dias: 6, risco: 'Alto (mar aberto)',  pts: [[540, 455], [538, 325], [535, 195]] },
  'citio-rodes':  { dias: 6, risco: 'Alto (Egeu)',        pts: [[535, 195], [370, 165], [205, 145]] },
  'tiro-rodes':   { dias: 9, risco: 'Alto (longa)',       pts: [[810, 280], [535, 205], [370, 165], [205, 145]] },
  'tanis-rodes':  { dias: 8, risco: 'Alto (mar aberto)',  pts: [[540, 455], [380, 310], [205, 145]] },
  'biblos-rodes': { dias: 8, risco: 'Alto (mar aberto)',  pts: [[825, 170], [540, 175], [205, 145]] }
};

export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];

export const BOATOS_POR_PORTO = {
  tiro: {
    char: 'milki',
    nome: 'Milki (Fiscal de Tiro)',
    texto: 'Ouvi dos escribas do cais: no Egito (Tânis) quase não há árvores grandes — pagam 4 siclos por cada Madeira de Cedro! E em Rodes, a nossa Tinta Púrpura chega a valer 9 siclos.',
    resumo: 'Cedro comprado em Tiro (2 siclos) vende muito bem em Tânis (4 siclos). Tinta Púrpura (5 siclos) rende até 9 siclos em Rodes.'
  },
  biblos: {
    char: 'biblos_mestre',
    nome: 'Mestre Eshmun (Biblos)',
    texto: 'Os templos egípcios sempre precisam de cedro do Líbano, mas o segredo está na volta: o Trigo e o Papiro de Tânis dobram de valor aqui em Biblos e em Tiro.',
    resumo: 'Biblos vende Cedro barato (2 siclos) e paga muito bem por Trigo (3 siclos) e Papiro (4 siclos) vindos do Egito.'
  },
  tanis: {
    char: 'neferet',
    nome: 'Neferet (Armazéns de Amon)',
    texto: 'Nosso Trigo custa só 1 siclo e o Papiro 2 siclos. Se você levar Linho Fino (3 siclos) até Rodes no Ato 2, os gregos pagam 6 siclos por peça!',
    resumo: 'Tânis fornece Trigo (1 siclo), Papiro (2 siclos) e Linho Fino (3 siclos). Paga 4 siclos por Cedro e 8 siclos por Púrpura.'
  },
  citio: {
    char: 'citio_merc',
    nome: 'Baalshillem (Forjas de Cítio)',
    texto: 'O Cobre de Chipre sai das nossas forjas por 3 siclos e as oficinas de Tiro pagam 6 siclos por ele! Além disso, os nobres daqui pagam 7 siclos pela Tinta Púrpura.',
    resumo: 'Cítio (Chipre) vende Cobre por 3 siclos (rende 6 siclos em Tiro) e paga 7 siclos por Tinta Púrpura.'
  },
  rodes: {
    char: 'nikias',
    nome: 'Nikias (Mercador de Rodes)',
    texto: 'Nossas ânforas de Vinho e Cerâmica custam 3 siclos aqui e valem 6 siclos em Tiro e Tânis. E se trouxer Tinta Púrpura fenícia, pagamos 9 siclos sem pestanejar!',
    resumo: 'Rodes vende Vinho e Cerâmica por 3 siclos (rende 6 siclos em Tiro/Tânis) e paga 9 siclos por Tinta Púrpura.'
  }
};

export const MELHORIAS_INFO = [
  {
    id: 'porao',
    nome: 'Porão Ampliado',
    custo: 10,
    atoMin: 1,
    emoji: '📦',
    muda: 'Aumenta o espaço do barco de 10 para 14 espaços para levar mais carga e água.',
    historia: 'Fenícios alargavam o casco arredondado do gaulos para viagens longas.'
  },
  {
    id: 'casco',
    nome: 'Casco Reforçado de Cedro',
    custo: 12,
    atoMin: 1,
    emoji: '🛡️',
    muda: 'Corta pela metade todo dano sofrido em tempestades, bancos de areia e travessias noturnas.',
    historia: 'A madeira de cedro do Líbano era resistente à água salgada e a impactos.'
  },
  {
    id: 'velas',
    nome: 'Velas de Linho Egípcio',
    custo: 14,
    atoMin: 1,
    emoji: '⛵',
    muda: 'Diminui em 1 dia todas as viagens, gastando menos comida e facilitando o bônus de velocidade.',
    historia: 'O linho fino do Nilo era leve e aproveitava melhor ventos fracos.'
  },
  {
    id: 'remos',
    nome: 'Remos Duplos de Travessia',
    custo: 12,
    atoMin: 2,
    emoji: '🚣',
    muda: 'Anula atrasos de calmaria e permite vencer ventos contrários sem danificar o casco.',
    historia: 'Remos auxiliares ajudavam barcos mercantes a manobrar perto de ilhas e estreitos.'
  }
];

export const OFERTAS_ENCOMENDA = {
  tiro: {
    char: 'milki',
    nome: 'Artesão de Vidro (Tiro)',
    texto: 'Preciso enviar 2 caixas de frascos de vidro até Tânis. Pago 4 siclos agora e mais 4 siclos se chegarem intactas (quebra se sofrer dano forte no casco).',
    enc: {
      id: 'vidro',
      origem: 'tiro',
      destino: 'tanis',
      produto: null,
      qtd: 0,
      bonus: 4,
      fragil: true,
      estado: 'intacto',
      descricao: 'Frete de Vidro até Tânis (2 espaços)'
    },
    adiantamento: 4
  },
  tanis: {
    char: 'neferet',
    nome: 'Neferet (Armazéns de Amon)',
    texto: 'O templo precisa de 3 unidades de Madeira de Cedro vindas de Tiro ou Biblos. Traga-as até aqui e pagarei 6 siclos de bônus extra na entrega!',
    enc: {
      id: 'cedro_neferet',
      origem: 'tanis',
      destino: 'tanis',
      produto: 'cedro',
      qtd: 3,
      bonus: 6,
      descricao: 'Entregar 3 Madeiras de Cedro em Tânis'
    },
    adiantamento: 0
  },
  biblos: {
    char: 'biblos_mestre',
    nome: 'Mestre Eshmun (Biblos)',
    texto: 'Há grande procura por rolos de papiro em Rodes. Se levar 2 Rolos de Papiro até lá, os mercadores pagam 6 siclos de bônus extra!',
    enc: {
      id: 'papiro_rodes',
      origem: 'biblos',
      destino: 'rodes',
      produto: 'papiro',
      qtd: 2,
      bonus: 6,
      descricao: 'Entregar 2 Rolos de Papiro em Rodes'
    },
    adiantamento: 0,
    atoMin: 2
  },
  citio: {
    char: 'citio_merc',
    nome: 'Baalshillem (Forjas de Cítio)',
    texto: 'Os nobres de Cítio encomendam 2 Tintas Púrpuras vindas de Tiro. Entregue aqui e receba 8 siclos de bônus extra!',
    enc: {
      id: 'purpura_citio',
      origem: 'citio',
      destino: 'citio',
      produto: 'purpura',
      qtd: 2,
      bonus: 8,
      descricao: 'Entregar 2 Tintas Púrpuras em Cítio'
    },
    adiantamento: 0,
    atoMin: 2
  }
};

export const GLOSSARIO = [
  ['Siclo', 'Medida antiga de peso para prata na balança antes da invenção das moedas cunhadas.'],
  ['Gaulos', 'Barco mercante fenício de casco largo e arredondado, feito para levar bastante carga.'],
  ['Tributo', 'Pagamento obrigatório exigido por impérios como a Assíria para evitar invasões.'],
  ['Papiro', 'Folha antiga de escrita feita de uma planta que crescia na beira do rio Nilo.'],
  ['Prático', 'Guia local que conhece os bancos de areia escondidos na entrada de um rio.'],
  ['Sinete', 'Pedra gravada usada como carimbo pessoal na argila para assinar contratos.'],
  ['Mare Clausum', 'Expressão em latim ("mar fechado") para o inverno, quando tempestades impediam viagens seguras.']
];

export const LEGADOS = {
  purpura:  'Embarcou na frota de Elissa salvando os artesãos da púrpura. A Casa Zakar começa o Cap. 2 em Cartago com prestígio político e oficinas de púrpura.',
  batedora: 'Partiu como batedora independente levando os mapas e a prata. A Casa Zakar começa o Cap. 2 com mais prata inicial e contatos no Mediterrâneo.',
  vizinhos: 'Ficou uma última noite em Tiro resgatando vizinhos endividados. A Casa Zakar começa o Cap. 2 com tripulação extremamente leal e fama popular.'
};

export const CAPITULO_DATA = {
  id: 'cap1',
  numero: 1,
  titulo: 'Rota Fenícia: Eras do Mediterrâneo',
  subtitulo: 'Capítulo 1 · 830 – 814 a.C.',
  mapaTitulo: '🗺️ Mapa Náutico · Mediterrâneo Oriental (830 – 814 a.C.)',
  storageKey: STORAGE_KEY,
  anoInicial: 830,
  portoInicial: 'tiro',
  portosAto1: ['tiro', 'biblos', 'tanis'],
  ports: PORTS,
  products: PRODUCTS,
  routes: ROUTES,
  estacoes: ESTACOES,
  boatos: BOATOS_POR_PORTO,
  melhorias: MELHORIAS_INFO,
  ofertasEncomenda: OFERTAS_ENCOMENDA,
  glossario: GLOSSARIO,
  legados: LEGADOS,
  dialogoInicial: [
    { char: 'adon', nome: 'Adon (Timoneiro)', texto: 'O vento de primavera virou para o sul, Batnoam. O Estrela de Tiro está pronto no cais.' },
    { char: 'milki', nome: 'Milki (Fiscal de Tiro)', texto: 'Os tributos assírios apertam Tiro. A dívida de 15 siclos do seu pai precisa ser quitada para manter o selo da família.' },
    { char: 'batnoam', nome: 'Batnoam (Casa Zakar)', texto: 'Vou honrar o Sinete de Cornalina. Vamos ouvir os boatos no cais, carregar cedro no Mercado e navegar até o Egito!' }
  ],
  roloInicial: [
    {
      titulo: '830 a.C. · Tiro, Fenícia',
      texto: 'Em 830 a.C., ainda não existiam moedas. O comércio era feito por escambo ou pesando prata em siclos na balança.'
    }
  ]
};
