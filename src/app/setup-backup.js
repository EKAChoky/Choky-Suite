// ---------- v4.5 M2: «MI SETUP» — copia de seguridad COMPLETA y restaurar (para reinstalar Windows) ----------
// Un .zip (o una carpeta) con:
//   manifest.json            qué hay, de dónde salió cada archivo y su tamaño
//   app/almacen.json         TODO el almacén del programa (ajustes, presets, listas, escenas, temas con tus PNG y sonidos, Mi perfil,
//                            calidad, pestañas…) + los archivos guardados junto al programa (.storage)
//   app/copia_presets.json   la copia .json de siempre (se puede importar también con «Importar copia (.json)»)
//   Solo en el programa de PC (todo SOLO LECTURA, nunca se toca nada de fuera):
//   Stream/…                 los .cs y guías de 05_StreamerBot, los .html/.js de 03_Alertas, Overlay Alertas ETC, Overlays y creditos
//   Exportados/…             los .html que descargaste para OBS (en tu carpeta de guardado)
//   OBS/escenas, OBS/perfiles tus colecciones de escenas de OBS (.json) y los ajustes de los perfiles (.ini y codificadores). NUNCA service.json (clave de emisión)
//   Fuentes/…                las fuentes que instalaste tú (%LOCALAPPDATA%\Microsoft\Windows\Fonts) → RESTAURAR.bat las instala
// «Restaurar copia»: pide confirmación, en el PC saca los archivos de fuera a una carpeta que eliges (junto con una copia de cómo
// estaba todo antes de restaurar), escribe el almacén y recarga. Nunca borra nada.
const SETUP_KEY = 'chokySetup', SETUP_DEF = {root:'D:\\ChokyStream', obs:true, fonts:true, sb:true, html:true};
let setupCfg = Object.assign({}, SETUP_DEF, (()=>{ try{ return JSON.parse(localStorage.getItem(SETUP_KEY)||'{}')||{}; }catch(e){ return {}; } })());
const setupSaveCfg = ()=>{ try{ localStorage.setItem(SETUP_KEY, JSON.stringify(setupCfg)); }catch(e){} };
const setupEnc = s=>new TextEncoder().encode(s), setupDec = u=>new TextDecoder().decode(u);
const setupJoin = (...a)=>a.filter(Boolean).join('\\').replace(/[\\/]+/g,'\\');
const SETUP_MAX = 400*1048576;   // tope de archivos de fuera (400 MB): la copia nunca se hace gigante sin avisar
function setupStamp(){ const d=new Date(), p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; }
// todo el almacén del programa
function setupStore(){ const ls={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k!==null) ls[k]=localStorage.getItem(k); } return {localStorage:ls, files:Object.assign({},fileAssets)}; }
// lectura (programa de PC)
const setupList = async p=>{ try{ return (await Neutralino.filesystem.readDirectory(p)).filter(e=>e.entry!=='.'&&e.entry!=='..'); }catch(e){ return null; } };
const setupEnv = async n=>{ try{ return await Neutralino.os.getEnv(n)||''; }catch(e){ return ''; } };
async function setupExternal(log){ const out=[]; let total=0;
  const add=async(src,dst)=>{ try{ const st=await Neutralino.filesystem.getStats(src); if(total+st.size>SETUP_MAX){ log.push(`No cabe (tope de 400 MB): ${src}`); return; }
      const d=new Uint8Array(await Neutralino.filesystem.readBinaryFile(src)); total+=d.length; out.push({name:dst, data:d, from:src}); }catch(e){ log.push(`No se pudo leer ${src}: ${errTxt(e)}`); } };
  const files=async(dir,re)=>((await setupList(dir))||[]).filter(e=>e.type==='FILE'&&re.test(e.entry)).map(e=>e.entry);
  const R=setupCfg.root;
  if(setupCfg.sb) for(const f of await files(setupJoin(R,'05_StreamerBot'),/\.(cs|md|txt)$/i)) await add(setupJoin(R,'05_StreamerBot',f),'Stream/05_StreamerBot/'+f);
  if(setupCfg.html){ for(const sub of ['03_Alertas','Overlay Alertas ETC','Overlays','creditos']) for(const f of await files(setupJoin(R,sub),/\.(html|js|css)$/i)) await add(setupJoin(R,sub,f),`Stream/${sub}/${f}`);
    // los .html para OBS que descargaste con el programa (carpeta de guardado y sus subcarpetas, 2 niveles)
    let sd=''; try{ sd=await getDir(); }catch(e){} const seen=new Set(out.map(o=>o.from.toLowerCase()));
    const walk=async(dir,rel,depth)=>{ for(const e of (await setupList(dir))||[]){ const p=setupJoin(dir,e.entry);
      if(e.type==='DIRECTORY'&&depth<2&&!/^ChokyStudio_(MiSetup|restaurado)_/.test(e.entry)) await walk(p,rel+e.entry+'/',depth+1); else if(e.type==='FILE'&&/\.html$/i.test(e.entry)&&!seen.has(p.toLowerCase())) await add(p,'Exportados/'+rel+e.entry); } };
    if(sd) await walk(sd,'',0); }
  if(setupCfg.obs){ const A=await setupEnv('APPDATA'), base=setupJoin(A,'obs-studio','basic');
    if(A){ for(const f of await files(setupJoin(base,'scenes'),/\.json$/i)) await add(setupJoin(base,'scenes',f),'OBS/escenas/'+f);
      for(const p of ((await setupList(setupJoin(base,'profiles')))||[]).filter(e=>e.type==='DIRECTORY'))
        for(const f of (await files(setupJoin(base,'profiles',p.entry),/\.(ini|json)$/i)).filter(f=>!/^service/i.test(f))) await add(setupJoin(base,'profiles',p.entry,f),`OBS/perfiles/${p.entry}/${f}`); } }
  if(setupCfg.fonts){ const L=await setupEnv('LOCALAPPDATA'); if(L) for(const f of await files(setupJoin(L,'Microsoft','Windows','Fonts'),/\.(ttf|otf|ttc)$/i)) await add(setupJoin(L,'Microsoft','Windows','Fonts',f),'Fuentes/'+f); }
  return out; }
function setupReadme(m){ const n=k=>m.files.filter(f=>f.name.startsWith(k)).length;
  return [`Copia completa de Choky Studio v${m.version} · ${new Date(m.date).toLocaleString('es-ES')}`,'',
    'Qué hay:',`- app/almacen.json: todo el programa (ajustes, presets, listas, escenas, temas con tus PNG y sonidos, Mi perfil).`,
    `- Stream/: ${n('Stream/')} archivos (Streamer.bot .cs y guías, alertas, overlays, créditos).`,`- Exportados/: ${n('Exportados/')} .html para OBS.`,
    `- OBS/: ${n('OBS/')} archivos (colecciones de escenas y perfiles; la clave de emisión NO se copia).`,`- Fuentes/: ${n('Fuentes/')} fuentes instaladas por ti.`,'',
    'Para restaurar: Choky Studio → Ajustes → «Restaurar copia…» y elige este .zip (o la carpeta).',
    'Para reinstalar Windows entero: D:\\ChokyStream\\RESTAURAR_TODO.md (pasos) y RESTAURAR.bat (fuentes y accesos directos).',
    ...(m.avisos.length?['','Avisos al crear la copia:',...m.avisos.map(a=>'- '+a)]:[])].join('\r\n'); }
async function setupBuild(){ const log=[], items=[{name:'app/almacen.json', data:setupEnc(JSON.stringify(setupStore()))}, {name:'app/copia_presets.json', data:setupEnc(JSON.stringify(bkData().data))}];
  if(NEU){ status('Leyendo tus archivos (solo lectura)…'); items.push(...await setupExternal(log)); }
  else log.push('Creada en el navegador: solo lleva los datos del programa. Los archivos de OBS, fuentes y Streamer.bot solo se copian desde el programa de PC.');
  const man={app:'ChokyStudio-setup', version:VERSION, date:new Date().toISOString(), pc:NEU, root:setupCfg.root, files:items.map(f=>({name:f.name, size:f.data.length, from:f.from||'Choky Studio'})), avisos:log};
  items.unshift({name:'manifest.json', data:setupEnc(JSON.stringify(man,null,1))}); items.push({name:'LEEME.txt', data:setupEnc(setupReadme(man))}); return {items, man}; }
async function setupMkdirs(base,name){ const parts=name.split('/').slice(0,-1); let p=base; for(const s of parts){ p=setupJoin(p,s); try{ await Neutralino.filesystem.createDirectory(p); }catch(e){} } }
// guarda una lista de archivos {name,data} dentro de la carpeta del lote (con subcarpetas)
async function setupWriteAll(items){ for(let i=0;i<items.length;i++){ if(cancel) return; const it=items[i]; prog(i/items.length); status(`Guardando ${i+1} de ${items.length}: ${it.name}`);
  if(NEU&&batchDir){ await setupMkdirs(batchDir,it.name); await deliverInto(it.name.replace(/\//g,'\\'), new Blob([it.data])); } else await deliverInto(it.name.replace(/\//g,'_'), new Blob([it.data])); } }
// ---------- leer un .zip (sin comprimir o deflate) ----------
async function setupUnzip(buf){ const dv=new DataView(buf), u8=new Uint8Array(buf); let e=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65600);i--) if(dv.getUint32(i,true)===0x06054b50){ e=i; break; }
  if(e<0) throw new Error('el archivo no es un .zip válido');
  const n=dv.getUint16(e+10,true), out=[]; let p=dv.getUint32(e+16,true);
  for(let k=0;k<n;k++){ if(dv.getUint32(p,true)!==0x02014b50) throw new Error('el .zip está dañado');
    const meth=dv.getUint16(p+10,true), cs=dv.getUint32(p+20,true), nl=dv.getUint16(p+28,true), xl=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), lho=dv.getUint32(p+42,true);
    const name=setupDec(u8.subarray(p+46,p+46+nl)).replace(/\\/g,'/'); p+=46+nl+xl+cl; if(name.endsWith('/')) continue;
    const ds=lho+30+dv.getUint16(lho+26,true)+dv.getUint16(lho+28,true), comp=u8.subarray(ds,ds+cs); let data;
    if(meth===0) data=comp; else if(meth===8) data=new Uint8Array(await new Response(new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else throw new Error(`«${name}» usa una compresión que no conozco (${meth}). Vuelve a comprimir la carpeta con Windows (Enviar a → Carpeta comprimida).`);
    out.push({name, data}); }
  // si el .zip se hizo comprimiendo la carpeta, todo va dentro de una carpeta: se quita ese prefijo
  const top=out.find(f=>/(^|\/)app\/almacen\.json$/.test(f.name)); if(top){ const pre=top.name.slice(0,-'app/almacen.json'.length); if(pre) out.forEach(f=>{ if(f.name.startsWith(pre)) f.name=f.name.slice(pre.length); }); }
  return out; }
// leer una carpeta entera (programa de PC)
async function setupReadDir(dir){ const out=[]; const walk=async(d,rel,depth)=>{ for(const e of (await setupList(d))||[]){ const p=setupJoin(d,e.entry);
    if(e.type==='DIRECTORY'&&depth<6) await walk(p,rel+e.entry+'/',depth+1); else if(e.type==='FILE') out.push({name:rel+e.entry, data:new Uint8Array(await Neutralino.filesystem.readBinaryFile(p))}); } };
  await walk(dir,'',0); return out; }
// aplicar una copia (lista de archivos)
async function setupApply(files){ const get=n=>files.find(f=>f.name===n), st=get('app/almacen.json'), mf=get('manifest.json');
  if(!st) throw new Error('no es una copia completa de Choky Studio (falta app/almacen.json)');
  let S, M={}; try{ S=JSON.parse(setupDec(st.data)); if(mf) M=JSON.parse(setupDec(mf.data)); }catch(e){ throw new Error('la copia está dañada: '+e.message); }
  if(!S||typeof S.localStorage!=='object') throw new Error('la copia está dañada (almacén vacío)');
  const nk=Object.keys(S.localStorage).length, extra=files.filter(f=>!/^(app\/|manifest\.json$|LEEME\.txt$)/.test(f.name));
  const when=M.date?new Date(M.date).toLocaleString('es-ES'):'?';
  if(!confirm(`¿Restaurar la copia del ${when} (Choky Studio v${M.version||'?'})?\n\nSe ponen tus ajustes, presets, listas, escenas, temas (con tus PNG y sonidos) y Mi perfil de la copia (${nk} datos). Lo que no esté en la copia se queda como está.`
    +(NEU&&extra.length?`\n\nDespués eliges una carpeta y se guardan ahí los ${extra.length} archivos de fuera (OBS, fuentes, Streamer.bot) y una copia de cómo está todo ahora.`:''))) return say('setupSt','No se restauró nada.');
  const now=setupStore(), applyAll=async()=>{ let nA=0;
    for(const [k,v] of Object.entries(S.localStorage)){ try{ localStorage.setItem(k,v); }catch(e){ if(NEU&&k.startsWith(AKEY)){ await Neutralino.storage.setData('a_'+k.slice(AKEY.length),v); nA++; } else throw new Error('no queda espacio en el navegador para restaurarlo todo ('+k+')'); } }
    for(const [k,v] of Object.entries(S.files||{})){ if(NEU) await Neutralino.storage.setData('a_'+k,v); else try{ localStorage.setItem(AKEY+k,v); }catch(e){ throw new Error('no queda espacio en el navegador para tus fotos y sonidos'); } nA++; }
    sessionStorage.setItem('chokyRestored',`Copia del ${when} restaurada: ${nk} datos${nA?` y ${nA} archivos`:''}${NEU&&extra.length&&saved?`. Los archivos de OBS, fuentes y Streamer.bot están en: ${saved.path}`:''}.`);
    location.reload(); };
  if(NEU&&extra.length){ await run(`ChokyStudio_restaurado_${setupStamp()}`, async()=>{ await setupWriteAll([...extra, {name:'antes_de_restaurar/app/almacen.json', data:setupEnc(JSON.stringify(now))}]); },{folder:true});
    if(cancel||!saved) return say('setupSt','No se restauró nada (no se eligió carpeta o se canceló).'); }
  await applyAll(); }
// ---------- botones ----------
{ const R=$('setupRoot'); if(R){ R.value=setupCfg.root; ['obs','fonts','sb','html'].forEach(k=>{ const c=$('setup_'+k); if(c) c.checked=!!setupCfg[k]; });
  R.addEventListener('change',()=>{ setupCfg.root=R.value.trim()||SETUP_DEF.root; setupSaveCfg(); });
  ['obs','fonts','sb','html'].forEach(k=>{ const c=$('setup_'+k); if(c) c.addEventListener('change',()=>{ setupCfg[k]=c.checked; setupSaveCfg(); }); });
  if(!NEU){ $('setupFolder').hidden=true; $('setupFromDir').hidden=true; say('setupHint','En el navegador la copia solo lleva los datos del programa. Para copiar también OBS, tus fuentes y los archivos de Streamer.bot, usa el programa de PC.'); }
  $('setupZip').addEventListener('click',()=>run(`ChokyStudio_MiSetup_${setupStamp()}.zip`, async n=>{ const {items}=await setupBuild(); status('Empaquetando el .zip…'); await deliver(n, makeZip(items)); }));
  $('setupFolder').addEventListener('click',()=>run(`ChokyStudio_MiSetup_${setupStamp()}`, async()=>{ const {items}=await setupBuild(); await setupWriteAll(items); },{folder:true}));
  const zf=document.createElement('input'); zf.type='file'; zf.accept='.zip,application/zip'; zf.hidden=true; document.body.appendChild(zf);
  $('setupRestore').addEventListener('click',()=>zf.click());
  zf.addEventListener('change',async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; say('setupSt','Leyendo la copia…');
    try{ await setupApply(await setupUnzip(await f.arrayBuffer())); }catch(err){ say('setupSt','No se pudo restaurar: '+errTxt(err)); } });
  $('setupFromDir').addEventListener('click',async()=>{ try{ const d=await Neutralino.os.showFolderDialog('Elige la carpeta de la copia (la que tiene manifest.json)',{defaultPath:setupCfg.root}); if(!d) return;
    say('setupSt','Leyendo la carpeta…'); await setupApply(await setupReadDir(d)); }catch(err){ say('setupSt','No se pudo restaurar: '+errTxt(err)); } });
  const done=sessionStorage.getItem('chokyRestored'); if(done){ sessionStorage.removeItem('chokyRestored'); say('setupSt',done); setTimeout(()=>{ const t=document.querySelector('.tab[data-tab="ajustes"]'); if(t) t.click(); },400); } } }
window.__setup = {setupBuild, setupUnzip, setupApply, setupStore, makeZip, cfg:()=>setupCfg};   /* para las pruebas */
