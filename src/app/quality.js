// v4.4: ajustes globales de calidad (Ajustes → «Calidad, márgenes y video»). localStorage chokyQuality.
// margin = margen de seguridad en % del lado corto (M0: nada se corta nunca); el resto lo usan las exportaciones (M1).
const QKEY = 'chokyQuality';
const QDEF = {margin:5, guides:false, ss:1, mblur:false, shutter:180, samples:8};
let QUAL = Object.assign({}, QDEF, (()=>{ try{ return JSON.parse(localStorage.getItem(QKEY)||'{}')||{}; }catch(e){ return {}; } })());
function qualSave(){ try{ localStorage.setItem(QKEY, JSON.stringify(QUAL)); }catch(e){} }
function qualApply(){ FIT_MARGIN = clamp((+QUAL.margin||0)/100, 0, 0.2); }
qualApply();
// texto del motor para los .html de OBS / alertas / escenas, con el margen elegido (y tus temas propios, M4)
const coreSrc = ()=>document.getElementById('core').textContent + `\n;FIT_MARGIN=${FIT_MARGIN};\n` + (typeof userThemesSrc==='function'?userThemesSrc():'');
// panel de Ajustes
{ const m=$('qMargin'), v=$('qMarginV'); if(m){ m.value=QUAL.margin; v.textContent=String(QUAL.margin).replace('.',',')+' %';
  m.addEventListener('input',()=>{ QUAL.margin=+m.value; v.textContent=String(QUAL.margin).replace('.',',')+' %'; qualSave(); qualApply(); }); } }

// ---------- v4.4 M1: fotogramas por segundo, formatos y calidad de los videos ----------
const FPS_OPTS = ['24','30','60','120'].map(f=>`<option value="${f}">${f}${f==='120'?' (cámara lenta)':''}</option>`).join('');
const FMT_OPTS = '<option value="mov">MOV con transparencia (QuickTime Animation)</option><option value="prores">ProRes 4444 con alfa (.mov)</option><option value="webm">WebM VP9 con alfa (para OBS)</option><option value="zip">Secuencia PNG (.zip)</option>';
const FMT_BTN = {mov:'Exportar MOV transparente', prores:'Exportar ProRes 4444 con alfa', webm:'Exportar WebM con alfa', zip:'Exportar secuencia PNG (.zip)'};
const EXPORT_PROFILES = {
  premiere: {label:'Edición profesional — Premiere',fmt:'prores',hint:'ProRes 4444 MOV con alfa y color 4:4:4 para edición. Requiere FFmpeg.'},
  fidelity: {label:'Máxima fidelidad',fmt:'mov',hint:'QuickTime Animation MOV. Conserva los píxeles visibles y el alfa sin pérdida. Puede ocupar mucho espacio.'},
  lightweight: {label:'Video transparente ligero',fmt:'webm',hint:'WebM VP9 con alfa para OBS y distribución. El color 4:2:0 puede suavizar bordes saturados. Requiere FFmpeg.'},
  standard: {label:'MP4 estándar',fmt:'mp4',hint:'H.264 para compartir y reproducir. Usa el fondo seleccionado.'},
  custom: {label:'Personalizado',hint:'Elige el fondo y el formato. La resolución y los FPS se aplican solo a la exportación.'}
};
const EXPORT_PROFILE_OPTIONS=Object.entries(EXPORT_PROFILES).map(([key,p])=>`<option value="${key}">${p.label}</option>`).join('');
function videoProfileKey(settings){
  const key=settings.profile;
  if(key==='standard') return settings.bg==='alpha'?'custom':key;
  if(settings.bg==='alpha'&&Object.hasOwn(EXPORT_PROFILES,key)&&EXPORT_PROFILES[key].fmt===settings.fmt) return key;
  return 'custom';
}
function setVideoProfile(settings,key){
  settings.profile=key;
  const fmt=EXPORT_PROFILES[key].fmt;
  if(fmt==='mp4'&&settings.bg==='alpha') settings.bg='#000000';
  if(fmt&&fmt!=='mp4'){ settings.fmt=fmt; settings.bg='alpha'; }
}
const fmtTail = f=>f==='prores'?'prores4444.mov':f==='webm'?'alfa.webm':f==='zip'?'transparente.zip':'transparente.mov';
const fmtExt = f=>f==='webm'?'webm':f==='zip'?'zip':f==='mp4'?'mp4':'mov';
// controles de calidad (los mismos en Ajustes y en cada panel Exportar; todos guardan en QUAL)
function qualHTML(full){ const q=QUAL; return `<div class="checks"><label><input type="checkbox" data-q="mblur" ${q.mblur?'checked':''}>Desenfoque de movimiento (solo videos)</label></div>
  <div class="row3" ${q.mblur?'':'hidden'} data-qmb="1"><label>Obturador: <b data-qv="shutter">${q.shutter}°</b><input type="range" data-q="shutter" min="0" max="360" step="15" value="${q.shutter}"></label>
    <label>Muestras por fotograma: <b data-qv="samples">${q.samples}</b><input type="range" data-q="samples" min="4" max="16" step="1" value="${q.samples}"></label></div>
  <label>Nitidez (sobremuestreo)<select data-q="ss"><option value="1" ${+q.ss!==2?'selected':''}>1× (normal)</option><option value="2" ${+q.ss===2?'selected':''}>2× (bordes más finos, tarda más)</option></select></label>
  ${full?`<div class="checks"><label><input type="checkbox" data-q="guides" ${q.guides?'checked':''}>Mostrar guías de zona segura en la vista previa (90 % acción · 80 % títulos)</label></div>`:''}`; }
function qualPanel(el,full){ if(!el) return; el.innerHTML=qualHTML(full); }
document.addEventListener('input',e=>{ const t=e.target; if(!t.dataset||!t.dataset.q) return; const k=t.dataset.q;
  QUAL[k]=t.type==='checkbox'?t.checked:(k==='ss'||k==='shutter'||k==='samples')?+t.value:t.value; qualSave();
  document.querySelectorAll(`[data-q="${k}"]`).forEach(x=>{ if(x!==t){ if(x.type==='checkbox') x.checked=!!QUAL[k]; else x.value=QUAL[k]; } });
  document.querySelectorAll(`[data-qv="${k}"]`).forEach(x=>{ x.textContent=QUAL[k]+(k==='shutter'?'°':''); });
  if(k==='mblur') document.querySelectorAll('[data-qmb]').forEach(x=>{ x.hidden=!QUAL.mblur; });
  if(k==='guides'){ const g=$('guides'); if(g) g.checked=!!QUAL.guides; } });
document.addEventListener('change',e=>{ const t=e.target; if(t.dataset&&t.dataset.q&&t.type==='checkbox') t.dispatchEvent(new Event('input',{bubbles:true})); });
// guías de zona segura (solo vista previa, nunca en los archivos)
function drawSafeGuides(x,W,H){ x.save(); x.setTransform(1,0,0,1,0,0); x.lineWidth=Math.max(1,W/960); x.setLineDash([W/120,W/160]);
  [[0.9,'rgba(80,220,255,.85)','ACCIÓN 90 %'],[0.8,'rgba(255,214,0,.9)','TÍTULOS 80 %']].forEach(([f,col,lab])=>{ const w=W*f, h=H*f, x0=(W-w)/2, y0=(H-h)/2; x.strokeStyle=col; x.strokeRect(x0,y0,w,h);
    x.fillStyle=col; x.font=`700 ${Math.max(10,W/90)}px Inter, sans-serif`; x.textBaseline='top'; x.fillText(lab,x0+6,y0+4); });
  x.setLineDash([]); x.strokeStyle='rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(W/2-W/60,H/2); x.lineTo(W/2+W/60,H/2); x.moveTo(W/2,H/2-W/60); x.lineTo(W/2,H/2+W/60); x.stroke(); x.restore(); }
// aviso si una imagen tuya es pequeña para el tamaño del video (se vería borrosa: nunca se agranda sin avisar)
function imgSmall(c,W,H){ const need=Math.round(Math.min(W,H)*0.4), out=[];
  const chk=(lab,im)=>{ const w=im&&(im.naturalWidth||im.width), h=im&&(im.naturalHeight||im.height); if(w&&h&&Math.min(w,h)<need) out.push(`${lab} (${w} × ${h} px)`); };
  Object.entries(c||{}).forEach(([k,v])=>{ if(/^img_/.test(k)&&v) chk('tu imagen «'+k.slice(4)+'»',ASSET_IMGS[v]); });
  if(c&&c._photo) chk('tu foto',c._photo);
  return out.length?`Ojo: ${out.join(', ')} es pequeña para ${W} × ${H}: se verá borrosa. Usa una de al menos ${need} px de lado.`:''; }
function imgWarn(elId,c,[W,H]){ const m=imgSmall(c,W,H); if(!m) return; const el=$(elId); if(el) el.textContent=(el.textContent?el.textContent+' ':'')+m; }
// dibujo de un fotograma con sobremuestreo (2× y reducido con buena calidad)
function ssDraw(x,W,H,t,c,alpha,ss,buffer){ if(!(ss>1)) return elDraw(x,W,H,t,c,alpha);
  const B=buffer||new OffscreenCanvas(W*ss,H*ss), bx=B.getContext('2d'); elDraw(bx,W*ss,H*ss,t,c,alpha);
  x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='copy'; x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(B,0,0,W,H); x.globalCompositeOperation='source-over'; }
// desenfoque de movimiento: media de varias muestras dentro del obturador (WebGL2 en coma flotante; si no hay, suma con 'lighter')
function mbMaker(W,H){ const cv=new OffscreenCanvas(W,H); let gl=null; try{ gl=cv.getContext('webgl2',{premultipliedAlpha:true,alpha:true,preserveDrawingBuffer:true,antialias:false}); }catch(e){}
  if(gl&&gl.getExtension('EXT_color_buffer_float')){ const sh=(t,src)=>{ const s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s); return s; };
    const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*0.5+0.5;gl_Position=vec4(p,0,1);}'));
    gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D tx;uniform float w;uniform float fl;out vec4 o;void main(){vec2 u=uv;if(fl>0.5)u.y=1.0-u.y;o=texture(tx,u)*w;}'));
    gl.linkProgram(pr);
    if(gl.getProgramParameter(pr,gl.LINK_STATUS)){ gl.useProgram(pr); const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const lp=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
      const src=gl.createTexture(), acc=gl.createTexture(), fb=gl.createFramebuffer(), U={w:gl.getUniformLocation(pr,'w'),fl:gl.getUniformLocation(pr,'fl')};
      const tp=tx=>{ gl.bindTexture(gl.TEXTURE_2D,tx); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); };
      tp(src); tp(acc); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,acc,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){ gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.viewport(0,0,W,H);
        return { kind:'gl', begin(){ gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); },
          add(canvas,w){ gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,src); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas); gl.uniform1f(U.w,w); gl.uniform1f(U.fl,1); gl.drawArrays(gl.TRIANGLES,0,3); },
          end(x){ gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindTexture(gl.TEXTURE_2D,acc); gl.uniform1f(U.w,1); gl.uniform1f(U.fl,0); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES,0,3);
            x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='copy'; x.drawImage(cv,0,0); x.globalCompositeOperation='source-over'; } }; } } }
  const A=new OffscreenCanvas(W,H), ax=A.getContext('2d');
  return { kind:'2d', begin(){ ax.setTransform(1,0,0,1,0,0); ax.globalCompositeOperation='source-over'; ax.clearRect(0,0,W,H); },
    add(canvas,w){ ax.globalCompositeOperation='lighter'; ax.globalAlpha=w; ax.drawImage(canvas,0,0); ax.globalAlpha=1; },
    end(x){ x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='copy'; x.drawImage(A,0,0); x.globalCompositeOperation='source-over'; } }; }
// instantes de las muestras de un fotograma (centradas en el fotograma, dentro del obturador)
function mbTimes(t,fps,n,shutter){ const span=shutter/360/fps, o=[]; for(let k=0;k<n;k++) o.push(Math.max(0,t+(n>1?(k/(n-1)-0.5):0)*span)); return o; }

// ---------- ffmpeg (ProRes 4444 y WebM VP9 con alfa; solo en el programa de PC) ----------
const FF_ARGS = { prores:['-c:v','prores_ks','-profile:v','4','-pix_fmt','yuva444p10le','-alpha_bits','16','-vendor','apl0','-c:a','pcm_s16le'],
  webm:['-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','0','-crf','22','-row-mt','1','-deadline','good','-cpu-used','4','-auto-alt-ref','0','-c:a','libopus','-b:a','160k'] };
const ffArgs = (fmt,src,out)=>['-y','-nostdin','-hide_banner','-loglevel','error','-threads','4','-i',src,...FF_ARGS[fmt],'-threads','4',out];
const ffCmd = (exe,args)=>[shq(exe), ...args.map(a=>WIN&&/^[-\w.:]+$/.test(a)?a:shq(a))].join(' ');
let FF = null;
async function ffFind(force){ if(FF!==null&&!force) return FF; FF=false; if(!NEU) return FF;
  const bin=WIN?'ffmpeg/ffmpeg.exe':'ffmpeg/ffmpeg';
  const cands=[]; try{ if(window.NL_PATH) cands.push(join(NL_PATH,bin)); }catch(e){} try{ if(window.NL_CWD) cands.push(join(NL_CWD,bin)); }catch(e){} cands.push('ffmpeg');
  for(const p of [...new Set(cands)]){ try{ if(p!=='ffmpeg'&&!(await exists(p))) continue; const r=await Neutralino.os.execCommand(ffCmd(p,['-nostdin','-hide_banner','-version']));
      if(r&&r.exitCode===0&&/ffmpeg version/i.test(r.stdOut||'')){ const e=await Neutralino.os.execCommand(ffCmd(p,['-nostdin','-hide_banner','-encoders'])), en=(e&&e.stdOut)||'';
        FF={path:p, ver:((r.stdOut||'').match(/ffmpeg version (\S+)/)||[])[1]||'?', prores:/prores_ks/.test(en), vp9:/libvpx-vp9/.test(en), bundled:p!=='ffmpeg'}; return FF; } }catch(e){} }
  return FF; }
async function ffTempDir(){
  const tmp=await Neutralino.os.getPath('temp');
  if(!tmp) throw new Error('No se encontró la carpeta temporal.');
  const prefix=join(tmp,'choky-ffmpeg-');
  if(WIN){
    // La carpeta hereda la ACL de la ubicación temporal de Windows.
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,'0')).join('');
    const dir=prefix+id;
    await Neutralino.filesystem.createDirectory(dir);
    return dir;
  }
  // mktemp crea el directorio privado de forma atómica antes de escribir datos.
  const r=await Neutralino.os.execCommand(`mktemp -d -- ${shq(prefix+'XXXXXXXXXXXX')}`);
  const dir=(r.stdOut||'').replace(/\n$/,'');
  if(r.exitCode!==0 || !dir.startsWith(prefix) || !/^[a-z0-9]{12}$/i.test(dir.slice(prefix.length))){
    throw new Error('No se pudo crear una carpeta temporal privada para FFmpeg.');
  }
  return dir;
}
async function ffRemoveTemp(dir){
  for(const name of ['input.mov','output.mov','output.webm']){
    try{ await Neutralino.filesystem.remove(join(dir,name)); }catch(e){}
  }
  try{ await Neutralino.filesystem.remove(dir); }catch(e){}
}
async function ffConvert(input,fmt){ const F=await ffFind();
  if(!F) throw new Error(NEU?`no encuentro ffmpeg (ni en la carpeta «ffmpeg» junto al programa ni instalado en ${LINUX?'Linux':'Windows'}). Usa «MOV con transparencia» o instala ffmpeg.`:'ProRes y WebM solo se crean en el programa de PC (necesita ffmpeg). Aquí usa «MOV con transparencia».');
  if(fmt==='prores'&&!F.prores) throw new Error('tu ffmpeg no tiene el codificador ProRes (prores_ks).'); if(fmt==='webm'&&!F.vp9) throw new Error('tu ffmpeg no tiene el codificador VP9 (libvpx-vp9).');
  const dir=await ffTempDir(), src=join(dir,'input.mov'), out=join(dir,`output.${fmtExt(fmt)}`);
  let result;
  try{
    if(typeof input==='function'){
      let append=false;
      const done=await input(async blob=>{ await writeTo(src,blob,false,append); append=true; });
      if(!done||cancel) return null;
    }else{
      status('Preparando la conversión…'); await writeTo(src,input,false);
    }
    if(cancel) return null;
    status(fmt==='prores'?'Convirtiendo a ProRes 4444 con ffmpeg…':'Convirtiendo a WebM VP9 con ffmpeg…');
    const r=await Neutralino.os.execCommand(ffCmd(F.path,ffArgs(fmt,src,out)));
    if(!r||r.exitCode!==0) throw new Error('ffmpeg no pudo convertir el video: '+String((r&&(r.stdErr||r.stdOut))||'sin respuesta').trim().slice(-300));
    const st=await Neutralino.filesystem.getStats(out);
    if(cancel) return null;
    result={__file:out, tempDir:dir, size:st.size};
    return result;
  }finally{ if(!result) await ffRemoveTemp(dir); }
}
async function moveFFFile(file,dst){
  try{
    if(!dst) throw new Error('este formato solo se puede guardar en el programa de PC');
    try{ await Neutralino.filesystem.move(file.__file,dst); }
    catch(e){ await Neutralino.filesystem.copy(file.__file,dst); }
  }finally{ await ffRemoveTemp(file.tempDir); }
}
// botón «Comprobar ffmpeg» de Ajustes
async function ffReport(){ const F=await ffFind(true); if(!NEU) return 'En el navegador no se puede usar ffmpeg: ProRes y WebM solo están en el programa de PC.';
  if(!F) return `No encuentro ffmpeg. Pon la carpeta «ffmpeg» (con ${LINUX?'ffmpeg':'ffmpeg.exe'}) junto al programa, o instala ffmpeg en ${LINUX?'Linux':'Windows'}. Mientras tanto usa «MOV con transparencia».`;
  return `ffmpeg ${F.ver} (${F.bundled?'el que va con el programa':LINUX?'el instalado en Linux':'el instalado en Windows'}): ProRes 4444 ${F.prores?'✓':'✗ (falta prores_ks)'} · WebM VP9 ${F.vp9?'✓':'✗ (falta libvpx-vp9)'}.`; }
// Ajustes: calidad + comprobar ffmpeg; casilla «Guías» de la vista previa
qualPanel($('qualMore'),true);
{ const g=$('guides'); if(g){ g.checked=!!QUAL.guides; g.addEventListener('change',()=>{ QUAL.guides=g.checked; qualSave(); document.querySelectorAll('[data-q="guides"]').forEach(x=>{ x.checked=QUAL.guides; }); }); } }
{ const b=$('qFF'); if(b) b.addEventListener('click',async()=>{ say('qFFst','Buscando ffmpeg…'); try{ say('qFFst',await ffReport()); }catch(e){ say('qFFst','No se pudo comprobar: '+errTxt(e)); } }); }
// ganchos para las pruebas automáticas (tools/v44.test.mjs)
window.__q = { get QUAL(){ return QUAL; }, set(o){ Object.assign(QUAL,o); qualSave(); qualApply(); }, mbMaker, mbTimes, ssDraw, ffArgs, ffFind, ffConvert, imgSmall, drawSafeGuides, renderVideo:(...a)=>renderVideo(...a), resetFF(){ FF=null; } };
