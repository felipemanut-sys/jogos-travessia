// Cenários ilustrados (Ondas 1 e 2 — Caps. 1 a 5) e mapas náuticos em Full HD com fallback em SVG

export const PORT_IMAGES = {
  // Onda 1 (Cap. 1 e reaproveitados nos Caps. 2–5)
  tiro:         './assets/portos/tiro.webp',
  biblos:       './assets/portos/biblos.webp',
  tanis:        './assets/portos/tanis.webp',
  citio:        './assets/portos/citio.webp',
  rodes:        './assets/portos/rodes.webp',

  // Onda 2 (Caps. 2 a 5)
  cartago:      './assets/portos/cartago.webp',
  utica:        './assets/portos/utica.webp',
  caere:        './assets/portos/caere.webp',
  siracusa:     './assets/portos/siracusa.webp',
  gadir:        './assets/portos/gadir.webp',
  ostia:        './assets/portos/ostia.webp',
  atenas:       './assets/portos/atenas.webp',
  alexandria:   './assets/portos/alexandria.webp',
  nova_cartago: './assets/portos/nova-cartago.webp'
};

export const CARTAGO_SITIADA_IMAGE = './assets/portos/cartago-sitiada.webp';

export const MAP_CAP1_IMAGE = './assets/mapas/cap1.webp';
export const MAP_IMAGES = {
  oriental:     './assets/mapas/cap1.webp',
  ocidental:    './assets/mapas/cap2.webp',
  completo:     './assets/mapas/cap3.webp',
  punicas:      './assets/mapas/cap4.webp',
  mare_nostrum: './assets/mapas/cap5.webp'
};
export const SHIP_SPRITE_IMAGE = './assets/sprites/navio.webp';

// Coordenadas calibradas sobre os 5 mapas ilustrados (viewBox 1000x560)
const MAP_PORT_COORDS = {
  oriental: {
    rodes:  { x: 188, y: 128 },
    citio:  { x: 615, y: 228 },
    biblos: { x: 795, y: 292 },
    tiro:   { x: 768, y: 342 },
    tanis:  { x: 505, y: 472 }
  },
  ocidental: {
    cartago:  { x: 678, y: 382 },
    utica:    { x: 640, y: 355 },
    caere:    { x: 748, y: 175 },
    siracusa: { x: 844, y: 372 },
    gadir:    { x: 132, y: 372 }
  },
  completo: {
    cartago:    { x: 416, y: 354 },
    siracusa:   { x: 512, y: 336 },
    ostia:      { x: 475, y: 226 },
    atenas:     { x: 675, y: 298 },
    alexandria: { x: 816, y: 444 }
  },
  punicas: {
    cartago:    { x: 532, y: 354 },
    utica:      { x: 492, y: 336 },
    siracusa:   { x: 644, y: 342 },
    gadir:      { x: 114, y: 354 },
    alexandria: { x: 942, y: 488 }
  },
  mare_nostrum: {
    gadir:        { x: 92,  y: 336 },
    nova_cartago: { x: 416, y: 354 },
    ostia:        { x: 475, y: 224 },
    alexandria:   { x: 814, y: 444 },
    tiro:         { x: 914, y: 365 }
  }
};

const MAP_ROUTE_PTS = {
  oriental: {
    'tiro-biblos':  [[768, 342], [786, 318], [795, 292]],
    'tiro-tanis':   [[768, 342], [712, 415], [618, 462], [505, 472]],
    'biblos-tanis': [[795, 292], [748, 385], [638, 452], [505, 472]],
    'tiro-citio':   [[768, 342], [692, 286], [615, 228]],
    'biblos-citio': [[795, 292], [705, 260], [615, 228]],
    'tanis-citio':  [[505, 472], [552, 355], [615, 228]],
    'citio-rodes':  [[615, 228], [410, 178], [188, 128]],
    'tiro-rodes':   [[768, 342], [535, 268], [355, 190], [188, 128]],
    'tanis-rodes':  [[505, 472], [358, 312], [188, 128]],
    'biblos-rodes': [[795, 292], [565, 232], [365, 175], [188, 128]]
  },
  ocidental: {
    'cartago-utica':    [[678, 382], [666, 358], [640, 355]],
    'cartago-caere':    [[678, 382], [706, 296], [712, 228], [748, 175]],
    'utica-caere':      [[640, 355], [680, 275], [705, 215], [748, 175]],
    'cartago-siracusa': [[678, 382], [755, 392], [844, 372]],
    'utica-siracusa':   [[640, 355], [728, 368], [844, 372]],
    'caere-siracusa':   [[748, 175], [775, 268], [860, 330], [844, 372]],
    'cartago-gadir':    [[678, 382], [595, 340], [420, 355], [245, 392], [132, 372]],
    'utica-gadir':      [[640, 355], [490, 338], [320, 375], [132, 372]],
    'caere-gadir':      [[748, 175], [645, 190], [520, 255], [365, 350], [235, 392], [132, 372]],
    'siracusa-gadir':   [[844, 372], [740, 398], [585, 342], [375, 365], [235, 392], [132, 372]]
  },
  completo: {
    'cartago-siracusa':   [[416, 354], [468, 365], [512, 336]],
    'cartago-ostia':      [[416, 354], [435, 295], [450, 250], [475, 226]],
    'siracusa-ostia':     [[512, 336], [492, 282], [475, 226]],
    'cartago-atenas':     [[416, 354], [528, 380], [615, 355], [675, 298]],
    'siracusa-atenas':    [[512, 336], [598, 345], [675, 298]],
    'ostia-atenas':       [[475, 226], [488, 295], [560, 352], [635, 342], [675, 298]],
    'cartago-alexandria': [[416, 354], [540, 405], [685, 425], [816, 444]],
    'siracusa-alexandria':[[512, 336], [625, 395], [735, 420], [816, 444]],
    'ostia-alexandria':   [[475, 226], [495, 305], [605, 388], [728, 420], [816, 444]],
    'atenas-alexandria':  [[675, 298], [732, 362], [778, 405], [816, 444]]
  },
  punicas: {
    'cartago-utica':       [[532, 354], [518, 335], [492, 336]],
    'cartago-siracusa':    [[532, 354], [592, 362], [644, 342]],
    'utica-siracusa':      [[492, 336], [568, 325], [644, 342]],
    'cartago-gadir':       [[532, 354], [462, 320], [330, 342], [202, 372], [114, 354]],
    'utica-gadir':         [[492, 336], [375, 326], [242, 365], [114, 354]],
    'siracusa-gadir':      [[644, 342], [562, 320], [412, 322], [250, 368], [114, 354]],
    'cartago-alexandria':  [[532, 354], [655, 412], [805, 445], [942, 488]],
    'utica-alexandria':    [[492, 336], [605, 385], [775, 435], [942, 488]],
    'siracusa-alexandria': [[644, 342], [755, 402], [860, 448], [942, 488]],
    'gadir-alexandria':    [[114, 354], [255, 365], [462, 325], [665, 405], [825, 448], [942, 488]]
  },
  mare_nostrum: {
    'gadir-nova_cartago':      [[92, 336], [198, 350], [320, 330], [416, 354]],
    'gadir-ostia':             [[92, 336], [218, 322], [350, 278], [435, 245], [475, 224]],
    'nova_cartago-ostia':      [[416, 354], [436, 292], [475, 224]],
    'gadir-alexandria':        [[92, 336], [225, 348], [428, 368], [625, 415], [814, 444]],
    'nova_cartago-alexandria': [[416, 354], [548, 405], [692, 422], [814, 444]],
    'ostia-alexandria':        [[475, 224], [492, 305], [615, 392], [735, 422], [814, 444]],
    'gadir-tiro':              [[92, 336], [240, 346], [442, 368], [660, 395], [835, 385], [914, 365]],
    'nova_cartago-tiro':       [[416, 354], [570, 388], [762, 388], [914, 365]],
    'ostia-tiro':              [[475, 224], [498, 305], [635, 378], [805, 382], [914, 365]],
    'alexandria-tiro':         [[814, 444], [868, 412], [914, 365]]
  }
};

export function getEffectivePortPos(portId, fallbackPort, mapRegion = 'oriental') {
  const regionMap = MAP_PORT_COORDS[mapRegion];
  if (regionMap && regionMap[portId]) {
    return regionMap[portId];
  }
  return { x: fallbackPort.x, y: fallbackPort.y };
}

export function getEffectiveRoutePts(a, b, fallbackPts, mapRegion = 'oriental') {
  const regionRoutes = MAP_ROUTE_PTS[mapRegion];
  if (regionRoutes) {
    const k1 = `${a}-${b}`;
    const k2 = `${b}-${a}`;
    if (regionRoutes[k1]) return regionRoutes[k1];
    if (regionRoutes[k2]) return [...regionRoutes[k2]].reverse();
  }
  return fallbackPts;
}

const PORT_THEMES = {
  // Capítulo 1
  tiro:         { sky: '#f2b880', sea: '#164268', accent: '#6e2753', label: 'Ilha Muralhada de Tiro · Fenícia' },
  biblos:       { sky: '#9ec5e6', sea: '#194a75', accent: '#2f6f4e', label: 'Porto dos Cedros · Biblos' },
  tanis:        { sky: '#f6cf8a', sea: '#2c6b68', accent: '#c8963e', label: 'Armazéns do Delta do Nilo · Tânis' },
  citio:        { sky: '#e8b384', sea: '#184e77', accent: '#b85636', label: 'Forjas de Cobre · Cítio (Chipre)' },
  rodes:        { sky: '#8fc1e8', sea: '#165282', accent: '#2b5998', label: 'Colina Helênica · Ilha de Rodes' },

  // Capítulo 2
  cartago:      { sky: '#f3bc7e', sea: '#143c60', accent: '#6e2753', label: 'Porto Duplo de Cartago · Norte da África' },
  utica:        { sky: '#a9cce3', sea: '#1b4f72', accent: '#c8963e', label: 'Cais Seguro de Útica · Golfo de Túnis' },
  caere:        { sky: '#e6b286', sea: '#1a496f', accent: '#9a3412', label: 'Oficinas Etruscas de Caere · Mar Tirreno' },
  siracusa:     { sky: '#8ec2eb', sea: '#155080', accent: '#1d4ed8', label: 'Porto Helênico de Siracusa · Sicília' },
  gadir:        { sky: '#e9c496', sea: '#103756', accent: '#78350f', label: 'Colunas de Melqart · Gadir (Hispânia)' },

  // Capítulo 3, 4 e 5
  ostia:        { sky: '#e9b88a', sea: '#18476e', accent: '#991b1b', label: 'Porto Romano de Óstia · Foz do Tibre' },
  atenas:       { sky: '#8fc5ee', sea: '#144e7d', accent: '#2563eb', label: 'Porto do Pireu · Atenas (Grécia)' },
  alexandria:   { sky: '#f5cd88', sea: '#1b5e63', accent: '#0f766e', label: 'Farol e Biblioteca · Alexandria (Egito)' },
  nova_cartago: { sky: '#f4c587', sea: '#164568', accent: '#92400e', label: 'Novo Cais de Nova Cartago · Reconstrução' }
};

export function getPortImageSrc(id, capId = 'cap1') {
  if (id === 'cartago') {
    if (capId === 'cap4') return CARTAGO_SITIADA_IMAGE;
    if (capId === 'cap5') return PORT_IMAGES.nova_cartago;
    return PORT_IMAGES.cartago;
  }
  return PORT_IMAGES[id] || null;
}

export function getPortSVG(id, capId = 'cap1') {
  const themes = PORT_THEMES[id] || {
    sky: '#f2b880',
    sea: '#164268',
    accent: '#6e2753',
    label: 'Mediterrâneo Antigo'
  };

  const imgSrc = getPortImageSrc(id, capId);
  if (imgSrc) {
    return `<div class="port-scene-wrap relative w-full h-full overflow-hidden">
      <img src="${imgSrc}" alt="${themes.label}" class="w-full h-full object-cover object-center block" loading="eager" decoding="async" />
    </div>`;
  }

  let extra = '';
  if (id === 'tanis') {
    extra = `<polygon points="110,250 185,145 260,250" fill="#d4b078"/><polygon points="220,250 280,175 340,250" fill="#c29b61"/><rect x="650" y="185" width="190" height="65" fill="#d9be92"/>`;
  } else if (id === 'rodes' || id === 'siracusa' || id === 'atenas') {
    extra = `<rect x="640" y="165" width="160" height="85" fill="#f3ead8"/><polygon points="630,165 720,125 810,165" fill="#d9cbb3"/><rect x="660" y="175" width="14" height="75" fill="#e2d5be"/><rect x="713" y="175" width="14" height="75" fill="#e2d5be"/><rect x="766" y="175" width="14" height="75" fill="#e2d5be"/>`;
  } else if (id === 'biblos') {
    extra = `<polygon points="660,250 695,145 730,250" fill="#2d5a3c"/><polygon points="715,250 755,130 795,250" fill="#234930"/><rect x="560" y="185" width="90" height="65" fill="#dfd0b8"/>`;
  } else if (id === 'citio' || id === 'caere') {
    extra = `<path d="M580,250 Q690,150 820,250 Z" fill="#a8643c"/><rect x="640" y="190" width="90" height="60" fill="#d4b08c"/><circle cx="685" cy="175" r="14" fill="#d97706" opacity="0.45"/>`;
  } else if (id === 'cartago') {
    extra = `<rect x="585" y="168" width="245" height="82" fill="#e2d1b3"/><path d="M650,250 A58,48 0 0 1 766,250 Z" fill="#143c60" opacity="0.78"/><rect x="612" y="136" width="46" height="114" fill="#cbb799"/><rect x="764" y="140" width="52" height="110" fill="#cbb799"/>`;
  } else if (id === 'nova_cartago') {
    extra = `<rect x="585" y="175" width="245" height="75" fill="#e9dac0"/><rect x="610" y="148" width="16" height="102" fill="#d2bfa0"/><rect x="655" y="148" width="16" height="102" fill="#d2bfa0"/><rect x="700" y="148" width="16" height="102" fill="#d2bfa0"/><line x1="775" y1="250" x2="775" y2="128" stroke="#78350f" stroke-width="5"/><line x1="775" y1="138" x2="828" y2="165" stroke="#78350f" stroke-width="4"/><rect x="810" y="165" width="28" height="20" fill="#d4b078"/>`;
  } else if (id === 'gadir') {
    extra = `<rect x="615" y="140" width="26" height="110" fill="#d9c6a5"/><rect x="755" y="140" width="26" height="110" fill="#d9c6a5"/><rect x="605" y="132" width="46" height="12" fill="#c8963e"/><rect x="745" y="132" width="46" height="12" fill="#c8963e"/><rect x="665" y="192" width="66" height="58" fill="#ccb48f"/>`;
  } else if (id === 'utica') {
    extra = `<rect x="610" y="182" width="185" height="68" fill="#e5d6bc"/><polygon points="620,182 665,152 710,182" fill="#c9ae82"/><rect x="725" y="156" width="48" height="94" fill="#d2be9d"/>`;
  } else if (id === 'ostia') {
    extra = `<rect x="595" y="172" width="235" height="78" fill="#dfc8a8"/><path d="M620,250 A22,28 0 0 1 664,250 Z M690,250 A22,28 0 0 1 734,250 Z M760,250 A22,28 0 0 1 804,250 Z" fill="#8b4d38" opacity="0.78"/><polygon points="590,172 712,138 835,172" fill="#b85636" opacity="0.88"/>`;
  } else if (id === 'alexandria') {
    extra = `<rect x="755" y="112" width="38" height="138" fill="#efe2c6"/><rect x="762" y="88" width="24" height="28" fill="#dfd0b2"/><circle cx="774" cy="80" r="12" fill="#fde68a" opacity="0.9"/><rect x="580" y="176" width="155" height="74" fill="#e6d6b8"/><polygon points="575,176 657,144 740,176" fill="#cbb799"/>`;
  } else {
    extra = `<rect x="620" y="165" width="200" height="85" fill="#dfd0b8"/><rect x="640" y="135" width="55" height="115" fill="#cbb799"/><rect x="745" y="145" width="60" height="105" fill="#cbb799"/>`;
  }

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

function getLandmassesOcidental() {
  return `
    <path d="M0,0 L420,0 L395,120 L315,195 L235,280 L155,345 L85,355 L0,335 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="165" y="125" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="16" font-weight="700">PENÍNSULA IBÉRICA</text>
    <text x="145" y="147" text-anchor="middle" fill="#7c2d12" font-size="11" font-weight="700">Minas de Prata e Estanho</text>
    <path d="M420,0 L690,0 L650,62 L515,75 L405,65 Z" fill="#cbb58e" stroke="#8c734c" stroke-width="2"/>
    <path d="M690,0 L1000,0 L1000,255 L930,275 L865,240 L795,205 L730,150 L685,78 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="855" y="95" text-anchor="middle" fill="#7c2d12" font-family="Cinzel, serif" font-size="15" font-weight="700">ETRÚRIA</text>
    <text x="855" y="114" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="13" font-weight="700">ITÁLIA</text>
    <path d="M578,108 L602,118 L598,172 L575,165 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="588" y="98" text-anchor="middle" fill="#f6ecd9" font-size="10" font-weight="700" opacity="0.88">CÓRSEGA</text>
    <path d="M555,190 L605,195 L600,290 L552,282 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="578" y="308" text-anchor="middle" fill="#f6ecd9" font-size="11" font-weight="700" opacity="0.88">SARDENHA</text>
    <path d="M745,320 L862,315 L848,382 L758,360 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="795" y="346" text-anchor="middle" fill="#1d4ed8" font-family="Cinzel, serif" font-size="12" font-weight="700">SICÍLIA</text>
    <path d="M0,415 L140,408 L295,425 L485,418 L555,365 L625,408 L675,470 L780,505 L940,520 L1000,560 L0,560 Z" fill="#dcc59c" stroke="#8c734c" stroke-width="2"/>
    <text x="360" y="515" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="17" font-weight="700">NORTE DA ÁFRICA · DOMÍNIO DE CARTAGO</text>
    <text x="688" y="268" text-anchor="middle" fill="#f6ecd9" font-family="Cinzel, serif" font-size="12" font-weight="700" opacity="0.58">MAR TIRRENO</text>
    <text x="75" y="392" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="700" opacity="0.9">ESTREITO</text>
    <g transform="translate(748, 452)">
      <rect width="228" height="32" rx="10" fill="#132c42" opacity="0.85" stroke="#c8963e"/>
      <text x="114" y="20" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">Rumo ao Leste (Tiro / Levante) →</text>
    </g>
    <g transform="translate(88, 488)">
      <circle r="28" fill="#132c42" opacity="0.72" stroke="#c8963e" stroke-width="1.5"/>
      <polygon points="0,-22 5,-5 22,0 5,5 0,22 -5,5 -22,0 -5,-5" fill="#fde68a" opacity="0.92"/>
      <text y="-32" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">N</text>
    </g>`;
}

function getLandmassesCompleto() {
  return `
    <path d="M165,0 L410,0 L405,65 L350,120 L385,185 L435,215 L415,248 L360,222 L305,155 L250,95 L180,60 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="295" y="54" text-anchor="middle" fill="#991b1b" font-family="Cinzel, serif" font-size="14" font-weight="700">ITÁLIA · ROMA</text>
    <path d="M128,150 L162,154 L158,225 L125,218 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <path d="M275,248 L368,242 L355,294 L288,280 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="322" y="266" text-anchor="middle" fill="#4a3721" font-size="10" font-weight="700">SICÍLIA</text>
    <path d="M475,0 L745,0 L710,95 L670,155 L655,222 L605,248 L575,205 L540,130 L495,70 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="602" y="92" text-anchor="middle" fill="#1d4ed8" font-family="Cinzel, serif" font-size="15" font-weight="700">GRÉCIA</text>
    <path d="M775,0 L1000,0 L1000,235 L865,240 L795,185 L780,95 Z" fill="#cbb58e" stroke="#8c734c" stroke-width="2"/>
    <text x="895" y="118" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="14" font-weight="700">ANATÓLIA</text>
    <path d="M625,318 L752,324 L746,348 L628,342 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="690" y="338" text-anchor="middle" fill="#4a3721" font-size="10" font-weight="700">CRETA</text>
    <path d="M0,360 L125,345 L188,355 L235,435 L395,465 L570,450 L745,452 L855,438 L950,455 L1000,445 L1000,560 L0,560 Z" fill="#dcc59c" stroke="#8c734c" stroke-width="2"/>
    <path d="M845,445 L825,560 M845,445 L858,560 M845,445 L888,560" stroke="#2c7a7b" stroke-width="3.5" opacity="0.72"/>
    <text x="235" y="518" text-anchor="middle" fill="#6e2753" font-family="Cinzel, serif" font-size="15" font-weight="700">CARTAGO · NORTE DA ÁFRICA</text>
    <text x="820" y="528" text-anchor="middle" fill="#0f766e" font-family="Cinzel, serif" font-size="15" font-weight="700">EGITO · DELTA</text>
    <text x="488" y="308" text-anchor="middle" fill="#f6ecd9" font-family="Cinzel, serif" font-size="12" font-weight="700" opacity="0.58">MAR JÔNICO</text>
    <text x="745" y="275" text-anchor="middle" fill="#f6ecd9" font-family="Cinzel, serif" font-size="11" font-weight="700" opacity="0.55">MAR EGEU</text>
    <g transform="translate(65, 488)">
      <circle r="28" fill="#132c42" opacity="0.72" stroke="#c8963e" stroke-width="1.5"/>
      <polygon points="0,-22 5,-5 22,0 5,5 0,22 -5,5 -22,0 -5,-5" fill="#fde68a" opacity="0.92"/>
      <text y="-32" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">N</text>
    </g>`;
}

function getLandmassesPunicas() {
  return `
    <path d="M0,0 L265,0 L240,125 L190,235 L135,305 L75,320 L0,295 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="115" y="112" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="14" font-weight="700">IBÉRIA</text>
    <text x="115" y="130" text-anchor="middle" fill="#0f766e" font-size="10" font-weight="700">Rota de Refúgio</text>
    <path d="M350,0 L620,0 L605,70 L560,135 L600,200 L565,245 L495,180 L435,105 L360,55 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="505" y="75" text-anchor="middle" fill="#991b1b" font-family="Cinzel, serif" font-size="14" font-weight="700">REPÚBLICA ROMANA</text>
    <path d="M365,155 L396,158 L392,230 L362,222 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <path d="M495,268 L585,264 L574,314 L506,298 Z" fill="#d8c198" stroke="#991b1b" stroke-width="2"/>
    <text x="540" y="286" text-anchor="middle" fill="#991b1b" font-size="10" font-weight="700">SICÍLIA</text>
    <path d="M685,0 L1000,0 L1000,195 L875,215 L775,205 L735,135 L695,70 Z" fill="#cbb58e" stroke="#8c734c" stroke-width="2"/>
    <path d="M0,385 L145,382 L270,395 L350,342 L435,388 L495,455 L645,465 L780,455 L885,438 L1000,455 L1000,560 L0,560 Z" fill="#dcc59c" stroke="#8c734c" stroke-width="2"/>
    <path d="M875,445 L855,560 M875,445 L885,560 M875,445 L912,560" stroke="#2c7a7b" stroke-width="3.5" opacity="0.72"/>
    <text x="390" y="518" text-anchor="middle" fill="#7f1d1d" font-family="Cinzel, serif" font-size="15" font-weight="700">CARTAGO SITIADA · GUERRAS PÚNICAS</text>
    <text x="855" y="528" text-anchor="middle" fill="#0f766e" font-family="Cinzel, serif" font-size="13" font-weight="700">EGITO NEUTRO</text>
    <circle cx="420" cy="390" r="56" fill="rgba(185,28,28,0.14)" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="7,6"/>
    <g transform="translate(345, 240)">
      <rect width="175" height="24" rx="8" fill="#7f1d1d" opacity="0.9" stroke="#fca5a5"/>
      <text x="87" y="16" text-anchor="middle" fill="#fef2f2" font-size="10" font-weight="700">⚔️ BLOQUEIO NAVAL ROMANO</text>
    </g>
    <g transform="translate(65, 488)">
      <circle r="28" fill="#132c42" opacity="0.72" stroke="#c8963e" stroke-width="1.5"/>
      <polygon points="0,-22 5,-5 22,0 5,5 0,22 -5,5 -22,0 -5,-5" fill="#fde68a" opacity="0.92"/>
      <text y="-32" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">N</text>
    </g>`;
}

function getLandmassesMareNostrum() {
  return `
    <path d="M0,0 L235,0 L215,125 L165,245 L115,305 L55,315 L0,295 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="105" y="125" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="14" font-weight="700">HISPÂNIA</text>
    <path d="M235,0 L565,0 L545,65 L470,125 L505,195 L465,245 L415,180 L380,105 L295,85 L220,75 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <text x="415" y="65" text-anchor="middle" fill="#991b1b" font-family="Cinzel, serif" font-size="15" font-weight="700">ROMA · ITÁLIA</text>
    <path d="M312,165 L340,168 L336,232 L308,224 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <path d="M430,262 L512,258 L502,304 L442,290 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <path d="M565,0 L1000,0 L1000,560 L908,560 L912,415 L922,325 L905,220 L780,210 L715,145 L665,205 L615,215 L585,125 Z" fill="#d3bd96" stroke="#8c734c" stroke-width="2"/>
    <text x="640" y="88" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="13" font-weight="700">GRÉCIA</text>
    <text x="820" y="110" text-anchor="middle" fill="#4a3721" font-family="Cinzel, serif" font-size="14" font-weight="700">ANATÓLIA</text>
    <text x="955" y="275" text-anchor="middle" fill="#6e2753" font-family="Cinzel, serif" font-size="12" font-weight="700">FENÍCIA</text>
    <path d="M645,295 L745,300 L740,320 L648,315 Z" fill="#d8c198" stroke="#8c734c" stroke-width="2"/>
    <path d="M0,382 L145,380 L285,392 L365,365 L445,425 L625,455 L780,455 L845,442 L912,462 L912,560 L0,560 Z" fill="#dcc59c" stroke="#8c734c" stroke-width="2"/>
    <path d="M820,455 L800,560 M820,455 L830,560 M820,455 L858,560" stroke="#2c7a7b" stroke-width="3.5" opacity="0.72"/>
    <text x="360" y="518" text-anchor="middle" fill="#92400e" font-family="Cinzel, serif" font-size="15" font-weight="700">ÁFRICA ROMANA · NOVA CARTAGO</text>
    <text x="805" y="532" text-anchor="middle" fill="#0f766e" font-family="Cinzel, serif" font-size="13" font-weight="700">EGITO ROMANO</text>
    <g transform="translate(525, 228)">
      <rect width="215" height="26" rx="10" fill="#132c42" opacity="0.82" stroke="#c8963e"/>
      <text x="107" y="17" text-anchor="middle" fill="#fde68a" font-family="Cinzel, serif" font-size="11" font-weight="700">MARE NOSTRUM · PAX ROMANA</text>
    </g>
    <g transform="translate(65, 488)">
      <circle r="28" fill="#132c42" opacity="0.72" stroke="#c8963e" stroke-width="1.5"/>
      <polygon points="0,-22 5,-5 22,0 5,5 0,22 -5,5 -22,0 -5,-5" fill="#fde68a" opacity="0.92"/>
      <text y="-32" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">N</text>
    </g>`;
}

function getDockedShipOffset(portId, mapRegion = 'oriental') {
  const byRegion = {
    oriental: {
      tiro:   { dx: -44, dy: 8 },
      biblos: { dx: -44, dy: 4 },
      tanis:  { dx: -48, dy: 0 },
      citio:  { dx: -42, dy: 18 },
      rodes:  { dx: 42, dy: 20 }
    },
    ocidental: {
      cartago:  { dx: 42, dy: -6 },
      utica:    { dx: -44, dy: -12 },
      caere:    { dx: -42, dy: 16 },
      siracusa: { dx: 42, dy: 12 },
      gadir:    { dx: 44, dy: 14 }
    },
    completo: {
      cartago:    { dx: 40, dy: -4 },
      siracusa:   { dx: 42, dy: 12 },
      ostia:      { dx: -42, dy: 14 },
      atenas:     { dx: 40, dy: 14 },
      alexandria: { dx: -42, dy: -16 }
    },
    punicas: {
      cartago:    { dx: 42, dy: -6 },
      utica:      { dx: -42, dy: -14 },
      siracusa:   { dx: 42, dy: 12 },
      gadir:      { dx: 44, dy: 14 },
      alexandria: { dx: -46, dy: -16 }
    },
    mare_nostrum: {
      gadir:        { dx: 44, dy: 12 },
      nova_cartago: { dx: 42, dy: -4 },
      ostia:        { dx: -42, dy: 14 },
      alexandria:   { dx: -44, dy: -16 },
      tiro:         { dx: -44, dy: 8 }
    }
  };
  const regionOffsets = byRegion[mapRegion];
  if (regionOffsets && regionOffsets[portId]) {
    return regionOffsets[portId];
  }
  return { dx: -42, dy: 10 };
}

export function getMapSVG({ state, ports, routes, portosAto1, mapRegion = 'oriental', isModal = false }) {
  const unlocked = state.ato >= 2 ? Object.keys(ports) : portosAto1;
  const currentPort = ports[state.port] || Object.values(ports)[0];
  const curPos = getEffectivePortPos(currentPort.id, currentPort, mapRegion);
  const dockedOffset = state.screen === 'sea' ? { dx: 0, dy: 0 } : getDockedShipOffset(currentPort.id, mapRegion);
  const sx = state.screen === 'sea' ? state.shipPos.x : curPos.x + dockedOffset.dx;
  const sy = state.screen === 'sea' ? state.shipPos.y : curPos.y + dockedOffset.dy;

  const routeLines = Object.entries(routes).map(([k, r]) => {
    const [a, b] = k.split('-');
    if (!unlocked.includes(a) || !unlocked.includes(b)) return '';
    const pts = getEffectiveRoutePts(a, b, r.pts, mapRegion);
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
    const active = state.screen === 'sea' && (
      (state.sailFrom === a && state.sailTo === b) ||
      (state.sailFrom === b && state.sailTo === a)
    );
    const strokeColor = active ? '#fde68a' : (r.bloqueada ? '#fca5a5' : '#f6ecd9');
    return `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="${active ? 3.8 : 2}" stroke-dasharray="7,6" opacity="${active ? 0.96 : 0.62}"/>`;
  }).join('');

  const portNodes = Object.values(ports).map(p => {
    const pos = getEffectivePortPos(p.id, p, mapRegion);
    const open = unlocked.includes(p.id);
    const cur = state.port === p.id && state.screen !== 'sea';
    const clickAttr = (isModal && open && !cur)
      ? `data-action="zarpar-mapa" data-port="${p.id}" style="cursor:pointer"`
      : '';
    const labelW = Math.max(82, p.nome.length * 9 + 18);
    const labelX = Math.max(8, Math.min(1000 - labelW - 8, pos.x - labelW / 2));
    const labelCenterX = labelX + labelW / 2;
    return `<g ${clickAttr} opacity="${open ? 1 : 0.42}">
      <circle cx="${pos.x}" cy="${pos.y}" r="${cur ? 11 : 8}" fill="${cur ? '#fde68a' : '#b85636'}" stroke="#f6ecd9" stroke-width="2.5"/>
      <rect x="${labelX}" y="${pos.y - 31}" width="${labelW}" height="19" rx="6" fill="#132c42" opacity="0.92" stroke="#c8963e" stroke-width="0.9"/>
      <text x="${labelCenterX}" y="${pos.y - 18}" text-anchor="middle" fill="#f6ecd9" font-size="11.5" font-weight="700">${p.nome}</text>
    </g>`;
  }).join('');

  const mapImg = MAP_IMAGES[mapRegion];
  const baseLayer = mapImg
    ? `<image href="${mapImg}" x="0" y="0" width="1000" height="560" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect width="1000" height="560" fill="url(#seaGrad)"/>${
        mapRegion === 'mare_nostrum'
          ? getLandmassesMareNostrum()
          : mapRegion === 'punicas'
          ? getLandmassesPunicas()
          : mapRegion === 'completo'
          ? getLandmassesCompleto()
          : getLandmassesOcidental()
      }`;

  return `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" class="w-full h-full">
    <defs>
      <radialGradient id="seaGrad" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#1e5684"/><stop offset="100%" stop-color="#0f2c4a"/></radialGradient>
      <filter id="shipShadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#06121f" flood-opacity="0.65"/>
      </filter>
    </defs>
    ${baseLayer}
    ${routeLines}
    ${portNodes}
    <g id="map-ship-group" transform="translate(${sx}, ${sy})">
      <g class="ship-bob" filter="url(#shipShadow)">
        <image href="${SHIP_SPRITE_IMAGE}" x="-23" y="-23" width="46" height="46" preserveAspectRatio="xMidYMid meet"/>
      </g>
    </g>
  </svg>`;
}
