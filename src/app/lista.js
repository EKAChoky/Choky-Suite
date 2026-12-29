// ---------- LISTA ----------
const LKEY='subBtnLists', LCUR='subBtnListCur';
const newList = ()=>({name:'',mode:'order',every:10,first:2,once:false,gap:1,fmt:'mov',single:false,rows:[]});
const lists=()=>{ try{ return JSON.parse(localStorage.getItem(LKEY)||'{}')||{}; }catch(e){ return {}; } };
let list = newList(); try{ const s=JSON.parse(localStorage.getItem(LCUR)||'null'); if(s&&Array.isArray(s.rows)) list=Object.assign(newList(),s); }catch(e){}
function saveCur(){ try{ localStorage.setItem(LCUR,JSON.stringify(list)); }catch(e){ say('lStatus','No se pudo guardar la lista: '+e.message); } }
let rid=Date.now();
const rowLabel = r=>{ const c=r.snap.cfg; return (c.kind&&c.kind!=='sub') ? `${elOf(c).label} · ${(THEMES[c.tema]||THEMES.none).label}` : `${(PLAT[c.plat]||PLAT.yt).label} · ${(THEMES[c.tema]||THEMES.none).label}`; };
function renderList(){
  const tb=$('lrows');
  tb.innerHTML = list.rows.length ? list.rows.map((r,i)=>{ const c=(r.snap.cfg.kind&&r.snap.cfg.kind!=='sub')?kitResolve(r.snap.cfg):Object.assign({},DEF,r.snap.cfg), P=PLAT[c.plat]||PLAT.yt, T=THEMES[c.tema]||THEMES.none;
    return `<tr draggable="true" data-i="${i}" class="${r.on?'':'off'}"><td class="grab" title="Arrastra para mover" aria-hidden="true">⠿</td>
      <td><input type="checkbox" data-a="on" ${r.on?'checked':''} aria-label="Fila ${i+1} activa"></td><td>${i+1}</td>
      <td><input type="text" data-a="name" value="${esc(r.name)}" aria-label="Nombre de la fila ${i+1}"></td>
      <td>${(c.kind&&c.kind!=='sub')?esc(elOf(c).label):`<span class="dot" style="background:${esc(cssColor(P.btn||c.accent))}"></span>${esc(P.label)}`}</td>
      <td><span class="sw sm" style="background:${esc(swatchCss(T))}"></span>${esc(T.label)}</td>
      <td>${elDur(c).toFixed(1)} s</td>
      <td class="acts"><button data-a="prev" title="Ver en la vista previa" aria-label="Ver fila ${i+1}">▶</button><button data-a="dup" title="Duplicar" aria-label="Duplicar fila ${i+1}">⧉</button><button data-a="up" title="Subir" aria-label="Subir fila ${i+1}">↑</button><button data-a="down" title="Bajar" aria-label="Bajar fila ${i+1}">↓</button><button data-a="del" title="Quitar" aria-label="Quitar fila ${i+1}">✕</button></td></tr>`; }).join('')
    : '<tr><td colspan="8" class="hint" style="padding:14px">La lista está vacía. Añade los ajustes actuales o un preset.</td></tr>';
  $('lName').value=list.name; $('lMode').value=list.mode; $('lEvery').value=list.every; $('lFirst').value=list.first; $('lGap').value=list.gap;
  $('lOnce').checked=!!list.once; $('lFmt').value=list.fmt; $('lSingle').checked=!!list.single;
  const ls=lists(), names=Object.keys(ls).sort((a,b)=>a.localeCompare(b));
  $('lSel').innerHTML = names.length ? names.map(n=>`<option value="${esc(n)}">${esc(n)} (${ls[n].rows.length})</option>`).join('') : '<option value="">(no hay listas guardadas)</option>';
  if(list.name && ls[list.name]) $('lSel').value=list.name;
  $('lOpen').disabled=$('lDel').disabled=!names.length; saveCur(); }
function addRow(sn,name){ list.rows.push({id:++rid,on:true,name:name||rowLabel({snap:sn}),snap:sn}); renderList(); }
$('lAddCur').addEventListener('click',()=>{ try{ const kit=KIT[curTab]; addRow(kit ? kit.snapshot() : snapshot(), kit ? TAB_INFO[curTab][0]+' · '+elOf(kit.cfg()).label : undefined); say('lStatus','Fila añadida con los ajustes actuales.'); }catch(e){ say('lStatus',e.message); } });
$('lAddPreset').addEventListener('click',()=>{ const n=$('lPreset').value, p=presets()[n]; if(!p) return; addRow(JSON.parse(JSON.stringify(asSnap(p))),n); say('lStatus','Preset "'+n+'" añadido a la lista.'); });
const tbody=$('lrows');
tbody.addEventListener('click',async e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; const i=+b.closest('tr').dataset.i, a=b.dataset.a, R=list.rows;
  if(a==='del') R.splice(i,1); else if(a==='dup') R.splice(i+1,0,{...JSON.parse(JSON.stringify(R[i])),id:++rid,name:R[i].name+' (copia)'});
  else if(a==='up'&&i>0) [R[i-1],R[i]]=[R[i],R[i-1]]; else if(a==='down'&&i<R.length-1) [R[i+1],R[i]]=[R[i],R[i+1]];
  else if(a==='prev'){ const tab=curTab, j=await jobFrom(R[i].snap); await ensureFont([j.cfg.font]); if(curTab!==tab) return; startPv([j],[`Fila ${i+1}: ${R[i].name}`],0); return; }
  renderList(); });
tbody.addEventListener('change',e=>{ const el=e.target; if(el.dataset.a!=='on') return; const i=+el.closest('tr').dataset.i; list.rows[i].on=el.checked; renderList(); });
tbody.addEventListener('input',e=>{ const el=e.target; if(el.dataset.a!=='name') return; list.rows[+el.closest('tr').dataset.i].name=el.value; saveCur(); });
let dragI=-1;
tbody.addEventListener('dragstart',e=>{ const tr=e.target.closest('tr[data-i]'); if(!tr) return; dragI=+tr.dataset.i; tr.classList.add('drag'); e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain',String(dragI)); });
tbody.addEventListener('dragover',e=>{ if(dragI<0) return; e.preventDefault(); });
tbody.addEventListener('drop',e=>{ const tr=e.target.closest('tr[data-i]'); if(!tr||dragI<0) return; e.preventDefault(); const to=+tr.dataset.i; const [r]=list.rows.splice(dragI,1); list.rows.splice(to,0,r); dragI=-1; renderList(); });
tbody.addEventListener('dragend',()=>{ dragI=-1; tbody.querySelectorAll('.drag').forEach(t=>t.classList.remove('drag')); });
[['lMode','mode',String],['lEvery','every',Number],['lFirst','first',Number],['lGap','gap',Number],['lFmt','fmt',String]].forEach(([id,k2,f])=>$(id).addEventListener('input',()=>{ list[k2]=f($(id).value); saveCur(); }));
[['lOnce','once'],['lSingle','single']].forEach(([id,k2])=>$(id).addEventListener('change',()=>{ list[k2]=$(id).checked; saveCur(); }));
$('lName').addEventListener('input',()=>{ list.name=$('lName').value; saveCur(); });
$('lSave').addEventListener('click',()=>{ const n=$('lName').value.trim(); if(!n){ say('lStatus','Escribe un nombre para la lista.'); $('lName').focus(); return; }
  list.name=n; const ls=lists(); ls[n]=JSON.parse(JSON.stringify(list)); try{ localStorage.setItem(LKEY,JSON.stringify(ls)); say('lStatus','Lista "'+n+'" guardada.'); }catch(e){ say('lStatus','No se pudo guardar: '+e.message); } renderList(); });
$('lOpen').addEventListener('click',()=>{ const n=$('lSel').value, l=lists()[n]; if(!l) return; list=Object.assign(newList(),JSON.parse(JSON.stringify(l))); renderList(); say('lStatus','Lista "'+n+'" abierta.'); });
$('lNew').addEventListener('click',()=>{ list=newList(); renderList(); say('lStatus','Lista nueva vacía. La anterior sigue guardada si la guardaste con nombre.'); });
$('lDel').addEventListener('click',()=>{ const n=$('lSel').value; if(!n) return; if(!confirm('¿Borrar la lista guardada "'+n+'"? No se puede deshacer.')) return;
  const ls=lists(); delete ls[n]; try{ localStorage.setItem(LKEY,JSON.stringify(ls)); }catch(e){} assetGC(); renderList(); say('lStatus','Lista "'+n+'" borrada.'); });
function shuffled(a){ const b=[...a]; for(let j=b.length-1;j>0;j--){ const r=Math.floor(Math.random()*(j+1)); [b[j],b[r]]=[b[r],b[j]]; } return b; }
$('lTest').addEventListener('click',async ()=>{ if(pv){ endPv(); return; } const rows=list.rows.filter(r=>r.on); if(!rows.length){ say('lStatus','La lista no tiene filas activas.'); return; }
  const tab=curTab, ord = list.mode==='order' ? rows : shuffled(rows); const jobs=[]; for(const r of ord) jobs.push(await jobFrom(r.snap));
  await ensureFont(jobs.map(j=>j.cfg.font)); if(curTab!==tab) return; startPv(jobs, ord.map(r=>`Probando lista: ${r.name}`), +list.gap||0); $('lTest').textContent='Detener'; });

