const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = 'd:/items/try/src';
const OUT = 'd:/items/try/afterglow.html';
const PARTS = [
  'part1_head_ui.html',
  'part1b_videos.js',
  'part2_core_shaders.js',
  'part3_models_3d.js',
  'part4_city_render.js',
  'part5_gameplay_main.js'
];

for (const p of PARTS) {
  const fp = path.join(SRC, p);
  if (!fs.existsSync(fp)) {
    console.error('MISSING PART:', fp);
    process.exit(1);
  }
}

const combined = PARTS.map(p => {
  const txt = fs.readFileSync(path.join(SRC, p), 'utf8');
  return '/* ==== BEGIN ' + p + ' ==== */\n'.replace('/*', p.endsWith('.html') ? '<!--' : '/*').replace('*/', p.endsWith('.html') ? '-->' : '*/') + txt;
}).join('\n');

fs.writeFileSync(OUT, combined, 'utf8');
console.log('BUILT', OUT, 'bytes=' + Buffer.byteLength(combined, 'utf8'), 'lines=' + combined.split(/\r?\n/).length);

// 1. Validate JS syntax
const m = combined.match(/<script>([\s\S]*)<\/script>/);
if (!m) {
  console.error('ERROR: No <script>...</script> block found in assembled afterglow.html');
  process.exit(1);
}
try {
  new vm.Script(m[1], { filename: 'afterglow.js' });
  console.log('JS_SYNTAX_OK');
} catch (err) {
  console.error('JS_SYNTAX_ERROR:', err && err.stack || err);
  process.exit(1);
}

// 2. Validate DOM IDs referenced via $('id') / setText('id') / click('id') / holdBtn('id')
const htmlPart = combined.slice(0, m.index);
const domIds = new Set([...htmlPart.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]));
const jsRefs = new Set([...m[1].matchAll(/(?:\$|setText|holdBtn|click)\(\s*'([^']+)'/g)].map(x => x[1]));
const missingDom = [...jsRefs].filter(id => !domIds.has(id));
console.log('DOM_IDS=' + domIds.size + ' JS_REFS=' + jsRefs.size + ' MISSING_DOM=' + JSON.stringify(missingDom));
if (missingDom.length > 0) {
  console.error('ERROR: Missing DOM IDs in HTML:', missingDom);
  process.exit(1);
}

// 3. Validate GLSL shader brace balance
const shaders = [...m[1].matchAll(/const\s+([A-Z0-9_]+(?:_VS|_FS))\s*=\s*`([\s\S]*?)`;/g)];
let shaderErr = false;
for (const [, name, src] of shaders) {
  let depth = 0;
  for (const ch of src) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
  }
  if (depth !== 0) {
    console.error('SHADER_BRACE_MISMATCH:', name, depth);
    shaderErr = true;
  }
}
console.log('SHADERS_CHECKED=' + shaders.length);
if (shaderErr) process.exit(1);
