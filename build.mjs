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
if (out.includes('/*@vendor')) throw new Error('build: vendor file not inlined');
if (!out.includes('<style id="fonts">') || out.includes('cdn.jsdelivr.net/npm/mp4-muxer')) throw new Error('build: could not inline fonts or mp4-muxer');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/BotonesSuscripcion.html', out);
const exeHtml = out.replace('<script id="core">', () => '<script src="/js/neutralino.js"></script>\n<script id="core">');
fs.writeFileSync('app/resources/index.html', exeHtml);
// window title + version of the .exe
const confPath = 'app/neutralino.config.json', conf = JSON.parse(fs.readFileSync(confPath, 'utf8'));
conf.version = VER.split('.').length === 2 ? VER + '.0' : VER; conf.modes.window.title = 'Choky Studio — Botones y plantillas v' + VER;
fs.writeFileSync(confPath, JSON.stringify(conf, null, 2));
const rel = `releases/v${VER}`;
fs.mkdirSync(rel, { recursive: true });
fs.writeFileSync(`${rel}/BotonesSuscripcion-v${VER}.html`, out);
// guía y acciones de Streamer.bot junto al programa
for (const d of ['dist/streamerbot', `${rel}/streamerbot`]) { fs.mkdirSync(d, { recursive: true }); for (const f of fs.readdirSync('streamerbot')) fs.copyFileSync('streamerbot/' + f, d + '/' + f); }
// v4.3: guías del directo junto al programa
for (const f of ['GUIA_STREAM.md', 'STREAMERBOT_INVENTARIO.md', 'ESTADO_OBS.md', 'RESUMEN_PARA_CLAUDE.md']) if (fs.existsSync(f)) for (const d of ['dist', rel]) fs.copyFileSync(f, d + '/' + f);
console.log(`OK v${VER}: dist/BotonesSuscripcion.html (${out.length} bytes), ${rel}/BotonesSuscripcion-v${VER}.html, app/resources/index.html`);
