/* =====================================================================
   3. BRANDING SVG (NOVA LOGO OFICIAL + ESCUDOS + TAÇAS)
   ===================================================================== */
function getOfficialLogoSVG() {
  return `
  <svg viewBox="0 0 360 320" xmlns="http://www.w3.org/2000/svg" aria-label="Área Técnica">
    <defs>
      <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f7dc84"/><stop offset="100%" stop-color="#b8841c"/></linearGradient>
      <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#15803d"/><stop offset="100%" stop-color="#072e1c"/></linearGradient>
    </defs>
    <!-- 5 Estrelas Douradas -->
    <g fill="url(#gGold)">
      <polygon points="180,10 185,24 200,24 188,32 192,46 180,38 168,46 172,32 160,24 175,24"/>
      <polygon points="134,24 138,34 149,34 140,40 143,50 134,44 125,50 128,40 119,34 130,34"/>
      <polygon points="226,24 230,34 241,34 232,40 235,50 226,44 217,50 220,40 211,34 222,34"/>
      <polygon points="96,42 99,50 107,50 101,55 103,63 96,58 89,63 91,55 85,50 93,50"/>
      <polygon points="264,42 267,50 275,50 269,55 271,63 264,58 257,63 259,55 253,50 261,50"/>
    </g>
    <!-- Escudo Externo -->
    <path d="M62 88 L180 62 L298 88 L286 218 C278 265 180 308 180 308 C180 308 82 265 74 218 Z" fill="#072617" stroke="url(#gGold)" stroke-width="6"/>
    <path d="M74 96 L180 73 L286 96 L276 214 C269 254 180 294 180 294 C180 294 91 254 84 214 Z" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.85"/>
    <!-- Prancheta Tática -->
    <rect x="104" y="72" width="152" height="142" rx="14" fill="url(#gGreen)" stroke="url(#gGold)" stroke-width="5"/>
    <path d="M144 72 C144 54 216 54 216 72 L222 86 L138 86 Z" fill="url(#gGold)" stroke="#072617" stroke-width="2"/>
    <circle cx="180" cy="68" r="5" fill="#072617"/>
    <!-- Linhas Táticas -->
    <rect x="116" y="88" width="128" height="114" rx="6" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/>
    <rect x="148" y="88" width="64" height="24" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2"/>
    <path d="M132 162 Q180 112 224 146" fill="none" stroke="#f7dc84" stroke-width="2.5" stroke-dasharray="6 4"/>
    <circle cx="132" cy="164" r="5" fill="none" stroke="#f7dc84" stroke-width="2.5"/>
    <circle cx="226" cy="148" r="5" fill="none" stroke="#f7dc84" stroke-width="2.5"/>
    <!-- Bola Central -->
    <circle cx="180" cy="176" r="30" fill="#ffffff" stroke="#072617" stroke-width="3.5"/>
    <polygon points="180,158 192,167 187,181 173,181 168,167" fill="#0d2e20"/>
    <!-- Faixa Principal -->
    <polygon points="22,202 338,202 348,248 12,248" fill="#072617" stroke="url(#gGold)" stroke-width="4"/>
    <text x="180" y="236" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-weight="900" font-size="34" letter-spacing="1.5">ÁREA TÉCNICA</text>
    <!-- Subfaixa -->
    <polygon points="74,250 286,250 276,278 84,278" fill="url(#gGold)" stroke="#072617" stroke-width="2"/>
    <text x="180" y="269" text-anchor="middle" fill="#072617" font-family="system-ui,sans-serif" font-weight="900" font-size="14" letter-spacing="1">GERENCIADOR DE FUTEBOL</text>
  </svg>`;
}

function getClubBadgeSVG(c, size = 44) {
  const uid = `b_${c.id}_${Math.floor(Math.random()*99999)}`;
  const path = 'M12 8 H52 V32 C52 46 32 58 32 58 C32 58 12 46 12 32 Z';
  let pat = `<rect width="64" height="64" fill="${c.c1}"/>`;
  if (c.pat === 'listras') pat += `<rect x="18" y="0" width="9" height="64" fill="${c.c2}"/><rect x="37" y="0" width="9" height="64" fill="${c.c2}"/>`;
  else if (c.pat === 'faixa') pat += `<polygon points="0,46 46,0 64,0 64,18 18,64 0,64" fill="${c.c2}"/>`;
  else if (c.pat === 'tricolor') pat += `<rect y="20" width="64" height="10" fill="${c.c2}"/><rect y="34" width="64" height="10" fill="#ffffff"/>`;
  else if (c.pat === 'bipartido') pat += `<rect x="32" y="0" width="32" height="64" fill="${c.c2}"/>`;
  else pat += `<polygon points="32,12 36,22 47,22 38,29 41,39 32,33 23,39 26,29 17,22 28,22" fill="${c.c2}"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${uid}"><path d="${path}"/></clipPath></defs><g clip-path="url(#${uid})">${pat}<rect x="13" y="24" width="38" height="16" rx="4" fill="rgba(7,26,18,0.84)"/><text x="32" y="36" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-weight="900" font-size="11">${c.abbr}</text></g><path d="${path}" fill="none" stroke="#e5b94c" stroke-width="2.5"/></svg>`;
}

function getTrophySVG(color = '#e5b94c') {
  return `<svg width="42" height="42" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 10h28v14c0 9-6 16-14 16s-14-7-14-16V10z" fill="${color}" stroke="#fff" stroke-width="2"/><path d="M18 14H10c0 9 4 14 10 14M46 14h8c0 9-4 14-10 14" stroke="${color}" stroke-width="3"/><rect x="28" y="40" width="8" height="10" fill="${color}"/><rect x="20" y="50" width="24" height="6" rx="2" fill="${color}"/></svg>`;
}

/* =====================================================================
   UTILITÁRIOS DE TELA, MODAL E TOAST
   ===================================================================== */
function openSidebar() {
  const sb = document.getElementById('appSidebar');
  const bd = document.getElementById('sidebarBackdrop');
  if (sb) sb.classList.add('open');
  if (bd) bd.classList.remove('hidden');
}

function closeSidebar() {
  const sb = document.getElementById('appSidebar');
  const bd = document.getElementById('sidebarBackdrop');
  if (sb) sb.classList.remove('open');
  if (bd) bd.classList.add('hidden');
}

function toggleSidebar() {
  const sb = document.getElementById('appSidebar');
  if (!sb) return;
  if (sb.classList.contains('open')) closeSidebar();
  else openSidebar();
}

function showScreen(id) {
  ['screenHome', 'screenSelectClub', 'screenHub', 'screenMatch'].forEach(s => {
    const el = document.getElementById(s);
    if (el) el.classList.toggle('hidden', s !== id);
  });
  const hdr = document.getElementById('appHeader');
  if (hdr) hdr.classList.toggle('hidden', id === 'screenHome');
  const sb = document.getElementById('appSidebar');
  if (sb) sb.classList.toggle('hidden', id !== 'screenHub');
  document.body.classList.toggle('has-sidebar', id === 'screenHub');
  closeSidebar();
}

function openModal(html) {
  document.getElementById('modalGenericBody').innerHTML = html;
  document.getElementById('modalGeneric').classList.remove('hidden');
}
function closeModal() { document.getElementById('modalGeneric').classList.add('hidden'); }

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 2500);
}

function getManagerAvatarSVG(avatarId = 'av1', size = 64) {
  const presets = {
    av1: { bg: '#0f3d28', suit: '#1e293b', skin: '#e8be9e', hair: '#1c1917', accent: '#e5b94c' },
    av2: { bg: '#0b2f3a', suit: '#15803d', skin: '#d19c75', hair: '#292524', accent: '#f8fafc' },
    av3: { bg: '#1e293b', suit: '#0f172a', skin: '#f1c9a5', hair: '#44403c', accent: '#ef4444' },
    av4: { bg: '#2c1f1a', suit: '#334155', skin: '#c68d65', hair: '#cbd5e1', accent: '#e5b94c' },
    av5: { bg: '#1f2937', suit: '#1d4ed8', skin: '#8d5524', hair: '#09090b', accent: '#38bdf8' },
    av6: { bg: '#3b0f1c', suit: '#7f1d1d', skin: '#f0c8a8', hair: '#78350f', accent: '#fde68a' }
  };
  const p = presets[avatarId] || presets.av1;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-label="Avatar do técnico">
    <rect width="64" height="64" rx="16" fill="${p.bg}"/>
    <circle cx="32" cy="32" r="29" fill="none" stroke="${p.accent}" stroke-width="2" opacity="0.5"/>
    <path d="M12 62 C13 47 21 43 32 43 C43 43 51 47 52 62 Z" fill="${p.suit}"/>
    <polygon points="32,43 26,56 32,62 38,56" fill="#f8fafc"/>
    <polygon points="32,45 29.5,52 32,60 34.5,52" fill="${p.accent}"/>
    <rect x="28" y="37" width="8" height="8" rx="3" fill="${p.skin}"/>
    <circle cx="32" cy="27" r="12" fill="${p.skin}"/>
    <path d="M20 26 C20 15 44 15 44 26 C42 20 37 19 32 20 C27 19 22 20 20 26 Z" fill="${p.hair}"/>
    <circle cx="28" cy="27" r="1.4" fill="#1e293b"/>
    <circle cx="36" cy="27" r="1.4" fill="#1e293b"/>
    <path d="M28 33 Q32 36 36 33" fill="none" stroke="#7c2d12" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;
}

/* =====================================================================
   ASSETS DA PARTIDA (MESA DE BOTÃO + SELOS 2x2) & DESENHO NO CANVAS
   (Zero shadowBlur / filtros pesados de GPU)
   ===================================================================== */
const matchAssets = {
  mesaImg: null,
  mesaLoaded: false,
  mesaFailed: false,
  selosImg: null,
  selosLoaded: false,
  selosFailed: false,
  initialized: false
};

function preloadMatchAssets() {
  if (matchAssets.initialized || typeof Image === 'undefined') return matchAssets;
  matchAssets.initialized = true;

  const mesa = new Image();
  mesa.onload = () => { matchAssets.mesaLoaded = true; matchAssets.mesaFailed = false; };
  mesa.onerror = () => { matchAssets.mesaFailed = true; matchAssets.mesaLoaded = false; };
  mesa.src = 'img/mesa-botao.webp';
  matchAssets.mesaImg = mesa;

  const selos = new Image();
  selos.onload = () => { matchAssets.selosLoaded = true; matchAssets.selosFailed = false; };
  selos.onerror = () => { matchAssets.selosFailed = true; matchAssets.selosLoaded = false; };
  selos.src = 'img/selos-eventos.webp';
  matchAssets.selosImg = selos;

  return matchAssets;
}

function getMesaImage() {
  preloadMatchAssets();
  if (matchAssets.mesaLoaded && !matchAssets.mesaFailed && matchAssets.mesaImg && matchAssets.mesaImg.naturalWidth > 0) {
    return matchAssets.mesaImg;
  }
  return null;
}

const SEAL_META = {
  gol:       { title: 'GOL!',       icon: '⚽', cls: 'seal-gol' },
  expulsao:  { title: 'EXPULSÃO!',  icon: '🟥', cls: 'seal-expulsao' },
  lesao:     { title: 'LESÃO!',     icon: '🚑', cls: 'seal-lesao' },
  intervalo: { title: 'INTERVALO!', icon: '⏸',  cls: 'seal-intervalo' }
};

function renderEventSealHTML(type, subtitle = '') {
  preloadMatchAssets();
  const meta = SEAL_META[type] || SEAL_META.gol;
  const subHtml = subtitle ? `<div class="event-seal-sub">${subtitle}</div>` : '';
  if (!matchAssets.selosFailed) {
    return `
      <div class="event-seal-wrap ${meta.cls}">
        <div class="event-seal-sprite ${meta.cls}" role="img" aria-label="${meta.title}"></div>
        ${subHtml}
      </div>`;
  }
  return `
    <div class="event-seal-wrap ${meta.cls}">
      <div class="event-seal-fallback ${meta.cls}">
        <span class="event-seal-icon">${meta.icon}</span>
        <strong class="event-seal-title">${meta.title}</strong>
      </div>
      ${subHtml}
    </div>`;
}

function drawMesaFallback(ctx, w, h, padX, padY, pw, ph) {
  // Moldura de madeira da mesa de futebol de botão
  ctx.fillStyle = '#5b2c16';
  ctx.fillRect(0, 0, w, h);
  const frame = Math.max(6, Math.min(w, h) * 0.028);
  ctx.strokeStyle = '#8b4513';
  ctx.lineWidth = Math.max(2, frame * 0.25);
  ctx.strokeRect(frame * 0.4, frame * 0.4, w - frame * 0.8, h - frame * 0.8);

  // Cantoneiras douradas simples
  const cSz = frame * 1.3;
  ctx.fillStyle = '#b88b3a';
  ctx.fillRect(0, 0, cSz, cSz);
  ctx.fillRect(w - cSz, 0, cSz, cSz);
  ctx.fillRect(0, h - cSz, cSz, cSz);
  ctx.fillRect(w - cSz, h - cSz, cSz, cSz);

  // Feltro listrado
  const fx = frame, fy = frame, fw = w - frame * 2, fh = h - frame * 2;
  const stripes = 12;
  const sw = fw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#166534' : '#1b7a40';
    ctx.fillRect(fx + sw * i, fy, sw + 1, fh);
  }

  // Marcações do campo
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = Math.max(1.5, w * 0.0024);
  ctx.strokeRect(padX, padY, pw, ph);
  ctx.beginPath();
  ctx.moveTo(w / 2, padY);
  ctx.lineTo(w / 2, h - padY);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, ph * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.max(2.5, w * 0.004), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fill();
  ctx.strokeRect(padX, h / 2 - ph * 0.27, pw * 0.15, ph * 0.54);
  ctx.strokeRect(w - padX - pw * 0.15, h / 2 - ph * 0.27, pw * 0.15, ph * 0.54);
  ctx.strokeRect(padX, h / 2 - ph * 0.13, pw * 0.055, ph * 0.26);
  ctx.strokeRect(w - padX - pw * 0.055, h / 2 - ph * 0.13, pw * 0.055, ph * 0.26);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawButtonPlayer(ctx, x, y, rad, c1, c2, num, isYellow, isUserTeam, energy) {
  const ringCol = c2 && c2.toLowerCase() !== (c1 || '').toLowerCase() ? c2 : '#f8fafc';

  // Sombra curta simples (sem shadowBlur)
  ctx.beginPath();
  ctx.arc(x + rad * 0.12, y + rad * 0.22, rad * 1.02, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fill();

  // Corpo externo de acrílico (cor primária)
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fillStyle = c1 || '#16a34a';
  ctx.fill();

  // Aro externo brilhante (ou amarelo se amarelado)
  ctx.lineWidth = isYellow ? Math.max(2.4, rad * 0.2) : Math.max(1.8, rad * 0.14);
  ctx.strokeStyle = isYellow ? '#facc15' : 'rgba(255,255,255,0.88)';
  ctx.stroke();

  // Anel interno com cor secundária do clube
  ctx.beginPath();
  ctx.arc(x, y, rad * 0.74, 0, Math.PI * 2);
  ctx.strokeStyle = ringCol;
  ctx.lineWidth = Math.max(1.8, rad * 0.16);
  ctx.stroke();

  // Miolo central
  ctx.beginPath();
  ctx.arc(x, y, rad * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = c1 || '#16a34a';
  ctx.fill();

  // Reflexo sutil superior de acrílico (arco translúcido leve)
  ctx.beginPath();
  ctx.arc(x, y, rad * 0.86, Math.PI * 1.12, Math.PI * 1.88);
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = Math.max(1.2, rad * 0.11);
  ctx.stroke();

  // Número central bem legível (contorno escuro + preenchimento branco)
  ctx.font = `900 ${Math.max(8, Math.floor(rad * 0.9))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, rad * 0.2);
  ctx.strokeStyle = 'rgba(4, 15, 10, 0.82)';
  ctx.strokeText(String(num), x, y + 0.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(num), x, y + 0.5);

  // Barrinha discreta de energia abaixo dos jogadores do usuário
  if (isUserTeam && typeof energy === 'number') {
    const ene = Math.max(0, Math.min(100, Math.round(energy)));
    const bw = rad * 2.15;
    const bh = Math.max(3, rad * 0.24);
    const bxBar = x - bw / 2;
    const byBar = y + rad + Math.max(2.5, rad * 0.22);
    ctx.fillStyle = 'rgba(4, 15, 10, 0.8)';
    ctx.fillRect(bxBar, byBar, bw, bh);
    ctx.fillStyle = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(bxBar, byBar, bw * (ene / 100), bh);
  }
}

function drawBoxKeeper(ctx, x, y, rad, c1, c2, num, isYellow, isUserTeam, energy) {
  const kw = Math.max(10, rad * 1.05);
  const kh = Math.max(22, rad * 2.3);
  const rx = x - kw / 2;
  const ry = y - kh / 2;
  const corner = Math.max(3, rad * 0.24);
  const bodyCol = '#d97706';
  const stripeCol = c1 || '#0f172a';

  // Sombra retangular curta (sem shadowBlur)
  drawRoundedRectPath(ctx, rx + rad * 0.14, ry + rad * 0.2, kw, kh, corner);
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fill();

  // Corpo da caixinha do goleiro
  drawRoundedRectPath(ctx, rx, ry, kw, kh, corner);
  ctx.fillStyle = bodyCol;
  ctx.fill();

  // Faixa central com a cor do clube
  ctx.fillStyle = stripeCol;
  ctx.fillRect(rx + 2, ry + kh * 0.28, kw - 4, kh * 0.44);

  // Brilho acrílico superior fino
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(rx + 2, ry + 2, kw - 4, Math.max(2, kh * 0.12));

  // Borda externa
  drawRoundedRectPath(ctx, rx, ry, kw, kh, corner);
  ctx.lineWidth = isYellow ? Math.max(2.2, rad * 0.18) : Math.max(1.6, rad * 0.13);
  ctx.strokeStyle = isYellow ? '#facc15' : 'rgba(255,255,255,0.92)';
  ctx.stroke();

  // Número do goleiro
  ctx.font = `900 ${Math.max(8, Math.floor(rad * 0.78))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, rad * 0.18);
  ctx.strokeStyle = 'rgba(4, 15, 10, 0.85)';
  ctx.strokeText(String(num), x, y + 0.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(num), x, y + 0.5);

  if (isUserTeam && typeof energy === 'number') {
    const ene = Math.max(0, Math.min(100, Math.round(energy)));
    const bw = Math.max(kw * 1.5, rad * 1.9);
    const bh = Math.max(3, rad * 0.22);
    const bxBar = x - bw / 2;
    const byBar = ry + kh + Math.max(2.5, rad * 0.2);
    ctx.fillStyle = 'rgba(4, 15, 10, 0.8)';
    ctx.fillRect(bxBar, byBar, bw, bh);
    ctx.fillStyle = ene >= 65 ? '#10b981' : ene >= 40 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(bxBar, byBar, bw * (ene / 100), bh);
  }
}

export {
  getOfficialLogoSVG,
  getClubBadgeSVG,
  getTrophySVG,
  getManagerAvatarSVG,
  openSidebar,
  closeSidebar,
  toggleSidebar,
  showScreen,
  openModal,
  closeModal,
  showToast,
  preloadMatchAssets,
  getMesaImage,
  renderEventSealHTML,
  drawMesaFallback,
  drawButtonPlayer,
  drawBoxKeeper
};
