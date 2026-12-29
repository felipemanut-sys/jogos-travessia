// Dados de cortes de Golpe Especial e falas rápidas pré-Round 1 (20 lutadores originais)

export const SPECIAL_CALLOUTS = {
  vulto:    { name: 'NOITE SEM FIM!',      band: '#1e293b', accent: '#f59e0b', text: '#ffd21f' },
  helios:   { name: 'IMPACTO SOLAR!',      band: '#1d4ed8', accent: '#facc15', text: '#fef08a' },
  aurea:    { name: 'FÚRIA DE AURORA!',    band: '#b91c1c', accent: '#facc15', text: '#fef08a' },
  centelha: { name: 'CORRIDA INFINITA!',   band: '#dc2626', accent: '#fde047', text: '#fef08a' },
  lince:    { name: 'DANÇA FELINA!',       band: '#991b1b', accent: '#f8fafc', text: '#ffffff' },
  prisma:   { name: 'FEIXE PRISMÁTICO!',   band: '#0f766e', accent: '#5eead4', text: '#f0fdfa' },
  kodiak:   { name: 'TERREMOTO KODIAK!',   band: '#78350f', accent: '#f59e0b', text: '#fef08a' },
  forja:    { name: 'CANHÃO SUPREMO!',     band: '#44403c', accent: '#38bdf8', text: '#fef08a' },
  seiva:    { name: 'FÚRIA DA FLORESTA!',  band: '#15803d', accent: '#a3e635', text: '#ecfccb' },
  nebula:   { name: 'COLAPSO ESTELAR!',    band: '#581c87', accent: '#c084fc', text: '#f3e8ff' },
  quimera:  { name: 'FÚRIA QUIMÉRICA!',    band: '#9a3412', accent: '#fb923c', text: '#fef08a' },
  xenon:    { name: 'SOBRECARGA XÊNON!',   band: '#0e7490', accent: '#22d3ee', text: '#ecfeff' },
  valkiria: { name: 'TEMPESTADE RÚNICA!',  band: '#1e3a8a', accent: '#93c5fd', text: '#fef08a' },
  abissal:  { name: 'MAREMOTO ABISSAL!',   band: '#115e59', accent: '#38bdf8', text: '#e0f2fe' },
  sonica:   { name: 'GRITO SUPERSÔNICO!',  band: '#9d174d', accent: '#f472b6', text: '#fdf2f8' },
  cobra:    { name: 'BOTE LETAL!',         band: '#166534', accent: '#84cc16', text: '#ecfccb' },
  eclipse:  { name: 'ECLIPSE TOTAL!',      band: '#3b0764', accent: '#c084fc', text: '#fde047' },
  karkas:   { name: 'ERUPÇÃO BRUTAL!',     band: '#7f1d1d', accent: '#fb923c', text: '#fef08a' },
  phobos:   { name: 'PESADELO FINAL!',     band: '#4c0519', accent: '#f43f5e', text: '#ffe4e6' },
  tita:     { name: 'JUÍZO DO TITÃ!',      band: '#78350f', accent: '#facc15', text: '#fef08a' }
};

export function getSpecialCallout(heroId) {
  return SPECIAL_CALLOUTS[heroId] || {
    name: 'GOLPE ESPECIAL!',
    band: '#ffd21f',
    accent: '#ffffff',
    text: '#e52521'
  };
}

// Duelos clássicos entre os 20 lutadores originais (chaves em ordem alfabética)
const RIVAL_DUELS = {
  helios_vulto: [
    'Sua força solar não substitui tática, Hélios.',
    'Cuidado nas sombras, Vulto — hoje a luz vence!'
  ],
  eclipse_vulto: [
    'Você brinca nas sombras, mas eu sou o Eclipse!',
    'Já enfrentei a escuridão antes. Não me assusta.'
  ],
  helios_tita: [
    'Enquanto eu estiver de pé, Titã, você não passará!',
    'Sua pequena estrela será apagada agora!'
  ],
  forja_karkas: [
    'Minha armadura aguenta qualquer lava, Karkas!',
    'Vou derreter esse metal com um único golpe!'
  ],
  centelha_lince: [
    'Aposto que eu termino antes de você piscar!',
    'Veloz você é, mas meus reflexos não falham!'
  ],
  kodiak_valkiria: [
    'Sinta o peso da montanha, guerreira!',
    'Veremos se aguentas o trovão da minha lâmina!'
  ],
  aurea_phobos: [
    'Sua ilusão não abala uma guerreira de Aurora!',
    'Todos tremem diante de Phobos!'
  ],
  prisma_xenon: [
    'Minha luz controla qualquer descarga, Xênon.',
    'Vamos testar esse cristal contra 100% de carga!'
  ],
  abissal_seiva: [
    'As marés vão arrastar suas raízes, Seiva!',
    'A floresta resiste a qualquer tempestade!'
  ],
  cobra_quimera: [
    'Um bote preciso vence força cega, Quimera.',
    'Minhas garras cortam antes do seu veneno!'
  ],
  nebula_sonica: [
    'No vácuo estelar não existe som, Sônica.',
    'Então vou fazer a arena inteira vibrar!'
  ]
};

const GENERIC_QUOTES = {
  vulto: 'As sombras sempre atacam primeiro.',
  helios: 'Pela luz solar, não vou recuar!',
  aurea: 'Por Aurora, mostre sua honra!',
  centelha: 'Piscou, perdeu! Vamos nessa!',
  lince: 'Hora do show — tente me acompanhar!',
  prisma: 'Foco absoluto. Cristal ativado!',
  kodiak: 'Sinta a força da montanha!',
  forja: 'Sistemas armados. Potência máxima!',
  seiva: 'A natureza sempre cobra seu preço.',
  nebula: 'As estrelas já selaram o seu destino.',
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
