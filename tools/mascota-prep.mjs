// v4.7: prepara la mascota real (la perrita) a partir de los PNG de D:\ChokyStream\01_Mascota\generadas (solo se LEEN y se COPIAN).
// Salida en assets/mascota/: cuerpo SIN la pata (se borra con la silueta de la pata), pata, foto original (master), todos recortados al
// mismo rectángulo (los márgenes transparentes fuera) para que sigan alineados, y mascota.json con la articulación de la pata.
// Uso: node tools/mascota-prep.mjs [carpeta de origen]
import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const SRC = process.argv[2] || 'D:/ChokyStream/01_Mascota/generadas', OUT = 'assets/mascota';
const files = { full: 'perrita choky.png', body: 'perrita_cuerpo.png', paw: 'perrita_pata.png', master: '00_master_transparente.png' };
fs.mkdirSync(OUT + '/originales', { recursive: true });
for (const f of Object.values(files)) { if (!fs.existsSync(path.join(SRC, f))) throw new Error('falta ' + f + ' en ' + SRC); fs.copyFileSync(path.join(SRC, f), path.join(OUT, 'originales', f)); }   // copia, nunca mover
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const b = await puppeteer.launch({ executablePath: exe, headless: 'new' }); const p = await b.newPage();
const u = f => 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'originales', f)).toString('base64');
const r = await p.evaluate(async (B, P, M) => {
  const L = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }; const body = await L(B), paw = await L(P), mas = await L(M), W = body.width, H = body.height;
  const cv = (w, h) => { const c = new OffscreenCanvas(w, h); return [c, c.getContext('2d')]; };
  const bbox = img => { const [c, x] = cv(W, H); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (d[(y * W + xx) * 4 + 3] > 2) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
  // cuerpo limpio: la pata se borra del cuerpo (con un borde de 3 px para que no quede un halo de la pata vieja al moverla)
  const [cb, xb] = cv(W, H); xb.drawImage(body, 0, 0); xb.globalCompositeOperation = 'destination-out'; for (const [dx, dy] of [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) xb.drawImage(paw, dx, dy);
  const U = [bbox(body), bbox(paw), bbox(mas)].reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])]);
  const w = U[2] - U[0] + 1, h = U[3] - U[1] + 1;
  const crop = async src => { const [c, x] = cv(w, h); x.drawImage(src, -U[0], -U[1]); const bl = await c.convertToBlob({ type: 'image/png' }); return Array.from(new Uint8Array(await bl.arrayBuffer())); };
  // articulación: centro de lo opaco de la pata en sus filas de abajo (el brazo sale por abajo)
  const [cp, xp] = cv(W, H); xp.drawImage(paw, 0, 0); const d = xp.getImageData(0, 0, W, H).data, pb = bbox(paw); let sx = 0, n = 0;
  for (let y = pb[3] - 12; y <= pb[3]; y++) for (let xx = pb[0]; xx <= pb[2]; xx++) if (d[(y * W + xx) * 4 + 3] > 200) { sx += xx; n++; }
  const piv = [Math.round(sx / Math.max(1, n)) - U[0], pb[3] - U[1] + 4];
  return { U, w, h, piv, body: await crop(cb), paw: await crop(paw), master: await crop(mas) };
}, u(files.body), u(files.paw), u(files.master));
await b.close();
fs.writeFileSync(OUT + '/perrita_cuerpo.png', Buffer.from(r.body)); fs.writeFileSync(OUT + '/perrita_pata.png', Buffer.from(r.paw)); fs.writeFileSync(OUT + '/perrita_master.png', Buffer.from(r.master));
fs.writeFileSync(OUT + '/mascota.json', JSON.stringify({ w: r.w, h: r.h, piv: r.piv, recorte: r.U, origen: SRC }, null, 2));
console.log('OK mascota', r.w + '×' + r.h, 'articulación', r.piv, 'recorte', r.U);
