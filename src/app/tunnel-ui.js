// ---------- v4.6: arrastrar el centro del túnel en la vista previa (pestañas del kit) ----------
// Solo cuando el túnel está en uso (tipos Fondo túnel / Relleno para vertical, fondo «Túnel animado» o relleno de Stingers).
// Se puede sacar el centro fuera de la pantalla (hasta −50 % / 150 %): las formas salen desde una esquina o desde fuera.
{ const cvT=$('cv'); let drag=null;
  const kitNow=()=>{ const K=KIT[curTab]; if(!K) return null; const st=K.state(), c=K.cfg(); return tnActive(Object.assign({},c,{bg:st.exp.bg}))?{K,st,c}:null; };
  const at=e=>{ const r=cvT.getBoundingClientRect(); return [Math.round(clamp((e.clientX-r.left)/r.width*100,-50,150)),Math.round(clamp((e.clientY-r.top)/r.height*100,-50,150))]; };
  const put=(o,[x,y])=>{ const {K,st}=o; st.cfgs[st.kind]=Object.assign(st.cfgs[st.kind]||{},{tn_cx:x,tn_cy:y}); K.dirty=true;
    const root=document.querySelector(`[data-page="${curTab}"]`); [['tn_cx',x],['tn_cy',y]].forEach(([k,v])=>{ const i=root&&root.querySelector(`[data-f="${k}"]`), rv=root&&root.querySelector(`[data-rv="${k}"]`); if(i) i.value=v; if(rv) rv.textContent=v+' %'; }); };
  cvT.addEventListener('pointerdown',e=>{ const o=kitNow(); if(!o) return; drag=o; put(o,at(e)); cvT.setPointerCapture(e.pointerId); e.preventDefault(); });
  cvT.addEventListener('pointermove',e=>{ if(drag){ put(drag,at(e)); return; } cvT.style.cursor=kitNow()?'crosshair':''; });
  const end=()=>{ if(!drag) return; const o=drag; drag=null; o.K.setFields({}); };   // guarda y repinta el panel
  cvT.addEventListener('pointerup',end); cvT.addEventListener('pointercancel',end); }
