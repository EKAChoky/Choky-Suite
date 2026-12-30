// v4.2: Creador de escenas. 3 escenas (Empezando con cuenta atrás + Redes en bucle + QR fijo; Pausa con fondo de tema; overlay vertical),
// capturas en varios momentos, guías que nunca se exportan, comportamientos (orden del bucle, "cada X minutos", "fijo" que se mueve),
// guías editables + «Mi distribución», exportar a OBS (#test), MOV/MP4 (bucle sin corte) y PNG, recorte, vista previa robusta.
// Uso: npm run build && node tools/scenes.test.mjs
import { ffx } from './proc.mjs';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { sleep, fileUrl, checker, isMov, probe, openApp, exportBtn } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/scenes'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) C.errors.push('app: ' + m.text()); });
await page.setViewport({ width: 1400, height: 1000 });
const nFrames = f => +((/nb_frames=(\d+)/.exec(probe(f)) || [])[1] || 0);
const dimsOf = f => { const m = /width=(\d+)\|height=(\d+)/.exec(probe(f)); return m ? [+m[1], +m[2]] : [0, 0]; };
const raw = (f, n, w, h) => ffx(['-v', 'error', '-i', f, '-vf', `select=eq(n\\,${n})`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: w * h * 4 + 1024 });
const mad = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
const sheet = async (name, shots, w) => { const html = '<body style="margin:0;background:#333;font:13px sans-serif;color:#fff">' + shots.map(([n, u]) => `<div style="display:inline-block;margin:3px;vertical-align:top"><img src="${u}" style="max-width:${w}px"><br>${n}</div>`).join('') + '</body>';
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1340, height: 900 }); await p2.setContent(html); await sleep(300); await p2.screenshot({ path: path.join(OUT, name), fullPage: true }); await p2.close();
  const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); };
// dibuja la escena actual (como en directo, sin guías) a un PNG pequeño en data URL y devuelve también datos
const snap = (t, o = {}) => page.evaluate(async (t, o) => { await __sc.loadAll(); const S = __sc.runtime(); const [W, H] = o.vert && S.v ? [S.v.W, S.v.H] : [S.W, S.H], s = (o.px || 480) / Math.max(W, H);
  const cv = new OffscreenCanvas(Math.round(W * s), Math.round(H * s)); const shown = sceneDraw(cv.getContext('2d'), cv.width, cv.height, S, t, Object.assign({ alpha: true, allVisible: false }, o));
  const b = await cv.convertToBlob({ type: 'image/png' }); const u = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); return { u, shown }; }, t, o);
try {
  await page.click('[data-tab=escenas]'); await sleep(700);
  C.check(await page.$eval('#scCv', e => e.width > 300), 'La pestaña Escenas abre con su lienzo');
  const textPoint=await page.evaluate(()=>{
    const layer=__sc.add('text'), {k,ox,oy}=__sc.view(), box=__sc.box(layer);
    const cv=document.querySelector('#scCv'), rect=cv.getBoundingClientRect();
    return [rect.left+(ox+(box.x+box.w/2)*k)*rect.width/cv.width,
      rect.top+(oy+(box.y+box.h/2)*k)*rect.height/cv.height];
  });
  await page.mouse.click(...textPoint,{count:2});
  C.check(await page.evaluate(()=>document.activeElement.dataset.k==='text'),'Doble clic en una capa de texto enfoca su contenido');

  console.log('\n1) Tres escenas: capturas en varios momentos');
  const A = await page.evaluate(() => __sc.fromTemplate('empezando', false)); await sleep(800);
  const kindsA = await page.evaluate(() => __sc.SC.S.layers.map(L => L.type === 'el' ? L.c.kind + ':' + L.beh.mode : L.type));
  C.check(kindsA.includes('sc_clock:fixed') && kindsA.includes('redes_seq:loop') && kindsA.includes('qr:fixed'), 'Empezando: cuenta atrás + Redes en bucle + QR fijo (' + kindsA.join(', ') + ')');
  await page.evaluate(() => { __sc.set('S', 'tema', 'vice'); __sc.applyTheme('vice'); });
  const shots = []; for (const t of [0.3, 2, 6, 12, 25]) shots.push(['Empezando ' + t + ' s', (await snap(t)).u]);
  const B = await page.evaluate(() => __sc.fromTemplate('pausa', false)); await sleep(500);
  await page.evaluate(() => { __sc.applyTheme('terror'); }); const bgB = await page.evaluate(() => __sc.SC.S.bg.type);
  C.check(bgB === 'theme', 'Pausa con fondo animado del tema (Terror)');
  for (const t of [0.3, 3, 9]) shots.push(['Pausa ' + t + ' s', (await snap(t)).u]);
  const Cid = await page.evaluate(() => __sc.fromTemplate('overlay', true)); await sleep(500);
  const dimC = await page.evaluate(() => [__sc.SC.S.W, __sc.SC.S.H]); C.check(dimC[0] === 1080 && dimC[1] === 1920, 'Overlay vertical 1080 × 1920');
  for (const t of [0.3, 3, 9]) shots.push(['Overlay vertical ' + t + ' s', (await snap(t)).u]);
  await sheet('escenas.png', shots, 480);
  // las mismas en el editor (con guías)
  await page.evaluate(id => __sc.open(id), A); await sleep(1500); await page.screenshot({ path: path.join(OUT, 'editor_empezando.png') });

  console.log('\n2) Comportamientos');
  // Loop: las redes salen en el orden de la tabla (colores de cada red, a mitad de cada una)
  const order = await page.evaluate(async () => { await __sc.loadAll(); const S = __sc.runtime(); const L = S.layers.find(x => x.type === 'el' && x.c.kind === 'redes_seq'); S.layers = [L]; S.bg = { type: 'none' };
    const c = L._c, nets = c._prof.nets.filter(n => true), seq = (c.seq || []).filter(r => r.on !== false), step = redT(c, +c.sec || 3).D + (+c.gap || 0);
    const W = S.W, H = S.H, cv = new OffscreenCanvas(Math.round(W / 4), Math.round(H / 4)), x = cv.getContext('2d'), got = [];
    const cols = seq.map(r => netStyle(netFor(c, r.type)).bar); const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    for (let i = 0; i < seq.length * 2; i++) { const t = i * step + step * 0.55; sceneDraw(x, cv.width, cv.height, S, t, { alpha: true }); const d = x.getImageData(0, 0, cv.width, cv.height).data;
      const cnt = cols.map(col => { const [r, g, b] = hx(col); let n = 0; for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 200 && Math.abs(d[p] - r) + Math.abs(d[p + 1] - g) + Math.abs(d[p + 2] - b) < 40) n++; return n; });
      got.push(cnt.indexOf(Math.max(...cnt))); }
    return { got, n: seq.length, types: seq.map(r => r.type) }; });
  const expect = [...Array(order.n * 2).keys()].map(i => i % order.n);
  C.check(JSON.stringify(order.got) === JSON.stringify(expect), `Loop de Redes en orden (${order.types.join(' → ')}), dos vueltas: ${order.got.join(',')}`);
  // Fijo: el QR nunca está congelado (dos fotogramas a 2 s de distancia son distintos)
  const still = await page.evaluate(async () => { const S = __sc.runtime(); const L = S.layers.find(x => x.type === 'el' && x.c.kind === 'qr'); S.layers = [L]; S.bg = { type: 'none' };
    const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d'), f = t => { sceneDraw(x, 640, 360, S, t, { alpha: true }); return x.getImageData(0, 0, 640, 360).data.slice(); };
    const a = f(20), b = f(22), c = f(33.3); let d1 = 0, d2 = 0; for (let i = 0; i < a.length; i++) { d1 += Math.abs(a[i] - b[i]); d2 += Math.abs(a[i] - c[i]); } return [d1 / a.length, d2 / a.length]; });
  C.check(still[0] > 0.02 && still[1] > 0.02, `Fijo: el QR se mueve en reposo (diferencia ${still.map(v => v.toFixed(3)).join(' / ')})`);
  // Cada X minutos (intervalo rápido de prueba: cada 0,2 min = 12 s, primera a los 0,02 min = 1,2 s)
  const every = await page.evaluate(() => { const S = __sc.SC.S, L = __sc.add('el:pausa'); __sc.set('beh', 'mode', 'every'); __sc.set('beh', 'every', 0.2); __sc.set('beh', 'first', 0.02);
    const RS = __sc.runtime(), id = L.id, cv = new OffscreenCanvas(320, 180), x = cv.getContext('2d'), at = t => sceneDraw(x, 320, 180, RS, t, { alpha: true }).includes(id);
    return { D: elDur(RS.layers.find(z => z.id === id)._c), r: [0.5, 1.0, 3, 10.5, 14, 22, 26].map(t => at(t)) }; });
  C.check(JSON.stringify(every.r) === JSON.stringify([false, false, true, false, true, false, true]), `Cada X minutos: aparece a los 1,2 s y luego cada 12 s (${every.r.join(',')}; dura ${every.D.toFixed(1)} s)`);
  await page.evaluate(() => __sc.undo()); await sleep(200);

  console.log('\n3) Guías: mover, cambiar tamaño, «Mi distribución»');
  await page.evaluate(() => { __sc.SC.live = false; __sc.all(); }); await sleep(400);
  const g0 = await page.evaluate(() => { const g = __sc.SC.S.guides[0]; g.vis = true; __sc.all(); return Object.assign({}, g); });
  const v = await page.evaluate(() => __sc.view()), r = await page.$eval('#scCv', e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, cw: e.width }; });
  const toPx = (sx, sy) => [r.x + (v.ox + sx * v.k) * r.w / r.cw, r.y + (v.oy + sy * v.k) * r.w / r.cw];
  let [mx, my] = toPx(g0.x + g0.w / 2, g0.y + g0.h / 2); await page.mouse.move(mx, my); await page.mouse.down(); await page.mouse.move(mx - 200, my + 60, { steps: 10 }); await page.mouse.up(); await sleep(200);
  const g1 = await page.evaluate(() => Object.assign({}, __sc.SC.S.guides[0]));
  C.check(g1.x < g0.x - 100 && g1.y > g0.y + 20, `Guía movida con el ratón (${Math.round(g0.x)},${Math.round(g0.y)} → ${Math.round(g1.x)},${Math.round(g1.y)})`);
  [mx, my] = toPx(g1.x + g1.w, g1.y + g1.h); await page.mouse.move(mx, my); await page.mouse.down(); await page.mouse.move(mx + 120, my + 300, { steps: 10 }); await page.mouse.up(); await sleep(200);
  const g2 = await page.evaluate(() => Object.assign({}, __sc.SC.S.guides[0]));
  C.check(g2.w > g1.w + 50 && Math.abs(g2.w / g2.h - 16 / 9) < 0.02, `Webcam con proporción 16:9 fija al cambiar el tamaño (${Math.round(g2.w)} × ${Math.round(g2.h)})`);
  await page.evaluate(() => { __sc.addGuide('juego'); __sc.SC.S.guides.at(-1).name = 'Juego'; __sc.save(); }); await page.click('#scGSave'); await sleep(200);
  await page.click('#scNew'); await sleep(600);
  const ng = await page.evaluate(() => __sc.SC.S.guides.map(g => [g.name, Math.round(g.x), Math.round(g.y), Math.round(g.w), Math.round(g.h)]));
  C.check(ng.length === 3 && ng[0][1] === Math.round(g2.x) && ng[0][3] === Math.round(g2.w) && ng[2][0] === 'Juego', 'La escena nueva carga «Mi distribución»: ' + JSON.stringify(ng));

  console.log('\n4) Las guías nunca se exportan');
  const onlyG = await page.evaluate(async () => { const S = __sc.runtime(); const cv = new OffscreenCanvas(640, 360); sceneDraw(cv.getContext('2d'), 640, 360, S, 3, { alpha: true });
    const d = cv.getContext('2d').getImageData(0, 0, 640, 360).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  C.check(onlyG === 0, 'Escena con solo guías: el dibujo de exportación está vacío (' + onlyG + ' píxeles)');
  await page.evaluate(() => { __sc.SC.exp.crop = false; __sc.all(); });
  const [pngG] = await exportBtn(page, DL, '#scPng', C, 'PNG de una escena con solo guías');
  const pg = await page.evaluate(async u8 => { const bm = await createImageBitmap(new Blob([new Uint8Array(u8)], { type: 'image/png' })); const oc = new OffscreenCanvas(bm.width, bm.height), x = oc.getContext('2d'); x.drawImage(bm, 0, 0);
    const d = x.getImageData(0, 0, bm.width, bm.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return [bm.width, bm.height, n]; }, Array.from(fs.readFileSync(pngG)));
  C.check(pg[0] === 2560 && pg[1] === 1440 && pg[2] === 0, `PNG 2560 × 1440 totalmente transparente (sin guías): ${pg.join(' / ')}`);

  console.log('\n5) Exportar cada escena: OBS (#test), vídeo y PNG');
  const scenes = [[A, 'Empezando', false], [B, 'Pausa', false], [Cid, 'Overlay vertical', true]];
  for (const [id, label, vert] of scenes) {
    await page.evaluate(id => { __sc.open(id); __sc.set('S', 'loopL', 3); Object.assign(__sc.SC.exp, { vmode: 'loop', size: 'half', fps: '30', fmt: 'auto', crop: false, still: 6 }); __sc.all(); }, id); await sleep(500);
    const [html] = await exportBtn(page, DL, '#scObs', C, `OBS ${label}`);
    const src = fs.readFileSync(html, 'utf8'); C.check(!/https?:\/\/(cdn|fonts)\./.test(src), `${label}: el .html no necesita internet`);
    const [SW, SH] = await page.evaluate(() => [__sc.SC.S.W, __sc.SC.S.H]);
    const ob = await browser.newPage(); await ob.setViewport({ width: SW / 2, height: SH / 2 }); const oerr = []; ob.on('pageerror', e => oerr.push(e.message));
    await ob.goto(fileUrl(html) + '#test'); await ob.bringToFront(); await sleep(3500);
    const st = await ob.evaluate(() => ({ t: window.__scene.t, shown: window.__scene.shown.length, errors: window.__scene.errors }));
    await ob.screenshot({ path: path.join(OUT, `obs_${label.replace(/ /g, '_')}.png`), omitBackground: true });
    C.check(st.t > 2 && st.shown >= 2 && !st.errors.length && !oerr.length, `${label} en OBS con #test: ${st.shown} capas a la vista, ${st.t.toFixed(1)} s ${st.errors.concat(oerr).join(' | ')}`);
    if (vert) { // las guías del overlay vertical no salen: la zona de la webcam queda vacía
      const gb = await page.evaluate(() => { const g = __sc.SC.S.guides.find(x => x.kind === 'webcam'); return [g.x, g.y, g.w, g.h]; });
      const empty = await ob.evaluate(gb => { const c = document.getElementById('c'), k = c.width / 1080, x = c.getContext('2d'), d = x.getImageData(Math.round((gb[0] + 20) * k), Math.round((gb[1] + 20) * k), Math.round((gb[2] - 40) * k), Math.round((gb[3] - 40) * k)).data;
        let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }, gb);
      C.check(empty === 0, `OBS: la guía «Webcam» no sale (zona vacía: ${empty} píxeles)`); }
    await ob.close(); const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); await page.bringToFront();
    // vídeo en bucle
    const fmt = await page.evaluate(() => __sc.SC.S.bg.type !== 'none' ? 'mp4' : 'mov');
    const [vid] = await exportBtn(page, DL, '#scVid', C, `Vídeo ${label}`); const [w, h] = dimsOf(vid), N = nFrames(vid);
    if (fmt === 'mov') C.check(isMov(vid) || /codec_name=qtrle\|width=\d+\|height=\d+\|pix_fmt=argb/.test(probe(vid)), `${label}: MOV qtrle argb ${w}×${h}, ${N} fotogramas`);
    else C.check(/h264/.test(probe(vid)), `${label}: MP4 h264 ${w}×${h}, ${N} fotogramas (la escena tiene fondo)`);
    C.check(N === 90 && w === SW / 2 && h === SH / 2, `${label}: 3 s a 30 fps a mitad de tamaño`);
    const f0 = raw(vid, 0, w, h), fl = raw(vid, N - 1, w, h), dSeam = mad(fl, f0);
    const seam = await page.evaluate(async (w, h, alpha, first, last) => {
      await __sc.loadAll();
      const fps = 30;
      const { job, D } = __sc.videoJob({ vmode: 'loop', vert: false, fps, fill: '#000000' }), c = job.cfg;
      const options = { ...c._o, alpha };
      const x = new OffscreenCanvas(w, h).getContext('2d');
      const pixels = () => x.getImageData(0, 0, w, h).data;
      const compare = (ref, frame) => {
        let sum = 0;
        for (let i = 0; i < ref.length; i++) sum += Math.abs(ref[i] - frame[i]);
        return sum / ref.length;
      };
      sceneDraw(x, w, h, c._S, c._T0 - 1 / fps, options);
      const beforeStart = pixels();
      ELEMENTS.scene.draw(x, w, h, D - 1 / fps, c, alpha);
      const renderError = compare(beforeStart, pixels());
      if (alpha) return { renderError };
      sceneDraw(x, w, h, c._S, c._T0, options);
      const atStart = pixels();
      return {
        renderError,
        sourceStep: compare(beforeStart, atStart),
        firstError: compare(atStart, Uint8Array.fromBase64(first)),
        lastError: compare(beforeStart, Uint8Array.fromBase64(last)),
      };
    }, w, h, fmt === 'mov', fmt === 'mp4' ? f0.toString('base64') : '', fmt === 'mp4' ? fl.toString('base64') : '');
    C.check(seam.renderError < 0.01, `${label}: antes de codificar, el último fotograma precede al primero (diferencia ${seam.renderError.toFixed(4)})`);
    if (fmt === 'mp4') {
      // H.264 y la conversión de color alteran los píxeles. Se permite un error medio de hasta 4/255 respecto a cada referencia.
      C.check(seam.firstError <= 4 && seam.lastError <= 4,
        `${label}: extremos del MP4 (error del primero ${seam.firstError.toFixed(3)}, del último ${seam.lastError.toFixed(3)}, paso en el lienzo ${seam.sourceStep.toFixed(3)} y en el MP4 ${dSeam.toFixed(3)})`);
    } else {
      const dStep = mad(f0, raw(vid, 1, w, h));
      C.check(dSeam <= Math.max(2 * dStep, 0.6), `${label}: bucle sin corte (último → primero ${dSeam.toFixed(3)}, un paso normal ${dStep.toFixed(3)})`);
    }
    if (vert) { // tampoco en el vídeo: la zona de la guía «Webcam» es transparente en el MOV
      const gb = await page.evaluate(() => { const g = __sc.SC.S.guides.find(x => x.kind === 'webcam'); return [g.x, g.y, g.w, g.h].map(v => Math.round(v / 2)); });
      let n = 0; for (let y = gb[1] + 10; y < gb[1] + gb[3] - 10; y++) for (let x = gb[0] + 10; x < gb[0] + gb[2] - 10; x++) if (f0[(y * w + x) * 4 + 3]) n++;
      C.check(n === 0, `MOV: la guía «Webcam» no sale (zona transparente: ${n} píxeles)`); }
    fs.rmSync(vid);
    const [png] = await exportBtn(page, DL, '#scPng', C, `PNG ${label}`); const b = fs.readFileSync(png); C.check(b.readUInt32BE(16) === SW && b.readUInt32BE(20) === SH, `${label}: PNG ${SW} × ${SH}`);
  }
  // recortar al contenido (overlay vertical, transparente)
  await page.evaluate(() => { __sc.SC.exp.crop = true; __sc.all(); }); await sleep(200);
  const [crop] = await exportBtn(page, DL, '#scVid', C, 'MOV recortado'); const [cw, ch] = dimsOf(crop);
  C.check(/_recorte_/.test(crop) && cw < 540 && ch < 960 && cw > 50, `Recortar al contenido: ${cw} × ${ch} (lienzo 540 × 960)`); fs.rmSync(crop);
  const [cpng] = await exportBtn(page, DL, '#scPng', C, 'PNG recortado'); const cb = fs.readFileSync(cpng); C.check(cb.readUInt32BE(16) < 1080, `PNG recortado ${cb.readUInt32BE(16)} × ${cb.readUInt32BE(20)}`);

  console.log('\n6) Vista previa robusta y deshacer');
  await page.evaluate(() => { window.__qrDraw = ELEMENTS.qr.draw; ELEMENTS.qr.draw = () => { throw new Error('error de prueba'); }; }); await page.evaluate(id => __sc.open(id), A); await sleep(800);
  const tA = await page.$eval('#scTime', e => e.textContent); await sleep(600); const tB = await page.$eval('#scTime', e => e.textContent);
  const warn = await page.$eval('#scErr', e => e.textContent);
  C.check(tA !== tB && /error de prueba/.test(warn), `Un error en una capa no para el editor (${tA} → ${tB}; aviso: «${warn.slice(0, 60)}»)`);
  await page.evaluate(() => { ELEMENTS.qr.draw = window.__qrDraw; });
  await page.click('[data-tab=qr]'); await sleep(700); const qpx = await page.evaluate(() => { const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
  C.check(qpx > 50, 'Las demás pestañas siguen dibujando (QR)'); await page.click('[data-tab=escenas]'); await sleep(400);
  const nL = await page.evaluate(() => __sc.SC.S.layers.length); await page.evaluate(() => __sc.add('text')); await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await sleep(200);
  const nL2 = await page.evaluate(() => __sc.SC.S.layers.length); await page.keyboard.down('Control'); await page.keyboard.press('y'); await page.keyboard.up('Control'); await sleep(200);
  C.check(nL2 === nL && await page.evaluate(() => __sc.SC.S.layers.length) === nL + 1, 'Ctrl+Z / Ctrl+Y');
  // copia de seguridad: las escenas van dentro
  await page.click('[data-tab=ajustes]'); await sleep(300);
  const [bk] = await exportBtn(page, DL, '#setBkExport', C, 'Copia de seguridad'); const bj = JSON.parse(fs.readFileSync(bk, 'utf8'));
  C.check(bj.scenes && Object.keys(bj.scenes.scenes).length >= 4 && bj.sceneLayout && bj.sceneLayout.h, `Copia de seguridad con ${Object.keys(bj.scenes.scenes).length} escenas y «Mi distribución»`);
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close();
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
console.log(C.fails.length ? `\nESCENAS: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nESCENAS: TODO OK'); process.exit(C.fails.length ? 1 : 0);
