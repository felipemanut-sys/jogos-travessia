// Retratos SVG dos personagens de Rota Fenícia

const PALETAS = {
  batnoam:       '#6e2753',
  adon:          '#132c42',
  milki:         '#7c2d12',
  biblos_mestre: '#1e5631',
  neferet:       '#0f766e',
  citio_merc:    '#9a3412',
  nikias:        '#1d4ed8',
  elissa:        '#881337'
};

export function getPortraitSVG(id) {
  const bg = PALETAS[id] || '#132c42';
  const skin = id === 'neferet' ? '#c68652' : '#e2b48d';
  const hair = (id === 'adon' || id === 'biblos_mestre') ? '#cbd5e1' : '#291d14';

  return `<svg viewBox="0 0 64 64" class="w-full h-full rounded-xl border-2 border-[#c8963e] shadow-sm">
    <rect width="64" height="64" fill="${bg}"/>
    <circle cx="32" cy="26" r="13" fill="${skin}"/>
    <path d="M16,58 C16,44 48,44 48,58 Z" fill="#f6ecd9" opacity="0.92"/>
    <path d="M19,23 C19,12 45,12 45,23 C42,18 22,18 19,23 Z" fill="${hair}"/>
    <circle cx="27" cy="26" r="1.8" fill="#1f1712"/>
    <circle cx="37" cy="26" r="1.8" fill="#1f1712"/>
    <path d="M28,33 Q32,36 36,33" fill="none" stroke="#6b3e26" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}
