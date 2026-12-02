// ---------- copia de seguridad (.json) ----------
// v4.5: bkData() = el contenido de la copia .json (también va dentro de la copia completa «Mi setup»)
function bkData(){ const used=new Set(), ps=presets(), ls=lists(); profileRefs(used); alertRefs(used); Object.values(KIT).forEach(K=>K.refs(used)); sceneRefsAll(used); utRefs(used);
  Object.values(ps).forEach(p=>snapRefs(asSnap(p),used)); [...Object.values(ls),list].forEach(l=>(l.rows||[]).forEach(r=>snapRefs(r.snap,used)));
  const assets={}; used.forEach(k2=>{ const u=assetGet(k2); if(u) assets[k2]=u; });
  const d=new Date(), stamp=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const data={app:'BotonesSuscripcion',version:VERSION,date:d.toISOString(),presets:ps,lists:ls,listCur:list,cal,profile,alerts:alCfg,shapes,packs,packCur:pack,kits:Object.fromEntries(Object.entries(KIT).map(([t,K])=>[t,{state:K.state(),presets:K.presets()}])),sb:Object.assign({},sbCfg,{password:''}),scenes:JSON.parse(seJSON(scStore)),sceneLayout:seMyLayout(),userThemes,quality:QUAL,assets};
  return {data,stamp}; }
$('bkExport').addEventListener('click',()=>{ const {data,stamp}=bkData();
  run(`botones_respaldo_${stamp}.json`, async n=>{ await deliver(n, new Blob([JSON.stringify(data)],{type:'application/json'})); }); });
$('bkImport').addEventListener('click',()=>$('bkFile').click());
$('bkFile').addEventListener('change',e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader();
  r.onload=()=>{ try{ const d=JSON.parse(r.result); if(!d||d.app!=='BotonesSuscripcion') throw new Error('este archivo no es una copia de Botones de suscripción');
      Object.entries(d.assets||{}).forEach(([k2,u])=>{ try{ if(localStorage.getItem(AKEY+k2)===null) localStorage.setItem(AKEY+k2,u); }catch(err){ throw new Error('no queda espacio para las fotos y sonidos'); } });
      const ps=Object.assign(presets(),d.presets||{}), ls=Object.assign(lists(),d.lists||{});
      localStorage.setItem(PKEY,JSON.stringify(ps)); localStorage.setItem(LKEY,JSON.stringify(ls));
      if(Array.isArray(d.cal)){ cal=d.cal; saveCal(); renderCal(); }
      if(d.profile&&typeof d.profile==='object'){ profile=Object.assign(cloneJ(PROFILE_DEFAULT),d.profile); saveProfile(); fillProfile(); loadProfileImages(); }
      if(d.alerts&&typeof d.alerts==='object'){ alCfg=Object.assign(cloneJ(ALERT_DEF),d.alerts); saveAl(); alFill(); renderAlRows(); Object.keys(alCfg.types||{}).forEach(k2=>alLoadFile(k2)); }
      if(d.kits&&typeof d.kits==='object') Object.entries(d.kits).forEach(([t,v])=>{ const K=KIT[t]; if(!K||!v) return; try{ localStorage.setItem('chokyPresets_'+t,JSON.stringify(Object.assign(K.presets(),v.presets||{}))); }catch(e){} if(v.state) K.setState(v.state); });
      if(d.packs&&typeof d.packs==='object'){ packs=Object.assign(packs,d.packs); try{ localStorage.setItem(PKS,JSON.stringify(packs)); }catch(e){} renderPack(); }
      if(d.shapes&&typeof d.shapes==='object'){ shapes=Object.assign(shapes,d.shapes); saveShapes(); applyMascotShape(); SHAPE_ED.forEach(e=>e.render()); }
      if(d.scenes&&d.scenes.scenes&&typeof d.scenes.scenes==='object'){ Object.assign(scStore.scenes,d.scenes.scenes); seSave(); if(curTab==='escenas'){ SC.S=null; TAB_HOOKS.escenas(); } }
      if(d.sceneLayout&&typeof d.sceneLayout==='object'){ try{ localStorage.setItem(SCLK,JSON.stringify(Object.assign(seMyLayout(),d.sceneLayout))); }catch(e){} }
      if(d.userThemes&&typeof d.userThemes==='object'){ try{ utImport({themes:d.userThemes}); utLoadImgs(); }catch(e){} }
      if(d.quality&&typeof d.quality==='object'){ QUAL=Object.assign({},QDEF,d.quality); qualSave(); qualApply(); qualPanel($('qualMore'),true); }
      if(d.sb&&typeof d.sb==='object'){ sbCfg=Object.assign({},SB_DEF,d.sb,{password:sbCfg.password}); saveSB(); sbFill(); }
      listPresets(); renderList();
      say('pStatus',`Importado: ${Object.keys(d.presets||{}).length} presets, ${Object.keys(d.lists||{}).length} listas${Array.isArray(d.cal)?', el calendario':''}${d.profile?' y tu perfil':''}.`); }
    catch(err){ say('pStatus','No se pudo importar: '+err.message); } e.target.value=''; };
  r.readAsText(f); });

