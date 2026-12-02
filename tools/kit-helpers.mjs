// Utilidades comunes para las pruebas de las pestañas del kit (Stream, QR, Redes, Rótulos, Contador, Intros, Finales, Packs).
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const fileUrl = p => 'file:///' + path.resolve(p).split(path.sep).join('/');
export const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
export function checker() { const fails = [], errors = []; return { fails, errors, check(ok, msg) { console.log((ok ? '  OK  ' : '  FALLO ') + msg); if (!ok) fails.push(msg); },
  done(label) { console.log('\nErrores de página:', errors.length ? errors : 'ninguno'); if (errors.length) fails.push('errores de página');
    console.log(fails.length ? `\n${fails.length} FALLOS:\n- ` + fails.join('\n- ') : `\n${label}: TODO OK`); return fails.length ? 1 : 0; } }; }
export const probe = f => { try { return execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,pix_fmt,width,height,nb_frames,sample_rate:format=duration', '-of', 'compact', f]).toString().trim(); } catch (e) { return 'ffprobe ERROR ' + e.message; } };
export const isMov = f => { const p = probe(f); return /codec_name=qtrle\|width=\d+\|height=\d+\|pix_fmt=argb/.test(p) && /pcm_s16le/.test(p); };
export const durOf = f => +((/duration=([\d.]+)/.exec(probe(f)) || [])[1] || 0);
// abre la app limpia con descargas en DL; ls = valores iniciales de localStorage
export async function openApp(OUT, ls = {}) {
  const DL = path.join(OUT, 'downloads'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(DL, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 900000, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1300, height: 1000 }); page.on('dialog', d => d.accept());
  const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  // v4.4: APP_HTML = probar otra compilación
  await page.goto(fileUrl(process.env.APP_HTML || 'dist/BotonesSuscripcion.html')); await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
  await page.reload(); await sleep(900);
  return { browser, page, DL };
}
// pulsa un botón que exporta y espera el modal; devuelve las rutas nuevas
export async function exportBtn(page, DL, sel, C, label, multi = 1) {
  const mt = n => fs.statSync(path.join(DL, n)).mtimeMs, before = new Map(fs.readdirSync(DL).map(n => [n, mt(n)])), t0 = Date.now();
  await page.bringToFront(); await page.click(sel);
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 900000, polling: 250 });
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
export const kitKind = async (page, tab, kind) => { await page.click(`[data-page="${tab}"] [data-kind="${kind}"]`); await sleep(250); };
