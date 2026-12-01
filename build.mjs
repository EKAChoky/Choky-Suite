// Builds the single-file app (fonts + mp4-muxer inlined, works offline)
// and copies it into the Neutralino app for the .exe.
import fs from 'fs';
const src = fs.readFileSync('src/index.html', 'utf8');
const fonts = fs.readFileSync('vendor/fonts.css', 'utf8');
const muxer = fs.readFileSync('vendor/mp4-muxer.js', 'utf8').replace(/<\/script/g, '<\\/script');
let out = src.replace(/<link rel="preconnect"[^>]*>\n<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, () => '<style id="fonts">\n' + fonts + '</style>');
out = out.replace('<script src="https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.js"></script>', () => '<script>\n' + muxer + '\n</script>');
if (!out.includes('<style id="fonts">') || out.includes('cdn.jsdelivr.net/npm/mp4-muxer')) throw new Error('build: could not inline fonts or mp4-muxer');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/BotonesSuscripcion.html', out);
const exeHtml = out.replace('<script id="core">', () => '<script src="/js/neutralino.js"></script>\n<script id="core">');
fs.writeFileSync('app/resources/index.html', exeHtml);
console.log('OK dist/BotonesSuscripcion.html', out.length, 'bytes; app/resources/index.html updated');
