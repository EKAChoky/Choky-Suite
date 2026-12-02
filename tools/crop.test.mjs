// v4.1: "Recortar al contenido" (MOV y PNG más pequeños que el lienzo, sin cortar nada) y alertas verticales para OBS.
// Uso: npm run build && node tools/crop.test.mjs
import fs from 'fs';
import path from 'path';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';
import { sleep, fileUrl, checker, isMov, probe, openApp, exportBtn, kitSet, kitKind } from './kit-helpers.mjs';
const PORT = 18085, OUT = path.resolve('test-out/crop'), C = checker();
const sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const dimsOf = f => { const m = /width=(\d+)\|height=(\d+)/.exec(probe(f)); return m ? [+m[1], +m[2]] : [0, 0]; };
const pngDims = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
// ningún píxel visible pegado al borde del PNG recortado = no se cortó nada
const edgeFree = async f => page.evaluate(async u8 => { const bm = await createImageBitmap(new Blob([new Uint8Array(u8)], { type: 'image/png' })); const oc = new OffscreenCanvas(bm.width, bm.height), x = oc.getContext('2d'); x.drawImage(bm, 0, 0);
  const d = x.getImageData(0, 0, bm.width, bm.height).data, W = bm.width, H = bm.height; let n = 0, tot = 0; for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const a = d[(y * W + xx) * 4 + 3]; if (a > 8) { tot++; if (xx === 0 || y === 0 || xx === W - 1 || y === H - 1) n++; } } return { n, tot }; }, Array.from(fs.readFileSync(f)));
const set = (id, v) => page.evaluate((id, v) => { const el = document.getElementById(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, id, v);
try {
  console.log('\n1) Suscripción: recortar al contenido');
  await set('res', '2560'); await set('dur', 3); await set('bg', 'alpha'); await set('fmt', 'mov'); await set('crop', true); await sleep(300);
  const [mov] = await exportBtn(page, DL, '#export', C, 'MOV recortado'); const [w, h] = dimsOf(mov);
  C.check(isMov(mov) && w > 200 && h > 100 && w < 2560 && h < 1440 && w % 2 === 0 && h % 2 === 0, `MOV qtrle argb recortado ${w}×${h} (lienzo 2560×1440): ${probe(mov).replace(/\n/g, ' / ')}`);
  C.check(/_recorte_/.test(path.basename(mov)), 'El nombre lleva _recorte: ' + path.basename(mov)); fs.rmSync(mov);
  const [png] = await exportBtn(page, DL, '#still', C, 'PNG recortado'); const [pw, ph] = pngDims(png); const e1 = await edgeFree(png);
  C.check(pw < 2560 && ph < 1440 && e1.tot > 1000 && e1.n === 0, `PNG ${pw}×${ph}, nada tocando el borde (${e1.n} px en el borde de ${e1.tot})`);
  await set('crop', false); await sleep(200); const [full] = await exportBtn(page, DL, '#still', C, 'PNG sin recortar'); C.check(pngDims(full)[0] === 2560 && pngDims(full)[1] === 1440, 'Sin recorte el PNG es 2560×1440');

  console.log('\n2) Pestañas: Redes y QR recortados');
  for (const [tab, kind, pre] of [['redes', 'red', 'redes'], ['qr', null, 'qr']]) {
    await page.click(`[data-tab=${tab}]`); await sleep(400); if (kind) await kitKind(page, tab, kind);
    await kitSet(page, tab, 'data-x', 'res', '2560'); await kitSet(page, tab, 'data-x', 'bg', 'alpha'); await kitSet(page, tab, 'data-x', 'fmt', 'mov'); await kitSet(page, tab, 'data-x', 'crop', true); await sleep(400);
    const [p2] = await exportBtn(page, DL, `#${pre}_png`, C, `PNG ${tab} recortado`); const [a, b2] = pngDims(p2); const e2 = await edgeFree(p2);
    C.check(a < 2560 && b2 < 1440 && e2.n === 0 && e2.tot > 500, `${tab}: PNG ${a}×${b2}, nada cortado (${e2.n} px en el borde)`);
    await kitSet(page, tab, 'data-f', 'dur', 4).catch(() => {});
    const [m2] = await exportBtn(page, DL, `#${pre}_exp`, C, `MOV ${tab} recortado`); const [mw, mh] = dimsOf(m2);
    C.check(isMov(m2) && mw < 2560 && mh < 1440, `${tab}: MOV ${mw}×${mh}`); fs.rmSync(m2);
  }

  console.log('\n3) Alertas verticales para OBS');
  await page.click('[data-tab=alertas]'); await sleep(300); await set('alVres', '1080x1920'); await sleep(200);
  const [vh] = await exportBtn(page, DL, '#alObsV', C, 'Alertas verticales');
  C.check(/Alertas_OBS_vertical_1080x1920\.html$/.test(vh), 'Nombre: ' + path.basename(vh));
  const obs = await browser.newPage(); await obs.setViewport({ width: 1080, height: 1920 }); obs.on('pageerror', e => C.errors.push('obs: ' + e.message));
  await obs.goto(fileUrl(vh) + '#debug'); await obs.bringToFront(); await obs.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(300);
  sb.emit(...SAMPLE.follow); await sleep(2600);
  const shot = path.join(OUT, 'obs_vertical.png'); await obs.screenshot({ path: shot, omitBackground: true });
  const ev = await edgeFree(shot); const A = await obs.evaluate(() => window.__alerts);
  C.check(A.length === 1 && A[0].px > 50, 'La alerta vertical se dibuja');
  C.check(ev.tot > 60000 && ev.n === 0, `Vertical grande y centrada sin cortar: ${ev.tot} px visibles, ${ev.n} en el borde`);
  const bb = await page.evaluate(() => 0);
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close(); sb.close && sb.close();
if (C.errors.length) C.fails.push(...C.errors);
console.log(C.fails.length ? `\nRECORTE/VERTICAL: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nRECORTE/VERTICAL OK'); process.exit(C.fails.length ? 1 : 0);
