
// ---------- v4.1: FORMA DE LA FOTO Y DE LA MASCOTA ----------
// sh = {shape:'circle'|'rounded'|'square'|'hex'|'tri'|'star'|'orig', radius (% para 'rounded'), border, borderColor, borderW (% del tamaño),
//       zoom (1 = llena la forma), ox/oy (% del tamaño, mueve la imagen dentro de la forma), shadow}
const SHAPE_DEF = {shape:'circle', radius:25, border:false, borderColor:'#7B5EF8', borderW:4, zoom:1, ox:0, oy:0, shadow:false};
const SHAPE_NAMES = {circle:'Círculo', rounded:'Cuadrado redondeado', square:'Cuadrado', hex:'Hexágono', tri:'Triángulo', star:'Estrella', orig:'Original (sin recorte)'};
var MASCOT_SHAPE = null;   // forma de la mascota (la pone la app desde Mi perfil, o el .html de OBS)
function shapePath(ctx,sh,cx,cy,d){ const r=d/2; ctx.beginPath();
  switch(sh.shape){
    case 'square': ctx.rect(cx-r,cy-r,d,d); break;
    case 'rounded': ctx.roundRect(cx-r,cy-r,d,d,d*clamp((+sh.radius||0)/100,0,0.5)); break;
    case 'hex': for(let i=0;i<6;i++){ const a=Math.PI/6+i*TAU/6; ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r); } ctx.closePath(); break;
    case 'tri': for(let i=0;i<3;i++){ const a=-Math.PI/2+i*TAU/3; ctx.lineTo(cx+Math.cos(a)*r*1.12,cy+Math.sin(a)*r*1.12+r*0.2); } ctx.closePath(); break;
    case 'star': for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, q=i%2?r*0.52:r*1.04; ctx.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q+r*0.06); } ctx.closePath(); break;
    default: ctx.arc(cx,cy,r,0,TAU); } }
// imagen dentro de la forma, centrada en (cx,cy) con tamaño d. fill(ctx) dibuja algo cuando no hay imagen (iniciales, perrito…)
function drawShaped(ctx,img,cx,cy,d,sh,fill){ sh=Object.assign({},SHAPE_DEF,sh||{}); const z=Math.max(0.2,+sh.zoom||1), ox=(+sh.ox||0)/100*d, oy=(+sh.oy||0)/100*d;
  const put=s=>ctx.drawImage(img,cx-img.width*s/2+ox,cy-img.height*s/2+oy,img.width*s,img.height*s);
  ctx.save();
  if(sh.shape==='orig'){ if(sh.shadow){ ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=d*0.08; ctx.shadowOffsetY=d*0.03; }
    if(img) put(Math.min(d/img.width,d/img.height)*z); else if(fill) fill(ctx); ctx.restore(); return; }
  if(sh.shadow) shapeShadow(ctx,sh,cx,cy,d);
  ctx.save(); shapePath(ctx,sh,cx,cy,d); ctx.clip(); if(img) put(Math.max(d/img.width,d/img.height)*z); else if(fill) fill(ctx); ctx.restore();
  if(sh.border&&+sh.borderW>0){ shapePath(ctx,sh,cx,cy,d); ctx.lineWidth=Math.max(1,d*(+sh.borderW)/100); ctx.strokeStyle=sh.borderColor||'#FFFFFF'; ctx.lineJoin='round'; ctx.stroke(); }
  ctx.restore(); }
// sombra solo por fuera de la forma (no ensucia las zonas transparentes del PNG de la mascota)
function shapeShadow(ctx,sh,cx,cy,d){ const m=ctx.getTransform(), sc=Math.hypot(m.a,m.b)||1, pad=d*0.4, S=Math.ceil((d+2*pad)*sc);
  if(S<4||S>6000) return; const L=new OffscreenCanvas(S,S), x=L.getContext('2d'); x.scale(sc,sc); x.translate(-(cx-d/2-pad),-(cy-d/2-pad));
  x.shadowColor='rgba(0,0,0,.6)'; x.shadowBlur=d*0.1*sc; x.shadowOffsetY=d*0.04*sc; shapePath(x,sh,cx,cy,d); x.fillStyle='#000'; x.fill();
  x.shadowColor='transparent'; x.globalCompositeOperation='destination-out'; shapePath(x,sh,cx,cy,d); x.fill();
  ctx.save(); ctx.translate(cx-d/2-pad,cy-d/2-pad); ctx.scale(1/sc,1/sc); ctx.drawImage(L,0,0); ctx.restore(); }
