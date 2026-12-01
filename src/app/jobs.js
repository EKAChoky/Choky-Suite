// ---------- filas de lista / presets → trabajo listo para dibujar ----------
const imgCache={}, audCache={};
const loadImg = url=>new Promise(res=>{ if(!url) return res(null); const im=new Image(); im.onload=()=>res(im); im.onerror=()=>res(null); im.src=url; });
async function jobFrom(sn){ sn=asSnap(sn); const c=Object.assign({},DEF,sn.cfg); if(!THEMES[c.tema]) c.tema='none'; if(!PLAT[c.plat]) c.plat='yt';
  if(sn.photo){ if(!(sn.photo in imgCache)) imgCache[sn.photo]=await loadImg(assetGet(sn.photo)); c._photo=imgCache[sn.photo]; } else c._photo=null;
  const ub={}; for(const [e] of EVS){ const v=sn.snd&&sn.snd[e]; if(v&&v.k){ if(!audCache[v.k]){ try{ audCache[v.k]=await getAC().decodeAudioData(await (await fetch(assetGet(v.k))).arrayBuffer()); }catch(err){} } ub[e]=audCache[v.k]; } }
  return {cfg:c, ub}; }

