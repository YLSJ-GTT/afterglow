/* ==========================================================================
   1. UTILITIES & MATRIX MATH
   ========================================================================== */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const pad2 = n => String(n).padStart(2, '0');
const fmtTime = s => { s = Math.max(0, Math.floor(s)); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
const fmtDist = d => d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
};
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rr = (rng, a, b) => a + (b - a) * rng();
const ri = (rng, a, b) => Math.floor(rr(rng, a, b + 1));
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
function shuffled(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}
const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const vmul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const vmix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---- tiny vector / matrix library (column-major 4x4) ---- */
const m4id = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function m4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}
const m4chain = (...ms) => { let r = ms[0]; for (let i = 1; i < ms.length; i++) r = m4mul(r, ms[i]); return r; };
function m4T(x, y, z) { const m = m4id(); m[12] = x; m[13] = y; m[14] = z; return m; }
function m4S(x, y, z) { const m = m4id(); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; }
function m4RY(a) { const c = Math.cos(a), s = Math.sin(a); const m = m4id(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
function m4RX(a) { const c = Math.cos(a), s = Math.sin(a); const m = m4id(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
function m4RZ(a) { const c = Math.cos(a), s = Math.sin(a); const m = m4id(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
function m4perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far), m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f; m[10] = (far + near) * nf; m[11] = -1; m[14] = 2 * far * near * nf;
  return m;
}
function m4lookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
  let yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * eye[0] + xy * eye[1] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1]);
}
function project(vp, x, y, z) {
  const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  return [
    (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w,
    (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w,
    w
  ];
}

/* ==========================================================================
   2. WORLD DATA & NTE x GTA 3.0 GAMEPLAY DEFINITIONS
   ========================================================================== */
const DISTRICTS = {
  old:    { cn: '旧城',       en: 'OLD TOWN',      map: '#b27a5f' },
  park:   { cn: '中央公园',   en: 'MERIDIAN PARK', map: '#40795b' },
  art:    { cn: '艺文区',     en: 'ARTS QUARTER',  map: '#8b6cb3' },
  core:   { cn: '中央商务区', en: 'THE CORE',      map: '#4e709e' },
  market: { cn: '夜市集',     en: 'NIGHT MARKET',  map: '#b78943' },
  harbor: { cn: '港湾',       en: 'HARBOUR',       map: '#40708a' }
};
const DISTRICT_KEYS = ['old', 'park', 'art', 'core', 'market', 'harbor'];
// 6x6 blocks, rows north -> south. 0 old · 1 park · 2 art · 3 core · 4 market · 5 harbor
const BLOCK_ROWS = [
  [0, 0, 1, 1, 2, 2],
  [0, 0, 1, 1, 2, 2],
  [0, 0, 3, 3, 3, 4],
  [4, 0, 3, 3, 4, 4],
  [4, 4, 3, 4, 5, 4],
  [5, 5, 5, 5, 5, 5]
];
const TYPE_TO_DISTRICT = ['old', 'park', 'art', 'core', 'market', 'harbor'];
const TYPE_DIST = TYPE_TO_DISTRICT;
const CENTERS = [-155, -93, -31, 31, 93, 155];
const ROADS = [-186, -124, -62, 0, 62, 124, 186];
const CITY = {
  pitch: 62, blockHalf: 23, roadHalf: 5, sidewalk: 3,
  boundX: 196, boundSouth: 201.2, pierMinX: 24.4, pierMaxX: 37.6, pierMaxZ: 250.4,
  waterZ: 202, pierZ0: 197, pierZ1: 253, pierMidX: 31
};
const SPECIAL = {
  '0,1': 'clock', '1,5': 'mural', '2,2': 'tower', '2,3': 'coreplaza',
  '3,4': 'arcade', '5,1': 'wharf'
};

// Eight signals + one epilogue. pos is [x, z].
const ECHOES = [
  { id: 'core', place: '子午广场', en: 'MERIDIAN SQUARE', district: 'core', title: '加班灯', color: [.62, .82, 1.0],
    pos: [31, -31], text: '夜里两点，还有一层楼亮着。保洁阿姨给它起了个名字：给晚归的人留的加班灯。' },
  { id: 'clock', place: '旧城钟楼', en: 'CLOCK TOWER', district: 'old', title: '慢车', color: [1.0, .70, .36],
    pos: [-93, -155], text: '钟慢了两分钟，整条街却没人去调。有人说，那两分钟是留给赶不上末班车的人的。' },
  { id: 'park', place: '中央公园', en: 'MERIDIAN PARK', district: 'park', title: '长椅', color: [.55, .95, .72],
    pos: [31, -93], text: '长椅背后刻着一行小字：如果走散了，就在这里等一场雨。后来雨没来，等人的人来了。' },
  { id: 'mural', place: '艺文区 · 涂鸦墙', en: 'MURAL COURT', district: 'art', title: '未完成', color: [1.0, .48, .72],
    pos: [155, -93], text: '墙上的画只画了一半。画家说，剩下的一半留给明天。而明天，总会有人接着画。' },
  { id: 'market', place: '市场拱廊', en: 'MARKET ARCADE', district: 'market', title: '收摊', color: [1.0, .60, .32],
    pos: [93, 31], text: '卖花的阿婆每天多留一盏灯。她不卖花，只等一个很久没来取花的人。' },
  { id: 'wharf', place: '旧码头', en: 'OLD WHARF', district: 'harbor', title: '灯塔', color: [1.0, .78, .48],
    pos: [-93, 155], text: '灯塔早就拆了。可渔船回港时，还是会朝那个方向按一声喇叭。' },
  { id: 'wheel', place: '港湾摩天轮', en: 'HARBOUR WHEEL', district: 'harbor', title: '最后一圈', color: [.45, .90, 1.0],
    pos: [31, 216], text: '摩天轮每天关灯前都会多转一圈，给那些舍不得下来的人。' },
  { id: 'tram', place: '末班站', en: 'LAST STOP', district: 'market', title: '末班', color: [1.0, .90, .72],
    pos: [-192.5, 31], text: '末班车从不载客。司机说，它在等一个总说“下一次”的人。' },
  { id: 'afterglow', place: '子午塔下', en: 'FOOT OF MERIDIAN TOWER', district: 'core', title: '余晖', color: [1.0, .72, .45],
    pos: [-42, -42], final: true, text: '最后一缕光不是太阳留下的。是每一个还醒着的人，替这座城留的。' }
];
const ORDINARY_ECHOES = ECHOES.filter(e => !e.final);
const FINAL_ECHO = ECHOES.find(e => e.final);
const SHARD_POSITIONS = [
  [55.7, -25.4], [6.4, -36.6], [35.2, -55.6], [26.2, -6.6],
  [-31, -93], [31, -112], [-45, -145], [15, -146],
  [-98, -150], [-88, -160], [-99, -162],
  [150, -88], [160, -98],
  [86, 24], [100, 38],
  [-86, 146], [-100, 162],
  [27, 208], [35, 230],
  [-192.5, 15], [-192.5, 47],
  [0, 196.8], [-150, 196.8], [150, 196.8]
];

const SIGN_H = ['余晖旅店', 'HOTEL', '24H', '夜航书店', 'NOODLES', 'CAFÉ', 'OPEN', '拉面', '花房', '唱片行', 'MERIDIAN', 'AFTERGLOW', 'CINEMA', '画廊', '便利店', '制衣', '茶', '酒吧', 'KARAOKE', 'PIER 7'];
const SIGN_V = ['余晖', '夜航', '旅店', '书店', '花房', '酒', '茶', '钟楼'];
const SIGN_TINTS = [
  [1.0, .62, .34], [0.46, .86, 1.0], [1.0, .44, .72], [0.74, .58, 1.0],
  [0.52, 0.98, .78], [1.0, .84, .5], [.95, .95, 1.0], [1.0, .5, .38]
];
const DISTRICT_PALETTES = {
  old:    ['#8f5f4c', '#a0725b', '#6d5b55', '#7c6a58', '#94684f', '#695355'],
  park:   ['#6b7a62'],
  art:    ['#7a6f68', '#8a5a52', '#5c6f73', '#9a8b78', '#6f5d79'],
  core:   ['#31445d', '#263a4e', '#3d4f63', '#2c3548', '#4a413d', '#344e57'],
  market: ['#8d6b45', '#7f5a48', '#927951', '#6f5a4b', '#8e5841'],
  harbor: ['#4e5f68', '#5d564f', '#46565c', '#65534a', '#5b6260']
};

const QUALITY_PROFILES = {
  low:  { name: 'low',  label: '流畅', dpr: 1.1,  scale: 0.9,  lights: 8,  msaa: 0, bloom: 1, motes: 110, rain: 140 },
  mid:  { name: 'mid',  label: '均衡', dpr: 1.15, scale: 1.0,  lights: 14, msaa: 2, bloom: 2, motes: 200, rain: 260 },
  high: { name: 'high', label: '高清', dpr: 1.6,  scale: 1.0,  lights: 20, msaa: 4, bloom: 2, motes: 300, rain: 420 }
};
const DEFAULT_SETTINGS = { quality: 'auto', sens: 1.0, invertY: false, volume: 70, fov: 68, speedMult: 1.0 };

const SAVE_KEY = 'afterglow-save-v3';
const LEGACY_SAVE_KEYS = ['afterglow-save-v2', 'afterglow-save-v1'];
const SETTINGS_KEY = 'afterglow-settings-v1';
const SPAWN = { x: 36, z: -22, yaw: Math.PI / 2, pitch: 0.2 };

/* ---- NTE × GTA 3.2 Esper Squad, Tri-Esper Reactions, Tycoon, Vehicles & World Boss ---- */
const SQUAD_DEFS = [
  {
    id: 'zero', key: '1', cn: '零', en: 'ZERO', title: '拾光猎人', elem: '光·共鸣', elemKey: 'light',
    color: [1.0, 0.70, 0.34], hex: '#ffb469', portrait: 'assets/hero_zero.jpg',
    atkRange: 22, atkDmg: 36, skillCd: 5.2, skillName: '回声脉冲', ultName: '子午天光',
    weaponCn: '时溯左轮 · 拾光者',
    desc: '手持时溯赛博左轮，远程声波共鸣精准点射，异能技释放大范围时滞光波并显影全城异象。'
  },
  {
    id: 'rin', key: '2', cn: '凛', en: 'RIN', title: '绯刃行者', elem: '咒·等离子', elemKey: 'plasma',
    color: [1.0, 0.38, 0.78], hex: '#ff66c4', portrait: 'assets/hero_rin.jpg',
    atkRange: 10.5, atkDmg: 52, skillCd: 4.4, skillName: '瞬影绯斩', ultName: '夜幕裂空',
    weaponCn: '绯刃太刀 · 断夜',
    desc: '挥舞高周波等离子太刀高速连斩与振刀弹反，异能技瞬间突进穿刺并附加绯咒印记。'
  },
  {
    id: 'che', key: '3', cn: '澈', en: 'CHE', title: '潮汐观测', elem: '凝·气态', elemKey: 'cryo',
    color: [0.38, 0.92, 1.0], hex: '#68ecff', portrait: 'assets/hero_che.jpg',
    atkRange: 18.5, atkDmg: 40, skillCd: 5.8, skillName: '重力潮汐', ultName: '绝对静滞',
    weaponCn: '潮汐星仪枪 · 沧渊',
    desc: '操控双联浮游棱镜与星仪长枪，异能技聚拢异象群并施加凝态冻结减速。'
  }
];

const REACTION_MATRIX = {
  'light+plasma': { id: 'fission', cn: '超载裂变', en: 'OVERDRIVE FISSION', mult: 1.85, color: [1.0, 0.55, 0.85], hex: '#ff8cd9' },
  'light+cryo':   { id: 'prism',   cn: '棱镜折射', en: 'PRISM SHATTER',     mult: 1.70, color: [0.55, 0.95, 1.0], hex: '#8cf2ff' },
  'plasma+cryo':  { id: 'vortex',  cn: '熵灭坍缩', en: 'ENTROPY VORTEX',    mult: 1.75, color: [0.78, 0.42, 1.0], hex: '#c76bff' }
};
function getEsperReaction(elemA, elemB) {
  if (!elemA || !elemB || elemA === elemB) return null;
  return REACTION_MATRIX[elemA + '+' + elemB] || REACTION_MATRIX[elemB + '+' + elemA] || null;
}

const ARC_DISCS = [
  { id: 'chronos',   cn: '弧盘·拾光指针', price: 0,    bonus: '异能充能效率 +28%，回声与天台秘匣探测范围扩大', stat: { er: 1.28 } },
  { id: 'crimson',   cn: '弧盘·绯夜超载', price: 650,  bonus: '攻击与三元反应爆发伤害 +35%，击败异象回复生命', stat: { dmg: 1.35, leech: 12 } },
  { id: 'overdrive', cn: '弧盘·街头涡轮', price: 800,  bonus: '座驾氮气恢复 +45%，飞跃特技与漂移收益 +30%',   stat: { nos: 1.45, money: 1.30 } },
  { id: 'phantom',   cn: '弧盘·零界折跃', price: 1100, bonus: '闪避冲刺冷却 -35%，弹反与极限闪避子弹时间延长', stat: { dash: 0.65, slow: 1.40 } },
  { id: 'gravity',   cn: '弧盘·磁靴重步', price: 950,  bonus: '重力飞檐攀跑速度 +30%，异能折跃钩锁冷却 -30%', stat: { wallSpd: 1.30, grappleCd: 0.70, plunge: 1.35 } },
  { id: 'tycoon',    cn: '弧盘·子午金钥', price: 1350, bonus: '全城都市产业分红 +40%，委托赏金与赛事奖金 +25%', stat: { bizIncome: 1.40, money: 1.25 } }
];

const BUSINESS_DEFS = [
  { id: 'cafe_biz',   cn: '余晖堂黑胶咖啡', desc: '旧城与CBD交界的复古黑胶情报馆，全天候稳定客流与异象悬赏抽成。', baseCost: 500,  baseIncome: 65,  maxLv: 5, pos: [-48.0, -7.2] },
  { id: 'garage_biz', cn: '新越改装工坊',   desc: '专精霓虹宽体套件与超跑氮气调校，口碑越高分红越丰厚。',         baseCost: 850,  baseIncome: 115, maxLv: 5, pos: [50.5, -22.5] },
  { id: 'club_biz',   cn: '港湾霓虹竞速会', desc: '子午湾地下街头赛事与超跑观景沙龙，夜间豪客与车手云集。',         baseCost: 1300, baseIncome: 185, maxLv: 5, pos: [31.0, 186.0] },
  { id: 'tram_biz',   cn: '子午空轨特快',   desc: '参股环城高架空轨观光专线与全息车厢广告，稳健的城市现金牛。',     baseCost: 1850, baseIncome: 270, maxLv: 5, pos: [-186.0, 31.0] }
];

const PROPERTIES = {
  penthouse: {
    id: 'penthouse',
    cn: '子午湾顶层豪宅 & 私人超跑展厅',
    en: 'MERIDIAN PENTHOUSE SHOWROOM',
    price: 2400,
    pos: [-12, 189],
    desc: '直面子午港湾摩天轮的悬浮玻璃超跑展厅，可将你购置的 4 台定制涂装座驾陈列于旋转灯光展台之上。'
  }
};

const VEHICLE_DEFS = {
  sedan:   { id: 'sedan',   cn: '都市巡航 S4',     en: 'MERIDIAN S4',       price: 0,    maxSpd: 27, revSpd: 9,  accel: 18, brake: 27, steer: 2.30, grip: 7.6, driftGrip: 2.2,  mass: 1.00, halfW: 0.96, halfL: 2.25, glow: [0.0, 0.0, 0.0],    wheelTrack: 0.88, wheelZf: -1.36, wheelZr: 1.32, wheelR: 0.36, twoWheel: false },
  taxi:    { id: 'taxi',    cn: '子午的士 CAB',    en: 'NEO-TOKYO CAB',     price: 450,  maxSpd: 29, revSpd: 9,  accel: 20, brake: 28, steer: 2.42, grip: 7.9, driftGrip: 2.3,  mass: 1.02, halfW: 0.96, halfL: 2.25, glow: [1.0, 0.72, 0.20],  wheelTrack: 0.88, wheelZf: -1.36, wheelZr: 1.32, wheelR: 0.36, twoWheel: false },
  moto:    { id: 'moto',    cn: '疾风重机 RZ-9',   en: 'GALE RZ-9',         price: 900,  maxSpd: 36, revSpd: 8,  accel: 28, brake: 33, steer: 3.15, grip: 9.3, driftGrip: 2.7,  mass: 0.60, halfW: 0.55, halfL: 1.45, glow: [0.35, 0.90, 1.00], wheelTrack: 0.00, wheelZf: -0.92, wheelZr: 0.88, wheelR: 0.34, twoWheel: true  },
  offroad: { id: 'offroad', cn: '泰坦 4x4 战术车', en: 'TERRAX TITAN 4X4',  price: 1250, maxSpd: 33, revSpd: 10, accel: 23, brake: 31, steer: 2.52, grip: 9.1, driftGrip: 2.6,  mass: 1.55, halfW: 1.12, halfL: 2.45, glow: [1.0, 0.62, 0.24],  wheelTrack: 1.02, wheelZf: -1.46, wheelZr: 1.42, wheelR: 0.48, twoWheel: false },
  sport:   { id: 'sport',   cn: '新越 ST-79 宽体', en: 'NOVUS ST-79 JDM',   price: 1600, maxSpd: 40, revSpd: 11, accel: 27, brake: 35, steer: 2.78, grip: 8.5, driftGrip: 1.85, mass: 1.06, halfW: 1.02, halfL: 2.32, glow: [0.28, 0.92, 1.00], wheelTrack: 0.95, wheelZf: -1.40, wheelZr: 1.34, wheelR: 0.37, twoWheel: false },
  super:   { id: 'super',   cn: '子午幻影 V12',    en: 'REGALIA V12',       price: 3200, maxSpd: 47, revSpd: 12, accel: 34, brake: 39, steer: 2.88, grip: 9.8, driftGrip: 2.00, mass: 1.16, halfW: 1.06, halfL: 2.38, glow: [1.0, 0.34, 0.76],  wheelTrack: 0.99, wheelZf: -1.44, wheelZr: 1.38, wheelR: 0.38, twoWheel: false },
  police:  { id: 'police',  cn: '治安局拦截者',    en: 'METRO INTERCEPTOR', price: 9999, maxSpd: 38, revSpd: 11, accel: 27, brake: 35, steer: 2.68, grip: 8.8, driftGrip: 2.15, mass: 1.28, halfW: 0.98, halfL: 2.30, glow: [0.25, 0.55, 1.00], wheelTrack: 0.90, wheelZf: -1.38, wheelZr: 1.34, wheelR: 0.37, twoWheel: false }
};

const HELI_DEF = {
  id: 'heli', cn: '子午猎鹰直升机', en: 'MERIDIAN FALCON',
  maxSpd: 44, turboSpd: 56, accel: 22, climbSpd: 16, descendSpd: 14, yawRate: 1.85
};

const NPC_ARCHETYPES = [
  {
    role: '夜归白领',
    lines: [
      '中环写字楼刚下班，听说今晚子午塔顶的停机坪还有猎鹰直升机在待命。',
      '刚才差点错过环城空轨，还好街角咖啡店还亮着暖灯。',
      '最近异象波动频繁，治安局的巡逻车比平时多了一倍。',
      '中央公园那边的观光热气球晚上开放登乘了，真想去吹吹高空夜风。'
    ],
    heroLines: {
      zero: '你是古董店的零吧？刚才那一阵金色共鸣波把整条街的路灯都点亮了！',
      rin:  '哇，绯刃行者！你刚刚贴着玻璃幕墙跑上去的身影太帅了！',
      che:  '澈小姐？听说你能测出异象裂隙的潮汐频率，今天港湾还安全吗？'
    }
  },
  {
    role: '街头滑手',
    lines: [
      '兄弟，看到港湾木栈道和公园湖畔那 8 座霓虹跳台没？冲上去简直像飞起来！',
      '新越车行的阿哲刚调出一套超猛的氮气套件，听声浪就知道不是凡品。',
      '刚才有人用异能钩锁直接甩上摩天楼顶，我也想买双重力磁靴啊！',
      '子午湾的地下霓虹竞速赛今晚开跑，听说冠军奖金能直接买半套展厅。'
    ],
    heroLines: {
      zero: '零哥！能不能借我看看你那把时溯左轮？造型也太赛博了！',
      rin:  '凛姐！教教我怎么在空中折跃落斩吧，街舞圈都快把你奉为偶像了！',
      che:  '澈的浮游星仪太酷了，晚上当街拍补光灯一定炸街！'
    }
  },
  {
    role: '古董店熟客',
    lines: [
      '余晖堂的司夜店长又收了一批旧时代黑胶，据说里面藏着异环的秘密。',
      '老城区的钟楼每到 19:48 就会泛起微弱的余晖残影，真让人着迷。',
      '听说有眼光的人都在投资子午城的商铺，每过一会儿就有稳定分红入账。',
      '要是你在摩天楼顶发现发光的秘匣，千万别客气，那都是异能协会遗落的补给。'
    ],
    heroLines: {
      zero: '零，司夜店长刚才还在念叨你，说有几件高额异象委托等你去接。',
      rin:  '凛小姐的绯刃在夜色里格外醒目，旧城区的暴走贩卖机见了你都得绕道。',
      che:  '澈，你带来的潮汐读数准极了，余晖堂的留声机终于不再走调了。'
    }
  },
  {
    role: '艺文画师',
    lines: [
      '暮色里的琥珀余晖配上赛博青霓虹，子午城每一帧都像高饱和动画电影。',
      '艺文街区的涂鸦墙后面听说藏着一座飞车滑板坡，晚上经常有超跑飞跃。',
      '如果能坐上热气球升到 80 米高空速写整个港湾摩天轮，那幅画肯定能卖爆！',
      '刚才天空泛起紫红光晕，是不是又有异象领域在城市角落展开了？'
    ],
    heroLines: {
      zero: '零先生的暖金光效跟余晖绝配，介意我为你画一张街头速写吗？',
      rin:  '凛的绯色斩击残影简直是流动的霓虹笔触，太有张力了！',
      che:  '澈身边的青蓝棱镜光折射在湿漉漉的路面上，美得像梦境一样。'
    }
  },
  {
    role: '港湾游客',
    lines: [
      '子午湾的摩天轮居然可以亲自坐进观景轿厢！海风吹过来太舒服了。',
      '海滨栈道旁停着观光热气球，听说按 E 就能登篮点火升空看全城夜景！',
      '那边悬浮在海边的玻璃建筑就是顶层豪宅超跑展厅吗？真豪华啊……',
      '我们是专门为了看环城空轨和霓虹夜景飞来子午城的，完全不虚此行！'
    ],
    heroLines: {
      zero: '请问您就是传说中的拾光猎人吗？合个影吧，回去能炫耀一整年！',
      rin:  '天哪，是异能小队的凛！子午城有你们巡逻，游客心里踏实多了。',
      che:  '澈小姐！港湾的夜景灯光在您的星仪映照下简直像星海一样！'
    }
  },
  {
    role: '夜市食客',
    lines: [
      '东街夜市的豚骨拉面和章鱼烧香气飘三条街，逛累了记得来一碗。',
      '刚才有台超跑漂移过弯，尾气把灯笼都吹晃了，不过车技是真的稳！',
      '听说最近只要不伤害市民、不乱拆大楼，治安局都不会随便找麻烦。',
      '吃饱了去公园坐趟热气球消消食，子午城的夜生活真是越来越丰富了！'
    ],
    heroLines: {
      zero: '零！老板刚出锅的秘制烤串留了两份，收容完异象记得过来尝尝！',
      rin:  '凛小姐平时也逛夜市吗？前面那家甜品摊的限定芭菲超火的！',
      che:  '澈小姐来杯冰镇汽水吗？跟你的凝态异能一样清爽解暑！'
    }
  }
];

const NPC_RAIN_LINES = [
  '下雨了，柏油路面映出的霓虹倒影更好看了，就是鞋子有点湿。',
  '子午城的夜雨总来得这么突然，还好街边商铺的雨棚够宽敞。',
  '雨夜里开车记得收点油门，路面打滑漂移角度会变大哦！',
  '真希望这场雨赶紧停，我还想去港湾坐热气球看摩天轮呢。'
];

const NPC_WANTED_LINES = [
  '警笛声越来越近了……你是不是惹上治安局了？快离我远点！',
  '天啊，全城通缉犯就在面前！别牵连无辜市民啊！',
  '治安局的拦截车队正在封锁街区，我得赶紧找地方躲起来！',
  '连武装直升机的探照灯都打过来了，快撤吧！'
];

const NPC_DODGE_LINES = [
  '哇啊！好险！',
  '别乱挥武器啊！',
  '喂！差点砸到我！',
  '小心点！这可不是演习！',
  '闪开了！吓死我了！'
];

const NPC_FEAR_LINES = [
  '别打我！我只是路过的！',
  '救命！治安局！！',
  '太可怕了！快跑啊！',
  '这里有异能失控！大家快散开！',
  '别过来！放过我吧！'
];

const NPC_CARJACK_LINES = [
  '喂！借车好歹说一声啊！',
  '我的车！！你这人怎么直接开走了！',
  '哎哎哎！记得别刮花我的漆面啊！',
  '喂！这车贷款还没还完呢！！'
];

const CRIME_CONFIG = {
  npcHitStars: 1,
  buildingWarnAt: 35,
  buildingStarStep: 80,
  buildingDecay: 3.5
};

const POLICE_OFFICER_CFG = {
  hp: 90, eliteHp: 115, warnDurLow: 2.5, warnDurHigh: 1.4,
  rangedDmg: 9, eliteRangedDmg: 10, batonDmg: 11,
  fireCd: 1.45, batonCd: 1.35, boltSpeed: 20.5,
  chopperMinStars: 2, chopperShootStars: 4, chopperBoltDmg: 9
};

const PRISON_CFG = {
  cx: -152.0, cz: 231.0, halfW: 16.0, halfD: 17.0,
  cellSpawn: [-152.0, 0.16, 241.5],
  gatePos: [-152.0, 215.2],
  bridgeX0: -155.6, bridgeX1: -148.4, bridgeZ0: 199.5, bridgeZ1: 215.5,
  islandX0: -168.5, islandX1: -133.5, islandZ0: 214.2, islandZ1: 248.5,
  transformerPos: [-141.5, 218.5], transformerHp: 120,
  escapeRadius: 52.0, releasePos: [-152.0, 193.0],
  stations: [
    { id: 0, x: -161.0, z: 232.0, cn: '检修市政异能电芯' },
    { id: 1, x: -152.0, z: 228.0, cn: '锻压回收装甲钢板' },
    { id: 2, x: -143.0, z: 232.0, cn: '校准港湾航道信标' }
  ]
};

const POLICE_WARN_LINES = [
  '治安局警告！立刻放下武器束手就擒！',
  '前方嫌犯停止抵抗！主动投案可从轻发落！',
  '你已被子午治安局包围，立即举起双手！',
  '最后通牒！再不配合我们将采取强制压制！'
];

const POLICE_ATK_LINES = [
  '嫌犯拒捕！授权使用非致命脉冲压制！',
  '目标具有高度危险性，自由开火！',
  '压制火力展开，别让他跑出封锁圈！',
  '电击警棍准备，近距离制服嫌犯！'
];

const WARDEN_CALM_LINES = [
  '按规定去发光工位完成劳改，满额就能清星出狱。',
  '老实改造别惹事，海岛拘留所的激光门可不是摆设。',
  '东北角高压配电箱严禁靠近，违者按越狱论处。',
  '早点干完市政检修，领了补贴回市区好好做人。'
];

const WARDEN_ALARM_LINES = [
  '警报！囚犯正在越狱！全岛进入一级封锁！',
  '有人破坏拘留所设施！立刻拦截，不准让他过桥！',
  '通知港湾空勤组！逃犯企图突破海岛防线！',
  '站住！越狱罪加一等，立即武力制服！'
];

const PAINT_PRESETS = [
  { cn: '珍珠极白', c: [0.95, 0.96, 0.98], hex: '#f2f5fa' },
  { cn: '余晖琥珀', c: [0.98, 0.56, 0.22], hex: '#fa8f38' },
  { cn: '绯夜霓粉', c: [0.94, 0.26, 0.58], hex: '#f04294' },
  { cn: '电光冰青', c: [0.22, 0.80, 0.96], hex: '#38ccf5' },
  { cn: '深宵曜黑', c: [0.10, 0.12, 0.17], hex: '#1a1f2b' },
  { cn: '赤红烈焰', c: [0.86, 0.15, 0.16], hex: '#db2629' },
  { cn: '薄荷青翠', c: [0.24, 0.84, 0.58], hex: '#3dd694' },
  { cn: '星云幻紫', c: [0.54, 0.36, 0.94], hex: '#8a5cf0' }
];

const SHOPS = [
  { id: 'cafe',      cn: '余晖堂 · 古董黑胶馆', en: 'EBON AFTERGLOW CAFE',      pos: [-48.0, -7.2],  district: 'core',   color: [1.0, 0.72, 0.38],  npc: '司夜',     role: '店长 · 异象与产业委托' },
  { id: 'garage',    cn: '新越车行 · 改装工坊', en: 'XINYUE AUTO & TUNING',     pos: [50.5, -22.5],  district: 'core',   color: [0.35, 0.90, 1.0],  npc: '阿哲',     role: '首席技师 · 性能改装' },
  { id: 'race',      cn: '港湾霓虹街头赛',      en: 'HARBOUR NEON GP',          pos: [31.0, 186.0],  district: 'harbor', color: [1.0, 0.42, 0.76],  npc: '疾影',     role: '地下车手 · 4车竞速赛' },
  { id: 'penthouse', cn: '子午湾豪宅 · 超跑展厅', en: 'MERIDIAN PENTHOUSE',      pos: [-12.0, 189.0], district: 'harbor', color: [0.98, 0.82, 0.44], npc: '零号管家', role: '私人展厅 · 资产管理' }
];

// 8 curated off-road urban stunt jump ramps completely clear of active ROADS traffic lanes (forward ascent: fx = -sin(yaw), fz = -cos(yaw))
const STUNT_RAMPS = [
  { id: 'ramp_harbor_e', cn: '港湾东滨木栈飞跃台', x:  78.0,  z:  198.0, yaw: -Math.PI / 2, w: 5.2, len: 11.2, h: 3.0 },
  { id: 'ramp_harbor_w', cn: '港湾西岸观海起飞台', x: -68.0,  z:  198.0, yaw:  Math.PI / 2, w: 5.2, len: 11.2, h: 3.0 },
  { id: 'ramp_garage',   cn: '新越车行试车起飞道', x:  44.0,  z:  -31.0, yaw:  Math.PI / 2, w: 5.0, len: 11.0, h: 2.9 },
  { id: 'ramp_plaza',    cn: '子午广场雕塑景观坡', x:  18.0,  z:  -31.0, yaw:  0,           w: 5.0, len: 11.0, h: 2.9 },
  { id: 'ramp_park',     cn: '中央公园湖畔飞跃坡', x: -24.0,  z: -154.0, yaw: -Math.PI / 2, w: 5.2, len: 11.2, h: 3.0 },
  { id: 'ramp_wharf',    cn: '旧码头集装箱装卸坡', x: -93.0,  z:  168.5, yaw: -Math.PI / 2, w: 5.0, len: 10.8, h: 2.9 },
  { id: 'ramp_mural',    cn: '艺文涂鸦街角滑板坡', x: 144.0,  z:  -93.0, yaw:  0,           w: 4.8, len: 10.6, h: 2.8 },
  { id: 'ramp_arcade',   cn: '市场拱廊外广场飞坡', x:  93.0,  z:   46.5, yaw: -Math.PI / 2, w: 5.0, len: 10.8, h: 2.9 }
];

const ANOMALY_ZONES = [
  { id: 'anom_old',    cn: '异象·暴走贩卖机', district: 'old',    pos: [-124, -124], reward: 480, guards: 2, level: 1, archetypes: ['mimic', 'stalker'],            color: [1.0, 0.58, 0.28] },
  { id: 'anom_park',   cn: '异象·雾林裂隙犬', district: 'park',   pos: [0, -124],    reward: 540, guards: 3, level: 1, archetypes: ['stalker', 'archon'],           color: [0.42, 0.96, 0.76] },
  { id: 'anom_art',    cn: '异象·失控画廊',   district: 'art',    pos: [124, -62],   reward: 650, guards: 3, level: 2, archetypes: ['mimic', 'archon'],             color: [1.0, 0.36, 0.76] },
  { id: 'anom_market', cn: '异象·霓虹残响',   district: 'market', pos: [124, 62],    reward: 740, guards: 3, level: 2, archetypes: ['mimic', 'stalker', 'archon'],  color: [0.76, 0.46, 1.0] },
  { id: 'anom_west',   cn: '异象·末班幽灵轨', district: 'market', pos: [-124, 62],   reward: 820, guards: 4, level: 3, archetypes: ['stalker', 'archon', 'mimic'],  color: [0.38, 0.86, 1.0] },
  { id: 'anom_harbor', cn: '异象·深港漩涡',   district: 'harbor', pos: [-62, 186],   reward: 980, guards: 4, level: 3, archetypes: ['archon', 'stalker', 'mimic'],  color: [1.0, 0.30, 0.45] }
];

const BOSS_ARENA = {
  id: 'boss_eclipse',
  cn: '永夜钟楼巨像 · 异象领主',
  en: 'ECLIPSE COLOSSUS',
  district: 'harbor',
  pos: [31, 206],
  reward: 2800,
  color: [1.0, 0.26, 0.52]
};

const RACE_CHECKPOINTS = [
  [0, 186], [-62, 186], [-124, 186], [-124, 62], [-62, 62],
  [0, 62], [62, 62], [124, 62], [124, 186], [31, 186]
];

const WEATHER_PRESETS = {
  afterglow: {
    id: 'afterglow', cn: '桃橙余晖', clock: '19:48', rain: 0.0, wet: 0.0, domain: 0.0,
    sunCol: [1.52, 0.74, 0.36], skyAmb: [0.30, 0.36, 0.60], gndAmb: [0.22, 0.15, 0.24],
    fogColor: [0.19, 0.15, 0.31], fogSun: [1.08, 0.53, 0.31], fogDensity: 0.0030,
    skyZen: [0.014, 0.022, 0.082], skyHigh: [0.065, 0.058, 0.215], skyMid: [0.29, 0.145, 0.37],
    skyHorSun: [1.32, 0.56, 0.27], skyHorAway: [0.27, 0.19, 0.43]
  },
  rain: {
    id: 'rain', cn: '霓虹微雨', clock: '20:36', rain: 1.0, wet: 0.42, domain: 0.0,
    sunCol: [0.72, 0.46, 0.58], skyAmb: [0.24, 0.34, 0.62], gndAmb: [0.16, 0.16, 0.28],
    fogColor: [0.11, 0.14, 0.27], fogSun: [0.56, 0.34, 0.52], fogDensity: 0.0038,
    skyZen: [0.009, 0.016, 0.055], skyHigh: [0.036, 0.048, 0.155], skyMid: [0.14, 0.12, 0.28],
    skyHorSun: [0.68, 0.36, 0.46], skyHorAway: [0.16, 0.17, 0.34]
  },
  abyss: {
    id: 'abyss', cn: '异象深宵', clock: '22:15', rain: 0.22, wet: 0.22, domain: 0.0,
    sunCol: [0.52, 0.32, 0.68], skyAmb: [0.20, 0.24, 0.52], gndAmb: [0.15, 0.11, 0.25],
    fogColor: [0.09, 0.07, 0.20], fogSun: [0.54, 0.24, 0.58], fogDensity: 0.0033,
    skyZen: [0.006, 0.008, 0.038], skyHigh: [0.028, 0.022, 0.120], skyMid: [0.16, 0.08, 0.28],
    skyHorSun: [0.64, 0.26, 0.54], skyHorAway: [0.14, 0.10, 0.28]
  },
  domain: {
    id: 'domain', cn: '绯蚀异象领域', clock: '00:00', rain: 0.32, wet: 0.52, domain: 1.0,
    sunCol: [1.36, 0.26, 0.60], skyAmb: [0.34, 0.16, 0.48], gndAmb: [0.22, 0.08, 0.24],
    fogColor: [0.15, 0.05, 0.22], fogSun: [1.14, 0.24, 0.54], fogDensity: 0.0041,
    skyZen: [0.022, 0.004, 0.048], skyHigh: [0.105, 0.018, 0.165], skyMid: [0.42, 0.06, 0.28],
    skyHorSun: [1.44, 0.22, 0.48], skyHorAway: [0.30, 0.08, 0.38]
  }
};

/* ==========================================================================
   3. WEBGL2 ENGINE — shaders, programs, targets, post-processing
   ========================================================================== */
const MAXL = 24;
const canvas = $('view');
let gl = null;
const P = {};
const TARGETS = {};
let samples = 0;
let hdrEnabled = false;
let glDebugInfo = '';

const ENV = {
  sunDir: (() => { const v = [-0.72, 0.088, -0.35]; const l = Math.hypot(...v); return v.map(a => a / l); })(),
  sunCol: [1.52, 0.74, 0.36],
  skyAmb: [0.30, 0.36, 0.60],
  gndAmb: [0.22, 0.15, 0.24],
  fogColor: [0.19, 0.15, 0.31],
  fogSun: [1.08, 0.53, 0.31],
  fogDensity: 0.0030,
  skyZen: [0.014, 0.022, 0.082],
  skyHigh: [0.065, 0.058, 0.215],
  skyMid: [0.29, 0.145, 0.37],
  skyHorSun: [1.32, 0.56, 0.27],
  skyHorAway: [0.27, 0.19, 0.43],
  skyHaze: [0.15, 0.115, 0.24],
  bloomThreshold: 0.90,
  bloomStrength: 0.68
};

const GLSL_NOISE = `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return s;
}
float hexDist(vec2 p){
  p = abs(p);
  return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
}
float hexGridEdge(vec2 uv){
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(uv, r) - h;
  vec2 b = mod(uv - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  return hexDist(gv);
}
`;

const GLSL_LIGHTS = `
const int MAXL = 24;
uniform vec3 uCam; uniform float uTime;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSkyAmb; uniform vec3 uGndAmb;
uniform vec3 uFogColor; uniform vec3 uFogSun; uniform float uFogDensity;
uniform int uLightCount; uniform vec3 uLightPos[MAXL]; uniform vec3 uLightCol[MAXL]; uniform float uLightRange[MAXL];

vec3 evalSkyRefl(vec3 d){
  vec3 dir = normalize(d + vec3(0.0, 1e-5, 0.0));
  float y = max(dir.y, -0.05);
  vec3 sunAz = normalize(vec3(uSunDir.x, 0.0001, uSunDir.z));
  vec3 dirAz = normalize(vec3(dir.x, 0.0001, dir.z));
  float az = pow(max(dot(dirAz, sunAz), 1e-4), 2.6);
  vec3 hor = mix(vec3(0.28, 0.20, 0.44), vec3(1.26, 0.56, 0.28), az);
  vec3 mid = vec3(0.26, 0.14, 0.36);
  vec3 zen = vec3(0.025, 0.036, 0.12);
  vec3 c = mix(hor, mid, smoothstep(-0.02, 0.20, y));
  c = mix(c, zen, smoothstep(0.16, 0.65, y));
  float sd = max(dot(dir, uSunDir), 1e-4);
  c += vec3(1.25, 0.62, 0.30) * pow(sd, 10.0) * 0.42;
  return c;
}

float heightSunMask(vec3 P){
  float elev = smoothstep(2.0, 38.0, P.y);
  return mix(0.42, 1.0, elev);
}

vec3 applyFog(vec3 col, vec3 P){
  vec3 diff = P - uCam;
  float d = length(diff);
  vec3 vd = diff / max(d, 0.0001);
  float fDist = 1.0 - exp(-pow(max(d * uFogDensity, 1e-5), 1.46));
  // low-altitude twilight mist hugging streets and harbour while towers stay crisp
  float hAvg = max(0.5 * (P.y + uCam.y), 0.0);
  float lowMist = exp(-hAvg * 0.044) * (1.0 - exp(-d * 0.0044)) * 0.46;
  float f = clamp(fDist + lowMist * (1.0 - fDist), 0.0, 0.96);
  float sunDot = max(dot(vd, uSunDir), 1e-4);
  float mieWide = pow(sunDot, 2.4) * 0.68;
  float mieCore = pow(sunDot, 10.0) * 0.42;
  vec3 baseFog = mix(uFogColor * vec3(1.12, 0.96, 1.04), uFogColor * vec3(0.76, 0.80, 1.15), smoothstep(0.0, 80.0, P.y));
  vec3 fc = mix(baseFog, uFogSun, clamp(mieWide, 0.0, 1.0)) + vec3(1.15, 0.62, 0.34) * mieCore;
  return mix(col, fc, f);
}
`;

/* ---- ground (wet asphalt + planar reflection + NTE Anomaly Domain reality-distortion hex pulse grid) ---- */
const GROUND_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uVP;
out vec3 vWorld;
void main(){ vWorld = aPos; gl_Position = uVP * vec4(aPos, 1.0); }
`;
const GROUND_FS = `#version 300 es
precision highp float;
in vec3 vWorld;
out vec4 fragColor;
${GLSL_NOISE}
${GLSL_LIGHTS}
uniform int uBlockType[36];
uniform sampler2D uRefl;
uniform mat4 uReflVP;
uniform float uReflOn;
uniform float uReflLod;
uniform float uWetBoost;
uniform float uRainAmt;
uniform float uDomainAmt;
uniform vec2 uDomainCenter;

void main(){
  vec2 p = vWorld.xz;
  float x = p.x, z = p.y;
  float rx = floor(x / 62.0 + 0.5) * 62.0;
  float rz = floor(z / 62.0 + 0.5) * 62.0;
  float dx = abs(x - rx), dz = abs(z - rz);
  bool roadNS = dx < 5.0 && z >= -191.0 && z <= 191.0 && abs(x) <= 191.0;
  bool roadEW = dz < 5.0 && x >= -191.0 && x <= 191.0 && z >= -191.0 && z <= 191.0;
  bool isRoad = roadNS || roadEW;
  bool sidewalk = !isRoad && (dx < 8.0 || dz < 8.0) && z <= 194.5;
  bool promenade = z > 194.5;
  int bc = clamp(int(floor((x + 186.0) / 62.0)), 0, 5);
  int br = clamp(int(floor((z + 186.0) / 62.0)), 0, 5);
  int typ = uBlockType[br * 6 + bc];

  float n = fbm(p * 0.52 + 3.1);
  float grain = vnoise(p * 4.8) * 0.55 + vnoise(p * 13.5) * 0.45;
  float fineAgg = vnoise(p * 26.0 + 4.7);
  vec3 albedo;
  float gloss = 0.22;
  float rough = 0.65;
  float puddle = 0.0;
  float soak = 0.0;
  vec2 nPerturb = vec2(0.0);
  bool road = isRoad;

  if (promenade) {
    if (z > 200.45) {
      float blockId = floor(p.x * 0.34);
      float bVar = hash21(vec2(blockId, 9.1)) * 0.08 - 0.04;
      float seam = smoothstep(0.46, 0.50, abs(fract(p.x * 0.34) - 0.5));
      float innerLip = smoothstep(200.45, 200.62, z) * (1.0 - smoothstep(200.62, 200.74, z));
      albedo = (vec3(0.30, 0.29, 0.31) + bVar) * (0.86 + 0.22 * grain) * (1.0 - 0.26 * seam);
      albedo *= 1.0 - 0.18 * innerLip;
      puddle = smoothstep(0.66, 0.82, fbm(p * 0.32 + 2.1)) * 0.45;
      soak = smoothstep(0.55, 0.72, fbm(p * 0.32 + 2.1)) * 0.55;
      gloss = mix(0.28, 0.74, puddle); rough = mix(0.54, 0.16, puddle);
      nPerturb = vec2((grain - 0.5) * 0.10, -innerLip * 0.25);
    } else {
      float py = p.y * 1.42;
      float plankId = floor(py);
      float stagger = fract(plankId * 0.371) * 5.0;
      float px = p.x * 0.18 + stagger;
      float segId = floor(px);
      float plankVar = hash21(vec2(plankId, segId));
      float woodFiber = fbm(vec2(p.x * 0.48 + plankVar * 11.0, p.y * 14.5 + plankVar * 5.0));
      vec3 oakDark = vec3(0.16, 0.115, 0.088), oakWarm = vec3(0.29, 0.215, 0.16);
      albedo = mix(oakDark, oakWarm, 0.55 * woodFiber + 0.45 * plankVar);
      float fy = fract(py) - 0.5, fx = fract(px) - 0.5;
      float plankSeam = smoothstep(0.435, 0.495, abs(fy));
      float buttSeam = smoothstep(0.475, 0.50, abs(fx));
      float nearEnd = smoothstep(0.42, 0.46, abs(fx)) * (1.0 - buttSeam);
      float nail = nearEnd * smoothstep(0.12, 0.05, abs(abs(fy) - 0.24));
      albedo *= 1.0 - 0.52 * max(plankSeam, buttSeam * 0.85);
      albedo *= 1.0 - 0.35 * nail;
      float mistN = fbm(p * 0.24 + vec2(4.2, 1.7));
      puddle = smoothstep(0.60, 0.78, mistN) * 0.52;
      soak = smoothstep(0.46, 0.65, mistN) * 0.65;
      albedo *= mix(1.0, 0.68, soak * 0.55);
      gloss = mix(0.32, 0.82, max(puddle, soak * 0.5));
      rough = mix(0.48, 0.14, puddle);
      float grooveSlope = sign(fy) * smoothstep(0.36, 0.48, abs(fy)) * 0.34;
      nPerturb = vec2((woodFiber - 0.5) * 0.11, grooveSlope + (woodFiber - 0.5) * 0.15) * (1.0 - 0.65 * puddle);
    }
  } else if (road) {
    float asphalt = 0.74 + 0.24 * n + 0.16 * (grain - 0.5) + 0.10 * (fineAgg - 0.5);
    albedo = vec3(0.072, 0.078, 0.102) * asphalt;
    albedo += vec3(0.032, 0.030, 0.028) * smoothstep(0.68, 0.86, fineAgg);
    float crackN = abs(fbm(p * 0.38 + vec2(1.7, 5.2)) - 0.5);
    float tarCrack = smoothstep(0.018, 0.005, crackN) * smoothstep(0.35, 0.68, n);
    albedo = mix(albedo, vec3(0.018, 0.020, 0.026), tarCrack * 0.85);

    float pMacro = fbm(p * 0.19 + vec2(7.3, 2.1));
    float pShore = vnoise(p * 1.45 + 3.0) * 0.55 + vnoise(p * 4.2 + 9.0) * 0.45;
    float gutter = smoothstep(3.3, 4.95, min(dx, dz)) * 0.20;
    float wDepth = pMacro + gutter + (pShore - 0.5) * 0.12 + (grain - 0.5) * 0.03 - 0.58 + uWetBoost * 0.24;
    puddle = smoothstep(0.0, 0.048, wDepth);
    soak = clamp(smoothstep(-0.14, 0.0, wDepth) + uWetBoost * 0.55, 0.0, 1.0);
    float damp = clamp(smoothstep(-0.42, -0.02, wDepth) + uWetBoost * 0.75, 0.0, 1.0);
    albedo *= mix(0.96, 0.64, damp);
    albedo *= mix(1.0, 0.56, soak);
    albedo = mix(albedo, albedo * 0.62 + vec3(0.004, 0.006, 0.010), puddle);

    float laneDist = min(abs(dx - 2.35), abs(dz - 2.35));
    float tireTrack = exp(-laneDist * laneDist * 2.2) * 0.18;
    float mark = 0.0;
    float markChip = smoothstep(0.24, 0.46, grain * 0.6 + fineAgg * 0.4);
    if (roadNS && dz >= 5.0) {
      mark = max(mark, (1.0 - smoothstep(0.06, 0.12, dx)) * step(fract((z + 3.5) / 7.0), 0.52));
      mark = max(mark, (1.0 - smoothstep(0.04, 0.09, abs(dx - 4.45))) * 0.72);
      if (dz < 8.0) {
        float cw = 1.0 - smoothstep(0.2, 0.27, abs(fract(x / 1.25) - 0.5));
        cw *= 1.0 - smoothstep(4.2, 4.55, dx);
        mark = max(mark, cw * 0.92);
      }
    } else if (roadEW && dx >= 5.0) {
      mark = max(mark, (1.0 - smoothstep(0.06, 0.12, dz)) * step(fract((x + 3.5) / 7.0), 0.52));
      mark = max(mark, (1.0 - smoothstep(0.04, 0.09, abs(dz - 4.45))) * 0.72);
      if (dx < 8.0) {
        float cw = 1.0 - smoothstep(0.2, 0.27, abs(fract(z / 1.25) - 0.5));
        cw *= 1.0 - smoothstep(4.2, 4.55, dz);
        mark = max(mark, cw * 0.92);
      }
    }
    albedo = mix(albedo, vec3(0.76, 0.72, 0.62) * (0.78 + 0.22 * n), mark * 0.88 * markChip * (1.0 - tarCrack));
    float curbEdge = 1.0 - smoothstep(4.55, 5.0, roadNS && !roadEW ? dx : (!roadNS && roadEW ? dz : min(dx, dz)));
    albedo *= mix(0.62, 1.0, curbEdge);

    rough = mix(0.72, 0.42, damp) + (grain - 0.5) * 0.18 - tireTrack * 0.25 - tarCrack * 0.18;
    rough = mix(rough, 0.19 + (grain - 0.5) * 0.08, soak * 0.88);
    rough = mix(clamp(rough, 0.12, 0.92), 0.055, puddle);
    gloss = clamp(1.0 - rough * 0.92, 0.12, 0.96);

    vec2 dryBump = vec2(vnoise(p * 8.5) - 0.5, vnoise(p * 8.5 + 19.3) - 0.5) * 0.16;
    vec2 ripple = vec2(sin(p.x * 4.5 + uTime * 1.3), cos(p.y * 4.5 - uTime * 1.1)) * 0.007;
    if (uRainAmt > 0.05 && puddle > 0.15) {
      vec2 rc = floor(p * 1.6);
      vec2 rf = fract(p * 1.6) - 0.5;
      float rh = hash21(rc);
      float rt = fract(uTime * 1.7 + rh * 13.7);
      float rr2 = length(rf) - rt * 0.44;
      float ring = exp(-abs(rr2) * 38.0) * (1.0 - rt) * step(0.32, rh);
      ripple += normalize(rf + vec2(1e-4)) * ring * 0.055 * uRainAmt;
    }
    nPerturb = mix(dryBump * (1.0 - soak * 0.55), ripple, puddle);
  } else if (sidewalk) {
    vec2 tileId = floor(p / 1.85);
    float tileVar = hash21(tileId) * 0.12 - 0.06;
    vec3 s1 = vec3(0.28, 0.26, 0.29), s2 = vec3(0.22, 0.21, 0.24);
    albedo = mix(s1, s2, n) + tileVar;
    vec2 t = abs(fract(p / 1.85) - 0.5);
    float joint = smoothstep(0.455, 0.5, max(t.x, t.y));
    albedo *= 1.0 - 0.24 * joint;
    float nearCurb = 1.0 - smoothstep(5.0, 5.45, min(dx, dz));
    albedo = mix(albedo, vec3(0.36, 0.34, 0.35), nearCurb * 0.55);
    float tactile = (1.0 - smoothstep(5.3, 5.9, min(dx, dz))) * (1.0 - smoothstep(4.0, 4.6, max(dx, dz)));
    albedo = mix(albedo, vec3(0.58, 0.46, 0.16), tactile * 0.75);
    float sWet = fbm(p * 0.34 + vec2(3.1, 8.4));
    puddle = smoothstep(0.64, 0.78, sWet) * 0.55;
    soak = smoothstep(0.52, 0.68, sWet) * 0.65;
    albedo *= 1.0 - 0.26 * max(puddle, soak * 0.55);
    rough = mix(0.64, 0.14, puddle);
    gloss = mix(0.26, 0.80, max(puddle, soak * 0.45));
    nPerturb = vec2(grain - 0.5, vnoise(p * 5.3 + 7.0) - 0.5) * 0.07 * (1.0 - puddle);
  } else {
    if (typ == 1) {
      float blade = vnoise(p * 5.5) * 0.5 + vnoise(p * 13.0) * 0.5;
      float dapple = fbm(p * 0.18 + 5.0);
      albedo = mix(vec3(0.085, 0.175, 0.125), vec3(0.165, 0.28, 0.175), 0.6 * n + 0.4 * blade);
      albedo *= 0.72 + 0.38 * dapple;
      gloss = 0.14; rough = 0.86;
      nPerturb = vec2(blade - 0.5, n - 0.5) * 0.18;
    } else if (typ == 0) {
      vec2 cob = p * vec2(1.45, 2.1);
      cob.x += floor(cob.y) * 0.5;
      vec2 cf = abs(fract(cob) - 0.5);
      float seam = smoothstep(0.40, 0.49, max(cf.x, cf.y));
      float stoneVar = hash21(floor(cob));
      albedo = mix(vec3(0.18, 0.15, 0.145), vec3(0.25, 0.205, 0.185), stoneVar * 0.6 + n * 0.4);
      albedo *= 1.0 - 0.32 * seam;
      float cWet = fbm(p * 0.32 + 1.4);
      puddle = smoothstep(0.62, 0.78, cWet) * 0.58;
      soak = smoothstep(0.50, 0.66, cWet) * 0.60;
      albedo *= 1.0 - 0.24 * max(puddle, soak * 0.5);
      gloss = mix(0.28, 0.82, puddle); rough = mix(0.56, 0.14, puddle);
      nPerturb = (fract(cob) - 0.5) * 0.16 * (1.0 - puddle);
    } else {
      vec3 base = vec3(0.17, 0.165, 0.20);
      if (typ == 2) base = vec3(0.18, 0.165, 0.215);
      if (typ == 3) base = vec3(0.15, 0.175, 0.22);
      if (typ == 4) base = vec3(0.205, 0.17, 0.145);
      if (typ == 5) base = vec3(0.16, 0.175, 0.195);
      albedo = base * (0.80 + 0.28 * n + 0.08 * (grain - 0.5));
      vec2 t = abs(fract(p / 3.0) - 0.5);
      float joint = smoothstep(0.465, 0.5, max(t.x, t.y));
      albedo *= 1.0 - 0.18 * joint;
      puddle = smoothstep(0.66, 0.82, fbm(p * 0.3 + 4.0)) * 0.45;
      gloss = mix(0.24, 0.72, puddle); rough = mix(0.64, 0.18, puddle);
    }
  }

  // Slight obsidian wet shift during active Anomaly Domain
  float dom = clamp(uDomainAmt, 0.0, 1.0);
  if (dom > 0.005) {
    albedo = mix(albedo, albedo * vec3(0.76, 0.62, 0.88), dom * 0.55);
    gloss = mix(gloss, max(gloss, 0.62), dom * 0.45);
  }

  vec3 N = normalize(vec3(nPerturb.x, 1.0, nPerturb.y));
  vec3 V = normalize(uCam - vWorld + vec3(0.0, 1e-5, 0.0));
  float ndv = max(dot(N, V), 0.001);
  float fres = pow(max(1.0 - ndv, 1e-4), 4.2);
  float sunVis = 0.42 + 0.24 * vnoise(p * 0.032 + 2.1);
  vec3 lit = albedo * (uSkyAmb * 0.90 + uSunCol * max(dot(N, uSunDir), 0.0) * sunVis);

  float specExp = mix(18.0, 160.0, clamp(1.0 - rough, 0.0, 1.0));
  float specScale = mix(0.12, 0.72, gloss);
  for (int i = 0; i < MAXL; i++) {
    if (i >= uLightCount) break;
    vec3 d = uLightPos[i] - vWorld;
    float dist = length(d);
    vec3 L = d / max(dist, 0.001);
    float attT = clamp(1.0 - dist / max(uLightRange[i], 0.1), 0.0, 1.0);
    float att = attT * attT;
    float ndl = max(dot(N, L), 0.0);
    lit += albedo * uLightCol[i] * (ndl * att * 1.10);
    vec3 H = normalize(L + V + vec3(0.0, 1e-5, 0.0));
    float ndh = max(dot(N, H), 1e-4);
    float spec = pow(ndh, specExp) * att * specScale;
    float wetStreak = pow(ndh, mix(24.0, 56.0, puddle)) * att * (puddle * 0.42 + soak * 0.14);
    lit += uLightCol[i] * (spec + wetStreak);
  }

  // Real-time mipmapped planar reflection
  vec3 R = reflect(-V, N);
  vec3 envRefl = evalSkyRefl(R);
  if (uReflOn > 0.5 && gloss > 0.16) {
    vec4 rc = uReflVP * vec4(vWorld.x, 0.0, vWorld.z, 1.0);
    if (rc.w > 0.05) {
      vec2 ruv = rc.xy / rc.w * 0.5 + 0.5;
      if (ruv.x > 0.002 && ruv.x < 0.998 && ruv.y > 0.002 && ruv.y < 0.998) {
        float camDist = length(uCam - vWorld);
        vec2 tilt = clamp(nPerturb * (0.28 / (1.0 + camDist * 0.05)), vec2(-0.08), vec2(0.08));
        ruv = clamp(ruv + tilt, vec2(0.002), vec2(0.998));
        float graz = pow(max(1.0 - clamp(V.y, 0.0, 1.0), 1e-4), 5.0);
        float lodP = clamp(rough * 8.5 - 0.3, 0.0, 5.5) + 0.7;
        float lodD = clamp(2.8 + rough * 6.0 - 3.0 * graz, 1.8, 6.8);
        float lod = mix(mix(lodD, min(lodD, 2.4 + rough * 4.5), soak), lodP, puddle) + uReflLod;
        vec2 st = vec2(0.0, rough * 0.085 + (1.0 - puddle) * 0.035);
        vec3 pr = textureLod(uRefl, ruv, lod).rgb * 0.50
                + textureLod(uRefl, clamp(ruv + st, vec2(0.002), vec2(0.998)), lod + 0.6).rgb * 0.25
                + textureLod(uRefl, clamp(ruv - st * 0.6, vec2(0.002), vec2(0.998)), lod + 0.6).rgb * 0.25;
        pr = pr * (1.0 + pr * 0.75);
        float pw = clamp(mix(1.0 - smoothstep(0.55, 0.88, rough), 1.0, max(puddle, soak)), 0.0, 1.0);
        envRefl = mix(envRefl, pr, pw * 0.92);
      }
    }
  }

  float reflAmt = (0.04 + 0.88 * fres) * gloss * mix(0.28, 0.92, max(puddle, soak * 0.55));
  lit += envRefl * reflAmt;

  if (road || sidewalk) {
    float sunGlint = pow(max(dot(R, uSunDir), 1e-4), mix(24.0, 110.0, puddle));
    lit += vec3(1.25, 0.68, 0.36) * sunGlint * gloss * mix(0.18, 0.62, puddle);
  }

  // NTE Anomaly Domain reality-distortion hexagonal pulse grid radiating from active rift
  if (dom > 0.005) {
    vec2 dp = p - uDomainCenter;
    float dDist = length(dp);
    float dAng = atan(dp.y, dp.x + 1e-5);
    float warp = sin(dDist * 0.16 - uTime * 2.4 + dAng * 3.0) * 0.14;
    float hd = hexGridEdge(p * 0.28 + vec2(warp, -warp));
    float hexLine = smoothstep(0.42, 0.488, hd);
    float pulseWave = exp(-abs(fract(dDist * 0.028 - uTime * 0.26) - 0.5) * 16.0);
    float boundaryRing = exp(-abs(dDist - 42.0) * 0.42) * (0.7 + 0.3 * sin(dAng * 12.0 + uTime * 3.0));
    float radialMask = exp(-dDist * 0.012) * 0.85 + 0.18;
    vec3 domCol = mix(vec3(1.28, 0.20, 0.56), vec3(0.62, 0.28, 1.38), 0.5 + 0.5 * sin(dDist * 0.10 - uTime * 1.8));
    vec3 domEmis = domCol * (hexLine * (0.34 + 0.95 * pulseWave) * radialMask + boundaryRing * 1.15);
    lit += domEmis * dom * 0.85;
  }

  lit = applyFog(lit, vWorld);
  fragColor = vec4(lit, 1.0);
}
`;

/* ---- instanced buildings with Neo-Tokyo parallax interiors & magnetic cyan gravity-boot wall-run ripple ---- */
const BUILDING_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 iPos;
layout(location=3) in vec3 iScale;
layout(location=4) in vec3 iColor;
layout(location=5) in vec4 iMeta;
uniform mat4 uVP;
out vec3 vWorld; out vec3 vN; out vec3 vLocal; out vec3 vScale; out vec3 vColor; out vec4 vMeta;
void main(){
  vec3 wp = iPos + vec3(aPos.x * iScale.x, aPos.y * iScale.y, aPos.z * iScale.z);
  vWorld = wp; vN = aNormal; vLocal = vec3((aPos.x + 0.5) * iScale.x, aPos.y * iScale.y, (aPos.z + 0.5) * iScale.z);
  vScale = iScale; vColor = iColor; vMeta = iMeta;
  gl_Position = uVP * vec4(wp, 1.0);
}
`;
const BUILDING_FS = `#version 300 es
precision highp float;
in vec3 vWorld; in vec3 vN; in vec3 vLocal; in vec3 vScale; in vec3 vColor; in vec4 vMeta;
uniform float uClipY;
uniform vec3 uWallRunPos;
uniform float uWallRunAmt;
out vec4 fragColor;
${GLSL_NOISE}
${GLSL_LIGHTS}

void main(){
  if (vWorld.y < uClipY) discard;
  vec3 N = normalize(vN + vec3(0.0, 1e-5, 0.0));
  vec3 V = normalize(uCam - vWorld + vec3(0.0, 1e-5, 0.0));
  float seed = vMeta.x, style = vMeta.y, litR = vMeta.z, upper = vMeta.w;
  vec3 base, emis = vec3(0.0);
  float gloss = 0.14;
  float glassMask = 0.0;
  vec3 surfN = N;

  if (N.y > 0.5) {
    float rn = fbm(vWorld.xz * 0.45 + seed * 11.0);
    base = vColor * 0.24 + vec3(0.032, 0.035, 0.048);
    base *= 0.76 + 0.42 * rn;
    float edge = min(min(vLocal.x, vScale.x - vLocal.x), min(vLocal.z, vScale.z - vLocal.z));
    float rim = 1.0 - smoothstep(0.28, 0.55, edge);
    base = mix(base, base * 1.45 + vec3(0.04), rim);
    float roofWet = smoothstep(0.58, 0.78, rn);
    gloss = mix(0.16, 0.65, roofWet);
  } else {
    float along = abs(N.x) > 0.5 ? vLocal.z : vLocal.x;
    float width = abs(N.x) > 0.5 ? vScale.z : vScale.x;
    vec3 T = abs(N.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    bool isMasonry = (style > 0.5 && style < 3.5) || style > 4.5;
    float bay = style < 0.5 ? 2.05 : style < 1.5 ? 2.18 : style < 2.5 ? 2.22 : style < 3.5 ? 2.38 : style < 4.5 ? 3.05 : 2.45;
    float fl = style < 0.5 ? 3.20 : style < 1.5 ? 2.95 : style < 2.5 ? 3.05 : style < 3.5 ? 3.15 : style < 4.5 ? 3.65 : 3.2;
    float groundH = style < 0.5 ? 4.6 : style < 1.5 ? 3.9 : style < 2.5 ? 4.0 : style < 3.5 ? 4.1 : style < 4.5 ? 4.8 : 4.2;
    if (upper > 0.5) groundH = 0.3;
    float topM = vScale.y - 0.85;
    float n1 = fbm(vec2(along * 0.42 + vWorld.y * 0.14, vWorld.y * 0.28 + seed * 13.0));
    float micro = vnoise(vec2(along * 4.5, vWorld.y * 4.5 + seed * 7.0));
    base = vColor * (0.82 + 0.22 * n1 + 0.08 * (micro - 0.5));

    if (isMasonry) {
      if (vLocal.y < groundH && upper < 0.5) {
        vec3 stoneCol = mix(vec3(0.42, 0.39, 0.365), vec3(0.35, 0.33, 0.315), n1);
        float ashlarH = smoothstep(0.45, 0.5, abs(fract(vLocal.y * 1.15) - 0.5));
        float ashlarV = smoothstep(0.47, 0.5, abs(fract(along * 0.55) - 0.5));
        base = stoneCol * (0.94 + 0.08 * micro) * (1.0 - 0.15 * max(ashlarH, ashlarV));
        float splash = smoothstep(0.68, 0.0, vWorld.y);
        base *= mix(0.64, 1.0, smoothstep(0.0, 0.55, vLocal.y));
        base *= mix(1.0, 0.55, smoothstep(groundH - 0.32, groundH, vLocal.y));
        gloss = mix(0.18, 0.52, splash);
      } else {
        float by = vWorld.y * 4.35;
        float row = floor(by);
        float bx = along * 1.85 + mod(row, 2.0) * 0.5;
        vec2 bf = abs(fract(vec2(bx, by)) - 0.5);
        float mH = smoothstep(0.40, 0.49, bf.y);
        float mV = smoothstep(0.43, 0.50, bf.x);
        float mortar = max(mH, mV);
        float brickRnd = hash21(vec2(floor(bx), row + seed * 11.0));
        vec3 warmBrick = vColor * mix(0.78, 1.16, brickRnd);
        warmBrick = mix(warmBrick, warmBrick * vec3(1.08, 0.92, 0.84), step(0.68, brickRnd) * 0.45);
        vec3 mortarCol = vec3(0.32, 0.29, 0.27);
        base = mix(warmBrick * (0.88 + 0.20 * n1), mortarCol, mortar * 0.58);
        float bGradX = (fract(bx) - 0.5) * mV;
        float bGradY = (fract(by) - 0.5) * mH;
        surfN = normalize(N + T * (bGradX * 0.32) + vec3(0.0, bGradY * 0.35, 0.0));
        gloss = 0.12;
      }
    } else if (style < 0.5) {
      float towerKind = fract(seed * 0.371);
      vec3 stoneTower = mix(vec3(0.40, 0.36, 0.35), vec3(0.48, 0.45, 0.46), fract(seed * 0.713));
      vec3 towerCol = mix(vColor * 1.15, stoneTower, step(0.32, towerKind));
      float fyGrid = fract((vLocal.y - groundH) / fl);
      float fxGrid = fract(along / bay);
      float spandrelBand = 1.0 - smoothstep(0.16, 0.21, fyGrid) * (1.0 - smoothstep(0.79, 0.84, fyGrid));
      float pierBand = 1.0 - smoothstep(0.15, 0.20, fxGrid) * (1.0 - smoothstep(0.80, 0.85, fxGrid));
      float seamH = smoothstep(0.46, 0.50, abs(fyGrid - 0.5));
      float seamV = smoothstep(0.46, 0.50, abs(fxGrid - 0.5));
      base = towerCol * (0.86 + 0.18 * n1 + 0.06 * (micro - 0.5));
      base *= (1.0 - 0.12 * max(seamH, seamV)) * mix(0.92, 1.08, max(spandrelBand, pierBand));
      float bevelY = (smoothstep(0.15, 0.19, fyGrid) - smoothstep(0.81, 0.85, fyGrid)) * 0.28;
      float bevelX = (smoothstep(0.14, 0.18, fxGrid) - smoothstep(0.82, 0.86, fxGrid)) * 0.24;
      surfN = normalize(N + vec3(0.0, bevelY, 0.0) + T * bevelX);
      gloss = mix(0.38, 0.20, step(0.32, towerKind));
      if (vLocal.y < groundH && upper < 0.5) {
        base = mix(base, vec3(0.36, 0.35, 0.37) * (0.90 + 0.14 * micro), 0.75);
      }
      // Sleek Neo-Tokyo architectural crown LED accent strip along top parapet of tall CBD glass towers
      if (vScale.y > 24.0 && abs(vLocal.y - (vScale.y - 0.55)) < 0.16) {
        vec3 crownCol = mix(vec3(0.32, 0.88, 1.25), vec3(1.18, 0.44, 0.78), step(0.55, fract(seed * 2.31)));
        emis += crownCol * 0.72 * step(0.25, fract(seed * 5.7));
      }
    } else if (style > 3.5 && style < 4.5) {
      float rib = sin(along * 18.0) * 0.5 + 0.5;
      base *= 0.86 + 0.20 * rib;
      float rust = smoothstep(5.5, 0.0, vLocal.y) * smoothstep(0.42, 0.72, vnoise(vec2(along * 0.8, vWorld.y * 0.6 + seed)));
      base = mix(base, vec3(0.32, 0.16, 0.11), rust * 0.55);
      gloss = 0.26;
    }

    float corniceAO = smoothstep(vScale.y - 0.95, vScale.y - 0.08, vLocal.y);
    base *= mix(1.0, 0.52, corniceAO);

    // Ground-floor recessed warm shopfronts with 3D Interior Parallax
    if (upper < 0.5 && vLocal.y < groundH) {
      float sBay = isMasonry ? 2.65 : 3.4;
      float shopCell = floor(along / sBay);
      float gx = fract(along / sBay);
      float marginOk = step(0.55, along) * step(0.55, width - along);
      float gEdge = smoothstep(0.07, 0.11, gx) * (1.0 - smoothstep(0.89, 0.93, gx)) * marginOk;
      float sillH = 0.52;
      float inShop = smoothstep(sillH, sillH + 0.12, vLocal.y) * (1.0 - smoothstep(groundH - 0.58, groundH - 0.46, vLocal.y));
      float shopMask = inShop * gEdge;
      if (shopMask > 0.005) {
        float shopOpen = step(0.14, hash21(vec2(shopCell + seed * 17.0, seed * 9.0)));
        float shopHue = hash21(vec2(floor(along / (sBay * 2.0)) + seed * 5.0, 3.0));
        vec3 shopTint = vec3(1.22, 0.76, 0.36);
        if (shopHue > 0.76) shopTint = vec3(0.68, 0.94, 1.22);
        if (shopHue > 0.90) shopTint = vec3(1.20, 0.48, 0.80);

        vec2 suv = clamp(vec2((gx - 0.09) / 0.82, (vLocal.y - sillH) / max(groundH - 0.52 - sillH, 0.5)), 0.002, 0.998);
        vec3 I = -V;
        vec3 rd = vec3(dot(I, T) / max(sBay * 0.82, 0.8), dot(I, vec3(0.0, 1.0, 0.0)) / max(groundH - 1.0, 1.0), max(dot(I, -N), 0.10) / 3.4);
        float tx = rd.x > 1e-4 ? (1.0 - suv.x) / rd.x : (rd.x < -1e-4 ? -suv.x / rd.x : 1e5);
        float ty = rd.y > 1e-4 ? (1.0 - suv.y) / rd.y : (rd.y < -1e-4 ? -suv.y / rd.y : 1e5);
        float tz = 1.0 / max(rd.z, 0.06);
        float tHit = min(min(tx, ty), tz);
        vec3 hit = vec3(suv, 0.0) + rd * tHit;

        float sShade = 0.55;
        float sLamp = 0.0;
        if (tHit == ty && rd.y > 0.0) {
          sShade = 0.85;
          sLamp = smoothstep(0.30, 0.08, length(hit.xz - vec2(0.5, 0.42))) * 1.45;
        } else if (tHit == ty) {
          sShade = 0.32 + 0.18 * hit.z;
        } else if (tHit == tz) {
          float shelfRows = smoothstep(0.06, 0.14, abs(fract(hit.y * 4.5) - 0.5));
          float books = 0.62 + 0.38 * hash21(vec2(floor(hit.x * 14.0), floor(hit.y * 4.5) + seed));
          sShade = mix(0.32, 0.82, hit.y) * (0.45 + 0.55 * shelfRows * books);
        } else {
          sShade = mix(0.40, 0.72, hit.y);
        }
        float displaySil = smoothstep(0.24, 0.16, suv.y) * step(0.15, vnoise(vec2(along * 3.5, seed * 7.0)));
        sShade *= 1.0 - 0.38 * displaySil;

        float frameV = 1.0 - smoothstep(0.012, 0.028, abs(gx - 0.5));
        float transomY = groundH - 1.15;
        float frameH = 1.0 - smoothstep(0.025, 0.055, abs(vLocal.y - transomY));
        float borderX = 1.0 - smoothstep(0.00, 0.032, min(gx - 0.09, 0.91 - gx));
        float frame = max(max(frameV, frameH), borderX);

        vec3 darkShop = vec3(0.035, 0.042, 0.058);
        base = mix(base, mix(darkShop, vec3(0.11, 0.10, 0.11), frame), shopMask);
        emis += shopTint * shopMask * shopOpen * (sShade * 0.78 + sLamp * 0.72) * (1.0 - 0.88 * frame) * 0.65;
        glassMask = max(glassMask, shopMask * (1.0 - frame));
      }
    }

    // Upper floors: deep recessed double-hung windows & Neo-Tokyo parallax interiors
    float fh = (vLocal.y - groundH) / fl;
    vec2 cell = vec2(along / bay, fh);
    vec2 f = fract(cell);
    vec2 aa = fwidth(cell) * 1.15 + vec2(1e-4);
    float gl = style < 0.5 ? 0.14 : style < 4.5 ? 0.22 : 0.27;
    float gy0 = style < 0.5 ? 0.18 : style < 4.5 ? 0.22 : 0.32;
    float gy1 = style < 0.5 ? 0.84 : style < 4.5 ? 0.80 : 0.72;
    float wx = smoothstep(gl, gl + aa.x, f.x) * (1.0 - smoothstep(1.0 - gl - aa.x, 1.0 - gl, f.x));
    float wy = smoothstep(gy0, gy0 + aa.y, f.y) * (1.0 - smoothstep(gy1 - aa.y, gy1, f.y));
    float inWin = wx * wy;
    bool validWinZone = (vLocal.y >= groundH + 0.25 && vLocal.y <= topM && min(along, width - along) >= 0.58);
    if (!validWinZone) inWin = 0.0;

    if (isMasonry && vLocal.y >= groundH + 0.15 && vLocal.y <= topM + 0.28 && min(along, width - along) >= 0.42) {
      float wxWide = smoothstep(gl - 0.055, gl - 0.035, f.x) * (1.0 - smoothstep(1.0 - gl + 0.035, 1.0 - gl + 0.055, f.x));
      float sill = smoothstep(gy0 - 0.075, gy0 - 0.055, f.y) * (1.0 - smoothstep(gy0 - 0.005, gy0 + 0.010, f.y)) * wxWide;
      float sillShad = smoothstep(gy0 - 0.12, gy0 - 0.08, f.y) * (1.0 - smoothstep(gy0 - 0.072, gy0 - 0.06, f.y)) * wxWide;
      float lintel = smoothstep(gy1 - 0.008, gy1 + 0.012, f.y) * (1.0 - smoothstep(gy1 + 0.068, gy1 + 0.088, f.y)) * wxWide;
      vec3 stoneTrim = vec3(0.46, 0.42, 0.39) * (0.90 + 0.14 * micro);
      base = mix(base, stoneTrim, clamp(sill + lintel, 0.0, 1.0));
      base *= 1.0 - 0.36 * sillShad;
      if (sill > 0.3) surfN = normalize(N + vec3(0.0, 0.45, 0.0));
      if (lintel > 0.3) surfN = normalize(N - vec3(0.0, 0.25, 0.0));
    }

    vec2 cid = floor(cell);
    float rnd = hash21(cid + vec2(seed * 137.0, seed * 71.0));
    float floorLit = (style < 0.5 && hash21(vec2(cid.y, seed * 31.0)) > 0.87) ? 0.82 : litR;
    float lit = step(rnd, floorLit);
    float rnd2 = hash21(cid + vec2(seed * 19.0 + 3.0, seed * 43.0));
    float rnd3 = hash21(cid + vec2(seed * 67.0 + 9.0, 5.0));
    vec3 warm = vec3(1.22, 0.74, 0.34), cool = vec3(0.48, 0.88, 1.26), pale = vec3(1.12, 0.94, 0.78), neon = vec3(1.22, 0.44, 0.82);
    vec3 wc = mix(warm, cool, step(0.76, rnd3));
    wc = mix(wc, pale, step(0.89, rnd3));
    wc = mix(wc, neon, step(0.955, rnd3));

    if (inWin > 0.005) {
      vec2 ruv = clamp(vec2((f.x - gl) / max(1.0 - 2.0 * gl, 0.1), (f.y - gy0) / max(gy1 - gy0, 0.1)), 0.002, 0.998);
      float revealTop = smoothstep(0.86, 0.99, ruv.y) * 0.65;
      float revealSide = smoothstep(0.09, 0.0, min(ruv.x, 1.0 - ruv.x)) * 0.72;
      float outerFrame = 1.0 - smoothstep(0.035, 0.062, min(min(ruv.x, 1.0 - ruv.x), min(ruv.y, 1.0 - ruv.y)));

      vec3 I = -V;
      vec3 rd = vec3(
        dot(I, T) / max(bay * (1.0 - 2.0 * gl), 0.6),
        dot(I, vec3(0.0, 1.0, 0.0)) / max(fl * (gy1 - gy0), 0.6),
        max(dot(I, -N), 0.08) / 2.6
      );
      float tx = rd.x > 1e-4 ? (1.0 - ruv.x) / rd.x : (rd.x < -1e-4 ? -ruv.x / rd.x : 1e5);
      float ty = rd.y > 1e-4 ? (1.0 - ruv.y) / rd.y : (rd.y < -1e-4 ? -ruv.y / rd.y : 1e5);
      float tz = 1.0 / max(rd.z, 0.05);
      float tHit = min(min(tx, ty), tz);
      vec3 hit = vec3(ruv, 0.0) + rd * tHit;

      float roomShade = 0.55;
      float ceilLamp = 0.0;
      if (tHit == ty && rd.y > 0.0) {
        roomShade = 0.88;
        ceilLamp = smoothstep(0.36, 0.12, length(hit.xz - vec2(0.5, 0.45))) * 1.15;
      } else if (tHit == ty) {
        roomShade = 0.28 + 0.15 * hit.z;
      } else if (tHit == tz) {
        roomShade = mix(0.36, 0.74, hit.y);
        float furn = step(hit.y, 0.34 + 0.16 * step(0.5, hash21(cid + 4.1))) * step(0.18, abs(hit.x - 0.5));
        roomShade *= 1.0 - 0.42 * furn;
      } else {
        roomShade = mix(0.42, 0.66, hit.y);
      }
      float hasBlind = step(0.62, hash21(cid + vec2(2.0, seed * 11.0)));
      float blindY = 0.64 + 0.22 * rnd2;
      float inBlind = hasBlind * smoothstep(blindY - 0.04, blindY + 0.02, ruv.y);

      vec3 darkRoom = mix(vec3(0.018, 0.026, 0.048), vec3(0.055, 0.075, 0.125), roomShade);
      darkRoom *= 1.0 - 0.55 * max(revealTop, revealSide);
      base = mix(base, mix(darkRoom, vec3(0.07, 0.075, 0.09), outerFrame), inWin);
      if (inBlind > 0.01 && style > 0.5) base = mix(base, vec3(0.20, 0.18, 0.19), inWin * inBlind * (1.0 - outerFrame) * 0.52);

      float sashH = (1.0 - smoothstep(0.020, 0.044, abs(ruv.y - 0.50))) * step(0.5, style);
      float sashV = (1.0 - smoothstep(0.016, 0.036, abs(ruv.x - 0.50))) * step(0.5, style);
      float sash = max(max(sashH, sashV * 0.85), outerFrame);

      float winIntensity = (0.44 + 0.44 * rnd2) * (roomShade + ceilLamp) * (1.0 - 0.52 * inBlind) * (1.0 - 0.82 * sash);
      emis += wc * inWin * lit * winIntensity;
      base = mix(base, vec3(0.06, 0.065, 0.078), inWin * sash * 0.85);
      glassMask = max(glassMask, inWin * (1.0 - sash));
    }

    // NTE Magnetic Gravity-Boot Hex Ripple on skyscraper walls around wall-running player
    if (uWallRunAmt > 0.005) {
      vec3 dw = vWorld - uWallRunPos;
      float wDist = length(dw);
      if (wDist < 9.5) {
        vec2 wallUV = vec2(along, vWorld.y) * 1.45;
        float hd = hexGridEdge(wallUV);
        float hexLine = smoothstep(0.39, 0.485, hd);
        float hexCell = smoothstep(0.47, 0.20, hd) * 0.25;
        float ripple = exp(-abs(fract(wDist * 0.42 - uTime * 2.5) - 0.5) * 11.0);
        float falloff = smoothstep(9.5, 0.6, wDist);
        float core = exp(-wDist * wDist * 0.55);
        float magGlow = (hexLine * (0.48 + 1.15 * ripple) + hexCell * ripple + core * 0.95) * falloff * clamp(uWallRunAmt, 0.0, 1.0);
        emis += mix(vec3(0.22, 0.90, 1.38), vec3(0.88, 1.35, 1.55), core) * magGlow * 1.15;
      }
    }

    base *= mix(0.62, 1.0, smoothstep(0.0, 2.4, vLocal.y));
    base *= 0.90 + 0.12 * vnoise(vec2(vWorld.x * 0.3 + seed, vWorld.z * 0.3 + vWorld.y * 0.7));
    base *= 1.0 - 0.10 * smoothstep(0.58, 0.84, vnoise(vec2(along * 1.9 + seed * 3.0, vWorld.y * 0.16))) * smoothstep(groundH, vScale.y, vLocal.y);
  }

  float sunVis = heightSunMask(vWorld);
  float sunD = max(dot(surfN, uSunDir), 0.0);
  float wrapSun = max(dot(surfN, uSunDir) * 0.5 + 0.5, 0.0);
  vec3 amb = mix(uGndAmb, uSkyAmb, surfN.y * 0.5 + 0.5);
  vec3 streetBounce = vec3(0.20, 0.11, 0.065) * (1.0 - smoothstep(0.0, 14.0, vWorld.y)) * max(-surfN.y * 0.5 + 0.5, 0.0);
  vec3 col = base * (amb + streetBounce + uSunCol * (sunD * sunVis + 0.10 * wrapSun * sunVis));

  float ndv = max(dot(surfN, V), 0.001);
  float fres = pow(max(1.0 - ndv, 1e-4), 4.0);
  vec3 R = reflect(-V, surfN);

  float surfGloss = max(gloss, glassMask * (style < 0.5 ? 0.92 : 0.76));
  if (surfGloss > 0.05) {
    vec3 skyR = evalSkyRefl(R);
    float reflStrength = mix(0.06, 0.72, fres) * surfGloss;
    reflStrength *= mix(0.62, 1.22, smoothstep(8.0, 55.0, vWorld.y));
    col += skyR * reflStrength * (1.0 - clamp(length(emis) * 0.38, 0.0, 0.78));
    vec3 H = normalize(uSunDir + V + vec3(0.0, 1e-5, 0.0));
    float sunSpec = pow(max(dot(surfN, H), 1e-4), mix(18.0, 96.0, glassMask));
    col += uSunCol * sunSpec * surfGloss * sunVis * 0.80;
  }

  for (int i = 0; i < MAXL; i++) {
    if (i >= uLightCount) break;
    vec3 d = uLightPos[i] - vWorld; float dist = length(d);
    float attT = clamp(1.0 - dist / max(uLightRange[i], 0.1), 0.0, 1.0);
    float att = attT * attT;
    if (att > 0.001) {
      vec3 L = d / max(dist, 0.001);
      float ndl = max(dot(surfN, L), 0.0);
      col += base * uLightCol[i] * (ndl * att * 1.18);
      if (surfGloss > 0.12) {
        vec3 H = normalize(L + V + vec3(0.0, 1e-5, 0.0));
        col += uLightCol[i] * (pow(max(dot(surfN, H), 1e-4), 36.0) * att * surfGloss * 0.55);
      }
    }
  }

  float backRim = pow(max(1.0 - ndv, 1e-4), 3.0) * pow(max(dot(-V, uSunDir), 1e-4), 2.5) * sunVis;
  col += vec3(1.25, 0.58, 0.30) * backRim * 0.36;

  col += emis;
  col = applyFog(col, vWorld);
  fragColor = vec4(col, 1.0);
}
`;

/* ---- generic lit geometry (static, single, instanced) ---- */
const LIT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
layout(location=3) in vec3 aEmit;
uniform mat4 uVP; uniform mat4 uModel;
out vec3 vWorld; out vec3 vN; out vec3 vColor; out vec3 vEmit;
void main(){
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorld = wp.xyz; vN = mat3(uModel) * aNormal; vColor = aColor; vEmit = aEmit;
  gl_Position = uVP * wp;
}
`;
const LIT_INST_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
layout(location=3) in vec3 aEmit;
layout(location=4) in vec4 iM0;
layout(location=5) in vec4 iM1;
layout(location=6) in vec4 iM2;
layout(location=7) in vec4 iM3;
layout(location=8) in vec3 iColor;
uniform mat4 uVP;
out vec3 vWorld; out vec3 vN; out vec3 vColor; out vec3 vEmit;
void main(){
  mat4 M = mat4(iM0, iM1, iM2, iM3);
  vec4 wp = M * vec4(aPos, 1.0);
  vWorld = wp.xyz; vN = mat3(M) * aNormal; vColor = aColor * iColor; vEmit = aEmit;
  gl_Position = uVP * wp;
}
`;
const LIT_FS = `#version 300 es
precision highp float;
in vec3 vWorld; in vec3 vN; in vec3 vColor; in vec3 vEmit;
uniform float uClipY;
out vec4 fragColor;
${GLSL_NOISE}
${GLSL_LIGHTS}
void main(){
  if (vWorld.y < uClipY) discard;
  vec3 N = normalize(vN + vec3(0.0, 1e-5, 0.0));
  vec3 V = normalize(uCam - vWorld + vec3(0.0, 1e-5, 0.0));
  float ndv = max(dot(N, V), 0.001);
  float fres = pow(max(1.0 - ndv, 1e-4), 3.6);

  float texN = vnoise(vWorld.xz * 2.8 + vWorld.y * 2.1);
  float fineN = vnoise(vWorld.xz * 9.5 + vec2(vWorld.y * 7.2, -vWorld.y * 4.3));
  vec3 albedo = vColor * (0.91 + 0.14 * texN + 0.05 * (fineN - 0.5));

  float lum = dot(vColor, vec3(0.299, 0.587, 0.114));
  float sat = max(vColor.r, max(vColor.g, vColor.b)) - min(vColor.r, min(vColor.g, vColor.b));
  float gloss = clamp(0.20 + (1.0 - smoothstep(0.05, 0.24, lum)) * 0.44 + smoothstep(0.18, 0.55, sat) * 0.24, 0.15, 0.78);
  float bumpAmt = (1.0 - smoothstep(0.45, 0.75, gloss)) * 0.065;
  vec3 microPert = vec3(texN - 0.5, (fineN - 0.5) * 0.6, vnoise(vWorld.yz * 5.2 + vWorld.x * 3.1) - 0.5);
  N = normalize(N + microPert * bumpAmt + vec3(0.0, 1e-5, 0.0));
  ndv = max(dot(N, V), 0.001);
  fres = pow(max(1.0 - ndv, 1e-4), 3.4);

  if (N.y > 0.92 && vWorld.y > 0.005 && vWorld.y < 0.09) {
    vec2 tp = vWorld.xz / 1.6;
    vec2 tf = abs(fract(tp) - 0.5);
    float joint = smoothstep(0.455, 0.5, max(tf.x, tf.y));
    float tileTone = hash21(floor(tp)) * 0.12 - 0.06;
    float pWet = smoothstep(0.56, 0.74, fbm(vWorld.xz * 0.26 + vec2(3.4, 8.1)));
    albedo = (albedo + tileTone) * (1.0 - 0.22 * joint) * mix(1.0, 0.68, pWet);
    gloss = mix(0.26, 0.86, pWet);
  } else {
    albedo *= mix(0.74, 1.0, smoothstep(0.0, 0.72, vWorld.y));
    float splash = smoothstep(0.55, 0.0, vWorld.y) * (1.0 - smoothstep(0.4, 0.85, abs(N.y)));
    gloss = clamp(gloss + splash * 0.26, 0.14, 0.85);
  }
  float specPow = mix(16.0, 88.0, gloss);

  float sunVis = heightSunMask(vWorld);
  float rawNdl = dot(N, uSunDir);
  float sunD = max(rawNdl, 0.0);
  float celSun = smoothstep(-0.04, 0.18, rawNdl) * 0.72 + smoothstep(0.35, 0.65, rawNdl) * 0.34;
  float wrapSun = max(rawNdl * 0.45 + 0.55, 0.0);
  vec3 amb = mix(uGndAmb, uSkyAmb, N.y * 0.5 + 0.5);
  vec3 col = albedo * (amb + uSunCol * (mix(sunD, celSun, 0.36) * sunVis + 0.10 * wrapSun * sunVis));

  vec3 Hsun = normalize(uSunDir + V + vec3(0.0, 1e-5, 0.0));
  col += uSunCol * pow(max(dot(N, Hsun), 1e-4), specPow) * gloss * sunVis * 0.65;
  vec3 R = reflect(-V, N);
  col += evalSkyRefl(R) * fres * gloss * 0.58;

  float backDot = max(dot(-V, uSunDir), 1e-4);
  float rimBack = pow(max(1.0 - ndv, 1e-4), 2.6) * (0.30 + 0.70 * pow(backDot, 2.0));
  col += mix(vec3(0.48, 0.62, 0.98), vec3(1.32, 0.68, 0.36), pow(backDot, 1.6)) * rimBack * 0.36;

  for (int i = 0; i < MAXL; i++) {
    if (i >= uLightCount) break;
    vec3 d = uLightPos[i] - vWorld; float dist = length(d);
    float attT = clamp(1.0 - dist / max(uLightRange[i], 0.1), 0.0, 1.0);
    float att = attT * attT;
    if (att > 0.001) {
      vec3 L = d / max(dist, 0.001);
      float ndl = max(dot(N, L), 0.0);
      col += albedo * uLightCol[i] * (ndl * att * 1.18);
      vec3 H = normalize(L + V + vec3(0.0, 1e-5, 0.0));
      col += uLightCol[i] * pow(max(dot(N, H), 1e-4), specPow) * att * gloss * 0.52;
    }
  }
  col += vEmit * 1.38;
  col = applyFog(col, vWorld);
  fragColor = vec4(col, 1.0);
}
`;

/* ---- water ---- */
const WATER_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uVP;
out vec3 vWorld;
void main(){ vWorld = aPos; gl_Position = uVP * vec4(aPos, 1.0); }
`;
const WATER_FS = `#version 300 es
precision highp float;
in vec3 vWorld; out vec4 fragColor;
uniform sampler2D uRefl;
uniform mat4 uReflVP;
uniform float uReflOn;
uniform float uReflLod;
${GLSL_NOISE}
${GLSL_LIGHTS}

float wave(vec2 p){
  float t = uTime;
  float w = vnoise(vec2(p.x * 0.12, p.y * 0.22) + vec2(t * 0.04, t * 0.03)) * 0.42;
  w += vnoise(vec2(p.x * 0.36, p.y * 0.78) - vec2(t * 0.08, -t * 0.07)) * 0.22;
  w += sin(p.y * 1.15 + p.x * 0.22 + t * 1.15) * 0.085;
  w += sin(p.y * 2.35 - p.x * 0.35 - t * 1.45) * 0.042;
  w += vnoise(vec2(p.x * 1.1, p.y * 2.8) + vec2(t * 0.25, -t * 0.32)) * 0.065;
  return w;
}
void main(){
  vec2 p = vWorld.xz;
  float e = 0.22;
  float h0 = wave(p), hx = wave(p + vec2(e, 0.0)), hz = wave(p + vec2(0.0, e));
  float gust = smoothstep(0.36, 0.66, fbm(p * 0.038 + vec2(uTime * 0.015, uTime * 0.010)));
  float swell = sin(dot(p, vec2(-0.11, 0.06)) - uTime * 0.55) * 0.5 + 0.5;
  vec2 slope = vec2(h0 - hx, h0 - hz) * mix(0.58, 1.35, gust);
  vec3 N = normalize(vec3(slope.x, e * 0.56, slope.y));
  vec3 V = normalize(uCam - vWorld + vec3(0.0, 1e-5, 0.0));
  float ndv = max(dot(N, V), 0.001);
  float fres = clamp(0.06 + 0.94 * pow(max(1.0 - ndv, 1e-4), 3.6), 0.0, 1.0);
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 refl = evalSkyRefl(R);
  float cloudRefl = smoothstep(0.42, 0.78, fbm(R.xz / (R.y + 0.22) * 1.2 + uTime * 0.004));
  vec3 sunAz = normalize(vec3(uSunDir.x, 0.0001, uSunDir.z));
  float rSunAz = pow(max(dot(normalize(vec3(R.x, 0.0001, R.z)), sunAz), 1e-4), 1.8);
  refl = mix(refl, mix(vec3(0.54, 0.30, 0.48), vec3(1.38, 0.68, 0.44), rSunAz), cloudRefl * 0.45);

  if (uReflOn > 0.5) {
    vec4 rc = uReflVP * vec4(vWorld.x, 0.0, vWorld.z, 1.0);
    if (rc.w > 0.05) {
      vec2 ruv = rc.xy / rc.w * 0.5 + 0.5;
      float camDist = length(uCam - vWorld);
      vec2 waveTilt = vec2(N.x * 0.16, N.z * 0.22) / (1.0 + camDist * 0.012);
      ruv += waveTilt + vec2(0.0, vWorld.y < -0.5 ? 0.012 : 0.0);
      if (ruv.x > 0.002 && ruv.x < 0.998 && ruv.y > 0.002 && ruv.y < 0.998) {
        float wLod = mix(0.65, 2.3, gust) + smoothstep(18.0, 220.0, camDist) * 1.2 + uReflLod;
        vec2 st = vec2(0.0, mix(0.008, 0.032, gust));
        vec3 pr = textureLod(uRefl, ruv, wLod).rgb * 0.55
                + textureLod(uRefl, clamp(ruv + st, vec2(0.002), vec2(0.998)), wLod + 0.6).rgb * 0.25
                + textureLod(uRefl, clamp(ruv - st, vec2(0.002), vec2(0.998)), wLod + 0.6).rgb * 0.20;
        pr = pr * (1.0 + pr * 0.85);
        refl = mix(refl, pr, 0.88);
      }
    }
  }

  float depthN = vnoise(p * 0.22 + uTime * 0.04);
  vec3 deep = mix(vec3(0.010, 0.022, 0.052), vec3(0.032, 0.055, 0.108), depthN) * mix(1.0, 0.68, gust);
  vec3 col = mix(deep, refl * 0.98, clamp(0.22 + fres * 0.78, 0.0, 1.0));

  float spark = mix(0.58, 1.0, swell) * mix(1.0, 0.62, gust);
  float rsun = max(dot(R, uSunDir), 1e-4);
  col += (vec3(1.55, 0.86, 0.46) * pow(rsun, 160.0) * 1.35 + vec3(1.18, 0.56, 0.34) * pow(rsun, 18.0) * 0.24) * spark;
  vec3 moonDir = normalize(vec3(0.16, 0.34, 0.92));
  float rmoon = max(dot(R, moonDir), 1e-4);
  col += vec3(0.76, 0.86, 1.18) * pow(rmoon, 85.0) * 0.45 * spark;

  if (vWorld.y < -0.5) {
    float quayDist = max(p.y - 202.0, 0.0);
    float quayAO = mix(0.42, 1.0, smoothstep(0.0, 6.5, quayDist));
    col *= quayAO;
    float shore = exp(-quayDist * 1.15);
    float pierSide = (p.y > 201.5 && p.y < 254.0) ? exp(-min(abs(p.x - 24.0), abs(p.x - 38.0)) * 1.45) : 0.0;
    float foamN = smoothstep(0.35, 0.78, vnoise(p * 1.8 + vec2(uTime * 0.2, -uTime * 0.3)));
    col = mix(col, vec3(0.55, 0.66, 0.78), clamp((shore + pierSide * 0.8) * foamN * 0.36, 0.0, 0.44));
  }

  for (int i = 0; i < MAXL; i++) {
    if (i >= uLightCount) break;
    vec3 d = uLightPos[i] - vWorld; float dist = length(d);
    float attT = clamp(1.0 - dist / max(uLightRange[i] * 1.65, 0.1), 0.0, 1.0);
    float att = attT * attT;
    if (att > 0.002) {
      vec3 H = normalize(d / max(dist, 0.001) + V + vec3(0.0, 1e-5, 0.0));
      col += uLightCol[i] * pow(max(dot(N, H), 1e-4), 80.0) * att * 1.15 * spark;
    }
  }

  col = applyFog(col, vWorld);
  fragColor = vec4(col, 1.0);
}
`;

/* ---- sky (twilight dome + NTE Anomaly Domain fractured eclipse rings & aurora tear) ---- */
const SKY_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main(){ vNdc = aPos; gl_Position = vec4(aPos, 0.0, 1.0); }
`;
const SKY_FS = `#version 300 es
precision highp float;
in vec2 vNdc; out vec4 fragColor;
${GLSL_NOISE}
uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUp; uniform float uTanAspect; uniform float uTanVert;
uniform vec3 uSunDir; uniform float uTime;
uniform vec3 uZen; uniform vec3 uHigh; uniform vec3 uMid; uniform vec3 uHorSun; uniform vec3 uHorAway; uniform vec3 uHaze;
uniform float uDomainAmt;

void main(){
  vec3 d = normalize(uFwd + uRight * vNdc.x * uTanAspect + uUp * vNdc.y * uTanVert);
  float y = d.y;
  vec3 sunAz = normalize(vec3(uSunDir.x, 0.0001, uSunDir.z));
  vec3 dirAz = normalize(vec3(d.x, 0.0001, d.z));
  float az = pow(max(dot(dirAz, sunAz), 1e-4), 2.4);
  float azWide = max(dot(dirAz, sunAz), 0.0);

  vec3 hor = mix(uHorAway, uHorSun, az);
  vec3 mid = mix(uMid, vec3(0.56, 0.25, 0.39), az * 0.65);
  vec3 col = mix(hor, mid, smoothstep(-0.01, 0.16, y));
  col = mix(col, uHigh, smoothstep(0.11, 0.40, y));
  col = mix(col, uZen, smoothstep(0.38, 0.88, y));

  float sd = max(dot(d, uSunDir), 1e-4);
  col += vec3(1.28, 0.54, 0.24) * pow(sd, 5.0) * 0.36;
  col += vec3(1.45, 0.82, 0.46) * pow(sd, 32.0) * 0.45;
  if (y > -0.02 && sd > 0.35) {
    vec3 sunRight = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
    vec3 sunUp = cross(uSunDir, sunRight);
    float rayAng = atan(dot(d - uSunDir, sunUp), dot(d - uSunDir, sunRight) + 1e-5);
    float rays = 0.5 + 0.5 * sin(rayAng * 11.0 + uTime * 0.06) * sin(rayAng * 7.0 - 0.8);
    col += vec3(1.25, 0.66, 0.36) * pow(sd, 4.5) * rays * smoothstep(-0.02, 0.09, y) * 0.14;
  }

  if (y > 0.002) {
    vec2 cpHi = d.xz / (y + 0.26) + uTime * vec2(0.0022, 0.0010);
    float cirrus = fbm(vec2(cpHi.x * 1.4, cpHi.y * 3.2) + 5.1);
    float cMaskHi = smoothstep(0.54, 0.84, cirrus) * smoothstep(0.02, 0.20, y) * (1.0 - smoothstep(0.55, 0.88, y));
    vec3 cColHi = mix(vec3(0.34, 0.24, 0.46), vec3(1.42, 0.72, 0.42), pow(sd, 1.5) * 0.95);
    col = mix(col, cColHi, cMaskHi * 0.38);

    vec2 cp = d.xz / (y + 0.14) + uTime * vec2(0.0042, 0.0018);
    float cl = fbm(cp * 1.05 + 3.0) * 0.64 + fbm(cp * 2.5 - 1.7) * 0.36;
    float clSun = fbm((cp + sunAz.xz * 0.14) * 1.05 + 3.0) * 0.64 + fbm((cp + sunAz.xz * 0.14) * 2.5 - 1.7) * 0.36;
    float cover = smoothstep(0.49, 0.79, cl) * smoothstep(0.005, 0.15, y);
    float rim = clamp((cl - clSun) * 4.0 + 0.48, 0.0, 1.0);
    vec3 cloudShadow = mix(vec3(0.12, 0.09, 0.24), vec3(0.34, 0.18, 0.36), azWide * 0.75);
    vec3 cloudLit = mix(vec3(0.84, 0.38, 0.52), vec3(1.56, 0.74, 0.40), pow(sd, 1.35));
    vec3 ccol = mix(cloudShadow, cloudLit, clamp(rim * (0.38 + 0.82 * pow(sd, 1.15)), 0.0, 1.0));
    float silver = smoothstep(0.45, 0.62, cl) * (1.0 - smoothstep(0.62, 0.78, cl)) * pow(sd, 2.0);
    ccol += vec3(1.62, 0.82, 0.44) * silver * 0.90;
    col = mix(col, ccol, clamp(cover * 0.76, 0.0, 0.84));
  }

  if (y > 0.10) {
    float starMask = smoothstep(0.10, 0.38, y) * (1.0 - 0.72 * pow(sd, 1.8));
    vec2 sp1 = d.xz / (abs(y) + 0.24) * 135.0;
    float h1 = hash21(floor(sp1));
    float s1 = step(0.964, h1) * smoothstep(0.24, 0.04, length(fract(sp1) - 0.5));
    s1 *= (0.58 + 0.42 * sin(uTime * 1.9 + h1 * 95.0));
    vec3 sCol1 = mix(vec3(0.76, 0.88, 1.25), vec3(1.22, 0.96, 0.76), fract(h1 * 37.0));
    vec2 sp2 = d.xz / (abs(y) + 0.22) * 280.0;
    float h2 = hash21(floor(sp2) + 19.7);
    float s2 = step(0.952, h2) * smoothstep(0.28, 0.06, length(fract(sp2) - 0.5)) * 0.55;
    col += (s1 * sCol1 * 1.25 + s2 * vec3(0.75, 0.84, 1.12)) * starMask;
  }

  float disk = smoothstep(0.99905, 0.99955, sd);
  col = mix(col, vec3(2.2, 1.45, 0.88), disk * smoothstep(-0.02, 0.04, d.y));
  vec3 moonDir = normalize(vec3(0.16, 0.34, 0.92));
  float md = max(dot(d, moonDir), 0.0);
  col += vec3(0.55, 0.68, 1.05) * pow(max(md, 1e-4), 140.0) * 0.42;
  col += vec3(0.78, 0.88, 1.25) * pow(max(md, 1e-4), 1100.0) * 0.65;
  float moon = smoothstep(0.99835, 0.99875, md);
  float moonCut = smoothstep(0.99842, 0.99882, dot(d, normalize(moonDir + vec3(-0.016, 0.012, 0.0))));
  col = mix(col, vec3(1.65, 1.72, 1.95), moon * (1.0 - moonCut) * 0.98);

  // Surreal NTE Anomaly Domain sky: fractured crimson-violet eclipse rings & shimmering aurora tear
  float dom = clamp(uDomainAmt, 0.0, 1.0);
  if (dom > 0.005) {
    vec3 domSkyTint = mix(vec3(0.26, 0.04, 0.34), vec3(0.88, 0.14, 0.38), smoothstep(0.45, 0.02, y));
    col = mix(col, col * vec3(0.75, 0.42, 0.92) + domSkyTint * 0.52, dom * 0.68);

    // Fractured crimson-gold Eclipse Void & concentric broken clockwork rings
    vec3 ecDir = normalize(vec3(0.12, 0.42, 0.90));
    vec3 ecR = normalize(cross(vec3(0.0, 1.0, 0.0), ecDir));
    vec3 ecU = cross(ecDir, ecR);
    float ed = acos(clamp(dot(d, ecDir), -1.0, 1.0));
    float eAng = atan(dot(d, ecU), dot(d, ecR) + 1e-5);
    float voidCore = smoothstep(0.105, 0.082, ed);
    col = mix(col, vec3(0.012, 0.004, 0.022), voidCore * dom * 0.96);

    float corona = exp(-abs(ed - 0.104) * 56.0) * (0.72 + 0.28 * sin(eAng * 9.0 + uTime * 1.4));
    float ring1Gap = smoothstep(-0.25, 0.25, sin(eAng * 6.0 - uTime * 0.65) + 0.35 * sin(eAng * 13.0 + uTime * 0.9));
    float ring1 = exp(-abs(ed - 0.168) * 95.0) * (0.35 + 0.65 * ring1Gap);
    float ring2Gap = smoothstep(-0.15, 0.30, sin(eAng * 12.0 + uTime * 0.45));
    float ring2 = exp(-abs(ed - 0.235) * 120.0) * ring2Gap;
    vec3 ecCol = vec3(1.85, 0.28, 0.58) * corona + vec3(1.55, 0.72, 0.34) * ring1 + vec3(0.78, 0.34, 1.65) * ring2;
    col += ecCol * dom;

    // Undulating spectral Aurora Tear across the twilight dome
    if (y > 0.03) {
      float aAz = atan(d.z, d.x + 1e-5);
      float tearCurve = 0.24 + 0.075 * sin(aAz * 3.0 + uTime * 0.35) + 0.035 * sin(aAz * 7.0 - uTime * 0.55);
      float dy = y - tearCurve;
      float ribbon = exp(-dy * dy * 135.0) * smoothstep(0.03, 0.14, y);
      float curtains = fbm(vec2(aAz * 5.5 + uTime * 0.16, y * 12.0 - uTime * 0.25));
      float sharpTear = exp(-abs(dy) * 85.0) * smoothstep(0.35, 0.75, curtains);
      vec3 aurCol = mix(vec3(0.45, 0.92, 1.35), vec3(1.48, 0.24, 0.68), smoothstep(-0.08, 0.10, dy));
      aurCol = mix(aurCol, vec3(0.86, 0.32, 1.55), curtains);
      col += aurCol * (ribbon * curtains * 0.85 + sharpTear * 1.15) * dom;
    }
  }

  float cityGlow = exp(-abs(y - 0.01) * 28.0) * 0.16;
  col += mix(vec3(0.52, 0.30, 0.48), vec3(0.95, 0.52, 0.32), az) * cityGlow;
  col = mix(col, uHaze, smoothstep(0.015, -0.09, y));
  fragColor = vec4(col, 1.0);
}
`;

/* ---- additive volumetric halos & streetlamp light cones ---- */
const ADD_HALO_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec3 iPos;
layout(location=2) in vec3 iColor;
layout(location=3) in vec3 iParam; // x=width/radius, y=height, z=mode(0:orb, 1:down-cone)
uniform mat4 uVP; uniform vec3 uCam; uniform vec3 uCamRight; uniform vec3 uCamUp;
out vec2 vUv; out vec3 vCol; out float vMode; out float vFade;
void main(){
  vec3 toP = iPos - uCam;
  float dist = length(toP);
  vec3 wp;
  if (iParam.z > 0.5) {
    float w = mix(iParam.x * 0.24, iParam.x, 1.0 - (aQuad.y * 0.5 + 0.5));
    float yOff = (aQuad.y * 0.5 - 0.5) * iParam.y;
    wp = iPos + uCamRight * (aQuad.x * w) + vec3(0.0, yOff, 0.0);
    vUv = vec2(aQuad.x, aQuad.y * 0.5 + 0.5);
    vFade = smoothstep(135.0, 22.0, dist) * smoothstep(2.0, 5.5, dist);
  } else {
    float r = iParam.x * (1.0 + clamp(dist * 0.005, 0.0, 1.2));
    wp = iPos + uCamRight * (aQuad.x * r) + uCamUp * (aQuad.y * r);
    vUv = aQuad;
    vFade = smoothstep(240.0, 28.0, dist);
  }
  vCol = iColor; vMode = iParam.z;
  gl_Position = uVP * vec4(wp, 1.0);
}
`;
const ADD_HALO_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vCol; in float vMode; in float vFade;
out vec4 fragColor;
void main(){
  if (vFade < 0.003) discard;
  float a;
  if (vMode > 0.5) {
    float x = abs(vUv.x);
    float vy = clamp(vUv.y, 0.0, 1.0);
    float edge = exp(-x * x * 3.8) * (1.0 - smoothstep(0.62, 1.0, x));
    float vert = pow(max(vy, 1e-4), 1.45) * smoothstep(0.0, 0.22, vy) * smoothstep(1.0, 0.88, vy);
    a = edge * vert * 0.14 * vFade;
  } else {
    float r = length(vUv);
    if (r >= 0.998) discard;
    float core = exp(-r * r * 9.5) * 0.40;
    float aura = pow(max(1.0 - r, 1e-4), 2.6) * 0.15;
    a = (core + aura) * vFade;
  }
  if (a < 0.002) discard;
  fragColor = vec4(vCol * a, a);
}
`;

/* ---- additive transparent helpers ---- */
const ADD_BEAM_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec3 iPos;
layout(location=2) in vec3 iColor;
layout(location=3) in float iActive;
uniform mat4 uVP; uniform vec3 uCamRight;
out vec2 vUv; out vec3 vCol; out float vA;
void main(){
  float w = 2.35 * (0.8 + 0.2 * iActive);
  vec3 wp = iPos + uCamRight * (aQuad.x * w) + vec3(0.0, aQuad.y * 18.5, 0.0);
  gl_Position = uVP * vec4(wp, 1.0);
  vUv = vec2(aQuad.x + 0.5, aQuad.y); vCol = iColor; vA = iActive;
}
`;
const ADD_BEAM_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vCol; in float vA;
out vec4 fragColor;
uniform float uTime;
void main(){
  float x = vUv.x * 2.0 - 1.0;
  float ax = abs(x);
  float core = exp(-ax * ax * 10.0);
  float veil = exp(-ax * ax * 2.6) * 0.28;
  float helix = exp(-pow(x - 0.28 * sin(vUv.y * 12.0 - uTime * 2.4), 2.0) * 32.0) * 0.45;
  float fall = pow(max(1.0 - clamp(vUv.y, 0.0, 1.0), 1e-4), 1.45) * smoothstep(0.0, 0.04, vUv.y);
  float pulse = 0.76 + 0.24 * sin(uTime * 2.1 - vUv.y * 8.0);
  float a = (core * 0.72 + veil + helix) * fall * clamp(vA, 0.0, 1.0) * pulse;
  if (a < 0.002) discard;
  fragColor = vec4(vCol * a * 1.15, a);
}
`;
const ADD_RING_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec3 iPos;
layout(location=2) in vec3 iColor;
layout(location=3) in float iActive;
uniform mat4 uVP;
out vec2 vUv; out vec3 vCol; out float vA;
void main(){
  vec3 wp = vec3(iPos.x + aQuad.x * 3.3, iPos.y, iPos.z + aQuad.y * 3.3);
  gl_Position = uVP * vec4(wp, 1.0);
  vUv = aQuad; vCol = iColor; vA = iActive;
}
`;
const ADD_RING_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vCol; in float vA;
out vec4 fragColor;
uniform float uTime;
void main(){
  float r = length(vUv);
  float ang = atan(vUv.y, vUv.x);
  float ring = smoothstep(0.84, 0.875, r) * (1.0 - smoothstep(0.925, 0.96, r));
  float innerRing = smoothstep(0.52, 0.545, r) * (1.0 - smoothstep(0.565, 0.59, r)) * (0.55 + 0.45 * sin(ang * 8.0 + uTime * 0.9));
  float glow = exp(-r * r * 2.8) * 0.22;
  float pr = fract(uTime * 0.34);
  float waveR = 0.24 + 0.72 * pr;
  float pulse = smoothstep(0.042, 0.0, abs(r - waveR)) * (1.0 - pr) * 0.65;
  float a = clamp((ring * 0.56 + innerRing * 0.32 + glow * 0.7 + pulse * 0.65) * clamp(vA, 0.0, 1.0), 0.0, 1.0);
  if (a < 0.002) discard;
  fragColor = vec4(vCol * a * 1.25, a);
}
`;
const ADD_SHARD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec3 iPos;
layout(location=2) in vec3 iColor;
layout(location=3) in float iSeed;
layout(location=4) in float iActive;
uniform mat4 uVP; uniform vec3 uCamRight; uniform vec3 uCamUp; uniform float uTime;
out vec2 vUv; out vec3 vCol; out float vSeed; out float vA;
void main(){
  vec3 center = iPos + vec3(0.0, 0.14 * sin(uTime * 1.8 + iSeed * 17.0), 0.0);
  vec3 wp = center + uCamRight * (aQuad.x * 0.76) + uCamUp * (aQuad.y * 0.76);
  gl_Position = uVP * vec4(wp, 1.0);
  vUv = aQuad * 2.0; vCol = iColor; vSeed = iSeed; vA = iActive;
}
`;
const ADD_SHARD_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vCol; in float vSeed; in float vA;
out vec4 fragColor;
uniform float uTime;
void main(){
  vec2 p = vUv;
  float r = length(p);
  float dia = abs(p.x) + abs(p.y);
  float core = smoothstep(0.62, 0.18, dia);
  float starH = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.2);
  float starV = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.2);
  float aura = exp(-r * r * 2.6) * 0.38;
  float tw = 0.76 + 0.24 * sin(uTime * 3.4 + vSeed * 40.0);
  float a = clamp((core * 0.95 + (starH + starV) * 0.55 + aura) * tw * vA, 0.0, 1.4);
  if (a < 0.002) discard;
  vec3 c = mix(vCol, vec3(1.4, 1.35, 1.15), core * 0.65);
  fragColor = vec4(c * a * 1.35, min(a, 1.0));
}
`;
const ADD_MOTE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aSeed;
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime;
out float vB; out float vHue;
void main(){
  float driftX = sin(uTime * 0.35 + aSeed.w * 20.0) * 0.9;
  float driftY = cos(uTime * 0.42 + aSeed.x * 15.0) * 0.55;
  vec3 base = uCam + vec3(
    (fract(aSeed.x + uTime * 0.010) - 0.5) * 40.0 + driftX,
    (fract(aSeed.y + uTime * 0.015) - 0.32) * 16.0 + 0.7 + driftY,
    (fract(aSeed.z + uTime * 0.012) - 0.5) * 40.0);
  vec4 clip = uVP * vec4(base, 1.0);
  gl_Position = clip;
  float dist = length(base - uCam);
  gl_PointSize = clamp(115.0 / max(dist, 1.0), 1.2, 5.5) * (0.55 + aSeed.w * 0.85);
  vB = (0.38 + 0.62 * aSeed.w) * (0.55 + 0.45 * sin(uTime * 1.1 + aSeed.w * 37.0)) * smoothstep(24.0, 4.0, dist);
  vHue = aSeed.w;
}
`;
const ADD_MOTE_FS = `#version 300 es
precision highp float;
in float vB; in float vHue; out vec4 fragColor;
uniform float uTime;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float bokeh = smoothstep(0.5, 0.08, r) * 0.72 + exp(-r * r * 28.0) * 0.65;
  float a = bokeh * vB * 0.62;
  vec3 col = mix(vec3(1.25, 0.78, 0.42), vec3(0.56, 0.92, 1.25), step(0.72, vHue));
  col = mix(col, vec3(1.20, 0.56, 0.78), step(0.90, vHue));
  fragColor = vec4(col * a, a);
}
`;
const SIGN_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec3 aColor;
uniform mat4 uVP;
out vec2 vUv; out vec3 vColor; out vec3 vWorld;
void main(){ vUv = aUV; vColor = aColor; vWorld = aPos; gl_Position = uVP * vec4(aPos, 1.0); }
`;
const SIGN_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vColor; in vec3 vWorld; out vec4 fragColor;
uniform sampler2D uAtlas; uniform vec3 uCam; uniform float uTime; uniform float uFogDensity;
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
void main(){
  vec4 t = texture(uAtlas, vUv);
  float a = t.a;
  if (a < 0.003) discard;
  float h = hash11(dot(floor(vWorld.xz * 0.75 + vWorld.y), vec2(12.9898, 4.1414)) + vColor.r * 17.0);
  float flick = 0.88 + 0.12 * step(0.06, fract(sin(floor(uTime * 8.0) + h * 57.0) * 43758.5453));
  vec3 tubeCol = mix(vColor * 1.32, mix(vColor, vec3(1.58, 1.50, 1.38), 0.65), smoothstep(0.58, 0.94, a));
  vec3 col = tubeCol * pow(max(a, 1e-4), 0.90) * flick;
  float d = length(vWorld - uCam);
  col *= mix(0.28, 1.0, exp(-d * uFogDensity * 0.72));
  fragColor = vec4(col, a);
}
`;
const SHADOW_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec3 iPos;
layout(location=2) in float iSize;
uniform mat4 uVP;
out vec2 vUv;
void main(){
  vec3 wp = vec3(iPos.x + aQuad.x * iSize, 0.062, iPos.z + aQuad.y * iSize * 1.25);
  gl_Position = uVP * vec4(wp, 1.0); vUv = aQuad;
}
`;
const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
void main(){
  float r = length(vUv);
  float a = smoothstep(1.0, 0.0, r) * smoothstep(1.0, 0.45, r);
  fragColor = vec4(0.015, 0.018, 0.035, a * 0.52);
}
`;

/* ---- 3D skyscraper holographic / LED keyart billboards ---- */
const BILLBOARD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec3 aColor;
uniform mat4 uVP;
out vec2 vUv; out vec3 vTint; out vec3 vWorld;
void main(){ vUv = aUV; vTint = aColor; vWorld = aPos; gl_Position = uVP * vec4(aPos, 1.0); }
`;
const BILLBOARD_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vTint; in vec3 vWorld; out vec4 fragColor;
uniform sampler2D uAtlas; uniform vec3 uCam; uniform float uTime; uniform float uFogDensity;
void main(){
  vec4 t = texture(uAtlas, vUv);
  float scan = 0.93 + 0.07 * sin(vUv.y * 420.0 - uTime * 4.5);
  float sweep = smoothstep(0.12, 0.0, abs(fract(vUv.x * 0.6 - vUv.y * 0.35 - uTime * 0.22) - 0.5)) * 0.16;
  vec3 col = (t.rgb * vTint * 1.28 + sweep * vTint) * scan;
  float d = length(vWorld - uCam);
  col *= mix(0.25, 1.0, exp(-d * uFogDensity * 0.68));
  fragColor = vec4(col, 1.0);
}
`;

/* ---- stateless GPU weather rain streaks ---- */
const ADD_RAIN_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec4 aSeed;
uniform mat4 uVP; uniform vec3 uCam; uniform vec3 uCamRight; uniform float uTime; uniform float uRain;
out vec2 vUv; out float vAlpha;
void main(){
  float box = 38.0;
  float fallSpeed = 24.0 + aSeed.w * 10.0;
  vec3 rel = vec3(
    fract(aSeed.x + (uTime * 0.04) - uCam.x / box) - 0.5,
    fract(aSeed.y - (uTime * fallSpeed) / 22.0 - uCam.y / 22.0) - 0.35,
    fract(aSeed.z + (uTime * 0.03) - uCam.z / box) - 0.5
  ) * vec3(box, 22.0, box);
  vec3 center = uCam + rel;
  float len = (0.65 + aSeed.w * 0.55) * clamp(uRain, 0.0, 1.0);
  float wid = 0.020;
  vec3 windAxis = normalize(vec3(0.12, 1.0, 0.06));
  vec3 wp = center + uCamRight * (aQuad.x * wid) + windAxis * (aQuad.y * len);
  gl_Position = uVP * vec4(wp, 1.0);
  vUv = aQuad;
  float dist = length(rel);
  vAlpha = uRain * smoothstep(21.0, 4.0, dist) * smoothstep(0.8, 2.4, dist) * (0.20 + 0.16 * aSeed.w) * step(0.05, center.y);
}
`;
const ADD_RAIN_FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vAlpha; out vec4 fragColor;
void main(){
  if (vAlpha < 0.003) discard;
  float a = (1.0 - abs(vUv.x)) * (1.0 - smoothstep(0.3, 1.0, abs(vUv.y))) * vAlpha;
  if (a < 0.002) discard;
  fragColor = vec4(vec3(0.62, 0.76, 1.05) * a, a);
}
`;

/* ---- instanced VFX: 0:orb/smoke, 1:crescent slash/parry ring, 2:bolt/laser/grapple/nitro, 3:race/portal arch, 4:chopper searchlight/boss orbital pillar ---- */
const ADD_FX_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec3 iPos;
layout(location=2) in vec3 iCol;
layout(location=3) in vec4 iParam; // x=size, y=mode(0..4), z=yaw, w=alpha
uniform mat4 uVP; uniform vec3 uCamRight; uniform vec3 uCamUp;
out vec2 vUv; out vec3 vCol; out float vMode; out float vA;
void main(){
  float sz = iParam.x, mode = iParam.y, yaw = iParam.z;
  float cy = cos(yaw), sy = sin(yaw);
  vec3 wp;
  if (mode > 0.5 && mode < 1.5) {
    // Mode 1: Horizontal shockwave / anime crescent katana slash / golden parry ring
    vec3 fx = vec3(cy, 0.0, -sy), fz = vec3(sy, 0.0, cy);
    wp = iPos + fx * (aQuad.x * sz) + fz * (aQuad.y * sz);
  } else if (mode >= 1.5 && mode < 2.5) {
    // Mode 2: Directional stretched plasma bolt / laser / grapple tether / nitro flame
    vec3 fwd = vec3(-sy, 0.0, -cy);
    vec3 camFwd = cross(uCamRight, uCamUp);
    vec3 side = cross(fwd, camFwd);
    float sl = length(side);
    side = sl > 0.08 ? (side / sl) : uCamRight;
    wp = iPos + side * (aQuad.x * sz * 0.32) + fwd * (aQuad.y * sz * 1.75);
  } else if (mode >= 2.5 && mode < 3.5) {
    // Mode 3: Vertical holographic street-race checkpoint / stunt / portal arch
    vec3 right = vec3(cy, 0.0, -sy);
    wp = iPos + right * (aQuad.x * sz) + vec3(0.0, (aQuad.y * 0.5 + 0.5) * sz * 1.15, 0.0);
  } else if (mode >= 3.5) {
    // Mode 4: Tall volumetric 5-star police chopper searchlight cone / Boss orbital laser pillar
    float tY = aQuad.y * 0.5 + 0.5; // 0 at ground, 1 at apex
    float w = mix(sz * 1.18, sz * 0.22, tY);
    float h = max(sz * 4.8, 22.0);
    wp = iPos + uCamRight * (aQuad.x * w) + vec3(0.0, tY * h, 0.0);
  } else {
    // Mode 0: Camera-facing orb / smoke / spark
    wp = iPos + uCamRight * (aQuad.x * sz) + uCamUp * (aQuad.y * sz);
  }
  vUv = aQuad; vCol = iCol; vMode = mode; vA = iParam.w;
  gl_Position = uVP * vec4(wp, 1.0);
}
`;
const ADD_FX_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vCol; in float vMode; in float vA;
uniform float uTime;
out vec4 fragColor;
void main(){
  if (vA <= 0.002) discard;
  float a = 0.0;
  vec3 c = vCol;
  float r = length(vUv);
  if (vMode > 0.5 && vMode < 1.5) {
    // Mode 1: Crescent anime katana slash / shockwave / parry ring
    float ring = smoothstep(0.58, 0.80, r) * (1.0 - smoothstep(0.88, 1.0, r));
    float arc = smoothstep(-0.35, 0.55, vUv.y);
    float core = smoothstep(0.76, 0.84, r) * (1.0 - smoothstep(0.86, 0.94, r)) * arc;
    a = (ring * (0.45 + 0.55 * arc) + core * 0.9) * vA;
    c = mix(vCol, vec3(1.5, 1.45, 1.4), core * 0.65);
  } else if (vMode >= 1.5 && vMode < 2.5) {
    // Mode 2: Plasma bolt / laser / grapple tether / nitro exhaust flame
    float body = exp(-vUv.x * vUv.x * 8.5) * (1.0 - smoothstep(0.15, 1.0, abs(vUv.y)));
    float hotCore = exp(-vUv.x * vUv.x * 26.0) * (1.0 - smoothstep(0.30, 1.0, abs(vUv.y)));
    a = (body + hotCore * 0.45) * vA * 1.15;
    c = mix(vCol, vec3(1.55, 1.52, 1.48), clamp(hotCore * 0.75 + body * 0.35, 0.0, 1.0));
  } else if (vMode >= 2.5 && vMode < 3.5) {
    // Mode 3: Holographic race checkpoint / stunt / portal arch
    vec2 p = vec2(vUv.x, vUv.y * 0.85 + 0.15);
    float ar = length(p);
    float band = smoothstep(0.78, 0.84, ar) * (1.0 - smoothstep(0.92, 0.98, ar)) * step(-0.2, vUv.y);
    float dash = 0.65 + 0.35 * sin(atan(p.y, p.x + 1e-5) * 14.0 - uTime * 5.0);
    a = band * dash * vA;
    c = mix(vCol, vec3(1.4, 1.4, 1.5), band * 0.4);
  } else if (vMode >= 3.5) {
    // Mode 4: Tall volumetric chopper searchlight cone / Boss orbital laser pillar
    float tY = clamp(vUv.y * 0.5 + 0.5, 0.0, 1.0);
    float ax = abs(vUv.x);
    float coneEdge = exp(-ax * ax * 3.6) * (1.0 - smoothstep(0.65, 1.0, ax));
    float innerCore = exp(-ax * ax * 20.0) * 0.55;
    float scan = 0.84 + 0.16 * sin(tY * 28.0 - uTime * 7.5);
    float groundPool = 1.0 + 0.72 * exp(-tY * 7.0);
    float vertMask = smoothstep(0.0, 0.04, tY) * smoothstep(1.0, 0.76, tY);
    a = (coneEdge * 0.44 + innerCore * 0.52) * scan * groundPool * vertMask * vA;
    c = mix(vCol, vec3(1.55, 1.52, 1.62), clamp(innerCore * 0.75, 0.0, 1.0));
  } else {
    // Mode 0: Soft glowing orb / smoke / spark
    if (r >= 1.0) discard;
    a = pow(max(1.0 - r, 1e-4), 2.1) * vA;
    c = mix(vCol, vec3(1.35), exp(-r * r * 9.0) * 0.45);
  }
  if (a < 0.002) discard;
  fragColor = vec4(c * a, min(a, 1.0));
}
`;

/* ---- fullscreen post (Karis pyramid bloom + anamorphic streak + ACES/AgX hybrid + Domain FX + FXAA & unsharp mask) ---- */
const FS_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;
const POST_DOWN_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst; uniform float uThreshold;
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 safeSample(vec2 o){
  vec3 c = texture(uTex, vUv + o * uTexel).rgb;
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  c = clamp(c, vec3(0.0), vec3(16.0));
  if (uFirst > 0.5) {
    float br = max(c.r, max(c.g, c.b));
    float knee = 0.35;
    float soft = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
    soft = soft * soft / (4.0 * knee + 1e-4);
    float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
    c *= clamp(contrib, 0.0, 2.5);
  }
  return c;
}
float kw(vec3 c){ return 1.0 / (1.0 + luma(c) * 0.12); }
void main(){
  vec3 a = safeSample(vec2(-2.0, 2.0)), b = safeSample(vec2(0.0, 2.0)), c = safeSample(vec2(2.0, 2.0));
  vec3 d = safeSample(vec2(-2.0, 0.0)), e = safeSample(vec2(0.0, 0.0)), f = safeSample(vec2(2.0, 0.0));
  vec3 g = safeSample(vec2(-2.0, -2.0)), h = safeSample(vec2(0.0, -2.0)), i = safeSample(vec2(2.0, -2.0));
  vec3 j = safeSample(vec2(-1.0, 1.0)), k = safeSample(vec2(1.0, 1.0)), l = safeSample(vec2(-1.0, -1.0)), m = safeSample(vec2(1.0, -1.0));
  vec3 col;
  if (uFirst > 0.5) {
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = kw(g0) * 0.125, w1 = kw(g1) * 0.125, w2 = kw(g2) * 0.125, w3 = kw(g3) * 0.125, w4 = kw(g4) * 0.5;
    col = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / max(w0 + w1 + w2 + w3 + w4, 1e-4);
  } else {
    col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  fragColor = vec4(col, 1.0);
}
`;
const POST_UP_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uLow; uniform sampler2D uHigh; uniform vec2 uTexel; uniform float uMix;
void main(){
  vec2 o = uTexel;
  vec3 t = texture(uLow, vUv).rgb * 4.0;
  t += (texture(uLow, vUv + vec2(o.x, 0.0)).rgb + texture(uLow, vUv - vec2(o.x, 0.0)).rgb + texture(uLow, vUv + vec2(0.0, o.y)).rgb + texture(uLow, vUv - vec2(0.0, o.y)).rgb) * 2.0;
  t += texture(uLow, vUv + o).rgb + texture(uLow, vUv - o).rgb + texture(uLow, vUv + vec2(o.x, -o.y)).rgb + texture(uLow, vUv + vec2(-o.x, o.y)).rgb;
  t *= 1.0 / 16.0;
  fragColor = vec4(mix(texture(uHigh, vUv).rgb, t, uMix), 1.0);
}
`;
const POST_STREAK_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uTex; uniform vec2 uDir; uniform float uThreshold;
void main(){
  vec3 acc = vec3(0.0); float ws = 0.0;
  for (int i = -6; i <= 6; i++) {
    float x = float(i);
    float w = exp(-x * x / 16.0);
    vec3 c = texture(uTex, vUv + uDir * x).rgb;
    if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
    c = max(c - vec3(uThreshold), vec3(0.0));
    acc += c * w; ws += w;
  }
  fragColor = vec4(acc / max(ws, 1e-4), 1.0);
}
`;
const POST_COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uScene; uniform sampler2D uBloom; uniform sampler2D uStreak;
uniform float uBloomStr; uniform float uStreakStr;
uniform float uSpeedFx; uniform float uResonanceFx; uniform vec3 uResonanceCol; uniform float uDomainFx;
const mat3 REC2020_TO_SRGB = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
const mat3 SRGB_TO_REC2020 = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
vec3 agxContrast(vec3 x){ vec3 x2 = x * x; vec3 x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; }
vec3 agxTone(vec3 color){
  const mat3 inset = mat3(vec3(0.856627, 0.137319, 0.111898), vec3(0.095121, 0.761242, 0.076799), vec3(0.048252, 0.101439, 0.811302));
  const mat3 outset = mat3(vec3(1.127101, -0.141330, -0.141330), vec3(-0.110607, 1.157824, -0.110607), vec3(-0.016494, -0.016494, 1.251936));
  const float minEv = -12.47393, maxEv = 4.026069;
  color = max(inset * (SRGB_TO_REC2020 * max(color, vec3(0.0))), vec3(1e-6));
  color = clamp((log2(color) - minEv) / (maxEv - minEv), 0.0, 1.0);
  color = clamp(agxContrast(color), 0.0, 1.0);
  float l = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = pow(max(color, vec3(1e-4)), vec3(1.14));
  color = l + (color - l) * 1.18;
  color = outset * color;
  color = pow(max(color, vec3(1e-4)), vec3(2.2));
  return clamp(REC2020_TO_SRGB * color, 0.0, 1.0);
}
vec3 acesTone(vec3 x){
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}
void main(){
  vec2 uv = vUv; vec2 d = uv - 0.5;
  float domFx = clamp(uDomainFx, 0.0, 1.0);
  float ca = dot(d, d) * (0.0038 + uSpeedFx * 0.014 + uResonanceFx * 0.010 + domFx * 0.012);
  vec3 col;
  col.r = texture(uScene, uv + d * ca).r;
  col.g = texture(uScene, uv).g;
  col.b = texture(uScene, uv - d * ca).b;
  if (any(isnan(col)) || any(isinf(col))) col = vec3(0.0);
  vec3 b = texture(uBloom, uv).rgb;
  vec3 st = texture(uStreak, uv).rgb;
  if (any(isnan(b)) || any(isinf(b))) b = vec3(0.0);
  if (any(isnan(st)) || any(isinf(st))) st = vec3(0.0);
  col = max(col, vec3(0.0)) + max(b, vec3(0.0)) * uBloomStr + max(st, vec3(0.0)) * vec3(0.76, 0.84, 1.15) * uStreakStr;

  vec3 exposed = col * 1.16;
  col = mix(acesTone(exposed), agxTone(exposed), 0.34);

  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 shadowTint = vec3(0.93, 0.96, 1.07);
  vec3 highTint = vec3(1.05, 1.00, 0.94);
  col *= mix(shadowTint, highTint, smoothstep(0.08, 0.72, lum));
  if (domFx > 0.005) {
    col = mix(col, col * vec3(1.08, 0.86, 1.14), domFx * 0.45);
  }
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);
  col = max(col, vec3(0.011, 0.013, 0.024) * (1.0 - lum));
  lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, 1.10);

  float r = length(d);
  col *= 1.0 - smoothstep(0.36, 0.86, r) * (0.32 + uSpeedFx * 0.14 + domFx * 0.10);
  if (uResonanceFx > 0.005) {
    col += uResonanceCol * smoothstep(0.28, 0.78, r) * uResonanceFx * 0.42;
  }
  if (domFx > 0.005) {
    col += vec3(0.95, 0.18, 0.56) * smoothstep(0.34, 0.84, r) * domFx * 0.32;
  }
  col = clamp(col, 0.0, 1.0);
  fragColor = vec4(col, dot(col, vec3(0.299, 0.587, 0.114)));
}
`;
const POST_FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uTime; uniform float uSharpen;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec4 M = texture(uTex, vUv);
  vec3 col = M.rgb;
  vec4 NW = texture(uTex, vUv + vec2(-1.0, -1.0) * uTexel), NE = texture(uTex, vUv + vec2(1.0, -1.0) * uTexel);
  vec4 SW = texture(uTex, vUv + vec2(-1.0, 1.0) * uTexel), SE = texture(uTex, vUv + vec2(1.0, 1.0) * uTexel);
  float lMin = min(M.a, min(min(NW.a, NE.a), min(SW.a, SE.a)));
  float lMax = max(M.a, max(max(NW.a, NE.a), max(SW.a, SE.a)));
  float contrast = lMax - lMin;
  if (contrast > max(0.0312, lMax * 0.10)) {
    vec2 dir = vec2(-((NW.a + NE.a) - (SW.a + SE.a)), (NW.a + SW.a) - (NE.a + SE.a));
    float dirReduce = max((NW.a + NE.a + SW.a + SE.a) * 0.03125, 0.0078125);
    float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uTexel;
    vec4 A = 0.5 * (texture(uTex, vUv + dir * (1.0 / 3.0 - 0.5)) + texture(uTex, vUv + dir * (2.0 / 3.0 - 0.5)));
    vec4 B = A * 0.5 + 0.25 * (texture(uTex, vUv - dir * 0.5) + texture(uTex, vUv + dir * 0.5));
    col = (B.a < lMin || B.a > lMax) ? A.rgb : B.rgb;
  }
  vec3 blur = (NW.rgb + NE.rgb + SW.rgb + SE.rgb) * 0.25;
  col += (M.rgb - blur) * uSharpen * (1.0 - smoothstep(0.04, 0.22, contrast));
  vec2 seed = gl_FragCoord.xy + fract(uTime * vec2(7.31, 3.17)) * vec2(311.7, 173.3);
  float g = hash12(seed) + hash12(seed + 57.3) - 1.0;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col += g * 0.016 * mix(1.0, 0.30, smoothstep(0.25, 0.9, l)) * (0.35 + 0.65 * smoothstep(0.0, 0.08, l));
  col += (hash12(gl_FragCoord.xy * 1.37 + 11.0) + hash12(gl_FragCoord.xy * 0.71 + 3.0) - 1.0) / 255.0;
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(type, src, label) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s) || '';
    throw new Error('Shader compile failed [' + label + ']\n' + log + '\n' + src.split('\n').slice(0, 24).join('\n'));
  }
  return s;
}
function makeProgram(vsSrc, fsSrc, label) {
  const vs = compileShader(gl.VERTEX_SHADER, vsSrc, label + '.vs');
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc, label + '.fs');
  const p = gl.createProgram();
  gl.attachShader(p, vs); gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('Program link failed [' + label + ']\n' + (gl.getProgramInfoLog(p) || ''));
  }
  const cache = new Map();
  return {
    p, name: label,
    u(name) {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
      return cache.get(name);
    }
  };
}
function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('这个浏览器没有可用的 WebGL2。请使用新版 Chrome、Edge、Firefox 或 Safari，并确认已开启硬件加速。');
  hdrEnabled = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  glDebugInfo = (() => { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'WebGL2'; } catch (e) { return 'WebGL2'; } })();
  P.ground = makeProgram(GROUND_VS, GROUND_FS, 'ground');
  P.building = makeProgram(BUILDING_VS, BUILDING_FS, 'building');
  P.lit = makeProgram(LIT_VS, LIT_FS, 'lit');
  P.litInst = makeProgram(LIT_INST_VS, LIT_FS, 'litInst');
  P.water = makeProgram(WATER_VS, WATER_FS, 'water');
  P.sky = makeProgram(SKY_VS, SKY_FS, 'sky');
  P.halo = makeProgram(ADD_HALO_VS, ADD_HALO_FS, 'halo');
  P.beam = makeProgram(ADD_BEAM_VS, ADD_BEAM_FS, 'beam');
  P.ring = makeProgram(ADD_RING_VS, ADD_RING_FS, 'ring');
  P.shard = makeProgram(ADD_SHARD_VS, ADD_SHARD_FS, 'shard');
  P.mote = makeProgram(ADD_MOTE_VS, ADD_MOTE_FS, 'mote');
  P.sign = makeProgram(SIGN_VS, SIGN_FS, 'sign');
  P.billboard = makeProgram(BILLBOARD_VS, BILLBOARD_FS, 'billboard');
  P.rain = makeProgram(ADD_RAIN_VS, ADD_RAIN_FS, 'rain');
  P.fx = makeProgram(ADD_FX_VS, ADD_FX_FS, 'fx');
  P.shadow = makeProgram(SHADOW_VS, SHADOW_FS, 'shadow');
  P.down = makeProgram(FS_VS, POST_DOWN_FS, 'down');
  P.up = makeProgram(FS_VS, POST_UP_FS, 'up');
  P.streak = makeProgram(FS_VS, POST_STREAK_FS, 'streak');
  P.composite = makeProgram(FS_VS, POST_COMPOSITE_FS, 'composite');
  P.final = makeProgram(FS_VS, POST_FINAL_FS, 'final');
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  gl.disable(gl.CULL_FACE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
}

/* ---- fullscreen tri + render targets ---- */
let fsVAO = null;
function initFullscreen() {
  fsVAO = gl.createVertexArray();
  gl.bindVertexArray(fsVAO);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
}
function makeTarget(w, h, useHDR = false) {
  w = Math.max(1, w | 0); h = Math.max(1, h | 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const intFmt = useHDR ? gl.RGBA16F : gl.RGBA8;
  const type = useHDR ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  gl.texImage2D(gl.TEXTURE_2D, 0, intFmt, w, h, 0, gl.RGBA, type, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { fbo, tex, w, h, hdr: useHDR };
}
function deleteTarget(t) {
  if (!t) return;
  if (t.fbo) gl.deleteFramebuffer(t.fbo);
  if (t.tex) gl.deleteTexture(t.tex);
  if (t.rb) gl.deleteRenderbuffer(t.rb);
  if (t.rbDepth) gl.deleteRenderbuffer(t.rbDepth);
}
function checkFbo(label) {
  const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer incomplete: ' + label + ' (' + s + ')');
}
function disposeTargets() {
  for (const k of Object.keys(TARGETS)) { deleteTarget(TARGETS[k]); delete TARGETS[k]; }
}
function rebuildTargets() {
  if (!gl) return;
  disposeTargets();
  const w = canvas.width, h = canvas.height;
  let useHDR = hdrEnabled;
  if (useHDR) {
    TARGETS.scene = makeTarget(w, h, true);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      deleteTarget(TARGETS.scene);
      useHDR = false; hdrEnabled = false;
      TARGETS.scene = makeTarget(w, h, false);
    }
  } else {
    TARGETS.scene = makeTarget(w, h, false);
  }
  checkFbo('scene');
  samples = 0;
  const wantSamples = G.profile.msaa;
  const colorFmt = useHDR ? gl.RGBA16F : gl.RGBA8;
  if (wantSamples > 1) {
    try {
      const maxS = gl.getParameter(gl.MAX_SAMPLES);
      const ns = Math.min(wantSamples, maxS);
      if (ns > 1) {
        const col = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, col);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, colorFmt, w, h);
        const dep = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, dep);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.DEPTH_COMPONENT24, w, h);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
          TARGETS.msaa = { fbo, rb: col, rbDepth: dep, w, h };
          samples = ns;
        } else {
          gl.deleteFramebuffer(fbo); gl.deleteRenderbuffer(col); gl.deleteRenderbuffer(dep);
        }
      }
    } catch (e) { samples = 0; }
  }
  if (!samples) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, TARGETS.scene.fbo);
    const dep = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, dep);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
    TARGETS.scene.rbDepth = dep;
    checkFbo('scene+depth');
  }
  const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
  TARGETS.refl = makeTarget(hw, hh, false);
  gl.bindTexture(gl.TEXTURE_2D, TARGETS.refl.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, TARGETS.refl.fbo);
  const rDep = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, rDep);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, hw, hh);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rDep);
  TARGETS.refl.rbDepth = rDep;
  checkFbo('refl');
  let bw = hw, bh = hh;
  for (let i = 0; i < 4; i++) {
    TARGETS['down' + i] = makeTarget(bw, bh, useHDR);
    if (i < 3) TARGETS['up' + i] = makeTarget(bw, bh, useHDR);
    bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1);
  }
  const sw = Math.max(2, w >> 2), sh = Math.max(2, h >> 2);
  TARGETS.streakA = makeTarget(sw, sh, useHDR);
  TARGETS.streakB = makeTarget(sw, sh, useHDR);
  TARGETS.ldr = makeTarget(w, h, false);
  checkFbo('post');
}
