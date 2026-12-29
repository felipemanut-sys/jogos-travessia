import { HERO_SPECS } from './roster.js';

export const BOSS_ORDER = ['thanos', 'darkseid'];

// Paletas alternativas (Traje 2) para os 10 heróis e 2 chefões
export const ALT_COSTUMES = {
  batman: {
    label: 'Azul Clássico',
    c1: '#64748b',
    c2: '#1d4ed8',
    accent: '#facc15',
    cape: '#1d4ed8'
  },
  superman: {
    label: 'Traje Solar Preto',
    c1: '#111827',
    c2: '#334155',
    accent: '#e2e8f0',
    cape: '#1e293b'
  },
  wonderwoman: {
    label: 'Armadura Dourada',
    c1: '#eab308',
    c2: '#b45309',
    accent: '#fef08a'
  },
  flash: {
    label: 'Reverso',
    c1: '#facc15',
    c2: '#dc2626',
    accent: '#ef4444'
  },
  greenlantern: {
    label: 'Clássico',
    c1: '#111827',
    c2: '#16a34a',
    accent: '#4ade80'
  },
  spiderman: {
    label: 'Simbionte',
    c1: '#0f172a',
    c2: '#1e293b',
    accent: '#ffffff',
    skin: '#0f172a'
  },
  wolverine: {
    label: 'Marrom Clássico',
    c1: '#b45309',
    c2: '#facc15',
    accent: '#f8fafc'
  },
  ironman: {
    label: 'Prata / Stealth',
    c1: '#475569',
    c2: '#cbd5e1',
    accent: '#38bdf8',
    skin: '#cbd5e1'
  },
  thor: {
    label: 'Armadura Dourada',
    c1: '#111827',
    c2: '#eab308',
    accent: '#facc15',
    cape: '#7f1d1d'
  },
  hulk: {
    label: 'Hulk Cinza',
    c1: '#64748b',
    c2: '#1e3a8a',
    accent: '#cbd5e1',
    skin: '#64748b'
  },
  thanos: {
    label: 'Armadura Escura',
    c1: '#0f172a',
    c2: '#6b21a8',
    accent: '#38bdf8'
  },
  darkseid: {
    label: 'Metálico',
    c1: '#475569',
    c2: '#94a3b8',
    accent: '#f97316'
  }
};

// Retorna a ficha pronta do lutador com traje alternativo e balanceamento quando chefão é jogável
export function getFighterSpec(heroId, alt = false, playerControlled = false) {
  const base = HERO_SPECS[heroId] || HERO_SPECS.batman;
  const spec = { ...base, isAlt: !!alt };

  if (alt && ALT_COSTUMES[heroId]) {
    const pal = ALT_COSTUMES[heroId];
    spec.c1 = pal.c1;
    spec.c2 = pal.c2;
    spec.accent = pal.accent;
    if (pal.cape !== undefined) spec.cape = pal.cape;
    if (pal.skin !== undefined) spec.skin = pal.skin;
    spec.altLabel = pal.label;
  }

  // Balanceamento justo para Thanos e Darkseid quando controlados pelo jogador
  if (playerControlled && base.isBoss) {
    spec.hp = 108;
    spec.power = 1.12;
    spec.speed = 350;
    spec.isPlayerBoss = true;
  }

  return spec;
}
