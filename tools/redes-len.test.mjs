// v4.3 M3: Redes → «Largo de la barra» (Dinámico / Fijo / Dinámico con límites), márgenes, tamaño de texto, «…»,
// y el rotador estira/encoge la barra con suavidad al cambiar de red.
// Uso: npm run build && node tools/redes-len.test.mjs
import path from 'path';
import fs from 'fs';
import { sleep, checker, openApp, kitKind, kitSet } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/redes-len'), C = checker();
const { browser, page } = await openApp(OUT);
page.on('pageerror', e => C.errors.push(e.message));
await page.click('[data-tab=redes]'); await sleep(600);
// ancho de la barra medido en píxeles (fila central, 1920×1080, sin tema)
const measure = (cfg, t) => page.evaluate((cfg, t) => {
  const W = 1920, H = 1080, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d');
  const base = Object.assign({}, ELEMENTS[cfg.kind].defaults, { tema: 'none', bg: 'alpha', pos: 'c', _persist: true, _idle: false }, cfg);
  const c = window.__kitResolve ? window.__kitResolve(base) : base;
  elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data;
  let best = null; for (let y = 300; y < 780; y += 2) { let l = -1, r = -1; for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 140) { if (l < 0) l = i; r = i; } if (l >= 0 && (!best || r - l > best.w)) best = { y, l, r, w: r - l }; }
  return best ? best.w : 0; }, cfg, t);
const seq = handles => handles.map((h, i) => ({ type: ['tw', 'ig', 'discord'][i % 3], text: h, on: true }));
const H = ['ichokytv', 'ichokytv_clips', 'discord.gg/JMsqCVeQXm'];
// 1) una red: dinámico → cada texto con su largo
const dyn = []; for (const h of H) dyn.push(await measure({ kind: 'red', net: 'tw', text: h, barLen: 'dyn' }, 2.5));
C.check(dyn[0] < dyn[1] && dyn[1] < dyn[2] && dyn[0] > 150, `Dinámico: corto ${dyn[0]} < medio ${dyn[1]} < largo ${dyn[2]} px`);
// 2) fijo → todas iguales (± 2 px) y del largo pedido
const fix = []; for (const h of H) fix.push(await measure({ kind: 'red', net: 'tw', text: h, barLen: 'fixed', barW: 700 }, 2.5));
C.check(Math.max(...fix) - Math.min(...fix) <= 3 && Math.abs(fix[0] - 700) < 30, `Fijo 700 px: ${fix.join(' / ')} px`);
// 3) con límites → el corto sube al mínimo, el largo baja al máximo
const lim = []; for (const h of H) lim.push(await measure({ kind: 'red', net: 'tw', text: h, barLen: 'lim', barMin: 300, barMax: 380 }, 2.5));
C.check(Math.abs(lim[0] - 300) < 6 && Math.abs(lim[2] - 380) < 6 && lim[1] >= lim[0] && lim[1] <= lim[2], `Con límites 300–380 px: ${lim.join(' / ')} px`);
// 4) el texto nunca se sale: «…» y encoger
const fits = await page.evaluate(() => { const out = []; const cv = new OffscreenCanvas(10, 10), x = cv.getContext('2d'), k = 1, R = 38;
  for (const ov of ['shrink', 'ellipsis']) for (const ts of [60, 100, 140]) { const c = { overflow: ov, txtSize: ts, padL: 14, padR: 34, font: 'Rajdhani', barLen: 'fixed', barW: 300 };
    const net = { handle: 'un_texto_larguisimo_que_no_cabe_de_ninguna_manera_en_la_barra' }, w = pillW(x, c, net, R, k), tw = w - 2 * R - 48 * k, F = '"Rajdhani", Inter, sans-serif';
    const ft = pillFit(x, c, net.handle, tw, R, F); x.font = `800 ${ft.size}px ${F}`; out.push({ ov, ts, ok: x.measureText(ft.txt).width <= tw + 0.5, ell: ft.txt.endsWith('…'), size: +ft.size.toFixed(1) }); }
  return out; });
C.check(fits.every(f => f.ok), 'Textos larguísimos nunca se salen de la barra: ' + fits.map(f => `${f.ov}/${f.ts}%→${f.size}px${f.ell ? '…' : ''}`).join(', '));
C.check(fits.filter(f => f.ov === 'ellipsis').every(f => f.ell), '«Cortarlo con …» corta con puntos suspensivos sin encoger la letra');
// 5) tamaño del texto y márgenes cambian el largo dinámico
const big = await measure({ kind: 'red', net: 'tw', text: 'ichokytv', barLen: 'dyn', txtSize: 140 }, 2.5), pad = await measure({ kind: 'red', net: 'tw', text: 'ichokytv', barLen: 'dyn', padR: 100 }, 2.5);
C.check(big > dyn[0] + 20 && pad > dyn[0] + 50, `Tamaño de texto 140 % → ${big} px; margen final 100 px → ${pad} px (antes ${dyn[0]})`);
// 6) rotador: la barra cambia de largo con suavidad (sin saltos) al pasar de corto a largo
const rot = { kind: 'redes_rot', seq: seq(['ichokytv', 'discord.gg/JMsqCVeQXm']), sec: 3, barLen: 'dyn' }; const ws = [];
for (let t = 2.9; t <= 3.6; t += 1 / 30) ws.push(await measure(rot, t));
const jumps = ws.slice(1).map((w, i) => Math.abs(w - ws[i])), mono = ws.slice(1).every((w, i) => w >= ws[i] - 2);
C.check(ws[ws.length - 1] - ws[0] > 100 && mono && Math.max(...jumps) < 60, `Rotador: ${ws[0]} → ${ws[ws.length - 1]} px, creciendo sin saltos (máx. ${Math.max(...jumps)} px por fotograma a 30 fps)`);
const rotF = { ...rot, barLen: 'fixed', barW: 640 }; const wf = [await measure(rotF, 2.5), await measure(rotF, 3.2), await measure(rotF, 4.5)];
C.check(Math.max(...wf) - Math.min(...wf) <= 3, `Rotador fijo: siempre ${wf.join(' / ')} px`);
// 7) secuencia y barra de redes con textos cortos y largos
const sq = { kind: 'redes_seq', seq: seq(['ichokytv', 'discord.gg/JMsqCVeQXm']), sec: 2, gap: 0.2, barLen: 'dyn' }, st = ELEMENTS_D => 0;
const s1 = await measure(sq, 1.6), s2 = await measure(sq, 1.6 + (await page.evaluate(c => ELEMENTS.redes_seq._items(Object.assign({}, ELEMENTS.redes_seq.defaults, c)).step, sq)));
C.check(s2 > s1 + 100, `Secuencia: la barra del Discord (${s2} px) es más larga que la de Twitch (${s1} px)`);
const bar = await measure({ kind: 'redes_barra', seq: seq(['ichokytv', 'discord.gg/JMsqCVeQXm', 'x']), barLen: 'fixed', barW: 500 }, 1.2);
C.check(bar > 300, `Barra de redes con etiqueta de largo fijo: dibuja (${bar} px)`);
// 8) en la interfaz: los controles aparecen y la vista previa sigue dibujando en cada modo
await kitKind(page, 'redes', 'redes_rot'); await sleep(300);
for (const m of ['dyn', 'fixed', 'lim']) {
  await kitSet(page, 'redes', 'data-f', 'barLen', m); await sleep(500);
  const vis = await page.evaluate(() => ['barW', 'barMin', 'barMax'].map(k => { const e = document.querySelector(`[data-page=redes] [data-f="${k}"]`); return !!(e && e.offsetParent); }));
  const px = await page.evaluate(() => { const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
  const want = m === 'fixed' ? [true, false, false] : m === 'lim' ? [false, true, true] : [false, false, false];
  C.check(JSON.stringify(vis) === JSON.stringify(want) && px > 50, `Interfaz «${m}»: deslizadores correctos (${vis}) y la vista previa dibuja (${px})`);
  await page.screenshot({ path: path.join(OUT, `ui-${m}.png`) });
}
await browser.close(); process.exit(C.done('REDES LARGO DE BARRA'));
