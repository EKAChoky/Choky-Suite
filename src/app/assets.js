// ---------- archivos guardados (fotos y sonidos de presets y listas, sin duplicar) ----------
const AKEY='subBtnAsset_';
function hashStr(s){ let h1=0x811c9dc5, h2=7; for(let i=0;i<s.length;i++){ const c2=s.charCodeAt(i); h1=Math.imul(h1^c2,16777619)>>>0; h2=Math.imul(h2+c2,31)>>>0; } return h1.toString(36)+h2.toString(36)+s.length.toString(36); }
function assetPut(url){ if(!url) return ''; const k2=hashStr(url);
  try{ if(localStorage.getItem(AKEY+k2)===null) localStorage.setItem(AKEY+k2,url); }catch(e){ throw new Error('no queda espacio para guardar la foto o el sonido. Borra presets o listas que no uses.'); } return k2; }
function assetGet(k2){ try{ return k2 ? (localStorage.getItem(AKEY+k2)||'') : ''; }catch(e){ return ''; } }
function snapRefs(sn,set){ if(!sn) return; if(sn.photo) set.add(sn.photo); Object.values(sn.snd||{}).forEach(v=>v&&v.k&&set.add(v.k)); }
function assetGC(){ const used=new Set(); Object.values(presets()).forEach(p=>snapRefs(p,used)); [...Object.values(lists()),list].forEach(l=>(l.rows||[]).forEach(r=>snapRefs(r.snap,used)));
  try{ Object.keys(localStorage).filter(k2=>k2.startsWith(AKEY)&&!used.has(k2.slice(AKEY.length))).forEach(k2=>localStorage.removeItem(k2)); }catch(e){} }
const cleanCfg = c=>{ const o=Object.assign({},c); delete o._photo; return JSON.parse(JSON.stringify(o)); };
function snapshot(){ // todos los ajustes actuales + foto + sonidos propios
  const snd={}; EVS.forEach(([e])=>{ if(cfg['s_'+e]==='file' && userURL[e]) snd[e]={k:assetPut(userURL[e]), n:userName[e]||'propio'}; });
  return {cfg:cleanCfg(cfg), photo:assetPut(photoURL), snd}; }
const asSnap = p => p && p.cfg ? p : {cfg:p||{}, photo:null, snd:{}}; // presets antiguos (v2) = solo ajustes
function loadSnap(sn){ sn=asSnap(sn); cfg=Object.assign({},DEF,sn.cfg); if(!THEMES[cfg.tema]) cfg.tema='none'; if(!PLAT[cfg.plat]) cfg.plat='yt';
  if(sn.photo){ const u=assetGet(sn.photo); if(u){ try{ localStorage.setItem('subBtnPhoto',u); }catch(e){} setPhoto(u); } }
  Object.entries(sn.snd||{}).forEach(([e,v])=>{ const u=assetGet(v.k); if(u){ loadUser(e,u,v.n); try{ localStorage.setItem('subBtnSnd_'+e,JSON.stringify({n:v.n,u})); }catch(err){} } });
  fill(); ensureFont(); replay(); }

