
// ---------- PESTAÑA REDES ----------
makeKit({tab:'redes', kinds:['red','redes_seq','redes_barra','redes_rot'], extra:[
  {label:'Cada red en su archivo (lote)', run:(K,c)=>{ const nets=c.kind==='red'?[netFor(c,c.net,c.text)]:netsOf(c); if(!nets.length){ say('redes_st','No hay redes activas.'); return; }
    const st=K.state(), [W,H]=K.dims(c), fps=+st.exp.fps, fmt=st.exp.bg!=='alpha'?'mp4':st.exp.fmt, ext=fmtExt(fmt);
    run('Redes', async ()=>{ await K.loadAssets(); await ensureFont([c.font]);
      for(let i=0;i<nets.length;i++){ if(cancel) return; const n=nets[i], one=Object.assign({},c,{kind:'red',net:n.type,text:n.handle,hold:c.kind==='red'?c.hold:(+c.sec||3),bg:fmt==='mp4'?st.exp.bg:'alpha',bgc:st.exp.bgc});
        const j={cfg:one,ub:K.job().ub}, D=elDur(one), fname=`${String(i+1).padStart(2,'0')}_${plain(netStyle(n).label)||'Red'}.${ext}`;
        let blob=await renderVideo(fname,[{job:j,t0:0,D}],D,fmt,(f,N)=>{ prog((i+f/N)/nets.length); status(`Red ${i+1} de ${nets.length} (${fname}) · fotograma ${f+1} de ${N}…`); },{dims:[W,H],fps});
        if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; await new Promise(r=>setTimeout(r,30)); } },{folder:true}); }}
]});
