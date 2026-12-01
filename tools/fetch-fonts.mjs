// Descarga (una sola vez) las fuentes del Contador desde Google Fonts y las guarda en vendor/fonts/<Familia>.css
// como @font-face con woff2 en base64 (solo el subconjunto "latin", que incluye á é í ó ú ñ ¡ ¿ €…). Todas son SIL OFL / Apache 2.0.
// Uso: node tools/fetch-fonts.mjs
import fs from 'fs';
const FAMILIES = ['Bebas Neue', 'Anton', 'Oswald', 'Teko', 'Big Shoulders Display', 'Orbitron', 'Russo One', 'Audiowide', 'Rajdhani', 'Bungee', 'Black Ops One',
  'Luckiest Guy', 'Bangers', 'Titan One', 'Lilita One', 'Archivo Black', 'Rubik Mono One', 'Righteous', 'Permanent Marker', 'Monoton', 'Press Start 2P', 'Silkscreen',
  'VT323', 'Share Tech Mono', 'Roboto Mono', 'Montserrat', 'Poppins', 'Barlow Condensed', 'Barlow'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
fs.mkdirSync('vendor/fonts', { recursive: true });
const report = [];
for (const fam of FAMILIES) {
  const blocks = [];
  for (const w of [400, 500, 600, 700, 800, 900]) {
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam).replace(/%20/g, '+')}:wght@${w}&display=swap`;
    const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (!r.ok) continue;
    const css = await r.text();
    // nos quedamos con el bloque /* latin */
    const m = css.match(/\/\* latin \*\/\s*(@font-face\s*\{[^}]*\})/); if (!m) continue;
    const face = m[1], src = /url\((https:[^)]+\.woff2)\)/.exec(face); if (!src) continue;
    const bin = Buffer.from(await (await fetch(src[1])).arrayBuffer());
    blocks.push(face.replace(/src:[^;]+;/, `src: url(data:font/woff2;base64,${bin.toString('base64')}) format('woff2');`));
  }
  if (!blocks.length) { report.push(`${fam}: SIN DESCARGAR`); continue; }
  fs.writeFileSync(`vendor/fonts/${fam.replace(/\s+/g, '')}.css`, `/*@font ${fam}*/\n` + blocks.join('\n') + `\n/*@end*/\n`);
  report.push(`${fam}: ${blocks.length} grosor(es), ${(fs.statSync(`vendor/fonts/${fam.replace(/\s+/g, '')}.css`).size / 1024).toFixed(0)} KB`);
}
fs.writeFileSync('vendor/fonts/LICENSES.txt', 'Fuentes de Google Fonts (subconjunto latin), todas con licencia libre para incrustar:\n' +
  'SIL Open Font License 1.1 (https://openfontlicense.org): ' + FAMILIES.filter(f => f !== 'Roboto Mono').join(', ') + '.\n' +
  'Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0): Roboto Mono.\nCada fuente pertenece a sus autores; ver https://fonts.google.com para los créditos.\n');
console.log(report.join('\n'));
