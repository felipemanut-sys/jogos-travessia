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
  showToast
};
