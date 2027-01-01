// ---------- vista previa ----------
const cv=$('cv'), ctx=cv.getContext('2d'); let playing=true, t0=performance.now(), tt=0, busy=false, lastT=0;
let pv=null; // vista previa especial: {jobs, i, gap, labels} (probar lista, ver una fila, simular fecha)
function endPv(){ pv=null; say('pvinfo',''); $('lTest').textContent='Probar lista'; t0=performance.now(); tt=0; lastT=0; }
function startPv(jobs,labels,gap){ pv={jobs,labels,i:0,gap:gap||0}; playing=true; t0=performance.now(); tt=0; lastT=0; $('play').textContent='❚❚'; $('play').setAttribute('aria-label','Pausar'); resumeTabAudio(); pvLabel(); }
function pvLabel(){ if(pv) say('pvinfo', pv.labels[pv.i] + (pv.jobs.length>1?` (${pv.i+1} de ${pv.jobs.length})`:'') + ' · pulsa "Probar" para volver a tus ajustes'); }
// Solo el monitor de Efectos. La exportación sigue llamando a elDraw directamente.
const PREVIEW_3D_FPS = 60, PREVIEW_3D_LIMIT = 192 * 1024 * 1024, PREVIEW_3D_DEBOUNCE = 180;
const preview3d = { key:null, frames:new Map(), bytes:0, next:0, since:0, overBudget:false, work:null, crop:null };
const previewCacheBadge=$('pvCacheStatus');
const previewCacheLabels={warming:'Generando caché…',ready:'Caché lista',live:'Renderizado en tiempo real',unavailable:'Caché no disponible'};
function showPreviewCacheStatus(state,detail=''){
  if(!state){ previewCacheBadge.hidden=true; return; }
  if(!previewCacheBadge.closest('[data-audio-tab=efectos]')){
    const volume=$('pvAudioEditors').querySelector('[data-audio-tab=efectos] .pv-volume');
    if(volume) volume.after(previewCacheBadge);
  }
  const text=previewCacheLabels[state]+(detail?(state==='warming'?' ':' · ')+detail:'');
  if(previewCacheBadge.textContent!==text) previewCacheBadge.textContent=text;
  if(previewCacheBadge.dataset.state!==state) previewCacheBadge.dataset.state=state;
  previewCacheBadge.hidden=false;
}
function releasePreview3dSurfaces(keepWork=false){
  const cache=preview3d;
  if(cache.crop){ cache.crop.width=1; cache.crop.height=1; cache.crop=null; }
  if(cache.work&&!keepWork){ cache.work.width=1; cache.work.height=1; cache.work=null; }
}
function clearPreview3d(keepWork=false){
  releasePreview3dSurfaces(keepWork);
  for(const frame of preview3d.frames.values()) frame?.bitmap.close();
  Object.assign(preview3d,{key:null,bytes:0,next:0,overBudget:false,background:null,image:null,reason:null,size:null,resizePending:false});
  preview3d.frames.clear();
}
function logoPreviewSize(W,H,frames){
  const portrait=H>W;
  const cap=Math.min(1,(portrait?720:1280)/W,(portrait?1280:720)/H);
  // En el segundo intento incluso los cuadros sin recorte caben, junto con las superficies temporales.
  const bytesPerPixel=frames?4*(frames+4):0;
  const scale=bytesPerPixel?Math.min(cap,Math.sqrt((PREVIEW_3D_LIMIT-1)/(bytesPerPixel*W*H))):cap;
  return {width:Math.max(1,Math.floor(W*scale)),height:Math.max(1,Math.floor(H*scale)),bounded:!!frames};
}
function preview3dFrame(ctx,W,H,t,c,D,now,playing){
  const logo=c.kind==='logo3d', font=`${c.peso||900} 30px "${c.font||'Rajdhani'}"`;
  const image=logo&&ASSET_IMGS[c.img_logo3d];
  if(document.hidden||(!logo&&c.kind!=='texto3d')){
    if(preview3d.key!==null) clearPreview3d();
    showPreviewCacheStatus();
    return false;
  }
  let reason;
  if(typeof OffscreenCanvas!=='function'||T3.r?.getContext().isContextLost()) reason='aceleración gráfica no disponible';
  else if(c.bg==='tunnel'||(c.d3&&c.d3!=='none')) reason='fondo o efecto dinámico';
  else if(!Number.isFinite(D)||D>20) reason='duración fuera del límite';
  else if(!logo&&!document.fonts.check(font,c.texto||'CHOKY')) reason='fuente en carga';
  else if(logo&&!image) reason='falta el logotipo';
  else if(logo&&ASSET_ANIM[c.img_logo3d]?.frames.length>1) reason='logotipo animado';
  if(reason){
    if(preview3d.key!==null) clearPreview3d();
    showPreviewCacheStatus('unavailable',reason);
    return false;
  }
  const theme=themeFor(c,false), palette=palOf(c), bg=c.bg==='custom'?c.bgc:c.bg;
  // Valores consumidos por t3Draw. Estado, volumen, guías y FPS de exportación quedan fuera.
  const key=JSON.stringify([W,H,D,c.kind,logo?[c.img_logo3d,c.originalColors,c.readableBack]:[c.texto,c.font,c.peso],
    c.prof,c.bisel,c.mat,c.col3d,c.mov3d,c.mov3d==='giro'||!c.mov3d?c.vueltas:null,c.sombras,c.escala3d,
    bg,theme?.flash,theme?.outline?.[0],palette.acc]);
  const cache=preview3d;
  if(key!==cache.key||image!==cache.image){
    clearPreview3d();
    Object.assign(cache,{key,image,since:now,size:logo?logoPreviewSize(W,H):null});
  }
  if(cache.overBudget){ showPreviewCacheStatus('unavailable',cache.reason); return false; }
  if(now-cache.since<PREVIEW_3D_DEBOUNCE||!playing){ showPreviewCacheStatus('live'); return false; }
  const rw=cache.size?.width??W, rh=cache.size?.height??H;
  // Reserva RGBA para el lienzo, la lectura, el recorte y la copia en transferencia.
  if(16*rw*rh>=PREVIEW_3D_LIMIT){
    disablePreview3d('límite de memoria');
    showPreviewCacheStatus('unavailable',cache.reason);
    return false;
  }
  const last=Math.ceil(D*PREVIEW_3D_FPS);
  const index=t>=D?last:Math.min(last-1,Math.floor(t*PREVIEW_3D_FPS+1e-7));
  const fromCache=cache.frames.has(index);
  if(fromCache){
    kitClear(ctx,W,H,c,false);
    const frame=cache.frames.get(index);
    if(frame){
      if(rw===W&&rh===H) ctx.drawImage(frame.bitmap,frame.x,frame.y);
      else ctx.drawImage(frame.bitmap,frame.x*W/rw,frame.y*H/rh,frame.bitmap.width*W/rw,frame.bitmap.height*H/rh);
    }
    // Completa los cuadros saltados sin cambiar el reloj ni dibujar más de un 3D por callback.
    while(cache.next<=last&&cache.frames.has(cache.next)) cache.next++;
    if(cache.next<=last){
      renderPreview3dFrame(rw,rh,cache.next,c,D);
    } else releasePreview3dSurfaces();
  } else {
    const canvas=renderPreview3dFrame(rw,rh,index,c,D);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,W,H);
    ctx.drawImage(canvas,0,0,W,H);
  }
  if(cache.resizePending){
    const {key,image,since}=cache;
    clearPreview3d();
    Object.assign(cache,{key,image,since,size:logoPreviewSize(W,H,last+1)});
    showPreviewCacheStatus('warming','0 %');
  }
  else if(cache.overBudget){
    releasePreview3dSurfaces();
    showPreviewCacheStatus('unavailable',cache.reason);
  }
  else if(!T3.r||T3.r.getContext().isContextLost()) showPreviewCacheStatus('unavailable','aceleración gráfica no disponible');
  else if(fromCache&&cache.frames.size===last+1) showPreviewCacheStatus('ready');
  else if(cache.frames.size<=last) showPreviewCacheStatus('warming',Math.floor(100*cache.frames.size/(last+1))+' %');
  else showPreviewCacheStatus('live');
  return true;
}
function renderPreview3dFrame(W,H,index,c,D){
  const canvas=preview3d.work??=new OffscreenCanvas(W,H);
  const work=canvas.getContext('2d',{willReadFrequently:true});
  elDraw(work,W,H,Math.min(D,index/PREVIEW_3D_FPS),c,false);
  savePreview3dFrame(work,W,H,index,c);
  return canvas;
}
function savePreview3dFrame(ctx,W,H,index,c){
  const cache=preview3d;
  if(!T3.r||T3.r.getContext().isContextLost()) return;
  try{
    if(cache.background===null){
      const sample=new OffscreenCanvas(1,1).getContext('2d',{willReadFrequently:true});
      kitClear(sample,1,1,c,false);
      cache.background=new Uint32Array(sample.getImageData(0,0,1,1).data.buffer)[0];
    }
    const pixels=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer);
    let left=W,right=-1,top=H,bottom=-1;
    for(let y=0,i=0;y<H;y++) for(let x=0;x<W;x++,i++) if(pixels[i]!==cache.background){
      if(x<left) left=x;
      if(x>right) right=x;
      if(y<top) top=y;
      bottom=y;
    }
    if(right<0){ cache.frames.set(index,null); return; }
    const w=right-left+1,h=bottom-top+1,bytes=w*h*4;
    if(cache.bytes+bytes+16*W*H>PREVIEW_3D_LIMIT){
      if(c.kind==='logo3d'&&!cache.size?.bounded) cache.resizePending=true;
      else disablePreview3d('límite de memoria');
      return;
    }
    cache.crop??=new OffscreenCanvas(w,h);
    cache.crop.width=w;
    cache.crop.height=h;
    cache.crop.getContext('2d').drawImage(ctx.canvas,left,top,w,h,0,0,w,h);
    cache.frames.set(index,{bitmap:cache.crop.transferToImageBitmap(),x:left,y:top});
    cache.bytes+=bytes;
  } catch(e){
    // Si el clip no cabe, reproducir en vivo hasta que cambie un parámetro visual.
    disablePreview3d('no se pudieron guardar los cuadros');
  }
}
function disablePreview3d(reason){
  const {key,image}=preview3d;
  clearPreview3d(true);
  Object.assign(preview3d,{key,image,overBudget:true,reason});
}
let motionPreviewPaint=null;
function loop(now){
  if(document.hidden) return;
  let job = pv ? pv.jobs[pv.i] : curJob(), D=elDur(job.cfg);
  if (playing){
    if (pv){ tt=Math.max(0,(now-t0)/1000); if(tt>D+(pv.i<pv.jobs.length-1?pv.gap:0.4)){ pv.i++; if(pv.i>=pv.jobs.length){ endPv(); job=curJob(); D=elDur(cfg); } else { t0=now; tt=0; lastT=0; job=pv.jobs[pv.i]; D=elDur(job.cfg); pvLabel(); } } }
    else tt=Math.max(0,((now-t0)/1000)%(['motion','meme','maps','timeline'].includes(curTab)||ambientLoop(job.cfg)?D:D+0.4));   // el reloj del fotograma puede ir un poco por detrás de t0 justo tras reiniciar
    $('scrub').max=D; $('scrub').value=Math.min(tt,D);
    if (curTab!=='meme'&&cfg.prevSnd && ac && ac.state==='running' && !busy){ const a=tt>=lastT?lastT:-1; events(job).forEach(x=>{ if(x.t>a && x.t<=tt) playNow(x.buf,x.vol,x.rate,pv?undefined:previewSoundKey(x.e)); }); }
    lastT=tt; }
  const editing3d=curTab==='efectos'&&['texto3d','logo3d'].includes((pv?curJob():job).cfg.kind);
  if(!editing3d) showPreviewCacheStatus();
  else if(pv) showPreviewCacheStatus('live');
  else if(busy&&(!previewCacheBadge.isConnected||previewCacheBadge.hidden))
    showPreviewCacheStatus('unavailable','vista previa ocupada');
  if(curTab==='motion'&&!pv) motionSyncClock(D);
  if(curTab==='meme') memeSyncTransport(job,D);
  const motionTime=curTab==='motion'&&!pv?motionPreviewTime(job.cfg,Math.min(tt,D),playing):
    ['meme','charts','maps','timeline'].includes(curTab)&&!playing?Math.min(tt,D):null;
  const staticMotion=motionTime!==null;
  const paintKey=motionPreviewPaint;
  const paintMatches=staticMotion&&paintKey?.job===job&&paintKey.w===cv.width&&paintKey.h===cv.height&&paintKey.guides===QUAL.guides&&paintKey.motionTime===motionTime;
  if(!staticMotion) motionPreviewPaint=null;
  if(!busy&&!paintMatches){ try{ if(pv||curTab!=='efectos'||!preview3dFrame(ctx,cv.width,cv.height,Math.min(tt,D),job.cfg,D,now,playing)) elDraw(ctx,cv.width,cv.height,Math.min(tt,D),job.cfg,false); if(QUAL.guides) drawSafeGuides(ctx,cv.width,cv.height);
      if(curTab==='motion') motionUpdateSelection();
      if(curTab==='meme') memeUpdateSelection();
      if(staticMotion) motionPreviewPaint={job,w:cv.width,h:cv.height,guides:QUAL.guides,motionTime}; }
    catch(e){ if(editing3d) showPreviewCacheStatus('unavailable','error en vista previa'); try{ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); ctx.fillStyle='rgba(20,16,30,.85)'; ctx.fillRect(0,cv.height-44,cv.width,44);
      ctx.fillStyle='#ffb4b4'; ctx.font='600 16px Inter, sans-serif'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText('No se pudo dibujar la vista previa: '+String(e&&e.message||e).slice(0,120),14,cv.height-22); }catch(_){}
      if(!loop._errLogged){ loop._errLogged=true; console.warn('Vista previa:',e); } } }
  $('time').textContent=`${Math.min(tt,D).toFixed(2)} / ${D.toFixed(2)} s`; }
const previewFrames = lifeFrame(loop), previewStates = new Map();
function hidePreview(id){
  previewFrames.onHide();
  if(['motion','meme','charts','maps','timeline'].includes(id)) motionPreviewPaint=null;
  if(id==='efectos'){ clearPreview3d(); t3ReleasePreview(); showPreviewCacheStatus(); }
  previewStates.set(id, { playing, tt, lastT, pv });
}
function showPreview(id){
  const state = previewStates.get(id);
  ({ playing, tt, lastT, pv } = state || { playing:id!=='meme'&&id!=='maps', tt:0, lastT:0, pv:null });
  t0 = performance.now() - tt * 1000;
  $('play').textContent = playing ? '❚❚' : '▶';
  $('replay').textContent = id==='motion'||id==='meme' ? 'Reiniciar' : 'Probar';
  $('play').setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
  const duration = elDur((pv ? pv.jobs[pv.i] : curJob()).cfg);
  $('scrub').max = duration;
  $('scrub').value = Math.min(tt, duration);
  say('pvinfo','');
  $('lTest').textContent = pv ? 'Detener' : 'Probar lista';
  pvLabel();
  previewFrames.onShow();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) clearPreview3d();
  else { t0=performance.now()-tt*1000; lastT=tt; }
});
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

