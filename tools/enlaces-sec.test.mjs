import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';
import { assemble } from './assemble.mjs';
import { serverCases } from './lk-cases.mjs';
import { onCleanup, shxAsync, skip } from './proc.mjs';

const source = await readFile(new URL('../src/app/enlaces.js', import.meta.url), 'utf8');
const ps = /const LK_PS = (?:String\.raw)?`([^`]+)`;/.exec(source)?.[1];
assert.ok(ps, 'plantilla LK_PS');

const ping = /if\(\$p -eq '\/__ping'\)\s*\{([\s\S]*?)\n  \}/.exec(ps)?.[1] ?? '';
const stop = /if\(\$p -eq '\/__stop'\)\s*\{([\s\S]*?)\n  \}/.exec(ps)?.[1] ?? '';
const rules = [
  ['token leído del archivo privado bajo la raíz', /\$tokenFile=Join-Path \$rootFull '\.choky-stop\.token'[\s\S]*?\[IO\.File\]::ReadAllText\(\$tokenFile\)/],
  ['token nuevo criptográfico y publicado de forma atómica', /RandomNumberGenerator\]::Create\(\)[\s\S]*?\.GetBytes\(\$bytes\)[\s\S]*?\[IO\.File\]::Move\(\$tmpToken,\$tokenFile\)/],
  ['Host limitado a los dos nombres locales, con 403', /\$hostHeader\s*=\s*\$c\.Request\.Headers\['Host'\][^\n]*\n\s*if\(\$hostHeader -ne "127\.0\.0\.1:\$Port" -and \$hostHeader -ne "localhost:\$Port"\)\{[^\n]*403/],
  ['solo GET y HEAD para recursos y POST para la parada, con 405', /if\(\$method -cne 'GET' -and \$method -cne 'HEAD' -and -not \(\$method -ceq 'POST' -and \$p -eq '\/__stop'\)\)\{[^\n]*405/],
  ['ruta sin normalizar y decodificada antes de validarla', /\[Uri\]::UnescapeDataString\(\(\$c\.Request\.RawUrl -split/],
  ['rechazo de NUL y dos puntos', /\$p\.Contains\('\:'\) -or \$p\.Contains\(\[char\]0\)/],
  ['rechazo de segmentos .. y dotfiles', /\$p -split '\/'\s*\|\s*Where-Object\s*\{\s*\$_ -eq '\.\.' -or \$_\.StartsWith\('\.'\)/],
  ['solo extensiones de $types', /if\(-not \$types\.ContainsKey\(\$ext\)[^\n]*\)\{[^\n]*404/],
  ['raíz absoluta con separador final', /\$rootFull\s*=\s*\[IO\.Path\]::GetFullPath\(\$Root\)\.TrimEnd\([^\n]+\)\s*\+\s*\[IO\.Path\]::DirectorySeparatorChar/],
  ['comparación de la ruta absoluta con la raíz mediante OrdinalIgnoreCase', /\$full\s*=\s*\[IO\.Path\]::GetFullPath[\s\S]*?-not \$full\.StartsWith\(\$rootFull,\s*\[StringComparison\]::OrdinalIgnoreCase\)/],
];
for (const [name, pattern] of rules) assert.ok(pattern.test(ps), name);
assert.match(stop, /\$c\.Request\.InputStream[\s\S]*?\$body -cne \$Token[^\n]*403[\s\S]*?\$l\.Stop\(\)/, 'parada condicionada al token exacto en el cuerpo');
assert.match(ping, /Headers\.Add\('Access-Control-Allow-Origin','\*'\)/i, 'CORS en el ping');
assert.match(ping, /GetBytes\('choky ver=2'\)/, 'el ping anuncia la versión 2');
assert.equal(ps.match(/Access-Control-Allow-Origin/gi)?.length, 1, 'CORS solo en el ping');
assert.doesNotMatch(source, /-Token |lkCfg\.token/, 'el token se queda fuera de los argumentos y ajustes');
const config = JSON.parse(await readFile(new URL('../app/neutralino.config.json', import.meta.url), 'utf8'));
assert.equal(config.modes.window.exitProcessOnClose, false, 'el cierre nativo debe emitir windowClose');
const html = assemble();
const startup = /<script id="native-startup">([\s\S]+?)<\/script>/.exec(html);
assert.ok(startup && startup.index < html.indexOf('<script id="core">'), 'el cierre se registra antes de ejecutar el bundle');
assert.equal(html.match(/events\.on\(['"]windowClose['"]/g)?.length, 1, 'un solo handler de cierre');
assert.match(startup[1], /finally\s*\{[\s\S]*?Neutralino\.app\.exit\(\)/, 'el cierre siempre llama a exit');
assert.match(source, /appBeforeExit\s*=[\s\S]*?if\(!lkCfg\.keep\) await lkStopServer\(\);[\s\S]*?\nlkFill\(\);/, 'la parada se configura antes de inicializar el panel');
assert.match(source, /async function lkStopServer\(\)\{[\s\S]*?lkServers[\s\S]*?lkReadStopToken\(dir\)[\s\S]*?lkRequestStop\(port,token\)/, 'la parada consulta los servidores registrados y usa sus pares carpeta y puerto');

let closeWindow, closeTimeout;
const closeCalls = [];
const native = {
  init() { closeCalls.push('init'); },
  events: { on(event, handler) { assert.equal(event, 'windowClose'); closeWindow = handler; } },
  app: { exit() { closeCalls.push('exit'); } },
};
const openWindow = () => runInNewContext(`${startup[1]}\n(fn) => { appBeforeExit = fn; }`, {
  window: { Neutralino: native, NL_PORT: 1 }, Neutralino: native,
  console: { warn() {} }, setTimeout: fn => { closeTimeout = fn; return 1; }, clearTimeout() {},
});
openWindow();
await closeWindow();
assert.deepEqual(closeCalls.splice(0), ['init', 'exit'], 'cierra aunque el bundle no instale la parada');
let finishStop;
openWindow()(() => new Promise(resolve => { finishStop = resolve; }));
const gracefulClose = closeWindow();
assert.deepEqual(closeCalls, ['init'], 'espera a que termine la parada antes de salir');
finishStop();
await gracefulClose;
assert.deepEqual(closeCalls.splice(0), ['init', 'exit']);
openWindow()(async () => { closeCalls.push('stop'); throw new Error('falló la parada'); });
await Promise.all([closeWindow(), closeWindow()]);
assert.deepEqual(closeCalls.splice(0), ['init', 'stop', 'exit'], 'cierra una sola vez aun si falla la parada');
openWindow()(() => new Promise(() => {}));
const closing = closeWindow();
closeTimeout();
await closing;
assert.deepEqual(closeCalls, ['init', 'exit'], 'cierra si la parada se queda esperando');

assert.equal((await shxAsync('echo enlaces', null)).stdOut.trim(), 'enlaces', 'execCommand acepta opciones nulas');

// Ejecuta solo el código de control de la app, con transporte y disco simulados.
const control = source.slice(source.indexOf('const LK_KEY='), source.indexOf('// publica (o actualiza)'));
const token = randomBytes(32).toString('hex');
const storage = new Map();
const openApp = () => runInNewContext(`${control}\n({ lkCfg, lkStartServer, lkStopServer })`, {
  NEU: true, appClosing: false, join, AbortSignal,
  localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  setTimeout: resolve => queueMicrotask(resolve),
  Neutralino: {
    filesystem: {
      createDirectory: async () => {}, writeFile: async () => {},
      readFile: async path => {
        calls.push(`read ${path}`);
        if (path !== join(root, '.choky-stop.token') || !hasToken) throw new Error('falta el token');
        return token;
      },
    },
    os: { execCommand: async () => { calls.push('launch'); if (hasToken) version = 2; } },
  },
  fetch: async (url, options) => {
    const { pathname, port, search } = new URL(url);
    assert.equal(search, '');
    const method = options.method ?? 'GET';
    calls.push(`${method} ${pathname}`);
    if (port !== '52761') return { ok: false };
    if (pathname === '/__ping') return { ok: version !== 0, text: async () => version === 1 ? 'choky' : 'choky ver=2' };
    if (method === 'POST') assert.ok(options.body === token, 'usa el token leído del disco');
    else assert.equal(options.body, undefined, 'parada heredada sin token');
    if (stopWorks) version = 0;
    return { ok: true };
  },
});
const root = join(tmpdir(), 'choky-raiz-simulada');
const otherRoot = join(tmpdir(), 'choky-otra-raiz');
const tokenRead = `read ${join(root, '.choky-stop.token')}`;
storage.set('chokyLinks', JSON.stringify({ dir: root, port: 52761 }));
const calls = [];
let version = 1;
let stopWorks = true;
let hasToken = true;
const original = openApp();
assert.equal(await original.lkStartServer(), 'en marcha');
assert.deepEqual(calls.splice(0), ['GET /__ping', 'GET /__stop', 'GET /__ping', 'launch', 'GET /__ping']);
assert.equal(await openApp().lkStartServer(), 'ya está en marcha');
assert.deepEqual(calls.splice(0), ['GET /__ping']);
Object.assign(original.lkCfg, { dir: otherRoot, port: 52762 });
await original.lkStopServer();
assert.ok(calls.includes(tokenRead) && calls.includes('POST /__stop'), 'usa el puerto y la carpeta de arranque después de editar los ajustes');
assert.equal(version, 0);
assert.equal(await openApp().lkStartServer(), 'en marcha');
storage.set('chokyLinks', JSON.stringify({ dir: otherRoot, port: 52762 }));
assert.ok([...storage.values()].every(value => !value.includes(token)), 'el token se queda en su archivo');
const reopened = openApp();
calls.length = 0;
await reopened.lkStopServer();
assert.ok(calls.includes(tokenRead) && calls.includes('POST /__stop'), 'recupera el puerto y la carpeta de arranque al reabrir');
assert.equal(version, 0);
calls.length = 0;
storage.set('chokyLinks', JSON.stringify({ dir: root, port: 52761 }));
version = 1;
stopWorks = false;
assert.equal(await openApp().lkStartServer(), 'no pude parar el servidor anterior');
assert.ok(!calls.includes('launch'), 'espera que el servidor anterior deje el puerto libre');
version = 0;
hasToken = false;
assert.match(await openApp().lkStartServer(), /archivo de parada.*permisos/, 'distingue un fallo al preparar el token');
console.log('OK enlaces-sec (reglas estáticas, cierre, migración y reapertura simuladas)');

const candidates = ['pwsh', 'powershell'];
const shell = candidates.find(command => {
  const probe = spawnSync(command, ['-NoProfile', '-NonInteractive', '-Command', 'exit 0'], { stdio: 'ignore', timeout: 10000, windowsHide: true });
  if (probe.error?.code === 'ENOENT') return false;
  if (probe.error) throw probe.error;
  assert.equal(probe.status, 0, `${command} debe poder ejecutarse`);
  return true;
});
if (!shell) skip('enlaces-sec HTTP: PowerShell no está en PATH');

const reserve = net.createServer();
await new Promise((resolve, reject) => {
  reserve.once('error', reject);
  reserve.listen(0, '127.0.0.1', resolve);
});
const { port } = reserve.address();
await new Promise((resolve, reject) => reserve.close(err => err ? reject(err) : resolve()));

const tmp = await mkdtemp(join(tmpdir(), 'choky-enlaces-'));
let server, closed, off;
try {
  const file = join(tmp, 'server.ps1');
  const root = join(tmp, 'root');
  const tokenFile = join(root, '.choky-stop.token');
  await mkdir(root, { mode: 0o700 });
  await writeFile(file, ps, { mode: 0o600 });
  const policy = process.platform === 'win32' ? ['-ExecutionPolicy', 'Bypass'] : [];
  server = spawn(shell, ['-NoProfile', '-NonInteractive', ...policy, '-File', file, '-Port', String(port), '-Root', root], { stdio: 'ignore', windowsHide: true });
  closed = new Promise(resolve => server.once('close', resolve));
  const started = new Promise((resolve, reject) => {
    server.once('spawn', resolve);
    server.once('error', reject);
  });
  off = onCleanup(() => server.kill());
  await started;

  let persisted;
  const deadline = Date.now() + 10000;
  while (persisted === undefined && server.exitCode === null && Date.now() < deadline) {
    try { persisted = await readFile(tokenFile, 'utf8'); }
    catch (e) { if (e.code !== 'ENOENT') throw e; await sleep(100); }
  }
  assert.ok(/^[0-9a-f]{64}$/.test(persisted ?? ''), 'PowerShell escribió el token hexadecimal en disco');
  if (process.platform !== 'win32') assert.equal((await stat(tokenFile)).mode & 0o777, 0o600);
  const failures = [];
  await serverCases({ port, root, token: persisted, C: { check(ok, message) { if (!ok) failures.push(message); } } });
  assert.equal(failures.length, 0, failures.join('\n'));
  console.log(`OK enlaces-sec (HTTP con ${shell})`);
} finally {
  off?.();
  server?.kill();
  await closed;
  await rm(tmp, { recursive: true, force: true });
}
