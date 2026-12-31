// ---------- PESTAÑA ESCENAS: editor (lienzo libre con capas, guías, deshacer…) ----------
// Escenas en localStorage 'chokyScenes' = {scenes:{id:S}, cur:id}; «Mi distribución» de guías en 'chokySceneLayout' = {h:{W,H,guides}, v:{…}}.
// Todo lo que empieza por "_" (cfg resuelta, imágenes cargadas…) es de trabajo y no se guarda.
const SCK='chokyScenes', SCLK='chokySceneLayout';
const seUid=p=>(p||'L')+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
const seClean=(k,v)=>(typeof k==='string'&&k[0]==='_')?undefined:v;
const seJSON=x=>JSON.stringify(x,seClean);
let scStore={scenes:{},cur:''}; try{ const s=JSON.parse(localStorage.getItem(SCK)||'null'); if(s&&s.scenes) scStore=s; }catch(e){}
const sceneTimers=lifeTimers('escenas');
const SC={multi:new Set(), freeze:{}, simPlay:{}, simLive:new Set(), tFix:null, worst:false, S:null, sel:null, edV:false, live:false, snap:true, guides:true, snd:false, undo:[], redo:[], uKey:'', uAt:0, t0:sceneTimers.now(), clip:null, drag:null, lines:[], err:'', lastT:0, view:{k:1,ox:0,oy:0,dpr:1}};
function seSave(){ try{ localStorage.setItem(SCK,JSON.stringify(scStore,seClean)); }catch(e){ say('scSt','No se pudo guardar la escena: '+e.message+' (prueba con imágenes más pequeñas).'); } }

// ---------- lo que se puede añadir ----------
// v4.3: pantallas listas de la app (Intros y escenas, Pantallas finales) que se pueden usar de fondo o como capa
const SC_SCREENS = ['empezando','vuelvo','findirecto','intro','stinger','endscreen','gracias','parallax'];
const SC_ADD = [
  ['Básicos',[['frame:chat','Marco de chat (dentro transparente)'],['frame:webcam','Marco de webcam (dentro transparente)'],['el:chatbox','Chat en pantalla (Streamer.bot)'],['text','Título / texto'],['image','Imagen / PNG'],['el:sc_mascot','Mi mascota'],['shape:rounded','Forma: rectángulo redondeado'],['shape:rect','Forma: rectángulo'],['shape:circle','Forma: círculo'],
    ['shape:line','Forma: línea'],['shape:glass','Forma: cristal (desenfoque)'],['shape:frame','Marco'],['shape:divider','Divisor']]],
  ['De tus pestañas',[['el:sub','Suscripción'],['el:qr','QR'],['el:red','Redes: una red'],['el:redes_seq','Redes: secuencia'],['el:redes_barra','Redes: barra'],['el:redes_rot','Redes: rotador'],
    ['el:sc_alertas','Zona de alertas'],['el:comandos','Comandos'],['el:pausa','Pausa / Hidratación'],['el:meta','Meta'],['el:ultimo','Último evento'],['el:shoutout','Zona de shoutout'],['el:pregunta','Pregunta al chat'],
    ['el:contador','Contador'],['el:cuenta','Cuenta regresiva (mm:ss)'],['el:sc_clock','Cuenta atrás hasta una hora'],
    ['el:saludo','Saludo (primer «hola»)'],['el:mascota_rx','Mascota reactiva (PNGTuber)'],['el:emotes','Lluvia de emotes'],['el:pared',ELEMENTS.pared.label],['el:musica',ELEMENTS.musica.label],['el:destacado',ELEMENTS.destacado.label],['el:prediccion',ELEMENTS.prediccion.label],['el:eventos','Lista de eventos'],['el:jarra','Jarra de apoyos'],['el:subathon','Temporizador subathon'],['el:retos','Contador de retos'],['el:top','Top del directo'],['el:hype','Barra de hype'],['el:comentario','Comentario (YouTube, TikTok…)']]],
  ['Rótulos',['inferior','ubicacion','noticia','ficha','nota','comparativa','llamada','recordatorio','capitulo'].map(k=>['el:'+k,ELEMENTS[k]?ELEMENTS[k].label:k])],
  ['Pantallas listas (animadas)',SC_SCREENS.map(k=>['el:'+k,ELEMENTS[k]?ELEMENTS[k].label:k])]
];
const SC_DEFMODE = {chatbox:'loop',mascota_rx:'loop',emotes:'loop',pared:'loop',musica:'loop',destacado:'loop',prediccion:'loop',eventos:'loop',jarra:'loop',subathon:'loop',redes_seq:'loop',redes_barra:'loop',redes_rot:'loop',sc_alertas:'events',shoutout:'events',pausa:'every',saludo:'events',retos:'fixed',top:'fixed',hype:'fixed',intro:'loop',stinger:'loop',endscreen:'loop',gracias:'loop'};
const SUB_FIELDS = [{k:'plat',t:'select',label:'Plataforma',opts:Object.entries(PLAT).map(([k,v])=>[k,v.name||k])},{k:'name',t:'text',label:'Nombre'},{k:'sub',t:'text',label:'Texto pequeño'},
  {k:'b1',t:'text',label:'Texto del botón'},{k:'b2',t:'text',label:'Texto al pulsarlo'},{k:'verified',t:'check',label:'Verificado'},{k:'cursor',t:'check',label:'Cursor que hace clic'},
  {k:'curFrom',t:'select',label:'El cursor llega desde',opts:[['br','Abajo a la derecha'],['bl','Abajo a la izquierda'],['t','Arriba'],['r','La derecha'],['l','La izquierda']],show:c=>c.cursor!==false},
  {k:'curDist',t:'range',label:'Distancia desde la que sale el cursor',min:20,max:200,step:5,unit:' %',show:c=>c.cursor!==false},
  {k:'confetti',t:'check',label:'Confeti'},{k:'dur',t:'range',label:'Duración',min:3,max:10,step:0.5,unit:' s'}];
const CROP_FIELDS = [['l','Izquierda'],['r','Derecha'],['t','Arriba'],['b','Abajo']].map(([k,l])=>({k,t:'range',label:'Recortar '+l.toLowerCase(),min:0,max:90,step:1,unit:' %'}));   // v4.6.1
const SC_FONTS = ()=>[...new Set(KIT_FONTS.concat(['Arial Black','Impact','Georgia','Segoe UI']))];
const TEXT_FIELDS = [{k:'text',t:'area',label:'Texto'},{k:'font',t:'select',label:'Fuente',opts:()=>SC_FONTS().map(f=>[f,f])},{k:'font',t:'text',label:'…u otra fuente instalada en tu PC (nombre)'},
  {k:'weight',t:'select',label:'Grosor',opts:[[500,'Normal'],[700,'Negrita'],[800,'Extra'],[900,'Máximo']]},{k:'upper',t:'check',label:'MAYÚSCULAS'},{k:'align',t:'select',label:'Alineación',opts:[['left','Izquierda'],['center','Centro'],['right','Derecha']]},
  {k:'ls',t:'range',label:'Espacio entre letras',min:-0.05,max:0.4,step:0.01},{k:'lh',t:'range',label:'Altura de línea',min:0.8,max:1.8,step:0.05},
  {k:'colorMode',t:'select',label:'Colores',opts:[['own','Los míos'],['tema','Los del tema de la escena']]},{k:'fill',t:'select',label:'Relleno',opts:[['solid','Color'],['grad','Degradado']]},
  {k:'c1',t:'color',label:'Color'},{k:'c2',t:'color',label:'Color 2 (degradado)',show:p=>p.fill==='grad'},{k:'angle',t:'range',label:'Ángulo del degradado',min:0,max:360,step:5,unit:'°',show:p=>p.fill==='grad'},
  {k:'shadow',t:'check',label:'Sombra'},{k:'outline',t:'check',label:'Contorno'},{k:'oc',t:'color',label:'Color del contorno',show:p=>p.outline},{k:'ow',t:'range',label:'Grosor del contorno',min:1,max:30,step:1,show:p=>p.outline},
  {k:'glow',t:'check',label:'Brillo (glow)'},{k:'gc',t:'color',label:'Color del brillo',show:p=>p.glow},{k:'gw',t:'range',label:'Tamaño del brillo',min:4,max:80,step:2,show:p=>p.glow}];
const SHAPE_FIELDS = [{k:'shape',t:'select',label:'Forma',opts:[['rounded','Rectángulo redondeado'],['rect','Rectángulo'],['circle','Círculo / óvalo'],['line','Línea'],['frame','Marco'],['divider','Divisor']]},
  {k:'radius',t:'range',label:'Redondeo',min:0,max:50,step:1,unit:' %',show:p=>['rounded','frame'].includes(p.shape)},{k:'thick',t:'range',label:'Grosor',min:1,max:60,step:1,show:p=>['line','divider'].includes(p.shape)},
  {k:'fill',t:'select',label:'Relleno',opts:[['solid','Color'],['grad','Degradado'],['glass','Cristal (desenfoca lo de detrás)'],['none','Sin relleno']],show:p=>!['line','divider'].includes(p.shape)},
  {k:'blur',t:'range',label:'Desenfoque del cristal',min:4,max:40,step:1,show:p=>p.fill==='glass'},
  {k:'colorMode',t:'select',label:'Colores',opts:[['own','Los míos'],['tema','Los del tema de la escena']]},{k:'c1',t:'color',label:'Color'},{k:'c2',t:'color',label:'Color 2'},
  {k:'angle',t:'range',label:'Ángulo del degradado',min:0,max:360,step:5,unit:'°'},{k:'anim',t:'check',label:'Degradado que gira despacio'},
  {k:'stroke',t:'check',label:'Borde',show:p=>!['line','divider','frame'].includes(p.shape)},{k:'sc',t:'color',label:'Color del borde',show:p=>p.stroke},{k:'sw',t:'range',label:'Grosor del borde',min:1,max:30,step:1,show:p=>p.stroke||p.shape==='frame'},
  {k:'glow',t:'check',label:'Brillo (glow)'},{k:'gc',t:'color',label:'Color del brillo',show:p=>p.glow},{k:'gw',t:'range',label:'Tamaño del brillo',min:4,max:80,step:2,show:p=>p.glow}];
const IMG_FIELDS = [{k:'img',t:'image',label:'Imagen'},{k:'shape',t:'select',label:'Forma',opts:()=>Object.entries(SHAPE_NAMES)},{k:'radius',t:'range',label:'Redondeo',min:0,max:50,step:1,unit:' %',show:p=>p.shape==='rounded'},
  {k:'border',t:'check',label:'Borde',show:p=>p.shape!=='orig'},{k:'borderColor',t:'color',label:'Color del borde',show:p=>p.border&&p.shape!=='orig'},{k:'borderW',t:'range',label:'Grosor del borde',min:1,max:15,step:1,unit:' %',show:p=>p.border&&p.shape!=='orig'},
  {k:'zoom',t:'range',label:'Zoom',min:0.5,max:3,step:0.05,unit:'×'},{k:'ox',t:'range',label:'Mover en X',min:-50,max:50,step:1,unit:' %'},{k:'oy',t:'range',label:'Mover en Y',min:-50,max:50,step:1,unit:' %'},{k:'shadow',t:'check',label:'Sombra'}];
const BEH_FIELDS = [{k:'mode',t:'select',label:'Comportamiento',opts:()=>Object.entries(SC_MODES)},
  {k:'gap',t:'range',label:'Pausa entre vueltas',min:0,max:20,step:0.5,unit:' s',show:b=>b.mode==='loop'},
  {k:'every',t:'number',label:'Cada (minutos)',min:0.1,max:240,step:0.5,show:b=>b.mode==='every'},{k:'first',t:'number',label:'La primera vez a los (minutos)',min:0,max:240,step:0.5,show:b=>b.mode==='every'},
  {k:'list',t:'select',label:'Usar una Lista (de Suscripción)',opts:()=>[['','No, esta capa']].concat(Object.keys(lists()).map(n=>[n,n])),show:(b,L)=>L.type==='el'&&['every','loop'].includes(b.mode)},
  {k:'order',t:'select',label:'Orden de la Lista',opts:[['order','En orden'],['shuffle','Aleatorio']],show:b=>!!b.list},
  {k:'start',t:'number',label:'Empieza en el segundo',min:0,max:3600,step:0.1,show:b=>b.mode==='timeline'},{k:'dur',t:'number',label:'Dura (segundos)',min:0.5,max:3600,step:0.1,show:b=>b.mode==='timeline'},
  {k:'vdur',t:'number',label:'Se ve durante (segundos)',min:1,max:600,step:0.5,show:(b,L)=>L.type!=='el'&&['every','show','loop'].includes(b.mode)},
  {k:'delay',t:'number',label:'Retraso (segundos)',min:0,max:600,step:0.1}];
const ANIM_FIELDS = [{k:'in',t:'select',label:'Animación de entrada',opts:()=>Object.entries(SC_ANIMS)},{k:'out',t:'select',label:'Animación de salida',opts:()=>Object.entries(SC_ANIMS)},{k:'d',t:'range',label:'Duración de la animación',min:0.1,max:2,step:0.05,unit:' s'}];
const BG_FIELDS = [{k:'type',t:'select',label:'Tipo de fondo',opts:[['none','Transparente'],['color','Color'],['grad','Degradado'],['image','Mi imagen'],['video','Mi video (en bucle)'],['theme','Animado del tema'],['tunnel','Túnel animado (zoom infinito)'],['screen','Una pantalla de la app (animada)']]},
  {k:'screen',t:'select',label:'Pantalla',opts:()=>SC_SCREENS.map(k=>[k,ELEMENTS[k]?ELEMENTS[k].label:k]),show:b=>b.type==='screen'},
  {k:'texts',t:'check',label:'Con sus textos (si no, solo el fondo animado)',show:b=>b.type==='screen'},
  {k:'h_scr',t:'h',label:'Sus textos y su tema se cambian en la capa «Fondo: …» (abajo del todo en Capas).',show:b=>b.type==='screen'},
  {k:'color',t:'color',label:'Color',show:b=>b.type==='color'},{k:'gtype',t:'select',label:'Degradado',opts:[['linear','Lineal'],['radial','Radial']],show:b=>b.type==='grad'},
  {k:'c1',t:'color',label:'Color 1',show:b=>b.type==='grad'},{k:'c2',t:'color',label:'Color 2',show:b=>b.type==='grad'},{k:'angle',t:'range',label:'Ángulo',min:0,max:360,step:5,unit:'°',show:b=>b.type==='grad'&&b.gtype!=='radial'},
  {k:'anim',t:'check',label:'Animado (se mueve despacio)',show:b=>['grad','image'].includes(b.type)},
  {k:'img',t:'image',label:'Imagen de fondo',show:b=>b.type==='image'},{k:'video',t:'video',label:'Video de fondo',show:b=>b.type==='video'},
  {k:'fit',t:'select',label:'Encaje',opts:[['cover','Llenar (recorta los bordes)'],['contain','Entera (con bandas)']],show:b=>['image','video'].includes(b.type)},
  {k:'tema',t:'theme',label:'Tema del fondo',empty:'El de la escena',show:b=>b.type==='theme'},
  {k:'speed',t:'range',label:'Velocidad',min:0.2,max:3,step:0.1,unit:'×',show:b=>['theme','grad','image'].includes(b.type)},{k:'intensity',t:'range',label:'Intensidad',min:0.2,max:2,step:0.1,unit:'×',show:b=>b.type==='theme'},{k:'capsula',t:'check',label:'Cápsula animada detrás del avatar',show:b=>b.type==='theme'},
  {k:'h_tn',t:'h',label:'Túnel: arrastra en el lienzo (fuera de las capas) para mover su centro',show:b=>b.type==='tunnel'},
  ...TN_FIELDS.filter(f=>!f.noScene).map(f=>Object.assign({},f,{show:b=>b.type==='tunnel'&&(!f.show||f.show(b))})),   // v4.6
  {k:'blur',t:'range',label:'Desenfoque',min:0,max:30,step:1,unit:' px',show:b=>b.type!=='none'},{k:'dark',t:'range',label:'Oscurecer',min:0,max:0.9,step:0.05,show:b=>b.type!=='none'},
  {k:'vignette',t:'range',label:'Viñeta',min:0,max:0.9,step:0.05,show:b=>b.type!=='none'}];
const SC_RESN = [['2560','2560 × 1440'],['1920','1920 × 1080'],['v1080','Vertical 1080 × 1920'],['v1440','Vertical 1440 × 2560'],['custom','Personalizado']];
const GUIDE_COLS = {webcam:'#00D1FF',chat:'#7CFF6B',juego:'#FFB020',otra:'#FF5FD2'};
const GUIDE_NAMES = {webcam:'Webcam',chat:'Chat',juego:'Juego',otra:'Donaciones'};

// ---------- escenas nuevas y guías de serie ----------
function seDefGuides(W,H){ const s=Math.min(W,H)/1440, m=30*s;
  if(W>=H){ const w=Math.round(W*0.25), h=Math.round(w*9/16), x=W-m-w; return [{id:seUid('G'),name:'Webcam',kind:'webcam',x,y:m,w,h,color:GUIDE_COLS.webcam,aspect:'16:9'},
    {id:seUid('G'),name:'Chat',kind:'chat',x,y:m+h+20*s,w,h:Math.max(60,H-(m+h+20*s)-m),color:GUIDE_COLS.chat,aspect:'free'}]; }
  const w=W-2*m, h=Math.round(w*9/16); return [{id:seUid('G'),name:'Webcam',kind:'webcam',x:m,y:m,w,h,color:GUIDE_COLS.webcam,aspect:'16:9'},
    {id:seUid('G'),name:'Chat',kind:'chat',x:m,y:Math.round(H*0.62),w,h:Math.round(H*0.38-m),color:GUIDE_COLS.chat,aspect:'free'}]; }
function seMyLayout(){ try{ return JSON.parse(localStorage.getItem(SCLK)||'{}')||{}; }catch(e){ return {}; } }
function seGuidesFor(W,H){ const L=seMyLayout()[W>=H?'h':'v']; if(L&&L.guides&&L.guides.length){ const sx=W/L.W, sy=H/L.H;
    return L.guides.map(g=>Object.assign({},g,{id:seUid('G'),x:g.x*sx,y:g.y*sy,w:g.w*sx,h:g.h*sy})); } return seDefGuides(W,H); }
function seNewScene(name,res){ const [W,H]=SC_RES[res||'2560']||[2560,1440];
  return {id:seUid('S'),name:name||'Escena nueva',W,H,res:res||'2560',tema:'manada',dyn:false,dur:15,loopL:12,bg:{type:'none',speed:1,intensity:1,blur:0,dark:0,c1:'#6B3FA0',c2:'#120A24',color:'#120A24',angle:135},layers:[],guides:seGuidesFor(W,H),v:null}; }
function seCur(){ let S=scStore.scenes[scStore.cur]; if(!S){ const ids=Object.keys(scStore.scenes); if(ids.length) S=scStore.scenes[scStore.cur=ids[0]]; else { S=seNewScene('Mi primera escena'); scStore.scenes[S.id]=S; scStore.cur=S.id; seSave(); } } return S; }

// ---------- cajas (horizontal o la versión vertical) ----------
const seDims=()=>scDims(SC.S,{vert:SC.edV});
const seGuides=()=>SC.edV&&SC.S.v?(SC.S.v.guides=SC.S.v.guides||[]):(SC.S.guides=SC.S.guides||[]);
function seBox(L){ if(!SC.edV) return L.box; if(!L.vbox){ const S=SC.S, s=S.v.W/S.W, b=L.box; L.vbox={w:b.w*s,h:b.h*s,x:(b.x+b.w/2)*s-b.w*s/2,y:(b.y+b.h/2)/S.H*S.v.H-b.h*s/2,rot:b.rot||0}; } return L.vbox; }
const seSelL=()=>SC.sel&&SC.sel.kind==='layer'?SC.S.layers.find(L=>L.id===SC.sel.id):null;
const seSelG=()=>SC.sel&&SC.sel.kind==='guide'?seGuides().find(g=>g.id===SC.sel.id):null;
const seSelItem=()=>seSelL()||seSelG();
const seBoxOf=it=>it&&(it.type?seBox(it):it);   // las guías son su propia caja

// ---------- cfg de cada capa (lista para dibujar) ----------
function seResolveC(L,c0){ c0=c0||L.c||{}; let c;
  if(c0.kind==='sub'){ c=Object.assign({},DEF,platDefaults(PLAT[c0.plat]?c0.plat:'yt'),c0,{kind:'sub'}); if(!THEMES[c.tema]) c.tema='none'; c._photo=photo; c._photoShape=photoShapeNow(); }
  else { const el=ELEMENTS[c0.kind]||ELEMENTS.qr; c=kitResolve(Object.assign({kind:c0.kind},KIT_COMMON,cloneJ(el.defaults||{}),c0)); c._photo=photo; c._live=true; if(c0.kind==='sc_alertas') c._A=alA(); }
  if(SC.S&&SC.S.dyn&&typeof holidayFor==='function'){ const h=holidayFor(cal,new Date()); if(h&&c.kind!=='sc_alertas') c=applyHoliday(c,h); }
  return scPrepC(L,c); }
const seListCache={};
async function seLoadLayer(L){ if(L.type==='el'){ const c=L._c; if(c){ await kitLoadImgs(c); ensureFont([c.font]); }
    const ln=L.beh&&L.beh.list; if(ln&&['every','loop'].includes(L.beh.mode)){ const rows=((lists()[ln]||{}).rows||[]).filter(r=>r.on); const key=ln+'|'+rows.map(r=>r.id).join(',');
      if(!seListCache[key]){ const items=[]; for(const r of rows){ try{ const j=await jobFrom(r.snap); items.push(scPrepC(L,j.cfg)); }catch(e){} } seListCache[key]=items; }
      L._items=seListCache[key]; } else L._items=null; }
  if(L.type==='image'){ const k2=(L.p||{}).img; if(k2) animLoad(k2,assetGet(k2),2560); if(k2&&!ASSET_IMGS[k2]){ const im=await loadImg(assetGet(k2)); if(im) ASSET_IMGS[k2]=im; } L._img=k2?ASSET_IMGS[k2]||null:null; }
  if(L.type==='text') ensureFont([(L.p||{}).font||'Rajdhani']); }
function sePrep(L,force){ if(L.type==='el'&&(force||!L._c||L._dirty)){ L._c=seResolveC(L); L._dirty=false; seLoadLayer(L).catch(()=>{}); }
  else if(L._dirty||force){ L._dirty=false; seLoadLayer(L).catch(()=>{}); }
  if(L.type==='el'&&!L.bx) seToBody(L); }
// v4.6.1: capas de antes (caja = toda la animación) → caja = el cuerpo del elemento, sin mover nada de lo que se ve
function seToBody(L){ if(L.bx||L.type!=='el'||!L._c||L.bgScreen||elOf(L._c).full) return; const S=SC.S;
  const conv=(b,vert)=>{ if(!b) return; const [RW,RH]=scRef(S,{vert}), F=scLayerBBox(L._c,RW,RH), B=scLayerBody(L._c,RW,RH), fw=F.x1-F.x0, fh=F.y1-F.y0, s=Math.min(b.w/fw,b.h/fh);
    const ox=((B.x0+B.x1)-(F.x0+F.x1))/2*s, oy=((B.y0+B.y1)-(F.y0+F.y1))/2*s, r=(+b.rot||0)*Math.PI/180, cx=b.x+b.w/2+ox*Math.cos(r)-oy*Math.sin(r), cy=b.y+b.h/2+ox*Math.sin(r)+oy*Math.cos(r);
    b.w=(B.x1-B.x0)*s; b.h=(B.y1-B.y0)*s; b.x=cx-b.w/2; b.y=cy-b.h/2; };
  conv(L.box,false); if(S.v) conv(L.vbox,true); L.bx='body'; SC.bodySave=true; }
async function seLoadBg(S){ const b=S.bg||{}; if(b.type==='image'&&b.img&&!ASSET_IMGS[b.img]){ const im=await loadImg(assetGet(b.img)); if(im) ASSET_IMGS[b.img]=im; }
  if(b.type==='tunnel'&&b.img_tn&&!ASSET_IMGS[b.img_tn]){ const im=await loadImg(assetGet(b.img_tn)); if(im) ASSET_IMGS[b.img_tn]=im; }   // v4.6: tu PNG del túnel
  if(b.type==='video'&&b.video&&!SC_VIDEOS[b.video]){
    const v=document.createElement('video'); v.muted=true; v.loop=true; v.playsInline=true;
    v.src=assetGet(b.video); SC_VIDEOS[b.video]=v;
  }
  if(curTab==='escenas'&&S===SC.S) sePlayBg();
}
let seBgPlaying = null;
function sePauseBg(){ seBgPlaying?.pause(); seBgPlaying=null; }
function sePlayBg(){
  const bg=SC.S?.bg;
  const video=bg?.type==='video' ? SC_VIDEOS[bg.video] : null;
  if (video !== seBgPlaying) sePauseBg();
  if (video && video.paused){ seBgPlaying=video; video.play().catch(()=>{}); }
}

// ---------- deshacer / rehacer ----------
const SC_HISTORY_BYTES=2*1024*1024;
function sePushHistory(stack){
  stack.push(seJSON(SC.S));
  let bytes=stack.reduce((total,entry)=>total+entry.length*2,0);
  while(stack.length>80||bytes>SC_HISTORY_BYTES) bytes-=stack.shift().length*2;
}
function seMark(key){ const now=performance.now(); if(key&&key===SC.uKey&&now-SC.uAt<900){ SC.uAt=now; return; }
  sePushHistory(SC.undo); SC.redo=[]; SC.uKey=key||''; SC.uAt=now; }
function seRestore(json){ const S=JSON.parse(json); scStore.scenes[S.id]=S; scStore.cur=S.id; SC.S=S; S.layers.forEach(L=>L._dirty=true); if(SC.sel&&!seSelItem()) SC.sel=null; seSave(); seAll(); }
function seUndo(){ if(!SC.undo.length) return; sePushHistory(SC.redo); seRestore(SC.undo.pop()); SC.uKey=''; }
function seRedo(){ if(!SC.redo.length) return; sePushHistory(SC.undo); seRestore(SC.redo.pop()); SC.uKey=''; }
function seHistoryRefs(used){ for(const entry of [...SC.undo,...SC.redo]) seSceneRefs(JSON.parse(entry),used); }
function seChanged(L){ if(L) L._dirty=true; seSave(); }

// ---------- añadir capas ----------
function seCenterBox(w,h){ const [W,H]=seDims(), s=Math.min(1,W*0.85/w,H*0.85/h); w*=s; h*=s; return {x:(W-w)/2,y:(H-h)/2,w,h,rot:0}; }
function seAdd(what){ const S=SC.S, [W,H]=seDims(), u=Math.min(W,H)/1440; seMark(); let L;
  const [ty,arg]=what.split(':');
  if(ty==='text') L={type:'text',name:'Título',p:Object.assign({},SC_TEXT_DEF,{text:'TU TEXTO AQUÍ',outline:true,glow:true,gc:'#7B5EF8'}),box:seCenterBox(1100*u,260*u)};
  else if(ty==='image') L={type:'image',name:'Imagen',p:{img:'',shape:'orig'},box:seCenterBox(600*u,600*u)};
  else if(ty==='shape'){ const sh=arg==='glass'?'rounded':arg, p=Object.assign({},SC_SHAPE_DEF,{shape:sh},arg==='glass'?{fill:'glass',blur:16,stroke:false}:{},arg==='frame'?{colorMode:'tema',glow:true,radius:4,sw:5}:{},arg==='divider'?{colorMode:'tema',thick:6}:{});
    const dims={rect:[900,500],rounded:[900,500],circle:[500,500],line:[1100,60],frame:[1000,620],divider:[1100,80]}[sh]||[800,450];
    L={type:'shape',name:{rect:'Rectángulo',rounded:'Rectángulo redondeado',circle:'Círculo',line:'Línea',frame:'Marco',divider:'Divisor'}[sh]+(arg==='glass'?' (cristal)':''),p,box:seCenterBox(dims[0]*u,dims[1]*u)}; }
  else { const kind=arg, el=ELEMENTS[kind]; if(!el) return; const c={kind}; if(kind==='sub') Object.assign(c,{plat:'yt',name:profile.name||'Choky'});
    if(kind!=='sub'&&S.tema&&S.tema!=='none') c.tema=S.tema;
    L={type:'el',name:el.label,c,beh:{mode:SC_DEFMODE[kind]||'fixed',every:10,first:5},anim:{in:'none',out:'none',d:0.45},snd:true};
    if(el.full) L.idle=false;   // una pantalla entera como capa: sin respiración ni brillo encima
    L.id=seUid(); const rc=seResolveC(L), [RW,RH]=scRef(S,{vert:SC.edV}), b=el.full?null:scLayerBody(rc,RW,RH), s=W/RW; L.box=el.full?seCenterBox(W*0.5,H*0.5):seCenterBox((b.x1-b.x0)*s,(b.y1-b.y0)*s); if(!el.full) L.bx='body'; }
  L.id=L.id||seUid(); L.vis=true; L.lock=false; L.op=1; L.beh=L.beh||{mode:'fixed',every:10,first:5}; L.anim=L.anim||{in:'fade',out:'fade',d:0.45}; if(L.snd===undefined) L.snd=true;
  if(SC.edV){ L.vbox=L.box; const s=S.W/S.v.W; L.box={x:S.W/2-L.box.w*s/2,y:S.H/2-L.box.h*s/2,w:L.box.w*s,h:L.box.h*s,rot:0}; }
  S.layers.push(L); L._dirty=true; SC.sel={kind:'layer',id:L.id}; seChanged(L); seAll(); return L; }
function seAddGuide(kind){ const [W,H]=seDims(), s=Math.min(W,H)/1440; seMark(); const w=kind==='webcam'?Math.round(W*0.25):Math.round(W*0.22), h=kind==='webcam'?Math.round(w*9/16):Math.round(H*0.3);
  const g={id:seUid('G'),name:GUIDE_NAMES[kind]||'Guía',kind,x:(W-w)/2,y:(H-h)/2,w,h,color:GUIDE_COLS[kind]||'#00D1FF',aspect:kind==='webcam'?'16:9':'free'};
  seGuides().push(g); SC.sel={kind:'guide',id:g.id}; seSave(); seAll(); }

// ---------- lienzo del editor: tamaño, dibujo y selección ----------
const scCv=$('scCv'), scX=scCv.getContext('2d');
function seFitStage(){ const st=$('scStage'), [W,H]=seDims(), avail=st.parentElement.clientWidth||1000, maxH=(typeof layScAvail==='function'&&layScAvail())||Math.max(260,innerHeight*0.7);
  let w=avail, h=w*H/W; if(h>maxH){ h=maxH; w=h*W/H; } st.style.width=Math.round(w)+'px'; st.style.height=Math.round(h)+'px';
  const dpr=Math.min(2,devicePixelRatio||1); scCv.width=Math.round(w*dpr); scCv.height=Math.round(h*dpr); SC.view.dpr=dpr; }
addEventListener('resize',()=>{ if(curTab==='escenas') seFitStage(); });
function seView(){ const [W,H]=seDims(), k=Math.min(scCv.width/W,scCv.height/H); SC.view.k=k; SC.view.ox=(scCv.width-W*k)/2; SC.view.oy=(scCv.height-H*k)/2; return SC.view; }
const seToScene=e=>{ const r=scCv.getBoundingClientRect(), v=SC.view, px=(e.clientX-r.left)*scCv.width/r.width, py=(e.clientY-r.top)*scCv.height/r.height; return {x:(px-v.ox)/v.k,y:(py-v.oy)/v.k,px,py}; };
const seCorners=b=>{ const r=(+b.rot||0)*Math.PI/180, cx=b.x+b.w/2, cy=b.y+b.h/2, co=Math.cos(r), si=Math.sin(r);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>{ const dx=a*b.w/2, dy=c*b.h/2; return [cx+dx*co-dy*si, cy+dx*si+dy*co]; }); };
function seInBox(p,b){ const r=-(+b.rot||0)*Math.PI/180, cx=b.x+b.w/2, cy=b.y+b.h/2, dx=p.x-cx, dy=p.y-cy, lx=dx*Math.cos(r)-dy*Math.sin(r), ly=dx*Math.sin(r)+dy*Math.cos(r); return Math.abs(lx)<=b.w/2&&Math.abs(ly)<=b.h/2; }
function seRotHandle(b){ const r=(+b.rot||0)*Math.PI/180, cx=b.x+b.w/2, cy=b.y+b.h/2, d=b.h/2+28/SC.view.k*SC.view.dpr; return [cx+Math.sin(r)*d, cy-Math.cos(r)*d]; }
function seDrawOverlay(x){ const v=SC.view, it=seSelItem(); x.save(); x.setTransform(1,0,0,1,0,0);
  SC.lines.forEach(l=>{ x.strokeStyle='#FF2EA6'; x.lineWidth=1.5*v.dpr; x.setLineDash([6*v.dpr,4*v.dpr]); x.beginPath(); if(l.x!==undefined){ const X=v.ox+l.x*v.k; x.moveTo(X,0); x.lineTo(X,scCv.height); } else { const Y=v.oy+l.y*v.k; x.moveTo(0,Y); x.lineTo(scCv.width,Y); } x.stroke(); }); x.setLineDash([]);
  if(it&&it.type==='el'&&it.bx==='body'&&it._c){ const b=seBoxOf(it), dr=seDR(it,b), r=(+b.rot||0)*Math.PI/180, co=Math.cos(r), si=Math.sin(r), cx=b.x+b.w/2, cy=b.y+b.h/2;   // v4.6.1: toda la animación, punteada y tenue
    x.save(); x.strokeStyle='rgba(255,255,255,.45)'; x.lineWidth=1*v.dpr; x.setLineDash([3*v.dpr,4*v.dpr]); x.beginPath();
    [[dr.x,dr.y],[dr.x+dr.w,dr.y],[dr.x+dr.w,dr.y+dr.h],[dr.x,dr.y+dr.h]].forEach(([a,c],i)=>{ const X=v.ox+(cx+a*co-c*si)*v.k, Y=v.oy+(cy+a*si+c*co)*v.k; i?x.lineTo(X,Y):x.moveTo(X,Y); });
    x.closePath(); x.stroke(); x.restore(); }
  if(it){ const b=seBoxOf(it), cs=seCorners(b).map(([a,c])=>[v.ox+a*v.k,v.oy+c*v.k]), lk=it.lock;
    x.strokeStyle=lk?'#FFB020':'#7B5EF8'; x.lineWidth=2*v.dpr; x.beginPath(); cs.forEach(([a,c],i)=>i?x.lineTo(a,c):x.moveTo(a,c)); x.closePath(); x.stroke();
    if(!lk){ const hs=6*v.dpr; cs.forEach(([a,c])=>{ x.fillStyle='#FFFFFF'; x.fillRect(a-hs,c-hs,2*hs,2*hs); x.strokeStyle='#7B5EF8'; x.strokeRect(a-hs,c-hs,2*hs,2*hs); });
      const [rx,ry]=seRotHandle(b), RX=v.ox+rx*v.k, RY=v.oy+ry*v.k, top=[(cs[0][0]+cs[1][0])/2,(cs[0][1]+cs[1][1])/2];
      x.beginPath(); x.moveTo(top[0],top[1]); x.lineTo(RX,RY); x.stroke(); x.beginPath(); x.arc(RX,RY,7*v.dpr,0,TAU); x.fillStyle='#7B5EF8'; x.fill(); x.strokeStyle='#FFFFFF'; x.stroke(); } }
  x.restore(); }
// La referencia es un video DOM local, nunca una capa, textura o recurso de la escena.
const sceneCamera=(()=>{
  const button=$('scCameraToggle'),video=$('scCameraPreview'),status=$('scCameraStatus');
  let generation=0,stream=null,pending=false,scene,guide,box='';
  const release=s=>s?.getTracks().forEach(track=>track.stop());
  function stop(message='Cámara apagada. Solo se usa como referencia.'){
    generation++;
    pending=false;
    video.hidden=true;
    video.srcObject=null;
    release(stream);
    stream=null;
    scene=guide=null;
    button.textContent='Activar cámara de referencia';
    button.setAttribute('aria-pressed','false');
    status.textContent=message;
  }
  function update(){
    if(!stream&&!pending) return;
    if(!SC.guides||scene!==SC.S||!seGuides().includes(guide)||document.hidden||curTab!=='escenas'){
      stop();
      return;
    }
    const {k,ox,oy}=SC.view;
    const {x,y,w,h,rot}=guide;
    const next=[x,y,w,h,rot,k,ox,oy,scCv.width,scCv.height].join(',');
    if(next===box) return;
    box=next;
    Object.assign(video.style,{left:100*(ox+x*k)/scCv.width+'%',top:100*(oy+y*k)/scCv.height+'%',
      width:100*w*k/scCv.width+'%',height:100*h*k/scCv.height+'%',transform:'rotate('+(+rot||0)+'deg)'});
  }
  if(!navigator.mediaDevices?.getUserMedia){
    button.disabled=true;
    status.textContent='La cámara no está disponible en este entorno.';
  }
  button.onclick=async()=>{
    if(pending||stream){stop();return;}
    if(!SC.S||curTab!=='escenas'||document.hidden) return;
    guide=seSelG()?.kind==='webcam'?seSelG():seGuides().find(g=>g.kind==='webcam');
    if(!guide||!SC.guides){status.textContent='Activa Guías y añade una guía Webcam.';return;}
    scene=SC.S;
    pending=true;
    const id=++generation;
    button.textContent='Cancelar cámara';
    status.textContent='Esperando permiso para la cámara…';
    try{
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:360},frameRate:{ideal:15,max:24}}});
      if(id!==generation){release(media);return;}
      stream=media;
      for(const track of stream.getVideoTracks()) track.onended=()=>{if(id===generation)stop();};
      video.srcObject=media;
      await video.play();
      if(id!==generation) return;
      pending=false;
      update();
      if(!stream) return;
      video.hidden=false;
      button.textContent='Apagar cámara';
      button.setAttribute('aria-pressed','true');
      status.textContent='Cámara activa en la guía. Sin audio ni exportación.';
    }catch{ if(id===generation) stop('No se pudo abrir la cámara. Comprueba el permiso y si está ocupada.'); }
  };
  addTabLife('escenas',{onHide:()=>stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||pending))stop();});
  window.addEventListener('pagehide',()=>stop());
  return {update};
})();
function seFrame(now){ if(!SC.S) return; const t=SC.tFix!==null?SC.tFix:(now-SC.t0)/1000, v=seView(); let err='';   /* v4.10: momento fijo de la escena */
  const o={alpha:true,editor:true,vert:SC.edV,allVisible:!SC.live,now:new Date(),guides:SC.guides,onErr:m=>{ err=err||m; },freeze:seFreezeMap(t),simLive:SC.simLive,lowres:!!SC.drag};
  SC.S.layers.forEach(L=>{ try{ sePrep(L); }catch(e){ err=err||(L.name+': '+e.message); } });
  if(SC.bodySave){ SC.bodySave=false; seSave(); seBoxFields(); }
  try{ withSceneTime(()=>sceneDraw(scX,scCv.width,scCv.height,SC.S,t,o)); }catch(e){ err=err||e.message; }
  if(SC.snd&&getAC().state==='running'){ try{ sceneCues(SC.S,SC.lastT,t,o).forEach(q=>{ const b=bufFor(q.c,{},q.e), vol=+q.c['v_'+q.e]; if(b&&vol>0) playNow(b,vol); }); }catch(e){} }
  sceneCamera.update();
  SC.lastT=t; seDrawOverlay(scX); if(SC.worst) seDrawWorst(scX);
  if(err){ scX.save(); scX.setTransform(1,0,0,1,0,0); scX.fillStyle='rgba(20,16,30,.85)'; scX.fillRect(0,scCv.height-34*v.dpr,scCv.width,34*v.dpr); scX.fillStyle='#ffb4b4';
    scX.font=`600 ${13*v.dpr}px Inter, sans-serif`; scX.textBaseline='middle'; scX.fillText('Aviso: '+err.slice(0,140),10*v.dpr,scCv.height-17*v.dpr); scX.restore(); }
  if(err!==SC.err){ SC.err=err; say('scErr',err?'Aviso de la vista previa: '+err:''); }
  $('scTime').textContent=t.toFixed(1)+' s'; }
function withSceneTime(run){
  const previous=streamPreviewNow;
  streamPreviewNow=sceneTimers.now;
  try{ return run(); }finally{ streamPreviewNow=previous; }
}
addTabLife('escenas', lifeFrame(()=>{
  if (busy) return;
  try{ seFrame(sceneTimers.now()); }
  catch(e){ say('scErr','Aviso de la vista previa: '+e.message); }
}));
addTabLife('escenas', { onHide:sePauseBg, onShow:sePlayBg });

// ---------- mouse: mover, cambiar tamaño, girar, imán ----------
function seHit(p){ const v=SC.view, it=seSelItem();
  if(it&&!it.lock){ const b=seBoxOf(it), [rx,ry]=seRotHandle(b), tol=10*v.dpr/v.k; if(Math.hypot(p.x-rx,p.y-ry)<tol*1.3&&it.type) return {it,mode:'rot'};
    const ci=seCorners(b).findIndex(([a,c])=>Math.abs(p.x-a)<tol&&Math.abs(p.y-c)<tol); if(ci>=0) return {it,mode:'size',ci}; }
  if(SC.guides){ const gs=seGuides(); for(let i=gs.length-1;i>=0;i--){ if(gs[i].vis!==false&&seInBox(p,gs[i])) return {it:gs[i],mode:'move',guide:true}; } }
  for(let i=SC.S.layers.length-1;i>=0;i--){ const L=SC.S.layers[i]; if(L.vis!==false&&seInBox(p,seBox(L))) return {it:L,mode:'move'}; }
  return null; }
function seSnapMove(b,self){ SC.lines=[]; if(!SC.snap) return; const [W,H]=seDims(), thr=8*SC.view.dpr/SC.view.k, xs=[0,W/2,W], ys=[0,H/2,H];
  SC.S.layers.forEach(L=>{ if(L===self||L.vis===false) return; const o=seBox(L); xs.push(o.x,o.x+o.w/2,o.x+o.w); ys.push(o.y,o.y+o.h/2,o.y+o.h); });
  seGuides().forEach(g=>{ if(g===self) return; xs.push(g.x,g.x+g.w/2,g.x+g.w); ys.push(g.y,g.y+g.h/2,g.y+g.h); });
  let best=null; [b.x,b.x+b.w/2,b.x+b.w].forEach((v,i)=>xs.forEach(tx=>{ const d=tx-v; if(Math.abs(d)<thr&&(!best||Math.abs(d)<Math.abs(best.d))) best={d,tx}; })); if(best){ b.x+=best.d; SC.lines.push({x:best.tx}); }
  best=null; [b.y,b.y+b.h/2,b.y+b.h].forEach((v,i)=>ys.forEach(ty=>{ const d=ty-v; if(Math.abs(d)<thr&&(!best||Math.abs(d)<Math.abs(best.d))) best={d,ty}; })); if(best){ b.y+=best.d; SC.lines.push({y:best.ty}); } }
// v4.6.1: las capas son LIBRES (como en OBS/Premiere): pueden salir del borde y lo que queda fuera se corta.
// Con «Permitir que salga del borde» apagado, la capa entera (toda su animación) se queda dentro del lienzo. Las guías, siempre dentro.
const seDR=(L,b)=>scLayerDR(SC.S,L,{vert:SC.edV},b);
function seClampBox(b,it){ const [W,H]=seDims();
  if(it&&it.type&&it.free!==false){ const cx=clamp(b.x+b.w/2,-W,2*W), cy=clamp(b.y+b.h/2,-H,2*H); b.x=cx-b.w/2; b.y=cy-b.h/2; return; }
  const dr=it&&it.type?seDR(it,b):{x:-b.w/2,y:-b.h/2,w:b.w,h:b.h}, r=(+b.rot||0)*Math.PI/180, co=Math.cos(r), si=Math.sin(r);
  let ex0=1e9,ex1=-1e9,ey0=1e9,ey1=-1e9; [[dr.x,dr.y],[dr.x+dr.w,dr.y],[dr.x,dr.y+dr.h],[dr.x+dr.w,dr.y+dr.h]].forEach(([a,c])=>{ const X=a*co-c*si, Y=a*si+c*co; ex0=Math.min(ex0,X); ex1=Math.max(ex1,X); ey0=Math.min(ey0,Y); ey1=Math.max(ey1,Y); });
  const s=Math.min(1,W/(ex1-ex0),H/(ey1-ey0)); if(s<1){ const cx=b.x+b.w/2, cy=b.y+b.h/2; b.w*=s; b.h*=s; b.x=cx-b.w/2; b.y=cy-b.h/2; ex0*=s; ex1*=s; ey0*=s; ey1*=s; }
  const cx=clamp(b.x+b.w/2,-ex0,W-ex1), cy=clamp(b.y+b.h/2,-ey0,H-ey1); b.x=cx-b.w/2; b.y=cy-b.h/2; }
const ASPECT_R = {'16:9':16/9,'4:3':4/3,'1:1':1,'9:16':9/16};
scCv.addEventListener('pointerdown',e=>{ if(!SC.S) return; scCv.focus(); const p=seToScene(e), h=seHit(p);
  if(h&&e.shiftKey&&h.it.type){ if(!SC.multi.size&&SC.sel&&SC.sel.kind==='layer') SC.multi.add(SC.sel.id); if(SC.multi.has(h.it.id)) SC.multi.delete(h.it.id); else SC.multi.add(h.it.id); SC.sel={kind:'layer',id:h.it.id}; seAll(); return; }   /* v4.10: varias capas */
  if(h&&h.it.type&&!SC.multi.has(h.it.id)){ SC.multi.clear(); if(h.it.group) SC.S.layers.filter(L=>L.group===h.it.group).forEach(L=>SC.multi.add(L.id)); }
  if(!h){ SC.sel=null; SC.multi.clear(); seAll(); if((SC.S.bg||{}).type==='tunnel'){ seMark('tn'); SC.drag={mode:'tn'}; seTnDrag(p); scCv.setPointerCapture(e.pointerId); } return; }   // v4.6: mover el centro del túnel
  SC.sel={kind:h.it.type?'layer':'guide',id:h.it.id}; if(h.it.lock){ seAll(); return; }
  const b=seBoxOf(h.it); seMark('drag'); SC.uKey='';
  SC.drag={mode:h.mode,it:h.it,ci:h.ci,p0:p,b0:Object.assign({},b),anchor:h.mode==='size'?seCorners(b)[(h.ci+2)%4]:null,group:h.mode==='move'&&SC.multi.size>1&&SC.multi.has(h.it.id)?SC.S.layers.filter(L=>SC.multi.has(L.id)&&L!==h.it&&!L.lock).map(L=>[seBox(L),Object.assign({},seBox(L))]):null};
  scCv.setPointerCapture(e.pointerId); seAll(); });
scCv.addEventListener('pointermove',e=>{ const p=seToScene(e), d=SC.drag; if(d&&d.mode==='tn'){ seTnDrag(p); return; }
  if(!d){ const h=seHit(p); scCv.style.cursor=h?(h.mode==='rot'?'grab':h.mode==='size'?'nwse-resize':h.it.lock?'not-allowed':'move'):((SC.S&&(SC.S.bg||{}).type==='tunnel')?'crosshair':'default'); return; }
  const b=seBoxOf(d.it), b0=d.b0;
  if(d.mode==='move'){ b.x=b0.x+p.x-d.p0.x; b.y=b0.y+p.y-d.p0.y; seSnapMove(b,d.it); seClampBox(b,d.it); if(d.group) d.group.forEach(([bb,bo])=>{ bb.x=bo.x+(b.x-b0.x); bb.y=bo.y+(b.y-b0.y); }); }
  else if(d.mode==='rot'){ const cx=b0.x+b0.w/2, cy=b0.y+b0.h/2; let a=Math.atan2(p.x-cx,-(p.y-cy))*180/Math.PI; if(e.shiftKey) a=Math.round(a/15)*15; else if(Math.abs(a)<3) a=0; b.rot=Math.round(a*10)/10; seClampBox(b,d.it); }
  else if(d.mode==='size'){ const r=(+b0.rot||0)*Math.PI/180, [ax,ay]=d.anchor, dx=p.x-ax, dy=p.y-ay, lx=dx*Math.cos(-r)-dy*Math.sin(-r), ly=dx*Math.sin(-r)+dy*Math.cos(-r);
    const sx=[-1,1,1,-1][d.ci], sy=[-1,-1,1,1][d.ci]; let w=Math.max(16,lx*sx), h=Math.max(16,ly*sy);
    const ar=d.it.type?null:ASPECT_R[d.it.aspect]; if(ar){ h=w/ar; } else if(e.shiftKey){ const s=Math.max(w/b0.w,h/b0.h); w=b0.w*s; h=b0.h*s; }
    const hx=sx*w/2, hy=sy*h/2, cx=ax+hx*Math.cos(r)-hy*Math.sin(r), cy=ay+hx*Math.sin(r)+hy*Math.cos(r); b.w=w; b.h=h; b.x=cx-w/2; b.y=cy-h/2; seClampBox(b,d.it); }
  seBoxFields(); });
function seTnDrag(p){ const [W,H]=seDims(), b=SC.S.bg; b.tn_cx=Math.round(clamp(p.x/W*100,-50,150)); b.tn_cy=Math.round(clamp(p.y/H*100,-50,150));
  ['tn_cx','tn_cy'].forEach(k=>{ const i=$('scBg').querySelector(`[data-sc="bg"][data-k="${k}"]`), r=$('scBg').querySelector(`[data-rv="bg.${k}"]`); if(i) i.value=b[k]; if(r) r.textContent=b[k]+' %'; }); }
const seEndDrag=()=>{ if(!SC.drag) return; SC.drag=null; SC.lines=[]; seSave(); seAll(); };
scCv.addEventListener('pointerup',seEndDrag); scCv.addEventListener('pointercancel',seEndDrag);
scCv.addEventListener('lostpointercapture',seEndDrag);
scCv.addEventListener('dblclick',e=>{
  if(!SC.S||busy) return;
  const hit=seHit(seToScene(e));
  if(hit?.it.type!=='text'||hit.it.lock||hit.mode!=='move') return;
  SC.sel={kind:'layer',id:hit.it.id};
  seAll();
  const field=document.querySelector('[data-page=escenas] [data-sc=p][data-k=text]');
  field?.focus(); field?.select();
});

// ---------- teclado ----------
addEventListener('keydown',e=>{ if(curTab!=='escenas'||!SC.S||!$('modal').hidden) return; if(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]')) return;
  const ctrl=e.ctrlKey||e.metaKey, k=e.key.toLowerCase(), it=seSelItem();
  if(ctrl&&k==='z'&&!e.shiftKey){ e.preventDefault(); seUndo(); return; } if(ctrl&&(k==='y'||(k==='z'&&e.shiftKey))){ e.preventDefault(); seRedo(); return; }
  if(ctrl&&k==='c'&&it&&it.type){ SC.clip=seJSON(it); say('scSt','Capa copiada.'); return; }
  if(ctrl&&k==='v'&&SC.clip){ e.preventDefault(); sePaste(SC.clip); return; }
  if(ctrl&&k==='d'&&it&&it.type){ e.preventDefault(); sePaste(seJSON(it)); return; }
  if(!it) return; if((e.key==='Delete'||e.key==='Backspace')&&!it.lock){ e.preventDefault(); seDelSel(); return; }
  if(e.key==='Escape'){ SC.sel=null; seAll(); return; }
  const st=e.shiftKey?10:1, mv={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
  if(mv&&!it.lock){ e.preventDefault(); seMark('nudge'+it.id); const b=seBoxOf(it); b.x+=mv[0]; b.y+=mv[1]; seClampBox(b,it); seSave(); seBoxFields(); } });
function sePaste(json){ const L=JSON.parse(json); seMark(); L.id=seUid(); L.name=(L.name||'Capa')+' (copia)'; [L.box,L.vbox].forEach(b=>{ if(b){ b.x+=30; b.y+=30; seClampBox(b,L); } });
  SC.S.layers.push(L); L._dirty=true; SC.sel={kind:'layer',id:L.id}; seSave(); seAll(); }
function seDelSel(){ const L=seSelL(), g=seSelG(); seMark(); if(L) SC.S.layers=SC.S.layers.filter(x=>x!==L); if(g){ const gs=seGuides(); gs.splice(gs.indexOf(g),1); } SC.sel=null; seSave(); seAll(); }

// ---------- formularios ----------
const seOpts=f=>typeof f.opts==='function'?f.opts():f.opts;
function seThemeSel(v,empty){ return (empty?`<option value="" ${!v?'selected':''}>${esc(empty)}</option>`:'')+`<option value="none" ${v==='none'?'selected':''}>Ninguno</option>`+
  THEME_GROUPS.map(([g,l])=>`<optgroup label="${esc(l)}">${Object.keys(THEMES).filter(t2=>THEMES[t2].group===g).map(t2=>`<option value="${esc(t2)}" ${v===t2?'selected':''}>${esc(THEMES[t2].label)}</option>`).join('')}</optgroup>`).join(''); }
function seField(sc,f,o,L){ if(f.show&&!f.show(o,L)) return ''; const v=o[f.k], lab=esc(f.label||f.k), da=`data-sc="${sc}" data-k="${f.k}"`;
  if(f.t==='h') return `<h3>${lab}</h3>`;
  if(f.t==='check') return `<div class="checks"><label><input type="checkbox" ${da} ${v?'checked':''}>${lab}</label></div>`;
  if(f.t==='tcol'){ const A=tnColsOf(Object.assign({brand:(profile.colors||[])[1],brand2:(profile.colors||[])[0]},o,{tema:o.tema||SC.S.tema})).auto, eff=v||(f.i<0?A.base:A.cols[f.i]);   // v4.6: vacío = el del tema
    return `<div class="tcol"><label>${lab} <em class="hint">${v?'(elegido)':'(del tema)'}</em><input type="color" ${da} value="${esc(tnHex(eff))}"></label><button class="mini" data-clear="1" ${da} ${v?'':'disabled'} title="Volver al color del tema" aria-label="${lab}: volver al color del tema">↺</button></div>`; }
  if(f.t==='select') return `<label>${lab}<select ${da}>${seOpts(f).map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  if(f.t==='theme') return `<label>${lab}<select ${da}>${seThemeSel(v,f.empty)}</select></label>`;
  if(f.t==='area') return `<label>${lab}<textarea ${da} rows="${f.rows||3}">${esc(v)}</textarea></label>`;
  if(f.t==='range') return `<label>${lab}: <span data-rv="${sc}.${f.k}">${esc(v??'')}${esc(f.unit||'')}</span><input type="range" ${da} min="${f.min}" max="${f.max}" step="${f.step||1}" value="${esc(v??f.min)}"></label>`;
  if(f.t==='image') return `<div class="imgf"><span>${lab}</span>${v?`<img src="${esc(assetGet(v))}" alt="">`:'<em class="hint">ninguna</em>'}<button data-pick="img" data-sc="${sc}" data-k="${f.k}">Elegir imagen…</button>${v?`<button data-clear="1" ${da}>Quitar</button>`:''}</div>`;
  if(f.t==='video') return `<div class="imgf"><span>${lab}</span><em class="hint">${v?'elegido':'ninguno'}</em><button data-pick="vid" data-sc="${sc}" data-k="${f.k}">Elegir video…</button></div>`;
  if(f.t==='rows'){ const rows=Array.isArray(v)?v:[]; return `<div class="kitrows"><span class="hint">${lab}</span><div class="scroll"><table class="tbl"><thead><tr>${f.cols.map(cl=>`<th>${esc(cl.label)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-ri="${i}">${f.cols.map(cl=>`<td>${cl.t==='select'
      ?`<select data-sc="${sc}" data-rows="${f.k}" data-c="${cl.k}">${cl.opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(r[cl.k])?'selected':''}>${esc(b)}</option>`).join('')}</select>`
      :cl.t==='check'?`<input type="checkbox" data-sc="${sc}" data-rows="${f.k}" data-c="${cl.k}" ${r[cl.k]?'checked':''}>`
      :`<input type="${cl.t==='number'?'number':'text'}" data-sc="${sc}" data-rows="${f.k}" data-c="${cl.k}" value="${esc(r[cl.k]??'')}"${cl.maxLength?` maxlength="${cl.maxLength}"`:''}>`}</td>`).join('')}<td class="acts"><button data-rowdel="${f.k}" data-sc="${sc}" aria-label="Quitar fila">✕</button></td></tr>`).join('')}</tbody></table></div>
      ${rows.length<(f.max||8)?`<button data-rowadd="${f.k}" data-sc="${sc}">Añadir fila</button>`:''}</div>`; }
  return `<label>${lab}<input type="${f.t==='number'?'number':f.t==='color'?'color':'text'}" ${da} value="${esc(v??'')}" ${f.min!==undefined?`min="${f.min}"`:''} ${f.max!==undefined?`max="${f.max}"`:''} ${f.step?`step="${f.step}"`:''}${f.maxLength?` maxlength="${f.maxLength}"`:''}></label>`; }
const seForm=(sc,fields,o,L)=>fields.map(f=>seField(sc,f,o,L)+(f.hint?`<p class="hint">${esc(f.hint)}</p>`:'')).join('');
// objeto que edita cada formulario
function seTarget(sc){ const L=seSelL(), g=seSelG();
  if(sc==='S') return SC.S; if(sc==='bg') return SC.S.bg=SC.S.bg||{type:'none'}; if(sc==='g') return g; if(sc==='exp') return SC.exp;
  if(!L) return null; if(sc==='L') return L; if(sc==='box') return seBox(L); if(sc==='beh') return L.beh=L.beh||{}; if(sc==='anim') return L.anim=L.anim||{};
  if(sc==='crop') return L.crop=L.crop||{}; if(sc==='c') return L.c=L.c||{}; if(sc==='p') return L.p=L.p||{}; if(sc==='sh') return (L.p=L.p||{}); return null; }
const SE_NUM = new Set(['x','y','w','h','rot','op','every','first','start','dur','vdur','delay','gap','d','speed','intensity','blur','dark','vignette','angle','ls','lh','ow','gw','radius','thick','sw','zoom','ox','oy','borderW','loopL','W','H','weight']);

// ---------- paneles ----------
function seLayersHTML(){ const S=SC.S; return S.layers.slice().reverse().map(L=>{ const sel=SC.sel&&SC.sel.id===L.id, kd=L.type==='el'?(ELEMENTS[(L.c||{}).kind]||{label:''}).label:{text:'Texto',image:'Imagen',shape:'Forma'}[L.type];
  const id=esc(L.id), name=esc(L.name);
  return `<li draggable="true" data-id="${id}" aria-selected="${sel}" class="${L.vis===false?'off':''}"><span class="grab" aria-hidden="true">⠿</span>
    <button class="ic" data-lv="${id}" aria-label="${L.vis===false?'Mostrar':'Ocultar'} ${name}" title="Mostrar / ocultar">${L.vis===false?'◌':'👁'}</button>
    <button class="ic" data-ll="${id}" aria-label="${L.lock?'Desbloquear':'Bloquear'} ${name}" title="Bloquear">${L.lock?'🔒':'🔓'}</button>
    <button class="nm" data-ls="${id}" title="${name}">${name} <span class="kd">${esc(kd||'')}</span></button>
    <button class="ic" data-lr="${id}" aria-label="Renombrar ${name}" title="Renombrar">✎</button><button class="ic" data-ld="${id}" aria-label="Duplicar ${name}" title="Duplicar">⧉</button><button class="ic" data-lx="${id}" aria-label="Borrar ${name}" title="Borrar">✕</button></li>`; }).join('')
  || '<li><span class="hint">Todavía no hay capas. Añade una con el menú de arriba o crea la escena desde una plantilla.</span></li>'; }
function seGuidesHTML(){ return seGuides().map(g=>{ const id=esc(g.id), name=esc(g.name);
  return `<li data-gid="${id}" aria-selected="${!!(SC.sel&&SC.sel.id===g.id)}" class="${g.vis===false?'off':''}"><span class="sw" style="background:${esc(cssColor(g.color))};width:14px;height:14px;border-radius:4px"></span>
  <button class="ic" data-gv="${id}" aria-label="${g.vis===false?'Mostrar':'Ocultar'} ${name}">${g.vis===false?'◌':'👁'}</button><button class="nm" data-gs="${id}">${name}</button><button class="ic" data-gx="${id}" aria-label="Borrar ${name}">✕</button></li>`; }).join('')||'<li><span class="hint">Sin guías.</span></li>'; }
function sePresetOpts(L){ const kind=(L.c||{}).kind, el=ELEMENTS[kind]; if(!el) return [];
  if(kind==='sub'){ try{ return Object.keys(JSON.parse(localStorage.getItem('subBtnPresets')||'{}')||{}); }catch(e){ return []; } }
  try{ const p=JSON.parse(localStorage.getItem('chokyPresets_'+el.tab)||'{}')||{}; return Object.keys(p).filter(n=>p[n].kind===kind); }catch(e){ return []; } }
function seBoxFields(){ const L=seSelItem(); if(!L) return; const b=seBoxOf(L); ['x','y','w','h','rot'].forEach(k2=>{ const i=$('scProps').querySelector(`[data-sc="${L.type?'box':'g'}"][data-k="${k2}"]`); if(i&&document.activeElement!==i) i.value=Math.round((+b[k2]||0)*10)/10; }); }
function seProps(){ const L=seSelL(), g=seSelG(), P=$('scProps');
  if(g){ say('scPropT','Guía: '+g.name); P.innerHTML=seForm('g',[{k:'name',t:'text',label:'Nombre'},{k:'color',t:'color',label:'Color'},{k:'aspect',t:'select',label:'Proporción fija',opts:[['free','Libre'],['16:9','16:9'],['4:3','4:3'],['1:1','1:1'],['9:16','9:16']]}],g)+
      `<div class="four">${['x','y','w','h'].map(k2=>`<label>${{x:'X',y:'Y',w:'Ancho',h:'Alto'}[k2]}<input type="number" data-sc="g" data-k="${k2}" value="${Math.round(g[k2])}"></label>`).join('')}</div><p class="hint">Las guías solo se ven aquí: nunca salen en OBS, MOV, MP4 ni PNG.</p>`; return; }
  if(!L){ say('scPropT','Capa'); P.innerHTML='<p class="hint">Elige una capa en el lienzo o en la lista para cambiar sus ajustes. Sin nada elegido, abajo tienes la escena y su fondo.</p>'; return; }
  say('scPropT','Capa: '+L.name); const b=seBox(L), el=L.type==='el'?ELEMENTS[(L.c||{}).kind]:null;
  let h=seForm('L',[{k:'name',t:'text',label:'Nombre'},{k:'op',t:'range',label:'Opacidad',min:0,max:1,step:0.05}],Object.assign({op:1},L))+
    `<div class="four">${[['x','X'],['y','Y'],['w','Ancho'],['h','Alto']].map(([k2,l])=>`<label>${l}<input type="number" data-sc="box" data-k="${k2}" value="${Math.round(b[k2])}"></label>`).join('')}</div>
    <label>Giro (grados)<input type="number" data-sc="box" data-k="rot" step="1" value="${Math.round((+b.rot||0)*10)/10}"></label>
    <h3>Comportamiento</h3>`+seForm('beh',BEH_FIELDS,Object.assign({mode:'fixed',delay:0,gap:0.5,every:10,first:5,start:0,dur:5,vdur:6},L.beh),L)+
    (L.beh&&L.beh.mode==='events'?'<p class="hint">En OBS sale cuando llega un evento de Streamer.bot (alertas, !so…). En el editor verás ejemplos.</p>':'')+
    (L.beh&&L.beh.mode==='every'?'<p class="hint">Como las listas de OBS: aparece cada X minutos. En el .html, #test lo saca al momento.</p>':'')+
    seForm('anim',ANIM_FIELDS,Object.assign({in:'none',out:'none',d:0.45},L.anim))+
    seForm('L',[{k:'free',t:'check',label:'Permitir que salga del borde (lo de fuera se corta, como en OBS)'}],Object.assign({free:true},L))+
    `<details class="scCrop"${L.crop&&(L.crop.l||L.crop.r||L.crop.t||L.crop.b)?' open':''}><summary>Recortar</summary>`+seForm('crop',CROP_FIELDS,Object.assign({l:0,r:0,t:0,b:0},L.crop))+'<p class="hint">Corta la capa por cada lado (en % de su caja).</p></details>'+
    seForm('L',[{k:'idle',t:'check',label:'Movimiento en reposo (respira y brilla, nunca congelado)'}].concat(L.type==='el'?[{k:'snd',t:'check',label:'Sus sonidos'}]:[]),Object.assign({idle:true},L));
  if(L.type==='el'&&el){ const c=Object.assign({},(L.c||{}).kind==='sub'?DEF:KIT_COMMON,el.defaults||{},L.c), pre=sePresetOpts(L);
    h+=`<h3>${esc(el.label)}</h3>`+(el.hint?`<p class="hint">${esc(el.hint)}</p>`:'')+
      (pre.length?`<div class="btnrow"><label class="inl">Preset<select id="scPre">${pre.map(n=>`<option>${esc(n)}</option>`).join('')}</select></label><button id="scPreLoad">Cargar preset</button></div>`:'')+
      (c.kind==='sc_alertas'?'<p class="hint">Usa los textos, sonidos y tema de la pestaña Alertas.</p>':'')+
      seForm('c',c.kind==='sub'?SUB_FIELDS:((el.full&&c.kind!=='scene'?[{k:'scBgOnly',t:'check',label:'Solo el fondo animado (sin textos)'}]:[]).concat(el.fields||[])),c)+
      (c.kind==='sc_alertas'?'':seForm('c',[{k:'tema',t:'theme',label:'Tema'},{k:'card',t:'select',label:'Tarjeta',opts:[['dark','Oscura'],['light','Clara']]},{k:'font',t:'select',label:'Fuente',opts:KIT_FONTS.map(f=>[f,f])},
        {k:'fxSize',t:'range',label:'Tamaño de los efectos',min:0,max:100,step:5,unit:' %'},{k:'fxGlow',t:'range',label:'Intensidad del brillo/aura',min:0,max:150,step:5,unit:' %'}],c)); }
  if(L.type==='text') h+='<h3>Texto</h3>'+seForm('p',TEXT_FIELDS,Object.assign({},SC_TEXT_DEF,L.p));
  if(L.type==='shape') h+='<h3>Forma</h3>'+seForm('p',SHAPE_FIELDS,Object.assign({},SC_SHAPE_DEF,L.p));
  if(L.type==='image'){ const sh=Object.assign({},SHAPE_DEF,{shape:'orig'},(L.p||{}).sh||{}); h+='<h3>Imagen</h3>'+seForm('p',[IMG_FIELDS[0]],L.p||{})+seForm('sh',IMG_FIELDS.slice(1),sh); }
  P.innerHTML=h; }
function seScenePanel(){ const S=SC.S, res=SC_RES[S.res]?S.res:'custom';
  $('scScene').innerHTML=`<label>Nombre<input type="text" data-sc="S" data-k="name" value="${esc(S.name)}"></label>
    <label>Lienzo<select data-sc="S" data-k="res">${SC_RESN.map(([a,b])=>`<option value="${a}" ${a===res?'selected':''}>${b}</option>`).join('')}</select></label>
    ${res==='custom'?`<div class="two"><label>Ancho<input type="number" data-sc="S" data-k="W" value="${esc(S.W)}" min="64" max="7680" step="2"></label><label>Alto<input type="number" data-sc="S" data-k="H" value="${esc(S.H)}" min="64" max="7680" step="2"></label></div>`:''}
    <div class="checks"><label><input type="checkbox" id="scHasV" ${S.v?'checked':''}>También en vertical (otra colocación de las mismas capas)</label></div>
    ${S.v?`<label>Lienzo vertical<select id="scVres"><option value="v1080" ${S.v.W===1080?'selected':''}>1080 × 1920</option><option value="v1440" ${S.v.W===1440?'selected':''}>1440 × 2560</option></select></label><p class="hint">Cambia entre «Horizontal» y «Vertical» arriba del lienzo para colocar cada versión.</p>`:''}
    <label>Tema de la escena<select data-sc="S" data-k="tema">${seThemeSel(S.tema||'none')}</select></label>
    <button id="scApplyT">Aplicar tema a toda la escena</button>
    <div class="checks"><label><input type="checkbox" data-sc="S" data-k="dyn" ${S.dyn?'checked':''}>Activar calendario de festividades</label><button type="button" class="mini calendar-help" aria-label="Abrir el calendario de festividades" title="Administra las festividades activas en el calendario">?</button></div>
    <div class="two"><label>Línea de tiempo (s)<input type="number" data-sc="S" data-k="dur" value="${+S.dur||15}" min="1" max="3600" step="0.5"></label>
    <label>Duración del loop (s)<input type="number" data-sc="S" data-k="loopL" value="${+S.loopL||12}" min="2" max="120" step="0.5"></label></div>
    <p class="hint">La línea de tiempo es para videos de intro (capas «En línea de tiempo»). El loop es para videos que se repiten sin cortes en OBS o Premiere.</p>`; }
function seAll(){ if(!SC.S) return; const S=SC.S;
  $('scSel').innerHTML=Object.values(scStore.scenes).sort((a,b)=>a.name.localeCompare(b.name)).map(x=>`<option value="${esc(x.id)}" ${x.id===S.id?'selected':''}>${esc(x.name)} · ${esc(x.W)}×${esc(x.H)}${x.v?' + vertical':''}</option>`).join('');
  $('scOrH').setAttribute('aria-pressed',!SC.edV); $('scOrV').setAttribute('aria-pressed',SC.edV); $('scOrV').disabled=!S.v; $('scOrV').title=S.v?'':'Activa «También en vertical» en el panel Escena';
  $('scViewE').setAttribute('aria-pressed',!SC.live); $('scViewL').setAttribute('aria-pressed',SC.live);
  $('scUndo').disabled=!SC.undo.length; $('scRedo').disabled=!SC.redo.length;
  $('scLayers').innerHTML=seLayersHTML(); $('scGuideList').innerHTML=seGuidesHTML(); seProps(); seScenePanel();
  $('scBg').innerHTML=seForm('bg',BG_FIELDS,Object.assign({},TN_DEF,{type:'none',speed:1,intensity:1,blur:0,dark:0,vignette:(S.bg||{}).type==='theme'?0.45:0,gtype:'linear',fit:'cover'},S.bg));
  if(typeof seExpPanel==='function') seExpPanel(); seFitStage(); }

// ---------- cambios desde los formularios ----------
function seSet(sc,k,v){ const L=seSelL(), o=seTarget(sc); if(!o) return; seMark(sc+'.'+k+(L?L.id:''));
  if(sc==='sh'){ L.p.sh=Object.assign({},SHAPE_DEF,{shape:'orig'},L.p.sh||{},{[k]:v}); }
  else if(sc==='S'&&k==='res'){ if(v==='custom'){ S_resize(SC.S,SC.S.W,SC.S.H,'custom'); } else { const [W,H]=SC_RES[v]; S_resize(SC.S,W,H,v); } }
  else if(sc==='S'&&(k==='W'||k==='H')){ const W=k==='W'?Math.max(64,Math.round(v/2)*2):SC.S.W, H=k==='H'?Math.max(64,Math.round(v/2)*2):SC.S.H; S_resize(SC.S,W,H,'custom'); }
  else if(sc==='g'&&k==='aspect'){ o.aspect=v; const ar=ASPECT_R[v]; if(ar){ o.h=o.w/ar; seClampBox(o); } }
  else o[k]=v;
  if(sc==='box'||sc==='g'&&'xywh'.includes(k)) seClampBox(o,sc==='box'?L:null);
  if(L&&sc==='L'&&k==='free'&&v===false){ seClampBox(L.box,L); if(L.vbox){ const e0=SC.edV; SC.edV=true; seClampBox(L.vbox,L); SC.edV=e0; } }
  if(L&&['c','beh','L'].includes(sc)) L._dirty=true; if(L&&sc==='c'&&k==='tema'){ const T=THEMES[v]; if(T&&T.font&&KIT_FONTS.includes(T.font)) L.c.font=T.font; }
  if(sc==='S'&&k==='dyn') SC.S.layers.forEach(x=>x._dirty=true);
  if(sc==='bg'){ seLoadBg(SC.S).catch(()=>{}); if(['type','screen','texts'].includes(k)) seSyncBgScreen(); }
  if(sc==='c'&&k==='scBgOnly'&&L&&L.bgScreen){ SC.S.bg.texts=!v; }
  seSave(); }
// v4.3: fondo = una pantalla de la app → una capa «Fondo: …» abajo del todo, a pantalla completa y bloqueada (sus textos y tema se editan en ella)
function seSyncBgScreen(){ const S=SC.S, bg=S.bg||{}; let L=S.layers.find(x=>x.bgScreen);
  if(bg.type!=='screen'){ if(L){ S.layers=S.layers.filter(x=>x!==L); if(SC.sel&&SC.sel.id===L.id) SC.sel=null; } seAll(); return; }
  const kind=SC_SCREENS.includes(bg.screen)?bg.screen:(bg.screen='empezando'); if(bg.texts===undefined) bg.texts=true;
  if(L&&L.c.kind!==kind){ S.layers=S.layers.filter(x=>x!==L); L=null; }
  if(!L){ const el=ELEMENTS[kind], c={kind}; if(S.tema&&S.tema!=='none') c.tema=S.tema;
    L={id:seUid(),type:'el',name:'Fondo: '+el.label,c,bgScreen:true,vis:true,lock:true,op:1,idle:false,snd:false,beh:{mode:SC_DEFMODE[kind]||'fixed',every:10,first:5},anim:{in:'none',out:'none',d:0.45},
      box:{x:0,y:0,w:S.W,h:S.H,rot:0}}; if(S.v) L.vbox={x:0,y:0,w:S.v.W,h:S.v.H,rot:0}; S.layers.unshift(L); }
  L.c.scBgOnly=!bg.texts; L._dirty=true; seChanged(L); seAll(); }
// cambia el tamaño del lienzo y recoloca las capas y guías en proporción
function S_resize(S,W,H,res){ const sx=W/S.W, sy=H/S.H, s=Math.min(sx,sy); if(sx===1&&sy===1){ S.res=res; return; }
  const mv=b=>{ const cx=(b.x+b.w/2)*sx, cy=(b.y+b.h/2)*sy; b.w*=s; b.h*=s; b.x=cx-b.w/2; b.y=cy-b.h/2; };
  S.layers.forEach(L=>{ mv(L.box); }); (S.guides||[]).forEach(g=>{ g.x*=sx; g.y*=sy; g.w*=sx; g.h*=sy; }); S.W=W; S.H=H; S.res=res; SC.edV=false; seFitStage(); S.layers.forEach(L=>seClampBox(L.box,L)); }
const SE_RERENDER = new Set(['mode','type','fill','shape','outline','glow','stroke','list','gtype','colorMode','border','tema','res','kind','plat','src','colMode','center']);
document.querySelector('[data-page="escenas"]').addEventListener('input',e=>{ const t=e.target, sc=t.dataset.sc; if(!sc||!SC.S) return;
  if(t.dataset.rows){ const L=seSelL(), o=seTarget(sc), k2=t.dataset.rows, rows=cloneJ(o[k2]||[]), i=+t.closest('tr').dataset.ri; seMark('rows'+k2);
    rows[i][t.dataset.c]=t.type==='checkbox'?t.checked:t.type==='number'?(+t.value||0):t.value; o[k2]=rows; if(L) L._dirty=true; seSave(); return; }
  const k2=t.dataset.k; if(!k2) return; let v=t.type==='checkbox'?t.checked:t.value; if(t.type==='range'||t.type==='number'||SE_NUM.has(k2)&&t.type!=='text'&&t.type!=='color'&&t.tagName!=='SELECT') v=+v||0;
  if(sc==='c'&&(t.type==='range'||t.type==='number')) v=+v||0;
  seSet(sc,k2,v); const rv=$('scProps').parentElement.parentElement.querySelector(`[data-rv="${sc}.${k2}"]`)||document.querySelector(`[data-page="escenas"] [data-rv="${sc}.${k2}"]`); if(rv){ const f=[...TEXT_FIELDS,...SHAPE_FIELDS,...IMG_FIELDS,...BG_FIELDS,...ANIM_FIELDS,...CROP_FIELDS,...SUB_FIELDS].find(x=>x.k===k2&&x.unit); rv.textContent=t.value+(f?f.unit:''); }
  if(t.tagName==='SELECT'||t.type==='checkbox'||SE_RERENDER.has(k2)&&t.tagName==='SELECT') seAll();
  else if(sc==='L'&&k2==='name'){ $('scLayers').innerHTML=seLayersHTML(); say('scPropT','Capa: '+t.value); }
  else if(sc==='S'&&k2==='name') $('scSel').querySelector(`option[value="${SC.S.id}"]`).textContent=t.value; });
document.querySelector('[data-page="escenas"]').addEventListener('change',e=>{ const t=e.target;
  if(t.id==='scHasV'){ seMark(); const S=SC.S; if(t.checked){ S.v={W:1080,H:1920,guides:seGuidesFor(1080,1920)}; S.layers.forEach(L=>{ L.vbox=null; SC.edV=true; seBox(L); seClampBox(L.vbox,L); SC.edV=false; }); }
    else { S.v=null; S.layers.forEach(L=>{ delete L.vbox; }); SC.edV=false; } seSave(); seAll(); }
  if(t.id==='scVres'){ seMark(); const S=SC.S, [W,H]=SC_RES[t.value], sx=W/S.v.W; S.layers.forEach(L=>{ if(L.vbox){ const b=L.vbox; b.x*=sx; b.y*=sx; b.w*=sx; b.h*=sx; } }); (S.v.guides||[]).forEach(g=>{ g.x*=sx; g.y*=sx; g.w*=sx; g.h*=sx; }); S.v.W=W; S.v.H=H; seSave(); seAll(); } });

// ---------- botones ----------
document.querySelector('[data-page="escenas"]').addEventListener('click',async e=>{ const b=e.target.closest('button'); if(!b||!SC.S) return; const S=SC.S, d=b.dataset;
  const L=id=>S.layers.find(x=>x.id===id), G=id=>seGuides().find(x=>x.id===id);
  if(d.ls){ SC.sel={kind:'layer',id:d.ls}; seAll(); return; }
  if(d.lv){ seMark(); const x=L(d.lv); x.vis=x.vis===false; seSave(); seAll(); return; }
  if(d.ll){ seMark(); const x=L(d.ll); x.lock=!x.lock; seSave(); seAll(); return; }
  if(d.lr){ const x=L(d.lr), n=prompt('Nombre de la capa',x.name); if(n&&n.trim()){ seMark(); x.name=n.trim(); seSave(); seAll(); } return; }
  if(d.ld){ sePaste(seJSON(L(d.ld))); return; }
  if(d.lx){ SC.sel={kind:'layer',id:d.lx}; seDelSel(); return; }
  if(d.gs){ SC.sel={kind:'guide',id:d.gs}; seAll(); return; }
  if(d.gv){ seMark(); const g=G(d.gv); g.vis=g.vis===false; seSave(); seAll(); return; }
  if(d.gx){ SC.sel={kind:'guide',id:d.gx}; seDelSel(); return; }
  if(d.gadd){ seAddGuide(d.gadd); return; }
  if(d.al){ const it=seSelItem(); if(!it||it.lock) return; seMark(); const bx=seBoxOf(it), [W,H]=seDims(), m=Math.round(Math.min(W,H)*0.02);
    if(d.al==='l') bx.x=m; if(d.al==='r') bx.x=W-m-bx.w; if(d.al==='ch'||d.al==='c') bx.x=(W-bx.w)/2; if(d.al==='t') bx.y=m; if(d.al==='b') bx.y=H-m-bx.h; if(d.al==='cv'||d.al==='c') bx.y=(H-bx.h)/2; seClampBox(bx,it); seSave(); seAll(); return; }
  if(d.pick){ SC.pickFor={sc:d.sc,k:d.k}; $(d.pick==='vid'?'scVidF':'scImgF').click(); return; }
  if(d.clear){ seSet(d.sc,d.k,''); seAll(); return; }
  if(d.rowadd||d.rowdel){ const o=seTarget(d.sc), k2=d.rowadd||d.rowdel, f=(ELEMENTS[(o.kind)]||{fields:[]}).fields.find(x=>x.k===k2), rows=cloneJ(o[k2]||(ELEMENTS[o.kind].defaults||{})[k2]||[]); seMark();
    if(d.rowadd) rows.push(Object.fromEntries(f.cols.map(cl=>[cl.k,cl.t==='check'?true:cl.t==='number'?0:cl.t==='select'?cl.opts[0][0]:'']))); else rows.splice(+b.closest('tr').dataset.ri,1);
    o[k2]=rows; const sl=seSelL(); if(sl) sl._dirty=true; seSave(); seAll(); return; }
  if(b.id==='scPreLoad'){ const x=seSelL(), n=$('scPre').value; seMark();
    if(x.c.kind==='sub'){ const p=(JSON.parse(localStorage.getItem('subBtnPresets')||'{}')||{})[n]; if(p) x.c=Object.assign({kind:'sub'},asSnap(p).cfg,{kind:'sub'}); }
    else { const p=(JSON.parse(localStorage.getItem('chokyPresets_'+ELEMENTS[x.c.kind].tab)||'{}')||{})[n]; if(p) x.c=Object.assign({},cloneJ(p.cfg),{kind:p.kind}); }
    x._dirty=true; seSave(); seAll(); say('scSt',`Preset «${n}» cargado en la capa.`); return; }
  if(b.id==='scApplyT'){ seApplyTheme(S.tema||'none'); return; } });
// «Aplicar tema a toda la escena»: capas, fondo, textos y formas con colores del tema
function seApplyTheme(tema){ const S=SC.S; seMark(); S.tema=tema; const T=THEMES[tema];
  S.layers.forEach(L=>{ if(L.type==='el'&&L.c&&L.c.kind!=='sc_alertas'){ if(L.c.kind==='sub') L.c.tema=tema; else { L.c.tema=tema; if(T&&T.font&&KIT_FONTS.includes(T.font)) L.c.font=T.font; } L._dirty=true; }
    if((L.type==='text'||L.type==='shape')&&L.p&&tema!=='none') L.p.colorMode='tema'; });
  if(S.bg&&S.bg.type==='theme') S.bg.tema=''; seSave(); seAll(); say('scSt',`Tema «${(T||{}).label||'Ninguno'}» aplicado a toda la escena.`); }
// archivos (imagen / video)
$('scImgF').addEventListener('change',async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!SC.pickFor) return;
  try{ const r=await imgFileAsset(f,2560), k2=r.k; seSet(SC.pickFor.sc,SC.pickFor.k,k2); const L=seSelL(); if(L) L._dirty=true; assetGC(); seAll(); }
  catch(err){ say('scSt','No se pudo usar esa imagen: '+err.message); } });
$('scVidF').addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!SC.pickFor) return;
  if(f.size>200e6){ say('scSt','Ese video pesa más de 200 MB: usa uno más corto o más ligero (se mete dentro del .html de OBS).'); return; }
  const r=new FileReader(); r.onload=async()=>{ try{ const k2=assetPut(r.result); seSet(SC.pickFor.sc,SC.pickFor.k,k2); await seLoadBg(SC.S); seAll(); if(f.size>60e6) say('scSt','Video guardado. Pesa bastante: el .html de OBS será grande.'); }
    catch(err){ say('scSt','No se pudo guardar el video: '+err.message); } }; r.onerror=()=>say('scSt','No se pudo leer el video.'); r.readAsDataURL(f); });
// capas: arrastrar para cambiar el orden
let seDragId=null;
$('scLayers').addEventListener('dragstart',e=>{ const li=e.target.closest('li[data-id]'); if(!li) return; seDragId=li.dataset.id; e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',seDragId); }catch(_){} });
$('scLayers').addEventListener('dragover',e=>{ const li=e.target.closest('li[data-id]'); if(!li||!seDragId) return; e.preventDefault(); $('scLayers').querySelectorAll('.dragover').forEach(x=>x.classList.remove('dragover')); li.classList.add('dragover'); });
$('scLayers').addEventListener('drop',e=>{ e.preventDefault(); const li=e.target.closest('li[data-id]'); if(!li||!seDragId||li.dataset.id===seDragId){ seDragId=null; seAll(); return; } seMove(seDragId,li.dataset.id); seDragId=null; });
function seMove(id,beforeId){ const S=SC.S, a=S.layers.findIndex(x=>x.id===id); if(a<0) return; seMark(); const [L]=S.layers.splice(a,1); const b=S.layers.findIndex(x=>x.id===beforeId);
  S.layers.splice(b+1,0,L); seSave(); seAll(); }   // la lista va de arriba (encima) a abajo: soltar sobre una capa la pone justo encima de ella

// ---------- barra de arriba ----------
$('scOrH').addEventListener('click',()=>{ SC.edV=false; SC.sel=null; seAll(); });
$('scOrV').addEventListener('click',()=>{ if(!SC.S.v) return; SC.edV=true; SC.sel=null; seAll(); });
$('scViewE').addEventListener('click',()=>{ SC.live=false; seAll(); });
$('scViewL').addEventListener('click',()=>{ SC.live=true; SC.t0=sceneTimers.now(); SC.lastT=0; seAll(); });
$('scRestart').addEventListener('click',()=>{ SC.t0=sceneTimers.now(); SC.lastT=0; });
$('scGuides').addEventListener('change',e=>{ SC.guides=e.target.checked; if(!SC.guides&&seSelG()) SC.sel=null; });
$('scSnap').addEventListener('change',e=>{ SC.snap=e.target.checked; });
$('scSnd').addEventListener('change',e=>{ SC.snd=e.target.checked; if(SC.snd) unlockTabAudio(); else suspendTabAudio(); });
$('scUndo').addEventListener('click',seUndo); $('scRedo').addEventListener('click',seRedo);
$('scAdd').innerHTML='<option value="">Añadir una capa…</option>'+SC_ADD.map(([g,its])=>`<optgroup label="${esc(g)}">${its.map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join('')}</optgroup>`).join('');
$('scAdd').addEventListener('change',e=>{ const v=e.target.value; e.target.value=''; if(v) seAdd(v); });
// guías: «Mi distribución»
$('scGSave').addEventListener('click',()=>{ const [W,H]=seDims(), my=seMyLayout(); my[W>=H?'h':'v']={W,H,guides:seGuides().map(g=>Object.assign({},g))};
  try{ localStorage.setItem(SCLK,JSON.stringify(my)); say('scSt',`Guardado como «Mi distribución» (${W>=H?'horizontal':'vertical'}). Las escenas nuevas empiezan con ella.`); }catch(e){ say('scSt','No se pudo guardar: '+e.message); } });
$('scGLoad').addEventListener('click',()=>{ const [W,H]=seDims(), my=seMyLayout()[W>=H?'h':'v']; if(!my){ say('scSt','Todavía no has guardado «Mi distribución» '+(W>=H?'horizontal':'vertical')+'.'); return; }
  seMark(); const gs=seGuidesFor(W,H); if(SC.edV) SC.S.v.guides=gs; else SC.S.guides=gs; SC.sel=null; seSave(); seAll(); });
$('scGReset').addEventListener('click',()=>{ const [W,H]=seDims(); seMark(); const gs=seDefGuides(W,H); if(SC.edV) SC.S.v.guides=gs; else SC.S.guides=gs; SC.sel=null; seSave(); seAll(); });
// biblioteca
function seOpen(id){ scStore.cur=id; SC.S=seCur(); SC.S.layers.forEach(L=>L._dirty=true); SC.sel=null; SC.edV=false; SC.undo=[]; SC.redo=[]; SC.t0=sceneTimers.now(); SC.lastT=0; seLoadBg(SC.S).catch(()=>{}); seSave(); seAll(); }
$('scSel').addEventListener('change',e=>seOpen(e.target.value));
$('scNew').addEventListener('click',()=>{ const n=prompt('Nombre de la escena nueva','Escena nueva'); if(n===null) return; const S=seNewScene(n.trim()||'Escena nueva',SC.S?SC.S.res:'2560'); scStore.scenes[S.id]=S; seOpen(S.id); });
$('scDup').addEventListener('click',()=>{ const S=JSON.parse(seJSON(SC.S)); S.id=seUid('S'); S.name=SC.S.name+' (copia)'; S.layers.forEach(L=>L.id=seUid()); scStore.scenes[S.id]=S; seOpen(S.id); });
$('scRen').addEventListener('click',()=>{ const n=prompt('Nombre de la escena',SC.S.name); if(n&&n.trim()){ seMark(); SC.S.name=n.trim(); seSave(); seAll(); } });
$('scDel').addEventListener('click',()=>{ if(!confirm(`¿Borrar la escena «${SC.S.name}»? No se puede deshacer.`)) return; delete scStore.scenes[SC.S.id]; scStore.cur=''; seOpen(seCur().id); assetGC(); });
$('scExpJ').addEventListener('click',()=>run(`Escena_${plain(SC.S.name)||'escena'}.json`, async n=>{ const S=JSON.parse(seJSON(SC.S)), files={};
  const refs=new Set(); seSceneRefs(S,refs); refs.forEach(k2=>{ const u=assetGet(k2); if(u) files[k2]=u; });
  await deliver(n,new Blob([JSON.stringify({app:'ChokyStudio',type:'escena',version:VERSION,scene:S,files},null,1)],{type:'application/json'})); }));
$('scImp').addEventListener('click',()=>$('scImpF').click());
$('scImpF').addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; const r=new FileReader();
  r.onload=()=>{ try{ const d=JSON.parse(r.result), S=d.scene||d; if(!S||!Array.isArray(S.layers)||!(+S.W>0)) throw new Error('el archivo no es una escena de Choky Studio');
      Object.entries(d.files||{}).forEach(([k2,u])=>{ if(typeof u==='string'&&/^data:/.test(u)) assetPut(u); });
      S.id=seUid('S'); if(scStore.scenes[S.id]) S.id=seUid('S'); scStore.scenes[S.id]=S; seOpen(S.id); say('scSt',`Escena «${S.name}» importada.`); }
    catch(err){ modal('err','No se pudo importar la escena: '+err.message); } }; r.readAsText(f); });
// archivos que usa una escena (para la copia de seguridad, el .json y la limpieza de archivos)
function seSceneRefs(S,set){ const b=S.bg||{}; if(b.img) set.add(b.img); if(b.video) set.add(b.video); if(b.img_tn) set.add(b.img_tn);
  (S.layers||[]).forEach(L=>{ if(L.c) cfgRefs(L.c,set); if(L.p&&L.p.img) set.add(L.p.img); }); }
TAB_HOOKS.escenas=()=>{ if(!SC.S){ SC.S=seCur(); SC.S.layers.forEach(L=>L._dirty=true); seLoadBg(SC.S).catch(()=>{}); } seAll(); };
TAB_READY.add('escenas');
window.__sc={SC,store:()=>scStore,add:seAdd,addGuide:seAddGuide,open:seOpen,save:seSave,all:seAll,undo:seUndo,redo:seRedo,applyTheme:seApplyTheme,newScene:seNewScene,sel:(id,kind)=>{ SC.sel={kind:kind||'layer',id}; seAll(); },set:seSet,view:()=>SC.view,box:seBox,move:seMove};
