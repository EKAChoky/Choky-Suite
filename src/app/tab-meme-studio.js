const memePage=document.querySelector('[data-page="meme"]');
const memeStage=$('stage');
const memeSelection=document.createElement('div');
memeSelection.className='motion-selection meme-selection';
memeSelection.hidden=true;
memeSelection.innerHTML='<button type="button" data-meme-handle="size" aria-label="Redimensionar capa"></button><button type="button" data-meme-handle="angle" aria-label="Girar capa">⟳</button>';
memeStage.append(memeSelection);

const MEME_IMAGE_TYPES=['image','logo','icon','background'];
const MEME_LABELS={image:'Imagen',text:'Texto',audio:'Audio'};
const MEME_TRACK_LIMIT=12, MEME_AUDIO_LIMIT=4, MEME_IMAGE_LIMIT=1920;
const memeUndo=[], memeRedo=[];
let memeSelected=null, memeObserved=null, memeDrag=null, memeTrackDrag=null, memeImporting=false;
let memeMedia=new Map(), memeLoadVersion=0;
let memeAudioJob=null, memeAudioTime=0, memeAudioOrigin=0;
const memeSources=new Set();

const memeConfig=()=>memeKit.cfg();
const memeProject=()=>activeProject()?.id||'';
const memeCurrent=()=>memeScene(memeConfig());
const memeLayer=scene=>scene.layers.find(n=>n.id===memeSelected);
const memeSeconds=value=>Math.round(value*100)/100;
const memeUid=()=>crypto.randomUUID();
const memeAction=(action,label)=>`<button type="button" data-meme-action="${action}">${label}</button>`;
const memeField=(key,label,value,type='number',min=0,max=100,step=.01)=>`<label>${label}<input data-meme-field="${key}" type="${type}" value="${esc(value)}" ${type==='number'?`min="${min}" max="${max}" step="${step}"`:''}></label>`;
const memeSelect=(key,label,value,options)=>`<label>${label}<select data-meme-field="${key}">${options.map(([id,text])=>`<option value="${esc(id)}"${id===value?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
const memeCheck=(key,label,value)=>`<label><input data-meme-field="${key}" type="checkbox"${value?' checked':''}> ${label}</label>`;
const memeNotice=message=>say('memeNotice',message);
function memeResourceKeys(scene){
  const entries=new Map();
  if(scene.background==='image'&&scene.backgroundAsset) entries.set(scene.backgroundAsset,'image');
  for(const n of scene.layers){
    if(n.asset) entries.set(n.asset,n.type);
    else if(n.sound) entries.set('sound:'+n.sound,'audio');
  }
  return entries;
}
async function memeReadAudio(url){
  // El elemento de medios comprueba la duración antes de reservar las muestras decodificadas.
  const media=new Audio();
  const duration=await new Promise((resolve,reject)=>{
    const finish=(error)=>{
      clearTimeout(timer);
      const seconds=media.duration;
      media.onloadedmetadata=media.onerror=null;
      media.removeAttribute('src');
      media.load();
      if(error) reject(error);
      else resolve(seconds);
    };
    const error=()=>new Error('No se pudo leer la duración del audio.');
    const timer=setTimeout(()=>finish(error()),8000);
    media.preload='metadata';
    media.onloadedmetadata=()=>finish();
    media.onerror=()=>finish(error());
    media.src=url;
  });
  if(!Number.isFinite(duration)||duration>MEME_MAX_TIME+.01) throw new Error('El audio debe durar como máximo 60 segundos.');
  const buffer=await getAC().decodeAudioData(await (await fetch(url)).arrayBuffer());
  if(buffer.duration>MEME_MAX_TIME+.01||buffer.duration<MEME_MIN_CLIP||buffer.numberOfChannels>2)
    throw new Error('Usa un archivo mono o estéreo de entre 0,05 y 60 segundos.');
  return buffer;
}
async function memeReadImage(url){
  const im=await loadImg(url);
  if(!im||im.width*im.height>16e6) throw new Error('Usa una imagen válida de hasta 16 megapíxeles.');
  if(Math.max(im.width,im.height)<=MEME_IMAGE_LIMIT) return im;
  return loadImg(shrinkPNG(im,MEME_IMAGE_LIMIT));
}
async function memeLoadMedia(c){
  const version=++memeLoadVersion, scene=memeScene(c), keep=new Map();
  for(const [key,type] of memeResourceKeys(scene)){
    if(version!==memeLoadVersion) return;
    if(memeMedia.has(key)){ keep.set(key,memeMedia.get(key)); continue; }
    try{
      const url=assetGet(key);
      const media=key.startsWith('sound:')?synthBuf(key.slice(6)):type==='audio'?await memeReadAudio(url):await memeReadImage(url);
      if(!media) throw new Error('Archivo no disponible.');
      keep.set(key,media);
    }catch(error){
      if(version===memeLoadVersion) memeNotice('No se pudo restaurar un recurso. '+errTxt(error));
    }
  }
  await ensureFont(scene.layers.filter(n=>n.type==='text').map(n=>n.font));
  if(version===memeLoadVersion) memeMedia=keep;
}
function memeCheckMedia(c){
  for(const key of memeResourceKeys(memeScene(c)).keys()){
    if(!c._memeMedia?.has(key)) throw new Error('Falta un recurso de la composición. Vuelve a añadirlo antes de exportar.');
  }
}
ELEMENTS.memeStudio.audioEvents=({cfg:c})=>{
  const duration=memeDuration(c);
  return memeScene(c).layers.filter(n=>n.type==='audio'&&!n.hidden&&n.volume>0).flatMap(n=>{
    const buf=c._memeMedia?.get(n.asset||'sound:'+n.sound);
    const length=Math.min(n.end-n.start,duration-n.start,(buf?.duration||0)-n.offset);
    return buf&&length>0?[{t:n.start,offset:n.offset,length,buf,vol:n.volume}]:[];
  });
};

const memeKit=makeKit({
  tab:'meme',kinds:['memeStudio'],overlayEditor:true,previewLimit:true,
  exp:{res:'1920',fps:'30'},renderContent:memeEditor,
  attachMedia:c=>{ c._memeMedia=memeMedia; },loadMedia:memeLoadMedia,checkMedia:memeCheckMedia,
  stillTime:()=>tt
});
TAB_LISTA.delete('meme');

function memeEditor(host,c){
  const scene=memeScene(c);
  if(memeObserved!==scene){
    memeUndo.length=memeRedo.length=0;
    memeObserved=scene;
  }
  if(!memeLayer(scene)) memeSelected=scene.layers.at(-1)?.id||null;
  const selected=memeLayer(scene);
  host.innerHTML=`<div class="motion-workspace meme-workspace">
    <div class="motion-tools">
      ${memeAction('image','+ Imagen')}${memeAction('text','+ Texto')}${memeAction('audio','+ Audio')}
      ${memeAction('library','Biblioteca')}${memeAction('undo','Deshacer')}${memeAction('redo','Rehacer')}
    </div>
    <div class="meme-timeline" aria-label="Línea de tiempo"></div>
    <div class="motion-columns">
      <section class="motion-layers" aria-label="Composición">
        <h3>Composición</h3>
        ${memeSelect('durationMode','Duración',scene.duration?'manual':'auto',[['auto','Automática'],['manual','Manual']])}
        ${scene.duration?memeField('duration','Duración (s)',scene.duration,'number',MEME_MIN_CLIP,60):''}
        ${memeSelect('background','Fondo',scene.background,[['none','Transparente'],['solid','Color sólido'],['image','Imagen']])}
        ${scene.background==='solid'?memeField('sceneColor','Color de fondo',scene.color,'color'):''}
        ${scene.background==='image'?`<div class="motion-tools">${memeAction('backgroundFile','Importar fondo')}${memeAction('backgroundLibrary','Fondo de Biblioteca')}</div>`:''}
      </section>
      <section class="motion-inspector" aria-label="Propiedades de capa">
        <h3>${selected?MEME_LABELS[selected.type]:'Propiedades'}</h3>
        ${selected?memeInspector(selected):'<p class="hint">Añade una imagen, texto o sonido para empezar.</p>'}
      </section>
    </div>
    <p id="memeNotice" class="status" role="status"></p>
  </div>`;
  memeRenderTracks(scene,c);
  memeHistoryButtons();
}
function memeInspector(n){
  const timing=memeField('start','Inicio (s)',n.start,'number',0,60)+memeField('end','Fin (s)',n.end,'number',.05,60);
  const text=n.type==='text'?`<label>Texto<textarea data-meme-field="text" rows="2" maxlength="280">${esc(n.text)}</textarea></label>
    <div class="motion-fields">${memeSelect('font','Fuente',n.font,MOTION_FONTS.map(font=>[font,font]))}
    ${memeSelect('weight','Peso',n.weight,[['500','Medio'],['700','Negrita'],['800','Extranegrita']])}
    ${memeField('size','Tamaño (%)',n.size,'number',1,75,.5)}
    ${memeField('color','Color de texto',n.color,'color')}
    ${memeField('stroke','Color de contorno',n.stroke,'color')}
    ${memeField('outline','Contorno (%)',n.outline,'number',0,4,.1)}
    ${memeField('shadowColor','Color de sombra',n.shadowColor,'color')}
    ${memeField('shadow','Sombra (%)',n.shadow,'number',0,8,.1)}</div>`:'';
  const options=MEME_TRANSITIONS.map(id=>[id,({none:'Ninguna',fade:'Fundido',wobble:'Bamboleo'})[id]||ANIM_IN.find(([key])=>key===id)?.[1]||id]);
  const transform=`<details><summary>Posición y tamaño</summary><div class="motion-fields">
    ${memeField('x','Centro X (%)',n.x,'number',-100,200,.1)}${memeField('y','Centro Y (%)',n.y,'number',-100,200,.1)}
    ${memeField('w','Ancho (%)',n.w,'number',1,220,.1)}${memeField('h','Alto (%)',n.h,'number',1,220,.1)}
    ${memeField('angle','Giro (°)',n.angle,'number',-180,180,1)}${memeCheck('lock','Bloquear proporción',n.lock)}</div></details>`;
  const animations=`<details><summary>Animaciones</summary><div class="motion-fields">
    ${memeSelect('aIn','Entrada',n.aIn,options)}${memeField('inTime','Entrada (s)',n.inTime,'number',.05,12)}
    ${memeSelect('aOut','Salida',n.aOut,options)}${memeField('outTime','Salida (s)',n.outTime,'number',.05,12)}
    ${memeSelect('cycle','Continua',n.cycle,MEME_CONTINUOUS)}${memeField('cycleTime','Ciclo (s)',n.cycleTime,'number',.1,12)}
    ${memeField('aInt','Intensidad (%)',n.aInt,'number',0,200,5)}</div></details>`;
  return `<label>Nombre<input data-meme-field="name" maxlength="100" value="${esc(n.name)}"></label>${text}
    <div class="motion-fields">${timing}${n.type==='audio'?`${memeField('offset','Recorte inicial (s)',n.offset,'number',0,memeSeconds(n.sourceDuration))}${memeField('volume','Volumen (%)',Math.round(n.volume*100),'number',0,150,1)}`:''}
    ${memeCheck('hidden',n.type==='audio'?'Silenciar pista':'Ocultar capa',n.hidden)}</div>
    ${n.type==='audio'?'':transform+animations}
    <div class="motion-tools">${n.type==='audio'?'':memeAction('forward','Adelantar')+memeAction('back','Enviar atrás')}
    ${memeAction('copy','Duplicar')}${memeAction('delete','Eliminar')}</div>`;
}
function memeRenderTracks(scene,c,domain=memeDuration(c)){
  const host=memePage.querySelector('.meme-timeline');
  if(!host) return;
  host.innerHTML=`<div class="ms-row meme-ruler"><strong>Pistas</strong><label class="ms-lane"><input type="range" min="0" max="${domain}" step=".01" value="0" data-meme-ruler aria-label="Cabezal de la línea de tiempo"></label></div>
    <div class="meme-track-list">${[...scene.layers].reverse().map(n=>`<div class="ms-row">
      <button type="button" title="${esc(n.name)}" data-meme-select="${n.id}" aria-pressed="${n.id===memeSelected}">${MEME_LABELS[n.type]} · ${esc(n.name)}</button>
      <div class="ms-lane" data-meme-lane>
        <button type="button" class="ms-clip" data-meme-clip="${n.id}" data-type="${n.type}" aria-label="${esc(n.name)}: ${n.start} a ${n.end} s"
          style="left:${Math.min(100,n.start/domain*100)}%;width:${Math.max(0,(Math.min(domain,n.end)-n.start)/domain*100)}%"${n.start>=domain?' hidden':''}${n.hidden?' data-muted':''}>
          <i data-meme-edge="start"></i><i data-meme-edge="end"></i></button>
      </div></div>`).join('')}</div>`;
  memeTrackClock(domain);
}
function memeTrackClock(D){
  const ruler=memePage.querySelector('[data-meme-ruler]');
  if(!ruler) return;
  const domain=memeTrackDrag?.domain||D;
  ruler.max=domain;
  ruler.value=Math.min(tt,domain);
  ruler.closest('.meme-timeline').style.setProperty('--meme-playhead',Math.min(100,tt/domain*100)+'%');
}
function memeHistoryButtons(){
  for(const [action,stack] of [['undo',memeUndo],['redo',memeRedo]]){
    const button=memePage.querySelector(`[data-meme-action="${action}"]`);
    if(button) button.disabled=!stack.length;
  }
}
function memeHistoryPush(stack,scene){
  stack.push(scene);
  if(stack.length>24) stack.shift();
}
function memeHistoryRefs(refs){
  for(const scene of [...memeUndo,...memeRedo]) ELEMENTS.memeStudio.assetRefs({meme:scene},refs);
}
function memeSetScene(scene,render=true){
  memeObserved=scene;
  memeKit.setFields({meme:scene},render);
  if(!render) memeHistoryButtons();
  memeKit.loadAssets();
}
function memeCommit(scene,{render=true,before=memeCurrent()}={}){
  if(JSON.stringify(scene)===JSON.stringify(before)) return;
  memeHistoryPush(memeUndo,before);
  memeRedo.length=0;
  memeSetScene(scene,render);
}
function memeStep(redo){
  const from=redo?memeRedo:memeUndo, to=redo?memeUndo:memeRedo;
  if(!from.length) return;
  memeHistoryPush(to,memeCurrent());
  memeSetScene(from.pop());
}
function memeSelectLayer(id,seek=false){
  memeSelected=id;
  const n=memeLayer(memeCurrent());
  if(seek&&n&&(tt<n.start||tt>=n.end)) memeSeek(Math.min(n.start,memeDuration(memeConfig())));
  memeKit.render();
}
function memeSeek(time){
  if(playing) togglePlay();
  tt=time;
  $('scrub').value=time;
  memeStopAudio();
}

function memeAddLayer(type,name,key,media,sound){
  const scene=cloneJ(memeCurrent());
  if(scene.layers.length>=MEME_TRACK_LIMIT) throw new Error('La composición admite hasta 12 pistas.');
  if(type==='audio'&&scene.layers.filter(n=>n.type==='audio').length>=MEME_AUDIO_LIMIT)
    throw new Error('La composición admite hasta 4 pistas de audio.');
  const limit=scene.duration||MEME_MAX_TIME;
  const start=memeSeconds(Math.min(tt,limit-MEME_MIN_CLIP));
  const sourceDuration=type==='audio'?Math.floor(media.duration*100)/100:0;
  const end=memeSeconds(Math.min(limit,start+(type==='audio'?sourceDuration:3)));
  const node={id:memeUid(),type,name,start,end,hidden:false};
  if(type==='audio') Object.assign(node,{asset:key||'',sound:sound||'',offset:0,sourceDuration,volume:.8});
  else {
    const ratio=media?media.width/media.height:2.8;
    Object.assign(node,{asset:key||'',x:50,y:type==='text'?75:48,w:Math.max(1,Math.min(64,52*ratio)),h:Math.max(1,Math.min(52,64/ratio)),
      angle:0,lock:type==='image',text:'Tu texto',font:'Inter',weight:'800',size:10,color:'#ffffff',stroke:'#111111',outline:.7,
      shadowColor:'#111111',shadow:1,aIn:'none',aOut:'none',cycle:'none',inTime:.35,outTime:.35,cycleTime:2,aInt:100,aDir:'u',aEase:'smooth'});
  }
  scene.layers.push(node);
  memeSelected=node.id;
  memeSeek(start);
  memeCommit(scene);
}
function memeApplyResource(type,name,key,media,sound){
  const previous=memeMedia, mapKey=key||'sound:'+sound;
  memeMedia=new Map(memeMedia).set(mapKey,media);
  try{
    if(type==='background') memeCommit({...memeCurrent(),background:'image',backgroundAsset:key});
    else memeAddLayer(type,name,key,media,sound);
  }catch(error){
    memeMedia=previous;
    throw error;
  }
}
async function memeAddLibrary(item,asBackground=false){
  const scope=memeProject(), type=asBackground?'background':item.kind==='sound'?'audio':'image';
  const url=assetGet(item.asset);
  if(!url&&!(type==='audio'&&Object.hasOwn(LIB,item.id))) throw new Error('Elige un archivo de la Biblioteca.');
  const media=type==='audio'?url?await memeReadAudio(url):synthBuf(item.id):await memeReadImage(url);
  if(curTab!=='meme'||memeProject()!==scope||busy) throw new Error('El editor cambió. Vuelve a elegir el recurso.');
  memeApplyResource(type,item.label,item.asset,media,item.id);
}
const memeFile=document.createElement('input');
memeFile.id='memeFile';
memeFile.type='file';
memeFile.hidden=true;
memePage.append(memeFile);
let memeFileType='';
function memePickFile(type){
  if(memeImporting) return;
  memeFileType=type;
  memeFile.accept=type==='audio'?'audio/*,.wav,.mp3,.flac,.m4a,.ogg':'.png,.jpg,.jpeg,.webp';
  memeFile.multiple=type!=='background';
  memeFile.click();
}
memeFile.addEventListener('change',async()=>{
  const type=memeFileType, files=[...memeFile.files], scope=memeProject();
  memeFile.value='';
  memeImporting=true;
  try{
    const checkScope=()=>{ if(curTab!=='meme'||memeProject()!==scope||busy) throw new Error('El editor cambió. Vuelve a elegir los archivos.'); };
    for(const file of files){
      if(!file.size||file.size>12e6) throw new Error('Elige archivos de hasta 12 MB.');
      if(type!=='background'&&memeCurrent().layers.length>=MEME_TRACK_LIMIT) throw new Error('La composición admite hasta 12 pistas.');
      checkScope();
      let media, url;
      if(type==='audio'){
        url=await creativeReadFile(file);
        media=await memeReadAudio(url);
      }else{
        if(!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Elige una imagen PNG, JPG o WebP.');
        const image=await readImage(file);
        if(image.width*image.height>16e6) throw new Error('La imagen supera 16 megapíxeles.');
        url=shrinkPNG(image,MEME_IMAGE_LIMIT);
        media=await memeReadImage(url);
      }
      checkScope();
      memeApplyResource(type,file.name.slice(0,100),assetPut(url),media);
    }
  }catch(error){ if(curTab==='meme') memeNotice(errTxt(error)); }
  finally{ memeImporting=false; }
});

memePage.addEventListener('click',event=>{
  if(busy) return;
  const selection=event.target.closest('[data-meme-select],[data-meme-clip]');
  if(selection&&!memeTrackDrag){
    const id=selection.dataset.memeSelect||selection.dataset.memeClip;
    if(memeSelected!==id) memeSelectLayer(id,true);
    return;
  }
  const action=event.target.closest('[data-meme-action]')?.dataset.memeAction;
  if(!action) return;
  try{
    if(action==='image'||action==='audio'||action==='backgroundFile') return memePickFile(action==='backgroundFile'?'background':action);
    if(action==='text') return memeAddLayer('text','Texto');
    if(action==='undo'||action==='redo') return memeStep(action==='redo');
    if(action==='library'||action==='backgroundLibrary'){
      const background=action==='backgroundLibrary';
      openCreativePicker(background?'Imagen de fondo':'Añadir a Meme Studio',background?MEME_IMAGE_TYPES:[...MEME_IMAGE_TYPES,'sound'],
        item=>memeAddLibrary(item,background));
      return;
    }
    const scene=cloneJ(memeCurrent()), n=memeLayer(scene), index=scene.layers.indexOf(n);
    if(!n) return;
    if(action==='delete') scene.layers.splice(index,1);
    else if(action==='copy'){
      if(scene.layers.length>=MEME_TRACK_LIMIT||
        (n.type==='audio'&&scene.layers.filter(layer=>layer.type==='audio').length>=MEME_AUDIO_LIMIT))
        throw new Error('Has alcanzado el límite de pistas.');
      const copy={...n,id:memeUid(),name:(n.name+' · Copia').slice(0,100)};
      if(n.type!=='audio'){ copy.x+=3; copy.y+=3; }
      scene.layers.splice(index+1,0,copy);
      memeSelected=copy.id;
    }else{
      const step=action==='forward'?1:-1;
      let target=index+step;
      while(scene.layers[target]?.type==='audio') target+=step;
      if(!scene.layers[target]) return;
      [scene.layers[index],scene.layers[target]]=[scene.layers[target],n];
    }
    memeCommit(scene);
  }catch(error){ memeNotice(errTxt(error)); }
});
function memeClipChange(n,key,value){
  if(key==='start'){
    const min=n.type==='audio'?Math.max(0,n.start-n.offset):0;
    const start=memeSeconds(clamp(value,min,n.end-MEME_MIN_CLIP));
    if(n.type==='audio') n.offset=memeSeconds(clamp(n.offset+start-n.start,0,n.sourceDuration-MEME_MIN_CLIP));
    n.start=start;
    if(n.type==='audio') n.end=memeSeconds(Math.min(n.end,n.start+n.sourceDuration-n.offset));
  }else if(key==='end'){
    const limit=n.type==='audio'?Math.min(MEME_MAX_TIME,n.start+n.sourceDuration-n.offset):MEME_MAX_TIME;
    n.end=memeSeconds(clamp(value,n.start+MEME_MIN_CLIP,limit));
  }else if(key==='offset'){
    n.offset=memeSeconds(clamp(value,0,n.sourceDuration-MEME_MIN_CLIP));
    n.end=memeSeconds(Math.min(n.end,n.start+n.sourceDuration-n.offset));
  }
}
function memeResize(n,w,h,axis){
  if(n.lock){
    const ratio=n.w/n.h;
    const scale=axis==='h'?h/n.h:w/n.w;
    const bounded=clamp(scale,Math.max(1/n.w,1/n.h),Math.min(220/n.w,220/n.h));
    n.w=memeSeconds(n.w*bounded);
    n.h=memeSeconds(n.w/ratio);
  }else{
    n.w=memeSeconds(clamp(w,1,220));
    n.h=memeSeconds(clamp(h,1,220));
  }
}
memePage.addEventListener('input',event=>{
  if(event.target.hasAttribute('data-meme-ruler')&&!busy) memeSeek(+event.target.value);
});
memePage.addEventListener('change',event=>{
  const input=event.target, key=input.dataset.memeField;
  if(!key||busy) return;
  const current=memeCurrent(), scene=cloneJ(current), n=memeLayer(scene);
  const value=input.type==='checkbox'?input.checked:input.type==='number'?
    (Number.isFinite(input.valueAsNumber)?clamp(input.valueAsNumber,+input.min,+input.max):null):input.value;
  if(value===null){ input.value=key==='duration'?scene.duration:n?.[key]??0; return; }
  if(key==='durationMode') scene.duration=value==='auto'?0:memeDuration(memeConfig());
  else if(key==='duration') scene.duration=memeSeconds(value);
  else if(key==='background'){
    scene.background=value;
    if(value!=='image') scene.backgroundAsset='';
  }else if(key==='sceneColor') scene.color=value;
  else if(n){
    if(['start','end','offset'].includes(key)) memeClipChange(n,key,value);
    else if(key==='w'||key==='h') memeResize(n,key==='w'?value:n.w,key==='h'?value:n.h,key);
    else n[key]=key==='volume'?value/100:value;
  }
  const full=['durationMode','background'].includes(key);
  const leavesTracks=['start','end','offset','name','hidden','duration'].includes(key);
  memeCommit(scene,{render:full,before:current});
  if(!full){
    if(leavesTracks) memeRenderTracks(scene,memeConfig());
    for(const el of memePage.querySelectorAll('[data-meme-field]')){
      const field=el.dataset.memeField;
      if(n&&['start','end','offset','w','h'].includes(field)) el.value=n[field];
      if(field==='duration') el.value=scene.duration;
    }
  }
});
document.addEventListener('keydown',event=>{
  if(curTab!=='meme'||busy||!(event.ctrlKey||event.metaKey)||event.altKey||
    event.target.closest?.('input,textarea,select,[contenteditable],dialog')) return;
  const key=event.key.toLowerCase();
  if(key!=='z'&&key!=='y') return;
  event.preventDefault();
  memeStep(key==='y'||event.shiftKey);
});

function memeUpdateSelection(){
  const job=curTab==='meme'?memeKit.job():null;
  const n=job&&memeLayer(memeScene(job.cfg));
  if(!n||n.type==='audio'||!memeVisible(n,memeEndFrame(tt,memeDuration(job.cfg)))){
    memeSelection.hidden=true;
    return;
  }
  const {x,y,w,h}=memeBox(n,cv.clientWidth,cv.clientHeight);
  Object.assign(memeSelection.style,{left:x-w/2+'px',top:y-h/2+'px',width:w+'px',height:h+'px',transform:`rotate(${n.angle}deg)`});
  memeSelection.hidden=false;
}
function memeLocal(x,y,angle){
  const theta=angle*Math.PI/180, cos=Math.cos(theta), sin=Math.sin(theta);
  return {x:x*cos+y*sin,y:-x*sin+y*cos};
}
memeStage.addEventListener('pointerdown',event=>{
  if(curTab!=='meme'||busy||event.button!==0||memeDrag||memeStage.matches(':fullscreen')) return;
  const before=memeCurrent(), duration=memeDuration(memeConfig()), rect=cv.getBoundingClientRect();
  const x=event.clientX-rect.left, y=event.clientY-rect.top;
  const handle=event.target.dataset.memeHandle;
  const hit=n=>{
    if(n.type==='audio'||!memeVisible(n,memeEndFrame(tt,duration))) return false;
    const box=memeBox(n,rect.width,rect.height), p=memeLocal(x-box.x,y-box.y,n.angle);
    return Math.abs(p.x)<=box.w/2&&Math.abs(p.y)<=box.h/2;
  };
  const n=handle?memeLayer(before):[...before.layers].reverse().find(hit);
  if(!n) return;
  memeSeek(tt);
  if(memeSelected!==n.id) memeSelectLayer(n.id);
  memeDrag={id:event.pointerId,before,n,rect,x,y,handle,scene:before};
  memeStage.setPointerCapture(event.pointerId);
  event.preventDefault();
});
memeStage.addEventListener('pointermove',event=>{
  const drag=memeDrag;
  if(!drag||drag.id!==event.pointerId) return;
  const {before,n,rect,handle}=drag, scene=cloneJ(before), current=memeLayer(scene);
  const x=event.clientX-rect.left, y=event.clientY-rect.top;
  const box=memeBox(n,rect.width,rect.height);
  if(handle==='size'){
    const p=memeLocal(x-drag.x,y-drag.y,n.angle);
    const w=n.w+2*p.x/box.unit, h=n.h+2*p.y/box.unit;
    const axis=Math.abs(p.x)/box.w>=Math.abs(p.y)/box.h?'w':'h';
    memeResize(current,w,h,axis);
  }else if(handle==='angle'){
    const initial=Math.atan2(drag.y-box.y,drag.x-box.x), next=Math.atan2(y-box.y,x-box.x);
    const rotation=n.angle+(next-initial)*180/Math.PI;
    current.angle=Math.round((rotation+540)%360-180);
  }else{
    current.x=memeSeconds(clamp(n.x+(x-drag.x)/rect.width*100,-100,200));
    current.y=memeSeconds(clamp(n.y+(y-drag.y)/rect.height*100,-100,200));
  }
  drag.scene=scene;
  memeKit.previewFields({meme:scene});
});
function memeFinishDrag(event,cancelled){
  const drag=memeDrag;
  if(!drag||drag.id!==event.pointerId) return;
  memeDrag=null;
  if(cancelled) memeKit.previewFields({meme:drag.before});
  else {
    memeKit.previewFields({meme:drag.before});
    memeCommit(drag.scene,{before:drag.before});
  }
}
memeStage.addEventListener('pointerup',event=>memeFinishDrag(event,false));
memeStage.addEventListener('pointercancel',event=>memeFinishDrag(event,true));
memeStage.addEventListener('lostpointercapture',event=>memeFinishDrag(event,true));

memePage.addEventListener('pointerdown',event=>{
  const clip=event.target.closest('[data-meme-clip]');
  if(busy||event.button!==0||!clip||memeTrackDrag) return;
  const before=memeCurrent(), n=before.layers.find(item=>item.id===clip.dataset.memeClip);
  if(!n) return;
  const rect=clip.parentElement.getBoundingClientRect(), domain=memeDuration(memeConfig());
  memeSeek(tt<n.start||tt>=n.end?Math.min(n.start,domain):tt);
  memeSelected=n.id;
  memeTrackDrag={id:event.pointerId,before,n,rect,domain,x:event.clientX,clip,edge:event.target.dataset.memeEdge,scene:before};
  memePage.setPointerCapture(event.pointerId);
});
memePage.addEventListener('pointermove',event=>{
  const drag=memeTrackDrag;
  if(!drag||drag.id!==event.pointerId) return;
  const {before,n,rect,domain,edge,clip}=drag, scene=cloneJ(before), current=memeLayer(scene);
  const delta=(event.clientX-drag.x)/rect.width*domain;
  if(edge) memeClipChange(current,edge,n[edge]+delta);
  else {
    const length=n.end-n.start;
    current.start=memeSeconds(clamp(n.start+delta,0,MEME_MAX_TIME-length));
    current.end=memeSeconds(current.start+length);
  }
  clip.style.left=Math.min(100,current.start/domain*100)+'%';
  clip.style.width=Math.max(0,(Math.min(domain,current.end)-current.start)/domain*100)+'%';
  drag.scene=scene;
  memeKit.previewFields({meme:scene});
});
function memeFinishTrack(event,cancelled){
  const drag=memeTrackDrag;
  if(!drag||drag.id!==event.pointerId) return;
  memeTrackDrag=null;
  memeKit.previewFields({meme:drag.before});
  if(cancelled||JSON.stringify(drag.scene)===JSON.stringify(drag.before)) memeKit.render();
  else memeCommit(drag.scene,{before:drag.before});
}
memePage.addEventListener('pointerup',event=>memeFinishTrack(event,false));
memePage.addEventListener('pointercancel',event=>memeFinishTrack(event,true));
memePage.addEventListener('lostpointercapture',event=>memeFinishTrack(event,true));

function memeStopAudio(){
  for(const source of memeSources) source.stop();
  memeSources.clear();
  memeAudioJob=null;
}
function memeSyncTransport(job,D){
  memeTrackClock(D);
  if(!playing||busy||!cfg.prevSnd||ac?.state!=='running'){
    if(memeAudioJob) memeStopAudio();
    return;
  }
  const reschedule=memeAudioJob!==job||tt<memeAudioTime||t0!==memeAudioOrigin;
  memeAudioTime=tt;
  if(!reschedule) return;
  memeStopAudio();
  memeAudioJob=job;
  memeAudioOrigin=t0;
  const now=ac.currentTime;
  for(const clip of events(job)){
    const elapsed=Math.max(0,tt-clip.t), remaining=clip.length-elapsed;
    if(remaining<=0) continue;
    const source=ac.createBufferSource(), gain=ac.createGain();
    source.buffer=clip.buf;
    gain.gain.value=clip.vol;
    source.connect(gain).connect(ac.destination);
    source.onended=()=>{
      source.disconnect();
      gain.disconnect();
      memeSources.delete(source);
    };
    source.start(now+Math.max(0,clip.t-tt),clip.offset+elapsed,remaining);
    memeSources.add(source);
  }
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&curTab==='meme') memeStopAudio(); });
const memeStageSize=new ResizeObserver(memeUpdateSelection);
addTabLife('meme',{
  onShow(){ memeStageSize.observe(memeStage); },
  onHide(){
    memeStageSize.disconnect();
    memeStopAudio();
    memeSelection.hidden=true;
    if(memeDrag||memeTrackDrag) memeKit.previewFields({meme:(memeDrag||memeTrackDrag).before});
    memeDrag=memeTrackDrag=null;
    if(!busy){ memeLoadVersion++; memeMedia=new Map(); memeKit._job=null; memeKit.dirty=true; }
  }
});
