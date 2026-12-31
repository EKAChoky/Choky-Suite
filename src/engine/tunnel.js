// ---------- v4.6: FONDO TÚNEL (zoom infinito) ----------
// Copias de una forma (estrella, círculo, corazón, hexágono, cuadrado, rombo, triángulo, estrella redondeada o la silueta de
// TU PNG) metidas unas dentro de otras, con colores que se alternan (2–4), que crecen desde un centro sin parar.
// Zoom infinito de verdad: el anillo en la posición p mide s0·g^p (g = cuánto crece de un anillo al siguiente), así que
// avanzar UN anillo es la misma imagen. Para que el bucle sea perfecto (el fotograma L es idéntico al 0):
//  · en L segundos se avanza un número ENTERO de anillos que además es múltiplo del número de colores;
//  · el giro de L segundos es un múltiplo de la simetría de la forma (estrella 72°, hexágono 60°…); si no llega, se balancea;
//  · el pulso cabe un número entero de veces en L; la espiral depende de la posición (no del anillo) y el grano, del fotograma.
// Ajustes en la cfg con prefijo tn_ (los mismos en todas las pestañas, en el fondo «Túnel» de Escenas y en el relleno de Stingers).
const TN_FORMAS = [['star','Estrella'],['circle','Círculo'],['heart','Corazón'],['hex','Hexágono'],['square','Cuadrado'],['diamond','Rombo'],
  ['tri','Triángulo'],['rstar','Estrella redondeada'],['png','Mi PNG (silueta)']];
const TN_SYM = {circle:0, star:72, rstar:72, heart:360, hex:60, square:90, diamond:180, tri:120, png:360};   // grados de simetría (0 = cualquiera)
const TN_DEF = {tn_forma:'star', img_tn:'', tn_ncol:2, tn_c1:'', tn_c2:'', tn_c3:'', tn_c4:'', tn_base:'', tn_anillos:14, tn_estilo:'solid', tn_grosor:100,
  tn_vel:0.6, tn_dir:'out', tn_giro:6, tn_espiral:0, tn_pulso:false, tn_pmodo:'bpm', tn_bpm:120, tn_ms:500, tn_pfuerza:12, tn_cx:50, tn_cy:50,
  tn_brillo:35, tn_degr:true, tn_prof:45, tn_vin:35, tn_grano:0, tn_loop:8};
const TN_POLY = (n,r0,rot)=>x=>{ for(let i=0;i<n;i++){ const a=TAU*i/n+(rot||-Math.PI/2), r=typeof r0==='function'?r0(i):r0; if(i) x.lineTo(r*Math.cos(a),r*Math.sin(a)); else x.moveTo(r*Math.cos(a),r*Math.sin(a)); } x.closePath(); };
const TN_UNIT = {
  circle:STG_UNIT.circle, star:STG_UNIT.star, heart:STG_UNIT.heart, hex:STG_UNIT.hex,
  square:TN_POLY(4,Math.SQRT2*0.75,-Math.PI/4), diamond:x=>{ x.moveTo(0,-1); x.lineTo(0.68,0); x.lineTo(0,1); x.lineTo(-0.68,0); x.closePath(); },
  tri:x=>{ TN_POLY(3,1)(x); },
  // estrella redondeada: pasa por el medio de cada lado con la esquina como punto de control
  rstar:x=>{ const P=Array.from({length:10},(_,i)=>{ const a=TAU*i/10-Math.PI/2, r=i%2?0.56:1; return [r*Math.cos(a),r*Math.sin(a)]; }), M=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const m0=M(P[9],P[0]); x.moveTo(m0[0],m0[1]); for(let i=0;i<10;i++){ const m=M(P[i],P[(i+1)%10]); x.quadraticCurveTo(P[i][0],P[i][1],m[0],m[1]); } x.closePath(); } };
// radio mínimo (rho: a partir de ahí tapa la pantalla) y máximo (rout) de cada forma de unidad, medidos con rayos desde el centro
const TN_GEO = {};
function tnGeo(c){ if(c.tn_forma==='png'){ const im=c.img_tn&&ASSET_IMGS[c.img_tn]; if(im&&(im.naturalWidth||im.width)){ const G=stgGeo({forma:'png',img_forma:c.img_tn}); if(!G.empty) return Object.assign({png:im},G); } }
  const f=TN_UNIT[c.tn_forma]?c.tn_forma:'star'; if(TN_GEO[f]) return TN_GEO[f];
  const p=new Path2D(); TN_UNIT[f](p); const x=new OffscreenCanvas(4,4).getContext('2d'); let rho=9, rout=0;
  for(let i=0;i<180;i++){ const a=TAU*i/180, co=Math.cos(a), si=Math.sin(a); let lo=0, hi=2; for(let k=0;k<22;k++){ const m=(lo+hi)/2; if(x.isPointInPath(p,co*m,si*m)) lo=m; else hi=m; } rho=Math.min(rho,lo); rout=Math.max(rout,lo); }
  return TN_GEO[f]={f,path:p,rho,rout,ax:0,ay:0}; }
// colores: los que tú eliges mandan; los vacíos salen del tema (o de tu marca sin tema), elegidos para que se distingan al alternarse
const TN_HEX = {};
function tnHex(col){ if(/^#[0-9a-f]{6}$/i.test(col||'')) return col; if(TN_HEX[col]) return TN_HEX[col]; const x=new OffscreenCanvas(1,1).getContext('2d'); x.fillStyle='#000000'; x.fillStyle=col||'#000000';
  const v=x.fillStyle; return TN_HEX[col]=/^#[0-9a-f]{6}$/i.test(v)?v:'#000000'; }
const tnMix = (a,b,s)=>{ const A=hex(tnHex(a)), B=hex(tnHex(b)), k=clamp(s); return `rgb(${Math.round(A[0]+(B[0]-A[0])*k)},${Math.round(A[1]+(B[1]-A[1])*k)},${Math.round(A[2]+(B[2]-A[2])*k)})`; };
function tnAuto(c){ const theme=c.bgMode==='tunnel'&&c.backgroundTheme||c.tema, T=theme&&theme!=='none'?THEMES[theme]:null;
  let cand = T ? [].concat(T.swatch||[],T.outline||[],[T.flash],(T.grad2||T.grad||[]).map(s=>s[1])) : [c.brand||'#7B5EF8','#FFFFFF',c.brand2||'#6B3FA0','#C9B8FF'];
  cand=[...new Set(cand.filter(Boolean).map(tnHex))]; if(cand.length<4) cand=cand.concat(['#FFFFFF','#2A1650','#C9B8FF','#120A24']);
  // el primero es el principal; cada siguiente, el que más contrasta con el anterior (entre los 6 primeros)
  const pool=cand.slice(0,6), out=[pool.shift()]; while(out.length<4&&pool.length){ const last=out[out.length-1]; let bi=0, bv=-1; pool.forEach((col,i)=>{ const d=Math.abs(lum(col)-lum(last))+0.15*Math.abs(lum(col)-lum(out[0])); if(d>bv){ bv=d; bi=i; } }); out.push(pool.splice(bi,1)[0]); }
  while(out.length<4) out.push(cand[out.length%cand.length]);
  const darks=[T&&T.card0].concat((T&&(T.grad||[]).map(s=>s[1]))||[]).filter(Boolean).map(tnHex).sort((a,b)=>lum(a)-lum(b));
  return {cols:out, base:T?tnHex(tnMix(darks[0]||'#0B0716','#000000',0.25)):'#0B0716'}; }
function tnColsOf(c){ const A=tnAuto(c), n=Math.round(clamp(+c.tn_ncol||2,2,4)); return {cols:[c.tn_c1,c.tn_c2,c.tn_c3,c.tn_c4].slice(0,n).map((v,i)=>tnHex(v||A.cols[i])), base:tnHex(c.tn_base||A.base), auto:A}; }
// lo que de verdad hace en un bucle de L s (el número de anillos y el giro se redondean para que encaje)
function tnPlan(c,L){ L=Math.max(0.5,+L||8); const n=Math.round(clamp(+c.tn_ncol||2,2,4)), v=Math.max(0,+c.tn_vel||0), m=v>0?Math.max(n,Math.round(v*L/n)*n):0;
  const f=c.tn_forma==='png'?'png':(TN_UNIT[c.tn_forma]?c.tn_forma:'star'), sym=TN_SYM[f], g=(+c.tn_giro||0)*L; let rot=g, sway=0;
  if(sym>0){ rot=Math.round(g/sym)*sym; if(rot===0&&Math.abs(g)>0.5){ sway=Math.sign(g)*Math.min(25,Math.abs(g)/3); } }
  let P=0, nb=0; if(c.tn_pulso){ const p0=c.tn_pmodo==='ms'?clamp(+c.tn_ms||500,100,5000)/1000:60/clamp(+c.tn_bpm||120,20,300); nb=Math.max(1,Math.round(L/p0)); P=L/nb; }
  return {L,n,m,rot,sway,P,nb,sym}; }
function tnInfo(c,L){ const p=tnPlan(c,L), f=s=>String(+s.toFixed(2)).replace('.',','); const out=[`Bucle perfecto de ${f(p.L)} s: avanza ${p.m} anillos (${f(p.m/p.L)} por segundo)`];
  if(p.rot) out.push(`gira ${Math.round(p.rot)}° (${f(p.rot/p.L)}°/s)`); else if(p.sway) out.push('se balancea (esta forma no puede dar un giro entero en este bucle)');
  if(p.nb) out.push(`${p.nb} pulsos (${f(60*p.nb/p.L)} BPM)`); return out.join(' · ')+'. El último fotograma enlaza con el primero.'; }
// golpe del pulso: sube rápido (8 % del pulso) y cae suave; vale 0 en los dos extremos (sin saltos entre pulsos ni en el enlace)
const tnBeat = q=>q<0.08?Math.sin(q/0.08*Math.PI/2):Math.pow(1-(q-0.08)/0.92,3);
// grano: una tesela de ruido fija que se mueve por fotograma (24 por segundo, también periódico en L)
let TN_NOISE=null;
function tnNoise(){ if(TN_NOISE) return TN_NOISE; const N=128, cv=new OffscreenCanvas(N,N), x=cv.getContext('2d'), d=x.createImageData(N,N);
  for(let i=0;i<N*N;i++){ const v=hr(i,931)>0.5?255:0; d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v; d.data[i*4+3]=Math.round(hr(i,932)*90); } x.putImageData(d,0,0); return TN_NOISE=cv; }
// siluetas de tu PNG teñidas (una por color)
const TN_TINT = {};
function tnTint(im,key,col){ const k=key+'|'+col; if(TN_TINT[k]) return TN_TINT[k]; const w=im.naturalWidth||im.width, h=im.naturalHeight||im.height, s=Math.min(1,768/Math.max(w,h));
  const cv=new OffscreenCanvas(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))), x=cv.getContext('2d'); x.drawImage(im,0,0,cv.width,cv.height); x.globalCompositeOperation='source-in'; x.fillStyle=col; x.fillRect(0,0,cv.width,cv.height);
  const ks=Object.keys(TN_TINT); if(ks.length>40) delete TN_TINT[ks[0]]; return TN_TINT[k]=cv; }
// dibuja el túnel a pantalla completa (opaco) en el instante t con bucle de L s. Coordenadas del contexto tal cual (W×H).
function tnDraw(x,W,H,t,c,L){ c=Object.assign({},TN_DEF,c); const pl=tnPlan(c,L); L=pl.L; const tt=((t%L)+L)%L, ph=tt/L, u=Math.min(W,H)/1080;
  const {cols,base}=tnColsOf(c), G=tnGeo(c), N=clamp(+c.tn_anillos||10,3,40), cx=W*(+c.tn_cx??50)/100, cy=H*(+c.tn_cy??50)/100;
  const Rmax=Math.max(Math.hypot(cx,cy),Math.hypot(W-cx,cy),Math.hypot(cx,H-cy),Math.hypot(W-cx,H-cy))+4*u, s0=Math.max(0.6,1.2*u)/G.rout, sTop=Rmax/G.rho, g=Math.pow(Math.max(1.0001,sTop/s0),1/N);
  const pulse=pl.P?tnBeat((tt%pl.P)/pl.P)*clamp(+c.tn_pfuerza||12,0,60)/100:0, zoom=1+pulse;
  const dirS=c.tn_dir==='in'?-1:1, phase=dirS*pl.m*ph, rot0=(pl.rot*ph+pl.sway*Math.sin(TAU*ph))*Math.PI/180, esp=(+c.tn_espiral||0)*Math.PI/180;
  const th=clamp((+c.tn_grosor||100)/100,0.03,1), stroke=c.tn_estilo==='stroke'&&!G.png, prof=clamp((+c.tn_prof||0)/100), glow=clamp((+c.tn_brillo||0)/100,0,1.5);
  const pMax=Math.log(sTop/s0)/Math.log(g)+1.5;   // posición del anillo que ya no se ve
  x.save(); x.fillStyle=base; x.fillRect(0,0,W,H);
  // anillos de fuera a dentro: el k-ésimo está en p = k + fase (k entero); su color es k mod n (la fase avanza múltiplos de n)
  const kHi=Math.floor(pMax-phase), kLo=Math.ceil(-1-phase);
  // matriz de un anillo: centro → giro → escala → (centro inscrito de tu PNG)
  const M=(s,r)=>{ const cs=Math.cos(r)*s, sn=Math.sin(r)*s; return new DOMMatrix([cs,sn,-sn,cs,cx-(cs*G.ax-sn*G.ay),cy-(sn*G.ax+cs*G.ay)]); };
  const pathAt=(s,r)=>{ const P=new Path2D(); P.addPath(G.path,M(s,r)); return P; };
  const fillShape=(s,r,fs)=>{ if(G.png){ const im=tnTint(G.png,c.img_tn,fs), iw=G.png.naturalWidth||G.png.width, ih=G.png.naturalHeight||G.png.height, k=2/Math.max(iw,ih), m=M(s,r);
      x.save(); x.transform(m.a,m.b,m.c,m.d,m.e,m.f); x.drawImage(im,-iw*k/2,-ih*k/2,iw*k,ih*k); x.restore(); return; }
    x.fillStyle=fs; x.fill(pathAt(s,r)); };
  for(let k=kHi;k>=kLo;k--){ const p=k+phase; if(p<-1) continue; const s1=s0*Math.pow(g,p)*zoom; if(s1*G.rout<0.35*u) continue;
    const ci=((k%pl.n)+pl.n)%pl.n, born=clamp(p+1), depth=clamp(p/Math.max(1,pMax-1.5)), fog=1-(1-prof*Math.pow(1-depth,1.6))*born, col=fog>0.002?tnMix(cols[ci],base,fog):cols[ci], r=rot0+esp*p;
    const s2=s0*Math.pow(g,p-th)*zoom;
    if(stroke){ const sm=(s1+s2)/2, m=M(sm,r); x.save(); x.transform(m.a,m.b,m.c,m.d,m.e,m.f); x.lineJoin='round'; x.lineWidth=(s1-s2)/sm; x.strokeStyle=col; x.stroke(G.path); x.restore(); }
    else { let fs=col; if(c.tn_degr!==false&&!G.png){ fs=x.createRadialGradient(cx,cy,s2*G.rho*0.9,cx,cy,Math.max(s2*G.rho*0.9+0.5,s1*G.rout)); fs.addColorStop(0,tnMix(cols[ci],base,Math.min(1,fog+0.45))); fs.addColorStop(1,col); }
      fillShape(s1,r,G.png?col:fs); if(th<0.999) fillShape(s2,r,base); }
    // brillo en el borde de fuera de cada banda
    if(glow>0&&!G.png&&s1*G.rout>3*u){ x.save(); x.lineJoin='round'; x.lineWidth=Math.max(1,1.6*u*(0.4+depth)); x.strokeStyle=tnMix(cols[ci],'#FFFFFF',0.55); x.globalAlpha=Math.min(1,glow)*born*(1-fog*0.7);
      x.shadowColor=cols[ci]; x.shadowBlur=18*u*glow*(0.3+depth); x.stroke(pathAt(s1,r)); x.restore(); } }
  // luz en el punto de fuga
  if(glow>0){ const R=Math.max(8*u,s0*Math.pow(g,2.2)*G.rout), rg=x.createRadialGradient(cx,cy,0,cx,cy,R); rg.addColorStop(0,`rgba(255,255,255,${0.55*Math.min(1,glow)*(1+pulse)})`); rg.addColorStop(0.35,tnMix(cols[0],'#FFFFFF',0.3).replace('rgb','rgba').replace(')',`,${0.35*Math.min(1,glow)})`)); rg.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=rg; x.fillRect(cx-R,cy-R,2*R,2*R); }
  if(pulse>0.001){ x.fillStyle=`rgba(255,255,255,${0.10*pulse/0.4})`; x.fillRect(0,0,W,H); }
  const vin=clamp((+c.tn_vin||0)/100); if(vin>0){ const vg=x.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.hypot(W,H)*0.55); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,`rgba(0,0,0,${vin})`); x.fillStyle=vg; x.fillRect(0,0,W,H); }
  const gr=clamp((+c.tn_grano||0)/100); if(gr>0){ const fi=Math.floor(tt*24+1e-6), pat=x.createPattern(tnNoise(),'repeat'), z=Math.max(1,u*1.5);
    pat.setTransform(new DOMMatrix([z,0,0,z,Math.floor(hr(fi,941)*128)*z,Math.floor(hr(fi,942)*128)*z])); x.globalAlpha=gr*0.6; x.fillStyle=pat; x.fillRect(0,0,W,H); x.globalAlpha=1; }
  x.restore(); }
// ¿esta cfg usa el túnel? (tipos del túnel, fondo «Túnel» de la exportación, fondo de Intros/Finales o relleno de Stingers)
const tnActive = c=>!!(c&&((ELEMENTS[c.kind]&&ELEMENTS[c.kind].tunnel)||c.bg==='tunnel'||c.bgMode==='tunnel'||c.relleno==='tunel'));
// el túnel en un lienzo aparte del tamaño del contexto (para dibujarlo detrás, recortarlo o usarlo de relleno)
const TN_CV = {};
function tnLayer(W,H,name){ const k=(name||'a')+W+'x'+H; const cv=TN_CV[k]||(TN_CV[k]=new OffscreenCanvas(Math.max(1,W),Math.max(1,H))); const x=cv.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; x.globalCompositeOperation='source-over'; x.clearRect(0,0,W,H); return cv; }
