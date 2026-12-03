// ---------- v4.7: MASCOTA (Ajustes → Mi perfil) ----------
// La perrita (foto real, animada: cuerpo + pata que saluda, en assets/mascota), su foto original quieta, la mascota dibujada
// (en código) o una imagen subida. El build mete la perrita aquí; en la edición para compartir (npm run share) va null.
const MASCOT_BUILTIN = /*@mascota*/null;   // {body, paw, master, piv:[x,y]} (data URL)
const MASCOT_SRCS = ()=>[...(MASCOT_BUILTIN?[['perrita','Mi perrita (animada: saluda con la pata)'],['perrita_foto','Mi perrita (foto original, quieta)']]:[]),
  ['dibujada','Mascota dibujada'],...(profile.mascot?[['propia','Mi imagen subida']]:[])];
function mascotSrc(){ const s=profile.mascotSrc; if(s==='propia'&&profile.mascot) return 'propia'; if((s==='perrita'||s==='perrita_foto')&&MASCOT_BUILTIN) return s; if(s==='dibujada') return 'dibujada';
  if(!s&&profile.mascot) return 'propia'; return MASCOT_BUILTIN?'perrita':'dibujada'; }
// lo que se mete en los .html (OBS, alertas, escenas): {mascot} o {mascotParts}; vacío = la dibujada
function mascotExport(){ const s=mascotSrc(), B=MASCOT_BUILTIN; if(s==='propia') return {mascot:assetGet(profile.mascot)};
  if(s==='perrita') return {mascotParts:{body:B.body,paw:B.paw,piv:B.piv}}; if(s==='perrita_foto') return {mascot:B.master}; return {}; }
async function mascotApply(){ const ok=await mascotLoad(mascotExport()); if(!ok) say('pfStatus','No se pudo cargar la imagen de la mascota: se usa la mascota dibujada.'); }
window.__mascot = { src: ()=>mascotSrc(), srcs: ()=>MASCOT_SRCS(), exp: ()=>mascotExport(), profile: ()=>profile, set: (k,v)=>{ profile[k]=v; saveProfile(); } };   /* para las pruebas */
