const projectsPage=$('projectsPage');
const projectTypes={video:'Video',stream:'Streaming',creative:'Creativo'};
const projectRes=[['1280','720p'],['1920','1080p'],['2560','1440p'],['3840','4K']];
const projectOptions=(entries,selected)=>entries.map(([key,label])=>`<option value="${esc(key)}"${key===selected?' selected':''}>${esc(label)}</option>`).join('');
const projectProfiles=Object.entries(EXPORT_PROFILES).map(([key,p])=>[key,p.label]);
let projectEditing='', channelEditing='', projectFolder='', resourceFilter='', resourceLibrary=false;
const listProjects=()=>Object.values(projects.projects);
const listChannels=()=>Object.values(projects.channels);
const channelsOptions=id=>projectOptions([['','Sin perfil'],...listChannels().map(c=>[c.id,c.name])],id);
function projectVideoFields(data={},inherit=false){
  const opts=(values,key)=>projectOptions(inherit?[['','Heredar'],...values]:values,data[key]||'');
  return `<div class="project-fields">
    <label>Resolución<select name="res">${opts(projectRes,'res')}</select></label>
    <label>FPS<select name="fps">${opts(['24','30','60','120'].map(v=>[v,v]),'fps')}</select></label>
    <label>Proporción<select name="aspect">${opts(['16:9','9:16','1:1'].map(v=>[v,v]),'aspect')}</select></label>
    <label>Perfil de exportación<select name="profile">${opts(projectProfiles,'profile')}</select></label>
  </div>`;
}
const projectFormExport=data=>Object.fromEntries(['res','fps','aspect','profile'].filter(k=>data.get(k)).map(k=>[k,data.get(k)]));
function refreshProjectSwitcher(){
  const select=$('activeProject');
  select.innerHTML=projectOptions([['','Sin proyecto'],...listProjects().filter(p=>!p.archived).map(p=>[p.id,p.name])],activeProject()?.id||'');
  $('projectSwitcher').hidden=curTab!=='quick'&&!listProjects().some(p=>!p.archived);
  if(NEU) say('dirShow',projectDirectory()||saveDir);
}
function changeProject(id){
  if(busy) throw new Error('Espera a que termine la exportación.');
  projectUpdate(next=>{ next.active=id; });
  refreshProjectSwitcher();
  showTab(curTab);
}
function projectResourceList(){
  const root=$('projectResources');
  if(!root) return;
  const term=resourceFilter.toLocaleLowerCase().trim();
  const source=resourceLibrary?listProjects():[activeProject()].filter(Boolean);
  const results=source.flatMap(p=>p.resources.map(r=>({...r,project:p.name})))
    .filter(r=>[r.name,TAB_INFO[r.tool]?.[0],r.project].join(' ').toLocaleLowerCase().includes(term))
    .sort((a,b)=>b.date.localeCompare(a.date));
  root.innerHTML=results.map(r=>`<article class="project-resource">
    ${/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(r.preview||'')?`<img class="project-brand" src="${r.preview}" alt="">`:''}
    <div><strong title="${esc(r.name)}">${esc(r.name)}</strong><p class="hint">${esc([TAB_INFO[r.tool]?.[0],resourceLibrary?r.project:'',r.settings?.format?.toUpperCase(),r.settings?.width&&r.settings?.height?`${r.settings.width} × ${r.settings.height}`:'',['mov','mp4','webm'].includes(r.settings?.format)&&r.settings.fps?`${r.settings.fps} FPS`:'',new Date(r.date).toLocaleDateString()].filter(Boolean).join(' · '))}</p></div>
    <div class="btnrow">${r.snapshot||r.scene?`<button data-edit-resource="${r.id}">Abrir edición</button><button data-copy-resource="${r.id}" ${activeProject()?'':'disabled'}>Duplicar</button>`:''}
    ${NEU&&r.files.length?`<button data-file-resource="${r.id}">Abrir archivo</button><button data-folder-resource="${r.id}">Carpeta${r.files.length>1?` · ${r.files.length}`:''}</button>`:''}</div>
  </article>`).join('')||'<p class="hint">No hay recursos para mostrar.</p>';
}
function renderProjects(){
  refreshProjectSwitcher();
  const p=projects.projects[projectEditing]||null, c=projects.channels[channelEditing]||null, active=activeProject();
  projectFolder=p?.directory||'';
  projectsPage.innerHTML=`<div class="grid project-grid">
  <fieldset><legend>Proyectos · un video por proyecto</legend><div class="btnrow"><button class="go" id="newProject">Nuevo proyecto</button>${active?'<button id="exitProject">Trabajar sin proyecto</button>':''}</div>
    <div class="project-list">${listProjects().filter(row=>!row.archived).map(row=>`<div class="project-row"><button data-open-project="${row.id}" aria-pressed="${row.id===active?.id}">${esc(row.name)}</button><small>${esc(projects.channels[row.channel]?.name||'Sin perfil')} · ${projectTypes[row.type]||'Creativo'}</small><button data-edit-project="${row.id}">Gestionar</button></div>`).join('')||'<p class="hint">Crea un proyecto para reunir sus recursos.</p>'}</div>
    ${listProjects().some(row=>row.archived)?`<details><summary>Archivados</summary>${listProjects().filter(row=>row.archived).map(row=>`<div class="project-row"><span>${esc(row.name)}</span><button data-restore-project="${row.id}">Restaurar</button></div>`).join('')}</details>`:''}
    <form id="projectForm" ${projectEditing?'':'hidden'}>
      <label>Nombre<input name="name" required maxlength="100" value="${esc(p?.name||'')}"></label>
      <div class="row"><label>Tipo<select name="type">${projectOptions(Object.entries(projectTypes),p?.type||'video')}</select></label>
      <label>Canal<select name="channel">${channelsOptions(p?p.channel:channelEditing)}</select></label></div>
      <div class="project-path"><span id="projectFolderValue" title="${esc(projectFolder)}">${esc(projectFolder||'Carpeta habitual de exportación')}</span>${NEU?'<button type="button" id="chooseProjectFolder">Elegir carpeta</button>':''}</div>
      ${projectVideoFields(p?.export,true)}
      <div class="btnrow"><button class="go" id="saveProject">Guardar proyecto</button><button type="button" id="closeProjectEdit">Cerrar</button>
      ${p?`<button type="button" data-duplicate-project="${p.id}">Duplicar</button><button type="button" data-archive-project="${p.id}">Archivar</button>`:''}</div>
    </form>
  </fieldset>
  <fieldset><legend>Recursos</legend>
    <label>Buscar<input type="search" id="findResource" value="${esc(resourceFilter)}"></label>
    <div class="checks"><label><input id="allProjectsResources" type="checkbox" ${resourceLibrary?'checked':''}>Incluir otros proyectos</label></div>
    ${active?'<label>Empezar un recurso<select id="newProjectResource">'+projectOptions([['','Elegir herramienta'],...['sub',...Object.keys(KIT)].map(t=>[t,TAB_INFO[t][0]])])+'</select></label>':''}
    <div id="projectResources"></div>
  </fieldset>
  <fieldset class="wide"><legend>Perfiles de canal</legend>
    <div class="row"><label>Canal<select id="channelChoice">${channelsOptions(channelEditing)}</select></label><div class="btnrow"><button id="newChannel">Nuevo perfil</button></div></div>
    <p class="hint">Una marca para varios videos. Por ejemplo, Choky Vlogs → Video 01, Video 02. Los recursos nuevos heredan tema, fuente, logo, redes y animaciones compatibles. Los guardados conservan su diseño.</p>
    <form id="channelForm" ${channelEditing?'':'hidden'}>
      <div class="project-fields"><label>Nombre<input name="name" required maxlength="100" value="${esc(c?.name||'')}"></label>
      <label>Tipografía<select name="font">${projectOptions([['','Del editor'],...KIT_FONTS.map(v=>[v,v])],c?.font)}</select></label>
      <label>Color principal<input name="primary" type="color" value="${esc(c?.primary||'#7B5EF8')}"></label>
      <label>Color secundario<input name="secondary" type="color" value="${esc(c?.secondary||'#6B3FA0')}"></label>
      <label>Tema<select name="theme">${projectOptions([['','Del editor'],...Object.entries(THEMES).map(([k,v])=>[k,v.label||k])],c?.theme)}</select></label>
      <label>Entrada<select name="animation">${projectOptions([['','Del editor'],...ANIM_IN],c?.animation)}</select></label>
      <label>Salida<select name="animationOut">${projectOptions([['','Del editor'],...ANIM_IN],c?.animationOut)}</select></label></div>
      <div class="row"><label>Logo<input type="file" name="logo" accept="image/png,image/jpeg,image/webp"></label>
      <label>Avatar<input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"></label></div>
      ${['logo','avatar'].map(k=>c?.[k]&&assetGet(c[k])?`<img class="project-brand" src="${esc(assetGet(c[k]))}" alt="${k==='logo'?'Logo guardado':'Avatar guardado'}">`:'').join('')}
      <label>Redes del canal · una URL por línea<textarea name="links" placeholder="https://youtube.com/@MiCanal" rows="2">${esc((c?.links||[]).map(n=>n.url).join('\n'))}</textarea></label>
      ${projectVideoFields(c?.export,true)}
      <details><summary>Presets preferidos</summary><div class="project-fields">${['sub',...Object.keys(KIT)].map(tab=>{
        const names=Object.keys(tab==='sub'?presets():KIT[tab].presets());
        return names.length?`<label>${esc(TAB_INFO[tab][0])}<select name="preset:${tab}">${projectOptions([['','Del editor'],...names.map(n=>[n,n])],c?.presets?.[tab])}</select></label>`:'';
      }).join('')}</div></details>
      <button class="go">Guardar perfil</button>
    </form>
  </fieldset></div>`;
  projectResourceList();
}
function findProjectResource(id){
  for(const p of listProjects()){
    const r=p.resources.find(item=>item.id===id);
    if(r) return r;
  }
}
const editableProjectResource=r=>Boolean(r&&(r.tool==='escenas'?r.scene:r.tool==='sub'?r.snapshot:KIT[r.tool]?.o.kinds.includes(r.snapshot?.cfg?.kind)));
function duplicateProjectResource(r){
  const p=activeProject();
  if(!p||!editableProjectResource(r)) return;
  projectUpdate(next=>next.projects[p.id].resources.unshift({...cloneJ(r),id:projectId(),name:r.name+' (copia editable)',files:[],date:new Date().toISOString()}));
}
async function openProjectResource(r, quickExport=false){
  if(busy) throw new Error('Espera a que termine la exportación.');
  if(!editableProjectResource(r)) throw new Error('Este recurso no tiene una edición guardada compatible.');
  const defaults=quickExport&&activeProject()?projectDefaults(activeProject()):null;
  const applyVideoDefaults=settings=>{
    const merged={...settings,...defaults?.exp};
    if(defaults?.exp.profile==='standard'&&merged.bg==='alpha') setVideoProfile(merged,'standard');
    return merged;
  };
  const K=KIT[r.tool];
  if(K&&r.snapshot){
    showTab(r.tool);
    const c=cloneJ(r.snapshot.cfg), st=cloneJ(K.state());
    if(ELEMENTS[c.kind].usesPhoto?.(c)&&Object.hasOwn(r.snapshot,'photo')) c.img_projectPhoto=r.snapshot.photo||'';
    const settings=r.settings||{};
    const exp=Object.fromEntries(Object.keys(KIT_EXP).concat('profile','crop').filter(key=>settings[key]!==undefined).map(key=>[key,settings[key]]));
    if(defaults?.style.aspect) c.aspect=defaults.style.aspect;
    K.setState({...st,kind:c.kind,cfgs:{...st.cfgs,[c.kind]:c},exp:applyVideoDefaults({...st.exp,...exp})});
    if(defaults) K.exportVideo(false,true);
    else { await K.loadAssets(); if(curTab===r.tool) replay(); }
  }else if(r.tool==='sub'&&r.snapshot){
    showTab('sub');
    const sn=r.snapshot;
    loadSnap(defaults?{...sn,cfg:applyVideoDefaults({...asSnap(sn).cfg,...(defaults.style.aspect?{aspect:defaults.style.aspect}:{})})}:sn);
    if(defaults) exportSubVideo(true);
  }else if(r.scene){
    const S=cloneJ(r.scene);
    S.id=seUid('S');
    scStore.scenes[S.id]=S;
    showTab('escenas'); seOpen(S.id);
  }
}
function onProjectsAction(work){
  return async event=>{ try{ await work(event); }catch(e){ say('projectsStatus',errTxt(e)); } };
}
$('activeProject').addEventListener('change',onProjectsAction(e=>{
  try{ changeProject(e.target.value); } finally{ refreshProjectSwitcher(); }
}));
projectsPage.addEventListener('input',e=>{ if(e.target.id==='findResource'){ resourceFilter=e.target.value; projectResourceList(); } });
projectsPage.addEventListener('change',onProjectsAction(e=>{
  if(e.target.id==='allProjectsResources'){ resourceLibrary=e.target.checked; projectResourceList(); }
  if(e.target.id==='channelChoice'){ channelEditing=e.target.value; renderProjects(); }
  if(e.target.id==='newProjectResource'&&e.target.value){
    if(busy) throw new Error('Espera a que termine la exportación.');
    const tab=e.target.value;
    showTab(tab);
    if(tab==='sub') projectLoadSub(true);
    else KIT[tab].useProject(true);
    replay();
  }
}));
projectsPage.addEventListener('click',onProjectsAction(async e=>{
  const b=e.target.closest('button');
  if(!b) return;
  if(b.id==='newProject'){ projectEditing='new'; renderProjects(); $('projectForm').elements.name.focus(); }
  if(b.id==='closeProjectEdit'){ projectEditing=''; renderProjects(); }
  if(b.id==='newChannel'){ channelEditing='new'; renderProjects(); $('channelForm').elements.name.focus(); }
  if(b.id==='chooseProjectFolder'){
    const directory=await Neutralino.os.showFolderDialog('Elegir carpeta permanente',{defaultPath:projectFolder||await getDir()});
    if(directory){ projectFolder=fix(directory); say('projectFolderValue',projectFolder); $('projectFolderValue').title=projectFolder; }
  }
  const d=b.dataset;
  if(d.openProject||b.id==='exitProject') changeProject(d.openProject||'');
  if(d.editProject){ projectEditing=d.editProject; renderProjects(); }
  if(d.archiveProject||d.restoreProject||d.duplicateProject){
    if(busy) throw new Error('Espera a que termine la exportación.');
    projectUpdate(next=>{
      const id=d.archiveProject||d.restoreProject||d.duplicateProject, p=next.projects[id];
      if(d.duplicateProject){
        const copy=projectId();
        next.projects[copy]={...cloneJ(p),id:copy,name:p.name+' (copia)',archived:false,
          resources:p.resources.map(r=>({...cloneJ(r),id:projectId()}))};
      }else{
        p.archived=Boolean(d.archiveProject);
        if(p.archived&&next.active===id) next.active='';
      }
    });
    projectEditing=''; renderProjects();
  }
  const r=findProjectResource(d.editResource||d.copyResource||d.fileResource||d.folderResource);
  if(!r) return;
  if(d.editResource) await openProjectResource(r);
  if(d.copyResource&&activeProject()){
    duplicateProjectResource(r);
    projectResourceList();
  }
  if(d.fileResource||d.folderResource){
    const path=d.fileResource?r.files[0]:dirOf(r.files[0]);
    if(!await exists(path)) throw new Error('La ruta guardada ya no está disponible. Puedes reabrir la edición y exportar otra versión.');
    await Neutralino.os.open(path);
  }
}));
projectsPage.addEventListener('submit',onProjectsAction(async e=>{
  e.preventDefault();
  if(busy) throw new Error('Espera a que termine la exportación.');
  const data=new FormData(e.target), name=data.get('name').trim();
  if(!name) throw new Error('Escribe un nombre.');
  if(e.target.id==='projectForm'){
    const id=projectEditing==='new'?projectId():projectEditing;
    projectUpdate(next=>{
      next.projects[id]={resources:[],archived:false,...next.projects[id],id,name,type:data.get('type'),channel:data.get('channel'),directory:projectFolder,export:projectFormExport(data)};
      if(projectEditing==='new') next.active=id;
    });
    projectEditing=''; renderProjects();
  }else{
    const id=channelEditing==='new'?projectId():channelEditing;
    const channel={...projects.channels[id],id,name,export:projectFormExport(data)};
    for(const key of ['font','theme','animation','animationOut','primary','secondary']) channel[key]=data.get(key);
    channel.presets=Object.fromEntries([...data].filter(([key,value])=>key.startsWith('preset:')&&value).map(([key,value])=>[key.slice(7),value]));
    channel.links=data.get('links').split(/\r?\n/).map(v=>v.trim()).filter(Boolean).map(value=>{
      const url=new URL(value);
      if(!['http:','https:'].includes(url.protocol)) throw new Error('Usa enlaces HTTP o HTTPS.');
      const types={youtube:'yt',twitch:'tw',instagram:'ig',tiktok:'tt',twitter:'x',x:'x',kick:'kick',discord:'discord',linktr:'linktree'};
      const domain=url.hostname.replace(/^www\./,'').split('.')[0], type=types[domain]||'web';
      const saved=channel.links?.find(link=>link.url===url.href);
      const path=url.pathname.split('/').filter(Boolean);
      return saved||{type,url:url.href,handle:(['channel','user','c'].includes(path[0])&&path[1])||path[0]||url.hostname,on:true};
    });
    for(const key of ['logo','avatar']){
      const file=data.get(key);
      if(file.size){
        if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>12e6) throw new Error('Usa un PNG, JPEG o WebP de hasta 12 MB.');
        channel[key]=(await imgFileAsset(file,1024)).k;
      }
    }
    projectUpdate(next=>{next.channels[id]=channel;});
    channelEditing=id; renderProjects();
  }
  say('projectsStatus','Guardado.');
}));
TAB_READY.add('projects');
TAB_HOOKS.projects=renderProjects;
refreshProjectSwitcher();
