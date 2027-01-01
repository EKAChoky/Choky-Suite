// ---------- v4.5 (M1): STINGERS A MEDIDA (transiciones sin After Effects) ----------
// Una forma (círculo, estrella, hexágono, corazón, barrido diagonal, barras, zigzag, mancha líquida, explosión de partículas o la
// silueta de TU PNG) crece / gira / cruza la pantalla hasta taparla entera en el PUNTO DE CORTE y después destapa la escena nueva.
// Todo sale de una sola geometría: «región(k)» = la zona tapada cuando la forma va por k (0 = nada, 1 = pantalla entera).
//  · Clásico (OBS Stinger / Premiere): de 0 al corte región(k) se llena con el color; del corte al final se destapa
//    (hueco que crece = iris, encoger = al revés, seguir = sale por el otro lado).
//  · Track Matte (OBS «Usar una máscara de pista»): la máscara es región(k) en blanco sobre negro (la escena nueva aparece DENTRO
//    de la forma) y el video de color solo lleva el contorno, los ecos, las partículas y el logo alrededor.
//  · Lado a lado (3840×1080 / 5120×1440): color a la izquierda + máscara a la derecha en el mismo video.
// Las formas con centro se agrandan desde el centro de su círculo inscrito (medido una vez en una rejilla de 128 px con una
// transformada de distancia), así que al llegar a k = 1 la pantalla queda tapada SIEMPRE, también con tu PNG y girando.
const STG_FORMAS = [['circle','Círculo'],['star','Estrella'],['hex','Hexágono'],['heart','Corazón'],['diag','Barrido diagonal'],['bars','Barras'],
  ['zigzag','Zigzag'],['blob','Mancha líquida'],['burst','Explosión de partículas'],['png','Mi PNG (silueta)'],
  ['tinta','Mancha de tinta'],['rect','Cuadrado (zoom)'],['pixeles','Píxeles'],['glitch','Glitch (cortes)'],['desliz','Deslizamiento con desenfoque'],['reloj','Giro (barrido de reloj)'],['cortinas','Cortinas'],['persiana','Persianas']];   /* v4.9: las 8 últimas */
for(const [id,style] of Object.entries(STG_PRO_STYLES)) STG_FORMAS.push([id,style.label]);
const STG_CENTER = {circle:1, star:1, hex:1, heart:1, blob:1, png:1, tinta:1, rect:1};
const STG_EASE = {io:easeIO, out:x=>1-Math.pow(1-x,3), in:x=>x*x*x, back:x=>x<=0?0:easeOutBack(Math.min(1,x)), lin:x=>x};
const STG_VISTAS = {clasico:'classic', matte:'tmColor', mascara:'matte', lado:'sbs'};
// caminos de unidad (radio 1)
const STG_UNIT = {
  circle:x=>{ x.arc(0,0,1,0,TAU); },
  hex:x=>{ for(let i=0;i<6;i++){ const a=TAU*i/6-Math.PI/2; if(i) x.lineTo(Math.cos(a),Math.sin(a)); else x.moveTo(Math.cos(a),Math.sin(a)); } x.closePath(); },
  star:x=>{ for(let i=0;i<10;i++){ const a=TAU*i/10-Math.PI/2, r=i%2?0.5:1; if(i) x.lineTo(r*Math.cos(a),r*Math.sin(a)); else x.moveTo(r*Math.cos(a),r*Math.sin(a)); } x.closePath(); },
  heart:x=>{ x.moveTo(0,0.95); x.bezierCurveTo(-0.55,0.55,-1,0.2,-1,-0.25); x.bezierCurveTo(-1,-0.75,-0.45,-0.95,0,-0.5);
    x.bezierCurveTo(0.45,-0.95,1,-0.75,1,-0.25); x.bezierCurveTo(1,0.2,0.55,0.55,0,0.95); x.closePath(); },
  rect:x=>{ x.roundRect(-1,-1,2,2,0.18); },
  tinta:x=>{ const N=96; for(let i=0;i<=N;i++){ const a=TAU*i/N, r=0.86+0.09*Math.sin(5*a+1.3)+0.06*Math.sin(11*a+0.4)+0.04*Math.sin(23*a+2)+(Math.abs(Math.sin(3*a+0.7))>0.985?0.22:0);
    if(i) x.lineTo(r*Math.cos(a),r*Math.sin(a)); else x.moveTo(r*Math.cos(a),r*Math.sin(a)); } x.closePath();
    for(const [a,d,s] of [[1.9,1.05,0.1],[4.4,1.08,0.08],[0.3,1.1,0.06]]){ x.moveTo(Math.cos(a)*d+s,Math.sin(a)*d); x.arc(Math.cos(a)*d,Math.sin(a)*d,s,0,TAU); } },
  blob:(x,t)=>{ for(let i=0;i<=72;i++){ const a=TAU*i/72, r=1+0.1*Math.sin(3*a+2.1*t)+0.07*Math.sin(5*a-3.3*t)+0.05*Math.sin(7*a+1.3*t);
    if(i) x.lineTo(r*Math.cos(a),r*Math.sin(a)); else x.moveTo(r*Math.cos(a),r*Math.sin(a)); } x.closePath(); } };
const stgImg = c=>c.forma==='png'&&c.img_forma&&ASSET_IMGS[c.img_forma]&&(ASSET_IMGS[c.img_forma].naturalWidth||ASSET_IMGS[c.img_forma].width)?ASSET_IMGS[c.img_forma]:null;
// pinta la forma (blanco opaco) en coordenadas de unidad
function stgPaint(x,c,t){ const im=stgImg(c);
  if(im){ const w=im.naturalWidth||im.width, h=im.naturalHeight||im.height, s=2/Math.max(w,h); x.drawImage(im,-w*s/2,-h*s/2,w*s,h*s); return; }
  const f=STG_UNIT[c.forma]||STG_UNIT.circle; x.beginPath(); f(x,t||0); x.fillStyle='#FFFFFF'; x.fill(); }
// centro del círculo inscrito (ax, ay), su radio (rho), el alcance desde ese centro (rout) y cuánto ocupa (fill), en unidades
const STG_GEO = {};
function stgGeo(c){ const im=stgImg(c), key=im?'png:'+c.img_forma:(STG_CENTER[c.forma]?c.forma:'circle'); if(STG_GEO[key]) return STG_GEO[key];
  if(key==='blob') return STG_GEO[key]={ax:0,ay:0,rho:0.78,rout:1.22,pts:Array.from({length:48},(_,i)=>[1.22*Math.cos(TAU*i/48),1.22*Math.sin(TAU*i/48)])};
  const N=128, S=N/2.4, cv=new OffscreenCanvas(N,N), x=cv.getContext('2d',{willReadFrequently:true}); x.setTransform(S,0,0,S,N/2,N/2);
  stgPaint(x,im?c:{forma:key},0); const a=x.getImageData(0,0,N,N).data, d=new Float32Array(N*N), BIG=1e9; let ins=0;
  for(let i=0;i<N*N;i++){ const o=a[i*4+3]>127; d[i]=o?BIG:0; if(o) ins++; }
  const at=(X,Y)=>X<0||Y<0||X>=N||Y>=N?0:d[Y*N+X], R2=Math.SQRT2;
  for(let y=0;y<N;y++) for(let X=0;X<N;X++){ const i=y*N+X; if(!d[i]) continue; d[i]=Math.min(d[i],at(X-1,y)+1,at(X,y-1)+1,at(X-1,y-1)+R2,at(X+1,y-1)+R2); }
  for(let y=N-1;y>=0;y--) for(let X=N-1;X>=0;X--){ const i=y*N+X; if(!d[i]) continue; d[i]=Math.min(d[i],at(X+1,y)+1,at(X,y+1)+1,at(X+1,y+1)+R2,at(X-1,y+1)+R2); }
  let mi=-1, mv=0; for(let i=0;i<N*N;i++) if(d[i]>mv){ mv=d[i]; mi=i; }
  if(mi<0) return STG_GEO[key]={ax:0,ay:0,rho:1,rout:1,empty:true};
  // radio exacto (euclídeo) en ese punto: la distancia de chaflán puede pasarse un poco
  const mx=mi%N, my=(mi/N)|0; let ro=0, ex=1e9; for(let i=0;i<N*N;i++){ const X=i%N, Y=(i/N)|0, dd=Math.hypot(X-mx,Y-my); if(a[i*4+3]>8) ro=Math.max(ro,dd); if(a[i*4+3]<=127) ex=Math.min(ex,dd); }
  ex=Math.min(ex,mx+0.5,my+0.5,N-mx-0.5,N-my-0.5);
  let solid=false; if(im){ const q=new OffscreenCanvas(32,32), qx=q.getContext('2d',{willReadFrequently:true}); qx.drawImage(im,0,0,32,32); const qa=qx.getImageData(0,0,32,32).data; solid=true; for(let i=3;i<qa.length;i+=4) if(qa[i]<250){ solid=false; break; } }
  // borde de la forma (puntos relativos al centro inscrito): para saber cuánto sobresale en cada dirección al cruzar la pantalla
  const pts=[], A=i=>a[i*4+3]>8; for(let y=0;y<N;y++) for(let X=0;X<N;X++){ const i=y*N+X; if(A(i)&&(X===0||y===0||X===N-1||y===N-1||!A(i-1)||!A(i+1)||!A(i-N)||!A(i+N))) pts.push([(X+0.5-mx-0.5)/S,(y+0.5-my-0.5)/S]); }
  return STG_GEO[key]={ax:(mx+0.5-N/2)/S, ay:(my+0.5-N/2)/S, rho:Math.max(0.5,ex-1)/S, rout:(ro+1.5)/S, solid, n:ins, pts}; }
// cuánto sobresale la forma (girada th) desde su centro en la dirección (vx, vy), en unidades
const stgExt = (G,th,vx,vy)=>{ const co=Math.cos(th), si=Math.sin(th); let m=0; for(const [x,y] of G.pts){ const d=(co*x-si*y)*vx+(si*x+co*y)*vy; if(d>m) m=d; } return m+3/128; };
const stgCut = c=>stgProStyle(c)?stgProTime(c).cut:elDur(c)*clamp((+c.corte||50)/100,0.2,0.8);
const stgE = (c,x)=>(STG_EASE[c.curva]||STG_EASE.io)(clamp(x));
const stgN = c=>Math.round(clamp(+c.copias||1,1,12));
// escalonado: cada copia empieza un poco después y TODAS llegan a 1 a la vez (k ≥ 1 se respeta: rebote)
const stgStag = (k,d)=>k>=1?k:d>=1?0:clamp((k-d)/(1-d));
const STG_DIRV = {l:[1,0], r:[-1,0], u:[0,-1], d:[0,1]};
// posiciones de las copias (espiral áurea dentro de la pantalla) y su retraso
function stgCopies(c,W,H){ const n=stgN(c), st=clamp((+c.escalonado||0)/100,0,0.85); if(n===1) return [{x:W/2,y:H/2,d:0,i:0}];
  return Array.from({length:n},(_,i)=>{ const r=Math.sqrt((i+0.5)/n), a=i*2.39996+0.6; return {x:W/2+Math.cos(a)*r*W*0.38, y:H/2+Math.sin(a)*r*H*0.38, d:st*i/(n-1), i}; }); }
// zona tapada cuando la forma va por k (pinta blanco). ex = salida «seguir» (0→1: se va por el otro lado)
function stgRegion(x,W,H,c,k,t,ex){ if(k<=0&&!ex) return; const f=c.forma||'circle';
  if(STG_CENTER[f]){ const G=stgGeo(c), v=STG_DIRV[c.dir]||STG_DIRV.l, sweep=c.mov==='sweep', grow=c.mov!=='sweep', rotK=(+c.giro||0)*Math.PI/180;
    for(const p of stgCopies(c,W,H)){ const ki=stgStag(k,p.d); if(ki<=0&&!ex) continue;
      const Rneed=Math.max(Math.hypot(p.x,p.y),Math.hypot(W-p.x,p.y),Math.hypot(p.x,H-p.y),Math.hypot(W-p.x,H-p.y)), Sf=Rneed/G.rho*1.02;
      let S=Sf, px=p.x, py=p.y; const pv=p.x*v[0]+p.y*v[1], cs=[0,W*v[0],H*v[1],W*v[0]+H*v[1]], th0=p.i?p.i*0.7:0;
      const far=(pv-Math.min(...cs))+Sf*stgExt(G,th0,v[0],v[1])+2, away=(Math.max(...cs)-pv)+Sf*stgExt(G,rotK+th0,-v[0],-v[1])+2;
      if(grow&&!ex){ const S0=Math.min(Sf*0.5,Math.max(4,(+c.escala||1)*0.22*Math.min(W,H)/G.rout)), A=0.3;
        S=ki<A?S0*easeOutBack(clamp(ki/A)):S0*Math.pow(Sf/S0,(ki-A)/(1-A)); }
      if(sweep&&!ex){ px=p.x-v[0]*far*(1-Math.min(1,ki)); py=p.y-v[1]*far*(1-Math.min(1,ki)); }
      if(ex){ px=p.x+v[0]*away*ex; py=p.y+v[1]*away*ex; }
      if(S<=0.5) continue; x.save(); x.translate(px,py); x.rotate(rotK*Math.min(ki,1.2)+(p.i?p.i*0.7:0)); x.scale(S,S); x.translate(-G.ax,-G.ay); stgPaint(x,c,t); x.restore(); }
    return; }
  x.fillStyle='#FFFFFF';
  // v4.9: píxeles (cuadros que se encienden al azar) y reloj (barrido circular desde arriba)
  if(f==='pixeles'){ const cell=Math.max(8,Math.min(W,H)/12), cols=Math.ceil(W/cell), rows=Math.ceil(H/cell);
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){ const th=hr(i*53+j,731)*0.85; if(k>th){ const g=clamp((k-th)/0.15); x.globalAlpha=g; x.fillRect(i*cell-0.5,j*cell-0.5,cell+1,cell+1); } } x.globalAlpha=1; return; }
  if(f==='reloj'){ const R=Math.hypot(W,H), a0=-Math.PI/2+(+c.giro||0)*Math.PI/180*0; x.beginPath(); x.moveTo(W/2,H/2); x.arc(W/2,H/2,R,a0,a0+TAU*Math.min(1,k)*1.0001); x.closePath(); x.fill(); return; }
  if(f==='burst'){ const cell=Math.min(W,H)/5, cols=Math.ceil(W/cell)+1, rows=Math.ceil(H/cell)+1, cx=W/2, cy=H/2, md=Math.hypot(W,H)/2, st=clamp((+c.escalonado||0)/100,0,0.85);
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){ const gx=i*cell+(hr(i*31+j,721)-0.5)*cell*0.16, gy=j*cell+(hr(i*31+j,722)-0.5)*cell*0.16, d=Math.hypot(gx-cx,gy-cy)/md*st;
      const ki=stgStag(k,d); if(ki<=0) continue; const e=1-Math.pow(1-Math.min(ki,1),3), X=lerp(cx,gx,e), Y=lerp(cy,gy,e), R=cell*0.86*Math.min(ki,1.15)+(ki>1?cell*(ki-1):0);
      x.beginPath(); x.arc(X,Y,Math.max(0,R),0,TAU); x.fill(); }
    return; }
  // barridos: coordenadas locales (siempre «de izquierda a derecha») y se giran/espejan según la dirección
  x.save(); let w=W, h=H; const dr=c.dir||'l';
  if(dr==='r'){ x.translate(W,0); x.scale(-1,1); } else if(dr==='d'){ x.transform(0,1,1,0,0,0); w=H; h=W; } else if(dr==='u'){ x.transform(0,-1,1,0,0,H); w=H; h=W; }
  if(f==='bars'){ const n=stgN(c)<2?6:stgN(c), st=clamp((+c.escalonado||0)/100,0,0.85);
    for(let i=0;i<n;i++){ const ki=stgStag(k,st*i/Math.max(1,n-1)); if(ki<=0) continue; const L=(w+4)*Math.min(ki,1.05), y0=i*h/n-1;
      if(i%2) x.fillRect(w-L+2,y0,L,h/n+2); else x.fillRect(-2,y0,L,h/n+2); } }
  else if(f==='glitch'){ const n=14; for(let i=0;i<n;i++){ const d=hr(i,741)*0.45, ki=clamp((k-d)/0.55), jit=(hr(i,742+Math.floor(k*12))-0.5)*w*0.08*(ki>0&&ki<1?1:0); if(ki<=0) continue;
      const hh=h/n, L=(w+4)*Math.min(ki,1); x.fillRect(-2+jit,i*hh-1,L,hh+2); } }
  else if(f==='desliz'){ const blur=w*0.35, lead=lerp(-blur-2,w+2,k); x.fillRect(-10,-2,Math.max(0,lead+10),h+4); const g=x.createLinearGradient(lead,0,lead+blur,0); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(lead,-2,blur,h+4); }
  else if(f==='cortinas'){ const L=(w/2+2)*Math.min(k,1); x.fillRect(-2,-2,L,h+4); x.fillRect(w-L+2,-2,L,h+4); }
  else if(f==='persiana'){ const n=Math.max(4,stgN(c)<2?8:stgN(c)), hh=h/n; for(let i=0;i<n;i++){ const ki=stgStag(k,clamp((+c.escalonado||0)/100,0,0.85)*i/Math.max(1,n-1)); if(ki>0) x.fillRect(-2,i*hh-1,w+4,(hh+2)*Math.min(ki,1)); } }
  else if(f==='zigzag'){ const amp=w*0.035, per=h/6, lead=lerp(-2*amp-2,w+2,k); x.beginPath(); x.moveTo(-10,-2);
    for(let y=0;y<=h+per;y+=per/2){ const tri=(Math.round(y/(per/2))%2)?1:0; x.lineTo(lead+amp*2*tri,Math.min(y,h+2)); } x.lineTo(-10,h+2); x.closePath(); x.fill(); }
  else { const sk=h*0.35, lead=lerp(-sk-2,w+2,k); x.beginPath(); x.moveTo(-10,-2); x.lineTo(lead+sk,-2); x.lineTo(lead,h+2); x.lineTo(-10,h+2); x.closePath(); x.fill(); }
  x.restore(); }
// lienzos de trabajo (uno por tamaño y nombre)
const STG_CV = {};
function stgCv(n,W,H){ const k=n+W+'x'+H; const cv=STG_CV[k]||(STG_CV[k]=new OffscreenCanvas(W,H)); const x=cv.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='source-over'; x.globalAlpha=1; x.clearRect(0,0,W,H); return cv; }
// máscara del instante t: 'classic' (tapa y destapa) o 'tm' (Track Matte: la escena nueva dentro de la forma)
function stgMask(cv,W,H,c,t,mode){ const x=cv.getContext('2d'), D=elDur(c), cut=stgCut(c);
  if(mode==='tm'){ stgRegion(x,W,H,c,stgE(c,t/(D*0.9)),t); return cv; }
  if(t<cut){ stgRegion(x,W,H,c,stgE(c,t/cut),t); return cv; }
  const q=stgE(c,(t-cut)/Math.max(0.05,D-cut)), sal=c.salida||'hueco';
  if(sal==='encoge') stgRegion(x,W,H,c,1-q,t);
  else if(sal==='sigue'&&STG_CENTER[c.forma||'circle']) stgRegion(x,W,H,c,1,t,Math.max(q,1e-4));
  else { x.fillStyle='#FFFFFF'; x.fillRect(0,0,W,H); x.globalCompositeOperation='destination-out'; stgRegion(x,W,H,c,q,t); x.globalCompositeOperation='source-over'; }
  return cv; }
// relleno: del tema, un color o un degradado propio
function stgFill(x,W,H,c,alpha,t){ const T=themeFor(c,alpha), P=palOf(c);
  if(c.relleno==='tunel'){ const L=tnLayer(W,H,'stg'); tnDraw(L.getContext('2d'),W,H,t||0,c,tnLoopOf(c)); return x.createPattern(L,'no-repeat'); }   // v4.6
  if(c.relleno==='color') return c.col1||P.acc;
  if(c.relleno==='degradado'||!T){ const g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,c.col1||P.acc); g.addColorStop(1,c.col2||c.brand2||'#6B3FA0'); return g; }
  const g=x.createLinearGradient(0,0,W*0.6,H); (T.grad2||T.grad||[[0,P.acc],[1,P.acc2]]).forEach(([o,col])=>g.addColorStop(o,col)); return g; }
const stgEdge = (c,alpha)=>{ const T=themeFor(c,alpha); return c.colBorde||(T&&T.flash)||palOf(c).acc; };
// pinta mask teñida con fill en dst (con alfa a)
function stgTint(dst,mask,fill,W,H,a){ const tc=stgCv('t',W,H), tx=tc.getContext('2d'); tx.drawImage(mask,0,0); tx.globalCompositeOperation='source-in'; tx.fillStyle=fill; tx.fillRect(0,0,W,H); tx.globalCompositeOperation='source-over';
  dst.save(); dst.globalAlpha*=a??1; dst.drawImage(tc,0,0); dst.restore(); }
// contorno: la máscara engordada bw píxeles (24 copias desplazadas)
function stgDilate(mask,W,H,bw){ const dc=stgCv('d',W,H), dx=dc.getContext('2d'); for(const r of [bw,bw*0.5]) for(let i=0;i<12;i++){ const a=TAU*i/12; dx.drawImage(mask,Math.cos(a)*r,Math.sin(a)*r); } return dc; }
function stgFrame(ctx,W,H,t,c,alpha,out){ const D=elDur(c); if(t>D+1e-6||t<0) { if(out==='matte'){ ctx.fillStyle=t>D?'#FFFFFF':'#000000'; ctx.fillRect(0,0,W,H); } return; }
  const cut=stgCut(c), u=Math.min(W,H)/1080, tm=out!=='classic', edge=stgEdge(c,alpha);
  if(stgProStyle(c)){
    stgProFrame(ctx,W,H,t,c,alpha,out);
    if(out==='matte') return;
  }else stgClassicLayer(ctx,W,H,t,c,alpha,out,D,cut,u,tm,edge);
  stgDecoration(ctx,W,H,t,c,alpha,D,cut,u,tm,edge);
}
function stgClassicLayer(ctx,W,H,t,c,alpha,out,D,cut,u,tm,edge){
  const M=stgMask(stgCv('m',W,H),W,H,c,t,tm?'tm':'classic');
  if(out==='matte'){ ctx.save(); ctx.fillStyle='#000000'; ctx.fillRect(0,0,W,H); stgTint(ctx,M,'#FFFFFF',W,H,1); ctx.restore(); return; }
  const L=stgCv('L',W,H), lx=L.getContext('2d'), fill=stgFill(lx,W,H,c,alpha,t), bw=clamp(+c.borde||0,0,60)*u, ne=Math.round(clamp(+c.estela||0,0,5));
  // estela: ecos de la forma un poco por delante (al tapar) o por detrás (al destapar), más claros y transparentes
  for(let j=ne;j>=1;j--){ const s=(tm||t<cut)?1:-1, te=clamp(t+s*j*0.035*Math.max(0.6,D/1.2),0,D), E=stgMask(stgCv('e',W,H),W,H,c,te,tm?'tm':'classic');
    stgTint(lx,E,j===1&&bw>0?edge:fill,W,H,(j===1&&bw>0?0.55:0.45)*(1-(j-1)/(ne+1))); }
  if(bw>0) stgTint(lx,stgDilate(M,W,H,bw),edge,W,H,1);
  if(tm){ lx.globalCompositeOperation='destination-out'; lx.drawImage(M,0,0); lx.globalCompositeOperation='source-over'; }
  else { stgTint(lx,M,fill,W,H,1);
    // brillo suave en el centro de la forma (le da volumen)
    const tc=stgCv('g',W,H), gx=tc.getContext('2d'); gx.drawImage(M,0,0); gx.globalCompositeOperation='source-in'; const rg=gx.createRadialGradient(W*0.35,H*0.3,0,W*0.35,H*0.3,Math.max(W,H)*0.8);
    rg.addColorStop(0,'rgba(255,255,255,.18)'); rg.addColorStop(1,'rgba(0,0,0,.18)'); gx.fillStyle=rg; gx.fillRect(0,0,W,H); lx.drawImage(tc,0,0); }
  ctx.save(); if(c.sombra!==false){ ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=34*u; ctx.shadowOffsetY=12*u; } ctx.drawImage(L,0,0); ctx.restore();
}
function stgDecoration(ctx,W,H,t,c,alpha,D,cut,u,tm,edge){
  // partículas del tema que salen disparadas desde el centro en el corte
  if(c.particulas!==false){ const T=themeFor(c,alpha), sp=T&&(T.particles||[]).find(p=>p.shape&&SHAPES[p.shape]), cols=sp?sp.colors:[edge,'#FFFFFF'], t0=cut-0.12, life=Math.max(0.3,D-t0), age=t-t0;
    if(age>0) for(let i=0;i<40;i++){ const p=age/life, a=TAU*hr(i,701), sp2=(0.35+0.65*hr(i,702))*Math.max(W,H)*0.62, e=1-Math.pow(1-clamp(p),2.2), al=clamp(1-p)*clamp(age/0.08);
      if(al<=0.01) continue; ctx.save(); ctx.globalAlpha=al; ctx.translate(W/2+Math.cos(a)*sp2*e,H/2+Math.sin(a)*sp2*e); ctx.rotate(TAU*p*(hr(i,703)-0.5)*2); const sz=u*(1.3+1.4*hr(i,704));
      if(sp) SHAPES[sp.shape](ctx,sz,cols[i%cols.length],{age,u:j=>hr(i,j+710),G:{t,F:'Inter'}}); else { ctx.fillStyle=cols[i%cols.length]; star4(ctx,0,0,9*sz); } ctx.restore(); } }
  // en el medio: mascota, nombre o tu logo (con un pop justo en el corte)
  let m=Math.max(0,1-Math.abs(t-cut)/(D*0.3));
  if(stgProStyle(c)){
    const {start,end}=stgProTime(c);
    m*=clamp(Math.min(t/start,(D-t)/(D-end)));
  }
  if(m>0&&!tm&&c.logo&&c.logo!=='none'){   /* en Track Matte el centro es la escena nueva: sin logo encima */
    ctx.save(); ctx.globalAlpha=clamp(m*1.8); const s=0.8+0.3*easeOutBack(clamp(m)); ctx.translate(W/2,H/2); ctx.scale(s,s);
    if(c.logo==='mascot') drawMascot(ctx,0,170*u,330*u,t,'head');
    else if(c.logo==='img'&&c.img_logo&&ASSET_IMGS[c.img_logo]){ const im=ASSET_IMGS[c.img_logo], iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, k=Math.min(W,H)*0.42/Math.max(iw,ih); ctx.drawImage(im,-iw*k/2,-ih*k/2,iw*k,ih*k); }
    else if(c.logo==='name') bigText(ctx,(c._prof||{}).name||'Choky',0,50*u,150*u,c,'#FFFFFF',W*0.8);
    ctx.restore(); } }
function stgWarn(c){ const w=[]; if(c.forma==='png'){ if(!c.img_forma) w.push('Elige tu PNG (mejor con fondo transparente): mientras tanto se usa un círculo.');
    else if(!stgImg(c)) w.push('Cargando tu PNG…'); else { const G=stgGeo(c); if(G.empty) w.push('Tu PNG es todo transparente: elige otro.'); else if(G.solid) w.push('Tu imagen no tiene transparencia: se verá como un rectángulo. Usa un PNG con fondo transparente (una silueta).'); } }
  if(c.logo==='img'&&!c.img_logo) w.push('Elige la imagen del logo (o cambia «En el medio»).');
  return w.join(' '); }
ELEMENTS.stg = { full:true, label:'Stinger a medida', tab:'stingers',streamMOV:true,
  hint:'Una forma que crece, gira o cruza la pantalla hasta taparla entera en el punto de corte y después descubre la escena nueva. Sale como stinger clásico, Track Matte de OBS y clip para Premiere.',
  defaults:{forma:'circle', mov:'grow', salida:'hueco', copias:1, escala:1, giro:90, estela:2, escalonado:30, dir:'l', relleno:'tema', col1:'#FFD400', col2:'#FF3D7F', borde:14, colBorde:'',
    sombra:true, particulas:true, logo:'mascot', dur:1.2, corte:50, curva:'io', vista:'clasico', tema:'vice', pos:'c', v_out:0.5,
    proHold:.24,proCutBias:50,proIntensity:100,proScale:100,proSpeed:1,proGlow:60,proDensity:16,proFacets:7,proRipples:4,proBlades:8,proReveal:'forward',proAccent:'',proPreview:'1'},
  fields:[{k:'forma',t:'select',label:'Forma',opts:STG_FORMAS},
    {k:'img_forma',t:'image',label:'Tu PNG (silueta con fondo transparente)',maxPx:1024,show:c=>c.forma==='png'},
    {k:'mov',t:'select',label:'Movimiento',opts:[['grow','Crece desde el centro (zoom)'],['sweep','Cruza la pantalla']],show:c=>!!STG_CENTER[c.forma]},
    {k:'dir',t:'select',label:'Dirección',opts:[['l','Desde la izquierda'],['r','Desde la derecha'],['u','Desde abajo'],['d','Desde arriba']],show:c=>!STG_CENTER[c.forma]&&c.forma!=='burst'||c.mov==='sweep'||c.salida==='sigue'},
    {k:'salida',t:'select',label:'Cómo descubre la escena nueva',opts:[['hueco','Abre un hueco con la misma forma (iris)'],['encoge','Vuelve hacia atrás (encoge)'],['sigue','Sigue y sale por el otro lado']],show:c=>!stgProStyle(c)},
    {k:'copias',t:'range',label:'Copias (barras: número de barras)',min:1,max:12,step:1,show:c=>!!STG_CENTER[c.forma]||c.forma==='bars'},
    {k:'escala',t:'range',label:'Tamaño al aparecer',min:0.3,max:2.5,step:0.05,show:c=>!!STG_CENTER[c.forma]&&c.mov!=='sweep'},
    {k:'giro',t:'range',label:'Giro mientras crece',min:-720,max:720,step:15,unit:'°',show:c=>!!STG_CENTER[c.forma]},
    {k:'escalonado',t:'range',label:'Escalonado (unas copias después de otras)',min:0,max:80,step:5,unit:' %',show:c=>stgN(c)>1||c.forma==='bars'||c.forma==='burst'},
    {k:'estela',t:'range',label:'Estela (ecos)',min:0,max:5,step:1,show:c=>!stgProStyle(c)},
    ...STG_PRO_FIELDS,
    {k:'h_col',t:'h',label:'Color'},
    {k:'relleno',t:'select',label:'Relleno',opts:[['tema','Del tema'],['color','Un color'],['degradado','Degradado propio'],['tunel','Túnel animado (ajustes en «Fondo túnel»)']],rerender:true},
    {k:'col1',t:'color',label:'Color 1',show:c=>c.relleno==='color'||c.relleno==='degradado'},{k:'col2',t:'color',label:'Color 2',show:c=>c.relleno==='degradado'},
    {k:'borde',t:'range',label:'Contorno',min:0,max:60,step:2,unit:' px'},{k:'colBorde',t:'color',label:'Color del contorno (vacío = el del tema)',show:c=>+c.borde>0||+c.estela>0},
    {k:'sombra',t:'check',label:'Sombra'},{k:'particulas',t:'check',label:'Partículas del tema en el corte'},
    {k:'logo',t:'select',label:'En el medio',opts:[['mascot','Mi mascota'],['name','Mi nombre'],['img','Mi logo (imagen)'],['none','Nada']]},
    {k:'img_logo',t:'image',label:'Mi logo',maxPx:1024,show:c=>c.logo==='img'},
    {k:'h_t',t:'h',label:'Tiempo'},
    {k:'dur',t:'range',label:'Duración',min:0.6,max:3,step:0.1,unit:' s',rerender:true,show:c=>!stgProStyle(c)},
    {k:'corte',t:'range',label:'Punto de corte (la pantalla queda tapada)',min:20,max:80,step:1,unit:' %',rerender:true,show:c=>!stgProStyle(c)},
    {k:'curva',t:'select',label:'Curva',opts:[['io','Suave (acelera y frena)'],['out','Rápida al principio'],['in','Acelera al final'],['back','Con rebote'],['lin','Constante']]},
    {k:'vista',t:'select',label:'Vista previa',opts:[['clasico','Stinger clásico'],['matte','Track Matte: el video de color'],['mascara','Track Matte: la máscara (blanco = escena nueva)'],['lado','Track Matte: lado a lado (lo que va en el archivo)']]}],
  sounds:[['in','Entrada','in','whoosh'],['hit','Corte','click','pop'],['out','Salida','in','swoosh']],
  dur:c=>stgProStyle(c)?stgProElapsed(c):clamp(+c.dur||1.2,0.6,3),
  cues:c=>stgProStyle(c)?[['in',0],['hit',stgCut(c)],['out',stgProTime(c).end]]:
    [['in',0],['hit',Math.max(0,stgCut(c)-0.05)],['out',Math.min(elDur(c)-0.05,stgCut(c)+0.04)]],
  cut:c=>stgCut(c), cutName:(c,fps)=>`_corte${Math.round(stgCut(c)*1000)}ms_f${Math.round(stgCut(c)*fps)}`,
  noLayout:['card','posV','posH','offX','offY','scale','fxSize','fxGlow','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  draw(ctx,W,H,t,c,alpha){ const out=c.stgOut||(c._live&&STG_VISTAS[c.vista])||'classic';   /* las exportaciones normales siempre son el clásico */
    if(out==='sbs'){ const w=Math.floor(W/2); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); ctx.save(); ctx.beginPath(); ctx.rect(0,0,w,H); ctx.clip(); stgFrame(ctx,w,H,t,c,true,'tmColor'); ctx.restore();
      ctx.save(); ctx.translate(w,0); stgFrame(ctx,W-w,H,t,c,true,'matte'); ctx.restore(); return; }
    if(out==='matte'){ ctx.setTransform(1,0,0,1,0,0); stgFrame(ctx,W,H,t,c,true,'matte'); return; }
    kitClear(ctx,W,H,c,alpha); stgFrame(ctx,W,H,t,c,alpha,out); },
  still:c=>stgCut(c), name:c=>'Stinger_'+((STG_FORMAS.find(f=>f[0]===c.forma)||['','Forma'])[1]).replace(/\s+/g,'') };
