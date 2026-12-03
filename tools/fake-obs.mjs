// OBS FALSO (obs-websocket v5) para las pruebas de la Mascota reactiva: Hello (con o sin contraseña), Identify, Identified,
// GetInputList y el evento InputVolumeMeters (solo a quien se suscribió a él, como OBS).
// Uso: const obs = await startFakeOBS({port, password}); obs.levels({'Mic/Aux':0.5}); await obs.stop();
import { WebSocketServer } from 'ws';
import crypto from 'crypto';
export async function startFakeOBS({ port = 14455, password = '', inputs = ['Mic/Aux', 'Shure MV7', 'Audio del escritorio'] } = {}) {
  const wss = new WebSocketServer({ port, host: '127.0.0.1' }); await new Promise((res, rej) => { wss.once('listening', res); wss.once('error', rej); });
  const sha = s => crypto.createHash('sha256').update(s).digest('base64'), log = [];
  wss.on('connection', ws => { ws.ok = false; ws.subs = 0; const salt = crypto.randomBytes(8).toString('base64'), challenge = crypto.randomBytes(8).toString('base64');
    ws.send(JSON.stringify({ op: 0, d: Object.assign({ obsWebSocketVersion: '5.5.0', rpcVersion: 1 }, password ? { authentication: { challenge, salt } } : {}) }));
    ws.on('message', buf => { let m; try { m = JSON.parse(String(buf)); } catch { return; } log.push(m); const d = m.d || {};
      if (m.op === 1) { if (password && d.authentication !== sha(sha(password + salt) + challenge)) { ws.close(4009, 'Authentication failed'); return; }
        ws.ok = true; ws.subs = d.eventSubscriptions || 0; ws.send(JSON.stringify({ op: 2, d: { negotiatedRpcVersion: 1 } })); }
      else if (m.op === 6 && ws.ok) { const r = { requestType: d.requestType, requestId: d.requestId, requestStatus: { result: true, code: 100 } };
        if (d.requestType === 'GetInputList') r.responseData = { inputs: inputs.map(n => ({ inputName: n, inputKind: 'wasapi_input_capture', unversionedInputKind: 'wasapi_input_capture' })) };
        else r.requestStatus = { result: false, code: 204, comment: 'no implementado en el OBS falso' };
        ws.send(JSON.stringify({ op: 7, d: r })); } }); });
  const clients = () => [...wss.clients].filter(c => c.readyState === 1 && c.ok);
  return { port, log, get count() { return clients().length; },
    // niveles lineales (0..1) por entrada; las que no se nombran van en silencio
    levels(map) { const ins = inputs.map(n => { const v = +(map[n] || 0); return { inputName: n, inputUuid: n, inputLevelsMul: [[v * 0.7, v, v], [v * 0.7, v, v]] }; });
      const msg = JSON.stringify({ op: 5, d: { eventType: 'InputVolumeMeters', eventIntent: 1 << 16, eventData: { inputs: ins } } });
      let n = 0; for (const c of clients()) if (c.subs & (1 << 16)) { c.send(msg); n++; } return n; },
    async stop() { for (const c of wss.clients) c.terminate(); await new Promise(r => wss.close(r)); } };
}
