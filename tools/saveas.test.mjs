// v4.3 M2: «Guardar como» nativo en cada exportación (Neutralino simulado que escribe archivos de verdad).
// Comprueba: diálogo con nombre y carpeta por defecto, recuerda la última carpeta por tipo, cancelar no guarda,
// carpeta para Packs/listas, y si el diálogo falla se guarda en la carpeta de siempre y el aviso lo dice.
// Uso: npm run build && node tools/saveas.test.mjs
import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';
import { sleep, fileUrl, checker, exe } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/saveas'), C = checker();
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const VIDEO = path.join(OUT, 'Videos'), A = path.join(OUT, 'CarpetaA'), B = path.join(OUT, 'CarpetaB');
[VIDEO, A, B].forEach(d => fs.mkdirSync(d, { recursive: true }));
const browser = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 900000 });
const page = await browser.newPage(); await page.setViewport({ width: 1400, height: 1000 }); page.on('dialog', d => d.accept());
page.on('pageerror', e => C.errors.push(e.message));
await page.exposeFunction('__fsStat', p => { try { const s = fs.statSync(p); return { size: s.size, isFile: s.isFile(), isDirectory: s.isDirectory() }; } catch (e) { return null; } });
await page.exposeFunction('__fsMkdir', p => { fs.mkdirSync(p, { recursive: true }); return true; });
await page.exposeFunction('__fsWrite', (p, b64, app) => { const b = Buffer.from(b64, 'base64'); if (app) fs.appendFileSync(p, b); else fs.writeFileSync(p, b); return true; });
await page.evaluateOnNewDocument((VIDEO, OS) => {
  window.NL_PORT = 1; window.NL_OS = OS; window.__dlg = []; window.__dlgMode = 'ok'; window.__dlgAnswer = null;
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const dlg = async (kind, title, o) => { window.__dlg.push({ kind, title, o }); if (window.__dlgMode === 'fail') throw { code: 'NE_OS_DIALOG', message: 'el diálogo no se pudo abrir' };
    if (window.__dlgMode === 'cancel') return ''; const a = window.__dlgAnswer; window.__dlgAnswer = null; return a || o.defaultPath; };
  window.Neutralino = { init() {}, events: { on() {} }, app: { exit() {} },
    os: { getPath: async () => VIDEO, showSaveDialog: (t, o) => dlg('save', t, o), showFolderDialog: (t, o) => dlg('folder', t, o), open: async () => {}, execCommand: async () => ({}) },
    storage: { getKeys: async () => [], getData: async () => { throw { code: 'NE_ST_NOSTKEX' }; }, setData: async () => {}, removeData: async () => {} },
    filesystem: { getStats: async p => { const r = await window.__fsStat(p); if (!r) throw { code: 'NE_FS_NOPATHE', message: 'no existe' }; return r; },
      createDirectory: p => window.__fsMkdir(p), writeBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), false), appendBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), true) } };
}, VIDEO, process.platform === 'win32' ? 'Windows' : 'Linux');
await page.goto(fileUrl('dist/BotonesSuscripcion.html')); await page.evaluate(() => localStorage.clear()); await page.reload(); await sleep(1200);
const waitModal = () => page.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 600000, polling: 200 });
const modalInfo = () => page.evaluate(() => ({ title: document.getElementById('mTitle').textContent, msg: document.getElementById('mMsg').textContent, path: document.getElementById('mPath').textContent, openDir: !document.getElementById('mOpenDir').hidden, open: !document.getElementById('mOpen').hidden }));
const close = () => page.click('#mClose');
const lastDlg = () => page.evaluate(() => window.__dlg[window.__dlg.length - 1]);
const exportWith = async (sel, answer, mode = 'ok') => {
  await page.evaluate((selector, a, m) => {
    window.__dlgAnswer = a; window.__dlgMode = m;
    for(let parent=document.querySelector(selector).parentElement;parent;parent=parent.parentElement)
      if(parent.tagName==='DETAILS') parent.open=true;
  }, sel, answer, mode);
  await page.click(sel);
};
// 1) PNG de Suscripción → diálogo con la carpeta de siempre + buen nombre; elijo mi_boton.png en CarpetaA
await exportWith('#still', path.join(A, 'mi_boton.png')); await waitModal();
let d = await lastDlg(), m = await modalInfo();
C.check(d && d.kind === 'save' && d.o.defaultPath.startsWith(path.join(VIDEO, 'Botones de suscripcion')) && /\.png$/.test(d.o.defaultPath) && d.o.filters[0].extensions[0] === 'png',
  `«Guardar como» de PNG: carpeta y nombre por defecto ${d && d.o.defaultPath}`);
C.check(m.title === 'Guardado ✓' && fs.existsSync(path.join(A, 'mi_boton.png')) && m.path.includes('CarpetaA') && m.openDir && m.open, `PNG guardado donde elegí: ${m.path} (Abrir carpeta / Abrir archivo visibles)`);
await close();
// 2) otro PNG → el diálogo propone CarpetaA (última carpeta de PNG); un WAV sigue proponiendo la carpeta de siempre
await exportWith('#still', null); await waitModal(); d = await lastDlg(); await close();
C.check(path.dirname(d.o.defaultPath) === A, `El siguiente PNG propone la última carpeta usada para PNG: ${path.dirname(d.o.defaultPath)}`);
await page.evaluate(() => { const b = [...document.querySelectorAll('[data-page=sub] button')].find(b => /WAV/i.test(b.textContent)); b.id = b.id || '__wav'; window.__wavSel = '#' + b.id; });
const wavSel = await page.evaluate(() => window.__wavSel);
await exportWith(wavSel, path.join(B, 'audio')); await waitModal(); d = await lastDlg(); m = await modalInfo(); await close();
C.check(d.o.defaultPath.startsWith(path.join(VIDEO, 'Botones de suscripcion')) && fs.existsSync(path.join(B, 'audio.wav')), `WAV: propone su propia carpeta y añade la extensión que faltaba (${m.path})`);
// 3) cancelar → no se guarda nada y no hay error
const n0 = fs.readdirSync(A).length; await exportWith('#still', null, 'cancel'); await sleep(1500);
const hid = await page.$eval('#modal', e => e.hidden); C.check(hid && fs.readdirSync(A).length === n0, 'Cancelar el diálogo: no se guarda nada y no sale ningún error');
// 4) el diálogo falla → se guarda en la carpeta de siempre y el aviso enseña la ruta
await exportWith('#still', null, 'fail'); await waitModal(); m = await modalInfo(); await close();
C.check(m.title === 'Guardado ✓' && /No se pudo abrir «Guardar como»/.test(m.msg) && m.path.includes('Botones de suscripcion') && fs.existsSync(m.path), `Si el diálogo falla: ${m.msg} → ${m.path}`);
// 5) OBS .html de una pestaña del kit y copia de seguridad .json
await page.click('[data-tab=qr]'); await sleep(600);
const obsSel = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-page=qr] button')].find(b => /OBS/.test(b.textContent)); b.id = b.id || '__obs'; return '#' + b.id; });
await exportWith(obsSel, path.join(B, 'qr_para_obs.html')); await waitModal(); d = await lastDlg(); m = await modalInfo(); await close();
C.check(d.o.filters[0].extensions[0] === 'html' && fs.existsSync(path.join(B, 'qr_para_obs.html')) && fs.statSync(path.join(B, 'qr_para_obs.html')).size > 10000, `OBS .html: «Guardar como» y guardado (${m.path})`);
await page.click('[data-tab=ajustes]'); await sleep(400);
await exportWith('#setBkExport', path.join(A, 'respaldo.json')); await waitModal(); m = await modalInfo(); await close();
C.check(fs.existsSync(path.join(A, 'respaldo.json')) && JSON.parse(fs.readFileSync(path.join(A, 'respaldo.json'), 'utf8')), `Copia de seguridad .json guardada donde elegí (${m.path})`);
// 6) Packs → selector de carpeta; dentro se crea la carpeta del pack
await page.click('[data-tab=packs]'); await sleep(600);
const packSel = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-page=packs] button')].find(b => /Exportar/.test(b.textContent) && !b.disabled); if (!b) return null; b.id = b.id || '__pk'; return '#' + b.id; });
if (packSel) { await exportWith(packSel, B); await waitModal(); d = await lastDlg(); m = await modalInfo(); await close();
  const made = fs.readdirSync(B).filter(f => fs.statSync(path.join(B, f)).isDirectory());
  C.check(d.kind === 'folder' && made.length >= 1 && m.title === 'Guardado ✓', `Packs: selector de carpeta y carpeta del pack creada dentro (${made.join(', ')})`); }
else C.check(false, 'Packs: no encontré el botón de exportar');
// 7) Ajustes: desactivar «Guardar como» → va directo a la carpeta de siempre sin diálogo
await page.click('[data-tab=ajustes]'); await sleep(300);
await page.evaluate(() => { const c = document.getElementById('setSaveAs'); c.checked = false; c.dispatchEvent(new Event('change')); });
const nd = await page.evaluate(() => window.__dlg.length); await page.click('[data-tab=sub]'); await sleep(400);
await exportWith('#still', null); await waitModal(); m = await modalInfo(); await close();
const nd2 = await page.evaluate(() => window.__dlg.length);
C.check(nd2 === nd && m.path.includes('Botones de suscripcion'), `Sin «Guardar como»: sin diálogo, directo a ${m.path}`);
await browser.close(); process.exit(C.done('GUARDAR COMO'));
