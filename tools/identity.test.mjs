// Frame-identity test: the subscription card must draw EXACTLY like v3.0.
// Renders the same configs with versions/v3.0/build/BotonesSuscripcion-v3.0.html and dist/BotonesSuscripcion.html
// (the global draw() of each page) and compares a hash of every frame's pixels.
// Uso: npm run build && node tools/identity.test.mjs
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const OLD = 'versions/v3.0/build/BotonesSuscripcion-v3.0.html', NEW = 'dist/BotonesSuscripcion.html';
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const fileUrl = p => 'file:///' + path.resolve(p).replace(/\\/g, '/');
const browser = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 600000 });

const BASE = { plat: 'yt', name: 'Choky', sub: '@iChokyTV · 1.4 K suscriptores', verified: true, b1: 'SUSCRIBIRSE', b2: 'SUSCRITO', theme: 'dark', font: 'Roboto',
  accent: '#7B5EF8', bell: true, cursor: true, confetti: true, shadow: true, dur: 5, scale: 1.3, pos: 'c', bg: 'alpha', bgc: '#00FF00', tema: 'none', hito: '1K', countdown: true };
const PL = { yt: ['SUSCRIBIRSE', 'SUSCRITO', 'Roboto', true], tw: ['Seguir', 'Siguiendo', 'Inter', true], kick: ['Seguir', 'Siguiendo', 'Inter', false], ig: ['Seguir', 'Siguiendo', 'Inter', false], custom: ['ÚNETE A LA MANADA', 'YA ERES DE LA MANADA', 'Rajdhani', true] };
const cfgs = [];
const temas = ['none', 'vice', 'ocarina', 'consola', 'bloques', 'terror', 'espartano', 'raiders', 'arcade', 'manada', 'hito', 'navidad', 'anonuevo', 'reyes', 'sanvalentin', 'mujer', 'patricio', 'carnaval', 'pascua', 'nino', 'madre', 'padre', 'canada', 'gamer', 'patrias', 'halloween', 'muertos'];
const mk = (o) => { const p = PL[o.plat || 'yt']; return Object.assign({}, BASE, { b1: p[0], b2: p[1], font: p[2], bell: p[3] }, o); };
for (const tema of temas) { cfgs.push(mk({ tema, plat: 'yt', theme: 'dark' })); cfgs.push(mk({ tema, plat: 'tw', theme: 'light' })); }
cfgs.push(mk({ tema: 'navidad', plat: 'kick', pos: 'bl', scale: 2.2 }), mk({ tema: 'muertos', plat: 'ig', theme: 'light', pos: 'tc', scale: 0.6 }),
  mk({ tema: 'hito', plat: 'custom', pos: 'br', scale: 1, hito: '10K' }), mk({ tema: 'vice', plat: 'yt', bg: '#FF00FF' }), mk({ tema: 'consola', plat: 'yt', bg: '#00FF00', shadow: false, cursor: false, confetti: false }),
  mk({ tema: 'none', plat: 'custom', accent: '#22AA88', dur: 8, verified: false }));
const TIMES = [0.1, 0.4, 1.0, 1.55, 1.7, 2.0, 2.55, 2.9, 3.6, 4.6, 4.8];

async function hashes(file) {
  const page = await browser.newPage(); await page.goto(fileUrl(file)); await page.evaluate(() => localStorage.clear());
  const out = await page.evaluate(async (cfgs, TIMES) => {
    const fonts = [...new Set(cfgs.map(c => c.font))]; await Promise.all(fonts.flatMap(f => [500, 700, 800].map(w => document.fonts.load(`${w} 30px "${f}"`))));
    const oc = new OffscreenCanvas(1280, 720), x = oc.getContext('2d', { willReadFrequently: true }), res = [];
    for (const c of cfgs) for (const t of TIMES) { draw(x, 1280, 720, t, Object.assign({}, c), c.bg === 'alpha');
      const d = new Uint32Array(x.getImageData(0, 0, 1280, 720).data.buffer); let h = 0x811c9dc5;
      for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0; res.push(h); }
    return res; }, cfgs, TIMES);
  await page.close(); return out;
}
const a = await hashes(OLD), b = await hashes(NEW);
const uniq = new Set(a).size; if (uniq < a.length * 0.8) { console.log(`FALLO: solo ${uniq} fotogramas distintos de ${a.length} (¿lienzo vacío?)`); process.exit(1); }
let bad = 0; a.forEach((h, i) => { if (h !== b[i]) { bad++; if (bad <= 15) { const c = cfgs[Math.floor(i / TIMES.length)]; console.log(`  DIFERENTE: tema ${c.tema} ${c.plat} ${c.theme} pos ${c.pos} t=${TIMES[i % TIMES.length]}`); } } });
console.log(bad ? `\nFALLO identidad: ${bad} de ${a.length} fotogramas distintos a la v3.0` : `\nIdentidad OK: ${a.length} fotogramas iguales a la v3.0`);
await browser.close(); process.exit(bad ? 1 : 0);
