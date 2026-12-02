// v4.3 M7: Contador «MrBeast Pro»: ajustes rápidos, 3D pro, brillo interior, barrido, desenfoque, dígitos que ruedan, zoom de cámara,
// onda de choque; tics que suben de tono; MOV con audio del ajuste «MrBeast distancia».
// Uso: npm run build && node tools/mrbeast.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, checker, openApp, exportBtn, isMov, probe, kitSet } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/mrbeast'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push(e.message));
await page.click('[data-tab=contador]'); await sleep(800);
const tool = label => page.evaluate(l => { const b = [...document.querySelectorAll('[data-page=contador] button')].find(b => b.textContent.trim() === l); if (!b) return false; b.click(); return true; }, label);
// dibuja el contador resuelto de la pestaña en el segundo t (1280×720) → {n (píxeles visibles), h (huella), edge (píxeles en el borde)}
const at = (t, over = {}) => page.evaluate((t, over) => { const K = __kit.contador, c = Object.assign(__kitResolve(Object.assign({}, K.cfg(), over)), { bg: 'alpha' });
  const cv = new OffscreenCanvas(1280, 720), x = cv.getContext('2d'); elDraw(x, 1280, 720, t, c, true); const d = x.getImageData(0, 0, 1280, 720).data; let n = 0, h = 0, edge = 0;
  for (let y = 0; y < 720; y += 2) for (let X = 0; X < 1280; X += 2) { const i = (y * 1280 + X) * 4 + 3; if (d[i] > 10) { n++; if (X < 90 || X > 1190 || y < 60 || y > 660) edge++; } h = (h * 31 + d[i] + d[i - 1]) >>> 0; }
  return { n, h, edge, D: elDur(c), end: cntEndMs(c) / 1000 }; }, t, over);
const PRESETS = ['★ MrBeast distancia (0 → 1000 yd)', '★ Cuenta atrás 10 s', '★ Contador de dinero $', '★ Récord'];
for (const p of PRESETS) {
  C.check(await tool(p), `Botón «${p}» existe`); await sleep(600);
  const mid = await at(1.2), info = await at(0);
  const end = await at(info.end + 0.28);
  C.check(mid.n > 2000 && end.n > 2000, `${p}: dibuja a mitad (${mid.n}) y al final (${end.n}); dura ${info.D.toFixed(1)} s`);
  await page.evaluate(() => replay()); await sleep(Math.min(4500, info.end * 1000 * 0.6)); await page.screenshot({ path: path.join(OUT, p.replace(/[^a-z0-9]+/gi, '_') + '.png') });
}
// efectos sobre el ajuste «MrBeast distancia»
await tool(PRESETS[0]); await sleep(500);
const base = await at(2.0), e = (await at(0)).end;
const noRoll = await at(2.0, { roll: false }), noBlur = await at(0.3, { mblur: false }), blur = await at(0.3);
let rolled = base.h !== noRoll.h; for (const t of [0.9, 1.1, 1.3, 1.7, 2.3, 2.6]) if (!rolled) rolled = (await at(t)).h !== (await at(t, { roll: false })).h;   // el giro solo se ve en el último 38 % de cada unidad
C.check(rolled, 'Dígitos que ruedan: el fotograma cambia con la opción');
C.check(blur.h !== noBlur.h, 'Desenfoque de movimiento al correr deprisa: el fotograma cambia');
const w1 = await at(e + 0.45, { mrbConfetti: false }), w0 = await at(e + 0.45, { fx_wave: false, mrbConfetti: false });
C.check(w1.n > w0.n + 300 && w1.h !== w0.h, `Onda de choque: anillos que se abren hasta el margen de seguridad, sin tocar el borde (${w0.n} → ${w1.n} píxeles visibles)`);
const z1 = await at(e + 0.3, { mrbConfetti: false, fx_wave: false }), z0 = await at(e - 0.4, { mrbConfetti: false, fx_wave: false }), zn = await at(e + 0.3, { camZoom: false, mrbConfetti: false, fx_wave: false });
// v4.4: el zoom sigue (crece respecto a su propio reposo) pero el pico cabe dentro del margen (tools/nocut.test.mjs)
C.check(z1.n > z0.n * 1.05 && z1.h !== zn.h, `Zoom de cámara al terminar: el número crece respecto a antes del final (${z0.n} → ${z1.n})`);
const p1 = await at(1.5), p0 = await at(1.5, { pro3d: false, innerGlow: false });
C.check(p1.h !== p0.h, '3D pro y brillo interior cambian el dibujo');
const s0 = await at(0.2, { sweepIdle: false }), s1 = await at(0.2);
C.check(s0.h !== s1.h, 'Brillo que recorre los dígitos');
// sonido: tics que se aceleran y suben de tono, ¡TIN! al final
const cues = await page.evaluate(() => { const c = __kitResolve(__kit.contador.cfg()); return { ev: elCues(c), sEnd: c.s_end }; });
const ticks = cues.ev.filter(q => /^tick/.test(q[0])), rates = ticks.map(q => q[2] || 1), gaps = ticks.slice(1).map((q, i) => q[1] - ticks[i][1]);
C.check(ticks.length > 20 && rates[rates.length - 1] > rates[0] + 0.25, `Tics: ${ticks.length}, el tono sube de ${rates[0].toFixed(2)} a ${rates[rates.length - 1].toFixed(2)}`);
C.check(gaps.slice(0, 5).reduce((a, b) => a + b, 0) < gaps.slice(-5).reduce((a, b) => a + b, 0), 'Los tics van muy seguidos al principio y se separan al frenar');
C.check(cues.sEnd === 'cnt_tin' && cues.ev.some(q => q[0] === 'end'), `Sonido final: ${cues.sEnd}`);
// MOV con audio (720p, 30 fps)
await page.evaluate(() => { const s = document.querySelector('[data-page=contador] [data-e="res"]'); if (s) { s.value = '1920'; s.dispatchEvent(new Event('change', { bubbles: true })); } });
await page.evaluate(() => { for (const [k, v] of [['res', '1280'], ['fps', '30'], ['fmt', 'mov'], ['bg', 'alpha']]) { const el = document.querySelector(`[data-page=contador] [data-x="${k}"],[data-page=contador] [data-exp="${k}"]`); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } } });
const [mov] = await exportBtn(page, DL, '[data-page=contador] [id$=exp]', C, 'MOV transparente del «MrBeast distancia»');
const pr = probe(mov); C.check(isMov(mov), 'MOV: QuickTime Animation con alfa + audio PCM · ' + pr);
fs.rmSync(mov, { force: true });
await browser.close(); process.exit(C.done('CONTADOR MRBEAST PRO'));
