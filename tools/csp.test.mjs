import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import { fileUrl, requireChrome, track } from './kit-helpers.mjs';
import { skip } from './proc.mjs';

const dist = 'dist/BotonesSuscripcion.html';
const nativeDir = 'dist/windows';
const native = join(nativeDir, 'resources/index.html');
const config = JSON.parse(readFileSync(join(nativeDir, 'neutralino.config.json'), 'utf8'));
// Los métodos deben poder inventariarse sin seguir alias ni evaluar expresiones.
const member = String.raw`(?:\s*\?\.)?\s*\[\s*(?:"(\w+)"|'(\w+)')\s*\]|\s*\??\.\s*(\w+)`;
const access = new RegExp(String.raw`\b(window\s*\.\s*)?Neutralino\b(?:${member})?(?:${member})?`, 'g');
function nativeMethods(source, file) {
  const methods = [];
  for (const match of source.matchAll(access)) {
    const [reference, fromWindow, nsDouble, nsSingle, nsDot, nameDouble, nameSingle, nameDot] = match;
    const namespace = nsDouble ?? nsSingle ?? nsDot;
    const name = nameDouble ?? nameSingle ?? nameDot;
    const tail = source.slice(match.index + reference.length);
    if (!namespace && fromWindow && /^\s*&&\s*window\.NL_PORT\b/.test(tail)) continue;
    if (namespace === 'init' && !name && /^\s*\(/.test(tail)) continue;
    assert.ok(name, `${file}: usa un método directo de Neutralino en vez de un alias o acceso calculado (${reference})`);
    const method = `${namespace}.${name}`;
    // events.on wraps window.addEventListener in the Neutralino client.
    if (method !== 'events.on') methods.push(method);
  }
  return methods;
}

assert.deepEqual(nativeMethods(`Neutralino?.["os"]['getPath']('temp');`, 'control'), ['os.getPath']);
for (const alias of ['const fs = Neutralino.filesystem;', 'const os = Neutralino["os"];', 'Neutralino.os[method]();']) {
  assert.throws(() => nativeMethods(alias, 'control'), /método directo de Neutralino/);
}

const methods = new Set();
for (const file of readdirSync('src', { recursive: true })) {
  if (!/\.(?:js|html)$/.test(file)) continue;
  for (const method of nativeMethods(readFileSync(join('src', file), 'utf8'), file)) methods.add(method);
}
assert.deepEqual(config.nativeAllowList.toSorted(), [...methods].sort(), 'Lista exacta de métodos nativos');
for (const mode of Object.values(config.modes)) {
  for (const method of mode.nativeAllowList ?? []) {
    assert.ok(methods.has(method), `Permiso nativo de modo no utilizado: ${method}`);
  }
}

for (const file of [dist, native]) {
  const html = readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
  const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/i.exec(html);
  assert.ok(meta, `${file}: falta la política CSP`);
  assert.ok(meta.index < html.search(/<(?:style|script)\b/i), `${file}: CSP antes de los scripts y estilos`);
  const directives = new Map(meta[1].split(';').map(part => {
    const [name, ...values] = part.trim().split(/\s+/);
    return [name, values];
  }));
  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.equal(directives.has('script-src-elem'), false, `${file}: los scripts heredan script-src`);
  assert.deepEqual(directives.get('script-src-attr'), ["'none'"]);
  for (const directive of ['object-src', 'base-uri', 'form-action']) {
    assert.deepEqual(directives.get(directive), ["'none'"], `${file}: ${directive}`);
  }
  assert.deepEqual(directives.get('style-src-attr'), ["'unsafe-inline'"]);
  assert.ok(directives.get('connect-src').includes('http://127.0.0.1:*'));
  // Consume each raw-text element whole so HTML snippets inside JS are ignored.
  const blocks = [...html.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi)];
  assert.deepEqual(blocks.filter(([, tag, attrs]) => tag === 'script' && /\s+src\s*=/i.test(attrs)).map(([, , attrs]) => attrs.trim()),
    file === native ? ['src="/js/neutralino.js"'] : []);
  for (const [tag, directive] of [['script', 'script-src'], ['style', 'style-src-elem']]) {
    const bodies = blocks.filter(([, type, attrs]) => type === tag && !/\s+src\s*=/i.test(attrs));
    assert.ok(bodies.length > 0, `${file}: bloques inline de ${tag}`);
    const hashes = bodies.map(([, , , source]) => `'sha256-${createHash('sha256').update(source).digest('base64')}'`);
    assert.deepEqual(directives.get(directive), ["'self'", ...new Set(hashes)], `${file}: ${directive}`);
  }
}
console.log('CSP y lista de permisos nativos verificadas en el build');
if (process.argv.includes('--unit')) process.exit(0);

let executablePath;
try { executablePath = requireChrome(); }
catch (error) { skip(error.message); }

const browser = track(await puppeteer.launch({ headless: true, executablePath }));
try {
  for (const file of [dist, native]) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.evaluateOnNewDocument(() => {
      window.__cspViolations = [];
      addEventListener('securitypolicyviolation', event => {
        window.__cspViolations.push([event.effectiveDirective, event.blockedURI, event.disposition]);
      });
    });
    let url = fileUrl(file);
    if (file === native) {
      // Neutralino sirve /js/neutralino.js desde la raíz de recursos. Reproduce
      // esas rutas en Chromium con los archivos reales y sin abrir un puerto.
      url = 'https://choky-native.test/';
      const resources = new Map([
        [url, { contentType: 'text/html; charset=utf-8', body: readFileSync(native) }],
        [new URL('/js/neutralino.js', url).href, { contentType: 'text/javascript', body: readFileSync(join(nativeDir, 'resources/js/neutralino.js')) }],
      ]);
      await page.setRequestInterception(true);
      page.on('request', request => {
        const resource = resources.get(request.url());
        if (resource) return request.respond(resource);
        if (/^https?:/.test(request.url())) return request.abort();
        return request.continue();
      });
    }
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    if (file === native) {
      assert.ok(await page.evaluate(() => typeof window.Neutralino?.init === 'function'), `${file}: carga el cliente Neutralino`);
    }
    assert.ok(await page.evaluate(() => typeof window.__sc?.open === 'function'), `${file}: se ejecuta el código de la app`);
    await page.click('[data-tab=rotulos]');
    assert.equal(await page.$eval('[data-page=rotulos]', element => element.hidden), false, `${file}: abre la pestaña de rótulos`);
    assert.deepEqual(errors, [], `${file}: errores de JavaScript`);
    assert.deepEqual(await page.evaluate(() => window.__cspViolations), [], `${file}: la app abre sin violaciones CSP`);

    await page.evaluate(() => {
      const script = document.createElement('script');
      script.textContent = 'window.__cspProbe = true';
      document.body.append(script);
    });
    assert.equal(await page.evaluate(() => window.__cspProbe), undefined, `${file}: el script sin hash queda bloqueado`);
    await page.waitForFunction(() => window.__cspViolations.length > 0);
    assert.deepEqual(await page.evaluate(() => window.__cspViolations), [['script-src-elem', 'inline', 'enforce']], file);
    await page.close();
    console.log(`${file}: Chromium carga la app sin violaciones CSP y bloquea el script sin hash`);
  }
} finally {
  await browser.close();
}
