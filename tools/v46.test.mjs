// v4.6: FONDO TÚNEL (zoom infinito). 1) bucle perfecto (el fotograma L es idéntico al 0 y el salto final = un paso normal) en muchas
// combinaciones; 2) capturas: 3 formas × 2 temas (+ hoja de contacto); 3) «Relleno para vertical» (hueco 9:16 transparente y al revés);
// 4) el túnel como fondo en todas partes (Escenas, Intros, Pantallas finales, Carteles, Contador, Stingers) y en OBS;
// 5) colores del tema automáticos con cambio a mano; 6) arrastrar el centro en la vista previa; 7) exportaciones reales a 60 fps
// (MOV y MP4 en el navegador; WebM y ProRes con el programa de PC simulado + ffmpeg) con el primer y el último fotograma enlazados.
// Uso: npm run build && node tools/v46.test.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { sleep, fileUrl, checker, probe, durOf, openApp, exportBtn, kitSet, kitKind, openPC, waitModal } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v46'), C = checker();
const ffprobe = f => { try { return execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,pix_fmt,nb_frames,r_frame_rate:stream_tags=alpha_mode:format=duration', '-of', 'compact', f]).toString().replace(/\s+/g, ' ').trim(); } catch (e) { return 'ERROR ' + e.message; } };
const frame = (f, n, webm) => execFileSync('ffmpeg', ['-v', 'error', ...(webm ? ['-c:v', 'libvpx-vp9'] : []), '-i', f, '-vf', `select=eq(n\\,${n})`, '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });
const fdiff = (a, b) => { let s = 0, n = 0; for (let i = 0; i < Math.min(a.length, b.length); i += 4 * 7) { s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n++; } return s / n; };
// en un video de bucle: salto del último fotograma al primero vs. un paso normal (y nº de fotogramas)
const countFrames = f => { try { return +execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', f]).toString().trim(); } catch (e) { return 0; } };
function loopSeam(f, webm) { const p = ffprobe(f), N = +((/nb_frames=(\d+)/.exec(p) || [])[1] || 0) || countFrames(f); if (!N) return { p, N };   // el WebM no guarda el total
  const a = frame(f, N - 1, webm), b = frame(f, 0, webm), c = frame(f, 1, webm), d = frame(f, N - 2, webm); return { p, N, seam: fdiff(a, b), step: (fdiff(b, c) + fdiff(d, a)) / 2 }; }
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
try {
  // ---------- 1) bucle perfecto ----------
  console.log('\n1) Bucle perfecto');
  const seam = await page.evaluate(() => { const W = 480, H = 270, o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true }), out = [];
    const grab = (c, t, L) => { tnDraw(x, W, H, t, c, L); return x.getImageData(0, 0, W, H).data; }, diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length / 4); };
    const combos = [{}, { tn_pulso: true, tn_bpm: 128 }, { tn_dir: 'in', tn_giro: -20 }, { tn_espiral: 14, tn_ncol: 3 }, { tn_estilo: 'stroke', tn_grosor: 40, tn_ncol: 4 }, { tn_grano: 60, tn_vel: 1.7 }, { tn_cx: -30, tn_cy: 120, tn_grosor: 60 }, { tn_pulso: true, tn_pmodo: 'ms', tn_ms: 370, tn_giro: 3 }];
    for (const forma of TN_FORMAS.map(f => f[0]).filter(f => f !== 'png')) for (const [ci, cb] of combos.entries()) for (const L of [8, 5]) { if ((ci + L) % 2 && forma !== 'star') continue;
      const c = Object.assign({ tema: ci % 2 ? 'manada' : 'vice', tn_forma: forma }, cb), dt = 1 / 60, a = grab(c, 0, L), b = grab(c, L, L), last = grab(c, L - dt, L), nx = grab(c, dt, L);
      let stepMax = diff(a, nx); for (const t0 of [2 * dt, 3 * dt, L / 2]) stepMax = Math.max(stepMax, diff(grab(c, t0, L), grab(c, t0 + dt, L)));   // el grano cambia 24 veces por segundo
      let same = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) same++;
      out.push({ k: `${forma}/${ci}/${L}s`, ident: same === a.length, seam: diff(last, a), step: stepMax }); }
    return out; });
  const badI = seam.filter(r => !r.ident), badS = seam.filter(r => r.seam > Math.max(1.5, r.step * 2.2));
  C.check(badI.length === 0, `Fotograma L idéntico al 0 (bit a bit) en ${seam.length} combinaciones de forma, pulso, giro, espiral, contorno, grano, centro fuera y bucle de 5/8 s` + (badI.length ? ': FALLAN ' + badI.map(r => r.k).join(', ') : ''));
  C.check(badS.length === 0, 'El salto del último al primero es como un paso normal: ' + (badS.length ? 'FALLAN ' + badS.map(r => `${r.k} ${r.seam.toFixed(2)} vs ${r.step.toFixed(2)}`).join(', ') : seam.slice(0, 4).map(r => `${r.k} ${r.seam.toFixed(2)}≈${r.step.toFixed(2)}`).join(' · ') + '…'));
  const moving = seam.filter(r => r.step < 0.05); C.check(moving.length === 0, 'Siempre se mueve (ningún bucle quieto)' + (moving.length ? ': ' + moving.map(r => r.k).join(', ') : ''));
  // ---------- 2) capturas: 3 formas × 2 temas ----------
  console.log('\n2) Capturas');
  const sheet = await page.evaluate(async () => { const W = 640, H = 360, sh = new OffscreenCanvas(W * 3, H * 2 + 40), sx = sh.getContext('2d'), info = [];
    sx.fillStyle = '#111'; sx.fillRect(0, 0, sh.width, sh.height);
    [['star', 'vice'], ['heart', 'vice'], ['hex', 'vice'], ['star', 'manada'], ['heart', 'manada'], ['hex', 'manada']].forEach(([f, tema], i) => { const o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true });
      const c = { tn_forma: f, tema, tn_espiral: i === 2 ? 10 : 0, tn_pulso: i === 4 }; tnDraw(x, W, H, 1.3, c, 8); sx.drawImage(o, (i % 3) * W, Math.floor(i / 3) * H);
      const d = x.getImageData(0, 0, W, H).data, cols = new Set(); for (let j = 0; j < d.length; j += 4 * 97) cols.add((d[j] >> 4) + ',' + (d[j + 1] >> 4) + ',' + (d[j + 2] >> 4)); info.push({ f, tema, colors: cols.size, cols: tnColsOf(c).cols }); });
    sx.fillStyle = '#fff'; sx.font = '600 22px Inter, sans-serif'; sx.fillText('Fondo túnel v4.6 · arriba Vice City, abajo La Manada · estrella, corazón, hexágono (espiral)', 12, H * 2 + 28);
    const b = await sh.convertToBlob({ type: 'image/png' }), r = new FileReader(); return { info, url: await new Promise(ok => { r.onload = () => ok(r.result); r.readAsDataURL(b); }) }; });
  fs.writeFileSync(path.join(OUT, 'tunel_3formas_2temas.png'), Buffer.from(sheet.url.split(',')[1], 'base64'));
  C.check(sheet.info.every(i => i.colors > 25) && sheet.info[0].cols.join() !== sheet.info[3].cols.join(), 'Capturas 3 formas × 2 temas (test-out/v46/tunel_3formas_2temas.png), con los colores de cada tema: ' + sheet.info.map(i => `${i.f}/${i.tema} ${i.cols.join('+')}`).join(' · '));
  // nitidez en 4K: bordes duros (no está escalado desde algo pequeño)
  const k4 = await page.evaluate(() => { const W = 3840, H = 2160, o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true }); const t0 = performance.now(); tnDraw(x, W, H, 2, { tn_forma: 'star', tema: 'vice', tn_degr: false, tn_brillo: 0, tn_prof: 0, tn_vin: 0 }, 8); const ms = performance.now() - t0;
    const d = x.getImageData(0, H / 2, W, 1).data; let sharp = 0; for (let i = 4; i < d.length; i += 4) { const j = Math.abs(d[i] - d[i - 4]) + Math.abs(d[i + 1] - d[i - 3]) + Math.abs(d[i + 2] - d[i - 2]); if (j > 200) sharp++; } return { ms, sharp }; });
  C.check(k4.sharp >= 6, `4K nítido: ${k4.sharp} saltos de color de 1 px en una línea de 3840 px · ${k4.ms.toFixed(0)} ms por fotograma`);
  // ---------- 3) Relleno para vertical ----------
  console.log('\n3) Relleno para vertical');
  const hole = await page.evaluate(() => { const res = []; for (const [hueco, W, H] of [['v', 1920, 1080], ['h', 1080, 1920]]) { const o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true });
      const c = __kitResolve(Object.assign({ kind: 'tunelv', bg: 'alpha' }, TN_DEF, ELEMENTS.tunelv.defaults, { hueco, tema: 'vice' })); ELEMENTS.tunelv.upgrade(c); elDraw(x, W, H, 1, c, true);
      const d = x.getImageData(0, 0, W, H).data, b = tnHole(W, H, c), A = (px, py) => d[(Math.round(py) * W + Math.round(px)) * 4 + 3];
      let inside = 0, ni = 0, outside = 0, no = 0; for (let y = 0; y < H; y += 9) for (let px = 0; px < W; px += 9) { const inn = px > b.x + 4 && px < b.x + b.w - 4 && y > b.y + 4 && y < b.y + b.h - 4, far = px < b.x - 60 || px > b.x + b.w + 60 || y < b.y - 60 || y > b.y + b.h + 60; if (inn) { ni++; if (A(px, y) === 0) inside++; } else if (far) { no++; if (A(px, y) === 255) outside++; } }
      res.push({ hueco, W, H, aspect: c.aspect, ratio: +(b.w / b.h).toFixed(4), inside: inside / ni, outside: no ? outside / no : 1 }); } return res; });
  C.check(hole[0].aspect === '16:9' && Math.abs(hole[0].ratio - 9 / 16) < 0.002 && hole[0].inside === 1 && hole[0].outside === 1, `16:9 con hueco 9:16: hueco ${(hole[0].inside * 100).toFixed(1)} % transparente, túnel ${(hole[0].outside * 100).toFixed(1)} % opaco, proporción ${hole[0].ratio}`);
  C.check(hole[1].aspect === '9:16' && Math.abs(hole[1].ratio - 16 / 9) < 0.004 && hole[1].inside === 1 && hole[1].outside === 1, `Short 9:16 con hueco 16:9: hueco ${(hole[1].inside * 100).toFixed(1)} % transparente, túnel ${(hole[1].outside * 100).toFixed(1)} % opaco, proporción ${hole[1].ratio}`);
  await page.click('[data-tab=intros]'); await sleep(400); await kitKind(page, 'intros', 'tunelv'); await kitSet(page, 'intros', 'data-f', 'hueco', 'h'); await sleep(300);
  const pv = await page.evaluate(() => ({ w: document.getElementById('cv').width, h: document.getElementById('cv').height, tn: !document.getElementById('intros_tnset').hidden }));
  C.check(pv.h > pv.w && pv.tn, `Al elegir «Short» el lienzo pasa a vertical (${pv.w}×${pv.h}) y se ve el panel «Fondo túnel»`);
  await page.screenshot({ path: path.join(OUT, 'ui_relleno_short.png') }); await kitSet(page, 'intros', 'data-f', 'hueco', 'v');
  // ---------- 4) en todas partes ----------
  console.log('\n4) Fondo túnel en todas partes');
  const every = await page.evaluate(() => { const W = 480, H = 270, o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true }), r = {};
    const opaque = () => { const d = x.getImageData(0, 0, W, H).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 13) if (d[i] === 255) n++; return n / Math.ceil(d.length / 52); };
    const sig = () => { const d = x.getImageData(0, 0, W, H).data; let s = 0; for (let i = 0; i < d.length; i += 4 * 11) s = (s * 31 + d[i] + 3 * d[i + 1]) >>> 0; return s; };
    for (const [tab, kind] of [['carteles', null], ['contador', 'contador'], ['finales', 'gracias'], ['intros', 'intro'], ['qr', 'qr']]) { const K = window.__kit.KIT[tab], k = kind || K.state().kind;
      const c = __kitResolve(Object.assign({ aspect: '16:9' }, K.cfg(k), { bg: 'tunnel', bgMode: 'none' })); elDraw(x, W, H, 1.2, c, false); const a = opaque(), s1 = sig(); elDraw(x, W, H, 1.2, Object.assign({}, c, { bg: 'alpha' }), true); r[tab] = { op: a, alpha: opaque(), diff: s1 !== sig() }; }
    // Intros y Pantallas finales: fondo «Túnel animado» propio
    for (const k of ['intro', 'endscreen', 'empezando']) { const K = window.__kit.KIT[ELEMENTS[k].tab], c = __kitResolve(Object.assign({ aspect: '16:9' }, K.cfg(k), { bg: 'alpha', bgMode: 'tunnel' })); elDraw(x, W, H, 1, c, true); const a = opaque(), s1 = sig(); elDraw(x, W, H, 1, Object.assign({}, c, { bgMode: 'theme' }), true); r[k] = { op: a, diff: s1 !== sig() }; }
    // Escenas: tipo de fondo «Túnel»
    const S = { W, H, tema: 'vice', loopL: 8, bg: { type: 'tunnel', tn_forma: 'heart' }, layers: [] }; x.clearRect(0, 0, W, H); scBackdrop(x, W, H, S, 1, { loopL: 8 }); r.escenas = { op: opaque() };
    const S2 = { W, H, tema: 'vice', loopL: 8, bg: { type: 'tunnel', tn_forma: 'heart' }, layers: [] }; x.clearRect(0, 0, W, H); scBackdrop(x, W, H, S2, 0, { loopL: 8 }); const s0 = sig(); x.clearRect(0, 0, W, H); scBackdrop(x, W, H, S2, 8, { loopL: 8 }); r.escenasLoop = s0 === sig();
    // Stingers: relleno «Túnel animado»
    const K = window.__kit.KIT.stingers, cs = __kitResolve(Object.assign({ aspect: '16:9' }, K.cfg('stg'), { bg: 'alpha', relleno: 'tunel', stgOut: 'classic' })); const D = elDur(cs);
    elDraw(x, W, H, stgCut(cs), cs, true); const st1 = sig(), so = opaque(); elDraw(x, W, H, stgCut(cs), Object.assign({}, cs, { relleno: 'tema' }), true); r.stingers = { op: so, diff: st1 !== sig() };
    return r; });
  for (const t of ['carteles', 'contador', 'finales', 'intros', 'qr']) C.check(every[t].op === 1 && every[t].alpha < 1 && every[t].diff, `${t}: Exportar → Fondo «Túnel animado» (${(every[t].op * 100).toFixed(0)} % opaco; transparente sin él ${(every[t].alpha * 100).toFixed(0)} %)`);
  for (const k of ['intro', 'endscreen', 'empezando']) C.check(every[k].op === 1 && every[k].diff, `${k}: Fondo «Túnel animado» propio (opaco y distinto del del tema)`);
  C.check(every.escenas.op === 1 && every.escenasLoop, 'Escenas: tipo de fondo «Túnel animado» (opaco y en bucle con el loop de la escena)');
  C.check(every.stingers.op === 1 && every.stingers.diff, 'Stingers: relleno «Túnel animado» (tapa todo en el corte y es distinto del relleno del tema)');
  // UI: opción en el desplegable Fondo de cada pestaña y en el editor de Escenas
  const ui = await page.evaluate(async () => { const r = {}; for (const tab of ['carteles', 'contador', 'intros', 'finales']) r[tab] = !!document.querySelector(`[data-page="${tab}"] [data-x="bg"] option[value="tunnel"]`);
    r.stgOpt = !document.querySelector('[data-page="stingers"] [data-x="bg"] option[value="tunnel"]') && !!ELEMENTS.stg.fields.find(f => f.k === 'relleno').opts.find(o => o[0] === 'tunel');
    r.sceneSel = SCENE_BG.opts.some(o => o[0] === 'tunnel'); return r; });
  C.check(Object.values(ui).every(Boolean), 'Opción «Túnel animado» en Fondo (Carteles, Contador, Intros, Pantallas finales), en el relleno de Stingers, en el Fondo de Intros/Finales y en Escenas: ' + JSON.stringify(ui));
  // Escenas: el formulario muestra los ajustes y arrastrar en el lienzo mueve el centro
  await page.click('.tab[data-tab="escenas"]'); await sleep(600);
  const scForm = await page.evaluate(async () => { const s = [...document.querySelectorAll('#scBg select')].find(x => [...x.options].some(o => o.value === 'tunnel')); if (!s) return { opt: false }; s.value = 'tunnel'; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 400));
    const h = document.getElementById('scBg').innerHTML; return { opt: true, forma: h.includes('data-k="tn_forma"'), tcol: (h.match(/\(del tema\)/g) || []).length, cx: h.includes('data-k="tn_cx"') }; });
  const scr = await page.$eval('#scCv', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }).catch(() => null);
  let scDrag = null; if (scr) { await page.mouse.move(scr[0] + scr[2] * 0.5, scr[1] + scr[3] * 0.5); await page.mouse.down(); await page.mouse.move(scr[0] + scr[2] * 0.12, scr[1] + scr[3] * 0.85, { steps: 6 }); await page.mouse.up(); await sleep(300); scDrag = await page.evaluate(() => ['tn_cx', 'tn_cy'].map(k => +document.querySelector(`#scBg [data-sc="bg"][data-k="${k}"]`).value)); }
  C.check(scForm.opt && scForm.forma && scForm.tcol >= 3 && scForm.cx && scDrag && scDrag[0] < 30 && scDrag[1] > 65, `Escenas: ajustes del túnel en el panel Fondo (${scForm.tcol} colores «del tema») y arrastrar el lienzo mueve el centro → ${JSON.stringify(scDrag)}`);
  // ---------- 5) colores del tema ----------
  console.log('\n5) Colores');
  await page.click('.tab[data-tab="intros"]'); await sleep(400); await kitKind(page, 'intros', 'tunel'); await sleep(300);
  const col = async () => page.evaluate(() => [...document.querySelectorAll('[data-page="intros"] .tcol input[type=color]')].map(i => i.dataset.f + '=' + i.value));
  const c1 = await col(); await page.click('[data-page="intros"] [data-t="manada"]'); await sleep(300); const c2 = await col();
  await kitSet(page, 'intros', 'data-f', 'tn_c1', '#00ff88'); await sleep(200); await page.click('[data-page="intros"] [data-t="vice"]'); await sleep(300); const c3 = await col();
  const autoTag = await page.evaluate(() => document.querySelector('[data-page="intros"] [data-tcauto="tn_c1"]').textContent);
  await page.click('[data-page="intros"] [data-tcreset="tn_c1"]'); await sleep(300); const c4 = await col();
  C.check(c1.join() !== c2.join() && c3[0] === 'tn_c1=#00ff88' && c3[1] === c1[1] && autoTag === '(elegido)' && c4.join() === c1.join(), `Al cambiar de tema los colores cambian solos (${c1.slice(0, 2).join(' ')} → ${c2.slice(0, 2).join(' ')}); el que eliges a mano se queda (${c3[0]}) y «↺» lo devuelve al del tema`);
  // ---------- 6) arrastrar el centro en la vista previa ----------
  console.log('\n6) Arrastrar el centro');
  const r = await page.$eval('#cv', e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  await page.mouse.move(r[0] + r[2] / 2, r[1] + r[3] / 2); await page.mouse.down(); await page.mouse.move(r[0] + r[2] * 0.95, r[1] + r[3] * 0.05, { steps: 8 }); await page.mouse.move(r[0] + r[2] * 1.2, r[1] - r[3] * 0.1, { steps: 4 }); await page.mouse.up(); await sleep(400);
  const dg = await page.evaluate(() => { const c = window.__kit.KIT.intros.cfg(); return { cx: c.tn_cx, cy: c.tn_cy, slider: document.querySelector('[data-page="intros"] [data-f="tn_cx"]').value, saved: JSON.parse(localStorage.getItem('chokyTab_intros')).cfgs.tunel.tn_cx }; });
  C.check(dg.cx > 110 && dg.cy < 0 && +dg.slider === dg.cx && dg.saved === dg.cx, `Arrastrar en la vista previa saca el centro fuera de la pantalla (X ${dg.cx} %, Y ${dg.cy} %), mueve los deslizadores y se guarda`);
  await page.screenshot({ path: path.join(OUT, 'ui_tunel_centro_fuera.png') });
  await kitSet(page, 'intros', 'data-f', 'tn_cx', 50); await kitSet(page, 'intros', 'data-f', 'tn_cy', 50);
  // ---------- 7) exportaciones (navegador): MOV y MP4 a 60 fps, bucle enlazado ----------
  console.log('\n7) Exportaciones');
  await kitSet(page, 'intros', 'data-f', 'tn_loop', 2); await kitSet(page, 'intros', 'data-x', 'res', '1280'); await kitSet(page, 'intros', 'data-x', 'fps', '60'); await kitSet(page, 'intros', 'data-x', 'bg', 'alpha'); await kitSet(page, 'intros', 'data-x', 'fmt', 'mov');
  await kitSet(page, 'intros', 'data-f', 'tn_pulso', true); await kitSet(page, 'intros', 'data-f', 'tn_giro', 20);
  const [mov] = await exportBtn(page, DL, '#intros_exp', C, 'Fondo túnel MOV');
  const sm = loopSeam(mov); C.check(/Tunel_Estrella_bucle2s_1280x720_60fps_transparente\.mov$/.test(mov) && sm.N === 120 && /qtrle/.test(sm.p) && sm.seam <= sm.step * 1.8 + 0.5, `MOV 60 fps: ${sm.N} fotogramas = 2 s; salto último→primero ${sm.seam?.toFixed(2)} vs. paso normal ${sm.step?.toFixed(2)} · ${path.basename(mov)}`);
  const [mp4] = await exportBtn(page, DL, '[data-page="intros"] [data-extra="0"]', C, 'Fondo túnel MP4');
  const s4 = loopSeam(mp4); C.check(/_fondo\.mp4$/.test(mp4) && /h264/.test(s4.p) && Math.abs(durOf(mp4) - 2) < 0.05 && s4.seam <= s4.step * 1.8 + 1, `MP4 h264 de 2 s: salto ${s4.seam?.toFixed(2)} vs. paso ${s4.step?.toFixed(2)}`);
  fs.rmSync(mov); fs.rmSync(mp4);
  // Contador con fondo túnel → MP4
  await page.click('.tab[data-tab="carteles"]'); await sleep(400); await kitSet(page, 'carteles', 'data-x', 'res', '1280'); await kitSet(page, 'carteles', 'data-x', 'fps', '30'); await kitSet(page, 'carteles', 'data-x', 'bg', 'tunnel'); await sleep(300);
  const cart = await page.evaluate(() => ({ btn: document.getElementById('carteles_exp').textContent, panel: !document.getElementById('carteles_tnset').hidden }));
  C.check(/túnel/.test(cart.btn) && cart.panel, `Carteles con Fondo «Túnel animado»: botón «${cart.btn}» y panel «Fondo túnel» a la vista`);
  // OBS: el túnel en bucle (Siempre visible) se mueve
  await page.click('.tab[data-tab="intros"]'); await sleep(400); await kitSet(page, 'intros', 'data-x', 'persist', true);
  const [obs] = await exportBtn(page, DL, '#intros_obs', C, 'OBS Fondo túnel');
  const o = await browser.newPage(); await o.setViewport({ width: 1280, height: 720 }); o.on('pageerror', e => C.errors.push('obs: ' + e.message)); await o.goto(fileUrl(obs)); await o.bringToFront(); await sleep(1500);
  const s1 = await o.screenshot({ encoding: 'base64' }); await sleep(700); const s2 = await o.screenshot({ path: path.join(OUT, 'obs_tunel.png'), encoding: 'base64' });
  C.check(s1 !== s2 && s2.length > 50000, 'OBS (.html, «Siempre visible»): el túnel se mueve en bucle');
  await o.close();
} finally { await browser.close(); }
// ---------- WebM y ProRes con el programa de PC simulado + ffmpeg ----------
console.log('\n8) WebM y ProRes (programa de PC + ffmpeg)');
const { b2, pg } = await openPC(path.join(OUT, 'pc'), 'pc', C);
try { await pg.click('.tab[data-tab="intros"]'); await sleep(600); await kitKind(pg, 'intros', 'tunel'); await kitSet(pg, 'intros', 'data-f', 'tn_loop', 2); await kitSet(pg, 'intros', 'data-x', 'res', '1920'); await kitSet(pg, 'intros', 'data-x', 'fps', '60');
  for (const [fmt, re, webm] of [['webm', /alfa\.webm$/, true], ['prores', /prores4444\.mov$/, false]]) { await kitSet(pg, 'intros', 'data-x', 'fmt', fmt);
    const w = await waitModal(pg, '#intros_exp'); const s = w[0] === 'Guardado ✓' ? loopSeam(w[1], webm) : {};
    C.check(w[0] === 'Guardado ✓' && re.test(w[1]) && s.N === 120 && s.seam <= s.step * 1.8 + 1, `${fmt}: ${w[0]} ${path.basename(w[1] || '')} · ${s.N} fotogramas a 60 fps · salto ${s.seam?.toFixed(2)} vs. paso ${s.step?.toFixed(2)} · ${(s.p || '').slice(0, 90)}`); }
  await kitKind(pg, 'intros', 'tunelv'); await kitSet(pg, 'intros', 'data-f', 'tn_loop', 2); await kitSet(pg, 'intros', 'data-x', 'fmt', 'webm');
  const w = await waitModal(pg, '#intros_exp'); if (w[0] === 'Guardado ✓') { const f = frame(w[1], 10, true); let tr = 0, n = 0; const Wd = 1920, Hd = 1080;
    for (let y = 200; y < 880; y += 20) for (let x = 760; x < 1160; x += 20) { n++; if (f[(y * Wd + x) * 4 + 3] < 8) tr++; } let op = 0, m = 0; for (let y = 0; y < Hd; y += 20) for (let x = 0; x < 300; x += 20) { m++; if (f[(y * Wd + x) * 4 + 3] > 247) op++; }
    C.check(tr / n > 0.98 && op / m > 0.98, `Relleno para vertical en WebM con alfa: hueco ${(tr / n * 100).toFixed(1)} % transparente, lados ${(op / m * 100).toFixed(1)} % opacos · ${path.basename(w[1])}`); }
  else C.check(false, 'Relleno para vertical WebM: ' + w.join(' '));
} finally { await b2.close(); }
process.exit(C.done('V4.6'));
