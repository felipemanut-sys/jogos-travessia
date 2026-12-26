// Grid Zero 2.0 — Dados, Escuderias, Pilotos, 14 Pistas, Talentos, Migração Segura & SVGs

export const SAVE_STORAGE_KEY = 'gridzero_career_v3';
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export const TIRES = {
  MAC: { name: 'Macio', short: 'MAC', color: '#f43f5e', grip: 1.07, wear: 1.45, wetGrip: 0.62, idealTemp: 92 },
  MED: { name: 'Médio', short: 'MED', color: '#facc15', grip: 1.01, wear: 1.0, wetGrip: 0.66, idealTemp: 85 },
  DUR: { name: 'Duro', short: 'DUR', color: '#f8fafc', grip: 0.96, wear: 0.68, wetGrip: 0.68, idealTemp: 80 },
  CHU: { name: 'Chuva', short: 'CHU', color: '#38bdf8', grip: 0.87, wear: 0.92, wetGrip: 1.04, idealTemp: 68 }
};

export const DIFFICULTIES = {
  normal: { label: 'Normal', aiPace: 1.02, aiCorner: 0.95, repMult: 0.9 },
  hard: { label: 'Difícil', aiPace: 1.08, aiCorner: 1.04, repMult: 1.0 },
  extreme: { label: 'Extremo', aiPace: 1.15, aiCorner: 1.12, repMult: 1.25 }
};

export const FLAGS = [
  { code: 'BR', label: 'Brasil', emoji: '🇧🇷' },
  { code: 'PT', label: 'Portugal', emoji: '🇵🇹' },
  { code: 'AR', label: 'Argentina', emoji: '🇦🇷' },
  { code: 'ES', label: 'Espanha', emoji: '🇪🇸' },
  { code: 'IT', label: 'Itália', emoji: '🇮🇹' },
  { code: 'FR', label: 'França', emoji: '🇫🇷' },
  { code: 'DE', label: 'Alemanha', emoji: '🇩🇪' },
  { code: 'GB', label: 'Reino Unido', emoji: '🇬🇧' },
  { code: 'US', label: 'EUA', emoji: '🇺🇸' },
  { code: 'JP', label: 'Japão', emoji: '🇯🇵' },
  { code: 'SE', label: 'Suécia', emoji: '🇸🇪' },
  { code: 'CA', label: 'Canadá', emoji: '🇨🇦' }
];

export const HELMET_STYLES = [
  { id: 'classic', label: 'Clássico' },
  { id: 'bolt', label: 'Raio' },
  { id: 'wings', label: 'Asas' },
  { id: 'star', label: 'Estrela' },
  { id: 'stripes', label: 'Faixas' }
];

export const VISOR_FINISHES = {
  smoke: { label: 'Fumê', color: '#0f172a', sheen: '#475569' },
  blue: { label: 'Azul Espelhada', color: '#0284c7', sheen: '#7dd3fc' },
  gold: { label: 'Dourada', color: '#ca8a04', sheen: '#fef08a' },
  ruby: { label: 'Rubi', color: '#be123c', sheen: '#fda4af' }
};

export const LIVERY_PATTERNS = [
  { id: 'stripe', label: 'Faixa', unlock: null },
  { id: 'chevron', label: 'Flecha', unlock: null },
  { id: 'blocks', label: 'Blocos', unlock: null },
  { id: 'split', label: 'Bicolor', unlock: null },
  { id: 'carbon', label: 'Carbono Pro', unlock: null },
  { id: 'gradient', label: 'Degradê', unlock: null },
  { id: 'rays', label: 'Raios', unlock: null },
  { id: 'champion_gold', label: 'Dourada de Campeão', unlock: 'title' },
  { id: 'carbon_edition', label: 'Edição Carbono', unlock: 'wins5' }
];

export const TALENTS = [
  { id: 'launch', label: 'Largada Relâmpago', max: 3, desc: 'Tração e reação extra nos 5 primeiros segundos da largada.' },
  { id: 'softHands', label: 'Mãos de Seda', max: 3, desc: 'Reduz o desgaste dos pneus em até -12%.' },
  { id: 'rainKing', label: 'Rei da Chuva', max: 3, desc: 'Melhora aderência e ritmo em pista molhada.' },
  { id: 'qualiFocus', label: 'Foco de Classificação', max: 3, desc: 'Ganha até +2% de ritmo na volta rápida lançada.' },
  { id: 'slipstreamMaster', label: 'Mestre do Vácuo', max: 3, desc: 'Amplia alcance e eficiência do slipstream.' }
];

export const DEPARTMENTS = [
  { key: 'pitCrew', label: 'Treino de Pit Crew', max: 5, baseCost: 55, stepCost: 35, desc: 'Reduz o tempo de troca de pneus de ~3.2s para ~2.0s.' },
  { key: 'weatherRadar', label: 'Radar Meteorológico', max: 3, baseCost: 65, stepCost: 45, desc: 'Libera previsões no rádio antes da mudança de clima.' },
  { key: 'setupSim', label: 'Simulador de Acerto', max: 3, baseCost: 70, stepCost: 50, desc: 'Revela o setup ideal sugerido para a pista na Próxima Etapa.' }
];

export const SPONSOR_TEMPLATES = [
  { id: 'safe', tier: 'Segura', color: 'emerald', desc: 'Chegar à frente do companheiro de equipe.', bonusPd: 35, bonusRep: 4 },
  { id: 'balanced', tier: 'Equilibrada', color: 'sky', desc: 'Terminar no Top 8 com chassi ≥ 70%.', bonusPd: 60, bonusRep: 8 },
  { id: 'bold', tier: 'Ousada', color: 'amber', desc: 'Pódio (Top 3) ou Volta Mais Rápida.', bonusPd: 95, bonusRep: 14 }
];

export const PRESS_EVENTS = [
  {
    id: 'press_tv',
    title: 'Coletiva de Imprensa',
    desc: 'Um canal internacional pediu entrevista exclusiva sobre o projeto da equipe.',
    a: { label: 'Destacar engenheiros (+45 PD)', effect: { pd: 45 }, msg: 'Patrocinadores gostaram do foco técnico! +45 PD.' },
    b: { label: 'Prometer pódios (+10 Rep)', effect: { rep: 10 }, msg: 'Sua confiança virou manchete! +10 Reputação.' }
  },
  {
    id: 'aero_part',
    title: 'Asa Experimental na Fábrica',
    desc: 'A equipe trouxe uma asa dianteira nova, mas ainda pouco testada no túnel de vento.',
    a: { label: 'Usar na etapa (+1 Hab. Ritmo)', effect: { skill: 'pace', amount: 1 }, msg: 'Asa funcionou! +1 Ritmo.' },
    b: { label: 'Vender projeto (+55 PD)', effect: { pd: 55 }, msg: 'Orçamento reforçado! +55 PD.' }
  },
  {
    id: 'rain_sim',
    title: 'Convite para Sessão de Simulador',
    desc: 'Um antigo campeão ofereceu horas extras no simulador antes do próximo GP.',
    a: { label: 'Treinar chuva (+1 Hab. Chuva)', effect: { skill: 'rain', amount: 1 }, msg: 'Reflexos afiados no molhado! +1 Chuva.' },
    b: { label: 'Treinar curvas (+1 Hab. Curvas)', effect: { skill: 'cornering', amount: 1 }, msg: 'Traçado impecável! +1 Curvas.' }
  },
  {
    id: 'fan_day',
    title: 'Encontro com a Torcida',
    desc: 'Os fãs prepararam uma festa no paddock. Como você responde?',
    a: { label: 'Atender a todos (+12 Rep, +40 XP)', effect: { rep: 12, xp: 40 }, msg: 'Torcida em peso com você! +12 Rep e +40 XP.' },
    b: { label: 'Revisar dados (+50 PD)', effect: { pd: 50 }, msg: 'Telemetria refinada! +50 PD.' }
  }
];

export const TEAMS = [
  { id: 'calango', name: 'Oficina Calango', short: 'CAL', tier: 1, color: '#f97316', secondary: '#1c1917', accent: '#fde047', liveryPattern: 'chevron', motto: 'Garra do Cerrado', desc: 'Equipe independente cheia de garra e ótima aceleração.', targetRank: 10, podiumBonus: 40, stats: { engine: 70, aero: 67, chassis: 69, reliability: 71 } },
  { id: 'sertao', name: 'Escuderia Sertão', short: 'SER', tier: 1, color: '#eab308', secondary: '#1e1b18', accent: '#f97316', liveryPattern: 'stripe', motto: 'Força na Reta', desc: 'Motor valente nas retas longas e baixa resistência.', targetRank: 10, podiumBonus: 45, stats: { engine: 72, aero: 66, chassis: 68, reliability: 70 } },
  { id: 'brisa', name: 'Fórmula Brisa', short: 'BRI', tier: 1, color: '#06b6d4', secondary: '#082f49', accent: '#e0f2fe', liveryPattern: 'split', motto: 'Vento a Favor', desc: 'Carro equilibrado e dócil em curvas rápidas.', targetRank: 9, podiumBonus: 45, stats: { engine: 68, aero: 72, chassis: 71, reliability: 69 } },
  { id: 'boreal', name: 'Boreal Racing', short: 'BOR', tier: 2, color: '#38bdf8', secondary: '#0c4a6e', accent: '#f8fafc', liveryPattern: 'blocks', motto: 'Precisão Nórdica', desc: 'Força consistente do pelotão intermediário e chuva.', targetRank: 7, podiumBonus: 65, stats: { engine: 75, aero: 76, chassis: 74, reliability: 77 } },
  { id: 'vulcao', name: 'Scuderia Vulcão', short: 'VUL', tier: 2, color: '#ef4444', secondary: '#450a0a', accent: '#fbbf24', liveryPattern: 'chevron', motto: 'Fogo nas Freadas', desc: 'Agressiva em freadas tardias e ultrapassagens.', targetRank: 6, podiumBonus: 70, stats: { engine: 79, aero: 74, chassis: 75, reliability: 73 } },
  { id: 'esmeralda', name: 'Esmeralda GP', short: 'ESM', tier: 2, color: '#10b981', secondary: '#064e3b', accent: '#a7f3d0', liveryPattern: 'split', motto: 'Mestre dos Pneus', desc: 'Especialista em gestão de pneus e ritmo de corrida.', targetRank: 6, podiumBonus: 70, stats: { engine: 75, aero: 78, chassis: 78, reliability: 77 } },
  { id: 'kronos', name: 'Kronos Motorsport', short: 'KRN', tier: 3, color: '#a855f7', secondary: '#2e1065', accent: '#e879f9', liveryPattern: 'blocks', motto: 'Engenharia do Tempo', desc: 'Potência de fábrica e aerodinâmica refinada.', targetRank: 4, podiumBonus: 95, stats: { engine: 82, aero: 83, chassis: 81, reliability: 82 } },
  { id: 'apex', name: 'Apex Titânio', short: 'APX', tier: 3, color: '#e2e8f0', secondary: '#be123c', accent: '#f43f5e', liveryPattern: 'stripe', motto: 'Limite Absoluto', desc: 'A referência de engenharia do grid.', targetRank: 2, podiumBonus: 120, stats: { engine: 85, aero: 84, chassis: 83, reliability: 84 } }
];

export const AI_DRIVERS_BASE = [
  { id: 'ai1', name: 'Lucas Mendes', code: 'MEN', num: 12, teamId: 'calango', flag: 'BR', skill: 72, helmet: '#fb923c', skills: { pace: 74, cornering: 70, rain: 68, tyreMgmt: 73 } },
  { id: 'ai2', name: 'Rafael Costa', code: 'COS', num: 19, teamId: 'calango', flag: 'BR', skill: 70, helmet: '#fdba74', skills: { pace: 69, cornering: 72, rain: 74, tyreMgmt: 68 } },
  { id: 'ai3', name: 'Tiago Nogueira', code: 'NOG', num: 31, teamId: 'sertao', flag: 'PT', skill: 73, helmet: '#facc15', skills: { pace: 78, cornering: 68, rain: 66, tyreMgmt: 72 } },
  { id: 'ai4', name: 'Bruno Duarte', code: 'DUA', num: 45, teamId: 'sertao', flag: 'BR', skill: 71, helmet: '#fde047', skills: { pace: 72, cornering: 70, rain: 69, tyreMgmt: 75 } },
  { id: 'ai5', name: 'Clara Azevedo', code: 'AZE', num: 18, teamId: 'brisa', flag: 'PT', skill: 74, helmet: '#22d3ee', skills: { pace: 71, cornering: 78, rain: 79, tyreMgmt: 72 } },
  { id: 'ai6', name: 'Diego Prado', code: 'PRA', num: 22, teamId: 'brisa', flag: 'AR', skill: 72, helmet: '#67e8f9', skills: { pace: 73, cornering: 74, rain: 70, tyreMgmt: 71 } },
  { id: 'ai7', name: 'Erik Lindqvist', code: 'LIN', num: 77, teamId: 'boreal', flag: 'SE', skill: 77, helmet: '#38bdf8', skills: { pace: 76, cornering: 77, rain: 84, tyreMgmt: 74 } },
  { id: 'ai8', name: 'Nora Berg', code: 'BER', num: 21, teamId: 'boreal', flag: 'SE', skill: 75, helmet: '#7dd3fc', skills: { pace: 74, cornering: 76, rain: 80, tyreMgmt: 76 } },
  { id: 'ai9', name: 'Marco Rossi', code: 'ROS', num: 16, teamId: 'vulcao', flag: 'IT', skill: 79, helmet: '#f87171', skills: { pace: 83, cornering: 78, rain: 71, tyreMgmt: 72 } },
  { id: 'ai10', name: 'Mateo Vega', code: 'VEG', num: 55, teamId: 'vulcao', flag: 'ES', skill: 77, helmet: '#fb7185', skills: { pace: 79, cornering: 79, rain: 73, tyreMgmt: 74 } },
  { id: 'ai11', name: 'Chloe Becker', code: 'BEC', num: 14, teamId: 'esmeralda', flag: 'DE', skill: 80, helmet: '#34d399', skills: { pace: 76, cornering: 80, rain: 78, tyreMgmt: 87 } },
  { id: 'ai12', name: 'Hugo Lefèvre', code: 'LEF', num: 33, teamId: 'esmeralda', flag: 'FR', skill: 78, helmet: '#6ee7b7', skills: { pace: 75, cornering: 77, rain: 76, tyreMgmt: 85 } },
  { id: 'ai13', name: 'Viktor Kovacs', code: 'KOV', num: 4, teamId: 'kronos', flag: 'DE', skill: 83, helmet: '#c084fc', skills: { pace: 84, cornering: 84, rain: 78, tyreMgmt: 80 } },
  { id: 'ai14', name: 'Elena Novak', code: 'NOV', num: 81, teamId: 'kronos', flag: 'ES', skill: 82, helmet: '#e879f9', skills: { pace: 81, cornering: 85, rain: 81, tyreMgmt: 79 } },
  { id: 'ai15', name: 'Liam Sterling', code: 'STE', num: 1, teamId: 'apex', flag: 'GB', skill: 85, helmet: '#f8fafc', skills: { pace: 86, cornering: 85, rain: 82, tyreMgmt: 83 } },
  { id: 'ai16', name: 'Kenji Sato', code: 'SAT', num: 44, teamId: 'apex', flag: 'JP', skill: 84, helmet: '#f43f5e', skills: { pace: 83, cornering: 87, rain: 80, tyreMgmt: 84 } }
];

// 14 circuitos com arquétipos distintos, sentido horário e anti-horário (ccw), 4 horários do dia, escape próprio e marco visual único
export const TRACKS = [
  {
    id: 'sol', name: 'Autódromo do Sol', country: 'Brasil', laps: 10, rainChance: 0.25, wearMult: 1.0, grip: 1.02, ambientTemp: 28,
    width: 162, ccw: true, biome: 'grass', escapeType: 'gravel', timeOfDay: 'morning', affinity: 'balanced',
    curbColors: ['#22c55e', '#facc15'], drs2: true, landmark: 'lake',
    dna: { straights: 72, corners: 74, wear: 55 }, idealSetup: { aero: 1, suspension: 0, gears: 1, brakes: 0 },
    tip: 'Pista anti-horária com curvas de média e lago no miolo. Acerto equilibrado.',
    theme: ['#173d23', '#215431'],
    shape: [[-540,0],[540,0],[960,60],[1080,340],[780,620],[280,540],[-180,720],[-740,560],[-1020,260],[-820,40]]
  },
  {
    id: 'porto', name: 'Circuito do Porto', country: 'Portugal', laps: 10, rainChance: 0.30, wearMult: 1.04, grip: 0.99, ambientTemp: 22,
    width: 138, ccw: false, biome: 'water', escapeType: 'street', street: true, timeOfDay: 'morning', affinity: 'aero',
    curbColors: ['#0284c7', '#f8fafc'], drs2: false, landmark: 'lighthouse',
    dna: { straights: 58, corners: 86, wear: 60 }, idealSetup: { aero: 3, suspension: 2, gears: -2, brakes: 2 },
    tip: 'Circuito costeiro estreito com muros próximos. Priorize aderência em curvas.',
    theme: ['#103045', '#174460'],
    shape: [[-540,0],[540,0],[840,40],[980,220],[860,440],[560,360],[260,520],[-180,620],[-660,560],[-960,340],[-800,50]]
  },
  {
    id: 'serra', name: 'Serra Verde', country: 'Áustria', laps: 11, rainChance: 0.35, wearMult: 0.96, grip: 1.03, ambientTemp: 18,
    width: 166, ccw: false, biome: 'grass', escapeType: 'gravel', timeOfDay: 'morning', affinity: 'engine',
    curbColors: ['#ef4444', '#f8fafc'], drs2: true, landmark: 'tower',
    dna: { straights: 88, corners: 62, wear: 48 }, idealSetup: { aero: -3, suspension: 1, gears: 3, brakes: 1 },
    tip: 'Templo veloz nas montanhas com 2 zonas DRS. Reduza a asa para voar nas retas.',
    theme: ['#132f1e', '#1c422b'],
    shape: [[-540,0],[540,0],[1120,50],[1180,260],[840,480],[260,540],[-320,680],[-960,460],[-920,100]]
  },
  {
    id: 'dunas', name: 'Dunas Douradas', country: 'Bahrein', laps: 11, rainChance: 0.05, wearMult: 1.20, grip: 1.0, ambientTemp: 32,
    width: 164, ccw: false, biome: 'desert', escapeType: 'painted', timeOfDay: 'sunset', affinity: 'engine',
    curbColors: ['#dc2626', '#f8fafc'], drs2: true, landmark: 'desert_towers',
    dna: { straights: 84, corners: 68, wear: 86 }, idealSetup: { aero: -2, suspension: -3, gears: 2, brakes: 2 },
    tip: 'Entardecer no deserto com desgaste severo. Suspensão macia ajuda a poupar pneus.',
    theme: ['#4b321d', '#614126'],
    shape: [[-540,0],[540,0],[1080,40],[1140,300],[780,580],[320,420],[-180,640],[-760,560],[-1020,240],[-800,40]]
  },
  {
    id: 'metropole', name: 'Metrópole Noturna', country: 'Singapura', laps: 10, rainChance: 0.28, wearMult: 1.08, grip: 0.97, ambientTemp: 27,
    width: 128, ccw: false, biome: 'street', escapeType: 'street', street: true, night: true, timeOfDay: 'night', affinity: 'aero',
    curbColors: ['#f43f5e', '#facc15'], drs2: false, landmark: 'ferris_wheel',
    dna: { straights: 48, corners: 94, wear: 68 }, idealSetup: { aero: 4, suspension: 2, gears: -4, brakes: 3 },
    tip: 'Corrida noturna de rua sob refletores e roda-gigante. Downforce e freios no máximo.',
    theme: ['#101524', '#182138'],
    shape: [[-540,0],[540,0],[820,30],[880,240],[740,460],[360,440],[60,640],[-460,640],[-820,420],[-780,40]]
  },
  {
    id: 'lagos', name: 'Lagos Azuis', country: 'Canadá', laps: 11, rainChance: 0.38, wearMult: 0.94, grip: 1.0, ambientTemp: 19,
    width: 162, ccw: false, biome: 'water', escapeType: 'gravel', timeOfDay: 'morning', affinity: 'engine',
    curbColors: ['#dc2626', '#f8fafc'], drs2: true, landmark: 'bridge',
    dna: { straights: 90, corners: 58, wear: 46 }, idealSetup: { aero: -4, suspension: 0, gears: 4, brakes: 3 },
    tip: 'Retões velozes sobre a ilha e freadas fortes. Marcha longa e freio agressivo.',
    theme: ['#153832', '#1e4f47'],
    shape: [[-540,0],[540,0],[1160,30],[1220,240],[920,440],[340,460],[-340,560],[-980,400],[-940,80]]
  },
  {
    id: 'flores', name: 'Vale das Flores', country: 'Holanda', laps: 11, rainChance: 0.32, wearMult: 1.08, grip: 1.04, ambientTemp: 17,
    width: 150, ccw: false, biome: 'flowers', escapeType: 'gravel', timeOfDay: 'morning', affinity: 'aero',
    curbColors: ['#f97316', '#f8fafc'], drs2: false, landmark: 'windmill',
    dna: { straights: 56, corners: 88, wear: 66 }, idealSetup: { aero: 3, suspension: 2, gears: -2, brakes: 1 },
    tip: 'Curvas inclinadas entre tulipas e moinhos. Alta aderência lateral.',
    theme: ['#1e3b1d', '#2b542a'],
    shape: [[-540,0],[540,0],[940,70],[1020,400],[660,640],[220,420],[-220,660],[-760,540],[-940,240],[-760,40]]
  },
  {
    id: 'canion', name: 'Cânion Vermelho', country: 'EUA', laps: 12, rainChance: 0.12, wearMult: 1.14, grip: 1.01, ambientTemp: 30,
    width: 164, ccw: true, biome: 'desert', escapeType: 'painted', timeOfDay: 'sunset', affinity: 'balanced',
    curbColors: ['#1d4ed8', '#f8fafc'], drs2: true, landmark: 'canyon_arch',
    dna: { straights: 76, corners: 80, wear: 78 }, idealSetup: { aero: 1, suspension: -1, gears: 1, brakes: 1 },
    tip: 'Anti-horária ao pôr do sol entre paredões vermelhos. Equilíbrio é a chave.',
    theme: ['#4f281d', '#663425'],
    shape: [[-540,0],[540,0],[1040,60],[1020,420],[620,640],[180,380],[-240,540],[-780,620],[-1020,280],[-780,40]]
  },
  {
    id: 'baia', name: 'Baía dos Ventos', country: 'Mônaco', laps: 10, rainChance: 0.24, wearMult: 0.88, grip: 0.96, ambientTemp: 23,
    width: 118, ccw: false, biome: 'water', escapeType: 'street', street: true, timeOfDay: 'morning', affinity: 'aero',
    curbColors: ['#e11d48', '#f8fafc'], drs2: false, landmark: 'marina_tunnel', tunnel: { startFrac: 0.26, endFrac: 0.36 },
    dna: { straights: 38, corners: 98, wear: 40 }, idealSetup: { aero: 5, suspension: 3, gears: -5, brakes: 3 },
    tip: 'Pista ultra-estreita com marina e TÚNEL! Todo o downforce possível.',
    theme: ['#12293d', '#1b3a56'],
    shape: [[-540,0],[540,0],[820,40],[920,240],[720,420],[320,380],[-80,580],[-580,540],[-860,280],[-740,40]]
  },
  {
    id: 'estrela', name: 'Estrela da Noite', country: 'Catar', laps: 12, rainChance: 0.05, wearMult: 1.15, grip: 1.03, ambientTemp: 29,
    width: 166, ccw: false, biome: 'desert', escapeType: 'painted', night: true, timeOfDay: 'night', affinity: 'aero',
    curbColors: ['#9f1239', '#f8fafc'], drs2: true, landmark: 'neon_arch',
    dna: { straights: 82, corners: 78, wear: 80 }, idealSetup: { aero: 1, suspension: -2, gears: 2, brakes: 0 },
    tip: 'Noite veloz sob arco futurista. Boa aderência e duas zonas de DRS.',
    theme: ['#191426', '#251e38'],
    shape: [[-540,0],[540,0],[1020,40],[1080,320],[740,600],[220,480],[-260,660],[-840,480],[-980,200],[-780,30]]
  },
  {
    id: 'picos', name: 'Picos Nevados', country: 'Suíça', laps: 11, rainChance: 0.45, wearMult: 0.92, grip: 0.95, ambientTemp: 7,
    width: 152, ccw: false, biome: 'snow', escapeType: 'snow', timeOfDay: 'overcast', affinity: 'rain',
    curbColors: ['#dc2626', '#f8fafc'], drs2: false, landmark: 'chalets',
    dna: { straights: 64, corners: 82, wear: 44 }, idealSetup: { aero: 3, suspension: -2, gears: -1, brakes: -2 },
    tip: 'Frio intenso nos Alpes: pneus demoram a aquecer e chuva é frequente.',
    theme: ['#2b3e54', '#3b5470'],
    shape: [[-540,0],[540,0],[900,80],[1020,360],[700,620],[220,460],[-240,680],[-760,560],[-960,260],[-780,40]]
  },
  {
    id: 'real', name: 'Circuito Real', country: 'Reino Unido', laps: 12, rainChance: 0.42, wearMult: 1.12, grip: 1.03, ambientTemp: 15,
    width: 168, ccw: false, biome: 'grass', escapeType: 'gravel', timeOfDay: 'overcast', affinity: 'balanced',
    curbColors: ['#1e3a8a', '#f8fafc'], drs2: true, landmark: 'hangars',
    dna: { straights: 78, corners: 84, wear: 74 }, idealSetup: { aero: 2, suspension: 2, gears: 1, brakes: 1 },
    tip: 'Céu nublado e sequências rápidas de alta. Confiança aerodinâmica é vital.',
    theme: ['#153324', '#1d4732'],
    shape: [[-540,0],[540,0],[1080,50],[1020,380],[580,560],[160,360],[-260,620],[-820,520],[-980,220],[-800,40]]
  },
  {
    id: 'selva', name: 'Selva Tropical', country: 'Brasil', laps: 12, rainChance: 0.50, wearMult: 1.05, grip: 1.0, ambientTemp: 26,
    width: 154, ccw: true, biome: 'grass', escapeType: 'gravel', timeOfDay: 'overcast', affinity: 'rain',
    curbColors: ['#16a34a', '#facc15'], drs2: true, landmark: 'river',
    dna: { straights: 68, corners: 86, wear: 62 }, idealSetup: { aero: 3, suspension: -2, gears: -1, brakes: -1 },
    tip: 'Anti-horária na floresta com tempestade possível. Prepare-se para trocar para chuva.',
    theme: ['#0e2e1d', '#15422a'],
    shape: [[-540,0],[540,0],[940,70],[900,400],[520,580],[120,400],[-320,660],[-840,520],[-960,240],[-760,30]]
  },
  {
    id: 'final', name: 'Grande Final', country: 'Emirados', laps: 13, rainChance: 0.10, wearMult: 1.08, grip: 1.02, ambientTemp: 29,
    width: 166, ccw: false, biome: 'street', escapeType: 'painted', night: true, timeOfDay: 'sunset', affinity: 'engine',
    curbColors: ['#0284c7', '#facc15'], drs2: true, landmark: 'hotel_marina',
    dna: { straights: 86, corners: 76, wear: 72 }, idealSetup: { aero: -1, suspension: 0, gears: 2, brakes: 2 },
    tip: 'Decisão do campeonato ao entardecer com hotel iluminado na última curva!',
    theme: ['#1b1f38', '#272c4d'],
    shape: [[-540,0],[540,0],[1120,40],[1100,340],[700,620],[220,420],[-240,620],[-840,500],[-980,180],[-800,30]]
  }
];

export function getFlagEmoji(code) {
  const f = FLAGS.find((x) => x.code === code);
  return f ? f.emoji : '🇧🇷';
}

export function xpForLevel(level) {
  return 100 + (level - 1) * 60;
}

export function migrateCareerSave(data) {
  if (!data || typeof data !== 'object') return null;
  if (!data.driver || !data.teamId) return null;

  data.version = 5;
  data.season = Number(data.season) || 1;
  data.raceIndex = Math.max(0, Math.min(TRACKS.length - 1, Number(data.raceIndex) || 0));
  data.difficulty = DIFFICULTIES[data.difficulty] ? data.difficulty : 'hard';
  data.pd = Number.isFinite(Number(data.pd)) ? Number(data.pd) : 120;
  data.reputation = Number.isFinite(Number(data.reputation)) ? Number(data.reputation) : 20;
  data.startTire = TIRES[data.startTire] ? data.startTire : 'MED';
  data.setup = data.setup || { aero: 0, suspension: 0, gears: 0, brakes: 0 };
  data.upgrades = data.upgrades || { engine: 0, aero: 0, chassis: 0, reliability: 0 };
  data.departments = data.departments || { pitCrew: 1, weatherRadar: 1, setupSim: 1 };
  data.teammateDuel = data.teammateDuel || { qualiWins: 0, qualiLosses: 0, raceWins: 0, raceLosses: 0, isNumberOne: false };
  data.selectedSponsor = data.selectedSponsor || null;
  data.activeEvent = data.activeEvent || null;
  data.trophies = Array.isArray(data.trophies) ? data.trophies : [];
  data.teamHistory = Array.isArray(data.teamHistory) ? data.teamHistory : [{ season: data.season, teamId: data.teamId }];
  data.personalRecords = data.personalRecords && typeof data.personalRecords === 'object' ? data.personalRecords : {};
  data.aiTeamBonus = data.aiTeamBonus && typeof data.aiTeamBonus === 'object' ? data.aiTeamBonus : {};
  data.seasonTransfers = Array.isArray(data.seasonTransfers) ? data.seasonTransfers : [];
  data.options = Object.assign({ racingLine: false, repairInPit: true }, data.options || {});
  data.stats = Object.assign({ races: 0, wins: 0, podiums: 0, poles: 0, points: 0, titles: 0 }, data.stats || {});
  data.history = Array.isArray(data.history) ? data.history : [];
  data.offers = Array.isArray(data.offers) ? data.offers : [];

  const d = data.driver;
  d.flag = d.flag || 'BR';
  d.suitColor = d.suitColor || '#f97316';
  d.helmetColor = d.helmetColor || '#38bdf8';
  d.helmetStyle = d.helmetStyle || 'classic';
  d.helmetGraphicColor = d.helmetGraphicColor || '#f8fafc';
  d.visorFinish = VISOR_FINISHES[d.visorFinish] ? d.visorFinish : 'smoke';
  d.visorColor = VISOR_FINISHES[d.visorFinish].color;
  d.liveryAccent = d.liveryAccent || '#facc15';
  d.liveryPattern = d.liveryPattern || 'stripe';
  d.rimColor = d.rimColor || '#cbd5e1';
  d.skills = d.skills || { pace: 72, cornering: 72, rain: 70, tyreMgmt: 70 };
  if (typeof d.skillPoints !== 'number') d.skillPoints = 3;
  if (typeof d.xp !== 'number') d.xp = 0;
  if (typeof d.level !== 'number') d.level = 1;
  if (typeof d.talentPoints !== 'number') d.talentPoints = 1;
  d.talents = Object.assign({ launch: 0, softHands: 0, rainKing: 0, qualiFocus: 0, slipstreamMaster: 0 }, d.talents || {});

  if (!Array.isArray(data.roster) || data.roster.length === 0) {
    data.roster = AI_DRIVERS_BASE.map((a) => ({ ...a, skills: { ...a.skills }, isPlayer: false, points: 0 }));
  }
  data.roster.forEach((r) => {
    if (r.isPlayer) {
      r.skills = { ...d.skills };
      r.flag = d.flag;
      r.skill = Math.round((r.skills.pace + r.skills.cornering + r.skills.rain + r.skills.tyreMgmt) / 4);
    } else {
      const base = AI_DRIVERS_BASE.find((a) => a.id === r.id);
      if (!r.skills) r.skills = base && base.skills ? { ...base.skills } : { pace: r.skill || 74, cornering: r.skill || 74, rain: r.skill || 72, tyreMgmt: r.skill || 72 };
      if (!r.flag) r.flag = base ? base.flag : 'BR';
    }
  });

  if (!data.teamPoints || typeof data.teamPoints !== 'object') {
    data.teamPoints = {};
    TEAMS.forEach((t) => { data.teamPoints[t.id] = 0; });
  }
  return data;
}

export function getBrandLogoSvg(size = 64) {
  const gid = 'gzR_' + Math.random().toString(36).slice(2, 9);
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff3b5c"/>
          <stop offset="100%" stop-color="#fb923c"/>
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#090d16" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
      <path d="M31.5 16H17.5C13.5 16 11.4 18 10.3 21.8L7.2 33.2C6 37.2 8.2 40 12.2 40H25.2L28.8 27.6H19L17.6 32H22.8L21.5 35.4H13.4C12 35.4 11.6 34.4 12.1 32.8L14.8 23.2C15.3 21.5 16.4 20.6 18.2 20.6H30.2L31.5 16Z" fill="#f8fafc"/>
      <path fill-rule="evenodd" clip-rule="evenodd" d="M42.8 16H52.5C56.8 16 58.8 18.6 57.6 22.8L54.1 34C52.9 38 50 40 46 40H36.2C32 40 30 37.4 31.2 33.2L34.7 22C35.9 18 38.8 16 42.8 16ZM42.6 20.6C40.7 20.6 39.6 21.6 39 23.3L36.2 32.7C35.7 34.4 36.4 35.4 38.3 35.4H45.8C47.7 35.4 48.8 34.4 49.4 32.7L52.2 23.3C52.7 21.6 52 20.6 50.1 20.6H42.6Z" fill="url(#${gid})"/>
      <rect x="11" y="46" width="12" height="3.5" rx="1.5" fill="#f8fafc" fill-opacity="0.45"/>
      <rect x="26" y="46" width="12" height="3.5" rx="1.5" fill="#ff3b5c"/>
      <rect x="41" y="46" width="12" height="3.5" rx="1.5" fill="#facc15"/>
    </svg>
  `;
}

export function renderTeamBadge(team, size = 28) {
  if (!team) return '';
  const glyphs = {
    calango: `<path d="M10 22 L16 8 L22 22 L16 17 Z" fill="${team.accent || '#fde047'}"/><circle cx="16" cy="14" r="2" fill="${team.secondary}"/>`,
    sertao: `<circle cx="16" cy="15" r="5" fill="${team.accent || '#f97316'}"/><path d="M6 21 H26" stroke="#f8fafc" stroke-width="2"/><path d="M9 18 L16 12 L23 18" fill="none" stroke="#fef08a" stroke-width="1.8"/>`,
    brisa: `<path d="M7 13 Q16 7 25 13" fill="none" stroke="${team.accent || '#e0f2fe'}" stroke-width="2.4" stroke-linecap="round"/><path d="M8 19 Q16 14 24 19" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>`,
    boreal: `<path d="M16 6 L19 13 L26 16 L19 19 L16 26 L13 19 L6 16 L13 13 Z" fill="${team.accent || '#f8fafc'}"/>`,
    vulcao: `<path d="M16 6 L24 23 H8 Z" fill="${team.accent || '#fbbf24'}"/><path d="M16 11 L20 21 H12 Z" fill="${team.secondary}"/>`,
    esmeralda: `<path d="M16 6 L24 16 L16 26 L8 16 Z" fill="${team.accent || '#a7f3d0'}"/><path d="M16 10 L20 16 L16 22 L12 16 Z" fill="${team.color}"/>`,
    kronos: `<circle cx="16" cy="16" r="8" fill="none" stroke="${team.accent || '#e879f9'}" stroke-width="2.2"/><path d="M16 10 V16 L20 19" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round"/>`,
    apex: `<path d="M16 5 L25 23 H20 L16 14 L12 23 H7 Z" fill="${team.accent || '#f43f5e'}"/><rect x="13" y="21" width="6" height="3" fill="${team.color}"/>`
  };
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 32 32" class="shrink-0" xmlns="http://www.w3.org/2000/svg" aria-label="${team.name}">
      <rect x="1.5" y="1.5" width="29" height="29" rx="9" fill="${team.secondary}" stroke="${team.color}" stroke-width="2.2"/>
      ${glyphs[team.id] || `<circle cx="16" cy="16" r="7" fill="${team.color}"/>`}
    </svg>
  `;
}

export function renderHelmetSvg(baseColor = '#38bdf8', graphicColor = '#f8fafc', style = 'classic', visorFinish = 'smoke', size = 84) {
  const vf = VISOR_FINISHES[visorFinish] || VISOR_FINISHES.smoke;
  const uid = 'h_' + Math.random().toString(36).slice(2, 7);
  const gfx =
    style === 'bolt'
      ? `<polygon points="16,18 38,18 28,36 42,36 22,58 29,40 16,40" fill="${graphicColor}" opacity="0.92"/>`
      : style === 'wings'
      ? `<path d="M10 34 Q24 18 42 22 L38 29 Q24 27 14 39 Z" fill="${graphicColor}" opacity="0.9"/><path d="M12 43 Q24 31 38 35 L35 41 Q24 38 15 47 Z" fill="${graphicColor}" opacity="0.72"/>`
      : style === 'star'
      ? `<path d="M28 16 L31.5 25 L41 25.5 L33.5 31.5 L36 41 L28 35.5 L20 41 L22.5 31.5 L15 25.5 L24.5 25 Z" fill="${graphicColor}" opacity="0.92"/>`
      : style === 'stripes'
      ? `<rect x="8" y="20" width="52" height="5" fill="${graphicColor}" opacity="0.9"/><rect x="8" y="29" width="52" height="4" fill="${graphicColor}" opacity="0.65"/><rect x="8" y="47" width="52" height="5" fill="${graphicColor}" opacity="0.9"/>`
      : `<path d="M10 28 H54 V35 H10 Z" fill="${graphicColor}" opacity="0.88"/>`;

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 80 72" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="hc${uid}">
          <path d="M14 44 C10 22, 24 10, 44 10 C62 10, 70 24, 70 38 C70 50, 62 60, 48 60 L20 60 C14 60, 14 52, 14 44 Z"/>
        </clipPath>
        <linearGradient id="vg${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${vf.sheen}"/>
          <stop offset="45%" stop-color="${vf.color}"/>
          <stop offset="100%" stop-color="#020617"/>
        </linearGradient>
      </defs>
      <path d="M14 44 C10 22, 24 10, 44 10 C62 10, 70 24, 70 38 C70 50, 62 60, 48 60 L20 60 C14 60, 14 52, 14 44 Z" fill="${baseColor}" stroke="#e2e8f0" stroke-width="2"/>
      <g clip-path="url(#hc${uid})">
        ${gfx}
      </g>
      <path d="M36 28 L69 27 C70 33, 69 40, 65 45 L38 45 C35 40, 34 33, 36 28 Z" fill="url(#vg${uid})" stroke="#0f172a" stroke-width="1.8"/>
      <path d="M40 31 L62 30" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round"/>
      <circle cx="24" cy="48" r="3" fill="#0f172a" stroke="#94a3b8" stroke-width="1"/>
    </svg>
  `;
}

export function renderCarPreviewSvg(primary, secondary, accent, helmet, visor, pattern = 'stripe', rimColor = '#cbd5e1') {
  const uid = Math.random().toString(36).slice(2, 8);
  const effPrimary = pattern === 'champion_gold' ? '#f59e0b' : pattern === 'carbon_edition' ? '#1e293b' : primary;
  const effAccent = pattern === 'champion_gold' ? '#fef08a' : pattern === 'carbon_edition' ? '#38bdf8' : accent;

  const patOverlay =
    pattern === 'chevron'
      ? `<polygon points="96,41 130,60 96,79 112,79 146,60 112,41" fill="${effAccent}" opacity="0.95"/>`
      : pattern === 'blocks'
      ? `<rect x="86" y="42" width="22" height="15" rx="2" fill="${effAccent}"/><rect x="112" y="63" width="28" height="15" rx="2" fill="${effAccent}"/>`
      : pattern === 'split'
      ? `<rect x="48" y="60" width="194" height="28" fill="${effAccent}" opacity="0.9"/>`
      : pattern === 'carbon' || pattern === 'carbon_edition'
      ? `<rect x="48" y="34" width="194" height="52" fill="#0f172a" opacity="0.35"/><path d="M60 40 L90 80 M90 40 L120 80 M120 40 L150 80 M150 40 L180 80" stroke="${effAccent}" stroke-width="3" opacity="0.65"/>`
      : pattern === 'gradient' || pattern === 'champion_gold'
      ? `<rect x="48" y="34" width="194" height="52" fill="url(#lGrad${uid})" opacity="0.85"/>`
      : pattern === 'rays'
      ? `<path d="M64 40 L165 60 L64 80 M92 38 L210 60 L92 82" fill="none" stroke="${effAccent}" stroke-width="4" opacity="0.85"/>`
      : `<path d="M58 56.5 H198 L206 60 L198 63.5 H58 Z" fill="${effAccent}"/>`;

  return `
    <svg viewBox="0 0 280 120" class="w-full max-w-[280px] h-auto" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="pad${uid}" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stop-color="#334155" stop-opacity="0.72"/>
          <stop offset="65%" stop-color="#1e293b" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="gloss${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
          <stop offset="45%" stop-color="#ffffff" stop-opacity="0.04"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.24"/>
        </linearGradient>
        <linearGradient id="lGrad${uid}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${effAccent}"/>
          <stop offset="60%" stop-color="${effPrimary}" stop-opacity="0.2"/>
          <stop offset="100%" stop-color="${secondary}"/>
        </linearGradient>
        <clipPath id="bodyClip${uid}">
          <path d="M50 48 L74 44 C94 35, 134 34, 152 44 L196 51 L232 55.5 L240 60 L232 64.5 L196 69 L152 76 C134 86, 94 85, 74 76 L50 72 Z"/>
        </clipPath>
      </defs>
      <rect x="6" y="6" width="268" height="108" rx="14" fill="url(#pad${uid})" stroke="rgba(148,163,184,0.18)" stroke-width="1"/>
      <line x1="26" y1="60" x2="254" y2="60" stroke="rgba(148,163,184,0.14)" stroke-width="1" stroke-dasharray="6 6"/>
      <g>
        <rect x="68" y="18" width="38" height="17" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="1.2"/>
        <rect x="76" y="20" width="22" height="3" rx="1" fill="${rimColor}"/>
        <rect x="68" y="85" width="38" height="17" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="1.2"/>
        <rect x="76" y="97" width="22" height="3" rx="1" fill="${rimColor}"/>
        <rect x="188" y="21" width="32" height="14" rx="3.5" fill="#0f172a" stroke="#64748b" stroke-width="1.2"/>
        <rect x="195" y="23" width="18" height="2.5" rx="1" fill="${rimColor}"/>
        <rect x="188" y="85" width="32" height="14" rx="3.5" fill="#0f172a" stroke="#64748b" stroke-width="1.2"/>
        <rect x="195" y="94.5" width="18" height="2.5" rx="1" fill="${rimColor}"/>
      </g>
      <g>
        <path d="M26 24 L54 22 L62 60 L54 98 L26 96 L32 60 Z" fill="${secondary}" stroke="#94a3b8" stroke-width="1.2"/>
        <rect x="28" y="22" width="28" height="4" rx="1.5" fill="${rimColor}"/>
        <rect x="28" y="94" width="28" height="4" rx="1.5" fill="${rimColor}"/>
      </g>
      <path d="M50 48 L74 44 C94 35, 134 34, 152 44 L196 51 L232 55.5 L240 60 L232 64.5 L196 69 L152 76 C134 86, 94 85, 74 76 L50 72 Z"
        fill="${effPrimary}" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.3"/>
      <g clip-path="url(#bodyClip${uid})">
        ${patOverlay}
        <rect x="108" y="40" width="16" height="3" rx="1.5" fill="#0f172a" opacity="0.5"/>
        <rect x="108" y="77" width="16" height="3" rx="1.5" fill="#0f172a" opacity="0.5"/>
        <rect x="48" y="34" width="194" height="52" fill="url(#gloss${uid})"/>
      </g>
      <g>
        <path d="M222 21 L240 25 L246 60 L240 95 L222 99 L228 60 Z" fill="${secondary}" stroke="#94a3b8" stroke-width="1.2"/>
        <path d="M227 25 L236 28 L240 60 L236 92 L227 95" fill="none" stroke="${effAccent}" stroke-width="2.2" opacity="0.9"/>
        <rect x="220" y="19" width="22" height="3.5" rx="1.5" fill="${rimColor}"/>
        <rect x="220" y="97.5" width="22" height="3.5" rx="1.5" fill="${rimColor}"/>
      </g>
      <path d="M64 58 L112 57 L112 63 L64 62 Z" fill="${secondary}" stroke="rgba(255,255,255,0.25)" stroke-width="0.8"/>
      <ellipse cx="136" cy="60" rx="17" ry="10.5" fill="#090d16" stroke="#334155" stroke-width="1.2"/>
      <circle cx="135" cy="60" r="8.5" fill="${helmet}" stroke="#ffffff" stroke-width="1.2"/>
      <path d="M138.5 53.5 A7.5 7.5 0 0 1 138.5 66.5 Z" fill="${visor}"/>
      <path d="M122 60 C131 48, 152 50, 158 60 C152 70, 131 72, 122 60" fill="none" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="154" y1="60" x2="162" y2="60" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
    </svg>
  `;
}
