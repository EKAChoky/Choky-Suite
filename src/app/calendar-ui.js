// ---------- CALENDARIO ----------
const CKEY='subBtnCal';
let cal; try{ cal=JSON.parse(localStorage.getItem(CKEY)||'null'); }catch(e){} if(!Array.isArray(cal)) cal=JSON.parse(JSON.stringify(CAL_DEFAULT));
const saveCal=()=>{ try{ localStorage.setItem(CKEY,JSON.stringify(cal)); }catch(e){} };
const MES3 = MESES.map(m=>m.slice(0,3));
function ruleText(r){ if(r.t==='fija') return `${r.d} ${MES3[r.m-1]}`+(r.m2?` – ${r.d2||r.d} ${MES3[r.m2-1]}`:'');
  if(r.t==='pascua'){ const f=o=>+o===0?'Pascua':`Pascua ${o>0?'+':'−'}${Math.abs(o)} d`; const o2=r.o2===undefined?r.o:r.o2; return f(r.o||0)+(+o2!==+(r.o||0)?' … '+f(o2):''); }
  if(r.t==='nth') return `${+r.n===-1?'último':r.n+'.º'} ${DIAS[r.wd]} de ${MESES[r.m-1]}`; return '?'; }
function spanText(h){ const y=new Date().getFullYear(), sp=ruleSpan(h.rule,y); if(!sp) return ''; const f=n=>{ const [,m,d]=dfrom(n); return `${d} ${MES3[m-1]}`; };
  const a=sp[0]-(+h.before||0), b=sp[1]+(+h.after||0); return a===b?f(a):`${f(a)} – ${f(b)}`; }
function renderCal(){ $('crows').innerHTML = cal.map((h,i)=>{ const T=THEMES[h.tema]||THEMES.none; return `<tr data-i="${i}" class="${h.on?'':'off'}">
  <td><input type="checkbox" data-a="on" ${h.on?'checked':''} aria-label="${esc(h.name)} activa"></td>
  <td><input type="number" data-a="prio" value="${+h.prio||0}" min="-9" max="9" aria-label="Prioridad de ${esc(h.name)}"></td>
  <td>${esc(h.name)}</td><td><span class="sw sm" style="background:${esc(swatchCss(T))}"></span>${esc(T.label)}</td><td>${esc(ruleText(h.rule))}</td>
  <td>${+h.before||0} / ${+h.after||0}</td><td>${spanText(h)}</td>
  <td class="acts"><button data-a="edit" aria-label="Editar ${esc(h.name)}">Editar</button><button data-a="del" aria-label="Quitar ${esc(h.name)}">✕</button></td></tr>`; }).join(''); }
$('crows').addEventListener('change',e=>{ const el=e.target, i=+el.closest('tr').dataset.i; if(el.dataset.a==='on'){ cal[i].on=el.checked; saveCal(); renderCal(); } if(el.dataset.a==='prio'){ cal[i].prio=+el.value||0; saveCal(); } });
let editI=-1;
const monthOpts = (blank)=>(blank?'<option value="">—</option>':'')+MESES.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('');
$('cfM').innerHTML=monthOpts(); $('cfM2').innerHTML=monthOpts(true); $('cfMn').innerHTML=monthOpts();
$('cfWd').innerHTML=DIAS.map((d,i)=>`<option value="${i}">${d}</option>`).join('');
$('cfTema').innerHTML=THEME_GROUPS.map(([g,l])=>`<optgroup label="${l}">${Object.keys(THEMES).filter(id=>THEMES[id].group===g).map(id=>`<option value="${esc(id)}">${esc(THEMES[id].label)}</option>`).join('')}</optgroup>`).join('');
function showType(){ document.querySelectorAll('#cForm [data-ty]').forEach(d=>d.hidden=d.dataset.ty!==$('cfType').value); }
$('cfType').addEventListener('change',showType);
function openForm(i){ editI=i; const h=i>=0?cal[i]:{name:'',tema:'hito',rule:{t:'fija',m:new Date().getMonth()+1,d:new Date().getDate()},before:0,after:0,on:true,prio:0}, r=h.rule;
  $('cfTitle').textContent=i>=0?'Editar "'+h.name+'"':'Nueva fecha propia'; $('cfName').value=h.name; $('cfTema').value=h.tema; $('cfType').value=r.t;
  $('cfM').value=r.m||1; $('cfD').value=r.d||1; $('cfM2').value=r.m2||''; $('cfD2').value=r.d2||''; $('cfO').value=r.o??0; $('cfO2').value=r.o2??r.o??0;
  $('cfN').value=r.n||1; $('cfWd').value=r.wd??0; $('cfMn').value=r.m||1; $('cfB').value=+h.before||0; $('cfA').value=+h.after||0; $('cfP').value=+h.prio||0; $('cfOn').checked=h.on!==false;
  showType(); $('cForm').hidden=false; $('cfName').focus(); }
$('crows').addEventListener('click',e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; const i=+b.closest('tr').dataset.i;
  if(b.dataset.a==='edit') openForm(i); else if(b.dataset.a==='del' && confirm('¿Quitar "'+cal[i].name+'" del calendario?')){ cal.splice(i,1); saveCal(); renderCal(); } });
$('cAdd').addEventListener('click',()=>openForm(-1));
$('cfCancel').addEventListener('click',()=>{ $('cForm').hidden=true; });
$('cfOk').addEventListener('click',()=>{ const ty=$('cfType').value, name=$('cfName').value.trim(); if(!name){ say('cStatus','Ponle un nombre a la fecha.'); $('cfName').focus(); return; }
  let rule; const day=v=>Math.min(31,Math.max(1,Math.round(+v||1)));
  if(ty==='fija'){ rule={t:'fija',m:+$('cfM').value,d:day($('cfD').value)}; if($('cfM2').value){ rule.m2=+$('cfM2').value; rule.d2=day($('cfD2').value||rule.d); } }
  else if(ty==='pascua') rule={t:'pascua',o:Math.round(+$('cfO').value||0),o2:Math.round(+$('cfO2').value||0)};
  else rule={t:'nth',m:+$('cfMn').value,wd:+$('cfWd').value,n:+$('cfN').value};
  const h={id:editI>=0?cal[editI].id:'propia_'+Date.now(),name,tema:$('cfTema').value,rule,before:Math.max(0,Math.round(+$('cfB').value||0)),after:Math.max(0,Math.round(+$('cfA').value||0)),on:$('cfOn').checked,prio:Math.round(+$('cfP').value||0)};
  if(editI>=0) cal[editI]=h; else cal.push(h); saveCal(); renderCal(); $('cForm').hidden=true; say('cStatus','Fecha "'+name+'" guardada.'); });
$('cReset').addEventListener('click',()=>{ if(!confirm('¿Restaurar el calendario por defecto? Se pierden tus fechas propias y cambios.')) return; cal=JSON.parse(JSON.stringify(CAL_DEFAULT)); saveCal(); renderCal(); say('cStatus','Calendario restaurado.'); });
const today=new Date(); $('cSim').value=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
$('cSimBtn').addEventListener('click',()=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec($('cSim').value); if(!m){ say('cStatus','Elige una fecha.'); return; }
  const d=new Date(+m[1],+m[2]-1,+m[3]), h=holidayFor(cal,d), txt=`${+m[3]} de ${MESES[+m[2]-1]} de ${m[1]}: `;
  const c2 = h ? applyHoliday(cfg,h) : cfg;
  say('cStatus', h ? txt+`${h.name} → tema ${THEMES[h.tema].label}.` : txt+`no es festivo → tu tema (${THEMES[cfg.tema].label}).`);
  startPv([{cfg:Object.assign({},c2),ub:userBuf}],[h?`Simulación ${m[3]}/${m[2]}/${m[1]}: ${h.name}`:`Simulación ${m[3]}/${m[2]}/${m[1]}: día normal`],0); });

