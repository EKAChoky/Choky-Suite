import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createContext, runInContext } from 'node:vm';

const sbPass = ['S3cr3t', 'SB&#%'].join('-'); // Contraseñas sintéticas para los servidores de prueba.
const obsPass = ['S3cr3t', 'OBS'].join('-');
const app = new URL('../dist/BotonesSuscripcion.html', import.meta.url);

test('Stream exporta con las contraseñas vacías de forma predeterminada', async () => {
  const settings = new Map();
  settings.set('chokySB', JSON.stringify({ password: sbPass }));
  const context = createContext({
    $: () => ({ addEventListener() {} }),
    document: { getElementById: () => null },
    onSaveModal() {},
    coreSrc: () => '',
    cfgRefs() {},
    mascotShapeNow: () => '',
    ELEMENTS: { sub: { obsAudio: true } },
    localStorage: { getItem: key => settings.get(key) },
    obsCfg: { password: obsPass }
  });
  const sbUI = await readFile(new URL('../src/app/sb-ui.js', import.meta.url), 'utf8');
  const obs = await readFile(new URL('../src/app/obs.js', import.meta.url), 'utf8');
  runInContext(sbUI + '\n' + obs, context);
  const exportStream = () => runInContext("obsHTML([{cfg:{kind:'sub'}}], {live:true})", context);
  const clean = exportStream();
  assert.ok(!clean.includes(sbPass) && !clean.includes(obsPass), 'Stream incrusta contraseñas sin permiso');
  settings.set('chokyEmbedPass', '1');
  const embedded = exportStream();
  assert.ok(embedded.includes(sbPass) && embedded.includes(obsPass), 'Stream omite contraseñas con el permiso activo');
});

function fragmentContext(url, globals = {}) {
  const location = new URL(url);
  const history = { state: { test: true }, replaceState(state, _, url) {
    assert.equal(state, this.state);
    location.href = url;
  } };
  return createContext({ location, history, ...globals });
}

test('El fragmento elimina las contraseñas y conserva los comandos y la caché', async () => {
  const settings = new Map([['chokySB', JSON.stringify({ password: sbPass })]]);
  const context = fragmentContext('file:///export.html?v=2', {
    $: () => ({ addEventListener() {} }),
    onSaveModal() {},
    localStorage: { getItem: key => settings.get(key) },
    obsCfg: { password: obsPass }
  });
  const { location } = context;
  for (const file of ['../src/engine/base.js', '../src/app/sb-ui.js']) {
    runInContext(await readFile(new URL(file, import.meta.url), 'utf8'), context);
  }
  const url = runInContext("secretLink(fileExportURL('C:/Exports/Stream #1.html')+'#vertical')", context);
  const link = new URL(url);
  assert.equal(link.pathname, '/C:/Exports/Stream%20%231.html');
  location.hash = '#sbpass=%&malformado=%&' + link.hash.slice(1) + '#%74est';
  assert.ok(runInContext("hashSecret('sbpass')", context) === sbPass, 'Se alteró la contraseña de Streamer.bot');
  assert.ok(location.href === 'file:///export.html?v=2#malformado=%&vertical#%74est', 'No se limpió el fragmento o se perdieron los comandos');
  assert.ok(runInContext("hashSecret('obspass')", context) === obsPass, 'Se alteró la contraseña de OBS');
  assert.ok(runInContext("hashSecret('sbpass')", context) === sbPass, 'La reconexión perdió la contraseña');
  assert.equal(runInContext("hashSecret('ausente')", context), '');
  assert.deepEqual(Array.from(runInContext('hashCommands()', context)), ['vertical', 'test']);
  location.hash = '#sbpass=uno%26test%23next%25';
  assert.equal(runInContext('hashCommands().length', context), 0);
  assert.equal(location.href, 'file:///export.html?v=2');
  assert.ok(runInContext("hashSecret('sbpass')", context) === 'uno&test#next%', 'No se actualizó la contraseña');
  context.obsCfg.password = '';
  assert.deepEqual([...new URL(runInContext("secretLink('file:///export.html')", context)).hash.matchAll(/(obs|sb)pass=/g)].map(m => m[1]), ['sb']);
  runInContext("sbCfg.password = ''", context);
  assert.equal(runInContext("secretLink('file:///export.html#sbpass=&obspass=')", context), 'file:///export.html');
  assert.equal(runInContext("secretLink('file:///export.html#vertical')", context), 'file:///export.html#vertical');
});

test('El enlace en vivo limpia su URL y entrega las credenciales a cada versión', async () => {
  const base = await readFile(new URL('../src/engine/base.js', import.meta.url), 'utf8');
  const enlaces = await readFile(new URL('../src/app/enlaces.js', import.meta.url), 'utf8');
  const loader = runInContext(base + enlaces.slice(enlaces.indexOf('function lkLoader'), enlaces.indexOf('// el servidor (Windows')) +
    "\nlkLoader('Prueba', 1)", createContext({ esc: value => value }));
  const fragment = '#vertical&sbpass=' + encodeURIComponent(sbPass) + '&obspass=' + encodeURIComponent(obsPass);
  let poll, onHash;
  const frames = [];
  const context = fragmentContext('https://example.test/index.html' + fragment, {
    document: {
      createElement: () => ({ style: {}, contentWindow: { location: { replace(url) { this.href = url; } } } }),
      body: { appendChild: frame => frames.push(frame) }
    },
    URL, window: {},
    setInterval: callback => { poll = callback; },
    setTimeout() {},
    addEventListener: (_, callback) => { onHash = callback; },
    fetch: async () => ({ ok: true, text: async () => '2' })
  });
  runInContext(loader.match(/<script>([\s\S]+)<\/script>/)[1], context);
  assert.ok(context.location.hash === '#vertical', 'Las credenciales siguen en el enlace en vivo');
  assert.ok(frames[0].contentWindow.location.href === 'https://example.test/content.html?v=1' + fragment, 'El iframe inicial perdió credenciales o comandos');
  assert.ok(!frames[0].src, 'El iframe dejó el fragmento en su atributo src');
  frames[0].onload();
  context.location.hash = '#horizontal';
  onHash();
  assert.equal(frames[0].contentWindow.location.hash, '#horizontal');
  await poll();
  assert.ok(frames[1].contentWindow.location.href === 'https://example.test/content.html?v=2' + fragment.replace('vertical', 'horizontal'), 'El nuevo iframe perdió credenciales o comandos');
});

test('Streamer.bot distingue un fallo de autenticación de un fallo de conexión', async () => {
  const source = await readFile(new URL('../src/engine/sb.js', import.meta.url), 'utf8');
  for (const [message, status] of [['AUTHENTICATION_REQUIRED by server', 'auth'], ['Conexión rechazada', 'disconnected']]) {
    const statuses = [];
    const context = createContext({
      statuses, hashSecret: () => '', setTimeout: () => 1,
      StreamerbotClient: class { async connect() { throw new Error(message); } }
    });
    runInContext(source + '\nsbConnect({}, { onStatus: status => statuses.push(status) })', context);
    await new Promise(setImmediate);
    assert.deepEqual(statuses, ['connecting', status]);
  }
});

test('Los HTML exportados solo incrustan contraseñas si se activa la casilla', { skip: process.argv.includes('--unit') }, async t => {
  const { default: puppeteer } = await import('puppeteer');
  const { startFakeOBS } = await import('./fake-obs.mjs');
  const { startFakeSB } = await import('./fake-sb.mjs');
  const { requireChrome } = await import('./kit-helpers.mjs');
  const { skip } = await import('./proc.mjs');
  let executablePath;
  try {
    executablePath = requireChrome();
  } catch (err) {
    skip(err.message);
  }
  await access(app);
  const browser = await puppeteer.launch({ headless: true, executablePath });
  t.after(() => browser.close());
  const dir = await mkdtemp(join(process.env.PUPPETEER_TMP_DIR || tmpdir(), 'choky-secretos-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const page = await browser.newPage();
  await page.setOfflineMode(true);
  await page.goto(app.href, { waitUntil: 'domcontentloaded' });
  const sbPort = 18081;
  const obsPort = 14456;
  await page.evaluate(({ sbPass, obsPass, sbPort, obsPort }) => {
    localStorage.setItem('chokySB', JSON.stringify({ password: sbPass, port: sbPort }));
    localStorage.setItem('chokyOBSWS', JSON.stringify({ password: obsPass, port: obsPort }));
    localStorage.removeItem('chokyEmbedPass');
  }, { sbPass, obsPass, sbPort, obsPort });
  await page.reload({ waitUntil: 'domcontentloaded' });

  const makeExports = () => page.evaluate(() => {
    const c = { ...ELEMENTS.mascota_rx.def, kind: 'mascota_rx' };
    const scene = { id: 'secretos', name: 'Secretos', W: 320, H: 180, layers: [
      { id: 'rx', type: 'el', _c: c, bx: 'body',
        box: { x: 0, y: 0, w: 100, h: 100 }, beh: { mode: 'events' } }
    ] };
    return {
      stream: obsHTML([{ cfg: c }], { id: 'secretos', live: true }),
      alertas: obsAlertHTML(false),
      escena: sceneObsHTML(scene)
    };
  });
  const normal = await makeExports();
  const secrets = [sbPass, obsPass];
  for (const [name, html] of Object.entries(normal)) {
    for (const secret of secrets) {
      assert.ok(!html.includes(secret), `${name} incrusta una contraseña sin permiso`);
      assert.ok(!html.includes(JSON.stringify(secret).slice(1, -1)), `${name} incrusta una contraseña JSON sin permiso`);
    }
  }
  await page.evaluate(() => localStorage.setItem('chokyEmbedPass', '1'));
  const embedded = await makeExports();
  for (const [name, html] of Object.entries(embedded)) {
    assert.ok(html.includes(JSON.stringify(sbPass).slice(1, -1)), `${name} omite la contraseña de Streamer.bot`);
    if (name !== 'alertas') assert.ok(html.includes(JSON.stringify(obsPass).slice(1, -1)), `${name} omite la contraseña de OBS`);
  }
  await page.evaluate(() => localStorage.removeItem('chokyEmbedPass'));

  try {
    const sb = await startFakeSB({ port: sbPort, password: sbPass });
    t.after(() => sb.stop());
    const obs = await startFakeOBS({ port: obsPort, password: obsPass });
    t.after(() => obs.stop());
  } catch (err) {
    if (err.code !== 'EPERM' && err.code !== 'EACCES') throw err;
    // skip() sale del proceso. Deja que se ejecuten primero los otros hooks de limpieza.
    t.after(() => skip('La plataforma impide abrir los WebSocket locales de prueba.'));
    return;
  }
  const fragment = await page.evaluate(() => new URL(secretLink('file:///export.html')).hash);
  const overlay = await browser.newPage();
  await overlay.setRequestInterception(true);
  overlay.on('request', request => {
    if (/^https?:/.test(request.url())) request.abort();
    else request.continue();
  });
  for (const [name, html] of Object.entries(normal)) {
    const path = join(dir, name + '.html');
    await writeFile(path, html, { mode: 0o600 });
    const url = pathToFileURL(path).href;
    const usesOBS = name !== 'alertas';
    // Evita que un fallo de navegación de Chromium incluya el fragmento en el informe.
    await overlay.goto(url + fragment + '&debug&malformado=%', { waitUntil: 'domcontentloaded' })
      .catch(() => assert.fail(`No se pudo abrir la exportación ${name} con fragmento`));
    await overlay.waitForFunction(usesOBS => window.__sb === 'connected' &&
      (!usesOBS || window.__obsws === 'connected'), { timeout: 6000 }, usesOBS);
    assert.ok(await overlay.evaluate(() => location.hash === '#debug&malformado=%'), `${name} no limpió el fragmento`);
    await assertNoSecretText(overlay, secrets, name);
    await overlay.goto(url + '?sin-credenciales', { waitUntil: 'domcontentloaded' });
    await overlay.waitForFunction(usesOBS => {
      const visible = document.body.innerText;
      return /Streamer\.bot[^\n]*autenticación/i.test(visible) && (!usesOBS || /OBS[^\n]*autenticación/i.test(visible));
    }, { timeout: 6000 }, usesOBS);
    await assertNoSecretText(overlay, secrets, name);
  }

  const loader = await page.evaluate(() => lkLoader('Prueba en vivo', 1));
  const index = join(dir, 'index.html');
  await writeFile(index, loader, { mode: 0o600 });
  await writeFile(join(dir, 'content.html'), normal.stream, { mode: 0o600 });
  await overlay.goto(pathToFileURL(index).href + fragment + '&debug', { waitUntil: 'load' })
    .catch(() => assert.fail('No se pudo abrir el enlace en vivo con fragmento'));
  const iframe = await overlay.waitForSelector('iframe');
  const frame = await iframe.contentFrame();
  await frame.waitForFunction(() => window.__sb === 'connected' && window.__obsws === 'connected', { timeout: 6000 });
  assert.ok(await overlay.evaluate(() => location.hash === '#debug' && !document.querySelector('iframe').hasAttribute('src')), 'El cargador retuvo las credenciales');
  assert.ok(await frame.evaluate(() => location.hash === '#debug'), 'El iframe retuvo las credenciales o perdió el comando');
});

async function assertNoSecretText(page, secrets, name) {
  const hasSecret = await page.evaluate(secrets => secrets.some(secret =>
    document.body.innerText.includes(secret) || document.body.innerText.includes(encodeURIComponent(secret))), secrets);
  assert.ok(!hasSecret, `${name} muestra una contraseña en la página`);
}
