// Prueba de la pestaña Redes: una red (MOV), secuencia (duración exacta), lote con un archivo por red, OBS siempre visible
// y capturas del rotador en pleno cambio. Uso: npm run build && node tools/redes.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, fileUrl, checker, isMov, probe, durOf, openApp, exportBtn, kitSet, kitKind } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/redes'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const R = 'redes';
try {
  await page.click('[data-tab=redes]'); await sleep(500);
  await kitSet(page, R, 'data-x', 'res', '1920'); await kitSet(page, R, 'data-x', 'fps', '30');
  console.log('\n1) Una red');
  for (const k of ['red', 'redes_seq', 'redes_barra', 'redes_rot']) { await kitKind(page, R, k); await sleep(1200); await page.screenshot({ path: path.join(OUT, `ui_${k}.png`) }); }
  await kitKind(page, R, 'red'); await kitSet(page, R, 'data-f', 'hold', 2);
  const exp1 = await page.evaluate(() => ELEMENTS.red.dur(__kit.redes.job().cfg));
  const [mov] = await exportBtn(page, DL, '#redes_exp', C, 'MOV Instagram'); C.check(isMov(mov) && Math.abs(durOf(mov) - exp1) < 0.1, `MOV qtrle argb + audio, ${durOf(mov)} s (esperado ${exp1.toFixed(2)})`); fs.rmSync(mov);
  console.log('\n2) Secuencia');
  await kitKind(page, R, 'redes_seq'); await kitSet(page, R, 'data-f', 'sec', 1.5); await kitSet(page, R, 'data-f', 'gap', 0.5);
  const exp2 = await page.evaluate(() => { const c = __kit.redes.job().cfg, t = redT(c, 1.5); return 6 * (t.D + 0.5) - 0.5; });
  const [seq] = await exportBtn(page, DL, '#redes_exp', C, 'MOV secuencia (6 redes)'); C.check(isMov(seq) && Math.abs(durOf(seq) - exp2) < 0.1, `Secuencia en un solo vídeo: ${durOf(seq)} s (esperado ${exp2.toFixed(2)})`); fs.rmSync(seq);
  const batch = await exportBtn(page, DL, '#redes [data-extra="0"], [data-page=redes] [data-extra="0"]', C, 'Lote: cada red en su archivo', 6);
  const names = batch.map(f => path.basename(f));
  C.check(batch.length === 6 && batch.every(isMov) && names[0] === '01_YouTube.mov' && names[5] === '06_Discord.mov', 'Lote numerado: ' + names.join(', '));
  console.log('\n3) OBS: secuencia siempre visible (se repite)');
  await kitSet(page, R, 'data-x', 'persist', true);
  const [obs] = await exportBtn(page, DL, '#redes_obs', C, 'OBS secuencia');
  const o = await browser.newPage(); await o.setViewport({ width: 1920, height: 1080 }); o.on('pageerror', e => C.errors.push('obs: ' + e.message));
  await o.goto(fileUrl(obs)); await o.bringToFront();
  const cycle = exp2 + 0.5, step = cycle / 6, seen = [];   // muestras dentro de una red (no en la pausa entre redes)
  const T3 = [1.2, 1.2 + 3 * step, cycle + 1.2]; for (let q = 0; q < 3; q++) { await sleep(T3[q] * 1000 - (q ? T3[q - 1] * 1000 : 0));
    seen.push(await o.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) if (d[i]) n++; return n; })); }
  C.check(seen.every(n => n > 20), 'Visible al principio, a mitad y después de una vuelta completa: ' + seen.join(' / '));
  await o.screenshot({ path: path.join(OUT, 'obs_seq.png'), omitBackground: true });
  console.log('\n4) Rotador en pleno cambio (capturas)');
  const shots = await page.evaluate(() => { const c = Object.assign(__kit.redes.cfg('redes_rot'), { kind: 'redes_rot' }), cc = __kitResolve(c), out = [];
    for (const t of [2.9, 3.1, 3.25, 3.5, 4.0]) { const oc = document.createElement('canvas'); oc.width = 1920; oc.height = 1080; ELEMENTS.redes_rot.draw(oc.getContext('2d'), 1920, 1080, t, cc, true);
      const cr = document.createElement('canvas'); cr.width = 900; cr.height = 260; const x = cr.getContext('2d'); x.fillStyle = '#333'; x.fillRect(0, 0, 900, 260); x.drawImage(oc, 0, 820, 900, 260, 0, 0, 900, 260); out.push(cr.toDataURL()); } return out; });
  shots.forEach((d, i) => fs.writeFileSync(path.join(OUT, `rotador_${i}.png`), Buffer.from(d.split(',')[1], 'base64'))); C.check(shots.length === 5, 'Capturas del rotador guardadas');
} finally { await browser.close(); }
process.exit(C.done('REDES'));
