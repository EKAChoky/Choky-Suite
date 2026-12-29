import { NtExecutable, NtExecutableResource } from 'pe-library';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { inflateRawSync } from 'node:zlib';
import { SHARE_FORBIDDEN, shareText } from './share-subs.mjs';
import { writeZip } from './zip.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const exec = promisify(execFile);
const env = { ...process.env };
delete env.NEUTRALINO_BIN;
delete env.NEUTRALINO_BIN_DIR;
delete env.CHOKY_SHARE_OUT;
const run = (script, args = [], options = {}) => exec(process.execPath, [join(root, script), ...args], { cwd: root, env, ...options });

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'choky-dist-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function packagingWorkspace(t) {
  const cwd = workspace(t);
  for (const name of ['package.json', 'app/neutralino.config.json', 'app/icon.ico', 'app/resources/js', 'app/resources/icons', 'vendor']) {
    cpSync(join(root, name), join(cwd, name), { recursive: true });
  }
  return cwd;
}

test('el filtro de share detecta handles y rutas personales sin tocar la marca', () => {
  const handles = ['EKAChoky', 'ELChoky', '@iChokyTV_clips', '@iChokyTV_directos', '@ChokyPlay', '@chokyvlogs', '@CosasdeOtrosGames'];
  for (const handle of handles) {
    for (const spelling of [handle, handle.toUpperCase()]) {
      assert.notEqual(spelling.search(SHARE_FORBIDDEN), -1, spelling);
      assert.equal(shareText(spelling).search(SHARE_FORBIDDEN), -1, spelling);
    }
  }
  for (const personal of [String.raw`C:\Users\alguien`, String.raw`c:\\Users\\alguien`, 'file:///C:/Users/alguien',
    '/home/alguien', 'file:///home/alguien', 'D:/ChokyStream', String.raw`d:\\ChokyStream\\Overlays`]) {
    assert.notEqual(personal.search(SHARE_FORBIDDEN), -1, personal);
  }
  for (const neutral of ['Choky Studio', 'chokyProfile', 'ChokyPlayer', 'https://example.org/home/ayuda', 'C:/UsersGuide', 'D:/MiStream']) {
    assert.equal(neutral.search(SHARE_FORBIDDEN), -1, neutral);
    assert.equal(shareText(neutral), neutral);
  }
});

test('share crea un ZIP con el destino por defecto, variable o argumento', { skip: process.platform === 'win32' }, async t => {
  const cwd = packagingWorkspace(t);
  const guides = ['GUIA_STREAM.md', 'GUIA_CARTELES.md', 'GUIA_STINGERS.md', 'GUIA_MASCOTA_REACTIVA.md', 'GUIA_EFECTOS.md'];
  for (const name of ['package.json', 'streamerbot', 'vendor/fonts/LICENSES.txt', 'vendor/three-LICENSE.txt', ...guides]) {
    cpSync(join(root, name), join(cwd, name), { recursive: true });
  }
  const exeDir = join(cwd, 'app/dist/BotonesSuscripcion');
  const exe = join(exeDir, 'BotonesSuscripcion-win_x64.exe');
  const ffmpeg = join(cwd, 'vendor-bin/ffmpeg');
  mkdirSync(exeDir, { recursive: true });
  mkdirSync(ffmpeg, { recursive: true });
  const buildMetadata = '\0/home/alguien/runtime\0builder@gmail.com\0';
  writeFileSync(exe, `edición para compartir${buildMetadata}`);
  writeFileSync(join(ffmpeg, 'ffmpeg.exe'), `ffmpeg de prueba${buildMetadata}`);
  writeFileSync(join(ffmpeg, 'LICENSE.txt'), 'licencia de prueba');

  const { appVersion } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  const name = `ChokyStudio-v${appVersion}`;
  const withShareOut = { ...env, CHOKY_SHARE_OUT: 'variable de salida' };
  for (const [out, args, options] of [
    ['dist/compartir', [], { cwd }],
    [withShareOut.CHOKY_SHARE_OUT, [], { cwd, env: withShareOut }],
    ['ruta explícita', ['--out', 'ruta explícita'], { cwd, env: withShareOut }],
  ]) {
    await run('tools/package-share.mjs', args, options);
    const zip = readFileSync(join(cwd, out, `${name}.zip`));
    assert.equal(zip.readUInt32LE(0), 0x04034b50);
    const guide = `${name}/streamerbot/LEEME_Streamerbot.md`;
    assert.ok(zip.includes(guide));
    assert.ok(zip.includes(`${name}/ffmpeg/ffmpeg.exe`));
  }

  const refused = join(cwd, 'rechazado');
  writeFileSync(exe, 'edición para compartir\0iChokyTV');
  await assert.rejects(run('tools/package-share.mjs', ['--out', refused], { cwd }), /datos personales en BotonesSuscripcion\.exe/);
  writeFileSync(exe, `edición para compartir${buildMetadata}`);
  writeFileSync(join(ffmpeg, 'ffmpeg.exe'), 'ffmpeg\0ELChoky');
  await assert.rejects(run('tools/package-share.mjs', ['--out', refused], { cwd }), /datos personales en ffmpeg\/ffmpeg\.exe/);
  writeFileSync(join(ffmpeg, 'ffmpeg.exe'), `ffmpeg de prueba${buildMetadata}`);
  writeFileSync(join(ffmpeg, 'LICENSE.txt'), 'contacto de prueba: builder@gmail.com');
  await assert.rejects(run('tools/package-share.mjs', ['--out', refused], { cwd }), /datos personales en ffmpeg\/LICENSE\.txt/);
  writeFileSync(join(ffmpeg, 'LICENSE.txt'), 'licencia de prueba');
  writeFileSync(join(cwd, 'GUIA_STREAM.md'), 'file:///C:/Users/alguien/privado');
  await assert.rejects(run('tools/package-share.mjs', ['--out', refused], { cwd }), /datos personales en GUIA_STREAM\.md/);
  assert.equal(existsSync(join(refused, `${name}.zip`)), false);
});

function buildWorkspace(t) {
  const cwd = packagingWorkspace(t);
  for (const name of ['streamerbot', 'after-effects', 'restaurar']) {
    cpSync(join(root, name), join(cwd, name), { recursive: true });
  }
  return cwd;
}

test('build genera configuraciones y HTML nativos para los tres destinos', async t => {
  const cwd = buildWorkspace(t);
  const configPath = join(cwd, 'app/neutralino.config.json');
  const sourceConfig = readFileSync(configPath, 'utf8');
  const original = JSON.parse(sourceConfig);
  assert.equal(original.nativeAllowList.length, 24);
  assert.ok(original.nativeAllowList.includes('os.spawnProcess'));
  assert.ok(original.nativeAllowList.includes('os.updateSpawnedProcess'));
  await run('build.mjs', [], { cwd });

  for (const target of ['arch', 'fedora', 'windows']) {
    const dir = join(cwd, 'dist', target);
    const rawConfig = readFileSync(join(dir, 'neutralino.config.json'), 'utf8');
    const config = JSON.parse(rawConfig);
    assert.equal(config.dataLocation, target === 'windows' ? 'app' : 'system', target);
    assert.equal(config.storageLocation, config.dataLocation, target);
    assert.deepEqual(config.nativeAllowList, original.nativeAllowList, target);
    assert.equal(rawConfig.search(SHARE_FORBIDDEN), -1, target);
    const html = readFileSync(join(dir, 'resources/index.html'), 'utf8');
    assert.ok(html.includes('<script src="/js/neutralino.js"></script>'), target);
    assert.equal(html.search(SHARE_FORBIDDEN), -1, target);
  }
  assert.equal(readFileSync(configPath, 'utf8'), sourceConfig);
  assert.equal(existsSync(join(cwd, 'app/resources/index.html')), false);
});

test('build --share genera su configuración en dist/compartir y conserva la de app', async t => {
  const cwd = packagingWorkspace(t);
  const configPath = join(cwd, 'app/neutralino.config.json');
  const sourceConfig = readFileSync(configPath, 'utf8');
  const { appVersion } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));

  await run('build.mjs', ['--share'], { cwd });

  const shareDir = join(cwd, 'dist/compartir');
  const shareConfig = JSON.parse(readFileSync(join(shareDir, 'neutralino.config.json'), 'utf8'));
  assert.equal(shareConfig.applicationId, 'com.chokystudio.compartir');
  assert.equal(shareConfig.port, 52734);
  assert.equal(shareConfig.modes.window.title, `Choky Studio v${appVersion} (edición para compartir)`);
  assert.ok(existsSync(join(shareDir, 'resources/index.html')));
  assert.ok(existsSync(join(cwd, `releases/v${appVersion}/compartir/BotonesSuscripcion-v${appVersion}-compartir.html`)));
  assert.equal(readFileSync(configPath, 'utf8'), sourceConfig);
  assert.equal(existsSync(join(cwd, 'app/resources/index.html')), false);
});

test('dist falla con una indicación clara si no hay binario local', async t => {
  const cwd = workspace(t);
  for (const target of ['arch', 'fedora', 'windows']) {
    await assert.rejects(run('tools/dist.mjs', [target], { cwd }), error => {
      assert.equal(error.code, 1);
      assert.match(error.stderr, /falta.*binario.*app\/bin.*NEUTRALINO_BIN/i);
      assert.match(error.stderr, target === 'windows' ? /neutralino-win_x64\.exe/ : /neutralino-linux_x64/);
      return true;
    });
  }
  assert.equal(existsSync(join(cwd, 'dist')), false);
});

test('dist arma Linux con el binario de app/bin o de NEUTRALINO_BIN_DIR', async t => {
  const cwd = packagingWorkspace(t);
  const local = join(cwd, 'app/bin');
  const override = join(cwd, 'binarios locales');
  mkdirSync(local);
  mkdirSync(override);
  writeFileSync(join(local, 'neutralino-linux_x64'), 'binario arch');
  writeFileSync(join(override, 'neutralino-linux_x64'), 'binario fedora');
  await run('tools/dist.mjs', ['arch'], { cwd });
  await run('tools/dist.mjs', ['fedora'], { cwd, env: { ...env, NEUTRALINO_BIN_DIR: override } });
  for (const target of ['arch', 'fedora']) {
    const exe = join(cwd, 'dist', target, 'chokystudio');
    assert.equal(readFileSync(exe, 'utf8'), `binario ${target}`);
    if (process.platform !== 'win32') assert.equal(statSync(exe).mode & 0o777, 0o755);
  }
});

test('build y dist eliminan los restos de un destino anterior', async t => {
  const cwd = buildWorkspace(t);
  mkdirSync(join(cwd, 'app/bin'));
  writeFileSync(join(cwd, 'app/bin/neutralino-linux_x64'), 'binario arch');
  const target = join(cwd, 'dist/arch');
  const staleDir = join(target, 'obsoleto');

  for (const [script, args] of [['build.mjs', []], ['tools/dist.mjs', ['arch']]]) {
    await t.test(script, async () => {
      mkdirSync(staleDir, { recursive: true });
      writeFileSync(join(staleDir, 'archivo.txt'), 'resto anterior');
      await run(script, args, { cwd });
      assert.equal(existsSync(staleDir), false);
      assert.ok(existsSync(join(target, 'resources/index.html')));
    });
  }
});

test('dist arma un ZIP de Windows con el binario indicado y los recursos', async t => {
  const cwd = packagingWorkspace(t);
  const binary = join(cwd, "binario local de prueba.exe");
  writeFileSync(binary, Buffer.from(NtExecutable.createEmpty(false, false).generate()));
  await run('tools/dist.mjs', ['windows'], { cwd, env: { ...env, NEUTRALINO_BIN: binary } });

  const { appVersion } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  const dist = join(cwd, 'dist');
  const zip = readFileSync(join(dist, `ChokyStudio-${appVersion}-win-x64.zip`));
  const entries = [];
  let offset = 0;
  while (zip.readUInt32LE(offset) === 0x04034b50) {
    const length = zip.readUInt32LE(offset + 18);
    const nameLength = zip.readUInt16LE(offset + 26);
    const nameOffset = offset + 30;
    const name = zip.toString('utf8', nameOffset, nameOffset + nameLength);
    const start = nameOffset + nameLength + zip.readUInt16LE(offset + 28);
    const packed = zip.subarray(start, start + length);
    const data = zip.readUInt16LE(offset + 8) === 8 ? inflateRawSync(packed) : packed;
    assert.deepEqual(data, readFileSync(join(dist, 'windows', name)), name);
    entries.push(name);
    offset = start + length;
  }
  assert.deepEqual(entries.sort(), ['ChokyStudio.exe', 'icon.ico', 'neutralino.config.json', 'resources/icons/appIcon.png', 'resources/index.html', 'resources/js/neutralino.js']);
  assert.equal(zip.readUInt32LE(offset), 0x02014b50);
  const exe = NtExecutable.from(readFileSync(join(dist, 'windows/ChokyStudio.exe')));
  assert.equal(exe.newHeader.optionalHeader.subsystem, 2);
  const icons = NtExecutableResource.from(exe).entries.filter(e => e.type === 3);
  assert.deepEqual(icons.map(e => Buffer.from(e.bin).readUInt32BE(16)), [16, 24, 32, 48, 64, 128, 256]);
});

test('el ZIP conserva sus bytes aunque cambie el orden del directorio', t => {
  const cwd = workspace(t);
  const input = join(cwd, 'input');
  const nested = join(input, 'carpeta');
  mkdirSync(nested, { recursive: true });
  writeFileSync(join(input, 'archivo.txt'), 'raíz');
  writeFileSync(join(nested, 'z.txt'), 'último');
  writeFileSync(join(nested, 'a.txt'), 'primero');
  const first = join(cwd, 'first.zip');
  const second = join(cwd, 'second.zip');
  const readdir = fs.readdirSync;
  let reverse = false;
  // El sistema de archivos puede devolver el mismo orden aunque se creen los archivos en otro orden.
  const readDirectory = t.mock.method(fs, 'readdirSync', (...args) => {
    const entries = readdir(...args);
    return reverse ? entries.reverse() : entries;
  });
  syncBuiltinESMExports();
  try {
    writeZip(first, input);
    reverse = true;
    writeZip(second, input);
    assert.equal(readDirectory.mock.callCount(), 4);
  } finally {
    readDirectory.mock.restore();
    syncBuiltinESMExports();
  }
  assert.ok(readFileSync(first).equals(readFileSync(second)), 'los ZIP deben ser idénticos byte a byte');
});

test('el ZIP rechaza un nombre con barra invertida', { skip: process.platform === 'win32' }, t => {
  const cwd = workspace(t);
  const input = join(cwd, 'input');
  const output = join(cwd, 'output.zip');
  mkdirSync(input);
  writeFileSync(join(input, 'carpeta\\archivo.txt'), 'nombre no válido');
  assert.throws(() => writeZip(output, input), /ZIP: nombre de entrada no válido/);
  assert.equal(existsSync(output), false);
});
