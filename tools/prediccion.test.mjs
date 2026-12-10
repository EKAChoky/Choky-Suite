import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { assemble, coreOf } from './assemble.mjs';

const html = assemble();
const core = new Script(`${coreOf(html)}
${assemble('app/prediccion-ui.js')}
({ element: ELEMENTS.prediccion, connect:sbConnect, draw:elDraw,
   open:c => prediccionAbrir(c), close:() => prediccionCerrar(),
   resolve:i => prediccionResolver(i), reset:() => prediccionReiniciar(),
   summary:() => prediccionResumen(), keys:() => [...prediccionRonda.votos.keys()],
   listen:() => prediccionEscucharOBS(), panel:() => prediccionPanel(),
   useSceneClock:() => { streamPreviewNow = () => clock.sceneNow; } });
`);

function setup(config = {}, obs = false, globals = {}) {
  const clock = { now:1000 };
  let client, receive;
  const api = core.runInNewContext({
    clock, TextEncoder, ...(obs ? { OBS:{} } : {}),
    Date:class extends Date { static now() { return clock.now; } },
    addEventListener(name, handler) {
      assert.equal(name, 'choky-prediccion');
      receive = handler;
    },
    StreamerbotClient: class {
      constructor(options) { client = options; }
      async connect() {}
    },
    ...globals,
  });
  assert.ok(api.element?.live && api.element.chat);
  const cfg = { ...api.element.defaults, kind:'prediccion', _nofit:true, _live:true, ...config };
  api.connect({ chat:true, password:'test' }, { onEvent:event => api.element.onLive(cfg,event) });
  return {
    ...api, clock, cfg,
    open:() => api.open(cfg),
    chat(message, user = 'Pat', source = 'Twitch') {
      const type = source === 'YouTube' ? 'Message' : 'ChatMessage';
      client.onData({ event:{ source, type }, data:{ user:{ name:user }, message } });
    },
    dispatch:(ronda, extra) => receive({ detail:{ ronda, ...extra } }),
    frame(alpha = true) {
      const text = [], bars = [], opacity = [];
      const ctx = {
        globalAlpha:1,
        save() {}, restore() {}, setTransform() {}, clearRect() {},
        beginPath() {}, roundRect() {},
        fill() { opacity.push(this.globalAlpha); },
        stroke() { opacity.push(this.globalAlpha); },
        fillRect(...rect) { bars.push(rect); opacity.push(this.globalAlpha); },
        measureText: value => ({ width:[...value].length * 12 }),
        fillText(value) { text.push(value); opacity.push(this.globalAlpha); },
      };
      api.draw(ctx, 1920, 1080, 1, cfg, alpha);
      return { text, bars, opacity };
    },
  };
}

test('contabiliza un voto por nombre y plataforma y muestra barras y porcentajes', () => {
  const { open, chat, summary, frame } = setup();
  assert.equal(open(), true);
  chat('!1');
  chat('!1', 'PAT');
  chat('!2', 'Pat', 'YouTube');
  chat('!2', 'Alba');
  for (const message of ['1', '!0', '!3', '!2 hola', '!12', '<b>!1</b>']) chat(message, 'Invitado');
  assert.deepEqual([...summary().cuentas], [1, 2]);
  const { text, bars } = frame();
  for (const value of ['33 %', '67 %']) assert.ok(text.includes(value));
  assert.ok(text.some(value => value.includes('3 votos')));
  assert.equal(bars.length, 2);
  assert.equal(bars[1][2], bars[0][2] * 2);
  chat('!1', 'Pat', 'YouTube');
  assert.deepEqual([...summary().cuentas], [2, 1]);
});

test('expira justo al terminar la cuenta atrás de 60 s o la duración configurada', () => {
  for (const [config, duration] of [[{}, 60000], [{ dur:3 }, 3000]]) {
    const { open, chat, clock, summary, frame } = setup(config);
    chat('!1');
    assert.equal(summary(), null);
    open();
    assert.equal(summary().fin, clock.now + duration);
    assert.ok(frame().text.some(value => value.includes(`${duration / 1000} s`)));
    clock.now += duration - 1;
    chat('!1');
    clock.now++;
    chat('!2');
    assert.equal(summary().fase, 'cerrada');
    assert.deepEqual([...summary().cuentas], [1, 0]);
  }
});

test('Escenas muestra el tiempo que queda para votar aunque su reloj de vista previa esté atrasado', () => {
  const { open, clock, frame, chat, summary, useSceneClock } = setup({ dur:3 });
  clock.sceneNow = clock.now - 30000;
  useSceneClock();
  open();
  assert.equal(summary().fin,4000);
  clock.now += 2000;
  assert.ok(frame().text.includes('Abierta · 1 s · 0 votos'));
  chat('!1');
  clock.now += 1000;
  chat('!2');
  assert.deepEqual([...summary().cuentas], [1, 0]);
  assert.ok(frame().text.includes('Cerrada · 1 voto'));
});

test('sin ronda no dibuja en directo ni en OBS, incluso después de Reiniciar', () => {
  const editor = setup({ bg:'#000000' }), overlay = setup({ _live:false }, true);
  overlay.listen();
  assert.deepEqual(editor.frame(false).opacity, []);
  assert.deepEqual(overlay.frame().opacity, []);
  editor.open();
  overlay.dispatch(editor.summary());
  assert.ok(editor.frame().opacity.length);
  assert.ok(overlay.frame().opacity.length);
  editor.reset();
  overlay.dispatch(editor.summary());
  assert.deepEqual(editor.frame(false).opacity, []);
  assert.deepEqual(overlay.frame().opacity, []);
});

test('la configuración de vista previa muestra una tarjeta atenuada sin ronda', () => {
  const { frame } = setup({ _live:false });
  const { text, opacity } = frame();
  assert.ok(text.includes('¿Qué pasará en la próxima partida?'));
  assert.ok(opacity.length && opacity.every(value => value > 0 && value < 1));
});

test('cierra, resuelve la opción elegida y reinicia sin arrastrar los votos', () => {
  const { open, close, chat, resolve, reset, summary, frame } = setup();
  open();
  chat('!1');
  assert.equal(open(), false);
  assert.equal(resolve(1), false);
  close();
  chat('!2');
  assert.deepEqual([...summary().cuentas], [1, 0]);
  assert.equal(summary().ganadora, null);
  assert.ok(!frame().text.some(value => value.includes('★')));
  assert.equal(resolve(2), false);
  assert.equal(resolve(1), true);
  assert.equal(summary().fase, 'resuelta');
  assert.equal(summary().ganadora, 1);
  assert.ok(frame().text.some(value => value.startsWith('★ !2')));
  chat('!2', 'Alba');
  assert.deepEqual([...summary().cuentas], [1, 0]);
  reset();
  assert.equal(summary(), null);
  assert.ok(!frame().text.some(value => value.includes('★')));
  open();
  assert.deepEqual([...summary().cuentas], [0, 0]);
});

test('limita opciones a cuatro y 40 caracteres', () => {
  const { open, summary } = setup({ opts:[{ t:'a'.repeat(70) }, { t:'B' }, { t:'C' }, { t:'D' }, { t:'E' }] });
  assert.equal(setup({ opts:[{ t:'Única' }, { t:'   ' }] }).open(), false);
  assert.equal(open(), true);
  assert.deepEqual([...summary().opts], ['a'.repeat(40), 'B', 'C', 'D']);
});

test('conserva hasta 100 caracteres del usuario, además de su plataforma', () => {
  const { open, chat, keys, summary } = setup();
  const prefix = 'a'.repeat(99);
  open();
  chat('!1', prefix + 'X1', 'YouTube');
  chat('!2', prefix + 'Y1', 'YouTube');
  chat('!2', prefix + 'X2', 'YouTube');
  assert.deepEqual([...keys()], ['yt:' + prefix + 'x', 'yt:' + prefix + 'y']);
  assert.deepEqual([...summary().cuentas], [0, 2]);
});

test('limita la ronda a 5000 votantes y permite actualizar un voto existente', () => {
  const { open, chat, keys, summary } = setup();
  const long = 'a'.repeat(100);
  open();
  chat('!1', long + 'X');
  for (let i = 1; i <= 5000; i++) chat('!1', `votante${i}`);
  chat('!2', long + 'Y');
  assert.equal(keys().length, 5000);
  assert.deepEqual([...summary().cuentas], [4999, 1]);
});

test('trata __proto__ como un votante y dibuja el texto hostil literalmente', () => {
  const label = '<img src=x onerror=alert(1)>', question = '<script>texto</script>';
  const { open, chat, frame, summary } = setup({ question, opts:[{ t:label }, { t:'B' }] });
  open();
  chat('!1', '__proto__');
  chat('!2', '__proto__');
  chat('<script>!1</script>', '<b>Pat</b>');
  assert.deepEqual([...summary().cuentas], [0, 1]);
  assert.ok(frame().text.includes(question));
  assert.ok(frame().text.some(value => value.includes(label)));
  assert.ok(!frame().text.some(value => value.includes('__proto__') || value.includes('<b>Pat</b>')));
});

test('OBS reproduce el estado agregado y su cierre automático', () => {
  const editor = setup(), overlay = setup({}, true);
  overlay.listen();
  editor.open();
  editor.chat('!2');
  overlay.dispatch(editor.summary());
  overlay.chat('!1');
  assert.deepEqual(overlay.frame(), editor.frame());
  overlay.clock.now += 60000;
  assert.ok(overlay.frame().text.some(value => value.includes('Cerrada')));
  editor.close();
  editor.resolve(1);
  overlay.dispatch(editor.summary());
  assert.ok(overlay.frame().text.some(value => value.startsWith('★ !2')));
});

const resolved = { question:'¿Resultado?', opts:['A','B'], cuentas:[1,2], fase:'resuelta', fin:61000, ganadora:1 };
for (const [reason, invalid] of [
  ['menos de dos opciones', { opts:['A'], cuentas:[1], ganadora:0 }],
  ['más de cuatro opciones', { opts:['A','B','C','D','E'], cuentas:[1,2,0,0,0] }],
  ['fase inválida', { fase:'pendiente' }],
  ['fin NaN', { fin:NaN }],
  ['cuentas no enteras', { cuentas:[1.5,2] }],
  ['cuentas negativas', { cuentas:[-1,2] }],
  ['suma por encima de 5000', { cuentas:[2500,2501] }],
  ['ganadora inválida', { ganadora:2 }],
]) {
  test(`OBS descarta una ronda con ${reason}`, () => {
    const overlay = setup({}, true);
    overlay.listen();
    overlay.dispatch(resolved);
    const valid = overlay.frame();
    assert.ok(valid.text.includes('¿Resultado?'));
    overlay.dispatch({ ...resolved, question:'Otra ronda', ...invalid });
    assert.deepEqual(overlay.frame(), valid);
  });
}

test('OBS ignora propiedades __proto__ adicionales en el evento y en la ronda', () => {
  const overlay = setup({}, true);
  overlay.listen();
  overlay.dispatch({ ...resolved, ['__proto__']:{ question:'Ignorar' } },
    { ['__proto__']:{ ronda:null } });
  const { text } = overlay.frame();
  assert.ok(text.includes('¿Resultado?'));
  assert.ok(text.some(value => value.startsWith('★ !2')));
});

function setupPanel(config, confirm = () => assert.fail('Confirmación inesperada')) {
  class Node {
    children = [];
    events = {};
    set innerHTML(_) { assert.fail('El panel debe usar texto plano'); }
    setAttribute() {}
    addEventListener(type, fn) { this.events[type] = fn; }
    append(...children) { this.children.push(...children); }
    click() { assert.ok(!this.disabled); this.events.click(); }
  }
  let life, panel, socket, chatClient;
  let nextTimer = 0;
  const timers = new Map(), requests = [];
  const { cfg, summary, clock, panel:makePanel } = setup(config,false,{
    document:{ createElement:() => new Node() },
    window:{ confirm },
    addTabLife:(_, hooks) => { life = hooks; },
    sbCfg:{ password:'test' }, SB_TXT:{}, obsCfg:{}, replay() {},
    setTimeout(fn, delay) { timers.set(++nextTimer,{ fn, at:clock.now + delay }); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
    StreamerbotClient: class {
      disconnectCalls = 0;
      constructor(options) { this.options = options; chatClient = this; }
      async connect() {}
      disconnect() { this.disconnectCalls++; }
    },
    WebSocket: class {
      readyState = 1;
      constructor() { socket = this; }
      close() {}
      receive(op,d) { this.onmessage({ data:JSON.stringify({ op,d }) }); }
      send(raw) {
        const { op,d } = JSON.parse(raw);
        if (op !== 6) return;
        requests.push(d.requestData);
        this.receive(7,{ requestId:d.requestId, requestStatus:{ result:true } });
      }
    },
  });
  async function advance(ms) {
    const end = clock.now + ms;
    while (true) {
      const next = [...timers].sort((a,b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > end) break;
      const [id,{ fn, at }] = next;
      clock.now = at;
      timers.delete(id);
      fn();
      await new Promise(setImmediate);
    }
    clock.now = end;
  }
  const update = makePanel();
  update({ after:node => { panel = node; } },cfg,() => cfg);
  life.onShow();
  const [actions, winners, roundStatus] = panel.children;
  const [connect, connectObs, open, close, reset] = actions.children;
  return { cfg, summary, advance, requests, winners, roundStatus, connect, connectObs, open, close, reset, life,
    socket:() => socket, chatClient:() => chatClient };
}

test('el panel usa los ajustes actuales y envía a OBS los botones y el recuento sin datos del chat', async () => {
  const { cfg, summary, advance, requests, winners, connect, connectObs, open, close, reset, life, socket, chatClient } = setupPanel();
  connect.click();
  connectObs.click();
  socket().receive(0,{});
  socket().receive(2,{});
  await advance(200);
  assert.equal(requests.at(-1).requestData.event_data.ronda,null);

  cfg.question = '¿Funciona <b>literal</b>?';
  cfg.opts = [{ t:'<img src=x>' },{ t:'B' }];
  open.click();
  assert.equal(summary().question,cfg.question);
  assert.equal(close.disabled,false);
  assert.ok(winners.children[0].disabled);
  assert.equal(winners.children[0].textContent,'Resolver con opción 1 · <img src=x>');
  life.onHide();
  assert.equal(chatClient().disconnectCalls,0);
  chatClient().options.onData({ event:{ source:'Twitch', type:'ChatMessage' }, data:{ user:{ name:'<b>Pat</b>' }, message:'!2' } });
  await advance(200);
  const { vendorName, requestType, requestData } = requests.at(-1);
  assert.equal(vendorName,'obs-browser');
  assert.equal(requestType,'emit_event');
  assert.equal(requestData.event_name,'choky-prediccion');
  assert.deepEqual(requestData.event_data.ronda.cuentas,[0,1]);
  assert.ok(!JSON.stringify(requestData).includes('<b>Pat</b>'));

  life.onShow();
  close.click();
  assert.equal(winners.children[1].disabled,false);
  winners.children[1].click();
  await advance(200);
  assert.equal(requests.at(-1).requestData.event_data.ronda.ganadora,1);
  reset.click();
  await advance(200);
  assert.equal(requests.at(-1).requestData.event_data.ronda,null);
  life.onHide();
  assert.equal(chatClient().disconnectCalls,1);
});

test('el panel cierra al vencer el plazo y publica el cierre en OBS', async () => {
  const { advance, requests, winners, roundStatus, connectObs, open, close, socket } = setupPanel({ dur:1 });
  connectObs.click();
  socket().receive(0,{});
  socket().receive(2,{});
  open.click();
  await advance(999);
  assert.ok(open.disabled);
  assert.equal(requests.at(-1).requestData.event_data.ronda.fase,'abierta');
  await advance(1);
  assert.equal(open.disabled,false);
  assert.ok(close.disabled);
  assert.equal(winners.children[0].disabled,false);
  assert.equal(roundStatus.textContent,'Predicción cerrada.');
  await advance(200);
  assert.equal(requests.at(-1).requestData.event_data.ronda.fase,'cerrada');
});

test('Abrir conserva una ronda cerrada sin resolver hasta confirmar que se descarta', () => {
  const messages = [];
  let accept = false;
  const { cfg, summary, open, close, winners } = setupPanel({}, message => {
    messages.push(message);
    return accept;
  });
  open.click();
  close.click();
  const previous = summary();
  cfg.question = '¿Nueva ronda?';
  open.click();
  assert.deepEqual(summary(),previous);
  assert.equal(winners.children[0].disabled,false);
  assert.equal(messages.length,1);
  assert.match(messages[0],/descartar/i);
  accept = true;
  open.click();
  assert.equal(messages.length,2);
  assert.equal(summary().question,cfg.question);
  close.click();
  winners.children[0].click();
  open.click();
  assert.equal(messages.length,2);
});
