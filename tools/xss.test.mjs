import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import puppeteer from 'puppeteer';
import { coreOf } from './assemble.mjs';
import { fileUrl, requireChrome, track } from './kit-helpers.mjs';
import { skip } from './proc.mjs';

// Incluye delimitadores de atributos y de textarea, con un marcador inerte.
const probe = `"></textarea><span data-xss-probe>Texto & comillas '</span>`;
const invalidColor = 'red; --choky-probe: 1';
const dist = 'dist/BotonesSuscripcion.html';
const qrSVG = runInNewContext(`${coreOf(readFileSync(dist, 'utf8'))}\nqrSVG`, { TextEncoder });
const svg = qrSVG({ src: 'custom', link: 'https://example.com', center: 'photo', colMode: 'custom', col1: probe, colBg: probe }, probe);
const escaped = '&quot;&gt;&lt;/textarea&gt;&lt;span data-xss-probe&gt;Texto &amp; comillas &#39;&lt;/span&gt;';
for (const attr of ['href', 'stop-color', 'fill']) {
  assert.ok(svg.includes(`${attr}="${escaped}"`), `Atributo escapado del SVG: ${attr}`);
}
assert.ok(!svg.includes('<span data-xss-probe>'), 'El SVG no contiene la etiqueta de prueba');
console.log('Atributos escapados en el SVG del QR');
if (process.argv.includes('--unit')) process.exit(0);

let executablePath;
try { executablePath = requireChrome(); }
catch (error) { skip(error.message); }

const browser = track(await puppeteer.launch({ headless: true, executablePath }));
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluateOnNewDocument(() => {
    window.__xssViolations = [];
    addEventListener('securitypolicyviolation', event => {
      window.__xssViolations.push([event.effectiveDirective, event.blockedURI]);
    });
  });
  await page.goto(fileUrl(dist));
  const probeSelector = '[data-xss-probe]';
  const findsMarkup = await page.evaluate((probe, selector) => {
    const control = document.createElement('template');
    control.innerHTML = probe;
    return control.content.querySelector(selector) !== null;
  }, probe, probeSelector);
  assert.ok(findsMarkup, 'El control sin escape contiene el elemento que busca la prueba');

  await page.evaluate((probe, invalidColor) => {
    const savedList = { name: probe, rows: [{ on: true, name: probe, snap: { cfg: { plat: 'custom', accent: invalidColor } } }] };
    localStorage.setItem('subBtnLists', JSON.stringify({ [probe]: savedList }));
    localStorage.setItem('subBtnListCur', JSON.stringify(savedList));
    localStorage.setItem('chokyTab_rotulos', JSON.stringify({ kind: 'inferior', cfgs: { inferior: { name: probe } } }));
    localStorage.setItem('chokyTab_comentarios', JSON.stringify({ kind: 'comentario', cfgs: { comentario: { name: probe, text: probe } } }));
    localStorage.setItem('chokyTab_ssn', JSON.stringify({ nameColor: invalidColor, font: probe, bubbleColor: '#223344' }));
    localStorage.setItem('subBtnCal', JSON.stringify([{ name: probe, tema: 'none', rule: { t: 'fija', m: 1, d: 1 }, on: true }]));
    localStorage.setItem('chokyAlerts', JSON.stringify({ types: { follow: { title: probe } } }));
    localStorage.setItem('chokyThemes', JSON.stringify({ [probe]: { name: probe } }));

    const scene = window.__sc.newScene(probe);
    scene.id = probe;
    scene.guides[0].id = probe;
    scene.guides[0].name = probe;
    scene.guides[0].color = invalidColor;
    scene.layers.push({ id: probe, name: probe, type: 'text', p: { text: probe }, box: { x: 0, y: 0, w: 640, h: 180 } });
    localStorage.setItem('chokyScenes', JSON.stringify({ scenes: { [scene.id]: scene }, cur: scene.id }));
  }, probe, invalidColor);
  await page.reload();

  const value = selector => page.$eval(selector, element => element.value);
  assert.equal(await value('#lSel'), probe, 'Nombre de lista');
  assert.equal(await value('#lrows [data-a=name]'), probe, 'Nombre de fila');
  const platformCell = '#lrows td:nth-child(5)';
  assert.equal(await page.$eval(`${platformCell} .dot`, dot => dot.getAttribute('style')), 'background:transparent', 'Color inválido de la plataforma');
  await page.evaluate(probe => {
    const original = PLAT.custom.label;
    try {
      PLAT.custom.label = probe;
      renderList();
    } finally {
      PLAT.custom.label = original;
    }
  }, probe);
  assert.equal(await page.$eval(platformCell, cell => cell.textContent), probe, 'Etiqueta de plataforma');
  assert.equal(await page.$eval('#crows td:nth-child(3)', cell => cell.textContent), probe, 'Nombre del evento del calendario');
  await page.click('[data-tab=escenas]');
  assert.equal(await value('#scScene [data-k=name]'), probe, 'Nombre de escena');
  assert.equal(await value('#scSel'), probe, 'Identificador de escena');
  assert.equal(await page.$eval('#scGuideList li', item => item.dataset.gid), probe, 'Identificador de guía');
  assert.equal(await page.$eval('#scGuideList [data-gs]', button => button.textContent), probe, 'Nombre de guía');
  assert.equal(await page.$eval('#scGuideList .sw', swatch => swatch.style.backgroundColor), 'transparent', 'Color inválido de la guía');
  assert.equal(await page.$eval('#scLayers li', item => item.dataset.id), probe, 'Identificador de capa importada');
  await page.click('#scLayers [data-ls]');
  assert.equal(await value('#scProps [data-sc=L][data-k=name]'), probe, 'Nombre de capa');
  assert.equal(await value('#scProps [data-sc=p][data-k=text]'), probe, 'Texto de capa');
  await page.click('[data-tab=rotulos]');
  assert.equal(await value('#rotulos_form [data-f=name]'), probe, 'Nombre del rótulo');
  await page.click('[data-tab=comentarios]');
  assert.equal(await value('#comentarios_form input[data-f=name]'), probe, 'Nombre en el formulario del kit');
  assert.equal(await value('#comentarios_form textarea[data-f=text]'), probe, 'Texto multilínea en el formulario del kit');
  await page.click('[data-tab=alertas]');
  assert.equal(await value('#alRows [data-k=follow] [data-a=title]'), probe, 'Título de alerta');
  const theme = await page.$$eval('#alTemas .tchip', (chips, probe) => chips.find(chip => chip.textContent === probe)?.dataset.t, probe);
  assert.equal(theme, probe, 'Identificador y nombre del tema personalizado');

  await page.click('[data-tab=stream]');
  await page.click('#ssnEditor summary');
  await page.waitForFunction(() => document.querySelector('#ssnPreview').shadowRoot.querySelector('#chatcontainer>div'));
  const ssn = await page.evaluate(() => {
    const scope = document.querySelector('#ssnPreview').shadowRoot;
    const row = scope.querySelector('#chatcontainer>div');
    const initial = getComputedStyle(row).backgroundColor;
    const color = document.querySelector('[data-ssn="bubbleColor"]');
    color.value = '#334455';
    color.dispatchEvent(new Event('input', { bubbles: true }));
    return { initial, updated: getComputedStyle(row).backgroundColor,
      injected: getComputedStyle(scope.querySelector('.name')).getPropertyValue('--choky-probe'),
      markup: Boolean(scope.querySelector('[data-xss-probe]')) };
  });
  assert.deepEqual(ssn, { initial: 'rgb(34, 51, 68)', updated: 'rgb(51, 68, 85)', injected: '', markup: false });
  const copied = await page.evaluate(async () => {
    const clipboard = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { clipboard.push(text); } } });
    document.querySelector('#ssnBase').value = 'https://example.invalid/dock.html?token=demo#preview';
    document.querySelector('#ssnCopyCss').click();
    document.querySelector('#ssnCopyLink').click();
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(clipboard[0]);
    const rules = cssSheet => Array.from(cssSheet.cssRules, rule => rule.cssText).join('\n');
    const previewSheet = document.querySelector('#ssnPreview').shadowRoot.adoptedStyleSheets.at(-1);
    return { cssMatches: rules(sheet) === rules(previewSheet),
      linkMatches: decodeURIComponent(atob(new URL(clipboard[1]).searchParams.get('cssb64'))) === clipboard[0],
      urlStored: localStorage.getItem('chokyTab_ssn').includes('example.invalid') };
  });
  assert.deepEqual(copied, { cssMatches: true, linkMatches: true, urlStored: false });

  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  assert.equal(await page.$(probeSelector), null, 'El marcado se conserva como texto');
  assert.deepEqual(await page.evaluate(() => window.__xssViolations), []);
  assert.deepEqual(errors, []);
  console.log('La lista, escena, formularios del kit, calendario, alerta y tema conservan los datos sin interpretar el marcado');
} finally {
  await browser.close();
}
