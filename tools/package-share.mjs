// v4.7: EDICIÓN PARA COMPARTIR → D:\ChokyStream\Compartir\ChokyStudio-v<versión>.zip (npm run share)
// Lleva: el .exe (sin datos personales: lo compila «node build.mjs --share»), ffmpeg con su licencia LGPL, las licencias de las
// fuentes (las fuentes van dentro del .exe), las acciones .cs de Streamer.bot, las guías y un LEEME.txt.
// NO lleva: Mi perfil, fotos de la perrita, presets/listas/escenas/temas guardados, copias de seguridad, reference/, test-out/,
// versions/, .git ni contraseñas. Después comprueba el .zip: lo descomprime en una carpeta temporal, busca datos personales
// dentro de TODO (también dentro del .exe), abre el programa unos segundos y dice cuánto pesa.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync, spawn } from 'child_process';
import { shareText, SHARE_FORBIDDEN } from './share-subs.mjs';
const VER = JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion, NAME = `ChokyStudio-v${VER}`;
const exe = 'app/dist/BotonesSuscripcion/BotonesSuscripcion-win_x64.exe';
const res = fs.readFileSync('app/resources/index.html', 'utf8');
if (!/edición para compartir/.test(fs.readFileSync('app/neutralino.config.json', 'utf8')) || SHARE_FORBIDDEN.test(res)) throw new Error('package-share: app/ no tiene la edición para compartir (usa npm run share)');
SHARE_FORBIDDEN.lastIndex = 0;
const REL = `releases/v${VER}/compartir`, DIR = path.join(REL, NAME); fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
const cp = (a, b) => { fs.mkdirSync(path.dirname(path.join(DIR, b)), { recursive: true }); fs.copyFileSync(a, path.join(DIR, b)); };
const cpText = (a, b) => { fs.mkdirSync(path.dirname(path.join(DIR, b)), { recursive: true }); fs.writeFileSync(path.join(DIR, b), shareText(fs.readFileSync(a, 'utf8'))); };
cp(exe, 'BotonesSuscripcion.exe');
for (const f of fs.readdirSync('vendor-bin/ffmpeg')) cp('vendor-bin/ffmpeg/' + f, 'ffmpeg/' + f);
cpText('vendor/fonts/LICENSES.txt', 'fuentes/LICENCIAS_FUENTES.txt');
cpText('vendor/three-LICENSE.txt', 'licencias/three.js_LICENSE.txt');   /* v4.9: three.js (MIT), va dentro del .exe */
for (const f of fs.readdirSync('streamerbot')) cpText('streamerbot/' + f, 'streamerbot/' + f);
for (const f of ['GUIA_STREAM.md', 'GUIA_CARTELES.md', 'GUIA_STINGERS.md', 'GUIA_MASCOTA_REACTIVA.md', 'GUIA_EFECTOS.md']) cpText(f, f);
fs.writeFileSync(path.join(DIR, 'LEEME.txt'), `CHOKY STUDIO v${VER} — edición para compartir
=========================================

Qué es
------
Un programa para crear los gráficos de tu directo y de tus videos: botones de suscripción, QR, redes,
alertas, saludos del chat, rótulos, carteles, intros, pantallas de «Empezamos pronto», stingers, escenas
completas para OBS, contadores y más. Todo se exporta como video (MOV con transparencia, ProRes, WebM, MP4),
imagen (PNG, SVG) o como página .html para OBS (Fuente de Navegador).

Cómo se abre
------------
1. Descomprime TODO el .zip en una carpeta (por ejemplo en Documentos). No lo abras desde dentro del .zip.
2. Doble clic en BotonesSuscripcion.exe. No hace falta instalar nada.
   - Deja la carpeta «ffmpeg» junto al .exe: se usa para exportar ProRes y WebM con transparencia.
   - Funciona en Windows 10 y 11 (usa el WebView2 de Microsoft, que ya viene con Windows).

Si Windows dice «Windows protegió tu PC»
----------------------------------------
Sale porque el programa no está firmado (es casero, no es un virus). Pulsa «Más información» y después
«Ejecutar de todas formas». Solo pasa la primera vez.

Para empezar
------------
- Ajustes → Mi perfil: pon tu nombre, tus redes y tus colores (empieza con datos de ejemplo: «TuCanal», @tucanal).
- Puedes subir tu propia mascota (PNG transparente) en Ajustes → Mi perfil.
- Para las alertas y el chat en directo: streamerbot/LEEME_Streamerbot.md y GUIA_STREAM.md.
- Carteles y stingers: GUIA_CARTELES.md y GUIA_STINGERS.md.

Tus cosas se guardan en esta carpeta (junto al .exe) y en el propio programa: si lo cambias de carpeta, usa
Ajustes → «Copia de seguridad» para llevarte tus presets.

Licencias: ffmpeg (LGPL, ver ffmpeg/LICENSE.txt) y las fuentes (SIL OFL / Apache, ver fuentes/).

¿Algo falla o tienes una idea? Mándale tus comentarios a Choky. ¡Gracias por probarlo!
`.replace(/\n/g, '\r\n'));
// .zip en D:\ChokyStream\Compartir
const ZDIR = 'D:/ChokyStream/Compartir', ZIP = path.join(ZDIR, NAME + '.zip'); fs.mkdirSync(ZDIR, { recursive: true }); fs.rmSync(ZIP, { force: true });
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${path.resolve(DIR)}' -DestinationPath '${path.resolve(ZIP)}' -CompressionLevel Optimal`], { stdio: 'inherit' });
// ---- comprobación ----
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'chokyshare-')); const fails = [];
execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Path '${path.resolve(ZIP)}' -DestinationPath '${T}'`]);
const root = path.join(T, NAME), walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(root).map(f => path.relative(root, f).replace(/\\/g, '/')); console.log('Archivos:', files.join(', '));
for (const need of ['BotonesSuscripcion.exe', 'ffmpeg/ffmpeg.exe', 'ffmpeg/LICENSE.txt', 'fuentes/LICENCIAS_FUENTES.txt', 'LEEME.txt', 'GUIA_STREAM.md', 'GUIA_CARTELES.md', 'GUIA_STINGERS.md', 'GUIA_MASCOTA_REACTIVA.md', 'streamerbot/LEEME_Streamerbot.md']) if (!files.includes(need)) fails.push('falta ' + need);
if (!files.some(f => /^streamerbot\/.*\.cs$/.test(f))) fails.push('faltan las acciones .cs');
for (const bad of ['reference/', 'test-out/', 'versions/', '.git/', 'assets/', '.storage/', 'backup', '.json']) if (files.some(f => f.toLowerCase().includes(bad))) fails.push('no debería ir: ' + bad);
// datos personales: en los textos y DENTRO del .exe (los recursos van incrustados, sin comprimir)
const exeBuf = fs.readFileSync(path.join(root, 'BotonesSuscripcion.exe'));
if (!exeBuf.includes('edición para compartir') && !exeBuf.includes(Buffer.from('edici\u00f3n para compartir', 'utf8'))) fails.push('no se encuentra la página dentro del .exe (no se pudo comprobar)');
for (const f of files.filter(f => !f.startsWith('ffmpeg/'))) { const b = fs.readFileSync(path.join(root, f)), s = b.toString('latin1') + b.toString('utf8'); const m = s.match(SHARE_FORBIDDEN); SHARE_FORBIDDEN.lastIndex = 0;
  if (m) fails.push(`${f}: datos personales (${[...new Set(m)].join(', ')})`); }
if (exeBuf.includes(Buffer.from(fs.readFileSync('assets/mascota/perrita_pata.png').toString('base64').slice(200, 260)))) fails.push('la foto de la perrita está dentro del .exe');
// abrir el programa unos segundos (sin datos: carpeta nueva) y cerrarlo
const ok = await new Promise(r => { const p = spawn(path.join(root, 'BotonesSuscripcion.exe'), [], { cwd: root, detached: false, stdio: 'ignore' }); let died = false;
  p.on('exit', c => { died = true; r('se cerró solo (código ' + c + ')'); }); p.on('error', e => r('no arranca: ' + e.message));
  setTimeout(() => { if (!died) { try { execFileSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} r(true); } }, 8000); });
if (ok !== true) fails.push('el programa ' + ok);
const leftovers = walk(root).map(f => path.relative(root, f).replace(/\\/g, '/')).filter(f => !files.includes(f));
console.log('Al abrirlo creó:', leftovers.join(', ') || '(nada)');
try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) {}
const mb = (fs.statSync(ZIP).size / 1048576).toFixed(1);
console.log(fails.length ? 'FALLOS:\n - ' + fails.join('\n - ') : `OK ${ZIP} (${mb} MB): abre sin datos personales`);
process.exit(fails.length ? 1 : 0);
