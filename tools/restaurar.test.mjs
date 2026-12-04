import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { exe, openPC } from './kit-helpers.mjs';

const invalidPaths = ['../x.txt', 'C:/z.txt', '/abs.txt', 'a/../../y.txt', 'a\\..\\..\\w.txt',
  'copia//extra.txt', 'OBS/cOn.txt', 'OBS/perfiles/lpt9/config.ini', 'OBS/escenas./x.json', 'OBS/prueba.txt '];
const source = ['save.js', 'setup-backup.js'].map(name => readFileSync(new URL(`../src/app/${name}`, import.meta.url), 'utf8')).join('\n');
const enc = new TextEncoder();
const item = (name, value) => ({ name, data: enc.encode(value) });

function setupInNode(decompress = DecompressionStream) {
  const data = new Map();
  const storage = {
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
  const writes = [];
  const session = new Map();
  const context = {
    Blob, DecompressionStream: decompress, Response, TransformStream, TextEncoder, TextDecoder,
    window: {}, localStorage: storage,
    sessionStorage: { setItem: (key, value) => session.set(key, value) }, location: { reload() {} },
    NEU: false, fileAssets: {}, AKEY: 'subBtnAsset_', cancel: false,
    confirm: () => true, addEventListener() {},
    $: id => id === 'setupRoot' ? null : { addEventListener() {}, style: {} },
    Neutralino: { storage: { setData: async key => writes.push(key) } },
  };
  const api = runInNewContext(`${source}\n({ setup: window.__setup, safeRel, deliverInto, setupWriteAll })`, context);
  context.NEU = true;
  return { ...api, storage, writes, session };
}

test('rechaza rutas ZIP inválidas antes de aplicar la copia', async () => {
  const { setup } = setupInNode();
  for (const bad of invalidPaths) {
    const zip = setup.makeZip([item('copia/app/almacen.json', '{"localStorage":{}}'), item(bad, 'prueba')]);
    const buf = await zip.arrayBuffer();
    await assert.rejects(() => setup.setupUnzip(buf), error => error.message === `ruta no permitida: ${bad}`);
  }
});

test('valida las rutas antes de crear directorios o entregar un lote', async () => {
  const { safeRel, deliverInto, setupWriteAll } = setupInNode();
  assert.equal(safeRel('OBS\\escenas\\prueba.txt'), 'OBS/escenas/prueba.txt');
  assert.equal(safeRel('OBS/COM10.txt'), 'OBS/COM10.txt');
  for (const name of ['', 'OBS/a:b', 'OBS/a\0b', 'OBS/a\nb', 'OBS/a\x7fb', 'a//b', 'a/',
    'OBS/CON', 'OBS/prn.txt', 'OBS/AUX/test', 'NUL.log', 'COM1.txt', 'lpt9', 'OBS/a./b', 'OBS/a /b']) {
    assert.throws(() => safeRel(name), error => error.message === `ruta no permitida: ${name}`);
  }
  await assert.rejects(deliverInto('../x.txt', new Blob()), /ruta no permitida/);
  await assert.rejects(setupWriteAll([item('válido.txt', 'prueba'), item('../x.txt', 'prueba')]), /ruta no permitida/);
});

test('permite las entradas de directorio de un ZIP que contiene la carpeta de la copia', async () => {
  const { setup } = setupInNode();
  const zip = setup.makeZip([item('copia/', ''), item('copia/app/', ''), item('copia/app/almacen.json', '{}')]);
  const entries = await setup.setupUnzip(await zip.arrayBuffer());
  assert.deepEqual(Array.from(entries, entry => entry.name), ['app/almacen.json']);
});

test('limita los bytes descomprimidos por archivo y por ZIP', async () => {
  const { setup } = setupInNode();
  // ZIP estándar con dos archivos deflate de 16 bytes cada uno.
  const deflated = Uint8Array.from(Buffer.from(
    'UEsDBBQAAAAIAAAAIQAz8MRoEgAAABAAAAAFAAAAYS50eHQzMDQyNjE1M7ewTExKTklNAwBQSwMEFAAAAAgAAAAhADPwxGgSAAAAEAAA' +
    'AAUAAABiLnR4dDMwNDI2MTUzt7BMTEpOSU0DAFBLAQIUAxQAAAAIAAAAIQAz8MRoEgAAABAAAAAFAAAAAAAAAAAAAACAAQAAAABhLnR4' +
    'dFBLAQIUAxQAAAAIAAAAIQAz8MRoEgAAABAAAAAFAAAAAAAAAAAAAACAATUAAABiLnR4dFBLBQYAAAAAAgACAGYAAABqAAAAAAA=',
    'base64',
  )).buffer;
  const stored = await setup.makeZip([item('a.txt', '0123456789abcdef'), item('b.txt', '0123456789abcdef')]).arrayBuffer();
  for (const buf of [stored, deflated]) {
    await assert.rejects(setup.setupUnzip(buf, { maxFile: 15, maxTotal: 32 }), /a\.txt.*límite.*por archivo/);
    await assert.rejects(setup.setupUnzip(buf, { maxFile: 16, maxTotal: 31 }), /límite.*total/);
    const entries = await setup.setupUnzip(buf, { maxFile: 16, maxTotal: 32 });
    assert.deepEqual(Array.from(entries, entry => new TextDecoder().decode(entry.data)), ['0123456789abcdef', '0123456789abcdef']);
  }
  // Simula más bytes emitidos por el descompresor, con el mismo ZIP de prueba.
  class LargerOutput extends TransformStream {
    constructor() {
      super({ transform() {}, flush: controller => controller.enqueue(new Uint8Array(17)) });
    }
  }
  const { setup: streamed } = setupInNode(LargerOutput);
  await assert.rejects(streamed.setupUnzip(deflated, { maxFile: 16, maxTotal: 36 }), /a\.txt.*límite.*por archivo/);
  await assert.rejects(streamed.setupUnzip(deflated, { maxFile: 17, maxTotal: 33 }), /límite.*total/);
});

test('filtra ajustes, archivos y credenciales de Mi setup', async () => {
  const { setup, storage, writes } = setupInNode();
  const sample = crypto.randomUUID();
  const blocked = ['chokyLinks', 'chokyLinkReg', 'chokyLinkServers', 'chokySetup', 'chokyLastDirs',
    'subBtnDir', 'subBtnDir2', 'chokyEmbedPass', 'chokyLIVE_prueba', 'chokySaveAs'];
  for (const key of blocked) storage.setItem(key, '1');
  storage.setItem('chokySB', JSON.stringify({ host: 'localhost', port: 8080, password: sample }));
  storage.setItem('chokyOBSWS', JSON.stringify({ host: 'localhost', port: 4455, password: sample }));
  storage.setItem('chokyLinks', JSON.stringify({ token: sample }));
  const localStorage = Object.fromEntries(blocked.map(key => [key, '0']));
  localStorage.subBtnPresets = '{"prueba":{}}';
  localStorage.chokySB = JSON.stringify({ host: '127.0.0.2', port: 9090, endpoint: '/ws', password: '' });
  localStorage.chokyOBSWS = JSON.stringify({ host: '127.0.0.2', port: 4456, endpoint: '/ws', password: '' });
  const backup = setup.makeZip([item('app/almacen.json', JSON.stringify(setup.setupStore()))]);
  assert.ok(!(await backup.text()).includes(sample), 'el ZIP no conserva las credenciales');
  const zip = setup.makeZip([item('app/almacen.json', JSON.stringify({ localStorage, files: { '../a': 'mal', ok: 'bien' } }))]);
  await setup.setupApply(await setup.setupUnzip(await zip.arrayBuffer()));
  assert.ok(blocked.every(key => key === 'chokyLinks' || storage.getItem(key) === '1'));
  assert.ok(JSON.parse(storage.getItem('chokyLinks')).token === sample);
  assert.equal(storage.getItem('subBtnPresets'), localStorage.subBtnPresets);
  const sb = JSON.parse(storage.getItem('chokySB'));
  const obs = JSON.parse(storage.getItem('chokyOBSWS'));
  assert.ok(sb.host === 'localhost' && sb.password === sample && sb.port === 9090 && sb.endpoint === '/ws');
  assert.ok(obs.host === 'localhost' && obs.password === sample && obs.port === 4456 && !Object.hasOwn(obs, 'endpoint'));
  assert.deepEqual(writes, ['a_ok']);
});

test('omite y cuenta los valores inválidos sin perder los ajustes y archivos válidos', async () => {
  const { setup, storage, writes, session } = setupInNode();
  const rejected = {
    chokyTab: 1, chokyThemes: '{', chokyAlerts: '[]', chokyScenes: 'null', chokyPacks: '42',
    chokyTab_qr: '"texto"', subBtnSnd_pop: { u: 'audio' }, subBtnCal: '{}', subBtnAsset_foto: false,
  };
  const accepted = { chokyPvH: '0.4', chokyProfile: '{}', subBtnPresets: '{"nuevo":{}}' };
  for (const key of Object.keys(rejected)) storage.setItem(key, 'anterior');
  const files = { foto: 'válida', audio: 42 };
  await setup.setupApply([item('app/almacen.json', JSON.stringify({ localStorage: { ...rejected, ...accepted }, files }))]);
  for (const key of Object.keys(rejected)) assert.equal(storage.getItem(key), 'anterior', key);
  for (const [key, value] of Object.entries(accepted)) assert.equal(storage.getItem(key), value, key);
  assert.deepEqual(writes, ['a_foto']);
  assert.match(session.get('chokyRestored'), /10 entradas omitidas/);
  await setup.setupApply([item('app/almacen.json', JSON.stringify({ localStorage: { subBtnCal: '[]' } }))]);
  assert.equal(storage.getItem('subBtnCal'), '[]');
});

test('conserva el endpoint anterior si la copia trae caracteres inválidos', async () => {
  const { setup, storage } = setupInNode();
  storage.setItem('chokySB', JSON.stringify({ port: 8080, endpoint: '/anterior' }));
  for (const endpoint of ['/ws?a=b', '/ws#fragmento', '/w s', '/ws\n', '/ws\r', '/ws\t', 'ws', '']) {
    const localStorage = { chokySB: JSON.stringify({ port: 9090, endpoint }) };
    await setup.setupApply([item('app/almacen.json', JSON.stringify({ localStorage }))]);
    assert.deepEqual(JSON.parse(storage.getItem('chokySB')), { port: 9090, endpoint: '/anterior' });
  }
});

const skip = process.argv.includes('--unit') ? 'solo pruebas unitarias'
  : !exe || !existsSync(exe) ? 'requiere Chrome o Chromium (CHOKY_CHROME)' : false;

test('Restaurar una copia de Mi setup en PC', { skip }, async t => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'choky-restaurar-'));
  const dest = path.join(tmp, 'destino');
  mkdirSync(dest);
  const reporter = { errors: [] };
  let browser;
  try {
    const { b2, pg } = await openPC(path.join(tmp, 'pc'), 'restaurar', reporter);
    browser = b2;
    for (const bad of invalidPaths) {
      await t.test(`rechaza todo el ZIP con ${bad}`, async () => {
        const result = await pg.evaluate(async (bad, dest) => {
          window.__picks = [dest];
          const enc = new TextEncoder();
          const zip = __setup.makeZip([
            { name: 'copia/app/almacen.json', data: enc.encode('{"localStorage":{}}') },
            { name: 'copia/OBS/valido.txt', data: enc.encode('prueba') },
            { name: bad, data: enc.encode('prueba') },
          ]);
          // La restauración no debe llegar a tocar el disco si falla la lectura.
          try { await __setup.setupUnzip(await zip.arrayBuffer()); }
          catch (err) { return { message: err.message, picks: window.__picks.length }; }
          return null;
        }, bad, dest);
        assert.equal(result?.message, `ruta no permitida: ${bad}`, 'la lectura rechaza el ZIP e identifica la entrada');
        assert.equal(result.picks, 1);
        assert.deepEqual(readdirSync(dest), []);
        assert.deepEqual(readdirSync(tmp).sort(), ['destino', 'pc']);
      });
    }

    await t.test('el ZIP generado omite contraseñas y datos de enlaces', async () => {
      const result = await pg.evaluate(async () => {
        const sample = crypto.randomUUID();
        const enc = new TextEncoder();
        localStorage.setItem('chokySB', JSON.stringify({ port: 8080, password: sample }));
        localStorage.setItem('chokyOBSWS', JSON.stringify({ port: 4455, password: sample }));
        localStorage.setItem('chokyLinks', JSON.stringify({ token: sample }));
        localStorage.setItem('chokyLinkReg', JSON.stringify({ token: sample }));
        const store = __setup.setupStore();
        const zip = __setup.makeZip([{ name: 'app/almacen.json', data: enc.encode(JSON.stringify(store)) }]);
        return {
          leaked: (await zip.text()).includes(sample),
          sb: JSON.parse(store.localStorage.chokySB).password === '',
          obs: JSON.parse(store.localStorage.chokyOBSWS).password === '',
          links: Object.hasOwn(store.localStorage, 'chokyLinks') || Object.hasOwn(store.localStorage, 'chokyLinkReg'),
        };
      });
      assert.deepEqual(result, { leaked: false, sb: true, obs: true, links: false });
    });

    await t.test('restaura presets y solo los campos admitidos de conexión', async () => {
      const [response] = await Promise.all([
        pg.waitForNavigation({ waitUntil: 'load' }),
        pg.evaluate(async dest => {
          const sample = crypto.randomUUID();
          const blocked = ['chokyLinks', 'chokySetup', 'subBtnDir', 'chokyEmbedPass', 'chokyLIVE_prueba', 'chokySaveAs'];
          window.__picks = [dest];
          for (const key of blocked) localStorage.setItem(key, '1');
          localStorage.setItem('subBtnPresets', '{}');
          localStorage.setItem('chokySB', JSON.stringify({ host: '127.0.0.2', port: 8080, endpoint: '/', password: sample }));
          localStorage.setItem('chokyOBSWS', JSON.stringify({ host: '127.0.0.2', port: 4455, password: sample }));
          sessionStorage.setItem('pruebaRestaurar', JSON.stringify({ sample, blocked }));
          Neutralino.storage.setData = async key => {
            const keys = JSON.parse(sessionStorage.getItem('pruebaAssets') || '[]');
            sessionStorage.setItem('pruebaAssets', JSON.stringify([...keys, key]));
          };
          const localStorageData = Object.fromEntries(blocked.map(key => [key, '0']));
          localStorageData.chokySB = JSON.stringify({ host: '127.0.0.3', port: 9090, endpoint: '/ws', password: '' });
          localStorageData.chokyOBSWS = JSON.stringify({ host: '127.0.0.3', port: 4456, password: '', endpoint: '/ws' });
          localStorageData.subBtnPresets = '{"Preset restaurado":{}}';
          const enc = new TextEncoder();
          const zip = __setup.makeZip([
            { name: 'copia/app/almacen.json', data: enc.encode(JSON.stringify({ localStorage: localStorageData, files: { '../a': 'inválido', 'imagen-1': 'válido' } })) },
            { name: 'copia/OBS/escenas/prueba.txt', data: enc.encode('prueba') },
          ]);
          await __setup.setupApply(await __setup.setupUnzip(await zip.arrayBuffer()));
        }, dest),
      ]);
      assert.ok(response === null || response.ok(), 'la app recarga tras restaurar');
      const result = await pg.evaluate(() => {
        const { blocked, sample } = JSON.parse(sessionStorage.getItem('pruebaRestaurar'));
        const sb = JSON.parse(localStorage.getItem('chokySB'));
        const obs = JSON.parse(localStorage.getItem('chokyOBSWS'));
        return {
          blocked: blocked.every(key => localStorage.getItem(key) === '1'),
          preset: Object.hasOwn(JSON.parse(localStorage.getItem('subBtnPresets')), 'Preset restaurado'),
          sb: sb.host === '127.0.0.2' && sb.password === sample && sb.port === 9090 && sb.endpoint === '/ws',
          obs: obs.host === '127.0.0.2' && obs.password === sample && obs.port === 4456 && !Object.hasOwn(obs, 'endpoint'),
          files: JSON.parse(sessionStorage.getItem('pruebaAssets')),
        };
      });
      assert.deepEqual(result, { blocked: true, preset: true, sb: true, obs: true, files: ['a_imagen-1'] });
      const [batch] = readdirSync(dest);
      assert.ok(batch && existsSync(path.join(dest, batch, 'OBS', 'escenas', 'prueba.txt')));
      assert.deepEqual(readdirSync(tmp).sort(), ['destino', 'pc']);
    });
    assert.equal(reporter.errors.length, 0, 'la app no registró errores de página');
  } finally {
    try { await browser?.close(); }
    finally { rmSync(tmp, { recursive: true, force: true }); }
  }
});
