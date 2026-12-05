// ---------- v4.3: ALERTA CON DISEÑO PROPIO (editor por evento en la pestaña Alertas) ----------
// Una imagen (PNG / GIF animado / WebM) o la mascota entra con un movimiento (pop, rebote, deslizar, giro, bamboleo, flotar,
// temblor, zoom, caída con rebote), se queda (con su movimiento de reposo) y sale. Debajo (o encima) va el texto con {name}.
// cfg: {kind:'alertx', _ev, _cx:{media, file, fileType, motion, tIn, tHold, tOut, title, tpl, font, cTitle, cText, cName, x, y, size, textPos, plate, particles}, tema, s_*/v_*}
const ALX_MOTIONS = [['pop','Pop'],['bounce','Rebote'],['slide-l','Entra por la izquierda'],['slide-r','Entra por la derecha'],['slide-b','Sube desde abajo'],
  ['spin','Giro'],['wobble','Bamboleo'],['float','Flotar'],['shake','Temblor'],['zoom','Zoom'],['drop','Cae con rebote']];
const ALX_DEF = {on:false, media:'mascot', file:'', fileType:'image', fileName:'', motion:'pop', tIn:0.6, tHold:4, tOut:0.5, title:'', tpl:'', font:'Rajdhani',
  cTitle:'#FFD54F', cText:'#FFFFFF', cName:'plat', x:50, y:50, size:34, textPos:'below', plate:true, particles:true, tsize:100};
var ALX_SRC = {};            // clave del archivo → data URL (la app y el .html de OBS lo rellenan)
const ALX_GIF = {}, ALX_VID = {};
function alxEaseBounce(x){ const n=7.5625, d=2.75; if(x<1/d) return n*x*x; if(x<2/d) return n*(x-=1.5/d)*x+0.75; if(x<2.5/d) return n*(x-=2.25/d)*x+0.9375; return n*(x-=2.625/d)*x+0.984375; }
function alxTimes(cx){ const i=Math.max(0.1,+cx.tIn||0.6), h=Math.max(0.3,+cx.tHold||4), o=Math.max(0.1,+cx.tOut||0.5); return {in:i, hold:h, out:o, D:i+h+o}; }
// GIF animado: se decodifica con ImageDecoder (Chromium/OBS) en fotogramas; mientras tanto se dibuja como imagen fija
function alxGif(key){ const g=ALX_GIF[key]; if(g) return g; const st=ALX_GIF[key]={frames:[],total:0,ready:false};
  try{ const url=ALX_SRC[key]; if(!url||typeof ImageDecoder==='undefined') return st;
    fetch(url).then(r=>r.arrayBuffer()).then(async buf=>{ const dec=new ImageDecoder({data:buf,type:'image/gif'}); await dec.tracks.ready; const n=dec.tracks.selectedTrack.frameCount;
      for(let i=0;i<n;i++){ const {image}=await dec.decode({frameIndex:i}); const d=Math.max(0.02,(image.duration||100000)/1e6); st.frames.push({img:image,t0:st.total,d}); st.total+=d; } st.ready=true; }).catch(()=>{}); }catch(e){}
  return st; }
// WebM / MP4: un <video> en bucle, sin sonido (el sonido es el de la alerta)
let alxPlayVideo = video=>video.play().catch(()=>{});
function alxVid(key){ if(ALX_VID[key]) return ALX_VID[key]; let v=null;
  try{ const url=ALX_SRC[key]; if(url&&typeof document!=='undefined'){ v=document.createElement('video'); v.muted=true; v.loop=true; v.playsInline=true; v.src=url; alxPlayVideo(v); } }catch(e){}
  return ALX_VID[key]=v; }
// lo que se dibuja: {draw(ctx,cx,cy,h,t), ar (ancho/alto)}
function alxMedia(cx){
  if(cx.media==='file'&&cx.file){
    if(cx.fileType==='video'){ const v=alxVid(cx.file); if(v&&v.videoWidth) return {ar:v.videoWidth/v.videoHeight, draw:(x,X,Y,h)=>{ const w=h*v.videoWidth/v.videoHeight; try{ x.drawImage(v,X-w/2,Y-h/2,w,h); }catch(e){} }}; return null; }
    if(cx.fileType==='gif'){ const g=alxGif(cx.file), im=ASSET_IMGS[cx.file];
      if(g.ready&&g.frames.length){ const f0=g.frames[0].img, ar=(f0.displayWidth||f0.codedWidth)/(f0.displayHeight||f0.codedHeight);
        return {ar, draw:(x,X,Y,h,t)=>{ const tt=((t%g.total)+g.total)%g.total; let f=g.frames[0]; for(const fr of g.frames){ if(tt>=fr.t0) f=fr; else break; } const w=h*ar; try{ x.drawImage(f.img,X-w/2,Y-h/2,w,h); }catch(e){} }}; }
      if(im&&im.width) return {ar:im.width/im.height, draw:(x,X,Y,h)=>{ const w=h*im.width/im.height; x.drawImage(im,X-w/2,Y-h/2,w,h); }}; return null; }
    const im=ASSET_IMGS[cx.file]; if(im&&im.width) return {ar:im.width/im.height, draw:(x,X,Y,h)=>{ const w=h*im.width/im.height; x.drawImage(im,X-w/2,Y-h/2,w,h); }}; return null; }
  if(cx.media==='none') return null;
  const ar=mascotImg&&mascotImg.width?Math.min(1.3,mascotImg.width/mascotImg.height):0.9;
  return {ar, draw:(x,X,Y,h,t)=>drawMascot(x,X,Y+h/2,h,t,'peek')}; }
// movimiento: entrada, reposo y salida → {dx, dy, sc, rot, a}
function alxMove(m,t,tm,W,H,u,box){ const pi=clamp(t/tm.in), po=clamp((t-tm.in-tm.hold)/tm.out), h=Math.max(0,t-tm.in), inHold=t>=tm.in&&po<=0;
  let dx=0, dy=0, sc=1, rot=0, a=1;
  const offL=-(box.x+box.w*0.6), offR=W-box.x+box.w*0.6, offB=H-box.y+box.h*0.6, offT=-(box.y+box.h*0.8);
  switch(m){
    case 'bounce': sc=alxEaseBounce(pi); if(inHold) dy=-Math.abs(Math.sin(h*3.6))*16*u*Math.max(0.35,1-h*0.15); break;
    case 'slide-l': dx=offL*(1-easeOutBack(pi)); break;
    case 'slide-r': dx=offR*(1-easeOutBack(pi)); break;
    case 'slide-b': dy=offB*(1-easeOutBack(pi)); break;
    case 'spin': rot=(1-easeIO(pi))*TAU*1.5; sc=easeOutBack(pi); break;
    case 'wobble': sc=easeOutBack(pi); if(t>=tm.in) rot=Math.sin(h*5.5)*0.09*Math.max(0.4,1-h*0.12); break;
    case 'float': a=easeIO(pi); dy=(1-easeIO(pi))*60*u+(t>=tm.in?Math.sin(h*2.2)*14*u:0); break;
    case 'shake': sc=easeOutBack(pi); if(inHold){ const ph=h%2.2; if(ph<0.6){ const e=1-ph/0.6; dx=(hr(Math.floor(t*40),71)-0.5)*20*u*e; rot=(hr(Math.floor(t*40),72)-0.5)*0.08*e; } } break;
    case 'zoom': sc=lerp(3,1,easeIO(pi)); a=easeIO(pi); break;
    case 'drop': dy=offT*(1-alxEaseBounce(pi)); break;
    default: sc=easeOutBack(pi);
  }
  if(inHold&&!['bounce','wobble','float','shake'].includes(m)) sc*=1+0.018*Math.sin(h*3.4);   // respiración suave: nunca congelada
  if(po>0){ const e=easeIO(po);
    if(m==='slide-l') dx=offL*e; else if(m==='slide-r') dx=offR*e; else if(m==='slide-b') dy=offB*e; else if(m==='drop') dy=(H-box.y+box.h)*e*e;
    else if(m==='zoom'){ sc*=1+e*1.5; a*=1-e; } else if(m==='spin'){ rot+=e*TAU; sc*=1-e; } else if(m==='float'){ dy-=e*80*u; a*=1-e; } else { sc*=1-easeIO(po)*0.9; a*=1-e; } }
  return {dx,dy,sc:Math.max(0,sc),rot,a:clamp(a)}; }
// texto de la plantilla con el nombre resaltado: devuelve trozos [{s, name}]
function alxParts(tpl,ev){ const out=[]; String(tpl||'').split(/(\{(?:name|user|amount|months|message|count|viewers)\})/).forEach(p=>{
  const m=/^\{(\w+)\}$/.exec(p); if(!m){ if(p) out.push({s:p}); return; } const k=m[1];
  if(k==='name'||k==='user') out.push({s:shortName(ev.user||'Alguien',22),name:true}); else if(k==='message') out.push({s:String(ev.message||'').slice(0,90)});
  else out.push({s:String(k==='months'?(ev.months??''):(ev.amount??''))}); }); return out; }
function drawAlertX(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha);
  const cx=Object.assign({},ALX_DEF,c._cx||{}), ev=c._ev||{user:'Pepito',kind:'follow',platform:'tw'}, tm=alxTimes(cx); if(t>=tm.D) return;
  const vert=c._vert!==undefined?!!c._vert:H>W, u=Math.min(W,H)/1080, mh=Math.min(W,H)*clamp(+cx.size||34,5,95)/100;
  const med=alxMedia(cx), mw=med?mh*med.ar:0, F=`"${cx.font||'Rajdhani'}", Inter, sans-serif`, acc=cx.cName==='plat'?(PLAT_ACC[ev.platform]||'#7B5EF8'):(cx.cName||'#7B5EF8');
  // texto
  const TY=c._type||ALERT_TYPES[ev.kind]||ALERT_TYPES.follow, title=String(cx.title||TY.title||'').toUpperCase(), tpl=cx.tpl||String(TY.text||'').replace(/\{user\}/g,'{name}');
  const ts=Math.max(0.5,(+cx.tsize||100)/100), fsT=30*u*ts, fs=40*u*ts, maxW=Math.min(W*0.86,Math.max(mw*1.5,620*u*ts)), parts=alxParts(tpl,ev);
  ctx.font=`800 ${fs}px ${F}`; const lines=[[]]; let lw=0;
  parts.forEach(p=>{ p.s.split(/(\s+)/).filter(Boolean).forEach(wd=>{ const w=ctx.measureText(wd).width; if(/^\s+$/.test(wd)){ if(lw>0){ lines[lines.length-1].push({s:' ',w,name:p.name}); lw+=w; } return; }
    if(lw+w>maxW&&lw>0){ lines.push([]); lw=0; } lines[lines.length-1].push({s:wd,w,name:p.name}); lw+=w; }); });
  const L2=lines.slice(0,3).map(l=>{ while(l.length&&l[l.length-1].s===' ') l.pop(); return l; }), tw=Math.max(...L2.map(l=>l.reduce((a,b)=>a+b.w,0)),title?(ctx.font=`800 ${fsT}px ${F}`,ctx.measureText(title).width):0);
  const showT=cx.textPos!=='none', th=showT?(title?fsT*1.25:0)+L2.length*fs*1.15+24*u:0, padX=28*u;
  const boxW=Math.max(mw,showT?tw+padX*2:0), boxH=mh+(showT?th+14*u:0);
  const X=W*clamp(+cx.x,0,100)/100, Y=H*clamp(+cx.y,0,100)/100, box={x:X-boxW/2,y:Y-boxH/2,w:boxW,h:boxH};
  const M=alxMove(cx.motion,t,tm,W,H,u,box); if(M.a<=0.003||M.sc<=0.003) return;
  const T=cx.particles!==false&&c.tema&&c.tema!=='none'?THEMES[c.tema]:null;
  if(T){ ctx.save(); ctx.globalAlpha=M.a*(1-clamp((t-tm.in-tm.hold)/tm.out)); themeBack(ctx,T,kitG(box.x+M.dx,box.y+M.dy,box.w,box.h,u*1.3,t,[tm.in*0.8,null],c,1)); ctx.restore(); }
  ctx.save(); ctx.globalAlpha=M.a; ctx.translate(X+M.dx,Y+M.dy); ctx.rotate(M.rot); ctx.scale(M.sc,M.sc);
  const top=-boxH/2, medY=cx.textPos==='above'?top+th+14*u+mh/2:top+mh/2;
  if(med){ ctx.save(); ctx.shadowColor='rgba(0,0,0,.35)'; ctx.shadowBlur=18*u; ctx.shadowOffsetY=6*u; med.draw(ctx,0,medY,mh,t); ctx.restore(); }
  if(showT){ const ty0=cx.textPos==='above'?top:top+mh+14*u, ta=clamp((t-tm.in*0.6)/0.35);
    ctx.save(); ctx.globalAlpha*=ta;
    if(cx.plate!==false){ ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=16*u; ctx.shadowOffsetY=5*u; rr(ctx,-(tw/2+padX),ty0,tw+padX*2,th,18*u); ctx.fillStyle='rgba(16,12,28,.88)'; ctx.fill(); ctx.restore();
      rr(ctx,-(tw/2+padX),ty0,tw+padX*2,th,18*u); ctx.lineWidth=3*u; ctx.strokeStyle=rgba(acc,0.9); ctx.stroke(); }
    ctx.textBaseline='alphabetic'; ctx.textAlign='left'; let yy=ty0+12*u;
    const shadow=()=>{ if(cx.plate===false){ ctx.shadowColor='rgba(0,0,0,.85)'; ctx.shadowBlur=8*u; ctx.shadowOffsetY=2*u; } };
    if(title){ yy+=fsT; ctx.font=`800 ${fsT}px ${F}`; ctx.fillStyle=cx.cTitle||'#FFD54F'; shadow(); ctx.fillText(title,-ctx.measureText(title).width/2,yy); yy+=fsT*0.25; }
    ctx.font=`800 ${fs}px ${F}`; L2.forEach(l=>{ yy+=fs*1.12; const w=l.reduce((a,b)=>a+b.w,0); let px=-w/2; l.forEach(p=>{ ctx.fillStyle=p.name?acc:(cx.cText||'#FFFFFF'); shadow(); ctx.fillText(p.s,px,yy); px+=p.w; }); });
    ctx.restore(); }
  ctx.restore(); }
ELEMENTS.alertx = { label:'Alerta con diseño propio', tab:'alertas',
  sounds:[['in','Entrada','in'],['hit','Golpe','click'],['big','Golpe extra','bell']],
  dur:c=>alxTimes(Object.assign({},ALX_DEF,c._cx||{})).D,
  cues(c){ const tm=alxTimes(Object.assign({},ALX_DEF,c._cx||{})); return [['in',0.02],['hit',Math.max(0.05,tm.in*0.8)],['big',tm.in+0.4]]; },
  bboxT(c){ const tm=alxTimes(Object.assign({},ALX_DEF,c._cx||{})); return [0.3,0.6,0.9].map(f=>tm.in+tm.hold*f); },
  draw:drawAlertX, still:c=>{ const tm=alxTimes(Object.assign({},ALX_DEF,c._cx||{})); return tm.in+Math.min(1,tm.hold/2); },
  idle(c){ const tm=alxTimes(Object.assign({},ALX_DEF,c._cx||{})); return [tm.in+0.4, tm.in+tm.hold]; },
  name:c=>`Alerta_${(c._ev&&c._ev.kind)||'follow'}` };
