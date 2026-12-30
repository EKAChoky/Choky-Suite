// El editor usa el kit para el trabajo de vista previa, presets, Lista y exportación.
const motionPage=document.querySelector('[data-page="motion"]');
const motionStage=$('stage'), motionCanvas=$('cv');
const motionSelection=document.createElement('div');
motionSelection.className='motion-selection';
motionSelection.hidden=true;
motionSelection.innerHTML='<button type="button" aria-label="Redimensionar capa" title="Redimensionar capa"></button>';
motionStage.append(motionSelection);
const motionGuides=document.createElement('div');
motionGuides.className='motion-snap-guides';
motionGuides.hidden=true;
motionGuides.setAttribute('aria-hidden','true');
motionGuides.innerHTML='<span></span><span></span>';
motionStage.append(motionGuides);
const MOTION_EFFECT_LABELS={none:'Ninguna',fade:'Fundido',wobble:'Bamboleo'};
let motionSelected=null, motionDrag=null, motionWord=0;
let motionTrackDrag=null, motionRuler=null;
const motionUndo=[], motionRedo=[];
let motionHistoryScene, motionHistoryScope;
const MOTION_HISTORY_LIMIT=20, MOTION_HISTORY_BYTES=512*1024;
const motionSides=[['msIn','Entrada'],['msOut','Salida']];
const motionElement=ELEMENTS.motionScene;
motionElement.sounds=motionSides.flatMap(([side])=>ELEMENTS.stg.sounds.map(([key,...rest])=>[side+'_'+key,...rest]));
motionElement.resolve=(c,raw)=>{
  for(const [side] of motionSides){
    if(!c[side]?.enabled) continue;
    const transition=motionStinger(c,side);
    for(const [key,,role,def] of ELEMENTS.stg.sounds){
      const id=side+'_'+key;
      if(!raw['s_'+id]||raw['s_'+id]==='auto')
        c['s_'+id]=THEMES[transition.tema]?.sounds?.[role]||def;
    }
  }
};
const motionKit=makeKit({
  tab:'motion',kinds:['motionScene'],previewLimit:true,compactThemes:true,exp:{res:'1920',fps:'30'},
  adaptFormat:formatMotion,
  renderContent:motionEditor,info:()=> 'Arrastra en la vista previa para mover o reordenar capas. Usa el tirador para redimensionar.'
});
TAB_LISTA.delete('motion');

function motionEditor(host,c,getCfg,fieldHTML,sndHTML){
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
           ${motionInput(n,'label','Nombre de capa')}${motionProperties(n,c)}
           <div class="btnrow">${n.parent?'':tool('center','Centrar')}${tool('reset-frame','Restablecer posición y tamaño')}</div>
           ${n.parent?'':`<label>Alinear al lienzo<select data-ms-align>
             <option value="">Elegir borde</option><option value="left">Izquierda</option><option value="right">Derecha</option>
             <option value="top">Arriba</option><option value="bottom">Abajo</option>
           </select></label>`}
           ${motionAnimationProperties(n)}</div>`:'<p class="hint">Selecciona una capa en el lienzo o añade una nueva.</p>'}
      </section>
    </div>
  </div>`);
  motionArrange(host,c,fieldHTML,sndHTML);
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
  if(n.type==='card') return input('title','Título')+input('subtitle','Subtítulo')+motionImageControl(n,c)+
    motionSelect('imageFit','Encuadre',n.imageFit||'cover',[['cover','Llenar marco'],['contain','Imagen completa'],['native','Marco proporcional a la imagen']])+
    input('lockRatio','Bloquear proporción','checkbox')+input('clearImage','Fondo y sombra transparentes','checkbox')+
    motionInput({...n,zoom:n.zoom??1},'zoom','Zoom (×)','number',.1,8,.05)+
    motionInput({...n,panX:n.panX??0},'panX','Imagen X (%)','number',-100,100)+
    motionInput({...n,panY:n.panY??0},'panY','Imagen Y (%)','number',-100,100)+
    pos+size+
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
  return `<label class="motion-copy">Texto<textarea data-ms-prop="text" rows="3" maxlength="800">${esc(n.text)}</textarea></label>`+pos+size+typography+
    `${words.length?`<label>Palabra<select data-ms-word>${words.map((word,i)=>`<option value="${i}" ${i===motionWord?'selected':''}>${i+1} · ${esc(word)}</option>`).join('')}</select></label>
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
      <button type="button" data-ms-action="library-image">Biblioteca</button>
      <input type="file" data-ms-image accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden>
      ${key?'<button type="button" data-ms-action="clear-image">Quitar imagen</button>':''}
      <p class="hint">También puedes arrastrar un PNG, JPG o WebP aquí o sobre la tarjeta.</p>
      <p class="motion-image-message" role="status" hidden></p>
    </div>
  </div>`;
}

async function motionImportImage(file,id){
  if(!file||!id) return;
  const original=motionScene(motionKit.cfg()), scope=projectEditorKey('chokyTab_motion');
  try{
    const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
    const extension=file.name.split('.').at(-1).toLowerCase(), type=file.type||types[extension];
    if(!Object.values(types).includes(type)||file.size>12e6) throw Error('Elige un PNG, JPG o WebP de hasta 12 MB.');
    const image=await readImage(file.type?file:new File([file],file.name,{type}));
    if(image.width*image.height>16e6) throw Error('La imagen supera 16 megapíxeles.');
    if(projectEditorKey('chokyTab_motion')!==scope||motionScene(motionKit.cfg())!==original) throw Error('La composición cambió. Vuelve a elegir la imagen.');
    if(!original.nodes.some(node=>node.id===id&&node.type==='card')) return;
    const key=assetPut(image.src);
    motionAttachImage(id,key,image);
    assetGC();
    motionImageMessage('Imagen cargada.');
  }catch(error){ motionImageMessage(error.message); }
}
function motionAttachImage(id,key,image){
  ASSET_IMGS[key]=image;
  motionSelected=id;
  motionChange((nodes,fields)=>{
    const node=nodes.find(n=>n.id===id&&n.type==='card');
    if(!node) return false;
    fields['img_motion_'+id]=key;
    if(node.imageFit==='native') motionFitCard(node,'imageFit',image);
  });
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

function motionHistoryButtons(){
  $('motion_undo').disabled=!motionUndo.length;
  $('motion_redo').disabled=!motionRedo.length;
}
function motionSyncHistory(scene){
  const scope=projectEditorKey('chokyTab_motion');
  if(scope===motionHistoryScope&&scene===motionHistoryScene) return;
  motionHistoryScene=scene; motionHistoryScope=scope;
  motionUndo.length=motionRedo.length=0;
  motionHistoryButtons();
}
function motionCommit(fields,c,previousScene,selected,render=true){
  motionSyncHistory(previousScene);
  const before={motion:previousScene};
  for(const key of Object.keys(fields)) if(key!=='motion') before[key]=c[key];
  const old=JSON.stringify(before), next=JSON.stringify(fields);
  if(old!==next){
    motionRedo.length=0;
    motionUndo.push({before,after:fields,selected,nextSelected:motionSelected,bytes:2*(old.length+next.length)});
    let bytes=motionUndo.reduce((total,entry)=>total+entry.bytes,0);
    while(motionUndo.length>MOTION_HISTORY_LIMIT||bytes>MOTION_HISTORY_BYTES) bytes-=motionUndo.shift().bytes;
  }
  motionHistoryScene=fields.motion;
  motionKit.setFields(fields,render);
  if(!render) motionRenderTracks(motionKit.cfg());
  motionHistoryButtons();
}
function motionStepHistory(redo){
  if(busy||motionDrag||motionTrackDrag) return;
  motionSyncHistory(motionScene(motionKit.cfg()));
  const from=redo?motionRedo:motionUndo, to=redo?motionUndo:motionRedo;
  const entry=from.pop();
  if(!entry) return;
  to.push(entry);
  const fields=redo?entry.after:entry.before;
  motionSelected=redo?entry.nextSelected:entry.selected;
  motionWord=0;
  motionHistoryScene=fields.motion;
  motionKit.setFields(fields);
  motionHistoryButtons();
  motionKit.loadAssets().then(()=>{ if(curTab==='motion') motionUpdateSelection(); });
}
const motionBaseRefs=motionKit.refs;
motionKit.refs=used=>{
  motionBaseRefs(used);
  for(const entry of [...motionUndo,...motionRedo]){
    cfgRefs(entry.before,used); cfgRefs(entry.after,used);
  }
};

function motionChange(edit,render=true,previousScene){
  const c=motionKit.cfg(), current=motionScene(c), scene=cloneJ(current), fields={motion:scene}, selected=motionSelected;
  if(edit(scene.nodes,fields,c)===false) return;
  motionCommit(fields,c,previousScene||current,selected,render);
}

function motionNewId(){ return 'm'+crypto.randomUUID().replaceAll('-',''); }
function motionNotice(text){ say('motion_st',text); }
function motionUpdateSelection(){
  if(curTab!=='motion'){ motionSelection.hidden=true; return; }
  const scene=motionScene(motionKit.job().cfg);
  const layout=motionLayout(scene,motionCanvas.width/motionCanvas.height*720);
  const box=layout.byId.get(motionSelected);
  const plan=motionPlan(motionKit.job().cfg);
  if(!box||tt<plan.start||tt>=plan.finish){ motionSelection.hidden=true; return; }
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
  if(action==='library-image'){
    const id=e.target.closest('[data-ms-drop]').dataset.msDrop;
    const scope=projectEditorKey('chokyTab_motion'), scene=motionScene(motionKit.cfg());
    openCreativePicker('Imagen de la tarjeta',CREATIVE_IMAGES,async item=>{
      const image=ASSET_IMGS[item.asset]||await loadImg(assetGet(item.asset));
      if(!image) throw new Error('No se pudo abrir la imagen.');
      if(curTab!=='motion'||projectEditorKey('chokyTab_motion')!==scope||motionScene(motionKit.cfg())!==scene)
        throw new Error('La composición cambió. Vuelve a elegir la imagen.');
      motionAttachImage(id,item.asset,image);
    });
    return;
  }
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
    }else if(action==='center'){
      if(node.parent) return false;
      node.x=(100-node.w)/2; node.y=(100-node.h)/2;
    }else if(action==='reset-frame'){
      const initial=motionNode(node.id,node.type,node.parent);
      Object.assign(node,{x:initial.x,y:initial.y,w:initial.w,h:initial.h});
      if(node.type==='card'&&node.lockRatio) motionFitCard(node,'w');
      if(!node.parent){
        node.x=clamp(node.x,0,100-node.w); node.y=clamp(node.y,0,100-node.h);
      }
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
  if(field.dataset.msAlign!==undefined){
    const edge=field.value, fields={left:['x',0],right:['x',100],top:['y',0],bottom:['y',100]};
    if(!Object.hasOwn(fields,edge)) return;
    motionChange(nodes=>{
      const node=nodes.find(n=>n.id===motionSelected);
      if(!node||node.parent) return false;
      const [axis,edgeValue]=fields[edge];
      node[axis]=edgeValue?edgeValue-node[axis==='x'?'w':'h']:0;
    });
    return;
  }
  if(field.matches('[data-ms-image]')){
    const file=field.files?.[0];
    field.value='';
    await motionImportImage(file,field.closest('[data-ms-drop]').dataset.msDrop);
    return;
  }
  if(!prop&&!field.matches('[data-ms-word-color]')) return;
  const redraw=['parent','text','imageFit','lockRatio'].includes(prop)||(['w','h'].includes(prop)&&!!motionPage.querySelector('[data-ms-prop="lockRatio"]:checked'));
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
    if(node.type==='card'&&['imageFit','lockRatio','w','h'].includes(prop))
      motionFitCard(node,prop,imgOf(motionKit.cfg()['img_motion_'+node.id]));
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

function motionFitCard(n,key,image){
  const layout=motionLayout(motionScene(motionKit.cfg()),motionCanvas.width/motionCanvas.height*720);
  const parent=layout.byId.get(n.parent), box=layout.byId.get(n.id);
  const aspect=(parent?.w||layout.width)/(parent?.h||720);
  if(key==='imageFit'){
    n.panX=n.panY=0; n.zoom=1;
    if(n.imageFit==='native'&&image){
      n.frameRatio=image.width/image.height;
      n.lockRatio=true;
    }
  }
  if(key==='lockRatio'){
    if(!n.lockRatio){ if(n.imageFit==='native') n.imageFit='contain'; delete n.frameRatio; return; }
    n.frameRatio=box?box.w/box.h:n.w/n.h*aspect;
  }
  if(!n.lockRatio||!n.frameRatio) return;
  const ratio=n.frameRatio/aspect;
  const w=key==='h'?n.h*ratio:n.w;
  n.w=Math.min(w,100,100*ratio);
  n.h=n.w/ratio;
}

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
function motionShowSnap(x=null,y=null){
  motionGuides.hidden=x===null&&y===null;
  const [vertical,horizontal]=motionGuides.children;
  vertical.hidden=x===null; horizontal.hidden=y===null;
  vertical.style.left=x+'%'; horizontal.style.top=y+'%';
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
  if(curTab!=='motion'||e.button!==0||busy) return;
  const scene=motionScene(motionKit.job().cfg), layout=motionLayout(scene,motionCanvas.width/motionCanvas.height*720);
  const point=motionPointer(e,layout), resize=e.target===motionSelection.firstElementChild;
  const hit=resize?layout.byId.get(motionSelected):motionHit(layout,point);
  if(!hit) return;
  motionSelected=hit.node.id; motionWord=0;
  motionDrag={pointer:e.pointerId,layout,hit,point,resize,scene};
  motionStage.focus({preventScroll:true});
  motionKit.render();
  e.preventDefault();
});
motionStage.addEventListener('pointermove',e=>{
  const drag=motionDrag;
  if(!drag||e.pointerId!==drag.pointer) return;
  const point=motionPointer(e,drag.layout), dx=point.x-drag.point.x, dy=point.y-drag.point.y;
  const box=drag.hit;
  if(Math.abs(dx)+Math.abs(dy)<2&&!drag.moved) return;
  if(!drag.moved) motionStage.setPointerCapture(e.pointerId);
  drag.moved=true;
  const snap=$('motion_snap').checked&&!e.altKey;
  const scene={...drag.scene,nodes:drag.scene.nodes.map(n=>{
    if(n.id!==box.node.id) return n;
    const changed={...box.node};
    if(drag.resize){
      const parent=drag.layout.byId.get(n.parent);
      changed.w=clamp(n.w+100*dx/(parent?.w||drag.layout.width),3,n.parent?100:100-n.x);
      changed.h=clamp(n.h+100*dy/(parent?.h||720),3,n.parent?100:100-n.y);
      if(n.type==='card'&&n.lockRatio&&n.frameRatio){
        const pw=parent?.w||drag.layout.width, ph=parent?.h||720;
        const w=Math.abs(dx)>Math.abs(dy)?box.w+dx:(box.h+dy)*n.frameRatio;
        const fit=Math.min(Math.max(8,w),parent?pw:pw-box.x,(parent?ph:ph-box.y)*n.frameRatio);
        changed.w=100*fit/pw; changed.h=100*fit/n.frameRatio/ph;
      }
    }else if(!n.parent){
      changed.x=clamp(n.x+100*dx/drag.layout.width,0,100-n.w);
      changed.y=clamp(n.y+100*dy/720,0,100-n.h);
      if(snap){
        const x=previewSnapAxis(changed.x,n.w), y=previewSnapAxis(changed.y,n.h);
        changed.x=x.position; changed.y=y.position;
        motionShowSnap(x.guide,y.guide);
      }else motionShowSnap();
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
  motionShowSnap();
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
  },true,drag.scene);
}
motionStage.addEventListener('pointerup',e=>motionFinish(e));
motionStage.addEventListener('pointercancel',e=>motionFinish(e,true));
motionStage.addEventListener('lostpointercapture',e=>motionFinish(e,true));
motionStage.addEventListener('pointerleave',e=>{ if(!motionDrag?.moved) motionFinish(e,true); });
motionStage.addEventListener('dblclick',e=>{
  if(curTab!=='motion'||busy||e.target===motionSelection.firstElementChild) return;
  const layout=motionLayout(motionScene(motionKit.cfg()),motionCanvas.width/motionCanvas.height*720);
  const node=motionHit(layout,motionPointer(e,layout))?.node;
  if(node?.id!==motionSelected) return;
  if(!node||!['text','card'].includes(node.type)) return;
  const properties=motionPage.querySelector('.ms-properties');
  properties.open=true;
  const field=properties.querySelector(`[data-ms-prop="${node.type==='text'?'text':'title'}"]`);
  field?.focus(); field?.select();
});
document.addEventListener('keydown',e=>{
  if(curTab!=='motion'||busy||e.target.closest('input,textarea,select,[contenteditable]')) return;
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(key)){
    e.preventDefault();
    motionStepHistory(key==='y'||e.shiftKey);
  }else if(e.target===motionStage&&['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
    e.preventDefault();
    const step=e.shiftKey?5:1;
    motionChange(nodes=>{
      const node=nodes.find(n=>n.id===motionSelected);
      if(!node||node.parent) return false;
      node.x=clamp(node.x+step*(Number(key==='arrowright')-Number(key==='arrowleft')),0,100-node.w);
      node.y=clamp(node.y+step*(Number(key==='arrowdown')-Number(key==='arrowup')),0,100-node.h);
    });
  }
});
addTabLife('motion',{onShow(){
  motionStage.tabIndex=0;
  motionUpdateSelection();
},onHide(){
  if(motionDrag){ motionKit.previewFields({motion:motionDrag.scene}); motionDrag=null; }
  if(motionTrackDrag?.node) motionKit.previewFields({motion:motionTrackDrag.scene});
  motionTrackDrag=null;
  motionStage.removeAttribute('tabindex');
  motionShowSnap();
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
    const left=100*(plan.start+start)/plan.duration, width=100*span/plan.duration;
    return `<div class="ms-row">
      <button type="button" data-ms-layer="${id}" aria-pressed="${n.id===motionSelected}" style="padding-left:${6+Math.min(depth,5)*9}px" title="${name}">${name}</button>
      <div class="ms-lane"><button type="button" class="ms-clip" data-track="${id}" style="left:${left}%;width:${width}%" title="${name} · Inicio ${start.toFixed(2)} s · Duración ${span.toFixed(2)} s" aria-label="${name}, inicio ${start.toFixed(2)} s, duración ${span.toFixed(2)} s">${span?'<i title="Arrastra para ajustar la duración"></i>':''}</button></div>
    </div>`;
  }).join('');
  const ends=plan.intro||plan.outro?`<div class="ms-row"><small>Stingers</small><div class="ms-lane">${motionSides.map(([side,label],i)=>{
    const part=i?plan.outro:plan.intro;
    if(!part) return '';
    return `<span class="ms-stinger" style="left:${i?100*plan.finish/plan.duration:0}%;width:${100*part.length/plan.duration}%" title="${label} · ${part.length.toFixed(2)} s">${label}<i style="left:${100*part.cut/part.length}%"></i></span>`;
  }).join('')}</div></div>`:'';
  panel.innerHTML=`<div class="ms-options">
    <strong>Tiempo</strong>
    <select data-clock="motionMode" aria-label="Duración de escena"><option value="auto">Automática</option><option value="manual" ${plan.manual?'selected':''}>Manual</option></select>
    ${plan.manual?`<label>Escena (s) <input data-clock="motionDuration" type="number" min=".1" max="210" step=".1" value="${plan.requested}"></label>`:''}
    <label>Pausa final (s) <input data-clock="motionHold" type="number" min="0" max="60" step=".1" value="${plan.hold}"></label>

    <small class="ms-duration-breakdown">${plan.intro?`Entrada ${plan.intro.length.toFixed(2)} s · `:''}Contenido ${(plan.sceneDuration-plan.hold).toFixed(2)} s${plan.outro?` · Salida ${plan.outro.length.toFixed(2)} s`:''}</small>
    <output aria-label="Duración total">${plan.duration.toFixed(2)} s</output>
    ${plan.manual&&plan.sceneDuration>plan.requested?'<small>Se amplió para completar las capas y la pausa.</small>':''}
  </div><div class="ms-scroll"><div class="ms-row ms-axis"><small>Inicio · duración</small><div class="ms-lane"><span>0 s</span><span>${(plan.duration/2).toFixed(2)}</span><span>${plan.duration.toFixed(2)} s</span></div></div>${ends}${rows}</div>`;
  motionRuler=panel.querySelector('.ms-scroll');
  motionRuler.scrollTop=scroll;
  motionRuler.style.setProperty('--finish',100*plan.finish/plan.duration+'%');
  motionRuler.style.setProperty('--hold',100*plan.holdStart/plan.duration+'%');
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
  if(key==='motionMode'&&value==='manual') changes.motionDuration=plan.sceneDuration;
  motionChange((_,fields)=>Object.assign(fields,changes));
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
  motionSeek(node?motionPlan(cfg).start+motionDelay(node)+(resize?motionSpan(node):0):duration*(e.clientX-rect.left)/rect.width);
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
  const offset=motionPlan(motionKit.job().cfg).start;
  clip.style.left=100*(offset+motionDelay(changed))/duration+'%';
  clip.style.width=100*motionSpan(changed)/duration+'%';
  motionSeek(offset+motionDelay(changed)+motionSpan(changed)*(d.resize?1:.5));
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
  if(drag.next) motionCommit({motion:drag.next},motionKit.cfg(),drag.scene,motionSelected);
  else motionKit.render();
}
for(const event of ['pointerup','pointercancel','lostpointercapture']) motionPage.addEventListener(event,motionEndTrack);
motionPage.addEventListener('click',e=>{
  const clip=e.target.closest('[data-track]');
  if(!clip||e.detail) return;
  motionSelected=clip.dataset.track;
  motionKit.render();
  motionPage.querySelector('[data-ms-prop="delay"]')?.focus();
});

function motionThemeOptions(value){
  return Object.entries(THEMES).map(([id,t])=>
    `<option value="${esc(id)}" ${id===value?'selected':''}>${esc(t.label)}</option>`).join('');
}

function motionTransitionEditor(side,title,c,fieldHTML,sndHTML){
  const st=motionStinger(c,side), presets=KIT.stingers?.presets()||{};
  const channel=motionElement.sounds.filter(([id])=>id.startsWith(side+'_'));
  const controls=[{k:'reverse',t:'check',label:'Reproducir al revés'},
    {k:'font',t:'select',label:'Tipografía del nombre',opts:KIT_FONTS.map(f=>[f,f]),show:c=>c.logo==='name'},
    ...ELEMENTS.stg.fields.filter(f=>f.k!=='vista'),
    ...(st.relleno==='tunel'?TN_FIELDS:[])];
  const fields=controls.filter(f=>!f.show||f.show(st)).map(f=>{
    if(f.t==='image'){
      const k='img_'+side+'_'+f.k.slice(4);
      return fieldHTML({...f,k},c);
    }
    return fieldHTML(f,st).replace('data-f=','data-ms-field=').replace('data-tcreset=','data-ms-reset=');
  }).join('');
  return `<details class="ms-transition" data-side="${side}">
    <summary>${title} · ${st.enabled?elDur(st).toFixed(1)+' s':'Sin transición'}</summary>
    <label class="motion-check"><input type="checkbox" data-ms-field="enabled" ${st.enabled?'checked':''}> Activar stinger</label>
    <label>Usar ajustes de Stingers<select data-ms-preset>
      <option value="">Elegir preset…</option><option value="@">Ajustes actuales de Stingers</option>
      ${Object.keys(presets).map(name=>`<option value="p${esc(name)}">${esc(name)}</option>`).join('')}
    </select></label>
    ${st.enabled?`<label>Tema de la transición<select data-ms-field="tema">${motionThemeOptions(st.tema)}</select></label>
      <div class="ms-transition-fields">${fields}</div>
      <button type="button" data-ms-reset="colBorde">Restablecer color del contorno</button>
      <p class="hint">${esc(stgWarn(st))}</p>
      <details><summary>Sonido y volumen</summary>${sndHTML(c,channel)}</details>`:''}
  </details>`;
}
function motionSetTransition(side,changes){
  motionKit.setFields({[side]:{...motionKit.cfg()[side],...changes}});
  replay();
}
motionPage.addEventListener('click',e=>{
  const button=e.target.closest('[data-ms-reset]');
  if(button) motionSetTransition(button.closest('[data-side]').dataset.side,{[button.dataset.msReset]:''});
});
motionPage.addEventListener('input',e=>{
  const field=e.target, key=field.dataset.msField;
  if(!key||!['range','color'].includes(field.type)) return;
  const panel=field.closest('[data-side]'), side=panel.dataset.side;
  const value=field.type==='range'?Number(field.value):field.value;
  motionKit.previewFields({[side]:{...motionKit.cfg()[side],[key]:value}});
  const label=field.closest('label')?.querySelector('[data-rv]');
  if(label) label.textContent=field.value;
});
motionPage.addEventListener('change',async e=>{
  const field=e.target, side=field.closest('[data-side]')?.dataset.side;
  if(!side) return;
  if(field.matches('[data-ms-preset]')&&field.value){
    const kit=KIT.stingers, preset=field.value==='@'?kit.cfg():kit.presets()[field.value.slice(1)]?.cfg;
    if(!preset) return;
    const patch={}, transition={enabled:true};
    for(const key of [...ELEMENTS.stg.fields,...TN_FIELDS].map(f=>f.k).concat('tema','font')){
      if(key.startsWith('img_')) patch['img_'+side+'_'+key.slice(4)]=preset[key]||'';
      else if(preset[key]!==undefined) transition[key]=preset[key];
    }
    for(const [name] of ELEMENTS.stg.sounds){
      for(const prefix of ['s_','v_','f_','n_']){
        const key=prefix+name;
        patch[prefix+side+'_'+name]=preset[key]??ELEMENTS.stg.defaults[key]??(prefix==='s_'?'auto':prefix==='v_' ? .8 : '');
      }
    }
    motionKit.setFields({...patch,[side]:transition});
    await motionKit.loadAssets();
    motionKit.render();
    if(curTab==='motion') replay();
    return;
  }
  const key=field.dataset.msField;
  if(key) motionSetTransition(side,{[key]:field.type==='checkbox'?field.checked:field.type==='range'?+field.value:field.value});
});

function motionMountEditor(){
  const grid=motionPage.querySelector('.grid');
  const project=$('motion_psel').closest('fieldset'), output=$('motion_exp').closest('fieldset');
  const content=$('motion_form').closest('fieldset'), design=$('motion_lay').closest('fieldset');
  const tunnel=$('motion_tnset');
  motionPage.insertAdjacentHTML('beforeend',`
    <div class="ms-bar">
      <details class="ms-menu"><summary>Proyecto · Presets</summary></details>
      <details class="ms-menu"><summary>Exportación</summary></details>
      <details class="ms-menu" id="motion_templates"><summary>Plantillas</summary>
        <fieldset><legend>Composiciones editables</legend>
          <label>Plantilla<select id="motion_template">${Object.entries(MOTION_TEMPLATES).map(([id,t])=>`<option value="${id}">${esc(t.label)}</option>`).join('')}</select></label>
          <button type="button" class="go" id="motion_load_template">Guardar escena y abrir plantilla</button>
        </fieldset>
      </details>
      <div class="ms-history" role="group" aria-label="Edición de capas">
        <button type="button" id="motion_undo" title="Deshacer cambios de capas (Ctrl+Z)" disabled>Deshacer</button>
        <button type="button" id="motion_redo" title="Rehacer cambios de capas (Ctrl+Mayús+Z)" disabled>Rehacer</button>
      </div>
      <label class="ms-snap" title="Ajustar capas al centro y a márgenes seguros. Alt desactiva el imán durante el arrastre."><input type="checkbox" id="motion_snap">Ajustar a guías</label>
      <button type="button" class="go" id="motion_sequence">MOV con alfa</button>
      <span class="ms-status"></span>
    </div>
    <aside class="ms-left" aria-label="Crear y organizar capas"></aside>
    <div class="ms-center"></div>
    <aside class="ms-right" aria-label="Inspector">
      <div class="ms-theme"></div>
      <details class="ms-bg" open><summary>Fondo</summary></details>
      <div class="ms-transitions"></div>
      <details class="ms-design"><summary>Diseño de escena</summary></details>
      <details class="ms-properties" open><summary>Capa seleccionada</summary><div></div></details>
    </aside>`);
  const menus=motionPage.querySelectorAll('.ms-menu');
  $('motion_undo').onclick=()=>motionStepHistory(false);
  $('motion_redo').onclick=()=>motionStepHistory(true);
  $('motion_load_template').onclick=()=>{
    if(busy||motionDrag||motionTrackDrag) return;
    const template=MOTION_TEMPLATES[$('motion_template').value];
    if(!template) return;
    try{
      const current=motionKit.cfg();
      const saved=motionKit.savePresetCopy('Escena anterior a '+template.label,current);
      const fields=motionTemplateFields(template);
      const before=motionScene(current), selected=motionSelected;
      for(const key of Object.keys(current)) if(key.startsWith('img_motion_')) fields[key]='';
      motionSelected=fields.motion.nodes[0].id; motionWord=0;
      motionCommit(fields,current,before,selected);
      $('motion_templates').open=false;
      motionNotice(`Escena anterior guardada en «${saved}».`);
      replay();
    }catch(error){ motionNotice(errTxt(error)); }
  };
  // Mantén el selector de tema y el resumen de la capa a mano en ventanas pequeñas.
  for(const section of motionPage.querySelectorAll('.ms-bg,.ms-design')){
    section.addEventListener('toggle',()=>{
      if(section.open) for(const panel of motionPage.querySelectorAll('.ms-transition')) panel.open=false;
    });
  }
  project.querySelector('details').hidden=true;
  project.querySelector('legend').textContent='Proyecto';
  menus[0].append(project); menus[1].append(output);
  motionPage.querySelector('.ms-status').append($('motion_st'));
  for(const menu of menus) menu.addEventListener('toggle',()=>{
    if(menu.open) for(const other of menus) if(other!==menu) other.open=false;
  });
  motionPage.addEventListener('pointerdown',e=>{
    for(const menu of menus) if(!menu.contains(e.target)) menu.open=false;
  });
  motionPage.addEventListener('keydown',e=>{
    if(e.key==='Escape') for(const menu of menus) menu.open=false;
  });
  $('motion_sequence').onclick=()=>motionKit.exportVideo(true);
  motionPage.querySelector('.ms-bg').append(content,tunnel);
  motionPage.querySelector('.ms-design').append(design);
  content.querySelector('legend').hidden=true;
  design.querySelector('legend').hidden=true;
  grid.style.display='none';
  for(const [selector,side] of [['.ms-left','left'],['.ms-right','right']]){
    const grip=document.createElement('div');
    grip.className='ms-resize ms-resize-'+side;
    grip.setAttribute('role','separator');
    grip.setAttribute('aria-orientation','vertical');
    grip.setAttribute('aria-label','Cambiar ancho del panel');
    grip.tabIndex=0;
    const width=()=>motionPage.querySelector(selector).offsetWidth;
    const resize=w=>motionPage.style.setProperty('--ms-'+side,clamp(w,side==='left'?145:240,motionPage.clientWidth*.4)+'px');
    let start;
    grip.onpointerdown=e=>{start={x:e.clientX,w:width()};grip.setPointerCapture(e.pointerId);};
    grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId)) resize(start.w+(e.clientX-start.x)*(side==='left'?1:-1));};
    grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)) resize(width()+((e.key==='ArrowRight')===(side==='left')?12:-12));};
    motionPage.append(grip);
  }
}

function motionArrange(host,c,fieldHTML,sndHTML){
  if(!motionPage.querySelector('.ms-bar')) motionMountEditor();
  if(!motionDrag&&!motionTrackDrag) motionSyncHistory(motionScene(c));
  const q=sel=>motionPage.querySelector(sel), space=host.querySelector('.motion-workspace');
  const left=q('.ms-left'), top=left.scrollTop;
  left.replaceChildren(space.querySelector('.motion-tools'),space.querySelector('.motion-layers'));
  left.scrollTop=top;
  const inspector=space.querySelector('.motion-inspector'), title=inspector.querySelector('h4');
  const props=q('.ms-properties'), animationOpen=props.querySelector('details')?.open;
  // Al cambiar de capa, muestra sus propiedades sin obligar a buscar el inspector.
  if(props.dataset.selection&&props.dataset.selection!==motionSelected){
    for(const group of motionPage.querySelectorAll('.ms-bg,.ms-transition,.ms-design')) group.open=false;
    props.open=true;
    q('.ms-right').scrollTop=0;
  }
  props.dataset.selection=motionSelected||'';
  if(title){
    const section=document.createElement('details');
    section.open=!!animationOpen;
    section.innerHTML='<summary>Animación</summary><div class="motion-fields"></div>';
    while(title.nextElementSibling) section.lastChild.append(title.nextElementSibling);
    title.remove(); inspector.prepend(section);
  }
  props.querySelector(':scope > div').replaceChildren(inspector);
  space.remove();
  q('.ms-theme').innerHTML=`<label>Tema de la escena<select id="motion_theme">${motionThemeOptions(c.tema)}</select></label>`;
  $('motion_theme').onchange=e=>{motionKit.setFields({tema:e.target.value});replay();};
  const transitions=q('.ms-transitions');
  const saved=motionSides.map(([side])=>transitions.querySelector('[data-side="'+side+'"] details')?.open);
  const expanded=motionSides.map(([side])=>transitions.querySelector('[data-side="'+side+'"]')?.open);
  transitions.innerHTML=motionSides.map(([side,title])=>motionTransitionEditor(side,title,c,fieldHTML,sndHTML)).join('');
  transitions.querySelectorAll('[data-side]').forEach((el,i)=>{
    el.open=!!expanded[i];
    el.addEventListener('toggle',()=>{
      if(!el.open||!el.isConnected) return;
      for(const other of motionPage.querySelectorAll('.ms-bg,.ms-design,.ms-transition')) if(other!==el) other.open=false;
    });
    if(el.querySelector('details')) el.querySelector('details').open=!!saved[i];
  });
  for(const s of transitions.querySelectorAll('[data-snd]')) s.value=c['s_'+s.dataset.snd]||'auto';
}
addTabLife('motion',{
  onShow(){
    motionPage.querySelector('.ms-center').append($('pvTop'));
    motionKit.render();
  },
  onHide(){
    $('pvSplit').before($('pvTop'));
    for(const menu of motionPage.querySelectorAll('.ms-menu')) menu.open=false;
  }
});
