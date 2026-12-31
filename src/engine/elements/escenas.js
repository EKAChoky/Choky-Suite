
// ---------- PESTAÑAS INTROS Y ESCENAS + PANTALLAS FINALES ----------
// Fondos a pantalla completa (tema, tu marca o transparente) que se repiten sin cortes (todo es periódico en L segundos).
const TAUL = (t,L,n)=>Math.sin(TAU*n*t/L);
function sceneBg(ctx,W,H,c,t,L,alpha){ kitClear(ctx,W,H,c,alpha); sceneBackdrop(ctx,W,H,c,t,L,alpha); }
function sceneBackdrop(ctx,W,H,c,t,L,alpha){ const mode=c.bgMode||'theme'; if(mode==='none') return;
  if(mode==='tunnel'){ tnDraw(ctx,W,H,t,c,c.loopLen?L:tnLoopOf(c)); return; }   // v4.6: fondo túnel (en los bucles, el del video)
  const T=themeFor(c,alpha), P=palOf(c), g=ctx.createLinearGradient(0,0,W*0.4,H);
  const stops=mode==='brand'||!T?[[0,c.brand2||'#6B3FA0'],[1,'#120A24']]:(T.grad2||T.grad);
  stops.forEach(([o,col])=>g.addColorStop(o,col)); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // manchas de luz que se mueven despacio (vuelven a su sitio a los L s)
  const u=Math.min(W,H)/1080; for(let i=0;i<7;i++){ const px=W*(0.15+0.7*hr(i,501))+TAUL(t,L,1)*W*0.06*(hr(i,502)-0.5)*2, py=H*(0.15+0.7*hr(i,503))+Math.cos(TAU*t/L+i)*H*0.05, R=(180+260*hr(i,504))*u;
    const rg=ctx.createRadialGradient(px,py,0,px,py,R); rg.addColorStop(0,rgba(i%2?P.acc:(c.brand||'#7B5EF8'),0.22)); rg.addColorStop(1,rgba(P.acc,0)); ctx.fillStyle=rg; ctx.fillRect(px-R,py-R,2*R,2*R); }
  // partículas del tema que suben y vuelven a empezar (periódicas)
  const sp=T&&(T.particles||[])[0], cols=sp?sp.colors:['#FFFFFF',P.acc], shape=sp&&sp.shape&&SHAPES[sp.shape]?sp.shape:'spark';
  for(let i=0;i<26;i++){ const ph=(t/L+hr(i,511))%1, x=W*hr(i,512)+Math.sin(TAU*(ph*2+hr(i,513)))*30*u, y=H*1.05-ph*H*1.15, a=Math.sin(Math.PI*ph);
    ctx.save(); ctx.globalAlpha=a*0.7; ctx.translate(x,y); ctx.rotate(TAU*ph*(hr(i,514)-0.5)); (SHAPES[shape])(ctx,(1+hr(i,515))*u*1.2,cols[i%cols.length],{age:ph*L,u:j=>hr(i,j+520),G:{t,F:'Inter'}}); ctx.restore(); }
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.45)'); ctx.fillStyle=vg; ctx.fillRect(0,0,W,H); }
const scF = c=>`"${c.font||'Rajdhani'}", Inter, sans-serif`;
function bigText(ctx,s,x,y,size,c,col,maxW,weight){ const f=fitText(ctx,s,maxW,size,weight||900,scF(c)); ctx.font=`${weight||900} ${f.size}px ${scF(c)}`; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=f.size*0.18; ctx.shadowOffsetY=f.size*0.05; ctx.fillStyle=col; ctx.fillText(f.txt,x,y); ctx.restore(); return f.size; }
// fila de redes del perfil (icono + usuario)
function socialsRow(ctx,c,cx,y,maxW,u,a){ const nets=((c._prof||{}).nets||[]).filter(n=>n.type!=='linktree'||true).slice(0,7); if(!nets.length) return;
  const R=26*u, F=scF(c); ctx.font=`800 ${22*u}px ${F}`; const ws=nets.map(n=>2*R+12*u+Math.min(ctx.measureText(n.handle).width,260*u)), gap=34*u, tot=ws.reduce((s,w)=>s+w,0)+gap*(nets.length-1);
  let rows=[nets.map((n,i)=>[n,ws[i]])]; if(tot>maxW){ const h=Math.ceil(nets.length/2); rows=[nets.slice(0,h).map((n,i)=>[n,ws[i]]),nets.slice(h).map((n,i)=>[n,ws[i+h]])]; }
  rows.forEach((row,ri)=>{ const rw=row.reduce((s,[,w])=>s+w,0)+gap*(row.length-1); let x=cx-rw/2; const yy=y+ri*(2*R+18*u);
    row.forEach(([n,w],i)=>{ const aa=clamp(a*row.length*1.2-i); if(aa<=0){ x+=w+gap; return; } ctx.save(); ctx.globalAlpha*=aa; ctx.translate(0,(1-aa)*20*u);
      ctx.beginPath(); ctx.arc(x+R,yy,R,0,TAU); ctx.fillStyle='#FFFFFF'; ctx.fill(); drawNetIcon(ctx,n,x+R,yy,R*0.88,n.icon?imgOf(n.icon):null);
      const tf=fitText(ctx,n.handle,w-2*R-12*u,22*u,800,F); ctx.font=`800 ${tf.size}px ${F}`; ctx.fillStyle='#FFFFFF'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(tf.txt,x+2*R+12*u,yy+1*u); ctx.restore(); x+=w+gap; }); }); }
const SCENE_BG = {k:'bgMode',t:'select',label:'Fondo',opts:[['theme','Del tema (o de tu marca sin tema)'],['brand','Mis colores de marca'],['tunnel','Túnel animado (ajustes en «Fondo túnel»)'],['none','Transparente (encima de tu escena)']],rerender:true};

// ---------- INTRO (3–6 s): tu nombre + foto o mascota; termina en un fotograma limpio ----------
ELEMENTS.intro = { full:true, label:'Intro', tab:'intros', hint:'Entrada de 3 a 6 segundos con tu nombre, tu foto o mascota y el tema. El fondo se mueve hasta el último fotograma; si necesitas un final quieto para cortar, usa «Final quieto».',
  defaults:{title:'', sub:'iChokyTV', who:'mascot', dur:4.5, bgMode:'theme', tema:'manada', pos:'c', font:'Rajdhani', capsula:false, quieto:0},
  fields:[{k:'title',t:'text',label:'Texto grande (vacío = tu nombre)'},{k:'sub',t:'text',label:'Texto pequeño'},{k:'who',t:'select',label:'Imagen',opts:[['mascot','Mi mascota'],['photo','Mi foto'],['none','Ninguna']]},
    SCENE_BG,{k:'dur',t:'range',label:'Duración',min:3,max:6,step:0.5,unit:' s'},
    {k:'capsula',t:'check',label:'Cápsula animada detrás del avatar',hint:'Añade el fondo animado del tema para separar la foto del paisaje. Elige un tema para verla.'},{k:'quieto',t:'range',label:'Final quieto (para cortar): avatar y nombre quietos, el fondo sigue',min:0,max:2,step:0.1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['hit','Golpe','bell','chime']], dur:c=>Math.min(6,Math.max(3,+c.dur||4.5)), cues:()=>[['in',0.05],['hit',0.85]],
  usesPhoto:c=>c.who==='photo', noLayout:['card'], opaque:c=>c.bgMode!=='none',
  draw(ctx,W,H,t,c,alpha){ const D=elDur(c); sceneBg(ctx,W,H,c,t,D,alpha); if(t>D) return; const u=Math.min(W,H)/1080*(+c.scale||1), T=themeFor(c,alpha), P=palOf(c), cx=W/2, cy=H/2;
    /* v4.5.2: «Final quieto» = solo el avatar y el nombre se quedan quietos los últimos N s (0 = nunca); el fondo nunca se congela */
    const hold=clamp(+c.quieto||0,0,2), tq=hold>0?Math.min(t,D-hold):t;
    const G=kitG(cx-300*u,cy-60*u,600*u,120*u,u,t,[0.85,null],c,1); if(T&&c.capsula) themeBack(ctx,T,G);
    const a=easeOutBack(clamp((t-0.15)/0.6)), R=150*u; ctx.save(); ctx.translate(cx,cy-110*u); ctx.scale(a,a); ctx.rotate((1-clamp(a))*-0.5);
    if(c.who!=='none'){ ctx.beginPath(); ctx.arc(0,0,R+10*u,0,TAU); ctx.fillStyle=P.acc; ctx.fill(); ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.fillStyle=mix(P.bg,'#FFFFFF',0.1); ctx.fill(); ctx.save(); ctx.clip();
      if(c.who==='photo'&&c._photo){ const ph=c._photo; if(c._photoShape) { ctx.restore(); drawShaped(ctx,ph,0,0,2*R,c._photoShape); ctx.save(); ctx.beginPath(); ctx.rect(0,0,0,0); ctx.clip(); } else { const s=Math.max(2*R/ph.width,2*R/ph.height); ctx.drawImage(ph,-ph.width*s/2,-ph.height*s/2,ph.width*s,ph.height*s); } }
      else drawMascot(ctx,0,R*1.02,R*1.75,tq,'peek'); ctx.restore(); }
    ctx.restore();
    const ta=clamp((t-0.6)/0.4); ctx.save(); ctx.globalAlpha=ta; const name=c.title||(c._prof||{}).name||'Choky';
    bigText(ctx,name,cx,cy+120*u+(1-easeOutBack(ta))*40*u,130*u,c,'#FFFFFF',W*0.86); ctx.fillStyle=P.acc; const lw=Math.min(W*0.5,520*u)*easeIO(clamp((t-0.8)/0.5)); ctx.fillRect(cx-lw/2,cy+150*u,lw,6*u);
    if(c.sub) bigText(ctx,c.sub,cx,cy+210*u,44*u,c,'#FFFFFF',W*0.8,700); ctx.restore(); },
  still:c=>elDur(c)-0.1, name:c=>'Intro' };

// ---------- STINGER / TRANSICIÓN (0,8–1,5 s): barrido que tapa toda la pantalla en el medio ----------
ELEMENTS.stinger = { full:true, label:'Stinger · Legacy', tab:'intros', hint:'Barrido con el tema que tapa la pantalla entera justo en el medio. El nombre del archivo lleva el fotograma de corte (para OBS y Premiere).',
  defaults:{dur:1.2, dir:'l', logo:'mascot', bgMode:'theme', tema:'vice', pos:'c'},
  fields:[{k:'dur',t:'range',label:'Duración',min:0.8,max:1.5,step:0.1,unit:' s'},{k:'dir',t:'select',label:'Dirección',opts:[['l','De izquierda a derecha'],['r','De derecha a izquierda']]},
    {k:'logo',t:'select',label:'En el medio',opts:[['mascot','Mi mascota'],['name','Mi nombre'],['none','Nada']]}],
  sounds:[['in','Barrido','in','whoosh'],['hit','Golpe central','click','pop']], dur:c=>Math.min(1.5,Math.max(0.8,+c.dur||1.2)), cues:c=>[['in',0],['hit',elDur(c)/2-0.05]],
  cut:c=>elDur(c)/2, noLayout:['card','posV','posH','offX','offY'],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>D) return; const T=themeFor(c,alpha), P=palOf(c), u=Math.min(W,H)/1080, dirL=c.dir!=='r';
    const gs=(T?(T.grad2||T.grad):[]).map(s=>s[1]), cols=T?[T.flash,gs[0],gs[Math.floor(gs.length/2)]||gs[0],gs[gs.length-1]]:[P.acc,c.brand||'#7B5EF8',c.brand2||'#6B3FA0','#120A24'];   // la banda de encima (la que tapa en el corte) es un color fuerte
    const half=D/2, n=cols.length, sk=H*0.35; ctx.save(); if(!dirL){ ctx.translate(W,0); ctx.scale(-1,1); }
    // cada banda entra (llega a tapar todo justo en el corte) y sale en orden inverso; la de encima es la última
    cols.forEach((col,i)=>{ const e1=easeIO(clamp(t/half*1.3-i*0.07)), e2=easeIO(clamp((t-half)/half*1.3-(n-1-i)*0.07));
      const lead=lerp(-2*sk,W+sk,e1), tail=t<=half?-3*sk:lerp(-2*sk,W+sk,e2); if(lead<=tail) return;
      ctx.beginPath(); ctx.moveTo(tail,0); ctx.lineTo(lead+sk,0); ctx.lineTo(lead,H); ctx.lineTo(tail-sk,H); ctx.closePath(); ctx.fillStyle=col; ctx.fill(); });
    ctx.restore();
    // en el centro: mascota o nombre con destello en el corte
    const m=Math.max(0,1-Math.abs(t-half)/(D*0.28)); if(m>0&&c.logo!=='none'){ ctx.save(); ctx.globalAlpha=clamp(m*1.6); const s=0.85+0.25*easeOutBack(clamp(m));
      ctx.translate(W/2,H/2); ctx.scale(s,s); if(c.logo==='mascot') drawMascot(ctx,0,170*u,330*u,t,'head'); else bigText(ctx,(c._prof||{}).name||'Choky',0,40*u,150*u,c,'#FFFFFF',W*0.8); ctx.restore(); }
    if(Math.abs(t-half)<0.05){ ctx.fillStyle=rgba(T?T.flash:'#FFFFFF',0.25*(1-Math.abs(t-half)/0.05)); ctx.fillRect(0,0,W,H); } },
  still:c=>elDur(c)/2, name:c=>'Stinger_'+((THEMES[c.tema]||{}).label||'').replace(/\s+/g,'') };

// ---------- ESCENAS DEL DIRECTO (bucles sin cortes) ----------
const LOOP_DUR = {k:'loopLen',t:'range',label:'Largo del bucle (video)',min:6,max:30,step:1,unit:' s'};
function sceneFrame(ctx,W,H,t,c,alpha,title,sub){ const L=Math.max(4,+c.loopLen||12), tt=t%L; sceneBg(ctx,W,H,c,tt,L,alpha); const u=Math.min(W,H)/1080*(+c.scale||1), P=palOf(c), cx=W/2, vert=W<H;
  const bob=TAUL(tt,L,2)*10*u; if(c.mascot!==false){ ctx.save(); ctx.translate(vert?cx:cx-W*0.3,(vert?H*0.30:H*0.62)+bob); drawMascot(ctx,0,0,(vert?420:360)*u,tt,'peek'); ctx.restore(); }
  const tx=vert?cx:cx+(c.mascot!==false?W*0.08:0), ty=vert?H*0.52:H*0.46;
  const sz=bigText(ctx,title,tx,ty,(vert?110:130)*u,c,'#FFFFFF',vert?W*0.88:W*0.62);
  const pulse=0.5+0.5*TAUL(tt,L,3); ctx.fillStyle=rgba(P.acc,0.7+0.3*pulse); const lw=Math.min(W*0.45,480*u); ctx.fillRect(tx-lw/2,ty+28*u,lw,6*u);
  if(sub) bigText(ctx,sub,tx,ty+100*u,48*u,c,'#FFFFFF',vert?W*0.88:W*0.62,700);
  return {u,P,tx,ty,tt,L,vert,sz}; }
ELEMENTS.empezando = { full:true, label:'Empezando pronto', tab:'intros', persistable:true, hint:'El HTML de OBS usa el reloj del PC para contar hasta la hora elegida. El video muestra la hora escrita y se puede repetir.',
  obsHint:'Marca "Siempre visible": en OBS cuenta hasta la hora real.',
  defaults:{title:'EMPEZAMOS PRONTO', sub:'Ve por algo de beber y vuelve 🙂'.replace('🙂',''), at:'20:00', showClock:true, mascot:true, loopLen:12, bgMode:'theme', tema:'manada'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'sub',t:'text',label:'Texto'},{k:'at',t:'text',label:'Empezamos a las (hora, ej. 20:00)'},{k:'showClock',t:'check',label:'Cuenta atrás hasta esa hora (en OBS)'},{k:'mascot',t:'check',label:'Mascota'},SCENE_BG,LOOP_DUR],
  sounds:[], dur:c=>c._persist?Infinity:Math.max(4,+c.loopLen||12), cues:()=>[], noLayout:['card','posV','posH','offX','offY'],
  draw(ctx,W,H,t,c,alpha){ const f=sceneFrame(ctx,W,H,t,c,alpha,c.title,''); const {u,tx,ty,vert}=f;
    const left=c._live&&c.showClock?cntClockLeft({clockAt:c.at}):null; const line=left!==null?(left>0?cntFmtTime(left,'auto',true):'¡YA!'):`Empezamos a las ${c.at}`;
    bigText(ctx,line,tx,ty+(left!==null?150:110)*u,(left!==null?120:56)*u,c,'#FFFFFF',vert?W*0.88:W*0.6,left!==null?900:800);
    if(c.sub) bigText(ctx,c.sub,tx,ty+(left!==null?230:180)*u,34*u,c,'rgba(255,255,255,.85)',vert?W*0.88:W*0.6,600); },
  still:c=>2, name:c=>'EmpezandoPronto', opaque:c=>c.bgMode!=='none' };
ELEMENTS.vuelvo = { full:true, label:'Vuelvo enseguida', tab:'intros', persistable:true, hint:'Pantalla de pausa en bucle sin cortes.',
  defaults:{title:'VUELVO ENSEGUIDA', sub:'No te vayas, ¡ahora seguimos!', mascot:true, loopLen:12, bgMode:'theme', tema:'manada'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'sub',t:'text',label:'Texto'},{k:'mascot',t:'check',label:'Mascota'},SCENE_BG,LOOP_DUR],
  sounds:[], dur:c=>c._persist?Infinity:Math.max(4,+c.loopLen||12), cues:()=>[], noLayout:['card','posV','posH','offX','offY'],
  draw(ctx,W,H,t,c,alpha){ sceneFrame(ctx,W,H,t,c,alpha,c.title,c.sub); }, still:c=>2, name:c=>'VuelvoEnseguida', opaque:c=>c.bgMode!=='none' };
ELEMENTS.findirecto = { full:true, label:'Fin del directo', tab:'intros', persistable:true, hint:'Gracias + tus redes de Mi perfil, en bucle.',
  defaults:{title:'¡GRACIAS POR VENIR!', sub:'Nos vemos en el próximo directo', mascot:true, loopLen:12, bgMode:'theme', tema:'manada'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'sub',t:'text',label:'Texto'},{k:'mascot',t:'check',label:'Mascota'},SCENE_BG,LOOP_DUR],
  sounds:[], dur:c=>c._persist?Infinity:Math.max(4,+c.loopLen||12), cues:()=>[], noLayout:['card','posV','posH','offX','offY'],
  draw(ctx,W,H,t,c,alpha){ const f=sceneFrame(ctx,W,H,t,c,alpha,c.title,c.sub); socialsRow(ctx,c,f.tx,f.ty+190*f.u,f.vert?W*0.9:W*0.62,f.u,1); },
  still:c=>2, name:c=>'FinDelDirecto', opaque:c=>c.bgMode!=='none' };
// ---------- CUENTA REGRESIVA (mm:ss) con el tema ----------
ELEMENTS.cuenta = { idle:()=>[0,0], label:'Cuenta regresiva', tab:'intros', hint:'Cuenta una duración fija desde que arranca el clip, por ejemplo 00:30. Para una hora del reloj usa Empezando pronto.',
  defaults:{from:'05:00', title:'EMPEZAMOS EN', fin:'¡YA!', pos:'c', tema:'manada', card:'dark'},
  fields:[{k:'from',t:'text',label:'Desde (mm:ss, ej. 05:00 o 30)'},{k:'title',t:'text',label:'Título'},{k:'fin',t:'text',label:'Texto al final'}],
  sounds:[['tick','Cada segundo','click','tick'],['end','Final','bell','chime']], dur:c=>cntParseTime(c.from)+1.5,
  cues(c){ const n=Math.floor(cntParseTime(c.from)), ev=[]; for(let i=1;i<n;i++) ev.push(['tick',i]); ev.push(['end',n]); return ev; },
  draw(ctx,W,H,t,c,alpha){ const n=cntParseTime(c.from), f=streamFrame(ctx,W,H,t,c,alpha,460,230,[n,null]); if(!f) return; const {k,x,y,w,F,P}=f, left=Math.max(0,n-t), done=t>=n;
    txt(ctx,String(c.title||'').toUpperCase(),x+w/2,y+52*k,26*k,800,P.acc,F,w-40*k,'center');
    const pop=done?1+0.2*Math.exp(-(t-n)*6):1+0.06*Math.max(0,1-(t%1)/0.2); ctx.save(); ctx.translate(x+w/2,y+150*k); ctx.scale(pop,pop);
    txt(ctx,done?c.fin:cntFmtTime(left,'ms',true),0,30*k,96*k,900,left<=3&&!done?'#FF5252':P.ink,F,w-40*k,'center'); ctx.restore(); f.done(); },
  still:c=>1, name:c=>'CuentaRegresiva' };

// ---------- PANTALLA FINAL DE YOUTUBE (20 s) ----------
// Zonas (16:9): 2 videos a los lados y el círculo de suscribirse centrado abajo. Las guías solo salen en la vista previa.
function endZones(W,H){ const vw=W*0.36, vh=vw*9/16, y=H*0.24; return {v1:{x:W*0.06,y,w:vw,h:vh}, v2:{x:W*0.58,y,w:vw,h:vh}, sub:{cx:W*0.5,cy:H*0.78,r:H*0.11}}; }
ELEMENTS.endscreen = { full:true, label:'Pantalla final de YouTube', tab:'finales', hint:'20 s con huecos exactamente donde YouTube pone los elementos: 2 videos y el círculo de suscribirse. Las guías discontinuas solo se ven aquí, no en el video.',
  defaults:{title:'¡MIRA ESTE VIDEO!', title2:'O ESTE OTRO', subTxt:'¡Suscríbete!', dur:20, bgMode:'theme', tema:'manada', guides:true},
  fields:[{k:'title',t:'text',label:'Texto sobre el video 1'},{k:'title2',t:'text',label:'Texto sobre el video 2'},{k:'subTxt',t:'text',label:'Texto junto al círculo'},{k:'guides',t:'check',label:'Ver guías en la vista previa'},SCENE_BG,
    {k:'dur',t:'range',label:'Duración',min:5,max:20,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh']], dur:c=>Math.min(20,Math.max(5,+c.dur||20)), cues:()=>[['in',0.05]], noLayout:['card','posV','posH','offX','offY','scale'],
  draw(ctx,W,H,t,c,alpha){ const D=elDur(c), L=D; sceneBg(ctx,W,H,c,t,L,alpha); if(t>D) return; const u=Math.min(W,H)/1080, Z=endZones(W,H), P=palOf(c), a=easeOutBack(clamp(t/0.6));
    [[Z.v1,c.title],[Z.v2,c.title2]].forEach(([z,s],i)=>{ const aa=clamp(a-i*0.1); ctx.save(); ctx.globalAlpha*=clamp(aa); const pad=10*u, gl=0.6+0.4*Math.sin(t*2+i);
      rr(ctx,z.x-pad,z.y-pad,z.w+2*pad,z.h+2*pad,18*u); ctx.fillStyle='rgba(0,0,0,.25)'; ctx.fill();   // dentro, solo un velo suave: ahí pone YouTube la miniatura
      ctx.shadowColor=P.acc; ctx.shadowBlur=30*u*gl; ctx.lineWidth=5*u; ctx.strokeStyle=P.acc; ctx.stroke(); ctx.shadowBlur=0;
      if(s) bigText(ctx,s,z.x+z.w/2,z.y-28*u,52*u,c,'#FFFFFF',z.w+40*u); ctx.restore(); });
    const S=Z.sub, pa=easeOutBack(clamp((t-0.3)/0.6)); ctx.save(); ctx.translate(S.cx,S.cy); ctx.scale(pa,pa); ctx.beginPath(); ctx.arc(0,0,S.r+8*u,0,TAU); ctx.lineWidth=10*u; ctx.strokeStyle=P.acc; ctx.stroke(); ctx.restore();   // anillo: el hueco queda libre para el botón de YouTube
    if(c.subTxt){ ctx.save(); ctx.globalAlpha=clamp((t-0.6)/0.4); const ft=fitText(ctx,c.subTxt,W*0.25,46*u,900,scF(c)); ctx.font=`900 ${ft.size}px ${scF(c)}`; ctx.fillStyle='#FFFFFF'; ctx.textAlign='left'; ctx.textBaseline='middle';
      ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=10*u; ctx.fillText(ft.txt,S.cx+S.r+40*u,S.cy); const ax=S.cx+S.r+22*u+Math.sin(t*5)*6*u; ctx.beginPath(); ctx.moveTo(ax,S.cy); ctx.lineTo(ax+14*u,S.cy-10*u); ctx.lineTo(ax+14*u,S.cy+10*u); ctx.fill(); ctx.restore(); }
    if(c.guides!==false&&c._live&&!c._persist&&alpha===false){ ctx.save(); ctx.setLineDash([12*u,8*u]); ctx.lineWidth=2*u; ctx.strokeStyle='#00E5FF'; [Z.v1,Z.v2].forEach(z=>ctx.strokeRect(z.x,z.y,z.w,z.h)); ctx.beginPath(); ctx.arc(S.cx,S.cy,S.r,0,TAU); ctx.stroke();
      ctx.fillStyle='#00E5FF'; ctx.font=`700 ${18*u}px Inter`; ctx.textAlign='left'; ctx.fillText('Guía: aquí pone YouTube el video / suscribirse (no sale en el archivo)',W*0.06,H*0.96); ctx.restore(); } },
  still:c=>3, name:c=>'PantallaFinal', opaque:c=>c.bgMode!=='none' };
// ---------- GRACIAS POR VER (5–8 s) ----------
ELEMENTS.gracias = { full:true, label:'Gracias por ver', tab:'finales', hint:'Despedida de 5 a 8 s con tu mascota y la fila de redes.',
  defaults:{title:'¡GRACIAS POR VER!', sub:'Sígueme en mis redes', dur:6, mascot:true, bgMode:'theme', tema:'manada'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'sub',t:'text',label:'Texto'},{k:'mascot',t:'check',label:'Mascota'},SCENE_BG,{k:'dur',t:'range',label:'Duración',min:5,max:8,step:0.5,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['hit','Golpe','bell','chime']], dur:c=>Math.min(8,Math.max(5,+c.dur||6)), cues:()=>[['in',0.05],['hit',0.6]], noLayout:['card','posV','posH','offX','offY'],
  draw(ctx,W,H,t,c,alpha){ const D=elDur(c); sceneBg(ctx,W,H,c,t,D,alpha); if(t>D) return; const u=Math.min(W,H)/1080*(+c.scale||1), vert=W<H, cx=W/2, out=clamp((t-(D-0.5))/0.5);
    ctx.save(); ctx.globalAlpha=1-out; const a=easeOutBack(clamp((t-0.2)/0.6));
    if(c.mascot!==false){ ctx.save(); ctx.translate(cx,(vert?H*0.38:H*0.42)); ctx.scale(a,a); drawMascot(ctx,0,0,(vert?380:300)*u,t,'peek'); ctx.restore(); }
    bigText(ctx,c.title,cx,(vert?H*0.5:H*0.56)+(1-a)*40*u,(vert?100:120)*u,c,'#FFFFFF',W*0.9);
    if(c.sub) bigText(ctx,c.sub,cx,(vert?H*0.56:H*0.64),40*u,c,'#FFFFFF',W*0.85,700);
    socialsRow(ctx,c,cx,vert?H*0.66:H*0.76,W*0.9,u,clamp((t-0.8)/1.2)); ctx.restore(); },
  still:c=>elDur(c)-0.8, name:c=>'GraciasPorVer', opaque:c=>c.bgMode!=='none' };
