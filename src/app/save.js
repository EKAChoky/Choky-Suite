// ---------- exportación ----------
let dl=null;
const status=(m)=>{ $('status').textContent=m; $('mMsg').textContent=m; };
const prog=(p)=>{ $('bar').style.display=p===null?'none':'block'; $('barI').style.width=(p||0)*100+'%'; $('mbarI').style.width=(p||0)*100+'%'; };
let saveTo=null, saved=null, batchDir=null;
const extOf=n=>n.split('.').pop().toLowerCase();
const KIND={webm:'Video WebM',mov:'Video MOV',mp4:'Video MP4',zip:'Archivo ZIP',png:'Imagen PNG',wav:'Audio WAV',html:'Página para OBS',json:'Copia de seguridad',svg:'Imagen SVG'};
const WIN = (window.NL_OS||'')==='Windows';
const LINUX = window.NL_OS==='Linux';
const fix = p => WIN ? String(p).replace(/\//g,'\\') : String(p);
const join = (d,f) => fix(String(d).replace(WIN ? /[\\/]+$/ : /\/+$/,'') + '/' + f);
const shq = arg => WIN ? `"${arg}"` : "'" + String(arg).replace(/'/g, "'\\''") + "'";
async function expandHome(p){
  if(!LINUX || !String(p).startsWith('~/')) return p;
  const home=await Neutralino.os.getEnv('HOME');
  if(!home) throw new Error('No se pudo localizar la carpeta personal.');
  return join(home,p.slice(2));
}
let saveDir = '';
async function getDir(){
  if (saveDir) return saveDir;
  try{ saveDir = localStorage.getItem('subBtnDir2')||''; }catch(e){}
  if (!saveDir){ let base=''; try{ base = await Neutralino.os.getPath('video'); }catch(e){}
    if(!base){ try{ base = await Neutralino.os.getPath('documents'); }catch(e){} }
    saveDir = join(base||'.', window.NL_APPID==='com.chokystudio.beta' ? 'Choky Studio BETA' : 'Botones de suscripcion'); }
  saveDir = fix(saveDir); $('dirShow').textContent = projectDirectory()||saveDir; return saveDir;
}
async function exists(p){ try{ await Neutralino.filesystem.getStats(p); return true; }catch(e){ return false; } }
// v4.3: «Guardar como» nativo de Windows en cada exportación (recuerda la última carpeta por tipo de archivo).
// Si el diálogo falla, se guarda solo en la carpeta de siempre y el aviso lo dice (nunca falla en silencio).
let fellBack=null;
const saveAsOn=()=>{ try{ return localStorage.getItem('chokySaveAs')!=='0'; }catch(e){ return true; } };
const lastDirs=()=>{ try{ return JSON.parse(localStorage.getItem('chokyLastDirs'))||{}; }catch(e){ return {}; } };
const setLastDir=(k,d)=>{ try{ const o=lastDirs(); o[k]=d; localStorage.setItem('chokyLastDirs',JSON.stringify(o)); }catch(e){} };
function dirOf(p){
  if(WIN) return fix(p).replace(/[\\/][^\\/]*$/,'');
  const sep=p.lastIndexOf('/');
  return sep<0 ? '.' : p.slice(0,sep)||'/';
}
async function availableExportPath(path){
  const dot=path.lastIndexOf('.'), base=path.slice(0,dot), ext=path.slice(dot);
  let candidate=path, suffix=2;
  while(await exists(candidate)) candidate=`${base} (${suffix++})${ext}`;
  return candidate;
}
async function autoPick(name, quick){
  const dirs=quick?lastDirs():{};
  const dir=projectDirectory()||dirs[extOf(name)]||dirs.video||await getDir();
  if (!(await exists(dir))){ try{ await Neutralino.filesystem.createDirectory(dir); }catch(e){} }
  saveTo=await availableExportPath(join(dir,name)); return true;
}
async function pick(name, quick){
  if (!NEU) return true;
  if (quick) return autoPick(name,true);
  if (saveAsOn()){ const ext=extOf(name);
    try{ const d=projectDirectory()||lastDirs()[ext]||await getDir();
      if(!(await exists(d))){ try{ await Neutralino.filesystem.createDirectory(d); }catch(e){} }
      const target=await availableExportPath(join(d,name));
      const p=await Neutralino.os.showSaveDialog('Guardar '+(KIND[ext]||'archivo').toLowerCase()+' como…',{defaultPath:target,filters:[{name:KIND[ext]||ext.toUpperCase(),extensions:[ext]},{name:'Todos los archivos',extensions:['*']}]});
      if(!p) return false;                          // cancelado por el usuario
      let q=fix(p); if(!q.toLowerCase().endsWith('.'+ext)) q+='.'+ext;
      saveTo=q; if(!activeProject()) setLastDir(ext,dirOf(q)); return true;
    }catch(e){ fellBack='No se pudo abrir «Guardar como» ('+errTxt(e)+'), así que se guardó en tu carpeta de siempre.'; } }
  return autoPick(name);
}
async function autoPickFolder(base, dir){ // carpeta nueva para una exportación por lotes (nunca sobrescribe)
  dir = dir || projectDirectory() || await getDir(); if (!(await exists(dir))){ try{ await Neutralino.filesystem.createDirectory(dir); }catch(e){} }
  // subcarpetas (por ejemplo Packs/Mi pack - fecha): se crean las de arriba si no existen
  const segs=String(base).split(/[\\/]/); for(let i=1;i<segs.length;i++){ const sub=join(dir,segs.slice(0,i).join('/')); if(!(await exists(sub))){ try{ await Neutralino.filesystem.createDirectory(sub); }catch(e){} } }
  let p = join(dir,base), k = 2; while (await exists(p)) p = join(dir, `${base} (${k++})`);
  await Neutralino.filesystem.createDirectory(p); batchDir = p; return true;
}
async function pickFolder(base){
  if (!NEU) return true;
  if (saveAsOn()){
    try{ const d=projectDirectory()||lastDirs().folder||await getDir();
      const p=await Neutralino.os.showFolderDialog('Elige dónde crear la carpeta «'+String(base).split(/[\\/]/).pop()+'»',{defaultPath:d});
      if(!p) return false;
      if(!activeProject()) setLastDir('folder',fix(p)); return autoPickFolder(String(base).split(/[\\/]/).pop(), fix(p));
    }catch(e){ fellBack='No se pudo abrir el selector de carpetas ('+errTxt(e)+'), así que se guardó en tu carpeta de siempre.'; } }
  return autoPickFolder(base);
}
const errTxt = e => (e && (e.message || e.code)) ? [e.code,e.message].filter(Boolean).join(': ') : String(e);
async function writeTo(path, blob, showProg, append=false){ const CH=8*1024*1024;
  for(let o=0;o<Math.max(blob.size,1);o+=CH){ const buf=await blob.slice(o,o+CH).arrayBuffer();
    if(o===0&&!append) await Neutralino.filesystem.writeBinaryFile(path,buf); else await Neutralino.filesystem.appendBinaryFile(path,buf);
    if(showProg){ prog(Math.min(1,(o+CH)/blob.size)); status('Guardando en el disco…'); } } }
async function download(name, blob){
  if (dl){ try{ await dl.save({filename:name,data:blob}); return {name,size:blob.size}; }
    catch(e){ if(e&&e.code==='declined'){ throw new Error('descarga cancelada'); } if(e&&e.code==='not_signed'){ throw new Error('Claude no deja guardar MOV desde aquí. Usa el programa de PC o la secuencia PNG.'); } } }
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  return {name,size:blob.size,browser:true}; }
async function deliver(name, data){
  if(NEU&&saveTo&&(exportShelfOn||activeProject())){
    const destination=await availableExportPath(saveTo);
    if(destination!==saveTo) fellBack=[fellBack,'El nombre ya existía. Se guardó con un sufijo.'].filter(Boolean).join(' ');
    saveTo=destination;
    if(exportShelfOn&&nativeExportType(saveTo)){
      const blob=data.__file||data instanceof Blob?data:new Blob([data]);
      try{
        await nativeExportDownload(saveTo,blob);
        if(!cancel){
          saved={path:saveTo,size:blob.size,download:true};
          await projectExportFile(saveTo,blob);
          rememberExport(saved);
        }
      }finally{ if(data.__file) await ffRemoveTemp(data.tempDir); }
      return;
    }
  }
  if (data && data.__file){
    await moveFFFile(data, NEU&&saveTo);
    saved={path:saveTo,size:data.size};
    await projectExportFile(saveTo);
    return;
  }
  const blob = data instanceof Blob ? data : new Blob([data]);
  if (NEU && saveTo){ await writeTo(saveTo, blob, true); saved={path:saveTo,size:blob.size}; await projectExportFile(saveTo,blob); return; }
  saved = await download(name, blob);
}
function rememberExport(entry){
  if(activeProject()) return;
  const ext=extOf(entry.path), dir=dirOf(entry.path);
  setLastDir(ext,dir);
  if(['mov','mp4','webm','zip'].includes(ext)) setLastDir('video',dir);
}
function safeRel(name){
  const rel = name.replace(/\\/g,'/');
  const reserved = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?: *\.|$)/i;
  if(/[:\x00-\x1f\x7f-\x9f]/.test(rel) || rel.split('/').some(part=>!part || /[. ]$/.test(part) || reserved.test(part))){
    throw new Error('ruta no permitida: '+name);
  }
  return rel;
}
async function deliverInto(fname, blob){ // un archivo de un lote
  try{ fname = safeRel(fname); }
  catch(e){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); throw e; }
  const path=NEU&&batchDir?join(batchDir,fname):null;
  if (blob && blob.__file){ await moveFFFile(blob,path); }
  else if (path){ await writeTo(path, blob, false); }
  else await download(fname, blob);
  if(extOf(fname)!=='txt') await projectExportFile(path,blob);
  saved = saved || {dir:true, path:batchDir, size:0, count:0, browser:!NEU}; saved.size+=blob.size; saved.count++; }
const mb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const saveModalHooks=[];
function onSaveModal(callback){ saveModalHooks.push(callback); }
function modal(state,msg){
  $('modal').hidden = state==='off';
  $('mTitle').textContent = state==='work'?'Exportando…':state==='done'?'Guardado ✓':state==='err'?'No se pudo exportar':'Cancelado';
  $('mbar').style.display = state==='work'?'block':'none';
  $('mCancel').hidden = state!=='work'; $('mClose').hidden = state==='work';
  const p = state==='done' && saved && saved.path;
  $('mPath').hidden = state!=='done'; $('mOpenDir').hidden = !p; $('mOpen').hidden = !p || !!saved.dir;
  if(state==='done') $('mPath').textContent = p ? fix(saved.path) : (saved.browser? (saved.count?`Se descargaron ${saved.count} archivos`:'Se descargó como "'+saved.name+'"')+' en la carpeta Descargas del navegador.' : saved.name);
  if(msg!==undefined) $('mMsg').textContent=msg;
  if(state!=='work') $('mClose').focus();
  for(const callback of saveModalHooks) callback(state,saved);
}
$('mCancel').addEventListener('click',()=>{ cancel=true; status('Cancelando…'); });
$('mClose').addEventListener('click',()=>modal('off'));
const openLinux = p => Neutralino.os.execCommand('xdg-open '+shq(p),{background:true});
$('mOpenDir').addEventListener('click',()=>{ if(!NEU||!saved) return;
  if(LINUX){ openLinux(saved.dir?saved.path:dirOf(saved.path)).catch(()=>{}); return; }
  if(saved.dir) Neutralino.os.open(fix(saved.path)).catch(()=>Neutralino.os.execCommand('explorer "'+fix(saved.path)+'"',{background:true}).catch(()=>{}));
  else Neutralino.os.execCommand('explorer /select,"'+fix(saved.path)+'"',{background:true}).catch(()=>{}); });
$('dirOpen').addEventListener('click',async()=>{ const d=await getDir(); if(!(await exists(d))){ try{ await Neutralino.filesystem.createDirectory(d); }catch(e){} }
  if(LINUX){ openLinux(d).catch(()=>{}); return; }
  Neutralino.os.open(d).catch(()=>Neutralino.os.execCommand('explorer "'+d+'"',{background:true})); });
$('dirChange').addEventListener('click',async()=>{ try{ const d=await Neutralino.os.showFolderDialog('Elige dónde guardar las exportaciones',{defaultPath:await getDir()});
  if(d){ saveDir=fix(d); try{ localStorage.setItem('subBtnDir2',saveDir); }catch(e){} $('dirShow').textContent=saveDir; } }
  catch(e){ status('No se pudo abrir el selector de carpetas: '+errTxt(e)); } });
if (NEU){ $('dirWrap').hidden=false; getDir(); }
$('mOpen').addEventListener('click',()=>{ if(!NEU||!saved) return;
  if(LINUX){ openLinux(saved.path).catch(()=>{}); return; }
  Neutralino.os.open(fix(saved.path)).catch(()=>Neutralino.os.execCommand('"'+fix(saved.path)+'"',{background:true})); });
addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('modal').hidden && $('mCancel').hidden) modal('off'); });
const CRC=(()=>{const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0;}return T;})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function makeZip(files){ // files: {name, data:Uint8Array} o {name, blob, crc, size}
  const parts=[], cen=[]; let off=0; const enc=new TextEncoder();
  for(const f of files){ const n=enc.encode(f.name), crc=f.crc??crc32(f.data), sz=f.size??f.data.length;
    const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint32(14,crc,true); h.setUint32(18,sz,true); h.setUint32(22,sz,true); h.setUint16(26,n.length,true);
    parts.push(h.buffer,n,f.blob||f.data);
    const c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint32(16,crc,true); c.setUint32(20,sz,true); c.setUint32(24,sz,true); c.setUint16(28,n.length,true); c.setUint32(42,off,true);
    cen.push(c.buffer,n); off+=30+n.length+sz; }
  const cs=cen.reduce((a,b)=>a+b.byteLength,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type:'application/zip'}); }

