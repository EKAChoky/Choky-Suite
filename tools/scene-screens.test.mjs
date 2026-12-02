// v4.3 M4: Escenas con las pantallas de la app (Empezando, Vuelvo, Fin, Intro, Stinger, Pantalla final, Gracias) como fondo
// (con o sin sus textos) y como capa normal redimensionable; también en el .html para OBS.
// Uso: npm run build && node tools/scene-screens.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, fileUrl, checker, openApp, exportBtn } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/scene-screens'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
await page.click('[data-tab=escenas]'); await sleep(800);
const SCREENS = ['empezando', 'vuelvo', 'findirecto', 'intro', 'stinger', 'endscreen', 'gracias'];
// píxeles de la escena dibujada a 640×360 en el instante t (fondo + capas, sin guías)
const shot = t => page.evaluate(t => { const S = __sc.SC.S; __sc.runtime && 0; const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d');
  const errs = []; sceneDraw(x, 640, 360, S, t, { alpha: true, onErr: m => errs.push(m) }); const d = x.getImageData(0, 0, 640, 360).data;
  let op = 0, h = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 200) op++; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0; } return { op: op / (640 * 360), h, errs }; }, t);
const setBg = (k, v) => page.evaluate((k, v) => { __sc.set('bg', k, v); __sc.all(); }, k, v);
for (const k of SCREENS) {
  await page.evaluate(() => __sc.newScene && __sc.newScene()); await sleep(300);
  await setBg('type', 'screen'); await setBg('screen', k); await setBg('texts', true); await sleep(500);
  const info = await page.evaluate(() => { const S = __sc.SC.S, L = S.layers.find(x => x.bgScreen); return L ? { n: S.layers.length, kind: L.c.kind, first: S.layers[0] === L, lock: L.lock, box: L.box, W: S.W, H: S.H } : null; });
  C.check(info && info.kind === k && info.first && info.lock && info.box.w === info.W && info.box.h === info.H, `${k}: fondo = capa «Fondo» abajo del todo, bloqueada y a pantalla completa`);
  const a = await shot(2), b = await shot(4.5);
  C.check(a.errs.length === 0 && a.op > 0.97 && a.h !== b.h, `${k}: con textos cubre la escena (${(a.op * 100).toFixed(0)} %) y se mueve`);
  await setBg('texts', false); await sleep(300);
  const c = await shot(2), only = await page.evaluate(() => __sc.SC.S.layers.find(x => x.bgScreen).c.scBgOnly);
  C.check(only === true && c.errs.length === 0 && c.op > 0.97 && c.h !== a.h, `${k}: «solo el fondo animado» quita los textos (imagen distinta, sigue llena)`);
  if (k === 'empezando') { await page.evaluate(() => __sc.all()); await sleep(600); const st = await page.$('#scStage'); await st.screenshot({ path: path.join(OUT, 'empezando-fondo.png') }); }
}
// cambiar de pantalla sustituye la capa; volver a «Transparente» la quita
await setBg('type', 'screen'); await setBg('screen', 'vuelvo'); await sleep(200); await setBg('screen', 'findirecto'); await sleep(200);
let n = await page.evaluate(() => __sc.SC.S.layers.filter(x => x.bgScreen).map(x => x.c.kind));
C.check(n.length === 1 && n[0] === 'findirecto', `Cambiar la pantalla de fondo deja una sola capa de fondo (${n})`);
await setBg('type', 'none'); n = await page.evaluate(() => __sc.SC.S.layers.filter(x => x.bgScreen).length); C.check(n === 0, 'Fondo «Transparente» quita la capa de la pantalla');
// como capa normal, redimensionable y encima de otro fondo
await page.evaluate(() => __sc.newScene && __sc.newScene()); await sleep(200);
await setBg('type', 'theme');
const lay = await page.evaluate(() => { const L = __sc.add('el:vuelvo'); return { box: Object.assign({}, L.box), W: __sc.SC.S.W, H: __sc.SC.S.H, id: L.id }; });
C.check(Math.abs(lay.box.w - lay.W * 0.5) < 2 && Math.abs(lay.box.h - lay.H * 0.5) < 2, `«Vuelvo enseguida» como capa: empieza a la mitad del lienzo (${Math.round(lay.box.w)}×${Math.round(lay.box.h)})`);
await page.evaluate(id => { const L = __sc.SC.S.layers.find(x => x.id === id); L.box.x = 100; L.box.y = 80; L.box.w = 800; L.box.h = 450; L._dirty = true; __sc.save(); __sc.all(); }, lay.id); await sleep(400);
const r = await page.evaluate(() => { const S = __sc.SC.S, cv = new OffscreenCanvas(S.W / 4, S.H / 4), x = cv.getContext('2d'); sceneDraw(x, cv.width, cv.height, S, 3, { alpha: true }); const px = (X, Y) => x.getImageData(X / 4, Y / 4, 1, 1).data;
  return { inside: [...px(500, 300)], outside: [...px(1500, 1000)] }; });
C.check(r.inside[3] > 200, `La capa se dibuja dentro de su caja (pixel ${r.inside.join(',')})`);
await page.evaluate(() => { const L = __sc.SC.S.layers.find(x => x.c && x.c.kind === 'vuelvo'); __sc.sel(L.id); }); await sleep(400);
const hasChk = await page.evaluate(() => !!document.querySelector('#scProps [data-sc="c"][data-k="scBgOnly"]'));
C.check(hasChk, 'Las propiedades de la capa tienen «Solo el fondo animado (sin textos)»');
// vertical: el fondo sigue a pantalla completa
await page.evaluate(() => __sc.newScene && __sc.newScene()); await setBg('type', 'screen'); await setBg('screen', 'empezando'); await setBg('texts', true); await page.evaluate(() => { const c = document.getElementById('scHasV'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(500);
const v = await page.evaluate(() => { const S = __sc.SC.S; const cv = new OffscreenCanvas(270, 480), x = cv.getContext('2d'); sceneDraw(x, 270, 480, S, 2, { alpha: true, vert: true }); const d = x.getImageData(0, 0, 270, 480).data; let op = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) op++; return op / (270 * 480); });
C.check(v > 0.97, `Versión vertical: la pantalla de fondo llena el lienzo (${(v * 100).toFixed(0)} %)`);
// OBS: el .html de la escena dibuja la pantalla de fondo y se mueve
await page.evaluate(() => { __sc.SC.S.name = 'FondoEmpezando'; __sc.save(); }); await sleep(300);
const [html] = await exportBtn(page, DL, '#scObs', C, 'OBS de la escena con fondo «Empezando pronto»');
const ob = await browser.newPage(); await ob.setViewport({ width: 960, height: 540 }); ob.on('pageerror', e => C.errors.push('obs: ' + e.message));
await ob.goto(fileUrl(html)); await ob.bringToFront(); await sleep(2500);
const o1 = await ob.evaluate(() => ({ errs: window.__scene.errors, shown: window.__scene.shown.length }));
const p1 = await ob.screenshot({ encoding: 'base64' }); await sleep(1500); const p2 = await ob.screenshot({ encoding: 'base64' });
await ob.screenshot({ path: path.join(OUT, 'obs-empezando.png') });
C.check(o1.errs.length === 0 && o1.shown >= 1 && p1 !== p2, `OBS: sin errores, la pantalla de fondo se ve (${o1.shown} capa) y está animada`);
await browser.close(); process.exit(C.done('ESCENAS CON PANTALLAS'));
