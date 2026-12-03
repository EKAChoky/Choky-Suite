// v4.9.1 (arreglo rápido): JARRA «solo cuando hay apoyo» (escondida → entra → monedas una a una con tintineo → se queda → se va;
// lo que llega mientras se ve se suma a la cola) y la opción «Siempre visible»; IMÁGENES ANIMADAS (un APNG de 3 fotogramas hecho aquí)
// en la vista previa, el .html de OBS y un MOV. Uso: npm run build && node tools/v491.test.mjs
import { ffx } from './proc.mjs';
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { execFileSync } from 'child_process';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v491'), C = checker(), PORT = 18099;
const sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '', src: 'auto' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
// APNG de 3 fotogramas (rojo, verde, azul; 200 ms cada uno)
function apng() { const W = 64, H = 64, crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const u32 = v => { const b = Buffer.alloc(4); b.writeUInt32BE(v); return b; }, u16 = v => { const b = Buffer.alloc(2); b.writeUInt16BE(v); return b; };
  const img = col => { const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; for (let x = 0; x < W; x++) raw.set([...col, 255], y * (W * 4 + 1) + 1 + x * 4); } return zlib.deflateSync(raw); };
  const fctl = (seq) => chunk('fcTL', Buffer.concat([u32(seq), u32(W), u32(H), u32(0), u32(0), u16(1), u16(5), Buffer.from([0, 0])]));
  const cols = [[255, 0, 0], [0, 200, 0], [0, 0, 255]]; let seq = 0; const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', Buffer.concat([u32(W), u32(H), Buffer.from([8, 6, 0, 0, 0])])), chunk('acTL', Buffer.concat([u32(3), u32(0)]))];
  cols.forEach((col, i) => { parts.push(fctl(seq++)); if (i === 0) parts.push(chunk('IDAT', img(col))); else parts.push(chunk('fdAT', Buffer.concat([u32(seq++), img(col)]))); });
  parts.push(chunk('IEND', Buffer.alloc(0))); return Buffer.concat(parts); }
const reDL = async () => { const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); await page.bringToFront(); };
try {
  console.log('\n1) Jarra «solo cuando hay apoyo» en OBS');
  await page.click('[data-tab=stream]'); await sleep(400); await kitKind(page, 'stream', 'jarra');
  C.check(await page.$eval('[data-page="stream"] [data-f="modo"]', e => e.value) === 'apoyo', 'Por defecto: «Solo cuando hay apoyo»');
  const [html] = await exportBtn(page, DL, '#stream_obs', C, 'Jarra: .html para OBS');
  const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); const er = []; ob.on('pageerror', e => er.push(e.message)); await ob.goto(fileUrl(html)); await sleep(2500);
  const px = () => ob.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 10) n++; return n; });
  const p0 = await px(); C.check(p0 === 0, `Escondida mientras no hay apoyos (${p0} píxeles)`);
  sb.emit(...SAMPLE.bits); await sleep(300); const a = await ob.evaluate(() => window.__jar); await sleep(2200); const b = await ob.evaluate(() => window.__jar);
  C.check(a && a.visible && b.landed === 5, `Llega un apoyo (500 bits): entra y recoge 5 monedas (${b && b.landed})`);
  await ob.screenshot({ path: path.join(OUT, 'jarra_apoyo.png'), omitBackground: true });
  sb.emit(...SAMPLE.sub); await sleep(2200); const c2 = await ob.evaluate(() => [window.__jar, window.__jarClinks || 0]);
  C.check(c2[0].visible && c2[0].landed === 10 && c2[1] >= 8, `Otro apoyo mientras se ve: se suma a la cola (10 monedas) y suena cada una (${c2[1]} tintineos)`);
  await sleep(7600); const p1 = await px(); C.check(p1 === 0, `Pasados unos segundos se va y queda escondida (${p1} píxeles)`);
  const keep = await ob.evaluate(() => LIVE.jar.n); C.check(keep === 10, 'El nivel se guarda para la próxima vez (' + keep + ' monedas)');
  C.check(!er.length, 'Sin errores ' + er.join(' | ')); await ob.close(); await page.bringToFront();
  await kitSet(page, 'stream', 'data-f', 'modo', 'siempre'); await sleep(300); await reDL(); const [h2] = await exportBtn(page, DL, '#stream_obs', C, 'Jarra «Siempre visible»: .html');
  { const o2 = await browser.newPage(); await o2.setViewport({ width: 1280, height: 720 }); await o2.goto(fileUrl(h2)); await sleep(2500); const n = await o2.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 10) n++; return n; });
    C.check(n > 500, `«Siempre visible» sigue funcionando (${n} píxeles sin apoyos)`); await o2.close(); await page.bringToFront(); }

  console.log('\n2) Imagen animada (APNG de 3 fotogramas) en la Mascota reactiva');
  const ap = path.join(OUT, 'animada.png'); fs.writeFileSync(ap, apng());
  await kitKind(page, 'stream', 'mascota_rx'); await kitSet(page, 'stream', 'data-f', 'rx_src', 'img'); await sleep(500);
  const [fc] = await Promise.all([page.waitForFileChooser(), page.click('[data-page="stream"] [data-img="img_rx"]')]); await fc.accept([ap]); await sleep(1500);
  const info = await page.evaluate(() => { const k = Object.keys(ASSET_ANIM).find(k => ASSET_ANIM[k]); const A = k && ASSET_ANIM[k]; return { k, n: A && A.frames.length, total: A && A.total, st: document.getElementById('stream_st').textContent }; });
  C.check(info.n === 3 && Math.abs(info.total - 600) < 5, `Se guardan los 3 fotogramas con su tiempo (${info.n}, ${info.total} ms) «${info.st}»`);
  const cols = await page.evaluate(k => { const c = Object.assign({}, ELEMENTS.mascota_rx.defaults, { kind: 'mascota_rx', rx_src: 'img', img_rx: k, rx_glow: false, rx_parts: false, rx_bounce: false, rx_pulse: false, rx_mouth: false, rx_shadow: false, rx_idle: false, pos: 'c', bg: 'alpha' });
    const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d', { willReadFrequently: true }), at = t => { x.clearRect(0, 0, 640, 360); elDraw(x, 640, 360, t, c, true); const d = x.getImageData(0, 0, 640, 360).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return r > g && r > b ? 'R' : g > b ? 'G' : 'B'; }; return [at(0.7), at(0.9), at(1.1), at(1.3)].join('');   /* después del fundido de entrada (0,25 s) */ }, info.k);
  C.check(cols === 'RGBR', `Vista previa: cambia de fotograma con el tiempo del GIF (${cols})`);
  await reDL(); const [h3] = await exportBtn(page, DL, '#stream_obs', C, 'Mascota con imagen animada: .html para OBS');
  { const o3 = await browser.newPage(); await o3.setViewport({ width: 640, height: 360 }); await o3.goto(fileUrl(h3)); await sleep(2500); const seen = new Set();
    for (let i = 0; i < 12; i++) { seen.add(await o3.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return r + g + b === 0 ? '-' : r > g && r > b ? 'R' : g > b ? 'G' : 'B'; })); await sleep(90); }
    C.check(['R', 'G', 'B'].every(k => seen.has(k)), `En OBS se anima (fotogramas vistos: ${[...seen].join('')})`); await o3.close(); await page.bringToFront(); }
  await kitSet(page, 'stream', 'data-x', 'res', '1280'); await kitSet(page, 'stream', 'data-x', 'fps', '30'); await kitSet(page, 'stream', 'data-f', 'dur', 4); await sleep(300); await reDL();
  const [mov] = await exportBtn(page, DL, '#stream_exp', C, 'Mascota con imagen animada: MOV');
  const fr = t => { const b = ffx(['-v', 'error', '-ss', String(t), '-i', mov, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1280 * 720 * 4 + 1024 }); let r = 0, g = 0, bl = 0; for (let i = 0; i < b.length; i += 4) if (b[i + 3] > 200) { r += b[i]; g += b[i + 1]; bl += b[i + 2]; } return r > g && r > bl ? 'R' : g > bl ? 'G' : 'B'; };
  const seq = [1.1, 1.3, 1.5].map(fr).join(''); C.check(new Set(seq).size === 3, `En el video también se anima (${seq} cada 0,2 s)`);
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close(); await sb.stop();
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
console.log(C.fails.length ? `\nV4.9.1: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.9.1: TODO OK'); process.exit(C.fails.length ? 1 : 0);
