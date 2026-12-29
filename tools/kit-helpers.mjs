// Utilidades comunes para las pruebas de las pestañas del kit (Stream, QR, Redes, Rótulos, Contador, Intros, Finales, Packs).
import { fpx, shxAsync, onCleanup, killTree } from './proc.mjs';
// v4.10: cada navegador que se abre aquí se cierra solo si la prueba termina, falla o se pasa de tiempo
export function track(b) { const pid = b.process() && b.process().pid; const off = onCleanup(sync => sync ? killTree(pid) : b.close().catch(() => killTree(pid))); const c0 = b.close.bind(b); b.close = async () => { off(); try { await Promise.race([c0(), new Promise((_, j) => setTimeout(() => j(new Error('close')), 15000))]); } catch (e) { killTree(pid); } }; return b; }
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'node:url';
import { execFileSync, execSync } from 'child_process';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const fileUrl = p => pathToFileURL(path.resolve(p)).href;
export const exe = process.env.CHOKY_CHROME || (process.platform === 'win32'
  ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
  : undefined);
export function requireChrome() {
  if (!exe) throw new Error('Define CHOKY_CHROME con la ruta al ejecutable de Chrome o Chromium.');
  return exe;
}
export function checker() { const fails = [], errors = []; return { fails, errors, check(ok, msg) { console.log((ok ? '  OK  ' : '  FALLO ') + msg); if (!ok) fails.push(msg); },
  done(label) { console.log('\nErrores de página:', errors.length ? errors : 'ninguno'); if (errors.length) fails.push('errores de página');
    console.log(fails.length ? `\n${fails.length} FALLOS:\n- ` + fails.join('\n- ') : `\n${label}: TODO OK`); return fails.length ? 1 : 0; } }; }
export const probe = f => { try { return fpx(['-v', 'error', '-show_entries', 'stream=codec_name,pix_fmt,width,height,nb_frames,sample_rate:format=duration', '-of', 'compact', f]).toString().trim(); } catch (e) { return 'ffprobe ERROR ' + e.message; } };
export const isMov = f => { const p = probe(f); return /codec_name=qtrle\|width=\d+\|height=\d+\|pix_fmt=argb/.test(p) && /pcm_s16le/.test(p); };
export const durOf = f => +((/duration=([\d.]+)/.exec(probe(f)) || [])[1] || 0);
export async function checkMp4Aac(page, streams, check) {
  const supported = await page.evaluate(async () => {
    if (typeof AudioEncoder === 'undefined') return false;
    const config = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
    return (await AudioEncoder.isConfigSupported(config)).supported;
  });
  if (supported) check(/\bcodec_name=aac\b/.test(streams), 'MP4 con pista AAC');
  else console.log('  SKIP MP4 AAC: AudioEncoder no admite AAC-LC estéreo a 48 kHz y 192 kb/s');
}
// abre la app limpia con descargas en DL; ls = valores iniciales de localStorage
export async function openApp(OUT, ls = {}, { bypassCSP = false, protocolTimeout = 300000 } = {}) {
  const DL = path.join(OUT, 'downloads'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(DL, { recursive: true });
  const browser = track(await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout, args: ['--autoplay-policy=no-user-gesture-required'] }));
  const page = await browser.newPage(); await page.setViewport({ width: 1300, height: 1000 }); page.on('dialog', d => d.accept());
  if (bypassCSP) await page.setBypassCSP(true);
  const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  // v4.4: APP_HTML = probar otra compilación
  await page.goto(fileUrl(process.env.APP_HTML || 'dist/BotonesSuscripcion.html')); await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
  await page.reload(); await sleep(900);
  return { browser, page, DL };
}
// pulsa un botón que exporta y espera el modal; devuelve las rutas nuevas
export async function exportBtn(page, DL, sel, C, label, multi = 1) {
  const mt = n => fs.statSync(path.join(DL, n)).mtimeMs, before = new Map(fs.readdirSync(DL).map(n => [n, mt(n)])), t0 = Date.now();
  await page.bringToFront();
  const panel = await page.$eval(sel, button => {
    const details = button.closest('.editor-export');
    return details && !details.open ? details.closest('[data-page]').dataset.page : null;
  });
  if (panel) await page.click(`[data-page="${panel}"] .editor-export > summary`);
  await page.click(sel);
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 540000, polling: 250 });
  const title = await page.$eval('#mTitle', e => e.textContent), msg = await page.$eval('#mMsg', e => e.textContent); await page.click('#mClose');
  const fresh = () => fs.readdirSync(DL).filter(n => !n.endsWith('.crdownload') && (!before.has(n) || mt(n) !== before.get(n)));
  let fsNew = []; for (let i = 0; i < 150 && fsNew.length < multi; i++) { await sleep(200); fsNew = fresh(); } await sleep(300); fsNew = fresh().sort();
  const sizes = fsNew.map(f => fs.statSync(path.join(DL, f)).size);
  C.check(title === 'Guardado ✓' && fsNew.length >= multi && sizes.every(s => s > 0), `${label}: ${title} | ${msg} | ${fsNew.map((f, i) => f + ' ' + sizes[i]).join(', ')} | ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return fsNew.map(f => path.join(DL, f));
}
// valores de un formulario del kit
export const kitSet = (page, tab, attr, key, v) => page.evaluate((tab, attr, key, v) => { const el = document.querySelector(`[data-page="${tab}"] [${attr}="${key}"]`); if (!el) throw new Error('no existe ' + attr + '=' + key);
  if (el.type === 'checkbox') el.checked = !!v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, tab, attr, key, v);
export const kitKind = async (page, tab, kind) => { const selector = `[data-page="${tab}"] [data-kind="${kind}"]`;
  if (tab === 'stream') {
    const index = await page.evaluate(kind => window.__kit.KIT.stream.o.groups.findIndex(([, kinds]) => kinds.includes(kind)), kind);
    await page.select('#stream_category', String(index));
  }
  await page.click(selector); await sleep(250); };

// v4.6: programa de PC simulado (Neutralino falso con disco y ffmpeg reales), copiado de v45.test.mjs para otras pruebas
export async function openPC(dir, label, C, env = {}) { const VIDEO = path.join(dir, 'Videos'), TMP = path.join(dir, 'tmp'); fs.rmSync(dir, { recursive: true, force: true }); [VIDEO, TMP].forEach(d => fs.mkdirSync(d, { recursive: true }));
  const b2 = track(await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 300000 })); const pg = await b2.newPage(); await pg.setViewport({ width: 1300, height: 1000 }); pg.on('dialog', d => d.accept()); pg.on('pageerror', e => C.errors.push(label + ': ' + e.message));
  await pg.exposeFunction('__fsStat', p => { try { const s = fs.statSync(p); return { size: s.size, isFile: s.isFile(), isDirectory: s.isDirectory() }; } catch (e) { return null; } });
  await pg.exposeFunction('__fsMkdir', p => { fs.mkdirSync(p, { recursive: true }); return true; });
  await pg.exposeFunction('__fsWrite', (p, b64, app) => { const b = Buffer.from(b64, 'base64'); if (app) fs.appendFileSync(p, b); else fs.writeFileSync(p, b); return true; });
  await pg.exposeFunction('__fsRead', p => fs.readFileSync(p).toString('base64'));
  await pg.exposeFunction('__fsList', p => { try { return fs.readdirSync(p, { withFileTypes: true }).map(e => ({ entry: e.name, type: e.isDirectory() ? 'DIRECTORY' : 'FILE' })); } catch (e) { return null; } });
  await pg.exposeFunction('__fsRm', p => { fs.rmSync(p, { recursive: true, force: true }); return true; });
  await pg.exposeFunction('__fsMove', (a, b) => { fs.renameSync(a, b); return true; });
  await pg.exposeFunction('__exec', (cmd, o) => shxAsync(cmd, o || {}));
  const nlOS = process.env.CHOKY_NL_OS || (process.platform === 'win32' ? 'Windows' : 'Linux');
  await pg.evaluateOnNewDocument((VIDEO, TMP, ENV, OS) => { window.__picks = []; window.NL_PORT = 1; window.NL_OS = OS; window.NL_PATH = VIDEO;
    const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    const unb = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
    window.Neutralino = { init() {}, events: { on() {} }, app: { exit() {} },
      os: { getPath: async n => n === 'temp' ? TMP : VIDEO, showSaveDialog: async (t, o) => o.defaultPath, showFolderDialog: async (t, o) => window.__picks.length ? window.__picks.shift() : o.defaultPath, getEnv: async n => ENV[n] || '', showOpenDialog: async () => window.__openPick || [], open: async () => {}, execCommand: async (cmd, o) => window.__exec(cmd, o) },
      storage: { getKeys: async () => [], getData: async () => { throw { code: 'NE_ST_NOSTKEX' }; }, setData: async () => {}, removeData: async () => {} },
      filesystem: { getStats: async p => { const r = await window.__fsStat(p); if (!r) throw { code: 'NE_FS_NOPATHE', message: 'no existe' }; return r; }, createDirectory: p => window.__fsMkdir(p),
        readBinaryFile: async p => unb(await window.__fsRead(p)), readFile: async p => new TextDecoder().decode(unb(await window.__fsRead(p))),
        readDirectory: async p => { const r = await window.__fsList(p); if (!r) throw { code: 'NE_FS_NOPATHE', message: 'no existe' }; return r; },
        writeFile: async (p, s) => window.__fsWrite(p, b64(new TextEncoder().encode(s)), false),
        writeBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), false), appendBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), true), remove: async p => window.__fsRm(p), move: async (a, b) => window.__fsMove(a, b), copy: async () => { throw new Error('no'); } } };
  }, VIDEO, TMP, env, nlOS);
  await pg.goto(fileUrl(process.env.APP_HTML || 'dist/BotonesSuscripcion.html')); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await sleep(1200);
  return { b2, pg, VIDEO, TMP }; }
export const waitModal = async (pg, sel) => { await pg.bringToFront(); await pg.click(sel);
  await pg.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 540000, polling: 300 });
  const r = await pg.evaluate(() => [document.getElementById('mTitle').textContent, document.getElementById('mPath').textContent, document.getElementById('mMsg').textContent]); await pg.click('#mClose'); return r; };
