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
  const result = await pg.evaluate(async (output, target, cwd) => {
    window.NL_PATH = output;
    const os = Neutralino.os;
    const getPath = os.getPath;
    const execCommand = os.execCommand;
    os.getPath = n => n === 'temp' ? output : getPath(n);
    os.showSaveDialog = async () => target;
    os.execCommand = (cmd, opts) => execCommand(cmd, { ...opts, cwd });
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
    return { title, msg, failure, ff: await __q.ffFind() };
  }, output, target, work);

  C.check(result.ff?.path === path.join(ffDir, 'ffmpeg'), 'Linux detecta el ffmpeg incluido sin extensión');
  C.check(result.title === 'Guardado ✓' && fs.existsSync(target) && fs.readFileSync(target, 'utf8') === 'MOV de prueba',
    `La exportación conserva la ruta literal y el contenido (${result.title} · ${result.msg})`);
  const tempLog = path.join(work, 'ffmpeg-temporales.txt');
  const tempNames = fs.existsSync(tempLog) ? fs.readFileSync(tempLog, 'utf8').trim().split('\n') : [];
  C.check(tempNames.length === 2 && new Set(tempNames).size === 2 && tempNames.every(name => /^choky-ffmpeg-[\w-]+$/.test(name)),
    'FFmpeg usa un directorio privado (0700) y distinto en cada conversión');
  C.check(/ffmpeg no pudo convertir/.test(result.failure) && fs.readdirSync(output).sort().join(',') === 'ffmpeg,video.mov',
    'Se eliminan los temporales tras guardar y tras un fallo con salida parcial');
  C.check(!fs.existsSync(path.join(work, 'PWN')), 'El shell no evaluó la sustitución de la ruta');
} finally {
  try { await browser?.close(); }
  finally { fs.rmSync(work, { recursive: true, force: true }); }
}
process.exitCode = C.done('PLATAFORMA');
