// Prueba de Alertas con un Streamer.bot FALSO (tools/fake-sb.mjs) en el puerto 18080 (no molesta a tu Streamer.bot real del 8080).
// Exporta el .html de alertas desde la app, lo abre como OBS y comprueba: conexión + suscripción, orden, sin solaparse,
// eventos desconocidos ignorados, comandos (esquina, saltar), #test-… y reconexión tras reiniciar el servidor.
// Uso: npm run build && node tools/alerts.test.mjs
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';

const PORT = 18080, OUT = path.resolve('test-out/alerts'), DL = path.join(OUT, 'downloads');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(DL, { recursive: true });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const fileUrl = p => 'file:///' + path.resolve(p).split(path.sep).join('/');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; const check = (ok, msg) => { console.log((ok ? '  OK  ' : '  FALLO ') + msg); if (!ok) fails.push(msg); };
const errors = [];
let sb = await startFakeSB({ port: PORT });
const browser = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 300000, args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  // ---------- 1) la app: ajustes, probar conexión y exportar el .html ----------
  console.log('\n1) App: Streamer.bot en Ajustes y exportar alertas');
  const app = await browser.newPage(); await app.setViewport({ width: 1300, height: 950 });
  app.on('pageerror', e => errors.push('app: ' + e.message)); app.on('dialog', d => d.accept());
  const cdp = await app.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await app.goto(fileUrl('dist/BotonesSuscripcion.html'));
  await app.evaluate(port => { localStorage.clear(); localStorage.setItem('chokySB', JSON.stringify({ host: '127.0.0.1', port, endpoint: '/', password: '' }));
    const types = {}; ['follow', 'sub', 'raid', 'member', 'giftbomb', 'bits', 'superchat'].forEach(k => types[k] = { dur: 2.5 }); localStorage.setItem('chokyAlerts', JSON.stringify({ types })); }, PORT);
  await app.reload(); await sleep(800);
  await app.click('[data-tab=ajustes]'); await app.click('#sbTest');
  await app.waitForFunction(() => /Conectado/.test(document.getElementById('sbStatus').textContent), { timeout: 15000 });
  const st = await app.$eval('#sbStatus', e => e.textContent); check(/1\.0\.1/.test(st) && /Twitch/.test(st) && /Kick/.test(st) && /YouTube/.test(st), 'Probar conexión: ' + st);
  sb.emit(...SAMPLE.follow); await app.waitForFunction(() => /Pepito/.test(document.getElementById('sbLast').textContent), { timeout: 5000 });
  check(true, 'La app recibe el follow: ' + await app.$eval('#sbLast', e => e.textContent));
  await app.click('#sbStop'); await sleep(300);
  await app.click('[data-tab=alertas]'); await sleep(300);
  await app.screenshot({ path: path.join(OUT, 'app_alertas.png') });
  await app.click('#alObs');
  await app.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 60000 });
  check(await app.$eval('#mTitle', e => e.textContent) === 'Guardado ✓', 'Exportar alertas para OBS: ' + await app.$eval('#mMsg', e => e.textContent));
  let html = ''; for (let i = 0; i < 50 && !html; i++) { await sleep(200); html = fs.readdirSync(DL).find(f => f.endsWith('.html')) || ''; }
  check(!!html, 'Archivo: ' + html); const htmlPath = path.join(DL, html);
  const src = fs.readFileSync(htmlPath, 'utf8'); check(!/https?:\/\/(cdn|fonts)\./.test(src), 'El .html no necesita internet (sin CDN)');

  // ---------- 2) el .html como fuente de OBS ----------
  console.log('\n2) OBS: conexión, orden y sin solaparse');
  const obs = await browser.newPage(); await obs.setViewport({ width: 1920, height: 1080 });
  obs.on('pageerror', e => errors.push('obs: ' + e.message)); obs.on('console', m => { if (m.type() === 'error' && !/WebSocket connection to/.test(m.text())) errors.push('obs: ' + m.text()); }); // "conexión rechazada" durante el reinicio es normal
  await obs.goto(fileUrl(htmlPath) + '#debug'); await obs.bringToFront();
  await obs.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 });
  await sleep(300);
  check(sb.subscribed('Twitch', 'Follow') && sb.subscribed('YouTube', 'NewSponsor') && sb.subscribed('Kick', 'MassGiftSubscription') && sb.subscribed('General', 'Custom'), 'Suscrito a Twitch, YouTube, Kick y General.Custom');
  check(!sb.subscribed('Twitch', 'ChatMessage'), 'No se suscribe al chat (solo lo necesario)');
  const seq = [['follow', 'Pepito'], ['sub', 'Laurita'], ['raid', 'AmigoStreamer'], ['member', 'Miembro Fiel'], ['giftbomb', 'KickGifter'], ['bits', 'Custom']];
  sb.emit(...SAMPLE.follow); sb.emit(...SAMPLE.sub); sb.emit(...SAMPLE.chat); sb.emit(...SAMPLE.raid);
  sb.emit('Twitch', 'GiftSub', { user: { name: 'Bomba' }, fromSubBomb: true, recipient: { name: 'x' } });   // parte de una bomba: se ignora
  sb.emit('Twitch', 'EventoQueNoExiste', { foo: 1 });                                                       // desconocido: se ignora
  sb.emit(...SAMPLE.member); sb.emit(...SAMPLE.kickgift); sb.custom({ choky: 'alert', type: 'bits', user: 'Custom', amount: 5, platform: 'tw' });
  sb.raw({ hola: 'mensaje raro' });
  for (let i = 0; i < 6; i++) { await sleep(1400); await obs.screenshot({ path: path.join(OUT, `obs_${i}.png`), omitBackground: true }); }
  await obs.waitForFunction(n => window.__alerts.length >= n && window.__alerts.slice(0, n).every(a => a.end > 0), { timeout: 60000, polling: 250 }, seq.length);
  const A = await obs.evaluate(() => window.__alerts);
  check(JSON.stringify(A.slice(0, 6).map(a => [a.kind, a.user])) === JSON.stringify(seq), 'Orden: ' + A.slice(0, 6).map(a => a.kind + ':' + a.user).join(', '));
  check(A.slice(1, 6).every((a, i) => a.start >= A[i].end), 'Nunca se solapan (cada una empieza cuando termina la anterior)');
  check(A.slice(0, 6).every(a => a.px > 50), 'Todas se dibujan (píxeles visibles a mitad de la alerta)');
  check(A.length === 6, 'El chat, los regalos de una bomba y los eventos desconocidos no sacan alerta (' + A.length + ' alertas)');
  check(A[4].platform === 'kick' && A[3].platform === 'yt', 'Plataformas: YouTube y Kick reconocidas');

  // ---------- 3) comandos: esquina y saltar ----------
  console.log('\n3) Comandos desde Streamer.bot');
  sb.custom({ choky: 'corner', side: 'right' }); await sleep(200); sb.emit(...SAMPLE.follow);
  await obs.waitForFunction(() => window.__alerts.length >= 7 && window.__alerts[6].end > 0, { timeout: 15000 });
  check((await obs.evaluate(() => window.__alerts[6].corner)) === 'r', 'Comando "corner" → la siguiente sale a la derecha');
  sb.emit(...SAMPLE.raid); await sleep(700); sb.custom({ choky: 'skip' });
  await obs.waitForFunction(() => window.__alerts.length >= 8 && window.__alerts[7].end > 0, { timeout: 15000 });
  const sk = await obs.evaluate(() => { const a = window.__alerts[7]; return a.end - a.start; }); check(sk < 1900, `Comando "skip" corta la alerta (${Math.round(sk)} ms en vez de 2500)`);

  // ---------- 4) reconexión ----------
  console.log('\n4) Reconexión');
  await sb.stop(); await obs.waitForFunction(() => window.__sb !== 'connected', { timeout: 10000 }); check(true, 'Detecta que Streamer.bot se cerró');
  await sleep(2500); sb = await startFakeSB({ port: PORT });
  const t0 = Date.now(); await obs.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 });
  check(true, `Se reconecta sola en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await sleep(400); sb.emit(...SAMPLE.superchat);
  await obs.waitForFunction(() => window.__alerts.length >= 9 && window.__alerts[8].end > 0, { timeout: 15000 });
  check((await obs.evaluate(() => window.__alerts[8].kind)) === 'superchat', 'Tras reconectar llega el Super Chat');
  await obs.screenshot({ path: path.join(OUT, 'obs_debug.png') });

  // ---------- 5) #test-… y #left/#right ----------
  console.log('\n5) Pruebas con # en la ruta');
  const t2 = await browser.newPage(); await t2.setViewport({ width: 1080, height: 1920 }); t2.on('pageerror', e => errors.push('t2: ' + e.message));
  await t2.goto(fileUrl(htmlPath) + '#test-raid&right&test-sub-kick'); await t2.bringToFront(); await sleep(1300);
  await t2.screenshot({ path: path.join(OUT, 'vertical_raid.png'), omitBackground: true });
  await t2.waitForFunction(() => window.__alerts.length >= 2, { timeout: 15000 });
  const T2 = await t2.evaluate(() => window.__alerts.map(a => [a.kind, a.corner, a.platform]));
  check(JSON.stringify(T2.slice(0, 2)) === JSON.stringify([['raid', 'r', 'tw'], ['sub', 'r', 'kick']]), '#test-raid&right&test-sub-kick → ' + JSON.stringify(T2));
} finally {
  console.log('\nErrores de página:', errors.length ? errors : 'ninguno'); if (errors.length) fails.push('errores de página');
  await browser.close(); await sb.stop();
}
console.log(fails.length ? `\n${fails.length} FALLOS:\n- ` + fails.join('\n- ') : '\nALERTAS: TODO OK');
process.exit(fails.length ? 1 : 0);
