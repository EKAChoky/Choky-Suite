// v4.5 M3: hojas de capturas de la revisión de calidad → test-out/qa/
//  · tab_<pestaña>.png (una por pestaña) y qa_pestanas.png (todas juntas)
//  · qa_elementos.png: el fotograma fijo de CADA elemento (1280×720, tema por defecto y Vice City) sobre cuadros (transparencia)
//  · qa_4k.png: detalle a 4K (recorte 1:1) de texto, bordes y degradados para ver la nitidez
// Uso: npm run build && node tools/qa-shots.mjs
import fs from 'fs';
import path from 'path';
import { openApp, sleep } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/qa'); fs.mkdirSync(OUT, { recursive: true });
const { browser, page } = await openApp(path.join(OUT, 'shots'));
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setViewport({ width: 1400, height: 1000 });
const tabs = await page.$$eval('.tab[data-tab]', b => b.map(x => x.dataset.tab));
for (const t of tabs) { await page.click(`.tab[data-tab="${t}"]`); await sleep(900); await page.screenshot({ path: path.join(OUT, `tab_${t}.png`) }); }
const save = (n, d) => fs.writeFileSync(path.join(OUT, n), Buffer.from(d.split(',')[1], 'base64'));
const grid = async (cells, cols, cw, title) => page.evaluate(async (cells, cols, cw, title) => { const imgs = await Promise.all(cells.map(([, d]) => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = d; })));
  const ch = Math.round(cw * imgs[0].height / imgs[0].width) + 20, rows = Math.ceil(cells.length / cols), cv = document.createElement('canvas'); cv.width = cols * cw; cv.height = rows * ch + 30; const x = cv.getContext('2d');
  x.fillStyle = '#16141c'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = '600 18px Inter'; x.fillText(title, 8, 21);
  imgs.forEach((im, i) => { const X = (i % cols) * cw, Y = 30 + Math.floor(i / cols) * ch; x.drawImage(im, X + 2, Y, cw - 4, ch - 20); x.fillStyle = '#ddd'; x.font = '12px Inter'; x.fillText(cells[i][0], X + 4, Y + ch - 6); });
  return cv.toDataURL('image/png'); }, cells, cols, cw, title);
const shots = tabs.map(t => [t, 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, `tab_${t}.png`)).toString('base64')]);
save('qa_pestanas.png', await grid(shots, 4, 700, `Choky Studio v4.5 · las ${tabs.length} pestañas`));
const els = await page.evaluate(async () => { for (const f of ['Rajdhani', 'Inter', 'Roboto', 'Montserrat', 'Orbitron', 'Poppins']) for (const w of [600, 700, 800, 900]) { try { await document.fonts.load(`${w} 30px "${f}"`); } catch (e) {} }
  const out = [], W = 1280, H = 720, chk = document.createElement('canvas'); chk.width = 32; chk.height = 32; const cx = chk.getContext('2d'); cx.fillStyle = '#3a3a3a'; cx.fillRect(0, 0, 32, 32); cx.fillStyle = '#2a2a2a'; cx.fillRect(0, 0, 16, 16); cx.fillRect(16, 16, 16, 16);
  const kinds = Object.keys(ELEMENTS).filter(k => k !== 'scene' && !k.startsWith('sc_') && k !== 'alert' && k !== 'alertx' && k !== 'sub');
  for (const k of kinds) for (const tema of [null, 'vice']) { const K = window.__kit.KIT[ELEMENTS[k].tab]; if (!K) continue;
    const c = __kitResolve(Object.assign({ fxSize: 30, fxGlow: 100, aspect: '16:9', scale: 1, card: 'dark', font: 'Rajdhani' }, K.cfg(k), { bg: 'alpha' }, tema ? { tema } : {}));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = x.createPattern(chk, 'repeat'); x.fillRect(0, 0, W, H);
    const o = new OffscreenCanvas(W, H); let st = elOf(c).still ? elOf(c).still(c) : 2; if (!isFinite(st)) st = 2; elDraw(o.getContext('2d'), W, H, st, c, true); x.drawImage(o, 0, 0);
    out.push([`${ELEMENTS[k].label}${tema ? ' · Vice' : ''}`, cv.toDataURL('image/jpeg', 0.85)]); }
  return out; });
save('qa_elementos.png', await grid(els, 6, 420, `Choky Studio v4.5 · ${els.length} elementos (fotograma fijo, 1280 × 720, sobre cuadros = transparente)`));
// detalle 4K 1:1 (recortes de 640×360 del centro de cada elemento)
const det = await page.evaluate(async () => { const out = []; for (const [k, tab] of [['inferior', 'rotulos'], ['cartel_consejo', 'carteles'], ['qr', 'qr'], ['comandos', 'stream'], ['intro', 'intros'], ['stg', 'stingers']]) {
    const K = window.__kit.KIT[tab]; const c = __kitResolve(Object.assign({ aspect: '16:9', scale: 1, card: 'dark', font: 'Rajdhani' }, K.cfg(k), { bg: 'alpha', tema: 'vice' })), W = 3840, H = 2160, o = new OffscreenCanvas(W, H);
    elDraw(o.getContext('2d'), W, H, elOf(c).still(c), c, true); const f = fitPlan(c, W, H), b = f ? f.b : { x0: W / 2, y0: H / 2, x1: W / 2, y1: H / 2 }, cxp = f ? ((b.x0 + b.x1) / 2) * f.s + f.dx : W / 2, cyp = f ? ((b.y0 + b.y1) / 2) * f.s + f.dy : H / 2;
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; const x = cv.getContext('2d'); x.fillStyle = '#2a2a2a'; x.fillRect(0, 0, 640, 360); x.drawImage(o, Math.round(cxp - 320), Math.round(cyp - 180), 640, 360, 0, 0, 640, 360); out.push([ELEMENTS[k].label + ' · 4K 1:1', cv.toDataURL()]); }
  return out; });
save('qa_4k.png', await grid(det, 3, 640, 'Detalle a 4K (3840 × 2160) al 100 %: texto y bordes nítidos'));
console.log('Capturas en', OUT, '| errores de página:', errs.length ? errs : 'ninguno');
await browser.close();
