import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openApp } from './kit-helpers.mjs';

const probe = async () => {
    previewFrames.onHide();
    await document.fonts.load('900 30px Rajdhani');
    cv.width = 1280;
    cv.height = 720;
    const c = kitResolve({ ...ELEMENTS.texto3d.defaults, kind: 'texto3d', bg: 'alpha' });
    const cached = typeof preview3dFrame === 'function';
    const badge = $('pvCacheStatus');
    const states = new Map();
    let renders = 0;
    const draw = ELEMENTS.texto3d.draw;
    ELEMENTS.texto3d.draw = (...args) => { renders++; return draw(...args); };
    const pass = async () => {
      const before = renders;
      let ms = 0;
      for (let i = 0; i <= 240; i++) {
        await new Promise(requestAnimationFrame);
        const now = performance.now(), t = i / 60;
        if (!cached || !preview3dFrame(ctx, cv.width, cv.height, t, c, 4, now, true))
          elDraw(ctx, cv.width, cv.height, t, c, false);
        states.set(badge.dataset.state, badge.textContent);
        ms += performance.now() - now;
      }
      return { draws: renders - before, ms: Math.round(ms) };
    };
    if (cached) preview3dFrame(ctx, cv.width, cv.height, 0, c, 4, performance.now() - 200, true);
    const warm = await pass();
    const repeat = await pass();
    const bytes = cached ? preview3d.bytes : null;
    const checks = {
      statusPlayback: states.get('live') === 'Renderizado en tiempo real'
        && /^Generando caché… \d+ %$/.test(states.get('warming'))
        && states.get('ready') === 'Caché lista' && !cv.contains(badge)
    };
    if (cached) {
      const t = 1, now = performance.now();
      const oldKey = preview3d.key, before = renders;
      preview3dFrame(ctx, cv.width, cv.height, t, { ...c, v_in: 0 }, 4, now, true);
      checks.volume = oldKey === preview3d.key && renders === before && badge.dataset.state === 'ready';
      const pixels = ctx.getImageData(0, 0, cv.width, cv.height).data;
      elDraw(ctx, cv.width, cv.height, t, c, false);
      const direct = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let maxDifference = 0, translucent = 0;
      for (let i = 0; i < pixels.length; i++) {
        maxDifference = Math.max(maxDifference, Math.abs(pixels[i] - direct[i]));
        if (i % 4 === 3 && pixels[i] > 0 && pixels[i] < 255) translucent++;
      }
      checks.alpha = pixels[3] === 0 && translucent > 0 && maxDifference <= 2;
      const oldBitmap = [...preview3d.frames.values()].find(Boolean).bitmap;
      const changed = { ...c, mat: 'neon' };
      checks.debounce = !preview3dFrame(ctx, cv.width, cv.height, t, changed, 4, now, true)
        && preview3d.frames.size === 0 && oldBitmap.width === 0 && badge.dataset.state === 'live';
      const newest = { ...changed, mat: 'metal', texto: 'FINAL' };
      preview3dFrame(ctx, cv.width, cv.height, t, newest, 4, now + 50, true);
      checks.obsolete = !preview3dFrame(ctx, cv.width, cv.height, t, newest, 4, now + 180, true)
        && preview3d.frames.size === 0;
      preview3dFrame(ctx, cv.width, cv.height, t, newest, 4, now + 240, true);
      checks.resume = preview3d.frames.size === 1 && badge.dataset.state === 'warming';
      preview3d.bytes = PREVIEW_3D_LIMIT;
      preview3dFrame(ctx, cv.width, cv.height, t + 0.1, newest, 4, now + 260, true);
      checks.budget = preview3d.overBudget && preview3d.bytes === 0 && preview3d.frames.size === 0
        && badge.dataset.state === 'unavailable' && badge.textContent.includes('límite de memoria');
      hidePreview('efectos');
      checks.hide = preview3d.key === null && preview3d.bytes === 0 && badge.hidden;
      const image = new OffscreenCanvas(100, 100);
      const logoContext = image.getContext('2d');
      logoContext.fillRect(20, 20, 60, 60);
      ASSET_IMGS.previewTestLogo = image;
      const logo = kitResolve({ ...ELEMENTS.logo3d.defaults, kind: 'logo3d', img_logo3d: 'previewTestLogo', bg: 'alpha' });
      preview3dFrame(ctx, cv.width, cv.height, t, logo, 4, now, true);
      preview3dFrame(ctx, cv.width, cv.height, t, logo, 4, now + 200, true);
      checks.logo = preview3d.frames.size === 1 && preview3d.bytes > 0;
      ASSET_ANIM.previewTestLogo = { frames: [image, image] };
      checks.animatedLogoBypass = !preview3dFrame(ctx, cv.width, cv.height, t, logo, 4, now + 220, true)
        && preview3d.frames.size === 0;
    }
    return { checks, cached, webgl: window.__t3ok === true, warm, repeat,
      bytes };
};
const html = fs.readFileSync('dist/BotonesSuscripcion.html', 'utf8');
const fixture = path.resolve(`dist/preview3d-test-${process.pid}.html`);
assert.ok(html.includes('const previewFrames ='));
fs.writeFileSync(fixture, html.replace('const previewFrames =', () => `window.measurePreview3d = ${probe.toString()};\nconst previewFrames =`));
process.env.APP_HTML = fixture;
let browser;
try {
  const app = await openApp(path.resolve('test-out/preview3d'), {}, { bypassCSP: true });
  browser = app.browser;
  const result = await app.page.evaluate(() => window.measurePreview3d());
  console.log(JSON.stringify(result));
  assert.equal(result.webgl, true);
  assert.equal(result.cached, true);
  assert.equal(result.repeat.draws, 0);
  for (const [name, passed] of Object.entries(result.checks)) assert.equal(passed, true, name);
} finally {
  await browser?.close();
  fs.unlinkSync(fixture);
}
