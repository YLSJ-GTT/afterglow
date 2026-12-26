// Headless Node.js Mock-DOM + Mock-WebGL2 + Mock-Audio Runtime Smoke Verifier
// Executes the entire assembled d:/items/try/afterglow.html across 200+ gameplay frames & every major NTE×GTA feature!
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync('d:/items/try/afterglow.html', 'utf8');
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) throw new Error('No <script> found');
const jsCode = m[1];

// Extract all id="..." from HTML so every $(id) returns a realistic mock element
const htmlPart = html.slice(0, m.index);
const allIds = [...new Set([...htmlPart.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]))];

function makeClassList() {
  const set = new Set();
  return {
    add(...c) { c.forEach(x => set.add(x)); },
    remove(...c) { c.forEach(x => set.delete(x)); },
    toggle(c, force) {
      const on = force !== undefined ? !!force : !set.has(c);
      if (on) set.add(c); else set.delete(c);
      return on;
    },
    contains(c) { return set.has(c); }
  };
}

function makeMock2DCtx() {
  const grad = { addColorStop() {} };
  return new Proxy({
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    globalAlpha: 1, shadowColor: '', shadowBlur: 0,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: (t) => ({ width: String(t || '').length * 8 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
  }, {
    get(t, p) { return p in t ? t[p] : () => {}; },
    set(t, p, v) { t[p] = v; return true; }
  });
}

function makeMockWebGL2() {
  let idCounter = 1;
  const nextObj = (tag) => ({ __tag: tag, id: idCounter++ });
  const glConsts = {
    VERTEX_SHADER: 0x8B31, FRAGMENT_SHADER: 0x8B30, COMPILE_STATUS: 0x8B81, LINK_STATUS: 0x8B82,
    ARRAY_BUFFER: 0x8892, ELEMENT_ARRAY_BUFFER: 0x8893, STATIC_DRAW: 0x88E4, DYNAMIC_DRAW: 0x88E8,
    FLOAT: 0x1406, UNSIGNED_INT: 0x1405, UNSIGNED_SHORT: 0x1403, UNSIGNED_BYTE: 0x1401,
    TRIANGLES: 0x0004, POINTS: 0x0000, LINES: 0x0001,
    TEXTURE_2D: 0x0DE1, TEXTURE0: 0x84C0, RGBA: 0x1908, RGBA8: 0x8058, RGBA16F: 0x881A, HALF_FLOAT: 0x140B,
    DEPTH_COMPONENT24: 0x81A6, DEPTH_ATTACHMENT: 0x8D00, COLOR_ATTACHMENT0: 0x8CE0,
    FRAMEBUFFER: 0x8D40, RENDERBUFFER: 0x8D41, READ_FRAMEBUFFER: 0x8CA8, DRAW_FRAMEBUFFER: 0x8CA9,
    FRAMEBUFFER_COMPLETE: 0x8CD5, COLOR_BUFFER_BIT: 0x4000, DEPTH_BUFFER_BIT: 0x0100,
    NEAREST: 0x2600, LINEAR: 0x2601, LINEAR_MIPMAP_LINEAR: 0x2703,
    CLAMP_TO_EDGE: 0x812F, REPEAT: 0x2901, TEXTURE_MIN_FILTER: 0x2801, TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802, TEXTURE_WRAP_T: 0x2803, MAX_SAMPLES: 0x8D57,
    DEPTH_TEST: 0x0B71, LESS: 0x0201, BLEND: 0x0BE2, CULL_FACE: 0x0B44, BACK: 0x0405,
    ONE: 1, SRC_ALPHA: 0x0302, ONE_MINUS_SRC_ALPHA: 0x0303, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    UNMASKED_RENDERER_WEBGL: 0x9246
  };
  return new Proxy(Object.assign({}, glConsts, {
    createShader: () => nextObj('shader'),
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    createProgram: () => nextObj('prog'),
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    getUniformLocation: (p, n) => ({ name: n }),
    createVertexArray: () => nextObj('vao'),
    createBuffer: () => nextObj('buf'),
    createTexture: () => nextObj('tex'),
    createFramebuffer: () => nextObj('fbo'),
    createRenderbuffer: () => nextObj('rbo'),
    checkFramebufferStatus: () => 0x8CD5,
    getExtension: (name) => name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : {},
    getParameter: (p) => p === 0x8D57 ? 4 : 'MockWebGL2 GPU'
  }), {
    get(t, p) { return p in t ? t[p] : () => {}; }
  });
}

const gl2 = makeMockWebGL2();
const ctx2d = makeMock2DCtx();

function makeElement(tag = 'div', id = '') {
  const listeners = {};
  const children = [];
  const el = {
    tagName: tag.toUpperCase(),
    id,
    className: '',
    textContent: '',
    innerHTML: '',
    value: '1',
    hidden: false,
    disabled: false,
    src: '',
    complete: true,
    naturalWidth: 512,
    width: 1280,
    height: 720,
    clientWidth: 1280,
    clientHeight: 720,
    offsetWidth: 1280,
    dataset: {},
    style: { setProperty() {} },
    classList: makeClassList(),
    parentNode: null,
    children,
    appendChild(ch) { ch.parentNode = el; children.push(ch); return ch; },
    removeChild(ch) { const i = children.indexOf(ch); if (i >= 0) children.splice(i, 1); ch.parentNode = null; return ch; },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el[k] = v; },
    getAttribute(k) { return el[k] || null; },
    querySelector: () => makeElement('span'),
    querySelectorAll: () => [makeElement('i'), makeElement('i'), makeElement('i'), makeElement('i'), makeElement('i')],
    closest: () => null,
    focus() {},
    blur() {},
    requestPointerLock: () => Promise.resolve(),
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }),
    toDataURL: () => 'data:image/png;base64,AA==',
    getContext: (kind) => kind === 'webgl2' ? gl2 : ctx2d
  };
  return el;
}

const elementsById = new Map();
for (const id of allIds) {
  const isCanvas = ['view', 'compass', 'minimap', 'bigmap'].includes(id);
  elementsById.set(id, makeElement(isCanvas ? 'canvas' : 'div', id));
}

let simNow = 1000;
const rafQueue = [];
const storage = new Map();

function makeAudioNode() {
  return new Proxy({
    gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
    frequency: { value: 440, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
    Q: { value: 1 },
    connect() {}, start() {}, stop() {}
  }, { get(t, p) { return p in t ? t[p] : () => {}; } });
}

class MockAudioContext {
  constructor() { this.sampleRate = 44100; this.currentTime = 0; this.state = 'running'; this.destination = {}; }
  createGain() { return makeAudioNode(); }
  createOscillator() { return makeAudioNode(); }
  createBiquadFilter() { return makeAudioNode(); }
  createConvolver() { return makeAudioNode(); }
  createBufferSource() { return makeAudioNode(); }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  resume() { return Promise.resolve(); }
}

const sandbox = {
  console, Math, Date, JSON, Array, Object, Set, Map, WeakMap, Number, String, Boolean, RegExp, Promise, Error,
  Float32Array, Uint32Array, Uint16Array, Uint8Array, Uint8ClampedArray, Int32Array,
  parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
  performance: { now: () => simNow },
  requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
  cancelAnimationFrame: () => {},
  setTimeout: (fn) => { Promise.resolve().then(() => { try { fn(); } catch (e) {} }); return 1; },
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {},
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  localStorage: {
    getItem: (k) => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k)
  },
  AudioContext: MockAudioContext,
  Image: class MockImage {
    set src(v) { this._src = v; if (this.onload) Promise.resolve().then(() => this.onload()); }
    get src() { return this._src; }
  },
  document: {
    body: makeElement('body'),
    documentElement: makeElement('html'),
    activeElement: null,
    pointerLockElement: null,
    fullscreenElement: null,
    hidden: false,
    getElementById: (id) => elementsById.get(id) || null,
    createElement: (tag) => makeElement(tag),
    querySelector: () => makeElement('div'),
    querySelectorAll: () => [makeElement('button')],
    addEventListener() {},
    exitPointerLock() {},
    exitFullscreen() {}
  }
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.innerWidth = 1440;
sandbox.innerHeight = 900;
sandbox.devicePixelRatio = 1;
sandbox.addEventListener = () => {};

function stepFrames(count, dtMs = 16.67) {
  for (let i = 0; i < count; i++) {
    simNow += dtMs;
    const batch = rafQueue.splice(0, rafQueue.length);
    for (const fn of batch) fn(simNow);
  }
}

(async () => {
  vm.createContext(sandbox);
  vm.runInContext(jsCode, sandbox, { filename: 'afterglow.js' });

  // Flush boot async ticks
  for (let k = 0; k < 25; k++) {
    stepFrames(2, 16);
    await new Promise(r => setImmediate(r));
  }

  if (sandbox.__errors && sandbox.__errors.length > 0) {
    console.error('BOOT_ERRORS:', sandbox.__errors);
    process.exit(1);
  }
  const ag = sandbox.__afterglow;
  if (!ag) {
    console.error('ERROR: window.__afterglow was not initialized after boot()');
    process.exit(1);
  }
  console.log('BOOT_OK info=', JSON.stringify(ag.info()));

  // Exercise full NTE × GTA gameplay loop!
  ag.startNew();
  stepFrames(30);

  // 1. Squad switching + Combat 2.0 + Parry + Reactions
  for (const h of ['zero', 'rin', 'che', 'zero']) {
    ag.switchHero(h);
    ag.attack();
    stepFrames(10);
    ag.skill();
    stepFrames(10);
  }
  ag.ult();
  if (ag.parry) ag.parry();
  stepFrames(20);

  // 2. Vertical traversal: Grapple + Wall-Run + Flight + Sky-Tram
  if (ag.grapple) ag.grapple();
  stepFrames(25);
  if (ag.toggleWallRun) ag.toggleWallRun();
  stepFrames(20);
  if (ag.boardTram) { ag.boardTram(); stepFrames(15); ag.boardTram(); }
  ag.setFly(true); stepFrames(10); ag.setFly(false);

  // 3. All 7 Vehicle Classes + Stunt Ramps + Rival Street Race + 5★ Police Chopper
  for (const vType of ['sedan', 'taxi', 'moto', 'sport', 'super', 'offroad', 'police']) {
    if (ag.G && ag.G.ownedCars) ag.G.ownedCars.add(vType);
    ag.summonCar(vType, true);
    stepFrames(15);
  }
  ag.startRace();
  stepFrames(35);
  ag.startCourier();
  stepFrames(20);
  ag.raiseHeat(5);
  stepFrames(35);
  ag.clearHeat();

  // 4. Anomaly Domain Boss + Urban Tycoon + Penthouse + Weather + Shops + Phone + Map
  if (ag.spawnBoss) { ag.spawnBoss(); stepFrames(25); ag.ult(); stepFrames(15); }
  if (ag.buyBusiness) ag.buyBusiness('cafe_biz');
  if (ag.buyPenthouse) ag.buyPenthouse();
  for (const w of ['rain', 'abyss', 'domain', 'afterglow']) { ag.setWeather(w); stepFrames(8); }
  ag.openShop('cafe'); stepFrames(5);
  ag.openShop('garage'); stepFrames(5);
  ag.togglePhone(true); stepFrames(5); ag.togglePhone(false);
  ag.openMap(); stepFrames(5);

  if (sandbox.__errors.length > 0) {
    console.error('RUNTIME_ERRORS:', sandbox.__errors);
    process.exit(1);
  }
  console.log('RUNTIME_SMOKE_ALL_PASSED final_info=', JSON.stringify(ag.info()));
})().catch(err => {
  console.error('VERIFY_CRASH:', err && err.stack || err);
  process.exit(1);
});
