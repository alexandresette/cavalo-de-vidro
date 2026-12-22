import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SISTEMAS, ESTRUTURAS, PERCURSOS, corpo } from './anatomy.js';

const $ = (id) => document.getElementById(id);
const PARADO = new URLSearchParams(location.search).has('still');   // para testes: sem laço de desenho
const SIS = Object.fromEntries(SISTEMAS.map(s => [s.id, s]));
const ACENTO = new THREE.Color('#f2b45c');

// ---------------------------------------------------------------- cena
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a1317');
const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 60);
camera.position.set(2.6, 1.8, -4.3);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0.15, 1.1, 0); controls.enableDamping = true; controls.dampingFactor = 0.09;
controls.minDistance = 0.04; controls.maxDistance = 9; controls.zoomToCursor = true; controls.zoomSpeed = 1.1;

scene.add(new THREE.HemisphereLight(0xd6ecf5, 0x141d21, 1.15));
const sol = new THREE.DirectionalLight(0xfff1dc, 1.7); sol.position.set(2, 3.2, -2.4); scene.add(sol);
const contra = new THREE.DirectionalLight(0x8fd8e6, 0.9); contra.position.set(-2.5, 1.6, 3); scene.add(contra);

const piso = new THREE.PolarGridHelper(3.2, 12, 8, 96, 0x2c4a52, 0x1a2c32); piso.material.transparent = true; piso.material.opacity = 0.55; scene.add(piso);

const plano = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);   // plano de corte
let composer = null, bloom = null;
function montaComposer() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.7, 0.82); composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
try { montaComposer(); } catch (e) { composer = null; }

// ---------------------------------------------------------------- pele: vidro ou pelagem
const U = { uTime: { value: 0 }, uLens: { value: new THREE.Vector3(0, 0, 0) } };
const peleVS = `#include <common>
#include <clipping_planes_pars_vertex>
varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vWN;
void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vWN = normalize(mat3(modelMatrix) * normal);
  vec4 mvPosition = viewMatrix * wp; vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const peleFS = `#include <common>
#include <clipping_planes_pars_fragment>
uniform float uTime; uniform vec3 uLens; uniform float uModo; uniform float uAlpha;
varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vWN;
void main(){
  #include <clipping_planes_fragment>
  if (uLens.z > 0.0 && distance(gl_FragCoord.xy, uLens.xy) < uLens.z) discard;
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float f = pow(clamp(1.0 - abs(dot(n, normalize(vV))), 0.0, 1.0), 2.4);
  if (uModo < 0.5) {
    float varre = smoothstep(0.92, 1.0, sin(vW.y * 3.2 - uTime * 0.9));
    float a = (0.028 + f * 0.62 + varre * 0.07) * uAlpha;
    gl_FragColor = vec4(vec3(0.42, 0.80, 0.88) * (0.55 + f * 1.0 + varre * 0.5), a);
  } else {
    vec3 wn = normalize(vWN);
    float d = 0.5 + 0.5 * dot(wn, normalize(vec3(0.35, 0.8, -0.5)));
    float pontas = smoothstep(0.62, 0.42, vW.y) + smoothstep(1.56, 1.69, vW.x) * 0.8 + smoothstep(-1.12, -1.2, vW.x);
    vec3 cor = mix(vec3(0.33, 0.165, 0.075), vec3(0.055, 0.04, 0.035), clamp(pontas, 0.0, 1.0));
    gl_FragColor = vec4(cor * (0.28 + 0.95 * d * d) + vec3(0.5, 0.42, 0.34) * f * 0.35, 1.0);
  }
  #include <colorspace_fragment>
}`;
const matPele = (modo) => new THREE.ShaderMaterial({
  vertexShader: peleVS, fragmentShader: peleFS, clipping: true,
  uniforms: { uTime: U.uTime, uLens: U.uLens, uModo: { value: modo }, uAlpha: { value: 1 } },
  transparent: modo === 0, depthWrite: modo === 1, side: THREE.DoubleSide,
});
const matVidro = matPele(0), matPelo = matPele(1);
let pele = null;

// ---------------------------------------------------------------- estruturas
const itens = new Map();    // id -> { def, mesh, cor, centro, raio }
const estado = { sisOn: new Set(SISTEMAS.map(s => s.id)), ocultas: new Set(), sel: null, hover: null, isolada: null,
  modo: 'explorar', pele: 'vidro', vistos: new Set(), lente: 130, corte: { eixo: 'x', pos: 0.52, inv: false } };
try { JSON.parse(localStorage.getItem('cavalo-vidro-vistos') || '[]').forEach(i => estado.vistos.add(i)); } catch (e) {}

function criaMesh(def) {
  const g = def.geo(); g.computeBoundingSphere();
  const cor = new THREE.Color(def.cor || SIS[def.sys].cor);
  const fino = g.boundingSphere.radius < 0.02;
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: def.sys === 'esq' ? 0.62 : 0.42, metalness: 0.04, emissive: cor, emissiveIntensity: def.sys === 'nerv' ? 0.5 : 0.16,
    side: THREE.DoubleSide, transparent: !!def.opac, opacity: def.opac || 1, depthWrite: !def.opac });
  const mesh = new THREE.Mesh(g, m); mesh.userData.id = def.id; mesh.renderOrder = def.opac ? 2 : 1;
  scene.add(mesh);
  itens.set(def.id, { def, mesh, cor, centro: g.boundingSphere.center.clone(), raio: g.boundingSphere.radius, fino });
}

function visivel(it) { return estado.sisOn.has(it.def.sys) && !estado.ocultas.has(it.def.id); }
function atualizaVisual() {
  const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 260);
  for (const [id, it] of itens) {
    const m = it.mesh.material, vis = visivel(it) || id === estado.sel;
    it.mesh.visible = vis; if (!vis) continue;
    const fantasma = estado.isolada && estado.isolada !== id;
    const foco = quiz.revela || (estado.modo === 'percurso' ? estado.sel : null), recuo = foco && foco !== id;   // percurso e resposta do desafio: o resto recua
    const base = recuo ? Math.min(0.16, it.def.opac || 1) : it.def.opac || 1;
    m.opacity = fantasma ? 0.045 : base; m.transparent = fantasma || base < 1; m.depthWrite = !m.transparent;
    const eSel = id === estado.sel || id === quiz.revela, eHov = id === estado.hover;
    m.emissive.copy(eSel ? ACENTO : it.cor);
    m.emissiveIntensity = eSel ? 0.55 + 0.3 * pulso : eHov ? 0.55 : it.def.sys === 'nerv' ? 0.5 : 0.16;
    if (id === quiz.certo) { m.emissive.set('#7fd69a'); m.emissiveIntensity = 0.9; }
  }
  if (pele) {
    pele.visible = estado.pele !== 'nenhuma';
    pele.material = estado.pele === 'pelagem' ? matPelo : matVidro;
    pele.renderOrder = estado.pele === 'pelagem' ? 0 : 5;
  }
}

// ---------------------------------------------------------------- painel de sistemas
function montaPainel() {
  const lista = $('lista'); lista.innerHTML = '';
  for (const s of SISTEMAS) {
    const d = document.createElement('div'); d.className = 'sis'; d.dataset.sis = s.id;
    const ests = ESTRUTURAS.filter(e => e.sys === s.id);
    d.innerHTML = `<div class="sisCab"><button class="nome" aria-expanded="false"><span class="ponto" style="background:${s.cor}"></span>${s.nome}</button>
      <span class="n">${ests.length}</span><button class="so" title="Mostrar só este sistema">só</button>
      <button class="chave" aria-pressed="true" aria-label="Mostrar ${s.nome}"></button></div><div class="itens"></div>`;
    const box = d.querySelector('.itens');
    for (const e of ests) { const b = document.createElement('button'); b.className = 'item'; b.dataset.id = e.id; b.textContent = e.nome; b.onclick = () => seleciona(e.id, true); box.appendChild(b); }
    d.querySelector('.nome').onclick = (ev) => { const a = d.classList.toggle('aberta'); ev.currentTarget.setAttribute('aria-expanded', a); };
    d.querySelector('.chave').onclick = () => { estado.sisOn.has(s.id) ? estado.sisOn.delete(s.id) : estado.sisOn.add(s.id); sincroniza(); };
    d.querySelector('.so').onclick = () => { const so = estado.sisOn.size === 1 && estado.sisOn.has(s.id); estado.sisOn = new Set(so ? SISTEMAS.map(x => x.id) : [s.id]); sincroniza(); };
    lista.appendChild(d);
  }
  lista.querySelector('.sis').classList.add('aberta');
}
function sincroniza() {
  document.querySelectorAll('.sis').forEach(d => d.querySelector('.chave').setAttribute('aria-pressed', estado.sisOn.has(d.dataset.sis)));
  document.querySelectorAll('.item').forEach(b => { const id = b.dataset.id;
    b.classList.toggle('sel', id === estado.sel); b.classList.toggle('visto', estado.vistos.has(id)); b.classList.toggle('oculta', estado.ocultas.has(id)); });
  $('progN').textContent = `${estado.vistos.size} de ${ESTRUTURAS.length}`;
  $('aIsolar').setAttribute('aria-pressed', !!estado.isolada);
  if (estado.sel) $('aOcultar').textContent = estado.ocultas.has(estado.sel) ? 'Mostrar' : 'Ocultar';
  pede();
}
$('busca').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  document.querySelectorAll('.sis').forEach(d => { let n = 0;
    d.querySelectorAll('.item').forEach(b => { const def = itens.get(b.dataset.id)?.def; const t = (b.textContent + ' ' + (def?.lat || '')).toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''); const ok = !q || t.includes(q); b.hidden = !ok; if (ok) n++; });
    d.hidden = n === 0; if (q) d.classList.add('aberta'); });
});
$('abrePainel').onclick = () => $('painel').classList.toggle('aberto');

// ---------------------------------------------------------------- seleção e ficha
function seleciona(id, focar = false) {
  estado.sel = id; if (estado.isolada) estado.isolada = id;
  const f = $('ficha');
  if (!id) { f.hidden = true; estado.isolada = null; sincroniza(); return; }
  const it = itens.get(id), d = it.def;
  estado.vistos.add(id); try { localStorage.setItem('cavalo-vidro-vistos', JSON.stringify([...estado.vistos])); } catch (e) {}
  $('fPonto').style.background = d.cor || SIS[d.sys].cor; $('fSis').textContent = SIS[d.sys].nome;
  $('fNome').textContent = d.nome; $('fLat').textContent = d.lat; $('fDesc').textContent = d.desc; $('fClinTxt').textContent = d.clin;
  f.hidden = estado.modo === 'quiz'; f.scrollTop = 0;
  const b = document.querySelector(`.item[data-id="${id}"]`);
  if (b) { b.closest('.sis').classList.add('aberta'); b.scrollIntoView({ block: 'nearest' }); }
  if (focar) foca(id);
  sincroniza();
}
$('fFecha').onclick = () => seleciona(null);
$('aFocar').onclick = () => estado.sel && foca(estado.sel, 2.1);
$('aIsolar').onclick = () => { estado.isolada = estado.isolada ? null : estado.sel; sincroniza(); };
$('aOcultar').onclick = () => { const id = estado.sel; if (!id) return; if (estado.ocultas.has(id)) { estado.ocultas.delete(id); sincroniza(); } else { estado.ocultas.add(id); seleciona(null); } };

// ---------------------------------------------------------------- câmera
let voo = null;
function voa(pos, alvo, ms = 900) { voo = { p0: camera.position.clone(), a0: controls.target.clone(), p1: pos, a1: alvo, t0: performance.now(), ms }; pede(); }
function foca(id, fator = 2.9, deLado = false) {
  const it = itens.get(id); if (!it) return;
  // deLado: vista três quartos pelo lado em que a estrutura fica (linha média: lado esquerdo, o padrão dos atlas)
  const dir = deLado ? new THREE.Vector3(0.5, 0.3, it.centro.z > 0.03 ? 1 : -1).normalize() : camera.position.clone().sub(controls.target).normalize();
  const dist = Math.max(it.raio * fator, 0.22) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * 0.85;
  voa(it.centro.clone().add(dir.multiplyScalar(dist)), it.centro.clone());
}
const VISTAS = { esq: [0.15, 1.15, -5.2], dir: [0.15, 1.15, 5.2], dorsal: [0.15, 6.2, -0.01], cranial: [5.6, 1.45, -0.01], ini: [2.6, 1.8, -4.3] };
function vista(v) { voa(new THREE.Vector3(...VISTAS[v]), new THREE.Vector3(0.15, v === 'dorsal' ? 1.0 : 1.1, 0)); }
document.querySelectorAll('[data-vista]').forEach(b => b.onclick = () => vista(b.dataset.vista));

// ---------------------------------------------------------------- apontar e clicar
const raio = new THREE.Raycaster(), mouse = new THREE.Vector2(), px = { x: -999, y: -999, dentro: false };
function alvoSob(cx, cy) {
  const r = canvas.getBoundingClientRect(); mouse.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  raio.setFromCamera(mouse, camera);
  const cortando = estado.modo === 'corte';
  const ok = (p) => !cortando || plano.distanceToPoint(p) >= 0;
  let limite = Infinity;
  if (estado.pele === 'pelagem' && pele?.visible) {   // a pelagem opaca bloqueia, exceto dentro da lente ou no lado cortado
    const naLente = estado.modo === 'lente' && Math.hypot(cx - px.x, cy - px.y) < estado.lente;
    if (!naLente) { const h = raio.intersectObject(pele, false).find(h => ok(h.point)); if (h) limite = h.distance; }
  }
  const alvos = []; for (const it of itens.values()) if (it.mesh.visible && !(estado.isolada && estado.isolada !== it.def.id)) alvos.push(it.mesh);
  const hits = raio.intersectObjects(alvos, false).filter(h => ok(h.point) && h.distance < limite);
  if (!hits.length) return null;
  // estruturas finas (nervos, vasos) ganham de superfícies grandes logo atrás; o diafragma translúcido não bloqueia
  const primeiro = hits.find(h => !itens.get(h.object.userData.id).def.opac) || hits[0];
  return primeiro.object.userData.id;
}
let pendHover = false;
canvas.addEventListener('pointermove', (e) => {
  px.x = e.clientX; px.y = e.clientY; px.dentro = true; posLente();
  if (pendHover || e.buttons) return; pendHover = true;
  requestAnimationFrame(() => { pendHover = false;
    const id = alvoSob(px.x, px.y); if (id !== estado.hover) { estado.hover = id; pede(); }
    const d = $('dica'); canvas.style.cursor = id ? 'pointer' : 'grab';
    if (id && estado.modo !== 'quiz' && e.pointerType === 'mouse') { d.hidden = false; d.textContent = itens.get(id).def.nome; d.style.left = px.x + 'px'; d.style.top = px.y + 'px'; } else d.hidden = true; });
});
canvas.addEventListener('pointerleave', () => { px.dentro = false; estado.hover = null; $('dica').hidden = true; posLente(); pede(); });
let baixo = null;
canvas.addEventListener('pointerdown', (e) => { baixo = { x: e.clientX, y: e.clientY, t: performance.now() }; voo = null; });
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') $('dica').hidden = true;
  if (!baixo || Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) > 6) return;
  px.x = e.clientX; px.y = e.clientY;
  const id = alvoSob(e.clientX, e.clientY);
  if (estado.modo === 'quiz') { if (id) quizClique(id); return; }
  if (estado.modo === 'percurso') { if (id) seleciona(id); return; }
  seleciona(id);
});
canvas.addEventListener('dblclick', (e) => { const id = alvoSob(e.clientX, e.clientY); if (id && estado.modo !== 'quiz') foca(id, 2.2); });
addEventListener('keydown', (e) => {
  if (e.target.matches('input,select')) return;
  if (e.key === 'Escape') seleciona(null);
  else if (e.key === 'f' && estado.sel) foca(estado.sel, 2.1);
  else if (e.key === 'i' && estado.sel) $('aIsolar').click();
  else if (e.key === 'h' && estado.sel) $('aOcultar').click();
  else if (estado.modo === 'percurso' && e.key === 'ArrowRight') $('pProx').click();
  else if (estado.modo === 'percurso' && e.key === 'ArrowLeft') $('pAnt').click();
});

// ---------------------------------------------------------------- modos
function posLente() {
  const on = estado.modo === 'lente' && px.dentro, a = $('aro'); a.hidden = !on;
  if (on) { a.style.left = px.x + 'px'; a.style.top = px.y + 'px'; a.style.width = a.style.height = estado.lente * 2 + 'px'; }
  const r = canvas.getBoundingClientRect(), k = renderer.getPixelRatio();
  U.uLens.value.set((px.x - r.left) * k, (r.height - (px.y - r.top)) * k, on ? estado.lente * k : 0); pede();
}
function aplicaCorte() {
  const c = estado.corte, lim = { x: [-1.4, 1.8], y: [0, 2.2], z: [-0.45, 0.45] }[c.eixo], v = lim[0] + (lim[1] - lim[0]) * c.pos, s = c.inv ? 1 : -1;
  plano.normal.set(c.eixo === 'x' ? s : 0, c.eixo === 'y' ? s : 0, c.eixo === 'z' ? s : 0); plano.constant = -s * v;
  renderer.clippingPlanes = estado.modo === 'corte' ? [plano] : []; pede();
}
function setPele(p) { estado.pele = p; document.querySelectorAll('[data-pele]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pele === p)); pede(); }
function setModo(m) {
  if (estado.modo === 'quiz' && m !== 'quiz') quizSai();
  if (estado.modo === 'percurso' && m !== 'percurso') estado.sisOn = new Set(SISTEMAS.map(s => s.id));
  estado.modo = m;
  document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === m));
  $('sub').hidden = m === 'explorar';
  $('subCorte').hidden = m !== 'corte'; $('subLente').hidden = m !== 'lente'; $('subPerc').hidden = m !== 'percurso'; $('subQuiz').hidden = m !== 'quiz';
  $('painel').style.visibility = m === 'quiz' ? 'hidden' : '';
  if (m === 'lente' && estado.pele !== 'pelagem') setPele('pelagem');
  if (m === 'corte' && estado.pele === 'nenhuma') setPele('vidro');
  if (m === 'percurso') percIr(0);
  if (m === 'quiz') quizInicia();
  aplicaCorte(); posLente(); sincroniza();
}
document.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => setModo(b.dataset.modo));
document.querySelectorAll('[data-pele]').forEach(b => b.onclick = () => setPele(b.dataset.pele));
$('cEixo').onchange = (e) => { estado.corte.eixo = e.target.value; estado.corte.pos = 0.5; $('cPos').value = 500; aplicaCorte(); };
$('cPos').oninput = (e) => { estado.corte.pos = e.target.value / 1000; aplicaCorte(); };
$('cInv').onclick = () => { estado.corte.inv = !estado.corte.inv; aplicaCorte(); };
$('lRaio').oninput = (e) => { estado.lente = +e.target.value; posLente(); };

// percursos
const perc = { q: 0, i: 0 };
PERCURSOS.forEach((p, i) => { const o = document.createElement('option'); o.value = i; o.textContent = p.nome; $('pQual').appendChild(o); });
function percIr(i) {
  const p = PERCURSOS[perc.q]; perc.i = Math.max(0, Math.min(p.passos.length - 1, i));
  const [id, txt] = p.passos[perc.i], sis = itens.get(id).def.sys;
  estado.sisOn = new Set([...p.sis, sis]); estado.ocultas.delete(id); estado.isolada = null;
  if (estado.pele === 'pelagem') setPele('vidro');
  $('pTxt').textContent = txt; $('pCont').textContent = `${perc.i + 1} de ${p.passos.length}`;
  $('pAnt').disabled = perc.i === 0; $('pProx').textContent = perc.i === p.passos.length - 1 ? 'Recomeçar' : 'Próximo';
  seleciona(id); foca(id, 2.9, true);
}
$('pQual').onchange = (e) => { perc.q = +e.target.value; percIr(0); };
$('pAnt').onclick = () => percIr(perc.i - 1);
$('pProx').onclick = () => percIr(perc.i === PERCURSOS[perc.q].passos.length - 1 ? 0 : perc.i + 1);

// desafio
const quiz = { fila: [], i: 0, pontos: 0, erros: 0, revela: null, certo: null, travado: false };
const RODADAS = 8;
function quizInicia() {
  seleciona(null); estado.isolada = null; estado.ocultas.clear();
  let pool = ESTRUTURAS.filter(e => estado.sisOn.has(e.sys) && !e.opac); if (pool.length < RODADAS) { estado.sisOn = new Set(SISTEMAS.map(s => s.id)); pool = ESTRUTURAS.filter(e => !e.opac); }
  quiz.fila = pool.map(e => [Math.random(), e.id]).sort((a, b) => a[0] - b[0]).slice(0, RODADAS).map(x => x[1]);
  quiz.i = 0; quiz.pontos = 0; $('qNovo').hidden = true; $('qPular').hidden = false; $('qRot').textContent = 'Encontre no cavalo';
  if (estado.pele === 'pelagem') setPele('vidro');
  vista('ini'); quizPergunta();
}
function quizPergunta() {
  quiz.erros = 0; quiz.revela = null; quiz.certo = null; quiz.travado = false;
  $('qAlvo').textContent = itens.get(quiz.fila[quiz.i]).def.nome; $('qRet').textContent = 'Gire, aproxime e clique na estrutura.'; $('qRet').className = '';
  $('qCont').textContent = `${quiz.i + 1} de ${RODADAS} · ${quiz.pontos} pts`; $('qPular').textContent = 'Mostrar onde fica'; pede();
}
function quizTrava() { quiz.travado = true; $('qPular').textContent = quiz.i === RODADAS - 1 ? 'Ver resultado' : 'Próxima'; }
function quizClique(id) {
  if (quiz.travado) return; const alvo = quiz.fila[quiz.i], r = $('qRet');
  if (id === alvo) { const g = quiz.erros === 0 ? 2 : 1; quiz.pontos += g; quiz.certo = id; estado.vistos.add(id);
    r.textContent = `Certo, mais ${g} ${g > 1 ? 'pontos' : 'ponto'}. ${itens.get(id).def.clin}`; r.className = 'ok'; $('qCont').textContent = `${quiz.i + 1} de ${RODADAS} · ${quiz.pontos} pts`; quizTrava(); }
  else { quiz.erros++; r.textContent = `Esse é ${itens.get(id).def.nome.toLowerCase()}. Tente de novo.`; r.className = 'no'; }
  pede();
}
$('qPular').onclick = () => {
  if (quiz.travado) { quiz.i++; quiz.i >= RODADAS ? quizFim() : quizPergunta(); return; }
  const id = quiz.fila[quiz.i]; quiz.revela = id; foca(id, 3.4, true); $('qRet').textContent = itens.get(id).def.desc; $('qRet').className = ''; quizTrava(); };
function quizFim() {
  quiz.revela = quiz.certo = null; const max = RODADAS * 2, p = quiz.pontos;
  $('qRot').textContent = 'Resultado'; $('qAlvo').textContent = `${p} de ${max} pontos`;
  $('qRet').textContent = p >= max * 0.85 ? 'Domínio muito bom dessas regiões.' : p >= max * 0.5 ? 'Boa base. Vale repetir com outro sorteio.' : 'Explore os sistemas com calma e volte ao desafio.'; $('qRet').className = '';
  $('qCont').textContent = ''; $('qNovo').hidden = false; $('qPular').hidden = true; try { localStorage.setItem('cavalo-vidro-vistos', JSON.stringify([...estado.vistos])); } catch (e) {} sincroniza();
}
$('qNovo').onclick = quizInicia;
function quizSai() { quiz.revela = quiz.certo = null; quiz.travado = false; }

// ---------------------------------------------------------------- desenho
function tamanho() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  if (w > 820) camera.setViewOffset(w, h, -130, 30, w, h); else camera.clearViewOffset();   // compensa o painel da esquerda e a barra de baixo
  camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
  pede();
}
addEventListener('resize', tamanho);
let sujo = true; const pede = () => { sujo = true; };
controls.addEventListener('change', pede);
function quadro(t) {
  if (voo) { const k = Math.min(1, (t - voo.t0) / voo.ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(voo.p0, voo.p1, e); controls.target.lerpVectors(voo.a0, voo.a1, e); if (k >= 1) voo = null; sujo = true; }
  controls.update();
  const animando = estado.sel || quiz.revela || quiz.certo || (estado.pele === 'vidro');
  if (sujo || animando) { U.uTime.value = t / 1000; atualizaVisual(); composer ? composer.render() : renderer.render(scene, camera); sujo = false; }
}
function laco(t) { quadro(t); requestAnimationFrame(laco); }

// ---------------------------------------------------------------- carga
async function inicia() {
  tamanho(); montaPainel();
  const barra = document.querySelector('#barra i'), txt = $('cargaTxt'), pausa = () => new Promise(r => setTimeout(r, 0));
  await pausa();
  pele = new THREE.Mesh(corpo(), matVidro); pele.renderOrder = 5; scene.add(pele);
  barra.style.width = '18%';
  for (let i = 0; i < ESTRUTURAS.length; i++) {
    const d = ESTRUTURAS[i];
    try { criaMesh(d); } catch (e) { console.error('Falha em', d.id, e); }
    if (i % 3 === 0) { barra.style.width = 18 + 82 * (i + 1) / ESTRUTURAS.length + '%'; txt.textContent = SIS[d.sys].nome; await pausa(); }
  }
  for (const d of [...ESTRUTURAS]) if (!itens.has(d.id)) ESTRUTURAS.splice(ESTRUTURAS.indexOf(d), 1);
  sincroniza(); aplicaCorte();
  $('carga').style.opacity = 0; setTimeout(() => $('carga').remove(), 550);
  window.__cavalo = { estado, itens, seleciona, foca, vista, setModo, setPele, quadro, camera, controls, voa, sincroniza, aplicaCorte, posLente, px, THREE };
  if (PARADO) { quadro(performance.now()); document.title = 'pronto'; } else requestAnimationFrame(laco);
}
inicia();
