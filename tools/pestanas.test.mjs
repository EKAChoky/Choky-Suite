import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { fileUrl, requireChrome, track } from './kit-helpers.mjs';
import { skip } from './proc.mjs';

let executablePath;
try { executablePath = requireChrome(); }
catch (error) { skip(error.message); }

const browser = track(await puppeteer.launch({
  headless: true, executablePath,
  args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
}));
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('chokyTab', 'ajustes');
    // Medición independiente del diagnóstico de la aplicación.
    const frames = new Set(), timers = new Set();
    const request = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window);
    const interval = window.setInterval.bind(window), clear = window.clearInterval.bind(window);
    window.requestAnimationFrame = callback => {
      const id = request(now => { frames.delete(id); callback(now); });
      frames.add(id);
      return id;
    };
    window.cancelAnimationFrame = id => { frames.delete(id); cancel(id); };
    window.setInterval = (...args) => {
      const id = interval(...args);
      timers.add(id);
      return id;
    };
    window.clearInterval = id => { timers.delete(id); clear(id); };
    const contexts = new Set();
    window.AudioContext = class extends window.AudioContext {
      constructor(...args) {
        super(...args);
        contexts.add(this);
      }
    };
    window.__nativeLife = () => ({
      raf: frames.size, intervals: timers.size,
      audio: [...contexts].filter(context => context.state === 'running').length,
    });
  });
  await page.goto(fileUrl('dist/BotonesSuscripcion.html'));
  const tabs = await page.$$eval('#side .tab', buttons => buttons.map(b => b.dataset.tab));
  assert.equal(tabs.filter(tab=>tab==='quick').length,1);
  assert.equal(new Set(tabs).size, tabs.length);

  const readLife = () => page.evaluate(() => ({
    tab: document.body.dataset.tab, ...window.__life, native: window.__nativeLife(),
  }));
  // Da tiempo al único rAF transitorio de ajuste del layout.
  const settle = () => page.evaluate(() => new Promise(resolve => setTimeout(resolve, 100)));
  const check = async (id, raf, intervals, audio = 0) => {
    const ready = await page.waitForFunction(expected => window.__nativeLife().audio === expected,
      { polling: 50, timeout: 3000 }, audio);
    await ready.dispose();
    await settle();
    assert.deepEqual(await readLife(), { tab: id, raf, intervals, audio, native: { raf, intervals, audio } }, id);
  };
  const select = id => page.click(`#side [data-tab="${id}"]`);
  await check('ajustes', 0, 2);
  console.log('Ajustes al arrancar: 0 rAF, 2 intervalos, 0 audio');

  // version.txt se sondea en la página publicada para OBS, que tiene su propio documento.
  // Las conexiones de diagnóstico a OBS o Streamer.bot requieren iniciar la prueba manualmente.
  for (const id of tabs) {
    await select(id);
    const preview = await page.$eval('#monitor', node => !node.hidden);
    const raf = Number(preview) + Number(['escenas', 'stingers', 'temas'].includes(id));
    const intervals = id === 'ajustes' ? 2 : 0;
    await check(id, raf, intervals, preview ? 1 : 0);
    await select('packs');
    await check('packs', 0, 0);
    await select(id);
    await check(id, raf, intervals, preview ? 1 : 0);
  }

  await select('contador');
  await page.$eval('#scrub', scrub => {
    scrub.value = +scrub.max / 2;
    scrub.dispatchEvent(new Event('input'));
  });
  await settle();
  const time = await page.$eval('#time', node => node.textContent);
  await select('ajustes');
  await check('ajustes', 0, 2);
  await select('contador');
  await settle();
  assert.equal(await page.$eval('#time', node => node.textContent), time, 'El contador conserva su posición');
  await page.click('#play');
  await page.waitForFunction(previous => document.getElementById('time').textContent !== previous, { polling: 50 }, time);

  await select('stream');
  await page.select('#stream_category','2');
  await page.click('[data-page=stream] [data-kind=jarra]');
  const playJar = () => page.evaluate(() => {
    // Activa la ruta de sonido en vivo para un tintineo, sin depender de OBS.
    const wasInObs = window.__inObs;
    window.__inObs = true;
    try { jarClink({ s_coin: 'moneda', v_coin: 0.6 }); }
    finally { window.__inObs = wasInObs; }
  });
  await playJar();
  await check('stream', 1, 0, 2);
  await select('ajustes');
  await check('ajustes', 0, 2);
  await select('stream');
  await check('stream', 1, 0, 1);
  await playJar();
  await check('stream', 1, 0, 2);
  await select('packs');
  await check('packs', 0, 0);

  await select('stream');
  await page.select('#stream_category','3');
  await page.click('[data-page=stream] [data-kind=mascota_rx]');
  const mic = await page.waitForFunction(() => [...document.querySelectorAll('[data-page=stream] button')]
    .find(button => button.textContent.includes('Probar con mi micrófono')), { polling: 50 });
  await mic.asElement().click();
  await mic.dispose();
  await page.waitForFunction(() => window.__rxMic(), { polling: 50 });
  await check('stream', 1, 1, 1);
  await select('ajustes');
  await check('ajustes', 0, 2);
  assert.equal(await page.evaluate(() => window.__rxMic()), false);
  await select('stream');
  await page.waitForFunction(() => window.__rxMic(), { polling: 50 });
  await check('stream', 1, 1, 1);

  assert.deepEqual(errors, []);
  console.log(`Las ${tabs.length} pestañas paran y reanudan su trabajo al cambiar de sección`);
} finally {
  await browser.close();
}
