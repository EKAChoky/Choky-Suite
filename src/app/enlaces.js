// ---------- v4.10: ENLACES EN VIVO PARA OBS (opción secundaria: el .html descargado sigue siendo lo principal) ----------
// Cada escena / preset / elemento publicado vive en una carpeta fija («Enlaces OBS/escena-inicio/…») con:
//   index.html   → la página que pones en OBS (no cambia nunca): enseña content.html y mira cada segundo version.txt;
//                  si cambia, carga la nueva DEBAJO y la cambia cuando ya está lista (sin parpadeo, sin recargar OBS).
//   content.html → la escena de verdad (el mismo .html de siempre). Los contadores (Meta, Top, Jarra, Subathon…) viven en el
//                  almacenamiento de la fuente con un id fijo: al cambiar de versión NO se pierden.
//   pre/…webm    → (modo ligero) las partes pesadas que no son en vivo, ya renderizadas en bucle.
// Se pueden usar de dos formas: como ARCHIVO LOCAL (funciona aunque Choky Studio esté cerrado: siempre la última versión) o
// como enlace http://127.0.0.1:52750/escena/inicio/ (un servidor pequeño de Windows PowerShell que sigue sirviendo si cierras la app).
const LK_KEY='chokyLinks', LK_REG='chokyLinkReg';
let lkCfg = Object.assign({port:52750, dir:'', server:true, keep:true, startup:false, light:false}, (()=>{ try{ return JSON.parse(localStorage.getItem(LK_KEY)||'{}'); }catch(e){ return {}; } })());
const lkSave = ()=>{ try{ localStorage.setItem(LK_KEY,JSON.stringify(lkCfg)); }catch(e){} };
const lkReg = ()=>{ try{ return JSON.parse(localStorage.getItem(LK_REG)||'{}')||{}; }catch(e){ return {}; } };
const lkRegSet = r=>{ try{ localStorage.setItem(LK_REG,JSON.stringify(r)); }catch(e){} };
const lkSlug = s=>plain(String(s||'escena')).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'escena';
async function lkDir(){ return lkCfg.dir||join(await getDir(),'Enlaces OBS'); }
const lkUrl = (kind,slug)=>`http://127.0.0.1:${+lkCfg.port||52750}/${kind}/${slug}/`;
// la página fija que va en OBS
function lkLoader(title,ver){ return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)} · Choky Studio (enlace en vivo)</title>
<style>html,body{margin:0;background:transparent;overflow:hidden}iframe{position:fixed;inset:0;width:100vw;height:100vh;border:0;background:transparent}</style></head><body>
<script>
// Choky Studio · enlace en vivo: no lo edites. Mira version.txt cada segundo y cambia a la versión nueva sin dejar la pantalla vacía.
let ver=${JSON.stringify(String(ver))}, cur=null, loading=false;
function show(v){ const f=document.createElement('iframe'); f.allow='autoplay'; f.style.opacity='0'; f.src='content.html?v='+encodeURIComponent(v)+location.hash; loading=true;
  f.onload=()=>{ f.style.opacity='1'; const old=cur; cur=f; loading=false; window.__ver=v; if(old) setTimeout(()=>old.remove(),250); }; document.body.appendChild(f); }
show(ver);
setInterval(async()=>{ if(loading) return; try{ const r=await fetch('version.txt?_='+Date.now(),{cache:'no-store'}); if(!r.ok) return; const v=(await r.text()).trim(); if(v&&v!==ver){ ver=v; show(v); } }catch(e){ /* sin conexión: se queda la última versión */ } },1000);
addEventListener('hashchange',()=>{ if(cur) try{ cur.contentWindow.location.hash=location.hash; }catch(e){} });
<\/script></body></html>`; }
// el servidor (Windows PowerShell, sin instalar nada): sirve la carpeta de los enlaces en 127.0.0.1
const LK_PS = `param([int]$Port=52750,[string]$Root='.')
$ErrorActionPreference='SilentlyContinue'
$l=New-Object System.Net.HttpListener; $l.Prefixes.Add("http://127.0.0.1:$Port/")
try { $l.Start() } catch { exit 1 }
$types=@{'.html'='text/html; charset=utf-8';'.txt'='text/plain; charset=utf-8';'.json'='application/json';'.webm'='video/webm';'.png'='image/png';'.js'='text/javascript'}
while($l.IsListening){
  try { $c=$l.GetContext() } catch { break }
  $p=[Uri]::UnescapeDataString($c.Request.Url.AbsolutePath); $r=$c.Response; $r.Headers.Add('Cache-Control','no-store'); $r.Headers.Add('Access-Control-Allow-Origin','*')
  if($p -eq '/__stop'){ $r.Close(); $l.Stop(); break }
  if($p -eq '/__ping'){ $b=[Text.Encoding]::UTF8.GetBytes('choky'); $r.OutputStream.Write($b,0,$b.Length); $r.Close(); continue }
  $m=[regex]::Match($p,'^/([a-z0-9]+)/([a-z0-9-]+)(/.*)?$')
  if($m.Success){ $rest=$m.Groups[3].Value; if($rest -eq ''){ $r.StatusCode=301; $r.Headers.Add('Location',$p+'/'); $r.Close(); continue }
    if($rest -eq '/'){ $rest='/index.html' }; $f=Join-Path $Root ($m.Groups[1].Value+'-'+$m.Groups[2].Value+$rest.Replace('/','\\')) }
  elseif($p -eq '/' ){ $f=Join-Path $Root 'index.html' } else { $f=Join-Path $Root $p.TrimStart('/').Replace('/','\\') }
  $full=[IO.Path]::GetFullPath($f); if(-not $full.StartsWith([IO.Path]::GetFullPath($Root)) -or -not (Test-Path $full -PathType Leaf)){ $r.StatusCode=404; $r.Close(); continue }
  $ext=[IO.Path]::GetExtension($full).ToLower(); if($types.ContainsKey($ext)){ $r.ContentType=$types[$ext] }
  try { $b=[IO.File]::ReadAllBytes($full); $r.ContentLength64=$b.Length; $r.OutputStream.Write($b,0,$b.Length) } catch {}
  $r.Close() }`;
async function lkPing(){ try{ const ctl=new AbortController(); setTimeout(()=>ctl.abort(),900); const r=await fetch(`http://127.0.0.1:${+lkCfg.port||52750}/__ping`,{signal:ctl.signal,cache:'no-store'}); return r.ok&&(await r.text())==='choky'; }catch(e){ return false; } }
async function lkStartServer(){ if(!NEU) return 'solo en el programa de PC'; if(await lkPing()) return 'ya está en marcha';
  const d=await lkDir(); await Neutralino.filesystem.createDirectory(d).catch(()=>{}); const ps=join(d,'chokyserver.ps1'); await Neutralino.filesystem.writeFile(ps,LK_PS);
  /* v4.10: se lanza con un .vbs (wscript vuelve al instante y el servidor no hereda ninguna tubería: así nada se queda esperando) */
  const vbs=join(d,'chokyserver.vbs'), q=s=>String(s).replace(/"/g,'""');
  await Neutralino.filesystem.writeFile(vbs,`CreateObject("WScript.Shell").Run "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""${q(ps)}"" -Port ${+lkCfg.port||52750} -Root ""${q(d)}""", 0, False
`);
  try{ await Neutralino.os.execCommand(`wscript //B //Nologo "${vbs}"`,{background:true}); }catch(e){ return 'no pude arrancar el servidor: '+errTxt(e); }
  for(let i=0;i<12;i++){ await new Promise(r=>setTimeout(r,400)); if(await lkPing()) return 'en marcha'; } return 'no responde (¿otro programa usa el puerto '+(+lkCfg.port||52750)+'?)'; }
async function lkStopServer(){ try{ const ctl=new AbortController(); setTimeout(()=>ctl.abort(),2000); await fetch(`http://127.0.0.1:${+lkCfg.port||52750}/__stop`,{signal:ctl.signal}); }catch(e){} }
// publica (o actualiza) un enlace. html = el .html de siempre; pre = {id: Blob} partes pre-renderizadas
async function lkPublish(kind,slug,name,html,ref,thumb,pre){ if(!NEU) throw new Error('los enlaces en vivo son del programa de PC (en el navegador usa «Descargar para OBS»)');
  const root=await lkDir(), d=join(root,kind+'-'+slug); await Neutralino.filesystem.createDirectory(root).catch(()=>{}); await Neutralino.filesystem.createDirectory(d).catch(()=>{});
  const ver=String(Date.now()); await writeTo(join(d,'content.html'),new Blob([html],{type:'text/html'}),false);
  if(!(await exists(join(d,'index.html')))) await writeTo(join(d,'index.html'),new Blob([lkLoader(name,ver)],{type:'text/html'}),false);
  await Neutralino.filesystem.writeFile(join(d,'version.txt'),ver);   /* el último: así la página solo cambia cuando todo está escrito */
  const r=lkReg(), key=kind+'/'+slug; r[key]=Object.assign(r[key]||{},{kind,slug,name,ref,ver,thumb:thumb||(r[key]||{}).thumb||'',path:join(d,'index.html'),url:lkUrl(kind,slug)}); lkRegSet(r); lkList(); return r[key]; }
// ---- Escenas: publicar como enlace (+ pre-render en modo ligero) ----
const LK_HEAVY = new Set(['intro','gracias','endscreen','parallax','tunel','tunelv','stinger','fx_leak','fx_particles','fx_dust','fx_smoke','fx_vignette','fx_speed','fx_glitch','fx_confetti','fx_sparks']);
const lkPreOK = (S,L)=>{ if(L.vis===false||L.type!=='el'||!L._c||L.pre==='no') return false; const el=elOf(L._c), m=(L.beh||{}).mode||'fixed'; if(el.live||el.obsAudio||!['fixed','loop'].includes(m)) return false;
  return L.pre==='si'||LK_HEAVY.has(L._c.kind); };
const lkPreHash = (S,x)=>hashStr(JSON.stringify([x==='__bg'?S.bg:(S.layers.find(L=>L.id===x)||{}).c,x==='__bg'?null:seBox(S.layers.find(L=>L.id===x)||{box:{}}),S.W,S.H,+S.loopL||12,S.tema]));
async function lkPrerender(S,onProg){ if(!NEU) return {}; const W=S.W, H=S.H, root=await lkDir(), d=join(join(root,'escena-'+lkSlug(S.name)),'pre'); await Neutralino.filesystem.createDirectory(join(root,'escena-'+lkSlug(S.name))).catch(()=>{}); await Neutralino.filesystem.createDirectory(d).catch(()=>{});
  const parts=[]; const b=S.bg||{}; if(b.type&&b.type!=='none'&&b.type!=='video'&&b.type!=='color') parts.push('__bg'); S.layers.forEach(L=>{ sePrep(L); if(lkPreOK(S,L)) parts.push(L.id); });
  const out={}, stats={rendered:0, reused:0};
  for(let i=0;i<parts.length;i++){ if(cancel) break; const id=parts[i], h=lkPreHash(S,id), fname=`${id}_${h}.webm`, path=join(d,fname);
    if(await exists(path)){ out[id]='pre/'+fname; stats.reused++; continue; }   /* solo se vuelve a hacer lo que cambió */
    const S1=JSON.parse(seJSON(S)); S1.guides=[]; if(id==='__bg'){ S1.layers=[]; } else { S1.bg={type:'none'}; S1.layers=S1.layers.filter(L=>L.id===id); S1.layers.forEach(L=>{ L.beh={mode:'fixed'}; L.anim={in:'none',out:'none',d:0.45}; }); }
    const {job,D}=seVideoJob(S1,{vmode:'loop',vert:false,fps:60}); job.cfg=Object.assign({},job.cfg); (job.cfg._cues||[]).length=0;
    const L0=S.layers.find(L=>L.id===id), b0=L0?seBox(L0):null, dims=id==='__bg'?[W,H]:[W,H];
    let blob=await renderVideo(fname,[{job,t0:0,D}],D,'webm',(a,n)=>{ if(onProg) onProg(i,parts.length,a,n); },{dims,fps:60,noBlur:true});
    if(!blob) continue; if(blob.__file) await moveFile(blob.__file,path); else await writeTo(path,blob,false); out[id]='pre/'+fname; stats.rendered++; }
  window.__lkPreStats=stats; return out; }
// las capas pre-renderizadas en un .html: cada una ocupa la escena entera (se renderizan a pantalla completa) → se cambian por «pantallas»
function lkPreScene(S,pre){ const S2=JSON.parse(seJSON(S)); S2.layers.forEach(L=>{ if(pre[L.id]){ L.box={x:0,y:0,w:S.W,h:S.H,rot:0}; L.bx=undefined; L.tf={}; L.anim={in:'none',out:'none',d:0.45}; } }); return S2; }
async function lkPublishScene(S){ await seLoadAll(S); let pre={};
  if(lkCfg.light){ status('Pre-renderizando las partes pesadas (solo lo que cambió)…'); pre=await lkPrerender(S,(i,n,a,b)=>{ prog((i+a/Math.max(1,b))/Math.max(1,n)); status(`Pre-renderizando ${i+1} de ${n} · fotograma ${a+1} de ${b}…`); }); }
  const S2=Object.keys(pre).length?lkPreScene(S,pre):S; if(S2!==S){ S2.layers.forEach(L=>{ const o=S.layers.find(x=>x.id===L.id); if(o){ L._c=o._c; L._items=o._items; L._img=o._img; } }); }
  const html=sceneObsHTML(S2,{pre}); const tc=document.createElement('canvas'); tc.width=192; tc.height=108; try{ sceneDraw(tc.getContext('2d'),192,108,S,6,{alpha:true,allVisible:true}); }catch(e){}
  return lkPublish('escena',lkSlug(S.name),S.name,html,{scene:S.id},tc.toDataURL('image/jpeg',0.7)); }
// al guardar una escena con enlace, se actualiza sola (con calma: 1,5 s después del último cambio)
let lkTimer=null; const lkQueue=new Set();
function lkAfterSave(S){ if(!NEU||!S) return; const r=lkReg(), key='escena/'+lkSlug(S.name); if(!r[key]) return; lkQueue.add(S.id); clearTimeout(lkTimer);
  lkTimer=setTimeout(async()=>{ for(const id of [...lkQueue]){ lkQueue.delete(id); const s=scStore.scenes[id]; if(!s) continue; try{ await (lkCfg.light?lkPublishLight(s):lkPublishScene(s)); }catch(e){ say('lkStatus','No se pudo actualizar el enlace de «'+s.name+'»: '+errTxt(e)); } } },1500); }
async function lkPublishLight(S){ return lkPublishScene(S); }
const seSave0 = seSave;
seSave = function(){ seSave0(); try{ if(SC.S) lkAfterSave(SC.S); }catch(e){} }; window.__sc.save=seSave;
// ---- elementos de las pestañas (Stream, Redes…): publicar el elemento como enlace; se actualiza solo al cambiar ----
async function lkPublishKit(K,c){ const sn=K.snapshot(), E=elOf(sn.cfg), st=K.state(); const rows=obsRows([sn]); const kind=K.o.tab, slug=lkSlug(sn.cfg.kind);
  const html=obsHTML(rows,{id:'kit_'+kind+'_'+st.kind,mode:'order',every:+st.exp.obsEvery||0,first:+st.exp.obsFirst||0,once:false,onShow:!!st.exp.obsShow,dyn:!!st.exp.obsDyn,persist:!!(E.persistable&&(st.exp.persist||E.alwaysOn)),live:!!E.live});
  const tc=document.createElement('canvas'); tc.width=192; tc.height=108; try{ elDraw(tc.getContext('2d'),192,108,E.still?E.still(sn.cfg):1,sn.cfg,true); }catch(e){}
  return lkPublish(kind,slug,E.label,html,{tab:kind,kind:sn.cfg.kind,h:hashStr(JSON.stringify(sn.cfg))},tc.toDataURL('image/jpeg',0.7)); }
setInterval(async()=>{ if(!NEU||busy) return; const r=lkReg(); for(const v of Object.values(r)){ if(!v.ref||!v.ref.tab) continue; const K=KIT[v.ref.tab]; if(!K||K.state().kind!==v.ref.kind) continue;
    const h=hashStr(JSON.stringify(K.snapshot().cfg)); if(h!==v.ref.h){ try{ await lkPublishKit(K); }catch(e){} } } },2000);
// ---- panel «Enlaces en vivo» (Ajustes) y «Mis enlaces de OBS» ----
function lkCopy(txt,who){ (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>say(who||'lkStatus','Copiado: '+txt)).catch(()=>{ say(who||'lkStatus','Cópialo a mano: '+txt); }); }
function lkList(){ const box=$('lkList'); if(!box) return; const r=Object.values(lkReg()); box.innerHTML=r.length?r.map(v=>`<div class="lkrow"><img src="${esc(v.thumb||'')}" alt="" width="96" height="54"><div><b>${esc(v.name)}</b><br><code>${esc(v.url)}</code><br><small class="hint">${esc(v.path)}</small></div>
  <div class="btnrow"><button data-lkc="${esc(v.url)}">Copiar enlace para OBS</button><button data-lkc="${esc(v.url)}#test">#test</button><button data-lkc="${esc(v.url)}#vertical">#vertical</button><button data-lkc="${esc(v.path)}">Copiar archivo local</button><button data-lkdel="${esc(v.kind+'/'+v.slug)}">Quitar de la lista</button></div></div>`).join(''):'<p class="hint">Todavía no hay enlaces. En Escenas: «Publicar como enlace en vivo»; en Stream y las demás pestañas: «Enlace en vivo para OBS».</p>'; }
function lkFill(){ if(!$('lkPort')) return; $('lkPort').value=lkCfg.port; $('lkDir').value=lkCfg.dir; $('lkServer').checked=!!lkCfg.server; $('lkKeep').checked=!!lkCfg.keep; $('lkStartup').checked=!!lkCfg.startup; $('lkLight').checked=!!lkCfg.light; lkList(); }
async function lkStartup(on){ if(!NEU) return; try{ const app=await Neutralino.os.getEnv('APPDATA'), f=join(app,'Microsoft\\Windows\\Start Menu\\Programs\\Startup\\ChokyStudio.vbs'), exe=(window.NL_ARGS&&NL_ARGS[0])||'';
    if(on&&exe){ await Neutralino.filesystem.writeFile(f,`CreateObject("WScript.Shell").Run """${exe}""", 7, False\r\n`); say('lkStatus','Se abrirá con Windows, minimizado.'); }
    else { await Neutralino.filesystem.remove(f).catch(()=>{}); say('lkStatus','Ya no se abre con Windows.'); } }catch(e){ say('lkStatus','No pude cambiar el inicio con Windows: '+errTxt(e)); } }
document.addEventListener('click',async e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.lkc){ lkCopy(b.dataset.lkc); return; }
  if(b.dataset.lkdel){ const r=lkReg(); delete r[b.dataset.lkdel]; lkRegSet(r); lkList(); return; }
  if(b.id==='lkTestSrv'){ say('lkStatus','Arrancando…'); say('lkStatus','Servidor: '+await lkStartServer()); return; }
  if(b.id==='scLink'){ if(!NEU){ say('scSt','Los enlaces en vivo son del programa de PC. En el navegador usa «Descargar la escena para OBS».'); return; }
    run(`Enlace en vivo · ${SC.S.name}`, async ()=>{ const v=await lkPublishScene(SC.S); if(lkCfg.server) await lkStartServer(); saved={dir:true,path:v.path,size:0,count:1}; say('scSt',`Enlace listo: ${v.url} (o el archivo ${v.path}). Al cambiar la escena, OBS se actualiza solo.`); lkCopy(v.url,'scSt'); }); return; }
  if(b.dataset.kitlink!==undefined){ const K=KIT[b.dataset.kitlink]; if(!K) return; if(!NEU){ say(b.dataset.kitlink+'_st','Los enlaces en vivo son del programa de PC. En el navegador usa «Descargar para OBS».'); return; }
    run(`Enlace en vivo · ${K.o.tab}`, async ()=>{ await K.loadAssets(); const v=await lkPublishKit(K); if(lkCfg.server) await lkStartServer(); saved={dir:true,path:v.path,size:0,count:1}; say(b.dataset.kitlink+'_st',`Enlace listo: ${v.url}. Al cambiar los ajustes, OBS se actualiza solo.`); lkCopy(v.url,b.dataset.kitlink+'_st'); }); return; } });
document.addEventListener('change',e=>{ const t=e.target; if(!t.id||!/^lk/.test(t.id)) return;
  if(t.id==='lkPort') lkCfg.port=clamp(+t.value||52750,1024,65535); if(t.id==='lkDir') lkCfg.dir=t.value.trim(); if(t.id==='lkServer') lkCfg.server=t.checked; if(t.id==='lkKeep') lkCfg.keep=t.checked; if(t.id==='lkLight') lkCfg.light=t.checked;
  if(t.id==='lkStartup'){ lkCfg.startup=t.checked; lkStartup(t.checked); } lkSave(); });
/* v4.10: «Modo ligero» escondido (el pre-render funciona pero en las pruebas no bajó el tiempo por fotograma: ver PENDIENTES.md) */
lkCfg.light=false;
lkFill();
// al abrir el programa: el servidor (si está activado); al cerrarlo: lo para salvo «seguir sirviendo»
if(NEU){ setTimeout(()=>{ if(lkCfg.server&&Object.keys(lkReg()).length) lkStartServer().then(s=>say('lkStatus','Servidor de enlaces: '+s)); },2500);
  try{ Neutralino.events.on('windowClose',async()=>{ if(!lkCfg.keep) await lkStopServer(); }); }catch(e){} }
window.__lk={cfg:()=>lkCfg, reg:lkReg, loader:lkLoader, ps:LK_PS, publish:lkPublish, publishScene:lkPublishScene, prerender:lkPrerender, slug:lkSlug, preOK:lkPreOK, publishKit:lkPublishKit, start:lkStartServer, stop:lkStopServer, ping:lkPing, afterSave:lkAfterSave};
