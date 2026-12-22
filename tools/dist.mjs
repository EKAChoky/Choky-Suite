import { chmodSync, copyFileSync, cpSync, lstatSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { buildNative, TARGETS } from '../build.mjs';
import { setIcon } from './set-icon.mjs';
import { writeZip } from './zip.mjs';

function packageTarget(target) {
  const windows = target === 'windows';
  const name = windows ? 'neutralino-win_x64.exe' : 'neutralino-linux_x64';
  const source = process.env.NEUTRALINO_BIN || join(process.env.NEUTRALINO_BIN_DIR || 'app/bin', name);
  if (!lstatSync(source, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`falta el binario ${name} para ${target}. Colócalo en app/bin o indica NEUTRALINO_BIN (archivo) o NEUTRALINO_BIN_DIR (directorio).`);
  }

  const dist = 'dist';
  const dest = join(dist, target);
  mkdirSync(dist, { recursive: true });
  const temp = mkdtempSync(join(dist, '.choky-dist-'));
  try {
    const bundle = join(temp, 'package');
    const { version } = buildNative(bundle, { target });
    const executable = join(bundle, windows ? 'ChokyStudio.exe' : 'chokystudio');
    copyFileSync(source, executable);
    if (windows) setIcon(executable);
    else chmodSync(executable, 0o755);
    copyFileSync('app/icon.ico', join(bundle, 'icon.ico'));

    const zip = windows ? `ChokyStudio-${version}-win-x64.zip` : undefined;
    if (zip) writeZip(join(temp, zip), bundle);
    rmSync(dest, { recursive: true, force: true });
    cpSync(bundle, dest, { recursive: true });
    if (zip) renameSync(join(temp, zip), join(dist, zip));
    console.log(`OK ${dest}${zip ? ` y ${join(dist, zip)}` : ''}`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const [target, ...args] = process.argv.slice(2);
if (!TARGETS.includes(target) || args.length) {
  writeSync(2, `Uso: npm run dist -- <${TARGETS.join('|')}>\n`);
  process.exitCode = 1;
} else {
  try {
    packageTarget(target);
  } catch (error) {
    writeSync(2, `dist: ${error.message}\n`);
    process.exitCode = 1;
  }
}
