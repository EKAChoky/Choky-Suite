import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { assemble, coreOf } from './assemble.mjs';

const coreSource = coreOf(assemble());
const core = new Script(`${coreSource}
streamNow = () => clock.now;
({ wall: ELEMENTS.pared, draw: elDraw, normalize: sbNormalize });
`);

function setup(config = {}, obs = true) {
  const clock = { now: 0 };
  const sandbox = { TextEncoder, clock };
  if (obs) sandbox.OBS = {};
  const { wall, draw, normalize } = core.runInNewContext(sandbox);
  assert.ok(wall?.live && wall.chat && wall.alwaysOn, 'La pared debe recibir el chat y quedar visible en OBS');
  const cfg = { ...wall.defaults, kind: 'pared', ...config };
  return {
    receive(message, at = 0, kind = 'chat') {
      clock.now = at;
      wall.onLive(cfg, { kind, message });
    },
    receiveStreamerBot(message, at = 0) {
      clock.now = at;
      const event = normalize('chat', 'Twitch', { message });
      wall.onLive(cfg, event);
      wall.onLive({ ...cfg }, event); // OBS puede entregar el mismo evento a varias capas.
    },
    frame(at, override) {
      clock.now = at;
      const text = [];
      const ctx = {
        save() {},
        restore() {},
        setTransform() {},
        clearRect() {},
        fillText(emoji, x, y) {
          text.push({ emoji, x, y, size: parseFloat(this.font), glow: this.shadowColor });
        },
      };
      draw(ctx, 1920, 1080, obs ? 0 : at / 1000, { ...cfg, ...override }, true);
      return text;
    },
  };
}

const glyphs = rows => rows.map(row => row.emoji);
const reacting = (before, after) => glyphs(after.filter((row, i) => row.size > before[i].size));
const faces = Array.from('😀😃😄😁😆😅😂🙂🙃😉😊😇🥰😍🤩😘😗😚😙😋😛😜🤪😝🤑🤗🤭🤫🤔🤐🤨😐😑😶😏😒🙄😬😮😯');

test('reacciona a secuencias Unicode completas recibidas desde Streamer.bot', () => {
  const { receiveStreamerBot, receive, frame } = setup({ emojis: '🎉👍🏽👩‍💻🇪🇸1️⃣❤️©️' });
  const before = frame(0);
  assert.deepEqual(glyphs(before), ['🎉', '👍🏽', '👩‍💻', '🇪🇸', '1️⃣', '❤️', '©️']);
  receiveStreamerBot('Hola Kappa 123 # * © 👍 👩 💻 🇪');
  receive('🎉', 0, 'follow');
  assert.deepEqual(frame(200), before);
  receiveStreamerBot('¡👍🏽 👩‍💻 🇪🇸 1⃣ ❤️ 🎉!', 250);
  assert.deepEqual(reacting(before, frame(450)), ['🎉', '👍🏽', '👩‍💻', '🇪🇸', '1️⃣', '❤️']);
  assert.deepEqual(frame(1250), before);
});

test('reacciona a símbolos pictográficos sin selector de presentación emoji', () => {
  const { receive, frame } = setup({ emojis: '❤️ ☺️ ✌️ ♥️ ☀️' });
  const before = frame(0);
  receive('❤ ☺ ✌ ♥ ☀');
  assert.deepEqual(reacting(before, frame(200)), ['❤️', '☺️', '✌️', '♥️', '☀️']);
});

test('ignora dígitos, #, * y símbolos de marca sin selector emoji', () => {
  const { receive, frame } = setup({ emojis: '123 # * © ® 1️⃣ #️⃣ *️⃣ ©️ ®️' });
  const before = frame(0);
  assert.deepEqual(glyphs(before), ['1️⃣', '#️⃣', '*️⃣', '©️', '®️']);
  receive('123 # * © ®');
  assert.deepEqual(frame(200), before);
});

test('cincuenta mensajes sin emojis dejan disponible todo el cupo', () => {
  const { receive, frame } = setup({ emojis: faces.slice(0, 11).join(' ') });
  const before = frame(0);
  for (let i = 0; i < 50; i++) receive(`Hola ${i} # * © ®`);
  faces.slice(0, 11).forEach(emoji => receive(emoji));
  assert.deepEqual(reacting(before, frame(200)), faces.slice(0, 10));
});

test('limita a diez mensajes por segundo aunque OBS entregue cada evento a dos capas', () => {
  const { receiveStreamerBot, frame } = setup({ emojis: faces.slice(0, 12).join(' ') });
  const before = frame(0);
  faces.slice(0, 11).forEach(emoji => receiveStreamerBot(emoji));
  assert.deepEqual(reacting(before, frame(200)), faces.slice(0, 10));
  receiveStreamerBot(faces[11], 999);
  assert.deepEqual(frame(999), before);
  receiveStreamerBot(faces[10], 1000);
  assert.deepEqual(reacting(before, frame(1200)), [faces[10]]);
});

test('limita a treinta las celdas que reaccionan a la vez', () => {
  const { receive, frame } = setup({ emojis: faces.join(' ') });
  const before = frame(0);
  receive(faces.slice(0, 20).join(''));
  receive(faces.slice(20).join(''));
  assert.equal(before.length, 40);
  assert.equal(reacting(before, frame(200)).length, 30);
});

test('los emojis fuera de la pared no ocupan cupo de reacciones', () => {
  const { receive, frame } = setup({ emojis: '🎉' });
  const before = frame(0);
  receive(faces.join('') + '🎉');
  assert.deepEqual(reacting(before, frame(200)), ['🎉']);
});

test('limita el tamaño de los mensajes y solo envía emojis a fillText', () => {
  const { receive, frame } = setup({ emojis: '<script>alert(1)</script> Kappa 🎉' });
  const before = frame(0);
  assert.deepEqual(glyphs(before), ['🎉']);
  receive('<script>' + 'a'.repeat(160) + '🎉</script>');
  assert.deepEqual(frame(200), before);
  receive('<script>alert(1)</script>🎉', 200);
  assert.deepEqual(reacting(before, frame(400)), ['🎉']);
  assert.deepEqual(glyphs(frame(400)), ['🎉']);
});

test('la vista previa usa la rejilla configurada y los colores del tema', () => {
  const { frame } = setup({ columns: 2, size: 8, emojis: '🎉🔥💜' }, false);
  const before = frame(0);
  assert.equal(before[0].y, before[1].y);
  assert.ok(before[2].y > before[0].y);
  assert.ok(frame(0, { size: 10 })[0].size > before[0].size);
  assert.deepEqual(reacting(before, frame(200)), ['🎉']);
  assert.notEqual(frame(200, { tema: 'vice' })[0].glow, frame(200, { tema: 'none' })[0].glow);
});

test('el HTML de OBS incluye la pared, pide el chat y escapa la configuración', () => {
  const emojis = '</script><script>alert(1)</script>🎉';
  const html = new Script(`${coreSource}
${assemble('app/obs.js')}
obsHTML([{ cfg: { kind:'pared', emojis } }], { persist:ELEMENTS.pared.alwaysOn });
`).runInNewContext({
    TextEncoder, emojis,
    $: () => ({ addEventListener() {} }),
    document: { getElementById: () => null },
    coreSrc: () => coreSource,
    cfgRefs() {},
    mascotShapeNow: () => '',
    mascotExport: () => ({}),
    embedPasswords: () => false,
    sbCfg: {},
  });

  assert.ok(!html.includes(emojis));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.match(scripts[0][1], /ELEMENTS\.pared =/);
  const settings = scripts[1][1].split('(async()=>')[0];
  const { rows, obs } = new Script(settings + '({ rows: ROWS, obs: OBS });').runInNewContext();
  assert.equal(rows[0].cfg.emojis, emojis);
  assert.equal(obs.live, true);
  assert.equal(obs.sb.chat, true);
  assert.equal(obs.persist, true);
});
