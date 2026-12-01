// Prueba de la pestaña Rótulos: PNG de los 9 tipos, MOV/MP4, lote de capítulos, portada subida en la Ficha y Lista.
// Uso: npm run build && node tools/rotulos.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, checker, isMov, probe, durOf, openApp, exportBtn, kitSet, kitKind } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/rotulos'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const RT = 'rotulos', KINDS = ['inferior', 'ubicacion', 'noticia', 'ficha', 'nota', 'comparativa', 'llamada', 'recordatorio', 'capitulo'];
try {
  await page.click('[data-tab=rotulos]'); await sleep(500);
  await kitSet(page, RT, 'data-x', 'res', '1920'); await kitSet(page, RT, 'data-x', 'fps', '30');
  console.log('\n1) PNG de cada tipo');
  for (const k of KINDS) { await kitKind(page, RT, k); await sleep(700); await page.screenshot({ path: path.join(OUT, `ui_${k}.png`) });
    const [png] = await exportBtn(page, DL, '#rotulos_png', C, 'PNG ' + k); const b = fs.readFileSync(png); C.check(b.readUInt32BE(16) === 1920 && b.length > 20000, `PNG ${k} con contenido (${b.length} bytes)`); }
  console.log('\n2) Portada propia en la Ficha de juego');
  await kitKind(page, RT, 'ficha'); const cover = path.join(OUT, 'portada.png');
  const data = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 420; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, '#2E86AB'); g.addColorStop(1, '#FF3CAC'); x.fillStyle = g; x.fillRect(0, 0, 300, 420); x.fillStyle = '#fff'; x.font = '900 60px Inter'; x.fillText('JUEGO', 40, 220); return c.toDataURL(); });
  fs.writeFileSync(cover, Buffer.from(data.split(',')[1], 'base64'));
  const chooser = page.waitForFileChooser(); await page.click('[data-page=rotulos] [data-img="img_cover"]'); await (await chooser).accept([cover]); await sleep(900);
  C.check(await page.evaluate(() => !!__kit.rotulos.cfg('ficha').img_cover), 'La portada se guarda');
  const [png2] = await exportBtn(page, DL, '#rotulos_png', C, 'PNG ficha con portada'); fs.copyFileSync(png2, path.join(OUT, 'ficha_con_portada.png'));
  console.log('\n3) Vídeos');
  await kitKind(page, RT, 'inferior'); const [mov] = await exportBtn(page, DL, '#rotulos_exp', C, 'MOV Rótulo inferior'); C.check(isMov(mov) && Math.abs(durOf(mov) - 6) < 0.1, 'MOV qtrle argb + audio 6 s'); fs.rmSync(mov);
  await kitKind(page, RT, 'comparativa'); await kitSet(page, RT, 'data-x', 'bg', '#00FF00'); const [mp4] = await exportBtn(page, DL, '#rotulos_exp', C, 'MP4 Comparativa'); C.check(/h264/.test(probe(mp4)), 'MP4 h264'); fs.rmSync(mp4);
  await kitSet(page, RT, 'data-x', 'bg', 'alpha');
  await kitKind(page, RT, 'capitulo');
  const caps = await exportBtn(page, DL, '[data-page=rotulos] [data-extra="0"]', C, 'Lote de capítulos', 5); const names = caps.map(f => path.basename(f));
  C.check(caps.length === 5 && caps.every(isMov) && names[0] === '01_Capitulo_1_Elcomienzo.mov' && names[4] === '05_Capitulo_5_Despedida.mov', 'Capítulos 1–5: ' + names.join(', '));
  console.log('\n4) Lista');
  await kitKind(page, RT, 'ubicacion'); await page.click('#rotulos_list'); await page.click('[data-tab=sub]'); await sleep(300);
  C.check((await page.$$eval('#lrows tr[data-i] input[data-a=name]', e => e.map(x => x.value))).some(v => /Ubicación/.test(v)), 'Ubicación añadida a la Lista');
} finally { await browser.close(); }
process.exit(C.done('RÓTULOS'));
