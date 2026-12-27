// Retratos SVG dos personagens de Rota Fenícia (Cap. 1 e Cap. 2)

const PALETAS = {
  // Capítulo 1
  batnoam:       '#6e2753',
  adon:          '#132c42',
  milki:         '#7c2d12',
  biblos_mestre: '#1e5631',
  neferet:       '#0f766e',
  citio_merc:    '#9a3412',
  nikias:        '#1d4ed8',
  elissa:        '#881337',

  // Capítulo 2
  hanon:         '#5b2149',
  kallisto:      '#1d4ed8',
  bomilcar:      '#132c42',
  aruns:         '#9a3412',
  mago_gadir:    '#78350f'
};

const PELE = {
  neferet:    '#c68652',
  hanon:      '#d8a57a',
  bomilcar:   '#cf9a6e',
  mago_gadir: '#d39f74',
  aruns:      '#dfaf87',
  kallisto:   '#e6bc98'
};

const CABELO_GRISALHO = new Set(['adon', 'biblos_mestre', 'bomilcar', 'mago_gadir']);

export function getPortraitSVG(id) {
  const bg = PALETAS[id] || '#132c42';
  const skin = PELE[id] || '#e2b48d';
  const hair = CABELO_GRISALHO.has(id) ? '#cbd5e1' : '#291d14';
  const detalhe = id === 'kallisto'
    ? '<path d="M19,21 Q32,14 45,21" fill="none" stroke="#fde68a" stroke-width="2.2"/>'
    : id === 'bomilcar'
    ? '<path d="M22,36 Q32,42 42,36" fill="none" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>'
    : id === 'aruns'
    ? '<rect x="20" y="13" width="24" height="5" rx="2.5" fill="#c8963e" opacity="0.9"/>'
    : id === 'mago_gadir'
    ? '<circle cx="32" cy="49" r="4" fill="#c8963e"/>'
    : '';

  return `<svg viewBox="0 0 64 64" class="w-full h-full rounded-xl border-2 border-[#c8963e] shadow-sm">
    <rect width="64" height="64" fill="${bg}"/>
    <circle cx="32" cy="26" r="13" fill="${skin}"/>
    <path d="M16,58 C16,44 48,44 48,58 Z" fill="#f6ecd9" opacity="0.92"/>
    <path d="M19,23 C19,12 45,12 45,23 C42,18 22,18 19,23 Z" fill="${hair}"/>
    ${detalhe}
    <circle cx="27" cy="26" r="1.8" fill="#1f1712"/>
    <circle cx="37" cy="26" r="1.8" fill="#1f1712"/>
    <path d="M28,33 Q32,36 36,33" fill="none" stroke="#6b3e26" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}
