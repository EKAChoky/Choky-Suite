function expName(){ const [W,H]=dims(), fps=+cfg.fps; return cfg.bg!=='alpha' ? `${slug()}_${W}x${H}_${fps}fps_croma.mp4` : `${slug()}${cfg.crop?'_recorte':''}_${W}x${H}_${fps}fps_${fmtTail(cfg.fmt)}`; }
const exportSubVideo=quick=>run(expName(),async name=>{
  const D=timeline(+cfg.dur,cfg.bell).D, fmt=cfg.bg!=='alpha'?'mp4':cfg.fmt;
  const [W,H]=dims(), crop=(cfg.crop&&fmt!=='mp4')?cropRect(Object.assign({},cfg,{_photo:photo}),W,H):null;
  const blob=await renderVideo(name,[{job:curJob(),t0:0,D}],D,fmt,frameProg(fmt==='zip'?'Renderizando ':'Codificando '),{crop});
  if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(name, blob);
},{quick});
$('export').addEventListener('click',()=>exportSubVideo(false));
$('exportQuick').hidden=!exportShelfOn;
$('exportQuick').addEventListener('click',()=>exportSubVideo(true));
$('still').addEventListener('click',()=>run(`${slug()}${(cfg.crop&&cfg.bg==='alpha')?'_recorte':''}_${dims()[0]}x${dims()[1]}.png`, async name=>{
  const [W,H]=dims(), tl=timeline(+cfg.dur,cfg.bell), oc=new OffscreenCanvas(W,H);
  const t=Math.min((tl.bellT||tl.click)+0.9, tl.outA-0.05), keep=cfg.cursor; cfg.cursor=false;
  const c1=Object.assign({},cfg,{cursor:false,_photo:photo,_idle:false}); cfg.cursor=keep; elDraw(oc.getContext('2d'),W,H,t,c1,false);
  const cr=(cfg.crop&&cfg.bg==='alpha')?cropRect(c1,W,H):null; let out=oc; if(cr){ out=new OffscreenCanvas(cr.w,cr.h); out.getContext('2d').drawImage(oc,cr.x,cr.y,cr.w,cr.h,0,0,cr.w,cr.h); }
  await deliver(name, await out.convertToBlob({type:'image/png'}));
}));

// ---------- exportar lista para Premiere ----------
async function listJobs(rows){ const fmt=list.fmt, chroma=cfg.bg!=='alpha'?cfg.bg:'#00FF00', jobs=[];
  for(const r of rows){ const j=await jobFrom(r.snap); j.cfg=Object.assign({},j.cfg,{bg:fmt==='mp4'?chroma:'alpha',bgc:cfg.bgc}); j.name=r.name; jobs.push(j); }
  await ensureFont(jobs.map(j=>j.cfg.font)); return jobs; }
$('lExport').addEventListener('click',()=>{ const rows=list.rows.filter(r=>r.on); if(!rows.length){ say('lStatus','La lista no tiene filas activas.'); return; }
  const lname=(list.name||'Lista').trim(), fmt=list.fmt, ext=fmtExt(fmt), [W,H]=dims(), fps=+cfg.fps;
  if (list.single){
    run(`${plain(lname)||'Lista'}_completa_${W}x${H}_${fps}fps.${ext}`, async name=>{
      const jobs=await listJobs(rows), gap=Math.max(0,+list.gap||0); let t=0;
      const segs=jobs.map((j,i)=>{ const D=elDur(j.cfg), s={job:j,t0:t,D}; t+=D+(i<jobs.length-1?gap:0); return s; });
      const blob=await renderVideo(name,segs,t,fmt,(i,N)=>{ const s=segs.findIndex(x=>i/fps<x.t0+x.D)+1; prog(i/N); status(`Video único · botón ${Math.max(1,s)} de ${segs.length} · fotograma ${i+1} de ${N}…`); });
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(name, blob); });
  } else {
    run(`${lname.replace(/[\\/:*?"<>|]+/g,'_')||'Lista'}`, async ()=>{
      const jobs=await listJobs(rows);
      for(let r=0;r<jobs.length;r++){ if(cancel) return; const j=jobs[r], c=j.cfg, D=elDur(c);
        const fname=`${String(r+1).padStart(2,'0')}_${elOf(c).name(c).split('_').map(s=>plain(s)||'SinTema').join('_')}.${ext}`;
        let blob=await renderVideo(fname,[{job:j,t0:0,D}],D,fmt,(i,N)=>{ prog((r+i/N)/jobs.length); status(`Fila ${r+1} de ${jobs.length} (${fname}) · fotograma ${i+1} de ${N}…`); });
        if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } status(`Guardando ${fname}…`); await deliverInto(fname, blob); blob=null;
        await new Promise(res=>setTimeout(res,30)); }   // deja respirar al recolector de memoria entre filas
    }, {folder:true});
  } });

