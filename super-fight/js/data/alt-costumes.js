import { HERO_SPECS } from './roster.js';

export const BOSS_ORDER = ['eclipse', 'karkas', 'phobos', 'tita'];

// Paletas alternativas (Traje 2) para os 16 heróis e 4 chefões originais
export const ALT_COSTUMES = {
  vulto:    { label: 'Azul Tático',     c1: '#1e3a8a', c2: '#64748b', accent: '#38bdf8', cape: '#0f172a' },
  helios:   { label: 'Solar Negro',     c1: '#111827', c2: '#334155', accent: '#e2e8f0', cape: '#1e293b' },
  aurea:    { label: 'Ouro Real',       c1: '#eab308', c2: '#92400e', accent: '#fef08a' },
  centelha: { label: 'Volt Azul',       c1: '#0284c7', c2: '#facc15', accent: '#7dd3fc' },
  lince:    { label: 'Sombra Branca',   c1: '#0f172a', c2: '#e2e8f0', accent: '#38bdf8' },
  prisma:   { label: 'Rubi Cristal',    c1: '#be123c', c2: '#4c0519', accent: '#fda4af' },
  kodiak:   { label: 'Ártico',          c1: '#64748b', c2: '#1e293b', accent: '#e2e8f0', skin: '#94a3b8' },
  forja:    { label: 'Stealth Prata',   c1: '#334155', c2: '#cbd5e1', accent: '#22d3ee', skin: '#cbd5e1' },
  seiva:    { label: 'Outono',          c1: '#b45309', c2: '#7c2d12', accent: '#fde047', skin: '#92400e' },
  nebula:   { label: 'Supernova',       c1: '#be185d', c2: '#3b0764', accent: '#fde047', cape: '#4a044e' },
  quimera:  { label: 'Ouro Selvagem',   c1: '#b45309', c2: '#facc15', accent: '#f8fafc' },
  xenon:    { label: 'Plasma Roxo',     c1: '#7e22ce', c2: '#1e1b4b', accent: '#e879f9', skin: '#7e22ce' },
  valkiria: { label: 'Guarda Dourada',  c1: '#111827', c2: '#eab308', accent: '#fde047', cape: '#1e3a8a' },
  abissal:  { label: 'Coral Profundo',  c1: '#7f1d1d', c2: '#0f172a', accent: '#fb7185', skin: '#fda4af' },
  sonica:   { label: 'Neon Ciano',      c1: '#0369a1', c2: '#312e81', accent: '#67e8f9' },
  cobra:    { label: 'Víbora Dourada',  c1: '#a16207', c2: '#1c1917', accent: '#fde047' },
  eclipse:  { label: 'Vazio Carmesim',  c1: '#7f1d1d', c2: '#0f172a', accent: '#f87171', cape: '#450a0a' },
  karkas:   { label: 'Obsidiana Azul',  c1: '#1e3a8a', c2: '#0f172a', accent: '#38bdf8', skin: '#1d4ed8' },
  phobos:   { label: 'Espectro Verde',  c1: '#14532d', c2: '#0f172a', accent: '#4ade80', skin: '#166534' },
  tita:     { label: 'Titânio Negro',   c1: '#334155', c2: '#0f172a', accent: '#38bdf8', skin: '#475569' }
};

// Retorna a ficha pronta do lutador com traje alternativo e balanceamento quando chefão é jogável
export function getFighterSpec(heroId, alt = false, playerControlled = false) {
  const base = HERO_SPECS[heroId] || HERO_SPECS.vulto;
  const spec = { ...base, isAlt: !!alt };

  if (alt && ALT_COSTUMES[base.id]) {
    const pal = ALT_COSTUMES[base.id];
    spec.c1 = pal.c1;
    spec.c2 = pal.c2;
    spec.accent = pal.accent;
    if (pal.cape !== undefined) spec.cape = pal.cape;
    if (pal.skin !== undefined) spec.skin = pal.skin;
    spec.altLabel = pal.label;
  }

  // Balanceamento justo para os 4 chefões quando controlados pelo jogador
  if (playerControlled && base.isBoss) {
    spec.hp = 108;
    spec.power = 1.12;
    spec.speed = 350;
    spec.isPlayerBoss = true;
  }

  return spec;
}
