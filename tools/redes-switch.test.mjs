// v4.1.1: cambiar el Tipo de Redes en marcha (Una red ↔ Secuencia ↔ Barra ↔ Rotador) no puede romper la vista previa,
// ni la de Redes ni la de las demás pestañas. Un tiempo un poco negativo justo tras reiniciar la vista previa tampoco.
// Uso: npm run build && node tools/redes-switch.test.mjs
import path from 'path';
import { sleep, checker, openApp } from './kit-helpers.mjs';
const C = checker(), { browser, page } = await openApp(path.resolve('test-out/redes-switch'));
page.on('pageerror', e => C.errors.push(e.message));
const px = () => page.evaluate(() => { const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
const clock = () => page.evaluate(() => document.getElementById('time').textContent);
// los dibujos de Redes aguantan un tiempo negativo
const neg = await page.evaluate(() => { const out = []; for (const k of ['red', 'redes_seq', 'redes_barra', 'redes_rot']) { const c = window.__kitResolve(Object.assign({ kind: k }, ELEMENTS[k].defaults || {})), oc = new OffscreenCanvas(640, 360);
  try { ELEMENTS[k].draw(oc.getContext('2d'), 640, 360, -0.004, c, true); } catch (e) { out.push(k + ': ' + e.message); } } return out; });
C.check(!neg.length, 'Redes dibuja con tiempo −0,004 s sin error ' + neg.join(', '));
await page.click('[data-tab=redes]'); await sleep(700);
const order = ['redes_seq', 'red', 'redes_seq', 'red', 'redes_barra', 'red', 'redes_rot', 'redes_seq', 'redes_barra', 'redes_rot', 'red', 'redes_rot', 'red', 'redes_barra', 'redes_seq'];
let bad = 0;
for (let r = 0; r < 3; r++) for (const k of order) {
  await page.click(`[data-page=redes] [data-kind="${k}"]`); await sleep(120 + ((r * 7 + k.length * 13) % 5) * 60);   // cambios rápidos con ritmos distintos
}
for (const k of ['red', 'redes_seq', 'redes_barra', 'redes_rot', 'redes_seq']) {
  await page.click(`[data-page=redes] [data-kind="${k}"]`); await sleep(1300); const n = await px(); if (n < 50) bad++;
  C.check(n > 50, `Redes · ${k}: la vista previa dibuja (${n} muestras)`);
}
const a = await clock(); await sleep(500); C.check(a !== await clock(), 'El reloj de la vista previa sigue avanzando');
for (const t of ['sub', 'qr', 'stream', 'rotulos']) { await page.click(`[data-tab=${t}]`); await sleep(900); const n = await px(); C.check(n > 50, `${t}: la vista previa sigue funcionando (${n} muestras)`); }
await browser.close(); if (C.errors.length) C.fails.push(...C.errors.map(e => 'error: ' + e));
console.log(C.fails.length ? `\nREDES CAMBIO DE TIPO: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nREDES CAMBIO DE TIPO: TODO OK'); process.exit(C.fails.length ? 1 : 0);
