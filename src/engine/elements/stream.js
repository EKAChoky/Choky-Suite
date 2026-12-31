
// ---------- PESTAÑA STREAM: elementos automáticos del directo ----------
// Comandos, Pausa/Hidratación, Meta, Último evento, Shoutout, Pregunta al chat. Todos con tema, sonidos, posición y tamaño.
function wrapLines(ctx,txt,maxW,maxLines){ const words=String(txt||'').split(/\s+/).filter(Boolean), L=[]; let cur='';
  for(const w of words){ const t2=cur?cur+' '+w:w; if(ctx.measureText(t2).width>maxW && cur){ L.push(cur); cur=w; } else cur=t2; } if(cur) L.push(cur);
  if(maxLines && L.length>maxLines){ const rest=L.slice(maxLines-1).join(' '); L.length=maxLines-1; let s=rest; while(ctx.measureText(s+'…').width>maxW && s.length>1) s=s.slice(0,-1); L.push(s+(s===rest?'':'…')); } return L; }
let streamPreviewNow = null;
// Las rondas en directo usan el reloj real aunque Escenas esté simulando.
let streamNow = (real = false) => real ? Date.now() : (streamPreviewNow?.() ?? Date.now());
const inObs = ()=>typeof OBS!=='undefined'||(typeof window!=='undefined'&&!!window.__inObs);   // .html de la pestaña Stream o de una escena
// marco común: entrada con rebote, salida, tema detrás, panel. Devuelve null si no se ve.
function streamFrame(ctx,W,H,t,c,alpha,w,h,beats){ kitClear(ctx,W,H,c,alpha);
  const D=elDur(c); if(t>=D) return null; const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H), k=u*(+c.scale||1);
  const bw=w*k, bh=h*k, {x,y}=place(W,H,c,bw,bh,60), a=kitIn(t,0.5), o=c._persist?0:kitOut(t,D), op=clamp(t/0.2)*(1-o), sc=Math.max(0.01,a*(1-0.15*o));
  const G=kitG(x,y,bw,bh,k,t,beats||[0.35],c,op), F=G.F;
  ctx.save(); ctx.globalAlpha=op; if(T) themeBack(ctx,T,G);
  ctx.translate(x+bw/2,y+bh/2); ctx.scale(sc,sc); ctx.translate(-x-bw/2,-y-bh/2);
  const tp=kitPanel(ctx,c,G,T,P,Math.min(bh/2,26*k));
  return {T,P,k,x,y,w:bw,h:bh,F,G,tp,D,op,done:()=>ctx.restore()}; }
const hdr=(ctx,f,icon,title,col)=>{ const {k,x,y,F,P}=f; const r=20*k; ctx.save(); ctx.translate(x+30*k,y+34*k); ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fillStyle=P.acc; ctx.fill();
  (KIT_ICONS[icon]||KIT_ICONS.chat)(ctx,r*0.58,lum(P.acc)>0.6?'#15121D':'#FFFFFF',f.G.t); ctx.restore();
  const ft=fitText(ctx,title,f.w-80*k,24*k,800,F); ctx.font=`800 ${ft.size}px ${F}`; ctx.fillStyle=col||P.ink; ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillText(ft.txt,x+60*k,y+35*k); };
const PLAT_NAME = {tw:'Twitch', yt:'YouTube', kick:'Kick', tt:'TikTok', ig:'Instagram'};
const platUrl = (p,u)=>{ const n=String(u||'').replace(/^@/,''); return p==='tw'?'twitch.tv/'+n.toLowerCase():p==='kick'?'kick.com/'+n.toLowerCase():p==='yt'?'youtube.com/@'+n:p==='tt'?'tiktok.com/@'+n.toLowerCase():n; };

// 1) Comandos del chat
ELEMENTS.comandos = { chat:true,
  trigger:(c,e)=>!!c.chatCommand && e.kind==='chat' && !!String(c.command||'').trim() && String(e.message||'').trim().toLowerCase()===c.command.trim().toLowerCase(), label:'Comandos', tab:'stream', hint:'Tarjeta con los comandos del chat (!discord, !redes…). Ideal para que salga cada 10–15 minutos.',
  defaults:{chatCommand:false,command:'!comandos',title:'Comandos del chat', rows:[{cmd:'!discord',desc:'Únete al Discord'},{cmd:'!redes',desc:'Todas mis redes'},{cmd:'!horario',desc:'Cuándo hay directo'}], dur:10, pos:'mr'},
  fields:[{k:'chatCommand',t:'check',label:'OBS · Mostrar al recibir un comando de chat'},{k:'command',t:'text',label:'Comando exacto (ej. !comandos)',show:c=>c.chatCommand},{k:'title',t:'text',label:'Título'},{k:'rows',t:'rows',label:'Comandos (máx. 6)',max:6,cols:[{k:'cmd',label:'Comando'},{k:'desc',label:'Qué hace'}]},{k:'dur',t:'range',label:'Tiempo en pantalla',min:4,max:30,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['row','Cada comando','click','tick']],
  dur:c=>Math.max(4,+c.dur||10), cues(c){ return [['in',0.02],...(c.rows||[]).slice(0,6).map((r,i)=>['row',0.45+i*0.14])]; },
  draw(ctx,W,H,t,c,alpha){ const rows=(c.rows||[]).slice(0,6), f=streamFrame(ctx,W,H,t,c,alpha,440,74+Math.max(1,rows.length)*50,[0.35]); if(!f) return;
    const {k,x,y,w,F,P}=f; hdr(ctx,f,'chat',c.title);
    rows.forEach((r,i)=>{ const a=easeOutBack(clamp((t-0.45-i*0.14)/0.4)); if(a<=0) return; const ry=y+72*k+i*50*k, dx=(1-a)*40*k;
      ctx.save(); ctx.globalAlpha*=clamp(a); ctx.font=`800 ${21*k}px ${F}`; const cw=Math.min(ctx.measureText(r.cmd||'').width+26*k,w*0.45);
      rr(ctx,x+18*k+dx,ry,cw,36*k,18*k); ctx.fillStyle=P.acc; ctx.fill(); ctx.fillStyle=lum(P.acc)>0.6?'#15121D':'#FFFFFF'; ctx.textBaseline='middle';
      const cf=fitText(ctx,r.cmd,cw-20*k,21*k,800,F); ctx.font=`800 ${cf.size}px ${F}`; ctx.fillText(cf.txt,x+31*k+dx,ry+18*k);
      const df=fitText(ctx,r.desc,w-cw-48*k,19*k,600,F); ctx.font=`600 ${df.size}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(df.txt,x+30*k+cw+dx,ry+18*k); ctx.restore(); });
    f.done(); },
  still:c=>Math.min(3,elDur(c)-0.6), name:c=>'Comandos' };

// 2) Pausa / hidratación
ELEMENTS.pausa = { label:'Pausa / Hidratación', tab:'stream', hint:'Recordatorio amable: beber agua, estirarse, descansar.',
  defaults:{icon:'water', title:'¡Hora de hidratarse!', text:'Bebe un poco de agua y estira la espalda', dur:8, pos:'tc'},
  fields:[{k:'icon',t:'select',label:'Icono',opts:[['water','Gota de agua'],['stretch','Estirarse'],['coffee','Taza']]},{k:'title',t:'text',label:'Título'},{k:'text',t:'text',label:'Texto'},
    {k:'dur',t:'range',label:'Tiempo en pantalla',min:4,max:30,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['hit','Golpe','click','pop']],
  dur:c=>Math.max(4,+c.dur||8), cues:()=>[['in',0.02],['hit',0.35]],
  draw(ctx,W,H,t,c,alpha){ const f=streamFrame(ctx,W,H,t,c,alpha,560,124,[0.35]); if(!f) return; const {k,x,y,w,h,F,P}=f;
    const R=40*k, b=Math.sin(t*3)*3*k; ctx.save(); ctx.translate(x+24*k+R,y+h/2+b); const pop=easeOutBack(clamp((t-0.3)/0.4)); ctx.scale(pop,pop);
    ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.fillStyle=P.acc; ctx.fill(); (KIT_ICONS[c.icon]||KIT_ICONS.water)(ctx,R*0.6,lum(P.acc)>0.6?'#15121D':'#FFFFFF',t); ctx.restore();
    const tx=x+40*k+2*R, tw=w-(tx-x)-24*k, ta=clamp((t-0.35)/0.3);
    ctx.globalAlpha*=ta; const tf=fitText(ctx,c.title,tw,30*k,800,F); ctx.font=`800 ${tf.size}px ${F}`; ctx.fillStyle=P.ink; ctx.textBaseline='alphabetic'; ctx.textAlign='left'; ctx.fillText(tf.txt,tx,y+h*0.45);
    ctx.font=`600 ${19*k}px ${F}`; ctx.fillStyle=P.mute; wrapLines(ctx,c.text,tw,2).forEach((l,i)=>ctx.fillText(l,tx,y+h*0.45+28*k+i*23*k)); f.done(); },
  still:c=>2, name:c=>'Pausa' };

// 3) Meta (barra de progreso). Manual o en vivo con Streamer.bot (follows, subs… o el número que mande tu acción)
const goalOf = c=>{ const live=inObs()&&c.source!=='manual'&&LIVE.goal!=null; return {cur:live?+LIVE.goal:+c.current||0, target:(inObs()&&LIVE.goalTarget)||(+c.target||1), live}; };
ELEMENTS.meta = { label:'Meta', tab:'stream', live:true, persistable:true, hint:'Barra de meta con relleno animado y celebración al llegar. En OBS puede contar sola los follows o subs que llegan por Streamer.bot.',
  obsHint:'En vivo: necesita Streamer.bot (Ajustes). Empieza en "Actual" y suma cada evento; la acción choky_meta.cs puede mandar el total real.',
  defaults:{title:'Meta de seguidores', current:120, target:150, unit:'seguidores', source:'follow', done:'¡Meta conseguida!', dur:10, pos:'tc'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'current',t:'number',label:'Actual',min:0},{k:'target',t:'number',label:'Objetivo',min:1},{k:'unit',t:'text',label:'Unidad (texto)'},
    {k:'source',t:'select',label:'En OBS, contar sola',opts:[['manual','No (solo el número que pongo)'],['follow','Follows nuevos'],['sub','Subs / miembros nuevos'],['any','Follows y subs']]},
    {k:'done',t:'text',label:'Texto al conseguirla'},{k:'dur',t:'range',label:'Tiempo en pantalla',min:4,max:30,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['fill','Al llenarse','click','tick'],['win','Meta conseguida','bell','chime']],
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||10),
  cues(c){ const g=goalOf(c), ev=[['in',0.02],['fill',0.5]]; if(g.cur>=g.target) ev.push(['win',1.75]); return ev; },
  onLive(c,ev,L){ const n=ev.kind==='goal'?null:(ev.kind==='giftbomb'||ev.kind==='giftmember')?(+ev.amount||1):1;
    if(ev.kind==='goal'){ if(ev.current!==undefined) L.goal=+ev.current||0; if(ev.target!==undefined) L.goalTarget=+ev.target||0; L.goalAt=streamNow(); return; }
    const want=c.source==='follow'?['follow']:c.source==='sub'?['sub','resub','gift','giftbomb','member','giftmember']:c.source==='any'?['follow','sub','resub','gift','giftbomb','member','giftmember']:[];
    if(want.includes(ev.kind)){ L.goalPrev=L.goal??(+c.current||0); L.goal=(L.goal??(+c.current||0))+n; L.goalAt=streamNow(); } },
  draw(ctx,W,H,t,c,alpha){ const f=streamFrame(ctx,W,H,t,c,alpha,600,118,[0.35,null]); if(!f) return; const {k,x,y,w,h,F,P,T}=f;
    const g=goalOf(c); let shown;
    if(g.live&&LIVE.goalAt){ const q=easeIO(clamp((streamNow()-LIVE.goalAt)/1200)); shown=lerp(+(LIVE.goalPrev??g.cur),g.cur,q); } else shown=g.cur*easeIO(clamp((t-0.5)/1.2));
    const fr=clamp(shown/g.target), reached=g.cur>=g.target, win=reached?clamp((t-1.75)/0.4):0;
    ctx.textBaseline='alphabetic'; ctx.textAlign='left'; const tf=fitText(ctx,reached&&win>0?c.done:c.title,w*0.6,26*k,800,F);
    ctx.font=`800 ${tf.size}px ${F}`; ctx.fillStyle=reached&&win>0?P.acc:P.ink; ctx.fillText(tf.txt,x+26*k,y+44*k);
    ctx.textAlign='right'; ctx.font=`800 ${26*k}px ${F}`; ctx.fillStyle=P.ink; const nums=`${Math.round(shown)} / ${g.target}`; ctx.fillText(nums,x+w-26*k,y+44*k);
    ctx.font=`600 ${15*k}px ${F}`; ctx.fillStyle=P.mute; ctx.fillText(c.unit||'',x+w-26*k-ctx.measureText(nums).width*0+0,y+64*k);
    const bx=x+26*k, by=y+h-40*k, bw=w-52*k, bh=20*k; rr(ctx,bx,by,bw,bh,bh/2); ctx.fillStyle=rgba(P.light?'#000000':'#FFFFFF',0.12); ctx.fill();
    if(fr>0){ ctx.save(); rr(ctx,bx,by,Math.max(bh,bw*fr),bh,bh/2); ctx.clip(); const gr=ctx.createLinearGradient(bx,0,bx+bw,0); gr.addColorStop(0,P.acc2); gr.addColorStop(1,P.acc); ctx.fillStyle=gr; ctx.fillRect(bx,by,bw,bh);
      const sx=bx+((t*0.6)%1.4-0.2)*bw, sg=ctx.createLinearGradient(sx-40*k,0,sx+40*k,0); sg.addColorStop(0,'rgba(255,255,255,0)'); sg.addColorStop(.5,'rgba(255,255,255,.35)'); sg.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=sg; ctx.fillRect(bx,by,bw,bh); ctx.restore(); }
    if(win>0){ const cols=T?((T.particles||[])[0]||{}).colors||[P.acc]:[P.acc,'#FFFFFF','#FFD54F','#40C4FF'];
      for(let i=0;i<26;i++){ const q=clamp((t-1.75)/1.6), ang=-Math.PI/2+(hr(i,201)-0.5)*2.4, d=easeIO(q)*(80+hr(i,202)*120)*k; ctx.save(); ctx.globalAlpha*=1-q; ctx.translate(bx+bw*fr+Math.cos(ang)*d,by+Math.sin(ang)*d+q*q*60*k); ctx.rotate(q*8+i);
        SHAPES.confetti(ctx,k,cols[i%cols.length],{age:q*2,u:j=>hr(i,j+300)}); ctx.restore(); } }
    f.done(); },
  still:c=>3.2, name:c=>'Meta' };

// 4) Último evento (follow / sub / raid)
const LAST_GROUP = {follow:'follow', sub:'sub', resub:'sub', gift:'sub', giftbomb:'sub', member:'sub', giftmember:'sub', raid:'raid', bits:'tip', superchat:'tip', supersticker:'tip', tip:'tip', kicks:'tip'};
ELEMENTS.ultimo = { label:'Último evento', tab:'stream', live:true, persistable:true, hint:'Último follow, sub y raid. En OBS se actualiza solo con Streamer.bot; si aún no hay ninguno, muestra el texto de reserva.',
  defaults:{show:'all', fallback:'—', ej_follow:'Pepito', ej_sub:'Laurita', ej_raid:'AmigoStreamer', ej_tip:'BitsMan', amount:false, dur:10, pos:'bl'},
  fields:[{k:'show',t:'select',label:'Qué mostrar',opts:[['all','Follow, sub y raid'],['all4','Follow, sub, raid y apoyo (bits, Super Chat, Kicks, propinas)'],['follow','Solo el último follow'],['sub','Solo la última sub'],['raid','Solo el último raid'],['tip','Solo el último apoyo']]},
    {k:'fallback',t:'text',label:'Texto si aún no hay ninguno'},{k:'ej_follow',t:'text',label:'Ejemplo (vista previa): follow'},{k:'ej_sub',t:'text',label:'Ejemplo: sub'},{k:'ej_raid',t:'text',label:'Ejemplo: raid'},{k:'ej_tip',t:'text',label:'Ejemplo: apoyo'},
    {k:'amount',t:'check',label:'Mostrar la cantidad (bits, importe, personas del raid)'},
    {k:'dur',t:'range',label:'Tiempo en pantalla',min:4,max:30,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh']],
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||10), cues:()=>[['in',0.02]],
  onLive(c,ev,L){ capStore(c,ev,L); },   /* v4.5.1: guarda también meses y tipo (para la Cápsula) */
  draw(ctx,W,H,t,c,alpha){ const items=(c.show==='all'?['follow','sub','raid']:c.show==='all4'?['follow','sub','raid','tip']:[c.show]), lab={follow:'Último follow',sub:'Última sub',raid:'Último raid',tip:'Último apoyo'};
    const f=streamFrame(ctx,W,H,t,c,alpha,380,24+items.length*46,[0.35]); if(!f) return; const {k,x,y,w,F,P}=f;
    items.forEach((g,i)=>{ const a=clamp((t-0.3-i*0.1)/0.3), live=(LIVE.last||{})[g], v=live?live.user:(inObs()?c.fallback:c['ej_'+g]);
      const amt=c.amount&&live&&live.amount!==undefined&&String(live.amount)!==''?` · ${live.amount}${g==='raid'?' personas':''}`:''; const v2=String(v??'')+amt;
      const recent=live&&streamNow()-live.at<4000, ry=y+12*k+i*46*k+23*k; ctx.globalAlpha=f.op*a; ctx.textBaseline='middle'; ctx.textAlign='left';
      ctx.font=`700 ${16*k}px ${F}`; ctx.fillStyle=P.mute; ctx.fillText(lab[g].toUpperCase(),x+22*k,ry-9*k);
      const vf=fitText(ctx,v2,w-44*k,22*k,800,F); ctx.font=`800 ${vf.size}px ${F}`; ctx.fillStyle=recent&&Math.floor(streamNow()/250)%2?P.ink:P.acc; ctx.fillText(vf.txt,x+22*k,ry+12*k); });
    f.done(); },
  still:c=>2, name:c=>'UltimoEvento' };

// v4.5.1: ÚLTIMO EVENTO · CÁPSULA — etiqueta compacta de una línea para el directo: icono a la izquierda (sub, follow, apoyo, raid),
// el nombre y la cantidad a la derecha («x 56» meses, «x 500» bits, «x 23» del raid…), borde en degradado y brillo del tema.
// Cuando llega un evento nuevo cambia con una animación suave (giro o deslizar). Modos: un tipo fijo, el más reciente o rotar cada X s.
// Vista previa y videos: rota entre ejemplos por tiempo (determinista). En OBS: datos de Streamer.bot (LIVE.last, se guardan al recargar).
const CAP_GROUPS = ['sub','follow','tip','raid'], CAP_LAB = {sub:'Sub',follow:'Follow',tip:'Apoyo',raid:'Raid'};
const CAP_EJ = {sub:[['Laurita',56,'resub'],['kenzo_mx',3,'resub']], follow:[['Pepito'],['Mariana G']], tip:[['BitsMan',500,'bits'],['Ana_Kick',120,'kicks']], raid:[['AmigoStreamer',23,'raid']]};
const CAP_RT = new Map();   // estado de la animación de cambio en OBS (por cápsula)
// icono genérico de cada tipo (dibujado, nunca imágenes de marcas)
function capIcon(x,g,kind,s,col){ x.save(); x.fillStyle=col; x.strokeStyle=col; x.lineJoin='round'; x.lineCap='round';
  if(g==='follow'){ x.beginPath(); x.moveTo(0,s*0.75); x.bezierCurveTo(-s*1.15,-s*0.05,-s*0.55,-s*0.95,0,-s*0.35); x.bezierCurveTo(s*0.55,-s*0.95,s*1.15,-s*0.05,0,s*0.75); x.fill(); }
  else if(g==='sub'){ x.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?s*0.42:s*0.95; x.lineTo(Math.cos(a)*r,Math.sin(a)*r); } x.closePath(); x.fill(); }
  else if(g==='raid'){ x.lineWidth=s*0.26; for(const o of [-0.38,0.3]){ x.beginPath(); x.moveTo(o*s-s*0.3,-s*0.6); x.lineTo(o*s+s*0.3,0); x.lineTo(o*s-s*0.3,s*0.6); x.stroke(); } }
  else if(kind==='bits'){ x.beginPath(); x.moveTo(0,-s*0.9); x.lineTo(s*0.75,-s*0.15); x.lineTo(0,s*0.9); x.lineTo(-s*0.75,-s*0.15); x.closePath(); x.fill(); x.globalAlpha=0.35; x.fillStyle='#000'; x.beginPath(); x.moveTo(0,-s*0.9); x.lineTo(s*0.75,-s*0.15); x.lineTo(0,-s*0.15); x.closePath(); x.fill(); }
  else { x.beginPath(); x.arc(0,0,s*0.85,0,TAU); x.fill(); x.globalCompositeOperation='destination-out'; x.font=`900 ${s*1.2}px Inter, sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.fillText(kind==='kicks'?'K':'$',0,s*0.06); }
  x.restore(); }
// «x 56», «x 500», «x 23»; los importes con símbolo se enseñan tal cual («5,00 €»)
function capAmount(it){ if(!it) return ''; const g=it.g, v=g==='sub'?(it.months>1?it.months:(it.amount!==undefined&&+it.amount>1?it.amount:'')):it.amount;
  if(v===undefined||v===null||v==='') return ''; const s=String(v).trim(); return /^[\d.,]+$/.test(s)?'x '+s:s; }
// lo que se enseña ahora y lo de antes (para la animación de cambio): {cur, prev, p (0→1)}
function capState(c,t){ const per=Math.max(2,+c.rotS||8), mode=c.show||'sub', live=inObs()&&!c._bbm;
  if(!live){ const gs=mode==='rot'||mode==='reciente'?CAP_GROUPS:[mode], L=[]; gs.forEach(g=>{ const ex=CAP_EJ[g]; L.push(ex[0]); }); if(gs.length===1) L.push(CAP_EJ[gs[0]][1]||CAP_EJ[gs[0]][0]);
    const mk=(e,i)=>{ const g=gs.length===1?gs[0]:gs[i%gs.length], nm=(c['ej_'+g]&&i<gs.length)?c['ej_'+g]:e[0]; return {g,user:nm,amount:g==='sub'?undefined:e[1],months:g==='sub'?e[1]:undefined,kind:e[2]||g}; };
    const P=gs.length===1?3.5:Math.min(per,3.5), idx=Math.floor(Math.max(0,t-0.6)/P), i0=idx%L.length; return {cur:mk(L[i0],i0), prev:idx>0?mk(L[(idx-1)%L.length],(idx-1)%L.length):null, p:idx>0?clamp((t-0.6-idx*P)/0.55):1}; }
  const last=(typeof LIVE!=='undefined'&&LIVE.last)||{}, have=CAP_GROUPS.filter(g=>last[g]);
  let g=mode; if(mode==='reciente') g=have.sort((a,b)=>(last[b].at||0)-(last[a].at||0))[0]||'sub'; else if(mode==='rot'){ const gs=have.length?have:CAP_GROUPS; g=gs[Math.floor(streamNow()/1000/per)%gs.length]; }
  const d=last[g], cur=d?{g,user:d.user,amount:d.amount,months:d.months,kind:d.kind||g,at:d.at}:{g,user:c.fallback||'—',kind:g,empty:true};
  const key=g+'|'+cur.user+'|'+(cur.at||0); let R=CAP_RT.get(c); if(!R){ R={key,cur,prev:null,t0:0}; CAP_RT.set(c,R); }
  if(R.key!==key){ R.prev=R.cur; R.cur=cur; R.key=key; R.t0=streamNow(); if(cur.at&&streamNow()-cur.at<5000&&c._cue) try{ c._cue(); }catch(e){} }
  return {cur:R.cur, prev:R.prev, p:R.prev?clamp((streamNow()-R.t0)/550):1}; }
const capStore = (c,ev,L)=>{ const g=LAST_GROUP[ev.kind]; if(g){ L.last=L.last||{}; L.last[g]={user:ev.user,amount:ev.amount,months:ev.months,kind:ev.kind,at:streamNow()}; } };
ELEMENTS.capsula = { label:'Último evento · Cápsula', tab:'stream', live:true, persistable:true,
  hint:'Etiqueta pequeña de una línea para una esquina del directo: icono, nombre y cantidad («x 56» meses, «x 500» bits). Cambia con una animación suave cuando llega un evento nuevo (Streamer.bot).',
  defaults:{show:'sub', rotS:8, anim:'flip', fallback:'—', ej_sub:'Laurita', ej_follow:'Pepito', ej_tip:'BitsMan', ej_raid:'AmigoStreamer', colores:'tema', c1:'#7B5EF8', c2:'#FF3D7F', dur:12, pos:'bl', scale:1, glow:true, etiqueta:false},
  fields:[{k:'show',t:'select',label:'Qué enseñar',rerender:true,opts:[['sub','Última sub'],['follow','Último follow'],['tip','Último apoyo (bits, Kicks, Super Chat, propinas)'],['raid','Último raid'],['reciente','El evento más reciente (de cualquier tipo)'],['rot','Rotar entre todos']]},
    {k:'rotS',t:'range',label:'Cambiar cada',min:3,max:30,step:1,unit:' s',show:c=>c.show==='rot'},
    {k:'anim',t:'select',label:'Animación al cambiar',opts:[['flip','Giro (flip)'],['slide','Deslizar hacia arriba']]},
    {k:'etiqueta',t:'check',label:'Poner el tipo antes del nombre («SUB · Laurita»)'},
    {k:'colores',t:'select',label:'Colores',rerender:true,opts:[['tema','Los del tema'],['mios','Los míos']]},{k:'c1',t:'color',label:'Color 1',show:c=>c.colores==='mios'},{k:'c2',t:'color',label:'Color 2',show:c=>c.colores==='mios'},
    {k:'glow',t:'check',label:'Brillo suave alrededor'},
    {k:'fallback',t:'text',label:'Texto si aún no hay ninguno'},{k:'ej_sub',t:'text',label:'Ejemplo (vista previa): sub'},{k:'ej_follow',t:'text',label:'Ejemplo: follow'},{k:'ej_tip',t:'text',label:'Ejemplo: apoyo'},{k:'ej_raid',t:'text',label:'Ejemplo: raid'},
    {k:'dur',t:'range',label:'Tiempo en pantalla (si no es «Siempre visible»)',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['upd','Evento nuevo','click','pop']],
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12),
  cues:c=>{ const q=[['in',0.02]]; if(!inObs()){ const P=c.show==='rot'||c.show==='reciente'?Math.min(Math.max(2,+c.rotS||8),3.5):3.5, D=c._persist?12:Math.max(4,+c.dur||12); for(let t=0.6+P;t<D-0.6;t+=P) q.push(['upd',t]); } return q; },
  onLive(c,ev,L){ capStore(c,ev,L); },
  peakT:c=>[0.6,1.2,4.1,4.4,7.6],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return;
    const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H)*(+c.scale||1)*(H>W?1.25:1), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`;
    const cA=c.colores==='mios'?(c.c1||'#7B5EF8'):((P.outline&&P.outline[0])||P.acc), cB=c.colores==='mios'?(c.c2||'#FF3D7F'):((P.outline&&P.outline[1])||P.acc2||P.acc), acc=c.colores==='mios'?cB:P.acc;
    const S=capState(c,t), h=52*u, ic=h-12*u, pad=14*u, gap=10*u;
    const txt=it=>{ const lab=c.etiqueta?CAP_LAB[it.g].toUpperCase()+' · ':''; return {lab, name:shortName(String(it.user||'—'),22), amt:capAmount(it)}; };
    const widthOf=it=>{ const q=txt(it); ctx.font=`700 ${15*u}px ${F}`; const lw=q.lab?ctx.measureText(q.lab).width:0; ctx.font=`800 ${22*u}px ${F}`; const nw=Math.min(300*u,ctx.measureText(q.name).width); ctx.font=`900 ${21*u}px ${F}`; const aw=q.amt?ctx.measureText(q.amt).width+gap*1.4:0;
      return 6*u+ic+gap+lw+nw+aw+pad+4*u; };
    const wc=widthOf(S.cur), wp=S.prev?widthOf(S.prev):wc, e=easeIO(S.p), w=lerp(wp,wc,e), {x,y}=place(W,H,c,w,h,40);
    // entrada (pop) y salida (fundido) si no es «Siempre visible»
    const pin=easeOutBack(clamp(t/0.5)), op=clamp(t/0.2)*(c._persist?1:1-clamp((t-(D-0.4))/0.4)); if(op<=0.003) return;
    ctx.save(); ctx.globalAlpha=op; const cx=x+w/2, cy=y+h/2; ctx.translate(cx,cy); ctx.scale(Math.max(0.01,pin),Math.max(0.01,pin)); ctx.translate(-cx,-cy);
    // brillo y fondo
    const r=h/2; if(c.glow!==false){ ctx.save(); ctx.shadowColor=rgba(T?T.flash:acc,0.55); ctx.shadowBlur=18*u; rr(ctx,x,y,w,h,r); ctx.fillStyle=rgba(P.bg,0.92); ctx.fill(); ctx.restore(); }
    rr(ctx,x,y,w,h,r); const bg=ctx.createLinearGradient(x,y,x,y+h); bg.addColorStop(0,mix(P.bg,'#FFFFFF',0.08)); bg.addColorStop(1,P.bg); ctx.fillStyle=bg; ctx.fill();
    const gb=ctx.createLinearGradient(x,y,x+w,y+h); gb.addColorStop(0,cA); gb.addColorStop(1,cB); ctx.strokeStyle=gb; ctx.lineWidth=2.4*u; rr(ctx,x+1.2*u,y+1.2*u,w-2.4*u,h-2.4*u,r-1.2*u); ctx.stroke();
    // contenido (con la animación de cambio): anterior sale, nuevo entra
    ctx.save(); rr(ctx,x+2*u,y+2*u,w-4*u,h-4*u,r-2*u); ctx.clip();
    const one=(it,ph)=>{ const q=txt(it); let dy=0, sy=1, a=1;
      if(ph!==0){ if(c.anim==='slide'){ const k=ph<0?e:1-e; dy=(ph<0?-1:1)*k*h*0.9; a=1-k; } else { const k=ph<0?clamp(e*2):clamp(2-2*e); sy=Math.max(0.001,Math.cos(k*Math.PI/2)); a=k>=0.999?0:1-k*0.5; } }   /* giro: el anterior se pliega y después se despliega el nuevo */
      if(a<=0.01) return; ctx.save(); ctx.globalAlpha*=a; ctx.translate(0,cy+dy); ctx.scale(1,sy); ctx.translate(0,-cy);
      const icx=x+6*u+ic/2; const ig=ctx.createLinearGradient(icx-ic/2,y,icx+ic/2,y+h); ig.addColorStop(0,cA); ig.addColorStop(1,cB); ctx.beginPath(); ctx.arc(icx,cy,ic/2,0,TAU); ctx.fillStyle=ig; ctx.fill();
      ctx.translate(icx,cy); capIcon(ctx,it.g,it.kind,ic*0.3,lum(cA)>0.6?'#15121D':'#FFFFFF'); ctx.translate(-icx,-cy);
      let tx=icx+ic/2+gap; ctx.textBaseline='middle'; ctx.textAlign='left';
      if(q.lab){ ctx.font=`700 ${15*u}px ${F}`; ctx.fillStyle=P.mute; ctx.fillText(q.lab,tx,cy+1*u); tx+=ctx.measureText(q.lab).width; }
      const right=x+w-pad; ctx.font=`900 ${21*u}px ${F}`; const aw=q.amt?ctx.measureText(q.amt).width:0;
      const nf=fitText(ctx,q.name,Math.max(20*u,right-tx-(aw?aw+gap*1.4:0)),22*u,800,F); ctx.font=`800 ${nf.size}px ${F}`; ctx.fillStyle=it.empty?P.mute:P.ink; ctx.fillText(nf.txt,tx,cy+1*u);
      if(q.amt){ ctx.font=`900 ${21*u}px ${F}`; ctx.textAlign='right'; ctx.fillStyle=acc; ctx.fillText(q.amt,right,cy+1*u); }
      ctx.restore(); };
    if(S.prev&&S.p<1) one(S.prev,-1); one(S.cur,S.prev&&S.p<1?1:0);
    // brillo que cruza justo después de cambiar
    const sh=S.prev?clamp((S.p-0.6)/0.4):0; if(sh>0&&sh<1){ const sx=x-w*0.3+sh*w*1.6, g=ctx.createLinearGradient(sx-w*0.15,y,sx+w*0.15,y+h); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.5,'rgba(255,255,255,.28)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.fillRect(x,y,w,h); }
    ctx.restore(); ctx.restore(); },
  still:c=>2.5, name:c=>'Capsula_'+(c.show||'sub') };

// 5) Shoutout (con !so NOMBRE desde Streamer.bot, y opcionalmente al recibir un raid)
const SO_IMGS = {};
// la foto de perfil: primero con CORS; si el servidor no lo permite, sin CORS (en OBS se ve igual)
function soAvatar(url){ if(!url) return null; if(SO_IMGS[url]!==undefined) return SO_IMGS[url]; SO_IMGS[url]=null;
  try{ const load=cors=>{ const im=new Image(); if(cors) im.crossOrigin='anonymous'; im.onload=()=>{ SO_IMGS[url]=im; }; im.onerror=()=>{ if(cors) load(false); }; im.src=url; }; load(true); }catch(e){} return null; }
ELEMENTS.shoutout = { label:'Shoutout', tab:'stream', live:true, hint:'Tarjeta para recomendar a otro streamer. En OBS sale sola cuando usas !so NOMBRE (acción choky_shoutout.cs de Streamer.bot) y, si quieres, al recibir un raid.',
  obsHint:'Sale con !so NOMBRE (acción choky_shoutout.cs) o con un raid si está marcado. Prueba con #test.',
  sample:{kind:'shoutout', user:'StreamerAmigo', platform:'tw'},
  defaults:{title:'¡SHOUTOUT!', text:'¡Vayan a seguirle!', user:'StreamerAmigo', platform:'tw', onRaid:true, dur:8, pos:'c'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'text',t:'text',label:'Texto'},{k:'user',t:'text',label:'Nombre (para la vista previa y los videos)'},
    {k:'platform',t:'select',label:'Plataforma',opts:[['tw','Twitch'],['kick','Kick'],['yt','YouTube'],['tt','TikTok']]},{k:'randomTheme',t:'check',label:'OBS · Sortear tema en cada aparición'},{k:'onRaid',t:'check',label:'En OBS, salir también al recibir un raid'},
    {k:'dur',t:'range',label:'Tiempo en pantalla',min:4,max:20,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['hit','Golpe','bell','chime']],
  dur:c=>Math.max(4,+c.dur||8), cues:()=>[['in',0.02],['hit',0.4]],
  trigger:(c,ev)=>ev.kind==='shoutout'||(c.onRaid&&ev.kind==='raid'),
  draw(ctx,W,H,t,c,alpha){ const ev=c._ev||{}, user=ev.user||c.user||'Streamer', plat=ev.platform&&PLAT_NAME[ev.platform]?ev.platform:c.platform;
    const f=streamFrame(ctx,W,H,t,c,alpha,620,190,[0.4]); if(!f) return; const {k,x,y,w,h,F,P}=f;
    const R=58*k, ax=x+30*k+R, ay=y+h/2, pop=easeOutBack(clamp((t-0.25)/0.45)), av=soAvatar(ev.avatar);
    ctx.save(); ctx.translate(ax,ay); ctx.scale(pop,pop); ctx.rotate((1-clamp(pop))*-0.6);
    ctx.beginPath(); ctx.arc(0,0,R+5*k,0,TAU); ctx.fillStyle=PLAT_ACC[plat]||P.acc; ctx.fill(); ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.clip();
    if(av){ const s=Math.max(2*R/av.width,2*R/av.height); ctx.drawImage(av,-av.width*s/2,-av.height*s/2,av.width*s,av.height*s); }
    else { const g=ctx.createLinearGradient(0,-R,0,R); g.addColorStop(0,P.acc); g.addColorStop(1,P.acc2); ctx.fillStyle=g; ctx.fillRect(-R,-R,2*R,2*R);
      ctx.fillStyle='#FFFFFF'; ctx.font=`900 ${R*0.9}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText([...String(user)].slice(0,2).join('').toUpperCase(),0,4*k); }
    ctx.restore(); if(NET_TYPES[plat]) drawNetIcon(ctx,{type:plat},ax+R*0.72,ay+R*0.72,16*k*pop);
    const tx=ax+R+28*k, tw=x+w-tx-24*k, ta=clamp((t-0.4)/0.3); ctx.globalAlpha*=ta; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    ctx.font=`800 ${18*k}px ${F}`; ctx.fillStyle=P.acc; ctx.fillText(String(c.title||'').toUpperCase(),tx+(1-ta)*20*k,y+50*k);
    const nf=fitText(ctx,shortName(user,24),tw,42*k,900,F); ctx.font=`900 ${nf.size}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(nf.txt,tx,y+98*k);
    ctx.font=`600 ${18*k}px ${F}`; ctx.fillStyle=P.mute; ctx.fillText(fitText(ctx,platUrl(plat,user),tw,18*k,600,F).txt,tx,y+126*k);
    ctx.font=`700 ${20*k}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(fitText(ctx,c.text,tw,20*k,700,F).txt,tx,y+158*k); f.done(); },
  still:c=>2.5, name:c=>'Shoutout' };

// 6) Pregunta al chat (solo para mostrar; el chat contesta con la letra)
// v4.3.1: votos del chat (A/B/C/D, 1/2/3/4 o !a !b…): uno por persona (cuenta el último), porcentajes animados.
// Empiezan de cero al recargar la fuente (POLL_SID) o con {"choky":"poll-reset"}.
var POLL_SID = Math.random().toString(36).slice(2);
const POLL_ANIM = {};
const pollKey = c=>String(c.question||'')+'|'+(c.opts||[]).slice(0,4).map(o=>o.t).join('|');
function pollCounts(c,t){ const n=(c.opts||[]).slice(0,4).length, cnt=new Array(n).fill(0);
  if(inObs()){ const P=LIVE.poll; if(P&&P.key===pollKey(c)&&P.sid===POLL_SID) Object.values(P.v||{}).forEach(i=>{ if(i<n) cnt[i]++; }); return cnt; }
  const q=clamp((t-1)/3); [12,7,4,2].slice(0,n).forEach((v,i)=>{ cnt[i]=Math.round(v*q); }); return cnt; }
ELEMENTS.pregunta = { label:'Pregunta al chat', tab:'stream', live:true, chat:true, persistable:true, hint:'Pregunta con 2 a 4 opciones. El chat vota con la letra o el número (A/B/C/D, 1/2/3/4, !a…) y se ven los porcentajes en directo.',
  defaults:{question:'¿Qué juego jugamos mañana?', opts:[{t:'Vice City'},{t:'Minecraft'},{t:'Uno de terror'}], footer:'Contesta en el chat con la letra', votes:true, dur:15, pos:'mr'},
  fields:[{k:'question',t:'text',label:'Pregunta'},{k:'opts',t:'rows',label:'Opciones (2 a 4)',max:4,cols:[{k:'t',label:'Opción'}]},{k:'footer',t:'text',label:'Texto de abajo'},{k:'votes',t:'check',label:'Contar votos del chat (A/B/C/D, 1/2/3/4 o !a !b…; uno por persona)'},
    {k:'dur',t:'range',label:'Tiempo en pantalla',min:5,max:60,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['row','Cada opción','click','tick']],
  dur:c=>c._persist?Infinity:Math.max(5,+c.dur||15), cues(c){ return [['in',0.02],...(c.opts||[]).slice(0,4).map((o,i)=>['row',0.6+i*0.15])]; },
  onLive(c,ev,L){ if(ev.kind==='poll-reset'){ L.poll=null; return; } if(c.votes===false||ev.kind!=='chat') return;
    const n=(c.opts||[]).slice(0,4).length, m=/^\s*!?\s*([a-d]|[1-4])\s*[.)!]*\s*$/i.exec(String(ev.message||'')); if(!m) return;
    let i='abcd'.indexOf(m[1].toLowerCase()); if(i<0) i=+m[1]-1; if(i<0||i>=n) return;
    const key=pollKey(c); if(!L.poll||L.poll.key!==key||L.poll.sid!==POLL_SID) L.poll={key,sid:POLL_SID,v:{}};
    L.poll.v[(ev.platform||'')+':'+String(ev.user||'').toLowerCase()]=i; L.poll.at=streamNow(); },
  draw(ctx,W,H,t,c,alpha){ const opts=(c.opts||[]).slice(0,4), k0=unitOf(W,H)*(+c.scale||1);
    ctx.font=`800 ${26*k0}px "${c.font||'Rajdhani'}", Inter, sans-serif`; const qLines=wrapLines(ctx,c.question,370*k0,2);
    const f=streamFrame(ctx,W,H,t,c,alpha,480,70+qLines.length*30+opts.length*52+34,[0.35]); if(!f) return; const {k,x,y,w,h,F,P}=f;
    ctx.save(); ctx.translate(x+30*k,y+36*k); ctx.beginPath(); ctx.arc(0,0,20*k,0,TAU); ctx.fillStyle=P.acc; ctx.fill(); KIT_ICONS.question(ctx,12*k,lum(P.acc)>0.6?'#15121D':'#FFFFFF'); ctx.restore();
    ctx.font=`800 ${26*k}px ${F}`; ctx.fillStyle=P.ink; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; qLines.forEach((l,i)=>ctx.fillText(l,x+62*k,y+45*k+i*30*k));
    const oy=y+58*k+qLines.length*30*k, vt=c.votes!==false, cnt=vt?pollCounts(c,t):[], tot=cnt.reduce((a,b)=>a+b,0);
    let hl=Math.floor(t/1.2)%Math.max(1,opts.length); if(vt&&tot>0) hl=cnt.indexOf(Math.max(...cnt));
    const tg=opts.map((o,i)=>tot?cnt[i]/tot:0), ak=pollKey(c); let sh=tg; if(vt&&inObs()){ const A=POLL_ANIM[ak]=POLL_ANIM[ak]||tg.map(()=>0); sh=A.map((v,i)=>{ A[i]=v+((tg[i]||0)-v)*0.12; return A[i]; }); }
    opts.forEach((o,i)=>{ const a=easeOutBack(clamp((t-0.6-i*0.15)/0.4)); if(a<=0) return; const ry=oy+i*52*k; ctx.save(); ctx.globalAlpha*=clamp(a); ctx.translate((1-a)*30*k,0);
      rr(ctx,x+20*k,ry,w-40*k,42*k,21*k); ctx.fillStyle=i===hl&&t>1.2?rgba(P.acc,0.28):rgba(P.light?'#000000':'#FFFFFF',0.08); ctx.fill();
      if(vt&&sh[i]>0.001){ ctx.save(); rr(ctx,x+20*k,ry,w-40*k,42*k,21*k); ctx.clip(); ctx.fillStyle=rgba(P.acc,0.38); ctx.fillRect(x+20*k,ry,(w-40*k)*sh[i],42*k); ctx.restore(); }
      if(vt){ ctx.font=`800 ${18*k}px ${F}`; ctx.fillStyle=P.ink; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(Math.round(sh[i]*100)+' %',x+w-34*k,ry+22*k); }
      ctx.beginPath(); ctx.arc(x+41*k,ry+21*k,15*k,0,TAU); ctx.fillStyle=P.acc; ctx.fill(); ctx.fillStyle=lum(P.acc)>0.6?'#15121D':'#FFFFFF'; ctx.font=`900 ${17*k}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('ABCD'[i],x+41*k,ry+22*k);
      ctx.textAlign='left'; const of=fitText(ctx,o.t,w-(vt?160:100)*k,20*k,700,F); ctx.font=`700 ${of.size}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(of.txt,x+66*k,ry+22*k); ctx.restore(); });
    ctx.font=`600 ${15*k}px ${F}`; ctx.fillStyle=P.mute; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillText(fitText(ctx,vt?`${c.footer} · ${tot} voto${tot===1?'':'s'}`:c.footer,w-40*k,15*k,600,F).txt,x+22*k,y+h-14*k); f.done(); },
  still:c=>3, name:c=>'Pregunta' };
