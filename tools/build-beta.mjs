import { copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { withNativeExe } from './package-exe.mjs';

const beta = process.argv[2];
if (!/^[a-f0-9]{12}(-dirty)?$/.test(beta)) throw new Error('Missing beta revision');
execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File','tools/build-windows-downloads.ps1'],{stdio:'inherit'});
const windowsBinary=join(process.env.CHOKY_WINDOWS_BUILD_ROOT||'test-out/neutralino-native','source/bin/neutralino-win_x64.exe');
await withNativeExe({ update:true, beta, windowsBinary }, exe=>copyFileSync(exe,'dist/ChokyStudioBeta.exe'));
