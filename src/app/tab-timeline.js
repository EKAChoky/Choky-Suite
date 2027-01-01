const timelinePage=document.querySelector('[data-page="timeline"]');
const timelineSelect=(k,label,opts)=>({k,label,t:'select',opts});
const timelineRange=(k,label,min,max,unit,step=1)=>({k,label,t:'range',min,max,step,unit});
const timelineSeconds=(k,label,min,max)=>({k,label,t:'number',min,max,step:.05});
const timelineLayoutFields=[
  timelineSelect('timelineLayout','Distribución',[['horizontal','Horizontal'],['vertical','Vertical'],['alternate','Alternada']]),
  timelineSelect('timelineSpacing','Espaciado',[['uniform','Uniforme'],['date','Proporcional a la fecha'],['custom','Personalizado']]),
  timelineSelect('timelineCamera','Cámara',[['overview','Vista general'],['scroll','Desplazamiento continuo'],['follow','Seguir cada evento']])
];
const timelineStyleFields=[
  timelineSelect('timelineStyle','Estilo',Object.entries(TIMELINE_STYLES).map(([key,s])=>[key,s.label])),
  timelineSelect('timelineFont','Tipografía',[['style','Del estilo o del tema'],...KIT_FONTS.map(name=>[name,name])]),
  timelineRange('timelineTextSize','Tamaño de texto',65,145,' %'),
  ...[['timelineInk','Texto','ink'],['timelinePaper','Tarjeta','paper'],['timelineLine','Línea','line'],['timelineMarker','Marcadores','marker']]
    .map(([k,label,property])=>({k,label,t:'tcol',autoColor:c=>timelinePrepare(c)[property]})),
  timelineSelect('timelineMarkerShape','Forma del marcador',[['circle','Círculo'],['ring','Anillo'],['square','Cuadrado'],['diamond','Diamante']]),
  timelineRange('timelineMarkerSize','Radio del marcador a 720p',3,28,' px'),
  timelineSelect('timelineLineStyle','Trazo',[['solid','Continuo'],['dash','Discontinuo'],['dot','Puntos']]),
  timelineRange('timelineLineWidth','Grosor de línea a 720p',1,20,' px'),
  timelineRange('timelineShadow','Sombra de las tarjetas',0,100,' %'),
  timelineRange('timelineGlow','Brillo de los marcadores',0,100,' %')
];
const timelineMotionFields=[
  {k:'timelineDrawLine',t:'check',label:'Dibujar la línea progresivamente'},
  timelineSelect('timelineOrder','Aparición',[['sequence','Secuencial'],['together','Simultánea']]),
  timelineSeconds('timelineDuration','Duración de cada entrada (s)',.15,12),
  timelineSeconds('timelineDelay','Demora inicial (s)',0,12),
  {...timelineSeconds('timelineGap','Espera entre eventos (s)',0,8),show:c=>c.timelineOrder==='sequence'},
  timelineSeconds('timelineHold','Pausa final (s)',.05,24),
  timelineSelect('aEase','Curva de animación',ANIM_EASE),
  timelineSelect('aDir','Dirección de entrada y salida',ANIM_DIR),
  timelineSelect('timelineEnter','Entrada por evento',TIMELINE_ANIMATIONS),
  timelineSelect('timelineExit','Salida de la composición',TIMELINE_ANIMATIONS),
  {...timelineSeconds('timelineExitTime','Duración de la salida (s)',.15,4),show:c=>c.timelineExit!=='none'}
];
const timelineBackgroundFields=[
  ...STUDIO_BACKGROUND_FIELDS,
  {...timelineSelect('backgroundTheme','Tema del fondo',Object.entries(THEMES).filter(([id])=>id!=='none')
    .map(([id,theme])=>[id,theme.label||id])),show:c=>STUDIO_THEME_BACKGROUNDS.includes(c.bgMode)},
  {...timelineRange('backgroundOpacity','Opacidad del fondo',0,100,' %'),show:c=>c.bgMode!=='none'}
];
ELEMENTS.timelineStudio.fields=[...timelineLayoutFields,...timelineStyleFields,...timelineMotionFields,...timelineBackgroundFields];

const timelineSections=new Set();
let timelineSelected=0,timelineEditing=false,timelineDrag,timelineFileTarget;
const timelineFile=document.createElement('input');
timelineFile.type='file';
timelineFile.accept='image/png,image/jpeg,image/webp,image/gif,image/apng';
timelineFile.hidden=true;
const timelineScope=()=>projectEditorKey('chokyTab_timeline');
const timelineToken=()=>({
  scope:timelineScope(),state:timelineKit.state(),rows:timelineKit.state().cfgs.timelineStudio?.timelineEvents
});
const timelineCurrent=token=>curTab==='timeline'&&!busy&&timelineScope()===token.scope&&
  timelineKit.state()===token.state&&timelineKit.state().cfgs.timelineStudio?.timelineEvents===token.rows;

function timelineMedia(c){
  const keys=new Set();
  ELEMENTS.timelineStudio.assetRefs(c,keys);
  return keys;
}
async function timelineLoadMedia(c){
  for(const key of timelineMedia(c)){
    const url=assetGet(key);
    if(!url||Object.hasOwn(ASSET_IMGS,key)) continue;
    try{
      const image=await loadImg(url);
      if(image) ASSET_IMGS[key]=image;
      await animLoad(key,url,1600);
    }catch(error){} // La exportación identifica los archivos que falten.
  }
  await ensureFont([timelinePrepare(c).font]);
}

const timelineKit=makeKit({
  tab:'timeline',kinds:['timelineStudio'],contentLabel:'Eventos',videoOnly:true,compactThemes:true,
  previewLimit:true,presetExport:true,exp:{res:'1920',fps:'30'},renderContent:timelineEditor,loadMedia:timelineLoadMedia,
  checkMedia(c){
    if(!timelineEvents(c).length) throw new Error('Añade un evento antes de exportar.');
    const keys=timelineMedia(c);
    if(c.bgMode==='image'){
      if(!c.img_motionBg) throw new Error('Elige una imagen de fondo antes de exportar.');
      keys.add(c.img_motionBg);
    }
    for(const key of keys) if(!timelineImage(key)) throw new Error('Falta un medio de la línea de tiempo. Vuelve a añadirlo antes de exportar.');
  },
  attachMedia(c){
    if(!c._live||!timelineEditing||curTab!=='timeline'||playing||pv) return;
    c._timelineEditIndex=timelineSelected;
    if(timelineDrag?.next&&timelineCurrent(timelineDrag.token)) c.timelineEvents=timelineDrag.next;
  }
});
timelinePage.append(timelineFile);
timelinePage.querySelector('fieldset > legend').insertAdjacentHTML('afterend',`
  <details class="context-help" id="timelineHelp">
    <summary aria-label="Ayuda para crear una línea de tiempo" title="Ayuda de Timeline Studio">?</summary>
    <p><strong>Eventos.</strong> Pulsa Añadir y escribe «2019-06-15», «Inauguración» y una descripción breve. Usa Cargar imagen para añadir una foto y repite para el siguiente hito.</p>
    <p><strong>Distribución.</strong> Prueba Alternada y Proporcional a la fecha para que los años más separados dejen más espacio. Elige Uniforme para dar el mismo espacio a cada hito.</p>
    <p><strong>Movimiento.</strong> Elige Aparición secuencial y Cámara → Seguir cada evento. Prueba una entrada de 0,8 s y una pausa final de 2 s para leer la última tarjeta.</p>
    <p><strong>Premiere.</strong> Elige Exportar y ProRes con alfa para superponer la cronología, con fondo de lienzo y de salida transparentes. Usa MP4 para una composición con fondo. En Windows, arrastra el archivo de Descargas al panel Proyecto.</p>
  </details>`);

function timelineEditor(host,c,_,fieldHTML){
  const rows=timelineEvents(c);
  timelineSelected=clamp(timelineSelected,0,Math.max(0,rows.length-1));
  const event=rows[timelineSelected];
  const fields=items=>items.filter(f=>!f.show||f.show(c)).map(f=>fieldHTML(f,c)).join('');
  const panel=(id,title,html)=>`<details class="editor-section chart-options" data-timeline-section="${id}"${timelineSections.has(id)?' open':''}>
    <summary>${title}</summary><div class="chart-fields">${html}</div></details>`;
  host.innerHTML=`
    <label>Evento seleccionado<select id="timelineEventChoice" ${rows.length?'':'disabled'}></select></label>
    <div class="btnrow timeline-actions">
      <button type="button" data-timeline-action="add" ${rows.length===TIMELINE_LIMIT?'disabled':''}>Añadir</button>
      <button type="button" data-timeline-action="copy" ${!event||rows.length===TIMELINE_LIMIT?'disabled':''}>Duplicar</button>
      <button type="button" data-timeline-action="remove" ${event?'':'disabled'}>Quitar</button>
      <button type="button" data-timeline-action="up" ${timelineSelected>0?'':'disabled'}>Adelantar</button>
      <button type="button" data-timeline-action="down" ${timelineSelected<rows.length-1?'':'disabled'}>Retrasar</button>
    </div>
    ${event?`<div class="chart-fields">
      <label>Fecha<input data-timeline-event="date" maxlength="45" type="text" placeholder="Año, AAAA-MM-DD o texto"></label>
      <label>Etiqueta alternativa<input data-timeline-event="label" maxlength="45" type="text"></label>
      <label class="wide">Título<input data-timeline-event="title" maxlength="80" type="text"></label>
      <label class="wide">Descripción<textarea data-timeline-event="description" rows="3" maxlength="320"></textarea></label>
      <label>Icono<select data-timeline-event="icon"></select></label>
      <div class="btnrow chart-actions">
        <button type="button" data-timeline-action="image">Cargar imagen…</button>
        <button type="button" data-timeline-action="imageLibrary">Imagen de Biblioteca</button>
        <button type="button" data-timeline-action="clearImage" ${event.image||event.demo?'':'disabled'}>Quitar imagen</button>
      </div>
      <div class="btnrow chart-actions">
        <button type="button" data-timeline-action="iconAsset">Cargar icono…</button>
        <button type="button" data-timeline-action="iconLibrary">Icono de Biblioteca</button>
        <button type="button" data-timeline-action="clearIcon" ${event.iconAsset?'':'disabled'}>Quitar icono propio</button>
      </div>
    </div>
    ${panel('event','Posición, tamaño y tiempo del evento',`
      <label>Desplazamiento X (%)<input data-timeline-event="x" type="number" min="-70" max="70" step=".1"></label>
      <label>Desplazamiento Y (%)<input data-timeline-event="y" type="number" min="-70" max="70" step=".1"></label>
      <label>Tamaño (%)<input data-timeline-event="size" type="number" min="50" max="180" step="1"></label>
      ${c.timelineSpacing==='custom'&&timelineSelected>0?'<label>Separación desde el anterior<input data-timeline-event="gap" type="number" min=".1" max="10" step=".1"></label>':''}
      <label>Demora adicional (s)<input data-timeline-event="delay" type="number" min="0" max="10" step=".05"></label>
      <label>Duración propia (s, 0 = general)<input data-timeline-event="duration" type="number" min="0" max="12" step=".05"></label>`)}`
      :'<p class="hint">Añade un evento para empezar.</p>'}
    ${panel('layout','Distribución y cámara',fields(timelineLayoutFields))}
    ${panel('style','Estilo y tipografía',fields(timelineStyleFields))}
    ${panel('background','Fondo del lienzo',fields(timelineBackgroundFields)+
      '<div class="btnrow chart-actions"><button type="button" data-timeline-action="background">Elegir fondo de Biblioteca</button></div>')}
    ${panel('motion','Animación',fields(timelineMotionFields))}
    <p class="hint" id="timelineDateHelp"></p>`;

  timelineChoices(host,rows);
  if(event){
    host.querySelector('[data-timeline-event="icon"]').replaceChildren(...TIMELINE_ICONS.map(([value,label])=>new Option(label,value)));
    for(const input of host.querySelectorAll('[data-timeline-event]')) input.value=event[input.dataset.timelineEvent];
  }
  timelineDateHelp(c,rows);
  for(const details of host.querySelectorAll('[data-timeline-section]')) details.addEventListener('toggle',()=>{
    if(details.open) timelineSections.add(details.dataset.timelineSection);
    else timelineSections.delete(details.dataset.timelineSection);
  });
  ensureFont([timelinePrepare(c).font]);
}

function timelineChoices(host,rows){
  const select=host.querySelector('#timelineEventChoice');
  select.replaceChildren(...rows.map((e,i)=>new Option(
    [e.label||e.date,e.title||`Evento ${i+1}`].filter(Boolean).join(' · '),String(i),false,i===timelineSelected)));
}
function timelineDateHelp(c,rows){
  if(c.timelineSpacing!=='date'){ say('timelineDateHelp',''); return; }
  const dates=rows.map(row=>timelineDate(row.date));
  const text=dates.some(date=>date===null)?'Las etiquetas sin fecha válida usan la separación media.':
    dates.some((date,i)=>i>0&&date<dates[i-1])?'Las fechas se muestran en el orden de la lista. Reordena los eventos si quieres recorrerlos cronológicamente.':'';
  say('timelineDateHelp',text);
}
function timelineSetRows(rows,render=true){
  timelineKit.setFields({timelineEvents:rows},render);
  if(render) timelineSyncFrame();
}

timelinePage.addEventListener('input',event=>{
  const field=event.target.dataset.timelineEvent;
  if(!field||busy||!event.target.validity.valid) return;
  const c=timelineKit.cfg(), rows=timelineEvents(c), row=rows[timelineSelected];
  if(!row) return;
  const value=event.target.type==='number'?event.target.valueAsNumber:event.target.value;
  if(event.target.type==='number'&&!Number.isFinite(value)) return;
  row[field]=value;
  timelineSetRows(rows,false);
  if(['date','label','title'].includes(field)) timelineChoices($('timeline_form'),rows);
  timelineDateHelp(c,rows);
  timelineSyncFrame();
});
timelinePage.addEventListener('change',event=>{
  if(event.target.id!=='timelineEventChoice'||busy) return;
  timelineSelected=Number(event.target.value);
  timelineKit.dirty=true;
  timelineKit.render();
  $('timelineEventChoice').focus();
  timelineSyncFrame();
});

function timelineSetMedia(slot,key,index,token){
  if(!timelineCurrent(token)) throw new Error('El evento cambió. Vuelve a elegir el archivo.');
  const rows=timelineEvents(timelineKit.cfg()), row=rows[index];
  if(!row) throw new Error('Añade un evento antes de asignar el archivo.');
  row[slot]=key;
  if(slot==='image') row.demo=0;
  timelineSetRows(rows);
}
async function timelineUseLibrary(item,slot='image',index=timelineSelected,token=timelineToken()){
  if(!timelineCurrent(token)) throw new Error('El evento cambió. Vuelve a elegir la imagen.');
  const url=assetGet(item.asset);
  const image=url?await loadImg(url):null;
  if(!image) throw new Error('El archivo de imagen guardado no está disponible.');
  if(!timelineCurrent(token)) throw new Error('El evento cambió. Vuelve a elegir la imagen.');
  ASSET_IMGS[item.asset]=image;
  timelineSetMedia(slot,item.asset,index,token);
}

timelinePage.addEventListener('click',event=>{
  const button=event.target.closest('[data-timeline-action]');
  if(!button||busy) return;
  const action=button.dataset.timelineAction, rows=timelineEvents(timelineKit.cfg()), index=timelineSelected;
  if(action==='background'){
    const token=timelineToken();
    openCreativePicker('Fondo de la línea de tiempo',CREATIVE_IMAGES,async item=>{
      if(!timelineCurrent(token)) throw new Error('El editor cambió. Vuelve a elegir el fondo.');
      timelineKit.setFields(creativeBackgroundPatch(timelineKit,item));
      await timelineKit.loadAssets();
    },item=>!!(item.asset||item.backdrop));
    return;
  }
  if(action==='imageLibrary'||action==='iconLibrary'){
    const slot=action==='imageLibrary'?'image':'iconAsset', token=timelineToken();
    openCreativePicker(slot==='image'?'Imagen del evento':'Icono del evento',CREATIVE_IMAGES,item=>timelineUseLibrary(item,slot,index,token));
    return;
  }
  if(action==='image'||action==='iconAsset'){
    timelineFileTarget={slot:action,index,token:timelineToken()};
    timelineFile.click();
    return;
  }
  if(action==='add'||action==='copy'){
    if(rows.length>=TIMELINE_LIMIT) return;
    const row=action==='copy'?{...rows[index]}:{title:'Nuevo evento'};
    timelineSelected=rows.length?index+1:0;
    rows.splice(timelineSelected,0,row);
  }else if(action==='remove') rows.splice(index,1);
  else if(action==='up'||action==='down'){
    const next=index+(action==='up'?-1:1);
    if(!rows[next]) return;
    [rows[index],rows[next]]=[rows[next],rows[index]];
    timelineSelected=next;
  }else if(action==='clearImage'){ rows[index].image=''; rows[index].demo=0; }
  else if(action==='clearIcon') rows[index].iconAsset='';
  timelineSetRows(rows);
  const next=timelinePage.querySelector(`[data-timeline-action="${action}"]:not(:disabled)`)||$('timelineEventChoice');
  next.focus({preventScroll:true});
});

timelineFile.addEventListener('change',async()=>{
  const file=timelineFile.files[0], target=timelineFileTarget;
  timelineFile.value='';
  timelineFileTarget=null;
  if(!file||!target||!timelineCurrent(target.token)) return;
  try{
    if(file.size>12e6||!/^image\/(png|jpe?g|gif|webp|apng)$/.test(file.type)) throw new Error('Elige una imagen compatible de hasta 12 MB.');
    const {k}=await imgFileAsset(file,target.slot==='image'?1600:384);
    timelineSetMedia(target.slot,k,target.index,target.token);
    assetGC();
  }catch(error){ if(curTab==='timeline') say('timeline_st',errTxt(error)); }
});

const timelineCanvas=$('cv'), timelineStage=$('stage'), timelineEdit=document.createElement('button');
const timelineFrame=document.createElement('div');
timelineEdit.id='editTimeline';
timelineEdit.textContent='Mover y redimensionar';
timelineFrame.className='poster-frame-edit timeline-frame';
timelineFrame.tabIndex=0;
timelineFrame.setAttribute('aria-label','Tarjeta del evento. Mueve con las flechas y cambia el tamaño con más y menos.');
timelineFrame.innerHTML='<span title="Arrastra para cambiar el tamaño"></span>';
timelineFrame.hidden=timelineEdit.hidden=true;
$('replay').after(timelineEdit);
timelineStage.append(timelineFrame);

function timelineStopEditing(){
  if(timelineEditing||timelineDrag) timelineKit.dirty=true;
  timelineEditing=false;
  timelineDrag=null;
}
function timelineSyncFrame(){
  if(curTab!=='timeline'||playing||pv||timelineStage.matches(':fullscreen')) timelineStopEditing();
  timelineEdit.setAttribute('aria-pressed',String(timelineEditing));
  timelineFrame.hidden=!timelineEditing;
  if(!timelineEditing) return;
  const view=timelineView(timelineKit.job().cfg,timelineCanvas.width,timelineCanvas.height,tt), entry=view.entries[timelineSelected];
  if(!entry){ timelineStopEditing(); timelineFrame.hidden=true; return; }
  const canvas=timelineCanvas.getBoundingClientRect(), stage=timelineStage.getBoundingClientRect();
  const sx=canvas.width/timelineCanvas.width, sy=canvas.height/timelineCanvas.height;
  Object.assign(timelineFrame.style,{
    left:`${canvas.left-stage.left+(entry.x-(view.vertical?0:view.camera))*sx}px`,
    top:`${canvas.top-stage.top+(entry.y-(view.vertical?view.camera:0))*sy}px`,
    width:`${entry.w*sx}px`,height:`${entry.h*sy}px`
  });
}
timelineEdit.onclick=()=>{
  if(busy||pv||!timelineEvents(timelineKit.cfg()).length) return;
  if(timelineEditing) timelineStopEditing();
  else{
    const t=timelinePrepare(timelineKit.cfg()).timing.ready;
    const scrub=$('scrub');
    scrub.max=elDur(timelineKit.cfg());
    scrub.value=t;
    scrub.dispatchEvent(new Event('input'));
    timelineEditing=true;
    timelineKit.dirty=true;
  }
  timelineSyncFrame();
  if(timelineEditing) timelineFrame.focus({preventScroll:true});
};

timelineFrame.onpointerdown=event=>{
  if(event.button!==0||busy||timelineDrag) return;
  const view=timelineView(timelineKit.job().cfg,timelineCanvas.width,timelineCanvas.height,tt);
  const card=timelineFrame.getBoundingClientRect(), canvas=timelineCanvas.getBoundingClientRect();
  timelineDrag={id:event.pointerId,token:timelineToken(),rows:view.state.events,index:timelineSelected,
    x:event.clientX,y:event.clientY,card,canvas,resize:event.target!==timelineFrame,
    vertical:view.vertical,above:timelineKit.cfg().timelineLayout==='alternate'&&timelineSelected%2===1};
  timelineFrame.setPointerCapture(event.pointerId);
};
timelineFrame.onpointermove=event=>{
  const drag=timelineDrag;
  if(!drag||event.pointerId!==drag.id||!timelineCurrent(drag.token)) return;
  const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
  const row=drag.rows[drag.index];
  let patch;
  const roundOffset=value=>clamp(Math.round(value*10)/10,-70,70);
  if(drag.resize){
    const size=clamp(Math.round(row.size*(1+(dx/drag.card.width+dy/drag.card.height)/2)),50,180);
    const ratio=(size/row.size-1)*100;
    patch={size,x:roundOffset(row.x+(drag.vertical?0:.5)*drag.card.width/drag.canvas.width*ratio),
      y:roundOffset(row.y+(drag.vertical?.5:drag.above?1:0)*drag.card.height/drag.canvas.height*ratio)};
  }else patch={x:roundOffset(row.x+100*dx/drag.canvas.width),y:roundOffset(row.y+100*dy/drag.canvas.height)};
  drag.next=drag.rows.map((e,i)=>i===drag.index?{...e,...patch}:e);
  timelineKit.dirty=true;
  timelineSyncFrame();
};
for(const type of ['pointerup','pointercancel','lostpointercapture']) timelineFrame.addEventListener(type,event=>{
  const drag=timelineDrag;
  if(!drag||event.pointerId!==drag.id) return;
  timelineDrag=null;
  timelineKit.dirty=true;
  if(event.type==='pointerup'&&drag.next&&timelineCurrent(drag.token)) timelineSetRows(drag.next);
  else timelineSyncFrame();
});
timelineFrame.onkeydown=event=>{
  const key=event.key,moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(busy||(!Object.hasOwn(moves,key)&&key!=='+'&&key!=='-')) return;
  event.preventDefault();
  const rows=timelineEvents(timelineKit.cfg()), row=rows[timelineSelected];
  if(!row) return;
  if(Object.hasOwn(moves,key)){
    row.x=clamp(row.x+moves[key][0],-70,70);
    row.y=clamp(row.y+moves[key][1],-70,70);
  }else row.size=clamp(row.size+(key==='+'?2:-2),50,180);
  timelineSetRows(rows);
};
addTabLife('timeline',{
  onShow(){ timelineEdit.hidden=false; timelineSyncFrame(); },
  onHide(){ timelineStopEditing(); timelineFrame.hidden=timelineEdit.hidden=true; }
});
addTabLife('timeline',lifeFrame(()=>{ if(timelineEditing) timelineSyncFrame(); }));
