
// ---------- STREAMER.BOT (WebSocket Server, v1.0 o superior) ----------
// Conecta con el cliente oficial @streamerbot/client (copiado en vendor/, funciona sin internet), se reconecta siempre
// (cada 1–5 s), lee la versión con GetInfo, se suscribe SOLO a los eventos que esa versión tiene (GetEvents) y convierte
// los eventos de Twitch / YouTube / Kick a un formato común: {kind, platform, user, amount, months, message, avatar}.
const SB_EVENTS = {
  Twitch:['Follow','Sub','ReSub','GiftSub','GiftBomb','Cheer','Raid','ShoutoutCreated','ChatMessage'],
  YouTube:['NewSubscriber','SuperChat','SuperSticker','NewSponsor','MemberMileStone','MembershipGift','Message'],
  Kick:['Follow','Subscription','Resubscription','GiftSubscription','MassGiftSubscription','KicksGifted','Tip','ChatMessage'],
  General:['Custom']
};
const SB_MAP = {
  'Twitch.Follow':'follow','Twitch.Sub':'sub','Twitch.ReSub':'resub','Twitch.GiftSub':'gift','Twitch.GiftBomb':'giftbomb','Twitch.Cheer':'bits','Twitch.Raid':'raid',
  'YouTube.NewSubscriber':'follow','YouTube.SuperChat':'superchat','YouTube.SuperSticker':'supersticker','YouTube.NewSponsor':'member','YouTube.MemberMileStone':'member','YouTube.MembershipGift':'giftmember',
  'Kick.Follow':'follow','Kick.Subscription':'sub','Kick.Resubscription':'resub','Kick.GiftSubscription':'gift','Kick.MassGiftSubscription':'giftbomb','Kick.KicksGifted':'kicks','Kick.Tip':'tip',
  'Twitch.ChatMessage':'chat','YouTube.Message':'chat','Kick.ChatMessage':'chat'   // v4.3: mensajes del chat (Saludo, Top del directo, Barra de hype)
};
const SB_PLAT = {Twitch:'tw', YouTube:'yt', Kick:'kick'};
const SB_CHAT = ['ChatMessage','Message'];   // el chat solo se pide si algún elemento lo usa (o.chat): Saludo, Top del directo, Barra de hype
// busca por orden de preferencia la primera clave (sin importar mayúsculas) con texto o número; nivel a nivel, hasta 3 de profundidad
function sbPick(o, keys, depth=3){ if(!o||typeof o!=='object') return undefined; const low=keys.map(k=>k.toLowerCase()); let q=[[o,0]];
  const ok=v=>(typeof v==='string'&&v.trim()!=='')||typeof v==='number';
  while(q.length){ for(const key of low) for(const [x] of q) for(const [k,v] of Object.entries(x)) if(k.toLowerCase()===key && ok(v)) return v;
    const nx=[]; for(const [x,d] of q) if(d<depth) for(const v of Object.values(x)) if(v&&typeof v==='object'&&!Array.isArray(v)) nx.push([v,d+1]); q=nx; }
  return undefined; }
// solo texto plano, sin caracteres de control
const sbText = (v,max=200,keepJoiner=false)=>String(v??'').replace(keepJoiner
  ? /[\u0000-\u001f\u007f\u061c\u200b-\u200c\u200e-\u200f\u202a-\u202e\u2066-\u2069]/g
  : /[\u0000-\u001f\u007f\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,max);
function sbMusicText(value) {
  if (typeof value !== 'string') return '';
  const clean = value.replace(/[\p{Cc}\u200b-\u200c\u200e-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu, '').trim();
  const chars = [];
  for (const char of clean) {
    if (chars.length === 80) return chars.slice(0, 79).join('') + '…';
    chars.push(char);
  }
  return clean;
}
const SB_COVER_DATA_MAX = 128 * 1024;
function sbMusicCover(value) {
  if (typeof value !== 'string') return '';
  if (/^https:\/\//i.test(value)) {
    if (value.length > 512 * 1024 || /[\s\p{Cc}]/u.test(value)) return '';
    try {
      const url = new URL(value);
      return url.hostname && !url.username && !url.password ? value : '';
    } catch { return ''; }
  }
  if (value.length > SB_COVER_DATA_MAX * 3 + 32) return '';
  const header = /^data:image\/(?:png|jpeg|webp)(;base64)?,/i.exec(value);
  if (!header) return '';
  const payload = value.slice(header[0].length);
  if (header[1]) {
    if (payload.length > Math.ceil(SB_COVER_DATA_MAX / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return '';
    const length = payload.replace(/=+$/, '').length;
    if (length % 4 === 1 || (length !== payload.length && payload.length % 4 !== 0)) return '';
    return Math.floor(length * 3 / 4) <= SB_COVER_DATA_MAX ? value : '';
  }
  if (!payload || /[^\x21-\x7e]|#|%(?![0-9a-f]{2})/i.test(payload)) return '';
  return payload.replace(/%[0-9a-f]{2}/gi, 'x').length <= SB_COVER_DATA_MAX ? value : '';
}
function sbMusicSeconds(value) {
  const n = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isNaN(n) ? 0 : Math.min(86400, Math.max(0, n));
}
const SB_NAME = ['displayName','display_name','userName','user_name','username','name','login','user_login'];
function sbNormalize(kind, src, d){ d=d||{};
  if (kind === 'musica') return { kind, platform:SB_PLAT[src] || 'custom', title:sbMusicText(d.title),
    artist:sbMusicText(d.artist), cover:sbMusicCover(d.cover), position:sbMusicSeconds(d.position),
    duration:sbMusicSeconds(d.duration), playing:d.playing === true };
  if (kind === 'destacar') return { kind, platform:sbText(d.platform,12) || 'custom',
    user:sbText(typeof d.user === 'string' ? d.user : '',60) || 'Alguien',
    message:typeof d.message === 'string' ? sbText(d.message,160,true) : '' };
  const who = kind==='raid' ? (sbPick(d,['from_broadcaster_user_name','fromBroadcasterName','from_broadcaster_name','fromBroadcasterUserName','raiderName'],2) ?? sbPick(d.from_broadcaster||d.fromBroadcaster||d.raider||d,SB_NAME))
    : (sbPick(d.user||d.gifter||d.sender||d,SB_NAME) ?? sbPick(d,SB_NAME));
  const num = keys=>{ const v=sbPick(d,keys); return v===undefined?undefined:v; };
  const ev = {kind, platform:SB_PLAT[src]||'custom', user:sbText(who||'Alguien',kind==='chat'?100:60)};
  if (kind==='bits') ev.amount=num(['bits','amount']);
  if (kind==='raid') ev.amount=num(['viewers','viewerCount','viewer_count']);
  if (kind==='giftbomb'||kind==='giftmember') ev.amount=num(['gifts','count','total','quantity','gift_count','giftCount','amount']);
  if (kind==='resub'||kind==='member') ev.months=num(['cumulativeMonths','cumulative_months','months','duration_months','totalMonths','streak']);
  if (kind==='superchat'||kind==='supersticker'||kind==='tip'||kind==='kicks') ev.amount=num(['formattedAmount','amountDisplay','amount_display','displayString','kicks','amount','total']);
  const msg = sbPick(d,['message','text','comment','userMessage','user_message'],2); if(msg!==undefined && typeof msg==='string') ev.message=sbText(msg,160,kind==='chat');
  const av = sbPick(d,['profileImageUrl','profile_image_url','avatar','avatarUrl','profilePicture','profile_picture'],2); if(typeof av==='string'&&/^https?:\/\//.test(av)) ev.avatar=av;
  if (ev.amount!==undefined) ev.amount=sbText(ev.amount,24); if (ev.months!==undefined) ev.months=+ev.months||undefined;
  if (kind==='chat'){ const em=sbEmotes(d,msg); if(em.length) ev.emotes=em; }   /* v4.8: emotes del chat (Lluvia de emotes) */
  if (kind==='supersticker'){ const im=sbPick(d,['stickerImageUrl','sticker_image_url','imageUrl','image_url','image'],3); if(typeof im==='string'&&/^https:\/\//.test(im)) ev.image=im; }
  return ev; }
// v4.8: emotes de un mensaje: las listas «emotes» que manda Streamer.bot (Twitch, Kick, YouTube: imageUrl…) y los [emote:id:nombre] de Kick.
// Solo direcciones https (nunca otra cosa). Máximo 30 por mensaje.
function sbEmotes(d,msg){ const out=[], seen=new Set(), add=(name,url)=>{ url=String(url||''); if(!/^https:\/\/[^\s"'<>]+$/.test(url)||out.length>=30) return; out.push({name:sbText(name||'',40),url}); };
  const walk=(o,dep)=>{ if(!o||typeof o!=='object'||dep>3||seen.has(o)) return; seen.add(o);
    for(const [k,v] of Object.entries(o)){ if(Array.isArray(v)&&/^emotes?$/i.test(k)) v.forEach(e=>{ if(e&&typeof e==='object'){ const u=e.imageUrl||e.imageURL||e.image_url||e.url||e.image||(e.images&&(e.images.url_2x||e.images.url_1x)); add(e.name||e.code||e.text,u); } });
      else if(v&&typeof v==='object'&&!Array.isArray(v)) walk(v,dep+1); } };
  walk(d,0);
  if(typeof msg==='string') for(const m of msg.matchAll(/\[emote:(\d+):([^\]]{1,40})\]/g)) add(m[2],'https://files.kick.com/emotes/'+m[1]+'/fullsize');
  return out; }   /* cada aparición cuenta: un emote repetido cae varias veces */
// regalos sueltos que forman parte de una "bomba" de regalos: no se muestran por separado
const SB_BOMB_KEYS=['fromsubbomb','fromgiftbomb','from_sub_bomb','from_gift_bomb','isfromgiftbomb','frommassgift','is_from_mass_gift'];
function sbFromBomb(d,depth=2){ if(!d||typeof d!=='object') return false; for(const [k,v] of Object.entries(d)){ if(SB_BOMB_KEYS.includes(k.toLowerCase()) && (v===true||v==='true'||v===1)) return true;
    if(depth>0&&v&&typeof v==='object'&&!Array.isArray(v)&&sbFromBomb(v,depth-1)) return true; } return false; }
// v4.3: mensajes de tus acciones «Ciri - …» (CPH.WebsocketBroadcastJson con overlay:'ciri-alertas') → mismo formato.
// Alertas → evento; saludo / contador / botones → comando {choky:'saludo'|'reto'|'ciri', …}.
const CIRI_KIND = {follow:'follow', sub:'sub', giftsub:'gift', giftbomb:'giftbomb', cheer:'bits', raid:'raid', superchat:'superchat', supersticker:'supersticker', kicks:'kicks', tip:'tip', member:'member'};
const CIRI_PLAT = {twitch:'tw', youtube:'yt', kick:'kick'};
function ciriMsg(d){ const c=d&&d.overlay==='ciri-alertas'?d:(d&&d.data&&d.data.overlay==='ciri-alertas'?d.data:null); if(!c) return null;
  const type=sbText(c.type,20).toLowerCase(), platform=CIRI_PLAT[String(c.platform||'').toLowerCase()]||'tw', user=sbText(c.user||'',60);
  if(type==='saludo') return {cmd:{choky:'saludo', user:user||'Alguien', platform, message:c.message?sbText(c.message,160):''}};
  if(type==='contador') return {cmd:{choky:'reto', label:sbText(c.message||'MUERTES',30), value:+c.amount||0, abs:true}};
  let kind=CIRI_KIND[type]; if(!kind) return {cmd:{choky:'ciri', type, user, platform, message:c.message?sbText(c.message,160):''}};
  const months=+c.months||0; if(kind==='sub'&&platform==='yt') kind='member'; if(kind==='giftbomb'&&platform==='yt') kind='giftmember'; if(kind==='sub'&&months>1) kind='resub';
  const ev={kind, platform, user:user||'Alguien'}; if(c.amount!==undefined&&+c.amount) ev.amount=sbText(c.amountText||c.amount,24); if(months) ev.months=months;
  if(c.message) ev.message=sbText(c.message,160); return {ev}; }
// mismo evento por dos caminos (Streamer.bot directo + «Ciri - Alertas») en menos de 10 s → solo una vez
const SB_GROUP = {resub:'sub', member:'sub', gift:'gift', giftmember:'gift', giftbomb:'gift', supersticker:'superchat'};
function sbDedupe(){ const seen=new Map(); return (ev,origin)=>{ const k=(SB_GROUP[ev.kind]||ev.kind)+'|'+ev.platform+'|'+String(ev.user||'').toLowerCase(), now=Date.now();
  for(const [kk,v] of seen) if(now-v.t>10000) seen.delete(kk);
  const p=seen.get(k); if(p&&p.o!==origin&&now-p.t<10000) return false; seen.set(k,{t:now,o:origin}); return true; }; }
// h = {onEvent(ev, raw), onCommand(cmd), onStatus(estado, info), onRaw(payload)}
// o.src: 'auto' (los dos caminos, sin duplicados), 'native' (solo eventos de Streamer.bot), 'ciri' (solo tu acción «Ciri - Alertas»)
function sbConnect(o, h){
  let client=null, tries=0, timer=null, stopped=false, lastBomb={}; const src=o.src||'auto', dd=sbDedupe();
  const emit=(ev,raw,origin)=>{ if(src==='native'&&origin==='ciri') return; if(src==='ciri'&&origin==='native') return; if(!dd(ev,origin)) return; try{ h.onEvent&&h.onEvent(ev,raw); }catch(e){ console.error(e); } };
  const sched=()=>{ if(stopped||timer) return; const d=Math.min(5000,1000+tries*1000); tries++; timer=setTimeout(()=>{ timer=null; go(); },d); };
  const status=(s,i)=>{ try{ h.onStatus&&h.onStatus(s,i||{}); }catch(e){} };
  function custom(d){ if(!d||typeof d!=='object') return; const cm=ciriMsg(d); if(cm){ if(cm.ev) emit(cm.ev,d,'ciri'); else h.onCommand&&h.onCommand(cm.cmd); return; }
    const isCustom=x=>x&&(x.choky!==undefined||x.kind==='destacar');
    const c=isCustom(d)?d:isCustom(d.data)?d.data:null; if(!c) return;
    const command=sbText(c.choky??c.kind,20);
    if(command==='musica'||command==='destacar') return emit(sbNormalize(command,'General',c),d,'custom');
    if(c.choky==='alert'){ h.onEvent&&h.onEvent({kind:sbText(c.type||'follow',20), platform:sbText(c.platform||'custom',10), user:sbText(c.user||'Alguien',60),
      amount:c.amount!==undefined?sbText(c.amount,24):undefined, months:+c.months||undefined, message:c.message?sbText(c.message,160):undefined,
      avatar:typeof c.avatar==='string'&&/^https?:\/\//.test(c.avatar)?c.avatar:undefined}, c); }
    else h.onCommand&&h.onCommand(Object.assign({},c,{choky:command})); }
  function handle(p){ try{ h.onRaw&&h.onRaw(p); }catch(e){}
    if(p&&p.event&&p.event.source&&p.event.type){ const key=p.event.source+'.'+p.event.type;
      if(key==='General.Custom') return custom(p.data);
      const kind=SB_MAP[key]; if(!kind) return;
      if(kind==='gift' && sbFromBomb(p.data)) return;
      const ev=sbNormalize(kind,p.event.source,p.data);
      if(kind==='giftbomb') lastBomb[ev.platform+ev.user]=Date.now();
      if(kind==='gift' && Date.now()-(lastBomb[ev.platform+ev.user]||0)<15000) return;   // regalos de una bomba que llegan sueltos
      emit(ev,p,'native'); }
    else if(p && (p.choky!==undefined||p.kind==='destacar'||p.overlay==='ciri-alertas')) custom(p); }
  async function go(){ if(stopped) return; status('connecting');
    let authFailed=false;
    const authError=error=>{
      if(authFailed||!/auth/i.test(String(error&&error.message||error||''))) return;
      authFailed=true; status('auth',{error:'Error de autenticación de Streamer.bot'});
    };
    try{ client=new StreamerbotClient({host:o.host||'127.0.0.1', port:+o.port||8080, endpoint:o.endpoint||'/', password:o.password||hashSecret('sbpass')||undefined,
        immediate:false, autoReconnect:false, subscribe:{}, logLevel:'none',
        onConnect: async info=>{ tries=0; let sup=null; try{ const r=await client.getEvents(); if(r&&r.events) sup=r.events; }catch(e){}
          const subs={}; for(const [src,ts] of Object.entries(SB_EVENTS)){ const ok=(sup ? ts.filter(t=>(sup[src]||[]).includes(t)) : ts).filter(t=>o.chat||!SB_CHAT.includes(t)); if(ok.length) subs[src]=ok; }
          try{ await client.subscribe(subs); }catch(e){}
          const v=String(info&&info.version||''), major=parseInt(v,10);
          if(!authFailed) status('connected',{version:v, name:info&&info.name, old:!(major>=1), subs}); },
        onDisconnect: ()=>{ if(!authFailed) status('disconnected'); sched(); },
        onError:authError, onData:p=>{ if(p&&p.status==='error'&&p.id) authError(p.error); handle(p); } });
      await client.connect(8000);
    }catch(e){ authError(e); if(!authFailed) status('disconnected',{error:String(e&&e.message||e)}); sched(); } }
  go();
  return { stop(){ stopped=true; clearTimeout(timer); try{ client&&client.disconnect(); }catch(e){} }, get client(){ return client; } };
}
