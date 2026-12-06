// ---------- PESTAÑA ESCENAS: exportar (OBS .html, video MOV/MP4 en bucle o línea de tiempo, PNG) ----------
const SCX='chokySceneExp';
SC.exp=Object.assign({orient:'h',vmode:'loop',fmt:'auto',bgc:'#00FF00',size:'full',fps:'60',crop:false,still:5},(()=>{ try{ return JSON.parse(localStorage.getItem(SCX)||'{}')||{}; }catch(e){ return {}; } })());
const seExpSave=()=>{ try{ localStorage.setItem(SCX,JSON.stringify(SC.exp)); }catch(e){} };
const seHasBg=S=>(S.bg||{}).type&&(S.bg||{}).type!=='none';
const seFmt=S=>SC.exp.fmt==='auto'?(seHasBg(S)?'mp4':'mov'):SC.exp.fmt;
function seExpPanel(){ const S=SC.S, e=SC.exp, vert=e.orient==='v'&&S.v, fmt=seFmt(S);
  const [W,H]=scDims(S,{vert}), f=e.size==='half'?0.5:1, ow=Math.round(W*f/2)*2, oh=Math.round(H*f/2)*2;
  $('scExp').innerHTML=`<div class="grid">
    <div class="sub"><h3>OBS (fuente de navegador)</h3><button class="go" id="scObs">Descargar la escena para OBS (.html)</button><button id="scLink" title="Programa de PC: enlace fijo que se actualiza solo al guardar">🔗 Publicar como enlace en vivo</button>
      <p class="hint">Fuente de navegador → Archivo local → ancho ${S.W} y alto ${S.H}${S.v?` (o ${S.v.W} × ${S.v.H} con #vertical al final de la ruta)`:''}. Todo funciona en directo: bucles, «cada X minutos», «al mostrar la escena» y Streamer.bot. Añade #test para sacar todo al momento. Las guías no salen.</p></div>
    <div class="sub"><h3>Video y PNG</h3>
      ${S.v?`<label>Versión<select data-sc="exp" data-k="orient"><option value="h" ${!vert?'selected':''}>Horizontal ${S.W} × ${S.H}</option><option value="v" ${vert?'selected':''}>Vertical ${S.v.W} × ${S.v.H}</option></select></label>`:''}
      <label>Video<select data-sc="exp" data-k="vmode"><option value="loop" ${e.vmode==='loop'?'selected':''}>Bucle perfecto (${+S.loopL||12} s, se repite sin cortes)</option><option value="timeline" ${e.vmode==='timeline'?'selected':''}>Línea de tiempo (${+S.dur||15} s, desde el principio)</option></select></label>
      <div class="two"><label>Formato<select data-sc="exp" data-k="fmt"><option value="auto" ${e.fmt==='auto'?'selected':''}>Automático (${seHasBg(S)?'MP4: la escena tiene fondo':'MOV: transparente'})</option><option value="mov" ${e.fmt==='mov'?'selected':''}>MOV transparente</option><option value="prores" ${e.fmt==='prores'?'selected':''}>ProRes 4444 con alfa</option><option value="webm" ${e.fmt==='webm'?'selected':''}>WebM VP9 con alfa</option><option value="mp4" ${e.fmt==='mp4'?'selected':''}>MP4</option></select></label>
      <label>Tamaño<select data-sc="exp" data-k="size"><option value="full" ${e.size!=='half'?'selected':''}>Completo (${W} × ${H})</option><option value="half" ${e.size==='half'?'selected':''}>Mitad (${Math.round(W/4)*2} × ${Math.round(H/4)*2})</option></select></label></div>
      <div class="two"><label>Fotogramas<select data-sc="exp" data-k="fps">${['24','30','60','120'].map(f=>`<option value="${f}" ${String(e.fps||'60')===f?'selected':''}>${f} fps</option>`).join('')}</select></label>
      ${fmt==='mp4'&&!seHasBg(S)?`<label>Color de fondo del MP4<input type="color" data-sc="exp" data-k="bgc" value="${esc(e.bgc)}"></label>`:'<span></span>'}</div>
      ${!seHasBg(S)?`<div class="checks"><label><input type="checkbox" data-sc="exp" data-k="crop" ${e.crop?'checked':''}>Recortar al contenido (MOV / PNG): solo la zona de las capas</label></div>`:''}
      <div class="btnrow"><button class="go" id="scVid">Exportar video (${fmt.toUpperCase()} ${ow} × ${oh})</button></div>
      <div class="two"><label>Segundo del PNG<input type="number" data-sc="exp" data-k="still" value="${+e.still||5}" min="0" max="3600" step="0.1"></label><button id="scPng">Exportar PNG</button></div>
      <p class="hint">«Bucle perfecto»: las capas fijas y en loop, ya en reposo; el final se funde con el principio para que no se note el corte. Las capas «cada X minutos», «al mostrar» y de eventos no salen en el bucle (sí en la línea de tiempo, salvo los eventos).</p></div></div>`; }

// ---------- datos de la escena listos para dibujar fuera del editor ----------
const seCleanC=c=>{ if(!c) return c; const o=Object.assign({},c); delete o._photo; delete o._bbc; return JSON.parse(JSON.stringify(o)); };
function seRuntimeScene(S){ const o=JSON.parse(seJSON(S));
  o.layers=S.layers.map(L=>{ sePrep(L); const x=JSON.parse(seJSON(L)); if(L._c) x._c=seCleanC(L._c); if(L._items) x._items=L._items.map(seCleanC); return x; }); return o; }
// prepara las capas de una escena "de exportación" (cfg con foto y caja de medida)
function sePrepRuntime(S){ S.layers.forEach(L=>{ if(L._c){ L._c=scPrepC(L,L._c); L._c._photo=photo; } if(L._items) L._items=L._items.map(c=>{ c=scPrepC(L,c); c._photo=photo; return c; }); if(L.p&&L.p.img) L._img=ASSET_IMGS[L.p.img]||null; }); return S; }
async function seLoadAll(S){ for(const L of S.layers){ sePrep(L,true); try{ await seLoadLayer(L); }catch(e){} } await seLoadBg(S); const fonts=new Set(); S.layers.forEach(L=>{ if(L._c&&L._c.font) fonts.add(L._c.font); if(L.type==='text') fonts.add((L.p||{}).font||'Rajdhani'); }); await ensureFont([...fonts].filter(f=>KIT_FONTS.includes(f))); }

// ---------- video ----------
// bucle: se dibuja la escena ya "en reposo" (desde T0) y el último segundo se funde con el principio (fotograma N = fotograma 0)
function seVideoJob(S0,o){ const S=sePrepRuntime(seRuntimeScene(S0)), loop=o.vmode==='loop', L=loop?Math.max(2,+S0.loopL||12):Math.max(1,+S0.dur||15), T0=loop?60:0;
  if(loop) S.layers.forEach(x=>{ const m=(x.beh||{}).mode||'fixed'; if(!['fixed','loop'].includes(m)) x.vis=false; });
  else S.layers.forEach(x=>{ if((x.beh||{}).mode==='events') x.vis=false; });
  const so={vert:o.vert,loopL:loop?L:0,fill:o.fill,allVisible:false};
  const qs=sceneCues(S,loop?T0-1e-6:-1e-6,(loop?T0:0)+L-(loop?0.001:0),so), c={kind:'scene',_S:S,_o:so,_D:L,_T0:T0,_cf:loop?Math.min(1,L/4):0,_dt:1/(+o.fps||60),_cues:[],_still:1}, ub={};
  qs.forEach((q,i)=>{ const e='q'+i, nm=q.c['s_'+q.e]; c._cues.push([e,q.t-T0]); c['s_'+e]=nm; c['v_'+e]=+q.c['v_'+q.e]||0;
    if(nm==='file'){ const k2=q.c['f_'+q.e]; if(k2&&audCache[k2]) ub[e]=audCache[k2]; } });
  return {job:{cfg:c,ub},D:L,S}; }
async function seBeforeFrame(S,t,T0){ const b=S.bg||{}; if(b.type!=='video') return; const v=SC_VIDEOS[b.video]; if(!v||!v.duration) return; v.pause();
  const target=((T0+t)%v.duration+v.duration)%v.duration; if(Math.abs(v.currentTime-target)<1e-3) return;
  await new Promise(res=>{ const done=()=>{ v.removeEventListener('seeked',done); res(); }; v.addEventListener('seeked',done); v.currentTime=target; setTimeout(done,1500); }); }
function seVideoNow(){ const S=SC.S, e=SC.exp, vert=!!(e.orient==='v'&&S.v), fmt=seFmt(S), [W,H]=scDims(S,{vert}), f=e.size==='half'?0.5:1, ow=Math.round(W*f/2)*2, oh=Math.round(H*f/2)*2, fps=+e.fps||60;
  const cropOn=e.crop&&!seHasBg(S)&&fmt!=='mp4';
  const name=`Escena_${plain(S.name)||'escena'}${vert?'_vertical':''}${cropOn?'_recorte':''}_${e.vmode==='loop'?'bucle':'linea'}_${ow}x${oh}_${fps}fps${fmt==='prores'?'_prores4444':''}.${fmtExt(fmt)}`;
  run(name, async n=>{ await seLoadAll(S); const {job,D,S:RS}=seVideoJob(S,{vmode:e.vmode,vert,fps,fill:seHasBg(S)?'#000000':e.bgc});
    let crop=null; if(cropOn){ const b=sceneContentBox(RS,{vert}); if(b){ const k=ow/W; crop={x:Math.floor(b.x*k/2)*2,y:Math.floor(b.y*k/2)*2,w:Math.max(2,Math.ceil(b.w*k/2)*2),h:Math.max(2,Math.ceil(b.h*k/2)*2)}; crop.w=Math.min(crop.w,ow-crop.x); crop.h=Math.min(crop.h,oh-crop.y); } }
    const T0=job.cfg._T0; const blob=await renderVideo(n,[{job,t0:0,D}],D,fmt,frameProg('Codificando '),{dims:[ow,oh],fps,crop,before:t=>seBeforeFrame(RS,t,T0)});
    if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(n,blob); }); }
function sePngNow(){ const S=SC.S, e=SC.exp, vert=!!(e.orient==='v'&&S.v), [W,H]=scDims(S,{vert}), cropOn=e.crop&&!seHasBg(S);
  run(`Escena_${plain(S.name)||'escena'}${vert?'_vertical':''}${cropOn?'_recorte':''}_${W}x${H}.png`, async n=>{ await seLoadAll(S); const RS=sePrepRuntime(seRuntimeScene(S)); RS.layers.forEach(x=>{ if((x.beh||{}).mode==='events') x.vis=false; });
    const t=Math.max(0,+e.still||5); await seBeforeFrame(RS,t,0); const oc=new OffscreenCanvas(W,H); sceneDraw(oc.getContext('2d'),W,H,RS,t,{alpha:true,vert,allVisible:false});
    let out=oc; if(cropOn){ const b=sceneContentBox(RS,{vert}); if(b){ out=new OffscreenCanvas(b.w,b.h); out.getContext('2d').drawImage(oc,b.x,b.y,b.w,b.h,0,0,b.w,b.h); } }
    await deliver(n,await out.convertToBlob({type:'image/png'})); }); }

// ---------- OBS ----------
// scenePlayer se copia tal cual dentro del .html (toString): solo usa el motor (core), DATA y StreamerbotClient.
function scenePlayer(){
  const cv=document.getElementById('c'), ctx=cv.getContext('2d'), S=DATA.S; let ac=null; const synthC={}, fileC={};
  window.__inObs=true;   // Meta y Último evento usan los datos en vivo (como en los .html de Stream)
  function fit(){ const r=window.devicePixelRatio||1; cv.width=Math.round(innerWidth*r); cv.height=Math.round(innerHeight*r); } addEventListener('resize',fit); fit();
  let simDate=null, vert=false, test=false, debug=false;
  function hashCmds(){ const ps=hashCommands(); test=false;
    ps.forEach(p=>{ const m=/^date-(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(p); if(m) simDate=new Date(+m[1],m[2]-1,+m[3]); if(p==='test') test=true; if(p==='vertical') vert=!!S.v; if(p==='horizontal') vert=false; if(p==='debug') debug=true; }); }
  hashCmds();
  // fiestas del calendario (temas dinámicos)
  if(S.dyn&&DATA.cal){ const h=holidayFor(DATA.cal,simDate||new Date()); if(h){ S.tema=h.tema; S.layers.forEach(L=>{ if(L._c&&L._c.kind!=='sc_alertas') L._c=applyHoliday(L._c,h); }); } }
  S.layers.forEach(L=>{ if(L._c) L._c=scPrepC(L,L._c); if(L._items) L._items=L._items.map(c=>scPrepC(L,c)); });
  Object.entries(DATA.imgs||{}).forEach(([k,u])=>{ const im=new Image(); im.onload=()=>{ ASSET_IMGS[k]=im; S.layers.forEach(L=>{ if(L.p&&L.p.img===k) L._img=im; }); }; im.src=u; animLoad(k,u,1600); });
  if(DATA.photo){ const im=new Image(); im.onload=()=>{ photo=im; S.layers.forEach(L=>{ if(L._c) L._c._photo=im; (L._items||[]).forEach(c=>{ c._photo=im; }); }); }; im.src=DATA.photo; }
  Object.entries(DATA.fonts||{}).forEach(([n,u])=>{ try{ const ff=new FontFace(n,'url('+u+')'); ff.load().then(f2=>document.fonts.add(f2)).catch(()=>{}); }catch(e){} });
  if(DATA.mascotShape) MASCOT_SHAPE=DATA.mascotShape; mascotLoad(DATA);
  // v4.10: partes pre-renderizadas (videos en bucle): OBS solo calcula lo que es de verdad en vivo
  const PRE={}; Object.entries(DATA.pre||{}).forEach(([id,u])=>{ const v=document.createElement('video'); v.muted=true; v.loop=true; v.playsInline=true; v.autoplay=true; v.src=u; PRE[id]=v; v.play().catch(()=>{}); });
  Object.entries(DATA.videos||{}).forEach(([k,u])=>{ const v=document.createElement('video'); v.muted=true; v.loop=true; v.playsInline=true; v.autoplay=true; v.src=u; SC_VIDEOS[k]=v; v.play().catch(()=>{}); });
  const LKEY='chokyLIVE_scene_'+S.id; try{ Object.assign(LIVE,JSON.parse(localStorage.getItem(LKEY)||'{}')); }catch(e){} const saveLive=()=>{ try{ localStorage.setItem(LKEY,JSON.stringify(LIVE)); }catch(e){} };
  function getAC(){ if(!ac){ try{ ac=new AudioContext({sampleRate:SR}); }catch(e){ try{ ac=new AudioContext(); }catch(e2){} } } return ac; }
  function b64buf(u){ const b=atob(u.split(',')[1]), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a.buffer; }
  async function play(c,e,when){ const a=getAC(); if(!a) return; const name=c['s_'+e], vol=+c['v_'+e]; if(!name||name==='none'||!(vol>0)) return; let b=null;
    if(name==='file'){ const k=c['f_'+e], u=k&&DATA.snd&&DATA.snd[k]; if(!u) return; if(!fileC[k]){ try{ fileC[k]=await a.decodeAudioData(b64buf(u)); }catch(err){ return; } } b=fileC[k]; }
    else { if(!synthC[name]){ const d=synth(name), bb=a.createBuffer(1,d.length,SR); bb.copyToChannel(d,0); synthC[name]=bb; } b=synthC[name]; }
    if(a.state!=='running'){ try{ await a.resume(); }catch(err){} } const s=a.createBufferSource(), g=a.createGain(); s.buffer=b; g.gain.value=vol; s.connect(g).connect(a.destination); s.start(a.currentTime+0.02); }
  const start=performance.now(); const T=()=>(performance.now()-start)/1000;
  const o={alpha:true,vert:false,trig:{},showT0:0,now:new Date(),allVisible:false};
  const queues={}; let lastT=0;
  function push(L,ev){ (queues[L.id]=queues[L.id]||[]).push(ev||null); }
  function testAll(){ const t=T(); S.layers.forEach(L=>{ const m=(L.beh||{}).mode; if(m==='every'){ (o.trig[L.id]=o.trig[L.id]||[]).push({t0:t,k:(o.trig[L.id]||[]).length}); }
      if(m==='events'){ const c=L._c||{}; if(c.kind==='sc_alertas') push(L,Object.assign({kind:'follow',platform:'tw'},ALERT_SAMPLE.follow)); else { const el=elOf(c); push(L,el.sample||null); } } }); o.showT0=t; }
  function onHash(){ hashCmds(); o.vert=vert; if(test) setTimeout(testAll,300); } onHash(); addEventListener('hashchange',onHash);
  addEventListener('obsSourceVisibleChanged',e=>{ if(e.detail&&e.detail.visible) o.showT0=T(); });
  if(S.layers.some(L=>L._c?.kind==='destacado')) destacadoEscucharOBS();
  if(S.layers.some(L=>L._c?.kind==='prediccion')) prediccionEscucharOBS();
  // Streamer.bot: datos en vivo (meta, último evento…) y capas de eventos (alertas en cola, shoutout…)
  function live(ev){ S.layers.forEach(L=>{ const c=L._c; if(!c) return; const el=elOf(c); try{ if(el.onLive) el.onLive(c,ev,LIVE); }catch(e){}
      if((L.beh||{}).mode==='events'){ if(c.kind==='sc_alertas'){ if(ALERT_TYPES[ev.kind]) push(L,ev); } else if(el.trigger&&el.trigger(c,ev)) push(L,ev); } }); saveLive(); }
  window.__sb='off';
  // v4.8: capa «Mascota reactiva» → nivel del micro desde OBS (obs-websocket v5)
  if(DATA.obsws){ const want=(S.layers.find(L=>L._c&&elOf(L._c).obsAudio)||{})._c||{}; window.__obsws='off';
    obsConnect(DATA.obsws,{ onLevels:ins=>{ const p=obsPickInput(ins,want.rx_input); if(p) rxFeed(p.mul,'obs'); }, onStatus:s=>{ window.__obsws=s; showOverlayAuth('OBS',s); } }); }
  if(DATA.live&&typeof StreamerbotClient!=='undefined') sbConnect(DATA.sb||{},{onEvent:ev=>live(ev),
    onCommand:cmd=>{ if(cmd.choky==='test'){ const k=ALERT_TYPES[cmd.type]?cmd.type:'follow'; live(Object.assign({kind:k,platform:cmd.platform||'tw'},ALERT_SAMPLE[k])); }
      else live(Object.assign({},cmd,{kind:cmd.choky,user:sbText(cmd.user||'',60)})); },
    onStatus:s=>{ window.__sb=s; showOverlayAuth('Streamer.bot',s); } });
  window.__scene={t:0,shown:[],errors:[],trig:o.trig};
  function frame(){ const t=T(); o.now=simDate?new Date(simDate.getTime()+t*1000):new Date();
    // colas de eventos: una cada vez, la siguiente cuando acaba la anterior
    Object.keys(queues).forEach(id=>{ const q=queues[id]; if(!q.length) return; const L=S.layers.find(x=>x.id===id), tr=o.trig[id]=o.trig[id]||[], last=tr[tr.length-1];
      const busyUntil=last?last.t0+scDurOf(L,Object.assign({},L._c,last.ev?{_ev:last.ev}:{}))+0.4:-1; if(t>=busyUntil){ const ev=q.shift(); tr.push({t0:t,ev,k:tr.length}); } });
    const p0=performance.now(); try{ window.__scene.shown=sceneDraw(ctx,cv.width,cv.height,S,t,Object.assign(o,{pre:PRE,onErr:m=>{ if(window.__scene.errors.length<20) window.__scene.errors.push(m); }})); }catch(e){ if(window.__scene.errors.length<20) window.__scene.errors.push(e.message); }
    const dms=performance.now()-p0; window.__scene.ms=window.__scene.ms===undefined?dms:window.__scene.ms*0.95+dms*0.05; window.__scene.pre=Object.values(PRE).filter(v=>v.readyState>=2).length;   /* tiempo de dibujo (para las pruebas y el modo ligero) */
    try{ sceneCues(S,lastT,t,o).forEach(q=>play(q.c,q.e)); }catch(e){}
    lastT=t; window.__scene.t=t; requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
}
function sceneObsHTML(S0,opt){ opt=opt||{}; const S=seRuntimeScene(S0), fonts=document.getElementById('fonts'), core=coreSrc(), sbc=document.getElementById('sbclient');
  const js=x=>JSON.stringify(x).replace(/</g,'\\u003c'); const refs=new Set(), imgs={}, videos={}, snd={};
  seSceneRefs(S0,refs); S.layers.forEach(L=>{ [L._c].concat(L._items||[]).forEach(c=>{ if(!c) return; cfgRefs(c,refs); ((c._prof||{}).nets||[]).forEach(n=>n.icon&&refs.add(n.icon)); }); });
  refs.forEach(k2=>{ const u=assetGet(k2); if(!u) return; if(/^data:image/.test(u)) imgs[k2]=u; else if(/^data:video/.test(u)) videos[k2]=u; else if(/^data:audio/.test(u)) snd[k2]=u; });
  S.layers.forEach(L=>{ if(L._c&&L._c.kind==='sc_alertas'){ Object.values((L._c._A||{}).types||{}).forEach(ty=>{ if(ty&&ty.snd==='file'&&ty.file){ const u=assetGet(ty.file); if(u) snd[ty.file]=u; } }); } });
  const live=S.layers.some(L=>L._c&&((ELEMENTS[L._c.kind]||{}).live||(L.beh||{}).mode==='events'));
  const embed=embedPasswords();
  const DATA={S, imgs, videos, snd, photo:photo?photo.src:'', ...mascotExport(), mascotShape:mascotShapeNow(),
    pre:opt.pre||null, fonts:{}, live, obsws:S.layers.some(L=>L._c&&(ELEMENTS[L._c.kind]||{}).obsAudio)?Object.assign({},obsCfg,{password:embed?obsCfg.password:''}):null, cal:S.dyn?cal:null, sb:live?{host:sbCfg.host,port:+sbCfg.port||8080,endpoint:sbCfg.endpoint||'/',password:embed?sbCfg.password:'',src:sbCfg.src||'auto',chat:S.layers.some(L=>L._c&&(ELEMENTS[L._c.kind]||{}).chat)}:null};
  S.layers.forEach(L=>{ const c=L._c; if(c&&c.fontFile&&c.fontName){ const u=assetGet(c.fontFile); if(u) DATA.fonts[c.fontName]=u; } });
  const usedF=[...new Set(S.layers.map(L=>L._c?L._c.font:(L.p||{}).font).filter(Boolean))];
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc(S0.name)+' · Choky Studio</title>'+(fonts?'<style>'+fonts.textContent+'</style>':'')+
    '<style>html,body{margin:0;background:transparent;overflow:hidden}canvas{position:fixed;inset:0;width:100vw;height:100vh}</style>'+(S0.layers.some(L=>L.c&&(L.c.kind==='texto3d'||L.c.kind==='logo3d'))&&document.getElementById('three')?'<script>'+document.getElementById('three').textContent+'<\/script>':'')+'</head><body><canvas id="c"></canvas>'+
    (live&&sbc?'<script>'+sbc.textContent+'<\/script>':'')+'<script>'+core+'<\/script><script>const DATA='+js(DATA)+';'+
    '(async()=>{try{await Promise.all('+js(usedF)+'.flatMap(f=>[500,700,800,900].map(w=>document.fonts.load(w+" 30px \\""+f+"\\""))));}catch(e){}})();'+
    '('+scenePlayer.toString()+')();<\/script></body></html>'; }
function seObsNow(){ const S=SC.S; run(`Escena_${plain(S.name)||'escena'}_OBS.html`, async n=>{ await seLoadAll(S); await deliver(n, sceneObsHTML(S));
  say('scSt',`En OBS: fuente de navegador de ${S.W} × ${S.H}${S.v?` (vertical: ${S.v.W} × ${S.v.H} con #vertical)`:''}.`); }); }
document.querySelector('[data-page="escenas"]').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||!SC.S) return;
  if(b.id==='scObs') seObsNow(); if(b.id==='scVid') seVideoNow(); if(b.id==='scPng') sePngNow(); });
document.querySelector('[data-page="escenas"]').addEventListener('input',e=>{ const t=e.target; if(t.dataset.sc!=='exp') return; seExpSave();
  if(t.tagName==='SELECT'||t.type==='checkbox') seExpPanel(); });
Object.assign(window.__sc,{obsHTML:()=>sceneObsHTML(SC.S),videoJob:o=>seVideoJob(SC.S,o),runtime:()=>sePrepRuntime(seRuntimeScene(SC.S)),loadAll:()=>seLoadAll(SC.S)});
