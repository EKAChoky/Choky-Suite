// v4.3 M1: la vista previa queda fija arriba en todas las pestañas; solo los ajustes de abajo tienen scroll; tamaño grande/pequeño recordado.
// Uso: npm run build && node tools/layout.test.mjs
import path from 'path';
import { sleep, checker, openApp } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/layout'), C = checker();
const { browser, page } = await openApp(OUT);
page.on('pageerror', e => C.errors.push(e.message));
await page.setViewport({ width: 1600, height: 1000 }); await sleep(500);
const tabs = await page.$$eval('[data-tab]', b => [...new Set(b.map(x => x.dataset.tab))]);
const rect = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || e.offsetParent === null) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
for (const t of tabs) {
  await page.click(`[data-tab=${t}]`); await sleep(700);
  const sel = t === 'escenas' ? '#scStage' : '#stage';
  const r0 = await rect(sel);
  if (!r0) { const full = await page.$eval('#setArea', e => e.classList.contains('full')); C.check(full, `${t}: sin vista previa, los ajustes usan toda la altura`); continue; }
  const sc = await page.evaluate(() => { const a = document.getElementById('setArea'); const can = a.scrollHeight - a.clientHeight; a.scrollTop = a.scrollHeight; return { can, top: a.scrollTop, win: scrollY }; });
  await sleep(250); const r1 = await rect(sel);
  const motionWorkspace = t === 'motion' && await page.$eval('#stage', stage => !!stage.closest('.ms-center'));
  const validScroll = motionWorkspace ? sc.win === 0 : sc.can > 0 && sc.top > 0 && sc.win === 0;
  C.check(validScroll && r1 && Math.abs(r1.y - r0.y) < 1 && r1.y >= 0 && r1.y + r1.h <= 1000,
    `${t}: al bajar ${Math.round(sc.top)} px en los ajustes la vista previa sigue fija (y=${Math.round(r0.y)}→${Math.round(r1 && r1.y)}, ${Math.round(r0.w)}×${Math.round(r0.h)})`);
  if (t === 'escenas') {
    // El lienzo comparte el panel con las herramientas y la ayuda, que pueden ocupar varias líneas.
    const { panelHeight, available } = await page.$eval('#scStage', stage => {
      const panel = stage.closest('#pvTop').getBoundingClientRect();
      const children = [...stage.parentElement.children];
      const below = children.slice(children.indexOf(stage) + 1)
        .reduce((height, element) => height + element.offsetHeight, 0);
      const height = panel.bottom - stage.getBoundingClientRect().top - below;
      return { panelHeight: panel.height, available: Math.min(height, panel.width * 9 / 16) };
    });
    const fillsPanel = r0.h >= available * 0.9 && r0.h <= available + 1 && Math.abs(r0.w - r0.h * 16 / 9) <= 2;
    C.check(panelHeight >= 1000 * 0.35 && fillsPanel,
      `${t}: vista previa grande (${Math.round(r0.w)}×${Math.round(r0.h)}, ${Math.round(available)} px de altura disponible)`);
  } else {
    const big = r0.w >= 1600 * 0.4 || r0.h >= 1000 * 0.35;
    C.check(big, `${t}: vista previa grande (${Math.round(r0.w)}×${Math.round(r0.h)})`);
  }
  if (t === 'redes') await page.screenshot({ path: path.join(OUT, 'redes.png') });
  await page.evaluate(() => { document.getElementById('setArea').scrollTop = 0; });
}
// columnas de ajustes en pantalla ancha
await page.click('[data-tab=qr]'); await sleep(600);
const cols = await page.evaluate(() => getComputedStyle(document.querySelector('[data-page=qr] .grid')).gridTemplateColumns.split(' ').length);
C.check(cols >= 3, `QR en 1600 px: ajustes en ${cols} columnas`);
await page.screenshot({ path: path.join(OUT, 'qr-1600.png') });
// grande/pequeña + tirador, y que se recuerde
const h0 = (await rect('#stage')).h; await page.click('#pvSize'); await sleep(400); const h1 = (await rect('#stage')).h;
C.check(h1 < h0 * 0.8, `Botón «Vista previa pequeña»: ${Math.round(h0)} → ${Math.round(h1)} px`);
const sp = await rect('#pvSplit'); await page.mouse.move(sp.x + 20, sp.y + sp.h / 2); await page.mouse.down(); await page.mouse.move(sp.x + 20, sp.y + 200, { steps: 6 }); await page.mouse.up(); await sleep(400);
const h2 = (await rect('#stage')).h; C.check(h2 > h1 + 100, `Arrastrar el tirador agranda la vista previa: ${Math.round(h1)} → ${Math.round(h2)} px`);
await page.reload(); await sleep(1200); await page.click('[data-tab=qr]'); await sleep(600);
const h3 = (await rect('#stage')).h; C.check(Math.abs(h3 - h2) < 6, `Tras reiniciar recuerda el tamaño (${Math.round(h3)} px)`);
// vertical 9:16 cabe entero
await page.click('[data-tab=alertas]'); await sleep(500);
await page.evaluate(() => { const s = document.getElementById('alPv'); if (s) { const o = [...s.options].find(o => o.value === '9:16'); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('input', { bubbles: true })); } } }); await sleep(500);
const rv = await rect('#stage'), pt = await rect('#pvTop'); C.check(rv && rv.h <= pt.h && rv.w < rv.h, `Vista previa vertical cabe en su zona (${Math.round(rv.w)}×${Math.round(rv.h)} en ${Math.round(pt.h)})`);
await browser.close(); process.exit(C.done('DISEÑO'));
