// ---------- interfaz ----------
const EVS = [['in','Entrada'],['click','Clic'],['bell','Campana']];
const LIB = {none:'Ninguno',click:'Clic suave',mouse:'Clic de mouse',tick:'Tic',pop:'Pop',bell:'Campana',ding:'Ding',chime:'Campanita doble',whoosh:'Whoosh',swoosh:'Swoosh corto',file:'Mi archivo…'};
Object.entries(SND).forEach(([k2,v])=>{ LIB[k2]=v[2]; });
const LIBG = [['Básicos',['none','click','mouse','tick','pop','bell','ding','chime','whoosh','swoosh']],['Sonidos de los temas',Object.keys(SND)],['Propio',['file']]];
const sndOpts = LIBG.map(([g,ks])=>`<optgroup label="${g}">${ks.map(k2=>`<option value="${k2}">${esc(LIB[k2])}</option>`).join('')}</optgroup>`).join('');
$('snds').innerHTML = EVS.map(([e,l])=>`<div class="snd"><label>${l}<select id="s_${e}">${sndOpts}</select></label>
  <input type="range" id="v_${e}" data-audio-volume="${e}" aria-label="Volumen de ${l}" min="0" max="1.5" step="0.05">
  <button class="mini" data-test="${e}" aria-label="Probar sonido ${l}">▶</button>
  <input type="file" id="f_${e}" accept="audio/*" hidden><p class="fn" id="n_${e}"></p></div>`).join('');
const ids = ['d3','name','sub','btn1','btn2','theme','font','accent','dur','scale','pos','bg','bgc','res','fps','s_in','s_click','s_bell','v_in','v_click','v_bell','fmt','obsEvery','obsFirst','hito','aspect','offX','offY','fxSize','fxGlow','cw','ch'];
const keyOf = {btn1:'b1',btn2:'b2'};
const checks = ['crop','verified','bell','cursor','confetti','shadow','prevSnd','obsShow','obsDyn','countdown'];
$('subVideoProfile').innerHTML=EXPORT_PROFILE_OPTIONS;
$('subVideoProfile').addEventListener('input',event=>{ setVideoProfile(cfg,event.target.value); fill(); });
$('plats').innerHTML = Object.entries(PLAT).map(([k2,v])=>`<button class="chip" data-p="${k2}" aria-pressed="false">${v.label}</button>`).join('');
const tChip = id=>`<button class="chip tchip" data-t="${esc(id)}" aria-pressed="false"><span class="sw" style="background:${esc(swatchCss(THEMES[id]))}"></span>${esc(THEMES[id].label)}</button>`;
function themeChipsHTML(){
  return `<div class="chips">${tChip('none')}</div>` + THEME_GROUPS.map(([group,label])=>{
    const themes=Object.keys(THEMES).filter(id=>THEMES[id].group===group);
    return themes.length?`<p class="tgl">${esc(label)}</p><div class="chips">${themes.map(tChip).join('')}</div>`:'';
  }).join('');
}
$('temas').innerHTML = themeChipsHTML();
function fill(){
  ids.forEach(i=>{ $(i).value = cfg[keyOf[i]||i]; });
  $('posV').value = posV(cfg.pos); $('posH').value = posH(cfg.pos);
  checks.forEach(i=>{ $(i).checked = !!cfg[i]; });
  $('lDyn').checked = !!cfg.obsDyn;
  document.querySelectorAll('#plats .chip').forEach(b=>b.setAttribute('aria-pressed', b.dataset.p===cfg.plat));
  document.querySelectorAll('#temas .chip').forEach(b=>b.setAttribute('aria-pressed', b.dataset.t===(cfg.tema||'none')));
  refresh();
}
function chromaClash(){ const T=THEMES[cfg.tema]; if(!T||cfg.tema==='none'||cfg.bg==='alpha') return false; const key=cfg.bg==='custom'?cfg.bgc:cfg.bg;
  return [...(T.grad||[]).map(s=>s[1]),...(T.grad2||[]).map(s=>s[1]),T.done].some(c2=>c2 && safeCol(c2,key)!==c2); }
function refresh(){
  { const cu=cfg.res==='custom'||/^v/.test(cfg.res), d=cu?canvasDims(cfg.res,cfg.aspect,cfg.cw,cfg.ch):[0,0]; setPreviewAspect(cfg.aspect, d[0], d[1]); } $('customWrap').hidden=cfg.res!=='custom';
  $('fxSizeV').textContent=Math.round(cfg.fxSize)+' %'; $('fxGlowV').textContent=Math.round(cfg.fxGlow)+' %';
  $('durV').textContent = (+cfg.dur).toFixed(1)+' s'; $('scaleV').textContent = Math.round(cfg.scale*100)+'%';
  $('accWrap').hidden = cfg.plat!=='custom'; $('bgcWrap').hidden = cfg.bg!=='custom';
  const T = THEMES[cfg.tema]||THEMES.none;
  $('hitoWrap').hidden = cfg.tema!=='hito'; $('cdWrap').hidden = !T.countdown;
  $('temaHint').textContent = cfg.tema==='none' ? 'Sin tema: la tarjeta se ve como siempre.'
    : 'La tarjeta empieza oscura (o clara si eliges "Tarjeta: Clara") y se transforma con los colores del tema al hacer clic y otra vez en la campana. Funciona con cualquier plataforma y en todas las exportaciones. Al elegir el tema se ponen sus sonidos, pero puedes cambiarlos junto a la vista previa.';
  const stage = $('stage'); stage.style.backgroundImage = cfg.bg==='alpha'?'':'none';
  const tl = timeline(+cfg.dur, cfg.bell); $('scrub').max = tl.D;
  $('fmtWrap').hidden = cfg.bg!=='alpha'; $('cropWrap').hidden = cfg.bg!=='alpha';
  const videoProfile=videoProfileKey(cfg);
  $('subVideoProfile').value=videoProfile;
  say('subProfileHint',EXPORT_PROFILES[videoProfile].hint);
  $('export').textContent = cfg.bg!=='alpha' ? 'Exportar video MP4 con fondo de color' : (FMT_BTN[cfg.fmt]||'Exportar MOV transparente');
  $('hint').textContent = cfg.bg==='alpha'
    ? (cfg.fmt==='prores' ? EXPORT_PROFILES.premiere.hint : cfg.fmt==='webm' ? EXPORT_PROFILES.lightweight.hint : cfg.fmt==='mov' ? EXPORT_PROFILES.fidelity.hint
       : 'En Premiere: descomprime el .zip, Importar → elige el primer PNG → marca "Secuencia de imágenes". El .wav del sonido va incluido.')
    : (cfg.bg==='#FF00FF' && (cfg.plat==='tw'||cfg.plat==='custom') ? 'Ojo: tu botón es morado y el croma magenta puede comerse colores parecidos; usa pantalla verde. ' : '')
      + (chromaClash() ? 'Ojo: la tarjeta de este tema tiene colores parecidos al croma (las partículas ya se ajustan solas); mejor usa otro color de fondo. ' : '') + 'En Premiere: efecto Ultra Key y elige el color del fondo con el gotero. Para croma conviene quitar la sombra.';
  try{ const sm=imgSmall({_photo:photo},...dims()); if(sm) $('hint').textContent+=' '+sm; }catch(e){}   /* v4.4: foto pequeña para el tamaño del video */
  save();
  if(curTab==='sub') syncPreviewAudio();
}
ids.forEach(i=>$(i).addEventListener('input',()=>{ const v=$(i).value; cfg[keyOf[i]||i] = (i==='dur'||i==='scale'||i.startsWith('v_')||i.startsWith('obs')||i==='offX'||i==='offY'||i==='fxSize'||i==='fxGlow'||i==='cw'||i==='ch')?+v:v; if(i==='bg'||i==='fmt') cfg.profile=videoProfileKey(cfg); if(i.startsWith('v_')) save(); else refresh(); }));
checks.forEach(i=>$(i).addEventListener('change',()=>{ cfg[i]=$(i).checked; if(i==='obsDyn') $('lDyn').checked=cfg.obsDyn; if(i==='prevSnd') save(); else refresh(); }));
$('lDyn').addEventListener('change',()=>{ cfg.obsDyn=$('lDyn').checked; $('obsDyn').checked=cfg.obsDyn; refresh(); });
$('plats').addEventListener('click',e=>{ const b=e.target.closest('.chip'); if(!b) return; const channel=projects.channels[activeProject()?.channel];
  const previous=channelSubDefaults(channel,cfg.plat);
  const manual=channel?.name&&cfg.sub!==previous.sub&&cfg.sub!==PLAT[cfg.plat]?.sub;
  const sub=cfg.sub;
  cfg.plat=b.dataset.p; Object.assign(cfg, platDefaults(cfg.plat));
  if(channel?.name) cfg.sub=manual?sub:channelSubDefaults(channel,cfg.plat).sub; if(THEMES[cfg.tema].font) cfg.font=THEMES[cfg.tema].font; fill(); ensureFont(); });
$('font').addEventListener('change', ()=>ensureFont());

// ---------- temas ----------
function applyTema(id){
  cfg.tema=id; const T=THEMES[id], s=T.sounds||{};
  EVS.forEach(([e])=>{ if(cfg['s_'+e]!=='file') cfg['s_'+e] = s[e] || DEF['s_'+e]; }); // tus archivos propios se respetan
  cfg.font = T.font || PLAT[cfg.plat].font;
  fill(); ensureFont(); replay();
}
$('temas').addEventListener('click',e=>{ const b=e.target.closest('.chip'); if(b) applyTema(b.dataset.t); });

// ---------- foto ----------
function setPhoto(url){ photoURL=url||''; if(!url){ photo=null; $('thumb').hidden=true; $('ph').hidden=false; return; } const im=new Image(); im.onload=()=>{ photo=im; $('thumb').src=url; $('thumb').hidden=false; $('ph').hidden=true; }; im.src=url; }
$('foto').addEventListener('change',e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader();
  r.onload=()=>{ const im=new Image(); im.onload=()=>{ const S=512, cv2=document.createElement('canvas'); cv2.width=cv2.height=S; const s=Math.max(S/im.width,S/im.height);
    const c2=cv2.getContext('2d'); c2.fillStyle='#FFFFFF'; c2.fillRect(0,0,S,S); c2.drawImage(im,(S-im.width*s)/2,(S-im.height*s)/2,im.width*s,im.height*s); const url=cv2.toDataURL('image/jpeg',0.92);
    try{ localStorage.setItem(projectEditorKey('subBtnPhoto'),url); }catch(err){} setPhoto(url); }; im.src=r.result; }; r.readAsDataURL(f); });

async function ensureFont(fonts){ const fs=Array.isArray(fonts)?fonts:[cfg.font]; try{ await Promise.all([...new Set(fs)].flatMap(f=>[700,500,800].map(w=>document.fonts.load(`${w} 30px "${f}"`)))); }catch(e){} }

['posV','posH'].forEach(i=>$(i).addEventListener('input',()=>{ cfg.pos=posOf($('posV').value,$('posH').value); $('pos').value=cfg.pos; refresh(); }));
// vista previa con la forma del lienzo elegido (16:9, 9:16, 1:1)
let previewBaseWidth=1280, previewBaseHeight=720;
function setPreviewAspect(a,cw,ch,limit720,previewScale=1){ let [w,h]=canvasDims('1280',a); if(cw&&ch){ const r=Math.min(1280/cw,1280/ch); w=Math.round(cw*r); h=Math.round(ch*r); a='custom'; }
  if(limit720){ const scale=Math.min(1,(h>w?720:1280)/w,(h>w?1280:720)/h); w=Math.max(1,Math.floor(w*scale)); h=Math.max(1,Math.floor(h*scale)); }
  previewBaseWidth=Math.max(1,Math.round(w*previewScale)); previewBaseHeight=Math.max(1,Math.round(h*previewScale));
  const cv=$('cv'), st=$('stage');
  if(cv.width!==previewBaseWidth||cv.height!==previewBaseHeight){ cv.width=previewBaseWidth; cv.height=previewBaseHeight; }
  st.style.aspectRatio=`${w}/${h}`; st.dataset.aspect=a||'16:9'; }
