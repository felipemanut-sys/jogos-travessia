import { MAX_HP } from '../constants.js';

export const HERO_ORDER = [
  'vulto',
  'helios',
  'aurea',
  'centelha',
  'lince',
  'prisma',
  'kodiak',
  'forja',
  'seiva',
  'nebula',
  'quimera',
  'xenon',
  'valkiria',
  'abissal',
  'sonica',
  'cobra'
];

export const BOSS_LIST = ['eclipse', 'karkas', 'phobos', 'tita'];

export const HERO_SPECS = {
  vulto: {
    id: 'vulto',
    name: 'VULTO',
    universe: 'VANGUARDA',
    styleHint: 'Tático • Lâmina e Fumaça',
    speed: 400,
    jump: 965,
    power: 1.0,
    hp: MAX_HP,
    c1: '#262b38',
    c2: '#475569',
    accent: '#f59e0b',
    cape: '#111827',
    skin: '#f1c29b',
    superName: 'NOITE SEM FIM',
    moves: [
      ['Lâmina Sombria', 'Especial (Neutro)'],
      ['Gancho Noturno', 'Frente/Cima + Esp.'],
      ['Bomba de Fumaça', 'Trás + Esp.'],
      ['Super: Noite Sem Fim', 'Botão Super (Barra 100%)']
    ]
  },
  helios: {
    id: 'helios',
    name: 'HÉLIOS',
    universe: 'VANGUARDA',
    styleHint: 'Solar • Raio Estelar',
    speed: 370,
    jump: 990,
    power: 1.14,
    hp: 104,
    c1: '#1d4ed8',
    c2: '#dc2626',
    accent: '#facc15',
    cape: '#dc2626',
    skin: '#f3c6a0',
    superName: 'IMPACTO SOLAR',
    moves: [
      ['Raio Estelar', 'Especial (Neutro)'],
      ['Soco Meteoro', 'Frente/Cima + Esp.'],
      ['Pulso Gravitacional', 'Trás + Esp.'],
      ['Super: Impacto Solar', 'Botão Super (Barra 100%)']
    ]
  },
  aurea: {
    id: 'aurea',
    name: 'ÁUREA',
    universe: 'VANGUARDA',
    styleHint: 'Alcance • Lança e Égide',
    speed: 405,
    jump: 980,
    power: 1.06,
    hp: MAX_HP,
    c1: '#b91c1c',
    c2: '#ca8a04',
    accent: '#fef08a',
    cape: null,
    skin: '#efc098',
    superName: 'FÚRIA DE AURORA',
    moves: [
      ['Disco Solar', 'Especial (Neutro)'],
      ['Choque da Égide', 'Frente/Cima + Esp.'],
      ['Corrente Dourada', 'Trás + Esp.'],
      ['Super: Fúria de Aurora', 'Botão Super (Barra 100%)']
    ]
  },
  centelha: {
    id: 'centelha',
    name: 'CENTELHA',
    universe: 'VANGUARDA',
    styleHint: 'Velocista • Raios Cinéticos',
    speed: 495,
    jump: 1000,
    power: 0.89,
    hp: 92,
    c1: '#dc2626',
    c2: '#facc15',
    accent: '#fde047',
    cape: null,
    skin: '#e0a97c',
    superName: 'CORRIDA INFINITA',
    moves: [
      ['Raio Cinético', 'Especial (Neutro)'],
      ['Tornado Veloz', 'Frente/Cima + Esp.'],
      ['Passo Relâmpago', 'Trás + Esp.'],
      ['Super: Corrida Infinita', 'Botão Super (Barra 100%)']
    ]
  },
  lince: {
    id: 'lince',
    name: 'LINCE',
    universe: 'VANGUARDA',
    styleHint: 'Ágil • Acrobacia e Chutes',
    speed: 450,
    jump: 1030,
    power: 0.94,
    hp: 96,
    c1: '#dc2626',
    c2: '#1e293b',
    accent: '#f8fafc',
    cape: null,
    skin: '#f1c29b',
    superName: 'DANÇA FELINA',
    moves: [
      ['Agulha Tática', 'Especial (Neutro)'],
      ['Chute Giratório', 'Frente/Cima + Esp.'],
      ['Salto do Lince', 'Trás + Esp.'],
      ['Super: Dança Felina', 'Botão Super (Barra 100%)']
    ]
  },
  prisma: {
    id: 'prisma',
    name: 'PRISMA',
    universe: 'VANGUARDA',
    styleHint: 'Controle • Construtos de Luz',
    speed: 385,
    jump: 980,
    power: 1.02,
    hp: MAX_HP,
    c1: '#0d9488',
    c2: '#134e4a',
    accent: '#5eead4',
    cape: null,
    skin: '#efc098',
    superName: 'FEIXE PRISMÁTICO',
    moves: [
      ['Canhão de Cristal', 'Especial (Neutro)'],
      ['Martelo de Luz', 'Frente/Cima + Esp.'],
      ['Barreira Prismática', 'Trás + Esp.'],
      ['Super: Feixe Prismático', 'Botão Super (Barra 100%)']
    ]
  },
  kodiak: {
    id: 'kodiak',
    name: 'KODIAK',
    universe: 'VANGUARDA',
    styleHint: 'Tanque • Força Selvagem',
    speed: 325,
    jump: 935,
    power: 1.22,
    hp: 114,
    isHeavy: true,
    c1: '#78350f',
    c2: '#3f2e21',
    accent: '#f59e0b',
    cape: null,
    skin: '#854d0e',
    superName: 'TERREMOTO KODIAK',
    moves: [
      ['Onda Sísmica', 'Especial (Neutro)'],
      ['Salto Esmagador', 'Frente/Cima + Esp.'],
      ['Impacto Tectônico', 'Trás + Esp.'],
      ['Super: Terremoto Kodiak', 'Botão Super (Barra 100%)']
    ]
  },
  forja: {
    id: 'forja',
    name: 'FORJA',
    universe: 'VANGUARDA',
    styleHint: 'Armadura • Canhão de Plasma',
    speed: 375,
    jump: 975,
    power: 1.05,
    hp: 104,
    isHeavy: true,
    c1: '#57534e',
    c2: '#ca8a04',
    accent: '#38bdf8',
    cape: null,
    skin: '#ca8a04',
    superName: 'CANHÃO SUPREMO',
    moves: [
      ['Disparo de Plasma', 'Especial (Neutro)'],
      ['Propulsor Aéreo', 'Frente/Cima + Esp.'],
      ['Mísseis de Ombro', 'Trás + Esp.'],
      ['Super: Canhão Supremo', 'Botão Super (Barra 100%)']
    ]
  },
  seiva: {
    id: 'seiva',
    name: 'SEIVA',
    universe: 'LEGIAO',
    styleHint: 'Natureza • Vinhas e Espinhos',
    speed: 390,
    jump: 970,
    power: 1.02,
    hp: 102,
    c1: '#15803d',
    c2: '#3f6212',
    accent: '#a3e635',
    cape: null,
    skin: '#4d7c0f',
    superName: 'FÚRIA DA FLORESTA',
    moves: [
      ['Rajada de Espinhos', 'Especial (Neutro)'],
      ['Cipó Ascendente', 'Frente/Cima + Esp.'],
      ['Chicote de Vinha', 'Trás + Esp.'],
      ['Super: Fúria da Floresta', 'Botão Super (Barra 100%)']
    ]
  },
  nebula: {
    id: 'nebula',
    name: 'NÉBULA',
    universe: 'LEGIAO',
    styleHint: 'Cósmica • Teleporte e Orbes',
    speed: 415,
    jump: 1010,
    power: 1.0,
    hp: 96,
    c1: '#5b21b6',
    c2: '#312e81',
    accent: '#c084fc',
    cape: '#2e1065',
    skin: '#c4b5fd',
    superName: 'COLAPSO ESTELAR',
    moves: [
      ['Orbe Astral', 'Especial (Neutro)'],
      ['Espiral Cósmica', 'Frente/Cima + Esp.'],
      ['Salto Dimensional', 'Trás + Esp.'],
      ['Super: Colapso Estelar', 'Botão Super (Barra 100%)']
    ]
  },
  quimera: {
    id: 'quimera',
    name: 'QUIMERA',
    universe: 'LEGIAO',
    styleHint: 'Pressão • Garras e Bote',
    speed: 430,
    jump: 960,
    power: 1.07,
    hp: MAX_HP,
    c1: '#44403c',
    c2: '#b91c1c',
    accent: '#fb923c',
    cape: null,
    skin: '#eab68c',
    superName: 'FÚRIA QUIMÉRICA',
    moves: [
      ['Corte em X', 'Especial (Neutro)'],
      ['Tornado de Garras', 'Frente/Cima + Esp.'],
      ['Bote Feroz', 'Trás + Esp.'],
      ['Super: Fúria Quimérica', 'Botão Super (Barra 100%)']
    ]
  },
  xenon: {
    id: 'xenon',
    name: 'XÊNON',
    universe: 'LEGIAO',
    styleHint: 'Energia • Raios Iônicos',
    speed: 400,
    jump: 980,
    power: 1.04,
    hp: 98,
    c1: '#0e7490',
    c2: '#164e63',
    accent: '#22d3ee',
    cape: null,
    skin: '#0e7490',
    superName: 'SOBRECARGA XÊNON',
    moves: [
      ['Feixe Iônico', 'Especial (Neutro)'],
      ['Vórtice Elétrico', 'Frente/Cima + Esp.'],
      ['Escudo de Íons', 'Trás + Esp.'],
      ['Super: Sobrecarga Xênon', 'Botão Super (Barra 100%)']
    ]
  },
  valkiria: {
    id: 'valkiria',
    name: 'VALKÍRIA',
    universe: 'LEGIAO',
    styleHint: 'Trovão • Machado e Raios',
    speed: 370,
    jump: 970,
    power: 1.14,
    hp: 104,
    c1: '#475569',
    c2: '#991b1b',
    accent: '#93c5fd',
    cape: '#b91c1c',
    skin: '#f3c6a0',
    superName: 'TEMPESTADE RÚNICA',
    moves: [
      ['Machado Bumerangue', 'Especial (Neutro)'],
      ['Chamado do Trovão', 'Frente/Cima + Esp.'],
      ['Investida Rúnica', 'Trás + Esp.'],
      ['Super: Tempestade Rúnica', 'Botão Super (Barra 100%)']
    ]
  },
  abissal: {
    id: 'abissal',
    name: 'ABISSAL',
    universe: 'LEGIAO',
    styleHint: 'Marés • Tridente e Onda',
    speed: 380,
    jump: 965,
    power: 1.1,
    hp: 106,
    c1: '#115e59',
    c2: '#1e3a8a',
    accent: '#38bdf8',
    cape: null,
    skin: '#5eead4',
    superName: 'MAREMOTO ABISSAL',
    moves: [
      ['Lança de Pressão', 'Especial (Neutro)'],
      ['Gêiser Submarino', 'Frente/Cima + Esp.'],
      ['Correnteza Gelada', 'Trás + Esp.'],
      ['Super: Maremoto Abissal', 'Botão Super (Barra 100%)']
    ]
  },
  sonica: {
    id: 'sonica',
    name: 'SÔNICA',
    universe: 'LEGIAO',
    styleHint: 'Acústica • Ondas de Choque',
    speed: 435,
    jump: 1005,
    power: 0.96,
    hp: 94,
    c1: '#9d174d',
    c2: '#1e3a8a',
    accent: '#f472b6',
    cape: null,
    skin: '#f1c29b',
    superName: 'GRITO SUPERSÔNICO',
    moves: [
      ['Pulso Acústico', 'Especial (Neutro)'],
      ['Salto Ressonante', 'Frente/Cima + Esp.'],
      ['Onda Atordoante', 'Trás + Esp.'],
      ['Super: Grito Supersônico', 'Botão Super (Barra 100%)']
    ]
  },
  cobra: {
    id: 'cobra',
    name: 'COBRA',
    universe: 'LEGIAO',
    styleHint: 'Furtiva • Veneno e Bote',
    speed: 440,
    jump: 990,
    power: 0.98,
    hp: 95,
    c1: '#166534',
    c2: '#14532d',
    accent: '#84cc16',
    cape: null,
    skin: '#eab68c',
    superName: 'BOTE LETAL',
    moves: [
      ['Dardo Venenoso', 'Especial (Neutro)'],
      ['Presa Ascendente', 'Frente/Cima + Esp.'],
      ['Chicote Peçonhento', 'Trás + Esp.'],
      ['Super: Bote Letal', 'Botão Super (Barra 100%)']
    ]
  },
  eclipse: {
    id: 'eclipse',
    name: 'ECLIPSE',
    universe: 'CAOS',
    styleHint: 'Chefão • Sombras do Vazio',
    speed: 345,
    jump: 925,
    power: 1.22,
    hp: 128,
    isBoss: true,
    c1: '#3b0764',
    c2: '#1e1b4b',
    accent: '#c084fc',
    cape: '#1e1b4b',
    skin: '#6b21a8',
    superName: 'ECLIPSE TOTAL',
    moves: [
      ['Orbe do Vazio', 'Especial (Neutro)'],
      ['Choque Sombrio', 'Frente/Cima + Esp.'],
      ['Dobra da Escuridão', 'Trás + Esp.'],
      ['Super: Eclipse Total', 'Botão Super (Barra 100%)']
    ]
  },
  karkas: {
    id: 'karkas',
    name: 'KARKAS',
    universe: 'CAOS',
    styleHint: 'Chefão • Força Vulcânica',
    speed: 325,
    jump: 905,
    power: 1.26,
    hp: 134,
    isBoss: true,
    c1: '#7f1d1d',
    c2: '#450a0a',
    accent: '#fb923c',
    cape: null,
    skin: '#991b1b',
    superName: 'ERUPÇÃO BRUTAL',
    moves: [
      ['Magma Explosivo', 'Especial (Neutro)'],
      ['Salto Vulcânico', 'Frente/Cima + Esp.'],
      ['Fissura de Lava', 'Trás + Esp.'],
      ['Super: Erupção Brutal', 'Botão Super (Barra 100%)']
    ]
  },
  phobos: {
    id: 'phobos',
    name: 'PHOBOS',
    universe: 'CAOS',
    styleHint: 'Chefão • Terror Psíquico',
    speed: 350,
    jump: 935,
    power: 1.22,
    hp: 126,
    isBoss: true,
    c1: '#4c0519',
    c2: '#1e293b',
    accent: '#f43f5e',
    cape: '#311022',
    skin: '#881337',
    superName: 'PESADELO FINAL',
    moves: [
      ['Raio do Terror', 'Especial (Neutro)'],
      ['Voo Sombrio', 'Frente/Cima + Esp.'],
      ['Paralisia Mental', 'Trás + Esp.'],
      ['Super: Pesadelo Final', 'Botão Super (Barra 100%)']
    ]
  },
  tita: {
    id: 'tita',
    name: 'TITÃ',
    universe: 'CAOS',
    styleHint: 'Chefão • Colosso Cósmico',
    speed: 330,
    jump: 910,
    power: 1.25,
    hp: 132,
    isBoss: true,
    c1: '#78350f',
    c2: '#334155',
    accent: '#facc15',
    cape: null,
    skin: '#92400e',
    superName: 'JUÍZO DO TITÃ',
    moves: [
      ['Raio Titânico', 'Especial (Neutro)'],
      ['Investida Colossal', 'Frente/Cima + Esp.'],
      ['Martelo Estelar', 'Trás + Esp.'],
      ['Super: Juízo do Titã', 'Botão Super (Barra 100%)']
    ]
  }
};

export const AI_PROFILES = {
  easy: { label: 'Fácil', react: 0.42, block: 0.25, special: 0.22, combo: 0.18, tech: 0.1 },
  medium: { label: 'Médio', react: 0.22, block: 0.52, special: 0.42, combo: 0.48, tech: 0.35 },
  hard: { label: 'Difícil', react: 0.11, block: 0.78, special: 0.65, combo: 0.78, tech: 0.68 }
};

export const STAGES = ['gotham', 'newyork', 'metropolis', 'cosmic'];

export function getIntroQuotes(id1, id2) {
  const defaults = {
    vulto: 'As sombras sempre atacam primeiro.',
    helios: 'A luz solar nunca falha!',
    aurea: 'Mostre sua honra na arena!',
    centelha: 'Piscou, perdeu! Vamos nessa!',
    lince: 'Tente me acertar se conseguir!',
    prisma: 'Minha luz molda a vitória.',
    kodiak: 'Sinta a força da montanha!',
    forja: 'Sistemas armados. Potência máxima!',
    seiva: 'A natureza sempre cobra seu preço.',
    nebula: 'As estrelas já previram sua derrota.',
    quimera: 'Minhas garras não perdoam!',
    xenon: 'Carga iônica em 100%!',
    valkiria: 'Pelo trovão e pela glória!',
    abissal: 'Você vai afundar na maré!',
    sonica: 'Aumente o volume — hora do show!',
    cobra: 'Um bote certeiro e acabou.',
    eclipse: 'A escuridão engolirá esta arena!',
    karkas: 'Vou reduzir tudo a cinzas!',
    phobos: 'O medo será sua ruína!',
    tita: 'Ajoelhe-se diante do poder absoluto!'
  };
  return [defaults[id1] || 'Vamos lutar!', defaults[id2] || 'Estou pronto!'];
}

export function getVictoryQuote(id) {
  const q = {
    vulto: 'A estratégia sempre vence a força bruta.',
    helios: 'Enquanto houver luz, a justiça prevalece.',
    aurea: 'Uma batalha digna dos campeões!',
    centelha: 'Nem deu tempo de suar!',
    lince: 'Rápida demais para você acompanhar!',
    prisma: 'Foco e clareza superam qualquer golpe.',
    kodiak: 'Ninguém derruba o peso da montanha!',
    forja: 'Engenharia de ponta nunca decepciona!',
    seiva: 'As raízes da vitória são inabaláveis.',
    nebula: 'O cosmos se curva à minha vontade.',
    quimera: 'Eu sou implacável na arena!',
    xenon: 'Energia pura em estado perfeito.',
    valkiria: 'Vitória digna das lendas!',
    abissal: 'As profundezas dominam tudo.',
    sonica: 'Mais um bis para a plateia!',
    cobra: 'Precisão letal do início ao fim.',
    eclipse: 'A noite eterna começou!',
    karkas: 'Nada sobrevive à minha fúria vulcânica!',
    phobos: 'Seu medo tornou tudo fácil demais.',
    tita: 'O poder do Titã é absoluto!'
  };
  return q[id] || 'Vitória espetacular!';
}
