// v4.4: M1 (biblioteca de animaciones, fps 24/120, desenfoque de movimiento, nitidez 2×, ProRes 4444 / WebM con alfa, guías),
// M2 (Carteles: 1, 6 y 15 palabras, *acento*, 3 bordes, 3 temas, animaciones de texto, 60 y 120 fps con desenfoque, serie numerada, OBS)
// y M4 (editor de temas: tema nuevo con partícula PNG aplicado en 3 pestañas, selectores, OBS, exportar/importar, borrar).
// Capturas: test-out/v44/*.png. Uso: npm run build && node tools/v44.test.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync, execSync } from 'child_process';
import puppeteer from 'puppeteer';
import { sleep, checker, openApp, exportBtn, kitSet, kitKind, probe, fileUrl, exe } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v44'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const shot = async (name, cells, cols = 4) => { const html = `<body style="margin:0;background:#2a2a2a;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;font:13px Inter;color:#ddd">${cells.map(([k, d]) => `<div><img src="${d}" style="width:100%;background:repeating-conic-gradient(#3a3a3a 0 25%,#2a2a2a 0 50%) 0 0/16px 16px"><div>${k}</div></div>`).join('')}</body>`;
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1600, height: 900 }); await p2.setContent(html); await sleep(400); await p2.screenshot({ path: path.join(OUT, name), fullPage: true }); await p2.close();
  const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); };
// frame raw (rgba) de un MOV con ffmpeg → estadísticas de alfa
const frameStats = (f, n, W, H) => { const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', `select=eq(n\\,${n})`, '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
  let full = 0, part = 0; for (let i = 3; i < raw.length; i += 4) { if (raw[i] > 245) full++; else if (raw[i] > 10) part++; } return { full, part, len: raw.length, raw }; };
const rawDiff = (a, b) => { let d = 0, v = 0; for (let i = 3; i < a.raw.length; i += 4) { if (a.raw[i] > 10 || b.raw[i] > 10) v++; if (Math.abs(a.raw[i] - b.raw[i]) > 12) d++; } return [d, v]; };
const nbFrames = f => +((/nb_frames=(\d+)/.exec(probe(f)) || [])[1] || 0);
try {
  await page.evaluate(async () => { for (const f of ['Montserrat', 'Rajdhani', 'Inter', 'Roboto', 'Anton']) for (const w of [700, 800, 900]) { try { await document.fonts.load(`${w} 40px "${f}"`); } catch (e) {} } });
  // ======================= M1: biblioteca de animaciones =======================
  const an = await page.evaluate(() => { const W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
    const base = __kitResolve(Object.assign({ kind: 'inferior' }, ELEMENTS.inferior.defaults, { tema: 'vice', aspect: '16:9', pos: 'c', bg: 'alpha', scale: 1, fxSize: 30, fxGlow: 100 }));
    const st = (c, t) => { elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data; let n = 0, h = 0; for (let i = 3; i < d.length; i += 16) { if (d[i] > 10) n++; h = (h * 31 + d[i] + d[i - 2]) >>> 0; } return { n, h }; };
    const out = { types: [], eases: [], cues: null }; const kinds = ANIM_IN.map(a => a[0]).filter(a => a !== 'own' && a !== 'theme');
    for (const a of kinds) { const c = Object.assign({}, base, { aIn: a, aOut: a, aEase: 'snappy', aInt: 100, aLen: 0.8 }), D = elDur(c); const e = st(c, 0.3), r = st(c, D / 2), o = st(c, D - 0.25);
      out.types.push({ a, e: e.n, r: r.n, o: o.n, h: e.h }); }
    for (const e of ANIM_EASE.map(a => a[0])) out.eases.push(st(Object.assign({}, base, { aIn: 'pop', aEase: e, aLen: 0.8 }), 0.35).h);
    const c = Object.assign({}, base, { aIn: 'slide', aLen: 1.2 }), D = elDur(c); out.cues = { own: elCues(base).map(q => +q[1].toFixed(2)), lib: elCues(c).map(q => +q[1].toFixed(2)), D };
    out.list = kinds.length; return out; });
  const okT = an.types.filter(t => t.e > 0 && t.e < t.r * 1.5 && t.o < t.r * 1.5 && t.r > 100);   // pop/elástico se pasan un poco (rebote)
  C.check(okT.length === an.types.length, `Biblioteca de animaciones: ${an.list} entradas/salidas (deslizar, escalar, pop, elástico, botar, giro 3D, desenfoque, barrido, máquina de escribir, palabra, línea, cascada, glitch, partido) entran a medias y quedan enteras` + (okT.length < an.types.length ? ' FALLAN ' + an.types.filter(t => !okT.includes(t)).map(t => `${t.a}(${t.e}/${t.r}/${t.o})`).join(' ') : ''));
  C.check(new Set(an.types.map(t => t.h)).size >= an.list - 1, `Cada animación se ve distinta a mitad de la entrada (${new Set(an.types.map(t => t.h)).size} de ${an.list})`);
  C.check(new Set(an.eases).size === 4, 'Las 4 curvas (suave, rápida, rebote, elástica) dan fotogramas distintos');
  C.check(an.cues.lib.every(t => t >= 0 && t <= an.cues.D) && JSON.stringify(an.cues.lib) !== JSON.stringify(an.cues.own), `Los sonidos se mueven con la animación (${an.cues.own.join(',')} → ${an.cues.lib.join(',')})`);
  // nitidez 2× y guías
  const ss = await page.evaluate(() => { const W = 1280, H = 720, a = new OffscreenCanvas(W, H), b = new OffscreenCanvas(W, H), xa = a.getContext('2d', { willReadFrequently: true }), xb = b.getContext('2d', { willReadFrequently: true });
    const c = __kitResolve(Object.assign({ kind: 'cartel_consejo' }, { pos: 'c', scale: 1, offX: 0, offY: 0 }, ELEMENTS.cartel_consejo.defaults, { aspect: '16:9', bg: 'alpha' })), t = 2;
    __q.ssDraw(xa, W, H, t, c, true, 1); __q.ssDraw(xb, W, H, t, c, true, 2); const A = xa.getImageData(0, 0, W, H).data, B = xb.getImageData(0, 0, W, H).data; let na = 0, nb = 0, dif = 0, ea = 0, eb = 0;
    for (let i = 3; i < A.length; i += 4) { if (A[i] > 10) na++; if (B[i] > 10) nb++; if (Math.abs(A[i] - B[i]) > 6) dif++; if (A[i] > 0 && A[i] < 255) ea++; if (B[i] > 0 && B[i] < 255) eb++; } return { na, nb, dif, ea, eb }; });
  C.check(ss.dif > 0 && Math.abs(ss.na - ss.nb) / ss.na < 0.05, `Nitidez 2×: mismo dibujo (${ss.na} vs ${ss.nb} píxeles) con bordes recalculados (${ss.dif} píxeles cambian, bordes suaves ${ss.ea} → ${ss.eb})`);
  await page.click('.tab[data-tab="carteles"]'); await sleep(600);
  const g0 = await page.evaluate(() => { const d = document.getElementById('cv').getContext('2d').getImageData(0, 0, 1280, 720).data; return d.length; });
  await page.evaluate(() => { document.getElementById('replay').click(); const g = document.getElementById('guides'); g.checked = true; g.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(300);
  const gd = await page.evaluate(() => { const cv = document.getElementById('cv'), x = cv.getContext('2d'), W = cv.width, H = cv.height, d = x.getImageData(Math.round(W * 0.1) - 2, Math.round(H * 0.3), 5, Math.round(H * 0.4)).data, e = x.getImageData(Math.round(W * 0.05) - 2, Math.round(H * 0.3), 5, Math.round(H * 0.4)).data;
    let y = 0, b = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] > 160 && d[i + 2] < 90) y++; if (e[i + 2] > 200 && e[i + 1] > 180 && e[i] < 160) b++; } return { y, b }; });
  C.check(gd.y > 0 && gd.b > 0, `Guías de zona segura en la vista previa: título 80 % (amarillo) y acción 90 % (azul) (${gd.y}/${gd.b})`);
  await page.evaluate(() => { const g = document.getElementById('guides'); g.checked = false; g.dispatchEvent(new Event('change', { bubbles: true })); });
  const small = await page.evaluate(() => { const c = new OffscreenCanvas(120, 90); ASSET_IMGS.__tiny = c; return __q.imgSmall({ img_foto: '__tiny' }, 2560, 1440); });
  C.check(/pequeña/.test(small) && /120 × 90/.test(small), 'Aviso de imagen pequeña para el tamaño del vídeo: ' + small);
  // ======================= M2: Carteles =======================
  const words = n => Array.from({ length: n }, (_, i) => i === 1 ? '*Palabra*' : ['Esto', 'no', 'es', 'un', 'parche', 'es', 'otro', 'juego', 'con', 'mucho', 'texto', 'para', 'leer', 'muy', 'rápido'][i % 15]).join(' ');
  const cr = await page.evaluate(async (W1, W6, W15) => { const W = 2560, H = 1440, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
    const mk = (kind, o) => __kitResolve(Object.assign({ kind }, { pos: 'c', scale: 1, offX: 0, offY: 0 }, ELEMENTS[kind].defaults, { aspect: '16:9', bg: 'alpha' }, o || {}));
    let prevD = null; const diff = (c, t1, t2) => { elDraw(x, W, H, t1, c, true); const a = x.getImageData(0, 0, W, H).data.slice(); elDraw(x, W, H, t2, c, true); const b = x.getImageData(0, 0, W, H).data; let n = 0, m = 0;
      for (let i = 0; i < a.length; i += 8) { if (b[i + 3] > 20) m++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 3] - b[i + 3]) > 40) n++; } return [n, m]; };
    const meas = (c, t) => { elDraw(x, W, H, t ?? 2, c, true); const d = x.getImageData(0, 0, W, H).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0, yel = 0, h = 0;
      for (let yy = 0; yy < H; yy += 2) for (let xx = 0; xx < W; xx += 2) { const i = (yy * W + xx) * 4; if (d[i + 3] > 20) { n++; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; if (d[i] > 200 && d[i + 1] > 170 && d[i + 2] < 90) yel++; h = (h * 31 + d[i + 3] + d[i]) >>> 0; } }
      return { w: x1 - x0, h: y1 - y0, n, yel, hash: h }; };
    const o = {}; o.w1 = meas(mk('cartel_consejo', { texto: W1 })); o.w6 = meas(mk('cartel_consejo', { texto: W6 })); o.w15 = meas(mk('cartel_consejo', { texto: W15 })); o.maxW = W * 0.5;
    o.acc = meas(mk('cartel_sub', { texto: 'esto *lo cambia* todo', placa: false })).yel; o.noacc = meas(mk('cartel_sub', { texto: 'esto lo cambia todo', placa: false })).yel;
    const m1 = meas(mk('cartel_palabra', { texto: '*hola*' })), m2 = meas(mk('cartel_palabra', { texto: 'hola' })); o.ast = { a: m1.w, b: m2.w };
    // todos los tipos con las animaciones de texto: a mitad de la entrada se ve una parte
    o.kinds = []; for (const k of CRT_KINDS_LIST) for (const a of ['type', 'word', 'line', 'cascade', 'pop', 'own']) { const c = mk(k, { aIn: a }), ph = crtPhase(c, 0.01).A, [dif, full] = diff(c, ph * 0.45, 2); o.kinds.push([k, a, dif, full]); }
    // hoja: 3 temas × 4 bordes (Consejo y Dato) + los 9 tipos
    o.sheet = []; const sm = new OffscreenCanvas(W / 4, H / 4), sx = sm.getContext('2d'), snap = async lab => { sx.clearRect(0, 0, W / 4, H / 4); sx.drawImage(cv, 0, 0, W / 4, H / 4); const b = await sm.convertToBlob(); o.sheet.push([lab, await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); })]); };
    o.hashes = [];
    for (const tema of ['amarillo', 'vice', 'navidad']) for (const borde of ['solid', 'dashed', 'neon', 'brackets']) for (const kind of ['cartel_consejo', 'cartel_dato']) { const c = mk(kind, { tema, borde, bw: 8 }); o.hashes.push(meas(c, 2).hash); if (kind === 'cartel_consejo') await snap(`${tema} · ${borde}`); }
    for (const k of CRT_KINDS_LIST) { meas(mk(k, { _live: true }), 2.2); await snap(ELEMENTS[k].label); }
    for (const [n, t] of [[1, W1], [6, W6], [15, W15]]) { meas(mk('cartel_consejo', { texto: t }), 2); await snap(`${n} palabras`); }
    o.warn = crtWarn(mk('cartel_consejo', { colores: 'mios', cBox: '#777777', cText: '#888888', cAcc: '#8A8A8A', texto: W15, dur: 2 }));
    return o; }, words(1), words(6), words(15));
  C.check(cr.w1.w < cr.w6.w && cr.w15.h > cr.w6.h * 1.2 && cr.w15.w <= cr.maxW + 200, `Tamaño dinámico: 1 palabra ${cr.w1.w}×${cr.w1.h} → 6 palabras ${cr.w6.w}×${cr.w6.h} → 15 palabras ${cr.w15.w}×${cr.w15.h} (salta de línea en el ancho máximo)`);
  C.check(cr.acc > cr.noacc * 3 + 50, `*Acento*: las palabras entre asteriscos salen en el color de acento (${cr.noacc} → ${cr.acc} píxeles amarillos)`);
  C.check(Math.abs(cr.ast.a - cr.ast.b) <= 4, `Los asteriscos no se ven (ancho con ${cr.ast.a} y sin ${cr.ast.b})`);
  const badK = cr.kinds.filter(([k, a, dif, full]) => !(full > 500 && dif > full * 0.01));
  C.check(badK.length === 0, `9 tipos × 6 entradas (máquina de escribir, palabra, línea, cascada, pop, la suya): a mitad de la entrada todavía no está como en reposo` + (badK.length ? ' FALLAN ' + badK.map(b => b.join('/')).join(' ') : ''));
  C.check(new Set(cr.hashes).size === cr.hashes.length, `3 temas × 4 bordes × 2 tipos: ${cr.hashes.length} carteles distintos`);
  C.check(/contraste/.test(cr.warn) && /para leerlo/.test(cr.warn), 'Avisos de lectura: poco contraste y poco tiempo para leer → ' + cr.warn.slice(0, 120));
  await shot('carteles.png', cr.sheet, 4);
  // exportaciones de Carteles: 60 fps, 120 fps con desenfoque de movimiento, serie numerada y OBS
  await kitKind(page, 'carteles', 'cartel_palabra'); await kitSet(page, 'carteles', 'data-x', 'res', '1280'); await kitSet(page, 'carteles', 'data-f', 'dur', 2);
  for (const [k, v] of [['aIn', 'slide'], ['aDir', 'l'], ['aEase', 'snappy']]) await kitSet(page, 'carteles', 'data-f', 'L_' + k, v); await kitSet(page, 'carteles', 'data-f', 'L_aInt', 200); await kitSet(page, 'carteles', 'data-f', 'L_aLen', 0.5);
  await kitSet(page, 'carteles', 'data-x', 'fps', '60'); const m60 = await exportBtn(page, DL, '#carteles_exp', C, 'Cartel MOV 60 fps (sin desenfoque)');
  C.check(Math.abs(nbFrames(m60[0]) - 120) <= 1 && /qtrle/.test(probe(m60[0])), `MOV 60 fps: ${nbFrames(m60[0])} fotogramas (2 s)`);
  const sin60 = m60[0].replace(/\.mov$/, '_sin.mov'); fs.renameSync(m60[0], sin60); m60[0] = sin60;   // mismo nombre de archivo: se aparta el primero
  await page.evaluate(() => __q.set({ mblur: true, shutter: 360, samples: 12 })); const m60b = await exportBtn(page, DL, '#carteles_exp', C, 'Cartel MOV 60 fps con desenfoque de movimiento (360°)');
  const bl = frameStats(m60b[0], 3, 1280, 720), nb = frameStats(m60[0], 3, 1280, 720), rv = await page.evaluate(() => window.__lastRV);
  C.check(rv && rv.MBn === 12 && rv.shutter === 360, `La exportación usó el desenfoque (${JSON.stringify(rv)})`);
  let best = [0, 1, 0]; for (let n = 2; n <= 30; n += 2) { const [dd, vv] = rawDiff(frameStats(m60b[0], n), frameStats(m60[0], n)); if (dd / vv > best[0] / best[1]) best = [dd, vv, n]; }
  C.check(best[0] > best[1] * 0.03, `Desenfoque de movimiento: durante la entrada cambia la imagen (estela) en ${best[0]} de ${best[1]} píxeles visibles (fotograma ${best[2]})`);
  const rest = [frameStats(m60b[0], 90, 1280, 720), frameStats(m60[0], 90, 1280, 720)];
  C.check(Math.abs(rest[0].full - rest[1].full) / Math.max(1, rest[1].full) < 0.03, `Quieto, con y sin desenfoque es igual (${rest[1].full} vs ${rest[0].full} píxeles opacos)`);
  await page.evaluate(() => __q.set({ shutter: 180, samples: 8 })); await kitSet(page, 'carteles', 'data-x', 'fps', '120');
  const m120 = await exportBtn(page, DL, '#carteles_exp', C, 'Cartel MOV 120 fps con desenfoque de movimiento (180°)');
  C.check(Math.abs(nbFrames(m120[0]) - 240) <= 1, `MOV 120 fps: ${nbFrames(m120[0])} fotogramas (2 s), r_frame_rate ${(/r_frame_rate=([0-9/]+)/.exec(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'compact', m120[0]]).toString()) || [])[1]}`);
  const b120 = frameStats(m120[0], 6, 1280, 720); C.check(b120.part > nb.part, `120 fps con desenfoque: estela en la entrada (${b120.part} píxeles semitransparentes)`);
  await page.evaluate(() => __q.set({ mblur: false }));
  await kitSet(page, 'carteles', 'data-x', 'fps', '24'); const m24 = await exportBtn(page, DL, '#carteles_exp', C, 'Cartel MOV 24 fps');
  C.check(Math.abs(nbFrames(m24[0]) - 48) <= 1, `MOV 24 fps: ${nbFrames(m24[0])} fotogramas (las animaciones van por tiempo)`);
  // ProRes en el navegador: avisa (nunca en silencio)
  await kitSet(page, 'carteles', 'data-x', 'fmt', 'prores'); await page.bringToFront(); await page.click('#carteles_exp');
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 120000 });
  const pm = await page.evaluate(() => [document.getElementById('mTitle').textContent, document.getElementById('mMsg').textContent]); await page.click('#mClose');
  C.check(pm[0] === 'No se pudo exportar' && /programa de PC/.test(pm[1]), 'ProRes en el navegador: lo explica en vez de fallar en silencio → ' + pm[1].slice(0, 90));
  await kitSet(page, 'carteles', 'data-x', 'fmt', 'mov'); await kitSet(page, 'carteles', 'data-x', 'fps', '30');
  await kitKind(page, 'carteles', 'cartel_paso'); await kitSet(page, 'carteles', 'data-f', 'serie', 'Abre los ajustes\nBaja las *sombras*\nReinicia'); await kitSet(page, 'carteles', 'data-f', 'dur', 2);
  const ser = await exportBtn(page, DL, '[data-page="carteles"] [data-extra="0"]', C, 'Serie numerada (3 pasos)', 4);
  C.check(ser.filter(f => /_Paso_\d+_.*\.mov$/.test(f)).length === 3 && ser.some(f => /LEEME\.txt$/.test(f)), 'Serie: 01_Paso_1…, 02_Paso_2…, 03_Paso_3… + LEEME.txt');
  const obs = await exportBtn(page, DL, '#carteles_obs', C, 'Cartel para OBS (.html)');
  const p3 = await browser.newPage(); const e3 = []; p3.on('pageerror', e => e3.push(e.message)); await p3.setViewport({ width: 1280, height: 720 }); await p3.goto(fileUrl(obs[0]) + '#test'); await sleep(1500);
  const vis = await p3.evaluate(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 10) n++; return n; }); await p3.close();
  C.check(vis > 500 && !e3.length, `El .html de OBS del cartel se ve con #test (${vis} muestras)` + (e3.length ? ' ERRORES ' + e3.join(' | ') : ''));
  // ======================= M4: editor de temas =======================
  await page.click('.tab[data-tab="temas"]'); await sleep(500);
  const png = await page.evaluate(async () => { const c = new OffscreenCanvas(96, 96), x = c.getContext('2d'); x.fillStyle = '#FF2EA6'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 46; x.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } x.fill();
    const b = await c.convertToBlob({ type: 'image/png' }); return btoa(String.fromCharCode(...new Uint8Array(await b.arrayBuffer()))); });
  const pngPath = path.join(OUT, 'estrella.png'); fs.writeFileSync(pngPath, Buffer.from(png, 'base64'));
  await page.click('#tmNew'); await sleep(300);
  const setU = (k, v) => page.evaluate((k, v) => { const e = document.querySelector(`#tmForm [data-u="${k}"]`); if (!e) throw new Error('no existe ' + k); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, k, v);
  await setU('name', 'Prueba Rosa'); await setU('acc', '#ff2ea6'); await setU('card0', '#140a1e'); await setU('bg', 'bokeh'); await setU('part', 'imagen'); await sleep(300);
  const up = await page.$('#tmPngFile'); await up.uploadFile(pngPath); await sleep(900);
  await setU('pCount', 24); await setU('pSize', 1.4); await setU('motion', 'pop'); await sleep(900);
  const th = await page.evaluate(() => { const id = Object.keys(__ut.list).find(k => __ut.list[k].name === 'Prueba Rosa'), T = THEMES[id]; return { id, group: T && T.group, shape: T && T.particles[0] && T.particles[0].shape, motion: T && T.motion, back: T && T.back, label: T && T.label }; });
  C.check(th.id && th.group === 'mios' && /^img:/.test(th.shape || '') && th.back.includes('bokeh') && th.motion === 'pop', `Tema nuevo «${th.label}» con partícula PNG (${th.shape}), fondo bokeh y entrada pop`);
  let prev = [0, 0, 0, 0, 0]; for (let k = 0; k < 8; k++) { const p1 = await page.evaluate(() => [...document.querySelectorAll('#tmPrev canvas')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 10) n++; return n; }));
    prev = prev.map((v, i) => Math.max(v, p1[i] || 0)); await sleep(450); }   // la vista previa se repite: se mira en varios momentos
  C.check(prev.length === 5 && prev.every(n => n > 50), `Vista previa en directo en botón, QR, saludo, cartel y alerta (${prev.join(', ')})`);
  // aplicar en 3 pestañas desde sus selectores
  await page.click('.tab[data-tab="sub"]'); await sleep(300); await page.click(`#temas [data-t="${th.id}"]`); await sleep(200);
  await page.click('.tab[data-tab="stream"]'); await sleep(300); await kitKind(page, 'stream', 'saludo'); await page.click(`[data-page="stream"] [data-t="${th.id}"]`); await sleep(200);
  await page.click('.tab[data-tab="alertas"]'); await sleep(300); await page.click(`#alTemas [data-t="${th.id}"]`); await sleep(200);
  const ap = await page.evaluate(id => ({ sub: document.querySelector(`#temas [data-t="${id}"]`).getAttribute('aria-pressed'), st: window.__kit.KIT.stream.cfg().tema, al: document.querySelector(`#alTemas [data-t="${id}"]`).getAttribute('aria-pressed'),
    cal: !!document.querySelector(`#cfTema option[value="${id}"]`), kits: Object.keys(window.__kit.KIT).filter(t => document.querySelector(`[data-page="${t}"] [data-t="${id}"]`)).length, nk: Object.keys(window.__kit.KIT).length }), th.id);
  C.check(ap.sub === 'true' && ap.st === th.id && ap.al === 'true', 'Aplicado en Suscripción, Stream (Saludo) y Alertas desde sus selectores');
  C.check(ap.cal && ap.kits === ap.nk, `Sale en todos los selectores: ${ap.kits} de ${ap.nk} pestañas del kit + calendario de Temas dinámicos`);
  const used = await page.evaluate(id => { const key = THEMES[id].particles[0].shape, f0 = SHAPES[key]; let n = 0; SHAPES[key] = function (...a) { n++; return f0.apply(this, a); };
    const W = 1280, H = 720, x = new OffscreenCanvas(W, H).getContext('2d'), res = {};
    const p = PLAT.yt, sub = { plat: 'yt', name: 'Choky', sub: 'x', verified: true, b1: p.b1, b2: p.b2, theme: 'dark', font: 'Roboto', bell: true, cursor: true, confetti: true, shadow: true, dur: 8, scale: 1.3, pos: 'c', bg: 'alpha', tema: id, aspect: '16:9', s_in: 'whoosh', s_click: 'mouse', s_bell: 'bell', v_in: 1, v_click: 1, v_bell: 1 };
    const sal = __kitResolve(Object.assign({ kind: 'saludo' }, ELEMENTS.saludo.defaults, { tema: id, aspect: '16:9', pos: 'c', bg: 'alpha' })), al = Object.assign(alertFlat(Object.assign(JSON.parse(JSON.stringify(ALERT_DEF)), { tema: id }), Object.assign({ kind: 'follow', platform: 'tw' }, ALERT_SAMPLE.follow)), { aspect: '16:9' });
    for (const [k, c] of [['sub', sub], ['saludo', sal], ['alerta', al]]) { n = 0; const D = Math.min(elDur(c), 8); for (let t = 0; t < D; t += 0.1) elDraw(x, W, H, t, c, true); res[k] = n; }
    SHAPES[key] = f0; return res; }, th.id);
  C.check(used.sub > 0 && used.saludo > 0 && used.alerta > 0, `La partícula PNG se dibuja en las 3: botón ${used.sub}, saludo ${used.saludo}, alerta ${used.alerta} veces`);
  // OBS con el tema propio (Stream → Saludo)
  await page.click('.tab[data-tab="stream"]'); await sleep(300); const so = await exportBtn(page, DL, '#stream_obs', C, 'Saludo con tu tema para OBS');
  const shtml = fs.readFileSync(so[0], 'utf8'); C.check(shtml.includes('utRegister(U)') && shtml.includes(th.id) && /data:image\/png;base64/.test(shtml), 'El .html de OBS lleva tu tema y su imagen');
  const p4 = await browser.newPage(); const e4 = []; p4.on('pageerror', e => e4.push(e.message)); await p4.goto(fileUrl(so[0]) + '#test'); await sleep(1500);
  const ot = await p4.evaluate(id => ({ t: !!THEMES[id], s: Object.keys(SHAPES).some(k => k.startsWith('img:')), m: FIT_MARGIN }), th.id); await p4.close();
  C.check(ot.t && ot.s && !e4.length && Math.abs(ot.m - 0.05) < 1e-9, `En OBS el tema y su partícula existen (margen ${ot.m})` + (e4.length ? ' ERRORES ' + e4.join(' | ') : ''));
  // exportar, borrar, dibujar sin el tema, importar
  await page.click('.tab[data-tab="temas"]'); await sleep(300); const tj = await exportBtn(page, DL, '#tmExp', C, 'Exportar mis temas (.json)');
  const tjd = JSON.parse(fs.readFileSync(tj[0], 'utf8')); C.check(tjd.app === 'ChokyTemas' && tjd.themes[th.id] && Object.keys(tjd.assets).length === 1, 'El .json lleva el tema y su imagen');
  await page.click('#tmDel'); await sleep(500);
  const gone = await page.evaluate(id => { const ok = !THEMES[id]; let err = ''; try { const x = new OffscreenCanvas(640, 360).getContext('2d'); const p = PLAT.yt; elDraw(x, 640, 360, 2, { plat: 'yt', name: 'C', sub: '', b1: p.b1, b2: p.b2, theme: 'dark', font: 'Roboto', dur: 5, scale: 1, pos: 'c', bg: 'alpha', tema: id, aspect: '16:9' }, true);
      elDraw(x, 640, 360, 2, __kitResolve(Object.assign({ kind: 'saludo' }, ELEMENTS.saludo.defaults, { tema: id, aspect: '16:9', bg: 'alpha' })), true); } catch (e) { err = e.message; } return { ok, err, chip: !!document.querySelector(`#temas [data-t="${id}"]`) }; }, th.id);
  C.check(gone.ok && !gone.err && !gone.chip, 'Borrar: desaparece de los selectores y lo que lo usaba se sigue dibujando sin error' + (gone.err ? ' (' + gone.err + ')' : ''));
  const fi = await page.$('#tmFile'); await fi.uploadFile(tj[0]); await sleep(1200);
  C.check(await page.evaluate(id => !!THEMES[id] && !!document.querySelector(`#temas [data-t="${id}"]`), th.id), 'Importar el .json lo trae de vuelta (con su imagen) a todos los selectores');
} finally { await browser.close(); }
// ======================= ProRes 4444 y WebM VP9 con alfa (programa de PC simulado + ffmpeg real) =======================
{ const VIDEO = path.join(OUT, 'Videos'), TMP = path.join(OUT, 'tmp'); [VIDEO, TMP].forEach(d => fs.mkdirSync(d, { recursive: true }));
  const b2 = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 900000 }); const pg = await b2.newPage(); await pg.setViewport({ width: 1300, height: 1000 }); pg.on('dialog', d => d.accept()); pg.on('pageerror', e => C.errors.push('pc: ' + e.message));
  await pg.exposeFunction('__fsStat', p => { try { const s = fs.statSync(p); return { size: s.size, isFile: s.isFile(), isDirectory: s.isDirectory() }; } catch (e) { return null; } });
  await pg.exposeFunction('__fsMkdir', p => { fs.mkdirSync(p, { recursive: true }); return true; });
  await pg.exposeFunction('__fsWrite', (p, b64, app) => { const b = Buffer.from(b64, 'base64'); if (app) fs.appendFileSync(p, b); else fs.writeFileSync(p, b); return true; });
  await pg.exposeFunction('__fsRm', p => { fs.rmSync(p, { force: true }); return true; });
  await pg.exposeFunction('__fsMove', (a, b) => { fs.renameSync(a, b); return true; });
  await pg.exposeFunction('__exec', cmd => { try { const o = execSync(cmd, { maxBuffer: 1 << 26 }).toString(); return { exitCode: 0, stdOut: o, stdErr: '' }; } catch (e) { return { exitCode: e.status || 1, stdOut: String(e.stdout || ''), stdErr: String(e.stderr || e.message) }; } });
  await pg.evaluateOnNewDocument((VIDEO, TMP) => { window.NL_PORT = 1; window.NL_OS = 'Windows';
    const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    window.Neutralino = { init() {}, events: { on() {} }, app: { exit() {} },
      os: { getPath: async n => n === 'temp' ? TMP : VIDEO, showSaveDialog: async (t, o) => o.defaultPath, showFolderDialog: async (t, o) => o.defaultPath, open: async () => {}, execCommand: async cmd => window.__exec(cmd) },
      storage: { getKeys: async () => [], getData: async () => { throw { code: 'NE_ST_NOSTKEX' }; }, setData: async () => {}, removeData: async () => {} },
      filesystem: { getStats: async p => { const r = await window.__fsStat(p); if (!r) throw { code: 'NE_FS_NOPATHE', message: 'no existe' }; return r; }, createDirectory: p => window.__fsMkdir(p),
        writeBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), false), appendBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), true), remove: async p => window.__fsRm(p), move: async (a, b) => window.__fsMove(a, b), copy: async () => { throw new Error('no'); } } };
  }, VIDEO, TMP);
  await pg.goto(fileUrl(process.env.APP_HTML || 'dist/BotonesSuscripcion.html')); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await sleep(1200);
  await pg.click('.tab[data-tab="ajustes"]'); await sleep(200); await pg.click('#qFF'); await sleep(2500);
  const ffs = await pg.$eval('#qFFst', e => e.textContent); C.check(/ProRes 4444 ✓/.test(ffs) && /WebM VP9 ✓/.test(ffs), 'Ajustes → Comprobar ffmpeg: ' + ffs);
  await pg.click('.tab[data-tab="carteles"]'); await sleep(500); await kitSet(pg, 'carteles', 'data-x', 'res', '1280'); await kitSet(pg, 'carteles', 'data-f', 'dur', 2);
  const runPC = async (fmt, label) => { await kitSet(pg, 'carteles', 'data-x', 'fmt', fmt); await pg.bringToFront(); await pg.click('#carteles_exp');
    await pg.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 600000, polling: 300 });
    const r = await pg.evaluate(() => [document.getElementById('mTitle').textContent, document.getElementById('mPath').textContent, document.getElementById('mMsg').textContent]); await pg.click('#mClose');
    C.check(r[0] === 'Guardado ✓' && fs.existsSync(r[1]), `${label}: ${r[0]} ${r[1]} ${r[2]}`); return r[1]; };
  const pr = await runPC('prores', 'ProRes 4444 con alfa'); const ppr = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,profile,pix_fmt,nb_frames', '-of', 'compact', pr]).toString();
  C.check(/codec_name=prores/.test(ppr) && /pix_fmt=yuva444p/.test(ppr) && /4444/.test(ppr) && /pcm_s16le/.test(ppr), 'ffprobe ProRes: ' + ppr.replace(/\s+/g, ' ').trim());
  const wm = await runPC('webm', 'WebM VP9 con alfa'); const pwm = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name:stream_tags=alpha_mode', '-of', 'compact', wm]).toString();
  C.check(/codec_name=vp9/.test(pwm) && /alpha_mode=1/.test(pwm) && /opus/.test(pwm), 'ffprobe WebM: ' + pwm.replace(/\s+/g, ' ').trim());
  const tmpLeft = fs.readdirSync(TMP).filter(f => f.startsWith('choky_')); C.check(tmpLeft.length === 0, 'No quedan temporales de ffmpeg' + (tmpLeft.length ? ': ' + tmpLeft.join(', ') : ''));
  await b2.close(); }
process.exit(C.done('V4.4 (M1 + M2 + M4)'));
