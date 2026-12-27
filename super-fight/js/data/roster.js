import { MAX_HP } from '../constants.js';

export const HERO_ORDER = ['batman', 'superman', 'wonderwoman', 'flash', 'greenlantern', 'spiderman', 'wolverine', 'ironman', 'thor', 'hulk'];

export const HERO_SPECS = {
  batman: {
    id: 'batman',
    name: 'BATMAN',
    universe: 'DC',
    styleHint: 'Tático • Batarangue e Fumaça',
    speed: 390,
    jump: 960,
    power: 1.0,
    hp: MAX_HP,
    c1: '#262b3d',
    c2: '#475569',
    accent: '#ffd21f',
    cape: '#111827',
    skin: '#f1c29b',
    superName: 'NOITE DE GOTHAM',
    moves: [
      ['Batarangue', 'Especial (Neutro)'],
      ['Gancho Ascendente', 'Frente/Cima + Esp.'],
      ['Bomba de Fumaça', 'Trás + Esp.'],
      ['Super: Noite de Gotham', 'Botão Super (Barra 100%)']
    ]
  },
  superman: {
    id: 'superman',
    name: 'SUPERMAN',
    universe: 'DC',
    styleHint: 'Força Bruta • Visão de Calor',
    speed: 365,
    jump: 990,
    power: 1.14,
    hp: MAX_HP,
    c1: '#1d4ed8',
    c2: '#dc2626',
    accent: '#ffd21f',
    cape: '#dc2626',
    skin: '#f3c6a0',
    superName: 'IMPACTO SOLAR',
    moves: [
      ['Visão de Calor', 'Especial (Neutro)'],
      ['Soco Voador', 'Frente/Cima + Esp.'],
      ['Sopro Congelante', 'Trás + Esp.'],
      ['Super: Impacto Solar', 'Botão Super (Barra 100%)']
    ]
  },
  wonderwoman: {
    id: 'wonderwoman',
    name: 'MULHER-MARAVILHA',
    universe: 'DC',
    styleHint: 'Alcance • Tiara e Laço',
    speed: 405,
    jump: 980,
    power: 1.05,
    hp: MAX_HP,
    c1: '#b91c1c',
    c2: '#1e40af',
    accent: '#facc15',
    cape: null,
    skin: '#efc098',
    superName: 'FÚRIA DE THEMYSCIRA',
    moves: [
      ['Tiara Bumerangue', 'Especial (Neutro)'],
      ['Choque dos Braceletes', 'Frente/Cima + Esp.'],
      ['Laço da Verdade', 'Trás + Esp.'],
      ['Super: Fúria de Themyscira', 'Botão Super (Barra 100%)']
    ]
  },
  spiderman: {
    id: 'spiderman',
    name: 'HOMEM-ARANHA',
    universe: 'MARVEL',
    styleHint: 'Ágil • Teias e Acrobacia',
    speed: 445,
    jump: 1030,
    power: 0.94,
    hp: MAX_HP,
    c1: '#dc2626',
    c2: '#1d4ed8',
    accent: '#ffffff',
    cape: null,
    skin: '#dc2626',
    superName: 'FRENESI ARACNÍDEO',
    moves: [
      ['Disparo de Teia', 'Especial (Neutro)'],
      ['Chute Giratório', 'Frente/Cima + Esp.'],
      ['Balanço de Teia', 'Trás + Esp.'],
      ['Super: Frenesi Aracnídeo', 'Botão Super (Barra 100%)']
    ]
  },
  wolverine: {
    id: 'wolverine',
    name: 'WOLVERINE',
    universe: 'MARVEL',
    styleHint: 'Pressão • Garras de Adamantium',
    speed: 425,
    jump: 950,
    power: 1.06,
    hp: MAX_HP,
    c1: '#facc15',
    c2: '#1d4ed8',
    accent: '#e2e8f0',
    cape: null,
    skin: '#eab68c',
    superName: 'FÚRIA BERSERKER',
    moves: [
      ['Corte em X', 'Especial (Neutro)'],
      ['Tornado de Garras', 'Frente/Cima + Esp.'],
      ['Bote Selvagem', 'Trás + Esp.'],
      ['Super: Fúria Berserker', 'Botão Super (Barra 100%)']
    ]
  },
  ironman: {
    id: 'ironman',
    name: 'HOMEM DE FERRO',
    universe: 'MARVEL',
    styleHint: 'Zona • Repulsor e Unibeam',
    speed: 385,
    jump: 990,
    power: 1.02,
    hp: MAX_HP,
    c1: '#b91c1c',
    c2: '#facc15',
    accent: '#38bdf8',
    cape: null,
    skin: '#facc15',
    superName: 'UNIBEAM MÁXIMO',
    moves: [
      ['Raio Repulsor', 'Especial (Neutro)'],
      ['Propulsor Aéreo', 'Frente/Cima + Esp.'],
      ['Mísseis de Ombro', 'Trás + Esp.'],
      ['Super: Unibeam Máximo', 'Botão Super (Barra 100%)']
    ]
  },
  flash: {
    id: 'flash',
    name: 'FLASH',
    universe: 'DC',
    styleHint: 'Velocidade • Raios e Tornado',
    speed: 500,
    jump: 1000,
    power: 0.88,
    hp: 92,
    c1: '#dc2626',
    c2: '#facc15',
    accent: '#facc15',
    cape: null,
    skin: '#f1c29b',
    superName: 'IMPACTO INFINITO',
    moves: [
      ['Raio da Força de Aceleração', 'Especial (Neutro)'],
      ['Tornado Giratório', 'Frente/Cima + Esp.'],
      ['Vibração Relâmpago', 'Trás + Esp.'],
      ['Super: Impacto Infinito', 'Botão Super (Barra 100%)']
    ]
  },
  greenlantern: {
    id: 'greenlantern',
    name: 'LANTERNA VERDE',
    universe: 'DC',
    styleHint: 'Equilíbrio • Construtos de Anel',
    speed: 385,
    jump: 980,
    power: 1.02,
    hp: MAX_HP,
    c1: '#16a34a',
    c2: '#14532d',
    accent: '#86efac',
    cape: null,
    skin: '#e0a97c',
    superName: 'FORÇA DE VONTADE',
    moves: [
      ['Canhão de Energia', 'Especial (Neutro)'],
      ['Martelo Construto', 'Frente/Cima + Esp.'],
      ['Escudo de Vontade', 'Trás + Esp.'],
      ['Super: Força de Vontade', 'Botão Super (Barra 100%)']
    ]
  },
  thor: {
    id: 'thor',
    name: 'THOR',
    universe: 'MARVEL',
    styleHint: 'Força • Mjolnir e Trovão',
    speed: 360,
    jump: 960,
    power: 1.16,
    hp: MAX_HP,
    c1: '#475569',
    c2: '#1e3a8a',
    accent: '#e2e8f0',
    cape: '#b91c1c',
    skin: '#f3c6a0',
    superName: 'TEMPESTADE DE ASGARD',
    moves: [
      ['Arremesso do Mjolnir', 'Especial (Neutro)'],
      ['Chamado do Trovão', 'Frente/Cima + Esp.'],
      ['Investida de Asgard', 'Trás + Esp.'],
      ['Super: Tempestade de Asgard', 'Botão Super (Barra 100%)']
    ]
  },
  hulk: {
    id: 'hulk',
    name: 'HULK',
    universe: 'MARVEL',
    styleHint: 'Tanque • Esmaga e Terremoto',
    speed: 310,
    jump: 930,
    power: 1.26,
    hp: 115,
    c1: '#22c55e',
    c2: '#7e22ce',
    accent: '#a3e635',
    cape: null,
    skin: '#22c55e',
    superName: 'HULK ESMAGA!',
    moves: [
      ['Palma Sônica', 'Especial (Neutro)'],
      ['Salto Esmagador', 'Frente/Cima + Esp.'],
      ['Terremoto Gama', 'Trás + Esp.'],
      ['Super: HULK ESMAGA!', 'Botão Super (Barra 100%)']
    ]
  },
  thanos: {
    id: 'thanos',
    name: 'THANOS',
    universe: 'MARVEL',
    styleHint: 'Chefão Cósmico • Manopla',
    speed: 335,
    jump: 910,
    power: 1.24,
    hp: 130,
    isBoss: true,
    c1: '#3b0764',
    c2: '#eab308',
    accent: '#c084fc',
    cape: null,
    skin: '#7e22ce',
    superName: 'IMPACTO DO INFINITO',
    moves: [
      ['Joia do Poder', 'Especial'],
      ['Soco Titânico', 'Avanço'],
      ['Super: Impacto do Infinito', '100%']
    ]
  },
  darkseid: {
    id: 'darkseid',
    name: 'DARKSEID',
    universe: 'DC',
    styleHint: 'Chefão Cósmico • Raios Ômega',
    speed: 330,
    jump: 900,
    power: 1.24,
    hp: 130,
    isBoss: true,
    c1: '#334155',
    c2: '#1e3a8a',
    accent: '#ef4444',
    cape: null,
    skin: '#64748b',
    superName: 'FÚRIA ÔMEGA',
    moves: [
      ['Raios Ômega', 'Especial'],
      ['Investida de Apokolips', 'Avanço'],
      ['Super: Fúria Ômega', '100%']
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
  const pair = [id1, id2].sort().join('_');
  const custom = {
    batman_spiderman: ['Gotham não precisa de piadas, garoto.', 'Calma, morcegão! É só um treino amistoso!'],
    ironman_superman: ['Vamos ver o que essa armadura aguenta.', 'Prepare-se, escoteiro: tecnologia vence força!'],
    wolverine_wonderwoman: ['A verdade corta mais fundo que garras.', 'Quero ver segurar meu adamantium, princesa!'],
    flash_spiderman: ['Já terminei antes de você piscar!', 'Rápido, mas eu tenho sentido-aranha!'],
    superman_thor: ['Um deus contra o Homem de Aço. Justo.', 'Que os trovões decidam, filho de Krypton!'],
    hulk_superman: ['HULK ESMAGA ESCOTEIRO!', 'Respire fundo, grandão. Não quero te machucar.'],
    greenlantern_ironman: ['Meu anel contra sua armadura, Stark.', 'Vontade não vence repulsores, Lanterna!'],
    batman_ironman: ['Dinheiro não substitui disciplina, Stark.', 'Que tal comparar nossos brinquedos, Wayne?']
  };
  if (custom[pair]) return id1 < id2 ? custom[pair] : [custom[pair][1], custom[pair][0]];
  const defaults = {
    batman: 'Eu sou a noite. Prepare-se.',
    superman: 'Não vou pegar pesado… muito.',
    wonderwoman: 'Por Themyscira, mostre sua honra!',
    spiderman: 'Hora do show! Cadê a câmera?',
    wolverine: 'SNIKT! Vamos acabar logo com isso.',
    ironman: 'JARVIS, aumente a potência dos repulsores.',
    flash: 'Corra o quanto quiser, eu chego antes!',
    greenlantern: 'Em plena luz ou em noite escura…',
    thor: 'Pelo trovão de Asgard!',
    hulk: 'HULK ESMAGAR!',
    thanos: 'O equilíbrio do multiverso é inevitável!',
    darkseid: 'Ajoelhe-se diante dos Raios Ômega!'
  };
  return [defaults[id1] || 'Vamos lutar!', defaults[id2] || 'Estou pronto!'];
}

export function getVictoryQuote(id) {
  const q = {
    batman: 'A estratégia sempre vence a força bruta.',
    superman: 'Enquanto houver esperança, a justiça prevalece.',
    wonderwoman: 'Uma batalha digna dos deuses!',
    spiderman: 'Com grandes combos vêm grandes responsabilidades!',
    wolverine: 'Eu sou o melhor no que eu faço, cara.',
    ironman: 'Mais uma vitória brilhante para as Indústrias Stark!',
    flash: 'Nem deu tempo de suar!',
    greenlantern: 'A vontade é a arma mais poderosa do universo.',
    thor: 'Vitória digna do Valhalla!',
    hulk: 'HULK MAIS FORTE!',
    thanos: 'Equilíbrio perfeito, como tudo deve ser.',
    darkseid: 'Apokolips reina sobre todos os mundos!'
  };
  return q[id] || 'Vitória espetacular!';
}
