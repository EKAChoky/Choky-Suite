// Prueba de Packs: exporta el pack de ejemplo "Vlog Lago y Montaña" (720p) y comprueba todos los archivos + README, y un pack propio
// con stinger (fotograma de corte en el nombre) y textos editados. Uso: npm run build && node tools/packs.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, checker, isMov, probe, openApp, exportBtn } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/packs'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const setV = (id, v) => page.evaluate((id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, id, v);
try {
  await page.click('[data-tab=packs]'); await sleep(400);
  console.log('\n1) Pack de ejemplo "Vlog Lago y Montaña"');
  await setV('pkSel', 'Vlog Lago y Montaña'); await page.click('#pkOpen'); await setV('pkRes', '1280'); await setV('pkFps', '30');
  // cambiar los textos de la Ubicación desde la tabla
  await page.evaluate(() => { const tr = [...document.querySelectorAll('#pkRows tr')].find(t => /Ubicación/.test(t.textContent)); const i = tr.querySelector('input[data-a=texts]'); i.value = 'Lago Louise | Banff | 1.750 m'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.screenshot({ path: path.join(OUT, 'ui_packs.png'), fullPage: true });
  const files = await exportBtn(page, DL, '#pkExport', C, 'Exportar pack', 9); const names = files.map(f => path.basename(f)).sort();
  const want = ['01_Intro.mp4', '02_Ubicacion.mov', '03_Rotulo.mov', '04_Capitulo_1.mov', '05_Capitulo_2.mov', '06_Suscribete_YouTube.mov', '07_Redes.mov', '08_PantallaFinal.mp4', 'README.txt'];
  C.check(JSON.stringify(names) === JSON.stringify(want), 'Archivos: ' + names.join(', '));
  const movs = files.filter(f => f.endsWith('.mov')), mp4s = files.filter(f => f.endsWith('.mp4'));
  C.check(movs.length === 6 && movs.every(isMov), 'Los 6 MOV son qtrle argb con sonido');
  C.check(mp4s.length === 2 && mp4s.every(f => /h264/.test(probe(f)) && /width=1280/.test(probe(f))), 'Intro y pantalla final en MP4 1280×720');
  const rd = fs.readFileSync(files.find(f => f.endsWith('README.txt')), 'utf8');
  C.check(want.slice(0, 8).every(n => rd.includes(n)) && /Lago Louise/.test(rd) && /Lago y Montaña/.test(rd), 'README lista los 8 archivos, el tema y los textos editados');
  fs.copyFileSync(files.find(f => f.endsWith('README.txt')), path.join(OUT, 'README_ejemplo.txt')); files.forEach(f => fs.rmSync(f));
  console.log('\n2) Pack propio con stinger');
  await page.click('#pkNew'); await setV('pkName', 'Prueba'); await setV('pkKind', 'stinger'); await page.click('#pkAdd'); await setV('pkKind', 'capitulo'); await page.click('#pkAdd');
  await page.evaluate(() => { const i = document.querySelectorAll('#pkRows input[data-a=texts]')[1]; i.value = '7 | Final épico'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#pkSave'); C.check(await page.evaluate(() => 'Prueba' in JSON.parse(localStorage.getItem('chokyPacks'))), 'Pack propio guardado');
  const f2 = await exportBtn(page, DL, '#pkExport', C, 'Exportar pack propio', 3); const n2 = f2.map(f => path.basename(f)).sort();
  C.check(/^01_Transicionstinger_cut18\.mov$/.test(n2[0]) && n2[1] === '02_Titulodecapitulo.mov' && /Final épico/.test(fs.readFileSync(f2.find(f => f.endsWith('.txt')), 'utf8')), 'Stinger con cut18 y capítulo con su texto: ' + n2.join(', '));
} finally { await browser.close(); }
process.exit(C.done('PACKS'));
