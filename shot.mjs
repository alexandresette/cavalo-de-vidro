// Captura quadros parados do atlas para conferência. uso: node shot.mjs <saida> '<json de cenas>'
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const root = '/home/claude/cavalo', out = process.argv[2] || 'shots';
const cenas = JSON.parse(process.argv[3] || '[{"n":"ini"}]');
const tipos = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8123);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 400)); });
p.on('pageerror', e => console.log('[pageerror]', e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (rt) => { const f = rt.request().url().replace('https://cdn.jsdelivr.net/npm/three@0.170.0/', root + '/node_modules/three/'); rt.fulfill({ path: f, contentType: 'text/javascript' }); });
await p.route('https://fonts.g*/**', rt => rt.abort());
const t0 = Date.now();
await p.goto('http://localhost:8123/index.html?still');
await p.waitForFunction(() => document.title === 'pronto', null, { timeout: 180000 });
console.log('carga ms', Date.now() - t0);
fs.mkdirSync(out, { recursive: true });
for (const c of cenas) {
  await p.evaluate((c) => { const k = window.__cavalo, T = k.THREE;
    if (c.sis) k.estado.sisOn = new Set(c.sis);
    if (c.pele) k.setPele(c.pele);
    if (c.modo) k.setModo(c.modo);
    if (c.sel !== undefined) k.seleciona(c.sel);
    if (c.cam) { k.camera.position.set(...c.cam); k.controls.target.set(...(c.alvo || [0.15, 1.1, 0])); }
    if (c.js) eval(c.js);
    k.controls.update(); k.sincroniza(); k.quadro(performance.now()); }, c);
  await p.waitForTimeout(700);
  await p.evaluate(() => window.__cavalo.quadro(performance.now()));
  await p.screenshot({ path: `${out}/${c.n}.jpg`, type: 'jpeg', quality: 82, clip: c.clip });
}
await b.close(); srv.close();
