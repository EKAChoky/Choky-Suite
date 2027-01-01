const CREATIVE_KEY='chokyCreativeLibrary', CREATIVE_PAGE_SIZE=18;
const CREATIVE_KINDS={
  image:'Imágenes',logo:'Logos',icon:'Iconos',background:'Fondos',theme:'Temas',
  palette:'Paletas',animation:'Animaciones',sound:'Sonidos',font:'Fuentes',transition:'Transiciones',material:'Materiales'
};
const CREATIVE_IMAGES=['image','logo','icon','background'];
const CREATIVE_IMPORT=[...CREATIVE_IMAGES,'sound','font'];
const CREATIVE_ACCEPT={
  sound:'audio/wav,audio/mpeg,audio/ogg,audio/mp4,.wav,.mp3,.ogg,.m4a,.aac,.flac',
  font:'.ttf,.otf,.woff,.woff2'
};
const creativeSaved=projectRead(CREATIVE_KEY,{});
let creativeLocal=Array.isArray(creativeSaved.items)?creativeSaved.items.filter(item=>
  item&&CREATIVE_IMPORT.includes(item.kind)&&typeof item.key==='string'&&typeof item.label==='string'&&typeof item.asset==='string'):[];
let creativeFavorites=new Set(Array.isArray(creativeSaved.favorites)?creativeSaved.favorites:[]);
let creativeCallback=null;
const creativeDialog=$('creativePicker'), creativeForm=$('creativeImport');
const creativeAudio=new Audio();
let creativeAudioURL='';

function creativeRefs(used){
  for(const item of creativeLocal) if(item.asset) used.add(item.asset);
}
function creativeSave(items,favorites){
  localStorage.setItem(CREATIVE_KEY,JSON.stringify({items,favorites:[...favorites]}));
  creativeLocal=items; creativeFavorites=favorites;
}
function creativeEntry(kind,id,label,fields={}){
  return {key:`${kind}:${id}`,kind,id,label,...fields};
}
function creativeCatalog(){
  const variants=(kind,options)=>options.map(([id,label])=>creativeEntry(kind,id,label));
  const backgrounds=STUDIO_BACKGROUNDS.filter(([id])=>id!=='image').map(([mode,label])=>
    creativeEntry('background',mode,label,{backdrop:{mode}}));
  const themedBackgrounds=Object.entries(THEMES).filter(([id])=>id!=='none').flatMap(([theme,T])=>
    [['scene','Escenas'],['theme','Intros y finales']].map(([mode,label])=>
      creativeEntry('background',mode+':'+theme,(T.label||theme)+' · '+label,{backdrop:{mode,theme},colors:T.swatch})));
  const builtins=[
    ...Object.entries(THEMES).map(([id,T])=>creativeEntry('theme',id,T.label||id,{colors:T.swatch})),
    ...Object.entries(THEMES).filter(([,T])=>T.swatch?.length).map(([id,T])=>creativeEntry('palette',id,T.label||id,{colors:T.swatch})),
    ...backgrounds,...themedBackgrounds,
    ...variants('animation',ANIM_IN), ...variants('sound',Object.entries(LIB).filter(([id])=>!['none','file'].includes(id))),
    ...variants('font',KIT_FONTS.map(font=>[font,font])),
    ...variants('transition',STG_FORMAS.filter(([id])=>id!=='png')),
    ...variants('material',T3_FIELDS.find(f=>f.k==='mat').opts)
  ];
  const channels=listChannels().flatMap(c=>[
    c.logo&&creativeEntry('logo','channel-'+c.id+'-logo',c.name+' · Logo',{asset:c.logo,source:'Perfil de canal'}),
    c.avatar&&creativeEntry('image','channel-'+c.id+'-avatar',c.name+' · Avatar',{asset:c.avatar,source:'Perfil de canal'}),
    ...(c.links||[]).filter(n=>n.icon).map((n,i)=>creativeEntry('icon',`channel-${c.id}-${i}`,c.name+' · '+(n.handle||n.type),{asset:n.icon,source:'Perfil de canal'}))
  ].filter(Boolean));
  return [...creativeLocal,...channels,...builtins];
}
function creativeReadFile(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}
async function creativeReadAsset(kind,file){
  if(!CREATIVE_IMPORT.includes(kind)||!file?.size||file.size>12e6) throw new Error('Elige un archivo de hasta 12 MB.');
  let asset, preview;
  if(CREATIVE_IMAGES.includes(kind)){
    if(!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Elige una imagen PNG, JPG o WebP.');
    const image=await readImage(file);
    if(image.width*image.height>16e6) throw new Error('La imagen supera 16 megapíxeles.');
    asset=assetPut(image.src);
    const scale=Math.min(1,112/Math.max(image.width,image.height)), canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.width*scale)); canvas.height=Math.max(1,Math.round(image.height*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    preview=canvas.toDataURL('image/webp',.68);
  }else{
    const supported=kind==='font'?/\.(ttf|otf|woff2?)$/i.test(file.name):/\.(wav|mp3|ogg|m4a|aac|flac)$/i.test(file.name);
    if(!supported) throw new Error(kind==='font'?'Elige una fuente TTF, OTF, WOFF o WOFF2.':'Elige un sonido WAV, MP3, OGG, M4A, AAC o FLAC.');
    asset=assetPut(await creativeReadFile(file));
  }
  return {asset,preview};
}
async function creativeImportFile(kind,file){
  const {asset,preview}=await creativeReadAsset(kind,file);
  const existing=creativeLocal.find(item=>item.kind===kind&&item.asset===asset);
  if(existing) return 'Este recurso ya está en tu biblioteca.';
  const label=file.name.replace(/\.[^.]+$/,'').slice(0,120)||file.name.slice(0,120);
  creativeSave([creativeEntry(kind,projectId(),label,{asset,preview,source:'Archivo local'}),...creativeLocal],creativeFavorites);
  return 'Recurso añadido a la biblioteca.';
}
function creativeUses(asset){
  const uses=new Set();
  const check=(label,collect)=>{
    const refs=new Set();
    collect(refs);
    if(refs.has(asset)) uses.add(label);
  };
  const keys=Object.keys(localStorage);
  for(const p of Object.values(projects.projects)){
    for(const r of p.resources||[]) check(p.name+' · '+r.name,set=>{
      if(r.snapshot) snapRefs(r.snapshot,set);
      if(r.scene) seSceneRefs(r.scene,set);
    });
    const prefix=projectDraftKey(p,'chokyTab_');
    for(const key of keys.filter(k=>k.startsWith(prefix))){
      const draft=projectRead(key,{});
      check(p.name+' · Borrador de '+(TAB_INFO[key.slice(prefix.length)]?.[0]||'editor'),set=>{
        for(const cfg of [...Object.values(draft.cfgs||{}),draft.defaults]) if(cfg) snapRefs({cfg},set);
      });
    }
  }
  for(const c of listChannels()) if([c.logo,c.avatar,...(c.links||[]).map(n=>n.icon)].includes(asset)) uses.add('Canal · '+c.name);
  for(const [tab,K] of Object.entries(KIT)){
    check(TAB_INFO[tab][0],K.refs);
    for(const [name,p] of Object.entries(projectRead('chokyPresets_'+tab,{})))
      check('Preset · '+name,set=>snapRefs(p,set));
  }
  for(const [name,p] of Object.entries(presets())) check('Preset · '+name,set=>snapRefs(p,set));
  for(const [name,l] of Object.entries(lists())) check('Lista · '+name,set=>(l.rows||[]).forEach(r=>snapRefs(r.snap,set)));
  check('Escenas',sceneRefsAll);
  check('Perfil',profileRefs);
  check('Temas personalizados',utRefs);
  check('Alertas',alertRefs);
  return [...uses];
}
function creativeManage(item,render){
  const dialog=$('creativeManage'), form=dialog.querySelector('form');
  const {label,kind,file}=form.elements;
  form.reset();
  label.value=item.label;
  const types=CREATIVE_IMAGES.includes(item.kind)?CREATIVE_IMAGES:[item.kind];
  kind.innerHTML=projectOptions(types.map(k=>[k,CREATIVE_KINDS[k]]),item.kind);
  kind.disabled=types.length===1;
  file.accept=CREATIVE_ACCEPT[item.kind]||'image/png,image/jpeg,image/webp';
  const uses=creativeUses(item.asset);
  $('creativeUses').innerHTML=(uses.length?uses:['Sin usos detectados']).map(u=>'<li>'+esc(u)+'</li>').join('');
  say('creativeEditStatus','');
  const finish=message=>{
    creativeStop();
    dialog.close();
    render();
    say('creativeStatus',message);
  };
  form.querySelector('[data-cancel]').onclick=()=>dialog.close();
  form.querySelector('[data-remove]').onclick=()=>{
    if(!confirm('¿Quitar «'+item.label+'» de la biblioteca? Se conservan el original y sus usos actuales.')) return;
    try{
      const favorites=new Set(creativeFavorites);
      favorites.delete(item.key);
      creativeSave(creativeLocal.filter(entry=>entry!==item),favorites);
      finish('Recurso retirado de la biblioteca.');
    }catch(error){ say('creativeEditStatus',errTxt(error)); }
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const name=label.value.trim(), category=kind.value;
    if(!name) return say('creativeEditStatus','Escribe un nombre.');
    const controls=[...form.querySelectorAll('button')];
    controls.forEach(b=>b.disabled=true);
    dialog.oncancel=e=>e.preventDefault();
    try{
      const replacement=file.files[0]?await creativeReadAsset(category,file.files[0]):{};
      const updated={...item,...replacement,label:name,kind:category};
      if(creativeLocal.some(entry=>entry!==item&&entry.kind===category&&entry.asset===updated.asset))
        throw new Error('El archivo ya está en esa categoría.');
      creativeSave(creativeLocal.map(entry=>entry===item?updated:entry),creativeFavorites);
      finish('Recurso actualizado en '+CREATIVE_KINDS[category]+'.');
    }catch(error){ say('creativeEditStatus',errTxt(error)); }
    finally{ dialog.oncancel=null; controls.forEach(b=>b.disabled=false); }
  };
  dialog.showModal();
}
async function creativeSetField(K,field,item){
  const key=field.k;
  if(field.t==='image') K.setFields({[key]:item.asset,...(field.sets?{[field.sets]:'image'}:{})});
  if(field.t==='sound') K.setFields(item.asset?
    {['s_'+key]:'file',['f_'+key]:item.asset,['n_'+key]:item.label}:{['s_'+key]:item.id});
  if(field.t==='audio') K.setFields({[key]:item.asset,['n_'+key]:item.label,...(field.sets?{[field.sets]:'custom'}:{})});
  if(field.t==='fontfile'){
    const name=item.label.replace(/["\\]/g,'')||'Fuente propia';
    await registerFont(name,assetGet(item.asset));
    K.setFields({fontFile:item.asset,fontName:name,fuente:name});
  }
}
function creativeBackgroundPatch(K,item){
  const fields=ELEMENTS[K?.state().kind]?.fields||[];
  const mode=fields.find(field=>field.k==='bgMode');
  if(item.asset){
    const image=fields.find(field=>field.t==='image'&&field.sets==='bgMode');
    if(!image) throw new Error('Este editor no admite imágenes como fondo del lienzo.');
    if(!assetGet(item.asset)) throw new Error('El archivo de imagen guardado no está disponible.');
    return {bgMode:'image',[image.k]:item.asset};
  }
  const recipe=item.backdrop;
  if(!recipe||!mode?.opts.some(([id])=>id===recipe.mode)) throw new Error('Este editor no admite el fondo «'+item.label+'». Elige un fondo compatible.');
  if(recipe.theme&&!Object.hasOwn(THEMES,recipe.theme)) throw new Error('El tema de este fondo ya no está disponible.');
  const themeField=fields.some(field=>field.k==='backgroundTheme')?'backgroundTheme':'tema';
  return {bgMode:recipe.mode,...(recipe.theme?{[themeField]:recipe.theme}:{})};
}
function creativeDestination(item){
  const dialog=$('creativeDestination'), form=dialog.querySelector('form'), targets=[];
  const type=item.kind==='font'?'fontfile':item.kind==='sound'?'audio':'image';
  if((type==='image'&&item.asset)||type==='audio')
    targets.push({tab:'meme',kind:'memeStudio',label:'Meme Studio · Añadir pista'});
  if(type==='image'&&item.asset) targets.push({tab:'charts',kind:'chartsStudio',label:'Gráficos y estadísticas · Imagen del dato seleccionado'});
  if(type==='image'&&item.asset) for(const [slot,label] of [['image','Imagen'],['iconAsset','Icono']])
    targets.push({tab:'timeline',kind:'timelineStudio',slot,label:`Timeline Studio · ${label} del evento seleccionado`});
  for(const [tab,K] of Object.entries(KIT)){
    for(const kind of K.o.kinds){
      const el=ELEMENTS[kind];
      const fields=(el.fields||[]).filter(f=>f.t===type&&item.asset&&(!f.show||f.sets));
      if(type==='audio'&&!el.noSoundPanel)
        for(const [k,label] of el.sounds||[]) fields.push({t:'sound',k,label});
      for(const field of fields) targets.push({tab,kind,field,label:[TAB_INFO[tab][0],el.label,field.label].join(' · ')});
    }
  }
  if(!targets.length) throw new Error('Elige Biblioteca en el campo del editor que quieras usar.');
  const select=form.elements.namedItem('target');
  select.innerHTML=projectOptions(targets.map((t,i)=>[String(i),t.label]),'0');
  say('creativeDestinationTitle','Usar «'+item.label+'»');
  say('creativeDestinationStatus','');
  form.querySelector('button').onclick=()=>dialog.close();
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy) return;
    const {tab,kind,field,slot}=targets[select.selectedIndex], K=KIT[tab];
    const submit=form.querySelector('.go');
    submit.disabled=true;
    dialog.oncancel=e=>e.preventDefault();
    form.querySelector('button').disabled=true;
    try{
      if(item.asset&&!assetGet(item.asset)) throw new Error('El archivo guardado no está disponible.');
      showQuickTool(tab);
      await K.openKind(kind);
      if(tab==='meme') await memeAddLibrary(item);
      else if(tab==='charts'&&!field) await chartUseLibrary(item);
      else if(tab==='timeline'&&slot) await timelineUseLibrary(item,slot);
      else await creativeSetField(K,field,item);
      await K.loadAssets();
      dialog.close();
      replay();
    }catch(error){ say('creativeDestinationStatus',errTxt(error)); }
    finally{ submit.disabled=false; form.querySelector('button').disabled=false; dialog.oncancel=null; }
  };
  dialog.showModal();
}
function creativeFilters(host,kinds){
  host.innerHTML=`<div class="quick-filters">
    <label>Buscar<input type="search" maxlength="150" data-creative-search></label>
    <label>Categoría<select data-creative-kind>${projectOptions([['','Todas'],...kinds.map(k=>[k,CREATIVE_KINDS[k]])],'')}</select></label>
    <label class="creative-favorites"><input type="checkbox" data-creative-favorites>Solo favoritos</label>
  </div>`;
}
function creativeView(filters,results,status,picker=false){
  let limit=CREATIVE_PAGE_SIZE, kinds=[], entries=new Map(), accept;
  function render(){
    const term=quickNormalize(filters.querySelector('[data-creative-search]').value).trim().split(/\s+/);
    const kind=filters.querySelector('[data-creative-kind]').value, stars=filters.querySelector('[data-creative-favorites]').checked;
    const found=creativeCatalog().filter(item=>kinds.includes(item.kind)&&(!picker||accept(item))&&
      (!kind||item.kind===kind)&&(!stars||creativeFavorites.has(item.key))&&
      term.every(word=>quickNormalize(`${item.label} ${item.source||''}`).includes(word)));
    entries=new Map(found.slice(0,limit).map(item=>[item.key,item]));
    results.innerHTML=[...entries.values()].map(item=>{
      const preview=/^data:image\/(webp|png);base64,[a-z0-9+/=]+$/i.test(item.preview||'')?
        `<img loading="lazy" src="${item.preview}" alt="">`:
        item.colors?.map(color=>`<span class="creative-swatch" aria-hidden="true" style="background:${esc(cssColor(color))}"></span>`).join('')||'';
      const favorite=creativeFavorites.has(item.key);
      const canOpen=!item.asset&&['theme','palette','background','animation','font','transition','material'].includes(item.kind);
      return `<article class="quick-row creative-row" data-creative-key="${esc(item.key)}">
        <div class="creative-label">${preview}<div><strong>${esc(item.label)}</strong><small>${esc(CREATIVE_KINDS[item.kind])} · ${esc(item.source||(item.backdrop?'Receta incluida':'Incluido'))}</small></div></div>
        <div class="btnrow">
          ${!picker&&creativeLocal.includes(item)?'<button data-creative-action="manage">Gestionar</button>':''}
          ${!picker&&(item.asset||item.kind==='sound')?'<button data-creative-action="destination" title="Elegir editor y campo del borrador">Usar en…</button>':''}
          ${item.kind==='sound'?'<button data-creative-action="listen">Escuchar</button>':''}
          ${picker||canOpen?`<button data-creative-action="use">${picker?'Elegir':'Aplicar'}</button>`:''}
          <button data-creative-action="favorite" aria-label="${esc('Favorito: '+item.label)}" aria-pressed="${favorite}">${favorite?'★':'☆'}</button>
        </div></article>`;
    }).join('')||(picker?'<p class="hint">Importa recursos compatibles en Biblioteca creativa.</p>':'<p class="hint">No hay coincidencias.</p>');
    if(found.length>limit) results.insertAdjacentHTML('beforeend','<button class="creative-more" data-creative-action="more">Mostrar más</button>');
  }
  filters.addEventListener('input',()=>{limit=CREATIVE_PAGE_SIZE;render();});
  results.addEventListener('click',async e=>{
    const button=e.target.closest('[data-creative-action]');
    if(!button) return;
    const action=button.dataset.creativeAction, row=button.closest('[data-creative-key]'), item=entries.get(row?.dataset.creativeKey);
    say(status,'');
    try{
      if(action==='more'){
        const firstNew=limit;
        limit+=CREATIVE_PAGE_SIZE; render();
        results.children[firstNew]?.querySelector('button')?.focus();
      }else if(!item) return;
      else if(action==='manage') creativeManage(item,render);
      else if(action==='destination') creativeDestination(item);
      else if(action==='favorite'){
        const next=new Set(creativeFavorites);
        if(next.has(item.key)) next.delete(item.key); else next.add(item.key);
        creativeSave(creativeLocal,next);
        if(filters.querySelector('[data-creative-favorites]').checked&&!next.has(item.key)){
          render(); filters.querySelector('[data-creative-search]').focus();
        }else{
          button.textContent=next.has(item.key)?'★':'☆';
          button.setAttribute('aria-pressed',String(next.has(item.key)));
        }
      }else if(action==='listen') await creativePlay(item);
      else if(picker){
        const apply=creativeCallback;
        if(!apply) return;
        button.disabled=true;
        try{ await apply(item); creativeDialog.close(); }
        finally{ button.disabled=false; }
      }else await creativeApplyBuiltin(item);
    }catch(error){ say(status,errTxt(error)); }
  });
  return {render,reset(types,filter=item=>!!item.asset){ kinds=types; accept=filter; limit=CREATIVE_PAGE_SIZE; creativeFilters(filters,kinds); render(); }};
}
function creativeStop(){
  creativeAudio.pause(); creativeAudio.removeAttribute('src'); creativeAudio.load();
  if(creativeAudioURL) URL.revokeObjectURL(creativeAudioURL);
  creativeAudioURL='';
}
async function creativePlay(item){
  creativeStop();
  const url=item.asset?assetGet(item.asset):URL.createObjectURL(toWav(synthBuf(item.id)));
  if(!url) throw new Error('El archivo de audio no está disponible.');
  if(!item.asset) creativeAudioURL=url;
  creativeAudio.src=url;
  try{ await creativeAudio.play(); }
  catch(error){ if(error.name!=='AbortError') throw error; }
}
creativeAudio.addEventListener('ended',creativeStop);
const creativeMain=creativeView($('creativeFilters'),$('creativeResults'),'creativeStatus');
const creativeSelection=creativeView($('creativePickerFilters'),$('creativePickerResults'),'creativePickerStatus',true);
function openCreativePicker(title,kinds,apply,accept){
  if(busy) return;
  creativeCallback=apply;
  say('creativePickerTitle',title);
  say('creativePickerStatus','');
  creativeSelection.reset(kinds,accept);
  creativeDialog.showModal();
}
creativeDialog.addEventListener('close',()=>{creativeCallback=null;creativeStop();});
async function creativeApplyBuiltin(item){
  if(busy) throw new Error('Espera a que termine la exportación.');
  const tab={transition:'stingers',material:'efectos'}[item.kind]||$('creativeEditor').value;
  const K=KIT[tab];
  if(item.kind==='animation'&&tab==='motion') throw new Error('Elige un editor con animación general. Motion Scene anima cada capa desde su inspector.');
  const background=item.kind==='background'?creativeBackgroundPatch(K,item):null;
  showQuickTool(tab);
  if(item.kind==='theme') K.applyTheme(item.id);
  else if(item.kind==='palette') K.setFields({brand:item.colors[1]||item.colors[0],brand2:item.colors[0]});
  else if(item.kind==='animation') K.setFields({aIn:item.id});
  else if(item.kind==='font'){ K.setFields({font:item.id}); await ensureFont([item.id]); }
  else if(background){ K.setFields(background); await K.loadAssets(); }
  else if(item.kind==='transition') K.setFields({forma:item.id});
  else if(item.kind==='material'){
    if(!['texto3d','logo3d'].includes(K.cfg().kind)) await K.openKind('texto3d');
    K.setFields({mat:item.id});
  }
  if(curTab===tab) replay();
}
creativeForm.elements.kind.innerHTML=projectOptions(CREATIVE_IMPORT.map(k=>[k,CREATIVE_KINDS[k]]),'image');
const creativeAccept=()=>{creativeForm.elements.file.accept=CREATIVE_ACCEPT[creativeForm.elements.kind.value]||'image/png,image/jpeg,image/webp';};
creativeForm.elements.kind.addEventListener('change',creativeAccept);
creativeAccept();
creativeForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const button=creativeForm.querySelector('button');
  button.disabled=true;
  say('creativeStatus','Leyendo el archivo…');
  try{
    const message=await creativeImportFile(creativeForm.elements.kind.value,creativeForm.elements.file.files[0]);
    creativeMain.render(); say('creativeStatus',message);
  }catch(error){ say('creativeStatus',errTxt(error)); }
  finally{ creativeForm.elements.file.value=''; button.disabled=false; }
});
TAB_READY.add('library');
TAB_HOOKS.library=()=>{
  creativeMain.reset(Object.keys(CREATIVE_KINDS));
  const host=$('creativeFilters').firstElementChild;
  host.insertAdjacentHTML('beforeend',`<label>Editor para aplicar<select id="creativeEditor">${projectOptions(Object.keys(KIT).map(tab=>[tab,TAB_INFO[tab][0]]),'carteles')}</select></label>`);
};
addTabLife('library',{onHide:creativeStop});
