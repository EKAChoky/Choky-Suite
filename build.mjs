// Builds the single-file app (fonts + mp4-muxer inlined, works offline),
// writes Neutralino resources per target and keeps the existing web releases.
import { generateIcons } from './tools/icons.mjs';
import fs from 'fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Script } from 'node:vm';
import { assemble } from './tools/assemble.mjs';
import { SHARE_FORBIDDEN, shareText } from './tools/share-subs.mjs';

export const TARGETS = Object.freeze(['arch', 'fedora', 'windows']);

export function appVersion() {
  const { appVersion: version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (!/^\d+\.\d+(\.\d+)?$/.test(version || '')) throw new Error('build: package.json needs "appVersion": "X.Y" or "X.Y.Z"');
  return version;
}

function compile(version, sanitize) {
  const src = assemble().replaceAll('__VERSION__', version).replace('/*@streamActions*/{}', () =>
    JSON.stringify(Object.fromEntries(['shoutout','retos','subathon'].map(name=>[name,
      fs.readFileSync('streamerbot/choky_'+name+'.cs','utf8').replace(/^ *\/\/.*$/gm,'').trim()
    ]))).replaceAll('<','\\u003c'));
  const fonts = fs.readFileSync('vendor/fonts.css', 'utf8');
  const muxer = fs.readFileSync('vendor/mp4-muxer.js', 'utf8').replace(/<\/script/g, '<\\/script');
  let out = src.replace(/<link rel="preconnect"[^>]*>\n<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, () => '<style id="fonts">\n' + fonts + '</style>');
  out = out.replace('<script src="https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.js"></script>', () => '<script>\n' + muxer + '\n</script>');
  out = out.replace(/\/\*@vendor ([\w.-]+)\*\//g, (_, f) => fs.readFileSync('vendor/' + f, 'utf8').replace(/<\/script/g, '<\\/script'));
  out = out.replace('/*@vendorfonts*/', () => fs.readdirSync('vendor/fonts').filter(f => f.endsWith('.css')).map(f => fs.readFileSync('vendor/fonts/' + f, 'utf8')).join(''));
  const b64 = f => 'data:image/png;base64,' + fs.readFileSync('assets/mascota/' + f).toString('base64');
  const mascot = !sanitize && fs.existsSync('assets/mascota/mascota.json') ? JSON.stringify({ body: b64('perrita_cuerpo.png'), paw: b64('perrita_pata.png'), master: b64('perrita_master.png'), piv: JSON.parse(fs.readFileSync('assets/mascota/mascota.json', 'utf8')).piv }) : 'null';
  if (!out.includes('/*@mascota*/null')) throw new Error('build: falta el hueco de la mascota');
  out = out.replace('/*@mascota*/null', () => mascot);
  if (out.includes('/*@vendor')) throw new Error('build: vendor file not inlined');
  if (!out.includes('<style id="fonts">') || out.includes('cdn.jsdelivr.net/npm/mp4-muxer')) throw new Error('build: could not inline fonts or mp4-muxer');
  if (sanitize) {
    out = shareText(out);
    if (out.search(SHARE_FORBIDDEN) !== -1) throw new Error('build: quedan datos personales en el HTML de distribución');
  }
  return applyCsp(out);
}

function applyCsp(out) {
  // El navegador normaliza los saltos de línea antes de calcular los hashes.
  out = out.replace(/\r\n?/g, '\n');
  const hashes = { script: new Set(), style: new Set() };
  let scriptCount = 0;
  // Cada bloque se consume entero para ignorar las etiquetas dentro de cadenas JS.
  for (const [, tag, attrs, source] of out.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi)) {
    if (tag.toLowerCase() === 'script') {
      if (/\s+src\s*=/i.test(attrs)) throw new Error('build: script externo sin integrar');
      scriptCount++;
      try { new Script(source); }
      catch (e) {
        const line = (e.stack || '').split('\n')[1] || '';
        throw new Error(`build: el <script> nº ${scriptCount} no compila: ${e.message} ${line.slice(0, 200)}`);
      }
    }
    hashes[tag.toLowerCase()].add(`'sha256-${createHash('sha256').update(source).digest('base64')}'`);
  }
  const csp = [
    "default-src 'self'",
    ["script-src 'self'", ...hashes.script].join(' '),
    "script-src-attr 'none'",
    "style-src 'self'",
    ["style-src-elem 'self'", ...hashes.style].join(' '),
    // Los atributos style de la interfaz incluyen colores y tamaños generados en ejecución.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob:",
    "font-src 'self' data:",
    // OBS y Streamer.bot permiten configurar el host. El servidor de enlaces usa IPv4 local.
    "connect-src 'self' data: blob: ws: wss: http://127.0.0.1:*",
    "frame-src 'self' blob: data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  const cspSlot = 'content="__CONTENT_SECURITY_POLICY__"';
  if (!out.includes(cspSlot)) throw new Error('build: falta el hueco de la CSP');
  return out.replace(cspSlot, () => `content="${csp}"`);
}

function writeNative(directory, html, version, { target, share = false, beta } = {}) {
  const config = JSON.parse(fs.readFileSync('app/neutralino.config.json', 'utf8'));
  if ((!target || target === 'windows') && (!html.includes('<script id="resource-monitor">') ||
      !html.includes('function initResourceMonitor()') ||
      !['os.spawnProcess', 'os.updateSpawnedProcess'].every(api => config.nativeAllowList.includes(api)))) {
    throw new Error('build: falta el monitor de recursos de Windows o sus permisos nativos');
  }
  config.version = version.split('.').length === 2 ? version + '.0' : version;
  config.modes.window.title = share ? `Choky Studio v${version} (edición para compartir)` : `Choky Studio — Botones y plantillas v${version}`;
  if (share) Object.assign(config, { applicationId: 'com.chokystudio.compartir', port: 52734 });
  if (target) {
    config.dataLocation = target === 'windows' ? 'app' : 'system';
    config.storageLocation = config.dataLocation;
  }
  if (beta) {
    if (target || share) throw new Error('Beta requires a standalone build');
    Object.assign(config, {
      applicationId: 'com.chokystudio.beta', port: 52735,
      dataLocation: 'app', storageLocation: 'app'
    });
    config.modes.window.title = 'Choky Studio BETA v' + version + ' - ' + beta;
    config.modes.window.globalVariables = { NATIVE_EXPORT_DOWNLOADS: true, CHOKY_REVISION: beta };
    if (/^[a-f0-9]{12}$/.test(beta)) {
      config.modes.window.globalVariables.CHOKY_UPDATE_SEQUENCE =
        Number(execFileSync('git', ['show', '-s', '--format=%ct', beta], { encoding: 'utf8' }).trim());
    }
  }
  const json = JSON.stringify(config, null, 2) + '\n';
  if ((target || share) && json.search(SHARE_FORBIDDEN) !== -1) throw new Error('build: quedan datos personales en la configuración de distribución');

  for (const resource of ['icons/appIcon.png', 'js/neutralino.js']) {
    const dest = join(directory, 'resources', resource);
    fs.mkdirSync(dirname(dest), { recursive: true });
    const source = beta && resource === 'icons/appIcon.png' ? 'icons/appIconBeta.png' : resource;
    fs.copyFileSync(join('app/resources', source), dest);
  }
  const native = html.replace('<script id="native-startup">', '<script src="/js/neutralino.js"></script>\n<script id="native-startup">');
  fs.writeFileSync(join(directory, 'resources/index.html'), native);
  fs.writeFileSync(join(directory, 'neutralino.config.json'), json);
  return config;
}

export function buildNative(directory, { target, share = false, beta } = {}) {
  generateIcons();
  const version = appVersion();
  const html = compile(version, Boolean(target) || share);
  const config = writeNative(directory, html, version, { target, share, beta });
  if (share) writeShareHtml(html, version);
  return { version, config };
}

function writeShareHtml(html, version) {
  const dir = `releases/v${version}/compartir`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/BotonesSuscripcion-v${version}-compartir.html`, html);
}

function buildWeb() {
  const VER = appVersion();
  const share = process.argv.includes('--share');
  const out = compile(VER, share);
  // v4.4: «node build.mjs --solo RUTA» escribe solo ese .html (para probar mientras otras pruebas usan dist/)
  const soloI = process.argv.indexOf('--solo'); if (soloI > 0) { fs.writeFileSync(process.argv[soloI + 1], out); console.log('OK (solo) ' + process.argv[soloI + 1]); return; }
  generateIcons();
  if (share) {
    writeShareHtml(out, VER);
    writeNative(join('dist', 'compartir'), out, VER, { share });
    console.log(`OK v${VER} (para compartir): releases/v${VER}/compartir, dist/compartir`);
    return;
  }
  // v4.5.1: NUNCA se pisa una versión ya publicada. Si releases/v<versión>/ ya tiene su .exe, primero hay que subir el número
  // en package.json (appVersion). «--forzar» solo si de verdad se quiere rehacer (no se usa en el flujo normal).
  if (fs.existsSync(`releases/v${VER}/BotonesSuscripcion-v${VER}.exe`) && !process.argv.includes('--forzar')) {
    console.error(`build: releases/v${VER}/ ya está publicada (tiene su .exe). Sube la versión en package.json antes de compilar.`); process.exit(1); }
  const targetHtml = compile(VER, true);
  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync('dist/BotonesSuscripcion.html', out);
  for (const target of TARGETS) {
    const directory = join('dist', target);
    fs.rmSync(directory, { recursive: true, force: true });
    writeNative(directory, targetHtml, VER, { target });
  }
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
  console.log(`OK v${VER}: dist/BotonesSuscripcion.html (${out.length} bytes), ${rel}/BotonesSuscripcion-v${VER}.html, dist/{arch,fedora,windows}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildWeb();
