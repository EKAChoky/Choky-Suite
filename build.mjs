// Builds the single-file app (fonts + mp4-muxer inlined, works offline),
// copies it into the Neutralino app for the .exe and into releases/v<version>/.
import fs from 'fs';
import { assemble } from './tools/assemble.mjs';
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const VER = pkg.appVersion; // e.g. "3.0"
if (!/^\d+\.\d+(\.\d+)?$/.test(VER || '')) throw new Error('build: package.json needs "appVersion": "X.Y" or "X.Y.Z"');
const src = assemble().replaceAll('__VERSION__', VER);
const fonts = fs.readFileSync('vendor/fonts.css', 'utf8');
const muxer = fs.readFileSync('vendor/mp4-muxer.js', 'utf8').replace(/<\/script/g, '<\\/script');
let out = src.replace(/<link rel="preconnect"[^>]*>\n<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, () => '<style id="fonts">\n' + fonts + '</style>');
out = out.replace('<script src="https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.js"></script>', () => '<script>\n' + muxer + '\n</script>');
out = out.replace(/\/\*@vendor ([\w.-]+)\*\//g, (_, f) => fs.readFileSync('vendor/' + f, 'utf8').replace(/<\/script/g, '<\\/script'));
out = out.replace('/*@vendorfonts*/', () => fs.readdirSync('vendor/fonts').filter(f => f.endsWith('.css')).map(f => fs.readFileSync('vendor/fonts/' + f, 'utf8')).join(''));
// v4.7: la mascota real (assets/mascota) va dentro del programa; «--share» (edición para compartir) la deja fuera
const SHARE = process.argv.includes('--share');
const b64 = f => 'data:image/png;base64,' + fs.readFileSync('assets/mascota/' + f).toString('base64');
const MASC = !SHARE && fs.existsSync('assets/mascota/mascota.json') ? JSON.stringify({ body: b64('perrita_cuerpo.png'), paw: b64('perrita_pata.png'), master: b64('perrita_master.png'), piv: JSON.parse(fs.readFileSync('assets/mascota/mascota.json', 'utf8')).piv }) : 'null';
if (!out.includes('/*@mascota*/null')) throw new Error('build: falta el hueco de la mascota'); out = out.replace('/*@mascota*/null', () => MASC);
// v4.7: cada <script> tiene que compilar (un comentario // a mitad de línea o una llave de más rompían la app sin avisar)
{ const vm = await import('vm'); let n = 0; for (const m of out.matchAll(/<script(?: id="[\w-]+")?>([\s\S]*?)<\/script>/g)) { n++;
  try { new vm.Script(m[1]); } catch (e) { const ln = (e.stack || '').split(String.fromCharCode(10))[1] || ''; throw new Error(`build: el <script> nº ${n} no compila: ${e.message} ${ln.slice(0, 200)}`); } } }
if (out.includes('/*@vendor')) throw new Error('build: vendor file not inlined');
if (!out.includes('<style id="fonts">') || out.includes('cdn.jsdelivr.net/npm/mp4-muxer')) throw new Error('build: could not inline fonts or mp4-muxer');
// v4.7: EDICIÓN PARA COMPARTIR (npm run share): sin datos personales. Nombre, @, enlaces y textos de ejemplo neutros («TuCanal»,
// @tucanal), sin la perrita (sale la mascota dibujada) y otra identidad de app (no comparte datos guardados con la versión de Choky).
const { shareText, SHARE_FORBIDDEN } = await import('./tools/share-subs.mjs');
if (SHARE) { out = shareText(out);
  const left = (out.match(SHARE_FORBIDDEN) || []); if (left.length) throw new Error('share: quedan datos personales: ' + [...new Set(left)].join(', ')); }
// v4.4: «node build.mjs --solo RUTA» escribe solo ese .html (para probar mientras otras pruebas usan dist/)
const soloI = process.argv.indexOf('--solo'); if (soloI > 0) { fs.writeFileSync(process.argv[soloI + 1], out); console.log('OK (solo) ' + process.argv[soloI + 1]); process.exit(0); }
// v4.5.1: NUNCA se pisa una versión ya publicada. Si releases/v<versión>/ ya tiene su .exe, primero hay que subir el número
// en package.json (appVersion). «--forzar» solo si de verdad se quiere rehacer (no se usa en el flujo normal).
const confPath = 'app/neutralino.config.json', conf = JSON.parse(fs.readFileSync(confPath, 'utf8'));
conf.version = VER.split('.').length === 2 ? VER + '.0' : VER;
if (SHARE) { const d = `releases/v${VER}/compartir`; fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(`${d}/BotonesSuscripcion-v${VER}-compartir.html`, out);
  fs.writeFileSync('app/resources/index.html', out.replace('<script id="core">', () => '<script src="/js/neutralino.js"></script>' + String.fromCharCode(10) + '<script id="core">'));
  Object.assign(conf, { applicationId: 'com.chokystudio.compartir', port: 52734 }); conf.modes.window.title = 'Choky Studio v' + VER + ' (edición para compartir)';
  fs.writeFileSync(confPath, JSON.stringify(conf, null, 2)); console.log(`OK v${VER} (para compartir): ${d}/BotonesSuscripcion-v${VER}-compartir.html (${out.length} bytes), app/resources/index.html`); process.exit(0); }
Object.assign(conf, { applicationId: 'com.choky.botones', port: 52733 });
if (fs.existsSync(`releases/v${VER}/BotonesSuscripcion-v${VER}.exe`) && !process.argv.includes('--forzar')) {
  console.error(`build: releases/v${VER}/ ya está publicada (tiene su .exe). Sube la versión en package.json antes de compilar.`); process.exit(1); }
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/BotonesSuscripcion.html', out);
const exeHtml = out.replace('<script id="core">', () => '<script src="/js/neutralino.js"></script>\n<script id="core">');
fs.writeFileSync('app/resources/index.html', exeHtml);
// window title + version of the .exe
conf.modes.window.title = 'Choky Studio — Botones y plantillas v' + VER;
fs.writeFileSync(confPath, JSON.stringify(conf, null, 2));
const rel = `releases/v${VER}`;
fs.mkdirSync(rel, { recursive: true });
fs.writeFileSync(`${rel}/BotonesSuscripcion-v${VER}.html`, out);
// guía y acciones de Streamer.bot junto al programa
for (const d of ['dist/streamerbot', `${rel}/streamerbot`]) { fs.mkdirSync(d, { recursive: true }); for (const f of fs.readdirSync('streamerbot')) fs.copyFileSync('streamerbot/' + f, d + '/' + f); }
// v4.3: guías del directo junto al programa
for (const f of ['GUIA_STREAM.md', 'STREAMERBOT_INVENTARIO.md', 'ESTADO_OBS.md', 'RESUMEN_PARA_CLAUDE.md', 'GUIA_CARTELES.md', 'GUIA_STINGERS.md', 'GUIA_MASCOTA_REACTIVA.md', 'GUIA_EFECTOS.md']) if (fs.existsSync(f)) for (const d of ['dist', rel]) fs.copyFileSync(f, d + '/' + f);
// v4.4: script de After Effects (Carteles → .mogrt) y ffmpeg LGPL (ProRes 4444 / WebM con alfa) junto al programa
for (const d of ['dist/after-effects', `${rel}/after-effects`]) { fs.mkdirSync(d, { recursive: true }); fs.copyFileSync('after-effects/ChokyCarteles.jsx', d + '/ChokyCarteles.jsx'); }
for (const d of ['dist/restaurar', `${rel}/restaurar`]) { fs.mkdirSync(d, { recursive: true }); for (const f of ['RESTAURAR_TODO.md', 'RESTAURAR.bat']) fs.copyFileSync('restaurar/' + f, d + '/' + f); }   // v4.5: guía y .bat para reinstalar Windows (copias en D:/ChokyStream)
if (fs.existsSync('vendor-bin/ffmpeg/ffmpeg.exe')) for (const d of ['dist/ffmpeg', `${rel}/ffmpeg`]) { fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync('vendor-bin/ffmpeg')) { const src = 'vendor-bin/ffmpeg/' + f, dst = d + '/' + f; if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) fs.copyFileSync(src, dst); } }
console.log(`OK v${VER}: dist/BotonesSuscripcion.html (${out.length} bytes), ${rel}/BotonesSuscripcion-v${VER}.html, app/resources/index.html`);
