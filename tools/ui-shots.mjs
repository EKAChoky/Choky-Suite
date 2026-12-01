// Capturas rápidas de la interfaz: node tools/ui-shots.mjs <carpeta> [pestaña ...]
// Abre dist/BotonesSuscripcion.html limpio, hace una captura por pestaña y una en ventana estrecha. Lista los errores de la página.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
const [out = 'test-out/ui', ...tabs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const b = await puppeteer.launch({ headless: true, executablePath: exe });
const p = await b.newPage(); await p.setViewport({ width: 1300, height: 920 });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
await p.goto('file:///' + path.resolve('dist/BotonesSuscripcion.html').split(path.sep).join('/'));
await p.evaluate(() => localStorage.clear()); await p.reload(); await sleep(1500);
for (const t of tabs.length ? tabs : ['sub', 'qr', 'ajustes']) {
  await p.click(`[data-tab=${t}]`); await sleep(600); await p.screenshot({ path: path.join(out, `tab_${t}.png`) });
}
await p.setViewport({ width: 820, height: 900 }); await p.click('[data-tab=sub]'); await sleep(500); await p.screenshot({ path: path.join(out, 'narrow.png') });
console.log('capturas en', out, '| errores:', errs.length ? errs : 'ninguno'); await b.close();
