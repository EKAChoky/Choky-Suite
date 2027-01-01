
// ---------- pestañas (barra lateral) ----------
const TAB_INFO = {
  quick:['Creación rápida','Abre tus herramientas y recursos habituales'],
  projects:["Mis proyectos","Organiza tus recursos, carpetas y perfiles de canal"],
  library:['Biblioteca creativa','Reutiliza tus recursos locales y los estilos de Choky Studio'],
  sub:['Suscripción','Animación de suscribirse / seguir con tu foto y nombre, lista para Premiere y OBS'],
  qr:['QR','Código QR animado para tus enlaces'], redes:['Redes','Tus redes sociales animadas'],
  alertas:['Alertas','Alertas en directo con Streamer.bot'], stream:['Stream','Elementos automáticos para el directo'],
  rotulos:['Rótulos','Rótulos e información para tus videos'], carteles:['Carteles','Llamadas de texto animadas para tus videos (consejo, capítulo, dato, noticia…), listas para Premiere'], comentarios:['Comentarios','Comentarios de YouTube, TikTok, Instagram y X para tus videos: PNG transparente, animados (MOV) y OBS'], intros:['Intros y escenas','Intros, transiciones y escenas del directo'], escenas:['Escenas','Creador de escenas: coloca lo que quieras donde quieras (OBS, MOV, PNG)'],
  ssn:['Social Stream Ninja','Personaliza el chat destacado y prepara su fuente de navegador para OBS'],
  calendario:['Calendario de festividades','Administra las fechas y temas de tus exportaciones para OBS'],
  motion:['Motion Scene Studio','Compón escenas informativas con texto, imágenes y cifras'],
  meme:['Meme Studio','Crea overlays breves con imágenes, texto y sonido'],
  charts:['Gráficos y estadísticas','Anima datos, comparativas y rankings para tus videos'],
  maps:['Mapas y rutas','Traza y anima recorridos en un mapa mundial sin conexión'],
  timeline:['Timeline Studio','Cuenta una historia con fechas, imágenes y líneas de tiempo animadas'],
  stingers:['Stingers','Transiciones a medida con formas (también tu PNG): stinger de OBS, Track Matte y clip para Premiere'],
  efectos:['Efectos','Efectos en un clic para Premiere: presets (.prfpset), efectos con transparencia, pack de transiciones y 3D de verdad'],
  finales:['Pantallas finales','Pantalla final de YouTube y despedidas'], contador:['Contador','Contadores animados de tiempo, distancia o números'],
  temas:['Temas','Tus propios temas: colores, borde, fuente, partículas (también tus PNG), brillo, fondo animado, sonidos y entrada'], packs:['Packs','Kits listos de un clic'], ajustes:['Ajustes','Tu perfil, carpeta de guardado, Streamer.bot y copia de seguridad']
};
const TAB_READY = new Set(['sub','alertas','ajustes']);      // pestañas con contenido (las demás llegan por etapas)
const TAB_PREVIEW = new Set(['sub','alertas','calendario']);    // pestañas que usan la vista previa
const TAB_LISTA = new Set(['sub']);
const TAB_HOOKS = {}, TAB_LIFE = Object.create(null);
let curTab = 'sub', shownTab = null;
function addTabLife(id, life){ (TAB_LIFE[id] ||= []).push(life); }
function runTabLife(id, hook){
  for (const life of TAB_LIFE[id] || []){
    try{ life[hook]?.(); }
    catch(e){ console.warn(`Pestaña ${id} (${hook}):`, e); }
  }
}
const exportPanelIds={sub:'subExportPanel',alertas:'alertExportPanel',escenas:'sceneExportPanel'};
const activeExportPanel=()=>$(exportPanelIds[curTab]||curTab+'_exportPanel');
function revealEditorPanel(panel){
  if(!panel) return;
  if(panel.tagName==='DETAILS') panel.open=true;
  (panel.querySelector(':scope > summary')||panel).focus({preventScroll:true});
  panel.scrollIntoView({block:'start',inline:'nearest'});
}
$('editorExport').addEventListener('click',()=>revealEditorPanel(activeExportPanel()));
$('editorLists').addEventListener('click',()=>revealEditorPanel($('shared')));

function showTab(id){
  if (!Object.hasOwn(TAB_INFO,id)) id='sub';
  const changed = shownTab !== id;
  if (changed) {
    if (shownTab !== null) runTabLife(shownTab, 'onHide');
    if (shownTab !== null || !tabUsesAudio(id)) suspendTabAudio();
    if (TAB_PREVIEW.has(shownTab)) hidePreview(shownTab);
  }
  curTab=id; shownTab=id;
  if(id==="sub") projectLoadSub();
  if(KIT[id]) KIT[id].useProject();
  document.querySelectorAll('#side .tab').forEach(b=>{ if(b.dataset.tab===id) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
  document.querySelectorAll('.page').forEach(p=>{ p.hidden = p.dataset.page!==id; });
  $('monitor').hidden = !TAB_PREVIEW.has(id);
  const hasLists=TAB_LISTA.has(id), panel=activeExportPanel();
  $('shared').hidden=$('editorLists').hidden=!hasLists;
  $('editorActions').hidden=!hasLists&&!panel;
  $('editorExport').hidden=!panel;
  if(panel) $('editorExport').setAttribute('aria-controls',panel.id);
  else $('editorExport').removeAttribute('aria-controls');
  if(changed) $('shared').open=false;
  say('tabTitle', TAB_INFO[id][0]); say('tabSub', TAB_INFO[id][1]); document.body.dataset.tab=id;
  try{ localStorage.setItem('chokyTab', id); }catch(e){}
  if (TAB_HOOKS[id]) TAB_HOOKS[id]();
  $('projectSwitcher').hidden=id!=='quick'&&!listProjects().some(p=>!p.archived);
  if(changed) rememberQuickTool(id);
  syncPreviewAudio();
  if (changed) {
    if (TAB_PREVIEW.has(id)) showPreview(id);
    if (tabUsesAudio(id)) resumeTabAudio();
    runTabLife(id, 'onShow');
  }
}
document.addEventListener('click',e=>{ if(e.target.closest('.calendar-help')) $('side').querySelector('[data-tab=calendario]').click(); });
TAB_HOOKS.sub = ()=>refresh();
$('side').addEventListener('click',e=>{ const b=e.target.closest('.tab'); if(b){ showTab(b.dataset.tab); unlockTabAudio(); scrollTo({top:0}); const sa=document.getElementById('setArea'); if(sa) sa.scrollTop=0; } });

// Ajustes: carpeta y copia de seguridad (usan las mismas funciones que Suscripción)
$('setDirChange').addEventListener('click',()=>$('dirChange').click());
$('setDirOpen').addEventListener('click',()=>$('dirOpen').click());
$('setBkExport').addEventListener('click',()=>$('bkExport').click());
$('setBkImport').addEventListener('click',()=>$('bkImport').click());
const mirror=(from,to)=>{ const f=$(from), t=$(to); const upd=()=>{ t.textContent=f.textContent||t.textContent; }; new MutationObserver(upd).observe(f,{childList:true,characterData:true,subtree:true}); upd(); };
mirror('dirShow','setDirShow'); mirror('pStatus','setStatus');
if(!NEU){ $('setDirChange').hidden=$('setDirOpen').hidden=true; $('setDirShow').textContent='Carpeta de Descargas del navegador'; }

{ const c=$('setSaveAs'); if(c){ c.checked=saveAsOn(); c.addEventListener('change',()=>{ try{ localStorage.setItem('chokySaveAs',c.checked?'1':'0'); }catch(e){} }); if(!NEU) c.closest('.checks').hidden=true; } }
