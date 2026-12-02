// ---------- PESTAÑA ESCENAS: plantillas ----------
// Hechas con el mismo editor: al elegir una se crea una escena normal que puedes cambiar entera.
// Las cajas se dan en fracciones del lienzo: [centro x, centro y, ancho] (el alto sale de la forma del elemento) o [x, y, ancho, alto].
function tplEl(S,kind,c,beh,cx,cy,wf,name,anim){ const L={id:seUid(),type:'el',name:name||ELEMENTS[kind].label,c:Object.assign({kind},kind==='sc_alertas'||kind==='sub'?{}:{tema:S.tema},c||{}),
    beh:Object.assign({mode:'fixed',every:10,first:5},beh||{}),anim:Object.assign({in:'none',out:'none',d:0.45},anim||{}),snd:true,vis:true,lock:false,op:1};
  const rc=seResolveC(L), [RW,RH]=S.W>=S.H?[1920,1080]:[1080,1920], b=scLayerBBox(rc,RW,RH), ar=(b.y1-b.y0)/(b.x1-b.x0), w=S.W*wf, h=w*ar;
  L.box={x:S.W*cx-w/2,y:S.H*cy-h/2,w,h,rot:0}; tplFit(S,L.box); return L; }
function tplFit(S,b){ const s=Math.min(1,S.W*0.96/b.w,S.H*0.96/b.h), cx=b.x+b.w/2, cy=b.y+b.h/2; b.w*=s; b.h*=s; b.x=clamp(cx-b.w/2,S.W*0.02,S.W*0.98-b.w); b.y=clamp(cy-b.h/2,S.H*0.02,S.H*0.98-b.h); }
function tplText(S,text,x,y,w,h,p,name,anim){ const L={id:seUid(),type:'text',name:name||'Texto',p:Object.assign({},SC_TEXT_DEF,{text},p||{}),beh:{mode:'fixed'},anim:Object.assign({in:'pop',out:'fade',d:0.6},anim||{}),vis:true,lock:false,op:1,
    box:{x:S.W*x,y:S.H*y,w:S.W*w,h:S.H*h,rot:0}}; tplFit(S,L.box); return L; }
function tplShape(S,shape,x,y,w,h,p,name){ return {id:seUid(),type:'shape',name:name||'Forma',p:Object.assign({},SC_SHAPE_DEF,{shape},p||{}),beh:{mode:'fixed'},anim:{in:'fade',out:'fade',d:0.6},vis:true,lock:false,op:1,
    box:{x:S.W*x,y:S.H*y,w:S.W*w,h:S.H*h,rot:0}}; }
// marco alrededor de una guía (cámara, chat…), un poco más grande que ella
function tplFrameAround(S,g,name){ const m=Math.min(S.W,S.H)*0.012; return {id:seUid(),type:'shape',name:name||('Marco '+g.name),p:Object.assign({},SC_SHAPE_DEF,{shape:'frame',colorMode:'tema',glow:true,radius:3,sw:5}),beh:{mode:'fixed'},anim:{in:'fade',out:'fade',d:0.6},vis:true,lock:false,op:1,
  box:{x:Math.max(0,g.x-m),y:Math.max(0,g.y-m),w:Math.min(S.W,g.w+2*m),h:Math.min(S.H,g.h+2*m),rot:0}}; }
const tplNow = ()=>{ const d=new Date(Date.now()+30*60000); return `${String(d.getHours()).padStart(2,'0')}:${d.getMinutes()<30?'00':'30'}`; };
const tplHideGuides = S=>S.guides.forEach(g=>{ g.vis=false; });   // escenas a pantalla completa: guías guardadas pero ocultas (actívalas con el ojo)
const SC_TPL = {
  empezando:{label:'Empezando pronto', make(S,V){ tplHideGuides(S); S.bg={type:'theme',speed:1,intensity:1,blur:0,dark:0.1,vignette:0.45};
    S.layers.push(tplText(S,'EMPEZAMOS\nPRONTO',V?0.08:0.06,V?0.08:0.1,V?0.84:0.5,V?0.16:0.28,{outline:true,glow:true,fill:'grad',colorMode:'tema',ls:0.03},'Título'));
    S.layers.push(tplEl(S,'sc_clock',{at:tplNow(),title:'EMPEZAMOS EN'},{mode:'fixed'},V?0.5:0.3,V?0.37:0.55,V?0.62:0.3,'Cuenta atrás',{in:'pop'}));
    S.layers.push(tplEl(S,'redes_seq',{},{mode:'loop'},V?0.5:0.3,V?0.9:0.85,V?0.7:0.34,'Redes en bucle'));
    S.layers.push(tplEl(S,'qr',{},{mode:'fixed'},V?0.5:0.75,V?0.63:0.55,V?0.34:0.17,'QR'));
    S.layers.push(tplEl(S,'sc_mascot',{pose:'peek'},{mode:'fixed'},V?0.82:0.92,V?0.47:0.82,V?0.26:0.12,'Mascota',{in:'slide-b'})); }},
  pausa:{label:'Pausa / Vuelvo enseguida', make(S,V){ tplHideGuides(S); S.bg={type:'theme',speed:0.8,intensity:1.1,blur:2,dark:0.15,vignette:0.5};
    S.layers.push(tplShape(S,'rounded',V?0.06:0.2,V?0.28:0.24,V?0.88:0.6,V?0.34:0.46,{fill:'glass',blur:18,radius:12},'Panel de cristal'));
    S.layers.push(tplText(S,'VUELVO\nENSEGUIDA',V?0.1:0.24,V?0.3:0.27,V?0.8:0.52,V?0.2:0.28,{outline:true,glow:true,fill:'grad',colorMode:'tema'},'Título'));
    S.layers.push(tplText(S,'Ve a por agua, ¡ahora seguimos!',V?0.1:0.26,V?0.52:0.56,V?0.8:0.48,V?0.06:0.08,{weight:700,shadow:true,glow:false,outline:false},'Subtítulo',{in:'fade'}));
    S.layers.push(tplEl(S,'redes_rot',{},{mode:'loop'},0.5,V?0.8:0.84,V?0.6:0.28,'Rotador de redes'));
    S.layers.push(tplEl(S,'sc_mascot',{pose:'peek'},{mode:'fixed'},V?0.5:0.86,V?0.68:0.7,V?0.3:0.13,'Mascota',{in:'slide-b'})); }},
  fin:{label:'Fin del directo', make(S,V){ tplHideGuides(S); S.bg={type:'theme',speed:1,intensity:1,blur:0,dark:0.1,vignette:0.45};
    S.layers.push(tplText(S,'¡GRACIAS POR VER!',V?0.06:0.1,V?0.1:0.1,V?0.88:0.8,V?0.12:0.2,{outline:true,glow:true,fill:'grad',colorMode:'tema'},'Título'));
    S.layers.push(tplText(S,'Nos vemos en el próximo directo',V?0.1:0.2,V?0.23:0.31,V?0.8:0.6,V?0.05:0.08,{weight:700,outline:false,glow:false},'Subtítulo',{in:'fade'}));
    S.layers.push(tplEl(S,'redes_barra',{},{mode:'fixed'},0.5,V?0.42:0.52,V?0.86:0.6,'Mis redes'));
    S.layers.push(tplEl(S,'sub',{plat:'yt',name:profile.name||'Choky'},{mode:'loop',gap:3},0.5,V?0.62:0.74,V?0.86:0.42,'Suscríbete'));
    S.layers.push(tplEl(S,'sc_mascot',{pose:'peek'},{mode:'fixed'},V?0.5:0.9,V?0.86:0.82,V?0.36:0.13,'Mascota',{in:'slide-b'})); }},
  chatting:{label:'Just Chatting (marco)', make(S,V){ S.bg={type:'none'}; const gs=S.guides;
    gs.forEach(g=>S.layers.push(tplFrameAround(S,g)));
    S.layers.push(tplEl(S,'ultimo',{},{mode:'fixed'},V?0.5:0.37,V?0.4:0.07,V?0.7:0.42,'Último evento'));
    S.layers.push(tplEl(S,'meta',{},{mode:'fixed'},V?0.5:0.37,V?0.535:0.93,V?0.7:0.36,'Meta'));
    S.layers.push(tplEl(S,'sc_alertas',{},{mode:'events'},V?0.5:0.37,V?0.47:0.45,V?0.8:0.4,'Zona de alertas'));
    S.layers.push(tplEl(S,'redes_rot',{},{mode:'loop'},V?0.5:0.12,V?0.6:0.93,V?0.5:0.18,'Rotador de redes')); }},
  overlay:{label:'Overlay base (QR + redes + alertas)', make(S,V){ S.bg={type:'none'};
    S.layers.push(tplEl(S,'qr',{qrPx:360},{mode:'fixed'},V?0.84:0.66,V?0.47:0.8,V?0.22:0.1,'QR fijo'));
    S.layers.push(tplEl(S,'redes_seq',{},{mode:'loop'},V?0.4:0.18,V?0.57:0.93,V?0.6:0.3,'Redes en bucle'));
    S.layers.push(tplEl(S,'sc_alertas',{},{mode:'events'},V?0.4:0.37,V?0.45:0.25,V?0.6:0.36,'Zona de alertas'));
    S.layers.push(tplEl(S,'pausa',{},{mode:'every',every:30,first:20},V?0.5:0.37,V?0.47:0.12,V?0.8:0.32,'Recordatorio de agua')); }}
};
function seFromTemplate(id,vert){ const T=SC_TPL[id]; if(!T) return null; const S=seNewScene(T.label+(vert?' (vertical)':''),vert?'v1080':'2560');
  S.tema=(SC.S&&SC.S.tema&&SC.S.tema!=='none')?SC.S.tema:'manada'; const keep=SC.S; SC.S=S; try{ T.make(S,!!vert); } finally { SC.S=keep; }
  S.layers.forEach(L=>{ L._dirty=true; }); return S; }
$('scTpl').innerHTML='<option value="">Crear desde plantilla…</option>'+[['','Horizontal'],['v','Vertical']].map(([v,l])=>`<optgroup label="${l}">${Object.entries(SC_TPL).map(([k2,T])=>`<option value="${v}${k2}">${esc(T.label)}${v?' (vertical)':''}</option>`).join('')}</optgroup>`).join('');
$('scTpl').addEventListener('change',e=>{ const v=e.target.value; e.target.value=''; if(!v) return; const vert=v[0]==='v'&&!SC_TPL[v], S=seFromTemplate(vert?v.slice(1):v,vert); if(!S) return;
  scStore.scenes[S.id]=S; seOpen(S.id); say('scSt',`Escena «${S.name}» creada desde la plantilla. Cámbiala como quieras.`); });
window.__sc.fromTemplate=(id,vert)=>{ const S=seFromTemplate(id,vert); scStore.scenes[S.id]=S; seOpen(S.id); return S.id; };
