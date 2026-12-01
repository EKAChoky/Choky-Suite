// Copies the built Windows exe to dist/ and to releases/v<version>/ (old releases are never touched)
import fs from 'fs';
const VER = JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion;
const exe = 'app/dist/BotonesSuscripcion/BotonesSuscripcion-win_x64.exe';
fs.copyFileSync(exe, 'dist/BotonesSuscripcion.exe');
fs.mkdirSync(`releases/v${VER}`, { recursive: true });
fs.copyFileSync(exe, `releases/v${VER}/BotonesSuscripcion-v${VER}.exe`);
console.log(`OK dist/BotonesSuscripcion.exe and releases/v${VER}/BotonesSuscripcion-v${VER}.exe`);
