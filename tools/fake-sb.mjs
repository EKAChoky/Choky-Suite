// Servidor WebSocket FALSO que imita a Streamer.bot 1.0 (solo para pruebas).
// Protocolo: al conectar envía {request:'Hello', info}; responde GetInfo, GetEvents, Subscribe, UnSubscribe y Authenticate;
// emite eventos {timeStamp, event:{source,type}, data} solo a los clientes suscritos a ese evento.
// Uso como módulo: const sb = await startFakeSB({port}); sb.emit('Twitch','Follow',{...}); await sb.stop();
// Uso en consola:  node tools/fake-sb.mjs [puerto]  → escribe "follow", "sub", "raid", "yt", "kick", "so" para enviar eventos.
import { WebSocketServer } from 'ws';
import crypto from 'crypto';

export const SUPPORTED = {
  General: ['Custom'],
  Twitch: ['Follow', 'Cheer', 'Sub', 'ReSub', 'GiftSub', 'GiftBomb', 'Raid', 'ShoutoutCreated', 'ChatMessage'],
  YouTube: ['NewSubscriber', 'SuperChat', 'SuperSticker', 'NewSponsor', 'MemberMileStone', 'MembershipGift', 'GiftMembershipReceived', 'Message'],
  Kick: ['Follow', 'ChatMessage', 'Subscription', 'Resubscription', 'GiftSubscription', 'MassGiftSubscription', 'KicksGifted']
};
export async function startFakeSB({ port = 8080, version = '1.0.1', password = '' } = {}) {
  const wss = new WebSocketServer({ port, host: '127.0.0.1' });
  await new Promise((res, rej) => { wss.once('listening', res); wss.once('error', rej); });
  const info = { instanceId: 'fake-0001', name: 'FAKE-STREAMERBOT', os: 'windows', osVersion: '10.0', version, source: 'websocketServer' };
  const log = [];
  const sha = s => crypto.createHash('sha256').update(s).digest('base64');
  wss.on('connection', ws => {
    ws.subs = {}; ws.authed = !password;
    const salt = crypto.randomBytes(8).toString('base64'), challenge = crypto.randomBytes(8).toString('base64');
    ws.send(JSON.stringify(password ? { request: 'Hello', info, authentication: { salt, challenge } } : { request: 'Hello', info }));
    ws.on('message', buf => {
      let m; try { m = JSON.parse(String(buf)); } catch { return; }
      log.push(m); const reply = o => ws.send(JSON.stringify({ id: m.id, ...o }));
      if (m.request === 'Authenticate') { ws.authed = m.authentication === sha(sha(password + salt) + challenge); return reply({ status: ws.authed ? 'ok' : 'error', error: ws.authed ? undefined : 'Authentication failed' }); }
      if (!ws.authed && m.request !== 'GetInfo') return reply({ status: 'error', error: 'Authentication required' });
      if (m.request === 'GetInfo') return reply({ status: 'ok', info });
      if (m.request === 'GetEvents') return reply({ status: 'ok', events: SUPPORTED });
      if (m.request === 'Subscribe') { for (const [s, ts] of Object.entries(m.events || {})) ws.subs[s] = [...new Set([...(ws.subs[s] || []), ...ts.filter(t => (SUPPORTED[s] || []).includes(t))])]; return reply({ status: 'ok', events: ws.subs }); }
      if (m.request === 'UnSubscribe') { ws.subs = {}; return reply({ status: 'ok', events: {} }); }
      reply({ status: 'error', error: 'Unknown request' });
    });
  });
  const clients = () => [...wss.clients].filter(c => c.readyState === 1);
  return {
    port, log,
    get count() { return clients().length; },
    subscribed: (src, type) => clients().some(c => (c.subs[src] || []).includes(type)),
    emit(source, type, data) { const msg = JSON.stringify({ timeStamp: new Date().toISOString(), event: { source, type }, data });
      let n = 0; for (const c of clients()) if ((c.subs[source] || []).includes(type)) { c.send(msg); n++; } return n; },
    custom(data) { return this.emit('General', 'Custom', data); },
    raw(obj) { for (const c of clients()) c.send(JSON.stringify(obj)); },
    async stop() { for (const c of wss.clients) c.terminate(); await new Promise(r => wss.close(r)); }
  };
}
// eventos de ejemplo con la forma que manda Streamer.bot 1.0
export const SAMPLE = {
  follow: ['Twitch', 'Follow', { user_id: '1', user_login: 'pepito', user_name: 'Pepito', followed_at: '2026-12-01T20:00:00Z' }],
  sub: ['Twitch', 'Sub', { user: { id: '2', login: 'laurita', name: 'Laurita', type: 'twitch' }, sub_tier: '1000', is_prime: false, duration_months: 1 }],
  resub: ['Twitch', 'ReSub', { user: { login: 'marcos', name: 'Marcos' }, cumulativeMonths: 7, text: 'Siete meses ya!' }],
  bits: ['Twitch', 'Cheer', { user: { login: 'bitsman', name: 'BitsMan' }, bits: 500, message: 'Cheer500 vamos!' }],
  raid: ['Twitch', 'Raid', { from_broadcaster_user_login: 'amigostreamer', from_broadcaster_user_name: 'AmigoStreamer', viewers: 42 }],
  giftbomb: ['Twitch', 'GiftBomb', { user: { login: 'regalon', name: 'Regalón' }, gifts: 10, sub_tier: '1000' }],
  ytsub: ['YouTube', 'NewSubscriber', { user: { id: 'UC1', name: 'Ana YT' } }],
  member: ['YouTube', 'NewSponsor', { user: { id: 'UC2', name: 'Miembro Fiel' }, levelName: 'Manada' }],
  superchat: ['YouTube', 'SuperChat', { user: { id: 'UC3', name: 'Generoso' }, amount: '$5.00', message: '¡Saludos desde México!' }],
  kickfollow: ['Kick', 'Follow', { user: { login: 'kicker', name: 'Kicker' } }],
  kickgift: ['Kick', 'MassGiftSubscription', { user: { login: 'kickgifter', name: 'KickGifter' }, gifts: 5 }],
  kicks: ['Kick', 'KicksGifted', { user: { login: 'fan', name: 'FanKick' }, kicks: 100, message: 'toma!' }],
  so: ['General', 'Custom', { choky: 'shoutout', user: 'StreamerAmigo', platform: 'tw', avatar: '' }],
  chat: ['Twitch', 'ChatMessage', { user: { name: 'charlatan' }, message: { message: 'hola' } }]
};
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('tools/fake-sb.mjs')) {
  const sb = await startFakeSB({ port: +process.argv[2] || 8080 });
  console.log(`Streamer.bot falso en ws://127.0.0.1:${sb.port}/ — escribe: ${Object.keys(SAMPLE).join(', ')} (o "salir")`);
  process.stdin.on('data', d => { const k = String(d).trim(); if (k === 'salir') process.exit(0); const s = SAMPLE[k]; if (s) console.log(k, '→', sb.emit(...s), 'cliente(s)'); else console.log('?', k); });
}
