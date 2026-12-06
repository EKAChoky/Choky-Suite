import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { assemble, coreOf } from './assemble.mjs';

// El HTML de OBS incrusta este mismo motor. El reloj en vivo se mantiene
// independiente del tiempo del vídeo para poder comprobar las dos rutas.
const core = new Script(`${coreOf(assemble())}
streamNow = () => clock.now;
({ chat: ELEMENTS.chatbox, draw: elDraw, live: LIVE });
`);

function setup(obs = false) {
  const clock = { now: 1000 };
  const sandbox = {
    TextEncoder, clock,
    OffscreenCanvas: class {
      getContext() { return { fillText() {} }; }
    },
  };
  if (obs) sandbox.OBS = {};
  const { chat, draw, live } = core.runInNewContext(sandbox);
  const defaults = { ...chat.defaults, kind: 'chatbox', _nofit: true };
  return {
    defaults,
    fields: chat.fields,
    receive(event) {
      chat.onLive(defaults, { kind: 'chat', platform: 'kick', ...event }, live);
    },
    frame(at, config) {
      clock.now = 1000 + at;
      const text = [], bubbles = [], stack = [];
      let transform = { dx: 0, dy: 0, scale: 1 }, round;
      const ctx = {
        globalAlpha: 1,
        setTransform() { transform = { dx: 0, dy: 0, scale: 1 }; },
        clearRect() {},
        save() { stack.push({ transform: { ...transform }, alpha: this.globalAlpha }); },
        restore() {
          const saved = stack.pop();
          transform = saved.transform;
          this.globalAlpha = saved.alpha;
        },
        translate(x, y) {
          transform.dx += x * transform.scale;
          transform.dy += y * transform.scale;
        },
        scale(s) { transform.scale *= s; },
        beginPath() { round = null; },
        roundRect(x, y, w, h, radius) { round = { x, y, radius }; },
        arc() {},
        moveTo() {},
        lineTo() {},
        fill() { if (round) bubbles.push({ ...round, color: this.fillStyle }); },
        stroke() {},
        createLinearGradient() { return { addColorStop() {} }; },
        drawImage() {},
        measureText(value) { return { width: value.length * 9 }; },
        fillText(value, x, y) {
          const { dx, dy, scale } = transform;
          text.push({ value, x: x * scale + dx, y: y * scale + dy, scale, alpha: this.globalAlpha });
        },
      };
      draw(ctx, 1920, 1080, obs ? 0 : at / 1000, { ...defaults, ...config }, true);
      return { text, bubbles };
    },
  };
}

test('el campo de entrada ofrece cinco opciones y conserva el deslizamiento anterior', () => {
  const { defaults, fields, frame } = setup();
  const field = fields.find(f => f.k === 'entrada');
  assert.equal(field?.t, 'select');
  assert.deepEqual(Array.from(field.opts, ([value]) => value), ['ninguna', 'lado', 'subir', 'zoom', 'fundido']);
  assert.equal(defaults.entrada, 'lado');
  assert.deepEqual(frame(40), frame(40, { entrada: undefined }));
  assert.ok(frame(40).text[0].x > frame(400).text[0].x);
});

test('cada entrada afecta al mensaje nuevo y termina en la misma posición', () => {
  const { frame } = setup();
  const name = 'pato_lucas:';
  const sample = (ms, entrada) => frame(ms, { entrada }).text.find(row => row.value === name);
  const base = sample(400, 'ninguna');
  assert.equal(base.alpha, 1);
  assert.deepEqual(sample(0, 'ninguna'), base);
  assert.ok(sample(40, 'lado').x > base.x);
  assert.ok(sample(40, 'subir').y > base.y);
  assert.ok(sample(40, 'zoom').scale < 1);
  assert.deepEqual(sample(40, 'fundido'), { ...base, alpha: 0.2 });
  for (const mode of ['lado', 'subir', 'zoom', 'fundido']) {
    assert.deepEqual(sample(400, mode), base);
  }
});

test('las burbujas tienen esquinas redondeadas y el fondo del tema', () => {
  const { frame } = setup();
  const themed = frame(400, { estilo: 'burbujas', tema: 'vice' });
  assert.equal(themed.bubbles.length, 1);
  assert.equal(themed.bubbles[0].color, 'rgba(11,8,18,0.86)');
  assert.ok(themed.bubbles[0].radius > 0);
  assert.equal(frame(400, { estilo: 'simple', tema: 'vice' }).bubbles.length, 0);
});

test('en OBS el nombre y el mensaje se dibujan como texto literal y se desvanecen', () => {
  const { receive, frame } = setup(true);
  const user = '<b>&"\'</b>';
  const message = '</script><span>&"\'</span>';
  receive({ user, message });
  const config = { entrada: 'ninguna', estilo: 'burbujas', fade: 5 };
  const visible = frame(0, config).text;
  assert.deepEqual(visible.map(row => row.value), ['K', user + ':', message]);
  assert.equal(visible.find(row => row.value === message).alpha, 1);
  assert.equal(frame(5300, config).text.find(row => row.value === message).alpha, 0.5);
  assert.deepEqual(frame(5600, config).text, []);
});
