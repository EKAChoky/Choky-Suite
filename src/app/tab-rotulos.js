
// ---------- PESTAÑA RÓTULOS ----------
makeKit({tab:'rotulos', kinds:['inferior','ubicacion','noticia','ficha','nota','comparativa','llamada','recordatorio','capitulo'], extra:[
  {label:'Capítulos (lote, uno por fila)', run:(K,c)=>{ const st=K.state(), base=Object.assign(K.cfg('capitulo'),{kind:'capitulo'}), list=(base.chapters||[]).filter(r=>String(r.t||r.n||'').trim());
    if(!list.length){ say('rotulos_st','Añade capítulos en la tabla del tipo "Título de capítulo".'); return; }
    const [W,H]=K.dims(base), fps=+st.exp.fps, fmt=st.exp.bg!=='alpha'?'mp4':st.exp.fmt, ext=fmtExt(fmt);
    run('Capitulos', async ()=>{ await ensureFont([base.font]);
      for(let i=0;i<list.length;i++){ if(cancel) return; const one=kitResolve(Object.assign({},base,{num:list[i].n,title:list[i].t,bg:fmt==='mp4'?st.exp.bg:'alpha',bgc:st.exp.bgc})), D=elDur(one);
        const fname=`${String(i+1).padStart(2,'0')}_Capitulo_${plain(String(list[i].n||i+1))}_${plain(list[i].t||'')}.${ext}`.replace('__','_');
        let blob=await renderVideo(fname,[{job:{cfg:one,ub:{}},t0:0,D}],D,fmt,(f,N)=>{ prog((i+f/N)/list.length); status(`Capítulo ${i+1} de ${list.length} · fotograma ${f+1} de ${N}…`); },{dims:[W,H],fps});
        if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; await new Promise(r=>setTimeout(r,30)); } },{folder:true}); }}
]});
