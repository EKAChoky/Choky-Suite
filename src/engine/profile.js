
// ---------- MI PERFIL: redes, iconos genéricos y mascota (dibujados en código, originales: sin logos) ----------
// Tipos de red: color de barra, color de texto, color del círculo del icono y su dibujo (formas genéricas, no logotipos).
const NET_TYPES = {
  yt:{label:'YouTube', bar:'#FF0033', text:'#FFFFFF', icon:'#FF0033', glyph:'play'},
  tw:{label:'Twitch', bar:'#9146FF', text:'#FFFFFF', icon:'#9146FF', glyph:'chat'},
  kick:{label:'Kick', bar:'#53FC18', text:'#0B0B0B', icon:'#0B0B0B', glyph:'k', glyphCol:'#53FC18'},
  tt:{label:'TikTok', bar:'#000000', text:'#FFFFFF', icon:'#111111', glyph:'note'},
  ig:{label:'Instagram', bar:'#FFFFFF', text:'#1A1A1A', icon:'#E1306C', glyph:'camera'},
  discord:{label:'Discord', bar:'#5865F2', text:'#FFFFFF', icon:'#5865F2', glyph:'pad'},
  linktree:{label:'Linktree', bar:'#43E55E', text:'#0B1F0E', icon:'#0B1F0E', glyph:'link', glyphCol:'#43E55E'},
  x:{label:'X', bar:'#000000', text:'#FFFFFF', icon:'#000000', glyph:'x'},
  web:{label:'Web', bar:'#7B5EF8', text:'#FFFFFF', icon:'#7B5EF8', glyph:'globe'}
};
const PROFILE_DEFAULT = { name:'Choky', colors:['#6B3FA0','#7B5EF8'], mascot:'', nets:[
  {type:'yt', handle:'@iChokyTV', url:'https://youtube.com/@iChokyTV', on:true},
  {type:'tw', handle:'ichokytv', url:'https://twitch.tv/ichokytv', on:true},
  {type:'kick', handle:'kick.com/ichokytv', url:'https://kick.com/ichokytv', on:true},
  {type:'tt', handle:'@ichokytv', url:'https://www.tiktok.com/@ichokytv', on:true},
  {type:'ig', handle:'@ichokytv_clips', url:'https://www.instagram.com/ichokytv_clips', on:true},
  {type:'linktree', handle:'linktr.ee/ELChoky', url:'https://linktr.ee/ELChoky', on:true},
  {type:'discord', handle:'discord.gg/JMsqCVeQXm', url:'https://discord.gg/JMsqCVeQXm', on:true}
]};
// colores de una red (los propios de la fila mandan sobre los del tipo)
function netStyle(n){ const T=NET_TYPES[n&&n.type]||NET_TYPES.web; return {label:T.label, bar:n.bar||T.bar, text:n.text||T.text, icon:n.iconBg||T.icon, glyph:T.glyph, glyphCol:n.glyphCol||T.glyphCol||'#FFFFFF'}; }

// Icono de red: círculo de color + dibujo genérico blanco. img = icono propio subido (se recorta en círculo).
function drawNetIcon(ctx, n, cx, cy, r, img){
  const S=netStyle(n); ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,r,0,TAU); ctx.fillStyle=S.icon; ctx.fill();
  if (img){ ctx.clip(); const s=Math.max(2*r/img.width,2*r/img.height); ctx.drawImage(img,cx-img.width*s/2,cy-img.height*s/2,img.width*s,img.height*s); ctx.restore(); return; }
  ctx.translate(cx,cy); const u=r/10, g=S.glyphCol; ctx.fillStyle=g; ctx.strokeStyle=g; ctx.lineCap='round'; ctx.lineJoin='round';
  const G = {
    play(){ ctx.beginPath(); ctx.moveTo(-2.6*u,-4.2*u); ctx.lineTo(4.6*u,0); ctx.lineTo(-2.6*u,4.2*u); ctx.closePath(); ctx.fill(); },
    chat(){ ctx.lineWidth=1.3*u; rr(ctx,-5*u,-4.2*u,10*u,7*u,2*u); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-2*u,2.8*u); ctx.lineTo(-3.4*u,5.4*u); ctx.lineTo(0.4*u,2.8*u); ctx.fill();
      [-2.3,0,2.3].forEach(d=>{ ctx.beginPath(); ctx.arc(d*u,-0.7*u,0.85*u,0,TAU); ctx.fill(); }); },
    k(){ ctx.font=`900 ${11*u}px Inter, sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('K',0.2*u,0.6*u); },
    note(){ ctx.beginPath(); ctx.ellipse(-2.4*u,3.4*u,2.4*u,1.9*u,-0.4,0,TAU); ctx.ellipse(3.4*u,2.2*u,2.4*u,1.9*u,-0.4,0,TAU); ctx.fill();
      ctx.lineWidth=1.3*u; ctx.beginPath(); ctx.moveTo(-0.2*u,3.2*u); ctx.lineTo(-0.2*u,-4.6*u); ctx.lineTo(5.6*u,-5.8*u); ctx.lineTo(5.6*u,2*u); ctx.stroke();
      ctx.lineWidth=1.8*u; ctx.beginPath(); ctx.moveTo(-0.2*u,-3.6*u); ctx.lineTo(5.6*u,-4.8*u); ctx.stroke(); },
    camera(){ ctx.lineWidth=1.4*u; rr(ctx,-5.2*u,-3.4*u,10.4*u,8*u,2*u); ctx.stroke(); ctx.fillRect(-2.6*u,-5*u,5.2*u,1.8*u);
      ctx.beginPath(); ctx.arc(0,0.6*u,2.4*u,0,TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(3.3*u,-1.6*u,0.6*u,0,TAU); ctx.fill(); },
    pad(){ ctx.beginPath(); ctx.moveTo(-5.6*u,-2.6*u); ctx.quadraticCurveTo(0,-4.6*u,5.6*u,-2.6*u); ctx.quadraticCurveTo(7.4*u,2.6*u,5.8*u,4.2*u); ctx.quadraticCurveTo(4.4*u,5*u,3*u,2.4*u);
      ctx.lineTo(-3*u,2.4*u); ctx.quadraticCurveTo(-4.4*u,5*u,-5.8*u,4.2*u); ctx.quadraticCurveTo(-7.4*u,2.6*u,-5.6*u,-2.6*u); ctx.fill();
      ctx.fillStyle=S.icon; [[-2.2,-0.2],[2.2,-0.2]].forEach(([a,b])=>{ ctx.beginPath(); ctx.arc(a*u,b*u,1.1*u,0,TAU); ctx.fill(); }); },
    link(){ ctx.lineWidth=1.5*u; ctx.save(); ctx.rotate(-Math.PI/4); rr(ctx,-5.6*u,-1.9*u,6.4*u,3.8*u,1.9*u); ctx.stroke(); rr(ctx,-0.8*u,-1.9*u,6.4*u,3.8*u,1.9*u); ctx.stroke(); ctx.restore(); },
    x(){ ctx.lineWidth=1.6*u; ctx.beginPath(); ctx.moveTo(-4*u,-4*u); ctx.lineTo(4*u,4*u); ctx.moveTo(4*u,-4*u); ctx.lineTo(-4*u,4*u); ctx.stroke(); },
    globe(){ ctx.lineWidth=1.2*u; ctx.beginPath(); ctx.arc(0,0,5*u,0,TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0,0,2.2*u,5*u,0,0,TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5*u,0); ctx.lineTo(5*u,0); ctx.stroke(); }
  };
  (G[S.glyph]||G.globe)(); ctx.restore();
}

// Mascota: si hay imagen propia (PNG transparente) se usa; si no, un perrito original dibujado en código.
// (cx, by) = centro abajo; s = alto aprox. en px; t = segundos (orejas y lengua se mueven); pose: 'peek' (asoma con patitas) | 'head'
var mascotImg = null;
// v4.7: mascota real por partes (la perrita): cuerpo + pata que saluda (gira alrededor de su articulación) y respiración suave
var mascotParts = null;   // {body, paw, px, py, w, h}
function mascotSetParts(body,paw,piv){ const w=body.width, h=body.height, c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
  const x=c.getContext('2d'); x.drawImage(body,0,0); x.drawImage(paw,0,0); mascotParts={body,paw,px:+(piv||[])[0]||w*0.3,py:+(piv||[])[1]||h,w,h}; mascotImg=c; }
// D = {mascot: dataURL de una imagen fija} | {mascotParts: {body, paw, piv}} | {} (la dibujada). Nunca falla en silencio: sin imagen → la dibujada.
async function mascotLoad(D){ D=D||{}; const L=s=>new Promise(r=>{ if(!s) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src=s; });
  const P=D.mascotParts; if(P&&P.body&&P.paw){ const [b,p]=await Promise.all([L(P.body),L(P.paw)]); if(b&&p){ mascotSetParts(b,p,P.piv); return true; } }
  mascotParts=null; mascotImg=await L(D.mascot); return !!mascotImg||!D.mascot; }
// saludo de la pata: ráfagas de ~1,5 s cada 3,6 s (sube un poco y se mueve de lado a lado); 0 en reposo
function mascotWave(t){ const P=3.6, q=(((t-0.5)%P)+P)%P; if(q>=1.5) return 0; const e=Math.sin(Math.PI*q/1.5); return e*(0.10+0.17*Math.sin(TAU*q*2.2)); }
// saltito suave mientras saluda (sin picos: la envolvente al cuadrado)
function mascotHop(t){ const P=3.6, q=(((t-0.5)%P)+P)%P; if(q>=1.5) return 0; const e=Math.sin(Math.PI*q/1.5); return 0.12*e*e; }
function drawMascot(ctx, cx, by, s, t, pose){
  const sh=typeof MASCOT_SHAPE!=='undefined'?MASCOT_SHAPE:null;
  if(sh&&(sh.shape!=='orig'||sh.shadow||+sh.zoom!==1||+sh.ox||+sh.oy)){ const d=s*0.95;
    if(sh.shape==='orig'&&mascotImg){ drawShaped(ctx,mascotImg,cx,by-s/2,s,sh); return; }
    drawShaped(ctx,mascotImg,cx,by-d/2,d,sh,x2=>{ x2.save(); x2.translate(cx,by-d/2); const z=+sh.zoom||1; x2.scale(z,z); x2.translate(-cx+(+sh.ox||0)/100*d,-(by-d/2)+(+sh.oy||0)/100*d); drawMascotRaw(x2,cx,by-d*0.02,d*1.05,t,'head'); x2.restore(); }); return; }
  drawMascotRaw(ctx,cx,by,s,t,pose); }
function drawMascotRaw(ctx, cx, by, s, t, pose){
  t=t||0; ctx.save();
  if (mascotParts){ const P=mascotParts, r=Math.min(s/P.h, s*1.3/P.w), w=P.w*r, h=P.h*r, br=Math.sin(TAU*t/3.6), wv=mascotWave(t), hop=mascotHop(t);
    // respira (se estira un poco hacia arriba, apoyada abajo) y da un saltito mientras saluda
    const sy=1+0.012*br+0.03*hop, sx=1-0.005*br-0.012*hop; ctx.translate(cx,by); ctx.scale(sx,sy); ctx.translate(-w/2,-h); ctx.scale(r,r);
    ctx.drawImage(P.body,0,0); ctx.translate(P.px,P.py); ctx.rotate(wv); ctx.translate(-P.px,-P.py); ctx.drawImage(P.paw,0,0); ctx.restore(); return; }
  if (mascotImg){ const r=Math.min(s/mascotImg.height, s*1.3/mascotImg.width); const w=mascotImg.width*r, h=mascotImg.height*r;
    ctx.drawImage(mascotImg, cx-w/2, by-h, w, h); ctx.restore(); return; }
  const u=s/100, fur='#C98A4B', dark='#7A4A22', light='#F4DDB8', band='#7B5EF8';
  ctx.translate(cx, by); ctx.lineJoin='round'; ctx.lineCap='round';
  const ol=(w)=>{ ctx.lineWidth=w*u; ctx.strokeStyle='rgba(40,20,8,.9)'; ctx.stroke(); };
  // cuello (sin trazo abajo) + pañuelo
  ctx.beginPath(); ctx.moveTo(-26*u,0); ctx.quadraticCurveTo(-24*u,-22*u,0,-24*u); ctx.quadraticCurveTo(24*u,-22*u,26*u,0); ctx.fillStyle=fur; ctx.fill(); ol(2.5);
  ctx.beginPath(); ctx.moveTo(-25*u,-19*u); ctx.quadraticCurveTo(0,-9*u,25*u,-19*u); ctx.lineTo(3*u,-1*u); ctx.quadraticCurveTo(0,1*u,-3*u,-1*u); ctx.closePath(); ctx.fillStyle=band; ctx.fill(); ol(2);
  // cabeza: orejas caídas (de perro) a los lados, hocico alargado
  const hy=-60*u, wag=Math.sin(t*6)*0.08;
  ctx.beginPath(); ctx.ellipse(0,hy,32*u,30*u,0,0,TAU); ctx.fillStyle=fur; ctx.fill(); ol(3);
  [-1,1].forEach(d=>{ ctx.save(); ctx.translate(d*27*u,hy-20*u); ctx.rotate(d*(0.22+wag)); ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(d*16*u,2*u,d*18*u,30*u,d*10*u,42*u);
    ctx.bezierCurveTo(d*4*u,48*u,-d*6*u,40*u,-d*4*u,22*u); ctx.closePath(); ctx.fillStyle=dark; ctx.fill(); ol(2.5); ctx.restore(); });
  ctx.beginPath(); ctx.ellipse(0,hy+13*u,19*u,15*u,0,0,TAU); ctx.fillStyle=light; ctx.fill(); ol(1.6);
  ctx.beginPath(); ctx.ellipse(10*u,hy-14*u,8*u,9*u,0.3,0,TAU); ctx.fillStyle=dark; ctx.globalAlpha=.55; ctx.fill(); ctx.globalAlpha=1; // mancha en un ojo
  // ojos (parpadean de vez en cuando)
  const blink=(((t+1.2)%3.7)<0.12)?0.15:1;
  [-1,1].forEach(d=>{ ctx.beginPath(); ctx.ellipse(d*13*u,hy-6*u,5.2*u,6.4*u*blink,0,0,TAU); ctx.fillStyle='#1A0F08'; ctx.fill();
    if(blink>0.5){ ctx.beginPath(); ctx.arc(d*13*u+1.8*u,hy-8.5*u,1.9*u,0,TAU); ctx.fillStyle='#FFFFFF'; ctx.fill(); } });
  // nariz, boca y lengua
  ctx.beginPath(); ctx.ellipse(0,hy+5*u,6.5*u,4.6*u,0,0,TAU); ctx.fillStyle='#1A0F08'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0,hy+9*u); ctx.lineTo(0,hy+14*u); ctx.moveTo(-8*u,hy+15*u); ctx.quadraticCurveTo(-4*u,hy+19*u,0,hy+14*u); ctx.quadraticCurveTo(4*u,hy+19*u,8*u,hy+15*u); ol(2);
  const tg=1+0.08*Math.sin(t*9); ctx.beginPath(); ctx.ellipse(0,hy+20*u*tg,5*u,7*u*tg,0,0,Math.PI); ctx.fillStyle='#FF6F91'; ctx.fill(); ol(1.6);
  if (pose!=='head'){ [-1,1].forEach(d=>{ ctx.beginPath(); ctx.ellipse(d*20*u,-2*u,11*u,8*u,0,Math.PI,TAU); ctx.fillStyle=light; ctx.fill(); ol(2.4);
      ctx.beginPath(); for(const k2 of [-4,0,4]){ ctx.moveTo((d*20+k2)*u,-9*u); ctx.lineTo((d*20+k2)*u,-5*u); } ol(1.6); }); }
  ctx.restore();
}
