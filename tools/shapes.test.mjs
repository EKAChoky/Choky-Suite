// v4.1: forma de la foto y de la mascota — se guarda con la imagen, viaja a los trabajos, sobrevive al reinicio y se dibuja.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const b = await puppeteer.launch({ headless: true, executablePath: exe });
const p = await b.newPage(); await p.setViewport({ width: 1300, height: 920 });
const errs = []; p.on('pageerror', e => errs.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = m => { console.error('FALLO formas:', m); process.exitCode = 1; };
await p.goto('file:///' + path.resolve('dist/BotonesSuscripcion.html').split(path.sep).join('/'));
await p.evaluate(() => localStorage.clear()); await p.reload(); await sleep(1200);
// foto de prueba: cuadro rojo con franja azul (generada aquí)
const png = await p.evaluate(async () => { const c = new OffscreenCanvas(200, 200), x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 200, 200); x.fillStyle = '#00f'; x.fillRect(0, 80, 200, 40);
  const bl = await c.convertToBlob({ type: 'image/png' }); return Array.from(new Uint8Array(await bl.arrayBuffer())); });
const fp = path.resolve('test-out/shape-photo.png'); fs.mkdirSync('test-out', { recursive: true }); fs.writeFileSync(fp, Buffer.from(png));
await (await p.$('#foto')).uploadFile(fp); await sleep(800);
await p.click('[data-tab=ajustes]'); await sleep(400);
const setSh = async (which, k, v) => p.evaluate((w, k, v) => { const el = document.querySelector(`.shapeEd[data-shape="${w}"] [data-sh="${k}"]`); if (!el) return false;
  if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); return true; }, which, k, v);
for (const [w, k, v] of [['photo', 'shape', 'hex'], ['photo', 'border', true], ['photo', 'borderColor', '#00ff00'], ['photo', 'borderW', 8], ['mascot', 'shape', 'star'], ['mascot', 'shadow', true]])
  if (!await setSh(w, k, v)) fail(`no existe el control ${w}.${k}`);
await p.screenshot({ path: 'test-out/shapes_ajustes.png' });
const st = await p.evaluate(() => { const sh = JSON.parse(localStorage.getItem('chokyShapes') || '{}'); return { keys: Object.keys(sh), first: Object.values(sh)[0], mascot: MASCOT_SHAPE }; });
if (st.keys.length !== 1 || st.first.shape !== 'hex' || !st.first.border) fail('la forma de la foto no se guardó con la imagen: ' + JSON.stringify(st));
if (!st.mascot || st.mascot.shape !== 'star') fail('la forma de la mascota no se aplicó');
// viaja a Suscripción y a las otras pestañas
const jobs = await p.evaluate(() => { const r = {}; __shapes.setTab('sub'); r.sub = __shapes.curJob().cfg._photoShape; r.qr = window.__kitResolve ? __kitResolve({ kind: 'qr' })._photoShape : null; return r; });
if (!jobs.sub || jobs.sub.shape !== 'hex') fail('Suscripción no recibe la forma: ' + JSON.stringify(jobs.sub));
if (!jobs.qr || jobs.qr.shape !== 'hex') fail('las pestañas no reciben la forma: ' + JSON.stringify(jobs.qr));
// se dibuja: en el hexágono las esquinas del recuadro del avatar quedan sin rojo; con el círculo antiguo también, pero el borde verde solo existe con la forma
const drawn = await p.evaluate(() => { const W = 1920, H = 1080, oc = new OffscreenCanvas(W, H), x = oc.getContext('2d'); const c = Object.assign({}, __shapes.curJob().cfg, { _photo: __shapes.photo(), _idle: false, cursor: false });
  elDraw(x, W, H, 2.0, c, false); const d = x.getImageData(0, 0, W, H).data; let g = 0, r = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 1] > 200 && d[i] < 60 && d[i + 2] < 60 && d[i + 3] > 200) g++; if (d[i] > 200 && d[i + 1] < 40 && d[i + 2] < 40) r++; } return { g, r }; });
if (drawn.g < 200) fail('no se ve el borde verde del avatar: ' + JSON.stringify(drawn)); if (drawn.r < 200) fail('no se ve la foto: ' + JSON.stringify(drawn));
// sobrevive al reinicio
await p.reload(); await sleep(1500);
const after = await p.evaluate(() => ({ ph: __shapes.photoShapeNow().shape, ma: MASCOT_SHAPE && MASCOT_SHAPE.shape }));
if (after.ph !== 'hex' || after.ma !== 'star') fail('no se recuerda tras reiniciar: ' + JSON.stringify(after));
// todas las formas dibujan sin error
const all = await p.evaluate(() => { const out = []; const oc = new OffscreenCanvas(300, 300), x = oc.getContext('2d');
  for (const s of Object.keys(SHAPE_NAMES)) { try { x.clearRect(0, 0, 300, 300); drawShaped(x, __shapes.photo(), 150, 150, 200, { shape: s, border: true, shadow: true, zoom: 1.3, ox: 10, oy: -5 }); drawMascot(x, 150, 290, 200, 0.5, 'peek'); out.push(s); } catch (e) { out.push(s + ':' + e.message); } } return out; });
if (all.some(s => s.includes(':'))) fail('formas con error: ' + all.join(', '));
if (errs.length) fail('errores en la página: ' + errs.join(' | '));
await b.close();
if (!process.exitCode) console.log(`Formas OK: ${all.length} formas, guardadas con la foto, en Suscripción y pestañas, tras reinicio, borde visible (${drawn.g} px)`);
