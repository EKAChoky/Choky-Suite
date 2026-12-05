// ---------- v4.3: editor de alertas con diseño propio (pestaña Alertas) ----------
// Por evento: tu imagen (PNG / GIF / WebM) o la mascota, movimiento, tiempos, texto con {name} {amount} {months} {message},
// fuente, colores, posición, tamaño, sonido (el de la tabla: del tema, integrado o tu archivo) y partículas del tema.
// Se guarda en alCfg.types[tipo].cx y va dentro del .html de OBS (horizontal y vertical).
let alxKind='follow';
const alxGet=k=>Object.assign({},ALX_DEF,((alCfg.types[k]||{}).cx)||{});
const alxPut=(k,o)=>{ alCfg.types[k]=Object.assign({},alCfg.types[k]||{},{cx:Object.assign({},alxGet(k),o)}); saveAl(); };
const ALX_TYPE_OF = f=>/^image\/gif$/i.test(f.type)||/\.gif$/i.test(f.name)?'gif':/^video\//i.test(f.type)||/\.(webm|mp4|mov)$/i.test(f.name)?'video':'image';
// carga los archivos de los diseños propios para la vista previa
async function alxLoadAll(){ for(const ty of Object.values(alCfg.types||{})){ const cx=ty&&ty.cx; if(!cx||!cx.file) continue; const u=assetGet(cx.file); if(!u) continue; ALX_SRC[cx.file]=u;
  if(cx.fileType!=='video'&&!ASSET_IMGS[cx.file]) await new Promise(r=>{ const im=new Image(); im.onload=()=>{ ASSET_IMGS[cx.file]=im; r(); }; im.onerror=r; im.src=u; }); } }
function alxForm(){ const cx=alxGet(alxKind), ty=alertType(alCfg,alxKind), E=s=>esc(String(s??''));
  const opt=(arr,v)=>arr.map(([a,b])=>`<option value="${E(a)}"${String(a)===String(v)?' selected':''}>${E(b)}</option>`).join('');
  const fonts=[...new Set(['Rajdhani','Inter','Roboto','Orbitron','Montserrat','Poppins'].concat((()=>{ try{ return KIT_FONTS; }catch(e){ return []; } })()))];
  $('alx').innerHTML=`<div class="row"><label>Evento<select id="alxKind">${opt(Object.entries(ALERT_TYPES).map(([k,v])=>[k,v.label+(((alCfg.types[k]||{}).cx||{}).on?' ★':'')]),alxKind)}</select></label>
    <div class="checks"><label><input type="checkbox" data-x="on" ${cx.on?'checked':''}>Usar mi diseño para este evento</label></div></div>
  <div class="alxgrid" ${cx.on?'':'data-off="1"'}>
   <div class="sub"><h3>Imagen o video</h3>
    <label>Qué sale<select data-x="media">${opt([['mascot','Mi mascota'],['file','Mi imagen / GIF / video WebM'],['none','Nada (solo texto)']],cx.media)}</select></label>
    <div class="btnrow"><button id="alxUp">Subir archivo…</button>${cx.file?`<button id="alxRm">Quitar</button>`:''}</div>
    <p class="hint">${cx.file?`Archivo: ${E(cx.fileName||'propio')} (${cx.fileType==='video'?'video':cx.fileType==='gif'?'GIF animado':'imagen'})`:'PNG o WebP con transparencia, GIF animado o video WebM con transparencia.'}</p>
    <label>Movimiento<select data-x="motion">${opt(ALX_MOTIONS,cx.motion)}</select></label>
    <div class="row3"><label>Entrada (s)<input type="number" data-x="tIn" min="0.1" max="5" step="0.1" value="${E(cx.tIn)}"></label><label>En pantalla (s)<input type="number" data-x="tHold" min="0.3" max="30" step="0.5" value="${E(cx.tHold)}"></label><label>Salida (s)<input type="number" data-x="tOut" min="0.1" max="5" step="0.1" value="${E(cx.tOut)}"></label></div>
    <label>Tamaño: <span>${E(cx.size)} %</span><input type="range" data-x="size" min="8" max="90" step="1" value="${E(cx.size)}"></label>
    <div class="row"><label>Posición X: <span>${E(cx.x)} %</span><input type="range" data-x="x" min="0" max="100" step="1" value="${E(cx.x)}"></label><label>Posición Y: <span>${E(cx.y)} %</span><input type="range" data-x="y" min="0" max="100" step="1" value="${E(cx.y)}"></label></div>
   </div>
   <div class="sub"><h3>Texto</h3>
    <label>Título (vacío = el de la tabla: «${E(ty.title)}»)<input type="text" data-x="title" value="${E(cx.title)}"></label>
    <label>Texto (vacío = el de la tabla). Usa {name} {amount} {months} {message}<input type="text" data-x="tpl" value="${E(cx.tpl)}" placeholder="${E(String(ty.text).replace(/\{user\}/g,'{name}'))}"></label>
    <div class="row"><label>Fuente<select data-x="font">${opt(fonts.map(f=>[f,f]),cx.font)}</select></label><label>Tamaño del texto: <span>${E(cx.tsize)} %</span><input type="range" data-x="tsize" min="50" max="200" step="5" value="${E(cx.tsize)}"></label></div>
    <div class="row3"><label>Color del título<input type="color" data-x="cTitle" value="${E(cx.cTitle)}"></label><label>Color del texto<input type="color" data-x="cText" value="${E(cx.cText)}"></label>
      <label>Color del nombre<select data-x="cNameMode">${opt([['plat','El de la plataforma'],['own','El mío']],cx.cName==='plat'?'plat':'own')}</select></label></div>
    ${cx.cName!=='plat'?`<label>Mi color para el nombre<input type="color" data-x="cName" value="${E(cx.cName)}"></label>`:''}
    <div class="row"><label>Dónde va el texto<select data-x="textPos">${opt([['below','Debajo de la imagen'],['above','Encima de la imagen'],['none','Sin texto']],cx.textPos)}</select></label>
      <div class="checks"><label><input type="checkbox" data-x="plate" ${cx.plate!==false?'checked':''}>Placa oscura detrás del texto</label><label><input type="checkbox" data-x="particles" ${cx.particles!==false?'checked':''}>Partículas del tema</label></div></div>
    <h3>Sonido</h3>
    <div class="row"><label>Sonido de este evento<select id="alxSnd">${alSndOpts}</select></label><label>Volumen: <span>${E(ty.vol)}</span><input type="range" id="alxVol" min="0" max="1.5" step="0.05" value="${E(ty.vol)}"></label></div>
    ${ty.snd==='file'?`<p class="hint">Sonido propio: ${E(ty.fileName||'archivo')}</p>`:''}
   </div>
  </div>
  <div class="btnrow"><button class="go" id="alxTest">▶ Probar esta alerta</button><button id="alxCopy">Copiar este diseño a todos los eventos</button><button id="alxImp">Importar mis alertas (imágenes, videos, sonidos)…</button></div>
  <input type="file" id="alxFile" accept="image/png,image/webp,image/gif,image/jpeg,video/webm,video/mp4" hidden><input type="file" id="alxFiles" multiple accept="image/*,video/webm,video/mp4,audio/*" hidden>
  <p class="status" id="alxSt" role="status"></p>`;
  $('alxSnd').value=ty.snd; }
function alxTest(){ if(curTab==='alertas'){ unlockTabAudio(); alPlay(alxKind); } }
$('alx').addEventListener('input',e=>{ const el=e.target, k=el.dataset.x; if(!k||el.tagName==='SELECT'||el.type==='checkbox') return;
  const v=el.type==='range'||el.type==='number'?+el.value:el.value; alxPut(alxKind,{[k]:v}); const sp=el.parentElement.querySelector('span'); if(sp&&el.type==='range') sp.textContent=el.value+' %';
  if(curTab==='alertas'&&alPv.kind===alxKind&&el.type!=='text') replay(); });
$('alx').addEventListener('change',async e=>{ const el=e.target, k=el.dataset.x;
  if(el.id==='alxKind'){ alxKind=el.value; alxForm(); alxTest(); return; }
  if(el.id==='alxSnd'){ if(el.value==='file'){ alFileFor=alxKind; $('alSndFile').click(); el.value=alertType(alCfg,alxKind).snd; return; } alSet(alxKind,'snd',el.value); await alLoadFile(alxKind); renderAlRows(); alxForm(); alxTest(); return; }
  if(el.id==='alxVol'){ alSet(alxKind,'vol',+el.value); renderAlRows(); return; }
  if(el.id==='alxFile'){ const f=el.files[0]; el.value=''; if(f) await alxSetFile(alxKind,f,true); return; }
  if(el.id==='alxFiles'){ const fs=[...el.files]; el.value=''; if(fs.length) await alxImport(fs); return; }
  if(!k) return;
  if(k==='cNameMode'){ alxPut(alxKind,{cName:el.value==='plat'?'plat':'#7B5EF8'}); alxForm(); }
  else if(el.type==='checkbox'){ alxPut(alxKind,{[k]:el.checked}); if(k==='on'){ alxForm(); renderAlRows(); } }
  else if(el.tagName==='SELECT'||el.type==='color'||el.type==='text'){ alxPut(alxKind,{[k]:el.value}); if(k==='media') alxForm(); }
  if(curTab==='alertas') alxTest(); });
$('alx').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.id==='alxTest') alxTest();
  if(b.id==='alxUp') $('alxFile').click();
  if(b.id==='alxImp') $('alxFiles').click();
  if(b.id==='alxRm'){ alxPut(alxKind,{file:'',fileName:'',media:'mascot'}); assetGC(); alxForm(); alxTest(); }
  if(b.id==='alxCopy'){ if(!confirm('¿Usar este mismo diseño (imagen, movimiento, colores, posición…) en todos los eventos? Los textos de cada evento se mantienen.')) return;
    const src=alxGet(alxKind); Object.keys(ALERT_TYPES).forEach(k=>{ const own=alxGet(k); alxPut(k,Object.assign({},src,{title:own.title,tpl:own.tpl})); }); alxForm(); say('alxSt','Diseño copiado a todos los eventos.'); } });
// guarda un archivo (imagen / GIF / video) como diseño de un evento
async function alxSetFile(kind,f,show){
  if(f.size>40*1024*1024){ say('alxSt',`«${f.name}» pesa ${mb(f.size)}: es demasiado grande (máximo 40 MB). Prueba a exportarlo más corto o más pequeño.`); return false; }
  const url=await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsDataURL(f); });
  try{ const key=assetPut(url); ALX_SRC[key]=url; const ft=ALX_TYPE_OF(f);
    if(ft!=='video') await new Promise(r=>{ const im=new Image(); im.onload=()=>{ ASSET_IMGS[key]=im; r(); }; im.onerror=r; im.src=url; });
    alxPut(kind,{on:true,media:'file',file:key,fileType:ft,fileName:f.name}); assetGC();
    if(show){ alxForm(); renderAlRows(); alxTest(); say('alxSt',`«${f.name}» puesto en ${ALERT_TYPES[kind].label}${f.size>8*1024*1024?' (es grande: el .html de OBS pesará más)':''}.`); }
    return true; }
  catch(err){ say('alxSt','No se pudo guardar «'+f.name+'»: '+err.message); return false; } }
// importar varios archivos: el evento se adivina por el nombre (follow, sub, raid, bits, regalo…)
const ALX_GUESS = [['giftbomb',/(bomb|lluvia|mass|masiv)/i],['giftmember',/(member|miembro).*(gift|regal)|(gift|regal).*(member|miembro)/i],['gift',/(gift|regal)/i],['resub',/(resub|re-sub|resus)/i],
  ['supersticker',/sticker/i],['superchat',/(superchat|super.chat)/i],['member',/(member|miembro|sponsor)/i],['kicks',/kicks/i],['bits',/(bits|cheer)/i],['raid',/(raid|host)/i],
  ['tip',/(tip|propina|donac|donation)/i],['sub',/(sub|suscri)/i],['follow',/(follow|seguid)/i]];
async function alxImport(files){ const done=[], miss=[];
  for(const f of files){ const g=ALX_GUESS.find(([,re])=>re.test(f.name)); if(!g){ miss.push(f.name); continue; } const kind=g[0];
    if(/^audio\//i.test(f.type)||/\.(mp3|wav|ogg|m4a)$/i.test(f.name)){ const url=await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
      try{ const key=assetPut(url); alCfg.types[kind]=Object.assign({},alCfg.types[kind]||{},{snd:'file',file:key,fileName:f.name}); saveAl(); await alLoadFile(kind); done.push(`${f.name} → sonido de ${ALERT_TYPES[kind].label}`); }catch(e){ miss.push(f.name+' ('+e.message+')'); } }
    else if(await alxSetFile(kind,f,false)) done.push(`${f.name} → ${ALERT_TYPES[kind].label}`); else miss.push(f.name); }
  assetGC(); renderAlRows(); alxForm();
  say('alxSt',(done.length?'Importado: '+done.join(' · '):'No se importó nada.')+(miss.length?` · No sé de qué evento es: ${miss.join(', ')} (pon en el nombre follow, sub, raid, bits, regalo, kicks…; o súbelo a mano).`:'')); }
// la tabla de arriba y este editor comparten el sonido: si cambia uno, se repinta el otro
const _alRender=renderAlRows; renderAlRows=function(){ _alRender(); if($('alx')&&$('alxKind')) alxForm(); };
const _alRefs=alertRefs; alertRefs=function(set){ _alRefs(set); Object.values(alCfg.types||{}).forEach(t=>t&&t.cx&&t.cx.file&&set.add(t.cx.file)); };
alxPlayVideo=video=>{ if(curTab==='alertas') video.play().catch(()=>{}); };
addTabLife('alertas', {
  onHide(){ Object.values(ALX_VID).forEach(video=>video?.pause()); },
  onShow(){ Object.values(ALX_VID).forEach(video=>{ if(video) alxPlayVideo(video); }); }
});
alxForm(); alxLoadAll(); setTimeout(()=>{ try{ alxForm(); }catch(e){} },0);   // otra vez cuando ya existen las fuentes del kit
window.__alx={job:()=>alertJob(),cfg:()=>alCfg,get:alxGet,put:alxPut,form:alxForm,setFile:alxSetFile,import:alxImport,kind:k=>{ alxKind=k; alxForm(); }};
