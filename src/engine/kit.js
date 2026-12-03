
// ---------- KIT DE DIBUJO común para las pestañas nuevas (Stream, QR, Redes, Rótulos, Contador, Intros, Finales) ----------
// Imágenes de los archivos guardados (portadas, iconos…) por clave, y datos en vivo de Streamer.bot (solo en OBS).
var ASSET_IMGS = {};
// v4.9.1: imágenes ANIMADAS (GIF / APNG / WebP): todos los fotogramas con su tiempo (ImageDecoder). imgOf(k) devuelve el fotograma
// del instante IMG_T (lo pone elDraw con el tiempo del elemento: vista previa, OBS y videos dan lo mismo). Sin ImageDecoder: el primero.
var ASSET_ANIM = {}; var IMG_T = 0;
function imgOf(k){ if(!k) return null; const A=ASSET_ANIM[k]; if(A&&A.frames.length>1){ const m=(((IMG_T||0)*1000)%A.total+A.total)%A.total; let i=0, acc=0; while(i<A.frames.length-1&&acc+A.durs[i]<=m){ acc+=A.durs[i]; i++; } return A.frames[i]; } return ASSET_IMGS[k]||null; }
async function animDecode(url,maxPx){ if(typeof ImageDecoder==='undefined'||!url) return null; const mt=/^data:([^;,]+)/.exec(url), type=mt?mt[1]:''; if(!/image\/(gif|webp|png|apng)/.test(type)) return null;
  try{ if(!(await ImageDecoder.isTypeSupported(type))) return null; const buf=await (await fetch(url)).arrayBuffer(), dec=new ImageDecoder({data:buf,type}); await dec.tracks.ready; const tr=dec.tracks.selectedTrack;
    if(!tr||tr.frameCount<2){ dec.close(); return null; } const n=Math.min(tr.frameCount,400), frames=[], durs=[]; let s=1;
    for(let i=0;i<n;i++){ const {image}=await dec.decode({frameIndex:i}); const w=image.displayWidth, h=image.displayHeight;
      if(i===0) s=Math.min(1,(maxPx||1024)/Math.max(w,h),Math.sqrt(160e6/(n*w*h)));   /* tope de memoria: ~160 Mpx entre todos los fotogramas */
      const cv=new OffscreenCanvas(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))); cv.getContext('2d').drawImage(image,0,0,cv.width,cv.height); durs.push(Math.max(20,(image.duration||100000)/1000)); image.close(); frames.push(cv); }
    dec.close(); return {frames,durs,total:durs.reduce((a,b)=>a+b,0)}; }
  catch(e){ return null; } }
async function animLoad(k,url,maxPx){ if(!k||ASSET_ANIM[k]!==undefined) return ASSET_ANIM[k]; ASSET_ANIM[k]=null; const a=await animDecode(url,maxPx); if(a) ASSET_ANIM[k]=a; return a; }
var LIVE = {last:{}, goal:null};
// paleta: con tema usa sus colores; sin tema, los de tu marca sobre tarjeta oscura o clara
function palOf(c){ const light=c.card==='light', brand=c.brand||'#7B5EF8', brand2=c.brand2||'#6B3FA0', T=c.tema&&c.tema!=='none'?THEMES[c.tema]:null;
  if(!T) return {T:null, light, bg:light?'#FFFFFF':'#15121D', bg2:light?'#F1EEF7':'#241E33', ink:light?'#15121D':'#FFFFFF', mute:light?'#5A5466':'#C9C2D9', acc:brand, acc2:brand2, outline:[brand,brand2]};
  return {T, light, bg:light?(T.card0Light||'#FFFFFF'):T.card0, bg2:mix(light?(T.card0Light||'#FFFFFF'):T.card0,T.flash,0.12), ink:light?'#15121D':T.ink, mute:light?'#4A4458':T.mute,
    acc:light?([T.flash,T.done,(T.grad&&T.grad[0]||[])[1],'#3A2E6E'].find(x=>x&&lum(x)<0.55)):(lum(T.flash)>0.25?T.flash:T.done), acc2:T.done, outline:T.outline||[T.flash]}; }
// tema con croma: colores que se apartan del color de fondo en MP4
function themeFor(c,alpha){ const key=(!alpha&&c.bg&&c.bg!=='alpha')?(c.bg==='custom'?c.bgc:c.bg):null; let T=c.tema&&c.tema!=='none'&&THEMES[c.tema]?THEMES[c.tema]:null;
  if(T&&key&&/^#[0-9a-f]{6}$/i.test(key)) T=chromaSafe(c.tema,T,key); return T; }
function kitClear(ctx,W,H,c,alpha){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); if(!alpha&&c.bg&&c.bg!=='alpha'){ ctx.fillStyle=c.bg==='custom'?c.bgc:c.bg; ctx.fillRect(0,0,W,H); } }
// geometría que entienden los efectos de los temas (como la tarjeta de Suscripción): caja + "golpes" (beats)
const kitG = (x,y,w,h,k,t,beats,c,op)=>({x,y,cardW:w,cardH:h,cx:x+w/2,cy:y+h/2,k,op:op??1,t,tl:{click:beats[0]??0.4,bellT:beats[1]??null},F:`"${c.font||'Rajdhani'}", Inter, sans-serif`,c,bcx:x,bellX:x+w/2});
// panel con el tema: fondo, barrido de color tras el primer golpe, borde y decoración. r = radio de las esquinas
function kitPanel(ctx,c,G,T,P,r,opts){ opts=opts||{}; const {x,y,cardW:w,cardH:h,k,t,tl}=G;
  const tp=T?easeIO(clamp((t-tl.click)/(T.sweep||0.7))):0, tb=T&&tl.bellT!=null?easeIO(clamp((t-tl.bellT)/(T.sweep||0.7))):0;
  ctx.save(); if(opts.shadow!==false){ ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=24*k; ctx.shadowOffsetY=8*k; }
  rr(ctx,x,y,w,h,r); ctx.fillStyle=P.bg; ctx.fill(); ctx.restore();
  // el barrido del tema recorta con forma de píldora: se le da una píldora más ancha que cubra toda la tarjeta
  if (T && opts.sweep!==false && !P.light){ ctx.save(); rr(ctx,x,y,w,h,r); ctx.clip(); themeCard(ctx,T,Object.assign({},G,{op:1,x:x-h,cardW:w+2*h,cardH:h}),tp*(opts.sweepMax??1),tb); ctx.restore(); }
  ctx.save(); rr(ctx,x,y,w,h,r); ctx.lineWidth=(opts.lineW||2.4)*k; const og=ctx.createLinearGradient(x,y,x+w,y+h); P.outline.forEach((col,i,a)=>og.addColorStop(i/Math.max(1,a.length-1),col));
  ctx.strokeStyle=og; ctx.globalAlpha=T?clamp(0.45+tp):0.9; ctx.stroke(); ctx.restore();
  if (T && opts.deco!==false){ ctx.save(); themeLayer(ctx,(T.deco||[]).filter(n=>n!=='lights'),FX_DECO,T,Object.assign({},G,{op:1}),tp); ctx.restore(); }
  return tp; }
// texto que cabe: reduce el tamaño hasta que entra en maxW (y si no, recorta con "…")
function fitText(ctx,txt,maxW,size,weight,F,min){ txt=String(txt??''); let s=size; ctx.font=`${weight} ${s}px ${F}`;
  while(ctx.measureText(txt).width>maxW && s>(min||size*0.55)){ s*=0.94; ctx.font=`${weight} ${s}px ${F}`; }
  while(ctx.measureText(txt).width>maxW && txt.length>2) txt=txt.slice(0,-2)+'…'; return {txt,size:s}; }
// entrada / salida estándar de un elemento: 0→1 al entrar, 1→0 al salir
const kitIn = (t,d=0.5)=>easeOutBack(clamp(t/d)), kitOut = (t,D,d=0.45)=>easeIO(clamp((t-(D-d))/d));
// iconitos genéricos para los elementos de Stream
const KIT_ICONS = {
  water(ctx,s,col,t){ ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(0,-s); ctx.bezierCurveTo(s*0.6,-s*0.1,s*0.75,s*0.6,0,s*0.65); ctx.bezierCurveTo(-s*0.75,s*0.6,-s*0.6,-s*0.1,0,-s); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-s*0.22,s*0.12,s*0.1,s*0.2,0.3,0,TAU); ctx.fill(); },
  stretch(ctx,s,col,t){ ctx.strokeStyle=col; ctx.lineWidth=s*0.16; ctx.lineCap='round'; const a=Math.sin(t*3)*0.25;
    ctx.beginPath(); ctx.arc(0,-s*0.62,s*0.2,0,TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0,-s*0.4); ctx.lineTo(0,s*0.25); ctx.moveTo(0,s*0.25); ctx.lineTo(-s*0.35,s*0.85); ctx.moveTo(0,s*0.25); ctx.lineTo(s*0.35,s*0.85);
    ctx.moveTo(0,-s*0.25); ctx.lineTo(-s*0.6,-s*(0.75+a)); ctx.moveTo(0,-s*0.25); ctx.lineTo(s*0.6,-s*(0.75-a)); ctx.stroke(); },
  coffee(ctx,s,col,t){ ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=s*0.14; ctx.lineJoin='round'; rr(ctx,-s*0.55,-s*0.2,s*0.85,s*0.8,s*0.12); ctx.fill();
    ctx.beginPath(); ctx.arc(s*0.32,s*0.18,s*0.22,-Math.PI/2,Math.PI/2); ctx.stroke(); ctx.lineWidth=s*0.08; ctx.globalAlpha*=0.8;
    for(const d of [-0.3,0,0.3]){ ctx.beginPath(); for(let i=0;i<=8;i++){ const yy=-s*0.35-i*s*0.07, xx=d*s+Math.sin(i*0.9+t*4+d*5)*s*0.06; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy); } ctx.stroke(); } },
  chat(ctx,s,col){ ctx.fillStyle=col; rr(ctx,-s*0.8,-s*0.6,s*1.6,s*1.05,s*0.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s*0.35,s*0.4); ctx.lineTo(-s*0.55,s*0.85); ctx.lineTo(0,s*0.42); ctx.fill(); },
  star(ctx,s,col){ ctx.save(); ctx.scale(s/10,s/10); SHAPES.star5(ctx,1,col); ctx.restore(); },
  question(ctx,s,col){ ctx.fillStyle=col; ctx.font=`900 ${s*1.6}px Inter, sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('?',0,s*0.08); }
};
