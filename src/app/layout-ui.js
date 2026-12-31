// ---------- v4.3: vista previa siempre visible arriba; solo los ajustes de abajo tienen scroll ----------
// Estructura (se monta al arrancar, sin tocar el html de cada pestaña):
//   main.wrap.fixedlay > header + #pvTop (#monitor | #scTop de Escenas) + #pvSplit (tirador + botón grande/pequeña) + #setArea (todas las páginas, con scroll)
const LAY = { key:'chokyPvH', small:0.30, big:0.62, min:150 };
(function layMount(){
  const main=document.querySelector('main.wrap'), mon=$('monitor'); if(!main||!mon) return;
  main.classList.add('fixedlay');
  const top=document.createElement('div'); top.id='pvTop';
  const sc=document.createElement('div'); sc.id='scTop'; sc.hidden=true;
  // Escenas: barra de herramientas + lienzo + ayuda/errores suben arriba (se siguen buscando por id)
  ['.sctools','#scStage','#scHelp','#scErr'].forEach(q=>{ const el=document.querySelector('[data-page=escenas] '+q); if(el) sc.appendChild(el); });
  mon.parentNode.insertBefore(top, mon); top.appendChild(mon); top.appendChild(sc);
  const sp=document.createElement('div'); sp.id='pvSplit'; sp.setAttribute('role','separator'); sp.setAttribute('aria-orientation','horizontal'); sp.setAttribute('aria-label','Tamaño de la vista previa (arrastra)'); sp.tabIndex=0;
  sp.innerHTML='<span class="grip" aria-hidden="true"></span><button id="pvSize" type="button" title="Cambiar el tamaño de la vista previa">▾ Vista previa pequeña</button>';
  top.after(sp);
  const area=document.createElement('div'); area.id='setArea';
  sp.after(area); let n=sp.nextSibling.nextSibling; while(n){ const nx=n.nextSibling; area.appendChild(n); n=nx; }
})();
function layFrac(){ let f=parseFloat(localStorage.getItem(LAY.key)); if(!(f>0.12&&f<0.9)) f=0.5; return f; }
function laySet(f,save){ f=Math.max(0.15,Math.min(0.8,f)); document.documentElement.style.setProperty('--pvH',(f*100).toFixed(2)+'vh'); if(save){ try{ localStorage.setItem(LAY.key,String(f)); }catch(e){} }
  const b=$('pvSize'); if(b) b.textContent = f>=0.45 ? '▾ Vista previa pequeña' : '▴ Vista previa grande'; layFit(); }
// encaja el lienzo de la vista previa (16:9, 9:16, 1:1 o personalizado) lo más grande posible en el hueco de arriba
let posterPreviewTimer;
function fitPosterPreview(displayWidth){
  clearTimeout(posterPreviewTimer);
  if(curTab!=='carteles') return;
  posterPreviewTimer=setTimeout(()=>{
    if(curTab!=='carteles') return;
    const cv=$('cv'), baseW=previewBaseWidth, baseH=previewBaseHeight;
    const scale=Math.min(1.25,Math.max(1,displayWidth/baseW));
    const width=Math.round(baseW*scale), height=Math.round(baseH*scale);
    if(cv.width!==width||cv.height!==height){ cv.width=width; cv.height=height; }
  },160);
}
function layFit(){ const top=$('pvTop'); if(!top||top.hidden) return;
  const mon=$('monitor'), st=$('stage');
  if(!mon.hidden){ const tr=mon.querySelector('.transport'), info=$('pvinfo');
    const row=$('pvRow'), audio=$('pvAudio'), stacked=getComputedStyle(row).flexDirection==='column';
    const height=Math.max(80,top.clientHeight-tr.offsetHeight-info.offsetHeight-18);
    row.style.maxHeight=height+'px'; audio.style.maxHeight=stacked?Math.min(86,Math.floor(height*0.48))+'px':height+'px';
    const availH=Math.max(48,height-(!audio.hidden&&stacked?audio.offsetHeight+8:0));
    const availW=Math.max(120,top.clientWidth-4-(!audio.hidden&&!stacked?audio.offsetWidth+8:0));
    const cv=$('cv'), ar=cv.width/cv.height; let w=availW, h=w/ar; if(h>availH){ h=availH; w=h*ar; }
    st.style.width=Math.floor(w)+'px'; st.style.height=Math.floor(h)+'px'; fitPosterPreview(w); }
  if(curTab==='escenas'&&typeof seFitStage==='function'){ try{ seFitStage(); }catch(e){} } }
// alto disponible para el lienzo de Escenas dentro de la zona de arriba
function layScAvail(){ const top=$('pvTop'), sc=$('scTop'); if(!top||!sc||sc.hidden) return 0; let used=0; [...sc.children].forEach(el=>{ if(el.id!=='scStage'&&!el.hidden&&el.offsetHeight) used+=el.offsetHeight+6; }); return Math.max(120, top.clientHeight-used-12); }
let layFitFrame=null;
function layTab(id){ const top=$('pvTop'), sp=$('pvSplit'), sc=$('scTop'); if(!top) return;
  const esc=id==='escenas', pv=TAB_PREVIEW.has(id)||esc;
  top.hidden=sp.hidden=!pv; sc.hidden=!esc; if(esc) $('monitor').hidden=true;
  $('setArea').classList.toggle('full',!pv); $('setArea').scrollTop=0;
  if (layFitFrame!==null) cancelAnimationFrame(layFitFrame);
  layFitFrame=pv ? requestAnimationFrame(()=>{ layFitFrame=null; layFit(); }) : null;
}
{ const sp=$('pvSplit');
  if(sp){ let drag=null;
    sp.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) return; drag={y:e.clientY, h:$('pvTop').getBoundingClientRect().height}; sp.setPointerCapture(e.pointerId); sp.classList.add('drag'); e.preventDefault(); });
    sp.addEventListener('pointermove',e=>{ if(!drag) return; laySet((drag.h+e.clientY-drag.y)/innerHeight,false); });
    const end=()=>{ if(!drag) return; drag=null; sp.classList.remove('drag'); laySet($('pvTop').getBoundingClientRect().height/innerHeight,true); };
    sp.addEventListener('pointerup',end); sp.addEventListener('pointercancel',end);
    sp.addEventListener('keydown',e=>{ if(e.target!==sp) return; if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); laySet(layFrac()+(e.key==='ArrowUp'?-0.03:0.03),true); } });
    $('pvSize').addEventListener('click',()=>laySet(layFrac()>=0.45?LAY.small:LAY.big,true)); }
  addEventListener('resize',()=>layFit());
  if(window.ResizeObserver&&$('pvTop')) new ResizeObserver(()=>layFit()).observe($('pvTop'));
  laySet(layFrac(),false);
  // la vista previa cambia de forma (16:9 ↔ 9:16…) → volver a encajarla
  const _spa=setPreviewAspect; setPreviewAspect=function(...a){ const r=_spa.apply(this,a); layFit(); return r; };
  const _st=showTab; showTab=function(id){ const r=_st.apply(this,arguments); layTab(curTab); return r; };
}
window.__lay={layFit,laySet,layFrac};

let escapeHintTimer;
document.addEventListener('fullscreenchange',()=>{
  clearTimeout(escapeHintTimer);
  const hint=$('escapeHint');
  hint.hidden=document.fullscreenElement!==$('stage');
  if(!hint.hidden) escapeHintTimer=setTimeout(()=>{hint.hidden=true;},2500);
});
