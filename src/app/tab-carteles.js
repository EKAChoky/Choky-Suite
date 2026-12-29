// ---------- PESTAÑA CARTELES (v4.4 M2): llamadas de texto animadas para los videos ----------
// Exportar: MOV/ProRes/WebM con alfa, MP4 croma, PNG, OBS, Lista y presets (los pone el kit). Extra: «Exportar serie numerada»
// (Pasos 1–10, Capítulos 1–7…): escribes los textos una vez (uno por línea) y sale un archivo numerado por línea.
function crtSerie(K){ const st=K.state(), c0=K.cfg(), kind=st.kind;
  const lines=String(c0.serie||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!lines.length){ say('carteles_st','Escribe los textos de la serie (uno por línea) en «Serie» de Paso / Lista o de Capítulo.'); return; }
  const [W,H]=K.dims(c0), fps=+st.exp.fps, fmt=st.exp.bg!=='alpha'?'mp4':st.exp.fmt, ext=fmtExt(fmt), n0=Math.max(1,+c0.num||1);
  const tag=kind==='cartel_capitulo'?'Capitulo':kind==='cartel_paso'?(c0.modo==='lista'?'Punto':'Paso'):'Cartel';
  run(`${tag}s_${lines.length}`, async ()=>{ await K.loadAssets();
    for(let i=0;i<lines.length;i++){ if(cancel) return; const num=kind==='cartel_capitulo'?i+1:n0+i;
      const one=kitResolve(Object.assign({},c0,{kind,num,total:lines.length,texto:lines[i],bg:fmt==='mp4'?st.exp.bg:'alpha',bgc:st.exp.bgc})); await ensureFont([one.font]);
      const D=elDur(one), fname=`${String(i+1).padStart(2,'0')}_${tag}_${num}_${plain(crtPlain(lines[i])).slice(0,40)||'texto'}.${ext}`.replace(/__+/g,'_');
      let blob=fmt==='png'?null:await renderVideo(fname,[{job:{cfg:one,ub:{}},t0:0,D}],D,fmt,(f,N)=>{ prog((i+f/N)/lines.length); status(`${tag} ${i+1} de ${lines.length} · fotograma ${f+1} de ${N}…`); },{dims:[W,H],fps});
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; await new Promise(r=>setTimeout(r,30)); }
    await deliverInto('LEEME.txt', new Blob([`Serie de ${lines.length} carteles (${ELEMENTS[kind].label}) · ${W}×${H} · ${fps} fps · ${fmt.toUpperCase()}\nCreado con Choky Studio v${VERSION}\n\n`+lines.map((l,i)=>`${String(i+1).padStart(2,'0')}: ${crtPlain(l)}`).join('\n')],{type:'text/plain'})); },{folder:true}); }
const posterKit=makeKit({tab:'carteles', kinds:CRT_KINDS_LIST, defaults:Object.fromEntries(CRT_KINDS_LIST.map(k=>[k,{tema:'amarillo'}])),
  warn:c=>crtWarn(c),
  info:c=>'Escribe *entre asteriscos* las palabras que van en color de acento. Sale centrado (lo colocas en Premiere); la caja crece con el texto y salta de línea al llegar al ancho máximo. Nunca se corta.',
  extra:[{label:'Exportar serie numerada (un archivo por línea)', run:K=>crtSerie(K)}]});


// Capa DOM de edición. El lienzo de render y los datos del preset conservan su formato.
(function mountPosterFrameEditor(){
  const stage=$('stage'), canvas=$('cv');
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.textContent='Editar marco';
  toggle.title='Pausa la vista previa. Arrastra el marco para moverlo o usa la esquina para cambiar su tamaño.';
  $('replay').after(toggle);
  const frame=document.createElement('div');
  frame.className='poster-frame-edit';
  frame.hidden=true;
  frame.innerHTML='<span aria-hidden="true"></span>';
  stage.append(frame);
  let enabled=false, drag=null;

  function updateFrame(){
    const available=curTab==='carteles'&&posterKit.state().kind==='cartel_noticia';
    toggle.hidden=!available;
    if(!available) enabled=false;
    frame.hidden=!available||!enabled||playing||!!pv;
    toggle.setAttribute('aria-pressed',String(!frame.hidden));
    if(frame.hidden) return;
    const c=posterKit.cfg(), W=canvas.width, H=canvas.height;
    const {X,Y,fw,fh}=crtNewsFrame(canvas.getContext('2d'),W,H,c,unitOf(W,H)*(+c.scale||1));
    Object.assign(frame.style,{left:100*X/W+'%',top:100*Y/H+'%',width:100*fw/W+'%',height:100*fh/H+'%'});
  }
  toggle.addEventListener('click',()=>{
    const open=frame.hidden;
    if(open){
      $('peakBtn').click();
      tt=crtDur(posterKit.cfg())/2;
      $('scrub').value=tt;
    }
    enabled=open;
    updateFrame();
  });
  document.querySelector('[data-page=carteles]').addEventListener('input',updateFrame);
  for(const id of ['play','replay','peakBtn','scrub']) $(id).addEventListener('click',()=>{enabled=false;updateFrame();});
  frame.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag) return;
    const {width,height}=stage.getBoundingClientRect(), W=canvas.width,H=canvas.height,c=posterKit.cfg();
    drag={pointer:event.pointerId, x:event.clientX,y:event.clientY,width,height,W,H,c,resize:event.target!==frame};
    frame.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  frame.addEventListener('pointermove',event=>{
    if(drag?.pointer!==event.pointerId||posterKit.state().kind!=='cartel_noticia') return;
    const {x,y,width,height,W,H,c,resize}=drag;
    const dx=(event.clientX-x)*W/width,dy=(event.clientY-y)*H/height;
    if(resize){
      const w=+c.marcoW||62,h=+c.marcoH||58;
      const fw=w*W/100,fh=h*H/100;
      const factor=clamp(1+(fw*dx+fh*dy)/(fw*fw+fh*fh),Math.max(20/w,20/h),Math.min(90/w,85/h));
      posterKit.previewFields({marcoW:Math.round(w*factor),marcoH:Math.round(h*factor)});
    } else {
      const u=unitOf(W,H);
      posterKit.previewFields({offX:Math.round((+c.offX||0)+dx/u),offY:Math.round((+c.offY||0)+dy/u)});
    }
    updateFrame();
  });
  function finish(event){
    if(drag?.pointer!==event.pointerId) return;
    const initial=drag.c;
    drag=null;
    if(posterKit.state().kind!=='cartel_noticia') return;
    const c=event.type==='pointerup'?posterKit.cfg():initial;
    posterKit.setFields({offX:c.offX,offY:c.offY,marcoW:c.marcoW,marcoH:c.marcoH});
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) frame.addEventListener(event,finish);
  const render=posterKit.render;
  posterKit.render=()=>{render();updateFrame();};
  addTabLife('carteles',{onShow:updateFrame,onHide(){enabled=false;frame.hidden=toggle.hidden=true;}});
  updateFrame();
})();
