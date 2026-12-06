// EDICIÓN PARA COMPARTIR (npm run share -- --out <carpeta>).
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs, promisify } from 'node:util';
import { appVersion } from '../build.mjs';
import { withNativeExe } from './package-exe.mjs';
import { shareText, SHARE_FORBIDDEN, SHARE_FORBIDDEN_BINARY } from './share-subs.mjs';
import { listFiles, writeZip } from './zip.mjs';

const exec = promisify(execFile);
const ffmpegDir = 'vendor-bin/ffmpeg';

function stage(dir, exe, version) {
  const copy = (source, name, text = false) => {
    if (!fs.lstatSync(source).isFile()) throw new Error(`archivo de entrada no válido: ${source}`);
    const dest = path.join(dir, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (text) fs.writeFileSync(dest, shareText(fs.readFileSync(source, 'utf8')));
    else fs.copyFileSync(source, dest);
  };
  copy(exe, 'BotonesSuscripcion.exe');
  for (const file of fs.readdirSync(ffmpegDir)) copy(`${ffmpegDir}/${file}`, `ffmpeg/${file}`);
  copy('vendor/fonts/LICENSES.txt', 'fuentes/LICENCIAS_FUENTES.txt', true);
  copy('vendor/three-LICENSE.txt', 'licencias/three.js_LICENSE.txt', true);
  for (const file of fs.readdirSync('streamerbot')) copy(`streamerbot/${file}`, `streamerbot/${file}`, true);
  for (const file of ['GUIA_STREAM.md', 'GUIA_CARTELES.md', 'GUIA_STINGERS.md', 'GUIA_MASCOTA_REACTIVA.md', 'GUIA_EFECTOS.md']) copy(file, file, true);
  fs.writeFileSync(path.join(dir, 'LEEME.txt'), `CHOKY STUDIO v${version} — edición para compartir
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
}

function verify(dir, files) {
  const fails = [];
  for (const name of ['ffmpeg/ffmpeg.exe', 'ffmpeg/LICENSE.txt', 'streamerbot/LEEME_Streamerbot.md']) {
    if (!files.includes(name)) fails.push(`falta ${name}`);
  }
  if (!files.some(name => /^streamerbot\/.*\.cs$/.test(name))) fails.push('faltan las acciones .cs');
  const excluded = /(?:reference\/|test-out\/|versions\/|\.git\/|assets\/|\.storage\/|backup|\.json)/i;
  const textFile = /\.(?:md|txt|html|js|json|cs)$/i;
  for (const name of files) {
    if (excluded.test(name) || name.search(SHARE_FORBIDDEN) !== -1) {
      fails.push('nombre de archivo no permitido en el ZIP');
      continue;
    }
    if (name === 'BotonesSuscripcion.exe') continue;
    const data = fs.readFileSync(path.join(dir, name), 'utf8');
    const forbidden = textFile.test(name) ? SHARE_FORBIDDEN : SHARE_FORBIDDEN_BINARY;
    if (forbidden.test(data)) fails.push(`datos personales en ${name}`);
  }

  const exe = fs.readFileSync(path.join(dir, 'BotonesSuscripcion.exe'));
  if (!exe.includes('edición para compartir')) fails.push('no se encuentra la edición para compartir dentro del .exe');
  if (SHARE_FORBIDDEN_BINARY.test(exe.toString('utf8'))) fails.push('datos personales en BotonesSuscripcion.exe');
  const photo = 'assets/mascota/perrita_pata.png';
  if (fs.existsSync(photo) && exe.includes(fs.readFileSync(photo).toString('base64').slice(200, 260))) {
    fails.push('la foto de la perrita está dentro del .exe');
  }
  if (fails.length) throw new Error(fails.join('\n - '));
}

async function smokeWindows(dir) {
  const child = spawn(path.join(dir, 'BotonesSuscripcion.exe'), [], { cwd: dir, stdio: 'ignore' });
  const closed = once(child, 'close');
  const timer = new AbortController();
  try {
    const exit = await Promise.race([closed, delay(8000, undefined, { signal: timer.signal })]);
    if (exit) throw new Error(`el programa se cerró solo (código ${exit[0]})`);
    try {
      const systemRoot = process.env.SystemRoot;
      if (!systemRoot || !path.isAbsolute(systemRoot)) throw new Error('SystemRoot debe indicar la ruta absoluta de Windows');
      const taskkill = path.join(systemRoot, 'System32', 'taskkill.exe');
      await exec(taskkill, ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
    } finally {
      child.kill();
      await closed;
    }
  } finally {
    timer.abort();
  }
}

async function packageShare(exe, out) {
  const version = appVersion();
  const name = `ChokyStudio-v${version}`;
  fs.mkdirSync(out, { recursive: true });
  const temp = fs.mkdtempSync(path.join(out, '.chokyshare-'));
  try {
    const dir = path.join(temp, name);
    stage(dir, exe, version);
    const files = listFiles(dir);
    verify(dir, files);
    const zip = name + '.zip';
    writeZip(path.join(temp, zip), dir, { prefix: `${name}/`, files });
    if (process.platform === 'win32') await smokeWindows(dir);
    const output = path.join(out, zip);
    fs.renameSync(path.join(temp, zip), output);
    const mb = (fs.statSync(output).size / 1048576).toFixed(1);
    console.log(`OK ${output} (${mb} MB)`);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

try {
  const { values } = parseArgs({ options: { out: { type: 'string' }, build: { type: 'boolean' } } });
  const out = path.resolve(values.out ?? (process.env.CHOKY_SHARE_OUT || 'dist/compartir'));
  for (const file of ['ffmpeg.exe', 'LICENSE.txt']) {
    const source = path.join(ffmpegDir, file);
    if (!fs.lstatSync(source, { throwIfNoEntry: false })?.isFile()) throw new Error(`falta ${source}; prepara FFmpeg para Windows y su licencia antes de empaquetar`);
  }
  if (values.build) await withNativeExe({ share: true }, exe => packageShare(exe, out));
  else await packageShare('app/dist/BotonesSuscripcion/BotonesSuscripcion-win_x64.exe', out);
} catch (error) {
  fs.writeSync(2, `package-share: ${error.message}\n`);
  process.exitCode = 1;
}
