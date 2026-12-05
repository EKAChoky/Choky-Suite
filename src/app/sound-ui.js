// ---------- sonido ----------
let ac = null; const synthCache = {}, userBuf = {}, userURL = {}, userName = {};
JAR_SND.trackAudio = lifeTrackAudio;
function getAC(){
  if (!ac){
    try{ ac=new (window.AudioContext||window.webkitAudioContext)({sampleRate:SR}); }
    catch(e){ ac=new AudioContext(); }
    lifeTrackAudio(ac);
    if (!tabUsesAudio(curTab)) ac.suspend().catch(()=>{});
  }
  return ac;
}
const tabSounds = new Set();
function tabUsesAudio(id){ return TAB_PREVIEW.has(id) || (id === 'escenas' && SC.snd); }
function resumeTabAudio(){
  if (ac && tabUsesAudio(curTab) && ac.state !== 'closed') return ac.resume().catch(()=>{});
  return Promise.resolve();
}
function unlockTabAudio(){
  if (tabUsesAudio(curTab)){ getAC(); return resumeTabAudio(); }
  return Promise.resolve();
}
function suspendTabAudio(){
  for (const stop of tabSounds) stop();
  if (ac && ac.state !== 'closed') ac.suspend().catch(()=>{});
  // La jarra vuelve a activar su contexto cuando suena otra moneda.
  const jar = JAR_SND.ac;
  if (jar && jar.state !== 'closed') jar.suspend().catch(()=>{});
}
document.addEventListener('pointerdown', e=>{ if (!e.target.closest?.('#side .tab')) unlockTabAudio(); });
function synthBuf(name){ if(!synthCache[name]){ const d=synth(name), b=getAC().createBuffer(1,d.length,SR); b.copyToChannel(d,0); synthCache[name]=b; } return synthCache[name]; }
function bufFor(c,ub,e){ const name=c['s_'+e]; if(!name||name==='none') return null; if(name==='file') return ub[e]||null; return synthBuf(name); }
const curJob = ()=> curTab==='alertas' ? alertJob() : (typeof KIT!=='undefined'&&KIT[curTab]) ? KIT[curTab].job() : ({cfg:Object.assign({},cfg,{_photoShape:photoShapeNow()}), ub:userBuf});
function events(job){ const c=job.cfg, ev=elCues(c).map(([e,t,rate])=>({e,t,rate:rate||1})); return ev.map(o=>({...o,buf:bufFor(c,job.ub,o.e),vol:+c['v_'+o.e]})).filter(o=>o.buf&&o.vol>0); }
function playNow(buf,vol,rate){
  if (!tabUsesAudio(curTab) || ac?.state !== 'running') return;
  const s=ac.createBufferSource(), g=ac.createGain();
  s.buffer=buf; if(rate&&rate!==1) s.playbackRate.value=rate;
  g.gain.value=vol; s.connect(g).connect(ac.destination);
  function finish(){ s.onended=null; tabSounds.delete(stop); s.disconnect(); g.disconnect(); }
  function stop(){ try{ s.stop(); }finally{ finish(); } }
  s.onended=finish;
  s.start();
  tabSounds.add(stop);
}
async function mixAudio(segs,total,extra){ // segs = [{job, t0}] → AudioBuffer estéreo 48 kHz (o null si no hay sonidos); extra = un audio entero desde 0 s (v4.8: «Exportar con mi audio»)
  const all=[]; segs.forEach(s=>events(s.job).forEach(x=>all.push({...x,t:x.t+s.t0}))); if(extra) all.push({buf:extra,vol:1,t:0,rate:1}); if(!all.length) return null;
  const o=new OfflineAudioContext(2,Math.ceil(total*SR),SR);
  all.forEach(x=>{ const s=o.createBufferSource(), g=o.createGain(); s.buffer=x.buf; if(x.rate&&x.rate!==1) s.playbackRate.value=x.rate; g.gain.value=x.vol; s.connect(g).connect(o.destination); s.start(x.t); });
  return o.startRendering(); }
function toWav(ab){ const L=ab.getChannelData(0), R=ab.numberOfChannels>1?ab.getChannelData(1):L, n=L.length, b=new DataView(new ArrayBuffer(44+n*4));
  const w=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF'); b.setUint32(4,36+n*4,true); w(8,'WAVE'); w(12,'fmt '); b.setUint32(16,16,true); b.setUint16(20,1,true); b.setUint16(22,2,true);
  b.setUint32(24,SR,true); b.setUint32(28,SR*4,true); b.setUint16(32,4,true); b.setUint16(34,16,true); w(36,'data'); b.setUint32(40,n*4,true);
  for(let i=0;i<n;i++){ b.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true); b.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true); }
  return new Blob([b.buffer],{type:'audio/wav'}); }
async function loadUser(e,url,name){ userURL[e]=url; userName[e]=name||'propio'; try{ const r=await fetch(url); userBuf[e]=await getAC().decodeAudioData(await r.arrayBuffer()); $('n_'+e).textContent='Archivo: '+(name||'propio'); }catch(err){ $('n_'+e).textContent='No se pudo leer ese audio.'; } }
EVS.forEach(([e])=>{
  $('s_'+e).addEventListener('change',()=>{ if($('s_'+e).value==='file' && !userBuf[e]) $('f_'+e).click(); });
  $('f_'+e).addEventListener('change',ev=>{ const f=ev.target.files[0]; if(!f) return; const r=new FileReader();
    r.onload=()=>{ loadUser(e,r.result,f.name); try{ localStorage.setItem('subBtnSnd_'+e,JSON.stringify({n:f.name,u:r.result})); }catch(err){} }; r.readAsDataURL(f); });
  try{ const sv=JSON.parse(localStorage.getItem('subBtnSnd_'+e)||'null'); if(sv) loadUser(e,sv.u,sv.n); }catch(err){}
});
$('snds').addEventListener('click',ev=>{ const b=ev.target.closest('[data-test]'); if(!b) return; const e=b.dataset.test, tab=curTab;
  unlockTabAudio().then(()=>{ if(curTab!==tab) return; const buf=bufFor(cfg,userBuf,e); if(buf) playNow(buf,+cfg['v_'+e]); else if(cfg['s_'+e]==='file') $('f_'+e).click(); }); });
$('wav').addEventListener('click',()=>{ if(!events(curJob()).length){ status('No hay sonidos activados.'); return; }
  run(`${slug()}_audio.wav`, async n=>{ const D=elDur(cfg); await deliver(n, toWav(await mixAudio([{job:curJob(),t0:0}],D))); }); });

