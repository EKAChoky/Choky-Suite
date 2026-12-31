import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { assemble } from './assemble.mjs';

const source = assemble('app/ssn-estilo.js');
const { ssnCss, ssnUrl, ssnPreviewHtml, SSN_LAYOUTS } = runInNewContext(
  `${source}\n({ ssnCss, ssnUrl, ssnPreviewHtml, SSN_LAYOUTS })`, { URL, URLSearchParams, btoa });

const style = {
  font: 'Georgia', size: 26, textColor: 'rgb(16, 32, 48)', nameColor: '#CAFE01',
  bubbleColor: '#192133', borderColor: '#ABC', radius: 18, animation: 'zoom',
  shadow: true, maxWidth: 420
};

test('genera CSS con las opciones válidas y acotadas', () => {
  const css = ssnCss(style);
  for (const value of ['Georgia', '26px', '#102030', '#cafe01', '#192133', '#aabbcc',
    '18px', '420px', 'choky-ssn-zoom', 'box-shadow: 0']) assert.ok(css.includes(value), value);
  assert.equal(ssnCss({ size: 2000, radius: -1, maxWidth: Infinity }), ssnCss());
  assert.match(ssnCss({ animation: 'none', shadow: false }), /animation: none/);
});

test('descarta cada valor capaz de inyectar CSS o cerrar una etiqueta', () => {
  for (const key of Object.keys(style)) {
    for (const value of ['red; color: lime', '#123456}', 'url(https://example.invalid)',
      "Arial'", '#123456</style>', '@import "other.css"', 'rgb(1, 2, 999)', 'constructor']) {
      assert.equal(ssnCss({ [key]: value }), ssnCss(), `${key}: ${value}`);
    }
  }
  const fake = { toString() { throw new Error('No debe convertir objetos'); } };
  assert.equal(ssnCss({ font: fake, size: fake, textColor: fake }), ssnCss());
});

test('codifica para el decodificador documentado de SSN con alfabeto URL-safe', () => {
  for (const css of [ssnCss(style), '/* Ñ ❤ ~ % */ .message { width: 70%; }']) {
    const link = ssnUrl('https://example.invalid/dock.html?session=demo&compact&label=A%20B#vista', css);
    const encoded = new URL(link).searchParams.get('cssb64');
    assert.match(encoded, /^[A-Za-z0-9_-]+$/);
    assert.equal(decodeURIComponent(atob(encoded)), css);
    assert.equal(decodeURIComponent(Buffer.from(encoded, 'base64url').toString()), css);
    assert.ok(link.includes('?session=demo&compact&label=A%20B&cssb64='));
    assert.ok(link.endsWith('#vista'));
  }
  const base = 'http://localhost:8080/featured.html';
  const url = ssnUrl(base, ssnCss());
  assert.ok(url.startsWith(`${base}?cssb64=`));
  assert.equal(ssnUrl(`${url}&b64css=viejo`, ssnCss()), url);
});

test('rechaza URL relativa, protocolo incorrecto, host inválido y credenciales de URL', () => {
  for (const url of ['', '/dock.html', '//example.invalid/dock.html', 'https:example.invalid',
    'https:///example.invalid', 'https://bad host', 'https://bad\nhost', 'https://ex\\ample.invalid',
    'file:///dock.html', 'javascript:alert(1)', 'https://user@example.invalid',
    'https://user:pass@example.invalid', 'https://@example.invalid']) {
    assert.throws(() => ssnUrl(url, ssnCss()), { name: 'TypeError' }, url);
  }
});

test('crea muestras de texto en un DOM nuevo con exactamente el CSS exportado', () => {
  class Element {
    children = [];
    dataset = {};
    textContent = '';
    constructor(tagName) { this.tagName = tagName; }
    append(...children) { this.children.push(...children); }
    set innerHTML(_) { assert.fail('El texto de muestra debe usar textContent'); }
  }
  const doc = { createElement: tag => new Element(tag) };
  const { html, css } = ssnPreviewHtml(style, doc);
  assert.equal(css, ssnCss(style));
  const nodes = node => [node, ...node.children.flatMap(nodes)];
  const elements = nodes(html);
  const chat = elements.find(node => node.id === 'chatcontainer');
  assert.equal(chat.children.length, 4);
  assert.deepEqual(nodes(chat).map(n => n.dataset.iconName).filter(Boolean), ['twitch', 'kick', 'youtube', 'tiktok']);
  assert.ok(elements.find(node => node.className === 'reaction').children[0].textContent);
  assert.ok(elements.find(node => node.id === 'newmessage').children.some(n => n.className === 'hl-message' && n.textContent));
  assert.ok(elements.every(node => node.tagName !== 'script'));
});

test('cada diseño de chat produce CSS distinto y conserva la URL de sesión', () => {
  const outputs = Object.entries(SSN_LAYOUTS).map(([layout,[,,defaults]])=>ssnCss({layout,...defaults}));
  assert.equal(new Set(outputs).size,5);
  assert.match(outputs[1],/background: transparent !important/);
  for (const css of outputs) {
    const url=new URL(ssnUrl('https://example.invalid/featured.html?session=demo',css));
    assert.equal(url.searchParams.get('session'),'demo');
    assert.equal(decodeURIComponent(atob(url.searchParams.get('cssb64'))),css);
  }
});

test('URL de OBS conserva sesión codificada, opciones repetidas y fragmento sin duplicar estilos',()=>{
  const base='https://socialstream.ninja/dock.html?session=a%2Bb%3D&compact&opt=1&opt=2&CSS=old&cssb64=old#vista';
  const out=ssnUrl(base,ssnCss());
  assert.ok(out.startsWith(base.split('&CSS')[0]+'&cssb64='));
  assert.equal(ssnUrl(out,ssnCss()),out);
  assert.ok(out.endsWith('#vista'));
  assert.throws(()=>ssnUrl('https://socialstream.ninja/admin.html?session=demo',''),/administración/);
});
