// ---------- presets ----------
const PKEY='subBtnPresets';
const presets=()=>{ try{ return JSON.parse(localStorage.getItem(PKEY)||'{}')||{}; }catch(e){ return {}; } };
function listPresets(sel){ const p=presets(), names=Object.keys(p).sort((a,b)=>a.localeCompare(b));
  const opts = names.length ? names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('') : '<option value="">(todavía no hay presets)</option>';
  $('presetSel').innerHTML = opts; $('lPreset').innerHTML = opts;
  if(sel) $('presetSel').value=sel;
  $('presetLoad').disabled=$('presetDel').disabled=$('lAddPreset').disabled=!names.length; }
$('presetSave').addEventListener('click',()=>{ const n=$('presetName').value.trim(); if(!n){ say('pStatus','Escribe un nombre para el preset.'); $('presetName').focus(); return; }
  try{ const p=presets(); p[n]=snapshot(); localStorage.setItem(PKEY,JSON.stringify(p)); say('pStatus','Preset "'+n+'" guardado (con foto y sonidos).'); }catch(e){ say('pStatus','No se pudo guardar el preset: '+e.message); }
  listPresets(n); });
$('presetLoad').addEventListener('click',()=>{ const n=$('presetSel').value, p=presets()[n]; if(!p) return;
  loadSnap(p); $('presetName').value=n; say('pStatus','Preset "'+n+'" cargado.'); });
$('presetDel').addEventListener('click',()=>{ const n=$('presetSel').value; if(!n) return;
  if(!confirm('¿Borrar el preset "'+n+'"? No se puede deshacer.')) return;
  const p=presets(); delete p[n]; try{ localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} assetGC(); listPresets(); say('pStatus','Preset "'+n+'" borrado.'); });

