
// ---------- KIT DE PESTAÑAS: una pestaña = lista de tipos (elementos) + sus campos; el resto lo pone el kit ----------
// Paneles que genera: Tipo, Contenido (campos del tipo), Tema y presets, Diseño y posición, Sonidos, Exportar (MOV/MP4/ZIP,
// PNG, WAV, OBS, Añadir a la Lista). Estado en localStorage 'chokyTab_<pestaña>', presets en 'chokyPresets_<pestaña>'.
// Campos: {k, t:'text'|'area'|'number'|'range'|'select'|'color'|'check'|'rows'|'image'|'nets', label, min, max, step, opts:[[v,txt]],
//          cols:[{k,label,t,opts}], max (filas), hint, show:c=>bool, unit}
const KIT = {};
const KIT_COMMON = Object.assign({fxSize:30, fxGlow:100, tema:'none', aspect:'16:9', pos:'c', offX:0, offY:0, scale:1, card:'dark', font:'Rajdhani', d3:'none', d3Int:100}, ANIM_DEF, TN_DEF);   // v4.6: + ajustes del túnel
const KIT_EXP = {cw:2560, ch:1440, res:'2560', fps:'60', bg:'alpha', bgc:'#00FF00', fmt:'mov', obsEvery:10, obsFirst:2, obsShow:true, obsDyn:false, persist:false};
const KIT_FONTS = ['Rajdhani','Inter','Roboto','Orbitron','Montserrat','Poppins'];
function previewSnapAxis(position,size){
  const guides=[[0,0],[5,0],[10,0],[50,size/2],[90,size],[95,size],[100,size]];
  let nearest={position,guide:null}, distance=1.2;
  for(const [guide,offset] of guides){
    const snapped=guide-offset, gap=Math.abs(position-snapped);
    if(snapped<0||snapped+size>100||gap>=distance) continue;
    distance=gap; nearest={position:snapped,guide};
  }
  return nearest;
}
const profSnap = ()=>({name:profile.name||'Choky', colors:(profile.colors||[]).slice(0,2), nets:(profile.nets||[]).filter(n=>n.on!==false).map(n=>({type:n.type,handle:n.handle,url:n.url,bar:n.bar,text:n.text,icon:n.icon||''}))});
// cfg guardada → cfg lista para dibujar: sonidos "auto" = los del tema (o los del elemento), colores y datos del perfil
function kitResolve(c0){ const c=Object.assign({},c0), el=elOf(c), T=THEMES[c.tema]||{}, ts=T.sounds||{};
  (el.sounds||[]).forEach(([e,,role,def])=>{ if(c['s_'+e]===undefined||c['s_'+e]==='auto') c['s_'+e]=ts[role||e]||def||'pop'; if(c['v_'+e]===undefined) c['v_'+e]=0.8; });
  if(!c.brand) c.brand=(profile.colors&&profile.colors[1])||'#7B5EF8'; if(!c.brand2) c.brand2=(profile.colors&&profile.colors[0])||'#6B3FA0';
  if(!c._prof) c._prof=profSnap(); if(!c._photoShape&&typeof photoShapeNow==='function') c._photoShape=photoShapeNow(); if(el.resolve) el.resolve(c,c0); return c; }
// claves de archivos usadas por una cfg (imágenes img_*, sonidos propios f_*, iconos de redes del perfil)
function cfgRefs(c,set){ Object.entries(c||{}).forEach(([k,v])=>{ if((/^img_/.test(k)||/^f_/.test(k)||k==='fontFile')&&v&&typeof v==='string') set.add(v); }); ELEMENTS[c?.kind]?.assetRefs?.(c,set); }
const fontsDone={};
async function registerFont(name,url){ if(!name||!url||fontsDone[name]) return; const ff=new FontFace(name,`url(${url})`); await ff.load(); document.fonts.add(ff); fontsDone[name]=1; }
// v4.9.1: imagen subida → asset. Si es un GIF / APNG / WebP ANIMADO se guarda el original (todos sus fotogramas); si no, PNG reducido
async function imgFileAsset(f,maxPx,keepOriginal=false){ if((/^image\/(gif|webp|png|apng)$/.test(f.type)||(keepOriginal&&f.type==='image/jpeg'))&&f.size<=12e6){ const url=await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(new Error('no se pudo leer el archivo')); r.readAsDataURL(f); });
    const a=await animDecode(url,maxPx||1600);
    if(a){ const k=assetPut(url); ASSET_ANIM[k]=a; ASSET_IMGS[k]=await loadImg(url); return {k,url,anim:a}; }
    if(keepOriginal&&/^image\/(jpeg|webp|png)$/.test(f.type)){
      const im=await loadImg(url);
      if(im&&im.naturalWidth*im.naturalHeight<=16e6){
        const k=assetPut(url); ASSET_IMGS[k]=im; ASSET_ANIM[k]=null;
        return {k,url};
      }
    }
  }
  const im=await readImage(f), url=shrinkPNG(im,maxPx||1024), k=assetPut(url); ASSET_IMGS[k]=await loadImg(url); return {k,url}; }
window.__imgFileAsset=imgFileAsset;   /* para las pruebas */
async function kitLoadImgs(c){ if(c.fontFile&&c.fontName){ try{ await registerFont(c.fontName,assetGet(c.fontFile)); }catch(e){} } for(const [k,v] of Object.entries(c)) if(/^img_/.test(k)&&v){ if(!ASSET_IMGS[v]){ const im=await loadImg(assetGet(v)); if(im) ASSET_IMGS[v]=im; } await animLoad(v,assetGet(v),1600); }
  for(const n of profile.nets||[]) if(n.icon&&!ASSET_IMGS[n.icon]&&netIconImgs[n.icon]) ASSET_IMGS[n.icon]=netIconImgs[n.icon]; }

function makeKit(o){
  const K={o, ub:{}}, KEY='chokyTab_'+o.tab, PKEY='chokyPresets_'+o.tab, root=document.querySelector(`[data-page="${o.tab}"]`);
  const videoOnly=o.overlayEditor||o.videoOnly;
  let st={kind:o.kinds[0], cfgs:{}, exp:Object.assign({},KIT_EXP,o.tab==='contador'?{res:'1920'}:{},o.exp||{})};   // el Contador se queda como estaba
  try{ const s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s&&s.cfgs){ st.kind=s.kind; st.cfgs=s.cfgs; Object.assign(st.exp,s.exp||{}); } }catch(e){}
  if(!o.kinds.includes(st.kind)) st.kind=o.kinds[0];
  const baseState={kind:o.kinds[0],cfgs:{},exp:Object.assign({},KIT_EXP,o.tab==="contador"?{res:"1920"}:{},o.exp||{})};
  let scope="";
  const save=()=>{ try{ localStorage.setItem(projectEditorKey(KEY),JSON.stringify(st)); }catch(e){ say(o.tab+'_st','No se pudo guardar: '+e.message); } K.dirty=true; };
  const defOf=kind=>{ const el=ELEMENTS[kind], d=Object.assign({kind},KIT_COMMON,cloneJ(el.defaults||{}),cloneJ((o.defaults||{})[kind]||{}));
    (el.sounds||[]).forEach(([e])=>{ if(d['s_'+e]===undefined) d['s_'+e]='auto'; if(d['v_'+e]===undefined) d['v_'+e]=0.8; });
    if(o.tab!=='contador') d.pos='c';   // v4.1: todo empieza centrado (lo mueves/escalas tú en OBS)
    return d; };
  K.cfg=(kind=st.kind)=>{ const channelName=st.defaults?._channelName; const c=Object.assign(defOf(kind),channelName&&kind==='inferior'?{name:channelName,title:''}:{},st.defaults||{},st.cfgs[kind]||{}), E=ELEMENTS[kind]; if(E&&E.upgrade) E.upgrade(c); return c; };   // v4.3.2: upgrade = convierte ajustes viejos
  K.setFields=(o2,render=true)=>{ st.cfgs[st.kind]=Object.assign(st.cfgs[st.kind]||{},o2); save(); if(render) K.render(); };
  const setC=(k,v)=>{ st.cfgs[st.kind]=Object.assign(st.cfgs[st.kind]||{},{[k]:v}); save(); };
  K.previewFields=fields=>{ st.cfgs[st.kind]=Object.assign(st.cfgs[st.kind]||{},fields); K.dirty=true; };
  K.state=()=>st; K.setState=s=>{ st=Object.assign({kind:o.kinds[0],cfgs:{},exp:Object.assign({},KIT_EXP)},s); save(); K.render(); };
  K.useProject=(reset=false)=>{
    const p=activeProject(), id=p?.id||"";
    if(id===scope&&!reset) return;
    scope=id;
    const seed=p?projectSeedKit(K,o.tab,baseState,p):cloneJ(baseState);
    const current=reset?seed:projectRead(projectEditorKey(KEY),seed);
    st={...seed,...current,exp:{...seed.exp,...current.exp}};
    if(!o.kinds.includes(st.kind)) st.kind=o.kinds[0];
    if(p||reset) save();
    K.dirty=true; K.render();
  };
  const el=()=>ELEMENTS[st.kind], id=s=>`${o.tab}_${s}`, P=s=>`#${o.tab}_${s}`;
  // ---------- HTML ----------
  const fieldHTML=(f,c)=>{ const v=c[f.k], lab=esc(f.label||f.k), da=`data-f="${f.k}"`;
    if(f.t==='h') return `<h3 class="kith">${lab}</h3>`;
    if(f.t==='audio') return `<div class="imgf"><span>${lab}</span><em class="hint">${esc(c['n_'+f.k]||'ninguno')}</em><button data-aud="${f.k}">Elegir audio…</button><button data-library-audio="${f.k}">Biblioteca</button></div>`;
    if(f.t==='fontfile') return `<div class="imgf"><span>${lab}</span><em class="hint">${esc(c.fontName||'ninguna')}</em><button data-fontup="1">Subir fuente (.ttf, .otf, .woff, .woff2)…</button><button data-library-font>Biblioteca</button></div>`;
    if(f.t==='check') return `<div class="checks"><label><input type="checkbox" ${da} ${v?'checked':''}>${lab}</label></div>`;
    if(f.t==='tcol'){ const A=tnColsOf(kitResolve(c)), eff=v||f.autoColor?.(c)||(f.i<0?A.auto.base:A.auto.cols[f.i]);   // v4.6: vacío = el del tema
      return `<div class="tcol"><label>${lab} <em class="hint" data-tcauto="${f.k}">${v?'(elegido)':f.autoColor?'(automático)':'(del tema)'}</em><input type="color" ${da} value="${esc(tnHex(eff))}"></label><button class="mini" data-tcreset="${f.k}" ${v?'':'disabled'} title="Restablecer color" aria-label="${lab}: restablecer color">↺</button></div>`; }
    if(f.t==='select') return `<label>${lab}<select ${da}>${f.opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
    if(f.t==='area') return `<label>${lab}<textarea ${da} rows="${f.rows||3}">${esc(v)}</textarea></label>`;
    if(f.t==='range') return `<label>${lab}: <span data-rv="${f.k}">${esc(v)}${esc(f.unit||'')}</span><input type="range" ${da} min="${f.min}" max="${f.max}" step="${f.step||1}" value="${esc(v)}"></label>`;
    if(f.t==='image') return `<div class="imgf"><span>${lab}</span>${v?`<img src="${esc(assetGet(v))}" alt="">`:'<em class="hint">ninguna</em>'}<button data-img="${f.k}">Elegir imagen…</button>${f.library===false?'':`<button data-library-image="${f.k}">Biblioteca</button>`}${v?`<button data-noimg="${f.k}">Quitar</button>`:''}</div>`;
    if(f.t==='rows'){ const rows=Array.isArray(v)?v:[];
      return `<div class="kitrows"><span class="hint">${lab}</span><div class="scroll"><table class="tbl"><thead><tr>${f.cols.map(cl=>`<th>${esc(cl.label)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-ri="${i}">${f.cols.map(cl=>`<td>${cl.t==='select'
        ?`<select data-rows="${f.k}" data-c="${cl.k}">${cl.opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(r[cl.k])?'selected':''}>${esc(b)}</option>`).join('')}</select>`
        :cl.t==='check'?`<input type="checkbox" data-rows="${f.k}" data-c="${cl.k}" ${r[cl.k]?'checked':''}>`
        :`<input type="${cl.t==='number'?'number':'text'}" ${cl.t==='number'?'step="any"':''} data-rows="${f.k}" data-c="${cl.k}" value="${esc(r[cl.k]??'')}"${cl.maxLength?` maxlength="${cl.maxLength}"`:''}>`}</td>`).join('')}<td class="acts"><button data-rowup="${f.k}" aria-label="Subir">↑</button><button data-rowdown="${f.k}" aria-label="Bajar">↓</button><button data-rowdel="${f.k}" aria-label="Quitar">✕</button></td></tr>`).join('')}</tbody></table></div>
        ${rows.length<(f.max||6)?`<button data-rowadd="${f.k}">Añadir fila</button>`:''}</div>`; }
    return `<label>${lab}<input type="${f.t==='number'?'number':f.t==='color'?'color':'text'}" ${da} value="${esc(v)}" ${f.list?`list="${f.list}"`:''} ${f.min!==undefined?`min="${f.min}"`:''} ${f.max!==undefined?`max="${f.max}"`:''} ${f.step?`step="${f.step}"`:''}${f.maxLength?` maxlength="${f.maxLength}"`:''}></label>`; };
  const sndHTML=(c,channels=el().sounds||[])=>channels.map(([e,lab])=>`<div class="snd"><label>${esc(lab)}<select data-snd="${e}"><option value="auto">Del tema</option>${sndOpts}</select></label>
      <input type="range" data-vol="${e}" data-audio-volume="${e}" aria-label="Volumen de ${esc(lab)}" min="0" max="1.5" step="0.05" value="${+c['v_'+e]}"><button class="mini" data-ptest="${e}" aria-label="Probar ${esc(lab)}">▶</button>
      <p class="fn">${c['s_'+e]==='file'?'Archivo: '+esc(c['n_'+e]||'propio'):''}</p><button class="mini" data-library-sound="${e}" aria-label="Sonido de biblioteca para ${esc(lab)}">Biblioteca</button></div>`).join('');
  const extraButtons=preview=>(o.extra||[]).map((action,i)=>!!action.preview===preview
    ?`<button data-extra="${i}">${esc(action.label)}</button>`:'').join('');
  const previewActions=extraButtons(true);
  root.innerHTML=`<div class="grid${o.tab==='motion'?'':' editor-grid'}">
    ${o.kinds.length>1?`<fieldset class="wide"><legend>Tipo</legend>${o.groups?`<label>Categoría<select id="${id('category')}">${o.groups.map(([label],i)=>`<option value="${i}">${esc(label)}</option>`).join('')}</select></label>`:''}<div class="chips" id="${id('kinds')}">${o.kinds.map(k2=>`<button class="chip" data-kind="${k2}">${esc(ELEMENTS[k2].label)}</button>`).join('')}</div><p class="hint" id="${id('khint')}"></p></fieldset>`:''}
    <fieldset><legend>${esc(o.contentLabel||'Contenido')}</legend>${(o.tools||[]).length?`<div class="btnrow">${o.tools.map((x,i)=>`<button data-tool="${i}">${esc(x.label)}</button>`).join('')}</div>`:''}<div class="kitform" id="${id('form')}"></div>${previewActions?`<div class="btnrow">${previewActions}</div>`:''}<p class="hint" id="${id('info')}"></p><p class="warn" id="${id('warn')}" role="status"></p></fieldset>
    <fieldset class="wide" id="${id('tnset')}" hidden><legend>Fondo túnel</legend><div class="kitform tnform" id="${id('tn')}"></div><p class="hint" id="${id('tninfo')}"></p></fieldset>
    <fieldset${o.overlayEditor?' class="wide"':''}><legend>${o.overlayEditor?'Presets':'Tema'}</legend>${o.compactThemes?'<details><summary>Elegir tema</summary>':''}<div id="${id('temas')}"${o.overlayEditor?' hidden':''}></div>${o.compactThemes?'</details>':''}
      ${o.tab==='motion'?`<h3>Presets de ${esc(TAB_INFO[o.tab][0])}</h3>`:'<details class="editor-section"><summary>Presets</summary>'}<label>Mis presets<select id="${id('psel')}"></select></label>
      <div class="btnrow"><button id="${id('pload')}">Cargar</button><button id="${id('pdel')}">Borrar</button></div>
      <div class="row"><label>Nombre<input type="text" id="${id('pname')}" placeholder="Ej.: Directo Halloween"></label><button id="${id('psave')}" style="align-self:end">Guardar preset</button></div>${o.tab==='motion'?'':'</details>'}</fieldset>
    <fieldset><legend>Diseño y posición</legend><div id="${id('lay')}"></div>${o.tab==='motion'?'':`<details class="editor-section"><summary>Animaciones</summary><div id="${id('anim')}"></div></details>`}</fieldset>
    <input type="file" id="${id('sfile')}" accept="audio/*" hidden>
    ${o.tab==='motion'?'<fieldset class="wide"><legend>Exportar</legend>':`<details class="editor-section editor-export wide" id="${id('exportPanel')}"><summary>Exportar</summary><fieldset>`}
      <label>Perfil de video<select data-x="profile" aria-describedby="${id('profileHint')}">${EXPORT_PROFILE_OPTIONS}</select></label>
      <p class="hint" id="${id('profileHint')}"></p>
      <div class="row3"><label>Resolución<select data-x="res"><option value="1280">720p</option><option value="1920">1080p</option><option value="2560">1440p (2560 × 1440)</option><option value="3840">4K</option>${o.tab!=='contador'?'<option value="v1080">Vertical 1080 × 1920</option><option value="v1440">Vertical 1440 × 2560</option>':''}<option value="custom">Personalizado</option></select></label>
        <label>FPS<select data-x="fps">${FPS_OPTS}</select></label>
        <label>Fondo<select data-x="bg"><option value="alpha">Transparente</option><option value="#000000">Negro</option><option value="#00FF00">Pantalla verde</option><option value="#FF00FF">Pantalla morada (magenta)</option><option value="#0000FF">Pantalla azul</option><option value="custom">Otro color</option>${o.tab!=='stingers'?'<option value="tunnel">Túnel animado (ajustes en «Fondo túnel»)</option>':''}</select></label></div>
      <div class="row3" data-xs="custom"><label>Ancho (px)<input type="number" data-x="cw" min="64" max="7680" step="2"></label><label>Alto (px)<input type="number" data-x="ch" min="64" max="7680" step="2"></label><p class="hint">Personalizado: este tamaño manda sobre el formato 16:9 / 9:16 / 1:1.</p></div>
      <div class="row3"><label data-xs="bgc">Color de fondo<input type="color" data-x="bgc"></label>
        <label data-xs="fmt">Formato transparente<select data-x="fmt">${FMT_OPTS}</select></label></div>
      <details class="context-help"><summary aria-label="Ayuda sobre formatos de salida" title="Qué formato elegir">?</summary><p>${o.overlayEditor?'Usa MOV con alfa y un lienzo transparente para superponer el clip. Para MP4, elige un fondo de salida. PNG guarda el fotograma actual. En Windows puedes arrastrar el archivo desde Descargas de WebView2 a tu editor.':videoOnly?'MOV o ProRes con alfa conservan la transparencia. Para MP4, elige un fondo de salida. En Windows puedes arrastrar el archivo desde Descargas de WebView2 a tu editor.':'MOV o ProRes con alfa conservan la transparencia. MP4 usa el fondo seleccionado. El HTML de OBS se abre como fuente de navegador y, si activas el calendario, incluye una copia de las fechas.'}</p></details>
      <details class="editor-section"><summary>Ajustes avanzados de video</summary><div class="qrow" data-qual="1"></div></details>
      ${o.adaptFormat?formatCopyHTML():''}
      <div class="btnrow"><button class="go" id="${id('exp')}">Exportar video</button>${exportShelfOn?`<button type="button" id="${id('expQuick')}" title="Usar la última carpeta de video y elegir un nombre disponible">Exportar rápido</button>`:''}<button id="${id('png')}">PNG fijo</button><button id="${id('wav')}">Solo el audio (.wav)</button><button id="${id('list')}"${o.overlayEditor?' hidden':''}>Añadir a la Lista</button>${extraButtons(false)}</div>
      ${videoOnly?'<div hidden>':''}<h3>OBS</h3>
      <div class="row3"><label>Repetir cada (min)<input type="number" data-x="obsEvery" min="0" max="180"></label><label>Primera vez a los (min)<input type="number" data-x="obsFirst" min="0" max="180" step="0.5"></label>
        <div class="checks"><label data-xs="crop"><input type="checkbox" data-x="crop">Recortar al contenido (MOV / PNG): solo la caja del elemento, sin lienzo vacío</label><label><input type="checkbox" data-x="obsShow">Salir al hacer visible la fuente</label><label><input type="checkbox" data-x="obsDyn">Activar calendario de festividades</label><button type="button" class="mini calendar-help" aria-label="Abrir el calendario de festividades" title="Administra las festividades activas en el calendario">?</button><label data-xs="persist"><input type="checkbox" data-x="persist">Siempre visible</label></div></div>
      <button class="go" id="${id('obs')}">Descargar para OBS (.html)</button><button data-kitlink="${o.tab}" title="Programa de PC: un enlace fijo para OBS que se actualiza solo al cambiar los ajustes">🔗 Enlace en vivo para OBS</button>
      <p class="hint" id="${id('xhint')}"></p>${videoOnly?'</div>':''}<p class="status" id="${id('st')}" role="status"></p></fieldset>${o.tab==='motion'?'':'</details>'}</div>`;
  $(id('temas')).innerHTML=themeChipsHTML();
  if(o.groups){
    const category=$(id('category')), kinds=$(id('kinds'));
    const showGroup=()=>kinds.querySelectorAll('[data-kind]').forEach(button=>{
      button.hidden=!o.groups[category.selectedIndex][1].includes(button.dataset.kind);
    });
    category.addEventListener('change',()=>{
      showGroup();
      kinds.querySelector('button:not([hidden])')?.click();
    });
    K.syncCategory=()=>{
      category.selectedIndex=Math.max(0,o.groups.findIndex(([,kinds])=>kinds.includes(st.kind)));
      showGroup();
    };
  }
  const LAY=[{k:'aspect',t:'select',label:'Formato del lienzo',opts:Object.entries(ASPECTS)},{k:'posV',t:'select',label:'Posición vertical',opts:Object.entries(POS_V)},{k:'posH',t:'select',label:'Posición horizontal',opts:Object.entries(POS_H)},
    {k:'offX',t:'number',label:'Mover en X (px)',step:1},{k:'offY',t:'number',label:'Mover en Y (px)',step:1},{k:'scale',t:'range',label:'Tamaño',min:0.4,max:2.5,step:0.05},
    {k:'fxSize',t:'range',label:'Tamaño de los efectos',min:0,max:100,step:5,unit:' %'},{k:'fxGlow',t:'range',label:'Intensidad del brillo/aura',min:0,max:150,step:5,unit:' %'},
    {k:'card',t:'select',label:'Tarjeta',opts:[['dark','Oscura'],['light','Clara']]},{k:'font',t:'select',label:'Fuente',opts:KIT_FONTS.map(f=>[f,f])},
    {k:'d3',t:'select',label:'3D (perspectiva real)',opts:D3_MODES},{k:'d3Int',t:'range',label:'Intensidad del 3D',min:20,max:200,step:5,unit:' %'},
    {k:'h_anim',t:'h',label:'Animación de entrada y salida'},{k:'aIn',t:'select',label:'Entrada',opts:ANIM_IN},{k:'aOut',t:'select',label:'Salida (la misma al revés)',opts:ANIM_IN},
    {k:'aEase',t:'select',label:'Curva',opts:ANIM_EASE},{k:'aDir',t:'select',label:'Dirección',opts:ANIM_DIR},{k:'aInt',t:'range',label:'Intensidad',min:0,max:200,step:5,unit:' %'},{k:'aLen',t:'range',label:'Duración de la entrada/salida',min:0.2,max:2,step:0.05,unit:' s'}];
  const audio=document.createElement('div');
  audio.id=id('snds'); audio.dataset.audioTab=o.tab; audio.hidden=true;
  $('pvAudioEditors').append(audio);
  const counterAudio=o.tab==='contador'?new Set(['tick','f_tick','tickW','endS','f_end','vol']):new Set();
    // ---------- pintar / rellenar ----------
  K.render=()=>{ const c=K.cfg(), E=el();
    if(o.kinds.length>1){ document.querySelectorAll(P('kinds')+' .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===st.kind)); say(id('khint'),E.hint||''); }
    say(id('warn'), o.warn?o.warn(kitResolve(c)):''); say(id('info'), o.info?o.info(kitResolve(c)):'');
    K.syncCategory?.();
    $(id('form')).innerHTML=(E.fields||[]).filter(f=>!counterAudio.has(f.k)&&(!f.show||f.show(c))).map(f=>fieldHTML(f,c)+(f.hint?`<p class="hint">${esc(f.hint)}</p>`:'')).join('');
    o.renderContent?.($(id('form')),c,K.cfg,fieldHTML,sndHTML);
    const lc=Object.assign({},c,{posV:posV(c.pos),posH:posH(c.pos)}), lay=LAY.filter(f=>!(E.noLayout||[]).includes(f.k)&&!(o.tab==='contador'&&/^fx/.test(f.k)));
    const animHas=f=>f.k==='h_anim'||/^a(In|Out|Ease|Dir|Int|Len)$/.test(f.k);
    const layValues=Object.fromEntries(Object.entries(lc).map(([key,value])=>['L_'+key,value]));
    const layoutHTML=fields=>fields.map(f=>fieldHTML({...f,k:'L_'+f.k},layValues)).join('');
    const anim=$(id('anim'));
    if(anim) anim.innerHTML=layoutHTML(lay.filter(f=>f.k!=='h_anim'&&animHas(f)));
    $(id('lay')).innerHTML=layoutHTML(anim?lay.filter(f=>!animHas(f)):lay)+(o.overlayEditor?'':'<p class="hint">X/Y en píxeles de 1080p (se escalan solos a 1440p y 4K). Tamaño 100 % = el normal.</p>');
    if(anim) anim.parentElement.hidden=!!o.overlayEditor||!anim.children.length;
    const tnc=Object.assign({},c,{bg:st.exp.bg}), tnOn=tnActive(tnc); $(id('tnset')).hidden=!tnOn;   // v4.6: panel del túnel solo cuando se usa
    if(tnOn){ $(id('tn')).innerHTML=TN_FIELDS.filter(f=>!(f.k==='tn_loop'&&(c.loopLen&&c.bgMode==='tunnel'))&&(!f.show||f.show(c))).map(f=>fieldHTML(f,c)).join(''); say(id('tninfo'),tnInfo(c,c.bgMode==='tunnel'&&c.loopLen?c.loopLen:tnLoopOf(c))); }
    root.querySelectorAll('[data-extra]').forEach(b=>{ const x=o.extra[+b.dataset.extra]; b.hidden=!!(x.show&&!x.show(c)); });
    const previewRow=root.querySelector('[data-extra]')?.parentElement;
    if(previewActions&&previewRow) previewRow.hidden=!previewRow.querySelector('button:not([hidden])');
    if(counterAudio.size){
      audio.innerHTML='<input type="range" data-f="vol" data-audio-volume="main" aria-label="Volumen del contador" min="0" max="100" step="1" value="'+ (+c.vol) +'">'+
        (E.fields||[]).filter(f=>counterAudio.has(f.k)&&f.k!=='vol'&&(!f.show||f.show(c))).map(f=>fieldHTML(f,c)).join('')+
        '<div class="pv-audio-tests"><button data-ptest="tick">▶ Tic</button><button data-ptest="tickW">▶ Aviso</button><button data-ptest="end">▶ Final</button></div>';
    } else audio.innerHTML=E.noSoundPanel?'':sndHTML(c);
    audio.querySelectorAll('select[data-snd]').forEach(s=>{ s.value=c['s_'+s.dataset.snd]||'auto'; });
    if(curTab===o.tab) syncPreviewAudio();
    document.querySelectorAll(P('temas')+' .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===(c.tema||'none')));
    const opaque=E.opaque&&E.opaque(kitResolve(c));
    const selectedProfile=videoProfileKey(st.exp);
    const profile=opaque?'standard':selectedProfile;
    root.querySelectorAll('[data-x]').forEach(x=>{ const v=st.exp[x.dataset.x]; if(x.type==='checkbox') x.checked=!!v; else x.value=x.dataset.x==='profile'?profile:v; });
    root.querySelector('[data-x=profile]').disabled=!!opaque;
    say(id('profileHint'),EXPORT_PROFILES[profile].hint);
    root.querySelector('[data-xs=bgc]').hidden=st.exp.bg!=='custom'; root.querySelector('[data-xs=custom]').hidden=st.exp.res!=='custom'; root.querySelector('[data-xs=fmt]').hidden=st.exp.bg!=='alpha';
    root.querySelector('[data-xs=persist]').hidden=!E.persistable||!!(o.tab==='stream'&&(E.alwaysOn||c.displayMode)); root.querySelector('[data-xs=crop]').hidden=!!(E.full||o.tab==='contador'||st.exp.bg!=='alpha');
    $(id('exp')).textContent=(E.opaque&&E.opaque(kitResolve(c)))?'Exportar video MP4 (con su fondo)':st.exp.bg==='tunnel'?'Exportar MP4 con fondo túnel':st.exp.bg!=='alpha'?'Exportar MP4 con fondo de color':FMT_BTN[st.exp.fmt]||'Exportar MOV transparente';
    qualPanel(root.querySelector('[data-qual]')); imgWarn(id('warn'),kitResolve(c),dimsK(c));
    say(id('xhint'),(E.obsHint?E.obsHint+' ':'')+'OBS: Fuente de navegador → Archivo local → ancho y alto de tu lienzo → "Controlar audio mediante OBS". '+(o.tab==='stream'?'Prueba con la guía de cada herramienta.':'Al final de la ruta, #test lo saca al instante.'));
    K.listPresets(); K.dirty=true; if(curTab===o.tab){ K.prevAspect(); } };
  K.prevAspect=()=>{
    const c=K.cfg(), scale=o.previewScale?.(c);
    const [w,h]=st.exp.res==='custom'||/^v/.test(st.exp.res)?dimsK(c):[0,0];
    setPreviewAspect(c.aspect,w,h,o.previewLimit,scale);
  };
  // ---------- trabajo para la vista previa y las exportaciones ----------
  K.job=(bg)=>{ if(!K.dirty && K._job && bg===undefined) return K._job; const c=kitResolve(K.cfg()); c.bg=bg!==undefined?bg:st.exp.bg; c.bgc=st.exp.bgc; c._photo=Object.hasOwn(c,'img_projectPhoto')?ASSET_IMGS[c.img_projectPhoto]||null:photo; if(bg===undefined){ c._live=true; if(o.tab==='stream'&&c.kind==='prediccion') c._predictionPreview=true; }
    const ub={}; (el().sounds||[]).forEach(([e])=>{ if(c['s_'+e]==='file'&&c['f_'+e]&&audCache[c['f_'+e]]) ub[e]=audCache[c['f_'+e]]; });
    o.attachMedia?.(c);
    const j={cfg:c,ub}; if(bg===undefined){ K._job=j; K.dirty=false; } return j; };
  K.loadAssets=async()=>{ const c=K.cfg(); await kitLoadImgs(c);
    for(const [e] of el().sounds||[]){ const k2=c['f_'+e]; if(c['s_'+e]==='file'&&k2&&!audCache[k2]){ try{ audCache[k2]=await getAC().decodeAudioData(await (await fetch(assetGet(k2))).arrayBuffer()); }catch(err){} } } await o.loadMedia?.(c); K.dirty=true; };
  // ---------- eventos ----------
  const num=(f,v)=>f&&['number','range'].includes(f.t)?(+v||0):v;
  const fOf=k2=>(el().fields||[]).concat(TN_FIELDS).find(f=>f.k===k2);
  function selectCreative(title,kinds,apply){
    const kind=st.kind, scope=projectEditorKey(KEY);
    openCreativePicker(title,kinds,async item=>{
      if(curTab!==o.tab||st.kind!==kind||projectEditorKey(KEY)!==scope) throw new Error('El editor cambió. Vuelve a elegir el recurso.');
      if(!assetGet(item.asset)) throw new Error('El archivo guardado no está disponible.');
      await apply(item);
      await K.loadAssets();
      if(curTab===o.tab) replay();
    });
  }
  for(const target of [root,audio]) target.addEventListener('input',e=>{ const t=e.target;
    if(t.dataset.f){ const k2=t.dataset.f;
      if(k2.startsWith('L_')){ const k3=k2.slice(2); if(k3==='posV'||k3==='posH'){ const c=K.cfg(); setC('pos',posOf(k3==='posV'?t.value:posV(c.pos),k3==='posH'?t.value:posH(c.pos))); }
        else setC(k3, ['offX','offY','scale','fxSize','fxGlow','aInt','aLen'].includes(k3)?(+t.value||0):t.value); if(['aIn','aOut','aEase','aDir'].includes(k3)) replay(); if(k3==='aspect') K.prevAspect(); if(k3==='font') ensureFont([t.value]);
        const rv=root.querySelector(`[data-rv="${k2}"]`); if(rv) rv.textContent=t.value; return; }
      const f=fOf(k2); setC(k2, f&&f.t==='check'?t.checked:num(f,t.value)); if(o.warn) say(id('warn'),o.warn(kitResolve(K.cfg()))); if(o.info) say(id('info'),o.info(kitResolve(K.cfg()))); if(/^tn_/.test(k2)&&$(id('tninfo'))){ const c3=K.cfg(); say(id('tninfo'),tnInfo(c3,c3.bgMode==='tunnel'&&c3.loopLen?c3.loopLen:tnLoopOf(c3))); } const rv=root.querySelector(`[data-rv="${k2}"]`); if(rv) rv.textContent=t.value+(f&&f.unit||'');
      if(f&&(f.rerender||f.t==='select'||f.t==='check')) K.render(); return; }
    if(t.dataset.rows){ const k2=t.dataset.rows, i=+t.closest('tr').dataset.ri, rows=cloneJ(K.cfg()[k2]||[]); const cl=fOf(k2).cols.find(x=>x.k===t.dataset.c);
      rows[i][t.dataset.c]=cl.t==='check'?t.checked:cl.t==='number'?(+t.value||0):t.value; setC(k2,rows); return; }
    if(t.dataset.vol){ setC('v_'+t.dataset.vol,+t.value); return; }
    if(t.dataset.x){
      const x=t.dataset.x;
      st.exp[x]=t.type==='checkbox'?t.checked:(['obsEvery','obsFirst','cw','ch'].includes(x)?+t.value:t.value);
      if(x==='profile') setVideoProfile(st.exp,t.value);
      if(x==='fmt'||x==='bg') st.exp.profile=videoProfileKey(st.exp);
      save();
      if(['profile','bg','fmt','res','cw','ch','crop'].includes(x)) K.render();
    } });
  for(const target of [root,audio]) target.addEventListener('change',e=>{ const t=e.target;
    if(t.hasAttribute('data-format-target')) t.closest('.format-copy').querySelector('[data-format-custom]').hidden=t.value!=='custom';
    if(t.dataset.snd){ const ev=t.dataset.snd; if(t.value==='file'){ K.sndFor=ev; $(id('sfile')).click(); t.value=K.cfg()['s_'+ev]||'auto'; return; } setC('s_'+ev,t.value); K.render(); }
    if(t.type==='checkbox'&&(t.dataset.f||t.dataset.x||t.dataset.rows)) t.dispatchEvent(new Event('input',{bubbles:true}));
    if(t.type==='color'&&t.dataset.f&&(fOf(t.dataset.f)||{}).t==='tcol') K.render(); });
  K.openKind=async kind=>{ st.kind=kind; save(); K.render(); await K.loadAssets(); if(curTab===o.tab) replay(); };
  K.applyTheme=theme=>{ setC('tema',theme); const T=THEMES[theme]; if(T?.font&&KIT_FONTS.includes(T.font)) setC('font',T.font); K.render(); replay(); };
  for(const target of [root,audio]) target.addEventListener('click',async e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.hasAttribute('data-format-save')){
      const panel=b.closest('.format-copy'), status=panel.querySelector('[data-format-status]');
      try{
        if(busy) throw new Error('Espera a que termine la exportación.');
        const name=formatCopy(K,panel);
        $(id('psel')).value=name;
        status.textContent=`Copia guardada en Mis presets: ${name}.`;
      }catch(error){ status.textContent=errTxt(error); }
      return;
    }
    if(b.dataset.kind){ await K.openKind(b.dataset.kind); return; }
    if(b.dataset.t){ K.applyTheme(b.dataset.t); return; }
    const rk=b.dataset.rowadd||b.dataset.rowdel||b.dataset.rowup||b.dataset.rowdown;
    if(rk){ const f=fOf(rk), rows=cloneJ(K.cfg()[rk]||[]), i=b.closest('tr')?+b.closest('tr').dataset.ri:-1;
      if(b.dataset.rowadd) rows.push(Object.fromEntries(f.cols.map(cl=>[cl.k,cl.t==='check'?true:cl.t==='number'?0:cl.t==='select'?cl.opts[0][0]:'']))); else if(b.dataset.rowdel) rows.splice(i,1);
      else if(b.dataset.rowup&&i>0) [rows[i-1],rows[i]]=[rows[i],rows[i-1]]; else if(b.dataset.rowdown&&i<rows.length-1) [rows[i+1],rows[i]]=[rows[i],rows[i+1]];
      setC(rk,rows); K.render(); return; }
    if(b.dataset.tcreset){ setC(b.dataset.tcreset,''); K.render(); return; }   // v4.6: volver al color del tema
    if(b.dataset.tool!==undefined){ o.tools[+b.dataset.tool].run(K); return; }
    if(b.dataset.libraryImage||b.dataset.librarySound||b.dataset.libraryAudio||b.hasAttribute('data-library-font')){
      const field=b.dataset.libraryImage?{t:'image',k:b.dataset.libraryImage}:
        b.dataset.librarySound?{t:'sound',k:b.dataset.librarySound}:
        b.dataset.libraryAudio?fOf(b.dataset.libraryAudio):{t:'fontfile'};
      const kinds=field.t==='image'?CREATIVE_IMAGES:[field.t==='fontfile'?'font':'sound'];
      selectCreative('Elegir recurso',kinds,item=>creativeSetField(K,field,item));
      return;
    }
    if(b.dataset.aud){ K.audFor=b.dataset.aud; afile.click(); return; }
    if(b.dataset.fontup){ ffile.click(); return; }
    if(b.dataset.extra!==undefined){ const x=o.extra[+b.dataset.extra]; await K.loadAssets(); x.run(K, kitResolve(Object.assign(K.cfg(),{_photo:photo}))); return; }
    if(b.dataset.img){ K.imgFor=b.dataset.img; K.pickImage(); return; }
    if(b.dataset.noimg){ setC(b.dataset.noimg,''); assetGC(); K.render(); return; }
    if(b.dataset.ptest){ const j=K.job(), channel=b.dataset.ptest; unlockTabAudio().then(()=>{ if(curTab!==o.tab) return; const buf=bufFor(j.cfg,j.ub,channel); if(buf) playNow(buf,+j.cfg['v_'+channel],1,previewSoundKey(channel)); }); return; } });
  const ifile=document.createElement('input'); ifile.type='file'; ifile.accept='image/*'; ifile.hidden=true; root.appendChild(ifile);
  K.pickImage=()=>ifile.click();
  const afile=document.createElement('input'); afile.type='file'; afile.accept='audio/*'; afile.hidden=true; root.appendChild(afile);
  afile.addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!K.audFor) return; const r=new FileReader();
    r.onload=async()=>{ try{ const k2=assetPut(r.result), fd=fOf(K.audFor); setC(K.audFor,k2); setC('n_'+K.audFor,f.name); if(fd&&fd.sets) setC(fd.sets,'custom'); assetGC(); await K.loadAssets(); K.render(); }
      catch(err){ say(id('st'),'No se pudo guardar el sonido: '+err.message); } }; r.readAsDataURL(f); });
  const ffile=document.createElement('input'); ffile.type='file'; ffile.accept='.ttf,.otf,.woff,.woff2'; ffile.hidden=true; root.appendChild(ffile);
  ffile.addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; const r=new FileReader();
    r.onload=async()=>{ try{ const name=f.name.replace(/\.[^.]+$/,'').replace(/["\\]/g,''), k2=assetPut(r.result); await registerFont(name,r.result); setC('fontFile',k2); setC('fontName',name); setC('fuente',name); assetGC(); K.render(); }
      catch(err){ say(id('st'),'No se pudo usar esa fuente: '+err.message); } }; r.readAsDataURL(f); });
  ifile.addEventListener('change',async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!K.imgFor) return;
    try{ const r=await imgFileAsset(f,(fOf(K.imgFor)||{}).maxPx||1024,o.tab==='carteles'); setC(K.imgFor,r.k); assetGC(); K.render(); if(r.anim) say(id('st'),`Imagen animada: ${r.anim.frames.length} fotogramas (${(r.anim.total/1000).toFixed(1)} s en bucle).`); }
    catch(err){ say(id('st'),'No se pudo usar esa imagen: '+err.message); } });
  $(id('sfile')).addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!K.sndFor) return; const r=new FileReader();
    r.onload=async()=>{ try{ const k2=assetPut(r.result); setC('f_'+K.sndFor,k2); setC('n_'+K.sndFor,f.name); setC('s_'+K.sndFor,'file'); assetGC(); await K.loadAssets(); K.render(); }
      catch(err){ say(id('st'),'No se pudo guardar el sonido: '+err.message); } }; r.readAsDataURL(f); });
  // ---------- presets ----------
  const presetsK=()=>{ try{ return JSON.parse(localStorage.getItem(PKEY)||'{}')||{}; }catch(e){ return {}; } };
  K.presets=presetsK;
  K.savePresetCopy=(label,cfg,exp)=>{
    const called=presetsK();
    let name=label, count=2;
    while(Object.hasOwn(called,name)) name=`${label} (${count++})`;
    called[name]={kind:cfg.kind,cfg:cloneJ(cfg),...(exp?{exp:cloneJ(exp)}:{})};
    localStorage.setItem(PKEY,JSON.stringify(called));
    K.listPresets();
    return name;
  };
  K.listPresets=()=>{ const p=presetsK(), names=Object.keys(p).sort((a,b)=>a.localeCompare(b));
    $(id('psel')).innerHTML=names.length?names.map(n=>`<option value="${esc(n)}">${esc(n)} · ${esc((ELEMENTS[p[n].kind]||{label:'?'}).label)}</option>`).join(''):'<option value="">(todavía no hay presets)</option>';
    $(id('pload')).disabled=$(id('pdel')).disabled=!names.length; };
  const exportPanel=root.querySelector('.editor-export');
  if(exportPanel){
    const status=$(id('st'));
    status.classList.add('wide');
    exportPanel.after(status);
  }
  $(id('psave')).addEventListener('click',()=>{ const n=$(id('pname')).value.trim(); if(!n){ say(id('st'),'Escribe un nombre para el preset.'); return; }
    const p=presetsK(), exp=o.presetExport||(p[n]?.exp&&o.adaptFormat)?cloneJ(st.exp):null;
    p[n]={kind:st.kind,cfg:cloneJ(st.cfgs[st.kind]||{}),...(exp?{exp}:{})}; try{ localStorage.setItem(PKEY,JSON.stringify(p)); say(id('st'),`Preset "${n}" guardado.`); }catch(e){ say(id('st'),'No se pudo guardar: '+e.message); } K.listPresets(); });
  K.loadPreset=async n=>{
    const p=presetsK()[n];
    if(!p||!o.kinds.includes(p.kind)) return;
    st.cfgs[p.kind]=cloneJ(p.cfg);
    if(p.exp&&(o.adaptFormat||o.presetExport)){
      for(const key of [...Object.keys(KIT_EXP),'profile','crop']) if(Object.hasOwn(p.exp,key)) st.exp[key]=p.exp[key];
      $(id('pname')).value=n;
    }
    await K.openKind(p.kind);
    say(id('st'),`Preset "${n}" cargado.`);
  };
  $(id('pload')).addEventListener('click',()=>K.loadPreset($(id('psel')).value));
  $(id('pdel')).addEventListener('click',()=>{ const n=$(id('psel')).value; if(!n||!confirm(`¿Borrar el preset "${n}"?`)) return; const p=presetsK(); delete p[n]; try{ localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} assetGC(); K.listPresets(); });
  K.refs=set=>{ Object.values(st.cfgs).forEach(c=>cfgRefs(c,set)); Object.values(projectRead(KEY,{}).cfgs||{}).forEach(c=>cfgRefs(c,set)); Object.values(presetsK()).forEach(p=>cfgRefs(p.cfg,set)); };
  // ---------- exportar ----------
  const dimsK=c=>canvasDims(st.exp.res,c.aspect,st.exp.cw,st.exp.ch); K.dims=dimsK;
  K.fname=c=>`${elOf(c).name(c).split('_').map(s=>plain(s)).filter(Boolean).join('_')||o.tab}`;
  // las escenas con fondo propio no necesitan transparencia: van en MP4 (un MOV a pantalla completa ocuparía cientos de MB)
  $(id('exp')).addEventListener('click',()=>K.exportVideo());
  $(id('expQuick'))?.addEventListener('click',()=>K.exportVideo(false,true));
  K.exportVideo=(alphaMov=false,quick=false)=>{ const c0=K.cfg(), [W,H]=dimsK(c0), fps=+st.exp.fps, opq=!alphaMov&&!!(elOf(c0).opaque&&elOf(c0).opaque(kitResolve(c0))), fmt=alphaMov?'mov':(opq||st.exp.bg!=='alpha')?'mp4':st.exp.fmt;
    const cutTag=elOf(c0).cutName?elOf(c0).cutName(kitResolve(c0),fps):elOf(c0).cut?`_cut${Math.round(elOf(c0).cut(kitResolve(c0))*fps)}`:'';   // fotograma de corte del stinger (OBS / Premiere)
    const cropTag=(st.exp.crop&&!opq&&st.exp.bg==='alpha'&&o.tab!=='contador')?'_recorte':'';
    run(`${K.fname(c0)}${cutTag}${cropTag}_${W}x${H}_${fps}fps_${opq?'fondo.mp4':fmt==='mp4'?(st.exp.bg==='tunnel'?'tunel.mp4':'croma.mp4'):fmtTail(fmt)}`, async name=>{
      await K.loadAssets(); const j=K.job(fmt==='mp4'&&!opq?st.exp.bg:'alpha'); o.checkMedia?.(j.cfg); await ensureFont([j.cfg.font]); const D=elDur(j.cfg);
      const crop=(st.exp.crop&&fmt!=='mp4'&&o.tab!=='contador')?cropRect(j.cfg,W,H):null;
      const blob=await renderVideo(name,[{job:j,t0:0,D}],D,fmt,frameProg(fmt==='zip'?'Renderizando ':'Codificando '),{dims:[W,H],fps,crop,streamMOV:videoOnly||elOf(c0).streamMOV});
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(name,blob); },{quick}); };
  $(id('png')).addEventListener('click',()=>{ const c0=K.cfg(), [W,H]=dimsK(c0), frameTime=o.stillTime?.();
    run(`${K.fname(c0)}${(st.exp.crop&&st.exp.bg==='alpha'&&o.tab!=='contador'&&!elOf(c0).full)?'_recorte':''}_${W}x${H}.png`, async name=>{ await K.loadAssets(); const j=K.job(); o.checkMedia?.(j.cfg); await ensureFont([j.cfg.font]); const oc=new OffscreenCanvas(W,H);
      elDraw(oc.getContext('2d'),W,H,frameTime??elOf(j.cfg).still(j.cfg),j.cfg,j.cfg.bg==='alpha'); const cr=(st.exp.crop&&j.cfg.bg==='alpha'&&o.tab!=='contador')?cropRect(j.cfg,W,H):null;
      let out=oc; if(cr){ out=new OffscreenCanvas(cr.w,cr.h); out.getContext('2d').drawImage(oc,cr.x,cr.y,cr.w,cr.h,0,0,cr.w,cr.h); }
      await deliver(name, await out.convertToBlob({type:'image/png'})); }); });
  $(id('wav')).addEventListener('click',()=>{ const j=K.job(); if(!o.loadMedia&&!events(j).length){ say(id('st'),'Este elemento no tiene sonidos activados.'); return; }
    run(`${K.fname(j.cfg)}_audio.wav`, async n=>{ if(o.loadMedia) await K.loadAssets(); const job=o.loadMedia?K.job():j;
      o.checkMedia?.(job.cfg);
      const mixed=await mixAudio([{job,t0:0}],elDur(job.cfg));
      if(!mixed) throw new Error('Añade una pista de audio audible dentro de la composición.');
      await deliver(n,toWav(mixed)); }); });
  K.snapshot=(kind=st.kind)=>{ const full=cloneJ(K.cfg(kind)), E=ELEMENTS[kind], snd={};
    const rs=kitResolve(Object.assign({},full)); (E.sounds||[]).forEach(([e])=>{ if(rs['s_'+e]==='file'&&rs['f_'+e]) snd[e]={k:rs['f_'+e],n:rs['n_'+e]||'propio'}; });
    const savedPhoto=E.usesPhoto?.(full)?full.img_projectPhoto??assetPut(photoURL):null;
    return {cfg:full, photo:savedPhoto, snd}; };
  $(id('list')).addEventListener('click',()=>{ try{ const sn=K.snapshot(); addRow(sn, `${TAB_INFO[o.tab][0]} · ${elOf(sn.cfg).label}`); say(id('st'),'Añadido a la Lista (pestaña Suscripción, panel Lista). Puedes mezclarlo con botones y otros elementos.'); }
    catch(e){ say(id('st'),e.message); } });
  $(id('obs')).addEventListener('click',()=>{ const sn=K.snapshot(), c=sn.cfg, E=elOf(c); if(st.exp.bg==='tunnel'&&!E.tunnel) c.bg='tunnel';   // v4.6: el túnel también en OBS
    run(`${K.fname(c)}_OBS.html`, async n=>{ const rows=obsRows([sn]);
      await deliver(n, obsHTML(rows,{id:'kit_'+o.tab+'_'+st.kind,mode:'order',every:+st.exp.obsEvery||0,first:+st.exp.obsFirst||0,once:false,onShow:!!st.exp.obsShow,dyn:!!st.exp.obsDyn,
        persist:!!(E.persistable&&(st.exp.persist||E.alwaysOn)), live:!!E.live})); }); });
  K.hook=async()=>{ K.prevAspect(); await K.loadAssets(); ensureFont([K.cfg().font]); };
  K.o=o; KIT[o.tab]=K; window.__kit=Object.assign(Object.create(KIT),{KIT,kitResolve}); TAB_HOOKS[o.tab]=K.hook; TAB_READY.add(o.tab); TAB_PREVIEW.add(o.tab);
  if(o.videoOnly) $(id('list')).hidden=true;
  else TAB_LISTA.add(o.tab);
  K.render(); return K;
}
// filas (snapshots) → datos para el .html de OBS: cfg resuelta + sonidos propios como data URL
function obsRows(snaps){ return snaps.map(sn0=>{ const sn=asSnap(sn0), snd={}; Object.entries(sn.snd||{}).forEach(([e,v])=>{ const u=assetGet(v.k); if(u) snd[e]=u; });
  const c=Object.assign({},(sn.cfg.kind&&sn.cfg.kind!=='sub')?{}:DEF,sn.cfg,{_photoShape:shapeFor(sn.photo)}); return {cfg:(c.kind&&c.kind!=='sub')?kitResolve(c):c, photo:sn.photo?assetGet(sn.photo):'', snd}; }); }
window.__kit=Object.assign(Object.create(KIT),{KIT,kitResolve}); window.__kitResolve=kitResolve;   // para las pruebas automáticas
