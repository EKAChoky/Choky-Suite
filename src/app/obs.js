// ---------- modo OBS (un elemento o una lista) ----------
// obsPlayer se copia tal cual dentro del .html (toString): solo usa el motor (core), ROWS, OBS, CAL, EXTRA y StreamerbotClient.
// OBS = {id, mode, every, first, once, onShow, dyn, persist (siempre visible), live (Streamer.bot), sb}
function obsPlayer(){
  const cv=document.getElementById('c'), ctx=cv.getContext('2d'); let ac=null, busy=false; const synthC={}, fileC={}, imgs=[], waiting=[];
  if(ROWS.some(r=>r.cfg.kind==='destacado')) destacadoEscucharOBS();
  if(ROWS.some(r=>r.cfg.kind==='prediccion')) prediccionEscucharOBS();
  function fit(){ const r=window.devicePixelRatio||1; cv.width=Math.round(innerWidth*r); cv.height=Math.round(innerHeight*r); ctx.clearRect(0,0,cv.width,cv.height); }
  addEventListener('resize',fit); fit();
  ROWS.forEach((r,i)=>{ if(r.photo){ const im=new Image(); im.onload=()=>{ imgs[i]=im; }; im.src=r.photo; } });
  Object.entries(EXTRA.imgs||{}).forEach(([k,u])=>{ const im=new Image(); im.onload=()=>{ ASSET_IMGS[k]=im; }; im.src=u; animLoad(k,u,1600); });
  Object.entries(EXTRA.fonts||{}).forEach(([n,u])=>{ try{ const ff=new FontFace(n,'url('+u+')'); ff.load().then(f2=>document.fonts.add(f2)).catch(()=>{}); }catch(e){} });
  if(EXTRA.mascotShape) MASCOT_SHAPE=EXTRA.mascotShape;
  mascotLoad(EXTRA);
  function b64buf(u){ const b=atob(u.split(',')[1]), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a.buffer; }
  function getAC(){ if(!ac){ try{ ac=new AudioContext({sampleRate:SR}); }catch(e){ try{ ac=new AudioContext(); }catch(e2){} } } return ac; }
  async function bufOf(r,i,e,name){ const a=getAC(); if(!a||!name||name==='none') return null;
    if(name==='file'){ const u=r.snd&&r.snd[e]; if(!u) return null; if(!fileC[i+e]){ try{ fileC[i+e]=await a.decodeAudioData(b64buf(u)); }catch(err){ return null; } } return fileC[i+e]; }
    if(!synthC[name]){ const d=synth(name), b=a.createBuffer(1,d.length,SR); b.copyToChannel(d,0); synthC[name]=b; } return synthC[name]; }
  let simDate=null;
  function hashCmds(){ const o={test:false,next:false}; hashCommands().forEach(p=>{
    const m=/^date-(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(p); if(m) simDate=new Date(+m[1],m[2]-1,+m[3]); if(p==='test') o.test=true; if(p==='next') o.next=true; }); return o; }
  const SKEY='botonesOBS_'+OBS.id; let st={pos:0,bag:[],last:-1}; const played=new Set();
  try{ Object.assign(st, JSON.parse(localStorage.getItem(SKEY)||'{}')); }catch(e){}
  const saveSt=()=>{ try{ localStorage.setItem(SKEY,JSON.stringify(st)); }catch(e){} };
  // datos en vivo (último follow, meta…) que sobreviven a recargar la fuente
  const LKEY='chokyLIVE_'+OBS.id; try{ Object.assign(LIVE, JSON.parse(localStorage.getItem(LKEY)||'{}')); }catch(e){}
  const saveLive=()=>{ try{ localStorage.setItem(LKEY,JSON.stringify(LIVE)); }catch(e){} };
  function pickNext(){ const n=ROWS.length; if(!n) return -1; if(OBS.once && played.size>=n) return -1; let i;
    if(OBS.mode==='shuffle'){ st.bag=(st.bag||[]).filter(j=>j<n&&!(OBS.once&&played.has(j)));
      if(!st.bag.length){ st.bag=[...Array(n).keys()].filter(j=>!(OBS.once&&played.has(j))); for(let j=st.bag.length-1;j>0;j--){ const r=Math.floor(Math.random()*(j+1)); [st.bag[j],st.bag[r]]=[st.bag[r],st.bag[j]]; }
        if(st.bag.length>1&&st.bag[0]===st.last) st.bag.push(st.bag.shift()); } i=st.bag.shift(); }
    else if(OBS.mode==='random'){ const c=[...Array(n).keys()].filter(j=>!(OBS.once&&played.has(j))); i=c[Math.floor(Math.random()*c.length)]; }
    else { i=((st.pos%n)+n)%n; if(OBS.once){ let g=0; while(played.has(i)&&g++<n) i=(i+1)%n; } st.pos=(i+1)%n; }
    st.last=i; played.add(i); saveSt(); return i; }
  async function playRow(i, ev){ if(busy){ waiting.push([i,ev]); return; } busy=true; const r=ROWS[i]; let c=Object.assign({},r.cfg);
    if(c.kind==='shoutout'&&c.randomTheme){
      const pool=Object.keys(THEMES).filter(id=>id!=='none'&&THEMES[id].grad);
      if(pool.length) c.tema=pool[Math.floor(Math.random()*pool.length)];
    } else if(OBS.dyn){ const h=holidayFor(CAL, simDate||new Date()); if(h) c=applyHoliday(c,h); }
    c._photo=imgs[i]||null; c._live=true; if(ev) c._ev=ev; if(OBS.persist) c._persist=true;
    window.__ultimo={fila:i,tema:c.tema,plat:c.plat,kind:c.kind||'sub',user:ev&&ev.user}; (window.__plays=window.__plays||[]).push(window.__ultimo);
    const a=getAC(); if(a&&a.state!=='running'){ try{ await a.resume(); }catch(e){} }
    const D=elDur(c); c._cue=()=>{ cueSnd(r,i,c); }; await cueSnd(r,i,c);
    const t0=performance.now()+50;
    const step=now=>{ const elapsed=Math.max(0,(now-t0)/1000);
      const t=OBS.persist&&ambientLoop(c)?elapsed%D:elapsed;
      if(t>D){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); busy=false;
        if(waiting.length){ const [j,e2]=waiting.shift(); setTimeout(()=>playRow(j,e2),400); } return; }
      elDraw(ctx,cv.width,cv.height,Math.max(0,t),c,true); requestAnimationFrame(step); };
    requestAnimationFrame(step); }
  // sonidos de un elemento (v4.3.2: también los pide el Saludo cuando entra otro saludo con varios a la vez)
  async function cueSnd(r,i,c){ const a=getAC(); const bufs=[]; for(const [e,t,rt] of elCues(c)){ const b=await bufOf(r,i,e,c['s_'+e]), v=+c['v_'+e]; if(b&&v>0) bufs.push([b,v,t,rt||1]); }
    if(a){ const base=a.currentTime+0.05; bufs.forEach(([b,v,t,rt])=>{ const s=a.createBufferSource(), g=a.createGain(); s.buffer=b; if(rt&&rt!==1) s.playbackRate.value=rt; g.gain.value=v; s.connect(g).connect(a.destination); s.start(base+t); }); }
    (window.__cues=window.__cues||[]).push(c.kind); }
  function play(){ if(busy) return; const i=pickNext(); if(i>=0) playRow(i); }
  let timer=null;
  function schedule(min){ clearTimeout(timer); if(OBS.persist||!(OBS.every>0)) return; timer=setTimeout(function tick(){ play(); timer=setTimeout(tick, OBS.every*60000); }, Math.max(0.05,min)*60000); }
  schedule(OBS.first);
  function onHash(){ const h=hashCmds(); if(h.next){ setTimeout(play,300); schedule(OBS.every); } else if(h.test) setTimeout(()=>{ const i=ROWS.findIndex(r=>{ const el=elOf(r.cfg); return el.sample; });
      if(i>=0 && !OBS.persist) playRow(i, elOf(ROWS[i].cfg).sample); else play(); },500); }
  onHash(); addEventListener('hashchange',onHash);
  if (OBS.onShow && !OBS.persist) addEventListener('obsSourceVisibleChanged', e=>{ if(e.detail && e.detail.visible) play(); });
  if (OBS.persist) setTimeout(()=>playRow(0),300);
  else if (ROWS.length && elOf(ROWS[0].cfg).autoplay) setTimeout(()=>playRow(0),900);   // v4.3: Créditos: empiezan al cargar la fuente
  // Streamer.bot: actualiza los datos en vivo y dispara los elementos que reaccionan a eventos (shoutout…)
  function live(ev){ ROWS.forEach((r,i)=>{ const el=elOf(r.cfg); if(el.onLive) el.onLive(r.cfg,ev,LIVE); if(el.trigger&&el.trigger(r.cfg,ev)&&!(busy&&r.cfg.kind==='comandos')) playRow(i,ev); }); saveLive(); }
  window.__sb='off';
  // v4.8: Mascota reactiva → nivel del micro desde OBS (obs-websocket v5); sin OBS se queda en reposo
  if (OBS.obsws){ const want=ROWS.map(r=>r.cfg).find(c=>elOf(c).obsAudio)||{}; window.__obsws='off';
    obsConnect(OBS.obsws,{ onLevels:ins=>{ const p=obsPickInput(ins,want.rx_input); if(p) rxFeed(p.mul,'obs'); window.__obsLv=p?p.mul:0; }, onStatus:s=>{ window.__obsws=s; showOverlayAuth('OBS',s); } }); }
  if (OBS.live && typeof StreamerbotClient!=='undefined') sbConnect(OBS.sb||{}, { onEvent:ev=>live(ev),
    onCommand:cmd=>{ live(Object.assign({},cmd,{kind:cmd.choky,user:sbText(cmd.user||'',60)})); },
    onStatus:s=>{ window.__sb=s; showOverlayAuth('Streamer.bot',s); } });
}
function obsHTML(rows, o){
  if(o.id?.startsWith('kit_')&&rows.length===1&&ambientLoop(rows[0].cfg)) o={...o,persist:true};
  const fonts=document.getElementById('fonts'), core=coreSrc(), sbc=document.getElementById('sbclient');
  const js=x=>JSON.stringify(x).replace(/</g,'\\u003c');
  const cf=document.getElementById('cfonts'), used=new Set(rows.map(r=>r.cfg.fuente).filter(Boolean)), cfonts=cf?[...cf.textContent.matchAll(/\/\*@font ([^*]+)\*\/([\s\S]*?)\/\*@end\*\//g)].filter(m=>used.has(m[1])).map(m=>m[2]).join('\n'):'';
  const head = fonts ? '<style>'+fonts.textContent+cfonts+'</style>' : '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Rajdhani:wght@500;700&family=Roboto:wght@500;700&family=Orbitron:wght@500;700;800&family=Montserrat:wght@500;700;800&family=Poppins:wght@500;700;800&display=swap" rel="stylesheet">';
  // imágenes de los elementos (img_*, iconos de redes) y la mascota, solo si alguna fila es de las pestañas nuevas
  const extra={imgs:{}, mascot:''}, keys=new Set(); rows.forEach(r=>{ cfgRefs(r.cfg,keys); ((r.cfg._prof||{}).nets||[]).forEach(n=>n.icon&&keys.add(n.icon)); });
  keys.forEach(k=>{ const u=assetGet(k); if(u&&/^data:image/.test(u)) extra.imgs[k]=u; });
  extra.mascotShape=mascotShapeNow(); extra.fonts={}; rows.forEach(r=>{ if(r.cfg.fontFile&&r.cfg.fontName){ const u=assetGet(r.cfg.fontFile); if(u) extra.fonts[r.cfg.fontName]=u; } });
  if(rows.some(r=>r.cfg.kind&&r.cfg.kind!=='sub')) Object.assign(extra,mascotExport());
  const byChat=c=>c.kind==='comandos'&&c.chatCommand;
  if(rows.length===1 && o.id?.startsWith('kit_')){
    const c=rows[0].cfg;
    if(['top','eventos'].includes(c.kind)&&c.displayMode) o={...o,persist:c.displayMode==='always'};
  }
  const live=rows.some(r=>byChat(r.cfg)) || !!o.live || rows.some(r=>(ELEMENTS[r.cfg.kind]||{}).live);
  const embed=embedPasswords();
  const obsws=rows.some(r=>(ELEMENTS[r.cfg.kind]||{}).obsAudio)?Object.assign({},obsCfg,{password:embed?obsCfg.password:''}):undefined;
  const O=Object.assign({},o,{live, obsws, sb:live?{host:sbCfg.host,port:+sbCfg.port||8080,endpoint:sbCfg.endpoint||'/',password:embed?sbCfg.password:'',src:sbCfg.src||'auto',chat:rows.some(r=>r.cfg.kind==='comandos'?byChat(r.cfg):(ELEMENTS[r.cfg.kind]||{}).chat)}:undefined});
  const extraHead=[...new Set(rows.map(r=>{ const E=ELEMENTS[r.cfg.kind]; try{ return E&&E.obsHead?E.obsHead(r.cfg):''; }catch(e){ return ''; } }))].join('');
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Choky Studio · OBS</title>'+head+extraHead+
    '<style>html,body{margin:0;background:transparent;overflow:hidden}canvas{position:fixed;inset:0;width:100vw;height:100vh}</style></head><body><canvas id="c"></canvas>'+
    (live&&sbc?'<script>'+sbc.textContent+'<\/script>':'')+
    '<script>'+core+'<\/script><script>const ROWS='+js(rows)+';const OBS='+js(O)+';const CAL='+js(o.dyn?cal:[])+';const EXTRA='+js(extra)+';'+
    '(async()=>{try{const fs=[...new Set(ROWS.map(r=>r.cfg.font))];await Promise.all(fs.flatMap(f=>[500,700,800].map(w=>document.fonts.load(w+" 30px \\""+f+"\\""))));}catch(e){}})();'+
    '('+obsPlayer.toString()+')();<\/script></body></html>';
}
$('obsBtn').addEventListener('click',()=>run(`${slug()}_OBS.html`, async n=>{
  const snd={}; EVS.forEach(([e])=>{ if(cfg['s_'+e]==='file' && userURL[e]) snd[e]=userURL[e]; });
  await deliver(n, obsHTML([{cfg:Object.assign(cleanCfg(cfg),{_photoShape:photoShapeNow()}), photo:photo?photo.src:'', snd}], {id:'single',mode:'order',every:+cfg.obsEvery||0,first:+cfg.obsFirst||0,once:false,onShow:!!cfg.obsShow,dyn:!!cfg.obsDyn})); }));
$('lObs').addEventListener('click',()=>{ const rows=list.rows.filter(r=>r.on); if(!rows.length){ say('lStatus','La lista no tiene filas activas.'); return; }
  const lname=list.name||'lista';
  run(`${plain(lname)||'lista'}_OBS_lista.html`, async n=>{
    await deliver(n, obsHTML(obsRows(rows.map(r=>r.snap)), {id:'list_'+hashStr(lname+'|'+rows.map(r=>r.id).join(',')),mode:list.mode,every:+list.every||0,first:+list.first||0,once:!!list.once,onShow:!!cfg.obsShow,dyn:!!cfg.obsDyn})); }); });
