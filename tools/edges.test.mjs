// v4.1: nada cortado por los bordes y nada congelado. Para cada tipo (menos el Contador) × temas × lienzo 2560×1440 y 1080×1920 × momentos
// (entrada, mitad de una espera larga, salida): ningún píxel visible toca el borde del lienzo; y en la espera larga dos fotogramas
// separados 2 s son distintos. Guarda hojas de capturas en test-out/edges. Uso: npm run build && node tools/edges.test.mjs [rápido]
import fs from 'fs';
import path from 'path';
import { checker, openApp } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/edges'), C = checker(), quick = process.argv.includes('rapido');
const { browser, page } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const TEMAS = quick ? ['vice', 'none'] : ['vice', 'navidad', 'lago', 'none', 'gamer', 'halloween'];
const KINDS = ['sub', 'alert', 'qr', 'red', 'redes_seq', 'redes_barra', 'redes_rot', 'comandos', 'pausa', 'meta', 'ultimo', 'shoutout', 'pregunta', 'inferior', 'ubicacion', 'noticia', 'ficha', 'nota', 'comparativa', 'llamada', 'recordatorio', 'capitulo', 'cuenta'];
const CANVAS = [[2560, 1440, '16:9'], [1080, 1920, '9:16']];
try {
  const res = await page.evaluate(async (KINDS, TEMAS, CANVAS) => {
    for (const f of ['Rajdhani', 'Inter', 'Roboto', 'Montserrat', 'Orbitron', 'Poppins']) for (const w of [500, 700, 800, 900]) await document.fonts.load(`${w} 30px "${f}"`);
    const out = { bad: [], frozen: [], n: 0, sheets: [] };
    const mk = (kind, tema, aspect) => { if (kind === 'sub') { const p = PLAT.yt; return { plat: 'yt', name: 'Choky', sub: '@iChokyTV · 1.4 K suscriptores', verified: true, b1: p.b1, b2: p.b2, theme: 'dark', font: 'Roboto', accent: '#7B5EF8', bell: true, cursor: true, confetti: true, shadow: true, dur: 12, scale: 1.3, pos: 'c', bg: 'alpha', tema, hito: '1K', countdown: true, aspect, fxSize: 30, fxGlow: 100, s_in: 'whoosh', s_click: 'mouse', s_bell: 'bell', v_in: .6, v_click: 1, v_bell: .8 }; }
      if (kind === 'alert') { const A = Object.assign(JSON.parse(JSON.stringify(ALERT_DEF)), { tema, types: { raid: { dur: 12 } } }); return Object.assign(alertFlat(A, Object.assign({ kind: 'raid', platform: 'tw' }, ALERT_SAMPLE.raid)), { aspect }); }
      const d = JSON.parse(JSON.stringify(ELEMENTS[kind].defaults || {})); const c = __kitResolve(Object.assign({ kind, fxSize: 30, fxGlow: 100, aspect, pos: 'c', offX: 0, offY: 0, scale: 1, card: 'dark', font: 'Rajdhani', bg: 'alpha' }, d, { tema, pos: 'c' }));
      for (const k of ['dur', 'hold']) if (k in c) c[k] = k === 'hold' ? 12 : Math.max(+c[k] || 0, 15); return c; };
    for (const [W, H, aspect] of CANVAS) { const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); const sheet = [];
      for (const kind of KINDS) for (const tema of TEMAS) { const c = mk(kind, tema, aspect), D = elDur(c), ts = [0.6, Math.min(D * 0.45, 7), Math.max(0.1, D - 0.35)];
        for (const t of ts) { out.n++; elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data; let edge = 0;
          for (let i = 0; i < W; i++) { if (d[i * 4 + 3] > 10) edge++; if (d[((H - 1) * W + i) * 4 + 3] > 10) edge++; } for (let j = 0; j < H; j++) { if (d[(j * W) * 4 + 3] > 10) edge++; if (d[(j * W + W - 1) * 4 + 3] > 10) edge++; }
          if (edge) out.bad.push(`${kind}/${tema}/${W}x${H} t=${t.toFixed(1)}: ${edge} px en el borde`);
          if (tema === TEMAS[0] && t === ts[1]) { const sm = new OffscreenCanvas(W / 4, H / 4); sm.getContext('2d').drawImage(cv, 0, 0, W / 4, H / 4); const b = await sm.convertToBlob(); sheet.push([kind, await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); })]); } }
        // espera larga: dos fotogramas a 2 s deben ser distintos
        const [ia, ib] = idleWin(c); if (tema === TEMAS[0] && ib - ia > 3) { const t1 = ia + (ib - ia) * 0.4; elDraw(x, W, H, t1, c, true); const a = x.getImageData(0, 0, W, H).data; elDraw(x, W, H, t1 + 2, c, true); const b = x.getImageData(0, 0, W, H).data;
          let dif = 0; for (let i = 3; i < a.length; i += 64) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i - 3] - b[i - 3]) > 8) dif++; if (dif < 20) out.frozen.push(`${kind} ${W}x${H}: ${dif}`); } }
      out.sheets.push([`${W}x${H}`, sheet]); }
    return out; }, KINDS, TEMAS, CANVAS);
  C.check(res.bad.length === 0, `${res.n} fotogramas sin nada tocando el borde` + (res.bad.length ? '\n    ' + res.bad.slice(0, 25).join('\n    ') + (res.bad.length > 25 ? `\n    … y ${res.bad.length - 25} más` : '') : ''));
  C.check(res.frozen.length === 0, 'Esperas largas: se sigue moviendo (2 s de diferencia)' + (res.frozen.length ? ': quietos → ' + res.frozen.join(', ') : ''));
  for (const [name, cells] of res.sheets) { const html = `<body style="margin:0;background:#2a2a2a;display:grid;grid-template-columns:repeat(${name.startsWith('1080') ? 8 : 5},1fr);gap:4px;font:12px Inter;color:#ddd">${cells.map(([k, d]) => `<div><img src="${d}" style="width:100%;background:repeating-conic-gradient(#3a3a3a 0 25%,#2a2a2a 0 50%) 0 0/16px 16px;outline:1px solid #000"><div>${k}</div></div>`).join('')}</body>`;
    const p2 = await browser.newPage(); await p2.setViewport({ width: 1600, height: 900 }); await p2.setContent(html); await new Promise(r => setTimeout(r, 400)); await p2.screenshot({ path: path.join(OUT, `hoja_${name}.png`), fullPage: true }); await p2.close(); }
} finally { await browser.close(); }
process.exit(C.done('BORDES'));
