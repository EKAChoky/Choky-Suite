// v4.3 M8/M9: Créditos (con creditos-data.js), Saludo (Ciri - Saludos y detección en el chat), Contador de retos (!muerte),
// Top del directo y Barra de hype: vista previa y .html de OBS con el Streamer.bot simulado.
// Uso: npm run build && node tools/stream2.test.mjs
import fs from 'fs';
import path from 'path';
import { startFakeSB } from './fake-sb.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/stream2'), C = checker(), PORT = 18089;
const sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '', src: 'auto' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
await page.click('[data-tab=stream]'); await sleep(600);
const pvN = () => page.evaluate(() => { const cv = document.getElementById('cv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) n++; return n; });
const chat = (src, user, message) => sb.emit(src, src === 'YouTube' ? 'Message' : 'ChatMessage', { message: { displayName: user, message }, user: { name: user } });
const ciri = d => sb.custom(Object.assign({ overlay: 'ciri-alertas', platform: 'twitch', message: '', amount: 0 }, d));
async function obsOf(kind, setup, hash = '', vp = { width: 1280, height: 720 }) {
  await page.bringToFront(); await kitKind(page, 'stream', kind); if (setup) await setup(); await sleep(400);
  const [html] = await exportBtn(page, DL, '#stream_obs', C, `${kind}: .html para OBS`);
  const ob = await browser.newPage(); await ob.setViewport(vp); ob.on('pageerror', e => C.errors.push(kind + ' obs: ' + e.message));
  await ob.goto(fileUrl(html) + hash); await ob.bringToFront(); return { ob, html };
}
// ---- vista previa de los 5 ----
for (const k of ['creditos', 'saludo', 'retos', 'top', 'hype']) { await kitKind(page, 'stream', k); await page.evaluate(() => replay()); await sleep(k === 'creditos' ? 3500 : 1800);
  const n = await pvN(); C.check(n > 400, `${k}: la vista previa dibuja (${n})`); await page.screenshot({ path: path.join(OUT, 'pv-' + k + '.png') }); }
// ---- CRÉDITOS: el .html lee creditos-data.js de su carpeta, empieza solo, rueda y se desvanece ----
const CRDIR = path.join(OUT, 'creditos'); fs.mkdirSync(CRDIR, { recursive: true });
fs.copyFileSync(path.resolve('reference/creditos/creditos-data.js'), path.join(CRDIR, 'creditos-data.js'));
{ const { ob, html } = await obsOf('creditos', async () => { await kitSet(page, 'stream', 'data-f', 'vel', 2.5); });
  const mine = path.join(CRDIR, 'Creditos_OBS.html'); fs.copyFileSync(html, mine); await ob.goto(fileUrl(mine)); await sleep(1500);
  const d = await ob.evaluate(() => ({ has: !!window.CREDITOS, n: (window.CREDITOS && window.CREDITOS.chat || []).length, plays: (window.__plays || []).length }));
  C.check(d.has && d.n > 3 && d.plays === 1, `Créditos: lee creditos-data.js (${d.n} del chat) y empieza solo al cargar`);
  await sleep(2500); await ob.screenshot({ path: path.join(OUT, 'creditos-obs-1.png') }); const a = await ob.screenshot({ encoding: 'base64' }); await sleep(1500); const b = await ob.screenshot({ encoding: 'base64' });
  C.check(a !== b, 'Créditos: el rollo se mueve'); await ob.close(); }
// ---- SALUDO: con «Ciri - Saludos» y detectando el chat; una vez por persona; bots fuera ----
{ const { ob } = await obsOf('saludo', async () => { await kitSet(page, 'stream', 'data-f', 'src', 'both'); await kitSet(page, 'stream', 'data-f', 'cooldown', 0); });
  await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  ciri({ type: 'saludo', user: 'Juanito', platform: 'kick', message: 'buenas!' }); await sleep(300);
  chat('Twitch', 'Laurita', 'holaaa choky'); await sleep(300); chat('Twitch', 'Laurita', 'hola otra vez'); chat('Twitch', 'nightbot', 'hola'); chat('YouTube', 'Pepe', '¿qué juego es?'); chat('YouTube', 'Pepe', '!hola');
  await sleep(14500); const plays = await ob.evaluate(() => (window.__plays || []).map(p => p.user));
  C.check(plays.join(',') === 'Juanito,Laurita', `Saludo: Ciri (Juanito) + chat (Laurita), sin repetir, sin bots ni mensajes sin saludo (${plays.join(', ')})`);
  await ob.close(); }
// ---- CONTADOR DE RETOS: !muerte (choky_retos.cs / botones Ciri) y se guarda al recargar ----
{ const { ob } = await obsOf('retos', async () => { await kitSet(page, 'stream', 'data-f', 'label', 'MUERTES'); await page.evaluate(() => { const c = document.querySelector('[data-page=stream] [data-x="persist"]'); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); c.dispatchEvent(new Event('input', { bubbles: true })); } }); });
  await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  ciri({ type: 'contador', message: 'MUERTES', amount: 4 }); await sleep(300); ciri({ type: 'contador', message: 'RETOS', amount: 9 }); await sleep(700);
  let v = await ob.evaluate(() => (LIVE.retos || {}).MUERTES); C.check(v && v.v === 4, `Retos: !muerte → 4 (el contador RETOS no le afecta) (${JSON.stringify(v)})`);
  await ob.screenshot({ path: path.join(OUT, 'retos-obs.png'), omitBackground: true }); await ob.reload(); await sleep(1500);
  v = await ob.evaluate(() => (LIVE.retos || {}).MUERTES); C.check(v && v.v === 4, 'Retos: el número sigue en 4 al recargar la fuente'); await ob.close(); }
// ---- TOP DEL DIRECTO ----
{ const { ob } = await obsOf('top', async () => { await kitSet(page, 'stream', 'data-f', 'cats', 'chat,subs,apoyos,raids'); });
  await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  for (let i = 0; i < 5; i++) chat('Twitch', 'Charlatán', 'mensaje ' + i); chat('Kick', 'Otro', 'hey'); sb.emit('Twitch', 'GiftBomb', { user: { name: 'Regalón' }, gifts: 10 });
  ciri({ type: 'cheer', user: 'BitsMan', amount: 500 }); sb.emit('Twitch', 'Raid', { from_broadcaster_user_name: 'Raider', viewers: 40 }); await sleep(1200);
  const t = await ob.evaluate(() => LIVE.top);
  C.check(t && t.chat['Charlatán'] === 5 && t.chat.Otro === 1 && t.subs['Regalón'] === 10 && t.apoyos.BitsMan === 500 && t.raids.Raider === 40, `Top: mensajes, regalos, bits y raid contados (${JSON.stringify(t && { chat: t.chat, subs: t.subs, apoyos: t.apoyos, raids: t.raids })})`);
  sb.custom({ choky: 'top-reset' }); await sleep(500); const t2 = await ob.evaluate(() => LIVE.top); C.check(t2 && !Object.keys(t2.chat).length, 'Top: {"choky":"top-reset"} lo pone a cero'); await ob.close(); }
// ---- BARRA DE HYPE ----
{ const { ob } = await obsOf('hype', async () => { await kitSet(page, 'stream', 'data-f', 'cool', 0.2); });
  await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  for (let i = 0; i < 10; i++) chat('Twitch', 'u' + i, 'vamos!!'); await sleep(400); const h1 = await ob.evaluate(() => LIVE.hype && LIVE.hype.v);
  sb.emit('Twitch', 'Raid', { from_broadcaster_user_name: 'Raider', viewers: 40 }); sb.emit('Twitch', 'GiftBomb', { user: { name: 'R' }, gifts: 5 }); sb.emit('Twitch', 'Sub', { user: { name: 'S' } }); ciri({ type: 'giftbomb', user: 'G', amount: 20 }); ciri({ type: 'raid', user: 'R2', amount: 9 });
  await sleep(600); const h2 = await ob.evaluate(() => ({ v: LIVE.hype.v, max: !!LIVE.hypeMax })); await ob.screenshot({ path: path.join(OUT, 'hype-max.png'), omitBackground: true });
  C.check(h1 >= 19 && h1 <= 21 && h2.v === 100 && h2.max, `Hype: 10 mensajes → ${h1 && h1.toFixed(1)}; con raid + subs llega a 100 y celebra`);
  await sleep(3000); const h3 = await ob.evaluate(() => hypeNow(LIVE, { cool: 0.2 }, Date.now())); C.check(h3 < 100, `Hype: se enfría con el tiempo (${h3.toFixed(1)})`); await ob.close(); }
await browser.close(); await sb.stop(); process.exit(C.done('STREAM NUEVOS'));
