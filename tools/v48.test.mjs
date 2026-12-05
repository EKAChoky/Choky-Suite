// v4.8: MASCOTA REACTIVA (voz de un WAV de prueba, exacto por fotograma; OBS falso con InputVolumeMeters y reconexión; micrófono
// falso de Chrome) · LLUVIA DE EMOTES (emotes falsos de Twitch y Kick + emoji, imagen que falla, !lluvia, 500 emotes a 60 fps) ·
// LISTA DE EVENTOS (orden, recarga, cambio de día) · JARRA · SUBATHON · capas de Escenas. Capturas en test-out/qa48/.
// Uso: npm run build && node tools/v48.test.mjs
import { ffx } from './proc.mjs';
import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'child_process';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';
import { startFakeOBS } from './fake-obs.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet, probe, requireChrome } from './kit-helpers.mjs';
const exe = requireChrome();
const OUT = path.resolve('test-out/v48'), QA = path.resolve('test-out/qa48'), C = checker(), PSB = 18098, POBS = 14455, PASS = 'secreto123';
fs.mkdirSync(QA, { recursive: true });
const sb = await startFakeSB({ port: PSB }); let obs = await startFakeOBS({ port: POBS, password: PASS });
const { browser, page, DL } = await openApp(OUT, { chokyEmbedPass: '1', chokySB: { host: '127.0.0.1', port: PSB, endpoint: '/', password: '', src: 'auto' }, chokyOBSWS: { host: '127.0.0.1', port: POBS, password: PASS } });
page.on('pageerror', e => C.errors.push('app: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebSocket/.test(m.text())) C.errors.push('app: ' + m.text()); });
const reDL = async () => { const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); await page.bringToFront(); };
const raw = (f, t, w, h) => ffx(['-v', 'error', '-ss', String(t), '-i', f, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: w * h * 4 + 1024 });
const mad = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i + 3] - b[i + 3]) + Math.abs(a[i] - b[i]); return s / (a.length / 4); };
// WAV de prueba (48 kHz mono): silencio · voz (sílabas) · silencio · grito · silencio
function wav() { const SR = 48000, D = 4.5, n = SR * D, b = Buffer.alloc(44 + n * 2), w = (o, s) => b.write(s, o);
  w(0, 'RIFF'); b.writeUInt32LE(36 + n * 2, 4); w(8, 'WAVE'); w(12, 'fmt '); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); w(36, 'data'); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = i / SR; let a = 0.001 * Math.sin(i * 12.9898);
    if (t > 1.2 && t < 2.6) a = (0.25 + 0.2 * Math.abs(Math.sin(t * Math.PI * 4))) * Math.sin(2 * Math.PI * 220 * t);
    if (t > 3.2 && t < 3.8) a = 0.95 * Math.sin(2 * Math.PI * 330 * t);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, a)) * 32767), 44 + i * 2); } return b; }
const shots = [];
const cvShot = async (label, sel = '#cv') => shots.push([label, await page.$eval(sel, c => c.toDataURL('image/png'))]);
const sheet = async (name, list, w = 420) => { const html = '<body style="margin:0;background:#333;font:13px sans-serif;color:#fff">' + list.map(([n, u]) => `<div style="display:inline-block;margin:3px;vertical-align:top"><img src="${u}" style="width:${w}px;background:repeating-conic-gradient(#555 0 25%,#444 0 50%) 0 0/16px 16px"><br>${n}</div>`).join('') + '</body>';
  const p2 = await browser.newPage(); await p2.setViewport({ width: 1320, height: 900 }); await p2.setContent(html); await sleep(400); await p2.screenshot({ path: path.join(QA, name), fullPage: true }); await p2.close(); await page.bringToFront(); };
// abre un .html de OBS; imágenes de emotes «de internet» servidas aquí (una falla a propósito)
const EMO_PNG = async (col) => Buffer.from(await page.evaluate(async col => { const c = new OffscreenCanvas(56, 56), x = c.getContext('2d'); x.fillStyle = col; x.beginPath(); x.arc(28, 28, 26, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(18, 18, 8, 8); x.fillRect(32, 18, 8, 8); const b = await c.convertToBlob({ type: 'image/png' }); return Array.from(new Uint8Array(await b.arrayBuffer())); }, col));
const PNG_TW = await EMO_PNG('#9146FF'), PNG_KICK = await EMO_PNG('#53FC18');
async function openObs(file, vp = { width: 1280, height: 720 }) { const ob = await browser.newPage(); await ob.setViewport(vp); const errs = []; ob.on('pageerror', e => errs.push(e.message));
  await ob.setRequestInterception(true);
  ob.on('request', r => { const u = r.url(); if (/static-cdn\.jtvnw\.net/.test(u)) return r.respond({ status: 200, contentType: 'image/png', body: PNG_TW }); if (/files\.kick\.com/.test(u)) return r.respond({ status: 200, contentType: 'image/png', body: PNG_KICK });
    if (/^https?:/.test(u)) return r.abort(); return r.continue(); });
  await ob.goto(fileUrl(file)); await ob.bringToFront(); return { ob, errs }; }
const pixels = (ob) => ob.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
try {
  await page.click('[data-tab=stream]'); await sleep(500);
  for (const k of ['mascota_rx', 'emotes', 'eventos', 'jarra', 'subathon']) { await kitKind(page, 'stream', k); await sleep(2600); await cvShot('Vista previa: ' + k); }

  console.log('\n1) Mascota reactiva: video con mi audio (WAV de prueba), exacto por fotograma');
  await kitKind(page, 'stream', 'mascota_rx'); await kitSet(page, 'stream', 'data-x', 'res', '1280'); await kitSet(page, 'stream', 'data-x', 'fps', '30'); await sleep(300);
  const wavB = wav(); fs.writeFileSync(path.join(OUT, 'voz_prueba.wav'), wavB);
  const env = await page.evaluate(async u8 => { const ab = await new AudioContext().decodeAudioData(new Uint8Array(u8).buffer); const e = __rxEnvelope(ab); const at = t => e.v[Math.floor(t * e.r)]; return { n: e.v.length, sil: at(0.6), talk: at(2.0), shout: at(3.5) }; }, Array.from(wavB));
  C.check(env.n === 450 && env.sil < 0.01 && env.talk > 0.2 && env.shout > 0.9, `Nivel del audio cada 10 ms: silencio ${env.sil}, voz ${env.talk}, grito ${env.shout}`);
  const t0 = Date.now(); await page.evaluate(u8 => window.__rxExportFile(new File([new Uint8Array(u8)], 'voz_prueba.wav', { type: 'audio/wav' })), Array.from(wavB));
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 600000, polling: 250 });
  const mt = await page.$eval('#mTitle', e => e.textContent); await page.click('#mClose'); await sleep(1500);
  const mov = fs.readdirSync(DL).filter(f => /^MascotaReactiva_voz_prueba.*\.mov$/.test(f)).map(f => path.join(DL, f))[0];
  C.check(mt === 'Guardado ✓' && !!mov, `Exportar con mi audio: ${mt} ${mov ? path.basename(mov) : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  if (mov) { const pr = probe(mov), dur = +((/duration=([\d.]+)/.exec(pr) || [])[1] || 0), [w, h] = [1280, 720];
    C.check(/qtrle/.test(pr) && /pcm_s16le/.test(pr) && Math.abs(dur - 4.5) < 0.1, `MOV con alfa y con TU audio dentro, ${dur.toFixed(2)} s (el audio dura 4,5 s)`);
    const f = t => raw(mov, t, w, h), s1 = f(0.6), s2 = f(0.9), tk = f(2.0), sh = f(3.5), dS = mad(s1, s2), dT = mad(s1, tk), dG = mad(s1, sh);
    C.check(dT > dS * 3 && dG > dS * 3 && dT > 1, `Callada casi no cambia (${dS.toFixed(2)}); hablando (${dT.toFixed(2)}) y gritando (${dG.toFixed(2)}) cambia mucho`);
    fs.copyFileSync(mov, path.join(QA, 'mascota_reactiva_con_audio.mov')); fs.rmSync(mov); }
  // exacto por fotograma: el mismo instante da la misma imagen, se dibuje en el orden que sea
  const det = await page.evaluate(() => { const c = Object.assign({}, ELEMENTS.mascota_rx.defaults, { kind: 'mascota_rx', _env: { r: 100, v: Array.from({ length: 300 }, (_, i) => i > 100 && i < 200 ? 0.5 : 0.001), id: 'det' } });
    const cv = new OffscreenCanvas(640, 360), x = cv.getContext('2d'), g = t => { ELEMENTS.mascota_rx.draw(x, 640, 360, t, c, true); return x.getImageData(0, 0, 640, 360).data.slice(); };
    const a = g(1.5); g(0.2); g(2.7); const b = g(1.5); let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d; });
  C.check(det === 0, 'Exacto por fotograma: el mismo instante da la misma imagen aunque se dibujen otros antes');

  console.log('\n2) Mascota reactiva en OBS: obs-websocket falso (con contraseña), nivel del micro y reconexión');
  await page.click('[data-tab=ajustes]'); await sleep(300); await page.click('#obsTest'); await sleep(4200);
  const ost = await page.evaluate(() => [document.getElementById('obsStatus').textContent, document.getElementById('obsInputs').textContent, document.querySelectorAll('#obsInputsDL option').length]);
  C.check(/Conectado/.test(ost[0]) && /Shure MV7/.test(ost[1]) && ost[2] === 3, `Ajustes → OBS: conecta con contraseña y lista las entradas (${ost[1].slice(0, 90)})`);
  await reDL(); await page.click('[data-tab=stream]'); await sleep(300); await kitKind(page, 'stream', 'mascota_rx'); await kitSet(page, 'stream', 'data-f', 'rx_input', 'Shure MV7'); await sleep(300);
  const [rxHtml] = await exportBtn(page, DL, '#stream_obs', C, 'Mascota reactiva: .html para OBS');
  { const src = fs.readFileSync(rxHtml, 'utf8'); C.check(/"obsws":\{"host":"127.0.0.1","port":14455/.test(src), 'El .html lleva la conexión con OBS (host y puerto)'); }
  const { ob, errs } = await openObs(rxHtml); await ob.waitForFunction(() => window.__obsws === 'connected', { timeout: 15000 }).catch(() => {});
  C.check(await ob.evaluate(() => window.__obsws) === 'connected', 'El .html se conecta a OBS (contraseña correcta)');
  const lvl = async (map, ms = 900) => { const end = Date.now() + ms; while (Date.now() < end) { obs.levels(map); await sleep(50); } return ob.evaluate(() => RX_LIVE.mul); };
  const quiet = await lvl({ 'Mic/Aux': 0.6 }); const qShot = await ob.screenshot({ encoding: 'base64', omitBackground: true });
  const loud = await lvl({ 'Shure MV7': 0.6 }); const lShot = await ob.screenshot({ encoding: 'base64', omitBackground: true });
  C.check(quiet < 0.01 && loud > 0.5, `Usa la entrada elegida («Shure MV7»): otra entrada no la mueve (${quiet.toFixed(3)}), la suya sí (${loud.toFixed(2)})`);
  C.check(qShot !== lShot, 'La mascota cambia cuando hablas por el micro elegido');
  fs.writeFileSync(path.join(QA, 'obs_mascota_hablando.png'), Buffer.from(lShot, 'base64'));
  await obs.stop(); await sleep(2500); const off = await ob.evaluate(() => [window.__obsws, RX_LIVE.mul]); await sleep(2000);
  const idlePx = await pixels(ob); C.check(off[0] !== 'connected' && idlePx > 500 && !errs.length, `Sin OBS: se queda en reposo y sigue dibujando (${off[0]}, ${idlePx} px), sin errores ${errs.join(' | ')}`);
  obs = await startFakeOBS({ port: POBS, password: PASS }); await ob.waitForFunction(() => window.__obsws === 'connected', { timeout: 20000 }).catch(() => {});
  const back = await ob.evaluate(() => window.__obsws); const again = back === 'connected' ? await lvl({ 'Shure MV7': 0.5 }) : 0;
  C.check(back === 'connected' && again > 0.4, `Reconexión: OBS vuelve y el .html se conecta solo (${back}, nivel ${again.toFixed(2)})`);
  await ob.close(); await page.bringToFront();
  // contraseña equivocada: no se rompe, avisa y se queda en reposo
  { await page.evaluate(() => { localStorage.setItem('chokyOBSWS', JSON.stringify({ host: '127.0.0.1', port: 14455, password: 'mala' })); }); await page.reload(); await sleep(1200);
    await page.click('[data-tab=ajustes]'); await sleep(300); await page.click('#obsTest'); await sleep(2500);
    C.check(/contraseña/.test(await page.$eval('#obsStatus', e => e.textContent)), 'Contraseña equivocada: lo dice en Ajustes («' + (await page.$eval('#obsStatus', e => e.textContent)).slice(0, 70) + '»)');
    await page.evaluate(p => localStorage.setItem('chokyOBSWS', JSON.stringify({ host: '127.0.0.1', port: 14455, password: p })), PASS); await page.reload(); await sleep(1200); }

  console.log('\n3) Mascota reactiva en la vista previa con el micrófono (micrófono falso de Chrome)');
  { const b2 = await puppeteer.launch({ headless: true, executablePath: exe, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    const p2 = await b2.newPage(); await p2.setViewport({ width: 1300, height: 1000 }); await p2.goto(fileUrl('dist/BotonesSuscripcion.html')); await sleep(1200);
    await p2.click('[data-tab=stream]'); await sleep(300); await p2.click('[data-page="stream"] [data-kind="mascota_rx"]'); await sleep(400);
    const bi = await p2.$$eval('[data-page="stream"] [data-extra]', bs => bs.findIndex(b => /micrófono/.test(b.textContent) && !b.hidden)); await p2.click(`[data-page="stream"] [data-extra="${bi}"]`); await sleep(800);
    let mx = 0; for (let i = 0; i < 40; i++) { mx = Math.max(mx, await p2.evaluate(() => RX_LIVE.mul)); await sleep(100); }   /* el micro falso pita a ratos */
    const m = await p2.evaluate(mx => [RX_LIVE.src, mx, window.__rxMic(), document.getElementById('stream_st').textContent], mx);
    C.check(m[0] === 'mic' && m[1] > 0.01 && m[2], `Micrófono encendido en la vista previa (nivel ${(+m[1]).toFixed(3)}) «${String(m[3]).slice(0, 60)}»`); await b2.close(); }

  console.log('\n4) Lluvia de emotes con el Streamer.bot falso (Twitch + Kick + emoji, imagen que falla, !lluvia)');
  await reDL(); await page.click('[data-tab=stream]'); await sleep(300); await kitKind(page, 'stream', 'emotes'); await kitSet(page, 'stream', 'data-f', 'cool', 0); await sleep(300);
  const [emoHtml] = await exportBtn(page, DL, '#stream_obs', C, 'Lluvia de emotes: .html para OBS');
  { const { ob, errs } = await openObs(emoHtml, { width: 1920, height: 1080 }); await sleep(3500);
    const n0 = await ob.evaluate(() => window.__emoN || 0);
    sb.emit('Twitch', 'ChatMessage', { message: { message: 'Kappa Kappa PogChamp jaja 😂🔥', emotes: [{ name: 'Kappa', imageUrl: 'https://static-cdn.jtvnw.net/emoticons/v2/25/default/dark/2.0' }, { name: 'Kappa', imageUrl: 'https://static-cdn.jtvnw.net/emoticons/v2/25/default/dark/2.0' }, { name: 'PogChamp', imageUrl: 'https://static-cdn.jtvnw.net/emoticons/v2/88/default/dark/2.0' }] }, user: { name: 'charlatan' } });
    sb.emit('Kick', 'ChatMessage', { message: { message: 'hola [emote:37226:KEKW] [emote:39261:kickHype]' }, user: { name: 'kicker' } });
    sb.emit('Twitch', 'ChatMessage', { message: { message: 'este falla', emotes: [{ name: 'Roto', imageUrl: 'https://cdn.fallido.example/roto.png' }] }, user: { name: 'otro' } });
    await sleep(1500); const st = await ob.evaluate(() => ({ n: window.__emoN, imgs: [...EMO_IMG.entries()].map(([u, e]) => [u.split('/')[2], e.ok]) }));
    C.check(st.n - n0 >= 7, `Caen los emotes del chat: 3 de Twitch, 2 de Kick y 2 emoji (${st.n - n0} nuevos)`);
    C.check(st.imgs.some(([h, ok]) => h === 'static-cdn.jtvnw.net' && ok === 1) && st.imgs.some(([h, ok]) => h === 'files.kick.com' && ok === 1) && st.imgs.some(([h, ok]) => h === 'cdn.fallido.example' && ok === -1), `Imágenes de Twitch y Kick cargadas; la que falla usa la estrella del tema (${st.imgs.map(x => x.join(':')).join(', ')})`);
    await ob.screenshot({ path: path.join(QA, 'obs_lluvia_chat.png'), omitBackground: true });
    sb.custom({ choky: 'lluvia', emote: 'Kappa', count: 60, user: 'Choky' }); await sleep(2500); const n2 = await ob.evaluate(() => window.__emoN);
    C.check(n2 > st.n + 30, `!lluvia Kappa (acción choky_lluvia.cs): cae una lluvia de 60 (a la vez: ${n2})`);
    sb.emit(...SAMPLE.giftbomb); await sleep(1200); const n3 = await ob.evaluate(() => window.__emoN); C.check(n3 >= n2, `Bomba de regalos → explosión grande con la mascota (${n3} a la vez)`);
    await ob.screenshot({ path: path.join(QA, 'obs_lluvia_evento.png'), omitBackground: true });
    C.check(!errs.length, 'Lluvia en OBS sin errores ' + errs.join(' | ')); await ob.close(); await page.bringToFront(); }
  // Carga de 500 emotes en 1920×1080, con presupuesto de 60 fps en hardware.
  const perf = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl && gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    const skip = !gl ? 'WebGL no disponible' :
      /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(renderer) ? renderer : '';
    const c = Object.assign({}, ELEMENTS.emotes.defaults, { kind: 'emotes', cap: 600, life: 15, size: 6, _persist: true });
    const x = new OffscreenCanvas(1920, 1080).getContext('2d');
    const inObs = window.__inObs;
    window.__inObs = true;
    try {
      for (const emote of ['🎉', '😂', '🔥', '❤️', '👏', '⭐']) EMO_Q.push({ kind: 'lluvia', emote, count: 100 });
      for (let t = 0; t < 6; t += 1 / 60) ELEMENTS.emotes.draw(x, 1920, 1080, t, c, true);
      const n = window.__emoN;
      if (skip) return { n, skip };
      const ts = [];
      for (let i = 1; i <= 120; i++) {
        const start = performance.now();
        ELEMENTS.emotes.draw(x, 1920, 1080, 6 + i / 60, c, true);
        x.getImageData(0, 0, 1, 1); // espera a que termine el dibujo
        ts.push(performance.now() - start);
      }
      ts.sort((a, b) => a - b);
      return { n, avg: ts.reduce((a, b) => a + b, 0) / ts.length, p95: ts[Math.floor(ts.length * 0.95)] };
    } finally {
      window.__inObs = inObs;
    }
  });
  C.check(perf.n >= 500, `Carga: ${perf.n} emotes a la vez en 1920×1080`);
  if (perf.skip) console.log(`  SKIP Rendimiento a 60 fps: ${perf.skip}`);
  else C.check(perf.p95 < 16.7, `Rendimiento: ${perf.avg.toFixed(1)} ms de media y ${perf.p95.toFixed(1)} ms el p95 por fotograma (60 fps = 16,7 ms)`);

  console.log('\n5) Lista de eventos: orden, recarga y cambio de día');
  await reDL(); await kitKind(page, 'stream', 'eventos'); await sleep(300);
  const [evHtml] = await exportBtn(page, DL, '#stream_obs', C, 'Lista de eventos: .html para OBS');
  { let { ob, errs } = await openObs(evHtml); await sleep(2500);
    for (const k of ['follow', 'sub', 'bits', 'raid', 'kicks', 'superchat']) { sb.emit(...SAMPLE[k]); await sleep(350); } await sleep(1500);
    const it = await ob.evaluate(() => LIVE.evl.items.map(i => i.kind + ':' + i.user));
    C.check(it.slice(0, 6).join(',') === 'superchat:Generoso,kicks:FanKick,raid:AmigoStreamer,bits:BitsMan,sub:Laurita,follow:Pepito', 'El más nuevo primero: ' + it.slice(0, 6).join(', '));
    await ob.screenshot({ path: path.join(QA, 'obs_lista_eventos.png'), omitBackground: true });
    await ob.reload(); await sleep(2000); const it2 = await ob.evaluate(() => (LIVE.evl ? LIVE.evl.items : []).length);
    C.check(it2 === 6, `Se guarda al recargar la fuente (${it2} eventos)`);
    await ob.evaluate(() => { const k = Object.keys(localStorage).find(x => /^chokyLIVE_/.test(x) && /evl/.test(localStorage.getItem(x))); const d = JSON.parse(localStorage.getItem(k)); d.evl.day = '2020-1-1'; localStorage.setItem(k, JSON.stringify(d)); }); await ob.reload(); await sleep(2000);
    const n3 = await ob.evaluate(() => evlItems({}, 0).length); C.check(n3 === 0, 'Día nuevo (6:00): empieza de cero');
    C.check(!errs.length, 'Lista de eventos sin errores ' + errs.join(' | ')); await ob.close(); await page.bringToFront(); }

  console.log('\n6) Jarra de apoyos y Temporizador subathon');
  await reDL(); await kitKind(page, 'stream', 'jarra'); await sleep(300); const [jarHtml] = await exportBtn(page, DL, '#stream_obs', C, 'Jarra: .html para OBS');
  { const { ob, errs } = await openObs(jarHtml); await sleep(2000); sb.emit(...SAMPLE.bits); sb.emit(...SAMPLE.sub); sb.emit(...SAMPLE.kicks); await sleep(1500);
    const j = await ob.evaluate(() => LIVE.jar && LIVE.jar.n); C.check(j === 5 + 5 + 1, `Monedas: 500 bits = 5, una sub = 5, 100 Kicks = 1 → ${j}`);
    await sleep(800); await ob.screenshot({ path: path.join(QA, 'obs_jarra.png'), omitBackground: true }); C.check(!errs.length, 'Jarra sin errores ' + errs.join(' | ')); await ob.close(); await page.bringToFront(); }
  await kitKind(page, 'stream', 'subathon'); await sleep(300); const [sbtHtml] = await exportBtn(page, DL, '#stream_obs', C, 'Subathon: .html para OBS');
  { const { ob, errs } = await openObs(sbtHtml); await sleep(2000); const left = () => ob.evaluate(() => LIVE.sbt ? (LIVE.sbt.paused ? LIVE.sbt.rem : LIVE.sbt.end - Date.now()) / 1000 : null);
    sb.emit(...SAMPLE.follow); await sleep(600); const a = await left(); sb.emit(...SAMPLE.sub); await sleep(600); const b = await left();
    C.check(a > 7100 && b - a > 55 && b - a < 62, `Empieza en 2 h y una sub suma 1 min (${Math.round(a)} → ${Math.round(b)} s)`);
    sb.custom({ choky: 'subathon', op: 'pausa' }); await sleep(1500); const p1 = await left(); await sleep(1200); const p2 = await left();
    sb.custom({ choky: 'subathon', op: 'suma', min: 10, user: 'Choky' }); await sleep(600); const p3 = await left(); sb.custom({ choky: 'subathon', op: 'sigue' }); await sleep(1500); const p4 = await left();
    C.check(p1 === p2 && Math.round(p3 - p2) === 600 && p4 < p3, `!subathon pausa (se para), +10 (suma 600 s) y sigue (vuelve a bajar): ${Math.round(p2)} → ${Math.round(p3)} → ${Math.round(p4)}`);
    await ob.reload(); await sleep(1500); const p5 = await left(); C.check(Math.abs(p5 - p4) < 6, `Se guarda al recargar (${Math.round(p5)} s)`);
    await ob.screenshot({ path: path.join(QA, 'obs_subathon.png'), omitBackground: true }); C.check(!errs.length, 'Subathon sin errores ' + errs.join(' | ')); await ob.close(); await page.bringToFront(); }

  console.log('\n7) Escenas: capas nuevas');
  await reDL(); await page.click('[data-tab=escenas]'); await sleep(600);
  await page.evaluate(() => { const S = __sc.newScene('Directo 4.8', '1920'); S.guides = []; __sc.store().scenes[S.id] = S; __sc.open(S.id); ['el:mascota_rx', 'el:emotes', 'el:eventos', 'el:jarra', 'el:subathon'].forEach(k => __sc.add(k)); }); await sleep(2500);
  const nl = await page.evaluate(() => __sc.SC.S.layers.map(L => L.c.kind).join(',')); C.check(nl === 'mascota_rx,emotes,eventos,jarra,subathon', 'Las 5 capas nuevas en una escena: ' + nl);
  await cvShot('Escenas: las 5 capas nuevas', '#scCv');
  const [scHtml] = await exportBtn(page, DL, '#scObs', C, 'Escena con las capas nuevas: .html para OBS');
  { const { ob, errs } = await openObs(scHtml); await ob.waitForFunction(() => window.__obsws === 'connected', { timeout: 15000 }).catch(() => {}); sb.emit(...SAMPLE.sub); await sleep(2500);
    const s = await ob.evaluate(() => ({ obs: window.__obsws, sb: window.__sb, e: window.__scene.errors, ev: LIVE.evl && LIVE.evl.items.length }));
    C.check(s.obs === 'connected' && /connected/.test(s.sb) && !s.e.length && !errs.length && s.ev >= 1, `La escena se conecta a OBS y a Streamer.bot y recibe eventos (${s.obs}, ${s.sb}, ${s.ev} evento) ${s.e.concat(errs).join(' | ')}`);
    await ob.screenshot({ path: path.join(QA, 'obs_escena_48.png'), omitBackground: true }); await ob.close(); await page.bringToFront(); }
  await sheet('v48_vistas_previas.png', shots);
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close(); await sb.stop(); await obs.stop().catch(() => {});
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
console.log(C.fails.length ? `\nV4.8: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.8: TODO OK'); process.exit(C.fails.length ? 1 : 0);
