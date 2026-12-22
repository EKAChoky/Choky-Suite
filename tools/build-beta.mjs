import { copyFileSync } from 'node:fs';
import { withNativeExe } from './package-exe.mjs';

const beta = process.argv[2];
if (!/^[a-f0-9]{12}(-dirty)?$/.test(beta)) throw new Error('Missing beta revision');
await withNativeExe({ update: true, beta }, exe => copyFileSync(exe, 'dist/ChokyStudioBeta.exe'));
