// v4.10: Mascota «oscurecer cuando estoy callado» · estilos de la Lluvia de emotes + combo · Chat en pantalla · Escenas tipo mini OBS
// (marcos transparentes por dentro, transformación libre en .html / enlace / MOV, «Ver en el momento», peor caso) · ENLACES EN VIVO
// (se actualiza al guardar sin perder contadores; si se cierra la app sigue la última versión) · pre-render (bucle perfecto y menos trabajo).
// Uso: npm run build && node tools/run.mjs tools/v410.test.mjs (la parte 2 está en v410b.test.mjs)
import { ffx } from './proc.mjs';
import fs from 'fs'; import path from 'path';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v410'), C = checker(), LPORT = 52761;
const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const reDL = async () => { const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); await page.bringToFront(); };
// silueta de un lienzo: caja, centro y cuánta «masa» hay a la izquierda (para ver giros, inclinaciones y espejos)
const SHAPE = `(d,W,H)=>{ let x0=W,y0=H,x1=-1,y1=-1,n=0,sx=0,sy=0,left=0; for(let y=0;y<H;y+=2) for(let x=0;x<W;x+=2){ const a=d[(y*W+x)*4+3]; if(a>60){ n++; sx+=x; sy+=y; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } }
  if(!n) return null; const cx=sx/n; for(let y=0;y<H;y+=2) for(let x=0;x<W;x+=2) if(d[(y*W+x)*4+3]>60&&x<cx) left++; return {x0:x0/W,y0:y0/H,x1:x1/W,y1:y1/H,cx:cx/W,cy:sy/n/H,n,left:left/n}; }`;
const near = (a, b, e = 0.03) => a && b && ['x0', 'y0', 'x1', 'y1', 'cx', 'cy', 'left'].every(k => Math.abs(a[k] - b[k]) < e);
const fmtS = s => s ? `caja ${s.x0.toFixed(2)},${s.y0.toFixed(2)}–${s.x1.toFixed(2)},${s.y1.toFixed(2)} izq ${(s.left * 100).toFixed(0)} %` : 'vacío';
try {
  console.log('\n1) Mascota reactiva: «Oscurecer cuando estoy callado»');
  const rx = await page.evaluate(() => { const env = { id: 'prueba', r: 50, v: [...Array(100).fill(0), ...Array(100).fill(0.6)] };   /* 2 s callada, 2 s hablando */
    const lum = (dim, t) => { const c = Object.assign({}, ELEMENTS.mascota_rx.defaults, { kind: 'mascota_rx', rx_src: 'dibujada', rx_glow: false, rx_parts: false, rx_bounce: false, rx_pulse: false, rx_shake: false, rx_tilt: false, rx_hop: false, rx_mouth: false, pos: 'c', bg: 'alpha', rx_dim: dim, rx_dimAmt: 60, rx_brillo: 15, _env: env });
      const cv = new OffscreenCanvas(480, 270), x = cv.getContext('2d', { willReadFrequently: true }); elDraw(x, 480, 270, t, c, true); const d = x.getImageData(0, 0, 480, 270).data; let s = 0, n = 0, sat = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { s += (d[i] + d[i + 1] + d[i + 2]) / 3; sat += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); n++; } return { l: s / Math.max(1, n), sat: sat / Math.max(1, n) }; };
    return { offQ: lum(false, 1.8), offT: lum(false, 3.8), onQ: lum(true, 1.8), onT: lum(true, 3.8) }; });
  C.check(rx.onQ.l < rx.onT.l * 0.6 && rx.onQ.sat < rx.onT.sat * 0.7, `Callada: más oscura y gris (${rx.onQ.l.toFixed(0)} / sat ${rx.onQ.sat.toFixed(0)}) · hablando: brillo completo (${rx.onT.l.toFixed(0)} / sat ${rx.onT.sat.toFixed(0)})`);
  C.check(rx.onT.l >= rx.offT.l * 0.98, `Hablando brilla al menos como sin la opción (${rx.onT.l.toFixed(0)} ≥ ${rx.offT.l.toFixed(0)})`);
  C.check(Math.abs(rx.offQ.l - rx.offT.l) < rx.offT.l * 0.15, `Sin la opción no cambia el brillo (${rx.offQ.l.toFixed(0)} / ${rx.offT.l.toFixed(0)})`);
  await page.click('[data-tab=stream]'); await sleep(400); await kitKind(page, 'stream', 'mascota_rx');
  await page.evaluate(() => { const set = (k, v) => { const e = document.querySelector(`[data-page="stream"] [data-f="${k}"]`); if (!e) throw new Error('sin campo ' + k); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
    set('rx_src', 'dibujada'); set('rx_dim', true); set('rx_dimAmt', 70); set('rx_glow', false); set('rx_parts', false); }); await sleep(400);
  const [rxh] = await exportBtn(page, DL, '#stream_obs', C, 'Mascota con «oscurecer»: .html para OBS');
  { const o = await browser.newPage(); await o.setViewport({ width: 640, height: 360 }); const er = []; o.on('pageerror', e => er.push(e.message)); await o.goto(fileUrl(rxh)); await sleep(1500);
    const L = mul => o.evaluate(async mul => { for (let i = 0; i < 25; i++) { RX_LIVE.at = Date.now(); RX_LIVE.mul = mul; RX_LIVE.src = 'obs'; await new Promise(r => setTimeout(r, 60)); }
      const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200) { s += (d[i] + d[i + 1] + d[i + 2]) / 3; n++; } return s / Math.max(1, n); }, mul);
    const q = await L(0), h = await L(0.7); C.check(q < h * 0.7, `En OBS: callada ${q.toFixed(0)} → hablando ${h.toFixed(0)}`); C.check(!er.length, 'OBS sin errores ' + er.join(' | ')); await o.close(); await page.bringToFront(); }

  console.log('\n2) Lluvia de emotes: cada estilo, combo y «Simular chat»');
  const modes = ['lluvia', 'rebote', 'cruzar', 'flotar', 'aparecer', 'pop', 'globo', 'cometa', 'azar'];
  for (const m of modes) {
    const r = await page.evaluate(async m => { const c = Object.assign({}, ELEMENTS.emotes.defaults, { kind: 'emotes', mode: m, combo: 'crece', comboS: 5, trail: m === 'cometa', glow: true, bg: 'alpha', _sim: m });
      window.__emoCombo = 0; emoSimulate(14); const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d', { willReadFrequently: true }); let maxN = 0, modes = new Set(), px = 0; const t0 = performance.now();
      while (performance.now() - t0 < 4200) { const t = (performance.now() - t0) / 1000; x.clearRect(0, 0, 640, 360); elDraw(x, 640, 360, t, c, true); maxN = Math.max(maxN, window.__emoN || 0); (window.__emoModes || []).forEach(k => modes.add(k));
        if (t > 2.5 && !px) { const d = x.getImageData(0, 0, 640, 360).data; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) px++; } await new Promise(r => setTimeout(r, 16)); }
      return { maxN, modes: [...modes], px, combo: window.__emoCombo }; }, m);
    C.check(r.maxN > 0 && r.px > 0 && (m === 'azar' ? r.modes.length >= 2 : r.modes.includes(m)), `Estilo «${m}»: ${r.maxN} emotes a la vez, estilos vistos ${r.modes.join(',')} (${r.px} píxeles)`);
    if (m === 'lluvia') C.check(r.combo >= 2, `Combo: el mismo emote de varias personas seguidas crece y sale «x${r.combo}»`);
  }
  await kitKind(page, 'stream', 'emotes'); await sleep(300);
  const simBtn = await page.$$eval('[data-page="stream"] button[data-extra]', bs => bs.filter(b => /Simular chat/.test(b.textContent)).length); C.check(simBtn === 1, 'Botón «💬 Simular chat» en la Lluvia de emotes');
  const defs = await page.evaluate(() => { const d = ELEMENTS.emotes.defaults; return [d.chat, d.on_tw, d.on_yt, d.on_kick, d.cool, d.cap]; }); C.check(defs[0] === true && defs[1] && defs[2] && defs[3] && defs[4] > 0 && defs[5] > 0, 'Emotes del chat activados por defecto, todas las plataformas, espera por persona y máximo en pantalla');

  console.log('\n3) Chat en pantalla');
  const chat = await page.evaluate(() => { const c = Object.assign({}, ELEMENTS.chatbox.defaults, { kind: 'chatbox', bg: 'alpha' }); const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d', { willReadFrequently: true }); elDraw(x, 640, 360, 5, c, true);
    const d = x.getImageData(0, 0, 640, 360).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) n++; ELEMENTS.chatbox.onLive(c, { kind: 'chat', platform: 'kick', user: 'pruebaKick', message: 'hola 🎉' }, LIVE); return { n, has: typeof CHAT_LOG !== 'undefined' && CHAT_LOG.some(m => m.user === 'pruebaKick') }; });
  C.check(chat.n > 300 && chat.has, `Dibuja los mensajes de ejemplo (${chat.n} píxeles) y guarda los del chat de verdad`);

  console.log('\n4) Escenas: marcos, transformación libre, «Ver en el momento», peor caso');
  await page.click('[data-tab=escenas]'); await sleep(700);
  const ids = await page.evaluate(() => { const S = __sc.SC.S; S.layers.length = 0; S.loopL = 2; S.bg = { type: 'none' };
    const fr = __sc.add('frame:webcam'); const tx = __sc.add('text:'); tx.p.text = 'Rk7'; tx.idle = false; tx.anim = { in: 'none', out: 'none', d: 0.45 }; tx.beh = { mode: 'fixed' };
    tx.box.x = S.W * 0.55; tx.box.y = S.H * 0.08; tx.tf = { skx: 18, flipH: true }; tx.box.rot = 12; tx._dirty = true; fr.box = { x: S.W * 0.05, y: S.H * 0.45, w: S.W * 0.4, h: S.H * 0.45, rot: 0 }; fr._dirty = true; __sc.save(); __sc.all(); return { fr: fr.id, tx: tx.id, W: S.W, H: S.H }; });
  await sleep(800);
  // lo que dibuja el programa (mismo motor que el PNG)
  const app = await page.evaluate(async (SH, ids) => { await __sc.loadAll(); const RS = __sc.runtime(), W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); const f = eval(SH);
    const only = id => { const S2 = Object.assign({}, RS, { layers: RS.layers.filter(L => L.id === id) }); x.clearRect(0, 0, W, H); sceneDraw(x, W, H, S2, 5, { alpha: true }); return x.getImageData(0, 0, W, H).data; };
    const fr = only(ids.fr), L = RS.layers.find(L => L.id === ids.fr), b = L.box, k = W / ids.W, A = (px, py) => fr[(Math.round(py) * W + Math.round(px)) * 4 + 3];
    const inside = A((b.x + b.w / 2) * k, (b.y + b.h / 2) * k), edge = Math.max(...[-3, 0, 3, 6, 9, 12, 15].map(d => A((b.x + b.w / 2) * k, b.y * k + d + 30 * k)), ...[0, 3, 6, 9, 12, 15].map(d => A(b.x * k + d + 12 * k, (b.y + b.h / 2) * k)));
    const tx = f(only(ids.tx), W, H); const T = RS.layers.find(L => L.id === ids.tx), tf0 = T.tf, r0 = T.box.rot; T.tf = {}; T.box.rot = 0; const P = only(ids.tx).slice(), plain = f(P, W, H); T.tf = { flipH: true }; const F = only(ids.tx).slice();
    const cx = Math.round((T.box.x + T.box.w / 2) * k); let dm = 0, dp = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const m = 2 * cx - x; const a = F[(y * W + x) * 4 + 3], p = P[(y * W + x) * 4 + 3], q = m >= 0 && m < W ? P[(y * W + m) * 4 + 3] : 0; dm += Math.abs(a - q); dp += Math.abs(a - p); }
    T.tf = tf0; T.box.rot = r0; return { inside, edge, tx, plain, mir: dm / Math.max(1, dp) }; }, SHAPE, ids);
  C.check(app.inside === 0 && app.edge > 100, `Marco de webcam: transparente por dentro (alfa ${app.inside}) y con borde (alfa ${app.edge})`);
  C.check(app.tx && app.plain && Math.abs((app.tx.y1 - app.tx.y0) - (app.plain.y1 - app.plain.y0)) > 0.02, `Giro + inclinación cambian la capa: ${fmtS(app.tx)} vs normal ${fmtS(app.plain)}`);
  C.check(app.mir < 0.2, `Espejo H: la capa es el reflejo exacto de la normal (diferencia con el reflejo ${(app.mir * 100).toFixed(0)} % de la diferencia con la normal)`);
  await reDL(); const [sh] = await exportBtn(page, DL, '#scObs', C, 'Escena con marco y transformación: .html para OBS');
  { const o = await browser.newPage(); await o.setViewport({ width: 1280, height: 720 }); const er = []; o.on('pageerror', e => er.push(e.message)); await o.goto(fileUrl(sh)); await sleep(2500);
    const r = await o.evaluate((SH, ids) => { const f = eval(SH), c = document.getElementById('c'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, L = DATA.S.layers.find(L => L.id === ids.fr), b = L.box, k = c.width / ids.W;
      return { inside: d[(Math.round((b.y + b.h / 2) * k) * c.width + Math.round((b.x + b.w / 2) * k)) * 4 + 3], tx: f(x.getImageData(0, 0, c.width, Math.round(c.height * 0.42)).data, c.width, Math.round(c.height * 0.42)), W: c.width, H: c.height }; }, SHAPE, ids);
    const ref = await page.evaluate(async (SH, ids) => { const RS = __sc.runtime(), W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); sceneDraw(x, W, H, RS, 5, { alpha: true }); return eval(SH)(x.getImageData(0, 0, W, Math.round(H * 0.42)).data, W, Math.round(H * 0.42)); }, SHAPE, ids);
    C.check(r.inside === 0, `En OBS el marco sigue transparente por dentro (${r.inside})`);
    C.check(near(r.tx, ref), `En OBS la capa transformada sale igual que en el programa: ${fmtS(r.tx)} / ${fmtS(ref)}`); C.check(!er.length, 'OBS sin errores ' + er.join(' | ')); await o.close(); await page.bringToFront(); }
  // MOV
  await page.evaluate(() => { const e = __sc.SC.exp; e.fmt = 'mov'; e.size = 'half'; e.fps = '24'; e.vmode = 'loop'; __sc.all(); }); await sleep(400); await reDL();
  const [mov] = await exportBtn(page, DL, '#scVid', C, 'Escena con transformación: MOV');
  { const W = 1280, H = 720; const b = ffx(['-v', 'error', '-ss', '1', '-i', mov, '-frames:v', '1', '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: W * H * 4 + 1024 });
    const r = await page.evaluate((SH, arr, W, H) => eval(SH)(new Uint8Array(arr).subarray(0, W * Math.round(H * 0.42) * 4), W, Math.round(H * 0.42)), SHAPE, [...b], W, H);
    const ref = await page.evaluate(async (SH) => { const RS = __sc.runtime(), W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); sceneDraw(x, W, H, RS, 5, { alpha: true }); return eval(SH)(x.getImageData(0, 0, W, Math.round(H * 0.42)).data, W, Math.round(H * 0.42)); }, SHAPE);
    C.check(near(r, ref, 0.04), `En el MOV la capa transformada sale igual: ${fmtS(r)} / ${fmtS(ref)}`); }
  // inclinación 3D
  const tilt = await page.evaluate(async (SH) => { const RS = __sc.runtime(), T = RS.layers.find(L => L.type === 'text'), W = 1280, H = 720, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }), f = eval(SH);
    T.tf = { tiltY: 45 }; T.box.rot = 0; T._dirty = true; x.clearRect(0, 0, W, H); sceneDraw(x, W, H, Object.assign({}, RS, { layers: [T] }), 5, { alpha: true }); const a = f(x.getImageData(0, 0, W, H).data, W, H);
    T.tf = {}; T._dirty = true; x.clearRect(0, 0, W, H); sceneDraw(x, W, H, Object.assign({}, RS, { layers: [T] }), 5, { alpha: true }); const b = f(x.getImageData(0, 0, W, H).data, W, H); return { a, b }; }, SHAPE);
  C.check(tilt.a && tilt.b && (tilt.a.x1 - tilt.a.x0) < (tilt.b.x1 - tilt.b.x0) * 0.92, `Inclinación 3D (45°) estrecha la capa con perspectiva: ${fmtS(tilt.a)} vs ${fmtS(tilt.b)}`);
  // «Ver en el momento» y «Momento más grande»
  const tl = await page.evaluate(async () => { const L = __sc.add('el:sub'); __sc.sel(L.id); await new Promise(r => setTimeout(r, 400)); const q = s => document.querySelector(s); const peak = __sc.pro.peak(L._c);
    q('[data-tlb="peak"]').click(); await new Promise(r => setTimeout(r, 300)); const fp = __sc.pro.freeze[L.id]; q('[data-tlb="start"]').click(); await new Promise(r => setTimeout(r, 300)); const fs0 = __sc.pro.freeze[L.id];
    const el = elOf(L._c), D = el.dur(L._c), cv = new OffscreenCanvas(384, 216), x = cv.getContext('2d', { willReadFrequently: true }); let best = 0; const at = t => { x.clearRect(0, 0, 384, 216); elDraw(x, 384, 216, t, Object.assign({}, L._c, { bg: 'alpha' }), true); const d = x.getImageData(0, 0, 384, 216).data; let n = 0; for (let i = 3; i < d.length; i += 8) if (d[i] > 16) n++; return n; };
    for (let i = 0; i < 60; i++) best = Math.max(best, at(D * (i + 0.5) / 60)); const np = at(peak); q('[data-tlb="off"]').click(); await new Promise(r => setTimeout(r, 200)); return { peak, fp, fs0, best, np, off: __sc.pro.freeze[L.id], id: L.id }; });
  C.check(Math.abs(tl.fp - tl.peak) < 0.01 && tl.np >= tl.best * 0.85, `«Momento más grande» se queda en ${tl.peak.toFixed(2)} s, donde se ve más (${tl.np} de ${tl.best} píxeles)`);
  C.check(tl.fs0 < 0.4 && tl.off === undefined, `«Inicio» va al principio (${tl.fs0.toFixed(2)} s) y «Seguir animando» lo suelta`);
  // peor caso: una alerta encima de la guía de la webcam
  const wc = await page.evaluate(() => { const S = __sc.SC.S; S.layers = S.layers.filter(L => L.type !== 'el'); const A = __sc.add('el:sc_alertas'); __sc.addGuide('webcam'); const g = S.guides[S.guides.length - 1];
    const W1 = __sc.pro.worst().over.filter(o => o.guide).map(o => o.a + ' / ' + o.b); g.x = 10; g.y = S.H - g.h - 10; A.box = { x: S.W * 0.36, y: 60, w: A.box.w, h: A.box.h, rot: 0 };   /* lejos de todas las guías (la plantilla trae otra «Webcam» arriba a la derecha) */ A._dirty = true;
    const W2 = __sc.pro.worst().over.filter(o => o.guide && o.a === A.name).length; document.getElementById('scWorst').click(); return { W1, W2 }; });
  await sleep(600); const wtxt = await page.$eval('#scOverlap', e => e.textContent);
  C.check(wc.W1.length >= 1 && /webcam/i.test(wc.W1.join()), `Peor caso: la alerta tapa la guía de la webcam (${wc.W1.join(' · ')})`);
  C.check(wc.W2 === 0, `Al separarlas ya no hay aviso (${wc.W2})`); C.check(typeof wtxt === 'string', 'Lista de avisos visible: «' + wtxt.slice(0, 80) + '»');
  await page.screenshot({ path: path.join(OUT, 'escena_peor_caso.png') }); await page.click('#scWorst');
  const exp0 = await page.evaluate(() => __sc.obsHTML()); C.check(!/scWorst|__peakT/.test(exp0.slice(0, 2000)) && !/"freeze"/.test(exp0), 'Nada de esto entra en lo exportado');
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close();

console.log(C.fails.length ? `\nV4.10 (1/2): ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.10 (1/2): TODO OK'); process.exit(C.fails.length ? 1 : 0);
