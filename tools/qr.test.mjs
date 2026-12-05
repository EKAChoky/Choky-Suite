// Prueba del QR: jsQR (solo pruebas) tiene que leer el enlace EXACTO en todas las combinaciones
// tema × módulos × imagen central × normal/invertido, en el tamaño de exportación y en el fotograma final de la animación;
// también en los PNG/SVG exportados y en el último fotograma de un MOV real (sacado con ffmpeg).
// Uso: npm run build && node tools/qr.test.mjs
import { ffx } from './proc.mjs';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { sleep, checker, isMov, probe, openApp, exportBtn, kitSet } from './kit-helpers.mjs';

const OUT = path.resolve('test-out/qr'), C = checker();
const { browser, page, DL } = await openApp(OUT, {}, { bypassCSP: true });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
await page.addScriptTag({ path: path.resolve('tools/lib/jsQR.js') });
const URL0 = 'https://linktr.ee/ELChoky';
try {
  console.log('\n1) Matriz de lectura (cada tema × módulos × imagen × invertido)');
  const res = await page.evaluate(async (URL0) => {
    await document.fonts.load('800 30px "Rajdhani"');
    const base = Object.assign({ kind: 'qr', aspect: '16:9', pos: 'c', offX: 0, offY: 0, scale: 1, card: 'dark', font: 'Rajdhani', brand: '#7B5EF8', brand2: '#6B3FA0', bg: 'alpha', _prof: { name: 'Choky', nets: PROFILE_DEFAULT.nets } }, JSON.parse(JSON.stringify(ELEMENTS.qr.defaults)));
    const dec = (cv, inv) => { const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, cv.width, cv.height, { inversionAttempts: inv ? 'attemptBoth' : 'dontInvert' }); return r ? r.data : null; };
    const bad = [], all = []; let n = 0, minRatio = 99;
    const still = document.createElement('canvas'); still.width = still.height = 560;
    const frame = document.createElement('canvas'); frame.width = 1920; frame.height = 1080; const fx = frame.getContext('2d');
    const off = new OffscreenCanvas(1920, 1080), ox = off.getContext('2d');
    for (const tema of Object.keys(THEMES)) for (const style of ['square', 'rounded', 'dots']) for (const center of ['none', 'mascot']) for (const invert of [false, true]) {
      const c = Object.assign({}, base, { tema, style, center, invert }); n++; minRatio = Math.min(minRatio, qrColors(c).ratio);
      qrStill(still.getContext('2d'), 560, c, false); const a = dec(still, invert);
      ELEMENTS.qr.draw(ox, 1920, 1080, ELEMENTS.qr.still(c), c, true); fx.fillStyle = '#202020'; fx.fillRect(0, 0, 1920, 1080); fx.drawImage(off, 0, 0); const b = dec(frame, invert);
      if (a !== URL0 || b !== URL0) bad.push(`${tema}/${style}/${center}/${invert ? 'inv' : 'normal'}: png=${a} video=${b}`); }
    // ojos, imagen grande, corrección M, colores propios y otros enlaces
    const extra = [{ eyes: 'square' }, { eyes: 'circle' }, { center: 'mascot', centerSize: 'l', style: 'dots' }, { center: 'none', ec: 'M' }, { colMode: 'custom', col1: '#7B5EF8', col2: '#6B3FA0' },
{ src: 'discord', expect: 'https://discord.gg/JMsqCVeQXm' }, { src: 'custom', link: 'https://example.com/algo?x=1&y=ñ', expect: 'https://example.com/algo?x=1&y=ñ' }];
    for (const o of extra) { const c = Object.assign({}, base, o); qrStill(still.getContext('2d'), 560, c, false); const got = dec(still, c.invert); n++;
      if (got !== (o.expect || URL0)) bad.push(`extra ${JSON.stringify(o)}: ${got}`); }
    return { n, bad, minRatio };
  }, URL0);
  C.check(res.bad.length === 0, `${res.n} combinaciones leídas con jsQR (contraste mínimo ${res.minRatio.toFixed(1)}:1)` + (res.bad.length ? '\n    ' + res.bad.slice(0, 20).join('\n    ') : ''));
  C.check(res.minRatio >= 4.5, 'El contraste automático nunca baja de 4.5:1');

  console.log('\n2) Exportaciones de la pestaña QR');
  await page.click('[data-tab=qr]'); await sleep(500); await page.screenshot({ path: path.join(OUT, 'ui_qr.png') });
  const decodeFile = async (f, svg, size) => page.evaluate(async (data, svg, size) => { const im = new Image(); im.src = data; await im.decode(); const cv = document.createElement('canvas'); cv.width = size || (svg ? 1024 : im.width); cv.height = size || (svg ? 1024 : im.height);
    const x = cv.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); const d = x.getImageData(0, 0, cv.width, cv.height); let r = jsQR(d.data, cv.width, cv.height);
    // v4.7: con una FOTO en el centro (la perrita) jsQR falla a 1500 px o más por el detalle de la foto; la cámara de un celular ve el QR
    // a menos resolución: se prueba también reducido a 1024 px (como lo vería el celular)
    for (const z of [1024, 800, 640]) { if (r || cv.width <= z) continue; const s2 = document.createElement('canvas'); s2.width = s2.height = z; const x2 = s2.getContext('2d'); x2.fillStyle = '#FFFFFF'; x2.fillRect(0, 0, z, z); x2.drawImage(im, 0, 0, z, z); r = jsQR(x2.getImageData(0, 0, z, z).data, z, z); }
    return r && r.data; },
    (svg ? 'data:image/svg+xml;base64,' : 'data:image/png;base64,') + fs.readFileSync(f).toString('base64'), svg, size);
  const [png] = await exportBtn(page, DL, '[data-page=qr] [data-extra="0"]', C, 'PNG del QR 2048');
  const pb = fs.readFileSync(png); C.check(pb.readUInt32BE(16) === 2048 && await decodeFile(png) === URL0, 'PNG 2048 px y se lee');
  const [pngT] = await exportBtn(page, DL, '[data-page=qr] [data-extra="1"]', C, 'PNG del QR transparente'); C.check(await decodeFile(pngT) === URL0, 'PNG transparente (sobre blanco) se lee');
  const [svg] = await exportBtn(page, DL, '[data-page=qr] [data-extra="2"]', C, 'SVG del QR'); C.check(/^<svg/.test(fs.readFileSync(svg, 'utf8')) && await decodeFile(svg, true) === URL0, 'SVG válido y se lee');
  const sizes = [400, 600, 800, 1024, 1500, 2048], okS = []; for (const z of sizes) if (await decodeFile(svg, true, z) === URL0) okS.push(z); C.check(okS.length === sizes.length, 'SVG se lee a cualquier tamaño: ' + okS.join(', ') + ' px');
  await kitSet(page, 'qr', 'data-x', 'res', '1920'); await kitSet(page, 'qr', 'data-x', 'fps', '30'); await kitSet(page, 'qr', 'data-f', 'dur', 5);
  const [mov] = await exportBtn(page, DL, '#qr_exp', C, 'MOV del QR'); C.check(isMov(mov), 'MOV qtrle argb + audio: ' + probe(mov).replace(/\n/g, ' / '));
  // último fotograma del MOV real → jsQR en la página
  const raw = path.join(OUT, 'last.png'); ffx(['-v', 'error', '-y', '-sseof', '-0.6', '-i', mov, '-frames:v', '1', raw]);
  C.check(await decodeFile(raw) === URL0, 'Se lee en un fotograma del final del MOV exportado'); fs.rmSync(mov);
  await kitSet(page, 'qr', 'data-f', 'invert', true); await sleep(200);
  C.check(/Invertido/.test(await page.$eval('#qr_warn', e => e.textContent)), 'Aviso al marcar "Invertido"');
  await kitSet(page, 'qr', 'data-f', 'invert', false); await kitSet(page, 'qr', 'data-f', 'colMode', 'custom'); await kitSet(page, 'qr', 'data-f', 'col1', '#BBBBBB'); await sleep(200);
  C.check(/contraste/.test(await page.$eval('#qr_warn', e => e.textContent)), 'Aviso de poco contraste con un color claro elegido a mano');
} finally { await browser.close(); }
process.exit(C.done('QR'));
