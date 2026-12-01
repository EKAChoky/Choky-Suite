// Joins src/ back into one html: lines "//@include path" and "/*@include path*/" are replaced by that file
// (paths relative to src/, includes can be nested). Used by build.mjs and the unit tests.
import fs from 'fs';
import path from 'path';
const SRC = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', 'src');
export function assemble(file = 'index.html', seen = []) {
  if (seen.includes(file)) throw new Error('assemble: include loop at ' + file);
  const txt = fs.readFileSync(path.join(SRC, file), 'utf8').replace(/\r\n/g, '\n');
  return txt.replace(/^[ \t]*(?:\/\/@include[ \t]+(\S+)|\/\*@include[ \t]+(\S+?)\*\/)[ \t]*\n/gm, (_, a, b) => {
    const inc = a || b, p = path.join(SRC, inc);
    if (!fs.existsSync(p)) throw new Error('assemble: missing ' + inc);
    return assemble(inc, [...seen, file]);
  });
}
// The text of <script id="core"> (shared engine; also embedded in OBS/alert html files)
export const coreOf = html => html.split('<script id="core">')[1].split('</script>')[0];
