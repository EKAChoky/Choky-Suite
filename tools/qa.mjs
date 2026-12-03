// v4.5 M3: REVISIÓN DE CALIDAD automática de todos los elementos de todas las pestañas (para QA_v4.5.md).
// Por cada tipo (con su tema por defecto y con Vice City) dibuja la animación entera a 60 fps y mide:
//  · saltos: un fotograma que cambia mucho más que sus vecinos y vuelve (pop / parpadeo) o la caja que salta de sitio
//  · coste por fotograma en la vista previa (1280×720): media y p95 (60 fps = 16,7 ms)
//  · sonido: cada evento dentro de la duración y con movimiento visible cerca (si no, el sonido «va solo»)
//  · escala: la caja a 4K (3840×2160) = 3 × la de 1280×720 (nada medido en píxeles fijos)
//  · bandas en degradados grandes (tramos de color idéntico demasiado largos)
// Uso: npm run build && node tools/qa.mjs [filtro] → test-out/qa/qa.json + resumen en pantalla
import fs from 'fs';
import path from 'path';
import { openApp, sleep } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/qa'), filt = process.argv[2] || '';
const { browser, page } = await openApp(path.join(OUT, 'run'));
const errs = []; page.on('pageerror', e => errs.push(e.message));
const res = await page.evaluate(async filt => {
  for (const f of ['Rajdhani', 'Inter', 'Roboto', 'Montserrat', 'Orbitron', 'Poppins', 'Bebas Neue', 'Anton']) for (const w of [500, 700, 800, 900]) { try { await document.fonts.load(`${w} 30px "${f}"`); } catch (e) {} }
  const tab = k => (ELEMENTS[k] || {}).tab, kitCfg = (k, tema) => { const K = window.__kit.KIT[tab(k)]; const c0 = K ? K.cfg(k) : Object.assign({ kind: k }, ELEMENTS[k].defaults || {}); return __kitResolve(Object.assign({ fxSize: 30, fxGlow: 100, aspect: '16:9', pos: 'c', offX: 0, offY: 0, scale: 1, card: 'dark', font: 'Rajdhani' }, c0, { bg: 'alpha' }, tema ? { tema } : {})); };
  const KINDS = Object.keys(ELEMENTS).filter(k => k !== 'scene' && !k.startsWith('sc_') && k !== 'alert' && k !== 'alertx' && k !== 'sub' && (!filt || k.includes(filt)));
  const cases = [];
  for (const k of KINDS) { cases.push([k, () => kitCfg(k)]); if (!filt) cases.push([k + '/vice', () => kitCfg(k, 'vice')]); }
  if (!filt || 'alerta'.includes(filt)) for (const ty of ['follow', 'sub', 'raid', 'cheer']) cases.push([`alerta-${ty}`, () => Object.assign(alertFlat(Object.assign(JSON.parse(JSON.stringify(ALERT_DEF)), { tema: 'vice' }), Object.assign({ kind: ty, platform: 'tw' }, ALERT_SAMPLE[ty] || {})), { aspect: '16:9' })]);
  const W = 960, H = 540, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }), S = 6, gw = Math.ceil(W / S), gh = Math.ceil(H / S);
  const P = new OffscreenCanvas(1280, 720), px = P.getContext('2d');
  const sig = () => { const d = x.getImageData(0, 0, W, H).data, a = new Float32Array(gw * gh * 2); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const i = ((gy * S) * W + gx * S) * 4, al = d[i + 3] / 255; a[(gy * gw + gx) * 2] = al; a[(gy * gw + gx) * 2 + 1] = al * (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
      if (d[i + 3] > 3) { if (gx < x0) x0 = gx; if (gx > x1) x1 = gx; if (gy < y0) y0 = gy; if (gy > y1) y1 = gy; } }
    return { a, b: x1 < 0 ? null : [x0 * S, y0 * S, (x1 + 1) * S, (y1 + 1) * S] }; };
  const bboxAt = (c, w, h, t) => { const o = new OffscreenCanvas(w, h), ox = o.getContext('2d', { willReadFrequently: true }); elDraw(ox, w, h, t, Object.assign({}, c, { aspect: '16:9' }), true); const d = ox.getImageData(0, 0, w, h).data, st = Math.max(1, Math.round(w / 640));
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let yy = 0; yy < h; yy += st) for (let xx = 0; xx < w; xx += st) if (d[(yy * w + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } return x1 < 0 ? null : [x0 / w, y0 / h, x1 / w, y1 / h]; };
  const out = [];
  for (const [name, mk] of cases) { let c; try { c = mk(); } catch (e) { out.push({ name, err: 'no se pudo crear: ' + e.message }); continue; }
    try { let D = elDur(c); if (!isFinite(D)) D = 10; const Dc = Math.min(D, 10), N = Math.max(2, Math.round(Dc * 60)), ds = [], cs = [], times = [];
      let prev = null, pb = null;
      for (let i = 0; i <= N; i++) { const t = Math.min(i / 60, D - 1e-4); elDraw(x, W, H, t, c, true); const s = sig();
        if (prev) { let dd = 0; for (let j = 0; j < s.a.length; j++) dd += Math.abs(s.a[j] - prev.a[j]); ds.push(dd / (gw * gh)); const ca = pb ? [(pb[0] + pb[2]) / 2, (pb[1] + pb[3]) / 2] : null, cb = s.b ? [(s.b[0] + s.b[2]) / 2, (s.b[1] + s.b[3]) / 2] : null; cs.push(ca && cb ? Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) / W : 0); }
        prev = s; pb = s.b; }
      for (let i = 0; i < 40; i++) { const t0 = performance.now(); elDraw(px, 1280, 720, (i / 40) * Dc, c, true); times.push(performance.now() - t0); }
      times.sort((a, b) => a - b);
      // saltos aislados: el cambio de un fotograma es mucho mayor que el de sus vecinos (y vuelve)
      const med = a => { const s2 = a.slice().sort((p, q) => p - q); return s2[s2.length >> 1] || 0; }, jumps = [];
      for (let i = 2; i < ds.length - 2; i++) { const win = ds.slice(Math.max(0, i - 8), i - 1).concat(ds.slice(i + 2, i + 9)), m = med(win);
        if (ds[i] > 0.01 && ds[i] > 6 * Math.max(m, 0.0015) && ds[i - 1] < ds[i] / 3 && ds[i + 1] < ds[i] / 3) jumps.push(+((i + 1) / 60).toFixed(3));
        if (cs[i] > 0.05 && cs[i - 1] < 0.01 && cs[i + 1] < 0.01) jumps.push('caja ' + ((i + 1) / 60).toFixed(3)); }
      // sonidos con movimiento cerca
      const cues = elCues(c), gm = med(ds.filter(v => v > 0)) || 1e-4, snd = cues.map(([e, t]) => { const a = Math.max(0, Math.round((t - 0.12) * 60)), b = Math.min(ds.length - 1, Math.round((t + 0.15) * 60)); let mx = 0; for (let i = a; i <= b; i++) mx = Math.max(mx, ds[i] || 0); return { e, t: +(+t).toFixed(3), in: t >= 0 && t <= D + 1e-6, act: +(mx / gm).toFixed(2), live: t > Dc }; });
      // escala 1280×720 → 3840×2160
      const st = Math.min(elOf(c).still ? elOf(c).still(c) : D / 2, D - 0.01), b1 = bboxAt(c, 1280, 720, st), b4 = bboxAt(c, 3840, 2160, st);
      const sc = b1 && b4 ? Math.max(...b1.map((v, i) => Math.abs(v - b4[i]))) : null;
      // bandas: en el fotograma fijo, tramos horizontales de color idéntico (opaco) en 1280 px
      let band = 0; if (elOf(c).full) { elDraw(px, 1280, 720, st, Object.assign({}, c), false); const d = px.getImageData(0, 0, 1280, 720).data; for (const yy of [120, 360, 600]) { let run = 1; for (let xx = 1; xx < 1280; xx++) { const i = (yy * 1280 + xx) * 4, j = i - 4; if (d[i + 3] === 255 && d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2]) { run++; if (run > band) band = run; } else run = 1; } } }
      out.push({ name, D: +D.toFixed(2), ms: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2), p95: +times[Math.floor(times.length * 0.95)].toFixed(2), jumps, snd, sc: sc === null ? null : +sc.toFixed(4), band, full: !!elOf(c).full });
    } catch (e) { out.push({ name, err: e.message + ' ' + (e.stack || '').split('\n')[1] }); } }
  return out; }, filt);
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'qa.json'), JSON.stringify(res, null, 1));
const flag = r => [r.err && 'ERROR ' + r.err, r.jumps && r.jumps.length && 'saltos ' + r.jumps.join(','), r.p95 > 16 && `lento ${r.ms}/${r.p95} ms`, r.snd && r.snd.filter(s => !s.in).length && 'sonido fuera ' + r.snd.filter(s => !s.in).map(s => s.e + '@' + s.t).join(','),
  r.snd && r.snd.filter(s => s.in && !s.live && s.act < 0.5).length && 'sonido sin movimiento ' + r.snd.filter(s => s.in && !s.live && s.act < 0.5).map(s => s.e + '@' + s.t + '(' + s.act + ')').join(','), r.sc > 0.01 && 'escala 4K ' + r.sc, r.band > 90 && 'bandas ' + r.band + ' px'].filter(Boolean);
let n = 0; for (const r of res) { const f = flag(r); if (f.length) { n++; console.log(r.name.padEnd(28), f.join(' | ')); } }
console.log(`\n${res.length} casos, ${n} con avisos. Errores de página: ${errs.length ? errs.join(' / ') : 'ninguno'}`);
await browser.close();
