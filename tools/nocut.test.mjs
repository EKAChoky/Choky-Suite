// v4.4 M0: NADA SE CORTA NUNCA. Para cada tipo de cada pestaña (menos las pantallas completas con fondo propio), varios temas,
// los presets del Contador (con sus finales: zoom de cámara, golpe, MrBeast, confeti, ondas) y las entradas/salidas del Saludo,
// dibuja MUCHOS fotogramas de toda la animación en 2560×1440 y 1080×1920 y falla si un solo píxel visible (alfa > 3 de 255, más de un 1,5 %) toca el borde del lienzo.
// También mide cuánto entra cada elemento en el margen de seguridad (informativo) y guarda capturas del peor fotograma.
// Uso: npm run build && node tools/nocut.test.mjs [rapido]
import fs from 'fs';
import path from 'path';
import { checker, openApp, sleep } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/nocut'), C = checker(), quick = process.argv.includes('rapido');
// Toda la matriz se dibuja en una sola llamada CDP; el límite de run.mjs sigue siendo de 10 min.
const { browser, page } = await openApp(OUT, {}, { protocolTimeout: 540000 });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
// presets del Contador, leídos de la propia pestaña (botones ★)
await page.click('.tab[data-tab="contador"]'); await sleep(500);
const presets = await page.evaluate(async () => { const K = window.__kit.KIT.contador, out = [];
  const btns = [...document.querySelectorAll('[data-page="contador"] button')].filter(b => b.textContent.trim().startsWith('★'));
  for (const b of btns) { b.click(); await new Promise(r => setTimeout(r, 80)); const c = K.job('alpha').cfg; out.push([b.textContent.trim(), JSON.parse(JSON.stringify(c))]); }
  return out; });
C.check(presets.length >= 4, `Presets del Contador leídos: ${presets.map(p => p[0]).join(' | ')}`);
try {
  const res = await page.evaluate(async (presets, quick) => {
    for (const f of ['Rajdhani', 'Inter', 'Roboto', 'Montserrat', 'Orbitron', 'Poppins', 'Bebas Neue', 'Anton']) for (const w of [500, 700, 800, 900]) { try { await document.fonts.load(`${w} 30px "${f}"`); } catch (e) {} }
    const TEMAS = quick ? ['vice', 'none'] : ['vice', 'navidad', 'none', 'halloween', 'arcade'];
    const base = (kind, tema, aspect, extra) => { const d = JSON.parse(JSON.stringify(ELEMENTS[kind].defaults || {}));
      const c = __kitResolve(Object.assign({ kind, fxSize: 30, fxGlow: 100, aspect, pos: 'c', offX: 0, offY: 0, scale: 1, card: 'dark', font: 'Rajdhani', bg: 'alpha' }, d, { tema, pos: 'c' }, extra || {})); return c; };
    const cases = [];   // [nombre, cfg(aspect)]
    const sub = (tema, aspect) => { const p = PLAT.yt; return { plat: 'yt', name: 'Choky', sub: '@iChokyTV · 1.4 K suscriptores', verified: true, b1: p.b1, b2: p.b2, theme: 'dark', font: 'Roboto', accent: '#7B5EF8', bell: true, cursor: true, confetti: true, shadow: true, dur: 8, scale: 1.6, pos: 'c', bg: 'alpha', tema, hito: '1K', countdown: true, aspect, fxSize: 60, fxGlow: 150, s_in: 'whoosh', s_click: 'mouse', s_bell: 'bell', v_in: .6, v_click: 1, v_bell: .8 }; };
    const KINDS = Object.keys(ELEMENTS).filter(k => !ELEMENTS[k].full && k !== 'scene' && !k.startsWith('sc_') && k !== 'alert' && k !== 'alertx' && k !== 'sub' && k !== 'contador');
    for (const tema of TEMAS) {
      cases.push([`sub/${tema}`, a => sub(tema, a)]);
      for (const ty of ['follow', 'sub', 'raid', 'gift']) cases.push([`alerta-${ty}/${tema}`, a => { const A = Object.assign(JSON.parse(JSON.stringify(ALERT_DEF)), { tema }); return Object.assign(alertFlat(A, Object.assign({ kind: ty, platform: 'tw' }, ALERT_SAMPLE[ty] || {})), { aspect: a }); }]);
      for (const k of KINDS) cases.push([`${k}/${tema}`, a => base(k, tema, a)]);
      cases.push([`contador/${tema}`, a => base('contador', tema, a)]);
    }
    for (const mo of ['drop', 'rise', 'pop', 'slide', 'glitch']) for (const pos of ['c', 'tl', 'br']) cases.push([`saludo-${mo}-${pos}`, a => base('saludo', 'vice', a, { motion: mo, pos })]);
    for (const [n, c0] of presets) for (const tema of ['none', 'vice']) { cases.push([`contador «${n}»/${tema}`, a => Object.assign({}, c0, { aspect: a, tema, bg: 'alpha' })]);
      cases.push([`contador «${n}» + zoom + golpe + ondas + tam 60/${tema}`, a => { const c = Object.assign({}, c0, { aspect: a, tema, bg: 'alpha', camZoom: true, fx_punch: true, fx_wave: true, fx_flash: true, fx_confetti: true, fx_sparks: true, tam: 60, shake: 20, fin: c0.fin || '¡LO CONSEGUIMOS!' }); ELEMENTS.contador.resolve(c); return c; }]); }
    const out = { bad: [], n: 0, worst: [], shots: [] };
    for (const [W, H, aspect] of [[2560, 1440, '16:9'], [1080, 1920, '9:16']]) { const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }), m = Math.round(Math.min(W, H) * FIT_MARGIN);
      for (const [name, mk] of cases) { let c; try { c = mk(aspect); } catch (e) { out.bad.push(`${name}: no se pudo crear (${e.message})`); continue; }
        let D = elDur(c); if (!isFinite(D)) D = 12; const ts = []; const Dc = Math.min(D, 14), step = quick ? 1 / 8 : 1 / 15;
        for (let t = 0; t < Dc; t += step) ts.push(t); if (D > Dc) for (let t = Math.max(Dc, D - 3); t < D; t += step) ts.push(t);
        let edgeMax = 0, worstT = -1, intr = 0;
        for (const t of ts) { out.n++; try { elDraw(x, W, H, t, c, true); } catch (e) { out.bad.push(`${name} ${W}x${H} t=${t.toFixed(2)}: error ${e.message}`); break; }
          let edge = 0; const top = x.getImageData(0, 0, W, 1).data, bot = x.getImageData(0, H - 1, W, 1).data, lef = x.getImageData(0, 0, 1, H).data, rig = x.getImageData(W - 1, 0, 1, H).data;
          for (let i = 3; i < top.length; i += 4) { if (top[i] > 3) edge++; if (bot[i] > 3) edge++; } for (let i = 3; i < lef.length; i += 4) { if (lef[i] > 3) edge++; if (rig[i] > 3) edge++; }
          if (edge > edgeMax) { edgeMax = edge; worstT = t; } }
        if (edgeMax) { out.bad.push(`${name} ${W}x${H}: ${edgeMax} px en el borde (t=${worstT.toFixed(2)})`);
          if (out.shots.length < 12) { elDraw(x, W, H, worstT, c, true); const sm = new OffscreenCanvas(W / 4, H / 4); sm.getContext('2d').drawImage(cv, 0, 0, W / 4, H / 4); const b = await sm.convertToBlob(); out.shots.push([`${name} ${W}x${H} t=${worstT.toFixed(2)}`, await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); })]); } }
      } }
    // capturas de muestra: el final del preset MrBeast distancia (pico del zoom)
    for (const [W, H, aspect] of [[2560, 1440, '16:9'], [1080, 1920, '9:16']]) { const [n, c0] = presets[0]; const c = Object.assign({}, c0, { aspect, bg: 'alpha' }), e = cntEndMs(c) / 1000;
      const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d'); for (const dt of [0.12, 0.25, 0.6]) { elDraw(x, W, H, e + dt, c, true); const sm = new OffscreenCanvas(W / 4, H / 4); sm.getContext('2d').drawImage(cv, 0, 0, W / 4, H / 4); const b = await sm.convertToBlob();
        out.shots.push([`MrBeast distancia ${W}x${H} final+${dt}s`, await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); })]); } }
    return out; }, presets, quick);
  C.check(res.bad.length === 0, `${res.n} fotogramas: nada toca el borde` + (res.bad.length ? '\n    ' + res.bad.slice(0, 40).join('\n    ') + (res.bad.length > 40 ? `\n    … y ${res.bad.length - 40} más` : '') : ''));
  const html = `<body style="margin:0;background:#2a2a2a;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font:13px Inter;color:#ddd">${res.shots.map(([k, d]) => `<div><img src="${d}" style="width:100%;background:repeating-conic-gradient(#3a3a3a 0 25%,#2a2a2a 0 50%) 0 0/16px 16px;outline:1px solid #f0f"><div>${k}</div></div>`).join('')}</body>`;
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1500, height: 900 }); await p2.setContent(html); await sleep(400); await p2.screenshot({ path: path.join(OUT, 'nocut.png'), fullPage: true }); await p2.close();
} finally { await browser.close(); }
process.exit(C.done('NUNCA CORTADO'));
