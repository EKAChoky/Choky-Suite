// ---------- v4.10: CREADOR DE ESCENAS «como un mini OBS» ----------
// Marcos de chat y de webcam, transformación libre (anclaje, sesgo, voltear, inclinación 3D, modo de fusión), varias capas a la vez
// (Mayús + clic), agrupar, repartir, «Ver en el momento…» por capa (Inicio · Momento más grande · Reposo · Salida · Simular evento),
// momento de toda la escena y «Mostrar todo a la vez (peor caso)» con los choques en rojo. Los presets con nombre (Inicio, Pausa…).
// Nada de esto cambia las exportaciones (el congelado y la simulación solo existen en el editor).
const FRAME_FIELDS = [{k:'estilo',t:'select',label:'Estilo del borde',opts:[['neon','Neón (con luz que recorre el borde)'],['doble','Doble línea'],['liso','Liso'],['esquinas','Solo las esquinas (visor)']]},
  {k:'grosor',t:'range',label:'Grosor',min:1,max:30,step:1,unit:' px'},{k:'radio',t:'range',label:'Esquinas redondeadas',min:0,max:120,step:2,unit:' px'},{k:'glow',t:'check',label:'Brillo (glow) del tema'},
  {k:'pestana',t:'check',label:'Pestaña con título'},{k:'titulo',t:'text',label:'Título de la pestaña',show:p=>p.pestana!==false},{k:'deco',t:'check',label:'Decoraciones del tema recorriendo el borde'},
  {k:'mascota',t:'check',label:'Mi mascota asomando por arriba'},{k:'c1',t:'color',label:'Color 1 (sin tema)'},{k:'c2',t:'color',label:'Color 2 (sin tema)'}];
const TF_FIELDS = [{k:'h_tf',t:'h',label:'Transformación libre'},{k:'ax',t:'range',label:'Punto de anclaje X (giro y escala)',min:0,max:1,step:0.05},{k:'ay',t:'range',label:'Punto de anclaje Y',min:0,max:1,step:0.05},
  {k:'skx',t:'range',label:'Sesgo X',min:-60,max:60,step:1,unit:'°'},{k:'sky',t:'range',label:'Sesgo Y',min:-60,max:60,step:1,unit:'°'},
  {k:'tiltX',t:'range',label:'Inclinación 3D (X, perspectiva)',min:-70,max:70,step:1,unit:'°'},{k:'tiltY',t:'range',label:'Inclinación 3D (Y, perspectiva)',min:-70,max:70,step:1,unit:'°'},
  {k:'flipH',t:'check',label:'Voltear en horizontal'},{k:'flipV',t:'check',label:'Voltear en vertical'}];
const BLEND_OPTS = [['source-over','Normal'],['screen','Pantalla (aclarar)'],['lighter','Sumar (luz)'],['multiply','Multiplicar (oscurecer)'],['overlay','Superponer'],['soft-light','Luz suave'],['hard-light','Luz fuerte'],['difference','Diferencia'],['color-dodge','Sobreexponer color']];
// opciones de «Simular evento» según lo que es la capa
function seSimOpts(L){ const k=(L._c||L.c||{}).kind, m=(L.beh||{}).mode;
  if(k==='sc_alertas'||m==='events') return [['follow','Follow'],['sub','Sub'],['raid','Raid'],['bits','Bits'],['giftbomb','Regalos']];
  if(k==='saludo') return [['x1','Un saludo'],['x3','Tres saludos a la vez']];
  if(k==='jarra') return [['bits','Bits (5 monedas)'],['sub','Sub'],['kicks','Kicks']];
  if(k==='emotes') return [['chat','Chat con emotes'],['lluvia','!lluvia'],['giftbomb','Bomba de regalos']];
  if(['capsula','ultimo','eventos','top','hype','subathon','meta'].includes(k)) return [['follow','Follow'],['sub','Sub'],['bits','Bits'],['raid','Raid']];
  if(k==='chatbox') return [['chat','Mensajes del chat']]; return []; }
const SE_SAMPLE = {follow:{kind:'follow',platform:'tw',user:'Pepito'}, sub:{kind:'sub',platform:'tw',user:'Laurita',months:3}, raid:{kind:'raid',platform:'tw',user:'AmigoStreamer',amount:'42'},
  bits:{kind:'bits',platform:'tw',user:'BitsMan',amount:'500'}, giftbomb:{kind:'giftbomb',platform:'tw',user:'Regalón',amount:'10'}, kicks:{kind:'kicks',platform:'kick',user:'FanKick',amount:'100'}};
function seSimulate(L,what){ const c=L._c; if(!c) return; const el=elOf(c), now=SC.lastT||0;
  if(c.kind==='sc_alertas'||(L.beh||{}).mode==='events'){ const ev=Object.assign({},SE_SAMPLE[what]||SE_SAMPLE.follow); L._c=Object.assign({},c,{_ev:ev}); SC.simPlay[L.id]={t0:now,D:scDurOf(L,L._c)+0.3}; return 'Simulando: '+what; }
  if(c.kind==='saludo'){ if(what==='x1'){ L._c=Object.assign({},c,{_ev:el.sample,maxOn:1}); SC.simPlay[L.id]={t0:now,D:elDur(L._c)}; } else { delete SC.freeze[L.id]; L._dirty=true; } return 'Simulando: '+(what==='x1'?'un saludo':'tres saludos'); }
  if(c.kind==='emotes'){ SC.simLive.add(L.id); if(what==='chat') emoSimulate(14,sceneTimers.after,sceneTimers.now,()=>curTab==='escenas'); else EMO_Q.push(what==='lluvia'?{kind:'lluvia',emote:'🎉',count:50}:Object.assign({},SE_SAMPLE.giftbomb)); sceneTimers.after(()=>SC.simLive.delete(L.id),16000); return 'Simulando la lluvia'; }
  if(c.kind==='chatbox'){ SC.simLive.add(L.id); ['¡holaaa! 🎉','qué buen directo 🔥','GG','saludos desde México 💜'].forEach((m,i)=>sceneTimers.after(()=>withSceneTime(()=>el.onLive(c,{kind:'chat',platform:['tw','kick','yt'][i%3],user:['pato_lucas','kenzo_mx','Mariana G'][i%3],message:m},LIVE)),i*500)); sceneTimers.after(()=>SC.simLive.delete(L.id),30000); return 'Simulando el chat'; }
  if(el.onLive){ SC.simLive.add(L.id); const ev=Object.assign({},SE_SAMPLE[what]||SE_SAMPLE.bits); try{ withSceneTime(()=>el.onLive(c,ev,LIVE)); }catch(e){} sceneTimers.after(()=>SC.simLive.delete(L.id),c.kind==='jarra'?14000:20000); return 'Simulando: '+what; }
  return ''; }
// el momento fijo de cada capa: el que eligió el usuario, la simulación en curso o (peor caso) su momento más grande
function seFreezeMap(t){ const m=Object.assign({},SC.freeze);
  for(const [id,s] of Object.entries(SC.simPlay)){ const L=SC.S&&SC.S.layers.find(x=>x.id===id); if(!L||t-s.t0>s.D||t<s.t0){ delete SC.simPlay[id]; if(L) L._dirty=true; continue; } m[id]=t-s.t0; }
  if(SC.worst&&SC.S) SC.S.layers.forEach(L=>{ if(L.type==='el'&&L._c&&!elOf(L._c).full&&m[L.id]===undefined){ try{ m[L.id]=elPeakT(L._c); }catch(e){} } });
  return m; }
// zona máxima de una capa (en la escena): la caja de toda su animación
function seMaxRect(L){ const b=seBox(L); let dr={x:-b.w/2,y:-b.h/2,w:b.w,h:b.h}; try{ dr=scLayerDR(SC.S,L,{vert:SC.edV},b); }catch(e){} const cx=b.x+b.w/2, cy=b.y+b.h/2; return {x:cx+dr.x,y:cy+dr.y,w:dr.w,h:dr.h}; }
const seInter = (a,b)=>{ const x0=Math.max(a.x,b.x), y0=Math.max(a.y,b.y), x1=Math.min(a.x+a.w,b.x+b.w), y1=Math.min(a.y+a.h,b.y+b.h); return x1>x0+2&&y1>y0+2?{x:x0,y:y0,w:x1-x0,h:y1-y0}:null; };
function seWorstList(){ const L=SC.S.layers.filter(L=>L.vis!==false&&L.type!=='frame'&&!L.bgScreen&&!(L.type==='el'&&L._c&&elOf(L._c).full)), R=L.map(l=>[l,seMaxRect(l)]), out=[];
  for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++){ const r=seInter(R[i][1],R[j][1]); if(r) out.push({a:R[i][0].name,b:R[j][0].name,r}); }
  for(const g of seGuides()) if(g.vis!==false) for(const [l,rc] of R){ const r=seInter(rc,g); if(r) out.push({a:l.name,b:'guía «'+g.name+'»',r,guide:true}); }
  return {rects:R,over:out}; }
function seDrawWorst(x){ const v=SC.view, W=seWorstList(); x.save(); x.setTransform(1,0,0,1,0,0);
  W.rects.forEach(([l,r],i)=>{ x.fillStyle='rgba(0,209,255,.12)'; x.strokeStyle='rgba(0,209,255,.7)'; x.setLineDash([6*v.dpr,4*v.dpr]); x.lineWidth=1.5*v.dpr; x.fillRect(v.ox+r.x*v.k,v.oy+r.y*v.k,r.w*v.k,r.h*v.k); x.strokeRect(v.ox+r.x*v.k,v.oy+r.y*v.k,r.w*v.k,r.h*v.k); });
  x.setLineDash([]); W.over.forEach(o=>{ const r=o.r; x.fillStyle='rgba(255,40,60,.38)'; x.strokeStyle='#FF2840'; x.lineWidth=2.5*v.dpr; x.fillRect(v.ox+r.x*v.k,v.oy+r.y*v.k,r.w*v.k,r.h*v.k); x.strokeRect(v.ox+r.x*v.k,v.oy+r.y*v.k,r.w*v.k,r.h*v.k); });
  x.restore(); const txt=W.over.length?'⚠️ Choques en el peor caso: '+W.over.map(o=>`«${o.a}» con ${o.guide?o.b:'«'+o.b+'»'}`).join(' · '):'✅ En el peor caso nada se pisa con otra capa ni con tus guías.';
  if($('scOverlap').textContent!==txt) $('scOverlap').textContent=txt; window.__scWorst=W.over.map(o=>[o.a,o.b]); }
// ---- formulario de la capa: marco, transformación, modo de fusión y «Ver en el momento…» ----
const seProps0 = seProps;
seProps = function(){ seProps0(); const L=seSelL(); if(!L) return; const P=$('scProps'); let h='';
  if(L.type==='frame') h+='<h3>Marco</h3>'+seForm('p',FRAME_FIELDS,Object.assign({estilo:'neon',grosor:6,radio:18,glow:true,pestana:true,titulo:'',deco:true,mascota:false,c1:'#7B5EF8',c2:'#FF3D7F'},L.p))+'<p class="hint">Lo de dentro queda transparente: en OBS pon tu chat o tu cámara debajo de esta fuente, en el mismo sitio.</p>';
  h+=seForm('tf',TF_FIELDS,Object.assign({ax:0.5,ay:0.5,skx:0,sky:0,tiltX:0,tiltY:0,flipH:false,flipV:false},L.tf))+seForm('L',[{k:'blend',t:'select',label:'Modo de fusión',opts:BLEND_OPTS}],Object.assign({blend:'source-over'},L));
  if(L.type==='el'&&!L._c){ try{ sePrep(L); }catch(e){} } if(L.type==='el'&&L._c){ const D=elDur(L._c), DD=isFinite(D)?D:Math.max(6,+L._c.loopLen||12), fz=SC.freeze[L.id], so=seSimOpts(L);
    h+=`<h3>Ver en el momento…</h3><p class="hint">Solo en el editor: congela esta capa en un momento de su animación (las demás siguen). Nunca cambia las exportaciones.</p>
      <label>Momento: <span id="scTlV">${fz===undefined?'animando':fz.toFixed(2)+' s'}</span><input type="range" id="scTl" min="0" max="${DD.toFixed(2)}" step="0.01" value="${fz===undefined?0:fz}"></label>
      <div class="btnrow"><button data-tlb="start">Inicio</button><button data-tlb="peak">Momento más grande</button><button data-tlb="rest">Reposo</button><button data-tlb="exit">Salida</button><button data-tlb="off">Seguir animando</button></div>
      ${so.length?`<div class="btnrow"><label class="inl">Simular<select id="scSimSel">${so.map(([a,b])=>`<option value="${a}">${esc(b)}</option>`).join('')}</select></label><button id="scSimGo">Simular evento</button></div>`:''}`; }
  P.insertAdjacentHTML('beforeend',h); };
const seTarget0 = seTarget;
seTarget = function(sc){ if(sc==='tf'){ const L=seSelL(); return L?(L.tf=L.tf||{}):null; } return seTarget0(sc); };
// ---- añadir marcos ----
const seAdd0 = seAdd;
seAdd = function(what){ const [ty,arg]=what.split(':'); if(ty!=='frame') return seAdd0(what); const [W,H]=seDims(), u=Math.min(W,H)/1440; seMark();
  const chat=arg==='chat', L={id:seUid(),type:'frame',name:chat?'Marco de chat':'Marco de webcam',p:{estilo:'neon',grosor:6,radio:chat?18:24,glow:true,pestana:true,titulo:chat?'CHAT':'',deco:true,mascota:!chat},
    box:seCenterBox((chat?600:800)*u,(chat?900:450)*u),vis:true,lock:false,op:1,beh:{mode:'fixed'},anim:{in:'fade',out:'fade',d:0.45},idle:false,snd:false};
  if(SC.edV){ L.vbox=L.box; const s=SC.S.W/SC.S.v.W; L.box={x:SC.S.W/2-L.box.w*s/2,y:SC.S.H/2-L.box.h*s/2,w:L.box.w*s,h:L.box.h*s,rot:0}; }
  SC.S.layers.push(L); SC.sel={kind:'layer',id:L.id}; seChanged(L); seAll(); return L; };
window.__sc.add=seAdd; window.__sc.pro={freeze:SC.freeze,simulate:(id,w)=>seSimulate(SC.S.layers.find(L=>L.id===id),w),worst:()=>seWorstList(),peak:c=>elPeakT(c),SC};
function seFramesFromGuides(){ const gs=seGuides().filter(g=>g.vis!==false&&['webcam','chat'].includes(g.kind)); if(!gs.length){ say('scSt','No hay guías de webcam ni de chat: créalas con «+ Webcam» / «+ Chat».'); return; }
  gs.forEach(g=>{ const L=seAdd('frame:'+(g.kind==='chat'?'chat':'webcam')); const b=seBox(L); Object.assign(b,{x:g.x,y:g.y,w:g.w,h:g.h,rot:0}); L.name=(g.kind==='chat'?'Marco de chat':'Marco de webcam')+' ('+g.name+')'; });
  seSave(); seAll(); say('scSt',`Creados ${gs.length} marcos encima de tus guías.`); }
// ---- botones y controles nuevos ----
document.querySelector('[data-page="escenas"]').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||!SC.S) return; const L=seSelL();
  if(b.dataset.tlb&&L&&L._c){ const D=elDur(L._c), DD=isFinite(D)?D:Math.max(6,+L._c.loopLen||12), w=b.dataset.tlb;
    if(w==='off') delete SC.freeze[L.id]; else SC.freeze[L.id]=w==='start'?0.02:w==='peak'?elPeakT(L._c):w==='rest'?(()=>{ const r=idleWin(L._c); return clamp((r[0]+r[1])/2,0,DD); })():Math.max(0,DD-0.35);
    seProps(); return; }
  if(b.id==='scSimGo'&&L){ const m=seSimulate(L,$('scSimSel').value); say('scSt',m); return; }
  if(b.id==='scFramesFromGuides'){ seFramesFromGuides(); return; }
  if(b.id==='scWorst'){ SC.worst=!SC.worst; b.setAttribute('aria-pressed',SC.worst); if(!SC.worst){ $('scOverlap').textContent=''; window.__scWorst=null; } return; }
  if(b.id==='scScrubOff'){ if(SC.tFix!==null){ SC.t0=sceneTimers.now()-SC.tFix*1000; SC.tFix=null; } return; }
  if(b.id==='scGroup'){ if(SC.multi.size<2){ say('scSt','Elige dos o más capas con Mayús + clic para agruparlas.'); return; } seMark(); const g='G'+Date.now().toString(36); SC.S.layers.forEach(x=>{ if(SC.multi.has(x.id)) x.group=g; }); seSave(); seAll(); say('scSt',`Grupo de ${SC.multi.size} capas (al elegir una se eligen todas).`); return; }
  if(b.id==='scUngroup'){ seMark(); let n=0; SC.S.layers.forEach(x=>{ if((SC.multi.has(x.id)||(L&&x.id===L.id))&&x.group){ delete x.group; n++; } }); seSave(); seAll(); say('scSt',n?'Grupo deshecho.':'Esa capa no está en un grupo.'); return; }
  if(b.id==='scPresetSave'){ const name=$('scPresetName').value, ex=Object.values(scStore.scenes).find(x=>x.name===name&&x.id!==SC.S.id), copy=JSON.parse(seJSON(SC.S)); copy.name=name;
    if(ex){ copy.id=ex.id; scStore.scenes[ex.id]=copy; } else { copy.id=seUid('S'); scStore.scenes[copy.id]=copy; } seSave(); seAll(); say('scSt',`Preset «${name}» guardado${ex?' (actualizado: su enlace en vivo sigue igual)':''}.`); if(typeof lkAfterSave==='function') lkAfterSave(copy); return; } },true);
// alinear / repartir con varias capas (antes que el de una sola)
document.querySelector('[data-page="escenas"]').addEventListener('click',e=>{ const b=e.target.closest('button[data-al]'); if(!b||!SC.S) return; const al=b.dataset.al, Ls=SC.S.layers.filter(L=>SC.multi.has(L.id)&&!L.lock);
  if(Ls.length<2){ if(al==='dh'||al==='dv'){ e.stopPropagation(); say('scSt','Para repartir elige tres o más capas con Mayús + clic.'); } return; }
  e.stopPropagation(); seMark(); const B=Ls.map(seBox), x0=Math.min(...B.map(b=>b.x)), y0=Math.min(...B.map(b=>b.y)), x1=Math.max(...B.map(b=>b.x+b.w)), y1=Math.max(...B.map(b=>b.y+b.h)), [W,H]=seDims();
  if(al==='dh'||al==='dv'){ const k=al==='dh'?'x':'y', s=al==='dh'?'w':'h', o=[...B].sort((a,b)=>(a[k]+a[s]/2)-(b[k]+b[s]/2)), c0=o[0][k]+o[0][s]/2, c1=o[o.length-1][k]+o[o.length-1][s]/2; o.forEach((b,i)=>{ b[k]=c0+(c1-c0)*i/(o.length-1)-b[s]/2; }); }
  else B.forEach(b=>{ if(al==='l') b.x=x0; if(al==='r') b.x=x1-b.w; if(al==='ch') b.x=(x0+x1)/2-b.w/2; if(al==='t') b.y=y0; if(al==='b') b.y=y1-b.h; if(al==='cv') b.y=(y0+y1)/2-b.h/2; if(al==='c'){ b.x+=W/2-(x0+x1)/2; b.y+=H/2-(y0+y1)/2; } });
  seSave(); seAll(); },true);
document.querySelector('[data-page="escenas"]').addEventListener('input',e=>{ const t=e.target;
  if(t.id==='scTl'){ const L=seSelL(); if(L){ SC.freeze[L.id]=+t.value; $('scTlV').textContent=(+t.value).toFixed(2)+' s'; } e.stopPropagation(); }
  if(t.id==='scScrub'){ SC.tFix=+t.value; e.stopPropagation(); } },true);
// marcar las capas elegidas (varias) en el lienzo
const seDrawOverlay0 = seDrawOverlay;
seDrawOverlay = function(x){ seDrawOverlay0(x); if(SC.multi.size<2) return; const v=SC.view; x.save(); x.setTransform(1,0,0,1,0,0); x.strokeStyle='#FFB020'; x.setLineDash([5*v.dpr,4*v.dpr]); x.lineWidth=1.5*v.dpr;
  SC.S.layers.filter(L=>SC.multi.has(L.id)).forEach(L=>{ const cs=seCorners(seBox(L)).map(([a,c])=>[v.ox+a*v.k,v.oy+c*v.k]); x.beginPath(); cs.forEach(([a,c],i)=>i?x.lineTo(a,c):x.moveTo(a,c)); x.closePath(); x.stroke(); }); x.restore(); };
// la escena cambia: el máximo del deslizador = la línea de tiempo
const seAll0 = seAll;
seAll = function(){ seAll0(); if(SC.S&&$('scScrub')) $('scScrub').max=Math.max(4,+SC.S.dur||15,+SC.S.loopL||12); };
