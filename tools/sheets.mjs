// Hojas de capturas del motor (sin interfaz): node tools/sheets.mjs <carpeta> [grupo ...]
// Cada grupo dibuja varios elementos/configuraciones en una sola imagen para revisarlos a ojo.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
const [out = 'test-out/sheets', ...groups] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const b = await puppeteer.launch({ headless: true, executablePath: exe, protocolTimeout: 600000 });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file:///' + path.resolve('dist/BotonesSuscripcion.html').split(path.sep).join('/'));
await p.evaluate(() => localStorage.clear()); await p.reload(); await new Promise(r => setTimeout(r, 1200));
const save = (name, data) => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));

// Utilidad dentro de la página: cuadrícula de celdas; cada celda = {label, W, H, fn(ctx,W,H)} (W×H = lienzo lógico, se escala a la celda)
const GRID = `window.__sheet = async (cells, cellW, cols, title) => {
  await document.fonts.ready; const rows = Math.ceil(cells.length / cols);
  const hs = cells.map(c => cellW * c.H / c.W), rowH = []; for (let r = 0; r < rows; r++) rowH.push(Math.max(...hs.slice(r * cols, r * cols + cols)) + 18);
  const cv = document.createElement('canvas'); cv.width = cellW * cols; cv.height = 28 + rowH.reduce((a, b) => a + b, 0);
  const c = cv.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.font = '600 18px Inter'; c.fillText(title, 8, 20);
  let y = 28; for (let r = 0; r < rows; r++) { for (let i = 0; i < cols; i++) { const cell = cells[r * cols + i]; if (!cell) continue; const x = i * cellW, h = cellW * cell.H / cell.W;
      for (let gx = 0; gx < cellW; gx += 16) for (let gy = 0; gy < h; gy += 16) { c.fillStyle = ((gx + gy) / 16) % 2 ? '#3a3a3a' : '#2a2a2a'; c.fillRect(x + gx, y + gy, 16, 16); }
      const oc = new OffscreenCanvas(cell.W, cell.H), o = oc.getContext('2d'); await cell.fn(o, cell.W, cell.H); c.drawImage(oc, x, y, cellW, h);
      c.strokeStyle = '#000'; c.strokeRect(x, y, cellW, h); c.fillStyle = '#ddd'; c.font = '12px Inter'; c.fillText(cell.label, x + 4, y + h + 13); }
    y += rowH[r]; }
  return cv.toDataURL('image/png'); };`;
await p.evaluate(GRID);

const G = {
  // tarjeta en vertical / cuadrado con anclas y desplazamientos
  async layout() {
    return p.evaluate(async () => {
      const base = { plat: 'yt', name: 'Choky', sub: '@iChokyTV · 1.4 K suscriptores', verified: true, b1: 'SUSCRIBIRSE', b2: 'SUSCRITO', theme: 'dark', font: 'Roboto', accent: '#7B5EF8', bell: true, cursor: true, confetti: true, shadow: true, dur: 5, scale: 1.3, bg: 'alpha', tema: 'vice', hito: '1K' };
      const cells = []; const add = (label, aspect, o) => { const [W, H] = canvasDims('1280', aspect); cells.push({ label, W, H, fn: (x, W, H) => draw(x, W, H, 2.9, Object.assign({}, base, o), true) }); };
      for (const pos of ['tl', 'tc', 'tr', 'ml', 'c', 'mr', 'bl', 'bc', 'br']) add('16:9 ' + pos, '16:9', { pos });
      for (const pos of ['tc', 'c', 'bc']) add('9:16 ' + pos, '9:16', { pos });
      add('9:16 bl tw', '9:16', { pos: 'bl', plat: 'tw', b1: 'Seguir', b2: 'Siguiendo', font: 'Inter', tema: 'navidad', theme: 'light' });
      add('1:1 c', '1:1', { pos: 'c' }); add('1:1 br offX -100 offY -200', '1:1', { pos: 'br', offX: -100, offY: -200 });
      add('16:9 bl offX 300 offY -150', '16:9', { pos: 'bl', offX: 300, offY: -150 });
      return __sheet(cells, 420, 6, 'Tarjeta: formatos 16:9 / 9:16 / 1:1, anclas y X/Y');
    });
  },
  async vlog() {
    return p.evaluate(async () => {
      const base = { plat: 'yt', name: 'Choky', sub: '@iChokyTV · 1.4 K suscriptores', verified: true, b1: 'SUSCRIBIRSE', b2: 'SUSCRITO', theme: 'dark', font: 'Roboto', accent: '#7B5EF8', bell: true, cursor: true, confetti: true, shadow: true, dur: 5, scale: 1.3, bg: 'alpha', pos: 'c' };
      const cells = [];
      for (const tema of ['lago', 'cueva', 'playa', 'nieve', 'ciudad']) for (const [t, o] of [[1.0, {}], [1.95, {}], [2.85, {}], [2.85, { plat: 'tw', b1: 'Seguir', b2: 'Siguiendo', font: 'Inter', theme: 'light' }]])
        cells.push({ label: `${tema} t=${t}${o.plat ? ' twitch clara' : ''}`, W: 1280, H: 720, fn: (x, W, H) => draw(x, W, H, t, Object.assign({}, base, { tema, font: THEMES[tema].font || 'Roboto' }, o), true) });
      return __sheet(cells, 480, 4, 'Temas de vlog');
    });
  },
  async alertas() {
    return p.evaluate(async () => {
      await document.fonts.load('700 30px "Rajdhani"');
      const cells = [], base = { kind: 'alert', tema: 'none', corner: 'l', sizeH: 18, sizeV: 60, font: 'Rajdhani', card: 'dark', accent: 'plat', brand: '#7B5EF8', showMsg: true };
      const crop = (label, o, t, right) => cells.push({ label, W: 640, H: 360, fn: (x) => { const oc = new OffscreenCanvas(1920, 1080), c = Object.assign({}, base, o); drawAlert(oc.getContext('2d'), 1920, 1080, t, c, true); x.drawImage(oc, right ? 1280 : 0, 720, 640, 360, 0, 0, 640, 360); } });
      const ev = (kind, platform) => ({ _ev: Object.assign({ kind, platform }, ALERT_SAMPLE[kind]), _type: ALERT_TYPES[kind] });
      for (const t of [0.2, 0.4, 1.2, 4.7]) crop('follow twitch t=' + t, ev('follow', 'tw'), t);
      crop('sub kick', ev('sub', 'kick'), 1.4); crop('raid tw (big)', ev('raid', 'tw'), 1.4); crop('superchat yt + mensaje', ev('superchat', 'yt'), 1.4); crop('nombre larguísimo', { _ev: { kind: 'follow', platform: 'yt', user: 'ElUsuarioConNombreMuyMuyLargo_2026' }, _type: ALERT_TYPES.follow }, 1.4);
      crop('esquina derecha', Object.assign({ corner: 'r' }, ev('follow', 'tw')), 1.4, true); crop('tema vice', Object.assign({ tema: 'vice' }, ev('sub', 'tw')), 1.4); crop('tema navidad', Object.assign({ tema: 'navidad' }, ev('giftbomb', 'tw')), 1.5); crop('clara + halloween', Object.assign({ tema: 'halloween', card: 'light' }, ev('bits', 'tw')), 1.4);
      for (const [lab, o, t] of [['vertical follow', ev('follow', 'tw'), 1.3], ['vertical raid manada', Object.assign({ tema: 'manada' }, ev('raid', 'tw')), 1.2], ['vertical derecha lago', Object.assign({ tema: 'lago', corner: 'r' }, ev('member', 'yt')), 1.4]])
        cells.push({ label: lab, W: 1080, H: 1920, fn: (x, W, H) => drawAlert(x, W, H, t, Object.assign({}, base, o), true) });
      return __sheet(cells, 360, 4, 'Alertas (recortes de la esquina en 1080p; abajo vertical completo)');
    });
  },
  // elementos de una pestaña del kit: kinds × momentos, con variantes (tema, tarjeta clara, vertical)
  async kit(kinds, title, extra = []) {
    return p.evaluate(async (kinds, title, extra) => {
      for (const f of ['Rajdhani', 'Inter', 'Montserrat', 'Orbitron', 'Poppins']) for (const w of [500, 600, 700, 800, 900]) await document.fonts.load(`${w} 30px "${f}"`);
      const mk = (kind, o) => Object.assign({ kind, tema: 'none', aspect: '16:9', pos: 'c', offX: 0, offY: 0, scale: 1, card: 'dark', font: 'Rajdhani', brand: '#7B5EF8', brand2: '#6B3FA0', bg: 'alpha',
        _prof: { name: 'Choky', nets: PROFILE_DEFAULT.nets } }, JSON.parse(JSON.stringify(ELEMENTS[kind].defaults || {})), { pos: 'c' }, o || {});
      const cells = [];
      for (const kind of kinds) { const D = ELEMENTS[kind].dur(mk(kind)); const ts = [0.25, 0.8, Math.min(3, D * 0.4), Math.max(0.1, D - 0.25)];
        ts.forEach(t => cells.push({ label: `${kind} t=${t.toFixed(2)}`, W: 1280, H: 720, fn: (x, W, H) => ELEMENTS[kind].draw(x, W, H, t, mk(kind), true) })); }
      for (const [kind, o, t, asp] of extra) { const [W, H] = canvasDims('1280', asp || '16:9'); cells.push({ label: `${kind} ${JSON.stringify(o).slice(0, 40)} t=${t}`, W, H, fn: (x, W, H) => ELEMENTS[kind].draw(x, W, H, t, mk(kind, Object.assign({ aspect: asp || '16:9' }, o)), true) }); }
      return __sheet(cells, 400, 4, title);
    }, kinds, title, extra);
  },
  async stream() { return G.kit(['comandos', 'pausa', 'meta', 'ultimo', 'shoutout', 'pregunta'], 'Stream: elementos', [
    ['comandos', { tema: 'vice' }, 3], ['pausa', { tema: 'lago', card: 'light' }, 2], ['meta', { tema: 'navidad', current: 150, target: 150 }, 2.2], ['meta', { tema: 'gamer' }, 2.5],
    ['shoutout', { tema: 'manada' }, 2.5], ['pregunta', { tema: 'halloween' }, 3], ['ultimo', { card: 'light', tema: 'ciudad' }, 2], ['shoutout', {}, 2.5, '9:16'], ['comandos', { pos: 'bl' }, 3, '9:16'], ['meta', {}, 3, '1:1']]); },
  async qr() { return G.kit(["qr"], "QR", [["qr",{tema:"vice",style:"dots"},3],["qr",{tema:"navidad",eyes:"circle",center:"none"},3],["qr",{tema:"lago",card:"light",style:"square"},3],["qr",{invert:true,tema:"ciudad"},3],
    ["qr",{frame:false,tema:"halloween"},3],["qr",{tema:"manada",centerSize:"l"},3],["qr",{},3,"9:16"],["qr",{tema:"cueva",build:"random"},0.9]]); },
  async redes() { return G.kit(["red","redes_seq","redes_barra","redes_rot"], "Redes", [
    ["red",{pos:"bl",dir:"l"},2.2],["red",{pos:"bc",dir:"l"},2.2],["red",{pos:"br",dir:"l"},2.2],["red",{pos:"bl",dir:"r"},2.2],["red",{pos:"bc",dir:"r"},2.2],["red",{pos:"br",dir:"r"},2.2],
    ["red",{pos:"bc",dir:"l",net:"yt"},0.7],["red",{pos:"bc",dir:"r",net:"tt"},0.7],["red",{net:"kick",tema:"vice"},1.0],["red",{net:"discord",radius:20},2.2],
    ["redes_seq",{pos:"bl"},4],["redes_barra",{tema:"gamer"},4],["red",{pos:"bl",net:"tw"},2.2,"9:16"],["redes_rot",{pos:"bc"},3.2,"9:16"]]); },
  async rotulos() { return G.kit(["inferior","ubicacion","noticia","ficha","nota","comparativa","llamada","recordatorio","capitulo"], "Rótulos", [
    ["inferior",{tema:"vice",pos:"bl"},2],["ubicacion",{tema:"nieve",pos:"br"},2],["noticia",{tema:"terror"},2.2],["nota",{tema:"hito",style:"bar"},3],["comparativa",{tema:"espartano",card:"light"},3],["capitulo",{tema:"cueva"},1.6],["recordatorio",{tema:"navidad"},2.6],["ubicacion",{pos:"bl"},2,"9:16"]]); },
  async escenas() { return G.kit(["intro","stinger","empezando","vuelvo","findirecto","cuenta","endscreen","gracias"], "Intros, escenas y pantallas finales", [
    ["intro",{tema:"vice"},4.3],["stinger",{tema:"navidad"},0.6],["stinger",{tema:"lago",logo:"name"},0.45],["findirecto",{tema:"ciudad"},3,"9:16"],["empezando",{bgMode:"brand"},2,"9:16"],["endscreen",{tema:"gamer"},3]]); },
  async perfil() {
    return p.evaluate(async () => {
      const cells = [];
      for (const t of [0, 0.5, 1.1, 3.75]) cells.push({ label: 'mascota t=' + t, W: 400, H: 400, fn: (x, W, H) => drawMascot(x, W / 2, H - 20, 330, t, 'peek') });
      cells.push({ label: 'mascota cabeza', W: 400, H: 400, fn: (x, W, H) => drawMascot(x, W / 2, H - 20, 330, 0.3, 'head') });
      cells.push({ label: 'iconos de redes', W: 900, H: 400, fn: (x, W, H) => { Object.keys(NET_TYPES).forEach((ty, i) => { const cx = 70 + (i % 5) * 180, cy = 100 + Math.floor(i / 5) * 200;
        drawNetIcon(x, { type: ty }, cx, cy, 60); x.fillStyle = '#fff'; x.font = '600 20px Inter'; x.textAlign = 'center'; x.fillText(NET_TYPES[ty].label, cx, cy + 90); }); } });
      return __sheet(cells, 300, 3, 'Mi perfil: mascota provisional e iconos genéricos de redes');
    });
  }
};
for (const g of groups.length ? groups : Object.keys(G).filter(k => k !== 'kit')) { save('sheet_' + g, await G[g]()); }
console.log('hojas en', out, '| errores:', errs.length ? errs : 'ninguno'); await b.close();
