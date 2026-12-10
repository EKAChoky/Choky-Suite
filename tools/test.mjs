// Prueba automática (Chrome/Edge sin ventana) de dist/BotonesSuscripcion.html:
// hojas de capturas de cada tema, todas las exportaciones, listas, OBS (lista, #next, #test) y temas dinámicos por fecha.
// Uso: npm run build && node tools/test.mjs [--4k]   → resultados en test-out/
import { exe, fileUrl, checkMp4Aac, probe } from './kit-helpers.mjs';
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const OUT = path.resolve('test-out'), SHOTS = path.join(OUT, 'shots'), DL = path.join(OUT, 'downloads');
fs.rmSync(OUT, { recursive: true, force: true }); [SHOTS, DL].forEach(d => fs.mkdirSync(d, { recursive: true }));
const browser = await puppeteer.launch({ headless: true, protocolTimeout: 900000, executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 1300, height: 1000 });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('dialog', d => d.accept());
const cdp = await page.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
await page.goto(fileUrl('dist/BotonesSuscripcion.html'));
await page.evaluate(() => localStorage.clear()); await page.reload(); await new Promise(r => setTimeout(r, 800));
const fails = []; const check = (ok, msg) => { console.log((ok ? '  OK  ' : '  FALLO ') + msg); if (!ok) fails.push(msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const setVal = async (id, v) => (await page.bringToFront(), page.evaluate((id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, id, v));
const setChk = async (id, v) => (await page.bringToFront(), page.evaluate((id, v) => { const e = document.getElementById(id); e.checked = v; e.dispatchEvent(new Event('change')); }, id, v));
const saveData = (file, data) => fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));

// ---------- 1) hojas de capturas por tema ----------
console.log('\n1) Capturas de cada tema');
const temas = await page.evaluate(() => Object.keys(THEMES).filter(t => t !== 'none'));
const sheet = (rows, times, label) => page.evaluate(async (rows, times, label) => {
  const CW = 640, CH = 360, cv = document.createElement('canvas'); cv.width = CW * times.length; cv.height = CH * rows.length + 28;
  const c = cv.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.font = '600 18px Inter'; c.fillText(label, 8, 20);
  const oc = new OffscreenCanvas(1280, 720), o = oc.getContext('2d'); const base = JSON.parse(localStorage.getItem('subBtnCfg'));
  for (let r = 0; r < rows.length; r++) { const cfg = Object.assign({}, base, { b1: PLAT[rows[r].plat].b1, b2: PLAT[rows[r].plat].b2, sub: PLAT[rows[r].plat].sub, bell: PLAT[rows[r].plat].bell, font: PLAT[rows[r].plat].font }, rows[r]);
    await Promise.all([500, 700, 800].map(w => document.fonts.load(`${w} 30px "${cfg.font}"`)));
    for (let i = 0; i < times.length; i++) { const x = i * CW, y = 28 + r * CH;
      for (let gx = 0; gx < CW; gx += 20) for (let gy = 0; gy < CH; gy += 20) { c.fillStyle = ((gx + gy) / 20) % 2 ? '#3a3a3a' : '#2a2a2a'; c.fillRect(x + gx, y + gy, 20, 20); }
      draw(o, 1280, 720, times[i], cfg, cfg.bg === 'alpha'); c.drawImage(oc, x, y, CW, CH); c.strokeStyle = '#000'; c.strokeRect(x, y, CW, CH);
      c.fillStyle = '#fff'; c.font = '12px Inter'; c.fillText(`${cfg.plat} ${cfg.theme} t=${times[i]}`, x + 6, y + CH - 6); } }
  return cv.toDataURL('image/png'); }, rows, times, label);
for (let i = 0; i < temas.length; i += 2) {
  const pair = temas.slice(i, i + 2), rows = pair.flatMap(t => [{ tema: t, plat: 'yt', theme: 'dark' }, { tema: t, plat: 'tw', theme: 'light' }]);
  saveData(path.join(SHOTS, `temas_${String(i / 2 + 1).padStart(2, '0')}_${pair.join('_')}.png`), await sheet(rows, [1.0, 1.95, 2.85, 3.8], pair.join(' + ') + '  (filas: YouTube oscura, Twitch clara)'));
}
saveData(path.join(SHOTS, 'extra_posiciones_tamanos.png'), await sheet([
  { tema: 'navidad', plat: 'kick', theme: 'dark', pos: 'bl', scale: 2.2 }, { tema: 'muertos', plat: 'ig', theme: 'light', pos: 'tc', scale: 0.6 },
  { tema: 'hito', plat: 'custom', theme: 'dark', pos: 'br', scale: 1, hito: '10K' }, { tema: 'anonuevo', plat: 'tt', theme: 'dark', pos: 'c', scale: 1.3 }], [1.2, 2.0, 2.9, 4.2], 'posiciones, tamaños, cuenta atrás, hito'));
saveData(path.join(SHOTS, 'extra_croma.png'), await sheet([
  { tema: 'consola', plat: 'yt', theme: 'dark', bg: '#00FF00' }, { tema: 'carnaval', plat: 'tw', theme: 'dark', bg: '#FF00FF' }, { tema: 'vice', plat: 'yt', theme: 'dark', bg: '#FF00FF' }], [2.0, 2.9], 'croma: partículas apartadas del verde/magenta'));
console.log('  hojas guardadas en test-out/shots');

// ---------- 2) interfaz ----------
await page.click('#temas [data-t=hito]'); await sleep(200);
const fss = await page.$$('fieldset'); await fss[1].screenshot({ path: path.join(SHOTS, 'ui_tema.png') });
await page.click('#temas [data-t=vice]');
// barra espaciadora = play/pausa
await page.evaluate(() => document.activeElement && document.activeElement.blur());
const p0 = await page.$eval('#play', e => e.textContent); await page.keyboard.press('Space'); const p1 = await page.$eval('#play', e => e.textContent); await page.keyboard.press('Space');
check(p0 !== p1, 'Espacio pausa/reanuda la vista previa');

// ---------- 3) exportaciones sencillas ----------
console.log('\n3) Exportaciones');
await setVal('res', '1920'); await setVal('fps', '30');
async function exp(btn, label, multi = 1, { retryDownload = false } = {}) {
  let result = await expAttempt(btn, multi, retryDownload ? 60_000 : 240_000);
  if (retryDownload && result.noDownload) {
    console.log(`  REINTENTO ${label}: ${result.details}`);
    result = await expAttempt(btn, multi, 240_000);
  }
  check(result.complete, `${label}: ${result.details}`);
  return result.paths;
}
async function expAttempt(btn, multi, startTimeout) {
  const stat = name => fs.statSync(path.join(DL, name), { throwIfNoEntry: false });
  const before = new Map(fs.readdirSync(DL).map(name => [name, stat(name)?.mtimeMs]));
  const t0 = Date.now();
  await page.bringToFront(); await page.click('#' + btn);
  await page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 900000, polling: 250 });
  const title = await page.$eval('#mTitle', e => e.textContent), msg = await page.$eval('#mMsg', e => e.textContent), pth = await page.$eval('#mPath', e => e.textContent);
  await page.click('#mClose');
  // El modal confirma que se pidió la descarga. Chrome aún puede estar escribiéndola.
  const waitStart = performance.now(), deadline = waitStart + 240_000;
  let files = new Map(), partials = [], stablePolls = 0;
  while (title === 'Guardado ✓' && performance.now() < deadline) {
    const names = fs.readdirSync(DL).sort();
    partials = names.filter(name => name.endsWith('.crdownload'));
    const current = new Map();
    for (const name of names) {
      if (name.endsWith('.crdownload')) continue;
      const info = stat(name);
      if (info?.isFile() && info.mtimeMs !== before.get(name)) current.set(name, info.size);
    }
    const ready = partials.length === 0 && current.size >= multi && [...current.values()].every(size => size > 0);
    const sameSizes = current.size === files.size && [...current].every(([name, size]) => files.get(name) === size);
    files = current;
    if (!ready || !sameSizes) stablePolls = 0;
    if (ready && ++stablePolls === 3) break;
    // Dar el plazo completo a una descarga que ya tiene archivos visibles.
    if (!files.size && !partials.length && performance.now() - waitStart >= startTimeout) break;
    await sleep(Math.min(500, Math.max(0, deadline - performance.now())));
  }
  const complete = stablePolls === 3;
  const seen = [...files].map(([name, size]) => `${name} (${size} B)`).concat(partials).join(', ');
  const download = complete ? seen : `Descarga incompleta en ${DL} (${seen || 'sin archivos nuevos'})`;
  return {
    complete,
    noDownload: title === 'Guardado ✓' && !files.size && !partials.length,
    details: `${title} | ${msg} ${pth} | ${download} | ${((Date.now() - t0) / 1000).toFixed(1)} s`,
    paths: complete ? [...files.keys()].map(name => path.join(DL, name)) : [],
  };
}
const hasMovStreams = p => /codec_name=qtrle\|width=\d+\|height=\d+\|pix_fmt=argb/.test(p) && /pcm_s16le/.test(p);
const [png] = await exp('still', 'PNG fijo');
{ const b = fs.readFileSync(png); check(b.slice(1, 4).toString() === 'PNG' && b.readUInt32BE(16) === 1920, 'PNG válido 1920x1080'); }
const [obs1] = await exp('obsBtn', 'OBS un botón');
const [wav] = await exp('wav', 'WAV'); check(/pcm_s16le/.test(probe(wav)), 'WAV pcm_s16le');
await setVal('bg', 'alpha'); await setVal('fmt', 'mov'); const [mov] = await exp('export', 'MOV transparente');
const movProbe = probe(mov);
check(hasMovStreams(movProbe), 'MOV = qtrle argb + audio: ' + movProbe.replace(/\n/g, ' / '));
await setVal('fmt', 'zip'); const [zip] = await exp('export', 'ZIP secuencia PNG');
check(fs.readFileSync(zip).toString('latin1').split('PK\x01\x02').length - 1 === 151, 'ZIP con 150 PNG + WAV');
await setVal('bg', '#00FF00'); const [mp4] = await exp('export', 'MP4 croma verde');
const mp4Streams = probe(mp4);
check(/\bcodec_name=h264\b/.test(mp4Streams), 'MP4 h264');
await checkMp4Aac(page, mp4Streams, check);
await setVal('bg', 'alpha'); await setVal('fmt', 'mov');

// ---------- 4) lista: 3 filas, OBS lista, exportación por lotes y video único ----------
console.log('\n4) Lista');
const addRow = async (plat, tema) => { await page.click(`#plats [data-p=${plat}]`); await page.click(`#temas [data-t=${tema}]`); await page.click('#lAddCur'); };
await addRow('yt', 'navidad'); await addRow('tw', 'navidad'); await addRow('kick', 'arcade');
await setVal('lName', 'Prueba Lista'); await page.click('#lSave'); await setVal('lGap', '1');
check(await page.$$eval('#lrows tr[data-i]', t => t.length) === 3, 'La lista tiene 3 filas');
await page.click('#lrows tr[data-i="2"] button[data-a=dup]'); check(await page.$$eval('#lrows tr[data-i]', t => t.length) === 4, 'Duplicar fila');
await page.click('#lrows tr[data-i="3"] button[data-a=del]'); check(await page.$$eval('#lrows tr[data-i]', t => t.length) === 3, 'Borrar fila');
await page.click('#lrows tr[data-i="1"] button[data-a=up]');
check((await page.$eval('#lrows tr[data-i="0"] input[data-a=name]', e => e.value)).startsWith('Twitch'), 'Subir fila');
await page.click('#lrows tr[data-i="0"] button[data-a=down]');
check((await page.$eval('#lrows tr[data-i="0"] input[data-a=name]', e => e.value)).startsWith('YouTube'), 'Bajar fila (orden original)');
await page.click('#lTest'); await sleep(600); const pvTxt = await page.$eval('#pvinfo', e => e.textContent); check(/Probando lista/.test(pvTxt), 'Probar lista: ' + pvTxt);
await page.screenshot({ path: path.join(SHOTS, 'ui_probar_lista.png') }); await page.click('#lTest');
await (await page.$('#fsLista')).screenshot({ path: path.join(SHOTS, 'ui_lista.png') });
const [obsList] = await exp('lObs', 'OBS lista');
const batch = await exp('lExport', 'Lista para Premiere (lote MOV)', 3);
check(batch.length === 3 && batch.every(f => hasMovStreams(probe(f))), 'Lote: 3 MOV qtrle argb + audio: ' + batch.map(f => path.basename(f)).join(', '));
check(batch.length === 3 && path.basename(batch[0]) === '01_YouTube_Navidad.mov' && path.basename(batch[1]) === '02_Twitch_Navidad.mov' && path.basename(batch[2]) === '03_Kick_ArcadeRetro.mov', 'Nombres numerados en orden');
await setChk('lSingle', true);
// Chromium puede anunciar el MOV de 240 MB sin dejar ningún archivo.
const [comb] = await exp('lExport', 'Lista en un solo video MOV', 1, { retryDownload: true });
const combProbe = comb ? probe(comb) : 'sin descarga completa';
const dur = Number(/^format\|duration=([\d.]+)$/m.exec(combProbe)?.[1]);
check(hasMovStreams(combProbe) && Math.abs(dur - (5 + 1 + 5 + 1 + 5)) < 0.2,
  `Video único: qtrle argb + audio, ${Number.isFinite(dur) ? `${dur} s` : 'duración no disponible'} (esperado 17 s con 1 s de separación) | ${combProbe.replace(/\n/g, ' / ')}`);
await setChk('lSingle', false); await setVal('lFmt', 'mp4');
const batchMp4 = await exp('lExport', 'Lista para Premiere (lote MP4 croma)', 3); check(batchMp4.every(f => /h264/.test(probe(f))), 'Lote MP4 h264');
await setVal('lFmt', 'mov');

// ---------- 5) OBS lista: #next y #test recorren en orden y recuerdan la posición ----------
console.log('\n5) OBS lista');
const obsPage = await browser.newPage(); await obsPage.setViewport({ width: 1280, height: 720 }); obsPage.on('pageerror', e => errors.push('OBS: ' + e.message));
const seq = [];
for (const h of ['next', 'next', 'next', 'test', 'next']) { await obsPage.goto('about:blank'); await obsPage.goto(fileUrl(obsList) + '#' + h); await sleep(1500);
  seq.push(await obsPage.evaluate(() => window.__ultimo && window.__ultimo.fila)); }
check(JSON.stringify(seq) === '[0,1,2,0,1]', 'Orden tras recargas (#next,#next,#next,#test,#next) = ' + JSON.stringify(seq));
await sleep(1600); await obsPage.screenshot({ path: path.join(SHOTS, 'obs_lista_fila2.png'), omitBackground: true });
await sleep(3000); const empty = await obsPage.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
check(empty === 0, 'OBS: el lienzo queda transparente al terminar');

// ---------- 6) temas dinámicos ----------
console.log('\n6) Temas dinámicos');
const nextEaster = await page.evaluate(() => { const y = new Date().getFullYear() + 1, [m, d] = easter(y); return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; });
const DATES = [['2026-12-25', 'navidad'], ['2026-12-31', 'anonuevo'], ['2026-10-31', 'halloween'], ['2026-11-02', 'muertos'], [nextEaster, 'pascua'], ['2026-07-15', null]];
async function dynRun(file, label, expectFn, rows = 1) {
  for (const [d, want] of DATES) for (let r = 0; r < rows; r++) {
    await obsPage.bringToFront(); await obsPage.goto('about:blank'); await obsPage.goto(fileUrl(file) + `#date-${d}&test`); await sleep(2900);
    const u = await obsPage.evaluate(() => window.__ultimo); const exp2 = expectFn(want, u);
    if (r === 0) await obsPage.screenshot({ path: path.join(SHOTS, `dyn_${label}_${d}.png`), omitBackground: true });
    check(u && u.tema === exp2, `${label} ${d} fila ${u && u.fila}: tema ${u && u.tema} (esperado ${exp2})`); await sleep(2600); }
}
await page.bringToFront(); await page.click('#plats [data-p=yt]'); await page.click('#temas [data-t=vice]'); await setChk('obsDyn', true);
const [obsDyn] = await exp('obsBtn', 'OBS un botón con temas dinámicos');
await dynRun(obsDyn, 'un_boton', w => w || 'vice');
const [obsDynList] = await exp('lObs', 'OBS lista con temas dinámicos');
const rowTema = ['navidad', 'navidad', 'arcade'];
await dynRun(obsDynList, 'lista', (w, u) => w || rowTema[u ? u.fila : 0], 1);
await obsPage.bringToFront(); await obsPage.goto('about:blank'); await obsPage.goto(fileUrl(obsDynList) + '#date-2026-12-31&next'); await sleep(1200);
check((await obsPage.evaluate(() => window.__ultimo)).tema === 'anonuevo', 'Lista: otra fila en Nochevieja también usa Año Nuevo');
await setChk('obsDyn', false);
const [obsOff] = await exp('obsBtn', 'OBS un botón SIN temas dinámicos');
await dynRun(obsOff, 'apagado', () => 'vice');
await page.bringToFront(); check(await page.evaluate(() => { document.getElementById('cSim').value = '2026-12-25'; document.getElementById('cSimBtn').click(); return document.getElementById('cStatus').textContent; }).then(t => /Navidad/.test(t)), 'Simular fecha en la app (25 dic → Navidad)');
await (await page.$('#fsCal')).screenshot({ path: path.join(SHOTS, 'ui_calendario.png') });

// ---------- 7) presets y copia .json ----------
console.log('\n7) Presets y copia de seguridad');
await setVal('presetName', 'Mi preset'); await page.click('#presetSave');
check(await page.evaluate(() => 'Mi preset' in JSON.parse(localStorage.getItem('subBtnPresets'))), 'Guardar preset');
const [bk] = await exp('bkExport', 'Exportar .json');
const bkd = JSON.parse(fs.readFileSync(bk, 'utf8')); check(bkd.app === 'BotonesSuscripcion' && bkd.presets['Mi preset'] && bkd.lists['Prueba Lista'] && Array.isArray(bkd.cal), 'El .json tiene presets, listas y calendario');
await page.evaluate(() => { localStorage.removeItem('subBtnPresets'); localStorage.removeItem('subBtnLists'); });
const fi = await page.$('#bkFile'); await fi.uploadFile(bk); await sleep(800);
check(await page.evaluate(() => 'Mi preset' in JSON.parse(localStorage.getItem('subBtnPresets') || '{}') && 'Prueba Lista' in JSON.parse(localStorage.getItem('subBtnLists') || '{}')), 'Importar .json restaura presets y listas: ' + await page.$eval('#pStatus', e => e.textContent));
await page.click('#temas [data-t=none]'); await page.select('#presetSel', 'Mi preset'); await page.click('#presetLoad');
check(await page.evaluate(() => JSON.parse(localStorage.getItem('subBtnCfg')).tema) === 'vice', 'Cargar preset');

// ---------- 8) 4K opcional ----------
if (process.argv.includes('--4k')) { console.log('\n8) 4K'); await setVal('res', '3840'); await setVal('fps', '60'); await setVal('bg', 'alpha'); await setVal('fmt', 'mov');
  const [m4] = await exp('export', 'MOV 4K 60 fps Vice City'); const mov4kProbe = probe(m4); check(hasMovStreams(mov4kProbe), '4K MOV ' + mov4kProbe.split('\n')[0]); fs.rmSync(m4); }

console.log('\nErrores de página:', errors.length ? errors : 'ninguno');
if (errors.length) fails.push('errores de página');
console.log(fails.length ? `\n${fails.length} FALLOS:\n- ` + fails.join('\n- ') : '\nTODO OK');
await browser.close();
process.exit(fails.length ? 1 : 0);
