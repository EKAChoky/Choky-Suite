// v4.5.1 (arreglo rápido): Saludo apilado (3 a la vez) medido entero para «nada se corta» y apilado hacia arriba abajo;
// Último evento · Cápsula (modos, cantidades, animación de cambio por tiempo y en OBS con datos en vivo, esquinas sin cortes, .html de OBS).
// Uso: npm run build && node tools/v451.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, checker, openApp, exportBtn, kitSet, kitKind, fileUrl } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v451'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
try {
  await page.evaluate(async () => { for (const f of ['Rajdhani', 'Orbitron', 'Inter']) for (const w of [700, 800, 900]) { try { await document.fonts.load(`${w} 30px "${f}"`); } catch (e) {} } });
  // ---------- 1. Saludo apilado ----------
  const sal = await page.evaluate(() => { const base = o => __kitResolve(Object.assign({ fxSize: 30, fxGlow: 100, aspect: '9:16', offX: 0, offY: 0, scale: 1.5, card: 'dark', font: 'Orbitron' }, window.__kit.KIT.stream.cfg('saludo'), { bg: 'alpha' }, o));
    const r = {}; for (const [W, H, a] of [[1080, 1920, '9:16'], [2560, 1440, '16:9']]) for (const pos of ['bl', 'bc', 'br', 'tl']) { const one = base({ maxOn: 1, pos, aspect: a }), three = base({ maxOn: 3, pos, aspect: a });
      const f1 = fitPlan(one, W, H), f3 = fitPlan(three, W, H), h1 = f1.b.y1 - f1.b.y0, h3 = f3.b.y1 - f3.b.y0;
      // los 3 a la vez (vista previa = 3 apilados) sin tocar el borde
      const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); let edge = 0, m = Math.round(Math.min(W, H) * FIT_MARGIN), out = 0;
      for (const t of [2.4, 3.2, 4.0]) { elDraw(x, W, H, t, Object.assign({}, three, { _live: true }), true); const d = x.getImageData(0, 0, W, H).data;
        for (let yy = 0; yy < H; yy += 2) for (let xx = 0; xx < W; xx += 2) { const al = d[(yy * W + xx) * 4 + 3]; if (al > 3) { if (xx < 2 || yy < 2 || xx > W - 3 || yy > H - 3) edge++; if (xx < m - 2 || yy < m - 2 || xx > W - m + 1 || yy > H - m + 1) out++; } } }
      r[`${W}x${H} ${pos}`] = { ratio: +(h3 / h1).toFixed(2), edge, out, up: three.pos[0] === 'b' ? f3.b.y0 < f1.b.y0 : null }; }
    return r; });
  const bad = Object.entries(sal).filter(([, v]) => v.ratio < 1.9 || v.edge > 0 || v.out > 0 || v.up === false);
  C.check(bad.length === 0, 'Saludo con 3 a la vez: «nada se corta» mide la pila entera (antes ×1, ahora ≈×2,1 con el brillo compartido), abajo se apila hacia arriba y nada toca el borde ni sale del margen: ' + Object.entries(sal).map(([k, v]) => `${k} ×${v.ratio} borde ${v.edge} fuera ${v.out}`).join(' · '));
  // ---------- 2. Cápsula ----------
  await page.click('.tab[data-tab="stream"]'); await sleep(400); await kitKind(page, 'stream', 'capsula');
  const cap = await page.evaluate(() => { const W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
    const mk = o => __kitResolve(Object.assign({ fxSize: 30, fxGlow: 100, aspect: '16:9', offX: 0, offY: 0, scale: 1, card: 'dark', font: 'Rajdhani' }, window.__kit.KIT.stream.cfg('capsula'), { bg: 'alpha' }, o));
    const box = (c, t) => { elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0, h = 0; for (let yy = 0; yy < H; yy += 2) for (let xx = 0; xx < W; xx += 2) { const i = (yy * W + xx) * 4; if (d[i + 3] > 20) { n++; h = (h * 31 + d[i] + d[i + 3]) >>> 0; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } } return { n, w: x1 - x0, h: y1 - y0, x0, y0, x1, y1, hash: h }; };
    const r = { modes: {}, amt: [capAmount({ g: 'sub', months: 56 }), capAmount({ g: 'tip', amount: '500', kind: 'bits' }), capAmount({ g: 'raid', amount: 23 }), capAmount({ g: 'tip', amount: '5,00 €' }), capAmount({ g: 'follow' })] };
    for (const show of ['sub', 'follow', 'tip', 'raid', 'reciente', 'rot']) { const c = mk({ show }); r.modes[show] = { a: box(c, 2.5), cues: elCues(c).length }; }
    // animación de cambio (vista previa: cada 3,5 s): a mitad del cambio el dibujo es distinto del antes y del después
    const c = mk({ show: 'sub', anim: 'flip' }); const b0 = box(c, 3.9), bm = box(c, 4.25), b1 = box(c, 4.8); r.flip = [b0.hash !== bm.hash && bm.hash !== b1.hash, b0.w, b1.w, bm.h < b0.h];
    const cs = mk({ show: 'sub', anim: 'slide' }); r.slide = box(cs, 4.25).hash !== box(cs, 3.9).hash;
    // esquinas (2560 × 1440 y vertical): nada toca el borde
    r.corners = []; for (const [WW, HH, a] of [[2560, 1440, '16:9'], [1080, 1920, '9:16']]) for (const pos of ['tl', 'tr', 'bl', 'br']) { const cc = mk({ pos, aspect: a, scale: 2.5 }), o = new OffscreenCanvas(WW, HH), ox = o.getContext('2d', { willReadFrequently: true }); let e = 0;
      for (const t of [0.3, 2.5, 4.2]) { elDraw(ox, WW, HH, t, cc, true); const d = ox.getImageData(0, 0, WW, HH).data; for (let i = 0; i < WW; i++) for (const yy of [0, HH - 1]) if (d[(yy * WW + i) * 4 + 3] > 3) e++; for (let j = 0; j < HH; j++) for (const xx of [0, WW - 1]) if (d[(j * WW + xx) * 4 + 3] > 3) e++; }
      r.corners.push(pos + '/' + a + ':' + e); }
    // OBS en vivo: llegan eventos → cambia con animación (y suena «Evento nuevo»)
    window.__inObs = true; let cues = 0; const cl = Object.assign(mk({ show: 'reciente' }), { _persist: true, _cue: () => cues++ }); LIVE.last = {};
    const ev = (kind, user, extra) => ELEMENTS.capsula.onLive(cl, Object.assign({ kind, user, platform: 'tw' }, extra || {}), LIVE);
    ev('follow', 'Primero'); box(cl, 10); ev('bits', 'BitsMan', { amount: '500' }); const s1 = capState(cl, 11); const mid = s1.prev && s1.prev.user === 'Primero' && s1.cur.user === 'BitsMan' && s1.p < 1;
    ev('resub', 'Laurita', { months: 56 }); const s2 = capState(cl, 12); window.__inObs = false;
    r.live = { mid, cur: s2.cur.user, amt: capAmount(s2.cur), cues, last: Object.keys(LIVE.last) };
    return r; });
  C.check(JSON.stringify(cap.amt) === JSON.stringify(['x 56', 'x 500', 'x 23', '5,00 €', '']), 'Cantidades: ' + cap.amt.map(a => `«${a}»`).join(' '));
  C.check(Object.values(cap.modes).every(m => m.a.n > 500 && m.a.h > 20 && m.a.h < 120 && m.a.w > m.a.h * 2), 'Cápsula de una línea en los 6 modos (sub, follow, apoyo, raid, más reciente, rotar): ' + Object.entries(cap.modes).map(([k, m]) => `${k} ${m.a.w}×${m.a.h}`).join(' · '));
  C.check(cap.flip[0] && cap.slide, `Animación al cambiar: giro y deslizar (fotograma intermedio distinto); el ancho se adapta (${cap.flip[1]} → ${cap.flip[2]} px)`);
  C.check(cap.corners.every(s => s.endsWith(':0')), 'Esquinas (tamaño 250 %, 2560×1440 y vertical): nada toca el borde · ' + cap.corners.join(' '));
  C.check(cap.live.mid && cap.live.cur === 'Laurita' && cap.live.amt === 'x 56' && cap.live.cues === 2, `OBS en vivo: follow → bits (cambia con animación) → resub ${cap.live.cur} ${cap.live.amt}; sonido de evento nuevo ×${cap.live.cues}`);
  // .html de OBS
  const obs = await exportBtn(page, DL, '#stream_obs', C, 'Cápsula: .html para OBS');
  const html = obs[0] ? fs.readFileSync(obs[0], 'utf8') : ''; C.check(/capsula/.test(html) && /capState/.test(html), 'El .html de OBS lleva la Cápsula y su motor');
  const p2 = await browser.newPage(); const errs = []; p2.on('pageerror', e => errs.push(e.message)); await p2.setViewport({ width: 1280, height: 720 }); await p2.goto(fileUrl(obs[0]) + '#test'); await sleep(2500);
  const px = await p2.evaluate(() => { const cv = document.querySelector('canvas'); if (!cv) return -1; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) n++; return n; });
  C.check(px > 100 && !errs.length, `El .html de OBS dibuja la Cápsula (#test: ${px} píxeles) sin errores ${errs.join(' ')}`); await p2.screenshot({ path: path.join(OUT, 'capsula_obs.png') }); await p2.close();
  // capturas
  const sh = await page.evaluate(() => { const out = []; for (const [o, lab] of [[{ show: 'sub' }, 'Sub'], [{ show: 'tip', tema: 'vice' }, 'Apoyo · Vice'], [{ show: 'raid', etiqueta: true }, 'Raid con etiqueta'], [{ show: 'follow', colores: 'mios' }, 'Follow · mis colores']]) {
      const c = __kitResolve(Object.assign({ aspect: '16:9', scale: 1.6, font: 'Rajdhani', pos: 'c' }, window.__kit.KIT.stream.cfg('capsula'), { bg: 'alpha' }, o)), cv = document.createElement('canvas'); cv.width = 640; cv.height = 200; const x = cv.getContext('2d'); x.fillStyle = '#2b3a55'; x.fillRect(0, 0, 640, 200);
      for (const [i, t] of [[0, 2.5], [1, 4.25]]) { const oc = new OffscreenCanvas(1280, 720); elDraw(oc.getContext('2d'), 1280, 720, t, c, true); x.drawImage(oc, 320, 260, 640, 200, i * 320, 0, 320, 100); x.drawImage(oc, 320, 260, 640, 200, i * 320, 100, 320, 100); }
      out.push([lab, cv.toDataURL()]); } return out; });
  sh.forEach(([k, d], i) => fs.writeFileSync(path.join(OUT, `capsula_${i}.png`), Buffer.from(d.split(',')[1], 'base64')));
} finally { await browser.close(); }
process.exit(C.done('V4.5.1'));
