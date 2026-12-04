// v4.10 (2/2): ENLACES EN VIVO (se actualiza al guardar sin perder contadores; sin servidor ni app sigue la última versión) y PRE-RENDER
// (WebM VP9 con alfa en bucle perfecto, menos trabajo por fotograma, solo se rehace lo que cambió). Uso: npm run build && node tools/run.mjs tools/v410b.test.mjs
import fs from 'fs'; import path from 'path';
import { ffx, fpx, onCleanup, killTree, skip } from './proc.mjs';
import { execFileSync } from 'child_process';
if (process.platform !== 'win32') skip('solo Windows hasta F0');
const { sleep, fileUrl, checker, openPC } = await import('./kit-helpers.mjs');
const OUT = path.resolve('test-out/v410b'), C = checker(), LPORT = 52761;
// el servidor de enlaces de la prueba se cierra siempre (aunque la prueba falle o se pase de tiempo)
const killSrv = () => {
  try {
    const query = String.raw`Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*chokyserver.ps1*' -and $_.CommandLine -match '(?:^|\s)-Port\s+${LPORT}(?:\s|$)' } | ForEach-Object { $_.ProcessId }`;
    const pids = execFileSync('powershell', ['-NoProfile', '-Command', query], { timeout: 30000, windowsHide: true }).toString();
    pids.split(/\s+/).filter(Boolean).forEach(pid => killTree(Number(pid)));
  } catch (e) {}
};
onCleanup(killSrv); killSrv();
// ---------- programa de PC: enlaces en vivo y pre-render ----------
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { b2, pg, VIDEO } = await openPC(path.join(OUT, 'pc'), 'pc', C);
const LKDIR = path.join(VIDEO, 'Botones de suscripcion', 'Enlaces OBS');
try {
  console.log('\n5) Enlaces en vivo');
  await pg.click('[data-tab=escenas]'); await sleep(700);
  await pg.evaluate(port => { Object.assign(__lk.cfg(), { port, server: true, keep: true, light: false }); const S = __sc.SC.S; S.name = 'Inicio'; S.layers.length = 0; S.bg = { type: 'none' };
    const T = __sc.add('text:'); T.p.text = 'VERSIÓN UNO'; T.anim = { in: 'none', out: 'none', d: 0.45 }; T.box.y = 100; const M = __sc.add('el:meta'); __sc.set('c', 'source', 'follow'); __sc.set('c', 'current', 120); __sc.set('c', 'target', 150); M.box.y = S.H - M.box.h - 60; __sc.save(); __sc.all(); }, LPORT);
  await sleep(500); await pg.click('#scLink'); await pg.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 120000 }); await pg.click('#mClose');
  const reg = await pg.evaluate(() => __lk.reg()); const k = Object.keys(reg)[0], v = reg[k];
  C.check(k === 'escena/inicio' && v.url === `http://127.0.0.1:${LPORT}/escena/inicio/` && fs.existsSync(path.join(LKDIR, 'escena-inicio', 'index.html')), `Enlace fijo: ${v && v.url}`);
  C.check(await pg.evaluate(() => __lk.ping()), 'El servidor local responde en 127.0.0.1');
  const ob = await b2.newPage(); await ob.setViewport({ width: 1280, height: 720 }); const er = []; ob.on('pageerror', e => er.push(e.message)); await ob.goto(v.url.replace(/\/$/, '')); await sleep(2500);
  C.check(ob.url().endsWith('/escena/inicio/'), 'Sin la barra final redirige a /escena/inicio/');
  const frameOf = async () => { for (const f of ob.frames()) { if (f === ob.mainFrame()) continue; try { if (await f.evaluate(() => getComputedStyle(window.frameElement).opacity === '1' && typeof DATA !== 'undefined')) return f; } catch (e) {} } return null; };
  let f1 = await frameOf(); const t1 = f1 && await f1.evaluate(() => DATA.S.layers.find(L => L.type === 'text').p.text);
  C.check(t1 === 'VERSIÓN UNO', `OBS (enlace) muestra la escena: «${t1}»`);
  await f1.evaluate(() => { const L = DATA.S.layers.find(x => x._c && x._c.kind === 'meta'); LIVE.goal = Object.assign(LIVE.goal || {}, {}); }).catch(() => {});
  // un contador en vivo (como si llegaran follows): se guarda en la fuente
  await f1.evaluate(() => { localStorage.setItem('chokyLIVE_scene_' + DATA.S.id, JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('chokyLIVE_scene_' + DATA.S.id) || '{}'), { prueba: 77 }))); });
  const t0 = Date.now(); await pg.evaluate(() => { const T = __sc.SC.S.layers.find(L => L.type === 'text'); T.p.text = 'VERSIÓN DOS'; T._dirty = true; __sc.save(); });
  let f2 = null, t2 = ''; for (let i = 0; i < 40; i++) { await sleep(250); f2 = await frameOf(); t2 = f2 && await f2.evaluate(() => DATA.S.layers.find(L => L.type === 'text').p.text).catch(() => ''); if (t2 === 'VERSIÓN DOS') break; }
  const secs = (Date.now() - t0) / 1000; C.check(t2 === 'VERSIÓN DOS', `Al guardar, OBS cambia solo a la versión nueva sin recargar (${secs.toFixed(1)} s después; 1,5 s de espera para juntar cambios + ~1 s)`);
  const keep = f2 && await f2.evaluate(() => LIVE.prueba); C.check(keep === 77, `Los contadores en vivo se conservan al cambiar de versión (${keep})`);
  C.check(ob.frames().length <= 3, `No se acumulan páginas viejas (${ob.frames().length - 1} marcos)`);
  await ob.screenshot({ path: path.join(OUT, 'enlace_en_vivo.png'), omitBackground: true });
  await pg.evaluate(port => fetch(`http://127.0.0.1:${port}/__stop`, { mode: 'no-cors' }), LPORT);
  C.check(await pg.evaluate(() => __lk.ping()), 'La parada sin token deja el servidor en marcha');
  // la app solicita la parada con su token: la fuente sigue con lo último
  await pg.evaluate(() => __lk.stop()); await sleep(1500); C.check(!(await pg.evaluate(() => __lk.ping())), 'Servidor parado');
  await sleep(1500); const f3 = await frameOf(); const t3 = f3 && await f3.evaluate(() => DATA.S.layers.find(L => L.type === 'text').p.text);
  const px = await ob.screenshot({ encoding: 'base64', omitBackground: true }); C.check(t3 === 'VERSIÓN DOS' && px.length > 5000, 'Con el servidor apagado la fuente sigue mostrando la última versión (nunca en blanco)');
  const fo = await b2.newPage(); await fo.setViewport({ width: 1280, height: 720 }); await fo.goto(fileUrl(path.join(LKDIR, 'escena-inicio', 'index.html'))); await sleep(2500);
  const tf = await (async () => { for (const f of fo.frames()) { if (f === fo.mainFrame()) continue; try { return await f.evaluate(() => DATA.S.layers.find(L => L.type === 'text').p.text); } catch (e) {} } return null; })();
  C.check(tf === 'VERSIÓN DOS', `Como archivo local (sin servidor ni app) también sale la última versión: «${tf}»`); await fo.close();
  C.check(!er.length, 'Enlace sin errores ' + er.join(' | ')); await ob.close();
  const lk = await pg.evaluate(() => { document.querySelector('[data-tab=ajustes]').click(); return [document.querySelectorAll('#lkList .lkrow').length, [...document.querySelectorAll('#lkList button')].map(b => b.textContent).join('|')]; });
  C.check(lk[0] === 1 && /Copiar enlace para OBS/.test(lk[1]) && /#vertical/.test(lk[1]) && /#test/.test(lk[1]), `«Mis enlaces de OBS»: ${lk[0]} enlace con ${lk[1]}`);
  await pg.screenshot({ path: path.join(OUT, 'mis_enlaces.png') });
  // pestañas del kit: enlace del elemento, se actualiza al cambiar los ajustes
  await pg.click('[data-tab=stream]'); await sleep(400); await pg.click('[data-page="stream"] [data-kind="meta"]'); await sleep(300);
  await pg.click('[data-page="stream"] [data-kitlink="stream"]'); await pg.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 120000 }); await pg.click('#mClose');
  const kv = await pg.evaluate(() => Object.values(__lk.reg()).find(v => v.ref && v.ref.tab === 'stream')); C.check(kv && /\/stream\/meta\/$/.test(kv.url), `Enlace del kit: ${kv && kv.url}`);
  const ver0 = fs.readFileSync(path.join(LKDIR, 'stream-meta', 'version.txt'), 'utf8');
  await pg.evaluate(() => { const e = document.querySelector('[data-page="stream"] [data-f="target"]'); e.value = 999; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(5000);
  const ver1 = fs.readFileSync(path.join(LKDIR, 'stream-meta', 'version.txt'), 'utf8'), ch = fs.readFileSync(path.join(LKDIR, 'stream-meta', 'content.html'), 'utf8');
  C.check(ver1 !== ver0 && /999/.test(ch) && /kit_stream_meta/.test(ch), 'Al cambiar un ajuste, el enlace del kit se actualiza solo (mismo id de contadores: kit_stream_meta)');

  console.log('\n6) Pre-render (modo ligero) en 3 escenas');
  const QA = [];
  for (const [name, setup] of [['Pausa', 'tunel'], ['Final', 'parallax'], ['Juego', 'intro']]) {
    const r = await pg.evaluate(async (name, kind) => { const S = __sc.SC.S; __sc.newScene && __sc.newScene(); const S2 = __sc.SC.S; S2.name = name; S2.layers.length = 0; S2.loopL = 2; S2.W = 1280; S2.H = 720; S2.bg = { type: 'none' };
      const L = __sc.add('el:' + kind); L.beh = { mode: 'loop' }; const T = __sc.add('text:'); T.p.text = name.toUpperCase(); T.box.y = 60; __sc.save(); await __sc.loadAll();
      const pre = Object.keys(await (async () => { Object.assign(__lk.cfg(), { light: true }); const v = await __lk.publishScene(S2); return v; })()); return { id: S2.id, L: L.id, ok: __lk.preOK(S2, L), stats: window.__lkPreStats }; }, name, setup);
    const dir = path.join(LKDIR, 'escena-' + name.toLowerCase()), pre = fs.existsSync(path.join(dir, 'pre')) ? fs.readdirSync(path.join(dir, 'pre')) : [];
    C.check(r.ok && pre.some(f => f.startsWith(r.L) && f.endsWith('.webm')), `«${name}» (${setup}): la parte pesada se pre-renderiza a WebM (${pre.join(', ')})`);
    const wf = path.join(dir, 'pre', pre.find(f => f.startsWith(r.L)));
    const pr = fpx(['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:stream_tags=alpha_mode:format=duration', '-of', 'compact', wf]).toString();
    C.check(/vp9/.test(pr) && /alpha_mode=1/.test(pr) && /60\/1/.test(pr), `WebM VP9 con alfa a 60 fps (${pr.trim().replace(/\n/g, ' ')})`);
    // bucle perfecto: el último fotograma enlaza con el primero
    const fr = sel => ffx(['-v', 'error', '-c:v', 'libvpx-vp9', '-i', wf, '-vf', `select='${sel}',scale=320:180`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 22 });
    const a = fr('eq(n\\,0)'), N = +fpx(['-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', wf]).toString().trim(), b = fr(`eq(n\\,${N - 1})`), m = fr(`eq(n\\,${Math.floor(N / 2)})`);
    const diff = (x, y) => { let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]); return s / x.length; };
    C.check(diff(a, b) < diff(a, m) * 0.5 + 1.5, `Bucle sin salto: final→principio ${diff(a, b).toFixed(2)} (a mitad ${diff(a, m).toFixed(2)}) · ${N} fotogramas`);
    // frame time: la misma escena sin y con pre-render
    const html = fs.readFileSync(path.join(dir, 'content.html'), 'utf8'); const full = await pg.evaluate(async id => { const S = __sc.store().scenes[id]; await __sc.loadAll(); return sceneObsHTML(S); }, r.id);
    fs.writeFileSync(path.join(dir, 'sin_pre.html'), full);
    const ms = async f => { const o = await b2.newPage(); await o.setViewport({ width: 1280, height: 720 }); await o.goto(fileUrl(f)); await sleep(4000); const v = await o.evaluate(() => [window.__scene.ms, window.__scene.pre]); await o.close(); return v; };
    const [m0] = await ms(path.join(dir, 'sin_pre.html')), [m1, np] = await ms(path.join(dir, 'content.html'));
    QA.push(`${name} (${setup}): ${m0.toFixed(2)} ms → ${m1.toFixed(2)} ms por fotograma (${np} video${np === 1 ? '' : 's'})`);
    C.check(np >= 1, `OBS reproduce el video pre-renderizado (${np}); tiempo por fotograma ${m0.toFixed(2)} → ${m1.toFixed(2)} ms (sin mejora: por eso «Modo ligero» queda escondido)`);
    // volver a guardar sin cambios: no se vuelve a renderizar nada
    const again = await pg.evaluate(async id => { const S = __sc.store().scenes[id]; await __lk.publishScene(S); return window.__lkPreStats; }, r.id);
    C.check(again.rendered === 0 && again.reused >= 1, `Guardar otra vez sin cambios reutiliza lo pre-renderizado (${again.reused} reutilizado, ${again.rendered} nuevo)`);
  }
  fs.writeFileSync(path.join(OUT, 'frame_time.txt'), QA.join('\n') + '\n'); console.log('  ' + QA.join('\n  '));
} catch (e) { C.fails.push('excepción: ' + e.message); console.error(e); }
try { await pg.evaluate(() => __lk.stop()); } catch (e) {} killSrv();
await b2.close();
if (C.errors.length) C.fails.push(...C.errors.slice(0, 10));
console.log(C.fails.length ? `\nV4.10: ${C.fails.length} fallos\n - ` + C.fails.join('\n - ') : '\nV4.10: TODO OK'); process.exit(C.fails.length ? 1 : 0);
