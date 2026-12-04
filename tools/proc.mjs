// v4.10: procesos de las pruebas SIEMPRE con tiempo máximo y sin esperar al teclado.
// ffmpeg: siempre -y -nostdin (nunca se queda preguntando «¿sobrescribir?»); stdin cerrado; se mata si tarda demasiado.
import { execFileSync, execSync, spawnSync, spawn } from 'child_process';
import { writeSync } from 'node:fs';
const FF_MS = 180000;
// run.mjs convierte este código en un SKIP con éxito para npm test.
export const SKIP_CODE = 77;
export function skip(reason) {
  writeSync(process.stdout.fd, `SKIP (${reason})\n`);
  process.exit(process.env.CHOKY_TEST_RUN === '1' ? SKIP_CODE : 0);
}
// mata un proceso y todos sus hijos (Windows: taskkill /T /F)
export function killTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    const { error } = spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore', timeout: 15000, windowsHide: true });
    if (error && error.code !== 'ESRCH') throw error;
    return;
  }
  try { process.kill(-pid, 'SIGKILL'); return; }
  catch (e) { if (e.code !== 'ESRCH') throw e; }
  try { process.kill(pid, 'SIGKILL'); }
  catch (e) { if (e.code !== 'ESRCH') throw e; }
}
export const ffx = (args, o = {}) => execFileSync('ffmpeg', ['-y', '-nostdin', ...args.filter(a => a !== '-y' && a !== '-nostdin')], Object.assign({ timeout: FF_MS, killSignal: 'SIGKILL', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }, o));
export const fpx = (args, o = {}) => execFileSync('ffprobe', args, Object.assign({ timeout: 60000, killSignal: 'SIGKILL', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }, o));
// comando de consola (programa de PC simulado): con tiempo máximo y sin heredar el teclado
export const shx = (cmd, o = {}) => execSync(cmd, Object.assign({ timeout: FF_MS, killSignal: 'SIGKILL', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }, o));
// vigilante de una prueba: si pasa el tiempo, cierra navegadores / servidores registrados y sale con error (nunca se queda colgada)
const CLEAN = new Set();
export const onCleanup = f => { CLEAN.add(f); return () => CLEAN.delete(f); };
async function cleanup() { for (const f of [...CLEAN]) { try { await Promise.race([f(), new Promise(r => setTimeout(r, 5000))]); } catch (e) {} } CLEAN.clear(); }
const LIMIT = +process.env.TEST_TIMEOUT_MS || 600000;
const wd = setTimeout(async () => { console.error(`\nTIEMPO AGOTADO (${LIMIT / 60000} min): se cierra todo.`); await cleanup(); process.exit(124); }, LIMIT); wd.unref();
process.on('exit', () => { for (const f of CLEAN) { try { f(true); } catch (e) {} } });
const signals = ['SIGINT', 'SIGTERM'];
const stopTest = async () => { await cleanup(); process.exit(130); };
for (const s of signals) process.on(s, stopTest);
export function disableWatchdog() {
  clearTimeout(wd);
  for (const s of signals) process.off(s, stopTest);
}
process.on('unhandledRejection', async e => { console.error('Error sin capturar:', e); await cleanup(); process.exit(1); });
// el execCommand del Neutralino falso: asíncrono (no bloquea las pruebas), con tiempo máximo, y { background:true } no espera
// (un servidor que hereda la tubería de salida dejaba execSync esperando para siempre: el cuelgue de 3 h de la v4.10)
export function shxAsync(cmd, o) { return new Promise(res => {
  o ??= {};
  const win = process.platform === 'win32';
  const shell = win ? 'cmd' : 'sh';
  const args = win ? ['/d', '/s', '/c', '"' + cmd + '"'] : ['-c', cmd];
  const options = { windowsHide: true, windowsVerbatimArguments: win, cwd: o.cwd };
  if (o.background) { const p = spawn(shell, args, { ...options, detached: true, stdio: 'ignore' }); p.unref(); BG.add(p.pid); return res({ id: 0, pid: p.pid, exitCode: 0, stdOut: '', stdErr: '' }); }
  const p = spawn(shell, args, { ...options, detached: !win, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '', done = false;
  const off = onCleanup(() => killTree(p.pid));
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
  const t = setTimeout(() => { if (done) return; done = true; off(); killTree(p.pid); res({ exitCode: 124, stdOut: out, stdErr: err + '\n(tiempo agotado: ' + (o.timeout || FF_MS) / 1000 + ' s)' }); }, o.timeout || FF_MS);
  p.on('exit', code => { off(); setTimeout(() => { if (done) return; done = true; clearTimeout(t); p.stdout.destroy(); p.stderr.destroy(); res({ exitCode: code ?? 1, stdOut: out, stdErr: err }); }, 150); });
  p.on('error', e => { off(); if (done) return; done = true; clearTimeout(t); res({ exitCode: 1, stdOut: out, stdErr: String(e.message) }); }); }); }
// procesos en segundo plano que lanzó una prueba: se matan al terminar
const BG = new Set(); onCleanup(() => { for (const pid of BG) killTree(pid); BG.clear(); });
