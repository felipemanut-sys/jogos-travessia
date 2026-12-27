// Cenários SVG dos portos e mapa náutico do Mediterrâneo Oriental (viewBox 1000x560)

const PORT_THEMES = {
  tiro:   { sky: '#f2b880', sea: '#164268', accent: '#6e2753', label: 'Ilha Muralhada de Tiro · Fenícia' },
  biblos: { sky: '#9ec5e6', sea: '#194a75', accent: '#2f6f4e', label: 'Porto dos Cedros · Biblos' },
  tanis:  { sky: '#f6cf8a', sea: '#2c6b68', accent: '#c8963e', label: 'Armazéns do Delta do Nilo · Tânis' },
  citio:  { sky: '#e8b384', sea: '#184e77', accent: '#b85636', label: 'Forjas de Cobre · Cítio (Chipre)' },
  rodes:  { sky: '#8fc1e8', sea: '#165282', accent: '#2b5998', label: 'Colina Helênica · Ilha de Rodes' }
};

export function getPortSVG(id) {
  const themes = PORT_THEMES[id] || {
    sky: '#f2b880',
    sea: '#164268',
    accent: '#6e2753',
    label: 'Mediterrâneo Antigo'
  };

  const extra = id === 'tanis'
    ? `<polygon points="110,250 185,145 260,250" fill="#d4b078"/><polygon points="220,250 280,175 340,250" fill="#c29b61"/><rect x="650" y="185" width="190" height="65" fill="#d9be92"/>`
    : id === 'rodes'
    ? `<rect x="640" y="165" width="160" height="85" fill="#f3ead8"/><polygon points="630,165 720,125 810,165" fill="#d9cbb3"/><rect x="660" y="175" width="14" height="75" fill="#e2d5be"/><rect x="713" y="175" width="14" height="75" fill="#e2d5be"/><rect x="766" y="175" width="14" height="75" fill="#e2d5be"/>`
    : id === 'biblos'
    ? `<polygon points="660,250 695,145 730,250" fill="#2d5a3c"/><polygon points="715,250 755,130 795,250" fill="#234930"/><rect x="560" y="185" width="90" height="65" fill="#dfd0b8"/>`
    : id === 'citio'
    ? `<path d="M580,250 Q690,150 820,250 Z" fill="#a8643c"/><rect x="640" y="190" width="90" height="60" fill="#d4b08c"/><circle cx="685" cy="175" r="14" fill="#d97706" opacity="0.45"/>`
    : `<rect x="620" y="165" width="200" height="85" fill="#dfd0b8"/><rect x="640" y="135" width="55" height="115" fill="#cbb799"/><rect x="745" y="145" width="60" height="105" fill="#cbb799"/>`;

  return `<svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" class="w-full h-full">
    <defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${themes.sky}"/><stop offset="100%" stop-color="#f8e6c6"/></linearGradient></defs>
    <rect width="1000" height="260" fill="url(#sky-${id})"/>
    <circle cx="170" cy="82" r="36" fill="#fff3c4" opacity="0.88"/>
    <path d="M0,250 Q260,180 520,235 T1000,220 L1000,260 L0,260 Z" fill="#b7966b" opacity="0.52"/>
    ${extra}
    <rect x="0" y="250" width="1000" height="170" fill="${themes.sea}"/>
    <path d="M0,285 Q120,275 240,285 T480,285 T720,285 T1000,285" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.22"/>
    <rect x="0" y="245" width="1000" height="16" fill="#8b6b43"/>
    <g transform="translate(360, 265)" class="ship-bob">
      <path d="M-55,0 Q0,34 55,0 L42,24 Q0,40 -42,24 Z" fill="#6b3e26" stroke="#3b2012" stroke-width="2"/>
      <line x1="0" y1="0" x2="0" y2="-68" stroke="#4a2b18" stroke-width="4"/>
      <path d="M-42,-56 Q0,-66 42,-56 Q34,-26 42,-8 Q0,-16 -42,-8 Q-34,-26 -42,-56 Z" fill="#f6ecd9" stroke="${themes.accent}" stroke-width="2.5"/>
      <circle cx="0" cy="-32" r="8" fill="${themes.accent}" opacity="0.88"/>
    </g>
    <text x="500" y="395" text-anchor="middle" fill="#f6ecd9" font-family="Cinzel, serif" font-size="18" font-weight="700" opacity="0.9">${themes.label}</text>
  </svg>`;
}

export function getMapSVG({ state, ports, routes, portosAto1, isModal = false }) {
  const unlocked = state.ato >= 2 ? Object.keys(ports) : portosAto1;
  const currentPort = ports[state.port] || Object.values(ports)[0];
  const sx = state.screen === 'sea' ? state.shipPos.x : currentPort.x;
  const sy = state.screen === 'sea' ? state.shipPos.y : currentPort.y;

  const routeLines = Object.entries(routes).map(([k, r]) => {
    const [a, b] = k.split('-');
    if (!unlocked.includes(a) || !unlocked.includes(b)) return '';
    const d = r.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
    const active = state.screen === 'sea' && (
      (state.sailFrom === a && state.sailTo === b) ||
      (state.sailFrom === b && state.sailTo === a)
    );
    return `<path d="${d}" fill="none" stroke="${active ? '#fde68a' : '#f6ecd9'}" stroke-width="${active ? 3.5 : 1.6}" stroke-dasharray="6,6" opacity="${active ? 0.95 : 0.45}"/>`;
  }).join('');

  const portNodes = Object.values(ports).map(p => {
    const open = unlocked.includes(p.id);
    const cur = state.port === p.id && state.screen !== 'sea';
    const clickAttr = (isModal && open && !cur)
      ? `data-action="zarpar-mapa" data-port="${p.id}" style="cursor:pointer"`
      : '';
    return `<g ${clickAttr} opacity="${open ? 1 : 0.35}">
      <circle cx="${p.x}" cy="${p.y}" r="${cur ? 11 : 8}" fill="${cur ? '#fde68a' : '#b85636'}" stroke="#f6ecd9" stroke-width="2.5"/>
      <rect x="${p.x - 42}" y="${p.y - 30}" width="84" height="18" rx="6" fill="#132c42" opacity="0.9"/>
      <text x="${p.x}" y="${p.y - 17}" text-anchor="middle" fill="#f6ecd9" font-size="12" font-weight="700">${p.nome}</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" class="w-full h-full">
    <defs><radialGradient id="seaGrad" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#1e5684"/><stop offset="100%" stop-color="#0f2c4a"/></radialGradient></defs>
    <rect width="1000" height="560" fill="url(#seaGrad)"/>
    <path d="M0,0 L760,0 L740,70 L560,95 L320,85 L150,115 L0,105 Z" fill="#c9b28a" stroke="#8c734c" stroke-width="2"/>
    <text x="350" y="45" fill="#4a3721" font-family="Cinzel, serif" font-size="16" font-weight="700">ANATÓLIA</text>
    <path d="M180,130 L225,125 L230,160 L190,170 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <path d="M475,185 L555,175 L595,165 L580,205 L525,220 L470,210 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="530" y="238" text-anchor="middle" fill="#f6ecd9" font-size="12" font-weight="700" opacity="0.88">CHIPRE</text>
    <path d="M760,0 L1000,0 L1000,560 L795,560 L785,430 L805,280 L820,165 L750,80 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="895" y="235" text-anchor="middle" fill="#6e2753" font-family="Cinzel, serif" font-size="15" font-weight="700">FENÍCIA</text>
    <text x="915" y="115" text-anchor="middle" fill="#7c2d12" font-family="Cinzel, serif" font-size="14" font-weight="700">IMPÉRIO</text>
    <text x="915" y="135" text-anchor="middle" fill="#7c2d12" font-family="Cinzel, serif" font-size="14" font-weight="700">ASSÍRIO</text>
    <path d="M230,560 L260,475 L460,455 L540,435 L645,455 L795,470 L795,560 Z" fill="#dcc59c" stroke="#8c734c" stroke-width="2"/>
    <path d="M540,445 L515,560 M540,445 L545,560 M540,445 L575,560" stroke="#2c7a7b" stroke-width="4" opacity="0.72"/>
    <text x="545" y="535" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="18" font-weight="700">EGITO · DELTA DO NILO</text>
    <g transform="translate(30, 340)">
      <rect width="235" height="34" rx="10" fill="#132c42" opacity="0.85" stroke="#c8963e"/>
      <text x="117" y="22" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="700">← Rumo ao Oeste (futura Cartago)</text>
    </g>
    <g transform="translate(88, 475)">
      <circle r="30" fill="#132c42" opacity="0.72" stroke="#c8963e" stroke-width="1.5"/>
      <polygon points="0,-24 5,-5 24,0 5,5 0,24 -5,5 -24,0 -5,-5" fill="#fde68a" opacity="0.92"/>
      <text y="-34" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">N</text>
    </g>
    ${routeLines}
    ${portNodes}
    <g id="map-ship-group" transform="translate(${sx}, ${sy})">
      <g class="ship-bob">
        <path d="M-16,4 Q0,16 16,4 L12,11 Q0,18 -12,11 Z" fill="#6b3e26" stroke="#fde68a" stroke-width="1.5"/>
        <line x1="0" y1="4" x2="0" y2="-18" stroke="#f6ecd9" stroke-width="2"/>
        <path d="M-13,-14 Q0,-18 13,-14 L11,-2 Q0,-5 -11,-2 Z" fill="#f6ecd9" stroke="#6e2753" stroke-width="1.5"/>
      </g>
    </g>
  </svg>`;
}
