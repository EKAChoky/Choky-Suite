// ---------- v4.8: LLUVIA DE EMOTES · LISTA DE EVENTOS · JARRA DE APOYOS · TEMPORIZADOR SUBATHON (pestaña Stream) ----------
// Todos funcionan con Streamer.bot en el .html de OBS (y como capa de Escenas). En la vista previa enseñan datos de ejemplo.

// ======================= LLUVIA DE EMOTES =======================
// Los emotes del chat (las imágenes que manda Streamer.bot: Twitch, Kick, YouTube) y los emoji se mueven con física. Siempre
// reaccionan al chat (aparte de !lluvia). v4.10: estilos de movimiento (uno para el chat, otro para !lluvia y otro para los
// eventos): lluvia, rebote (como el logo del DVD), cruzar, flotar, aparecer suave, pop, globo, cometa, al azar… más los de antes
// (explosión, fuente, tornado). Combo: el mismo emote de varias personas seguidas crece o se multiplica con un «x5».
// Espera por persona, bots ignorados, plataformas sí/no, zona donde salen (en Escenas, la caja de la capa).
const EMO_Q = [];            // pedidos en vivo (los llena onLive; los recoge la simulación)
const EMO_IMG = new Map();   // url → {im, ok: 0 cargando | 1 lista | -1 falló}
function emoImg(url){ let e=EMO_IMG.get(url); if(e) return e; e={im:new Image(),ok:0}; e.im.onload=()=>{ e.ok=1; }; e.im.onerror=()=>{ e.ok=-1; }; e.im.decoding='async'; e.im.src=url; EMO_IMG.set(url,e);
  if(EMO_IMG.size>300){ const k=EMO_IMG.keys().next().value; EMO_IMG.delete(k); } return e; }
const EMOJI_CV = new Map();  // emoji → lienzo de 96 px (dibujar texto 500 veces por fotograma sería lento)
function emojiCv(ch){ let c=EMOJI_CV.get(ch); if(c) return c; c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(96,96):Object.assign(document.createElement('canvas'),{width:96,height:96});
  const x=c.getContext('2d'); x.font='80px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(ch,48,52); EMOJI_CV.set(ch,c); return c; }
const EMO_RE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu;
const emojisOf = s=>String(s||'').match(EMO_RE)||[];
const EMO_DEMO = ['🎉','😂','❤️','🔥','👏','🐶','😍','💜','⭐','🙌'];
const EMO_BIG = {sub:20, resub:20, member:20, gift:6, giftmember:6, giftbomb:8, raid:1, bits:0.1, kicks:0.1, superchat:25, supersticker:25, tip:25};
const EMO_STYLES = [['lluvia','Lluvia (cae con gravedad)'],['rebote','Rebote (por los bordes, como el logo del DVD)'],['cruzar','Cruzar la pantalla (recto u ondulado)'],['flotar','Flotar (sube despacio, como burbujas)'],
  ['aparecer','Aparecer suave (en un sitio al azar)'],['pop','Pop (salta y explota en partículas)'],['globo','Globo (sube balanceándose)'],['cometa','Cometa (rápido, con estela)'],['explosion','Explosión desde abajo'],['fuente','Fuente'],['tornado','Tornado'],['azar','Al azar (mezcla)']];
const EMO_MIX = ['lluvia','rebote','cruzar','flotar','aparecer','pop','globo','cometa'];
const EMO_NAMES = new Map();   // nombre del emote → imagen (para «!lluvia Kappa»: los que ya salieron en el chat)
const emoBots = c=>new Set(String(c.bots??SAL_BOTS).toLowerCase().split(/[,\s]+/).filter(Boolean));
// lo que pide un evento: {items:[{url}|{emoji}|{mascot}|{tp}], mode, big, user, chat}
function emoRequest(c,ev){ if(ev.kind==='chat'){ (ev.emotes||[]).forEach(e=>{ if(e.name){ EMO_NAMES.set(e.name.toLowerCase(),e.url); if(EMO_NAMES.size>500) EMO_NAMES.delete(EMO_NAMES.keys().next().value); } });
    if(c.chat===false) return null; const pl=ev.platform; if((pl==='tw'&&c.on_tw===false)||(pl==='yt'&&c.on_yt===false)||(pl==='kick'&&c.on_kick===false)) return null;
    if(emoBots(c).has(String(ev.user||'').toLowerCase())) return null;
    const it=[]; (ev.emotes||[]).forEach(e=>it.push({url:e.url,key:e.url})); if(c.emoji!==false) emojisOf(ev.message).forEach(ch=>it.push({emoji:ch,key:ch})); if(!it.length) return null;
    return {items:it.slice(0,Math.max(1,+c.maxMsg||8)),cool:true,user:String(ev.user||'').toLowerCase(),mode:c.mode||'lluvia',chat:true}; }
  if(ev.kind==='lluvia'){ const e=String(ev.emote||''), n=clamp(+ev.count||30,1,200), nm=EMO_NAMES.get(e.toLowerCase()), it=/^https:\/\//.test(ev.url||'')?{url:ev.url}:emojisOf(e).length?{emoji:emojisOf(e)[0]}:/^https:\/\//.test(e)?{url:e}:nm?{url:nm}:{tp:true};
    return {items:Array(n).fill(it), mode:ev.mode||c.cmdMode||c.mode||'lluvia'}; }
  if(ev.kind==='supersticker'&&ev.image) return {items:Array(12).fill({url:ev.image}), big:true, mode:c.evMode||'explosion'};
  const k=EMO_BIG[ev.kind]; if(!k||c.events===false) return null;
  const amt=parseFloat(String(ev.amount||'').replace(/[^\d.]/g,''))||1, n=Math.round(clamp(ev.kind==='raid'?Math.min(120,amt):k*(k<1?amt:Math.max(1,ev.kind.startsWith('gift')?amt:1)),8,160));
  const it=c.evImg==='tema'?{tp:true}:{mascot:true}; return {items:Array(n).fill(it), mode:c.evMode||'explosion', big:true}; }
const EMO_SIMS = new Map();
const EMO_DT = 1/120;
function emoSim(c,W,H){ const key=[c.mode,c.cmdMode,c.evMode,c.cap,c.size,c.life,c.coll,c.grav,c.bounce,c.vel,c.area,W>=H?'h':'v'].join('|'); let s=EMO_SIMS.get(key);
  if(!s){ if(EMO_SIMS.size>8) EMO_SIMS.clear(); s={t:0,ps:[],pend:[],n:0,cool:new Map(),combo:new Map(),a:W/H}; EMO_SIMS.set(key,s); } return s; }
// zona donde salen (en unidades de alto: x 0…a, y 0…1)
function emoArea(c,a){ const z=c.area||'pantalla'; if(z==='arriba') return [0,0,a,0.35]; if(z==='abajo') return [0,0.65,a,1];
  if(z==='caja'){ const x0=clamp(+c.ax||0,0,100)/100*a, y0=clamp(+c.ay||0,0,100)/100, x1=x0+clamp(+c.aw||100,5,100)/100*a, y1=y0+clamp(+c.ah||100,5,100)/100; return [x0,y0,Math.min(a,x1),Math.min(1,y1)]; } return [0,0,a,1]; }
function emoSpawn(s,c,it,mode,big,combo){ const a=s.a, sp=clamp((+c.vel||100)/100,0.2,4), i=s.n++, R=j=>hr(i,j); if(mode==='azar') mode=EMO_MIX[Math.floor(R(19)*EMO_MIX.length)];
  const cm=combo>1&&c.combo!=='no'?(c.combo==='multiplica'?1:Math.min(3,1+0.25*(combo-1))):1, r=(+c.size||7)/100*(big?1.25:1)*(0.8+0.4*R(3))*cm, [X0,Y0,X1,Y1]=emoArea(c,a);
  let p={x:X0+R(1)*(X1-X0), y:Y0-r, vx:(R(2)-0.5)*0.25*sp, vy:R(4)*0.35*sp, a:R(5)*TAU, va:(R(6)-0.5)*6*clamp((+c.rot??100)/100,0,3), r, born:s.t, it, mode, combo:combo>1?combo:0, tr:[]};
  if(mode==='explosion'){ const ang=-Math.PI/2+(R(7)-0.5)*2.1, v=(1.5+R(8)*1.1)*sp; Object.assign(p,{x:(X0+X1)/2+(R(1)-0.5)*0.1, y:Y1+r, vx:Math.cos(ang)*v, vy:Math.sin(ang)*v}); }
  else if(mode==='fuente'){ const ang=-Math.PI/2+(R(7)-0.5)*0.6, v=(1.7+R(8)*0.5)*sp; Object.assign(p,{x:(X0+X1)/2+(R(1)-0.5)*0.03, y:Y1+r, vx:Math.cos(ang)*v, vy:Math.sin(ang)*v}); }
  else if(mode==='tornado'){ Object.assign(p,{x:(X0+X1)/2, y:Y1+r, vx:0, vy:(-0.55-R(8)*0.25)*sp, ph:R(7)*TAU}); }
  else if(mode==='rebote'){ const ang=R(7)*TAU, v=(0.35+0.25*R(8))*sp; Object.assign(p,{x:X0+r+R(1)*Math.max(0,X1-X0-2*r), y:Y0+r+R(9)*Math.max(0,Y1-Y0-2*r), vx:Math.cos(ang)*v, vy:Math.sin(ang)*v, va:(R(6)-0.5)*1.2}); }
  else if(mode==='cruzar'){ const fromL=R(7)<0.5, v=(0.35+0.25*R(8))*sp; Object.assign(p,{x:fromL?X0-r:X1+r, y:Y0+r+R(9)*Math.max(0,Y1-Y0-2*r), vx:fromL?v:-v, vy:0, wave:R(10)<0.5?0:0.04+0.05*R(11), ph:R(12)*TAU}); p.y0=p.y; }
  else if(mode==='flotar'||mode==='globo'){ Object.assign(p,{x:X0+r+R(1)*Math.max(0,X1-X0-2*r), y:Y1+r, vx:0, vy:-(mode==='globo'?0.16:0.09)*(0.7+0.6*R(8))*sp, ph:R(12)*TAU, va:(R(6)-0.5)*0.4}); p.x0=p.x; }
  else if(mode==='aparecer'||mode==='pop'){ Object.assign(p,{x:X0+r+R(1)*Math.max(0,X1-X0-2*r), y:Y0+r+R(9)*Math.max(0,Y1-Y0-2*r), vx:0, vy:0, va:0, ph:R(12)*TAU}); }
  else if(mode==='cometa'){ const fromL=R(7)<0.5, v=(1.1+0.5*R(8))*sp; Object.assign(p,{x:fromL?X0-r:X1+r, y:Y0+R(9)*(Y1-Y0)*0.5, vx:fromL?v:-v, vy:v*0.35, va:0}); }
  const cap=clamp(+c.cap||150,10,600); if(s.ps.length>=cap) s.ps.splice(0,s.ps.length-cap+1); s.ps.push(p); }
const EMO_FREE = {rebote:1,cruzar:1,flotar:1,globo:1,aparecer:1,pop:1,cometa:1};
function emoStep(s,c,live){ const g=(+c.grav||100)/100*2.2, rest=clamp((+c.bounce||55)/100,0,0.95), life=Math.max(1,+c.life||6), a=s.a, dt=EMO_DT;
  // de los pedidos pendientes van saliendo ~70 por segundo (las explosiones, de golpe)
  let k=0; while(s.pend.length&&k<(s.pend[0].burst?40:1)){ const q=s.pend[0]; emoSpawn(s,c,q.it,q.mode,q.big,q.combo); q.left--; if(q.left<=0) s.pend.shift(); else if(!q.burst&&(s.n%2)) break; k++; }
  const ps=s.ps, trail=c.trail||false; for(let i=ps.length-1;i>=0;i--){ const p=ps[i]; const age=s.t-p.born;
    if(age>life){ ps.splice(i,1); continue; }
    if((trail||p.mode==='cometa')&&Math.floor(age*60)!==p.trK){ p.trK=Math.floor(age*60); p.tr.unshift([p.x,p.y,p.a]); if(p.tr.length>8) p.tr.pop(); }
    if(EMO_FREE[p.mode]){
      if(p.mode==='rebote'){ p.x+=p.vx*dt; p.y+=p.vy*dt; const [X0,Y0,X1,Y1]=emoArea(c,a); if(p.x<X0+p.r&&p.vx<0||p.x>X1-p.r&&p.vx>0) p.vx=-p.vx; if(p.y<Y0+p.r&&p.vy<0||p.y>Y1-p.r&&p.vy>0) p.vy=-p.vy; }
      else if(p.mode==='cruzar'){ p.x+=p.vx*dt; p.y=p.y0+(p.wave?Math.sin(p.ph+age*4)*p.wave:0); if(p.x<-0.3||p.x>a+0.3){ ps.splice(i,1); continue; } }
      else if(p.mode==='flotar'||p.mode==='globo'){ p.y+=p.vy*dt; p.x=p.x0+Math.sin(p.ph+age*(p.mode==='globo'?1.6:2.4))*(p.mode==='globo'?0.05:0.02); p.a=Math.sin(p.ph+age*1.6)*(p.mode==='globo'?0.25:0.1); if(p.y<-0.3){ ps.splice(i,1); continue; } }
      else if(p.mode==='cometa'){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.a=Math.atan2(p.vy,p.vx); if(p.x<-0.4||p.x>a+0.4||p.y>1.4){ ps.splice(i,1); continue; } }
      else if(p.mode==='aparecer'){ p.a=Math.sin(p.ph+age*7)*0.12*Math.exp(-age); }
      p.a+=p.va*dt*(p.mode==='rebote'?1:0); continue; }
    if(p.mode==='tornado'&&age<life*0.55){ const tx=a/2+Math.cos(p.ph+age*5)*(0.04+0.35*(1-p.y)); p.vx+=(tx-p.x)*18*dt-p.vx*4*dt; p.vy+=(-0.7-p.vy)*2*dt; }
    else p.vy+=g*dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.a+=p.va*dt;
    if(p.y+p.r>1){ p.y=1-p.r; if(p.vy>0){ p.vy=-p.vy*rest; p.vx*=0.86; p.va*=0.8; if(Math.abs(p.vy)<0.08) p.vy=0; } }
    if(p.x<p.r&&p.vx<0){ p.x=p.r; p.vx=-p.vx*rest; } if(p.x>a-p.r&&p.vx>0){ p.x=a-p.r; p.vx=-p.vx*rest; } }
  if(c.coll){ const cell=0.12, G=new Map(); ps.forEach((p,i)=>{ if(EMO_FREE[p.mode]) return; const key=Math.floor(p.x/cell)+','+Math.floor(p.y/cell); (G.get(key)||G.set(key,[]).get(key)).push(i); });
    ps.forEach((p,i)=>{ if(EMO_FREE[p.mode]) return; const cx=Math.floor(p.x/cell), cy=Math.floor(p.y/cell); for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++){ const L=G.get((cx+dx)+','+(cy+dy)); if(!L) continue;
      for(const j of L){ if(j<=i) continue; const q=ps[j], ex=q.x-p.x, ey=q.y-p.y, d=Math.hypot(ex,ey), m=(p.r+q.r)*0.8; if(d>0&&d<m){ const o=(m-d)/2, nx=ex/d, ny=ey/d; p.x-=nx*o; p.y-=ny*o; q.x+=nx*o; q.y+=ny*o;
        const rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny; if(rv<0){ const im=-(1+rest)*rv/2; p.vx-=im*nx; p.vy-=im*ny; q.vx+=im*nx; q.vy+=im*ny; } } } } }); }
  s.t+=dt; }
function emoQueue(s,c,req){ if(!req) return;
  if(req.cool){ const cd=Math.max(0,+c.cool||0), u=req.user||'?'; if(s.t-(s.cool.get(u)??-1e9)<cd) return; s.cool.set(u,s.t); if(s.cool.size>500) s.cool.delete(s.cool.keys().next().value); }   /* espera POR PERSONA */
  const mode=req.mode||c.mode||'lluvia', burst=mode==='explosion', cw=Math.max(1,+c.comboS||5);
  req.items.forEach(it=>{ let combo=0; if(req.chat&&c.combo!=='no'&&it.key){ const e=s.combo.get(it.key); combo=(e&&s.t-e.t<cw&&e.u!==req.user)?e.n+1:1; s.combo.set(it.key,{n:combo,t:s.t,u:req.user}); if(s.combo.size>300) s.combo.delete(s.combo.keys().next().value); }
    const copies=combo>1&&c.combo==='multiplica'?Math.min(8,combo):1; for(let j=0;j<copies;j++) s.pend.push({it,mode,big:!!req.big,left:1,burst,combo}); }); }
ELEMENTS.emotes = { label:'Lluvia de emotes', tab:'stream', live:true, chat:true, persistable:true, alwaysOn:true,
  hint:'Los emotes del chat (Twitch, Kick, YouTube) y los emoji se mueven por la pantalla con el estilo que elijas (lluvia, rebote, cruzar, flotar, pop, globo, cometa…). Reaccionan SIEMPRE al chat; además !lluvia (acción choky_lluvia.cs, solo tú y tus moderadores) y los eventos (lluvia grande con tu mascota o las partículas del tema). Combo: si varias personas mandan el mismo emote seguido, crece o se multiplica con un «x5».',
  obsHint:'En OBS siempre está visible (no hace falta marcar nada). Ponlo a pantalla completa encima de todo. Si una imagen de emote no carga, sale una estrella del tema.',
  defaults:{mode:'lluvia', cmdMode:'lluvia', chat:true, emoji:true, maxMsg:8, cool:2, bots:SAL_BOTS, on_tw:true, on_yt:true, on_kick:true, events:true, evImg:'mascota', evMode:'explosion',
    cap:150, size:7, vel:100, rot:100, life:6, trail:false, glow:false, area:'pantalla', ax:10, ay:10, aw:80, ah:80, combo:'crece', comboS:5, coll:false, grav:100, bounce:55, dur:12},
  fields:[{k:'h_chat',t:'h',label:'El chat (siempre activo)'},{k:'chat',t:'check',label:'Reaccionar a cada emote o emoji del chat'},{k:'mode',t:'select',label:'Estilo de los emotes del chat',opts:EMO_STYLES},
    {k:'emoji',t:'check',label:'También los emoji (😂🔥…)'},{k:'maxMsg',t:'range',label:'Máximo por mensaje',min:1,max:30,step:1},{k:'cool',t:'range',label:'Espera por persona',min:0,max:30,step:0.5,unit:' s'},
    {k:'on_tw',t:'check',label:'Twitch'},{k:'on_yt',t:'check',label:'YouTube'},{k:'on_kick',t:'check',label:'Kick'},{k:'bots',t:'area',label:'Ignorar (bots, separados por comas)'},
    {k:'combo',t:'select',label:'Combo (el mismo emote de varias personas seguidas)',opts:[['crece','Crece y enseña «x5»'],['multiplica','Se multiplica y enseña «x5»'],['no','Sin combo']]},{k:'comboS',t:'range',label:'Ventana del combo',min:1,max:20,step:1,unit:' s',show:c=>c.combo!=='no'},
    {k:'h_cmd',t:'h',label:'!lluvia y eventos'},{k:'cmdMode',t:'select',label:'Estilo de !lluvia',opts:EMO_STYLES},
    {k:'events',t:'check',label:'Lluvia grande con los eventos (sub, raid, regalos, bits…)'},
    {k:'evImg',t:'select',label:'En los eventos caen',opts:[['mascota','Mi mascota'],['tema','Partículas del tema']],show:c=>c.events!==false},
    {k:'evMode',t:'select',label:'Estilo de los eventos',opts:EMO_STYLES,show:c=>c.events!==false},
    {k:'h_look',t:'h',label:'Cómo se ven'},{k:'size',t:'range',label:'Tamaño',min:3,max:16,step:0.5,unit:' %'},{k:'vel',t:'range',label:'Velocidad',min:20,max:300,step:5,unit:' %'},
    {k:'life',t:'range',label:'Cuánto duran',min:2,max:15,step:0.5,unit:' s'},{k:'rot',t:'range',label:'Giro',min:0,max:300,step:10,unit:' %'},{k:'trail',t:'check',label:'Estela'},{k:'glow',t:'check',label:'Brillo (glow del tema)'},
    {k:'area',t:'select',label:'Dónde salen',opts:[['pantalla','Toda la pantalla (en Escenas: la caja de la capa)'],['arriba','Arriba'],['abajo','Abajo'],['caja','Una caja (X / Y / ancho / alto)']]},
    {k:'ax',t:'range',label:'Caja: X',min:0,max:95,step:1,unit:' %',show:c=>c.area==='caja'},{k:'ay',t:'range',label:'Caja: Y',min:0,max:95,step:1,unit:' %',show:c=>c.area==='caja'},
    {k:'aw',t:'range',label:'Caja: ancho',min:5,max:100,step:1,unit:' %',show:c=>c.area==='caja'},{k:'ah',t:'range',label:'Caja: alto',min:5,max:100,step:1,unit:' %',show:c=>c.area==='caja'},
    {k:'cap',t:'range',label:'Máximo a la vez (rendimiento)',min:20,max:600,step:10},{k:'grav',t:'range',label:'Gravedad (lluvia)',min:20,max:250,step:5,unit:' %'},{k:'bounce',t:'range',label:'Rebote en el suelo',min:0,max:90,step:5,unit:' %'},
    {k:'coll',t:'check',label:'Que choquen entre ellos (lluvia)'},{k:'dur',t:'range',label:'Duración (videos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[], noSoundPanel:true, cues:()=>[], noLayout:['card','posV','posH','offX','offY','scale','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'], full:true,
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), idle:()=>[0,0], still:c=>4,
  onLive(c,ev){ if(['chat','lluvia','supersticker'].includes(ev.kind)||EMO_BIG[ev.kind]){ if(ev.kind==='chat') (ev.emotes||[]).forEach(e=>{ if(e.name) EMO_NAMES.set(e.name.toLowerCase(),e.url); }); EMO_Q.push(ev); if(EMO_Q.length>200) EMO_Q.splice(0,EMO_Q.length-200); } },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha);
    const s=emoSim(c,W,H), live=typeof inObs==='function'&&inObs(), sim=!live&&typeof window!=='undefined'&&window.__emoSimUntil>emoDemoNow(); if(t<s.t-0.05){ s.t=0; s.ps=[]; s.pend=[]; s.n=0; s.cool=new Map(); s.combo=new Map(); }
    let steps=0; while(s.t+EMO_DT<=t+1e-9&&steps<240){
      if(live||sim){ while(EMO_Q.length) emoQueue(s,c,emoRequest(c,EMO_Q.shift())); }
      else { const k=Math.floor(s.t/0.18), k2=Math.floor((s.t+EMO_DT)/0.18); if(k2>k){ const j=k2; emoQueue(s,c,{items:[{emoji:EMO_DEMO[j%EMO_DEMO.length],key:EMO_DEMO[j%EMO_DEMO.length]}],chat:true,user:'demo'+(j%7),mode:c.mode});
          if(j%33===10) emoQueue(s,c,Object.assign(emoRequest(c,{kind:'sub'})||{items:[]},{mode:c.evMode||'explosion'})); } }
      emoStep(s,c,live); steps++; }
    if(steps>=240) s.t=t;   /* salto grande (pestaña escondida): no se pone a calcular minutos */
    const T=themeFor(c,alpha), sp=T&&(T.particles||[]).find(p=>p.shape), cols=sp?sp.colors:((T&&T.outline)||[palOf(c).acc,'#FFFFFF']), shape=sp&&SHAPES[sp.shape]?SHAPES[sp.shape]:null, life=Math.max(1,+c.life||6), glowC=(T&&T.flash)||palOf(c).acc;
    const drawIt=(p,d,i)=>{ const it=p.it;
      if(it.url){ const e=emoImg(it.url); if(e.ok===1){ const im=e.im, r=d/Math.max(im.width,im.height); ctx.drawImage(im,-im.width*r/2,-im.height*r/2,im.width*r,im.height*r); return; } if(e.ok===0) return; }
      if(it.emoji){ ctx.drawImage(emojiCv(it.emoji),-d/2,-d/2,d,d); return; }
      if(it.mascot&&mascotImg){ const im=mascotImg, r=d*1.3/Math.max(im.width,im.height); ctx.drawImage(im,-im.width*r/2,-im.height*r/2,im.width*r,im.height*r); return; }
      if(shape){ shape(ctx,d/26,cols[i%cols.length],{age:t,u:j=>hr(i,j+90),G:{t,F:'Inter'}}); } else { ctx.fillStyle=cols[i%cols.length]; star4(ctx,0,0,d/2); } };
    ctx.save(); ctx.imageSmoothingQuality='medium';
    for(let i=0;i<s.ps.length;i++){ const p=s.ps[i], age=s.t-p.born; let al=clamp(Math.min(age/0.12,(life-age)/0.9)), sc=1;
      if(p.mode==='aparecer'){ sc=easeOutBack(clamp(age/0.35)); al=clamp(Math.min(age/0.2,(life-age)/0.6)); }
      if(p.mode==='pop'){ const burstT=Math.min(life*0.6,1.6); sc=easeOutBack(clamp(age/0.25))*(1+0.25*Math.exp(-age*6)); if(age>burstT){ const q=clamp((age-burstT)/0.5); al=0;
          for(let j=0;j<8;j++){ const ang=TAU*j/8+p.a, d=p.r*H*(1+2.2*q); ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1-q; ctx.translate(p.x*H+Math.cos(ang)*d,p.y*H+Math.sin(ang)*d); ctx.rotate(q*4); const sz=p.r*H/40;
            if(shape) shape(ctx,sz,cols[j%cols.length],{age:q,u:k=>hr(i*9+j,k+95),G:{t,F:'Inter'}}); else { ctx.fillStyle=cols[j%cols.length]; star4(ctx,0,0,p.r*H*0.25); } ctx.restore(); } } }
      if(al<=0.01) continue; const px=p.x*H, py=p.y*H, d=p.r*2*H*sc;
      if(p.tr.length&&(c.trail||p.mode==='cometa')){ p.tr.forEach(([tx,ty,ta],j)=>{ ctx.globalAlpha=al*0.35*(1-j/p.tr.length); ctx.setTransform(1,0,0,1,0,0); ctx.translate(tx*H,ty*H); ctx.rotate(ta); drawIt(p,d*(1-j*0.07),i); }); }
      ctx.globalAlpha=al; ctx.setTransform(1,0,0,1,0,0); ctx.translate(px,py); ctx.rotate(p.a); if(c.glow){ ctx.shadowColor=glowC; ctx.shadowBlur=d*0.35; } drawIt(p,d,i); if(c.glow) ctx.shadowBlur=0;
      if(p.combo>1){ ctx.rotate(-p.a); ctx.font=`900 ${Math.max(14,d*0.32)}px Inter, sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineWidth=Math.max(3,d*0.06); ctx.strokeStyle='#15121D'; const lb='x'+p.combo;
        ctx.strokeText(lb,d*0.42,-d*0.42); ctx.fillStyle=glowC; ctx.fillText(lb,d*0.42,-d*0.42); } }
    ctx.restore(); window.__emoN=s.ps.length; window.__emoModes=[...new Set(s.ps.map(p=>p.mode))]; window.__emoCombo=Math.max(window.__emoCombo||0,...s.ps.map(p=>p.combo||0)); },
  name:c=>'LluviaDeEmotes' };
// v4.10: «Simular chat» (vista previa y Escenas): mensajes de ejemplo con emotes (imágenes) y emoji durante unos segundos
let emoDemoNow = ()=>Date.now();
function emoSimulate(n, schedule=setTimeout, now=()=>Date.now(), visible=()=>true){ const mk=col=>{ const c=new OffscreenCanvas(56,56), x=c.getContext('2d'); x.fillStyle=col; x.beginPath(); x.arc(28,28,26,0,TAU); x.fill(); x.fillStyle='#fff'; x.fillRect(16,18,8,10); x.fillRect(32,18,8,10); x.fillRect(18,36,20,5); return c; };
  if(typeof window!=='undefined'){ emoDemoNow=()=>visible()?now():Infinity; window.__emoSimUntil=now()+15000; if(!window.__emoSimImgs) window.__emoSimImgs=['#9146FF','#53FC18','#FF0033'].map(col=>{ const cv=mk(col), cnv=document.createElement('canvas'); cnv.width=56; cnv.height=56; cnv.getContext('2d').drawImage(cv,0,0); return cnv.toDataURL(); }); }
  const users=['pato_lucas','Mariana_G','kenzo_mx','DonPixel','Laurita','ManadaFiel'], texts=['jajaja 😂','🔥🔥🔥','LOL 😂','te quiero 💜','👏👏','GG 🎉'];
  for(let i=0;i<(n||12);i++) schedule(()=>{ const u=users[i%users.length], img=window.__emoSimImgs[i%3], same=i%4===3;
    EMO_Q.push({kind:'chat',platform:['tw','kick','yt'][i%3],user:u,message:same?'Kappa':texts[i%texts.length],emotes:same||i%2?[{name:'Kappa',url:window.__emoSimImgs[0]}]:[{name:'emo'+i,url:img}]}); },i*260); }

// ======================= LISTA DE EVENTOS =======================
// Los últimos N eventos (follows, subs, regalos, bits / Kicks / Super Chat, raids) con el icono de la plataforma, el nombre y la
// cantidad. El nuevo entra deslizando. Se guarda al recargar la fuente y empieza de cero cada día a las 6:00 (como el Top).
const EVL_KINDS = {follow:'Follow', sub:'Sub', resub:'Sub', member:'Miembro', gift:'Regalo', giftmember:'Regalo', giftbomb:'Regalos', bits:'Bits', kicks:'Kicks', superchat:'Super Chat', supersticker:'Super Sticker', tip:'Propina', raid:'Raid'};
const EVL_DEMO = [['follow','tw','Pepito'],['sub','yt','Laurita',null,3],['bits','tw','BitsMan','500'],['raid','kick','AmigoStreamer','23'],['giftbomb','tw','Regalón','10'],['kicks','kick','FanKick','100'],['superchat','yt','Generoso','$5.00'],['follow','kick','kenzo_mx']];
function evlItems(c,t){ if(typeof inObs==='function'&&inObs()&&!c._bbm){ const L=LIVE.evl; if(!L||L.day!==streamDay()) return []; const now=streamNow(); return L.items.map(it=>Object.assign({},it,{age:(now-it.at)/1000})); }
  const per=2.6, k=Math.floor(Math.max(0,t)/per), out=[]; for(let i=0;i<10;i++){ const j=k-i+8, d=EVL_DEMO[((j%8)+8)%8]; out.push({kind:d[0],platform:d[1],user:d[2],amount:d[3]||undefined,months:d[4]||undefined,age:(Math.max(0,t)-k*per)+i*per}); } return out; }
ELEMENTS.eventos = { label:'Lista de eventos', tab:'stream', live:true, persistable:true, alwaysOn:true,
  hint:'Los últimos eventos del directo uno debajo de otro: follows, subs, regalos, bits, Kicks, Super Chats y raids, con su plataforma y cantidad. El nuevo entra deslizando. Se guarda aunque recargues la fuente y empieza de cero cada día a las 6:00.',
  obsHint:'En modo programado configura Primera vez y Repetir cada en OBS. Mantén la fuente cargada para acumular datos.',
  defaults:{n:5, estilo:'panel', orden:'arriba', title:'ÚLTIMOS EVENTOS', showTitle:true, plat:true, pos:'tl', scale:1, dur:12},
  fields:[{k:'displayMode',t:'select',label:'Visibilidad en OBS',opts:[['','Original'],['always','Continua'],['timed','Programada por intervalos']]},{k:'n',t:'range',label:'Cuántos se ven',min:3,max:10,step:1},
    {k:'estilo',t:'select',label:'Estilo',opts:[['panel','Panel con el tema'],['capsula','Cápsulas (una por evento)'],['simple','Solo texto con sombra']]},
    {k:'orden',t:'select',label:'El más nuevo va',opts:[['arriba','Arriba'],['abajo','Abajo']]},{k:'showTitle',t:'check',label:'Título'},{k:'title',t:'text',label:'Texto del título',show:c=>c.showTitle!==false},
    {k:'plat',t:'check',label:'Icono de la plataforma'},{k:'dur',t:'range',label:'Duración del video o aparición',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['upd','Evento nuevo','click','pop']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12),
  cues:c=>{ const q=[['in',0.02]]; if(!inObs()){ const D=c._persist?12:Math.max(4,+c.dur||12); for(let t=2.6;t<D-0.3;t+=2.6) q.push(['upd',t]); } return q; },
  idle:()=>[0,0], still:c=>2.2,
  onLive(c,ev,L){ if(ev.kind==='eventos-reset'){ L.evl={day:streamDay(),items:[]}; return; } if(!EVL_KINDS[ev.kind]) return;
    if(!L.evl||L.evl.day!==streamDay()) L.evl={day:streamDay(),items:[]};
    L.evl.items.unshift({kind:ev.kind,platform:ev.platform,user:ev.user,amount:ev.amount,months:ev.months,at:streamNow()}); if(L.evl.items.length>30) L.evl.items.length=30; },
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
function jarAdd(c,ev){ const k=ev.kind;
  if(c.soloBits&&k!=='bits') return 0;
  const a=parseFloat(String(ev.amount||'').replace(/[^\d.]/g,''))||0;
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
const JAR_SND = {landed:-1, ac:null, trackAudio:null};
function jarClink(c){ if(!(typeof inObs==='function'&&inObs())) return; window.__jarClinks=(window.__jarClinks||0)+1; const name=c.s_coin||'moneda', vol=c.v_coin===undefined?0.6:+c.v_coin; if(!vol||name==='none') return;
  try{
    if (!JAR_SND.ac){
      JAR_SND.ac = new AudioContext({sampleRate:SR});
      JAR_SND.trackAudio?.(JAR_SND.ac);
    }
    const a = JAR_SND.ac;
    if(a.state!=='running') a.resume().catch(()=>{});
    const d=synth(name), b=a.createBuffer(1,d.length,SR); b.copyToChannel(d,0);
    const s=a.createBufferSource(), g=a.createGain(); s.buffer=b; s.playbackRate.value=0.94+Math.random()*0.12; g.gain.value=vol; s.connect(g).connect(a.destination); s.start(); }catch(e){} }
// episodios (cuándo se ve): las monedas que caen seguidas forman uno; termina «quieto» s después de la última
function jarEpisodes(times,stay){ const eps=[]; let e=null; for(const t of times){ if(!e||t-JAR_T.enter>e.end){ e={start:t-JAR_T.enter,end:t+JAR_T.fall+stay,first:t}; eps.push(e); } else e.end=Math.max(e.end,t+JAR_T.fall+stay); } return eps; }
ELEMENTS.jarra = { label:'Jarra de apoyos', tab:'stream', live:true, persistable:true, alwaysOn:true,
  hint:'Una jarra que se llena de monedas con los bits, Kicks, subs y Super Chats. Por defecto solo aparece cuando llega un apoyo: entra, recoge las monedas una a una (con tintineo), enseña quién fue, se queda unos segundos y se va. Con meta. Empieza de cero cada día a las 6:00.',
  obsHint:'En OBS siempre está activa (no hace falta marcar nada): en el modo «Solo cuando hay apoyo» no se ve hasta que llega uno. Para vaciarla a mano: una acción que mande {"choky":"jarra-reset"}.',
  defaults:{title:'JARRA DE APOYOS', meta:200, porSub:5, porDolar:2, porFollow:0, soloBits:false, modo:'apoyo', entrada:'zoom', salida:'mismo', quieto:6, pos:'bl', scale:1, dur:16, s_coin:'moneda', v_coin:0.6},
  fields:[{k:'title',t:'text',label:'Título'},{k:'meta',t:'range',label:'Meta (monedas)',min:20,max:500,step:10},
    {k:'soloBits',t:'check',label:'Solo bits'},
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
    if(!L.jar||L.jar.day!==streamDay()) L.jar={day:streamDay(),n:0,times:[]}; const J=L.jar, now=streamNow(), stay=clamp(+c.quieto||6,2,20)*1000, last=J.times.length?J.times[J.times.length-1]:-1e15;
    const visible=c.modo!=='siempre'&&now<last+JAR_T.fall+stay;   /* se está viendo: a la cola; si no, primero entra la jarra */
    let t0=c.modo==='siempre'?Math.max(now,last+JAR_T.gap):visible?Math.max(now,last+JAR_T.gap):now+JAR_T.enter; const m=Math.min(n,60);
    for(let i=0;i<m;i++) J.times.push(t0+i*JAR_T.gap); J.n+=n; if(J.times.length>120) J.times.splice(0,J.times.length-120);
    const amt=ev.amount!==undefined&&ev.amount!==''?String(ev.amount):''; J.last={user:ev.user||'',kind:ev.kind,amt,n,at:t0}; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return; const live=typeof inObs==='function'&&inObs()&&!c._bbm, meta=Math.max(1,+c.meta||200), apoyo=c.modo!=='siempre';
    const stay=clamp(+c.quieto||6,2,20)*1000; let now, times, total, lastEv;
    if(live){ const J=LIVE.jar&&LIVE.jar.day===streamDay()?LIVE.jar:{n:0,times:[]}; now=streamNow(); times=J.times; total=J.n; lastEv=J.last; }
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
  onLive(c,ev,L){ const now=streamNow(); if(!L.sbt) L.sbt={end:now+(+c.inicio||120)*60000,paused:false,rem:0,last:null};
    const S=L.sbt, left=()=>S.paused?S.rem:Math.max(0,S.end-now), set=ms=>{ if(S.paused) S.rem=Math.max(0,ms); else S.end=now+Math.max(0,ms); };
    if(ev.kind==='subathon'){ const op=String(ev.op||'').toLowerCase(), m=+ev.min||0;
      if(op==='pausa'&&!S.paused){ S.rem=left(); S.paused=true; } else if(op==='sigue'&&S.paused){ S.end=now+S.rem; S.paused=false; }
      else if(op==='reinicia') { S.paused=false; S.end=now+(m>0?m:(+c.inicio||120))*60000; } else if(op==='suma'&&m) { set(left()+m*60000); S.last={s:m*60,user:sbText(ev.user||'',40),at:now}; }
      return; }
    const s=sbtSecs(c,ev); if(s>0){ set(left()+s*1000); S.last={s,user:ev.user,at:now}; } },
  draw(ctx,W,H,t,c,alpha){ const live=typeof inObs==='function'&&inObs()&&!c._bbm, S=live?LIVE.sbt:null, now=streamNow();
    const left=live?(S?(S.paused?S.rem:Math.max(0,S.end-now))/1000:(+c.inicio||120)*60):Math.max(0,(+c.inicio||120)*60-t+Math.floor(t/4)*60), paused=live&&S&&S.paused;
    const last=live?(S&&S.last):{s:60,user:'Laurita',at:0}, lastAge=live?(last?(now-last.at)/1000:99):(t%4);
    const f=streamFrame(ctx,W,H,t,c,alpha,360,132,[0.35]); if(!f) return; const {k,x,y,w,h,F,P,T}=f;
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`900 ${17*k}px ${F}`; ctx.fillStyle=P.acc; ctx.fillText(String(c.title||'').toUpperCase()+(paused?' · EN PAUSA':''),x+w/2,y+28*k);
    const txt=fmtHMS(left), pulse=lastAge<0.6?1+0.06*Math.sin(lastAge/0.6*Math.PI):1; ctx.save(); ctx.translate(x+w/2,y+78*k); ctx.scale(pulse,pulse);
    ctx.font=`900 ${54*k}px ${F}`; ctx.fillStyle=paused?P.mute:P.ink; if(T){ ctx.shadowColor=rgba(T.flash||P.acc,0.6); ctx.shadowBlur=14*k; } ctx.fillText(txt,0,0); ctx.restore();
    if(last&&lastAge<3){ const a=clamp(Math.min(lastAge/0.2,(3-lastAge)/0.6)); ctx.save(); ctx.globalAlpha*=a; ctx.font=`900 ${20*k}px ${F}`; ctx.fillStyle=P.acc; ctx.fillText(`+${fmtHMS(last.s).replace(/^0:/,'')}${last.user?' · '+shortName(last.user,16):''}`,x+w/2,y+h+14*k-lastAge*10*k); ctx.restore(); }
    f.done(); },
  name:c=>'Subathon' };

// ======================= CHAT EN PANTALLA (v4.10) =======================
// Chat de Twitch, Kick y YouTube juntos (Streamer.bot): insignia de la plataforma, nombre con color, emotes como imagen dentro
// del texto, emoji, estilos del tema, los viejos se desvanecen. Opcional: alternativa a Social Stream Ninja.
const CHAT_LOG = [];   // mensajes en vivo (en memoria: al recargar la fuente empieza vacío, como un chat)
const CHAT_DEMO = [['tw','pato_lucas','¡holaaa! Kappa 🎉',['Kappa']],['kick','kenzo_mx','qué buen directo 🔥🔥',[]],['yt','Mariana G','saludos desde México 💜',[]],['tw','DonPixel','GG PogChamp',['PogChamp']],
  ['kick','ManadaFiel_88','¿cuándo sale el video?',[]],['yt','Laurita','jajaja 😂😂',[]],['tw','nocturno_gg','primer mensaje del día, ¡vamos! 🙌',[]]];
const chatCol = n=>{ let h=0; for(const ch of String(n)) h=(h*31+ch.charCodeAt(0))>>>0; return `hsl(${h%360},80%,68%)`; };
function chatTokens(m){ const em=new Map((m.emotes||[]).map(e=>[e.name,e.url])), out=[]; String(m.text||'').split(/(\s+)/).forEach(w=>{ if(!w) return; if(em.has(w)) out.push({img:em.get(w)}); else if(/^\s+$/.test(w)) out.push({sp:true});
  else { let last=0; for(const mm of w.matchAll(EMO_RE)){ if(mm.index>last) out.push({txt:w.slice(last,mm.index)}); out.push({emoji:mm[0]}); last=mm.index+mm[0].length; } if(last<w.length) out.push({txt:w.slice(last)}); } }); return out; }
ELEMENTS.chatbox = { label:'Chat en pantalla', tab:'stream', live:true, chat:true, persistable:true, alwaysOn:true,
  hint:'El chat de Twitch, Kick y YouTube en un solo recuadro (Streamer.bot): insignia de la plataforma, nombre con color, emotes como imagen y emoji, con el estilo del tema. Los mensajes viejos se desvanecen. Es opcional (si ya usas Social Stream Ninja, puedes seguir con él).',
  obsHint:'En OBS siempre está visible. Ponlo donde iba tu chat (o dentro de un «Marco de chat» de Escenas).',
  defaults:{max:8, fade:30, estilo:'burbujas', entrada:'lado', nombres:'color', on_tw:true, on_yt:true, on_kick:true, bots:SAL_BOTS, ancho:420, pos:'br', scale:1, dur:12},
  fields:[{k:'estilo',t:'select',label:'Estilo',opts:[['burbujas','Burbujas del tema'],['panel','Panel con el tema'],['simple','Solo texto con sombra']]},
    {k:'entrada',t:'select',label:'Animación de entrada',opts:[['ninguna','Ninguna'],['lado','Deslizar desde el lado'],['subir','Subir'],['zoom','Zoom'],['fundido','Fundido']]},
    {k:'max',t:'range',label:'Mensajes a la vez',min:3,max:20,step:1},
    {k:'fade',t:'range',label:'Los mensajes se desvanecen a los (0 = nunca)',min:0,max:300,step:5,unit:' s'},{k:'ancho',t:'range',label:'Ancho',min:260,max:900,step:10,unit:' px'},
    {k:'nombres',t:'select',label:'Color de los nombres',opts:[['color','Un color para cada persona'],['plataforma','El de su plataforma'],['tema','El del tema']]},
    {k:'on_tw',t:'check',label:'Twitch'},{k:'on_yt',t:'check',label:'YouTube'},{k:'on_kick',t:'check',label:'Kick'},{k:'bots',t:'area',label:'Ignorar (bots, separados por comas)'},
    {k:'dur',t:'range',label:'Duración del video exportado (OBS sigue conectado)',min:4,max:60,step:1,unit:' s'}],
  sounds:[], noSoundPanel:true, cues:()=>[], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), idle:()=>[0,0], still:c=>6,
  onLive(c,ev){ if(ev.kind!=='chat') return; const pl=ev.platform; if((pl==='tw'&&c.on_tw===false)||(pl==='yt'&&c.on_yt===false)||(pl==='kick'&&c.on_kick===false)) return;
    if(emoBots(c).has(String(ev.user||'').toLowerCase())) return; CHAT_LOG.push({user:ev.user||'?',platform:pl,text:ev.message||'',emotes:ev.emotes||[],at:streamNow()}); if(CHAT_LOG.length>60) CHAT_LOG.splice(0,CHAT_LOG.length-60); },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return; const live=typeof inObs==='function'&&inObs()&&!c._bbm, now=live?streamNow():t*1000;
    const N=clamp(+c.max||8,3,20), fade=(+c.fade||0)*1000; let msgs;
    if(live) msgs=CHAT_LOG.slice(-N);
    else { const k=Math.floor(t/1.6); msgs=[]; for(let i=Math.max(0,k-N+1);i<=k;i++){ const d=CHAT_DEMO[i%CHAT_DEMO.length]; msgs.push({platform:d[0],user:d[1],text:d[2],emotes:d[3].map(n=>({name:n,url:(typeof window!=='undefined'&&window.__emoSimImgs&&window.__emoSimImgs[0])||''})).filter(e=>e.url),at:i*1600}); } }
    if(fade>0) msgs=msgs.filter(m=>now-m.at<fade+600);
    const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H)*(+c.scale||1), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`, w=clamp(+c.ancho||420,260,900)*u, fs=19*u, lh=fs*1.3, pad=12*u, gap=8*u;
    // medir cada mensaje (líneas con emotes e imágenes)
    const lay=msgs.map(m=>{ const tk=chatTokens(m), lines=[[]]; let x=0; const maxW=w-2*pad-(c.estilo==='panel'?0:8*u); ctx.font=`600 ${fs}px ${F}`;
      const nameW=ctx.measureText(m.user+':').width+36*u; x=nameW;
      for(const q of tk){ const qw=q.sp?ctx.measureText(' ').width:q.txt!==undefined?ctx.measureText(q.txt).width:fs*1.2; if(x+qw>maxW&&!q.sp&&x>0){ lines.push([]); x=0; } if(q.sp&&x===0) continue; lines[lines.length-1].push(Object.assign({w:qw},q)); x+=qw; }
      return {m,lines:lines.slice(0,4),nameW,h:Math.min(4,lines.length)*lh+2*pad*0.7}; });
    const totalH=lay.reduce((a,b)=>a+b.h+gap,0), boxH=Math.max(totalH,N*0+lh*2+2*pad), {x,y}=place(W,H,c,w,Math.max(boxH,120*u),40);
    ctx.save(); if(c.estilo==='panel'){ const G=kitG(x,y,w,boxH,u,t,[0.35],c,1); if(T) themeBack(ctx,T,G); kitPanel(ctx,c,G,T,P,18*u); }
    let yy=y+boxH; for(let i=lay.length-1;i>=0;i--){ const L=lay[i], m=L.m, age=now-m.at, out=fade>0?clamp((age-fade)/600):0;
      const al=(c.entrada==='ninguna'?1:clamp(age/200))*(1-out);
      yy-=L.h+gap; if(age<0||al<=0.01||yy<y-40*u) continue;
      ctx.save(); ctx.globalAlpha=al;
      const enter=clamp(age/350);
      if(enter<1) switch(c.entrada){
        case 'ninguna':
        case 'fundido': break;
        case 'subir': ctx.translate(0,(1-enter)**3*24*u); break;
        case 'zoom': {
          const s=1-0.2*(1-enter)**3;
          ctx.translate(x+w/2,yy+L.h/2); ctx.scale(s,s); ctx.translate(-x-w/2,-yy-L.h/2);
          break;
        }
        default: ctx.translate((1-easeOutBack(enter))*40*u,0);
      }
      if(c.estilo==='burbujas'){ rr(ctx,x,yy,w,L.h,14*u); ctx.fillStyle=rgba(P.bg||'#15121D',0.86); ctx.fill(); const ol=(T&&T.outline)||[P.acc,P.acc2||P.acc]; const g=ctx.createLinearGradient(x,yy,x+w,yy); g.addColorStop(0,ol[0]); g.addColorStop(1,ol[ol.length-1]); ctx.strokeStyle=g; ctx.lineWidth=2*u; ctx.stroke(); }
      if(c.estilo==='simple'){ ctx.shadowColor='rgba(0,0,0,.85)'; ctx.shadowBlur=6*u; ctx.shadowOffsetY=2*u; }
      const bx=x+pad, by=yy+pad*0.7+lh/2; if(['tw','yt','kick'].includes(m.platform)) drawNetIcon(ctx,{type:m.platform},bx+10*u,by,10*u);
      const nc=c.nombres==='plataforma'?(netStyle({type:m.platform}).bar||P.acc):c.nombres==='tema'?P.acc:chatCol(m.user); ctx.font=`800 ${fs}px ${F}`; ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillStyle=nc; ctx.fillText(m.user+':',bx+26*u,by);
      ctx.font=`600 ${fs}px ${F}`; L.lines.forEach((ln,li)=>{ let cx=li===0?bx+L.nameW-10*u:bx; const cy=by+li*lh; for(const q of ln){ if(q.txt!==undefined){ ctx.fillStyle=c.estilo==='simple'?'#FFFFFF':P.ink; ctx.fillText(q.txt,cx,cy); }
        else if(q.emoji) ctx.drawImage(emojiCv(q.emoji),cx,cy-fs*0.6,fs*1.2,fs*1.2); else if(q.img){ const e=emoImg(q.img); if(e.ok===1) ctx.drawImage(e.im,cx,cy-fs*0.6,fs*1.2,fs*1.2); } cx+=q.w; } });
      ctx.restore(); }
    ctx.restore(); },
  name:c=>'ChatEnPantalla' };
