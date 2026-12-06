// Banco manual del modo ligero (#16). Ejecutar después de node build.mjs.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WARMUP_MS = 3000;
const SAMPLE_MS = 10000;
const SCENES = [
  { name: 'Parallax', layers: 12, kinds: ['parallax'] },
  { name: 'Túneles y parallax', layers: 16, kinds: ['tunelv', 'parallax'] },
];
const SIZES = [[1920, 1080], [2560, 1440]];

async function makeScene(editor, scene, width, height) {
  return editor.evaluate(({ name, layers, kinds }, width, height) => {
    const sc = window.__sc;
    const S = sc.newScene(`${name} ${height}p`, String(width));
    Object.assign(S, { loopL: 4, bg: { type: 'none' }, guides: [] });
    sc.store().scenes[S.id] = S;
    sc.open(S.id);
    const themes = ['manada', 'vice'];
    const cameraMoves = ['lado', 'acerca', 'circulo'];
    for (let i = 0; i < layers; i++) {
      const kind = kinds[i % kinds.length];
      const L = sc.add(`el:${kind}`);
      if (!L) throw new Error(`No se pudo añadir ${kind}`);
      L.beh = { mode: 'loop' };
      L.idle = false;
      L.snd = false;
      L.op = 0.55;
      L.box = {
        x: Math.round((i % 4) * width / 6), y: Math.round((Math.floor(i / 4) % 3) * height / 4),
        w: Math.round(width / 2), h: Math.round(height / 2), rot: 0,
      };
      Object.assign(L.c, {
        tema: themes[Math.floor(i / 2) % themes.length],
        loopLen: 4, px_mov: cameraMoves[i % cameraMoves.length], px_vel: 65 + i * 6,
        tn_loop: 2, tn_cx: 25 + (i * 7) % 50,
      });
    }
    sc.save();
    return S.id;
  }, scene, width, height);
}

async function publish(editor, id, light, sleep) {
  await editor.bringToFront();
  await editor.evaluate((id, light) => {
    const lk = window.__lk;
    lk.cfg().light = light;
    window.__medirLigero = null;
    // La publicación completa puede superar el tiempo máximo de una llamada CDP.
    lk.publishScene(window.__sc.store().scenes[id]).then(
      link => { window.__medirLigero = { path: link.path }; },
      err => { window.__medirLigero = { error: err?.message || String(err) }; },
    );
  }, id, light);
  for (;;) {
    const result = await editor.evaluate(() => window.__medirLigero);
    if (result?.error) throw new Error(result.error);
    if (result?.path) return path.join(path.dirname(result.path), 'content.html');
    await sleep(1000);
  }
}

async function measure(browser, url, width, height, layers, expectedPre) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.bringToFront();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const published = await page.evaluate(() => ({
      width: document.querySelector('#c')?.width,
      height: document.querySelector('#c')?.height,
      layers: typeof DATA === 'undefined' ? 0 : DATA.S.layers.length,
      pre: typeof DATA === 'undefined' ? 0 : Object.keys(DATA.pre || {}).length,
    }));
    if (published.width !== width || published.height !== height || published.layers !== layers || published.pre !== expectedPre) {
      throw new Error(`Contenido incorrecto, se esperaba ${width}×${height}, ${layers} capas y ${expectedPre} WebM. Encontrado ${JSON.stringify(published)}`);
    }
    try {
      await page.waitForFunction((count, layers) => {
        const scene = window.__scene;
        return Number.isFinite(scene?.ms) && scene.pre === count && scene.shown.length === layers;
      }, { timeout: 60000 }, expectedPre, layers);
    } catch (error) {
      const scene = await page.evaluate(() => window.__scene);
      const reason = [...errors, ...(scene?.errors || []), error.message].join(' | ');
      throw new Error(`La escena no arrancó con todas sus capas (${scene?.shown?.length ?? 0}/${layers}) y videos (${scene?.pre ?? 0}/${expectedPre}): ${reason}`);
    }

    const result = await page.evaluate((warmup, duration, expectedPre) => new Promise(resolve => {
      const start = performance.now() + warmup;
      let sum = 0;
      let frames = 0;
      let fallback = 0;
      let previousT;
      function sample(now) {
        const scene = window.__scene;
        if (now >= start + duration) return resolve({ sum, frames, fallback, errors: scene.errors });
        if (now >= start && scene.t !== previousT && Number.isFinite(scene.ms)) {
          sum += scene.ms;
          frames++;
          if (scene.pre !== expectedPre) fallback++;
        }
        previousT = scene.t;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }), WARMUP_MS, SAMPLE_MS, expectedPre);

    errors.push(...result.errors);
    if (errors.length) throw new Error(`Error al dibujar: ${errors.join(' | ')}`);
    if (result.frames < 2 || result.frames === result.fallback) throw new Error('No se obtuvieron fotogramas suficientes con la escena lista.');
    if (result.fallback) console.warn(`  WebM pendientes de datos en ${result.fallback}/${result.frames} fotogramas de la muestra.`);
    return result.sum / result.frames;
  } finally {
    await page.close();
  }
}

async function main() {
  if (process.argv.includes('--help')) {
    console.log('node build.mjs\nCHOKY_CHROME=/ruta/a/chromium node tools/medir-ligero.mjs\nRequiere ffmpeg con libvpx-vp9. El pre-render puede tardar varios minutos.');
    return;
  }
  const app = process.env.APP_HTML || fileURLToPath(new URL('../dist/BotonesSuscripcion.html', import.meta.url));
  if (!(await fs.stat(app).catch(() => null))?.isFile()) throw new Error(`No se encuentra ${app}. Ejecuta node build.mjs o revisa APP_HTML.`);
  process.env.APP_HTML = app;
  process.env.TEST_TIMEOUT_MS ??= String(45 * 60 * 1000);
  const { fileUrl, openPC, requireChrome, sleep } = await import('./kit-helpers.mjs');
  const { onCleanup } = await import('./proc.mjs');
  requireChrome();
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'choky-medir-ligero-'));
  const removeTemp = () => fs.rm(temp, { recursive: true, force: true });
  let browser;
  let unsubscribe;
  try {
    const appErrors = [];
    const { b2, pg, VIDEO } = await openPC(path.join(temp, 'pc'), 'Editor', { errors: appErrors });
    browser = b2;
    unsubscribe = onCleanup(removeTemp);
    await pg.evaluate(dir => Object.assign(window.__lk.cfg(), { dir, server: false }), VIDEO);
    const rows = [];
    for (const [width, height] of SIZES) {
      for (const scene of SCENES) {
        const label = `${scene.name}, ${height}p, ${scene.layers} capas`;
        let step = 'preparar la escena';
        try {
          const id = await makeScene(pg, scene, width, height);
          step = 'publicar y medir sin pre-render';
          console.error(`${label} · ${step}`);
          const normal = await publish(pg, id, false, sleep);
          const before = await measure(browser, fileUrl(normal), width, height, scene.layers, 0);
          step = 'publicar y medir con pre-render (puede tardar varios minutos)';
          console.error(`${label} · ${step}`);
          const light = await publish(pg, id, true, sleep);
          const after = await measure(browser, fileUrl(light), width, height, scene.layers, scene.layers);
          rows.push({
            escena: scene.name, resolución: `${width}×${height}`,
            'ms sin pre': +before.toFixed(3), 'ms con pre': +after.toFixed(3),
            'mejora %': before > 0 ? +(100 * (before - after) / before).toFixed(2) : null,
          });
        } catch (error) {
          throw new Error(`${label} · ${step}: ${[error.message, ...appErrors].join(' | ')}`);
        }
      }
    }
    console.log(JSON.stringify(rows, null, 2));
    console.table(rows);
  } finally {
    try {
      await browser?.close();
    } finally {
      unsubscribe?.();
      await removeTemp();
    }
  }
}

main().catch(error => {
  console.error(`medir-ligero: ${error.message}`);
  process.exitCode = 1;
});
