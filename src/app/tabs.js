
// ---------- pestañas (barra lateral) ----------
const TAB_INFO = {
  sub:['Suscripción','Animación de suscribirse / seguir con tu foto y nombre, lista para Premiere y OBS'],
  qr:['QR','Código QR animado para tus enlaces'], redes:['Redes','Tus redes sociales animadas'],
  alertas:['Alertas','Alertas en directo con Streamer.bot'], stream:['Stream','Elementos automáticos para el directo'],
  rotulos:['Rótulos','Rótulos e información para tus videos'], intros:['Intros y escenas','Intros, transiciones y escenas del directo'],
  finales:['Pantallas finales','Pantalla final de YouTube y despedidas'], contador:['Contador','Contadores animados de tiempo, distancia o números'],
  packs:['Packs','Kits listos de un clic'], ajustes:['Ajustes','Tu perfil, carpeta de guardado, Streamer.bot y copia de seguridad']
};
const TAB_READY = new Set(['sub','ajustes']);      // pestañas con contenido (las demás llegan por etapas)
const TAB_PREVIEW = new Set(['sub']);              // pestañas que usan la vista previa y la Lista
let curTab = 'sub';
function showTab(id){ if(!TAB_INFO[id]) id='sub'; curTab=id;
  document.querySelectorAll('#side .tab').forEach(b=>{ if(b.dataset.tab===id) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
  document.querySelectorAll('.page').forEach(p=>{ p.hidden = p.dataset.page!==id; });
  $('monitor').hidden = !TAB_PREVIEW.has(id); $('shared').hidden = !TAB_PREVIEW.has(id);
  say('tabTitle', TAB_INFO[id][0]); say('tabSub', TAB_INFO[id][1]); document.body.dataset.tab=id;
  try{ localStorage.setItem('chokyTab', id); }catch(e){} }
$('side').addEventListener('click',e=>{ const b=e.target.closest('.tab'); if(b){ showTab(b.dataset.tab); scrollTo({top:0}); } });
try{ showTab(localStorage.getItem('chokyTab')||'sub'); }catch(e){ showTab('sub'); }

// Ajustes: carpeta y copia de seguridad (usan las mismas funciones que Suscripción)
$('setDirChange').addEventListener('click',()=>$('dirChange').click());
$('setDirOpen').addEventListener('click',()=>$('dirOpen').click());
$('setBkExport').addEventListener('click',()=>$('bkExport').click());
$('setBkImport').addEventListener('click',()=>$('bkImport').click());
const mirror=(from,to)=>{ const f=$(from), t=$(to); const upd=()=>{ t.textContent=f.textContent||t.textContent; }; new MutationObserver(upd).observe(f,{childList:true,characterData:true,subtree:true}); upd(); };
mirror('dirShow','setDirShow'); mirror('pStatus','setStatus');
if(!NEU){ $('setDirChange').hidden=$('setDirOpen').hidden=true; $('setDirShow').textContent='Carpeta de Descargas del navegador'; }
