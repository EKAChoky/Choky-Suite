
// ---------- PESTAÑA QR ----------
// Escaneable primero: módulos oscuros sobre fondo claro, zona de silencio de 4 módulos, ojos (patrones de posición) siempre
// macizos, corrección H si hay imagen en el centro (la imagen tapa como mucho ~9 % del área), contraste comprobado.
const QR_CACHE = {};
function qrMatrix(text, ec){ const key=ec+'|'+text; if(QR_CACHE[key]) return QR_CACHE[key];
  if(typeof qrcode==='undefined') throw new Error('falta la librería de QR');
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q=qrcode(0,ec); q.addData(String(text||' '),'Byte'); q.make(); const n=q.getModuleCount(), m=[];
  for(let r=0;r<n;r++){ const row=[]; for(let c2=0;c2<n;c2++) row.push(q.isDark(r,c2)); m.push(row); }
  return QR_CACHE[key]={n,m}; }
// contraste WCAG entre dos colores (1–21)
function contrastRatio(a,b){ const L=h=>{ const [r,g,bb]=hex(h).map(v=>{ v/=255; return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4; }); return 0.2126*r+0.7152*g+0.0722*bb; };
  const x=L(a), y=L(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
const darkenTo=(col,bg,min)=>{ let c=col; for(let i=0;i<12&&contrastRatio(c,bg)<min;i++) c=mix(c,'#000000',0.18).replace(/rgb\((\d+),(\d+),(\d+)\)/,(m,r,g,b)=>'#'+[r,g,b].map(v=>(+v).toString(16).padStart(2,'0')).join('').toUpperCase()); return c; };
const lightenTo=(col,bg,min)=>{ let c=col; for(let i=0;i<12&&contrastRatio(c,bg)<min;i++) c=mix(c,'#FFFFFF',0.18).replace(/rgb\((\d+),(\d+),(\d+)\)/,(m,r,g,b)=>'#'+[r,g,b].map(v=>(+v).toString(16).padStart(2,'0')).join('').toUpperCase()); return c; };
// colores del QR: oscuro sobre claro (o invertido). Con tema, degradado con los colores del tema oscurecidos hasta contraste ≥ 4.5
function qrColors(c){ const T=c.tema&&c.tema!=='none'?THEMES[c.tema]:null, inv=!!c.invert;
  const bg=inv?(c.colBg2||'#111111'):(c.colBg||'#FFFFFF');
  let a=c.colMode==='custom'?(c.col1||'#111111'):T?(T.grad&&T.grad[0]?T.grad[0][1]:T.done):'#111111', b=c.colMode==='custom'?(c.col2||c.col1||'#111111'):T?(T.grad2?T.grad2[T.grad2.length-1][1]:a):'#111111';
  const own=c.colMode==='custom';   // colores elegidos a mano: se respetan (y la pestaña avisa si hay poco contraste)
  if(inv){ a=own?a:'#FFFFFF'; b=own?b:(T?lightenTo(T.flash,bg,4.5):'#FFFFFF'); if(!own){ a=lightenTo(a,bg,4.5); b=lightenTo(b,bg,4.5); } }
  else if(!own){ a=darkenTo(a,bg,4.5); b=darkenTo(b,bg,4.5); }
  return {bg,a,b,ratio:Math.min(contrastRatio(a,bg),contrastRatio(b,bg)),inv}; }
const qrLink = c=>{ if(c.src&&c.src!=='custom'){ const n=((c._prof||{}).nets||[]).find(x=>x.type===c.src); if(n&&n.url) return n.url; } return c.link||'https://linktr.ee/ELChoky'; };
const qrEC = c=>c.ec==='M'?'M':(c.center&&c.center!=='none')?'H':'Q';
// dibuja el QR (n módulos + zona de silencio) en un cuadrado de lado S con esquina en (x,y). shown(r,c) → 0..1 (animación de construcción)
function drawQR(ctx,x,y,S,c,shown,cols){ const {n,m}=qrMatrix(qrLink(c),qrEC(c)), qz=4, cell=S/(n+qz*2), ox=x+qz*cell, oy=y+qz*cell;
  ctx.save(); rr(ctx,x,y,S,S,cell*1.5); ctx.fillStyle=cols.bg; ctx.fill();
  const g=ctx.createLinearGradient(ox,oy,ox+n*cell,oy+n*cell); g.addColorStop(0,cols.a); g.addColorStop(1,cols.b); ctx.fillStyle=g;
  const inEye=(r,c2)=>(r<7&&c2<7)||(r<7&&c2>=n-7)||(r>=n-7&&c2<7);
  const img=c.center&&c.center!=='none', isz=img?Math.round(n*(c.centerSize==='l'?0.3:c.centerSize==='s'?0.18:0.24)/2)*2+1:0, i0=(n-isz)/2;
  const inImg=(r,c2)=>img&&r>=i0-0.5&&r<i0+isz-0.5&&c2>=i0-0.5&&c2<i0+isz-0.5;
  const style=c.style||'rounded';
  for(let r=0;r<n;r++) for(let c2=0;c2<n;c2++){ if(!m[r][c2]||inEye(r,c2)||inImg(r,c2)) continue; const s=shown?shown(r,c2,n):1; if(s<=0) continue;
    const cx=ox+(c2+0.5)*cell, cy=oy+(r+0.5)*cell, z=cell*Math.min(1,s);
    if(style==='dots'){ ctx.beginPath(); ctx.arc(cx,cy,z*0.52,0,TAU); ctx.fill(); }
    else if(style==='rounded'){ rr(ctx,cx-z/2-0.3,cy-z/2-0.3,z+0.6,z+0.6,z*0.32); ctx.fill(); }
    else ctx.fillRect(cx-z/2-0.3,cy-z/2-0.3,z+0.6,z+0.6); }
  // ojos (siempre macizos para que se lea bien)
  const eyeA=shown?Math.min(1,shown(0,0,n)*3):1;
  [[0,0],[0,n-7],[n-7,0]].forEach(([r,c2])=>{ const ex=ox+c2*cell, ey=oy+r*cell, E=7*cell; ctx.save(); ctx.globalAlpha*=clamp(eyeA); ctx.translate(ex+E/2,ey+E/2); const zz=0.5+0.5*easeOutBack(clamp(eyeA)); ctx.scale(zz,zz); ctx.translate(-E/2,-E/2);
    const rad=c.eyes==='square'?0:c.eyes==='circle'?E*0.5:E*0.28, rad2=c.eyes==='square'?0:c.eyes==='circle'?E*0.25:E*0.14;
    ctx.beginPath(); ctx.roundRect(0,0,E,E,rad); ctx.roundRect(cell,cell,E-2*cell,E-2*cell,Math.max(0,rad-cell)); ctx.fill('evenodd');
    ctx.beginPath(); ctx.roundRect(2*cell,2*cell,3*cell,3*cell,rad2); ctx.fill(); ctx.restore(); });
  // imagen central con margen del color de fondo
  if(img){ const ix=ox+i0*cell, iy=oy+i0*cell, IS=isz*cell, pic=c.center==='mascot'?mascotImg:c.center==='photo'?(c._photo||null):imgOf(c.img_center);
    rr(ctx,ix,iy,IS,IS,IS*0.22); ctx.fillStyle=cols.bg; ctx.fill();
    ctx.save(); rr(ctx,ix+cell*0.6,iy+cell*0.6,IS-cell*1.2,IS-cell*1.2,IS*0.18); ctx.clip();
    if(pic&&c.center==='photo'&&c._photoShape){ ctx.restore(); ctx.save(); drawShaped(ctx,pic,ix+IS/2,iy+IS/2,IS-cell*1.2,Object.assign({},c._photoShape,{shadow:false})); }
    else if(pic&&c.center==='mascot'){ const s=Math.min((IS-cell*1.2)/pic.width,(IS-cell*1.2)/pic.height)*0.92; ctx.drawImage(pic,ix+IS/2-pic.width*s/2,iy+IS-cell*0.6-pic.height*s,pic.width*s,pic.height*s); }
    else if(pic){ const s=Math.max((IS-cell*1.2)/pic.width,(IS-cell*1.2)/pic.height); ctx.drawImage(pic,ix+IS/2-pic.width*s/2,iy+IS/2-pic.height*s/2,pic.width*s,pic.height*s); }
    else if(c.center==='mascot'){ ctx.translate(ix+IS/2,iy+IS*0.98); drawMascot(ctx,0,0,IS*0.95,0.5,'head'); }
    else { ctx.fillStyle=cols.a; ctx.font=`900 ${IS*0.45}px Inter, sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(String((c._prof||{}).name||'C')[0].toUpperCase(),ix+IS/2,iy+IS/2+IS*0.03); }
    ctx.restore(); }
  ctx.restore(); return {n,cell,ox,oy}; }
const qrTimes = c=>{ const D=Math.max(5,+c.dur||10); return {D, frame:0.45, b0:0.35, b1:1.35, scan:1.45, done:2.15}; };
ELEMENTS.qr = { label:'QR', tab:'qr', hint:'Código QR animado y escaneable. Primero se piensa en que se lea bien: oscuro sobre claro, con margen y con corrección de errores alta si lleva imagen.',
  defaults:{src:'linktree', link:'https://linktr.ee/ELChoky', title:'Todas mis redes', sub:'Escanéame con el celular', frame:true, style:'rounded', eyes:'rounded', colMode:'theme', col1:'#1A1033', col2:'#5A2DA0',
    invert:false, center:'mascot', centerSize:'m', ec:'auto', build:'wave', dur:10, pos:'c', glow:true, qrPx:480},
  fields:[{k:'src',t:'select',label:'Enlace',opts:[['linktree','Linktree (de Mi perfil)'],['discord','Discord (de Mi perfil)'],['yt','YouTube (de Mi perfil)'],['tw','Twitch (de Mi perfil)'],['kick','Kick (de Mi perfil)'],['tt','TikTok (de Mi perfil)'],['ig','Instagram (de Mi perfil)'],['custom','Otro enlace…']],rerender:true},
    {k:'link',t:'text',label:'Enlace propio',show:c=>c.src==='custom'},
    {k:'title',t:'text',label:'Título (ej.: "Únete al Discord")'},{k:'sub',t:'text',label:'Subtítulo'},{k:'frame',t:'check',label:'Marco con título (con los colores del tema)'},
    {k:'style',t:'select',label:'Módulos',opts:[['square','Cuadrados'],['rounded','Redondeados'],['dots','Puntos']]},{k:'eyes',t:'select',label:'Ojos',opts:[['rounded','Redondeados'],['square','Cuadrados'],['circle','Círculos']]},
    {k:'colMode',t:'select',label:'Colores del QR',opts:[['theme','Del tema (o negro sin tema)'],['custom','Elegir colores']],rerender:true},
    {k:'col1',t:'color',label:'Color 1',show:c=>c.colMode==='custom'},{k:'col2',t:'color',label:'Color 2 (degradado)',show:c=>c.colMode==='custom'},
    {k:'invert',t:'check',label:'Invertido (claro sobre oscuro) — algunos celulares no lo leen'},
    {k:'center',t:'select',label:'Imagen en el centro',opts:[['none','Ninguna'],['mascot','Mi mascota'],['photo','Mi foto'],['upload','Subir una imagen']],rerender:true},
    {k:'img_center',t:'image',label:'Imagen del centro',show:c=>c.center==='upload',maxPx:512},
    {k:'centerSize',t:'select',label:'Tamaño de la imagen',opts:[['s','Pequeña (más fácil de leer)'],['m','Mediana'],['l','Grande (máximo seguro)']],show:c=>c.center!=='none'},
    {k:'ec',t:'select',label:'Corrección de errores',opts:[['auto','Automática (H con imagen, Q sin imagen)'],['M','M (QR más pequeño, sin imagen)']],show:c=>c.center==='none'},
    {k:'build',t:'select',label:'Aparición de los módulos',opts:[['wave','Onda desde el centro'],['random','Al azar']]},{k:'glow',t:'check',label:'Brillo que late'},
    {k:'qrPx',t:'range',label:'Tamaño del QR (px de ancho en un lienzo 2560 × 1440)',min:240,max:1200,step:10,unit:' px'},
    {k:'dur',t:'range',label:'Tiempo en pantalla',min:5,max:30,step:1,unit:' s'}],
  sounds:[['in','Entrada','in','whoosh'],['scan','Escaneo','click','swoosh'],['done','Final','bell','chime']],
  dur:c=>qrTimes(c).D, cues(c){ const tm=qrTimes(c); return [['in',0.02],['scan',tm.scan],['done',tm.done]]; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const tm=qrTimes(c); if(t>=tm.D) return;
    const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H), k=u*(+c.scale||1), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`, cols=qrColors(c);
    const pad=c.frame?24*k:0, S=Math.max(120,(+c.qrPx||480)*0.75-(c.frame?48:0))*k, th=c.frame&&c.title?56*k:0, sh=c.frame&&c.sub?40*k:0, bw=S+pad*2, bh=S+pad*2+th+sh;
    const {x,y}=place(W,H,c,bw,bh,60), a=kitIn(t,tm.frame), o=kitOut(t,tm.D), op=clamp(t/0.2)*(1-o), sc=Math.max(0.01,a*(1-0.15*o));
    const G=kitG(x,y,bw,bh,k,t,[tm.done,null],c,op); ctx.save(); ctx.globalAlpha=op; if(T) themeBack(ctx,T,G);
    ctx.translate(x+bw/2,y+bh/2); ctx.scale(sc,sc); ctx.translate(-x-bw/2,-y-bh/2);
    if(c.frame){ kitPanel(ctx,c,G,T,P,28*k,{deco:false}); ctx.textAlign='center'; ctx.textBaseline='middle';
      if(c.title){ const tf=fitText(ctx,c.title,bw-40*k,34*k,800,F); ctx.font=`800 ${tf.size}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(tf.txt,x+bw/2,y+pad+th/2-4*k); }
      if(c.sub){ const sf=fitText(ctx,c.sub,bw-40*k,20*k,600,F); ctx.font=`600 ${sf.size}px ${F}`; ctx.fillStyle=P.mute; ctx.fillText(sf.txt,x+bw/2,y+bh-pad-sh/2+2*k); } }
    const qx=x+pad, qy=y+pad+th;
    if(c.glow!==false && t>tm.done){ const pulse=0.5+0.5*Math.sin((t-tm.done)*3); ctx.save(); ctx.shadowColor=rgba(P.acc,0.55*pulse+0.2); ctx.shadowBlur=(26+20*pulse)*k; rr(ctx,qx,qy,S,S,S*0.05); ctx.fillStyle=cols.bg; ctx.fill(); ctx.restore(); }
    const prog=clamp((t-tm.b0)/(tm.b1-tm.b0)), shown=prog>=1?null:(r,c2,n)=>{ const d=c.build==='random'?hr(r*131+c2,77):Math.hypot(r-n/2,c2-n/2)/(n*0.72); return clamp((prog*1.25-d*0.95)/0.25); };
    const info=drawQR(ctx,qx,qy,S,c,shown,cols);
    // línea de escaneo
    let sp=clamp((t-tm.scan)/0.7); if(sp>=1&&t>tm.done+1.5&&t<tm.D-1.2){ const q=((t-tm.done-1.5)%6)/0.9; if(q<1) sp=q; }
    if(sp>0&&sp<1){ const ly=qy+info.cell*4+sp*info.n*info.cell; ctx.save(); rr(ctx,qx,qy,S,S,info.cell*1.5); ctx.clip();
      const g=ctx.createLinearGradient(0,ly-30*k,0,ly+6*k); g.addColorStop(0,rgba(P.acc,0)); g.addColorStop(1,rgba(P.acc,0.55)); ctx.fillStyle=g; ctx.fillRect(qx,ly-30*k,S,36*k);
      ctx.fillStyle=rgba(P.acc,0.95); ctx.fillRect(qx,ly,S,3*k); ctx.restore(); }
    ctx.restore(); },
  idle(c){ const tm=qrTimes(c); return [tm.done+0.8, tm.D-0.5]; },
  usesPhoto:c=>c.center==='photo', still:c=>qrTimes(c).done+0.8, name:c=>`QR_${(String(c.title||'QR').replace(/\s+/g,'')||'QR').slice(0,24)}` };
// QR suelto en alta resolución (sin animación): para la exportación "PNG del QR" y para las pruebas de lectura
function qrStill(ctx,S,c,transparent){ const cols=Object.assign({},qrColors(c)); if(transparent) cols.bg='rgba(0,0,0,0)'; ctx.clearRect(0,0,S,S); if(!transparent){ ctx.fillStyle=cols.bg; ctx.fillRect(0,0,S,S); } drawQR(ctx,0,0,S,c,null,cols); }
// SVG del QR (vectorial, para imprimir o para Premiere a cualquier tamaño)
function qrSVG(c,imgURL){ const {n,m}=qrMatrix(qrLink(c),qrEC(c)), qz=4, N=n+qz*2, cols=qrColors(c), sq=c.style||'rounded', out=[];
  const inEye=(r,c2)=>(r<7&&c2<7)||(r<7&&c2>=n-7)||(r>=n-7&&c2<7), img=c.center&&c.center!=='none', isz=img?Math.round(n*(c.centerSize==='l'?0.3:c.centerSize==='s'?0.18:0.24)/2)*2+1:0, i0=(n-isz)/2;
  const inImg=(r,c2)=>img&&r>=i0-0.5&&r<i0+isz-0.5&&c2>=i0-0.5&&c2<i0+isz-0.5;
  for(let r=0;r<n;r++) for(let c2=0;c2<n;c2++){ if(!m[r][c2]||inEye(r,c2)||inImg(r,c2)) continue; const x=c2+qz, y=r+qz;
    out.push(sq==='dots'?`<circle cx="${x+0.5}" cy="${y+0.5}" r="0.52"/>`:sq==='rounded'?`<rect x="${x-0.02}" y="${y-0.02}" width="1.04" height="1.04" rx="0.32"/>`:`<rect x="${x-0.02}" y="${y-0.02}" width="1.04" height="1.04"/>`); }
  const rad=c.eyes==='square'?0:c.eyes==='circle'?3.5:1.96, rad2=c.eyes==='square'?0:c.eyes==='circle'?1.5:0.98;
  // rectángulo redondeado como trazo (el hueco del ojo va redondeado igual que el borde, como en el lienzo: así se lee bien)
  const rrp=(x,y,w,r)=>{ r=Math.max(0,Math.min(r,w/2)); return `M${x+r},${y}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}v${w-2*r}a${r},${r} 0 0 1 -${r},${r}h-${w-2*r}a${r},${r} 0 0 1 -${r},-${r}v-${w-2*r}a${r},${r} 0 0 1 ${r},-${r}z`; };
  [[0,0],[0,n-7],[n-7,0]].forEach(([r,c2])=>{ const x=c2+qz, y=r+qz; out.push(`<path fill-rule="evenodd" d="${rrp(x,y,7,rad)}${rrp(x+1,y+1,5,rad-1)}"/><rect x="${x+2}" y="${y+2}" width="3" height="3" rx="${rad2}"/>`); });
  const bg=esc(cols.bg);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="1024" height="1024" shape-rendering="geometricPrecision"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(cols.a)}"/><stop offset="1" stop-color="${esc(cols.b)}"/></linearGradient></defs>`+
    `<rect width="${N}" height="${N}" rx="1.5" fill="${bg}"/><g fill="url(#g)">${out.join('')}</g>`+(img?`<rect x="${qz+i0}" y="${qz+i0}" width="${isz}" height="${isz}" rx="${isz*0.22}" fill="${bg}"/>`+(imgURL?`<clipPath id="ci"><rect x="${qz+i0+0.6}" y="${qz+i0+0.6}" width="${isz-1.2}" height="${isz-1.2}" rx="${isz*0.18}"/></clipPath><image href="${esc(imgURL)}" x="${qz+i0+0.6}" y="${qz+i0+0.6}" width="${isz-1.2}" height="${isz-1.2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#ci)"/>`:''):'')+`</svg>`; }
