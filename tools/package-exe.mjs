// Copies the built Windows exe to dist/BotonesSuscripcion.exe
import fs from 'fs';
fs.copyFileSync('app/dist/BotonesSuscripcion/BotonesSuscripcion-win_x64.exe', 'dist/BotonesSuscripcion.exe');
console.log('OK dist/BotonesSuscripcion.exe');
