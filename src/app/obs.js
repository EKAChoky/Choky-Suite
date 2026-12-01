// ---------- modo OBS (un botón o una lista) ----------
const PLAYER = `
const cv=document.getElementById('c'), ctx=cv.getContext('2d'); let ac=null, busy=false; const synthC={}, fileC={}, imgs=[];
function fit(){ const r=window.devicePixelRatio||1; cv.width=Math.round(innerWidth*r); cv.height=Math.round(innerHeight*r); ctx.clearRect(0,0,cv.width,cv.height); }
addEventListener('resize',fit); fit();
ROWS.forEach((r,i)=>{ if(r.photo){ const im=new Image(); im.onload=()=>{ imgs[i]=im; }; im.src=r.photo; } });
function b64buf(u){ const b=atob(u.split(',')[1]), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a.buffer; }
function getAC(){ if(!ac){ try{ ac=new AudioContext({sampleRate:SR}); }catch(e){ try{ ac=new AudioContext(); }catch(e2){} } } return ac; }
async function bufOf(r,i,e,name){ const a=getAC(); if(!a||!name||name==='none') return null;
  if(name==='file'){ const u=r.snd&&r.snd[e]; if(!u) return null; if(!fileC[i+e]){ try{ fileC[i+e]=await a.decodeAudioData(b64buf(u)); }catch(err){ return null; } } return fileC[i+e]; }
  if(!synthC[name]){ const d=synth(name), b=a.createBuffer(1,d.length,SR); b.copyToChannel(d,0); synthC[name]=b; } return synthC[name]; }
let simDate=null;
function hashCmds(){ const o={test:false,next:false}; decodeURIComponent(location.hash.slice(1)).split(/[&,;#]/).filter(Boolean).forEach(p=>{
  const m=/^date-(\\d{4})-(\\d{1,2})-(\\d{1,2})$/.exec(p); if(m) simDate=new Date(+m[1],m[2]-1,+m[3]); if(p==='test') o.test=true; if(p==='next') o.next=true; }); return o; }
const SKEY='botonesOBS_'+OBS.id; let st={pos:0,bag:[],last:-1}; const played=new Set();
try{ Object.assign(st, JSON.parse(localStorage.getItem(SKEY)||'{}')); }catch(e){}
const saveSt=()=>{ try{ localStorage.setItem(SKEY,JSON.stringify(st)); }catch(e){} };
function pickNext(){ const n=ROWS.length; if(!n) return -1; if(OBS.once && played.size>=n) return -1; let i;
  if(OBS.mode==='shuffle'){ st.bag=(st.bag||[]).filter(j=>j<n&&!(OBS.once&&played.has(j)));
    if(!st.bag.length){ st.bag=[...Array(n).keys()].filter(j=>!(OBS.once&&played.has(j))); for(let j=st.bag.length-1;j>0;j--){ const r=Math.floor(Math.random()*(j+1)); [st.bag[j],st.bag[r]]=[st.bag[r],st.bag[j]]; }
      if(st.bag.length>1&&st.bag[0]===st.last) st.bag.push(st.bag.shift()); } i=st.bag.shift(); }
  else if(OBS.mode==='random'){ const c=[...Array(n).keys()].filter(j=>!(OBS.once&&played.has(j))); i=c[Math.floor(Math.random()*c.length)]; }
  else { i=((st.pos%n)+n)%n; if(OBS.once){ let g=0; while(played.has(i)&&g++<n) i=(i+1)%n; } st.pos=(i+1)%n; }
  st.last=i; played.add(i); saveSt(); return i; }
async function play(){ if(busy) return; const i=pickNext(); if(i<0) return; busy=true; const r=ROWS[i]; let c=Object.assign({},r.cfg);
  if(OBS.dyn){ const h=holidayFor(CAL, simDate||new Date()); if(h) c=applyHoliday(c,h); }
  c._photo=imgs[i]||null; window.__ultimo={fila:i,tema:c.tema,plat:c.plat};
  const a=getAC(); if(a&&a.state!=='running'){ try{ await a.resume(); }catch(e){} }
  const tl=timeline(+c.dur,c.bell), ev=[['in',0.02],['click',tl.click]]; if(c.bell) ev.push(['bell',tl.bellT]);
  const bufs=[]; for(const [e,t] of ev){ const b=await bufOf(r,i,e,c['s_'+e]), v=+c['v_'+e]; if(b&&v>0) bufs.push([b,v,t]); }
  if(a){ const base=a.currentTime+0.05; bufs.forEach(([b,v,t])=>{ const s=a.createBufferSource(), g=a.createGain(); s.buffer=b; g.gain.value=v; s.connect(g).connect(a.destination); s.start(base+t); }); }
  const t0=performance.now()+50;
  const step=now=>{ const t=(now-t0)/1000; if(t>tl.D){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); busy=false; return; }
    draw(ctx,cv.width,cv.height,Math.max(0,t),c,true); requestAnimationFrame(step); };
  requestAnimationFrame(step); }
let timer=null;
function schedule(min){ clearTimeout(timer); if(!(OBS.every>0)) return; timer=setTimeout(function tick(){ play(); timer=setTimeout(tick, OBS.every*60000); }, Math.max(0.05,min)*60000); }
schedule(OBS.first);
function onHash(){ const h=hashCmds(); if(h.next){ setTimeout(play,300); schedule(OBS.every); } else if(h.test) setTimeout(play,500); }
onHash(); addEventListener('hashchange',onHash);
if (OBS.onShow) addEventListener('obsSourceVisibleChanged', e=>{ if(e.detail && e.detail.visible) play(); });
`;
function obsHTML(rows, o){
  const fonts=document.getElementById('fonts'), core=document.getElementById('core').textContent;
  const js=x=>JSON.stringify(x).replace(/</g,'\\u003c');
  const head = fonts ? '<style>'+fonts.textContent+'</style>' : '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Rajdhani:wght@500;700&family=Roboto:wght@500;700&family=Orbitron:wght@500;700;800&family=Montserrat:wght@500;700;800&family=Poppins:wght@500;700;800&display=swap" rel="stylesheet">';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Botón OBS</title>'+head+
    '<style>html,body{margin:0;background:transparent;overflow:hidden}canvas{position:fixed;inset:0;width:100vw;height:100vh}</style></head><body><canvas id="c"></canvas>'+
    '<script>'+core+'<\/script><script>const ROWS='+js(rows)+';const OBS='+js(o)+';const CAL='+js(o.dyn?cal:[])+';'+
    '(async()=>{try{const fs=[...new Set(ROWS.map(r=>r.cfg.font))];await Promise.all(fs.flatMap(f=>[500,700,800].map(w=>document.fonts.load(w+" 30px \\""+f+"\\""))));}catch(e){}})();'+PLAYER+'<\/script></body></html>';
}
$('obsBtn').addEventListener('click',()=>run(`${slug()}_OBS.html`, async n=>{
  const snd={}; EVS.forEach(([e])=>{ if(cfg['s_'+e]==='file' && userURL[e]) snd[e]=userURL[e]; });
  await deliver(n, obsHTML([{cfg:cleanCfg(cfg), photo:photo?photo.src:'', snd}], {id:'single',mode:'order',every:+cfg.obsEvery||0,first:+cfg.obsFirst||0,once:false,onShow:!!cfg.obsShow,dyn:!!cfg.obsDyn})); }));
$('lObs').addEventListener('click',()=>{ const rows=list.rows.filter(r=>r.on); if(!rows.length){ say('lStatus','La lista no tiene filas activas.'); return; }
  const lname=list.name||'lista';
  run(`${plain(lname)||'lista'}_OBS_lista.html`, async n=>{
    const data=rows.map(r=>{ const sn=asSnap(r.snap), snd={}; Object.entries(sn.snd||{}).forEach(([e,v])=>{ const u=assetGet(v.k); if(u) snd[e]=u; });
      return {cfg:Object.assign({},DEF,sn.cfg), photo:sn.photo?assetGet(sn.photo):'', snd}; });
    await deliver(n, obsHTML(data, {id:'list_'+hashStr(lname+'|'+rows.map(r=>r.id).join(',')),mode:list.mode,every:+list.every||0,first:+list.first||0,once:!!list.once,onShow:!!cfg.obsShow,dyn:!!cfg.obsDyn})); }); });

