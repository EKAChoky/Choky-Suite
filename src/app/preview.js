// ---------- vista previa ----------
const cv=$('cv'), ctx=cv.getContext('2d'); let playing=true, t0=performance.now(), tt=0, busy=false, lastT=0;
let pv=null; // vista previa especial: {jobs, i, gap, labels} (probar lista, ver una fila, simular fecha)
function endPv(){ pv=null; say('pvinfo',''); $('lTest').textContent='Probar lista'; t0=performance.now(); tt=0; lastT=0; }
function startPv(jobs,labels,gap){ pv={jobs,labels,i:0,gap:gap||0}; playing=true; t0=performance.now(); tt=0; lastT=0; $('play').textContent='❚❚'; $('play').setAttribute('aria-label','Pausar'); resumeTabAudio(); pvLabel(); }
function pvLabel(){ if(pv) say('pvinfo', pv.labels[pv.i] + (pv.jobs.length>1?` (${pv.i+1} de ${pv.jobs.length})`:'') + ' · pulsa "Probar" para volver a tus ajustes'); }
function loop(now){
  let job = pv ? pv.jobs[pv.i] : curJob(), D=elDur(job.cfg);
  if (playing){
    if (pv){ tt=Math.max(0,(now-t0)/1000); if(tt>D+(pv.i<pv.jobs.length-1?pv.gap:0.4)){ pv.i++; if(pv.i>=pv.jobs.length){ endPv(); job=curJob(); D=elDur(cfg); } else { t0=now; tt=0; lastT=0; job=pv.jobs[pv.i]; D=elDur(job.cfg); pvLabel(); } } }
    else tt=Math.max(0,((now-t0)/1000)%(D+0.4));   // el reloj del fotograma puede ir un poco por detrás de t0 justo tras reiniciar
    $('scrub').max=D; $('scrub').value=Math.min(tt,D);
    if (cfg.prevSnd && ac && ac.state==='running' && !busy){ const a=tt>=lastT?lastT:-1; events(job).forEach(x=>{ if(x.t>a && x.t<=tt) playNow(x.buf,x.vol,x.rate); }); }
    lastT=tt; }
  if(!busy){ try{ elDraw(ctx,cv.width,cv.height,Math.min(tt,D),job.cfg,false); if(QUAL.guides) drawSafeGuides(ctx,cv.width,cv.height); }
    catch(e){ try{ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); ctx.fillStyle='rgba(20,16,30,.85)'; ctx.fillRect(0,cv.height-44,cv.width,44);
      ctx.fillStyle='#ffb4b4'; ctx.font='600 16px Inter, sans-serif'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText('No se pudo dibujar la vista previa: '+String(e&&e.message||e).slice(0,120),14,cv.height-22); }catch(_){}
      if(!loop._errLogged){ loop._errLogged=true; console.warn('Vista previa:',e); } } }
  $('time').textContent=`${Math.min(tt,D).toFixed(2)} / ${D.toFixed(2)} s`; }
const previewFrames = lifeFrame(loop), previewStates = new Map();
function hidePreview(id){
  previewFrames.onHide();
  previewStates.set(id, { playing, tt, lastT, pv });
}
function showPreview(id){
  const state = previewStates.get(id);
  ({ playing, tt, lastT, pv } = state || { playing:true, tt:0, lastT:0, pv:null });
  t0 = performance.now() - tt * 1000;
  $('play').textContent = playing ? '❚❚' : '▶';
  $('play').setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
  const duration = elDur((pv ? pv.jobs[pv.i] : curJob()).cfg);
  $('scrub').max = duration;
  $('scrub').value = Math.min(tt, duration);
  say('pvinfo','');
  $('lTest').textContent = pv ? 'Detener' : 'Probar lista';
  pvLabel();
  previewFrames.onShow();
}
function togglePlay(){ playing=!playing; if(playing) t0=performance.now()-tt*1000; $('play').textContent=playing?'❚❚':'▶'; $('play').setAttribute('aria-label',playing?'Pausar':'Reproducir'); }
$('play').addEventListener('click',togglePlay);
function replay(){ if (!TAB_PREVIEW.has(curTab)) return; if(pv) endPv(); playing=true; t0=performance.now(); tt=0; lastT=0; $('play').textContent='❚❚'; $('play').setAttribute('aria-label','Pausar'); resumeTabAudio(); }
$('replay').addEventListener('click',replay);
// v4.10: «Momento más grande»: congela la vista previa en el instante en que el elemento ocupa más (no cambia las exportaciones)
$('peakBtn').addEventListener('click',()=>{ const job=pv?pv.jobs[pv.i]:curJob(); try{ tt=elPeakT(job.cfg); }catch(e){ return; } playing=false; $('play').textContent='▶'; $('play').setAttribute('aria-label','Reproducir'); $('scrub').value=tt; window.__peakT=tt; });
$('scrub').addEventListener('input',()=>{ playing=false; tt=+$('scrub').value; $('play').textContent='▶'; $('play').setAttribute('aria-label','Reproducir'); });
addEventListener('keydown',e=>{ if(e.code!=='Space' || e.ctrlKey || e.altKey || e.metaKey) return; if(!$('modal').hidden) return;
  if(!TAB_PREVIEW.has(curTab)) return;
  if(e.target.closest && e.target.closest('input,textarea,select,button,[contenteditable],a')) return; e.preventDefault(); togglePlay(); });

