/* =====================================================================
   4. 64 CLUBES BRASILEIROS INSPIRADOS (20 A, 20 B, 20 C, 4 D)
   Formato compacto: [id, nome, sigla, cidade/UF, c1, c2, pat, estadio, cap, ovr, div]
   ===================================================================== */
const RAW_CLUBS = [
  // SÉRIE A (20)
  ['fla','Rubro-Negro Carioca','RNC','Rio de Janeiro/RJ','#b91c1c','#111827','listras','Arena Guanabara',72000,83,'A'],
  ['pal','Alviverde Paulista','AVP','São Paulo/SP','#15803d','#ffffff','estrela','Parque Palestra',44000,83,'A'],
  ['bot','Estrela Solitária','EST','Rio de Janeiro/RJ','#111827','#ffffff','listras','Engenhão Sul',45000,82,'A'],
  ['sp','Tricolor do Morumbi','TDM','São Paulo/SP','#dc2626','#111827','tricolor','Estádio Morumbi Sul',66000,80,'A'],
  ['int','Colorado Gaúcho','COL','Porto Alegre/RS','#b91c1c','#ffffff','bipartido','Beira-Lago',50000,80,'A'],
  ['cam','Galo das Gerais','GAL','Belo Horizonte/MG','#18181b','#ffffff','listras','Arena Pampulha',46000,80,'A'],
  ['cru','Celeste Mineira','CEL','Belo Horizonte/MG','#1d4ed8','#ffffff','estrela','Mineirão Celeste',61000,79,'A'],
  ['bah','Esquadrão Baiano','ESQ','Salvador/BA','#2563eb','#dc2626','tricolor','Fonte do Sol',48000,79,'A'],
  ['for','Leão do Pici','LDP','Fortaleza/CE','#1d4ed8','#dc2626','tricolor','Arena Castelão Norte',58000,79,'A'],
  ['cor','Timão Alvinegro','TIM','São Paulo/SP','#111827','#ffffff','faixa','Arena Leste',48000,79,'A'],
  ['gre','Imortal Tricolor','IMO','Porto Alegre/RS','#0284c7','#111827','tricolor','Arena do Guaíba',55000,78,'A'],
  ['flu','Tricolor das Laranjeiras','TDL','Rio de Janeiro/RJ','#881337','#15803d','tricolor','Laranjeiras Park',42000,78,'A'],
  ['vas','Gigante da Colina','GIG','Rio de Janeiro/RJ','#111827','#ffffff','faixa','São Januário Sul',26000,77,'A'],
  ['rbb','Massa Bruta','MAB','Bragança Paulista/SP','#ffffff','#dc2626','bipartido','Nabi Arena',17000,76,'A'],
  ['vit','Leão da Barra','LDB','Salvador/BA','#dc2626','#111827','listras','Barradão Sul',32000,75,'A'],
  ['juv','Papada da Serra','PAP','Caxias do Sul/RS','#15803d','#ffffff','listras','Alfredo da Serra',20000,74,'A'],
  ['san','Peixe Praiano','PEI','Santos/SP','#ffffff','#111827','bipartido','Vila do Porto',18000,77,'A'],
  ['mir','Leão do Interior','LDI','Mirassol/SP','#ca8a04','#15803d','faixa','Estádio Municipal',15000,74,'A'],
  ['spo','Leão da Ilha','LIL','Recife/PE','#dc2626','#111827','listras','Ilha do Retiro Sul',32000,75,'A'],
  ['cea','Vozão Alvinegro','VOZ','Fortaleza/CE','#111827','#ffffff','listras','Arena Alencarina',45000,75,'A'],
  // SÉRIE B (20)
  ['cap','Furacão Paranaense','FUR','Curitiba/PR','#b91c1c','#111827','faixa','Arena das Araucárias',42000,74,'B'],
  ['cri','Tigre Carvoeiro','TIG','Criciúma/SC','#ca8a04','#111827','tricolor','Heriberto Sul',20000,73,'B'],
  ['acg','Dragão Goiano','DRA','Goiânia/GO','#dc2626','#111827','listras','Antônio Accioly Sul',16000,73,'B'],
  ['cui','Dourado Pantaneiro','DOU','Cuiabá/MT','#ca8a04','#15803d','bipartido','Arena Pantanal Sul',42000,73,'B'],
  ['nov','Tigre do Vale','TDV','Novo Horizonte/SP','#eab308','#111827','faixa','Jorjão Arena',14000,72,'B'],
  ['goi','Esmeraldino Goiano','ESM','Goiânia/GO','#15803d','#ffffff','estrela','Serrinha Verde',18000,72,'B'],
  ['ope','Fantasma dos Campos','FAN','Ponta Grossa/PR','#111827','#ffffff','listras','Germano Krüger Sul',13000,71,'B'],
  ['ame','Coelho Mineiro','COE','Belo Horizonte/MG','#15803d','#111827','listras','Independência Sul',23000,72,'B'],
  ['vil','Tigrão Goiano','TGO','Goiânia/GO','#dc2626','#ffffff','bipartido','Onésio Brasileiro',15000,71,'B'],
  ['ava','Leão da Ilha Catarinense','LSC','Florianópolis/SC','#0284c7','#ffffff','listras','Ressacada Sul',18000,71,'B'],
  ['ama','Onça Amazônica','ONC','Manaus/AM','#ca8a04','#111827','faixa','Arena da Floresta',40000,70,'B'],
  ['cfc','Coxa Branca Paranaense','COX','Curitiba/PR','#166534','#ffffff','listras','Couto Pereira Sul',40000,72,'B'],
  ['pay','Papão da Curuzu','PAC','Belém/PA','#0284c7','#ffffff','listras','Curuzu Arena',19000,71,'B'],
  ['bsp','Pantera da Mogiana','PAN','Ribeirão Preto/SP','#dc2626','#111827','tricolor','Santa Cruz Sul',25000,70,'B'],
  ['cha','Verdão do Oeste','VDO','Chapecó/SC','#15803d','#ffffff','estrela','Arena Condá Sul',20000,70,'B'],
  ['crb','Galo da Praia','GDP','Maceió/AL','#dc2626','#ffffff','faixa','Rei Pelé Sul',20000,70,'B'],
  ['vol','Esquadrão de Aço','EDA','Volta Redonda/RJ','#eab308','#111827','listras','Raulino de Oliveira',18000,69,'B'],
  ['ath','Esquadrão Mineiro','EMI','São João del-Rei/MG','#111827','#ffffff','bipartido','Arena Sicredi Sul',12000,69,'B'],
  ['fer','Locomotiva Paulista','LOC','Araraquara/SP','#881337','#ffffff','bipartido','Fonte Luminosa Sul',20000,69,'B'],
  ['rem','Leão Azul Paraense','LAP','Belém/PA','#1e3a8a','#ffffff','estrela','Baenão Sul',18000,70,'B'],
  // SÉRIE C (20)
  ['pon','Macaca Campineira','MAC','Campinas/SP','#111827','#ffffff','faixa','Moisés Lucarelli',19000,68,'C'],
  ['itu','Galo de Itu','GIT','Itu/SP','#dc2626','#111827','listras','Novelli Júnior',16000,67,'C'],
  ['bru','Quadricolor Catarinense','QUA','Brusque/SC','#ca8a04','#dc2626','tricolor','Augusto Bauer',10000,67,'C'],
  ['gua','Bugre Campineiro','BUG','Campinas/SP','#15803d','#ffffff','bipartido','Brinco de Ouro',25000,68,'C'],
  ['lon','Tubarão do Norte','TUB','Londrina/PR','#0284c7','#ffffff','listras','Estádio do Café',28000,67,'C'],
  ['sbe','Tigre do ABC','ABC','São Bernardo/SP','#eab308','#111827','listras','Primeiro de Maio',14000,67,'C'],
  ['ypi','Canarinho Gaúcho','CAN','Erechim/RS','#eab308','#15803d','faixa','Colosso da Lagoa',20000,66,'C'],
  ['bpb','Belo da Paraíba','BEL','João Pessoa/PB','#111827','#ffffff','estrela','Almeidão Sul',22000,67,'C'],
  ['nau','Timbu Pernambucano','TBU','Recife/PE','#dc2626','#ffffff','listras','Aflitos Sul',20000,67,'C'],
  ['csa','Azulão do Mutange','AZU','Maceió/AL','#1d4ed8','#ffffff','listras','Rei Pelé Norte',20000,66,'C'],
  ['fig','Furacão do Estreito','FDE','Florianópolis/SC','#111827','#ffffff','listras','Orlando Scarpelli',19000,66,'C'],
  ['tom','Gavião Carcará','GAV','Tombos/MG','#dc2626','#ffffff','bipartido','Almeidão MG',8000,65,'C'],
  ['con','Dragão do Bairro','DDB','Aracaju/SE','#1d4ed8','#ffffff','bipartido','Batistão Sul',16000,65,'C'],
  ['abc','Mais Querido Potiguar','MQR','Natal/RN','#111827','#ffffff','listras','Frasqueirão Sul',18000,66,'C'],
  ['cax','Grená do Povo','GRE','Caxias do Sul/RS','#881337','#ffffff','bipartido','Centenário Sul',20000,65,'C'],
  ['flo','Lobo do Vale','LOB','Floresta/CE','#15803d','#ffffff','faixa','Presidente Vargas',14000,64,'C'],
  ['ret','Fênix Pernambucana','FEN','Camaragibe/PE','#1e3a8a','#eab308','faixa','Arena Pernambuco',30000,65,'C'],
  ['ana','Galo da Comarca','GCO','Anápolis/GO','#dc2626','#1d4ed8','tricolor','Jonas Duarte',14000,64,'C'],
  ['ita','Tremendão Sergipano','TRE','Itabaiana/SE','#1d4ed8','#dc2626','tricolor','Etelvino Mendonça',12000,64,'C'],
  ['mar','Dogão Paranaense','DOG','Maringá/PR','#15803d','#111827','listras','Willie Davids',16000,65,'C'],
  // SÉRIE D (4 reservas para acesso/rebaixamento)
  ['sta','Cobra Coral Pernambucana','COR','Recife/PE','#dc2626','#111827','tricolor','Arruda Sul',45000,64,'D'],
  ['por','Lusa Paulistana','LUS','São Paulo/SP','#dc2626','#15803d','listras','Canindé Sul',21000,64,'D'],
  ['bra','Xavante Gaúcho','XAV','Pelotas/RS','#dc2626','#111827','bipartido','Bento Freitas',18000,63,'D'],
  ['man','Gavião do Norte','GNO','Manaus/AM','#15803d','#ffffff','estrela','Colina AM',12000,63,'D']
];

const CLUBS = RAW_CLUBS.map(r => ({
  id: r[0], name: r[1], abbr: r[2], city: r[3], c1: r[4], c2: r[5],
  pat: r[6], stadium: r[7], cap: r[8], baseOvr: r[9], initDiv: r[10],
  budget: r[10]==='A' ? (r[9]>=81?12000000:7500000) : r[10]==='B' ? 3200000 : 1200000,
  goal: r[10]==='A' ? (r[9]>=81?'Título':r[9]>=78?'G-4':'Permanência') : (r[9]>=72||r[9]>=67?'Acesso':'Permanência')
}));
const CLUB_MAP = Object.fromEntries(CLUBS.map(c => [c.id, c]));
const getClub = id => CLUB_MAP[id] || CLUBS[0];

/* =====================================================================
   5. CONSTANTES TÁTICAS, TRAÇOS E GERADOR DE ELENCOS
   ===================================================================== */
const TRAITS = {
  paredao: { icon: '🧤', name: 'Paredão', desc: '+10% defesas difíceis' },
  xerife:  { icon: '🛡️', name: 'Xerife', desc: '+8% desarmes e bola aérea' },
  flecha:  { icon: '⚡', name: 'Flecha', desc: '+10% em contra-ataques' },
  maestro: { icon: '🎯', name: 'Maestro', desc: '+10% passes e assistências' },
  matador: { icon: '🔥', name: 'Matador', desc: '+12% conversão de gols' },
  decisivo:{ icon: '⭐', name: 'Decisivo', desc: 'Brilha após os 75 min e mata-mata' },
  lider:   { icon: '👑', name: 'Líder', desc: 'Eleva a moral do time em campo' },
  pulmao:  { icon: '💨', name: 'Pulmão', desc: '-30% desgaste físico' }
};

const FORMATIONS = {
  '4-3-3': [
    {r:'GOL',x:50,y:90},{r:'LAT',x:15,y:72},{r:'ZAG',x:38,y:76},{r:'ZAG',x:62,y:76},{r:'LAT',x:85,y:72},
    {r:'VOL',x:50,y:58},{r:'MEI',x:28,y:46},{r:'MEI',x:72,y:46},
    {r:'PON',x:18,y:24},{r:'ATA',x:50,y:17},{r:'PON',x:82,y:24}
  ],
  '4-4-2': [
    {r:'GOL',x:50,y:90},{r:'LAT',x:15,y:72},{r:'ZAG',x:38,y:76},{r:'ZAG',x:62,y:76},{r:'LAT',x:85,y:72},
    {r:'PON',x:16,y:47},{r:'VOL',x:39,y:54},{r:'MEI',x:61,y:50},{r:'PON',x:84,y:47},
    {r:'ATA',x:36,y:20},{r:'ATA',x:64,y:20}
  ],
  '3-5-2': [
    {r:'GOL',x:50,y:90},{r:'ZAG',x:24,y:75},{r:'ZAG',x:50,y:77},{r:'ZAG',x:76,y:75},
    {r:'LAT',x:14,y:50},{r:'VOL',x:35,y:56},{r:'MEI',x:50,y:43},{r:'VOL',x:65,y:56},{r:'LAT',x:86,y:50},
    {r:'ATA',x:36,y:20},{r:'ATA',x:64,y:20}
  ],
  '4-2-3-1': [
    {r:'GOL',x:50,y:90},{r:'LAT',x:15,y:73},{r:'ZAG',x:38,y:76},{r:'ZAG',x:62,y:76},{r:'LAT',x:85,y:73},
    {r:'VOL',x:36,y:58},{r:'VOL',x:64,y:58},
    {r:'PON',x:19,y:37},{r:'MEI',x:50,y:35},{r:'PON',x:81,y:37},{r:'ATA',x:50,y:16}
  ],
  '4-1-4-1': [
    {r:'GOL',x:50,y:90},{r:'LAT',x:15,y:73},{r:'ZAG',x:38,y:76},{r:'ZAG',x:62,y:76},{r:'LAT',x:85,y:73},
    {r:'VOL',x:50,y:60},
    {r:'PON',x:16,y:40},{r:'MEI',x:39,y:43},{r:'MEI',x:61,y:43},{r:'PON',x:84,y:40},{r:'ATA',x:50,y:17}
  ]
};

const POSTURES = {
  retranca:    { lbl:'Retranca',     atq:0.88, mei:0.96, def:1.14, fat:0.74 },
  equilibrado: { lbl:'Equilibrado',  atq:1.00, mei:1.00, def:1.00, fat:1.00 },
  pressao:     { lbl:'Pressão Alta', atq:1.14, mei:1.05, def:0.90, fat:1.35 }
};

const STYLES = {
  toque:  { lbl:'Toque Curto',   atq:1.02, mei:1.08, def:0.98 },
  contra: { lbl:'Contra-Ataque', atq:1.07, mei:0.94, def:1.05 },
  aerea:  { lbl:'Bola Aérea',    atq:1.05, mei:0.97, def:1.04 }
};

const FNAMES = ['Gabriel','Lucas','Matheus','Pedro','Rafael','Bruno','Felipe','Thiago','Caio','Diego','Vinícius','Rodrigo','Gustavo','Eduardo','Henrique','Danilo','Igor','Renan','Kauã','Breno','Luan','Arthur','Murilo','Yuri','Douglas','Vitor','João','André','Wallace','Davi','Samuel','Otávio','Heitor','César','Fábio','Leandro','Renato','Sérgio','Marcelo','Ramon','Evandro','Cláudio','Elias','Jairo','Natan','Ruan','Lucca','Thales','Hugo','Tarcísio','Weverton','Alisson','Bento'];
const LNAMES = ['Silva','Santos','Oliveira','Souza','Pereira','Costa','Rodrigues','Almeida','Lima','Araújo','Fernandes','Carvalho','Gomes','Martins','Rocha','Ribeiro','Alves','Monteiro','Mendes','Barros','Freitas','Barbosa','Teixeira','Moura','Cardoso','Nogueira','Duarte','Cavalcante','Borges','Machado','Rezende','Fonseca','Azevedo','Vieira','Sales','Pinto','Brito','Xavier','Ferreira','Camargo','Vargas'];
const NICKNAMES = [
  'Dudu','Léo','Juninho','Vitinho','Pepê','Paulinho','Neto','Tiquinho','Rony','Nino','Keno','Ganso','Dodô','Marinho','Ramiro',
  'Pedrinho','Fabinho','Tadeu','Guga','Nenê','Beto','Betão','Cacá','Zeca','Biel','Tuta','Nando','Leco','Juca','Biro',
  'Baiano','Carioca','Mineiro','Gaúcho','Pará','Alemão','Piauí','Maranhão','Sergipe','Foguinho','Canhotinha','Fumaça','Rafa','Gui','Kiko',
  'Vavá','Zé Rafael','Zé Roberto','Zé Carlos','Jorginho','Breno Lopes','Marcos Rocha','Tchê Tchê','Léo Ortiz','Biro-Biro','Sassa','Dadá','Tonhão','Dida','Taffarel',
  'Chico','Bola','Cadu','Pato','Pipoca','Pelezinho','Piru','Zico','Dunga','Bala','Negueba','Caju','Muralha','Fera','Neguinho'
];
const FEET = ['Dir','Dir','Dir','Esq','Amb'];

function pickCreativePlayerName() {
  const roll = Math.random();
  if (roll < 0.30) {
    // Apelido clássico / nome de camisa
    return NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)];
  }
  if (roll < 0.56) {
    // Apenas o primeiro nome
    return FNAMES[Math.floor(Math.random() * FNAMES.length)];
  }
  // Nome e sobrenome completos (nunca abreviado)
  const fn = FNAMES[Math.floor(Math.random() * FNAMES.length)];
  const ln = LNAMES[Math.floor(Math.random() * LNAMES.length)];
  return `${fn} ${ln}`;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
const fmtMoney = v => {
  const abs = Math.abs(v);
  const s = v < 0 ? '-' : '';
  if (abs >= 1e6) return `${s}R$ ${(abs/1e6).toFixed(2).replace('.',',')}M`;
  if (abs >= 1e3) return `${s}R$ ${Math.round(abs/1e3)}k`;
  return `${s}R$ ${Math.round(abs)}`;
};

function makePlayer(id, pos, baseOvr, isYouth = false) {
  const fullName = pickCreativePlayerName();
  const age = isYouth ? (16 + Math.floor(Math.random() * 4)) : (18 + Math.floor(Math.random() * 17));
  const b = clamp(baseOvr + Math.floor(Math.random() * 7) - 3, 45, 92);
  let atq = b, mei = b, def = b, fis = clamp(b + Math.floor(Math.random()*9)-4, 50, 95);
  if (pos === 'GOL') { def = clamp(b+5,45,95); mei = clamp(b-14,35,85); atq = clamp(b-26,25,75); }
  else if (pos === 'ZAG') { def = clamp(b+5,45,95); mei = clamp(b-6,35,88); atq = clamp(b-15,30,80); }
  else if (pos === 'LAT') { def = clamp(b+2,45,93); mei = clamp(b+1,40,92); atq = clamp(b-4,35,88); fis = clamp(b+5,55,96); }
  else if (pos === 'VOL') { def = clamp(b+3,45,93); mei = clamp(b+3,45,93); atq = clamp(b-7,35,85); }
  else if (pos === 'MEI') { mei = clamp(b+5,45,95); atq = clamp(b+1,40,92); def = clamp(b-6,35,85); }
  else if (pos === 'PON') { atq = clamp(b+4,45,95); mei = clamp(b+1,40,92); def = clamp(b-14,30,80); fis = clamp(b+4,55,96); }
  else if (pos === 'ATA') { atq = clamp(b+6,45,95); mei = clamp(b-4,35,88); def = clamp(b-18,25,78); }

  const ovr = pos==='GOL' ? def : pos==='ZAG' ? clamp(def*0.7+fis*0.2+mei*0.1,45,95) :
              pos==='LAT' ? clamp(def*0.45+mei*0.3+fis*0.25,45,95) : pos==='VOL' ? clamp(def*0.45+mei*0.45+fis*0.1,45,95) :
              pos==='MEI' ? clamp(mei*0.6+atq*0.3+fis*0.1,45,95) : pos==='PON' ? clamp(atq*0.5+mei*0.3+fis*0.2,45,95) :
              clamp(atq*0.7+mei*0.2+fis*0.1,45,95);
  const pot = clamp(ovr + (age <= 20 ? 12 : age <= 24 ? 6 : 1), ovr, 95);
  const traitPool = pos==='GOL'?['paredao','lider']:pos==='ZAG'?['xerife','lider']:pos==='LAT'?['flecha','pulmao']:
                    pos==='VOL'?['xerife','pulmao','lider']:pos==='MEI'?['maestro','decisivo']:pos==='PON'?['flecha','decisivo']:['matador','decisivo'];
  const trait = Math.random() < (isYouth ? 0.45 : 0.35) ? traitPool[Math.floor(Math.random()*traitPool.length)] : null;
  const value = Math.round(Math.pow(Math.max(1, ovr - 48), 2.35) * (age < 24 ? 2200 : age > 30 ? 900 : 1500));
  const salary = Math.max(4000, Math.round(value * 0.014));

  return {
    id, name: fullName, short: fullName, pos, age, foot: FEET[Math.floor(Math.random()*FEET.length)],
    num: 1, atq, mei, def, fis, ovr, pot, moral: 75, energy: 96,
    value, salary, contract: 1 + Math.floor(Math.random()*3),
    games: 0, yellows: 0, susp: 0, injury: 0, goals: 0, assists: 0, trait, forSale: false, ovrDelta: 0
  };
}

function generateSquad(club) {
  const roles = ['GOL','LAT','ZAG','ZAG','LAT','VOL','MEI','MEI','PON','ATA','PON',
                 'GOL','ZAG','LAT','VOL','MEI','MEI','PON','ATA','ATA'];
  const nums = [1,2,3,4,6,5,8,10,7,9,11,12,13,14,15,16,17,18,19,20];
  return roles.map((pos, i) => {
    const p = makePlayer(`${club.id}_${i}_${Math.random().toString(36).slice(2,5)}`, pos, club.baseOvr + (i<11?1:-3));
    p.num = nums[i];
    return p;
  });
}

// Compatibilidade: 1 = ideal (verde), 0.88 = adaptável (amarelo), 0.58 = fora (vermelho)
function posCompat(pPos, slotPos) {
  if (pPos === slotPos) return 1;
  if (slotPos === 'GOL' || pPos === 'GOL') return 0.52;
  const near = {
    ZAG: ['LAT','VOL'], LAT: ['ZAG','VOL','PON'], VOL: ['ZAG','MEI','LAT'],
    MEI: ['VOL','PON','ATA'], PON: ['MEI','ATA','LAT'], ATA: ['PON','MEI']
  };
  return (near[slotPos] && near[slotPos].includes(pPos)) ? 0.88 : 0.65;
}

function autoLineupSquad(squad, formKey) {
  const slots = FORMATIONS[formKey] || FORMATIONS['4-3-3'];
  const avail = squad.filter(p => p.susp === 0 && p.injury === 0);
  const unavail = squad.filter(p => p.susp > 0 || p.injury > 0);
  const chosen = [];
  const pool = [...avail];

  slots.forEach(s => {
    if (!pool.length) return;
    pool.sort((a, b) => (b.ovr * posCompat(b.pos, s.r) * (0.6 + b.energy/250)) - (a.ovr * posCompat(a.pos, s.r) * (0.6 + a.energy/250)));
    chosen.push(pool.shift());
  });
  return [...chosen, ...pool, ...unavail];
}

const TRAINING_FOCUSES = {
  equilibrado: {
    key: 'equilibrado',
    icon: '⚖️',
    lbl: 'Equilibrado',
    desc: 'Recuperação normal + leve ganho de moral'
  },
  recuperacao: {
    key: 'recuperacao',
    icon: '🔋',
    lbl: 'Recuperação Física',
    desc: 'Recupera energia mais rápido em maratonas'
  },
  ofensivo: {
    key: 'ofensivo',
    icon: '⚔️',
    lbl: 'Foco Ofensivo',
    desc: 'Bônus temporário de ataque em semanas livres'
  },
  defensivo: {
    key: 'defensivo',
    icon: '🛡️',
    lbl: 'Foco Defensivo',
    desc: 'Bônus temporário de defesa em semanas livres'
  }
};

const TACTIC_INSTRUCTIONS = {
  lineHeight: {
    lbl: 'Altura da Linha Defensiva',
    opts: [
      { val: 'baixa', lbl: 'Baixa' },
      { val: 'media', lbl: 'Média' },
      { val: 'alta', lbl: 'Alta' }
    ]
  },
  passing: {
    lbl: 'Estilo de Passe',
    opts: [
      { val: 'curto', lbl: 'Curto' },
      { val: 'misto', lbl: 'Misto' },
      { val: 'direto', lbl: 'Direto' }
    ]
  },
  tempo: {
    lbl: 'Ritmo de Jogo',
    opts: [
      { val: 'cadenciado', lbl: 'Cadenciado' },
      { val: 'equilibrado', lbl: 'Equilibrado' },
      { val: 'intenso', lbl: 'Intenso' }
    ]
  },
  pressing: {
    lbl: 'Marcação / Pressão',
    opts: [
      { val: 'zonal', lbl: 'Zonal' },
      { val: 'bola', lbl: 'Pressão na Bola' },
      { val: 'alta', lbl: 'Pressão Alta' }
    ]
  }
};

const DEFAULT_TACTICS = {
  lineHeight: 'media',
  passing: 'misto',
  tempo: 'equilibrado',
  pressing: 'zonal'
};

const TRAINING_INTENSITIES = {
  leve: {
    key: 'leve',
    icon: '🟢',
    lbl: 'Leve',
    desc: 'Recupera energia mais rápido, zero risco de lesão',
    energyMult: 1.35,
    injuryRisk: 0,
    bonusCap: 3
  },
  normal: {
    key: 'normal',
    icon: '🟡',
    lbl: 'Normal',
    desc: 'Equilíbrio ideal entre forma física e evolução',
    energyMult: 1.0,
    injuryRisk: 0.004,
    bonusCap: 4
  },
  pesada: {
    key: 'pesada',
    icon: '🔴',
    lbl: 'Pesada',
    desc: 'Maior bônus tático, mas recupera menos energia',
    energyMult: 0.65,
    injuryRisk: 0.012,
    bonusCap: 5
  }
};

function getTacticProfile(postureKey, styleKey, instructions = null) {
  const t = { ...DEFAULT_TACTICS, ...(instructions || {}) };
  let atqMult = 1, meiMult = 1, defMult = 1;
  let possMult = 1, tempoMult = 1, fatMult = 1, foulMult = 1, counterRisk = 0;

  if (t.lineHeight === 'alta') { atqMult *= 1.03; meiMult *= 1.03; defMult *= 0.96; possMult *= 1.05; counterRisk += 0.04; fatMult *= 1.05; }
  else if (t.lineHeight === 'baixa') { defMult *= 1.05; atqMult *= 0.96; possMult *= 0.93; counterRisk -= 0.03; fatMult *= 0.94; }

  if (t.passing === 'curto') { possMult *= 1.12; meiMult *= 1.04; tempoMult *= 0.94; }
  else if (t.passing === 'direto') { possMult *= 0.88; atqMult *= 1.04; tempoMult *= 1.09; counterRisk += 0.01; }

  if (t.tempo === 'intenso') { tempoMult *= 1.18; atqMult *= 1.04; fatMult *= 1.2; foulMult *= 1.08; }
  else if (t.tempo === 'cadenciado') { tempoMult *= 0.86; possMult *= 1.05; fatMult *= 0.84; foulMult *= 0.92; }

  if (t.pressing === 'alta') { defMult *= 1.03; meiMult *= 1.04; possMult *= 1.07; fatMult *= 1.22; foulMult *= 1.3; }
  else if (t.pressing === 'bola') { meiMult *= 1.02; possMult *= 1.02; fatMult *= 1.08; foulMult *= 1.12; }
  else { fatMult *= 0.92; foulMult *= 0.9; }

  // Incorpora postura/estilo nos indicadores visuais (0-100)
  const po = POSTURES[postureKey] || POSTURES.equilibrado;
  const st = STYLES[styleKey] || STYLES.toque;
  const norm = v => clamp(v, 18, 98);
  const summary = {
    atq: norm(52 + (po.atq * st.atq * atqMult - 1) * 210 + (tempoMult - 1) * 45),
    def: norm(52 + (po.def * st.def * defMult - 1) * 220),
    poss: norm(50 + (possMult - 1) * 190 + (styleKey === 'toque' ? 12 : styleKey === 'contra' ? -10 : -4)),
    fat: norm(46 + (po.fat * fatMult - 1) * 120)
  };

  return { atqMult, meiMult, defMult, possMult, tempoMult, fatMult, foulMult, counterRisk, summary };
}

const MANAGER_ORIGINS = {
  estrategista: { key: 'estrategista', icon: '🧠', lbl: 'Estrategista', skill: 'tatica', desc: '+1 em Tática inicial' },
  formador: { key: 'formador', icon: '🌱', lbl: 'Formador', skill: 'olheiro', desc: '+1 em Olheiro & Base inicial' },
  motivador: { key: 'motivador', icon: '🔥', lbl: 'Motivador', skill: 'gestao', desc: '+1 em Gestão de Grupo inicial' },
  negociador: { key: 'negociador', icon: '🤝', lbl: 'Negociador', skill: 'negociacao', desc: '+1 em Negociação inicial' }
};

const MANAGER_SKILLS = [
  { key: 'tatica', icon: '🧠', lbl: 'Tática', desc: 'Aumenta a eficiência tática da equipe nas partidas (+1,2% por nível).' },
  { key: 'negociacao', icon: '🤝', lbl: 'Negociação', desc: 'Desconto em compras, melhores ofertas de venda e renovações mais baratas.' },
  { key: 'gestao', icon: '🔥', lbl: 'Gestão de Grupo', desc: 'Mais moral, menos desgaste emocional e recuperação física diária extra.' },
  { key: 'olheiro', icon: '🌱', lbl: 'Olheiro & Base', desc: 'Eleva qualidade e potencial dos jovens revelados na peneira.' }
];

const MANAGER_AVATARS = [
  { id: 'av1', lbl: 'Clássico', bg: '#0f3d28', suit: '#1e293b', skin: '#e8be9e', hair: '#1c1917', accent: '#e5b94c' },
  { id: 'av2', lbl: 'Esportivo', bg: '#0b2f3a', suit: '#15803d', skin: '#d19c75', hair: '#292524', accent: '#f8fafc' },
  { id: 'av3', lbl: 'Executivo', bg: '#1e293b', suit: '#0f172a', skin: '#f1c9a5', hair: '#44403c', accent: '#ef4444' },
  { id: 'av4', lbl: 'Veterano', bg: '#2c1f1a', suit: '#334155', skin: '#c68d65', hair: '#cbd5e1', accent: '#e5b94c' },
  { id: 'av5', lbl: 'Moderno', bg: '#1f2937', suit: '#1d4ed8', skin: '#8d5524', hair: '#09090b', accent: '#38bdf8' },
  { id: 'av6', lbl: 'Ousado', bg: '#3b0f1c', suit: '#7f1d1d', skin: '#f0c8a8', hair: '#78350f', accent: '#fde68a' }
];

const TV_RIGHTS_MONTHLY = {
  A: 1450000,
  B: 580000,
  C: 210000
};

function calcTeamPower(starters, formKey, postureKey, styleKey, isHome, trainingBonus = null, instructions = null, managerTaticaLvl = 1) {
  const slots = FORMATIONS[formKey] || FORMATIONS['4-3-3'];
  const po = POSTURES[postureKey] || POSTURES.equilibrado;
  const st = STYLES[styleKey] || STYLES.toque;
  const tac = getTacticProfile(postureKey, styleKey, instructions);
  let atq = 0, mei = 0, def = 0, count = 0;
  const hasLeader = starters.some(p => p && !p.red && p.trait === 'lider');

  starters.forEach((p, i) => {
    if (!p || p.red) return;
    count++;
    const comp = posCompat(p.pos, slots[i] ? slots[i].r : p.pos);
    const ene = 0.65 + (Math.max(10, p.energy) / 100) * 0.35;
    const mor = 0.92 + (Math.min(100, p.moral + (hasLeader ? 5 : 0)) / 100) * 0.14;
    const m = comp * ene * mor;
    atq += p.atq * m; mei += p.mei * m; def += p.def * m;
  });
  const div = Math.max(1, count);
  const penRed = count < 11 ? (count / 11) : 1;
  const home = isHome ? 1.035 : 1;
  const bVal = trainingBonus && trainingBonus.val > 0 ? Math.min(5, Number(trainingBonus.val) || 0) : 0;
  const bAtq = trainingBonus && trainingBonus.type === 'ofensivo' ? bVal : 0;
  const bDef = trainingBonus && trainingBonus.type === 'defensivo' ? bVal : 0;
  const tacBonus = 1 + Math.max(0, (Number(managerTaticaLvl) || 1) - 1) * 0.012;

  const finalAtq = Math.round(((atq / div) * po.atq * st.atq * tac.atqMult * home * penRed + bAtq) * tacBonus);
  const finalMei = Math.round(((mei / div) * po.mei * st.mei * tac.meiMult * home * penRed) * tacBonus);
  const finalDef = Math.round(((def / div) * po.def * st.def * tac.defMult * home * penRed + bDef) * tacBonus);
  const finalOvr = Math.round((((atq + mei + def) / (div * 3)) * home * penRed + (bAtq + bDef) / 3) * tacBonus);
  return { atq: finalAtq, mei: finalMei, def: finalDef, ovr: finalOvr };
}

const RIVALRY_GROUPS = [
  ['fla', 'bot', 'flu', 'vas'], // RJ
  ['pal', 'sp', 'cor', 'san'],  // SP capital & litoral
  ['pon', 'gua'],               // Campinas
  ['cam', 'cru', 'ame'],        // MG
  ['int', 'gre'],               // RS (Gre-Nal)
  ['juv', 'cax'],               // Caxias (Ca-Ju)
  ['bah', 'vit'],               // BA (Ba-Vi)
  ['for', 'cea'],               // CE (Clássico-Rei)
  ['spo', 'nau', 'sta'],        // PE
  ['cap', 'cfc'],               // PR (Atletiba)
  ['goi', 'vil', 'acg'],        // GO
  ['pay', 'rem'],               // PA (Re-Pa)
  ['crb', 'csa'],               // AL
  ['ava', 'fig'],               // SC (Florianópolis)
  ['cri', 'cha']                // SC
];

function isRivalry(idA, idB) {
  if (!idA || !idB || idA === idB) return false;
  return RIVALRY_GROUPS.some(g => g.includes(idA) && g.includes(idB));
}

export {
  RAW_CLUBS,
  CLUBS,
  CLUB_MAP,
  getClub,
  RIVALRY_GROUPS,
  isRivalry,
  TRAITS,
  FORMATIONS,
  POSTURES,
  STYLES,
  TRAINING_FOCUSES,
  TACTIC_INSTRUCTIONS,
  DEFAULT_TACTICS,
  TRAINING_INTENSITIES,
  MANAGER_ORIGINS,
  MANAGER_SKILLS,
  MANAGER_AVATARS,
  TV_RIGHTS_MONTHLY,
  getTacticProfile,
  FNAMES,
  LNAMES,
  FEET,
  clamp,
  fmtMoney,
  makePlayer,
  generateSquad,
  posCompat,
  autoLineupSquad,
  calcTeamPower
};
