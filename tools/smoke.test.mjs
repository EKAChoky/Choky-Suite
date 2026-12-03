// Prueba rápida (modo "quick fix"): la app abre, la vista previa de cada pestaña dibuja algo y una exportación funciona.
// Uso: npm run smoke
import fs from 'fs';
import path from 'path';
import { sleep, checker, openApp, exportBtn } from './kit-helpers.mjs';
const C = checker(), { browser, page, DL } = await openApp(path.resolve('test-out/smoke'));
page.on('pageerror', e => C.errors.push(e.message));
const tabs = await page.$$eval('[data-tab]', b => [...new Set(b.map(x => x.dataset.tab))]);
C.check(tabs.length === 17, 'La app abre con ' + tabs.length + ' pestañas (v4.5: + Stingers; v4.9: + Efectos)');
for (const t of tabs) {
  await page.click(`[data-tab=${t}]`); await sleep(900);
  const r = await page.evaluate(() => { const cv = document.getElementById('cv'), stg = document.getElementById('stage');
    if (!cv || !stg || stg.offsetParent === null) return -1;   // pestaña sin monitor (Packs, Ajustes…)
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
  const visible = await page.$eval(`[data-page=${t}]`, e => !e.hidden);
  C.check(visible && (r === -1 || r > 50), `${t}: ${r === -1 ? 'pestaña visible (sin monitor)' : 'la vista previa dibuja (' + r + ' muestras)'}`);
}
await page.click('[data-tab=sub]'); await sleep(300);
const [png] = await exportBtn(page, DL, '#still', C, 'Exportar PNG de Suscripción');
C.check(png && fs.readFileSync(png).slice(1, 4).toString() === 'PNG', 'PNG válido');
await browser.close(); if (C.errors.length) C.fails.push(...C.errors.map(e => 'error: ' + e));
console.log(C.fails.length ? `\nSMOKE: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nSMOKE: TODO OK'); process.exit(C.fails.length ? 1 : 0);
