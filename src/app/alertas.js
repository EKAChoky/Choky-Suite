
// ---------- PESTAÑA ALERTAS ----------
const ALKEY='chokyAlerts';
let alCfg=cloneJ(ALERT_DEF); try{ Object.assign(alCfg, JSON.parse(localStorage.getItem(ALKEY)||'{}')); }catch(e){}
if(!alCfg.types||typeof alCfg.types!=='object') alCfg.types={};
if(!THEMES[alCfg.tema]) alCfg.tema='none';
const saveAl=()=>{ try{ localStorage.setItem(ALKEY,JSON.stringify(alCfg)); }catch(e){ say('alStatus','No se pudo guardar: '+e.message); } };
const alA=()=>Object.assign({},alCfg,{brand:(profile.colors&&profile.colors[1])||'#7B5EF8'});
let alPv={kind:'follow', platform:'tw', ev:null};
const alUB={};   // sonidos propios ya decodificados, por tipo
async function alLoadFile(kind){ const ty=alCfg.types[kind]; if(!ty||ty.snd!=='file'||!ty.file){ delete alUB[kind]; return; }
  if(!audCache[ty.file]){ try{ audCache[ty.file]=await getAC().decodeAudioData(await (await fetch(assetGet(ty.file))).arrayBuffer()); }catch(e){ say('alStatus','No se pudo leer el sonido propio de '+ALERT_TYPES[kind].label+'.'); return; } }
  alUB[kind]=audCache[ty.file]; }
function alertJob(){ const ev=Object.assign({kind:alPv.kind, platform:alPv.platform}, ALERT_SAMPLE[alPv.kind]||{}, alPv.ev||{});
  return {cfg:Object.assign(alertFlat(alA(),ev),{_alert:true}), ub:{hit:alUB[ev.kind]||null}}; }

// aspecto
$('alTemas').innerHTML = `<div class="chips">${tChip('none')}</div>` + THEME_GROUPS.map(([g,l])=>{ const ts=Object.keys(THEMES).filter(id=>THEMES[id].group===g);
  return ts.length?`<p class="tgl">${l}</p><div class="chips">${ts.map(tChip).join('')}</div>`:''; }).join('');
const AL_IDS=[['alCorner','corner'],['alD3','d3'],['alCard','card'],['alSizeH','sizeH',1],['alSizeV','sizeV',1],['alOffX','offX',1],['alOffY','offY',1],['alAccent','accent'],['alFont','font'],['alPv','preview'],['alFxSize','fxSize',1],['alFxGlow','fxGlow',1],['alVres','vres'],['alVw','vw',1],['alVh','vh',1]];
function alFill(){ AL_IDS.forEach(([id,k2])=>{ $(id).value=alCfg[k2]; }); $('alMsg').checked=alCfg.showMsg!==false; $('alDyn').checked=!!alCfg.dyn;
  document.querySelectorAll('#alTemas .chip').forEach(b=>b.setAttribute('aria-pressed', b.dataset.t===alCfg.tema));
  $('alVwWrap').hidden=$('alVhWrap').hidden=alCfg.vres!=='custom'; say('alFxSizeV',(alCfg.fxSize??30)+' %'); say('alFxGlowV',(alCfg.fxGlow??100)+' %'); say('alSizeHV',alCfg.sizeH+' %'); say('alSizeVV',alCfg.sizeV+' %'); }
AL_IDS.forEach(([id,k2,num])=>$(id).addEventListener('input',()=>{ alCfg[k2]=num?(+$(id).value||0):$(id).value; saveAl(); alFill();
  if(k2==='preview'&&curTab==='alertas'){ setPreviewAspect(alCfg.preview); } if(k2==='font') ensureFont([alCfg.font]); }));
$('alMsg').addEventListener('change',()=>{ alCfg.showMsg=$('alMsg').checked; saveAl(); });
$('alDyn').addEventListener('change',()=>{ alCfg.dyn=$('alDyn').checked; saveAl(); });
$('alTemas').addEventListener('click',e=>{ const b=e.target.closest('.chip'); if(!b) return; alCfg.tema=b.dataset.t; saveAl(); alFill(); replay(); });

// probar
$('alTests').innerHTML=Object.entries(ALERT_TYPES).map(([k2,v])=>`<button class="chip" data-al="${k2}">${esc(v.label)}</button>`).join('');
function alPlay(kind, ev){ const changed=alPv.kind!==kind; alPv={kind, platform:(ev&&ev.platform)||$('alTestPlat').value, ev:ev||null}; if(curTab!=='alertas') return; if(changed) renderAlertAudio(); ensureFont([alCfg.font]); replay(); }
$('alTests').addEventListener('click',e=>{ const b=e.target.closest('[data-al]'); if(b){ unlockTabAudio(); alPlay(b.dataset.al); } });
function alertFromLive(ev){ if(ALERT_TYPES[ev.kind] && curTab==='alertas') alPlay(ev.kind, ev); }   // eventos reales de Streamer.bot en la vista previa

// tabla de tipos
const alSndOpts='<option value="auto">Del tema</option>'+sndOpts;
let alFileFor='';
function renderAlRows(){ $('alRows').innerHTML=Object.keys(ALERT_TYPES).map(k2=>{ const ty=alertType(alCfg,k2); return `<tr data-k="${k2}" class="${ty.on===false?'off':''}">
  <td><input type="checkbox" data-a="on" ${ty.on!==false?'checked':''} aria-label="${esc(ty.label)} activa"></td><td>${esc(ty.label)}</td>
  <td><input type="text" data-a="title" value="${esc(ty.title)}" aria-label="Título de ${esc(ty.label)}"></td>
  <td><input type="text" data-a="text" value="${esc(ty.text)}" aria-label="Texto de ${esc(ty.label)}" style="min-width:230px"></td>
  <td><input type="number" data-a="dur" min="2.5" max="20" step="0.5" value="${+ty.dur}" aria-label="Duración de ${esc(ty.label)}"></td>
  <td class="acts"><button data-a="play" aria-label="Probar ${esc(ty.label)}">▶</button></td></tr>`; }).join('');
  renderAlertAudio(); }
const alSet=(k2,a,v)=>{ alCfg.types[k2]=Object.assign({},alCfg.types[k2]||{},{[a]:v}); saveAl(); };
$('alRows').addEventListener('input',e=>{ const el=e.target, a=el.dataset.a, k2=el.closest('tr[data-k]')?.dataset.k; if(!k2||!['title','text','dur'].includes(a)) return;
  alSet(k2,a,a==='dur'?+el.value:el.value); if(curTab==='alertas'&&alPv.kind===k2) replay(); });
$('alRows').addEventListener('change',async e=>{ const el=e.target, a=el.dataset.a, k2=el.closest('tr[data-k]')?.dataset.k; if(!k2) return;
  if(a==='on'){ alSet(k2,'on',el.checked); renderAlRows(); }
  });
$('alRows').addEventListener('click',e=>{ const b=e.target.closest('button[data-a=play]'); if(b){ unlockTabAudio(); alPlay(b.closest('tr').dataset.k); } });
$('alSndFile').addEventListener('change',e=>{ const f=e.target.files[0]; e.target.value=''; if(!f||!alFileFor) return; const r=new FileReader();
  r.onload=async()=>{ try{ const k=assetPut(r.result); alCfg.types[alFileFor]=Object.assign({},alCfg.types[alFileFor]||{},{snd:'file',file:k,fileName:f.name}); saveAl(); assetGC(); await alLoadFile(alFileFor); renderAlRows(); say('alStatus','Sonido propio puesto en '+ALERT_TYPES[alFileFor].label+'.'); }
    catch(err){ say('alStatus','No se pudo guardar el sonido: '+err.message); } }; r.readAsDataURL(f); });
$('alReset').addEventListener('click',()=>{ if(!confirm('¿Volver a los textos, duraciones y sonidos por defecto de todas las alertas?')) return; alCfg.types=Object.fromEntries(Object.entries(alCfg.types).filter(([k2,t])=>t&&t.cx).map(([k2,t])=>[k2,{cx:t.cx}])); saveAl(); assetGC(); renderAlRows(); });   // los diseños propios se mantienen
function renderAlertAudio(){
  const ty=alertType(alCfg,alPv.kind);
  $('alAudio').innerHTML=`<label>Evento<select data-alert-audio="kind">${Object.entries(ALERT_TYPES).map(([k,v])=>`<option value="${k}">${esc(v.label)}</option>`).join('')}</select></label>
    <div class="snd"><label>Sonido<select data-alert-audio="sound">${alSndOpts}</select></label>
    <input type="range" data-audio-volume="hit" aria-label="Volumen de la alerta" min="0" max="1.5" step="0.05" value="${+ty.vol}">
    <button type="button" class="mini" data-alert-audio="test" aria-label="Probar sonido de la alerta">▶</button>
    <p class="fn">${ty.snd==='file'?esc(ty.fileName||'archivo propio'):''}</p></div>`;
  $('alAudio').querySelector('[data-alert-audio=kind]').value=alPv.kind;
  $('alAudio').querySelector('[data-alert-audio=sound]').value=ty.snd;
  if(curTab==='alertas') syncPreviewAudio();
}
$('alAudio').addEventListener('input',e=>{
  if(e.target.matches('[data-audio-volume]')) alSet(alPv.kind,'vol',+e.target.value);
});
$('alAudio').addEventListener('change',e=>{
  const input=e.target, k=alPv.kind;
  if(input.dataset.alertAudio==='kind'){ alPlay(input.value); return; }
  if(input.dataset.alertAudio!=='sound') return;
  if(input.value==='file'){ alFileFor=k; $('alSndFile').click(); input.value=alertType(alCfg,k).snd; return; }
  alSet(k,'snd',input.value); alLoadFile(k); renderAlertAudio();
});
$('alAudio').addEventListener('click',async e=>{
  if(!e.target.closest('[data-alert-audio=test]')) return;
  await unlockTabAudio();
  if(curTab!=='alertas') return;
  const job=alertJob(), buf=bufFor(job.cfg,job.ub,'hit');
  if(buf) playNow(buf,+job.cfg.v_hit,1,previewSoundKey('hit'));
});
function alertRefs(set){ Object.values(alCfg.types||{}).forEach(t=>t&&t.file&&set.add(t.file)); }

// ---------- .html para OBS (cola de alertas + Streamer.bot) ----------
// Este código se copia tal cual dentro del .html: solo usa el motor (core), DATA, CAL y StreamerbotClient.
function alertPlayer(){
  const cv=document.getElementById('c'), ctx=cv.getContext('2d'), dbg=document.getElementById('dbg');
  function fit(){ const r=window.devicePixelRatio||1; cv.width=Math.round(innerWidth*r); cv.height=Math.round(innerHeight*r); }
  addEventListener('resize',fit); fit();
  try{ document.fonts.load('700 30px "'+DATA.A.font+'"'); document.fonts.load('500 30px "'+DATA.A.font+'"'); }catch(e){}
  if(DATA.mascotShape) MASCOT_SHAPE=DATA.mascotShape;
  mascotLoad(DATA);
  // v4.3: imágenes / GIF / videos de los diseños propios
  Object.entries(DATA.media||{}).forEach(([k,m])=>{ ALX_SRC[k]=m.url; if(m.type!=='video'){ const im=new Image(); im.onload=()=>{ ASSET_IMGS[k]=im; }; im.src=m.url; } else alxVid(k); });
  try{ Object.values(DATA.A.types||{}).forEach(t=>{ if(t&&t.cx&&t.cx.on&&t.cx.font) document.fonts.load('800 30px "'+t.cx.font+'"'); }); }catch(e){}
  let ac=null; const synthC={}, fileC={};
  const getAC=()=>{ if(!ac){ try{ ac=new AudioContext({sampleRate:SR}); }catch(e){ try{ ac=new AudioContext(); }catch(e2){} } } return ac; };
  const b64=u=>{ const b=atob(u.split(',')[1]), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a.buffer; };
  async function buf(name, kind){ const a=getAC(); if(!a||!name||name==='none') return null;
    if(name==='file'){ const u=DATA.files[kind]; if(!u) return null; if(!fileC[kind]){ try{ fileC[kind]=await a.decodeAudioData(b64(u)); }catch(e){ return null; } } return fileC[kind]; }
    if(!synthC[name]){ const d=synth(name), b=a.createBuffer(1,d.length,SR); b.copyToChannel(d,0); synthC[name]=b; } return synthC[name]; }
  let vertical=!!DATA.vert, corner=DATA.A.corner, simDate=null, debug=false, playing=false, skip=false; const log=[], queue=[];
  window.__alerts=[]; window.__sb='connecting';
  const show=()=>{ if(!debug) return; dbg.style.display='block'; dbg.textContent='Streamer.bot: '+({connected:'conectado',connecting:'conectando…',disconnected:'sin conexión (reintentando)'}[window.__sb]||window.__sb)+(window.__sbInfo?' '+window.__sbInfo:'')+' · esquina '+(corner==='r'?'derecha':'izquierda')+' · en cola: '+queue.length+'\n'+log.slice(-12).join('\n'); };
  function enqueue(ev, src){ if(!ev||!ALERT_TYPES[ev.kind]||alertType(DATA.A,ev.kind).on===false) return; queue.push(ev); log.push((src||'evento')+': '+ev.kind+' · '+ev.user); show(); next(); }
  async function next(){ if(playing||!queue.length) return; playing=true; skip=false;
    const ev=queue.shift(), A=Object.assign({},DATA.A,{corner}); show();
    if(DATA.dyn){ const h=holidayFor(CAL, simDate||new Date()); if(h) A.tema=h.tema; }
    const c=alertFlat(A, ev); if(vertical) c._vert=true; const D=elDur(c), rec={kind:ev.kind,design:c.kind,user:ev.user,platform:ev.platform,corner:c.corner,tema:c.tema,start:performance.now(),end:0,px:0};
    window.__alerts.push(rec);
    const a=getAC(); if(a&&a.state!=='running'){ try{ await a.resume(); }catch(e){} }
    const bufs=[]; for(const [e,t] of elCues(c)){ const b=await buf(c['s_'+e], ev.kind), v=+c['v_'+e]; if(b&&v>0) bufs.push([b,v,t]); }
    const srcs=[]; if(a){ const base=a.currentTime+0.05; bufs.forEach(([b,v,t])=>{ const s=a.createBufferSource(), g=a.createGain(); s.buffer=b; g.gain.value=v; s.connect(g).connect(a.destination); s.start(base+t); srcs.push(s); }); }
    let t0=performance.now()+50;
    await new Promise(res=>{ const step=now=>{ let t=(now-t0)/1000;
        if(skip){ skip=false; const out=D-0.55; if(t<out){ t0=now-out*1000; t=out; srcs.forEach(s=>{ try{ s.stop(); }catch(e){} }); } }
        if(t>D){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); return res(); }
        elDraw(ctx,cv.width,cv.height,Math.max(0,t),c,true);
        if(!rec.px && t>1.2){ try{ const d=ctx.getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=3;i<d.length;i+=64) if(d[i]) n++; rec.px=n; }catch(e){ rec.px=-1; } }
        requestAnimationFrame(step); }; requestAnimationFrame(step); });
    rec.end=performance.now(); await new Promise(r=>setTimeout(r,500)); playing=false; next(); }
  function command(cmd){ log.push('comando: '+cmd.choky); show();
    if(cmd.choky==='corner'){ const s=String(cmd.side||cmd.corner||'').toLowerCase(); corner=/^(r|der)/.test(s)?'r':/^(l|izq)/.test(s)?'l':(corner==='l'?'r':'l'); }
    else if(cmd.choky==='skip'){ if(playing) skip=true; }
    else if(cmd.choky==='clear'){ queue.length=0; if(playing) skip=true; }
    else if(cmd.choky==='test'){ const k=ALERT_TYPES[cmd.type]?cmd.type:'follow'; enqueue(Object.assign({kind:k,platform:cmd.platform||'tw'},ALERT_SAMPLE[k]),'prueba'); }
    show(); }
  function onHash(){ const ps=hashCommands();
    ps.forEach(p=>{ if(p==='left'||p==='izquierda') corner='l'; else if(p==='right'||p==='derecha') corner='r'; else if(p==='vertical') vertical=true; else if(p==='center'||p==='centro') corner='c'; else if(p==='debug'){ debug=true; }
      const m=/^date-(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(p); if(m) simDate=new Date(+m[1],m[2]-1,+m[3]); });     // primero los ajustes, luego las pruebas
    ps.forEach(p=>{ const tm=/^test(?:-([a-z]+))?(?:-(tw|yt|kick))?$/.exec(p); if(tm){ const k=ALERT_TYPES[tm[1]]?tm[1]:'follow'; enqueue(Object.assign({kind:k,platform:tm[2]||'tw'},ALERT_SAMPLE[k]),'prueba'); } }); show(); }
  onHash(); addEventListener('hashchange',onHash);
  if(typeof StreamerbotClient!=='undefined') sbConnect(DATA.sb,{ onEvent:ev=>enqueue(ev,ev.platform), onCommand:command,
    onStatus:(s,i)=>{ window.__sb=s; window.__sbInfo=s==='connected'?('v'+i.version+(i.old?' (antigua)':'')):''; show(); showOverlayAuth('Streamer.bot',s); },
    onRaw:p=>{ if(debug&&p&&p.event){ log.push('← '+p.event.source+'.'+p.event.type); show(); } } });
}
function obsAlertHTML(vert){ const A=alA(), files={}, media={};
  Object.values(A.types).forEach(ty=>{ const cx=ty&&ty.cx; if(cx&&cx.on&&cx.media==='file'&&cx.file){ const u=assetGet(cx.file); if(u) media[cx.file]={url:u,type:cx.fileType||'image'}; } });
  Object.entries(A.types).forEach(([k2,ty])=>{ if(ty&&ty.snd==='file'&&ty.file){ const u=assetGet(ty.file); if(u) files[k2]=u; } });
  const fonts=document.getElementById('fonts'), core=coreSrc(), sbc=document.getElementById('sbclient').textContent;
  const js=x=>JSON.stringify(x).replace(/</g,'\\u003c');
  const embed=embedPasswords();
  const DATA={A, sb:{host:sbCfg.host,port:+sbCfg.port||8080,endpoint:sbCfg.endpoint||'/',password:embed?sbCfg.password:'',src:sbCfg.src||'auto'}, ...mascotExport(), mascotShape:mascotShapeNow(), files, media, dyn:!!A.dyn, cal:A.dyn?cal:[], vert:!!vert};
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Alertas · Choky Studio</title>'+(fonts?'<style>'+fonts.textContent+'</style>':'')+
    '<style>html,body{margin:0;background:transparent;overflow:hidden}canvas{position:fixed;inset:0;width:100vw;height:100vh}#dbg{position:fixed;left:8px;top:8px;font:13px/1.35 monospace;color:#fff;background:rgba(0,0,0,.75);padding:8px 10px;border-radius:8px;max-width:60vw;white-space:pre-wrap;display:none;z-index:2}</style></head>'+
    '<body><canvas id="c"></canvas><div id="dbg"></div><script>'+sbc+'<\/script><script>'+core+'<\/script><script>const DATA='+js(DATA)+';const CAL=DATA.cal;('+alertPlayer.toString()+')();<\/script></body></html>'; }
$('alObs').addEventListener('click',()=>run('Alertas_OBS.html', async n=>{ await deliver(n, obsAlertHTML(false)); }));
$('alObsV').addEventListener('click',()=>{ const [vw,vh]=alCfg.vres==='custom'?[alCfg.vw,alCfg.vh]:alCfg.vres.split('x').map(Number);
  run(`Alertas_OBS_vertical_${vw}x${vh}.html`, async n=>{ await deliver(n, obsAlertHTML(true)); say('alStatus',`En OBS pon la fuente de navegador a ${vw} × ${vh}.`); }); });

alFill(); renderAlRows(); Object.keys(alCfg.types).forEach(k2=>alLoadFile(k2));
TAB_HOOKS.alertas=()=>{ setPreviewAspect(alCfg.preview); ensureFont([alCfg.font]); };
