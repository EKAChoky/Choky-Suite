// ---------- archivos guardados (fotos y sonidos de presets y listas, sin duplicar) ----------
const AKEY='subBtnAsset_';
function hashStr(s){ let h1=0x811c9dc5, h2=7; for(let i=0;i<s.length;i++){ const c2=s.charCodeAt(i); h1=Math.imul(h1^c2,16777619)>>>0; h2=Math.imul(h2+c2,31)>>>0; } return h1.toString(36)+h2.toString(36)+s.length.toString(36); }
// En el .exe, si el almacenamiento del navegador se llena, los archivos se guardan junto al programa (carpeta .storage).
const fileAssets = {}, NEU_A = !!(window.Neutralino && window.NL_PORT);
function assetPut(url){ if(!url) return ''; const k2=hashStr(url);
  if (fileAssets[k2]) return k2;
  try{ if(localStorage.getItem(AKEY+k2)===null) localStorage.setItem(AKEY+k2,url); }
  catch(e){ if(!NEU_A) throw new Error('no queda espacio para guardar la foto o el sonido. Borra presets o listas que no uses.');
    fileAssets[k2]=url; Neutralino.storage.setData('a_'+k2,url).catch(err=>assetErr('No se pudo guardar el archivo junto al programa: '+((err&&err.message)||err))); }
  return k2; }
function assetGet(k2){ if(!k2) return ''; try{ const v=localStorage.getItem(AKEY+k2); if(v) return v; }catch(e){} return fileAssets[k2]||''; }
function assetErr(m){ try{ say('pStatus',m); }catch(e){} console.error(m); }
async function assetLoadFiles(){ if(!NEU_A) return; try{ for(const k of await Neutralino.storage.getKeys()) if(k.startsWith('a_')) fileAssets[k.slice(2)]=await Neutralino.storage.getData(k); }catch(e){} }
function snapRefs(sn,set){ if(!sn) return; if(sn.cfg){ cfgRefs(sn.cfg,set); const p=sn.cfg._prof; if(p) for(const k of [p.logo,p.avatar,...(p.nets||[]).map(n=>n.icon)]) if(k) set.add(k); } if(sn.photo) set.add(sn.photo); Object.values(sn.snd||{}).forEach(v=>v&&v.k&&set.add(v.k)); }
// archivos de las escenas (se leen del almacenamiento para no depender del orden de carga)
function sceneRefsAll(used){ let st; try{ st=JSON.parse(localStorage.getItem('chokyScenes')||'{}')||{}; }catch(e){ throw new Error('no se pudieron leer las escenas'); } Object.values(st.scenes||{}).forEach(S=>seSceneRefs(S,used)); }
function assetGC(){ if(projectIssue) return; const used=new Set(); profileRefs(used); alertRefs(used); Object.values(KIT).forEach(K=>K.refs(used)); Object.values(presets()).forEach(p=>snapRefs(p,used)); [...Object.values(lists()),list].forEach(l=>(l.rows||[]).forEach(r=>snapRefs(r.snap,used)));
  sceneRefsAll(used); seHistoryRefs(used); projectAssetRefs(used); creativeRefs(used); memeHistoryRefs(used); try{ utRefs(used); }catch(e){}
  try{ Object.keys(localStorage).filter(k2=>k2.startsWith(AKEY)&&!used.has(k2.slice(AKEY.length))).forEach(k2=>localStorage.removeItem(k2)); }catch(e){}
  Object.keys(fileAssets).filter(k2=>!used.has(k2)).forEach(k2=>{ delete fileAssets[k2]; (Neutralino.storage.removeData?Neutralino.storage.removeData('a_'+k2):Neutralino.storage.setData('a_'+k2,null)).catch(()=>{}); }); }
const cleanCfg = c=>{ const o=Object.assign({},c); delete o._photo; return JSON.parse(JSON.stringify(o)); };
function snapshot(){ // todos los ajustes actuales + foto + sonidos propios
  const snd={}; EVS.forEach(([e])=>{ if(cfg['s_'+e]==='file' && userURL[e]) snd[e]={k:assetPut(userURL[e]), n:userName[e]||'propio'}; });
  return {cfg:cleanCfg(cfg), photo:assetPut(photoURL), snd}; }
const asSnap = p => p && p.cfg ? p : {cfg:p||{}, photo:null, snd:{}}; // presets antiguos (v2) = solo ajustes
function loadSnap(sn){ sn=asSnap(sn); cfg=Object.assign({},DEF,sn.cfg); if(!THEMES[cfg.tema]) cfg.tema='none'; if(!PLAT[cfg.plat]) cfg.plat='yt';
  if(sn.photo||activeProject()){ const u=assetGet(sn.photo); try{ localStorage.setItem(projectEditorKey('subBtnPhoto'),u); }catch(e){} setPhoto(u); }
  Object.entries(sn.snd||{}).forEach(([e,v])=>{ const u=assetGet(v.k); if(u){ loadUser(e,u,v.n); try{ localStorage.setItem(projectEditorKey('subBtnSnd_'+e),JSON.stringify({n:v.n,u})); }catch(err){} } });
  fill(); ensureFont(); replay(); }

