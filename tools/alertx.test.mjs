// v4.3 M6: editor de alertas con diseño propio por evento (mascota, PNG, GIF animado, WebM), movimientos, texto con {name},
// importación de varios archivos y el .html de OBS (horizontal y vertical, #test-follow…) con Streamer.bot simulado.
// Uso: npm run build && node tools/alertx.test.mjs
import { ffx } from './proc.mjs';
import fs from 'fs';
import path from 'path';
import { startFakeSB } from './fake-sb.mjs';
import { execFileSync } from 'child_process';
import { sleep, fileUrl, checker, openApp, exportBtn } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/alertx'), C = checker(), PORT = 18087;
const sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
// GIF animado de 2 fotogramas (rojo / azul), 64×64, LZW "sin comprimir" (borrado antes de cada píxel: códigos de 8 bits)
function gif2() { const W = 64, H = 64, b = [];
  const push = (...a) => a.forEach(x => b.push(x)), w16 = v => push(v & 255, v >> 8);
  push(...Buffer.from('GIF89a')); w16(W); w16(H); push(0xF6, 0, 0);            // tabla global de 128 colores
  for (let i = 0; i < 128; i++) push(i === 1 ? 255 : 0, 0, i === 2 ? 255 : 0);
  push(0x21, 0xFF, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);          // bucle infinito
  for (const col of [1, 2]) { push(0x21, 0xF9, 4, 0, 30, 0, 0, 0); push(0x2C); w16(0); w16(0); w16(W); w16(H); push(0); push(7);
    const data = []; for (let i = 0; i < W * H; i++) data.push(128, col); data.push(129);
    for (let i = 0; i < data.length; i += 255) { const ch = data.slice(i, i + 255); push(ch.length, ...ch); } push(0); }
  push(0x3B); return Buffer.from(b); }
const GIF = path.join(OUT, 'bits_alerta.gif'); fs.writeFileSync(GIF, gif2());
// PNG de prueba (estrella amarilla con transparencia) hecho en la página
const pngB64 = await page.evaluate(async () => { const c = new OffscreenCanvas(300, 300), x = c.getContext('2d'); x.fillStyle = '#FFD54F'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 60 : 140; x.lineTo(150 + Math.cos(a) * r, 150 + Math.sin(a) * r); } x.fill();
  const bl = await c.convertToBlob({ type: 'image/png' }); const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (const v of u) s += String.fromCharCode(v); return btoa(s); });
const PNG = path.join(OUT, 'sub_estrella.png'); fs.writeFileSync(PNG, Buffer.from(pngB64, 'base64'));
await page.click('[data-tab=alertas]'); await sleep(700);
const pv = () => page.evaluate(() => { const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0, h = 0;
  for (let i = 3; i < d.length; i += 16) { if (d[i] > 8) n++; h = (h * 31 + d[i - 3] + d[i - 1] * 7) >>> 0; } return { n, h }; });
const job = () => page.evaluate(() => { const j = __alx.job(); return { kind: j.cfg.kind, motion: (j.cfg._cx || {}).motion, D: elDur(j.cfg) }; });
// 1) follow con la mascota, cae con rebote y texto propio
await page.evaluate(() => { __alx.kind('follow'); __alx.put('follow', { on: true, media: 'mascot', motion: 'drop', tpl: '¡{name} ya es de la manada!', tHold: 3, size: 40 }); __alx.form(); });
await page.click('#alxTest'); await sleep(1600); const a1 = await pv(); await sleep(700); const a2 = await pv(); const j1 = await job();
C.check(j1.kind === 'alertx' && j1.motion === 'drop' && Math.abs(j1.D - 4.1) < 0.01, `Follow usa el diseño propio (${j1.kind}, ${j1.motion}, ${j1.D.toFixed(1)} s)`);
C.check(a1.n > 300 && a1.h !== a2.h, `Vista previa: la mascota y el texto se dibujan (${a1.n}) y se mueven`);
await page.screenshot({ path: path.join(OUT, 'follow-mascota.png') });
// cada movimiento dibuja algo a mitad de la alerta, sin errores
const moves = await page.evaluate(() => ALX_MOTIONS.map(([m]) => { const cv = new OffscreenCanvas(960, 540), x = cv.getContext('2d');
  const c = { kind: 'alertx', bg: 'alpha', _cx: Object.assign({}, ALX_DEF, { on: true, motion: m, media: 'mascot' }), _ev: { kind: 'follow', user: 'Pepito', platform: 'tw' } };
  let n = 0, outN = 0; for (const t of [0.3, 1.5, 3]) { elDraw(x, 960, 540, t, c, true); const d = x.getImageData(0, 0, 960, 540).data; let k = 0; for (let i = 3; i < d.length; i += 32) if (d[i] > 8) k++; if (t === 1.5) n = k; }
  elDraw(x, 960, 540, 5.2, c, true); const d = x.getImageData(0, 0, 960, 540).data; for (let i = 3; i < d.length; i += 32) if (d[i] > 8) outN++; return [m, n, outN]; }));
C.check(moves.every(([, n, o]) => n > 200 && o === 0), 'Los 11 movimientos dibujan en reposo y desaparecen al final: ' + moves.map(([m, n]) => m + ' ' + n).join(', '));
// 2) PNG propio para sub (subida con el botón)
await page.evaluate(() => __alx.kind('sub')); const fi = await page.$('#alxFile'); await fi.uploadFile(PNG); await sleep(1500);
const cxSub = await page.evaluate(() => __alx.get('sub'));
C.check(cxSub.on && cxSub.media === 'file' && cxSub.fileType === 'image' && cxSub.fileName === 'sub_estrella.png', `Sub: PNG subido (${cxSub.fileName}, ${cxSub.fileType})`);
await page.click('#alxTest'); await sleep(1500); const s1 = await pv(); C.check(s1.n > 300, `Vista previa con el PNG (${s1.n})`); await page.screenshot({ path: path.join(OUT, 'sub-png.png') });
// 3) GIF animado para bits: cambia de fotograma
await page.evaluate(() => __alx.kind('bits')); await (await page.$('#alxFile')).uploadFile(GIF); await sleep(1500);
const gif = await page.evaluate(async () => { const cx = __alx.get('bits'); for (let i = 0; i < 40 && !(ALX_GIF[cx.file] && ALX_GIF[cx.file].ready); i++) await new Promise(r => setTimeout(r, 100));
  const g = ALX_GIF[cx.file]; const col = t => { const cv = new OffscreenCanvas(400, 400), x = cv.getContext('2d'); alxMedia(cx).draw(x, 200, 200, 300, t); return [...x.getImageData(200, 200, 1, 1).data]; };
  return { type: cx.fileType, ready: !!(g && g.ready), frames: g ? g.frames.length : 0, a: col(0.1), b: col(0.4) }; });
C.check(gif.type === 'gif' && gif.ready && gif.frames === 2 && gif.a[0] > 200 && gif.b[2] > 200, `GIF animado: ${gif.frames} fotogramas, rojo ${gif.a} → azul ${gif.b}`);
// 4) vídeo WebM para raid (hecho en la página con MediaRecorder)
const WEBM = path.join(OUT, 'raid_video.webm');
ffx(['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=30', '-t', '1.5', '-c:v', 'libvpx', '-b:v', '400k', '-pix_fmt', 'yuva420p', '-auto-alt-ref', '0', WEBM]);
await page.evaluate(() => __alx.kind('raid')); await (await page.$('#alxFile')).uploadFile(WEBM); await sleep(1500);
const vid = await page.evaluate(async () => { const cx = __alx.get('raid'), v = alxVid(cx.file); for (let i = 0; i < 50 && !(v && v.videoWidth); i++) await new Promise(r => setTimeout(r, 100));
  return { ok: cx.fileName === 'raid_video.webm', type: cx.fileType, w: v && v.videoWidth, size: (ALX_SRC[cx.file] || '').length }; });
C.check(vid.ok && vid.type === 'video' && vid.w === 320, `WebM: guardado y se reproduce (${vid.w} px, ${vid.size} bytes)`);
await page.evaluate(() => __alx.kind('raid')); await page.click('#alxTest'); await sleep(1500); const r1 = await pv(); C.check(r1.n > 300, `Vista previa con el vídeo (${r1.n})`);
await page.screenshot({ path: path.join(OUT, 'raid-webm.png') });
// 5) importar varios archivos a la vez (el evento se adivina por el nombre)
const imp = await page.evaluate(async () => { const c = new OffscreenCanvas(64, 64), x = c.getContext('2d'); x.fillStyle = '#0f0'; x.fillRect(0, 0, 64, 64);
  const png = await c.convertToBlob({ type: 'image/png' }); const sr = 48000, n = sr / 4, buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
  const ws = (o, s) => [...s].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0))); ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); ws(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, Math.sin(i / 10) * 8000, true);
  await __alx.import([new File([png], 'Mi alerta GIFT sub.png', { type: 'image/png' }), new File([buf], 'follow_sonido.wav', { type: 'audio/wav' }), new File([png], 'cosa_rara.png', { type: 'image/png' })]);
  return { gift: __alx.get('gift').fileName, followSnd: (__alx.cfg().types.follow || {}).fileName, st: document.getElementById('alxSt').textContent }; });
C.check(imp.gift === 'Mi alerta GIFT sub.png' && imp.followSnd === 'follow_sonido.wav' && /cosa_rara/.test(imp.st), `Importar varios: ${imp.st}`);
// 6) .html de OBS horizontal: #test-follow (mascota), #test-sub (PNG), #test-bits (GIF), #test-raid (vídeo) y un follow real por Streamer.bot
const [html] = await exportBtn(page, DL, '#alObs', C, 'Alertas para OBS con diseños propios');
const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); ob.on('pageerror', e => C.errors.push('obs: ' + e.message));
await ob.goto(fileUrl(html) + '#test-follow&test-sub&test-bits&test-raid'); await ob.bringToFront();
await ob.waitForFunction(() => window.__alerts && window.__alerts.length >= 4 && window.__alerts[3].end, { timeout: 60000, polling: 300 }).catch(() => {});
const al = await ob.evaluate(() => window.__alerts.map(a => ({ k: a.kind, d: a.design, px: a.px })));
C.check(al.length >= 4 && al.slice(0, 4).every(a => a.d === 'alertx' && a.px !== 0), 'OBS: las 4 pruebas salen con su diseño propio: ' + JSON.stringify(al));
await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }).catch(() => {}); sb.emit('Twitch', 'Follow', { user_name: 'SeguidorReal' });
await ob.waitForFunction(() => window.__alerts.some(a => a.user === 'SeguidorReal'), { timeout: 15000 }).catch(() => {}); await sleep(1300);
await ob.screenshot({ path: path.join(OUT, 'obs-follow-real.png'), omitBackground: true });
const real = await ob.evaluate(() => window.__alerts.find(a => a.user === 'SeguidorReal'));
C.check(real && real.design === 'alertx', `Follow real por Streamer.bot con el diseño propio (${real && real.design})`);
// 7) vertical
await page.bringToFront(); const [htmlV] = await exportBtn(page, DL, '#alObsV', C, 'Alertas verticales para OBS');
const ov = await browser.newPage(); await ov.setViewport({ width: 540, height: 960 }); ov.on('pageerror', e => C.errors.push('obsV: ' + e.message));
await ov.goto(fileUrl(htmlV) + '#test-raid'); await ov.bringToFront(); await sleep(2200); await ov.screenshot({ path: path.join(OUT, 'obs-vertical-raid.png'), omitBackground: true });
const av = await ov.evaluate(() => window.__alerts[0]); C.check(av && av.design === 'alertx' && av.px > 0, `Vertical: el raid sale con el vídeo (${JSON.stringify(av && { d: av.design, px: av.px })})`);
await browser.close(); sb.close && sb.close(); process.exit(C.done('ALERTAS CON DISEÑO PROPIO'));
