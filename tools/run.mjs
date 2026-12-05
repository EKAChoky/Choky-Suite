// v4.10: lanza una prueba (o un script) con TIEMPO MÁXIMO (10 min por defecto; TEST_TIMEOUT_MS para menos).
// Si se pasa, mata el proceso y todos sus hijos (navegadores, servidores, ffmpeg) y falla con el código 124.
// Uso: node tools/run.mjs tools/x.test.mjs [args…]
import { spawn } from 'child_process';
import { writeSync } from 'node:fs';
import { disableWatchdog, killTree, SKIP_CODE } from './proc.mjs';
disableWatchdog();
const [file, ...args] = process.argv.slice(2); if (!file) { console.error('uso: node tools/run.mjs <script> [args]'); process.exit(2); }
const LIMIT = Math.min(600000, +process.env.TEST_TIMEOUT_MS || 600000), t0 = Date.now();
const win = process.platform === 'win32';
const ch = spawn(process.execPath, [file, ...args], {
  stdio: ['ignore', 'inherit', 'inherit'], detached: !win, windowsHide: true,
  env: { ...process.env, CHOKY_TEST_RUN: '1', TEST_TIMEOUT_MS: String(LIMIT > 15000 ? LIMIT - 15000 : LIMIT) },
});
let forcedExit, killTimer;
const killChildTree = () => {
  try {
    killTree(ch.pid);
  } catch (error) {
    // Reintentar el árbol antes de recurrir al proceso principal.
    try {
      killTree(ch.pid);
      return;
    } catch {
      try { ch.kill('SIGKILL'); } catch { /* El proceso puede haber terminado. */ }
    }
    const message = String(error?.message ?? error).replace(/[\r\n]+/g, ' ');
    try {
      writeSync(process.stderr.fd, `[run] No se pudo matar el árbol del proceso ${ch.pid}: ${message}\n`);
    } catch {
      // stderr puede estar cerrado durante la salida.
    }
    if (forcedExit !== undefined) {
      process.exitCode = forcedExit;
      ch.unref();
    }
  }
};
const stop = code => {
  if (forcedExit !== undefined) return;
  forcedExit = code;
  clearTimeout(timer);
  if (win) killChildTree();
  else {
    // Puppeteer y los comandos asíncronos pueden tener grupos propios.
    ch.kill('SIGTERM');
    killTimer = setTimeout(killChildTree, 1000);
  }
};
const timer = setTimeout(() => {
  console.error(`\n[run] ${file}: TIEMPO AGOTADO (${(LIMIT / 60000).toFixed(1)} min). Se mata el proceso y sus hijos.`);
  stop(124);
}, LIMIT);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(130));
ch.on('exit', code => {
  clearTimeout(timer);
  clearTimeout(killTimer);
  killChildTree();
  const skipped = code === SKIP_CODE;
  if (forcedExit === undefined) {
    const s = ((Date.now() - t0) / 1000).toFixed(0);
    const status = skipped ? 'SKIP' : code === 0 ? 'OK' : 'código ' + code;
    console.log(`[run] ${file}: ${status} en ${s} s`);
  }
  // La suite necesita distinguir un salto del resto de éxitos.
  process.exitCode = forcedExit ?? (skipped && process.env.CHOKY_TEST_RUN !== '1' ? 0 : code ?? 1);
});
