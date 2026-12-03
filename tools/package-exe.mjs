// Copies the built Windows exe to dist/ and to releases/v<version>/ (old releases are never touched)
import fs from 'fs';
const VER = JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion;
const exe = 'app/dist/BotonesSuscripcion/BotonesSuscripcion-win_x64.exe';
if (fs.existsSync(`releases/v${VER}/BotonesSuscripcion-v${VER}.exe`)) { console.error(`package-exe: releases/v${VER}/BotonesSuscripcion-v${VER}.exe ya existe. Sube la versión.`); process.exit(1); }   // v4.5.1
fs.copyFileSync(exe, 'dist/BotonesSuscripcion.exe');
fs.mkdirSync(`releases/v${VER}`, { recursive: true });
fs.copyFileSync(exe, `releases/v${VER}/BotonesSuscripcion-v${VER}.exe`);
console.log(`OK dist/BotonesSuscripcion.exe and releases/v${VER}/BotonesSuscripcion-v${VER}.exe`);
