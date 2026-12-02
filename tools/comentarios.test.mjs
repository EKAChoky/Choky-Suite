// v4.3 M8: pestaña Comentarios = tu Generador de comentarios (mismas medidas para YouTube, TikTok, Instagram y X) + animación
// (likes que suben, like que se marca) + exportaciones (PNG transparente recortado, MOV con alfa, OBS, Lista).
// Uso: npm run build && node tools/comentarios.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet, isMov } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/comentarios'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push(e.message));
// 1) mismas medidas que el original (abro tu generador y comparo el tamaño del PNG que hace)
const ref = await browser.newPage(); await ref.goto(fileUrl('reference/generador-comentarios/extraido/resources/index.html'), { waitUntil: 'domcontentloaded', timeout: 20000 }); await sleep(800); console.log('  · referencia abierta');
await page.bringToFront(); await page.click('[data-tab=comentarios]'); await sleep(700); console.log('  · pestaña Comentarios');
for (const p of ['yt', 'tt', 'ig', 'x']) {
  await ref.evaluate(p => { document.querySelector(`#seg [data-p="${p}"]`).click(); }, p); await sleep(300);
  const rw = await ref.evaluate(() => { const i = document.getElementById('out'); return [i.naturalWidth, i.naturalHeight]; });
  const mine = await page.evaluate(p => { const x = new OffscreenCanvas(8, 8).getContext('2d'); const o = { name: 'ElGamerDeLaEsquina', text: 'Choky, ¿cuándo sale el video de GTA VI? Ya vi todos los de tu canal y quiero más 🔥', time: COM_P[p].time, theme: 'dark', width: 520, fit: true, verified: false };
    const L = comLayout(x, o, p, null); return [(L.W + 56) * 3, (L.H + 56) * 3]; }, p);
  C.check(Math.abs(rw[0] - mine[0]) <= rw[0] * 0.04 && Math.abs(rw[1] - mine[1]) <= 3, `${p}: mismas medidas que tu generador (alto igual; ancho ±4 % por los archivos de fuente) (${rw.join('×')} / ${mine.join('×')})`);
}
await ref.close();
// 2) las 4 redes en la vista previa, claro y oscuro
for (const p of ['yt', 'tt', 'ig', 'x']) { await kitSet(page, 'comentarios', 'data-f', 'plat', p); await sleep(250); await page.evaluate(() => replay()); await sleep(2200);
  const n = await page.evaluate(() => { const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
  C.check(n > 3000, `${p}: el comentario se ve en la vista previa (${n})`); await page.screenshot({ path: path.join(OUT, 'pv-' + p + '.png') }); }
// 3) likes que suben y like que se marca
const lk = await page.evaluate(() => [comLikesAt('1,2 K', 0.5), comLikesAt('350', 0.5), comLikesAt('12.400', 1), comLikesAt('2,5 M', 0)]);
C.check(lk.join('|') === '0,6 K|175|12.400|0,0 M', `Likes que suben con el mismo formato: ${lk.join(' · ')}`);
const fr = await page.evaluate(() => { const c = Object.assign(__kitResolve(__kit.comentarios.cfg()), { bg: 'alpha' }), h = t => { const cv = new OffscreenCanvas(960, 540), x = cv.getContext('2d'); elDraw(x, 960, 540, t, c, true); const d = x.getImageData(0, 0, 960, 540).data; let s = 0; for (let i = 0; i < d.length; i += 4) s = (s * 31 + d[i] + d[i + 3]) >>> 0; return s; };
  return [h(0.9), h(1.5), h(2.6), h(3.2)]; });
C.check(new Set(fr).size >= 3, 'La animación cambia (likes subiendo, like marcado)');
// 4) exportaciones: PNG transparente recortado, MOV con alfa (2 s, 720p), OBS, Lista
await kitSet(page, 'comentarios', 'data-f', 'plat', 'yt'); await kitSet(page, 'comentarios', 'data-f', 'dur', 2);
await page.evaluate(() => { for (const [k, v] of [['res', '1280'], ['fps', '30'], ['bg', 'alpha'], ['fmt', 'mov']]) { const el = document.querySelector(`[data-page=comentarios] [data-x="${k}"]`); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } }
  const cr = document.querySelector('[data-page=comentarios] [data-x="crop"]'); if (cr && !cr.checked) { cr.checked = true; cr.dispatchEvent(new Event('input', { bubbles: true })); cr.dispatchEvent(new Event('change', { bubbles: true })); } }); await sleep(300);
const [png] = await exportBtn(page, DL, '#comentarios_png', C, 'PNG transparente recortado');
const pb = fs.readFileSync(png), pw = pb.readUInt32BE(16), ph = pb.readUInt32BE(20); C.check(pb.slice(1, 4).toString() === 'PNG' && pw < 1280 && ph < 720 && pw > 200, `PNG del tamaño del comentario: ${pw}×${ph}`);
const [mov] = await exportBtn(page, DL, '#comentarios_exp', C, 'MOV con transparencia'); C.check(isMov(mov), 'MOV: QuickTime Animation con alfa + audio');
const [html] = await exportBtn(page, DL, '#comentarios_obs', C, 'OBS (.html)'); C.check(fs.statSync(html).size > 100000, 'OBS .html generado');
await page.click('#comentarios_list'); await sleep(400); const rows = await page.evaluate(() => document.querySelectorAll('#lrows tr[data-i]').length);
C.check(rows >= 1, `Añadido a la Lista (${rows} fila/s)`);
await browser.close(); process.exit(C.done('COMENTARIOS'));
