// v4.3.2: Saludo y Créditos con temas completos (+ Temas dinámicos), y Créditos con modos por sección
// («Rodar» / «Aparecer y desaparecer»), páginas, tiempos y que nada se corta. También el .html de OBS con creditos-data.js.
// Uso: npm run build && node tools/temas432.test.mjs   (capturas en test-out/temas432)
import fs from 'fs';
import path from 'path';
import { startFakeSB } from './fake-sb.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/temas432'), C = checker(), PORT = 18093;
const sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '', src: 'auto' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
await page.click('[data-tab=stream]'); await sleep(600);
const SHOTS = path.join(OUT, 'capturas'); fs.mkdirSync(SHOTS, { recursive: true });
// dibuja un elemento con la cfg de la pestaña + cambios, en un lienzo W×H a t s, sobre gris (para ver la transparencia); guarda PNG
async function render(kind, over, t, W, H, file, live = false) {
  const url = await page.evaluate(async (kind, over, t, W, H, live) => { await document.fonts.ready; const K = window.__kit.KIT.stream, c = window.__kit.kitResolve(Object.assign(K.cfg(kind), over)); if (live) c._live = true;
    const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d'); elDraw(x, W, H, t, c, true);
    const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d'); g.fillStyle = '#2a2a33'; g.fillRect(0, 0, W, H); g.drawImage(cv, 0, 0); return o.toDataURL('image/png'); }, kind, over, t, W, H, live);
  fs.writeFileSync(path.join(SHOTS, file), Buffer.from(url.split(',')[1], 'base64')); }
const THEMES3 = ['none', 'vice', 'navidad', 'arcade'];

// ---------- SALUDO con temas ----------
await kitKind(page, 'stream', 'saludo');
for (const tm of THEMES3) await render('saludo', { tema: tm }, 2.6, 1920, 1080, `saludo-${tm}.png`, true);
const sal = await page.evaluate(() => { const K = window.__kit.KIT.stream, b = window.__kit.kitResolve(K.cfg('saludo')), d = {};
  for (const tm of ['none', 'vice', 'navidad', 'arcade']) { const c = Object.assign({}, b, { tema: tm }); d[tm] = { themed: salThemed(c), motion: salMotion(c) }; }
  d.mine = salThemed(Object.assign({}, b, { tema: 'vice', colorMode: 'mine' })); d.def = { colorMode: b.colorMode, motion: b.motion, maxOn: b.maxOn };
  // ¿cambian de verdad los colores? píxel medio de la píldora con y sin tema
  const px = tm => { const c = Object.assign({}, b, { tema: tm, _live: false }), cv = new OffscreenCanvas(1920, 1080), x = cv.getContext('2d'); elDraw(x, 1920, 1080, 3, c, true); const a = x.getImageData(0, 0, 1920, 1080).data; let r = 0, g = 0, bb = 0, n = 0; for (let i = 0; i < a.length; i += 64) if (a[i + 3] > 200) { r += a[i]; g += a[i + 1]; bb += a[i + 2]; n++; } return [r / n | 0, g / n | 0, bb / n | 0, n]; };
  d.px = { none: px('none'), vice: px('vice'), navidad: px('navidad') }; return d; });
C.check(sal.def.colorMode === 'auto' && sal.def.motion === 'auto' && sal.def.maxOn === 3, `Saludo: por defecto colores «del tema», entrada «del tema» y 3 a la vez (${JSON.stringify(sal.def)})`);
C.check(!sal.none.themed && sal.none.motion === 'drop', 'Saludo: con «Ninguno» es el de siempre (sin tema, cae desde arriba)');
C.check(sal.vice.themed && sal.vice.motion === 'slide' && sal.navidad.motion === 'drop' && sal.arcade.motion === 'glitch', `Saludo: cada tema trae su entrada (${sal.vice.motion}, ${sal.navidad.motion}, ${sal.arcade.motion})`);
C.check(!sal.mine, 'Saludo: «Siempre los míos» no deja que el tema cambie los colores');
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
C.check(dist(sal.px.none, sal.px.vice) > 40 && dist(sal.px.none, sal.px.navidad) > 40 && dist(sal.px.vice, sal.px.navidad) > 40, `Saludo: los colores cambian con el tema (${JSON.stringify(sal.px)})`);

// Saludo en OBS: tema Vice + Temas dinámicos con fecha simulada de Navidad, 3 a la vez y sonido en cada saludo
{ await kitSet(page, 'stream', 'data-f', 'src', 'both'); await kitSet(page, 'stream', 'data-f', 'cooldown', 0);
  await page.click('[data-page="stream"] .chip[data-t="vice"]'); await sleep(200); await kitSet(page, 'stream', 'data-x', 'obsDyn', true); await sleep(300);
  const [html] = await exportBtn(page, DL, '#stream_obs', C, 'saludo con tema: .html para OBS');
  const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); ob.on('pageerror', e => C.errors.push('saludo obs: ' + e.message));
  await ob.goto(fileUrl(html) + '#date-2026-12-23'); await ob.bringToFront(); await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  const chat = (u, m) => sb.emit('Twitch', 'ChatMessage', { message: { displayName: u, message: m }, user: { name: u } });
  chat('Ana', 'hola'); await sleep(250); chat('Beto', 'buenas'); await sleep(250); chat('Caro', 'holi'); await sleep(2600);
  const st = await ob.evaluate(() => ({ tema: (window.__ultimo || {}).tema, act: SAL_RT.act.length, cues: (window.__cues || []).length }));
  await ob.screenshot({ path: path.join(SHOTS, 'saludo-obs-dinamico-navidad.png'), omitBackground: true });
  C.check(st.tema === 'navidad', `Saludo: «Temas dinámicos» pone el tema de la fiesta en OBS (${st.tema})`);
  C.check(st.act === 3 && st.cues === 3, `Saludo: 3 a la vez con tema y suena cada uno (${st.act} en pantalla, ${st.cues} sonidos)`);
  await ob.close(); await kitSet(page, 'stream', 'data-x', 'obsDyn', false); await page.click('[data-page="stream"] .chip[data-t="none"]'); await sleep(200); }

// ---------- CRÉDITOS con temas ----------
await kitKind(page, 'stream', 'creditos'); await sleep(300);
for (const tm of THEMES3) { await render('creditos', { tema: tm }, 5.5, 1920, 1080, `creditos-${tm}-h.png`); await render('creditos', { tema: tm, aspect: '9:16' }, 5.5, 1080, 1920, `creditos-${tm}-v.png`); }
await render('creditos', { tema: 'vice', who: 'mascot' }, 1.8, 1920, 1080, 'creditos-vice-mascota-marco.png');
const crt = await page.evaluate(() => { const K = window.__kit.KIT.stream, b = window.__kit.kitResolve(K.cfg('creditos')), o = {};
  o.rows = b.secs.map(r => r.key).join(','); o.def = { colorMode: b.colorMode, hStyle: b.hStyle, modes: [...new Set(b.secs.map(r => r.mode))].join(',') };
  for (const tm of ['none', 'vice', 'navidad', 'arcade']) { const c = Object.assign({}, b, { tema: tm }), C2 = crCols(c); o[tm] = { hs: crHStyle(c, C2.T), fT: C2.fT, bg: C2.bg, azu: C2.azu, themed: !!C2.T }; }
  // la v4.3 (7 secciones + «Leyenda» y «Más activo» sueltos) se convierte sola
  const old = crRows({ secs: CR_SECS.map(([k, t]) => ({ on: k !== 'canjes', key: k, title: t })), legend: false, chatTop: true });
  o.old = old.map(r => r.key + (r.on ? '' : '-')).join(','); return o; });
C.check(crt.rows === 'title,legend,raids,subs,regalos,apoyos,seguidores,canjes,top,chat,cierre', `Créditos: 11 secciones en orden, también Título, Leyenda, Más activo y Cierre (${crt.rows})`);
C.check(crt.def.colorMode === 'auto' && crt.def.modes === 'roll' && crt.none.hs === 'line' && !crt.none.themed && crt.none.fT === 'Orbitron', `Créditos: sin tema es tu rollo de siempre (todo rueda, títulos con línea, Orbitron)`);
C.check(crt.vice.hs === 'neon' && crt.vice.fT === 'Montserrat' && crt.navidad.hs === 'pill' && crt.arcade.hs === 'neon' && crt.arcade.fT === 'Orbitron' && crt.vice.bg !== crt.navidad.bg, `Créditos: cada tema trae sus títulos, fuente y fondo (${JSON.stringify([crt.vice, crt.navidad, crt.arcade])})`);
C.check(crt.old === 'title,legend-,raids,subs,regalos,apoyos,seguidores,canjes-,top,chat,cierre', `Créditos: los ajustes de la v4.3 se convierten solos (${crt.old})`);

// ---------- CRÉDITOS: secuencia mezclada ----------
const MIX = [{ key: 'title', mode: 'show', tr: 'zoom', tin: 0.8, hold: 2.5, tout: 0.8 }, { key: 'legend', mode: 'roll' }, { key: 'raids', mode: 'roll' }, { key: 'subs', mode: 'roll', vel: 220 }, { key: 'regalos', mode: 'roll' }, { key: 'apoyos', mode: 'roll' },
  { key: 'seguidores', mode: 'show', tr: 'type', per: 2, tin: 1, hold: 1.5, tout: 0.6 }, { key: 'canjes', mode: 'roll' }, { key: 'top', mode: 'show', tr: 'blur', hold: 2 }, { key: 'chat', mode: 'roll' }, { key: 'cierre', mode: 'show', tr: 'fade' }];
await page.evaluate(MIX => { const K = window.__kit.KIT.stream, rows = MIX.map(m => Object.assign(crRowDef(m.key), m)); K.setFields({ secs: rows, tema: 'vice' }); }, MIX); await sleep(400);
for (const [W, H, tag] of [[1920, 1080, 'h'], [1080, 1920, 'v']]) {
  const r = await page.evaluate((W, H) => { const K = window.__kit.KIT.stream, c = window.__kit.kitResolve(K.cfg('creditos')), P = crPlan(c, W, H), segs = P.segs, cv = new OffscreenCanvas(8, 8).getContext('2d'), probs = [];
    const types = segs.map(s => s.type).join(',');
    // tiempos: rollo→página cuando el rollo ya casi salió; página→página sin solaparse; página→rollo empieza al salir la página
    segs.forEach((s, i) => { const n = segs[i + 1]; if (!n) return;
      if (s.type === 'roll' && n.type === 'show') { const o = crOffAt(s, n.t0 - s.t0), bottom = H - o + s.total; if (bottom > H * 0.12 + 2) probs.push(`seg ${i}: el rollo aún se ve (${bottom | 0}px) cuando aparece la página`); }
      if (s.type === 'show' && n.type === 'show' && n.t0 < s.t0 + s.tin + s.hold + s.tout - 1e-6) probs.push(`seg ${i}: dos páginas a la vez`);
      if (s.type === 'show' && n.type === 'roll' && Math.abs(n.t0 - (s.t0 + s.tin + s.hold)) > 1e-6) probs.push(`seg ${i}: el rollo no empieza al salir la página`); });
    // nada se corta: todas las primitivas dentro de la pantalla (las páginas con su escala)
    let maxX = 0, minX = W;
    segs.forEach((s, i) => { const out = []; s.ops.forEach(op => op.fn(out, op.y)); const sf = s.type === 'show' ? Math.min(1, H * 0.84 / Math.max(1, s.h)) : 1;
      if (s.type === 'show' && s.h * sf > H * 0.84 + 1) probs.push(`página ${i} demasiado alta`);
      out.forEach(o => { let a, b; if (typeof o.s === 'string') { cv.font = o.f; if ('letterSpacing' in cv) cv.letterSpacing = (o.ls || 0) + 'px'; const w = cv.measureText(o.s).width; const al = o.al || (o.center ? 'center' : 'left'); a = al === 'center' ? o.x - w / 2 : al === 'right' ? o.x - w : o.x; b = a + w; }
        else if (o.dot) { a = o.x - o.r; b = o.x + o.r; } else if (o.box || o.deco) { a = o.x; b = o.x + o.w; } else if (o.line) { a = o.x - o.w / 2; b = o.x + o.w / 2; } else return;
        a = W / 2 + (a - W / 2) * sf; b = W / 2 + (b - W / 2) * sf; minX = Math.min(minX, a); maxX = Math.max(maxX, b); if (a < -1 || b > W + 1) probs.push(`seg ${i}: «${o.s || 'caja'}» se sale (${a | 0}…${b | 0})`); }); });
    // la velocidad propia de «subs» (220 px/s a 1080p) cambia la velocidad del rollo cuando pasa por el centro
    const run = segs.find(s => s.type === 'roll' && s.segs.length > 1), sps = run ? [...new Set(run.segs.map(g => Math.round(g.sp)))] : [];
    const tm = crTimes(c, W, H); return { types, probs, minX: minX | 0, maxX: maxX | 0, sps, end: +P.end.toFixed(2), D: +tm.D.toFixed(2), t0s: segs.map(s => +s.t0.toFixed(2)) }; }, W, H);
  C.check(r.types === 'show,roll,show,show,show,roll,show,roll,show', `Créditos ${tag}: título aparece → rueda → «Nuevos» en 3 páginas → rueda → «Más activo» aparece → chat rueda → cierre (${r.types})`);
  C.check(!r.probs.length, `Créditos ${tag}: tiempos encadenados y nada se corta (x ${r.minX}…${r.maxX} de ${W})${r.probs.length ? ': ' + r.probs.join('; ') : ''}`);
  C.check(r.sps.length >= 2, `Créditos ${tag}: «Suscriptores» rueda a su propia velocidad (${r.sps.join(' / ')} px/s)`);
  C.check(r.D > r.end + 6, `Créditos ${tag}: termina a los ${r.end} s y se desvanece (dura ${r.D} s)`);
  // capturas a lo largo de la secuencia
  const ts = [1.6, r.t0s[1] + 4, r.t0s[2] + 0.5, r.t0s[2] + 1.6, r.t0s[3] + 1.5, r.t0s[6] + 1.2, r.t0s[7] + 3, r.t0s[8] + 1.5];
  for (const [i, t] of ts.entries()) await render('creditos', { aspect: tag === 'v' ? '9:16' : '16:9' }, t, W, H, `creditos-mezcla-${tag}-${i + 1}-t${t.toFixed(1)}.png`);
}
// pinta de verdad: hay texto en cada momento clave
const lit = await page.evaluate(() => { const K = window.__kit.KIT.stream, c = window.__kit.kitResolve(K.cfg('creditos')), P = crPlan(c, 1920, 1080), res = [];
  for (const s of P.segs) { const t = s.type === 'show' ? s.t0 + s.tin + 0.1 : s.t0 + 3; const cv = new OffscreenCanvas(480, 270), x = cv.getContext('2d'); c.bgMode = 'trans'; elDraw(x, 480, 270, t, c, true);
    const a = x.getImageData(0, 0, 480, 270).data; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 60) n++; res.push(n); } return res; });
C.check(lit.every(n => n > 150), `Créditos: cada parte de la secuencia se ve en pantalla (${lit.join(', ')} píxeles)`);

// ---------- CRÉDITOS en OBS con creditos-data.js (secuencia mezclada y tema) ----------
{ const CRDIR = path.join(OUT, 'creditos'); fs.mkdirSync(CRDIR, { recursive: true }); fs.copyFileSync(path.resolve('reference/creditos/creditos-data.js'), path.join(CRDIR, 'creditos-data.js'));
  const [html] = await exportBtn(page, DL, '#stream_obs', C, 'Créditos (mezcla + tema): .html para OBS');
  const mine = path.join(CRDIR, 'Creditos_OBS.html'); fs.copyFileSync(html, mine);
  const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); ob.on('pageerror', e => C.errors.push('creditos obs: ' + e.message));
  await ob.goto(fileUrl(mine)); await sleep(1200);
  const d = await ob.evaluate(() => { const c = ROWS[0].cfg, P = crPlan(Object.assign({}, c, { _live: true }), innerWidth * (devicePixelRatio || 1), innerHeight * (devicePixelRatio || 1));
    return { has: !!window.CREDITOS, n: (window.CREDITOS && window.CREDITOS.chat || []).length, plays: (window.__plays || []).length, types: P.segs.map(s => s.type).join(','), tema: c.tema }; });
  C.check(d.has && d.n > 3 && d.plays === 1 && d.tema === 'vice', `Créditos OBS: lee creditos-data.js (${d.n} del chat), tema ${d.tema} y empieza solo`);
  C.check(/^show,roll/.test(d.types) && d.types.includes('show,roll,show'), `Créditos OBS: secuencia mezclada con tus datos reales (${d.types})`);
  await sleep(1300); await ob.screenshot({ path: path.join(SHOTS, 'creditos-obs-titulo.png') }); await sleep(4500); await ob.screenshot({ path: path.join(SHOTS, 'creditos-obs-rodando.png') });
  const a = await ob.screenshot({ encoding: 'base64' }); await sleep(1200); const b = await ob.screenshot({ encoding: 'base64' }); C.check(a !== b, 'Créditos OBS: se mueve');
  await ob.close(); }

await browser.close(); sb.stop?.(); process.exit(C.done('TEMAS v4.3.2'));
