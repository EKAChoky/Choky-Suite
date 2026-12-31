const PROJECT_KEY='chokyProjects';
const emptyProjects=()=>({version:1,active:'',projects:{},channels:{}});
let projects=emptyProjects(), projectIssue='', projectExport=null;
try{
  const stored=localStorage.getItem(PROJECT_KEY);
  if(stored){
    const value=JSON.parse(stored);
    if(value?.version!==1||!value.projects||!value.channels) throw new Error();
    projects=value;
  }
}catch(e){ projectIssue='El catálogo guardado no se pudo leer. Se conserva para recuperación.'; }
const activeProject=()=>projects.projects[projects.active]?.archived?null:projects.projects[projects.active]||null;
const projectDirectory=()=>activeProject()?.directory||'';
const projectId=()=>crypto.randomUUID();
function projectUpdate(change){
  if(projectIssue) throw new Error(projectIssue);
  const next=cloneJ(projects);
  change(next);
  localStorage.setItem(PROJECT_KEY,JSON.stringify(next));
  projects=next;
}
const projectDraftKey=(project,key)=>project?'chokyDraft/'+project.id+'/'+key:key;
const projectEditorKey=key=>projectDraftKey(activeProject(),key);
function projectRead(key,fallback){ try{ return JSON.parse(localStorage.getItem(key))??fallback; }catch(e){ return fallback; } }
function projectDefaults(project){
  const c=projects.channels[project.channel]||{};
  const exp={...c.export,...project.export};
  const style={};
  if(c.font) style.font=c.font;
  if(c.theme&&THEMES[c.theme]) style.tema=c.theme;
  if(c.animation) style.aIn=c.animation;
  if(c.animationOut) style.aOut=c.animationOut;
  if(c.primary) Object.assign(style,{brand:c.primary,accent:c.primary});
  if(c.secondary) style.brand2=c.secondary;
  if(c.name) style._prof={...profSnap(),channelId:c.id,name:c.name,colors:[c.secondary||'#6B3FA0',c.primary||'#7B5EF8'],nets:c.links||[],logo:c.logo,avatar:c.avatar};
  const aspect=exp.aspect;
  delete exp.aspect;
  if(exp.profile&&EXPORT_PROFILES[exp.profile]) setVideoProfile(exp,exp.profile);
  return {channel:c,style:{...style,...(aspect?{aspect}:{})},exp};
}
function projectSeedKit(K, tab, base, project){
  const {channel,style,exp}=projectDefaults(project);
  const preset=K.presets()[channel.presets?.[tab]];
  const kind=K.o.kinds.includes(preset?.kind)?preset.kind:base.kind;
  if(tab==='redes'&&channel.name){
    const links=(channel.links||[]).filter(n=>n.on!==false);
    style.net=links[0]?.type||'yt';
    style.seq=links.length?links.map(n=>({type:n.type,text:n.handle,on:true})):[{type:'yt',text:channel.name,on:true}];
  }
  if(tab==='rotulos'&&channel.name) style._channelName=channel.name;
  return {kind,defaults:style,cfgs:{[kind]:preset?.kind===kind?cloneJ(preset.cfg):{}},exp:{...base.exp,...exp}};
}
function channelSubDefaults(channel,plat){
  if(!channel?.name) return {};
  const net=channel.links?.find(n=>n.type===plat&&n.on!==false);
  return {name:channel.name,sub:net?.handle||channel.name};
}
let subProjectId=null;
function projectLoadSub(reset=false){
  const project=activeProject(), id=project?.id||'';
  if(!reset&&subProjectId===id) return;
  if(subProjectId===null&&!project){ subProjectId=id; return; }
  subProjectId=id;
  const defaults=project?projectDefaults(project):null;
  const preset=defaults&&presets()[defaults.channel.presets?.sub];
  const seed={...DEF,...platDefaults('yt'),...channelSubDefaults(defaults?.channel,'yt'),...defaults?.style,...defaults?.exp,...(preset?asSnap(preset).cfg:{})};
  cfg=reset?seed:{...seed,...projectRead(projectEditorKey('subBtnCfg'),{})};
  const avatar=preset?assetGet(asSnap(preset).photo):assetGet(defaults?.channel.avatar||defaults?.channel.logo);
  const stored=localStorage.getItem(projectEditorKey('subBtnPhoto'));
  setPhoto(reset?avatar:stored??avatar);
  if(reset) localStorage.setItem(projectEditorKey('subBtnPhoto'),avatar);
  for(const [key] of EVS){
    delete userBuf[key]; delete userURL[key]; delete userName[key];
    say('n_'+key,'');
    const sound=reset?null:projectRead(projectEditorKey('subBtnSnd_'+key),null);
    const preferred=preset&&asSnap(preset).snd?.[key];
    if(reset) localStorage.removeItem(projectEditorKey('subBtnSnd_'+key));
    if(sound) loadUser(key,sound.u,sound.n);
    else if(preferred&&assetGet(preferred.k)) loadUser(key,assetGet(preferred.k),preferred.n);
  }
  fill(); ensureFont();
}
function projectAssetRefs(used){
  for(const p of Object.values(projects.projects)){
    for(const r of p.resources||[]){
      if(r.snapshot) snapRefs(r.snapshot,used);
      if(r.scene) seSceneRefs(r.scene,used);
    }
    const prefix=projectDraftKey(p,'chokyTab_');
    for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
      const state=projectRead(key,{});
      Object.values(state.cfgs||{}).forEach(cfg=>snapRefs({cfg},used));
      if(state.defaults) snapRefs({cfg:state.defaults},used);
    }
  }
  for(const c of Object.values(projects.channels)){
    for(const k of [c.logo,c.avatar,...(c.links||[]).map(n=>n.icon)]) if(k) used.add(k);
  }
}
function projectExportStart(name,opt){
  projectExport=null;
  const p=activeProject();
  if(!p||opt.project===false||curTab==='ajustes') return;
  const tool=curTab, K=KIT[tool];
  let snap=null;
  try{
    snap=K?K.snapshot():tool==='sub'?snapshot():null;
    if(K&&snap) snap.cfg=kitResolve(snap.cfg);
    if(snap) delete snap.cfg._photo;
  }catch(e){ snap=null; }
  projectExport={id:p.id,tool,name,snapshot:snap,settings:cloneJ(K?K.state().exp:tool==='sub'?Object.fromEntries(['res','fps','aspect','fmt','bg','profile','cw','ch'].map(key=>[key,cfg[key]])):{}),
    scene:tool==='escenas'&&SC.S?JSON.parse(seJSON(SC.S)):null,files:[]};
}
async function projectExportFile(path,blob){
  const job=projectExport;
  if(!job||!path) return;
  job.files.push(path);
  if(job.files.length!==1||extOf(path)!=='png'||!(blob instanceof Blob)||blob.size>8*1024*1024) return;
  try{
    const head=new DataView(await blob.slice(0,24).arrayBuffer());
    if(head.getUint32(0)!==0x89504e47||head.getUint32(12)!==0x49484452) return;
    const width=head.getUint32(16),height=head.getUint32(20),scale=Math.min(1,96/width,64/height);
    job.dimensions={width,height};
    const image=await createImageBitmap(blob,{resizeWidth:Math.max(1,Math.round(width*scale)),resizeHeight:Math.max(1,Math.round(height*scale))});
    try{
      const canvas=document.createElement('canvas'); canvas.width=image.width; canvas.height=image.height;
      canvas.getContext('2d').drawImage(image,0,0);
      const preview=canvas.toDataURL('image/png');
      if(preview.length<12000) job.preview=preview;
    }finally{ image.close(); }
  }catch(e){}
}
function projectExportFinish(){
  const job=projectExport;
  projectExport=null;
  if(!job?.files.length) return '';
  const file=job.files[0], name=file.split(/[\\/]/).at(-1);
  const dimensions=/(\d+)x(\d+)(?:_(\d+)fps)?/i.exec(name);
  const settings={...job.settings,format:extOf(file)};
  if(dimensions) Object.assign(settings,{width:+dimensions[1],height:+dimensions[2],...(dimensions[3]?{fps:+dimensions[3]}:{})});
  Object.assign(settings,job.dimensions);
  try{
    projectUpdate(next=>{
      next.projects[job.id].resources.unshift({id:projectId(),name:job.files.length===1?name:job.name,tool:job.tool,
        snapshot:job.snapshot,scene:job.scene,settings,files:job.files,preview:job.preview,date:new Date().toISOString()});
    });
    return '';
  }catch(e){ return 'El archivo se guardó. El catálogo no pudo registrar el recurso.'; }
}
