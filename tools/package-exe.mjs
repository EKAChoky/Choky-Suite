// Packages the legacy Windows exe with embedded resources in a temporary Neutralino project.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { appVersion, buildNative } from '../build.mjs';

const require = createRequire(import.meta.url);
const binary = 'neutralino-win_x64.exe';
const timeoutMs = 10 * 60 * 1000;

function runNode(file, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [file, ...args], { cwd, stdio: 'inherit' });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.once('error', error => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(`${file} superó el tiempo máximo de 10 minutos`));
      else if (code === 0) resolve();
      else reject(new Error(`${file} terminó con ${signal || code}`));
    });
  });
}

export async function withNativeExe({ share = false, update = false, beta, windowsBinary }, useExe) {
  const source = join('app/bin', binary);
  if (!update && !fs.lstatSync(source, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`falta ${source}; prepara el binario Neutralino antes de empaquetar`);
  }
  const dir = fs.mkdtempSync(join(tmpdir(), 'choky-exe-'));
  try {
    const { config } = buildNative(dir, { share, beta });
    const neu = require.resolve('@neutralinojs/neu');
    const binPath = join(dir, 'bin', binary);
    if (update) {
      await runNode(neu, ['update'], dir);
    } else {
      fs.mkdirSync(join(dir, 'bin'));
      fs.copyFileSync(source, binPath);
    }
    if (windowsBinary) fs.copyFileSync(windowsBinary, binPath);
    try {
      await runNode(fileURLToPath(new URL('set-icon.mjs', import.meta.url)), [binPath, resolve(beta ? 'app/iconBeta.ico' : 'app/icon.ico')], dir);
    } catch (error) {
      throw new Error(`no se pudo aplicar el icono al ejecutable de Neutralino: ${error.message}`, { cause: error });
    }
    await runNode(neu, ['build', '--embed-resources'], dir);
    return await useExe(join(dir, 'dist', config.cli.binaryName, `${config.cli.binaryName}-win_x64.exe`));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = appVersion();
  const release = `releases/v${version}/BotonesSuscripcion-v${version}.exe`;
  try {
    if (fs.existsSync(release)) throw new Error(`releases/v${version}/ ya existe. Sube la versión.`);
    const publish = exe => {
      fs.copyFileSync(exe, 'dist/BotonesSuscripcion.exe');
      fs.mkdirSync(`releases/v${version}`, { recursive: true });
      fs.copyFileSync(exe, release, fs.constants.COPYFILE_EXCL);
      console.log(`OK dist/BotonesSuscripcion.exe y ${release}`);
    };
    if (process.argv.includes('--build')) await withNativeExe({ update: true }, publish);
    else publish('app/dist/BotonesSuscripcion/BotonesSuscripcion-win_x64.exe');
  } catch (error) {
    console.error(`package-exe: ${error.message}`);
    process.exitCode = 1;
  }
}
