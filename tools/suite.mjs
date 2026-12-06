// Uso: node tools/suite.mjs [script de package.json, por defecto test]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { constants } from 'node:os';
import { disableWatchdog, killTree, SKIP_CODE } from './proc.mjs';

const win = process.platform === 'win32';
const allowedCiSkips = new Set([
  // La referencia histórica de v3.0 no se versiona y falta en el checkout de CI.
  'node tools/run.mjs tools/identity.test.mjs',
  // Los ajustes de fábrica de Adobe se obtienen de una instalación local.
  'node tools/run.mjs tools/v49.test.mjs',
  // Estas pruebas requieren Windows. Allí también debe fallar un SKIP.
  ...(win ? [] : [
    'node tools/run.mjs tools/v45.test.mjs',
    'node tools/run.mjs tools/cs.test.mjs',
    'node tools/run.mjs tools/v410b.test.mjs',
  ]),
]);

// Cada prueba de run.mjs conserva su propio límite de tiempo.
disableWatchdog();
const scriptName = process.argv[2] ?? 'test';
const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const script = scripts?.[scriptName];
if (typeof script !== 'string' || !script.trim()) {
  console.error(`[suite] No se encontró el script ${JSON.stringify(scriptName)} en package.json.`);
  process.exit(2);
}

const buildStep = 'node build.mjs';
let activeChild;
let stopping = false;

function cleanUp(pid) {
  try {
    killTree(pid);
    return true;
  } catch (error) {
    console.error(`[suite] No se pudo cerrar el árbol del proceso ${pid}: ${error.message}`);
    return false;
  }
}

function stop() {
  if (stopping) return;
  stopping = true;
  const pid = activeChild?.pid;
  const finish = () => {
    cleanUp(pid);
    process.exit(130);
  };
  if (win || !pid) return finish();
  try {
    // run.mjs necesita tiempo para cerrar sus propios grupos separados.
    process.kill(-pid, 'SIGTERM');
  } catch {
    return finish();
  }
  setTimeout(finish, 1500);
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);

function runStep(step) {
  return new Promise(resolve => {
    const child = spawn(step, {
      shell: true, stdio: 'inherit', detached: !win, windowsHide: true,
      env: { ...process.env, CHOKY_TEST_RUN: '1' },
    });
    activeChild = child;
    const complete = code => {
      if (stopping) return;
      const cleaned = cleanUp(child.pid);
      activeChild = undefined;
      resolve(cleaned ? code : 1);
    };
    child.once('error', error => {
      console.error(`[suite] ${step}: ${error.message}`);
      complete(1);
    });
    child.once('exit', (code, signal) => {
      complete(code ?? (128 + constants.signals[signal]));
    });
  });
}

const results = [];
let built = false;
let failed = false;
for (const step of script.split(' && ').map(step => step.trim())) {
  if (step === buildStep) {
    if (built) continue;
    built = true;
  }
  const start = performance.now();
  const code = await runStep(step);
  const seconds = ((performance.now() - start) / 1000).toFixed(2);
  const skipped = code === SKIP_CODE && (process.env.CI !== 'true' || allowedCiSkips.has(step));
  const status = code === 0 ? 'OK' : skipped ? 'SKIP' : `FALLO (${code})`;
  results.push({ step, status, seconds });
  if (code !== 0 && !skipped) {
    failed = true;
    if (step === buildStep) break;
  }
}

const stepWidth = Math.max(4, ...results.map(({ step }) => step.length));
const statusWidth = Math.max(6, ...results.map(({ status }) => status.length));
console.log(`\n${'PASO'.padEnd(stepWidth)} | ${'ESTADO'.padEnd(statusWidth)} | SEGUNDOS`);
for (const { step, status, seconds } of results) {
  console.log(`${step.padEnd(stepWidth)} | ${status.padEnd(statusWidth)} | ${seconds}`);
}
process.exitCode = failed ? 1 : 0;
