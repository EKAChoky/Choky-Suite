
// ---------- PESTAÑA PACKS: un tema + una lista de elementos de cualquier pestaña → una carpeta numerada con README ----------
const PKS='chokyPacks', PKC='chokyPackCur';
// campos de texto principales de cada tipo (se editan en la tabla como "texto 1 | texto 2 | …")
const PACK_TEXTS = {sub:['plat'], intro:['title','sub'], stinger:[], red:['net','text'], redes_seq:[], redes_barra:[], redes_rot:[], ubicacion:['place','region','extra'], inferior:['name','title'],
  noticia:['tag','head','source'], ficha:['game','platforms','date','price','genre'], nota:['score','verdict'], comparativa:['title','a','b'], llamada:['net','label'], recordatorio:['sub'],
  capitulo:['num','title'], endscreen:['title','title2'], gracias:['title','sub'], comandos:['title'], pausa:['title','text'], meta:['title','current','target'], pregunta:['question'],
  qr:['title','sub'], contador:['desde','hasta','titulo','fin'], cuenta:['from','title'], empezando:['title','at'], vuelvo:['title','sub'], findirecto:['title','sub'], ultimo:[], shoutout:['user'],
  cartel_consejo:['etiqueta','texto'], cartel_capitulo:['num','total','texto'], cartel_dato:['texto','texto2'], cartel_noticia:['fuenteTxt','pegTxt'], cartel_palabra:['texto'], cartel_paso:['num','texto'], cartel_antes:['texto1','texto2'], cartel_cita:['texto','autor'], cartel_sub:['texto']};
const PACK_KINDS = ['sub',...Object.keys(ELEMENTS).filter(k=>k!=='sub'&&k!=='alert')];
const pi = (kind,file,cfg)=>({on:true,kind,file,cfg:cfg||{}});
const PACK_EXAMPLES = {
  'Gaming (Vice City)':{tema:'vice', items:[pi('intro','Intro',{sub:'Gameplay'}),pi('stinger','Transicion'),pi('sub','Suscribete_YouTube',{plat:'yt'}),pi('redes_seq','Redes'),
    pi('recordatorio','Recordatorio'),pi('capitulo','Capitulo_1',{num:'1',title:'Empezamos'}),pi('capitulo','Capitulo_2',{num:'2',title:'La misión'}),pi('endscreen','PantallaFinal')]},
  'Halloween':{tema:'halloween', items:[pi('intro','Intro',{sub:'Especial Halloween'}),pi('stinger','Transicion'),pi('sub','Suscribete_YouTube',{plat:'yt'}),pi('inferior','Rotulo',{name:'Choky',title:'Noche de terror'}),pi('gracias','GraciasPorVer')]},
  'Navidad':{tema:'navidad', items:[pi('intro','Intro',{sub:'¡Feliz Navidad!'}),pi('sub','Suscribete_YouTube',{plat:'yt'}),pi('redes_seq','Redes'),pi('cuenta','CuentaAtras',{from:'00:10',title:'AÑO NUEVO EN'}),pi('gracias','GraciasPorVer')]},
  'Vlog Lago y Montaña':{tema:'lago', items:[pi('intro','Intro',{sub:'Vlog'}),pi('ubicacion','Ubicacion',{place:'Lago Moraine',region:'Banff, Alberta',extra:'1.884 m · 8 °C'}),pi('inferior','Rotulo',{name:'Choky',title:'De ruta por las Rocosas'}),
    pi('capitulo','Capitulo_1',{num:'1',title:'El lago'}),pi('capitulo','Capitulo_2',{num:'2',title:'La cumbre'}),pi('sub','Suscribete_YouTube',{plat:'yt'}),pi('redes_seq','Redes'),pi('endscreen','PantallaFinal')]},
  'Vlog Cueva':{tema:'cueva', items:[pi('intro','Intro',{sub:'Explorando'}),pi('ubicacion','Ubicacion',{place:'Cueva del Viento',region:'Tenerife',extra:'17 km de galerías'}),pi('capitulo','Capitulo_1',{num:'1',title:'La entrada'}),
    pi('sub','Suscribete_YouTube',{plat:'yt'}),pi('gracias','GraciasPorVer')]},
  'Carteles de video (Amarillo)':{tema:'amarillo', items:[pi('cartel_capitulo','Capitulo_1',{num:1,total:3,texto:'INTRODUCCIÓN'}),pi('cartel_consejo','Consejo',{texto:'*No actualices* todavía'}),
    pi('cartel_dato','Dato',{texto:'8 AÑOS',texto2:'ROCKSTAR NO QUIERE ESPERAR TANTO'}),pi('cartel_paso','Paso_1',{num:1,texto:'Abre los *ajustes*'}),pi('cartel_palabra','Ojo',{texto:'¡OJO!'}),pi('cartel_sub','Subtitulo',{texto:'Esto *lo cambia todo*'})]},
  'Noticias gaming':{tema:'arcade', items:[pi('intro','Intro',{sub:'Noticias de la semana'}),pi('noticia','Noticia_1'),pi('ficha','Ficha_juego'),pi('nota','Nota',{score:8.5}),pi('comparativa','Comparativa'),pi('sub','Suscribete_YouTube',{plat:'yt'}),pi('endscreen','PantallaFinal')]}
};
let packs={}; try{ packs=JSON.parse(localStorage.getItem(PKS)||'{}')||{}; }catch(e){}
let pack; try{ pack=JSON.parse(localStorage.getItem(PKC)||'null'); }catch(e){}
if(!pack||!Array.isArray(pack.items)) pack=Object.assign({name:'Gaming (Vice City)',res:'2560',fps:'30',fmt:'mov'},cloneJ(PACK_EXAMPLES['Gaming (Vice City)']));
const savePack=()=>{ try{ localStorage.setItem(PKC,JSON.stringify(pack)); }catch(e){ say('pkStatus','No se pudo guardar: '+e.message); } };
const kindLabel = k=>k==='sub'?'Suscripción':(ELEMENTS[k]||{label:k}).label;
document.querySelector('[data-page="packs"]').innerHTML=`<div class="grid">
  <fieldset class="wide"><legend>Pack</legend>
    <p class="hint">Un pack es un tema + una lista de elementos de cualquier pestaña con sus textos. "Exportar pack" crea la carpeta Packs/&lt;nombre&gt; - &lt;fecha&gt; con todo numerado (01_Intro.mov, 02_Suscribete_YouTube.mov…) y un README.txt.</p>
    <div class="row3"><label>Packs<select id="pkSel"></select></label><button id="pkOpen">Abrir</button><button id="pkDel">Borrar pack guardado</button></div>
    <div class="row3"><label>Nombre del pack<input type="text" id="pkName"></label><button id="pkSave">Guardar pack</button><button id="pkNew">Pack vacío</button></div>
    <div id="pkTemas"></div>
    <div class="scroll"><table class="tbl"><thead><tr><th>Activo</th><th>#</th><th>Tipo</th><th>Nombre del archivo</th><th>Textos (separados por | )</th><th></th></tr></thead><tbody id="pkRows"></tbody></table></div>
    <div class="flex"><label>Añadir<select id="pkKind">${PACK_KINDS.map(k=>`<option value="${k}">${esc(kindLabel(k))}</option>`).join('')}</select></label><button id="pkAdd">Añadir al pack</button></div>
    <p class="hint" id="pkTextsHint"></p>
  </fieldset>
  <fieldset class="wide"><legend>Exportar pack</legend>
    <div class="row3"><label>Resolución<select id="pkRes"><option value="1280">720p</option><option value="1920">1080p</option><option value="2560">1440p (2560 × 1440)</option><option value="3840">4K</option></select></label>
      <label>FPS<select id="pkFps">${FPS_OPTS}</select></label>
      <label>Formato<select id="pkFmt"><option value="mov">MOV con transparencia (Premiere)</option><option value="prores">ProRes 4444 con alfa</option><option value="webm">WebM VP9 con alfa</option><option value="mp4">MP4 con pantalla verde</option></select></label></div>
    <button class="go" id="pkExport">Exportar pack</button>
    <p class="hint">Las escenas con fondo propio (intro, pantalla final, gracias…) salen en MP4: no necesitan transparencia y así ocupan mucho menos. El stinger lleva en el nombre su fotograma de corte.</p>
    <p class="status" id="pkStatus" role="status"></p></fieldset></div>`;
$('pkTemas').innerHTML=`<div class="chips">${tChip('none')}</div>`+THEME_GROUPS.map(([g,l])=>{ const ts=Object.keys(THEMES).filter(t2=>THEMES[t2].group===g); return ts.length?`<p class="tgl">${l}</p><div class="chips">${ts.map(tChip).join('')}</div>`:''; }).join('');
const itemTexts = it=>(PACK_TEXTS[it.kind]||[]).map(k2=>{ const v=it.cfg[k2]??(it.kind==='sub'?(k2==='plat'?'yt':''):((ELEMENTS[it.kind]||{}).defaults||{})[k2]); return v===undefined?'':String(v); }).join(' | ');
function renderPack(){
  const all=Object.assign({},PACK_EXAMPLES,packs), names=Object.keys(all);
  $('pkSel').innerHTML=names.map(n=>`<option value="${esc(n)}">${esc(n)}${PACK_EXAMPLES[n]&&!packs[n]?' (ejemplo)':''}</option>`).join(''); if(all[pack.name]) $('pkSel').value=pack.name;
  $('pkName').value=pack.name||''; $('pkRes').value=pack.res||'1920'; $('pkFps').value=pack.fps||'30'; $('pkFmt').value=pack.fmt||'mov';
  document.querySelectorAll('#pkTemas .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===(pack.tema||'none')));
  $('pkRows').innerHTML=pack.items.map((it,i)=>`<tr data-i="${i}" class="${it.on===false?'off':''}"><td><input type="checkbox" data-a="on" ${it.on!==false?'checked':''} aria-label="Elemento ${i+1} activo"></td><td>${String(i+1).padStart(2,'0')}</td>
    <td>${esc(kindLabel(it.kind))}</td><td><input type="text" data-a="file" value="${esc(it.file||'')}" aria-label="Nombre del archivo ${i+1}"></td>
    <td><input type="text" data-a="texts" value="${esc(itemTexts(it))}" ${(PACK_TEXTS[it.kind]||[]).length?'':'disabled'} title="${esc((PACK_TEXTS[it.kind]||[]).join(' | '))}" aria-label="Textos ${i+1}" style="min-width:260px"></td>
    <td class="acts"><button data-a="up" aria-label="Subir">↑</button><button data-a="down" aria-label="Bajar">↓</button><button data-a="del" aria-label="Quitar">✕</button></td></tr>`).join('')||'<tr><td colspan="6" class="hint" style="padding:14px">El pack está vacío.</td></tr>';
  say('pkTextsHint','Textos por tipo: '+[...new Set(pack.items.map(it=>it.kind))].filter(k2=>(PACK_TEXTS[k2]||[]).length).map(k2=>`${kindLabel(k2)} = ${PACK_TEXTS[k2].join(' | ')}`).join(' · '));
  savePack(); }
$('pkTemas').addEventListener('click',e=>{ const b=e.target.closest('.chip'); if(!b) return; pack.tema=b.dataset.t; renderPack(); });
$('pkRows').addEventListener('change',e=>{ const el=e.target, i=+el.closest('tr')?.dataset.i; if(el.dataset.a==='on'){ pack.items[i].on=el.checked; renderPack(); } });
$('pkRows').addEventListener('input',e=>{ const el=e.target, i=+el.closest('tr')?.dataset.i, it=pack.items[i]; if(!it) return;
  if(el.dataset.a==='file') it.file=el.value.replace(/[\\/:*?"<>|]+/g,'_');
  if(el.dataset.a==='texts'){ const keys=PACK_TEXTS[it.kind]||[], vals=el.value.split('|').map(s=>s.trim()); keys.forEach((k2,j)=>{ if(vals[j]!==undefined&&vals[j]!=='') it.cfg[k2]=(['score','current','target'].includes(k2)?(+vals[j].replace(',','.')||0):vals[j]); else delete it.cfg[k2]; }); }
  savePack(); });
$('pkRows').addEventListener('click',e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; const i=+b.closest('tr').dataset.i, R=pack.items;
  if(b.dataset.a==='del') R.splice(i,1); else if(b.dataset.a==='up'&&i>0) [R[i-1],R[i]]=[R[i],R[i-1]]; else if(b.dataset.a==='down'&&i<R.length-1) [R[i+1],R[i]]=[R[i],R[i+1]]; renderPack(); });
$('pkAdd').addEventListener('click',()=>{ const k2=$('pkKind').value; pack.items.push(pi(k2,plain(kindLabel(k2))||k2)); renderPack(); });
[['pkRes','res'],['pkFps','fps'],['pkFmt','fmt']].forEach(([id2,k2])=>$(id2).addEventListener('input',()=>{ pack[k2]=$(id2).value; savePack(); }));
$('pkName').addEventListener('input',()=>{ pack.name=$('pkName').value; savePack(); });
$('pkOpen').addEventListener('click',()=>{ const n=$('pkSel').value, p=packs[n]||PACK_EXAMPLES[n]; if(!p) return; pack=Object.assign({name:n,res:pack.res,fps:pack.fps,fmt:pack.fmt},cloneJ(p),{name:n}); renderPack(); say('pkStatus','Pack "'+n+'" abierto.'); });
$('pkSave').addEventListener('click',()=>{ const n=($('pkName').value||'').trim(); if(!n){ say('pkStatus','Ponle nombre al pack.'); return; } pack.name=n; packs[n]=cloneJ(pack); try{ localStorage.setItem(PKS,JSON.stringify(packs)); say('pkStatus','Pack "'+n+'" guardado.'); }catch(e){ say('pkStatus','No se pudo guardar: '+e.message); } renderPack(); });
$('pkDel').addEventListener('click',()=>{ const n=$('pkSel').value; if(!packs[n]){ say('pkStatus','Los packs de ejemplo no se borran (puedes no usarlos).'); return; } if(!confirm('¿Borrar el pack "'+n+'"?')) return; delete packs[n]; try{ localStorage.setItem(PKS,JSON.stringify(packs)); }catch(e){} renderPack(); });
$('pkNew').addEventListener('click',()=>{ pack={name:'Mi pack',tema:pack.tema||'none',res:pack.res,fps:pack.fps,fmt:pack.fmt,items:[]}; renderPack(); });
// cfg lista para dibujar de un elemento del pack
function packCfg(it,P){ if(it.kind==='sub'){ const plat=PLAT[it.cfg.plat]?it.cfg.plat:'yt', c=Object.assign({},cfg,platDefaults(plat),{plat,tema:P.tema||'none',pos:'c',aspect:'16:9',offX:0,offY:0}); c._photo=photo; c._photoShape=photoShapeNow();
    const T=THEMES[c.tema]; if(T&&T.font) c.font=T.font; EVS.forEach(([e])=>{ if(c['s_'+e]!=='file') c['s_'+e]=(T&&T.sounds||{})[e]||DEF['s_'+e]; }); return c; }
  const c=kitResolve(Object.assign({kind:it.kind},KIT_COMMON,cloneJ((ELEMENTS[it.kind]||{}).defaults||{}),{tema:P.tema||'none'},it.cfg)); c._photo=photo; c._photoShape=photoShapeNow(); return c; }
function packReadme(P,lines,W,H,fps,stamp){ return [`PACK: ${P.name}`,`Creado con Choky Studio v${VERSION} el ${stamp}`,`Tema: ${(THEMES[P.tema]||THEMES.none).label} · ${W}×${H} · ${fps} fps`,'',
  'ARCHIVOS',...lines,'','CÓMO USARLOS',
  '- MOV: QuickTime Animation con transparencia y sonido. Arrástralos a Premiere encima de tu video (si alguna vez sale con fondo negro: clic derecho → Modificar → Interpretar material → Canal alfa).',
  '- MP4: las escenas con su propio fondo (intro, pantalla final, gracias…), o con pantalla verde si elegiste croma (efecto Ultra Key).',
  '- Stinger: "cutNN" en el nombre = fotograma de corte (cambia de escena ahí). En OBS: transición Stinger, punto de transición en milisegundos.',
  '- Pantalla final: en YouTube Studio pon los 2 videos y el botón de suscribirse sobre los huecos.',''].join('\r\n'); }
$('pkExport').addEventListener('click',()=>{ const items=pack.items.filter(it=>it.on!==false&&(it.kind==='sub'||ELEMENTS[it.kind])); if(!items.length){ say('pkStatus','El pack no tiene elementos activos.'); return; }
  const P=cloneJ(pack), d=new Date(), stamp=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`, folder=`Packs/${(P.name||'Pack').replace(/[\\/:*?"<>|]+/g,'_')} - ${stamp}`;
  const [W,H]=canvasDims(P.res||'1920','16:9'), fps=+P.fps||30;
  run(folder, async ()=>{ const lines=[]; await assetLoadFiles();
    for(let i=0;i<items.length;i++){ if(cancel) return; const it=items[i], c=packCfg(it,P), E=elOf(c), opq=!!(E.opaque&&E.opaque(c)), fmt=opq?'mp4':(['mp4','prores','webm'].includes(P.fmt)?P.fmt:'mov');
      c.bg=fmt==='mp4'&&!opq?'#00FF00':'alpha'; c.bgc='#00FF00'; if(c.kind&&c.kind!=='sub') await kitLoadImgs(c); await ensureFont([c.font,c.fuente].filter(Boolean));
      const D=elDur(c), cut=E.cut?`_cut${Math.round(E.cut(c)*fps)}`:'', base=`${String(i+1).padStart(2,'0')}_${(it.file||plain(kindLabel(it.kind))||'Elemento').replace(/\s+/g,'_')}${cut}`, fname=`${base}.${fmtExt(fmt)}`;
      const job={cfg:c,ub:it.kind==='sub'?userBuf:{}};
      let blob=await renderVideo(fname,[{job,t0:0,D}],D,fmt,(f,N)=>{ prog((i+f/N)/items.length); status(`Pack: ${i+1} de ${items.length} (${fname}) · fotograma ${f+1} de ${N}…`); },{dims:[W,H],fps});
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null;
      const tx=itemTexts(it).split(' | ').filter(Boolean).join(' | '); lines.push(`${fname} — ${kindLabel(it.kind)}${tx?' ('+tx+')':''} · ${D.toFixed(1)} s${cut?` · corte en el fotograma ${cut.slice(4)}`:''}${opq?' · con fondo':fmt==='mp4'?' · pantalla verde':fmt==='prores'?' · ProRes 4444 con alfa':fmt==='webm'?' · WebM con alfa':' · transparente'}`);
      await new Promise(r=>setTimeout(r,30)); }
    await deliverInto('README.txt', new Blob([packReadme(P,lines,W,H,fps,stamp)],{type:'text/plain'})); },{folder:true}); });
TAB_READY.add('packs'); renderPack();
