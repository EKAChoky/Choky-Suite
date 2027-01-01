// ---------- PESTAÑA STINGERS (v4.5 M1): transiciones a medida sin After Effects ----------
// «Exportar video» (el del kit) = stinger CLÁSICO para OBS (WebM/MOV con alfa; el nombre lleva el corte en ms y en fotogramas).
// Extras: Track Matte de OBS (color + máscara lado a lado en el mismo video: 3840×1080 / 5120×1440) y clip para Premiere
// (clásico + color y máscara por separado para «Mate de seguimiento»). Línea de tiempo con el punto de corte y los sonidos.
const STG_ALPHA = f=>['mov','prores','webm'].includes(f)?f:'webm';
const stgTag = (c,fps)=>`_corte${Math.round(stgCut(c)*1000)}ms_f${Math.round(stgCut(c)*fps)}`;
const stgMute = c=>{ (elOf(c).sounds||[]).forEach(([e])=>{ c['v_'+e]=0; }); return c; };
function stgOne(K,out,extra){ return Object.assign(kitResolve(Object.assign({},K.cfg(),{_photo:photo})),{stgOut:out,bg:'alpha'},extra||{}); }
// Track Matte lado a lado (un solo archivo con alfa)
function stgTrackMatte(K){ const st=K.state(), c0=kitResolve(K.cfg()), [W,H]=K.dims(c0), fps=+st.exp.fps, fmt=STG_ALPHA(st.exp.fmt);
  run(`${K.fname(c0)}_TrackMatte${stgTag(c0,fps)}_${2*W}x${H}_${fps}fps_${fmtTail(fmt)}`, async name=>{ await K.loadAssets(); const one=stgOne(K,'sbs'), D=elDur(one);
    const blob=await renderVideo(name,[{job:{cfg:one,ub:K.job().ub},t0:0,D}],D,fmt,frameProg('Track Matte · '),{dims:[2*W,H],fps,streamMOV:!!stgProStyle(one)}); if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(name,blob); }); }
// Premiere: carpeta con el clip clásico, el color del Track Matte y la máscara (MP4 en blanco y negro, sin sonido) + LEEME
function stgPremiere(K){ const st=K.state(), c0=kitResolve(K.cfg()), [W,H]=K.dims(c0), fps=+st.exp.fps, fmt=STG_ALPHA(st.exp.fmt==='webm'?'prores':st.exp.fmt), ext=fmtExt(fmt), tag=stgTag(c0,fps), base=K.fname(c0);
  const parts=[['classic',`01_${base}_clasico${tag}_${W}x${H}_${fps}fps.${ext}`,fmt],['tmColor',`02_${base}_mate_color_${W}x${H}_${fps}fps.${ext}`,fmt],['matte',`03_${base}_mate_mascara_${W}x${H}_${fps}fps.mp4`,'mp4']];
  run(`${base}_Premiere`, async ()=>{ await K.loadAssets(); const ub=K.job().ub;
    for(let i=0;i<parts.length;i++){ if(cancel) return; const [out,fname,f]=parts[i], one=stgOne(K,out); if(out==='matte') stgMute(one); const D=elDur(one);
      let blob=await renderVideo(fname,[{job:{cfg:one,ub:out==='matte'?{}:ub},t0:0,D}],D,f,(k,N)=>{ prog((i+k/N)/parts.length); status(`Clip ${i+1} de ${parts.length} · fotograma ${k+1} de ${N}…`); },{dims:[W,H],fps,streamMOV:!!stgProStyle(one)});
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; await new Promise(r=>setTimeout(r,30)); }
    const cut=stgCut(c0);
    await deliverInto('LEEME.txt', new Blob([[`Stinger «${elOf(c0).label}» · ${W}×${H} · ${fps} fps · ${elDur(c0).toFixed(2)} s · corte en ${Math.round(cut*1000)} ms (fotograma ${Math.round(cut*fps)})`,
      `Creado con Choky Studio v${VERSION}`,'',
      'A) Transición normal: pon 01 en la pista de encima, centrado en el corte entre los dos clips (el corte del montaje en el fotograma indicado).',
      'B) Con mate de seguimiento (la escena nueva aparece DENTRO de la forma):',
      '   V1 = clip anterior · V2 = clip nuevo, empezando donde empieza la transición · V3 = 03 (máscara) · V4 = 02 (color).',
      '   En V2: Efectos → Claves → «Mate de seguimiento» (Track Matte Key) → Mate: Video 3 · Composición con: Luma del mate. Oculta el ojo de V3.',
      '   Blanco = se ve el clip nuevo; negro = se ve el anterior.','','Guía completa: GUIA_STINGERS.md (junto al programa).'].join('\r\n')],{type:'text/plain'})); },{folder:true}); }
// línea de tiempo: tapar → corte → descubrir, los sonidos y la posición de la vista previa
function stgTimeline(K){
  const box=$('stingers_tl');
  const c=kitResolve(K.cfg()), D=elDur(c), cut=stgCut(c), fps=+K.state().exp.fps;
  const timing=stgProStyle(c)?stgProTime(c):null;
  const timeInput=(id,label,value,min,max,step)=>`<label>${label}<input id="stg_time_${id}" type="number"
    data-stg-time="${id}" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`;
  const controls=timing?`<div class="chart-fields">
    ${timeInput('in','Entrada (s)',timing.start.toFixed(3),.15,3,.001)}
    ${timeInput('hold','Pausa de cobertura (s)',timing.hold.toFixed(3),.2,2,.001)}
    ${timeInput('out','Salida (s)',Math.max(.15,D-timing.end).toFixed(3),.15,3,.001)}
    ${timeInput('bias','Corte dentro de la pausa (%)',Math.round(timing.bias*100),35,65,1)}
  </div>`:'';
  box.innerHTML=`${controls}<canvas width="900" height="96" aria-label="Línea de tiempo del stinger: dura ${D.toFixed(2)} s y el corte está en ${Math.round(cut*1000)} ms"></canvas>
    <div class="btnrow"><button id="stingers_showCut" type="button">Ver el corte</button></div>
    <p class="hint" id="stingers_cutReadout">Corte: <b>${Math.round(cut*1000)} ms</b> · fotograma <b>${Math.round(cut*fps)}</b> a ${fps} fps (va en el nombre del archivo). En OBS: Transición «Stinger» → Punto de transición en milisegundos = ${Math.round(cut*1000)}.</p>`;
  K._tl={cv:box.querySelector('canvas'),D,cut,timing,cues:elCues(c)};
  stgTlDraw(K);
}
function stgSetTime(K,input){
  if(!input.validity.valid||!Number.isFinite(input.valueAsNumber)) return;
  const id=input.dataset.stgTime, c=K.cfg(), timing=stgProTime(c);
  const duration={in:timing.start,hold:timing.hold,out:timing.D-timing.end,bias:timing.bias*100};
  duration[id]=input.valueAsNumber;
  const dur=duration.in+duration.hold+duration.out;
  const cut=duration.in+duration.hold*duration.bias/100;
  const focused=document.activeElement===input;
  K.setFields({dur,corte:100*cut/dur,proHold:duration.hold,proCutBias:duration.bias});
  if(focused) $(input.id)?.focus({preventScroll:true});
}
function stgTlDraw(K){ const L=K._tl; if(!L||!L.cv.isConnected) return; const x=L.cv.getContext('2d'), W=L.cv.width, H=L.cv.height, X=s=>12+(W-24)*s/L.D;
  x.clearRect(0,0,W,H); x.font='600 13px Inter, sans-serif'; x.textBaseline='middle';
  const {start=L.cut,end=L.cut}=L.timing||{};
  x.fillStyle='#3B2F66'; x.fillRect(X(0),30,X(start)-X(0),26);
  if(L.timing){ x.fillStyle='#755313'; x.fillRect(X(start),30,X(end)-X(start),26); }
  x.fillStyle='#1F4D3A'; x.fillRect(X(end),30,X(L.D)-X(end),26);
  x.fillStyle='#FFFFFF'; x.textAlign='center';
  for(const [a,b,label] of [[0,start,'Tapa la pantalla'],[start,end,'Pausa'],[end,L.D,'Descubre la escena nueva']])
    if(X(b)-X(a)>45) x.fillText(label,(X(a)+X(b))/2,43,X(b)-X(a)-8);
  x.strokeStyle='#888'; x.lineWidth=1; for(let s=0;s<=L.D+1e-6;s+=0.1){ const big=Math.abs(s-Math.round(s*2)/2)<1e-6; x.beginPath(); x.moveTo(X(s),58); x.lineTo(X(s),big?68:63); x.stroke(); if(big){ x.fillStyle='#BBB'; x.fillText(s.toFixed(1)+' s',X(s),80); } }
  x.fillStyle='#FFD400'; x.fillRect(X(L.cut)-2,18,4,50); x.textAlign='left'; x.fillText('CORTE',Math.min(X(L.cut)+6,W-60),12);
  L.cues.forEach(([e,t])=>{ x.fillStyle='#7FD6FF'; x.beginPath(); x.arc(X(t),24,4,0,TAU); x.fill(); });
  if(curTab==='stingers'&&typeof tt==='number'){ const p=Math.min(tt,L.D); x.fillStyle='rgba(255,255,255,.9)'; x.fillRect(X(p)-1,26,2,34); } }
{ const K=makeKit({tab:'stingers', kinds:['stg'], exp:{fmt:'webm'},presetExport:true,
    previewScale:c=>stgProStyle(c)?Number(c.proPreview)||1:1,
    warn:c=>stgWarn(c),
    info:c=>'«Exportar» = stinger clásico para OBS. Para que la escena nueva aparezca dentro de la forma usa «Track Matte para OBS». Guía con los ajustes exactos de OBS y Premiere: GUIA_STINGERS.md.',
    extra:[{label:'Track Matte para OBS (lado a lado)', run:K=>stgTrackMatte(K)},{label:'Clip para Premiere (+ máscara)', run:K=>stgPremiere(K)}]});
  const legacy=document.createElement('button');
  legacy.type='button';
  legacy.textContent='Legacy · Transición clásica';
  legacy.id='stingerLegacy';
  legacy.title='Usa los presets de Transición de Intros y escenas';
  $('stingers_form').before(legacy);

  // Mantener el kit y las claves de Intros para los presets históricos.
  const original=KIT.intros, kinds=$('intros_kinds');
  const modes=document.createElement('div');
  modes.className='chips';
  modes.innerHTML='<button class="chip" type="button">Stingers profesionales</button><button class="chip" aria-pressed="true" type="button">Legacy · Transición clásica</button>';
  modes.hidden=true;
  kinds.before(modes);
  modes.firstChild.onclick=()=>showQuickTool('stingers');
  let previous='intro';
  function displayLegacy(){
    if(curTab!=='intros') return;
    const active=original.state().kind==='stinger';
    if(!active) previous=original.state().kind;
    modes.hidden=!active;
    kinds.hidden=active;
    const nav=active?'stingers':'intros';
    for(const tab of ['stingers','intros']){
      const button=document.querySelector('#side [data-tab="'+tab+'"]');
      if(tab===nav) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    say('tabTitle',TAB_INFO[nav][0]);
    say('tabSub',active?'Legacy · Presets de Transición de Intros y escenas':TAB_INFO.intros[1]);
  }
  const renderIntro=original.render;
  original.render=()=>{renderIntro();displayLegacy();};
  const introHook=TAB_HOOKS.intros;
  TAB_HOOKS.intros=()=>{displayLegacy();return introHook();};
  legacy.onclick=()=>{
    showQuickTool('intros');
    original.openKind('stinger');
  };
  document.querySelector('#side [data-tab=intros]').addEventListener('click',()=>{
    if(original.state().kind==='stinger') original.openKind(previous);
  });
  const preview=K.prevAspect;
  K.prevAspect=()=>{
    const c=K.cfg();
    if(!stgProStyle(c)||c.vista!=='lado') return preview();
    const [w,h]=K.dims(c);
    setPreviewAspect(c.aspect,2*w,h,true,Number(c.proPreview)||1);
  };
  const tl=document.createElement('div');
  tl.id='stingers_tl'; tl.className='stgtl';
  $('stingers_info').before(tl);
  tl.addEventListener('change',event=>{
    if(event.target.dataset.stgTime&&!busy) stgSetTime(K,event.target);
  });
  tl.addEventListener('click',event=>{
    if(event.target.id!=='stingers_showCut'||busy) return;
    if(pv) endPv();
    const c=K.cfg(), scrub=$('scrub');
    const cut=stgCut(c);
    scrub.max=elDur(c);
    scrub.value=cut;
    scrub.dispatchEvent(new Event('input'));
    tt=cut;
    stgTlDraw(K);
  });
  const r0=K.render;
  K.render=()=>{ r0(); stgTimeline(K); };
  $('stingers_form').closest('.page').addEventListener('input',event=>{
    if(event.target.dataset.x==='fps') stgTimeline(K);
  });
  K.render(); addTabLife('stingers', lifeFrame(()=>stgTlDraw(K))); }
