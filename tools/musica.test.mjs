import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { assemble, coreOf } from './assemble.mjs';

const source = coreOf(assemble());
const core = new Script(`${source}
streamNow = () => clock.now;
({ music: ELEMENTS.musica, normalize: sbNormalize, connect: sbConnect, draw: elDraw });
`);
const song = { title:'Luces de medianoche', artist:'Órbita Norte', position:10, duration:40, playing:true };

function setup(obs = true, config = {}) {
  const clock = { now: 1000 }, loads = [], events = [];
  let socket;
  const sandbox = {
    TextEncoder, URL, clock,
    Image: class {
      naturalWidth = 128;
      naturalHeight = 128;
      set src(value) { loads.push(value); this.onload(); }
    },
    StreamerbotClient: class {
      constructor(options) { socket = options; }
      async connect() {}
    },
  };
  if (obs) sandbox.OBS = {};
  const { music, normalize, connect, draw } = core.runInNewContext(sandbox);
  const cfg = { kind:'musica', estilo:'simple', portada:false, _nofit:true, _persist:obs, ...config };
  return {
    loads, events,
    normalize: data => normalize('musica', 'General', data),
    send(payload, at = clock.now) {
      if (!socket) connect({ src:'auto', password:'test' }, { onEvent: event => {
        events.push(event);
        music?.onLive(cfg, event);
      } });
      clock.now = at;
      socket.onData(payload);
    },
    frame(at, overrides) {
      assert.ok(music?.live && music.alwaysOn, 'Sonando ahora debe recibir eventos y quedar activo en OBS');
      clock.now = at;
      const text = [], bars = [], images = [];
      const ctx = {
        save() {}, restore() {}, setTransform() {}, clearRect() {},
        fillRect(x, y, width) { bars.push({ x, width, color:this.fillStyle }); },
        fillText(value, x, y, width) { text.push({ value, x, width, font:this.font, align:this.textAlign }); },
        drawImage(image) { images.push(image); },
      };
      draw(ctx, 1920, 1080, obs ? at / 1000 : (at-1000) / 1000, { ...cfg, ...overrides }, true);
      return { text, bars, images };
    },
  };
}

const broadcast = fields => ({ choky:'musica', ...song, ...fields });

test('normaliza los datos de música y los envía desde el WebSocket, también dentro de General.Custom', () => {
  const { normalize, send, events } = setup();
  const cover = 'https://example.com/album.webp';
  const expected = { kind:'musica', platform:'custom', cover, ...song };
  assert.deepEqual({ ...normalize({ ...song, cover }) }, expected);
  send(broadcast({ cover }));
  send({ event:{ source:'General', type:'Custom' }, data:broadcast({ cover, playing:false }) });
  assert.deepEqual(events.map(event => ({ ...event })), [expected, { ...expected, playing:false }]);
});

test('limpia los controles y recorta a 80 caracteres sin partir un carácter Unicode', () => {
  const { normalize } = setup();
  const event = normalize({ title:`  ${'🎵'.repeat(80)} final\u0000 `, artist:'\u001bÓrbita\u0085 Norte\u202e\u2067' });
  assert.equal(event.title, '🎵'.repeat(79) + '…');
  assert.equal(event.artist, 'Órbita Norte');
  assert.equal(normalize({ title:'a'.repeat(80) }).title, 'a'.repeat(80));
});

test('limita segundos, convierte NaN en cero y requiere un booleano para animar', () => {
  const { normalize } = setup();
  const invalid = normalize({ position:NaN, duration:'NaN', playing:'false' });
  assert.equal(invalid.position, 0);
  assert.equal(invalid.duration, 0);
  assert.equal(invalid.playing, false);
  const bounded = normalize({ position:-10, duration:90000 });
  assert.equal(bounded.position, 0);
  assert.equal(bounded.duration, 86400);
});

test('permite solo URLs HTTPS o datos de PNG, JPEG y WebP', () => {
  const { normalize } = setup();
  for (const cover of ['http://example.com/a.png', 'javascript:alert(1)', 'file:///local.webp',
    'data:text/html,<script>', 'data:image/svg+xml,<svg/>', 'https://', 'data:image/png;base64,@@@@']) {
    assert.equal(normalize({ cover }).cover, '', cover.slice(0, 45));
  }
  for (const cover of ['https://example.com/a.webp', 'data:image/jpeg;base64,/9g=', 'data:image/webp,%52%49%46%46']) {
    assert.equal(normalize({ cover }).cover, cover);
  }
});

test('limita los datos de portada a 128 KiB decodificados', () => {
  const { normalize } = setup();
  const limit = 128 * 1024;
  const base64Cover = size => 'data:image/png;base64,' + Buffer.alloc(size).toString('base64');
  const percentCover = size => 'data:image/webp,' + '%52'.repeat(size);
  for (const cover of [base64Cover, percentCover]) {
    const atLimit = cover(limit);
    assert.ok(normalize({ cover:atLimit }).cover === atLimit, 'acepta 128 KiB');
    assert.ok(normalize({ cover:cover(limit + 1) }).cover === '', 'rechaza 128 KiB más un byte');
  }
});

test('interpola la barra con el reloj local, se detiene en pausa y respeta los saltos y el final', () => {
  const { send, frame } = setup();
  const ratio = at => {
    const [track, progress] = frame(at).bars;
    return progress ? progress.width / track.width : 0;
  };
  assert.equal(frame(1000).text.length, 0);
  send(broadcast(), 1000);
  assert.equal(ratio(1000), 0.25);
  assert.equal(ratio(6000), 0.375);
  assert.equal(ratio(500), 0.25);
  send(broadcast({ position:20, playing:false }), 7000);
  assert.equal(ratio(20000), 0.5);
  send(broadcast({ position:30 }), 21000);
  assert.equal(ratio(35000), 1);
  send(broadcast({ position:NaN, duration:NaN }), 36000);
  assert.equal(ratio(37000), 0);
});

test('dibuja el título y el artista como texto literal y reutiliza la imagen de portada', () => {
  const { send, frame, loads } = setup(true, { portada:true });
  const title = '<script>alert(1)</script>', artist = '<b>Órbita</b>', cover = 'https://example.com/a.png';
  send(broadcast({ title, artist, cover:'file:///local.png' }));
  assert.equal(loads.length, 0);
  assert.equal(frame(1000).images.length, 0);
  assert.equal(loads.length, 0);
  send(broadcast({ title, artist, cover }));
  const first = frame(1000), next = frame(2000);
  assert.deepEqual(first.text.map(({ value }) => value), [title, artist]);
  assert.equal(first.images.length, 1);
  assert.equal(next.images[0], first.images[0]);
  assert.deepEqual(loads, [cover]);
  assert.equal(frame(2000, { portada:false, barra:false }).images.length, 0);
  assert.equal(frame(2000, { portada:false, barra:false }).bars.length, 0);
});

test('la vista previa y la demo de OBS animan la canción de ejemplo con opciones de tema y diseño', () => {
  const preview = setup(false), obsDemo = setup(true, { demo:true });
  for (const { frame } of [preview, obsDemo]) {
    const early = frame(3000), later = frame(7000);
    assert.ok(early.text[0].value);
    assert.equal(early.text[0].value, later.text[0].value);
    assert.ok(later.bars[1].width > early.bars[1].width);
    const styled = frame(3000, { size:150, alineacion:'right', tema:'vice' });
    assert.equal(styled.text[0].align, 'right');
    assert.notEqual(styled.text[0].font, early.text[0].font);
    assert.notEqual(styled.bars[1].color, early.bars[1].color);
  }
});

test('la caja de la capa sin tarjeta reserva espacio para un título largo aunque se oculten portada y barra', () => {
  const { send, frame } = setup(true, { barra:false });
  const measurement = frame(1000, { _bbm:true }).bars[0];
  send(broadcast({ title:'M'.repeat(80) }));
  const [title] = frame(1000).text;
  assert.ok(measurement, 'La capa debe tener una caja medible en el lienzo');
  assert.ok(measurement.x <= title.x);
  assert.ok(measurement.x + measurement.width >= title.x + title.width);
});

test('el tamaño cambia el dibujo sin que Escenas compense el ajuste al encajar la capa', () => {
  const { frame } = setup(false);
  const small = {}, large = {};
  frame(1000, { _bbm:true, _bodyOut:small, size:50 });
  frame(1000, { _bbm:true, _bodyOut:large, size:160 });
  assert.ok(small.r);
  assert.deepEqual({ ...small.r }, { ...large.r });
  assert.deepEqual(frame(1000, { _bbm:true, size:50 }).bars, frame(1000, { _bbm:true, size:160 }).bars);
  assert.ok(frame(2000, { size:160 }).text[0].width > frame(2000, { size:50 }).text[0].width);
});

test('los HTML de Stream y Escenas habilitan Streamer.bot sin pedir el chat', () => {
  const sandbox = {
    TextEncoder,
    $: () => ({ addEventListener() {} }),
    document: { getElementById: () => null, querySelector: () => ({ addEventListener() {} }) },
    coreSrc: () => source,
    cfgRefs() {},
    mascotShapeNow: () => '',
    mascotExport: () => ({}),
    embedPasswords: () => false,
    sbCfg: {},
    SC: {}, window: { __sc:{} }, photo:null,
    esc: value => value,
    seJSON: JSON.stringify,
    seSceneRefs() {},
  };
  const html = new Script(`${source}
${assemble('app/obs.js')}
obsHTML([{ cfg:{ kind:'musica' } }], { persist:ELEMENTS.musica.alwaysOn });
`).runInNewContext(sandbox);
  const [, data] = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const settings = data[1].split('(async()=>')[0];
  const { rows, obs } = new Script(settings + '({ rows: ROWS, obs: OBS });').runInNewContext();
  assert.equal(rows[0].cfg.kind, 'musica');
  assert.equal(obs.live, true);
  assert.equal(obs.persist, true);
  assert.equal(obs.sb.chat, false);

  const sceneHtml = new Script(`${source}
${assemble('app/escenas-exp.js')}
function sePrep(layer) { layer._c = scPrepC(layer, layer.c); }
sceneObsHTML({ name:'Música', layers:[{ type:'el', beh:{ mode:'loop' }, c:{ kind:'musica' } }] });
`).runInNewContext({ ...sandbox });
  const [, sceneScript] = [...sceneHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const scene = new Script(sceneScript[1].split('(async()=>')[0] + 'DATA').runInNewContext();
  assert.equal(scene.S.layers[0]._c.kind, 'musica');
  assert.equal(scene.S.layers[0]._c._persist, true);
  assert.equal(scene.live, true);
  assert.equal(scene.sb.chat, false);
});
