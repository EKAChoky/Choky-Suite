import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = new URL('../src/engine/elements/directo48.js', import.meta.url);
const now = 1000;
const elements = {};
runInNewContext(readFileSync(source, 'utf8'), {
  ELEMENTS: elements,
  SAL_BOTS: '',
  streamNow: () => now,
  streamDay: () => 'día de prueba',
  clamp: (value, min, max) => Math.min(max, Math.max(min, value)),
}, { filename: source.pathname });

const { jarra } = elements;
const bits = { kind: 'bits', amount: '500' };
const otherSupports = [
  { kind: 'sub' },
  { kind: 'resub' },
  { kind: 'member' },
  { kind: 'gift', amount: '2' },
  { kind: 'giftmember', amount: '2' },
  { kind: 'giftbomb', amount: '2' },
  { kind: 'kicks', amount: '100' },
  { kind: 'superchat', amount: '$3' },
  { kind: 'supersticker', amount: '$3' },
  { kind: 'tip', amount: '$3' },
  { kind: 'follow' },
];

test('la opción Solo bits es una casilla desactivada por defecto', () => {
  assert.equal(jarra.defaults.soloBits, false);
  assert.equal(jarra.fields.find(field => field.k === 'soloBits')?.t, 'check');
});

test('Solo bits ignora otros apoyos y encola las monedas de los bits', () => {
  const config = { ...jarra.defaults, porFollow: 1, soloBits: true };
  const live = {};
  for (const event of otherSupports) {
    jarra.onLive(config, event, live);
    assert.equal(live.jar, undefined, event.kind);
  }

  jarra.onLive(config, bits, live);
  assert.equal(live.jar.n, 5);
  assert.equal(live.jar.times.length, 5);
  assert.ok(live.jar.times[0] > now, 'la jarra entra antes de que caigan las monedas');
  const firstCoins = [...live.jar.times];

  jarra.onLive(config, { kind: 'gift', amount: '2' }, live);
  assert.equal(live.jar.n, 5);
  assert.equal(live.jar.last.kind, 'bits');
  jarra.onLive(config, { kind: 'bits', amount: '100' }, live);
  assert.equal(live.jar.n, 6);
  assert.equal(live.jar.times.length, 6);
  assert.deepEqual([...live.jar.times].slice(0, 5), firstCoins);
  assert.ok(live.jar.times[5] > firstCoins[4]);

  jarra.onLive(config, { kind: 'jarra-reset' }, live);
  assert.equal(live.jar.n, 0);
  assert.equal(live.jar.times.length, 0);
});

test('la jarra acepta los apoyos habituales con Solo bits desactivada o ausente', () => {
  const { soloBits, ...legacyConfig } = jarra.defaults;
  for (const config of [jarra.defaults, legacyConfig]) {
    for (const event of [...otherSupports, bits]) {
      const live = {};
      jarra.onLive({ ...config, porFollow: 1 }, event, live);
      assert.ok(live.jar?.n > 0, event.kind);
      assert.equal(live.jar.last.kind, event.kind);
    }
  }
});
