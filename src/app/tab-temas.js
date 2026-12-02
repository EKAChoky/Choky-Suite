// ---------- PESTAÑA TEMAS (v4.4 M4): crear, duplicar, editar, borrar, exportar e importar tus temas, sin tocar código ----------
// Vista previa en directo en 5 elementos (botón, QR, Saludo, Cartel y Alerta). Tus temas salen en todos los selectores de tema,
// en el calendario (Temas dinámicos), Packs y Escenas, y viajan dentro de los .html de OBS con sus imágenes.
const TM = {id:null, raf:0, t0:performance.now(), dirty:0};
function themeChipsHTML(){ return `<div class="chips">${tChip('none')}</div>`+THEME_GROUPS.map(([g,l])=>{ const ts=Object.keys(THEMES).filter(t2=>THEMES[t2].group===g); return ts.length?`<p class="tgl">${esc(l)}</p><div class="chips">${ts.map(tChip).join('')}</div>`:''; }).join(''); }
// vuelve a pintar todos los selectores de tema (al crear, renombrar, borrar o importar)
function refreshThemeUIs(){ const html=themeChipsHTML();
  ['temas','alTemas','pkTemas'].forEach(id=>{ const e=$(id); if(e) e.innerHTML=html; });
  document.querySelectorAll('[data-page] [id$="_temas"]').forEach(e=>{ e.innerHTML=html; });
  const cs=$('cfTema'); if(cs){ const v=cs.value; cs.innerHTML=THEME_GROUPS.map(([g,l])=>`<optgroup label="${esc(l)}">${Object.keys(THEMES).filter(id=>THEMES[id].group===g).map(id=>`<option value="${id}">${esc(THEMES[id].label)}</option>`).join('')}</optgroup>`).join(''); cs.value=v; }
  try{ refresh(); }catch(e){} try{ alFill(); }catch(e){} try{ renderPack(); }catch(e){} Object.values(KIT).forEach(K=>{ try{ K.render(); }catch(e){} }); }
// tema de la lista → datos del editor (para duplicar un tema que ya viene en el programa)
function utFromTheme(id){ if(userThemes[id]) return Object.assign(cloneJ(userThemes[id]),{name:userThemes[id].name+' (copia)'}); const T=THEMES[id]||THEMES.vice, g=T.grad||[[0,'#333333'],[1,'#111111']];
  const p=(T.particles||[]).find(x=>x.shape||x.type)||{}, lib=Object.entries(UT_PARTS).find(([,v])=>v[1]&&(v[1].shape&&v[1].shape===p.shape||v[1].type&&v[1].type===p.type)), cols=(p.colors||[T.flash]).concat([T.flash,'#FFFFFF']);
  const bgs=(T.back||[]).filter(b=>b!=='glow'), bg=bgs.find(b=>UT_BACKS.some(x=>x[0]===b))||'none';
  return Object.assign({},UT_DEF,{name:(T.label||'Tema')+' (copia)', card0:T.card0||'#111111', c1:g[0][1], c2:g[g.length-1][1], acc:T.flash||'#FFD400', ink:T.ink||'#FFFFFF', mute:T.mute||'#DDDDDD', done:T.done||T.flash, doneTxt:T.doneTxt||'#111111',
    border:T.rgb?'rgb':T.neon?'neon':T.outline?'solid':'none', o1:(T.outline||[T.flash])[0], o2:(T.outline||[])[1]||g[0][1], bw:T.outlineW||4, glow:(T.back||[]).includes('glow'), glowK:100, g1:(T.glow||[T.flash])[0], g2:(T.glow||[])[1]||g[0][1], bg,
    part:lib?lib[0]:'chispas', pMotion:'auto', pCount:p.count||16, pSize:p.size||1, pc1:cols[0], pc2:cols[1], pc3:cols[2], sIn:(T.sounds||{}).in||'whoosh', sClick:(T.sounds||{}).click||'mouse', sBell:(T.sounds||{}).bell||'bell', font:T.font||'Montserrat'}); }
const utSndOpts = v=>[['Básicos',['click','mouse','tick','pop','bell','ding','chime','whoosh','swoosh']],['Sonidos de los temas',Object.keys(SND)]].map(([g,ks])=>`<optgroup label="${g}">${ks.map(k2=>`<option value="${k2}" ${k2===v?'selected':''}>${esc(LIB[k2]||k2)}</option>`).join('')}</optgroup>`).join('');
function tmForm(){ const u=userThemes[TM.id]; if(!u) return '<p class="hint">Crea un tema nuevo o duplica uno de la lista para empezar.</p>';
  const col=(k,l)=>`<label>${l}<input type="color" data-u="${k}" value="${esc(u[k])}"></label>`, sel=(k,l,opts)=>`<label>${l}<select data-u="${k}" ${['part','border','glow'].includes(k)?'data-rr="1"':''}>${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(u[k])===String(a)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  const rng=(k,l,mi,ma,st,un)=>`<label>${l}: <b data-uv="${k}">${esc(u[k])}${un||''}</b><input type="range" data-u="${k}" min="${mi}" max="${ma}" step="${st}" value="${esc(u[k])}"></label>`, chk=(k,l)=>`<div class="checks"><label><input type="checkbox" data-u="${k}" data-rr="1" ${u[k]?'checked':''}>${l}</label></div>`;
  const fonts=[...new Set([...KIT_FONTS,...CRT_FONTS])];
  return `<label>Nombre<input type="text" data-u="name" value="${esc(u.name)}" maxlength="40"></label>
    <h3 class="kith">Paleta</h3><div class="row3">${col('card0','Fondo de la tarjeta')}${col('c1','Color 1')}${col('c2','Color 2')}</div><div class="row3">${col('acc','Acento')}${col('ink','Texto')}${col('mute','Texto secundario')}</div><div class="row3">${col('done','Botón «hecho»')}${col('doneTxt','Texto del botón')}</div>
    <h3 class="kith">Borde</h3><div class="row3">${sel('border','Estilo',[['none','Sin borde'],['solid','Liso'],['neon','Neón'],['rgb','Arcoíris que gira']])}${u.border!=='none'?col('o1','Color 1')+col('o2','Color 2'):''}</div>${u.border!=='none'?rng('bw','Grosor',1,16,1,' px'):''}
    ${sel('borde','Borde de los Carteles',CRT_BORDERS)}
    <h3 class="kith">Brillo y fondo animado</h3>${chk('glow','Brillo (aura) detrás')}${u.glow?`<div class="row3">${col('g1','Brillo 1')}${col('g2','Brillo 2')}</div>${rng('glowK','Intensidad del brillo',0,200,5,' %')}`:''}
    ${sel('bg','Fondo animado',UT_BACKS)}
    <h3 class="kith">Partículas</h3>${sel('part','Tipo',[...Object.entries(UT_PARTS).map(([k,v])=>[k,v[0]]),['imagen','Mi imagen PNG…']])}
    ${u.part==='imagen'?`<div class="imgf"><span>Tu imagen</span>${u.pImg&&assetGet(u.pImg)?`<img src="${esc(assetGet(u.pImg))}" alt="">`:'<em class="hint">ninguna</em>'}<button id="tmPng">Elegir PNG…</button></div>`:''}
    ${u.part!=='ninguna'?`${sel('pMotion','Movimiento',[['auto','El de ese tipo'],['burst','Estallan desde el borde'],['rise','Suben'],['fall','Caen'],['pop','Asoman por arriba']])}
    <div class="row3">${rng('pCount','Cantidad',1,60,1,'')}${rng('pSize','Tamaño',0.3,3,0.1,'×')}${rng('pSpeed','Velocidad',0.25,3,0.05,'×')}</div><div class="row3">${col('pc1','Color 1')}${col('pc2','Color 2')}${col('pc3','Color 3')}</div>`:''}
    <h3 class="kith">Sonidos por defecto</h3><div class="row3"><label>Entrada<select data-u="sIn">${utSndOpts(u.sIn)}</select></label><label>Clic / golpe<select data-u="sClick">${utSndOpts(u.sClick)}</select></label><label>Campana / final<select data-u="sBell">${utSndOpts(u.sBell)}</select></label></div>
    <h3 class="kith">Letra y movimiento</h3><div class="row3">${sel('font','Fuente',fonts.map(f=>[f,f]))}${sel('motion','Entrada y salida («La del tema» en Animación)',ANIM_IN.filter(a=>a[0]!=='theme'))}</div>`; }
function tmRender(){ const ids=Object.keys(userThemes); if(TM.id&&!userThemes[TM.id]) TM.id=null; if(!TM.id&&ids.length) TM.id=ids[0];
  $('tmList').innerHTML=ids.length?ids.map(id=>`<option value="${id}" ${id===TM.id?'selected':''}>${esc(userThemes[id].name)}</option>`).join(''):'<option value="">(todavía no tienes temas)</option>';
  $('tmSrc').innerHTML=themeOptsAll(TM.id); $('tmForm').innerHTML=tmForm(); ['tmDel','tmExp'].forEach(b=>{ $(b).disabled=!TM.id; }); }
const themeOptsAll = v=>THEME_GROUPS.map(([g,l])=>`<optgroup label="${esc(l)}">${Object.keys(THEMES).filter(id=>THEMES[id].group===g).map(id=>`<option value="${id}" ${id===v?'selected':''}>${esc(THEMES[id].label)}</option>`).join('')}</optgroup>`).join('');
function tmCommit(full){ try{ utSave(); }catch(e){ say('tmStatus','No se pudo guardar: '+e.message); return; } utRegister(userThemes);
  clearTimeout(TM.dirty); TM.dirty=setTimeout(()=>{ refreshThemeUIs(); },full?0:700); }
function tmNew(u){ const id='u_'+Date.now().toString(36)+Math.floor(Math.random()*1e3); userThemes[id]=Object.assign({},UT_DEF,u||{}); TM.id=id; tmCommit(true); tmRender(); return id; }
// ---------- vista previa: 5 elementos con el tema que editas ----------
function tmPrevCfgs(id){ const base=k=>kitResolve(Object.assign({kind:k},KIT_COMMON,cloneJ(ELEMENTS[k].defaults||{}),{tema:id,pos:'c',bg:'alpha',aspect:'16:9',_live:true,colores:'tema'}));
  const p=PLAT.yt, sub=Object.assign({},DEF,{plat:'yt',name:profile.name||'Choky',sub:'@tu canal',verified:true,b1:p.b1,b2:p.b2,theme:'dark',font:(THEMES[id]||{}).font||'Roboto',bell:true,cursor:true,confetti:true,shadow:true,dur:6,scale:1.3,pos:'c',bg:'alpha',tema:id,aspect:'16:9',fxSize:40,fxGlow:100});
  const A=Object.assign(cloneJ(ALERT_DEF),{tema:id}); let al=null; try{ al=Object.assign(alertFlat(A,Object.assign({kind:'follow',platform:'tw'},ALERT_SAMPLE.follow)),{aspect:'16:9'}); }catch(e){}
  return [['Botón',sub],['QR',base('qr')],['Saludo',base('saludo')],['Cartel',base('cartel_consejo')],['Alerta',al]].filter(x=>x[1]); }
function tmLoop(now){ TM.raf=requestAnimationFrame(tmLoop); if(curTab!=='temas'||!TM.id) return; const cvs=document.querySelectorAll('#tmPrev canvas'); if(!cvs.length) return;
  if(!TM.cfgs||TM.cfgsFor!==JSON.stringify(userThemes[TM.id])){ TM.cfgs=tmPrevCfgs(TM.id); TM.cfgsFor=JSON.stringify(userThemes[TM.id]); }
  TM.cfgs.forEach(([l,c],i)=>{ const cv=cvs[i]; if(!cv) return; const x=cv.getContext('2d'), D=Math.min(elDur(c),8), t=((now-TM.t0)/1000)%(isFinite(D)?D+0.6:8);
    try{ elDraw(x,cv.width,cv.height,Math.min(t,isFinite(D)?D:t),c,true); }catch(e){ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,cv.width,cv.height); x.fillStyle='#f88'; x.font='12px Inter'; x.fillText(String(e.message).slice(0,60),8,20); } }); }
// ---------- página ----------
{ const root=document.querySelector('[data-page="temas"]');
  root.innerHTML=`<div class="grid">
    <fieldset class="wide"><legend>Mis temas</legend>
      <p class="hint">Crea tus propios temas (colores, borde, fuente, partículas —también con tus PNG—, brillo, fondo animado, sonidos y entrada). Salen en todos los selectores de tema, en el calendario de Temas dinámicos, en Packs y en Escenas, y viajan dentro de los .html de OBS. Se guardan solos.</p>
      <div class="row3"><label>Tu tema<select id="tmList"></select></label><button id="tmNew">Nuevo tema</button><button id="tmDel">Borrar</button></div>
      <div class="row3"><label>Duplicar desde<select id="tmSrc"></select></label><button id="tmDup">Duplicar este</button><span></span></div>
      <div class="btnrow"><button id="tmExp">Exportar mis temas (.json)</button><button id="tmImp">Importar temas…</button><input type="file" id="tmFile" accept=".json,application/json" hidden><input type="file" id="tmPngFile" accept="image/png,image/webp,image/*" hidden></div>
      <p class="status" id="tmStatus" role="status"></p></fieldset>
    <fieldset><legend>Editar</legend><div class="kitform" id="tmForm"></div></fieldset>
    <fieldset><legend>Vista previa en directo</legend><div id="tmPrev" class="tmprev">${['Botón','QR','Saludo','Cartel','Alerta'].map(l=>`<figure><canvas width="480" height="270"></canvas><figcaption>${l}</figcaption></figure>`).join('')}</div></fieldset></div>`;
  $('tmList').addEventListener('change',e=>{ TM.id=e.target.value||null; tmRender(); });
  $('tmNew').addEventListener('click',()=>{ tmNew({name:'Mi tema '+(Object.keys(userThemes).length+1)}); say('tmStatus','Tema nuevo creado. Cámbiale el nombre y los colores: se guarda solo.'); });
  $('tmDup').addEventListener('click',()=>{ const src=$('tmSrc').value; tmNew(utFromTheme(src)); say('tmStatus',`Copia de «${(THEMES[src]||{}).label||src}» creada.`); });
  $('tmDel').addEventListener('click',()=>{ if(!TM.id) return; const n=userThemes[TM.id].name; if(!confirm(`¿Borrar el tema «${n}»? Lo que lo use volverá a verse sin tema.`)) return; delete userThemes[TM.id]; TM.id=null; tmCommit(true); assetGC(); tmRender(); say('tmStatus',`Tema «${n}» borrado.`); });
  $('tmForm').addEventListener('input',e=>{ const t=e.target, k=t.dataset.u; if(!k||!TM.id) return; const u=userThemes[TM.id];
    u[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value; const v=root.querySelector(`[data-uv="${k}"]`); if(v) v.textContent=t.value+(k==='bw'?' px':k==='glowK'?' %':['pSize','pSpeed'].includes(k)?'×':'');
    if(k==='name'){ const o=$('tmList').querySelector(`option[value="${TM.id}"]`); if(o) o.textContent=t.value; }
    tmCommit(false); if(t.dataset.rr) tmRender(); });
  $('tmForm').addEventListener('change',e=>{ if(e.target.dataset.u&&e.target.type==='checkbox') e.target.dispatchEvent(new Event('input',{bubbles:true})); });
  root.addEventListener('click',e=>{ if(e.target.id==='tmPng') $('tmPngFile').click(); });
  $('tmPngFile').addEventListener('change',async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!TM.id) return;
    try{ const im=await readImage(f), url=shrinkPNG(im,256), k2=assetPut(url); ASSET_IMGS[k2]=await loadImg(url); userThemes[TM.id].pImg=k2; userThemes[TM.id].part='imagen'; tmCommit(true); assetGC(); tmRender(); say('tmStatus','Imagen de partícula lista.'); }
    catch(err){ say('tmStatus','No se pudo usar esa imagen: '+err.message); } });
  $('tmExp').addEventListener('click',()=>{ const assets={}; utRefs({add:k=>{ const d=assetGet(k); if(d) assets[k]=d; }});
    const data={app:'ChokyTemas',version:VERSION,themes:userThemes,assets}; run('mis_temas_choky.json',async n=>{ await deliver(n,new Blob([JSON.stringify(data,null,1)],{type:'application/json'})); }); });
  $('tmImp').addEventListener('click',()=>$('tmFile').click());
  $('tmFile').addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; const r=new FileReader();
    r.onload=async()=>{ try{ const n=utImport(JSON.parse(r.result)); await utLoadImgs(); tmRender(); say('tmStatus',`Importados ${n} temas.`); }catch(err){ say('tmStatus','No se pudo importar: '+err.message); } }; r.readAsText(f); });
  TAB_HOOKS.temas=async()=>{ await utLoadImgs(); tmRender(); if(!TM.raf) TM.raf=requestAnimationFrame(tmLoop); };
  TAB_READY.add('temas'); tmRender(); utLoadImgs(); }
// importa un .json de temas (o la parte de una copia de seguridad); nunca pisa: si el id existe, crea otro
function utImport(d){ if(!d||typeof d!=='object'||!d.themes||typeof d.themes!=='object') throw new Error('este archivo no tiene temas de Choky Studio');
  Object.entries(d.assets||{}).forEach(([k2,u])=>{ try{ if(localStorage.getItem(AKEY+k2)===null) localStorage.setItem(AKEY+k2,u); }catch(err){ throw new Error('no queda espacio para las imágenes'); } });
  let n=0; Object.entries(d.themes).forEach(([id,u])=>{ if(!u||typeof u!=='object') return; let nid=/^u_[a-z0-9]+$/i.test(id)?id:'u_'+Date.now().toString(36)+n; if(userThemes[nid]&&JSON.stringify(userThemes[nid])!==JSON.stringify(u)) nid=nid+'_'+(n+1);
    userThemes[nid]=Object.assign({},UT_DEF,u); n++; }); tmCommit(true); return n; }
window.__ut = { get list(){ return userThemes; }, refreshThemeUIs, utImport };   // pruebas
