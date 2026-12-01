// ---------- vista previa ----------
const cv=$('cv'), ctx=cv.getContext('2d'); let playing=true, t0=performance.now(), tt=0, busy=false, lastT=0;
let pv=null; // vista previa especial: {jobs, i, gap, labels} (probar lista, ver una fila, simular fecha)
function endPv(){ pv=null; say('pvinfo',''); $('lTest').textContent='Probar lista'; t0=performance.now(); tt=0; lastT=0; }
function startPv(jobs,labels,gap){ pv={jobs,labels,i:0,gap:gap||0}; playing=true; t0=performance.now(); tt=0; lastT=0; $('play').textContent='❚❚'; $('play').setAttribute('aria-label','Pausar'); if(ac&&ac.state==='suspended') ac.resume(); pvLabel(); }
function pvLabel(){ if(pv) say('pvinfo', pv.labels[pv.i] + (pv.jobs.length>1?` (${pv.i+1} de ${pv.jobs.length})`:'') + ' · pulsa "Probar" para volver a tus ajustes'); }
function loop(now){
  let job = pv ? pv.jobs[pv.i] : curJob(), D=timeline(+job.cfg.dur,job.cfg.bell).D;
  if (playing){
    if (pv){ tt=(now-t0)/1000; if(tt>D+(pv.i<pv.jobs.length-1?pv.gap:0.4)){ pv.i++; if(pv.i>=pv.jobs.length){ endPv(); job=curJob(); D=timeline(+cfg.dur,cfg.bell).D; } else { t0=now; tt=0; lastT=0; job=pv.jobs[pv.i]; D=timeline(+job.cfg.dur,job.cfg.bell).D; pvLabel(); } } }
    else tt=((now-t0)/1000)%(D+0.4);
    $('scrub').max=D; $('scrub').value=Math.min(tt,D);
    if (cfg.prevSnd && ac && ac.state==='running' && !busy){ const a=tt>=lastT?lastT:-1; events(job).forEach(x=>{ if(x.t>a && x.t<=tt) playNow(x.buf,x.vol); }); }
    lastT=tt; }
  if(!busy) draw(ctx,cv.width,cv.height,Math.min(tt,D),job.cfg,false);
  $('time').textContent=`${Math.min(tt,D).toFixed(2)} / ${D.toFixed(2)} s`; requestAnimationFrame(loop); }
function togglePlay(){ playing=!playing; if(playing) t0=performance.now()-tt*1000; $('play').textContent=playing?'❚❚':'▶'; $('play').setAttribute('aria-label',playing?'Pausar':'Reproducir'); }
$('play').addEventListener('click',togglePlay);
function replay(){ if(pv) endPv(); playing=true; t0=performance.now(); tt=0; lastT=0; $('play').textContent='❚❚'; $('play').setAttribute('aria-label','Pausar'); if(ac&&ac.state==='suspended') ac.resume(); }
$('replay').addEventListener('click',replay);
$('scrub').addEventListener('input',()=>{ playing=false; tt=+$('scrub').value; $('play').textContent='▶'; $('play').setAttribute('aria-label','Reproducir'); });
addEventListener('keydown',e=>{ if(e.code!=='Space' || e.ctrlKey || e.altKey || e.metaKey) return; if(!$('modal').hidden) return;
  if(e.target.closest && e.target.closest('input,textarea,select,button,[contenteditable],a')) return; e.preventDefault(); togglePlay(); });

