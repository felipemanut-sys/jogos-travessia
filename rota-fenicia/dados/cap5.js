// Dados históricos, econômicos e narrativos — Capítulo 5 (44 a.C. – 15 d.C.)
// Protagonista: Aurelia Zakar (Sob o Mar Romano — Mare Nostrum)

export const STORAGE_KEY = 'rota_fenicia_cap5_v1';

export const PORTS = {
  gadir: {
    id: 'gadir',
    nome: 'Gadir',
    regiao: 'Hispânia Romana (Base)',
    x: 95,
    y: 310,
    desc: 'Próspera cidade da Hispânia romana de raízes fenícias: produz prata, garum valorizado em Roma e azeite, e paga bem por papiro e vidro.',
    compra: ['prata', 'garum', 'azeite']
  },
  nova_cartago: {
    id: 'nova_cartago',
    nome: 'Nova Cartago',
    regiao: 'África Romana (Reconstrução)',
    x: 375,
    y: 380,
    desc: 'Cartago renascendo como colônia romana: exporta trigo e mármore, e paga muito bem por madeira de cedro, ferro e azeite para o novo porto.',
    compra: ['trigo', 'marmore']
  },
  ostia: {
    id: 'ostia',
    nome: 'Óstia',
    regiao: 'Porto de Roma (Centro Imperial)',
    x: 420,
    y: 150,
    desc: 'Coração comercial do Império Romano: fornece ferro, vidro romano e vinho, e paga altíssimo por trigo, garum e papiro.',
    compra: ['ferro', 'vidro', 'vinho']
  },
  alexandria: {
    id: 'alexandria',
    nome: 'Alexandria',
    regiao: 'Egito Romano (Celeiro)',
    x: 820,
    y: 455,
    desc: 'Grande porto do Egito romano e lar da Biblioteca: produz trigo abundante e papiro barato, e paga bem por prata, vinho e vidro.',
    compra: ['trigo', 'papiro']
  },
  tiro: {
    id: 'tiro',
    nome: 'Tiro',
    regiao: 'Fenícia Romana (Origem)',
    x: 920,
    y: 330,
    desc: 'Terra natal de Batnoam oito séculos antes: ainda produz a célebre tinta púrpura e madeira de cedro, pagando muito bem por prata e trigo.',
    compra: ['purpura', 'cedro']
  }
};

export const PRODUCTS = {
  prata:   { nome: 'Prata da Hispânia', emoji: '⚪', compra: { gadir: 4 },                    venda: { tiro: 9, alexandria: 9, ostia: 7, nova_cartago: 7, gadir: 4 } },
  garum:   { nome: 'Garum de Gadir',    emoji: '🏺', compra: { gadir: 2 },                    venda: { ostia: 6, alexandria: 5, nova_cartago: 4, tiro: 5, gadir: 2 } },
  azeite:  { nome: 'Azeite Hispânico',  emoji: '🫒', compra: { gadir: 2 },                    venda: { nova_cartago: 6, ostia: 5, alexandria: 4, tiro: 4, gadir: 2 } },
  trigo:   { nome: 'Trigo Imperial',    emoji: '🌾', compra: { nova_cartago: 2, alexandria: 1 }, venda: { ostia: 6, tiro: 6, gadir: 4, nova_cartago: 2, alexandria: 1 } },
  marmore: { nome: 'Pedra e Mármore',   emoji: '🏛️', compra: { nova_cartago: 3 },             venda: { ostia: 6, alexandria: 6, tiro: 6, gadir: 5, nova_cartago: 3 } },
  ferro:   { nome: 'Ferro de Roma',     emoji: '⚒️', compra: { ostia: 3 },                    venda: { nova_cartago: 8, tiro: 7, alexandria: 6, gadir: 6, ostia: 3 } },
  vidro:   { nome: 'Vidro Romano',      emoji: '🫧', compra: { ostia: 3 },                    venda: { gadir: 7, alexandria: 7, nova_cartago: 6, tiro: 5, ostia: 3 } },
  vinho:   { nome: 'Vinho Itálico',     emoji: '🍷', compra: { ostia: 2 },                    venda: { alexandria: 6, gadir: 5, nova_cartago: 5, tiro: 5, ostia: 2 } },
  papiro:  { nome: 'Rolos de Papiro',   emoji: '📜', compra: { alexandria: 2 },               venda: { ostia: 7, gadir: 7, nova_cartago: 6, tiro: 5, alexandria: 2 } },
  purpura: { nome: 'Tinta Púrpura',     emoji: '🟣', compra: { tiro: 4 },                     venda: { ostia: 9, nova_cartago: 8, alexandria: 8, gadir: 8, tiro: 4 } },
  cedro:   { nome: 'Madeira de Cedro',  emoji: '🪵', compra: { tiro: 3 },                     venda: { nova_cartago: 9, alexandria: 7, ostia: 7, gadir: 6, tiro: 3 } }
};

export const ROUTES = {
  'gadir-nova_cartago': { dias: 6,  risco: 'Médio (Costa)',        pts: [[95, 310], [235, 355], [375, 380]] },
  'gadir-ostia':        { dias: 7,  risco: 'Médio (Mar aberto)',   pts: [[95, 310], [250, 230], [420, 150]] },
  'nova_cartago-ostia': { dias: 4,  risco: 'Baixo (Rota central)', pts: [[375, 380], [395, 265], [420, 150]] },
  'gadir-alexandria':   { dias: 10, risco: 'Alto (Longa)',         pts: [[95, 310], [375, 405], [620, 435], [820, 455]] },
  'nova_cartago-alexandria': { dias: 7, risco: 'Médio (Sul)',      pts: [[375, 380], [600, 425], [820, 455]] },
  'ostia-alexandria':   { dias: 8,  risco: 'Médio (Jônico)',       pts: [[420, 150], [585, 305], [820, 455]] },
  'gadir-tiro':         { dias: 11, risco: 'Alto (Todo o mar)',    pts: [[95, 310], [390, 355], [690, 345], [920, 330]] },
  'nova_cartago-tiro':  { dias: 8,  risco: 'Médio (Leste)',        pts: [[375, 380], [645, 365], [920, 330]] },
  'ostia-tiro':         { dias: 9,  risco: 'Alto (Mar aberto)',    pts: [[420, 150], [665, 250], [920, 330]] },
  'alexandria-tiro':    { dias: 4,  risco: 'Baixo (Levante)',      pts: [[820, 455], [885, 395], [920, 330]] }
};

export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];

export const BOATOS_POR_PORTO = {
  gadir: {
    char: 'aurelia',
    nome: 'Feitor de Gadir',
    texto: 'Nosso Garum (2 denários) é disputado nas mesas de Óstia (6 denários), e o Azeite (2 denários) vale 6 em Nova Cartago. Se trouxer Vidro Romano ou Papiro, pagamos 7 denários aqui!',
    resumo: 'Gadir vende Prata (4), Garum (2) e Azeite (2). Paga 7 denários por Vidro Romano e Papiro.'
  },
  nova_cartago: {
    char: 'hiempsal',
    nome: 'Hiempsal (Mestre de Obras em Nova Cartago)',
    texto: 'Para reerguer o cais de Nova Cartago pagamos 9 denários pela Madeira de Cedro de Tiro, 8 pelo Ferro de Óstia e 6 pelo Azeite de Gadir! Leve nosso Trigo e Mármore para Roma.',
    resumo: 'Nova Cartago vende Trigo (2) e Mármore (3). Paga 9 por Cedro de Tiro, 8 por Ferro e 6 por Azeite.'
  },
  ostia: {
    char: 'marco_lucio',
    nome: 'Marco Lúcio (Procurador em Óstia)',
    texto: 'Roma precisa de mantimentos todo dia: pagamos 9 denários por Tinta Púrpura, 7 por Papiro, e 6 por Trigo ou Garum! Em troca, nosso Ferro (3) e Vidro (3) têm ótima saída fora da Itália.',
    resumo: 'Óstia vende Ferro (3), Vidro (3) e Vinho (2). Paga 9 por Púrpura, 7 por Papiro e 6 por Trigo/Garum.'
  },
  alexandria: {
    char: 'claudia_helena',
    nome: 'Cláudia Helena (Mercadora em Alexandria)',
    texto: 'Nosso Trigo (1 denário) e Papiro (2 denários) abastecem todo o império. Aqui em Alexandria pagamos 9 denários pela Prata da Hispânia, 7 pelo Vidro Romano e 6 pelo Vinho Itálico!',
    resumo: 'Alexandria vende Trigo (1) e Papiro (2). Paga 9 por Prata, 7 por Vidro Romano e 6 por Vinho.'
  },
  tiro: {
    char: 'abdalonimo',
    nome: 'Abdalônimo (Velho Tintureiro em Tiro)',
    texto: 'Mesmo sob bandeira romana, a Tinta Púrpura (4 denários) e o Cedro (3 denários) de Tiro continuam insuperáveis em Nova Cartago e Óstia. Aqui pagamos 9 denários por Prata e 6 por Trigo!',
    resumo: 'Tiro vende Púrpura (4) e Cedro (3). Paga 9 por Prata da Hispânia e 6 por Trigo.'
  }
};

export const MELHORIAS_INFO = [
  {
    id: 'porao',
    nome: 'Porão Imperial de Carga',
    custo: 16,
    atoMin: 1,
    emoji: '📦',
    muda: 'Aumenta o porão em +4 espaços para transportar grandes comboios de trigo, cedro, mármore e garum.',
    historia: 'Navios mercantes da Pax Romana (onerariae) levavam cargas enormes entre Egito, África e Óstia.'
  },
  {
    id: 'casco',
    nome: 'Casco de Cedro e Carvalho',
    custo: 18,
    atoMin: 1,
    emoji: '🛡️',
    muda: 'Corta pela metade todo dano sofrido em tempestades de outono e travessias longas do Mare Nostrum.',
    historia: 'Carpinteiros romanos uniram técnicas fenícias de encaixe ao carvalho mediterrâneo.'
  },
  {
    id: 'velas',
    nome: 'Velas da Pax Romana',
    custo: 20,
    atoMin: 1,
    emoji: '⛵',
    muda: 'Diminui em 1 dia todas as viagens, gastando menos água e ativando bônus de velocidade nas vendas.',
    historia: 'Com velas auxiliares de proa (artemon), navios comerciais cruzavam de Gadir a Tiro com mais precisão.'
  },
  {
    id: 'remos',
    nome: 'Remos de Manobra do Mare Nostrum',
    custo: 18,
    atoMin: 2,
    emoji: '🚣',
    muda: 'Anula atrasos de calmaria e permite vencer ventos contrários sem danificar o casco.',
    historia: 'Remos auxiliares garantiam entrada segura nos grandes portos movimentados como Óstia e Alexandria.'
  }
];

export const OFERTAS_ENCOMENDA = {
  gadir: {
    char: 'aurelia',
    nome: 'Oficina de Garum de Gadir',
    texto: 'Precisamos enviar 2 ânforas frágeis de garum reserva até Óstia para um banquete no Senado. Pago 6 denários agora e mais 6 denários se chegarem intactas.',
    enc: {
      id: 'vidro',
      origem: 'gadir',
      destino: 'ostia',
      produto: null,
      qtd: 0,
      bonus: 6,
      fragil: true,
      estado: 'intacto',
      descricao: 'Ânforas de Garum até Óstia (2 espaços)'
    },
    adiantamento: 6
  },
  nova_cartago: {
    char: 'hiempsal',
    nome: 'Hiempsal (Mestre de Obras em Nova Cartago)',
    texto: 'Precisamos de 3 carregamentos de Ferro de Óstia para os guindastes do novo cais. Entregue em Nova Cartago e receba 9 denários de bônus!',
    enc: {
      id: 'ferro_obras',
      origem: 'nova_cartago',
      destino: 'nova_cartago',
      produto: 'ferro',
      qtd: 3,
      bonus: 9,
      descricao: 'Entregar 3 Ferros em Nova Cartago'
    },
    adiantamento: 0
  },
  ostia: {
    char: 'marco_lucio',
    nome: 'Marco Lúcio (Procurador em Óstia)',
    texto: 'Roma precisa de um comboio de 3 cargas de Trigo Imperial para os celeiros públicos. Entregue aqui em Óstia e o Tesouro paga 10 denários de bônus extra!',
    enc: {
      id: 'comboio_trigo',
      origem: 'ostia',
      destino: 'ostia',
      produto: 'trigo',
      qtd: 3,
      bonus: 10,
      descricao: 'Comboio de 3 Trigos em Óstia'
    },
    adiantamento: 0
  },
  alexandria: {
    char: 'claudia_helena',
    nome: 'Cláudia Helena (Alexandria)',
    texto: 'Os arquivos de Óstia encomendaram 3 Rolos de Papiro selecionados. Leve até Óstia e receba 10 denários de bônus!',
    enc: {
      id: 'papiro_roma',
      origem: 'alexandria',
      destino: 'ostia',
      produto: 'papiro',
      qtd: 3,
      bonus: 10,
      descricao: 'Entregar 3 Papiros em Óstia'
    },
    adiantamento: 0,
    atoMin: 2
  },
  tiro: {
    char: 'abdalonimo',
    nome: 'Abdalônimo (Velho Tintureiro em Tiro)',
    texto: 'Leve 3 Madeiras de Cedro de Tiro para reconstruir o cais de Nova Cartago — exatamente como nos tempos de Batnoam! Pagarei 12 denários de bônus na entrega.',
    enc: {
      id: 'cedro_reconstrucao',
      origem: 'tiro',
      destino: 'nova_cartago',
      produto: 'cedro',
      qtd: 3,
      bonus: 12,
      descricao: 'Entregar 3 Cedros de Tiro em Nova Cartago'
    },
    adiantamento: 0,
    atoMin: 2
  }
};

export const GLOSSARIO = [
  ['Mare Nostrum', '"Nosso Mar" em latim: como os romanos chamavam o Mediterrâneo após unificar todas as suas costas sob o Império.'],
  ['Denário', 'Principal moeda de prata romana, usada em todo o Mediterrâneo no fim da República e no Império (substituindo o antigo peso em siclos).'],
  ['Pax Romana', 'Longo período de relativa paz e estabilidade comercial iniciado sob o imperador Augusto (27 a.C.), com patrulhas antipirataria.'],
  ['Garum', 'Famoso molho fermentado de peixe produzido em Gadir e no sul da Hispânia, muito valorizado na culinária romana.'],
  ['Nova Cartago', 'Reconstrução de Cartago como grande colônia romana (Colonia Iulia Concordia Karthago), retomando sua vocação portuária.'],
  ['Tiro Romana', 'Antiga metrópole fenícia integrada ao Império Romano, mantendo vivas as oficinas de tinta púrpura e a memória marítima.']
];

export const LEGADOS = {
  zakar: 'Aurelia gravou o sobrenome Zakar nos novos armazéns de Cartago, mantendo viva a memória fenícia dentro do Império Romano.',
  biblioteca: 'Aurelia doou o Rolo das Rotas completo à Biblioteca de Alexandria, preservando 850 anos de mapas, línguas e rotas para futuros navegadores.',
  escola: 'Aurelia fundou uma escola de navegação unindo Tiro e Óstia, fechando o círculo onde Batnoam começou e ensinando o mar e as estrelas às próximas gerações.'
};

export const HERANCAS_CAP4 = {
  gadir: {
    titulo: 'Herança de Mago: Diário Completo em Gadir',
    resumo: '+2 de reputação no oeste e +1 denário extra por unidade vendida graças ao Rolo das Rotas intacto.'
  },
  alexandria: {
    titulo: 'Herança de Mago: Reservas em Alexandria',
    resumo: '+15 denários iniciais e melhoria Velas da Pax Romana já ativa.'
  },
  salvo_conduto: {
    titulo: 'Herança de Mago: Salvo-Conduto Romano',
    resumo: '+2 de reputação inicial com Roma e taxa portuária reduzida em Óstia.'
  }
};

export const CAPITULO_DATA = {
  id: 'cap5',
  numero: 5,
  mapRegion: 'mare_nostrum',
  usaEraDC: true,
  moedaSingular: 'denário',
  moedaPlural: 'denários',
  titulo: 'Rota Fenícia: Eras do Mediterrâneo',
  subtitulo: 'Capítulo 5 · 44 a.C. – 15 d.C.',
  mapaTitulo: '🗺️ Mapa Náutico · Mare Nostrum (44 a.C. – 15 d.C.)',
  storageKey: STORAGE_KEY,
  protagonista: 'Aurelia Zakar (Casa Zakar)',
  navio: 'Estrela do Mare Nostrum',
  anoInicial: -44,
  portoInicial: 'gadir',
  portosAvanco: ['gadir', 'nova_cartago'],
  portosAto1: ['gadir', 'nova_cartago', 'ostia'],
  metaAto1Siclos: 60,
  ports: PORTS,
  products: PRODUCTS,
  routes: ROUTES,
  estacoes: ESTACOES,
  boatos: BOATOS_POR_PORTO,
  melhorias: MELHORIAS_INFO,
  ofertasEncomenda: OFERTAS_ENCOMENDA,
  glossario: GLOSSARIO,
  legados: LEGADOS,
  herancasCap4: HERANCAS_CAP4,
  dialogoInicial: [
    { char: 'hiempsal', nome: 'Hiempsal (Mestre de Obras em Nova Cartago)', texto: 'Um século após a queda de Cartago, Aurelia Zakar, Roma ordenou reconstruir nossa cidade! O novo porto precisa de ferro, azeite e cedro.' },
    { char: 'marco_lucio', nome: 'Marco Lúcio (Procurador em Óstia)', texto: 'Todo o Mediterrâneo agora negocia em denários sob leis romanas. Reúna 60 denários para obter licença imperial de navegação completa.' },
    { char: 'aurelia', nome: 'Aurelia Zakar (Casa Zakar)', texto: 'Levo um nome romano e o sobrenome fenício Zakar. Vou começar em Gadir, abastecer Nova Cartago e Óstia, e um dia ver Tiro — onde Batnoam começou nossa história!' }
  ],
  roloInicial: [
    {
      titulo: '44 a.C. · Gadir, Hispânia Romana',
      texto: 'Aurelia Zakar navega em um Mediterrâneo unificado por Roma (Mare Nostrum), agora usando moedas de prata (denários). Objetivo: juntar 60 denários para obter licença imperial.'
    }
  ]
};
