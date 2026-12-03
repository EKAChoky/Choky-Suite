
// ---------- v4.1: NUNCA CORTADO + BUCLE EN REPOSO (para todos los elementos menos el Contador) ----------
// 1) elBBox: caja real de un elemento (brillos, sombras, partículas y efectos incluidos), dibujándolo en varios momentos a baja
//    resolución sobre un área el doble de grande que el lienzo. 2) Si la caja se sale del lienzo (con margen), el elemento entero se
//    encoge/desplaza para que quepa: nunca se recorta. 3) Si el elemento está quieto mucho rato (intro corta y tiempo en pantalla
//    largo), entra un bucle suave: respiración, un brillo que cruza cada pocos segundos y partículas del tema flotando.
// Dibuja con la matriz Mx por debajo de todo lo que haga el elemento (setTransform del elemento = Mx × su matriz).
function withMatrix(ctx,Mx,fn){ const own=Object.prototype.hasOwnProperty.call(ctx,'setTransform'), st0=ctx.setTransform, rt0=ctx.resetTransform, dv0=ctx.__devSet;
  const devSet=dv0||ctx.setTransform.bind(ctx);
  ctx.__devSet=devSet;
  ctx.setTransform=function(a,b,c2,d,e,f){ const m=(a&&typeof a==='object')?DOMMatrix.fromMatrix(a):new DOMMatrix([a,b,c2,d,e,f]); return devSet(Mx.multiply(m)); };
  ctx.resetTransform=function(){ return devSet(Mx); };
  try{ devSet(Mx); fn(); }
  finally{ if(own){ ctx.setTransform=st0; ctx.resetTransform=rt0; } else { delete ctx.setTransform; delete ctx.resetTransform; } if(dv0) ctx.__devSet=dv0; else delete ctx.__devSet; devSet(1,0,0,1,0,0); } }
// v4.4 (M0): NADA SE CORTA NUNCA. La caja se mide en TODA la animación (picos de zoom/golpe, rebotes, temblor, brillo, sombra,
// partículas, giros): muchos instantes repartidos + los momentos de cada sonido (golpes, clics) + el final. Si algo se saldría del
// margen de seguridad (FIT_MARGIN, 5 % del lado corto, Ajustes), el elemento entero se encoge/desplaza para caber: nunca se recorta.
// Elementos que entran/salen desde fuera (bboxT = instantes en reposo): su tamaño sale del reposo y, en la entrada/salida, se
// quedan dentro del margen y aparecen/desaparecen con un fundido (fitPlan.tr).
let FIT_MARGIN = 0.05;
const NOFIT = {};
const fitKey = (c,W,H)=>W+'x'+H+'m'+FIT_MARGIN+JSON.stringify(c,(k,v)=>(k==='_photo'||k==='_now'||k==='_cue'||(typeof Image!=='undefined'&&v instanceof Image))?undefined:v);
const _bb = {}; let _bbN = 0;
// instantes que se miden: repartidos (12/s, hasta 30 s), el final (3 s), los picos que diga el elemento y alrededor de cada sonido
function fitTimes(c,el,D,dense){ const Dc=Math.min(D,30), n=Math.max(24,Math.min(dense?170:96,Math.round(Dc*(dense?24:12)))), ts=[0];
  for(let i=0;i<n;i++) ts.push(0.02+(Dc-0.06)*i/(n-1));
  if(D>Dc) for(let t=Math.max(Dc,D-3);t<D;t+=0.06) ts.push(t);
  try{ if(el.peakT) ts.push(...el.peakT(c)); }catch(e){}
  let cq=[]; try{ cq=[...new Set((el.cues(c)||[]).map(e=>+e[1]).filter(isFinite))].sort((a,b)=>a-b); }catch(e){}
  if(cq.length>10) cq=cq.slice(0,4).concat(cq.slice(-6));
  for(const q of cq) for(const o of [0.03,0.08,0.15,0.25,0.4,0.6,0.85,1.2]) ts.push(q+o);
  return [...new Set(ts.filter(t=>t>=0&&t<D).map(t=>Math.round(t*1000)/1000))].sort((a,b)=>a-b); }
const bbUni=(a,b)=>!b?a:!a?Object.assign({},b):{x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)};
// plan de encaje (en caché): s/dx/dy = encoger+mover fijo; b = caja medida; tr = [t,sx,sy,alfa] para entradas/salidas desde fuera
function fitPlan(c,W,H){ const key=fitKey(c,W,H); if(_bb[key]!==undefined) return _bb[key];
  const el=elOf(c); let D=el.dur(c); if(!isFinite(D)) D=Math.max(6,+c.loopLen||12);
  const q=Math.max(2,Math.ceil(Math.max(W,H)/420)), BW=Math.ceil(2*W/q), BH=Math.ceil(2*H/q), cv=new OffscreenCanvas(BW,BH), x=cv.getContext('2d',{willReadFrequently:true});
  const base=new DOMMatrix([1/q,0,0,1/q,W/(2*q),H/(2*q)]), c2=Object.assign({},c,{bg:'alpha',_bbm:true});
  // v4.5 (QA): las sombras/brillos (shadowBlur, shadowOffset) y filter:blur() NO se escalan con la matriz: en este lienzo de medida
  // (1/q) salían q veces más grandes, y a 4K el elemento se encogía sin necesidad (el Saludo al 93 %). Aquí se dividen entre q.
  const xp=Object.getPrototypeOf(x);
  for(const k of ['shadowBlur','shadowOffsetX','shadowOffsetY']){ const d=Object.getOwnPropertyDescriptor(xp,k); if(d&&d.set) Object.defineProperty(x,k,{configurable:true,get(){ return d.get.call(this)*q; },set(v){ d.set.call(this,(+v||0)/q); }}); }
  { const d=Object.getOwnPropertyDescriptor(xp,'filter'); if(d&&d.set) Object.defineProperty(x,'filter',{configurable:true,get(){ return d.get.call(this); },set(v){ d.set.call(this,String(v).replace(/blur\(([\d.]+)px\)/g,(m,n)=>`blur(${(+n/q).toFixed(3)}px)`)); }}); }
  const box=(t,cc)=>{ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,BW,BH); try{ withMatrix(x,base,()=>el.draw(x,W,H,t,cc||c2,true)); }catch(e){ return null; }
    const d=new Uint32Array(x.getImageData(0,0,BW,BH).data.buffer); let x0=1e9,y0=1e9,x1=-1,y1=-1;
    for(let yy=0;yy<BH;yy++){ const r=yy*BW; let a=-1; for(let xx=0;xx<BW;xx++) if(d[r+xx]>0x03FFFFFF){ a=xx; break; } if(a<0) continue;
      let b=a; for(let xx=BW-1;xx>a;xx--) if(d[r+xx]>0x03FFFFFF){ b=xx; break; } if(a<x0)x0=a; if(b>x1)x1=b; if(yy<y0)y0=yy; y1=yy; }
    return x1<0?null:{x0:(x0-1)*q-W/2, y0:(y0-1)*q-H/2, x1:(x1+2)*q-W/2, y1:(y1+2)*q-H/2}; };
  const rest=el.bboxT?el.bboxT(c).filter(t=>t>=0&&t<D):[], samples=fitTimes(c,el,D,rest.length>0).map(t=>[t,box(t)]);
  let U=null; if(rest.length) for(const t of rest) U=bbUni(U,box(t)); if(!U) for(const [,b] of samples) U=bbUni(U,b);
  if(++_bbN>150){ for(const k in _bb) delete _bb[k]; _bbN=0; }
  if(!U) return _bb[key]=null;
  if(animOn(c)){ const [ps,pd]=animPad(c), w=U.x1-U.x0, h=U.y1-U.y0, gx=w*(ps-1)/2+pd*Math.max(w,h), gy=h*(ps-1)/2+pd*Math.max(w,h); U={x0:U.x0-gx,y0:U.y0-gy,x1:U.x1+gx,y1:U.y1+gy}; }
  const m=Math.round(Math.min(W,H)*FIT_MARGIN), bw=U.x1-U.x0, bh=U.y1-U.y0; let s=1, dx=0, dy=0;
  if(!(U.x0>=m&&U.y0>=m&&U.x1<=W-m&&U.y1<=H-m)){ s=Math.min(1,(W-2*m)/bw,(H-2*m)/bh); const cx=(U.x0+U.x1)/2, cy=(U.y0+U.y1)/2;
    let nx0=cx-bw*s/2, ny0=cy-bh*s/2; nx0=clamp(nx0,m,W-m-bw*s); ny0=clamp(ny0,m,H-m-bh*s); dx=nx0+bw*s/2-cx*s; dy=ny0+bh*s/2-cy*s; }
  // entrada/salida que se saldría: [t, sx, sy, alfa, k, cx, cy] = encoger k (si no cabe) alrededor de (cx,cy), mover (sx,sy) y fundido
  const inside=(t,b)=>{ const X0=b.x0*s+dx, Y0=b.y0*s+dy, X1=b.x1*s+dx, Y1=b.y1*s+dy, cx=(X0+X1)/2, cy=(Y0+Y1)/2, k=Math.min(1,(W-2*m)/Math.max(1,X1-X0),(H-2*m)/Math.max(1,Y1-Y0));
    const x0=cx+(X0-cx)*k, x1=cx+(X1-cx)*k, y0=cy+(Y0-cy)*k, y1=cy+(Y1-cy)*k, sx=x0<m?m-x0:x1>W-m?W-m-x1:0, sy=y0<m?m-y0:y1>H-m?H-m-y1:0;
    const size=Math.max(X1-X0,Y1-Y0,1), a=clamp(1-(Math.hypot(sx,sy)+(1-k)*size*0.5)/(0.35*size));
    return {r:[t,sx,sy,a,k,cx,cy], box:{x0:x0+sx,y0:y0+sy,x1:x1+sx,y1:y1+sy}}; };
  let tr=null, A=null;
  for(const [t,b] of samples){ if(!b) continue; if(!rest.length){ A=bbUni(A,{x0:b.x0*s+dx,y0:b.y0*s+dy,x1:b.x1*s+dx,y1:b.y1*s+dy}); continue; }
    const o=inside(t,b); A=bbUni(A,o.box); if(o.r[1]||o.r[2]||o.r[4]<1){ if(!tr) tr=samples.map(([tt])=>[tt,0,0,1,1,0,0]); const r=tr.find(r=>r[0]===t); for(let i=1;i<7;i++) r[i]=o.r[i]; } }
  if(tr) for(let i=0;i<tr.length;i++) if(tr[i][4]===1&&!tr[i][1]&&!tr[i][2]){ const n=tr[i+1]||tr[i-1]; if(n){ tr[i][5]=n[5]; tr[i][6]=n[6]; } }
  // entradas/salidas: lo exacto de cada fotograma se mide al dibujarlo (entre dos muestras se movería demasiado)
  const exact=tr?(t,cc)=>{ const b=box(t,Object.assign({},cc,{bg:'alpha',_bbm:true})); return b?inside(t,b).r:[t,0,0,1,1,0,0]; }:null;
  return _bb[key]={s,dx,dy,b:U,m,tr,all:A,exact}; }
// v4.6.1: caja del CUERPO del elemento (tarjeta, botón…) sin el recorrido de su animación (cursor, chispas, brillos):
// la usan las Escenas para que la selección se ajuste a lo que se ve. el.body(c,W,H) si el elemento la sabe; si no, lo opaco en reposo.
const _bd = {}; let _bdN = 0;
function elBodyBox(c,W,H){ const el=elOf(c); if(el.full) return {x0:0,y0:0,x1:W,y1:H}; const key=fitKey(c,W,H); if(_bd[key]!==undefined) return _bd[key];
  if(++_bdN>150){ for(const k in _bd) delete _bd[k]; _bdN=0; }
  let t=0; try{ t=el.still?el.still(c):(()=>{ const w=idleWin(c); return (w[0]+w[1])/2; })(); }catch(e){} if(!isFinite(t)) t=1;
  const q=Math.max(2,Math.ceil(Math.max(W,H)/420)), BW=Math.ceil(2*W/q), BH=Math.ceil(2*H/q), cv=new OffscreenCanvas(BW,BH), x=cv.getContext('2d',{willReadFrequently:true});
  const out={}, c2=Object.assign({},c,{bg:'alpha',_bbm:true,_bodyOut:out});
  try{ withMatrix(x,new DOMMatrix([1/q,0,0,1/q,W/(2*q),H/(2*q)]),()=>el.draw(x,W,H,t,c2,true)); }catch(e){ return _bd[key]=null; }
  if(out.r) return _bd[key]=out.r;
  const d=x.getImageData(0,0,BW,BH).data; let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let yy=0;yy<BH;yy++) for(let xx=0;xx<BW;xx++) if(d[(yy*BW+xx)*4+3]>140){ if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(yy<y0)y0=yy; if(yy>y1)y1=yy; }
  return _bd[key]=x1<0?null:{x0:x0*q-W/2, y0:y0*q-H/2, x1:(x1+1)*q-W/2, y1:(y1+1)*q-H/2}; }
// caja (en el lienzo, sin encajar) del elemento: la usan las Escenas para colocar cada capa
function elBBox(c,W,H){ const p=fitPlan(c,W,H); return p?p.b:null; }
// compatibilidad: {s,dx,dy,b} o null
function fitFor(c,W,H){ return fitPlan(c,W,H); }
// desplazamiento/fundido de entrada-salida en el instante t (interpolado entre las muestras)
function fitTr(f,t){ const tr=f.tr; if(!tr) return null; let lo=0, hi=tr.length-1; if(t<=tr[0][0]) return tr[0]; if(t>=tr[hi][0]) return tr[hi];
  while(hi-lo>1){ const mid=(lo+hi)>>1; if(tr[mid][0]<=t) lo=mid; else hi=mid; } const a=tr[lo], b=tr[hi], k=(t-a[0])/((b[0]-a[0])||1);
  return a.map((v,i)=>i?v+(b[i]-v)*k:t); }
// ¿hay alguna muestra con desplazamiento a menos de 0,15 s?
function fitNear(f,t){ for(const r of f.tr) if(Math.abs(r[0]-t)<0.15&&(r[1]||r[2]||r[3]<1||r[4]<1)) return true; return false; }
const FIT_OFF = {};
function fitOff(W,H,n){ const k=W+'x'+H+(n||''); return FIT_OFF[k]||(FIT_OFF[k]=new OffscreenCanvas(W,H)); }
// ventana de reposo de cada elemento: [desde, hasta] (segundos)
function idleWin(c){ const el=elOf(c); if(el.idle) return el.idle(c); const D=el.dur(c); return [Math.min(1.8,D), D-0.6]; }
// v4.10: «Momento más grande»: el instante en que la caja del elemento es mayor (48 instantes medidos una vez, en caché)
const PEAK_C = new Map();
function elPeakT(c){ const el=elOf(c), D0=el.dur(c), D=isFinite(D0)?D0:Math.max(6,+c.loopLen||12), key=fitKey(c,1,1)+'|'+D; if(PEAK_C.has(key)) return PEAK_C.get(key);
  const W=384, H=216, cv=new OffscreenCanvas(W,H), x=cv.getContext('2d',{willReadFrequently:true}), c2=Object.assign({},c,{bg:'alpha'}); delete c2._persist; let best=-1, bt=0;
  for(let i=0;i<48;i++){ const t=D*(i+0.5)/48; x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,W,H); try{ elDraw(x,W,H,t,c2,true); }catch(e){ continue; } const d=x.getImageData(0,0,W,H).data; let x0=W,y0=H,x1=-1,y1=-1,n=0;
    for(let yy=0;yy<H;yy+=2) for(let xx=0;xx<W;xx+=2) if(d[(yy*W+xx)*4+3]>16){ n++; if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(yy<y0)y0=yy; if(yy>y1)y1=yy; }
    const area=x1<0?0:(x1-x0+2)*(y1-y0+2)+n; if(area>best){ best=area; bt=t; } }
  if(PEAK_C.size>200) PEAK_C.clear(); PEAK_C.set(key,bt); return bt; }
function elDraw(ctx,W,H,t,c,alpha){ const el=elOf(c); IMG_T=t;   /* v4.9.1: fotograma de los GIF animados */
  ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';   // v4.4: imágenes con buen remuestreo
  // v4.6: fondo «Túnel animado» de la exportación: el elemento se dibuja transparente y el túnel va detrás (en su propio lienzo)
  if(c.bg==='tunnel'&&!elOf(c).tunnel){ elDraw(ctx,W,H,t,Object.assign({},c,{bg:'alpha'}),true); const L=tnLayer(ctx.canvas.width,ctx.canvas.height,'bg'), lx=L.getContext('2d'); lx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0);
    tnDraw(lx,W,H,t,c,tnLoopOf(c)); ctx.save(); (ctx.__devSet||ctx.setTransform.bind(ctx))(1,0,0,1,0,0); ctx.globalAlpha=1; ctx.globalCompositeOperation='destination-over'; ctx.drawImage(L,0,0); ctx.restore(); return; }
  // v4.9: opción «3D» de Diseño: el elemento se dibuja plano en su lienzo y se pinta como tarjeta 3D (perspectiva real, con grosor)
  if(c.d3&&c.d3!=='none'&&!c._d3in&&typeof gl3dDraw==='function'){ const A=d3Angles(c,t); if(A){ const o=fitOff(W,H,'d3'), ox=o.getContext('2d'); ox.setTransform(1,0,0,1,0,0); ox.clearRect(0,0,W,H);
    elDraw(ox,W,H,t,Object.assign({},c,{_d3in:true,bg:'alpha'}),true); let r={x:0,y:0,w:W,h:H}; if(!A.full){ const f=fitPlan(c,W,H); if(f){ const b=f.b; r={x:b.x0*f.s+f.dx,y:b.y0*f.s+f.dy,w:(b.x1-b.x0)*f.s,h:(b.y1-b.y0)*f.s}; } }
    ctx.save(); (ctx.__devSet||ctx.setTransform.bind(ctx))(1,0,0,1,0,0); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height); if(!alpha&&c.bg&&c.bg!=='alpha'){ ctx.fillStyle=c.bg==='custom'?c.bgc:c.bg; ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height); } ctx.restore();
    if(!gl3dDraw(ctx,o,W,H,r,A)){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(o,0,0); ctx.restore(); } return; } }
  if(NOFIT[c.kind]||el.full||c._nofit||(el.fullIf&&el.fullIf(c))) return el.draw(ctx,W,H,t,c,alpha);
  const f=fitPlan(c,W,H); if(!f) return el.draw(ctx,W,H,t,c,alpha);
  // v4.4: biblioteca de animaciones (entrada/salida): tiempo del elemento te y fase q (1 = en reposo)
  const D=animOn(c)?el.dur(c):Infinity, am=isFinite(D)?animTime(c,el,t,D):null, te=am?am.te:t, q=am?(am.pout>0?1-am.pout:am.pin):1, an=am?(am.pout>0?aOutOf(c):aInOf(c)):null;
  let tr=fitTr(f,te); if(tr&&f.exact&&fitNear(f,te)) tr=f.exact(te,c); const sx=tr?tr[1]:0, sy=tr?tr[2]:0, fa=tr?tr[3]:1;
  const [ia,ib]=idleWin(c), idle=c._idle!==false&&ib-ia>1.5&&te>ia&&te<ib ? Math.min(1,(te-ia)/0.8,isFinite(ib)?(ib-te)/0.6:1) : 0, ram=q<1?0:Math.max(0,idle);
  const b=f.b, bcx=(b.x0+b.x1)/2, bcy=(b.y0+b.y1)/2, breathe=1+0.012*ram*Math.sin(TAU*(te-ia)/3.2);
  let Mx=new DOMMatrix([f.s,0,0,f.s,f.dx,f.dy]); if(tr&&(sx||sy||tr[4]<1)){ const k=tr[4], cx=tr[5], cy=tr[6]; Mx=new DOMMatrix([k,0,0,k,cx*(1-k)+sx,cy*(1-k)+sy]).multiply(Mx); } if(ram>0){ const p=new DOMMatrix([1,0,0,1,bcx,bcy]).multiply(new DOMMatrix([breathe,0,0,breathe,0,0])).multiply(new DOMMatrix([1,0,0,1,-bcx,-bcy])); Mx=Mx.multiply(p); }
  if(f.s===1&&!f.dx&&!f.dy&&!sx&&!sy&&!(tr&&tr[4]<1)&&ram<=0&&fa>=1&&q>=1) return el.draw(ctx,W,H,te,c,alpha);
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); if(!alpha&&c.bg&&c.bg!=='alpha'){ ctx.fillStyle=c.bg==='custom'?c.bgc:c.bg; ctx.fillRect(0,0,W,H); }
  if(fa<0.999||q<1){ if(fa<=0.003) return; const o=fitOff(W,H), ox=o.getContext('2d'); ox.setTransform(1,0,0,1,0,0); ox.clearRect(0,0,W,H);   // entrada/salida: fundido y/o biblioteca
    withMatrix(ox,Mx,()=>el.draw(ox,W,H,te,c,true));
    if(q<1){ const B={x0:b.x0*Mx.a+Mx.e, y0:b.y0*Mx.d+Mx.f, x1:b.x1*Mx.a+Mx.e, y1:b.y1*Mx.d+Mx.f};
      if(fa<0.999){ const o2=animOff(W,H,1), x2=o2.getContext('2d'); x2.setTransform(1,0,0,1,0,0); x2.clearRect(0,0,W,H); animComposite(x2,o,W,H,c,an,q,B,t); ctx.save(); ctx.globalAlpha=fa; ctx.drawImage(o2,0,0); ctx.restore(); }
      else animComposite(ctx,o,W,H,c,an,q,B,t); return; }
    ctx.save(); ctx.globalAlpha=fa; ctx.drawImage(o,0,0); ctx.restore(); return; }
  withMatrix(ctx,Mx,()=>el.draw(ctx,W,H,te,c,alpha));
  if(ram>0) idleOverlay(ctx,W,H,te,c,alpha,f,ia,ram); }
// brillo que cruza cada 4,5 s y partículas del tema que flotan alrededor (detrás del elemento), dentro de su caja y del lienzo
function idleOverlay(ctx,W,H,t,c,alpha,f,ia,ram){ const b=f.b, s=f.s, X0=b.x0*s+f.dx, Y0=b.y0*s+f.dy, X1=b.x1*s+f.dx, Y1=b.y1*s+f.dy, bw=X1-X0, bh=Y1-Y0, u=unitOf(W,H);
  ctx.save(); ctx.setTransform(1,0,0,1,0,0);
  const ph=((t-ia)%4.5)/1.1; if(ph<1&&(alpha||!c.bg||c.bg==='alpha')){ ctx.globalCompositeOperation='source-atop'; const sx=X0-bw*0.3+ph*bw*1.6, g=ctx.createLinearGradient(sx-bw*0.12,Y0,sx+bw*0.12,Y1);
    g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.5,`rgba(255,255,255,${0.22*ram})`); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.fillRect(X0,Y0,bw,bh); }
  ctx.globalCompositeOperation='destination-over'; const T=c.tema&&c.tema!=='none'?THEMES[c.tema]:null, sp=T&&(T.particles||[]).find(p=>p.shape||p.type), cols=sp?sp.colors:['#FFFFFF','#C9B8FF'];
  const shape=sp&&sp.shape&&SHAPES[sp.shape]?SHAPES[sp.shape]:null, n=T?10:6, L=7;
  for(let i=0;i<n;i++){ const p=((t-ia)/L+hr(i,601))%1, px=X0+bw*(0.08+0.84*hr(i,602))+Math.sin(TAU*(p+hr(i,603)))*bw*0.03, py=Y1-p*bh, a=Math.sin(Math.PI*p)*ram*0.55;
    if(a<=0.01) continue; ctx.save(); ctx.globalAlpha=a; ctx.translate(px,py); ctx.rotate(TAU*p*(hr(i,604)-0.5)); const sz=u*(0.8+0.6*hr(i,605))*(+c.scale||1);
    if(shape) shape(ctx,sz,cols[i%cols.length],{age:(t-ia),u:j=>hr(i,j+610),G:{t,F:'Inter'}}); else { ctx.fillStyle=cols[i%cols.length]; star4(ctx,0,0,7*sz); } ctx.restore(); }
  ctx.restore(); }

// "Recortar al contenido": rectángulo del lienzo que ocupa el elemento durante todo el video (+ margen y la respiración del reposo)
function cropRect(c,W,H){ const f=NOFIT[c.kind]||elOf(c).full?null:fitPlan(c,W,H); if(!f) return null; const A=f.all||{x0:f.b.x0*f.s+f.dx,y0:f.b.y0*f.s+f.dy,x1:f.b.x1*f.s+f.dx,y1:f.b.y1*f.s+f.dy}, m=Math.max(12,Math.round(Math.min(W,H)*0.015));
  const x0=A.x0, y0=A.y0, x1=A.x1, y1=A.y1, gx=(x1-x0)*0.02, gy=(y1-y0)*0.02;
  let X0=Math.max(0,Math.floor((x0-m-gx)/2)*2), Y0=Math.max(0,Math.floor((y0-m-gy)/2)*2), X1=Math.min(W,Math.ceil((x1+m+gx)/2)*2), Y1=Math.min(H,Math.ceil((y1+m+gy)/2)*2);
  return {x:X0,y:Y0,w:Math.max(2,X1-X0),h:Math.max(2,Y1-Y0)}; }
