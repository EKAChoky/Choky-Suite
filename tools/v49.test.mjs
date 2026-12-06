// v4.9: EFECTOS EN UN CLIC + 3D. Presets de Premiere comprobados contra los de fábrica; 15 efectos con transparencia (alfa,
// nada cortado, MOV / ProRes / WebM reales); 24 transiciones (tapan el 100 % en el corte, máscara, nombres con el corte, pack real);
// vista previa sobre una imagen; Texto 3D y Logo 3D a 4K (antialias, alfa sin halo negro, nunca cortado, agujeros del logo);
// 3D en elementos (Carteles con grosor, Giro 3D, Alertas, Suscripción); fondo con parallax sin bordes; .html de OBS con three.js.
// Capturas en test-out/qa49/. Uso: npm run build && node tools/v49.test.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { checkPrfpset } from './prfpset-check.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet, probe, openPC, waitModal } from './kit-helpers.mjs';
import { skip } from './proc.mjs';
const FACT = 'reference/premiere/Factory_en_US.prfpset';
const hasFactoryPreset = fs.existsSync(FACT);
const OUT = path.resolve('test-out/v49'), QA = path.resolve('test-out/qa49'), C = checker(); fs.mkdirSync(QA, { recursive: true });
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebSocket/.test(m.text())) C.errors.push('app: ' + m.text()); });
const reDL = async () => { const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); await page.bringToFront(); };
const sheet = async (name, list, w = 300) => { const html = '<body style="margin:0;background:#333;font:12px sans-serif;color:#fff">' + list.map(([n, u]) => `<div style="display:inline-block;margin:2px;vertical-align:top"><img src="${u}" style="width:${w}px;background:repeating-conic-gradient(#555 0 25%,#444 0 50%) 0 0/16px 16px"><br>${n}</div>`).join('') + '</body>';
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1320, height: 900 }); await p2.setContent(html); await sleep(400); await p2.screenshot({ path: path.join(QA, name), fullPage: true }); await p2.close(); await page.bringToFront(); };
try {
  console.log('\n1) Exportación de presets de Premiere (.prfpset)');
  const P = await page.evaluate(() => __prAll()); for (const [k, x] of Object.entries(P)) fs.writeFileSync(path.join(OUT, k + '.prfpset'), x);
  if (hasFactoryPreset) { const F = fs.readFileSync(FACT, 'utf8'); const self = checkPrfpset(F, F); C.check(self.ok && self.presets === 54, `El comprobador acepta el archivo de fábrica de Adobe (${self.presets} presets)`);
    for (const [k, x] of Object.entries(P)) { const r = checkPrfpset(x, F); C.check(r.ok, `${k}.prfpset: misma estructura que los de fábrica (${r.presets} presets, ${r.keyframes} fotogramas clave) ${r.errs.slice(0, 3).join(' | ')}`); }
    const names = checkPrfpset(P.clips, F).names; const want = ['Zoom de golpe 110%', 'Zoom de golpe 120%', 'Zoom de golpe 140%', 'Zoom lento (4 s)', 'Sacudida suave', 'Sacudida fuerte', 'Terremoto', 'Golpe + flash (1 de 2: golpe)', 'Golpe + flash (2 de 2: flash)', 'Rebote de escala', 'Inclinación dramática', 'Entrada con desenfoque de movimiento', 'Salida con desenfoque de movimiento', 'Congelado con zoom'];
    C.check(want.every(n => names.includes(n)), 'Están todos: ' + want.join(', ')); }
  // las curvas son suaves (no lineales): el zoom de golpe hace el 70 % del recorrido en el primer tercio
  const ease = await page.evaluate(() => { const {KIT,kitResolve,KIT_COMMON,DEF}=window.__t49; const x = __prAll().clips, m = /<Name>Zoom de golpe 120%<\/Name>[\s\S]*?<Name>Scale<\/Name>[\s\S]*?<Keyframes>([^<]*)</.exec(x); const k = m[1].split(';').filter(Boolean).map(s => s.split(',')).map(a => [+a[0], +a[1]]);
    const t0 = k[0][0], t1 = k[k.length - 2][0], at = f => k.find(q => q[0] >= t0 + (t1 - t0) * f)[1]; return { n: k.length, third: (at(1 / 3) - 100) / 20 }; });
  C.check(ease.n >= 4 && ease.third > 0.6, `Fotogramas clave con curva suave: ${ease.n} puntos; a un tercio ya va al ${(ease.third * 100).toFixed(0)} % del recorrido`);
  fs.copyFileSync(path.join(OUT, 'test.prfpset'), path.join(QA, 'PRUEBA_importar_primero.prfpset'));

  console.log('\n2) Los 15 efectos con transparencia');
  const fx = await page.evaluate(async () => { const {KIT,kitResolve,KIT_COMMON,DEF}=window.__t49; await document.fonts.load('900 60px "Bangers"'); const out = [], W = 1920, H = 1080, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
    for (const k of FX_KINDS) { const c = kitResolve(Object.assign({ kind: k }, KIT_COMMON, JSON.parse(JSON.stringify(ELEMENTS[k].defaults)), { tema: 'manada', bg: 'alpha' })), D = elDur(c);
      let best = null, aggTr = 0, aggPart = 0; for (const f of [0.15, 0.35, 0.55, 0.85]) { const t = D * f; x.clearRect(0, 0, W, H); elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data; let op = 0, part = 0, tr = 0, edge = 0;
        for (let i = 3; i < d.length; i += 4 * 7) { const a = d[i]; if (a === 0) tr++; else if (a === 255) op++; else part++; }
        for (let X = 0; X < W; X += 3) for (const Y of [0, H - 1]) if (d[(Y * W + X) * 4 + 3] > 30) edge++; for (let Y = 0; Y < H; Y += 3) for (const X of [0, W - 1]) if (d[(Y * W + X) * 4 + 3] > 30) edge++;
        aggTr += tr; aggPart += part; if (!best || op + part > best.op + best.part) best = { k, t, op, part, tr, edge }; }
      best.tr = aggTr; best.part = aggPart;
      const sm = new OffscreenCanvas(384, 216); sm.getContext('2d').drawImage(cv, 0, 0, 384, 216); x.clearRect(0, 0, W, H); elDraw(x, W, H, best.t, c, true); sm.getContext('2d').clearRect(0, 0, 384, 216); sm.getContext('2d').drawImage(cv, 0, 0, 384, 216);
      const b = await sm.convertToBlob(); best.u = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); out.push(best); } return out; });
  const fullScreen = ['fx_sparks', 'fx_flash', 'fx_leak', 'fx_glitch', 'fx_speed', 'fx_vignette', 'fx_rec', 'fx_particles', 'fx_confetti', 'fx_smoke', 'fx_dust', 'fx_focus'];
  for (const r of fx) { const drawn = r.op + r.part; C.check(drawn > 200 && (r.tr > 0 || ['fx_flash', 'fx_vignette', 'fx_focus', 'fx_leak'].includes(r.k)) && r.part > 0, `${r.k}: dibuja (${drawn} muestras), con transparencia (${r.tr} transparentes, ${r.part} semitransparentes)`);
    if (!fullScreen.includes(r.k)) C.check(r.edge === 0, `${r.k}: nada cortado en el borde (${r.edge} píxeles en el borde)`); }
  await sheet('efectos_15.png', fx.map(r => [r.k, r.u]), 300);
  // exportar de verdad: MOV con alfa (navegador), ProRes 4444 y WebM con alfa (programa de PC con ffmpeg)
  await reDL(); await page.click('[data-tab=efectos]'); await sleep(500); await kitKind(page, 'efectos', 'fx_impact'); await kitSet(page, 'efectos', 'data-x', 'res', '1920'); await kitSet(page, 'efectos', 'data-x', 'fps', '60'); await sleep(300);
  const [mov] = await exportBtn(page, DL, '#efectos_exp', C, 'Impacto: MOV con transparencia 1080p 60 fps'); const pm = probe(mov);
  C.check(/qtrle/.test(pm) && /argb/.test(pm) && /width=1920\|height=1080/.test(pm) && /nb_frames=84/.test(pm), `MOV qtrle argb 1920×1080, 1,4 s a 60 fps = 84 fotogramas (${pm.slice(0, 120)})`);
  { const { b2, pg } = await openPC(path.join(OUT, 'pc'), 'pc', C); await pg.click('[data-tab=efectos]'); await sleep(500);
    await pg.click('[data-page="efectos"] [data-kind="fx_glitch"]'); await sleep(300);
    const setX = (k, v) => pg.evaluate((k, v) => { const e = document.querySelector(`[data-page="efectos"] [data-x="${k}"]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, k, v);
    await setX('res', '1920'); await setX('fps', '60');
    for (const f of ['prores', 'webm']) { await setX('fmt', f); await sleep(300); const w = await waitModal(pg, '#efectos_exp'); const p = w[0] === 'Guardado ✓' ? probe(w[1]) : w.join(' ');
      C.check(w[0] === 'Guardado ✓' && (f === 'prores' ? /prores/.test(p) && /yuva444/.test(p) : /vp9/.test(p)), `Glitch en ${f === 'prores' ? 'ProRes 4444 con alfa' : 'WebM VP9 con alfa'}: ${p.slice(0, 110)}`); }
    await b2.close(); }
  await page.bringToFront();

  console.log('\n3) Transiciones: 24, tapan el 100 % en el corte, máscara y pack');
  const tr = await page.evaluate(() => { const {KIT,kitResolve,KIT_COMMON,DEF}=window.__t49; const K = KIT.efectos, list = __fx.packCfg(K), W = 480, H = 270, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); const cov = () => { const d = x.getImageData(0, 0, W, H).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 250) n++; return n / (W * H); };
    return list.map((c, i) => { const D = elDur(c), cut = stgCut(c), f = t => { x.clearRect(0, 0, W, H); elDraw(x, W, H, t, c, true); return cov(); };
      const m = o => { x.clearRect(0, 0, W, H); elDraw(x, W, H, D, Object.assign({}, c, { stgOut: 'matte' }), true); const d = x.getImageData(0, 0, W, H).data; let w = 0; for (let j = 0; j < d.length; j += 4) if (d[j] > 250) w++; return w / (W * H); };
      return { n: __fx.pack[i][0], forma: c.forma, start: f(0.001), cut: f(cut), end: f(D - 0.001), matteEnd: m() }; }); });
  C.check(tr.length >= 20, `Pack de ${tr.length} transiciones (incluye tu PNG si lo tienes en Stingers)`);
  const bad = tr.filter(r => r.forma !== 'png' && !(r.cut > 0.995 && r.start < 0.02 && r.end < 0.02 && r.matteEnd > 0.99));
  C.check(!bad.length, `Todas tapan la pantalla entera en el corte y la destapan al final; la máscara termina en blanco ${bad.map(b => `${b.n} (${b.start.toFixed(2)}/${b.cut.toFixed(3)}/${b.end.toFixed(2)}/${b.matteEnd.toFixed(2)})`).join(', ')}`);
  const tshots = await page.evaluate(async () => { const {KIT,kitResolve,KIT_COMMON,DEF}=window.__t49; const list = __fx.packCfg(KIT.efectos), out = []; for (let i = 0; i < list.length; i++) { const c = list[i], cv = new OffscreenCanvas(320, 180), x = cv.getContext('2d'); elDraw(x, 320, 180, stgCut(c) * 0.5, c, true); const b = await cv.convertToBlob(); out.push([__fx.pack[i][0], await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); })]); } return out; });
  await sheet('transiciones_24.png', tshots, 210);
  // pack real a 720p 30 fps (MOV + máscara de cada una, LEEME y hoja)
  await reDL(); await kitSet(page, 'efectos', 'data-x', 'res', '1280'); await kitSet(page, 'efectos', 'data-x', 'fps', '30'); await kitSet(page, 'efectos', 'data-x', 'fmt', 'mov'); await sleep(300);
  const bi = await page.$$eval('[data-page="efectos"] [data-extra]', bs => bs.findIndex(b => /Pack de 24/.test(b.textContent)));
  const before = new Set(fs.readdirSync(DL)); await page.click(`[data-page="efectos"] [data-extra="${bi}"]`);
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 1800000, polling: 500 });
  const pt = await page.$eval('#mTitle', e => e.textContent); await page.click('#mClose'); await sleep(2500); const files = fs.readdirSync(DL).filter(f => !before.has(f) && !f.endsWith('.crdownload'));
  const movs = files.filter(f => /^\d\d_.*_corte\d+ms_f\d+_1280x720_30fps\.mov$/.test(f)), masks = files.filter(f => /_mascara\.mp4$/.test(f));
  C.check(pt === 'Guardado ✓' && movs.length >= 23 && masks.length === movs.length && files.includes('LEEME.txt') && files.includes('00_Vista_del_pack.png'), `Pack completo: ${movs.length} clips con alfa + ${masks.length} máscaras + LEEME + hoja (${files.length} archivos)`);
  if (movs[0]) { const p = probe(path.join(DL, movs[0])); C.check(/qtrle/.test(p) && /argb/.test(p), 'Cada clip: MOV con alfa · ' + movs[0]); }
  if (files.includes('00_Vista_del_pack.png')) fs.copyFileSync(path.join(DL, '00_Vista_del_pack.png'), path.join(QA, 'pack_vista.png'));
  for (const f of files) fs.rmSync(path.join(DL, f), { force: true });

  console.log('\n4) Vista previa sobre una imagen de ejemplo');
  await kitKind(page, 'efectos', 'fx_sparks'); await page.evaluate(() => __fx.sample()); await sleep(700);
  const bgok = await page.evaluate(() => /url\("data:image/.test(document.getElementById('cv').style.background)); C.check(bgok, 'La vista previa de Efectos se ve sobre la imagen de ejemplo (y el video sale con transparencia)');
  await page.screenshot({ path: path.join(QA, 'vista_previa_sobre_imagen.png') });
  await page.click('[data-tab=qr]'); await sleep(700); C.check(await page.evaluate(() => !document.getElementById('cv').style.background), 'Las demás pestañas no se ven afectadas por ese fondo'); await page.click('[data-tab=efectos]'); await sleep(400);

  console.log('\n5) Texto 3D y Logo 3D a 4K (three.js)');
  const t3 = await page.evaluate(async () => { const {KIT,kitResolve,KIT_COMMON,DEF}=window.__t49; await document.fonts.load('900 60px "Rajdhani"'); const W = 3840, H = 2160, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }), res = {};
    const logo = new OffscreenCanvas(600, 600), lx = logo.getContext('2d'); lx.fillStyle = '#fff'; lx.beginPath(); lx.arc(300, 300, 280, 0, Math.PI * 2); lx.moveTo(440, 300); lx.arc(300, 300, 140, 0, Math.PI * 2, true); lx.fill('evenodd'); const lb = await logo.convertToBlob(); const u = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(lb); });
    const im = new Image(); im.src = u; await im.decode(); ASSET_IMGS.__logoTest = im;
    const cases = [['texto3d', { mat: 'metal', mov3d: 'giro', sombras: false }], ['texto3d', { mat: 'neon', mov3d: 'orbita', sombras: false }], ['texto3d', { mat: 'cromo', mov3d: 'acerca', sombras: false }], ['texto3d', { mat: 'vidrio', mov3d: 'quieto', sombras: false }], ['texto3d', { mat: 'plastico', mov3d: 'giro' }], ['logo3d', { img_logo3d: '__logoTest', mov3d: 'quieto', sombras: false }]];
    const shots = [];
    for (const [k, o] of cases) { const c = kitResolve(Object.assign({ kind: k }, KIT_COMMON, JSON.parse(JSON.stringify(ELEMENTS[k].defaults)), o, { bg: 'alpha', tema: 'manada' })), D = elDur(c); let edge = 0, part = 0, op = 0, dark = 0, opLum = 0, partLum = 0, minVis = 1e9;
      for (const f of [0.2, 0.45, 0.7, 0.92]) { x.clearRect(0, 0, W, H); elDraw(x, W, H, D * f, c, true); const d = x.getImageData(0, 0, W, H).data; let vis = 0;
        for (let i = 0; i < d.length; i += 4 * 3) { const a = d[i + 3]; if (!a) continue; vis++; const l = (d[i] + d[i + 1] + d[i + 2]) / 3 * 255 / a; if (a === 255) { op++; opLum += l; } else { part++; partLum += l; } }
        for (let X = 0; X < W; X += 4) for (const Y of [0, H - 1]) if (d[(Y * W + X) * 4 + 3] > 20) edge++; for (let Y = 0; Y < H; Y += 4) for (const X of [0, W - 1]) if (d[(Y * W + X) * 4 + 3] > 20) edge++; minVis = Math.min(minVis, vis); }
      if (k === 'logo3d') { x.clearRect(0, 0, W, H); elDraw(x, W, H, D * 0.45, c, true); res.hole = x.getImageData(W / 2 - 4, H / 2 - 4, 8, 8).data.filter((v, i) => i % 4 === 3).reduce((a, b) => a + b, 0) / 64; }
      const sm = new OffscreenCanvas(480, 270); sm.getContext('2d').drawImage(cv, 0, 0, 480, 270); const b = await sm.convertToBlob(); shots.push([k + ' · ' + (o.mat || '') + ' · ' + o.mov3d, await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); })]);
      res[k + '_' + (o.mat || 'logo')] = { edge, op, part, minVis, opLum: opLum / Math.max(1, op), partLum: partLum / Math.max(1, part) }; }
    res.shots = shots; res.ok = !!window.__t3ok; res.err = T3.err; return res; });
  for (const [k, r] of Object.entries(t3)) if (r && typeof r === 'object' && 'edge' in r) {
    C.check(r.minVis > 2000 && r.edge === 0, `${k}: se ve en todos los instantes (${r.minVis}+ muestras) y nunca toca el borde a 4K`);
    C.check(r.part > 100 && (k.endsWith('plastico') || r.partLum > r.opLum * 0.45), `${k}: bordes suaves (antialias: ${r.part} semitransparentes) sin halo oscuro (luz del borde ${r.partLum.toFixed(0)} / interior ${r.opLum.toFixed(0)})`); }
  C.check(t3.hole !== undefined && t3.hole < 5, `Logo 3D: el agujero del logo queda transparente (alfa ${t3.hole && t3.hole.toFixed(1)})`);
  await sheet('texto3d_4k.png', t3.shots, 420);
  // .html de OBS con three.js dentro
  await reDL(); await kitKind(page, 'efectos', 'texto3d'); await sleep(500); const [t3html] = await exportBtn(page, DL, '#efectos_obs', C, 'Texto 3D: .html para OBS');
  { const src = fs.readFileSync(t3html, 'utf8'); const ob = await browser.newPage(); const er = []; ob.on('pageerror', e => er.push(e.message)); await ob.setViewport({ width: 1280, height: 720 }); await ob.goto(fileUrl(t3html) + '#test'); await sleep(4000);
    const ok = await ob.evaluate(() => [typeof THREE, !!window.__t3ok]); C.check(/three\.js r170/.test(src) && ok[0] === 'object' && !er.length, `El .html lleva three.js (${(src.length / 1048576).toFixed(1)} MB) y funciona sin internet ${er.join(' | ')}`); await ob.close(); await page.bringToFront(); }

  console.log('\n6) 3D en los elementos de siempre y fondo con parallax');
  const d3 = await page.evaluate(async () => { const {KIT,kitResolve,KIT_COMMON,DEF}=window.__t49; const W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }), dif = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 16) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]); return s / (a.length / 16); };
    const shot = (c, t) => { x.clearRect(0, 0, W, H); elDraw(x, W, H, t, c, true); return x.getImageData(0, 0, W, H).data.slice(); }, res = {}, shots = [];
    const cart = kitResolve(Object.assign({ kind: 'cartel_consejo' }, KIT_COMMON, JSON.parse(JSON.stringify(ELEMENTS.cartel_consejo.defaults)), { bg: 'alpha', tema: 'vice' }));
    const flat = shot(cart, 2), tilt = shot(Object.assign({}, cart, { d3: 'tilt' }), 2), persp = shot(Object.assign({}, cart, { d3: 'persp' }), 2);
    res.cartel = [dif(flat, tilt), dif(flat, persp), tilt.filter((v, i) => i % 4 === 3 && v > 20).length];
    const sm = async (n) => { const s = new OffscreenCanvas(320, 180); s.getContext('2d').drawImage(cv, 0, 0, 320, 180); const b = await s.convertToBlob(); shots.push([n, await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); })]); };
    shot(Object.assign({}, cart, { d3: 'tilt' }), 2); await sm('Cartel · inclinación con grosor'); shot(Object.assign({}, cart, { d3: 'persp' }), 2); await sm('Cartel · perspectiva');
    const anim = Object.assign({}, cart, { aIn: 'flip', aLen: 0.8 }); shot(anim, 0.35); await sm('Giro 3D de la biblioteca (entrando)');
    const al = alertFlat(Object.assign({}, ALERT_DEF, { d3: 'flip' }), { kind: 'follow', user: 'Pepito', platform: 'tw' }); const a1 = shot(al, 0.2), a2 = shot(Object.assign({}, al, { d3: 'none' }), 0.2); res.alert = dif(a1, a2); await sm('Alerta · gira en 3D');
    const sb = Object.assign({}, DEF, { kind: 'sub', d3: 'flip', tema: 'none' }); const s1 = shot(sb, 0.3), s2 = shot(Object.assign({}, sb, { d3: 'none' }), 0.3); res.sub = dif(s1, s2); shot(sb, 0.3); await sm('Suscripción · gira en 3D');
    const cr = kitResolve(Object.assign({ kind: 'creditos' }, KIT_COMMON, JSON.parse(JSON.stringify(ELEMENTS.creditos.defaults)), { bg: 'alpha', d3: 'persp' })); shot(cr, 6); await sm('Créditos · perspectiva');
    // parallax: la pantalla siempre llena (sin bordes vacíos) en todo el bucle y con las 3 cámaras
    let minCov = 1; for (const mv of ['lado', 'acerca', 'circulo']) { const p = kitResolve(Object.assign({ kind: 'parallax' }, KIT_COMMON, JSON.parse(JSON.stringify(ELEMENTS.parallax.defaults)), { px_mov: mv, px_vel: 250, bg: 'alpha' }));
      for (let t = 0; t < 12; t += 0.75) { const d = shot(p, t); let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] === 255) n++; minCov = Math.min(minCov, n / (W * H)); } shot(p, 3); await sm('Parallax · ' + mv); }
    const p0 = kitResolve(Object.assign({ kind: 'parallax' }, KIT_COMMON, JSON.parse(JSON.stringify(ELEMENTS.parallax.defaults)), { bg: 'alpha' })); res.loop = dif(shot(p0, 0), shot(p0, 12)); res.move = dif(shot(p0, 0), shot(p0, 3));
    res.minCov = minCov; res.gl = GL3D.ok; res.shots = shots; return res; });
  C.check(d3.gl === true, 'WebGL disponible para el 3D de los elementos');
  C.check(d3.cartel[0] > 2 && d3.cartel[1] > 2 && d3.cartel[2] > 1000, `Carteles con profundidad y con perspectiva cambian de verdad (dif. ${d3.cartel[0].toFixed(1)} y ${d3.cartel[1].toFixed(1)})`);
  C.check(d3.alert > 1 && d3.sub > 1, `Alerta y botón de Suscripción giran en 3D al entrar (dif. ${d3.alert.toFixed(1)} / ${d3.sub.toFixed(1)})`);
  C.check(d3.minCov > 0.999, `Parallax: la pantalla siempre llena, sin bordes vacíos, con las 3 cámaras al 250 % (mínimo ${(d3.minCov * 100).toFixed(2)} %)`);
  C.check(d3.loop < 0.5 && d3.move > 1, `Parallax: bucle sin salto (fin = principio, dif. ${d3.loop.toFixed(2)}) y se mueve (dif. ${d3.move.toFixed(1)})`);
  await sheet('3d_elementos_parallax.png', d3.shots, 320);
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close();
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
// skip() termina el proceso. Solo se llama tras ejecutar los demás checks sin fallos.
if (!C.fails.length && !hasFactoryPreset) {
  skip(`Comparación con Adobe omitida. Falta ${FACT}. En Premiere Pro, abre Efectos > menú del panel > Exportar ajustes preestablecidos, exporta los de fábrica y cópialos a reference/premiere/`);
}
console.log(C.fails.length ? `\nV4.9: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.9: TODO OK'); process.exit(C.fails.length ? 1 : 0);
