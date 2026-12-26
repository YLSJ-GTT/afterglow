/* ==========================================================================
   9. GAME STATE, SETTINGS, SAVE V3, WEATHER, TYCOON ECONOMY & NAVIGATION
   ========================================================================== */
const isTouch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const keys = new Set();

const G = {
  mode: 'boot', time: 0, started: false, showPlayer: false,
  qualityName: 'auto', profile: resolveQuality('auto'),
  settings: Object.assign({}, DEFAULT_SETTINGS),
  player: {
    x: SPAWN.x, y: 0, z: SPAWN.z, vx: 0, vz: 0, vy: 0, face: SPAWN.yaw,
    grounded: true, flying: false, lastSpaceAt: 0, speed: 0, phase: 0, stepIndex: 0,
    coyoteT: 0, jumpBufT: 0, airJumps: 1, hp: 100, maxHp: 100,
    wallRunning: false, wallNormal: [0, 0], wallTopY: 0, wallKickCd: 0, wallStepT: 0,
    wallPhase: 0, wallMoveBlend: 0, wallMoveAngle: 0,
    grapple: null, grappleCd: 0, plunging: false, plungeStartY: 0
  },
  chr: { bob: 0, legL: 0, legR: 0, armL: 0, armR: 0, swing: 0 },
  cam: { yaw: SPAWN.yaw, pitch: SPAWN.pitch, curDist: 5.4, roll: 0, landDip: 0, landVel: 0, shake: 0, manualT: 0 },
  camera: { eye: [70, 70, 140], target: [-8, 50, -6], fov: 52 },
  titleT: 0, cameraBlend: null,

  // NTE × GTA Progression, Squad, Garage, Tuning, Tycoon & World State
  money: 1200,
  activeHero: 'zero',
  ownedCars: new Set(['sedan', 'sport']),
  defaultCar: 'sport',
  carPaintIdx: 0,
  carGlowIdx: 0,
  tuning: { engine: 0, drift: 0, nitro: 0 },
  ownedDiscs: new Set(['chronos']),
  equippedDisc: 'chronos',
  businesses: { cafe_biz: 1, garage_biz: 0, club_biz: 0, tram_biz: 0 },
  penthouseOwned: false,
  tycoonTimer: 0,
  clearedAnoms: new Set(),
  bossCleared: 0,
  rooftops: new Set(),
  stuntsDone: new Set(),
  weather: 'afterglow',
  radioIdx: 2, // 0:OFF, 1:Lo-Fi, 2:Synthwave, 3:Phonk
  driving: null,
  ridingTram: null,
  ridingBalloon: null,
  ridingGondola: null,
  pilotingHeli: null,
  lockTarget: null,
  grappleCandidate: null,
  heat: 0, heatLoseT: 0,
  prison: { jailed: false, breakingOut: false, gateOpen: true, quotaDone: 0, quotaReq: 3, activeStation: 0, workCd: 0, transformerHp: 120 },
  buildingDamage: 0, buildingWarned: false,
  chaosCombo: 0, chaosTimer: 0,

  // Combat 2.0 (Hitstop, Parry, Style Rank, Tri-Esper Reactions)
  combat: {
    dashCd: 0, dashT: 0, dashDirX: 0, dashDirZ: 0, invulnT: 0, hurtQuietT: 0,
    slowMoT: 0, stuntSlowT: 0, hitstopT: 0,
    parryWinT: 0, parryCd: 0,
    atkCd: 0, combo: 0, swingT: 0, skillCd: 0, res: 55, buffT: 0,
    comboHits: 0, comboTimer: 0, comboRank: 'D', lastReact: '', lastReactT: 0
  },

  // Activities
  race: { active: false, idx: 0, time: 0, best: 0, rank: 1 },
  courier: { active: false, stage: 'pickup', pick: [0, 0], drop: [0, 0], timeLeft: 0, reward: 0, label: '' },
  gpsPos: null, gpsLabel: '',
  phoneOpen: false, phoneTab: 'garage', activeShop: null, photoMode: false,
  echoes: new Set(), shards: new Set(), finalUnlocked: false, finalDone: false,
  targetId: null, visited: new Set(), district: 'core',
  stats: { time: 0, meters: 0 },
  nearEcho: null, nearPrompt: null, mapReturn: 'playing', sheetOpen: false, sheetSource: 'title',
  pendingSave: null, autoSaveT: 0, titleSaveData: null, pointerLocked: false, hadPointerLock: false,
  touchJoy: { x: 0, y: 0 }, touchSprint: false, touchAscend: false, lookPointer: null, joyPointer: null,
  markerEls: {}, saveDirty: false, pauseByUnlock: 0, lightT: 0.25
};

function resolveQuality(name) {
  if (name === 'auto') return isTouch ? QUALITY_PROFILES.low : QUALITY_PROFILES.mid;
  return QUALITY_PROFILES[name] || QUALITY_PROFILES.mid;
}
function safeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function safeSet(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
function safeRemove(key) { try { localStorage.removeItem(key); } catch (e) {} }

function loadSettings() {
  let raw = null;
  try { raw = JSON.parse(safeGet(SETTINGS_KEY) || 'null'); } catch (e) { raw = null; }
  const s = Object.assign({}, DEFAULT_SETTINGS, raw && typeof raw === 'object' ? raw : {});
  s.quality = ['auto', 'low', 'mid', 'high'].includes(s.quality) ? s.quality : 'auto';
  s.sens = clamp(+s.sens || 1, 0.4, 2.5);
  s.invertY = !!s.invertY;
  s.volume = clamp(+s.volume === 0 ? 0 : +s.volume || 70, 0, 100);
  s.fov = clamp(+s.fov || 68, 55, 95);
  s.speedMult = clamp(+s.speedMult || 1.0, 0.5, 6.0);
  G.settings = s;
  G.qualityName = s.quality;
  G.profile = resolveQuality(s.quality);
}
function saveSettings() { safeSet(SETTINGS_KEY, JSON.stringify(G.settings)); }

function readSave() {
  let s = null;
  const legacyList = (typeof LEGACY_SAVE_KEYS !== 'undefined' && Array.isArray(LEGACY_SAVE_KEYS))
    ? LEGACY_SAVE_KEYS : ['afterglow-save-v2', 'afterglow-save-v1'];
  const candidates = [SAVE_KEY].concat(legacyList);
  for (const k of candidates) {
    try {
      const parsed = JSON.parse(safeGet(k) || 'null');
      if (parsed && (parsed.v === 1 || parsed.v === 2 || parsed.v === 3)) { s = parsed; break; }
    } catch (e) {}
  }
  if (!s) return null;
  const echos = Array.isArray(s.echoes) ? s.echoes.filter(id => ECHOES.some(e => e.id === id)) : [];
  const shards = Array.isArray(s.shards) ? s.shards.filter(i => Number.isInteger(i) && i >= 0 && i < SHARD_POSITIONS.length) : [];
  const anoms = Array.isArray(s.clearedAnoms) ? s.clearedAnoms.filter(id => ANOMALY_ZONES.some(a => a.id === id)) : [];
  const rooftops = Array.isArray(s.rooftops) ? s.rooftops : [];
  const stuntsDone = Array.isArray(s.stuntsDone) ? s.stuntsDone : [];
  const hasProgress = echos.length > 0 || shards.length > 0 || anoms.length > 0 || rooftops.length > 0 || stuntsDone.length > 0 ||
    !!s.penthouseOwned || (s.bossCleared || 0) > 0 || (s.time || 0) > 8 || (s.meters || 0) > 30 || (s.money || 1200) !== 1200;
  if (!hasProgress) return null;
  s.echoes = [...new Set(echos)];
  s.shards = [...new Set(shards)];
  s.clearedAnoms = [...new Set(anoms)];
  s.rooftops = [...new Set(rooftops)];
  s.stuntsDone = [...new Set(stuntsDone)];
  return s;
}

function buildSaveObject() {
  const px = G.driving ? G.driving.x : G.pilotingHeli ? G.pilotingHeli.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.pilotingHeli ? G.pilotingHeli.z : G.player.z;
  return {
    v: 3,
    echoes: [...G.echoes], shards: [...G.shards], clearedAnoms: [...G.clearedAnoms],
    rooftops: [...G.rooftops], stuntsDone: [...G.stuntsDone], bossCleared: G.bossCleared || 0,
    finalUnlocked: G.finalUnlocked, finalDone: G.finalDone,
    money: Math.round(G.money), activeHero: G.activeHero,
    ownedCars: [...G.ownedCars], defaultCar: G.defaultCar, carPaintIdx: G.carPaintIdx,
    tuning: G.tuning, ownedDiscs: [...G.ownedDiscs], equippedDisc: G.equippedDisc,
    businesses: Object.assign({}, G.businesses), penthouseOwned: !!G.penthouseOwned,
    weather: G.weather, radioIdx: G.radioIdx, raceBest: G.race.best || 0,
    x: +px.toFixed(2), z: +pz.toFixed(2), face: +G.player.face.toFixed(3),
    camYaw: +G.cam.yaw.toFixed(3), camPitch: +G.cam.pitch.toFixed(3), targetId: G.targetId,
    visited: [...G.visited], time: +G.stats.time.toFixed(1), meters: +G.stats.meters.toFixed(1), savedAt: Date.now()
  };
}
function saveNow() {
  if (!G.started || G.mode === 'title' || G.mode === 'boot') return;
  safeSet(SAVE_KEY, JSON.stringify(buildSaveObject()));
  G.titleSaveData = null;
}

function getDiscStat() {
  const d = ARC_DISCS.find(a => a.id === G.equippedDisc) || ARC_DISCS[0];
  return (d && d.stat) || {};
}

function addMoney(amt, reason) {
  const mult = amt > 0 ? (getDiscStat().money || 1.0) : 1.0;
  const delta = Math.round(amt * mult);
  G.money = Math.max(0, G.money + delta);
  refreshHUDStatic();
  if (reason && delta !== 0) {
    showNotice((delta > 0 ? '+₣ ' + delta : '-₣ ' + Math.abs(delta)) + ' · ' + reason, 2400);
  }
  return delta;
}

/* ---- NTE Urban Tycoon Economy ---- */
function getBusinessCost(def, lv) {
  return Math.round((def.baseCost || 450) * Math.pow(1.62, lv));
}
function calcIncomePerMin() {
  let total = 0;
  if (typeof BUSINESS_DEFS !== 'undefined' && Array.isArray(BUSINESS_DEFS)) {
    for (const b of BUSINESS_DEFS) {
      const lv = (G.businesses && G.businesses[b.id]) || 0;
      total += lv * (b.baseIncome || 40);
    }
  }
  const phMult = G.penthouseOwned ? 1.25 : 1.0;
  const discMult = getDiscStat().money || 1.0;
  return Math.round(total * phMult * discMult);
}
function buyBusiness(bizId) {
  if (typeof BUSINESS_DEFS === 'undefined') return false;
  const def = BUSINESS_DEFS.find(b => b.id === bizId);
  if (!def) return false;
  const lv = G.businesses[bizId] || 0;
  const maxLv = def.maxLv || 5;
  if (lv >= maxLv) { showNotice(def.cn + ' 已达最高等级 Lv.' + maxLv, 1600); return false; }
  const cost = getBusinessCost(def, lv);
  if (G.money < cost) { showNotice('方斯不足 (需 ₣ ' + cost + ')', 1800); return false; }
  G.money -= cost;
  G.businesses[bizId] = lv + 1;
  audioSynergy();
  refreshHUDStatic();
  if (G.phoneOpen) renderPhoneBody();
  if (G.mode === 'shop') renderShopContent();
  saveNow();
  showNotice(def.cn + ' 升级至 Lv.' + (lv + 1) + ' · 被动收益 +₣' + calcIncomePerMin() + '/m', 2400);
  return true;
}
function buyPenthouse() {
  const ph = (typeof PROPERTIES !== 'undefined' && PROPERTIES.penthouse)
    ? PROPERTIES.penthouse
    : { id: 'penthouse', cn: '子午湾顶层豪宅 & 私人超跑展厅', price: 2400, pos: [-12, 189] };
  if (G.penthouseOwned) { showNotice('你已拥有 ' + ph.cn, 1600); return true; }
  if (G.money < ph.price) { showNotice('方斯不足 (需 ₣ ' + ph.price + ')', 1800); return false; }
  G.money -= ph.price;
  G.penthouseOwned = true;
  syncShowroomCars();
  audioCollect(false);
  refreshHUDStatic();
  if (G.phoneOpen) renderPhoneBody();
  if (G.mode === 'shop') renderShopContent();
  saveNow();
  showNotice('✦ 恭喜入主 ' + ph.cn + '! 全城产业收益 +25% · 4 车位海景超跑展厅已启用!', 3600);
  return true;
}

function setWeather(id, announce = true) {
  if (!WEATHER_PRESETS[id]) return;
  G.weather = id;
  refreshHUDStatic();
  if (G.phoneOpen) renderPhoneBody();
  if (announce) showNotice('天象已切换 · ' + WEATHER_PRESETS[id].cn, 1800);
}
function stepWeatherEnv(dt) {
  const w = WEATHER_PRESETS[G.weather] || WEATHER_PRESETS.afterglow;
  const k = Math.min(1, dt * 2.4);
  for (const key of ['sunCol', 'skyAmb', 'gndAmb', 'fogColor', 'fogSun', 'skyZen', 'skyHigh', 'skyMid', 'skyHorSun', 'skyHorAway']) {
    if (!w[key] || !ENV[key]) continue;
    for (let i = 0; i < 3; i++) ENV[key][i] = lerp(ENV[key][i], w[key][i], k);
  }
  if (typeof w.fogDensity === 'number') ENV.fogDensity = lerp(ENV.fogDensity, w.fogDensity, k);
  state.rainAmt = lerp(state.rainAmt || 0, w.rain || 0, k);
  state.wetBoost = lerp(state.wetBoost || 0, w.wet || 0, k);
}

function hasOrdinary() { return ORDINARY_ECHOES.filter(e => G.echoes.has(e.id)).length; }
function isBeaconActive(e) {
  if (e.final) return G.finalUnlocked && !G.echoes.has('afterglow');
  return !G.echoes.has(e.id);
}
function activeEchoes() { return ECHOES.filter(e => isBeaconActive(e)); }
function targetEcho() { return G.targetId ? ECHOES.find(e => e.id === G.targetId && isBeaconActive(e)) || null : null; }
function activeNavTarget() {
  if (G.race.active) {
    const cp = RACE_CHECKPOINTS[G.race.idx];
    if (cp) return { pos: cp, name: '赛事检查点 ' + (G.race.idx + 1) + '/' + RACE_CHECKPOINTS.length, color: '#ff66c4' };
  }
  if (G.courier.active) {
    const tp = G.courier.stage === 'pickup' ? G.courier.pick : G.courier.drop;
    return { pos: tp, name: G.courier.label, color: '#8ce8bd' };
  }
  const boss = sentinels.find(s => s.archetype === 'boss' && s.hp > 0);
  if (boss) return { pos: [boss.x, boss.z], name: '永夜钟楼巨像 · 领主', color: '#ff3d7a' };
  if (G.gpsPos) return { pos: G.gpsPos, name: G.gpsLabel || '自定义导航点', color: '#79e2ff' };
  const t = targetEcho();
  if (t) return { pos: t.pos, name: t.place, color: '#ffb469' };
  return null;
}
function pickAutoTarget() {
  const act = activeEchoes();
  if (!act.length) { G.targetId = null; return; }
  const px = G.player.x, pz = G.player.z;
  let best = null, bd = Infinity;
  for (const e of act) { const d = (e.pos[0] - px) ** 2 + (e.pos[1] - pz) ** 2; if (d < bd) { bd = d; best = e; } }
  G.targetId = best.id;
}
function cycleTarget() {
  G.gpsPos = null;
  const act = activeEchoes();
  if (!act.length) { showNotice('全部回声已听完 · 可按 Tab 打开手机接取异象或街头赛事'); return; }
  const px = G.player.x, pz = G.player.z;
  act.sort((a, b) => ((a.pos[0] - px) ** 2 + (a.pos[1] - pz) ** 2) - ((b.pos[0] - px) ** 2 + (b.pos[1] - pz) ** 2));
  const cur = act.findIndex(e => e.id === G.targetId);
  G.targetId = act[(cur + 1) % act.length].id;
  refreshHUDStatic(); updateMapIfOpen(); refreshJournal(); audioClick();
  showNotice('正在追踪 · ' + ECHOES.find(e => e.id === G.targetId).place);
}
function setTarget(id) {
  const e = ECHOES.find(x => x.id === id);
  if (!e || !isBeaconActive(e)) return;
  G.gpsPos = null; G.targetId = id; refreshHUDStatic(); refreshJournal(); updateMapIfOpen(); audioClick();
}
function setCustomGps(x, z, label = 'GPS 导航目标') {
  G.gpsPos = [clamp(x, -194, 194), clamp(z, -194, 248)];
  G.gpsLabel = label;
  refreshHUDStatic(); updateMapIfOpen();
  showNotice('GPS 已锁定 · ' + label, 1800);
}
function districtAt(x, z) {
  if (z > 194.5) return 'harbor';
  const c = clamp(Math.round((x - CENTERS[0]) / 62), 0, 5);
  const r = clamp(Math.round((z - CENTERS[0]) / 62), 0, 5);
  return TYPE_DIST[BLOCK_ROWS[r][c]];
}

/* ==========================================================================
   10. NEXT-GEN HUD, COMBO / BOSS / ENEMY BARS, MAPS, 5-TAB PHONE & 3 SHOPS
   ========================================================================== */
const FONT_CN = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
const FONT_MONO = '"Cascadia Mono","Consolas","Menlo",monospace';
const RADIO_STATIONS = [
  { id: 0, short: '电台 关', full: 'RADIO OFF · 城市原声' },
  { id: 1, short: 'FM 19.4', full: 'FM 19.4 · 余晖 Lo-Fi' },
  { id: 2, short: 'FM 88.6', full: 'FM 88.6 · 子午夜波 Synth' },
  { id: 3, short: 'FM 104.2', full: 'FM 104.2 · 港湾疾行 Phonk' }
];
const ARCHETYPE_NAMES = {
  mimic: '暴走拟态贩卖机',
  stalker: '影蚀裂隙猎犬',
  archon: '逆时浮空执政官',
  boss: '永夜钟楼巨像 · 异象领主'
};
const ELEM_BADGE = { light: '☀ 辉光', plasma: '⚡ 绯刃', cryo: '❄ 霜汐' };
let locBannerTimer = 0, noticeTimer = 0, echoCardTimer = 0, endingTimer = 0, stuntBannerTimer = 0;

function setText(id, text) { const el = $(id); if (el && el.textContent !== text) el.textContent = text; }

function spawnFloatText(wx, wy, wz, text, cls = '') {
  if (!state.vp || G.photoMode) return;
  const p = project(state.vp, wx, wy, wz);
  if (p[2] <= 0.1 || Math.abs(p[0]) > 1.05 || Math.abs(p[1]) > 1.05) return;
  const sx = (p[0] * 0.5 + 0.5) * window.innerWidth;
  const sy = (-p[1] * 0.5 + 0.5) * window.innerHeight;
  const layer = $('float-layer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'dmg-pop' + (cls ? ' ' + cls : '');
  el.style.left = (sx + (Math.random() - 0.5) * 28).toFixed(1) + 'px';
  el.style.top = (sy + (Math.random() - 0.5) * 14).toFixed(1) + 'px';
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 920);
}

function showStuntBanner(title, sub, ms = 2800) {
  const el = $('stunt-banner');
  if (!el) return;
  setText('stunt-title', title);
  setText('stunt-sub', sub);
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(stuntBannerTimer);
  stuntBannerTimer = setTimeout(() => el.classList.remove('on'), ms);
}

function refreshHUDStatic() {
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;
  const d = DISTRICTS[G.district] || DISTRICTS.core;
  const w = WEATHER_PRESETS[G.weather] || WEATHER_PRESETS.afterglow;
  setText('hud-district-en', d.en); setText('hud-district-cn', d.cn); setText('mini-label', d.cn);
  setText('hud-clock', 'DAY 1 · ' + w.clock + ' · ' + w.cn);
  setText('ph-clock', w.clock + ' · ' + w.cn + ' · 5G');
  setText('hud-money', '₣ ' + G.money.toLocaleString());
  setText('hud-income', '+₣' + calcIncomePerMin() + '/m');
  setText('ph-money', '₣ ' + G.money.toLocaleString());
  setText('shop-money', '₣ ' + G.money.toLocaleString());

  // Wanted Heat Stars
  const heatEl = $('hud-heat');
  if (heatEl) {
    heatEl.classList.toggle('wanted', G.heat > 0);
    const stars = heatEl.querySelectorAll('i');
    stars.forEach((st, idx) => st.classList.toggle('on', idx < G.heat));
  }

  // Squad Active Card & Skill Labels
  const hDef = SQUAD_DEFS.find(h => h.id === G.activeHero) || SQUAD_DEFS[0];
  setText('lbl-skill', hDef.skillName);
  setText('lbl-ult', hDef.ultName);
  document.querySelectorAll('#squad-hud .sq-card').forEach(c => {
    c.classList.toggle('active', c.dataset.hero === G.activeHero);
  });

  // Radio Pill
  const rs = RADIO_STATIONS[G.radioIdx] || RADIO_STATIONS[0];
  setText('hud-radio-short', rs.short);
  setText('drv-radio', rs.full.split(' · ')[0] + ' · ' + (rs.full.split(' · ')[1] || '').slice(0, 6));
  const br = $('btn-radio'); if (br) br.classList.toggle('on', G.radioIdx > 0);

  const found = hasOrdinary();
  const anomCleared = G.clearedAnoms.size;
  const roofTotal = (typeof rooftopCaches !== 'undefined' && rooftopCaches.length) ? rooftopCaches.length : 12;
  const modeTag = G.pilotingHeli ? ' · 直升机巡航 ' + Math.round(G.pilotingHeli.y) + 'm'
    : G.ridingBalloon ? ' · 热气球 ' + Math.round(G.player.y) + 'm'
    : G.ridingGondola ? ' · 摩天轮观景 ' + Math.round(G.player.y) + 'm'
    : G.ridingTram ? ' · 空轨乘车中'
    : G.player.wallRunning ? ' · 重力走墙 ' + Math.round(G.player.y) + 'm'
    : (!G.driving && G.player.flying) ? ' · 飞行 ' + Math.round(G.player.y) + 'm'
    : (!G.driving && G.player.y > 4.5) ? ' · 天台 ' + Math.round(G.player.y) + 'm' : '';
  setText('stats-line', '回声 ' + found + '/8 · 异象 ' + anomCleared + '/' + ANOMALY_ZONES.length + ' · 天台 ' + G.rooftops.size + '/' + roofTotal + ' · 光尘 ' + G.shards.size + '/24' + modeTag);
  syncMoveHUD();

  const bossAlive = sentinels.some(s => s.archetype === 'boss' && s.hp > 0);
  let obj = '自由探索 · 重力登楼 / 飞车特技 / 收容异象 / 都市产业';
  if (bossAlive) obj = '高危领主降临 · 弹刀破韧 [RMB/Q] 击败永夜钟楼巨像!';
  else if (G.race.active) obj = '港湾街头 GP · 迎战 3 名 AI 车手，冲刺 10 座全息拱门!';
  else if (G.courier.active) obj = '都市急送差事 · ' + (G.courier.stage === 'pickup' ? '前往起点接载乘客/快件' : '极速送达目的地!');
  else if (G.heat >= 5) obj = '5★ 空中特勤直升机追捕中 · 极速甩脱或赴新越车行改色消星!';
  else if (G.heat > 0) obj = '治安局追捕中 · 甩开警车视线或前往新越车行喷漆消星!';
  else if (!G.finalDone && found >= 8) obj = '回到子午塔下，聆听最后的终章回声';
  setText('objective-text', obj);

  const nav = activeNavTarget();
  if (nav) {
    setText('target-name', nav.name);
    setText('target-dist', fmtDist(Math.hypot(nav.pos[0] - px, nav.pos[1] - pz)));
  } else {
    setText('target-name', '自由漫游');
    setText('target-dist', 'Tab 手机 / M 地图');
  }
  if (G.markerEls) for (const id of Object.keys(G.markerEls)) {
    const m = G.markerEls[id];
    m.el.classList.toggle('dim', id !== G.targetId);
  }
  if (G.mode === 'map') drawBigMap();
}

function showNotice(text, ms = 2800) {
  const el = $('notice'); if (!el) return;
  el.textContent = text; el.classList.add('on');
  clearTimeout(noticeTimer); noticeTimer = setTimeout(() => el.classList.remove('on'), ms);
}
function showLocBanner(key) {
  const d = DISTRICTS[key]; if (!d) return;
  const w = WEATHER_PRESETS[G.weather] || WEATHER_PRESETS.afterglow;
  const el = $('loc-banner'); $('loc-title').textContent = d.cn; $('loc-sub').textContent = d.en + ' · 子午城 · ' + w.clock;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(locBannerTimer); locBannerTimer = setTimeout(() => el.classList.remove('on'), 3600);
}
function showEchoCard(echo, foundCount) {
  $('echo-index').textContent = echo.final ? '终章 · ' + echo.place : '回声 ' + pad2(foundCount) + ' / 08 · ' + echo.place;
  $('echo-title').textContent = echo.title; $('echo-text').textContent = echo.text;
  const el = $('echo-card'); el.classList.add('on');
  clearTimeout(echoCardTimer); echoCardTimer = setTimeout(() => el.classList.remove('on'), echo.final ? 9000 : 8200);
}
function hideEchoCard() { clearTimeout(echoCardTimer); $('echo-card').classList.remove('on'); }
function hideLocBanner() { clearTimeout(locBannerTimer); $('loc-banner').classList.remove('on'); }

function initMarkers() {
  const wrap = $('markers'); wrap.innerHTML = '';
  G.markerEls = {};
  const addMk = (id, label, color) => {
    const el = document.createElement('div'); el.className = 'wmark hidden';
    if (color) el.style.color = color;
    el.innerHTML = '<div class="dia"></div><span class="wname"></span><span class="wdist"></span>';
    el.querySelector('.wname').textContent = label;
    wrap.appendChild(el);
    G.markerEls[id] = { el, name: el.querySelector('.wname'), dist: el.querySelector('.wdist') };
  };
  for (const e of ECHOES) addMk(e.id, e.place, null);
  for (const sh of SHOPS) addMk('shop_' + sh.id, sh.cn.split(' · ')[0], sh.id === 'penthouse' ? '#ffcf72' : '#79e2ff');
  for (const az of ANOMALY_ZONES) addMk('anom_' + az.id, az.cn, '#ff66c4');
  addMk('dyn_nav', '目标', '#8ce8bd');
}

function projectWorldMarker(m, wx, wy, wz, px, pz, headingRad, isPrimary, maxViewDist) {
  const W = window.innerWidth, H = window.innerHeight, vp = state.vp;
  if (!m || !vp) return;
  const dx = wx - px, dz = wz - pz, dist = Math.hypot(dx, dz);
  if (dist < 3.6 || (!isPrimary && dist > maxViewDist)) { m.el.classList.add('hidden'); return; }
  const p = project(vp, wx, wy, wz);
  let nx = p[0], ny = p[1], behind = p[2] <= 0;
  const off = behind || Math.abs(nx) > 0.92 || ny > 0.92 || ny < -0.86;
  if (!isPrimary && off) { m.el.classList.add('hidden'); return; }
  if (isPrimary && off) {
    if (behind) {
      const rel = Math.atan2(dx, -dz) - headingRad;
      nx = Math.sin(rel) * 1.6; ny = Math.cos(rel) * 1.25;
    }
    nx = clamp(nx, -0.86, 0.86); ny = clamp(ny, -0.72, 0.7);
  }
  const sx = (nx * 0.5 + 0.5) * W, sy = (-ny * 0.5 + 0.5) * H;
  m.el.classList.remove('hidden');
  m.el.classList.toggle('dim', !isPrimary);
  m.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)';
  m.dist.textContent = isPrimary || dist < 55 ? fmtDist(dist) : '';
  m.el.classList.toggle('offscreen', isPrimary && off);
}

// Floating 3D-projected enemy HP + Stagger bars pool & NPC speech bubbles pool
const enemyBarPool = [];
const npcBubblePool = [];
function updateCombatOverlays() {
  const W = window.innerWidth, H = window.innerHeight, vp = state.vp;
  const px = G.driving ? G.driving.x : G.pilotingHeli ? G.pilotingHeli.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.pilotingHeli ? G.pilotingHeli.z : G.player.z;

  // 1. Style Combo HUD
  const cHud = $('combo-hud');
  if (cHud) {
    const active = G.combat.comboHits > 0 && G.mode === 'playing';
    cHud.classList.toggle('on', active);
    if (active) {
      setText('combo-rank', G.combat.comboRank || 'D');
      setText('combo-hits', G.combat.comboHits + ' HITS');
      setText('combo-react', G.combat.lastReactT > 0 ? G.combat.lastReact : (G.combat.comboRank === 'SSS' ? '✦ 异环超载' : ''));
    }
  }

  // 2. Top-Center Boss / Elite HUD
  const bossEl = $('boss-hud');
  const boss = sentinels.find(s => s.archetype === 'boss' && s.hp > 0);
  const featured = boss || (G.lockTarget && G.lockTarget.hp > 0 && G.lockTarget.archetype === 'archon' ? G.lockTarget : null);
  if (bossEl) {
    const showBoss = !!(featured && G.mode === 'playing' && Math.hypot(featured.x - px, featured.z - pz) < 75);
    bossEl.classList.toggle('on', showBoss);
    if (showBoss) {
      setText('boss-name', featured.name || ARCHETYPE_NAMES[featured.archetype] || '异象领主');
      const phaseTxt = featured.archetype === 'boss'
        ? (featured.phase >= 2 ? 'PHASE II · 永夜日蚀 · ' : 'PHASE I · 钟楼觉醒 · ') + (featured.staggeredT > 0 ? '破韧 2.0× 易伤!' : featured.parryable ? '⚡ 金环弹刀窗口!' : '高危空间领主')
        : (featured.staggeredT > 0 ? '破韧状态 · 2.0× 伤害' : '逆时浮空精英');
      setText('boss-sub', phaseTxt);
      const hpFill = $('boss-hp') ? $('boss-hp').querySelector('i') : null;
      const stFill = $('boss-stagger') ? $('boss-stagger').querySelector('i') : null;
      if (hpFill) hpFill.style.width = clamp(featured.hp / featured.maxHp * 100, 0, 100).toFixed(1) + '%';
      if (stFill) stFill.style.width = clamp((featured.stagger || 0) / (featured.maxStagger || 100) * 100, 0, 100).toFixed(1) + '%';
      setText('boss-elem', featured.primedElem ? (ELEM_BADGE[featured.primedElem] || featured.primedElem) : (featured.staggeredT > 0 ? '破韧中' : ''));
    }
  }

  // 3. Target Lock-On Reticle
  const lockEl = $('lock-reticle');
  if (lockEl) {
    if (G.lockTarget && G.lockTarget.hp > 0 && vp && G.mode === 'playing' && !G.driving) {
      const ly = G.lockTarget.archetype === 'boss' ? G.lockTarget.y + 3.6 : G.lockTarget.y + 1.1;
      const lp = project(vp, G.lockTarget.x, ly, G.lockTarget.z);
      if (lp[2] > 0.1 && Math.abs(lp[0]) < 1.05 && Math.abs(lp[1]) < 1.05) {
        const sx = (lp[0] * 0.5 + 0.5) * W, sy = (-lp[1] * 0.5 + 0.5) * H;
        lockEl.classList.add('on');
        lockEl.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)';
      } else lockEl.classList.remove('on');
    } else lockEl.classList.remove('on');
  }

  // 4. Esper Grapple Anchor Hint (#grapple-hint) — also works while flying!
  const gEl = $('grapple-hint');
  if (gEl) {
    const gc = G.grappleCandidate;
    if (gc && vp && G.mode === 'playing' && !G.driving && !G.ridingTram && !G.ridingBalloon && !G.ridingGondola && !G.pilotingHeli) {
      const gp = project(vp, gc.x, gc.y, gc.z);
      if (gp[2] > 0.1 && Math.abs(gp[0]) < 0.94 && Math.abs(gp[1]) < 0.92) {
        const sx = (gp[0] * 0.5 + 0.5) * W, sy = (-gp[1] * 0.5 + 0.5) * H;
        gEl.classList.add('on');
        gEl.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)';
        gEl.textContent = '[C] 折跃 · ' + (gc.label || '钩锁锚点');
      } else gEl.classList.remove('on');
    } else gEl.classList.remove('on');
  }

  // 5. Floating Enemy HP + White Stagger Bars (#enemy-bars)
  const ebWrap = $('enemy-bars');
  if (ebWrap && vp) {
    let used = 0;
    if (G.mode === 'playing' && !G.photoMode) {
      for (const s of sentinels) {
        if (s.archetype === 'boss' || s.hp <= 0 || used >= 10) continue;
        const dist = Math.hypot(s.x - px, s.z - pz);
        if (dist > 34) continue;
        const headY = s.y + (s.archetype === 'archon' ? 2.65 : s.archetype === 'mimic' ? 2.45 : 1.95);
        const p = project(vp, s.x, headY, s.z);
        if (p[2] <= 0.1 || Math.abs(p[0]) > 0.96 || Math.abs(p[1]) > 0.92) continue;
        let slot = enemyBarPool[used];
        if (!slot) {
          const el = document.createElement('div');
          el.className = 'eb-item';
          el.style.cssText = 'position:absolute;left:0;top:0;width:72px;pointer-events:none;transition:none;';
          el.innerHTML = '<div style="font:700 9px ' + FONT_CN + ';color:#f6efe4;text-shadow:0 1px 4px #000;text-align:center;margin-bottom:2px;white-space:nowrap"></div>' +
            '<div style="height:4px;background:rgba(8,10,16,.78);border-radius:2px;overflow:hidden;border:1px solid rgba(255,255,255,.15)"><i style="display:block;height:100%;background:linear-gradient(90deg,#ff3b6b,#ff8c52)"></i></div>' +
            '<div style="height:2.5px;margin-top:1px;background:rgba(8,10,16,.7);border-radius:2px;overflow:hidden"><i style="display:block;height:100%;background:#eef7ff"></i></div>';
          ebWrap.appendChild(el);
          const bars = el.querySelectorAll('i');
          slot = { el, lbl: el.children[0], hp: bars[0], st: bars[1] };
          enemyBarPool.push(slot);
        }
        const sx = (p[0] * 0.5 + 0.5) * W, sy = (-p[1] * 0.5 + 0.5) * H;
        slot.el.style.display = 'block';
        slot.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%)';
        const tag = s.parryable ? '⚡ 弹刀!' : s.staggeredT > 0 ? '✦ 破韧 2×' : (s.primedElem ? (ELEM_BADGE[s.primedElem] || '') : (ARCHETYPE_NAMES[s.archetype] || '').slice(0, 4));
        if (slot.lbl) {
          slot.lbl.textContent = tag;
          slot.lbl.style.color = s.parryable ? '#ffd85e' : s.staggeredT > 0 ? '#79e2ff' : '#f6efe4';
        }
        if (slot.hp) slot.hp.style.width = clamp(s.hp / s.maxHp * 100, 0, 100).toFixed(0) + '%';
        if (slot.st) slot.st.style.width = clamp((s.stagger || 0) / (s.maxStagger || 100) * 100, 0, 100).toFixed(0) + '%';
        used++;
      }
      if (typeof policeOfficers !== 'undefined') {
        for (const off of policeOfficers) {
          if (off.state !== 'attack' || off.hp <= 0 || used >= 12) continue;
          const dist = Math.hypot(off.x - px, off.z - pz);
          if (dist > 30) continue;
          const p = project(vp, off.x, (off.y || 0) + 2.15, off.z);
          if (p[2] <= 0.1 || Math.abs(p[0]) > 0.96 || Math.abs(p[1]) > 0.92) continue;
          let slot = enemyBarPool[used];
          if (!slot) {
            const el = document.createElement('div');
            el.className = 'eb-item';
            el.style.cssText = 'position:absolute;left:0;top:0;width:72px;pointer-events:none;transition:none;';
            el.innerHTML = '<div style="font:700 9px ' + FONT_CN + ';color:#f6efe4;text-shadow:0 1px 4px #000;text-align:center;margin-bottom:2px;white-space:nowrap"></div>' +
              '<div style="height:4px;background:rgba(8,10,16,.78);border-radius:2px;overflow:hidden;border:1px solid rgba(255,255,255,.15)"><i style="display:block;height:100%;background:linear-gradient(90deg,#ff3b6b,#ff8c52)"></i></div>' +
              '<div style="height:2.5px;margin-top:1px;background:rgba(8,10,16,.7);border-radius:2px;overflow:hidden"><i style="display:block;height:100%;background:#eef7ff"></i></div>';
            ebWrap.appendChild(el);
            const bars = el.querySelectorAll('i');
            slot = { el, lbl: el.children[0], hp: bars[0], st: bars[1] };
            enemyBarPool.push(slot);
          }
          const sx = (p[0] * 0.5 + 0.5) * W, sy = (-p[1] * 0.5 + 0.5) * H;
          slot.el.style.display = 'block';
          slot.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%)';
          const tag = off.parryable ? '⚡ 弹刀!' : (off.warden ? '拘留所狱警' : '治安特警');
          if (slot.lbl) {
            slot.lbl.textContent = tag;
            slot.lbl.style.color = off.parryable ? '#ffd85e' : '#79d4ff';
          }
          if (slot.hp) slot.hp.style.width = clamp(off.hp / (off.maxHp || 90) * 100, 0, 100).toFixed(0) + '%';
          if (slot.st) slot.st.style.width = '0%';
          used++;
        }
      }
    }
    for (let k = used; k < enemyBarPool.length; k++) enemyBarPool[k].el.style.display = 'none';
  }

  // 6. Floating 3D-projected NPC Speech & Reaction Bubbles (#npc-bubbles)
  const nbWrap = $('npc-bubbles');
  if (nbWrap && vp) {
    let usedBub = 0;
    if (G.mode === 'playing' && !G.photoMode) {
      const renderBubble = (wx, wy, wz, cls, nm, txt) => {
        const p = project(vp, wx, wy, wz);
        if (p[2] <= 0.1 || Math.abs(p[0]) > 0.96 || Math.abs(p[1]) > 0.92) return;
        let slot = npcBubblePool[usedBub];
        if (!slot) {
          const el = document.createElement('div');
          el.className = 'npc-bubble';
          el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;transition:none;';
          const nameEl = document.createElement('b');
          const textNode = document.createTextNode ? document.createTextNode('') : document.createElement('span');
          el.appendChild(nameEl);
          el.appendChild(textNode);
          nbWrap.appendChild(el);
          slot = { el, nameEl, textNode, lastCls: '', lastName: '', lastText: '' };
          npcBubblePool.push(slot);
        }
        const sx = (p[0] * 0.5 + 0.5) * W, sy = (-p[1] * 0.5 + 0.5) * H;
        if (slot.lastCls !== cls) { slot.el.className = cls; slot.lastCls = cls; }
        if (slot.lastName !== nm) {
          slot.nameEl.textContent = nm;
          slot.nameEl.style.display = nm ? 'inline-block' : 'none';
          slot.lastName = nm;
        }
        if (slot.lastText !== txt) {
          if (slot.textNode.nodeValue !== undefined) slot.textNode.nodeValue = txt;
          else slot.textNode.textContent = txt;
          slot.lastText = txt;
        }
        slot.el.style.display = 'block';
        slot.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%)';
        usedBub++;
      };
      for (let i = 0; i < peds.length; i++) {
        const ped = peds[i];
        if (!ped.bubbleText || !(ped.bubbleT > 0) || usedBub >= 6) continue;
        const dist = Math.hypot(ped.x - px, ped.z - pz);
        if (dist > 32) continue;
        const cls = (ped.bubbleKind === 'panic' || ped.bubbleKind === 'dodge') ? 'npc-bubble panic' : 'npc-bubble greet';
        renderBubble(ped.x, (ped.y || 0) + 2.15, ped.z, cls, ped.name || ped.role || '', ped.bubbleText);
      }
      if (typeof policeOfficers !== 'undefined') {
        for (let i = 0; i < policeOfficers.length; i++) {
          const off = policeOfficers[i];
          if (!off.bubbleText || !(off.bubbleT > 0) || usedBub >= 9) continue;
          const dist = Math.hypot(off.x - px, off.z - pz);
          if (dist > 34) continue;
          renderBubble(off.x, (off.y || 0) + 2.25, off.z, 'npc-bubble police', off.name || (off.warden ? '拘留所狱警' : '治安特警'), off.bubbleText);
        }
      }
    }
    for (let k = usedBub; k < npcBubblePool.length; k++) npcBubblePool[k].el.style.display = 'none';
  }
}

function updateHUDLive() {
  if (!(G.mode === 'playing' || G.mode === 'paused' || G.mode === 'map' || G.mode === 'ending' || G.mode === 'shop')) return;
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;
  const nav = activeNavTarget();
  if (nav) setText('target-dist', fmtDist(Math.hypot(nav.pos[0] - px, nav.pos[1] - pz)));

  // Vitals, Cooldowns & Synergy Ready Badges
  const hpBar = $('bar-hp'), resBar = $('bar-res');
  if (hpBar) hpBar.style.width = clamp(G.player.hp / G.player.maxHp * 100, 0, 100).toFixed(1) + '%';
  if (resBar) resBar.style.width = clamp(G.combat.res, 0, 100).toFixed(1) + '%';

  const hDef = SQUAD_DEFS.find(h => h.id === G.activeHero) || SQUAD_DEFS[0];
  const cdQ = $('cd-q'), cdDash = $('cd-dash'), slotUlt = $('slot-ult'), cdR = $('cd-r'), cdGrap = $('cd-grapple');
  if (cdQ) cdQ.style.height = clamp(G.combat.skillCd / hDef.skillCd * 100, 0, 100).toFixed(0) + '%';
  if (cdDash) cdDash.style.height = clamp(G.combat.dashCd / 1.1 * 100, 0, 100).toFixed(0) + '%';
  if (cdR) cdR.style.height = (100 - clamp(G.combat.res, 0, 100)).toFixed(0) + '%';
  if (cdGrap) cdGrap.style.height = clamp((G.player.grappleCd || 0) / 1.6 * 100, 0, 100).toFixed(0) + '%';
  if (slotUlt) slotUlt.classList.toggle('ready', G.combat.res >= 100);

  let primedNear = null;
  for (const s of sentinels) {
    if (s.primedElem && Math.hypot(s.x - px, s.z - pz) < 26) { primedNear = s.primedElem; break; }
  }
  document.querySelectorAll('#squad-hud .sq-card').forEach(c => {
    const hd = SQUAD_DEFS.find(h => h.id === c.dataset.hero);
    c.classList.toggle('synergy', !!(primedNear && hd && hd.elemKey !== primedNear && c.dataset.hero !== G.activeHero));
  });

  // Timer banner (Street Race or VIP Courier)
  const tmEl = $('hud-timer');
  if (tmEl) {
    if (G.race.active) {
      tmEl.classList.add('on');
      tmEl.textContent = 'GP ' + G.race.time.toFixed(1) + 's · POS ' + G.race.rank + '/4 · 拱门 ' + (G.race.idx + 1) + '/' + RACE_CHECKPOINTS.length;
    } else if (G.courier.active) {
      tmEl.classList.add('on');
      tmEl.textContent = '急送倒计时 ' + Math.max(0, G.courier.timeLeft).toFixed(1) + 's · 赏金 ₣' + G.courier.reward;
    } else tmEl.classList.remove('on');
  }

  // Dock & Speedometer toggle (ground vehicle OR piloted helicopter)
  const drvHud = $('drive-hud'), espDock = $('esper-dock'), xhair = $('crosshair');
  const isDrv = !!(G.driving || G.pilotingHeli);
  if (drvHud) drvHud.classList.toggle('on', isDrv);
  if (espDock) espDock.classList.toggle('hide', isDrv);
  if (xhair) xhair.classList.toggle('on', !isDrv && G.mode === 'playing' && (document.pointerLockElement === canvas || sentinels.some(s => Math.hypot(s.x - px, s.z - pz) < 28)));

  if (G.pilotingHeli) {
    const h = G.pilotingHeli;
    const spd3 = Math.hypot(h.vx || 0, h.vz || 0, h.vy || 0);
    const kmh = Math.round(spd3 * 3.6);
    setText('drv-kmh', String(kmh));
    setText('drv-name', (typeof HELI_DEF !== 'undefined' && HELI_DEF.cn) ? HELI_DEF.cn : '子午猎鹰直升机');
    setText('drv-gear', 'ALT ' + Math.round(h.y) + 'm');
    const rpmEl = $('drv-rpm'), nosEl = $('drv-nos'), drfEl = $('drv-drift'), posEl = $('drv-pos');
    if (rpmEl) rpmEl.style.width = clamp(((h.rotorSpd || 12) / 36) * 100, 28, 100).toFixed(0) + '%';
    if (nosEl) nosEl.style.width = clamp((h.y / 185) * 100, 4, 100).toFixed(0) + '%';
    if (posEl) posEl.classList.remove('on');
    if (drfEl) drfEl.classList.remove('on');
  } else if (G.driving) {
    const v = G.driving, def = VEHICLE_DEFS[v.type] || VEHICLE_DEFS.sedan;
    const kmh = Math.round(Math.abs(v.speed) * 3.6);
    setText('drv-kmh', String(kmh));
    setText('drv-name', def.cn);
    const gear = v.speed < -1.2 ? 'R' : kmh < 3 ? 'N' : String(clamp(Math.ceil(kmh / Math.max(18, def.maxSpd * 0.62)), 1, 6));
    setText('drv-gear', gear);
    const rpmPct = gear === 'N' ? 18 : clamp(((kmh % 32) / 32) * 72 + (kmh / (def.maxSpd * 3.8)) * 38, 18, 100);
    const rpmEl = $('drv-rpm'), nosEl = $('drv-nos'), drfEl = $('drv-drift'), posEl = $('drv-pos');
    if (rpmEl) rpmEl.style.width = rpmPct.toFixed(0) + '%';
    if (nosEl) nosEl.style.width = clamp(v.nos, 0, 100).toFixed(0) + '%';
    if (posEl) {
      posEl.classList.toggle('on', !!G.race.active);
      if (G.race.active) posEl.textContent = 'POS ' + G.race.rank + ' / 4';
    }
    if (drfEl) {
      const showDrift = v.driftScore > 15;
      drfEl.classList.toggle('on', showDrift);
      if (showDrift) drfEl.textContent = 'DRIFT ×' + v.driftMult.toFixed(1) + ' · +₣ ' + Math.round(v.driftScore * v.driftMult * 0.25);
    }
  }

  updateCombatOverlays();

  // World 3D Markers
  const headingRad = -G.cam.yaw;
  for (const e of ECHOES) {
    const m = G.markerEls[e.id];
    if (!m) continue;
    if (!isBeaconActive(e)) { m.el.classList.add('hidden'); continue; }
    const isT = !G.race.active && !G.courier.active && !G.gpsPos && e.id === G.targetId;
    projectWorldMarker(m, e.pos[0], 2.6, e.pos[1], px, pz, headingRad, isT, 95);
  }
  for (const sh of SHOPS) {
    projectWorldMarker(G.markerEls['shop_' + sh.id], sh.pos[0], 3.5, sh.pos[1], px, pz, headingRad, false, 92);
  }
  for (const a of anomalies) {
    const m = G.markerEls['anom_' + a.id];
    if (!m) continue;
    if (a.cleared) { m.el.classList.add('hidden'); continue; }
    projectWorldMarker(m, a.x, 3.2, a.z, px, pz, headingRad, false, 115);
  }
  const dynM = G.markerEls['dyn_nav'];
  if (dynM) {
    if (nav && (G.race.active || G.courier.active || G.gpsPos || sentinels.some(s => s.archetype === 'boss' && s.hp > 0))) {
      dynM.name.textContent = nav.name;
      projectWorldMarker(dynM, nav.pos[0], 3.2, nav.pos[1], px, pz, headingRad, true, 999);
    } else dynM.el.classList.add('hidden');
  }

  // Context-Sensitive Interaction Prompt ([E] or [F])
  const prompt = $('prompt');
  if (G.nearPrompt && G.mode === 'playing' && !G.phoneOpen) {
    prompt.classList.add('on');
    setText('prompt-key', G.nearPrompt.key);
    setText('prompt-text', G.nearPrompt.text);
  } else prompt.classList.remove('on');
  $('t-listen').classList.toggle('ready', !!(G.nearPrompt && G.mode === 'playing'));
  const lockHint = $('lock-hint');
  lockHint.classList.toggle('on', G.mode === 'playing' && !isTouch && !G.phoneOpen && document.pointerLockElement !== canvas);
}

function drawCompass() {
  const cv = $('compass'); const W = cv.clientWidth, H = cv.clientHeight;
  if (W < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const heading = ((-G.cam.yaw * 180 / Math.PI) % 360 + 360) % 360;
  const pxScale = W / 150;
  const wrap = a => ((a + 540) % 360) - 180;
  const cards = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let d = Math.floor((heading - 80) / 5) * 5; d <= heading + 80; d += 5) {
    const rel = wrap(d - heading), px2 = W / 2 + rel * pxScale;
    const deg = ((d % 360) + 360) % 360;
    const major = deg % 45 === 0, mid = deg % 15 === 0;
    x.strokeStyle = major ? 'rgba(243,234,219,.85)' : mid ? 'rgba(243,234,219,.55)' : 'rgba(243,234,219,.28)';
    x.lineWidth = major ? 1.6 : 1;
    x.beginPath(); x.moveTo(px2, H - (major ? 15 : mid ? 11 : 8)); x.lineTo(px2, H - 3); x.stroke();
    if (major) {
      x.fillStyle = deg % 90 === 0 ? '#ffb469' : 'rgba(243,234,219,.78)';
      x.font = (deg % 90 === 0 ? '700 ' : '600 ') + (deg % 90 === 0 ? 12 : 10) + 'px ' + FONT_MONO;
      x.fillText(cards[deg], px2, 15);
    } else if (mid) {
      x.fillStyle = 'rgba(243,234,219,.42)'; x.font = '500 8px ' + FONT_MONO; x.fillText(String(deg), px2, 14);
    }
  }
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;
  const drawBlip = (wx, wz, col, r) => {
    const bearing = Math.atan2(wx - px, -(wz - pz)) * 180 / Math.PI;
    const rel = wrap(bearing - heading);
    if (Math.abs(rel) > 71) return;
    const px2 = W / 2 + rel * pxScale;
    x.save(); x.translate(px2, 33); x.rotate(Math.PI / 4);
    x.fillStyle = col; x.strokeStyle = 'rgba(9,11,18,.85)'; x.lineWidth = 1.2;
    x.beginPath(); x.rect(-r / 2, -r / 2, r, r); x.fill(); x.stroke(); x.restore();
  };
  for (const e of ECHOES) if (isBeaconActive(e)) drawBlip(e.pos[0], e.pos[1], e.id === G.targetId ? '#ffb469' : 'rgba(121,226,255,.75)', e.id === G.targetId ? 5.2 : 3.2);
  for (const a of anomalies) if (!a.cleared) drawBlip(a.x, a.z, '#ff66c4', 4.0);
  const nav = activeNavTarget();
  if (nav && (G.race.active || G.courier.active || G.gpsPos || sentinels.some(s => s.archetype === 'boss'))) drawBlip(nav.pos[0], nav.pos[1], nav.color, 5.8);
  x.fillStyle = '#ffb469';
  x.beginPath(); x.moveTo(W / 2 - 4, 0); x.lineTo(W / 2 + 4, 0); x.lineTo(W / 2, 6); x.closePath(); x.fill();
}

function roundRectPath(x, rx, ry, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  x.beginPath(); x.moveTo(rx + r, ry); x.arcTo(rx + w, ry, rx + w, ry + h, r); x.arcTo(rx + w, ry + h, rx, ry + h, r);
  x.arcTo(rx, ry + h, rx, ry, r); x.arcTo(rx, ry, rx + w, ry, r); x.closePath();
}

function nearestRoadCoord(v) {
  let best = 0, bd = Infinity;
  for (const r of ROADS) { const d = Math.abs(v - r); if (d < bd) { bd = d; best = r; } }
  return best;
}
function buildGpsRoutePoints(sx, sz, tx, tz) {
  const rx1 = nearestRoadCoord(sx), rz1 = nearestRoadCoord(sz);
  const rx2 = nearestRoadCoord(tx), rz2 = nearestRoadCoord(tz);
  if (Math.hypot(tx - sx, tz - sz) < 26) return [[sx, sz], [tx, tz]];
  if (Math.abs(sx - rx1) < Math.abs(sz - rz1)) {
    return [[sx, sz], [rx1, sz], [rx1, rz2], [tx, rz2], [tx, tz]];
  }
  return [[sx, sz], [sx, rz1], [rx2, rz1], [rx2, tz], [tx, tz]];
}

let lastBigMapTransform = null;
function drawCityMap(ctx, w, h, o) {
  const mini = !!o.mini;
  ctx.save();
  if (mini) { ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 0.5, 0, TAU); ctx.clip(); }
  ctx.fillStyle = '#080d17'; ctx.fillRect(0, 0, w, h);
  let scale, ox, oy;
  const pxCur = G.driving ? G.driving.x : G.pilotingHeli ? G.pilotingHeli.x : G.player.x;
  const pzCur = G.driving ? G.driving.z : G.pilotingHeli ? G.pilotingHeli.z : G.player.z;
  if (mini) {
    scale = o.scale || w / 138;
    ox = w / 2 - pxCur * scale; oy = h / 2 - pzCur * scale;
  } else {
    scale = Math.min((w - 46) / 410, (h - 38) / 468);
    ox = w / 2; oy = h / 2 - 29 * scale;
    lastBigMapTransform = { ox, oy, scale };
  }
  const X = v => ox + v * scale, Y = v => oy + v * scale;
  // water & pier
  const grad = ctx.createLinearGradient(0, Y(202), 0, Y(262));
  grad.addColorStop(0, '#123247'); grad.addColorStop(1, '#081826');
  ctx.fillStyle = grad; ctx.fillRect(X(-205), Y(202), 410 * scale, 62 * scale);
  ctx.fillStyle = 'rgba(128,99,70,.4)'; ctx.fillRect(X(-196), Y(194.5), 392 * scale, 7.5 * scale);
  ctx.fillStyle = '#5c4736'; ctx.fillRect(X(24), Y(202), 14 * scale, 51 * scale);
  // Offshore Detention Island (cx=-152, cz=231, 32x34m) & Causeway Bridge (x=-152, z=200..215)
  {
    const pLocked = !!(G.prison && G.prison.jailed && !G.prison.gateOpen);
    ctx.fillStyle = '#586272';
    ctx.fillRect(X(-155.3), Y(200), 6.6 * scale, 15.5 * scale);
    ctx.fillStyle = '#252d3c';
    roundRectPath(ctx, X(-168), Y(214), 32 * scale, 34 * scale, Math.max(1.5, 2.2 * scale));
    ctx.fill();
    ctx.strokeStyle = pLocked ? 'rgba(255,86,108,.85)' : 'rgba(121,226,255,.55)';
    ctx.lineWidth = Math.max(1.2, 1.4 * scale);
    ctx.stroke();
    ctx.fillStyle = pLocked ? '#ff4662' : '#6bffb8';
    ctx.fillRect(X(-155.4), Y(214.4), 6.8 * scale, Math.max(1.8, 1.6 * scale));
    const pxP = X(-152), pyP = Y(231);
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + (mini ? Math.max(9, 9.5 * scale * 0.45) : Math.max(10, 11.5 * scale)) + 'px ' + FONT_CN;
    const twP = ctx.measureText('拘留所').width;
    ctx.fillStyle = 'rgba(8,12,21,.72)';
    roundRectPath(ctx, pxP - twP / 2 - 5, pyP - 8, twP + 10, 16, 3); ctx.fill();
    ctx.fillStyle = pLocked ? '#ff9eb0' : '#bceeff';
    ctx.fillText('拘留所', pxP, pyP);
    ctx.restore();
  }
  // blocks
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const type = BLOCK_ROWS[r][c], key = TYPE_DIST[type], cx = CENTERS[c], cz = CENTERS[r];
    const bx = X(cx - 23), by = Y(cz - 23), bw = 46 * scale, bh = 46 * scale;
    ctx.fillStyle = DISTRICTS[key].map;
    roundRectPath(ctx, bx, by, bw, bh, Math.max(1.5, 2.6 * scale));
    ctx.globalAlpha = 0.84; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(243,234,219,.14)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.fillStyle = '#1d4b60'; ctx.beginPath(); ctx.arc(X(-42), Y(-163), 6.8 * scale, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(166,145,255,.55)'; ctx.lineWidth = Math.max(1.2, 1.4 * scale);
  ctx.strokeRect(X(-186), Y(-186), 372 * scale, 372 * scale);
  // ferris wheel
  {
    const wx = X(31), wy = Y(242), wr = Math.max(4, 12.8 * scale * 0.82);
    ctx.strokeStyle = '#79e2ff'; ctx.lineWidth = Math.max(1, 1.3 * scale); ctx.beginPath(); ctx.arc(wx, wy, wr, 0, TAU); ctx.stroke();
  }
  // Stunt jump ramps markers
  if (typeof STUNT_RAMPS !== 'undefined') {
    ctx.fillStyle = '#ffcf56';
    for (const rm of STUNT_RAMPS) {
      ctx.fillRect(X(rm.x) - 2, Y(rm.z) - 2, 4, 4);
    }
  }
  // GTA Street-Grid GPS Route Line
  const nav = activeNavTarget();
  if (nav) {
    const pts = buildGpsRoutePoints(pxCur, pzCur, nav.pos[0], nav.pos[1]);
    ctx.save();
    ctx.strokeStyle = nav.color || '#79e2ff';
    ctx.lineWidth = mini ? 2.4 : 2.8;
    ctx.shadowColor = nav.color || '#79e2ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    pts.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(X(pt[0]), Y(pt[1])); else ctx.lineTo(X(pt[0]), Y(pt[1])); });
    ctx.stroke();
    ctx.restore();
  }
  // district labels on bigmap
  if (!mini && w >= 420) {
    const labels = [
      ['旧城', -124, -124], ['中央公园', 0, -124], ['艺文区', 124, -124],
      ['中央商务区', 0, 0], ['夜市集', 124, 62], ['港湾', 0, 170]
    ];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [cn, wx, wz] of labels) {
      const px = X(wx), py = Y(wz);
      ctx.font = '700 ' + Math.max(11, 13 * scale) + 'px ' + FONT_CN;
      const tw = ctx.measureText(cn).width;
      ctx.fillStyle = 'rgba(8,12,21,.64)'; roundRectPath(ctx, px - tw / 2 - 7, py - 10, tw + 14, 20, 4); ctx.fill();
      ctx.fillStyle = 'rgba(243,234,219,.88)'; ctx.fillText(cn, px, py);
    }
  }
  // Vehicles, Rivals, Police & 5★ Chopper on radar
  for (const car of cars) {
    if (car.showcase || car === G.driving) continue;
    if (mini && Math.hypot(car.x - pxCur, car.z - pzCur) > 85) continue;
    ctx.fillStyle = car.owned ? '#8ce8bd' : 'rgba(243,234,219,.45)';
    ctx.fillRect(X(car.x) - 1.6, Y(car.z) - 1.6, 3.2, 3.2);
  }
  if (typeof rivalCars !== 'undefined') {
    for (const rv of rivalCars) {
      ctx.fillStyle = '#ff66c4';
      ctx.beginPath(); ctx.arc(X(rv.x), Y(rv.z), mini ? 3.5 : 4.5, 0, TAU); ctx.fill();
    }
  }
  const polRed = (Math.floor(state.time * 8) % 2) === 0;
  for (const pol of policeUnits) {
    ctx.fillStyle = polRed ? '#ff4662' : '#4298ff';
    ctx.beginPath(); ctx.arc(X(pol.x), Y(pol.z), mini ? 3.4 : 4.5, 0, TAU); ctx.fill();
  }
  if (typeof policeOfficers !== 'undefined') {
    for (const off of policeOfficers) {
      if (off.hp <= 0) continue;
      ctx.fillStyle = polRed ? '#4298ff' : '#ff4662';
      ctx.beginPath(); ctx.arc(X(off.x), Y(off.z), mini ? 2.5 : 3.4, 0, TAU); ctx.fill();
    }
  }
  if (typeof chopper !== 'undefined' && chopper.active) {
    ctx.strokeStyle = polRed ? '#ff4662' : '#79e2ff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(X(chopper.x), Y(chopper.z), mini ? 6 : 8, 0, TAU); ctx.stroke();
  }
  // Rooftop & Piloted World Helicopters radar blips
  for (const h of worldHelis) {
    if (h === G.pilotingHeli) continue;
    const hx = X(h.x), hy = Y(h.z), hr = mini ? 4.4 : 5.8;
    ctx.fillStyle = 'rgba(10,18,30,.78)';
    ctx.strokeStyle = '#62ecff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - hr * 0.45, hy - hr * 0.45); ctx.lineTo(hx - hr * 0.45, hy + hr * 0.45);
    ctx.moveTo(hx + hr * 0.45, hy - hr * 0.45); ctx.lineTo(hx + hr * 0.45, hy + hr * 0.45);
    ctx.moveTo(hx - hr * 0.45, hy); ctx.lineTo(hx + hr * 0.45, hy);
    ctx.stroke();
  }
  // Sightseeing Hot-Air Balloons radar blips (moored stations highlighted in gold)
  for (const b of balloons) {
    const bx = X(b.x), by = Y(b.z), br = mini ? 3.8 : 5.0;
    ctx.strokeStyle = b.moored ? '#ffcf56' : 'rgba(255,180,105,.78)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke();
    ctx.fillStyle = b.moored ? '#ffcf56' : '#ff9a52';
    ctx.beginPath(); ctx.arc(bx, by, br * 0.42, 0, TAU); ctx.fill();
  }
  // Shops & Penthouse
  for (const sh of SHOPS) {
    const sx = X(sh.pos[0]), sy = Y(sh.pos[1]);
    ctx.fillStyle = sh.id === 'penthouse' ? '#ffcf72' : '#38ccf5';
    ctx.strokeStyle = '#090b12'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, sy, mini ? 3.8 : 5.4, 0, TAU); ctx.fill(); ctx.stroke();
    if (!mini) {
      ctx.font = '700 10px ' + FONT_CN; ctx.fillStyle = sh.id === 'penthouse' ? '#ffe099' : '#9beeff'; ctx.textAlign = 'center';
      ctx.fillText(sh.cn.split(' · ')[0], sx, sy - 10);
    }
  }
  // Anomalies & Rooftop Caches
  for (const a of anomalies) {
    if (a.cleared) continue;
    const ax = X(a.x), ay = Y(a.z), r = mini ? 4.2 : 5.8;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(state.time * 1.2);
    ctx.fillStyle = '#ff66c4'; ctx.strokeStyle = '#090b12'; ctx.lineWidth = 1.2;
    ctx.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); ctx.strokeRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5);
    ctx.restore();
  }
  if (typeof rooftopCaches !== 'undefined') {
    for (const rc of rooftopCaches) {
      if (rc.collected) continue;
      ctx.fillStyle = '#ffe174';
      ctx.beginPath(); ctx.arc(X(rc.x), Y(rc.z), mini ? 2.2 : 3.1, 0, TAU); ctx.fill();
    }
  }
  for (let i = 0; i < SHARD_POSITIONS.length; i++) {
    if (G.shards.has(i)) continue;
    ctx.fillStyle = 'rgba(121,226,255,.88)';
    ctx.beginPath(); ctx.arc(X(SHARD_POSITIONS[i][0]), Y(SHARD_POSITIONS[i][1]), mini ? 1.6 : Math.max(2, 1.9 * scale), 0, TAU); ctx.fill();
  }
  for (const e of ECHOES) {
    if (e.final && !G.finalUnlocked && !G.echoes.has(e.id)) continue;
    const collected = G.echoes.has(e.id), active = isBeaconActive(e), isT = e.id === G.targetId;
    const ex = X(e.pos[0]), ey = Y(e.pos[1]);
    const r = (mini ? 4.0 : 5.2) * (isT ? 1.35 : 1);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.PI / 4);
    if (collected) { ctx.strokeStyle = 'rgba(243,234,219,.4)'; ctx.lineWidth = 1.2; ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); }
    else {
      ctx.fillStyle = isT ? '#ffb469' : (active ? '#ffcf9e' : 'rgba(243,234,219,.3)');
      ctx.strokeStyle = 'rgba(9,11,18,.8)'; ctx.lineWidth = 1.2;
      ctx.fillRect(-r, -r, r * 2, r * 2); ctx.strokeRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();
  }
  if (G.gpsPos) {
    ctx.strokeStyle = '#79e2ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(G.gpsPos[0]), Y(G.gpsPos[1]), mini ? 4.8 : 7.0, 0, TAU); ctx.stroke();
  }
  // Player arrow
  {
    const px = X(pxCur), py = Y(pzCur);
    const yawUse = G.driving ? G.driving.yaw : G.pilotingHeli ? G.pilotingHeli.yaw : G.cam.yaw;
    const fx = -Math.sin(yawUse), fz = -Math.cos(yawUse);
    const size = mini ? 7.5 : 9 * Math.max(1, scale);
    if (mini) {
      const ang = Math.atan2(-Math.cos(G.cam.yaw), -Math.sin(G.cam.yaw)), cone = 0.48, rad = Math.min(w, h) * 0.42;
      const grad2 = ctx.createRadialGradient(px, py, 2, px, py, rad);
      grad2.addColorStop(0, 'rgba(255,180,105,.22)'); grad2.addColorStop(1, 'rgba(255,180,105,0)');
      ctx.fillStyle = grad2; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, rad, ang - cone, ang + cone); ctx.closePath(); ctx.fill();
    }
    ctx.save(); ctx.translate(px, py);
    const nx = -fz, nz = fx;
    ctx.beginPath();
    ctx.moveTo(fx * size * 1.5, fz * size * 1.5);
    ctx.lineTo(-fx * size * 0.75 + nx * size * 0.72, -fz * size * 0.75 + nz * size * 0.72);
    ctx.lineTo(-fx * size * 0.3, -fz * size * 0.3);
    ctx.lineTo(-fx * size * 0.75 - nx * size * 0.72, -fz * size * 0.75 - nz * size * 0.72);
    ctx.closePath(); ctx.fillStyle = (G.driving || G.pilotingHeli) ? '#79e2ff' : '#f3eadb'; ctx.fill();
    ctx.strokeStyle = 'rgba(9,11,18,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawMinimap() {
  const cv = $('minimap'); const W = cv.clientWidth;
  if (W < 10) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(W * dpr)) { cv.width = cv.height = Math.round(W * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const zoom = G.driving ? W / 172 : W / 132;
  drawCityMap(x, W, W, { mini: true, scale: zoom });
}
function drawBigMap() {
  const cv = $('bigmap'); if (!cv) return;
  const rect = cv.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(rect.width * dpr) || cv.height !== Math.round(rect.height * dpr)) {
    cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
  }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCityMap(x, rect.width, rect.height, { mini: false });
}
function updateMapIfOpen() { if (G.mode === 'map') drawBigMap(); }

/* ---- Field Notes + Fast Travel & Landmark Directory ---- */
function refreshJournal() {
  const stats = $('notes-stats');
  stats.innerHTML = [
    ['回声 / 异象', hasOrdinary() + '/8 · ' + G.clearedAnoms.size + '/' + ANOMALY_ZONES.length],
    ['方斯 / 产业', '₣ ' + G.money.toLocaleString() + ' (+' + calcIncomePerMin() + '/m)'],
    ['座驾 / 特技', G.ownedCars.size + '/7 · 飞跃 ' + G.stuntsDone.size + '/' + STUNT_RAMPS.length],
    ['天台 / 里程', G.rooftops.size + '/12 · ' + (G.stats.meters / 1000).toFixed(2) + ' km']
  ].map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('');
  const w = WEATHER_PRESETS[G.weather] || WEATHER_PRESETS.afterglow;
  setText('notes-sub', '用时 ' + fmtTime(G.stats.time) + ' · ' + w.clock + ' · ' + w.cn);

  const list = $('echo-list'); list.innerHTML = '';
  const hubDiv = document.createElement('div');
  hubDiv.className = 'echo-entry';
  hubDiv.innerHTML = '<div class="ee-top"><span class="ee-place">MERIDIAN TRANSIT · 快速传送与店铺导航</span><span class="ee-state">点击即达</span></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:9px">' +
    SHOPS.map(s => '<button type="button" class="ee-track" style="margin-top:0" data-tp="' + s.pos[0] + ',' + s.pos[1] + ',' + s.cn.split(' · ')[0] + '">传送 · ' + s.cn.split(' · ')[0] + '</button>').join('') +
    (G.gpsPos ? '<button type="button" class="ee-track" style="margin-top:0;border-color:var(--cyan);color:var(--cyan)" data-cleargps="1">清除 GPS 标记</button>' : '') +
    '</div>';
  list.appendChild(hubDiv);

  const all = ORDINARY_ECHOES.concat([FINAL_ECHO]);
  for (const e of all) {
    if (e.final && !G.finalUnlocked && !G.echoes.has(e.id)) continue;
    const collected = G.echoes.has(e.id), active = isBeaconActive(e);
    const div = document.createElement('div');
    div.className = 'echo-entry' + (collected ? '' : ' locked') + (e.id === G.targetId ? ' current' : '');
    const place = e.place + (e.final ? ' · 终章' : '');
    if (collected) {
      div.innerHTML = '<div class="ee-top"><span class="ee-place">' + place + '</span><span class="ee-state">已聆听</span></div>' +
        '<div class="ee-title">' + e.title + '</div><div class="ee-text">' + e.text + '</div>' +
        '<button type="button" class="ee-track" data-tp="' + (e.pos[0] + 3) + ',' + (e.pos[1] + 3) + ',' + e.place + '">快速传送至此</button>';
    } else {
      const stTxt = active ? (e.id === G.targetId ? '追踪中' : '等待聆听') : '尚未出现';
      div.innerHTML = '<div class="ee-top"><span class="ee-place">' + place + '</span><span class="ee-state">' + stTxt + '</span></div>' +
        '<div class="ee-title">信号尚未解读</div>';
      if (active) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ee-track'; b.dataset.track = e.id;
        b.textContent = e.id === G.targetId ? '正在追踪' : 'GPS 追踪这处回声';
        if (e.id === G.targetId) b.disabled = true;
        div.appendChild(b);
      }
    }
    list.appendChild(div);
  }
  drawBigMap();
}

/* ---- Meridian OS 5-Tab Smartphone ([Tab]) ---- */
function togglePhone(force) {
  const want = typeof force === 'boolean' ? force : !G.phoneOpen;
  if (want && G.mode !== 'playing') return;
  G.phoneOpen = want;
  $('phone').classList.toggle('open', want);
  if (want) {
    releasePointerLock();
    renderPhoneBody();
  } else if (G.mode === 'playing') {
    requestLockSoft();
  }
  audioClick();
}

const ALL_CAR_KEYS = ['sport', 'super', 'offroad', 'moto', 'taxi', 'sedan', 'police'];
function renderPhoneBody() {
  const body = $('ph-body'); if (!body) return;
  document.querySelectorAll('.ph-tab').forEach(b => b.classList.toggle('on', b.dataset.ptab === G.phoneTab));
  setText('ph-money', '₣ ' + G.money.toLocaleString());
  body.innerHTML = '';

  if (G.phoneTab === 'garage') {
    for (const k of ALL_CAR_KEYS) {
      const def = VEHICLE_DEFS[k];
      if (!def) continue;
      const owned = G.ownedCars.has(k);
      const card = document.createElement('div'); card.className = 'ph-card';
      card.innerHTML = '<div class="ph-card-h"><b>' + def.cn + '</b><em>' + (owned ? (G.defaultCar === k ? '默认座驾' : '已拥有') : '₣ ' + def.price) + '</em></div>' +
        '<p>极速 ' + Math.round(def.maxSpd * 3.6) + ' km/h · 加速 ' + def.accel + ' · 改装加成 Lv.' + (G.tuning.engine + G.tuning.drift + G.tuning.nitro) + '</p>' +
        (owned
          ? '<button type="button" class="ph-btn" data-ph-summon="' + k + '">空投召唤并上车 [V]</button>'
          : '<button type="button" class="ph-btn amber" data-ph-gps="50.5,-22.5,新越车行">导航前往新越车行购买</button>');
      body.appendChild(card);
    }
  } else if (G.phoneTab === 'jobs') {
    // 1. World Boss Commission (Eclipse Colossus)
    const bossAlive = sentinels.some(s => s.archetype === 'boss' && s.hp > 0);
    const bCard = document.createElement('div'); bCard.className = 'ph-card';
    const ba = (typeof BOSS_ARENA !== 'undefined') ? BOSS_ARENA : { cn: '永夜钟楼巨像 · 异象领主', pos: [31, 206], reward: 2800 };
    bCard.innerHTML = '<div class="ph-card-h"><b>★ 世界领主 · ' + ba.cn + '</b><em>赏金 ₣ ' + ba.reward + '</em></div>' +
      '<p>8 米高双阶段巨像领主，进入裂隙自动切换异象领域！善用 [RMB/Q] 金环弹刀破韧与三元素环合反应！</p>' +
      '<button type="button" class="ph-btn amber" data-ph-boss="1">' + (bossAlive ? '传送前往领主战场' : '唤醒永夜钟楼巨像领主!') + '</button>';
    body.appendChild(bCard);

    // 2. Active Anomaly Rifts
    const openAnom = anomalies.filter(a => !a.cleared);
    const aCard = document.createElement('div'); aCard.className = 'ph-card';
    if (openAnom.length) {
      const nextA = openAnom[0];
      aCard.innerHTML = '<div class="ph-card-h"><b>异象收容 · ' + nextA.cn + '</b><em>赏金 ₣ ' + nextA.reward + '</em></div>' +
        '<p>剩余未收容裂隙：' + openAnom.length + ' / ' + ANOMALY_ZONES.length + '。辉光+绯刃=超载裂变 / 辉光+霜汐=棱镜折射 / 绯刃+霜汐=熵灭坍缩！</p>' +
        '<button type="button" class="ph-btn" data-ph-gps="' + nextA.x + ',' + nextA.z + ',' + nextA.cn + '">锁定异象 GPS 坐标</button>';
    } else {
      aCard.innerHTML = '<div class="ph-card-h"><b>全城异象已收容完毕!</b><em>' + ANOMALY_ZONES.length + ' / ' + ANOMALY_ZONES.length + '</em></div>' +
        '<button type="button" class="ph-btn amber" data-ph-resetanom="1">重新刷新全城异象裂隙</button>';
    }
    body.appendChild(aCard);

    // 3. 3-AI Rival Harbour Street GP
    const rCard = document.createElement('div'); rCard.className = 'ph-card';
    rCard.innerHTML = '<div class="ph-card-h"><b>港湾霓虹街头 GP (3 名 AI 劲敌)</b><em>冠军 ₣ 1,800</em></div>' +
      '<p>' + (G.race.best ? '最佳纪录：' + G.race.best.toFixed(1) + 's · ' : '') + '同场竞速绯刃 RX / 夜枭 V12 / 疾风 RZ，夺得第 1 名赢取 ₣ 1,800！</p>' +
      '<div style="display:flex;gap:6px"><button type="button" class="ph-btn" style="flex:1" data-ph-gps="31,186,港湾赛事起点">导航至起点</button>' +
      '<button type="button" class="ph-btn amber" style="flex:1" data-ph-race="1">' + (G.race.active ? '终止比赛' : '立即发车开赛') + '</button></div>';
    body.appendChild(rCard);

    // 4. VIP Taxi / Express Courier
    const cCard = document.createElement('div'); cCard.className = 'ph-card';
    cCard.innerHTML = '<div class="ph-card-h"><b>子午特快 · 街头急送/的士</b><em>赏金 ₣ 420~680</em></div>' +
      '<p>' + (G.courier.active ? '当前正在执行急送委托，请跟随青色 GPS 路线驾驶！' : '限时驾车接送夜归乘客或古董快件横穿子午城。') + '</p>' +
      '<button type="button" class="ph-btn" data-ph-courier="1">' + (G.courier.active ? '取消当前急送单' : '立即接取急送委托') + '</button>';
    body.appendChild(cCard);
  } else if (G.phoneTab === 'tycoon') {
    // Income Summary + Meridian Penthouse
    const ph = (typeof PROPERTIES !== 'undefined' && PROPERTIES.penthouse)
      ? PROPERTIES.penthouse
      : { id: 'penthouse', cn: '子午湾顶层豪宅 & 私人超跑展厅', price: 2400, pos: [-12, 189], desc: '海景 4 车位玻璃转盘超跑展厅 + 全城产业收益 +25%' };
    const sumCard = document.createElement('div'); sumCard.className = 'ph-card';
    sumCard.innerHTML = '<div class="ph-card-h"><b>子午城都市大亨资产</b><em>+₣ ' + calcIncomePerMin() + ' / 分钟</em></div>' +
      '<p>每 15 秒自动结算一次产业分红进入账户。购置顶层豪宅可获得 1.25× 全局分红加成与海景超跑展厅！</p>' +
      (G.penthouseOwned
        ? '<button type="button" class="ph-btn amber" data-ph-tp="' + ph.pos[0] + ',' + ph.pos[1] + ',子午湾顶层豪宅">✦ 已拥有豪宅 · 传送回私人展厅</button>'
        : '<button type="button" class="ph-btn amber" data-ph-buypenthouse="1">购置 ' + ph.cn + ' · ₣ ' + ph.price + '</button>');
    body.appendChild(sumCard);

    if (typeof BUSINESS_DEFS !== 'undefined') {
      for (const b of BUSINESS_DEFS) {
        const lv = G.businesses[b.id] || 0;
        const maxLv = b.maxLv || 5;
        const cost = getBusinessCost(b, lv);
        const card = document.createElement('div'); card.className = 'ph-card';
        card.innerHTML = '<div class="ph-card-h"><b>' + b.cn + ' · Lv.' + lv + '/' + maxLv + '</b><em>+₣' + (lv * b.baseIncome) + '/m</em></div>' +
          '<p>' + b.desc + '</p>' +
          (lv >= maxLv
            ? '<button type="button" class="ph-btn" disabled>✦ 已达顶级连锁规模</button>'
            : '<button type="button" class="ph-btn amber" data-ph-buybiz="' + b.id + '">' + (lv === 0 ? '投资收购' : '扩建至 Lv.' + (lv + 1)) + ' · ₣ ' + cost + '</button>');
        body.appendChild(card);
      }
    }
  } else if (G.phoneTab === 'env') {
    const rCard = document.createElement('div'); rCard.className = 'ph-card';
    rCard.innerHTML = '<div class="ph-card-h"><b>子午车载合成电台</b><em>快捷键 [B]</em></div>' +
      '<div style="display:grid;gap:6px;margin-top:4px">' +
      RADIO_STATIONS.map(st => '<button type="button" class="ph-btn' + (G.radioIdx === st.id ? ' amber' : '') + '" data-ph-radio="' + st.id + '">' + st.full + '</button>').join('') +
      '</div>';
    body.appendChild(rCard);

    const wCard = document.createElement('div'); wCard.className = 'ph-card';
    wCard.innerHTML = '<div class="ph-card-h"><b>动态都市天象控制</b><em>4 种实时天象</em></div>' +
      '<div style="display:grid;gap:6px;margin-top:4px">' +
      Object.values(WEATHER_PRESETS).map(wp => '<button type="button" class="ph-btn' + (G.weather === wp.id ? ' amber' : '') + '" data-ph-weather="' + wp.id + '">' + wp.clock + ' · ' + wp.cn + '</button>').join('') +
      '</div>';
    body.appendChild(wCard);
  } else {
    // gear: 6 Arc Discs + Photo Mode
    for (const d of ARC_DISCS) {
      const owned = G.ownedDiscs.has(d.id), eq = G.equippedDisc === d.id;
      const card = document.createElement('div'); card.className = 'ph-card';
      card.innerHTML = '<div class="ph-card-h"><b>' + d.cn + '</b><em>' + (eq ? '装配中' : owned ? '已解锁' : '余晖堂 ₣' + d.price) + '</em></div>' +
        '<p>' + d.bonus + '</p>' +
        (owned
          ? '<button type="button" class="ph-btn' + (eq ? ' amber' : '') + '" data-ph-disc="' + d.id + '">' + (eq ? '当前已装配' : '装配此弧盘') + '</button>'
          : '<button type="button" class="ph-btn" data-ph-gps="-48,-7.2,余晖堂古董店">导航前往余晖堂购置</button>');
      body.appendChild(card);
    }
    const pCard = document.createElement('div'); pCard.className = 'ph-card';
    pCard.innerHTML = '<div class="ph-card-h"><b>纯净漫游摄影模式</b><em>PHOTO</em></div><p>隐藏所有 HUD 界面，定格你的改装超跑、重力走墙、摩天轮与暮色霓虹。</p>' +
      '<button type="button" class="ph-btn amber" data-ph-photo="1">进入纯净摄影画面</button>';
    body.appendChild(pCard);
  }
}

/* ---- Interactive Shop & Penthouse Modals (Cafe, Garage, Penthouse) ---- */
function openShop(shopId) {
  if (G.mode !== 'playing' && G.mode !== 'shop') return;
  G.activeShop = shopId;
  G.phoneOpen = false; $('phone').classList.remove('open');
  G.mode = 'shop'; keys.clear(); releasePointerLock();
  syncModeUI(); renderShopContent(); audioClick();
}
function closeShop() {
  if (G.mode !== 'shop') return;
  G.activeShop = null; G.mode = 'playing';
  syncModeUI(); refreshHUDStatic(); requestLockSoft(); saveNow(); audioClick();
}
function renderShopContent() {
  const wrap = $('shop-content'); if (!wrap) return;
  setText('shop-money', '₣ ' + G.money.toLocaleString());
  wrap.innerHTML = '';

  if (G.activeShop === 'cafe') {
    $('shop-img').src = 'assets/npc_siye.jpg';
    setText('shop-en', 'EBON AFTERGLOW CAFE · 店长 司夜');
    setText('shop-title', '余晖堂 · 古董黑胶与异象事务所');
    setText('shop-quote', '“欢迎回到余晖堂。无论是能增幅异能的古董弧盘、都市产业投资，还是提神醒脑的夜航特调浓缩，这里都替你留着。”');

    const esp = document.createElement('div'); esp.className = 'sh-item';
    esp.innerHTML = '<div><h4>夜航特调双份浓缩</h4><p>立即回满小队生命值、直接注满 100% 环合终结技能量，并在 120 秒内移速与充能提升 25%。</p></div>' +
      '<button type="button" class="ph-btn amber" data-sh-espresso="1">' + (G.combat.buffT > 10 ? '状态生效中 (再次品尝 ₣ 60)' : '点一杯特调 · ₣ 60') + '</button>';
    wrap.appendChild(esp);

    for (const d of ARC_DISCS) {
      const owned = G.ownedDiscs.has(d.id), eq = G.equippedDisc === d.id;
      const el = document.createElement('div'); el.className = 'sh-item';
      el.innerHTML = '<div><h4>' + d.cn + '</h4><p>' + d.bonus + '</p></div>' +
        (owned
          ? '<button type="button" class="ph-btn' + (eq ? ' amber' : '') + '" data-sh-disc="' + d.id + '">' + (eq ? '✦ 当前已装配' : '立即装配') + '</button>'
          : '<button type="button" class="ph-btn amber" data-sh-buydisc="' + d.id + '">购置弧盘 · ₣ ' + d.price + '</button>');
      wrap.appendChild(el);
    }

    const ag = document.createElement('div'); ag.className = 'sh-item';
    ag.innerHTML = '<div><h4>异象猎人委托板 (' + G.clearedAnoms.size + ' / ' + ANOMALY_ZONES.length + ')</h4><p>刷新全城异象裂隙，或直接召唤 8 米永夜钟楼巨像领主进行高额赏金讨伐！</p></div>' +
      '<div style="display:flex;gap:6px"><button type="button" class="ph-btn" style="flex:1" data-sh-resetanom="1">刷新异象裂隙</button>' +
      '<button type="button" class="ph-btn amber" style="flex:1" data-sh-boss="1">讨伐永夜巨像</button></div>';
    wrap.appendChild(ag);
  } else if (G.activeShop === 'garage') {
    $('shop-img').src = 'assets/keyart_drift.jpg';
    setText('shop-en', 'XINYUE AUTO & UNDERGROUND TUNING · 首席技师 阿哲');
    setText('shop-title', '新越车行 · 街头超载改装工坊');
    setText('shop-quote', '“TerraX 4x4 战术越野与 Regalia V12 超跑都已到店！调校好 LSD 差速器和氮气，飞跃 10 座特技跳台甩开 5★ 警用直升机吧！”');

    const paintDiv = document.createElement('div'); paintDiv.className = 'sh-item';
    paintDiv.innerHTML = '<div><h4>全车定制烤漆 & 紧急消星</h4><p>实时更换个人座驾与顶层展厅车漆配色；若正被通缉，可一键改色立即消除全部星级。</p>' +
      '<div class="sh-swatches">' +
      PAINT_PRESETS.map((pt, idx) => '<button type="button" class="sw-dot' + (G.carPaintIdx === idx ? ' on' : '') + '" title="' + pt.cn + '" style="background:' + pt.hex + '" data-sh-paint="' + idx + '"></button>').join('') +
      '</div></div>' +
      '<button type="button" class="ph-btn' + (G.heat > 0 ? ' amber' : '') + '" data-sh-clearheat="1">' + (G.heat > 0 ? '紧急喷漆消除 ' + G.heat + '★ 通缉 · ₣ 150' : '当前无通缉记录') + '</button>';
    wrap.appendChild(paintDiv);

    const tuneMeta = [
      ['engine', '引擎与变速箱调校', '大幅提升全系个人座驾极速、起步扭矩与飞跃初速度', [350, 700, 1200]],
      ['drift',  'LSD 限滑漂移差速器', '优化手刹起漂响应、漂移控弯弧线与积分倍率', [300, 650, 1050]],
      ['nitro',  '双联氮气推进系统 (NOS)', '强化 Shift 氮气爆发推力与漂移/破坏回气速度', [320, 680, 1100]]
    ];
    for (const [tk, title, desc, costs] of tuneMeta) {
      const lv = G.tuning[tk] || 0;
      const el = document.createElement('div'); el.className = 'sh-item';
      el.innerHTML = '<div><h4>' + title + ' · Stage ' + lv + '/3</h4><p>' + desc + '</p></div>' +
        (lv >= 3
          ? '<button type="button" class="ph-btn amber" disabled>✦ 已达顶级赛道规格</button>'
          : '<button type="button" class="ph-btn amber" data-sh-tune="' + tk + '">升级至 Stage ' + (lv + 1) + ' · ₣ ' + costs[lv] + '</button>');
      wrap.appendChild(el);
    }

    for (const k of ['sport', 'super', 'offroad', 'moto', 'taxi', 'sedan', 'police']) {
      const def = VEHICLE_DEFS[k]; if (!def) continue;
      const owned = G.ownedCars.has(k);
      const el = document.createElement('div'); el.className = 'sh-item';
      el.innerHTML = '<div><h4>' + def.cn + '</h4><p>原厂极速 ' + Math.round(def.maxSpd * 3.6) + ' km/h · 加速 ' + def.accel + ' · 转向 ' + def.steer.toFixed(1) + '</p></div>' +
        (owned
          ? '<button type="button" class="ph-btn" data-sh-driveout="' + k + '">直接驾驶出库</button>'
          : '<button type="button" class="ph-btn amber" data-sh-buycar="' + k + '">买断产权并提车 · ₣ ' + def.price + '</button>');
      wrap.appendChild(el);
    }
  } else if (G.activeShop === 'penthouse') {
    $('shop-img').src = 'assets/keyart_shop.jpg';
    setText('shop-en', 'MERIDIAN PENTHOUSE & SUPERCAR SHOWROOM · 私人海景展厅');
    setText('shop-title', '子午湾顶层豪宅 · 4 车位超跑玻璃展厅');
    const ph = (typeof PROPERTIES !== 'undefined' && PROPERTIES.penthouse)
      ? PROPERTIES.penthouse
      : { id: 'penthouse', cn: '子午湾顶层豪宅', price: 2400 };
    setText('shop-quote', G.penthouseOwned
      ? '“欢迎回家，馆长。四座海景旋转玻璃展台已为您陈列私人定制座驾，所有都市产业均享受 1.25× 顶级分红。”'
      : '“俯瞰子午湾摩天轮的顶级海景私人豪宅，自带 4 座旋转超跑玻璃展台，购置后永久提升全城产业收益 +25%。”');

    if (!G.penthouseOwned) {
      const buyEl = document.createElement('div'); buyEl.className = 'sh-item';
      buyEl.innerHTML = '<div><h4>购置永久产权 · ' + ph.cn + '</h4><p>解锁 4 车位海景旋转超跑展厅、套房深度休整增益以及全城都市产业 +25% 永久被动收益！</p></div>' +
        '<button type="button" class="ph-btn amber" data-sh-buypenthouse="1">支付 ₣ ' + ph.price + ' 立即签约入主</button>';
      wrap.appendChild(buyEl);
    } else {
      const restEl = document.createElement('div'); restEl.className = 'sh-item';
      restEl.innerHTML = '<div><h4>海景套房深度休整 · 免费</h4><p>瞬间恢复 100% 小队生命与环合终结技能量，清除所有通缉星级，并赋予 180 秒异能超载状态！</p></div>' +
        '<button type="button" class="ph-btn amber" data-sh-rest="1">✦ 享用套房休整增益</button>';
      wrap.appendChild(restEl);

      const showEl = document.createElement('div'); showEl.className = 'sh-item';
      showEl.innerHTML = '<div><h4>私人超跑展厅车漆 & 转盘轮换</h4><p>切换定制涂装并实时刷新广场上 4 座旋转玻璃展台陈列的个人超跑！</p>' +
        '<div class="sh-swatches">' +
        PAINT_PRESETS.map((pt, idx) => '<button type="button" class="sw-dot' + (G.carPaintIdx === idx ? ' on' : '') + '" title="' + pt.cn + '" style="background:' + pt.hex + '" data-sh-paint="' + idx + '"></button>').join('') +
        '</div></div>' +
        '<button type="button" class="ph-btn" data-sh-swapshow="1">轮换展台主位超跑</button>';
      wrap.appendChild(showEl);

      const divEl = document.createElement('div'); divEl.className = 'sh-item';
      divEl.innerHTML = '<div><h4>都市产业分红终端 (+₣' + calcIncomePerMin() + '/m)</h4><p>直接管理你的子午城商业版图，或领取一笔即时产业加速红利。</p></div>' +
        '<button type="button" class="ph-btn amber" data-sh-opentycoon="1">打开手机「都市产业」面板</button>';
      wrap.appendChild(divEl);
    }
  }
}

/* ==========================================================================
   11. SCREEN FLOW & SETTINGS
   ========================================================================== */
function resizeRenderer(force) {
  if (!gl) return;
  const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
  const s = Math.min(window.devicePixelRatio || 1, G.profile.dpr) * G.profile.scale;
  let W = Math.max(2, Math.round(cw * s)), H = Math.max(2, Math.round(ch * s));
  const maxDim = 3200;
  if (Math.max(W, H) > maxDim) { const f = maxDim / Math.max(W, H); W = Math.max(2, Math.round(W * f)); H = Math.max(2, Math.round(H * f)); }
  if (force || canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; rebuildTargets(); }
}
function applyQualitySetting(name) {
  G.qualityName = name; G.settings.quality = name; G.profile = resolveQuality(name);
  saveSettings(); resizeRenderer(true); updateSettingsUI();
  if (G.mode === 'title') updateTitleCamera(0);
  else if (G.mode === 'playing') selectLights(G.player.x, G.player.z);
  if (G.mode === 'map') drawBigMap();
}
function setPhotoMode(on) {
  G.photoMode = !!on;
  document.body.classList.toggle('photo-mode', G.photoMode);
  if (G.photoMode && G.phoneOpen) togglePhone(false);
}
function syncModeUI() {
  const inGame = G.mode !== 'title' && G.mode !== 'boot';
  $('hud').classList.toggle('on', inGame);
  $('touch').classList.toggle('on', G.mode === 'playing' && isTouch && !G.phoneOpen);
  $('title').classList.toggle('open', G.mode === 'title');
  $('pause').classList.toggle('open', G.mode === 'paused');
  $('fieldnotes').classList.toggle('open', G.mode === 'map');
  $('ending').classList.toggle('open', G.mode === 'ending');
  $('shop-screen').classList.toggle('open', G.mode === 'shop');
  if (G.mode !== 'playing') { G.phoneOpen = false; $('phone').classList.remove('open'); }
  document.body.classList.toggle('is-touch', isTouch);
  G.showPlayer = inGame;
  if (G.mode !== 'playing') { $('prompt').classList.remove('on'); $('t-listen').classList.remove('ready'); $('lock-hint').classList.remove('on'); }
}
function refreshTitle() {
  const save = readSave(); G.titleSaveData = save;
  const cont = $('btn-continue'), nw = $('btn-new'), ts = $('title-save');
  cont.hidden = !save; cont.classList.toggle('primary', !!save);
  nw.classList.toggle('primary', !save);
  nw.innerHTML = (save ? '重新开始' : '进入子午城') + '<small>' + (save ? 'NEW CITY' : 'ENTER CITY') + '</small>';
  if (save) {
    const found = save.echoes.filter(id => ORDINARY_ECHOES.some(e => e.id === id)).length;
    const anomN = (save.clearedAnoms || []).length;
    ts.textContent = '上次存档 · ' + DISTRICTS[districtAt(save.x, save.z)].cn + ' · ₣ ' + (save.money ?? 1200) + ' · 回声 ' + found + '/8 · 异象 ' + anomN + '/' + ANOMALY_ZONES.length;
  } else ts.textContent = '子午城 3.2 · 19:48 · 观光热气球 / 天台直升机 / 互动市民 / 重力走墙';
}
function resetProgress() {
  G.echoes = new Set(); G.shards = new Set(); G.clearedAnoms = new Set();
  G.rooftops = new Set(); G.stuntsDone = new Set(); G.bossCleared = 0;
  G.finalUnlocked = false; G.finalDone = false;
  G.money = 1200; G.activeHero = 'zero';
  G.ownedCars = new Set(['sedan', 'sport']); G.defaultCar = 'sport'; G.carPaintIdx = 0;
  G.tuning = { engine: 0, drift: 0, nitro: 0 };
  G.ownedDiscs = new Set(['chronos']); G.equippedDisc = 'chronos';
  G.businesses = { cafe_biz: 1, garage_biz: 0, club_biz: 0, tram_biz: 0 };
  G.penthouseOwned = false; G.tycoonTimer = 0;
  G.weather = 'afterglow'; G.radioIdx = 2;
  G.driving = null; G.ridingTram = null; G.ridingBalloon = null; G.ridingGondola = null; G.pilotingHeli = null;
  G.lockTarget = null; G.grappleCandidate = null;
  G.heat = 0; G.heatLoseT = 0; G.buildingDamage = 0; G.buildingWarned = false;
  G.prison = { jailed: false, breakingOut: false, gateOpen: true, quotaDone: 0, quotaReq: 3, activeStation: 0, workCd: 0, transformerHp: 120 };
  if (typeof policeOfficers !== 'undefined') policeOfficers.length = 0;
  if (typeof prisonGateCollider !== 'undefined' && prisonGateCollider) prisonGateCollider.h = 0;
  const _phReset = $('prison-hud'); if (_phReset) _phReset.classList.remove('on', 'breakout');
  G.gpsPos = null; G.chaosCombo = 0; G.chaosTimer = 0;
  if (typeof chopper !== 'undefined') chopper.active = false;
  if (typeof rivalCars !== 'undefined') rivalCars.length = 0;
  G.race = { active: false, idx: 0, time: 0, best: 0, rank: 1 };
  G.courier = { active: false, stage: 'pickup', pick: [0, 0], drop: [0, 0], timeLeft: 0, reward: 0, label: '' };
  G.combat = {
    dashCd: 0, dashT: 0, dashDirX: 0, dashDirZ: 0, invulnT: 0, hurtQuietT: 0,
    slowMoT: 0, stuntSlowT: 0, hitstopT: 0, parryWinT: 0, parryCd: 0,
    atkCd: 0, combo: 0, swingT: 0, skillCd: 0, res: 55, buffT: 0,
    comboHits: 0, comboTimer: 0, comboRank: 'D', lastReact: '', lastReactT: 0
  };
  G.stats = { time: 0, meters: 0 };
  G.visited = new Set(); G.district = districtAt(SPAWN.x, SPAWN.z); G.visited.add(G.district);
  G.targetId = 'core'; G.nearEcho = null; G.nearPrompt = null;
  Object.assign(G.player, {
    x: SPAWN.x, y: 0, z: SPAWN.z, vx: 0, vz: 0, vy: 0, face: SPAWN.yaw,
    grounded: true, flying: false, phase: 0, stepIndex: 0, speed: 0, hp: 100, maxHp: 100,
    wallRunning: false, wallNormal: [0, 0], wallTopY: 0, wallKickCd: 0, wallStepT: 0,
    wallPhase: 0, wallMoveBlend: 0, wallMoveAngle: 0,
    grapple: null, grappleCd: 0, plunging: false, plungeStartY: 0
  });
  G.cam.yaw = SPAWN.yaw; G.cam.pitch = SPAWN.pitch; G.cam.curDist = 5.4; G.cam.roll = 0; G.cam.shake = 0;
  G.chr.bob = 0; G.chr.legL = 0; G.chr.legR = 0; G.chr.armL = 0; G.chr.armR = 0; G.chr.swing = 0;
  if (typeof rooftopCaches !== 'undefined') for (const rc of rooftopCaches) rc.collected = false;
  state.domainAmt = 0; state.wallRunAmt = 0;
  initCars();
  initPeds();
  initBalloons();
  setupAnomalies();
  updateAnomalyVisuals();
  safeRemove(SAVE_KEY);
}
function applySaveToState(s) {
  resetProgress();
  G.echoes = new Set(s.echoes || []); G.shards = new Set(s.shards || []); G.clearedAnoms = new Set(s.clearedAnoms || []);
  G.rooftops = new Set(s.rooftops || []); G.stuntsDone = new Set(s.stuntsDone || []); G.bossCleared = s.bossCleared || 0;
  G.finalDone = !!s.finalDone;
  G.finalUnlocked = !!s.finalUnlocked || G.finalDone || ORDINARY_ECHOES.every(e => G.echoes.has(e.id));
  if (G.finalDone) G.echoes.add('afterglow');
  if (typeof s.money === 'number') G.money = Math.max(0, s.money);
  if (SQUAD_DEFS.some(h => h.id === s.activeHero)) G.activeHero = s.activeHero;
  if (Array.isArray(s.ownedCars)) s.ownedCars.forEach(k => { if (VEHICLE_DEFS[k]) G.ownedCars.add(k); });
  if (VEHICLE_DEFS[s.defaultCar]) G.defaultCar = s.defaultCar;
  G.carPaintIdx = clamp(s.carPaintIdx | 0, 0, PAINT_PRESETS.length - 1);
  if (s.tuning && typeof s.tuning === 'object') {
    G.tuning.engine = clamp(s.tuning.engine | 0, 0, 3);
    G.tuning.drift = clamp(s.tuning.drift | 0, 0, 3);
    G.tuning.nitro = clamp(s.tuning.nitro | 0, 0, 3);
  }
  if (Array.isArray(s.ownedDiscs)) s.ownedDiscs.forEach(id => { if (ARC_DISCS.some(d => d.id === id)) G.ownedDiscs.add(id); });
  if (G.ownedDiscs.has(s.equippedDisc)) G.equippedDisc = s.equippedDisc;
  if (s.businesses && typeof s.businesses === 'object') {
    for (const k of Object.keys(G.businesses)) {
      if (typeof s.businesses[k] === 'number') G.businesses[k] = clamp(s.businesses[k] | 0, 0, 5);
    }
  }
  G.penthouseOwned = !!s.penthouseOwned;
  if (WEATHER_PRESETS[s.weather]) G.weather = s.weather;
  if (typeof s.radioIdx === 'number') G.radioIdx = clamp(s.radioIdx | 0, 0, 3);
  G.race.best = +s.raceBest || 0;
  G.stats = { time: Math.max(0, +s.time || 0), meters: Math.max(0, +s.meters || 0) };
  G.visited = new Set((Array.isArray(s.visited) ? s.visited : []).filter(k => DISTRICTS[k]));
  G.player.x = clamp(+s.x || SPAWN.x, -CITY.boundX, CITY.boundX);
  G.player.z = clamp(+s.z || SPAWN.z, -CITY.boundX, 250.4);
  G.player.face = +s.face || SPAWN.yaw;
  G.cam.yaw = +s.camYaw || SPAWN.yaw; G.cam.pitch = clamp(+s.camPitch || SPAWN.pitch, -0.18, 0.95);
  G.district = districtAt(G.player.x, G.player.z); G.visited.add(G.district);
  if (typeof rooftopCaches !== 'undefined') for (const rc of rooftopCaches) rc.collected = G.rooftops.has(rc.id);
  syncShowroomCars();
  setupAnomalies(); updateAnomalyVisuals();
  const t = ECHOES.find(e => e.id === s.targetId && isBeaconActive(e));
  if (t) G.targetId = t.id;
  else if (G.finalDone) G.targetId = null;
  else pickAutoTarget();
}
function startRun(useSave, save) {
  clearTimeout(endingTimer); closeSheet(); setPhotoMode(false);
  keys.clear(); G.touchJoy.x = 0; G.touchJoy.y = 0; G.touchSprint = false;
  G.cameraBlend = { t: 0, dur: 1.65, fromEye: G.camera.eye.slice(), fromTarget: G.camera.target.slice(), fromFov: G.camera.fov };
  G.mode = 'playing'; G.started = true; G.nearEcho = null; G.nearPrompt = null;
  if (useSave && save) applySaveToState(save); else resetProgress();
  hideEchoCard(); hideLocBanner(); $('notice').classList.remove('on');
  document.body.classList.toggle('is-touch', isTouch);
  syncModeUI();
  refreshHUDStatic(); updateBeaconVisuals(); updateShardVisuals(); updateAnomalyVisuals(); selectLights(G.player.x, G.player.z);
  G.lightT = 0.25; G.autoSaveT = 0;
  if (!useSave) showLocBanner(G.district);
  ensureAudio(); requestLockSoft();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  canvas.focus({ preventScroll: true });
  saveNow();
}
function pauseGame() {
  if (G.mode !== 'playing') return;
  if (G.photoMode) { setPhotoMode(false); return; }
  G.mode = 'paused'; keys.clear(); G.touchJoy.x = 0; G.touchJoy.y = 0; G.touchSprint = false;
  G.player.vx = 0; G.player.vz = 0;
  G.joyPointer = null; G.lookPointer = null; $('stick-knob').style.transform = 'translate(0,0)';
  saveNow(); syncModeUI(); releasePointerLock();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function resumeGame() {
  if (G.mode !== 'paused') return;
  closeSheet();
  G.mode = 'playing'; syncModeUI(); refreshHUDStatic(); requestLockSoft();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  canvas.focus({ preventScroll: true });
}
function openMap() {
  if (G.mode === 'playing') G.mapReturn = 'playing';
  else if (G.mode === 'paused') G.mapReturn = 'paused';
  else return;
  const wasPlaying = G.mode === 'playing';
  G.mode = 'map'; keys.clear(); G.touchJoy.x = 0; G.touchJoy.y = 0; G.touchSprint = false;
  G.player.vx = 0; G.player.vz = 0;
  if (wasPlaying) { releasePointerLock(); closeSheet(); }
  syncModeUI(); refreshJournal();
  requestAnimationFrame(() => { drawBigMap(); });
}
function closeMap() {
  if (G.mode !== 'map') return;
  const ret = G.mapReturn;
  if (ret === 'paused') { G.mode = 'paused'; syncModeUI(); }
  else { G.mode = 'playing'; syncModeUI(); refreshHUDStatic(); requestLockSoft(); }
  audioClick();
}
function openEnding() {
  if (G.mode === 'title' || G.mode === 'boot' || G.mode === 'ending') return;
  G.mode = 'ending'; keys.clear(); G.touchJoy.x = 0; G.touchJoy.y = 0;
  releasePointerLock(); closeSheet();
  const t = fmtTime(G.stats.time), km = (G.stats.meters / 1000).toFixed(2);
  $('ending-text').textContent = FINAL_ECHO.text + ' 你听完了子午城今晚所有的旧事，而霓虹街道、重力天台、改装超跑与异象领主仍在等待你的下一程。';
  $('ending-stats').innerHTML = [
    ['用时', t], ['总里程', km + ' km'], ['异象 / 领主', G.clearedAnoms.size + '/6 · 领主×' + G.bossCleared], ['方斯资产', '₣ ' + G.money]
  ].map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('');
  const seal = (G.clearedAnoms.size >= 4 || G.bossCleared >= 1 || G.penthouseOwned) ? '异环' : '夜行';
  $('ending-seal-word').textContent = seal;
  $('ending-seal-note').textContent = seal === '异环' ? '子午城 · 传奇异象猎人与都市大亨' : '子午城 · 今夜的最后一位夜行人';
  syncModeUI(); saveNow(); audioCollect(true);
  hideEchoCard();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function continueAfterEnding() {
  if (G.mode !== 'ending') return;
  G.mode = 'playing'; G.targetId = null; syncModeUI(); refreshHUDStatic(); requestLockSoft(); saveNow();
  canvas.focus({ preventScroll: true });
}
function enterTitle() {
  if (G.mode !== 'title') { saveNow(); }
  clearTimeout(endingTimer); closeSheet(); setPhotoMode(false); keys.clear();
  G.mode = 'title'; G.started = false; G.showPlayer = false; G.cameraBlend = null;
  G.driving = null; G.ridingTram = null; G.ridingBalloon = null; G.ridingGondola = null; G.pilotingHeli = null;
  G.buildingDamage = 0; G.buildingWarned = false;
  if (G.prison) { G.prison.jailed = false; G.prison.breakingOut = false; G.prison.gateOpen = false; }
  if (typeof policeOfficers !== 'undefined') policeOfficers.length = 0;
  if (typeof prisonGateCollider !== 'undefined' && prisonGateCollider) prisonGateCollider.h = 0;
  const prisonHudEl = $('prison-hud'); if (prisonHudEl) prisonHudEl.classList.remove('on', 'breakout');
  G.touchJoy.x = 0; G.touchJoy.y = 0; G.touchSprint = false; G.joyPointer = null; G.lookPointer = null;
  releasePointerLock(); hideEchoCard(); hideLocBanner(); $('notice').classList.remove('on');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  refreshTitle(); syncModeUI(); G.titleT = 0; updateTitleCamera(0); selectLights(-8, 5);
}
function openSheet(tab, source) {
  G.sheetOpen = true; G.sheetSource = source || 'title';
  $('sheet').classList.add('open'); $('sheet').setAttribute('aria-hidden', 'false');
  selectSheetTab(tab || 'settings'); updateSettingsUI();
  try { document.querySelector('.tab[aria-selected="true"]').focus({ preventScroll: true }); } catch (e) {}
}
function closeSheet() {
  if (!G.sheetOpen) return;
  G.sheetOpen = false; $('sheet').classList.remove('open'); $('sheet').setAttribute('aria-hidden', 'true');
  saveSettings(); blurActive();
}
function selectSheetTab(tab) {
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  document.querySelectorAll('.sheet-body').forEach(p => { p.hidden = p.dataset.pane !== tab; });
}
function updateSettingsUI() {
  const s = G.settings;
  const sens = $('s-sens'), vol = $('s-vol'), fov = $('s-fov'), spd = $('s-speed');
  if (sens) {
    sens.value = s.sens; $('o-sens').textContent = Number(s.sens).toFixed(2) + '×';
    if (spd) { spd.value = s.speedMult; $('o-speed').textContent = Number(s.speedMult).toFixed(1) + '×'; }
    vol.value = s.volume; $('o-vol').textContent = Math.round(s.volume) + '%';
    fov.value = s.fov; $('o-fov').textContent = Math.round(s.fov) + '°';
    $('btn-invert').setAttribute('aria-pressed', String(!!s.invertY));
    $('btn-invert').querySelector('span').textContent = s.invertY ? '开' : '关';
    document.querySelectorAll('#q-buttons button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.q === G.qualityName)));
    const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    $('btn-fullscreen').textContent = fs ? '退出全屏' : '进入全屏';
  }
  syncMoveHUD();
}
function toggleFullscreen() {
  const el = document.documentElement;
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (!fs) {
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fn) { try { const p = fn.call(el); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  } else {
    const fn = document.exitFullscreen || document.webkitExitFullscreen;
    if (fn) { try { fn.call(document); } catch (e) {} }
  }
}
function updateTitleCamera(dt) {
  if (dt) G.titleT += dt;
  const t = G.titleT;
  const ang = 0.28 + Math.sin(t * 0.028) * 0.42;
  const rad = 190 + Math.sin(t * 0.021) * 6;
  G.camera.eye = [Math.sin(ang) * rad, 92 + Math.sin(t * 0.05) * 5, 12 + Math.cos(ang) * rad];
  G.camera.target = [-8, 54, -8];
  G.camera.fov = 54;
}

/* ==========================================================================
   12. PROCEDURAL WEB AUDIO ENGINE — Parry Chime, Engine RPM, Drift, Siren, Chopper & 3 FM Radio
   ========================================================================== */
const AU = {
  ctx: null, master: null, conv: null, noiseBuf: null, chimeTimer: null,
  engOsc1: null, engOsc2: null, engGain: null, engFilter: null,
  skidGain: null, skidFilter: null,
  sirenOsc: null, sirenGain: null,
  rotorOsc: null, rotorGain: null,
  radioTimer: null, radioStep: 0
};
function initAudio() {
  if (AU.ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    const ctx = new AC(); AU.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = Math.pow(G.settings.volume / 100, 1.2) * 0.9; master.connect(ctx.destination); AU.master = master;
    const len = Math.floor(ctx.sampleRate * 2.5), imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = imp.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    const conv = ctx.createConvolver(); conv.buffer = imp; AU.conv = conv;
    const wet = ctx.createGain(); wet.gain.value = 0.45; conv.connect(wet); wet.connect(master);
    const nlen = Math.floor(ctx.sampleRate * 3), nb = ctx.createBuffer(1, nlen, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1; AU.noiseBuf = nb;

    // Ambient twilight breeze & pad
    const wind = ctx.createBufferSource(); wind.buffer = nb; wind.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 360; wf.Q.value = 0.65;
    const wg = ctx.createGain(); wg.gain.value = 0.016; wind.connect(wf); wf.connect(wg); wg.connect(master); wind.start();

    const padBus = ctx.createGain(); padBus.gain.value = 0.36; AU.padBus = padBus;
    const padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 460; padFilter.Q.value = 0.4;
    padBus.connect(padFilter); padFilter.connect(master);
    for (const [freq, g, type] of [[73.42, 0.042, 'sine'], [110, 0.028, 'triangle'], [146.83, 0.024, 'sine'], [220, 0.018, 'triangle'], [293.66, 0.014, 'sine']]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
      const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(padBus); o.start();
    }

    // Continuous Vehicle Engine Dual-Oscillator RPM Synth
    const e1 = ctx.createOscillator(), e2 = ctx.createOscillator();
    e1.type = 'sawtooth'; e2.type = 'triangle';
    e1.frequency.value = 55; e2.frequency.value = 110;
    const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 260; ef.Q.value = 2.2;
    const eg = ctx.createGain(); eg.gain.value = 0.0;
    e1.connect(ef); e2.connect(ef); ef.connect(eg); eg.connect(master);
    e1.start(); e2.start();
    AU.engOsc1 = e1; AU.engOsc2 = e2; AU.engFilter = ef; AU.engGain = eg;

    // Continuous Drift Tire Screech Bandpass Noise
    const sk = ctx.createBufferSource(); sk.buffer = nb; sk.loop = true;
    const skf = ctx.createBiquadFilter(); skf.type = 'bandpass'; skf.frequency.value = 1350; skf.Q.value = 5.5;
    const skg = ctx.createGain(); skg.gain.value = 0.0;
    sk.connect(skf); skf.connect(skg); skg.connect(master); sk.start();
    AU.skidFilter = skf; AU.skidGain = skg;

    // Police Pursuit Siren Synth
    const sir = ctx.createOscillator(); sir.type = 'triangle'; sir.frequency.value = 680;
    const sirG = ctx.createGain(); sirG.gain.value = 0.0;
    sir.connect(sirG); sirG.connect(master); sir.start();
    AU.sirenOsc = sir; AU.sirenGain = sirG;

    // 5★ Helicopter Rotor Thump Synth
    const rot = ctx.createOscillator(); rot.type = 'sawtooth'; rot.frequency.value = 34;
    const rotF = ctx.createBiquadFilter(); rotF.type = 'lowpass'; rotF.frequency.value = 110;
    const rotG = ctx.createGain(); rotG.gain.value = 0.0;
    rot.connect(rotF); rotF.connect(rotG); rotG.connect(master); rot.start();
    AU.rotorOsc = rot; AU.rotorGain = rotG;

    AU.radioTimer = setInterval(tickProceduralRadio, 130);
    AU.chimeTimer = setInterval(() => {
      if (!AU.ctx || AU.ctx.state !== 'running' || G.radioIdx !== 0) return;
      if (Math.random() < 0.75) {
        const scale = [293.66, 349.23, 392, 440, 523.25, 587.33];
        bell(scale[Math.floor(Math.random() * scale.length)], ctx.currentTime + 0.05, 3.2, 0.02);
      }
    }, 8200);
  } catch (e) { console.warn('audio init failed', e); }
}
function ensureAudio() { initAudio(); if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {}); }

function tickProceduralRadio() {
  const ctx = AU.ctx;
  if (!ctx || ctx.state !== 'running' || G.mode !== 'playing' || G.radioIdx === 0) return;
  const st = G.radioIdx, step = AU.radioStep++ % 32, t = ctx.currentTime + 0.01;
  const volMul = G.driving ? 1.0 : 0.58;
  if (AU.padBus) AU.padBus.gain.setTargetAtTime(st === 0 ? 0.36 : 0.10, t, 0.2);

  if (st === 1) {
    const chords = [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 349.2], [196.0, 246.9, 293.7, 392.0]];
    if (step % 8 === 0) {
      const ch = chords[Math.floor(step / 8) % 4];
      ch.forEach(f => bell(f, t, 1.05, 0.016 * volMul, 'sine'));
    }
    if (step % 8 === 0 || step % 8 === 5) synthKick(t, 95, 0.032 * volMul);
    if (step % 8 === 4) noiseBurst(1800, 1.4, 0.012 * volMul, 0.08);
    if (step % 2 === 0) noiseBurst(6800, 3.0, 0.004 * volMul, 0.03);
  } else if (st === 2) {
    const bassRoot = [73.42, 58.27, 65.41, 82.41][Math.floor(step / 8) % 4];
    if (step % 2 === 0) bell(bassRoot, t, 0.22, 0.030 * volMul, 'sawtooth');
    const arp = [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 349.23, 659.25];
    bell(arp[step % 8], t, 0.24, 0.014 * volMul, 'triangle');
    if (step % 4 === 0) synthKick(t, 125, 0.038 * volMul);
    if (step % 8 === 4) noiseBurst(1400, 0.9, 0.020 * volMul, 0.13);
  } else if (st === 3) {
    const cow = [587.3, 0, 587.3, 698.5, 784.0, 0, 698.5, 587.3, 523.3, 0, 587.3, 0, 440.0, 523.3, 587.3, 0];
    const cf = cow[step % 16];
    if (cf > 0) { bell(cf, t, 0.19, 0.022 * volMul, 'square'); bell(cf * 1.498, t, 0.14, 0.010 * volMul, 'triangle'); }
    if (step % 8 === 0 || step % 16 === 11) synthKick(t, 145, 0.048 * volMul);
    if (step % 8 === 4) noiseBurst(2200, 1.2, 0.022 * volMul, 0.09);
    noiseBurst(8500, 4.0, (step % 2 === 0 ? 0.009 : 0.005) * volMul, 0.028);
  }
}

function cycleRadio() {
  ensureAudio();
  G.radioIdx = (G.radioIdx + 1) % RADIO_STATIONS.length;
  if (AU.padBus && AU.ctx && G.radioIdx === 0) AU.padBus.gain.setTargetAtTime(0.36, AU.ctx.currentTime, 0.2);
  refreshHUDStatic();
  if (G.phoneOpen) renderPhoneBody();
  audioClick();
  showNotice('车载电台 · ' + RADIO_STATIONS[G.radioIdx].full, 1800);
}

function synthKick(when, startFreq, vol) {
  const ctx = AU.ctx; if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(startFreq, when);
  o.frequency.exponentialRampToValueAtTime(38, when + 0.13);
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
  o.connect(g); g.connect(AU.master);
  o.start(when); o.stop(when + 0.18);
}

function updateDynamicAudio() {
  const ctx = AU.ctx;
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (G.mode === 'playing' && G.driving) {
    const v = G.driving, spd = Math.abs(v.speed);
    const gearMod = (spd % 9.5) / 9.5;
    const baseHz = (v.type === 'super' ? 78 : v.type === 'moto' ? 92 : v.type === 'offroad' ? 46 : 56) + gearMod * 68 + spd * 1.45;
    AU.engOsc1.frequency.setTargetAtTime(baseHz, t, 0.04);
    AU.engOsc2.frequency.setTargetAtTime(baseHz * (v.type === 'super' ? 1.5 : 2.0), t, 0.04);
    AU.engFilter.frequency.setTargetAtTime(240 + spd * 24 + (v.boosting ? 520 : 0), t, 0.05);
    AU.engGain.gain.setTargetAtTime(0.032 + clamp(spd / 45, 0, 0.035), t, 0.05);
    const skidVol = v.drifting && spd > 5 && (v.y || 0) < 0.4 ? clamp((spd - 5) / 28, 0, 1) * 0.038 : 0.0;
    AU.skidGain.gain.setTargetAtTime(skidVol, t, 0.04);
  } else if (AU.engGain) {
    AU.engGain.gain.setTargetAtTime(0.0, t, 0.08);
    AU.skidGain.gain.setTargetAtTime(0.0, t, 0.06);
  }
  const hasStreetPolice = policeUnits.length > 0 || (typeof policeOfficers !== 'undefined' && policeOfficers.some(o => !o.warden && o.hp > 0));
  if (G.mode === 'playing' && G.heat > 0 && hasStreetPolice && AU.sirenGain) {
    const px = G.driving ? G.driving.x : G.player.x, pz = G.driving ? G.driving.z : G.player.z;
    let minD = Infinity;
    for (const pol of policeUnits) minD = Math.min(minD, Math.hypot(pol.x - px, pol.z - pz));
    if (typeof policeOfficers !== 'undefined') {
      for (const off of policeOfficers) {
        if (!off.warden && off.hp > 0) minD = Math.min(minD, Math.hypot(off.x - px, off.z - pz));
      }
    }
    const near = clamp(1 - minD / 90, 0, 1);
    const wail = 640 + Math.sin(state.time * 5.8) * 240;
    AU.sirenOsc.frequency.setTargetAtTime(wail, t, 0.04);
    AU.sirenGain.gain.setTargetAtTime(near * near * 0.026, t, 0.08);
  } else if (AU.sirenGain) {
    AU.sirenGain.gain.setTargetAtTime(0.0, t, 0.1);
  }
  if (G.mode === 'playing' && ((typeof chopper !== 'undefined' && chopper.active) || G.pilotingHeli) && AU.rotorGain) {
    const rotorBoost = G.pilotingHeli ? clamp((G.pilotingHeli.rotorSpd || 18) / 34, 0.55, 1.2) : 1.0;
    const pulse = 0.55 + 0.45 * Math.sin(state.time * 42.0);
    AU.rotorOsc.frequency.setTargetAtTime((28 + pulse * 10) * rotorBoost, t, 0.03);
    AU.rotorGain.gain.setTargetAtTime(0.028 * pulse * rotorBoost, t, 0.04);
  } else if (AU.rotorGain) {
    AU.rotorGain.gain.setTargetAtTime(0.0, t, 0.1);
  }
}

function bell(freq, when, dur, vol, type = 'sine') {
  const ctx = AU.ctx; if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = type === 'sawtooth' || type === 'square' ? 1450 : 4200;
  o.connect(f); f.connect(g); g.connect(AU.master); if (AU.conv && type === 'sine') g.connect(AU.conv);
  g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.start(when); o.stop(when + dur + 0.04);
}
function noiseBurst(freq, q, gain, dur) {
  const ctx = AU.ctx; if (!ctx || !AU.noiseBuf) return;
  const s = ctx.createBufferSource(); s.buffer = AU.noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(Math.max(0.0002, gain), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur + 0.02);
}
function audioStep() { noiseBurst(520 + Math.random() * 240, 1.2, 0.020, 0.08); }
function audioClick() { if (AU.ctx) bell(880, AU.ctx.currentTime, 0.11, 0.018, 'triangle'); }
function audioHorn(vol = 1) { if (!AU.ctx) return; const t = AU.ctx.currentTime; bell(392, t, 0.24, 0.03 * vol, 'sawtooth'); bell(493.88, t, 0.24, 0.026 * vol, 'sawtooth'); }
function audioPoliceWhistle() { if (!AU.ctx) return; const t = AU.ctx.currentTime; bell(1480, t, 0.14, 0.026, 'sine'); bell(1960, t + 0.13, 0.18, 0.026, 'sine'); }
function audioCanClink() { if (!AU.ctx) return; const t = AU.ctx.currentTime; [2480, 3720, 5180].forEach((f, i) => bell(f, t + i * 0.03, 0.14, 0.016, 'sine')); synthKick(t + 0.06, 130, 0.03); }
function audioParry() {
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime;
  synthKick(t, 195, 0.075);
  noiseBurst(3800, 2.6, 0.042, 0.09);
  [1480, 2217, 3520, 4435].forEach((f, i) => bell(f, t + i * 0.012, 0.72 - i * 0.1, 0.042 - i * 0.007, i % 2 === 0 ? 'triangle' : 'sine'));
}
function audioAttack(heroId) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  if (heroId === 'rin') { noiseBurst(2400, 1.6, 0.032, 0.11); bell(980, t, 0.14, 0.024, 'sawtooth'); }
  else if (heroId === 'che') { bell(1318, t, 0.22, 0.024, 'triangle'); bell(1760, t + 0.03, 0.22, 0.018, 'sine'); }
  else { bell(660, t, 0.20, 0.026, 'triangle'); bell(990, t + 0.02, 0.18, 0.018, 'sine'); }
}
function audioSynergy() {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  synthKick(t, 160, 0.065);
  [440, 554.37, 659.25, 880, 1108.7].forEach((f, i) => bell(f, t + i * 0.035, 0.85, 0.032, 'triangle'));
}
function audioDash() { noiseBurst(1100, 0.9, 0.028, 0.14); if (AU.ctx) bell(520, AU.ctx.currentTime, 0.16, 0.018, 'sine'); }
function audioShard() { const ctx = AU.ctx; if (!ctx) return; const t = ctx.currentTime; bell(1046.5, t, 0.5, 0.03); bell(1568, t + 0.08, 0.7, 0.022); }
function audioCollect(final) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  const notes = final ? [146.83, 220, 293.66, 369.99, 440, 587.33] : [293.66, 440, 587.33, 880];
  notes.forEach((f, i) => bell(f, t + i * 0.16, final ? 5 : 3.4, final ? 0.055 : 0.04));
}
function audioFinalUnlock() { if (!AU.ctx) return; const t = AU.ctx.currentTime; bell(440, t, 3, 0.035); bell(660, t + 0.25, 3, 0.025); bell(880, t + 0.5, 3, 0.02); }
function updateVolume() { if (AU.master && AU.ctx) AU.master.gain.setTargetAtTime(Math.pow(G.settings.volume / 100, 1.2) * 0.9, AU.ctx.currentTime, 0.05); }

/* ==========================================================================
   13. CAMERA, 3D STUNT DRIVING, VERTICAL TRAVERSAL, COMBAT 2.0 & BOSS AI
   ========================================================================== */
function safeGroundHeight(x, z, curY = 0, ignoreBalloon = null) {
  const r = groundHeightAt(x, z, curY, ignoreBalloon);
  return (r && typeof r.y === 'number') ? r : { y: 0, slopeY: 0, onRoof: false, onRamp: false, ramp: null };
}
function safeWallHit(x, y, z, rad = 0.62) {
  return findWallClimbHit(x, y, z, rad);
}

function camRayBox(ox, oy, oz, dx, dy, dz, maxT, c) {
  let tmin = 0, tmax = maxT;
  const axes = [[ox, dx, c.minX, c.maxX], [oy, dy, 0, c.h], [oz, dz, c.minZ, c.maxZ]];
  for (const [o, d, mn, mx] of axes) {
    if (Math.abs(d) < 1e-5) { if (o < mn || o > mx) return Infinity; }
    else {
      let t1 = (mn - o) / d, t2 = (mx - o) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return Infinity;
    }
  }
  return tmin > 0.001 ? tmin : Infinity;
}

function updateGameCamera(dt) {
  const p = G.player, cam = G.cam, v = G.driving, tram = G.ridingTram;
  const bal = G.ridingBalloon, gond = G.ridingGondola, heli = G.pilotingHeli;
  const dts = dt || 0.016;
  cam.manualT = Math.max(0, (cam.manualT || 0) - dts);
  cam.shake = Math.max(0, (cam.shake || 0) - dts * 2.5);
  cam.landVel = (cam.landVel || 0) + (-(cam.landDip || 0) * 110 - (cam.landVel || 0) * 16) * dts;
  cam.landDip = (cam.landDip || 0) + cam.landVel * dts;

  let tx, ty, tz, maxD, fov = G.settings.fov;
  if (heli) {
    if (cam.manualT <= 0) {
      cam.yaw = lerpAngle(cam.yaw, heli.yaw || 0, 1 - Math.exp(-dts * 3.2));
      cam.pitch = lerp(cam.pitch, 0.24, 1 - Math.exp(-dts * 2.4));
    }
    cam.pitch = clamp(cam.pitch, -0.35, 1.05);
    tx = heli.x; ty = heli.y + 2.1; tz = heli.z;
    maxD = 12.6;
    fov += 4.5 + clamp(Math.hypot(heli.vx || 0, heli.vz || 0) / 48, 0, 1) * 7.0;
  } else if (bal) {
    cam.pitch = clamp(cam.pitch, -0.45, 1.08);
    tx = bal.x; ty = bal.y + 2.6; tz = bal.z;
    maxD = 15.2;
    fov += 5.0;
  } else if (gond) {
    cam.pitch = clamp(cam.pitch, -0.42, 1.05);
    tx = p.x; ty = p.y + 1.5; tz = p.z;
    maxD = 11.5;
    fov += 3.5;
  } else if (tram) {
    if (cam.manualT <= 0) {
      cam.yaw = lerpAngle(cam.yaw, tram.yaw + 0.32, 1 - Math.exp(-dts * 2.2));
      cam.pitch = lerp(cam.pitch, 0.24, 1 - Math.exp(-dts * 2.2));
    }
    cam.pitch = clamp(cam.pitch, -0.15, 0.95);
    tx = tram.x; ty = (tram.y || 9.12) + 2.4; tz = tram.z;
    maxD = 12.8;
    fov += 4.5;
  } else if (v) {
    const spd = Math.abs(v.speed);
    if (cam.manualT <= 0 && spd > 1.6) {
      const lookAheadYaw = v.speed < -2.5 ? v.yaw + Math.PI : (v.yaw - (v.drifting ? v.steerAngle * 0.22 : v.steerAngle * 0.08));
      cam.yaw = lerpAngle(cam.yaw, lookAheadYaw, 1 - Math.exp(-dts * (v.drifting ? 3.2 : 4.2)));
      cam.pitch = lerp(cam.pitch, (v.airTime || 0) > 0.15 ? 0.28 : 0.21, 1 - Math.exp(-dts * 2.6));
    }
    cam.pitch = clamp(cam.pitch, -0.06, 0.85);
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    tx = v.x + fx * 0.95; ty = (v.y || 0) + 1.26; tz = v.z + fz * 0.95;
    maxD = (v.type === 'moto' ? 6.0 : 7.0) + clamp(spd / 42, 0, 1) * 1.45 + (v.boosting ? 0.65 : 0) + ((v.airTime || 0) > 0.2 ? 1.4 : 0);
    fov += clamp(spd / 44, 0, 1) * 8.5 + (v.boosting ? 4.5 : 0) + ((v.airTime || 0) > 0.2 ? 3.2 : 0);
  } else {
    // Soft camera framing when locked onto an anomaly target
    if (G.lockTarget && G.lockTarget.hp > 0 && cam.manualT <= 0.1 && !p.wallRunning) {
      const targetYaw = Math.atan2(-(G.lockTarget.x - p.x), -(G.lockTarget.z - p.z));
      cam.yaw = lerpAngle(cam.yaw, targetYaw, 1 - Math.exp(-dts * 5.2));
    }
    const minP = (p.flying || p.wallRunning) ? -0.75 : -0.26;
    const maxP = (p.flying || p.wallRunning) ? 1.32 : 0.98;
    cam.pitch = clamp(cam.pitch, minP, maxP);
    tx = p.x + (p.wallRunning ? p.wallNormal[0] * 0.65 : 0);
    ty = p.y + 1.48 - clamp(cam.landDip, -0.25, 0.35);
    tz = p.z + (p.wallRunning ? p.wallNormal[1] * 0.65 : 0);
    maxD = p.flying ? 7.2 : p.wallRunning ? 6.4 : p.grapple ? 6.6 : 5.45;
    fov += (p.flying ? clamp(p.speed / 45, 0, 1) * 7 : 0) + (p.wallRunning ? 5.0 : 0) + (p.grapple ? 7.5 : 0) + (G.combat.dashT > 0 ? 4.5 : 0) - (G.combat.slowMoT > 0 ? 2.8 : 0);
  }

  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const dx = Math.sin(cam.yaw) * cp, dy = sp, dz = Math.cos(cam.yaw) * cp;
  let hit = Infinity;
  for (const c of colliders) { const t = camRayBox(tx, ty, tz, dx, dy, dz, maxD, c); if (t < hit) hit = t; }
  let targetDist = maxD;
  if (hit < Infinity) targetDist = Math.max(1.22, hit - 0.34);
  if (targetDist < cam.curDist) cam.curDist = targetDist;
  else cam.curDist += (targetDist - cam.curDist) * (1 - Math.exp(-dts * 6.5));

  let eye = [tx + dx * cam.curDist, ty + dy * cam.curDist + 0.08, tz + dz * cam.curDist];
  if (eye[1] < 0.52) eye[1] = 0.52;
  if (cam.shake > 0.002) {
    const s = cam.shake * cam.shake * 0.36;
    eye[0] += Math.sin(state.time * 53.1) * s;
    eye[1] += Math.cos(state.time * 47.7) * s * 0.75;
    eye[2] += Math.sin(state.time * 61.3) * s;
  }
  const target = [tx, ty, tz];
  if (G.cameraBlend) {
    const b = G.cameraBlend; b.t += dts; const k = clamp(b.t / b.dur, 0, 1), e = k * k * (3 - 2 * k);
    eye = [lerp(b.fromEye[0], eye[0], e), lerp(b.fromEye[1], eye[1], e), lerp(b.fromEye[2], eye[2], e)];
    target[0] = lerp(b.fromTarget[0], target[0], e); target[1] = lerp(b.fromTarget[1], target[1], e); target[2] = lerp(b.fromTarget[2], target[2], e);
    fov = lerp(b.fromFov, fov, e);
    if (k >= 1) G.cameraBlend = null;
  }
  G.camera.eye = eye; G.camera.target = target; G.camera.fov = fov;
}

function lookDelta(dx, dy, mult = 1) {
  const s = G.settings.sens * 0.0022 * mult;
  G.cam.yaw -= dx * s;
  G.cam.pitch += dy * s * (G.settings.invertY ? -1 : 1);
  const minP = (!G.driving && (G.player.flying || G.player.wallRunning)) ? -0.75 : (G.driving ? -0.06 : -0.26);
  const maxP = (!G.driving && (G.player.flying || G.player.wallRunning)) ? 1.32 : (G.driving ? 0.85 : 0.98);
  G.cam.pitch = clamp(G.cam.pitch, minP, maxP);
  G.cam.manualT = 1.65;
}

const SPEED_STEPS = [0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.5, 6.0];
function syncMoveHUD() {
  setText('hud-speed', Number(G.settings.speedMult || 1).toFixed(1) + '×');
  const bf = $('btn-fly');
  if (bf) { bf.classList.toggle('on', !!G.player.flying); bf.setAttribute('aria-pressed', String(!!G.player.flying)); }
  const tf = $('t-fly');
  if (tf) tf.classList.toggle('active', !!G.player.flying);
}
function setSpeedMult(val, announce = true) {
  const v = Math.round(clamp(+val || 1.0, 0.5, 6.0) * 10) / 10;
  G.settings.speedMult = v;
  const spd = $('s-speed'); if (spd) { spd.value = v; $('o-speed').textContent = v.toFixed(1) + '×'; }
  syncMoveHUD(); saveSettings();
  if (announce && G.mode === 'playing') showNotice('移动速度 · ' + v.toFixed(1) + '×', 1100);
}
function stepSpeed(dir) {
  const cur = G.settings.speedMult || 1.0;
  let next = cur;
  if (dir > 0) next = SPEED_STEPS.find(v => v > cur + 0.04) ?? SPEED_STEPS[SPEED_STEPS.length - 1];
  else { for (let i = SPEED_STEPS.length - 1; i >= 0; i--) { if (SPEED_STEPS[i] < cur - 0.04) { next = SPEED_STEPS[i]; break; } } }
  setSpeedMult(next, true);
}
function isOverSolidLand(x, z) {
  if (Math.abs(x) > CITY.boundX || z < -CITY.boundX) return false;
  if (z > CITY.boundSouth) {
    if (x >= CITY.pierMinX && x <= CITY.pierMaxX && z <= CITY.pierMaxZ) return true;
    if (x >= -155.8 && x <= -133.2 && z >= 199.0 && z <= 216.0) return true;
    if (x >= -168.5 && x <= -133.2 && z >= 214.0 && z <= 248.2) return true;
    return false;
  }
  return true;
}
function toggleFlight(force) {
  const p = G.player;
  const want = (typeof force === 'boolean') ? force : !p.flying;
  if (want && G.prison && G.prison.jailed) {
    showNotice('⛓️ 拘留服刑期间无法使用飞行/传送/空投 · 请完成劳改出狱或设法越狱!', 2400);
    return;
  }
  if (G.driving) { showNotice('驾驶中无法开启飞行 · 请先按 F 下车', 1600); return; }
  if (G.pilotingHeli) { showNotice('驾驶直升机中 · 请先按 F 离机后再开启飞行', 1600); return; }
  if (G.ridingTram) boardOrExitTram();
  if (G.ridingBalloon) boardOrExitBalloon();
  if (G.ridingGondola) boardOrExitGondola();
  if (want === p.flying) return;
  if (!want) {
    if (!isOverSolidLand(p.x, p.z)) { showNotice('水域上空无法降落 · 请飞回陆地或栈桥后再降落', 2200); return; }
    p.flying = false;
    const surf = safeGroundHeight(p.x, p.z, p.y);
    p.grounded = p.y <= surf.y + 0.12;
    if (p.grounded) { p.y = surf.y; p.vy = 0; }
    syncMoveHUD();
    showNotice('已关闭飞行 · 自由漫步 (冲刺/跳跃贴墙可触发重力走墙)', 1600);
  } else {
    p.flying = true; p.grounded = false; p.wallRunning = false; p.grapple = null; p.plunging = false;
    if (p.y < 0.2) p.vy = 4.2;
    syncMoveHUD();
    showNotice('飞行模式开启 · Space 上升 · C 下降 · Shift 加速', 2400);
  }
  audioClick();
}

function resolveFly(nx, nz, y) {
  const rad = 0.42;
  for (let it = 0; it < 2; it++) {
    for (const c of colliders) {
      if (c.h !== undefined && c.h <= 0) continue;
      if (y >= (c.h ?? 20) + 0.15) continue;
      const cx = clamp(nx, c.minX, c.maxX), cz = clamp(nz, c.minZ, c.maxZ);
      const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = cx + dx / d * rad; nz = cz + dz / d * rad; }
        else {
          const dl = nx - c.minX, dr = c.maxX - nx, dt2 = nz - c.minZ, db = c.maxZ - nz, m = Math.min(dl, dr, dt2, db);
          if (m === dl) nx = c.minX - rad; else if (m === dr) nx = c.maxX + rad; else if (m === dt2) nz = c.minZ - rad; else nz = c.maxZ + rad;
        }
      }
    }
  }
  return [clamp(nx, -260, 260), clamp(nz, -240, 320)];
}

function resolveBodyXZ(nx, nz, ox, oz, rad = 0.38, curY = 0) {
  let hitWall = false;
  for (let it = 0; it < 3; it++) {
    for (const c of colliders) {
      // Allow walking / fighting / landing freely on top of skyscraper rooftops!
      if (c.h !== undefined && c.h <= 0) continue;
      if (curY >= (c.h ?? 20) - 0.48) continue;
      const cx = clamp(nx, c.minX, c.maxX), cz = clamp(nz, c.minZ, c.maxZ);
      const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        hitWall = true;
        if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = cx + dx / d * rad; nz = cz + dz / d * rad; }
        else {
          const dl = nx - c.minX, dr = c.maxX - nx, dt2 = nz - c.minZ, db = c.maxZ - nz, m = Math.min(dl, dr, dt2, db);
          if (m === dl) nx = c.minX - rad; else if (m === dr) nx = c.maxX + rad; else if (m === dt2) nz = c.minZ - rad; else nz = c.maxZ + rad;
        }
      }
    }
    for (const c of circleColliders) {
      if (c.h !== undefined && c.h <= 0) continue;
      if (curY >= (c.h ?? 20) - 0.45) continue;
      const dx = nx - c.x, dz = nz - c.z, rr2 = c.r + rad, d2 = dx * dx + dz * dz;
      if (d2 < rr2 * rr2) { hitWall = true; const d = Math.sqrt(d2) || 0.001; nx = c.x + dx / d * rr2; nz = c.z + dz / d * rr2; }
    }
  }
  if (nx < -CITY.boundX || nx > CITY.boundX) hitWall = true;
  nx = clamp(nx, -CITY.boundX, CITY.boundX);
  if (nz < -CITY.boundX) { nz = -CITY.boundX; hitWall = true; }
  const BS = CITY.boundSouth;
  if (nz > BS) {
    const onPier = (nx >= CITY.pierMinX && nx <= CITY.pierMaxX && nz <= CITY.pierMaxZ);
    const onPrisonCauseway = (nx >= -155.8 && nx <= -133.2 && nz >= 199.0 && nz <= 216.0);
    const onPrisonIsland = (nx >= -168.5 && nx <= -133.2 && nz >= 214.0 && nz <= 248.2);
    if (!onPier && !onPrisonCauseway && !onPrisonIsland) {
      hitWall = true;
      if (oz > BS) {
        if (ox <= -100) {
          if (oz >= 214.0) {
            nx = clamp(nx, -168.5, -133.2);
            nz = clamp(nz, 214.0, 248.2);
          } else {
            nx = clamp(nx, -155.8, -133.2);
            nz = clamp(nz, BS, 216.0);
          }
        } else {
          nx = clamp(nx, CITY.pierMinX, CITY.pierMaxX);
          nz = clamp(nz, BS, CITY.pierMaxZ);
        }
      } else {
        nz = BS;
      }
    }
  }
  return [nx, nz, hitWall];
}
function resolveWalk(nx, nz, ox, oz, curY = 0) {
  const r = resolveBodyXZ(nx, nz, ox, oz, 0.38, curY);
  return [r[0], r[1]];
}

/* ==========================================================================
   PILLAR 1: GRAVITY WALL-RUN, ESPER PHASE GRAPPLE, PLUNGE SLAM & SKY-TRAM
   ========================================================================== */
function findBestGrappleTarget(allowWide = false) {
  const p = G.player, vp = state.vp;
  const fx = -Math.sin(G.cam.yaw), fz = -Math.cos(G.cam.yaw);
  const maxDist = allowWide ? 72 : 54;
  let best = null, bestScore = Infinity;

  const evalNode = (x, y, z, kind, label, ref, nodeMaxDist = maxDist) => {
    const dx = x - p.x, dy = y - (p.y + 1.2), dz = z - p.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 4.8 || dist > nodeMaxDist) return;
    const hLen = Math.hypot(dx, dz) || 1;
    const dot = (dx / hLen) * fx + (dz / hLen) * fz;
    if (!allowWide && dot < 0.42) return;
    let centerPenalty = 1.0 - dot;
    if (vp) {
      const proj = project(vp, x, y, z);
      if (!allowWide && (proj[2] <= 0.1 || Math.abs(proj[0]) > 0.88 || Math.abs(proj[1]) > 0.88)) return;
      centerPenalty = Math.hypot(proj[0], proj[1]) * 14;
    }
    const bonus = (kind === 'tram' || kind === 'balloon') ? -4 : kind === 'enemy' ? -3 : 0;
    const score = dist * 0.45 + centerPenalty + bonus;
    if (score < bestScore) { bestScore = score; best = { x, y, z, kind, label, ref }; }
  };

  if (typeof grappleNodes !== 'undefined') {
    for (const gn of grappleNodes) evalNode(gn.x, gn.y, gn.z, gn.kind || 'ledge', gn.label || '天台锚点', gn);
  }
  for (const t of trams) {
    if (typeof t.x === 'number') evalNode(t.x, (t.y || 9.12) + 1.4, t.z, 'tram', '环城空轨列车', t);
  }
  for (const b of (typeof balloons !== 'undefined' ? balloons : [])) {
    if (typeof b.x === 'number') evalNode(b.x, (b.y || 24) + 0.55, b.z, 'balloon', b.label || '暮色观光热气球', b, Math.max(maxDist, 64));
  }
  for (const s of sentinels) {
    if (s.hp > 0) evalNode(s.x, s.y + (s.archetype === 'boss' ? 3.5 : 1.4), s.z, 'enemy', ARCHETYPE_NAMES[s.archetype] || '异象目标', s);
  }
  return best;
}

function fireGrapple() {
  if (G.mode !== 'playing' || G.driving || G.pilotingHeli || G.ridingBalloon || G.ridingGondola) return false;
  const p = G.player;
  if (p.grappleCd > 0) return false;
  const tgt = G.grappleCandidate || findBestGrappleTarget(true);
  if (!tgt) {
    showNotice('视野内 54m 无可用钩锁锚点 · 请抬头对准高楼边缘、空轨、热气球或敌人按 [C]', 1700);
    return false;
  }
  if (G.ridingTram) G.ridingTram = null;
  if (p.flying) { p.flying = false; syncMoveHUD(); }
  const dist = Math.hypot(tgt.x - p.x, tgt.y - p.y, tgt.z - p.z);
  p.grapple = {
    sx: p.x, sy: p.y, sz: p.z,
    tx: tgt.x, ty: tgt.y, tz: tgt.z,
    t: 0, dur: clamp(dist / 38, 0.24, 0.65),
    kind: tgt.kind, ref: tgt.ref
  };
  p.grappleCd = 1.6 * (getDiscStat().dash || 1.0);
  p.wallRunning = false; p.grounded = false; p.plunging = false; p.airJumps = 1;
  p.face = Math.atan2(-(tgt.x - p.x), -(tgt.z - p.z));

  // Spawn glowing Esper plasma tether segments (mode = 2)
  const hDef = getActiveHeroDef();
  const segs = 7;
  for (let i = 1; i <= segs; i++) {
    const k = i / segs;
    spawnFx(lerp(p.x, tgt.x, k), lerp(p.y + 1.2, tgt.y, k), lerp(p.z, tgt.z, k),
      [0.35, 0.95, 1.3], 0.95, 2, 0.34, 0, 0, 0, p.face, 1.15);
  }
  spawnFx(tgt.x, tgt.y, tgt.z, hDef.color, 2.2, 1, 0.42, 0, 0, 0, p.face, 1.8);
  audioDash();
  spawnFloatText(tgt.x, tgt.y + 0.6, tgt.z, '✦ 异能折跃!', 'syn');
  return true;
}

function toggleWallRun() {
  if (G.mode !== 'playing' || G.driving) return false;
  const p = G.player;
  if (p.wallRunning) {
    p.wallRunning = false; p.wallKickCd = 0.25;
    state.wallRunAmt = 0;
    showNotice('已退出重力行走', 1200);
    return true;
  }
  const hit = safeWallHit(p.x, p.y, p.z, 1.8);
  if (hit && hit.hit) {
    p.wallRunning = true; p.flying = false; p.grounded = false; p.grapple = null;
    p.wallNormal = [hit.nx, hit.nz]; p.wallTopY = hit.topY;
    p.x = hit.snapX; p.z = hit.snapZ; p.vy = 0; p.airJumps = 1;
    state.wallRunAmt = 1.0; state.wallRunPos = [p.x, p.y + 0.9, p.z];
    audioDash();
    showNotice('✦ 重力行走已吸附 · W 垂直登楼 · Space 蹬墙飞跃', 2000);
    return true;
  }
  // Fallback for testing away from wall: snap to nearest climbable collider face
  let bestC = null, bd = Infinity;
  for (const c of colliders) {
    if (!c.climbable || (c.h || 0) < 6) continue;
    const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ);
    const d = Math.hypot(p.x - cx, p.z - cz);
    if (d < bd) { bd = d; bestC = c; }
  }
  if (bestC) {
    p.x = bestC.maxX + 0.88; p.z = (bestC.minZ + bestC.maxZ) * 0.5; p.y = Math.max(p.y, 2.0);
    p.wallRunning = true; p.flying = false; p.grounded = false;
    p.wallNormal = [1, 0]; p.wallTopY = bestC.h; p.vy = 0;
    p.wallMoveBlend = 0; p.wallMoveAngle = 0;
    state.wallRunAmt = 1.0; state.wallRunPos = [p.x, p.y + 0.9, p.z];
    audioDash();
    return true;
  }
  return false;
}

function boardOrExitTram(forceApi = false) {
  if (G.mode !== 'playing') return false;
  const p = G.player;
  if (G.ridingTram) {
    const t = G.ridingTram;
    const fx = -Math.sin(t.yaw || 0), fz = -Math.cos(t.yaw || 0);
    G.ridingTram = null;
    p.x = t.x; p.y = (t.y || 9.12) + 2.1; p.z = t.z;
    p.vx = fx * 4.5; p.vz = fz * 4.5; p.vy = 6.2;
    p.grounded = false; p.airJumps = 1;
    spawnFx(p.x, p.y, p.z, [0.45, 0.92, 1.1], 2.0, 1, 0.35, 0, 0, 0, p.face, 1.6);
    audioDash(); refreshHUDStatic();
    showNotice('已跃离环城空轨 · 可二段跳或按 [C] 钩锁滑翔着陆', 2000);
    return true;
  }
  if (G.driving) { showNotice('请先按 [F] 下车后再乘坐空轨', 1500); return false; }
  let best = null, bd = forceApi ? Infinity : 7.5;
  for (const t of trams) {
    if (typeof t.x !== 'number') continue;
    const d3 = Math.hypot(t.x - p.x, (t.y || 9.12) - p.y, t.z - p.z);
    if (d3 < bd) { bd = d3; best = t; }
  }
  // Also allow boarding from elevated Sky-Tram platform ring near |x|≈186 or |z|≈186
  if (!best && trams.length > 0 && (Math.abs(Math.abs(p.x) - 186) < 10 || Math.abs(Math.abs(p.z) - 186) < 10)) {
    best = trams[0];
  }
  if (!best) return false;
  G.ridingTram = best;
  p.flying = false; p.wallRunning = false; p.grapple = null; p.plunging = false;
  p.x = best.x; p.y = (best.y || 9.12) + 0.55; p.z = best.z; p.grounded = true;
  G.cam.manualT = 0;
  audioClick(); refreshHUDStatic();
  showNotice('✦ 已登上环城高架空轨 · 欣赏子午城天际线 · 按 [Space] 或 [E] 随时跃下!', 3000);
  return true;
}

function boardOrExitBalloon(targetB = null) {
  if (G.mode !== 'playing') return false;
  const p = G.player;
  if (G.ridingBalloon) {
    const prevB = G.ridingBalloon;
    G.ridingBalloon = null;
    const surf = safeGroundHeight(p.x, p.z, p.y, prevB);
    if (p.y <= surf.y + 1.5) {
      p.y = surf.y; p.vy = 0; p.vx = 0; p.vz = 0; p.grounded = true;
    } else {
      p.vy = 5.2; p.grounded = false; p.airJumps = 1;
    }
    refreshHUDStatic(); audioClick();
    showNotice('已离开热气球 · 可二段跳或按 [G] 自由滑翔', 1800);
    return true;
  }
  if (G.driving || G.pilotingHeli) return false;
  let b = targetB;
  if (!b && typeof balloons !== 'undefined') {
    let bd = 7.5;
    for (const item of balloons) {
      const d3 = Math.hypot(item.x - p.x, item.y - p.y, item.z - p.z);
      if (d3 < bd) { bd = d3; b = item; }
    }
  }
  if (!b) return false;
  p.flying = false; p.wallRunning = false; p.grapple = null; p.plunging = false;
  G.ridingTram = null; G.ridingGondola = null;
  syncMoveHUD();
  G.ridingBalloon = b;
  b.unmoored = true;
  b.vx = 0; b.vy = 0; b.vz = 0;
  b.boardGraceT = 0.35;
  keys.delete('Space'); G.touchAscend = false;
  p.x = b.x; p.y = b.y + 0.08; p.z = b.z;
  p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
  G.cam.manualT = 0;
  ensureAudio(); audioClick(); refreshHUDStatic();
  showNotice('✦ 已登乘 ' + (b.label || '暮色观光热气球') + ' · Space 喷火升空 · C/Ctrl 缓降 · WASD 驭风巡航 · E/F 离开', 3400);
  return true;
}

function getGondolaPos(idx) {
  const a = state.wheelAngle + (idx / 12) * TAU;
  return { x: 31 + Math.cos(a) * 12.8, y: 17 + Math.sin(a) * 12.8 - 1.24, z: 242 };
}

function boardOrExitGondola() {
  if (G.mode !== 'playing') return false;
  const p = G.player;
  if (G.ridingGondola) {
    G.ridingGondola = null;
    if (p.y <= 3.5) {
      p.x = 31; p.y = 0; p.z = 234.5; p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
    } else {
      p.vy = 4.8; p.grounded = false; p.airJumps = 1;
    }
    refreshHUDStatic(); audioClick();
    showNotice('已离开港湾摩天轮观景轿厢', 1600);
    return true;
  }
  if (G.driving || G.pilotingHeli) return false;
  let bestIdx = -1, bd = Infinity;
  const nearBase = Math.hypot(p.x - 31, p.z - 242) < 8.5 && p.y < 4.5;
  for (let i = 0; i < 12; i++) {
    const gp = getGondolaPos(i);
    const d = nearBase ? gp.y : Math.hypot(gp.x - p.x, gp.y - p.y, gp.z - p.z);
    if (d < bd) { bd = d; bestIdx = i; }
  }
  if (!nearBase && bd >= 6.5) return false;
  p.flying = false; p.wallRunning = false; p.grapple = null; p.plunging = false;
  G.ridingTram = null; G.ridingBalloon = null;
  syncMoveHUD();
  G.ridingGondola = { idx: bestIdx };
  const gp = getGondolaPos(bestIdx);
  p.x = gp.x; p.y = gp.y + 0.25; p.z = gp.z;
  p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
  G.cam.manualT = 0;
  ensureAudio(); audioClick(); refreshHUDStatic();
  showNotice('✦ 已乘上港湾摩天轮观景轿厢 · 俯瞰子午湾夜色 · 按 E 或 Space 离开', 3000);
  return true;
}

function enterOrExitHelicopter(targetH = null) {
  if (G.mode !== 'playing') return false;
  const p = G.player;
  if (G.pilotingHeli) {
    const h = G.pilotingHeli;
    const surf = safeGroundHeight(h.x, h.z, h.y + 1.0);
    const rx = Math.cos(h.yaw || 0), rz = -Math.sin(h.yaw || 0);
    if (h.y <= surf.y + 2.8) {
      h.y = surf.y; h.parked = true;
      h.vx = 0; h.vy = 0; h.vz = 0; h.speed = 0; h.pitch = 0; h.roll = 0;
      const [ex, ez] = resolveBodyXZ(h.x + rx * 2.6, h.z + rz * 2.6, h.x, h.z, 0.42, surf.y);
      p.x = ex; p.y = surf.y; p.z = ez;
      p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true; p.flying = false; p.face = h.yaw || 0;
      showNotice('已安全着陆并离开子午猎鹰直升机', 1800);
    } else {
      h.parked = false;
      p.x = h.x + rx * 2.4; p.y = h.y - 0.5; p.z = h.z + rz * 2.4;
      p.vx = (h.vx || 0) * 0.35; p.vz = (h.vz || 0) * 0.35; p.vy = 2.0;
      p.grounded = false; p.flying = false; p.airJumps = 1;
      showNotice('已高空跳伞离开直升机 · 可二段跳或按 [G] 自由滑翔!', 2200);
    }
    G.pilotingHeli = null; state.speedFx = 0;
    refreshHUDStatic(); audioClick();
    return true;
  }
  if (G.driving) return false;
  let h = targetH;
  if (!h && typeof worldHelis !== 'undefined') {
    let bd = 6.5;
    for (const item of worldHelis) {
      const d3 = Math.hypot(item.x - p.x, item.y - p.y, item.z - p.z);
      if (d3 < bd) { bd = d3; h = item; }
    }
  }
  if (!h) return false;
  p.flying = false; p.wallRunning = false; p.grapple = null; p.plunging = false;
  G.ridingTram = null; G.ridingBalloon = null; G.ridingGondola = null;
  syncMoveHUD();
  G.pilotingHeli = h;
  h.parked = false;
  h.rotorSpd = h.rotorSpd || 0;
  p.x = h.x; p.y = h.y + 1.0; p.z = h.z; p.grounded = false;
  G.cam.manualT = 0;
  ensureAudio(); audioClick(); refreshHUDStatic();
  showNotice('✦ 驾驶 · 子午猎鹰天台直升机 · Space 升空 · C/Ctrl 下降 · WASD 巡航 · Shift 涡轮 · F 下机', 3200);
  return true;
}

function updatePilotedHeli(dt) {
  const h = G.pilotingHeli; if (!h) return;
  const p = G.player;
  h.rotorSpd = lerp(h.rotorSpd || 0, 34.0, 1 - Math.exp(-dt * 3.2));

  if (keys.has('ArrowLeft')) { G.cam.yaw += 1.8 * dt; G.cam.manualT = 1.2; }
  if (keys.has('ArrowRight')) { G.cam.yaw -= 1.8 * dt; G.cam.manualT = 1.2; }

  const fwdIn = clamp((keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - G.touchJoy.y, -1, 1);
  const steerIn = clamp((keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0) - G.touchJoy.x, -1, 1);
  const upIn = (keys.has('Space') || G.touchAscend ? 1 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight') ? 1 : 0);
  const turbo = keys.has('ShiftLeft') || keys.has('ShiftRight') || G.touchSprint;

  h.yaw = (h.yaw || 0) + steerIn * 1.85 * dt;
  const fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw);
  const maxFwd = turbo ? 56.0 : 44.0;
  const tvx = fx * fwdIn * maxFwd;
  const tvz = fz * fwdIn * maxFwd;
  const hAcc = 1 - Math.exp(-dt * (Math.abs(fwdIn) > 0.05 ? 3.2 : 2.1));
  h.vx = lerp(h.vx || 0, tvx, hAcc);
  h.vz = lerp(h.vz || 0, tvz, hAcc);

  const liftScale = clamp((h.rotorSpd || 0) / 18, 0.15, 1.0);
  const tvy = upIn > 0 ? 16.0 * liftScale : upIn < 0 ? -13.5 : Math.sin(state.time * 2.2) * 0.25 * liftScale;
  h.vy = lerp(h.vy || 0, tvy, 1 - Math.exp(-dt * 4.2));

  const vFwd = h.vx * fx + h.vz * fz;
  h.pitch = lerp(h.pitch || 0, clamp(-vFwd * 0.0065, -0.26, 0.22), Math.min(1, dt * 6.5));
  h.roll = lerp(h.roll || 0, clamp(steerIn * 0.32, -0.35, 0.35), Math.min(1, dt * 6.5));

  // Resolve XZ against tall building colliders (radius 2.1m)
  const ox = h.x, oz = h.z;
  let nx = ox + h.vx * dt, nz = oz + h.vz * dt, hitWall = false;
  const rad = 2.1;
  for (let it = 0; it < 2; it++) {
    for (const c of colliders) {
      if (c.h !== undefined && c.h <= 0) continue;
      if (h.y >= (c.h ?? 20) + 0.3) continue;
      const cx = clamp(nx, c.minX, c.maxX), cz = clamp(nz, c.minZ, c.maxZ);
      const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        hitWall = true;
        if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = cx + dx / d * rad; nz = cz + dz / d * rad; }
        else { nx = ox; nz = oz; }
      }
    }
  }
  nx = clamp(nx, -220, 220);
  nz = clamp(nz, -220, 265);
  if (hitWall) {
    const rvx = (nx - ox) / Math.max(dt, 0.004), rvz = (nz - oz) / Math.max(dt, 0.004);
    const impact = Math.hypot(h.vx - rvx, h.vz - rvz);
    h.vx = rvx * 0.65; h.vz = rvz * 0.65;
    if (impact > 16.5) {
      G.cam.shake = Math.max(G.cam.shake || 0, 0.45);
      damageBuildingFacade(nx, h.y + 1.2, nz, Math.round(impact * 1.8));
    }
  }
  h.x = nx; h.z = nz;
  const surf = safeGroundHeight(h.x, h.z, h.y + 0.5);
  h.y = clamp(h.y + h.vy * dt, surf.y, 185.0);
  if (h.y <= surf.y + 0.05 && h.vy < 0) h.vy = 0;
  h.speed = Math.hypot(h.vx, h.vz);
  state.speedFx = lerp(state.speedFx || 0, clamp((h.speed - 28) / 28, 0, 0.7), Math.min(1, dt * 5));

  p.x = h.x; p.y = h.y + 1.0; p.z = h.z;
  p.vx = h.vx; p.vy = h.vy; p.vz = h.vz;
  p.face = h.yaw; p.speed = h.speed; p.grounded = false;
  G.stats.time += dt; G.stats.meters += h.speed * dt;
  const nd = districtAt(h.x, h.z);
  if (nd !== G.district) { G.district = nd; G.visited.add(nd); showLocBanner(nd); refreshHUDStatic(); }
  G.nearEcho = null;
  G.grappleCandidate = null;
  G.nearPrompt = findContextPrompt();
}

function triggerPlungeSlam() {
  const p = G.player, hDef = getActiveHeroDef();
  p.plunging = true;
  p.plungeStartY = p.y;
  p.grapple = null; p.wallRunning = false;
  p.vx *= 0.25; p.vz *= 0.25; p.vy = -34.0;
  G.combat.invulnT = Math.max(G.combat.invulnT, 0.85);
  G.combat.swingT = 1.0;
  spawnFx(p.x, p.y, p.z, hDef.color, 2.4, 2, 0.35, 0, -18, 0, p.face, 1.6);
  audioDash();
}

function executePlungeImpact(impactY) {
  const p = G.player, hDef = getActiveHeroDef();
  const dropH = Math.max(2.5, (p.plungeStartY || p.y) - impactY);
  p.plunging = false;
  G.cam.shake = Math.max(G.cam.shake || 0, 0.45);
  G.cam.landVel = (G.cam.landVel || 0) + 1.85;
  G.combat.hitstopT = 0.055;
  state.resFx = Math.max(state.resFx || 0, 0.65);
  state.resCol = hDef.color;
  spawnFx(p.x, impactY + 0.2, p.z, hDef.color, 6.2, 1, 0.55, 0, 0, 0, 0, 2.2);
  spawnFx(p.x, impactY + 0.35, p.z, [1.2, 1.1, 1.3], 4.2, 1, 0.45, 0, 0, 0, 0.7, 2.0);
  spawnFx(p.x, impactY + 1.0, p.z, hDef.color, 3.2, 0, 0.48, 0, 3.2, 0, 0, 1.8);
  audioSynergy();
  spawnFloatText(p.x, impactY + 2.0, p.z, '✦ 下落重击! (' + dropH.toFixed(0) + 'm)', 'syn');

  const dmgMult = 1.6 + clamp(dropH / 18, 0, 1.4);
  for (let i = sentinels.length - 1; i >= 0; i--) {
    const s = sentinels[i];
    if (Math.hypot(s.x - p.x, s.z - p.z) < 8.8 && Math.abs((s.y || 0) - impactY) < 5.5) {
      damageSentinel(s, Math.round(hDef.atkDmg * dmgMult), hDef.elemKey, 48);
    }
  }
  if (typeof policeOfficers !== 'undefined') {
    for (let i = policeOfficers.length - 1; i >= 0; i--) {
      const off = policeOfficers[i];
      if (Math.hypot(off.x - p.x, off.z - p.z) < 8.8 && Math.abs((off.y || 0) - impactY) < 5.5) {
        damageOfficer(off, Math.round(hDef.atkDmg * dmgMult), 48);
      }
    }
  }
  checkTransformerAoEHit(p.x, p.z, 8.0, Math.round(hDef.atkDmg * dmgMult));
  notifyNpcThreat(p.x, impactY, p.z, 15.0, 4.4, -Math.sin(p.face), -Math.cos(p.face), true);
  const bHit = findNearbyBuildingHit(p.x, impactY + 0.8, p.z, 4.8);
  if (bHit) damageBuildingFacade(bHit[0], bHit[1], bHit[2], 42);
}

function collectNearbyRooftops(px, py, pz) {
  if (typeof rooftopCaches === 'undefined') return;
  for (const rc of rooftopCaches) {
    if (rc.collected || G.rooftops.has(rc.id)) continue;
    if (Math.hypot(rc.x - px, rc.y - py, rc.z - pz) < 3.0) {
      rc.collected = true;
      G.rooftops.add(rc.id);
      G.combat.res = Math.min(100, G.combat.res + 35);
      addMoney(260, '天台异能秘藏 (' + G.rooftops.size + '/' + rooftopCaches.length + ') · 终结技 +35%');
      spawnFx(rc.x, rc.y + 0.6, rc.z, [1.0, 0.85, 0.36], 3.5, 1, 0.65, 0, 0, 0, 0, 2.0);
      spawnFloatText(rc.x, rc.y + 1.6, rc.z, '✦ 天台秘藏 +₣260', 'syn');
      audioCollect(false);
      updateShardVisuals();
      refreshHUDStatic();
      saveNow();
    }
  }
}

/* ==========================================================================
   PILLAR 2: 3D STUNT DRIVING, DESTRUCTIBLE PROPS, RIVAL RACING & 5★ CHOPPER
   ========================================================================== */
function bankDriftReward(v) {
  if (!v) return;
  if (v.driftScore >= 22) {
    const bonus = Math.max(10, Math.round(v.driftScore * v.driftMult * 0.25));
    addMoney(bonus, '漂移连段 ×' + v.driftMult.toFixed(1));
    spawnFloatText(v.x, (v.y || 0) + 1.8, v.z, 'DRIFT +₣' + bonus, 'syn');
  }
  v.driftScore = 0; v.driftMult = 1.0; v.driftGraceT = 0; v.drifting = false;
}

/* ---- NPC Interactions, Carjack Driver Ejection, Threat Reactions & Building Destruction ---- */
const FALLBACK_CARJACK_LINES = ['喂！我的车！！', '借车好歹说一声啊！', '我的车被抢走了！', '小心开啊，那可是刚保养的车！'];
const FALLBACK_WANTED_LINES = ['听说治安局正在通缉你，快走吧！', '警笛声越来越近了，别靠近我！', '天哪，是通缉犯！'];
const FALLBACK_RAIN_LINES = ['子午城的霓虹雨夜，倒映在路面上真好看。', '下这么大的雨，去余晖堂喝杯热浓缩吧。', '雨天路滑，飙车可得小心点。'];
const FALLBACK_DODGE_LINES = ['哇啊！', '好险！', '别乱挥武器！', '差点被吓死！'];
const FALLBACK_FEAR_LINES = ['别打我！', '太可怕了！', '救命啊！', '快躲起来！'];
const FALLBACK_GREET_LINES = [
  '今晚的余晖真温柔，听说港湾热气球可以坐上去看夜景！',
  '听说市中心摩天楼天台停着直升机，重力走墙就能爬上去！',
  '新越车行刚调校了一批宽体套件，去看看吧。',
  '子午城的霓虹永远不会熄灭，祝你旅途愉快！'
];

function pickLine(arr, fallback) {
  const src = (Array.isArray(arr) && arr.length) ? arr : fallback;
  return src[Math.floor(Math.random() * src.length) % src.length];
}

function ejectCarDriverNpc(car) {
  if (!car || typeof peds === 'undefined' || !peds.length) return;
  const rx = Math.cos(car.yaw || 0), rz = -Math.sin(car.yaw || 0);
  const [ex, ez] = resolveBodyXZ(car.x - rx * 2.1, car.z - rz * 2.1, car.x, car.z, 0.4, car.y || 0);
  let chosen = null, bestD = Infinity;
  for (const ped of peds) {
    if (ped.staticNpc) continue;
    const d = Math.hypot(ped.x - car.x, ped.z - car.z);
    if (d < bestD) { bestD = d; chosen = ped; }
  }
  if (!chosen) return;
  chosen.x = ex; chosen.z = ez; chosen.y = 0; chosen.vy = 0;
  chosen.state = 'flee'; chosen.stateT = 7.0;
  chosen.bubbleText = pickLine(typeof NPC_CARJACK_LINES !== 'undefined' ? NPC_CARJACK_LINES : null, FALLBACK_CARJACK_LINES);
  chosen.bubbleT = 4.2; chosen.bubbleKind = 'panic';
}

function findNearbyBuildingHit(ox, oy, oz, rad) {
  let best = null, bd2 = rad * rad;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if ((c.h || 0) <= 2.2 || oy > c.h + 0.5) continue;
    const cx = clamp(ox, c.minX, c.maxX), cz = clamp(oz, c.minZ, c.maxZ);
    const dx = ox - cx, dz = oz - cz, d2 = dx * dx + dz * dz;
    if (d2 < bd2) {
      bd2 = d2;
      best = [cx, clamp(oy, 0.65, c.h - 0.15), cz];
    }
  }
  return best;
}

function damageBuildingFacade(hx, hy, hz, amount) {
  if (!(amount > 0)) return;
  spawnFx(hx, hy, hz, [0.48, 0.94, 1.35], 1.55, 0, 0.36, (Math.random() - 0.5) * 3.8, 2.2, (Math.random() - 0.5) * 3.8, 0, 1.8);
  spawnFx(hx, hy, hz, [1.0, 0.72, 0.32], 1.35, 1, 0.30, 0, 1.1, 0, 0, 1.7);
  spawnFx(hx, hy + 0.3, hz, [0.72, 0.76, 0.82], 1.9, 0, 0.46, 0, 1.4, 0, 0, 2.1);
  noiseBurst(2600, 1.8, 0.028, 0.10);
  G.buildingDamage = (G.buildingDamage || 0) + amount;
  if (G.buildingDamage >= 35 && G.heat === 0 && !G.buildingWarned) {
    G.buildingWarned = true;
    showNotice('⚠️ 治安局警告 · 检测到破坏建筑外立面，继续破坏将触发通缉!', 2600);
  }
  if (G.buildingDamage >= 80) {
    G.buildingDamage = Math.max(0, G.buildingDamage - 70);
    raiseHeat(amount >= 75 ? 2 : 1, '严重破坏市政建筑与公共设施');
  }
}

function interactWithNpc(ped) {
  if (!ped) return false;
  ped.state = 'greet';
  ped.stateT = 5.0;
  let line = '';
  if (G.heat > 0) {
    line = pickLine(typeof NPC_WANTED_LINES !== 'undefined' ? NPC_WANTED_LINES : null, FALLBACK_WANTED_LINES);
  } else if (G.weather === 'rain' || (state.rainAmt || 0) > 0.35) {
    line = pickLine(typeof NPC_RAIN_LINES !== 'undefined' ? NPC_RAIN_LINES : null, FALLBACK_RAIN_LINES);
  } else {
    const dlg = (typeof NPC_DIALOGUES !== 'undefined' && NPC_DIALOGUES) ? NPC_DIALOGUES : null;
    const arch = (typeof NPC_ARCHETYPES !== 'undefined' && Array.isArray(NPC_ARCHETYPES))
      ? NPC_ARCHETYPES.find(a => a.role === ped.role || a.name === ped.name) : null;
    const heroLines = (arch && arch.heroLines && arch.heroLines[G.activeHero])
      || (dlg && dlg.heroLines && dlg.heroLines[G.activeHero]);
    const roleLines = (arch && arch.lines) || (dlg && dlg.lines) || (Array.isArray(dlg) ? dlg : null);
    if (heroLines && Math.random() < 0.55) {
      line = Array.isArray(heroLines) ? pickLine(heroLines, FALLBACK_GREET_LINES) : String(heroLines);
    } else {
      line = pickLine(roleLines, FALLBACK_GREET_LINES);
    }
  }
  ped.bubbleText = line;
  ped.bubbleT = 4.6;
  ped.bubbleKind = G.heat > 0 ? 'panic' : 'greet';
  if (AU.ctx) {
    const t = AU.ctx.currentTime;
    bell(587.33, t, 0.16, 0.022, 'sine');
    bell(783.99, t + 0.08, 0.22, 0.020, 'triangle');
  }
  if (!ped.gifted && G.heat === 0 && Math.random() < 0.4) {
    ped.gifted = true;
    addMoney(35, (ped.name || '子午市民') + ' 的街头情报小费');
  }
  return true;
}

function notifyNpcThreat(ox, oy, oz, threatR, hitR, dirX, dirZ, isDirectStrike = false) {
  if (typeof peds === 'undefined' || !peds.length) return;
  let harmed = false;
  const dLen = Math.hypot(dirX || 0, dirZ || 0);
  const ux0 = dLen > 0.01 ? dirX / dLen : 0;
  const uz0 = dLen > 0.01 ? dirZ / dLen : -1;

  for (let i = 0; i < peds.length; i++) {
    const ped = peds[i];
    if (Math.abs((ped.y || 0) - oy) > 3.5) continue;
    const dx = ped.x - ox, dz = ped.z - oz;
    const dist = Math.hypot(dx, dz);
    if (dist > threatR) continue;
    const awayX = dist > 0.05 ? dx / dist : ux0;
    const awayZ = dist > 0.05 ? dz / dist : uz0;

    if ((isDirectStrike && dist <= hitR) || dist <= hitR * 0.72) {
      ped.state = 'dodge';
      ped.stateT = 0.65;
      ped.hurtT = 0.35;
      ped.vy = 4.8;
      ped.vx = awayX * 7.2;
      ped.vz = awayZ * 7.2;
      ped.dodgeDir = (i % 2 === 0) ? 1 : -1;
      ped.bubbleText = '救命！有人袭击市民！！';
      ped.bubbleT = 4.2;
      ped.bubbleKind = 'panic';
      spawnFx(ped.x, (ped.y || 0) + 1.0, ped.z, [1.0, 0.42, 0.32], 1.4, 0, 0.28, awayX * 2.0, 1.5, awayZ * 2.0, 0, 1.6);
      harmed = true;
    } else if (dist < hitR * 1.35 && !isDirectStrike && (ped.state === 'calm' || ped.state === 'greet')) {
      const side = (i % 2 === 0) ? 1 : -1;
      const latX = -uz0 * side, latZ = ux0 * side;
      ped.state = 'dodge';
      ped.stateT = 0.55;
      ped.dodgeDir = side;
      ped.vy = 4.0;
      ped.vx = (latX * 0.8 + awayX * 0.45) * 5.8;
      ped.vz = (latZ * 0.8 + awayZ * 0.45) * 5.8;
      ped.bubbleText = pickLine(typeof NPC_DODGE_LINES !== 'undefined' ? NPC_DODGE_LINES : null, FALLBACK_DODGE_LINES);
      ped.bubbleT = 3.2;
      ped.bubbleKind = 'dodge';
    } else if (ped.state === 'calm' || ped.state === 'greet') {
      if (Math.random() < 0.45) {
        ped.state = 'cower';
        ped.stateT = 6.5 + Math.random() * 2.5;
        ped.bubbleText = pickLine(typeof NPC_FEAR_LINES !== 'undefined' ? NPC_FEAR_LINES : null, FALLBACK_FEAR_LINES);
        ped.bubbleT = 3.8;
        ped.bubbleKind = 'panic';
      } else {
        ped.state = 'flee';
        ped.stateT = 7.0 + Math.random() * 2.5;
        if (Math.random() < 0.5) {
          ped.bubbleText = pickLine(typeof NPC_FEAR_LINES !== 'undefined' ? NPC_FEAR_LINES : null, FALLBACK_FEAR_LINES);
          ped.bubbleT = 3.4;
          ped.bubbleKind = 'panic';
        }
      }
    }
  }
  if (harmed) raiseHeat(1, '危害子午市民安全');
}

function enterOrExitVehicle(specificCar = null) {
  if (G.mode !== 'playing') return;
  if (G.ridingBalloon) { boardOrExitBalloon(); return; }
  if (G.pilotingHeli) { enterOrExitHelicopter(); return; }
  if (G.ridingTram) boardOrExitTram();
  if (G.ridingGondola) boardOrExitGondola();
  if (G.driving) {
    const v = G.driving;
    bankDriftReward(v);
    v.drifting = false; v.boosting = false;
    const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    let [ex, ez, blocked] = resolveBodyXZ(v.x - rx * 1.95, v.z - rz * 1.95, v.x, v.z, 0.42, v.y || 0);
    if (blocked) { const alt = resolveBodyXZ(v.x + rx * 1.95, v.z + rz * 1.95, v.x, v.z, 0.42, v.y || 0); ex = alt[0]; ez = alt[1]; }
    G.player.x = ex; G.player.z = ez; G.player.y = v.y || 0; G.player.vy = 0;
    G.player.vx = v.vx * 0.25; G.player.vz = v.vz * 0.25;
    G.player.grounded = true; G.player.flying = false; G.player.face = v.yaw;
    G.driving = null; state.speedFx = 0;
    refreshHUDStatic(); audioClick();
    showNotice('已下车 · 按 V 可随时空投召唤个人跑车', 1600);
    return;
  }

  // Check nearby rooftop/world helicopters first in 3D (< 6.5m)
  if (!specificCar && typeof worldHelis !== 'undefined') {
    let nearH = null, bhd = 6.5;
    for (const h of worldHelis) {
      const d3 = Math.hypot(h.x - G.player.x, h.y - G.player.y, h.z - G.player.z);
      if (d3 < bhd) { bhd = d3; nearH = h; }
    }
    if (nearH) { enterOrExitHelicopter(nearH); return; }
  }

  let best = specificCar, bd = 5.4 * 5.4, fromPolice = -1;
  if (!best) {
    for (const car of cars) {
      if (car.showcase) continue;
      if (Math.abs(G.player.y - (car.y || 0)) > 2.8) continue;
      const d2 = (car.x - G.player.x) ** 2 + (car.z - G.player.z) ** 2;
      if (d2 < bd) { bd = d2; best = car; }
    }
    for (let i = 0; i < policeUnits.length; i++) {
      const pol = policeUnits[i];
      if (Math.abs(G.player.y - (pol.y || 0)) > 2.8) continue;
      const d2 = (pol.x - G.player.x) ** 2 + (pol.z - G.player.z) ** 2;
      if (d2 < bd) { bd = d2; best = pol; fromPolice = i; }
    }
  }
  if (!best) { showNotice('附近没有可驾驶载具 · 按 V 召唤个人改装座驾', 2000); return; }

  if (fromPolice >= 0) {
    policeUnits.splice(fromPolice, 1);
    const stolenPol = makeVehicleEntity({ type: 'police', x: best.x, z: best.z, yaw: best.yaw, color: [1, 1, 1], ai: false, owned: false });
    cars.push(stolenPol);
    best = stolenPol;
    raiseHeat(1, '强夺治安局巡逻警车');
  } else if (best.ai && !best.owned) {
    best.ai = false; best.parked = false;
    if (best.type === 'police') raiseHeat(1, '强夺治安局巡逻警车');
    else ejectCarDriverNpc(best);
  } else {
    best.ai = false; best.parked = false;
  }

  G.player.flying = false; G.player.wallRunning = false; syncMoveHUD();
  G.driving = best; G.cam.manualT = 0;
  ensureAudio(); audioClick(); refreshHUDStatic();
  const def = VEHICLE_DEFS[best.type] || VEHICLE_DEFS.sedan;
  showNotice('驾驶 · ' + def.cn + ' · Space 手刹漂移 / Shift 氮气 / 冲上霓虹跳台飞跃!', 2800);
}

function summonPersonalCar(typeOverride, autoMount = false) {
  if (G.prison && G.prison.jailed) {
    showNotice('⛓️ 拘留服刑期间无法使用飞行/传送/空投 · 请完成劳改出狱或设法越狱!', 2400);
    return;
  }
  const type = (typeOverride && VEHICLE_DEFS[typeOverride]) ? typeOverride : G.defaultCar;
  if (!VEHICLE_DEFS[type]) return;
  if (!autoMount && (G.ridingBalloon || G.pilotingHeli || G.ridingTram || G.ridingGondola)) {
    showNotice('高空乘坐中无法空投街车 · 请先降落或按 E/F 离开', 2200);
    return;
  }
  if (G.ownedCars.has(type)) G.defaultCar = type;
  if (G.ridingTram) G.ridingTram = null;
  if (G.ridingBalloon) G.ridingBalloon = null;
  if (G.ridingGondola) G.ridingGondola = null;
  if (G.pilotingHeli) { G.pilotingHeli.parked = false; G.pilotingHeli = null; }
  if (G.driving) { bankDriftReward(G.driving); G.driving.boosting = false; G.driving = null; }

  let car = cars.find(c => c.owned && !c.showcase);
  const paint = PAINT_PRESETS[G.carPaintIdx] ? PAINT_PRESETS[G.carPaintIdx].c : [0.95, 0.96, 0.98];
  if (!car) {
    car = makeVehicleEntity({ type, x: G.player.x, z: G.player.z, yaw: G.cam.yaw, color: paint, ai: false, parked: false, owned: true });
    cars.push(car);
  }
  car.type = type;
  car.color = paint.slice();
  car.underglow = VEHICLE_DEFS[type].glow;
  car.owned = true; car.ai = false; car.parked = false;
  car.vx = 0; car.vy = 0; car.vz = 0; car.speed = 0; car.pitch = 0; car.roll = 0; car.airTime = 0;
  car.nos = 100; car.driftScore = 0; car.driftMult = 1.0; car.drifting = false;

  const fx = -Math.sin(G.cam.yaw), fz = -Math.cos(G.cam.yaw);
  const rawX = autoMount ? G.player.x : G.player.x + fx * 3.8;
  const rawZ = autoMount ? G.player.z : G.player.z + fz * 3.8;
  const [sx, sz] = resolveBodyXZ(rawX, rawZ, G.player.x, G.player.z, 1.25, 0);
  const surf = safeGroundHeight(sx, sz, 0);
  car.x = sx; car.z = sz; car.y = surf.y; car.yaw = G.cam.yaw;

  spawnFx(car.x, car.y + 0.25, car.z, [0.38, 0.92, 1.0], 3.4, 1, 0.55, 0, 0, 0, car.yaw, 1.85);
  spawnFx(car.x, car.y + 1.0, car.z, [1.0, 0.72, 0.36], 2.1, 0, 0.45, 0, 1.8, 0, 0, 1.5);
  audioDash();

  if (autoMount) {
    G.player.flying = false; G.player.wallRunning = false; G.player.y = car.y; G.driving = car; G.cam.manualT = 0;
  }
  refreshHUDStatic();
  if (G.phoneOpen) renderPhoneBody();
  saveNow();
  showNotice((autoMount ? '已驾驶出库 · ' : '已空投召唤 · ') + VEHICLE_DEFS[type].cn + (autoMount ? '' : ' · 按 F 上车'), 2200);
}

function resetCarUpright() {
  const v = G.driving; if (!v) return;
  const rx = nearestRoadCoord(v.x), rz = nearestRoadCoord(v.z);
  if (Math.abs(v.x - rx) < Math.abs(v.z - rz)) { v.x = rx - 2.3; v.yaw = 0; }
  else { v.z = rz + 2.3; v.yaw = -Math.PI / 2; }
  v.y = 0; v.vy = 0; v.airTime = 0; v.vx = 0; v.vz = 0; v.speed = 0; v.pitch = 0; v.roll = 0; v.drifting = false;
  audioClick();
  showNotice('载具已复位至主干道', 1500);
}

function updateDrivenVehicle(dt) {
  const v = G.driving; if (!v) return;
  const def = VEHICLE_DEFS[v.type] || VEHICLE_DEFS.sedan;
  if (keys.has('ArrowLeft')) { G.cam.yaw += 1.8 * dt; G.cam.manualT = 1.2; }
  if (keys.has('ArrowRight')) { G.cam.yaw -= 1.8 * dt; G.cam.manualT = 1.2; }

  let throttle = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - G.touchJoy.y;
  let steerIn = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0) - G.touchJoy.x;
  throttle = clamp(throttle, -1, 1);
  steerIn = clamp(steerIn, -1, 1);
  const handbrake = keys.has('Space') || G.touchAscend;
  const wantBoost = (keys.has('ShiftLeft') || keys.has('ShiftRight') || G.touchSprint) && throttle > 0.1;

  const isOwned = v.owned || G.ownedCars.has(v.type);
  const engLv = isOwned ? (G.tuning.engine || 0) : 0;
  const drfLv = isOwned ? (G.tuning.drift || 0) : 0;
  const nosLv = isOwned ? (G.tuning.nitro || 0) : 0;

  const maxSpd = def.maxSpd * (1 + engLv * 0.095);
  const accelBase = def.accel * (1 + engLv * 0.12);
  const nitroMul = 1 + nosLv * 0.16;
  const nosRegen = (getDiscStat().nos || 1.0) * (1 + nosLv * 0.20);

  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
  let vFwd = v.vx * fx + v.vz * fz;
  let vLat = v.vx * rx + v.vz * rz;
  const prevFwd = vFwd;
  const airborne = (v.airTime || 0) > 0.08;

  // Nitro Boost (NOS)
  if (wantBoost && v.nos > 3 && vFwd > 1.5) {
    v.boosting = true;
    v.nos = Math.max(0, v.nos - dt * 25);
    vFwd += accelBase * 0.65 * nitroMul * dt;
    state.speedFx = lerp(state.speedFx || 0, clamp(Math.abs(vFwd) / 36, 0.4, 1.0), Math.min(1, dt * 8));
    if (Math.random() < 0.85) {
      const bx = v.x - fx * (def.halfL + 0.12), bz = v.z - fz * (def.halfL + 0.12);
      for (const side of (v.type === 'moto' ? [0] : [-0.46, 0.46])) {
        spawnFx(bx + rx * side, (v.y || 0) + 0.34, bz + rz * side, [0.36, 0.92, 1.35], 0.55, 2, 0.14, -fx * 6, 0.2, -fz * 6, v.yaw, 1.6);
      }
    }
  } else {
    v.boosting = false;
    v.nos = Math.min(100, (v.nos ?? 100) + dt * (4.2 + (v.drifting ? 17.5 : 0)) * nosRegen);
    state.speedFx = lerp(state.speedFx || 0, clamp((Math.abs(vFwd) - 24) / 26, 0, 0.55), Math.min(1, dt * 5));
  }

  // Longitudinal Acceleration / Braking / Reverse
  const topCap = maxSpd * (v.boosting ? 1.24 : 1.0);
  if (!airborne) {
    if (throttle > 0.04) {
      if (vFwd < -0.5) vFwd += def.brake * throttle * dt;
      else if (vFwd < topCap) vFwd += accelBase * throttle * (1 - clamp(vFwd / (topCap * 1.12), 0, 0.55)) * dt;
    } else if (throttle < -0.04) {
      if (vFwd > 0.8) vFwd += def.brake * throttle * dt;
      else if (vFwd > -def.revSpd) vFwd += accelBase * 0.72 * throttle * dt;
    } else {
      vFwd *= Math.exp(-dt * 1.35);
      if (Math.abs(vFwd) < 0.12) vFwd = 0;
    }
    if (handbrake && Math.abs(vFwd) > 0.5) {
      vFwd *= Math.exp(-dt * (Math.abs(steerIn) > 0.18 ? 0.55 : 2.8));
    }
  }

  // Steering, Independent Wheel Spin & LSD Handbrake Drift
  v.steerAngle = lerp(v.steerAngle || 0, steerIn, Math.min(1, dt * 11.5));
  v.steerVisual = lerp(v.steerVisual || 0, v.steerAngle * 0.48, Math.min(1, dt * 14));
  v.wheelSpin = (v.wheelSpin || 0) + (vFwd / Math.max(0.28, def.wheelR || 0.36)) * dt;

  const spdAbs = Math.abs(vFwd);
  const steerAuth = clamp(spdAbs / 4.8, 0, 1) * (1 - clamp(spdAbs / 74, 0, 0.34)) * (airborne ? 0.18 : 1.0);
  const revSign = vFwd < -0.4 ? -1 : 1;
  const initiatingDrift = !airborne && handbrake && spdAbs > 6.5 && Math.abs(v.steerAngle) > 0.14;
  const holdingDrift = !airborne && v.drifting && spdAbs > 6.0 && (handbrake || Math.abs(vLat) > 3.6);
  v.drifting = initiatingDrift || holdingDrift;

  let yawRate = v.steerAngle * def.steer * steerAuth * revSign;
  if (v.drifting) {
    yawRate *= 1.26 + drfLv * 0.08;
    vLat += -v.steerAngle * spdAbs * (0.48 + drfLv * 0.05) * dt;
  }
  v.yaw += yawRate * dt;

  const nfx = -Math.sin(v.yaw), nfz = -Math.cos(v.yaw);
  const nrx = Math.cos(v.yaw), nrz = -Math.sin(v.yaw);
  const grip = airborne ? 0.35 : (v.drifting ? Math.max(1.25, def.driftGrip - drfLv * 0.11) : def.grip);
  vLat *= Math.exp(-dt * grip);

  v.vx = nfx * vFwd + nrx * vLat;
  v.vz = nfz * vFwd + nrz * vLat;
  v.speed = vFwd;

  // Drift Telemetry & Smoke FX
  if (v.drifting && Math.abs(vLat) > 2.2) {
    v.driftGraceT = 0.72;
    v.driftScore = (v.driftScore || 0) + (Math.abs(vLat) * 4.5 + spdAbs * 0.85) * dt * (1 + drfLv * 0.18);
    v.driftMult = Math.min(5.0, (v.driftMult || 1.0) + dt * (0.36 + drfLv * 0.08));
    if (Math.random() < 0.75) {
      const rxRear = v.x - nfx * (def.halfL * 0.65), rzRear = v.z - nfz * (def.halfL * 0.65);
      for (const s of (v.type === 'moto' ? [0] : [-0.82, 0.82])) {
        spawnFx(rxRear + nrx * s, (v.y || 0) + 0.18, rzRear + nrz * s, [0.72, 0.78, 0.92], 0.55 + Math.random() * 0.35, 0, 0.38, -v.vx * 0.15, 0.65, -v.vz * 0.15, 0, 2.2);
      }
    }
  } else if (v.driftScore > 0) {
    v.driftGraceT = (v.driftGraceT || 0) - dt;
    if (v.driftGraceT <= 0) bankDriftReward(v);
  }

  // World & Building Collider Resolution
  const ox = v.x, oz = v.z;
  const colRad = v.type === 'moto' ? 0.72 : 1.18;
  const [nx, nz, hitWall] = resolveBodyXZ(ox + v.vx * dt, oz + v.vz * dt, ox, oz, colRad, v.y || 0);
  if (hitWall) {
    const realVx = (nx - ox) / Math.max(dt, 0.004), realVz = (nz - oz) / Math.max(dt, 0.004);
    const impact = Math.hypot(v.vx - realVx, v.vz - realVz);
    v.vx = realVx * 0.86; v.vz = realVz * 0.86;
    v.speed = v.vx * nfx + v.vz * nfz;
    if (impact > 9.5) {
      G.cam.shake = Math.max(G.cam.shake || 0, clamp(impact / 28, 0.12, 0.48));
      spawnFx(nx + nfx * 1.4, (v.y || 0) + 0.55, nz + nfz * 1.4, [1.0, 0.72, 0.32], 0.9, 0, 0.28, 0, 1.5, 0, 0, 1.8);
      if (AU.ctx) synthKick(AU.ctx.currentTime, 110, 0.045);
      if (impact > 16.5) {
        damageBuildingFacade(nx + nfx * 1.4, (v.y || 0) + 0.9, nz + nfz * 1.4, Math.round(impact * 1.8));
      }
      if (impact > 18) { v.driftScore = 0; v.driftMult = 1.0; }
    }
  }
  v.x = nx; v.z = nz;

  // 3D Elevation & Stunt Ramp Jump Physics!
  const surf = safeGroundHeight(v.x, v.z, v.y || 0);
  v.y = v.y || 0; v.vy = v.vy || 0;

  // Leaving the high lip of a Neon Stunt Ramp -> LAUNCH AIRBORNE from the ramp crest!
  if (!surf.onRamp && v.onRampPrev) {
    if (spdAbs > 8.5 && v.y >= 1.1) {
      v.vy = Math.max(v.vy, spdAbs * (v.lastRampSlope || 0.27) * 0.92 + 2.4);
      v.jumpStartX = v.x; v.jumpStartZ = v.z; v.airTime = 0.02;
      if (v.vy > 5.8) {
        G.combat.stuntSlowT = 0.85;
        spawnFx(v.x, v.y + 0.35, v.z, [0.35, 0.96, 1.3], 3.8, 1, 0.45, 0, 0, 0, v.yaw, 2.0);
        audioDash();
      }
    }
    v.onRampPrev = null;
  }

  let slopeRoll = 0;
  if (v.y <= surf.y + 0.20 && v.vy <= 1.2) {
    // Check Stunt Touchdown!
    if ((v.airTime || 0) > 0.42) {
      const jumpDist = Math.hypot(v.x - (v.jumpStartX || v.x), v.z - (v.jumpStartZ || v.z));
      if (jumpDist > 10.5 || v.airTime > 0.62) {
        const isNew = v.lastRampId && !G.stuntsDone.has(v.lastRampId);
        if (v.lastRampId) G.stuntsDone.add(v.lastRampId);
        const reward = clamp(Math.round(180 + jumpDist * 11 + v.airTime * 115 + (isNew ? 160 : 0)), 200, 650);
        addMoney(reward, '飞车特技着陆');
        showStuntBanner(isNew ? 'NEW STUNT JUMP · 全新飞跃纪录!' : 'INSANE STUNT JUMP · 凌空飞跃',
          '飞跃 ' + jumpDist.toFixed(1) + 'm · 滞空 ' + v.airTime.toFixed(2) + 's · +₣ ' + reward);
        spawnFx(v.x, surf.y + 0.3, v.z, [1.0, 0.82, 0.32], 4.8, 1, 0.55, 0, 0, 0, v.yaw, 2.0);
        G.cam.shake = Math.max(G.cam.shake || 0, 0.32);
        G.cam.landVel = (G.cam.landVel || 0) + 1.4;
        audioCollect(false); saveNow();
      }
    }
    v.y = surf.y; v.vy = 0; v.airTime = 0;
    if (surf.onRamp) {
      v.onRampPrev = surf.ramp || { id: 'ramp_' + Math.round(v.x) };
      v.lastRampSlope = surf.slopeY || 0.27;
      v.lastRampId = (surf.ramp && surf.ramp.id) || v.lastRampId;
    }
    // 4-point axle terrain sampling for true ramp pitch & roll alignment
    const hF = safeGroundHeight(v.x + nfx * 1.38, v.z + nfz * 1.38, (v.y || 0) + 1.4).y;
    const hR = safeGroundHeight(v.x - nfx * 1.38, v.z - nfz * 1.38, (v.y || 0) + 1.4).y;
    const hL = safeGroundHeight(v.x - nrx * 0.90, v.z - nrz * 0.90, (v.y || 0) + 1.4).y;
    const hRt = safeGroundHeight(v.x + nrx * 0.90, v.z + nrz * 0.90, (v.y || 0) + 1.4).y;
    const slopePitch = Math.atan2(hF - hR, 2.76);
    const accelPitch = clamp((prevFwd - vFwd) / Math.max(dt, 0.004) * 0.0016, -0.045, 0.055);
    v.pitch = lerp(v.pitch || 0, slopePitch - accelPitch, Math.min(1, dt * 14));
    slopeRoll = Math.atan2(hRt - hL, 1.80);
  } else {
    v.airTime = (v.airTime || 0) + dt;
    v.vy -= 19.2 * dt;
    v.y += v.vy * dt;
    if (v.y < surf.y) { v.y = surf.y; }
    v.pitch = lerp(v.pitch || 0, clamp(v.vy * 0.030, -0.34, 0.38), Math.min(1, dt * 5));
  }

  const tgtRoll = (v.type === 'moto'
    ? clamp(-v.steerAngle * clamp(spdAbs / 20, 0, 1) * 0.42, -0.45, 0.45)
    : clamp(v.steerAngle * clamp(spdAbs / 24, 0, 1) * 0.075, -0.085, 0.085)) + slopeRoll;
  v.roll = lerp(v.roll || 0, tgtRoll, Math.min(1, dt * 10));

  // 120 Destructible Street Props Smashing (Never blocks car! +6 NOS & +₣15 Chaos Combo!)
  if (typeof destructProps !== 'undefined' && spdAbs > 5.0) {
    for (const dp of destructProps) {
      if (!dp.active) continue;
      if (Math.hypot(dp.x - v.x, dp.z - v.z) < 2.25 && Math.abs((dp.y || 0) - v.y) < 2.4) {
        dp.active = false;
        dp.respawnT = 24.0;
        dp.vx = v.vx * 1.45 + (Math.random() - 0.5) * 9.5;
        dp.vy = 6.2 + spdAbs * 0.34;
        dp.vz = v.vz * 1.45 + (Math.random() - 0.5) * 9.5;
        dp.rotVel = (Math.random() < 0.5 ? 1 : -1) * (9 + Math.random() * 8);
        v.nos = Math.min(100, (v.nos || 0) + 6);
        G.chaosCombo = (G.chaosCombo || 0) + 1;
        G.chaosTimer = 3.6;
        G.money += 15;
        spawnFx(dp.x, (dp.y || 0) + 0.5, dp.z, dp.color || [1.0, 0.72, 0.28], 1.45, 0, 0.32, dp.vx * 0.25, 2.5, dp.vz * 0.25, 0, 1.9);
        spawnFloatText(dp.x, (dp.y || 0) + 1.3, dp.z, 'CHAOS ×' + G.chaosCombo + ' +₣15', 'crit');
        noiseBurst(980, 1.1, 0.025, 0.09);
        if (G.chaosCombo % 6 === 0) damageBuildingFacade(dp.x, (dp.y || 0) + 0.8, dp.z, 28);
      }
    }
  }

  // Vehicle vs Pedestrians (car-ramming triggers NPC harm Wanted!)
  if (spdAbs > 6.5 && (v.y || 0) < 2.2) {
    notifyNpcThreat(v.x, v.y || 0, v.z, 8.5, 1.85, nfx, nfz, true);
  }

  // Vehicle vs Traffic & Rival Cars
  for (const other of cars) {
    if (other === v || other.showcase) continue;
    const dx = other.x - v.x, dz = other.z - v.z, dist = Math.hypot(dx, dz);
    const minSep = (v.type === 'moto' ? 0.8 : 1.25) + (other.type === 'moto' ? 0.8 : 1.25);
    if (dist < minSep && dist > 0.001 && Math.abs((other.y || 0) - v.y) < 2.0) {
      const ux = dx / dist, uz = dz / dist, pen = minSep - dist;
      v.x -= ux * pen * 0.45; v.z -= uz * pen * 0.45;
      other.x += ux * pen * 0.55; other.z += uz * pen * 0.55;
      const relSpd = Math.hypot(v.vx, v.vz);
      v.vx *= 0.72; v.vz *= 0.72; v.speed *= 0.72;
      other.flashT = 0.22;
      if (relSpd > 10) {
        G.cam.shake = Math.max(G.cam.shake || 0, 0.22);
        spawnFx(v.x + ux * 1.2, v.y + 0.65, v.z + uz * 1.2, [1.0, 0.76, 0.35], 1.1, 0, 0.3, 0, 1.4, 0, 0, 1.7);
        if (other.type === 'police') raiseHeat(1, '冲撞治安局巡逻警车');
      }
    }
  }

  // Vehicle Ramming vs Anomaly Sentinels & Police Officers
  if (spdAbs > 8.5) {
    for (let i = sentinels.length - 1; i >= 0; i--) {
      const s = sentinels[i];
      const dx = s.x - v.x, dz = s.z - v.z, dist = Math.hypot(dx, dz);
      if (dist < 2.45 && (s.ramCd || 0) <= 0) {
        s.ramCd = 0.55;
        const dmg = Math.round(spdAbs * 3.4);
        if (s.archetype !== 'boss') { s.x += (dx / (dist || 1)) * 2.4; s.z += (dz / (dist || 1)) * 2.4; }
        G.cam.shake = Math.max(G.cam.shake || 0, 0.26);
        damageSentinel(s, dmg, v.type === 'super' ? 'plasma' : 'cryo', 26);
      }
    }
  }
  if (spdAbs > 7.5 && typeof policeOfficers !== 'undefined') {
    for (let i = policeOfficers.length - 1; i >= 0; i--) {
      const off = policeOfficers[i];
      const dx = off.x - v.x, dz = off.z - v.z, dist = Math.hypot(dx, dz);
      if (dist < 2.25 && (off.ramCd || 0) <= 0 && Math.abs((off.y || 0) - (v.y || 0)) < 2.4) {
        off.ramCd = 0.55;
        const dmg = Math.round(spdAbs * 3.2);
        const [kx, kz] = resolveWalk(off.x + (dx / (dist || 1)) * 2.4, off.z + (dz / (dist || 1)) * 2.4, off.x, off.z, off.y || 0);
        off.x = kx; off.z = kz;
        G.cam.shake = Math.max(G.cam.shake || 0, 0.24);
        damageOfficer(off, dmg, 26);
      }
    }
  }

  G.player.x = v.x; G.player.z = v.z; G.player.y = v.y; G.player.face = v.yaw; G.player.speed = Math.hypot(v.vx, v.vz);
  G.stats.time += dt; G.stats.meters += G.player.speed * dt;
  const nd = districtAt(v.x, v.z);
  if (nd !== G.district) { G.district = nd; G.visited.add(nd); showLocBanner(nd); refreshHUDStatic(); }
  collectNearbyShards(v.x, v.z, 2.8);
}

/* ==========================================================================
   PILLAR 3: COMBAT 2.0 — LOCK-ON, PARRY, TRI-ESPER REACTIONS, 4 ARCHETYPES & BOSS
   ========================================================================== */
function getActiveHeroDef() {
  return SQUAD_DEFS.find(h => h.id === G.activeHero) || SQUAD_DEFS[0];
}

function registerComboHit(reactText = '', addHits = 1) {
  const c = G.combat;
  c.comboHits = (c.comboHits || 0) + addHits;
  c.comboTimer = 4.6;
  const h = c.comboHits;
  c.comboRank = h >= 35 ? 'SSS' : h >= 26 ? 'SS' : h >= 19 ? 'S' : h >= 13 ? 'A' : h >= 8 ? 'B' : h >= 4 ? 'C' : 'D';
  if (reactText) { c.lastReact = reactText; c.lastReactT = 3.4; }
}

function findNearestSentinel(px, pz, maxDist, preferFront = true) {
  if (G.lockTarget && G.lockTarget.hp > 0 && Math.hypot(G.lockTarget.x - px, G.lockTarget.z - pz) <= maxDist + 6) {
    return G.lockTarget;
  }
  const fx = -Math.sin(G.cam.yaw), fz = -Math.cos(G.cam.yaw);
  let best = null, bestScore = Infinity;
  for (const s of sentinels) {
    if (s.hp <= 0) continue;
    const dx = s.x - px, dz = s.z - pz, dist = Math.hypot(dx, dz);
    if (dist > maxDist) continue;
    const dot = dist > 0.1 ? (dx / dist * fx + dz / dist * fz) : 1;
    const score = preferFront ? dist * (1.28 - dot * 0.38) : dist;
    if (score < bestScore) { bestScore = score; best = s; }
  }
  return best;
}

function toggleLockOn() {
  if (G.mode !== 'playing' || G.driving) return;
  if (G.lockTarget && G.lockTarget.hp > 0) {
    G.lockTarget = null;
    audioClick();
    showNotice('已解除目标锁定', 1000);
    return;
  }
  const tgt = findNearestSentinel(G.player.x, G.player.z, 38.0, true);
  if (tgt) {
    G.lockTarget = tgt;
    audioClick();
    showNotice('已锁定 · ' + (tgt.name || ARCHETYPE_NAMES[tgt.archetype] || '异象实体'), 1200);
  }
}

function setupAnomalies() {
  anomalies.length = 0;
  sentinels.length = 0;
  projectiles.length = 0;
  for (const az of ANOMALY_ZONES) {
    const cleared = G.clearedAnoms && G.clearedAnoms.has(az.id);
    const rift = {
      id: az.id, cn: az.cn, district: az.district, x: az.pos[0], z: az.pos[1],
      reward: az.reward, color: az.color, cleared, phase: Math.random() * TAU, guardsAlive: 0
    };
    anomalies.push(rift);
    if (!cleared) spawnRiftGuards3(rift, az);
  }
}

function makeSentinelEntity(opts) {
  const arch = opts.archetype || 'mimic';
  const lv = opts.level || 1;
  const baseHp = arch === 'boss' ? 1850 : arch === 'archon' ? 185 + lv * 48 : arch === 'mimic' ? 135 + lv * 36 : 105 + lv * 30;
  const baseStg = arch === 'boss' ? 260 : arch === 'archon' ? 120 : arch === 'mimic' ? 90 : 70;
  return Object.assign({
    riftId: opts.riftId || '', archetype: arch, name: opts.name || ARCHETYPE_NAMES[arch] || '异象实体',
    x: opts.x || 0, y: arch === 'archon' ? 1.55 : 0.0, z: opts.z || 0,
    vy: 0, homeX: opts.x || 0, homeZ: opts.z || 0, orbitA: opts.orbitA || 0, orbitR: opts.orbitR || 4.8,
    yaw: opts.yaw || 0, hp: baseHp, maxHp: baseHp,
    stagger: baseStg, maxStagger: baseStg, staggeredT: 0,
    shield: arch === 'archon' ? 50 : 0, defShredT: 0, phase: 1, spawnedAdds: false,
    level: lv, color: opts.color || [1.0, 0.35, 0.72],
    primedElem: null, primedT: 0, freezeT: 0, hurtT: 0, ramCd: 0,
    atkCd: 1.6 + Math.random() * 1.2, telegraphT: 0, parryable: false, leapT: 0, pillarT: 0
  }, opts);
}

function spawnRiftGuards3(rift, az) {
  const count = az.guards || 3;
  const pool = (Array.isArray(az.archetypes) && az.archetypes.length) ? az.archetypes : ['mimic', 'stalker', 'archon'];
  rift.guardsAlive = count;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    const r = 4.4 + (i % 2) * 1.5;
    const arch = pool[i % pool.length];
    sentinels.push(makeSentinelEntity({
      riftId: rift.id, archetype: arch,
      x: rift.x + Math.cos(a) * r, z: rift.z + Math.sin(a) * r,
      homeX: rift.x, homeZ: rift.z, orbitA: a, orbitR: r, yaw: a + Math.PI,
      level: az.level || 1, color: rift.color, atkCd: 1.5 + i * 0.75
    }));
  }
}

function spawnBoss(teleportNear = false) {
  const ba = (typeof BOSS_ARENA !== 'undefined')
    ? BOSS_ARENA : { id: 'boss_eclipse', cn: '永夜钟楼巨像 · 异象领主', pos: [31, 206], reward: 2800, color: [1.0, 0.26, 0.52] };
  let boss = sentinels.find(s => s.archetype === 'boss' && s.hp > 0);
  if (!boss) {
    boss = makeSentinelEntity({
      riftId: ba.id, archetype: 'boss', name: ba.cn,
      x: ba.pos[0], y: 0, z: ba.pos[1], homeX: ba.pos[0], homeZ: ba.pos[1],
      orbitA: 0, orbitR: 6.0, yaw: Math.PI, level: 5, color: ba.color, reward: ba.reward, atkCd: 2.0
    });
    sentinels.push(boss);
    G.lockTarget = boss;
    spawnFx(boss.x, 3.0, boss.z, [1.0, 0.25, 0.58], 10.5, 1, 0.95, 0, 0, 0, 0, 2.3);
    spawnFx(boss.x, 0.2, boss.z, [1.0, 0.2, 0.55], 5.0, 4, 1.2, 0, 0, 0, 0, 1.4);
    audioSynergy();
  }
  if (teleportNear) {
    fastTravelTo(ba.pos[0], ba.pos[1] - 18, ba.cn);
    G.cam.yaw = Math.PI;
  }
  if (G.phoneOpen) togglePhone(false);
  refreshHUDStatic();
  showNotice('★ 高危领主觉醒 · ' + ba.cn + ' 已降临港湾栈桥! 善用 [RMB/Q] 金环弹刀破韧!', 3600);
  return boss;
}

function findNearestPoliceOfficer(px, pz, maxDist) {
  if (typeof policeOfficers === 'undefined' || !policeOfficers.length) return null;
  let best = null, bestD = maxDist;
  for (const off of policeOfficers) {
    if (off.hp <= 0) continue;
    const d = Math.hypot(off.x - px, off.z - pz);
    if (d < bestD) { bestD = d; best = off; }
  }
  return best;
}

function performParry() {
  if (G.mode !== 'playing' || G.driving) return false;
  const p = G.player;
  let parried = null, bestD = 10.5;
  for (const s of sentinels) {
    if (s.hp <= 0 || !s.parryable) continue;
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    if (d < bestD) { bestD = d; parried = s; }
  }
  if (!parried && typeof policeOfficers !== 'undefined') {
    let parriedOff = null, bestOffD = 6.5;
    for (const off of policeOfficers) {
      if (off.hp <= 0 || !off.parryable) continue;
      const d = Math.hypot(off.x - p.x, off.z - p.z);
      if (d < bestOffD) { bestOffD = d; parriedOff = off; }
    }
    if (parriedOff) {
      parriedOff.parryable = false;
      parriedOff.telegraphT = 0;
      parriedOff.fireCd = 2.4;
      parriedOff.hurtT = 0.35;
      G.combat.hitstopT = 0.068;
      G.combat.invulnT = Math.max(G.combat.invulnT, 0.85);
      G.combat.res = Math.min(100, G.combat.res + 26);
      G.cam.shake = Math.max(G.cam.shake || 0, 0.42);
      p.face = Math.atan2(-(parriedOff.x - p.x), -(parriedOff.z - p.z));
      G.combat.swingT = 1.0;
      audioParry();
      spawnFx(parriedOff.x, (parriedOff.y || 0) + 1.35, parriedOff.z, [1.6, 1.35, 0.35], 4.8, 1, 0.45, 0, 0, 0, p.face, 2.2);
      spawnFloatText(parriedOff.x, (parriedOff.y || 0) + 2.2, parriedOff.z, '✦ 弹刀振刀! CLANG!', 'crit');
      registerComboHit('✦ 完美弹刀 · 缴械反击', 3);
      const hDef = getActiveHeroDef();
      damageOfficer(parriedOff, Math.round(hDef.atkDmg * 1.45), 40);
      return true;
    }
  }
  if (!parried) return false;

  // CLANG! Golden-Ring Perfect Parry (弹刀振刀)
  parried.parryable = false;
  parried.telegraphT = 0;
  parried.atkCd = 2.8;
  parried.hurtT = 0.35;
  G.combat.hitstopT = 0.068;
  G.combat.invulnT = Math.max(G.combat.invulnT, 0.85);
  G.combat.res = Math.min(100, G.combat.res + 26);
  G.cam.shake = Math.max(G.cam.shake || 0, 0.42);
  p.face = Math.atan2(-(parried.x - p.x), -(parried.z - p.z));
  G.combat.swingT = 1.0;

  audioParry();
  spawnFx(parried.x, parried.y + 1.4, parried.z, [1.6, 1.35, 0.35], 5.6, 1, 0.48, 0, 0, 0, p.face, 2.2);
  spawnFx(parried.x, parried.y + 1.5, parried.z, [1.8, 1.5, 0.7], 3.2, 0, 0.38, 0, 1.5, 0, 0, 1.9);
  spawnFloatText(parried.x, parried.y + 2.3, parried.z, '✦ 弹刀振刀! CLANG!', 'crit');
  registerComboHit('✦ 完美弹刀 · 破韧打击', 3);

  const hDef = getActiveHeroDef();
  const shatterAmt = (parried.maxStagger || 100) * 0.55;
  damageSentinel(parried, Math.round(hDef.atkDmg * 1.45), hDef.elemKey, shatterAmt);
  return true;
}

function switchHero(heroId) {
  if (!SQUAD_DEFS.some(h => h.id === heroId) || G.activeHero === heroId) return;
  G.activeHero = heroId;
  const hDef = getActiveHeroDef();
  const px = G.driving ? G.driving.x : G.player.x, pz = G.driving ? G.driving.z : G.player.z;
  spawnFx(px, G.player.y + 0.9, pz, hDef.color, 2.3, 1, 0.38, 0, 0, 0, G.player.face, 1.75);
  audioAttack(heroId);

  if (!G.driving && G.mode === 'playing') {
    if (performParry()) { refreshHUDStatic(); saveNow(); return; }
    const near = findNearestSentinel(px, pz, 13.5, true);
    if (near) {
      G.player.face = Math.atan2(-(near.x - px), -(near.z - pz));
      G.combat.swingT = 1.0;
      spawnFx(near.x, near.y + 0.6, near.z, hDef.color, 2.6, 1, 0.42, 0, 0, 0, G.player.face, 1.8);
      for (let i = sentinels.length - 1; i >= 0; i--) {
        const s = sentinels[i];
        if (Math.hypot(s.x - near.x, s.z - near.z) < 5.4) {
          damageSentinel(s, Math.round(hDef.atkDmg * 0.95), hDef.elemKey, 18);
        }
      }
    }
  }
  refreshHUDStatic();
  saveNow();
}

function triggerDash() {
  if (G.mode !== 'playing' || G.driving) return;
  // Right-click during golden ring triggers CLANG! Perfect Parry first!
  if (performParry()) return;
  if (G.combat.dashCd > 0) return;
  const p = G.player, cam = G.cam, hDef = getActiveHeroDef();
  let f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - G.touchJoy.y;
  let s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + G.touchJoy.x;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let dx = fx * f + rx * s, dz = fz * f + rz * s;
  const len = Math.hypot(dx, dz);
  if (len > 0.08) { dx /= len; dz /= len; }
  else { dx = -Math.sin(p.face); dz = -Math.cos(p.face); }

  G.combat.dashDirX = dx; G.combat.dashDirZ = dz;
  G.combat.dashT = 0.21;
  G.combat.dashCd = 1.1 * (getDiscStat().dash || 1.0);
  G.combat.invulnT = Math.max(G.combat.invulnT, 0.38);
  p.face = Math.atan2(-dx, -dz);
  spawnFx(p.x, p.y + 0.85, p.z, hDef.color, 1.9, 1, 0.32, 0, 0, 0, p.face, 1.65);
  audioDash();

  const danger = sentinels.some(st => st.telegraphT > 0 && Math.hypot(st.x - p.x, st.z - p.z) < 8.5) ||
                 (typeof policeOfficers !== 'undefined' && policeOfficers.some(o => o.telegraphT > 0 && Math.hypot(o.x - p.x, o.z - p.z) < 6.5)) ||
                 projectiles.some(pr => pr.enemy && Math.hypot(pr.x - p.x, pr.z - p.z) < 4.5);
  if (danger && G.combat.slowMoT <= 0.2) {
    G.combat.slowMoT = 2.4 * (getDiscStat().slow || 1.0);
    G.combat.res = Math.min(100, G.combat.res + 24);
    state.resFx = 0.72; state.resCol = hDef.color;
    audioSynergy();
    spawnFloatText(p.x, p.y + 1.95, p.z, '✦ 极限闪避 · 时滞领域!', 'crit');
  }
}

function performBasicAttack() {
  if (G.mode !== 'playing' || G.phoneOpen) return;
  if (G.driving) {
    audioHorn(0.85);
    spawnFx(G.driving.x, (G.driving.y || 0) + 1.1, G.driving.z, [0.75, 0.92, 1.0], 1.8, 1, 0.28, 0, 0, 0, 0, 1.7);
    return;
  }
  const p = G.player;
  // Aerial Plunge Slam when pressing LMB mid-air!
  if (!p.flying && !p.grounded && !p.wallRunning && !G.ridingTram && !p.plunging && p.y > 2.4) {
    triggerPlungeSlam();
    return;
  }
  // Golden-ring parry on attack timing!
  if (performParry()) return;
  if (G.combat.atkCd > 0) return;

  const hDef = getActiveHeroDef();
  const combo = G.combat.combo = (G.combat.combo + 1) % 3;
  G.combat.swingT = 1.0;
  const target = findNearestSentinel(p.x, p.z, hDef.atkRange + 3.5, true) || findNearestPoliceOfficer(p.x, p.z, hDef.atkRange + 3.5);
  let aimYaw = G.cam.yaw;
  if (target) aimYaw = Math.atan2(-(target.x - p.x), -(target.z - p.z));
  p.face = aimYaw;
  const fx = -Math.sin(aimYaw), fz = -Math.cos(aimYaw);
  audioAttack(hDef.id);

  if (hDef.id === 'rin') {
    G.combat.atkCd = combo === 2 ? 0.34 : 0.22;
    if (target) {
      const dist = Math.hypot(target.x - p.x, target.z - p.z);
      if (dist > 1.9 && dist < 8.8) {
        const step = Math.min(dist - 1.5, 2.9);
        const [nx, nz] = resolveWalk(p.x + fx * step, p.z + fz * step, p.x, p.z, p.y);
        p.x = nx; p.z = nz;
      }
    }
    const slashSize = combo === 2 ? 3.8 : 2.6;
    spawnFx(p.x + fx * 1.6, p.y + 1.0, p.z + fz * 1.6, hDef.color, slashSize, 1, 0.26, fx * 2, 0, fz * 2, aimYaw + (combo === 1 ? 0.5 : -0.3), 1.45);
    const mult = combo === 2 ? 1.45 : 1.0;
    for (let i = sentinels.length - 1; i >= 0; i--) {
      const s = sentinels[i];
      const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz);
      const reach = s.archetype === 'boss' ? 6.4 : (combo === 2 ? 5.0 : 4.4);
      if (d < reach) {
        const dot = d > 0.1 ? (dx / d * fx + dz / d * fz) : 1;
        if (combo === 2 || dot > -0.15) damageSentinel(s, Math.round(hDef.atkDmg * mult), 'plasma', combo === 2 ? 22 : 12);
      }
    }
    if (typeof policeOfficers !== 'undefined') {
      for (let i = policeOfficers.length - 1; i >= 0; i--) {
        const off = policeOfficers[i];
        const dx = off.x - p.x, dz = off.z - p.z, d = Math.hypot(dx, dz);
        const reach = combo === 2 ? 5.0 : 4.4;
        if (d < reach) {
          const dot = d > 0.1 ? (dx / d * fx + dz / d * fz) : 1;
          if (combo === 2 || dot > -0.15) damageOfficer(off, Math.round(hDef.atkDmg * mult), combo === 2 ? 22 : 12);
        }
      }
    }
    checkTransformerAoEHit(p.x + fx * 1.5, p.z + fz * 1.5, 3.6, Math.round(hDef.atkDmg * mult));
  } else if (hDef.id === 'che') {
    G.combat.atkCd = 0.32;
    const angles = combo === 2 ? [-0.22, -0.07, 0.07, 0.22] : [-0.13, 0, 0.13];
    const ty = target ? (target.y + (target.archetype === 'boss' ? 2.4 : 0.7)) : (p.y + 1.15);
    const py = target ? (ty - (p.y + 1.15)) / Math.max(3, Math.hypot(target.x - p.x, target.z - p.z)) : 0;
    for (const da of angles) {
      const yw = aimYaw + da, bfx = -Math.sin(yw), bfz = -Math.cos(yw);
      projectiles.push({
        x: p.x + bfx * 0.8, y: p.y + 1.18, z: p.z + bfz * 0.8,
        vx: bfx * 28, vy: py * 28, vz: bfz * 28, yaw: yw,
        r: 0.44, dmg: Math.round(hDef.atkDmg * 0.54), elem: 'cryo', chill: 1.4, staggerDmg: 10,
        col: hDef.color, life: 0.9, enemy: false, homing: true
      });
    }
    spawnFx(p.x + fx * 0.9, p.y + 1.18, p.z + fz * 0.9, hDef.color, 1.1, 0, 0.18, 0, 0, 0, aimYaw, 1.5);
  } else {
    G.combat.atkCd = 0.26;
    const count = combo === 2 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const off = count === 2 ? (k === 0 ? -0.07 : 0.07) : 0;
      const yw = aimYaw + off, bfx = -Math.sin(yw), bfz = -Math.cos(yw);
      projectiles.push({
        x: p.x + bfx * 0.85, y: p.y + 1.22, z: p.z + bfz * 0.85,
        vx: bfx * 32, vy: 0, vz: bfz * 32, yaw: yw,
        r: combo === 2 ? 0.62 : 0.48, dmg: Math.round(hDef.atkDmg * (combo === 2 ? 0.85 : 1.0)),
        elem: 'light', staggerDmg: combo === 2 ? 16 : 12, col: hDef.color, life: 1.0, enemy: false, homing: true
      });
    }
    spawnFx(p.x + fx * 0.95, p.y + 1.2, p.z + fz * 0.95, hDef.color, 1.25, 1, 0.2, 0, 0, 0, aimYaw, 1.6);
  }
  // NPC dodge / fear reactions & melee building facade impact
  notifyNpcThreat(p.x + fx * 1.4, p.y, p.z + fz * 1.4, 13.0, hDef.id === 'rin' ? 3.8 : 2.6, fx, fz, false);
  const bHit = findNearbyBuildingHit(p.x + fx * 1.5, p.y + 1.1, p.z + fz * 1.5, 1.55);
  if (bHit) damageBuildingFacade(bHit[0], bHit[1], bHit[2], 14);
}

function performSkill() {
  if (G.mode !== 'playing' || G.driving || G.phoneOpen) return;
  // Skill pressed during golden ring also triggers CLANG! Perfect Parry!
  if (performParry()) return;
  const hDef = getActiveHeroDef();
  if (G.combat.skillCd > 0) return;
  const p = G.player;
  G.combat.skillCd = hDef.skillCd;
  G.combat.swingT = 1.0;
  G.combat.res = Math.min(100, G.combat.res + 18 * (getDiscStat().er || 1.0));
  const target = findNearestSentinel(p.x, p.z, 16.0, true) || findNearestPoliceOfficer(p.x, p.z, 16.0);
  if (target) p.face = Math.atan2(-(target.x - p.x), -(target.z - p.z));
  const fx = -Math.sin(p.face), fz = -Math.cos(p.face);
  audioAttack(hDef.id);

  if (hDef.id === 'zero') {
    spawnFx(p.x, p.y + 0.35, p.z, hDef.color, 5.4, 1, 0.55, 0, 0, 0, p.face, 2.0);
    spawnFx(p.x, p.y + 1.1, p.z, [1.2, 0.92, 0.5], 3.2, 0, 0.45, 0, 0.8, 0, 0, 1.8);
    for (let i = sentinels.length - 1; i >= 0; i--) {
      const s = sentinels[i];
      if (Math.hypot(s.x - p.x, s.z - p.z) < 10.5) {
        s.freezeT = Math.max(s.freezeT, 2.6);
        damageSentinel(s, Math.round(hDef.atkDmg * 1.9), 'light', 32);
      }
    }
    if (typeof policeOfficers !== 'undefined') {
      for (let i = policeOfficers.length - 1; i >= 0; i--) {
        const off = policeOfficers[i];
        if (Math.hypot(off.x - p.x, off.z - p.z) < 10.5) damageOfficer(off, Math.round(hDef.atkDmg * 1.9), 32);
      }
    }
    checkTransformerAoEHit(p.x, p.z, 9.5, Math.round(hDef.atkDmg * 1.9));
  } else if (hDef.id === 'rin') {
    const ox = p.x, oz = p.z;
    const dashDist = target ? Math.min(12.0, Math.hypot(target.x - ox, target.z - oz) + 2.2) : 8.2;
    const [nx, nz] = resolveWalk(ox + fx * dashDist, oz + fz * dashDist, ox, oz, p.y);
    p.x = nx; p.z = nz;
    G.combat.invulnT = Math.max(G.combat.invulnT, 0.45);
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      spawnFx(lerp(ox, nx, t), p.y + 1.0, lerp(oz, nz, t), hDef.color, 2.6, 1, 0.36, 0, 0, 0, p.face + k * 0.6, 1.5);
    }
    for (let i = sentinels.length - 1; i >= 0; i--) {
      const s = sentinels[i];
      const vx = nx - ox, vz = nz - oz, l2 = vx * vx + vz * vz || 1;
      const u = clamp(((s.x - ox) * vx + (s.z - oz) * vz) / l2, 0, 1);
      const d = Math.hypot(s.x - (ox + vx * u), s.z - (oz + vz * u));
      if (d < 3.8) damageSentinel(s, Math.round(hDef.atkDmg * 2.2), 'plasma', 36);
    }
    if (typeof policeOfficers !== 'undefined') {
      for (let i = policeOfficers.length - 1; i >= 0; i--) {
        const off = policeOfficers[i];
        const vx = nx - ox, vz = nz - oz, l2 = vx * vx + vz * vz || 1;
        const u = clamp(((off.x - ox) * vx + (off.z - oz) * vz) / l2, 0, 1);
        const d = Math.hypot(off.x - (ox + vx * u), off.z - (oz + vz * u));
        if (d < 3.8) damageOfficer(off, Math.round(hDef.atkDmg * 2.2), 36);
      }
    }
    checkTransformerAoEHit((ox + nx) * 0.5, (oz + nz) * 0.5, 6.0, Math.round(hDef.atkDmg * 2.2));
  } else {
    const vx = target ? target.x : p.x + fx * 6.5;
    const vz = target ? target.z : p.z + fz * 6.5;
    spawnFx(vx, p.y + 0.45, vz, hDef.color, 4.8, 1, 0.65, 0, 0, 0, 0, 1.6);
    spawnFx(vx, p.y + 1.35, vz, [0.55, 1.1, 1.4], 3.0, 0, 0.55, 0, 0.4, 0, 0, 1.5);
    for (let i = sentinels.length - 1; i >= 0; i--) {
      const s = sentinels[i];
      const d = Math.hypot(s.x - vx, s.z - vz);
      if (d < 10.2) {
        if (s.archetype !== 'boss') { s.x = lerp(s.x, vx, 0.58); s.z = lerp(s.z, vz, 0.58); }
        s.freezeT = Math.max(s.freezeT, 3.0);
        damageSentinel(s, Math.round(hDef.atkDmg * 1.85), 'cryo', 30);
      }
    }
    if (typeof policeOfficers !== 'undefined') {
      for (let i = policeOfficers.length - 1; i >= 0; i--) {
        const off = policeOfficers[i];
        if (Math.hypot(off.x - vx, off.z - vz) < 10.2) damageOfficer(off, Math.round(hDef.atkDmg * 1.85), 30);
      }
    }
    checkTransformerAoEHit(vx, vz, 9.2, Math.round(hDef.atkDmg * 1.85));
  }
  notifyNpcThreat(p.x, p.y, p.z, 14.5, 5.2, fx, fz, true);
  const bHit = findNearbyBuildingHit(p.x + fx * 1.8, p.y + 1.2, p.z + fz * 1.8, 5.5);
  if (bHit) damageBuildingFacade(bHit[0], bHit[1], bHit[2], 38);
}

function performUltimate() {
  if (G.mode !== 'playing' || G.phoneOpen) return;
  if (G.driving) { resetCarUpright(); return; }
  if (G.combat.res < 100) {
    showNotice('环合终结技能量未满 (' + Math.floor(G.combat.res) + '%) · 弹刀或触发三元素反应可快速充能', 1600);
    return;
  }
  const p = G.player, hDef = getActiveHeroDef();
  G.combat.res = 0;
  G.combat.invulnT = 1.35;
  G.combat.swingT = 1.0;
  G.combat.hitstopT = 0.055;
  p.hp = Math.min(p.maxHp, p.hp + 42);
  state.resFx = 1.0; state.resCol = hDef.color;
  G.cam.shake = 0.48;
  audioSynergy();

  const cx = p.x, cz = p.z;
  spawnFx(cx, p.y + 0.3, cz, hDef.color, 7.8, 1, 0.85, 0, 0, 0, 0, 2.2);
  spawnFx(cx, p.y + 0.35, cz, [1.2, 1.15, 1.3], 5.2, 3, 0.8, 0, 0, 0, p.face, 1.5);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    spawnFx(cx + Math.cos(a) * 4.2, p.y + 1.2, cz + Math.sin(a) * 4.2, hDef.color, 2.6, 0, 0.65, Math.cos(a) * 3, 2.2, Math.sin(a) * 3, a, 1.8);
  }
  spawnFloatText(cx, p.y + 2.3, cz, '✦ 终结技 · ' + hDef.ultName + '!', 'syn');
  registerComboHit('✦ ' + hDef.ultName, 4);

  for (let i = sentinels.length - 1; i >= 0; i--) {
    const s = sentinels[i];
    if (Math.hypot(s.x - cx, s.z - cz) < 17.0) {
      s.freezeT = Math.max(s.freezeT, 2.2);
      damageSentinel(s, Math.round(hDef.atkDmg * 4.2), hDef.elemKey, 65);
    }
  }
  if (typeof policeOfficers !== 'undefined') {
    for (let i = policeOfficers.length - 1; i >= 0; i--) {
      const off = policeOfficers[i];
      if (Math.hypot(off.x - cx, off.z - cz) < 17.0) damageOfficer(off, Math.round(hDef.atkDmg * 4.2), 65);
    }
  }
  checkTransformerAoEHit(cx, cz, 14.0, 120);
  notifyNpcThreat(cx, p.y, cz, 18.0, 9.5, -Math.sin(p.face), -Math.cos(p.face), true);
  const bHit = findNearbyBuildingHit(cx, p.y + 1.4, cz, 9.5);
  if (bHit) damageBuildingFacade(bHit[0], bHit[1], bHit[2], 90);
}

function completeAnomalyRift(rift) {
  if (!rift || rift.cleared) return;
  rift.cleared = true;
  rift.guardsAlive = 0;
  G.clearedAnoms.add(rift.id);
  G.player.hp = G.player.maxHp;
  G.combat.res = Math.min(100, G.combat.res + 35);
  state.resFx = Math.max(state.resFx || 0, 0.85);
  state.resCol = rift.color;
  spawnFx(rift.x, 1.6, rift.z, rift.color, 6.2, 1, 0.85, 0, 0, 0, 0, 2.2);
  spawnFx(rift.x, 2.2, rift.z, [1.2, 1.2, 1.3], 3.8, 0, 0.75, 0, 2.2, 0, 0, 1.9);
  if (G.gpsPos && Math.hypot(G.gpsPos[0] - rift.x, G.gpsPos[1] - rift.z) < 16) G.gpsPos = null;
  addMoney(rift.reward, '异象已收容 · ' + rift.cn + ' (' + G.clearedAnoms.size + '/' + ANOMALY_ZONES.length + ')');
  audioCollect(false);
  updateAnomalyVisuals();
  refreshHUDStatic();
  saveNow();
}

function resetAllAnomalies() {
  G.clearedAnoms.clear();
  setupAnomalies();
  updateAnomalyVisuals();
  refreshHUDStatic();
  if (G.phoneOpen) renderPhoneBody();
  if (G.mode === 'shop') renderShopContent();
  saveNow();
  showNotice('全城 ' + ANOMALY_ZONES.length + ' 处超自然异象裂隙已重新苏醒!', 2400);
}

function damageSentinel(s, rawDmg, elemKey, staggerDmg = 14) {
  if (!s || s.hp <= 0) return false;
  const disc = getDiscStat();
  const buffMul = G.combat.buffT > 0 ? 1.22 : 1.0;
  const stagMul = s.staggeredT > 0 ? 2.0 : 1.0;
  const shredMul = (s.defShredT || 0) > 0 ? 1.35 : 1.0;
  let dmg = Math.max(1, Math.round(rawDmg * (disc.dmg || 1.0) * buffMul * stagMul * shredMul));
  if (s.shield > 0) {
    const absorbed = Math.min(s.shield, Math.round(dmg * 0.55));
    s.shield -= absorbed;
    dmg -= absorbed;
  }

  const erMul = (disc.er || 1.0) * (G.combat.buffT > 0 ? 1.25 : 1.0);
  G.combat.res = Math.min(100, G.combat.res + 7.5 * erMul);
  registerComboHit('', 1);

  // Stagger / White Break Bar reduction
  if (s.staggeredT <= 0 && staggerDmg > 0) {
    s.stagger = Math.max(0, (s.stagger || 0) - staggerDmg);
    if (s.stagger <= 0) {
      s.staggeredT = 4.5;
      s.parryable = false; s.telegraphT = 0; s.shield = 0;
      G.combat.hitstopT = Math.max(G.combat.hitstopT, 0.055);
      spawnFx(s.x, s.y + 1.2, s.z, [1.5, 1.5, 1.7], 4.6, 1, 0.55, 0, 0, 0, 0, 2.0);
      spawnFloatText(s.x, s.y + 2.2, s.z, '✦ 破韧 STAGGERED! 2.0×', 'crit');
      audioParry();
    }
  }

  let triggeredReaction = false;
  if (s.primedElem && s.primedElem !== elemKey) {
    triggeredReaction = true;
    const react = getEsperReaction(s.primedElem, elemKey) || { id: 'vortex', cn: '熵灭坍缩', mult: 1.75, color: [0.78, 0.42, 1.3] };
    s.primedElem = null; s.primedT = 0;
    const bonusDmg = Math.round(dmg * (react.mult || 1.7));
    dmg += bonusDmg;
    G.combat.res = Math.min(100, G.combat.res + 22 * erMul);
    G.combat.hitstopT = Math.max(G.combat.hitstopT, 0.045);
    state.resFx = Math.max(state.resFx || 0, 0.85);
    state.resCol = react.color || [0.98, 0.55, 1.0];
    G.cam.shake = Math.max(G.cam.shake || 0, 0.30);
    audioSynergy();
    registerComboHit('✦ ' + react.cn, 3);
    spawnFloatText(s.x, s.y + 2.0, s.z, '✦ ' + react.cn + '! ' + dmg, 'syn');

    if (react.id === 'fission') {
      // 超载裂变: Explosive AoE Blast + upward launch!
      spawnFx(s.x, s.y + 0.8, s.z, [1.2, 0.45, 0.95], 6.4, 1, 0.55, 0, 0, 0, 0, 2.2);
      spawnFx(s.x, s.y + 1.2, s.z, [1.4, 0.85, 0.3], 3.6, 0, 0.45, 0, 2.8, 0, 0, 1.9);
      for (const other of sentinels) {
        if (other !== s && other.hp > 0 && Math.hypot(other.x - s.x, other.z - s.z) < 7.8) {
          other.hp -= Math.round(bonusDmg * 0.72);
          other.stagger = Math.max(0, (other.stagger || 0) - 28);
          other.hurtT = 0.2;
          if (other.archetype !== 'boss') other.vy = 6.2;
          spawnFloatText(other.x, other.y + 1.5, other.z, String(Math.round(bonusDmg * 0.72)), 'syn');
        }
      }
    } else if (react.id === 'prism') {
      // 棱镜折射: Spawns 4 homing refracted laser projectiles!
      spawnFx(s.x, s.y + 1.2, s.z, [0.45, 1.0, 1.35], 4.0, 1, 0.45, 0, 0, 0, 0, 1.9);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU + state.time;
        projectiles.push({
          x: s.x + Math.cos(a) * 1.1, y: s.y + 1.5, z: s.z + Math.sin(a) * 1.1,
          vx: Math.cos(a) * 26, vy: 3.5, vz: Math.sin(a) * 26, yaw: a,
          r: 0.52, dmg: Math.round(bonusDmg * 0.45), elem: elemKey, staggerDmg: 12,
          col: [0.55, 1.0, 1.35], life: 1.3, enemy: false, homing: true
        });
      }
    } else {
      // 熵灭坍缩: Gravity singularity pull + 6s defense shred!
      spawnFx(s.x, s.y + 0.9, s.z, [0.75, 0.35, 1.35], 6.0, 1, 0.72, 0, 0, 0, 0, 0.6);
      spawnFx(s.x, s.y + 1.2, s.z, [0.4, 0.85, 1.3], 3.2, 3, 0.65, 0, 0, 0, state.time, 1.3);
      for (const other of sentinels) {
        if (other.hp > 0 && Math.hypot(other.x - s.x, other.z - s.z) < 11.5) {
          other.defShredT = 6.0;
          if (other !== s && other.archetype !== 'boss') {
            other.x = lerp(other.x, s.x, 0.68);
            other.z = lerp(other.z, s.z, 0.68);
            other.hp -= Math.round(bonusDmg * 0.5);
          }
        }
      }
    }
  } else {
    s.primedElem = elemKey;
    s.primedT = 8.5;
    if (dmg >= 65) G.combat.hitstopT = Math.max(G.combat.hitstopT, 0.032);
    spawnFloatText(s.x, s.y + (s.archetype === 'boss' ? 3.2 : 1.45), s.z, String(dmg) + (s.staggeredT > 0 ? '!' : ''), s.staggeredT > 0 || elemKey === 'plasma' ? 'crit' : '');
  }

  s.hp -= dmg;
  s.hurtT = 0.18;
  spawnFx(s.x, s.y + 0.75, s.z, elemKey === 'plasma' ? [1, 0.38, 0.8] : elemKey === 'cryo' ? [0.4, 0.92, 1] : [1, 0.75, 0.36], 1.2, 0, 0.22, 0, 0.6, 0, 0, 1.6);

  // Clean up any defeated sentinels (including splash kills & Boss!)
  for (let i = sentinels.length - 1; i >= 0; i--) {
    const cur = sentinels[i];
    if (cur.hp <= 0) {
      if (G.lockTarget === cur) G.lockTarget = null;
      const isBoss = cur.archetype === 'boss';
      spawnFx(cur.x, cur.y + (isBoss ? 2.8 : 0.7), cur.z, cur.color, isBoss ? 11.0 : 2.8, 1, isBoss ? 1.1 : 0.48, 0, 0, 0, 0, 2.2);
      spawnFx(cur.x, cur.y + (isBoss ? 3.2 : 0.9), cur.z, [1.2, 1.1, 1.3], isBoss ? 6.5 : 1.9, 0, 0.55, 0, 2.2, 0, 0, 1.9);
      if (disc.leech) G.player.hp = Math.min(G.player.maxHp, G.player.hp + disc.leech);
      sentinels.splice(i, 1);

      if (isBoss) {
        G.bossCleared = (G.bossCleared || 0) + 1;
        G.player.hp = G.player.maxHp;
        G.combat.res = 100;
        addMoney(cur.reward || 2800, '✦ 击败世界领主 · 永夜钟楼巨像!');
        audioCollect(true);
        refreshHUDStatic(); saveNow();
      } else {
        const rift = anomalies.find(a => a.id === cur.riftId);
        if (rift && !rift.cleared) {
          rift.guardsAlive = sentinels.filter(rem => rem.riftId === rift.id).length;
          if (rift.guardsAlive <= 0) completeAnomalyRift(rift);
        }
      }
    }
  }
  return triggeredReaction;
}

function updateAnomaliesAndCombat(dt) {
  const c = G.combat;
  if (c.dashCd > 0) c.dashCd = Math.max(0, c.dashCd - dt);
  if (c.dashT > 0) c.dashT = Math.max(0, c.dashT - dt);
  if (c.invulnT > 0) c.invulnT = Math.max(0, c.invulnT - dt);
  if (c.hurtQuietT > 0) c.hurtQuietT = Math.max(0, c.hurtQuietT - dt);
  if (c.slowMoT > 0) c.slowMoT = Math.max(0, c.slowMoT - dt);
  if (c.stuntSlowT > 0) c.stuntSlowT = Math.max(0, c.stuntSlowT - dt);
  if (c.atkCd > 0) c.atkCd = Math.max(0, c.atkCd - dt);
  if (c.swingT > 0) c.swingT = Math.max(0, c.swingT - dt * 4.2);
  if (c.skillCd > 0) c.skillCd = Math.max(0, c.skillCd - dt);
  if (c.buffT > 0) c.buffT = Math.max(0, c.buffT - dt);
  if (c.lastReactT > 0) c.lastReactT = Math.max(0, c.lastReactT - dt);
  if (c.comboTimer > 0) {
    c.comboTimer -= dt;
    if (c.comboTimer <= 0) { c.comboHits = 0; c.comboRank = 'D'; }
  }
  if (!G.driving && G.player.hp < G.player.maxHp && (c.hurtQuietT || 0) <= 0) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + dt * 2.2);
  }
  if (G.lockTarget && (G.lockTarget.hp <= 0 || Math.hypot(G.lockTarget.x - G.player.x, G.lockTarget.z - G.player.z) > 52)) {
    G.lockTarget = null;
  }

  const worldScale = c.slowMoT > 0 ? 0.25 : 1.0;
  const edt = dt * worldScale;
  const px = G.driving ? G.driving.x : G.player.x;
  const py = G.driving ? (G.driving.y || 0) + 0.8 : G.player.y + 1.05;
  const pz = G.driving ? G.driving.z : G.player.z;

  let activeAttackers = 0;
  for (const s of sentinels) if (s.telegraphT > 0) activeAttackers++;

  for (const s of sentinels) {
    if (s.hurtT > 0) s.hurtT = Math.max(0, s.hurtT - dt);
    if (s.ramCd > 0) s.ramCd = Math.max(0, s.ramCd - dt);
    if (s.defShredT > 0) s.defShredT = Math.max(0, s.defShredT - edt);
    if (s.primedT > 0) { s.primedT -= edt; if (s.primedT <= 0) s.primedElem = null; }

    // Vertical gravity for launched enemies
    const baseY = s.archetype === 'archon' ? 1.55 : 0.0;
    if (s.y > baseY || (s.vy || 0) > 0) {
      s.vy = (s.vy || 0) - 18.0 * edt;
      s.y += s.vy * edt;
      if (s.y <= baseY) { s.y = baseY; s.vy = 0; }
    }

    // Staggered (破韧) state: stunned & takes 2× damage
    if (s.staggeredT > 0) {
      s.staggeredT -= edt;
      s.parryable = false; s.telegraphT = 0;
      if (s.staggeredT <= 0) s.stagger = s.maxStagger;
      continue;
    }
    if (s.freezeT > 0) { s.freezeT = Math.max(0, s.freezeT - edt); continue; }

    const dx = px - s.x, dz = pz - s.z, dist = Math.hypot(dx, dz);
    const aggroR = s.archetype === 'boss' ? 48.0 : 28.0;

    if (dist < aggroR && G.player.y < 18.0) {
      s.yaw = lerpAngle(s.yaw, Math.atan2(-dx, -dz), Math.min(1, edt * 6.5));
      const ux = dx / (dist || 1), uz = dz / (dist || 1);

      // Boss Phase 2 Transition at <= 50% HP!
      if (s.archetype === 'boss' && s.phase === 1 && s.hp <= s.maxHp * 0.5) {
        s.phase = 2;
        s.stagger = s.maxStagger;
        spawnFx(s.x, 1.5, s.z, [1.2, 0.22, 0.52], 12.0, 1, 0.9, 0, 0, 0, 0, 2.2);
        audioSynergy();
        showNotice('★ 永夜钟楼巨像进入二阶段 · 永夜日蚀与旋转激光柱降临!', 3200);
        if (!s.spawnedAdds) {
          s.spawnedAdds = true;
          for (const side of [-5.5, 5.5]) {
            sentinels.push(makeSentinelEntity({
              riftId: s.riftId, archetype: 'stalker', x: s.x + side, z: s.z - 4,
              homeX: s.homeX, homeZ: s.homeZ, level: 4, color: s.color
            }));
          }
        }
      }

      // Boss Phase 2 Rotating Volumetric Laser Pillars (mode = 4)
      if (s.archetype === 'boss' && s.phase >= 2) {
        s.pillarT = (s.pillarT || 0) + edt;
        if (Math.random() < 0.45) {
          for (let k = 0; k < 3; k++) {
            const ang = s.pillarT * 0.85 + (k / 3) * TAU;
            const lx = s.x + Math.cos(ang) * 11.5, lz = s.z + Math.sin(ang) * 11.5;
            spawnFx(lx, 0.2, lz, [1.0, 0.24, 0.58], 1.6, 4, 0.22, 0, 0, 0, ang, 1.0);
            if (!G.driving && G.combat.invulnT <= 0 && Math.hypot(px - lx, pz - lz) < 2.1 && Math.abs(G.player.y) < 5) {
              damagePlayer(9, px, py, pz);
            }
          }
        }
      }

      // Movement tailored per archetype
      const idealMin = s.archetype === 'stalker' ? 2.6 : s.archetype === 'boss' ? 5.5 : 6.5;
      const idealMax = s.archetype === 'stalker' ? 5.0 : s.archetype === 'boss' ? 11.0 : 12.0;
      const moveSpd = s.archetype === 'stalker' ? 6.4 : s.archetype === 'boss' ? 4.2 : 3.4;
      const wantStep = dist > idealMax ? moveSpd : dist < idealMin ? -2.2 : 0;
      const strafe = Math.sin(state.time * (s.archetype === 'stalker' ? 2.4 : 1.4) + s.orbitA) * 2.2;
      let nx = s.x + (ux * wantStep - uz * strafe) * edt;
      let nz = s.z + (uz * wantStep + ux * strafe) * edt;
      const leash = s.archetype === 'boss' ? 32.0 : 22.0;
      const hd = Math.hypot(nx - s.homeX, nz - s.homeZ);
      if (hd > leash) { nx = s.homeX + (nx - s.homeX) / hd * leash; nz = s.homeZ + (nz - s.homeZ) / hd * leash; }
      const [rx, rz] = resolveWalk(nx, nz, s.x, s.z, 0);
      s.x = rx; s.z = rz;

      // Telegraph & Attack execution (with Golden Parry Ring window!)
      if (s.telegraphT > 0) {
        s.telegraphT -= edt;
        if (s.parryable && Math.random() < 0.6) {
          spawnFx(s.x, s.y + (s.archetype === 'boss' ? 2.6 : 1.1), s.z, [1.65, 1.3, 0.22], s.archetype === 'boss' ? 4.8 : 2.3, 1, 0.16, 0, 0, 0, s.yaw, 1.15);
        }
        if (s.telegraphT <= 0) {
          const wasParry = s.parryable;
          s.parryable = false;
          if (s.archetype === 'stalker' || (s.archetype === 'boss' && wasParry)) {
            // Leap-pounce or Boss Shockwave Slam!
            const lunge = Math.min(dist, s.archetype === 'boss' ? 6.5 : 5.5);
            const [lx, lz] = resolveWalk(s.x + ux * lunge, s.z + uz * lunge, s.x, s.z, 0);
            s.x = lx; s.z = lz;
            const slamR = s.archetype === 'boss' ? 8.2 : 3.6;
            spawnFx(s.x, 0.35, s.z, [1.1, 0.26, 0.52], slamR, 1, 0.45, 0, 0, 0, s.yaw, 1.8);
            if (!G.driving && G.combat.invulnT <= 0 && Math.hypot(px - s.x, pz - s.z) < slamR && G.player.y < 2.8) {
              damagePlayer(s.archetype === 'boss' ? 22 : 14, px, py, pz);
            }
            s.atkCd = s.archetype === 'boss' ? (s.phase >= 2 ? 2.1 : 2.9) : 2.2;
          } else if (s.archetype === 'mimic') {
            // 3-shot rapid neon can/plasma volley
            for (const da of [-0.16, 0, 0.16]) {
              const yw = s.yaw + da, bfx = -Math.sin(yw), bfz = -Math.cos(yw);
              projectiles.push({
                x: s.x, y: s.y + 1.1, z: s.z, vx: bfx * 15.5, vy: 0, vz: bfz * 15.5,
                yaw: yw, r: 0.44, dmg: 10 + s.level * 2, col: [1.0, 0.38, 0.62], life: 2.1, enemy: true
              });
            }
            s.atkCd = 2.5 + Math.random() * 1.1;
          } else {
            // Archon hovering laser sweep / Boss ranged orbs
            const sp = 17.0, tLen = Math.hypot(dx, py - (s.y + 1.2), dz) || 1;
            const shots = s.archetype === 'boss' ? 3 : 2;
            for (let k = 0; k < shots; k++) {
              const da = (k - (shots - 1) * 0.5) * 0.18;
              const yw = s.yaw + da;
              projectiles.push({
                x: s.x, y: s.y + (s.archetype === 'boss' ? 3.2 : 1.2), z: s.z,
                vx: -Math.sin(yw) * sp, vy: (py - (s.y + 1.2)) / tLen * sp, vz: -Math.cos(yw) * sp,
                yaw: yw, r: 0.52, dmg: 13 + s.level * 3, col: [1.0, 0.28, 0.62], life: 2.4, enemy: true
              });
            }
            if (s.archetype === 'archon' && s.shield <= 0 && Math.random() < 0.35) s.shield = 45;
            s.atkCd = 2.6 + Math.random() * 1.2;
          }
        }
      } else {
        s.atkCd -= edt;
        if (s.atkCd <= 0 && (activeAttackers < 2 || s.archetype === 'boss') && dist < aggroR - 4) {
          // Engage Golden-Ring Parryable Telegraph on close/mid attacks!
          const doParryMelee = s.archetype === 'stalker' || (s.archetype === 'boss' && (dist < 13 || Math.random() < 0.55)) || (dist < 7.5 && Math.random() < 0.45);
          s.telegraphT = doParryMelee ? 0.72 : 0.58;
          s.parryable = doParryMelee;
          activeAttackers++;
          spawnFx(s.x, s.y + (s.archetype === 'boss' ? 2.8 : 1.0), s.z,
            doParryMelee ? [1.7, 1.35, 0.2] : [1.0, 0.32, 0.62],
            s.archetype === 'boss' ? 5.2 : 2.2, 1, 0.52, 0, 0, 0, s.yaw, 0.75);
        }
      }
    } else {
      s.orbitA += edt * 0.65;
      const tx = s.homeX + Math.cos(s.orbitA) * s.orbitR;
      const tz = s.homeZ + Math.sin(s.orbitA) * s.orbitR;
      s.x = lerp(s.x, tx, Math.min(1, edt * 3.0));
      s.z = lerp(s.z, tz, Math.min(1, edt * 3.0));
      s.yaw = s.orbitA + Math.PI * 0.5;
      s.telegraphT = 0; s.parryable = false;
    }
  }

  // Update Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    const pdt = pr.enemy ? edt : dt;
    pr.life -= pdt;
    if (pr.life <= 0) { projectiles.splice(i, 1); continue; }

    if (!pr.enemy && pr.homing) {
      const tgt = findNearestSentinel(pr.x, pr.z, 18.0, false) ||
        ((G.heat > 0 || (G.prison && G.prison.breakingOut)) ? findNearestPoliceOfficer(pr.x, pr.z, 18.0) : null);
      if (tgt) {
        const ty = (tgt.y || 0) + (tgt.archetype === 'boss' ? 2.6 : 1.05);
        const dx = tgt.x - pr.x, dy = ty - pr.y, dz = tgt.z - pr.z;
        const l = Math.hypot(dx, dy, dz) || 1, spd = Math.hypot(pr.vx, pr.vy, pr.vz) || 28;
        pr.vx = lerp(pr.vx, dx / l * spd, Math.min(1, dt * 8.5));
        pr.vy = lerp(pr.vy, dy / l * spd, Math.min(1, dt * 8.5));
        pr.vz = lerp(pr.vz, dz / l * spd, Math.min(1, dt * 8.5));
        pr.yaw = Math.atan2(-pr.vx, -pr.vz);
      }
    }
    pr.x += pr.vx * pdt; pr.y += pr.vy * pdt; pr.z += pr.vz * pdt;

    if (pr.enemy) {
      const hitDist = G.driving ? 1.85 : 0.9;
      if (Math.hypot(pr.x - px, pr.z - pz) < hitDist && Math.abs(pr.y - py) < 1.4) {
        projectiles.splice(i, 1);
        if (G.driving && pr.policeBolt) {
          spawnFx(pr.x, pr.y, pr.z, [0.55, 0.92, 1.8], 1.1, 0, 0.22, 0, 1.2, 0, 0, 1.6);
          if (Math.abs(G.driving.speed || 0) < 9.0 && G.combat.invulnT <= 0) {
            damagePlayer(3, px, py, pz);
          }
        } else if (G.combat.invulnT <= 0 && !G.driving) {
          damagePlayer(pr.dmg, px, py, pz);
        }
        continue;
      }
    } else {
      let hit = false;
      for (let j = sentinels.length - 1; j >= 0; j--) {
        const s = sentinels[j];
        const hitR = s.archetype === 'boss' ? 2.6 : 1.45;
        const hitH = s.archetype === 'boss' ? 4.2 : 1.75;
        if (Math.hypot(pr.x - s.x, pr.z - s.z) < hitR && Math.abs(pr.y - (s.y + hitH * 0.5)) < hitH) {
          if (pr.chill) s.freezeT = Math.max(s.freezeT, pr.chill);
          damageSentinel(s, pr.dmg, pr.elem, pr.staggerDmg || 10);
          hit = true;
          break;
        }
      }
      if (!hit && typeof policeOfficers !== 'undefined') {
        for (let j = policeOfficers.length - 1; j >= 0; j--) {
          const off = policeOfficers[j];
          if (Math.hypot(pr.x - off.x, pr.z - off.z) < 1.15 && Math.abs(pr.y - ((off.y || 0) + 1.0)) < 1.35) {
            damageOfficer(off, pr.dmg, pr.staggerDmg || 10);
            hit = true;
            break;
          }
        }
      }
      if (!hit && G.prison && G.prison.jailed && !G.prison.gateOpen) {
        const tp = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.transformerPos) ? PRISON_CFG.transformerPos : [-141.5, 218.5];
        if (Math.hypot(pr.x - tp[0], pr.z - tp[1]) < 1.8 && pr.y < 3.0) {
          damagePrisonTransformer(pr.dmg);
          hit = true;
        }
      }
      if (hit) { projectiles.splice(i, 1); continue; }
      // Check building collider facade impact
      let hitBldg = false;
      for (let ci = 0; ci < colliders.length; ci++) {
        const c = colliders[ci];
        const ch = c.h ?? 20;
        if (ch <= 0) continue;
        if (pr.x >= c.minX && pr.x <= c.maxX && pr.z >= c.minZ && pr.z <= c.maxZ && pr.y < ch) {
          damageBuildingFacade(pr.x, Math.max(0.6, pr.y), pr.z, 16);
          hitBldg = true;
          break;
        }
      }
      if (hitBldg) { projectiles.splice(i, 1); continue; }
      // Check pedestrian near-miss / hit
      if (typeof peds !== 'undefined') {
        let hitPed = false;
        for (let pi = 0; pi < peds.length; pi++) {
          const ped = peds[pi];
          if (Math.abs(pr.y - ((ped.y || 0) + 1.0)) > 1.5) continue;
          const dp = Math.hypot(pr.x - ped.x, pr.z - ped.z);
          if (dp < 2.4) {
            notifyNpcThreat(pr.x, pr.y, pr.z, 12.0, 1.45, pr.vx, pr.vz, dp < 0.95);
            if (dp < 0.95) { hitPed = true; break; }
          }
        }
        if (hitPed) { projectiles.splice(i, 1); continue; }
      }
    }
  }
}

function damagePlayer(dmg, px, py, pz) {
  G.combat.hurtQuietT = 3.5;
  G.player.hp -= dmg;
  G.cam.shake = Math.max(G.cam.shake || 0, 0.26);
  spawnFloatText(px, py + 0.7, pz, '-' + dmg, 'hurt');
  if (G.player.hp <= 0) {
    if (G.heat > 0 || (G.prison && G.prison.jailed)) {
      arrestPlayerToPrison(false);
      return;
    }
    G.player.hp = G.player.maxHp;
    G.combat.invulnT = 2.0;
    spawnFx(px, py, pz, [0.45, 0.92, 1.0], 3.8, 1, 0.55, 0, 0, 0, 0, 1.9);
    showNotice('弧盘应急护盾重构 · 生命值已恢复', 2400);
  }
}

/* ---- Seamless Anomaly Domain Reality Shift ---- */
function updateDomainShift(dt) {
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;
  let wantAmt = G.weather === 'domain' ? 1.0 : 0.0;
  let cx = px, cz = pz;

  const boss = sentinels.find(s => s.archetype === 'boss' && s.hp > 0);
  if (boss && Math.hypot(boss.x - px, boss.z - pz) < 62) {
    wantAmt = 1.0; cx = boss.x; cz = boss.z;
  } else if (wantAmt < 1.0) {
    let bestD = 34.0;
    for (const a of anomalies) {
      if (a.cleared) continue;
      const d = Math.hypot(a.x - px, a.z - pz);
      if (d < bestD) { bestD = d; cx = a.x; cz = a.z; }
    }
    if (bestD < 34.0) wantAmt = Math.max(wantAmt, smoothstep(34.0, 14.0, bestD));
  }
  state.domainAmt = lerp(state.domainAmt || 0, wantAmt, Math.min(1, dt * 2.2));
  if (wantAmt > 0.05) {
    if (!state.domainCenter) state.domainCenter = [cx, cz];
    else { state.domainCenter[0] = lerp(state.domainCenter[0], cx, Math.min(1, dt * 4)); state.domainCenter[1] = lerp(state.domainCenter[1], cz, Math.min(1, dt * 4)); }
  }
}

/* ---- 1★–5★ Police Escalation, Dismounting Officers, 2★+ Chopper & 3D Prison ---- */
const FALLBACK_POLICE_WARN_LINES = [
  '治安局警告！立刻放下武器束手就擒！',
  '目标已被锁定！请原地配合接受拘留！',
  '最后通牒：停止抵抗，按 [E] 投案可减刑！'
];
const FALLBACK_POLICE_ATK_LINES = [
  '目标拒捕！采取武力制服！',
  '全员开火压制！不要让目标逃脱！',
  '特警突击队接管现场！'
];
const FALLBACK_WARDEN_CALM_LINES = [
  '老实去工位劳改！修满工分自然开门放人！',
  '乖乖完成检修指标就能重获自由，别耍花招！'
];
const FALLBACK_WARDEN_ALARM_LINES = [
  '有人越狱！！拉响警报开火拦截！！',
  '全区封锁！立刻制服越狱囚犯！！'
];
let _policeOffSeq = 0;
let lastHeatRaiseAt = 0;

function raiseHeat(stars, reason) {
  const now = performance.now();
  if (now - lastHeatRaiseAt < 1100 && G.heat > 0 && stars < 4) { G.heatLoseT = 0; return; }
  lastHeatRaiseAt = now;
  G.heat = clamp(G.heat + stars, 1, 5);
  G.heatLoseT = 0;
  refreshHUDStatic();
  const extra = G.heat >= 5 ? ' · 5★ 特勤总动员全城封锁!'
    : G.heat >= 4 ? ' · 空中直升机开启火力压制!'
    : G.heat >= 3 ? ' · 重装路障与战术特警出动!'
    : G.heat === 2 ? ' · 空勤追捕直升机已升空锁定!' : '';
  showNotice('★'.repeat(G.heat) + ' 治安局通缉 · ' + reason + extra, 3000);
}

function clearHeat(msg) {
  G.heat = 0; G.heatLoseT = 0;
  policeUnits.length = 0;
  if (typeof policeOfficers !== 'undefined') {
    for (let i = policeOfficers.length - 1; i >= 0; i--) {
      if (!policeOfficers[i].warden) policeOfficers.splice(i, 1);
    }
  }
  if (typeof chopper !== 'undefined') chopper.active = false;
  refreshHUDStatic();
  if (msg) showNotice(msg, 2600);
}

function updateWantedAndPolice(dt) {
  if (G.heat <= 0) {
    if (policeUnits.length) policeUnits.length = 0;
    if (typeof chopper !== 'undefined') chopper.active = false;
    return;
  }
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;
  const playerSpd = G.driving ? Math.hypot(G.driving.vx || 0, G.driving.vz || 0) : (G.player.speed || 0);
  const wantUnits = G.heat >= 4 ? 5 : G.heat >= 3 ? 4 : Math.min(2, G.heat);

  while (policeUnits.length < wantUnits) {
    const idx = policeUnits.length;
    const isRoadblock = G.heat >= 3 && idx === 3;
    const uType = 'police';
    let sx, sz, syaw;
    if (isRoadblock) {
      const fx = -Math.sin(G.player.face), fz = -Math.cos(G.player.face);
      sx = nearestRoadCoord(clamp(px + fx * 62, -186, 186));
      sz = nearestRoadCoord(clamp(pz + fz * 62, -186, 186));
      syaw = G.player.face + Math.PI * 0.5;
    } else {
      const ang = Math.random() * TAU, dist = 62 + Math.random() * 26;
      sx = clamp(px + Math.cos(ang) * dist, -186, 186);
      sz = clamp(pz + Math.sin(ang) * dist, -186, 186);
      if (Math.random() < 0.5) sx = nearestRoadCoord(sx); else sz = nearestRoadCoord(sz);
      syaw = Math.atan2(-(px - sx), -(pz - sz));
    }
    const [rx, rz] = resolveBodyXZ(sx, sz, sx, sz, 1.25, 0);
    policeUnits.push({ x: rx, y: 0, z: rz, yaw: syaw, speed: isRoadblock ? 0 : 19, roll: 0, wheelSpin: 0, steerVisual: 0, type: uType, roadblock: isRoadblock, deployed: false, hitCd: 0 });
  }

  const maxOff = Math.min(6, 1 + G.heat);
  let streetOffCount = (typeof policeOfficers !== 'undefined') ? policeOfficers.filter(o => !o.warden).length : 0;
  const cfg = (typeof POLICE_OFFICER_CFG !== 'undefined') ? POLICE_OFFICER_CFG : {
    hp: 90, eliteHp: 115, warnDurLow: 2.5, warnDurHigh: 1.4,
    rangedDmg: 9, eliteRangedDmg: 10, batonDmg: 11, fireCd: 1.45, batonCd: 1.35,
    boltSpeed: 20.5, chopperMinStars: 2, chopperShootStars: 4, chopperBoltDmg: 9
  };

  let closest = Infinity;
  for (let i = policeUnits.length - 1; i >= 0; i--) {
    const pol = policeUnits[i];
    if (pol.hitCd > 0) pol.hitCd -= dt;
    const dx = px - pol.x, dz = pz - pol.z, dist = Math.hypot(dx, dz);
    closest = Math.min(closest, dist);
    if (dist > 165) { policeUnits.splice(i, 1); continue; }

    // Tactical cruiser dismount into armed policeOfficers!
    if (typeof policeOfficers !== 'undefined' && !pol.deployed && streetOffCount < maxOff &&
        ((dist < 17.5 && playerSpd < 15.5) || dist < 11.5)) {
      pol.speed = 0;
      pol.deployed = true;
      const spawnN = G.heat >= 2 ? 2 : 1;
      const rightX = Math.cos(pol.yaw), rightZ = -Math.sin(pol.yaw);
      const maxHp = G.heat >= 4 ? (cfg.eliteHp || 115) : (cfg.hp || 90);
      const startAtk = G.heat >= 4;
      for (let k = 0; k < spawnN && streetOffCount < maxOff; k++) {
        const side = k === 0 ? -1.85 : 1.85;
        const [ox, oz] = resolveBodyXZ(pol.x + rightX * side, pol.z + rightZ * side, pol.x, pol.z, 0.42, 0);
        const surf = safeGroundHeight(ox, oz, 0.5);
        policeOfficers.push({
          id: 'cop_' + (++_policeOffSeq),
          x: ox, y: surf.y, z: oz,
          yaw: Math.atan2(-(px - ox), -(pz - oz)),
          hp: maxHp, maxHp,
          state: startAtk ? 'attack' : 'warn',
          warnT: G.heat >= 3 ? (cfg.warnDurHigh || 1.4) : (cfg.warnDurLow || 2.5),
          fireCd: 0.7 + Math.random() * 0.7,
          telegraphT: 0, parryable: false, swingT: 0, hurtT: 0, ramCd: 0,
          warden: false,
          bubbleText: startAtk
            ? pickLine(typeof POLICE_ATK_LINES !== 'undefined' ? POLICE_ATK_LINES : null, FALLBACK_POLICE_ATK_LINES)
            : pickLine(typeof POLICE_WARN_LINES !== 'undefined' ? POLICE_WARN_LINES : null, FALLBACK_POLICE_WARN_LINES),
          bubbleT: 3.2,
          bubbleKind: 'police',
          name: '治安特警'
        });
        streetOffCount++;
      }
      audioPoliceWhistle();
    }

    if (pol.deployed && dist < 38) {
      pol.speed = 0;
    } else if (pol.roadblock && dist > 18) {
      pol.speed = 0;
    } else {
      if (pol.deployed && dist >= 42) pol.deployed = false;
      pol.roadblock = false;
      let aimX = px, aimZ = pz;
      if (dist > 28) {
        const rx1 = nearestRoadCoord(pol.x), rz1 = nearestRoadCoord(pol.z);
        if (Math.abs(pol.x - rx1) < 7.0) aimX = lerp(px, rx1, 0.55);
        else if (Math.abs(pol.z - rz1) < 7.0) aimZ = lerp(pz, rz1, 0.55);
      }
      const desiredYaw = Math.atan2(-(aimX - pol.x), -(aimZ - pol.z));
      pol.yaw = lerpAngle(pol.yaw, desiredYaw, Math.min(1, dt * 3.5));
      const maxPolSpd = 21 + G.heat * 2.5;
      pol.speed = lerp(pol.speed, dist < 8 ? 14 : maxPolSpd, Math.min(1, dt * 3.5));
      pol.wheelSpin = (pol.wheelSpin || 0) + (pol.speed / 0.38) * dt;
      const fx = -Math.sin(pol.yaw), fz = -Math.cos(pol.yaw);
      const [nx, nz, hitWall] = resolveBodyXZ(pol.x + fx * pol.speed * dt, pol.z + fz * pol.speed * dt, pol.x, pol.z, 1.15, 0);
      if (hitWall) pol.yaw += 0.65 * (i % 2 === 0 ? 1 : -1) * dt * 8;
      pol.x = nx; pol.z = nz;
    }

    if (G.driving && dist < 2.65 && pol.hitCd <= 0 && Math.abs((G.driving.y || 0) - (pol.y || 0)) < 2.0) {
      pol.hitCd = 0.85;
      const ux = dx / (dist || 1), uz = dz / (dist || 1);
      G.driving.vx += ux * 7.5; G.driving.vz += uz * 7.5;
      G.cam.shake = Math.max(G.cam.shake || 0, 0.28);
      G.heatLoseT = 0;
      spawnFx(pol.x + ux * 1.2, 0.65, pol.z + uz * 1.2, [1.0, 0.65, 0.35], 1.2, 0, 0.28, 0, 1.4, 0, 0, 1.7);
    }
  }

  // 2★+ Camera-Visible Aerial Pursuit Helicopter + Volumetric Searchlight (4★+ Aerial Pulse Shots!)
  if (typeof chopper !== 'undefined') {
    const minStars = cfg.chopperMinStars || 2;
    const shootStars = cfg.chopperShootStars || 4;
    if (G.heat >= minStars) {
      const wasActive = !!chopper.active;
      chopper.active = true;
      const camFwdYaw = G.cam.yaw;
      const fwdX = -Math.sin(camFwdYaw), fwdZ = -Math.cos(camFwdYaw);
      const rightX = Math.cos(camFwdYaw), rightZ = -Math.sin(camFwdYaw);
      if (!wasActive) {
        chopper.x = clamp(px + fwdX * 55.0, -210, 210);
        chopper.z = clamp(pz + fwdZ * 55.0, -210, 255);
        chopper.y = Math.max((G.player.y || 0) + 26.0, 26.0);
        chopper.fireCd = 2.0;
      }
      const sway = Math.sin(state.time * 0.55) * 18.0;
      const tx = clamp(px + fwdX * 30.0 + rightX * sway, -210, 210);
      const tz = clamp(pz + fwdZ * 30.0 + rightZ * sway, -210, 255);
      const targetY = Math.max((G.player.y || 0) + 18.5, 21.0) + Math.sin(state.time * 1.6) * 1.2;
      const k = Math.min(1, dt * 2.4);
      chopper.x = lerp(chopper.x, tx, k);
      chopper.y = lerp(chopper.y, targetY, k);
      chopper.z = lerp(chopper.z, tz, k);
      chopper.yaw = Math.atan2(-(px - chopper.x), -(pz - chopper.z));
      chopper.spotX = lerp(chopper.spotX || px, px + Math.sin(state.time * 1.9) * 3.2, Math.min(1, dt * 2.8));
      chopper.spotZ = lerp(chopper.spotZ || pz, pz + Math.cos(state.time * 1.5) * 3.2, Math.min(1, dt * 2.8));

      if (G.heat >= shootStars) {
        chopper.fireCd = (chopper.fireCd || 0) - dt;
        if (chopper.fireCd <= 0) {
          chopper.fireCd = 2.4;
          const aimY = (G.driving ? (G.driving.y || 0) + 0.85 : G.player.y + 1.05);
          const dx = px - chopper.x, dy = aimY - (chopper.y - 1.2), dz = pz - chopper.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          const spd = 23.0;
          projectiles.push({
            x: chopper.x, y: chopper.y - 1.2, z: chopper.z,
            vx: (dx / len) * spd, vy: (dy / len) * spd, vz: (dz / len) * spd,
            yaw: chopper.yaw, r: 0.48, dmg: cfg.chopperBoltDmg || 9,
            col: [0.35, 0.85, 1.75], life: 2.6, enemy: true, policeBolt: true
          });
          spawnFx(chopper.x, chopper.y - 1.2, chopper.z, [1.5, 0.32, 0.45], 1.6, 0, 0.22, 0, 0, 0, chopper.yaw, 1.6);
        }
      }
      closest = Math.min(closest, 40);
    } else {
      chopper.active = false;
    }
  }

  if (closest > 58 || (!G.driving && G.player.y > 32)) {
    G.heatLoseT += dt;
    if (G.heatLoseT >= 13.0) {
      const bonus = G.heat * 180;
      clearHeat();
      addMoney(bonus, '成功摆脱治安局追捕');
    }
  } else {
    G.heatLoseT = Math.max(0, G.heatLoseT - dt * 0.55);
  }
}

function damageOfficer(off, dmg, stagger = 0) {
  if (!off || off.hp <= 0) return false;
  off.hp -= dmg;
  off.hurtT = 0.22;
  spawnFx(off.x, (off.y || 0) + 1.2, off.z, [0.55, 0.92, 1.75], 1.5, 0, 0.22, 0, 1.2, 0, 0, 1.5);
  spawnFloatText(off.x, (off.y || 0) + 2.1, off.z, '-' + dmg, stagger >= 30 ? 'crit' : '');
  registerComboHit('', 1);
  G.combat.res = Math.min(100, G.combat.res + 6);

  if (off.warden) {
    if (G.prison && G.prison.jailed && !G.prison.breakingOut) {
      triggerPrisonBreak('袭击拘留所狱警!');
    } else if (typeof policeOfficers !== 'undefined') {
      for (const o of policeOfficers) if (o.warden) o.state = 'attack';
    }
  } else if (off.state === 'warn') {
    off.state = 'attack';
    if (typeof policeOfficers !== 'undefined') {
      for (const o of policeOfficers) {
        if (!o.warden && o.state === 'warn' && Math.hypot(o.x - off.x, o.z - off.z) < 30) {
          o.state = 'attack';
          o.bubbleText = pickLine(typeof POLICE_ATK_LINES !== 'undefined' ? POLICE_ATK_LINES : null, FALLBACK_POLICE_ATK_LINES);
          o.bubbleT = 2.6;
          o.bubbleKind = 'police';
        }
      }
    }
  }

  if (off.hp <= 0) {
    spawnFx(off.x, (off.y || 0) + 0.9, off.z, [0.35, 0.9, 1.85], 2.8, 1, 0.45, 0, 0, 0, 0, 1.8);
    spawnFx(off.x, (off.y || 0) + 1.3, off.z, [1.2, 0.85, 0.35], 1.9, 0, 0.38, 0, 1.8, 0, 0, 1.7);
    spawnFloatText(off.x, (off.y || 0) + 2.3, off.z, '⚡ ' + (off.warden ? '狱警已被制服!' : '治安特警被击倒!'), 'crit');
    if (typeof policeOfficers !== 'undefined') {
      const idx = policeOfficers.indexOf(off);
      if (idx >= 0) policeOfficers.splice(idx, 1);
    }
    if (!off.warden) raiseHeat(1, '袭警拒捕');
  }
  return true;
}

function checkTransformerAoEHit(cx, cz, radius, dmg) {
  if (!G.prison || !G.prison.jailed || G.prison.gateOpen) return false;
  const tp = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.transformerPos) ? PRISON_CFG.transformerPos : [-141.5, 218.5];
  if (Math.hypot(cx - tp[0], cz - tp[1]) < radius) {
    damagePrisonTransformer(dmg);
    return true;
  }
  return false;
}

function damagePrisonTransformer(dmg) {
  if (!G.prison || !G.prison.jailed || G.prison.gateOpen) return false;
  const tp = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.transformerPos) ? PRISON_CFG.transformerPos : [-141.5, 218.5];
  G.prison.transformerHp = Math.max(0, (G.prison.transformerHp || 120) - dmg);
  spawnFx(tp[0], 1.3, tp[1], [1.6, 0.4, 1.2], 2.1, 0, 0.32, 0, 1.6, 0, 0, 1.7);
  spawnFloatText(tp[0], 2.5, tp[1], '配电箱 -' + dmg + ' (' + Math.ceil(G.prison.transformerHp) + ')', 'crit');
  if (G.prison.transformerHp <= 0) {
    spawnFx(tp[0], 1.4, tp[1], [1.9, 0.45, 0.25], 5.6, 1, 0.72, 0, 0, 0, 0, 2.2);
    spawnFx(tp[0], 1.8, tp[1], [0.55, 0.95, 1.8], 3.8, 0, 0.6, 0, 2.6, 0, 0, 2.0);
    audioSynergy();
    G.cam.shake = Math.max(G.cam.shake || 0, 0.45);
    G.prison.gateOpen = true;
    if (typeof prisonGateCollider !== 'undefined' && prisonGateCollider) prisonGateCollider.h = 0;
    showNotice('⚡ 高压配电箱已炸毁 · 红色激光大门强行解除! 冲出拘留所!', 3600);
    triggerPrisonBreak('破坏门禁电网越狱!');
  }
  return true;
}

function updatePoliceOfficersAI(dt) {
  if (typeof policeOfficers === 'undefined' || !policeOfficers.length) return;
  const worldScale = G.combat.slowMoT > 0 ? 0.25 : 1.0;
  const edt = dt * worldScale;
  const px = G.driving ? G.driving.x : G.player.x;
  const py = G.driving ? (G.driving.y || 0) + 0.85 : G.player.y + 1.05;
  const pz = G.driving ? G.driving.z : G.player.z;
  const cfg = (typeof POLICE_OFFICER_CFG !== 'undefined') ? POLICE_OFFICER_CFG : {
    rangedDmg: 9, eliteRangedDmg: 10, batonDmg: 11, fireCd: 1.45, batonCd: 1.35, boltSpeed: 20.5
  };

  for (let i = policeOfficers.length - 1; i >= 0; i--) {
    const off = policeOfficers[i];
    if (off.hurtT > 0) off.hurtT = Math.max(0, off.hurtT - dt);
    if (off.swingT > 0) off.swingT = Math.max(0, off.swingT - dt);
    if (off.bubbleT > 0) off.bubbleT = Math.max(0, off.bubbleT - dt);
    if (off.ramCd > 0) off.ramCd = Math.max(0, off.ramCd - dt);

    const dx = px - off.x, dz = pz - off.z, dist = Math.hypot(dx, dz);
    if (!off.warden && (G.heat <= 0 || dist > 62)) {
      policeOfficers.splice(i, 1);
      continue;
    }

    if (off.warden && off.state === 'calm') {
      if (dist < 14) off.yaw = lerpAngle(off.yaw || 0, Math.atan2(-dx, -dz), Math.min(1, edt * 4.5));
      if (dist < 10 && off.bubbleT <= 0 && Math.random() < dt * 0.14) {
        off.bubbleText = pickLine(typeof WARDEN_CALM_LINES !== 'undefined' ? WARDEN_CALM_LINES : null, FALLBACK_WARDEN_CALM_LINES);
        off.bubbleT = 3.6;
        off.bubbleKind = 'police';
      }
      continue;
    }

    const ux = dx / (dist || 1), uz = dz / (dist || 1);
    if (off.state === 'warn') {
      off.yaw = lerpAngle(off.yaw || 0, Math.atan2(-dx, -dz), Math.min(1, edt * 7.0));
      if (dist > 5.5) {
        const [rx, rz] = resolveWalk(off.x + ux * 1.8 * edt, off.z + uz * 1.8 * edt, off.x, off.z, off.y || 0);
        off.x = rx; off.z = rz;
        off.y = safeGroundHeight(rx, rz, (off.y || 0) + 0.5).y;
      }
      off.warnT = (off.warnT || 0) - edt;
      if (off.warnT <= 0 && dist < 28) {
        off.state = 'attack';
        off.bubbleText = pickLine(typeof POLICE_ATK_LINES !== 'undefined' ? POLICE_ATK_LINES : null, FALLBACK_POLICE_ATK_LINES);
        off.bubbleT = 2.6;
        off.bubbleKind = 'police';
        audioPoliceWhistle();
      }
      continue;
    }

    if (off.state === 'attack') {
      off.yaw = lerpAngle(off.yaw || 0, Math.atan2(-dx, -dz), Math.min(1, edt * 8.0));
      let nx = off.x, nz = off.z;
      if (dist > 7.5) {
        nx += ux * 4.3 * edt;
        nz += uz * 4.3 * edt;
      } else if (dist >= 3.2) {
        const strafe = (i % 2 === 0 ? 1 : -1) * Math.sin(state.time * 1.5 + i * 2.1) * 2.1;
        nx += (-uz * strafe) * edt;
        nz += (ux * strafe) * edt;
      } else if (dist > 1.8) {
        nx += ux * 3.4 * edt;
        nz += uz * 3.4 * edt;
      }
      const [rx, rz] = resolveWalk(nx, nz, off.x, off.z, off.y || 0);
      off.x = rx; off.z = rz;
      off.y = safeGroundHeight(rx, rz, (off.y || 0) + 0.5).y;

      if (off.telegraphT > 0) {
        off.telegraphT -= edt;
        if (off.parryable && Math.random() < 0.65) {
          spawnFx(off.x, (off.y || 0) + 1.25, off.z, [1.65, 1.3, 0.22], 2.1, 1, 0.16, 0, 0, 0, off.yaw, 1.15);
        }
        if (off.telegraphT <= 0) {
          off.parryable = false;
          off.swingT = 0.35;
          off.fireCd = cfg.batonCd || 1.35;
          spawnFx(off.x + ux * 0.9, (off.y || 0) + 1.15, off.z + uz * 0.9, [0.35, 0.88, 1.75], 1.8, 1, 0.28, 0, 0, 0, off.yaw, 1.6);
          if (!G.driving && G.combat.invulnT <= 0 && dist < 3.0 && Math.abs((off.y || 0) - G.player.y) < 2.2) {
            damagePlayer(cfg.batonDmg || 11, px, py, pz);
          }
        }
      } else {
        off.fireCd = (off.fireCd || 0) - edt;
        if (off.fireCd <= 0) {
          if (dist < 2.8 && Math.abs((off.y || 0) - G.player.y) < 2.2) {
            off.telegraphT = 0.45;
            off.parryable = true;
            spawnFx(off.x, (off.y || 0) + 1.25, off.z, [1.7, 1.35, 0.2], 2.2, 1, 0.42, 0, 0, 0, off.yaw, 0.8);
          } else if (dist >= 2.8 && dist <= 27.0) {
            const bfx = -Math.sin(off.yaw), bfz = -Math.cos(off.yaw);
            const boltSpd = cfg.boltSpeed || 20.5;
            const aimDy = py - ((off.y || 0) + 1.32);
            const aimLen = Math.hypot(dx, aimDy, dz) || 1;
            const aimVy = (aimDy / aimLen) * boltSpd;
            const dmg = G.heat >= 4 ? (cfg.eliteRangedDmg || 10) : (cfg.rangedDmg || 9);
            projectiles.push({
              x: off.x + bfx * 0.7, y: (off.y || 0) + 1.32, z: off.z + bfz * 0.7,
              vx: bfx * boltSpd, vy: aimVy, vz: bfz * boltSpd,
              yaw: off.yaw, r: 0.42, dmg, col: [0.32, 0.88, 1.65],
              life: 1.6, enemy: true, policeBolt: true
            });
            spawnFx(off.x + bfx * 0.85, (off.y || 0) + 1.32, off.z + bfz * 0.85, [0.42, 0.95, 1.8], 0.9, 0, 0.16, 0, 0, 0, off.yaw, 1.4);
            off.fireCd = 1.35 + Math.random() * 0.35;
          }
        }
      }
    }
  }
}

function getPrisonStations() {
  if (typeof PRISON_CFG !== 'undefined' && Array.isArray(PRISON_CFG.stations)) return PRISON_CFG.stations;
  return [
    { id: 0, x: -161.0, z: 232.0, cn: '检修市政异能电芯' },
    { id: 1, x: -152.0, z: 228.0, cn: '锻压回收装甲钢板' },
    { id: 2, x: -143.0, z: 232.0, cn: '校准港湾航道信标' }
  ];
}

function updatePrisonHudDom() {
  const el = $('prison-hud');
  if (!el) return;
  const pr = G.prison;
  const show = !!(pr && pr.jailed && G.mode === 'playing' && !G.photoMode);
  el.classList.toggle('on', show);
  el.classList.toggle('breakout', !!(show && pr.breakingOut));
  if (!show) return;
  if (pr.breakingOut) {
    setText('prison-badge', 'PRISON BREAK · 越狱警报');
    setText('prison-quota', pr.gateOpen ? '激光门已破' : '翻墙突围');
    setText('prison-title', '冲出子午湾海岛拘留所!');
    const bar = $('prison-bar'); if (bar) bar.style.width = '100%';
    setText('prison-sub', pr.gateOpen ? '冲过北侧跨海长桥抵达西港陆地 (距拘留所 >52m) 完成越狱!' : '翻越东墙木箱踏上外侧栈道，或摧毁东北角配电箱炸开大门!');
  } else {
    const pct = clamp((pr.quotaDone / Math.max(1, pr.quotaReq)) * 100, 0, 100);
    setText('prison-badge', 'DETENTION · 拘留改造');
    setText('prison-quota', '劳改 ' + pr.quotaDone + ' / ' + pr.quotaReq);
    setText('prison-title', '子午湾海岛拘留所');
    const bar = $('prison-bar'); if (bar) bar.style.width = pct.toFixed(0) + '%';
    const stations = getPrisonStations();
    const curSt = stations[(pr.activeStation || 0) % stations.length];
    setText('prison-sub', '前往发光工位 [' + curSt.cn + '] 按 [E] 劳改出狱 · 或破坏东北角配电箱 / 翻越东墙木箱逃狱!');
  }
}

function arrestPlayerToPrison(voluntary = false) {
  if (G.driving) { bankDriftReward(G.driving); G.driving.boosting = false; G.driving = null; }
  if (G.pilotingHeli) { G.pilotingHeli.parked = false; G.pilotingHeli = null; }
  if (G.ridingBalloon) G.ridingBalloon = null;
  if (G.ridingTram) G.ridingTram = null;
  if (G.ridingGondola) G.ridingGondola = null;
  G.player.flying = false; G.player.wallRunning = false; G.player.grapple = null; G.player.plunging = false;
  G.lockTarget = null;
  if (G.phoneOpen) togglePhone(false);
  if (G.mode === 'map') closeMap();

  const stars = Math.max(1, G.heat || 2);
  const quotaReq = clamp(2 + stars - (voluntary ? 1 : 0), 2, 6);
  const fine = voluntary ? 0 : Math.min(Math.floor(G.money * 0.08), stars * 80);
  G.money = Math.max(0, G.money - fine);

  G.heat = 0; G.heatLoseT = 0;
  policeUnits.length = 0;
  if (typeof policeOfficers !== 'undefined') policeOfficers.length = 0;
  if (typeof chopper !== 'undefined') chopper.active = false;

  G.prison = {
    jailed: true, breakingOut: false, gateOpen: false,
    quotaDone: 0, quotaReq, activeStation: 0, workCd: 0,
    transformerHp: (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.transformerHp) || 120
  };
  if (typeof prisonGateCollider !== 'undefined' && prisonGateCollider) prisonGateCollider.h = 6.0;

  const sp = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.cellSpawn) ? PRISON_CFG.cellSpawn : [-152.0, 0.16, 241.5];
  G.player.x = sp[0]; G.player.y = sp[1]; G.player.z = sp[2];
  G.player.vx = 0; G.player.vy = 0; G.player.vz = 0;
  G.player.face = 0; G.player.grounded = true;
  G.player.hp = G.player.maxHp; G.combat.invulnT = 1.5;
  G.cam.yaw = 0; G.cam.pitch = 0.22;
  G.district = districtAt(sp[0], sp[2]);

  if (typeof policeOfficers !== 'undefined') {
    for (const wp of [[-156.5, 222.0], [-147.5, 222.0]]) {
      policeOfficers.push({
        id: 'warden_' + (++_policeOffSeq),
        x: wp[0], y: 0.16, z: wp[1], yaw: Math.PI,
        hp: 110, maxHp: 110, state: 'calm', warnT: 0,
        fireCd: 0.8, telegraphT: 0, parryable: false, swingT: 0, hurtT: 0, ramCd: 0,
        warden: true,
        bubbleText: '老实去工位劳改！修满工分自然开门放人！',
        bubbleT: 5.0, bubbleKind: 'police', name: '拘留所狱警'
      });
    }
  }
  audioPoliceWhistle();
  updatePrisonHudDom();
  refreshHUDStatic();
  showNotice('⛓️ 被捕入狱 · 押送子午湾海岛拘留所' + (fine > 0 ? ' (罚金 -₣' + fine + ')' : '') + ' · 完成 ' + quotaReq + ' 项劳改出狱或设法越狱!', 4200);
}

function doPrisonLabor(st) {
  if (!G.prison || !G.prison.jailed || G.prison.breakingOut) return false;
  const stations = getPrisonStations();
  const target = st || stations[(G.prison.activeStation || 0) % stations.length];
  if (!target) return false;
  spawnFx(target.x, 1.35, target.z, [0.42, 0.95, 1.6], 2.4, 1, 0.45, 0, 0, 0, 0, 1.8);
  spawnFx(target.x, 1.5, target.z, [1.5, 1.15, 0.35], 1.6, 0, 0.35, 0, 1.8, 0, 0, 1.6);
  audioCanClink();
  G.prison.quotaDone++;
  G.prison.activeStation = ((target.id | 0) + 1) % stations.length;
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + 20);
  spawnFloatText(target.x, 2.2, target.z, '✦ 劳改工分 ' + G.prison.quotaDone + '/' + G.prison.quotaReq, 'syn');
  updatePrisonHudDom();
  if (G.prison.quotaDone >= G.prison.quotaReq) {
    releaseFromPrisonLegally();
  } else {
    showNotice('✦ 劳改作业完成 (' + G.prison.quotaDone + '/' + G.prison.quotaReq + ') · 前往下一处发光工位!', 2200);
  }
  return true;
}

function releaseFromPrisonLegally() {
  G.prison.jailed = false;
  G.prison.breakingOut = false;
  G.prison.gateOpen = true;
  if (typeof prisonGateCollider !== 'undefined' && prisonGateCollider) prisonGateCollider.h = 0;
  if (typeof policeOfficers !== 'undefined') policeOfficers.length = 0;
  clearHeat();
  addMoney(120, '✦ 劳改期满合法出狱 · 治安记录清零 & 发放津贴');
  spawnFx(-152.0, 2.0, 215.2, [0.35, 0.95, 1.35], 5.4, 1, 0.75, 0, 0, 0, 0, 2.0);
  audioCollect(false);
  G.player.x = -152.0; G.player.y = 0.16; G.player.z = 212.5;
  G.player.vx = 0; G.player.vy = 0; G.player.vz = 0;
  G.player.face = 0; G.player.grounded = true;
  updatePrisonHudDom();
  refreshHUDStatic();
}

function triggerPrisonBreak(reason) {
  if (!G.prison || !G.prison.jailed || G.prison.breakingOut) return false;
  G.prison.breakingOut = true;
  if (typeof policeOfficers !== 'undefined') {
    for (const off of policeOfficers) {
      if (off.warden) {
        off.state = 'attack';
        off.fireCd = 0.5 + Math.random() * 0.4;
        off.bubbleText = pickLine(typeof WARDEN_ALARM_LINES !== 'undefined' ? WARDEN_ALARM_LINES : null, FALLBACK_WARDEN_ALARM_LINES);
        off.bubbleT = 3.8;
        off.bubbleKind = 'police';
      }
    }
  }
  audioPoliceWhistle();
  if (G.heat < 2) {
    lastHeatRaiseAt = 0;
    raiseHeat(2 - G.heat, reason || '子午湾拘留所越狱逃亡!');
  } else {
    G.heatLoseT = 0;
    showNotice('🚨 ' + (reason || '子午湾拘留所越狱逃亡!'), 3000);
  }
  updatePrisonHudDom();
  return true;
}

function updatePrisonState(dt) {
  updatePrisonHudDom();
  if (!G.prison || !G.prison.jailed) return;
  if (G.prison.workCd > 0) G.prison.workCd = Math.max(0, G.prison.workCd - dt);
  // Detect East-wall parkour crate escape or crossing past North gate perimeter
  if (!G.prison.breakingOut && (G.player.x > -136.2 || G.player.z < 214.5)) {
    triggerPrisonBreak('翻越拘留所东墙越狱!');
  }
  if (G.prison.breakingOut) {
    const cx = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.cx) || -152.0;
    const cz = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.cz) || 231.0;
    const escR = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.escapeRadius) || 52.0;
    const distCenter = Math.hypot(G.player.x - cx, G.player.z - cz);
    if (distCenter > escR || G.player.z < 193.5) {
      G.prison.jailed = false;
      G.prison.breakingOut = false;
      G.prison.gateOpen = true;
      if (typeof prisonGateCollider !== 'undefined' && prisonGateCollider) prisonGateCollider.h = 0;
      if (typeof policeOfficers !== 'undefined') {
        for (let i = policeOfficers.length - 1; i >= 0; i--) {
          if (policeOfficers[i].warden) policeOfficers.splice(i, 1);
        }
      }
      spawnFloatText(G.player.x, G.player.y + 2.2, G.player.z, '✦ 越狱成功! FREEDOM!', 'syn');
      audioSynergy();
      updatePrisonHudDom();
      refreshHUDStatic();
      showNotice('✦ 越狱成功! 已冲出子午湾拘留所 · 快甩开 ' + Math.max(2, G.heat) + '★ 追捕警力!', 3800);
    }
  }
}

/* ---- Head-to-Head 3-AI Rival Street Racing, Express Courier & Fast Travel ---- */
const RIVAL_ROSTER = [
  { name: '绯刃 RX', type: 'sport', color: [0.95, 0.24, 0.46], baseSpd: 30.8, lat: -2.6 },
  { name: '夜枭 V12', type: 'super', color: [0.16, 0.78, 1.0], baseSpd: 32.8, lat: 2.6 },
  { name: '疾风 RZ', type: 'moto', color: [1.0, 0.74, 0.18], baseSpd: 31.6, lat: 5.0 }
];

function startStreetRace() {
  if (G.race.active) {
    G.race.active = false;
    if (typeof rivalCars !== 'undefined') rivalCars.length = 0;
    refreshHUDStatic();
    if (G.phoneOpen) renderPhoneBody();
    showNotice('已终止港湾霓虹街头 GP', 1600);
    return;
  }
  G.courier.active = false;
  G.gpsPos = null;
  if (!G.driving) summonPersonalCar(G.defaultCar, true);
  const v = G.driving;
  if (v) {
    v.x = 31.0; v.y = 0; v.vy = 0; v.z = 186.0; v.yaw = Math.PI * 0.5;
    v.vx = 0; v.vz = 0; v.speed = 0; v.nos = 100;
    G.cam.yaw = v.yaw; G.cam.manualT = 0;
  }
  if (typeof rivalCars !== 'undefined') {
    rivalCars.length = 0;
    for (let i = 0; i < RIVAL_ROSTER.length; i++) {
      const r = RIVAL_ROSTER[i];
      rivalCars.push(makeVehicleEntity({
        name: r.name, type: r.type, color: r.color.slice(),
        x: 31.0 + (i % 2 === 0 ? 3.5 : -2.5), y: 0, z: 186.0 + r.lat,
        yaw: Math.PI * 0.5, speed: 6, baseSpd: r.baseSpd, cpIdx: 0, finished: false, ai: true
      }));
    }
  }
  G.race.active = true; G.race.idx = 0; G.race.time = 0; G.race.rank = 1;
  if (G.phoneOpen) togglePhone(false);
  audioSynergy();
  refreshHUDStatic();
  showNotice('港湾霓虹街头 GP 发车! 击败 3 名 AI 劲敌夺取冠军 ₣ 1,800!', 3200);
}

const COURIER_STOPS = [
  [-48, -12, '余晖堂古董馆'], [46, -24, '新越改装车行'], [0, -124, '中央雾林公园'],
  [124, -124, '艺文钟楼街口'], [-124, -124, '旧城石阶广场'], [124, 62, '东区霓虹夜市'],
  [-124, 62, '西环高架车站'], [31, 186, '港湾摩天轮前']
];
function startCourierJob() {
  if (G.courier.active) {
    G.courier.active = false;
    refreshHUDStatic();
    if (G.phoneOpen) renderPhoneBody();
    showNotice('已取消当前急送委托', 1500);
    return;
  }
  G.race.active = false;
  if (typeof rivalCars !== 'undefined') rivalCars.length = 0;
  G.gpsPos = null;
  const px = G.driving ? G.driving.x : G.player.x, pz = G.driving ? G.driving.z : G.player.z;
  const sorted = COURIER_STOPS.slice().sort((a, b) => Math.hypot(a[0] - px, a[1] - pz) - Math.hypot(b[0] - px, b[1] - pz));
  const pickStop = sorted[1] || sorted[0];
  const dropStop = sorted[sorted.length - 1];
  const legDist = Math.hypot(pickStop[0] - px, pickStop[1] - pz) + Math.hypot(dropStop[0] - pickStop[0], dropStop[1] - pickStop[1]);
  G.courier = {
    active: true, stage: 'pickup',
    pick: [pickStop[0], pickStop[1]], drop: [dropStop[0], dropStop[1]],
    pickName: pickStop[2], dropName: dropStop[2],
    timeLeft: Math.round(48 + legDist * 0.16),
    reward: Math.round(380 + legDist * 0.85),
    label: '接载 · ' + pickStop[2]
  };
  if (G.phoneOpen) togglePhone(false);
  audioClick(); refreshHUDStatic();
  showNotice('已接单! 前往「' + pickStop[2] + '」取件/接客，再送往「' + dropStop[2] + '」', 3200);
}

function updateActivities(dt) {
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;

  if (G.race.active) {
    G.race.time += dt;
    const cp = RACE_CHECKPOINTS[G.race.idx];

    // Update 3 AI Rival Street Racers & compute live rank 1..4
    const pProgress = G.race.idx * 1000 - (cp ? Math.hypot(px - cp[0], pz - cp[1]) : 0);
    let rank = 1;
    if (typeof rivalCars !== 'undefined') {
      for (const rv of rivalCars) {
        if (!rv.finished) {
          const rcp = RACE_CHECKPOINTS[rv.cpIdx];
          if (rcp) {
            const dx = rcp[0] - rv.x, dz = rcp[1] - rv.z, dist = Math.hypot(dx, dz);
            const tgtYaw = Math.atan2(-dx, -dz);
            const yawErr = Math.atan2(Math.sin(tgtYaw - rv.yaw), Math.cos(tgtYaw - rv.yaw));
            rv.yaw = lerpAngle(rv.yaw, tgtYaw, Math.min(1, dt * 4.4));
            rv.steerVisual = clamp(yawErr * 0.9, -0.45, 0.45);
            rv.roll = lerp(rv.roll || 0, clamp(yawErr * 0.25, -0.25, 0.25), Math.min(1, dt * 8));
            const rProg = rv.cpIdx * 1000 - dist;
            const rubber = rProg < pProgress - 40 ? 1.12 : rProg > pProgress + 60 ? 0.88 : 1.0;
            const cornerSlow = Math.max(0.58, 1.0 - Math.abs(yawErr) * 0.42);
            const tgtSpd = (rv.baseSpd || 31) * rubber * cornerSlow;
            rv.speed = lerp(rv.speed || 10, tgtSpd, Math.min(1, dt * 3.5));
            const rfx = -Math.sin(rv.yaw), rfz = -Math.cos(rv.yaw);
            const [nx, nz] = resolveBodyXZ(rv.x + rfx * rv.speed * dt, rv.z + rfz * rv.speed * dt, rv.x, rv.z, 1.05, 0);
            rv.x = nx; rv.z = nz; rv.y = safeGroundHeight(rv.x, rv.z, 0).y;
            rv.wheelSpin = (rv.wheelSpin || 0) + (rv.speed / 0.36) * dt;
            if (dist < 11.5) {
              rv.cpIdx++;
              if (rv.cpIdx >= RACE_CHECKPOINTS.length) rv.finished = true;
            }
          }
        }
        const rvProg = rv.finished ? 999999 : (rv.cpIdx * 1000 - (RACE_CHECKPOINTS[rv.cpIdx] ? Math.hypot(rv.x - RACE_CHECKPOINTS[rv.cpIdx][0], rv.z - RACE_CHECKPOINTS[rv.cpIdx][1]) : 0));
        if (rvProg > pProgress) rank++;
      }
    }
    G.race.rank = clamp(rank, 1, 4);

    if (cp && Math.hypot(px - cp[0], pz - cp[1]) < 11.5) {
      spawnFx(cp[0], 1.5, cp[1], [1.0, 0.42, 0.85], 5.5, 1, 0.55, 0, 0, 0, 0, 1.9);
      if (G.driving) G.driving.nos = Math.min(100, G.driving.nos + 35);
      G.race.idx++;
      if (G.race.idx >= RACE_CHECKPOINTS.length) {
        const finTime = G.race.time, finRank = G.race.rank;
        G.race.active = false;
        if (typeof rivalCars !== 'undefined') rivalCars.length = 0;
        const isRec = !G.race.best || finTime < G.race.best;
        if (isRec) G.race.best = finTime;
        const prize = finRank === 1 ? 1800 : finRank === 2 ? 1000 : finRank === 3 ? 500 : 250;
        audioCollect(finRank === 1);
        addMoney(prize, '港湾街头 GP 第 ' + finRank + ' 名 (' + finTime.toFixed(1) + 's' + (isRec ? ' · 新纪录!' : '') + ')');
        saveNow();
      } else {
        audioShard();
      }
      refreshHUDStatic();
    }
  }

  if (G.courier.active) {
    G.courier.timeLeft -= dt;
    if (G.courier.timeLeft <= 0) {
      G.courier.active = false;
      refreshHUDStatic();
      showNotice('急送委托已超时 · 可按 Tab 重新接单', 2400);
      return;
    }
    if (G.courier.stage === 'pickup') {
      if (Math.hypot(px - G.courier.pick[0], pz - G.courier.pick[1]) < 8.5) {
        G.courier.stage = 'drop';
        G.courier.label = '送达 · ' + G.courier.dropName;
        spawnFx(G.courier.pick[0], 1.2, G.courier.pick[1], [0.38, 0.96, 0.72], 4.2, 1, 0.5, 0, 0, 0, 0, 1.8);
        audioShard(); refreshHUDStatic();
        showNotice('快件/乘客已上车! 全速驶往「' + G.courier.dropName + '」', 2600);
      }
    } else if (Math.hypot(px - G.courier.drop[0], pz - G.courier.drop[1]) < 9.0) {
      const bonus = Math.round(G.courier.reward + G.courier.timeLeft * 4);
      spawnFx(G.courier.drop[0], 1.2, G.courier.drop[1], [1.0, 0.74, 0.32], 4.8, 1, 0.55, 0, 0, 0, 0, 1.9);
      G.courier.active = false;
      audioCollect(false);
      addMoney(bonus, '准时完成子午特快急送');
      refreshHUDStatic(); saveNow();
    }
  }
}

function fastTravelTo(wx, wz, label) {
  if (G.prison && G.prison.jailed) {
    showNotice('⛓️ 拘留服刑期间无法使用飞行/传送/空投 · 请完成劳改出狱或设法越狱!', 2400);
    return;
  }
  if (G.driving) { bankDriftReward(G.driving); G.driving = null; }
  if (G.ridingTram) G.ridingTram = null;
  if (G.ridingBalloon) G.ridingBalloon = null;
  if (G.ridingGondola) G.ridingGondola = null;
  if (G.pilotingHeli) { G.pilotingHeli.parked = false; G.pilotingHeli = null; }
  G.buildingDamage = 0; G.buildingWarned = false;
  const [sx, sz] = resolveBodyXZ(wx, wz, wx, wz, 0.8, 0);
  const surf = safeGroundHeight(sx, sz, 0);
  G.player.x = sx; G.player.z = sz; G.player.y = surf.y; G.player.vx = 0; G.player.vz = 0; G.player.vy = 0;
  G.player.grounded = true; G.player.flying = false; G.player.wallRunning = false; G.player.grapple = null;
  G.district = districtAt(sx, sz); G.visited.add(G.district);
  if (G.mode === 'map') closeMap();
  spawnFx(sx, surf.y + 0.6, sz, [0.38, 0.92, 1.0], 3.2, 1, 0.5, 0, 0, 0, 0, 1.8);
  selectLights(sx, sz); refreshHUDStatic(); showLocBanner(G.district); audioDash(); saveNow();
  if (label) showNotice('已传送抵达 · ' + label, 1800);
}

/* ---- Context-Sensitive Urban Interactions (Shops, Penthouse, Sky-Tram, Echoes, Vending, Cars) ---- */
function findNearbyEcho() {
  let best = null, bd = 3.65 * 3.65;
  for (const e of ECHOES) {
    if (!isBeaconActive(e)) continue;
    const dx = e.pos[0] - G.player.x, dz = e.pos[1] - G.player.z, d2 = dx * dx + dz * dz;
    if (d2 < bd) { bd = d2; best = e; }
  }
  return best;
}

function findContextPrompt() {
  if (G.ridingBalloon) return { key: 'E', text: '离开热气球 (Space 喷火升空 / C 缓降 / E·F 离开)', kind: 'balloon' };
  if (G.ridingGondola) return { key: 'E', text: '离开港湾摩天轮观景轿厢 (E / Space)', kind: 'gondola' };
  if (G.pilotingHeli) return { key: 'F', text: '降落 / 跳伞离开直升机', kind: 'heli', heli: G.pilotingHeli };
  if (G.ridingTram) return { key: 'E', text: '跃离环城空轨 (或按 Space 跳下)', kind: 'tram' };
  const px = G.driving ? G.driving.x : G.player.x;
  const py = G.driving ? (G.driving.y || 0) : G.player.y;
  const pz = G.driving ? G.driving.z : G.player.z;

  // 0. Prison Labor / Breakout / Bridgehead Shuttle & Street Police Surrender Prompts
  if (!G.driving && G.prison && G.prison.jailed) {
    if (!G.prison.gateOpen) {
      const tp = (typeof PRISON_CFG !== 'undefined' && PRISON_CFG.transformerPos) ? PRISON_CFG.transformerPos : [-141.5, 218.5];
      if (Math.hypot(px - tp[0], pz - tp[1]) < 3.5) {
        return { key: 'E', text: '强行撬毁门禁电网 (炸开激光门越狱!)', kind: 'prison_transformer' };
      }
    }
    if (!G.prison.breakingOut) {
      const stations = getPrisonStations();
      for (const st of stations) {
        if (Math.hypot(px - st.x, pz - st.z) < 3.5) {
          return { key: 'E', text: '劳改作业 · ' + st.cn + ' (进度 ' + G.prison.quotaDone + '/' + G.prison.quotaReq + ')', kind: 'prison_labor', station: st };
        }
      }
    }
  } else if (!G.driving) {
    if (typeof policeOfficers !== 'undefined') {
      let nearWarnOff = null, bwd = 3.8;
      for (const off of policeOfficers) {
        if (off.warden || off.state !== 'warn') continue;
        const d = Math.hypot(off.x - px, off.z - pz);
        if (d < bwd && Math.abs(py - (off.y || 0)) < 2.2) { bwd = d; nearWarnOff = off; }
      }
      if (nearWarnOff) {
        return { key: 'E', text: '放弃抵抗 · 投案入狱 (减免 1 项劳改)', kind: 'police_surrender', officer: nearWarnOff };
      }
    }
    if (py < 4.5 && Math.hypot(px - (-152.0), pz - 196.0) < 4.2) {
      return { key: 'E', text: '乘坐拘留所摆渡车返回市中心', kind: 'prison_shuttle' };
    }
  }

  // 1. High-altitude & 3D World Rides (work at ANY height!)
  if (!G.driving) {
    // 1a. Skyscraper Rooftop Helicopters (< 6.5m in 3D)
    if (typeof worldHelis !== 'undefined') {
      let nearH = null, bhd = 6.5;
      for (const h of worldHelis) {
        const d3 = Math.hypot(h.x - px, h.y - py, h.z - pz);
        if (d3 < bhd) { bhd = d3; nearH = h; }
      }
      if (nearH) return { key: 'F', text: '驾驶 · 子午猎鹰天台直升机 (Space 升空 / WASD 巡航)', kind: 'heli', heli: nearH };
    }
    // 1b. Rideable & Steerable Hot-Air Balloons (< 7.5m in 3D)
    if (typeof balloons !== 'undefined') {
      let nearB = null, bbd = 7.5;
      for (const b of balloons) {
        const d3 = Math.hypot(b.x - px, b.y - py, b.z - pz);
        if (d3 < bbd) { bbd = d3; nearB = b; }
      }
      if (nearB) return { key: 'E', text: '乘坐 · ' + (nearB.label || '暮色观光热气球'), kind: 'balloon', balloon: nearB };
    }
    // 1c. Elevated Sky-Tram (< 6.8m in 3D)
    for (const t of trams) {
      if (typeof t.x === 'number' && Math.hypot(t.x - px, (t.y || 9.12) - py, t.z - pz) < 6.8) {
        return { key: 'E', text: '登上环城高架空轨列车', kind: 'tram' };
      }
    }
    // 1d. Harbour Ferris Wheel Gondola (ground base < 8.5m or 3D < 6.5m from any cabin)
    if (Math.hypot(px - 31, pz - 242) < 22.0) {
      let nearWheel = (Math.hypot(px - 31, pz - 242) < 8.5 && py < 4.5);
      if (!nearWheel) {
        for (let i = 0; i < 12; i++) {
          const gp = getGondolaPos(i);
          if (Math.hypot(gp.x - px, gp.y - py, gp.z - pz) < 6.5) { nearWheel = true; break; }
        }
      }
      if (nearWheel) return { key: 'E', text: '乘坐港湾摩天轮观景轿厢', kind: 'gondola' };
    }
  }

  // 2. Ground-level Shops, Echoes, Anomalies & Vending Machines (py < 4.5m)
  if (py < 4.5) {
    for (const sh of SHOPS) {
      const rad = G.driving ? 8.8 : 6.4;
      if (Math.hypot(sh.pos[0] - px, sh.pos[1] - pz) < rad) {
        if (sh.id === 'race') return { key: 'E', text: G.race.active ? '终止港湾街头 GP' : '开启港湾霓虹街头 GP (3 AI 劲敌 · ₣1,800)', kind: 'race' };
        return { key: 'E', text: '进入 ' + sh.cn, kind: 'shop', id: sh.id };
      }
    }
    if (!G.driving) {
      const e = findNearbyEcho();
      if (e) return { key: 'E', text: '聆听回声 · ' + e.place, kind: 'echo', id: e.id };
    }
    for (const a of anomalies) {
      if (!a.cleared && a.guardsAlive <= 0 && Math.hypot(a.x - px, a.z - pz) < 5.5) {
        return { key: 'E', text: '收容异象核心 · ' + a.cn, kind: 'anom', rift: a };
      }
    }
    if (!G.driving) {
      for (const vm of vendingMachines) {
        if (Math.hypot(vm.x - px, vm.z - pz) < 2.25) {
          return { key: 'E', text: '购买冰镇子午汽水 · ₣20 (回复生命与环合能量)', kind: 'vending', vm };
        }
      }
    }
  }

  // 3. Interactive Citizens ([E]) & Nearby Vehicles ([F] with 3D vertical check)
  if (!G.driving) {
    if (typeof peds !== 'undefined') {
      let nearPed = null, bpd = 2.8;
      for (const ped of peds) {
        const st = ped.state || 'calm';
        if (st !== 'calm' && st !== 'greet') continue;
        if (Math.abs(py - (ped.y || 0)) >= 2.2) continue;
        const d = Math.hypot(ped.x - px, ped.z - pz);
        if (d < bpd) { bpd = d; nearPed = ped; }
      }
      if (nearPed) return { key: 'E', text: '交谈 · ' + (nearPed.name || nearPed.role || '子午市民'), kind: 'npc', ped: nearPed };
    }

    let nearCar = null, bd = 4.9 * 4.9;
    for (const car of cars) {
      if (car.showcase) continue;
      if (Math.abs(py - (car.y || 0)) >= 2.8) continue;
      const d2 = (car.x - px) ** 2 + (car.z - pz) ** 2;
      if (d2 < bd) { bd = d2; nearCar = car; }
    }
    if (nearCar) {
      const def = VEHICLE_DEFS[nearCar.type] || VEHICLE_DEFS.sedan;
      return { key: 'F', text: (nearCar.owned ? '驾驶座驾 · ' : '驾驶 / 征用 · ') + def.cn, kind: 'car', car: nearCar };
    }
  }
  return null;
}

function tryJump() {
  if (G.mode !== 'playing' || G.driving || G.ridingBalloon || G.pilotingHeli) return;
  if (G.ridingGondola) { boardOrExitGondola(); return; }
  if (G.ridingTram) { boardOrExitTram(); return; }
  const p = G.player;
  if (p.flying) return;

  // Wall-Kick Leap while Gravity Wall-Running!
  if (p.wallRunning) {
    const [nx, nz] = p.wallNormal;
    p.wallRunning = false;
    p.wallKickCd = 0.28;
    p.vx = nx * 11.8;
    p.vz = nz * 11.8;
    p.vy = 11.4;
    p.grounded = false;
    p.airJumps = 1;
    p.face = Math.atan2(-nx, -nz);
    spawnFx(p.x, p.y + 0.6, p.z, [0.32, 0.96, 1.3], 2.4, 1, 0.36, nx * 2, 0, nz * 2, p.face, 1.8);
    audioDash();
    return;
  }

  p.jumpBufT = 0.14;
  if (p.grounded || p.coyoteT > 0) {
    p.grounded = false; p.coyoteT = 0; p.jumpBufT = 0;
    p.vy = 7.6; p.airJumps = 1;
  } else if (p.airJumps > 0) {
    p.airJumps--; p.jumpBufT = 0;
    p.vy = 7.0;
    const hDef = getActiveHeroDef();
    spawnFx(p.x, p.y + 0.15, p.z, hDef.color, 1.55, 1, 0.32, 0, 0, 0, p.face, 1.7);
    audioDash();
  }
}

function interact() {
  if (G.mode !== 'playing') return;
  if (G.ridingBalloon) { boardOrExitBalloon(); return; }
  if (G.ridingGondola) { boardOrExitGondola(); return; }
  const pr = G.nearPrompt || findContextPrompt();
  if (!pr) return;
  if (pr.kind === 'prison_labor') doPrisonLabor(pr.station);
  else if (pr.kind === 'prison_transformer') damagePrisonTransformer(999);
  else if (pr.kind === 'prison_shuttle') fastTravelTo(SPAWN.x, SPAWN.z, '市中心子午广场');
  else if (pr.kind === 'police_surrender') arrestPlayerToPrison(true);
  else if (pr.kind === 'balloon') boardOrExitBalloon(pr.balloon);
  else if (pr.kind === 'gondola') boardOrExitGondola();
  else if (pr.kind === 'heli') enterOrExitHelicopter(pr.heli);
  else if (pr.kind === 'tram') boardOrExitTram();
  else if (pr.kind === 'npc') interactWithNpc(pr.ped);
  else if (pr.kind === 'shop') openShop(pr.id);
  else if (pr.kind === 'race') startStreetRace();
  else if (pr.kind === 'echo') collectEchoById(pr.id);
  else if (pr.kind === 'anom') completeAnomalyRift(pr.rift);
  else if (pr.kind === 'vending') {
    if (G.money < 20) { showNotice('方斯不足 (需 ₣ 20)', 1500); return; }
    G.money -= 20;
    G.player.hp = G.player.maxHp;
    G.combat.res = Math.min(100, G.combat.res + 35);
    audioCanClink();
    spawnFx(pr.vm.x, 1.1, pr.vm.z, [0.45, 0.95, 1.0], 1.4, 0, 0.35, 0, 1.2, 0, 0, 1.6);
    refreshHUDStatic();
    showNotice('-₣ 20 · 畅饮冰镇子午汽水 · 生命回满 & 终结技充能 +35%!', 2200);
  } else if (pr.kind === 'car') {
    enterOrExitVehicle(pr.car);
  }
}

function collectNearbyShards(px, pz, rad = 1.75) {
  const r2 = (rad * (G.equippedDisc === 'chronos' ? 1.45 : 1.0)) ** 2;
  for (let i = 0; i < SHARD_POSITIONS.length; i++) {
    if (G.shards.has(i)) continue;
    const dx = SHARD_POSITIONS[i][0] - px, dz = SHARD_POSITIONS[i][1] - pz;
    if (dx * dx + dz * dz < r2) {
      G.shards.add(i);
      G.money += 45;
      updateShardVisuals(); refreshHUDStatic(); audioShard();
      showNotice('拾到光尘 ' + G.shards.size + '/24 · +₣ 45', 1400);
      saveNow();
    }
  }
}

function collectEchoById(id) {
  const e = ECHOES.find(x => x.id === id);
  if (!e || !isBeaconActive(e)) return false;
  G.echoes.add(e.id);
  G.money += e.final ? 500 : 150;
  const found = hasOrdinary();
  G.nearEcho = null;
  if (e.final) {
    G.finalDone = true; G.targetId = null;
    showEchoCard(e, found); updateBeaconVisuals(); refreshHUDStatic(); selectLights(G.player.x, G.player.z);
    updateHUDLive(); saveNow(); refreshJournal(); audioCollect(true);
    clearTimeout(endingTimer); endingTimer = setTimeout(() => { if (G.mode === 'playing' || G.mode === 'paused' || G.mode === 'map') openEnding(); }, 2800);
  } else {
    showEchoCard(e, found); audioCollect(false);
    if (found >= 8) {
      G.finalUnlocked = true; G.targetId = 'afterglow'; updateBeaconVisuals();
      showNotice('信号增强 · 子午塔下，最后的回声出现了 (+₣ 150)', 5200); audioFinalUnlock();
    } else {
      pickAutoTarget(); updateBeaconVisuals();
    }
    refreshHUDStatic(); saveNow(); refreshJournal(); updateHUDLive();
  }
  return true;
}

let lastWallNoticeAt = 0;
function updatePlayer(dt) {
  const p = G.player, cam = G.cam;
  if (p.grappleCd > 0) p.grappleCd = Math.max(0, p.grappleCd - dt);
  if (p.wallKickCd > 0) p.wallKickCd = Math.max(0, p.wallKickCd - dt);

  if (G.pilotingHeli) {
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    updatePilotedHeli(dt);
    return;
  }

  if (G.driving) {
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    updateDrivenVehicle(dt);
    G.nearEcho = null;
    G.nearPrompt = findContextPrompt();
    return;
  }

  // Riding & Steering Hot-Air Balloon
  if (G.ridingBalloon) {
    const b = G.ridingBalloon;
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    if (keys.has('ArrowLeft')) { cam.yaw += 1.9 * dt; cam.manualT = 1.2; }
    if (keys.has('ArrowRight')) { cam.yaw -= 1.9 * dt; cam.manualT = 1.2; }
    if (keys.has('ArrowUp')) { cam.pitch -= 1.15 * dt; cam.manualT = 1.2; }
    if (keys.has('ArrowDown')) { cam.pitch += 1.15 * dt; cam.manualT = 1.2; }
    cam.pitch = clamp(cam.pitch, -0.45, 1.08);

    if (b.boardGraceT > 0) b.boardGraceT = Math.max(0, b.boardGraceT - dt);
    const burning = (b.boardGraceT || 0) <= 0 && (keys.has('Space') || G.touchAscend);
    const venting = keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight');
    let tvy = 0;
    if (burning) {
      tvy = 7.8;
      b.burnerT = 0.25;
      if (Math.random() < 0.72) {
        spawnFx(b.x + (Math.random() - 0.5) * 0.35, b.y + 4.18, b.z + (Math.random() - 0.5) * 0.35,
          [1.45, 0.72, 0.18], 0.95, 0, 0.24, (Math.random() - 0.5) * 0.6, 2.8, (Math.random() - 0.5) * 0.6, 0, 1.5);
      }
      if (Math.random() < 0.14) noiseBurst(420, 0.8, 0.014, 0.12);
    } else if (venting) {
      tvy = -6.5;
      b.burnerT = Math.max(0, (b.burnerT || 0) - dt);
    } else {
      b.burnerT = Math.max(0, (b.burnerT || 0) - dt);
      tvy = 0;
    }

    let fIn = clamp((keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - G.touchJoy.y, -1, 1);
    let sIn = clamp((keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + G.touchJoy.x, -1, 1);
    const inMag = Math.hypot(fIn, sIn);
    if (inMag > 1) { fIn /= inMag; sIn /= inMag; }
    const bfx = -Math.sin(cam.yaw), bfz = -Math.cos(cam.yaw), brx = Math.cos(cam.yaw), brz = -Math.sin(cam.yaw);
    let tvx = 0, tvz = 0;
    if (inMag > 0.05) {
      tvx = (bfx * fIn + brx * sIn) * 11.5;
      tvz = (bfz * fIn + brz * sIn) * 11.5;
    }

    const hAcc = 1 - Math.exp(-dt * 2.2);
    const vAcc = 1 - Math.exp(-dt * 3.0);
    b.vx = lerp(b.vx || 0, tvx, hAcc);
    b.vz = lerp(b.vz || 0, tvz, hAcc);
    b.vy = lerp(b.vy || 0, tvy, vAcc);

    const rawX = clamp(b.x + b.vx * dt, -CITY.boundX, CITY.boundX);
    const rawZ = clamp(b.z + b.vz * dt, -CITY.boundX, 250.0);
    const [nx, nz, hitBld] = resolveBalloonXZ(rawX, b.y, rawZ, 6.5);
    if (hitBld) {
      b.vx = ((nx - b.x) / Math.max(dt, 0.004)) * 0.5;
      b.vz = ((nz - b.z) / Math.max(dt, 0.004)) * 0.5;
    }
    b.x = nx; b.z = nz;

    const baseGroundY = safeGroundHeight(b.x, b.z, b.y + 0.5, b).y;
    let minY = Math.max(b.moored ? (b.homeY || 0.42) : 0.42, baseGroundY + 0.28);
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const ch = c.h || 0;
      if (ch <= 2.4) continue;
      if (b.x >= c.minX - 6.35 && b.x <= c.maxX + 6.35 && b.z >= c.minZ - 6.35 && b.z <= c.maxZ + 6.35) {
        if (b.y >= ch - 0.45) {
          minY = Math.max(minY, ch + 0.46);
        }
      }
    }
    b.y = clamp(b.y + b.vy * dt, minY, 98.0);
    if (b.y <= minY + 0.02 && b.vy < 0) b.vy = 0;

    const hSpd = Math.hypot(b.vx, b.vz);
    if (hSpd > 0.6) b.yaw = lerpAngle(b.yaw || 0, Math.atan2(-b.vx, -b.vz), Math.min(1, dt * 2.5));

    p.x = b.x; p.y = b.y + 0.08; p.z = b.z;
    p.vx = b.vx; p.vy = b.vy; p.vz = b.vz;
    p.face = b.yaw || 0; p.grounded = true; p.speed = hSpd;
    G.stats.time += dt; G.stats.meters += hSpd * dt;
    const nd = districtAt(p.x, p.z);
    if (nd !== G.district) { G.district = nd; G.visited.add(nd); showLocBanner(nd); refreshHUDStatic(); }
    G.nearPrompt = findContextPrompt();
    G.grappleCandidate = null;
    return;
  }

  // Riding Harbour Ferris Wheel Gondola
  if (G.ridingGondola) {
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    if (keys.has('ArrowLeft')) { cam.yaw += 1.9 * dt; cam.manualT = 1.2; }
    if (keys.has('ArrowRight')) { cam.yaw -= 1.9 * dt; cam.manualT = 1.2; }
    if (keys.has('ArrowUp')) { cam.pitch -= 1.15 * dt; cam.manualT = 1.2; }
    if (keys.has('ArrowDown')) { cam.pitch += 1.15 * dt; cam.manualT = 1.2; }
    cam.pitch = clamp(cam.pitch, -0.42, 1.05);
    const gp = getGondolaPos(G.ridingGondola.idx);
    p.x = gp.x; p.y = gp.y + 0.25; p.z = gp.z;
    p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true; p.speed = 0.7;
    G.stats.time += dt;
    G.nearPrompt = findContextPrompt();
    G.grappleCandidate = null;
    return;
  }

  // Riding Elevated Sky-Tram
  if (G.ridingTram) {
    const t = G.ridingTram;
    p.x = t.x; p.y = (t.y || 9.12) + 0.55; p.z = t.z;
    p.vx = 0; p.vy = 0; p.vz = 0; p.face = t.yaw || 0; p.grounded = true; p.speed = t.speed || 13;
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    G.stats.time += dt; G.stats.meters += p.speed * dt;
    const nd = districtAt(p.x, p.z);
    if (nd !== G.district) { G.district = nd; G.visited.add(nd); showLocBanner(nd); refreshHUDStatic(); }
    G.nearPrompt = findContextPrompt();
    G.grappleCandidate = null;
    return;
  }

  if (keys.has('ArrowLeft')) { cam.yaw += 1.9 * dt; cam.manualT = 1.2; }
  if (keys.has('ArrowRight')) { cam.yaw -= 1.9 * dt; cam.manualT = 1.2; }
  if (keys.has('ArrowUp')) { cam.pitch -= 1.15 * dt; cam.manualT = 1.2; }
  if (keys.has('ArrowDown')) { cam.pitch += 1.15 * dt; cam.manualT = 1.2; }
  const minP = (p.flying || p.wallRunning) ? -0.75 : -0.26;
  const maxP = (p.flying || p.wallRunning) ? 1.32 : 0.98;
  cam.pitch = clamp(cam.pitch, minP, maxP);

  let f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - G.touchJoy.y;
  let s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + G.touchJoy.x;
  f = clamp(f, -1, 1); s = clamp(s, -1, 1);
  const mag = Math.hypot(f, s); if (mag > 1) { f /= mag; s /= mag; }
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || G.touchSprint;
  const spdMult = clamp(G.settings.speedMult || 1.0, 0.5, 6.0) * (G.combat.buffT > 0 ? 1.22 : 1.0);
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);

  // Active Esper Phase Grapple Zip!
  if (p.grapple) {
    const gr = p.grapple;
    if (gr.kind === 'tram' && gr.ref && typeof gr.ref.x === 'number') {
      gr.tx = gr.ref.x; gr.ty = (gr.ref.y || 9.12) + 1.4; gr.tz = gr.ref.z;
    } else if (gr.kind === 'balloon' && gr.ref && typeof gr.ref.x === 'number') {
      gr.tx = gr.ref.x; gr.ty = gr.ref.y + 0.45; gr.tz = gr.ref.z;
    } else if (gr.kind === 'enemy' && gr.ref && gr.ref.hp > 0) {
      gr.tx = gr.ref.x; gr.ty = gr.ref.y + 1.4; gr.tz = gr.ref.z;
    }
    gr.t += dt;
    const k = clamp(gr.t / gr.dur, 0, 1);
    const e = k * k * (3 - 2 * k);
    p.x = lerp(gr.sx, gr.tx, e);
    p.y = lerp(gr.sy, gr.ty, e) + Math.sin(k * Math.PI) * 1.4;
    p.z = lerp(gr.sz, gr.tz, e);
    p.vx = (gr.tx - gr.sx) / gr.dur; p.vz = (gr.tz - gr.sz) / gr.dur; p.vy = 2.0;
    state.speedFx = 0.65;
    if (Math.random() < 0.7) {
      spawnFx(p.x, p.y + 0.8, p.z, [0.35, 0.96, 1.3], 0.85, 2, 0.16, 0, 0, 0, p.face, 1.2);
    }
    if (k >= 1) {
      p.grapple = null;
      if (gr.kind === 'tram' && gr.ref) {
        G.ridingTram = gr.ref;
        showNotice('✦ 钩锁登车成功 · 环城高架空轨!', 2200);
      } else if (gr.kind === 'balloon' && gr.ref) {
        boardOrExitBalloon(gr.ref);
      } else if (gr.kind === 'enemy' && gr.ref && gr.ref.hp > 0) {
        const hDef = getActiveHeroDef();
        damageSentinel(gr.ref, Math.round(hDef.atkDmg * 1.35), hDef.elemKey, 28);
        p.vy = 6.2; p.vx *= 0.2; p.vz *= 0.2;
      } else {
        p.vy = 6.4; p.vx *= 0.3; p.vz *= 0.3;
      }
      p.airJumps = 1;
    }
  } else if (p.flying) {
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    const flyMax = (sprint ? 26.0 : 12.5) * spdMult;
    const tvx = (fx * f + rx * s) * flyMax, tvz = (fz * f + rz * s) * flyMax;
    const upIn = (keys.has('Space') || G.touchAscend ? 1 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight') ? 1 : 0);
    const vSpeed = (sprint ? 18.0 : 9.5) * clamp(spdMult, 0.65, 2.8);
    const tvy = upIn * vSpeed;
    const acc = 1 - Math.exp(-dt * (mag > 0.05 || upIn !== 0 ? 9 : 11));
    p.vx += (tvx - p.vx) * acc; p.vz += (tvz - p.vz) * acc; p.vy += (tvy - p.vy) * acc;
    if (mag < 0.05 && Math.hypot(p.vx, p.vz) < 0.06) { p.vx = 0; p.vz = 0; }
    if (upIn === 0 && Math.abs(p.vy) < 0.05) p.vy = 0;
    const nextY = clamp(p.y + p.vy * dt, 0.12, 210);
    const res = resolveFly(p.x + p.vx * dt, p.z + p.vz * dt, nextY);
    p.x = res[0]; p.z = res[1]; p.y = nextY; p.grounded = false;
  } else if (p.wallRunning) {
    // GRAVITY WALL-RUNNING (重力行走) along skyscraper facade!
    const [nx, nz] = p.wallNormal;
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 1.0, Math.min(1, dt * 10));
    state.wallRunPos = [p.x, p.y + 0.9, p.z];

    const gravMult = (getDiscStat().wallSpd || 1.0) * clamp(spdMult, 0.8, 2.2);
    const upVel = f * 11.5 * gravMult;
    // Screen-right tangent along wall facade
    let tx = -nz, tz = nx;
    if (tx * rx + tz * rz < 0) { tx = -tx; tz = -tz; }
    const sideVel = s * 8.8 * gravMult;
    const wallSpd = Math.hypot(sideVel, upVel);

    let nextX = p.x, nextZ = p.z, nextY = p.y;
    if (wallSpd < 0.15) {
      p.vx = 0; p.vz = 0; p.vy = 0;
    } else {
      p.vx = tx * sideVel; p.vz = tz * sideVel; p.vy = upVel;
      nextX = p.x + p.vx * dt;
      nextZ = p.z + p.vz * dt;
      nextY = p.y + p.vy * dt;
      p.wallPhase = (p.wallPhase || 0) + wallSpd * dt * 2.35;
    }
    p.wallMoveBlend = lerp(p.wallMoveBlend || 0, clamp(wallSpd / 3.2, 0, 1), Math.min(1, dt * 12));
    if (wallSpd > 0.25) {
      const vRightLocal = p.vx * nz - p.vz * nx;
      const vUpLocal = p.vy;
      p.wallMoveAngle = lerpAngle(p.wallMoveAngle || 0, Math.atan2(vRightLocal, vUpLocal), Math.min(1, dt * 14));
    }
    p.face = Math.atan2(nx, nz);

    p.wallStepT = (p.wallStepT || 0) - dt;
    if (wallSpd > 1.0 && p.wallStepT <= 0) {
      p.wallStepT = 0.16;
      spawnFx(p.x - nx * 0.25, p.y + 0.15, p.z - nz * 0.25, [0.32, 0.96, 1.35], 1.15, 1, 0.34, 0, 0, 0, p.face, 1.4);
      audioStep();
    }

    // Reached skyscraper roof top -> Smooth Rooftop Vault!
    if (nextY >= (p.wallTopY || 12) - 0.55) {
      p.wallRunning = false;
      p.wallKickCd = 0.35;
      p.x = nextX - nx * 1.45;
      p.z = nextZ - nz * 1.45;
      p.y = (p.wallTopY || nextY) + 0.12;
      p.vy = 4.2; p.grounded = false; p.airJumps = 1;
      spawnFx(p.x, p.y, p.z, [0.35, 0.95, 1.3], 2.2, 1, 0.38, 0, 0, 0, p.face, 1.7);
      spawnFloatText(p.x, p.y + 1.4, p.z, '✦ 跃上天台!', 'syn');
      audioDash();
    } else if (nextY <= 0.12 && f < -0.1) {
      p.wallRunning = false; p.y = 0; p.grounded = true; p.vy = 0;
    } else {
      const check = safeWallHit(nextX, Math.max(0.2, nextY), nextZ, 1.18);
      if (check && check.hit) {
        p.x = check.snapX; p.z = check.snapZ; p.y = Math.max(0.15, nextY);
        p.wallNormal = [check.nx, check.nz]; p.wallTopY = check.topY;
      } else {
        p.wallRunning = false; p.x = nextX; p.z = nextZ; p.y = Math.max(0, nextY);
        p.vy = Math.max(2.5, upVel * 0.45);
      }
    }
  } else {
    state.wallRunAmt = lerp(state.wallRunAmt || 0, 0, Math.min(1, dt * 8));
    p.wallMoveBlend = lerp(p.wallMoveBlend || 0, 0, Math.min(1, dt * 10));
    if (p.grounded) { p.coyoteT = 0.14; p.airJumps = 1; }
    else p.coyoteT = Math.max(0, (p.coyoteT || 0) - dt);
    if (p.jumpBufT > 0) {
      p.jumpBufT = Math.max(0, p.jumpBufT - dt);
      if (p.grounded) { p.grounded = false; p.coyoteT = 0; p.jumpBufT = 0; p.vy = 7.6; }
    }

    if (p.plunging) {
      p.vx *= Math.exp(-dt * 4); p.vz *= Math.exp(-dt * 4);
    } else if (G.combat.dashT > 0) {
      p.vx = G.combat.dashDirX * 19.2;
      p.vz = G.combat.dashDirZ * 19.2;
    } else {
      const maxSpeed = (sprint ? 7.2 : 3.85) * spdMult;
      const tvx = (fx * f + rx * s) * maxSpeed, tvz = (fz * f + rz * s) * maxSpeed;
      const acc = 1 - Math.exp(-dt * (mag > 0.05 ? 13 : 16));
      p.vx += (tvx - p.vx) * acc; p.vz += (tvz - p.vz) * acc;
      if (mag < 0.05 && Math.hypot(p.vx, p.vz) < 0.06) { p.vx = 0; p.vz = 0; }
    }

    const ox = p.x, oz = p.z;
    const rawX = p.x + p.vx * dt, rawZ = p.z + p.vz * dt;

    // Auto-engage Gravity Wall-Run when jumping or sprinting into a climbable building!
    let engagedWall = false;
    if (p.wallKickCd <= 0 && !p.plunging && (!p.grounded || sprint) && (f > 0.25 || Math.abs(s) > 0.35)) {
      const wh = safeWallHit(rawX, p.y, rawZ, 0.72);
      if (wh && wh.hit && p.y < (wh.topY || 12) - 0.65) {
        p.wallRunning = true; p.grounded = false; p.vy = 0; p.airJumps = 1;
        p.wallNormal = [wh.nx, wh.nz]; p.wallTopY = wh.topY;
        p.x = wh.snapX; p.z = wh.snapZ;
        state.wallRunAmt = 1.0; state.wallRunPos = [p.x, p.y + 0.9, p.z];
        spawnFx(p.x, p.y + 0.5, p.z, [0.32, 0.96, 1.35], 1.8, 1, 0.36, 0, 0, 0, p.face, 1.6);
        audioDash();
        if (performance.now() - lastWallNoticeAt > 9000) {
          lastWallNoticeAt = performance.now();
          showNotice('✦ 重力行走启动 · W 垂直攀爬摩天楼 · A/D 侧向贴墙跑 · Space 蹬墙飞跃!', 2600);
        }
        engagedWall = true;
      }
    }

    if (!engagedWall) {
      const res = resolveWalk(rawX, rawZ, ox, oz, p.y);
      p.x = res[0]; p.z = res[1];
      const surf = safeGroundHeight(p.x, p.z, p.y);
      if (!p.grounded) {
        p.vy -= (p.plunging ? 38.0 : 20.5) * dt;
        p.y += p.vy * dt;
        if (p.y <= surf.y) {
          const impactVy = Math.abs(p.vy);
          p.y = surf.y; p.vy = 0; p.grounded = true; p.airJumps = 1;
          if (p.plunging) executePlungeImpact(surf.y);
          else if (impactVy > 3.5) G.cam.landVel = (G.cam.landVel || 0) + Math.min(1.85, impactVy * 0.14);
        }
      } else {
        if (surf.balloon) {
          p.x += (surf.balloon.vx || 0) * dt;
          p.z += (surf.balloon.vz || 0) * dt;
          p.y = surf.y;
        } else if (surf.y < p.y - 0.38) {
          // Stepped off a skyscraper rooftop or stunt ramp ledge!
          p.grounded = false; p.coyoteT = 0.14;
        } else {
          p.y = surf.y;
        }
      }
    }
  }

  const sp = p.wallRunning ? Math.hypot(p.vx, p.vy, p.vz) : Math.hypot(p.vx, p.vz);
  p.speed = sp;
  if (!p.wallRunning && !p.grapple && sp > 0.25 && G.combat.swingT <= 0.1) {
    p.face = lerpAngle(p.face, Math.atan2(-p.vx, -p.vz), 1 - Math.exp(-dt * 11));
  }
  const moving = sp > 0.3;
  const strideSp = Math.min(sp, 11.5);
  p.phase += strideSp * dt * (moving && !p.flying ? 2.1 : 0);
  const amp = clamp(strideSp / 6.25, 0.28, 1) * 0.62;
  let tLegL, tLegR, tArmL, tArmR;
  if (p.flying || p.grapple) {
    const glide = clamp(sp / 16, 0, 1);
    tLegL = 0.22 + glide * 0.36; tLegR = 0.08 + glide * 0.26;
    tArmL = 0.28 + glide * 0.34; tArmR = 0.22 + glide * 0.34;
  } else if (!p.grounded && !p.wallRunning) {
    tLegL = -0.42; tLegR = 0.46; tArmL = 0.38; tArmR = -0.42;
  } else {
    tLegL = Math.sin(p.phase) * amp * (moving ? 1 : 0.25); tLegR = -tLegL; tArmL = -tLegL * 0.72; tArmR = -tLegR * 0.72;
  }
  const k = Math.min(1, dt * 12);
  G.chr.legL += (tLegL - G.chr.legL) * k; G.chr.legR += (tLegR - G.chr.legR) * k;
  G.chr.armL += (tArmL - G.chr.armL) * k; G.chr.armR += (tArmR - G.chr.armR) * k;
  const bobT = p.flying ? Math.sin(state.time * 2.4) * 0.085
    : ((p.grounded || p.wallRunning) && moving ? Math.abs(Math.sin(p.phase)) * 0.034 : 0.006 + 0.006 * Math.sin(state.time * 1.7));
  G.chr.bob += (bobT - G.chr.bob) * Math.min(1, dt * 10);
  const si = Math.floor(p.phase / Math.PI);
  if (si !== p.stepIndex) { p.stepIndex = si; if (p.grounded && !p.flying && sp > 0.9) audioStep(); }

  G.stats.time += dt; G.stats.meters += sp * dt;
  const nd = districtAt(p.x, p.z);
  if (nd !== G.district) { G.district = nd; G.visited.add(nd); showLocBanner(nd); refreshHUDStatic(); }
  if (p.y < 3.5) collectNearbyShards(p.x, p.z, 1.85);
  collectNearbyRooftops(p.x, p.y, p.z);

  G.grappleCandidate = (!p.grapple && !G.ridingBalloon && !G.ridingGondola && !G.pilotingHeli && !G.ridingTram) ? findBestGrappleTarget(false) : null;
  G.nearEcho = p.y < 4.0 ? findNearbyEcho() : null;
  G.nearPrompt = findContextPrompt();
}

function simulate(dt) {
  state.time += dt;
  stepWeatherEnv(dt);
  state.resFx = Math.max(0, (state.resFx || 0) - dt * 1.4);
  if (!G.driving && !G.pilotingHeli && !G.player.grapple) state.speedFx = Math.max(0, (state.speedFx || 0) - dt * 2.5);
  if (G.chaosTimer > 0) { G.chaosTimer -= dt; if (G.chaosTimer <= 0) G.chaosCombo = 0; }
  if (G.buildingDamage > 0) {
    G.buildingDamage = Math.max(0, G.buildingDamage - 3.5 * dt);
    if (G.buildingDamage < 5 && G.heat === 0) G.buildingWarned = false;
  }

  if (G.mode === 'title') {
    updateTitleCamera(dt);
    updateCars(dt); updatePeds(dt); updateTrams(dt);
    updateBalloons(dt); updateTrafficSignals(); updateBillboardVideo(dt); updateDestructProps(dt);
    state.wheelAngle += dt * 0.05; updateGondolas(); updateAnomalyVisuals(); updateFxBuffer(dt); updateShadows();
    G.lightT -= dt; if (G.lightT <= 0) { selectLights(-8, 5); G.lightT = 0.6; }
  } else if (G.mode === 'playing') {
    // 45ms Hitstop freeze-frame for crispy Combat 2.0 impact feel!
    if (G.combat.hitstopT > 0) {
      G.combat.hitstopT = Math.max(0, G.combat.hitstopT - dt);
      updateGameCamera(dt);
      updateFxBuffer(dt * 0.25);
      updateDynamicAudio();
      return;
    }
    const simScale = G.combat.stuntSlowT > 0 ? 0.52 : 1.0;
    const sdt = dt * simScale;

    // NTE Urban Tycoon passive dividend payout every 15s
    G.tycoonTimer += dt;
    if (G.tycoonTimer >= 15.0) {
      G.tycoonTimer -= 15.0;
      const payout = Math.round(calcIncomePerMin() / 4);
      if (payout > 0) {
        G.money += payout;
        refreshHUDStatic();
        if (G.phoneOpen) renderPhoneBody();
        showNotice('✦ 都市产业分红到账 · +₣ ' + payout + ' (每分钟 +₣' + calcIncomePerMin() + ')', 2000);
      }
    }

    updatePlayer(sdt);
    updateAnomaliesAndCombat(sdt);
    updateDomainShift(dt);
    updateWantedAndPolice(sdt);
    updatePoliceOfficersAI(sdt);
    updatePrisonState(sdt);
    updateActivities(sdt);
    updateGameCamera(dt);
    updateCars(sdt); updatePeds(sdt); updateTrams(sdt);
    updateBalloons(sdt); updateTrafficSignals(); updateBillboardVideo(sdt); updateDestructProps(sdt);
    state.wheelAngle += sdt * 0.055; updateGondolas(); updateAnomalyVisuals(); updateFxBuffer(sdt); updateShadows();
    updateDynamicAudio();

    const lx = G.driving ? G.driving.x : G.pilotingHeli ? G.pilotingHeli.x : G.player.x;
    const lz = G.driving ? G.driving.z : G.pilotingHeli ? G.pilotingHeli.z : G.player.z;
    G.lightT -= dt; if (G.lightT <= 0) { selectLights(lx, lz); G.lightT = 0.25; }
    G.autoSaveT += dt; if (G.autoSaveT > 5) { G.autoSaveT = 0; saveNow(); }
  } else {
    updateDynamicAudio();
  }
}

/* ==========================================================================
   14. INPUT & UI BINDINGS
   ========================================================================== */
let dragLook = false, dragX = 0, dragY = 0;
let lastFrame = 0;
function blurActive() {
  const ae = document.activeElement;
  if (ae && ae !== document.body && ae !== canvas && ae.blur) { try { ae.blur(); } catch (e) {} }
}
function requestLockSoft() {
  if (isTouch || G.mode !== 'playing' || G.phoneOpen) return;
  if (document.pointerLockElement === canvas) return;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
function releasePointerLock() {
  if (document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch (e) {} }
}

function processKeyDown(e) {
  const code = e.code;
  if (code === 'Escape') {
    if (G.sheetOpen) { closeSheet(); e.preventDefault(); return; }
    if (G.mode === 'shop') { closeShop(); e.preventDefault(); return; }
    if (G.phoneOpen) { togglePhone(false); e.preventDefault(); return; }
    if (G.photoMode) { setPhotoMode(false); e.preventDefault(); return; }
    if (G.mode === 'map') { closeMap(); e.preventDefault(); return; }
    if (G.mode === 'playing') { pauseGame(); e.preventDefault(); return; }
    if (G.mode === 'paused') { if (performance.now() - (G.pauseByUnlock || 0) > 450) resumeGame(); e.preventDefault(); return; }
    if (G.mode === 'ending') { continueAfterEnding(); e.preventDefault(); return; }
    return;
  }
  if (G.sheetOpen) return;
  if (G.mode === 'shop') {
    if (code === 'KeyE' && !e.repeat) { closeShop(); e.preventDefault(); }
    return;
  }
  if (G.mode === 'map') { if (code === 'KeyM' && !e.repeat) { closeMap(); e.preventDefault(); } return; }
  if (G.mode === 'ending' || G.mode === 'title' || G.mode === 'boot') return;
  if (G.mode === 'paused') {
    if (code === 'KeyP' && !e.repeat) { resumeGame(); e.preventDefault(); }
    else if (code === 'KeyM' && !e.repeat) { openMap('paused'); e.preventDefault(); }
    return;
  }
  if (G.mode !== 'playing') return;

  if (code === 'Tab') { if (!e.repeat) togglePhone(); e.preventDefault(); return; }
  if (e.repeat && ['KeyM', 'KeyE', 'KeyT', 'KeyP', 'KeyF', 'KeyG', 'KeyV', 'KeyB', 'KeyQ', 'KeyR', 'KeyZ', 'Digit1', 'Digit2', 'Digit3', 'Space'].includes(code)) return;

  if (code === 'Digit1') { switchHero('zero'); e.preventDefault(); return; }
  if (code === 'Digit2') { switchHero('rin'); e.preventDefault(); return; }
  if (code === 'Digit3') { switchHero('che'); e.preventDefault(); return; }
  if (code === 'KeyM') { openMap('playing'); e.preventDefault(); return; }
  if (code === 'KeyE') { interact(); e.preventDefault(); return; }
  if (code === 'KeyF') { enterOrExitVehicle(); e.preventDefault(); return; }
  if (code === 'KeyV') { summonPersonalCar(G.defaultCar, false); e.preventDefault(); return; }
  if (code === 'KeyG') { toggleFlight(); e.preventDefault(); return; }
  if (code === 'KeyB') { cycleRadio(); e.preventDefault(); return; }
  if (code === 'KeyQ') { performSkill(); e.preventDefault(); return; }
  if (code === 'KeyR') { performUltimate(); e.preventDefault(); return; }
  if (code === 'KeyZ') { toggleLockOn(); e.preventDefault(); return; }
  if (code === 'KeyC') {
    if (G.ridingBalloon || G.pilotingHeli) {
      keys.add('KeyC'); e.preventDefault(); return;
    }
    if (!G.driving) {
      if (!G.player.flying) { if (!e.repeat) fireGrapple(); e.preventDefault(); return; }
      if (!e.repeat && G.grappleCandidate && fireGrapple()) { e.preventDefault(); return; }
    }
    keys.add('KeyC'); e.preventDefault(); return;
  }
  if (code === 'KeyH') { audioHorn(0.9); e.preventDefault(); return; }
  if (code === 'KeyT') { cycleTarget(); e.preventDefault(); return; }
  if (code === 'KeyP') { pauseGame(); e.preventDefault(); return; }
  if (code === 'BracketLeft' || code === 'Minus') { stepSpeed(-1); e.preventDefault(); return; }
  if (code === 'BracketRight' || code === 'Equal') { stepSpeed(1); e.preventDefault(); return; }
  if (code === 'Space') { keys.add('Space'); tryJump(); e.preventDefault(); return; }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) {
    e.preventDefault(); keys.add(code);
  }
}

function bindUI() {
  window.addEventListener('keydown', processKeyDown);
  window.addEventListener('keyup', e => { keys.delete(e.code); });
  window.addEventListener('blur', () => { keys.clear(); });
  window.addEventListener('contextmenu', e => { if (G.mode === 'playing') e.preventDefault(); });

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    const was = G.hadPointerLock; G.hadPointerLock = locked; G.pointerLocked = locked;
    if (!locked && was && G.mode === 'playing' && !G.phoneOpen && !isTouch) { G.pauseByUnlock = performance.now(); pauseGame(); }
  });
  document.addEventListener('mousemove', e => {
    if (G.mode !== 'playing' || isTouch || G.sheetOpen || G.phoneOpen) return;
    if (document.pointerLockElement === canvas) lookDelta(e.movementX || 0, e.movementY || 0, 1);
    else if (dragLook) {
      const dx = e.clientX - dragX, dy = e.clientY - dragY; dragX = e.clientX; dragY = e.clientY;
      lookDelta(dx, dy, 1.1);
    }
  });
  window.addEventListener('mouseup', () => { dragLook = false; });
  canvas.addEventListener('mousedown', e => {
    if (isTouch || G.mode !== 'playing') return;
    if (G.phoneOpen) { togglePhone(false); return; }
    if (e.button === 1) { toggleLockOn(); e.preventDefault(); return; }
    if (document.pointerLockElement === canvas) {
      if (e.button === 0) performBasicAttack();
      else if (e.button === 2) triggerDash();
      e.preventDefault();
      return;
    }
    if (e.button === 2) { triggerDash(); requestLockSoft(); e.preventDefault(); return; }
    dragLook = true; dragX = e.clientX; dragY = e.clientY;
    requestLockSoft(); e.preventDefault();
  });

  // Touch look & virtual joystick
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || G.mode !== 'playing') return;
    if (G.lookPointer) return;
    G.lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!G.lookPointer || e.pointerId !== G.lookPointer.id) return;
    const dx = e.clientX - G.lookPointer.x, dy = e.clientY - G.lookPointer.y;
    G.lookPointer.x = e.clientX; G.lookPointer.y = e.clientY;
    lookDelta(dx, dy, 1.7); e.preventDefault();
  });
  const endLook = e => { if (G.lookPointer && e.pointerId === G.lookPointer.id) G.lookPointer = null; };
  canvas.addEventListener('pointerup', endLook); canvas.addEventListener('pointercancel', endLook);

  const zone = $('stickzone'), knob = $('stick-knob');
  const updateJoy = e => {
    const base = $('stick-base').getBoundingClientRect();
    let dx = e.clientX - (base.left + base.width / 2), dy = e.clientY - (base.top + base.height / 2);
    const max = 46, d = Math.hypot(dx, dy);
    if (d > max) { dx = dx / d * max; dy = dy / d * max; }
    G.touchJoy.x = dx / max; G.touchJoy.y = dy / max;
    knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  };
  const resetJoy = () => { G.touchJoy.x = 0; G.touchJoy.y = 0; knob.style.transform = 'translate(0,0)'; };
  zone.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || G.mode !== 'playing') return;
    G.joyPointer = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch (err) {}
    updateJoy(e); e.preventDefault();
  });
  zone.addEventListener('pointermove', e => { if (G.joyPointer === e.pointerId) { updateJoy(e); e.preventDefault(); } });
  const endJoy = e => { if (G.joyPointer === e.pointerId) { G.joyPointer = null; resetJoy(); } };
  zone.addEventListener('pointerup', endJoy); zone.addEventListener('pointercancel', endJoy);

  const holdBtn = (id, onDown, onUp) => {
    const b = $(id); if (!b) return;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); if (G.mode !== 'playing') return;
      try { b.setPointerCapture(e.pointerId); } catch (err) {}
      if (onDown) onDown();
    });
    const up = () => { if (onUp) onUp(); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  };
  holdBtn('t-car', () => { if (G.driving || (G.nearPrompt && G.nearPrompt.kind === 'car')) enterOrExitVehicle(); else summonPersonalCar(G.defaultCar, true); }, null);
  holdBtn('t-atk', () => { performBasicAttack(); }, null);
  holdBtn('t-skill', () => { if (G.combat.res >= 100 && !G.driving) performUltimate(); else performSkill(); }, null);
  holdBtn('t-grapple', () => { fireGrapple(); }, null);
  holdBtn('t-fly', () => { toggleFlight(); }, null);
  holdBtn('t-sprint', () => { G.touchSprint = true; $('t-sprint').classList.add('active'); if (!G.driving) triggerDash(); }, () => { G.touchSprint = false; $('t-sprint').classList.remove('active'); });
  holdBtn('t-jump', () => { G.touchAscend = true; tryJump(); }, () => { G.touchAscend = false; });
  holdBtn('t-listen', () => { interact(); }, null);

  // Menu & Top-Right HUD Buttons
  const click = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', e => { ensureAudio(); audioClick(); fn(e); }); };
  click('btn-continue', () => { const s = readSave(); if (s) startRun(true, s); else startRun(false); });
  click('btn-new', () => startRun(false));
  click('btn-title-settings', () => openSheet('settings', 'title'));
  click('btn-title-controls', () => openSheet('controls', 'title'));
  click('btn-resume', () => resumeGame());
  click('btn-pause-map', () => openMap('paused'));
  click('btn-pause-settings', () => openSheet('settings', 'paused'));
  click('btn-pause-controls', () => openSheet('controls', 'paused'));
  click('btn-restart', () => startRun(false));
  click('btn-title', () => enterTitle());
  click('notes-close', () => closeMap());
  click('btn-ending-continue', () => continueAfterEnding());
  click('btn-ending-title', () => enterTitle());
  click('sheet-close', () => closeSheet());
  click('btn-fly', () => { if (G.mode === 'playing') toggleFlight(); });
  click('btn-radio', () => { if (G.mode === 'playing') cycleRadio(); });
  click('drv-radio', () => { if (G.mode === 'playing') cycleRadio(); });
  click('btn-phone', () => { if (G.mode === 'playing') togglePhone(); });
  click('ph-close', () => togglePhone(false));
  click('shop-close', () => closeShop());
  click('photo-bar', () => setPhotoMode(false));
  click('btn-speed-dn', () => { if (G.mode === 'playing') stepSpeed(-1); });
  click('btn-speed-up', () => { if (G.mode === 'playing') stepSpeed(1); });
  click('btn-map', () => { if (G.mode === 'playing') openMap('playing'); });
  click('btn-pause', () => { if (G.mode === 'playing') pauseGame(); });

  // Squad Portrait Cards & Esper Action Dock
  $('squad-hud').addEventListener('click', e => {
    const card = e.target.closest('[data-hero]');
    if (card && G.mode === 'playing') { ensureAudio(); switchHero(card.dataset.hero); }
  });
  $('esper-dock').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || G.mode !== 'playing') return;
    ensureAudio();
    const act = b.dataset.act;
    if (act === 'atk') performBasicAttack();
    else if (act === 'dash') triggerDash();
    else if (act === 'skill') performSkill();
    else if (act === 'ult') performUltimate();
    else if (act === 'grapple') fireGrapple();
    else if (act === 'summon') summonPersonalCar(G.defaultCar, false);
    else if (act === 'car') enterOrExitVehicle();
  });

  // 5-Tab Meridian OS Smartphone Delegated Actions
  document.querySelectorAll('.ph-tab').forEach(tb => {
    tb.addEventListener('click', () => {
      ensureAudio(); audioClick();
      G.phoneTab = tb.dataset.ptab;
      renderPhoneBody();
    });
  });
  $('ph-body').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    ensureAudio(); audioClick();
    if (b.dataset.phSummon) { summonPersonalCar(b.dataset.phSummon, true); togglePhone(false); }
    else if (b.dataset.phGps) {
      const [gx, gz, gl] = b.dataset.phGps.split(',');
      setCustomGps(+gx, +gz, gl || 'GPS 导航点');
      togglePhone(false);
    }
    else if (b.dataset.phTp) {
      const [tx, tz, tl] = b.dataset.phTp.split(',');
      togglePhone(false);
      fastTravelTo(+tx, +tz, tl);
    }
    else if (b.dataset.phBoss) { spawnBoss(true); }
    else if (b.dataset.phResetanom) { resetAllAnomalies(); }
    else if (b.dataset.phCourier) { startCourierJob(); }
    else if (b.dataset.phRace) { startStreetRace(); }
    else if (b.dataset.phBuybiz) { buyBusiness(b.dataset.phBuybiz); }
    else if (b.dataset.phBuypenthouse) { buyPenthouse(); }
    else if (b.dataset.phRadio !== undefined) {
      G.radioIdx = clamp(+b.dataset.phRadio, 0, RADIO_STATIONS.length - 1);
      refreshHUDStatic(); renderPhoneBody();
      showNotice('车载电台 · ' + RADIO_STATIONS[G.radioIdx].full, 1600);
    }
    else if (b.dataset.phWeather) { setWeather(b.dataset.phWeather, true); saveNow(); }
    else if (b.dataset.phDisc) {
      if (G.ownedDiscs.has(b.dataset.phDisc)) {
        G.equippedDisc = b.dataset.phDisc;
        renderPhoneBody(); refreshHUDStatic(); saveNow();
        showNotice('已装配 · ' + (ARC_DISCS.find(d => d.id === G.equippedDisc) || {}).cn, 1800);
      }
    }
    else if (b.dataset.phPhoto) { setPhotoMode(true); }
  });

  // Interactive Shop & Penthouse Modal Delegated Actions
  $('shop-content').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    ensureAudio();
    if (b.dataset.shEspresso) {
      if (G.money < 60) { showNotice('方斯不足 (需 ₣ 60)', 1600); return; }
      G.money -= 60; G.player.hp = G.player.maxHp; G.combat.res = 100; G.combat.buffT = 120;
      audioCanClink(); renderShopContent(); refreshHUDStatic(); saveNow();
      showNotice('品尝夜航特调浓缩! 生命与终结技全满 · 120 秒移速与充能 +25%', 2600);
    } else if (b.dataset.shBuydisc) {
      const d = ARC_DISCS.find(x => x.id === b.dataset.shBuydisc);
      if (!d) return;
      if (G.money < d.price) { showNotice('方斯不足 (需 ₣ ' + d.price + ')', 1600); return; }
      G.money -= d.price; G.ownedDiscs.add(d.id); G.equippedDisc = d.id;
      audioSynergy(); renderShopContent(); refreshHUDStatic(); saveNow();
      showNotice('购置并装配 · ' + d.cn + '!', 2200);
    } else if (b.dataset.shDisc) {
      G.equippedDisc = b.dataset.shDisc;
      audioClick(); renderShopContent(); refreshHUDStatic(); saveNow();
      showNotice('已切换装配 · ' + (ARC_DISCS.find(d => d.id === G.equippedDisc) || {}).cn, 1800);
    } else if (b.dataset.shResetanom) {
      audioClick(); resetAllAnomalies();
    } else if (b.dataset.shBoss) {
      closeShop(); spawnBoss(true);
    } else if (b.dataset.shPaint !== undefined) {
      G.carPaintIdx = clamp(+b.dataset.shPaint, 0, PAINT_PRESETS.length - 1);
      const col = PAINT_PRESETS[G.carPaintIdx].c;
      for (const c of cars) if (c.owned && !c.showcase) c.color = col.slice();
      if (G.driving) G.driving.color = col.slice();
      syncShowroomCars();
      audioClick(); renderShopContent(); saveNow();
      showNotice('已换装定制车漆 · ' + PAINT_PRESETS[G.carPaintIdx].cn, 1600);
    } else if (b.dataset.shClearheat) {
      if (G.heat <= 0) { showNotice('当前没有通缉记录', 1400); return; }
      if (G.money < 150) { showNotice('方斯不足 (需 ₣ 150)', 1600); return; }
      G.money -= 150;
      G.carPaintIdx = (G.carPaintIdx + 1) % PAINT_PRESETS.length;
      const col = PAINT_PRESETS[G.carPaintIdx].c;
      for (const c of cars) if (c.owned && !c.showcase) c.color = col.slice();
      if (G.driving) G.driving.color = col.slice();
      syncShowroomCars();
      clearHeat('紧急改色完成 · 治安局与空中直升机已丢失目标!');
      audioSynergy(); renderShopContent(); saveNow();
    } else if (b.dataset.shTune) {
      const tk = b.dataset.shTune;
      const costsMap = { engine: [350, 700, 1200], drift: [300, 650, 1050], nitro: [320, 680, 1100] };
      const lv = G.tuning[tk] || 0;
      if (lv >= 3) return;
      const cost = costsMap[tk][lv];
      if (G.money < cost) { showNotice('方斯不足 (需 ₣ ' + cost + ')', 2200); return; }
      G.money -= cost; G.tuning[tk] = lv + 1;
      audioSynergy(); renderShopContent(); refreshHUDStatic(); saveNow();
      showNotice('改装完成 · Stage ' + (lv + 1) + ' 性能套件已安装!', 2200);
    } else if (b.dataset.shBuycar) {
      const k = b.dataset.shBuycar, def = VEHICLE_DEFS[k];
      if (!def) return;
      if (G.money < def.price) { showNotice('方斯不足 (需 ₣ ' + def.price + ')', 1800); return; }
      G.money -= def.price; G.ownedCars.add(k); G.defaultCar = k;
      syncShowroomCars();
      audioCollect(false); closeShop(); summonPersonalCar(k, true);
    } else if (b.dataset.shDriveout) {
      const k = b.dataset.shDriveout;
      closeShop(); summonPersonalCar(k, true);
    } else if (b.dataset.shBuypenthouse) {
      buyPenthouse();
    } else if (b.dataset.shRest) {
      G.player.hp = G.player.maxHp; G.combat.res = 100; G.combat.buffT = 180;
      clearHeat(); audioCollect(false); renderShopContent(); refreshHUDStatic(); saveNow();
      showNotice('✦ 套房深度休整完成! 全状态回满 · 180 秒超载增益生效!', 2600);
    } else if (b.dataset.shSwapshow) {
      const ownedArr = [...G.ownedCars];
      if (ownedArr.length > 0) {
        const idx = ownedArr.indexOf(G.defaultCar);
        G.defaultCar = ownedArr[(idx + 1) % ownedArr.length];
        syncShowroomCars();
        audioClick(); saveNow();
        showNotice('✦ 私人超跑展厅主位已轮换为 · ' + (VEHICLE_DEFS[G.defaultCar] || {}).cn, 2000);
      }
    } else if (b.dataset.shOpentycoon) {
      closeShop(); G.phoneTab = 'tycoon'; togglePhone(true);
    }
  });

  // Bigmap click-to-set GPS + Journal Fast Travel
  $('bigmap').addEventListener('click', e => {
    if (!lastBigMapTransform) return;
    const rect = $('bigmap').getBoundingClientRect();
    const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
    const wx = (cx - lastBigMapTransform.ox) / lastBigMapTransform.scale;
    const wz = (cy - lastBigMapTransform.oy) / lastBigMapTransform.scale;
    ensureAudio(); audioClick();
    setCustomGps(wx, wz, DISTRICTS[districtAt(wx, wz)].cn + ' 标记点');
    refreshJournal();
  });
  $('echo-list').addEventListener('click', e => {
    const tp = e.target.closest('[data-tp]');
    if (tp) {
      const [tx, tz, tl] = tp.dataset.tp.split(',');
      ensureAudio(); fastTravelTo(+tx, +tz, tl); return;
    }
    const clr = e.target.closest('[data-cleargps]');
    if (clr) { G.gpsPos = null; ensureAudio(); audioClick(); refreshHUDStatic(); refreshJournal(); return; }
    const b = e.target.closest('[data-track]'); if (!b) return;
    const id = b.dataset.track; if (G.targetId !== id) { setTarget(id); refreshJournal(); updateMapIfOpen(); }
  });

  canvas.addEventListener('wheel', e => {
    if (G.mode !== 'playing' || G.sheetOpen || G.phoneOpen) return;
    e.preventDefault();
    stepSpeed(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
  document.querySelector('.sheet-veil').addEventListener('click', () => closeSheet());
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { audioClick(); selectSheetTab(b.dataset.tab); }));

  $('s-sens').addEventListener('input', e => { G.settings.sens = +e.target.value; $('o-sens').textContent = G.settings.sens.toFixed(2) + '×'; saveSettings(); });
  $('s-speed').addEventListener('input', e => { setSpeedMult(+e.target.value, false); });
  $('s-vol').addEventListener('input', e => { G.settings.volume = +e.target.value; $('o-vol').textContent = Math.round(G.settings.volume) + '%'; updateVolume(); saveSettings(); });
  $('s-fov').addEventListener('input', e => { G.settings.fov = +e.target.value; $('o-fov').textContent = Math.round(G.settings.fov) + '°'; saveSettings(); });
  $('btn-invert').addEventListener('click', () => { G.settings.invertY = !G.settings.invertY; saveSettings(); updateSettingsUI(); audioClick(); });
  $('btn-fullscreen').addEventListener('click', () => { toggleFullscreen(); audioClick(); });
  document.querySelectorAll('#q-buttons button').forEach(b => b.addEventListener('click', () => { audioClick(); applyQualitySetting(b.dataset.q); }));
  document.addEventListener('fullscreenchange', updateSettingsUI);
  document.addEventListener('webkitfullscreenchange', updateSettingsUI);
  window.addEventListener('resize', () => {
    clearTimeout(state.resizeTimer);
    state.resizeTimer = setTimeout(() => { resizeRenderer(false); if (G.mode === 'map') drawBigMap(); }, 120);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'playing') pauseGame(); });
  window.addEventListener('beforeunload', () => { saveNow(); saveSettings(); });
  window.addEventListener('pagehide', () => { saveNow(); saveSettings(); });
  document.addEventListener('pointerdown', ensureAudio, { capture: true });
  document.addEventListener('keydown', ensureAudio, { capture: true });
}

/* ==========================================================================
   15. BOOT & MAIN LOOP
   ========================================================================== */
function setBoot(pct, msg) {
  $('boot-msg').textContent = msg;
  $('boot-fill').style.width = pct + '%';
}
function initDynamic() {
  G.showPlayer = false; G.titleT = 0; state.time = 0; state.wheelAngle = 0.4;
  initCars();
  initPeds(); initTrams(); setupAnomalies(); initBalloons();
  updateCars(0); updatePeds(0); updateTrams(0); updateGondolas();
  updateBalloons(0); updateTrafficSignals(); updateBillboardVideo(0.1); updateDestructProps(0);
  updateBeaconVisuals(); updateShardVisuals(); updateAnomalyVisuals(); updateFxBuffer(0); updateShadows();
  G.lightT = 0.3; selectLights(-8, 5);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!lastFrame) lastFrame = now;
  let dt = (now - lastFrame) / 1000; lastFrame = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(0.05, dt);
  if (G.mode === 'title' || G.mode === 'playing') simulate(dt);
  renderScene();
  if (G.mode === 'playing' || G.mode === 'paused' || G.mode === 'map' || G.mode === 'ending' || G.mode === 'shop') {
    updateHUDLive(); drawCompass(); drawMinimap();
  }
}

async function boot() {
  try {
    if (typeof installAssetFallbacks === 'function') installAssetFallbacks();
    setBoot(6, '正在调亮子午异环 3.2 夜色与霓虹');
    await nextFrame();
    loadSettings();
    initGL(); initFullscreen();
    setBoot(18, '正在构建六大街区、特技跳台与顶层超跑展厅');
    await nextFrame();
    generateWorld();
    setBoot(38, '正在装配 11 关节异能小队与 7 系定制载具');
    await nextFrame();
    initResources();
    setBoot(58, '正在调度环城空轨、异象裂隙与 120 处可破坏街具');
    await nextFrame();
    initDynamic(); initMarkers(); bindUI(); resizeRenderer(true);
    setBoot(76, '正在校准重力行走磁靴、弹刀振刀与车载电台');
    await nextFrame();
    enterTitle();
    setBoot(90, '正在启动 HDR 渲染管线与都市产业终端');
    await nextFrame();
    selectLights(-8, 5);
    lastFrame = performance.now();
    requestAnimationFrame(frame);
    await new Promise(r => setTimeout(r, 380));
    setBoot(100, '准备就绪');
    await new Promise(r => setTimeout(r, 240));
    const b = $('boot'); b.classList.add('done'); setTimeout(() => { b.style.display = 'none'; }, 850);

    window.__afterglow = {
      G, state, P, R, ECHOES, SHARD_POSITIONS, SHOPS, ANOMALY_ZONES, SQUAD_DEFS, VEHICLE_DEFS, STUNT_RAMPS,
      cars,
      rivalCars: typeof rivalCars !== 'undefined' ? rivalCars : [],
      policeUnits,
      policeOfficers: typeof policeOfficers !== 'undefined' ? policeOfficers : [],
      get prisonGateCollider() { return typeof prisonGateCollider !== 'undefined' ? prisonGateCollider : null; },
      PRISON_CFG: typeof PRISON_CFG !== 'undefined' ? PRISON_CFG : null,
      POLICE_OFFICER_CFG: typeof POLICE_OFFICER_CFG !== 'undefined' ? POLICE_OFFICER_CFG : null,
      chopper: typeof chopper !== 'undefined' ? chopper : { active: false },
      anomalies, sentinels, projectiles, fxList,
      balloons, worldHelis, helipads, peds, destructProps, grappleNodes, rooftopCaches,
      colliders, circleColliders, buildingInfos, lamps, extraLights,
      keys,
      groundHeightAt(x, z, curY) { return groundHeightAt(x, z, curY); },
      interact() { return interact(); },
      fastTravelTo(x, z) { return fastTravelTo(x, z); },
      toggleFlight(on) { return toggleFlight(on); },
      damagePrisonTransformer(amt) { return damagePrisonTransformer(amt); },
      enterTitle() { return enterTitle(); },
      enterOrExitVehicle(c) { return enterOrExitVehicle(c || null); },
      notifyNpcThreat(ox, oy, oz, tr, hr, dx, dz, ds) { return notifyNpcThreat(ox, oy, oz, tr, hr, dx, dz, ds); },
      updateWantedAndPolice(dt) { return updateWantedAndPolice(dt); },
      updatePoliceOfficersAI(dt) { return updatePoliceOfficersAI(dt); },
      updatePrisonState(dt) { return updatePrisonState(dt); },
      arrestPlayerToPrison(vol = false) { return arrestPlayerToPrison(vol); },
      doPrisonLabor(st) { return doPrisonLabor(st); },
      triggerPrisonBreak(r) { return triggerPrisonBreak(r); },
      updatePeds(dt) { return updatePeds(dt); },
      updateCars(dt) { return updateCars(dt); },
      updateBalloons(dt) { return updateBalloons(dt); },
      updateHelicopters(dt) { return updateHelicopters(dt); },
      startNew() { startRun(false); },
      continueSave() { const s = readSave(); if (s) startRun(true, s); },
      switchHero(id) { switchHero(id); },
      summonCar(type, mount = true) { summonPersonalCar(type || G.defaultCar, mount); },
      attack() { performBasicAttack(); },
      skill() { performSkill(); },
      ult() { G.combat.res = 100; performUltimate(); },
      parry() { return performParry(); },
      grapple() { return fireGrapple(); },
      toggleWallRun() { return toggleWallRun(); },
      boardTram() { return boardOrExitTram(true); },
      boardBalloon(b) { return boardOrExitBalloon(b || null); },
      boardGondola() { return boardOrExitGondola(); },
      pilotHeli(h) { return enterOrExitHelicopter(h || null); },
      interactNpc(ped) { return interactWithNpc(ped); },
      damageBuilding(x, y, z, amt = 40) { damageBuildingFacade(x, y, z, amt); },
      openShop(id) { openShop(id); },
      togglePhone(on) { togglePhone(on); },
      setWeather(id) { setWeather(id, true); },
      startRace() { startStreetRace(); },
      startCourier() { startCourierJob(); },
      spawnBoss(tp = false) { return spawnBoss(tp); },
      buyBusiness(id) { return buyBusiness(id); },
      buyPenthouse() { return buyPenthouse(); },
      raiseHeat(n = 2) { raiseHeat(n, '测试通缉'); },
      clearHeat() { clearHeat('通缉已清除'); },
      teleport(x, z, y = 0) { fastTravelTo(x, z); G.player.y = y; },
      setFly(on) { toggleFlight(!!on); },
      setSpeed(mult) { setSpeedMult(mult, true); },
      giveEcho(id) { return collectEchoById(id); },
      openMap() { openMap('playing'); },
      info() {
        return {
          mode: G.mode, hero: G.activeHero, driving: G.driving ? G.driving.type : null,
          ridingTram: !!G.ridingTram, ridingBalloon: !!(G.ridingBalloon), ridingGondola: !!(G.ridingGondola),
          pilotingHeli: !!(G.pilotingHeli), wallRunning: !!G.player.wallRunning,
          money: G.money, incomePerMin: calcIncomePerMin(), penthouseOwned: G.penthouseOwned,
          heat: G.heat, buildingDamage: Math.round(G.buildingDamage || 0),
          chopperActive: typeof chopper !== 'undefined' ? !!chopper.active : false,
          worldHelisCount: typeof worldHelis !== 'undefined' ? worldHelis.length : 0,
          weather: G.weather, domainAmt: +(state.domainAmt || 0).toFixed(2), radio: G.radioIdx,
          comboRank: G.combat.comboRank, comboHits: G.combat.comboHits,
          quality: G.qualityName, profile: G.profile.name, worldTris: R.worldTris,
          buildings: R.buildings.count, colliders: colliders.length,
          echoes: G.echoes.size, shards: G.shards.size, rooftops: G.rooftops.size,
          stuntsDone: G.stuntsDone.size, anomaliesCleared: G.clearedAnoms.size, bossCleared: G.bossCleared,
          sentinelsAlive: sentinels.length, carsCount: cars.length,
          balloonsCount: typeof balloons !== 'undefined' ? balloons.length : 0,
          rivalCarsCount: typeof rivalCars !== 'undefined' ? rivalCars.length : 0,
          gpu: glDebugInfo, samples, errors: window.__errors
        };
      }
    };
  } catch (err) {
    console.error(err);
    window.__errors.push(String(err && err.stack || err));
    const el = $('fatal');
    el.textContent = '启动失败\n' + (err && err.stack ? err.stack : String(err)) + '\n\nGPU: ' + (glDebugInfo || 'unknown');
    el.classList.add('on');
    $('boot-msg').textContent = '启动失败';
  }
}
boot();
})();
</script>
</body>
</html>
