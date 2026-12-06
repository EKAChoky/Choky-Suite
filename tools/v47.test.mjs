// v4.7: la MASCOTA REAL (la perrita: cuerpo + pata que saluda + respiración) en todas partes y en los .html de OBS;
// DIRECTO DE 6 HORAS simulado (reloj ×120) en los .html en vivo con el Streamer.bot falso: memoria, nodos y CPU estables;
// COPIA → RESTAURAR en un perfil vacío; EDICIÓN PARA COMPARTIR sin datos personales. Capturas en test-out/qa47/.
// Uso: node build.mjs && node build.mjs --share && node tools/run.mjs tools/v47.test.mjs
import fs from 'fs';
import path from 'path';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet } from './kit-helpers.mjs';
import { SHARE_FORBIDDEN } from './share-subs.mjs';
const OUT = path.resolve('test-out/v47'), QA = path.resolve('test-out/qa47'), C = checker(), PORT = 18097, K = 120;
fs.mkdirSync(QA, { recursive: true });
const sb = await startFakeSB({ port: PORT });
const SBCFG = { host: '127.0.0.1', port: PORT, endpoint: '/', password: '', src: 'auto' };
const { browser, page, DL } = await openApp(OUT, { chokySB: SBCFG });
page.on('pageerror', e => C.errors.push('app: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebSocket/.test(m.text())) C.errors.push('app: ' + m.text()); });
const cvURL = sel => page.$eval(sel, c => c.toDataURL('image/png'));
const sheet = async (name, shots, w = 420) => { const html = '<body style="margin:0;background:#333;font:13px sans-serif;color:#fff">' + shots.map(([n, u]) => `<div style="display:inline-block;margin:3px;vertical-align:top"><img src="${u}" style="width:${w}px;background:repeating-conic-gradient(#555 0 25%,#444 0 50%) 0 0/16px 16px"><br>${n}</div>`).join('') + '</body>';
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1320, height: 900 }); await p2.setContent(html); await sleep(400); await p2.screenshot({ path: path.join(QA, name), fullPage: true }); await p2.close(); await page.bringToFront(); };
const reDL = async () => { const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); };
try {
  console.log('\n1) La perrita es la mascota por defecto, con la pata que saluda');
  const m0 = await page.evaluate(() => ({ src: __mascot.src(), parts: !!mascotParts, w: mascotImg && mascotImg.width, h: mascotImg && mascotImg.height, opts: __mascot.srcs().map(o => o[0]) }));
  C.check(m0.src === 'perrita' && m0.parts && m0.w > 600 && m0.h > 800, `Por defecto: la perrita animada (${m0.w}×${m0.h}, márgenes recortados)`);
  C.check(['perrita', 'perrita_foto', 'dibujada'].every(o => m0.opts.includes(o)), 'Selector: perrita animada, foto original y «Mascota dibujada» (' + m0.opts.join(', ') + ')');
  const mv = await page.evaluate(() => { const W = 700, H = 900, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d'), P = mascotParts;
    const f = t => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); drawMascot(x, W / 2, H, 880, t, 'peek'); return x.getImageData(0, 0, W, H).data.slice(); };
    const diff = (a, b, x0, y0, x1, y1) => { let d = 0, n = 0; for (let y = y0; y < y1; y++) for (let xx = x0; xx < x1; xx++) { const i = (y * W + xx) * 4 + 3; d += Math.abs(a[i] - b[i]); n++; } return d / n; };
    const rest = f(2.4), wave = f(0.5 + 0.55), rest2 = f(2.4 + 3.6), br = f(2.4 + 0.65);
    const s = 880 / P.h, px = W / 2 - P.w * s / 2 + P.px * s, py = H - P.h * s + P.py * s;   // articulación en el lienzo
    return { paw: diff(rest, wave, 0, Math.round(py - 200 * s), Math.round(px + 60 * s), H), head: diff(rest, wave, Math.round(W * 0.45), 0, W, Math.round(H * 0.3)), loop: diff(rest, rest2, 0, 0, W, H), breath: diff(rest, br, 0, 0, W, Math.round(H * 0.2)) }; });
  C.check(mv.paw > 8, `La pata se mueve al saludar (cambio en la zona de la pata ${mv.paw.toFixed(1)})`);
  C.check(mv.head < mv.paw / 3, `La cabeza casi no se mueve mientras saluda (${mv.head.toFixed(1)}): solo la pata y un saltito`);
  C.check(mv.loop < 0.01, `El saludo se repite igual cada 3,6 s (diferencia ${mv.loop.toFixed(3)})`);
  C.check(mv.breath > 0.05, `Respira en reposo (cambio arriba ${mv.breath.toFixed(2)})`);
  // 4K: la foto no se agranda más de su tamaño real en una alerta a 4K (bordes nítidos)
  const k4 = await page.evaluate(() => mascotParts.h);
  C.check(k4 >= 880, `Resolución propia de la perrita: ${k4} px de alto (una alerta a 4K la dibuja a ≤ ~700 px: no se agranda)`);

  console.log('\n2) En todas las pestañas que usan la mascota');
  const shots = [];
  await page.click('[data-tab=ajustes]'); await sleep(700); shots.push(['Ajustes → Mi perfil', await cvURL('#pfMascot')]);
  const tabShot = async (tab, kind, label, setup, wait = 1600) => { await page.click(`[data-tab=${tab}]`); await sleep(400); if (kind) await kitKind(page, tab, kind); if (setup) await setup(); await sleep(wait); shots.push([label, await cvURL('#cv')]); };
  await tabShot('stream', 'saludo', 'Saludo (icono: la perrita)', null, 2200);
  await tabShot('alertas', null, 'Alertas', null, 2600);
  await tabShot('intros', 'intro', 'Intro', null, 2500);
  await tabShot('intros', 'empezando', 'Empezamos pronto', null, 2000);
  await tabShot('finales', 'endscreen', 'Pantalla final', null, 2500);
  await tabShot('stream', 'creditos', 'Créditos (imagen: Mi mascota)', () => kitSet(page, 'stream', 'data-f', 'who', 'mascot'), 2500);
  await tabShot('qr', null, 'QR (centro: Mi mascota)', null, 2500);
  const saludoDef = await page.evaluate(() => ELEMENTS.saludo.defaults.icon); C.check(saludoDef === 'mascot', 'Saludo: el icono por defecto es la mascota (la mano sigue como opción)');
  await page.click('[data-tab=escenas]'); await sleep(600);
  await page.evaluate(() => { const S = __sc.newScene('Mascota', '1920'); S.guides = []; __sc.store().scenes[S.id] = S; __sc.open(S.id); __sc.add('el:sc_mascot'); }); await sleep(1500);
  shots.push(['Escenas: capa «Mi mascota»', await cvURL('#scCv')]);
  // la dibujada sigue en el selector y se puede volver
  await page.click('[data-tab=ajustes]'); await sleep(300); await page.select('#pfMascotSrc', 'dibujada'); await sleep(500);
  const md = await page.evaluate(() => ({ src: __mascot.src(), parts: !!mascotParts, img: !!mascotImg })); shots.push(['Mascota dibujada (sigue disponible)', await cvURL('#pfMascot')]);
  C.check(md.src === 'dibujada' && !md.parts && !md.img, 'Se puede elegir «Mascota dibujada» (sin imagen: la de código)');
  await page.select('#pfMascotSrc', 'perrita_foto'); await sleep(500); shots.push(['La perrita: foto original quieta', await cvURL('#pfMascot')]);
  C.check(await page.evaluate(() => __mascot.src() === 'perrita_foto' && !mascotParts && !!mascotImg), 'Foto original (quieta) de reserva');
  // subir otra mascota: se recortan los márgenes transparentes
  const up = path.join(OUT, 'otra_mascota.png'); fs.writeFileSync(up, Buffer.from(await page.evaluate(async () => { const c = new OffscreenCanvas(600, 600), x = c.getContext('2d'); x.fillStyle = '#FF8800'; x.beginPath(); x.arc(300, 340, 120, 0, 7); x.fill(); const b = await c.convertToBlob({ type: 'image/png' }); return Array.from(new Uint8Array(await b.arrayBuffer())); })));
  const inp = await page.$('#pfMascotFile'); await inp.uploadFile(up); await sleep(1200);
  const mu = await page.evaluate(() => ({ src: __mascot.src(), w: mascotImg && mascotImg.width, h: mascotImg && mascotImg.height, st: document.getElementById('pfStatus').textContent }));
  C.check(mu.src === 'propia' && mu.w <= 245 && mu.h <= 245, `Subir otra mascota: se usa y se recortan los márgenes (600×600 → ${mu.w}×${mu.h}) «${mu.st}»`);
  await page.click('#pfMascotReset'); await sleep(600);
  C.check(await page.evaluate(() => __mascot.src() === 'perrita' && !!mascotParts && !__mascot.profile().mascot), 'Quitar mi imagen: vuelve la perrita animada');
  await sheet('mascota_en_todas_partes.png', shots);

  console.log('\n3) .html de OBS con la perrita (Saludo, Alertas, Escena)');
  await reDL(); await page.click('[data-tab=stream]'); await sleep(300); await kitKind(page, 'stream', 'saludo');
  await kitSet(page, 'stream', 'data-f', 'src', 'both'); await kitSet(page, 'stream', 'data-f', 'cooldown', 0);
  const [salHtml] = await exportBtn(page, DL, '#stream_obs', C, 'Saludo: .html para OBS');
  await page.click('[data-tab=alertas]'); await sleep(400);
  const [alHtml] = await exportBtn(page, DL, '#alObs', C, 'Alertas: .html para OBS');
  await page.click('[data-tab=escenas]'); await sleep(400);
  await page.evaluate(() => { const L = __sc.add('el:sc_alertas'); L.beh = { mode: 'events' }; __sc.all(); }); await sleep(600);
  const [scHtml] = await exportBtn(page, DL, '#scObs', C, 'Escena (mascota + alertas con eventos): .html para OBS');
  for (const [f, lab] of [[salHtml, 'Saludo'], [alHtml, 'Alertas'], [scHtml, 'Escena']]) { const s = fs.readFileSync(f, 'utf8');
    C.check(/"mascotParts":\{"body":"data:image\/png;base64,/.test(s), `${lab}: el .html lleva la perrita por partes (${(s.length / 1048576).toFixed(1)} MB)`); }

  console.log(`\n4) Directo de 6 horas simulado (reloj ×${K}) contra el Streamer.bot falso`);
  const live = async (file, label, kind) => {
    const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); const errs = []; ob.on('pageerror', e => errs.push(e.message));
    await ob.evaluateOnNewDocument(K => { const pn = performance.now.bind(performance), t0 = pn(), dn = Date.now.bind(Date), d0 = dn(), RD = Date;
      performance.now = () => t0 + (pn() - t0) * K; const fake = () => d0 + (dn() - d0) * K;
      window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(fake()); } static now() { return fake(); } };
      const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => raf(() => cb(performance.now())); }, K);
    await ob.goto(fileUrl(file)); await ob.bringToFront(); await sleep(2500);
    const cdp = await ob.createCDPSession(); await cdp.send('Performance.enable');
    const meas = async () => { await cdp.send('HeapProfiler.collectGarbage'); await sleep(300); const h = await cdp.send('Runtime.getHeapUsage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return { heap: h.usedSize / 1048576, nodes: m.Nodes, listeners: m.JSEventListeners, task: m.TaskDuration, ts: m.Timestamp }; };
    const pts = []; const simH = () => (Date.now() - T0) * K / 3600000; const T0 = Date.now(); let i = 0, alerts = 0, hellos = 0;
    const keys = ['follow', 'sub', 'resub', 'bits', 'raid', 'giftbomb', 'ytsub', 'member', 'superchat', 'kickfollow', 'kickgift', 'kicks'];
    const marks = [0.5, 2, 4, 6]; let mi = 0;
    while (mi < marks.length) {
      // cada 50 ms reales = 6 s del directo: un mensaje del chat; cada 10 = 1 min: un evento
      const u = 'Viewer' + (i % 2500); sb.emit('Twitch', 'ChatMessage', { message: { displayName: u, message: i % 3 ? 'hola a todos' : 'jajaja' }, user: { name: u } });
      if (kind === 'saludo' && i % 4 === 0) { sb.custom({ overlay: 'ciri-alertas', type: 'saludo', user: 'Saluda' + i, platform: 'twitch', message: 'holaa', amount: 0 }); hellos++; }
      if (i % 10 === 0) { sb.emit(...SAMPLE[keys[alerts % keys.length]]); alerts++; }
      i++; await sleep(50);
      if (simH() >= marks[mi]) { pts.push(Object.assign({ h: marks[mi] }, await meas())); mi++; } }
    const st = await ob.evaluate(() => (window.__scene ? { t: window.__scene.t, e: window.__scene.errors } : { t: null, e: [] }));
    const a = pts[0], z = pts[pts.length - 1], cpu = (z.task - a.task) / (z.ts - a.ts) * 100;
    console.log(`     ${label}: ` + pts.map(p => `${p.h} h → ${p.heap.toFixed(1)} MB, ${p.nodes} nodos`).join(' · ') + `; ${alerts} eventos, ${i} mensajes${hellos ? ', ' + hellos + ' saludos' : ''}; CPU ${cpu.toFixed(0)} % de un núcleo (con el reloj ×${K})`);
    await ob.screenshot({ path: path.join(QA, `directo6h_${label}.png`), omitBackground: true });
    C.check(z.heap - a.heap < 12 && z.nodes - a.nodes < 200 && !errs.length && !(st.e || []).length, `${label}: 6 h sin fugas (memoria ${a.heap.toFixed(1)} → ${z.heap.toFixed(1)} MB, nodos ${a.nodes} → ${z.nodes}) ${errs.concat(st.e || []).slice(0, 3).join(' | ')}`);
    C.check(cpu < 85, `${label}: CPU razonable aun con el reloj ×${K} (${cpu.toFixed(0)} % de un núcleo)`);
    await ob.close(); await page.bringToFront(); };
  await live(alHtml, 'Alertas', 'alertas');
  await live(salHtml, 'Saludo', 'saludo');
  await live(scHtml, 'Escena', 'escena');

  console.log('\n5) Copia de seguridad → restaurar en un perfil vacío');
  await reDL(); await page.evaluate(() => { __mascot.set('name', 'Restaurado QA'); __mascot.set('mascotSrc', 'perrita_foto'); }); await page.click('[data-tab=ajustes]'); await sleep(300);
  const before = await page.evaluate(() => ({ keys: Object.keys(localStorage).filter(k => !/^chokyAsset_|^chokyTab$|^chokyPvH$|^chokyLIVE_/.test(k)).sort(), scenes: Object.keys(JSON.parse(localStorage.getItem('chokyScenes') || '{"scenes":{}}').scenes).length, name: __mascot.profile().name }));
  const [bk] = await exportBtn(page, DL, '#setBkExport', C, 'Copia de seguridad (.json)');
  await page.evaluate(() => localStorage.clear()); await page.reload(); await sleep(1200);
  C.check(await page.evaluate(() => __mascot.profile().name !== 'Restaurado QA'), 'Perfil vacío (después de borrar todo)');
  await page.click('[data-tab=ajustes]'); await sleep(300); const bi = await page.$('#bkFile'); await bi.uploadFile(bk); await sleep(2000);
  const after = await page.evaluate(() => ({ keys: Object.keys(localStorage).filter(k => !/^chokyAsset_|^chokyTab$|^chokyPvH$|^chokyLIVE_/.test(k)).sort(), scenes: Object.keys(JSON.parse(localStorage.getItem('chokyScenes') || '{"scenes":{}}').scenes).length, name: __mascot.profile().name, src: __mascot.src(), st: document.getElementById('setStatus').textContent }));
  const missing = before.keys.filter(k => !after.keys.includes(k));
  C.check(after.name === 'Restaurado QA' && after.src === 'perrita_foto' && after.scenes === before.scenes && missing.length === 0, `Todo vuelve: perfil, mascota elegida, ${after.scenes} escenas, ${after.keys.length} grupos de datos${missing.length ? ' — FALTAN: ' + missing.join(', ') : ''} «${after.st.slice(0, 80)}»`);

  console.log('\n6) Edición para compartir (sin datos personales)');
  const shareHtml = 'releases/v' + JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion + '/compartir/BotonesSuscripcion-v' + JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion + '-compartir.html';
  if (!fs.existsSync(shareHtml)) C.check(false, 'Falta ' + shareHtml + ' (node build.mjs --share)');
  else { const src = fs.readFileSync(shareHtml, 'utf8');
    C.check(!SHARE_FORBIDDEN.test(src), 'El programa para compartir no lleva alias, rutas, enlaces ni fotos personales');
    const sp = await browser.newPage(); await sp.setViewport({ width: 1300, height: 1000 }); const serr = []; sp.on('pageerror', e => serr.push(e.message));
    await sp.goto(fileUrl(shareHtml)); await sp.evaluate(() => localStorage.clear()); await sp.reload(); await sleep(1200);
    const s0 = await sp.evaluate(() => ({ name: __mascot.profile().name, nets: __mascot.profile().nets.map(n => n.handle).join(' '), src: __mascot.src(), parts: !!mascotParts, b: __mascot.srcs().map(o => o[0]).join(','), title: document.title }));
    C.check(s0.name === 'TuCanal' && /tucanal/.test(s0.nets) && s0.src === 'dibujada' && !s0.parts && !/perrita/.test(s0.b), `Arranca limpio: «${s0.name}», ${s0.nets}, mascota dibujada (opciones: ${s0.b})`);
    const tabs = await sp.$$eval('[data-tab]', b => b.map(x => x.dataset.tab)); const empty = [];
    for (const t of tabs) { await sp.click(`[data-tab=${t}]`); await sleep(t === 'escenas' ? 900 : 600); if (['temas', 'packs', 'ajustes'].includes(t)) continue;
      const n = await sp.evaluate(t => { const c = document.getElementById(t === 'escenas' ? 'scCv' : 'cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 64) if (d[i] > 8) k++; return k; }, t); if (n < 20) empty.push(t); }
    await sp.click('[data-tab=ajustes]'); await sleep(400); await sp.screenshot({ path: path.join(QA, 'compartir_ajustes.png') });
    C.check(!empty.length && !serr.length, `Todas las pestañas dibujan en la edición para compartir ${empty.join(', ')} ${serr.slice(0, 2).join(' | ')}`); await sp.close(); }
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close(); await sb.stop();
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
console.log(C.fails.length ? `\nV4.7: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.7: TODO OK'); process.exit(C.fails.length ? 1 : 0);
