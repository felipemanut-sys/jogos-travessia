// Quadro de Medalhas (Conquistas) do Super Fight!

export const MEDALS = [
  {
    id: 'untouchable',
    icon: '🛡️',
    name: 'Intocável',
    desc: 'Vencer um round sem sofrer dano'
  },
  {
    id: 'arcadeChamp',
    icon: '🏆',
    name: 'Campeão do Fliperama',
    desc: 'Concluir o Torneio Fliperama'
  },
  {
    id: 'survivor5',
    icon: '🔥',
    name: 'Sobrevivente',
    desc: 'Alcançar 5 vitórias seguidas na Sobrevivência'
  },
  {
    id: 'comboMaster',
    icon: '⚡',
    name: 'Mestre do Combo',
    desc: 'Acertar um combo de 4+ golpes'
  },
  {
    id: 'maxPower',
    icon: '💥',
    name: 'Poder Máximo',
    desc: 'Finalizar um round com Golpe Especial'
  },
  {
    id: 'altStyle',
    icon: '🎨',
    name: 'Outro Estilo',
    desc: 'Vencer uma luta usando Traje Alternativo'
  },
  {
    id: 'cosmicForce',
    icon: '🌌',
    name: 'Força Cósmica',
    desc: 'Vencer uma luta jogando com Thanos ou Darkseid'
  },
  {
    id: 'comeback',
    icon: '❤️‍🔥',
    name: 'Vira-Jogo',
    desc: 'Vencer um round com menos de 20% de vida'
  }
];

export function getMedalById(id) {
  return MEDALS.find((m) => m.id === id) || null;
}
