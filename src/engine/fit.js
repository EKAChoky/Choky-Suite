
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
const NOFIT = {contador:1};                       // el Contador no cambia en esta versión
const fitKey = (c,W,H)=>W+'x'+H+JSON.stringify(c,(k,v)=>(k==='_photo'||(typeof Image!=='undefined'&&v instanceof Image))?undefined:v);
const _bb = {}; let _bbN = 0;
function elBBox(c,W,H){ const key=fitKey(c,W,H); if(_bb[key]!==undefined) return _bb[key];
  const el=elOf(c); let D=el.dur(c); if(!isFinite(D)) D=Math.max(6,+c.loopLen||12);
  const q=Math.max(2,Math.ceil(Math.max(W,H)/640)), BW=Math.ceil(2*W/q), BH=Math.ceil(2*H/q), cv=new OffscreenCanvas(BW,BH), x=cv.getContext('2d',{willReadFrequently:true});
  const base=new DOMMatrix([1/q,0,0,1/q,W/(2*q),H/(2*q)]), c2=Object.assign({},c,{bg:'alpha',_bbm:true}); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const N=14, ts=el.bboxT?el.bboxT(c).filter(t=>t>=0&&t<D):[]; if(!ts.length) for(let i=0;i<N;i++) ts.push(Math.min(D-0.02,0.05+(Math.min(D,24)-0.1)*i/(N-1)));   // v4.3: bboxT = solo los instantes en reposo (entra/sale desde fuera)
  for(const t of ts){ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,BW,BH); try{ withMatrix(x,base,()=>el.draw(x,W,H,t,c2,true)); }catch(e){ continue; }
    const d=x.getImageData(0,0,BW,BH).data; for(let yy=0;yy<BH;yy++){ const row=yy*BW*4; for(let xx=0;xx<BW;xx++){ if(d[row+xx*4+3]>10){ if(xx<x0)x0=xx; if(xx>x1)x1=xx; if(yy<y0)y0=yy; if(yy>y1)y1=yy; } } } }
  const r = x1<x0 ? null : {x0:x0*q-W/2, y0:y0*q-H/2, x1:(x1+1)*q-W/2, y1:(y1+1)*q-H/2};
  if(++_bbN>150){ for(const k in _bb) delete _bb[k]; _bbN=0; } return _bb[key]=r; }
// transformación para que la caja quepa con margen (null = no hace falta)
function fitFor(c,W,H){ const b=elBBox(c,W,H); if(!b) return null; const m=Math.round(Math.min(W,H)*0.02), bw=b.x1-b.x0, bh=b.y1-b.y0;
  if(b.x0>=m&&b.y0>=m&&b.x1<=W-m&&b.y1<=H-m) return {s:1,dx:0,dy:0,b};
  const s=Math.min(1,(W-2*m)/bw,(H-2*m)/bh), cx=(b.x0+b.x1)/2, cy=(b.y0+b.y1)/2;
  let nx0=cx-bw*s/2, ny0=cy-bh*s/2; nx0=clamp(nx0,m,W-m-bw*s); ny0=clamp(ny0,m,H-m-bh*s);
  return {s, dx:nx0+bw*s/2-cx*s, dy:ny0+bh*s/2-cy*s, b}; }
// ventana de reposo de cada elemento: [desde, hasta] (segundos)
function idleWin(c){ const el=elOf(c); if(el.idle) return el.idle(c); const D=el.dur(c); return [Math.min(1.8,D), D-0.6]; }
function elDraw(ctx,W,H,t,c,alpha){ const el=elOf(c);
  if(NOFIT[c.kind]||el.full||c._nofit) return el.draw(ctx,W,H,t,c,alpha);
  const f=fitFor(c,W,H); if(!f) return el.draw(ctx,W,H,t,c,alpha);
  const [ia,ib]=idleWin(c), idle=c._idle!==false&&ib-ia>1.5&&t>ia&&t<ib ? Math.min(1,(t-ia)/0.8,isFinite(ib)?(ib-t)/0.6:1) : 0, ram=Math.max(0,idle);
  const b=f.b, bcx=(b.x0+b.x1)/2, bcy=(b.y0+b.y1)/2, breathe=1+0.012*ram*Math.sin(TAU*(t-ia)/3.2);
  let Mx=new DOMMatrix([f.s,0,0,f.s,f.dx,f.dy]); if(ram>0){ const p=new DOMMatrix([1,0,0,1,bcx,bcy]).multiply(new DOMMatrix([breathe,0,0,breathe,0,0])).multiply(new DOMMatrix([1,0,0,1,-bcx,-bcy])); Mx=Mx.multiply(p); }
  if(f.s===1&&!f.dx&&!f.dy&&ram<=0) return el.draw(ctx,W,H,t,c,alpha);
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); if(!alpha&&c.bg&&c.bg!=='alpha'){ ctx.fillStyle=c.bg==='custom'?c.bgc:c.bg; ctx.fillRect(0,0,W,H); }
  withMatrix(ctx,Mx,()=>el.draw(ctx,W,H,t,c,alpha));
  if(ram>0) idleOverlay(ctx,W,H,t,c,alpha,f,ia,ram); }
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

// "Recortar al contenido": rectángulo del lienzo que ocupa el elemento durante todo el vídeo (+ margen y la respiración del reposo)
function cropRect(c,W,H){ const f=NOFIT[c.kind]||elOf(c).full?null:fitFor(c,W,H); if(!f) return null; const b=f.b, s=f.s, m=Math.max(12,Math.round(Math.min(W,H)*0.015));
  const x0=b.x0*s+f.dx, y0=b.y0*s+f.dy, x1=b.x1*s+f.dx, y1=b.y1*s+f.dy, gx=(x1-x0)*0.02, gy=(y1-y0)*0.02;
  let X0=Math.max(0,Math.floor((x0-m-gx)/2)*2), Y0=Math.max(0,Math.floor((y0-m-gy)/2)*2), X1=Math.min(W,Math.ceil((x1+m+gx)/2)*2), Y1=Math.min(H,Math.ceil((y1+m+gy)/2)*2);
  return {x:X0,y:Y0,w:Math.max(2,X1-X0),h:Math.max(2,Y1-Y0)}; }
