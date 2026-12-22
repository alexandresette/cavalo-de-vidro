// Anatomia do cavalo em coordenadas do animal (metros):
// x = cranial (+) / caudal (-), y = altura a partir do solo, z = direita (+) / esquerda (-).
// Posições e relações seguem a anatomia; as formas são esquemáticas.
import * as THREE from 'three';
import { Field, rc, el, fn, chain, blob, tube, mirrorZ, both, mz, merge, blade, plate } from './geo.js';

export const SISTEMAS = [
  { id: 'esq', nome: 'Esqueleto', cor: '#e9e0c9' },
  { id: 'dig', nome: 'Digestório', cor: '#dc8f62' },
  { id: 'resp', nome: 'Respiratório', cor: '#f0a3b6' },
  { id: 'circ', nome: 'Circulatório', cor: '#e2503f' },
  { id: 'nerv', nome: 'Nervoso', cor: '#f3d64a' },
  { id: 'uro', nome: 'Urogenital', cor: '#b98fd8' },
];

const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- pele (corpo de vidro)
export function corpo() {
  const S = true, f = new Field([-1.45, -0.02, -0.5, 1.85, 2.22, 0.5], 0.0165), k = 0.05;
  f.add([
    rc([0.22, 1.18, 0], [-0.25, 1.18, 0], 0.40, 0.41, 0.86), rc([-0.25, 1.18, 0], [-0.72, 1.245, 0], 0.41, 0.355, 0.9), rc([1.20, 1.74, 0], [1.30, 1.655, 0], 0.12, 0.105, 0.95), rc([0.05, 1.09, 0], [-0.60, 1.13, 0], 0.30, 0.30, 1.14),
    rc([-0.72, 1.25, 0], [-0.98, 1.27, 0], 0.33, 0.27, 0.9), rc([0.36, 1.44, 0], [0.05, 1.47, 0], 0.15, 0.10, 0.45),
    rc([0.42, 1.26, 0], [0.85, 1.54, 0], 0.31, 0.225, 0.56), rc([0.85, 1.54, 0], [1.17, 1.82, 0], 0.225, 0.155, 0.6),
    rc([1.25, 1.89, 0], [1.40, 1.72, 0], 0.13, 0.135, 0.82), rc([1.40, 1.72, 0], [1.64, 1.49, 0], 0.135, 0.08, 0.78),
    rc([1.64, 1.49, 0], [1.70, 1.44, 0], 0.075, 0.064, 0.85), rc([1.30, 1.68, 0], [1.50, 1.55, 0], 0.098, 0.072, 0.82),
    rc([0.30, 1.42, 0.13], [0.53, 1.12, 0.17], 0.14, 0.15, 1, S), rc([0.52, 1.10, 0.10], [0.45, 0.95, 0.10], 0.13, 0.10, 1, S),
    rc([-0.86, 1.25, 0.17], [-0.76, 0.98, 0.17], 0.25, 0.15, 1, S), rc([-1.05, 1.22, 0.12], [-0.98, 0.92, 0.15], 0.17, 0.10, 1, S),
  ], k);
  f.add([
    rc([0.40, 0.98, 0.17], [0.385, 0.52, 0.17], 0.105, 0.055, 1, S), rc([0.38, 0.50, 0.17], [0.38, 0.44, 0.17], 0.068, 0.062, 1, S),
    rc([0.385, 0.44, 0.17], [0.38, 0.22, 0.17], 0.05, 0.048, 1, S), rc([0.378, 0.215, 0.17], [0.385, 0.195, 0.17], 0.06, 0.056, 1, S),
    rc([0.39, 0.19, 0.17], [0.45, 0.09, 0.17], 0.05, 0.052, 1, S), rc([0.45, 0.085, 0.17], [0.49, 0.03, 0.17], 0.055, 0.068, 1, S),
    rc([-0.77, 0.97, 0.17], [-1.08, 0.63, 0.16], 0.135, 0.065, 1, S), rc([-1.09, 0.62, 0.16], [-1.105, 0.56, 0.16], 0.065, 0.058, 1, S),
    rc([-1.10, 0.63, 0.16], [-1.17, 0.70, 0.16], 0.045, 0.034, 1, S), rc([-1.10, 0.56, 0.16], [-1.075, 0.27, 0.16], 0.052, 0.05, 1, S),
    rc([-1.078, 0.265, 0.16], [-1.07, 0.245, 0.16], 0.062, 0.058, 1, S), rc([-1.065, 0.24, 0.16], [-1.0, 0.10, 0.16], 0.051, 0.053, 1, S),
    rc([-1.0, 0.09, 0.16], [-0.96, 0.03, 0.16], 0.055, 0.068, 1, S),
    rc([1.21, 2.00, 0.07], [1.18, 2.13, 0.085], 0.036, 0.012, 1, S),
    rc([-1.02, 1.42, 0], [-1.22, 1.32, 0], 0.06, 0.05), rc([-1.22, 1.32, 0], [-1.30, 0.78, 0], 0.05, 0.07), rc([-1.30, 0.78, 0], [-1.28, 0.50, 0], 0.07, 0.02),
  ], 0.03);
  f.int(fn((x, y) => 0.004 - y), 0.002);
  return f.mesh();
}

// ---------------------------------------------------------------- coluna
const VERT = [];   // { reg, c:[x,y], t:[tx,ty] cranial, n:[nx,ny] dorsal }
(function coluna() {
  const pts = [];
  [[1.20, 1.88], [1.12, 1.80], [1.02, 1.68], [0.92, 1.55], [0.82, 1.43], [0.72, 1.33], [0.63, 1.27]].forEach(p => pts.push(['C', p]));
  for (let i = 0; i < 18; i++) pts.push(['T', [0.555 - 0.055 * i, 1.25 + 0.11 * Math.pow(i / 17, 0.8)]]);
  for (let i = 0; i < 6; i++) pts.push(['L', [-0.445 - 0.065 * i, 1.37 + 0.005 * i]]);
  for (let i = 0; i < 5; i++) pts.push(['S', [-0.835 - 0.044 * i, 1.40 - 0.006 * i]]);
  const cd = new THREE.CatmullRomCurve3([[-1.06, 1.365], [-1.13, 1.33], [-1.20, 1.27], [-1.25, 1.18], [-1.28, 1.07], [-1.295, 0.95]].map(p => new THREE.Vector3(p[0], p[1], 0)));
  for (let i = 0; i < 16; i++) { const p = cd.getPointAt(i / 15); pts.push(['Cd', [p.x, p.y]]); }
  pts.forEach(([reg, c], i) => {
    const a = pts[Math.max(0, i - 1)][1], b = pts[Math.min(pts.length - 1, i + 1)][1];
    let tx = a[0] - b[0], ty = a[1] - b[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
    VERT.push({ reg, c, t: [tx, ty], n: [-ty, tx], len: l / (i === 0 || i === pts.length - 1 ? 1 : 2) });
  });
})();
const regiao = (r) => VERT.filter(v => v.reg === r);
const canal = (v, off = 0.04) => [v.c[0] + v.n[0] * off, v.c[1] + v.n[1] * off, 0];

function cyl(c, t, r, len) {
  const g = new THREE.CylinderGeometry(r, r, len, 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(t[0], t[1], 0)));
  g.translate(c[0], c[1], c[2] || 0); return g;
}
function box(c, s, t) {
  const g = new THREE.BoxGeometry(s[0], s[1], s[2]); g.rotateZ(Math.atan2(t[1], t[0])); g.translate(c[0], c[1], c[2] || 0); return g;
}
function vertebra(v, rb, spH, spTilt, tw = 0, tdy = 0, spW = 0.012) {
  const { c, t, n, len } = v, parts = [cyl(c, t, rb, len * 0.86), cyl([c[0] + n[0] * (rb + 0.012), c[1] + n[1] * (rb + 0.012)], t, rb * 0.78, len * 0.7)];
  if (spH > 0) {
    const b = [c[0] + n[0] * (rb + 0.02), c[1] + n[1] * (rb + 0.02), 0];
    parts.push(blade(b, [b[0] + n[0] * spH + t[0] * spTilt, b[1] + n[1] * spH + t[1] * spTilt, 0], spW, len * 0.72, 0.7));
  }
  if (tw > 0) for (const s of [1, -1]) parts.push(box([c[0] + n[0] * tdy, c[1] + n[1] * tdy, s * (rb + tw / 2)], [len * 0.62, 0.012, tw], t));
  return parts;
}
const TH = [.07, .12, .17, .22, .24, .235, .21, .185, .16, .14, .125, .115, .11, .105, .10, .10, .10, .10];

// ---------------------------------------------------------------- ossos longos e costelas
function osso(a, b, rs, rp, rd) {
  const g = (t) => Math.exp(-Math.pow(t / 0.17, 2));
  return tube([a, b], (t) => rs + (rp - rs) * g(t) + (rd - rs) * g(1 - t), { segs: 22, radial: 12 });
}
function costela(i, s) {
  const v = regiao('T')[i - 1], x = v.c[0], y = v.c[1];
  let w = 0.085 + 0.22 * sm((i - 1) / 9); if (i > 15) w -= 0.012 * (i - 15);
  let xe, ye, ze;
  if (i <= 8) { const u = (i - 1) / 7; xe = lerp(0.50, 0.10, u); ye = lerp(0.94, 0.835, u); ze = 0.035; }
  else { const u = (i - 8) / 10; xe = lerp(0.04, -0.50, u); ye = lerp(0.86, 1.16, Math.pow(u, 1.15)); ze = lerp(0.17, 0.27, Math.pow(u, 0.7)); }
  return tube([[x + 0.015, y, s * 0.035], [x - 0.012, y + 0.004, s * w * 0.62], [lerp(x, xe, 0.45) - 0.02, lerp(y, ye, 0.45), s * w],
    [lerp(x, xe, 0.8) - 0.01, lerp(y, ye, 0.8), s * lerp(w, ze, 0.55)], [xe, ye, s * ze]], [0.012, 0.012, 0.011, 0.009, 0.008], { radial: 7, flat: 0.75 });
}

// ---------------------------------------------------------------- diafragma (superfície que separa tórax e abdome)
const DC = [-0.32, 0.95], DR = [0.52, 0.46, 0.33], DS = 0.6;
function E(x, y, z) {   // < 0 = lado abdominal
  const dx = (x - DC[0] + DS * Math.max(0, y - DC[1])) / DR[0], dy = (y - DC[1]) / DR[1], dz = z / DR[2];
  return (Math.sqrt(dx * dx + dy * dy + dz * dz) - 1) * 0.33;
}
const cavT = () => [rc([0.42, 1.07, 0], [0.0, 1.05, 0], 0.13, 0.235, 1.15), rc([0.0, 1.05, 0], [-0.45, 1.08, 0], 0.235, 0.22, 1.2)];
const CORACAO = [[0.36, 1.08, -0.015], [0.28, 0.93, -0.03]];

function pulmao(lado) {   // construído à direita; o esquerdo tem incisura cardíaca maior e é espelhado
  const f = new Field([-0.32, 0.82, -0.02, 0.60, 1.33, 0.34], 0.011).add(cavT(), 0.03);
  f.int(fn((x, y, z) => -E(x, y, z) + 0.012), 0.012).int(fn((x, y, z) => 0.022 - z), 0.012);
  f.int(fn((x, y) => (0.90 + 0.30 * Math.max(0, x - 0.05)) - y), 0.03);   // margem ventral oblíqua
  if (lado < 0) f.sub(el([0.31, 0.97, 0.21], [0.115, 0.125, 0.13]), 0.02);   // incisura cardíaca
  const extra = lado < 0 ? 0.035 : 0.012;
  f.sub(rc([CORACAO[0][0], CORACAO[0][1], 0.0], [CORACAO[1][0], CORACAO[1][1], 0.0], 0.10 + extra, 0.05 + extra), 0.015);
  const g = f.mesh(); return lado < 0 ? mirrorZ(g) : g;
}

// ---------------------------------------------------------------- curvas dos intestinos
function jejuno() {
  const p = [];
  for (let i = 0; i <= 300; i++) { const t = i / 300, a = Math.PI * 2;
    p.push([lerp(-0.33, -0.62, t) + 0.035 * Math.sin(a * 24 * t) + 0.02 * Math.sin(a * 5 * t),
      1.172 + 0.052 * Math.sin(a * 10 * t + 0.9 * Math.sin(a * 3 * t)),
      -0.075 + 0.105 * Math.cos(a * 10 * t + 0.6 * Math.sin(a * 4 * t))]); }
  return p;
}
function colonMenor() {
  const p = [[-0.42, 1.195, -0.06]];
  for (let i = 0; i <= 60; i++) { const t = i / 60, a = Math.PI * 2;
    p.push([lerp(-0.50, -0.80, t) + 0.03 * Math.sin(a * 6 * t), 1.20 + 0.045 * Math.sin(a * 4 * t + 1) + 0.05 * t, -0.11 * (1 - t * 0.85) + 0.05 * Math.cos(a * 4 * t)]); }
  return p;
}

// ---------------------------------------------------------------- estruturas
const R = 0.17, H = 0.16;   // afastamento lateral dos membros torácico e pélvico
export const ESTRUTURAS = [
  // ============ ESQUELETO ============
  { id: 'cranio', sys: 'esq', nome: 'Crânio', lat: 'Cranium',
    desc: 'Longo e estreito: os ossos da face ocupam cerca de dois terços do comprimento, para alojar os dentes molares de coroa alta e os seios paranasais. A órbita é completa, fechada por uma barra óssea.',
    clin: 'A crista facial é o ponto de referência para trepanar os seios maxilares e para o bloqueio do nervo infraorbitário.',
    geo: () => blob([rc([1.285, 1.875, 0], [1.36, 1.80, 0], 0.07, 0.065, 0.95), rc([1.36, 1.80, 0], [1.60, 1.55, 0], 0.068, 0.04, 0.85),
      rc([1.60, 1.55, 0], [1.675, 1.475, 0], 0.038, 0.03, 0.9), rc([1.33, 1.83, 0.07], [1.42, 1.76, 0.075], 0.018, 0.018, 1, true),
      rc([1.42, 1.75, 0.07], [1.50, 1.67, 0.058], 0.013, 0.011, 1, true), el([1.25, 1.895, 0], [0.03, 0.045, 0.05])],
      { cell: 0.007, k: 0.02, sub: [el([1.385, 1.80, 0.078], [0.029, 0.029, 0.029], true), rc([1.60, 1.585, 0.05], [1.69, 1.52, 0.05], 0.02, 0.02, 1, true)], ks: 0.008 }) },
  { id: 'mandibula', sys: 'esq', nome: 'Mandíbula', lat: 'Mandibula',
    desc: 'Dois ramos unidos na sínfise. O ramo vertical é alto e largo, onde se insere o masseter, o músculo que move a mastigação lateral típica do herbívoro.',
    clin: 'Na borda ventral, logo à frente do masseter, a artéria facial cruza o osso: é o local clássico para sentir o pulso.',
    geo: () => blob([rc([1.305, 1.80, 0.062], [1.275, 1.665, 0.066], 0.018, 0.04, 0.3, true), rc([1.275, 1.655, 0.066], [1.50, 1.535, 0.04], 0.04, 0.027, 0.35, true),
      rc([1.50, 1.535, 0.04], [1.62, 1.458, 0.018], 0.027, 0.02, 0.5, true), rc([1.62, 1.458, 0], [1.665, 1.447, 0], 0.022, 0.02)], { cell: 0.007, k: 0.015 }) },
  { id: 'dentes', sys: 'esq', nome: 'Dentes', lat: 'Dentes',
    desc: 'Hipsodontes: coroa alta que erupciona aos poucos durante a vida, compensando o desgaste. O adulto tem de 36 a 44 dentes, com um espaço sem dentes (diastema) entre incisivos e pré-molares.',
    clin: 'A arcada superior é mais larga que a inferior, o que forma pontas de esmalte na face vestibular dos superiores e lingual dos inferiores.',
    geo: () => { const g = [], ax = [0.72, -0.69];
      for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = 1.385 + i * 0.0245, y = 1.617 - 1.04 * (x - 1.45);
        g.push(box([x + 0.012, y + 0.004, s * 0.047], [0.022, 0.03, 0.02], ax), box([x + 0.0, y - 0.03, s * 0.036], [0.022, 0.03, 0.014], ax)); }
      for (let i = -2.5; i <= 2.5; i++) { g.push(box([1.688, 1.468, i * 0.011], [0.012, 0.026, 0.009], [0.5, -0.86]), box([1.676, 1.452, i * 0.011], [0.012, 0.022, 0.009], [0.86, 0.5])); }
      return merge(g); } },
  { id: 'cervicais', sys: 'esq', nome: 'Vértebras cervicais', lat: 'Vertebrae cervicales (C1 a C7)',
    desc: 'Sete vértebras em S: a coluna passa fundo no pescoço, longe da linha da crina. O atlas (C1) tem asas largas e palpáveis; o áxis (C2) é a mais longa.',
    clin: 'Estreitamento do canal entre C3 e C7 comprime a medula e causa a síndrome de Wobbler (ataxia do potro em crescimento).',
    geo: () => merge(regiao('C').flatMap((v, i) => i === 0 ? [...vertebra(v, 0.032, 0, 0, 0.05, 0.0), box([v.c[0], v.c[1], 0], [0.07, 0.014, 0.155], v.t)]
      : i === 1 ? vertebra(v, 0.034, 0.05, 0, 0.02, -0.01, 0.016) : vertebra(v, 0.036, 0.022, 0, 0.035, -0.015))) },
  { id: 'toracicas', sys: 'esq', nome: 'Vértebras torácicas', lat: 'Vertebrae thoracicae (T1 a T18)',
    desc: 'Dezoito vértebras, cada uma com um par de costelas. Os processos espinhosos de T3 a T8 são muito altos e formam a cernelha.',
    clin: 'Processos espinhosos que se tocam (kissing spines), em geral entre T13 e T18, são causa comum de dor de dorso no cavalo de sela.',
    geo: () => merge(regiao('T').flatMap((v, i) => vertebra(v, 0.028, TH[i], i < 12 ? -TH[i] * 0.45 : i < 15 ? -TH[i] * 0.2 : 0.012))) },
  { id: 'lombares', sys: 'esq', nome: 'Vértebras lombares', lat: 'Vertebrae lumbales (L1 a L6)',
    desc: 'Seis vértebras (cinco em alguns árabes) com processos transversos longos e achatados, que formam o teto do flanco.',
    clin: 'A ponta dos processos transversos delimita a fossa paralombar, janela para auscultar o ceco à direita.',
    geo: () => merge(regiao('L').flatMap((v) => vertebra(v, 0.032, 0.10, 0.012, 0.115, 0.01))) },
  { id: 'sacro', sys: 'esq', nome: 'Sacro', lat: 'Os sacrum (S1 a S5)',
    desc: 'Cinco vértebras fundidas num osso triangular que se articula com o ílio na articulação sacroilíaca e transmite o impulso dos posteriores à coluna.',
    clin: 'Lesão sacroilíaca reduz a propulsão e pode deixar as tuberosidades sacrais assimétricas.',
    geo: () => merge([...regiao('S').flatMap((v, i) => vertebra({ ...v, len: v.len * 1.18 }, 0.03 - i * 0.002, 0.085 - i * 0.008, -0.01)),
      ...[1, -1].map(s => box([-0.86, 1.405, s * 0.06], [0.09, 0.02, 0.09], [1, 0]))]) },
  { id: 'caudais', sys: 'esq', nome: 'Vértebras caudais', lat: 'Vertebrae caudales',
    desc: 'De 15 a 21 vértebras que diminuem até virarem pequenos cilindros. Formam o eixo ósseo da cauda.',
    clin: 'Entre a primeira e a segunda caudal faz-se a anestesia epidural caudal.',
    geo: () => merge(regiao('Cd').flatMap((v, i) => [cyl(v.c, v.t, 0.022 - i * 0.001, v.len * 0.82)])) },
  { id: 'costelas', sys: 'esq', nome: 'Costelas', lat: 'Costae',
    desc: 'Dezoito pares: oito esternais, ligados ao esterno, e dez asternais, cujas cartilagens se unem no arco costal. Como o gradil vai longe caudalmente, boa parte do abdome fica coberta por costelas.',
    clin: 'Contar espaços intercostais de trás para frente a partir da 18ª costela orienta ausculta, toracocentese e a projeção de cada órgão.',
    geo: () => { const g = []; for (let i = 1; i <= 18; i++) g.push(costela(i, 1), costela(i, -1)); return merge(g); } },
  { id: 'esterno', sys: 'esq', nome: 'Esterno', lat: 'Sternum',
    desc: 'Em forma de quilha, comprimido lateralmente na frente. Termina na cartilagem xifoide, referência do assoalho do abdome cranial.',
    clin: 'Local de coleta de medula óssea no cavalo adulto.',
    geo: () => blob(chain([[0.53, 0.965, 0, 0.028], [0.32, 0.88, 0, 0.034], [0.11, 0.828, 0, 0.03], [0.0, 0.822, 0, 0.018]], 0.65), { cell: 0.008, k: 0.01 }) },
  { id: 'escapula', sys: 'esq', nome: 'Escápula', lat: 'Scapula',
    desc: 'Placa triangular presa ao tronco só por músculos (sinsarcose): o cavalo não tem clavícula. A borda dorsal continua numa cartilagem larga.',
    clin: 'Lesão do nervo supraescapular, que contorna a borda cranial do osso, atrofia os músculos da espádua (sweeney).',
    geo: () => both(merge([plate([[0.40, 1.50, 0.095], [0.22, 1.47, 0.10], [0.47, 1.17, 0.165], [0.53, 1.115, 0.17], [0.565, 1.17, 0.16]], 0.014),
      tube([[0.31, 1.47, 0.112], [0.42, 1.32, 0.145], [0.51, 1.19, 0.178]], [0.006, 0.014, 0.008], { radial: 6 })])) },
  { id: 'umero', sys: 'esq', nome: 'Úmero', lat: 'Humerus',
    desc: 'Curto, forte e inclinado para trás, entre a articulação do ombro e a do cotovelo. Fica inteiro encostado ao tórax, coberto por músculo.',
    clin: 'Fratura do úmero pode lesar o nervo radial, que passa pelo sulco do osso, e deixar o cotovelo caído.',
    geo: () => both(osso([0.525, 1.115, R], [0.365, 0.925, R + 0.005], 0.027, 0.05, 0.042)) },
  { id: 'radio', sys: 'esq', nome: 'Rádio e ulna', lat: 'Radius et ulna',
    desc: 'O rádio sustenta todo o peso do antebraço. A ulna é reduzida e fundida a ele; sobra o olécrano, a ponta do cotovelo, alavanca do tríceps.',
    clin: 'Fratura do olécrano impede o cavalo de travar o cotovelo e sustentar o membro.',
    geo: () => both(merge([osso([0.372, 0.905, R], [0.385, 0.50, R], 0.024, 0.04, 0.04),
      tube([[0.375, 0.70, R], [0.335, 0.90, R], [0.285, 0.995, R]], [0.008, 0.02, 0.026], { radial: 8 })])) },
  { id: 'carpo', sys: 'esq', nome: 'Carpo', lat: 'Ossa carpi',
    desc: 'O joelho do cavalo: sete ou oito ossos pequenos em duas fileiras, com o osso acessório projetado para trás. Corresponde ao punho humano.',
    clin: 'Fraturas em lasca na face dorsal são frequentes em cavalos de corrida pela hiperextensão em velocidade.',
    geo: () => both(blob([el([0.385, 0.478, R], [0.04, 0.02, 0.042]), el([0.385, 0.446, R], [0.037, 0.018, 0.04]), el([0.338, 0.47, R + 0.012], [0.02, 0.022, 0.012])], { cell: 0.006, k: 0.006 })) },
  { id: 'metacarpo', sys: 'esq', nome: 'Metacarpo III', lat: 'Os metacarpale III',
    desc: 'A canela: um único osso sustenta o peso, herança do dedo médio. Os metacarpos II e IV são finos e rudimentares, as chamadas esquírolas.',
    clin: 'Dor na face dorsal da canela do cavalo jovem em treino é a doença dorsal do metacarpo (canelite).',
    geo: () => both(merge([osso([0.385, 0.43, R], [0.385, 0.215, R], 0.02, 0.03, 0.03),
      tube([[0.368, 0.43, R - 0.022], [0.37, 0.29, R - 0.02]], [0.009, 0.004], { radial: 6 }), tube([[0.368, 0.43, R + 0.022], [0.37, 0.29, R + 0.02]], [0.009, 0.004], { radial: 6 })])) },
  { id: 'pelve', sys: 'esq', nome: 'Pelve', lat: 'Os coxae',
    desc: 'Ílio, ísquio e púbis de cada lado, unidos na sínfise. Três pontos são palpáveis: tuberosidade sacral (ponto mais alto da garupa), tuberosidade coxal (ponta da anca) e tuberosidade isquiática.',
    clin: 'Fratura da tuberosidade coxal, por batida em porta ou tronco, deixa a anca rebaixada de um lado.',
    geo: () => blob([rc([-0.68, 1.385, 0.24], [-0.80, 1.50, 0.055], 0.028, 0.026, 1, true), rc([-0.69, 1.38, 0.22], [-0.86, 1.25, 0.14], 0.026, 0.034, 1, true),
      rc([-0.80, 1.49, 0.06], [-0.87, 1.26, 0.14], 0.024, 0.034, 1, true), rc([-0.74, 1.41, 0.16], [-0.82, 1.38, 0.11], 0.03, 0.03, 1, true),
      rc([-0.88, 1.225, 0.145], [-1.12, 1.235, 0.115], 0.036, 0.04, 1, true), rc([-0.88, 1.20, 0.13], [-0.91, 1.11, 0.0], 0.026, 0.024, 1, true),
      rc([-1.09, 1.17, 0.07], [-0.93, 1.11, 0.0], 0.026, 0.024, 1, true)], { cell: 0.009, k: 0.03, sub: [el([-0.88, 1.22, 0.165], [0.03, 0.03, 0.02], true)] }) },
  { id: 'femur', sys: 'esq', nome: 'Fêmur', lat: 'Os femoris',
    desc: 'O osso mais robusto do corpo, inclinado para a frente, escondido na massa da coxa. Tem um terceiro trocanter, típico dos equídeos.',
    clin: 'Fraturas do fêmur em adultos quase nunca têm reparo viável por causa do peso do animal.',
    geo: () => both(merge([osso([-0.872, 1.208, H - 0.005], [-0.735, 0.965, H + 0.01], 0.028, 0.045, 0.05), blob([el([-0.884, 1.222, H - 0.03], [0.03, 0.03, 0.03]), el([-0.90, 1.245, H + 0.02], [0.028, 0.03, 0.022])], { cell: 0.007, k: 0.01 })])) },
  { id: 'patela', sys: 'esq', nome: 'Patela', lat: 'Patella',
    desc: 'Sesamoide do quadríceps, na frente do joelho verdadeiro (soldra). Três ligamentos patelares a prendem à tíbia.',
    clin: 'Ao engatar o ligamento medial sobre a tróclea do fêmur, o cavalo trava o posterior e descansa em pé. Quando não solta, é a fixação dorsal da patela.',
    geo: () => both(blob([el([-0.697, 0.975, H + 0.01], [0.022, 0.03, 0.026])], { cell: 0.006 })) },
  { id: 'tibia', sys: 'esq', nome: 'Tíbia e fíbula', lat: 'Tibia et fibula',
    desc: 'A tíbia desce inclinada para trás até o jarrete. A fíbula é reduzida a uma haste fina que some na metade da perna.',
    clin: 'A face medial da tíbia é coberta só por pele: coices ali fraturam com facilidade.',
    geo: () => both(merge([osso([-0.745, 0.94, H + 0.01], [-1.075, 0.635, H], 0.023, 0.045, 0.034), tube([[-0.765, 0.925, H + 0.045], [-0.90, 0.80, H + 0.03]], [0.008, 0.003], { radial: 6 })])) },
  { id: 'tarso', sys: 'esq', nome: 'Tarso', lat: 'Ossa tarsi',
    desc: 'O jarrete: seis ossos, com o calcâneo projetado para trás como alavanca do tendão calcanear comum. Quase todo o movimento acontece entre tíbia e tálus.',
    clin: 'Osteoartrite das articulações distais do tarso é o esparavão ósseo, causa frequente de claudicação de posterior.',
    geo: () => both(blob([el([-1.088, 0.598, H], [0.04, 0.04, 0.038]), rc([-1.10, 0.61, H], [-1.168, 0.70, H], 0.022, 0.02)], { cell: 0.007, k: 0.012 })) },
  { id: 'metatarso', sys: 'esq', nome: 'Metatarso III', lat: 'Os metatarsale III',
    desc: 'Canela do posterior, mais longa e mais redonda em corte do que a do anterior. Também acompanhada pelos metatarsos II e IV rudimentares.',
    clin: 'A artéria metatársica dorsal III corre no sulco lateral entre o III e o IV: bom ponto de pulso e de coleta arterial.',
    geo: () => both(merge([osso([-1.095, 0.555, H], [-1.07, 0.265, H], 0.021, 0.03, 0.03),
      tube([[-1.112, 0.55, H - 0.022], [-1.098, 0.37, H - 0.02]], [0.009, 0.004], { radial: 6 }), tube([[-1.112, 0.55, H + 0.022], [-1.098, 0.37, H + 0.02]], [0.009, 0.004], { radial: 6 })])) },
  { id: 'falanges', sys: 'esq', nome: 'Falanges e sesamoides', lat: 'Phalanges, ossa sesamoidea',
    desc: 'Cada membro termina num só dedo: falange proximal (quartela), média (coroa) e distal, dentro do casco. Dois sesamoides proximais ficam atrás do boleto e o sesamoide distal (navicular) atrás da articulação do casco.',
    clin: 'Na laminite, a falange distal perde a união com a parede do casco e pode rodar ou afundar. A síndrome do navicular é causa clássica de claudicação de anterior.',
    geo: () => { const dig = (x, y, z, q = 1) => merge([osso([x + 0.003 * q, y - 0.01 * q, z], [x + 0.045 * q, y - 0.09 * q, z], 0.018, 0.027, 0.024), osso([x + 0.047 * q, y - 0.095 * q, z], [x + 0.07 * q, y - 0.13 * q, z], 0.022, 0.025, 0.025),
        blob([el([x + 0.092 * q, y - 0.168 * q, z], [0.046, 0.036, 0.04])], { cell: 0.006, int: fn((xx, yy) => 0.012 - yy) }),
        blob([el([x - 0.024, y + 0.0, z - 0.017], [0.012, 0.016, 0.012]), el([x - 0.024, y + 0.0, z + 0.017], [0.012, 0.016, 0.012]), el([x + 0.058 * q, y - 0.148 * q, z], [0.01, 0.008, 0.026])], { cell: 0.005, k: 0.002 })]);
      return both(merge([dig(0.385, 0.215, R), dig(-1.07, 0.265, H, 1.22)])); } },

  // ============ DIGESTÓRIO ============
  { id: 'lingua', sys: 'dig', nome: 'Língua e cavidade oral', lat: 'Lingua, cavum oris', cor: '#d9788a',
    desc: 'Boca longa e estreita. O palato mole é comprido e encosta na base da epiglote, separando a boca da via aérea.',
    clin: 'Por causa do palato mole longo o cavalo respira só pelo nariz, e o conteúdo regurgitado sai pelas narinas.',
    geo: () => blob(chain([[1.30, 1.675, 0, 0.026], [1.45, 1.60, 0, 0.027], [1.60, 1.505, 0, 0.019], [1.645, 1.475, 0, 0.014]], 1.25), { cell: 0.007, k: 0.01 }) },
  { id: 'esofago', sys: 'dig', nome: 'Esôfago', lat: 'Oesophagus', cor: '#d89a86',
    desc: 'Tubo muscular de cerca de 1,2 a 1,5 m. Começa dorsal à laringe, desvia para a esquerda da traqueia no meio do pescoço, atravessa o tórax e o diafragma e entra no estômago pela cárdia.',
    clin: 'Na obstrução esofágica (engasgo), a massa costuma ser palpada no sulco jugular esquerdo, e saliva com alimento sai pelas narinas.',
    geo: () => tube([[1.21, 1.715, 0], [1.15, 1.675, -0.005], [1.07, 1.61, -0.02], [0.88, 1.385, -0.035], [0.70, 1.235, -0.035], [0.55, 1.165, -0.02], [0.30, 1.215, -0.01], [0.03, 1.165, -0.02], [-0.13, 1.155, -0.07]], 0.016, { radial: 10 }) },
  { id: 'estomago', sys: 'dig', nome: 'Estômago', lat: 'Ventriculus (gaster)', cor: '#e39683',
    desc: 'Pequeno para o porte do animal, de 8 a 15 litros, à esquerda, sob as costelas 9 a 15. A margem pregueada divide a mucosa aglandular da glandular. O fundo forma um saco cego dorsal.',
    clin: 'A cárdia é tão fechada que o cavalo praticamente não vomita: na sobrecarga, o estômago pode romper. Por isso a sonda nasogástrica é o primeiro gesto na cólica.',
    geo: () => blob([el([-0.245, 1.215, -0.11], [0.075, 0.07, 0.075]), el([-0.20, 1.125, -0.10], [0.095, 0.085, 0.09]), rc([-0.17, 1.07, -0.05], [-0.14, 1.06, 0.04], 0.055, 0.04), rc([-0.14, 1.06, 0.04], [-0.12, 1.085, 0.085], 0.04, 0.03)],
      { cell: 0.01, k: 0.035 }) },
  { id: 'delgado', sys: 'dig', nome: 'Intestino delgado', lat: 'Duodenum, jejunum, ileum', cor: '#eaaea4',
    desc: 'Cerca de 20 metros. O duodeno contorna a base do ceco pela direita; o jejuno, com mesentério longo, ocupa o quadrante dorsal esquerdo; o íleo, de parede espessa, entra no ceco pela curvatura menor.',
    clin: 'O mesentério longo permite vólvulo, encarceramento no forame epiploico e hérnias: são as cólicas estrangulativas, com refluxo gástrico e alças distendidas à palpação retal.',
    geo: () => merge([tube([[-0.12, 1.085, 0.085], [-0.07, 1.11, 0.16], [-0.16, 1.19, 0.225], [-0.36, 1.25, 0.225], [-0.56, 1.27, 0.17], [-0.63, 1.275, 0.04], [-0.55, 1.25, -0.05], [-0.40, 1.21, -0.07], [-0.34, 1.172, 0.03]], 0.021, { radial: 9 }),
      tube(jejuno(), 0.019, { segs: 900, radial: 8, tension: 0.5 }),
      tube([[-0.62, 1.172, 0.03], [-0.60, 1.16, 0.08], [-0.565, 1.17, 0.135]], [0.019, 0.022, 0.022], { radial: 9 })]) },
  { id: 'ceco', sys: 'dig', nome: 'Ceco', lat: 'Caecum', cor: '#cfa66c',
    desc: 'Câmara de fermentação em forma de vírgula, com cerca de 1 m e 30 litros. A base ocupa a fossa paralombar direita; o corpo desce para a frente; o ápice aponta para a cartilagem xifoide. Entrada (ileocecal) e saída (cecocólica) ficam na base.',
    clin: 'Ausculta-se no flanco direito o som da descarga ileocecal. No timpanismo, é trocarterizado pela fossa paralombar direita.',
    geo: () => blob(chain([[-0.47, 1.215, 0.20, 0.085], [-0.57, 1.20, 0.20, 0.118], [-0.635, 1.10, 0.195, 0.108], [-0.57, 1.02, 0.165, 0.098], [-0.43, 0.935, 0.085, 0.078], [-0.27, 0.892, 0.035, 0.058], [-0.15, 0.878, 0.012, 0.03]]), { cell: 0.011, k: 0.03 }) },
  { id: 'colonmaior', sys: 'dig', nome: 'Cólon maior', lat: 'Colon ascendens', cor: '#d98b58',
    desc: 'De 3 a 4 metros e até 80 litros, dobrado em duas ferraduras sobrepostas. Sequência: ventral direito, flexura esternal, ventral esquerdo, flexura pélvica, dorsal esquerdo, flexura diafragmática, dorsal direito. Só está fixo ao corpo no início e no fim.',
    clin: 'Na flexura pélvica o diâmetro cai de uns 25 para 8 cm: é o ponto clássico de compactação. A pouca fixação permite deslocamentos e a torção do cólon maior, a cólica mais grave.',
    geo: () => blob(chain([[-0.49, 1.095, 0.135, 0.05], [-0.40, 1.02, 0.18, 0.08], [-0.22, 0.95, 0.172, 0.082], [-0.03, 0.91, 0.155, 0.094], [0.045, 0.905, 0.0, 0.098],
      [-0.03, 0.91, -0.155, 0.094], [-0.25, 0.95, -0.168, 0.082], [-0.50, 0.995, -0.165, 0.078], [-0.70, 1.04, -0.13, 0.062], [-0.805, 1.07, -0.085, 0.045], [-0.81, 1.135, -0.095, 0.042],
      [-0.66, 1.115, -0.17, 0.048], [-0.42, 1.06, -0.215, 0.054], [-0.17, 1.035, -0.21, 0.064], [-0.03, 1.04, -0.13, 0.082], [0.0, 1.05, 0.0, 0.09],
      [-0.04, 1.065, 0.13, 0.105], [-0.19, 1.105, 0.155, 0.118], [-0.30, 1.125, 0.10, 0.10], [-0.37, 1.16, 0.06, 0.06]]), { cell: 0.011, k: 0.012, pad: 0.02 }) },
  { id: 'colonmenor', sys: 'dig', nome: 'Cólon transverso, cólon menor e reto', lat: 'Colon transversum, colon descendens, rectum', cor: '#c88a72',
    desc: 'O cólon transverso é curto e estreito e cruza da direita para a esquerda na frente da artéria mesentérica cranial. O cólon menor, com 3 m e duas tênias, molda as síbalas. O reto termina no ânus.',
    clin: 'Enterólitos e fecalomas travam no cólon transverso e no cólon menor. Pelo reto palpam-se flexura pélvica, ceco, baço, rim esquerdo e trato reprodutor.',
    geo: () => merge([tube([[-0.37, 1.16, 0.06], [-0.41, 1.185, 0.0], [-0.42, 1.195, -0.06]], [0.05, 0.04, 0.036], { radial: 10 }),
      tube(colonMenor(), (t) => 0.033 + 0.004 * Math.sin(t * 140), { segs: 420, radial: 9 }),
      tube([[-0.80, 1.253, -0.015], [-0.90, 1.285, 0], [-1.03, 1.285, 0], [-1.125, 1.27, 0]], [0.035, 0.046, 0.045, 0.02], { radial: 10 })]) },
  { id: 'figado', sys: 'dig', nome: 'Fígado', lat: 'Hepar', cor: '#8c3d2c',
    desc: 'Cerca de 5 kg, moldado contra o diafragma, com a maior parte à direita do plano mediano. O cavalo não tem vesícula biliar: a bile escoa de forma contínua para o duodeno.',
    clin: 'A biópsia hepática é feita pelo lado direito, por volta do 12º ao 14º espaço intercostal, guiada por ultrassom.',
    geo: () => { const f = new Field([-0.30, 0.76, -0.27, 0.26, 1.30, 0.33], 0.011).add(el([0.02, 1.03, 0.06], [0.25, 0.225, 0.225]), 0.01);
      f.int(fn((x, y, z) => E(x, y, z) + 0.012), 0.01).int(fn((x, y, z) => -E(x, y, z) - 0.062), 0.012); return f.mesh(); } },
  { id: 'baco', sys: 'dig', nome: 'Baço', lat: 'Lien (splen)', cor: '#6f4c7c',
    desc: 'Em forma de foice, encostado na parede abdominal esquerda. A base dorsal se prende ao rim esquerdo pelo ligamento nefroesplênico. Guarda grande reserva de hemácias, liberada no exercício.',
    clin: 'O cólon maior pode ficar preso sobre o ligamento nefroesplênico: é o deslocamento dorsal esquerdo. Contração esplênica eleva o hematócrito e confunde a leitura da desidratação.',
    geo: () => blob(chain([[-0.40, 1.225, -0.235, 0.085], [-0.31, 1.13, -0.265, 0.075], [-0.20, 1.02, -0.275, 0.05], [-0.12, 0.955, -0.27, 0.028]], 0.3), { cell: 0.01, k: 0.02 }) },
  { id: 'pancreas', sys: 'dig', nome: 'Pâncreas', lat: 'Pancreas', cor: '#e2c48a',
    desc: 'Triangular, na parte dorsal direita do abdome, encaixado na curva do duodeno e atravessado pela veia porta.',
    clin: 'Raramente adoece no cavalo, mas marca a região do forame epiploico, onde alças do delgado podem encarcerar.',
    geo: () => blob([el([-0.25, 1.215, 0.09], [0.07, 0.022, 0.06]), el([-0.20, 1.19, 0.15], [0.04, 0.02, 0.035])], { cell: 0.008, k: 0.02 }) },

  // ============ RESPIRATÓRIO ============
  { id: 'nasal', sys: 'resp', nome: 'Cavidade nasal', lat: 'Cavum nasi', cor: '#f3b9c4',
    desc: 'Longa, dividida pelo septo e preenchida pelas conchas nasais, que aquecem e umedecem o ar. Comunica-se com os seios paranasais, onde se projetam as raízes dos molares superiores.',
    clin: 'Raiz dentária infectada drena para o seio maxilar e causa secreção nasal unilateral de mau cheiro.',
    geo: () => blob([rc([1.40, 1.755, 0.02], [1.63, 1.52, 0.017], 0.034, 0.022, 1, true)], { cell: 0.007, k: 0.004 }) },
  { id: 'gutural', sys: 'resp', nome: 'Bolsas guturais', lat: 'Diverticulum tubae auditivae', cor: '#9fd3c7',
    desc: 'Exclusivas dos equídeos: divertículos da tuba auditiva com 300 a 500 mL cada, entre a base do crânio e a faringe. Na parede passam a artéria carótida interna e os nervos cranianos IX a XII.',
    clin: 'Micose da bolsa gutural pode corroer a carótida interna e causar epistaxe fatal, ou lesar os nervos e causar disfagia. No garrotilho a bolsa enche de pus (empiema).',
    geo: () => blob([el([1.245, 1.778, 0.036], [0.036, 0.04, 0.03], true)], { cell: 0.007, k: 0.003 }) },
  { id: 'laringe', sys: 'resp', nome: 'Faringe e laringe', lat: 'Pharynx, larynx', cor: '#e8c3b0',
    desc: 'A laringe protege a entrada da traqueia e abre a glote no esforço. A epiglote fica acima do palato mole, o que mantém a respiração exclusivamente nasal.',
    clin: 'Na hemiplegia laríngea, a cartilagem aritenoide esquerda não abduz e o cavalo ronca no exercício. A causa é a degeneração do nervo laríngeo recorrente esquerdo.',
    geo: () => blob([rc([1.275, 1.735, 0], [1.215, 1.70, 0], 0.03, 0.034), el([1.185, 1.672, 0], [0.042, 0.04, 0.034])], { cell: 0.007, k: 0.015 }) },
  { id: 'traqueia', sys: 'resp', nome: 'Traqueia e brônquios', lat: 'Trachea, bronchi principales', cor: '#cfe4ea',
    desc: 'De 50 a 60 anéis de cartilagem em C mantêm o tubo aberto por 75 a 80 cm, ventral no pescoço. Na altura da 5ª ou 6ª vértebra torácica bifurca nos dois brônquios principais.',
    clin: 'A traqueostomia de emergência é feita no terço médio do pescoço, onde a traqueia é mais superficial.',
    geo: () => merge([tube([[1.165, 1.655, 0], [1.07, 1.57, 0], [0.88, 1.345, 0], [0.70, 1.20, 0], [0.55, 1.135, 0], [0.42, 1.16, 0], [0.33, 1.185, 0]], (t) => 0.026 + (Math.sin(t * 330) > 0.1 ? 0.0032 : 0), { segs: 330, radial: 12 }),
      ...[1, -1].map(s => tube([[0.335, 1.185, 0], [0.27, 1.175, s * 0.05], [0.19, 1.16, s * 0.10]], [0.02, 0.017, 0.011], { radial: 9 }))]) },
  { id: 'pulmaod', sys: 'resp', nome: 'Pulmão direito', lat: 'Pulmo dexter', cor: '#f0a0b3',
    desc: 'Sem fissuras profundas entre lobos, ao contrário de cão e ruminantes. Tem lobo cranial, caudal e um lobo acessório. A área de ausculta é um triângulo que vai da ponta do cotovelo até perto da 16ª costela.',
    clin: 'A hemorragia pulmonar induzida por exercício atinge a região dorsocaudal. Na pleuropneumonia, o líquido se acumula ventralmente e abafa os sons.',
    geo: () => pulmao(1) },
  { id: 'pulmaoe', sys: 'resp', nome: 'Pulmão esquerdo', lat: 'Pulmo sinister', cor: '#f0a0b3',
    desc: 'Um pouco menor que o direito, com lobo cranial e caudal. A incisura cardíaca é maior deste lado e deixa o coração encostar na parede torácica.',
    clin: 'É pela incisura cardíaca esquerda, entre o 3º e o 6º espaço intercostal, que se faz a ausculta e o ecocardiograma.',
    geo: () => pulmao(-1) },
  { id: 'diafragma', sys: 'resp', nome: 'Diafragma', lat: 'Diaphragma', cor: '#b9665c', opac: 0.3,
    desc: 'Cúpula muscular muito oblíqua: prende-se ao esterno, ao arco costal e às vértebras lombares, e o ápice avança até a 6ª ou 7ª costela. Por isso o abdome cranial fica dentro do gradil costal.',
    clin: 'Fígado, estômago e baço projetam-se sob as costelas. Uma punção no tórax caudal feita baixo demais entra no abdome.',
    geo: () => { const f = new Field([-0.36, 0.78, -0.34, 0.24, 1.34, 0.34], 0.009).add(fn((x, y, z) => Math.abs(E(x, y, z)) - 0.0075, [-0.36, 0.78, -0.34, 0.24, 1.34, 0.34]), 0);
      f.int([rc([0.3, 1.05, 0], [-0.45, 1.08, 0], 0.25, 0.255, 1.18)], 0.004); return f.mesh(); } },

  // ============ CIRCULATÓRIO ============
  { id: 'coracao', sys: 'circ', nome: 'Coração', lat: 'Cor', cor: '#b8352c',
    desc: 'Entre a 3ª e a 6ª costela, com a maior parte à esquerda. Pesa perto de 1% do peso vivo, uns 4 a 5 kg, mais em atletas. Em repouso bate de 28 a 44 vezes por minuto.',
    clin: 'Bloqueio atrioventricular de segundo grau em repouso é comum e fisiológico em cavalos treinados: some com o exercício. A fibrilação atrial é a arritmia que mais derruba o desempenho.',
    geo: () => blob([rc(CORACAO[0], CORACAO[1], 0.098, 0.045), el([0.40, 1.115, 0.03], [0.045, 0.04, 0.04]), el([0.335, 1.135, -0.05], [0.04, 0.035, 0.035])], { cell: 0.008, k: 0.025 }) },
  { id: 'aorta', sys: 'circ', nome: 'Aorta', lat: 'Aorta', cor: '#e04a3d',
    desc: 'Sai do ventrículo esquerdo, faz o arco e corre sob as vértebras até a entrada da pelve, onde se divide nas artérias ilíacas. No cavalo, um único tronco braquiocefálico sai do arco e origina todos os vasos da cabeça e dos anteriores.',
    clin: 'Ruptura da raiz da aorta é causa de morte súbita em garanhões mais velhos durante a cobertura.',
    geo: () => merge([tube([[0.365, 1.13, -0.01], [0.36, 1.21, -0.015], [0.30, 1.245, -0.018], [0.20, 1.245, -0.018], [0.0, 1.262, -0.018], [-0.38, 1.305, -0.018], [-0.60, 1.325, -0.018], [-0.79, 1.335, -0.015]], [0.03, 0.028, 0.025, 0.023, 0.022, 0.02, 0.018, 0.016], { radial: 10 }),
      ...[1, -1].map(s => tube([[-0.79, 1.335, -0.015], [-0.83, 1.30, s * 0.06], [-0.86, 1.245, s * 0.11]], [0.013, 0.011, 0.01], { radial: 8 }))]) },
  { id: 'carotidas', sys: 'circ', nome: 'Tronco braquiocefálico e carótidas comuns', lat: 'Truncus brachiocephalicus, a. carotis communis', cor: '#e04a3d',
    desc: 'As carótidas comuns sobem pelo pescoço junto à traqueia, acompanhadas pelo tronco vagossimpático, e ficam profundas em relação à veia jugular.',
    clin: 'No terço cranial do pescoço só o músculo omo-hióideo separa a carótida da jugular. No terço caudal não há essa proteção, e uma injeção mal feita pode cair na artéria.',
    geo: () => merge([tube([[0.36, 1.21, -0.015], [0.44, 1.19, 0], [0.54, 1.165, 0]], [0.02, 0.018, 0.016], { radial: 9 }),
      ...[1, -1].map(s => tube([[0.54, 1.165, 0], [0.70, 1.235, s * 0.036], [0.88, 1.38, s * 0.042], [1.07, 1.605, s * 0.044], [1.19, 1.71, s * 0.048], [1.255, 1.775, s * 0.055]], [0.011, 0.01, 0.0095, 0.009, 0.008, 0.007], { radial: 8 }))]) },
  { id: 'afacial', sys: 'circ', nome: 'Artéria facial', lat: 'A. facialis', cor: '#e04a3d',
    desc: 'Ramo que contorna a borda ventral da mandíbula e sobe pela face à frente do músculo masseter.',
    clin: 'Onde cruza a mandíbula é o ponto mais usado para contar o pulso no exame clínico.',
    geo: () => both(tube([[1.255, 1.735, 0.05], [1.285, 1.635, 0.05], [1.335, 1.602, 0.072], [1.40, 1.655, 0.088], [1.50, 1.60, 0.078], [1.58, 1.535, 0.06]], [0.007, 0.007, 0.0065, 0.006, 0.005, 0.004], { radial: 7 })) },
  { id: 'mesenterica', sys: 'circ', nome: 'Artéria mesentérica cranial', lat: 'A. mesenterica cranialis', cor: '#e04a3d',
    desc: 'Sai da aorta na altura da primeira vértebra lombar e irriga quase todo o intestino: jejuno, íleo, ceco e cólon maior. A raiz do mesentério se prende em volta dela.',
    clin: 'Larvas de Strongylus vulgaris migram por esta artéria e causam arterite verminótica, com trombos que levam a cólica por infarto intestinal.',
    geo: () => merge([tube([[-0.44, 1.305, -0.018], [-0.455, 1.25, -0.01], [-0.46, 1.19, -0.03]], [0.014, 0.012, 0.009], { radial: 8 }),
      tube([[-0.455, 1.25, -0.01], [-0.50, 1.20, 0.08], [-0.56, 1.14, 0.15]], [0.008, 0.007, 0.005], { radial: 7 }),
      tube([[-0.455, 1.25, -0.01], [-0.36, 1.19, 0.03], [-0.25, 1.11, 0.10]], [0.008, 0.007, 0.005], { radial: 7 }),
      tube([[-0.46, 1.19, -0.03], [-0.52, 1.17, -0.10]], [0.006, 0.004], { radial: 7 }), tube([[-0.46, 1.19, -0.03], [-0.40, 1.165, -0.12]], [0.006, 0.004], { radial: 7 })]) },
  { id: 'atoracico', sys: 'circ', nome: 'Artérias do membro torácico', lat: 'A. axillaris, a. brachialis, a. mediana, aa. digitales palmares', cor: '#e04a3d',
    desc: 'A artéria axilar vira braquial na face medial do braço, depois mediana no antebraço, e chega ao boleto como artéria palmar medial, que se divide nas artérias digitais medial e lateral.',
    clin: 'O pulso digital é sentido sobre os sesamoides proximais. Pulso cheio e forte é sinal precoce de laminite ou de abscesso de casco.',
    geo: () => both(merge([tube([[0.54, 1.165, 0.0], [0.535, 1.12, 0.09], [0.45, 1.01, 0.137], [0.385, 0.90, 0.137], [0.38, 0.65, 0.14], [0.375, 0.46, 0.152], [0.378, 0.33, 0.156], [0.372, 0.225, 0.152]], [0.011, 0.01, 0.009, 0.008, 0.007, 0.006, 0.006, 0.0055], { radial: 8 }),
      tube([[0.372, 0.225, 0.152], [0.41, 0.135, 0.142], [0.465, 0.065, 0.146]], 0.0045, { radial: 7 }), tube([[0.372, 0.225, 0.156], [0.375, 0.20, 0.196], [0.41, 0.135, 0.198], [0.465, 0.065, 0.194]], 0.0045, { radial: 7 })])) },
  { id: 'apelvico', sys: 'circ', nome: 'Artérias do membro pélvico', lat: 'A. iliaca externa, a. femoralis, a. metatarsea dorsalis III', cor: '#e04a3d',
    desc: 'A ilíaca externa continua como femoral na face medial da coxa e poplítea atrás do joelho. A tibial cranial cruza a frente do jarrete e vira artéria metatársica dorsal III, a principal da canela posterior.',
    clin: 'Trombose aortoilíaca reduz o fluxo para os posteriores: o cavalo claudica no exercício e melhora no repouso, com o membro frio e pulso fraco.',
    geo: () => both(merge([tube([[-0.86, 1.245, 0.11], [-0.83, 1.10, 0.125], [-0.80, 0.96, 0.15], [-0.89, 0.80, 0.168], [-1.045, 0.625, 0.178], [-1.083, 0.42, 0.188], [-1.078, 0.275, 0.18]], [0.01, 0.009, 0.008, 0.007, 0.0065, 0.006, 0.0055], { radial: 8 }),
      tube([[-1.078, 0.275, 0.18], [-1.04, 0.17, 0.19], [-0.985, 0.075, 0.188]], 0.0045, { radial: 7 }), tube([[-1.078, 0.275, 0.17], [-1.075, 0.25, 0.132], [-1.04, 0.17, 0.13], [-0.985, 0.075, 0.133]], 0.0045, { radial: 7 })])) },
  { id: 'jugular', sys: 'circ', nome: 'Veias jugulares externas', lat: 'V. jugularis externa', cor: '#3f78d6',
    desc: 'Correm superficiais no sulco jugular, de cada lado do pescoço, e drenam a cabeça. O cavalo não tem veia jugular interna de importância.',
    clin: 'Principal acesso venoso da espécie: coleta, injeção e cateter. A tromboflebite da jugular é complicação temida de cateter mal manejado.',
    geo: () => both(tube([[1.275, 1.71, 0.058], [1.18, 1.655, 0.058], [1.07, 1.59, 0.062], [0.88, 1.36, 0.07], [0.70, 1.21, 0.066], [0.585, 1.13, 0.035], [0.555, 1.12, 0.02]], [0.009, 0.012, 0.013, 0.014, 0.014, 0.013, 0.013], { radial: 9 })) },
  { id: 'cavacranial', sys: 'circ', nome: 'Veia cava cranial', lat: 'V. cava cranialis', cor: '#3f78d6',
    desc: 'Recebe as jugulares e as veias dos membros torácicos na entrada do tórax e desemboca no átrio direito.',
    clin: 'A pressão venosa central é medida aqui. Jugulares cheias e pulsando acima do terço inferior do pescoço sugerem insuficiência cardíaca direita.',
    geo: () => tube([[0.555, 1.12, 0.02], [0.47, 1.105, 0.03], [0.405, 1.105, 0.035]], [0.02, 0.023, 0.022], { radial: 9 }) },
  { id: 'cavacaudal', sys: 'circ', nome: 'Veia cava caudal', lat: 'V. cava caudalis', cor: '#3f78d6',
    desc: 'Forma-se na entrada da pelve, sobe à direita da aorta, afunda no fígado, atravessa o diafragma por um forame próprio e chega ao átrio direito.',
    clin: 'Na ecografia, o diâmetro e o colapso da cava caudal ajudam a estimar a volemia.',
    geo: () => tube([[-0.80, 1.325, 0.03], [-0.55, 1.315, 0.032], [-0.30, 1.285, 0.04], [-0.12, 1.205, 0.05], [0.07, 1.09, 0.05], [0.25, 1.075, 0.045], [0.375, 1.085, 0.04]], [0.016, 0.019, 0.021, 0.023, 0.024, 0.024, 0.023], { radial: 10 }) },
  { id: 'porta', sys: 'circ', nome: 'Veia porta', lat: 'V. portae', cor: '#5b63c9',
    desc: 'Reúne o sangue do estômago, intestinos, baço e pâncreas e leva ao fígado antes que ele chegue à circulação geral.',
    clin: 'Toxinas e amônia absorvidas no intestino passam primeiro pelo fígado. Na insuficiência hepática, a amônia alcança o cérebro e causa encefalopatia.',
    geo: () => merge([tube([[-0.42, 1.185, 0.03], [-0.28, 1.19, 0.07], [-0.14, 1.15, 0.08], [-0.02, 1.10, 0.08]], [0.011, 0.014, 0.016, 0.015], { radial: 9 }),
      tube([[-0.30, 1.14, -0.12], [-0.28, 1.17, 0.0], [-0.26, 1.19, 0.07]], [0.007, 0.009, 0.009], { radial: 7 })]) },

  // ============ NERVOSO ============
  { id: 'encefalo', sys: 'nerv', nome: 'Encéfalo', lat: 'Encephalon', cor: '#f0d9b0',
    desc: 'Cerca de 600 g, pequeno em relação ao crânio: ocupa só o terço caudal da cabeça, atrás e acima dos olhos. Cérebro com giros bem marcados, cerebelo grande e tronco encefálico.',
    clin: 'O cerebelo coordena a marcha: na abiotrofia cerebelar do potro árabe aparecem tremor de intenção e ataxia sem fraqueza.',
    geo: () => blob([el([1.325, 1.862, 0.022], [0.05, 0.036, 0.027], true), el([1.268, 1.872, 0], [0.026, 0.03, 0.036]), rc([1.30, 1.84, 0], [1.235, 1.868, 0], 0.017, 0.014)], { cell: 0.005, k: 0.006 }) },
  { id: 'medula', sys: 'nerv', nome: 'Medula espinhal', lat: 'Medulla spinalis',
    desc: 'Corre dentro do canal vertebral, do forame magno até a região sacral, onde termina e dá lugar à cauda equina. Tem dois alargamentos: o cervical, origem do plexo braquial, e o lombar, do plexo lombossacral.',
    clin: 'Localiza-se a lesão pelo padrão de ataxia: cervical afeta os quatro membros, toracolombar só os posteriores. A mieloencefalite protozoária equina dá sinais assimétricos.',
    geo: () => merge([tube([[1.235, 1.868, 0], ...VERT.filter(v => v.reg !== 'Cd' && !(v.reg === 'S' && v.c[0] < -0.9)).map(v => canal(v, v.reg === 'C' ? 0.046 : 0.04))], (t) => 0.0105 - 0.004 * t + 0.002 * Math.exp(-Math.pow((t - 0.2) / 0.05, 2)) + 0.0015 * Math.exp(-Math.pow((t - 0.84) / 0.05, 2)), { radial: 8 }),
      ...[-1, 0, 1].map(s => tube([canal(regiao('S')[2]), [-1.0, 1.412, s * 0.006], [-1.10, 1.375, s * 0.004]], 0.0022, { radial: 5 }))]) },
  { id: 'plexobraquial', sys: 'nerv', nome: 'Plexo braquial', lat: 'Plexus brachialis',
    desc: 'Rede formada pelos ramos ventrais de C6 a T2. Passa entre o tórax e a escápula e origina todos os nervos do membro torácico.',
    clin: 'Trauma na ponta da espádua ou decúbito longo em cirurgia pode lesar o plexo e paralisar o membro.',
    geo: () => both(merge([...regiao('C').slice(5), ...regiao('T').slice(0, 2)].map((v, i) => tube([canal(v), [v.c[0] - 0.01, v.c[1] - 0.03, 0.05], [0.53 - i * 0.012, 1.16, 0.10], [0.50, 1.135, 0.115]], [0.005, 0.005, 0.0055, 0.006], { radial: 6 })))) },
  { id: 'radial', sys: 'nerv', nome: 'Nervo radial', lat: 'N. radialis',
    desc: 'Contorna o úmero por trás e por fora e inerva os extensores do cotovelo, do carpo e do dedo.',
    clin: 'Na paralisia radial o cotovelo cai e o cavalo arrasta a pinça, sem conseguir avançar o membro. Acontece após fratura do úmero ou anestesia em decúbito lateral.',
    geo: () => both(tube([[0.50, 1.135, 0.115], [0.43, 1.03, 0.155], [0.345, 0.94, 0.20], [0.395, 0.80, 0.205], [0.41, 0.62, 0.20], [0.41, 0.50, 0.195]], [0.006, 0.006, 0.0055, 0.005, 0.0045, 0.004], { radial: 6 })) },
  { id: 'mediano', sys: 'nerv', nome: 'Nervos mediano e ulnar', lat: 'N. medianus, n. ulnaris',
    desc: 'Descem pela face medial e caudal do antebraço e inervam os flexores do carpo e do dedo. Abaixo do carpo, formam os nervos palmares medial e lateral.',
    clin: 'O bloqueio conjunto de mediano e ulnar dessensibiliza o membro do carpo para baixo: usado para localizar claudicação alta.',
    geo: () => both(merge([tube([[0.50, 1.135, 0.115], [0.425, 0.99, 0.13], [0.37, 0.86, 0.13], [0.36, 0.62, 0.136], [0.355, 0.46, 0.146]], [0.006, 0.0055, 0.005, 0.0045, 0.004], { radial: 6 }),
      tube([[0.50, 1.135, 0.115], [0.37, 0.99, 0.15], [0.31, 0.905, 0.165], [0.33, 0.70, 0.17], [0.335, 0.49, 0.178]], [0.005, 0.005, 0.0045, 0.004, 0.0035], { radial: 6 })])) },
  { id: 'digitais', sys: 'nerv', nome: 'Nervos palmares e digitais', lat: 'Nn. palmares, nn. digitales palmares',
    desc: 'Os nervos palmares medial e lateral descem ao lado dos tendões flexores e, no boleto, continuam como nervos digitais palmares até o casco. No posterior, os equivalentes são os plantares.',
    clin: 'São a base dos bloqueios perineurais: digital palmar para o terço palmar do casco e sesamoide abaxial para o casco inteiro e a quartela.',
    geo: () => { const d = (x, y, z, w, q = 1) => merge([-1, 1].map(s => tube([[x - 0.028, y + 0.21, z + s * w * 0.75], [x - 0.02, y + 0.10, z + s * w], [x - 0.025, y, z + s * w], [x + 0.015 * q, y - 0.085 * q, z + s * (w + 0.003)], [x + 0.07 * q, y - 0.155 * q, z + s * w]], 0.0035, { radial: 6 })));
      return both(merge([d(0.385, 0.215, R, 0.034), d(-1.07, 0.265, H, 0.034, 1.22)])); } },
  { id: 'femoral', sys: 'nerv', nome: 'Nervo femoral', lat: 'N. femoralis',
    desc: 'Vem de L4 a L6 e inerva o quadríceps, o músculo que estende o joelho e sustenta o posterior.',
    clin: 'Na paralisia femoral o joelho cede, o jarrete e o boleto flexionam junto e o cavalo não apoia peso. Pode surgir após anestesia geral ou parto difícil.',
    geo: () => both(merge([...regiao('L').slice(3).map(v => tube([canal(v), [v.c[0] - 0.02, v.c[1] - 0.06, 0.05], [-0.745, 1.25, 0.10]], 0.0045, { radial: 6 })),
      tube([[-0.745, 1.25, 0.10], [-0.775, 1.13, 0.145], [-0.745, 1.03, 0.16]], [0.0055, 0.005, 0.004], { radial: 6 })])) },
  { id: 'isquiatico', sys: 'nerv', nome: 'Nervo isquiático, tibial e fibular', lat: 'N. ischiadicus, n. tibialis, n. fibularis communis',
    desc: 'O maior nervo do corpo: sai de L6 a S2, passa por trás da articulação do quadril e desce pela coxa. Acima do joelho divide-se em tibial, para os flexores, e fibular comum, para os extensores do dedo.',
    clin: 'Lesão do fibular faz o cavalo apoiar a face dorsal do boleto no chão. Lesão do tibial deixa o jarrete caído. O bloqueio dos dois dessensibiliza do jarrete para baixo.',
    geo: () => both(merge([...[regiao('L')[5], regiao('S')[0], regiao('S')[1]].map(v => tube([canal(v), [v.c[0] - 0.03, v.c[1] - 0.05, 0.05], [-0.925, 1.285, 0.115]], 0.005, { radial: 6 })),
      tube([[-0.925, 1.285, 0.115], [-0.965, 1.19, 0.175], [-0.935, 1.06, 0.185], [-0.865, 0.975, 0.185]], [0.0085, 0.008, 0.0075, 0.007], { radial: 7 }),
      tube([[-0.865, 0.975, 0.185], [-0.89, 0.86, 0.165], [-1.0, 0.73, 0.15], [-1.105, 0.63, 0.132], [-1.10, 0.52, 0.132]], [0.006, 0.0055, 0.005, 0.0045, 0.004], { radial: 6 }),
      tube([[-0.865, 0.975, 0.185], [-0.805, 0.935, 0.20], [-0.88, 0.81, 0.20], [-1.035, 0.645, 0.19], [-1.07, 0.47, 0.178]], [0.005, 0.005, 0.0045, 0.004, 0.0035], { radial: 6 })])) },
  { id: 'vago', sys: 'nerv', nome: 'Nervo vago', lat: 'N. vagus (tronco vagossimpático)',
    desc: 'Décimo par craniano. Desce pelo pescoço colado à carótida, entra no tórax, dá ramos ao coração e aos pulmões e segue com o esôfago até o estômago e os intestinos.',
    clin: 'Comanda a motilidade gastrointestinal e freia o coração. O tônus vagal alto do cavalo atleta explica a frequência baixa em repouso.',
    geo: () => both(tube([[1.238, 1.862, 0.018], [1.215, 1.75, 0.04], [1.07, 1.62, 0.05], [0.88, 1.395, 0.05], [0.70, 1.245, 0.042], [0.55, 1.175, 0.03], [0.33, 1.215, 0.026], [0.04, 1.175, 0.02], [-0.13, 1.18, 0.03]], 0.0045, { radial: 6 })) },
  { id: 'recorrente', sys: 'nerv', nome: 'Nervo laríngeo recorrente esquerdo', lat: 'N. laryngeus recurrens sinister', cor: '#ffb347',
    desc: 'Sai do vago dentro do tórax, dá a volta por baixo do arco aórtico e sobe todo o pescoço de volta até a laringe. É o axônio motor mais longo do cavalo.',
    clin: 'Por ser tão longo, degenera primeiro: sem ele, o músculo cricoaritenóideo dorsal esquerdo atrofia e a aritenoide cai na via aérea. É a hemiplegia laríngea, o cavalo roncador.',
    geo: () => tube([[0.40, 1.205, -0.026], [0.345, 1.225, -0.04], [0.30, 1.215, -0.045], [0.315, 1.185, -0.035], [0.42, 1.15, -0.032], [0.55, 1.125, -0.03], [0.70, 1.195, -0.034], [0.88, 1.34, -0.034], [1.07, 1.565, -0.034], [1.17, 1.645, -0.036]], 0.0042, { radial: 6 }) },
  { id: 'facial', sys: 'nerv', nome: 'Nervo facial', lat: 'N. facialis',
    desc: 'Sétimo par craniano. Sai do crânio atrás da mandíbula, cruza por cima do masseter logo abaixo da pele e move orelhas, pálpebras, narinas e lábios.',
    clin: 'A fivela do cabresto comprime o nervo durante a anestesia em decúbito. O resultado é paralisia facial: lábio desviado, narina que não abre, orelha caída.',
    geo: () => both(merge([tube([[1.27, 1.815, 0.06], [1.30, 1.765, 0.082], [1.38, 1.70, 0.086], [1.50, 1.60, 0.074], [1.60, 1.52, 0.056]], [0.005, 0.005, 0.0045, 0.004, 0.003], { radial: 6 }),
      tube([[1.38, 1.70, 0.086], [1.46, 1.68, 0.078], [1.55, 1.60, 0.06]], [0.004, 0.0035, 0.003], { radial: 6 })])) },

  // ============ UROGENITAL (égua) ============
  { id: 'rimd', sys: 'uro', nome: 'Rim direito', lat: 'Ren dexter', cor: '#9d4a3c',
    desc: 'Em forma de coração ou naipe de espadas, mais cranial que o esquerdo, sob as três últimas costelas, encostado no fígado.',
    clin: 'Fica fora do alcance da palpação retal. Na ecografia aparece entre o 14º e o 17º espaço intercostal direito.',
    geo: () => blob([el([-0.315, 1.285, 0.075], [0.055, 0.036, 0.05]), el([-0.325, 1.285, 0.12], [0.055, 0.036, 0.05]), el([-0.37, 1.285, 0.097], [0.04, 0.034, 0.05])], { cell: 0.008, k: 0.02 }) },
  { id: 'rime', sys: 'uro', nome: 'Rim esquerdo', lat: 'Ren sinister', cor: '#9d4a3c',
    desc: 'Em forma de feijão, mais caudal que o direito, da última costela até a terceira vértebra lombar. Liga-se ao baço pelo ligamento nefroesplênico.',
    clin: 'O polo caudal é palpável pelo reto. O espaço entre ele e o baço é onde o cólon maior fica preso no deslocamento dorsal esquerdo.',
    geo: () => blob([el([-0.47, 1.292, -0.095], [0.085, 0.036, 0.05])], { cell: 0.008, sub: [el([-0.47, 1.292, -0.03], [0.03, 0.05, 0.03])], ks: 0.015 }) },
  { id: 'ureter', sys: 'uro', nome: 'Ureteres', lat: 'Ureter', cor: '#d9c06a',
    desc: 'Levam a urina de cada rim à bexiga, correndo junto ao teto do abdome e entrando na pelve.',
    clin: 'A urina normal do cavalo é turva e viscosa, rica em cristais de carbonato de cálcio e muco.',
    geo: () => merge([tube([[-0.36, 1.275, 0.07], [-0.60, 1.285, 0.055], [-0.82, 1.24, 0.045], [-0.93, 1.17, 0.025]], 0.005, { radial: 6 }),
      tube([[-0.49, 1.285, -0.06], [-0.66, 1.285, -0.05], [-0.82, 1.24, -0.045], [-0.93, 1.17, -0.025]], 0.005, { radial: 6 })]) },
  { id: 'bexiga', sys: 'uro', nome: 'Bexiga e uretra', lat: 'Vesica urinaria, urethra', cor: '#e8d27c',
    desc: 'Vazia, a bexiga repousa sobre o assoalho da pelve; cheia, avança para o abdome. Na égua a uretra é curta e larga.',
    clin: 'A uretra curta da égua permite retirar cálculos vesicais pela via natural. No potro macho recém-nascido, a ruptura de bexiga causa uroperitônio.',
    geo: () => merge([blob([el([-0.925, 1.155, 0], [0.065, 0.042, 0.05])], { cell: 0.008 }), tube([[-0.985, 1.155, 0], [-1.06, 1.165, 0], [-1.10, 1.175, 0]], 0.012, { radial: 8 })]) },
  { id: 'ovarios', sys: 'uro', nome: 'Ovários', lat: 'Ovarium', cor: '#d98aae',
    desc: 'Em forma de feijão, suspensos do teto do abdome perto das últimas lombares. A égua é a única espécie doméstica em que a ovulação acontece num ponto fixo, a fossa de ovulação.',
    clin: 'Palpação retal e ultrassom dos ovários acompanham o crescimento do folículo e definem o momento da cobertura ou inseminação.',
    geo: () => blob([el([-0.655, 1.285, 0.115], [0.036, 0.026, 0.026], true)], { cell: 0.007, k: 0.003 }) },
  { id: 'utero', sys: 'uro', nome: 'Útero e vagina', lat: 'Uterus, vagina', cor: '#d98aae',
    desc: 'Útero em forma de T ou Y: dois cornos curtos e um corpo grande, onde a gestação se desenvolve. Segue-se a cérvix e a vagina, entre o reto, acima, e a bexiga, abaixo.',
    clin: 'A conformação da vulva e o fechamento da cérvix são as barreiras contra a endometrite, principal causa de infertilidade da égua.',
    geo: () => merge([...[1, -1].map(s => tube([[-0.665, 1.275, s * 0.105], [-0.72, 1.24, s * 0.085], [-0.79, 1.225, s * 0.04], [-0.83, 1.225, 0]], [0.011, 0.022, 0.026, 0.03], { radial: 9 })),
      tube([[-0.83, 1.225, 0], [-0.94, 1.225, 0], [-1.0, 1.225, 0], [-1.11, 1.215, 0]], [0.03, 0.034, 0.022, 0.028], { radial: 10 })]) },
];

// percursos guiados: cada passo aponta uma estrutura e traz um texto próprio
export const PERCURSOS = [
  { id: 'alimento', nome: 'Caminho do alimento', sis: ['dig'], passos: [
    ['lingua', 'O capim é triturado pelos molares em movimentos laterais. Um cavalo produz de 10 a 12 litros de saliva por dia, só quando mastiga.'],
    ['esofago', 'O bolo desce pelo esôfago, visível como uma onda no lado esquerdo do pescoço. Daqui em diante é via de mão única: não há vômito.'],
    ['estomago', 'O estômago é pequeno e esvazia rápido. Foi feito para receber pouco alimento muitas vezes ao dia.'],
    ['delgado', 'Em 20 metros de intestino delgado são digeridos e absorvidos amido, proteína e gordura. O trânsito leva de 1 a 3 horas.'],
    ['ceco', 'A fibra chega ao ceco, onde bactérias a fermentam por horas e produzem ácidos graxos voláteis, a principal fonte de energia do cavalo.'],
    ['colonmaior', 'A fermentação continua pelos quatro segmentos do cólon maior. Repare no estreitamento brusco da flexura pélvica, à esquerda, junto à pelve.'],
    ['colonmenor', 'No cólon menor a água é reabsorvida e as síbalas ganham forma. Cerca de 36 a 48 horas depois da mastigação, o que sobrou sai pelo reto.'],
  ] },
  { id: 'ar', nome: 'Caminho do ar', sis: ['resp'], passos: [
    ['nasal', 'O cavalo só respira pelo nariz. No galope, as narinas dilatam e cada passada corresponde a exatamente um ciclo respiratório.'],
    ['gutural', 'Ao lado da faringe abrem-se as bolsas guturais, estrutura que só os equídeos têm.'],
    ['laringe', 'A glote abre ao máximo no esforço. Qualquer cartilagem que não abduza vira ruído e perda de desempenho.'],
    ['traqueia', 'A traqueia leva o ar pelo pescoço até a bifurcação, acima da base do coração.'],
    ['pulmaod', 'Nos pulmões, o sangue troca gás com o ar. O campo pulmonar se estende muito para trás, sobre o diafragma inclinado.'],
    ['diafragma', 'O diafragma é o motor da inspiração em repouso. Sua inclinação explica por que tórax e abdome se sobrepõem sob as costelas.'],
  ] },
  { id: 'sangue', nome: 'Do coração ao casco', sis: ['circ'], passos: [
    ['coracao', 'Cada batimento de um cavalo em repouso ejeta perto de 1 litro de sangue. No galope, a frequência passa de 220 por minuto.'],
    ['aorta', 'O sangue sai pela aorta. Do arco parte o tronco braquiocefálico, rumo à cabeça e aos anteriores.'],
    ['atoracico', 'Pelo braço e antebraço, a artéria desce sempre pela face medial, protegida, até o boleto.'],
    ['digitais', 'No boleto, artéria, veia e nervo digitais correm juntos de cada lado. É aqui que se sente o pulso digital e se faz o bloqueio anestésico.'],
    ['falanges', 'Dentro do casco, a falange distal fica suspensa pelas lâminas. A circulação desse tecido é o centro da laminite.'],
    ['jugular', 'O sangue volta pelas veias. A jugular, no sulco do pescoço, é o acesso venoso do dia a dia.'],
  ] },
  { id: 'nervo', nome: 'O nervo mais longo', sis: ['nerv', 'resp', 'circ'], passos: [
    ['encefalo', 'O comando de abrir a laringe nasce no tronco encefálico.'],
    ['vago', 'O sinal desce pelo nervo vago, ao longo de todo o pescoço, e entra no tórax.'],
    ['recorrente', 'Dentro do tórax, o ramo recorrente esquerdo dá a volta no arco da aorta e sobe tudo de novo. São mais de 2 metros de axônio num cavalo grande.'],
    ['aorta', 'A volta em torno da aorta é herança do desenvolvimento embrionário. O nervo direito faz um caminho mais curto, em torno da artéria subclávia.'],
    ['laringe', 'Chegando à laringe, ele move a cartilagem aritenoide. As fibras mais longas são as primeiras a degenerar, e por isso o lado esquerdo é o que falha.'],
  ] },
];
