// Retratos ilustrados (Ondas 1 e 3 — Caps. 1 a 5) com fallback automático em SVG

export const PORTRAIT_IMAGES = {
  // Onda 1 (Cap. 1)
  batnoam:        './assets/retratos/batnoam.webp',
  adon:           './assets/retratos/adon.webp',
  milki:          './assets/retratos/milki.webp',
  pratico:        './assets/retratos/pratico.webp',
  neferet:        './assets/retratos/neferet.webp',
  sinete:         './assets/retratos/sinete.webp',

  // Onda 3 (Cap. 2 + Elissa)
  hanon:          './assets/retratos/hanon.webp',
  bomilcar:       './assets/retratos/bomilcar.webp',
  mago_gadir:     './assets/retratos/mago_gadir.webp',
  aruns:          './assets/retratos/aruns.webp',
  kallisto:       './assets/retratos/kallisto.webp',
  elissa:         './assets/retratos/elissa.webp',

  // Onda 3 (Cap. 3 + Biblos)
  arishat:        './assets/retratos/arishat.webp',
  hasdrubal:      './assets/retratos/hasdrubal.webp',
  demetrio:       './assets/retratos/demetrio.webp',
  nicias:         './assets/retratos/nicias.webp',
  quinto_fabio:   './assets/retratos/quinto_fabio.webp',
  biblos_mestre:  './assets/retratos/biblos_mestre.webp',

  // Onda 3 (Cap. 4 + Cítio)
  mago_zakar:     './assets/retratos/mago_zakar.webp',
  sofonisba:      './assets/retratos/sofonisba.webp',
  cipiao:         './assets/retratos/cipiao.webp',
  hamilcar:       './assets/retratos/hamilcar.webp',
  berenice:       './assets/retratos/berenice.webp',
  citio_merc:     './assets/retratos/citio_merc.webp',

  // Onda 3 (Cap. 5 + Rodes)
  aurelia:        './assets/retratos/aurelia.webp',
  marco_lucio:    './assets/retratos/marco_lucio.webp',
  hiempsal:       './assets/retratos/hiempsal.webp',
  claudia_helena: './assets/retratos/claudia_helena.webp',
  abdalonimo:     './assets/retratos/abdalonimo.webp',
  nikias:         './assets/retratos/nikias.webp'
};

const PALETAS = {
  // Capítulo 1
  batnoam:        '#6e2753',
  adon:           '#132c42',
  milki:          '#7c2d12',
  biblos_mestre:  '#1e5631',
  neferet:        '#0f766e',
  citio_merc:     '#9a3412',
  nikias:         '#1d4ed8',
  elissa:         '#881337',

  // Capítulo 2
  hanon:          '#5b2149',
  kallisto:       '#1d4ed8',
  bomilcar:       '#132c42',
  aruns:          '#9a3412',
  mago_gadir:     '#78350f',

  // Capítulo 3
  arishat:        '#6e2753',
  demetrio:       '#0f766e',
  nicias:         '#2563eb',
  quinto_fabio:   '#991b1b',
  hasdrubal:      '#1e3a5f',

  // Capítulo 4
  mago_zakar:     '#4c1d3d',
  sofonisba:      '#831843',
  cipiao:         '#7f1d1d',
  hamilcar:       '#78350f',
  berenice:       '#0f766e',

  // Capítulo 5
  aurelia:        '#6e2753',
  marco_lucio:    '#7f1d1d',
  hiempsal:       '#92400e',
  claudia_helena: '#0f766e',
  abdalonimo:     '#4c1d95'
};

const PELE = {
  neferet:        '#c68652',
  hanon:          '#d8a57a',
  bomilcar:       '#cf9a6e',
  mago_gadir:     '#d39f74',
  aruns:          '#dfaf87',
  kallisto:       '#e6bc98',
  arishat:        '#d9a67c',
  demetrio:       '#d29c6e',
  nicias:         '#e5ba96',
  quinto_fabio:   '#e4b792',
  hasdrubal:      '#cfa076',
  mago_zakar:     '#d6a176',
  sofonisba:      '#deb089',
  cipiao:         '#e5bc9a',
  hamilcar:       '#c78d60',
  berenice:       '#cf986b',
  aurelia:        '#dfb089',
  marco_lucio:    '#e6bd9a',
  hiempsal:       '#cb9468',
  claudia_helena: '#d9a479',
  abdalonimo:     '#d39f73'
};

const CABELO_GRISALHO = new Set([
  'adon',
  'biblos_mestre',
  'bomilcar',
  'mago_gadir',
  'demetrio',
  'hasdrubal',
  'hamilcar',
  'abdalonimo'
]);

export function getPortraitSVG(id) {
  if (PORTRAIT_IMAGES[id]) {
    return `<img src="${PORTRAIT_IMAGES[id]}" alt="${id}" class="w-full h-full object-cover rounded-xl border-2 border-[#c8963e] shadow-sm bg-[#132c42]" loading="eager" decoding="async" />`;
  }

  const bg = PALETAS[id] || '#132c42';
  const skin = PELE[id] || '#e2b48d';
  const hair = CABELO_GRISALHO.has(id) ? '#cbd5e1' : '#291d14';

  const detalhe = id === 'kallisto'
    ? '<path d="M19,21 Q32,14 45,21" fill="none" stroke="#fde68a" stroke-width="2.2"/>'
    : id === 'bomilcar' || id === 'hasdrubal'
    ? '<path d="M22,36 Q32,42 42,36" fill="none" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>'
    : id === 'aruns'
    ? '<rect x="20" y="13" width="24" height="5" rx="2.5" fill="#c8963e" opacity="0.9"/>'
    : id === 'mago_gadir'
    ? '<circle cx="32" cy="49" r="4" fill="#c8963e"/>'
    : id === 'arishat' || id === 'aurelia'
    ? '<path d="M18,22 Q32,12 46,22" fill="none" stroke="#c8963e" stroke-width="2.5"/><circle cx="32" cy="15" r="2.2" fill="#fde68a"/>'
    : id === 'quinto_fabio' || id === 'marco_lucio'
    ? '<path d="M22,46 L42,58" stroke="#991b1b" stroke-width="3.2" opacity="0.85"/>'
    : id === 'demetrio'
    ? '<rect x="24" y="47" width="16" height="6" rx="2" fill="#c8963e" opacity="0.9"/>'
    : id === 'nicias'
    ? '<path d="M20,19 Q32,14 44,19" fill="none" stroke="#93c5fd" stroke-width="2"/>'
    : id === 'cipiao'
    ? '<path d="M18,20 C20,9 44,9 46,20 Z" fill="#b45309" stroke="#fde68a" stroke-width="1.2"/>'
    : id === 'sofonisba'
    ? '<path d="M19,22 Q32,14 45,22" fill="none" stroke="#f9a8d4" stroke-width="2.2"/>'
    : id === 'berenice' || id === 'claudia_helena'
    ? '<circle cx="32" cy="15" r="2.5" fill="#fde68a"/><path d="M21,21 Q32,15 43,21" fill="none" stroke="#5eead4" stroke-width="2"/>'
    : id === 'hamilcar' || id === 'abdalonimo'
    ? '<path d="M22,36 Q32,43 42,36" fill="none" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>'
    : id === 'hiempsal'
    ? '<rect x="20" y="13" width="24" height="5" rx="2" fill="#d97706" opacity="0.9"/>'
    : id === 'mago_zakar'
    ? '<path d="M24,48 L40,48" stroke="#c8963e" stroke-width="3" stroke-linecap="round"/>'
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
