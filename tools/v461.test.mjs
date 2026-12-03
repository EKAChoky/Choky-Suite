// v4.6.1 (quick fix): Escenas con capas LIBRES. El botón de Suscripción (con cursor) pegado al borde de abajo: la caja de
// selección es la tarjeta (no el recorrido del cursor), puede salir del lienzo, el cursor se oculta o llega desde otro lado,
// «Recortar» por lados, capas antiguas convertidas sin cambiar lo que se ve, y OBS/MOV/PNG cortan en el borde del lienzo.
// Uso: npm run build && node tools/v461.test.mjs
import { ffx } from './proc.mjs';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { sleep, fileUrl, checker, probe, openApp, exportBtn } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v461'), C = checker();
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) C.errors.push('app: ' + m.text()); });
await page.setViewport({ width: 1400, height: 1000 });
const dimsOf = f => { const m = /width=(\d+)\|height=(\d+)/.exec(probe(f)); return m ? [+m[1], +m[2]] : [0, 0]; };
const raw = (f, n, w, h) => ffx(['-v', 'error', '-i', f, '-vf', `select=eq(n\\,${n})`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: w * h * 4 + 1024 });
// dibuja la escena (como en directo) a escala s y mide: píxeles opacos en la caja, fila de abajo, encima de la caja, caja de lo opaco
const meas = (t, o = {}) => page.evaluate(async (t, o) => { await __sc.loadAll(); const S = __sc.runtime(), s = o.s || 0.25, W = Math.round(S.W * s), H = Math.round(S.H * s);
  const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d'); sceneDraw(x, W, H, S, t, { alpha: true }); const d = x.getImageData(0, 0, W, H).data;
  const L = S.layers.find(l => l.type === 'el'), b = L.box, bx0 = Math.round(b.x * s), by0 = Math.round(b.y * s), bx1 = Math.round((b.x + b.w) * s), by1 = Math.round((b.y + b.h) * s);
  let inBox = 0, area = 0, bottom = 0, above = 0, white = 0, lowerHalf = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = (y * W + xx) * 4, a = d[i + 3]; const inb = xx >= bx0 && xx < bx1 && y >= by0 && y < by1; if (inb) area++;
    if (a < 40) continue; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (inb) { inBox++; if (y >= (by0 + by1) / 2) lowerHalf++; } if (y === H - 1) bottom++; if (y < by0 - 4) { above++; if (d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230) white++; } }
  let u = null; if (o.png) { const bl = await cv.convertToBlob({ type: 'image/png' }); u = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(bl); }); }
  return { fill: inBox / Math.max(1, area), bottom, above, white, lowerHalf, bb: [x0, y0, x1, y1], W, H, u }; }, t, o);
const layer = () => page.evaluate(() => { const L = __sc.SC.S.layers.find(l => l.type === 'el'), dr = scLayerDR(__sc.SC.S, L, {}, L.box); return { bx: L.bx, box: Object.assign({}, L.box), dr, free: L.free, H: __sc.SC.S.H, W: __sc.SC.S.W }; });
try {
  await page.click('[data-tab=escenas]'); await sleep(700);
  await page.evaluate(() => { const S = __sc.newScene('Prueba borde', '2560'); S.guides = []; __sc.store().scenes[S.id] = S; __sc.open(S.id); __sc.add('el:sub'); }); await sleep(900);

  console.log('\n1) La caja de selección es la tarjeta, no el recorrido del cursor');
  let A = await layer();
  C.check(A.bx === 'body', 'La capa nueva usa la caja del cuerpo (bx=body)');
  C.check(A.dr.h > A.box.h * 1.6 && A.dr.w > A.box.w * 1.1, `Caja ${Math.round(A.box.w)}×${Math.round(A.box.h)} vs animación entera ${Math.round(A.dr.w)}×${Math.round(A.dr.h)} (el cursor queda fuera de la caja)`);
  const mid = await meas(3.2); C.check(mid.fill > 0.75, `La tarjeta llena su caja (${(mid.fill * 100).toFixed(0)} % opaco)`);

  console.log('\n2) Arrastrar con el mouse hasta pegarla al borde de abajo (y más allá)');
  const pt = await page.evaluate(() => { const L = __sc.SC.S.layers.find(l => l.type === 'el'), b = L.box, v = __sc.view(), cv = document.getElementById('scCv'), r = cv.getBoundingClientRect(), f = r.width / cv.width;
    return { x: r.left + (v.ox + (b.x + b.w / 2) * v.k) * f, y: r.top + (v.oy + (b.y + b.h / 2) * v.k) * f, bottom: r.bottom }; });
  await page.mouse.move(pt.x, pt.y); await page.mouse.down(); for (let i = 1; i <= 12; i++) { await page.mouse.move(pt.x, pt.y + (pt.bottom - pt.y + 60) * i / 12); await sleep(20); } await page.mouse.up(); await sleep(200);
  A = await layer(); C.check(A.box.y + A.box.h > A.H, `Arrastrada fuera del borde: la caja baja hasta y=${Math.round(A.box.y + A.box.h)} (lienzo ${A.H})`);
  await page.evaluate(() => { const L = __sc.SC.S.layers.find(l => l.type === 'el'); __sc.set('box', 'y', __sc.SC.S.H - L.box.h); __sc.all(); }); await sleep(200);
  A = await layer(); C.check(Math.abs(A.box.y + A.box.h - A.H) < 1, `Botón tocando el borde de abajo (y + alto = ${Math.round(A.box.y + A.box.h)})`);
  await page.evaluate(() => __sc.sel(__sc.SC.S.layers.find(l => l.type === 'el').id)); await sleep(600);
  await (await page.$('#scStage')).screenshot({ path: path.join(OUT, 'editor_borde_abajo.png') });
  const shots = [];
  const r1 = await meas(3.2, { png: true }); shots.push(['Con cursor (abajo der.), en reposo', r1.u]);
  C.check(r1.fill > 0.75 && r1.bottom > 20, `Exportación: la tarjeta entera hasta el borde (${(r1.fill * 100).toFixed(0)} % de la caja, ${r1.bottom} px en la última fila)`);
  const r1c = await meas(1.0, { png: true }); shots.push(['Con cursor (abajo der.), 1 s', r1c.u]);

  console.log('\n3) Cursor: ocultarlo, o que llegue desde arriba (desde dentro de la pantalla)');
  await page.evaluate(() => { __sc.set('c', 'cursor', false); __sc.all(); }); await sleep(300);
  const B = await layer(); C.check(Math.abs(B.box.h - A.box.h) < 0.5 && Math.abs(B.box.y - A.box.y) < 0.5 && B.dr.h < A.dr.h * 0.8, `Sin cursor: la tarjeta no se mueve ni cambia de tamaño; la animación entera pasa de ${Math.round(A.dr.h)} a ${Math.round(B.dr.h)} px de alto`);
  const r2 = await meas(1.0, { png: true }); shots.push(['Sin cursor, 1 s', r2.u]); C.check(r2.white === 0, `Sin cursor: nada blanco encima de la tarjeta (${r2.white})`);
  await page.evaluate(() => { __sc.set('c', 'cursor', true); __sc.set('c', 'curFrom', 't'); __sc.set('c', 'curDist', 120); __sc.all(); }); await sleep(300);
  const r3 = await meas(1.0, { png: true }); shots.push(['Cursor desde arriba, 1 s', r3.u]);
  C.check(r3.white > 3, `Cursor desde arriba: se ve bajando hacia el botón (${r3.white} px blancos encima de la tarjeta)`);
  const opts = await page.$$eval('[data-sc="c"][data-k="curFrom"] option', o => o.map(x => x.value).join(','));
  C.check(opts === 'br,bl,t,r,l', 'Opciones del cursor: abajo der., abajo izq., arriba, derecha, izquierda (' + opts + ')');
  for (const f of ['bl', 'r', 'l']) { await page.evaluate(f => { __sc.set('c', 'curFrom', f); }, f); const r = await meas(1.0, { png: true }); shots.push(['Cursor desde ' + f + ', 1 s', r.u]); }
  await page.evaluate(() => { __sc.set('c', 'curFrom', 't'); __sc.all(); });

  console.log('\n4) «Permitir que salga del borde» apagado y «Recortar»');
  C.check(await page.$eval('[data-sc="L"][data-k="free"]', e => e.checked), '«Permitir que salga del borde» viene activado');
  await page.evaluate(() => { __sc.set('L', 'free', false); __sc.all(); }); await sleep(200);
  const D = await layer(); C.check(D.box.y + D.dr.y + D.dr.h <= D.H + 0.5 && D.box.y + D.box.h < A.H - 5, `Apagado: la animación entera vuelve dentro del lienzo (abajo en ${Math.round(D.box.y + D.dr.y + D.dr.h)})`);
  await page.evaluate(() => { __sc.set('L', 'free', true); const L = __sc.SC.S.layers.find(l => l.type === 'el'); __sc.set('box', 'y', __sc.SC.S.H - L.box.h); __sc.set('crop', 'b', 50); __sc.all(); }); await sleep(200);
  const r4 = await meas(3.2, { png: true }); shots.push(['Recortar abajo 50 %', r4.u]);
  C.check(r4.lowerHalf === 0 && r4.fill > 0.3, `Recortar abajo 50 %: la mitad de abajo vacía (${r4.lowerHalf} px), la de arriba se ve`);
  await page.evaluate(() => { __sc.set('crop', 'b', 0); __sc.all(); });

  console.log('\n5) Capas de antes (caja = toda la animación): se convierten sin cambiar lo que se ve');
  const mig = await page.evaluate(async () => { const S = __sc.SC.S, L = S.layers.find(l => l.type === 'el'); __sc.set('c', 'curFrom', 'br'); __sc.set('c', 'curDist', 100);
    L.box.y -= 200; await __sc.loadAll(); const b0 = Object.assign({}, L.box), dr = scLayerDR(S, L, {}, L.box), cx = L.box.x + L.box.w / 2, cy = L.box.y + L.box.h / 2;
    const LB = { x: cx + dr.x, y: cy + dr.y, w: dr.w, h: dr.h, rot: 0 };   // como se guardaba en v4.6: caja = toda la animación
    const draw = legacy => { const R = __sc.runtime(), RL = R.layers.find(l => l.type === 'el'); if (legacy) { RL.box = Object.assign({}, LB); delete RL.bx; } sePrepRuntime(R);
      const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d'); sceneDraw(x, 640, 360, R, 3.2, { alpha: true }); return x.getImageData(0, 0, 640, 360).data; };
    const a = draw(true), c = draw(false); let d = 0, n = 0; for (let i = 3; i < a.length; i += 4) { d += Math.abs(a[i] - c[i]); if (a[i]) n++; }
    L.box = Object.assign({}, LB); delete L.bx; __sc.runtime(); const nb = L.box, eb = Math.max(Math.abs(nb.x - b0.x), Math.abs(nb.y - b0.y), Math.abs(nb.w - b0.w), Math.abs(nb.h - b0.h));
    return { bx: L.bx, d: d / (a.length / 4), n, eb }; });
  C.check(mig.bx === 'body' && mig.eb < 1 && mig.n > 500 && mig.d < 0.5, `Escena de antes convertida a la caja del cuerpo (error ${mig.eb.toFixed(2)} px), misma imagen (diferencia ${mig.d.toFixed(3)}, ${mig.n} px)`);
  await page.evaluate(() => { const L = __sc.SC.S.layers.find(l => l.type === 'el'); __sc.set('c', 'curFrom', 't'); __sc.set('box', 'y', __sc.SC.S.H - L.box.h); __sc.all(); }); await sleep(300);

  console.log('\n6) Exportar: OBS, MOV y PNG cortan en el borde, tal cual está colocada');
  await page.evaluate(() => { __sc.set('S', 'loopL', 2); Object.assign(__sc.SC.exp, { vmode: 'loop', size: 'half', fps: '30', fmt: 'mov', crop: false, still: 3.2 }); __sc.all(); }); await sleep(300);
  const [html] = await exportBtn(page, DL, '#scObs', C, 'OBS (botón en el borde)');
  const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); const oerr = []; ob.on('pageerror', e => oerr.push(e.message));
  await ob.goto(fileUrl(html) + '#test'); await ob.bringToFront(); await sleep(4000);
  const os = await ob.evaluate(() => { const c = document.getElementById('c'), x = c.getContext('2d'), d = x.getImageData(0, c.height - 2, c.width, 2).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return { n, e: window.__scene.errors, w: c.width }; });
  await ob.screenshot({ path: path.join(OUT, 'obs_borde.png'), omitBackground: true });
  C.check(os.n > 20 && !os.e.length && !oerr.length, `OBS: el botón llega al borde de abajo (${os.n} px en las 2 últimas filas) ${os.e.concat(oerr).join(' | ')}`);
  await ob.close(); const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); await page.bringToFront();
  const [vid] = await exportBtn(page, DL, '#scVid', C, 'MOV (botón en el borde)'); const [w, h] = dimsOf(vid);
  const f = raw(vid, 50, w, h); let nb = 0; for (let x = 0; x < w; x++) if (f[((h - 1) * w + x) * 4 + 3] > 40) nb++;
  C.check(/qtrle/.test(probe(vid)) && w === 1280 && h === 720 && nb > 20, `MOV ${w}×${h}: la tarjeta llega a la última fila (${nb} px), cortada por el borde`); fs.rmSync(vid);
  const [png] = await exportBtn(page, DL, '#scPng', C, 'PNG (botón en el borde)');
  const pg = await page.evaluate(async u8 => { const bm = await createImageBitmap(new Blob([new Uint8Array(u8)], { type: 'image/png' })); const oc = new OffscreenCanvas(bm.width, bm.height), x = oc.getContext('2d'); x.drawImage(bm, 0, 0);
    const d = x.getImageData(0, bm.height - 1, bm.width, 1).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return [bm.width, bm.height, n]; }, Array.from(fs.readFileSync(png)));
  fs.copyFileSync(png, path.join(OUT, 'png_borde.png'));
  C.check(pg[0] === 2560 && pg[1] === 1440 && pg[2] > 40, `PNG ${pg[0]}×${pg[1]}: la tarjeta toca el borde de abajo (${pg[2]} px en la última fila)`);

  // hoja de capturas
  const sh = '<body style="margin:0;background:#333;font:13px sans-serif;color:#fff">' + shots.map(([n, u]) => `<div style="display:inline-block;margin:3px;vertical-align:top"><img src="${u}" style="width:420px;background:repeating-conic-gradient(#555 0 25%,#444 0 50%) 0 0/16px 16px"><br>${n}</div>`).join('') + '</body>';
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1320, height: 900 }); await p2.setContent(sh); await sleep(300); await p2.screenshot({ path: path.join(OUT, 'borde_cursor.png'), fullPage: true }); await p2.close();
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close();
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
console.log(C.fails.length ? `\nV4.6.1: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.6.1: TODO OK'); process.exit(C.fails.length ? 1 : 0);
