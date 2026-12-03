
// ---------- PESTAÑA RÓTULOS (para los videos; también sirven en OBS) ----------
// Rótulo inferior, Ubicación, Noticia, Ficha de juego, Calificación, Comparativa, Llamada a redes, Recordatorio y Capítulo.
const ROT_DUR = {k:'dur',t:'range',label:'Tiempo en pantalla',min:3,max:20,step:0.5,unit:' s'};
// barra que se descubre desde el lado del ancla: franja de color, luego el panel; el texto entra deslizándose
function wipeFrame(ctx,W,H,t,c,alpha,w,h){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return null;
  const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H), k=u*(+c.scale||1), bw=w*k, bh=h*k, {x,y}=place(W,H,c,bw,bh,70), fromR=posH(c.pos)==='r';
  const a=easeIO(clamp((t-0.15)/0.55)), o=c._persist?0:easeIO(clamp((t-(D-0.55))/0.45)), op=1-o, rev=Math.max(0,a-o);
  const G=kitG(x,y,bw,bh,k,t,[0.6,null],c,op), F=G.F; ctx.save(); ctx.globalAlpha=op; if(T&&t<D-0.3){ ctx.save(); ctx.globalAlpha=op*clamp((D-0.3-t)/0.3); themeBack(ctx,T,G); ctx.restore(); }   /* v4.5: la decoración del tema se funde (antes desaparecía de golpe) */
  // franja de acento
  const sw=easeOutBack(clamp(t/0.35))*(1-o), sx=fromR?x+bw-8*k:x; ctx.save(); ctx.fillStyle=P.acc; rr(ctx,sx,y,8*k,bh*Math.max(0,sw),4*k); ctx.fill(); ctx.restore();
  // panel que se abre
  ctx.save(); const pw=bw*rev; if(pw<1){ ctx.restore(); ctx.restore(); return null; }
  ctx.beginPath(); ctx.rect(fromR?x+bw-pw:x,y-40*k,pw,bh+80*k); ctx.clip();
  const tp=kitPanel(ctx,c,G,T,P,Math.min(14*k,bh/2),{sweepMax:1});
  return {T,P,k,x,y,w:bw,h:bh,F,G,tp,D,op,fromR,rev,slide:(1-a)*30*k*(fromR?-1:1),done:()=>{ ctx.restore(); ctx.restore(); }}; }
const txt=(ctx,s,x,y,size,weight,col,F,maxW,align)=>{ const f=fitText(ctx,s,maxW,size,weight,F); ctx.font=`${weight} ${f.size}px ${F}`; ctx.fillStyle=col; ctx.textAlign=align||'left'; ctx.textBaseline='alphabetic'; ctx.fillText(f.txt,x,y); return ctx.measureText(f.txt).width; };
function drawPin(ctx,x,y,s,col,t){ const b=Math.sin(t*3)*s*0.05; ctx.save(); ctx.translate(x,y+b); ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(0,s*0.55); ctx.bezierCurveTo(-s*0.5,-s*0.05,-s*0.45,-s*0.55,0,-s*0.55);
  ctx.bezierCurveTo(s*0.45,-s*0.55,s*0.5,-s*0.05,0,s*0.55); ctx.fill(); ctx.fillStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(0,-s*0.18,s*0.17,0,TAU); ctx.fill(); ctx.restore(); }

// 1) Rótulo inferior
ELEMENTS.inferior = { label:'Rótulo inferior', tab:'rotulos', hint:'Nombre y cargo (o tema) abajo, para presentarte a ti o a un invitado.',
  defaults:{name:'Choky', title:'Creador de contenido · @iChokyTV', dur:6, pos:'bl'}, fields:[{k:'name',t:'text',label:'Nombre / texto grande'},{k:'title',t:'text',label:'Texto pequeño'},ROT_DUR],
  sounds:[['in','Entrada','in','swoosh'],['out','Salida','none','none']], dur:c=>Math.max(3,+c.dur||6), cues:c=>[['in',0.05],['out',elDur(c)-0.55]],
  draw(ctx,W,H,t,c,alpha){ const f=wipeFrame(ctx,W,H,t,c,alpha,560,110); if(!f) return; const {k,x,y,w,F,P}=f, tx=x+30*k+f.slide;
    txt(ctx,c.name,tx,y+56*k,40*k,900,P.ink,F,w-60*k); txt(ctx,c.title,tx,y+88*k,21*k,600,P.mute,F,w-60*k); f.done(); },
  still:c=>2, name:c=>'Rotulo_'+(String(c.name||'').replace(/\s+/g,'')||'inferior') };

// 2) Ubicación
ELEMENTS.ubicacion = { label:'Ubicación', tab:'rotulos', hint:'Para tus vlogs: pin + lugar + región, y si quieres altitud, temperatura o fecha.',
  defaults:{place:'Lago Moraine', region:'Banff, Alberta', extra:'1.884 m · 8 °C', dur:6, pos:'bl', tema:'lago'},
  fields:[{k:'place',t:'text',label:'Lugar'},{k:'region',t:'text',label:'Región / país (opcional)'},{k:'extra',t:'text',label:'Línea extra (altitud, temperatura, fecha… opcional)'},ROT_DUR],
  sounds:[['in','Entrada','in','swoosh'],['pin','Pin','click','pop']], dur:c=>Math.max(3,+c.dur||6), cues:()=>[['in',0.05],['pin',0.55]],
  draw(ctx,W,H,t,c,alpha){ const has=c.extra&&String(c.extra).trim(), f=wipeFrame(ctx,W,H,t,c,alpha,600,has?128:104); if(!f) return; const {k,x,y,w,h,F,P}=f;
    const pp=easeOutBack(clamp((t-0.5)/0.4)); if(pp>0){ ctx.save(); ctx.translate(x+48*k,y+h/2-(1-clamp(pp))*30*k); ctx.scale(pp,pp); drawPin(ctx,0,0,54*k,P.acc,t); ctx.restore(); }
    const tx=x+88*k+f.slide; let yy=y+(has?52:56)*k; const pw=txt(ctx,c.place,tx,yy,38*k,900,P.ink,F,w-110*k);
    if(c.region){ txt(ctx,'· '+c.region,tx+pw+10*k,yy,24*k,600,P.mute,F,Math.max(40*k,w-110*k-pw-10*k)); }
    if(has) txt(ctx,c.extra,tx,yy+34*k,20*k,600,P.mute,F,w-110*k); f.done(); },
  still:c=>2, name:c=>'Ubicacion_'+String(c.place||'').replace(/\s+/g,'') };

// 3) Noticia (para los videos de noticias de juegos)
ELEMENTS.noticia = { label:'Noticia', tab:'rotulos', hint:'Banner "ÚLTIMA HORA" con el titular y, si quieres, la fuente.',
  defaults:{tag:'ÚLTIMA HORA', head:'Anuncian un nuevo juego de mundo abierto para 2027', source:'Fuente: nota de prensa oficial', tagColor:'#E53935', dur:7, pos:'bc'},
  fields:[{k:'tag',t:'text',label:'Etiqueta (ÚLTIMA HORA, NOTICIA, RUMOR…)'},{k:'tagColor',t:'color',label:'Color de la etiqueta'},{k:'head',t:'text',label:'Titular'},{k:'source',t:'text',label:'Fuente (opcional)'},ROT_DUR],
  sounds:[['in','Entrada','in','whoosh'],['tag','Etiqueta','click','tick']], dur:c=>Math.max(3,+c.dur||7), cues:()=>[['in',0.05],['tag',0.35]],
  draw(ctx,W,H,t,c,alpha){ const f=wipeFrame(ctx,W,H,t,c,alpha,1100,c.source?132:108); if(!f) return; const {k,x,y,w,F,P}=f;
    const tagA=easeOutBack(clamp((t-0.3)/0.35)), blink=Math.floor(t*2)%2===0?1:0.75; ctx.font=`900 ${22*k}px ${F}`; const tw=ctx.measureText(String(c.tag||'').toUpperCase()).width+30*k;
    ctx.save(); ctx.translate(x+24*k,y+18*k); ctx.scale(tagA,tagA); rr(ctx,0,0,tw,36*k,6*k); ctx.fillStyle=c.tagColor||'#E53935'; ctx.globalAlpha*=blink; ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle='#FFFFFF'; ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillText(String(c.tag||'').toUpperCase(),15*k,19*k);
    ctx.beginPath(); ctx.arc(tw-12*k,18*k,4*k,0,TAU); ctx.globalAlpha=0.5+0.5*Math.sin(t*8); ctx.fill(); ctx.restore();
    txt(ctx,c.head,x+24*k+f.slide,y+90*k,36*k,800,P.ink,F,w-48*k);
    if(c.source) txt(ctx,c.source,x+24*k+f.slide,y+120*k,18*k,600,P.mute,F,w-48*k); f.done(); },
  still:c=>2.2, name:c=>'Noticia' };

// 4) Ficha de juego (sin logos: si quieres portada, súbela tú)
ELEMENTS.ficha = { label:'Ficha de juego', tab:'rotulos', hint:'Tarjeta de información: título, plataformas, fecha, precio y género. Portada opcional (súbela tú).',
  defaults:{game:'Nombre del juego', platforms:'PC · PS5 · Xbox Series', date:'15 de marzo de 2027', price:'69,99 €', genre:'Acción · Mundo abierto', img_cover:'', dur:8, pos:'mr'},
  fields:[{k:'game',t:'text',label:'Título del juego'},{k:'platforms',t:'text',label:'Plataformas'},{k:'date',t:'text',label:'Fecha de salida'},{k:'price',t:'text',label:'Precio'},{k:'genre',t:'text',label:'Género'},
    {k:'img_cover',t:'image',label:'Portada (opcional)',maxPx:900},ROT_DUR],
  sounds:[['in','Entrada','in','whoosh'],['row','Cada dato','click','tick']], dur:c=>Math.max(3,+c.dur||8), cues:()=>[['in',0.02],...[0,1,2,3].map(i=>['row',0.55+i*0.12])],
  draw(ctx,W,H,t,c,alpha){ const cov=imgOf(c.img_cover), f=streamFrame(ctx,W,H,t,c,alpha,cov?620:460,cov?300:270,[0.35]); if(!f) return; const {k,x,y,w,h,F,P}=f;
    let tx=x+26*k; if(cov){ const cw=170*k, chh=h-40*k, s=Math.max(cw/cov.width,chh/cov.height); ctx.save(); rr(ctx,x+20*k,y+20*k,cw,chh,12*k); ctx.clip(); ctx.drawImage(cov,x+20*k+cw/2-cov.width*s/2,y+20*k+chh/2-cov.height*s/2,cov.width*s,cov.height*s); ctx.restore(); tx=x+cw+42*k; }
    const iw=x+w-tx-24*k; txt(ctx,c.game,tx,y+58*k,34*k,900,P.ink,F,iw);
    [['Plataformas',c.platforms],['Salida',c.date],['Precio',c.price],['Género',c.genre]].filter(r=>r[1]).forEach(([l,v],i)=>{ const a=clamp((t-0.55-i*0.12)/0.3); if(a<=0) return; ctx.save(); ctx.globalAlpha*=a;
      const yy=y+100*k+i*44*k; txt(ctx,l.toUpperCase(),tx,yy,14*k,800,P.acc,F,iw); txt(ctx,v,tx+(1-a)*14*k,yy+22*k,21*k,700,P.ink,F,iw); ctx.restore(); }); f.done(); },
  still:c=>2.5, name:c=>'Ficha_'+String(c.game||'').replace(/\s+/g,'').slice(0,24) };

// 5) Calificación (nota con conteo animado y estrellas o barra)
ELEMENTS.nota = { label:'Calificación', tab:'rotulos', hint:'Nota final con conteo animado (por ejemplo 8,5 / 10) y estrellas o barra.',
  defaults:{score:8.5, max:10, decimals:1, label:'Mi nota', verdict:'¡Muy recomendable!', style:'stars', dur:7, pos:'c'},
  fields:[{k:'score',t:'number',label:'Nota',step:0.1},{k:'max',t:'number',label:'Sobre',min:1},{k:'decimals',t:'select',label:'Decimales',opts:[['0','0'],['1','1']]},{k:'label',t:'text',label:'Texto de arriba'},{k:'verdict',t:'text',label:'Veredicto (abajo)'},
    {k:'style',t:'select',label:'Indicador',opts:[['stars','Estrellas (5)'],['bar','Barra'],['none','Ninguno']]},ROT_DUR],
  sounds:[['in','Entrada','in','whoosh'],['count','Conteo','click','tick'],['done','Nota final','bell','chime']], dur:c=>Math.max(3,+c.dur||7),
  cues(c){ const ev=[['in',0.02]]; for(let i=0;i<10;i++) ev.push(['count',0.6+i*0.13]); ev.push(['done',1.95]); return ev; },
  draw(ctx,W,H,t,c,alpha){ const f=streamFrame(ctx,W,H,t,c,alpha,420,300,[1.95,null]); if(!f) return; const {k,x,y,w,F,P}=f, mx=Math.max(1,+c.max||10), sc=clamp((+c.score||0)/mx);
    const q=easeIO(clamp((t-0.6)/1.35)), v=(+c.score||0)*q, dec=+c.decimals||0, s=v.toLocaleString('es',{minimumFractionDigits:dec,maximumFractionDigits:dec});
    txt(ctx,String(c.label||'').toUpperCase(),x+w/2,y+46*k,20*k,800,P.acc,F,w-40*k,'center');
    const pop=t>1.95?1+0.18*Math.exp(-(t-1.95)*6)*Math.sin((t-1.95)*20):1; ctx.save(); ctx.translate(x+w/2,y+136*k); ctx.scale(pop,pop);
    ctx.font=`900 ${92*k}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='alphabetic'; ctx.fillStyle=P.ink; const nw=ctx.measureText(s).width; ctx.fillText(s,-14*k,24*k);
    ctx.font=`800 ${30*k}px ${F}`; ctx.fillStyle=P.mute; ctx.textAlign='left'; ctx.fillText('/'+mx,nw/2-8*k,24*k); ctx.restore();
    if(c.style==='stars'){ const n=5, R=18*k, g=44*k, sx=x+w/2-(n-1)*g/2; for(let i=0;i<n;i++){ const fill=clamp(sc*n*q-i); ctx.save(); ctx.translate(sx+i*g,y+200*k);
        ctx.save(); ctx.scale(R/10,R/10); SHAPES.star5(ctx,1,rgba(P.light?'#000000':'#FFFFFF',0.18)); ctx.restore(); if(fill>0){ ctx.beginPath(); ctx.rect(-R,-R,2*R*fill,2*R); ctx.clip(); ctx.scale(R/10,R/10); SHAPES.star5(ctx,1,P.acc); } ctx.restore(); } }
    else if(c.style==='bar'){ const bx=x+40*k, bw=w-80*k; rr(ctx,bx,y+188*k,bw,18*k,9*k); ctx.fillStyle=rgba(P.light?'#000000':'#FFFFFF',0.14); ctx.fill(); if(sc*q>0){ rr(ctx,bx,y+188*k,Math.max(18*k,bw*sc*q),18*k,9*k); ctx.fillStyle=P.acc; ctx.fill(); } }
    if(t>1.95){ ctx.save(); ctx.globalAlpha*=clamp((t-1.95)/0.3); txt(ctx,c.verdict,x+w/2,y+262*k,24*k,800,P.ink,F,w-40*k,'center'); ctx.restore(); } f.done(); },
  still:c=>3, name:c=>'Calificacion' };

// 6) Comparativa (2 columnas, hasta 6 filas)
ELEMENTS.comparativa = { label:'Comparativa', tab:'rotulos', hint:'Dos columnas (por ejemplo, stick de serie vs stick TMR). Marca qué columna gana en cada fila.',
  defaults:{title:'Comparativa', a:'Stick de serie', b:'Stick TMR', rows:[{l:'Precisión',va:'Buena',vb:'Excelente',w:'b'},{l:'Drift',va:'Con el tiempo',vb:'No (magnético)',w:'b'},{l:'Precio',va:'Incluido',vb:'≈ 15 €',w:'a'},{l:'Instalación',va:'—',vb:'Soldar',w:'a'}], dur:10, pos:'c'},
  fields:[{k:'title',t:'text',label:'Título'},{k:'a',t:'text',label:'Columna A'},{k:'b',t:'text',label:'Columna B'},
    {k:'rows',t:'rows',label:'Filas (máx. 6)',max:6,cols:[{k:'l',label:'Dato'},{k:'va',label:'A'},{k:'vb',label:'B'},{k:'w',label:'Gana',t:'select',opts:[['','—'],['a','A'],['b','B'],['=','Empate']]}]},ROT_DUR],
  sounds:[['in','Entrada','in','whoosh'],['row','Cada fila','click','tick']], dur:c=>Math.max(3,+c.dur||10), cues(c){ return [['in',0.02],...(c.rows||[]).slice(0,6).map((r,i)=>['row',0.6+i*0.25])]; },
  draw(ctx,W,H,t,c,alpha){ const rows=(c.rows||[]).slice(0,6), f=streamFrame(ctx,W,H,t,c,alpha,760,120+rows.length*56,[0.35]); if(!f) return; const {k,x,y,w,F,P}=f;
    const c1=x+24*k, cw=(w-48*k), lw=cw*0.3, colW=cw*0.35, ca=c1+lw, cb=ca+colW;
    txt(ctx,c.title,x+w/2,y+44*k,28*k,900,P.ink,F,w-48*k,'center');
    [[c.a,ca],[c.b,cb]].forEach(([s,cx])=>{ rr(ctx,cx+6*k,y+60*k,colW-12*k,36*k,18*k); ctx.fillStyle=rgba(P.acc,0.25); ctx.fill(); txt(ctx,s,cx+colW/2,y+85*k,20*k,800,P.ink,F,colW-24*k,'center'); });
    rows.forEach((r,i)=>{ const a=clamp((t-0.6-i*0.25)/0.3); if(a<=0) return; const ry=y+112*k+i*56*k; ctx.save(); ctx.globalAlpha*=a; ctx.translate((1-a)*24*k,0);
      if(i%2===0){ ctx.fillStyle=rgba(P.light?'#000000':'#FFFFFF',0.05); ctx.fillRect(c1,ry,cw,52*k); }
      txt(ctx,r.l,c1+10*k,ry+33*k,20*k,700,P.mute,F,lw-16*k);
      [[r.va,ca,'a'],[r.vb,cb,'b']].forEach(([v,cx,id])=>{ const win=r.w===id||r.w==='=', hw=r.w===id&&t>0.9+i*0.25;
        if(hw){ rr(ctx,cx+8*k,ry+8*k,colW-16*k,36*k,10*k); ctx.fillStyle=rgba(P.acc,0.22+0.1*Math.sin(t*4)); ctx.fill(); }
        txt(ctx,v,cx+colW/2,ry+33*k,21*k,win?900:600,win?P.ink:P.mute,F,colW-24*k,'center'); });
      ctx.restore(); }); f.done(); },
  still:c=>Math.min(elDur(c)-0.6,0.9+(c.rows||[]).length*0.25+0.6), name:c=>'Comparativa' };

// 7) Llamada a redes (esquina): reutiliza los datos y la pastilla de Redes
ELEMENTS.llamada = { label:'Llamada a redes', tab:'rotulos', hint:'Pequeño aviso en una esquina con una de tus redes (por ejemplo, "Sígueme en Instagram").',
  defaults:{net:'ig', label:'¡Sígueme!', text:'', hold:4, dir:'l', speed:1, radius:100, shadow:true, pos:'tr', font:'Rajdhani'},
  fields:[{k:'net',t:'select',label:'Red',opts:NET_OPTS},{k:'label',t:'text',label:'Texto pequeño de arriba'},{k:'text',t:'text',label:'Texto propio (vacío = tu usuario)'},{k:'hold',t:'range',label:'Tiempo abierta',min:1,max:15,step:0.5,unit:' s'},
    {k:'dir',t:'select',label:'Dirección',opts:[['l','Icono a la izquierda'],['r','Icono a la derecha']]}],
  sounds:REDES_SND, dur:c=>redT(c,+c.hold||4).D, cues(c){ const tm=redT(c,+c.hold||4); return [['in',0.02],['open',tm.pop],['close',tm.pop+tm.open+tm.hold]]; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const k=unitOf(W,H)*(+c.scale||1)*0.8, R=38*k, net=netFor(c,c.net,c.text), w=pillW(ctx,c,net,R,k), geo=pillGeo(ctx,W,H,c,w,R), tm=redT(c,+c.hold||4);
    if(posV(c.pos)==='t') geo.y+=30*k;
    drawPill(ctx,c,net,t,tm,k,geo,alpha,themeFor(c,alpha));
    const la=clamp((t-tm.pop-tm.open*0.6)/0.25)*clamp((tm.D-tm.out-0.3-t)/0.25); if(la>0&&c.label){ const F=`"${c.font||'Rajdhani'}", Inter, sans-serif`; ctx.save(); ctx.globalAlpha=la;
      ctx.font=`800 ${20*k}px ${F}`; ctx.fillStyle='#FFFFFF'; ctx.shadowColor='rgba(0,0,0,.7)'; ctx.shadowBlur=6*k; ctx.textBaseline='alphabetic'; ctx.textAlign=c.dir==='r'?'right':'left';
      ctx.fillText(c.label,c.dir==='r'?geo.x0+w-6*k:geo.x0+6*k,geo.y-8*k); ctx.restore(); } },
  idle(c){ const tm=redT(c,+c.hold||4); return [tm.pop+tm.open+0.3, tm.pop+tm.open+tm.hold]; },
  still:c=>redT(c,+c.hold||4).pop+1.2, name:c=>'Llamada_'+(NET_TYPES[c.net]||{label:c.net}).label };

// 8) Recordatorio Like / Suscribe / Campana (mini, para mitad del video)
function thumbIcon(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(-s*0.6,-s*0.05); ctx.lineTo(-s*0.25,-s*0.05); ctx.lineTo(-s*0.25,s*0.6); ctx.lineTo(-s*0.6,s*0.6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s*0.15,-s*0.05); ctx.lineTo(s*0.05,-s*0.6); ctx.quadraticCurveTo(s*0.25,-s*0.65,s*0.22,-s*0.35); ctx.lineTo(s*0.15,-s*0.1); ctx.lineTo(s*0.5,-s*0.1);
  ctx.quadraticCurveTo(s*0.68,-s*0.08,s*0.62,s*0.12); ctx.lineTo(s*0.5,s*0.5); ctx.quadraticCurveTo(s*0.45,s*0.6,s*0.32,s*0.6); ctx.lineTo(-s*0.15,s*0.6); ctx.closePath(); ctx.fill(); }
function bellIcon(ctx,s,col,fill){ ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=s*0.12; ctx.lineJoin='round'; ctx.beginPath(); ctx.moveTo(-s*0.45,s*0.3); ctx.lineTo(-s*0.45,-s*0.05); ctx.arc(0,-s*0.05,s*0.45,Math.PI,0); ctx.lineTo(s*0.45,s*0.3); ctx.lineTo(s*0.58,s*0.45); ctx.lineTo(-s*0.58,s*0.45); ctx.closePath(); fill?ctx.fill():ctx.stroke(); ctx.beginPath(); ctx.arc(0,s*0.6,s*0.13,0,Math.PI); ctx.fill(); }
ELEMENTS.recordatorio = { label:'Recordatorio Like / Suscribe', tab:'rotulos', hint:'Versión mini para mitad del vídeo: like, suscribirse y campana se "pulsan" uno tras otro.',
  defaults:{like:'Like', sub:'Suscríbete', subDone:'Suscrito', bell:true, dur:5, pos:'bc', btnColor:'#FF0033'},
  fields:[{k:'like',t:'text',label:'Texto del like'},{k:'sub',t:'text',label:'Texto del botón'},{k:'subDone',t:'text',label:'Texto después del clic'},{k:'btnColor',t:'color',label:'Color del botón'},{k:'bell',t:'check',label:'Campana'},ROT_DUR],
  sounds:[['in','Entrada','in','pop'],['click','Clics','click','mouse'],['bell','Campana','bell','bell']], dur:c=>Math.max(3,+c.dur||5),
  cues(c){ const ev=[['in',0.02],['click',0.9],['click',1.5]]; if(c.bell) ev.push(['bell',2.1]); return ev; },
  draw(ctx,W,H,t,c,alpha){ const f=streamFrame(ctx,W,H,t,c,alpha,c.bell?520:440,84,[0.9,c.bell?2.1:null]); if(!f) return; const {k,x,y,w,h,F,P}=f, cy=y+h/2;
    const lk=t>0.9, sb=t>1.5, bl=t>2.1, pr=at=>Math.max(0,1-Math.abs(t-at)/0.12);
    // like
    ctx.save(); ctx.translate(x+52*k,cy); const ls=1-0.12*pr(0.9)+(lk?0.12*Math.exp(-(t-0.9)*5):0); ctx.scale(ls,ls); thumbIcon(ctx,26*k,lk?P.acc:P.mute); ctx.restore();
    txt(ctx,c.like,x+84*k,cy+8*k,22*k,800,lk?P.ink:P.mute,F,90*k);
    // botón de suscribirse
    const bx=x+180*k, bw=210*k; ctx.save(); const bs=1-0.08*pr(1.5); ctx.translate(bx+bw/2,cy); ctx.scale(bs,bs); ctx.translate(-bx-bw/2,-cy);
    rr(ctx,bx,cy-24*k,bw,48*k,24*k); ctx.fillStyle=sb?(P.light?'#E6E6E6':'#333333'):(c.btnColor||'#FF0033'); ctx.fill(); txt(ctx,sb?'✓ '+c.subDone:String(c.sub||'').toUpperCase(),bx+bw/2,cy+8*k,20*k,900,sb?P.ink:'#FFFFFF',F,bw-24*k,'center'); ctx.restore();
    // campana
    if(c.bell){ const wob=bl?Math.sin((t-2.1)*28)*0.4*Math.exp(-(t-2.1)*3.5):0; ctx.save(); ctx.translate(x+w-56*k,cy); ctx.beginPath(); ctx.arc(0,0,26*k,0,TAU); ctx.fillStyle=bl?rgba(P.acc,0.3):rgba(P.light?'#000000':'#FFFFFF',0.08); ctx.fill();
      ctx.translate(0,-8*k); ctx.rotate(wob); ctx.translate(0,8*k); bellIcon(ctx,26*k,bl?P.acc:P.mute,bl); ctx.restore(); }
    f.done(); },
  still:c=>2.8, name:c=>'Recordatorio' };

// 9) Título de capítulo
ELEMENTS.capitulo = { label:'Título de capítulo', tab:'rotulos', hint:'Título grande de sección con número. El lote "Capítulos" saca uno por fila (Capítulo 1–5…).',
  defaults:{num:'1', prefix:'CAPÍTULO', title:'El comienzo', chapters:[{n:'1',t:'El comienzo'},{n:'2',t:'El lago'},{n:'3',t:'La cueva'},{n:'4',t:'La cumbre'},{n:'5',t:'Despedida'}], dur:4, pos:'c', scale:1},
  fields:[{k:'prefix',t:'text',label:'Palabra de arriba (CAPÍTULO, PARTE…)'},{k:'num',t:'text',label:'Número'},{k:'title',t:'text',label:'Título'},
    {k:'chapters',t:'rows',label:'Capítulos para el lote (botón "Capítulos" en Exportar)',max:20,cols:[{k:'n',label:'Nº'},{k:'t',label:'Título'}]},ROT_DUR],
  sounds:[['in','Entrada','in','whoosh'],['hit','Golpe','bell','chime']], dur:c=>Math.max(2.5,+c.dur||4), cues:()=>[['in',0.02],['hit',0.45]],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return; const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H), k=u*(+c.scale||1), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`;
    ctx.font=`900 ${84*k}px ${F}`; const tw=Math.min(W*0.86,Math.max(520*k,ctx.measureText(c.title||'').width+80*k)), th=220*k, {x,y}=place(W,H,c,tw,th,80), o=kitOut(t,D,0.5), op=1-o;
    const G=kitG(x,y+th*0.3,tw,th*0.5,k,t,[0.45,null],c,op); ctx.save(); ctx.globalAlpha=op; if(T) themeBack(ctx,T,G);
    const a=easeOutBack(clamp((t-0.1)/0.5)), lineW=tw*easeIO(clamp((t-0.25)/0.5))*(1-o);
    ctx.fillStyle=P.acc; ctx.fillRect(x+tw/2-lineW/2,y+th*0.42,lineW,5*k);
    ctx.save(); ctx.globalAlpha*=clamp(t/0.3); txt(ctx,`${String(c.prefix||'').toUpperCase()} ${c.num||''}`.trim(),x+tw/2,y+th*0.32-(1-a)*20*k,32*k,800,P.acc,F,tw,'center'); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(x-20*k,y+th*0.45,tw+40*k,th*0.6); ctx.clip(); const ty=y+th*0.85+(1-easeOutBack(clamp((t-0.35)/0.5)))*th*0.5;
    ctx.shadowColor='rgba(0,0,0,.55)'; ctx.shadowBlur=14*k; ctx.shadowOffsetY=4*k; txt(ctx,c.title,x+tw/2,ty,84*k,900,P.light?'#15121D':'#FFFFFF',F,tw,'center'); ctx.restore();
    ctx.restore(); },
  still:c=>1.6, name:c=>`Capitulo_${c.num||''}` };
