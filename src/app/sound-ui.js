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
const curJob = ()=> curTab==='alertas' ? alertJob() : curTab==='maps' ? routeJob : (typeof KIT!=='undefined'&&KIT[curTab]) ? KIT[curTab].job() : ({cfg:Object.assign({},cfg,{_photoShape:photoShapeNow()}), ub:userBuf});
function events(job){ const c=job.cfg, E=elOf(c); if(E.audioEvents) return E.audioEvents(job);
  const ev=elCues(c).map(([e,t,rate])=>({e,t,rate:rate||1})); return ev.map(o=>({...o,buf:bufFor(c,job.ub,o.e),vol:+c['v_'+o.e]})).filter(o=>o.buf&&o.vol>0); }
// Conserva el volumen persistido como única fuente de verdad. Solo se recuerda el valor para reactivar el canal.
const previewUnmute = new Map();
function previewSoundKey(channel){
  const kind=curTab==='alertas'?alPv.kind:KIT[curTab]?.cfg().kind||curTab;
  return JSON.stringify([curTab,kind,curTab==='contador'?'main':channel]);
}
function updatePreviewVolume(input,remember){
  const value=+input.value/(input.max==='100'?100:1), key=previewSoundKey(input.dataset.audioVolume);
  if(remember&&value>0) previewUnmute.set(key,+input.value);
  const row=input.parentElement;
  row.querySelector('output').value=Math.round(value*100)+' %';
  row.querySelector('button').setAttribute('aria-pressed',String(value===0));
  if(remember) for(const stop of tabSounds) if(stop.key===key) stop.gain.value=value;
}
function syncPreviewAudio(){
  const editors=$('pvAudioEditors');
  let visible=null;
  for(const editor of editors.children){
    editor.hidden=editor.dataset.audioTab!==curTab||!editor.querySelector('[data-audio-volume]');
    if(!editor.hidden) visible=editor;
  }
  const panel=$('pvAudio'), hidden=!visible&&curTab!=='meme';
  if(visible) for(const input of visible.querySelectorAll('[data-audio-volume]')){
    if(!input.parentElement.classList.contains('pv-volume')){
      const row=document.createElement('div');
      row.className='pv-volume';
      input.before(row);
      row.append(input);
      row.insertAdjacentHTML('beforeend','<output></output><button type="button" data-audio-mute>Silenciar</button>');
      row.querySelector('button').setAttribute('aria-label',(input.getAttribute('aria-label')||'Volumen')+': silenciar');
    }
    updatePreviewVolume(input,false);
  }
  if(panel.hidden!==hidden){ panel.hidden=hidden; if(typeof layFit==='function') layFit(); }
}
$('pvAudio').addEventListener('input',e=>{
  if(e.target.matches('[data-audio-volume]')) updatePreviewVolume(e.target,true);
});
$('pvAudio').addEventListener('click',e=>{
  const button=e.target.closest('[data-audio-mute]');
  if(!button) return;
  const input=button.parentElement.querySelector('input');
  const key=previewSoundKey(input.dataset.audioVolume);
  if(+input.value>0){ previewUnmute.set(key,+input.value); input.value='0'; }
  else input.value=previewUnmute.get(key)??(input.max==='100'?80:0.8);
  input.dispatchEvent(new Event('input',{bubbles:true}));
});
function playNow(buf,vol,rate,key){
  if (!tabUsesAudio(curTab) || ac?.state !== 'running') return;
  const s=ac.createBufferSource(), g=ac.createGain();
  s.buffer=buf; if(rate&&rate!==1) s.playbackRate.value=rate;
  g.gain.value=vol; s.connect(g).connect(ac.destination);
  function finish(){ s.onended=null; tabSounds.delete(stop); s.disconnect(); g.disconnect(); }
  function stop(){ try{ s.stop(); }finally{ finish(); } }
  s.onended=finish;
  s.start();
  stop.key=key; stop.gain=g.gain;
  tabSounds.add(stop);
}
async function mixAudio(segs,total,extra){ // segs = [{job, t0}] → AudioBuffer estéreo 48 kHz (o null si no hay sonidos); extra = un audio entero desde 0 s (v4.8: «Exportar con mi audio»)
  const all=[]; segs.forEach(s=>events(s.job).forEach(x=>all.push({...x,t:x.t+s.t0}))); if(extra) all.push({buf:extra,vol:1,t:0,rate:1}); if(!all.length) return null;
  const o=new OfflineAudioContext(2,Math.ceil(total*SR),SR);
  all.forEach(x=>{ const s=o.createBufferSource(), g=o.createGain(); s.buffer=x.buf; if(x.rate&&x.rate!==1) s.playbackRate.value=x.rate; g.gain.value=x.vol; s.connect(g).connect(o.destination);
    if(x.length===undefined) s.start(x.t);
    else s.start(x.t,x.offset,x.length);
  });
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
    r.onload=()=>{ loadUser(e,r.result,f.name); try{ localStorage.setItem(projectEditorKey('subBtnSnd_'+e),JSON.stringify({n:f.name,u:r.result})); }catch(err){} }; r.readAsDataURL(f); });
  try{ const sv=JSON.parse(localStorage.getItem('subBtnSnd_'+e)||'null'); if(sv) loadUser(e,sv.u,sv.n); }catch(err){}
});
$('snds').addEventListener('click',ev=>{ const b=ev.target.closest('[data-test]'); if(!b) return; const e=b.dataset.test, tab=curTab;
  unlockTabAudio().then(()=>{ if(curTab!==tab) return; const buf=bufFor(cfg,userBuf,e); if(buf) playNow(buf,+cfg['v_'+e],1,previewSoundKey(e)); else if(cfg['s_'+e]==='file') $('f_'+e).click(); }); });
$('wav').addEventListener('click',()=>{ if(!events(curJob()).length){ status('No hay sonidos activados.'); return; }
  run(`${slug()}_audio.wav`, async n=>{ const D=elDur(cfg); await deliver(n, toWav(await mixAudio([{job:curJob(),t0:0}],D))); }); });

