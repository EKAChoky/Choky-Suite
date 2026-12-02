// v4.4 (M4): tus temas (localStorage chokyThemes = {id: datos del editor}). Se registran en THEMES al arrancar, antes de que
// se dibujen los selectores de tema, así salen en todas las pestañas, el calendario (Temas dinámicos), Packs y Escenas.
const UTKEY = 'chokyThemes';
let userThemes = (()=>{ try{ const o=JSON.parse(localStorage.getItem(UTKEY)||'{}'); return o&&typeof o==='object'?o:{}; }catch(e){ return {}; } })();
function utSave(){ localStorage.setItem(UTKEY, JSON.stringify(userThemes)); }
utRegister(userThemes);
// imágenes PNG de partículas (se cargan al arrancar y al subirlas)
async function utLoadImgs(){ for(const u of Object.values(userThemes)) if(u.pImg&&!ASSET_IMGS[u.pImg]){ const url=assetGet(u.pImg); if(url){ try{ const im=await loadImg(url); if(im) ASSET_IMGS[u.pImg]=im; }catch(e){} } } }
// para los .html de OBS / alertas / escenas: tus temas + sus imágenes, registrados con el mismo código del motor
function userThemesSrc(){ if(!Object.keys(userThemes).length) return ''; const imgs={};
  Object.values(userThemes).forEach(u=>{ if(u.pImg){ const d=assetGet(u.pImg); if(d) imgs[u.pImg]=d; } });
  const js=s=>JSON.stringify(s).replace(/</g,'\\u003c');
  return `\n;(function(){ var U=${js(userThemes)}, I=${js(imgs)}; for(var k in I){ var im=new Image(); im.src=I[k]; ASSET_IMGS[k]=im; } utRegister(U); })();\n`; }
function utRefs(set){ Object.values(userThemes).forEach(u=>{ if(u.pImg) set.add(u.pImg); }); }
