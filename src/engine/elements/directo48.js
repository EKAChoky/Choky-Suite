// ---------- v4.8: LLUVIA DE EMOTES · LISTA DE EVENTOS · JARRA DE APOYOS · TEMPORIZADOR SUBATHON (pestaña Stream) ----------
// Todos funcionan con Streamer.bot en el .html de OBS (y como capa de Escenas). En la vista previa enseñan datos de ejemplo.

// ======================= LLUVIA DE EMOTES =======================
// Los emotes del chat (las imágenes que manda Streamer.bot: Twitch, Kick, YouTube) y los emoji caen con física: gravedad,
// rebote en el borde de abajo, choques (opcional), giro y desvanecido. Tope de cantidad para que vaya fluido.
// Disparadores: cada emote del chat, el comando !lluvia (acción choky_lluvia.cs: solo tú y tus moderadores) y los eventos.
const EMO_Q = [];            // pedidos en vivo (los llena onLive; los recoge la simulación)
const EMO_IMG = new Map();   // url → {im, ok: 0 cargando | 1 lista | -1 falló}
function emoImg(url){ let e=EMO_IMG.get(url); if(e) return e; e={im:new Image(),ok:0}; e.im.onload=()=>{ e.ok=1; }; e.im.onerror=()=>{ e.ok=-1; }; e.im.decoding='async'; e.im.src=url; EMO_IMG.set(url,e);
  if(EMO_IMG.size>300){ const k=EMO_IMG.keys().next().value; EMO_IMG.delete(k); } return e; }
const EMOJI_CV = new Map();  // emoji → lienzo de 96 px (dibujar texto 500 veces por fotograma sería lento)
function emojiCv(ch){ let c=EMOJI_CV.get(ch); if(c) return c; c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(96,96):Object.assign(document.createElement('canvas'),{width:96,height:96});
  const x=c.getContext('2d'); x.font='80px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(ch,48,52); EMOJI_CV.set(ch,c); return c; }
const EMO_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*/gu;
const emojisOf = s=>String(s||'').match(EMO_RE)||[];
const EMO_DEMO = ['🎉','😂','❤️','🔥','👏','🐶','😍','💜','⭐','🙌'];
const EMO_BIG = {sub:20, resub:20, member:20, gift:6, giftmember:6, giftbomb:8, raid:1, bits:0.1, kicks:0.1, superchat:25, supersticker:25, tip:25};
// lo que pide un evento: lista de cosas que caen {url} | {emoji} | {mascot} | {tp} (partícula del tema)
const EMO_NAMES = new Map();   // nombre del emote → imagen (para «!lluvia Kappa»: los que ya salieron en el chat)
function emoRequest(c,ev){ if(ev.kind==='chat'){ (ev.emotes||[]).forEach(e=>{ if(e.name){ EMO_NAMES.set(e.name.toLowerCase(),e.url); if(EMO_NAMES.size>500) EMO_NAMES.delete(EMO_NAMES.keys().next().value); } });
    if(c.chat===false) return null; const it=[]; (ev.emotes||[]).forEach(e=>it.push({url:e.url}));
    if(c.emoji!==false) emojisOf(ev.message).forEach(ch=>it.push({emoji:ch})); if(!it.length) return null; return {items:it.slice(0,Math.max(1,+c.maxMsg||8)),cool:true}; }
  if(ev.kind==='lluvia'){ const e=String(ev.emote||''), n=clamp(+ev.count||30,1,200), nm=EMO_NAMES.get(e.toLowerCase()), it=/^https:\/\//.test(ev.url||'')?{url:ev.url}:emojisOf(e).length?{emoji:emojisOf(e)[0]}:/^https:\/\//.test(e)?{url:e}:nm?{url:nm}:{tp:true};
    return {items:Array(n).fill(it), mode:ev.mode}; }
  if(ev.kind==='supersticker'&&ev.image) return {items:Array(12).fill({url:ev.image}), big:true};
  const k=EMO_BIG[ev.kind]; if(!k||c.events===false) return null;
  const amt=parseFloat(String(ev.amount||'').replace(/[^\d.]/g,''))||1, n=Math.round(clamp(ev.kind==='raid'?Math.min(120,amt):k*(k<1?amt:Math.max(1,ev.kind.startsWith('gift')?amt:1)),8,160));
  const it=c.evImg==='tema'?{tp:true}:{mascot:true}; return {items:Array(n).fill(it), mode:c.evMode||'explosion', big:true}; }
const EMO_SIMS = new Map();
const EMO_DT = 1/120;
function emoSim(c,W,H){ const key=[c.mode,c.cap,c.size,c.life,c.coll,c.grav,c.bounce,W>=H?'h':'v',c._env?'x':''].join('|'); let s=EMO_SIMS.get(key);
  if(!s){ if(EMO_SIMS.size>8) EMO_SIMS.clear(); s={t:0,ps:[],pend:[],n:0,cool:-9,a:W/H}; EMO_SIMS.set(key,s); } return s; }
function emoSpawn(s,c,it,mode,big){ const a=s.a, r=(+c.size||7)/100*(big?1.25:1)*(0.8+0.4*hr(s.n,3)), i=s.n++, R=j=>hr(i,j);
  let p={x:R(1)*a, y:-r, vx:(R(2)-0.5)*0.25, vy:R(4)*0.35, a:R(5)*TAU, va:(R(6)-0.5)*6, r, born:s.t, it, mode};
  if(mode==='explosion'){ const ang=-Math.PI/2+(R(7)-0.5)*2.1, sp=1.5+R(8)*1.1; Object.assign(p,{x:a/2+(R(1)-0.5)*0.1, y:1+r, vx:Math.cos(ang)*sp, vy:Math.sin(ang)*sp}); }
  else if(mode==='fuente'){ const ang=-Math.PI/2+(R(7)-0.5)*0.6, sp=1.7+R(8)*0.5; Object.assign(p,{x:a/2+(R(1)-0.5)*0.03, y:1+r, vx:Math.cos(ang)*sp, vy:Math.sin(ang)*sp}); }
  else if(mode==='tornado'){ Object.assign(p,{x:a/2, y:1+r, vx:0, vy:-0.55-R(8)*0.25, ph:R(7)*TAU}); }
  const cap=clamp(+c.cap||150,10,600); if(s.ps.length>=cap) s.ps.splice(0,s.ps.length-cap+1); s.ps.push(p); }
function emoStep(s,c,live){ const g=(+c.grav||100)/100*2.2, rest=clamp((+c.bounce||55)/100,0,0.95), life=Math.max(1,+c.life||6), a=s.a, dt=EMO_DT;
  // de los pedidos pendientes van saliendo ~70 por segundo (las explosiones, de golpe)
  let k=0; while(s.pend.length&&k<(s.pend[0].burst?40:1)){ const q=s.pend[0]; emoSpawn(s,c,q.it,q.mode,q.big); q.left--; if(q.left<=0) s.pend.shift(); else if(!q.burst&&(s.n%2)) break; k++; }
  const ps=s.ps; for(let i=ps.length-1;i>=0;i--){ const p=ps[i]; const age=s.t-p.born;
    if(age>life){ ps.splice(i,1); continue; }
    if(p.mode==='tornado'&&age<life*0.55){ const tx=a/2+Math.cos(p.ph+age*5)*(0.04+0.35*(1-p.y)); p.vx+=(tx-p.x)*18*dt-p.vx*4*dt; p.vy+=(-0.7-p.vy)*2*dt; }
    else p.vy+=g*dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.a+=p.va*dt;
    if(p.y+p.r>1){ p.y=1-p.r; if(p.vy>0){ p.vy=-p.vy*rest; p.vx*=0.86; p.va*=0.8; if(Math.abs(p.vy)<0.08) p.vy=0; } }
    if(p.x<p.r&&p.vx<0){ p.x=p.r; p.vx=-p.vx*rest; } if(p.x>a-p.r&&p.vx>0){ p.x=a-p.r; p.vx=-p.vx*rest; } }
  if(c.coll){ const cell=0.12, G=new Map(); ps.forEach((p,i)=>{ const key=Math.floor(p.x/cell)+','+Math.floor(p.y/cell); (G.get(key)||G.set(key,[]).get(key)).push(i); });
    ps.forEach((p,i)=>{ const cx=Math.floor(p.x/cell), cy=Math.floor(p.y/cell); for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++){ const L=G.get((cx+dx)+','+(cy+dy)); if(!L) continue;
      for(const j of L){ if(j<=i) continue; const q=ps[j], ex=q.x-p.x, ey=q.y-p.y, d=Math.hypot(ex,ey), m=(p.r+q.r)*0.8; if(d>0&&d<m){ const o=(m-d)/2, nx=ex/d, ny=ey/d; p.x-=nx*o; p.y-=ny*o; q.x+=nx*o; q.y+=ny*o;
        const rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny; if(rv<0){ const im=-(1+rest)*rv/2; p.vx-=im*nx; p.vy-=im*ny; q.vx+=im*nx; q.vy+=im*ny; } } } } }); }
  s.t+=dt; }
function emoQueue(s,c,req){ if(!req) return; if(req.cool){ const cd=Math.max(0,+c.cool||0); if(s.t-s.cool<cd) return; s.cool=s.t; }
  const mode=req.mode||c.mode||'lluvia', burst=mode==='explosion';
  req.items.forEach(it=>s.pend.push({it,mode,big:!!req.big,left:1,burst})); }
ELEMENTS.emotes = { label:'Lluvia de emotes', tab:'stream', live:true, chat:true, persistable:true, alwaysOn:true,
  hint:'Los emotes del chat (Twitch, Kick, YouTube) y los emoji caen con física y rebotan abajo. También con !lluvia (acción choky_lluvia.cs, solo tú y tus moderadores) y con los eventos (sub, raid, bomba de regalos, bits → lluvia grande con tu mascota o las partículas del tema).',
  obsHint:'Marca «Siempre visible» y ponlo a pantalla completa encima de todo. Si una imagen de emote no carga, cae una estrella del tema.',
  defaults:{mode:'lluvia', chat:true, emoji:true, maxMsg:8, cool:1, events:true, evImg:'mascota', evMode:'explosion', cap:150, size:7, life:6, coll:false, grav:100, bounce:55, dur:12},
  fields:[{k:'mode',t:'select',label:'Cómo salen',opts:[['lluvia','Lluvia (caen de arriba)'],['explosion','Explosión desde abajo'],['fuente','Fuente'],['tornado','Tornado']]},
    {k:'chat',t:'check',label:'Cada emote del chat cae'},{k:'emoji',t:'check',label:'También los emoji (😂🔥…)'},
    {k:'maxMsg',t:'range',label:'Máximo por mensaje',min:1,max:30,step:1},{k:'cool',t:'range',label:'Espera entre mensajes',min:0,max:10,step:0.5,unit:' s'},
    {k:'events',t:'check',label:'Lluvia grande con los eventos (sub, raid, regalos, bits…)'},
    {k:'evImg',t:'select',label:'En los eventos caen',opts:[['mascota','Mi mascota'],['tema','Partículas del tema']],show:c=>c.events!==false},
    {k:'evMode',t:'select',label:'Los eventos salen como',opts:[['explosion','Explosión desde abajo'],['lluvia','Lluvia'],['fuente','Fuente'],['tornado','Tornado']],show:c=>c.events!==false},
    {k:'cap',t:'range',label:'Máximo a la vez (rendimiento)',min:20,max:600,step:10},{k:'size',t:'range',label:'Tamaño',min:3,max:16,step:0.5,unit:' %'},
    {k:'life',t:'range',label:'Cuánto duran',min:2,max:15,step:0.5,unit:' s'},{k:'grav',t:'range',label:'Gravedad',min:20,max:250,step:5,unit:' %'},{k:'bounce',t:'range',label:'Rebote',min:0,max:90,step:5,unit:' %'},
    {k:'coll',t:'check',label:'Que choquen entre ellos'},{k:'dur',t:'range',label:'Duración (videos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[], noSoundPanel:true, cues:()=>[], noLayout:['card','posV','posH','offX','offY','scale','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'], full:true,
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), idle:()=>[0,0], still:c=>4,
  onLive(c,ev){ if(['chat','lluvia','supersticker'].includes(ev.kind)||EMO_BIG[ev.kind]){ if(ev.kind==='chat') (ev.emotes||[]).forEach(e=>{ if(e.name) EMO_NAMES.set(e.name.toLowerCase(),e.url); }); EMO_Q.push(ev); if(EMO_Q.length>200) EMO_Q.splice(0,EMO_Q.length-200); } },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha);
    const s=emoSim(c,W,H), live=typeof inObs==='function'&&inObs(); if(t<s.t-0.05){ s.t=0; s.ps=[]; s.pend=[]; s.n=0; s.cool=-9; }
    let steps=0; while(s.t+EMO_DT<=t+1e-9&&steps<240){
      if(live){ while(EMO_Q.length) emoQueue(s,c,emoRequest(c,EMO_Q.shift())); }
      else { const k=Math.floor(s.t/0.18), k2=Math.floor((s.t+EMO_DT)/0.18); if(k2>k){ const j=k2; emoQueue(s,c,{items:[{emoji:EMO_DEMO[j%EMO_DEMO.length]}]});
          if(j%33===10) emoQueue(s,c,Object.assign(emoRequest(c,{kind:'sub'})||{items:[]},{mode:c.evMode||'explosion'})); } }
      emoStep(s,c,live); steps++; }
    if(steps>=240) s.t=t;   /* salto grande (pestaña escondida): no se pone a calcular minutos */
    const T=themeFor(c,alpha), sp=T&&(T.particles||[]).find(p=>p.shape), cols=sp?sp.colors:((T&&T.outline)||[palOf(c).acc,'#FFFFFF']), shape=sp&&SHAPES[sp.shape]?SHAPES[sp.shape]:null, life=Math.max(1,+c.life||6);
    ctx.save(); ctx.imageSmoothingQuality='medium';
    for(let i=0;i<s.ps.length;i++){ const p=s.ps[i], age=s.t-p.born, al=clamp(Math.min(age/0.12,(life-age)/0.9)); if(al<=0.01) continue;
      const px=p.x*H, py=p.y*H, d=p.r*2*H; ctx.globalAlpha=al; ctx.setTransform(1,0,0,1,0,0); ctx.translate(px,py); ctx.rotate(p.a); const it=p.it;
      if(it.url){ const e=emoImg(it.url); if(e.ok===1){ const im=e.im, r=d/Math.max(im.width,im.height); ctx.drawImage(im,-im.width*r/2,-im.height*r/2,im.width*r,im.height*r); continue; } if(e.ok===0) continue; }
      if(it.emoji){ ctx.drawImage(emojiCv(it.emoji),-d/2,-d/2,d,d); continue; }
      if(it.mascot&&mascotImg){ const im=mascotImg, r=d*1.3/Math.max(im.width,im.height); ctx.drawImage(im,-im.width*r/2,-im.height*r/2,im.width*r,im.height*r); continue; }
      if(shape){ shape(ctx,d/26,cols[i%cols.length],{age:t,u:j=>hr(i,j+90),G:{t,F:'Inter'}}); } else { ctx.fillStyle=cols[i%cols.length]; star4(ctx,0,0,d/2); } }
    ctx.restore(); window.__emoN=s.ps.length; },
  name:c=>'LluviaDeEmotes' };

// ======================= LISTA DE EVENTOS =======================
// Los últimos N eventos (follows, subs, regalos, bits / Kicks / Super Chat, raids) con el icono de la plataforma, el nombre y la
// cantidad. El nuevo entra deslizando. Se guarda al recargar la fuente y empieza de cero cada día a las 6:00 (como el Top).
const EVL_KINDS = {follow:'Follow', sub:'Sub', resub:'Sub', member:'Miembro', gift:'Regalo', giftmember:'Regalo', giftbomb:'Regalos', bits:'Bits', kicks:'Kicks', superchat:'Super Chat', supersticker:'Super Sticker', tip:'Propina', raid:'Raid'};
const EVL_DEMO = [['follow','tw','Pepito'],['sub','yt','Laurita',null,3],['bits','tw','BitsMan','500'],['raid','kick','AmigoStreamer','23'],['giftbomb','tw','Regalón','10'],['kicks','kick','FanKick','100'],['superchat','yt','Generoso','$5.00'],['follow','kick','kenzo_mx']];
function evlItems(c,t){ if(typeof inObs==='function'&&inObs()&&!c._bbm){ const L=LIVE.evl; if(!L||L.day!==streamDay()) return []; const now=Date.now(); return L.items.map(it=>Object.assign({},it,{age:(now-it.at)/1000})); }
  const per=2.6, k=Math.floor(Math.max(0,t)/per), out=[]; for(let i=0;i<10;i++){ const j=k-i+8, d=EVL_DEMO[((j%8)+8)%8]; out.push({kind:d[0],platform:d[1],user:d[2],amount:d[3]||undefined,months:d[4]||undefined,age:(Math.max(0,t)-k*per)+i*per}); } return out; }
ELEMENTS.eventos = { label:'Lista de eventos', tab:'stream', live:true, persistable:true, alwaysOn:true,
  hint:'Los últimos eventos del directo uno debajo de otro: follows, subs, regalos, bits, Kicks, Super Chats y raids, con su plataforma y cantidad. El nuevo entra deslizando. Se guarda aunque recargues la fuente y empieza de cero cada día a las 6:00.',
  obsHint:'En OBS siempre está visible (no hace falta marcar nada). Para empezar de cero a mano: una acción que mande {"choky":"eventos-reset"}.',
  defaults:{n:5, estilo:'panel', orden:'arriba', title:'ÚLTIMOS EVENTOS', showTitle:true, plat:true, pos:'tl', scale:1, dur:12},
  fields:[{k:'n',t:'range',label:'Cuántos se ven',min:3,max:10,step:1},
    {k:'estilo',t:'select',label:'Estilo',opts:[['panel','Panel con el tema'],['capsula','Cápsulas (una por evento)'],['simple','Solo texto con sombra']]},
    {k:'orden',t:'select',label:'El más nuevo va',opts:[['arriba','Arriba'],['abajo','Abajo']]},{k:'showTitle',t:'check',label:'Título'},{k:'title',t:'text',label:'Texto del título',show:c=>c.showTitle!==false},
    {k:'plat',t:'check',label:'Icono de la plataforma'},{k:'dur',t:'range',label:'Duración (videos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['upd','Evento nuevo','click','pop']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12),
  cues:c=>{ const q=[['in',0.02]]; if(!inObs()){ const D=c._persist?12:Math.max(4,+c.dur||12); for(let t=2.6;t<D-0.3;t+=2.6) q.push(['upd',t]); } return q; },
  idle:()=>[0,0], still:c=>2.2,
  onLive(c,ev,L){ if(ev.kind==='eventos-reset'){ L.evl={day:streamDay(),items:[]}; return; } if(!EVL_KINDS[ev.kind]) return;
    if(!L.evl||L.evl.day!==streamDay()) L.evl={day:streamDay(),items:[]};
    L.evl.items.unshift({kind:ev.kind,platform:ev.platform,user:ev.user,amount:ev.amount,months:ev.months,at:Date.now()}); if(L.evl.items.length>30) L.evl.items.length=30; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return; const N=clamp(+c.n||5,3,10), items=evlItems(c,t).slice(0,N+1);
    const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H)*(+c.scale||1), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`, rowH=50*u, gap=8*u, w=420*u, head=c.showTitle!==false?44*u:0;
    const h=head+N*(rowH+gap)+(c.estilo==='panel'?20*u:0), {x,y}=place(W,H,c,w,h,40), op=clamp(t/0.25)*(c._persist?1:1-clamp((t-(D-0.4))/0.4)); if(op<=0.003) return;
    ctx.save(); ctx.globalAlpha=op;
    if(c.estilo==='panel'){ const G=kitG(x,y,w,h,u,t,[0.35],c,op); if(T) themeBack(ctx,T,G); kitPanel(ctx,c,G,T,P,22*u); }
    const pad=c.estilo==='panel'?16*u:0;
    if(head){ ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.font=`900 ${17*u}px ${F}`; ctx.fillStyle=P.acc; if(c.estilo!=='panel'){ ctx.shadowColor='rgba(0,0,0,.7)'; ctx.shadowBlur=6*u; }
      ctx.fillText(fitText(ctx,String(c.title||'').toUpperCase(),w-2*pad,17*u,900,F).txt,x+pad+4*u,y+pad*0.6+head/2); ctx.shadowColor='transparent'; }
    const newest=items[0], sh=newest?easeIO(clamp(newest.age/0.45)):1, up=c.orden!=='abajo';
    ctx.save(); ctx.beginPath(); ctx.rect(x-40*u,y+head,w+80*u,h-head); ctx.clip();
    items.forEach((it,i)=>{ const slot=i-1+sh; if(slot>N-0.01) return; const ry=up?y+head+pad*0.6+slot*(rowH+gap):y+h-pad*0.6-(slot+1)*(rowH+gap)+gap;
      const ain=i===0?easeOutBack(clamp(it.age/0.5)):1, dx=(1-ain)*(w*0.6), al=i===0?clamp(it.age/0.25):(slot>N-1?clamp(N-slot):1); if(al<=0.01) return;
      ctx.save(); ctx.globalAlpha*=al; ctx.translate(-dx,0); const rx=x+pad, rw=w-2*pad;
      if(c.estilo==='capsula'){ rr(ctx,rx,ry,rw,rowH,rowH/2); ctx.fillStyle=rgba(P.bg||'#15121D',0.9); ctx.fill(); const gb=ctx.createLinearGradient(rx,ry,rx+rw,ry); const ol=(T&&T.outline)||[P.acc,P.acc2||P.acc]; gb.addColorStop(0,ol[0]); gb.addColorStop(1,ol[ol.length-1]); ctx.strokeStyle=gb; ctx.lineWidth=2.2*u; ctx.stroke(); }
      else if(c.estilo==='panel'){ rr(ctx,rx,ry,rw,rowH,12*u); ctx.fillStyle=rgba(P.ink||'#FFFFFF',i===0?0.10:0.05); ctx.fill(); }
      const cy=ry+rowH/2, ic=rowH-14*u, icx=rx+10*u+ic/2, g=LAST_GROUP[it.kind]||'tip';
      ctx.beginPath(); ctx.arc(icx,cy,ic/2,0,TAU); ctx.fillStyle=P.acc; ctx.fill(); ctx.save(); ctx.translate(icx,cy); capIcon(ctx,g,it.kind,ic*0.3,lum(P.acc)>0.6?'#15121D':'#FFFFFF'); ctx.restore();
      let tx=icx+ic/2+10*u; if(c.plat!==false&&['tw','yt','kick'].includes(it.platform)){ drawNetIcon(ctx,{type:it.platform},tx+11*u,cy,11*u); tx+=28*u; }
      if(c.estilo==='simple'){ ctx.shadowColor='rgba(0,0,0,.8)'; ctx.shadowBlur=6*u; ctx.shadowOffsetY=2*u; }
      const amt=capAmount(Object.assign({g},it)), lab=EVL_KINDS[it.kind]||'';
      ctx.textBaseline='middle'; ctx.textAlign='right'; ctx.font=`900 ${19*u}px ${F}`; ctx.fillStyle=P.acc; const aw=amt?ctx.measureText(amt).width:0; if(amt) ctx.fillText(amt,rx+rw-14*u,cy);
      ctx.textAlign='left'; ctx.font=`800 ${20*u}px ${F}`; ctx.fillStyle=c.estilo==='simple'?'#FFFFFF':P.ink; const nf=fitText(ctx,shortName(String(it.user||'—'),24),rw-(tx-rx)-aw-30*u,20*u,800,F); ctx.font=`800 ${nf.size}px ${F}`; ctx.fillText(nf.txt,tx,cy-7*u);
      ctx.font=`700 ${13*u}px ${F}`; ctx.fillStyle=c.estilo==='simple'?'#E0DAF5':P.mute; ctx.fillText(lab.toUpperCase(),tx,cy+12*u); ctx.restore(); });
    ctx.restore(); ctx.restore(); },
  name:c=>'ListaDeEventos' };

// ======================= JARRA DE APOYOS =======================
// Bits, Kicks, subs y Super Chats llenan una jarra de monedas que caen y rebotan. Meta con su número. Empieza de cero cada día a las 6:00.
const JAR_COINS = {bits:100, kicks:100};   // 1 moneda cada 100
function jarAdd(c,ev){ const k=ev.kind, a=parseFloat(String(ev.amount||'').replace(/[^\d.]/g,''))||0;
  if(JAR_COINS[k]) return Math.max(1,Math.floor(a/JAR_COINS[k])); if(['sub','resub','member'].includes(k)) return +c.porSub||5; if(['gift','giftmember','giftbomb'].includes(k)) return (+c.porSub||5)*Math.max(1,a||1);
  if(['superchat','supersticker','tip'].includes(k)) return Math.max(1,Math.round(a||1)*(+c.porDolar||2)); if(k==='follow') return +c.porFollow||0; return 0; }
// posición de la moneda i dentro de la jarra (de abajo arriba, en filas que se tocan)
function jarPos(i,jw,jh,r){ const per=Math.max(1,Math.floor((jw-r*0.5)/(r*2))), row=Math.floor(i/per), col=i%per, off=row%2?r:0;
  return [-jw/2+r+col*2*r+off*(col<per-1?1:0)+(hr(i,3)-0.5)*r*0.4, -r-row*r*1.72]; }
// v4.9.1: «solo cuando hay apoyo» (por defecto): escondida; con cada apoyo entra (zoom suave, desde abajo, desde su lado o fundido),
// las monedas caen UNA A UNA y la jarra las recoge (rebote, tintineo, «bote» de la jarra, chispas del tema), enseña quién y cuánto,
// se queda X s y se va por donde vino (o se desvanece como un fantasma). Lo que llega mientras se ve se suma a la cola (nunca se pisa).
// El nivel de la jarra se guarda entre apariciones (de cero cada día a las 6:00). «Siempre visible» sigue como opción.
const JAR_T = {enter:650, fall:900, gap:140, exit:700};
const JAR_SND = {landed:-1, ac:null};
function jarClink(c){ if(!(typeof inObs==='function'&&inObs())) return; window.__jarClinks=(window.__jarClinks||0)+1; const name=c.s_coin||'moneda', vol=c.v_coin===undefined?0.6:+c.v_coin; if(!vol||name==='none') return;
  try{ const a=JAR_SND.ac||(JAR_SND.ac=new AudioContext({sampleRate:SR})); if(a.state!=='running') a.resume(); const d=synth(name), b=a.createBuffer(1,d.length,SR); b.copyToChannel(d,0);
    const s=a.createBufferSource(), g=a.createGain(); s.buffer=b; s.playbackRate.value=0.94+Math.random()*0.12; g.gain.value=vol; s.connect(g).connect(a.destination); s.start(); }catch(e){} }
// episodios (cuándo se ve): las monedas que caen seguidas forman uno; termina «quieto» s después de la última
function jarEpisodes(times,stay){ const eps=[]; let e=null; for(const t of times){ if(!e||t-JAR_T.enter>e.end){ e={start:t-JAR_T.enter,end:t+JAR_T.fall+stay,first:t}; eps.push(e); } else e.end=Math.max(e.end,t+JAR_T.fall+stay); } return eps; }
ELEMENTS.jarra = { label:'Jarra de apoyos', tab:'stream', live:true, persistable:true, alwaysOn:true,
  hint:'Una jarra que se llena de monedas con los bits, Kicks, subs y Super Chats. Por defecto solo aparece cuando llega un apoyo: entra, recoge las monedas una a una (con tintineo), enseña quién fue, se queda unos segundos y se va. Con meta. Empieza de cero cada día a las 6:00.',
  obsHint:'En OBS siempre está activa (no hace falta marcar nada): en el modo «Solo cuando hay apoyo» no se ve hasta que llega uno. Para vaciarla a mano: una acción que mande {"choky":"jarra-reset"}.',
  defaults:{title:'JARRA DE APOYOS', meta:200, porSub:5, porDolar:2, porFollow:0, modo:'apoyo', entrada:'zoom', salida:'mismo', quieto:6, pos:'bl', scale:1, dur:16, s_coin:'moneda', v_coin:0.6},
  fields:[{k:'title',t:'text',label:'Título'},{k:'meta',t:'range',label:'Meta (monedas)',min:20,max:500,step:10},
    {k:'modo',t:'select',label:'Cuándo se ve',rerender:true,opts:[['apoyo','Solo cuando hay apoyo (entra, recoge y se va)'],['siempre','Siempre visible']]},
    {k:'entrada',t:'select',label:'Cómo entra',opts:[['zoom','Zoom suave'],['abajo','Desde abajo'],['lado','Desde su lado (izquierda o derecha, según dónde esté)'],['fundido','Fundido']],show:c=>c.modo!=='siempre'},
    {k:'salida',t:'select',label:'Cómo se va',opts:[['mismo','Por donde vino'],['fantasma','Se desvanece como un fantasma']],show:c=>c.modo!=='siempre'},
    {k:'quieto',t:'range',label:'Tiempo en pantalla después de la última moneda',min:2,max:20,step:0.5,unit:' s',show:c=>c.modo!=='siempre'},
    {k:'porSub',t:'range',label:'Monedas por sub / regalo',min:1,max:20,step:1},{k:'porDolar',t:'range',label:'Monedas por cada dólar de Super Chat',min:1,max:10,step:1},
    {k:'porFollow',t:'range',label:'Monedas por follow',min:0,max:5,step:1},{k:'dur',t:'range',label:'Duración (videos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['coin','Moneda','click','moneda']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||16),
  cues:c=>{ const q=[['in',c.modo==='siempre'?0.02:0.3]]; if(!inObs()){ const D=Math.max(4,+c.dur||16); for(let i=0;i<10;i++){ const t=1.3+i*JAR_T.gap/1000+JAR_T.fall*0.6/1000; if(t<D) q.push(['coin',t]); } } return q; },
  idle:()=>[0,0], still:c=>c.modo==='siempre'?9:4,
  onLive(c,ev,L){ if(ev.kind==='jarra-reset'){ L.jar={day:streamDay(),n:0,times:[]}; return; } const n=jarAdd(c,ev); if(!n) return;
    if(!L.jar||L.jar.day!==streamDay()) L.jar={day:streamDay(),n:0,times:[]}; const J=L.jar, now=Date.now(), stay=clamp(+c.quieto||6,2,20)*1000, last=J.times.length?J.times[J.times.length-1]:-1e15;
    const visible=c.modo!=='siempre'&&now<last+JAR_T.fall+stay;   /* se está viendo: a la cola; si no, primero entra la jarra */
    let t0=c.modo==='siempre'?Math.max(now,last+JAR_T.gap):visible?Math.max(now,last+JAR_T.gap):now+JAR_T.enter; const m=Math.min(n,60);
    for(let i=0;i<m;i++) J.times.push(t0+i*JAR_T.gap); J.n+=n; if(J.times.length>120) J.times.splice(0,J.times.length-120);
    const amt=ev.amount!==undefined&&ev.amount!==''?String(ev.amount):''; J.last={user:ev.user||'',kind:ev.kind,amt,n,at:t0}; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return; const live=typeof inObs==='function'&&inObs()&&!c._bbm, meta=Math.max(1,+c.meta||200), apoyo=c.modo!=='siempre';
    const stay=clamp(+c.quieto||6,2,20)*1000; let now, times, total, lastEv;
    if(live){ const J=LIVE.jar&&LIVE.jar.day===streamDay()?LIVE.jar:{n:0,times:[]}; now=Date.now(); times=J.times; total=J.n; lastEv=J.last; }
    else if(apoyo){ const P=Math.max(8000,stay+5000), q=(t*1000)%P; now=q; times=Array.from({length:10},(_,i)=>1300+i*JAR_T.gap); total=40+10; lastEv={user:'BitsMan',amt:'1000',kind:'bits',at:1300}; }
    else { now=t*1000; times=[]; total=Math.floor(Math.min(meta*0.8,(t%30)*6)); }
    // ¿se ve? (modo «solo cuando hay apoyo»)
    let pin=1, pout=0; if(apoyo){ const E=jarEpisodes(times,stay).filter(e=>e.start<=now&&now<=e.end+JAR_T.exit).pop(); if(!E){ window.__jar={visible:false, landed:total}; return; } pin=clamp((now-E.start)/JAR_T.enter); pout=clamp((now-E.end)/JAR_T.exit); }
    const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H)*(+c.scale||1), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`;
    const jw=230*u, jh=280*u, w=jw+60*u, h=jh+90*u, {x,y}=place(W,H,c,w,h,40), cx=x+w/2, by=y+h-20*u, r=13*u, acc=(T&&T.flash)||P.acc, ol=(T&&T.outline)||[P.acc,P.acc2||P.acc];
    // monedas: las viejas ya están dentro; las de la cola caen una a una
    const recent=times.length, old=Math.max(0,total-recent); let landed=old, bump=0; const coins=[], sparks=[];
    for(let j=0;j<recent;j++){ const ti=times[j], i=old+j; if(now<ti) continue; const age=now-ti; if(age>=JAR_T.fall){ landed++; coins.push([i,1]); const land=ti+JAR_T.fall*0.62, da=now-land; if(da<380){ bump+=Math.exp(-da/120); sparks.push([i,da/380]); } } else coins.push([i,age/JAR_T.fall]); }
    if(!live&&!apoyo) for(let i=0;i<total;i++) coins.push([i,1]); else for(let i=0;i<old;i++) coins.unshift([i,1]);
    if(live&&apoyo&&landed!==JAR_SND.landed){ if(JAR_SND.landed>=0&&landed>JAR_SND.landed) jarClink(c); JAR_SND.landed=landed; }
    const shown=live||apoyo?landed:total;
    // entrada / salida
    const eIn=easeOutBack(pin), side=String(c.pos||'').includes('r')?1:-1, ent=c.entrada||'zoom', ghost=c.salida==='fantasma';
    let dx=0, dy=0, sc=1, al=1; const k1=1-eIn, k2=ghost?0:easeIO(pout);
    if(apoyo){ const kk=Math.max(k1,k2); if(ent==='abajo') dy=kk*(H-y+40*u); else if(ent==='lado') dx=side*kk*(side>0?W-x:x+w); else if(ent==='zoom'){ sc=Math.max(0.01,1-0.45*kk); al=clamp(1-kk*1.3); } else al=clamp(1-kk);
      if(ghost&&pout>0){ al*=1-pout; dy-=pout*50*u; } al*=clamp(pin*3); }
    if(al<=0.003) return;
    ctx.save(); ctx.globalAlpha=al; if(ghost&&pout>0) ctx.filter=`blur(${(pout*6*u).toFixed(1)}px)`;
    ctx.translate(cx+dx,by+dy); ctx.scale(sc*(1+0.025*bump),sc*(1-0.045*bump)); ctx.translate(-cx,-by);   /* «bote» de la jarra con cada moneda */
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`900 ${20*u}px ${F}`; ctx.fillStyle=P.acc; ctx.shadowColor='rgba(0,0,0,.6)'; ctx.shadowBlur=6*u; ctx.fillText(String(c.title||'').toUpperCase(),cx,y+16*u);
    ctx.font=`800 ${18*u}px ${F}`; ctx.fillStyle='#FFFFFF'; ctx.fillText(`${Math.min(shown,99999).toLocaleString('es')} / ${meta}`,cx,y+42*u); ctx.shadowColor='transparent';
    const jarPath=()=>{ ctx.beginPath(); ctx.moveTo(cx-jw/2+14*u,by-jh); ctx.lineTo(cx-jw/2,by-jh+30*u); ctx.lineTo(cx-jw/2,by-18*u); ctx.quadraticCurveTo(cx-jw/2,by,cx-jw/2+18*u,by); ctx.lineTo(cx+jw/2-18*u,by); ctx.quadraticCurveTo(cx+jw/2,by,cx+jw/2,by-18*u); ctx.lineTo(cx+jw/2,by-jh+30*u); ctx.lineTo(cx+jw/2-14*u,by-jh); ctx.closePath(); };
    jarPath(); ctx.fillStyle='rgba(255,255,255,.08)'; ctx.fill();
    const lim=Math.floor(meta*1.1), drawCoin=(px,py)=>{ const g=ctx.createRadialGradient(px-r*0.3,py-r*0.3,r*0.1,px,py,r); g.addColorStop(0,'#FFF3B0'); g.addColorStop(0.6,'#F5C33B'); g.addColorStop(1,'#B07A10'); ctx.beginPath(); ctx.arc(px,py,r,0,TAU); ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=1.6*u; ctx.strokeStyle=ol[0]; ctx.stroke(); };
    // las que caen: desde arriba de la jarra (fuera del vidrio) hasta su sitio, con un rebote pequeño
    ctx.save(); for(const [i,p] of coins){ if(i>=lim) continue; const [px,py]=jarPos(i,jw-16*u,jh,r); const yEnd=by-6*u+py, yTop=by-jh-70*u; let yy=yEnd;
      if(p<1){ if(p<0.62) yy=yTop+(yEnd-yTop)*(p/0.62)**2; else { const b=(p-0.62)/0.38; yy=yEnd-Math.abs(Math.sin(b*Math.PI))*(1-b)*16*u; } }
      if(p>=1){ ctx.save(); jarPath(); ctx.clip(); drawCoin(cx+px,yy); ctx.restore(); } else drawCoin(cx+px,yy); }
    ctx.restore();
    jarPath(); ctx.lineWidth=4*u; const gb=ctx.createLinearGradient(cx-jw/2,by-jh,cx+jw/2,by); ol.forEach((col,i,a)=>gb.addColorStop(i/Math.max(1,a.length-1),col)); ctx.strokeStyle=gb; ctx.shadowColor=rgba(acc,0.6); ctx.shadowBlur=14*u; ctx.stroke(); ctx.shadowBlur=0;
    ctx.fillStyle='rgba(255,255,255,.18)'; rr(ctx,cx-jw/2+14*u,by-jh+40*u,10*u,jh*0.6,5*u); ctx.fill();
    // chispas del tema donde cae cada moneda
    const sp=T&&(T.particles||[]).find(q=>q.shape&&SHAPES[q.shape]); for(const [i,q] of sparks){ const [px,py]=jarPos(i,jw-16*u,jh,r); for(let s=0;s<5;s++){ const a=TAU*hr(i*7+s,301), d=(10+28*q)*u;
      ctx.save(); ctx.globalAlpha*=1-q; ctx.translate(cx+px+Math.cos(a)*d,by-6*u+py+Math.sin(a)*d-12*u*q); if(sp) SHAPES[sp.shape](ctx,u*0.8,sp.colors[s%sp.colors.length],{age:q,u:j=>hr(i,j+310),G:{t,F:'Inter'}}); else { ctx.fillStyle=s%2?'#FFFFFF':acc; star4(ctx,0,0,6*u); } ctx.restore(); } }
    // quién fue y cuánto (unos segundos)
    if(lastEv&&apoyo){ const la=now-lastEv.at; if(la>-JAR_T.enter&&la<4200){ const a2=clamp(Math.min((la+JAR_T.enter)/300,(4200-la)/500)); const lab=lastEv.amt?`+${lastEv.amt}${/^[\d.,]+$/.test(lastEv.amt)?' '+({bits:'bits',kicks:'Kicks'}[lastEv.kind]||''):''}`:`+${lastEv.n||''}`;
      ctx.save(); ctx.globalAlpha*=a2; ctx.font=`900 ${22*u}px ${F}`; const txt=`${lab} · ${shortName(String(lastEv.user||''),18)}`, tw=ctx.measureText(txt).width+28*u; rr(ctx,cx-tw/2,by-jh-58*u,tw,36*u,18*u); ctx.fillStyle=rgba(P.bg||'#15121D',0.9); ctx.fill(); ctx.strokeStyle=acc; ctx.lineWidth=2*u; ctx.stroke();
      ctx.fillStyle='#FFFFFF'; ctx.fillText(txt,cx,by-jh-40*u); ctx.restore(); } }
    if(shown>=meta){ ctx.font=`900 ${24*u}px ${F}`; ctx.fillStyle=acc; ctx.globalAlpha*=(0.7+0.3*Math.sin(t*6)); ctx.fillText('¡META!',cx,by-jh/2); }
    ctx.restore(); window.__jar={visible:true, landed, al}; },
  name:c=>'JarraDeApoyos' };


// ======================= TEMPORIZADOR SUBATHON =======================
// Cuenta atrás que crece con cada evento (segundos por sub, regalo, bits, Kicks, Super Chat, raid, follow). Se guarda al recargar.
// Comandos (acción choky_subathon.cs, solo tú y tus moderadores): !subathon +10 · -5 · pausa · sigue · reinicia (minutos).
function sbtSecs(c,ev){ const k=ev.kind, a=parseFloat(String(ev.amount||'').replace(/[^\d.]/g,''))||0;
  if(['sub','resub','member'].includes(k)) return +c.sSub||60; if(['gift','giftmember','giftbomb'].includes(k)) return (+c.sSub||60)*Math.max(1,a||1);
  if(k==='bits'||k==='kicks') return Math.floor(a/100)*(+c.s100||30); if(['superchat','supersticker','tip'].includes(k)) return Math.round((a||1)*(+c.sDolar||12));
  if(k==='raid') return +c.sRaid||0; if(k==='follow') return +c.sFollow||0; return 0; }
const fmtHMS = s=>{ s=Math.max(0,Math.floor(s)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return `${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`; };
ELEMENTS.subathon = { label:'Temporizador subathon', tab:'stream', live:true, persistable:true, alwaysOn:true,
  hint:'Cuenta atrás de subathon: cada sub, regalo, bits, Kicks, Super Chat (y si quieres raids y follows) añade tiempo. Con !subathon (acción choky_subathon.cs) tú y tus moderadores suman, restan, pausan o reinician.',
  obsHint:'En OBS siempre está visible (no hace falta marcar nada). El tiempo se guarda aunque recargues la fuente o reinicies OBS.',
  defaults:{title:'SUBATHON', inicio:120, sSub:60, s100:30, sDolar:12, sRaid:0, sFollow:0, pos:'tr', scale:1, dur:12},
  fields:[{k:'title',t:'text',label:'Título'},{k:'inicio',t:'range',label:'Tiempo al empezar',min:10,max:1440,step:10,unit:' min'},
    {k:'sSub',t:'range',label:'Por cada sub o regalo',min:0,max:600,step:10,unit:' s'},{k:'s100',t:'range',label:'Por cada 100 bits o Kicks',min:0,max:300,step:5,unit:' s'},
    {k:'sDolar',t:'range',label:'Por cada dólar de Super Chat',min:0,max:120,step:1,unit:' s'},{k:'sRaid',t:'range',label:'Por raid',min:0,max:600,step:10,unit:' s'},{k:'sFollow',t:'range',label:'Por follow',min:0,max:60,step:1,unit:' s'},
    {k:'dur',t:'range',label:'Duración (videos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['add','Tiempo añadido','click','pop']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), cues:()=>[['in',0.02]], idle:()=>[0,0], still:c=>4.6,
  onLive(c,ev,L){ const now=Date.now(); if(!L.sbt) L.sbt={end:now+(+c.inicio||120)*60000,paused:false,rem:0,last:null};
    const S=L.sbt, left=()=>S.paused?S.rem:Math.max(0,S.end-now), set=ms=>{ if(S.paused) S.rem=Math.max(0,ms); else S.end=now+Math.max(0,ms); };
    if(ev.kind==='subathon'){ const op=String(ev.op||'').toLowerCase(), m=+ev.min||0;
      if(op==='pausa'&&!S.paused){ S.rem=left(); S.paused=true; } else if(op==='sigue'&&S.paused){ S.end=now+S.rem; S.paused=false; }
      else if(op==='reinicia') { S.paused=false; S.end=now+(m>0?m:(+c.inicio||120))*60000; } else if(op==='suma'&&m) { set(left()+m*60000); S.last={s:m*60,user:sbText(ev.user||'',40),at:now}; }
      return; }
    const s=sbtSecs(c,ev); if(s>0){ set(left()+s*1000); S.last={s,user:ev.user,at:now}; } },
  draw(ctx,W,H,t,c,alpha){ const live=typeof inObs==='function'&&inObs()&&!c._bbm, S=live?LIVE.sbt:null, now=Date.now();
    const left=live?(S?(S.paused?S.rem:Math.max(0,S.end-now))/1000:(+c.inicio||120)*60):Math.max(0,(+c.inicio||120)*60-t+Math.floor(t/4)*60), paused=live&&S&&S.paused;
    const last=live?(S&&S.last):{s:60,user:'Laurita',at:0}, lastAge=live?(last?(now-last.at)/1000:99):(t%4);
    const f=streamFrame(ctx,W,H,t,c,alpha,360,132,[0.35]); if(!f) return; const {k,x,y,w,h,F,P,T}=f;
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`900 ${17*k}px ${F}`; ctx.fillStyle=P.acc; ctx.fillText(String(c.title||'').toUpperCase()+(paused?' · EN PAUSA':''),x+w/2,y+28*k);
    const txt=fmtHMS(left), pulse=lastAge<0.6?1+0.06*Math.sin(lastAge/0.6*Math.PI):1; ctx.save(); ctx.translate(x+w/2,y+78*k); ctx.scale(pulse,pulse);
    ctx.font=`900 ${54*k}px ${F}`; ctx.fillStyle=paused?P.mute:P.ink; if(T){ ctx.shadowColor=rgba(T.flash||P.acc,0.6); ctx.shadowBlur=14*k; } ctx.fillText(txt,0,0); ctx.restore();
    if(last&&lastAge<3){ const a=clamp(Math.min(lastAge/0.2,(3-lastAge)/0.6)); ctx.save(); ctx.globalAlpha*=a; ctx.font=`900 ${20*k}px ${F}`; ctx.fillStyle=P.acc; ctx.fillText(`+${fmtHMS(last.s).replace(/^0:/,'')}${last.user?' · '+shortName(last.user,16):''}`,x+w/2,y+h+14*k-lastAge*10*k); ctx.restore(); }
    f.done(); },
  name:c=>'Subathon' };
