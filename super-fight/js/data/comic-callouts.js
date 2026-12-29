// Dados de cortes de Golpe Especial e falas rápidas pré-Round 1 (12 personagens)

export const SPECIAL_CALLOUTS = {
  batman: {
    name: 'NOITE DE GOTHAM!',
    band: '#1e293b',
    accent: '#ffd21f',
    text: '#ffd21f'
  },
  superman: {
    name: 'IMPACTO SOLAR!',
    band: '#1d4ed8',
    accent: '#facc15',
    text: '#fef08a'
  },
  wonderwoman: {
    name: 'FÚRIA DE THEMYSCIRA!',
    band: '#b91c1c',
    accent: '#facc15',
    text: '#fef08a'
  },
  flash: {
    name: 'IMPACTO INFINITO!',
    band: '#dc2626',
    accent: '#fde047',
    text: '#fef08a'
  },
  greenlantern: {
    name: 'FORÇA DE VONTADE!',
    band: '#15803d',
    accent: '#86efac',
    text: '#ecfdf5'
  },
  spiderman: {
    name: 'FRENESI ARACNÍDEO!',
    band: '#dc2626',
    accent: '#3b82f6',
    text: '#ffffff'
  },
  wolverine: {
    name: 'FÚRIA BERSERKER!',
    band: '#eab308',
    accent: '#1d4ed8',
    text: '#0b0c12'
  },
  ironman: {
    name: 'UNIBEAM MÁXIMO!',
    band: '#b91c1c',
    accent: '#38bdf8',
    text: '#fef08a'
  },
  thor: {
    name: 'TEMPESTADE DE ASGARD!',
    band: '#1e3a8a',
    accent: '#93c5fd',
    text: '#fef08a'
  },
  hulk: {
    name: 'HULK ESMAGA!',
    band: '#15803d',
    accent: '#a855f7',
    text: '#ecfccb'
  },
  thanos: {
    name: 'IMPACTO DO INFINITO!',
    band: '#581c87',
    accent: '#facc15',
    text: '#fde047'
  },
  darkseid: {
    name: 'FÚRIA ÔMEGA!',
    band: '#1e293b',
    accent: '#ef4444',
    text: '#fca5a5'
  }
};

export function getSpecialCallout(heroId) {
  return SPECIAL_CALLOUTS[heroId] || {
    name: 'GOLPE ESPECIAL!',
    band: '#ffd21f',
    accent: '#ffffff',
    text: '#e52521'
  };
}

// Duelos clássicos (chaves em ordem alfabética: [idA, idB].sort().join('_'))
const RIVAL_DUELS = {
  batman_superman: [
    'Você sangra, Clark? Hoje vamos descobrir.',
    'Não quero te machucar, Bruce. Recue!'
  ],
  ironman_thanos: [
    'Eu sou o Homem de Ferro. E isso acaba agora!',
    'Sua armadura não passa de poeira diante da Manopla.'
  ],
  darkseid_superman: [
    'A Terra se ajoelhará diante de Apokolips!',
    'Enquanto eu estiver de pé, Darkseid, jamais!'
  ],
  hulk_thor: [
    'HULK É O VINGADOR MAIS FORTE!',
    'Veremos se aguentas o trovão de Asgard, amigo!'
  ],
  batman_spiderman: [
    'Gotham não precisa de piadas, garoto.',
    'Calma, morcegão! É só um treino amistoso!'
  ],
  darkseid_wonderwoman: [
    'Sua espada nada pode contra um deus de Apokolips!',
    'Já derrubei deuses piores que você, Darkseid!'
  ],
  darkseid_greenlantern: [
    'Sua luz verde será esmagada pela Equação Antivida!',
    'Nenhum mal escapará da minha visão!'
  ],
  flash_superman: [
    'Aposto que eu chego antes, Azulão!',
    'Velocidade é ótima, Barry, mas cuidado com o impacto.'
  ],
  ironman_superman: [
    'Prepare-se, escoteiro: tecnologia vence força!',
    'Vamos ver o que essa armadura aguenta, Stark.'
  ],
  wolverine_wonderwoman: [
    'Quero ver segurar meu adamantium, princesa!',
    'A verdade corta mais fundo que suas garras!'
  ],
  batman_ironman: [
    'Dinheiro não substitui disciplina, Stark.',
    'Que tal comparar nossos brinquedos, Wayne?'
  ],
  flash_spiderman: [
    'Já terminei antes mesmo de você piscar!',
    'Rápido, mas eu tenho sentido-aranha!'
  ],
  superman_thor: [
    'Um deus contra o Homem de Aço. Justo.',
    'Que os trovões decidam, filho de Krypton!'
  ],
  hulk_superman: [
    'HULK ESMAGA ESCOTEIRO!',
    'Respire fundo, grandão. Não quero te machucar.'
  ],
  greenlantern_ironman: [
    'Meu anel contra sua armadura, Stark.',
    'Vontade não vence repulsores, Lanterna!'
  ]
};

const GENERIC_QUOTES = {
  batman: 'Eu sou a noite. Prepare-se.',
  superman: 'Pela justiça, não vou recuar!',
  wonderwoman: 'Por Themyscira, mostre sua honra!',
  flash: 'Piscou, perdeu! Vamos nessa!',
  greenlantern: 'Em plena luz ou em noite escura…',
  spiderman: 'Hora do show! Cadê a câmera?',
  wolverine: 'SNIKT! Vamos acabar logo com isso.',
  ironman: 'JARVIS, potência máxima nos repulsores!',
  thor: 'Pelo poder do Mjolnir e de Asgard!',
  hulk: 'HULK ESMAGAR!',
  thanos: 'O equilíbrio do universo é inevitável!',
  darkseid: 'Ajoelhe-se diante dos Raios Ômega!'
};

// Retorna { lines: [falaP1, falaP2], isClassic: boolean }
export function getRivalIntroDialogue(id1, id2) {
  const pair = [id1, id2].sort().join('_');
  if (RIVAL_DUELS[pair]) {
    const ordered = id1 < id2 ? RIVAL_DUELS[pair] : [RIVAL_DUELS[pair][1], RIVAL_DUELS[pair][0]];
    return { lines: ordered, isClassic: true };
  }
  return {
    lines: [GENERIC_QUOTES[id1] || 'Vamos lutar!', GENERIC_QUOTES[id2] || 'Estou pronto!'],
    isClassic: false
  };
}
