// v4.3 M5: los .html entienden tus acciones «Ciri - …» (overlay:'ciri-alertas'), sin duplicados con los eventos de Streamer.bot,
// con los modos Automático / Solo Streamer.bot / Solo Ciri; Último evento con apoyos y cantidades; datos que sobreviven sin Streamer.bot.
// Uso: npm run build && node tools/ciri.test.mjs
import path from 'path';
import { startFakeSB } from './fake-sb.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn, kitKind, kitSet } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/ciri'), C = checker(), PORT = 18088;
const sb = await startFakeSB({ port: PORT });
const ciri = d => sb.custom(Object.assign({ overlay: 'ciri-alertas', platform: 'twitch', message: '', amount: 0, months: 0 }, d));
async function alertsFor(src) {
  const { browser, page, DL } = await openApp(path.join(OUT, src), { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '', src } });
  page.on('pageerror', e => C.errors.push(src + ' app: ' + e.message));
  await page.click('[data-tab=alertas]'); await sleep(500);
  const [html] = await exportBtn(page, DL, '#alObs', C, `Alertas para OBS (origen «${src}»)`);
  const ob = await browser.newPage(); await ob.setViewport({ width: 960, height: 540 }); ob.on('pageerror', e => C.errors.push(src + ' obs: ' + e.message));
  await ob.goto(fileUrl(html)); await ob.bringToFront(); await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(500);
  return { browser, page, ob };
}
const kinds = ob => ob.evaluate(() => window.__alerts.map(a => a.kind + ':' + a.user + ':' + a.platform));
// 1) Automático: el mismo follow por los dos caminos sale una vez; lo que solo manda Ciri también sale
{ const { browser, ob } = await alertsFor('auto');
  sb.emit('Twitch', 'Follow', { user_name: 'Pepito' }); await sleep(150); ciri({ type: 'follow', user: 'Pepito' }); await sleep(300);
  ciri({ type: 'sub', user: 'Laura', platform: 'kick', months: 5 }); await sleep(300); ciri({ type: 'cheer', user: 'BitsMan', amount: 500, message: '¡Vamos!' }); await sleep(200);
  ciri({ type: 'raid', user: 'AmigoStreamer', amount: 30 }); ciri({ type: 'qr' }); ciri({ type: 'saludo', user: 'Hola_Juan', message: 'buenas' });
  await sleep(15000 + 9000); const k = await kinds(ob);
  C.check(k.filter(x => x.startsWith('follow:Pepito')).length === 1, `Automático: follow de Pepito por Streamer.bot y por «Ciri - Alertas» → una sola alerta (${k.join(', ')})`);
  C.check(k.includes('resub:Laura:kick') && k.includes('bits:BitsMan:tw') && k.includes('raid:AmigoStreamer:tw'), 'Automático: sub de Kick con 5 meses → resub, cheer → bits, raid (desde «Ciri - Alertas»)');
  C.check(!k.some(x => /^(qr|saludo)/.test(x)), 'Los botones de Ciri (QR) y los saludos no salen como alertas');
  await browser.close(); }
// 2) Solo Streamer.bot: lo de Ciri se ignora
{ const { browser, ob } = await alertsFor('native');
  ciri({ type: 'follow', user: 'SoloCiri' }); await sleep(400); sb.emit('Twitch', 'Follow', { user_name: 'SoloNativo' }); await sleep(7000); const k = await kinds(ob);
  C.check(k.length === 1 && k[0].startsWith('follow:SoloNativo'), `«Solo Streamer.bot»: ${k.join(', ')}`); await browser.close(); }
// 3) Solo Ciri: lo nativo se ignora
{ const { browser, ob } = await alertsFor('ciri');
  sb.emit('Twitch', 'Follow', { user_name: 'SoloNativo' }); await sleep(400); ciri({ type: 'follow', user: 'SoloCiri' }); await sleep(7000); const k = await kinds(ob);
  C.check(k.length === 1 && k[0].startsWith('follow:SoloCiri'), `«Solo Ciri - Alertas»: ${k.join(', ')}`); await browser.close(); }
// 4) Stream: Último evento con apoyos y cantidades; Meta con eventos de Ciri; sobreviven a recargar con Streamer.bot cerrado
{ const { browser, page, DL } = await openApp(path.join(OUT, 'stream'), { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '', src: 'auto' } });
  page.on('pageerror', e => C.errors.push('stream app: ' + e.message));
  await page.click('[data-tab=stream]'); await sleep(500); await kitKind(page, 'stream', 'ultimo'); await kitSet(page, 'stream', 'data-f', 'show', 'all4'); await kitSet(page, 'stream', 'data-f', 'amount', true); await sleep(300);
  const [html] = await exportBtn(page, DL, '[data-page=stream] [id$=obs]', C, 'Último evento (con apoyos) para OBS');
  const ob = await browser.newPage(); await ob.setViewport({ width: 960, height: 540 }); ob.on('pageerror', e => C.errors.push('ultimo obs: ' + e.message));
  await ob.goto(fileUrl(html)); await ob.bringToFront(); await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  ciri({ type: 'cheer', user: 'BitsMan', amount: 500 }); ciri({ type: 'raid', user: 'Raider', amount: 30 }); sb.emit('Kick', 'Follow', { username: 'KickFan' }); await sleep(1200);
  const L = await ob.evaluate(() => LIVE.last);
  C.check(L.tip && L.tip.user === 'BitsMan' && String(L.tip.amount) === '500' && L.raid.user === 'Raider' && L.follow.user === 'KickFan', `Último evento: follow ${L.follow && L.follow.user}, raid ${L.raid && L.raid.user} (${L.raid && L.raid.amount}), apoyo ${L.tip && L.tip.user} (${L.tip && L.tip.amount})`);
  await ob.screenshot({ path: path.join(OUT, 'ultimo-all4.png'), omitBackground: true });
  await sb.stop(); await sleep(800); await ob.reload(); await sleep(2000);
  const L2 = await ob.evaluate(() => ({ last: LIVE.last, sb: window.__sb }));
  C.check(L2.sb !== 'connected' && L2.last.tip && L2.last.tip.user === 'BitsMan', `Con Streamer.bot cerrado y la fuente recargada, sigue mostrando los últimos datos (estado: ${L2.sb})`);
  await browser.close(); }
process.exit(C.done('CIRI + STREAMER.BOT'));
