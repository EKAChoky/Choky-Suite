// v4.7: «USAR LA APP COMO UNA PERSONA»: en cada pestaña del kit y cada tipo, cambia CADA desplegable a cada valor y CADA casilla,
// y vuelve al valor de antes (como el fallo de Redes al cambiar de modo y volver). Después de cada cambio la vista previa tiene que
// seguir dibujando y sin errores; al final, con todo devuelto a como estaba, la vista previa sigue dibujando.
// También cambia de tipo ida y vuelta. Uso: npm run build && node tools/fuzz.test.mjs [pestaña]
import path from 'path';
import { sleep, checker, openApp } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/fuzz'), C = checker(), only = process.argv[2] || '';
const { browser, page } = await openApp(OUT);
page.on('pageerror', e => C.errors.push(e.message));
const TABS = ['qr', 'redes', 'stream', 'rotulos', 'carteles', 'comentarios', 'intros', 'stingers', 'finales', 'contador', 'efectos'].filter(t => !only || t === only);
// píxeles visibles y una «huella» de la vista previa (en un instante fijo: la animación se para para comparar)
const pv = () => page.evaluate(() => { const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0;
  for (let i = 3; i < d.length; i += 64) { if (d[i] > 8) n++; h = (h * 31 + (d[i - 3] >> 4) + (d[i] >> 5)) >>> 0; } return { n, h }; });
const setF = (tab, k, v) => page.evaluate((tab, k, v) => { const el = document.querySelector(`[data-page="${tab}"] [data-f="${k}"]`); if (!el) return false;
  if (el.type === 'checkbox') el.checked = !!v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, tab, k, v);
let total = 0;
try {
  for (const tab of TABS) {
    await page.click(`[data-tab=${tab}]`); await sleep(500);
    const kinds = await page.$$eval(`[data-page="${tab}"] [data-kind]`, b => b.map(x => x.dataset.kind));
    for (const kind of kinds.length ? kinds : [null]) {
      if (kind) { await page.click(`[data-page="${tab}"] [data-kind="${kind}"]`); await sleep(500); }
      const errs0 = C.errors.length, bad = [];
      // los campos que se ven ahora (desplegables y casillas)
      const fields = await page.$$eval(`[data-page="${tab}"] [data-f]`, els => els.filter(e => e.offsetParent && (e.tagName === 'SELECT' || e.type === 'checkbox'))
        .map(e => ({ k: e.dataset.f, t: e.type === 'checkbox' ? 'check' : 'select', v: e.type === 'checkbox' ? e.checked : e.value, opts: e.tagName === 'SELECT' ? [...e.options].map(o => o.value) : null })));
      for (const f of fields) {
        if (/^(fmt|res|fps|bg|obs|size|aspect)$/.test(f.k)) continue;   // exportación: lo prueban las pruebas de exportar
        const vals = f.t === 'check' ? [!f.v] : f.opts.filter(o => o !== f.v).slice(0, 8);
        for (const v of vals) { if (!await setF(tab, f.k, v)) break; await sleep(160); total++;
          let p = await pv(); for (let w = 0; p.n < 5 && w < 15; w++) { await sleep(200); p = await pv(); }   // la animación vuelve a empezar: hasta 3 s
          if (p.n < 5) bad.push(`${f.k}=${v}: vista previa vacía 3 s`); }
        await setF(tab, f.k, f.v); await sleep(160); }
      // al volver todo a como estaba: sigue dibujando
      await sleep(400); let p1 = await pv(); for (let w = 0; p1.n < 5 && w < 15; w++) { await sleep(200); p1 = await pv(); }
      if (p1.n < 5) bad.push('después de volver todo a como estaba: vista previa vacía');
      const newErr = C.errors.slice(errs0);
      C.check(!bad.length && !newErr.length, `${tab}${kind ? ' / ' + kind : ''}: ${fields.length} opciones cambiadas y devueltas${bad.length ? ' — ' + bad.slice(0, 4).join('; ') : ''}${newErr.length ? ' — errores: ' + newErr.slice(0, 2).join(' | ') : ''}`);
    }
    // cambiar de tipo ida y vuelta
    if (kinds.length > 1) { for (const k of [...kinds, kinds[0]]) { await page.click(`[data-page="${tab}"] [data-kind="${k}"]`); await sleep(250); }
      await sleep(500); const p = await pv(); C.check(p.n > 5, `${tab}: cambiar de tipo ida y vuelta (${kinds.length} tipos) y vuelve a dibujar`); }
  }
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
await browser.close();
console.log(`\n${total} cambios probados.`);
console.log(C.fails.length ? `\nFUZZ: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nFUZZ: TODO OK'); process.exit(C.fails.length ? 1 : 0);
