// v4.10: lanza una prueba (o un script) con TIEMPO MÁXIMO (10 min por defecto; TEST_TIMEOUT_MS para menos).
// Si se pasa, mata el proceso y todos sus hijos (navegadores, servidores, ffmpeg) y falla con el código 124.
// Uso: node tools/run.mjs tools/x.test.mjs [args…]
import { spawn } from 'child_process';
import { killTree } from './proc.mjs';
const [file, ...args] = process.argv.slice(2); if (!file) { console.error('uso: node tools/run.mjs <script> [args]'); process.exit(2); }
const LIMIT = Math.min(600000, +process.env.TEST_TIMEOUT_MS || 600000), t0 = Date.now();
const ch = spawn(process.execPath, [file, ...args], { stdio: ['ignore', 'inherit', 'inherit'], env: Object.assign({}, process.env, { TEST_TIMEOUT_MS: String(LIMIT - 15000) }), windowsHide: true });
let timedOut = false;
const timer = setTimeout(() => { timedOut = true; console.error(`\n[run] ${file}: TIEMPO AGOTADO (${(LIMIT / 60000).toFixed(1)} min). Se mata el proceso y sus hijos.`); killTree(ch.pid); }, LIMIT);
const stop = () => { clearTimeout(timer); killTree(ch.pid); process.exit(130); }; process.on('SIGINT', stop); process.on('SIGTERM', stop);
ch.on('exit', code => { clearTimeout(timer); killTree(ch.pid); const s = ((Date.now() - t0) / 1000).toFixed(0); if (!timedOut) console.log(`[run] ${file}: ${code === 0 ? 'OK' : 'código ' + code} en ${s} s`); process.exit(timedOut ? 124 : code ?? 1); });
