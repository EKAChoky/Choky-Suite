// ---------- CREADOR DE ESCENAS (v4.2): motor ----------
// Una escena = lienzo (W×H) + fondo + capas (de abajo arriba) + guías (solo en el editor, nunca se exportan).
// Va dentro del .html de OBS igual que el resto del motor: no toca el DOM ni el estado de la app.
//
// S = {id, name, W, H, tema, dyn, dur (línea de tiempo, s), loopL (bucle de video, s), bg:{…}, layers:[L…], guides:[G…],
//      v:null | {W, H, guides:[…]}   ← versión vertical opcional (cada capa guarda su caja vertical en L.vbox)}
// L = {id, name, type:'el'|'text'|'image'|'shape', vis, lock, op (0–1), snd (sonidos sí/no),
//      box:{x,y,w,h,rot}  (píxeles de la escena, rot en grados), vbox (igual, en la versión vertical),
//      c (ajustes del elemento: kind + campos de su pestaña) | p (ajustes de texto / imagen / forma),
//      beh:{mode:'fixed'|'loop'|'every'|'show'|'timeline'|'events', every (min), first (min), start, dur, delay, gap, list, order},
//      anim:{in, out, d}  (fade | pop | slide-l | slide-r | slide-t | slide-b | scale | blur | none)}
// En tiempo de dibujo cada capa trae L._c (cfg resuelta), L._items (Lista: varias cfg) y L._img (imagen cargada).
// o (opciones de dibujo) = {alpha, editor, vert, trig:{id:[{t0, ev}]}, showT0, now (Date), loopL, guides, test}

const SC_RES = {'2560':[2560,1440], '1920':[1920,1080], 'v1080':[1080,1920], 'v1440':[1440,2560]};
const SC_ANIMS = {none:'Ninguna', fade:'Aparecer (fundido)', pop:'Pop', 'slide-l':'Deslizar desde la izquierda', 'slide-r':'Deslizar desde la derecha',
  'slide-t':'Deslizar desde arriba', 'slide-b':'Deslizar desde abajo', scale:'Crecer', blur:'Desenfoque'};
const SC_MODES = {fixed:'Fijo (siempre visible)', loop:'Loop (se repite sin parar)', every:'Cada X minutos', show:'Al mostrar la escena', timeline:'En línea de tiempo', events:'Con eventos de Streamer.bot'};
var SC_VIDEOS = {};          // clave del archivo → <video> (lo rellena la app o el .html de OBS)
const _scOff = {};           // lienzos de trabajo por capa

const scPer = (p,o)=>{ const L=o&&o.loopL; return L ? L/Math.max(1,Math.round(L/p)) : p; };   // periodo que encaja en el bucle del video
const scEase = x=>1-(1-clamp(x))**3;
function scOff(key,w,h){ w=Math.max(1,Math.min(4096,Math.ceil(w))); h=Math.max(1,Math.min(4096,Math.ceil(h)));
  let c=_scOff[key]; if(!c||c.width!==w||c.height!==h){ c=_scOff[key]=new OffscreenCanvas(w,h); } return c; }
const scDims = (S,o)=>o&&o.vert&&S.v ? [S.v.W,S.v.H] : [S.W,S.H];
const scBox = (L,o)=>(o&&o.vert&&L.vbox) ? L.vbox : L.box;
const scRef = (S,o)=>{ const [W,H]=scDims(S,o); return W>=H ? [1920,1080] : [1080,1920]; };   // lienzo de diseño de los elementos

// ---------- FONDO ----------
// bg = {type:'none'|'color'|'grad'|'image'|'video'|'theme', color, c1, c2, gtype:'linear'|'radial', angle, anim, img, video, fit:'cover'|'contain',
//       tema, speed, intensity, blur, dark, vignette, matte (false conserva el alfa de la imagen)}
function scBackdrop(ctx,W,H,S,t,o){ const bg=S.bg||{}, ty=bg.type||'none'; if(ty==='none') return;
  const blur=+bg.blur||0, k=ctx.getTransform().a||1, x0=ctx;
  let x=ctx, L=null; if(blur>0){ L=scOff('bg',W*k,H*k); x=L.getContext('2d'); x.setTransform(k,0,0,k,0,0); x.clearRect(0,0,W,H); }
  const sp=+bg.speed||1, tt=t*sp;
  if(ty==='color'){ x.fillStyle=bg.color||'#120A24'; x.fillRect(0,0,W,H); }
  else if(ty==='grad'){ const a=((+bg.angle||135)+(bg.anim?360*tt/scPer(24,o):0))*Math.PI/180, R=Math.hypot(W,H)/2;
    const g=bg.gtype==='radial'? x.createRadialGradient(W/2+(bg.anim?Math.cos(TAU*tt/scPer(18,o))*W*0.12:0),H/2+(bg.anim?Math.sin(TAU*tt/scPer(18,o))*H*0.1:0),0,W/2,H/2,R)
      : x.createLinearGradient(W/2-Math.cos(a)*R,H/2-Math.sin(a)*R,W/2+Math.cos(a)*R,H/2+Math.sin(a)*R);
    g.addColorStop(0,bg.c1||'#6B3FA0'); g.addColorStop(1,bg.c2||'#120A24'); x.fillStyle=g; x.fillRect(0,0,W,H); }
  else if(ty==='image'||ty==='video'){ const im=ty==='video'?SC_VIDEOS[bg.video]:imgOf(bg.img);
    if(bg.matte!==false){ x.fillStyle='#000'; x.fillRect(0,0,W,H); }
    const iw=im&&(im.videoWidth||im.width), ih=im&&(im.videoHeight||im.height);
    if(iw&&ih){ const z=bg.anim&&ty==='image'?1.06+0.04*Math.sin(TAU*tt/scPer(30,o)):1, s=(bg.fit==='contain'?Math.min(W/iw,H/ih):Math.max(W/iw,H/ih))*z;
      try{ x.drawImage(im,W/2-iw*s/2,H/2-ih*s/2,iw*s,ih*s); }catch(e){} } }
  else if(ty==='tunnel') tnDraw(x,W,H,t,Object.assign({tema:bg.tema||S.tema},bg),(o&&o.loopL)||+S.loopL||tnLoopOf(bg));   // v4.6 (la velocidad ya es la del túnel)
  else if(ty==='theme') scThemeBack(x,W,H,THEMES[bg.tema||S.tema]||THEMES.manada,tt,o,clamp(+bg.intensity||1,0,2),S,bg);
  if(L){ x0.save(); x0.setTransform(1,0,0,1,0,0); x0.filter=`blur(${blur*k}px)`;
    x0.drawImage(L,o&&o._ox||0,o&&o._oy||0); x0.restore(); }
  const dark=+bg.dark||0; if(dark>0){ ctx.fillStyle=`rgba(0,0,0,${clamp(dark)})`; ctx.fillRect(0,0,W,H); }
  const vig=bg.vignette===undefined?(ty==='theme'?0.45:0):+bg.vignette; if(vig>0){ const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75);
    vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,`rgba(0,0,0,${clamp(vig)})`); ctx.fillStyle=vg; ctx.fillRect(0,0,W,H); } }

// fondo animado de un tema, a pantalla completa: cielo, luces, efectos de fondo del tema (sol, rayos, palmeras, montañas, niebla…),
// su decoración (rayas, escaneo…) y sus partículas, que salen sin parar.
function scThemeBack(x,W,H,T,tt,o,I,S,bg){ const u=Math.min(W,H)/1080, vert=H>W;
  const stops=T.grad2||T.grad||[[0,'#2A1650'],[1,'#0B0716']], g=x.createLinearGradient(0,0,W*0.3,H); stops.forEach(([a,col])=>g.addColorStop(a,col)); x.fillStyle=g; x.fillRect(0,0,W,H);
  x.fillStyle='rgba(0,0,0,.28)'; x.fillRect(0,0,W,H);
  const acc=T.flash||'#FFFFFF', P=scPer(26,o);
  for(let i=0;i<7;i++){ const px=W*(0.12+0.76*hr(i,501))+Math.sin(TAU*tt/P+i)*W*0.05, py=H*(0.12+0.76*hr(i,503))+Math.cos(TAU*tt/P+i*1.7)*H*0.05, R=(220+300*hr(i,504))*u;
    const rg=x.createRadialGradient(px,py,0,px,py,R); rg.addColorStop(0,rgba(i%2?acc:((T.glow||[])[0]||acc),0.16*I)); rg.addColorStop(1,rgba(acc,0)); x.fillStyle=rg; x.fillRect(px-R,py-R,2*R,2*R); }
  // tarjeta virtual grande: los efectos del tema se colocan alrededor de ella como en los botones, pero a escala de escena
  const cw=vert?W*0.86:W*0.62, ch=vert?H*0.11:H*0.2, G={x:(W-cw)/2,y:vert?H*0.6:H*0.55,cardW:cw,cardH:ch,k:u*1.4,op:1,t:30+tt,tl:{click:0,bellT:null},F:'Inter, sans-serif',c:{}};
  G.cx=G.x+cw/2; G.cy=G.y+ch/2; G.bcx=G.cx; G.bellX=G.cx;
  /* v4.5.2: la cápsula animada del botón (detrás del avatar) solo si se marca */
  if(bg&&bg.capsula){ x.save(); x.globalAlpha=clamp(I,0,1); try{ themeBackRaw(x,T,G); }catch(e){} x.restore(); }
  x.save(); x.globalAlpha=0.55*clamp(I,0,1); try{ themeLayer(x,(T.deco||[]).filter(n=>!['lights','bignum','countdown'].includes(n)),FX_DECO,T,Object.assign({},G,{x:0,y:0,cardW:W,cardH:H,cx:W/2,cy:H/2}),1); }catch(e){} x.restore();
  // partículas del tema sin parar: cada una vuelve a nacer al acabar su vida
  (T.particles||[]).forEach((sp,si)=>{ const life=sp.life&&isFinite(sp.life)?sp.life:null; if(!life) return;
    const f=sp.shape?(sp.motion==='self'?SELF[sp.shape]:genPart):FX_PART[sp.type]; if(!f) return;
    const n=Math.round((sp.count||10)*1.6*clamp(I,0.2,2)), Lf=scPer(life*1.6,o);
    for(let i=0;i<n;i++){ const ph=tt/Lf+hr(i,701+si), cyc=Math.floor(ph), age=(ph-cyc)*Lf*(life/Lf);
      const uu=j=>hr(i+cyc*53+si*911,j), wx=G.x+uu(11)*G.cardW;
      x.save(); try{ f(x,{i,n,wave:0,age,life,u:uu,wx,sp,T,G}); }catch(e){} x.restore(); } }); }

// ---------- CAPAS PROPIAS DE LA ESCENA (texto, imagen, forma): dibujan dentro de su caja (0,0)–(w,h) en píxeles de salida ----------
const SC_TEXT_DEF = {text:'Tu texto', font:'Rajdhani', weight:800, upper:false, align:'center', ls:0, lh:1.05, fill:'solid', c1:'#FFFFFF', c2:'#C9B8FF', angle:90, colorMode:'own',
  outline:false, oc:'#1A0B2E', ow:6, shadow:true, glow:false, gc:'#7B5EF8', gw:18, shine:false};
function scThemeCols(T,P){ const ol=(T&&T.outline)||[P.c1||'#FFFFFF',P.c2||'#C9B8FF']; return [ol[0],ol[ol.length-1]]; }
function scTextDraw(x,P,w,h,t,s,S){ P=Object.assign({},SC_TEXT_DEF,P); const T=S&&S.tema&&THEMES[S.tema]&&S.tema!=='none'?THEMES[S.tema]:null;
  let c1=P.c1, c2=P.c2; if(P.colorMode==='tema'&&T){ [c1,c2]=[T.ink&&T.ink!=='#FFFFFF'?T.ink:'#FFFFFF',T.flash||c2]; }
  const lines=String(P.text??'').split('\n').map(l=>P.upper?l.toUpperCase():l), F=`"${P.font}", Inter, sans-serif`;
  const pad=((P.glow?+P.gw:0)+(P.outline?+P.ow:0)+(P.shadow?10:0))*s+2;
  x.font=`${P.weight} 100px ${F}`; x.letterSpacing=`${(+P.ls||0)*100}px`;
  const mw=Math.max(1,...lines.map(l=>x.measureText(l).width)), lh=+P.lh||1.05;
  const size=Math.max(4,Math.min((w-2*pad)/mw*100,(h-2*pad)/(lines.length*lh)));
  x.font=`${P.weight} ${size}px ${F}`; x.letterSpacing=`${(+P.ls||0)*size}px`; x.textBaseline='middle'; x.textAlign=P.align;
  const ax=P.align==='left'?pad:P.align==='right'?w-pad:w/2, y0=h/2-(lines.length-1)*size*lh/2;
  let fill=c1; if(P.fill==='grad'){ const a=(+P.angle||90)*Math.PI/180, R=Math.hypot(w,h)/2, g=x.createLinearGradient(w/2-Math.cos(a)*R,h/2-Math.sin(a)*R,w/2+Math.cos(a)*R,h/2+Math.sin(a)*R); g.addColorStop(0,c1); g.addColorStop(1,c2); fill=g; }
  const each=fn=>lines.forEach((l,i)=>fn(l,ax,y0+i*size*lh));
  if(P.glow){ x.save(); x.shadowColor=P.gc; x.shadowBlur=+P.gw*s; x.fillStyle=P.gc; each((l,a,b)=>x.fillText(l,a,b)); x.restore(); }
  if(P.outline){ x.save(); x.lineJoin='round'; x.lineWidth=+P.ow*2*s; x.strokeStyle=P.oc; if(P.shadow){ x.shadowColor='rgba(0,0,0,.5)'; x.shadowBlur=size*0.12; x.shadowOffsetY=size*0.04; } each((l,a,b)=>x.strokeText(l,a,b)); x.restore(); }
  x.save(); if(P.shadow&&!P.outline){ x.shadowColor='rgba(0,0,0,.55)'; x.shadowBlur=size*0.14; x.shadowOffsetY=size*0.05; } x.fillStyle=fill; each((l,a,b)=>x.fillText(l,a,b)); x.restore();
  x.letterSpacing='0px'; }
const SC_SHAPE_DEF = {shape:'rounded', radius:24, fill:'solid', c1:'#7B5EF8', c2:'#1A0B2E', angle:135, colorMode:'own', stroke:false, sc:'#FFFFFF', sw:4, glow:false, gc:'#7B5EF8', gw:24, thick:8, anim:false};
function scShapePath(x,P,w,h,pad){ const W2=w-2*pad, H2=h-2*pad; x.beginPath();
  if(P.shape==='circle') x.ellipse(w/2,h/2,Math.max(1,W2/2),Math.max(1,H2/2),0,0,TAU);
  else if(P.shape==='rect') x.rect(pad,pad,W2,H2);
  else x.roundRect(pad,pad,W2,H2,Math.min(W2,H2)*clamp((+P.radius||0)/100,0,0.5)); }
function scShapeDraw(x,P,w,h,t,s,S,o){ P=Object.assign({},SC_SHAPE_DEF,P); const T=S&&S.tema&&S.tema!=='none'?THEMES[S.tema]:null;
  let [c1,c2]=[P.c1,P.c2]; if(P.colorMode==='tema'&&T) [c1,c2]=scThemeCols(T,P);
  const pad=((P.glow?+P.gw:0)+(P.stroke?+P.sw:0))*s+1, a=((+P.angle||0)+(P.anim?360*t/scPer(16,o):0))*Math.PI/180, R=Math.hypot(w,h)/2;
  const grad=()=>{ const g=x.createLinearGradient(w/2-Math.cos(a)*R,h/2-Math.sin(a)*R,w/2+Math.cos(a)*R,h/2+Math.sin(a)*R); g.addColorStop(0,c1); g.addColorStop(1,c2); return g; };
  x.save(); x.lineCap='round'; x.lineJoin='round';
  if(P.shape==='line'||P.shape==='divider'){ const th=Math.max(1,+P.thick*s), y=h/2, x0=pad, x1=w-pad; const g=x.createLinearGradient(x0,0,x1,0);
    if(P.shape==='divider'){ g.addColorStop(0,rgba(c1,0)); g.addColorStop(0.2,c1); g.addColorStop(0.8,c2); g.addColorStop(1,rgba(c2,0)); } else { g.addColorStop(0,c1); g.addColorStop(1,P.fill==='grad'?c2:c1); }
    if(P.glow){ x.shadowColor=P.gc; x.shadowBlur=+P.gw*s; }
    x.strokeStyle=g; x.lineWidth=th; x.beginPath(); x.moveTo(x0+th/2,y); x.lineTo(x1-th/2,y); x.stroke();
    if(P.shape==='divider'){ const d=th*2.2; x.fillStyle=c2; x.beginPath(); x.moveTo(w/2,y-d); x.lineTo(w/2+d,y); x.lineTo(w/2,y+d); x.lineTo(w/2-d,y); x.closePath(); x.fill(); }
    x.restore(); return; }
  if(P.shape==='frame'){ const sw=Math.max(1,+P.sw*s), m=pad; if(P.glow){ x.shadowColor=P.gc; x.shadowBlur=+P.gw*s; }
    x.strokeStyle=P.fill==='grad'?grad():c1; x.lineWidth=sw; x.beginPath(); x.roundRect(m,m,w-2*m,h-2*m,Math.min(w,h)*clamp((+P.radius||0)/100,0,0.5)); x.stroke();
    const L2=Math.min(w,h)*0.14; x.lineWidth=sw*2.2; x.strokeStyle=c2; x.beginPath();
    [[m,m,1,1],[w-m,m,-1,1],[m,h-m,1,-1],[w-m,h-m,-1,-1]].forEach(([px,py,dx,dy])=>{ x.moveTo(px,py+dy*L2); x.lineTo(px,py); x.lineTo(px+dx*L2,py); }); x.stroke(); x.restore(); return; }
  scShapePath(x,P,w,h,pad);
  if(P.fill!=='none'&&P.fill!=='glass'){ if(P.glow){ x.save(); x.shadowColor=P.gc; x.shadowBlur=+P.gw*s; x.fillStyle=P.fill==='grad'?grad():c1; x.fill(); x.restore(); } x.fillStyle=P.fill==='grad'?grad():c1; x.fill(); }
  if(P.fill==='glass'){ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'rgba(255,255,255,.22)'); g.addColorStop(1,'rgba(255,255,255,.06)'); x.fillStyle=g; x.fill();
    x.lineWidth=Math.max(1,1.5*s); x.strokeStyle='rgba(255,255,255,.35)'; x.stroke(); }
  if(P.stroke){ if(P.glow&&P.fill==='none'){ x.shadowColor=P.gc; x.shadowBlur=+P.gw*s; } x.lineWidth=Math.max(1,+P.sw*s); x.strokeStyle=c2&&P.fill==='none'?(P.sc||c1):P.sc; x.stroke(); }
  x.restore(); }
function scImageDraw(x,P,img,w,h,s){ if(!img) { x.fillStyle='rgba(255,255,255,.08)'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(255,255,255,.4)'; x.setLineDash([8,6]); x.strokeRect(1,1,w-2,h-2); x.setLineDash([]); return; }
  const sh=Object.assign({},SHAPE_DEF,{shape:'orig'},P.sh||{}), pad=(sh.shadow?0.12:0)*Math.min(w,h)+(sh.border?(+sh.borderW||0)/100*Math.min(w,h):0);
  if(sh.shape==='orig'){ const z=+sh.zoom||1, s2=Math.min(w/img.width,h/img.height)*z*(1-2*pad/Math.min(w,h));
    x.save(); if(sh.shadow){ x.shadowColor='rgba(0,0,0,.5)'; x.shadowBlur=Math.min(w,h)*0.06; x.shadowOffsetY=Math.min(w,h)*0.02; }
    x.drawImage(img,w/2-img.width*s2/2+(+sh.ox||0)/100*w,h/2-img.height*s2/2+(+sh.oy||0)/100*h,img.width*s2,img.height*s2); x.restore(); return; }
  drawShaped(x,img,w/2,h/2,Math.min(w,h)-2*pad,sh); }

// ---------- ELEMENTOS PROPIOS DE LA ESCENA ----------
// Mi mascota (con su forma de Mi perfil) que respira y saluda
ELEMENTS.sc_mascot = { label:'Mi mascota', tab:'escenas', persistable:false, hint:'Tu mascota de Mi perfil (con su forma).',
  defaults:{pose:'peek'}, fields:[{k:'pose',t:'select',label:'Postura',opts:[['peek','Asomando'],['head','Solo la cabeza']]}], sounds:[],
  dur:()=>4, cues:()=>[], idle:()=>[1,3.6], still:()=>2, name:()=>'Mascota',
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const u=unitOf(W,H)*(+c.scale||1), a=easeOutBack(clamp(t/0.6)); ctx.save(); ctx.translate(W/2,H/2+200*u); ctx.scale(a,a);
    drawMascot(ctx,0,0,420*u,t,c.pose||'peek'); ctx.restore(); } };
// Cuenta atrás hasta una hora del día (p. ej. "empezamos a las 20:00")
function scClockLeft(c){ const now=c._now?new Date(c._now):null, m=/^(\d{1,2}):(\d{2})$/.exec(String(c.at||'20:00').trim()); if(!m) return 0;
  if(!now) return (+c.sample||10)*60;
  const tg=new Date(now); tg.setHours(+m[1],+m[2],0,0); let d=(tg-now)/1000; if(d<-3600*2) d+=86400; return Math.max(0,d); }
ELEMENTS.sc_clock = { label:'Cuenta atrás hasta una hora', tab:'escenas', hint:'Cuenta los minutos que faltan para la hora que pongas (con el reloj del PC). En el video exportado empieza en los minutos de "muestra".',
  defaults:{at:'20:00', title:'EMPEZAMOS EN', done:'¡EMPEZAMOS!', sample:10, tema:'none', card:'dark'},
  fields:[{k:'at',t:'text',label:'Hora de empezar (HH:MM)'},{k:'title',t:'text',label:'Texto de arriba'},{k:'done',t:'text',label:'Texto al llegar a cero'},
    {k:'sample',t:'number',label:'Minutos que se ven en la vista previa / video',min:1,max:180,step:1}], sounds:[],
  dur:()=>6, cues:()=>[], idle:()=>[1.2,Infinity],   /* v4.5.2: respira hasta el último fotograma (antes se quedaba quieta los últimos 0,6 s) */ still:()=>2, name:c=>'Cuenta_'+String(c.at||'').replace(':','h'),
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const u=unitOf(W,H)*(+c.scale||1), T=themeFor(c,alpha), P=palOf(c), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`;
    const left=Math.max(0,scClockLeft(c)-(c._now?0:(c._st??t))), mm=Math.floor(left/60), ss=Math.floor(left%60), hh=Math.floor(mm/60);
    const txt=left<=0?(c.done||'¡YA!'):(hh>0?`${hh}:${String(mm%60).padStart(2,'0')}:${String(ss).padStart(2,'0')}`:`${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`);
    const w=620*u, h=230*u, x=W/2-w/2, y=H/2-h/2, a=kitIn(t,0.55), G=kitG(x,y,w,h,u,t,[0.4,null],c,a);
    ctx.save(); ctx.globalAlpha=clamp(a); ctx.translate(W/2,H/2); ctx.scale(0.85+0.15*a,0.85+0.15*a); ctx.translate(-W/2,-H/2);
    if(T) themeBack(ctx,T,G); kitPanel(ctx,c,G,T,P,30*u);
    ctx.fillStyle=P.mute; ctx.font=`800 ${34*u}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(String(c.title||'').toUpperCase(),W/2,y+52*u);
    const f=fitText(ctx,txt,w-60*u,left<=0?92*u:118*u,900,F); ctx.font=`900 ${f.size}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(f.txt,W/2,y+h*0.62); ctx.restore(); } };
// Zona de alertas: usa tus ajustes de la pestaña Alertas (c._A). En el editor enseña alertas de ejemplo; en OBS, las de Streamer.bot.
const SC_ALERT_DEMO = ['follow','sub','raid'];
const scAlertEv = c=>c._ev||Object.assign({kind:c.demo||'follow',platform:'tw'},ALERT_SAMPLE[c.demo||'follow']||{});
function scAlertCfg(c,ev){ const A=c._A||{tema:c.tema||'none',types:{}}; const ev2=ev||scAlertEv(c);
  const a=alertFlat(Object.assign({},A,{corner:'c',offX:0,offY:0,sizeH:A.sizeH||18,sizeV:A.sizeV||60}),ev2); if(c._vert) a._vert=true; return a; }
ELEMENTS.sc_alertas = { label:'Zona de alertas', tab:'escenas', live:true, hint:'Aquí salen tus alertas de Streamer.bot (con los ajustes de la pestaña Alertas). En el editor verás alertas de ejemplo.',
  defaults:{demo:'follow'}, fields:[{k:'demo',t:'select',label:'Alerta de ejemplo',opts:Object.entries(ALERT_TYPES).map(([k,v])=>[k,v.label])}], sounds:[],
  dur:c=>elDur(scAlertCfg(c,c._ev)), cues:c=>elCues(scAlertCfg(c,c._ev)), still:()=>1.6, idle:c=>{ const a=scAlertCfg(c,c._ev); return idleWin(a); }, name:()=>'Alertas',
  draw(ctx,W,H,t,c,alpha){ ELEMENTS.alert.draw(ctx,W,H,t,scAlertCfg(c),alpha); } };

// ---------- TIEMPO DE CADA CAPA ----------
// Devuelve la instancia visible en el segundo t de la escena: {te (tiempo del elemento), te2/w (fundido del bucle), a (entrada/salida 0–1),
// local, occ (nº de aparición), item (cfg de la Lista), hold (segundos en reposo, para el brillo)} o null si no se ve.
function scElTimes(c){ const el=elOf(c), D=el.dur(c), win=isFinite(D)?idleWin(c):[0,0]; return {el,D,ia:win[0],ib:win[1]}; }
// "Fijo": la entrada del elemento y luego su tramo de reposo en bucle (con un fundido corto al dar la vuelta, sin saltos)
function scHoldTime(c,local){ const {D,ia,ib}=scElTimes(c); if(!isFinite(D)) return {te:local, hold:local};
  if(ib-ia>1.5){ const a=ia+0.4, b=ib-0.2, P=b-a, cf=0.4; if(local<b) return {te:local, hold:local-ia};
    const xx=a+((local-a)%P); return xx>b-cf ? {te:xx, te2:xx-P, w:(xx-(b-cf))/cf, hold:local-ia} : {te:xx, hold:local-ia}; }
  const st=Math.min(D,elOf(c).still?elOf(c).still(c):D/2); return {te:Math.min(local,st), hold:local-st}; }
function scPick(L,k){ const items=L._items, b=L.beh||{}; if(!items||!items.length) return L._c;
  return items[b.order==='shuffle'?Math.floor(hr(k,77+String(L.id||'').length)*items.length)%items.length:k%items.length]; }
function scDurOf(L,c){ const b=L.beh||{}; if(L.type!=='el') return b.mode==='timeline'?Math.max(0.5,+b.dur||5):Math.max(1,+b.vdur||6); return scElTimes(c).D; }
function scInst(L,t,o){ const b=L.beh||{}, native=L.type!=='el', c0=L._c; if(!native&&!c0) return null;
  let mode=b.mode||'fixed'; const delay=+b.delay||0, ad=L.anim&&+L.anim.d>0?+L.anim.d:0.45;
  if(o&&o.allVisible&&mode!=='events'&&mode!=='loop') mode='fixed';
  const hold=(c,l)=>native?{te:l,hold:l-1.2}:scHoldTime(c,l);
  const mk=(local,end,occ,c,ti)=>{ if(local<0||(end!==null&&local>end)) return null;
    let a=clamp(local/ad); if(end!==null) a=Math.min(a,clamp((end-local)/ad));
    return Object.assign({local,a,occ,item:c,end},ti||{te:local,hold:-1}); };
  if(mode==='fixed') return mk(t-delay,null,0,c0,hold(c0,t-delay));
  if(mode==='loop'){ const local=t-delay; if(local<0) return null; if(!native&&c0._persist) return mk(local,null,0,c0,{te:local,hold:-1});
    const P=scDurOf(L,c0)+(+b.gap||0.5), kq=Math.floor(local/P), ci=scPick(L,kq), D=scDurOf(L,ci); return mk(local-kq*P,D,kq,ci,null); }
  if(mode==='every'){ const tr=o&&o.trig&&o.trig[L.id]; if(tr&&tr.length){ const x=tr[tr.length-1], ci=scPick(L,x.k||0), l=t-x.t0; if(l>=0&&l<=scDurOf(L,ci)) return mk(l,scDurOf(L,ci),x.k||0,ci,null); }
    const E=Math.max(0.05,+b.every||5)*60, F=Math.max(0,+b.first||0)*60, local=t-F-delay; if(local<0) return null;
    const kq=Math.floor(local/E), ci=scPick(L,kq); return mk(local-kq*E,scDurOf(L,ci),kq,ci,null); }
  if(mode==='show'){ const t0=(o&&o.showT0)||0; return mk(t-t0-delay,scDurOf(L,c0),0,c0,null); }
  if(mode==='timeline'){ const du=Math.max(0.5,+b.dur||5), l=t-(+b.start||0);
    let ti=null; if(l>=0){ if(native) ti={te:l,hold:l-1.2}; else { const {D,ib}=scElTimes(c0); if(!isFinite(D)||du<=D) ti={te:l,hold:-1}; else { const tail=D-ib; ti=l<du-tail?scHoldTime(c0,l):{te:ib+(l-(du-tail)),hold:-1}; } } }
    return mk(l,du,0,c0,ti); }
  if(mode==='events'){ const tr=o&&o.trig&&o.trig[L.id];
    if(tr&&tr.length){ const x=tr[tr.length-1], c=Object.assign({},c0,x.ev?{_ev:x.ev}:{}); return mk(t-x.t0,scDurOf(L,c),tr.length-1,c,null); }
    if(o&&o.editor){ const local=t-delay; if(local<0) return null; const P=scDurOf(L,c0)+2, kq=Math.floor(local/P);
      let c=c0; if(c0.kind==='sc_alertas'){ const kd=kq===0?(c0.demo||'follow'):SC_ALERT_DEMO[kq%SC_ALERT_DEMO.length]; c=Object.assign({},c0,{_ev:Object.assign({kind:kd,platform:['tw','yt','kick'][kq%3]},ALERT_SAMPLE[kd]||{})}); }
      return mk(local-kq*P,scDurOf(L,c),kq,c,null); }
    return null; }
  return mk(t-delay,null,0,c0,hold(c0,t-delay)); }
// cfg de una capa lista para dibujar: los elementos que saben repetirse solos (redes, meta…) lo hacen en "Fijo" sin tramo de reposo y en "Loop"
function scPrepC(L,c){ c=Object.assign({},c,{bg:'alpha',pos:'c',offX:0,offY:0}); const el=elOf(c), b=L.beh||{}, mode=b.mode||'fixed'; delete c._persist;
  if(el.persistable&&(mode==='loop'||(mode==='fixed'&&(()=>{ const D=el.dur(c), w=isFinite(D)?idleWin(c):[0,0]; return w[1]-w[0]<=1.5; })()))) c._persist=true;
  const bb=Object.assign({},c); delete bb._now; delete bb._st; delete bb._ev; delete bb._photo; c._bbc=bb; return c; }

// ---------- DIBUJAR UNA CAPA ----------
// v4.3: las pantallas a pantalla completa (Empezando, Pausa, Fin, Intro, Pantalla final…) ocupan su caja entera; con c.scBgOnly solo su fondo animado.
function scLayerBBox(c,RW,RH){ if(elOf(c).full) return {x0:0,y0:0,x1:RW,y1:RH}; const s=c._bbc||c; return elBBox(s,RW,RH)||{x0:-RW*0.1,y0:-RH*0.1,x1:RW*1.1,y1:RH*1.1}; }
// v4.6.1: capas «libres» (L.bx='body'): la caja es el CUERPO del elemento (tarjeta/botón) y la animación entera (cursor, chispas…)
// se dibuja alrededor, aunque se salga de la caja o del lienzo (lo que sale del lienzo se corta en el borde, como en OBS).
function scLayerBody(c,RW,RH){ const F=scLayerBBox(c,RW,RH); if(elOf(c).full) return F; const B=elBodyBox(c._bbc||c,RW,RH); if(!B) return F;
  const r={x0:Math.max(F.x0,B.x0),y0:Math.max(F.y0,B.y0),x1:Math.min(F.x1,B.x1),y1:Math.min(F.y1,B.y1)}; return (r.x1-r.x0>2&&r.y1-r.y0>2)?r:F; }
// rectángulo donde se dibuja la capa, relativo al centro de su caja (unidades de la escena)
function scDrawRect(L,c,box){ const leg={x:-box.w/2,y:-box.h/2,w:box.w,h:box.h};
  if(!L||L.type!=='el'||L.bx!=='body'||!c||elOf(c).full) return leg; const RW=L._RW||1920, RH=L._RH||1080;
  const F=scLayerBBox(c,RW,RH), B=scLayerBody(c,RW,RH), bw=B.x1-B.x0, bh=B.y1-B.y0, s=Math.min(box.w/Math.max(1,bw),box.h/Math.max(1,bh)), bcx=(B.x0+B.x1)/2, bcy=(B.y0+B.y1)/2;
  return {x:(F.x0-bcx)*s,y:(F.y0-bcy)*s,w:(F.x1-F.x0)*s,h:(F.y1-F.y0)*s}; }
const scLayerDR = (S,L,o,box)=>{ const [RW,RH]=scRef(S,o); L._RW=RW; L._RH=RH; return scDrawRect(L,L._c,box); };
function scScreenOnlyBg(x,W,H,t,c,alpha){ kitClear(x,W,H,c,alpha); const L=Math.max(4,+c.loopLen||12); sceneBg(x,W,H,c,((t%L)+L)%L,L,alpha); }
function scDrawElInto(x,ow,oh,c,te,RW,RH){ const el=elOf(c), b=scLayerBBox(c,RW,RH), bw=b.x1-b.x0, bh=b.y1-b.y0, full=!!el.full, s=Math.min(ow/bw,oh/bh), sx=full?ow/bw:s, sy=full?oh/bh:s, dx=full?0:(ow-bw*s)/2-b.x0*s, dy=full?0:(oh-bh*s)/2-b.y0*s;
  const fn=(full&&c.scBgOnly&&c.kind!=='scene')?scScreenOnlyBg:el.draw.bind(el);
  x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,ow,oh); withMatrix(x,new DOMMatrix([sx,0,0,sy,dx,dy]),()=>fn(x,RW,RH,Math.max(0,te),c,true)); return s; }
// brillo que recorre la capa y partículas que flotan detrás (capas "fijas" en reposo: nunca se ve congelada)
function scIdleFx(x,ow,oh,hold,c,ram,o,S){ if(ram<=0) return; const P=scPer(4.5,o), ph=((hold%P)+P)%P/1.1;
  x.save(); x.setTransform(1,0,0,1,0,0);
  if(ph<1){ x.globalCompositeOperation='source-atop'; const sx=-ow*0.3+ph*ow*1.6, g=x.createLinearGradient(sx-ow*0.12,0,sx+ow*0.12,oh);
    g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.5,`rgba(255,255,255,${0.2*ram})`); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,ow,oh); }
  x.globalCompositeOperation='destination-over'; const tema=(c&&c.tema&&c.tema!=='none')?c.tema:(S&&S.tema), T=tema&&tema!=='none'?THEMES[tema]:null;
  const sp=T&&(T.particles||[]).find(p=>p.shape), cols=sp?sp.colors:(T&&T.outline)||['#FFFFFF','#C9B8FF'], shape=sp&&SHAPES[sp.shape]?SHAPES[sp.shape]:null, Lp=scPer(7,o), u=Math.min(ow,oh)/300;
  for(let i=0;i<8;i++){ const p=((hold/Lp+hr(i,601))%1+1)%1, px=ow*(0.08+0.84*hr(i,602))+Math.sin(TAU*(p+hr(i,603)))*ow*0.03, py=oh*(1-p), a=Math.sin(Math.PI*p)*ram*0.5;
    if(a<=0.01) continue; x.save(); x.globalAlpha=a; x.translate(px,py); x.rotate(TAU*p*(hr(i,604)-0.5)); const sz=u*(0.8+0.6*hr(i,605));
    if(shape) shape(x,sz,cols[i%cols.length],{age:hold,u:j=>hr(i,j+610),G:{t:hold,F:'Inter'}}); else { x.fillStyle=cols[i%cols.length]; star4(x,0,0,7*sz); } x.restore(); }
  x.restore(); }
function scDrawLayer(ctx,S,L,t,o,k,ox,oy){ if(L.vis===false||L.type==='guide') return null;
  // v4.10: «Ver en el momento…» / «Simular evento» del editor (nunca en las exportaciones): la capa se dibuja como si estuviera en OBS
  const sim=o&&o.simLive&&o.simLive.has(L.id), w0=typeof window!=='undefined'?window.__inObs:undefined; if(sim) window.__inObs=true;
  try{ return scDrawLayer0(ctx,S,L,t,o,k,ox,oy); } finally{ if(sim) window.__inObs=w0; } }
function scDrawLayer0(ctx,S,L,t,o,k,ox,oy){
  const box=L.bgScreen?(()=>{ const [W0,H0]=scDims(S,o); return {x:0,y:0,w:W0,h:H0,rot:0}; })():scBox(L,o);   /* fondo = pantalla de la app: siempre a pantalla completa */
  if(!box||box.w<2||box.h<2) return null;
  let inst=scInst(L,t,o);
  if(o&&o.freeze&&o.freeze[L.id]!==undefined){ const tf=o.freeze[L.id], it=(inst&&inst.item)||L._c; inst={te:tf, a:1, local:99, end:null, hold:0, item:it, w:0}; }   /* congelada en ese momento */
  if(!inst||inst.a<=0) return null;
  const [RW,RH]=scRef(S,o); L._RW=RW; L._RH=RH; const dr=scDrawRect(L,L.type==='el'?inst.item:null,box);
  const ow=dr.w*k, oh=dr.h*k; if(ow<1||oh<1) return null; const key=(L.id||'x')+(o&&o.vert?'v':''), lq=o&&o.lowres&&L.type==='el'?0.5:1;   /* v4.10: más ligero mientras arrastras */
  const off=scOff(key+(lq<1?'_lq':''),ow*lq,oh*lq), x=off.getContext('2d'), W2=off.width, H2=off.height; x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,W2,H2);
  const pv=o&&o.pre&&o.pre[L.id]; if(pv&&pv.readyState>=2&&pv.videoWidth){ x.drawImage(pv,0,0,W2,H2); }   /* v4.10: pre-renderizada: solo se pinta el video */
  else if(L.type==='el'){ let c=inst.item; if(c.kind==='sc_clock') c=Object.assign({},c,{_now:o&&o.now?+o.now:undefined,_st:t});
    if(inst.te2!==undefined){ const o2=scOff(key+'_b',W2,H2), x2=o2.getContext('2d'); scDrawElInto(x2,W2,H2,c,inst.te2,RW,RH);
      const o1=scOff(key+'_a',W2,H2), x1=o1.getContext('2d'); scDrawElInto(x1,W2,H2,c,inst.te,RW,RH);
      x.globalCompositeOperation='lighter'; x.globalAlpha=1-inst.w; x.drawImage(o1,0,0); x.globalAlpha=inst.w; x.drawImage(o2,0,0); x.globalAlpha=1; x.globalCompositeOperation='source-over'; }
    else scDrawElInto(x,W2,H2,c,inst.te,RW,RH); }
  else if(L.type==='text') scTextDraw(x,L.p||{},W2,H2,inst.te,k,S);
  else if(L.type==='shape') scShapeDraw(x,L.p||{},W2,H2,inst.te,k,S,o);
  else if(L.type==='frame') scFrameDraw(x,L.p||{},W2,H2,inst.te,k,S,o);
  else if(L.type==='image'){ const ik=(L.p||{}).img; if(ASSET_ANIM[ik]) IMG_T=inst.te; scImageDraw(x,L.p||{},(ASSET_ANIM[ik]?imgOf(ik):null)||L._img||imgOf(ik),W2,H2,k); }
  const ram=(L.idle!==false&&inst.hold>0&&inst.end===null)?clamp(inst.hold/0.8):0;
  if(ram>0) scIdleFx(x,W2,H2,inst.hold,inst.item,ram,o,S);
  // composición: entrada / salida, respiración del reposo, rotación y opacidad
  const an=L.anim||{}, a=inst.a, kindIn=inst.local<(inst.end===null?1e9:inst.end/2)?(an.in||(L.type==='el'?'none':'fade')):(an.out||an.in||(L.type==='el'?'none':'fade'));
  const e=scEase(a), [CW,CH]=scDims(S,o);
  let dx=0, dy=0, sc=1, al=(L.op===undefined?1:+L.op), blur=0;
  if(a<1){ if(kindIn==='fade') al*=e; else if(kindIn==='pop'){ sc*=Math.max(0,easeOutBack(clamp(a))); al*=clamp(a*3); } else if(kindIn==='scale'){ sc*=0.6+0.4*e; al*=e; }
    else if(kindIn==='blur'){ blur=(1-e)*24*k; al*=e; }
    else if(kindIn==='slide-l') dx=-(box.x+box.w)*k*(1-e); else if(kindIn==='slide-r') dx=(CW-box.x)*k*(1-e);
    else if(kindIn==='slide-t') dy=-(box.y+box.h)*k*(1-e); else if(kindIn==='slide-b') dy=(CH-box.y)*k*(1-e);
    else if(kindIn!=='none') al*=e; }
  if(ram>0) sc*=1+0.012*ram*Math.sin(TAU*inst.hold/scPer(3.2,o));
  if(al<=0.002||sc<=0) return inst;
  ctx.save(); ctx.setTransform(1,0,0,1,0,0);
  if(L.type==='shape'&&(L.p||{}).fill==='glass'){ ctx.save(); ctx.translate(ox+(box.x+box.w/2)*k+dx,oy+(box.y+box.h/2)*k+dy); ctx.rotate((+box.rot||0)*Math.PI/180); ctx.scale(sc,sc);
    const P=Object.assign({},SC_SHAPE_DEF,L.p); ctx.translate(-W2/2,-H2/2); scShapePath(ctx,P,W2,H2,1); ctx.clip(); ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=al; ctx.filter=`blur(${Math.max(2,(+P.blur||16)*k)}px)`; try{ ctx.drawImage(ctx.canvas,0,0); }catch(err){} ctx.restore(); }
  // v4.10: TRANSFORMACIÓN LIBRE: punto de anclaje, giro, sesgo X/Y, voltear, modo de fusión e inclinación 3D (perspectiva real)
  const tf=L.tf||{}, axp=tf.ax===undefined?0.5:+tf.ax, ayp=tf.ay===undefined?0.5:+tf.ay, tilt=(+tf.tiltX||0)||(+tf.tiltY||0);
  let tc=ctx; if(tilt&&typeof gl3dDraw==='function'){ tc=scOff('__tilt',ctx.canvas.width,ctx.canvas.height).getContext('2d'); tc.setTransform(1,0,0,1,0,0); tc.clearRect(0,0,tc.canvas.width,tc.canvas.height); tc.save(); }
  else if(L.blend&&L.blend!=='source-over') ctx.globalCompositeOperation=L.blend;
  tc.globalAlpha=tilt?1:al; if(blur>0) tc.filter=`blur(${blur}px)`;
  tc.translate(ox+(box.x+box.w*axp)*k+dx,oy+(box.y+box.h*ayp)*k+dy); tc.rotate((+box.rot||0)*Math.PI/180);
  if(+tf.skx||+tf.sky) tc.transform(1,Math.tan((+tf.sky||0)*Math.PI/180),Math.tan((+tf.skx||0)*Math.PI/180),1,0,0);
  tc.scale(sc*(tf.flipH?-1:1),sc*(tf.flipV?-1:1)); tc.translate((0.5-axp)*box.w*k,(0.5-ayp)*box.h*k);
  const ctx0=ctx; ctx=tc;
  const cr=L.crop; if(cr&&(cr.l>0||cr.r>0||cr.t>0||cr.b>0)){ const bw=box.w*k, bh=box.h*k, G=1e5, x0=cr.l>0?-bw/2+bw*cr.l/100:-G, x1=cr.r>0?bw/2-bw*cr.r/100:G,   // v4.6.1: Recortar (% de la caja)
      y0=cr.t>0?-bh/2+bh*cr.t/100:-G, y1=cr.b>0?bh/2-bh*cr.b/100:G; ctx.beginPath(); ctx.rect(x0,y0,Math.max(0,x1-x0),Math.max(0,y1-y0)); ctx.clip(); }
  if(W2===Math.max(1,Math.ceil(ow))&&H2===Math.max(1,Math.ceil(oh))) ctx.drawImage(off,dr.x*k+(L.bx==='body'?0:(ow-W2)/2),dr.y*k+(L.bx==='body'?0:(oh-H2)/2));
  else ctx.drawImage(off,dr.x*k,dr.y*k,ow,oh);
  if(tc!==ctx0){ tc.restore(); ctx=ctx0; const cx=ox+(box.x+box.w/2)*k+dx, cy=oy+(box.y+box.h/2)*k+dy, R=Math.hypot(box.w,box.h)*k/2;
    if(L.blend&&L.blend!=='source-over') ctx.globalCompositeOperation=L.blend; ctx.globalAlpha=al;
    if(!gl3dDraw(ctx,tc.canvas,tc.canvas.width,tc.canvas.height,{x:cx-R,y:cy-R,w:2*R,h:2*R},{rx:(+tf.tiltX||0)*Math.PI/180,ry:(+tf.tiltY||0)*Math.PI/180,alpha:al})){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(tc.canvas,0,0); ctx.restore(); } }
  ctx.restore(); return inst; }
// v4.10: MARCO DE CHAT / DE WEBCAM: solo el borde (lo de dentro queda transparente para tu chat o tu cámara de OBS), con el tema
function scFrameDraw(x,P,w,h,t,s,S,o){ P=Object.assign({estilo:'neon',grosor:6,radio:18,glow:true,titulo:'',pestana:true,deco:true,mascota:false},P); const T=S&&S.tema&&S.tema!=='none'?THEMES[S.tema]:null;
  const ol=(T&&T.outline)||[P.c1||'#7B5EF8',P.c2||'#FF3D7F'], fl=(T&&T.flash)||ol[0], lw=Math.max(1,(+P.grosor||6)*s), gl=P.glow!==false?Math.max(4,18*s):0, pad=lw/2+gl*0.9+(P.pestana&&P.titulo?0:0), tabH=P.pestana&&P.titulo?Math.max(18,34*s):0;
  const X=pad, Y=pad+tabH, Wf=w-2*pad, Hf=h-pad*2-tabH, r=Math.min((+P.radio||0)*s,Wf/2,Hf/2); if(Wf<4||Hf<4) return;
  const g=x.createLinearGradient(X,Y,X+Wf,Y+Hf); ol.forEach((col,i,a)=>g.addColorStop(i/Math.max(1,a.length-1),col));
  const path=(dx)=>{ x.beginPath(); x.roundRect(X+(dx||0),Y+(dx||0),Wf-2*(dx||0),Hf-2*(dx||0),Math.max(0,r-(dx||0))); };
  x.save(); x.lineJoin='round';
  if(P.estilo==='esquinas'){ const L=Math.min(Wf,Hf)*0.18; x.strokeStyle=g; x.lineWidth=lw*1.4; if(gl){ x.shadowColor=fl; x.shadowBlur=gl; } x.lineCap='round';
    [[X,Y,1,1],[X+Wf,Y,-1,1],[X,Y+Hf,1,-1],[X+Wf,Y+Hf,-1,-1]].forEach(([px,py,sx,sy])=>{ x.beginPath(); x.moveTo(px,py+sy*L); x.lineTo(px,py); x.lineTo(px+sx*L,py); x.stroke(); }); }
  else { if(gl){ x.shadowColor=fl; x.shadowBlur=gl*(0.8+0.2*Math.sin(t*2.2)); } path(); x.strokeStyle=P.estilo==='liso'?ol[0]:g; x.lineWidth=lw; x.stroke(); x.shadowBlur=0;
    if(P.estilo==='doble'){ path(lw*1.8); x.lineWidth=Math.max(1,lw*0.45); x.strokeStyle=rgba(fl,0.8); x.stroke(); }
    if(P.estilo==='neon'){ path(); x.lineWidth=Math.max(1,lw*0.35); x.strokeStyle='rgba(255,255,255,.75)'; x.stroke();
      const per=2*(Wf+Hf), q=((t*0.22)%1)*per; x.save(); path(); x.setLineDash([per*0.12,per]); x.lineDashOffset=-q; x.lineWidth=lw*1.4; x.strokeStyle='#FFFFFF'; x.shadowColor=fl; x.shadowBlur=gl; x.stroke(); x.restore(); } }
  if(tabH){ x.font=`800 ${tabH*0.55}px Rajdhani, Inter, sans-serif`; const tw=x.measureText(String(P.titulo).toUpperCase()).width+tabH; x.beginPath(); x.roundRect(X+r*0.6,Y-tabH,tw,tabH+lw/2,[tabH*0.35,tabH*0.35,0,0]); x.fillStyle=g; x.fill();
    x.fillStyle=lum(ol[0])>0.6?'#15121D':'#FFFFFF'; x.textBaseline='middle'; x.textAlign='left'; x.fillText(String(P.titulo).toUpperCase(),X+r*0.6+tabH/2,Y-tabH/2+lw/4); }
  if(P.deco!==false){ const sp=T&&(T.particles||[]).find(q=>q.shape&&SHAPES[q.shape]), cols=sp?sp.colors:ol, per=2*(Wf+Hf);
    for(let i=0;i<6;i++){ let d=((t*0.06+i/6)%1)*per, px, py; if(d<Wf){ px=X+d; py=Y; } else if((d-=Wf)<Hf){ px=X+Wf; py=Y+d; } else if((d-=Hf)<Wf){ px=X+Wf-d; py=Y+Hf; } else { d-=Wf; px=X; py=Y+Hf-d; }
      x.save(); x.translate(px,py); x.rotate(t+i); x.globalAlpha=0.9; if(sp) SHAPES[sp.shape](x,s*1.1,cols[i%cols.length],{age:t,u:j=>hr(i,j+410),G:{t,F:'Inter'}}); else { x.fillStyle=cols[i%cols.length]; star4(x,0,0,9*s); } x.restore(); } }
  if(P.mascota){ x.save(); const ms=Math.min(Wf,Hf)*0.28; x.beginPath(); x.rect(X+Wf-ms*1.3,Y-ms*1.1,ms*1.2,ms*1.1+lw); x.clip(); drawMascot(x,X+Wf-ms*0.7,Y+lw*0.5,ms,t,'peek'); x.restore(); }
  x.restore(); }

// ---------- DIBUJAR LA ESCENA ----------
// La escena se ajusta al lienzo de salida (W×H) sin deformarse; fuera de la escena queda transparente.
function sceneDraw(ctx,W,H,S,t,o){ o=o||{}; const [SW,SH]=scDims(S,o), k=Math.min(W/SW,H/SH), ox=(W-SW*k)/2, oy=(H-SH*k)/2;
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H);
  if(!o.alpha&&o.fill){ ctx.fillStyle=o.fill; ctx.fillRect(0,0,W,H); }
  ctx.save(); ctx.setTransform(k,0,0,k,ox,oy); ctx.beginPath(); ctx.rect(0,0,SW,SH); ctx.clip();
  const pb=o.pre&&o.pre.__bg; try{ if(pb&&pb.readyState>=2&&pb.videoWidth) ctx.drawImage(pb,0,0,SW,SH); else scBackdrop(ctx,SW,SH,S,t,Object.assign({},o,{_ox:ox,_oy:oy})); }catch(e){ if(o.onErr) o.onErr('Fondo: '+e.message); }
  ctx.restore();
  // v4.6.1: las capas pueden salir del lienzo: lo que queda fuera se corta en el borde de la escena (como en OBS)
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.beginPath(); ctx.rect(ox,oy,SW*k,SH*k); ctx.clip();
  const shown=[]; (S.layers||[]).forEach(L=>{ try{ const inst=scDrawLayer(ctx,S,L,t,o,k,ox,oy); if(inst) shown.push(L.id); }catch(e){ if(o.onErr) o.onErr((L.name||'Capa')+': '+e.message); } });
  ctx.restore();
  if(o.editor&&o.guides!==false) scDrawGuides(ctx,S,o,k,ox,oy);
  return shown; }
// guías (cámara, chat, juego…): solo en el editor
function scDrawGuides(ctx,S,o,k,ox,oy){ const gs=(o.vert&&S.v?S.v.guides:S.guides)||[]; ctx.save(); ctx.setTransform(1,0,0,1,0,0);
  gs.forEach(g=>{ if(g.vis===false) return; const x=ox+g.x*k, y=oy+g.y*k, w=g.w*k, h=g.h*k, col=g.color||'#00D1FF';
    ctx.fillStyle=rgba(col,0.12); ctx.fillRect(x,y,w,h); ctx.setLineDash([10,7]); ctx.lineWidth=2; ctx.strokeStyle=col; ctx.strokeRect(x+1,y+1,w-2,h-2); ctx.setLineDash([]);
    ctx.font=`700 ${Math.max(11,Math.min(22,h*0.12))}px Inter, sans-serif`; ctx.textAlign='left'; ctx.textBaseline='top'; const tw=ctx.measureText(g.name||'Guía').width;
    ctx.fillStyle=rgba(col,0.85); ctx.fillRect(x+6,y+6,tw+14,Math.max(11,Math.min(22,h*0.12))+10); ctx.fillStyle='#0B0716'; ctx.fillText(g.name||'Guía',x+13,y+11); });
  ctx.restore(); }
// caja (en píxeles de la escena) que ocupan las capas visibles: para "Recortar al contenido"
function sceneContentBox(S,o){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; const [W,H]=scDims(S,o);
  (S.layers||[]).forEach(L=>{ if(L.vis===false) return; const b=scBox(L,o); if(!b) return; let dr; try{ dr=scLayerDR(S,L,o,b); }catch(e){ dr={x:-b.w/2,y:-b.h/2,w:b.w,h:b.h}; }
    const r=(+b.rot||0)*Math.PI/180, co=Math.cos(r), si=Math.sin(r), cx=b.x+b.w/2, cy=b.y+b.h/2;   // v4.6.1: toda la animación de la capa, no solo su caja
    [[dr.x,dr.y],[dr.x+dr.w,dr.y],[dr.x,dr.y+dr.h],[dr.x+dr.w,dr.y+dr.h]].forEach(([a,c])=>{ const X=cx+a*co-c*si, Y=cy+a*si+c*co; x0=Math.min(x0,X); y0=Math.min(y0,Y); x1=Math.max(x1,X); y1=Math.max(y1,Y); }); });
  x0=Math.max(0,x0); y0=Math.max(0,y0); x1=Math.min(W,x1); y1=Math.min(H,y1);
  if(x1<x0) return null; const m=Math.round(Math.min(W,H)*0.01); x0=Math.max(0,Math.floor((x0-m)/2)*2); y0=Math.max(0,Math.floor((y0-m)/2)*2); x1=Math.min(W,Math.ceil((x1+m)/2)*2); y1=Math.min(H,Math.ceil((y1+m)/2)*2);
  return {x:x0,y:y0,w:Math.max(2,x1-x0),h:Math.max(2,y1-y0)}; }

// ---------- SONIDOS ----------
// eventos de sonido de las capas entre tA (sin incluir) y tB: [{L, c, e, t}]
function sceneCues(S,tA,tB,o){ const out=[];
  (S.layers||[]).forEach(L=>{ if(L.vis===false||L.snd===false||L.type!=='el'||!L._c) return; const b=L.beh||{}, mode=b.mode||'fixed', delay=+b.delay||0;
    const cuesOf=c=>{ const c2=Object.assign({},c); delete c2._persist; try{ return elCues(c2); }catch(e){ return []; } };
    const add=(s,c)=>cuesOf(c).forEach(([e,ct])=>{ const tt=s+ct; if(tt>tA&&tt<=tB) out.push({L,c,e,t:tt}); });
    const pick=k=>scPick(L,k);
    if(mode==='fixed'||mode==='timeline'){ add((mode==='timeline'?+b.start||0:0)+delay,L._c); return; }
    if(mode==='show'){ add(((o&&o.showT0)||0)+delay,L._c); return; }
    if(mode==='events'){ const tr=o&&o.trig&&o.trig[L.id]; (tr||[]).forEach(x=>add(x.t0,Object.assign({},L._c,x.ev?{_ev:x.ev}:{}))); return; }
    if(mode==='loop'){ const c=L._c, c2=Object.assign({},c); delete c2._persist; const D=elDur(c2), P=c._persist?D+(+c.gap||0):D+(+b.gap||0.5); if(!(P>0.05)) return;
      for(let kq=Math.max(0,Math.floor((tA-delay-D)/P));;kq++){ const s=delay+kq*P; if(s>tB) break; add(s,c._persist?c:pick(kq)); } return; }
    if(mode==='every'){ const E=Math.max(0.05,+b.every||5)*60, F=Math.max(0,+b.first||0)*60+delay;
      for(let kq=Math.max(0,Math.floor((tA-F-30)/E));;kq++){ const s=F+kq*E; if(s>tB) break; add(s,pick(kq)); }
      ((o&&o.trig&&o.trig[L.id])||[]).forEach(x=>add(x.t0,pick(x.k||0))); } });
  return out; }

// ---------- la escena como un "elemento" (para exportar video/PNG con las mismas funciones que el resto) ----------
// c = {kind:'scene', _S (escena resuelta), _o (opciones), _D (duración), _T0 (desde qué segundo), _cf (fundido final del bucle), s_*/v_* (sonidos aplanados)}
ELEMENTS.scene = { label:'Escena', tab:'escenas', full:true, sounds:[], dur:c=>c._D||10, still:c=>c._still||2, name:c=>(c._S&&c._S.name)||'Escena',
  cues:c=>c._cues||[],
  draw(ctx,W,H,t,c,alpha){ const o=Object.assign({},c._o||{},{alpha}), T0=c._T0||0, L=c._D||10, cf=c._cf||0, dt=c._dt||0;
    if(cf>0&&t>L-cf){ const a=clamp((t-(L-cf))/Math.max(0.001,cf-dt)),   // llega a 1 en el último fotograma: el siguiente (el primero) sigue sin salto
      A=scOff('sceneA',W,H), B=scOff('sceneB',W,H);
      sceneDraw(A.getContext('2d'),W,H,c._S,T0+t,o); sceneDraw(B.getContext('2d'),W,H,c._S,T0+t-L,o);
      ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); if(!alpha&&o.fill){ ctx.fillStyle=o.fill; ctx.fillRect(0,0,W,H); }
      ctx.save(); if(alpha){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=1-a; ctx.drawImage(A,0,0); ctx.globalAlpha=a; ctx.drawImage(B,0,0); } else { ctx.drawImage(A,0,0); ctx.globalAlpha=a; ctx.drawImage(B,0,0); } ctx.restore(); return; }
    sceneDraw(ctx,W,H,c._S,T0+t,o); } };
