/* ==========================================================================
   4. PROCEDURAL 3D ART & REBUILT MODELS (AFTERGLOW 3.3 · MERIDIAN OVERDRIVE)
   ========================================================================== */
const C = {
  white: [1, 1, 1], steel: [.42, .45, .50], dark: [.15, .17, .21], darker: [.075, .085, .11],
  concrete: [.35, .34, .36], wood: [.30, .22, .16], woodDark: [.16, .12, .095],
  amber: [1.0, .62, .34], cyan: [.35, .82, 1.0], mint: [.50, .95, .70], pink: [1.0, .45, .72], violet: [.68, .56, 1.0],
  warmEmit: [1.0, .68, .36], cyanEmit: [.28, .76, 1.0], redEmit: [1.0, .16, .10], cream: [.92, .86, .72],
  // Extended Neo-Tokyo / NTE anime-cyber material palette
  obsidian: [.065, .072, .105], carbon: [.095, .105, .135], titanium: [.66, .70, .77], chrome: [.82, .86, .92],
  glass: [.04, .065, .11], glassCyan: [.06, .12, .18], gold: [.86, .68, .32], brass: [.72, .54, .28],
  crimson: [.92, .14, .22], magenta: [1.0, .28, .76], plasma: [.95, .24, .68], ice: [.44, .94, 1.0],
  porcelain: [.90, .89, .93], skin: [.84, .69, .59], skinWarm: [.81, .66, .55],
  neonCyan: [.34, 1.28, 1.75], neonPink: [1.65, .32, 1.18], neonGold: [1.68, 1.02, .38], neonRed: [2.05, .18, .20]
};

class MB {
  constructor() {
    this.position = [];
    this.normal = [];
    this.color = [];
    this.emit = [];
    this.index = [];
  }
  vert(x, y, z, nx, ny, nz, c, e) {
    const i = this.position.length / 3;
    const nl = Math.hypot(nx, ny, nz) || 1;
    this.position.push(x, y, z);
    this.normal.push(nx / nl, ny / nl, nz / nl);
    this.color.push(c[0], c[1], c[2]);
    this.emit.push(e ? e[0] : 0, e ? e[1] : 0, e ? e[2] : 0);
    return i;
  }
  quad(a, b, c, d) {
    this.index.push(a, b, c, a, c, d);
  }
  addTri(a, b, c, color, emit = [0, 0, 0], n = null) {
    let nx, ny, nz;
    if (n) {
      nx = n[0]; ny = n[1]; nz = n[2];
    } else {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
    }
    const i0 = this.vert(a[0], a[1], a[2], nx, ny, nz, color, emit);
    const i1 = this.vert(b[0], b[1], b[2], nx, ny, nz, color, emit);
    const i2 = this.vert(c[0], c[1], c[2], nx, ny, nz, color, emit);
    this.index.push(i0, i1, i2);
  }
  tri(a, b, c, color, emit = [0, 0, 0], n = null) {
    this.addTri(a, b, c, color, emit, n);
  }
  addQuad(p0, p1, p2, p3, color, emit = [0, 0, 0], n = null) {
    let nx, ny, nz;
    if (n) {
      nx = n[0]; ny = n[1]; nz = n[2];
    } else {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
      nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
    }
    const i0 = this.vert(p0[0], p0[1], p0[2], nx, ny, nz, color, emit);
    const i1 = this.vert(p1[0], p1[1], p1[2], nx, ny, nz, color, emit);
    const i2 = this.vert(p2[0], p2[1], p2[2], nx, ny, nz, color, emit);
    const i3 = this.vert(p3[0], p3[1], p3[2], nx, ny, nz, color, emit);
    this.quad(i0, i1, i2, i3);
  }
  addOrientedBox(c, ax, ay, az, hx, hy, hz, color, emit = [0, 0, 0]) {
    const faces = [
      [ax, ay, az, hx, hy, hz], [ax.map(v => -v), az, ay, hx, hz, hy],
      [ay, az, ax, hy, hz, hx], [ay.map(v => -v), ax, az, hy, hx, hz],
      [az, ax, ay, hz, hx, hy], [az.map(v => -v), ay, ax, hz, hy, hx]
    ];
    for (const [n, u, v, hn, hu, hv] of faces) {
      const nb = [c[0] + n[0] * hn, c[1] + n[1] * hn, c[2] + n[2] * hn];
      const q = [];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        q.push(this.vert(
          nb[0] + u[0] * hu * su + v[0] * hv * sv,
          nb[1] + u[1] * hu * su + v[1] * hv * sv,
          nb[2] + u[2] * hu * su + v[2] * hv * sv,
          n[0], n[1], n[2], color, emit
        ));
      }
      this.quad(q[0], q[1], q[2], q[3]);
    }
  }
  addBox(cx, cy, cz, sx, sy, sz, color, emit = [0, 0, 0], ry = 0) {
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    this.addOrientedBox([cx, cy, cz], [cs, 0, -sn], [0, 1, 0], [sn, 0, cs], sx * 0.5, sy * 0.5, sz * 0.5, color, emit);
  }
  addFrustum(cx, y0, cz, wBot, dBot, wTop, dTop, h, color, emit = [0, 0, 0], ry = 0) {
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    const xf = (lx, ly, lz) => [cx + lx * cs + lz * sn, y0 + ly, cz - lx * sn + lz * cs];
    const hb = wBot * 0.5, db = dBot * 0.5, ht = wTop * 0.5, dt = dTop * 0.5;
    const b = [xf(-hb, 0, -db), xf(hb, 0, -db), xf(hb, 0, db), xf(-hb, 0, db)];
    const t = [xf(-ht, h, -dt), xf(ht, h, -dt), xf(ht, h, dt), xf(-ht, h, dt)];
    this.addQuad(t[0], t[3], t[2], t[1], color, emit);
    this.addQuad(b[0], b[1], b[2], b[3], color, emit);
    this.addQuad(b[0], t[0], t[1], b[1], color, emit);
    this.addQuad(b[1], t[1], t[2], b[2], color, emit);
    this.addQuad(b[2], t[2], t[3], b[3], color, emit);
    this.addQuad(b[3], t[3], t[0], b[0], color, emit);
  }
  addTube(p1, p2, r1, r2, segs, color, emit = [0, 0, 0], caps = true) {
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    const ax = [dx / len, dy / len, dz / len];
    const ref = Math.abs(ax[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    let u = [ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]];
    const ul = Math.hypot(u[0], u[1], u[2]) || 1;
    u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
    const slope = (r1 - r2) / len;
    const bIdx = [], tIdx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
      const rx = u[0] * cs + v[0] * sn, ry = u[1] * cs + v[1] * sn, rz = u[2] * cs + v[2] * sn;
      const nx = rx + ax[0] * slope, ny = ry + ax[1] * slope, nz = rz + ax[2] * slope;
      bIdx.push(this.vert(p1[0] + rx * r1, p1[1] + ry * r1, p1[2] + rz * r1, nx, ny, nz, color, emit));
      tIdx.push(this.vert(p2[0] + rx * r2, p2[1] + ry * r2, p2[2] + rz * r2, nx, ny, nz, color, emit));
    }
    for (let i = 0; i < segs; i++) this.quad(bIdx[i], bIdx[i + 1], tIdx[i + 1], tIdx[i]);
    if (caps) {
      if (r1 > 1e-4) {
        const c1 = this.vert(p1[0], p1[1], p1[2], -ax[0], -ax[1], -ax[2], color, emit);
        let prev = -1;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
          const vi = this.vert(
            p1[0] + (u[0] * cs + v[0] * sn) * r1,
            p1[1] + (u[1] * cs + v[1] * sn) * r1,
            p1[2] + (u[2] * cs + v[2] * sn) * r1,
            -ax[0], -ax[1], -ax[2], color, emit
          );
          if (prev >= 0) this.index.push(c1, vi, prev);
          prev = vi;
        }
      }
      if (r2 > 1e-4) {
        const c2 = this.vert(p2[0], p2[1], p2[2], ax[0], ax[1], ax[2], color, emit);
        let prev = -1;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
          const vi = this.vert(
            p2[0] + (u[0] * cs + v[0] * sn) * r2,
            p2[1] + (u[1] * cs + v[1] * sn) * r2,
            p2[2] + (u[2] * cs + v[2] * sn) * r2,
            ax[0], ax[1], ax[2], color, emit
          );
          if (prev >= 0) this.index.push(c2, prev, vi);
          prev = vi;
        }
      }
    }
  }
  addCylinder(cx, y0, cz, rBot, rTop, h, segs, color, emit = [0, 0, 0], caps = true) {
    this.addTube([cx, y0, cz], [cx, y0 + h, cz], rBot, rTop, segs, color, emit, caps);
  }
  // Smooth continuous parallel-transport Frenet curved tube along 3D polyline points
  // r0 can be a number (linearly tapered to r1) or an array of per-point radii!
  addSweptTube(pts, r0, r1, segs, color, emit = [0, 0, 0], caps = true) {
    const n = pts.length;
    if (n < 2) return;
    const isArr = Array.isArray(r0);
    const getR = (i) => isArr ? (r0[i] !== undefined ? r0[i] : r0[r0.length - 1]) : lerp(r0, r1, i / (n - 1));
    // Compute smooth tangents per point
    const tangents = [];
    for (let i = 0; i < n; i++) {
      const pA = pts[Math.max(0, i - 1)], pB = pts[Math.min(n - 1, i + 1)];
      let tx = pB[0] - pA[0], ty = pB[1] - pA[1], tz = pB[2] - pA[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tangents.push([tx / tl, ty / tl, tz / tl]);
    }
    // Parallel-transport orthonormal frame (u, v) along curve so there are zero twist flips
    const t0 = tangents[0];
    const ref = Math.abs(t0[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [t0[1] * ref[2] - t0[2] * ref[1], t0[2] * ref[0] - t0[0] * ref[2], t0[0] * ref[1] - t0[1] * ref[0]];
    let ul = Math.hypot(u[0], u[1], u[2]) || 1;
    u = [u[0] / ul, u[1] / ul, u[2] / ul];
    let v = [t0[1] * u[2] - t0[2] * u[1], t0[2] * u[0] - t0[0] * u[2], t0[0] * u[1] - t0[1] * u[0]];

    const rings = [];
    const frames = [];
    for (let i = 0; i < n; i++) {
      const t = tangents[i];
      if (i > 0) {
        // Project previous u perpendicular to new tangent t
        const dot = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
        let ux = u[0] - t[0] * dot, uy = u[1] - t[1] * dot, uz = u[2] - t[2] * dot;
        const l = Math.hypot(ux, uy, uz);
        if (l > 1e-5) {
          u = [ux / l, uy / l, uz / l];
        } else {
          const rAlt = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
          u = [t[1] * rAlt[2] - t[2] * rAlt[1], t[2] * rAlt[0] - t[0] * rAlt[2], t[0] * rAlt[1] - t[1] * rAlt[0]];
          const al = Math.hypot(u[0], u[1], u[2]) || 1;
          u = [u[0] / al, u[1] / al, u[2] / al];
        }
        v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      }
      frames.push({ t, u, v });
      const rad = Math.max(0.001, getR(i));
      const p = pts[i];
      const row = [];
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
        const rx = u[0] * cs + v[0] * sn, ry = u[1] * cs + v[1] * sn, rz = u[2] * cs + v[2] * sn;
        row.push(this.vert(p[0] + rx * rad, p[1] + ry * rad, p[2] + rz * rad, rx, ry, rz, color, emit));
      }
      rings.push(row);
    }
    for (let i = 0; i < n - 1; i++) {
      for (let s = 0; s < segs; s++) {
        this.quad(rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s]);
      }
    }
    if (caps) {
      const rStart = getR(0), rEnd = getR(n - 1);
      if (rStart > 1e-4) {
        const f = frames[0], p = pts[0];
        const ci = this.vert(p[0], p[1], p[2], -f.t[0], -f.t[1], -f.t[2], color, emit);
        let prev = -1;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
          const vi = this.vert(
            p[0] + (f.u[0] * cs + f.v[0] * sn) * rStart,
            p[1] + (f.u[1] * cs + f.v[1] * sn) * rStart,
            p[2] + (f.u[2] * cs + f.v[2] * sn) * rStart,
            -f.t[0], -f.t[1], -f.t[2], color, emit
          );
          if (prev >= 0) this.index.push(ci, vi, prev);
          prev = vi;
        }
      }
      if (rEnd > 1e-4) {
        const f = frames[n - 1], p = pts[n - 1];
        const ci = this.vert(p[0], p[1], p[2], f.t[0], f.t[1], f.t[2], color, emit);
        let prev = -1;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
          const vi = this.vert(
            p[0] + (f.u[0] * cs + f.v[0] * sn) * rEnd,
            p[1] + (f.u[1] * cs + f.v[1] * sn) * rEnd,
            p[2] + (f.u[2] * cs + f.v[2] * sn) * rEnd,
            f.t[0], f.t[1], f.t[2], color, emit
          );
          if (prev >= 0) this.index.push(ci, prev, vi);
          prev = vi;
        }
      }
    }
  }
  // Tapered 4-facet diamond-profile blade (katana, energy wing, hair lock, plasma greatsword)
  // pts: spine 3D points, edgeDir: unit vector pointing toward cutting edge (default [0, 0, -1])
  addBlade(pts, w0, w1, thick0, thick1, color, emit = [0, 0, 0], edgeColor = null, edgeEmit = null, edgeDir = null) {
    const n = pts.length;
    if (n < 2) return;
    const eCol = edgeColor || color;
    const eEm = edgeEmit || emit;
    const eRef = edgeDir || [0, 0, -1];
    const stations = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const pA = pts[Math.max(0, i - 1)], pB = pts[Math.min(n - 1, i + 1)];
      let tx = pB[0] - pA[0], ty = pB[1] - pA[1], tz = pB[2] - pA[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      // Lateral axis (blade thickness) = normalize(cross(tangent, eRef))
      let side = [ty * eRef[2] - tz * eRef[1], tz * eRef[0] - tx * eRef[2], tx * eRef[1] - ty * eRef[0]];
      let sl = Math.hypot(side[0], side[1], side[2]);
      if (sl < 1e-4) {
        const alt = Math.abs(tx) > 0.8 ? [0, 1, 0] : [1, 0, 0];
        side = [ty * alt[2] - tz * alt[1], tz * alt[0] - tx * alt[2], tx * alt[1] - ty * alt[0]];
        sl = Math.hypot(side[0], side[1], side[2]) || 1;
      }
      side = [side[0] / sl, side[1] / sl, side[2] / sl];
      // Edge axis (blade width) = cross(side, tangent)
      const edge = [side[1] * tz - side[2] * ty, side[2] * tx - side[0] * tz, side[0] * ty - side[1] * tx];
      const w = lerp(w0, w1, t), th = lerp(thick0, thick1, t);
      const p = pts[i];
      // 4 diamond cross-section points: [cutting edge, +side ridge, spine back, -side ridge]
      stations.push([
        [p[0] + edge[0] * (w * 0.62), p[1] + edge[1] * (w * 0.62), p[2] + edge[2] * (w * 0.62)],
        [p[0] + side[0] * (th * 0.5), p[1] + side[1] * (th * 0.5), p[2] + side[2] * (th * 0.5)],
        [p[0] - edge[0] * (w * 0.38), p[1] - edge[1] * (w * 0.38), p[2] - edge[2] * (w * 0.38)],
        [p[0] - side[0] * (th * 0.5), p[1] - side[1] * (th * 0.5), p[2] - side[2] * (th * 0.5)]
      ]);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = stations[i], b = stations[i + 1];
      // Facet 0 (cutting edge -> +side): glowing plasma edge bevel!
      this.addQuad(a[0], b[0], b[1], a[1], eCol, eEm);
      // Facet 1 (+side -> spine back): dark forged fuller
      this.addQuad(a[1], b[1], b[2], a[2], color, emit);
      // Facet 2 (spine back -> -side): dark forged fuller
      this.addQuad(a[2], b[2], b[3], a[3], color, emit);
      // Facet 3 (-side -> cutting edge): glowing plasma edge bevel!
      this.addQuad(a[3], b[3], b[0], a[0], eCol, eEm);
    }
    // Cap base and sharp tip
    const s0 = stations[0], sL = stations[n - 1];
    this.addQuad(s0[0], s0[1], s0[2], s0[3], color, emit);
    const tip = pts[n - 1];
    const tipExt = [
      tip[0] + (pts[n - 1][0] - pts[n - 2][0]) * 0.25,
      tip[1] + (pts[n - 1][1] - pts[n - 2][1]) * 0.25,
      tip[2] + (pts[n - 1][2] - pts[n - 2][2]) * 0.25
    ];
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      const isEdge = (k === 0 || k === 3);
      this.addTri(sL[k], tipExt, sL[k2], isEdge ? eCol : color, isEdge ? eEm : emit);
    }
  }
  addSphere(cx, cy, cz, rx, ry, rz, segs, rings, color, emit = [0, 0, 0], noiseAmp = 0, noiseSeed = 1) {
    const grid = [];
    for (let j = 0; j <= rings; j++) {
      const phi = (j / rings) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const row = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * TAU;
        const dx = sp * Math.cos(th), dy = cp, dz = sp * Math.sin(th);
        let n = 1.0;
        if (noiseAmp > 0) {
          n += noiseAmp * (Math.sin(dx * 5.3 + noiseSeed * 3.1) * Math.cos(dy * 4.7 - noiseSeed)
            + 0.5 * Math.sin(dz * 7.1 + dy * 5.2 + noiseSeed * 2.3)) * 0.65;
        }
        const px = cx + dx * rx * n, py = cy + dy * ry * n, pz = cz + dz * rz * n;
        const nx = dx / Math.max(rx, 1e-4), ny = dy / Math.max(ry, 1e-4), nz = dz / Math.max(rz, 1e-4);
        const shade = noiseAmp > 0 ? (0.82 + 0.24 * (dy * 0.5 + 0.5)) : 1.0;
        const c = shade === 1.0 ? color : [color[0] * shade, color[1] * shade, color[2] * shade];
        row.push(this.vert(px, py, pz, nx, ny, nz, c, emit));
      }
      grid.push(row);
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segs; i++) {
        const a = grid[j][i], b = grid[j + 1][i], c = grid[j + 1][i + 1], d = grid[j][i + 1];
        if (j > 0) this.index.push(a, b, d);
        if (j < rings - 1) this.index.push(b, c, d);
      }
    }
  }
  addTorus(cx, cy, cz, R, r, segs, tubeSegs, axis, color, emit = [0, 0, 0]) {
    const grid = [];
    for (let i = 0; i <= segs; i++) {
      const u = (i / segs) * TAU, cu = Math.cos(u), su = Math.sin(u);
      const row = [];
      for (let j = 0; j <= tubeSegs; j++) {
        const v = (j / tubeSegs) * TAU, cv = Math.cos(v), sv = Math.sin(v);
        const rr = R + r * cv;
        let lx, ly, lz, nx, ny, nz;
        if (axis === 'z') {
          lx = rr * cu; ly = rr * su; lz = r * sv;
          nx = cv * cu; ny = cv * su; nz = sv;
        } else if (axis === 'x') {
          lx = r * sv; ly = rr * cu; lz = rr * su;
          nx = sv; ny = cv * cu; nz = cv * su;
        } else {
          lx = rr * cu; ly = r * sv; lz = rr * su;
          nx = cv * cu; ny = sv; nz = cv * su;
        }
        row.push(this.vert(cx + lx, cy + ly, cz + lz, nx, ny, nz, color, emit));
      }
      grid.push(row);
    }
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < tubeSegs; j++) {
        this.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
      }
    }
  }
  addBeam(p1, p2, t, color, emit = [0, 0, 0]) {
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2];
    const len = Math.hypot(dx, dy, dz) || 1e-5;
    const ax = [dx / len, dy / len, dz / len];
    const ref = Math.abs(ax[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    let az = [ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]];
    const l = Math.hypot(az[0], az[1], az[2]) || 1;
    az = [az[0] / l, az[1] / l, az[2] / l];
    const ay = [az[1] * ax[2] - az[2] * ax[1], az[2] * ax[0] - az[0] * ax[2], az[0] * ax[1] - az[1] * ax[0]];
    this.addOrientedBox([(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, (p1[2] + p2[2]) * 0.5], ax, ay, az, len * 0.5, t * 0.5, t * 0.5, color, emit);
  }
  addOcta(cx, cy, cz, rx, ry, rz, color, emit = [0, 0, 0]) {
    const T = [cx, cy + ry, cz], B = [cx, cy - ry, cz];
    const eq = [[cx + rx, cy, cz], [cx, cy, cz + rz], [cx - rx, cy, cz], [cx, cy, cz - rz]];
    for (let i = 0; i < 4; i++) {
      const a = eq[i], b = eq[(i + 1) % 4];
      this.addTri(T, a, b, color, emit);
      this.addTri(B, b, a, color, emit);
    }
  }
  addBlob(cx, cy, cz, rx, ry, rz, color, emit = [0, 0, 0]) {
    this.addSphere(cx, cy, cz, rx, ry, rz, 10, 6, color, emit, 0.14, cx * 0.7 + cz * 1.1 + cy);
  }
  addPyramid(cx, by, cz, half, height, color, emit = [0, 0, 0]) {
    const apex = [cx, by + height, cz];
    const base = [[cx - half, by, cz - half], [cx + half, by, cz - half], [cx + half, by, cz + half], [cx - half, by, cz + half]];
    for (let i = 0; i < 4; i++) this.addTri(base[i], base[(i + 1) % 4], apex, color, emit);
  }
  addDiscY(cx, y, cz, r, segs, color, emit = [0, 0, 0]) {
    const c = this.vert(cx, y, cz, 0, 1, 0, color, emit);
    let prev = null;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * TAU;
      const vi = this.vert(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, 0, 1, 0, color, emit);
      if (prev !== null) this.index.push(c, prev, vi);
      prev = vi;
    }
  }
  addLathe(cx, y0, cz, profile, segs, color, emit = [0, 0, 0], caps = true) {
    const nP = profile.length;
    if (nP < 2) return;
    const grid = [];
    for (let j = 0; j < nP; j++) {
      const [r, py] = profile[j];
      const pPrev = profile[Math.max(0, j - 1)], pNext = profile[Math.min(nP - 1, j + 1)];
      const dr = pNext[0] - pPrev[0], dy = pNext[1] - pPrev[1];
      let nr = dy, ny = -dr;
      const nl = Math.hypot(nr, ny) || 1;
      nr /= nl; ny /= nl;
      const row = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * TAU, cs = Math.cos(a), sn = Math.sin(a);
        row.push(this.vert(cx + cs * r, y0 + py, cz + sn * r, cs * nr, ny, sn * nr, color, emit));
      }
      grid.push(row);
    }
    for (let j = 0; j < nP - 1; j++) {
      for (let i = 0; i < segs; i++) {
        this.quad(grid[j][i], grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1]);
      }
    }
    if (caps) {
      const [r0, yStart] = profile[0], [r1, yEnd] = profile[nP - 1];
      if (r0 > 1e-4) {
        const cb = this.vert(cx, y0 + yStart, cz, 0, -1, 0, color, emit);
        let prev = -1;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * TAU;
          const vi = this.vert(cx + Math.cos(a) * r0, y0 + yStart, cz + Math.sin(a) * r0, 0, -1, 0, color, emit);
          if (prev >= 0) this.index.push(cb, prev, vi);
          prev = vi;
        }
      }
      if (r1 > 1e-4) {
        const ct = this.vert(cx, y0 + yEnd, cz, 0, 1, 0, color, emit);
        let prev = -1;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * TAU;
          const vi = this.vert(cx + Math.cos(a) * r1, y0 + yEnd, cz + Math.sin(a) * r1, 0, 1, 0, color, emit);
          if (prev >= 0) this.index.push(ct, vi, prev);
          prev = vi;
        }
      }
    }
  }
  addLoft(rings, color, emit = [0, 0, 0], capStart = true, capEnd = true, flat = false) {
    const nR = rings.length;
    if (nR < 2) return;
    const nS = rings[0].length;
    if (nS < 3) return;
    if (flat) {
      for (let j = 0; j < nR - 1; j++) {
        for (let i = 0; i < nS; i++) {
          const i2 = (i + 1) % nS;
          this.addQuad(rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i], color, emit);
        }
      }
    } else {
      const grid = [];
      for (let j = 0; j < nR; j++) {
        const row = [];
        for (let i = 0; i <= nS; i++) {
          const ii = i % nS, iPrev = (ii - 1 + nS) % nS, iNext = (ii + 1) % nS;
          const jPrev = Math.max(0, j - 1), jNext = Math.min(nR - 1, j + 1);
          const p = rings[j][ii];
          const tu = [rings[j][iNext][0] - rings[j][iPrev][0], rings[j][iNext][1] - rings[j][iPrev][1], rings[j][iNext][2] - rings[j][iPrev][2]];
          const tv = [rings[jNext][ii][0] - rings[jPrev][ii][0], rings[jNext][ii][1] - rings[jPrev][ii][1], rings[jNext][ii][2] - rings[jPrev][ii][2]];
          const nx = tu[1] * tv[2] - tu[2] * tv[1];
          const ny = tu[2] * tv[0] - tu[0] * tv[2];
          const nz = tu[0] * tv[1] - tu[1] * tv[0];
          row.push(this.vert(p[0], p[1], p[2], nx, ny, nz, color, emit));
        }
        grid.push(row);
      }
      for (let j = 0; j < nR - 1; j++) {
        for (let i = 0; i < nS; i++) {
          this.quad(grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]);
        }
      }
    }
    const addCap = (ring, flip) => {
      let cx = 0, cy = 0, cz = 0;
      for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2]; }
      cx /= nS; cy /= nS; cz /= nS;
      const a = ring[0], b = ring[1];
      const ux = a[0] - cx, uy = a[1] - cy, uz = a[2] - cz;
      const vx = b[0] - cx, vy = b[1] - cy, vz = b[2] - cz;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      const s = flip ? -1 : 1;
      nx = (nx / nl) * s; ny = (ny / nl) * s; nz = (nz / nl) * s;
      const ci = this.vert(cx, cy, cz, nx, ny, nz, color, emit);
      const idxs = ring.map(p => this.vert(p[0], p[1], p[2], nx, ny, nz, color, emit));
      for (let i = 0; i < nS; i++) {
        const i2 = (i + 1) % nS;
        if (flip) this.index.push(ci, idxs[i2], idxs[i]);
        else this.index.push(ci, idxs[i], idxs[i2]);
      }
    };
    if (capStart) addCap(rings[0], true);
    if (capEnd) addCap(rings[nR - 1], false);
  }
  addBevelBox(cx, cy, cz, sx, sy, sz, b, color, emit = [0, 0, 0], ry = 0) {
    const bv = Math.min(b, sx * 0.24, sy * 0.24, sz * 0.24);
    if (bv <= 1e-4) { this.addBox(cx, cy, cz, sx, sy, sz, color, emit, ry); return; }
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    const xf = (lx, ly, lz) => [cx + lx * cs + lz * sn, cy + ly, cz - lx * sn + lz * cs];
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const mkRing = (y, dx, dz) => [
      xf(-dx + bv, y, dz), xf(dx - bv, y, dz),
      xf(dx, y, dz - bv), xf(dx, y, -dz + bv),
      xf(dx - bv, y, -dz), xf(-dx + bv, y, -dz),
      xf(-dx, y, -dz + bv), xf(-dx, y, dz - bv)
    ];
    this.addLoft([
      mkRing(-hy, hx - bv, hz - bv),
      mkRing(-hy + bv, hx, hz),
      mkRing(hy - bv, hx, hz),
      mkRing(hy, hx - bv, hz - bv)
    ], color, emit, true, true, true);
  }
  addArch(cx, y0, cz, span, springH, archR, depth, thick, segs, color, emit = [0, 0, 0], ry = 0) {
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    const xf = (lx, ly, lz) => [cx + lx * cs + lz * sn, y0 + ly, cz - lx * sn + lz * cs];
    const rIn = span * 0.5, rOut = rIn + thick;
    const hd = depth * 0.5;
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
    this.addLoft(rings, color, emit, true, true, true);
  }
  // Smooth 3x3x3 filleted rounded box with spherical corners + subtle vertical AO
  addFilletBox(cx, cy, cz, sx, sy, sz, rad, color, emit = [0, 0, 0], ry = 0) {
    const r = Math.min(rad, sx * 0.45, sy * 0.45, sz * 0.45);
    if (r <= 1e-4) { this.addBox(cx, cy, cz, sx, sy, sz, color, emit, ry); return; }
    const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const ix = hx - r, iy = hy - r, iz = hz - r;
    const xs = [-hx, -ix, ix, hx], ys = [-hy, -iy, iy, hy], zs = [-hz, -iz, iz, hz];
    const mkVert = (lx, ly, lz, fnx, fny, fnz) => {
      const clx = clamp(lx, -ix, ix), cly = clamp(ly, -iy, iy), clz = clamp(lz, -iz, iz);
      const dx = lx - clx, dy = ly - cly, dz = lz - clz;
      const dl = Math.hypot(dx, dy, dz);
      let px, py, pz, nx, ny, nz;
      if (dl > 1e-5) {
        nx = dx / dl; ny = dy / dl; nz = dz / dl;
        px = clx + nx * r; py = cly + ny * r; pz = clz + nz * r;
      } else {
        nx = fnx; ny = fny; nz = fnz;
        px = lx; py = ly; pz = lz;
      }
      const wx = cx + px * cs + pz * sn, wy = cy + py, wz = cz - px * sn + pz * cs;
      const wnx = nx * cs + nz * sn, wny = ny, wnz = -nx * sn + nz * cs;
      const ao = 0.87 + 0.13 * (wny * 0.5 + 0.5);
      return this.vert(wx, wy, wz, wnx, wny, wnz, [color[0] * ao, color[1] * ao, color[2] * ao], emit);
    };
    const emitFace = (uArr, vArr, evalPt, fn) => {
      const g = [];
      for (let j = 0; j < 4; j++) {
        const row = [];
        for (let i = 0; i < 4; i++) {
          const p = evalPt(uArr[i], vArr[j]);
          row.push(mkVert(p[0], p[1], p[2], fn[0], fn[1], fn[2]));
        }
        g.push(row);
      }
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 3; i++) {
          this.quad(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]);
        }
      }
    };
    emitFace(xs, ys, (u, v) => [u, v, hz], [0, 0, 1]);
    emitFace(xs.slice().reverse(), ys, (u, v) => [u, v, -hz], [0, 0, -1]);
    emitFace(zs.slice().reverse(), ys, (u, v) => [hx, v, u], [1, 0, 0]);
    emitFace(zs, ys, (u, v) => [-hx, v, u], [-1, 0, 0]);
    emitFace(xs, zs.slice().reverse(), (u, v) => [u, hy, v], [0, 1, 0]);
    emitFace(xs, zs, (u, v) => [u, -hy, v], [0, -1, 0]);
  }
  // Merge another MB or built mesh into this builder with optional column-major 4x4 matrix
  merge(other, mat4 = null) {
    if (!other) return this;
    const srcPos = other.position || other.pos;
    const srcNrm = other.normal || other.norm || other.nrm;
    const srcCol = other.color || other.col;
    const srcEm = other.emit || other.emis;
    const srcIdx = other.index || other.idx;
    if (!srcPos || !srcIdx) return this;
    const base = this.position.length / 3;
    const vCount = srcPos.length / 3;
    if (mat4) {
      const m = mat4;
      for (let i = 0; i < vCount; i++) {
        const i3 = i * 3;
        const x = srcPos[i3], y = srcPos[i3 + 1], z = srcPos[i3 + 2];
        const px = m[0] * x + m[4] * y + m[8] * z + m[12];
        const py = m[1] * x + m[5] * y + m[9] * z + m[13];
        const pz = m[2] * x + m[6] * y + m[10] * z + m[14];
        const nx0 = srcNrm[i3], ny0 = srcNrm[i3 + 1], nz0 = srcNrm[i3 + 2];
        let nx = m[0] * nx0 + m[4] * ny0 + m[8] * nz0;
        let ny = m[1] * nx0 + m[5] * ny0 + m[9] * nz0;
        let nz = m[2] * nx0 + m[6] * ny0 + m[10] * nz0;
        const nl = Math.hypot(nx, ny, nz) || 1;
        this.position.push(px, py, pz);
        this.normal.push(nx / nl, ny / nl, nz / nl);
        this.color.push(srcCol[i3], srcCol[i3 + 1], srcCol[i3 + 2]);
        this.emit.push(srcEm[i3], srcEm[i3 + 1], srcEm[i3 + 2]);
      }
    } else {
      for (let i = 0; i < srcPos.length; i++) {
        this.position.push(srcPos[i]);
        this.normal.push(srcNrm[i]);
        this.color.push(srcCol[i]);
        this.emit.push(srcEm[i]);
      }
    }
    for (let i = 0; i < srcIdx.length; i++) this.index.push(base + srcIdx[i]);
    return this;
  }
  build() {
    const pos = new Float32Array(this.position);
    const norm = new Float32Array(this.normal);
    const col = new Float32Array(this.color);
    const emis = new Float32Array(this.emit);
    const idx = new Uint32Array(this.index);
    return { pos, norm, nrm: norm, col, emis, emit: emis, idx };
  }
}

/* ==========================================================================
   UNIT BOX & SHARED SCULPTING HELPERS
   ========================================================================== */
function unitBoxMesh() {
  const mb = new MB();
  mb.addBox(0, 0.5, 0, 1, 1, 1, [1, 1, 1]);
  return mb.build();
}
function unitCubeMesh() { return unitBoxMesh(); }

// Helper: sculpts a clean curved fender flare lip & recessed dark wheelhouse backing
// so independent spinning alloy wheels never clip into flat slab boxes!
function addWheelArchFlare(mb, sx, zCenter, wheelR, flareX, flareThick, flareCol, archWidth = 0.24) {
  const rIn = wheelR + 0.045;
  const rOut = rIn + flareThick;
  const pts = [];
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const a = -0.10 * Math.PI + (i / segs) * (1.20 * Math.PI);
    pts.push([sx * flareX, wheelR + Math.sin(a) * ((rIn + rOut) * 0.5), zCenter - Math.cos(a) * ((rIn + rOut) * 0.5)]);
  }
  mb.addSweptTube(pts, flareThick * 0.62, flareThick * 0.62, 6, flareCol);
  // Dark recessed wheelhouse backing drum inside fender
  mb.addTube([sx * (flareX - archWidth), wheelR + 0.02, zCenter], [sx * (flareX - 0.14), wheelR + 0.02, zCenter], rIn * 0.88, rIn * 0.88, 12, C.obsidian);
}

// Helper: sculpted ergonomic interior cabin silhouette visible behind dark glass
function addCabinInteriorHint(mb, ySeat, zFront, zRear, dashGlow = C.neonCyan) {
  const seatCol = [.12, .13, .17];
  for (const sx of [-0.36, 0.36]) {
    mb.addFilletBox(sx, ySeat + 0.14, zFront + 0.38, 0.36, 0.42, 0.14, 0.04, seatCol);
    mb.addFilletBox(sx, ySeat + 0.40, zFront + 0.41, 0.22, 0.15, 0.10, 0.03, seatCol);
  }
  mb.addBox(0, ySeat + 0.16, zFront - 0.22, 1.12, 0.14, 0.28, C.carbon);
  mb.addBox(-0.34, ySeat + 0.23, zFront - 0.14, 0.30, 0.045, 0.04, C.cyan, dashGlow);
  mb.addTorus(-0.34, ySeat + 0.22, zFront + 0.02, 0.13, 0.018, 10, 5, 'z', C.dark);
  if (zRear !== null) {
    mb.addFilletBox(0, ySeat + 0.12, zRear, 1.06, 0.36, 0.16, 0.04, seatCol);
  }
}

/* ==========================================================================
   INDEPENDENT 3D SPINNING ALLOY WHEEL (UNIT RADIUS = 1.0, WIDTH ~0.56 ON X)
   ========================================================================== */
function vehicleWheelMesh() {
  const mb = new MB();
  const tire = [.032, .034, .042], sidewall = [.055, .060, .072];
  const alloy = [.78, .82, .88], dishLip = [.88, .92, .96], darkBarrel = [.14, .16, .20];
  const rotor = [.54, .58, .64], caliper = [.94, .12, .18], caliperEmit = [1.25, .14, .18];
  const segs = 20;
  // Sculpted chamfered tire profile lofted around X axis (radius = 1.0, width = 0.56)
  const tireProfile = [
    [-0.20, 0.64], [-0.27, 0.72], [-0.28, 0.88], [-0.24, 0.985],
    [-0.14, 1.00], [0.14, 1.00], [0.24, 0.985], [0.28, 0.88],
    [0.27, 0.72], [0.20, 0.64]
  ];
  const tireRings = tireProfile.map(([x, r]) => {
    const ring = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * TAU;
      ring.push([x, Math.cos(a) * r, Math.sin(a) * r]);
    }
    return ring;
  });
  mb.addLoft(tireRings, tire, [0, 0, 0], false, false, false);

  // Subtle tread shoulder blocks around outer circumference
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const cy = Math.cos(a) * 0.985, cz = Math.sin(a) * 0.985;
    mb.addBox(0, cy, cz, 0.44, 0.03, 0.07, sidewall);
  }

  // Deep-dish inner barrel & bright forged outer lip rings on BOTH +X and -X faces
  mb.addTube([-0.22, 0, 0], [0.22, 0, 0], 0.64, 0.64, segs, darkBarrel, [0, 0, 0], false);
  for (const sx of [-1, 1]) {
    mb.addTorus(sx * 0.23, 0, 0, 0.65, 0.048, segs, 6, 'x', dishLip);
    mb.addTorus(sx * 0.16, 0, 0, 0.60, 0.025, segs, 5, 'x', alloy);
    // Concave center hub with lug cap
    mb.addTube([sx * 0.06, 0, 0], [sx * 0.19, 0, 0], 0.21, 0.16, 12, alloy);
    mb.addTorus(sx * 0.18, 0, 0, 0.12, 0.022, 10, 5, 'x', C.carbon);
    // 6 twin-Y forged split alloy spokes (concave sweep from center hub to outer lip!)
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * TAU;
      for (const dA of [-0.14, 0.14]) {
        const aMid = a0 + dA * 0.45, aOut = a0 + dA;
        mb.addSweptTube([
          [sx * 0.15, Math.cos(a0) * 0.14, Math.sin(a0) * 0.14],
          [sx * 0.17, Math.cos(aMid) * 0.38, Math.sin(aMid) * 0.38],
          [sx * 0.22, Math.cos(aOut) * 0.63, Math.sin(aOut) * 0.63]
        ], 0.038, 0.026, 5, alloy);
      }
    }
  }
  // Ventilated brake rotor & glowing crimson 6-piston performance brake caliper inside barrel
  mb.addTube([-0.05, 0, 0], [0.05, 0, 0], 0.50, 0.50, 16, rotor);
  mb.addTorus(0, 0, 0, 0.36, 0.018, 16, 4, 'x', C.dark);
  mb.addFilletBox(0, 0.26, -0.34, 0.26, 0.24, 0.26, 0.05, caliper, caliperEmit);
  return mb.build();
}

/* ==========================================================================
   7 MULTI-PART REBUILT VEHICLE CHASSIS (NO WHEELS BAKED IN! NOSE = -Z, GROUND = 0)
   ========================================================================== */

// 1. SEDAN: Meridian S4 Executive Fastback Coupe-Sedan
function sedanChassisMesh() {
  const mb = new MB();
  const body = [.95, .96, .98], trim = C.carbon, glass = C.glass, chrome = C.chrome;
  // 8-station sculpted fastback aerodynamic lower body loft (narrowed subtly at wheel wells)
  const stations = [
    [-2.24, 0.72, 0.68, 0.28, 0.48, 0.58],
    [-1.92, 0.88, 0.85, 0.26, 0.58, 0.74],
    [-1.36, 0.78, 0.84, 0.52, 0.72, 0.84], // front wheel well cutout
    [-0.78, 0.94, 0.90, 0.25, 0.58, 0.88],
    [0.68,  0.94, 0.90, 0.25, 0.60, 0.90],
    [1.36,  0.78, 0.84, 0.52, 0.74, 0.92], // rear wheel well cutout
    [1.92,  0.88, 0.84, 0.30, 0.66, 0.92],
    [2.24,  0.74, 0.70, 0.34, 0.68, 0.88]
  ];
  mb.addLoft(stations.map(([z, wb, wt, yb, ym, yt]) => [
    [-wb * 0.94, yb, z], [wb * 0.94, yb, z], [wb, ym, z], [wt, yt, z],
    [wt * 0.66, yt + 0.04, z], [-wt * 0.66, yt + 0.04, z], [-wt, yt, z], [-wb, ym, z]
  ]), body, [0, 0, 0], true, true, false);

  // Sculpted hood power creases & dark lower aero valence + side rocker skirts
  mb.addFilletBox(0, 0.84, -1.42, 0.86, 0.07, 1.24, 0.03, body);
  mb.addFilletBox(0, 0.22, -0.02, 1.76, 0.11, 4.22, 0.03, trim);
  for (const sx of [-1, 1]) {
    addWheelArchFlare(mb, sx, -1.36, 0.36, 0.94, 0.075, body);
    addWheelArchFlare(mb, sx,  1.32, 0.36, 0.94, 0.075, body);
    mb.addFilletBox(sx * 0.93, 0.24, 0.0, 0.10, 0.11, 1.78, 0.03, trim);
    // Wing mirrors
    mb.addTube([sx * 0.86, 0.92, -0.58], [sx * 1.02, 0.96, -0.52], 0.026, 0.022, 6, trim);
    mb.addFilletBox(sx * 1.03, 0.97, -0.50, 0.16, 0.09, 0.11, 0.03, body);
  }

  // Sweeping fastback panoramic glass cabin + dark roof + subtle interior silhouette
  const cab = [
    [-0.96, 0.82, 0.74, 0.84, 0.92],
    [-0.24, 0.84, 0.68, 0.88, 1.37],
    [0.54,  0.83, 0.66, 0.89, 1.38],
    [1.62,  0.79, 0.64, 0.91, 0.98]
  ];
  mb.addLoft(cab.map(([z, wb, wt, yb, yt]) => [[-wb, yb, z], [wb, yb, z], [wt, yt, z], [-wt, yt, z]]), glass, [0, 0, 0], true, true, false);
  mb.addFilletBox(0, 1.39, 0.18, 1.26, 0.055, 1.24, 0.025, body);
  mb.addFilletBox(0, 1.40, 0.16, 1.06, 0.058, 0.92, 0.02, glass); // panoramic sunroof
  addCabinInteriorHint(mb, 0.78, -0.32, 0.68, C.neonCyan);

  // Executive front diamond grille, LED DRL brow headlights & full-width crimson tailbar
  mb.addFilletBox(0, 0.48, -2.23, 1.04, 0.28, 0.08, 0.03, C.obsidian);
  mb.addTorus(0, 0.50, -2.27, 0.10, 0.016, 12, 5, 'z', chrome);
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 0.66, 0.64, -2.18, 0.38, 0.10, 0.12, 0.02, C.warmEmit, [1.85, 1.72, 1.48]);
    mb.addTube([sx * 0.46, 0.69, -2.22], [sx * 0.86, 0.67, -2.04], 0.022, 0.018, 5, C.cyan, [.75, 1.55, 1.95]);
    mb.addTube([sx * 0.56, 0.28, 2.18], [sx * 0.56, 0.28, 2.31], 0.058, 0.062, 8, chrome);
  }
  mb.addFilletBox(0, 0.74, 2.24, 1.62, 0.095, 0.07, 0.02, C.crimson, [2.05, .18, .22]);
  mb.addFilletBox(0, 0.92, 2.18, 1.42, 0.04, 0.14, 0.015, trim); // subtle ducktail lip
  return mb.build();
}

// 2. TAXI: Neo-Tokyo Cyber-Cab with Glowing Rooftop TAXI Lantern & Checker Beltline
function taxiChassisMesh() {
  const mb = new MB();
  const cabCol = [.98, .84, .30], trim = C.carbon, glass = C.glass, chrome = C.chrome;
  const stations = [
    [-2.22, 0.74, 0.70, 0.28, 0.50, 0.62],
    [-1.88, 0.89, 0.86, 0.27, 0.60, 0.76],
    [-1.36, 0.78, 0.84, 0.52, 0.72, 0.86],
    [-0.78, 0.94, 0.90, 0.26, 0.60, 0.89],
    [0.72,  0.94, 0.90, 0.26, 0.62, 0.90],
    [1.36,  0.78, 0.84, 0.52, 0.74, 0.92],
    [1.92,  0.88, 0.84, 0.30, 0.66, 0.90],
    [2.22,  0.76, 0.72, 0.34, 0.66, 0.86]
  ];
  mb.addLoft(stations.map(([z, wb, wt, yb, ym, yt]) => [
    [-wb * 0.95, yb, z], [wb * 0.95, yb, z], [wb, ym, z], [wt, yt, z],
    [wt * 0.68, yt + 0.03, z], [-wt * 0.68, yt + 0.03, z], [-wt, yt, z], [-wb, ym, z]
  ]), cabCol, [0, 0, 0], true, true, false);

  mb.addFilletBox(0, 0.23, 0.0, 1.78, 0.12, 4.24, 0.03, trim);
  // Iconic Neo-Tokyo black-and-white checkered beltline stripe along both doors
  for (const sx of [-1, 1]) {
    addWheelArchFlare(mb, sx, -1.36, 0.36, 0.94, 0.075, trim);
    addWheelArchFlare(mb, sx,  1.32, 0.36, 0.94, 0.075, trim);
    for (let i = 0; i < 8; i++) {
      const z = -0.74 + i * 0.21;
      mb.addBox(sx * 0.945, 0.66, z, 0.035, 0.095, 0.19, i % 2 === 0 ? C.obsidian : C.white);
      mb.addBox(sx * 0.945, 0.56, z, 0.035, 0.095, 0.19, i % 2 === 0 ? C.white : C.obsidian);
    }
    mb.addFilletBox(sx * 1.02, 0.98, -0.54, 0.15, 0.09, 0.11, 0.03, cabCol);
  }
  // Tall roomy urban glasshouse + interior
  const cab = [
    [-0.90, 0.83, 0.74, 0.86, 0.94],
    [-0.26, 0.84, 0.70, 0.88, 1.44],
    [0.64,  0.84, 0.69, 0.89, 1.44],
    [1.54,  0.80, 0.66, 0.90, 0.96]
  ];
  mb.addLoft(cab.map(([z, wb, wt, yb, yt]) => [[-wb, yb, z], [wb, yb, z], [wt, yt, z], [-wt, yt, z]]), glass, [0, 0, 0], true, true, false);
  mb.addFilletBox(0, 1.46, 0.20, 1.34, 0.06, 1.38, 0.025, cabCol);
  addCabinInteriorHint(mb, 0.82, -0.30, 0.74, C.neonGold);

  // Glowing rooftop TAXI lantern + cyber roof rails + cyan "VACANT" visor beacon
  mb.addFilletBox(0, 1.52, -0.06, 0.72, 0.06, 0.30, 0.02, trim);
  mb.addFilletBox(0, 1.62, -0.06, 0.64, 0.16, 0.22, 0.04, C.amber, [1.85, 1.24, .32]);
  mb.addBox(0, 1.62, -0.175, 0.52, 0.08, 0.02, C.obsidian);
  for (const sx of [-0.56, 0.56]) {
    mb.addTube([sx, 1.52, 0.24], [sx, 1.52, 0.86], 0.026, 0.026, 6, chrome);
    mb.addTube([sx, 1.48, 0.30], [sx, 1.53, 0.30], 0.024, 0.024, 5, trim);
    mb.addTube([sx, 1.48, 0.82], [sx, 1.53, 0.82], 0.024, 0.024, 5, trim);
  }
  mb.addBox(0.32, 1.32, -0.58, 0.26, 0.07, 0.05, C.cyan, [.38, 1.45, 1.65]); // Vacant indicator
  // Headlights, yellow fog projectors, & rear brake bar
  mb.addFilletBox(0, 0.50, -2.21, 0.98, 0.24, 0.08, 0.025, C.obsidian);
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 0.65, 0.66, -2.16, 0.38, 0.13, 0.10, 0.02, C.warmEmit, [1.90, 1.72, 1.38]);
    mb.addTube([sx * 0.62, 0.38, -2.18], [sx * 0.62, 0.38, -2.24], 0.08, 0.08, 8, C.amber, [1.75, 1.15, .22]);
    mb.addTube([sx * 0.54, 0.28, 2.16], [sx * 0.54, 0.28, 2.29], 0.05, 0.055, 7, chrome);
  }
  mb.addFilletBox(0, 0.72, 2.22, 1.56, 0.12, 0.07, 0.02, C.crimson, [1.90, .18, .16]);
  return mb.build();
}

// 3. MOTO: Gale RZ-9 Aggressive Cyber-Superbike (NO wheels baked in! Wheels at z = -0.96, +0.92)
function motoChassisMesh() {
  const mb = new MB();
  const fairing = [.95, .96, .99], carbon = C.carbon, titanium = C.titanium, gold = C.gold;
  const trellisEmit = [.22, .75, 1.05];
  // Inverted anodized gold front forks (spanning front axle z=-0.92, y=0.34 up to triple clamp)
  for (const sx of [-0.115, 0.115]) {
    mb.addTube([sx, 0.34, -0.92], [sx * 0.92, 0.96, -0.56], 0.032, 0.038, 8, gold);
    mb.addTube([sx, 0.34, -0.92], [sx * 1.02, 0.56, -0.78], 0.025, 0.027, 6, C.chrome);
  }
  // Front aero fender hugging wheel radius 0.34
  mb.addSweptTube([
    [0, 0.68, -1.12], [0, 0.73, -0.92], [0, 0.67, -0.70]
  ], 0.065, 0.055, 6, carbon);
  // Triple-clamp, clip-on handlebars, grips & glowing cyan HUD instrument cluster
  mb.addFilletBox(0, 0.96, -0.58, 0.30, 0.05, 0.12, 0.015, titanium);
  for (const sx of [-1, 1]) {
    mb.addTube([sx * 0.12, 0.96, -0.58], [sx * 0.38, 0.92, -0.46], 0.022, 0.020, 6, carbon);
    mb.addTube([sx * 0.34, 0.92, -0.48], [sx * 0.42, 0.91, -0.44], 0.026, 0.026, 6, C.obsidian);
  }
  mb.addFilletBox(0, 1.01, -0.66, 0.18, 0.09, 0.05, 0.015, C.cyan, C.neonCyan);

  // Sharp predator twin-eye aero front nose fairing + smoked bubble windscreen + aero winglets
  mb.addLoft([
    [[-0.08, 0.72, -1.14], [0.08, 0.72, -1.14], [0.07, 0.84, -1.10], [-0.07, 0.84, -1.10]],
    [[-0.22, 0.66, -0.82], [0.22, 0.66, -0.82], [0.20, 0.96, -0.82], [-0.20, 0.96, -0.82]],
    [[-0.26, 0.56, -0.42], [0.26, 0.56, -0.42], [0.22, 0.98, -0.42], [-0.22, 0.98, -0.42]]
  ], fairing, [0, 0, 0], true, true, false);
  // MotoGP downforce side winglets on fairing
  for (const sx of [-1, 1]) {
    mb.addBox(sx * 0.28, 0.78, -0.78, 0.16, 0.024, 0.22, carbon, [0, 0, 0], sx * 0.22);
    mb.addFilletBox(sx * 0.11, 0.80, -1.06, 0.13, 0.055, 0.08, 0.015, C.warmEmit, [1.95, 1.80, 1.48]);
    mb.addTube([sx * 0.04, 0.84, -1.10], [sx * 0.21, 0.88, -0.94], 0.016, 0.014, 5, C.cyan, C.neonCyan);
  }
  mb.addLoft([
    [[-0.14, 0.93, -0.90], [0.14, 0.93, -0.90], [0.12, 1.00, -0.88], [-0.12, 1.00, -0.88]],
    [[-0.17, 0.98, -0.58], [0.17, 0.98, -0.58], [0.13, 1.14, -0.56], [-0.13, 1.14, -0.56]]
  ], C.glass, [0, 0, 0], true, true, false);

  // Sculpted knee-grip fuel tank, exposed cyan tubular trellis frame, & V4 engine core
  mb.addLoft([
    [[-0.18, 0.84, -0.46], [0.18, 0.84, -0.46], [0.16, 1.02, -0.46], [-0.16, 1.02, -0.46]],
    [[-0.24, 0.82, -0.14], [0.24, 0.82, -0.14], [0.20, 1.06, -0.14], [-0.20, 1.06, -0.14]],
    [[-0.17, 0.78,  0.18], [0.17, 0.78,  0.18], [0.14, 0.90,  0.18], [-0.14, 0.90,  0.18]]
  ], fairing, [0, 0, 0], true, true, false);
  mb.addFilletBox(0, 0.56, -0.14, 0.34, 0.38, 0.56, 0.05, C.obsidian); // V4 engine block
  mb.addFilletBox(0, 0.54, -0.48, 0.32, 0.28, 0.08, 0.02, C.steel);    // Radiator
  // Glowing exposed tubular trellis frame & rear aluminum swingarm
  for (const sx of [-1, 1]) {
    mb.addSweptTube([[sx * 0.14, 0.90, -0.46], [sx * 0.21, 0.78, -0.10], [sx * 0.15, 0.62, 0.24]], 0.024, 0.022, 6, C.cyan, trellisEmit);
    mb.addSweptTube([[sx * 0.14, 0.72, -0.42], [sx * 0.20, 0.62, -0.06], [sx * 0.15, 0.62, 0.24]], 0.020, 0.020, 6, C.cyan, trellisEmit);
    mb.addTube([sx * 0.13, 0.44, 0.16], [sx * 0.145, 0.34, 0.88], 0.042, 0.032, 6, titanium); // Rear swingarm
  }
  // Rear coilover shock + stepped racing saddle + razor upswept tail fairing
  mb.addTube([0, 0.44, 0.42], [0, 0.76, 0.28], 0.044, 0.044, 8, gold);
  mb.addFilletBox(0, 0.78, 0.42, 0.30, 0.10, 0.48, 0.04, C.obsidian);
  mb.addLoft([
    [[-0.17, 0.78, 0.58], [0.17, 0.78, 0.58], [0.15, 0.88, 0.58], [-0.15, 0.88, 0.58]],
    [[-0.14, 0.86, 0.92], [0.14, 0.86, 0.92], [0.11, 0.98, 0.92], [-0.11, 0.98, 0.92]],
    [[-0.07, 0.92, 1.18], [0.07, 0.92, 1.18], [0.05, 0.98, 1.18], [-0.05, 0.98, 1.18]]
  ], fairing, [0, 0, 0], true, true, false);
  // Upswept burnt-titanium exhaust pipe + twin cyber tail-blades + cyan belly underglow
  mb.addSweptTube([
    [0.14, 0.34, -0.22], [0.22, 0.32, 0.18], [0.24, 0.48, 0.64], [0.23, 0.68, 1.02]
  ], 0.036, 0.060, 8, titanium);
  mb.addTorus(0.23, 0.68, 1.02, 0.052, 0.014, 10, 5, 'z', C.cyan, [.35, .95, 1.55]);
  mb.addFilletBox(0, 0.94, 1.18, 0.18, 0.045, 0.05, 0.015, C.crimson, C.neonRed);
  mb.addBox(0, 0.30, -0.06, 0.22, 0.035, 0.76, C.cyan, C.neonCyan);
  return mb.build();
}

// 4. SPORT: Novus ST-79 Widebody JDM Drift Coupe
function sportChassisMesh() {
  const mb = new MB();
  const body = [.95, .96, .98], carbon = C.carbon, glass = C.glass, titanium = C.titanium;
  // Muscular low-slung JDM coupe body loft
  const stations = [
    [-2.34, 0.84, 0.78, 0.18, 0.44, 0.56],
    [-1.96, 0.96, 0.92, 0.17, 0.54, 0.70],
    [-1.38, 0.82, 0.90, 0.54, 0.70, 0.80], // front wheel well cutout
    [-0.78, 1.00, 0.95, 0.18, 0.56, 0.84],
    [0.68,  1.02, 0.96, 0.18, 0.58, 0.88],
    [1.38,  0.84, 0.92, 0.56, 0.72, 0.92], // rear wheel well cutout
    [1.96,  0.98, 0.92, 0.24, 0.66, 0.92],
    [2.32,  0.88, 0.82, 0.28, 0.66, 0.88]
  ];
  mb.addLoft(stations.map(([z, wb, wt, yb, ym, yt]) => [
    [-wb * 0.96, yb, z], [wb * 0.96, yb, z], [wb, ym, z], [wt, yt, z],
    [wt * 0.68, yt + 0.03, z], [-wt * 0.68, yt + 0.03, z], [-wt, yt, z], [-wb, ym, z]
  ]), body, [0, 0, 0], true, true, false);

  // Vented carbon-fiber hood with recessed heat extractor louvers
  mb.addFilletBox(0, 0.79, -1.44, 1.12, 0.06, 1.24, 0.025, carbon);
  for (let k = 0; k < 4; k++) {
    mb.addBox(0, 0.825, -1.78 + k * 0.20, 0.72, 0.02, 0.07, C.obsidian);
  }
  // Aggressive front carbon splitter, dual side canards & open intercooler grille!
  mb.addFilletBox(0, 0.15, -2.14, 2.08, 0.05, 0.64, 0.02, carbon);
  mb.addFilletBox(0, 0.34, -2.31, 1.06, 0.24, 0.10, 0.02, C.obsidian);
  mb.addBox(0, 0.34, -2.28, 0.86, 0.16, 0.06, C.steel); // visible aluminum intercooler
  for (const sx of [-1, 1]) {
    // Riveted widebody rocket-bunny overfenders hugging z = -1.40 / +1.34
    addWheelArchFlare(mb, sx, -1.40, 0.37, 1.04, 0.095, body, 0.28);
    addWheelArchFlare(mb, sx,  1.34, 0.37, 1.06, 0.105, body, 0.28);
    // Front bumper aero canards
    mb.addBox(sx * 0.96, 0.32, -2.20, 0.22, 0.03, 0.24, carbon, [0, 0, 0], sx * 0.28);
    // Carbon side skirt blades + electric cyan underglow strips
    mb.addFilletBox(sx * 1.00, 0.17, 0.0, 0.14, 0.08, 1.84, 0.02, carbon);
    mb.addBox(sx * 0.96, 0.13, 0.0, 0.06, 0.03, 1.90, C.cyan, C.neonCyan);
    mb.addFilletBox(sx * 1.06, 0.92, -0.52, 0.16, 0.08, 0.12, 0.025, carbon);
  }

  // Low coupe glasshouse + rollcage hint inside cabin
  const cab = [
    [-0.92, 0.84, 0.74, 0.80, 0.88],
    [-0.22, 0.86, 0.68, 0.84, 1.28],
    [0.52,  0.86, 0.66, 0.86, 1.28],
    [1.60,  0.82, 0.64, 0.90, 0.96]
  ];
  mb.addLoft(cab.map(([z, wb, wt, yb, yt]) => [[-wb, yb, z], [wb, yb, z], [wt, yt, z], [-wt, yt, z]]), glass, [0, 0, 0], true, true, false);
  mb.addFilletBox(0, 1.30, 0.16, 1.28, 0.05, 1.14, 0.02, carbon);
  addCabinInteriorHint(mb, 0.72, -0.28, null, C.neonCyan);

  // Swan-neck carbon GT rear wing with sculpted uprights & endplates!
  mb.addFilletBox(0, 1.24, 2.22, 1.98, 0.048, 0.34, 0.015, carbon);
  for (const sx of [-1, 1]) {
    mb.addSweptTube([
      [sx * 0.44, 0.88, 2.02], [sx * 0.44, 1.18, 2.08], [sx * 0.44, 1.28, 2.18], [sx * 0.44, 1.25, 2.24]
    ], 0.030, 0.024, 6, carbon);
    mb.addFilletBox(sx * 1.00, 1.22, 2.22, 0.04, 0.28, 0.42, 0.01, carbon);
    mb.addBox(sx * 1.02, 1.22, 2.22, 0.018, 0.22, 0.30, C.cyan, [.32, 1.15, 1.55]);
  }
  // Rear carbon diffuser with 4 strakes + twin angled burnt-titanium drift exhausts
  mb.addFilletBox(0, 0.22, 2.24, 1.76, 0.16, 0.24, 0.02, carbon);
  for (const dx of [-0.52, -0.18, 0.18, 0.52]) mb.addBox(dx, 0.20, 2.34, 0.04, 0.18, 0.18, C.obsidian);
  for (const sx of [-1, 1]) {
    mb.addTube([sx * 0.68, 0.24, 2.12], [sx * 0.74, 0.28, 2.42], 0.062, 0.070, 8, titanium);
    mb.addTorus(sx * 0.74, 0.28, 2.42, 0.062, 0.014, 10, 5, 'z', C.cyan, [.42, .85, 1.85]); // burnt-blue tip
    // Recessed quad-LED cyber headlamps & quad JDM crimson tail-rings
    mb.addFilletBox(sx * 0.68, 0.58, -2.26, 0.42, 0.11, 0.12, 0.02, C.obsidian);
    mb.addSphere(sx * 0.58, 0.58, -2.31, 0.06, 0.05, 0.03, 7, 5, C.warmEmit, [1.95, 1.85, 1.58]);
    mb.addSphere(sx * 0.76, 0.58, -2.28, 0.06, 0.05, 0.03, 7, 5, C.cyan, [1.05, 1.75, 2.15]);
    mb.addTorus(sx * 0.54, 0.72, 2.32, 0.075, 0.022, 12, 5, 'z', C.crimson, C.neonRed);
    mb.addTorus(sx * 0.74, 0.72, 2.30, 0.068, 0.020, 12, 5, 'z', C.crimson, C.neonRed);
  }
  return mb.build();
}

// 5. SUPER: Regalia Phantom V12 Hypercar (Mid-Mounted Glowing V12 Engine Bay!)
function superChassisMesh() {
  const mb = new MB();
  const body = [.95, .96, .99], carbon = C.carbon, glass = C.glass, titanium = C.titanium;
  // Ultra-low Le Mans wedge coke-bottle loft (height ~1.14m!)
  const stations = [
    [-2.42, 0.78, 0.72, 0.14, 0.34, 0.44],
    [-1.96, 1.00, 0.94, 0.14, 0.46, 0.64],
    [-1.42, 0.82, 0.94, 0.54, 0.68, 0.76], // front wheel well cutout
    [-0.78, 0.96, 0.92, 0.15, 0.48, 0.78], // sculpted aero waist intake
    [0.58,  1.04, 0.98, 0.15, 0.52, 0.84],
    [1.40,  0.86, 0.96, 0.56, 0.72, 0.88], // rear wheel well cutout
    [1.98,  1.04, 0.98, 0.22, 0.62, 0.86],
    [2.40,  0.94, 0.88, 0.26, 0.64, 0.82]
  ];
  mb.addLoft(stations.map(([z, wb, wt, yb, ym, yt]) => [
    [-wb * 0.95, yb, z], [wb * 0.95, yb, z], [wb, ym, z], [wt, yt, z],
    [wt * 0.66, yt + 0.03, z], [-wt * 0.66, yt + 0.03, z], [-wt, yt, z], [-wb, ym, z]
  ]), body, [0, 0, 0], true, true, false);

  // Full carbon undertray splitter + side venturi tunnels + magenta neon underglow
  mb.addFilletBox(0, 0.14, 0.0, 2.04, 0.05, 4.74, 0.02, carbon);
  for (const sx of [-1, 1]) {
    addWheelArchFlare(mb, sx, -1.44, 0.38, 1.06, 0.088, body, 0.28);
    addWheelArchFlare(mb, sx,  1.38, 0.38, 1.08, 0.095, body, 0.28);
    mb.addFilletBox(sx * 0.98, 0.42, 0.12, 0.14, 0.32, 0.96, 0.03, C.obsidian); // side air intake scoop
    mb.addBox(sx * 0.95, 0.11, 0.0, 0.07, 0.03, 2.55, C.magenta, C.neonPink);
    // Active split rear aero fins
    mb.addFilletBox(sx * 0.74, 0.96, 2.26, 0.54, 0.042, 0.32, 0.015, carbon, [0, 0, 0], sx * -0.08);
    mb.addTube([sx * 0.56, 0.82, 2.16], [sx * 0.62, 0.96, 2.24], 0.028, 0.022, 6, carbon);
  }

  // Teardrop fighter-jet glass canopy + roof scoop
  const cab = [
    [-1.12, 0.72, 0.62, 0.68, 0.76],
    [-0.36, 0.78, 0.56, 0.72, 1.15],
    [0.34,  0.76, 0.52, 0.74, 1.14],
    [1.06,  0.64, 0.44, 0.78, 0.96]
  ];
  mb.addLoft(cab.map(([z, wb, wt, yb, yt]) => [[-wb, yb, z], [wb, yb, z], [wt, yt, z], [-wt, yt, z]]), glass, [0, 0, 0], true, true, false);
  mb.addFilletBox(0, 1.16, 0.18, 0.28, 0.09, 0.66, 0.03, carbon); // roof intake scoop
  addCabinInteriorHint(mb, 0.64, -0.40, null, C.neonPink);

  // Mid-mounted glowing V12 plasma engine bay visible beneath louvered carbon spine!
  mb.addFilletBox(0, 0.78, 1.38, 0.74, 0.14, 1.18, 0.03, C.obsidian);
  mb.addBox(0, 0.85, 1.38, 0.56, 0.08, 0.98, C.violet, [1.15, .42, 1.85]);
  for (const sx of [-0.18, 0.18]) {
    for (let cyl = 0; cyl < 6; cyl++) {
      mb.addCylinder(sx, 0.86, 0.96 + cyl * 0.165, 0.042, 0.050, 0.08, 7, titanium);
    }
  }
  for (let l = 0; l < 5; l++) {
    mb.addBox(0, 0.95 - l * 0.015, 0.94 + l * 0.20, 0.72, 0.022, 0.07, carbon);
  }
  mb.addFilletBox(0, 1.04, 1.48, 0.04, 0.22, 1.12, 0.012, carbon); // Le Mans dorsal fin

  // Y-shaped cyber laser headlights, full-width laser-blade tailbar & triple center exhaust
  for (const sx of [-1, 1]) {
    mb.addTube([sx * 0.48, 0.44, -2.38], [sx * 0.92, 0.54, -2.06], 0.030, 0.024, 6, C.warmEmit, [2.05, 1.85, 1.55]);
    mb.addTube([sx * 0.70, 0.49, -2.24], [sx * 0.92, 0.40, -2.12], 0.024, 0.020, 5, C.cyan, C.neonCyan);
  }
  mb.addFilletBox(0, 0.70, 2.40, 1.94, 0.052, 0.06, 0.015, C.crimson, [2.25, .16, .34]);
  for (const ex of [-0.16, 0, 0.16]) {
    mb.addTube([ex, 0.44, 2.24], [ex, 0.44, 2.46], 0.056, 0.064, 6, titanium, [.72, .24, 1.05]);
  }
  return mb.build();
}

// 6. OFFROAD: TerraX Titan 4x4 Lifted Armored Tactical SUV (wheelR = 0.44, z = +-1.46)
function offroadChassisMesh() {
  const mb = new MB();
  const body = [.92, .94, .96], armor = C.carbon, glass = C.glass, steel = C.titanium;
  // High-clearance armored chassis frame & bash skid plate
  mb.addFilletBox(0, 0.46, 0.0, 1.72, 0.20, 4.46, 0.04, C.obsidian);
  mb.addFilletBox(0, 0.36, -2.06, 1.38, 0.12, 0.56, 0.03, steel); // front bash plate
  // Muscular boxy tactical SUV body above lifted wheel wells (y = 0.56..1.30)
  mb.addFilletBox(0, 0.94, -1.58, 1.96, 0.62, 1.52, 0.09, body);  // front armored hood clip
  mb.addFilletBox(0, 0.94, 0.06,  2.02, 0.68, 1.86, 0.07, body);  // armored doors
  mb.addFilletBox(0, 0.96, 1.62,  1.96, 0.66, 1.46, 0.09, body);  // rear armored cargo bay
  // Tall boxy armored greenhouse cabin + interior
  mb.addFrustum(0, 1.26, 0.32, 1.86, 2.94, 1.66, 2.52, 0.72, glass);
  mb.addFilletBox(0, 2.00, 0.34, 1.72, 0.08, 2.60, 0.03, body);
  // Thick armored A/B/C/D pillars framing the glass
  for (const sx of [-0.88, 0.88]) {
    mb.addTube([sx, 1.28, -1.04], [sx * 0.90, 1.98, -0.86], 0.055, 0.050, 6, body);
    mb.addTube([sx, 1.28, 0.14],  [sx * 0.90, 1.98, 0.14],  0.055, 0.050, 6, body);
    mb.addTube([sx, 1.28, 1.64],  [sx * 0.90, 1.98, 1.56],  0.075, 0.070, 6, body);
  }
  addCabinInteriorHint(mb, 1.18, -0.44, 0.72, C.neonGold);

  // Muscular trapezoidal fender flares (hugging wheelR = 0.48 at z = -1.46 / +1.42) + rock sliders
  for (const sx of [-1, 1]) {
    addWheelArchFlare(mb, sx, -1.46, 0.48, 1.12, 0.11, armor, 0.32);
    addWheelArchFlare(mb, sx,  1.42, 0.48, 1.12, 0.11, armor, 0.32);
    mb.addFilletBox(sx * 1.04, 0.44, 0.0, 0.16, 0.10, 1.78, 0.03, armor); // side rock-slider step
    mb.addFilletBox(sx * 1.06, 1.38, -0.78, 0.18, 0.14, 0.12, 0.03, armor); // rugged mirrors
  }
  // Right A-pillar tactical air snorkel
  mb.addSweptTube([
    [0.98, 1.18, -1.24], [0.96, 1.34, -0.96], [0.88, 1.96, -0.82], [0.88, 2.08, -0.78]
  ], 0.055, 0.050, 7, armor);

  // Heavy tubular steel bullbar + cable winch drum + amber trail fog pods
  for (const sx of [-0.52, 0.52]) {
    mb.addSweptTube([[sx, 0.54, -2.44], [sx, 1.06, -2.48], [sx * 0.92, 1.14, -2.32]], 0.044, 0.040, 7, armor);
    mb.addTube([sx * 0.32, 0.96, -2.42], [sx * 0.32, 0.96, -2.52], 0.09, 0.09, 8, C.amber, [1.85, 1.22, .28]);
  }
  mb.addTube([-0.88, 0.64, -2.46], [0.88, 0.64, -2.46], 0.048, 0.048, 8, armor);
  mb.addTube([-0.54, 1.04, -2.48], [0.54, 1.04, -2.48], 0.038, 0.038, 7, armor);
  mb.addTube([-0.22, 0.72, -2.44], [0.22, 0.72, -2.44], 0.085, 0.085, 10, steel); // winch drum

  // Expedition roof rack + 4 blazing LED floodlights!
  for (const sx of [-0.74, 0.74]) {
    mb.addTube([sx, 2.12, -0.78], [sx, 2.12, 1.52], 0.032, 0.032, 6, armor);
    for (const rz of [-0.66, 0.38, 1.42]) mb.addTube([sx, 2.02, rz], [sx, 2.12, rz], 0.026, 0.026, 5, armor);
  }
  for (const rz of [-0.76, 0.38, 1.50]) mb.addTube([-0.74, 2.12, rz], [0.74, 2.12, rz], 0.028, 0.028, 6, armor);
  for (const lx of [-0.52, -0.18, 0.18, 0.52]) {
    mb.addFilletBox(lx, 2.14, -0.84, 0.20, 0.12, 0.12, 0.025, armor);
    mb.addBox(lx, 2.14, -0.905, 0.16, 0.08, 0.02, C.warmEmit, [2.15, 2.02, 1.72]);
  }

  // Rear tailgate-mounted spare off-road wheel + high-mount vertical crimson taillights
  mb.addTube([0, 1.14, 2.34], [0, 1.14, 2.64], 0.40, 0.40, 16, [.035, .038, .046]);
  mb.addTorus(0, 1.14, 2.62, 0.25, 0.036, 14, 5, 'z', steel);
  mb.addSphere(0, 1.14, 2.62, 0.12, 0.12, 0.06, 8, 5, armor);
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 0.72, 0.98, -2.35, 0.34, 0.16, 0.10, 0.02, C.warmEmit, [1.95, 1.80, 1.48]);
    mb.addFilletBox(sx * 0.86, 1.12, 2.35, 0.16, 0.44, 0.08, 0.02, C.crimson, C.neonRed);
  }
  return mb.build();
}

// 7. POLICE: Metro Interceptor Pursuit Muscle Sedan (Black/White + V-Lightbar + Push-Bar)
function policeChassisMesh() {
  const mb = new MB();
  const black = [.075, .088, .125], white = [.95, .97, 1.0], glass = C.glass, steel = C.titanium;
  // Muscular two-tone pursuit body: obsidian black front/rear clips, stark pearl-white doors!
  mb.addFilletBox(0, 0.62, -1.56, 1.88, 0.56, 1.48, 0.11, black);
  mb.addFilletBox(0, 0.64,  0.04, 1.92, 0.58, 1.78, 0.08, white);
  mb.addFilletBox(0, 0.66,  1.60, 1.88, 0.56, 1.40, 0.11, black);
  mb.addFilletBox(0, 0.24,  0.00, 1.84, 0.12, 4.38, 0.03, black);
  for (const sx of [-1, 1]) {
    addWheelArchFlare(mb, sx, -1.38, 0.37, 0.98, 0.08, black);
    addWheelArchFlare(mb, sx,  1.34, 0.37, 0.98, 0.08, black);
    mb.addFilletBox(sx * 1.02, 0.96, -0.52, 0.15, 0.09, 0.11, 0.025, black);
  }

  // Aggressive muscle cabin + white pursuit roof + interior
  const cab = [
    [-0.90, 0.82, 0.72, 0.86, 0.94],
    [-0.26, 0.84, 0.68, 0.88, 1.40],
    [0.58,  0.84, 0.66, 0.89, 1.41],
    [1.54,  0.80, 0.66, 0.90, 0.96]
  ];
  mb.addLoft(cab.map(([z, wb, wt, yb, yt]) => [[-wb, yb, z], [wb, yb, z], [wt, yt, z], [-wt, yt, z]]), glass, [0, 0, 0], true, true, false);
  mb.addFilletBox(0, 1.42, 0.22, 1.32, 0.06, 1.36, 0.025, white);
  addCabinInteriorHint(mb, 0.80, -0.30, 0.70, C.neonCyan);

  // Reinforced steel ramming push-bar + twin grille red/blue strobes
  for (const sx of [-0.46, 0.46]) {
    mb.addSweptTube([[sx, 0.24, -2.38], [sx, 0.82, -2.36], [sx, 0.84, -2.22]], 0.042, 0.040, 7, C.dark);
  }
  mb.addTube([-0.54, 0.70, -2.39], [0.54, 0.70, -2.39], 0.036, 0.036, 7, C.dark);
  mb.addTube([-0.54, 0.42, -2.39], [0.54, 0.42, -2.39], 0.036, 0.036, 7, C.dark);
  mb.addBox(-0.24, 0.56, -2.34, 0.16, 0.06, 0.04, C.crimson, [2.1, .16, .20]);
  mb.addBox( 0.24, 0.56, -2.34, 0.16, 0.06, 0.04, C.cyan, [.20, .85, 2.35]);

  // Driver-side A-pillar pursuit spotlight + dual trunk whip antennas
  mb.addTube([-0.82, 1.04, -0.68], [-0.94, 1.12, -0.74], 0.022, 0.022, 6, C.dark);
  mb.addSphere(-0.96, 1.12, -0.76, 0.075, 0.075, 0.065, 8, 6, C.dark);
  mb.addSphere(-0.96, 1.12, -0.82, 0.058, 0.058, 0.025, 8, 5, C.warmEmit, [2.05, 1.95, 1.75]);
  for (const sx of [-0.62, 0.62]) mb.addTube([sx, 0.94, 1.96], [sx * 1.04, 1.72, 2.08], 0.014, 0.008, 5, steel);

  // Iconic holographic V-shaped Red/Blue Police Lightbar on roof!
  mb.addFilletBox(0, 1.48, 0.18, 1.24, 0.045, 0.28, 0.015, C.dark);
  mb.addFilletBox(-0.36, 1.54, 0.18, 0.50, 0.095, 0.22, 0.028, [1.0, .12, .16], [2.45, .18, .22], -0.14);
  mb.addFilletBox( 0.36, 1.54, 0.18, 0.50, 0.095, 0.22, 0.028, [.14, .52, 1.0], [.22, .95, 2.55],  0.14);
  mb.addFilletBox( 0.00, 1.55, 0.14, 0.18, 0.10,  0.22, 0.025, C.white, [1.85, 1.85, 2.05]);

  // Headlights, rear pursuit spoiler & crimson tailbar
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 0.68, 0.64, -2.28, 0.38, 0.12, 0.10, 0.02, C.warmEmit, [1.95, 1.85, 1.65]);
    mb.addTube([sx * 0.58, 0.28, 2.20], [sx * 0.58, 0.28, 2.34], 0.055, 0.060, 8, steel);
  }
  mb.addFilletBox(0, 0.74, 2.29, 1.68, 0.11, 0.07, 0.02, C.crimson, C.neonRed);
  mb.addFilletBox(0, 1.02, 2.18, 1.64, 0.04, 0.22, 0.015, black);
  return mb.build();
}

// 8. 5-STAR STEALTH TACTICAL POLICE HELICOPTER (Nose = -Z, Tail = +Z, Ground = 0)
function helicopterMesh() {
  const mb = new MB();
  const hull = [.10, .12, .17], panel = [.18, .21, .28], white = [.92, .95, .98], glass = C.glassCyan, steel = C.titanium;
  // Faceted stealth angular fuselage loft
  const fuse = [
    [-3.65, 0.36, 0.24, 1.12, 1.38],
    [-2.45, 0.86, 0.68, 0.96, 2.12],
    [-0.95, 1.08, 0.92, 0.90, 2.42],
    [0.95,  1.06, 0.86, 0.94, 2.40],
    [2.35,  0.64, 0.44, 1.24, 2.12]
  ];
  mb.addLoft(fuse.map(([z, wb, wt, yb, yt]) => [
    [-wb * 0.82, yb, z], [wb * 0.82, yb, z], [wb, (yb + yt) * 0.5, z],
    [wt, yt, z], [-wt, yt, z], [-wb, (yb + yt) * 0.5, z]
  ]), hull, [0, 0, 0], true, true, true);

  // High-contrast police white tactical door stripes & faceted cockpit canopy
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 1.06, 1.56, -0.10, 0.08, 0.56, 1.72, 0.02, white);
    // Stubby tactical sensor winglets with red/blue pursuit strobes
    mb.addBox(sx * 1.62, 1.54, 0.18, 1.32, 0.14, 0.54, panel, [0, 0, 0], sx * -0.14);
    mb.addSphere(sx * 2.26, 1.54, 0.18, 0.10, 0.08, 0.14, 8, 6, sx < 0 ? C.crimson : C.cyan, sx < 0 ? [2.3, .2, .24] : [.24, .95, 2.45]);
  }
  // Multi-faceted tinted cockpit canopy glass with subtle cyan HUD interior glow
  mb.addLoft([
    [[-0.36, 1.32, -3.45], [0.36, 1.32, -3.45], [0.28, 1.52, -3.28], [-0.28, 1.52, -3.28]],
    [[-0.86, 1.40, -2.20], [0.86, 1.40, -2.20], [0.68, 2.16, -2.08], [-0.68, 2.16, -2.08]],
    [[-0.96, 1.46, -1.05], [0.96, 1.46, -1.05], [0.76, 2.38, -1.05], [-0.76, 2.38, -1.05]]
  ], glass, [.06, .18, .26], true, true, true);

  // Twin heavy tubular landing skids & angled shock struts (touching y = 0)
  for (const sx of [-1.18, 1.18]) {
    mb.addSweptTube([
      [sx, 0.24, -2.35], [sx, 0.09, -1.95], [sx, 0.09, 1.75], [sx, 0.14, 2.05]
    ], 0.075, 0.075, 8, steel);
    mb.addTube([sx, 0.10, -1.10], [sx * 0.72, 1.04, -0.96], 0.06, 0.06, 7, panel);
    mb.addTube([sx, 0.10,  0.96], [sx * 0.72, 1.04,  0.86], 0.06, 0.06, 7, panel);
  }

  // Swept stealth tail boom + shrouded fenestron tail rotor + twin angled tail stabilizers
  mb.addLoft([
    [[-0.44, 1.38, 2.15], [0.44, 1.38, 2.15], [0.32, 2.04, 2.15], [-0.32, 2.04, 2.15]],
    [[-0.22, 1.62, 5.45], [0.22, 1.62, 5.45], [0.16, 2.04, 5.45], [-0.16, 2.04, 5.45]]
  ], hull, [0, 0, 0], true, true, true);
  mb.addFilletBox(0, 2.28, 5.65, 0.24, 1.48, 0.96, 0.05, panel); // Vertical tail fin
  mb.addTorus(0, 1.98, 5.62, 0.42, 0.08, 16, 6, 'x', hull);     // Fenestron shroud
  mb.addTorus(0, 1.98, 5.62, 0.32, 0.03, 14, 5, 'x', C.cyan, C.neonCyan); // Fenestron glow ring
  mb.addBox(0, 1.80, 4.75, 2.18, 0.09, 0.46, panel);            // Horizontal stabilizer
  mb.addSphere(0, 3.04, 5.82, 0.10, 0.10, 0.10, 8, 6, C.crimson, C.neonRed);

  // Twin horizontal turbine engine cowlings + rotor mast hub (main & tail rotors rendered separately for live spin)
  for (const sx of [-0.46, 0.46]) {
    mb.addTube([sx, 2.38, -0.45], [sx, 2.38, 1.35], 0.24, 0.19, 10, panel);
    mb.addTorus(sx, 2.38, 1.35, 0.16, 0.03, 10, 5, 'z', C.obsidian);
  }
  mb.addCylinder(0, 2.38, -0.15, 0.30, 0.22, 0.62, 12, steel);
  mb.addSphere(0, 3.02, -0.15, 0.34, 0.16, 0.34, 12, 8, hull);

  // Chin-mounted gimballed belly searchlight turret with intense blazing white-cyan lens!
  mb.addCylinder(0, 0.66, -2.55, 0.22, 0.26, 0.32, 10, panel);
  mb.addSphere(0, 0.60, -2.55, 0.26, 0.24, 0.26, 12, 8, C.obsidian);
  mb.addSphere(0, 0.44, -2.64, 0.19, 0.15, 0.19, 10, 6, C.white, [2.45, 2.55, 2.65]);
  mb.addTorus(0, 0.50, -2.61, 0.21, 0.028, 12, 5, 'y', C.cyan, C.neonCyan);
  return mb.build();
}

// 8b. DECOUPLED SPINNING MAIN ROTOR (Origin (0,0,0), mounted at (0, 3.04, -0.15), rotated via m4RY)
function helicopterMainRotorMesh() {
  const mb = new MB();
  const hubCol = C.titanium, linkCol = [.22, .26, .34], bladeCol = C.carbon;
  // Central titanium rotor head, swashplate collar & pitch-control links
  mb.addCylinder(0, -0.06, 0, 0.22, 0.26, 0.14, 12, hubCol);
  mb.addSphere(0, 0.06, 0, 0.26, 0.12, 0.26, 12, 8, linkCol);
  mb.addTorus(0, 0.01, 0, 0.32, 0.035, 14, 6, 'y', hubCol);
  const bladeLen = 4.65;
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * TAU;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const rx = -sn, rz = cs;
    // Pitch link arm & blade root grip
    mb.addTube([cs * 0.20, -0.05, sn * 0.20], [cs * 0.42, 0.02, sn * 0.42], 0.028, 0.024, 6, hubCol);
    mb.addOrientedBox(
      [cs * 0.48, 0.0, sn * 0.48],
      [cs, 0, sn], [0, 1, 0], [rx, 0, rz],
      0.26, 0.042, 0.11, linkCol
    );
    // Wide swept carbon main rotor blade
    mb.addOrientedBox(
      [cs * (0.35 + (bladeLen - 0.35) * 0.5), 0.0, sn * (0.35 + (bladeLen - 0.35) * 0.5)],
      [cs, 0, sn], [0, 1, 0], [rx, 0, rz],
      (bladeLen - 0.35) * 0.5, 0.026, 0.185, bladeCol
    );
    // Swept blade tip cap & glowing cyan strobe
    mb.addSphere(cs * (bladeLen - 0.16), 0.01, sn * (bladeLen - 0.16), 0.095, 0.042, 0.095, 6, 5, C.cyan, C.neonCyan);
    // Subtle outer motion-arc ring segment trailing each blade tip
    const arcR = bladeLen - 0.08;
    const a1 = ang - 0.42, a2 = ang - 0.22, a3 = ang - 0.04;
    mb.addSweptTube([
      [Math.cos(a1) * arcR, 0.0, Math.sin(a1) * arcR],
      [Math.cos(a2) * arcR, 0.0, Math.sin(a2) * arcR],
      [Math.cos(a3) * arcR, 0.0, Math.sin(a3) * arcR]
    ], 0.012, 0.028, 5, C.cyan, [.22, .82, 1.15]);
  }
  return mb.build();
}

// 8c. DECOUPLED SPINNING FENESTRON TAIL ROTOR (Origin (0,0,0), mounted at (0, 1.98, 5.62), rotated via m4RX)
function helicopterTailRotorMesh() {
  const mb = new MB();
  const radius = 0.34;
  // Central fenestron hub cap
  mb.addCylinder(0, -0.05, 0, 0.075, 0.075, 0.10, 10, C.titanium);
  mb.addSphere(0, 0, 0, 0.095, 0.095, 0.095, 8, 6, C.cyan, C.neonCyan);
  // 4 fenestron fan blades arranged in the YZ plane (rotates around X axis)
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * TAU;
    const cy = Math.cos(ang), sz = Math.sin(ang);
    const ty = -sz, tz = cy;
    mb.addOrientedBox(
      [0, cy * radius * 0.52, sz * radius * 0.52],
      [0, cy, sz], [1, 0, 0], [0, ty, tz],
      radius * 0.46, 0.018, 0.052, C.carbon
    );
    mb.addSphere(0, cy * (radius - 0.02), sz * (radius - 0.02), 0.022, 0.026, 0.026, 5, 4, C.cyan, C.neonCyan);
  }
  return mb.build();
}

/* ==========================================================================
   11-PART ARTICULATED 3D ANIME ESPER CHARACTER RIGS + HELD 3D WEAPONS
   Joint pivot contract (SWARM_PLAN.md 3.3):
     torso    : origin (0,0,0) at waist/hips (~0.92m above ground), y = -0.22..+0.56
     head     : origin (0,0,0) at neck pivot, y = 0..+0.35, faces -Z
     thigh    : origin (0,0,0) at hip socket, hangs down -Y to knee at y = -0.44
     calf     : origin (0,0,0) at knee joint, hangs down -Y to boot sole at y = -0.48
     upperArm : origin (0,0,0) at shoulder socket, hangs down -Y to elbow at y = -0.30
     foreArm  : origin (0,0,0) at elbow joint, hangs down -Y to hand grip at y = -0.28
     weapon   : origin (0,0,0) at hand grip, extends along -Z / +Y
     acc      : attached to torso origin (0,0,0)
   ========================================================================== */

// Shared high-craftsmanship anime head base (sculpted jaw, neck, expressive eyes on -Z)
function addAnimeHeadBase(mb, skinCol, irisCol, irisEmit, browCol) {
  // Slender neck + smooth sculpted anime face/cranium
  mb.addCylinder(0, -0.02, 0.0, 0.056, 0.052, 0.11, 10, skinCol);
  mb.addSphere(0, 0.185, -0.008, 0.138, 0.158, 0.144, 16, 12, skinCol);
  // Gently tapered anime chin & nose bridge hint
  mb.addSphere(0, 0.088, -0.052, 0.074, 0.068, 0.084, 12, 8, skinCol);
  mb.addSphere(0, 0.152, -0.148, 0.014, 0.020, 0.016, 6, 5, skinCol);
  // Vivid layered anime eyes on -Z face (sclera + glowing iris + dark pupil + white highlight + lashes)
  for (const sx of [-1, 1]) {
    const ex = sx * 0.050;
    mb.addSphere(ex, 0.172, -0.136, 0.028, 0.024, 0.014, 8, 6, [.98, .97, .99]);
    mb.addSphere(ex, 0.171, -0.144, 0.020, 0.021, 0.011, 8, 6, irisCol, irisEmit);
    mb.addSphere(ex, 0.170, -0.150, 0.009, 0.011, 0.006, 6, 4, [.05, .06, .10]);
    mb.addSphere(ex + sx * 0.008, 0.180, -0.151, 0.007, 0.007, 0.005, 5, 4, C.white, [1.4, 1.4, 1.4]);
    // Crisp dark upper eyelash & expressive eyebrow arc
    mb.addSweptTube([
      [ex - sx * 0.028, 0.190, -0.138], [ex, 0.197, -0.145], [ex + sx * 0.030, 0.189, -0.136]
    ], 0.006, 0.005, 5, C.obsidian);
    mb.addSweptTube([
      [ex - sx * 0.024, 0.214, -0.134], [ex + sx * 0.024, 0.218, -0.132]
    ], 0.005, 0.004, 4, browCol);
  }
}

function buildHeroRigMeshes(heroId) {
  const id = (heroId === 'rin' || heroId === 'che') ? heroId : 'zero';
  const ring = (y, rx, rz, zOff = 0.01, pleat = 0) => {
    const r = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const f = 1 + pleat * Math.cos(a * 6);
      r.push([Math.cos(a) * rx * f, y, zOff - Math.sin(a) * rz * f]);
    }
    return r;
  };

  if (id === 'zero') {
    const coat = [.15, .215, .39], coatDark = [.085, .13, .25], amber = [.98, .60, .30], amberE = [.68, .30, .10];
    const cream = [.94, .89, .78], leather = [.26, .18, .12], hair = [.085, .098, .165];
    const torso = new MB();
    // Tailored layered NTE trenchcoat (waist y = 0, coat hem y = -0.24 up to shoulders y = +0.54)
    torso.addLoft([
      ring(-0.24, 0.30, 0.21, 0.025, 0.06),
      ring(-0.04, 0.25, 0.17, 0.020, 0.03),
      ring(0.14,  0.20, 0.145, 0.015, 0.01),
      ring(0.34,  0.24, 0.165, 0.015, 0.01),
      ring(0.54,  0.27, 0.160, 0.012, 0.0)
    ], coat, [0, 0, 0], true, true, false);
    // Luminous amber embroidered coat hem & waist belt with brass buckle
    torso.addLoft([ring(-0.245, 0.31, 0.22, 0.025, 0.055), ring(-0.20, 0.30, 0.212, 0.025, 0.05)], amber, amberE, true, true, false);
    torso.addLoft([ring(0.10, 0.215, 0.155, 0.015), ring(0.17, 0.215, 0.155, 0.015)], leather, [0, 0, 0], true, true, false);
    torso.addBevelBox(0, 0.135, -0.148, 0.09, 0.08, 0.035, 0.012, C.gold);
    // Cream knit turtleneck, glowing amber front placket, layered shoulder capelet & thick amber scarf collar
    torso.addBevelBox(0, 0.34, -0.135, 0.17, 0.38, 0.05, 0.015, cream);
    torso.addBox(0.01, 0.34, -0.162, 0.022, 0.36, 0.015, amber, amberE);
    torso.addLoft([ring(0.42, 0.30, 0.185, 0.018, 0.02), ring(0.55, 0.25, 0.155, 0.012, 0.0)], coatDark, [0, 0, 0], true, true, false);
    torso.addTorus(0, 0.55, 0.01, 0.155, 0.055, 16, 7, 'y', amber, amberE);
    torso.addTube([-0.20, 0.52, 0.14], [0.24, 0.08, 0.13], 0.024, 0.024, 6, leather); // diagonal satchel strap

    const head = new MB();
    addAnimeHeadBase(head, C.skinWarm, [.98, .66, .24], [.95, .52, .14], hair);
    // Layered swept dark-navy anime hair + dynamic locks + cyan ear-comm!
    head.addSphere(0, 0.24, 0.024, 0.158, 0.148, 0.166, 14, 10, hair);
    head.addSphere(0, 0.15, 0.086, 0.140, 0.110, 0.106, 12, 8, hair);
    const locks = [
      [[-0.12, 0.26, -0.02], [-0.15, 0.16, -0.05], [-0.13, 0.05, -0.02]],
      [[0.12, 0.26, -0.02],  [0.15, 0.16, -0.05],  [0.13, 0.05, -0.02]],
      [[-0.08, 0.28, -0.09], [-0.10, 0.22, -0.145], [-0.07, 0.15, -0.155]],
      [[0.02, 0.30, -0.09],  [0.05, 0.23, -0.152],  [0.09, 0.16, -0.148]],
      [[-0.08, 0.24, 0.10],  [-0.12, 0.12, 0.17],   [-0.10, 0.02, 0.18]],
      [[0.08, 0.24, 0.10],   [0.12, 0.12, 0.17],    [0.10, 0.02, 0.18]],
      [[0.0, 0.26, 0.12],    [0.0, 0.14, 0.20],     [0.01, 0.02, 0.21]],
      [[0.0, 0.34, 0.02],    [-0.04, 0.42, 0.04],   [-0.11, 0.40, 0.08]] // iconic anime ahoge
    ];
    for (const pts of locks) head.addSweptTube(pts, 0.044, 0.012, 6, hair);
    // Glowing cyan cyber acoustic ear-comm on right ear
    head.addTube([0.132, 0.168, -0.01], [0.156, 0.168, -0.01], 0.032, 0.030, 8, C.carbon);
    head.addTorus(0.155, 0.168, -0.01, 0.026, 0.008, 10, 4, 'x', C.cyan, C.neonCyan);
    head.addSweptTube([[0.152, 0.16, -0.02], [0.13, 0.12, -0.11], [0.07, 0.11, -0.15]], 0.007, 0.005, 5, C.carbon);

    const thigh = new MB();
    thigh.addLathe(0, -0.44, 0, [[0.078, 0.0], [0.090, 0.22], [0.104, 0.44]], 10, [.12, .15, .24]);
    thigh.addTorus(0, -0.41, 0, 0.084, 0.016, 10, 5, 'y', leather);

    const calf = new MB();
    calf.addLathe(0, -0.38, 0, [[0.074, 0.0], [0.080, 0.20], [0.084, 0.38]], 10, [.11, .14, .22]);
    calf.addLathe(0, -0.44, -0.01, [[0.082, 0.0], [0.078, 0.07], [0.082, 0.12]], 10, leather);
    calf.addFilletBox(0, -0.43, -0.05, 0.165, 0.10, 0.28, 0.028, C.obsidian);
    calf.addBox(0, -0.468, -0.05, 0.172, 0.024, 0.295, C.cyan, [.26, .95, 1.35]); // gravity-boot magnetic sole!

    const upperArm = new MB();
    upperArm.addSphere(0, -0.01, 0, 0.086, 0.084, 0.088, 10, 7, coat);
    upperArm.addLathe(0, -0.30, 0, [[0.068, 0.0], [0.076, 0.16], [0.084, 0.30]], 10, coat);

    const foreArm = new MB();
    foreArm.addLathe(0, -0.24, 0, [[0.056, 0.0], [0.064, 0.14], [0.070, 0.24]], 10, coat);
    foreArm.addTorus(0, -0.21, 0, 0.060, 0.014, 10, 5, 'y', amber, amberE);
    foreArm.addSphere(0, -0.27, -0.01, 0.048, 0.058, 0.052, 8, 6, C.obsidian); // fingerless tactical glove

    // Signature 3D Weapon: CHRONO-CASTER Cyber-Revolver (origin at hand grip, fires along -Z!)
    const weapon = new MB();
    weapon.addFilletBox(0, -0.04, 0.04, 0.044, 0.14, 0.068, 0.012, leather); // ergonomic grip
    weapon.addFilletBox(0, 0.05, -0.14, 0.052, 0.088, 0.36, 0.012, C.obsidian); // heavy upper frame
    weapon.addFilletBox(0, 0.095, -0.22, 0.036, 0.045, 0.34, 0.01, C.brass);    // brass barrel shroud
    // Glowing cyan-gold resonance revolver cylinder & floating muzzle accelerator ring
    weapon.addTube([0, 0.045, -0.04], [0, 0.045, -0.16], 0.044, 0.044, 10, C.amber, C.neonGold);
    weapon.addTorus(0, 0.065, -0.36, 0.048, 0.010, 12, 5, 'z', C.cyan, C.neonCyan);
    weapon.addBox(0, 0.125, -0.12, 0.022, 0.032, 0.12, C.cyan, C.neonCyan); // holo reflex sight

    // Back/Hip Accessory: Brass Echo-Receiver Pack + Vacuum Resonance Coils + Hip Lantern
    const acc = new MB();
    acc.addBevelBox(0, 0.36, 0.21, 0.32, 0.36, 0.16, 0.028, C.carbon);
    acc.addBevelBox(0, 0.40, 0.295, 0.20, 0.11, 0.024, 0.008, C.brass);
    acc.addBox(0, 0.40, 0.310, 0.165, 0.082, 0.012, C.cyan, C.neonCyan);
    for (const bx of [-0.075, 0.025]) {
      acc.addLathe(bx, 0.54, 0.20, [[0.040, 0], [0.038, 0.06], [0.022, 0.10]], 8, C.brass);
      acc.addSphere(bx, 0.61, 0.20, 0.022, 0.030, 0.022, 7, 5, C.amber, C.neonGold);
    }
    acc.addCylinder(0.115, 0.52, 0.20, 0.012, 0.007, 0.36, 6, C.titanium);
    acc.addSphere(0.115, 0.89, 0.20, 0.026, 0.026, 0.026, 7, 5, C.amber, C.neonGold);
    acc.addBevelBox(0.28, 0.04, 0.08, 0.14, 0.20, 0.14, 0.02, leather);
    return {
      torso: torso.build(), head: head.build(), thigh: thigh.build(), calf: calf.build(),
      upperArm: upperArm.build(), foreArm: foreArm.build(), weapon: weapon.build(), acc: acc.build()
    };
  }

  if (id === 'rin') {
    const jkt = [.10, .095, .155], skirt = [.14, .11, .21], neon = C.magenta, neonE = C.neonPink;
    const hair = [.09, .075, .145];
    const torso = new MB();
    // Pleated cyber-streetwear skirt + cropped obsidian jacket with glowing neon-magenta trims
    torso.addLoft([ring(-0.20, 0.29, 0.21, 0.01, 0.085), ring(0.08, 0.195, 0.14, 0.01, 0.02)], skirt, [0, 0, 0], true, true, false);
    torso.addLoft([ring(-0.205, 0.298, 0.218, 0.01, 0.085), ring(-0.175, 0.292, 0.212, 0.01, 0.075)], neon, neonE, true, true, false);
    torso.addLoft([ring(0.08, 0.185, 0.135, 0.01), ring(0.28, 0.22, 0.155, 0.01), ring(0.52, 0.245, 0.155, 0.01)], jkt, [0, 0, 0], true, true, false);
    torso.addFilletBox(0, 0.32, -0.132, 0.15, 0.38, 0.045, 0.015, [.17, .15, .23]);
    for (const sx of [-0.13, 0.13]) {
      torso.addTube([sx, 0.12, -0.14], [sx * 1.28, 0.48, -0.12], 0.015, 0.015, 5, neon, neonE);
    }
    torso.addSphere(0, 0.52, 0.12, 0.19, 0.12, 0.14, 10, 7, [.16, .11, .24]); // folded cyber hood
    torso.addTorus(0, 0.53, 0.0, 0.115, 0.018, 12, 5, 'y', C.obsidian); // choker
    torso.addSphere(0, 0.525, -0.12, 0.022, 0.022, 0.018, 6, 5, neon, neonE);

    const head = new MB();
    addAnimeHeadBase(head, C.skin, [.94, .28, .88], [1.25, .28, 1.35], hair);
    // Dark obsidian-violet bob crown + framing bangs + TWIN MAGENTA-TIPPED HAIR TAILS!
    head.addSphere(0, 0.238, 0.020, 0.155, 0.146, 0.164, 14, 10, hair);
    for (const sx of [-1, 1]) {
      // Swept framing side bangs
      head.addSweptTube([
        [sx * 0.11, 0.26, -0.03], [sx * 0.145, 0.15, -0.06], [sx * 0.13, 0.02, -0.04]
      ], 0.044, 0.014, 6, hair);
      // Iconic twin flowing hair tails with glowing magenta tips!
      head.addSweptTube([
        [sx * 0.12, 0.22, 0.08], [sx * 0.22, 0.16, 0.18], [sx * 0.27, 0.01, 0.24]
      ], 0.048, 0.026, 7, hair);
      head.addSweptTube([
        [sx * 0.27, 0.01, 0.24], [sx * 0.29, -0.10, 0.26], [sx * 0.26, -0.20, 0.23]
      ], 0.026, 0.008, 6, neon, [1.25, .28, .98]);
    }
    // Iconic GLOWING CAT-EAR CYBER HEADPHONES!
    head.addSweptTube([
      [-0.155, 0.18, 0.0], [-0.14, 0.32, 0.01], [0.0, 0.37, 0.02], [0.14, 0.32, 0.01], [0.155, 0.18, 0.0]
    ], 0.020, 0.020, 6, C.carbon);
    for (const sx of [-1, 1]) {
      head.addTube([sx * 0.138, 0.18, 0.0], [sx * 0.174, 0.18, 0.0], 0.056, 0.052, 10, C.carbon);
      head.addTorus(sx * 0.174, 0.18, 0.0, 0.050, 0.012, 12, 5, 'x', neon, neonE);
      // Glowing holographic cat-ear triangles on top of headband!
      head.addBlade([
        [sx * 0.085, 0.35, 0.01], [sx * 0.115, 0.44, 0.01]
      ], 0.075, 0.012, 0.036, 0.010, C.carbon, [0, 0, 0], neon, neonE, [sx * 0.2, 0.9, 0]);
    }

    const thigh = new MB();
    thigh.addLathe(0, -0.44, 0, [[0.068, 0.0], [0.080, 0.22], [0.092, 0.44]], 10, C.skin);
    thigh.addTorus(0, -0.22, 0, 0.084, 0.015, 10, 5, 'y', C.obsidian); // tactical thigh strap
    thigh.addTorus(0, -0.39, 0, 0.074, 0.012, 10, 5, 'y', neon, neonE); // glowing stocking top

    const calf = new MB();
    calf.addLathe(0, -0.40, 0, [[0.070, 0.0], [0.068, 0.20], [0.072, 0.40]], 10, C.obsidian);
    calf.addFilletBox(0, -0.43, -0.048, 0.155, 0.105, 0.26, 0.028, [.08, .08, .12]);
    calf.addBox(0, -0.468, -0.048, 0.164, 0.024, 0.275, neon, neonE); // glowing magenta gravity boot sole!

    const upperArm = new MB();
    upperArm.addSphere(0, -0.01, 0, 0.078, 0.078, 0.080, 10, 7, jkt);
    upperArm.addLathe(0, -0.30, 0, [[0.062, 0.0], [0.070, 0.16], [0.076, 0.30]], 10, jkt);

    const foreArm = new MB();
    foreArm.addLathe(0, -0.24, 0, [[0.052, 0.0], [0.058, 0.14], [0.064, 0.24]], 10, jkt);
    foreArm.addTorus(0, -0.21, 0, 0.056, 0.013, 10, 4, 'y', neon, neonE);
    foreArm.addSphere(0, -0.27, -0.01, 0.044, 0.054, 0.048, 8, 6, C.obsidian);

    // Signature 3D Weapon: CRIMSON ODACHI Plasma Katana (1.55m curved plasma blade!)
    const weapon = new MB();
    // Wrapped cyber-tsuka hilt & ornate hexagonal plasma tsuba handguard
    weapon.addTube([0, -0.06, 0.22], [0, 0.02, -0.10], 0.020, 0.022, 8, C.obsidian);
    weapon.addTorus(0, 0.025, -0.11, 0.068, 0.014, 6, 5, 'z', C.gold, [.85, .55, .20]);
    // Gracefully curved 1.45m odachi plasma blade extending forward (-Z) and slightly up (+Y)
    const bladePts = [
      [0, 0.03, -0.12], [0, 0.06, -0.45], [0, 0.12, -0.82], [0, 0.21, -1.18], [0, 0.33, -1.48]
    ];
    weapon.addBlade(bladePts, 0.062, 0.018, 0.020, 0.008, C.obsidian, [.25, .06, .22], neon, [2.15, .36, 1.48], [0, -1, 0]);
    // Glowing pommel tassel
    weapon.addSweptTube([[0, -0.06, 0.23], [0.04, -0.14, 0.32], [0.02, -0.24, 0.36]], 0.012, 0.005, 5, neon, neonE);

    // Back/Hip Accessory: Obsidian Plasma Katana Scabbard + Flowing Waist Ribbon
    const acc = new MB();
    acc.addSweptTube([[-0.22, -0.06, 0.14], [0.02, 0.24, 0.20], [0.28, 0.56, 0.22]], 0.030, 0.026, 8, C.carbon);
    acc.addSweptTube([[-0.20, -0.04, 0.16], [0.04, 0.26, 0.22], [0.29, 0.57, 0.24]], 0.012, 0.010, 5, neon, neonE);
    acc.addSweptTube([[0.18, 0.04, 0.14], [0.24, -0.12, 0.22], [0.20, -0.28, 0.28]], 0.026, 0.008, 5, neon, neonE);
    return {
      torso: torso.build(), head: head.build(), thigh: thigh.build(), calf: calf.build(),
      upperArm: upperArm.build(), foreArm: foreArm.build(), weapon: weapon.build(), acc: acc.build()
    };
  }

  // Hero #3: CHE (澈 · 潮汐观测 — White Technical Windbreaker, Silver-Blue Hair, Holo-Visor & Tidal Astrolabe Spear)
  const white = [.90, .93, .97], slate = [.19, .24, .33], ice = C.ice, iceE = C.neonCyan;
  const hair = [.68, .80, .92];
  const torso = new MB();
  torso.addLoft([
    ring(-0.22, 0.28, 0.20, 0.015, 0.03),
    ring(0.06,  0.23, 0.16, 0.015),
    ring(0.32,  0.25, 0.17, 0.015),
    ring(0.54,  0.27, 0.165, 0.012)
  ], white, [0, 0, 0], true, true, false);
  // Tactical chest harness & luminous ice-cyan technical seam lines
  torso.addFilletBox(0, 0.28, -0.145, 0.34, 0.055, 0.045, 0.015, slate);
  for (const sx of [-0.14, 0.14]) {
    torso.addBox(sx, 0.32, -0.14, 0.045, 0.40, 0.038, slate);
    torso.addBox(sx * 0.72, 0.30, -0.158, 0.018, 0.42, 0.014, ice, iceE);
  }
  // High structured storm-collar + folded white technical hood
  torso.addTorus(0, 0.55, 0.01, 0.152, 0.052, 14, 7, 'y', white);
  torso.addSphere(0, 0.53, 0.14, 0.20, 0.13, 0.15, 10, 7, white);

  const head = new MB();
  addAnimeHeadBase(head, C.skin, [.26, .86, 1.0], [.38, 1.15, 1.45], [.48, .58, .72]);
  // Layered silver-blue anime hair with asymmetrical bangs + translucent HOLO-VISOR!
  head.addSphere(0, 0.242, 0.022, 0.158, 0.150, 0.168, 14, 10, hair);
  const cheLocks = [
    [[-0.12, 0.26, -0.02], [-0.15, 0.15, -0.05], [-0.13, 0.04, -0.02]],
    [[0.12, 0.26, -0.02],  [0.15, 0.15, -0.05],  [0.13, 0.04, -0.02]],
    [[-0.06, 0.30, -0.09], [-0.02, 0.22, -0.152], [0.04, 0.14, -0.156]], // sweeping silver bangs
    [[-0.10, 0.28, -0.08], [-0.12, 0.19, -0.142], [-0.10, 0.11, -0.140]],
    [[0.0, 0.24, 0.12],    [0.0, 0.12, 0.20],     [0.0, 0.01, 0.21]],
    [[-0.08, 0.23, 0.10],  [-0.13, 0.11, 0.17],   [-0.12, 0.01, 0.18]],
    [[0.08, 0.23, 0.10],   [0.13, 0.11, 0.17],    [0.12, 0.01, 0.18]]
  ];
  for (const pts of cheLocks) head.addSweptTube(pts, 0.046, 0.014, 6, hair);
  // Sleek cyan holographic mono-visor over right eye!
  head.addSweptTube([[0.15, 0.185, -0.02], [0.13, 0.185, -0.13], [0.02, 0.182, -0.165]], 0.010, 0.008, 5, slate);
  head.addFilletBox(0.056, 0.178, -0.166, 0.095, 0.048, 0.014, 0.006, ice, [.45, 1.35, 1.65]);

  const thigh = new MB();
  thigh.addLathe(0, -0.44, 0, [[0.078, 0.0], [0.092, 0.22], [0.104, 0.44]], 10, slate);
  thigh.addFilletBox(0.085, -0.22, 0.0, 0.045, 0.16, 0.11, 0.015, [.25, .31, .40]); // cargo pouch

  const calf = new MB();
  calf.addLathe(0, -0.39, 0, [[0.074, 0.0], [0.080, 0.20], [0.084, 0.39]], 10, slate);
  calf.addFilletBox(0, -0.43, -0.048, 0.165, 0.10, 0.28, 0.028, white);
  calf.addBox(0, -0.468, -0.048, 0.172, 0.024, 0.295, ice, iceE); // cryo-gravity boot sole!

  const upperArm = new MB();
  upperArm.addSphere(0, -0.01, 0, 0.086, 0.084, 0.088, 10, 7, white);
  upperArm.addLathe(0, -0.30, 0, [[0.066, 0.0], [0.074, 0.16], [0.082, 0.30]], 10, white);

  const foreArm = new MB();
  foreArm.addLathe(0, -0.24, 0, [[0.054, 0.0], [0.062, 0.14], [0.068, 0.24]], 10, white);
  foreArm.addTorus(0, -0.21, 0, 0.058, 0.014, 10, 5, 'y', ice, iceE);
  foreArm.addSphere(0, -0.27, -0.01, 0.046, 0.056, 0.050, 8, 6, slate);

  // Signature 3D Weapon: TIDAL ASTROLABE Multi-Ring Catalyst Spear (1.85m polearm!)
  const weapon = new MB();
  weapon.addTube([0, -0.04, 0.56], [0, 0.10, -0.92], 0.022, 0.020, 8, slate);
  weapon.addOcta(0, -0.05, 0.62, 0.038, 0.038, 0.08, C.titanium); // counterbalance finial
  // Concentric spinning cryo-astrolabe rings at spearhead
  weapon.addTorus(0, 0.12, -1.04, 0.16, 0.016, 18, 5, 'y', C.titanium, [.25, .65, .85]);
  weapon.addTorus(0, 0.12, -1.04, 0.11, 0.014, 16, 5, 'x', ice, iceE);
  // Levitating diamond cryo-crystal lance tip
  weapon.addBlade([
    [0, 0.12, -1.04], [0, 0.14, -1.28], [0, 0.16, -1.56]
  ], 0.11, 0.012, 0.042, 0.008, white, [.32, .85, 1.15], ice, [1.15, 2.05, 2.35], [1, 0, 0]);

  // Back Accessory: Cryo Capacitor Pack + TWIN FLOATING PRISM WING-DRONES!
  const acc = new MB();
  acc.addFilletBox(0, 0.34, 0.20, 0.28, 0.32, 0.13, 0.03, slate);
  acc.addTorus(0, 0.36, 0.27, 0.085, 0.018, 12, 5, 'z', ice, iceE);
  for (const sx of [-1, 1]) {
    acc.addOcta(sx * 0.44, 0.46, 0.24, 0.095, 0.18, 0.095, white, [.38, 1.25, 1.55]);
    acc.addTorus(sx * 0.44, 0.46, 0.24, 0.14, 0.014, 14, 5, 'y', ice, iceE);
  }
  return {
    torso: torso.build(), head: head.build(), thigh: thigh.build(), calf: calf.build(),
    upperArm: upperArm.build(), foreArm: foreArm.build(), weapon: weapon.build(), acc: acc.build()
  };
}

function scarfSegMesh() {
  const mb = new MB();
  const mkR = (z, w, t, dip) => [[-w, -t + dip, z], [w, -t + dip, z], [w * 0.92, t + dip, z], [-w * 0.92, t + dip, z]];
  mb.addLoft([
    mkR(-0.50, 0.072, 0.016, 0.0),
    mkR(-0.16, 0.076, 0.015, 0.007),
    mkR(0.20,  0.068, 0.013, -0.005),
    mkR(0.50,  0.056, 0.010, 0.006)
  ], [.98, .60, .30], [.52, .22, .08], true, true, false);
  return mb.build();
}
function scarfMesh() { return scarfSegMesh(); }

function arcDiscMesh(kind) {
  const mb = new MB();
  const c = kind === 'rin' ? C.magenta : kind === 'che' ? C.ice : C.amber;
  const eAccent = [Math.min(0.85, c[0] * 0.78), Math.min(0.85, c[1] * 0.78), Math.min(0.85, c[2] * 0.78)];
  const eSoft = [Math.min(0.45, c[0] * 0.36), Math.min(0.45, c[1] * 0.36), Math.min(0.45, c[2] * 0.36)];
  const eGold = [0.46, 0.34, 0.14];
  const eCyan = [0.16, 0.44, 0.56];
  // Sleek, ~35% more compact NTE holo-astrolabe (outer R = 0.26 vs 0.40) with metallic filigree
  mb.addTorus(0, 0, 0, 0.26, 0.010, 28, 6, 'z', C.gold, eGold);
  mb.addTorus(0, 0, 0, 0.232, 0.006, 24, 5, 'z', C.cyan, eCyan);
  mb.addTorus(0, 0, 0, 0.175, 0.009, 24, 5, 'z', c, eAccent);
  mb.addTorus(0, 0, 0, 0.105, 0.006, 20, 5, 'z', C.titanium, eSoft);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + (kind === 'rin' ? 0.785 : 0);
    const ca = Math.cos(a), sa = Math.sin(a);
    // Cardinal crystal nodes & fine brass filigree spokes
    mb.addOcta(ca * 0.26, sa * 0.26, 0, 0.025, 0.025, 0.015, c, eAccent);
    mb.addTube([ca * 0.105, sa * 0.105, 0], [ca * 0.245, sa * 0.245, 0], 0.0055, 0.0045, 5, C.gold, [0.22, 0.16, 0.06]);
    // Intercardinal vernier ticks
    const a2 = a + Math.PI * 0.25, c2 = Math.cos(a2), s2 = Math.sin(a2);
    mb.addTube([c2 * 0.175, s2 * 0.175, 0], [c2 * 0.232, s2 * 0.232, 0], 0.004, 0.0035, 4, C.titanium, eCyan);
  }
  // Refined central astrolabe crystal core
  mb.addOcta(0, 0, 0, 0.044, 0.066, 0.032, c, eAccent);
  mb.addTorus(0, 0, 0, 0.064, 0.0045, 16, 4, 'y', C.gold, eGold);
  return mb.build();
}

/* ==========================================================================
   4 SCULPTED 3D SCP / NTE URBAN ANOMALY ENEMIES + TITAN BOSS + RIFT PORTAL
   ========================================================================== */

// 1. MIMIC: 暴走拟态贩卖机 (SCP Possessed Neon Vending/Arcade Machine on 4 Spider Legs)
function enemyMimicMesh() {
  const mb = new MB();
  const cabPink = [.88, .16, .46], cabDark = [.11, .10, .18], steel = C.titanium, crtEmit = [2.15, .45, 1.15];
  // Lower cabinet base & jaggedly split upper cabinet jaw tilted menacingly forward
  mb.addBevelBox(0, 1.02, 0.08, 1.12, 0.56, 0.84, 0.04, cabDark);
  mb.addBevelBox(0, 1.78, -0.04, 1.16, 0.92, 0.86, 0.04, cabPink);
  // Glowing neon arcade marquee on top
  mb.addFilletBox(0, 2.28, -0.10, 1.08, 0.18, 0.64, 0.03, C.cyan, C.neonCyan);
  // Split monster maw between upper and lower halves with metallic jagged teeth & sparking plasma coils!
  mb.addBox(0, 1.32, -0.02, 0.98, 0.28, 0.74, [.04, .02, .06], [.65, .12, .55]);
  for (let i = -3; i <= 3; i++) {
    const tx = i * 0.14;
    mb.addPyramid(tx, 1.18, -0.38, 0.042, 0.14, steel);
    mb.addOcta(tx, 1.44, -0.40, 0.035, 0.09, 0.035, steel);
  }
  // Glowing cracked CRT cyclops eye glaring from the display screen (-Z)!
  mb.addFilletBox(0, 1.82, -0.46, 0.88, 0.56, 0.08, 0.025, C.obsidian);
  mb.addSphere(0, 1.82, -0.49, 0.24, 0.22, 0.07, 12, 8, C.magenta, crtEmit);
  mb.addSphere(0, 1.82, -0.55, 0.09, 0.14, 0.04, 8, 6, C.obsidian); // vertical slit pupil
  mb.addSphere(0.05, 1.88, -0.56, 0.035, 0.035, 0.02, 6, 4, C.white, [2.0, 2.0, 2.0]);
  // Sparking side plasma coils & glowing button array
  for (const sx of [-0.62, 0.62]) {
    mb.addTorus(sx, 1.64, 0.0, 0.14, 0.03, 10, 5, 'x', C.cyan, C.neonCyan);
    mb.addTube([sx, 1.32, 0.0], [sx, 1.96, 0.0], 0.04, 0.04, 6, steel);
  }
  // 4 articulated mechanical spider-legs gripping ground at y = 0!
  const legCorners = [[-0.46, -0.34, -1.08, -0.92], [0.46, -0.34, 1.08, -0.92], [-0.46, 0.34, -1.06, 0.96], [0.46, 0.34, 1.06, 0.96]];
  for (const [hx, hz, fx, fz] of legCorners) {
    const kx = fx * 0.88, kz = fz * 0.86;
    mb.addSweptTube([
      [hx, 0.88, hz], [kx, 1.18, kz], [fx, 0.02, fz]
    ], [0.085, 0.068, 0.026], 0.026, 7, C.carbon);
    mb.addSphere(kx, 1.18, kz, 0.088, 0.088, 0.088, 8, 6, C.amber, C.neonGold); // glowing knee actuator
  }
  return mb.build();
}

// 2. STALKER: 影蚀裂隙猎犬 (Predatory Abyssal Cyber-Hound with Glowing Rib-Core & Twin Whip-Tails)
function enemyStalkerMesh() {
  const mb = new MB();
  const obs = [.07, .075, .12], armor = [.16, .15, .24], core = C.crimson, coreE = [2.15, .22, .38];
  // Predatory crouched hound spine & exposed glowing crimson ribcage core!
  mb.addSweptTube([
    [0, 1.16, -0.82], [0, 1.24, -0.24], [0, 1.14, 0.34], [0, 1.04, 0.88]
  ], [0.22, 0.34, 0.24, 0.20], 0.20, 10, obs);
  mb.addSphere(0, 1.08, -0.26, 0.24, 0.24, 0.42, 10, 8, core, coreE); // pulsing crimson heart core
  // Curved obsidian armored ribcage bars enclosing the glowing core + razor dorsal spine fins
  for (let r = 0; r < 4; r++) {
    const rz = -0.52 + r * 0.20;
    for (const sx of [-1, 1]) {
      mb.addSweptTube([[0, 1.32, rz], [sx * 0.34, 1.10, rz], [sx * 0.14, 0.84, rz]], 0.042, 0.024, 5, armor);
    }
    mb.addBlade([[0, 1.30, rz], [0, 1.54, rz + 0.16]], 0.16, 0.02, 0.04, 0.01, armor, [0, 0, 0], core, coreE, [0, 0, 1]);
  }
  // Horned abyssal predator skull facing -Z with crimson visor eyes & snapping jaw
  mb.addLoft([
    [[-0.22, 1.06, -0.78], [0.22, 1.06, -0.78], [0.18, 1.38, -0.78], [-0.18, 1.38, -0.78]],
    [[-0.14, 1.02, -1.26], [0.14, 1.02, -1.26], [0.10, 1.22, -1.22], [-0.10, 1.22, -1.22]]
  ], armor, [0, 0, 0], true, true, true);
  mb.addFilletBox(0, 0.94, -1.06, 0.22, 0.08, 0.38, 0.02, obs); // lower jaw
  for (const sx of [-1, 1]) {
    mb.addSphere(sx * 0.12, 1.22, -1.08, 0.055, 0.032, 0.05, 6, 5, core, coreE);
    // Sweeping curved cyber horns
    mb.addSweptTube([
      [sx * 0.14, 1.34, -0.84], [sx * 0.28, 1.56, -0.58], [sx * 0.34, 1.72, -0.24]
    ], 0.056, 0.012, 6, obs);
  }
  // 4 powerful digitigrade cyber blade-legs planted at y = 0
  for (const sx of [-1, 1]) {
    mb.addSweptTube([
      [sx * 0.30, 1.12, -0.58], [sx * 0.42, 0.72, -0.44], [sx * 0.36, 0.34, -0.72], [sx * 0.36, 0.02, -0.82]
    ], [0.12, 0.085, 0.062, 0.038], 0.038, 7, armor);
    mb.addSweptTube([
      [sx * 0.24, 1.04, 0.72], [sx * 0.38, 0.68, 0.96], [sx * 0.32, 0.32, 0.66], [sx * 0.34, 0.02, 0.74]
    ], [0.13, 0.090, 0.060, 0.038], 0.038, 7, armor);
  }
  // Twin sweeping plasma whip-tails curving menacingly behind +Z!
  for (const sx of [-1, 1]) {
    const tailPts = [[sx * 0.08, 1.06, 0.88], [sx * 0.36, 1.22, 1.26], [sx * 0.54, 1.48, 1.58], [sx * 0.38, 1.66, 1.88]];
    mb.addSweptTube(tailPts, 0.052, 0.018, 6, obs);
    mb.addBlade([tailPts[2], tailPts[3]], 0.14, 0.015, 0.03, 0.01, obs, [0, 0, 0], core, coreE);
  }
  return mb.build();
}

// 3. ARCHON: 逆时浮空执政官 (Levitating Porcelain & Brass Clockwork Seraph)
function enemyArchonMesh() {
  const mb = new MB();
  const porc = C.porcelain, brass = C.gold, dark = [.12, .11, .19], glow = [.42, 1.38, 1.75];
  // Tall floating sculpted porcelain mantle tapering to a golden pendulum core (y = 0.48..2.18)
  mb.addLathe(0, 0.62, 0, [
    [0.08, 0.0], [0.22, 0.28], [0.34, 0.72], [0.26, 1.12], [0.38, 1.40], [0.22, 1.56]
  ], 12, porc);
  mb.addTorus(0, 1.62, 0, 0.34, 0.032, 16, 6, 'y', brass);
  mb.addTorus(0, 1.18, 0, 0.32, 0.026, 16, 6, 'y', brass);
  // Suspended brass-and-cyan pendulum spike underneath
  mb.addTube([0, 0.64, 0], [0, 0.28, 0], 0.025, 0.025, 6, brass);
  mb.addOcta(0, 0.24, 0, 0.14, 0.22, 0.14, C.cyan, glow);
  // Porcelain chest core window & eerily serene veiled mask head with keyhole eye (-Z)
  mb.addTorus(0, 1.78, -0.30, 0.14, 0.028, 14, 5, 'z', brass);
  mb.addOcta(0, 1.78, -0.32, 0.09, 0.12, 0.05, C.amber, C.neonGold);
  mb.addSphere(0, 2.34, 0.0, 0.19, 0.25, 0.20, 12, 10, porc);
  mb.addBox(0, 2.34, -0.195, 0.042, 0.16, 0.03, C.amber, C.neonGold); // vertical keyhole eye
  // Ornate sunburst brass clockwork halo crown behind head!
  mb.addTorus(0, 2.40, 0.24, 0.56, 0.034, 24, 6, 'z', brass, [.95, .62, .22]);
  mb.addTorus(0, 2.40, 0.24, 0.38, 0.020, 20, 5, 'z', C.cyan, glow);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    mb.addTube([Math.cos(a) * 0.56, 2.40 + Math.sin(a) * 0.56, 0.24], [Math.cos(a) * 0.74, 2.40 + Math.sin(a) * 0.74, 0.24], 0.022, 0.008, 5, brass);
  }
  // 4 floating seraph razor blade-wings fanned in an X silhouette!
  for (const sx of [-1, 1]) {
    // Upper pinions
    mb.addBlade([
      [sx * 0.48, 2.02, 0.18], [sx * 1.12, 2.36, 0.26], [sx * 1.68, 2.68, 0.18]
    ], 0.26, 0.03, 0.055, 0.015, dark, [0, 0, 0], C.cyan, glow, [0, -1, 0]);
    // Lower pinions
    mb.addBlade([
      [sx * 0.46, 1.62, 0.18], [sx * 1.04, 1.38, 0.24], [sx * 1.54, 1.04, 0.16]
    ], 0.24, 0.03, 0.050, 0.014, porc, [0, 0, 0], C.amber, C.neonGold, [0, -1, 0]);
  }
  return mb.build();
}

// 4. BOSS: 永夜钟楼巨像 (7.8m Tall Eclipse Leviathan World Boss!)
function bossColossusMesh() {
  const mb = new MB();
  const obs = [.07, .075, .12], plate = [.16, .16, .24], brass = C.gold, coreE = [2.35, .36, .62], cyanE = C.neonCyan;
  // Colossal armored legs planted wide at y = 0..3.3m
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 1.05, 0.26, -0.18, 0.96, 0.52, 1.38, 0.08, obs); // massive sabaton boots
    mb.addFrustum(sx * 1.02, 0.48, 0.0, 0.82, 0.88, 0.66, 0.72, 1.48, plate); // greaves
    mb.addOcta(sx * 1.02, 1.98, -0.42, 0.34, 0.36, 0.28, brass, [.85, .52, .18]); // knee crest
    mb.addFrustum(sx * 0.96, 1.96, 0.0, 0.76, 0.78, 0.92, 0.90, 1.42, obs); // armored thighs
  }
  // Armored waist tassets & colossal broad V-tapered Titan torso (y = 3.3..6.2m)
  mb.addFrustum(0, 3.25, 0.0, 2.05, 1.32, 2.95, 1.72, 2.85, obs);
  for (const sx of [-1, 1]) {
    mb.addFilletBox(sx * 1.18, 3.35, -0.58, 0.78, 1.12, 0.26, 0.06, plate); // armored hip tassets
    mb.addFilletBox(sx * 1.16, 5.10, -0.84, 0.92, 1.24, 0.38, 0.08, plate); // split sternum chest plates
  }

  // SHATTERED GLOWING CLOCKFACE CHEST CORE (y = 4.95, z = -0.92)!!
  mb.addTorus(0, 4.95, -0.92, 0.86, 0.095, 24, 7, 'z', brass, [1.25, .74, .24]);
  mb.addTorus(0, 4.95, -0.94, 0.64, 0.055, 20, 6, 'z', C.crimson, coreE);
  mb.addSphere(0, 4.95, -0.86, 0.56, 0.56, 0.26, 14, 10, C.magenta, coreE);
  // Skewed shattered clock hands across the blazing eclipse core
  mb.addBlade([[0, 4.95, -1.04], [0.46, 5.52, -1.04]], 0.14, 0.02, 0.04, 0.02, obs, [0, 0, 0], brass, C.neonGold);
  mb.addBlade([[0, 4.95, -1.06], [-0.56, 4.74, -1.06]], 0.12, 0.02, 0.04, 0.02, obs, [0, 0, 0], C.cyan, cyanE);

  // Imposing multi-horned Abyssal Crown Head (y = 6.2..7.7m)
  mb.addCylinder(0, 6.02, 0.0, 0.46, 0.42, 0.44, 10, obs);
  mb.addFrustum(0, 6.38, -0.06, 0.76, 0.86, 0.96, 0.98, 1.06, plate);
  mb.addBox(0, 6.84, -0.56, 0.74, 0.18, 0.12, C.crimson, coreE); // blazing crimson cyclops visor
  for (const sx of [-1, 1]) {
    // Sweeping giant curved obsidian crown horns reaching y = 7.85m!
    mb.addSweptTube([
      [sx * 0.44, 7.18, -0.10], [sx * 1.02, 7.56, -0.22], [sx * 1.38, 7.85, -0.52]
    ], 0.18, 0.04, 8, obs);
    mb.addSweptTube([
      [sx * 0.36, 7.30, 0.14], [sx * 0.78, 7.64, 0.24], [sx * 0.92, 7.82, 0.08]
    ], 0.12, 0.03, 7, brass, [.95, .58, .18]);
  }

  // Twin giant tilted golden-crimson Eclipse Halo Rings orbiting behind the Titan's back!
  mb.addTorus(0, 5.85, 0.98, 2.65, 0.11, 32, 7, 'z', brass, [1.45, .82, .28]);
  mb.addTorus(0, 5.85, 1.02, 1.95, 0.075, 28, 6, 'z', C.crimson, coreE);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    mb.addOcta(Math.cos(a) * 2.65, 5.85 + Math.sin(a) * 2.65, 0.98, 0.18, 0.28, 0.16, C.crimson, coreE);
  }

  // Floating Rune Monolith Shoulders + Massive Armored Arms + Colossal 5.5m Plasma Cleaver!
  for (const sx of [-1, 1]) {
    // Floating monolith pauldron hovering beside shoulder
    mb.addOcta(sx * 2.48, 6.15, 0.08, 0.56, 1.18, 0.52, plate);
    mb.addBox(sx * 2.48, 6.15, -0.45, 0.16, 1.32, 0.08, C.magenta, coreE);
    // Massive muscular arms
    mb.addSweptTube([
      [sx * 1.72, 5.72, 0.0], [sx * 2.18, 4.25, -0.24], [sx * 2.04, 2.86, -0.82]
    ], [0.42, 0.36, 0.32], 0.32, 8, plate);
    mb.addSphere(sx * 2.04, 2.74, -0.88, 0.34, 0.34, 0.34, 8, 6, obs);
  }
  // Colossal 5.5m Abyssal Plasma Cleaver Greatsword gripped in right hand (+X)!
  mb.addTube([2.04, 2.42, -0.52], [2.04, 3.12, -1.26], 0.11, 0.11, 8, brass);
  mb.addFilletBox(2.04, 3.18, -1.32, 0.76, 0.22, 0.26, 0.04, brass);
  mb.addBlade([
    [2.04, 3.24, -1.42], [2.04, 3.74, -2.85], [2.04, 4.38, -4.45], [2.04, 4.82, -5.65]
  ], 0.78, 0.18, 0.18, 0.05, obs, [.22, .05, .18], C.crimson, [2.45, .28, .54], [0, -1, 0]);
  return mb.build();
}

function anomalyCoreMesh() {
  const mb = new MB();
  const obs = [.09, .07, .15], crystal = C.magenta;
  mb.addOcta(0, 0, 0, 0.94, 1.62, 0.94, obs, [.42, .12, .56]);
  mb.addOcta(0, 0, 0, 0.58, 1.04, 0.58, crystal, [1.85, .36, 1.35]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, r = 1.34;
    mb.addOcta(Math.cos(a) * r, Math.sin(i * 2.1) * 0.42, Math.sin(a) * r, 0.19, 0.46, 0.19, obs, [.92, .28, 1.15]);
  }
  return mb.build();
}

function anomalyRingMesh() {
  const mb = new MB();
  mb.addTorus(0, 0, 0, 2.12, 0.068, 28, 6, 'y', C.gold, [1.15, .62, .24]);
  mb.addTorus(0, 0, 0, 1.66, 0.050, 24, 6, 'x', C.cyan, C.neonCyan);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    mb.addOcta(Math.cos(a) * 2.12, 0, Math.sin(a) * 2.12, 0.14, 0.14, 0.14, C.magenta, C.neonPink);
  }
  return mb.build();
}

/* ==========================================================================
   REBUILT CITY, INFRASTRUCTURE & GAMEPLAY PROPS MESHES
   ========================================================================== */

// Harbor Grand Ferris Wheel (R = 12.8m centered at origin, rotates around Z)
function ferrisWheelMesh() {
  const mb = new MB();
  const wheelR = 12.8;
  mb.addTorus(0, 0,  0.68, wheelR, 0.19, 44, 8, 'z', [.48, .94, 1.0], [.56, 1.25, 1.75]);
  mb.addTorus(0, 0, -0.68, wheelR, 0.19, 44, 8, 'z', [.48, .94, 1.0], [.56, 1.25, 1.75]);
  mb.addTorus(0, 0, 0, 6.4, 0.16, 36, 7, 'z', C.amber, [1.55, .88, .42]);
  mb.addTorus(0, 0, 0, 2.5, 0.14, 24, 6, 'z', C.magenta, [1.55, .42, 1.12]);
  mb.addTorus(0, 0,  0.56, wheelR - 0.92, 0.095, 40, 6, 'z', [.32, .36, .42]);
  mb.addTorus(0, 0, -0.56, wheelR - 0.92, 0.095, 40, 6, 'z', [.32, .36, .42]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const aN = ((i + 1) / 24) * TAU, caN = Math.cos(aN), saN = Math.sin(aN);
    mb.addTube([ca * wheelR, sa * wheelR, -0.68], [ca * wheelR, sa * wheelR, 0.68], 0.075, 0.075, 6, [.30, .33, .40]);
    mb.addTube([ca * wheelR, sa * wheelR,  0.68], [caN * (wheelR - 0.92), saN * (wheelR - 0.92),  0.56], 0.042, 0.042, 5, [.28, .32, .38]);
    mb.addTube([ca * wheelR, sa * wheelR, -0.68], [caN * (wheelR - 0.92), saN * (wheelR - 0.92), -0.56], 0.042, 0.042, 5, [.28, .32, .38]);
    if (i % 2 === 0) {
      const spEmit = (i % 4 === 0) ? [1.28, .74, .38] : [.44, 1.05, 1.55];
      mb.addTube([ca * 1.4, sa * 1.4,  0.52], [ca * wheelR, sa * wheelR,  0.68], 0.064, 0.056, 6, [.62, .66, .76], spEmit);
      mb.addTube([ca * 1.4, sa * 1.4, -0.52], [ca * wheelR, sa * wheelR, -0.68], 0.064, 0.056, 6, [.62, .66, .76], spEmit);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, ca = Math.cos(a) * wheelR, sa = Math.sin(a) * wheelR;
    const nodeE = i % 2 === 0 ? [1.65, .96, .42] : [.44, 1.24, 1.65];
    mb.addSphere(ca, sa,  0.88, 0.25, 0.25, 0.22, 8, 6, C.warmEmit, nodeE);
    mb.addSphere(ca, sa, -0.88, 0.25, 0.25, 0.22, 8, 6, C.warmEmit, nodeE);
  }
  mb.addTube([0, 0, -1.35], [0, 0, 1.35], 0.98, 0.98, 20, [.20, .23, .29]);
  mb.addTorus(0, 0,  1.28, 1.00, 0.11, 20, 6, 'z', C.gold);
  mb.addTorus(0, 0, -1.28, 1.00, 0.11, 20, 6, 'z', C.gold);
  mb.addSphere(0, 0,  1.32, 0.58, 0.58, 0.28, 14, 9, C.warmEmit, [1.58, .92, .42]);
  mb.addSphere(0, 0, -1.32, 0.58, 0.58, 0.28, 14, 9, C.warmEmit, [1.58, .92, .42]);
  return mb.build();
}

function gondolaMesh() {
  const mb = new MB();
  const dark = [.12, .14, .19], brass = C.gold;
  mb.addLathe(0, -0.78, 0, [[0.56, 0.0], [0.84, 0.12], [1.02, 0.38], [1.06, 0.58], [1.02, 0.62]], 12, [.92, .93, .95]);
  mb.addCylinder(0, -0.18, 0, 1.00, 0.96, 0.68, 12, [.06, .09, .14], [1.28, .86, .44], false);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    mb.addTube([Math.cos(a) * 1.01, -0.20, Math.sin(a) * 1.01], [Math.cos(a) * 0.96, 0.52, Math.sin(a) * 0.96], 0.036, 0.034, 5, dark);
  }
  mb.addTorus(0, -0.18, 0, 1.02, 0.032, 16, 5, 'y', brass);
  mb.addLathe(0, 0.48, 0, [[1.10, 0.0], [1.06, 0.06], [0.88, 0.18], [0.58, 0.32], [0.24, 0.40], [0.14, 0.44]], 12, dark);
  mb.addTorus(0, -0.70, 0, 0.86, 0.045, 14, 6, 'y', C.cyan, [.42, 1.15, 1.55]);
  mb.addTube([0, 0.88, 0], [0, 1.26, 0], 0.072, 0.062, 8, brass);
  mb.addTorus(0, 1.26, 0, 0.13, 0.036, 12, 6, 'z', brass);
  return mb.build();
}

// Rebuilt Neo-Tokyo Art-Deco × Cyber Streetlamp (lantern globe at [1.68, 5.24, 0])
function lampMesh() {
  const mb = new MB();
  const iron = [.13, .15, .20], ironHi = [.24, .27, .34], brass = C.gold;
  mb.addLathe(0, 0.0, 0, [
    [0.34, 0.0], [0.34, 0.10], [0.28, 0.18], [0.23, 0.30],
    [0.20, 0.62], [0.15, 0.78], [0.18, 0.84], [0.13, 0.92], [0.11, 1.02]
  ], 12, iron);
  mb.addTorus(0, 0.84, 0, 0.175, 0.026, 12, 6, 'y', brass);
  mb.addCylinder(0, 1.00, 0, 0.102, 0.066, 4.50, 10, ironHi);
  mb.addTorus(0, 3.25, 0, 0.095, 0.018, 10, 5, 'y', C.cyan, [.28, .92, 1.28]); // subtle cyber accent ring
  mb.addLathe(0, 5.38, 0, [[0.10, 0.0], [0.12, 0.06], [0.08, 0.14], [0.05, 0.24], [0.015, 0.38]], 10, brass);
  // Swept curved gooseneck arm + wrought-iron brace
  mb.addSweptTube([
    [0, 5.36, 0], [0.30, 5.74, 0], [0.72, 5.98, 0], [1.18, 5.99, 0], [1.54, 5.78, 0], [1.68, 5.48, 0]
  ], 0.052, 0.036, 8, ironHi);
  mb.addTube([0.07, 4.82, 0], [0.76, 5.84, 0], 0.024, 0.020, 6, iron);
  mb.addTorus(0.32, 5.40, 0, 0.19, 0.020, 12, 5, 'z', iron);
  // Turned lantern hood + glowing frosted teardrop globe
  mb.addLathe(1.68, 5.42, 0, [[0.38, 0.0], [0.34, 0.04], [0.20, 0.12], [0.11, 0.18], [0.06, 0.22]], 14, iron);
  mb.addTorus(1.68, 5.42, 0, 0.365, 0.022, 14, 6, 'y', brass);
  mb.addLathe(1.68, 5.06, 0, [[0.02, 0.0], [0.13, 0.05], [0.22, 0.16], [0.22, 0.27], [0.16, 0.35]], 12, [1.0, .86, .56], [1.68, 1.02, .44]);
  return mb.build();
}

// Rebuilt Boulevard Tree with Flared Root Collar, Sinuous Limbs & Multi-Tier Canopy
function treeMesh() {
  const mb = new MB();
  const bark = [.21, .155, .115], barkDark = [.135, .098, .076], barkHi = [.27, .20, .148];
  mb.addLathe(0, 0.0, 0, [[0.44, 0.0], [0.30, 0.16], [0.22, 0.42], [0.19, 0.65]], 10, barkDark);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.35;
    mb.addTube([Math.cos(a) * 0.16, 0.34, Math.sin(a) * 0.16], [Math.cos(a) * 0.58, 0.02, Math.sin(a) * 0.58], 0.10, 0.04, 6, barkDark);
  }
  mb.addSweptTube([[0.0, 0.52, 0.0], [0.08, 1.68, -0.05], [0.04, 2.95, 0.02]], 0.195, 0.115, 9, bark);
  mb.addSweptTube([[0.06, 2.05, -0.03], [-0.55, 2.82, 0.20], [-1.34, 3.88, -0.16]], 0.11, 0.030, 6, bark);
  mb.addSweptTube([[0.07, 2.25, -0.02], [0.54, 3.02, -0.20], [1.32, 4.16, 0.22]], 0.105, 0.028, 6, barkHi);
  mb.addTube([0.05, 2.55, 0.0], [0.22, 3.82, 0.88], 0.088, 0.040, 6, bark);
  mb.addTube([0.03, 2.35, -0.02], [-0.48, 3.62, -0.84], 0.088, 0.040, 6, bark);
  mb.addTube([0.04, 2.85, 0.02], [0.12, 4.48, -0.08], 0.082, 0.034, 6, barkHi);
  mb.addSphere(0.0, 4.08, 0.0, 1.65, 1.15, 1.58, 11, 7, [.12, .26, .19], [0, 0, 0], 0.16, 1.1);
  mb.addSphere(-1.14, 4.06, 0.38, 1.24, 0.94, 1.18, 10, 6, [.14, .32, .21], [0, 0, 0], 0.17, 2.4);
  mb.addSphere(-1.42, 4.50, -0.22, 0.90, 0.72, 0.88, 8, 6, [.20, .38, .24], [0, 0, 0], 0.16, 2.9);
  mb.addSphere(1.10, 4.36, -0.36, 1.28, 0.98, 1.22, 10, 6, [.21, .39, .24], [0, 0, 0], 0.17, 3.7);
  mb.addSphere(1.38, 4.80, 0.28, 0.92, 0.76, 0.90, 8, 6, [.25, .44, .26], [0, 0, 0], 0.16, 4.1);
  mb.addSphere(0.32, 4.34, 1.04, 1.08, 0.86, 1.05, 9, 6, [.17, .35, .22], [0, 0, 0], 0.15, 4.9);
  mb.addSphere(-0.56, 4.30, -0.94, 1.12, 0.88, 1.06, 9, 6, [.13, .29, .21], [0, 0, 0], 0.15, 6.2);
  mb.addSphere(0.16, 5.24, -0.06, 1.34, 0.96, 1.28, 10, 7, [.25, .45, .27], [0, 0, 0], 0.16, 7.5);
  mb.addSphere(0.66, 5.40, -0.24, 0.88, 0.68, 0.86, 8, 6, [.28, .49, .29], [0, 0, 0], 0.15, 9.4);
  return mb.build();
}

// Rebuilt Stylized Multi-Layer Urban Citizen (Coat/Hoodie + Sling Bag + Anime Head)
function pedMesh() {
  const mb = new MB();
  const coat = [.92, .92, .94], leg = [.14, .16, .22], skin = C.skinWarm, hair = [.11, .095, .14], shoe = [.06, .065, .09];
  mb.addCylinder(-0.115, 0.10, 0, 0.066, 0.088, 0.78, 8, leg);
  mb.addCylinder( 0.115, 0.10, 0, 0.066, 0.088, 0.78, 8, leg);
  mb.addFilletBox(-0.115, 0.055, -0.04, 0.145, 0.105, 0.27, 0.028, shoe);
  mb.addFilletBox( 0.115, 0.055, -0.04, 0.145, 0.105, 0.27, 0.028, shoe);
  const mkOval = (y, rx, rz) => {
    const r = [];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; r.push([Math.cos(a) * rx, y, -Math.sin(a) * rz]); }
    return r;
  };
  // Layered urban coat + inner hoodie collar
  mb.addLoft([mkOval(0.68, 0.29, 0.20), mkOval(1.06, 0.24, 0.16), mkOval(1.48, 0.27, 0.17)], coat, [0, 0, 0], true, true, false);
  mb.addBox(0, 1.24, -0.15, 0.14, 0.36, 0.05, [.22, .24, .30]);
  mb.addTorus(0, 1.50, 0, 0.14, 0.048, 10, 5, 'y', [.28, .26, .32]);
  mb.addSphere(0, 1.48, 0.13, 0.16, 0.11, 0.12, 8, 6, coat); // folded hoodie hood
  mb.addTube([-0.26, 1.44, 0.0], [-0.32, 0.90, -0.04], 0.074, 0.054, 7, coat);
  mb.addTube([ 0.26, 1.44, 0.0], [ 0.32, 0.90,  0.04], 0.074, 0.054, 7, coat);
  mb.addSphere(-0.32, 0.86, -0.04, 0.050, 0.058, 0.050, 6, 5, skin);
  mb.addSphere( 0.32, 0.86,  0.04, 0.050, 0.058, 0.050, 6, 5, skin);
  // Stylized anime head & swept hair fringe
  mb.addSphere(0, 1.70, -0.01, 0.142, 0.162, 0.148, 10, 8, skin);
  mb.addSphere(0, 1.76, 0.024, 0.156, 0.146, 0.160, 10, 7, hair);
  for (const sx of [-0.052, 0.052]) mb.addSphere(sx, 1.70, -0.148, 0.020, 0.016, 0.010, 5, 4, C.obsidian);
  // Stylish crossbody techwear sling bag with subtle neon trim
  mb.addFilletBox(0.24, 1.02, 0.16, 0.20, 0.28, 0.16, 0.032, C.carbon);
  mb.addBox(0.24, 1.08, 0.245, 0.14, 0.03, 0.015, C.cyan, [.25, .85, 1.15]);
  return mb.build();
}
function pedestrianMesh() { return pedMesh(); }

// Sculpted 3D Meridian Metro Tactical Police Enforcer (ground y = 0, facing -Z)
function policeOfficerMesh() {
  const mb = new MB();
  const navy = [.085, .125, .225];
  const navyDark = [.055, .080, .150];
  const vest = [.095, .130, .205];
  const carbon = C.carbon;
  const plateWhite = [.91, .94, .98];
  const bootCol = [.05, .055, .075];
  const gunMetal = [.16, .19, .25];
  const cyanE = [.36, 1.38, 1.88];
  const redStrobeE = [2.15, .18, .22];
  const blueStrobeE = [.22, .68, 2.20];

  // 1. Combat boots & dark-navy tactical pants (y = 0..0.78)
  for (const sx of [-1, 1]) {
    const lx = sx * 0.125;
    mb.addBox(lx, 0.055, -0.04, 0.145, 0.11, 0.27, bootCol);
    mb.addCylinder(lx, 0.10, 0.0, 0.068, 0.088, 0.68, 6, navy);
    // Armored tactical knee pad facing -Z
    mb.addBox(lx, 0.44, -0.082, 0.092, 0.105, 0.045, carbon);
  }
  // Tactical utility belt & side holster/pouches (y = 0.76)
  mb.addBox(0, 0.77, 0.0, 0.44, 0.075, 0.27, carbon);
  mb.addBox(-0.23, 0.72, -0.02, 0.065, 0.13, 0.09, navyDark);
  mb.addBox(0.23, 0.72, 0.02, 0.065, 0.11, 0.10, carbon);

  // 2. Armored dark-blue/carbon police tactical vest (y = 0.72..1.48)
  const mkTorsoRing = (y, rx, rz) => {
    const r = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      r.push([Math.cos(a) * rx, y, -Math.sin(a) * rz]);
    }
    return r;
  };
  mb.addLoft([
    mkTorsoRing(0.74, 0.22, 0.14),
    mkTorsoRing(1.08, 0.24, 0.155),
    mkTorsoRing(1.46, 0.27, 0.16)
  ], vest, [0, 0, 0], true, true, false);
  // High-contrast white ballistic chest & back plates + glowing cyan "治安" badge strip
  mb.addBox(0, 1.18, -0.155, 0.32, 0.40, 0.045, carbon);
  mb.addBox(0, 1.24, -0.180, 0.26, 0.19, 0.022, plateWhite);
  mb.addBox(0, 1.27, -0.195, 0.21, 0.045, 0.014, C.cyan, cyanE); // glowing cyan "治安" chest badge strip
  mb.addBox(0, 1.18, 0.155, 0.32, 0.40, 0.045, carbon);
  mb.addBox(0, 1.24, 0.180, 0.26, 0.19, 0.022, plateWhite);
  mb.addBox(0, 1.27, 0.195, 0.21, 0.045, 0.014, C.cyan, cyanE); // glowing cyan "治安" back strip
  // Armored collar guard
  mb.addCylinder(0, 1.46, 0.0, 0.125, 0.115, 0.09, 6, navyDark);

  // Red left-shoulder (-X) & Blue right-shoulder (+X) tactical pauldrons + glowing LED strobes!
  mb.addBox(-0.29, 1.41, 0.0, 0.12, 0.12, 0.18, carbon);
  mb.addBox(-0.30, 1.485, 0.0, 0.085, 0.048, 0.11, C.crimson, redStrobeE);
  mb.addBox(0.29, 1.41, 0.0, 0.12, 0.12, 0.18, carbon);
  mb.addBox(0.30, 1.485, 0.0, 0.085, 0.048, 0.11, [.25, .65, 1.0], blueStrobeE);

  // 3. Riot tactical helmet (y = 1.56..1.86) with glowing cyan HUD visor across eyes
  mb.addSphere(0, 1.66, -0.01, 0.12, 0.13, 0.125, 6, 5, C.skinWarm);
  mb.addSphere(0, 1.73, 0.01, 0.155, 0.135, 0.165, 8, 6, navyDark);
  // Helmet brow rim & side ear-comms pods
  mb.addBox(0, 1.745, -0.145, 0.22, 0.032, 0.055, carbon);
  mb.addBox(-0.152, 1.68, 0.01, 0.042, 0.095, 0.09, carbon);
  mb.addBox(0.152, 1.68, 0.01, 0.042, 0.095, 0.09, carbon);
  // Glowing cyan HUD visor wrapping across eyes (-Z)
  mb.addBox(0, 1.685, -0.148, 0.225, 0.068, 0.034, C.cyan, cyanE);

  // 4. Both arms raised in tactical firing/ready stance gripping Tactical Pulse Carbine
  // Left arm reaching forward to support handguard
  mb.addTube([-0.27, 1.38, -0.01], [-0.24, 1.18, -0.20], 0.064, 0.054, 5, navy);
  mb.addTube([-0.24, 1.18, -0.20], [-0.03, 1.24, -0.45], 0.052, 0.044, 5, navyDark);
  mb.addBox(-0.03, 1.24, -0.46, 0.082, 0.076, 0.085, bootCol);
  // Right arm holding pistol grip & trigger
  mb.addTube([0.27, 1.38, -0.01], [0.25, 1.16, -0.11], 0.064, 0.054, 5, navy);
  mb.addTube([0.25, 1.16, -0.11], [0.05, 1.21, -0.25], 0.052, 0.044, 5, navyDark);
  mb.addBox(0.05, 1.21, -0.26, 0.082, 0.076, 0.085, bootCol);

  // 5. Tactical Pulse Carbine / Stun Rifle extending along -Z (z = -0.12..-0.78)
  mb.addBox(0.03, 1.26, -0.15, 0.048, 0.095, 0.14, carbon);       // stock
  mb.addBox(0.02, 1.27, -0.36, 0.068, 0.105, 0.34, gunMetal);     // main receiver
  mb.addBox(0.02, 1.17, -0.25, 0.042, 0.11, 0.055, carbon);       // pistol grip
  mb.addBox(0.02, 1.16, -0.39, 0.042, 0.13, 0.062, navyDark);     // energy cell mag
  mb.addBox(0.02, 1.35, -0.34, 0.048, 0.052, 0.11, carbon);       // holo optic housing
  mb.addBox(0.02, 1.35, -0.395, 0.036, 0.034, 0.014, C.cyan, cyanE); // optic lens
  // Barrel shroud + twin glowing cyan pulse rails + glowing stun emitter tip
  mb.addTube([0.02, 1.28, -0.50], [0.02, 1.28, -0.76], 0.026, 0.022, 6, gunMetal);
  mb.addBox(-0.022, 1.28, -0.58, 0.016, 0.022, 0.30, C.cyan, cyanE);
  mb.addBox(0.062, 1.28, -0.58, 0.016, 0.022, 0.30, C.cyan, cyanE);
  mb.addOcta(0.02, 1.28, -0.78, 0.032, 0.032, 0.036, C.cyan, [0.55, 1.75, 2.25]);

  return mb.build();
}

// Rebuilt Sleek Glass-and-Neon Meridian Sky-Tram (3 articulated cars, ~23.4m along Z)
function tramMesh() {
  const mb = new MB();
  const body = [.92, .94, .97], dark = C.obsidian, glass = C.glass, metal = [.28, .32, .38], steel = C.titanium;
  for (let c = -1; c <= 1; c++) {
    const z = c * 7.25;
    mb.addBevelBox(0, 0.64, z, 2.40, 0.44, 6.66, 0.06, dark);
    mb.addFrustum(0, 0.86, z, 2.46, 6.62, 2.34, 6.56, 1.80, body);
    mb.addBox(0, 1.90, z, 2.42, 0.92, 6.36, dark);
    for (const sx of [-1, 1]) {
      for (let w = 0; w < 4; w++) {
        // Large luminous panoramic cabin windows with warm twilight interior glow
        mb.addBox(sx * 1.22, 1.92, z - 2.25 + w * 1.5, 0.04, 0.74, 1.30, [.08, .10, .15], [1.38, .92, .48]);
      }
      // Dual Neo-Tokyo neon meridian stripes (cyan + warm amber!)
      mb.addBox(sx * 1.24, 1.32, z, 0.04, 0.065, 6.48, C.cyan, C.neonCyan);
      mb.addBox(sx * 1.23, 1.18, z, 0.035, 0.055, 6.48, C.amber, [1.15, .68, .28]);
      mb.addBox(sx * 1.22, 0.72, z, 0.03, 0.05, 6.55, steel);
    }
    mb.addFrustum(0, 2.66, z, 2.34, 6.44, 1.88, 6.08, 0.28, metal);
    mb.addBevelBox(0, 3.00, z - 1.1, 1.40, 0.22, 1.84, 0.05, C.carbon);
    mb.addBevelBox(0, 3.00, z + 1.5, 1.28, 0.20, 1.44, 0.05, C.carbon);
    for (const sz of [-2.15, 2.15]) {
      mb.addBox(-1.04, 0.42, z + sz, 0.22, 0.26, 1.35, C.carbon);
      mb.addBox( 1.04, 0.42, z + sz, 0.22, 0.26, 1.35, C.carbon);
      mb.addTube([-1.14, 0.34, z + sz], [-0.94, 0.34, z + sz], 0.33, 0.33, 12, [.05, .055, .065]);
      mb.addTube([ 0.94, 0.34, z + sz], [ 1.14, 0.34, z + sz], 0.33, 0.33, 12, [.05, .055, .065]);
    }
    if (c < 1) {
      mb.addBox(0, 1.72, z + 3.62, 2.02, 1.62, 0.66, dark);
      for (let r = -2; r <= 2; r++) mb.addBox(0, 1.72, z + 3.62 + r * 0.13, 2.08, 1.68, 0.055, C.carbon);
    }
  }
  // Diamond scissor pantograph on center coach
  for (const sx of [-0.28, 0.28]) {
    mb.addTube([sx, 3.02, -0.45], [sx * 0.8, 3.66, 0.42], 0.036, 0.034, 6, metal);
    mb.addTube([sx * 0.8, 3.66, 0.42], [sx * 0.6, 4.20, -0.22], 0.032, 0.030, 6, metal);
  }
  mb.addBox(0, 4.22, -0.22, 1.46, 0.06, 0.12, steel);
  // Aerodynamic bullet nose cones on both ends (-Z front, +Z rear)
  for (const dir of [-1, 1]) {
    const z0 = dir * 10.52;
    const mkNose = (zOff, wB, wT, yB, yT) => [
      [-wB, yB, z0 + dir * zOff], [wB, yB, z0 + dir * zOff],
      [wT, yT, z0 + dir * zOff], [-wT, yT, z0 + dir * zOff]
    ];
    const noseRings = [
      mkNose(0.0,  1.23, 1.16, 0.56, 2.76),
      mkNose(0.58, 1.16, 1.02, 0.58, 2.52),
      mkNose(1.06, 1.02, 0.84, 0.64, 1.82),
      mkNose(1.30, 0.82, 0.68, 0.72, 1.22)
    ];
    if (dir < 0) noseRings.reverse();
    mb.addLoft(noseRings, body, [0, 0, 0], true, true, false);
    mb.addBox(0, 1.88, z0 + dir * 0.92, 1.86, 0.84, 0.14, glass);
    mb.addBevelBox(0, 2.40, z0 + dir * 0.68, 1.36, 0.17, 0.09, 0.02, C.cyan, C.neonCyan);
    mb.addBevelBox(0, 0.66, z0 + dir * 1.18, 1.76, 0.22, 0.16, 0.04, dark);
  }
  mb.addBevelBox(-0.62, 1.04, -11.74, 0.36, 0.16, 0.09, 0.02, C.warmEmit, [2.05, 1.65, 1.12]);
  mb.addBevelBox( 0.62, 1.04, -11.74, 0.36, 0.16, 0.09, 0.02, C.warmEmit, [2.05, 1.65, 1.12]);
  mb.addBevelBox(-0.62, 1.04,  11.74, 0.34, 0.15, 0.09, 0.02, C.crimson, C.neonRed);
  mb.addBevelBox( 0.62, 1.04,  11.74, 0.34, 0.15, 0.09, 0.02, C.crimson, C.neonRed);
  return mb.build();
}

// Rebuilt Destructible Street Prop: Glowing Cyber Bollard & Neon Barrier Cluster (ground y = 0)
function destructPropMesh() {
  const mb = new MB();
  const baseCol = C.carbon, steel = C.titanium, bodyCol = [.94, .95, .98];
  // Heavy octagonal weighted curb base + central smart cyber bollard
  mb.addCylinder(0, 0.0, 0, 0.24, 0.20, 0.14, 8, baseCol);
  mb.addCylinder(0, 0.14, 0, 0.125, 0.115, 0.78, 10, bodyCol);
  // High-contrast reflective hazard collars + bright glowing neon cyan beacon dome!
  mb.addCylinder(0, 0.34, 0, 0.128, 0.126, 0.12, 10, C.obsidian);
  mb.addCylinder(0, 0.56, 0, 0.126, 0.124, 0.12, 10, C.obsidian);
  mb.addTorus(0, 0.74, 0, 0.124, 0.022, 12, 5, 'y', C.amber, C.neonGold);
  mb.addCylinder(0, 0.90, 0, 0.112, 0.098, 0.12, 10, C.cyan, C.neonCyan);
  mb.addSphere(0, 1.02, 0, 0.096, 0.065, 0.096, 10, 6, C.cyan, C.neonCyan);
  // Side holographic traffic barrier winglet with steel brackets
  mb.addFilletBox(0.36, 0.48, 0.0, 0.56, 0.26, 0.08, 0.02, baseCol);
  mb.addBox(0.36, 0.48, -0.045, 0.48, 0.12, 0.015, C.amber, C.neonGold);
  mb.addBox(0.36, 0.48,  0.045, 0.48, 0.12, 0.015, C.amber, C.neonGold);
  mb.addTube([0.10, 0.60, 0], [0.16, 0.60, 0], 0.025, 0.025, 6, steel);
  mb.addTube([0.10, 0.36, 0], [0.16, 0.36, 0], 0.025, 0.025, 6, steel);
  mb.addCylinder(0.62, 0.0, 0, 0.12, 0.09, 0.58, 8, baseCol);
  return mb.build();
}

// Dynamic Traffic Signal Active Bulb Lens (radius = 0.125, centered at origin, tinted by instance color)
function signalBulbMesh() {
  const mb = new MB();
  mb.addSphere(0, 0, 0, 0.125, 0.125, 0.125, 12, 8, [1, 1, 1], [1.65, 1.65, 1.65]);
  return mb.build();
}

// Meridian Twilight Sightseeing Hot-Air Balloon (Pivot y = 0 is the gondola basket floor!)
function hotAirBalloonMesh() {
  const mb = new MB();
  const wicker = [.46, .31, .19], wickerDark = [.28, .18, .11], bronze = C.brass, gold = C.gold;
  const steel = C.titanium, iron = C.carbon, sandbag = [.68, .58, .44], leather = [.24, .16, .10];
  const cream = [.94, .92, .96], primary = [.88, .54, .34], throatCol = [.18, .15, .20];
  const cyanBandE = [.32, 1.08, 1.42], goldBandE = [1.28, .82, .30], lanternE = [1.55, .96, .38];

  // 1. GONDOLA OBSERVATION BASKET (y = 0..1.15m, ~3.0m x 3.0m, floor top surface at y = 0.0)
  mb.addBevelBox(0, -0.09, 0, 3.06, 0.18, 3.06, 0.05, wickerDark);
  mb.addBox(0, -0.005, 0, 2.76, 0.02, 2.76, C.wood); // warm timber observation deck floor
  // Subtle underside steel skids & bronze corner bumpers
  for (const sx of [-1.22, 1.22]) {
    mb.addTube([sx, -0.20, -1.42], [sx, -0.20, 1.42], 0.045, 0.045, 6, iron);
  }
  // 4 beveled woven lower side panels (y = 0..0.72m) with bronze horizontal trim strips
  const halfB = 1.44;
  mb.addBevelBox(0, 0.36, -halfB, 2.94, 0.72, 0.14, 0.03, wicker);
  mb.addBevelBox(0, 0.36,  halfB, 2.94, 0.72, 0.14, 0.03, wicker);
  mb.addBevelBox(-halfB, 0.36, 0, 0.14, 0.72, 2.94, 0.03, wicker);
  mb.addBevelBox( halfB, 0.36, 0, 0.14, 0.72, 2.94, 0.03, wicker);
  for (const ty of [0.12, 0.42, 0.71]) {
    mb.addBox(0, ty, -halfB - 0.075, 2.98, 0.045, 0.03, bronze);
    mb.addBox(0, ty,  halfB + 0.075, 2.98, 0.045, 0.03, bronze);
    mb.addBox(-halfB - 0.075, ty, 0, 0.03, 0.045, 2.98, bronze);
    mb.addBox( halfB + 0.075, ty, 0, 0.03, 0.045, 2.98, bronze);
  }
  // 4 corner posts (y = -0.06..1.18m), mid stanchions & open upper viewing rails (y = 0.72..1.15m)
  const corners = [[-halfB, -halfB], [halfB, -halfB], [halfB, halfB], [-halfB, halfB]];
  for (const [cx, cz] of corners) {
    mb.addTube([cx, -0.08, cz], [cx, 1.20, cz], 0.068, 0.058, 8, bronze);
    mb.addSphere(cx, 1.21, cz, 0.072, 0.055, 0.072, 8, 6, gold);
    // Warm glowing cyber-vintage corner lantern
    const lx = cx * 1.07, lz = cz * 1.07;
    mb.addTube([cx, 1.14, cz], [lx, 1.22, lz], 0.022, 0.018, 5, iron);
    mb.addCylinder(lx, 1.20, lz, 0.065, 0.052, 0.05, 8, bronze);
    mb.addSphere(lx, 1.31, lz, 0.095, 0.115, 0.095, 10, 7, C.amber, lanternE);
    mb.addCylinder(lx, 1.40, lz, 0.092, 0.032, 0.07, 8, iron);
  }
  // Open viewing handrails (upper y = 1.14m, mid y = 0.94m) + mid-span stanchions
  for (const ry of [0.94, 1.14]) {
    const rr = ry > 1.0 ? 0.040 : 0.024;
    const rc = ry > 1.0 ? gold : bronze;
    mb.addTube([-halfB, ry, -halfB], [ halfB, ry, -halfB], rr, rr, 6, rc);
    mb.addTube([ halfB, ry, -halfB], [ halfB, ry,  halfB], rr, rr, 6, rc);
    mb.addTube([ halfB, ry,  halfB], [-halfB, ry,  halfB], rr, rr, 6, rc);
    mb.addTube([-halfB, ry,  halfB], [-halfB, ry, -halfB], rr, rr, 6, rc);
  }
  for (const [mx, mz] of [[0, -halfB], [0, halfB], [-halfB, 0], [halfB, 0]]) {
    mb.addTube([mx, 0.70, mz], [mx, 1.14, mz], 0.030, 0.028, 6, bronze);
  }
  // External ballast sandbags hung along outer basket walls (2 per side)
  for (const off of [-0.68, 0.68]) {
    for (const s of [-1, 1]) {
      const bx = off, bz = s * (halfB + 0.16);
      mb.addSphere(bx, 0.42, bz, 0.16, 0.21, 0.13, 8, 6, sandbag);
      mb.addTube([bx, 0.58, bz], [bx, 0.72, s * halfB], 0.018, 0.016, 5, leather);
      const bx2 = s * (halfB + 0.16), bz2 = off;
      mb.addSphere(bx2, 0.42, bz2, 0.13, 0.21, 0.16, 8, 6, sandbag);
      mb.addTube([bx2, 0.58, bz2], [s * halfB, 0.72, bz2], 0.018, 0.016, 5, leather);
    }
  }

  // 2. OVERHEAD BURNER SUPPORT FRAME (y = 2.6..3.8m) + DUAL BRASS BURNERS + FLAME CORE (y = 4.2m)
  const fLow = 0.72, fHi = 0.64;
  for (const [cx, cz] of corners) {
    const sx = Math.sign(cx), sz = Math.sign(cz);
    mb.addSweptTube([
      [cx, 1.15, cz], [sx * fLow, 2.65, sz * fLow], [sx * fHi, 3.74, sz * fHi]
    ], 0.038, 0.032, 6, steel);
  }
  for (const [fy, fr] of [[2.65, fLow], [3.74, fHi]]) {
    mb.addTube([-fr, fy, -fr], [ fr, fy, -fr], 0.034, 0.034, 6, iron);
    mb.addTube([ fr, fy, -fr], [ fr, fy,  fr], 0.034, 0.034, 6, iron);
    mb.addTube([ fr, fy,  fr], [-fr, fy,  fr], 0.034, 0.034, 6, iron);
    mb.addTube([-fr, fy,  fr], [-fr, fy, -fr], 0.034, 0.034, 6, iron);
  }
  // Crossbars & dual brass burner nozzles at y = 3.55..3.94m
  mb.addTube([-fHi, 3.72, 0], [fHi, 3.72, 0], 0.032, 0.032, 6, iron);
  mb.addTube([0, 3.72, -fHi], [0, 3.72, fHi], 0.032, 0.032, 6, iron);
  for (const bx of [-0.26, 0.26]) {
    mb.addCylinder(bx, 3.48, 0, 0.14, 0.18, 0.36, 10, bronze);
    mb.addTorus(bx, 3.84, 0, 0.17, 0.028, 12, 5, 'y', gold);
    mb.addCylinder(bx, 3.84, 0, 0.10, 0.07, 0.12, 8, steel);
  }
  // Bright warm glowing burner flame core at y = 4.2m (emis = [1.8, 1.05, 0.35])
  const flameE = [1.8, 1.05, 0.35];
  mb.addSphere(0, 4.18, 0, 0.36, 0.44, 0.36, 12, 8, [1.0, .82, .42], flameE);
  mb.addSphere(0, 4.42, 0, 0.22, 0.36, 0.22, 10, 7, [1.0, .92, .68], flameE);

  // 3. SUSPENSION RIGGING: 8 taut steel cables from basket rim (y = 1.15m) to throat & equator (y = 4.6..10.5m)
  const throatR = 1.42, eqRigR = 5.42;
  for (let i = 0; i < 4; i++) {
    // 4 corner cables up to balloon throat load ring (y = 4.65m)
    const aCorner = (i / 4) * TAU + Math.PI * 0.25;
    const bx = Math.sign(Math.cos(aCorner)) * halfB;
    const bz = Math.sign(Math.sin(aCorner)) * halfB;
    mb.addTube([bx, 1.15, bz], [Math.cos(aCorner) * throatR, 4.65, Math.sin(aCorner) * throatR], 0.022, 0.018, 5, steel);
    // 4 mid-rim cables fanning out to balloon lower equator load band (y = 10.5m)
    const aMid = (i / 4) * TAU;
    mb.addTube([Math.cos(aMid) * halfB, 1.15, Math.sin(aMid) * halfB], [Math.cos(aMid) * eqRigR, 10.5, Math.sin(aMid) * eqRigR], 0.020, 0.016, 5, steel);
  }
  // Throat load ring collar
  mb.addTorus(0, 4.65, 0, throatR, 0.055, 18, 6, 'y', bronze);

  // 4. BALLOON ENVELOPE (y = 4.6..17.8m, max radius ~5.8m around y = 12.2m, 18-segment multi-band teardrop)
  const envProfile = [
    [1.38, 4.60], [1.62, 5.20], [2.16, 6.00], [2.88, 7.00],
    [3.68, 8.10], [4.46, 9.20], [5.14, 10.15], [5.44, 10.55],
    [5.64, 11.05], [5.80, 11.80], [5.82, 12.25], [5.76, 12.75],
    [5.54, 13.55], [5.08, 14.55], [4.34, 15.55], [3.34, 16.45],
    [2.12, 17.15], [0.92, 17.62], [0.04, 17.80]
  ];
  const bands = [
    { i0: 0,  i1: 2,  col: throatCol, emit: [0, 0, 0] },           // Nomex heat-shield throat skirt
    { i0: 2,  i1: 4,  col: cream,     emit: [0, 0, 0] },           // Lower twilight cream band
    { i0: 4,  i1: 6,  col: primary,   emit: [0, 0, 0] },           // Lower tintable primary band
    { i0: 6,  i1: 7,  col: C.cyan,    emit: cyanBandE },           // Glowing neon cyan lower meridian accent
    { i0: 7,  i1: 10, col: cream,     emit: [0, 0, 0] },           // Equatorial twilight cream band
    { i0: 10, i1: 11, col: C.amber,   emit: goldBandE },           // Glowing neon gold upper meridian accent
    { i0: 11, i1: 14, col: primary,   emit: [0, 0, 0] },           // Upper dome tintable primary band
    { i0: 14, i1: 16, col: cream,     emit: [0, 0, 0] },           // Upper twilight cream band
    { i0: 16, i1: 18, col: primary,   emit: [0, 0, 0] }            // Crown cap tintable primary band
  ];
  for (const b of bands) {
    const segProf = envProfile.slice(b.i0, b.i1 + 1);
    mb.addLathe(0, 0, 0, segProf, 18, b.col, b.emit, false);
  }
  // 9 subtle vertical meridian load-tape ribs spanning from throat to crown for crisp hot-air balloon silhouette
  for (let g = 0; g < 9; g++) {
    const a = (g / 9) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const ribPts = [];
    for (let k = 0; k < envProfile.length; k += 2) {
      const [r, py] = envProfile[k];
      ribPts.push([ca * (r + 0.03), py, sa * (r + 0.03)]);
    }
    mb.addSweptTube(ribPts, 0.034, 0.024, 4, g % 2 === 0 ? bronze : iron, [0, 0, 0], false);
  }
  // Equatorial reinforcement rings & crown deflation cap finial
  mb.addTorus(0, 10.55, 0, 5.47, 0.055, 24, 5, 'y', bronze);
  mb.addTorus(0, 12.25, 0, 5.85, 0.055, 24, 5, 'y', gold);
  mb.addCylinder(0, 17.64, 0, 0.78, 0.42, 0.24, 12, bronze);
  mb.addSphere(0, 17.92, 0, 0.20, 0.20, 0.20, 10, 6, C.amber, goldBandE);
  return mb.build();
}
