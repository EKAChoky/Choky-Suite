// Exporta con ffmpeg simulado y comprueba que el shell recibe las rutas literalmente.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checker, openPC, requireChrome } from './kit-helpers.mjs';
import { skip } from './proc.mjs';

if (process.platform !== 'linux') skip('La prueba usa el shell de Linux.');
requireChrome();
process.env.CHOKY_NL_OS = 'Linux';

const C = checker();
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'choky-plataforma-'));
const output = path.join(work, "a b'$(touch PWN)");
const target = path.join(output, 'video.mov');
let browser;
try {
  const ffDir = path.join(output, 'ffmpeg');
  fs.mkdirSync(ffDir, { recursive: true });
  fs.writeFileSync(path.join(ffDir, 'ffmpeg'), String.raw`#!/bin/sh
set -eu
prev=
for arg do
  case "$arg" in
    -version) printf '%s\n' 'ffmpeg version de-prueba'; exit ;;
    -encoders) printf '%s\n' 'prores_ks'; exit ;;
  esac
  if [ "$prev" = '-i' ]; then input=$arg; fi
  prev=$arg
done
dir=$(dirname -- "$input")
test "$dir" = "$(dirname -- "$prev")"
test "$(stat -c %a -- "$dir")" = 700
basename -- "$dir" >> ffmpeg-temporales.txt
cp -- "$input" "$prev"
if grep -q 'fallo' "$input"; then exit 1; fi
`, { mode: 0o700 });

  const { b2, pg } = await openPC(path.join(work, 'pc'), 'Linux', C);
  browser = b2;
  await pg.exposeFunction('__removeNonRecursive', p => {
    if (fs.lstatSync(p).isDirectory()) fs.rmdirSync(p);
    else fs.unlinkSync(p);
  });
  const result = await pg.evaluate(async (output, target, cwd) => {
    window.NL_PATH = output;
    const os = Neutralino.os;
    const getPath = os.getPath;
    const execCommand = os.execCommand;
    os.getPath = n => n === 'temp' ? output : getPath(n);
    os.showSaveDialog = async () => target;
    os.execCommand = (cmd, opts) => execCommand(cmd, { ...opts, cwd });
    Neutralino.filesystem.remove = p => window.__removeNonRecursive(p);
    __q.resetFF();

    // Usa el guardado real de la app sin renderizar vídeo para el binario simulado.
    await __exp.run('video.mov', async name => {
      await __exp.deliver(name, await __q.ffConvert(new Blob(['MOV de prueba']), 'prores'));
    });
    const title = document.getElementById('mTitle').textContent;
    const msg = document.getElementById('mMsg').textContent;
    let failure;
    try { await __q.ffConvert(new Blob(['fallo']), 'prores'); }
    catch (error) { failure = error.message; }

    const originalRender = __exp.renderVideo;
    __exp.renderVideo = async () => {
      const file = await __q.ffConvert(new Blob(['exportación cancelada']), 'prores');
      document.getElementById('mCancel').click();
      return file;
    };
    const cancellations = [];
    try {
      for (const kit of [__kit.stingers, __kit.intros]) {
        document.getElementById('mClose').click();
        kit.o.extra[0].run(kit);
        while (document.getElementById('mTitle').textContent === 'Exportando…') {
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        cancellations.push(document.getElementById('modal').hidden ? null : document.getElementById('mTitle').textContent);
      }
    } finally {
      __exp.renderVideo = originalRender;
    }
    return { title, msg, failure, cancellations, ff: await __q.ffFind() };
  }, output, target, work);

  C.check(result.ff?.path === path.join(ffDir, 'ffmpeg'), 'Linux detecta el ffmpeg incluido sin extensión');
  C.check(result.title === 'Guardado ✓' && fs.existsSync(target) && fs.readFileSync(target, 'utf8') === 'MOV de prueba',
    `La exportación conserva la ruta literal y el contenido (${result.title} · ${result.msg})`);
  const tempLog = path.join(work, 'ffmpeg-temporales.txt');
  const tempNames = fs.existsSync(tempLog) ? fs.readFileSync(tempLog, 'utf8').trim().split('\n') : [];
  C.check(tempNames.length === 4 && new Set(tempNames).size === 4 && tempNames.every(name => /^choky-ffmpeg-[\w-]+$/.test(name)),
    'FFmpeg usa un directorio privado (0700) y distinto en cada conversión');
  C.check(/ffmpeg no pudo convertir/.test(result.failure) && tempNames.slice(0, 2).every(name => !fs.existsSync(path.join(output, name))),
    'Se eliminan los temporales tras guardar y tras un fallo con salida parcial');
  C.check(result.cancellations.every(title => title === 'Cancelado') && fs.readdirSync(output).sort().join(',') === 'ffmpeg,video.mov',
    'Track Matte y Escenas eliminan los temporales si se cancela al terminar el render');
  C.check(!fs.existsSync(path.join(work, 'PWN')), 'El shell no evaluó la sustitución de la ruta');
} finally {
  try { await browser?.close(); }
  finally { fs.rmSync(work, { recursive: true, force: true }); }
}
process.exitCode = C.done('PLATAFORMA');
