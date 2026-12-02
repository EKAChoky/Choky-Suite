// v4.2.1: dentro del .html de una escena, la Meta y el Último evento usan los datos en vivo de Streamer.bot (como los .html de Stream).
// Uso: npm run build && node tools/scene-live.test.mjs
import fs from 'fs';
import path from 'path';
import { startFakeSB, SAMPLE } from './fake-sb.mjs';
import { sleep, fileUrl, checker, openApp, exportBtn } from './kit-helpers.mjs';
const PORT = 18086, OUT = path.resolve('test-out/scene-live'), C = checker();
const sb = await startFakeSB({ port: PORT });
const { browser, page, DL } = await openApp(OUT, { chokySB: { host: '127.0.0.1', port: PORT, endpoint: '/', password: '' } });
page.on('pageerror', e => C.errors.push('app: ' + e.message));
try {
  await page.click('[data-tab=escenas]'); await sleep(600);
  await page.evaluate(() => { const L1 = __sc.add('el:meta'); __sc.set('c', 'source', 'follow'); __sc.set('c', 'current', 120); __sc.set('c', 'target', 150);
    const L2 = __sc.add('el:ultimo'); __sc.set('c', 'fallback', 'Nadie aún'); __sc.SC.S.layers.forEach(L => { if (L.box) L.box.y = L === L1 ? 100 : 700; }); __sc.save(); __sc.all(); });
  await sleep(600);
  const [html] = await exportBtn(page, DL, '#scObs', C, 'OBS de la escena con Meta y Último evento');
  const ob = await browser.newPage(); await ob.setViewport({ width: 1280, height: 720 }); ob.on('pageerror', e => C.errors.push('obs: ' + e.message));
  await ob.goto(fileUrl(html)); await ob.bringToFront();
  await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(800);
  const st0 = await ob.evaluate(() => { const L = DATA.S.layers.find(x => x._c && x._c.kind === 'meta'); return { inObs: inObs(), goal: goalOf(L._c) }; });
  C.check(st0.inObs && st0.goal.cur === 120 && st0.goal.target === 150, `Antes de eventos: la Meta parte de 120 / 150 (${JSON.stringify(st0.goal)})`);
  await ob.screenshot({ path: path.join(OUT, 'antes.png'), omitBackground: true });
  sb.emit(...SAMPLE.follow); await sleep(1500);
  const st1 = await ob.evaluate(() => { const L = DATA.S.layers.find(x => x._c && x._c.kind === 'meta'); return { goal: goalOf(L._c), last: (LIVE.last || {}).follow }; });
  C.check(st1.goal.live && st1.goal.cur === 121, `Un follow real sube la Meta a ${st1.goal.cur} (en vivo: ${st1.goal.live})`);
  C.check(st1.last && st1.last.user === 'Pepito', `Último evento: follow de ${st1.last && st1.last.user}`);
  sb.custom({ choky: 'goal', current: 140, target: 200 }); await sleep(1500);
  const st2 = await ob.evaluate(() => { const L = DATA.S.layers.find(x => x._c && x._c.kind === 'meta'); return goalOf(L._c); });
  C.check(st2.cur === 140 && st2.target === 200, `!meta 140 200 pone la Meta en ${st2.cur} / ${st2.target}`);
  await sleep(1500); await ob.screenshot({ path: path.join(OUT, 'despues.png'), omitBackground: true });
  await ob.reload(); await ob.waitForFunction(() => window.__sb === 'connected', { timeout: 15000 }); await sleep(800);
  const st3 = await ob.evaluate(() => { const L = DATA.S.layers.find(x => x._c && x._c.kind === 'meta'); return { goal: goalOf(L._c).cur, last: ((LIVE.last || {}).follow || {}).user }; });
  C.check(st3.goal === 140 && st3.last === 'Pepito', `Tras recargar la fuente se conservan: Meta ${st3.goal}, último follow ${st3.last}`);
  // en el editor siguen los ejemplos (no hay datos en vivo)
  const ed = await page.evaluate(() => inObs()); C.check(ed === false, 'En el editor no se usan datos en vivo (enseña los ejemplos)');
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close(); sb.close && sb.close();
if (C.errors.length) C.fails.push(...C.errors);
console.log(C.fails.length ? `\nESCENA EN VIVO: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nESCENA EN VIVO: TODO OK'); process.exit(C.fails.length ? 1 : 0);
