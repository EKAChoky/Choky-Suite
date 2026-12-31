
// ---------- PESTAÑA CONTADOR (port de "Contador animado" + Modo MrBeast) ----------
// Mismas opciones, nombres, valores por defecto y fórmulas que reference/contador-animado.html (layout, drawText, renderTo,
// parseTime, fmtTime, display, EASE, tickStep, bucket). Los sonidos son las mismas recetas (osciladores + ruido filtrado),
// pasadas a muestras para que suenen igual en la vista previa, el WAV, el MOV y OBS.
const CNT_FONTS = ['Bebas Neue','Anton','Oswald','Teko','Big Shoulders Display','Orbitron','Russo One','Audiowide','Rajdhani','Bungee','Black Ops One','Luckiest Guy','Bangers','Titan One','Lilita One','Archivo Black','Rubik Mono One','Righteous','Permanent Marker','Monoton','Press Start 2P','Silkscreen','VT323','Share Tech Mono','Roboto Mono','Montserrat','Poppins','Barlow Condensed','Impact','Arial Black'];
const CNT_TICKS = [['none','Ninguno'],['click','Clic'],['beep','Pitido'],['tictac','Tic-tac de reloj'],['wood','Bloque de madera'],['drop','Gota'],['bubble','Burbuja / pop'],['coin','Moneda'],['blip','Blip 8-bit'],['laser','Láser'],['type','Máquina de escribir'],['heart','Latido'],['custom','Mi archivo']];
const CNT_ENDS = [['none','Ninguno'],['boom','Boom (estilo meme)'],['airhorn','Air horn'],['bell','Campana'],['ring','Ding ding (ring de boxeo)'],['alarm','Alarma'],['horn','Bocina'],['whistle','Silbato de árbitro'],['tada','Ta-da / fanfarria'],['victory','Victoria 8-bit'],['powerup','Subir de nivel'],['fail','Trombón triste (fail)'],['explosion','Explosión'],['whoosh','Whoosh'],['tin','¡TIN! (final MrBeast)'],['custom','Mi archivo']];
// ---------- parseo y formato (idéntico a la referencia) ----------
function cntParseTime(s){ s=String(s).trim().toLowerCase().replace(',','.'); if(!s) return 0;
  if(s.includes(':')){ let t=0; for(const x of s.split(':')) t=t*60+(parseFloat(x)||0); return t; }
  const re=/(\d+(?:\.\d+)?)\s*(d|h|min|m|seg|s)?/g; let t=0,m,hit=false;
  while((m=re.exec(s))){ hit=true; const x=parseFloat(m[1]),u=m[2]||'s'; t+=x*(u==='d'?86400:u==='h'?3600:(u==='m'||u==='min')?60:1); }
  return hit?t:0; }
const cntParse=(c,s)=>c.tipo==='time'?cntParseTime(s):(parseFloat(String(s).replace(/\s/g,'').replace(',','.'))||0);
const cntValid=(c,s)=>{ s=String(s).trim(); if(!s) return false; if(c.tipo!=='time') return !isNaN(parseFloat(s.replace(/\s/g,'').replace(',','.'))); return s.includes(':')?/^[\d:.,\s]+$/.test(s):/^(\s*\d+(?:[.,]\d+)?\s*(d|h|min|m|seg|s)?\s*)+$/i.test(s); };
const p2=x=>String(x).padStart(2,'0');
function cntFmtTime(sec,f,down){ const neg=sec<-1e-9; sec=Math.abs(sec); let s,cc=0;
  if(f==='hmsc'||f==='msc'){ const tot=down?Math.ceil(sec*100-1e-6):Math.floor(sec*100+1e-6); s=Math.floor(tot/100); cc=tot%100; } else s=down?Math.ceil(sec-1e-6):Math.floor(sec+1e-6);
  const d=Math.floor(s/86400),h=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=s%60; let o;
  switch(f){ case 'hms':o=`${p2(h)}:${p2(m)}:${p2(ss)}`;break; case 'ms':o=`${p2(Math.floor(s/60))}:${p2(ss)}`;break; case 's':o=String(s);break;
    case 'msc':o=`${p2(Math.floor(s/60))}:${p2(ss)}.${p2(cc)}`;break; case 'hmsc':o=`${p2(h)}:${p2(m)}:${p2(ss)}.${p2(cc)}`;break;
    case 'dhms':o=`${d}d ${p2(h%24)}:${p2(m)}:${p2(ss)}`;break; case 'txt':o=h?`${h}h ${p2(m)}m ${p2(ss)}s`:m?`${m}m ${p2(ss)}s`:`${ss}s`;break; default:o=h?`${h}:${p2(m)}:${p2(ss)}`:`${p2(m)}:${p2(ss)}`; }
  return (neg?'-':'')+o; }
const cntDec=c=>Math.max(0,Math.min(4,Math.round(+c.dec||0)));
function cntDisplay(c,val,down){ let s; if(c.tipo==='time') s=cntFmtTime(val,c.formato,down);
  else { const d=cntDec(c); s=val.toLocaleString('es',{minimumFractionDigits:d,maximumFractionDigits:d}); if(c.sep==='none') s=s.replace(/\./g,''); else if(c.sep==='space') s=s.replace(/\./g,' '); if(c.tipo==='dist'&&c.unidad) s+=' '+c.unidad; }
  return (c.pre||'')+s+(c.suf||''); }
const CNT_EASE={lin:t=>t,out:t=>1-(1-t)**3,in:t=>t**3,inout:t=>t<.5?4*t**3:1-((-2*t+2)**3)/2,back:t=>{const c=1.70158,k=c+1;return 1+k*((t-1)**3)+c*((t-1)**2);},
  mrb:t=>t>=1?1:1-Math.pow(2,-11*t)*(1+0.0005*t)};       // Modo MrBeast: corre muchísimo al principio y se arrastra al final
const cntEase=c=>CNT_EASE[c.mrbeast?'mrb':c.ease]||CNT_EASE.lin;
// ---------- línea de tiempo (milisegundos, como la referencia) ----------
const cntFrom=c=>cntParse(c,c.desde), cntTo=c=>cntParse(c,c.hasta);
const cntDurMs=c=>(c.tipo==='time'&&c.real)?Math.abs(cntTo(c)-cntFrom(c))*1000:(+c.dur||0)*1000;
const cntEndMs=c=>(+c.delay||0)*1000+cntDurMs(c);
function cntTickStep(c){ const N=+c.tickEvery||0; if(N>0) return N; const isT=c.tipo==='time', min=isT?1:Math.pow(10,-cntDec(c));
  const D=cntDurMs(c)/1000; if(D<=0) return min; const target=Math.abs(cntTo(c)-cntFrom(c))/D/8; if(target<=min) return min;
  const k=Math.pow(10,Math.floor(Math.log10(target))); for(const m of [1,2,5,10]) if(m*k>=target-1e-12) return Math.max(min,+(m*k).toPrecision(6)); return min; }
const cntBucket=(val,down,N)=>down?Math.ceil(val/N-1e-9):Math.floor(val/N+1e-9);
// unidad mínima que se ve (para saber cuándo cambia el número en pantalla sin generar el texto)
const cntUnit=c=>c.tipo==='time'?((c.formato==='msc'||c.formato==='hmsc')?0.01:1):Math.pow(10,-cntDec(c));
// hora objetivo del modo "Hasta una hora" (solo en OBS / vista previa en vivo)
function cntClockLeft(c){ const m=/^(\d{1,2})[:.h](\d{2})$/.exec(String(c.clockAt||'').trim()); if(!m) return null; const now=new Date(), tg=new Date(now); tg.setHours(+m[1],+m[2],0,0);
  if(tg-now<-6*3600e3) tg.setDate(tg.getDate()+1); return (tg-now)/1000; }
function cntState(c,e,ended){ const a=cntFrom(c), b=cntTo(c), D=cntDurMs(c), local=e-(+c.delay||0)*1000;
  if(c.clock && c._live){ const left=cntClockLeft(c); if(left!==null){ const v=Math.max(0,left), en=left<=0; return {a:Math.max(v,1),b:0,t:en?1:0,val:v,down:true,str:en&&c.fin?c.fin:cntDisplay(c,v,true),warn:c.warnOn&&!en&&v<=(+c.warnSec||0)+1e-9,ended:en}; } }
  const t=ended?1:D<=0?0:Math.max(0,Math.min(1,local/D)), val=a+(b-a)*cntEase(c)(t), down=b<a;
  const str=(ended&&c.fin)?c.fin:cntDisplay(c,val,down), warn=c.warnOn&&e>0&&Math.abs(b-val)<=(+c.warnSec||0)+1e-9;
  return {a,b,t,val,down,str,warn,ended}; }
// cuándo cambió por última vez el número (para el "pop", el brillo que late y el salto del glitch): busca hacia atrás como mucho 0,2 s
function cntLastChange(c,e){ const u=cntUnit(c), key=ms=>{ const s=cntState(c,ms,false); return s.down?Math.ceil(s.val/u-1e-9):Math.floor(s.val/u+1e-9); };
  const k=key(e), lo=e-200; if(lo<0||key(lo)===k) return -1e9; let a=lo,b=e; for(let i=0;i<14;i++){ const m=(a+b)/2; if(key(m)===k) b=m; else a=m; } return b; }
// ---------- tics (mismas reglas: cada "Sonar cada" unidades, como mucho 1 cada 50 ms) ----------
const CNT_TICKS_CACHE={};
function cntTicks(c){ const key=JSON.stringify([c.tipo,c.desde,c.hasta,c.real,c.dur,c.delay,c.ease,c.mrbeast,c.tickEvery,c.dec,c.formato,c.warnOn,c.warnSec]); if(CNT_TICKS_CACHE[key]) return CNT_TICKS_CACHE[key];
  const endT=cntEndMs(c), TS=cntTickStep(c), step=1000/120, out=[]; let lb=null, lt=-1e9;
  for(let e=0;e<endT;e+=step){ const st=cntState(c,e,false), bk=cntBucket(st.val,st.down,TS); if(lb!==null&&bk!==lb&&e-lt>50){ out.push({t:e/1000,warn:st.warn,p:st.t,q:Math.abs(st.b-st.a)>1e-9?clamp((st.val-st.a)/(st.b-st.a)):1}); lt=e; } lb=bk; }
  const keys=Object.keys(CNT_TICKS_CACHE); if(keys.length>20) delete CNT_TICKS_CACHE[keys[0]]; return CNT_TICKS_CACHE[key]=out; }
// ---------- dibujo (port de layout / drawText / renderTo) ----------
const cntF=c=>`"${c.fuente||'Bebas Neue'}", Impact, sans-serif`;
function cntLayout(x,W,str,size,c,reserve){ const sp=()=>(+c.esp||0)/100*size;
  const measure=()=>{ x.font=`${c.peso||700} ${size}px ${cntF(c)}`; const dw=Math.max(...'0123456789'.split('').map(d=>x.measureText(d).width));
    const cells=[...str].map(ch=>{ const w=x.measureText(ch).width; return {c:ch,w,cw:c.mono&&/\d/.test(ch)?dw:w}; }); return {cells,total:cells.reduce((s,q)=>s+q.cw,0)+sp()*Math.max(0,cells.length-1)}; };
  let L=measure(); const maxW=W*.9-(reserve||0); if(L.total>maxW&&L.total>0){ size*=maxW/L.total; L=measure(); } return {...L,size,sp:sp()}; }
function cntDrawText(x,W,cx,cy,L,sc,col,k,F,c){ const {cells,total,size,sp}=L;
  x.save(); x.font=`${c.peso||700} ${size}px ${cntF(c)}`; x.translate(cx,cy); x.scale(sc,sc); x.transform(1,0,-Math.tan((+c.skew||0)*Math.PI/180),1,0,0);
  x.textBaseline='middle'; x.textAlign='left'; x.globalAlpha=F.alpha; const x0=-total/2;
  // v4.3: dígitos que ruedan (tragaperras / cuentakilómetros): F.roll = {next:[caracteres], g (0→1), dir}
  const R=F.roll&&F.roll.next&&F.roll.next.length===cells.length?F.roll:null;
  const one=(cx2,stroke,ch,dx,oy)=>{ stroke?cx2.strokeText(ch,dx,oy):cx2.fillText(ch,dx,oy); };
  const paintOn=(cx2,stroke,ox=0,oy=0)=>{ let px=x0; cells.forEach((q,i)=>{ const dx=px+(q.cw-q.w)/2+ox, nx=R?R.next[i]:null;
      if(R&&nx!==q.c&&R.g>0){ const sh=size*1.05*R.g*R.dir, w2=cx2.measureText(nx).width; cx2.save(); cx2.beginPath(); cx2.rect(px-size*0.2+ox,-size*0.62+oy,q.cw+size*0.4,size*1.24); cx2.clip();
        one(cx2,stroke,q.c,dx,oy-sh); one(cx2,stroke,nx,px+(q.cw-w2)/2+ox,oy-sh+size*1.05*R.dir); cx2.restore(); }
      else one(cx2,stroke,q.c,dx,oy); px+=q.cw+sp; }); };
  const paint=(stroke,ox=0,oy=0)=>paintOn(x,stroke,ox,oy);
  const noSh=()=>{ x.shadowColor='transparent'; x.shadowBlur=0; x.shadowOffsetX=x.shadowOffsetY=0; };
  const sh=()=>{ if(c.shOn){ x.shadowColor=rgba(c.shColor,(+c.shA||0)/100); x.shadowBlur=(+c.shBlur||0)*k; x.shadowOffsetX=(+c.shX||0)*k; x.shadowOffsetY=(+c.shY||0)*k; } else noSh(); };
  if(F.box&&c.boxOn){ const ph=size*.18,pw=size*.3,h=size*.78+ph*2,w=total+pw*2; sh(); x.fillStyle=rgba(c.boxColor,(+c.boxA||0)/100); x.beginPath();
    if(x.roundRect) x.roundRect(-w/2,-h/2,w,h,h*(+c.boxR||0)/100); else x.rect(-w/2,-h/2,w,h); x.fill(); noSh(); }
  let fill=col; if(c.gradOn&&!F.warn&&!F.flat){ const g=x.createLinearGradient(0,-size*.42,0,size*.42); g.addColorStop(0,F.c1||c.c1); g.addColorStop(1,c.c2); fill=g; }
  if(c.glOn){ const p=c.glPulse?1+1.2*F.decay:1; x.shadowColor=F.glow||c.glColor; x.shadowBlur=(+c.glBlur||0)*k*p; x.shadowOffsetX=x.shadowOffsetY=0; x.fillStyle=F.glow||c.glColor; paint(); paint(); noSh(); }
  const ex=c.exOn||c.pro3d; if(ex){ const D=Math.round(+c.exD||0), st=Math.max(1,k); x.fillStyle=c.exColor; if(c.stOn){ x.lineJoin='round'; x.lineWidth=(+c.stW||0)*2*k; x.strokeStyle=c.stColor; }
    for(let i=D;i>=1;i--){ if(i===D) sh(); if(c.pro3d) x.fillStyle=mix(c.exColor,'#000000',0.6*i/Math.max(1,D)); if(c.stOn) paint(true,i*st,i*st); paint(false,i*st,i*st); if(i===D) noSh(); } }
  // v4.3: desenfoque de movimiento (los dígitos van muy rápido): copias suaves arriba y abajo
  if(F.mblur>0.02){ const a0=x.globalAlpha; x.fillStyle=typeof col==='string'?col:c.c1; for(const o of [-0.5,-0.25,0.25,0.5]){ x.globalAlpha=a0*0.22*F.mblur; paint(false,0,o*size*0.32*F.mblur); } x.globalAlpha=a0; }
  const face=(c.pro3d||c.innerGlow)&&typeof OffscreenCanvas!=='undefined';
  if(c.rgbOn||F.glitch>0){ const a=((c.rgbOn?+c.rgbA||0:0)+F.glitch*14)*k*(1+((c.rgbJump&&c.rgbOn)?4*F.decay:0)); x.globalAlpha=F.alpha*.85; x.fillStyle='#ff1a3c'; paint(false,-a,0); x.fillStyle='#19e3ff'; paint(false,a,0); x.globalAlpha=F.alpha; }
  // cara del texto: normal, o en su propia capa con luz de arriba, bisel y brillo interior (v4.3, «3D pro» / «Brillo interior»)
  const faceFill=()=>{ if(!face){ x.fillStyle=fill; paint(); return; }
    const cw=x.canvas.width, ch=x.canvas.height, o=cntFaceOff(cw,ch), f=o.getContext('2d'); f.setTransform(1,0,0,1,0,0); f.clearRect(0,0,cw,ch); f.setTransform(x.getTransform());
    f.font=x.font; f.textBaseline='middle'; f.textAlign='left'; f.fillStyle=fill; paintOn(f,false);
    f.globalCompositeOperation='source-atop';
    if(c.pro3d){ const g=f.createLinearGradient(0,-size*0.45,0,size*0.45); g.addColorStop(0,'rgba(255,255,255,.42)'); g.addColorStop(0.45,'rgba(255,255,255,0)'); g.addColorStop(0.62,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.32)'); f.fillStyle=g; f.fillRect(x0-size,-size,total+2*size,2*size);
      f.lineJoin='round'; f.lineWidth=size*0.035; f.strokeStyle='rgba(255,255,255,.55)'; paintOn(f,true,-size*0.022,-size*0.03); f.strokeStyle='rgba(0,0,0,.35)'; paintOn(f,true,size*0.022,size*0.03); }
    if(c.innerGlow){ f.lineJoin='round'; f.lineWidth=size*0.09; f.strokeStyle=c.igColor||'#FFF3B0'; f.shadowColor=c.igColor||'#FFF3B0'; f.shadowBlur=size*0.18*(1+0.8*(F.decay||0)); paintOn(f,true); f.shadowColor='transparent'; f.shadowBlur=0; }
    f.globalCompositeOperation='source-over'; x.save(); (x.__devSet||x.setTransform.bind(x))(1,0,0,1,0,0); x.drawImage(o,0,0); x.restore(); };   /* v4.5.2: matriz REAL del lienzo (con «nada se corta» la cara salía desplazada respecto a la extrusión) */
  if(c.stOn){ if(!ex) sh(); x.lineJoin='round'; x.lineWidth=(+c.stW||0)*2*k; x.strokeStyle=c.stColor; paint(true); noSh(); faceFill(); }
  else { if(!ex&&!(c.rgbOn||F.glitch>0)) sh(); if(face){ x.fillStyle=fill; paint(); noSh(); } faceFill(); noSh(); }
  if(F.sweep>0&&F.sweep<1){ x.save(); x.globalCompositeOperation='source-atop'; const sx=x0-size+F.sweep*(total+2*size), g=x.createLinearGradient(sx-size*0.5,0,sx+size*0.5,0);
    g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,.85)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(x0-size,-size,total+2*size,2*size); x.restore(); }
  x.restore(); }
const CNT_FACE={};
function cntFaceOff(w,h){ const o=CNT_FACE.o; if(o&&o.width===w&&o.height===h) return o; return CNT_FACE.o=new OffscreenCanvas(w,h); }
// icono junto al número (genéricos dibujados en código, o tu PNG)
const CNT_ICONS={ ball(x,s,col){ x.fillStyle='#FFFFFF'; x.beginPath(); x.arc(0,0,s,0,TAU); x.fill(); x.fillStyle=col; x.beginPath(); for(let i=0;i<5;i++){ const a=-Math.PI/2+i*TAU/5; x.lineTo(Math.cos(a)*s*0.36,Math.sin(a)*s*0.36); } x.closePath(); x.fill();
    x.strokeStyle=col; x.lineWidth=s*0.08; for(let i=0;i<5;i++){ const a=-Math.PI/2+i*TAU/5; x.beginPath(); x.moveTo(Math.cos(a)*s*0.36,Math.sin(a)*s*0.36); x.lineTo(Math.cos(a)*s*0.95,Math.sin(a)*s*0.95); x.stroke(); } x.beginPath(); x.arc(0,0,s,0,TAU); x.stroke(); },
  target(x,s,col){ [1,0.68,0.36].forEach((r,i)=>{ x.fillStyle=i%2?'#FFFFFF':col; x.beginPath(); x.arc(0,0,s*r,0,TAU); x.fill(); }); },
  flag(x,s,col){ x.fillStyle='#DDDDDD'; x.fillRect(-s*0.55,-s,s*0.12,s*2); const q=s*0.27; for(let r=0;r<4;r++) for(let k2=0;k2<4;k2++){ x.fillStyle=(r+k2)%2?'#111111':'#FFFFFF'; x.fillRect(-s*0.43+k2*q,-s+r*q,q,q); } },
  trophy(x,s,col){ x.save(); x.scale(s/12,s/12); SHAPES.trophy(x,1,col); x.restore(); },
  clock(x,s,col,t){ x.fillStyle='#FFFFFF'; x.beginPath(); x.arc(0,0,s,0,TAU); x.fill(); x.strokeStyle=col; x.lineWidth=s*0.12; x.stroke(); x.lineCap='round';
    x.beginPath(); x.moveTo(0,0); x.lineTo(Math.cos(t*6-Math.PI/2)*s*0.7,Math.sin(t*6-Math.PI/2)*s*0.7); x.moveTo(0,0); x.lineTo(Math.cos(t*0.5-Math.PI/2)*s*0.45,Math.sin(t*0.5-Math.PI/2)*s*0.45); x.stroke(); } };
function cntIcon(x,c,cx,cy,s,col,t){ if(c.icon==='custom'){ const im=imgOf(c.img_icon); if(!im) return; const r=Math.min(2*s/im.width,2*s/im.height); x.drawImage(im,cx-im.width*r/2,cy-im.height*r/2,im.width*r,im.height*r); return; }
  const f=CNT_ICONS[c.icon]; if(!f) return; x.save(); x.translate(cx,cy); f(x,s,col,t); x.restore(); }
// Destello horizontal y dos ráfagas de estelas tras los dígitos.
function cntCelebration(x,c,T,cx,cy,rx,ry,seconds,k){
  const duration=Math.min(CNT_HOLD(c),+c.finishTime||1.6);
  if(seconds<0||seconds>=duration||rx<=0||ry<=0) return;
  const q=seconds/duration, power=clamp((+c.finishPower||75)/100,.1,1);
  const col=c.finishColor||T?.flash||'#FFD786';
  x.save();
  x.globalCompositeOperation='lighter';
  x.translate(cx,cy);
  x.save();
  x.scale(rx,ry*(.08+.25*q));
  const glow=x.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,'white'); glow.addColorStop(.24,col); glow.addColorStop(1,rgba(col,0));
  x.globalAlpha=power*(1-q)**4;
  x.fillStyle=glow;
  x.fillRect(-1,-1,2,2);
  x.restore();
  for(let i=0;i<64;i++){
    const delay=(i%2)*.14+hr(i,510)*.07;
    const p=clamp((q-delay)/(.54+.24*hr(i,511)));
    if(!p||p>=1) continue;
    const angle=hr(i,512)*TAU, reach=.5+.45*hr(i,513);
    const dx=Math.cos(angle)*reach*rx,dy=Math.sin(angle)*reach*ry;
    const radius=u=>1-(1-u)**3, head=radius(p), tail=radius(Math.max(0,p-.1));
    const fall=ry*.12*p*p;
    x.globalAlpha=power*Math.sin(Math.PI*p)**.7;
    x.strokeStyle=x.fillStyle=i%4?col:'#FFFFFF';
    x.lineWidth=Math.max(1,k*(1+hr(i,514)*3)*(1-p));
    x.beginPath();x.moveTo(dx*tail,dy*tail+fall);x.lineTo(dx*head,dy*head+fall);x.stroke();
    if(i%4===0) star4(x,dx*head,dy*head+fall,k*(4+10*hr(i,515))*(1-p));
  }
  x.restore();
}
function cntRender(x,W,H,c,S){ const k=Math.min(W,H)/1080*(+c.scale||1), T=themeFor(c,!(c.bg&&c.bg!=='alpha')), end=S.sinceEnd>=0?S.sinceEnd:-1;
  const base=Math.min(H,W*1.2)*(+c.tam||30)/100*(+c.scale||1), title=c.titulo; let cx=W/2, cy=H/2+(title?base*.22:0);
  // posición (centro = igual que la referencia)
  const iconRes=c.icon&&c.icon!=='none'?base*1.25:0, L0=cntLayout(x,W,S.str,base,c,iconRes), bw=L0.total+(c.icon&&c.icon!=='none'?L0.size*1.1:0), bh=base*(title?1.5:1.1)+(c.track?base*0.6:0)+(c.progT!=='none'?base*0.3:0);
  if(c.pos&&c.pos!=='c'){ const p=place(W,H,c,bw,bh,60); cx=p.x+bw/2; cy=p.y+bh/2+(title?base*.22:0); } else if(+c.offX||+c.offY){ const u=unitOf(W,H); cx+=(+c.offX||0)*u; cy+=(+c.offY||0)*u; }
  const fx=c.fx||{}, mrb=!!c.mrbeast, hitT=end>=0?end:-1;   // efectos al terminar
  // v4.3: zoom de cámara: se acerca poco a poco al final y da un golpe al terminar (todo lo demás se dibuja dentro)
  let camZ=1; if(c.camZoom){ camZ=1+0.07*Math.pow(clamp(S.t||0),4); if(hitT>=0) camZ=1.07+0.2*easeOutBack(clamp(hitT/220))*(1-0.6*clamp((hitT-500)/900)); }
  let sc=1+(+c.pop||0)/100*S.decay; if(hitT>=0&&(fx.punch||mrb)){ const q=hitT/1000; sc*=1+0.35*Math.exp(-q*7)*Math.cos(q*18)*(q<1.2?1:0); }
  if(S.ended&&c.fin&&mrb){ const q=clamp(hitT/260); sc*=lerp(2.2,1,easeOutBack(q)); }   // MrBeast: el texto final entra de golpe (escala grande → 1)
  // v4.4: nunca cortado: el zoom de cámara y el golpe se limitan (con suavidad) para que el pico quepa dentro del margen de seguridad
  const sm=Math.round(Math.min(W,H)*FIT_MARGIN)+(+c.shake||0)*k+(mrb?28*k:0), aw=Math.max(1,W/2-sm-Math.abs(cx-W/2)), ah=Math.max(1,H/2-sm-Math.abs(cy-H/2));
  const icW=c.icon&&c.icon!=='none'?L0.size*1.15:0, padT=1.06+(c.glOn?0.04:0), shO=c.shOn?Math.hypot(+c.shX||0,+c.shY||0)*k+(+c.shBlur||0)*k:0, exO=c.exOn?(+c.exD||0)*k:0;
  const trW=c.track?Math.min(W*.8,Math.max(L0.total*1.2,L0.size*4))/2:0, prW=c.progT==='bar'?Math.min(W*.8,Math.max(L0.total,L0.size*3))/2:c.progT&&c.progT!=='none'?Math.max(L0.total/2,L0.size*.55)+L0.size*.35:0;
  const zCam=Math.min(aw/Math.max(1,trW,prW,bw/2*1.04+shO), ah/Math.max(1,bh/2*1.08+shO)), zTxt=Math.min(aw/Math.max(1,(L0.total/2+icW)*padT+shO+exO), ah/Math.max(1,(title?L0.size*0.62:L0.size*0.6)*padT+shO+exO));
  const cap=(z,zm)=>{ zm=Math.max(zm,1); const kn=1+(zm-1)*0.6; return z<=kn?z:kn+(zm-kn)*Math.tanh((z-kn)/Math.max(1e-6,zm-kn)); };
  camZ=cap(camZ,Math.max(zCam,1.12)); if(sc>1||camZ>1) sc=cap(camZ*sc,zTxt)/camZ;   // siempre queda algo de golpe en la cámara: si no cabe, el elemento entero se encoge un poco (fitPlan)
  // distancia libre desde el centro hasta el margen (destello y ondas no pasan de ahí; confeti y chispas se desvanecen antes del borde)
  const rFree=Math.max(20,Math.min(cx-sm,W-sm-cx,cy-sm,H-sm-cy)), edgeA=(px,py,pad)=>{ const X=cx+(px-cx)*camZ, Y=cy+(py-cy)*camZ, d=Math.min(X-sm,W-sm-X,Y-sm,H-sm-Y)-pad*camZ; return clamp(d/(Math.min(W,H)*0.05)); };
  x.save(); if(camZ!==1){ x.translate(cx,cy); x.scale(camZ,camZ); x.translate(-cx,-cy); }
  let shakeA=+c.shake||0; if(mrb&&hitT>=0) shakeA=Math.max(shakeA,28);
  if(end>=0&&shakeA>0){ const dec=Math.max(0,1-end/600),a=shakeA*k*dec; cx+=Math.sin(end*.09)*a; cy+=Math.cos(end*.13)*a*.6; }
  const warnCol=c.warnColor||'#ff3b2f', endCol=(fx.color&&hitT>=0)?(c.endColor||(T?T.flash:'#FFD23F')):null;
  const col=S.warn?warnCol:(endCol||c.c1), alpha=(S.warn&&c.blink&&end<0)?((S.e%600)<300?1:.25):1;
  // tema: brillo y partículas detrás
  if(T){ const G=kitG(cx-L0.total/2,cy-L0.size/2,L0.total,L0.size,k,(S.e||0)/1000,[hitT>=0?((S.e-hitT)/1000):999,null],c,1); if(hitT>=0||T.back) { x.save(); themeBack(x,T,G); x.restore(); } }
  if(c.finishBurst&&hitT>=0) cntCelebration(x,c,T,cx,cy,aw/camZ,ah*.87/camZ,hitT/1000,k);
  const L=L0;
  // icono
  if(c.icon&&c.icon!=='none'){ cx+=(c.iconSide==='r'?-1:1)*L.size*0.55; }
  if(c.icon&&c.icon!=='none'){ const s=L.size*0.42, ix=c.iconSide==='r'?cx+L.total/2+L.size*0.62:cx-L.total/2-L.size*0.62; cntIcon(x,c,ix,cy,s,T?T.flash:(c.iconColor||'#e8402a'),(S.e||0)/1000); }
  if(title){ const TL=cntLayout(x,W,title,base*.3,c); cntDrawText(x,W,cx,cy-base*.82,TL,1,c.c1,k,{alpha:1,decay:0,box:false,warn:false,glitch:0,sweep:0},c); }
  const glitch=fx.glitch&&hitT>=0?Math.max(0,1-hitT/500)*(hr(Math.floor(hitT/40),7)>0.3?1:0.2):0;
  let sweep=fx.sweep&&hitT>=0?clamp(hitT/700):0;
  if(c.finishBurst&&hitT>=0) sweep=clamp(hitT/Math.max(1,Math.min(850,CNT_HOLD(c)*750)));
  if(!sweep&&c.sweepIdle){ const ph=((S.e||0)/1000%2.6)/0.95; if(ph<1) sweep=ph; }     // v4.3: brillo que recorre los dígitos cada 2,6 s
  const roll=c.roll&&!S.ended&&S.roll?S.roll:null, mblur=c.mblur?(S.rate||0):0;
  cntDrawText(x,W,cx,cy,L,sc,col,k,{alpha,decay:S.decay,box:true,warn:S.warn,glitch,sweep,glow:T&&c.glOn?T.flash:null,c1:endCol||null,flat:!!endCol,roll,mblur},c);
  // progreso
  const pt=c.progT; if(pt&&pt!=='none'){ const fr=S.down?1-S.t:S.t,lw=L.size*.07; x.save(); x.globalAlpha=alpha;
    if(c.shOn){ x.shadowColor=rgba(c.shColor,(+c.shA||0)/100); x.shadowBlur=(+c.shBlur||0)*k; x.shadowOffsetX=(+c.shX||0)*k; x.shadowOffsetY=(+c.shY||0)*k; }
    if(pt==='bar'){ const bw2=Math.min(W*.8,Math.max(L.total,L.size*3)),by=cy+L.size*.66; x.fillStyle=rgba(c.c1,.25); x.fillRect(cx-bw2/2,by,bw2,lw); x.shadowColor='transparent'; x.fillStyle=col; x.fillRect(cx-bw2/2,by,bw2*fr,lw); }
    else { const r=Math.max(L.total/2,L.size*.55)+L.size*.3; x.lineWidth=lw; x.lineCap='round'; x.strokeStyle=rgba(c.c1,.25); x.beginPath(); x.arc(cx,cy,r,0,Math.PI*2); x.stroke(); x.shadowColor='transparent'; x.strokeStyle=col; x.beginPath(); x.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*fr); if(fr>0) x.stroke(); }
    x.restore(); }
  // pista de distancia: línea con un marcador que va del principio al final
  if(c.track){ const tw=Math.min(W*.8,Math.max(L.total*1.2,L.size*4)), ty=cy+L.size*(pt==='bar'?0.95:0.75), x0=cx-tw/2, fr=Math.abs(S.b-S.a)>1e-9?clamp((S.val-S.a)/(S.b-S.a)):S.t, mk=x0+tw*fr; x.save(); x.globalAlpha=alpha;
    x.lineCap='round'; x.lineWidth=L.size*0.05; x.strokeStyle=rgba(c.c1,0.3); x.beginPath(); x.moveTo(x0,ty); x.lineTo(x0+tw,ty); x.stroke(); x.strokeStyle=col; x.beginPath(); x.moveTo(x0,ty); x.lineTo(mk,ty); x.stroke();
    for(let i=0;i<=10;i++){ const tx=x0+tw*i/10; x.lineWidth=L.size*0.018; x.strokeStyle=rgba(c.c1,0.5); x.beginPath(); x.moveTo(tx,ty-L.size*0.06*(i%5?1:2)); x.lineTo(tx,ty+L.size*0.06*(i%5?1:2)); x.stroke(); }
    const ms=L.size*0.17; if(c.icon&&c.icon!=='none') cntIcon(x,c,mk,ty-ms*1.2,ms,T?T.flash:(c.iconColor||'#e8402a'),(S.e||0)/1000); else { x.fillStyle=col; x.beginPath(); x.arc(mk,ty,ms*0.6,0,TAU); x.fill(); }
    x.font=`600 ${L.size*0.14}px ${cntF(c)}`; x.fillStyle=rgba(c.c1,0.8); x.textBaseline='top'; x.textAlign='left'; x.fillText(cntDisplay(c,S.a,S.down),x0,ty+L.size*0.12); x.textAlign='right'; x.fillText(cntDisplay(c,S.b,S.down),x0+tw,ty+L.size*0.12); x.restore(); }
  // final: destello, confeti, chispas
  if(hitT>=0){ const q=hitT/1000;
    if(fx.flash||mrb){ const a=Math.max(0,1-q/0.35); if(a>0){ x.save(); x.globalCompositeOperation='lighter'; const g=x.createRadialGradient(cx,cy,0,cx,cy,rFree/camZ); g.addColorStop(0,rgba(T?T.flash:'#FFFFFF',0.85*a)); g.addColorStop(1,rgba(T?T.flash:'#FFFFFF',0)); x.fillStyle=g; x.fillRect(0,0,W,H); x.restore(); } }
    const confCols=T?(((T.particles||[])[0]||{}).colors||[T.flash]):['#FFD23F','#FF4F7B','#40C4FF','#69F0AE','#FFFFFF','#B388FF'];
    if(fx.confetti||(mrb&&c.mrbConfetti!==false)){ for(let i=0;i<70;i++){ const life=2.2, a2=q/life; if(a2>=1) break; const ang=-Math.PI/2+(hr(i,401)-0.5)*2.6, v=(0.5+hr(i,402))*H*0.75;
        const px=cx+Math.cos(ang)*v*a2*1.2, py=cy+Math.sin(ang)*v*a2+a2*a2*H*0.9; const ea=edgeA(px,py,22*k); if(ea<=0) continue; x.save(); x.globalAlpha=(1-a2*a2)*ea; x.translate(px,py); x.rotate(q*(4+hr(i,403)*6));
        SHAPES.confetti(x,k*1.6,confCols[i%confCols.length],{age:q,u:j=>hr(i,j+410)}); x.restore(); } }
    if(fx.sparks||mrb){ for(let i=0;i<28;i++){ const a2=q/0.9; if(a2>=1) break; const ang=hr(i,420)*TAU, d=(1-(1-a2)**3)*L.size*(0.8+hr(i,421)*1.4);
        const spx=cx+Math.cos(ang)*d, spy=cy+Math.sin(ang)*d*0.7, ea=edgeA(spx,spy,26*k); if(ea<=0) continue; x.save(); x.globalAlpha=(1-a2)*ea; x.fillStyle=i%3?(T?T.flash:'#FFE082'):'#FFFFFF'; star4(x,spx,spy,(10+hr(i,422)*14)*k*(1-a2*0.5)); x.restore(); } }
    // v4.3: onda de choque (dos anillos que se expanden desde el número)
    if(fx.wave){ [0,0.12].forEach((dl,j)=>{ const a2=(q-dl)/0.75; if(a2<=0||a2>=1) return; const lw0=Math.max(2,L.size*0.16*(1-a2)), gr=1-Math.pow(1-a2,3), rx=gr*Math.max(1,Math.min(cx-sm,W-sm-cx)/camZ-lw0), ry=gr*Math.max(1,Math.min(cy-sm,H-sm-cy)/camZ-lw0);
      x.save(); x.globalCompositeOperation='lighter'; x.globalAlpha=(1-a2)*(j?0.55:0.9); x.lineWidth=lw0; x.strokeStyle=T?T.flash:(c.endColor||'#FFFFFF');
      x.beginPath(); x.ellipse(cx,cy,rx,ry,0,0,TAU); x.stroke(); x.restore(); }); } }
  x.restore(); }
// ---------- elemento ----------
const CNT_HOLD = c=>Math.max(0,+c.hold||0);
function cntPlan(c){ const endT=cntEndMs(c), loopMs=c.loop?1200:0; return {endT, total:endT+CNT_HOLD(c)*1000, cycle:endT+loopMs}; }
function cntAt(c,tSec){ // segundo del video → estado del contador (con "Repetir" en OBS siempre visible)
  let e=tSec*1000; const pl=cntPlan(c); if(c._persist&&c.loop&&pl.cycle>0) e=e%(Math.max(pl.endT+CNT_HOLD(c)*1000,pl.cycle));
  const ended=e>=pl.endT&&!(c.clock&&c._live), st=cntState(c,e,ended); return {...st, e, sinceEnd:ended?e-pl.endT:(st.ended?0:-1)}; }
ELEMENTS.contador = { label:'Contador', tab:'contador', persistable:true, noLayout:['font','card'],
  hint:'Cuenta atrás o hacia adelante de tiempo, distancia o cualquier número. Las mismas opciones que tu "Contador animado", más el Modo MrBeast.',
  obsHint:'"Hasta una hora" cuenta hasta la hora real del PC (por ejemplo, Empezamos a las 20:00). Marca "Siempre visible" para que se quede en pantalla.',
  dur(c){ if(c._persist&&(c.loop||(c.clock&&c._live))) return Infinity; return Math.max(0.1,cntPlan(c).total/1000); },
  cues(c){ if(c.clock&&c._live) return []; const ev=[], mrb=!!c.mrbeast, endT=cntEndMs(c);
    cntTicks(c).forEach((tk,i)=>{ const e=tk.warn&&c.tickW!=='same'?'tickW':'tick', name=c[e==='tickW'?'tickW':'tick']; if(name==='none') return;
      const rate=mrb?1+0.4*Math.pow(clamp(tk.q),6):1; /* el tono sube al acercarse al final */ ev.push([name==='tictac'&&i%2?e+'2':e,tk.t,rate]); });
    if(c.endS!=='none') ev.push(['end',endT/1000]); return ev; },
  sounds:[['tick','Tic','click','cnt_click'],['tick2','Tic (alterno)','click','cnt_click'],['tickW','Tic en aviso','click','cnt_beep'],['tickW2','Tic en aviso (alterno)','click','cnt_beep'],['end','Al terminar','bell','cnt_boom']],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>D+1e-6) return; const S=cntAt(c,t), lc=cntLastChange(c,S.e);
    const ex2={decay:S.ended?0:Math.max(0,1-(S.e-lc)/180)};
    if((c.mblur||c.roll)&&!S.ended&&!(c.clock&&c._live)){ const u=cntUnit(c), v=S.val/u;
      if(c.mblur){ const S2=cntState(c,S.e-40,false); ex2.rate=clamp((Math.abs(S.val-S2.val)/u/0.04-6)/60); }
      if(c.roll){ const nf=S.down?Math.ceil(v-1e-9):Math.floor(v+1e-9), sg=S.down?-1:1, D_=x=>cntDisplay(c,x*u,S.down), nr=Math.round(v);   // v4.4: también si el número se redondea (cambia a mitad de unidad)
        const useR=D_(nf+0.75*sg)===D_(nf+sg)&&D_(nf+0.25*sg)===D_(nf);
        const n=useR?nr:nf, f=useR?(S.down?(n+0.5)-v:v-(n-0.5)):(S.down?n-v:v-n), nxt=cntDisplay(c,(S.down?n-1:n+1)*u,S.down);
        ex2.roll={next:[...nxt], g:easeIO(clamp((f-0.62)/0.38)), dir:S.down?-1:1}; } }
    cntRender(ctx,W,H,c,Object.assign(S,ex2)); },
  still(c){ return Math.min(cntPlan(c).total/1000, cntEndMs(c)/1000+0.9); },
  peakT(c){ const e=cntEndMs(c)/1000, o=[e,e+0.004,e+0.0083,e+0.0167]; for(let d=-0.3;d<=2.2;d+=0.035) o.push(e+d); return o; },
  // sonidos elegidos en el formulario (listas de la referencia) → eventos de sonido del motor
  resolve(c){ const S=n=>n==='custom'?'file':n==='none'?'none':'cnt_'+n, v=(+c.vol||0)/100;
    c.s_tick=S(c.tick); c.s_tick2=c.tick==='tictac'?'cnt_tictac2':c.s_tick; const w=c.tickW==='same'?c.tick:c.tickW; c.s_tickW=S(w); c.s_tickW2=w==='tictac'?'cnt_tictac2':c.s_tickW;
    c.s_end=S(c.endS); ['tick','tick2','tickW','tickW2','end'].forEach(e=>{ c['v_'+e]=v; }); c.f_tick2=c.f_tick; c.f_tickW=c.f_tickW||c.f_tick; c.f_tickW2=c.f_tickW; },
  name:c=>`Contador_${String(c.desde).replace(/[^a-z0-9]+/gi,'')}_${String(c.hasta).replace(/[^a-z0-9]+/gi,'')}` };
// valores por defecto = los de reference/contador-animado.html (+ las opciones nuevas apagadas)
ELEMENTS.contador.defaults = { tipo:'time', desde:'00:10', hasta:'0', formato:'auto', unidad:'km', dec:1, sep:'dot', pre:'', suf:'', titulo:'EMPIEZA EN', fin:'',
  real:true, dur:5, ease:'lin', delay:0, loop:false, pop:6, blink:false, shake:0,
  fuente:'Bebas Neue', peso:700, tam:30, esp:4, skew:0, mono:true, c1:'#ffffff', gradOn:false, c2:'#ffb199', warnOn:true, warnColor:'#ff3b2f', warnSec:3,
  shOn:true, shColor:'#000000', shA:70, shBlur:18, shX:8, shY:10, stOn:false, stColor:'#000000', stW:8, glOn:false, glColor:'#e8402a', glBlur:40, glPulse:false,
  exOn:false, exColor:'#7a1408', exD:14, rgbOn:false, rgbA:6, rgbJump:true, boxOn:false, boxColor:'#000000', boxA:60, boxR:20, progT:'none',
  tick:'click', tickW:'beep', tickEvery:0, endS:'boom', vol:60, hold:2,
  pro3d:false, innerGlow:false, igColor:'#FFF3B0', sweepIdle:false, mblur:false, roll:false, camZoom:false, fx_wave:false,
  finishBurst:false, finishTime:1.6, finishPower:75, finishColor:'', mrbeast:false, mrbConfetti:true, fx_glitch:false, fx_flash:false, fx_sweep:false, fx_confetti:false, fx_sparks:false, fx_punch:false, fx_color:false, endColor:'#FFD23F',
  icon:'none', iconSide:'l', iconColor:'#e8402a', img_icon:'', track:false, clock:false, clockAt:'20:00', pos:'c', tema:'none' };
{ const r0=ELEMENTS.contador.resolve; ELEMENTS.contador.resolve=c=>{ r0(c); c.fx={glitch:c.fx_glitch,flash:c.fx_flash,sweep:c.fx_sweep,confetti:c.fx_confetti,sparks:c.fx_sparks,punch:c.fx_punch,color:c.fx_color,wave:c.fx_wave}; }; }
