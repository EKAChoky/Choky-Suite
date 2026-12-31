const quickPage=document.querySelector('[data-page="quick"]');
const QUICK_KEY='chokyQuick', QUICK_PAGE_SIZE=20;
const quickStored=projectRead(QUICK_KEY,{});
const quickVisits={...quickStored.visits};
let quickFavorites=new Set(Array.isArray(quickStored.favorites)?quickStored.favorites:[]);
let quickRecent=Array.isArray(quickStored.recent)?quickStored.recent.slice(0,8):[];
let quickLimit=QUICK_PAGE_SIZE, quickItems=new Map();
const quickTools=Object.keys(TAB_INFO).filter(tab=>!['quick','projects','library','ajustes'].includes(tab));
const quickKey=(type,...path)=>JSON.stringify([type,...path]);
const quickNormalize=value=>String(value||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase();
function saveQuick(favorites,recent){
  localStorage.setItem(QUICK_KEY,JSON.stringify({favorites:[...favorites],recent,visits:quickVisits}));
  quickFavorites=favorites; quickRecent=recent;
}
function rememberQuickTool(tab){
  if(!quickTools.includes(tab)||quickRecent[0]===tab) return;
  quickVisits[tab]=(Number(quickVisits[tab])||0)+1;
  try{ saveQuick(quickFavorites,[tab,...quickRecent.filter(t=>t!==tab)].slice(0,8)); }catch(e){}
}
function quickCatalog(){
  const entries=[];
  for(const tab of quickTools){
    if(!TAB_READY.has(tab)) continue;
    const [label,hint]=TAB_INFO[tab], K=KIT[tab];
    entries.push({key:quickKey('tool',tab),type:'tool',tab,label,hint,detail:'Herramienta'});
    if(K&&K.o.kinds.length>1){
      for(const kind of K.o.kinds){
        const E=ELEMENTS[kind];
        entries.push({key:quickKey('variant',tab,kind),type:'variant',tab,kind,label:E.label,hint:E.hint,detail:label});
      }
    }
    for(const [name,p] of Object.entries(tab==='sub'?presets():K?.presets()||{})){
      if(K&&!K.o.kinds.includes(p?.kind)) continue;
      entries.push({key:quickKey('preset',tab,name),type:'preset',tab,label:name,detail:`Preset · ${label}`,hint:ELEMENTS[p?.kind]?.label});
    }
  }
  for(const [theme,T] of Object.entries(THEMES)){
    entries.push({key:quickKey('theme',theme),type:'theme',theme,label:T.label||theme,detail:'Tema'});
  }
  const resources=listProjects().flatMap(p=>p.resources.map(resource=>{
    const {tool,id,name,date,snapshot}=resource;
    return {key:quickKey('resource',p.id,id),type:'resource',label:name,resource,project:p.id,date,
      detail:[TAB_INFO[tool]?.[0],p.name,p.archived?'Archivado':'',resource.settings?.format?.toUpperCase()].filter(Boolean).join(' · '),
      hint:ELEMENTS[snapshot?.cfg?.kind]?.label};
  })).sort((a,b)=>b.date.localeCompare(a.date));
  return [...entries,...resources].map(entry=>({
    ...entry,search:quickNormalize([entry.label,entry.detail,entry.hint].join(' '))
  }));
}
function quickRows(entries,empty){
  return entries.map(entry=>{
    const {key,label,detail,resource,type}=entry, favorite=quickFavorites.has(key), id=esc(key);
    const action=(name,caption,attrs='')=>`<button data-quick-action="${name}" ${attrs}>${caption}</button>`;
    let buttons=action('open',type==='theme'?'Aplicar':resource?'Abrir edición':'Abrir',`aria-label="${esc((type==='theme'?'Aplicar ': 'Abrir ')+label)}"`);
    if(resource){
      const editable=editableProjectResource(resource), active=activeProject();
      if(!editable) buttons='';
      if(editable&&active) buttons+=action('copy','Duplicar',`title="Crear una copia editable en el proyecto activo"`);
      if(editable&&active&&NEU&&(KIT[resource.tool]||resource.tool==='sub')) buttons+=action('export','Abrir y exportar',`title="Carga la edición y exporta video con los ajustes del proyecto activo"`);
      if(NEU&&resource.files.length) buttons+=action('file','Abrir archivo');
    }else{
      buttons+=action('favorite',favorite?'★':'☆',`aria-pressed="${favorite}" aria-label="${esc('Favorito: '+label)}" title="${favorite?'Quitar de favoritos':'Añadir a favoritos'}"`);
    }
    return `<article class="quick-row" data-quick-key="${id}"><div><strong>${esc(label)}</strong><small>${esc(detail)}</small></div><div class="btnrow">${buttons}</div></article>`;
  }).join('')||`<p class="hint">${empty}</p>`;
}
function renderQuickResults(){
  const category=$('quickCategory').value, search=quickNormalize($('quickSearch').value).trim(), words=search.split(/\s+/);
  const results=[...quickItems.values()].filter(entry=>(!category||entry.type===category)&&
    words.every(word=>entry.search.includes(word)));
  $('quickHome').hidden=Boolean(search||category);
  $('quickResultCount').hidden=!$('quickHome').hidden;
  if($('quickHome').hidden){
    $('quickBrowse').open=true;
    const count=results.length;
    say('quickResultCount',count===1?'1 resultado':`${count} resultados`);
  }
  // El selector debe estar disponible también para los temas fijados arriba.
  $('quickThemeTarget').hidden=!results.slice(0,quickLimit).some(e=>e.type==='theme')&&
    ($('quickHome').hidden||![...quickFavorites].some(key=>quickItems.get(key)?.type==='theme'));
  $('quickResults').innerHTML=quickRows(results.slice(0,quickLimit),'No hay coincidencias.');
  $('quickMore').hidden=results.length<=quickLimit;
}
function renderQuick(){
  $('quickDownloads').hidden=!exportShelfOn;
  const p=activeProject(), channel=projects.channels[p?.channel];
  say('quickProject',p?.name||'Sin proyecto');
  say('quickChannel',channel?.name||'Sin perfil de canal');
  $('quickWelcome').hidden=!!(quickRecent.length||quickFavorites.size);
  const frequent=quickTools.filter(tab=>TAB_READY.has(tab)).sort((a,b)=>(quickVisits[b]||0)-(quickVisits[a]||0));
  $('quickFrequent').innerHTML=frequent.slice(0,5).map(tab=>'<button data-frequent="'+esc(tab)+'" title="'+esc(TAB_INFO[tab][1])+'">'+esc(TAB_INFO[tab][0])+'</button>').join('');
  $('quickFrequent').onclick=e=>{ const tab=e.target.closest('[data-frequent]')?.dataset.frequent; if(tab) showQuickTool(tab); };
  quickItems=new Map(quickCatalog().map(entry=>[entry.key,entry]));
  const editor=$('quickThemeEditor');
  editor.innerHTML=projectOptions(Object.keys(KIT).map(tab=>[tab,TAB_INFO[tab][0]]),editor.value||'carteles');
  $('quickFavorites').innerHTML=quickRows([...quickFavorites].map(key=>quickItems.get(key)).filter(Boolean),'Marca con ☆ los accesos que quieras tener a mano.');
  $('quickRecent').innerHTML=quickRows(quickRecent.map(tab=>quickItems.get(quickKey('tool',tab))).filter(Boolean),'Las herramientas que abras aparecerán aquí.');
  $('quickResources').innerHTML=quickRows([...quickItems.values()].filter(e=>e.type==='resource'&&e.project===p?.id&&editableProjectResource(e.resource)).slice(0,6),
    p?'Los recursos que guardes en el proyecto aparecerán aquí.':'Elige un proyecto para ver sus recursos recientes.');
  renderQuickResults();
}
function showQuickTool(tab){
  showTab(tab);
  unlockTabAudio();
  scrollTo({top:0});
  $('setArea').scrollTop=0;
}
$('quickProjects').addEventListener('click',()=>showQuickTool('projects'));
$('quickDownloads').addEventListener('click',()=>$('exportResultsOpen').click());
function filterQuick(){ quickLimit=QUICK_PAGE_SIZE; renderQuickResults(); }
$('quickSearch').addEventListener('input',filterQuick);
$('quickCategory').addEventListener('change',filterQuick);
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='k'||
    busy||!$('modal').hidden||document.querySelector('dialog[open]')) return;
  e.preventDefault();
  if(curTab!=='quick') showQuickTool('quick');
  $('quickSearch').focus();
  $('quickSearch').select();
});
$('quickMore').addEventListener('click',()=>{
  const next=quickLimit;
  quickLimit+=QUICK_PAGE_SIZE;
  renderQuickResults();
  $('quickResults').children[next]?.querySelector('button')?.focus();
});
quickPage.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-quick-action]');
  if(!button) return;
  const row=button.closest('[data-quick-key]');
  const entry=quickItems.get(row.dataset.quickKey), action=button.dataset.quickAction;
  if(!entry) return;
  say('quickStatus','');
  try{
    if(action==='favorite'){
      const favorites=new Set(quickFavorites);
      if(favorites.has(entry.key)) favorites.delete(entry.key);
      else favorites.add(entry.key);
      const parent=row.parentElement;
      saveQuick(favorites,quickRecent);
      renderQuick();
      const again=[...parent.children].find(item=>item.dataset.quickKey===entry.key);
      (again?.querySelector('[data-quick-action="favorite"]')||$('quickSearch')).focus();
      return;
    }
    if(busy) throw new Error('Espera a que termine la exportación.');
    if(action==='copy'){
      duplicateProjectResource(entry.resource);
      renderQuick();
      say('quickStatus','Copia editable añadida al proyecto activo.');
      $('quickResources').querySelector('button')?.focus();
    }else if(action==='file'){
      const file=entry.resource.files[0];
      if(!await exists(file)) throw new Error('El archivo ya no está disponible en su ruta guardada.');
      await Neutralino.os.open(file);
    }else if(entry.resource){
      await openProjectResource(entry.resource,action==='export');
    }else if(entry.type==='theme'){
      const tab=$('quickThemeEditor').value;
      showQuickTool(tab);
      KIT[tab].applyTheme(entry.theme);
    }else{
      const {tab,kind,label,type}=entry;
      showQuickTool(tab);
      if(type==='variant') await KIT[tab].openKind(kind);
      if(type==='preset'){
        if(tab==='sub') loadSnap(presets()[label]);
        else await KIT[tab].loadPreset(label);
      }
    }
  }catch(e){ say(curTab==='quick'?'quickStatus':curTab+'_st',errTxt(e)); }
});
TAB_READY.add('quick');
TAB_HOOKS.quick=renderQuick;
