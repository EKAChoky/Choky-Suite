// Prueba de Intros y escenas + Pantallas finales: stinger (tapa todo en el corte, fotograma en el nombre), bucles sin corte,
// intro que acaba quieta, pantalla final (huecos libres, guías solo en la vista previa), vídeos y OBS. Uso: npm run build && node tools/escenas.test.mjs
import fs from 'fs';
import path from 'path';
import { sleep, fileUrl, checker, isMov, probe, durOf, openApp, exportBtn, kitSet, kitKind, checkMp4Aac } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/escenas'), C = checker();
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
// dibuja un elemento con sus valores por defecto (+ cambios) y devuelve datos útiles de los píxeles
const probeEl = (kind, o, fn) => page.evaluate(async (kind, o, fn) => { const c = __kitResolve(Object.assign({ kind, aspect: '16:9', pos: 'c', scale: 1, font: 'Rajdhani', bg: 'alpha' }, JSON.parse(JSON.stringify(ELEMENTS[kind].defaults)), o));
  const W = 1920, H = 1080, mk = (t, alpha = true, extra = {}) => { const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); ELEMENTS[kind].draw(x, W, H, t, Object.assign({}, c, extra), alpha); return x.getImageData(0, 0, W, H).data; };
  const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 16) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 3] - b[i + 3]); return s / (a.length / 16); };
  return eval('(' + fn + ')')(c, mk, diff, W, H); }, kind, o, fn.toString());
try {
  console.log('\n1) Stinger');
  const cov = await probeEl('stinger', { tema: 'vice' }, (c, mk) => { const D = ELEMENTS.stinger.dur(c), d = mk(D / 2); let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) clear++; const s = mk(0.02); let vis = 0; for (let i = 3; i < s.length; i += 4) if (s[i] > 0) vis++; return { clear, vis, n: d.length / 4 }; });
  C.check(cov.clear === 0, `En el fotograma de corte tapa el 100 % de la pantalla (${cov.clear} píxeles sin tapar)`);
  C.check(cov.vis < cov.n * 0.3, 'Al principio casi no tapa nada (deja ver la escena anterior)');
  for (const tema of ['navidad', 'lago', 'none']) { const r = await probeEl('stinger', { tema }, (c, mk) => { const d = mk(ELEMENTS.stinger.dur(c) / 2); let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) clear++; return clear; }); C.check(r === 0, `Stinger ${tema}: corte sin huecos`); }
  await page.click('[data-tab=intros]'); await sleep(400); await kitSet(page, 'intros', 'data-x', 'res', '1920'); await kitSet(page, 'intros', 'data-x', 'fps', '30');
  await kitKind(page, 'intros', 'stinger'); await sleep(300);
  const [stg] = await exportBtn(page, DL, '#intros_exp', C, 'MOV stinger'); C.check(/_cut18_1920x1080_30fps/.test(path.basename(stg)) && isMov(stg), 'Nombre con el fotograma de corte (1,2 s a 30 fps → cut18): ' + path.basename(stg)); fs.rmSync(stg);
  C.check(/18|600 ms|0\.60/.test(await page.$eval('#intros_info', e => e.textContent)), 'La pestaña dice el punto de corte para OBS: ' + await page.$eval('#intros_info', e => e.textContent));
  console.log('\n2) Intro: el fondo se mueve hasta el final (v4.5.2; antes se congelaba)');
  const still = await probeEl('intro', { tema: 'vice' }, (c, mk, diff) => { const D = ELEMENTS.intro.dur(c); return diff(mk(D - 0.6), mk(D - 0.05)); });
  C.check(still > 0.5, `Los últimos 0,6 s siguen en movimiento (diferencia ${still.toFixed(3)}); el «Final quieto» opcional lo prueba v452`);
  await kitKind(page, 'intros', 'intro');
  const [intro] = await exportBtn(page, DL, '#intros_exp', C, 'Intro (MP4 con fondo)');
  const introStreams = probe(intro);
  C.check(/_fondo\.mp4$/.test(intro) && /\bcodec_name=h264\b/.test(introStreams) && Math.abs(durOf(intro) - 4.5) < 0.1,
    'Intro con fondo → MP4 h264 de 4,5 s (' + (fs.statSync(intro).size / 1048576).toFixed(1) + ' MB)');
  await checkMp4Aac(page, introStreams, C.check);
  fs.rmSync(intro);
  console.log('\n3) Escenas en bucle sin corte');
  for (const kind of ['empezando', 'vuelvo', 'findirecto']) { const r = await probeEl(kind, {}, (c, mk, diff) => { const L = c.loopLen, dt = 1 / 30; return { seam: diff(mk(L - dt), mk(0)), step: diff(mk(0), mk(dt)) }; });
    C.check(r.seam < Math.max(1.5, r.step * 3), `${kind}: el final enlaza con el principio (salto ${r.seam.toFixed(2)} vs. paso normal ${r.step.toFixed(2)})`); }
  await kitKind(page, 'intros', 'vuelvo'); await kitSet(page, 'intros', 'data-f', 'loopLen', 6); const [loop] = await exportBtn(page, DL, '#intros_exp', C, 'Bucle Vuelvo enseguida'); C.check(/h264/.test(probe(loop)) && Math.abs(durOf(loop) - 6) < 0.1, 'Bucle de 6 s en MP4'); fs.rmSync(loop);
  await kitKind(page, 'intros', 'empezando'); await kitSet(page, 'intros', 'data-x', 'persist', true);
  const at = await page.evaluate(() => { const d = new Date(Date.now() + 300000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }); await kitSet(page, 'intros', 'data-f', 'at', at);
  const [obs] = await exportBtn(page, DL, '#intros_obs', C, 'OBS Empezando pronto');
  const o = await browser.newPage(); await o.setViewport({ width: 1920, height: 1080 }); o.on('pageerror', e => C.errors.push('obs: ' + e.message)); await o.goto(fileUrl(obs)); await o.bringToFront(); await sleep(2500);
  await o.screenshot({ path: path.join(OUT, 'obs_empezando.png') }); C.check((await o.evaluate(() => cntClockLeft({ clockAt: ROWS[0].cfg.at }))) > 200, 'OBS: cuenta atrás hasta las ' + at);
  console.log('\n4) Pantalla final de YouTube');
  const z = await probeEl('endscreen', { bgMode: 'none' }, (c, mk, diff, W, H) => { const d = mk(3), Z = endZones(W, H); let bad = 0, n = 0;
    for (const v of [Z.v1, Z.v2]) for (let y = Math.round(v.y + 20); y < v.y + v.h - 20; y += 4) for (let x = Math.round(v.x + 20); x < v.x + v.w - 20; x += 4) { n++; if (d[(y * W + x) * 4 + 3] > 130) bad++; }
    for (let a = 0; a < 360; a += 5) for (let r = 0; r < Z.sub.r * 0.85; r += 6) { const x = Math.round(Z.sub.cx + Math.cos(a) * r), y = Math.round(Z.sub.cy + Math.sin(a) * r); n++; if (d[(y * W + x) * 4 + 3] > 130) bad++; } return { bad, n }; });
  C.check(z.bad === 0, `Huecos de YouTube despejados (${z.bad} de ${z.n} puntos tapados)`);
  const g = await probeEl('endscreen', {}, (c, mk, diff, W, H) => { const count = d => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 0 && d[i + 1] === 229 && d[i + 2] === 255) n++; return n; };
    return { preview: count(mk(3, false, { _live: true })), exp: count(mk(3, true)) + count(mk(3, false)) }; });
  C.check(g.preview > 500 && g.exp === 0, `Guías: ${g.preview} píxeles en la vista previa, ${g.exp} en lo exportado`);
  await page.bringToFront(); await page.click('[data-tab=finales]'); await sleep(400); await kitSet(page, 'finales', 'data-x', 'res', '1920'); await kitSet(page, 'finales', 'data-x', 'fps', '30');
  await page.screenshot({ path: path.join(OUT, 'ui_endscreen.png') });
  await kitSet(page, 'finales', 'data-f', 'dur', 5); const [es] = await exportBtn(page, DL, '#finales_exp', C, 'Pantalla final'); C.check(/h264/.test(probe(es)) && Math.abs(durOf(es) - 5) < 0.1, 'Pantalla final en MP4'); fs.rmSync(es);
  await kitKind(page, 'finales', 'gracias'); await kitSet(page, 'finales', 'data-x', 'bg', '#00FF00'); const [gr] = await exportBtn(page, DL, '#finales_exp', C, 'MP4 Gracias por ver'); C.check(/h264/.test(probe(gr)), 'MP4 h264'); fs.rmSync(gr);
  const [png] = await exportBtn(page, DL, '#finales_png', C, 'PNG Gracias por ver'); fs.copyFileSync(png, path.join(OUT, 'gracias.png'));
} finally { await browser.close(); }
process.exit(C.done('ESCENAS'));
