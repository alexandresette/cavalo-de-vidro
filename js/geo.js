// Ferramentas de geometria: campos de distância (SDF), malha por surface nets, tubos de raio variável.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const merge = (list) => mergeGeometries(list.filter(Boolean).map(g => g.index ? g.toNonIndexed() : g), false);

// ---------- primitivas SDF: cada uma devolve { f(x,y,z), bb:[x0,y0,z0,x1,y1,z1] } ----------
function sdRC(px, py, pz, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz;
  if (l2 < 1e-10) return Math.hypot(px - ax, py - ay, pz - az) - Math.max(r1, r2);
  const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const cx = pax * l2 - bax * y, cy = pay * l2 - bay * y, cz = paz * l2 - baz * y;
  const x2 = cx * cx + cy * cy + cz * cz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// cone arredondado entre a e b; zs achata (<1) ou alarga (>1) no eixo z; sym espelha em z
export function rc(a, b, r1, r2 = r1, zs = 1, sym = false) {
  const zc = (a[2] + b[2]) / 2, az = zc + (a[2] - zc) / zs, bz = zc + (b[2] - zc) / zs, m = Math.min(1, zs);
  const rm = Math.max(r1, r2), zr = rm * Math.max(zs, 1);
  const bb = [Math.min(a[0] - r1, b[0] - r2), Math.min(a[1] - r1, b[1] - r2), Math.min(a[2], b[2]) - zr,
              Math.max(a[0] + r1, b[0] + r2), Math.max(a[1] + r1, b[1] + r2), Math.max(a[2], b[2]) + zr];
  const g = (x, y, z) => sdRC(x, y, zc + (z - zc) / zs, a[0], a[1], az, b[0], b[1], bz, r1, r2) * m;
  return symm({ f: g, bb }, sym);
}
export function el(c, r, sym = false) {
  const m = Math.min(r[0], r[1], r[2]);
  const f = (x, y, z) => {
    const dx = (x - c[0]) / r[0], dy = (y - c[1]) / r[1], dz = (z - c[2]) / r[2];
    return (Math.sqrt(dx * dx + dy * dy + dz * dz) - 1) * m;
  };
  return symm({ f, bb: [c[0] - r[0], c[1] - r[1], c[2] - r[2], c[0] + r[0], c[1] + r[1], c[2] + r[2]] }, sym);
}
export const fn = (f, bb = null) => ({ f, bb });
function symm(p, sym) {
  if (!sym) return p;
  const f = p.f, z = Math.max(Math.abs(p.bb[2]), Math.abs(p.bb[5]));
  return { f: (x, y, zz) => f(x, y, Math.abs(zz)), bb: [p.bb[0], p.bb[1], -z, p.bb[3], p.bb[4], z] };
}
// cadeia de cones passando por pontos [x,y,z,r]
export function chain(pts, zs = 1, sym = false) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) out.push(rc(pts[i], pts[i + 1], pts[i][3], pts[i + 1][3], zs, sym));
  return out;
}

const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

export class Field {
  constructor(bbox, cell) {
    this.o = [bbox[0], bbox[1], bbox[2]]; this.cell = cell;
    this.nx = Math.ceil((bbox[3] - bbox[0]) / cell) + 1;
    this.ny = Math.ceil((bbox[4] - bbox[1]) / cell) + 1;
    this.nz = Math.ceil((bbox[5] - bbox[2]) / cell) + 1;
    this.d = new Float32Array(this.nx * this.ny * this.nz).fill(1e3);
  }
  _range(bb, pad) {
    const { o, cell, nx, ny, nz } = this;
    if (!bb) return [0, 0, 0, nx - 1, ny - 1, nz - 1];
    const lo = (v, i) => Math.max(0, Math.floor((v - pad - o[i]) / cell));
    const hi = (v, i, n) => Math.min(n - 1, Math.ceil((v + pad - o[i]) / cell));
    return [lo(bb[0], 0), lo(bb[1], 1), lo(bb[2], 2), hi(bb[3], 0, nx), hi(bb[4], 1, ny), hi(bb[5], 2, nz)];
  }
  _apply(p, k, op) {
    const { o, cell, nx, ny, d } = this;
    const r = this._range(op === 'int' ? null : p.bb, k + 2 * cell);
    for (let kz = r[2]; kz <= r[5]; kz++) { const z = o[2] + kz * cell;
      for (let j = r[1]; j <= r[4]; j++) { const y = o[1] + j * cell; let q = r[0] + j * nx + kz * nx * ny;
        for (let i = r[0]; i <= r[3]; i++, q++) {
          const v = p.f(o[0] + i * cell, y, z);
          d[q] = op === 'add' ? smin(d[q], v, k) : op === 'sub' ? smax(d[q], -v, k) : smax(d[q], v, k);
        } } }
    return this;
  }
  add(ps, k = 0.03) { [ps].flat().forEach(p => this._apply(p, k, 'add')); return this; }
  sub(ps, k = 0.01) { [ps].flat().forEach(p => this._apply(p, k, 'sub')); return this; }
  int(ps, k = 0.01) { [ps].flat().forEach(p => this._apply(p, k, 'int')); return this; }

  // surface nets: um vértice por célula cortada pela superfície, quads entre células vizinhas
  mesh() {
    const { nx, ny, nz, o, cell, d } = this, nxy = nx * ny;
    const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
    const cOff = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
    const cPos = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const v = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const q = i + j * nx + k * nxy; let mask = 0;
      for (let c = 0; c < 8; c++) { v[c] = d[q + cOff[c]]; if (v[c] < 0) mask |= 1 << c; }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of edges) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]), A = cPos[a], B = cPos[b];
        sx += A[0] + t * (B[0] - A[0]); sy += A[1] + t * (B[1] - A[1]); sz += A[2] + t * (B[2] - A[2]); n++;
      }
      vid[q] = pos.length / 3;
      pos.push(o[0] + (i + sx / n) * cell, o[1] + (j + sy / n) * cell, o[2] + (k + sz / n) * cell);
    }
    const st = [1, nx, nxy];
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const q = i + j * nx + k * nxy, d0 = d[q];
      for (let a = 0; a < 3; a++) {
        const d1 = d[q + st[a]];
        if ((d0 < 0) === (d1 < 0)) continue;
        const u = st[(a + 1) % 3], w = st[(a + 2) % 3];
        const A = vid[q], B = vid[q - u], C = vid[q - u - w], D = vid[q - w];
        if (A < 0 || B < 0 || C < 0 || D < 0) continue;
        if (d0 < 0) idx.push(A, B, C, A, C, D); else idx.push(A, C, B, A, D, C);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    // confere a orientação por um triângulo: a normal deve apontar para fora (campo crescente)
    if (idx.length) {
      const P = (n) => new THREE.Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
      const a = P(idx[0]), b = P(idx[1]), c = P(idx[2]);
      const nrm = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), m = a.clone().add(b).add(c).divideScalar(3);
      if (this.sample(m.x + nrm.x * cell, m.y + nrm.y * cell, m.z + nrm.z * cell) < this.sample(m.x - nrm.x * cell, m.y - nrm.y * cell, m.z - nrm.z * cell)) {
        for (let t = 0; t < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
        g.setIndex(idx);
      }
    }
    g.computeVertexNormals();
    return g;
  }
  sample(x, y, z) {
    const { o, cell, nx, ny, nz, d } = this;
    const i = Math.min(nx - 1, Math.max(0, Math.round((x - o[0]) / cell)));
    const j = Math.min(ny - 1, Math.max(0, Math.round((y - o[1]) / cell)));
    const k = Math.min(nz - 1, Math.max(0, Math.round((z - o[2]) / cell)));
    return d[i + j * nx + k * nx * ny];
  }
}

// malha direta de uma lista de primitivas
export function blob(prims, { cell = 0.01, k = 0.02, pad = 0.03, sub = null, int = null, ks = 0.01 } = {}) {
  const ps = [prims].flat(), bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const p of ps) for (let i = 0; i < 3; i++) { bb[i] = Math.min(bb[i], p.bb[i] - pad); bb[i + 3] = Math.max(bb[i + 3], p.bb[i + 3] + pad); }
  const f = new Field(bb, cell).add(ps, k);
  if (sub) f.sub(sub, ks);
  if (int) f.int(int, ks);
  return f.mesh();
}

// ---------- tubo de raio variável ao longo de uma curva ----------
// pts: [[x,y,z],...]; radius: número, função(t) ou lista (interpolada)
export function tube(pts, radius = 0.01, { segs = 0, radial = 10, flat = 1, tension = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', tension);
  const n = segs || Math.max(8, Math.round(curve.getLength() / 0.012));
  const R = typeof radius === 'function' ? radius : Array.isArray(radius)
    ? (t) => { const x = t * (radius.length - 1), i = Math.min(radius.length - 2, Math.floor(x)), f = x - i; const s = f * f * (3 - 2 * f); return radius[i] * (1 - s) + radius[i + 1] * s; }
    : () => radius;
  const fr = curve.computeFrenetFrames(n, false), pos = [], idx = [], P = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n; curve.getPointAt(t, P); const r = R(t), N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j < radial; j++) {
      const a = j / radial * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * flat;
      pos.push(P.x + N.x * c + B.x * s, P.y + N.y * c + B.y * s, P.z + N.z * c + B.z * s);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b = i * radial + (j + 1) % radial, c = a + radial, d = b + radial;
    idx.push(a, c, b, b, c, d);
  }
  for (const [ring, t, flip] of [[0, 0, false], [n, 1, true]]) {   // tampas
    curve.getPointAt(t, P); const ci = pos.length / 3; pos.push(P.x, P.y, P.z);
    for (let j = 0; j < radial; j++) { const a = ring * radial + j, b = ring * radial + (j + 1) % radial; flip ? idx.push(ci, a, b) : idx.push(ci, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function mirrorZ(g) {
  const m = g.clone(); const p = m.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i));
  if (m.index) { const a = m.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
  else { const a = p.array; for (let i = 0; i < a.length; i += 9) for (let c = 0; c < 3; c++) { const t = a[i + 3 + c]; a[i + 3 + c] = a[i + 6 + c]; a[i + 6 + c] = t; } }
  m.computeVertexNormals(); return m;
}
export const both = (g) => merge([g, mirrorZ(g)]);
export const mz = (pts) => pts.map(p => [p[0], p[1], -p[2], ...p.slice(3)]);

// caixa afilada orientada: da base 'a' ao topo 'b', largura w (eixo z), comprimento l (ao longo de 'dir')
export function blade(a, b, w, l, taper = 0.6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), up = B.clone().sub(A), h = up.length(); up.normalize();
  const zAx = new THREE.Vector3(0, 0, 1), xAx = new THREE.Vector3().crossVectors(up, zAx).normalize();
  const g = new THREE.BoxGeometry(l, h, w, 1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) { p.setX(i, p.getX(i) * taper); p.setZ(i, p.getZ(i) * taper); } }
  const m = new THREE.Matrix4().makeBasis(xAx, up, zAx).setPosition(A.clone().add(B).multiplyScalar(0.5));
  g.applyMatrix4(m); g.computeVertexNormals(); return g;
}
// placa a partir de um polígono 3D (leque a partir do centro), com espessura ao longo da normal média
export function plate(poly, th = 0.012) {
  const P = poly.map(p => new THREE.Vector3(...p)), c = P.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(P.length);
  const n = new THREE.Vector3(); for (let i = 0; i < P.length; i++) n.add(P[i].clone().sub(c).cross(P[(i + 1) % P.length].clone().sub(c)));
  n.normalize().multiplyScalar(th / 2);
  const pos = [], N = P.length, push = (v) => pos.push(v.x, v.y, v.z);
  const top = P.map(p => p.clone().add(n)), bot = P.map(p => p.clone().sub(n)), ct = c.clone().add(n), cb = c.clone().sub(n);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N;
    push(ct); push(top[i]); push(top[j]); push(cb); push(bot[j]); push(bot[i]);
    push(top[i]); push(bot[i]); push(bot[j]); push(top[i]); push(bot[j]); push(top[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
