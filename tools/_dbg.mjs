import fs from 'fs';
import { openApp } from './kit-helpers.mjs';
const { browser, page } = await openApp('test-out/dbg');
const [kinds, times, tema] = [process.argv[2].split(','), process.argv[3].split(',').map(Number), process.argv[4] || ''];
const d = await page.evaluate(async (kinds, times, tema) => { for (const f of ['Rajdhani','Inter']) for (const w of [700,800,900]) try { await document.fonts.load(`${w} 30px "${f}"`); } catch (e) {}
  const cw = 400, ch = 225, cv = document.createElement('canvas'); cv.width = cw * times.length; cv.height = ch * kinds.length; const x = cv.getContext('2d'); x.fillStyle = '#556'; x.fillRect(0, 0, cv.width, cv.height);
  kinds.forEach((k, r) => { const K = window.__kit.KIT[ELEMENTS[k].tab]; const c = __kitResolve(Object.assign({ aspect: '16:9', scale: 1, font: 'Rajdhani' }, K.cfg(k), { bg: 'alpha' }, tema ? { tema } : {}));
    times.forEach((t, i) => { const o = new OffscreenCanvas(1280, 720); elDraw(o.getContext('2d'), 1280, 720, t, c, true); x.drawImage(o, i * cw, r * ch, cw, ch); x.fillStyle = '#fff'; x.font = '13px Inter'; x.fillText(k + ' ' + t, i * cw + 4, r * ch + 14); }); });
  return cv.toDataURL(); }, kinds, times, tema);
fs.writeFileSync('test-out/dbg/sheet.png', Buffer.from(d.split(',')[1], 'base64')); await browser.close();
