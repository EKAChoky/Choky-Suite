// Prueba de la pestaña Stream: exportaciones de cada tipo, Lista mezclada y datos en vivo con un Streamer.bot falso (puerto 18081).
// Uso: npm run build && node tools/stream.test.mjs
import fs from 'fs';
import path from 'path';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';
import { sleep, fileUrl, checker, isMov, probe, durOf, openApp, exportBtn, kitSet, kitKind, checkMp4Aac } from './kit-helpers.mjs';

const PORT = 18081, OUT = path.resolve('test-out/stream'), C = checker();
let sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
const S = 'stream', B = id => `#${S}_${id}`;
try {
  console.log('\n1) Stream: cada tipo exporta su PNG');
  await page.click('[data-tab=stream]'); await sleep(400);
  await kitSet(page, S, 'data-x', 'res', '1920'); await kitSet(page, S, 'data-x', 'fps', '30');
  for (const k of ['comandos', 'pausa', 'meta', 'ultimo', 'shoutout', 'pregunta']) {
    await kitKind(page, S, k); await sleep(900); await page.screenshot({ path: path.join(OUT, `ui_${k}.png`) });
    const [png] = await exportBtn(page, DL, B('png'), C, `PNG ${k}`); const b = fs.readFileSync(png); C.check(b.slice(1, 4).toString() === 'PNG' && b.readUInt32BE(16) === 1920, `PNG ${k} válido 1920 px`); }
  console.log('\n2) Vídeos y audio');
  await kitKind(page, S, 'comandos'); const [mov] = await exportBtn(page, DL, B('exp'), C, 'MOV Comandos');
  C.check(isMov(mov) && Math.abs(durOf(mov) - 10) < 0.2, 'MOV qtrle argb + audio, 10 s: ' + probe(mov).replace(/\n/g, ' / ')); fs.rmSync(mov);
  const [wav] = await exportBtn(page, DL, B('wav'), C, 'WAV Comandos'); C.check(/pcm_s16le/.test(probe(wav)), 'WAV pcm');
  await kitKind(page, S, 'pausa'); await kitSet(page, S, 'data-f', 'dur', 4); await kitSet(page, S, 'data-x', 'bg', '#00FF00');
  const [mp4] = await exportBtn(page, DL, B('exp'), C, 'MP4 croma Pausa');
  const mp4Streams = probe(mp4);
  C.check(/\bcodec_name=h264\b/.test(mp4Streams), 'MP4 h264');
  await checkMp4Aac(page, mp4Streams, C.check);
  fs.rmSync(mp4);
  await kitSet(page, S, 'data-x', 'bg', 'alpha'); await kitSet(page, S, 'data-x', 'fmt', 'zip');
  const [zip] = await exportBtn(page, DL, B('exp'), C, 'ZIP Pausa'); C.check(fs.readFileSync(zip).toString('latin1').split('PK\x01\x02').length - 1 === 121, 'ZIP con 120 PNG + WAV'); fs.rmSync(zip);
  await kitSet(page, S, 'data-x', 'fmt', 'mov');
  await kitKind(page, S, 'pregunta'); await kitSet(page, S, 'data-x', 'bg', 'alpha');

  console.log('\n3) Lista mezclada (botón + comandos + pregunta)');
  await kitKind(page, S, 'comandos'); await page.click(B('list')); await kitKind(page, S, 'pregunta'); await page.click(B('list'));
  await page.click('[data-tab=sub]'); await sleep(300); await page.click('#lAddCur');
  C.check(await page.$$eval('#lrows tr[data-i]', t => t.length) === 3, 'La Lista tiene 3 filas (2 de Stream + 1 botón)');
  const names = await page.$$eval('#lrows tr[data-i] input[data-a=name]', e => e.map(x => x.value)); C.check(/Comandos/.test(names[0]) && /Pregunta/.test(names[1]), 'Nombres de filas: ' + names.join(' | '));
  await page.click('#lTest'); await sleep(700); C.check(/Probando lista/.test(await page.$eval('#pvinfo', e => e.textContent)), 'Probar lista con elementos de Stream'); await page.click('#lTest');
  const [obsList] = await exportBtn(page, DL, '#lObs', C, 'OBS lista mezclada');
  const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); ob.on('pageerror', e => C.errors.push('obs: ' + e.message));
  const seq = []; for (let i = 0; i < 3; i++) { await ob.goto('about:blank'); await ob.goto(fileUrl(obsList) + '#next'); await ob.bringToFront(); await sleep(1500); seq.push(await ob.evaluate(() => window.__ultimo && window.__ultimo.kind)); }
  C.check(JSON.stringify(seq) === '["comandos","pregunta","sub"]', 'OBS lista en orden: ' + JSON.stringify(seq));
  await ob.screenshot({ path: path.join(OUT, 'obs_lista.png'), omitBackground: true });
  await page.bringToFront(); await page.setViewport({ width: 1300, height: 1000 });
  await page.$$eval('#lrows button[data-a=del]', b => b.forEach(() => {})); await page.click('#lNew');

  console.log('\n4) Meta en vivo (siempre visible) con Streamer.bot');
  await page.click('[data-tab=stream]'); await kitKind(page, S, 'meta'); await kitSet(page, S, 'data-x', 'persist', true);
  const [obsMeta] = await exportBtn(page, DL, B('obs'), C, 'OBS Meta');
  C.check(fs.readFileSync(obsMeta, 'utf8').includes('StreamerbotClient'), 'El .html de la Meta lleva el cliente de Streamer.bot');
  const m = await browser.newPage(); await m.setViewport({ width: 1920, height: 1080 }); m.on('pageerror', e => C.errors.push('meta: ' + e.message));
  await m.goto(fileUrl(obsMeta)); await m.bringToFront(); await m.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(400);
  sb.emit(...SAMPLE.follow); sb.emit(...SAMPLE.kickfollow); sb.emit(...SAMPLE.sub); sb.emit(...SAMPLE.chat); await sleep(800);
  C.check(await m.evaluate(() => LIVE.goal) === 122, 'Dos follows → la meta pasa de 120 a ' + await m.evaluate(() => LIVE.goal) + ' (la sub no cuenta en meta de follows)');
  sb.custom({ choky: 'goal', current: 149, target: 150 }); await sleep(400); sb.emit(...SAMPLE.ytsub); await sleep(1800);
  C.check(await m.evaluate(() => LIVE.goal === 150 && LIVE.goalTarget === 150), '!meta 149 150 y un follow más → 150/150');
  await m.screenshot({ path: path.join(OUT, 'obs_meta_conseguida.png'), omitBackground: true });
  await m.reload(); await sleep(1200); C.check(await m.evaluate(() => LIVE.goal) === 150, 'La meta se recuerda al recargar la fuente');

  console.log('\n5) Último evento y Shoutout');
  await page.bringToFront(); await kitKind(page, S, 'ultimo'); await kitSet(page, S, 'data-x', 'persist', true);
  const [obsU] = await exportBtn(page, DL, B('obs'), C, 'OBS Último evento');
  const u = await browser.newPage(); await u.setViewport({ width: 1920, height: 1080 }); u.on('pageerror', e => C.errors.push('ultimo: ' + e.message));
  await u.goto(fileUrl(obsU)); await u.bringToFront(); await u.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(300);
  sb.emit(...SAMPLE.raid); sb.emit(...SAMPLE.kickgift); await sleep(1500);
  C.check(await u.evaluate(() => LIVE.last.raid && LIVE.last.raid.user === 'AmigoStreamer' && LIVE.last.sub.user === 'KickGifter'), 'Último raid y última sub actualizados');
  await u.screenshot({ path: path.join(OUT, 'obs_ultimo.png'), omitBackground: true });
  await page.bringToFront(); await kitKind(page, S, 'shoutout'); await kitSet(page, S, 'data-x', 'persist', false); await kitSet(page, S, 'data-x', 'obsEvery', 0);
  const [obsSo] = await exportBtn(page, DL, B('obs'), C, 'OBS Shoutout');
  const so = await browser.newPage(); await so.setViewport({ width: 1920, height: 1080 }); so.on('pageerror', e => C.errors.push('so: ' + e.message));
  await so.goto(fileUrl(obsSo)); await so.bringToFront(); await so.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(300);
  sb.custom({ choky: 'shoutout', user: 'AmigaStreamer', platform: 'tw', avatar: '' }); await sleep(1800);
  await so.screenshot({ path: path.join(OUT, 'obs_shoutout.png'), omitBackground: true });
  sb.emit(...SAMPLE.raid); await so.waitForFunction(() => (window.__plays || []).length >= 2, { timeout: 20000 });
  const plays = await so.evaluate(() => window.__plays.map(p => [p.kind, p.user]));
  C.check(JSON.stringify(plays) === '[["shoutout","AmigaStreamer"],["shoutout","AmigoStreamer"]]', '!so y raid sacan el Shoutout en cola: ' + JSON.stringify(plays));
} finally { await browser.close(); await sb.stop(); }
process.exit(C.done('STREAM'));
