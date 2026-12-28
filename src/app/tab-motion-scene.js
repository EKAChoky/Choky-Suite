// El editor usa el kit para el trabajo de vista previa, presets, Lista y exportación.
const motionPage=document.querySelector('[data-page="motion"]');
const motionStage=$('stage'), motionCanvas=$('cv');
const motionSelection=document.createElement('div');
motionSelection.className='motion-selection';
motionSelection.hidden=true;
motionSelection.innerHTML='<button type="button" aria-label="Redimensionar capa" title="Redimensionar capa"></button>';
motionStage.append(motionSelection);
const MOTION_EFFECT_LABELS={none:'Ninguna',fade:'Fundido',wobble:'Bamboleo'};
let motionSelected=null, motionDrag=null, motionWord=0;
let motionTrackDrag=null, motionRuler=null;
let motionStats='CPU · RAM · GPU ↻', motionMeasuring=false;
const motionKit=makeKit({
  tab:'motion',kinds:['motionScene'],previewLimit:true,compactThemes:true,exp:{res:'1920',fps:'30'},
  renderContent:motionEditor,info:()=> 'Arrastra en la vista previa para mover o reordenar capas. Usa el tirador para redimensionar.'
});
TAB_LISTA.delete('motion');
TAB_CAL.delete('motion');

function motionEditor(host,c){
  const scene=motionScene(c), nodes=scene.nodes;
  if(!nodes.some(n=>n.id===motionSelected)) motionSelected=nodes.find(n=>n.type!=='group')?.id||null;
  const n=nodes.find(n=>n.id===motionSelected);
  motionRenderTracks(c);
  const desc=id=>motionDescendants(nodes,id);
  const options=n?nodes.filter(p=>p.type==='group'&&p.id!==n.id&&!desc(n.id).has(p.id)):[];
  const tool=(id,label)=>`<button type="button" data-ms-action="${id}">${label}</button>`;
  host.insertAdjacentHTML('afterbegin',`<div class="motion-workspace">
    <div class="motion-tools" aria-label="Añadir capas">${tool('add-text','+ Texto')}${tool('add-card','+ Tarjeta')}${tool('add-number','+ Cifra')}${tool('add-group','+ Contenedor')}</div>
    <div class="motion-columns">
      <section class="motion-layers" aria-label="Capas"><h3>Capas</h3>${motionLayerList(nodes)}
        ${n?`<div class="motion-tools" aria-label="Orden de capas">${tool('up','↑ Atrás')}${tool('down','↓ Adelante')}${tool('copy','Duplicar')}${tool('delete','Eliminar')}</div>`:''}
      </section>
      <section class="motion-inspector" aria-label="Propiedades"><h3>${n?MOTION_TYPES[n.type]:'Propiedades'}</h3>
        ${n?`<div class="motion-fields">${motionSelect('parent','Contenedor',n.parent||'', [['','Lienzo'],...options.map(p=>[p.id,p.label||MOTION_TYPES.group])])}
           ${motionInput(n,'label','Nombre de capa')}${motionProperties(n,c)}${motionAnimationProperties(n)}</div>`:'<p class="hint">Selecciona una capa en el lienzo o añade una nueva.</p>'}
      </section>
    </div>
  </div>`);
  // Durante el arranque makeKit todavía está asignando motionKit.
  if(motionSelected) requestAnimationFrame(motionUpdateSelection);
}

function motionLayerList(nodes,parent=null,depth=0){
  if(depth>MOTION_MAX) return '';
  const list=nodes.filter(n=>n.parent===parent);
  return list.length?`<ol>${list.map(n=>{
    const label=n.label||(n.type==='text'?n.text:n.type==='card'?n.title:'')||MOTION_TYPES[n.type];
    return `<li><button type="button" data-ms-layer="${esc(n.id)}" aria-pressed="${n.id===motionSelected}"><span>${esc(label.slice(0,60))}</span><small>${MOTION_TYPES[n.type]}</small></button>${motionLayerList(nodes,n.id,depth+1)}</li>`;
  }).join('')}</ol>`:'';
}

function motionInput(n,key,label,type='text',min,max,step=1){
  if(type==='checkbox') return `<label class="motion-check"><input type="checkbox" data-ms-prop="${key}" ${n[key]?'checked':''}> ${label}</label>`;
  const limits=type==='number'?`min="${min}" max="${max}" step="${step}"`:'maxlength="120"';
  return `<label>${label}<input type="${type}" data-ms-prop="${key}" value="${esc(n[key]??'')}" ${limits}></label>`;
}

function motionSelect(key,label,value,opts){
  return `<label>${label}<select data-ms-prop="${key}">${opts.map(([id,text])=>
    `<option value="${esc(id)}" ${String(id)===String(value)?'selected':''}>${esc(text)}</option>`
  ).join('')}</select></label>`;
}

function motionProperties(n,c){
  const input=(...args)=>motionInput(n,...args);
  const size=input('w','Ancho (%)','number',3,100)+input('h','Alto (%)','number',3,100);
  const pos=n.parent?'':input('x','X (%)','number',0,100)+input('y','Y (%)','number',0,100);
  const align=[['start','Inicio'],['center','Centro'],['end','Final']];
  if(n.type==='group') return pos+size+
    motionSelect('axis','Distribución',n.axis,[['row','Horizontal'],['column','Vertical']])+
    motionSelect('align','Alineación',n.align,[...align,['stretch','Estirar']])+
    motionSelect('justify','Repartir',n.justify,[...align,['space','Espacio entre elementos']])+
    input('gap','Separación','number',0,160)+input('pad','Relleno','number',0,160)+
    input('fill','Fondo del contenedor','color')+
    '<button type="button" data-ms-action="clear-fill">Quitar fondo</button>';
  if(n.type==='card') return motionImageControl(n,c)+pos+size+input('title','Título')+input('subtitle','Subtítulo')+
    input('top','Inicio del degradado','color')+input('bottom','Final del degradado','color')+
    input('shade','Intensidad del degradado (%)','number',0,100)+input('border','Color del borde','color')+
    input('stroke','Grosor del borde','number',0,16)+input('radius','Redondeo','number',0,100);
  const palette=palOf(c);
  const typography=motionSelect('font','Tipografía',n.font,MOTION_FONTS.map(f=>[f,f]))+
    motionSelect('weight','Peso',n.weight,[[500,'Medio'],[700,'Negrita'],[800,'Extra negrita']])+
    motionSelect('align','Alineación',n.align,[['left','Izquierda'],['center','Centro'],['right','Derecha']])+
    input('size','Tamaño','number',8,180)+motionInput({...n,color:n.color||palette.ink},'color','Color','color')+
    '<button type="button" data-ms-action="clear-color">Color del tema</button>';
  if(n.type==='number') return pos+size+typography+
    input('value','Valor final','number',-1e12,1e12,'any')+input('decimals','Decimales','number',0,6)+
    input('prefix','Prefijo')+input('suffix','Sufijo')+input('percent','Porcentaje','checkbox')+
    input('countEnabled','Animar cifra','checkbox')+
    motionInput({...n,countFrom:n.countFrom??0},'countFrom','Valor inicial','number',-1e12,1e12,'any')+
    motionInput({...n,countDuration:n.countDuration??1.2},'countDuration','Duración del conteo (s)','number',.1,30,.1);
  const words=(n.text.match(/\S+/g)||[]).slice(0,140);
  motionWord=Math.min(motionWord,Math.max(0,words.length-1));
  return pos+size+typography+`<label class="motion-copy">Texto<textarea data-ms-prop="text" rows="3" maxlength="800">${esc(n.text)}</textarea></label>
    ${words.length?`<label>Palabra<select data-ms-word>${words.map((word,i)=>`<option value="${i}" ${i===motionWord?'selected':''}>${i+1} · ${esc(word)}</option>`).join('')}</select></label>
    <label>Color de la palabra<input type="color" data-ms-word-color value="${esc(n.wordColors?.[motionWord]||n.color||palette.ink)}"></label>
    <button type="button" data-ms-action="clear-word">Quitar color de palabra</button>`:''}`;
}

function motionAnimationProperties(n){
  const effects=MOTION_ENTRANCES.map(id=>[id,MOTION_EFFECT_LABELS[id]||ANIM_IN.find(([key])=>key===id)?.[1]||id]);
  return '<h4 class="motion-animation-title">Animación de entrada</h4>'+
    motionSelect('entrance','Efecto',motionEntrance(n),effects)+
    motionInput({...n,delay:motionDelay(n)},'delay','Retraso desde el inicio (s)','number',0,120,.1)+
    motionInput({...n,entryDuration:motionEntryDuration(n)},'entryDuration','Duración de entrada (s)','number',.1,12,.1)+
    motionInput(n,'pulse','Pulso de brillo continuo','checkbox');
}

function motionImageControl(n,c){
  const key=c['img_motion_'+n.id], url=key?assetGet(key):'';
  return `<div class="motion-drop" data-ms-drop="${esc(n.id)}">
    ${url?`<img src="${esc(url)}" alt="Imagen actual de la tarjeta">`:''}
    <div>
      <button class="go" type="button" data-ms-action="pick-image">${key?'Cambiar imagen…':'Cargar imagen…'}</button>
      <input type="file" data-ms-image accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden>
      ${key?'<button type="button" data-ms-action="clear-image">Quitar imagen</button>':''}
      <p class="hint">También puedes arrastrar un PNG, JPG o WebP aquí o sobre la tarjeta.</p>
      <p class="motion-image-message" role="status" hidden></p>
    </div>
  </div>`;
}

async function motionImportImage(file,id){
  if(!file||!id) return;
  const original=motionScene(motionKit.cfg());
  try{
    const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
    const extension=file.name.split('.').at(-1).toLowerCase(), type=file.type||types[extension];
    if(!Object.values(types).includes(type)||file.size>12e6) throw Error('Elige un PNG, JPG o WebP de hasta 12 MB.');
    const image=await readImage(file.type?file:new File([file],file.name,{type}));
    if(image.width*image.height>16e6) throw Error('La imagen supera 16 megapíxeles.');
    if(motionScene(motionKit.cfg())!==original) throw Error('La composición cambió. Vuelve a elegir la imagen.');
    if(!original.nodes.some(node=>node.id===id&&node.type==='card')) return;
    const key=assetPut(image.src);
    ASSET_IMGS[key]=image;
    motionSelected=id;
    motionChange((nodes,fields)=>{ fields['img_motion_'+id]=key; });
    assetGC();
    motionImageMessage('Imagen cargada.');
  }catch(error){ motionImageMessage(error.message); }
}
function motionImageMessage(text){
  const message=motionPage.querySelector('.motion-image-message');
  if(message){ message.hidden=false; message.textContent=text; }
  motionNotice(text);
}

function motionDescendants(nodes,id){
  const found=new Set([id]);
  let size;
  do{
    size=found.size;
    for(const n of nodes) if(found.has(n.parent)) found.add(n.id);
  }while(found.size!==size);
  return found;
}

function motionChange(edit,render=true){
  const c=motionKit.cfg(), scene=cloneJ(motionScene(c)), fields={motion:scene};
  if(edit(scene.nodes,fields,c)===false) return;
  motionKit.setFields(fields,render);
  if(!render) motionRenderTracks(motionKit.cfg());
}

function motionNewId(){ return 'm'+crypto.randomUUID().replaceAll('-',''); }
function motionNotice(text){ say('motion_st',text); }
function motionUpdateSelection(){
  if(curTab!=='motion'){ motionSelection.hidden=true; return; }
  const scene=motionScene(motionKit.job().cfg);
  const layout=motionLayout(scene,motionCanvas.width/motionCanvas.height*720);
  const box=layout.byId.get(motionSelected);
  if(!box){ motionSelection.hidden=true; return; }
  motionSelection.hidden=false;
  Object.assign(motionSelection.style,{
    left:100*box.x/layout.width+'%',top:100*box.y/720+'%',
    width:100*box.w/layout.width+'%',height:100*box.h/720+'%'
  });
}
function motionReorder(nodes,id,target,after){
  const from=nodes.findIndex(n=>n.id===id);
  if(from<0||id===target) return;
  const [node]=nodes.splice(from,1);
  const index=nodes.findIndex(n=>n.id===target);
  nodes.splice(index<0?nodes.length:index+(after?1:0),0,node);
}

motionPage.addEventListener('click',e=>{
  const layer=e.target.closest('[data-ms-layer]');
  if(layer){ motionSelected=layer.dataset.msLayer; motionWord=0; motionKit.render(); return; }
  const action=e.target.closest('[data-ms-action]')?.dataset.msAction;
  if(!action) return;
  if(action==='pick-image'){ e.target.closest('[data-ms-drop]').querySelector('[data-ms-image]').click(); return; }
  const updated=motionScene(motionKit.cfg()).nodes;
  if(action.startsWith('add-')&&updated.length>=MOTION_MAX){ motionNotice('Máximo de 48 capas por composición.'); return; }
  motionChange((nodes,fields,c)=>{
    const node=nodes.find(n=>n.id===motionSelected);
    if(action.startsWith('add-')){
      const type=action.slice(4);
      const parent=node?.type==='group'?node.id:node?.parent||null;
      const added=motionNode(motionNewId(),type,parent);
      if(!parent){
        added.x=7+(nodes.length%5)*3;
        added.y=9+(nodes.length%5)*3;
      }
      nodes.push(added); motionSelected=added.id; motionWord=0;
      return;
    }
    if(!node) return false;
    if(action==='copy'){
      const family=motionDescendants(nodes,node.id);
      if(nodes.length+family.size>MOTION_MAX){ motionNotice('La copia supera el máximo de 48 capas.'); return false; }
      const ids=new Map([...family].map(id=>[id,motionNewId()]));
      for(const item of nodes.filter(n=>family.has(n.id))){
        const copy=cloneJ(item);
        copy.id=ids.get(item.id); copy.parent=ids.get(item.parent)||item.parent;
        if(!copy.parent){ copy.x=Math.min(100-copy.w,copy.x+3); copy.y=Math.min(100-copy.h,copy.y+3); }
        if(c['img_motion_'+item.id]) fields['img_motion_'+copy.id]=c['img_motion_'+item.id];
        nodes.push(copy);
      }
      motionSelected=ids.get(node.id);
    }else if(action==='delete'){
      const family=motionDescendants(nodes,node.id);
      fields.motion.nodes=nodes.filter(item=>!family.has(item.id));
      for(const id of family) fields['img_motion_'+id]='';
      motionSelected=node.parent;
    }else if(action==='up'||action==='down'){
      const siblings=nodes.filter(n=>n.parent===node.parent), index=siblings.indexOf(node);
      const target=siblings[index+(action==='up'?-1:1)];
      if(target) motionReorder(nodes,node.id,target.id,action==='down');
    }else if(action==='clear-word') delete node.wordColors?.[motionWord];
    else if(action==='clear-image') fields['img_motion_'+node.id]='';
    else if(action==='clear-fill') node.fill='';
    else if(action==='clear-color') node.color='';
  });
  if(action==='delete'||action==='clear-image') assetGC();
});

motionPage.addEventListener('change',async e=>{
  const field=e.target, prop=field.dataset.msProp;
  if(field.matches('[data-ms-word]')){ motionWord=+field.value; motionKit.render(); return; }
  if(field.matches('[data-ms-image]')){
    const file=field.files?.[0];
    field.value='';
    await motionImportImage(file,field.closest('[data-ms-drop]').dataset.msDrop);
    return;
  }
  if(!prop&&!field.matches('[data-ms-word-color]')) return;
  const redraw=prop==='parent'||prop==='text';
  motionChange(nodes=>{
    const node=nodes.find(n=>n.id===motionSelected);
    if(!node) return false;
    if(field.matches('[data-ms-word-color]')){
      (node.wordColors??={})[motionWord]=field.value;
    }else if(prop==='parent'){
      const parent=field.value||null;
      if(parent&&(!nodes.some(n=>n.id===parent&&n.type==='group')||motionDescendants(nodes,node.id).has(parent))) return false;
      node.parent=parent;
    }else if(field.type==='number'){
      if(field.value==='') return false;
      node[prop]=clamp(Number(field.value),Number(field.min),Number(field.max));
    }else if(field.type==='checkbox') node[prop]=field.checked;
    else{
      node[prop]=prop==='weight'?Number(field.value):field.value;
      if(prop==='text'){
        const count=(node.text.match(/\S+/g)||[]).length;
        for(const key of Object.keys(node.wordColors||{})) if(+key>=count) delete node.wordColors[key];
      }
    }
    if(!node.parent){
      node.x=clamp(node.x,0,100-node.w);
      node.y=clamp(node.y,0,100-node.h);
    }
  },redraw);
  if(!redraw){
    const n=motionScene(motionKit.cfg()).nodes.find(node=>node.id===motionSelected);
    if(n&&prop&&field.type==='number') field.value=n[prop];
    if(n&&['label','title'].includes(prop)){
      const label=motionPage.querySelector('[data-ms-layer][aria-pressed=true] span');
      if(label) label.textContent=(n.label||(n.type==='text'?n.text:n.title)||MOTION_TYPES[n.type]).slice(0,60);
    }
  }
  if(['entrance','delay','entryDuration','countEnabled','countFrom','countDuration','value'].includes(prop)) replay();
});

function motionPointer(e,layout){
  const rect=motionCanvas.getBoundingClientRect();
  return {x:(e.clientX-rect.left)*layout.width/rect.width,y:(e.clientY-rect.top)*720/rect.height};
}
function motionHit(layout,point,ignore=new Set()){
  for(let i=layout.boxes.length-1;i>=0;i--){
    const box=layout.boxes[i];
    if(!ignore.has(box.node.id)&&point.x>=box.x&&point.x<=box.x+box.w&&point.y>=box.y&&point.y<=box.y+box.h) return box;
  }
  return null;
}
function motionDropTarget(e){
  const inputZone=e.target.closest('[data-ms-drop]');
  if(inputZone) return inputZone.dataset.msDrop;
  if(!motionStage.contains(e.target)) return null;
  const layout=motionLayout(motionScene(motionKit.job().cfg),motionCanvas.width/motionCanvas.height*720);
  const hit=motionHit(layout,motionPointer(e,layout));
  return hit?.node.type==='card'?hit.node.id:null;
}
for(const surface of [motionPage,motionStage]){
  surface.addEventListener('dragover',e=>{
    if(curTab!=='motion'||!Array.from(e.dataTransfer.types).includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect=motionDropTarget(e)?'copy':'none';
    surface.classList.toggle('motion-file-over',e.dataTransfer.dropEffect==='copy');
  });
  surface.addEventListener('dragleave',e=>{
    if(!(e.relatedTarget instanceof Node)||!surface.contains(e.relatedTarget)) surface.classList.remove('motion-file-over');
  });
  surface.addEventListener('drop',e=>{
    if(curTab!=='motion'||!e.dataTransfer.files.length) return;
    e.preventDefault();
    surface.classList.remove('motion-file-over');
    const id=motionDropTarget(e);
    if(id) motionImportImage(e.dataTransfer.files[0],id);
  });
}
motionStage.addEventListener('pointerdown',e=>{
  if(curTab!=='motion'||e.button!==0) return;
  const scene=motionScene(motionKit.job().cfg), layout=motionLayout(scene,motionCanvas.width/motionCanvas.height*720);
  const point=motionPointer(e,layout), resize=e.target===motionSelection.firstElementChild;
  const hit=resize?layout.byId.get(motionSelected):motionHit(layout,point);
  if(!hit) return;
  motionSelected=hit.node.id; motionWord=0;
  motionDrag={pointer:e.pointerId,layout,hit,point,resize,scene};
  motionStage.setPointerCapture(e.pointerId);
  motionKit.render();
  e.preventDefault();
});
motionStage.addEventListener('pointermove',e=>{
  const drag=motionDrag;
  if(!drag||e.pointerId!==drag.pointer) return;
  const point=motionPointer(e,drag.layout), dx=point.x-drag.point.x, dy=point.y-drag.point.y;
  const box=drag.hit;
  if(Math.abs(dx)+Math.abs(dy)<2&&!drag.moved) return;
  drag.moved=true;
  const scene={...drag.scene,nodes:drag.scene.nodes.map(n=>{
    if(n.id!==box.node.id) return n;
    const changed={...box.node};
    if(drag.resize){
      const parent=drag.layout.byId.get(n.parent);
      changed.w=clamp(n.w+100*dx/(parent?.w||drag.layout.width),3,n.parent?100:100-n.x);
      changed.h=clamp(n.h+100*dy/(parent?.h||720),3,n.parent?100:100-n.y);
    }else if(!n.parent){
      changed.x=clamp(n.x+100*dx/drag.layout.width,0,100-n.w);
      changed.y=clamp(n.y+100*dy/720,0,100-n.h);
    }
    return changed;
  })};
  if(!box.node.parent||drag.resize) motionKit.previewFields({motion:scene});
  motionUpdateSelection();
});
function motionFinish(e,cancel=false){
  const drag=motionDrag;
  if(!drag||drag.pointer!==e.pointerId) return;
  motionDrag=null;
  if(cancel||!drag.moved){ motionKit.previewFields({motion:drag.scene}); motionKit.render(); return; }
  motionChange(nodes=>{
    if(drag.resize) return;
    const node=nodes.find(n=>n.id===drag.hit.node.id), point=motionPointer(e,drag.layout);
    if(!node) return;
    const target=motionHit(drag.layout,point,motionDescendants(nodes,node.id));
    const originalParent=drag.layout.byId.get(node.parent);
    const insideOriginal=originalParent&&point.x>=originalParent.x&&point.x<=originalParent.x+originalParent.w&&point.y>=originalParent.y&&point.y<=originalParent.y+originalParent.h;
    const parent=target?.node.type==='group'?target.node.id:target?.node.parent||null;
    if(parent){
      node.parent=parent;
      if(target.node.id!==parent){
        const group=drag.layout.byId.get(parent);
        const after=group.node.axis==='row'?point.x>target.x+target.w/2:point.y>target.y+target.h/2;
        motionReorder(nodes,node.id,target.node.id,after);
      }
    }else if(node.parent&&!insideOriginal){
      node.parent=null;
      node.w=clamp(100*drag.hit.w/drag.layout.width,3,100);
      node.h=clamp(100*drag.hit.h/720,3,100);
      node.x=clamp(100*(point.x-(drag.point.x-drag.hit.x))/drag.layout.width,0,100-node.w);
      node.y=clamp(100*(point.y-(drag.point.y-drag.hit.y))/720,0,100-node.h);
    }
  });
}
motionStage.addEventListener('pointerup',e=>motionFinish(e));
motionStage.addEventListener('pointercancel',e=>motionFinish(e,true));
addTabLife('motion',{onShow:motionUpdateSelection,onHide(){
  if(motionDrag){ motionKit.previewFields({motion:motionDrag.scene}); motionDrag=null; }
  motionSelection.hidden=true;
}});


document.fonts.addEventListener('loadingdone',()=>{
  motionPreviewPaint=null;
});

// Las pistas y el transporte comparten tt. Durante un arrastre solo cambia la vista previa.
function motionRenderTracks(c){
  const plan=motionPlan(c), nodes=motionScene(c).nodes;
  let panel=motionPage.querySelector('.ms-time');
  if(!panel){
    panel=document.createElement('section');
    panel.className='ms-time';
    panel.setAttribute('aria-label','Tiempo por capa');
    motionPage.prepend(panel);
  }
  const scroll=panel.querySelector('.ms-scroll')?.scrollTop||0;
  const rows=motionLayout(motionScene(c),1280).boxes.map(({node:n,depth})=>{
    const name=esc((n.label||n.text||n.title||MOTION_TYPES[n.type]).slice(0,50));
    const id=esc(n.id), start=motionDelay(n), span=motionSpan(n);
    const left=100*start/plan.duration, width=100*span/plan.duration;
    return `<div class="ms-row">
      <button type="button" data-ms-layer="${id}" aria-pressed="${n.id===motionSelected}" style="padding-left:${6+Math.min(depth,5)*9}px" title="${name}">${name}</button>
      <div class="ms-lane"><button type="button" class="ms-clip" data-track="${id}" style="left:${left}%;width:${width}%" title="${name} · ${start.toFixed(2)} s · Arrastra para mover" aria-label="Inicio de ${name} en ${start.toFixed(2)} s">${span?'<i title="Arrastra para ajustar la duración"></i>':''}</button></div>
    </div>`;
  }).join('');
  panel.innerHTML=`<div class="ms-options">
    <strong>Tiempo</strong>
    <select data-clock="motionMode" aria-label="Duración de escena"><option value="auto">Automática</option><option value="manual" ${plan.manual?'selected':''}>Manual</option></select>
    ${plan.manual?`<label>Total (s) <input data-clock="motionDuration" type="number" min=".1" max="210" step=".1" value="${plan.requested}"></label>`:''}
    <label>Pausa final (s) <input data-clock="motionHold" type="number" min="0" max="60" step=".1" value="${plan.hold}"></label>
    ${window.NL_OS==="Windows"?'<button type="button" class="ms-stats" title="Medir ahora la aplicación y WebView2. GPU indica el motor más ocupado.">'+motionStats+'</button>':''}
    <output>${plan.duration.toFixed(2)} s</output>
    ${plan.manual&&plan.duration>plan.requested?'<small>Se amplió para completar las capas y la pausa.</small>':''}
  </div><div class="ms-scroll"><div class="ms-row ms-axis"><small>Inicio · duración</small><div class="ms-lane"><span>0 s</span><span>${(plan.duration/2).toFixed(2)}</span><span>${plan.duration.toFixed(2)} s</span></div></div>${rows}</div>`;
  motionRuler=panel.querySelector('.ms-scroll');
  motionRuler.scrollTop=scroll;
  motionRuler.style.setProperty('--hold',100*plan.hold/plan.duration+'%');
}

function motionSyncClock(D){
  if(!motionRuler) return;
  if(!playing){
    tt=Math.min(tt,D);
    if(+$('scrub').max!==D){ $('scrub').max=D; $('scrub').value=tt; }
  }
  const position=Math.round(10000*tt/(motionTrackDrag?.duration||D))/100;
  if(position!==motionRuler.lastPosition){
    motionRuler.style.setProperty('--head',Math.min(100,position)+'%');
    motionRuler.lastPosition=position;
  }
}

motionPage.addEventListener('change',e=>{
  const field=e.target,key=field.dataset.clock;
  if(!key) return;
  const value=field.type==='number'?clamp(+field.value,+field.min,+field.max):field.value;
  const plan=motionPlan(motionKit.cfg());
  const changes={motionHold:plan.hold,[key]:value};
  if(key==='motionMode'&&value==='manual') changes.motionDuration=plan.duration;
  motionKit.setFields(changes);
});

function motionSeek(seconds){
  const scrub=$('scrub');
  scrub.max=motionDuration(motionKit.job().cfg);
  scrub.value=seconds;
  scrub.dispatchEvent(new Event('input'));
}
motionPage.addEventListener('pointerdown',e=>{
  const lane=e.target.closest('.ms-lane');
  if(!lane||e.button!==0||motionTrackDrag) return;
  e.preventDefault();
  const clip=e.target.closest('.ms-clip'), cfg=motionKit.cfg(), scene=motionScene(cfg);
  const node=clip&&scene.nodes.find(n=>n.id===clip.dataset.track);
  const rect=lane.getBoundingClientRect(), duration=motionDuration(cfg);
  const resize=e.target.tagName==='I';
  motionTrackDrag={pointer:e.pointerId,rect,duration,scene,node,clip,resize,x:e.clientX};
  motionPage.setPointerCapture(e.pointerId);
  motionSeek(node?motionDelay(node)+(resize?motionSpan(node):0):duration*(e.clientX-rect.left)/rect.width);
});
motionPage.addEventListener('pointermove',e=>{
  const d=motionTrackDrag;
  if(!d||d.pointer!==e.pointerId) return;
  const {node,rect,duration,clip}=d;
  if(!node){ motionSeek(duration*(e.clientX-rect.left)/rect.width); return; }
  const delta=(e.clientX-d.x)*duration/rect.width;
  const round=v=>Math.round(v*100)/100;
  const changed={...node};
  if(d.resize){
    const length=round(motionSpan(node)+delta);
    if(motionHasCount(node)&&motionCountDuration(node)>=motionSpan(node)){
      changed.countDuration=clamp(length,.1,30);
      if(motionEntrance(node)!=='none') changed.entryDuration=Math.min(motionEntryDuration(node),changed.countDuration);
    }else{
      changed.entryDuration=clamp(length,.1,12);
      if(motionHasCount(node)) changed.countDuration=Math.min(motionCountDuration(node),changed.entryDuration);
    }
  }else changed.delay=clamp(round(motionDelay(node)+delta),0,120);
  d.next={...d.scene,nodes:d.scene.nodes.map(n=>n===node?changed:n)};
  motionKit.previewFields({motion:d.next});
  clip.style.left=100*motionDelay(changed)/duration+'%';
  clip.style.width=100*motionSpan(changed)/duration+'%';
  motionSeek(motionDelay(changed)+motionSpan(changed)*(d.resize?1:.5));
});
function motionEndTrack(e){
  const drag=motionTrackDrag;
  if(!drag||drag.pointer!==e.pointerId) return;
  motionTrackDrag=null;
  if(!drag.node) return;
  if(e.type!=='pointerup'){
    motionKit.previewFields({motion:drag.scene});
    motionRenderTracks(motionKit.cfg());
    return;
  }
  motionSelected=drag.node.id;
  if(drag.next) motionKit.setFields({motion:drag.next});
  else motionKit.render();
}
for(const event of ['pointerup','pointercancel','lostpointercapture']) motionPage.addEventListener(event,motionEndTrack);
motionPage.addEventListener('click',e=>{
  const clip=e.target.closest('[data-track]');
  if(e.target.closest('.ms-stats')) motionMeasure();
  if(!clip||e.detail) return;
  motionSelected=clip.dataset.track;
  motionKit.render();
  motionPage.querySelector('[data-ms-prop="delay"]')?.focus();
});

// Muestra bajo demanda. Sin procesos residentes ni sondeo mientras se edita o exporta.
async function motionMeasure(){
  const pid=Number(window.NL_PID);
  if(motionMeasuring||!Number.isSafeInteger(pid)||pid<=0||!window.Neutralino) return;
  motionMeasuring=true;
  const show=text=>{
    motionStats=text;
    const button=motionPage.querySelector('.ms-stats');
    if(button) button.textContent=text;
  };
  show('Midiendo CPU · RAM · GPU…');
  try{
    const query=`$ids=@(${pid});
      $tree=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId;
      do{$new=@($tree | Where-Object {$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId -and $_.ProcessId -ne $PID});
      $ids+=@($new.ProcessId)}while($new.Count);
      $cpu=Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object {$ids -contains $_.IDProcess};
      $gpu=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue | Where-Object {
        $_.Name -match '^pid_([0-9]+)_' -and $ids -contains [int]$Matches[1]});
      if($cpu){@{ram=[math]::Round(($cpu|Measure-Object WorkingSetPrivate -Sum).Sum/1MB);
      cpu=[math]::Round(($cpu|Measure-Object PercentProcessorTime -Sum).Sum/[Environment]::ProcessorCount,1);
      gpu=($gpu|Measure-Object UtilizationPercentage -Maximum).Maximum}|ConvertTo-Json -Compress}`;
    const result=await Neutralino.os.execCommand('powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -Command "'+query.replace(/\s+/g,' ')+'"');
    const {cpu,ram,gpu}=JSON.parse(result.stdOut);
    show('CPU '+Number(cpu)+' % · RAM '+Number(ram)+' MiB · GPU '+(gpu==null?'—':Number(gpu)+' %')+' ↻');
  }catch{ show('CPU · RAM · GPU no disponibles ↻'); }
  finally{ motionMeasuring=false; }
}
