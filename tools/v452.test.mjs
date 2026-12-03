// v4.5.2 (arreglo rápido): 1) «Cápsula animada detrás del avatar» (Intro y fondo «Tema» de Escenas), apagada por defecto;
// 2) Contador «3D pro»: la cara y la extrusión usan exactamente las mismas posiciones (prueba de píxeles con «nada se corta» moviéndolo);
// 3) español latinoamericano («video»); 4) las pantallas no se congelan al final (dos fotogramas a 0,5 s cerca del final son distintos).
// Uso: npm run build && node tools/v452.test.mjs
import path from 'path';
import { sleep, checker, openApp } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v452'), C = checker();
const { browser, page } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
try {
  await page.evaluate(async () => { for (const f of ['Rajdhani', 'Inter', 'Bebas Neue', 'Anton']) for (const w of [700, 800, 900]) { try { await document.fonts.load(`${w} 40px "${f}"`); } catch (e) {} } });
  // ---------- 4) final sin congelar ----------
  const fr = await page.evaluate(() => { const W = 640, H = 360, a = new OffscreenCanvas(W, H), b = new OffscreenCanvas(W, H), xa = a.getContext('2d', { willReadFrequently: true }), xb = b.getContext('2d', { willReadFrequently: true });
    const mk = (k, o) => __kitResolve(Object.assign({ aspect: '16:9', scale: 1, font: 'Rajdhani' }, window.__kit.KIT[ELEMENTS[k].tab].cfg(k), { bg: 'alpha' }, o || {}));
    const diff = (c, t1, t2) => { elDraw(xa, W, H, t1, c, true); elDraw(xb, W, H, t2, c, true); const A = xa.getImageData(0, 0, W, H).data, B = xb.getImageData(0, 0, W, H).data; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) > 6) n++; return n / (W * H); };
    const out = []; for (const k of ['intro', 'empezando', 'vuelvo', 'findirecto', 'endscreen', 'gracias', 'stinger', 'stg', 'cuenta']) for (const tema of ['manada', 'vice', 'none']) for (const dur of k === 'intro' ? [3, 4.5, 6] : [null]) {
      const c = mk(k, Object.assign({ tema }, dur ? { dur } : {})), D = elDur(c), Dx = isFinite(D) ? D : 12; out.push([`${k}/${tema}${dur ? '/' + dur + 's' : ''}`, diff(c, Dx - 0.55, Dx - 0.05), diff(c, Dx - 1.05, Dx - 0.55)]); }
    // «Final quieto» 1 s: el fondo sigue, el avatar y el nombre no (zona central casi igual, el resto cambia)
    const q = mk('intro', { tema: 'manada', dur: 4.5, quieto: 1 }); elDraw(xa, W, H, 3.7, q, true); elDraw(xb, W, H, 4.4, q, true); const A = xa.getImageData(W / 2 - 40, H / 2 - 100, 80, 70).data, B = xb.getImageData(W / 2 - 40, H / 2 - 100, 80, 70).data;
    let same = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) < 12 && Math.abs(A[i + 1] - B[i + 1]) < 12) same++;
    return { out, quieto: { all: diff(q, 3.7, 4.4), centre: same / (A.length / 4) } }; });
  const frozen = fr.out.filter(([, d1, d2]) => d1 * 230400 < 40 || d2 * 230400 < 40);   // al menos 40 píxeles distintos
  C.check(frozen.length === 0, `Nada se congela al final (${fr.out.length} casos: Intro 3/4,5/6 s, Empezando, Pausa, Final, Pantalla final, Gracias, Transición, Stinger, Cuenta × 3 temas): ` + (frozen.length ? 'CONGELADOS ' + frozen.map(f => `${f[0]} ${(f[1] * 100).toFixed(2)} %`).join(', ') : fr.out.map(f => `${f[0]} ${(f[1] * 100).toFixed(1)} %`).slice(0, 6).join(' · ') + '…'));
  C.check(fr.quieto.all > 0.01 && fr.quieto.centre > 0.85, `«Final quieto» 1 s: el fondo sigue (${(fr.quieto.all * 100).toFixed(1)} % cambia) y el avatar queda quieto (${(fr.quieto.centre * 100).toFixed(0)} % igual en el centro)`);
  // ---------- 1) cápsula detrás del avatar ----------
  const cap = await page.evaluate(() => { const W = 640, H = 360, o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true }), h = () => { const d = x.getImageData(0, 0, W, H).data; let s = 0; for (let i = 0; i < d.length; i += 4) s = (s * 31 + d[i] + d[i + 1] * 3) >>> 0; return s; };
    const def = window.__kit.KIT.intros.cfg('intro').capsula; const c0 = __kitResolve(Object.assign({ aspect: '16:9' }, window.__kit.KIT.intros.cfg('intro'), { bg: 'alpha', tema: 'vice' }));
    elDraw(x, W, H, 1.5, c0, true); const h0 = h(); elDraw(x, W, H, 1.5, Object.assign({}, c0, { capsula: true }), true); const h1 = h();
    const T = THEMES.vice; x.clearRect(0, 0, W, H); scThemeBack(x, W, H, T, 3, null, 1, {}, { capsula: false }); const s0 = h(); x.clearRect(0, 0, W, H); scThemeBack(x, W, H, T, 3, null, 1, {}, { capsula: true }); const s1 = h();
    return { def, intro: h0 !== h1, scene: s0 !== s1, field: !!(ELEMENTS.intro.fields.find(f => f.k === 'capsula')) }; });
  await page.click('.tab[data-tab="escenas"]'); await sleep(500);
  const scOpt = await page.evaluate(async () => { const s = [...document.querySelectorAll('#scBg select')].find(x => [...x.options].some(o => o.value === 'theme')); if (s) { s.value = 'theme'; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); } return document.getElementById('scBg') ? document.getElementById('scBg').innerHTML.includes('Cápsula animada detrás del avatar') || 'falta' : 'sin panel'; });
  C.check(cap.def === false && cap.field && cap.intro && cap.scene && scOpt === true, `«Cápsula animada detrás del avatar»: apagada por defecto, en la Intro y en el fondo «Tema» de Escenas (cambia el dibujo al marcarla) · panel de Escenas: ${scOpt}`);
  // ---------- 2) Contador 3D pro alineado ----------
  await page.click('.tab[data-tab="contador"]'); await sleep(500);
  const al = await page.evaluate(async () => { const K = window.__kit.KIT.contador, b = [...document.querySelectorAll('[data-page="contador"] button')].find(x => /MrBeast/.test(x.textContent)); b.click(); await new Promise(r => setTimeout(r, 150));
    const base = K.job('alpha').cfg, W = 1280, H = 720, out = [];
    const mask = (c, t) => { const o = new OffscreenCanvas(W, H), x = o.getContext('2d', { willReadFrequently: true }); elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 128 ? 1 : 0; return m; };
    for (const [lab, extra, t] of [['3D pro', {}, 2.0], ['3D pro + inclinación 12°', { skew: 12 }, 2.5], ['3D pro + dígitos que ruedan', { roll: true }, 1.4], ['3D pro + tamaño 60 (encaje fuerte)', { tam: 60 }, 3.0]]) {
      const common = Object.assign({}, base, extra, { pro3d: true, exOn: true, glOn: false, stOn: false, shOn: false, rgbOn: false, boxOn: false, innerGlow: false, gradOn: false, camZoom: false, fx_punch: false, fx_flash: false, fx_wave: false, fx_confetti: false, fx_sparks: false, sweepIdle: false, mblur: false, c1: '#FFFFFF' });
      const F = mask(Object.assign({}, common, { exD: 0 }), t), E = mask(Object.assign({}, common, { exD: 1, c1: 'rgba(0,0,0,0)', c2: 'rgba(0,0,0,0)' }), t), f = fitPlan(common, W, H);
      let best = [0, 0, 0], nF = 0; for (const v of F) nF += v;
      for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) { let hit = 0, nE = 0; for (let y = 10; y < H - 10; y += 2) for (let x = 10; x < W - 10; x += 2) { const e = E[y * W + x]; nE += e; if (e && F[(y - dy) * W + (x - dx)]) hit++; } const iou = hit / Math.max(1, nE); if (iou > best[0]) best = [iou, dx, dy]; }
      out.push({ lab, iou: +best[0].toFixed(3), dx: best[1], dy: best[2], nF, fit: f ? [+f.s.toFixed(3), Math.round(f.dx), Math.round(f.dy)] : null }); }
    return out; });
  const ok3 = al.filter(a => a.nF > 1000 && a.iou > 0.9 && Math.abs(a.dx) <= 4 && Math.abs(a.dy) <= 4 && a.dy >= 0);
  C.check(ok3.length === al.length, 'Contador 3D pro: la extrusión es la cara desplazada solo su paso (mismas letras, misma posición): ' + al.map(a => `${a.lab}: coincide ${(a.iou * 100).toFixed(1)} % con desplazamiento (${a.dx},${a.dy}) px · encaje ${JSON.stringify(a.fit)}`).join(' | '));
  // ---------- 3) «video» ----------
  const txt = await page.evaluate(() => document.body.innerText + ' ' + JSON.stringify(Object.values(ELEMENTS).map(e => [e.label, e.hint, e.defaults, (e.fields || []).map(f => f.label)])));
  C.check(!/v[íÍ]deo/i.test(txt) && /video/i.test(txt) && !/m[óo]vil/i.test(txt) && /¡MIRA ESTE VIDEO!/.test(txt), 'Español latinoamericano: «video» (¡MIRA ESTE VIDEO!), sin «vídeo» ni «móvil»');
} finally { await browser.close(); }
process.exit(C.done('V4.5.2'));
