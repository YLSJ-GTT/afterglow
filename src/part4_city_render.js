/* ==========================================================================
   4.5 SIGN ATLAS, MEGA LED BILLBOARDS & NEO-TOKYO WORLD GENERATION
   ========================================================================== */
const SIGN_ATLAS = { W: 1024, H: 1024, Hcols: 4, Hrows: 5, Hw: 256, Hh: 128, Vcols: 8, VrowY: 768, Vw: 128, Vh: 256 };

function signCellRect(i, vertical) {
  const a = SIGN_ATLAS;
  if (vertical) {
    const x = (i % a.Vcols) * a.Vw, y = a.VrowY;
    return [(x + 3) / a.W, (y + 3) / a.H, (x + a.Vw - 3) / a.W, (y + a.Vh - 3) / a.H];
  }
  const x = (i % a.Hcols) * a.Hw, y = Math.floor(i / a.Hcols) * a.Hh;
  return [(x + 4) / a.W, (y + 4) / a.H, (x + a.Hw - 4) / a.W, (y + a.Hh - 4) / a.H];
}

function buildSignAtlasCanvas() {
  const cv = document.createElement('canvas'); cv.width = SIGN_ATLAS.W; cv.height = SIGN_ATLAS.H;
  const x = cv.getContext('2d');
  x.clearRect(0, 0, cv.width, cv.height);
  const paint = (text, x0, y0, w, h, vertical) => {
    x.save();
    x.beginPath(); x.rect(x0 + 2, y0 + 2, w - 4, h - 4); x.clip();
    const pad = 11, rad = 8;
    const strokeRounded = (rx, ry, rw, rh, r) => {
      x.beginPath();
      x.moveTo(rx + r, ry); x.arcTo(rx + rw, ry, rx + rw, ry + rh, r);
      x.arcTo(rx + rw, ry + rh, rx, ry + rh, r); x.arcTo(rx, ry + rh, rx, ry, r);
      x.arcTo(rx, ry, rx + rw, ry, r); x.closePath(); x.stroke();
    };
    x.shadowColor = 'rgba(255,255,255,0.95)'; x.shadowBlur = 14;
    x.strokeStyle = 'rgba(255,255,255,0.72)'; x.lineWidth = 4.2;
    strokeRounded(x0 + pad, y0 + pad, w - pad * 2, h - pad * 2, rad);
    x.shadowBlur = 3;
    x.strokeStyle = '#ffffff'; x.lineWidth = 2.0;
    strokeRounded(x0 + pad, y0 + pad, w - pad * 2, h - pad * 2, rad);

    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (vertical) {
      const chars = [...text];
      const size = Math.min(w * 0.58, (h - 42) / (chars.length + 0.25));
      x.font = `700 ${size}px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif`;
      const step = size * 1.08;
      const yStart = y0 + h / 2 - (chars.length - 1) * step / 2;
      for (let pass = 0; pass < 3; pass++) {
        x.shadowColor = 'rgba(255,255,255,1)'; x.shadowBlur = pass === 0 ? 16 : pass === 1 ? 6 : 1.5;
        x.fillStyle = pass === 2 ? '#ffffff' : 'rgba(255,255,255,.78)';
        chars.forEach((ch, i) => x.fillText(ch, x0 + w / 2, yStart + i * step + 1));
      }
    } else {
      let size = h * 0.52;
      const font = px => `700 ${px}px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif`;
      x.font = font(size);
      while (size > 20 && x.measureText(text).width > w - 52) { size -= 2; x.font = font(size); }
      if (/^[A-Z0-9 24H]+$/.test(text)) {
        const fontL = px => `700 ${px}px "Bahnschrift","Impact","Arial Narrow",sans-serif`;
        x.font = fontL(size * 1.12);
        while (size > 16 && x.measureText(text).width > w - 44) { size -= 2; x.font = fontL(size * 1.12); }
      }
      for (let pass = 0; pass < 3; pass++) {
        x.shadowColor = 'rgba(255,255,255,1)'; x.shadowBlur = pass === 0 ? 16 : pass === 1 ? 6 : 1.5;
        x.fillStyle = pass === 2 ? '#ffffff' : 'rgba(255,255,255,.78)';
        x.fillText(text, x0 + w / 2, y0 + h / 2 + 2);
      }
    }
    x.restore();
  };
  SIGN_H.forEach((t, i) => paint(t, (i % SIGN_ATLAS.Hcols) * SIGN_ATLAS.Hw, Math.floor(i / SIGN_ATLAS.Hcols) * SIGN_ATLAS.Hh, SIGN_ATLAS.Hw, SIGN_ATLAS.Hh, false));
  SIGN_V.forEach((t, i) => paint(t, (i % SIGN_ATLAS.Vcols) * SIGN_ATLAS.Vw, SIGN_ATLAS.VrowY, SIGN_ATLAS.Vw, SIGN_ATLAS.Vh, true));
  return cv;
}

const signBatch = { pos: [], uv: [], col: [] };
const billboardBatch = { pos: [], uv: [], col: [] };

function addSignQuad(center, right, up, w, h, rect, color, targetBatch = signBatch) {
  const [u0, v0, u1, v1] = rect;
  const hw = w / 2, hh = h / 2;
  const c = [
    [center[0] - right[0] * hw - up[0] * hh, center[1] - right[1] * hw - up[1] * hh, center[2] - right[2] * hw - up[2] * hh, u0, v1],
    [center[0] + right[0] * hw - up[0] * hh, center[1] + right[1] * hw - up[1] * hh, center[2] + right[2] * hw - up[2] * hh, u1, v1],
    [center[0] + right[0] * hw + up[0] * hh, center[1] + right[1] * hw + up[1] * hh, center[2] + right[2] * hw + up[2] * hh, u1, v0],
    [center[0] - right[0] * hw + up[0] * hh, center[1] - right[1] * hw + up[1] * hh, center[2] - right[2] * hw + up[2] * hh, u0, v0]
  ];
  for (const idx of [0, 1, 2, 0, 2, 3]) {
    targetBatch.pos.push(c[idx][0], c[idx][1], c[idx][2]);
    targetBatch.uv.push(c[idx][3], c[idx][4]);
    targetBatch.col.push(color[0], color[1], color[2]);
  }
}

let billboardLiveCanvas = null;
let billboardLiveCtx = null;
let billboardVidAcc = 0;
let billboardVidReady = false;

function paintBillboardFallbackMotion(x, x0, y0, w, h, mode, t) {
  const g = x.createLinearGradient(x0, y0, x0 + w, y0 + h);
  if (mode === 0) {
    g.addColorStop(0, '#09112b'); g.addColorStop(0.5, '#241242'); g.addColorStop(1, '#4c1836');
  } else {
    g.addColorStop(0, '#0c0d24'); g.addColorStop(0.5, '#1e193d'); g.addColorStop(1, '#10344c');
  }
  x.fillStyle = g;
  x.fillRect(x0, y0, w, h);

  // Scrolling neon synthwave perspective grid
  x.save();
  x.strokeStyle = mode === 0 ? 'rgba(92, 224, 255, 0.32)' : 'rgba(255, 178, 96, 0.32)';
  x.lineWidth = 2;
  const horizon = y0 + h * 0.56;
  const scroll = (t * 48) % 36;
  for (let i = 0; i < 8; i++) {
    const yy = horizon + Math.pow((i * 36 + scroll) / 288, 1.55) * (h * 0.44);
    x.beginPath(); x.moveTo(x0, yy); x.lineTo(x0 + w, yy); x.stroke();
  }
  for (let i = -5; i <= 5; i++) {
    x.beginPath();
    x.moveTo(x0 + w * 0.5 + i * 26, horizon);
    x.lineTo(x0 + w * 0.5 + i * 110, y0 + h);
    x.stroke();
  }
  // Pulsing cyber radar / speed rings
  const cx = x0 + w * (mode === 0 ? 0.68 : 0.34), cy = y0 + h * 0.38;
  for (let i = 0; i < 5; i++) {
    const r = ((t * 36 + i * 28) % 140) + 18;
    x.strokeStyle = mode === 0 ? `rgba(255, 88, 182, ${(1 - r / 160) * 0.65})` : `rgba(104, 236, 255, ${(1 - r / 160) * 0.65})`;
    x.lineWidth = 3;
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke();
  }
  // Sweeping cyber accent beam
  const bx = x0 + ((t * 110 + mode * 210) % (w + 180)) - 90;
  const bg = x.createLinearGradient(bx - 60, y0, bx + 60, y0);
  bg.addColorStop(0, 'rgba(255,255,255,0)');
  bg.addColorStop(0.5, mode === 0 ? 'rgba(121,226,255,0.16)' : 'rgba(255,180,105,0.16)');
  bg.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = bg;
  x.fillRect(bx - 60, y0, 120, h);
  x.restore();
}

function paintBillboardOverlay(x, x0, y0, w, h, mode, t, alertMode, alertText) {
  x.save();
  x.beginPath(); x.rect(x0, y0, w, h); x.clip();

  // Top broadcast status bar
  x.fillStyle = 'rgba(7, 10, 22, 0.76)';
  x.fillRect(x0, y0, w, 46);
  const pulse = 0.55 + 0.45 * Math.sin(t * 7.5);
  x.fillStyle = `rgba(255, 48, 72, ${pulse.toFixed(2)})`;
  x.beginPath(); x.arc(x0 + 26, y0 + 23, 7, 0, TAU); x.fill();
  x.fillStyle = '#ffffff';
  x.font = '800 17px "Bahnschrift",sans-serif';
  x.fillText('LIVE', x0 + 40, y0 + 29);
  x.fillStyle = mode === 0 ? '#79e2ff' : '#ffb469';
  x.fillText(mode === 0 ? 'CH-01 // NEO-TOKYO DRIFT GP' : 'CH-02 // MERIDIAN AFTERGLOW FM', x0 + 92, y0 + 29);

  // District clock on top right
  const baseMin = (19 * 60 + 48 + Math.floor(t * 0.5)) % (24 * 60);
  const clk = pad2(Math.floor(baseMin / 60)) + ':' + pad2(baseMin % 60) + ':' + pad2(Math.floor(t) % 60);
  x.fillStyle = '#dbe7ff';
  x.font = '700 16px "Bahnschrift",monospace';
  x.textAlign = 'right';
  x.fillText(clk, x0 + w - 18, y0 + 29);
  x.textAlign = 'left';

  // Bottom broadcast scrim + dancing FM audio equalizer bars
  const sc = x.createLinearGradient(x0, y0 + h * 0.62, x0, y0 + h);
  sc.addColorStop(0, 'rgba(7,9,18,0)'); sc.addColorStop(1, 'rgba(7,9,18,0.88)');
  x.fillStyle = sc; x.fillRect(x0, y0 + h * 0.62, w, h * 0.38);

  const eqN = 14, eqBaseY = y0 + h - 18;
  for (let i = 0; i < eqN; i++) {
    const lv = 0.25 + 0.75 * Math.abs(Math.sin(t * (4.4 + i * 0.63) + mode * 2.1 + i * 0.9));
    const bh = Math.round(8 + lv * 34);
    x.fillStyle = mode === 0 ? (i % 2 === 0 ? '#79e2ff' : '#ff66c4') : (i % 2 === 0 ? '#ffb469' : '#68ecff');
    x.fillRect(x0 + w - 16 - (eqN - i) * 10, eqBaseY - bh, 6, bh);
  }

  x.fillStyle = mode === 0 ? '#79e2ff' : '#ffb469';
  x.font = '800 16px "Bahnschrift",sans-serif';
  x.fillText(mode === 0 ? 'XINYUE AUTO // OVERDRIVE LIVE' : 'EBON AFTERGLOW // ANOMALY RADIO', x0 + 20, y0 + h - 54);
  x.fillStyle = '#f6efe4';
  x.font = '900 30px "Microsoft YaHei","PingFang SC",sans-serif';
  x.fillText(mode === 0 ? '新越车行 · 街头超载竞速' : '余晖堂 · 子午异环电台', x0 + 18, y0 + h - 18);

  // Emergency breaking news ticker during High Heat (>= 2) or active Boss Colossus
  if (alertMode) {
    const flash = Math.sin(t * 11.0) > 0;
    x.fillStyle = flash ? 'rgba(218, 28, 42, 0.94)' : 'rgba(225, 118, 18, 0.94)';
    x.fillRect(x0, y0 + 46, w, 38);
    x.fillStyle = '#12080c';
    x.fillRect(x0 + 8, y0 + 52, 108, 26);
    x.fillStyle = flash ? '#ffdf5e' : '#ffffff';
    x.font = '900 16px "Bahnschrift",sans-serif';
    x.fillText('BREAKING //', x0 + 14, y0 + 71);
    x.save();
    x.beginPath(); x.rect(x0 + 122, y0 + 46, w - 130, 38); x.clip();
    x.fillStyle = '#ffffff';
    x.font = '900 20px "Microsoft YaHei","PingFang SC",sans-serif';
    const scrollX = ((t * 145) % 860);
    x.fillText(alertText, x0 + w - scrollX, y0 + 72);
    x.fillText(alertText, x0 + w - scrollX + 860, y0 + 72);
    x.restore();
  }

  // Outer glowing LED frame border
  x.strokeStyle = alertMode ? (Math.sin(t * 11.0) > 0 ? '#ff3a4e' : '#ffaa2b') : (mode === 0 ? '#79e2ff' : '#ffb469');
  x.lineWidth = 4;
  x.strokeRect(x0 + 4, y0 + 4, w - 8, h - 8);
  x.restore();
}

function buildBillboardAtlasCanvas() {
  if (!billboardLiveCanvas) {
    billboardLiveCanvas = document.createElement('canvas');
    billboardLiveCanvas.width = 1024;
    billboardLiveCanvas.height = 512;
    billboardLiveCtx = billboardLiveCanvas.getContext('2d');
  }
  const x = billboardLiveCtx;
  paintBillboardFallbackMotion(x, 0, 0, 512, 512, 0, 0);
  paintBillboardOverlay(x, 0, 0, 512, 512, 0, 0, false, '');
  paintBillboardFallbackMotion(x, 512, 0, 512, 512, 1, 0);
  paintBillboardOverlay(x, 512, 0, 512, 512, 1, 0, false, '');
  return billboardLiveCanvas;
}

function updateBillboardVideo(dt) {
  if (!gl || !R.billboardTex) return;
  billboardVidAcc += (dt || 0);
  if (billboardVidReady && billboardVidAcc < 0.05) return;
  billboardVidAcc = 0;
  billboardVidReady = true;

  if (!billboardLiveCanvas) buildBillboardAtlasCanvas();
  const x = billboardLiveCtx;
  const t = state.time || 0;
  const vids = (typeof window !== 'undefined' && window.__ledVideos) ? window.__ledVideos : null;
  const bossAlive = typeof sentinels !== 'undefined' && sentinels.some(s => s.archetype === 'boss' && s.hp > 0);
  const highHeat = typeof G !== 'undefined' && G.heat >= 2;
  const alertMode = bossAlive || highHeat;
  const alertText = bossAlive
    ? '永夜异象警报 // ECLIPSE COLOSSUS 降临子午港湾 · 全城进入紧急戒备   '
    : `治安局全城通缉警报 // WANTED LV.${typeof G !== 'undefined' ? G.heat : 2} · 拦截特勤已出动   `;

  for (let mode = 0; mode < 2; mode++) {
    const x0 = mode * 512;
    let drewVideo = false;
    const v = vids && vids[mode];
    if (v && v.readyState >= 2) {
      try {
        if (v.paused && typeof v.play === 'function') v.play().catch(() => {});
        x.drawImage(v, x0, 0, 512, 512);
        drewVideo = true;
      } catch (err) { drewVideo = false; }
    }
    if (!drewVideo) paintBillboardFallbackMotion(x, x0, 0, 512, 512, mode, t);
    paintBillboardOverlay(x, x0, 0, 512, 512, mode, t, alertMode, alertText);
  }

  try {
    gl.bindTexture(gl.TEXTURE_2D, R.billboardTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, billboardLiveCanvas);
  } catch (err) {}
}

/* ==========================================================================
   5. CITY GENERATION — 3D VERTICAL METROPOLIS, SKYBRIDGES, RAMPS & PENTHOUSE
   ========================================================================== */
const worldRng = mulberry32(0xAF7E2026);
const roofRng = mulberry32(0x51A7C0DE);
const signRng = mulberry32(0x5EEDC0DE);
const treeRng = mulberry32(0x7EE5C0DE);
const carRng = mulberry32(0xCA45AF00);
const pedRng = mulberry32(0x9ED5A110);

const buildingInstances = [];
const buildingInfos = [];
const colliders = [];
let prisonGateCollider = null;
const circleColliders = [];
const elevatedDecks = [];
const lamps = [];
const extraLights = [];
const haloInstances = [];
const lampInstances = [];
const treeInstances = [];
const reserved = [];
const vendingMachines = [];
const shopNpcs = [];
const grappleNodes = [];
const rooftopCaches = [];
const destructProps = [];
const trafficBulbSlots = [];
const balloons = [];
const helipads = [];
const worldHelis = [];
const waterDiscs = [];
const extraTrees = [];
const landmarks = {};

const worldMB = new MB();
const wheelMB = new MB();

const PAL = {};
for (const k of DISTRICT_KEYS) PAL[k] = (DISTRICT_PALETTES[k] || []).map(hex);
const TYPE_STYLE = [1, -1, 3, 0, 2, 4];
const TYPE_LIT = [.27, 0, .22, .30, .33, .20];

// 4-Turntable Meridian Penthouse Supercar Showroom Plaza slots overlooking the harbour
const PENTHOUSE_TURNTABLES = [
  { x: -20.4, z: 189.6, y: 0.36 },
  { x: -14.8, z: 189.6, y: 0.36 },
  { x: -9.2,  z: 189.6, y: 0.36 },
  { x: -3.6,  z: 189.6, y: 0.36 }
];

/* ---- Safe MB geometry helpers compatible with rebuilt part3 MB ---- */
function mbTri(mb, a, b, c, color, emit) {
  if (typeof mb.addTri === 'function') mb.addTri(a, b, c, color, emit || [0, 0, 0]);
  else if (typeof mb.tri === 'function') mb.tri(a, b, c, color, emit || [0, 0, 0]);
}
function mbArch(mb, cx, y0, cz, span, springH, archR, depth, thick, segs, color, emit = [0, 0, 0], ry = 0) {
  const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
  const xf = (lx, ly, lz) => [cx + lx * cs + lz * sn, y0 + ly, cz - lx * sn + lz * cs];
  const rIn = span * 0.5, rOut = rIn + thick, hd = depth * 0.5;
  const rings = [];
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (i / segs) * Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a);
    rings.push([
      xf(ca * rIn, springH + sa * archR, -hd),
      xf(ca * rOut, springH + sa * (archR + thick), -hd),
      xf(ca * rOut, springH + sa * (archR + thick), hd),
      xf(ca * rIn, springH + sa * archR, hd)
    ]);
  }
  mb.addLoft(rings, color, emit, true, true, true);
}
function mbPyramid(mb, cx, by, cz, half, height, color, emit = [0, 0, 0]) {
  mb.addFrustum(cx, by, cz, half * 2, half * 2, 0.08, 0.08, height, color, emit);
}
function mbBlob(mb, cx, cy, cz, rx, ry, rz, color, emit = [0, 0, 0]) {
  mb.addSphere(cx, cy, cz, rx, ry, rz, 10, 6, color, emit);
}
function mbDiscY(mb, cx, y, cz, r, segs, color, emit = [0, 0, 0]) {
  mb.addCylinder(cx, y - 0.02, cz, r, r, 0.04, segs, color, emit);
}

function cityDistrictAt(x, z) {
  if (z > 192) return 'harbor';
  const c = clamp(Math.floor((x + 186) / 62), 0, 5);
  const r = clamp(Math.floor((z + 186) / 62), 0, 5);
  return TYPE_DIST[BLOCK_ROWS[r][c]] || 'core';
}

function addHalo(x, y, z, color, radius, height = 0, mode = 0) {
  haloInstances.push({ p: [x, y, z], c: color, param: [radius, height, mode] });
}
function reserve(x, z, r) { reserved.push({ x, z, r }); }
function hitsReserved(x, z, margin = 0) {
  for (const c of reserved) {
    const dx = x - c.x, dz = z - c.z;
    if (dx * dx + dz * dz < (c.r + margin) * (c.r + margin)) return true;
  }
  return false;
}
function addCollider(cx, cz, w, d, h, climbable = false) {
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h, climbable });
}
function addDeck(cx, cz, w, d, y, label = '') {
  elevatedDecks.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, y, label });
}

function addBuilding(cx, cz, w, d, h, style, color, seed, opt = {}) {
  const litBase = opt.lit !== undefined ? opt.lit : (TYPE_LIT[style] !== undefined ? TYPE_LIT[style] : .3);
  const lit = clamp(litBase + rr(worldRng, -.05, .06), .08, .6);
  let sections;
  if (style === 0 && h > 72 && opt.setback !== false) {
    const h1 = Math.round(h * rr(worldRng, .48, .58));
    const h2 = Math.round(h * rr(worldRng, .24, .30));
    const w1 = w * rr(worldRng, .78, .86), d1 = d * rr(worldRng, .78, .86);
    const w2 = w1 * rr(worldRng, .72, .82), d2 = d1 * rr(worldRng, .72, .82);
    sections = [
      { y: 0, w, d, h: h1, up: 0 },
      { y: h1, w: w1, d: d1, h: h2, up: 1 },
      { y: h1 + h2, w: w2, d: d2, h: h - h1 - h2, up: 1 }
    ];
  } else if (style === 0 && h > 44 && opt.setback !== false) {
    const h1 = Math.round(h * rr(worldRng, .60, .72));
    sections = [
      { y: 0, w, d, h: h1, up: 0 },
      { y: h1, w: w * rr(worldRng, .74, .84), d: d * rr(worldRng, .74, .84), h: h - h1, up: 1 }
    ];
  } else if (style === 1 && h > 20.5 && opt.setback !== false) {
    const h1 = Math.round(h * .78);
    sections = [
      { y: 0, w, d, h: h1, up: 0 },
      { y: h1, w: w * rr(worldRng, .74, .84), d: d * rr(worldRng, .74, .84), h: h - h1, up: 1 }
    ];
  } else {
    sections = [{ y: 0, w, d, h, up: 0 }];
  }
  for (const s of sections) buildingInstances.push({ p: [cx, s.y, cz], s: [s.w, s.h, s.d], c: color, m: [seed, style, lit, s.up] });
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h, climbable: true });
  const info = {
    cx, cz, w, d, h, style, color, seed, lit, sections,
    ox: opt.ox !== undefined ? opt.ox : Math.sign(cx - (opt.blockCx !== undefined ? opt.blockCx : cx)),
    oz: opt.oz !== undefined ? opt.oz : Math.sign(cz - (opt.blockCz !== undefined ? opt.blockCz : cz)),
    blockCx: opt.blockCx !== undefined ? opt.blockCx : cx,
    blockCz: opt.blockCz !== undefined ? opt.blockCz : cz,
    landmark: !!opt.landmark,
    showcase: !!opt.showcase
  };
  buildingInfos.push(info);
  return info;
}

function cornerHouse(cx, cz, sx, sz, w, d, h, style, color, opt = {}) {
  return addBuilding(cx + sx * 14, cz + sz * 14, w, d, h, style, color, rr(worldRng, 1, 180), Object.assign({ blockCx: cx, blockCz: cz, ox: sx, oz: sz }, opt));
}

function addPlaza(cx, cz, size, color) {
  worldMB.addBox(cx, 0.018, cz, size, 0.036, size, color);
  worldMB.addBox(cx, 0.04, cz, size * 0.78, 0.006, size * 0.78, color.map(v => v * 1.16));
  worldMB.addBox(cx, 0.045, cz, size * 0.78 - 0.6, 0.006, 0.14, color.map(v => v * 0.56));
  worldMB.addBox(cx, 0.045, cz, 0.14, 0.006, size * 0.78 - 0.6, color.map(v => v * 0.56));
  for (const t of [-size * 0.2, size * 0.2]) {
    worldMB.addBox(cx + t, 0.041, cz, 0.055, 0.004, size * 0.76, color.map(v => v * 0.72));
    worldMB.addBox(cx, 0.041, cz + t, size * 0.76, 0.004, 0.055, color.map(v => v * 0.72));
  }
}

function addBench(x, z, rotY = 0, color) {
  const c = color || C.wood;
  const cs = Math.cos(rotY), sn = Math.sin(rotY);
  const iron = [.13, .15, .19];
  const pt = (lx, ly, lz) => [x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs];
  worldMB.addBevelBox(x, 0.46, z, 1.98, 0.068, 0.21, 0.016, c, [0, 0, 0], rotY);
  worldMB.addBevelBox(x - sn * 0.17, 0.47, z - cs * 0.17, 1.98, 0.068, 0.18, 0.016, c.map(v => v * 0.92), [0, 0, 0], rotY);
  worldMB.addBevelBox(x + sn * 0.22, 0.72, z + cs * 0.22, 1.98, 0.145, 0.065, 0.015, C.woodDark, [0, 0, 0], rotY);
  worldMB.addBevelBox(x + sn * 0.27, 0.92, z + cs * 0.27, 1.98, 0.145, 0.065, 0.015, c, [0, 0, 0], rotY);
  worldMB.addTube(pt(-0.80, 0.22, 0.02), pt(0.80, 0.22, 0.02), 0.022, 0.022, 5, iron);
  for (const s of [-0.80, 0.80]) {
    worldMB.addTube(pt(s, 0.0, -0.22), pt(s, 0.46, -0.18), 0.036, 0.030, 6, iron);
    worldMB.addTube(pt(s, 0.0, 0.22), pt(s, 0.46, 0.18), 0.036, 0.030, 6, iron);
    worldMB.addTube(pt(s, 0.46, 0.18), pt(s, 0.96, 0.29), 0.030, 0.026, 6, iron);
    worldMB.addTube(pt(s, 0.46, -0.22), pt(s, 0.65, -0.14), 0.026, 0.024, 6, iron);
    worldMB.addTube(pt(s, 0.65, -0.14), pt(s, 0.66, 0.23), 0.026, 0.024, 6, iron);
  }
  const hx = Math.abs(cs) * 0.95 + Math.abs(sn) * 0.3, hz = Math.abs(sn) * 0.95 + Math.abs(cs) * 0.3;
  colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, h: 1.0, climbable: false });
}

function addStall(x, z, accent) {
  const cream = [.90, .84, .70];
  worldMB.addBox(x, 0.50, z, 2.34, 1.00, 1.32, C.woodDark);
  worldMB.addBox(x, 1.06, z, 2.52, 0.12, 1.48, C.wood);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    worldMB.addCylinder(x + sx * 1.06, 1.08, z + sz * 0.56, 0.048, 0.044, 1.28, 7, C.woodDark);
  }
  for (let i = 0; i < 5; i++) {
    const col = i % 2 ? cream : accent;
    worldMB.addBox(x - 1.0 + i * 0.50, 2.38, z, 0.50, 0.09, 1.72, col);
    worldMB.addBox(x - 1.0 + i * 0.50, 2.24, z - 0.82, 0.50, 0.22, 0.055, col);
  }
  for (const sx of [-0.55, 0.55]) {
    worldMB.addTube([x + sx, 2.34, z - 0.48], [x + sx, 2.08, z - 0.48], 0.015, 0.015, 5, [.1, .1, .1]);
    worldMB.addSphere(x + sx, 1.98, z - 0.48, 0.13, 0.15, 0.13, 8, 6, [1.0, .82, .52], [1.45, .86, .38]);
  }
  addHalo(x, 2.0, z - 0.48, [1.0, .64, .32], 1.6, 0, 0);
  const goods = [[.92, .36, .30], [.90, .64, .26], [.34, .72, .44], [.88, .82, .74], [.84, .44, .64]];
  for (let i = 0; i < 6; i++) {
    const gx = x - 0.86 + (i % 3) * 0.62, gz = z + (i > 2 ? 0.26 : -0.24);
    worldMB.addCylinder(gx, 1.12, gz, 0.14, 0.18, 0.20, 8, [.56, .36, .24]);
    worldMB.addSphere(gx, 1.38, gz, 0.20, 0.14, 0.20, 7, 5, goods[i % goods.length]);
  }
  addCollider(x, z, 2.45, 1.45, 2.3, false);
}

function addCrate(x, z, y0, w, h, d, color, collide = true, rot = 0) {
  worldMB.addBox(x, y0 + h / 2, z, w, h, d, color, [0, 0, 0], rot);
  const edge = color.map(v => v * 0.62);
  worldMB.addBox(x, y0 + h - 0.06, z, w + 0.04, 0.12, d + 0.04, edge, [0, 0, 0], rot);
  if (collide) addCollider(x, z, Math.max(w, 0.8), Math.max(d, 0.8), h, false);
}

function generateRegularBlock(r, c, type) {
  const cx = CENTERS[c], cz = CENTERS[r];
  const corners = shuffled(worldRng, [[-1, -1], [1, -1], [-1, 1], [1, 1]]);
  let count;
  if (type === 3) count = worldRng() < .5 ? 2 : 3;
  else if (type === 0) count = worldRng() < .45 ? 3 : 4;
  else if (type === 4) count = worldRng() < .5 ? 3 : 4;
  else count = 3;
  const style = TYPE_STYLE[type], dist = TYPE_DIST[type];
  for (let i = 0; i < count; i++) {
    const [sx, sz] = corners[i];
    let w, d, h;
    if (type === 3) {
      w = rr(worldRng, 13.0, 16.4); d = rr(worldRng, 13.0, 16.4);
      h = i === 0 ? rr(worldRng, 76, 124) : rr(worldRng, 44, 84);
    } else if (type === 0) {
      w = rr(worldRng, 10.0, 14.6); d = rr(worldRng, 10.0, 14.6); h = rr(worldRng, 12, 22);
    } else if (type === 2) {
      w = rr(worldRng, 10.5, 14.6); d = rr(worldRng, 10.5, 14.6); h = rr(worldRng, 10, 21);
    } else if (type === 4) {
      w = rr(worldRng, 11.5, 16.2); d = rr(worldRng, 11.5, 16.2); h = rr(worldRng, 8, 15);
    } else {
      w = rr(worldRng, 11.0, 15.4); d = rr(worldRng, 11.0, 15.4); h = rr(worldRng, 11, 19);
    }
    addBuilding(cx + sx * 11, cz + sz * 11, w, d, h, style, pick(worldRng, PAL[dist]), rr(worldRng, 1, 180), { blockCx: cx, blockCz: cz, ox: sx, oz: sz });
  }
}

/* ---- six landmark blocks ---- */
function makeClockPlaza(r, c) {
  const cx = CENTERS[c], cz = CENTERS[r];
  addPlaza(cx, cz, 19, [.275, .24, .225]);
  cornerHouse(cx, cz, -1, -1, 11, 11, rr(worldRng, 13, 17), 1, pick(worldRng, PAL.old));
  cornerHouse(cx, cz, -1, 1, 11, 11, rr(worldRng, 13, 16), 1, pick(worldRng, PAL.old));
  cornerHouse(cx, cz, 1, 1, 11, 11, rr(worldRng, 14, 18), 1, pick(worldRng, PAL.old));
  const tx = cx + 14, tz = cz - 14;
  const tint = hex('#7d5b4c'), stone = [.34, .29, .26], brass = [.74, .58, .32], patina = [.14, .25, .26];
  landmarks.clockInfo = addBuilding(tx, tz, 8, 8, 34, 5, tint, 77, { blockCx: cx, blockCz: cz, ox: 1, oz: -1, setback: false, landmark: true, lit: .16 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    worldMB.addBevelBox(tx + sx * 4.08, 17, tz + sz * 4.08, 0.78, 34, 0.78, 0.12, stone);
    worldMB.addBevelBox(tx + sx * 4.12, 1.1, tz + sz * 4.12, 0.96, 2.2, 0.96, 0.14, [.28, .25, .23]);
  }
  worldMB.addBevelBox(tx, 22.8, tz, 9.2, 0.58, 9.2, 0.12, stone);
  worldMB.addBevelBox(tx, 33.8, tz, 9.9, 0.76, 9.9, 0.14, [.20, .17, .16]);
  worldMB.addBevelBox(tx, 34.55, tz, 9.0, 0.36, 9.0, 0.08, stone);
  mbArch(worldMB, tx, 31.2, tz + 4.12, 3.6, 0.0, 1.8, 0.44, 0.38, 10, stone, [0, 0, 0], 0);
  mbArch(worldMB, tx, 31.2, tz - 4.12, 3.6, 0.0, 1.8, 0.44, 0.38, 10, stone, [0, 0, 0], 0);
  mbArch(worldMB, tx + 4.12, 31.2, tz, 3.6, 0.0, 1.8, 0.44, 0.38, 10, stone, [0, 0, 0], Math.PI / 2);
  mbArch(worldMB, tx - 4.12, 31.2, tz, 3.6, 0.0, 1.8, 0.44, 0.38, 10, stone, [0, 0, 0], Math.PI / 2);
  worldMB.addFrustum(tx, 34.7, tz, 8.4, 8.4, 5.8, 5.8, 1.8, patina);
  mbPyramid(worldMB, tx, 36.4, tz, 3.8, 7.2, patina);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    worldMB.addTube([tx + sx * 3.8, 36.4, tz + sz * 3.8], [tx, 43.6, tz], 0.12, 0.05, 6, brass);
  }
  worldMB.addLathe(tx, 43.4, tz, [[0.22, 0.0], [0.14, 0.4], [0.10, 1.2], [0.04, 1.75]], 10, brass);
  worldMB.addSphere(tx, 45.2, tz, 0.30, 0.30, 0.30, 12, 8, C.warmEmit, [1.72, 1.08, .48]);
  addHalo(tx, 45.2, tz, [1.0, .68, .36], 3.4, 0, 0);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const fx = tx + nx * 4.08, fz = tz + nz * 4.08;
    const pA = [fx, 27.6, fz], pB = [fx + nx * 0.18, 27.6, fz + nz * 0.18];
    worldMB.addTube(pA, pB, 1.72, 1.72, 24, [.96, .89, .74], [1.22, .86, .42]);
    worldMB.addTorus(fx + nx * 0.14, 27.6, fz + nz * 0.14, 1.76, 0.15, 24, 7, nx !== 0 ? 'x' : 'z', brass);
    const cxH = fx + nx * 0.24, czH = fz + nz * 0.24;
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * TAU;
      const r0 = h % 3 === 0 ? 1.26 : 1.38, r1 = 1.56;
      const p0 = nx !== 0 ? [cxH, 27.6 + Math.cos(a) * r0, czH + Math.sin(a) * r0 * nx] : [cxH + Math.sin(a) * r0 * -nz, 27.6 + Math.cos(a) * r0, czH];
      const p1 = nx !== 0 ? [cxH, 27.6 + Math.cos(a) * r1, czH + Math.sin(a) * r1 * nx] : [cxH + Math.sin(a) * r1 * -nz, 27.6 + Math.cos(a) * r1, czH];
      worldMB.addTube(p0, p1, h % 3 === 0 ? 0.048 : 0.028, h % 3 === 0 ? 0.048 : 0.028, 4, [.09, .08, .08]);
    }
    const minAng = -Math.PI * 0.40, hrAng = -Math.PI * 0.72;
    const pCenter = [cxH, 27.6, czH];
    const handEnd = (ang, len) => nx !== 0
      ? [cxH, 27.6 + Math.cos(ang) * len, czH + Math.sin(ang) * len * nx]
      : [cxH + Math.sin(ang) * len * -nz, 27.6 + Math.cos(ang) * len, czH];
    worldMB.addTube(pCenter, handEnd(minAng, 1.32), 0.065, 0.032, 6, [.07, .06, .06]);
    worldMB.addTube(pCenter, handEnd(hrAng, 0.90), 0.085, 0.045, 6, [.07, .06, .06]);
    worldMB.addSphere(cxH, 27.6, czH, 0.14, 0.14, 0.14, 8, 6, brass);
  }
  extraLights.push({ p: [tx, 28, tz], c: [1.0, .68, .36], r: 28 });
  landmarks.clock = { tx, tz };
  extraTrees.push([cx - 7.5, cz + 7.5, .92], [cx + 7.5, cz + 7.5, .88], [cx - 7.5, cz - 7.5, .86]);
}

function makeMuralCourt(r, c) {
  const cx = CENTERS[c], cz = CENTERS[r];
  addPlaza(cx, cz, 19, [.265, .245, .255]);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    cornerHouse(cx, cz, sx, sz, rr(worldRng, 10.4, 11.6), rr(worldRng, 10.4, 11.6), rr(worldRng, 11, 18), 3, pick(worldRng, PAL.art));
  }
  const az = cz - 6.5;
  for (const sx of [-1, 1]) {
    worldMB.addBevelBox(cx + sx * 3.35, 0.32, az, 1.04, 0.64, 1.06, 0.10, [.28, .24, .24]);
    worldMB.addFrustum(cx + sx * 3.35, 0.60, az, 0.84, 0.86, 0.66, 0.70, 3.6, hex('#7a4e42'));
    worldMB.addBevelBox(cx + sx * 3.35, 4.30, az, 0.92, 0.26, 0.94, 0.06, [.30, .26, .26]);
    worldMB.addBox(cx + sx * 3.35, 2.45, az + 0.38, 0.16, 3.1, 0.05, sx < 0 ? C.cyan : C.pink, sx < 0 ? [.40, .95, 1.35] : [1.35, .40, .78]);
    addCollider(cx + sx * 3.35, az, 0.9, 0.95, 5.5, false);
  }
  mbArch(worldMB, cx, 0.0, az, 6.0, 4.30, 2.65, 0.76, 0.68, 16, hex('#7a4e42'), [0, 0, 0], 0);
  mbArch(worldMB, cx, 0.0, az, 5.88, 4.30, 2.58, 0.84, 0.14, 16, [.26, .24, .26], [0, 0, 0], 0);
  const mosaic = [C.amber, C.cyan, C.pink, C.violet, C.mint, C.amber, C.cyan];
  for (let i = 0; i < 7; i++) {
    const mc = mosaic[i];
    const a = Math.PI - ((i + 0.5) / 7) * Math.PI;
    const mx = cx + Math.cos(a) * 3.32, my = 4.30 + Math.sin(a) * 2.98;
    worldMB.addSphere(mx, my, az + 0.40, 0.26, 0.22, 0.09, 8, 6, mc, [mc[0] * 1.25, mc[1] * 1.25, mc[2] * 1.25]);
  }
  addHalo(cx, 6.2, az + 0.5, [1.0, .48, .76], 3.6, 0, 0);
  extraLights.push({ p: [cx, 4.8, az + 1.2], c: [1.0, .48, .76], r: 24 });
  extraTrees.push([cx - 7.4, cz + 7.6, .85], [cx + 7.4, cz + 7.6, .9]);
  landmarks.mural = { cx, cz, az };
}

function makeCorePlaza(r, c) {
  const cx = CENTERS[c], cz = CENTERS[r];
  addPlaza(cx, cz, 28, [.275, .26, .285]);
  addBuilding(cx - 15, cz - 15, 14, 14, rr(worldRng, 68, 82), 0, hex('#2d4057'), rr(worldRng, 1, 180), { blockCx: cx, blockCz: cz, ox: -1, oz: -1, lit: .36 });
  addBuilding(cx + 15, cz - 15, 14, 14, rr(worldRng, 92, 114), 0, hex('#384b60'), rr(worldRng, 1, 180), { blockCx: cx, blockCz: cz, ox: 1, oz: -1, lit: .38 });
  addBench(cx - 9, cz + 17.5, 0, C.wood);
  addBench(cx + 9, cz + 17.5, 0, C.wood);
  for (const sx of [-2.9, 2.9]) worldMB.addCylinder(cx + sx, 0, cz - 4.6, 0.14, 0.11, 2.85, 8, [.22, .25, .30]);
  worldMB.addBox(cx, 2.88, cz - 4.6, 6.2, 0.18, 0.24, [.22, .25, .30]);
  for (let i = 0; i < 5; i++) {
    const lx = cx - 2.1 + i * 1.05;
    worldMB.addTube([lx, 2.82, cz - 4.6], [lx, 2.58, cz - 4.6], 0.018, 0.018, 5, [.18, .2, .24]);
    worldMB.addSphere(lx, 2.48, cz - 4.6, 0.14, 0.15, 0.14, 8, 6, [1.0, .82, .52], [1.45, .86, .38]);
  }
  addHalo(cx, 2.5, cz - 4.6, [1.0, .64, .34], 2.6, 0, 0);
  extraLights.push({ p: [cx, 3.2, cz - 4.2], c: [1.0, .64, .35], r: 24 });
  extraTrees.push([cx - 15, cz + 15, .95], [cx + 15, cz + 15, .95]);
  landmarks.coreplaza = { cx, cz };
}

function makeTowerBlock(r, c) {
  const cx = CENTERS[c], cz = CENTERS[r];
  addPlaza(cx, cz, 28, [.265, .245, .265]);
  const tx = -20, tz = -20;
  const color = hex('#2d4158');
  landmarks.towerInfo = addBuilding(tx, tz, 18, 18, 112, 0, color, 51, { blockCx: cx, blockCz: cz, ox: 1, oz: 1, setback: false, landmark: true, lit: .42 });
  landmarks.towerInfo.h = 166;
  const tc = colliders[colliders.length - 1]; tc.h = 166;
  buildingInstances.push({ p: [tx, 112, tz], s: [14, 36, 14], c: color, m: [51, 0, .42, 1] });
  buildingInstances.push({ p: [tx, 148, tz], s: [8.5, 18, 8.5], c: color, m: [51, 0, .42, 1] });
  worldMB.addCylinder(tx, 110.8, tz, 10.6, 10.6, 3.2, 20, [.18, .24, .32]);
  worldMB.addCylinder(tx, 111.5, tz, 10.75, 10.75, 1.5, 20, [.10, .14, .20], [1.25, .82, .42], false);
  worldMB.addTorus(tx, 114.2, tz, 10.5, 0.24, 24, 7, 'y', C.cyan, [.35, .95, 1.38]);
  worldMB.addBox(tx, 148.2, tz, 9.6, 0.34, 9.6, [.35, .24, .16], [1.25, .74, .32]);
  worldMB.addTorus(tx, 166.15, tz, 4.4, 0.22, 20, 7, 'y', C.cyan, [.38, 1.05, 1.45]);
  worldMB.addFrustum(tx, 166.0, tz, 7.6, 7.6, 2.2, 2.2, 7.5, [.22, .27, .35]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    worldMB.addBox(tx + sx * 9.08, 92, tz + sz * 9.08, 0.20, 42, 0.20, [.20, .38, .48], [.28, .88, 1.25]);
    worldMB.addBox(tx + sx * 7.08, 130, tz + sz * 7.08, 0.16, 32, 0.16, [.26, .34, .42], [.95, .60, .28]);
    worldMB.addBox(tx + sx * 4.30, 157, tz + sz * 4.30, 0.14, 16, 0.14, [.20, .38, .48], [.34, .92, 1.32]);
  }
  worldMB.addCylinder(tx, 173.2, tz, 0.42, 0.08, 14.5, 10, [.28, .32, .38]);
  worldMB.addTorus(tx, 180.5, tz, 0.72, 0.10, 12, 6, 'y', C.amber, [1.25, .72, .32]);
  worldMB.addSphere(tx, 187.8, tz, 0.36, 0.36, 0.36, 10, 7, [1, .22, .14], [2.1, .28, .16]);
  addHalo(tx, 187.8, tz, [1.0, .24, .16], 5.5, 0, 0);
  addHalo(tx, 166.2, tz, [.42, .88, 1.0], 7.5, 0, 0);
  addDeck(tx, tz, 20.5, 20.5, 114.0, '子午塔观景环台');
  landmarks.showcaseA = addBuilding(cx - 17, cz + 15, 11.4, 12.6, 16.2, 1, hex('#8c614c'), 91, { blockCx: cx, blockCz: cz, ox: -1, oz: 1, lit: .34, setback: false, showcase: true });
  extraLights.push({ p: [tx, 118, tz], c: [.36, .74, 1.0], r: 74 });
  extraLights.push({ p: [tx, 186, tz], c: [1.0, .24, .15], r: 38 });
  extraTrees.push([-30, -48, .9], [-48, -30, .88], [-46.5, -45.5, .8]);
  landmarks.tower = { tx, tz };
}

function makeArcade(r, c) {
  const cx = CENTERS[c], cz = CENTERS[r];
  addPlaza(cx, cz, 19, [.29, .25, .215]);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    cornerHouse(cx, cz, sx, sz, rr(worldRng, 10.3, 11.2), rr(worldRng, 10.3, 11.2), rr(worldRng, 12, 17), 2, pick(worldRng, PAL.market));
  }
  addStall(cx - 6.4, cz + 7.1, C.amber);
  addStall(cx + 6.4, cz - 7.1, C.pink);
  const cable = (x1, z1, x2, z2) => {
    const segs = 18;
    let prev = null;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = 6.2 - Math.sin(Math.PI * t) * 1.15;
      const p = [x, y, z];
      if (prev) {
        worldMB.addTube(prev, p, 0.018, 0.018, 5, [.07, .065, .06]);
        if (i % 2 === 0) {
          const mx = (prev[0] + p[0]) / 2, mz = (prev[2] + p[2]) / 2, my = (prev[1] + p[1]) / 2 - 0.18;
          const warm = i % 6 === 0 ? [1.0, .44, .34] : (i % 4 === 0 ? C.amber : C.cream);
          worldMB.addSphere(mx, my, mz, 0.16, 0.21, 0.16, 8, 6, warm, [warm[0] * 1.45, warm[1] * 1.12, warm[2] * 0.68]);
          worldMB.addCylinder(mx, my + 0.19, mz, 0.08, 0.08, 0.04, 6, [.12, .10, .10]);
          worldMB.addCylinder(mx, my - 0.23, mz, 0.07, 0.07, 0.04, 6, [.12, .10, .10]);
        }
      }
      prev = p;
    }
  };
  cable(cx - 12.5, cz - 12.5, cx + 12.5, cz + 12.5);
  cable(cx - 12.5, cz + 12.5, cx + 12.5, cz - 12.5);
  cable(cx - 12.5, cz, cx + 12.5, cz);
  addHalo(cx, 5.1, cz, [1.0, .62, .32], 4.2, 0, 0);
  extraLights.push({ p: [cx, 5.4, cz], c: [1.0, .64, .34], r: 26 });
  landmarks.arcade = { cx, cz };
}

function makeWharf(r, c) {
  const cx = CENTERS[c], cz = CENTERS[r];
  addPlaza(cx, cz, 20, [.275, .24, .215]);
  addBuilding(cx - 15, cz, 12, 26, 11, 4, hex('#5e534b'), 41, { blockCx: cx, blockCz: cz, ox: -1, oz: 0, setback: false, lit: .25, landmark: true });
  addBuilding(cx + 15, cz, 12, 26, 11, 4, hex('#4e5f68'), 42, { blockCx: cx, blockCz: cz, ox: 1, oz: 0, setback: false, lit: .22, landmark: true });
  addCrate(cx - 7.2, cz - 11.2, 0, 1.5, 1.3, 1.5, hex('#8a5d3d'));
  addCrate(cx - 7.3, cz - 11.0, 1.3, 1.1, 1.0, 1.1, hex('#51646f'));
  addCrate(cx + 7.1, cz + 11.2, 0, 1.6, 1.2, 1.5, hex('#4f6b61'));
  addCrate(cx + 7.2, cz + 10.9, 1.2, 1.0, 0.9, 1.0, hex('#7a5a45'));
  addCrate(cx - 7.4, cz + 3.2, 0, 1.2, 1.0, 1.2, hex('#926845'));
  for (let i = 0; i < 4; i++) {
    const bz = cz - 13.5 + i * 4.8;
    worldMB.addCylinder(cx + 7.5, 0, bz, 0.24, 0.22, 0.56, 10, [.22, .21, .22]);
    worldMB.addTorus(cx + 7.5, 0.56, bz, 0.24, 0.05, 10, 6, 'y', [.28, .25, .22]);
  }
  extraLights.push({ p: [cx, 4.6, cz - 8], c: [1.0, .62, .36], r: 24 });
  landmarks.wharf = { cx, cz };
}

/* ---- parks, pond, pavilion ---- */
function addWaterDisc(cx, cz, r, y, segs = 42) {
  const out = [];
  for (let i = 0; i < segs; i++) {
    const a0 = i / segs * TAU, a1 = (i + 1) / segs * TAU;
    out.push(cx, y, cz, cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r);
  }
  return out;
}

function makeParkBlocks() {
  const parkBlocks = [[0, 2], [0, 3], [1, 2], [1, 3]];
  const pathCol = [.31, .285, .245];
  for (const [r, c] of parkBlocks) {
    const cx = CENTERS[c], cz = CENTERS[r];
    worldMB.addBox(cx, 0.045, cz, 46, 0.03, 3.2, pathCol);
    worldMB.addBox(cx, 0.046, cz, 3.2, 0.03, 46, pathCol);
    worldMB.addBox(cx, 0.048, cz, 6.2, 0.03, 6.2, pathCol.map(v => v * 1.08));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bx = cx + sx * 6.3, bz = cz + sz * 5.4;
      if (hitsReserved(bx, bz, 1.8) || (r === 0 && c === 2 && Math.hypot(bx + 42, bz + 163) < 9.3)) continue;
      addBench(bx, bz, sz > 0 ? 0 : Math.PI, C.wood);
      reserve(bx, bz, 1.7);
    }
    for (let i = 0; i < 6; i++) {
      const bx = cx + rr(worldRng, -19, 19), bz = cz + rr(worldRng, -19, 19);
      if (Math.abs(bx - cx) < 3.3 || Math.abs(bz - cz) < 3.3 || hitsReserved(bx, bz, 2.0) || (r === 0 && c === 2 && Math.hypot(bx + 42, bz + 163) < 9.5)) continue;
      mbBlob(worldMB, bx, 0.42, bz, rr(worldRng, .68, 1.15), rr(worldRng, .38, .65), rr(worldRng, .68, 1.15), [.11, .25, .17]);
    }
  }
  const px = -42, pz = -163, pr = 6.8;
  waterDiscs.push(addWaterDisc(px, pz, pr, 0.062, 48));
  circleColliders.push({ x: px, z: pz, r: pr + 0.25, h: 1.0 });
  reserve(px, pz, 9.8);
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * TAU;
    const c = i % 3 === 0 ? [.40, .38, .36] : [.30, .30, .31];
    const rStone = 0.34 + (i % 4) * 0.07;
    worldMB.addSphere(px + Math.cos(a) * (pr + 0.28), 0.16, pz + Math.sin(a) * (pr + 0.28), rStone * 1.25, rStone * 0.72, rStone, 7, 5, c);
  }
  for (const [lx, lz, lr] of [[-2.1, 1.6, 0.65], [-0.8, 2.4, 0.52], [2.4, -1.5, 0.68], [1.4, -2.5, 0.48], [-3.0, -1.8, 0.58]]) {
    mbDiscY(worldMB, px + lx, 0.082, pz + lz, lr, 10, [.16, .34, .21]);
    if (lr > 0.6) worldMB.addSphere(px + lx, 0.15, pz + lz, 0.14, 0.10, 0.14, 6, 4, [.95, .62, .74], [.32, .16, .22]);
  }
  for (const a of [0.6, 2.7, 4.6]) {
    const sx = px + Math.cos(a) * (pr + 1.35), sz = pz + Math.sin(a) * (pr + 1.35);
    worldMB.addLathe(sx, 0, sz, [[0.34, 0.0], [0.28, 0.12], [0.15, 0.24], [0.13, 0.78], [0.28, 0.88], [0.30, 0.96]], 8, [.38, .37, .36]);
    worldMB.addCylinder(sx, 0.96, sz, 0.22, 0.22, 0.32, 6, [1.0, .78, .48], [1.30, .80, .36]);
    worldMB.addLathe(sx, 1.26, sz, [[0.48, 0.0], [0.42, 0.08], [0.24, 0.22], [0.11, 0.32], [0.06, 0.42], [0.01, 0.48]], 8, [.34, .33, .33]);
    addHalo(sx, 1.12, sz, [1.0, .68, .34], 1.5, 0, 0);
  }
  const vx = 43, vz = -166;
  worldMB.addBevelBox(vx, 0.14, vz, 7.8, 0.28, 6.4, 0.08, [.30, .26, .22]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    worldMB.addLathe(vx + sx * 3.3, 0.24, vz + sz * 2.7, [[0.30, 0.0], [0.26, 0.18], [0.20, 0.30]], 10, [.38, .37, .36]);
    worldMB.addCylinder(vx + sx * 3.3, 0.50, vz + sz * 2.7, 0.19, 0.16, 3.80, 10, C.woodDark);
    worldMB.addBevelBox(vx + sx * 3.3, 4.18, vz + sz * 2.7, 0.52, 0.18, 0.52, 0.04, C.wood);
    addCollider(vx + sx * 3.3, vz + sz * 2.7, 0.44, 0.44, 4.3, false);
  }
  const pavRing = (y, rx, rz) => [
    [vx - rx, y, vz + rz], [vx + rx, y, vz + rz], [vx + rx, y, vz - rz], [vx - rx, y, vz - rz]
  ];
  worldMB.addLoft([pavRing(4.26, 4.9, 4.1), pavRing(4.56, 3.8, 3.1), pavRing(5.04, 2.3, 1.85), pavRing(5.72, 0.65, 0.45), pavRing(6.05, 0.14, 0.14)], [.22, .17, .15], [0, 0, 0], true, true, true);
  worldMB.addBevelBox(vx, 6.08, vz, 0.95, 0.18, 0.42, 0.04, [.28, .22, .19]);
  worldMB.addLathe(vx, 6.14, vz, [[0.18, 0.0], [0.24, 0.14], [0.12, 0.28], [0.03, 0.46]], 10, C.warmEmit, [1.45, .86, .38]);
  worldMB.addTube([vx, 4.25, vz], [vx, 3.55, vz], 0.025, 0.025, 6, C.woodDark);
  worldMB.addLathe(vx, 3.02, vz, [[0.12, 0.0], [0.28, 0.14], [0.30, 0.34], [0.22, 0.48], [0.10, 0.54]], 12, C.warmEmit, [1.60, .94, .40]);
  addHalo(vx, 3.32, vz, [1.0, .65, .34], 2.7, 0, 0);
  reserve(vx, vz, 6.6);
  extraLights.push({ p: [vx, 3.6, vz], c: [1.0, .64, .36], r: 20 });
}

/* ---- harbour: quay, pier, wheel, boats, cranes, promenade ---- */
function addBoat(x, z, hullColor) {
  const dark = [.09, .11, .14], cream = [.82, .78, .70], brass = [.74, .58, .32], bootRed = [.46, .14, .12], wood = [.30, .22, .16];
  const hullStations = [
    [-6.2, 0.06, 0.14, 0.22, -0.55, 0.05, 0.88],
    [-4.8, 0.28, 0.88, 1.24, -1.05, -0.35, 0.72],
    [-3.0, 0.68, 1.56, 1.92, -1.25, -0.52, 0.56],
    [-0.8, 0.92, 1.94, 2.22, -1.30, -0.55, 0.44],
    [1.4,  0.94, 1.98, 2.24, -1.28, -0.54, 0.40],
    [3.4,  0.84, 1.82, 2.08, -1.16, -0.46, 0.44],
    [5.0,  0.64, 1.50, 1.76, -0.92, -0.32, 0.50]
  ];
  const hullRings = hullStations.map(([dz, wk, wc, ws, yk, yc, ys]) => [
    [x - wk, yk, z + dz], [x + wk, yk, z + dz],
    [x + wc, yc, z + dz], [x + ws, ys, z + dz],
    [x + ws * 0.90, ys + 0.06, z + dz], [x - ws * 0.90, ys + 0.06, z + dz],
    [x - ws, ys, z + dz], [x - wc, yc, z + dz]
  ]);
  worldMB.addLoft(hullRings, hullColor, [0, 0, 0], true, true, false);
  const rubRings = hullStations.map(([dz, , , ws, , , ys]) => [
    [x - ws - 0.06, ys - 0.10, z + dz], [x + ws + 0.06, ys - 0.10, z + dz],
    [x + ws + 0.06, ys + 0.12, z + dz], [x - ws - 0.06, ys + 0.12, z + dz]
  ]);
  worldMB.addLoft(rubRings, dark, [0, 0, 0], true, true, true);
  worldMB.addBevelBox(x, 0.34, z + 0.4, 3.6, 0.12, 8.6, 0.04, wood);
  for (const sx of [-1, 1]) for (const fz of [-1.8, 0.6, 2.8]) {
    worldMB.addTorus(x + sx * 2.18, 0.12, z + fz, 0.22, 0.09, 10, 6, 'x', [.05, .05, .06]);
  }
  worldMB.addBevelBox(x, 1.10, z + 1.5, 2.48, 1.56, 3.7, 0.10, cream);
  worldMB.addBevelBox(x, 1.94, z + 1.42, 2.82, 0.18, 4.15, 0.05, [.20, .23, .27]);
  worldMB.addBox(x, 1.38, z - 0.34, 1.94, 0.58, 0.10, [.06, .09, .13], [1.22, .82, .38]);
  for (const sx of [-1, 1]) {
    worldMB.addBox(x + sx * 1.25, 1.38, z + 0.4, 0.06, 0.48, 1.15, [.06, .09, .13], [1.10, .74, .36]);
    for (const dz of [1.5, 2.5]) {
      worldMB.addTorus(x + sx * 1.25, 1.32, z + dz, 0.20, 0.036, 12, 5, 'x', brass);
      worldMB.addSphere(x + sx * 1.24, 1.32, z + dz, 0.06, 0.17, 0.17, 8, 6, C.warmEmit, [1.28, .82, .38]);
    }
    worldMB.addSphere(x + sx * 1.40, 2.02, z + 0.1, 0.09, 0.09, 0.09, 6, 5, sx < 0 ? [.95, .20, .18] : [.22, .95, .42], sx < 0 ? [1.5, .22, .18] : [.24, 1.45, .52]);
  }
  worldMB.addTube([x, 1.96, z + 2.55], [x, 3.35, z + 2.95], 0.34, 0.26, 12, bootRed);
  worldMB.addTube([x, 3.05, z + 2.86], [x, 3.42, z + 2.97], 0.29, 0.27, 12, dark);
  worldMB.addCylinder(x, 0.35, z - 2.35, 0.12, 0.055, 6.4, 10, wood);
  worldMB.addTube([x - 1.45, 4.75, z - 2.35], [x + 1.45, 4.75, z - 2.35], 0.048, 0.048, 6, wood);
  worldMB.addTube([x, 6.25, z - 2.35], [x, 0.72, z - 5.95], 0.022, 0.022, 5, dark);
  worldMB.addTube([x, 5.95, z - 2.35], [x - 1.92, 0.45, z - 1.6], 0.02, 0.02, 5, dark);
  worldMB.addTube([x, 5.95, z - 2.35], [x + 1.92, 0.45, z - 1.6], 0.02, 0.02, 5, dark);
  worldMB.addLathe(x, 0.40, z - 4.2, [[0.18, 0.0], [0.11, 0.12], [0.14, 0.36], [0.09, 0.42]], 8, dark);
  worldMB.addSphere(x, 6.82, z - 2.35, 0.22, 0.25, 0.22, 10, 7, C.warmEmit, [1.62, .98, .44]);
  addHalo(x, 6.82, z - 2.35, [1.0, .68, .34], 2.5, 0, 0);
  worldMB.addTorus(x - 1.28, 1.05, z + 2.3, 0.29, 0.078, 12, 6, 'x', [.94, .32, .20]);
}

function addContainer(x, z, color, stacks = 1) {
  const darkSteel = [.14, .16, .19], lockBar = [.52, .56, .62];
  for (let s = 0; s < stacks; s++) {
    const y0 = s * 2.62;
    const cMain = s > 0 ? color.map(v => Math.min(1, v * 1.10)) : color;
    const cRib = cMain.map(v => v * 0.70);
    worldMB.addBox(x, y0 + 1.31, z, 6.08, 2.54, 2.38, cMain);
    worldMB.addBox(x, y0 + 2.54, z, 6.14, 0.14, 2.44, cRib);
    worldMB.addBox(x, y0 + 0.08, z, 6.14, 0.14, 2.44, cRib);
    for (let i = 0; i < 11; i++) {
      worldMB.addBox(x - 2.65 + i * 0.53, y0 + 1.31, z - 1.21, 0.12, 2.28, 0.06, cRib);
      worldMB.addBox(x - 2.65 + i * 0.53, y0 + 1.31, z + 1.21, 0.12, 2.28, 0.06, cRib);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const sy of [0.11, 2.51]) {
      worldMB.addBevelBox(x + sx * 3.01, y0 + sy, z + sz * 1.18, 0.24, 0.22, 0.22, 0.03, darkSteel);
    }
    for (const lz of [-0.62, -0.22, 0.22, 0.62]) {
      worldMB.addCylinder(x + 3.07, y0 + 0.22, z + lz, 0.026, 0.026, 2.18, 5, lockBar);
    }
  }
  addCollider(x, z, 6.2, 2.5, stacks * 2.62, stacks >= 2);
}

function addCrane(x, z, color, boomLen = 17) {
  for (const sx of [-3, 3]) {
    worldMB.addFrustum(x + sx, 0.3, z, 1.05, 1.05, 0.74, 0.74, 14.7, color);
    worldMB.addBox(x + sx, 0.28, z, 1.7, 0.56, 1.7, [.18, .18, .2]);
    addCollider(x + sx, z, 1.2, 1.2, 14.8, false);
    worldMB.addTube([x + sx, 8.0, z], [x + sx * 0.45, 14.8, z], 0.14, 0.14, 6, color);
  }
  worldMB.addTube([x - 3, 5.2, z], [x + 3, 10.6, z], 0.11, 0.11, 6, color.map(v => v * .82));
  worldMB.addTube([x + 3, 5.2, z], [x - 3, 10.6, z], 0.11, 0.11, 6, color.map(v => v * .82));
  worldMB.addBox(x, 15.0, z, 7.8, 0.8, 0.9, color);
  worldMB.addBox(x, 15.62, z + boomLen / 2 - 0.2, 0.92, 0.72, boomLen, color);
  worldMB.addBox(x, 15.0, z - 3.3, 5.6, 1.0, 2.3, color.map(v => v * .7));
  worldMB.addBox(x + 1.7, 13.3, z + 0.7, 2.0, 2.1, 2.2, [.20, .22, .25]);
  worldMB.addBox(x + 2.72, 13.7, z + 0.7, 0.05, 0.8, 1.3, [.08, .1, .13], [1.25, .86, .42]);
  worldMB.addTube([x, 18.2, z - 1.0], [x, 18.2, z + boomLen + 0.8], 0.15, 0.15, 6, [.25, .26, .29]);
  worldMB.addTube([x, 15.5, z], [x, 18.2, z - 1.0], 0.14, 0.14, 6, color);
  worldMB.addTube([x, 15.95, z + boomLen + 0.2], [x, 18.2, z + boomLen + 0.8], 0.09, 0.09, 6, [.2, .21, .24]);
  worldMB.addTube([x, 15.7, z + boomLen * .58], [x, 10.9, z + boomLen * .58], 0.04, 0.04, 5, [.16, .17, .19]);
  worldMB.addBox(x, 10.55, z + boomLen * .58, 0.55, 0.55, 0.55, [.22, .2, .15]);
  worldMB.addSphere(x, 16.25, z + boomLen + 0.9, 0.20, 0.20, 0.20, 8, 6, [1, .2, .12], [1.85, .24, .14]);
  worldMB.addSphere(x, 18.55, z - 1.0, 0.18, 0.18, 0.18, 8, 6, [1, .2, .12], [1.85, .24, .14]);
  addHalo(x, 16.25, z + boomLen + 0.9, [1.0, .22, .14], 2.2, 0, 0);
  addHalo(x, 18.55, z - 1.0, [1.0, .22, .14], 2.0, 0, 0);
  grappleNodes.push({ x, y: 15.8, z: z + 2.0, kind: 'landmark', label: '港口龙门吊' });
}

function makeHarbor() {
  worldMB.addBox(0, -0.58, 201.86, 400, 1.16, 0.48, [.2, .2, .22]);
  worldMB.addBox(31, -0.51, 227.5, 14, 1.06, 51, [.25, .185, .13]);
  for (let z = 203.4; z < 252.5; z += 2.3) worldMB.addBox(31, 0.022, z, 13.7, 0.022, 0.09, [.1, .075, .055]);
  for (const x of [24.6, 37.4]) for (let z = 205; z <= 251; z += 6.5) {
    worldMB.addCylinder(x, -2.5, z, 0.28, 0.26, 2.5, 8, [.16, .12, .095]);
  }
  for (const x of [24.2, 37.8]) {
    for (let z = 203; z <= 252.5; z += 3.7) worldMB.addCylinder(x, 0, z, 0.065, 0.055, 1.12, 6, [.22, .16, .11]);
    worldMB.addBox(x, 1.1, 227.5, 0.13, 0.11, 50, [.24, .17, .12]);
    worldMB.addBox(x, 0.62, 227.5, 0.08, 0.07, 50, [.2, .15, .11]);
    for (const bz of [210, 228, 245]) {
      worldMB.addTorus(x + (x < 31 ? -0.14 : 0.14), 0.72, bz, 0.30, 0.075, 12, 6, 'x', [.94, .34, .22]);
    }
  }
  worldMB.addBox(31, 0.6, 252.8, 14, 1.2, 0.16, [.22, .16, .11]);
  const addBollard = (bx, bz) => {
    const iron = [.12, .135, .17], ironHi = [.20, .22, .26];
    worldMB.addBevelBox(bx, 0.15, bz, 0.56, 0.085, 0.46, 0.022, iron);
    for (const sx of [-0.21, 0.21]) for (const sz of [-0.16, 0.16]) {
      worldMB.addCylinder(bx + sx, 0.19, bz + sz, 0.028, 0.028, 0.032, 6, ironHi);
    }
    worldMB.addLathe(bx, 0.18, bz, [
      [0.165, 0.0], [0.145, 0.06], [0.115, 0.16], [0.125, 0.27],
      [0.175, 0.33], [0.165, 0.39], [0.095, 0.43], [0.01, 0.44]
    ], 14, iron);
    worldMB.addTube([bx - 0.24, 0.46, bz], [bx + 0.24, 0.46, bz], 0.052, 0.052, 8, ironHi);
    worldMB.addSphere(bx - 0.24, 0.46, bz, 0.052, 0.052, 0.052, 6, 5, ironHi);
    worldMB.addSphere(bx + 0.24, 0.46, bz, 0.052, 0.052, 0.052, 6, 5, ironHi);
  };
  for (const [x0, x1] of [[-196, -155.3], [-148.7, 24.2], [37.8, 196]]) {
    const len = x1 - x0, midx = (x0 + x1) / 2;
    const slabW = 4.6;
    for (let sx = x0; sx < x1; sx += slabW) {
      const wSlab = Math.min(slabW - 0.05, x1 - sx);
      if (wSlab > 0.3) worldMB.addBevelBox(sx + wSlab * 0.5, 0.075, 201.36, wSlab, 0.16, 1.18, 0.035, [.35, .34, .36]);
    }
    worldMB.addBevelBox(midx, 1.07, 201.16, len, 0.098, 0.155, 0.024, [.36, .23, .145]);
    worldMB.addBox(midx, 0.68, 201.16, len, 0.044, 0.048, [.13, .15, .18]);
    worldMB.addBox(midx, 0.36, 201.16, len, 0.044, 0.048, [.13, .15, .18]);
    for (let x = x0 + 2; x < x1; x += 4.2) {
      worldMB.addLathe(x, 0.14, 201.16, [[0.095, 0.0], [0.088, 0.04], [0.056, 0.10], [0.048, 0.90]], 8, [.14, .16, .19]);
    }
    for (let x = x0 + 6; x < x1 - 4; x += 14.5) addBollard(x, 201.66);
  }
  addLamp(24.65, 212, 0, [1.0, .64, .34], 20);
  addLamp(37.35, 226, Math.PI, [1.0, .64, .34], 20);
  addLamp(24.65, 239, 0, [1.0, .64, .34], 20);
  addLamp(37.35, 249, Math.PI, [1.0, .64, .34], 20);
  extraLights.push({ p: [31, 17, 242], c: [.36, .82, 1.05], r: 44 });
  addHalo(31, 17, 242, [.45, .88, 1.05], 5.5, 0, 0);
  landmarks.pier = { cx: 31, cz: 227.5 };

  // Ferris wheel A-frame towers
  for (const zz of [240.95, 243.05]) for (const sx of [-1, 1]) {
    const bx = 31 + sx * 6.3;
    worldMB.addTube([bx, 0.22, zz], [31, 17, zz], 0.22, 0.16, 8, [.24, .27, .32]);
    worldMB.addCylinder(bx, 0, zz, 0.56, 0.48, 0.36, 8, [.18, .19, .22]);
    addCollider(bx, zz, 1.05, 1.15, 1.2, false);
  }
  for (const zz of [240.95, 243.05]) {
    worldMB.addTube([31 - 3.9, 6.8, zz], [31 + 3.9, 6.8, zz], 0.10, 0.10, 6, [.22, .25, .30]);
    worldMB.addTube([31 - 2.1, 11.6, zz], [31 + 2.1, 11.6, zz], 0.09, 0.09, 6, [.22, .25, .30]);
  }
  worldMB.addBox(31, 0.2, 242, 2.2, 0.34, 4.0, [.2, .21, .25]);
  addCollider(31, 242, 3.4, 2.2, 0.5, false);

  // Fallback wheel geometry if part3 ferrisWheelMesh() is not supplied
  if (typeof ferrisWheelMesh !== 'function') {
    const wheelR = 12.8;
    wheelMB.addTorus(0, 0, 0.68, wheelR, 0.18, 44, 8, 'z', [.48, .92, 1.0], [.52, 1.15, 1.65]);
    wheelMB.addTorus(0, 0, -0.68, wheelR, 0.18, 44, 8, 'z', [.48, .92, 1.0], [.52, 1.15, 1.65]);
    wheelMB.addTorus(0, 0, 0, 6.2, 0.16, 36, 7, 'z', C.amber, [1.48, .86, .42]);
    wheelMB.addTorus(0, 0, 0, 2.4, 0.13, 24, 6, 'z', C.amber, [1.55, .94, .46]);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      wheelMB.addTube([ca * wheelR, sa * wheelR, -0.68], [ca * wheelR, sa * wheelR, 0.68], 0.075, 0.075, 6, [.30, .33, .38]);
      if (i % 2 === 0) {
        const spEmit = (i % 4 === 0) ? [1.22, .72, .38] : [.44, .96, 1.44];
        wheelMB.addTube([ca * 1.4, sa * 1.4, 0.52], [ca * wheelR, sa * wheelR, 0.68], 0.065, 0.056, 6, [.6, .65, .75], spEmit);
        wheelMB.addTube([ca * 1.4, sa * 1.4, -0.52], [ca * wheelR, sa * wheelR, -0.68], 0.065, 0.056, 6, [.6, .65, .75], spEmit);
      }
    }
    wheelMB.addTube([0, 0, -1.35], [0, 0, 1.35], 0.96, 0.96, 20, [.22, .24, .29]);
    wheelMB.addSphere(0, 0, 1.32, 0.58, 0.58, 0.28, 14, 9, C.warmEmit, [1.52, .90, .42]);
    wheelMB.addSphere(0, 0, -1.32, 0.58, 0.58, 0.28, 14, 9, C.warmEmit, [1.52, .90, .42]);
  }

  addBoat(-74, 216, hex('#6f4b3a'));
  addBoat(88, 225, hex('#465964'));
  addBoat(168, 212, hex('#6f4b3a'));

  addContainer(-108, 197.5, hex('#8a5a3b'), 2);
  addContainer(-56, 197.6, hex('#4c6772'), 1);
  addContainer(64, 197.8, hex('#765445'), 1);
  addCrane(-129, 198.4, hex('#a3683a'));
  addCrane(112, 198.4, hex('#586f79'));
  for (const x of [-175, -120, -40, 40, 120, 175]) addLamp(x, 194.6, -Math.PI / 2, [1.0, .64, .34], 20);
  landmarks.craneA = [-129, 198.4];
  landmarks.craneB = [112, 198.4];
}

/* ---- 3D Meridian Bay Offshore Detention Compound (cx = -152, cz = 231) ---- */
function makePrisonCompound() {
  const cx = -152.0, cz = 231.0;
  const deckY = 0.16;
  const conc = [.24, .26, .29], concDark = [.16, .18, .21], steel = [.14, .16, .20], steelHi = [.30, .34, .40];
  const hazYel = [.92, .72, .14], hazBlk = [.08, .09, .11], redEmis = [1.65, .18, .22];

  // 1. Fortified Concrete Sea-Wall Island Foundation (top at y = 0.16m)
  worldMB.addBox(cx, -1.0, cz, 32.4, 2.32, 34.4, conc);
  worldMB.addBox(cx, -1.55, cz, 33.4, 1.30, 35.4, concDark);
  addDeck(cx, cz, 32.4, 34.4, deckY, '子午湾海岛拘留所');
  // Subtle courtyard tactical markings & walkway strip
  worldMB.addBox(cx, deckY + 0.008, 229.5, 4.6, 0.016, 25.0, [.29, .31, .34]);
  for (const sx of [-2.4, 2.4]) worldMB.addBox(cx + sx, deckY + 0.012, 229.5, 0.14, 0.012, 24.6, hazYel);

  // 2. Fortified 6.6m-wide Causeway Bridge (z = 199.5..215.3, top at y = 0.16m)
  worldMB.addBox(cx, -0.45, 207.4, 6.6, 1.22, 15.8, conc);
  worldMB.addBox(cx, deckY + 0.008, 207.4, 4.6, 0.016, 15.6, [.20, .21, .24]);
  for (const px of [-154.6, -149.4]) {
    for (const pz of [202.4, 206.4, 210.4, 214.0]) {
      worldMB.addCylinder(px, -2.8, pz, 0.42, 0.36, 2.8, 10, concDark);
    }
  }
  // Low side parapets + non-climbable edge colliders (east parapet leaves north escape-catwalk opening at z = 212.1..214.8)
  worldMB.addBevelBox(-155.3, deckY + 0.525, 207.4, 0.36, 1.05, 15.6, 0.04, concDark);
  addCollider(-155.35, 207.4, 0.50, 15.6, deckY + 1.05, false);
  worldMB.addBevelBox(-148.7, deckY + 0.525, 205.8, 0.36, 1.05, 12.4, 0.04, concDark);
  addCollider(-148.65, 205.8, 0.50, 12.4, deckY + 1.05, false);
  // Warm causeway bridge lamps
  for (const pz of [202.8, 207.8, 212.8]) {
    for (const px of [-155.3, -148.7]) {
      if (px > -150 && pz > 211.5) continue;
      worldMB.addCylinder(px, deckY + 1.05, pz, 0.06, 0.05, 1.45, 6, steel);
      worldMB.addSphere(px, deckY + 2.55, pz, 0.16, 0.16, 0.16, 8, 6, C.warmEmit, [1.55, .96, .44]);
      addHalo(px, deckY + 2.55, pz, [1.0, .68, .34], 2.0, 0, 0);
    }
  }
  extraLights.push({ p: [cx, 3.8, 207.4], c: [1.0, .68, .36], r: 22 });
  addDeck(cx, 207.4, 6.6, 16.0, deckY, '拘留所跨海长桥');

  // 3. Perimeter 6.2m Security Walls (x in [-167.6, -136.4], z in [215.2, 247.6]) with 6.4m North Gate opening
  const wallH = 6.2, wallBodyH = wallH - deckY, wallMidY = deckY + wallBodyH * 0.5;
  const addSecurityWall = (wx, wz, ww, wd, overDx, overDz) => {
    worldMB.addBox(wx, wallMidY, wz, ww, wallBodyH, wd, concDark);
    // Inward security overhang lip + glowing red top security trim
    worldMB.addBox(wx + overDx * 0.34, wallH - 0.18, wz + overDz * 0.34, ww + Math.abs(overDx) * 0.68, 0.36, wd + Math.abs(overDz) * 0.68, steel);
    worldMB.addBox(wx + overDx * 0.12, wallH + 0.06, wz + overDz * 0.12, ww * 0.98, 0.12, wd * 0.98, [.95, .20, .24], redEmis);
    addCollider(wx, wz, ww, wd, wallH, false);
  };
  // West, East, South walls
  addSecurityWall(-167.6, 231.4, 0.90, 32.8,  1, 0);
  addSecurityWall(-136.4, 231.4, 0.90, 32.8, -1, 0);
  addSecurityWall(-152.0, 247.6, 32.0, 0.90,  0, -1);
  // North-West wing (x: -167.6..-155.2) & North-East wing (x: -148.8..-136.4)
  addSecurityWall(-161.4, 215.2, 12.4, 0.90,  0, 1);
  addSecurityWall(-142.6, 215.2, 12.4, 0.90,  0, 1);
  // Structural concrete buttresses along perimeter
  for (let bz = 219.5; bz <= 243.5; bz += 6.0) {
    worldMB.addBox(-167.05, wallMidY, bz, 0.42, wallBodyH - 0.3, 0.65, conc);
    worldMB.addBox(-136.95, wallMidY, bz, 0.42, wallBodyH - 0.3, 0.65, conc);
  }

  // 4. Four Corner 9.6m Guard Watchtowers with Red Strobe Beacons & Courtyard Floodlights
  const towers = [[-167.0, 215.5], [-137.0, 215.5], [-167.0, 247.0], [-137.0, 247.0]];
  for (const [tx, tz] of towers) {
    worldMB.addBox(tx, deckY + 3.4, tz, 2.6, 6.8, 2.6, concDark);
    worldMB.addBevelBox(tx, deckY + 7.95, tz, 3.4, 2.1, 3.4, 0.08, conc);
    // Glowing observation slit windows
    worldMB.addBox(tx, deckY + 8.15, tz, 3.48, 0.56, 2.6, [.08, .12, .16], [.45, 1.05, 1.35]);
    worldMB.addBox(tx, deckY + 8.15, tz, 2.6, 0.56, 3.48, [.08, .12, .16], [.45, 1.05, 1.35]);
    // Cabin roof + antenna + red strobe beacon (top at ~9.6m)
    worldMB.addBevelBox(tx, 9.42, tz, 4.1, 0.34, 4.1, 0.06, steel);
    worldMB.addCylinder(tx, 9.58, tz, 0.07, 0.04, 1.15, 6, steelHi);
    worldMB.addSphere(tx, 9.76, tz, 0.24, 0.24, 0.24, 10, 7, [1.0, .20, .22], [2.1, .24, .26]);
    addHalo(tx, 9.76, tz, [1.0, .22, .24], 3.2, 0, 0);
    // Inward-facing courtyard floodlight housing
    const dx = Math.sign(cx - tx), dz = Math.sign(cz - tz);
    worldMB.addBox(tx + dx * 1.65, 8.95, tz + dz * 1.65, 0.65, 0.42, 0.65, [.95, .96, 1.0], [1.45, 1.50, 1.65]);
    addHalo(tx + dx * 1.75, 8.95, tz + dz * 1.75, [.85, .92, 1.0], 2.8, 0, 0);
    extraLights.push({ p: [tx + dx * 3.5, 8.2, tz + dz * 3.5], c: [.92, .96, 1.05], r: 30 });
  }
  extraLights.push({ p: [cx, 7.5, cz], c: [.88, .94, 1.05], r: 32 });

  // 5. Overhead North Gate Security Archway (y = 4.6..6.4, z = 215.2) + Laser Emitters + Dynamic Gate Collider
  for (const gx of [-155.3, -148.7]) {
    worldMB.addBevelBox(gx, deckY + 3.12, 215.2, 1.25, 6.24, 1.50, 0.08, steel);
    const inDir = gx < cx ? 1 : -1;
    for (const ly of [1.1, 2.3, 3.5]) {
      worldMB.addBox(gx + inDir * 0.64, ly, 215.2, 0.14, 0.24, 0.28, [.95, .20, .24], [2.0, .22, .26]);
    }
  }
  worldMB.addBevelBox(cx, 5.50, 215.2, 7.8, 1.80, 1.60, 0.08, concDark);
  worldMB.addBox(cx, 4.64, 215.2, 6.6, 0.14, 1.66, [.95, .20, .24], redEmis);
  // Gate neon signage (north & south faces) + twin red/blue police beacons
  addSignQuad([cx, 5.55, 214.36], [1, 0, 0], [0, 1, 0], 5.2, 1.28, signCellRect(10, false), [.46, .92, 1.0]);
  addSignQuad([cx, 5.55, 216.04], [-1, 0, 0], [0, 1, 0], 5.2, 1.28, signCellRect(10, false), [1.0, .38, .42]);
  worldMB.addSphere(-154.0, 6.58, 215.2, 0.24, 0.22, 0.24, 10, 7, [1.0, .18, .22], [2.1, .22, .26]);
  worldMB.addSphere(-150.0, 6.58, 215.2, 0.24, 0.22, 0.24, 10, 7, [.22, .68, 1.0], [.28, .92, 2.1]);
  addHalo(-154.0, 6.58, 215.2, [1.0, .22, .26], 2.5, 0, 0);
  addHalo(-150.0, 6.58, 215.2, [.26, .78, 1.0], 2.5, 0, 0);
  extraLights.push({ p: [cx, 5.2, 215.2], c: [.95, .36, .48], r: 18 });

  prisonGateCollider = { minX: -155.3, maxX: -148.7, minZ: 214.7, maxZ: 215.7, h: 0, climbable: false };
  colliders.push(prisonGateCollider);

  // 6. South Cellblock Wing (z = 239.5..247.2, 3 bays, roof y = 4.2m, center cell open to courtyard)
  worldMB.addBevelBox(cx, 4.20, 243.35, 23.2, 0.44, 7.9, 0.06, conc);
  worldMB.addBox(cx, 4.02, 239.55, 23.0, 0.16, 0.22, steel);
  for (const wx of [-163.3, -155.7, -148.3, -140.7]) {
    worldMB.addBox(wx, deckY + 1.92, 243.35, 0.42, 3.84, 7.5, concDark);
    addCollider(wx, 243.35, 0.48, 7.5, 4.2, false);
  }
  // Open steel prison bars on West & East side bays (center bay x in [-155.7, -148.3] stays open for player exit!)
  for (const [bx0, bx1] of [[-163.0, -156.0], [-148.0, -141.0]]) {
    const bMid = (bx0 + bx1) * 0.5, bLen = bx1 - bx0;
    worldMB.addBox(bMid, 1.45, 239.6, bLen, 0.07, 0.07, steelHi);
    worldMB.addBox(bMid, 2.85, 239.6, bLen, 0.07, 0.07, steelHi);
    for (let bx = bx0 + 0.35; bx < bx1 - 0.2; bx += 0.46) {
      worldMB.addCylinder(bx, deckY, 239.6, 0.032, 0.032, 3.82, 6, steelHi);
    }
    addCollider(bMid, 239.6, bLen, 0.35, 4.0, false);
  }
  // Prisoner bunks + warm cell ceiling strip lights in all 3 bays (center bunk tucked to side away from spawn [-152, 0.16, 241.5])
  for (const [bx, bz] of [[-161.2, 244.8], [-154.6, 245.4], [-142.8, 244.8]]) {
    worldMB.addBox(bx, deckY + 0.38, bz, 1.15, 0.10, 2.15, steelHi);
    worldMB.addBox(bx, deckY + 0.52, bz, 1.05, 0.18, 2.02, [.72, .74, .78]);
    worldMB.addBox(bx, deckY + 0.65, bz + 0.72, 0.85, 0.12, 0.42, [.88, .88, .92]);
    for (const dx of [-0.52, 0.52]) for (const dz of [-1.0, 1.0]) {
      worldMB.addCylinder(bx + dx, deckY, bz + dz, 0.035, 0.035, 0.42, 6, steel);
    }
  }
  for (const lx of [-159.5, -152.0, -144.5]) {
    worldMB.addBox(lx, 3.94, 242.8, 1.8, 0.08, 0.22, [1.0, .90, .72], [1.25, .95, .58]);
  }
  extraLights.push({ p: [cx, 3.6, 242.4], c: [1.0, .82, .52], r: 18 });

  // 7. Three Courtyard Labor Reform Workstations (劳改工位)
  const workstations = [
    { x: -161.0, z: 232.0, col: [.36, .92, 1.0], emis: [.38, 1.35, 1.65] },
    { x: -152.0, z: 228.0, col: [1.0, .72, .26], emis: [1.60, .96, .30] },
    { x: -143.0, z: 232.0, col: [.42, 1.0, .72], emis: [.40, 1.45, .95] }
  ];
  for (const ws of workstations) {
    // Workbench legs & heavy steel slab (y = 0.16..1.15m)
    for (const dx of [-0.70, 0.70]) for (const dz of [-0.45, 0.45]) {
      worldMB.addBox(ws.x + dx, deckY + 0.44, ws.z + dz, 0.11, 0.88, 0.11, steel);
    }
    worldMB.addBevelBox(ws.x, deckY + 0.92, ws.z, 1.64, 0.14, 1.12, 0.03, steelHi);
    // Steel anvil / power-cell assembly on benchtop
    worldMB.addBevelBox(ws.x - 0.36, deckY + 1.14, ws.z, 0.48, 0.30, 0.36, 0.03, [.22, .24, .28]);
    worldMB.addCylinder(ws.x + 0.38, deckY + 0.99, ws.z, 0.16, 0.16, 0.34, 10, ws.col, ws.emis);
    // Rear gantry frame + glowing holographic calibration screen + overhead work-lamp
    for (const dx of [-0.72, 0.72]) worldMB.addBox(ws.x + dx, deckY + 1.62, ws.z + 0.46, 0.08, 1.34, 0.08, steel);
    worldMB.addBox(ws.x, deckY + 2.26, ws.z + 0.24, 1.56, 0.10, 0.56, steel);
    worldMB.addBox(ws.x, deckY + 1.66, ws.z + 0.42, 1.16, 0.58, 0.06, ws.col, ws.emis);
    worldMB.addBox(ws.x, deckY + 2.18, ws.z + 0.04, 0.95, 0.07, 0.16, [1.0, .94, .82], [1.45, 1.25, .88]);
    addHalo(ws.x, deckY + 2.12, ws.z, ws.col, 1.9, 0, 0);
    addCollider(ws.x, ws.z, 1.6, 1.1, 1.2, false);
  }

  // 8. Prison Break Target 1 — High-Voltage Gate Transformer ([-141.5, 218.5])
  const tx = -141.5, tz = 218.5;
  worldMB.addBevelBox(tx, deckY + 0.14, tz, 2.2, 0.28, 1.8, 0.04, hazBlk);
  worldMB.addBox(tx, deckY + 0.29, tz, 2.24, 0.07, 1.84, hazYel);
  worldMB.addBevelBox(tx, deckY + 1.36, tz, 1.80, 2.16, 1.40, 0.06, [.18, .20, .25]);
  worldMB.addBox(tx, deckY + 1.38, tz + 0.72, 1.25, 0.75, 0.06, hazYel);
  // Twin copper/magenta glowing plasma coils
  for (const dx of [-0.46, 0.46]) {
    worldMB.addCylinder(tx + dx, deckY + 2.40, tz, 0.20, 0.18, 0.88, 12, [.78, .44, .26], [1.8, .35, 1.1]);
    worldMB.addTorus(tx + dx, deckY + 2.74, tz, 0.27, 0.055, 14, 6, 'y', [.95, .42, .82], [1.8, .35, 1.1]);
    worldMB.addTorus(tx + dx, deckY + 3.04, tz, 0.24, 0.050, 14, 6, 'y', [.95, .42, .82], [1.8, .35, 1.1]);
  }
  // High-voltage conduit pipes running to the North Gate pylon
  worldMB.addTube([tx, deckY + 2.2, tz - 0.65], [tx, deckY + 2.2, 215.7], 0.09, 0.09, 8, [.72, .42, .26]);
  worldMB.addTube([tx, deckY + 2.2, 215.7], [-148.7, deckY + 2.2, 215.7], 0.09, 0.09, 8, [.72, .42, .26], [.65, .14, .42]);
  addHalo(tx, deckY + 2.85, tz, [1.0, .32, .85], 2.8, 0, 0);
  extraLights.push({ p: [tx, 3.0, tz], c: [1.0, .30, .78], r: 16 });
  addCollider(tx, tz, 1.9, 1.5, 2.6, false);

  // 9. Prison Break Target 2 — East-Wall 3-Step Parkour Crate Stack + Exterior Escape Catwalk
  const parkourCrates = [
    { x: -139.2, z: 231.0, top: 1.65, col: hex('#8a5d3d'), label: '越狱货箱 1' },
    { x: -138.8, z: 227.2, top: 3.35, col: hex('#4f6b61'), label: '越狱货箱 2' },
    { x: -138.5, z: 223.4, top: 5.05, col: hex('#926845'), label: '越狱货箱 3' }
  ];
  for (const cr of parkourCrates) {
    const hBody = cr.top - deckY;
    worldMB.addBox(cr.x, deckY + hBody * 0.5, cr.z, 2.6, hBody, 2.6, cr.col);
    worldMB.addBox(cr.x, cr.top - 0.06, cr.z, 2.66, 0.12, 2.66, cr.col.map(v => v * 0.66));
    // Subtle amber top-edge grip marker so players spot the climbable parkour route
    worldMB.addBox(cr.x, cr.top + 0.015, cr.z, 2.42, 0.03, 0.12, hazYel, [.85, .62, .14]);
    addDeck(cr.x, cr.z, 2.6, 2.6, cr.top, cr.label);
    addCollider(cr.x, cr.z, 2.6, 2.6, cr.top, false);
  }
  // Exterior Seawall Escape Catwalk (outside East wall: x = -134.8, z = 215.0..226.0, top y = 0.22m)
  worldMB.addBox(-134.8, 0.08, 220.5, 2.8, 0.28, 11.6, [.30, .23, .16]);
  for (const pz of [215.8, 220.5, 225.2]) {
    worldMB.addCylinder(-133.7, -2.6, pz, 0.20, 0.18, 2.65, 8, steel);
  }
  addDeck(-134.8, 220.5, 3.0, 12.0, 0.22, '东侧越狱栈道');
  // Connecting Seawall Walkway leading north of the locked laser gate directly onto the Causeway Bridge
  worldMB.addBox(-141.35, 0.04, 213.4, 15.7, 0.28, 2.5, [.28, .22, .16]);
  for (const px of [-146.5, -141.5, -136.5]) {
    worldMB.addCylinder(px, -2.6, 212.5, 0.20, 0.18, 2.65, 8, steel);
  }
  addDeck(-141.35, 213.4, 15.8, 2.8, 0.18, '北侧越狱连廊');

  landmarks.prison = { cx, cz, gateZ: 215.2 };
}

/* ---- elevated city Sky-Tram loop & 3 boarding platforms ---- */
function makeTransit() {
  const gu = [.32, .33, .36], guDark = [.23, .24, .27], rail = [.48, .50, .56], conc = [.34, .34, .37];
  const addViaductSpan = (cx, cz, lenX, lenZ) => {
    const alongX = lenX > lenZ;
    worldMB.addFrustum(cx, 8.20, cz, alongX ? lenX : 2.1, alongX ? 2.1 : lenZ, alongX ? lenX : 3.7, alongX ? 3.7 : lenZ, 0.68, guDark);
    worldMB.addBox(cx, 8.96, cz, alongX ? lenX : 3.9, 0.22, alongX ? 3.9 : lenZ, gu);
    for (const s of [-1.82, 1.82]) {
      if (alongX) worldMB.addBox(cx, 9.38, cz + s, lenX, 0.66, 0.24, gu);
      else worldMB.addBox(cx + s, 9.38, cz, 0.24, 0.66, lenZ, gu);
    }
    addDeck(cx, cz, alongX ? lenX : 3.8, alongX ? 3.8 : lenZ, 9.12, '高架空轨');
  };
  addViaductSpan(0, -186, 376, 3.8);
  addViaductSpan(0, 186, 376, 3.8);
  addViaductSpan(-186, 0, 3.8, 376);
  addViaductSpan(186, 0, 3.8, 376);
  for (const off of [-0.85, 0.85]) {
    worldMB.addBox(0, 9.12, -186 + off, 372, 0.12, 0.14, rail);
    worldMB.addBox(0, 9.12, 186 + off, 372, 0.12, 0.14, rail);
    worldMB.addBox(-186 + off, 9.12, 0, 0.14, 0.12, 372, rail);
    worldMB.addBox(186 + off, 9.12, 0, 0.14, 0.12, 372, rail);
  }
  for (const k of [-155, -93, -31, 31, 93, 155]) {
    for (const [x, z, alongX] of [[-186, k, false], [186, k, false], [k, -186, true], [k, 186, true]]) {
      worldMB.addLathe(x, 0, z, [
        [0.86, 0.0], [0.84, 0.16], [0.70, 0.58], [0.58, 0.82],
        [0.52, 6.95], [0.64, 7.55], [0.96, 7.98], [1.26, 8.22]
      ], 14, conc);
      worldMB.addBevelBox(x, 8.22, z, alongX ? 1.85 : 2.95, 0.34, alongX ? 2.95 : 1.85, 0.06, gu);
      const steel = [.18, .20, .25];
      if (alongX) {
        worldMB.addCylinder(x, 9.65, z - 1.82, 0.085, 0.065, 4.15, 7, steel);
        worldMB.addTube([x, 13.55, z - 1.82], [x, 13.55, z + 1.45], 0.065, 0.055, 6, steel);
        worldMB.addTube([x, 12.65, z - 1.82], [x, 13.55, z - 0.55], 0.036, 0.036, 5, steel);
      } else {
        worldMB.addCylinder(x - 1.82, 9.65, z, 0.085, 0.065, 4.15, 7, steel);
        worldMB.addTube([x - 1.82, 13.55, z], [x + 1.45, 13.55, z], 0.065, 0.055, 6, steel);
        worldMB.addTube([x - 1.82, 12.65, z], [x - 0.55, 13.55, z], 0.036, 0.036, 5, steel);
      }
      addCollider(x, z, 1.20, 1.20, 8.56, false);
    }
  }
  worldMB.addBox(0, 13.38, -186, 372, 0.035, 0.035, [.14, .16, .20]);
  worldMB.addBox(0, 13.38, 186, 372, 0.035, 0.035, [.14, .16, .20]);
  worldMB.addBox(-186, 13.38, 0, 0.035, 0.035, 372, [.14, .16, .20]);
  worldMB.addBox(186, 13.38, 0, 0.035, 0.035, 372, [.14, .16, .20]);

  const buildTramStation = (sx, sz, alongZ, label) => {
    const w = alongZ ? 4.4 : 24, d = alongZ ? 24 : 4.4;
    worldMB.addBox(sx, 9.06, sz, w, 0.5, d, [.25, .26, .29]);
    worldMB.addFrustum(sx, 12.64, sz, w + 1.0, d + 0.6, w - 0.2, d - 0.8, 0.36, [.22, .24, .29]);
    for (const u of [-10.2, -3.4, 3.4, 10.2]) {
      for (const v of [-2.05, 2.05]) {
        const px = alongZ ? sx + v : sx + u;
        const pz = alongZ ? sz + u : sz + v;
        worldMB.addCylinder(px, 9.3, pz, 0.09, 0.08, 3.35, 8, [.26, .28, .33]);
      }
    }
    // Neon platform safety edge + glowing overhead lamps + stair access frame
    if (alongZ) {
      worldMB.addBox(sx + 1.94, 9.56, sz, 0.13, 0.08, 22.4, C.cyan, [.38, 1.15, 1.55]);
      for (const zz of [sz - 9.5, sz, sz + 9.5]) {
        worldMB.addSphere(sx + 0.5, 12.32, zz, 0.18, 0.14, 0.18, 8, 6, C.warmEmit, [1.5, .96, .46]);
        addHalo(sx + 0.5, 12.32, zz, [1.0, .72, .38], 1.8, 0, 0);
      }
      // Illuminated cyber stairwell tower on north end of platform
      worldMB.addBevelBox(sx - 0.4, 4.6, sz - 13.5, 2.6, 9.2, 3.0, 0.06, [.18, .20, .26]);
      worldMB.addBox(sx + 0.94, 4.6, sz - 13.5, 0.08, 8.6, 0.16, C.cyan, [.38, 1.15, 1.55]);
    } else {
      worldMB.addBox(sx, 9.56, sz + (sz < 0 ? 1.94 : -1.94), 22.4, 0.08, 0.13, C.cyan, [.38, 1.15, 1.55]);
      for (const xx of [sx - 9.5, sx, sx + 9.5]) {
        worldMB.addSphere(xx, 12.32, sz, 0.18, 0.14, 0.18, 8, 6, C.warmEmit, [1.5, .96, .46]);
        addHalo(xx, 12.32, sz, [1.0, .72, .38], 1.8, 0, 0);
      }
      worldMB.addBevelBox(sx + 13.5, 4.6, sz, 3.0, 9.2, 2.6, 0.06, [.18, .20, .26]);
      worldMB.addBox(sx + 13.5, 4.6, sz + (sz < 0 ? 1.34 : -1.34), 0.16, 8.6, 0.08, C.cyan, [.38, 1.15, 1.55]);
    }
    addDeck(sx, sz, w + 0.6, d + 0.6, 9.32, label);
    extraLights.push({ p: [sx, 11.0, sz], c: [.45, .86, 1.0], r: 26 });
    grappleNodes.push({ x: sx, y: 11.4, z: sz, kind: 'station', label });
  };

  // 1. West Last-Stop Station ([-193.2, 31])
  buildTramStation(-193.2, 31, true, '西环末班空轨站');
  // 2. North Meridian Park Sky-Tram Station ([0, -193.2])
  buildTramStation(0, -193.2, false, '中央公园空轨站');
  // 3. South Harbour Overlook Sky-Tram Station ([62, 192.4])
  buildTramStation(62, 192.4, false, '港湾观景空轨站');
  landmarks.station = { x: -193.2, z: 31, top: 9.32 };
}

/* ---- Architecturally-Anchored Detailed Skybridges connecting Real Opposing Towers ---- */
function makeSkybridges() {
  const candidates = [];
  const tall = buildingInfos.filter(b => {
    if (b.landmark || b.showcase) return false;
    const s0 = (b.sections && b.sections[0]) ? b.sections[0] : { w: b.w, d: b.d, h: b.h };
    return s0.h >= 26.0;
  });

  for (let i = 0; i < tall.length; i++) {
    const a = tall[i];
    const sa = (a.sections && a.sections[0]) ? a.sections[0] : { w: a.w, d: a.d, h: a.h };
    for (let j = i + 1; j < tall.length; j++) {
      const b = tall[j];
      const sb = (b.sections && b.sections[0]) ? b.sections[0] : { w: b.w, d: b.d, h: b.h };
      const minH = Math.min(sa.h, sb.h);

      // Check X-spanning pair across a NS avenue
      const aLeft = a.cx < b.cx ? a : b, aRight = a.cx < b.cx ? b : a;
      const sL = (aLeft.sections && aLeft.sections[0]) ? aLeft.sections[0] : { w: aLeft.w, d: aLeft.d, h: aLeft.h };
      const sR = (aRight.sections && aRight.sections[0]) ? aRight.sections[0] : { w: aRight.w, d: aRight.d, h: aRight.h };
      const gapX = (aRight.cx - sR.w * 0.5) - (aLeft.cx + sL.w * 0.5);
      const ovZ0 = Math.max(aLeft.cz - sL.d * 0.5, aRight.cz - sR.d * 0.5);
      const ovZ1 = Math.min(aLeft.cz + sL.d * 0.5, aRight.cz + sR.d * 0.5);
      const ovZ = ovZ1 - ovZ0;
      if (gapX >= 14.0 && gapX <= 32.0 && ovZ >= 7.0) {
        const wallA = aLeft.cx + sL.w * 0.5, wallB = aRight.cx - sR.w * 0.5;
        const cx = (wallA + wallB) * 0.5, cz = (ovZ0 + ovZ1) * 0.5;
        const score = minH * 0.5 + ovZ * 3.0 - Math.hypot(cx - 10, cz + 10) * 0.35;
        candidates.push({ a: aLeft, b: aRight, alongX: true, wallA, wallB, gap: gapX, cx, cz, minH, score });
      }

      // Check Z-spanning pair across an EW avenue
      const aNorth = a.cz < b.cz ? a : b, aSouth = a.cz < b.cz ? b : a;
      const sN = (aNorth.sections && aNorth.sections[0]) ? aNorth.sections[0] : { w: aNorth.w, d: aNorth.d, h: aNorth.h };
      const sS = (aSouth.sections && aSouth.sections[0]) ? aSouth.sections[0] : { w: aSouth.w, d: aSouth.d, h: aSouth.h };
      const gapZ = (aSouth.cz - sS.d * 0.5) - (aNorth.cz + sN.d * 0.5);
      const ovX0 = Math.max(aNorth.cx - sN.w * 0.5, aSouth.cx - sS.w * 0.5);
      const ovX1 = Math.min(aNorth.cx + sN.w * 0.5, aSouth.cx + sS.w * 0.5);
      const ovX = ovX1 - ovX0;
      if (gapZ >= 14.0 && gapZ <= 32.0 && ovX >= 7.0) {
        const wallA = aNorth.cz + sN.d * 0.5, wallB = aSouth.cz - sS.d * 0.5;
        const cx = (ovX0 + ovX1) * 0.5, cz = (wallA + wallB) * 0.5;
        const score = minH * 0.5 + ovX * 3.0 - Math.hypot(cx - 10, cz + 10) * 0.35;
        candidates.push({ a: aNorth, b: aSouth, alongX: false, wallA, wallB, gap: gapZ, cx, cz, minH, score });
      }
    }
  }

  candidates.sort((p, q) => q.score - p.score);
  const chosen = [];
  const usedBld = new Set();
  for (const c of candidates) {
    if (chosen.length >= 3) break;
    if (usedBld.has(c.a) || usedBld.has(c.b)) continue;
    if (chosen.some(o => Math.hypot(o.cx - c.cx, o.cz - c.cz) < 42.0)) continue;
    chosen.push(c);
    usedBld.add(c.a);
    usedBld.add(c.b);
  }

  const glows = [[.36, 1.18, 1.60], [1.45, .42, 1.02], [1.45, .88, .36]];
  const labels = ['子午塔空中连廊', '中央商务区霓虹天桥', '云端玻璃廊桥'];

  chosen.forEach((br, idx) => {
    const { alongX, wallA, wallB, gap, cx, cz, minH } = br;
    const y = clamp(Math.min(20.0 + idx * 1.8, minH - 5.0), 20.0, 24.0);
    const w = 4.4;
    const totalLen = gap + 1.6; // Embedded 0.8m into BOTH towers — zero floating ends!
    const sx = alongX ? totalLen : w, sz = alongX ? w : totalLen;
    const glow = glows[idx % glows.length];
    const label = labels[idx % labels.length];
    const frame = [.14, .17, .23], steel = [.20, .23, .29], deckCol = [.24, .27, .33], glass = [.11, .21, .34], conc = [.30, .31, .35];

    const pt = (along, lat, dy) => alongX ? [cx + along, y + dy, cz + lat] : [cx + lat, y + dy, cz + along];
    const addSpanBox = (along, lat, dy, lenA, h, widL, col, emit) => {
      const p = pt(along, lat, dy);
      worldMB.addBox(p[0], p[1], p[2], alongX ? lenA : widL, h, alongX ? widL : lenA, col, emit || [0, 0, 0]);
    };
    const addSpanBevel = (along, lat, dy, lenA, h, widL, col) => {
      const p = pt(along, lat, dy);
      worldMB.addBevelBox(p[0], p[1], p[2], alongX ? lenA : widL, h, alongX ? widL : lenA, 0.06, col);
    };

    // 1. Main walkable deck, sleek vaulted roof & warm interior ceiling strip
    addSpanBevel(0, 0, -0.26, totalLen, 0.52, w, deckCol);
    addSpanBevel(0, 0, 3.55, totalLen + 0.2, 0.34, w + 0.36, frame);
    addSpanBox(0, 0, 3.34, gap - 0.6, 0.06, 0.72, C.warmEmit, [1.25, .92, .52]);
    addSpanBox(0, 0, 0.02, gap - 0.4, 0.03, w - 0.7, [.18, .20, .25]);

    // 2. Heavy concrete/steel wall-mount portal collars anchored at BOTH building walls
    for (const sEnd of [-1, 1]) {
      const aWall = sEnd * (gap * 0.5);
      addSpanBevel(aWall, 0, 1.65, 1.15, 4.75, w + 1.15, conc);
      addSpanBevel(aWall - sEnd * 0.55, 0, 1.65, 0.36, 4.35, w + 0.72, steel);
      // 45° diagonal steel support knee-braces anchored 5.5m down into both building walls!
      const braceReach = Math.min(5.2, gap * 0.34);
      for (const side of [-w * 0.44, w * 0.44]) {
        worldMB.addTube(pt(aWall + sEnd * 0.35, side, -5.5), pt(aWall - sEnd * braceReach, side, -0.45), 0.20, 0.16, 8, steel);
        worldMB.addTube(pt(aWall + sEnd * 0.35, side, -3.2), pt(aWall - sEnd * (braceReach * 0.55), side, -0.45), 0.11, 0.10, 6, frame);
        // Wall anchor steel plate
        addSpanBox(aWall + sEnd * 0.05, side, -5.45, 0.32, 0.95, 0.72, frame);
      }
      worldMB.addTube(pt(aWall - sEnd * braceReach * 0.5, -w * 0.44, -2.95), pt(aWall - sEnd * braceReach * 0.5, w * 0.44, -2.95), 0.11, 0.11, 6, steel);
    }

    // 3. Underslung steel Warren Truss lattice cross-bracing along entire span
    const trussH = 1.45;
    const tBay = 2.6;
    const nBays = Math.max(4, Math.floor((gap - 1.2) / tBay));
    const step = (gap - 1.2) / nBays;
    const aStart = -(gap - 1.2) * 0.5;
    for (const side of [-w * 0.42, w * 0.42]) {
      worldMB.addTube(pt(aStart, side, -0.48 - trussH), pt(-aStart, side, -0.48 - trussH), 0.13, 0.13, 6, steel);
      for (let k = 0; k < nBays; k++) {
        const a0 = aStart + k * step, a1 = a0 + step, am = (a0 + a1) * 0.5;
        worldMB.addTube(pt(a0, side, -0.48), pt(am, side, -0.48 - trussH), 0.085, 0.085, 5, frame);
        worldMB.addTube(pt(am, side, -0.48 - trussH), pt(a1, side, -0.48), 0.085, 0.085, 5, frame);
      }
    }
    for (let k = 0; k <= nBays; k++) {
      const a0 = aStart + k * step;
      worldMB.addTube(pt(a0, -w * 0.42, -0.48 - trussH), pt(a0, w * 0.42, -0.48 - trussH), 0.085, 0.085, 5, frame);
    }

    // 4. Tinted glass gallery walls, glowing neon rails & arched steel window mullions every 2.2m
    for (const side of [-1, 1]) {
      const lat = side * (w * 0.48);
      addSpanBox(0, lat, -0.52, gap - 0.6, 0.12, 0.14, glow, glow);
      addSpanBox(0, lat, 3.58, gap - 0.4, 0.14, 0.14, glow, glow);
      addSpanBox(0, lat, 1.55, gap - 0.4, 2.55, 0.08, glass, glow.map(v => v * 0.22));
      addSpanBox(0, lat, 0.48, gap - 0.4, 0.58, 0.12, frame);
    }
    for (let a = -gap * 0.5 + 1.6; a <= gap * 0.5 - 1.5; a += 2.2) {
      worldMB.addTube(pt(a, -w * 0.47, 0.0), pt(a, -w * 0.47, 3.45), 0.085, 0.085, 6, frame);
      worldMB.addTube(pt(a,  w * 0.47, 0.0), pt(a,  w * 0.47, 3.45), 0.085, 0.085, 6, frame);
      // Arched overhead rib frame
      worldMB.addTube(pt(a, -w * 0.47, 3.10), pt(a, -w * 0.22, 3.68), 0.075, 0.075, 5, steel);
      worldMB.addTube(pt(a, -w * 0.22, 3.68), pt(a,  w * 0.22, 3.68), 0.075, 0.075, 5, steel);
      worldMB.addTube(pt(a,  w * 0.22, 3.68), pt(a,  w * 0.47, 3.10), 0.075, 0.075, 5, steel);
    }

    // 5. Mid-span cantilevered glass observation bay
    const bayLen = Math.min(5.6, gap * 0.32), bayW = w + 1.55;
    addSpanBevel(0, 0, -0.22, bayLen, 0.48, bayW, steel);
    addSpanBevel(0, 0, 3.62, bayLen + 0.2, 0.30, bayW + 0.2, frame);
    for (const side of [-1, 1]) {
      const bLat = side * (bayW * 0.48);
      addSpanBox(0, bLat, 1.60, bayLen - 0.2, 2.75, 0.08, glass, glow.map(v => v * 0.32));
      addSpanBox(0, bLat, 3.62, bayLen, 0.14, 0.14, glow, glow);
      for (const endA of [-bayLen * 0.48, bayLen * 0.48]) {
        worldMB.addTube(pt(endA, bLat, 0.0), pt(endA, bLat, 3.55), 0.095, 0.095, 6, steel);
      }
    }

    addDeck(cx, cz, sx, sz, y, label);
    addHalo(cx, y + 1.6, cz, glow.map(v => Math.min(1.0, v * 0.72)), 4.8, 0, 0);
    extraLights.push({ p: [cx, y + 1.5, cz], c: glow.map(v => Math.min(1.0, v * 0.78)), r: 28 });
    const gOff = gap * 0.28;
    const p1 = pt(-gOff, 0, 1.8), p2 = pt(gOff, 0, 1.8);
    grappleNodes.push({ x: p1[0], y: p1[1], z: p1[2], kind: 'bridge', label });
    grappleNodes.push({ x: p2[0], y: p2[1], z: p2[2], kind: 'bridge', label });
    grappleNodes.push({ x: cx, y: y + 3.85, z: cz, kind: 'bridge', label });
  });
}

/* ---- Solid Grounded Urban Stunt Jump Ramps from STUNT_RAMPS ---- */
function makeStuntRamps() {
  if (typeof STUNT_RAMPS === 'undefined' || !STUNT_RAMPS.length) return;
  const deckCol = [.15, .17, .22], concCol = [.25, .26, .30], steelCol = [.18, .20, .25];
  const hazYel = [.96, .76, .14], hazBlk = [.08, .09, .12];

  for (let idx = 0; idx < STUNT_RAMPS.length; idx++) {
    const rm = STUNT_RAMPS[idx];
    const w = rm.w || 5.0, len = rm.len || 11.0, h = rm.h || 2.9;
    const fx = -Math.sin(rm.yaw), fz = -Math.cos(rm.yaw);
    const rx = Math.cos(rm.yaw), rz = -Math.sin(rm.yaw);
    const pt = (lat, along, y) => [rm.x + rx * lat + fx * along, y, rm.z + rz * lat + fz * along];
    const hw = w * 0.5, hl = len * 0.5;
    const accent = idx % 2 === 0 ? [.32, 1.15, 1.65] : [1.55, .36, 1.02];
    const accent2 = idx % 2 === 0 ? [1.55, .78, .28] : [.36, 1.25, 1.60];

    // 1. Full-depth solid grounded concrete/steel wedge structure reaching all the way to y = 0!
    const stations = [];
    for (let s = 0; s <= 5; s++) {
      const t = s / 5;
      const along = -hl + t * len;
      const yTop = Math.max(0.05, Math.pow(t, 1.06) * h);
      const yBot = 0.0;
      stations.push([
        pt(-hw, along, yBot), pt(hw, along, yBot),
        pt(hw, along, yTop), pt(-hw, along, yTop)
      ]);
    }
    worldMB.addLoft(stations, deckCol, [0, 0, 0], true, true, true);

    // 2. Heavy rear concrete abutment bulkhead & base plinth grounded at y = 0
    const rearMid = pt(0, hl + 0.16, h * 0.5);
    worldMB.addBox(rearMid[0], rearMid[1], rearMid[2], w + 0.64, h, 0.38, concCol, [0, 0, 0], rm.yaw);
    worldMB.addBox(rm.x, 0.06, rm.z, w + 0.85, 0.12, len + 0.65, concCol, [0, 0, 0], rm.yaw);

    // 3. Sleek continuous sloped parapet curbs + top neon rail + compact entry hazard bumper
    for (const side of [-1, 1]) {
      const curbLat = side * (hw + 0.18);
      const curbInner = curbLat - side * 0.14;
      const curbOuter = curbLat + side * 0.14;
      const curbRings = [];
      for (let s = 0; s <= 5; s++) {
        const t = s / 5;
        const along = -hl + t * len;
        const yTop = Math.pow(t, 1.06) * h + 0.26;
        curbRings.push([
          pt(curbInner, along, 0.0), pt(curbOuter, along, 0.0),
          pt(curbOuter, along, yTop), pt(curbInner, along, yTop)
        ]);
      }
      worldMB.addLoft(curbRings, concCol, [0, 0, 0], true, true, true);
      // Compact hazard bumper only at the low ramp entry
      const entryP = pt(curbLat, -hl + 0.36, 0.22);
      worldMB.addBevelBox(entryP[0], entryP[1], entryP[2], 0.34, 0.44, 0.72, 0.04, hazYel, [0, 0, 0], rm.yaw);
      const entryB = pt(curbLat, -hl + 0.78, 0.20);
      worldMB.addBox(entryB[0], entryB[1], entryB[2], 0.32, 0.38, 0.20, hazBlk, [0, 0, 0], rm.yaw);
      // Sleek illuminated top neon safety rail along both side parapets
      worldMB.addTube(pt(curbLat, -hl, 0.34), pt(curbLat, hl, h + 0.34), 0.075, 0.075, 6, accent, accent);

      // Twin launch-lip light pylons grounded at y = 0
      const pyl = pt(side * (hw + 0.34), hl - 0.12, 0);
      worldMB.addCylinder(pyl[0], 0.0, pyl[2], 0.18, 0.13, h + 1.05, 8, steelCol);
      worldMB.addSphere(pyl[0], h + 1.15, pyl[2], 0.22, 0.22, 0.22, 8, 6, accent2, accent2);
      addHalo(pyl[0], h + 1.15, pyl[2], accent2.map(v => Math.min(1.0, v * 0.75)), 2.4, 0, 0);

      // Low side-guard rail collider along outer edge (climbable: false, h: 1.2)
      const pA = pt(side * (hw + 0.32), -hl, 0);
      const pB = pt(side * (hw + 0.32),  hl, 0);
      const pad = 0.22;
      colliders.push({
        minX: Math.min(pA[0], pB[0]) - pad, maxX: Math.max(pA[0], pB[0]) + pad,
        minZ: Math.min(pA[2], pB[2]) - pad, maxZ: Math.max(pA[2], pB[2]) + pad,
        h: 1.2, climbable: false
      });
    }

    // 4. 4 Glowing Neon Chevron Strips across ramp deck pointing toward launch lip
    for (let k = 0; k < 4; k++) {
      const t0 = 0.16 + k * 0.21;
      const aTip = -hl + (t0 + 0.08) * len;
      const aWing = -hl + t0 * len;
      const yTip = Math.pow(clamp(t0 + 0.08, 0, 1), 1.06) * h + 0.04;
      const yWing = Math.pow(clamp(t0, 0, 1), 1.06) * h + 0.04;
      const chevCol = k === 3 ? accent2 : accent;
      worldMB.addTube(pt(-hw * 0.72, aWing, yWing), pt(0, aTip, yTip), 0.08, 0.08, 5, chevCol, chevCol);
      worldMB.addTube(pt(hw * 0.72, aWing, yWing), pt(0, aTip, yTip), 0.08, 0.08, 5, chevCol, chevCol);
    }

    const midLip = pt(0, hl, h + 0.2);
    extraLights.push({ p: [midLip[0], midLip[1] + 0.8, midLip[2]], c: accent.map(v => Math.min(1.0, v * 0.72)), r: 18 });
    reserve(rm.x, rm.z, Math.max(w, len) * 0.56);
  }
}

/* ---- Interactive Walk-In Landmarks: Cafe, Tuning Bay, Race Gantry & Penthouse Showroom ---- */
function makeInteractiveShops() {
  // 1. 余晖堂 · 古董黑胶咖啡馆 Terrace ([-48.0, -7.2])
  const cx = -48.0, cz = -7.2;
  worldMB.addFilletBox(cx, 0.05, cz, 9.2, 0.10, 4.2, 0.03, [.30, .24, .20]);
  addDeck(cx, cz, 9.2, 4.2, 0.10, '余晖堂露台');
  for (const tx of [-2.6, 2.6]) {
    worldMB.addLathe(cx + tx, 0.10, cz + 0.3, [[0.24, 0.0], [0.06, 0.08], [0.05, 0.68], [0.54, 0.72], [0.54, 0.76]], 12, C.wood);
    worldMB.addCylinder(cx + tx, 0.76, cz + 0.3, 0.035, 0.032, 1.55, 8, [.16, .14, .14]);
    worldMB.addLathe(cx + tx, 2.12, cz + 0.3, [[1.32, 0.0], [1.26, 0.06], [0.55, 0.32], [0.06, 0.44]], 12, [.38, .16, .18]);
    worldMB.addSphere(cx + tx, 0.88, cz + 0.3, 0.08, 0.11, 0.08, 8, 6, C.warmEmit, [1.55, .96, .42]);
  }
  worldMB.addTorus(cx, 3.65, cz - 1.55, 0.64, 0.05, 20, 6, 'z', [.82, .64, .34], [1.25, .82, .34]);
  worldMB.addOcta(cx, 3.65, cz - 1.55, 0.22, 0.34, 0.10, C.cyan, [.45, 1.35, 1.65]);
  addHalo(cx, 3.65, cz - 1.4, [1.0, .72, .36], 2.8, 0, 0);
  extraLights.push({ p: [cx, 3.2, cz], c: [1.0, .72, .38], r: 20 });
  shopNpcs.push({ x: cx, z: cz - 0.55, yaw: 0, color: [.42, .28, .22] });

  // 2. 新越车行 · 改装工坊 Tuning Bay ([50.5, -22.5])
  const gx = 50.5, gz = -22.5;
  worldMB.addCylinder(gx, 0.0, gz, 3.65, 3.85, 0.24, 28, [.16, .18, .24]);
  worldMB.addTorus(gx, 0.24, gz, 3.55, 0.06, 28, 6, 'y', C.cyan, [.42, 1.35, 1.75]);
  worldMB.addCylinder(gx, 0.24, gz, 3.45, 3.45, 0.03, 28, [.10, .12, .17]);
  addDeck(gx, gz, 7.2, 7.2, 0.27, '新越改装展台');
  for (const sz of [-3.6, 3.6]) {
    worldMB.addCylinder(gx + 3.1, 0.0, gz + sz, 0.18, 0.15, 4.4, 10, [.18, .20, .26]);
  }
  worldMB.addFilletBox(gx + 0.6, 4.48, gz, 6.8, 0.24, 8.4, 0.06, [.14, .16, .22]);
  worldMB.addBox(gx - 2.75, 4.48, gz, 0.10, 0.16, 8.2, C.cyan, [.45, 1.40, 1.85]);
  worldMB.addBox(gx + 0.6, 4.34, gz, 5.2, 0.04, 6.6, C.warmEmit, [.95, .95, 1.15]);
  for (let k = 0; k < 3; k++) worldMB.addTorus(gx + 2.8, 0.14 + k * 0.24, gz - 2.7, 0.34, 0.12, 12, 6, 'y', [.05, .05, .07]);
  worldMB.addFilletBox(gx + 2.8, 0.55, gz + 2.6, 0.65, 1.10, 1.15, 0.04, [.78, .16, .16]);
  addSignQuad([gx - 2.84, 5.05, gz], [0, 0, -1], [0, 1, 0], 5.6, 1.65, signCellRect(10, false), [.42, .92, 1.0]);
  addHalo(gx, 3.8, gz, [.38, .88, 1.05], 4.2, 0, 0);
  extraLights.push({ p: [gx, 4.1, gz], c: [.42, .88, 1.05], r: 24 });
  shopNpcs.push({ x: gx - 3.9, z: gz + 2.2, yaw: -Math.PI * 0.35, color: [.22, .48, .68] });

  // 3. 港湾霓虹街头赛起点拱门 ([31.0, 186.0])
  const rx = 31.0, rz = 186.0;
  for (const sz of [-6.0, 6.0]) {
    worldMB.addFilletBox(rx, 3.2, rz + sz, 0.65, 6.4, 0.65, 0.08, [.16, .17, .23]);
    worldMB.addBox(rx - 0.34, 3.2, rz + sz, 0.06, 5.6, 0.14, C.pink, [1.55, .36, 1.05]);
    addCollider(rx, rz + sz, 0.85, 0.85, 6.4, false);
  }
  worldMB.addFilletBox(rx, 6.45, rz, 0.92, 0.72, 12.8, 0.08, [.14, .15, .21]);
  for (let i = -2; i <= 2; i++) {
    const lc = i === 0 ? [.35, 1.0, .65] : [1.0, .36, .72];
    worldMB.addSphere(rx - 0.48, 6.45, rz + i * 1.6, 0.16, 0.22, 0.22, 8, 6, lc, [lc[0] * 1.6, lc[1] * 1.6, lc[2] * 1.6]);
  }
  addHalo(rx, 6.2, rz, [1.0, .38, .78], 4.8, 0, 0);
  shopNpcs.push({ x: rx + 2.2, z: rz - 6.4, yaw: Math.PI * 0.2, color: [.88, .28, .58] });

  // 4. 子午湾顶层豪宅 & 4-Turntable Supercar Showroom Plaza ([-12.0, 189.0]) overlooking the harbour!
  const px = -12.0, pz = 189.6;
  const obs = [.12, .14, .19], gold = [.96, .74, .34], goldEmit = [1.45, .96, .38], cyanEmit = [.38, 1.25, 1.65];
  // Two-step luxury marble & dark obsidian terrace podium
  worldMB.addBevelBox(px, 0.08, pz, 26.4, 0.16, 10.2, 0.05, [.18, .20, .26]);
  worldMB.addBevelBox(px, 0.22, pz, 24.8, 0.14, 9.0, 0.04, obs);
  worldMB.addBox(px, 0.29, pz - 4.46, 24.4, 0.05, 0.08, gold, goldEmit);
  worldMB.addBox(px, 0.29, pz + 4.46, 24.4, 0.05, 0.08, C.cyan, cyanEmit);
  addDeck(px, pz, 26.0, 10.0, 0.28, '子午湾豪宅超跑展厅');
  // 4 Illuminated Rotating Glass Supercar Turntables
  for (let i = 0; i < PENTHOUSE_TURNTABLES.length; i++) {
    const tt = PENTHOUSE_TURNTABLES[i];
    const ringEmit = i % 2 === 0 ? cyanEmit : goldEmit;
    worldMB.addCylinder(tt.x, 0.28, tt.z, 2.38, 2.48, 0.08, 28, [.14, .17, .24]);
    worldMB.addTorus(tt.x, 0.36, tt.z, 2.36, 0.055, 28, 6, 'y', i % 2 === 0 ? C.cyan : gold, ringEmit);
    worldMB.addCylinder(tt.x, 0.35, tt.z, 2.26, 2.26, 0.02, 24, [.08, .11, .16]);
    addHalo(tt.x, 0.55, tt.z, ringEmit.map(v => Math.min(1.0, v * 0.65)), 2.8, 0, 0);
  }
  // Sleek cantilevered glass-and-steel Penthouse Lounge Pavilion canopy & rear gallery columns
  for (const sx of [-11.6, -5.8, 0, 5.8, 11.6]) {
    worldMB.addCylinder(px + sx, 0.28, pz - 4.15, 0.18, 0.15, 4.9, 10, [.18, .20, .26]);
    worldMB.addBox(px + sx, 2.7, pz - 4.02, 0.06, 4.2, 0.06, gold, goldEmit);
  }
  worldMB.addFilletBox(px, 5.26, pz - 0.8, 25.2, 0.28, 7.6, 0.06, obs);
  worldMB.addBox(px, 5.10, pz - 0.8, 23.0, 0.05, 5.4, C.warmEmit, [1.05, .86, .58]);
  worldMB.addBox(px, 5.28, pz + 2.98, 25.0, 0.12, 0.10, gold, goldEmit);
  // Glass penthouse suite mezzanine box on west edge overlooking the harbour
  worldMB.addBevelBox(px - 9.2, 7.1, pz - 2.2, 7.6, 3.4, 4.4, 0.10, [.14, .18, .26]);
  worldMB.addBox(px - 9.2, 7.1, pz + 0.02, 6.8, 2.6, 0.06, [.18, .26, .34], [1.22, .84, .42]);
  worldMB.addBox(px - 9.2, 8.84, pz - 2.2, 8.0, 0.18, 4.8, gold, goldEmit);
  addDeck(px - 9.2, pz - 2.2, 8.0, 4.8, 8.95, '顶层豪宅露台');
  grappleNodes.push({ x: px - 9.2, y: 9.2, z: pz, kind: 'landmark', label: '子午湾顶层豪宅' });
  addSignQuad([px + 2.4, 6.1, pz + 3.05], [1, 0, 0], [0, 1, 0], 7.2, 1.8, signCellRect(1, false), [1.0, .82, .44]);
  extraLights.push({ p: [px, 4.6, pz + 0.5], c: [1.0, .78, .44], r: 30 });
  reserve(px, pz, 13.5);
  shopNpcs.push({ x: px + 11.4, z: pz + 2.8, yaw: Math.PI * 0.15, color: [.86, .72, .42] });

  // 5. Two Ground-Boarding Hot-Air Balloon Mooring Decks (Central Park & Harbour West Promenade)
  const addBalloonDock = (bx, bz, label) => {
    const brass = [.78, .62, .32], warmGlow = [1.52, .94, .42];
    worldMB.addCylinder(bx, 0.0, bz, 2.72, 2.60, 0.14, 24, C.wood);
    worldMB.addTorus(bx, 0.15, bz, 2.58, 0.06, 24, 6, 'y', brass, [.95, .68, .28]);
    worldMB.addCylinder(bx, 0.14, bz, 2.35, 2.35, 0.02, 20, C.woodDark);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI * 0.25;
      const lx = bx + Math.cos(a) * 2.35, lz = bz + Math.sin(a) * 2.35;
      worldMB.addCylinder(lx, 0.14, lz, 0.07, 0.055, 1.38, 8, brass);
      worldMB.addSphere(lx, 1.60, lz, 0.14, 0.18, 0.14, 8, 6, C.warmEmit, warmGlow);
      addHalo(lx, 1.60, lz, [1.0, .72, .38], 1.6, 0, 0);
    }
    addDeck(bx, bz, 5.2, 5.2, 0.14, label);
    extraLights.push({ p: [bx, 2.2, bz], c: [1.0, .72, .38], r: 18 });
    reserve(bx, bz, 4.2);
  };
  addBalloonDock(0, -118, '中央公园热气球登乘台');
  addBalloonDock(-34, 195.5, '子午湾海滨热气球登乘台');
}

function makeTrafficSignals() {
  trafficBulbSlots.length = 0;
  const pole = [.15, .17, .22], housing = [.07, .08, .11], darkLens = [.04, .045, .055];
  for (const rx of [-124, -62, 0, 62, 124]) for (const rz of [-124, -62, 0, 62, 124]) {
    // Opposite corners: NE (+1, -1) and SW (-1, +1), each carrying BOTH an NS arm & an EW arm for full 4-way control!
    for (const [sx, sz] of [[1, -1], [-1, 1]]) {
      const px = rx + sx * 5.8, pz = rz + sz * 5.8;
      if (hitsReserved(px, pz, 1.5)) continue;
      worldMB.addCylinder(px, 0, pz, 0.12, 0.09, 5.55, 8, pole);

      // 1. NS signal arm extending along X across oncoming NS lane (lens faces -sz toward oncoming NS traffic)
      const nsDirX = -sx;
      const nsTipX = px + nsDirX * 3.55;
      const nsBoxX = px + nsDirX * 2.55;
      const nsFaceZ = -sz; // NE (sz=-1) faces +Z (northbound); SW (sz=+1) faces -Z (southbound)
      worldMB.addTube([px, 5.38, pz], [nsTipX, 5.38, pz], 0.075, 0.055, 6, pole);
      worldMB.addFilletBox(nsBoxX, 5.34, pz, 1.18, 0.38, 0.30, 0.04, housing);
      // Unlit dark lens sockets (no baked glow!)
      for (const ox of [-0.36, 0, 0.36]) {
        worldMB.addSphere(nsBoxX + ox, 5.34, pz + nsFaceZ * 0.13, 0.10, 0.10, 0.04, 6, 5, darkLens);
      }
      trafficBulbSlots.push({
        ns: true,
        redPos:    [nsBoxX - 0.36, 5.34, pz + nsFaceZ * 0.18],
        yellowPos: [nsBoxX,        5.34, pz + nsFaceZ * 0.18],
        greenPos:  [nsBoxX + 0.36, 5.34, pz + nsFaceZ * 0.18]
      });

      // 2. EW signal arm extending along Z across oncoming EW lane (lens faces -sx toward oncoming EW traffic)
      const ewDirZ = -sz;
      const ewTipZ = pz + ewDirZ * 3.55;
      const ewBoxZ = pz + ewDirZ * 2.55;
      const ewFaceX = -sx; // NE (sx=+1) faces -X (eastbound); SW (sx=-1) faces +X (westbound)
      worldMB.addTube([px, 5.12, pz], [px, 5.12, ewTipZ], 0.075, 0.055, 6, pole);
      worldMB.addFilletBox(px, 5.08, ewBoxZ, 0.30, 0.38, 1.18, 0.04, housing);
      for (const oz of [-0.36, 0, 0.36]) {
        worldMB.addSphere(px + ewFaceX * 0.13, 5.08, ewBoxZ + oz, 0.04, 0.10, 0.10, 6, 5, darkLens);
      }
      trafficBulbSlots.push({
        ns: false,
        redPos:    [px + ewFaceX * 0.18, 5.08, ewBoxZ - 0.36],
        yellowPos: [px + ewFaceX * 0.18, 5.08, ewBoxZ],
        greenPos:  [px + ewFaceX * 0.18, 5.08, ewBoxZ + 0.36]
      });
    }
  }
}

/* ---- street lamps ---- */
function addLamp(x, z, rot, color, range = 22) {
  lampInstances.push({ x, z, m: m4chain(m4T(x, 0, z), m4RY(rot)) });
  const lx = x + Math.cos(rot) * 1.68, lz = z - Math.sin(rot) * 1.68;
  const lc = color || [1.0, .64, .34];
  lamps.push({ p: [lx, 5.28, lz], c: lc, r: range });
  addHalo(lx, 5.30, lz, lc, 1.35, 0, 0);
  addHalo(lx, 5.26, lz, lc, 3.0, 5.15, 1);
}

function makeLamps() {
  const warm = [1.0, .64, .34];
  for (const rx of ROADS) for (const zc of CENTERS) for (const side of [-1, 1]) {
    const x = rx + side * 6.8;
    if (Math.abs(x) > 194.5) continue;
    addLamp(x, zc, side > 0 ? Math.PI : 0, warm, 23);
  }
  for (const rz of ROADS) for (const xc of CENTERS) for (const side of [-1, 1]) {
    const z = rz + side * 6.8;
    if (Math.abs(z) > 194.5) continue;
    addLamp(xc, z, side > 0 ? Math.PI / 2 : -Math.PI / 2, warm, 23);
  }
}

/* ---- trees ---- */
function pushTree(x, z, scale, rot) {
  const d = cityDistrictAt(x, z);
  let tint;
  if (d === 'old' || d === 'market') {
    const warm = treeRng() < 0.45;
    tint = warm ? [1.28 + treeRng() * .16, .95 + treeRng() * .10, .68 + treeRng() * .08]
                : [.96 + treeRng() * .12, .94 + treeRng() * .10, .82 + treeRng() * .10];
  } else if (d === 'park') {
    tint = [.86 + treeRng() * .16, .96 + treeRng() * .14, .88 + treeRng() * .14];
  } else {
    tint = [.88 + treeRng() * .12, .92 + treeRng() * .10, .90 + treeRng() * .12];
  }
  treeInstances.push({ x, z, s: scale, m: m4chain(m4T(x, 0, z), m4RY(rot), m4S(scale, scale, scale)), c: tint });
}
function treeTooClose(x, z, minD) {
  for (const t of treeInstances) { const dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < minD * minD) return true; }
  return false;
}
function makeTrees() {
  const parkBlocks = [[0, 2], [0, 3], [1, 2], [1, 3]];
  for (const [r, c] of parkBlocks) {
    const cx = CENTERS[c], cz = CENTERS[r];
    let placed = 0, tries = 0;
    while (placed < 15 && tries < 500) {
      tries++;
      const x = cx + rr(treeRng, -21.4, 21.4), z = cz + rr(treeRng, -21.4, 21.4);
      if (Math.abs(x - cx) < 3.3 || Math.abs(z - cz) < 3.3) continue;
      if (hitsReserved(x, z, 2.2) || treeTooClose(x, z, 3.2)) continue;
      if (r === 0 && c === 2 && Math.hypot(x + 42, z + 163) < 9.6) continue;
      if (r === 0 && c === 3 && Math.hypot(x - 43, z + 166) < 7.2) continue;
      pushTree(x, z, rr(treeRng, .86, 1.36), treeRng() * TAU);
      placed++;
    }
  }
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const cx = CENTERS[c], cz = CENTERS[r];
    for (let n = 0; n < 2; n++) {
      if (treeRng() > .72) continue;
      const edge = Math.floor(treeRng() * 4), t = rr(treeRng, -16.5, 16.5), d = 24.8;
      let x, z;
      if (edge === 0) { x = cx + t; z = cz - d; }
      else if (edge === 1) { x = cx + d; z = cz + t; }
      else if (edge === 2) { x = cx + t; z = cz + d; }
      else { x = cx - d; z = cz + t; }
      if (hitsReserved(x, z, 1.7) || treeTooClose(x, z, 4.0)) continue;
      let nearLamp = false;
      for (const l of lampInstances) { if (Math.abs(l.x - x) < 2.2 && Math.abs(l.z - z) < 2.2) { nearLamp = true; break; } }
      if (nearLamp) continue;
      pushTree(x, z, rr(treeRng, .62, .88), treeRng() * TAU);
    }
  }
  for (const [x, z, s] of extraTrees) {
    if (hitsReserved(x, z, 1.0)) continue;
    pushTree(x, z, s, treeRng() * TAU);
  }
}

/* ---- shop signs & mega billboards ---- */
function buildingFaceData(info, face) {
  if (face.axis === 'x') {
    return { normal: [face.sign, 0, 0], right: [0, 0, -face.sign], width: info.d, x: info.cx + face.sign * (info.w / 2 + 0.1), z: info.cz };
  }
  return { normal: [0, 0, face.sign], right: [face.sign, 0, 0], width: info.w, x: info.cx, z: info.cz + face.sign * (info.d / 2 + 0.1) };
}

function attachSigns() {
  const warmSignTints = [[1.0, .84, .52], [1.0, .64, .44], [1.0, .74, .42], [.98, .58, .48], [1.0, .88, .66]];
  const mountBladeBracket = (bx, bz, nx, nz, y, bh) => {
    const iron = [.10, .11, .14];
    for (const dy of [-bh * 0.34, bh * 0.34]) {
      worldMB.addTube([bx - nx * 0.08, y + dy, bz - nz * 0.08], [bx + nx * 0.24, y + dy, bz + nz * 0.24], 0.032, 0.032, 5, iron);
    }
  };
  for (const info of buildingInfos) {
    if (info.landmark || info.style === 5) continue;
    const sec0H = (info.sections && info.sections[0]) ? info.sections[0].h : info.h;
    if (info.showcase) {
      const fS = buildingFaceData(info, { axis: 'z', sign: 1 });
      const fW = buildingFaceData(info, { axis: 'x', sign: -1 });
      worldMB.addBox(fW.x - 0.08, 6.4, fW.z + 1.8, 0.12, 2.55, 5.0, [.08, .09, .13]);
      worldMB.addBox(fS.x - 2.9, 6.4, fS.z + 0.08, 4.4, 2.25, 0.12, [.08, .09, .13]);
      addSignQuad([fW.x - 0.16, 6.4, fW.z + 1.8], fW.right, [0, 1, 0], 4.8, 2.35, signCellRect(9, false), [1.0, .84, .54]);
      addSignQuad([fS.x - 2.9, 6.4, fS.z + 0.16], fS.right, [0, 1, 0], 4.2, 2.05, signCellRect(9, false), [1.0, .84, .54]);
      const bx = info.cx - info.w / 2 - 0.12, bz = info.cz + info.d / 2 + 0.12;
      mountBladeBracket(bx, bz, -0.7, 0.7, 9.2, 3.8);
      addSignQuad([bx - 0.65, 9.2, bz + 0.65], [-0.707, 0, 0.707], [0, 1, 0], 1.45, 3.8, signCellRect(6, true), [1.0, .62, .44]);
      continue;
    }
    const prob = info.style === 0 ? .58 : info.style === 1 ? .76 : info.style === 2 ? .84 : info.style === 3 ? .64 : .46;
    if (signRng() > prob) continue;
    const faces = [];
    if (info.ox) faces.push({ axis: 'x', sign: info.ox });
    if (info.oz) faces.push({ axis: 'z', sign: info.oz });
    if (!faces.length) continue;
    const face = faces[Math.floor(signRng() * faces.length)];
    const fd = buildingFaceData(info, face);
    const sw = Math.min(5.6, fd.width - 2.0);
    if (sw < 2.6) continue;
    const sh = sw * 0.48;
    const yLow = 4.6 + sh / 2;
    const yHigh = sec0H - 1.0 - sh / 2;
    if (yHigh < yLow) continue;
    const j = rr(signRng, -(fd.width - sw) / 2 + 0.5, (fd.width - sw) / 2 - 0.5);
    const yMin = Math.min(info.style === 0 ? 9.5 : 5.4, yHigh);
    const yMax = info.style === 0 ? Math.min(26, yHigh) : Math.min(8.2, yHigh);
    const y = clamp(rr(signRng, yMin, Math.max(yMin + .2, yMax)), yLow, yHigh);
    const cx = fd.x + fd.normal[0] * 0.14 + fd.right[0] * j, cz = fd.z + fd.normal[2] * 0.14 + fd.right[2] * j;
    // Thin dark metallic backing plate behind horizontal wall sign
    const backX = fd.x + fd.normal[0] * 0.06 + fd.right[0] * j, backZ = fd.z + fd.normal[2] * 0.06 + fd.right[2] * j;
    const rot = face.axis === 'x' ? Math.PI / 2 : 0;
    worldMB.addBox(backX, y, backZ, sw + 0.18, sh + 0.18, 0.10, [.08, .09, .13], [0, 0, 0], rot);
    const tint = (info.style === 1 || info.style === 2) ? pick(signRng, warmSignTints) : pick(signRng, SIGN_TINTS);
    addSignQuad([cx, y, cz], fd.right, [0, 1, 0], sw, sh, signCellRect(Math.floor(signRng() * SIGN_H.length), false), tint);
    if (signRng() < .48 && sec0H > 11.0) {
      const bw = 1.42, bh = 3.7;
      const bLow = 5.4 + bh / 2;
      const bHigh = sec0H - 1.0 - bh / 2;
      if (bHigh > bLow) {
        const end = signRng() < .5 ? 1 : -1;
        const along = end * (fd.width / 2 - 0.85);
        const baseX = fd.x + fd.right[0] * along, baseZ = fd.z + fd.right[2] * along;
        const y2 = rr(signRng, Math.min(7.6, bHigh), Math.min(13.2, bHigh));
        const out = 0.24 + bw / 2;
        const center = [baseX + fd.normal[0] * out, y2, baseZ + fd.normal[2] * out];
        mountBladeBracket(baseX, baseZ, fd.normal[0], fd.normal[2], y2, bh);
        const bTint = (info.style === 1 || info.style === 2) ? pick(signRng, warmSignTints) : pick(signRng, SIGN_TINTS);
        addSignQuad(center, fd.normal, [0, 1, 0], bw, bh, signCellRect(Math.floor(signRng() * SIGN_V.length), true), bTint);
      }
    }
  }
  const t = landmarks.towerInfo;
  if (t) {
    addSignQuad([t.cx + t.w / 2 + 0.14, 7.4, t.cz], [0, 0, -1], [0, 1, 0], 11.5, 5.75, signCellRect(10, false), [0.45, .84, 1.0]);
    addSignQuad([t.cx, 122, t.cz + 7.12], [1, 0, 0], [0, 1, 0], 11.0, 5.5, signCellRect(11, false), [1.0, .62, .34]);
  }
  const tc = landmarks.clock;
  if (tc) addSignQuad([tc.tx + 4.3 + 0.86, 17.5, tc.tz], [1, 0, 0], [0, 1, 0], 1.7, 4.4, signCellRect(7, true), [1.0, .66, .36]);
}

function attachBillboards() {
  const steel = [.12, .14, .19], cabCol = [.08, .10, .14], catCol = [.16, .18, .23];
  const wallCandidates = [];
  for (const info of buildingInfos) {
    if (info.landmark || info.style === 5 || info.showcase) continue;
    const sec0 = (info.sections && info.sections[0]) ? info.sections[0] : { y: 0, w: info.w, d: info.d, h: info.h };
    if (sec0.h < 13.5) continue;
    const faces = [];
    if (info.ox) faces.push({ axis: 'x', sign: info.ox, faceWidth: sec0.d });
    if (info.oz) faces.push({ axis: 'z', sign: info.oz, faceWidth: sec0.w });
    for (const f of faces) {
      if (f.faceWidth >= 11.2) {
        const distCore = Math.hypot(info.cx - 10, info.cz + 10);
        wallCandidates.push({ info, sec0, face: f, score: sec0.h * 0.4 + f.faceWidth * 2.0 - distCore * 0.25 });
      }
    }
  }
  wallCandidates.sort((a, b) => b.score - a.score);

  const placedCoords = [];
  const usedBuildings = new Set();
  let panelIdx = 0;

  // 1. Mount 10-12 Wall-Anchored Mega LED Billboards strictly onto real sec0 building facades
  for (const cand of wallCandidates) {
    if (placedCoords.length >= 12) break;
    const { info, sec0, face } = cand;
    if (usedBuildings.has(info)) continue;
    if (placedCoords.some(p => Math.hypot(p[0] - info.cx, p[1] - info.cz) < 42.0)) continue;

    const isX = face.axis === 'x';
    const bw = Math.min(11.6, face.faceWidth - 2.0);
    const bh = bw * 0.56;
    const yLow = 5.2 + bh * 0.5, yHigh = sec0.h - 1.1 - bh * 0.5;
    if (yHigh < yLow) continue;
    const cy = clamp(sec0.h * 0.58, yLow, yHigh);

    const nx = isX ? face.sign : 0, nz = isX ? 0 : face.sign;
    const right = isX ? [0, 0, -face.sign] : [face.sign, 0, 0];
    const wallX = isX ? info.cx + face.sign * (sec0.w * 0.5) : info.cx;
    const wallZ = isX ? info.cz : info.cz + face.sign * (sec0.d * 0.5);
    const pt = (along, out, y) => [wallX + right[0] * along + nx * out, y, wallZ + right[2] * along + nz * out];

    // 3D dark steel cabinet frame anchored into the wall face
    const cab = pt(0, 0.08, cy);
    worldMB.addFilletBox(cab[0], cab[1], cab[2], isX ? 0.26 : bw + 0.56, bh + 0.56, isX ? bw + 0.56 : 0.26, 0.05, cabCol);
    // Heavy top & bottom steel wall-brackets embedded into the facade
    for (const along of [-bw * 0.38, 0, bw * 0.38]) {
      for (const dy of [-bh * 0.46, bh * 0.46]) {
        worldMB.addTube(pt(along, -0.35, cy + dy), pt(along, 0.20, cy + dy), 0.08, 0.08, 6, steel);
      }
    }
    // Lower maintenance catwalk with railing & wall-anchored diagonal struts
    const catY = cy - bh * 0.5 - 0.34;
    const catC = pt(0, 0.44, catY);
    worldMB.addBox(catC[0], catC[1], catC[2], isX ? 0.84 : bw + 0.4, 0.10, isX ? bw + 0.4 : 0.84, catCol);
    worldMB.addTube(pt(-bw * 0.5, 0.84, catY + 0.82), pt(bw * 0.5, 0.84, catY + 0.82), 0.035, 0.035, 5, steel);
    for (const along of [-bw * 0.46, 0, bw * 0.46]) {
      worldMB.addTube(pt(along, 0.84, catY), pt(along, 0.84, catY + 0.84), 0.035, 0.035, 5, steel);
      worldMB.addTube(pt(along, -0.15, catY - 0.78), pt(along, 0.80, catY - 0.04), 0.055, 0.055, 5, steel);
    }

    const screenC = pt(0, 0.22, cy);
    const panel = panelIdx++ % 2;
    const rect = panel === 0 ? [0.005, 0.01, 0.495, 0.99] : [0.505, 0.01, 0.995, 0.99];
    addSignQuad(screenC, right, [0, 1, 0], bw, bh, rect, [1.0, 1.0, 1.0], billboardBatch);

    usedBuildings.add(info);
    placedCoords.push([info.cx, info.cz]);
  }

  // 2. Mount 2 Rooftop LED Screens with sturdy 3D steel A-frame truss legs bolted directly onto flat roofs!
  let roofCount = 0;
  const roofPlaced = [];
  for (const info of buildingInfos) {
    if (roofCount >= 2) break;
    if (info.landmark || info.style === 5 || info.showcase || usedBuildings.has(info)) continue;
    if (!info.sections || info.sections.length !== 1) continue;
    if (info.w < 11.5 || info.d < 10.5 || info.h < 11 || info.h > 22) continue;
    if (roofPlaced.some(p => Math.hypot(p[0] - info.cx, p[1] - info.cz) < 60.0)) continue;

    const faceZ = info.oz || 1;
    const bw = Math.min(10.6, info.w - 1.8);
    const bh = bw * 0.54;
    const roofY = info.h;
    const cy = roofY + bh * 0.5 + 1.1;
    const right = [faceZ, 0, 0];
    const nz = faceZ;
    const zFront = info.cz + nz * (info.d * 0.24);
    const zBack = zFront - nz * 2.4;

    // 3D steel cabinet frame
    worldMB.addFilletBox(info.cx, cy, zFront - nz * 0.14, bw + 0.56, bh + 0.56, 0.28, 0.05, cabCol);
    // Sturdy 3D steel A-frame truss legs bolted directly onto the roof slab (y = roofY)
    for (const lx of [-bw * 0.38, 0, bw * 0.38]) {
      const px = info.cx + lx;
      // Vertical front truss post
      worldMB.addTube([px, roofY, zFront - nz * 0.16], [px, cy + bh * 0.44, zFront - nz * 0.16], 0.11, 0.09, 6, steel);
      // Angled rear A-frame diagonal brace down to roof
      worldMB.addTube([px, cy + bh * 0.40, zFront - nz * 0.22], [px, roofY, zBack], 0.10, 0.09, 6, steel);
      // Mid horizontal tie & roof footplate
      worldMB.addTube([px, roofY + 1.1, zFront - nz * 0.16], [px, roofY + 1.1, lerp(zFront, zBack, 0.72)], 0.07, 0.07, 5, steel);
      worldMB.addBox(px, roofY + 0.08, zFront - nz * 0.16, 0.48, 0.16, 0.48, catCol);
      worldMB.addBox(px, roofY + 0.08, zBack, 0.48, 0.16, 0.48, catCol);
    }
    worldMB.addTube([info.cx - bw * 0.40, roofY + 1.1, zFront - nz * 0.16], [info.cx + bw * 0.40, roofY + 1.1, zFront - nz * 0.16], 0.08, 0.08, 5, steel);

    const panel = panelIdx++ % 2;
    const rect = panel === 0 ? [0.005, 0.01, 0.495, 0.99] : [0.505, 0.01, 0.995, 0.99];
    addSignQuad([info.cx, cy, zFront + nz * 0.04], right, [0, 1, 0], bw, bh, rect, [1.0, 1.0, 1.0], billboardBatch);

    usedBuildings.add(info);
    roofPlaced.push([info.cx, info.cz]);
    roofCount++;
  }
}

/* ---- 3D architectural facade detailing, helipads & antennas ---- */
function addDentilCornice(cx, yTop, cz, w, d, stoneCol, dentils = true) {
  const darkStone = stoneCol.map(v => v * 0.78), capCol = stoneCol.map(v => Math.min(1, v * 1.12));
  worldMB.addBox(cx, yTop - 0.56, cz, w + 0.24, 0.14, d + 0.24, darkStone);
  if (dentils) {
    const step = 0.86;
    const nx = Math.max(4, Math.round(w / step)), nz = Math.max(4, Math.round(d / step));
    for (let i = 0; i < nx; i++) {
      const px = cx - w / 2 + (i + 0.5) * (w / nx);
      worldMB.addBox(px, yTop - 0.34, cz - d / 2 - 0.12, 0.24, 0.26, 0.28, darkStone);
      worldMB.addBox(px, yTop - 0.34, cz + d / 2 + 0.12, 0.24, 0.26, 0.28, darkStone);
    }
    for (let i = 0; i < nz; i++) {
      const pz = cz - d / 2 + (i + 0.5) * (d / nz);
      worldMB.addBox(cx - w / 2 - 0.12, yTop - 0.34, pz, 0.28, 0.26, 0.24, darkStone);
      worldMB.addBox(cx + w / 2 + 0.12, yTop - 0.34, pz, 0.28, 0.26, 0.24, darkStone);
    }
  }
  worldMB.addBox(cx, yTop - 0.08, cz, w + 0.76, 0.26, d + 0.76, stoneCol);
  const pt = 0.32, ph = 0.54;
  worldMB.addBox(cx, yTop + ph / 2 + 0.04, cz - d / 2 + pt / 2, w + 0.12, ph, pt, darkStone);
  worldMB.addBox(cx, yTop + ph / 2 + 0.04, cz + d / 2 - pt / 2, w + 0.12, ph, pt, darkStone);
  worldMB.addBox(cx - w / 2 + pt / 2, yTop + ph / 2 + 0.04, cz, pt, ph, d - pt * 2, darkStone);
  worldMB.addBox(cx + w / 2 - pt / 2, yTop + ph / 2 + 0.04, cz, pt, ph, d - pt * 2, darkStone);
  worldMB.addBox(cx, yTop + ph + 0.08, cz - d / 2 + pt / 2, w + 0.24, 0.09, pt + 0.12, capCol);
  worldMB.addBox(cx, yTop + ph + 0.08, cz + d / 2 - pt / 2, w + 0.24, 0.09, pt + 0.12, capCol);
  worldMB.addBox(cx - w / 2 + pt / 2, yTop + ph + 0.08, cz, pt + 0.12, 0.09, d - pt * 1.4, capCol);
  worldMB.addBox(cx + w / 2 - pt / 2, yTop + ph + 0.08, cz, pt + 0.12, 0.09, d - pt * 1.4, capCol);
}

function addStorefrontFrame(info, groundH) {
  const stone = [.47, .43, .40], stoneHi = [.55, .51, .47], stoneDark = [.32, .30, .29];
  const { cx, cz, w, d } = info;
  worldMB.addBox(cx, 0.24, cz, w + 0.22, 0.48, d + 0.22, stoneDark);
  worldMB.addBox(cx, groundH - 0.14, cz, w + 0.30, 0.16, d + 0.30, stoneDark);
  worldMB.addBevelBox(cx, groundH + 0.06, cz, w + 0.60, 0.25, d + 0.60, 0.045, stoneHi);
  worldMB.addBox(cx, groundH + 0.22, cz, w + 0.38, 0.09, d + 0.38, stone);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = cx + sx * (w / 2 - 0.14), pz = cz + sz * (d / 2 - 0.14);
    worldMB.addBevelBox(px, groundH / 2, pz, 0.64, groundH, 0.64, 0.06, stone);
    worldMB.addBevelBox(px, 0.28, pz, 0.74, 0.56, 0.74, 0.05, stoneHi);
    worldMB.addBevelBox(px, groundH - 0.28, pz, 0.72, 0.22, 0.72, 0.04, stoneHi);
  }
  const isMasonry = info.style === 1 || info.style === 2 || info.style === 3;
  const sBay = isMasonry ? 2.65 : 3.4;
  const faces = [];
  if (info.ox) faces.push({ axis: 'x', sign: info.ox });
  if (info.oz) faces.push({ axis: 'z', sign: info.oz });
  for (const face of faces) {
    const isX = face.axis === 'x';
    const width = isX ? d : w;
    const rot = isX ? Math.PI / 2 : 0;
    const nx = isX ? face.sign : 0, nz = isX ? 0 : face.sign;
    for (let a = sBay; a < width - 0.95; a += sBay) {
      const px = isX ? cx + face.sign * (w / 2 + 0.08) : (cx - w / 2 + a);
      const pz = isX ? (cz - d / 2 + a) : cz + face.sign * (d / 2 + 0.08);
      worldMB.addBevelBox(px, groundH / 2, pz, 0.36, groundH - 0.14, 0.28, 0.035, stone, [0, 0, 0], rot);
      worldMB.addBevelBox(px, groundH - 0.30, pz, 0.45, 0.17, 0.34, 0.03, stoneHi, [0, 0, 0], rot);
    }
    const doorA = clamp(sBay * 1.5, 1.2, width - 1.2);
    const dx = isX ? cx + face.sign * (w / 2 + 0.18) : (cx - w / 2 + doorA);
    const dz = isX ? (cz - d / 2 + doorA) : cz + face.sign * (d / 2 + 0.18);
    worldMB.addSphere(dx, groundH - 0.42, dz, 0.12, 0.08, 0.12, 8, 5, C.warmEmit, [1.58, 1.04, .48]);
    if (info.style === 0 && width >= 10) {
      const mx = isX ? cx + face.sign * (w / 2 + 0.95) : cx;
      const mz = isX ? cz : cz + face.sign * (d / 2 + 0.95);
      worldMB.addBevelBox(mx, groundH - 0.52, mz, isX ? 1.85 : 4.2, 0.18, isX ? 4.2 : 1.85, 0.03, [.15, .17, .21]);
      for (const s of [-1.55, 1.55]) {
        const rx = isX ? cx + face.sign * (w / 2 + 0.05) : cx + s;
        const rz = isX ? cz + s : cz + face.sign * (d / 2 + 0.05);
        worldMB.addTube([rx, groundH + 0.35, rz], [rx + nx * 1.65, groundH - 0.48, rz + nz * 1.65], 0.032, 0.032, 5, [.26, .28, .33]);
      }
      worldMB.addBox(mx, groundH - 0.62, mz, isX ? 1.15 : 3.2, 0.03, isX ? 3.2 : 1.15, C.warmEmit, [1.25, .86, .44]);
    }
    if (isMasonry && (info.cz > 95 || info.style === 2 || (info.seed % 3 < 1.25)) && !info.showcase) {
      const awCol = (info.seed % 2 < 1.0) ? [.10, .25, .23] : [.34, .14, .15];
      const trimCol = [.84, .78, .66];
      const iron = [.12, .13, .16];
      for (let a = sBay * 0.5; a < width - 1.35; a += sBay * 2.0) {
        const awW = sBay * 0.90;
        const baseX = isX ? cx + face.sign * (w / 2 + 0.04) : (cx - w / 2 + a);
        const baseZ = isX ? (cz - d / 2 + a) : cz + face.sign * (d / 2 + 0.04);
        const tx = isX ? 0 : 1, tz = isX ? 1 : 0;
        const steps = [[0.0, 0.56], [0.34, 0.50], [0.68, 0.32], [0.96, 0.05], [0.96, -0.18]];
        for (let st = 0; st < steps.length - 1; st++) {
          const [o0, y0] = steps[st], [o1, y1] = steps[st + 1];
          const ym = groundH - 1.02 + (y0 + y1) * 0.5;
          const colUse = (st === steps.length - 2) ? trimCol : awCol;
          if (st === steps.length - 2) {
            worldMB.addBox(baseX + nx * o1, ym, baseZ + nz * o1, isX ? 0.04 : awW, 0.22, isX ? awW : 0.04, colUse);
          } else {
            const p00 = [baseX + nx * o0 - tx * awW * 0.5, groundH - 1.02 + y0, baseZ + nz * o0 - tz * awW * 0.5];
            const p10 = [baseX + nx * o0 + tx * awW * 0.5, groundH - 1.02 + y0, baseZ + nz * o0 + tz * awW * 0.5];
            const p11 = [baseX + nx * o1 + tx * awW * 0.5, groundH - 1.02 + y1, baseZ + nz * o1 + tz * awW * 0.5];
            const p01 = [baseX + nx * o1 - tx * awW * 0.5, groundH - 1.02 + y1, baseZ + nz * o1 - tz * awW * 0.5];
            mbTri(worldMB, p00, p10, p11, colUse); mbTri(worldMB, p00, p11, p01, colUse);
            mbTri(worldMB, p00, p11, p10, colUse); mbTri(worldMB, p00, p01, p11, colUse);
          }
        }
        for (const s of [-awW * 0.44, awW * 0.44]) {
          worldMB.addTube([baseX + tx * s, groundH - 1.44, baseZ + tz * s], [baseX + tx * s + nx * 0.94, groundH - 0.98, baseZ + tz * s + nz * 0.94], 0.022, 0.022, 4, iron);
        }
      }
    }
  }
}

function addFacadeWindowRelief(info, groundH, fl) {
  const { cx, cz, w, d, h, style } = info;
  const isMasonry = style === 1 || style === 2 || style === 3;
  if (isMasonry) {
    const bay = style === 1 ? 2.18 : style === 2 ? 2.22 : 2.38;
    const sillW = bay * 0.66;
    const stone = [.47, .43, .40], stoneHi = [.54, .50, .46];
    const topM = h - 0.85;
    const faces = [];
    if (info.ox) faces.push({ axis: 'x', sign: info.ox });
    if (info.oz) faces.push({ axis: 'z', sign: info.oz });
    for (const face of faces) {
      const isX = face.axis === 'x';
      const width = isX ? d : w;
      const nCols = Math.floor(width / bay);
      const nFloors = Math.floor((topM - groundH - 0.15) / fl);
      for (let k = 0; k < nFloors; k++) {
        const ySill = groundH + k * fl + 0.185 * fl;
        const yLint = groundH + k * fl + 0.835 * fl;
        if (yLint > topM + 0.15) continue;
        for (let i = 0; i < nCols; i++) {
          const a = (i + 0.5) * bay;
          if (a < 0.58 + 0.22 * bay || width - a < 0.58 + 0.22 * bay) continue;
          const px = isX ? cx + face.sign * (w / 2 + 0.065) : (cx - w / 2 + a);
          const pz = isX ? (cz - d / 2 + a) : cz + face.sign * (d / 2 + 0.065);
          worldMB.addBox(px, ySill, pz, isX ? 0.15 : sillW, 0.13, isX ? sillW : 0.15, stoneHi);
          worldMB.addBox(px, yLint, pz, isX ? 0.13 : sillW * 1.04, 0.16, isX ? sillW * 1.04 : 0.13, stone);
        }
      }
    }
    if (info.showcase || (style === 1 && info.seed % 3 < 1.2)) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        for (let y = groundH + 0.65; y < h - 1.1; y += 0.92) {
          const odd = Math.round(y) % 2 === 0;
          const qx = cx + sx * (w / 2 - 0.02), qz = cz + sz * (d / 2 - 0.02);
          worldMB.addBox(qx, y, qz, odd ? 0.44 : 0.28, 0.36, odd ? 0.28 : 0.44, stone);
        }
      }
    }
  } else if (style === 0 && h > 40) {
    const finCol = [.34, .34, .38];
    const secs = info.sections || [{ y: 0, w, d, h }];
    for (const s of secs) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        worldMB.addBox(cx + sx * (s.w / 2 - 0.06), s.y + s.h * 0.5, cz + sz * (s.d / 2 - 0.06), 0.46, s.h, 0.46, finCol);
      }
    }
  }
}

function addFireEscape(info, face, groundH, fl) {
  const nFloors = Math.floor((info.h - groundH - 0.9) / fl);
  if (nFloors < 2) return;
  const fd = buildingFaceData(info, face);
  const feW = Math.min(4.6, fd.width - 2.4);
  if (feW < 2.8) return;
  const feD = 1.10, iron = [.085, .092, .112];
  const rot = face.axis === 'x' ? Math.PI / 2 : 0;
  const shift = info.showcase ? 2.4 : ((fd.width > feW + 3.2) ? (info.seed % 2 > 1 ? -1.1 : 1.1) : 0);
  const baseX = fd.x + fd.right[0] * shift, baseZ = fd.z + fd.right[2] * shift;
  const nx = fd.normal[0], nz = fd.normal[2], rx = fd.right[0], rz = fd.right[2];
  const pt = (along, out, y) => [baseX + rx * along + nx * out, y, baseZ + rz * along + nz * out];

  for (let k = 0; k < nFloors; k++) {
    const y = groundH + 0.16 + k * fl;
    const mid = pt(0, feD * 0.5, y);
    worldMB.addBox(mid[0], mid[1], mid[2], feW, 0.09, feD, iron, [0, 0, 0], rot);
    for (const sx of [-feW * 0.42, 0, feW * 0.42]) {
      worldMB.addTube(pt(sx, 0.0, y - 0.72), pt(sx, feD * 0.92, y - 0.04), 0.032, 0.032, 4, iron);
    }
    const rH = 0.96;
    worldMB.addTube(pt(-feW / 2, feD, y + rH), pt(feW / 2, feD, y + rH), 0.032, 0.032, 4, iron);
    worldMB.addTube(pt(-feW / 2, feD, y + rH * 0.5), pt(feW / 2, feD, y + rH * 0.5), 0.022, 0.022, 4, iron);
    for (const s of [-1, 1]) {
      worldMB.addTube(pt(s * feW / 2, 0.02, y + rH), pt(s * feW / 2, feD, y + rH), 0.032, 0.032, 4, iron);
      worldMB.addTube(pt(s * feW / 2, feD, y), pt(s * feW / 2, feD, y + rH), 0.032, 0.032, 4, iron);
    }
    const posts = Math.max(4, Math.round(feW / 0.55));
    for (let p = 1; p < posts; p++) {
      const a = -feW / 2 + (p / posts) * feW;
      worldMB.addTube(pt(a, feD, y + 0.04), pt(a, feD, y + rH), 0.018, 0.018, 4, iron);
    }
    if (k < nFloors - 1) {
      const dir = (k % 2 === 0) ? 1 : -1;
      const a0 = -dir * feW * 0.36, a1 = dir * feW * 0.36;
      const yNext = y + fl;
      for (const dOff of [0.28, 0.84]) {
        worldMB.addTube(pt(a0, dOff, y + 0.06), pt(a1, dOff, yNext - 0.04), 0.035, 0.035, 4, iron);
      }
      worldMB.addTube(pt(a0, 0.86, y + 0.88), pt(a1, 0.86, yNext + 0.82), 0.024, 0.024, 4, iron);
      for (let st = 1; st <= 5; st++) {
        const t = st / 6;
        const sm = pt(lerp(a0, a1, t), 0.56, lerp(y + 0.06, yNext - 0.04, t));
        worldMB.addBox(sm[0], sm[1], sm[2], 0.34, 0.045, 0.54, iron, [0, 0, 0], rot);
      }
    }
  }
  const topY = groundH + 0.16 + (nFloors - 1) * fl;
  const ladOut = feD * 0.72, ladTop = info.h + 1.12, ladA = feW * 0.32;
  for (const la of [-0.22, 0.22]) {
    worldMB.addTube(pt(ladA + la, ladOut, topY), pt(ladA + la, ladOut, ladTop), 0.026, 0.026, 5, iron);
    worldMB.addTube(pt(ladA + la, ladOut, ladTop), pt(ladA + la, -0.32, ladTop), 0.026, 0.026, 5, iron);
    worldMB.addTube(pt(ladA + la, -0.32, ladTop), pt(ladA + la, -0.32, info.h + 0.10), 0.026, 0.026, 5, iron);
  }
  for (let ry = topY + 0.38; ry < ladTop - 0.12; ry += 0.36) {
    worldMB.addTube(pt(ladA - 0.22, ladOut, ry), pt(ladA + 0.22, ladOut, ry), 0.016, 0.016, 4, iron);
  }
}

function addDrainpipe(info, face) {
  const fd = buildingFaceData(info, face);
  const iron = [.12, .13, .15];
  const along = (fd.width / 2 - 0.46) * (info.seed % 2 > 1 ? 1 : -1);
  const px = fd.x + fd.normal[0] * 0.14 + fd.right[0] * along;
  const pz = fd.z + fd.normal[2] * 0.14 + fd.right[2] * along;
  const hPipe = info.h - 0.55;
  worldMB.addCylinder(px, 0.25, pz, 0.075, 0.075, hPipe - 0.25, 7, iron);
  worldMB.addFrustum(px, hPipe - 0.18, pz, 0.18, 0.18, 0.34, 0.34, 0.32, iron);
  worldMB.addTube([px, 0.28, pz], [px + fd.normal[0] * 0.28, 0.08, pz + fd.normal[2] * 0.28], 0.072, 0.068, 6, iron);
  for (let y = 2.8; y < hPipe - 1.0; y += 3.2) {
    worldMB.addTorus(px, y, pz, 0.092, 0.024, 7, 4, 'y', [.18, .19, .22]);
  }
}

function addACUnits(info, face, groundH, fl, rng) {
  const fd = buildingFaceData(info, face);
  const nFloors = Math.floor((info.h - groundH - 1.0) / fl);
  if (nFloors < 1) return;
  const rot = face.axis === 'x' ? Math.PI / 2 : 0;
  const count = ri(rng, 1, Math.min(3, nFloors));
  for (let i = 0; i < count; i++) {
    const fIdx = Math.floor(rng() * nFloors);
    const y = groundH + 0.55 + fIdx * fl;
    const along = rr(rng, -fd.width * 0.36, fd.width * 0.36);
    const ax = fd.x + fd.normal[0] * 0.20 + fd.right[0] * along;
    const az = fd.z + fd.normal[2] * 0.20 + fd.right[2] * along;
    worldMB.addBox(ax, y, az, 0.78, 0.54, 0.38, [.68, .67, .65], [0, 0, 0], rot);
    const fx = ax + fd.normal[0] * 0.19, fz = az + fd.normal[2] * 0.19;
    worldMB.addTube([fx - fd.normal[0] * 0.02, y, fz - fd.normal[2] * 0.02], [fx + fd.normal[0] * 0.03, y, fz + fd.normal[2] * 0.03], 0.19, 0.19, 10, [.09, .10, .12]);
    worldMB.addTube([ax - fd.normal[0] * 0.18, y - 0.36, az - fd.normal[2] * 0.18], [ax + fd.normal[0] * 0.14, y - 0.26, az + fd.normal[2] * 0.14], 0.028, 0.028, 4, [.16, .17, .20]);
  }
}

function addWaterTower(wx, wy, wz, radius = 1.24) {
  const steel = [.16, .17, .20], wood = [.30, .22, .16], roofCol = [.20, .18, .20];
  const legH = 1.65;
  for (const sx of [-0.72, 0.72]) for (const sz of [-0.72, 0.72]) {
    worldMB.addTube([wx + sx, wy, wz + sz], [wx + sx * 0.74, wy + legH, wz + sz * 0.74], 0.068, 0.056, 6, steel);
  }
  worldMB.addTube([wx - 0.70, wy + 0.15, wz - 0.70], [wx + 0.56, wy + legH - 0.15, wz - 0.56], 0.032, 0.032, 4, steel);
  worldMB.addTube([wx + 0.70, wy + 0.15, wz + 0.70], [wx - 0.56, wy + legH - 0.15, wz + 0.56], 0.032, 0.032, 4, steel);
  worldMB.addCylinder(wx, wy, wz, 0.16, 0.16, legH + 0.05, 8, [.14, .15, .18]);
  worldMB.addCylinder(wx, wy + legH - 0.08, wz, radius * 1.08, radius * 1.08, 0.12, 16, steel);
  worldMB.addLathe(wx, wy + legH, wz, [[radius, 0.0], [radius * 0.99, 1.1], [radius * 0.96, 2.24]], 18, wood);
  for (const hy of [0.24, 0.78, 1.38, 1.94]) {
    worldMB.addTorus(wx, wy + legH + hy, wz, radius * (1.0 - hy * 0.015) + 0.014, 0.030, 18, 5, 'y', [.11, .12, .15]);
  }
  worldMB.addLathe(wx, wy + legH + 2.20, wz, [
    [radius * 1.18, 0.0], [radius * 1.15, 0.07], [radius * 0.65, 0.52],
    [radius * 0.22, 0.88], [0.07, 1.04], [0.02, 1.24]
  ], 18, roofCol);
  worldMB.addSphere(wx, wy + legH + 3.45, wz, 0.095, 0.095, 0.095, 8, 6, steel);
}

function addRooftopHelipad(cx, y, cz, rad = 4.2) {
  worldMB.addCylinder(cx, y + 0.02, cz, rad, rad, 0.10, 24, [.16, .18, .22]);
  worldMB.addTorus(cx, y + 0.13, cz, rad - 0.28, 0.08, 24, 6, 'y', [.95, .74, .28], [1.4, .92, .32]);
  // Crisp illuminated "H" marking
  worldMB.addBox(cx - 1.1, y + 0.14, cz, 0.34, 0.03, 2.8, C.cyan, [.42, 1.25, 1.65]);
  worldMB.addBox(cx + 1.1, y + 0.14, cz, 0.34, 0.03, 2.8, C.cyan, [.42, 1.25, 1.65]);
  worldMB.addBox(cx, y + 0.14, cz, 2.2, 0.03, 0.34, C.cyan, [.42, 1.25, 1.65]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI * 0.25;
    const lx = cx + Math.cos(a) * (rad + 0.15), lz = cz + Math.sin(a) * (rad + 0.15);
    worldMB.addSphere(lx, y + 0.24, lz, 0.15, 0.15, 0.15, 6, 5, C.amber, [1.6, .88, .32]);
  }
  helipads.push({ x: cx, y: y + 0.14, z: cz, rad });
  grappleNodes.push({ x: cx, y: y + 0.55, z: cz, kind: 'helipad', label: '摩天楼停机坪 · 直升机' });
}

function addRoofDetails() {
  const archRng = mulberry32(0xA4C417EC);
  helipads.length = 0;
  // Pre-select 5 guaranteed well-spaced climbable flat-topped tall buildings (h in 18..62m, topSec >= 8.8m), including CBD near [42, 42]
  const heliCandidates = [];
  for (const info of buildingInfos) {
    if (info.landmark || info.style === 5 || info.showcase) continue;
    const secs = info.sections || [{ y: 0, w: info.w, d: info.d, h: info.h }];
    const topSec = secs[secs.length - 1];
    if (topSec.w >= 8.8 && topSec.d >= 8.8 && info.h >= 18 && info.h <= 62) {
      heliCandidates.push({ info, topSec, distCBD: Math.hypot(info.cx - 42, info.cz - 42) });
    }
  }
  const forcedHelipads = new Set();
  const chosenHeliCoords = [];
  if (heliCandidates.length) {
    heliCandidates.sort((a, b) => a.distCBD - b.distCBD);
    const first = heliCandidates[0];
    forcedHelipads.add(first.info);
    chosenHeliCoords.push([first.info.cx, first.info.cz]);
    for (const minDist of [72, 48, 28, 0]) {
      if (forcedHelipads.size >= 5) break;
      const scored = heliCandidates
        .filter(c => !forcedHelipads.has(c.info))
        .sort((a, b) => b.info.h - a.info.h);
      for (const c of scored) {
        if (forcedHelipads.size >= 5) break;
        if (chosenHeliCoords.every(p => Math.hypot(p[0] - c.info.cx, p[1] - c.info.cz) >= minDist)) {
          forcedHelipads.add(c.info);
          chosenHeliCoords.push([c.info.cx, c.info.cz]);
        }
      }
    }
  }

  for (const info of buildingInfos) {
    if (info.landmark || info.style === 5) continue;
    const isMasonry = info.style === 1 || info.style === 2 || info.style === 3;
    const groundH = info.style === 0 ? 4.6 : info.style === 1 ? 3.9 : info.style === 2 ? 4.0 : info.style === 3 ? 4.1 : 4.8;
    const fl = info.style === 0 ? 3.20 : info.style === 1 ? 2.95 : info.style === 2 ? 3.05 : info.style === 3 ? 3.15 : 3.65;
    const stoneTrim = info.style === 1 ? [.44, .40, .37] : info.style === 2 ? [.46, .41, .36] : [.42, .40, .42];
    const forcePad = forcedHelipads.has(info);

    if (info.h > 40) {
      addStorefrontFrame(info, groundH);
      addFacadeWindowRelief(info, groundH, fl);
      const secs = info.sections || [{ y: 0, w: info.w, d: info.d, h: info.h }];
      for (const s of secs) {
        addDentilCornice(info.cx, s.y + s.h, info.cz, s.w, s.d, [.38, .37, .40], false);
      }
      const topSec = secs[secs.length - 1];
      if (roofRng() < .68) {
        const cc = roofRng() < .5 ? [1.0, .64, .34] : [.32, .84, 1.0];
        const rw = topSec.w * .74, rd = topSec.d * .74, ee = [cc[0] * 1.15, cc[1] * 1.15, cc[2] * 1.15];
        worldMB.addBox(info.cx, info.h + .62, info.cz - rd / 2, rw, .14, .14, cc, ee);
        worldMB.addBox(info.cx, info.h + .62, info.cz + rd / 2, rw, .14, .14, cc, ee);
        worldMB.addBox(info.cx - rw / 2, info.h + .62, info.cz, .14, .14, rd, cc, ee);
        worldMB.addBox(info.cx + rw / 2, info.h + .62, info.cz, .14, .14, rd, cc, ee);
      }
      if (forcePad || (topSec.w >= 9.4 && topSec.d >= 9.4 && roofRng() < 0.45)) {
        addRooftopHelipad(info.cx, info.h, info.cz, Math.min(4.0, Math.min(topSec.w, topSec.d) * 0.38));
      } else {
        const mh = rr(roofRng, 6.0, 13.0);
        worldMB.addCylinder(info.cx, info.h, info.cz, 0.16, 0.04, mh, 7, [.26, .28, .33]);
        worldMB.addCylinder(info.cx + 1.4, info.h, info.cz - 1.2, 0.075, 0.025, mh * 0.65, 5, [.24, .26, .30]);
        worldMB.addCylinder(info.cx - 1.3, info.h, info.cz + 1.1, 0.06, 0.02, mh * 0.52, 5, [.24, .26, .30]);
        worldMB.addTorus(info.cx, info.h + mh * 0.65, info.cz, 0.45, 0.05, 10, 5, 'y', C.cyan, [.38, 1.2, 1.6]);
        worldMB.addSphere(info.cx, info.h + mh + 0.18, info.cz, 0.22, 0.22, 0.22, 8, 6, [1, .20, .14], [1.95, .24, .14]);
        addHalo(info.cx, info.h + mh + 0.18, info.cz, [1.0, .24, .16], 2.8, 0, 0);
        if (roofRng() < .72) {
          const px = info.cx + rr(roofRng, -topSec.w * .18, topSec.w * .18), pz = info.cz + rr(roofRng, -topSec.d * .18, topSec.d * .18);
          worldMB.addBevelBox(px, info.h + 1.5, pz, 2.8, 3.0, 2.6, 0.12, [.18, .20, .25]);
        }
      }
    } else if (isMasonry) {
      addStorefrontFrame(info, groundH);
      addFacadeWindowRelief(info, groundH, fl);
      const secs = info.sections || [{ y: 0, w: info.w, d: info.d, h: info.h }];
      for (const s of secs) addDentilCornice(info.cx, s.y + s.h, info.cz, s.w, s.d, stoneTrim, true);
      const faces = [];
      if (info.ox) faces.push({ axis: 'x', sign: info.ox });
      if (info.oz) faces.push({ axis: 'z', sign: info.oz });
      if (faces.length) {
        const mainFace = faces[Math.floor(archRng() * faces.length)];
        const altFace = faces.length > 1 ? faces.find(f => f !== mainFace) : mainFace;
        if ((info.showcase || archRng() < 0.48) && info.h >= 12.2 && secs.length === 1) {
          addFireEscape(info, info.showcase ? { axis: 'z', sign: 1 } : altFace, groundH, fl);
        }
        if (info.showcase || archRng() < 0.72) addDrainpipe(info, mainFace);
        if (info.showcase || archRng() < 0.78) addACUnits(info, mainFace, groundH, fl, archRng);
      }
      const topSec = secs[secs.length - 1];
      if (forcePad) {
        addRooftopHelipad(info.cx, info.h, info.cz, Math.min(4.0, Math.min(topSec.w, topSec.d) * 0.38));
      } else {
        const ox = rr(roofRng, -topSec.w * .22, topSec.w * .22), oz = rr(roofRng, -topSec.d * .22, topSec.d * .22);
        if (info.showcase || roofRng() < 0.56) {
          addWaterTower(info.cx + ox, info.h, info.cz + oz, rr(roofRng, 1.15, 1.38));
        } else if (roofRng() < .75) {
          worldMB.addBox(info.cx + ox, info.h + 0.55, info.cz + oz, 2.2, 1.1, 1.7, [.19, .20, .24]);
          worldMB.addCylinder(info.cx + ox - 0.35, info.h + 1.1, info.cz + oz, 0.44, 0.44, 0.22, 10, [.10, .11, .14]);
        }
        if (roofRng() < .26) {
          worldMB.addFrustum(info.cx - ox * 0.75, info.h, info.cz - oz * 0.75, 2.4, 1.9, 1.7, 1.3, 1.05, [.20, .24, .28], [.72, .48, .24]);
        }
      }
    } else {
      addDentilCornice(info.cx, info.h, info.cz, info.w, info.d, info.color.map(v => v * 0.75), false);
      if (forcePad) {
        addRooftopHelipad(info.cx, info.h, info.cz, Math.min(4.0, Math.min(info.w, info.d) * 0.38));
      } else {
        const ox = rr(roofRng, -info.w * .20, info.w * .20), oz = rr(roofRng, -info.d * .20, info.d * .20);
        if (roofRng() < .68) {
          worldMB.addBox(info.cx + ox, info.h + 0.55, info.cz + oz, 2.4, 1.1, 1.8, [.19, .20, .24]);
          worldMB.addCylinder(info.cx + ox - 0.35, info.h + 1.1, info.cz + oz, 0.44, 0.44, 0.22, 10, [.10, .11, .14]);
        }
      }
    }
  }

  // Final deterministic guarantee: ensure helipads.length >= 5 even on extreme edge seeds
  if (helipads.length < 5) {
    for (const info of buildingInfos) {
      if (helipads.length >= 5) break;
      if (info.landmark || info.style === 5 || info.showcase) continue;
      const secs = info.sections || [{ y: 0, w: info.w, d: info.d, h: info.h }];
      const topSec = secs[secs.length - 1];
      if (topSec.w < 8.8 || topSec.d < 8.8 || info.h < 14) continue;
      if (helipads.some(hp => Math.hypot(hp.x - info.cx, hp.z - info.cz) < 20)) continue;
      addRooftopHelipad(info.cx, info.h, info.cz, Math.min(4.0, Math.min(topSec.w, topSec.d) * 0.38));
    }
  }
}

/* ---- street-level urban props & 120 physical destructible street props ---- */
function makeStreetProps() {
  const propRng = mulberry32(0x57EE7909);
  for (const info of buildingInfos) {
    if (info.landmark || info.style === 5 || info.style === 4) continue;
    const faces = [];
    if (info.ox) faces.push({ axis: 'x', sign: info.ox });
    if (info.oz) faces.push({ axis: 'z', sign: info.oz });
    if (!faces.length) continue;
    const face = faces[Math.floor(propRng() * faces.length)];
    const fd = buildingFaceData(info, face);
    const rot = face.axis === 'x' ? (face.sign > 0 ? Math.PI / 2 : -Math.PI / 2) : (face.sign > 0 ? 0 : Math.PI);

    if (propRng() < 0.30) {
      const along = rr(propRng, -(fd.width * 0.32), fd.width * 0.32);
      const vx = fd.x + fd.normal[0] * 0.48 + fd.right[0] * along;
      const vz = fd.z + fd.normal[2] * 0.48 + fd.right[2] * along;
      if (!hitsReserved(vx, vz, 2.8)) {
        const bodyCol = propRng() < 0.45 ? [.76, .24, .22] : (propRng() < 0.5 ? [.24, .46, .66] : [.82, .78, .72]);
        const glowCol = propRng() < 0.5 ? [.55, 1.05, 1.35] : [1.35, .92, .48];
        worldMB.addBox(vx, 0.96, vz, 1.08, 1.92, 0.72, bodyCol, [0, 0, 0], rot);
        worldMB.addBox(vx + fd.normal[0] * 0.365, 1.24, vz + fd.normal[2] * 0.365, 0.88, 0.94, 0.04, [.92, .96, 1.0], glowCol, rot);
        worldMB.addBox(vx + fd.normal[0] * 0.365, 0.48, vz + fd.normal[2] * 0.365, 0.74, 0.24, 0.05, [.07, .08, .10], [0, 0, 0], rot);
        addHalo(vx + fd.normal[0] * 0.55, 1.24, vz + fd.normal[2] * 0.55, glowCol.map(v => v * 0.65), 1.35, 0, 0);
        addCollider(vx, vz, 1.05, 1.05, 1.95, false);
        vendingMachines.push({ x: vx + fd.normal[0] * 0.75, z: vz + fd.normal[2] * 0.75 });
      }
    }
    if (info.style === 1 || info.style === 2 || info.style === 3) {
      const along2 = (fd.width * 0.36) * (propRng() < 0.5 ? 1 : -1);
      const bx = fd.x + fd.normal[0] * 0.46 + fd.right[0] * along2;
      const bz = fd.z + fd.normal[2] * 0.46 + fd.right[2] * along2;
      if (!hitsReserved(bx, bz, 2.4)) {
        if (info.showcase || propRng() < 0.45) {
          worldMB.addBox(bx, 0.48, bz, 0.52, 0.96, 0.52, [.16, .34, .24], [0, 0, 0], rot);
          worldMB.addBox(bx, 0.99, bz, 0.56, 0.08, 0.56, [.12, .24, .18], [0, 0, 0], rot);
          const bx2 = bx + fd.right[0] * 0.62, bz2 = bz + fd.right[2] * 0.62;
          worldMB.addBox(bx2, 0.45, bz2, 0.48, 0.90, 0.48, [.16, .18, .21], [0, 0, 0], rot);
        } else if (propRng() < 0.55) {
          worldMB.addBox(bx, 0.24, bz, 0.52, 0.48, 0.44, [.48, .35, .24], [0, 0, 0], rot + 0.12);
          worldMB.addBox(bx + fd.right[0] * 0.48, 0.18, bz + fd.right[2] * 0.48, 0.38, 0.36, 0.36, [.42, .30, .21], [0, 0, 0], rot - 0.18);
          worldMB.addBox(bx + 0.04, 0.64, bz, 0.36, 0.32, 0.34, [.52, .38, .26], [0, 0, 0], rot - 0.10);
        }
      }
    }
  }
  const addHydrant = (hx, hz) => {
    const red = [.74, .16, .14], redHi = [.84, .22, .18], iron = [.22, .20, .21];
    worldMB.addLathe(hx, 0, hz, [
      [0.22, 0.0], [0.21, 0.08], [0.16, 0.14], [0.15, 0.56],
      [0.19, 0.60], [0.17, 0.66], [0.13, 0.74], [0.06, 0.80], [0.04, 0.85]
    ], 12, red);
    worldMB.addTube([hx - 0.24, 0.47, hz], [hx + 0.24, 0.47, hz], 0.065, 0.065, 8, redHi);
    worldMB.addTube([hx, 0.44, hz - 0.12], [hx, 0.44, hz + 0.20], 0.075, 0.075, 8, iron);
  };
  addHydrant(-54.8, -8.5);
  for (const rx of [-124, -62, 0, 62, 124]) for (const rz of [-124, -62, 0, 62, 124]) {
    if (propRng() < 0.58) {
      const sx = propRng() < 0.5 ? -1 : 1, sz = propRng() < 0.5 ? -1 : 1;
      const hx = rx + sx * 6.4, hz = rz + sz * 6.4;
      if (!hitsReserved(hx, hz, 2.2)) addHydrant(hx, hz);
    }
    if (propRng() < 0.36) {
      const sx = propRng() < 0.5 ? -1 : 1, sz = propRng() < 0.5 ? -1 : 1;
      const mx = rx + sx * 6.6, mz = rz - sz * 6.6;
      if (!hitsReserved(mx, mz, 2.2)) {
        const mbCol = [.13, .24, .42], mbHi = [.18, .31, .52];
        for (const fx of [-0.22, 0.22]) for (const fz of [-0.22, 0.22]) worldMB.addBox(mx + fx, 0.10, mz + fz, 0.08, 0.20, 0.08, [.08, .12, .20]);
        worldMB.addBevelBox(mx, 0.62, mz, 0.58, 0.88, 0.56, 0.04, mbCol);
        worldMB.addTube([mx - 0.28, 1.05, mz], [mx + 0.28, 1.05, mz], 0.27, 0.27, 12, mbHi);
        worldMB.addBox(mx, 0.96, mz + 0.29, 0.40, 0.10, 0.05, [.07, .12, .22]);
      }
    }
  }
}

function makeDestructProps() {
  destructProps.length = 0;
  const dpRng = mulberry32(0xDE5720C7);
  const propPalette = [[1.0, .62, .26], [.34, .92, 1.0], [1.0, .38, .76], [.96, .82, .34], [.45, .96, .72]];
  const pushProp = (x, z, yaw) => {
    if (destructProps.length >= 120) return;
    if (hitsReserved(x, z, 2.2)) return;
    destructProps.push({
      x, y: 0, z, origX: x, origZ: z,
      vx: 0, vy: 0, vz: 0,
      yaw, pitch: 0, roll: 0, rotVel: 0,
      active: true, knocked: false, respawnT: 0,
      color: pick(dpRng, propPalette)
    });
  };
  // Place destructible cyber bollards & neon barriers along major avenue curbs & harbour promenade
  for (const rx of [-124, -62, 0, 62, 124]) {
    for (const zc of CENTERS) {
      for (const side of [-1, 1]) {
        pushProp(rx + side * 5.35, zc - 10.5, side > 0 ? 0 : Math.PI);
        pushProp(rx + side * 5.35, zc + 10.5, side > 0 ? 0 : Math.PI);
      }
    }
  }
  for (const rz of [-124, -62, 0, 62, 124, 186]) {
    for (const xc of CENTERS) {
      for (const side of [-1, 1]) {
        if (destructProps.length >= 120) break;
        pushProp(xc - 8.0, rz + side * 5.35, Math.PI * 0.5);
      }
    }
  }
  // Ensure exact 120 props by filling along harbour promenade curbs
  let hx = -170;
  while (destructProps.length < 120 && hx <= 170) {
    pushProp(hx, 193.2, 0);
    hx += 9.5;
  }
}

/* ---- Auto-populate Grapple Nodes & 12 Rooftop Esper Caches ---- */
function makeVerticalityNodes() {
  // Landmark grapple points
  grappleNodes.push({ x: 31, y: 17.5, z: 242, kind: 'landmark', label: '港湾摩天轮轴心' });
  grappleNodes.push({ x: 31, y: 29.8, z: 242, kind: 'landmark', label: '港湾摩天轮顶端' });
  if (landmarks.tower) {
    grappleNodes.push({ x: landmarks.tower.tx + 9.2, y: 114.4, z: landmarks.tower.tz + 5.0, kind: 'landmark', label: '子午塔高空环台' });
    grappleNodes.push({ x: landmarks.tower.tx, y: 166.5, z: landmarks.tower.tz + 4.4, kind: 'landmark', label: '子午塔尖顶' });
  }
  if (landmarks.clock) {
    grappleNodes.push({ x: landmarks.clock.tx, y: 34.8, z: landmarks.clock.tz + 4.2, kind: 'landmark', label: '旧城钟楼钟台' });
  }
  // Automatic building rooftop rim grapple nodes across the entire metropolis
  for (const info of buildingInfos) {
    if (info.h < 9.5 || info.h > 135) continue;
    const gx = info.cx + (info.ox || 1) * (info.w * 0.46);
    const gz = info.cz + (info.oz || 1) * (info.d * 0.46);
    grappleNodes.push({
      x: gx, y: info.h + 0.45, z: gz,
      kind: 'roof',
      label: info.h > 42 ? '摩天楼天台' : '街区屋顶'
    });
  }

  // 12 Curated Rooftop Esper Caches placed physically atop climbable buildings across all 6 districts
  rooftopCaches.length = 0;
  const targets = [
    [22, -40, '子午广场西塔顶'],
    [46, -46, '子午广场东塔顶'],
    [-48, -16, '余晖堂唱片行天台'],
    [-79, -169, '旧城钟楼观景台'],
    [-107, -141, '旧城砖楼屋顶'],
    [141, -107, '涂鸦庭院画廊天台'],
    [169, -79, '艺文区霓虹天台'],
    [79, 17, '夜市集拱廊天台'],
    [107, 45, '东市集灯笼屋顶'],
    [-108, 155, '旧码头西仓屋顶'],
    [-78, 155, '旧码头东仓屋顶'],
    [42, 42, '商务区停机坪天台']
  ];
  const usedInfos = new Set();
  for (let i = 0; i < targets.length; i++) {
    const [tx, tz, label] = targets[i];
    let best = null, bestD = 1e9;
    for (const info of buildingInfos) {
      if (usedInfos.has(info) || info.h < 9 || info.h > 118) continue;
      const d = Math.hypot(info.cx - tx, info.cz - tz);
      if (d < bestD) { bestD = d; best = info; }
    }
    if (best) {
      usedInfos.add(best);
      const cy = best.h + 1.15;
      rooftopCaches.push({ id: 'rc_' + i, idx: i, x: best.cx, y: cy, z: best.cz, roofY: best.h, label, collected: false });
      grappleNodes.push({ x: best.cx, y: best.h + 0.6, z: best.cz, kind: 'cache', label: '天台异能宝箱 · ' + label });
      addHalo(best.cx, cy + 0.2, best.cz, [1.0, .78, .36], 2.4, 0, 0);
    }
  }
}

function makeDistantSkyline() {
  const skyRng = mulberry32(0x5C111E99);
  const farCols = [hex('#253146'), hex('#2d3048'), hex('#223344'), hex('#363242'), hex('#2c3a4f')];
  const pushFar = (x, z, w, d, h, style, litOverride) => {
    const lit = litOverride !== undefined ? litOverride : rr(skyRng, 0.22, 0.42);
    buildingInstances.push({ p: [x, -1.5, z], s: [w, h, d], c: pick(skyRng, farCols), m: [rr(skyRng, 1, 200), style, lit, 0] });
  };
  for (let i = 0; i < 24; i++) {
    const t = -270 + i * 24 + rr(skyRng, -6, 6);
    pushFar(-232 - rr(skyRng, 0, 72), t, rr(skyRng, 16, 28), rr(skyRng, 16, 28), rr(skyRng, 22, 84), skyRng() < .5 ? 0 : 1);
    pushFar(232 + rr(skyRng, 0, 72), t, rr(skyRng, 16, 28), rr(skyRng, 16, 28), rr(skyRng, 20, 76), skyRng() < .5 ? 0 : 3);
    pushFar(t, -232 - rr(skyRng, 0, 78), rr(skyRng, 16, 28), rr(skyRng, 16, 28), rr(skyRng, 24, 98), skyRng() < .6 ? 0 : 1);
  }
  for (let i = 0; i < 28; i++) {
    const x = -390 + i * 29 + rr(skyRng, -7, 7);
    const z = 365 + rr(skyRng, 0, 88);
    const w = rr(skyRng, 16, 28), d = rr(skyRng, 16, 26);
    const h = (Math.abs(x - 165) < 75 || Math.abs(x + 150) < 75) ? rr(skyRng, 34, 72) : rr(skyRng, 16, 46);
    pushFar(x, z, w, d, h, 0, rr(skyRng, 0.36, 0.54));
    if (h > 36) {
      const cc = skyRng() < 0.6 ? [.38, .92, 1.25] : [1.25, .74, .38];
      worldMB.addBox(x, h - 1.35, z - d / 2, w * 0.92, 0.42, 0.42, cc, cc);
      worldMB.addSphere(x, h + 1.8, z, 0.45, 0.45, 0.45, 6, 5, [1, .22, .14], [1.9, .26, .14]);
      addHalo(x, h + 1.8, z, [1.0, .24, .16], 4.2, 0, 0);
    }
  }
}

/* ---- 3D Elevation, Stunt Ramps, Rooftop, Hot-Air Balloons & Gravity Wall-Running Queries ---- */
function groundHeightAt(x, z, curY = 0, ignoreBalloon = null) {
  let bestY = 0, slopeY = 0, onRoof = false, onRamp = false, hitRamp = null, hitBalloon = null;

  // 1. Evaluate physical 3D Stunt Jump Ramps
  if (typeof STUNT_RAMPS !== 'undefined') {
    for (let i = 0; i < STUNT_RAMPS.length; i++) {
      const rm = STUNT_RAMPS[i];
      const w = rm.w || 5.0, len = rm.len || 11.0, h = rm.h || 2.9;
      const fx = -Math.sin(rm.yaw), fz = -Math.cos(rm.yaw);
      const rx = Math.cos(rm.yaw), rz = -Math.sin(rm.yaw);
      const dx = x - rm.x, dz = z - rm.z;
      const along = dx * fx + dz * fz;
      const lat = Math.abs(dx * rx + dz * rz);
      if (lat <= w * 0.56 && along >= -len * 0.54 && along <= len * 0.54) {
        const t = clamp((along + len * 0.5) / len, 0, 1);
        const ry = Math.pow(t, 1.06) * h;
        if (curY >= ry - 1.45 && ry >= bestY) {
          bestY = ry;
          slopeY = h / Math.max(1.0, len);
          onRamp = true;
          onRoof = false;
          hitRamp = rm;
          hitBalloon = null;
        }
      }
    }
  }

  // 2. Evaluate elevated platforms (Penthouse showroom, Tuning Bay, Skybridges, Sky-Tram stations/viaduct)
  for (let i = 0; i < elevatedDecks.length; i++) {
    const dk = elevatedDecks[i];
    if (x >= dk.minX && x <= dk.maxX && z >= dk.minZ && z <= dk.maxZ && curY >= dk.y - 0.85) {
      if (dk.y > bestY) {
        bestY = dk.y;
        slopeY = 0;
        onRoof = dk.y >= 3.0;
        onRamp = false;
        hitRamp = null;
        hitBalloon = null;
      }
    }
  }

  // 3. Evaluate Skyscraper & Building Rooftops
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.h < 2.2) continue;
    if (curY >= c.h - 0.55 && x >= c.minX - 0.18 && x <= c.maxX + 0.18 && z >= c.minZ - 0.18 && z <= c.maxZ + 0.18) {
      if (c.h > bestY) {
        bestY = c.h;
        slopeY = 0;
        onRoof = true;
        onRamp = false;
        hitRamp = null;
        hitBalloon = null;
      }
    }
  }

  // 4. Evaluate Drifting Sightseeing Hot-Air Balloon Gondola Decks
  for (let i = 0; i < balloons.length; i++) {
    const b = balloons[i];
    if (b === ignoreBalloon || (typeof G !== 'undefined' && G.ridingBalloon === b)) continue;
    if (Math.abs(x - b.x) <= 1.65 && Math.abs(z - b.z) <= 1.65 && curY >= b.y - 0.85) {
      const by = b.y + 0.08;
      if (by > bestY) {
        bestY = by;
        slopeY = 0;
        onRoof = true;
        onRamp = false;
        hitRamp = null;
        hitBalloon = b;
      }
    }
  }

  return { y: bestY, slopeY, onRoof, onRamp, ramp: hitRamp, balloon: hitBalloon };
}

function groundSlopeAt(x, z, curY = 0) {
  return groundHeightAt(x, z, curY).slopeY;
}

function resolveBalloonXZ(bx, by, bz, rad = 6.5) {
  let x = bx, z = bz, hit = false;
  const rad2 = rad * rad;
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const ch = c.h || 0;
      if (ch <= 2.4) continue;
      if (by >= ch + 0.45) continue;
      const cx = clamp(x, c.minX, c.maxX);
      const cz = clamp(z, c.minZ, c.maxZ);
      const dx = x - cx, dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < rad2) {
        hit = true;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          x = cx + (dx / d) * rad;
          z = cz + (dz / d) * rad;
        } else {
          const dL = Math.abs(x - c.minX);
          const dR = Math.abs(c.maxX - x);
          const dT = Math.abs(z - c.minZ);
          const dB = Math.abs(c.maxZ - z);
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) x = c.minX - rad;
          else if (m === dR) x = c.maxX + rad;
          else if (m === dT) z = c.minZ - rad;
          else z = c.maxZ + rad;
        }
      }
    }
    for (let i = 0; i < circleColliders.length; i++) {
      const c = circleColliders[i];
      const ch = c.h || 0;
      if (ch <= 2.4 || by >= ch + 0.45) continue;
      const dx = x - c.x, dz = z - c.z;
      const minR = c.r + rad;
      const d2 = dx * dx + dz * dz;
      if (d2 < minR * minR) {
        hit = true;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          x = c.x + (dx / d) * minR;
          z = c.z + (dz / d) * minR;
        } else {
          x = c.x + minR;
        }
      }
    }
  }
  x = clamp(x, -CITY.boundX, CITY.boundX);
  z = clamp(z, -CITY.boundX, 250.0);
  return [x, z, hit];
}

function findWallClimbHit(x, y, z, rad = 0.65) {
  let best = null;
  let bestDist2 = rad * rad;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.climbable === false || c.h < 4.5 || y >= c.h - 0.25) continue;
    const cx = clamp(x, c.minX, c.maxX);
    const cz = clamp(z, c.minZ, c.maxZ);
    const dx = x - cx, dz = z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 > bestDist2) continue;

    let nx = 0, nz = 0;
    if (d2 > 1e-6) {
      if (Math.abs(dx) >= Math.abs(dz)) nx = Math.sign(dx);
      else nz = Math.sign(dz);
    } else {
      const dMinX = Math.abs(x - c.minX), dMaxX = Math.abs(c.maxX - x);
      const dMinZ = Math.abs(z - c.minZ), dMaxZ = Math.abs(c.maxZ - z);
      const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
      if (m === dMinX) nx = -1;
      else if (m === dMaxX) nx = 1;
      else if (m === dMinZ) nz = -1;
      else nz = 1;
    }
    const snapOff = 0.88;
    const snapX = nx !== 0 ? (nx > 0 ? c.maxX + snapOff : c.minX - snapOff) : clamp(x, c.minX + 0.25, c.maxX - 0.25);
    const snapZ = nz !== 0 ? (nz > 0 ? c.maxZ + snapOff : c.minZ - snapOff) : clamp(z, c.minZ + 0.25, c.maxZ - 0.25);
    bestDist2 = d2;
    best = { hit: true, nx, nz, snapX, snapZ, topY: c.h, collider: c };
  }
  return best;
}

function generateWorld() {
  for (const e of ECHOES) reserve(e.pos[0], e.pos[1], e.final ? 4.2 : 3.8);
  for (const s of SHARD_POSITIONS) reserve(s[0], s[1], 2.3);
  for (const sh of SHOPS) reserve(sh.pos[0], sh.pos[1], 5.2);
  for (const az of ANOMALY_ZONES) reserve(az.pos[0], az.pos[1], 4.0);
  if (typeof BOSS_ARENA !== 'undefined' && BOSS_ARENA.pos) reserve(BOSS_ARENA.pos[0], BOSS_ARENA.pos[1], 5.5);

  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const type = BLOCK_ROWS[r][c];
    const special = SPECIAL[r + ',' + c];
    if (special === 'clock') makeClockPlaza(r, c);
    else if (special === 'mural') makeMuralCourt(r, c);
    else if (special === 'coreplaza') makeCorePlaza(r, c);
    else if (special === 'tower') makeTowerBlock(r, c);
    else if (special === 'arcade') makeArcade(r, c);
    else if (special === 'wharf') makeWharf(r, c);
    else if (type !== 1) generateRegularBlock(r, c, type);
  }
  makeParkBlocks();
  makeHarbor();
  makePrisonCompound();
  makeTransit();
  makeSkybridges();
  makeInteractiveShops();
  makeStuntRamps();
  makeTrafficSignals();
  makeLamps();
  makeTrees();
  attachSigns();
  attachBillboards();
  addRoofDetails();
  makeStreetProps();
  makeDestructProps();
  makeVerticalityNodes();
  makeDistantSkyline();
}

/* ==========================================================================
   6. GPU RESOURCES & INSTANCING
   ========================================================================== */
const R = { signQuads: signBatch, waterDiscs };
const lights = { pos: new Float32Array(MAXL * 3), col: new Float32Array(MAXL * 3), range: new Float32Array(MAXL), count: 0 };
const state = {
  time: 0, wheelAngle: 0.4, vp: null, charMats: null,
  wetBoost: 0, rainAmt: 0, speedFx: 0, resFx: 0, resCol: [0.45, 0.9, 1.0],
  domainAmt: 0, domainCenter: [0, 0],
  wallRunAmt: 0, wallRunPos: [0, -100, 0],
  resizeTimer: 0
};

function putAttr(loc, data, size, opts = {}) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, data, opts.usage || gl.STATIC_DRAW);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, opts.stride || 0, opts.offset || 0);
  if (opts.divisor) gl.vertexAttribDivisor(loc, opts.divisor);
  return b;
}
function putIndex(data) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return b;
}
function bindLitBase(mesh) {
  putAttr(0, mesh.pos, 3);
  putAttr(1, mesh.norm || mesh.nrm, 3);
  putAttr(2, mesh.col, 3);
  putAttr(3, mesh.emis || mesh.emit, 3);
  putIndex(mesh.idx);
}
function createLitMeshVAO(mesh) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao); bindLitBase(mesh);
  gl.bindVertexArray(null);
  return { vao, count: mesh.idx.length };
}
function bindInstMatAttrs(buf) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (let k = 0; k < 4; k++) {
    gl.enableVertexAttribArray(4 + k);
    gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 64, k * 16);
    gl.vertexAttribDivisor(4 + k, 1);
  }
}
function bindInstColorAttr(buf) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(8);
  gl.vertexAttribPointer(8, 3, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(8, 1);
}
function createLitInstVAO(mesh, capacity, label = '') {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao); bindLitBase(mesh);
  const matBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, matBuf); gl.bufferData(gl.ARRAY_BUFFER, capacity * 16 * 4, gl.DYNAMIC_DRAW);
  bindInstMatAttrs(matBuf);
  const colBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, colBuf); gl.bufferData(gl.ARRAY_BUFFER, capacity * 3 * 4, gl.DYNAMIC_DRAW);
  bindInstColorAttr(colBuf);
  gl.bindVertexArray(null);
  return { vao, count: mesh.idx.length, cap: capacity, matBuf, colBuf, matData: new Float32Array(capacity * 16), colData: new Float32Array(capacity * 3), num: 0, label };
}
function uploadInstData(inst, mats, colors, count, bindNow = true) {
  if (!inst) return;
  count = Math.min(count, inst.cap);
  for (let i = 0; i < count; i++) {
    inst.matData.set(mats[i], i * 16);
    const c = colors[i] || [1, 1, 1];
    inst.colData[i * 3] = c[0]; inst.colData[i * 3 + 1] = c[1]; inst.colData[i * 3 + 2] = c[2];
  }
  if (bindNow && count > 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, inst.matBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.matData, 0, count * 16);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst.colBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.colData, 0, count * 3);
  }
  inst.num = count;
}
function createPosVAO(arr) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  putAttr(0, new Float32Array(arr), 3);
  gl.bindVertexArray(null);
  return { vao, count: arr.length / 3 };
}
function createRawInstanced(quad, idx, attrDefs, capacity, shaderLocations) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  putAttr(shaderLocations.quad, new Float32Array(quad), 2);
  putIndex(idx);
  const buffers = {};
  attrDefs.forEach(([name, loc, size]) => {
    const arr = new Float32Array(capacity * size);
    const b = putAttr(loc, arr, size, { divisor: 1, usage: gl.DYNAMIC_DRAW });
    buffers[name] = { buf: b, data: arr };
  });
  gl.bindVertexArray(null);
  return { vao, buffers, idxCount: idx.length, cap: capacity, count: 0 };
}
function rawSet(inst, name, index, values) {
  if (!inst || index >= inst.cap) return;
  const b = inst.buffers[name];
  const size = b.data.length / inst.cap;
  for (let i = 0; i < size; i++) b.data[index * size + i] = values[i];
}
function flushRawAll(inst, count) {
  if (!inst) return;
  count = Math.min(count, inst.cap);
  for (const k of Object.keys(inst.buffers)) {
    const b = inst.buffers[k], size = b.data.length / inst.cap;
    if (count > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, count * size);
    }
  }
  inst.count = count;
}

function initResources() {
  R.ground = createPosVAO([-200, 0, -200, 200, 0, -200, 200, 0, 202, -200, 0, -200, 200, 0, 202, -200, 0, 202]);
  const wm = worldMB.build();
  R.world = createLitMeshVAO(wm);
  R.worldTris = wm.idx.length / 3;
  R.wheel = createLitMeshVAO(ferrisWheelMesh());

  // 3×8-part Articulated Esper Hero Rigs + Floating Arc Disc + Zero's Scarf
  R.heroes = {};
  for (const hid of ['zero', 'rin', 'che']) {
    const rig = buildHeroRigMeshes(hid);
    R.heroes[hid] = {
      torso: createLitMeshVAO(rig.torso),
      head: createLitMeshVAO(rig.head),
      thigh: createLitMeshVAO(rig.thigh),
      calf: createLitMeshVAO(rig.calf),
      upperArm: createLitMeshVAO(rig.upperArm),
      foreArm: createLitMeshVAO(rig.foreArm),
      weapon: createLitMeshVAO(rig.weapon),
      acc: createLitMeshVAO(rig.acc),
      disc: createLitMeshVAO(arcDiscMesh(hid)),
      hasScarf: hid === 'zero'
    };
  }
  R.arcDisc = R.heroes.zero.disc;
  R.scarf = createLitInstVAO(scarfSegMesh(), 16, 'scarf');

  // Instanced buildings
  {
    const cube = unitBoxMesh();
    const n = buildingInstances.length;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    putAttr(0, cube.pos, 3); putAttr(1, cube.norm || cube.nrm, 3);
    putIndex(cube.idx);
    const pos = new Float32Array(n * 3), scl = new Float32Array(n * 3), col = new Float32Array(n * 3), meta = new Float32Array(n * 4);
    buildingInstances.forEach((b, i) => {
      pos.set(b.p, i * 3); scl.set(b.s, i * 3); col.set(b.c, i * 3); meta.set(b.m, i * 4);
    });
    putAttr(2, pos, 3, { divisor: 1 }); putAttr(3, scl, 3, { divisor: 1 }); putAttr(4, col, 3, { divisor: 1 }); putAttr(5, meta, 4, { divisor: 1 });
    gl.bindVertexArray(null);
    R.buildings = { vao, idxCount: cube.idx.length, count: n };
  }

  // Static lamps & trees
  {
    const mats = lampInstances.map(l => l.m), cols = lampInstances.map(() => [1, 1, 1]);
    R.lamps = createLitInstVAO(lampMesh(), Math.max(1, lampInstances.length), 'lamps');
    uploadInstData(R.lamps, mats, cols, lampInstances.length);
    const tm = treeInstances.map(t => t.m), tc = treeInstances.map(t => t.c);
    R.trees = createLitInstVAO(treeMesh(), Math.max(1, treeInstances.length), 'trees');
    uploadInstData(R.trees, tm, tc, treeInstances.length);
  }

  // Atmospheric volumetric halos & streetlamp light cones
  {
    const quad = [-1, -1, 1, -1, 1, 1, -1, 1], idx = new Uint16Array([0, 1, 2, 0, 2, 3]);
    const n = Math.max(1, haloInstances.length);
    R.halos = createRawInstanced(quad, idx, [['pos', 1, 3], ['col', 2, 3], ['param', 3, 3]], n, { quad: 0 });
    haloInstances.forEach((h, i) => {
      rawSet(R.halos, 'pos', i, h.p);
      rawSet(R.halos, 'col', i, h.c);
      rawSet(R.halos, 'param', i, h.param);
    });
    flushRawAll(R.halos, haloInstances.length);
  }

  // Water
  R.sea = createPosVAO([-720, -1.2, 201.9, 720, -1.2, 201.9, 720, -1.2, 820, -720, -1.2, 201.9, 720, -1.2, 820, -720, -1.2, 820]);
  R.pond = createPosVAO(waterDiscs.flat());

  // Sign & Mega LED Billboard textures & geometry
  {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildSignAtlasCanvas());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    R.signTex = tex;
  }
  {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    putAttr(0, new Float32Array(signBatch.pos), 3);
    putAttr(1, new Float32Array(signBatch.uv), 2);
    putAttr(2, new Float32Array(signBatch.col), 3);
    gl.bindVertexArray(null);
    R.signs = { vao, count: signBatch.pos.length / 3 };
  }
  {
    const bTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, bTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildBillboardAtlasCanvas());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    R.billboardTex = bTex;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    putAttr(0, new Float32Array(billboardBatch.pos), 3);
    putAttr(1, new Float32Array(billboardBatch.uv), 2);
    putAttr(2, new Float32Array(billboardBatch.col), 3);
    gl.bindVertexArray(null);
    R.billboards = { vao, count: billboardBatch.pos.length / 3 };
  }

  // All 7 Rebuilt Vehicle Chassis + Independent Spinning/Steering Wheels + 5★ Helicopter
  R.veh = {
    sedan:   createLitInstVAO(sedanChassisMesh(),   34, 'sedan'),
    taxi:    createLitInstVAO(taxiChassisMesh(),    16, 'taxi'),
    moto:    createLitInstVAO(motoChassisMesh(),    16, 'moto'),
    sport:   createLitInstVAO(sportChassisMesh(),   18, 'sport'),
    super:   createLitInstVAO(superChassisMesh(),   14, 'super'),
    offroad: createLitInstVAO(offroadChassisMesh(), 14, 'offroad'),
    police:  createLitInstVAO(policeChassisMesh(),  14, 'police')
  };
  R.cars = R.veh.sedan;
  R.vehWheels = createLitInstVAO(vehicleWheelMesh(), 280, 'vehWheels');
  R.chopper = createLitInstVAO(helicopterMesh(), 12, 'chopper');
  R.chopperRotor = createLitInstVAO(helicopterMainRotorMesh(), 12, 'chopperRotor');
  R.chopperTailRotor = createLitInstVAO(helicopterTailRotorMesh(), 12, 'chopperTailRotor');

  // 4 Distinct Sculpted SCP Anomaly Enemies + Boss + Rift Portals
  R.anomCores = createLitInstVAO(anomalyCoreMesh(), 14, 'anomCores');
  R.anomRings = createLitInstVAO(anomalyRingMesh(), 18, 'anomRings');
  R.enemies = {
    mimic:   createLitInstVAO(enemyMimicMesh(),   28, 'mimic'),
    stalker: createLitInstVAO(enemyStalkerMesh(), 28, 'stalker'),
    archon:  createLitInstVAO(enemyArchonMesh(),  24, 'archon'),
    boss:    createLitInstVAO(bossColossusMesh(),  4, 'boss')
  };

  // Destructible Street Props, Peds, Sky-Trams, Gondolas, Dynamic Traffic Signal Bulbs & Hot-Air Balloons
  R.destructProps = createLitInstVAO(destructPropMesh(), 140, 'destructProps');
  R.peds = createLitInstVAO(pedMesh(), 52, 'peds');
  R.policeOfficers = createLitInstVAO(typeof policeOfficerMesh === 'function' ? policeOfficerMesh() : pedMesh(), 24, 'policeOfficers');
  R.trams = createLitInstVAO(tramMesh(), 6, 'trams');
  R.gondolas = createLitInstVAO(gondolaMesh(), 12, 'gondolas');
  R.signalBulbs = createLitInstVAO(signalBulbMesh(), 260, 'signalBulbs');
  R.balloons = createLitInstVAO(hotAirBalloonMesh(), 12, 'balloons');

  // Rain, Instanced Combat/Stunt/Grapple/Searchlight FX, Beacons, Shards+RooftopCaches, Shadows, Motes
  const quad = [-1, -1, 1, -1, 1, 1, -1, 1], qIdx = new Uint16Array([0, 1, 2, 0, 2, 3]);
  {
    const nRain = 420;
    R.rain = createRawInstanced(quad, qIdx, [['seed', 1, 4]], nRain, { quad: 0 });
    const rRng = mulberry32(0x7A19BEEF);
    for (let i = 0; i < nRain; i++) rawSet(R.rain, 'seed', i, [rRng(), rRng(), rRng(), rRng()]);
    flushRawAll(R.rain, nRain);
    R.fx = createRawInstanced(quad, qIdx, [['pos', 1, 3], ['col', 2, 3], ['param', 3, 4]], 260, { quad: 0 });
  }
  {
    const bQuad = [-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 1];
    R.beam = createRawInstanced(bQuad, qIdx, [['pos', 1, 3], ['col', 2, 3], ['active', 3, 1]], 12, { quad: 0 });
  }
  R.ring = createRawInstanced(quad, qIdx, [['pos', 1, 3], ['col', 2, 3], ['active', 3, 1]], 12, { quad: 0 });
  R.shards = createRawInstanced(quad, qIdx, [['pos', 1, 3], ['col', 2, 3], ['seed', 3, 1], ['active', 4, 1]], Math.max(48, SHARD_POSITIONS.length + 18), { quad: 0 });
  R.shadows = createRawInstanced(quad, qIdx, [['pos', 1, 3], ['size', 2, 1]], 180, { quad: 0 });
  {
    const n = 380, seeds = new Float32Array(n * 4), rng = mulberry32(0xA1B2C3D4);
    for (let i = 0; i < n * 4; i++) seeds[i] = rng();
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    putAttr(0, seeds, 4);
    gl.bindVertexArray(null);
    R.motes = { vao, count: n };
  }
  R.lightBase = lamps.concat(extraLights);
}

/* ==========================================================================
   7. LIVING CITY — 3D TRAFFIC, SPINNING WHEELS, RIVALS, CHOPPER & ENEMIES
   ========================================================================== */
const cars = [];
const rivalCars = [];
const policeUnits = [];
const policeOfficers = [];
const chopper = { active: false, x: 0, y: 38, z: 0, yaw: 0, spotX: 0, spotZ: 0 };
const peds = [];
const trams = [];
const anomalies = [];
const sentinels = [];
const projectiles = [];
const fxList = [];

const GONDOLA_COLORS = [[.98, .78, .5], [.55, .78, .92], [.9, .55, .65], [.62, .86, .68], [.84, .7, .95], [.95, .86, .6]];
const CAR_COLORS = [[.95, .62, .24], [.82, .84, .88], [.18, .26, .42], [.22, .56, .68], [.78, .20, .20], [.55, .58, .64], [.44, .36, .66], [.90, .82, .60], [.24, .64, .50], [.94, .95, .97]];
const PED_COLORS = [[.78, .42, .36], [.35, .52, .72], [.82, .74, .5], [.5, .66, .58], [.88, .6, .5], [.45, .4, .6], [.68, .68, .7], [.8, .55, .7], [.55, .6, .38], [.7, .45, .3]];

function spawnFx(x, y, z, col, size, mode = 0, dur = 0.45, vx = 0, vy = 0, vz = 0, yaw = 0, grow = 1.4) {
  if (fxList.length >= 230) fxList.shift();
  fxList.push({ x, y, z, col, size, mode, t: 0, dur, vx, vy, vz, yaw, grow });
}

function rectPath(cx, cz, half, s) {
  const L = 2 * half, Perim = 4 * L;
  s = ((s % Perim) + Perim) % Perim;
  if (s < L) return { x: cx - half + s, z: cz + half, tx: 1, tz: 0 };
  s -= L;
  if (s < L) return { x: cx + half, z: cz + half - s, tx: 0, tz: -1 };
  s -= L;
  if (s < L) return { x: cx + half - s, z: cz - half, tx: -1, tz: 0 };
  s -= L;
  return { x: cx - half, z: cz - half + s, tx: 0, tz: 1 };
}

function makeVehicleEntity(opts) {
  const def = VEHICLE_DEFS[opts.type] || VEHICLE_DEFS.sedan;
  return {
    id: 'v_' + Math.random().toString(36).slice(2, 8),
    type: def.id,
    x: opts.x || 0, y: opts.y || 0, z: opts.z || 0, yaw: opts.yaw || 0,
    vx: 0, vy: 0, vz: 0, speed: opts.speed || 0, baseSpeed: opts.speed || 10,
    color: (opts.color || [.92, .94, .97]).slice(),
    ns: !!opts.ns, road: opts.road || 0, dir: opts.dir || 1, pos: opts.pos || 0,
    ai: opts.ai !== false, owned: !!opts.owned, parked: !!opts.parked,
    showcase: !!opts.showcase, penthouseShowcase: !!opts.penthouseShowcase,
    pitch: 0, roll: 0, steerAngle: 0, steerVisual: 0, wheelSpin: 0,
    grounded: true, airTime: 0, nos: 100, drifting: false, driftScore: 0, driftMult: 1.0, honkT: 0
  };
}

function syncShowroomCars() {
  // Remove previous Penthouse showroom turntable vehicles
  for (let i = cars.length - 1; i >= 0; i--) {
    if (cars[i].penthouseShowcase) cars.splice(i, 1);
  }
  const paintCol = (typeof PAINT_PRESETS !== 'undefined' && typeof G !== 'undefined' && PAINT_PRESETS[G.carPaintIdx])
    ? PAINT_PRESETS[G.carPaintIdx].c : [.96, .97, .99];

  // Update Xinyue Garage turntable prize car paint
  for (const c of cars) {
    if (c.showcase && !c.penthouseShowcase) c.color = paintCol.slice();
  }

  // Populate Meridian Bay Penthouse 4-Turntable Supercar Showroom
  const owned = (typeof G !== 'undefined' && G.ownedCars) ? [...G.ownedCars].filter(t => VEHICLE_DEFS[t]) : ['sport', 'super'];
  const isOwnedPenthouse = typeof G !== 'undefined' && !!G.penthouseOwned;
  const displayList = isOwnedPenthouse
    ? (owned.length ? owned.slice(0, 4) : ['sport', 'super'])
    : ['super', 'sport', 'moto', 'offroad'];
  const showcaseColors = [
    paintCol,
    [0.98, 0.56, 0.22],
    [0.22, 0.80, 0.96],
    [0.94, 0.26, 0.58]
  ];
  for (let i = 0; i < Math.min(4, displayList.length); i++) {
    const tt = PENTHOUSE_TURNTABLES[i];
    const vType = displayList[i];
    const col = i === 0 ? paintCol : (isOwnedPenthouse ? paintCol : showcaseColors[i % showcaseColors.length]);
    cars.push(makeVehicleEntity({
      type: vType, x: tt.x, y: tt.y, z: tt.z, yaw: i * 1.15,
      color: col, ai: false, parked: true, showcase: true, penthouseShowcase: true
    }));
  }
}

function initHelicopters() {
  worldHelis.length = 0;
  const pads = helipads.slice(0, 5);
  for (let i = 0; i < pads.length; i++) {
    const hp = pads[i];
    worldHelis.push({
      id: 'heli_' + i,
      x: hp.x, y: hp.y, z: hp.z,
      homeX: hp.x, homeY: hp.y, homeZ: hp.z,
      yaw: i * 1.25, pitch: 0, roll: 0,
      vx: 0, vy: 0, vz: 0, speed: 0,
      rotorAngle: i * 1.1, rotorSpd: 0,
      color: i % 2 === 0 ? [0.94, 0.97, 1.0] : [0.32, 0.88, 1.0],
      parked: true
    });
  }
}

const WHITE_COL = [1, 1, 1];
const HURT_FLASH_COL = [1.3, 1.3, 1.3];
const PED_HURT_COL = [1.7, 1.7, 1.7];
const SIGNAL_COL_MAP = {
  red:    [1.85, 0.16, 0.14],
  yellow: [1.75, 1.18, 0.16],
  green:  [0.20, 1.80, 0.65]
};

function updateHelicopters(dt) {
  if (!R.chopper) return;
  const bodyMats = [], bodyCols = [];
  const mainMats = [], mainCols = [];
  const tailMats = [], tailCols = [];
  const piloted = G.pilotingHeli;

  for (let i = 0; i < worldHelis.length; i++) {
    const h = worldHelis[i];
    const isPiloted = piloted === h;

    if (!isPiloted) {
      if (!h.parked) {
        const damp = Math.exp(-dt * 4.5);
        h.vx *= damp; h.vz *= damp;
        h.x += h.vx * dt; h.z += h.vz * dt;
        h.speed = Math.hypot(h.vx, h.vz);
        const surfY = groundHeightAt(h.x, h.z, h.y + 1.0).y;
        if (h.y > surfY + 0.04) {
          h.vy = (h.vy || 0) - 12.0 * dt;
          h.y = Math.max(surfY, h.y + h.vy * dt);
        } else {
          h.y = surfY; h.vy = 0; h.vx = 0; h.vz = 0; h.speed = 0;
          h.parked = true;
        }
        const rotDamp = Math.exp(-dt * 6.0);
        h.pitch *= rotDamp;
        h.roll *= rotDamp;
      }
      if (h.parked) {
        h.rotorSpd = Math.max(0, (h.rotorSpd || 0) - dt * 22.0);
        if (h.rotorSpd < 0.05) h.rotorSpd = 0;
      }
    }
    h.rotorAngle = ((h.rotorAngle || 0) + (h.rotorSpd || 0) * dt) % TAU;

    const bm = m4chain(m4T(h.x, h.y, h.z), m4RY(h.yaw || 0), m4RX(h.pitch || 0), m4RZ(h.roll || 0));
    bodyMats.push(bm); bodyCols.push(h.color || WHITE_COL);
    mainMats.push(m4chain(bm, m4T(0, 3.04, -0.15), m4RY(h.rotorAngle))); mainCols.push(WHITE_COL);
    tailMats.push(m4chain(bm, m4T(0, 1.98, 5.62), m4RX(h.rotorAngle * 1.75))); tailCols.push(WHITE_COL);
  }

  if (chopper.active) {
    chopper.rotorAngle = ((chopper.rotorAngle || 0) + 34.0 * dt) % TAU;
    const hoverBob = Math.sin(state.time * 3.8) * 0.45;
    const cm = m4chain(m4T(chopper.x, chopper.y + hoverBob, chopper.z), m4RY(chopper.yaw), m4RX(-0.14), m4RZ(0.10));
    bodyMats.push(cm); bodyCols.push(WHITE_COL);
    mainMats.push(m4chain(cm, m4T(0, 3.04, -0.15), m4RY(chopper.rotorAngle))); mainCols.push(WHITE_COL);
    tailMats.push(m4chain(cm, m4T(0, 1.98, 5.62), m4RX(chopper.rotorAngle * 1.75))); tailCols.push(WHITE_COL);
  }

  uploadInstData(R.chopper, bodyMats, bodyCols, bodyMats.length);
  uploadInstData(R.chopperRotor, mainMats, mainCols, mainMats.length);
  uploadInstData(R.chopperTailRotor, tailMats, tailCols, tailMats.length);
}

function initCars() {
  cars.length = 0;
  rivalCars.length = 0;
  policeUnits.length = 0;
  chopper.active = false;
  // Xinyue Auto Showroom turntable prize car [50.5, -22.5]
  cars.push(makeVehicleEntity({ type: 'sport', x: 50.5, y: 0.27, z: -22.5, yaw: 0.6, color: [.96, .97, .99], ai: false, parked: true, showcase: true }));
  // Starter & off-street parked showcase vehicles in proper parking bays (well clear of active ROADS)
  cars.push(makeVehicleEntity({ type: 'sport',   x: 43.5,  z: -18.5, yaw: Math.PI * 0.5,  color: [.95, .96, .99], ai: false, parked: true, owned: true }));
  cars.push(makeVehicleEntity({ type: 'moto',    x: -42.5, z: -11.2, yaw: -Math.PI * 0.5, color: [.24, .84, .96], ai: false, parked: true, owned: false }));
  cars.push(makeVehicleEntity({ type: 'super',   x: -25.8, z: 195.5, yaw: -Math.PI * 0.5, color: [.94, .28, .60], ai: false, parked: true, owned: false }));
  cars.push(makeVehicleEntity({ type: 'offroad', x: -16.5, z: -106.0, yaw: Math.PI,       color: [.24, .34, .30], ai: false, parked: true, owned: false }));
  cars.push(makeVehicleEntity({ type: 'taxi',    x: 20.5,  z: 195.5, yaw: Math.PI * 0.5,  color: [.98, .76, .22], ai: false, parked: true, owned: false }));

  // Living multi-class avenue traffic (includes offroad SUVs!)
  const trafficTypes = ['sedan', 'sedan', 'taxi', 'taxi', 'sport', 'moto', 'offroad', 'super'];
  for (const road of ROADS) for (const dir of [-1, 1]) {
    if (carRng() < .18) continue;
    const ns = carRng() < .5;
    const tType = pick(carRng, trafficTypes);
    const color = tType === 'taxi' ? [.98, .76, .22] : pick(carRng, CAR_COLORS);
    const yaw = ns ? (dir > 0 ? Math.PI : 0) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
    const spd = rr(carRng, 8.0, tType === 'sport' || tType === 'super' ? 16.5 : 13.0);
    const v = makeVehicleEntity({ type: tType, ns, road, dir, pos: rr(carRng, -192, 192), speed: spd, yaw, color, ai: true });
    if (v.ns) { v.x = v.road + (v.dir > 0 ? -2.45 : 2.45); v.z = v.pos; }
    else { v.x = v.pos; v.z = v.road + (v.dir > 0 ? 2.45 : -2.45); }
    cars.push(v);
  }
  for (let i = 0; i < 6; i++) {
    const ns = carRng() < .5, road = pick(carRng, ROADS), dir = carRng() < .5 ? 1 : -1;
    const tType = pick(carRng, trafficTypes);
    const color = tType === 'taxi' ? [.98, .76, .22] : pick(carRng, CAR_COLORS);
    const v = makeVehicleEntity({
      type: tType, ns, road, dir, pos: rr(carRng, -190, 190),
      speed: rr(carRng, 9, 15), yaw: ns ? (dir > 0 ? Math.PI : 0) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2), color, ai: true
    });
    if (v.ns) { v.x = v.road + (v.dir > 0 ? -2.45 : 2.45); v.z = v.pos; }
    else { v.x = v.pos; v.z = v.road + (v.dir > 0 ? 2.45 : -2.45); }
    cars.push(v);
  }
  syncShowroomCars();
  initHelicopters();
}

function initPeds() {
  peds.length = 0;
  const fallbackRoles = [
    { role: '上班族', name: '子午白领' },
    { role: '街头画师', name: '艺文画师' },
    { role: '咖啡常客', name: '余晖常客' },
    { role: '霓虹摄影师', name: '夜拍旅人' },
    { role: '港口水手', name: '海湾水手' },
    { role: '改装车迷', name: '飙车爱好者' }
  ];
  const archList = (typeof NPC_ARCHETYPES !== 'undefined' && Array.isArray(NPC_ARCHETYPES) && NPC_ARCHETYPES.length)
    ? NPC_ARCHETYPES : fallbackRoles;
  const blocks = shuffled(pedRng, Array.from({ length: 36 }, (_, i) => i));
  const chosen = blocks.slice(0, 28);
  let idx = 0;
  for (const bi of chosen) {
    const c = bi % 6, r = Math.floor(bi / 6);
    const half = 24.6;
    const arch = archList[idx % archList.length];
    const startS = rr(pedRng, 0, 8 * half);
    const p0 = rectPath(CENTERS[c], CENTERS[r], half, startS);
    peds.push({
      id: 'ped_' + idx,
      role: arch.role || '市民',
      name: arch.name || arch.role || '子午市民',
      cx: CENTERS[c], cz: CENTERS[r], half, s: startS, dir: pedRng() < .5 ? 1 : -1,
      speed: rr(pedRng, .95, 1.55), scale: rr(pedRng, .93, 1.06), color: pick(pedRng, PED_COLORS),
      phase: rr(pedRng, 0, TAU), yaw: 0, x: p0.x, y: 0, z: p0.z,
      vx: 0, vy: 0, vz: 0, dodgeDir: 1,
      state: 'calm', stateT: 0, hurtT: 0,
      bubbleText: '', bubbleT: 0, bubbleKind: '', gifted: false,
      staticNpc: false
    });
    idx++;
  }
  for (let i = 0; i < shopNpcs.length; i++) {
    const npc = shopNpcs[i];
    const shopInfo = (typeof SHOPS !== 'undefined' && SHOPS[i]) ? SHOPS[i] : null;
    peds.push({
      id: 'ped_' + idx,
      role: '店主',
      name: shopInfo ? (shopInfo.name + ' · 店主') : '街区店主',
      x: npc.x, y: 0, z: npc.z, yaw: npc.yaw, homeYaw: npc.yaw,
      scale: 1.04, color: npc.color, phase: 0, speed: 0,
      vx: 0, vy: 0, vz: 0, dodgeDir: 1,
      state: 'calm', stateT: 0, hurtT: 0,
      bubbleText: '', bubbleT: 0, bubbleKind: '', gifted: false,
      staticNpc: true
    });
    idx++;
  }
}

function initTrams() {
  trams.length = 0;
  trams.push({ id: 'tram_0', s: 260, dir: 1, speed: 13.5, color: [.82, .92, .96], x: 0, y: 9.12, z: 0, yaw: 0 });
  trams.push({ id: 'tram_1', s: 1040, dir: 1, speed: 12.5, color: [.98, .78, .62], x: 0, y: 9.12, z: 0, yaw: 0 });
  for (const t of trams) {
    const p = rectPath(0, 0, 186, t.s), q = rectPath(0, 0, 186, t.s + 0.7);
    t.x = p.x; t.y = 9.12; t.z = p.z;
    t.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z));
  }
}

function getTrafficLightState(ns) {
  const cyc = ((state.time % 24.0) + 24.0) % 24.0;
  if (ns) {
    if (cyc < 9.2) return 'green';
    if (cyc < 11.0) return 'yellow';
    return 'red';
  }
  if (cyc >= 12.0 && cyc < 21.2) return 'green';
  if (cyc >= 21.2 && cyc < 23.0) return 'yellow';
  return 'red';
}

function isRedLightFor(ns) {
  return getTrafficLightState(ns) === 'red';
}

function updateTrafficSignals() {
  if (!R.signalBulbs || !trafficBulbSlots.length) return;
  const nsState = getTrafficLightState(true);
  const ewState = getTrafficLightState(false);
  const mats = [], cols = [];
  for (let i = 0; i < trafficBulbSlots.length; i++) {
    const slot = trafficBulbSlots[i];
    const st = slot.ns ? nsState : ewState;
    const pos = st === 'green' ? slot.greenPos : st === 'yellow' ? slot.yellowPos : slot.redPos;
    mats.push(m4T(pos[0], pos[1], pos[2]));
    cols.push(SIGNAL_COL_MAP[st]);
  }
  uploadInstData(R.signalBulbs, mats, cols, mats.length);
}

function initBalloons() {
  balloons.length = 0;
  const defs = [
    { id: 'bal_park',     label: '中央公园观光热气球', homeX:   0, homeZ: -118,  homeY: 0.42, moored: true,  cx:    0, cz: -118, rx: 24, rz: 20, baseY: 26, ampY: 2.2, speed: 2.1, phase: 0.4, color: [1.0, 0.72, 0.36] },
    { id: 'bal_harbor_w', label: '子午湾海滨热气球',   homeX: -34, homeZ: 195.5, homeY: 0.42, moored: true,  cx:  -34, cz:  206, rx: 22, rz: 15, baseY: 24, ampY: 2.0, speed: 2.2, phase: 1.7, color: [0.42, 0.90, 1.0] },
    { id: 'bal_harbor_e', label: '摩天轮海湾热气球',   moored: false, cx:   68, cz:  206, rx: 22, rz: 15, baseY: 32, ampY: 2.5, speed: 2.5, phase: 3.1, color: [1.0, 0.46, 0.78] },
    { id: 'bal_core',     label: '子午广场云端热气球', moored: false, cx:   31, cz:  -31, rx: 20, rz: 20, baseY: 68, ampY: 2.2, speed: 2.0, phase: 4.4, color: [0.98, 0.82, 0.44] },
    { id: 'bal_old',      label: '旧城钟楼暮色热气球', moored: false, cx: -105, cz: -135, rx: 24, rz: 20, baseY: 34, ampY: 2.0, speed: 1.9, phase: 5.2, color: [0.96, 0.56, 0.34] },
    { id: 'bal_art',      label: '艺文区霓虹热气球',   moored: false, cx:  135, cz:  -93, rx: 22, rz: 18, baseY: 38, ampY: 2.3, speed: 2.4, phase: 2.5, color: [0.76, 0.54, 1.0] }
  ];
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i];
    let safeBaseY = d.baseY;
    if (!d.moored && typeof colliders !== 'undefined' && colliders.length) {
      let maxBldH = 0;
      const minOX = d.cx - d.rx - 7.5, maxOX = d.cx + d.rx + 7.5;
      const minOZ = d.cz - d.rz - 7.5, maxOZ = d.cz + d.rz + 7.5;
      for (let j = 0; j < colliders.length; j++) {
        const c = colliders[j];
        if ((c.h || 0) <= 2.4) continue;
        if (c.maxX >= minOX && c.minX <= maxOX && c.maxZ >= minOZ && c.minZ <= maxOZ) {
          if (c.h > maxBldH) maxBldH = c.h;
        }
      }
      if (maxBldH > 0) safeBaseY = Math.max(safeBaseY, maxBldH + d.ampY + 2.2);
    }
    let x = d.moored ? d.homeX : (d.cx + Math.cos(d.phase) * d.rx);
    let z = d.moored ? d.homeZ : (d.cz + Math.sin(d.phase) * d.rz);
    const y = d.moored ? d.homeY : safeBaseY;
    if (!d.moored) {
      const [rx, rz] = resolveBalloonXZ(x, y, z, 6.6);
      x = rx; z = rz;
    }
    balloons.push({
      id: d.id, label: d.label, cx: d.cx, cz: d.cz, rx: d.rx, rz: d.rz,
      homeX: d.homeX !== undefined ? d.homeX : d.cx,
      homeZ: d.homeZ !== undefined ? d.homeZ : d.cz,
      homeY: d.homeY !== undefined ? d.homeY : safeBaseY,
      moored: !!d.moored, unmoored: false, burnerT: 0, boardGraceT: 0,
      baseY: safeBaseY, ampY: d.ampY, speed: d.speed, phase: d.phase, bobSeed: i * 1.37,
      x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, color: d.color
    });
  }
}

function updateBalloons(dt) {
  if (!balloons.length) return;
  const mats = [], cols = [];
  const t = state.time || 0;
  const px = (typeof G !== 'undefined') ? (G.driving ? G.driving.x : G.player.x) : 0;
  const pz = (typeof G !== 'undefined') ? (G.driving ? G.driving.z : G.player.z) : 0;

  for (let i = 0; i < balloons.length; i++) {
    const b = balloons[i];
    if (typeof G !== 'undefined' && G.ridingBalloon === b) {
      mats.push(m4chain(m4T(b.x, b.y, b.z), m4RY(b.yaw || 0)));
      cols.push(b.color);
      continue;
    }
    if (b.moored) {
      if (b.unmoored) {
        const distPlayer = Math.hypot(px - b.x, pz - b.z);
        if (distPlayer > 24.0) {
          const dts = dt || 0.016;
          const k = Math.min(1, dts * 1.35);
          const horizDist = Math.hypot(b.homeX - b.x, b.homeZ - b.z);
          let nx = b.x, ny = b.y, nz = b.z;
          if (horizDist > 2.5) {
            const tryX = lerp(b.x, b.homeX, k), tryZ = lerp(b.z, b.homeZ, k);
            const [resX, resZ, blocked] = resolveBalloonXZ(tryX, b.y, tryZ, 6.6);
            if (blocked && b.y < 74.0) {
              ny = Math.min(74.0, b.y + 12.0 * dts);
              const [rx2, rz2] = resolveBalloonXZ(b.x, ny, b.z, 6.6);
              nx = rx2; nz = rz2;
            } else {
              nx = resX; nz = resZ;
              if (b.y > 72.0 && horizDist > 8.0) ny = b.y;
              else if (!blocked) ny = lerp(b.y, Math.max(b.homeY, b.y), k);
            }
          } else {
            nx = lerp(b.x, b.homeX, k);
            nz = lerp(b.z, b.homeZ, k);
            ny = lerp(b.y, b.homeY, k);
            const [resX, resZ] = resolveBalloonXZ(nx, ny, nz, 6.6);
            nx = resX; nz = resZ;
          }
          b.vx = dt > 1e-4 ? (nx - b.x) / dt : 0;
          b.vz = dt > 1e-4 ? (nz - b.z) / dt : 0;
          b.x = nx; b.y = ny; b.z = nz;
          if (Math.hypot(b.x - b.homeX, b.z - b.homeZ) < 0.35 && Math.abs(b.y - b.homeY) < 0.25) {
            b.x = b.homeX; b.y = b.homeY; b.z = b.homeZ;
            b.unmoored = false;
            b.vx = 0; b.vz = 0;
          }
        } else {
          b.vx = 0; b.vz = 0;
        }
      } else {
        b.x = b.homeX; b.z = b.homeZ;
        b.y = b.homeY + Math.sin(t * 1.6 + b.bobSeed) * 0.08;
        b.vx = 0; b.vz = 0;
      }
      mats.push(m4chain(m4T(b.x, b.y, b.z), m4RY(b.yaw || 0)));
      cols.push(b.color);
      continue;
    }

    const avgR = Math.max(10, (b.rx + b.rz) * 0.5);
    const omega = b.speed / avgR;
    b.phase = (b.phase + omega * (dt || 0)) % TAU;
    const rawX = b.cx + Math.cos(b.phase) * b.rx;
    const rawZ = b.cz + Math.sin(b.phase) * b.rz;
    let ny = b.baseY + Math.sin(t * 0.55 + b.bobSeed) * b.ampY;
    const [nx, nz] = resolveBalloonXZ(rawX, ny, rawZ, 6.6);
    for (let j = 0; j < colliders.length; j++) {
      const c = colliders[j];
      const ch = c.h || 0;
      if (ch <= 2.4) continue;
      if (nx >= c.minX - 6.35 && nx <= c.maxX + 6.35 && nz >= c.minZ - 6.35 && nz <= c.maxZ + 6.35 && ny >= ch - 0.45) {
        ny = Math.max(ny, ch + 0.48);
      }
    }
    if (dt > 1e-4) {
      b.vx = (nx - b.x) / dt;
      b.vz = (nz - b.z) / dt;
    } else {
      b.vx = -Math.sin(b.phase) * b.rx * omega;
      b.vz =  Math.cos(b.phase) * b.rz * omega;
    }
    b.x = nx; b.y = ny; b.z = nz;
    b.yaw = Math.atan2(-b.vx, -b.vz);
    mats.push(m4chain(m4T(b.x, b.y, b.z), m4RY(b.yaw)));
    cols.push(b.color);
  }
  if (R.balloons) uploadInstData(R.balloons, mats, cols, mats.length);
}

function pushVehicleWheels(car, bodyMat, wMats, wCols) {
  const def = VEHICLE_DEFS[car.type] || VEHICLE_DEFS.sedan;
  const r = def.wheelR || 0.36;
  const track = def.wheelTrack !== undefined ? def.wheelTrack : 0.86;
  const zf = def.wheelZf !== undefined ? def.wheelZf : -1.36;
  const zr = def.wheelZr !== undefined ? def.wheelZr : 1.32;
  const steer = car.steerVisual || 0;
  const spin = -(car.wheelSpin || 0);
  const rimCol = WHITE_COL;
  const scaleM = m4S(r, r, r);

  if (def.twoWheel || car.type === 'moto') {
    wMats.push(m4chain(bodyMat, m4T(0, r, zf), m4RY(steer), m4RX(spin), scaleM)); wCols.push(rimCol);
    wMats.push(m4chain(bodyMat, m4T(0, r, zr), m4RX(spin), scaleM)); wCols.push(rimCol);
  } else {
    // Front Left & Front Right (steered + spun)
    wMats.push(m4chain(bodyMat, m4T(-track, r, zf), m4RY(steer), m4RX(spin), scaleM)); wCols.push(rimCol);
    wMats.push(m4chain(bodyMat, m4T( track, r, zf), m4RY(steer + Math.PI), m4RX(-spin), scaleM)); wCols.push(rimCol);
    // Rear Left & Rear Right (spun)
    wMats.push(m4chain(bodyMat, m4T(-track, r, zr), m4RX(spin), scaleM)); wCols.push(rimCol);
    wMats.push(m4chain(bodyMat, m4T( track, r, zr), m4RY(Math.PI), m4RX(-spin), scaleM)); wCols.push(rimCol);
  }
}

function updateCars(dt) {
  const buckets = {
    sedan: [[], []], taxi: [[], []], moto: [[], []],
    sport: [[], []], super: [[], []], offroad: [[], []], police: [[], []]
  };
  const wheelMats = [], wheelCols = [];
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;

  for (const car of cars) {
    const def = VEHICLE_DEFS[car.type] || VEHICLE_DEFS.sedan;
    if (car.showcase) {
      car.yaw += dt * 0.42;
      const bm = m4chain(m4T(car.x, car.y || 0.27, car.z), m4RY(car.yaw));
      const b = buckets[car.type] || buckets.sport;
      b[0].push(bm); b[1].push(car.color);
      pushVehicleWheels(car, bm, wheelMats, wheelCols);
      continue;
    }
    if (car !== G.driving && car.ai && !car.parked) {
      let targetSpd = car.baseSpeed;
      const sig = getTrafficLightState(car.ns);
      let clampedStopPos = null;
      const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
      const rx = Math.cos(car.yaw), rz = -Math.sin(car.yaw);

      for (let ii = 0; ii < ROADS.length; ii++) {
        const inter = ROADS[ii];
        const stopPos = inter - car.dir * 8.8;
        const distToStop = (stopPos - car.pos) * car.dir;

        // 1. Strict Red / Yellow stop-line braking BEFORE crosswalk
        if ((sig === 'red' || (sig === 'yellow' && distToStop > 2.8)) && distToStop >= -0.8 && distToStop <= 26.0) {
          targetSpd = Math.min(targetSpd, Math.max(0, (distToStop - 0.35) * 0.78));
          if (distToStop <= 1.0) {
            targetSpd = 0;
            car.speed = Math.min(car.speed, Math.max(0, (distToStop - 0.15) * 3.0));
            if (distToStop <= 0.35) clampedStopPos = stopPos;
          }
          break;
        }

        // 2. Anti-gridlock "don't block the box" check on green light
        if (sig === 'green' && distToStop >= 0 && distToStop <= 3.0) {
          let exitBlocked = false;
          for (let oi = 0; oi < cars.length; oi++) {
            const other = cars[oi];
            if (other === car || other.showcase || !other.ai || other.ns !== car.ns || other.dir !== car.dir) continue;
            if ((other.speed || 0) >= 0.8) continue;
            const dxO = other.x - car.x, dzO = other.z - car.z;
            const fg = dxO * fx + dzO * fz, lg = Math.abs(dxO * rx + dzO * rz);
            if (fg >= 8.5 && fg <= 20.5 && lg < 1.8) { exitBlocked = true; break; }
          }
          if (exitBlocked) {
            targetSpd = 0;
            car.speed = Math.min(car.speed, Math.max(0, distToStop * 2.2));
            if (distToStop <= 0.45) clampedStopPos = stopPos;
            break;
          }
        }

        // 3. Yield only to actively moving perpendicular AI vehicles clearing the intersection box
        if (distToStop >= -0.8 && distToStop <= 14.0) {
          const ix = car.ns ? car.road : inter;
          const iz = car.ns ? inter : car.road;
          for (let oi = 0; oi < cars.length; oi++) {
            const other = cars[oi];
            if (other === car || other.showcase || !other.ai || other.ns === car.ns) continue;
            if ((other.speed || 0) > 0.5 && Math.abs(other.x - ix) < 5.8 && Math.abs(other.z - iz) < 5.8) {
              targetSpd = Math.min(targetSpd, Math.max(0, (distToStop - 0.5) * 1.1));
              if (distToStop <= 0.8) {
                targetSpd = 0;
                car.speed = Math.min(car.speed, Math.max(0, (distToStop - 0.15) * 3.0));
              }
              break;
            }
          }
        }
      }

      // 4. Tight player-in-lane check (sidewalk pedestrians never freeze road traffic)
      const dxP = px - car.x, dzP = pz - car.z;
      const fwdP = dxP * fx + dzP * fz, latP = Math.abs(dxP * rx + dzP * rz);
      if (!G.driving && !G.pilotingHeli && G.player.y < 2.2 && fwdP > 1.0 && fwdP < 10.5 && latP < 1.22) {
        targetSpd = 0;
        if (car.honkT <= 0 && fwdP < 8.5 && G.mode === 'playing') { car.honkT = 4.5; audioHorn(0.45); }
      }
      if (car.honkT > 0) car.honkT -= dt;

      // 5. Live 2D world-space vehicle spacing & smooth lateral passing around abandoned player cars
      let needPass = false;
      for (let oi = 0; oi < cars.length; oi++) {
        const other = cars[oi];
        if (other === car || other.showcase) continue;
        const dxO = other.x - car.x, dzO = other.z - car.z;
        const fwdGap = dxO * fx + dzO * fz;
        const latGap = Math.abs(dxO * rx + dzO * rz);
        if (!other.ai && Math.abs(other.speed || 0) < 0.3) {
          if (fwdGap > 0 && fwdGap < 18.0 && latGap < 1.85) needPass = true;
        } else if (other.ai && fwdGap > 0 && fwdGap < 21.0 && latGap < 1.75) {
          targetSpd = Math.min(targetSpd, Math.max(0, (fwdGap - 7.4) * 1.9));
          if (fwdGap < 7.7) car.speed = Math.min(car.speed, Math.max(0, (fwdGap - 7.2) * 2.4));
        }
      }
      car.laneOffset = lerp(car.laneOffset || 0, needPass ? 2.35 : 0, Math.min(1, dt * 3.5));

      car.speed += (targetSpd - car.speed) * Math.min(1, dt * 6.0);
      car.pos += car.dir * car.speed * dt;
      if (clampedStopPos !== null && (clampedStopPos - car.pos) * car.dir < 0) {
        car.pos = clampedStopPos;
        car.speed = 0;
      }
      car.wheelSpin = (car.wheelSpin || 0) + (car.speed / Math.max(0.28, def.wheelR || 0.36)) * dt;
      if (car.pos > 198) car.pos = -198; else if (car.pos < -198) car.pos = 198;
      const baseX = car.ns ? (car.road + (car.dir > 0 ? -2.45 : 2.45)) : car.pos;
      const baseZ = car.ns ? car.pos : (car.road + (car.dir > 0 ? 2.45 : -2.45));
      car.x = baseX + rx * (car.laneOffset || 0);
      car.z = baseZ + rz * (car.laneOffset || 0);
    } else if (car !== G.driving && !car.ai) {
      car.vx *= Math.exp(-dt * 4.5); car.vz *= Math.exp(-dt * 4.5);
      car.x += car.vx * dt; car.z += car.vz * dt;
      if (car.y > 0) {
        car.vy = (car.vy || 0) - 22 * dt;
        car.y = Math.max(0, car.y + car.vy * dt);
        if (car.y === 0) car.vy = 0;
      }
      car.pitch *= Math.exp(-dt * 8); car.roll *= Math.exp(-dt * 8);
    }

    const b = buckets[car.type] || buckets.sedan;
    const bm = (Math.abs(car.pitch || 0) > 0.002 || Math.abs(car.roll || 0) > 0.002)
      ? m4chain(m4T(car.x, car.y || 0, car.z), m4RY(car.yaw), m4RX(car.pitch || 0), m4RZ(car.roll || 0))
      : m4chain(m4T(car.x, car.y || 0, car.z), m4RY(car.yaw));
    b[0].push(bm);
    const hurtFlash = car.flashT > 0 ? HURT_FLASH_COL : car.color;
    if (car.flashT > 0) car.flashT -= dt;
    b[1].push(hurtFlash);
    pushVehicleWheels(car, bm, wheelMats, wheelCols);
  }

  // Head-to-Head Rival Street Racers
  for (const rv of rivalCars) {
    const def = VEHICLE_DEFS[rv.type] || VEHICLE_DEFS.sport;
    rv.wheelSpin = (rv.wheelSpin || 0) + ((rv.speed || 22) / Math.max(0.28, def.wheelR || 0.36)) * dt;
    const bm = m4chain(m4T(rv.x, rv.y || 0, rv.z), m4RY(rv.yaw), m4RX(rv.pitch || 0), m4RZ(rv.roll || 0));
    const b = buckets[rv.type] || buckets.sport;
    b[0].push(bm);
    b[1].push(rv.color || [1.0, 0.32, 0.72]);
    pushVehicleWheels(rv, bm, wheelMats, wheelCols);
  }

  // Police Cruisers (100% authentic police interceptor mesh & livery)
  for (const pol of policeUnits) {
    const def = VEHICLE_DEFS.police || VEHICLE_DEFS.sedan;
    pol.wheelSpin = (pol.wheelSpin || 0) + ((pol.speed || 16) / Math.max(0.28, def.wheelR || 0.38)) * dt;
    const bm = m4chain(m4T(pol.x, pol.y || 0, pol.z), m4RY(pol.yaw), m4RZ(pol.roll || 0));
    buckets.police[0].push(bm);
    buckets.police[1].push(WHITE_COL);
    pushVehicleWheels(pol, bm, wheelMats, wheelCols);
  }

  for (const k of Object.keys(buckets)) {
    if (R.veh && R.veh[k]) uploadInstData(R.veh[k], buckets[k][0], buckets[k][1], buckets[k][0].length);
  }
  if (R.vehWheels) uploadInstData(R.vehWheels, wheelMats, wheelCols, wheelMats.length);

  // Rooftop World Helicopters & 5★ Police Helicopter (fuselage + spinning main & tail rotors)
  updateHelicopters(dt);
}

function updateDestructProps(dt) {
  if (!R.destructProps) return;
  const mats = [], cols = [];
  for (let i = 0; i < destructProps.length; i++) {
    const dp = destructProps[i];
    if (!dp.active) {
      dp.respawnT -= dt;
      if (dp.respawnT <= 0) {
        dp.active = true; dp.knocked = false;
        dp.x = dp.origX; dp.y = 0; dp.z = dp.origZ;
        dp.vx = 0; dp.vy = 0; dp.vz = 0;
        dp.pitch = 0; dp.roll = 0; dp.rotVel = 0;
      }
      continue;
    }
    if (dp.knocked) {
      dp.vy -= 22.0 * dt;
      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt;
      dp.z += dp.vz * dt;
      dp.pitch += dp.rotVel * dt;
      dp.roll += dp.rotVel * 0.72 * dt;
      if (dp.y < 0.14) {
        dp.y = 0.14;
        dp.vy = -dp.vy * 0.32;
        dp.vx *= 0.72; dp.vz *= 0.72; dp.rotVel *= 0.72;
      }
      dp.respawnT -= dt;
      if (dp.respawnT <= 0) {
        dp.active = false;
        dp.respawnT = 16.0;
        continue;
      }
      mats.push(m4chain(m4T(dp.x, dp.y, dp.z), m4RY(dp.yaw), m4RX(dp.pitch), m4RZ(dp.roll)));
    } else {
      mats.push(m4chain(m4T(dp.x, 0, dp.z), m4RY(dp.yaw)));
    }
    cols.push(dp.color);
  }
  uploadInstData(R.destructProps, mats, cols, mats.length);
}

function updatePeds(dt) {
  const mats = [], cols = [];
  const px = G.driving ? G.driving.x : G.player.x;
  const pz = G.driving ? G.driving.z : G.player.z;
  const t = state.time || 0;

  for (const p of peds) {
    if (p.bubbleT > 0) {
      p.bubbleT -= dt;
      if (p.bubbleT <= 0) { p.bubbleT = 0; p.bubbleText = ''; }
    }
    if (p.hurtT > 0) p.hurtT = Math.max(0, p.hurtT - dt);
    if (p.stateT > 0) {
      p.stateT -= dt;
      if (p.stateT <= 0) {
        if (p.state === 'dodge') {
          p.state = 'flee';
          p.stateT = 4.5;
        } else {
          p.state = 'calm';
          p.stateT = 0;
        }
      }
    }

    const st = p.state || 'calm';
    const col = p.hurtT > 0 ? PED_HURT_COL : p.color;

    if (st === 'dodge') {
      const nx = p.x + (p.vx || 0) * dt;
      const nz = p.z + (p.vz || 0) * dt;
      let blocked = false;
      for (let ci = 0; ci < colliders.length; ci++) {
        const c = colliders[ci];
        if (c.h > 1.5 && nx > c.minX - 0.35 && nx < c.maxX + 0.35 && nz > c.minZ - 0.35 && nz < c.maxZ + 0.35) {
          blocked = true; break;
        }
      }
      if (!blocked) { p.x = clamp(nx, -196, 196); p.z = clamp(nz, -196, 199); }
      else { p.vx *= -0.25; p.vz *= -0.25; }
      p.vx *= Math.exp(-dt * 3.0);
      p.vz *= Math.exp(-dt * 3.0);
      p.vy = (p.vy || 0) - 20.0 * dt;
      p.y = Math.max(0, (p.y || 0) + p.vy * dt);
      if (p.y === 0 && p.vy < 0) p.vy = 0;
      const tilt = 0.36 * (p.dodgeDir || 1);
      mats.push(m4chain(m4T(p.x, 0.02 + p.y, p.z), m4RY(p.yaw), m4RZ(tilt), m4S(p.scale, p.scale, p.scale)));
      cols.push(col);
      continue;
    }

    if (p.y > 0) {
      p.vy = (p.vy || 0) - 20.0 * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
      if (p.y === 0) p.vy = 0;
    }

    if (st === 'cower') {
      const jitterX = Math.sin(t * 42 + p.phase) * 0.045;
      const jitterZ = Math.cos(t * 38 + p.phase) * 0.045;
      const faceP = Math.atan2(-(px - p.x), -(pz - p.z));
      p.yaw = lerpAngle(p.yaw, faceP, Math.min(1, dt * 8));
      mats.push(m4chain(m4T(p.x + jitterX, 0.01 + p.y, p.z + jitterZ), m4RY(p.yaw), m4RX(0.45), m4S(p.scale, p.scale * 0.64, p.scale)));
      cols.push(col);
      continue;
    }

    if (st === 'greet') {
      const faceP = Math.atan2(-(px - p.x), -(pz - p.z));
      p.yaw = lerpAngle(p.yaw, faceP, Math.min(1, dt * 8));
      const nod = Math.sin(t * 5.2 + p.phase) * 0.04;
      mats.push(m4chain(m4T(p.x, 0.02 + Math.abs(nod) * 0.5, p.z), m4RY(p.yaw), m4RX(nod), m4S(p.scale, p.scale, p.scale)));
      cols.push(col);
      continue;
    }

    if (st === 'flee') {
      if (p.staticNpc) {
        const dx = p.x - px, dz = p.z - pz;
        const d = Math.hypot(dx, dz) || 1;
        const tyaw = Math.atan2(-dx, -dz);
        p.yaw = lerpAngle(p.yaw, tyaw, Math.min(1, dt * 10));
        const bob = Math.abs(Math.sin(t * 14 + p.phase)) * 0.06;
        mats.push(m4chain(m4T(p.x, 0.01 + bob, p.z), m4RY(p.yaw), m4RX(0.24), m4S(p.scale, p.scale, p.scale)));
        cols.push(col);
        continue;
      }
      const a0 = rectPath(p.cx, p.cz, p.half, p.s);
      const aPlus = rectPath(p.cx, p.cz, p.half, p.s + 1.2);
      const aMinus = rectPath(p.cx, p.cz, p.half, p.s - 1.2);
      const dPlus = Math.hypot(aPlus.x - px, aPlus.z - pz);
      const dMinus = Math.hypot(aMinus.x - px, aMinus.z - pz);
      p.dir = dPlus >= dMinus ? 1 : -1;
      const spd = Math.max(1.2, p.speed) * 3.1;
      p.s += p.dir * spd * dt;
      const Perim = 8 * p.half; if (p.s > Perim * 3) p.s -= Perim * 4; if (p.s < 0) p.s += Perim * 4;
      const a = rectPath(p.cx, p.cz, p.half, p.s), b = rectPath(p.cx, p.cz, p.half, p.s + p.dir * .7);
      p.x = a.x; p.z = a.z;
      const tyaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      p.yaw = lerpAngle(p.yaw, tyaw, Math.min(1, dt * 12));
      p.phase += dt * spd * 3.4;
      const bob = Math.abs(Math.sin(p.phase)) * 0.065;
      mats.push(m4chain(m4T(p.x, 0.01 + bob, p.z), m4RY(p.yaw), m4RX(0.24), m4S(p.scale, p.scale, p.scale)));
      cols.push(col);
      continue;
    }

    if (p.staticNpc) {
      const bob = Math.sin(t * 2.1 + p.x) * 0.015;
      if (p.homeYaw !== undefined) p.yaw = lerpAngle(p.yaw, p.homeYaw, Math.min(1, dt * 3));
      mats.push(m4chain(m4T(p.x, 0.02 + bob, p.z), m4RY(p.yaw), m4S(p.scale, p.scale, p.scale)));
      cols.push(col);
      continue;
    }
    const nearCar = G.driving && Math.hypot(p.x - px, p.z - pz) < 7.5 && Math.abs(G.driving.speed) > 8;
    const spd = p.speed * (nearCar ? 2.1 : 1.0);
    p.s += p.dir * spd * dt;
    const Perim = 8 * p.half; if (p.s > Perim * 3) p.s -= Perim * 4; if (p.s < 0) p.s += Perim * 4;
    const a = rectPath(p.cx, p.cz, p.half, p.s), b = rectPath(p.cx, p.cz, p.half, p.s + p.dir * .7);
    p.x = a.x; p.z = a.z;
    const tyaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
    p.yaw = lerpAngle(p.yaw, tyaw, Math.min(1, dt * 7));
    p.phase += dt * spd * 3.0;
    const bob = Math.abs(Math.sin(p.phase)) * 0.032;
    mats.push(m4chain(m4T(p.x, 0.01 + bob, p.z), m4RY(p.yaw), m4S(p.scale, p.scale, p.scale)));
    cols.push(col);
  }
  uploadInstData(R.peds, mats, cols, peds.length);
  updatePoliceOfficersVisuals(dt);
}

function updatePoliceOfficersVisuals(dt) {
  if (!R.policeOfficers) return;
  const mats = [], cols = [];
  for (const off of policeOfficers) {
    const moving = !!off.moving || Math.hypot(off.vx || 0, off.vz || 0) > 0.25 || (off.spd || 0) > 0.25;
    off.phase = (off.phase || 0) + dt * (moving ? 7.5 : 2.4);
    const bob = moving ? Math.abs(Math.sin(off.phase)) * 0.045 : Math.sin(off.phase) * 0.012;
    const pitch = (off.swingT || 0) > 0 ? 0.35 : off.state === 'attack' ? 0.08 : 0;
    mats.push(m4chain(m4T(off.x, (off.y || 0) + bob, off.z), m4RY(off.yaw || 0), m4RX(pitch)));
    cols.push((off.hurtT || 0) > 0 ? [1.8, 1.8, 1.8] : [1, 1, 1]);
  }
  uploadInstData(R.policeOfficers, mats, cols, policeOfficers.length);
}

function updateTrams(dt) {
  const mats = [], cols = [];
  for (const t of trams) {
    t.s += t.dir * t.speed * dt;
    const p = rectPath(0, 0, 186, t.s), q = rectPath(0, 0, 186, t.s + t.dir * 1.2);
    t.x = p.x; t.y = 9.12; t.z = p.z;
    const tyaw = Math.atan2(-(q.x - p.x), -(q.z - p.z));
    t.yaw = lerpAngle(t.yaw, tyaw, Math.min(1, dt * 4.5));
    mats.push(m4chain(m4T(t.x, t.y, t.z), m4RY(t.yaw)));
    cols.push(t.color);
  }
  uploadInstData(R.trams, mats, cols, trams.length);
}

function updateGondolas() {
  const mats = [], cols = [];
  for (let i = 0; i < 12; i++) {
    const a = state.wheelAngle + i / 12 * TAU;
    mats.push(m4T(31 + Math.cos(a) * 12.8, 17 + Math.sin(a) * 12.8 - 1.24, 242));
    cols.push(GONDOLA_COLORS[i % GONDOLA_COLORS.length]);
  }
  uploadInstData(R.gondolas, mats, cols, 12);
}

function updateAnomalyVisuals() {
  if (!R.anomCores || !R.enemies) return;
  const cMats = [], cCols = [], rMats = [], rCols = [];
  const eBuckets = { mimic: [[], []], stalker: [[], []], archon: [[], []], boss: [[], []] };
  const t = state.time;

  for (const a of anomalies) {
    if (a.cleared) continue;
    const hover = 2.25 + Math.sin(t * 1.9 + a.phase) * 0.28;
    cMats.push(m4chain(m4T(a.x, hover, a.z), m4RY(t * 0.9 + a.phase), m4RX(Math.sin(t * 1.2) * 0.18)));
    cCols.push(a.color);
    rMats.push(m4chain(m4T(a.x, hover, a.z), m4RY(-t * 1.35), m4RZ(t * 0.75 + a.phase)));
    rCols.push(a.color);
  }

  for (const s of sentinels) {
    const arch = (s.archetype && eBuckets[s.archetype]) ? s.archetype : 'mimic';
    const isHover = arch === 'archon';
    const isBoss = arch === 'boss';
    const bob = isHover ? Math.sin(t * 2.8 + (s.orbitA || 0)) * 0.22
              : isBoss  ? Math.sin(t * 1.6) * 0.08
              : Math.abs(Math.sin(t * 4.5 + (s.orbitA || 0))) * 0.06;
    const staggerDip = s.staggeredT > 0 ? -0.25 : 0;
    const scl = (s.hurtT > 0 ? 1.09 : 1.0) * (s.scale || 1.0);
    const tilt = s.staggeredT > 0 ? Math.sin(t * 18) * 0.12 : (s.telegraphT > 0 ? -0.14 : 0);
    const m = m4chain(m4T(s.x, (s.y || 0) + bob + staggerDip, s.z), m4RY(s.yaw || 0), m4RX(tilt), m4S(scl, scl, scl));

    let tint = [1, 1, 1];
    if (s.hurtT > 0) tint = [2.0, 2.0, 2.0];
    else if (s.staggeredT > 0) {
      const pulse = 1.25 + 0.45 * Math.sin(t * 14);
      tint = [pulse * 1.25, pulse * 0.98, 0.35];
    } else if (s.parryable) {
      tint = [1.75, 1.32, 0.42];
    } else if (s.freezeT > 0) {
      tint = [0.45, 1.32, 1.75];
    } else if (s.primedElem === 'light') {
      tint = [1.38, 1.08, 0.52];
    } else if (s.primedElem === 'plasma') {
      tint = [1.45, 0.52, 1.25];
    } else if (s.primedElem === 'cryo') {
      tint = [0.52, 1.25, 1.48];
    }
    eBuckets[arch][0].push(m);
    eBuckets[arch][1].push(tint);
  }

  uploadInstData(R.anomCores, cMats, cCols, cMats.length);
  uploadInstData(R.anomRings, rMats, rCols, rMats.length);
  for (const arch of Object.keys(eBuckets)) {
    uploadInstData(R.enemies[arch], eBuckets[arch][0], eBuckets[arch][1], eBuckets[arch][0].length);
  }
}

function updateFxBuffer(dt) {
  if (!R.fx) return;
  let n = 0;
  // 1. Active Street Race holographic checkpoint arch
  if (G.race && G.race.active) {
    const cp = RACE_CHECKPOINTS[G.race.idx];
    if (cp) {
      const nextCp = RACE_CHECKPOINTS[Math.min(RACE_CHECKPOINTS.length - 1, G.race.idx + 1)];
      const yaw = nextCp && nextCp !== cp ? Math.atan2(-(nextCp[0] - cp[0]), -(nextCp[1] - cp[1])) : 0;
      rawSet(R.fx, 'pos', n, [cp[0], 0.1, cp[1]]);
      rawSet(R.fx, 'col', n, [1.0, 0.38, 0.82]);
      rawSet(R.fx, 'param', n, [5.4, 3.0, yaw, 0.95]);
      n++;
    }
  }
  // 2. Active Taxi / Courier beacon arch
  if (G.courier && G.courier.active) {
    const tp = G.courier.stage === 'pickup' ? G.courier.pick : G.courier.drop;
    rawSet(R.fx, 'pos', n, [tp[0], 0.1, tp[1]]);
    rawSet(R.fx, 'col', n, G.courier.stage === 'pickup' ? [0.38, 0.96, 0.72] : [1.0, 0.74, 0.32]);
    rawSet(R.fx, 'param', n, [3.6, 3.0, state.time * 0.8, 0.92]);
    n++;
  }
  // 3. Custom GPS pin ring
  if (G.gpsPos) {
    rawSet(R.fx, 'pos', n, [G.gpsPos[0], 0.18, G.gpsPos[1]]);
    rawSet(R.fx, 'col', n, [0.38, 0.92, 1.0]);
    rawSet(R.fx, 'param', n, [2.6 + Math.sin(state.time * 4) * 0.3, 1.0, state.time, 0.85]);
    n++;
  }
  // 4. 5★ Police Helicopter Volumetric Searchlight Cone (mode = 4) + Ground Spotlight Ring
  if (chopper.active && n < R.fx.cap - 3) {
    rawSet(R.fx, 'pos', n, [chopper.spotX, 0.08, chopper.spotZ]);
    rawSet(R.fx, 'col', n, [0.82, 0.94, 1.25]);
    rawSet(R.fx, 'param', n, [6.2, 4.0, 0.0, 0.62]);
    n++;
    rawSet(R.fx, 'pos', n, [chopper.spotX, 0.14, chopper.spotZ]);
    rawSet(R.fx, 'col', n, [0.95, 0.98, 1.15]);
    rawSet(R.fx, 'param', n, [4.6, 1.0, state.time * 2.0, 0.52]);
    n++;
  }
  // 5. Golden Perfect-Parry Telegraph Ring around any parryable enemy or baton officer!
  for (const s of sentinels) {
    if (!s.parryable || n >= R.fx.cap - 2) continue;
    const rad = s.archetype === 'boss' ? 6.2 : 2.6;
    rawSet(R.fx, 'pos', n, [s.x, (s.y || 0) + (s.archetype === 'boss' ? 3.2 : 1.3), s.z]);
    rawSet(R.fx, 'col', n, [1.8, 1.35, 0.28]);
    rawSet(R.fx, 'param', n, [rad, 1.0, state.time * 6.0, 0.96]);
    n++;
  }
  for (const off of policeOfficers) {
    if (!off.parryable || n >= R.fx.cap - 2) continue;
    rawSet(R.fx, 'pos', n, [off.x, (off.y || 0) + 1.25, off.z]);
    rawSet(R.fx, 'col', n, [1.8, 1.35, 0.28]);
    rawSet(R.fx, 'param', n, [2.3, 1.0, state.time * 6.0, 0.96]);
    n++;
  }
  // 5.5 Offshore Prison Dynamic Red Laser Gate, Active Labor Workstation & Transformer Beacons
  if (typeof G !== 'undefined' && G.prison && G.prison.jailed) {
    if (!G.prison.gateOpen) {
      for (const ly of [1.1, 2.3, 3.5]) {
        if (n >= R.fx.cap - 2) break;
        rawSet(R.fx, 'pos', n, [-152.0, ly, 215.2]);
        rawSet(R.fx, 'col', n, [2.2, 0.18, 0.24]);
        rawSet(R.fx, 'param', n, [6.3, 2.0, Math.PI * 0.5, 0.95]);
        n++;
      }
      if (n < R.fx.cap - 2) {
        const tfPulse = 1.8 + Math.sin(state.time * 6.0) * 0.22;
        rawSet(R.fx, 'pos', n, [-141.5, 0.24, 218.5]);
        rawSet(R.fx, 'col', n, [1.8, 0.35, 1.15]);
        rawSet(R.fx, 'param', n, [tfPulse, 1.0, state.time * 3.0, 0.92]);
        n++;
      }
    }
    if (n < R.fx.cap - 2) {
      const defStations = [[-161.0, 232.0], [-152.0, 228.0], [-143.0, 232.0]];
      const rawStations = (typeof PRISON_CFG !== 'undefined' && Array.isArray(PRISON_CFG.workstations) && PRISON_CFG.workstations.length)
        ? PRISON_CFG.workstations : defStations;
      const st = rawStations[((G.prison.activeStation || 0) % rawStations.length + rawStations.length) % rawStations.length];
      const sx = Array.isArray(st) ? st[0] : (st && st.pos ? st.pos[0] : -152.0);
      const sz = Array.isArray(st) ? st[1] : (st && st.pos ? st.pos[1] : 228.0);
      rawSet(R.fx, 'pos', n, [sx, 0.24, sz]);
      rawSet(R.fx, 'col', n, [0.45, 0.96, 0.92]);
      rawSet(R.fx, 'param', n, [2.1 + Math.sin(state.time * 4.5) * 0.18, 1.0, state.time * 2.2, 0.94]);
      n++;
    }
  }
  // 6. Live projectiles
  for (const pr of projectiles) {
    if (n >= R.fx.cap - 2) break;
    rawSet(R.fx, 'pos', n, [pr.x, pr.y, pr.z]);
    rawSet(R.fx, 'col', n, pr.col);
    rawSet(R.fx, 'param', n, [pr.r * 2.1, pr.enemy ? 0.0 : 2.0, pr.yaw || 0, 0.95]);
    n++;
  }
  // 7. Transient combat slashes, grapple tether beams, wall-run rings, shockwaves, drift smoke & nitro
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i];
    f.t += dt;
    if (f.t >= f.dur) { fxList.splice(i, 1); continue; }
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    if (n >= R.fx.cap) continue;
    const k = f.t / f.dur;
    const sz = f.size * (1 + k * (f.grow - 1));
    const alpha = (1 - k) * (f.mode === 1 || f.mode === 4 ? 0.95 : 0.80);
    rawSet(R.fx, 'pos', n, [f.x, f.y, f.z]);
    rawSet(R.fx, 'col', n, f.col);
    rawSet(R.fx, 'param', n, [sz, f.mode, f.yaw, alpha]);
    n++;
  }
  flushRawAll(R.fx, n);
}

function selectLights(ax, az) {
  const cand = [];
  if (G.showPlayer) {
    if (G.driving) {
      const v = G.driving;
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      cand.push({ d: -2, px: v.x + fx * 3.8, py: (v.y || 0) + 1.1, pz: v.z + fz * 3.8, cr: 1.35, cg: 1.18, cb: 0.92, r: 24.0 });
      const def = VEHICLE_DEFS[v.type] || VEHICLE_DEFS.sedan;
      const ug = v.underglow || def.glow;
      if (ug && (ug[0] + ug[1] + ug[2]) > 0.1) {
        cand.push({ d: -1.5, px: v.x, py: (v.y || 0) + 0.45, pz: v.z, cr: ug[0], cg: ug[1], cb: ug[2], r: 8.5 });
      }
    } else {
      const hDef = SQUAD_DEFS.find(h => h.id === G.activeHero) || SQUAD_DEFS[0];
      const wr = G.player.wallRunning;
      const cr = wr ? 0.38 : hDef.color[0] * 0.78;
      const cg = wr ? 1.25 : hDef.color[1] * 0.78;
      const cb = wr ? 1.65 : hDef.color[2] * 0.78;
      cand.push({ d: -1, px: G.player.x, py: G.player.y + 1.15, pz: G.player.z, cr, cg, cb, r: wr ? 14.0 : 10.5 });
    }
  }
  if (chopper.active) {
    cand.push({ d: -1.8, px: chopper.spotX, py: 2.2, pz: chopper.spotZ, cr: 1.25, cg: 1.45, cb: 1.85, r: 24 });
  }
  const strobeRed = (Math.floor(state.time * 9) % 2) === 0;
  for (let i = 0; i < policeUnits.length; i++) {
    const pol = policeUnits[i];
    const dx = pol.x - ax, dz = pol.z - az;
    cand.push({
      d: (dx * dx + dz * dz) * 0.4,
      px: pol.x, py: (pol.y || 0) + 2.0, pz: pol.z,
      cr: strobeRed ? 1.8 : 0.22, cg: strobeRed ? 0.18 : 0.68, cb: strobeRed ? 0.24 : 1.9, r: 22
    });
  }
  for (let i = 0; i < anomalies.length; i++) {
    const a = anomalies[i];
    if (a.cleared) continue;
    const dx = a.x - ax, dz = a.z - az, d2 = dx * dx + dz * dz;
    if (d2 > 14400) continue;
    cand.push({ d: d2, px: a.x, py: 2.4, pz: a.z, cr: a.color[0] * 1.25, cg: a.color[1] * 1.25, cb: a.color[2] * 1.25, r: 23 });
  }
  const base = R.lightBase;
  for (let i = 0; i < base.length; i++) {
    const l = base[i];
    const dx = l.p[0] - ax, dz = l.p[2] - az, d2 = dx * dx + dz * dz;
    if (d2 > 12100) continue;
    cand.push({ d: d2, px: l.p[0], py: l.p[1], pz: l.p[2], cr: l.c[0], cg: l.c[1], cb: l.c[2], r: l.r });
  }
  for (let i = 0; i < ECHOES.length; i++) {
    const e = ECHOES[i];
    if (!isBeaconActive(e)) continue;
    const dx = e.pos[0] - ax, dz = e.pos[1] - az, d2 = dx * dx + dz * dz;
    if (d2 > 14400) continue;
    cand.push({ d: d2, px: e.pos[0], py: 2.3, pz: e.pos[1], cr: e.color[0] * 1.15, cg: e.color[1] * 1.15, cb: e.color[2] * 1.15, r: 21 });
  }
  cand.sort((a, b) => a.d - b.d);
  const n = Math.min(G.profile.lights, cand.length, MAXL);
  lights.count = n;
  for (let i = 0; i < n; i++) {
    const c = cand[i];
    lights.pos[i * 3] = c.px; lights.pos[i * 3 + 1] = c.py; lights.pos[i * 3 + 2] = c.pz;
    lights.col[i * 3] = c.cr; lights.col[i * 3 + 1] = c.cg; lights.col[i * 3 + 2] = c.cb;
    lights.range[i] = c.r;
  }
  for (let i = n; i < MAXL; i++) { lights.pos[i * 3] = 0; lights.pos[i * 3 + 1] = -100; lights.pos[i * 3 + 2] = 0; lights.range[i] = 1; }
}

function updateBeaconVisuals() {
  const n = Math.min(R.beam.cap, ECHOES.length);
  for (let i = 0; i < n; i++) {
    const e = ECHOES[i], active = isBeaconActive(e) ? 1 : 0;
    for (const inst of [R.beam, R.ring]) {
      rawSet(inst, 'pos', i, [e.pos[0], 0.074, e.pos[1]]);
      rawSet(inst, 'col', i, [e.color[0] * .95, e.color[1] * .95, e.color[2] * .95]);
      rawSet(inst, 'active', i, [active]);
    }
  }
  flushRawAll(R.beam, n); flushRawAll(R.ring, n);
}

function updateShardVisuals() {
  let n = 0;
  // Street-level Resonance Shards
  for (let i = 0; i < SHARD_POSITIONS.length && n < R.shards.cap; i++) {
    const active = (G.shards && G.shards.has(i)) ? 0 : 1;
    rawSet(R.shards, 'pos', n, [SHARD_POSITIONS[i][0], 1.28, SHARD_POSITIONS[i][1]]);
    rawSet(R.shards, 'col', n, [.74, .92, 1.0]);
    rawSet(R.shards, 'seed', n, [i * 0.618 + 0.3]);
    rawSet(R.shards, 'active', n, [active]);
    n++;
  }
  // 12 Rooftop Esper Caches (rendered as bright golden-amber floating crystals atop skyscrapers!)
  for (let i = 0; i < rooftopCaches.length && n < R.shards.cap; i++) {
    const rc = rooftopCaches[i];
    const collected = rc.collected || (G.rooftops && (G.rooftops.has(rc.id) || G.rooftops.has(i)));
    rawSet(R.shards, 'pos', n, [rc.x, rc.y, rc.z]);
    rawSet(R.shards, 'col', n, [1.0, .78, .32]);
    rawSet(R.shards, 'seed', n, [i * 1.13 + 7.5]);
    rawSet(R.shards, 'active', n, [collected ? 0 : 1]);
    n++;
  }
  flushRawAll(R.shards, n);
}

function updateShadows() {
  let n = 0;
  for (const car of cars) {
    if (car.showcase || n >= R.shadows.cap - 2) continue;
    const hFade = Math.max(0.2, Math.exp(-(car.y || 0) * 0.12));
    rawSet(R.shadows, 'pos', n, [car.x, 0, car.z]); rawSet(R.shadows, 'size', n, [(car.type === 'moto' ? 1.35 : 2.35) * hFade]); n++;
  }
  for (const rv of rivalCars) {
    if (n >= R.shadows.cap - 2) break;
    rawSet(R.shadows, 'pos', n, [rv.x, 0, rv.z]); rawSet(R.shadows, 'size', n, [rv.type === 'moto' ? 1.35 : 2.35]); n++;
  }
  for (const pol of policeUnits) {
    if (n >= R.shadows.cap - 2) break;
    rawSet(R.shadows, 'pos', n, [pol.x, 0, pol.z]); rawSet(R.shadows, 'size', n, [2.35]); n++;
  }
  for (const p of peds) {
    if (n >= R.shadows.cap - 2) break;
    rawSet(R.shadows, 'pos', n, [p.x, 0, p.z]); rawSet(R.shadows, 'size', n, [0.52]); n++;
  }
  for (const off of policeOfficers) {
    if (n >= R.shadows.cap - 2) break;
    rawSet(R.shadows, 'pos', n, [off.x, 0, off.z]); rawSet(R.shadows, 'size', n, [0.56]); n++;
  }
  for (const s of sentinels) {
    if (n >= R.shadows.cap - 2) break;
    rawSet(R.shadows, 'pos', n, [s.x, 0, s.z]); rawSet(R.shadows, 'size', n, [s.archetype === 'boss' ? 3.4 : 0.82]); n++;
  }
  if (G.showPlayer && !G.driving && !G.pilotingHeli && n < R.shadows.cap) {
    const shScale = Math.max(0.06, 0.72 * Math.exp(-G.player.y * 0.12));
    rawSet(R.shadows, 'pos', n, [G.player.x, 0, G.player.z]); rawSet(R.shadows, 'size', n, [shScale]); n++;
  }
  flushRawAll(R.shadows, n);
}

/* ==========================================================================
   8. 11-PART HIERARCHICAL ANIME RIG & CINEMA WEBGL2 RENDERER
   ========================================================================== */
const IDENT = m4id();
const BLOCK_TYPES_INT = new Int32Array(BLOCK_ROWS.flat());
const WHEEL_CENTER = [31, 17, 242];

function setEnv(prog, camPos) {
  gl.uniform3fv(prog.u('uSunDir'), ENV.sunDir);
  gl.uniform3fv(prog.u('uSunCol'), ENV.sunCol);
  gl.uniform3fv(prog.u('uSkyAmb'), ENV.skyAmb);
  gl.uniform3fv(prog.u('uGndAmb'), ENV.gndAmb);
  gl.uniform3fv(prog.u('uFogColor'), ENV.fogColor);
  gl.uniform3fv(prog.u('uFogSun'), ENV.fogSun);
  gl.uniform1f(prog.u('uFogDensity'), ENV.fogDensity);
  gl.uniform1i(prog.u('uLightCount'), lights.count);
  gl.uniform3fv(prog.u('uLightPos'), lights.pos);
  gl.uniform3fv(prog.u('uLightCol'), lights.col);
  gl.uniform1fv(prog.u('uLightRange'), lights.range);
  gl.uniform3fv(prog.u('uCam'), camPos);
  gl.uniform1f(prog.u('uTime'), state.time);
}

function bindTexUnit(unit, tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); }

function computeCameraBasis(eye, target) {
  let fx = target[0] - eye[0], fy = target[1] - eye[1], fz = target[2] - eye[2];
  let l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
  let rx = -fz, ry = 0, rz = fx;
  l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l;
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  return { fwd: [fx, fy, fz], right: [rx, ry, rz], up: [ux, uy, uz] };
}

function characterPose() {
  const p = G.player, chr = G.chr, t = state.time;
  const heroId = G.activeHero || 'zero';
  const hRes = (R.heroes && R.heroes[heroId]) || R.heroes.zero;

  // Joint pivot conventions from SWARM_PLAN Section 3.3:
  // hipY = 0.92; thigh len 0.44 -> knee at (0,-0.44,0); calf len 0.48;
  // torso origin at hip (0,0,0) -> neck (0,0.56,0), shoulders (±0.23,0.47,0);
  // upperArm len 0.30 -> elbow (0,-0.30,0); foreArm len 0.28 -> hand grip (0,-0.28,0).
  const hipY = 0.92;
  let root, torsoLocal, headPitch = 0, headYaw = 0;
  let thighLA = 0, calfLA = 0, thighRA = 0, calfRA = 0;
  let armLA = 0, armLZ = 0.08, elbowLA = 0.22;
  let armRA = 0, armRZ = -0.08, elbowRA = 0.22;
  let wepRx = 0, wepRy = 0, wepRz = 0;
  let torsoLean = 0, torsoTwist = 0;

  if (G.driving && G.driving.type === 'moto') {
    // Gale RZ-9 Motorcycle Forward Racing Crouch
    const v = G.driving;
    const steer = v.steerVisual || 0;
    root = m4chain(m4T(v.x, (v.y || 0) + 0.08, v.z), m4RY(v.yaw), m4RX(v.pitch || 0), m4RZ(v.roll || 0), m4T(0, 0.72, 0.22));
    torsoLean = -0.58;
    headPitch = 0.44;
    headYaw = steer * 0.45;
    thighLA = 0.88; calfLA = -1.28;
    thighRA = 0.88; calfRA = -1.28;
    armLA = 1.05; armLZ = 0.14; elbowLA = 0.32;
    armRA = 1.05; armRZ = -0.14; elbowRA = 0.32;
    wepRx = 1.1;
  } else if (p.wallRunning && p.wallNormal) {
    // 90° NTE Gravity Wall-Running: strictly perpendicular to wall face, full-directional travel & magnetic standstill perch!
    let nx = p.wallNormal[0] || 0, nz = p.wallNormal[1] || 0;
    if (Math.hypot(nx, nz) < 0.01) nz = 1;
    const wallYaw = Math.atan2(nx, nz);
    const moveBlend = clamp(p.wallMoveBlend !== undefined ? p.wallMoveBlend : clamp((p.speed || 0) / 3.2, 0, 1), 0, 1);
    const moveAng = p.wallMoveAngle || 0;
    const stride = Math.sin(p.wallPhase || 0) * moveBlend;
    const breathe = Math.sin(t * 2.4) * 0.015 * (1 - moveBlend);
    root = m4chain(
      m4T(p.x, p.y, p.z),
      m4RY(wallYaw),
      m4RX(Math.PI * 0.5),
      m4RY(-moveAng),
      m4T(0, Math.abs(stride) * 0.05 + breathe, 0)
    );
    torsoLean = -0.08 * moveBlend;
    headPitch = 0.08 + 0.16 * moveBlend;
    const runThighL = stride * 0.88;
    const runCalfL = stride < 0 ? -Math.abs(stride) * 1.15 - 0.18 : -0.32;
    const runThighR = -stride * 0.88;
    const runCalfR = stride > 0 ? -Math.abs(stride) * 1.15 - 0.18 : -0.32;
    const runArmL = -stride * 0.75;
    const runArmR = stride * 0.75;
    thighLA = lerp(0.08,  runThighL, moveBlend);
    calfLA  = lerp(-0.14, runCalfL,  moveBlend);
    thighRA = lerp(-0.06, runThighR, moveBlend);
    calfRA  = lerp(-0.10, runCalfR,  moveBlend);
    armLA   = lerp(-0.10, runArmL,   moveBlend);
    armLZ   = lerp(0.14,  0.22,      moveBlend);
    elbowLA = lerp(0.28,  0.85,      moveBlend);
    armRA   = lerp(0.12,  runArmR,   moveBlend);
    armRZ   = lerp(-0.14, -0.22,     moveBlend);
    elbowRA = lerp(0.28,  0.85,      moveBlend);
  } else if (p.plunging) {
    // Aerial Plunge-Slam meteor dive!
    root = m4chain(m4T(p.x, p.y + hipY, p.z), m4RY(p.face + t * 12.0));
    torsoLean = -0.45;
    thighLA = 0.65; calfLA = -1.1;
    thighRA = -0.35; calfRA = -0.7;
    armLA = 2.2; armLZ = 0.28; elbowLA = 0.3;
    armRA = 2.6; armRZ = -0.18; elbowRA = 0.2;
    wepRx = -0.9;
  } else if (p.grapple) {
    // Esper Phase Grapple-Swing zip-launch pose
    root = m4chain(m4T(p.x, p.y + hipY, p.z), m4RY(p.face));
    torsoLean = -0.42;
    headPitch = 0.22;
    thighLA = 0.55; calfLA = -1.05;
    thighRA = -0.28; calfRA = -0.65;
    armLA = 2.05; armLZ = 0.12; elbowLA = 0.10; // Grapple hand aiming forward!
    armRA = -0.65; armRZ = -0.34; elbowRA = 0.45;
  } else if (G.ridingBalloon || G.ridingGondola) {
    // Relaxed sightseeing pose inside balloon basket or Ferris wheel gondola
    root = m4chain(m4T(p.x, p.y + hipY, p.z), m4RY(p.face));
    torsoLean = -0.10 + Math.sin(t * 1.4) * 0.03;
    headYaw = Math.sin(t * 0.72) * 0.34;
    headPitch = -0.08 + Math.sin(t * 0.5) * 0.06;
    thighLA = 0.08; calfLA = -0.12;
    thighRA = -0.05; calfRA = -0.08;
    armLA = 0.52; armLZ = 0.16; elbowLA = 0.78; // Forearm resting forward on basket rail
    armRA = 0.14; armRZ = -0.14; elbowRA = 0.36;
  } else if (G.ridingTram) {
    // Relaxed Sky-Tram rider pose with rooftop wind sway
    root = m4chain(m4T(p.x, p.y + hipY, p.z), m4RY(p.face));
    torsoLean = Math.sin(t * 2.2) * 0.04;
    headYaw = Math.sin(t * 0.9) * 0.22;
    thighLA = 0.06; calfLA = -0.10;
    thighRA = -0.06; calfRA = -0.08;
    armLA = -0.08; armLZ = 0.14; elbowLA = 0.25;
    armRA = 0.08; armRZ = -0.14; elbowRA = 0.25;
  } else {
    // Standard Idle / Walk / Sprint / Jump / Flight + 3-Hit Combo & Parry!
    const swing = (G.combat && G.combat.swingT > 0) ? Math.sin(clamp(G.combat.swingT, 0, 1) * Math.PI) : 0;
    const parry = (G.combat && G.combat.parryWinT > 0) ? 1.0 : 0.0;
    const spdNorm = clamp((p.speed || 0) / 8.5, 0, 1);

    root = m4chain(m4T(p.x, p.y + hipY + (chr.bob || 0), p.z), m4RY(p.face));

    if (p.flying) {
      torsoLean = -(0.14 + spdNorm * 0.36);
      headPitch = 0.25;
      thighLA = -0.22; calfLA = -0.42;
      thighRA = 0.18; calfRA = -0.68;
      armLA = -0.35; armLZ = 0.42; elbowLA = 0.28;
      armRA = -0.35; armRZ = -0.42; elbowRA = 0.28;
    } else if (!p.grounded) {
      torsoLean = -0.14;
      thighLA = 0.58; calfLA = -1.05;
      thighRA = -0.24; calfRA = -0.62;
      armLA = 0.52; armLZ = 0.32; elbowLA = 0.48;
      armRA = -0.38; armRZ = -0.32; elbowRA = 0.48;
    } else {
      torsoLean = -spdNorm * 0.16;
      thighLA = chr.legL || 0;
      thighRA = chr.legR || 0;
      // Realistic articulated knee bend during walking/sprinting
      calfLA = spdNorm > 0.04 ? -(Math.max(0, -thighLA) * 1.15 + Math.max(0, thighLA) * 0.35 + spdNorm * 0.18) : -0.05;
      calfRA = spdNorm > 0.04 ? -(Math.max(0, -thighRA) * 1.15 + Math.max(0, thighRA) * 0.35 + spdNorm * 0.18) : -0.05;
      armLA = chr.armL || 0;
      armRA = chr.armR || 0;
      armLZ = 0.08 + spdNorm * 0.06;
      armRZ = -0.08 - spdNorm * 0.06;
      elbowLA = 0.22 + spdNorm * 0.65;
      elbowRA = 0.22 + spdNorm * 0.65;
      headYaw = Math.sin(t * 1.1) * 0.08 * (1 - spdNorm);
    }

    // 3-Hit Weapon Combo / Skill / Golden-Ring Parry upper-body override
    if (swing > 0.01) {
      const cStep = ((G.combat && G.combat.combo) || 0) % 3;
      if (cStep === 0) {
        torsoTwist = swing * 0.68;
        armRA = 1.65 * swing; armRZ = -0.45 * swing; elbowRA = 0.35;
        wepRx = -0.55 * swing; wepRz = 0.6 * swing;
      } else if (cStep === 1) {
        torsoTwist = -swing * 0.72;
        armRA = 1.25 * swing; armRZ = 0.55 * swing; elbowRA = 0.55;
        wepRx = -0.75 * swing; wepRz = -0.8 * swing;
      } else {
        torsoTwist = swing * 0.35; torsoLean -= swing * 0.24;
        armRA = 2.35 * swing; armRZ = -0.22; elbowRA = 0.22;
        armLA = 0.95 * swing; elbowLA = 0.65;
        wepRx = -0.95 * swing;
      }
    } else if (parry > 0.01) {
      torsoTwist = -0.35;
      armRA = 1.35; armRZ = 0.42; elbowRA = 0.95;
      armLA = 1.10; armLZ = -0.25; elbowLA = 0.85;
      wepRz = 1.15;
    }
  }

  // Build hierarchical transforms from root -> torso -> limbs -> weapon & disc
  torsoLocal = m4chain(root, m4RX(torsoLean), m4RY(torsoTwist));
  const head = m4chain(torsoLocal, m4T(0, 0.56, 0), m4RY(headYaw), m4RX(headPitch));
  const thighL = m4chain(root, m4T(-0.11, 0, 0), m4RX(thighLA));
  const calfL  = m4chain(thighL, m4T(0, -0.44, 0), m4RX(calfLA));
  const thighR = m4chain(root, m4T( 0.11, 0, 0), m4RX(thighRA));
  const calfR  = m4chain(thighR, m4T(0, -0.44, 0), m4RX(calfRA));
  const upperArmL = m4chain(torsoLocal, m4T(-0.23, 0.47, 0.01), m4RZ(armLZ), m4RX(armLA));
  const foreArmL  = m4chain(upperArmL, m4T(0, -0.30, 0), m4RX(elbowLA));
  const upperArmR = m4chain(torsoLocal, m4T( 0.23, 0.47, 0.01), m4RZ(armRZ), m4RX(armRA));
  const foreArmR  = m4chain(upperArmR, m4T(0, -0.30, 0), m4RX(elbowRA));
  const weapon    = m4chain(foreArmR, m4T(0, -0.28, -0.02), m4RX(wepRx), m4RY(wepRy), m4RZ(wepRz));
  const acc       = torsoLocal;
  const disc      = m4chain(torsoLocal, m4T(0.0, 0.44 + Math.sin(t * 2.2) * 0.03, 0.27), m4RY(Math.sin(t * 0.9) * 0.14), m4RZ(t * 1.18), m4S(0.55, 0.55, 0.55));

  state.charMats = {
    hero: hRes, torso: torsoLocal, head,
    thighL, calfL, thighR, calfR,
    upperArmL, foreArmL, upperArmR, foreArmR,
    weapon, acc, disc
  };

  // Animated twin fluttering scarf ribbons for Zero (anchored relative to torso collar at y = 0.56)
  if (!hRes.hasScarf || (G.driving && G.driving.type === 'moto')) {
    uploadInstData(R.scarf, [], [], 0);
    return;
  }
  const mats = [], cols = [];
  const wind = 0.036 + Math.min(p.speed || 0, 28) * 0.024 + (p.flying || p.wallRunning ? 0.075 : 0);
  for (let r = 0; r < 2; r++) {
    let ax = -0.14 - r * 0.06, ay = 0.54 - r * 0.02, az = 0.12 + r * 0.04;
    const segs = r === 0 ? 5 : 4;
    for (let k = 0; k < segs; k++) {
      const kf = (k + 1) / segs;
      const sway = (Math.sin(t * 3.4 - k * 0.85 + r * 1.6) * 0.045 + Math.sin(t * 1.5 + r * 2.1 - k * 0.5) * 0.024) * (0.35 + kf);
      const bx = ax - 0.024 + sway;
      const by = ay - 0.082 + (p.speed || 0) * 0.010 + Math.cos(t * 2.6 - k * 0.7 + r) * 0.018 * kf + (p.grounded ? 0 : 0.05);
      const bz = az + 0.095 + wind * (0.55 + kf * 0.75);
      const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 0.01;
      const yaw = Math.atan2(dx, dz), pitch = -Math.asin(clamp(dy / len, -1, 1));
      const wScale = 0.95 - kf * 0.28;
      mats.push(m4chain(torsoLocal, m4T((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), m4RY(yaw), m4RX(pitch), m4S(wScale, 1, len + 0.022)));
      cols.push([1.0, .92 - kf * .08, .82 - kf * .1]);
      ax = bx; ay = by; az = bz;
    }
  }
  uploadInstData(R.scarf, mats, cols, mats.length);
}

function drawPostStrip() {
  gl.bindVertexArray(fsVAO);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function postCopy(srcTex, dstTarget, prog, extra) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dstTarget ? dstTarget.fbo : null);
  if (dstTarget) gl.viewport(0, 0, dstTarget.w, dstTarget.h); else gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(prog.p);
  bindTexUnit(0, srcTex);
  gl.uniform1i(prog.u('uTex'), 0);
  if (extra) extra(prog);
  drawPostStrip();
}

function renderScene() {
  const T = TARGETS, W = canvas.width, H = canvas.height;
  const cam = G.camera;
  const aspect = W / Math.max(1, H);
  const fov = cam.fov * Math.PI / 180;
  const view = m4lookAt(cam.eye, cam.target, [0, 1, 0]);
  const proj = m4perspective(fov, aspect, 0.15, 900);
  const vp = m4mul(proj, view);
  state.vp = vp;
  const basis = computeCameraBasis(cam.eye, cam.target);
  const camPos = cam.eye;
  const drawFbo = T.msaa ? T.msaa.fbo : T.scene.fbo;

  if (G.showPlayer && lights.count > 0) {
    if (G.driving) {
      const v = G.driving, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      lights.pos[0] = v.x + fx * 3.8; lights.pos[1] = (v.y || 0) + 1.1; lights.pos[2] = v.z + fz * 3.8;
    } else {
      lights.pos[0] = G.player.x; lights.pos[1] = G.player.y + 1.15; lights.pos[2] = G.player.z;
    }
  }

  const wheelModel = m4chain(m4T(WHEEL_CENTER[0], WHEEL_CENTER[1], WHEEL_CENTER[2]), m4RZ(state.wheelAngle));
  const showCharRig = G.showPlayer && (!G.driving || G.driving.type === 'moto') && !G.pilotingHeli;
  if (showCharRig) characterPose();
  else if (R.scarf && R.scarf.num) uploadInstData(R.scarf, [], [], 0);
  const tanVert = Math.tan(fov / 2), tanAspect = tanVert * aspect;
  const domainAmt = state.domainAmt || 0.0;
  const domainCenter = state.domainCenter || [0, 0];
  const wallRunPos = state.wallRunPos || [0, -100, 0];
  const wallRunAmt = state.wallRunAmt || 0.0;

  const drawSky = (cPos, cBasis) => {
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.useProgram(P.sky.p);
    setEnv(P.sky, cPos);
    gl.uniform3fv(P.sky.u('uFwd'), cBasis.fwd);
    gl.uniform3fv(P.sky.u('uRight'), cBasis.right);
    gl.uniform3fv(P.sky.u('uUp'), cBasis.up);
    gl.uniform1f(P.sky.u('uTanAspect'), tanAspect);
    gl.uniform1f(P.sky.u('uTanVert'), tanVert);
    gl.uniform3fv(P.sky.u('uZen'), ENV.skyZen);
    gl.uniform3fv(P.sky.u('uHigh'), ENV.skyHigh);
    gl.uniform3fv(P.sky.u('uMid'), ENV.skyMid);
    gl.uniform3fv(P.sky.u('uHorSun'), ENV.skyHorSun);
    gl.uniform3fv(P.sky.u('uHorAway'), ENV.skyHorAway);
    gl.uniform3fv(P.sky.u('uHaze'), ENV.skyHaze);
    gl.uniform1f(P.sky.u('uDomainAmt'), domainAmt);
    gl.bindVertexArray(fsVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  };

  const drawLitPart = (partVao, mat) => {
    if (!partVao || !mat) return;
    gl.bindVertexArray(partVao.vao);
    gl.uniformMatrix4fv(P.lit.u('uModel'), false, mat);
    gl.drawElements(gl.TRIANGLES, partVao.count, gl.UNSIGNED_INT, 0);
  };

  const drawWorldGeometry = (matVP, cPos, clipY) => {
    // Buildings with Gravity Wall-Run cyan magnetic hex ripple shader uniform!
    gl.useProgram(P.building.p); setEnv(P.building, cPos);
    gl.uniformMatrix4fv(P.building.u('uVP'), false, matVP);
    gl.uniform1f(P.building.u('uClipY'), clipY);
    gl.uniform3fv(P.building.u('uWallRunPos'), wallRunPos);
    gl.uniform1f(P.building.u('uWallRunAmt'), wallRunAmt);
    gl.bindVertexArray(R.buildings.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, R.buildings.idxCount, gl.UNSIGNED_INT, 0, R.buildings.count);

    // Static world + Ferris wheel + 11-part Articulated Esper Hero Rig
    gl.useProgram(P.lit.p); setEnv(P.lit, cPos);
    gl.uniformMatrix4fv(P.lit.u('uVP'), false, matVP);
    gl.uniform1f(P.lit.u('uClipY'), clipY);
    drawLitPart(R.world, IDENT);
    drawLitPart(R.wheel, wheelModel);

    if (G.showPlayer && state.charMats && (!G.driving || G.driving.type === 'moto') && !G.pilotingHeli) {
      const m = state.charMats, h = m.hero || R.heroes.zero;
      drawLitPart(h.torso, m.torso);
      drawLitPart(h.head, m.head);
      drawLitPart(h.thigh, m.thighL);
      drawLitPart(h.calf, m.calfL);
      drawLitPart(h.thigh, m.thighR);
      drawLitPart(h.calf, m.calfR);
      drawLitPart(h.upperArm, m.upperArmL);
      drawLitPart(h.foreArm, m.foreArmL);
      drawLitPart(h.upperArm, m.upperArmR);
      drawLitPart(h.foreArm, m.foreArmR);
      drawLitPart(h.weapon, m.weapon);
      drawLitPart(h.acc, m.acc);
      drawLitPart(h.disc, m.disc);
    }

    // All Lit Instanced meshes: lamps, trees, 7 vehicle chassis, spinning wheels, chopper, peds, trams, gondolas, scarf, destructible props, anomalies & 4 SCP enemies!
    gl.useProgram(P.litInst.p); setEnv(P.litInst, cPos);
    gl.uniformMatrix4fv(P.litInst.u('uVP'), false, matVP);
    gl.uniform1f(P.litInst.u('uClipY'), clipY);
    const instList = [
      R.lamps, R.trees, R.signalBulbs, R.balloons,
      R.veh.sedan, R.veh.taxi, R.veh.moto, R.veh.sport, R.veh.super, R.veh.offroad, R.veh.police,
      R.vehWheels, R.chopper, R.chopperRotor, R.chopperTailRotor,
      R.peds, R.policeOfficers, R.trams, R.gondolas, R.scarf, R.destructProps,
      R.anomCores, R.anomRings,
      R.enemies.mimic, R.enemies.stalker, R.enemies.archon, R.enemies.boss
    ];
    for (const inst of instList) {
      if (!inst || !inst.num) continue;
      gl.bindVertexArray(inst.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, inst.count, gl.UNSIGNED_INT, 0, inst.num);
    }

    // Mega Skyscraper LED KeyArt Billboards
    if (R.billboards && R.billboards.count) {
      gl.useProgram(P.billboard.p);
      bindTexUnit(0, R.billboardTex);
      gl.uniform1i(P.billboard.u('uAtlas'), 0);
      gl.uniformMatrix4fv(P.billboard.u('uVP'), false, matVP);
      gl.uniform3fv(P.billboard.u('uCam'), cPos);
      gl.uniform1f(P.billboard.u('uTime'), state.time);
      gl.uniform1f(P.billboard.u('uFogDensity'), ENV.fogDensity);
      gl.bindVertexArray(R.billboards.vao);
      gl.drawArrays(gl.TRIANGLES, 0, R.billboards.count);
    }
  };

  // --- 0. Real-Time Mipmapped Planar Reflection Pass ---
  let reflOn = 0.0, reflVP = IDENT, reflLod = 0.0;
  if (T.refl && G.profile.name !== 'low' && camPos[1] > 0.05) {
    const reflEye = [camPos[0], -camPos[1], camPos[2]];
    const reflTgt = [cam.target[0], -cam.target[1], cam.target[2]];
    const reflView = m4lookAt(reflEye, reflTgt, [0, 1, 0]);
    reflVP = m4mul(proj, reflView);
    const reflBasis = computeCameraBasis(reflEye, reflTgt);

    gl.bindFramebuffer(gl.FRAMEBUFFER, T.refl.fbo);
    gl.viewport(0, 0, T.refl.w, T.refl.h);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    gl.clearColor(ENV.fogColor[0] * .55, ENV.fogColor[1] * .55, ENV.fogColor[2] * .65, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    drawSky(reflEye, reflBasis);
    drawWorldGeometry(reflVP, reflEye, 0.0);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.useProgram(P.sign.p);
    bindTexUnit(0, R.signTex);
    gl.uniform1i(P.sign.u('uAtlas'), 0);
    gl.uniformMatrix4fv(P.sign.u('uVP'), false, reflVP);
    gl.uniform3fv(P.sign.u('uCam'), reflEye);
    gl.uniform1f(P.sign.u('uTime'), state.time);
    gl.uniform1f(P.sign.u('uFogDensity'), ENV.fogDensity);
    gl.bindVertexArray(R.signs.vao);
    gl.drawArrays(gl.TRIANGLES, 0, R.signs.count);
    gl.disable(gl.BLEND); gl.depthMask(true);

    gl.bindTexture(gl.TEXTURE_2D, T.refl.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    reflOn = 1.0;
    reflLod = Math.log2(Math.max(T.refl.h, 1) / 270.0);
  }

  // --- 1. Main HDR Scene Pass ---
  gl.bindFramebuffer(gl.FRAMEBUFFER, drawFbo);
  gl.viewport(0, 0, W, H);
  gl.disable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
  gl.clearColor(ENV.fogColor[0] * .55, ENV.fogColor[1] * .55, ENV.fogColor[2] * .65, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  drawSky(camPos, basis);

  // Ground (planar reflections + Anomaly Domain reality distortion grid)
  gl.useProgram(P.ground.p); setEnv(P.ground, camPos);
  gl.uniformMatrix4fv(P.ground.u('uVP'), false, vp);
  gl.uniform1iv(P.ground.u('uBlockType'), BLOCK_TYPES_INT);
  if (T.refl) bindTexUnit(1, T.refl.tex);
  gl.uniform1i(P.ground.u('uRefl'), 1);
  gl.uniformMatrix4fv(P.ground.u('uReflVP'), false, reflVP);
  gl.uniform1f(P.ground.u('uReflOn'), reflOn);
  gl.uniform1f(P.ground.u('uReflLod'), reflLod);
  gl.uniform1f(P.ground.u('uWetBoost'), state.wetBoost || 0.0);
  gl.uniform1f(P.ground.u('uRainAmt'), state.rainAmt || 0.0);
  gl.uniform1f(P.ground.u('uDomainAmt'), domainAmt);
  gl.uniform2fv(P.ground.u('uDomainCenter'), domainCenter);
  gl.bindVertexArray(R.ground.vao); gl.drawArrays(gl.TRIANGLES, 0, 6);

  // Water
  gl.useProgram(P.water.p); setEnv(P.water, camPos);
  gl.uniformMatrix4fv(P.water.u('uVP'), false, vp);
  if (T.refl) bindTexUnit(1, T.refl.tex);
  gl.uniform1i(P.water.u('uRefl'), 1);
  gl.uniformMatrix4fv(P.water.u('uReflVP'), false, reflVP);
  gl.uniform1f(P.water.u('uReflOn'), reflOn);
  gl.uniform1f(P.water.u('uReflLod'), reflLod);
  gl.bindVertexArray(R.sea.vao); gl.drawArrays(gl.TRIANGLES, 0, R.sea.count);
  gl.bindVertexArray(R.pond.vao); gl.drawArrays(gl.TRIANGLES, 0, R.pond.count);

  drawWorldGeometry(vp, camPos, -999.0);

  // Contact shadows
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.useProgram(P.shadow.p);
  gl.uniformMatrix4fv(P.shadow.u('uVP'), false, vp);
  gl.bindVertexArray(R.shadows.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, R.shadows.idxCount, gl.UNSIGNED_SHORT, 0, R.shadows.count);
  gl.disable(gl.BLEND);

  // Additive neon signs, halos, beacons, shards+rooftop caches, motes, combat/stunt/searchlight FX & rain
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  gl.useProgram(P.sign.p);
  bindTexUnit(0, R.signTex);
  gl.uniform1i(P.sign.u('uAtlas'), 0);
  gl.uniformMatrix4fv(P.sign.u('uVP'), false, vp);
  gl.uniform3fv(P.sign.u('uCam'), camPos);
  gl.uniform1f(P.sign.u('uTime'), state.time);
  gl.uniform1f(P.sign.u('uFogDensity'), ENV.fogDensity);
  gl.bindVertexArray(R.signs.vao);
  gl.drawArrays(gl.TRIANGLES, 0, R.signs.count);

  if (R.halos && R.halos.count) {
    gl.useProgram(P.halo.p);
    gl.uniformMatrix4fv(P.halo.u('uVP'), false, vp);
    gl.uniform3fv(P.halo.u('uCam'), camPos);
    gl.uniform3fv(P.halo.u('uCamRight'), basis.right);
    gl.uniform3fv(P.halo.u('uCamUp'), basis.up);
    gl.bindVertexArray(R.halos.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, R.halos.idxCount, gl.UNSIGNED_SHORT, 0, R.halos.count);
  }

  gl.useProgram(P.ring.p);
  gl.uniformMatrix4fv(P.ring.u('uVP'), false, vp); gl.uniform1f(P.ring.u('uTime'), state.time);
  gl.bindVertexArray(R.ring.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, R.ring.idxCount, gl.UNSIGNED_SHORT, 0, R.ring.count);

  gl.useProgram(P.beam.p);
  gl.uniformMatrix4fv(P.beam.u('uVP'), false, vp); gl.uniform3fv(P.beam.u('uCamRight'), basis.right); gl.uniform1f(P.beam.u('uTime'), state.time);
  gl.bindVertexArray(R.beam.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, R.beam.idxCount, gl.UNSIGNED_SHORT, 0, R.beam.count);

  gl.useProgram(P.shard.p);
  gl.uniformMatrix4fv(P.shard.u('uVP'), false, vp);
  gl.uniform3fv(P.shard.u('uCamRight'), basis.right); gl.uniform3fv(P.shard.u('uCamUp'), basis.up); gl.uniform1f(P.shard.u('uTime'), state.time);
  gl.bindVertexArray(R.shards.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, R.shards.idxCount, gl.UNSIGNED_SHORT, 0, R.shards.count);

  gl.useProgram(P.mote.p);
  gl.uniformMatrix4fv(P.mote.u('uVP'), false, vp); gl.uniform3fv(P.mote.u('uCam'), camPos); gl.uniform1f(P.mote.u('uTime'), state.time);
  gl.bindVertexArray(R.motes.vao);
  gl.drawArrays(gl.POINTS, 0, Math.min(R.motes.count, G.profile.motes));

  if (R.fx && R.fx.count > 0) {
    gl.useProgram(P.fx.p);
    gl.uniformMatrix4fv(P.fx.u('uVP'), false, vp);
    gl.uniform3fv(P.fx.u('uCamRight'), basis.right);
    gl.uniform3fv(P.fx.u('uCamUp'), basis.up);
    gl.uniform1f(P.fx.u('uTime'), state.time);
    gl.bindVertexArray(R.fx.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, R.fx.idxCount, gl.UNSIGNED_SHORT, 0, R.fx.count);
  }

  if ((state.rainAmt || 0) > 0.02 && R.rain) {
    gl.useProgram(P.rain.p);
    gl.uniformMatrix4fv(P.rain.u('uVP'), false, vp);
    gl.uniform3fv(P.rain.u('uCam'), camPos);
    gl.uniform3fv(P.rain.u('uCamRight'), basis.right);
    gl.uniform1f(P.rain.u('uTime'), state.time);
    gl.uniform1f(P.rain.u('uRain'), state.rainAmt || 0);
    gl.bindVertexArray(R.rain.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, R.rain.idxCount, gl.UNSIGNED_SHORT, 0, Math.min(R.rain.cap, G.profile.rain || 260));
  }
  gl.disable(gl.BLEND); gl.depthMask(true);

  // --- Resolve MSAA ---
  if (T.msaa) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.msaa.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fbo);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  }

  // --- 2. Cinema Post Chain (Karis 4-level Bloom + Anamorphic Streak + AgX/ACES + FXAA) ---
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  let srcTex = T.scene.tex, srcW = W, srcH = H;
  const thresh = hdrEnabled ? ENV.bloomThreshold : 0.72;
  for (let i = 0; i < 4; i++) {
    const dst = T['down' + i];
    postCopy(srcTex, dst, P.down, prog => {
      gl.uniform2f(prog.u('uTexel'), 1 / srcW, 1 / srcH);
      gl.uniform1f(prog.u('uFirst'), i === 0 ? 1.0 : 0.0);
      gl.uniform1f(prog.u('uThreshold'), thresh);
    });
    srcTex = dst.tex; srcW = dst.w; srcH = dst.h;
  }
  let low = T.down3;
  for (let i = 2; i >= 0; i--) {
    const high = T['down' + i], dst = T['up' + i];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo); gl.viewport(0, 0, dst.w, dst.h);
    gl.useProgram(P.up.p);
    bindTexUnit(0, low.tex); gl.uniform1i(P.up.u('uLow'), 0);
    bindTexUnit(1, high.tex); gl.uniform1i(P.up.u('uHigh'), 1);
    gl.uniform2f(P.up.u('uTexel'), 1 / low.w, 1 / low.h);
    gl.uniform1f(P.up.u('uMix'), 0.62);
    drawPostStrip();
    low = dst;
  }
  const sDx = 1 / T.streakA.w;
  postCopy(T.down1.tex, T.streakA, P.streak, prog => {
    gl.uniform2f(prog.u('uDir'), sDx * 1.6, 0);
    gl.uniform1f(prog.u('uThreshold'), hdrEnabled ? 0.55 : 0.35);
  });
  postCopy(T.streakA.tex, T.streakB, P.streak, prog => {
    gl.uniform2f(prog.u('uDir'), sDx * 4.5, 0);
    gl.uniform1f(prog.u('uThreshold'), 0.0);
  });

  // Filmic AgX/ACES composite with Speed, Resonance & Anomaly Domain VFX
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.ldr.fbo); gl.viewport(0, 0, W, H);
  gl.useProgram(P.composite.p);
  bindTexUnit(0, T.scene.tex); gl.uniform1i(P.composite.u('uScene'), 0);
  bindTexUnit(1, T.up0.tex); gl.uniform1i(P.composite.u('uBloom'), 1);
  bindTexUnit(2, T.streakB.tex); gl.uniform1i(P.composite.u('uStreak'), 2);
  const bloomMult = G.profile.name === 'low' ? .72 : G.profile.name === 'mid' ? .9 : 1.0;
  gl.uniform1f(P.composite.u('uBloomStr'), ENV.bloomStrength * 1.15 * bloomMult);
  gl.uniform1f(P.composite.u('uStreakStr'), 0.14 * bloomMult);
  gl.uniform1f(P.composite.u('uSpeedFx'), state.speedFx || 0.0);
  gl.uniform1f(P.composite.u('uResonanceFx'), state.resFx || 0.0);
  gl.uniform3fv(P.composite.u('uResonanceCol'), state.resCol || [0.45, 0.90, 1.0]);
  gl.uniform1f(P.composite.u('uDomainFx'), domainAmt);
  drawPostStrip();

  // Final FXAA + Unsharp Mask + Film Grain -> Screen
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
  gl.useProgram(P.final.p);
  bindTexUnit(0, T.ldr.tex); gl.uniform1i(P.final.u('uTex'), 0);
  gl.uniform2f(P.final.u('uTexel'), 1 / W, 1 / H);
  gl.uniform1f(P.final.u('uTime'), state.time);
  gl.uniform1f(P.final.u('uSharpen'), 0.28);
  drawPostStrip();

  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
}
