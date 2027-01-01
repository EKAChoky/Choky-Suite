// ---------- v4.9: PESTAÑA EFECTOS (efectos en un clic para Premiere) ----------
// Tipos: los 15 efectos con transparencia + Texto 3D + Logo 3D. Extras: presets de Premiere (.prfpset), pack de 24 transiciones
// (motor de Stingers: clip con alfa + máscara, corte en el nombre, LEEME y hoja con todas) y el fondo de la vista previa
// (imagen de ejemplo, tu imagen o un fotograma de tu video) para ver el efecto sobre tu material.
const FX_PACK = [
  ['Circulo_zoom',{forma:'circle'}],['Estrella_giro',{forma:'star',giro:360}],['Hexagono_copias',{forma:'hex',copias:5,escalonado:40}],['Corazon',{forma:'heart'}],
  ['Mancha_liquida',{forma:'blob'}],['Tinta',{forma:'tinta',giro:-90}],['Cuadrado_zoom',{forma:'rect',giro:45}],['Cuadrado_cruza',{forma:'rect',mov:'sweep',dir:'l'}],
  ['Barrido_diagonal',{forma:'diag',dir:'l'}],['Barrido_vertical',{forma:'diag',dir:'u'}],['Barras',{forma:'bars',copias:6,escalonado:30}],['Zigzag',{forma:'zigzag',dir:'r'}],
  ['Particulas',{forma:'burst',escalonado:50}],['Pixeles',{forma:'pixeles'}],['Glitch',{forma:'glitch',estela:2}],['Deslizamiento_desenfoque',{forma:'desliz',dir:'l'}],
  ['Deslizamiento_desenfoque_arriba',{forma:'desliz',dir:'d'}],['Giro_reloj',{forma:'reloj'}],['Cortinas',{forma:'cortinas'}],['Persianas',{forma:'persiana',copias:8,escalonado:40}],
  ['Circulo_sigue',{forma:'circle',mov:'sweep',salida:'sigue',dir:'l'}],['Estrella_encoge',{forma:'star',salida:'encoge',giro:-180}],['Circulos_estela',{forma:'circle',copias:3,escalonado:30,estela:3}],['Mi_PNG',{forma:'png'}]];
const fxStgPng = ()=>{ try{ return (KIT.stingers&&KIT.stingers.cfg().img_forma)||''; }catch(e){ return ''; } };   /* tu PNG: el de la pestaña Stingers */
const fxPackCfg = (K,p)=>kitResolve(Object.assign({kind:'stg'},KIT_COMMON,cloneJ(ELEMENTS.stg.defaults||{}),{tema:K.cfg().tema&&K.cfg().tema!=='none'?K.cfg().tema:'manada',logo:'none',dur:1.2,corte:50},p,p.forma==='png'?{img_forma:fxStgPng()}:{},{bg:'alpha'}));
async function fxPack(K){ const st=K.state(), [W,H]=K.dims(K.cfg()), fps=+st.exp.fps, fmt=['mov','prores','webm'].includes(st.exp.fmt)?st.exp.fmt:'mov', ext=fmtExt(fmt);
  const list=FX_PACK.filter(([n,p])=>p.forma!=='png'||fxStgPng());
  run(`Pack_transiciones_Choky_${W}x${H}_${fps}fps`, async ()=>{ await K.loadAssets(); const lines=[], N=list.length*2; let k=0;
    for(let i=0;i<list.length;i++){ if(cancel) return; const [nm,p]=list[i], c=fxPackCfg(K,p), D=elDur(c), cut=stgCut(c), tag=`_corte${Math.round(cut*1000)}ms_f${Math.round(cut*fps)}`, n2=String(i+1).padStart(2,'0');
      for(const [out,f,suf] of [['classic',fmt,`.${ext}`],['matte','mp4','_mascara.mp4']]){ const one=Object.assign({},c,{stgOut:out}); if(out==='matte') (elOf(one).sounds||[]).forEach(([e])=>{ one['v_'+e]=0; });
        const fname=`${n2}_${nm}${tag}_${W}x${H}_${fps}fps${suf}`; let blob=await renderVideo(fname,[{job:{cfg:one,ub:{}},t0:0,D}],D,f,(a,b)=>{ prog((k+a/b)/N); status(`Transición ${i+1} de ${list.length} · ${out==='matte'?'máscara':'clip'} · fotograma ${a+1} de ${b}…`); },{dims:[W,H],fps});
        if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; k++; await new Promise(r=>setTimeout(r,20)); }
      lines.push(`${n2}  ${nm.replace(/_/g,' ')}  ·  ${D.toFixed(2)} s  ·  corte en ${Math.round(cut*1000)} ms (fotograma ${Math.round(cut*fps)})`); }
    // hoja con todas en el momento del corte
    const cols=6, rows=Math.ceil(list.length/cols), tw=320, th=Math.round(tw*H/W), sheet=new OffscreenCanvas(cols*tw,rows*(th+26)), sx=sheet.getContext('2d'); sx.fillStyle='#22202A'; sx.fillRect(0,0,sheet.width,sheet.height);
    for(let i=0;i<list.length;i++){ const c=fxPackCfg(K,list[i][1]), oc=new OffscreenCanvas(tw,th), x=oc.getContext('2d'); x.fillStyle='#3a3646'; x.fillRect(0,0,tw,th); elDraw(x,tw,th,stgCut(c)*0.5,c,true);
      sx.drawImage(oc,(i%cols)*tw,Math.floor(i/cols)*(th+26)); sx.fillStyle='#FFFFFF'; sx.font='600 15px Inter, sans-serif'; sx.fillText(String(i+1).padStart(2,'0')+' '+list[i][0].replace(/_/g,' '),(i%cols)*tw+8,Math.floor(i/cols)*(th+26)+th+18); }
    await deliverInto('00_Vista_del_pack.png', await sheet.convertToBlob({type:'image/png'}));
    await deliverInto('LEEME.txt', new Blob([[`Pack de ${list.length} transiciones · Choky Studio v${VERSION} · ${W}×${H} · ${fps} fps`,'',
      'Cada transición tiene dos archivos:','  NN_Nombre_corteXXXms_fYY…  = el clip con transparencia (va en la pista de ENCIMA, centrado en el corte entre tus dos clips)',
      '  NN_Nombre…_mascara.mp4      = la máscara en blanco y negro (para «Mate de seguimiento»: la escena nueva aparece DENTRO de la forma)','',
      'En el nombre va el punto de corte: en ese milisegundo (y fotograma) la pantalla está tapada: corta ahí tus clips.','',...lines,'',
      'Con mate de seguimiento: V1 = clip anterior · V2 = clip nuevo · V3 = la máscara · V4 = el clip de color.','En V2: Efectos → Claves → Mate de seguimiento → Mate: Video 3 · Composición con: Luma del mate. Oculta el ojo de V3.',
      '','Guías: GUIA_EFECTOS.md y GUIA_STINGERS.md (junto al programa).'].join('\r\n')],{type:'text/plain'})); },{folder:true}); }
// presets de Premiere: el archivo principal, el de capa de ajuste y uno de prueba
function fxPremiere(){ const P=prAll(); run('Choky_presets_Premiere', async ()=>{ await deliverInto('Choky_Efectos.prfpset',new Blob([P.clips],{type:'application/xml'}));
    await deliverInto('Choky_Capa_de_ajuste.prfpset',new Blob([P.adj],{type:'application/xml'})); await deliverInto('PRUEBA_importar_primero.prfpset',new Blob([P.test],{type:'application/xml'}));
    await deliverInto('LEEME.txt',new Blob([['Presets de efectos para Premiere Pro · Choky Studio v'+VERSION,'',
      '1) Primero importa PRUEBA_importar_primero.prfpset: Efectos → clic derecho en «Ajustes preestablecidos» → Importar ajustes preestablecidos.','   Si aparece la carpeta «Choky Studio · PRUEBA», todo va bien.',
      '2) Importa Choky_Efectos.prfpset (zooms, sacudidas, golpes, entradas y salidas) y Choky_Capa_de_ajuste.prfpset.','3) Arrastra un preset al clip. Los de entrada se pegan al principio del clip; los de salida, al final.','',
      'Guía completa: GUIA_EFECTOS.md (junto al programa).'].join('\r\n')],{type:'text/plain'})); },{folder:true}); }
// fondo de la vista previa (solo en esta pestaña): cuadros, imagen de ejemplo o tu imagen / fotograma de tu video
let fxBg = '';
function fxSampleImage(){ const c=document.createElement('canvas'); c.width=1280; c.height=720; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,720); g.addColorStop(0,'#5BA7E0'); g.addColorStop(0.55,'#F4C58A'); g.addColorStop(1,'#3B2B4F'); x.fillStyle=g; x.fillRect(0,0,1280,720);
  x.fillStyle='#FFE7A8'; x.beginPath(); x.arc(930,300,70,0,TAU); x.fill(); [['#5B4A7A',430,0.5],['#3E3358',520,0.8],['#2A2340',600,1.3]].forEach(([col,y,f])=>{ x.fillStyle=col; x.beginPath(); x.moveTo(0,720); for(let X=0;X<=1280;X+=20) x.lineTo(X,y+Math.sin(X/1280*Math.PI*2*f+f)*50+Math.sin(X/90)*8); x.lineTo(1280,720); x.closePath(); x.fill(); });
  x.fillStyle='#1B1626'; x.beginPath(); x.arc(560,520,34,0,TAU); x.fill(); x.fillRect(530,550,60,120); x.fillStyle='rgba(255,255,255,.85)'; x.font='700 26px Inter, sans-serif'; x.fillText('Imagen de ejemplo',40,680); return c.toDataURL('image/jpeg',0.9); }
function fxApplyBg(){ const cv=$('cv'); if(!cv) return; const want=curTab==='efectos'&&fxBg?`url("${fxBg}") center/cover no-repeat`:''; if(cv.dataset.fxbg!==want){ cv.style.background=want; cv.dataset.fxbg=want; } }
addTabLife('efectos', {
  onShow:fxApplyBg,
  onHide(){ const cv=$('cv'); cv.style.background=''; cv.dataset.fxbg=''; }
});
function fxPickBg(){ const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*,video/*'; inp.onchange=async()=>{ const f=inp.files[0]; if(!f) return;
    try{ if(/^video\//.test(f.type)){ const v=document.createElement('video'); v.muted=true; v.src=URL.createObjectURL(f); await new Promise((r,j)=>{ v.onloadeddata=r; v.onerror=()=>j(new Error('no pude abrir ese video')); });
        v.currentTime=Math.min(1,(v.duration||2)/2); await new Promise(r=>{ v.onseeked=r; }); const c=document.createElement('canvas'); c.width=v.videoWidth; c.height=v.videoHeight; c.getContext('2d').drawImage(v,0,0); fxBg=c.toDataURL('image/jpeg',0.88); URL.revokeObjectURL(v.src); }
      else { const im=await readImage(f); const c=document.createElement('canvas'), s=Math.min(1,1920/im.width); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s); c.getContext('2d').drawImage(im,0,0,c.width,c.height); fxBg=c.toDataURL('image/jpeg',0.88); }
      fxApplyBg(); say('efectos_st','Vista previa sobre tu material. (El fondo solo se ve aquí: los videos salen con transparencia.)'); }
    catch(e){ say('efectos_st','No pude usar ese archivo: '+errTxt(e)); } }; inp.click(); }
function fxCinematicInfo(c){
  if(!ELEMENTS[c.kind]?.cinematic) return '';
  if(c.kind==='fx_vhs_crt'&&c.cineMode==='source'){
    return c.img_cineSource?
      'La imagen fija seleccionada se procesa y queda incluida en el archivo. La referencia de vista previa es independiente.':
      'Elige una imagen fija para aplicar la distorsión y exportar la composición.';
  }
  return 'Con un perfil alfa, coloca la superposición encima de tu video. El archivo no deforma las pistas inferiores en Premiere.';
}
makeKit({tab:'efectos', kinds:['texto3d','logo3d',...FX_KINDS,...CINE_KINDS],info:fxCinematicInfo,
  checkMedia(c){
    if(c.kind==='fx_vhs_crt'&&c.cineMode==='source'&&!cineInput(c))
      throw new Error('Elige una imagen fija disponible para exportar la composición VHS / CRT.');
  },
  extra:[{label:'⬇ Presets de Premiere (.prfpset) + archivo de prueba', run:()=>fxPremiere()},
    {label:'⬇ Pack de 24 transiciones para Premiere (carpeta con LEEME)', run:K=>fxPack(K)},
    {preview:true,label:'Vista previa sobre una imagen de ejemplo', run:()=>{ fxBg=fxSampleImage(); fxApplyBg(); }},
    {preview:true,label:'Vista previa sobre mi imagen o un fotograma de mi video…', run:()=>fxPickBg()},
    {preview:true,label:'Vista previa sin fondo (cuadros)', run:()=>{ fxBg=''; fxApplyBg(); }}]});
window.__fx={pack:FX_PACK, packCfg:K=>FX_PACK.map(([n,p])=>fxPackCfg(K||KIT.efectos,p)), bg:()=>fxBg, sample:()=>{ fxBg=fxSampleImage(); fxApplyBg(); }};
window.__t49={KIT, kitResolve, KIT_COMMON, DEF};   /* para las pruebas */

(function focusEditor(){
  const K=KIT.efectos, canvas=$('cv'), stage=$('stage'), root=document.querySelector('[data-page="efectos"]');
  const toggle=document.createElement('button'), frame=document.createElement('div');
  toggle.id='editFocus';
  toggle.textContent='Editar foco';
  toggle.hidden=frame.hidden=true;
  $('replay').after(toggle);
  frame.className='poster-frame-edit focus-edit';
  frame.tabIndex=0;
  frame.setAttribute('aria-label','Mover foco con flechas. Usa + y − para cambiar el tamaño.');
  frame.innerHTML='<span title="Arrastra para cambiar el tamaño"></span>';
  stage.append(frame);
  let active=false,drag;
  function sync(){
    toggle.hidden=curTab!=='efectos'||K.state().kind!=='fx_focus'||!!pv;
    if(toggle.hidden||playing) active=false;
    toggle.setAttribute('aria-pressed',String(active));
    frame.hidden=!active;
    if(!active) return;
    const c=K.cfg(),r=focusRadius(canvas.width,canvas.height,c);
    Object.assign(frame.style,{left:c.fxX+'%',top:c.fxY+'%',width:200*r/canvas.width+'%',height:200*r/canvas.height+'%'});
    frame.firstChild.style.left=c.fxX>50?'0':'100%';
  }
  toggle.onclick=()=>{
    if(!active){
      $('scrub').value=Math.min(.75,K.cfg().dur*.8);
      $('scrub').dispatchEvent(new Event('input'));
    }
    active=!active;
    sync();
    if(active) frame.focus({preventScroll:true});
  };
  frame.onpointerdown=e=>{
    if(busy||drag||e.button!==0) return;
    const c=K.cfg(),box=canvas.getBoundingClientRect();
    drag={id:e.pointerId,c,box,x:e.clientX,y:e.clientY,resize:e.target!==frame,scope:projectEditorKey('chokyTab_efectos')};
    frame.setPointerCapture(e.pointerId);
  };
  frame.onpointermove=e=>{
    if(!active||!drag||drag.id!==e.pointerId||busy) return;
    const {c,box,resize,x,y}=drag;
    const dx=e.clientX-x,dy=e.clientY-y;
    const percent=v=>clamp(Math.round(v),0,100);
    drag.next=resize?{fxSize2:clamp(5*Math.round((c.fxSize2+(c.fxX>50?-dx:dx)*100*canvas.width/(190*unitOf(canvas.width,canvas.height)*box.width))/5),30,250)}:
      {fxX:percent(+c.fxX+100*dx/box.width),fxY:percent(+c.fxY+100*dy/box.height)};
    K.previewFields(drag.next);
    sync();
  };
  function finish(e){
    if(!drag||drag.id!==e.pointerId) return;
    const {c,next,scope}=drag;
    drag=null;
    if(next&&K.state().kind==='fx_focus'&&scope===projectEditorKey('chokyTab_efectos'))
      K.setFields(e.type==='pointerup'?next:{fxX:c.fxX,fxY:c.fxY,fxSize2:c.fxSize2});
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture']) frame.addEventListener(name,finish);
  frame.onkeydown=e=>{
    const c=K.cfg(), move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(busy||(!move&&!['+','-'].includes(e.key))) return;
    e.preventDefault();
    K.setFields(move?{fxX:clamp(+c.fxX+move[0],0,100),fxY:clamp(+c.fxY+move[1],0,100)}:
      {fxSize2:clamp(+c.fxSize2+(e.key==='+'?5:-5),30,250)});
  };
  const render=K.render;
  K.render=()=>{render();sync();};
  for(const id of ['play','replay','peakBtn','scrub']) $(id).addEventListener('click',()=>{active=false;sync();});
  $('scrub').addEventListener('input',()=>{active=false;sync();});
  new MutationObserver(()=>{if(active&&playing) sync();}).observe($('play'),{childList:true});
  root.addEventListener('input',sync);
  new ResizeObserver(sync).observe(stage);
  addTabLife('efectos',{onShow:sync,onHide(){active=false;drag=null;toggle.hidden=frame.hidden=true;}});
})();
