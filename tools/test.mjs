// Prueba automática: abre dist/BotonesSuscripcion.html en Chrome/Edge sin ventana,
// saca capturas de la vista previa por tema/plataforma y prueba cada exportación.
// Uso: npm run build && node tools/test.mjs   (resultados en test-out/)
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const OUT = path.resolve('test-out'), SHOTS = path.join(OUT, 'shots'), DL = path.join(OUT, 'downloads');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DL, { recursive: true });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const browser = await puppeteer.launch({ headless: true, executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 1300, height: 1000 });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('dialog', d => d.accept());
const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
await page.goto('file:///' + path.resolve('dist/BotonesSuscripcion.html').replace(/\\/g, '/'));
await page.evaluate(() => localStorage.clear()); await page.reload(); await new Promise(r => setTimeout(r, 800));

const setVal = (id, v) => page.evaluate((id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, id, v);
const setChk = (id, v) => page.evaluate((id, v) => { const e = document.getElementById(id); e.checked = v; e.dispatchEvent(new Event('change')); }, id, v);
const raf = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

// 1) capturas
const stage = await page.$('#stage');
for (const tema of ['none', 'vice', 'ocarina']) for (const plat of ['yt', 'tw', 'kick', 'ig']) {
  if (tema === 'none' && plat !== 'yt') continue;
  await page.click(`#plats [data-p=${plat}]`); await page.click(`#temas [data-t=${tema}]`);
  for (const t of [1.0, 1.85, 2.3, 2.75, 3.6, 4.7]) {
    await setVal('scrub', t); await raf();
    await stage.screenshot({ path: path.join(SHOTS, `${tema}_${plat}_${t.toFixed(2)}.png`) });
  }
}
// 2) rendimiento de dibujo a 4K
const perf = await page.evaluate(() => {
  const res = {}; const oc = new OffscreenCanvas(3840, 2160), c = oc.getContext('2d');
  for (const tema of ['none', 'vice', 'ocarina']) { const cfg = JSON.parse(localStorage.getItem('subBtnCfg')); cfg.tema = tema; cfg.plat = 'yt'; cfg.bell = true;
    const t0 = performance.now(); for (let i = 0; i < 120; i++) draw(c, 3840, 2160, 1.5 + i / 60, cfg, true); c.getImageData(0, 0, 1, 1); res[tema] = ((performance.now() - t0) / 120).toFixed(1) + ' ms/fotograma'; }
  return res; });
console.log('4K draw:', perf);

// 3) exportaciones
await page.click('#plats [data-p=yt]'); await page.click('#temas [data-t=vice]');
await setVal('res', '1920'); await setVal('fps', '30');
async function exp(btn, label) {
  const before = new Set(fs.readdirSync(DL)); const t0 = Date.now();
  await page.click('#' + btn);
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 600000 });
  const title = await page.$eval('#mTitle', e => e.textContent), msg = await page.$eval('#mMsg', e => e.textContent);
  await page.click('#mClose');
  let f = null; for (let i = 0; i < 100 && !f; i++) { await new Promise(r => setTimeout(r, 200)); f = fs.readdirSync(DL).find(n => !before.has(n) && !n.endsWith('.crdownload')); }
  const size = f ? fs.statSync(path.join(DL, f)).size : 0;
  console.log(`${label}: ${title} | ${msg} | ${f} ${size} bytes | ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return f && path.join(DL, f);
}
const png = await exp('still', 'PNG fijo');
const obs = await exp('obsBtn', 'OBS html');
const wav = await exp('wav', 'WAV');
await setVal('bg', 'alpha'); await setVal('fmt', 'mov'); const mov = await exp('export', 'MOV');
await setVal('fmt', 'zip'); const zip = await exp('export', 'ZIP');
await setVal('bg', '#00FF00'); const mp4 = await exp('export', 'MP4 verde');
await page.click('#temas [data-t=ocarina]'); await page.click('#plats [data-p=tw]'); await setVal('bg', 'alpha'); await setVal('fmt', 'mov');
const mov2 = await exp('export', 'MOV Ocarina/Twitch');

const probe = f => { try { return execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,pix_fmt,width,height,nb_frames,sample_rate,channels', '-of', 'compact', f]).toString().trim(); } catch (e) { return 'ffprobe ERROR ' + e.message; } };
for (const f of [mov, mov2, mp4, wav]) if (f) console.log('ffprobe', path.basename(f), '\n ', probe(f).replace(/\n/g, '\n  '));
if (zip) { const b = fs.readFileSync(zip); console.log('ZIP entradas:', b.toString('latin1').split('PK\x01\x02').length - 1); }
if (png) { const b = fs.readFileSync(png); console.log('PNG firma ok:', b.slice(1, 4).toString() === 'PNG', 'ancho', b.readUInt32BE(16), 'alto', b.readUInt32BE(20)); }

// 4) OBS html con #test: capturas en transparente
if (obs) { const p2 = await browser.newPage(); await p2.setViewport({ width: 1280, height: 720 }); p2.on('pageerror', e => errors.push('OBS: ' + e.message));
  await p2.goto('file:///' + obs.replace(/\\/g, '/') + '#test'); const st = Date.now();
  for (const s of [1.3, 2.7, 3.9, 7.0]) { while (Date.now() - st < s * 1000 + 500) await new Promise(r => setTimeout(r, 50)); await p2.screenshot({ path: path.join(SHOTS, `obs_${s}.png`), omitBackground: true }); }
}
// presets
const pr = await page.evaluate(() => { document.getElementById('presetName').value = 'Prueba'; document.getElementById('presetSave').click();
  const ok1 = Object.keys(JSON.parse(localStorage.getItem('subBtnPresets'))).includes('Prueba');
  document.querySelector('#temas [data-t=none]').click(); document.getElementById('presetLoad').click();
  const ok2 = JSON.parse(localStorage.getItem('subBtnCfg')).tema === 'ocarina';
  document.getElementById('presetDel').click(); const ok3 = !('Prueba' in JSON.parse(localStorage.getItem('subBtnPresets')));
  return { guardar: ok1, cargar: ok2, borrar: ok3 }; });
console.log('Presets:', pr);
console.log('Errores de página:', errors.length ? errors : 'ninguno');
await browser.close();
