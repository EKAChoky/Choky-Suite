// v4.5 M1: pestaña Stingers. Para cada forma (también un PNG con transparencia hecho aquí) y cada salida comprueba que:
// al empezar no tapa nada, en el CORTE tapa el 100 % de la pantalla (2560×1440 y 1080×1920), al final no queda nada;
// Track Matte: la máscara va de negro a blanco (y al final es blanca entera), el color no tapa la zona de la escena nueva;
// lado a lado = color + máscara en el mismo vídeo. Exportaciones reales con un programa de PC simulado + ffmpeg (WebM VP9 con alfa,
// Track Matte 3840×1080, carpeta de Premiere) y ffprobe. Capturas: test-out/v45/stingers_*.png
// Uso: npm run build && node tools/v45.test.mjs [stingers|backup|todo]
import fs from 'fs';
import path from 'path';
import { execFileSync, execSync } from 'child_process';
import puppeteer from 'puppeteer';
import { sleep, checker, openApp, exportBtn, kitSet, probe, fileUrl, exe } from './kit-helpers.mjs';
const OUT = path.resolve('test-out/v45'), C = checker(), PART = process.argv[2] || 'todo', TAR = 'C:/Windows/System32/tar.exe';
fs.mkdirSync(OUT, { recursive: true });
// app con un «programa de PC» simulado (Neutralino) que escribe de verdad en disco y ejecuta ffmpeg
export async function openPC(dir, label, env = {}) { const VIDEO = path.join(dir, 'Videos'), TMP = path.join(dir, 'tmp'); fs.rmSync(dir, { recursive: true, force: true }); [VIDEO, TMP].forEach(d => fs.mkdirSync(d, { recursive: true }));
  const b2 = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 1800000 }); const pg = await b2.newPage(); await pg.setViewport({ width: 1300, height: 1000 }); pg.on('dialog', d => d.accept()); pg.on('pageerror', e => C.errors.push(label + ': ' + e.message));
  await pg.exposeFunction('__fsStat', p => { try { const s = fs.statSync(p); return { size: s.size, isFile: s.isFile(), isDirectory: s.isDirectory() }; } catch (e) { return null; } });
  await pg.exposeFunction('__fsMkdir', p => { fs.mkdirSync(p, { recursive: true }); return true; });
  await pg.exposeFunction('__fsWrite', (p, b64, app) => { const b = Buffer.from(b64, 'base64'); if (app) fs.appendFileSync(p, b); else fs.writeFileSync(p, b); return true; });
  await pg.exposeFunction('__fsRead', p => fs.readFileSync(p).toString('base64'));
  await pg.exposeFunction('__fsList', p => { try { return fs.readdirSync(p, { withFileTypes: true }).map(e => ({ entry: e.name, type: e.isDirectory() ? 'DIRECTORY' : 'FILE' })); } catch (e) { return null; } });
  await pg.exposeFunction('__fsRm', p => { fs.rmSync(p, { force: true }); return true; });
  await pg.exposeFunction('__fsMove', (a, b) => { fs.renameSync(a, b); return true; });
  await pg.exposeFunction('__exec', cmd => { try { const o = execSync(cmd, { maxBuffer: 1 << 26 }).toString(); return { exitCode: 0, stdOut: o, stdErr: '' }; } catch (e) { return { exitCode: e.status || 1, stdOut: String(e.stdout || ''), stdErr: String(e.stderr || e.message) }; } });
  await pg.evaluateOnNewDocument((VIDEO, TMP, ENV) => { window.__picks = []; window.NL_PORT = 1; window.NL_OS = 'Windows'; window.NL_PATH = VIDEO;
    const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    const unb = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
    window.Neutralino = { init() {}, events: { on() {} }, app: { exit() {} },
      os: { getPath: async n => n === 'temp' ? TMP : VIDEO, showSaveDialog: async (t, o) => o.defaultPath, showFolderDialog: async (t, o) => window.__picks.length ? window.__picks.shift() : o.defaultPath, getEnv: async n => ENV[n] || '', showOpenDialog: async () => window.__openPick || [], open: async () => {}, execCommand: async cmd => window.__exec(cmd) },
      storage: { getKeys: async () => [], getData: async () => { throw { code: 'NE_ST_NOSTKEX' }; }, setData: async () => {}, removeData: async () => {} },
      filesystem: { getStats: async p => { const r = await window.__fsStat(p); if (!r) throw { code: 'NE_FS_NOPATHE', message: 'no existe' }; return r; }, createDirectory: p => window.__fsMkdir(p),
        readBinaryFile: async p => unb(await window.__fsRead(p)), readFile: async p => new TextDecoder().decode(unb(await window.__fsRead(p))),
        readDirectory: async p => { const r = await window.__fsList(p); if (!r) throw { code: 'NE_FS_NOPATHE', message: 'no existe' }; return r; },
        writeFile: async (p, s) => window.__fsWrite(p, b64(new TextEncoder().encode(s)), false),
        writeBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), false), appendBinaryFile: async (p, buf) => window.__fsWrite(p, b64(buf), true), remove: async p => window.__fsRm(p), move: async (a, b) => window.__fsMove(a, b), copy: async () => { throw new Error('no'); } } };
  }, VIDEO, TMP, env);
  await pg.goto(fileUrl(process.env.APP_HTML || 'dist/BotonesSuscripcion.html')); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await sleep(1200);
  return { b2, pg, VIDEO, TMP }; }
export const waitModal = async (pg, sel) => { await pg.bringToFront(); await pg.click(sel);
  await pg.waitForFunction(() => !document.getElementById('modal').hidden && document.getElementById('mTitle').textContent !== 'Exportando…', { timeout: 1800000, polling: 300 });
  const r = await pg.evaluate(() => [document.getElementById('mTitle').textContent, document.getElementById('mPath').textContent, document.getElementById('mMsg').textContent]); await pg.click('#mClose'); return r; };
const ffprobe = f => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,pix_fmt,nb_frames:stream_tags=alpha_mode:format=duration', '-of', 'compact', f]).toString().replace(/\s+/g, ' ').trim();
// fotograma n → rgba (ffmpeg; libvpx-vp9 para leer el alfa del WebM)
const frameRGBA = (f, n, webm) => execFileSync('ffmpeg', ['-v', 'error', ...(webm ? ['-c:v', 'libvpx-vp9'] : []), '-i', f, '-vf', `select=eq(n\\,${n})`, '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 });

if (PART === 'todo' || PART === 'stingers') {
  const { browser, page, DL } = await openApp(path.join(OUT, 'stg'));
  page.on('pageerror', e => C.errors.push('app: ' + e.message));
  try {
    // PNG de prueba: una «palmera» (tronco curvo + hojas) con fondo transparente
    await page.evaluate(async () => { const cv = new OffscreenCanvas(400, 500), x = cv.getContext('2d'); x.fillStyle = '#3B7A2A';
      x.beginPath(); x.moveTo(190, 500); x.quadraticCurveTo(170, 300, 210, 170); x.lineTo(235, 175); x.quadraticCurveTo(200, 300, 225, 500); x.fill();
      for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6; x.save(); x.translate(220, 170); x.rotate(a); x.beginPath(); x.ellipse(95, 0, 100, 28, 0.25, 0, Math.PI * 2); x.fill(); x.restore(); }
      x.beginPath(); x.arc(220, 175, 45, 0, Math.PI * 2); x.fill();
      const url = await new Promise(r => { cv.convertToBlob({ type: 'image/png' }).then(b => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); });
      const im = new Image(); im.src = url; await im.decode(); ASSET_IMGS.__palm = im; window.__palm = '__palm'; });
    const res = await page.evaluate(() => { const out = []; const formas = STG_FORMAS.map(f => f[0]);
      const cov = (c, W, H, t) => { const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data; let n = 0, f = 0;
        for (let i = 3; i < d.length; i += 4 * 7) { n++; if (d[i] > 245) f++; } return f / n; };
      const mk = (o, W, H) => __kitResolve(Object.assign({ kind: 'stg' }, ELEMENTS.stg.defaults, { aspect: W > H ? '16:9' : '9:16', bg: 'alpha' }, o));
      for (const [W, H] of [[2560, 1440], [1080, 1920]]) for (const forma of formas) for (const sal of ['hueco', 'encoge', 'sigue']) for (const mov of ['grow', 'sweep']) {
        if (mov === 'sweep' && !STG_CENTER[forma]) continue; if (W < H && sal !== 'hueco') continue;
        for (const extra of [{}, { copias: 5, giro: 270, escalonado: 50, estela: 3 }, { dir: 'u', curva: 'back' }]) { const c = mk(Object.assign({ forma, salida: sal, mov, img_forma: forma === 'png' ? window.__palm : '' }, extra), W, H), D = elDur(c), cut = stgCut(c);
          out.push({ W, H, forma, sal, mov, x: JSON.stringify(extra), a: cov(c, W, H, 0.001), m: cov(c, W, H, cut), e: cov(c, W, H, D - 0.001), mid: cov(c, W, H, cut * 0.5) }); } }
      // Track Matte: máscara y color
      const tm = []; for (const forma of formas) { const W = 1280, H = 720, c = Object.assign(mk({ forma, img_forma: forma === 'png' ? window.__palm : '', borde: 20, estela: 2 }, W, H), { stgOut: 'matte' }), D = elDur(c), cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
        const white = t => { elDraw(x, W, H, t, c, true); const d = x.getImageData(0, 0, W, H).data; let w = 0, n = 0, op = 0; for (let i = 0; i < d.length; i += 4 * 5) { n++; if (d[i] > 200) w++; if (d[i + 3] > 250) op++; } return [w / n, op / n]; };
        const seq = [0.01, 0.25, 0.5, 0.75, 0.92, 1].map(f => white(D * f));
        // color del Track Matte: dentro de la máscara (escena nueva) no tapa nada
        const cc = Object.assign({}, c, { stgOut: 'tmColor' }), t = D * 0.5; elDraw(x, W, H, t, c, true); const mm = x.getImageData(0, 0, W, H).data.slice(); elDraw(x, W, H, t, cc, true); const cd = x.getImageData(0, 0, W, H).data;
        let inside = 0, cover = 0, ring = 0; for (let i = 0; i < mm.length; i += 4 * 3) { if (mm[i] > 250) { inside++; if (cd[i + 3] > 128) cover++; } else if (cd[i + 3] > 128) ring++; }
        tm.push({ forma, seq: seq.map(s => +s[0].toFixed(3)), opaque: Math.min(...seq.map(s => s[1])), leak: cover / Math.max(1, inside), ring }); }
      // lado a lado
      const c = Object.assign(mk({ forma: 'star' }, 1280, 720), { stgOut: 'sbs' }), cv = new OffscreenCanvas(2560, 720), x = cv.getContext('2d', { willReadFrequently: true }); elDraw(x, 2560, 720, elDur(c) * 0.5, c, true);
      const d = x.getImageData(0, 0, 2560, 720).data; let lOp = 0, rOp = 0, rW = 0, n = 0; for (let yy = 0; yy < 720; yy += 4) for (let xx = 0; xx < 1280; xx += 4) { n++; const a = (yy * 2560 + xx) * 4, b = (yy * 2560 + xx + 1280) * 4; if (d[a + 3] > 250) lOp++; if (d[b + 3] > 250) rOp++; if (d[b] > 200) rW++; }
      return { out, tm, sbs: { l: lOp / n, r: rOp / n, w: rW / n }, geo: STG_GEO['png:' + window.__palm] }; });
    const bad = res.out.filter(r => r.a > 0.35 || r.m < 0.9999 || r.e > 0.002);
    C.check(bad.length === 0, `Clásico: ${res.out.length} combinaciones (10 formas × iris/encoger/seguir × crecer/cruzar × copias, giro, estela, escalonado, rebote, 2560×1440 y 1080×1920): empieza casi vacío, en el CORTE tapa el 100 % y al final no queda nada`
      + (bad.length ? ' FALLAN ' + bad.slice(0, 12).map(r => `${r.forma}/${r.sal}/${r.mov}/${r.W}x${r.H}${r.x}: ${r.a.toFixed(3)} ${r.m.toFixed(4)} ${r.e.toFixed(4)}`).join(' · ') : ''));
    const half = res.out.filter(r => r.mid > 0.02 && (r.mid < 0.999 || /back/.test(r.x))); console.log(res.out.filter(r => !half.includes(r)).map(r => `${r.forma}/${r.sal}/${r.mov}${r.x}:${r.mid.toFixed(3)}`).join(' ')); C.check(half.length >= res.out.length * 0.85, `A mitad de tapar se ve la forma a medias (${half.length} de ${res.out.length})`);
    C.check(res.geo && res.geo.rho > 0.05 && !res.geo.solid, `PNG con transparencia: círculo inscrito medido (radio ${res.geo && res.geo.rho.toFixed(3)}, centro ${res.geo && res.geo.ax.toFixed(2)},${res.geo && res.geo.ay.toFixed(2)})`);
    const tmBad = res.tm.filter(t => t.seq[0] > 0.05 || t.seq[4] < 0.999 || t.seq[5] < 0.999 || t.opaque < 0.999 || t.leak > 0.02 || !t.seq.every((v, i) => !i || v >= t.seq[i - 1] - 0.002));
    C.check(tmBad.length === 0, `Track Matte: la máscara es opaca, empieza negra, crece y termina blanca entera; el vídeo de color no tapa la escena nueva (10 formas)` + (tmBad.length ? ' FALLAN ' + tmBad.map(t => `${t.forma} ${t.seq.join('/')} op ${t.opaque} fuga ${t.leak.toFixed(4)}`).join(' · ') : ''));
    C.check(res.tm.every(t => t.ring > 50), 'Track Matte: contorno y ecos alrededor de la forma en el vídeo de color');
    C.check(res.sbs.r > 0.999 && res.sbs.l < 0.9 && res.sbs.w > 0.05 && res.sbs.w < 0.95, `Lado a lado: izquierda = color con transparencia (${(res.sbs.l * 100).toFixed(1)} % opaco), derecha = máscara opaca (${(res.sbs.w * 100).toFixed(1)} % blanco)`);
    // hoja de capturas (4 instantes por forma)
    const sheet = await page.evaluate(() => { const W = 640, H = 360, out = []; for (const [forma] of STG_FORMAS) { const c = __kitResolve(Object.assign({ kind: 'stg' }, ELEMENTS.stg.defaults, { forma, img_forma: forma === 'png' ? window.__palm : '', aspect: '16:9', bg: 'alpha', copias: forma === 'star' ? 4 : 1, estela: 2 })), D = elDur(c);
      for (const f of [0.2, 0.4, 0.5, 0.75]) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#2b3a55'; x.fillRect(0, 0, W, H); const o = new OffscreenCanvas(W, H); elDraw(o.getContext('2d'), W, H, D * f, c, true); x.drawImage(o, 0, 0); out.push([`${forma} ${Math.round(f * 100)} %`, cv.toDataURL()]); } }
      for (const [k, out2] of [['matte', 'tmColor'], ['mascara', 'matte']]) for (const f of [0.3, 0.6]) { const c = __kitResolve(Object.assign({ kind: 'stg' }, ELEMENTS.stg.defaults, { forma: 'heart', aspect: '16:9', bg: 'alpha', stgOut: out2 })), D = elDur(c), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#2b3a55'; x.fillRect(0, 0, W, H); const o = new OffscreenCanvas(W, H); elDraw(o.getContext('2d'), W, H, D * f, c, true); x.drawImage(o, 0, 0); out.push([`Track Matte ${k} ${Math.round(f * 100)} %`, cv.toDataURL()]); }
      return out; });
    const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;font:13px Inter;color:#ddd">${sheet.map(([k, d]) => `<div><img src="${d}" style="width:100%"><div>${k}</div></div>`).join('')}</body>`;
    const p2 = await browser.newPage(); await p2.setViewport({ width: 1600, height: 900 }); await p2.setContent(html); await sleep(500); await p2.screenshot({ path: path.join(OUT, 'stingers_formas.png'), fullPage: true }); await p2.close();
    // la pestaña: línea de tiempo y vista previa
    await page.bringToFront(); await page.click('.tab[data-tab="stingers"]'); await sleep(700);
    const ui = await page.evaluate(() => ({ tl: !!document.querySelector('#stingers_tl canvas'), txt: document.querySelector('#stingers_tl .hint').textContent, n: document.querySelectorAll('[data-page="stingers"] [data-f]').length, ex: [...document.querySelectorAll('[data-page="stingers"] [data-extra]')].map(b => b.textContent) }));
    C.check(ui.tl && /600 ms/.test(ui.txt) && /fotograma 36/.test(ui.txt) && ui.ex.length === 2, `Pestaña Stingers: línea de tiempo con el corte (${ui.txt.slice(0, 70)}…), ${ui.n} ajustes, extras: ${ui.ex.join(' · ')}`);
    await kitSet(page, 'stingers', 'data-f', 'corte', 40); await sleep(200); const t2 = await page.$eval('#stingers_tl .hint', e => e.textContent); C.check(/480 ms/.test(t2), 'Mover el punto de corte actualiza la línea de tiempo: ' + t2.slice(0, 40));
    await page.screenshot({ path: path.join(OUT, 'stingers_pestana.png') });
    // en el navegador: MOV clásico (sin ffmpeg) con el corte en el nombre
    await kitSet(page, 'stingers', 'data-x', 'fmt', 'mov'); await kitSet(page, 'stingers', 'data-x', 'res', '1280');
    const mv = await exportBtn(page, DL, '#stingers_exp', C, 'Stinger clásico MOV (navegador)');
    C.check(/_corte480ms_f29_1280x720_60fps_transparente\.mov$/.test(mv[0] || '') && /qtrle/.test(probe(mv[0])) && /pcm/.test(probe(mv[0])), 'Nombre con el corte en ms y fotogramas + MOV con alfa y sonido: ' + path.basename(mv[0] || '') + ' · ' + probe(mv[0]));
  } finally { await browser.close(); }
  // ======= exportaciones reales con el programa de PC simulado + ffmpeg =======
  const { b2, pg, VIDEO } = await openPC(path.join(OUT, 'stgpc'), 'pc');
  try { await pg.click('.tab[data-tab="stingers"]'); await sleep(600); await kitSet(pg, 'stingers', 'data-x', 'res', '1920'); await kitSet(pg, 'stingers', 'data-f', 'forma', 'hex'); await kitSet(pg, 'stingers', 'data-f', 'dur', 1);
    const w = await waitModal(pg, '#stingers_exp'); C.check(w[0] === 'Guardado ✓' && /_corte500ms_f30_1920x1080_60fps_alfa\.webm$/.test(w[1]), `Stinger clásico WebM: ${w[0]} ${path.basename(w[1])} ${w[2]}`);
    const p1 = ffprobe(w[1]); C.check(/codec_name=vp9/.test(p1) && /alpha_mode=1/.test(p1) && /opus/.test(p1), 'ffprobe stinger WebM: ' + p1);
    if (/vp9/.test(p1)) { const fr = frameRGBA(w[1], 30, true); let op = 0, n = 0; for (let i = 3; i < fr.length; i += 4 * 9) { n++; if (fr[i] > 240) op++; } const f0 = frameRGBA(w[1], 1, true); let o0 = 0; for (let i = 3; i < f0.length; i += 4 * 9) if (f0[i] > 240) o0++;
      C.check(op / n > 0.995 && o0 / n < 0.3, `WebM real: fotograma 30 (corte) tapa ${(op / n * 100).toFixed(2)} % · fotograma 1 tapa ${(o0 / n * 100).toFixed(1)} %`); }
    const tmr = await waitModal(pg, '[data-page="stingers"] [data-extra="0"]'); C.check(tmr[0] === 'Guardado ✓' && /_TrackMatte_corte500ms_f30_3840x1080_60fps_alfa\.webm$/.test(tmr[1]), `Track Matte lado a lado: ${tmr[0]} ${path.basename(tmr[1])}`);
    const p2 = ffprobe(tmr[1]); C.check(/width=3840\|height=1080/.test(p2) && /alpha_mode=1/.test(p2), 'ffprobe Track Matte: ' + p2);
    if (/vp9/.test(p2)) { const fr = frameRGBA(tmr[1], 59, true); let rw = 0, ro = 0, n = 0; for (let y = 0; y < 1080; y += 6) for (let x = 1920; x < 3840; x += 6) { const i = (y * 3840 + x) * 4; n++; if (fr[i] > 200) rw++; if (fr[i + 3] > 240) ro++; }
      C.check(rw / n > 0.99 && ro / n > 0.99, `Track Matte real: último fotograma, máscara blanca ${(rw / n * 100).toFixed(1)} % y opaca ${(ro / n * 100).toFixed(1)} %`); }
    await kitSet(pg, 'stingers', 'data-x', 'fmt', 'prores');
    const pr = await waitModal(pg, '[data-page="stingers"] [data-extra="1"]'); const dir = pr[1]; const files = fs.existsSync(dir) && fs.statSync(dir).isDirectory() ? fs.readdirSync(dir).sort() : [];
    C.check(pr[0] === 'Guardado ✓' && files.length === 4 && /^01_.*clasico_corte500ms_f30_1920x1080_60fps\.mov$/.test(files[0]) && /^03_.*mascara.*\.mp4$/.test(files[2]) && files[3] === 'LEEME.txt', `Premiere: ${pr[0]} ${files.join(', ')}`);
    if (files.length === 4) { const a = ffprobe(path.join(dir, files[0])), m = ffprobe(path.join(dir, files[2]));
      C.check(/prores/.test(a) && /yuva444p/.test(a) && /prores/.test(ffprobe(path.join(dir, files[1]))) && /h264/.test(m) && !/aac/.test(m), `Premiere: clásico y color ProRes 4444 con alfa, máscara MP4 sin sonido (${m})`); }
  } finally { await b2.close(); }
}
if (PART === 'todo' || PART === 'backup') {
  // ---------- navegador: crear el .zip y restaurarlo en una app vacía ----------
  const SEED = { chokyThemes: { mio: { id: 'mio', name: 'Mi tema de prueba', c1: '#FF0000', c2: '#00FF00' } }, chokyQuality: { margin: 7, guides: false, ss: 1, mblur: false, shutter: 180, samples: 8 },
    chokyPresets_carteles: { 'Mi preset': { kind: 'cartel_consejo', cfg: { texto: 'Hola *mundo*' } } }, subBtnAsset_prueba123: 'data:image/png;base64,iVBORw0KGgo=' };
  const { browser, page, DL } = await openApp(path.join(OUT, 'bk'), SEED); page.on('pageerror', e => C.errors.push('bk: ' + e.message));
  try { await page.click('.tab[data-tab="ajustes"]'); await sleep(300);
    const z = await exportBtn(page, DL, '#setupZip', C, 'Copia completa (.zip) en el navegador');
    const lst = execFileSync(TAR, ['-tf', z[0]]).toString().split(/\r?\n/).filter(Boolean);
    C.check(['manifest.json', 'app/almacen.json', 'app/copia_presets.json', 'LEEME.txt'].every(n => lst.includes(n)), 'El .zip lleva manifest.json, app/almacen.json, app/copia_presets.json y LEEME.txt: ' + lst.join(', '));
    const ux = path.join(OUT, 'bk', 'unz'); fs.mkdirSync(ux, { recursive: true }); execFileSync(TAR, ['-xf', z[0], '-C', ux]);
    const alm = JSON.parse(fs.readFileSync(path.join(ux, 'app', 'almacen.json'), 'utf8')), man = JSON.parse(fs.readFileSync(path.join(ux, 'manifest.json'), 'utf8'));
    C.check(Object.keys(SEED).every(k => alm.localStorage[k] !== undefined) && man.version === JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion && man.files.length === 2 && /navegador/.test(man.avisos.join(' ')), `Almacén completo (${Object.keys(alm.localStorage).length} datos: temas, calidad, presets, archivos) + manifiesto v${man.version} con aviso de «solo datos del programa»`);
    await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await sleep(900); await page.click('.tab[data-tab="ajustes"]'); await sleep(300);
    const before = await page.evaluate(() => localStorage.getItem('chokyThemes'));
    await page.click('#setupRestore'); const inp = await page.$('input[type=file][accept=".zip,application/zip"]'); await inp.uploadFile(z[0]);
    await page.waitForFunction(() => document.getElementById('setupSt') && /restaurada/.test(document.getElementById('setupSt').textContent), { timeout: 30000 }).catch(() => {});
    const after = await page.evaluate(() => ({ st: document.getElementById('setupSt').textContent, th: localStorage.getItem('chokyThemes'), q: JSON.parse(localStorage.getItem('chokyQuality') || '{}').margin, a: localStorage.getItem('subBtnAsset_prueba123'), sel: !!document.querySelector('[data-t="mio"]') }));
    C.check(!before && /restaurada/.test(after.st) && /Mi tema de prueba/.test(after.th || '') && after.q === 7 && !!after.a && after.sel, `Restaurar en una app vacía: ${after.st} · tema propio de vuelta en los selectores (${after.sel}), margen ${after.q} %, archivos`);
    fs.writeFileSync(path.join(OUT, 'bk', 'malo.zip'), 'no es un zip'); await page.click('#setupRestore'); await (await page.$('input[type=file][accept=".zip,application/zip"]')).uploadFile(path.join(OUT, 'bk', 'malo.zip')); await sleep(600);
    const bad = await page.$eval('#setupSt', e => e.textContent); C.check(/No se pudo restaurar/.test(bad), 'Archivo que no es .zip: avisa (' + bad + ')');
  } finally { await browser.close(); }
  // ---------- programa de PC simulado: OBS, fuentes y Streamer.bot FALSOS (nunca tu D:\ChokyStream) ----------
  const F = path.join(OUT, 'falso'); fs.rmSync(F, { recursive: true, force: true });
  const mk = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const ROOT = path.join(F, 'ChokyStream'), APPD = path.join(F, 'AppData', 'Roaming'), LOCD = path.join(F, 'AppData', 'Local');
  mk(path.join(ROOT, '05_StreamerBot', 'Ciri_Alertas.cs'), '// prueba cs'); mk(path.join(ROOT, '05_StreamerBot', 'CONFIGURAR.md'), '# guía'); mk(path.join(ROOT, '05_StreamerBot', 'Streamer.bot-x64', 'data', 'auth.db'), 'SECRETO');
  mk(path.join(ROOT, '03_Alertas', 'alertas.html'), '<p>alertas</p>'); mk(path.join(ROOT, 'creditos', 'creditos.html'), '<p>c</p>'); mk(path.join(ROOT, 'creditos', 'historial', 'x.txt'), 'h');
  mk(path.join(APPD, 'obs-studio', 'basic', 'scenes', 'Mis escenas.json'), '{"name":"Mis escenas"}'); mk(path.join(APPD, 'obs-studio', 'basic', 'profiles', 'Directo', 'basic.ini'), '[General]');
  mk(path.join(APPD, 'obs-studio', 'basic', 'profiles', 'Directo', 'service.json'), '{"key":"CLAVE-SECRETA"}'); mk(path.join(APPD, 'obs-studio', 'basic', 'profiles', 'Directo', 'service.json.bak'), '{"key":"CLAVE-SECRETA"}'); mk(path.join(APPD, 'obs-studio', 'basic', 'profiles', 'Directo', 'streamEncoder.json'), '{}'); mk(path.join(LOCD, 'Microsoft', 'Windows', 'Fonts', 'MiFuente.ttf'), 'TTF');
  const snap = d => { const o = {}; const w = (p, r) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) w(q, r + e.name + '/'); else o[r + e.name] = fs.statSync(q).mtimeMs + ':' + fs.statSync(q).size; } }; w(d, ''); return JSON.stringify(o); };
  const before = snap(F);
  const { b2, pg, VIDEO } = await openPC(path.join(OUT, 'bkpc'), 'bkpc', { APPDATA: APPD, LOCALAPPDATA: LOCD });
  try { mk(path.join(VIDEO, 'Botones de suscripcion', 'Choky_OBS.html'), '<p>obs</p>'); await pg.evaluate(() => { localStorage.setItem('chokyThemes', JSON.stringify({ pc: { id: 'pc', name: 'Tema del PC' } })); });
    await pg.reload(); await sleep(1000); await pg.click('.tab[data-tab="ajustes"]'); await sleep(300);
    await pg.evaluate(r => { const R = document.getElementById('setupRoot'); R.value = r; R.dispatchEvent(new Event('change', { bubbles: true })); }, ROOT);
    const w = await waitModal(pg, '#setupFolder'); const dir = w[1]; const has = n => fs.existsSync(path.join(dir, n));
    const man = has('manifest.json') ? JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) : { files: [] }, names = man.files.map(f => f.name);
    C.check(w[0] === 'Guardado ✓' && ['Stream/05_StreamerBot/Ciri_Alertas.cs', 'Stream/05_StreamerBot/CONFIGURAR.md', 'Stream/03_Alertas/alertas.html', 'Stream/creditos/creditos.html', 'OBS/escenas/Mis escenas.json', 'OBS/perfiles/Directo/basic.ini', 'OBS/perfiles/Directo/streamEncoder.json', 'Fuentes/MiFuente.ttf', 'Exportados/Choky_OBS.html', 'app/almacen.json'].every(has),
      `Copia en carpeta (PC): ${w[0]} · ${names.length} archivos: ${names.join(', ')}`);
    C.check(!names.some(n => /service\.json|auth\.db|historial/.test(n)) && !fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8').includes('CLAVE-SECRETA'), 'Nunca copia la clave de emisión de OBS (service.json) ni los datos privados de Streamer.bot (auth.db)');
    const z = await waitModal(pg, '#setupZip'); C.check(z[0] === 'Guardado ✓' && fs.existsSync(z[1]) && execFileSync(TAR, ['-tf', z[1]]).toString().includes('Fuentes/MiFuente.ttf'), `Copia .zip (PC): ${path.basename(z[1])}`);
    const wz = path.join(OUT, 'bkpc', 'windows.zip'); execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${dir}' -DestinationPath '${wz}' -Force"`);
    const un = await pg.evaluate(async b64 => { const b = atob(b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const fs2 = await __setup.setupUnzip(u.buffer); const a = fs2.find(f => f.name === 'app/almacen.json'); return { n: fs2.length, ok: !!a && /Tema del PC/.test(new TextDecoder().decode(a.data)) }; }, fs.readFileSync(wz).toString('base64'));
    C.check(un.ok && un.n === names.length + 2, `Lee un .zip comprimido por Windows (deflate, carpeta dentro): ${un.n} archivos`);
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('chokyThemes', JSON.stringify({ otro: { id: 'otro', name: 'Otro' } })); }); await pg.reload(); await sleep(1000); await pg.click('.tab[data-tab="ajustes"]'); await sleep(300);
    const rest = path.join(OUT, 'bkpc', 'restaurado'); fs.mkdirSync(rest, { recursive: true }); await pg.evaluate((a, b) => { window.__picks = [a, b]; }, dir, rest);
    await pg.click('#setupFromDir');
    await pg.waitForFunction(() => /restaurada/.test((document.getElementById('setupSt') || {}).textContent || ''), { timeout: 60000 }).catch(() => {});
    const r = await pg.evaluate(() => ({ st: document.getElementById('setupSt').textContent, th: localStorage.getItem('chokyThemes') }));
    const out = fs.readdirSync(rest).find(n => n.startsWith('ChokyStudio_restaurado_')), od = out ? path.join(rest, out) : '';
    C.check(/restaurada/.test(r.st) && /Tema del PC/.test(r.th) && !!od && fs.existsSync(path.join(od, 'OBS', 'escenas', 'Mis escenas.json')) && fs.existsSync(path.join(od, 'Fuentes', 'MiFuente.ttf')) && /Otro/.test(fs.readFileSync(path.join(od, 'antes_de_restaurar', 'app', 'almacen.json'), 'utf8')),
      `Restaurar desde carpeta (PC): ${r.st.slice(0, 160)} · archivos de fuera en ${out} + copia de «antes de restaurar»`);
  } finally { await b2.close(); }
  C.check(snap(F) === before, 'Los archivos «de fuera» (OBS, Streamer.bot, fuentes, carpeta del stream) no se han modificado: solo lectura');
}
process.exit(C.done('V4.5'));
