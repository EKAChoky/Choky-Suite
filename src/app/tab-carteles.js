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
      const one=kitResolve(Object.assign({},c0,{kind,num,composition:'single',total:lines.length,texto:lines[i],bg:fmt==='mp4'?st.exp.bg:'alpha',bgc:st.exp.bgc})); await ensureFont([one.font]);
      const D=elDur(one), fname=`${String(i+1).padStart(2,'0')}_${tag}_${num}_${plain(crtPlain(lines[i])).slice(0,40)||'texto'}.${ext}`.replace(/__+/g,'_');
      let blob=fmt==='png'?null:await renderVideo(fname,[{job:{cfg:one,ub:{}},t0:0,D}],D,fmt,(f,N)=>{ prog((i+f/N)/lines.length); status(`${tag} ${i+1} de ${lines.length} · fotograma ${f+1} de ${N}…`); },{dims:[W,H],fps});
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; await new Promise(r=>setTimeout(r,30)); }
    await deliverInto('LEEME.txt', new Blob([`Serie de ${lines.length} carteles (${ELEMENTS[kind].label}) · ${W}×${H} · ${fps} fps · ${fmt.toUpperCase()}\nCreado con Choky Studio v${VERSION}\n\n`+lines.map((l,i)=>`${String(i+1).padStart(2,'0')}: ${crtPlain(l)}`).join('\n')],{type:'text/plain'})); },{folder:true}); }
const posterKit=makeKit({tab:'carteles', kinds:CRT_KINDS_LIST, defaults:Object.fromEntries(CRT_KINDS_LIST.map(k=>[k,{tema:'amarillo'}])),
  adaptFormat:formatPoster,
  warn:c=>crtWarn(c),
  info:c=>'Escribe *entre asteriscos* las palabras que van en color de acento. Sale centrado (lo colocas en Premiere); la caja crece con el texto y salta de línea al llegar al ancho máximo. Nunca se corta.',
  extra:[{label:'Exportar serie numerada (un archivo por línea)', run:K=>crtSerie(K)}]});


// Capa DOM de edición. El lienzo de render y los datos del preset conservan su formato.
(function mountPosterFrameEditor(){
  const stage=$('stage'), canvas=$('cv'), page=document.querySelector('[data-page=carteles]');
  const toggle=document.createElement('button');
  toggle.id='posterEditFrame';
  toggle.type='button';
  toggle.textContent='Editar marco';
  toggle.title='Pausa la vista previa. Arrastra el marco para moverlo o usa la esquina para cambiar su tamaño.';
  $('replay').after(toggle);
  const frame=document.createElement('div');
  frame.className='poster-frame-edit';
  frame.hidden=true;
  frame.tabIndex=0;
  frame.setAttribute('aria-label','Marco de Noticia / Foco. Muévelo con las flechas. Mayúsculas aumenta el paso.');
  frame.innerHTML='<span aria-hidden="true"></span>';
  const guides=document.createElement('div');
  guides.className='motion-snap-guides';
  guides.hidden=true;
  guides.setAttribute('aria-hidden','true');
  guides.innerHTML='<span></span><span></span>';
  stage.append(frame,guides);
  const tools=document.createElement('div');
  tools.className='poster-frame-tools';
  tools.setAttribute('role','group');
  tools.setAttribute('aria-label','Edición del marco');
  tools.hidden=true;
  tools.innerHTML=`<button type="button" data-frame="undo" title="Deshacer (Ctrl+Z)">Deshacer</button>
    <button type="button" data-frame="redo" title="Rehacer (Ctrl+Mayús+Z)">Rehacer</button>
    <button type="button" data-frame="center">Centrar</button>
    <button type="button" data-frame="reset">Restablecer marco</button>
    <label><input type="checkbox" data-frame-lock checked>Proporción fija</label>
    <label><input type="checkbox" data-frame-snap title="Mantén Alt para mover libremente">Ajustar a guías</label>`;
  toggle.after(tools);
  const undo=[], redo=[], geometryKeys=['pos','offX','offY','marcoW','marcoH','fuenteTxt'];
  let enabled=false, drag=null, scope='', baseline=null;
  const geometry=c=>Object.fromEntries(geometryKeys.map(key=>[key,c[key]]));
  const same=(a,b)=>Boolean(a&&b&&geometryKeys.every(key=>a[key]===b[key]));
  const box=(W,H,c)=>crtNewsFrame(canvas.getContext('2d'),W,H,c,unitOf(W,H)*(+c.scale||1));

  function updateButtons(){
    tools.querySelector('[data-frame=undo]').disabled=!undo.length;
    tools.querySelector('[data-frame=redo]').disabled=!redo.length;
  }
  function resetHistory(){
    drag=null;
    scope=projectEditorKey('chokyTab_carteles');
    baseline=posterKit.state().kind==='cartel_noticia'?geometry(posterKit.cfg()):null;
    undo.length=redo.length=0;
    updateButtons();
  }
  function remember(before,next){
    if(!before||same(before,next)) return;
    undo.push(before);
    if(undo.length>20) undo.shift();
    redo.length=0;
    baseline=next;
    updateButtons();
  }
  function commit(fields,before=geometry(posterKit.cfg())){
    const next={...before,...fields};
    remember(before,next);
    posterKit.setFields(next);
    updateFrame();
  }
  function step(back){
    const from=back?undo:redo, to=back?redo:undo;
    const next=from.pop();
    if(!next) return;
    to.push(geometry(posterKit.cfg()));
    baseline=next;
    posterKit.setFields(next);
    updateButtons();
  }
  function showGuides(x=null,y=null){
    guides.hidden=x===null&&y===null;
    const [vertical,horizontal]=guides.children;
    vertical.hidden=x===null; horizontal.hidden=y===null;
    vertical.style.left=x+'%'; horizontal.style.top=y+'%';
  }

  function updateFrame(){
    const available=curTab==='carteles'&&posterKit.state().kind==='cartel_noticia';
    toggle.hidden=!available;
    if(!available) enabled=false;
    frame.hidden=!available||!enabled||playing||!!pv;
    tools.hidden=frame.hidden;
    toggle.setAttribute('aria-pressed',String(!frame.hidden));
    if(frame.hidden){ showGuides(); return; }
    const c=posterKit.cfg(), W=canvas.width, H=canvas.height;
    const {X,Y,fw,fh}=box(W,H,c);
    Object.assign(frame.style,{left:100*X/W+'%',top:100*Y/H+'%',width:100*fw/W+'%',height:100*fh/H+'%'});
  }
  toggle.addEventListener('click',()=>{
    const open=frame.hidden;
    if(open){
      if(scope!==projectEditorKey('chokyTab_carteles')||!same(baseline,geometry(posterKit.cfg()))) resetHistory();
      $('peakBtn').click();
      tt=crtDur(posterKit.cfg())/2;
      $('scrub').value=tt;
    }
    enabled=open;
    updateFrame();
    if(open) frame.focus({preventScroll:true});
  });
  page.addEventListener('input',updateFrame);
  page.addEventListener('change',event=>{
    const field=event.target.dataset.f;
    if(posterKit.state().kind==='cartel_noticia'&&baseline&&field&&
      (geometryKeys.includes(field)||['L_offX','L_offY','L_posV','L_posH'].includes(field))){
      const next=geometry(posterKit.cfg());
      remember(baseline,next);
    }
  });
  for(const id of ['play','replay','peakBtn','scrub']) $(id).addEventListener('click',()=>{enabled=false;updateFrame();});
  $('scrub').addEventListener('input',()=>{enabled=false;updateFrame();});
  tools.addEventListener('click',e=>{
    const action=e.target.dataset.frame;
    if(busy||frame.hidden||drag||!action) return;
    if(action==='undo'||action==='redo') step(action==='undo');
    else{
      const defaults=ELEMENTS.cartel_noticia.defaults;
      commit(action==='center'?{pos:'c',offX:0,offY:0}:{pos:'c',offX:0,offY:0,marcoW:defaults.marcoW,marcoH:defaults.marcoH});
    }
  });
  frame.addEventListener('dblclick',()=>{
    if(busy) return;
    const field=page.querySelector('[data-f=fuenteTxt]');
    field?.focus(); field?.select();
  });
  document.addEventListener('keydown',e=>{
    if(frame.hidden||busy||drag||e.target.closest('input,textarea,select,[contenteditable]')) return;
    const key=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&['z','y'].includes(key)){
      e.preventDefault(); step(key==='z'&&!e.shiftKey);
    }else if(e.target===frame&&['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
      e.preventDefault();
      const c=posterKit.cfg(), jump=e.shiftKey?10:1;
      commit({offX:c.offX+jump*(Number(key==='arrowright')-Number(key==='arrowleft')),
        offY:c.offY+jump*(Number(key==='arrowdown')-Number(key==='arrowup'))});
    }
  });
  frame.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag||busy) return;
    const {width,height}=canvas.getBoundingClientRect(), W=canvas.width,H=canvas.height,c=posterKit.cfg();
    drag={pointer:event.pointerId,x:event.clientX,y:event.clientY,width,height,W,H,c,
      resize:event.target!==frame,lock:tools.querySelector('[data-frame-lock]').checked};
    frame.focus({preventScroll:true});
    event.preventDefault();
  });
  frame.addEventListener('pointermove',event=>{
    if(drag?.pointer!==event.pointerId||frame.hidden) return;
    const {x,y,width,height,W,H,c,resize}=drag;
    const dx=(event.clientX-x)*W/width,dy=(event.clientY-y)*H/height;
    if(!drag.moved&&Math.abs(event.clientX-x)+Math.abs(event.clientY-y)<2) return;
    if(!drag.moved) frame.setPointerCapture(event.pointerId);
    drag.moved=true;
    if(resize){
      const w=+c.marcoW||62,h=+c.marcoH||58;
      if(drag.lock){
        const fw=w*W/100,fh=h*H/100;
        const factor=clamp(1+(fw*dx+fh*dy)/(fw*fw+fh*fh),Math.max(20/w,20/h),Math.min(90/w,85/h));
        posterKit.previewFields({marcoW:Math.round(w*factor),marcoH:Math.round(h*factor)});
      }else posterKit.previewFields({marcoW:Math.round(clamp(w+100*dx/W,20,90)),marcoH:Math.round(clamp(h+100*dy/H,20,85))});
    } else {
      const u=unitOf(W,H), next={offX:c.offX+dx/u,offY:c.offY+dy/u};
      if(tools.querySelector('[data-frame-snap]').checked&&!event.altKey){
        const {X,Y,fw,gh}=box(W,H,c);
        const x=previewSnapAxis(100*(X+dx)/W,100*fw/W), y=previewSnapAxis(100*(Y+dy)/H,100*gh/H);
        next.offX=c.offX+(x.position*W/100-X)/u;
        next.offY=c.offY+(y.position*H/100-Y)/u;
        showGuides(x.guide,y.guide);
      }else showGuides();
      posterKit.previewFields({offX:Math.round(next.offX),offY:Math.round(next.offY)});
    }
    updateFrame();
  });
  function finish(event){
    if(drag?.pointer!==event.pointerId) return;
    const before=geometry(drag.c), moved=drag.moved;
    drag=null;
    showGuides();
    if(posterKit.state().kind!=='cartel_noticia') return;
    if(event.type==='pointerup'&&moved) commit(geometry(posterKit.cfg()),before);
    else if(moved){ posterKit.previewFields(before); updateFrame(); }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) frame.addEventListener(event,finish);
  frame.addEventListener('pointerleave',e=>{ if(!drag?.moved) finish(e); });
  const render=posterKit.render;
  posterKit.render=()=>{ if(scope!==projectEditorKey('chokyTab_carteles')) resetHistory(); render();updateFrame(); };
  const setState=posterKit.setState, loadPreset=posterKit.loadPreset;
  posterKit.setState=state=>{ setState(state); resetHistory(); };
  posterKit.loadPreset=async name=>{ await loadPreset(name); resetHistory(); };
  addTabLife('carteles',{onShow:updateFrame,onHide(){
    if(drag){ posterKit.previewFields(geometry(drag.c)); drag=null; }
    enabled=false; frame.hidden=toggle.hidden=tools.hidden=guides.hidden=true;
  }});
  new ResizeObserver(()=>{ if(enabled) updateFrame(); }).observe(stage);
  resetHistory();
  updateFrame();
})();
