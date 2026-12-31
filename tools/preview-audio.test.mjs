import assert from 'node:assert/strict';
import path from 'node:path';
import { openApp } from './kit-helpers.mjs';

const { browser, page } = await openApp(path.resolve('test-out/preview-audio'));
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const panel = '#pvAudio';
const visible = '[data-audio-tab]:not([hidden])';
const setRange = (selector, value) => page.$eval(selector, (input, value) => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}, value);
const tab = id => page.click(`[data-tab="${id}"]`);
try {
  assert.equal(await page.$$eval('#snds [data-audio-volume]', els => els.length), 3);
  await page.setViewport({ width: 1300, height: 820 });
  assert.ok(await page.evaluate(() => document.querySelector('#pvAudio').getBoundingClientRect().left >=
    document.querySelector('#stage').getBoundingClientRect().right));
  await setRange('#v_click', 0.45);
  assert.equal(await page.$eval('#v_click + output', el => el.value), '45 %');
  await page.click('#snds .pv-volume:has(#v_click) button');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.subBtnCfg).v_click), 0);
  assert.equal(await page.$eval('#v_in', el => el.value), '0.6');
  await page.click('#snds .pv-volume:has(#v_click) button');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.subBtnCfg).v_click), 0.45);

  await tab('stingers');
  assert.equal(await page.$eval(visible, el => el.dataset.audioTab), 'stingers');
  assert.ok(await page.$$eval(`${visible} [data-audio-volume]`, els => els.length > 1));
  await page.select(`${visible} select[data-snd]`, 'bell');
  await tab('efectos');
  await page.click('[data-kind="texto3d"]');
  const slider = `${visible} [data-audio-volume="in"]`;
  await setRange(slider, 0.25);
  const volume = () => page.evaluate(() => {
    const kit = window.__kit.KIT.efectos;
    return [kit.job().cfg.v_in, window.__kit.kitResolve(kit.cfg()).v_in];
  });
  assert.deepEqual(await volume(), [0.25, 0.25]);
  await page.click(`${visible} [data-audio-mute]`);
  assert.deepEqual(await volume(), [0, 0]);
  await page.click(`${visible} [data-audio-mute]`);
  assert.deepEqual(await volume(), [0.25, 0.25]);
  const silent = await page.$eval('#efectos_kinds [data-kind]:nth-child(3)', el => el.dataset.kind);
  await page.click(`[data-kind="${silent}"]`);
  assert.equal(await page.$eval(panel, el => el.hidden), true);

  assert.equal(await page.$$eval('#subExportPanel details #wav',buttons=>buttons.length),1);
  await tab('contador');
  await page.evaluate(()=>document.getElementById('stage').requestFullscreen());
  await page.waitForSelector('#escapeHint:not([hidden])',{timeout:3000});
  await page.waitForSelector('#escapeHint[hidden]',{timeout:4500});
  await page.evaluate(()=>document.exitFullscreen());
  assert.equal(await page.$$eval('[data-f="vol"]', els => els.length), 1);
  await setRange('[data-f="vol"]', 31);
  assert.equal(await page.evaluate(() => window.__kit.KIT.contador.job().cfg.v_end), 0.31);
  await tab('alertas');
  await page.select('[data-alert-audio=kind]', 'raid');
  await setRange('#alAudio [data-audio-volume]', 0.35);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.chokyAlerts).types.raid.vol), 0.35);
  assert.equal(await page.$$eval('#alRows [data-a="vol"], #alxVol', els => els.length), 0);
  await tab('sub');
  await page.setViewport({ width: 640, height: 820 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#stage').getBoundingClientRect();
    const audio = document.querySelector('#pvAudio').getBoundingClientRect();
    return canvas.width > 240 && audio.top >= canvas.bottom;
  });
  assert.deepEqual(errors, []);
  console.log('Audio: canales, volumen, silencio, exportación, pestañas y diseño adaptable OK');
} finally {
  await browser.close();
}
