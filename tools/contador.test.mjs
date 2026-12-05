// Prueba del Contador: formatos, comparación píxel a píxel con reference/contador-animado.html, tics en su sitio (WAV),
// MOV/MP4, Modo MrBeast, distancia 0 → 1000 yd, número, y OBS "hasta una hora". Uso: npm run build && node tools/contador.test.mjs
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { assemble, coreOf } from './assemble.mjs';
import { sleep, fileUrl, checker, isMov, probe, durOf, openApp, exportBtn, kitSet, checkMp4Aac } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/contador'), C = checker();

console.log('\n1) Formatos y lectura de lo que escribes (igual que el contador original)');
const E = vm.runInNewContext(coreOf(assemble()) + ';({cntParseTime,cntFmtTime,cntDisplay,cntTicks,cntTickStep,ELEMENTS})', {});
const PT = { '1:30:00': 5400, '05:00': 300, '90': 90, '1.5h': 5400, '1,5h': 5400, '2h 30m': 9000, '45m': 2700, '30s': 30, '1h 5m 3s': 3903, '2d': 172800, '': 0 };
for (const [s, v] of Object.entries(PT)) C.check(E.cntParseTime(s) === v, `"${s}" → ${E.cntParseTime(s)} s`);
const FT = [['auto', 3723, false, '1:02:03'], ['auto', 75, false, '01:15'], ['hms', 75, false, '00:01:15'], ['ms', 3723, false, '62:03'], ['s', 75, false, '75'], ['msc', 75.257, false, '01:15.25'],
  ['hmsc', 75.257, true, '00:01:15.26'], ['dhms', 90061, false, '1d 01:01:01'], ['txt', 3903, false, '1h 05m 03s'], ['txt', 63, false, '1m 03s'], ['auto', 9.2, true, '00:10']];
for (const [f, s, d, want] of FT) C.check(E.cntFmtTime(s, f, d) === want, `formato ${f} ${s}s → ${E.cntFmtTime(s, f, d)}`);
const D0 = E.ELEMENTS.contador.defaults;
for (const [v, want] of [[1000, '1000 yd'], [12345, '12.345 yd']]) C.check(E.cntDisplay(Object.assign({}, D0, { tipo: 'dist', unidad: 'yd', dec: 0 }), v, false) === want, `Distancia ${v} → ${E.cntDisplay(Object.assign({}, D0, { tipo: 'dist', unidad: 'yd', dec: 0 }), v, false)} (como el original: en español 1000 no lleva punto)`);
C.check(E.cntDisplay(Object.assign({}, D0, { tipo: 'num', dec: 2, pre: '$', sep: 'none' }), 12345.678, false) === '$12345,68', 'Número con prefijo y sin separador');

const { browser, page, DL } = await openApp(OUT);
page.on('pageerror', e => C.errors.push('app: ' + e.message));
try {
  console.log('\n2) Comparación con tu contador original (mismo dibujo)');
  const ref = await browser.newPage(); await ref.setViewport({ width: 1300, height: 900 }); ref.on('pageerror', e => C.errors.push('referencia: ' + e.message));
  const cdp = await ref.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await ref.goto(fileUrl('reference/contador-animado.html'), { waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {});
  await ref.evaluate(() => localStorage.clear()); await ref.reload({ waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {}); await sleep(1500);
  const refSet = (o) => ref.evaluate(o => { for (const [k, v] of Object.entries(o)) { const el = document.getElementById(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); } }, o);
  const refPng = async (name) => { const before = new Set(fs.readdirSync(DL)); await ref.click('#bPng'); let f; for (let i = 0; i < 60 && !f; i++) { await sleep(150); f = fs.readdirSync(DL).find(n => !before.has(n) && n.endsWith('.png')); }
    const p = path.join(OUT, name); fs.renameSync(path.join(DL, f), p); return p; };
  const ourPng = (cfg, t, name) => page.evaluate(async (cfg, t) => { const c = __kitResolve(Object.assign({}, ELEMENTS.contador.defaults, { kind: 'contador', bg: 'alpha' }, cfg));
    await document.fonts.load(`${c.peso} 100px "${c.fuente}"`); const oc = document.createElement('canvas'); oc.width = 1920; oc.height = 1080; ELEMENTS.contador.draw(oc.getContext('2d'), 1920, 1080, t, c, true); return oc.toDataURL('image/png'); }, cfg, t)
    .then(d => { const p = path.join(OUT, name); fs.writeFileSync(p, Buffer.from(d.split(',')[1], 'base64')); return p; });
  const diff = (a, b) => page.evaluate(async (a, b) => { const load = async d => { const im = new Image(); im.src = d; await im.decode(); const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, 1920, 1080).data; };
    const A = await load(a), B = await load(b); let bad = 0, ink = 0; for (let i = 0; i < A.length; i += 4) { const on = A[i + 3] > 30 || B[i + 3] > 30; if (!on) continue; ink++; if (Math.abs(A[i + 3] - B[i + 3]) > 90 || Math.abs(A[i] - B[i]) > 90) bad++; } return { bad, ink }; },
    'data:image/png;base64,' + fs.readFileSync(a).toString('base64'), 'data:image/png;base64,' + fs.readFileSync(b).toString('base64'));
  await refSet({ fondo: 'transp', res: '1080', asp: '16:9' });
  const cases = [['inicio', {}, {}], ['efectos', { tipo: 'num', desde: '1234.5', hasta: '0', dec: '1', titulo: 'PUNTOS', gradOn: true, stOn: true, glOn: true, boxOn: true, progT: 'bar', exOn: true, fuente: 'Anton', esp: '10', skew: '-8' },
    { tipo: 'num', desde: '1234.5', hasta: '0', dec: 1, titulo: 'PUNTOS', gradOn: true, stOn: true, glOn: true, boxOn: true, progT: 'bar', exOn: true, fuente: 'Anton', esp: 10, skew: -8 }],
    ['distancia', { gradOn: false, stOn: false, glOn: false, boxOn: false, exOn: false, esp: '4', skew: '0', tipo: 'dist', desde: '0', hasta: '1000', unidad: 'yd', dec: '0', titulo: 'DISTANCIA', progT: 'ring', fuente: 'Oswald', peso: '700' }, { tipo: 'dist', desde: '0', hasta: '1000', unidad: 'yd', dec: 0, titulo: 'DISTANCIA', progT: 'ring', fuente: 'Oswald', peso: 700 }]];
  for (const [name, refCfg, ourCfg] of cases) { await refSet(refCfg); await sleep(700); const a = await refPng(`ref_${name}.png`), b = await ourPng(ourCfg, 0, `nuestro_${name}.png`), d = await diff(a, b);
    C.check(d.ink > 1000 && d.bad / d.ink < 0.03, `"${name}": ${(100 * d.bad / d.ink).toFixed(2)} % de píxeles distintos (de ${d.ink} con tinta)`); }
  await ref.close();
  { const c2 = await page.createCDPSession(); await c2.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }); }   // cerrar la otra página lo reinicia

  console.log('\n3) Pestaña: tics en su sitio, vídeos y Modo MrBeast');
  await page.click('[data-tab=contador]'); await sleep(600);
  await kitSet(page, 'contador', 'data-x', 'res', '1920'); await kitSet(page, 'contador', 'data-x', 'fps', '30');
  await kitSet(page, 'contador', 'data-f', 'tick', 'beep'); await kitSet(page, 'contador', 'data-f', 'endS', 'none'); await kitSet(page, 'contador', 'data-f', 'desde', '00:05');
  const expected = await page.evaluate(() => cntTicks(__kit.contador.job().cfg).map(t => t.t));
  const [wav] = await exportBtn(page, DL, '#contador_wav', C, 'WAV con tics');
  const buf = fs.readFileSync(wav), pcm = new Int16Array(buf.buffer, buf.byteOffset + 44, (buf.length - 44) / 2), sr = 48000, win = 240, onsets = [];
  let prev = 0; for (let i = 0; i + win * 2 < pcm.length / 2; i += win) { let e = 0; for (let j = 0; j < win; j++) e += Math.abs(pcm[(i + j) * 2]); e /= win; if (e > 800 && prev < 200) onsets.push(i / sr); prev = e; }
  C.check(onsets.length === expected.length && onsets.every((o, i) => Math.abs(o - expected[i]) < 1 / 30), `Tics en su sitio (±1 fotograma): esperados ${expected.map(x => x.toFixed(2)).join(' ')} · medidos ${onsets.map(x => x.toFixed(2)).join(' ')}`);
  const [mov] = await exportBtn(page, DL, '#contador_exp', C, 'MOV contador 5 s'); C.check(isMov(mov) && Math.abs(durOf(mov) - 7) < 0.1, `MOV qtrle argb + audio, ${durOf(mov)} s (5 s + 2 s al final)`); fs.rmSync(mov);
  await kitSet(page, 'contador', 'data-f', 'tipo', 'dist'); await kitSet(page, 'contador', 'data-f', 'desde', '0'); await kitSet(page, 'contador', 'data-f', 'hasta', '1000'); await kitSet(page, 'contador', 'data-f', 'unidad', 'yd');
  await kitSet(page, 'contador', 'data-f', 'dec', 0); await kitSet(page, 'contador', 'data-f', 'dur', 4); await kitSet(page, 'contador', 'data-f', 'titulo', 'DISTANCIA'); await kitSet(page, 'contador', 'data-f', 'fin', '¡1000 YARDAS!');
  await kitSet(page, 'contador', 'data-f', 'mrbeast', true); await kitSet(page, 'contador', 'data-f', 'endS', 'tin'); await kitSet(page, 'contador', 'data-f', 'tick', 'click'); await kitSet(page, 'contador', 'data-f', 'track', true); await kitSet(page, 'contador', 'data-f', 'icon', 'ball');
  const cues = await page.evaluate(() => elCues(__kit.contador.job().cfg));
  const ticks = cues.filter(c => /^tick/.test(c[0])), gaps = ticks.slice(1).map((c, i) => c[1] - ticks[i][1]);
  C.check(ticks.length > 8 && gaps[0] < gaps[gaps.length - 1] && ticks[ticks.length - 1][2] > ticks[0][2] && cues.some(c => c[0] === 'end'), `MrBeast: ${ticks.length} tics que se van frenando (${gaps[0].toFixed(2)} s → ${gaps[gaps.length - 1].toFixed(2)} s) y suben de tono (${ticks[0][2].toFixed(2)} → ${ticks[ticks.length - 1][2].toFixed(2)}) + ¡TIN!`);
  const shots = await page.evaluate(async () => { const c = __kit.contador.job().cfg, out = []; for (const t of [0.15, 0.6, 1.5, 3.5, 4.05, 4.3, 5.2]) { const oc = document.createElement('canvas'); oc.width = 960; oc.height = 540; ELEMENTS.contador.draw(oc.getContext('2d'), 960, 540, t, c, true); out.push(oc.toDataURL()); } return out; });
  shots.forEach((d, i) => fs.writeFileSync(path.join(OUT, `mrbeast_${i}.png`), Buffer.from(d.split(',')[1], 'base64'))); C.check(shots.length === 7, 'Capturas MrBeast 0 → 1000 yd guardadas');
  await kitSet(page, 'contador', 'data-x', 'bg', '#00FF00');
  const [mp4] = await exportBtn(page, DL, '#contador_exp', C, 'MP4 croma MrBeast');
  const mp4Streams = probe(mp4);
  C.check(/\bcodec_name=h264\b/.test(mp4Streams), 'MP4 h264');
  await checkMp4Aac(page, mp4Streams, C.check);
  fs.rmSync(mp4);
  await kitSet(page, 'contador', 'data-x', 'bg', 'alpha');

  console.log('\n4) OBS "hasta una hora"');
  const at = await page.evaluate(() => { const d = new Date(Date.now() + 125000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; });
  await kitSet(page, 'contador', 'data-f', 'mrbeast', false); await kitSet(page, 'contador', 'data-f', 'tipo', 'time'); await kitSet(page, 'contador', 'data-f', 'titulo', 'EMPEZAMOS A LAS ' + at);
  await kitSet(page, 'contador', 'data-f', 'clock', true); await kitSet(page, 'contador', 'data-f', 'clockAt', at); await kitSet(page, 'contador', 'data-x', 'persist', true); await kitSet(page, 'contador', 'data-f', 'fuente', 'Anton');
  const [obs] = await exportBtn(page, DL, '#contador_obs', C, 'OBS hasta una hora');
  const src = fs.readFileSync(obs, 'utf8'); C.check(src.includes("font-family: 'Anton'") && !src.includes("font-family: 'Monoton'"), 'El .html solo lleva la fuente que usa (Anton sí, Monoton no)');
  const o = await browser.newPage(); await o.setViewport({ width: 1920, height: 1080 }); o.on('pageerror', e => C.errors.push('obs: ' + e.message));
  await o.goto(fileUrl(obs)); await o.bringToFront(); await sleep(2500);
  const left = await o.evaluate(() => cntClockLeft(ROWS[0].cfg)); const px = await o.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) if (d[i]) n++; return n; });
  C.check(left > 60 && left < 130 && px > 100, `Cuenta hasta las ${at}: quedan ${Math.round(left)} s y se ve en pantalla`);
  await o.screenshot({ path: path.join(OUT, 'obs_hora.png'), omitBackground: true });
} finally { await browser.close(); }
process.exit(C.done('CONTADOR'));
