
// ---------- MI PERFIL (Ajustes) ----------
const PFKEY='chokyProfile';
const cloneJ = o=>JSON.parse(JSON.stringify(o));
let profile = cloneJ(PROFILE_DEFAULT);
try{ const s=JSON.parse(localStorage.getItem(PFKEY)||'null'); if(s&&typeof s==='object') profile=Object.assign(cloneJ(PROFILE_DEFAULT),s); }catch(e){}
if(!Array.isArray(profile.nets)) profile.nets=cloneJ(PROFILE_DEFAULT.nets);
const netIconImgs = {};   // clave del archivo → imagen del icono propio
function saveProfile(){ try{ localStorage.setItem(PFKEY,JSON.stringify(profile)); }catch(e){ say('pfStatus','No se pudo guardar el perfil: '+e.message); } }
function profileRefs(set){ if(profile.mascot) set.add(profile.mascot); (profile.nets||[]).forEach(n=>n.icon&&set.add(n.icon)); }
// imágenes del perfil (mascota e iconos propios) → listas para dibujar
async function loadProfileImages(){
  await mascotApply();
  for(const n of profile.nets) if(n.icon && !netIconImgs[n.icon]) netIconImgs[n.icon]=await loadImg(assetGet(n.icon));
  drawPfMascot(); renderNets(); }
const profileTimers=lifeTimers('ajustes'), pfT0=profileTimers.now();
function drawPfMascot(){ const c=$('pfMascot'), x=c.getContext('2d'); x.clearRect(0,0,c.width,c.height); drawMascot(x,c.width/2,c.height-8,190,(profileTimers.now()-pfT0)/1000,'peek');
  const s=mascotSrc(), sel=$('pfMascotSrc'); if(sel){ const o=MASCOT_SRCS().map(([v,l])=>`<option value="${v}" ${v===s?'selected':''}>${esc(l)}</option>`).join(''); if(sel.dataset.o!==o){ sel.innerHTML=o; sel.dataset.o=o; } }
  $('pfMascotReset').hidden=!profile.mascot;
  $('pfMascotInfo').textContent = {perrita:'Tu perrita: respira y saluda con la pata (en Saludo, alertas, intros y todas las pestañas que usan la mascota).',perrita_foto:'Tu perrita, foto original sin animar.',
    dibujada:'Mascota dibujada en código (orejas, parpadeo y lengua animados).',propia:'Usando tu imagen subida. Se ve en las alertas y en todas las pestañas que usan la mascota.'}[s]; }
$('pfMascotSrc').addEventListener('change',async e=>{ profile.mascotSrc=e.target.value; saveProfile(); await mascotApply(); drawPfMascot(); say('pfStatus','Mascota cambiada en todas las pestañas.'); });
addTabLife('ajustes', lifeInterval(drawPfMascot,80));

function fillProfile(){ $('pfName').value=profile.name||''; $('pfC1').value=profile.colors[0]||'#6B3FA0'; $('pfC2').value=profile.colors[1]||'#7B5EF8'; renderNets(); drawPfMascot(); }
$('pfName').addEventListener('input',()=>{ profile.name=$('pfName').value; saveProfile(); });
$('pfC1').addEventListener('input',()=>{ profile.colors[0]=$('pfC1').value; saveProfile(); });
$('pfC2').addEventListener('input',()=>{ profile.colors[1]=$('pfC2').value; saveProfile(); });
// foto: es la misma que la de Suscripción
$('pfPhoto').addEventListener('click',()=>$('foto').click());
const syncPfPhoto=()=>{ const th=$('thumb'); $('pfThumb').src=th.src||''; $('pfThumb').hidden=th.hidden; $('pfPh').hidden=!th.hidden; };
new MutationObserver(syncPfPhoto).observe($('thumb'),{attributes:true}); syncPfPhoto();

// imagen subida → PNG reducido (conserva la transparencia)
const readImage = f=>new Promise((res,rej)=>{ const r=new FileReader(); r.onerror=()=>rej(new Error('no se pudo leer el archivo'));
  r.onload=()=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=()=>rej(new Error('ese archivo no es una imagen válida')); im.src=r.result; }; r.readAsDataURL(f); });
// v4.7: quita los márgenes transparentes (la mascota sale del tamaño correcto en todas partes)
function trimAlpha(im){ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const x=c.getContext('2d'); x.drawImage(im,0,0); const d=x.getImageData(0,0,c.width,c.height).data;
  let x0=1e9,y0=1e9,x1=-1,y1=-1; for(let y=0;y<c.height;y++) for(let xx=0;xx<c.width;xx++) if(d[(y*c.width+xx)*4+3]>2){ if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(y<y0)y0=y; if(y>y1)y1=y; }
  if(x1<0||(x0===0&&y0===0&&x1===c.width-1&&y1===c.height-1)) return im; const o=document.createElement('canvas'); o.width=x1-x0+1; o.height=y1-y0+1; o.getContext('2d').drawImage(im,-x0,-y0); return o; }
function shrinkPNG(im,max){ const s=Math.min(1,max/Math.max(im.width,im.height)), c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(im.width*s)); c.height=Math.max(1,Math.round(im.height*s)); c.getContext('2d').drawImage(im,0,0,c.width,c.height); return c.toDataURL('image/png'); }
$('pfMascotUp').addEventListener('click',()=>$('pfMascotFile').click());
$('pfMascotFile').addEventListener('change',async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return;
  try{ const im=await readImage(f), url=shrinkPNG(trimAlpha(im),1600); profile.mascot=assetPut(url); profile.mascotSrc='propia'; saveProfile(); await mascotApply(); assetGC(); drawPfMascot();
    say('pfStatus','Mascota cambiada (márgenes transparentes recortados).'+(im.width>1600||im.height>1600?' Reducida a 1600 px.':'')); }
  catch(err){ say('pfStatus','No se pudo usar esa imagen: '+err.message); } });
$('pfMascotReset').addEventListener('click',async ()=>{ profile.mascot=''; if(profile.mascotSrc==='propia') delete profile.mascotSrc; saveProfile(); assetGC(); await mascotApply(); drawPfMascot(); say('pfStatus','Imagen quitada: vuelve la mascota de siempre ('+MASCOT_SRCS().find(o=>o[0]===mascotSrc())[1]+').'); });

// tabla de redes
const netTypeOpts = Object.entries(NET_TYPES).map(([k2,v])=>`<option value="${k2}">${esc(v.label)}</option>`).join('');
function renderNets(){ const tb=$('pfNets');
  tb.innerHTML = profile.nets.map((n,i)=>{ const S=netStyle(n); return `<tr data-i="${i}" class="${n.on===false?'off':''}">
    <td><input type="checkbox" data-a="on" ${n.on!==false?'checked':''} aria-label="Red ${i+1} activa"></td>
    <td><select data-a="type" aria-label="Tipo de red ${i+1}">${netTypeOpts}</select></td>
    <td><input type="text" data-a="handle" value="${esc(n.handle||'')}" aria-label="Usuario de la red ${i+1}"></td>
    <td><input type="text" data-a="url" value="${esc(n.url||'')}" aria-label="Enlace de la red ${i+1}"></td>
    <td><input type="color" data-a="bar" value="${esc(S.bar)}" aria-label="Color de la barra ${i+1}"></td>
    <td><input type="color" data-a="text" value="${esc(S.text)}" aria-label="Color del texto ${i+1}"></td>
    <td class="ico"><canvas width="60" height="60" data-icon="${i}"></canvas><button data-a="icon" title="Subir icono propio" aria-label="Subir icono para la red ${i+1}">⇪</button>${n.icon?`<button data-a="noicon" title="Quitar icono propio" aria-label="Quitar icono de la red ${i+1}">⨯</button>`:''}</td>
    <td class="acts"><button data-a="up" aria-label="Subir red ${i+1}">↑</button><button data-a="down" aria-label="Bajar red ${i+1}">↓</button><button data-a="del" aria-label="Quitar red ${i+1}">✕</button></td></tr>`; }).join('')
    || '<tr><td colspan="8" class="hint" style="padding:14px">No hay redes. Pulsa "Añadir red".</td></tr>';
  tb.querySelectorAll('select[data-a=type]').forEach((s,i)=>{ s.value=profile.nets[i].type; });
  tb.querySelectorAll('canvas[data-icon]').forEach(c=>{ const n=profile.nets[+c.dataset.icon]; drawNetIcon(c.getContext('2d'),n,30,30,28,n.icon?netIconImgs[n.icon]:null); }); }
const pfTb=$('pfNets'); let iconFor=-1;
pfTb.addEventListener('change',e=>{ const el=e.target, a=el.dataset.a, tr=el.closest('tr[data-i]'); if(!a||!tr) return; const n=profile.nets[+tr.dataset.i];
  if(a==='on') n.on=el.checked;
  else if(a==='type'){ n.type=el.value; delete n.bar; delete n.text; }      // colores automáticos del nuevo tipo
  else if(a==='bar'||a==='text') n[a]=el.value;
  else return; saveProfile(); renderNets(); });
pfTb.addEventListener('input',e=>{ const el=e.target, a=el.dataset.a, tr=el.closest('tr[data-i]'); if(!tr||(a!=='handle'&&a!=='url')) return; profile.nets[+tr.dataset.i][a]=el.value; saveProfile(); });
pfTb.addEventListener('click',e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; const i=+b.closest('tr').dataset.i, R=profile.nets, a=b.dataset.a;
  if(a==='del'){ if(!confirm(`¿Quitar ${netStyle(R[i]).label} de tus redes?`)) return; R.splice(i,1); assetGC(); }
  else if(a==='up'&&i>0) [R[i-1],R[i]]=[R[i],R[i-1]]; else if(a==='down'&&i<R.length-1) [R[i+1],R[i]]=[R[i],R[i+1]];
  else if(a==='icon'){ iconFor=i; $('pfIconFile').click(); return; }
  else if(a==='noicon'){ delete R[i].icon; assetGC(); }
  saveProfile(); renderNets(); });
$('pfIconFile').addEventListener('change',async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||iconFor<0) return;
  try{ const url=shrinkPNG(await readImage(f),256), k2=assetPut(url); netIconImgs[k2]=await loadImg(url); profile.nets[iconFor].icon=k2; saveProfile(); renderNets(); say('pfStatus','Icono propio puesto.'); }
  catch(err){ say('pfStatus','No se pudo usar ese icono: '+err.message); } });
$('pfNetAdd').addEventListener('click',()=>{ profile.nets.push({type:'web',handle:'',url:'',on:true}); saveProfile(); renderNets(); });
$('pfNetReset').addEventListener('click',()=>{ if(!confirm('¿Volver a tus redes por defecto? Se pierden los cambios de la tabla.')) return; profile.nets=cloneJ(PROFILE_DEFAULT.nets); saveProfile(); assetGC(); renderNets(); });
fillProfile();

// ---------- v4.1: forma de la foto y de la mascota (se guarda con la imagen: chokyShapes[clave del archivo]) ----------
const SHKEY='chokyShapes'; let shapes={}; try{ shapes=JSON.parse(localStorage.getItem(SHKEY)||'{}')||{}; }catch(e){}
const saveShapes=()=>{ try{ localStorage.setItem(SHKEY,JSON.stringify(shapes)); }catch(e){} };
const shapeFor = k=>k&&shapes[k]?Object.assign({},SHAPE_DEF,shapes[k]):Object.assign({},SHAPE_DEF);
const photoKeyNow = ()=>photoURL?hashStr(photoURL):'';
const photoShapeNow = ()=>shapeFor(photoKeyNow());
const mascotShapeNow = ()=>Object.assign({},SHAPE_DEF,{shape:'orig'},profile.mascotShape||{});
function applyMascotShape(){ MASCOT_SHAPE=mascotShapeNow(); }
const SH_FIELDS=[['shape','Forma','select'],['radius','Redondeo de las esquinas','range',0,50,1,' %'],['zoom','Zoom','range',0.5,3,0.05,'×'],['ox','Mover en X','range',-50,50,1,' %'],['oy','Mover en Y','range',-50,50,1,' %'],
  ['border','Borde','check'],['borderColor','Color del borde','color'],['borderW','Grosor del borde','range',1,15,1,' %'],['shadow','Sombra','check']];
function shapeEditor(box,which){ const get=()=>which==='photo'?photoShapeNow():mascotShapeNow();
  const set=(k2,v)=>{ if(which==='photo'){ const key=photoKeyNow(); if(!key){ say('pfStatus','Primero sube tu foto.'); return; } shapes[key]=Object.assign(get(),{[k2]:v}); saveShapes(); }
    else { profile.mascotShape=Object.assign(get(),{[k2]:v}); saveProfile(); applyMascotShape(); } draw(); };
  const render=()=>{ const sh=get(); box.innerHTML='<canvas width="200" height="200" class="shPrev" aria-label="Vista de la forma"></canvas><div class="shFields">'+SH_FIELDS.filter(([k2])=>k2!=='radius'||sh.shape==='rounded').filter(([k2])=>!(sh.shape==='orig'&&/^border/.test(k2))).map(([k2,l,t,mi,ma,st,un])=>
      t==='select'?`<label>${l}<select data-sh="${k2}">${Object.entries(SHAPE_NAMES).map(([a,b])=>`<option value="${a}" ${sh[k2]===a?'selected':''}>${b}</option>`).join('')}</select></label>`
      :t==='check'?`<div class="checks"><label><input type="checkbox" data-sh="${k2}" ${sh[k2]?'checked':''}>${l}</label></div>`
      :t==='color'?`<label>${l}<input type="color" data-sh="${k2}" value="${esc(sh[k2])}"></label>`
      :`<label>${l}: <span>${esc(sh[k2])}${un}</span><input type="range" data-sh="${k2}" min="${mi}" max="${ma}" step="${st}" value="${esc(sh[k2])}"></label>`).join('')+'</div>'; draw(); };
  const draw=()=>{ const cv=box.querySelector('canvas'); if(!cv) return; const x=cv.getContext('2d'); x.clearRect(0,0,200,200); const sh=get();
    if(which==='photo'){ drawShaped(x,photo,100,100,150,sh,x2=>{ x2.fillStyle='#7B5EF8'; x2.fillRect(0,0,200,200); x2.fillStyle='#fff'; x2.font='800 60px Inter'; x2.textAlign='center'; x2.textBaseline='middle'; x2.fillText(String(profile.name||'C')[0].toUpperCase(),100,104); }); }
    else drawMascot(x,100,185,170,0.5,'peek'); };
  box.addEventListener('input',e=>{ const el=e.target, k2=el.dataset.sh; if(!k2) return; const v=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value; set(k2,v);
    if(el.type==='range') el.previousElementSibling.textContent=v+((SH_FIELDS.find(f=>f[0]===k2)||[])[6]||''); if(k2==='shape'||k2==='border') render(); });
  box.addEventListener('change',e=>{ if(e.target.type==='checkbox') e.target.dispatchEvent(new Event('input',{bubbles:true})); });
  return {render,draw}; }
const SHAPE_ED = [...document.querySelectorAll('.shapeEd')].map(b=>shapeEditor(b,b.dataset.shape));
applyMascotShape(); SHAPE_ED.forEach(e=>e.render());
new MutationObserver(()=>SHAPE_ED.forEach(e=>e.render())).observe($('thumb'),{attributes:true});
addTabLife('ajustes', lifeInterval(()=>SHAPE_ED[1]?.draw(),120));
window.__shapes={curJob:()=>curJob(), photoShapeNow, photo:()=>photo, setTab:t=>{ curTab=t; }};
