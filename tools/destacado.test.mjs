import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { assemble, coreOf } from './assemble.mjs';

const core = new Script(`${coreOf(assemble())}
${assemble('app/destacado-ui.js')}
streamNow = () => clock.now;
({ element: ELEMENTS.destacado, connect: sbConnect, draw: elDraw,
   recent: () => destacadoChat, pin: entry => destacadoFijar(entry), remove: () => destacadoQuitar(),
   panel: destacadoPanel, listen: () => destacadoEscucharOBS() });
`);

function setup(config = {}, obs = false, globals = {}) {
  const clock = { now: 1000 }, events = [];
  let client;
  const api = core.runInNewContext({
    clock, TextEncoder,
    ...(obs ? { OBS:{} } : {}),
    StreamerbotClient: class {
      disconnectCalls = 0;
      constructor(options) { this.options = options; client = this; }
      async connect() {}
      disconnect() { this.disconnectCalls++; }
    },
    ...globals,
  });
  assert.ok(api.element?.live, 'Mensaje destacado debe recibir eventos en directo');
  const cfg = { kind:'destacado', _nofit:true, _live:true, ...config };
  api.connect({ chat:true, password:'test' }, { onEvent:event => {
    events.push(event);
    api.element.onLive(cfg, event);
  } });
  return {
    ...api, clock, events,
    chatClient: () => client,
    chat(message, user = 'Pat', platform = 'Twitch') {
      client.options.onData({ event:{ source:platform, type:'ChatMessage' }, data:{ user:{ name:user }, message } });
    },
    send: payload => client.options.onData(payload),
    frame(at) {
      clock.now = at;
      const text = [];
      const ctx = {
        globalAlpha:1,
        save() {}, restore() {}, setTransform() {}, clearRect() {},
        beginPath() {}, roundRect() {}, fill() {}, stroke() {},
        measureText: value => ({ width:[...value].length * 16 }),
        fillText(value) { text.push({ value, opacity:this.globalAlpha }); },
      };
      api.draw(ctx, 1920, 1080, at / 1000, cfg, true);
      return text;
    },
  };
}

const values = frame => frame.map(({ value }) => value);

test('conserva 30 mensajes recientes y muestra el seleccionado, aunque llegue otro', () => {
  const { chat, recent, pin, frame } = setup();
  for (let i = 1; i <= 31; i++) chat('Mensaje ' + i);
  assert.equal(recent().length, 30);
  assert.equal(recent().at(-1).message, 'Mensaje 2');
  assert.deepEqual(frame(1000), []);
  pin(recent()[2]);
  chat('Mensaje nuevo');
  assert.deepEqual(values(frame(1350)), ['Pat', 'Mensaje 29']);
});

test('anima la entrada y expira tras 12 segundos o la duración configurada', () => {
  for (const [config, end] of [[{}, 13000], [{ dur:3 }, 4000]]) {
    const { chat, recent, pin, frame } = setup(config);
    chat('Hola');
    pin(recent()[0]);
    assert.ok(frame(1100)[0].opacity < 1);
    assert.equal(frame(1300)[0].opacity, 1);
    assert.ok(frame(end - 100)[0].opacity < 1);
    assert.deepEqual(frame(end), []);
  }
});

test('Quitar inicia la salida y permite destacar el mismo mensaje otra vez', () => {
  const { chat, recent, pin, remove, frame } = setup();
  chat('Hola');
  pin(recent()[0]);
  frame(1800);
  remove();
  assert.ok(frame(1900)[0].opacity < 1);
  assert.deepEqual(frame(2100), []);
  pin(recent()[0]);
  assert.deepEqual(values(frame(2400)), ['Pat', 'Hola']);
});

test('recorta y ajusta el mensaje saneado a varias líneas de canvas', () => {
  const { element, recent, pin, frame } = setup();
  const event = { kind:'chat', user:'  Pat\u0000  ', platform:'kick', message:'hola '.repeat(40) };
  element.onLive({}, event);
  element.onLive({}, event); // La misma emisión puede alcanzar varias capas.
  assert.equal(recent().length, 1);
  assert.equal(recent()[0].platform, 'kick');
  assert.equal(recent()[0].message, 'hola '.repeat(32));
  pin(recent()[0]);
  const [name, ...lines] = values(frame(1400));
  assert.equal(name, 'Pat');
  assert.ok(lines.length > 1);
  assert.equal(lines.join(' '), 'hola '.repeat(32).trim());
});

test('ajusta los enlaces largos sin perder texto entre líneas', () => {
  const { chat, recent, pin, frame } = setup();
  const message = 'https://example.com/' + 'a'.repeat(112);
  chat(message);
  pin(recent()[0]);
  const [, ...lines] = values(frame(1400));
  assert.ok(lines.length > 1);
  assert.equal(lines.join(''),message);
});

test('Streamer.bot divulga destacar al elemento de OBS y el canvas recibe texto literal', () => {
  const { send, events, recent, frame } = setup({ _persist:true }, true);
  const message = '<script>texto</script> https://example.com', user = '<b>Pat</b>';
  send({ choky:'destacar', user, message });
  assert.deepEqual({ ...events[0] }, { kind:'destacar', platform:'custom', user, message });
  assert.deepEqual(values(frame(1500)), [user, message]);
  send({ event:{ source:'General', type:'Custom' }, data:{ kind:'destacar', user:'Ali', message:'Otro mensaje' } });
  assert.deepEqual(values(frame(1850)), ['Ali', 'Otro mensaje']);
  assert.equal(recent().length, 0);
});

function setupOverlay() {
  let receive;
  const overlay = setup({ _persist:true },true,{ addEventListener(name, handler) {
    assert.equal(name,'choky-destacado');
    receive = handler;
  } });
  overlay.listen();
  return { ...overlay, dispatch:detail => receive({ detail }) };
}

for (const [source, start] of [
  ['sbConnect', () => {
    const { send, frame } = setup({ _persist:true },true);
    return { frame, highlight:data => send({ choky:'destacar', ...data }) };
  }],
  ['choky-destacado', () => {
    const { dispatch, frame } = setupOverlay();
    return { frame, highlight:dispatch };
  }],
]) {
  test(`${source} recorta el mensaje destacado a 160 caracteres`, () => {
    const { highlight, frame } = start();
    const text = '0123456789'.repeat(16);
    highlight({ user:'Pat', message:text + ' sobra' });
    const [user, ...lines] = values(frame(1300));
    assert.equal(user, 'Pat');
    assert.equal(lines.join(''), text);
  });

  test(`${source} ignora un message que no sea string`, () => {
    const { highlight, frame } = start();
    highlight({ user:'Pat', message:'Mensaje válido' });
    assert.deepEqual(values(frame(1300)), ['Pat', 'Mensaje válido']);
    highlight({ user:'Ali', message:123 });
    assert.deepEqual(values(frame(1600)), ['Pat', 'Mensaje válido']);
  });
}

test('sbConnect elimina los controles bidi del nombre y el texto destacado', () => {
  const { send, events } = setup();
  const bidi = '\u061c\u2066\u2067\u2068\u2069';
  const message = '👩\u200d💻';
  send({ choky:'destacar', user:`P${bidi}at`, message:bidi + message });
  assert.equal(events[0].user, 'Pat');
  assert.equal(events[0].message, message);
});

function setupPanel(onRequest) {
  class Node {
    children = [];
    style = {};
    events = {};
    set innerHTML(_) { assert.fail('El panel debe usar texto plano'); }
    setAttribute() {}
    addEventListener(type, listener) { this.events[type] = listener; }
    append(...children) { this.children.push(...children); }
    prepend(child) { this.children.unshift(child); }
    get childElementCount() { return this.children.length; }
    click() { this.events.click(); }
  }
  let life, panel, obsSocket;
  const { panel:mount, chat, chatClient, frame } = setup({},false,{
    document:{ createElement:()=>new Node() },
    addTabLife:(_, hooks) => { life = hooks; },
    sbCfg:{ password:'test' },
    SB_TXT:{},
    obsCfg:{},
    setTimeout, clearTimeout,
    WebSocket: class {
      readyState = 1;
      closeCalls = 0;
      constructor() { obsSocket = this; }
      close() { this.closeCalls++; }
      receive(op,d) { this.onmessage({ data:JSON.stringify({ op,d }) }); }
      send(raw) {
        const { op,d } = JSON.parse(raw);
        if (op === 6) {
          onRequest(d);
          this.receive(7,{ requestId:d.requestId, requestStatus:{ result:true } });
        }
      }
    },
    replay() {},
  });
  const update = mount();
  const select = kind => update({ after:node => { panel = node; } },{ kind });
  select('destacado');
  life.onShow();
  const [actions,, list] = panel.children;
  const [connect, connectObs, remove] = actions.children;
  connect.click();
  connectObs.click();
  obsSocket.receive(0,{});
  obsSocket.receive(2,{ negotiatedRpcVersion:1 });
  return { life, select, chat, chatClient, frame, list, remove, obsSocket };
}

for (const [action, deactivate] of [
  ['onHide', ({ life }) => life.onHide()],
  ['deseleccionar destacado', ({ select }) => select('musica')],
]) {
  test(`${action} cierra las conexiones de Streamer.bot y OBS`, () => {
    const panel = setupPanel(() => assert.fail('No se espera una petición a OBS'));
    const client = panel.chatClient();
    assert.equal(client.disconnectCalls, 0);
    assert.equal(panel.obsSocket.closeCalls, 0);
    deactivate(panel);
    assert.equal(client.disconnectCalls, 1);
    assert.equal(panel.obsSocket.closeCalls, 1);
  });
}

test('los botones del panel destacan y quitan un mensaje como texto plano en el editor y en OBS', () => {
  const requests = [];
  const overlay = setupOverlay();
  const { chat, frame, list, remove } = setupPanel(request => {
    requests.push(request);
    overlay.dispatch(request.requestData.requestData.event_data);
  });
  const message = '<script>texto</script> https://example.com';
  chat(message,'<b>Pat</b>');
  const [[pin, label]] = list.children.map(node => node.children);
  assert.equal(pin.textContent, 'Destacar');
  assert.equal(label.textContent, ` <b>Pat</b> (Twitch) · ${message}`);
  pin.click();
  assert.deepEqual(values(frame(1300)), ['<b>Pat</b>', message]);
  assert.deepEqual(values(overlay.frame(1300)), ['<b>Pat</b>', message]);
  assert.equal(requests[0].requestType,'CallVendorRequest');
  assert.deepEqual(requests[0].requestData,{
    vendorName:'obs-browser', requestType:'emit_event',
    requestData:{
      event_name:'choky-destacado',
      event_data:{ user:'<b>Pat</b>', platform:'tw', message },
    },
  });
  remove.click();
  assert.deepEqual(frame(1550), []);
  assert.deepEqual(overlay.frame(1550), []);
});
