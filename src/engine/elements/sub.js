function timeline(D, bell){
  D = Math.max(D, bell?3.6:3);
  const click = 1.6, bellT = bell ? 2.5 : null, last = bell ? bellT : click;
  return {D, click, bellT, leaveA: Math.max(last+0.6, D-1.2), leaveB: D-0.55, outA: D-0.45};
}

// ---------- dibujo de un fotograma ----------
// c._photo (opcional) = imagen de la foto de esta fila; si no, se usa la foto global.
function draw(ctx, W, H, t, c, alpha){
  const P = PLAT[c.plat]||PLAT.yt, tl = timeline(c.dur, c.bell), ph = c._photo!==undefined ? c._photo : photo;
  let k = unitOf(W,H)*c.scale; const F = `"${c.font}", Inter, sans-serif`;
  const btnCol = P.btn || c.accent, btnTxt = P.btn ? P.txt : '#FFFFFF';
  const key = (!alpha && c.bg && c.bg!=='alpha') ? (c.bg==='custom'?c.bgc:c.bg) : null;
  let T = c.tema && c.tema!=='none' && THEMES[c.tema] ? THEMES[c.tema] : null;
  if (T && key && /^#[0-9a-f]{6}$/i.test(key)) T = chromaSafe(c.tema, T, key);
  const dark = c.theme==='dark';
  const tp = T ? easeIO(clamp((t-tl.click)/(T.sweep||0.7))) : 0;
  const tb = T && tl.bellT!==null ? easeIO(clamp((t-tl.bellT)/(T.sweep||0.7))) : 0;
  let card = dark?'#181818':'#FFFFFF', ink = dark?'#F1F1F1':'#0F0F0F', mute = dark?'#AAAAAA':'#606060';
  let done = dark?'#333333':'#ECECEC', doneTxt = dark?'#F1F1F1':'#0F0F0F', bellBg = done, bellInk = doneTxt;
  if (T){ card=dark?T.card0:(T.card0Light||'#FFFFFF'); ink=mix(ink,T.ink,tp); mute=mix(mute,T.mute,tp); bellBg=mix(done,T.done,tp); bellInk=mix(doneTxt,T.doneTxt,tp); done=T.done; doneTxt=T.doneTxt; }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,W,H);
  if (!alpha && c.bg!=='alpha'){ ctx.fillStyle = c.bg==='custom'?c.bgc:c.bg; ctx.fillRect(0,0,W,H); }

  const measure = k=>{ const pad=22*k, av=84*k, gap=20*k, cardH=av+pad*2, btnH=58*k, bellD=58*k;
    ctx.font = `700 ${31*k}px ${F}`; const nameW = ctx.measureText(c.name||' ').width + (c.verified?34*k:0);
    ctx.font = `500 ${21*k}px ${F}`; const subW = ctx.measureText(c.sub||'').width;
    ctx.font = `700 ${22*k}px ${F}`;
    const w1 = ctx.measureText(c.b1).width + 60*k + (P.heart?30*k:0);
    const w2 = ctx.measureText(c.b2).width + 60*k + 30*k;
    const maxB = Math.max(w1,w2), textW = Math.max(nameW, subW);
    const cardW = pad+av+gap+textW+34*k+maxB+(c.bell?16*k+bellD:0)+pad;
    return {pad,av,gap,cardH,btnH,bellD,w1,w2,maxB,textW,cardW}; };
  let M = measure(k);
  const fitW = W-2*90*unitOf(W,H);                                   // vertical / cuadrado: que quepa entre los márgenes
  if (W<=H && M.cardW>fitW){ k *= fitW/M.cardW; M = measure(k); }
  const {pad,av,gap,cardH,btnH,bellD,w1,w2,maxB,textW,cardW} = M;
  const {x, y} = place(W,H,c,cardW,cardH);
  if (c._bodyOut) c._bodyOut.r = {x0:x, y0:y, x1:x+cardW, y1:y+cardH};   // v4.6.1: cuerpo = la tarjeta (para las Escenas)

  // entrada / salida
  let sc = easeOutBack(clamp(t/0.55)), op = clamp(t/0.25);
  const q = clamp((t-tl.outA)/0.45); sc *= 1-easeIO(q)*0.25; op *= 1-q;
  if (op<=0) return;
  const cx = x+cardW/2, cy = y+cardH/2;
  ctx.save(); ctx.globalAlpha = op;
  ctx.translate(cx,cy); ctx.scale(sc,sc); ctx.translate(-cx,-cy);
  if (T && T.shake){ const sh=shakeAmt(t,tl)*T.shake*k; if(sh>0){ const fr=Math.floor(t*40); ctx.translate((hr(fr,61)-0.5)*2*sh,(hr(fr,62)-0.5)*2*sh); } }
  const bx = x+pad+av+gap+textW+34*k;
  const G = T ? {x,y,cardW,cardH,cx,cy,k,op,t,tl,F,c,bcx:bx+w1/2,bellX:c.bell?bx+maxB+16*k+bellD/2:bx+w1/2} : null;
  if (T) themeBack(ctx,T,G);   // tema: brillo, rayos y partículas DETRÁS de la tarjeta

  if (c.shadow){ ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=40*k; ctx.shadowOffsetY=14*k; }
  rr(ctx,x,y,cardW,cardH,cardH/2); ctx.fillStyle=card; ctx.fill();
  ctx.shadowColor='transparent';
  if (T){ themeCard(ctx,T,G,tp,tb); rr(ctx,x,y,cardW,cardH,cardH/2); }
  ctx.lineWidth=1.5*k; ctx.strokeStyle=dark?'rgba(255,255,255,.08)':'rgba(0,0,0,.06)'; ctx.stroke();
  if (T){ themeOutline(ctx,T,G,tp); themeLayer(ctx,T.deco,FX_DECO,T,G,tp); }

  // avatar
  const ax=x+pad+av/2, ay=cy;
  if (P.ring){ const g=ctx.createLinearGradient(ax-av/2,ay+av/2,ax+av/2,ay-av/2);
    ['#FEDA75','#FA7E1E','#D62976','#962FBF','#4F5BD5'].forEach((s,i)=>g.addColorStop(i/4,s));
    ctx.beginPath(); ctx.arc(ax,ay,av/2+2*k,0,Math.PI*2); ctx.lineWidth=5*k; ctx.strokeStyle=g; ctx.stroke(); }
  const initials = x2=>{ const g=x2.createLinearGradient(ax,ay-av/2,ax,ay+av/2); g.addColorStop(0,btnCol); g.addColorStop(1,'#222'); x2.fillStyle=g; x2.fillRect(ax-av/2,ay-av/2,av,av);
    x2.fillStyle='#fff'; x2.font=`800 ${38*k}px ${F}`; x2.textAlign='center'; x2.textBaseline='middle'; x2.fillText((c.name||'?')[0].toUpperCase(),ax,ay+2*k); };
  if (c._photoShape) drawShaped(ctx,ph,ax,ay,av-(P.ring?6*k:0),c._photoShape,initials);   // v4.1: forma elegida en Mi perfil
  else { ctx.save(); ctx.beginPath(); ctx.arc(ax,ay,av/2-(P.ring?3*k:0),0,Math.PI*2); ctx.clip();
  if (ph){ const s=Math.max(av/ph.width,av/ph.height); ctx.drawImage(ph,ax-ph.width*s/2,ay-ph.height*s/2,ph.width*s,ph.height*s); }
  else { const g=ctx.createLinearGradient(ax,ay-av/2,ax,ay+av/2); g.addColorStop(0,btnCol); g.addColorStop(1,'#222'); ctx.fillStyle=g; ctx.fillRect(ax-av/2,ay-av/2,av,av);
    ctx.fillStyle='#fff'; ctx.font=`800 ${38*k}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText((c.name||'?')[0].toUpperCase(),ax,ay+2*k); }
  ctx.restore(); }

  // textos
  const tx = x+pad+av+gap; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  if (T && tp>0 && lum(T.ink)>0.5){ ctx.shadowColor=`rgba(0,0,0,${0.55*tp})`; ctx.shadowBlur=6*k; ctx.shadowOffsetY=1.5*k; }
  ctx.fillStyle=ink; ctx.font=`700 ${31*k}px ${F}`; ctx.fillText(c.name,tx,cy-4*k);
  if (c.verified){ const vx=tx+ctx.measureText(c.name).width+18*k, vy=cy-14*k;
    ctx.beginPath(); ctx.arc(vx,vy,11*k,0,Math.PI*2); ctx.fillStyle=P.btn?P.badge:c.accent; ctx.fill();
    ctx.beginPath(); ctx.moveTo(vx-5*k,vy); ctx.lineTo(vx-1.5*k,vy+4*k); ctx.lineTo(vx+5.5*k,vy-4*k);
    ctx.lineWidth=2.6*k; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.strokeStyle=c.plat==='kick'||c.plat==='yt'?'#111':'#fff'; ctx.stroke(); }
  ctx.fillStyle=mute; ctx.font=`500 ${21*k}px ${F}`; ctx.fillText(c.sub,tx,cy+28*k);
  ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0;

  // botón
  const s = easeIO(clamp((t-tl.click)/0.28));
  const pr = Math.max(0, 1-Math.abs(t-tl.click)/0.12);
  const pulse = (t>0.6 && t<tl.click) ? 1+0.035*Math.sin((t-0.6)*Math.PI*4.4) : 1;
  const bw = lerp(w1,w2,s), by = cy-btnH/2, bcx = bx+bw/2;
  ctx.save(); ctx.translate(bcx,cy); const bs=(1-0.07*pr)*pulse; ctx.scale(bs,bs); ctx.translate(-bcx,-cy);
  rr(ctx,bx,by,bw,btnH,btnH/2); ctx.fillStyle=mix(btnCol,done,s); ctx.fill();
  ctx.font=`700 ${22*k}px ${F}`; ctx.textBaseline='middle'; ctx.textAlign='left';
  const drawLabel = (txt,col,a,icon,dy)=>{ if(a<=0) return; ctx.globalAlpha=op*a;
    const tw=ctx.measureText(txt).width, iw=icon?30*k:0, sx=bcx-(tw+iw)/2, ly=cy+dy+1*k;
    ctx.fillStyle=col; ctx.strokeStyle=col;
    if (icon==='heart'){ const hx=sx+10*k, hy=ly; ctx.beginPath(); ctx.moveTo(hx,hy+7*k);
      ctx.bezierCurveTo(hx-12*k,hy-1*k,hx-6*k,hy-12*k,hx,hy-5*k); ctx.bezierCurveTo(hx+6*k,hy-12*k,hx+12*k,hy-1*k,hx,hy+7*k); ctx.fill(); }
    if (icon==='check'){ ctx.beginPath(); ctx.moveTo(sx+2*k,ly); ctx.lineTo(sx+8*k,ly+6*k); ctx.lineTo(sx+19*k,ly-6*k); ctx.lineWidth=3.2*k; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.stroke(); }
    ctx.fillText(txt,sx+iw,ly); ctx.globalAlpha=op; };
  drawLabel(c.b1,btnTxt,1-s,P.heart?'heart':null,-s*10*k);
  drawLabel(c.b2,doneTxt,s,'check',(1-s)*10*k);
  ctx.restore();

  // onda y chispas
  const rt = t-tl.click;
  if (rt>0 && rt<0.6){ const p=rt/0.6; ctx.globalAlpha=op*(1-p)*0.6; rr(ctx,bcx-bw/2-p*26*k,by-p*26*k,bw+p*52*k,btnH+p*52*k,btnH/2+p*26*k);
    ctx.lineWidth=4*k; ctx.strokeStyle=btnCol; ctx.stroke(); ctx.globalAlpha=op; }
  if (c.confetti && rt>0 && rt<0.8){ const p=rt/0.8;
    for(let i=0;i<16;i++){ const a=i/16*Math.PI*2+(i%3)*0.21, d=(60+((i*37)%40))*k*easeIO(p)+bw*0.35;
      ctx.globalAlpha=op*(1-p); ctx.fillStyle=i%2?btnCol:(dark?'#FFFFFF':'#FFD400');
      ctx.beginPath(); ctx.arc(bcx+Math.cos(a)*d, cy+Math.sin(a)*d*0.6+p*p*30*k, (5-3*p)*k,0,Math.PI*2); ctx.fill(); }
    ctx.globalAlpha=op; }

  // campana
  let bellX=0;
  if (c.bell){ bellX = bx+maxB+16*k+bellD/2; const on = tl.bellT!==null && t>=tl.bellT;
    const bp = tl.bellT!==null ? Math.max(0,1-Math.abs(t-tl.bellT)/0.12) : 0;
    ctx.save(); ctx.translate(bellX,cy); const z=1-0.08*bp; ctx.scale(z,z);
    ctx.beginPath(); ctx.arc(0,0,bellD/2,0,Math.PI*2); ctx.fillStyle=bellBg; ctx.fill();
    const wob = on ? Math.sin((t-tl.bellT)*28)*0.45*Math.exp(-(t-tl.bellT)*3.5) : 0;
    ctx.translate(0,-11*k); ctx.rotate(wob); ctx.translate(0,11*k);
    const r=16*k; ctx.beginPath(); ctx.moveTo(-.62*r,.38*r); ctx.lineTo(-.62*r,-.05*r); ctx.arc(0,-.05*r,.62*r,Math.PI,0); ctx.lineTo(.62*r,.38*r); ctx.lineTo(.82*r,.6*r); ctx.lineTo(-.82*r,.6*r); ctx.closePath();
    ctx.lineWidth=2.6*k; ctx.lineJoin='round'; ctx.strokeStyle=bellInk; ctx.fillStyle=bellInk; on?ctx.fill():ctx.stroke();
    ctx.beginPath(); ctx.arc(0,.78*r,.2*r,0,Math.PI); ctx.fill(); ctx.beginPath(); ctx.arc(0,-.72*r,.12*r,0,Math.PI*2); ctx.fill();
    if (on){ const wp=clamp((t-tl.bellT)/0.5); ctx.globalAlpha=op*(1-wp); ctx.lineWidth=2.4*k; ctx.strokeStyle=bellInk;
      [-1,1].forEach(sg=>{ ctx.beginPath(); ctx.arc(0,-.05*r,r*(1.05+wp*.3),sg>0?-0.75:Math.PI-0.15,sg>0?0.15:Math.PI+0.75); ctx.stroke(); }); }
    ctx.restore(); }

  if (T){ themeLayer(ctx,T.over,FX_OVER,T,G,tp); if(T.countdown) themeLayer(ctx,['countdown'],FX_OVER,T,G,tp); }

  // cursor (fuera de la escala de la tarjeta para que se mueva libre)
  ctx.restore(); ctx.save(); ctx.globalAlpha = op;
  if (c.cursor){
    const bP = {x:bcx+bw*0.15, y:cy+8*k}, lP = {x:bellX+4*k, y:cy+8*k};
    // v4.6.1: de dónde llega el cursor y desde qué distancia (100 % = como siempre)
    const f = clamp((c.curDist===undefined||c.curDist==='')?1:(+c.curDist||0)/100,0.1,2), cf = c.curFrom||'br';
    const home = cf==='bl'?{x:x-170*k*f, y:y+cardH+190*k*f} : cf==='t'?{x:bP.x, y:y-260*k*f} : cf==='r'?{x:x+cardW+260*k*f, y:bP.y} : cf==='l'?{x:x-260*k*f, y:bP.y}
      : {x:x+cardW+170*k*f, y:y+cardH+190*k*f};
    let p = home, a = clamp((t-0.7)/0.2);
    const seg=(A,B,t0,t1)=>{const e=easeIO(clamp((t-t0)/(t1-t0)));return {x:lerp(A.x,B.x,e),y:lerp(A.y,B.y,e)};};
    if (t<1.45) p = seg(home,bP,0.75,1.45); else p = bP;
    if (c.bell && t>=1.9) p = t<2.4 ? seg(bP,lP,1.9,2.4) : lP;
    const from = c.bell?lP:bP;
    if (t>=tl.leaveA){ p = seg(from,home,tl.leaveA,tl.leaveB); a *= 1-clamp((t-tl.leaveA)/(tl.leaveB-tl.leaveA)); }
    const press = Math.max(pr, c.bell&&tl.bellT!==null?Math.max(0,1-Math.abs(t-tl.bellT)/0.12):0);
    if (a>0){ ctx.globalAlpha=op*a; ctx.translate(p.x,p.y); const u=1.35*k*(1-0.18*press); ctx.scale(u,u);
      ctx.shadowColor='rgba(0,0,0,.35)'; ctx.shadowBlur=6; ctx.shadowOffsetY=2;
      ctx.beginPath(); [[0,0],[0,26],[6.5,20],[11,30],[15,28],[10.5,18.5],[19,18.5]].forEach(([u2,v],i)=>i?ctx.lineTo(u2,v):ctx.moveTo(u2,v)); ctx.closePath();
      ctx.fillStyle='#fff'; ctx.fill(); ctx.shadowColor='transparent'; ctx.lineWidth=1.8; ctx.lineJoin='round'; ctx.strokeStyle='#000'; ctx.stroke(); }
  }
  ctx.restore();
}

ELEMENTS.sub = { label:'Suscripción', tab:'sub',
  sounds:[['in','Entrada'],['click','Clic'],['bell','Campana']],
  dur:c=>timeline(+c.dur,c.bell).D,
  cues(c){ const tl=timeline(+c.dur,c.bell), ev=[['in',0.02],['click',tl.click]]; if(c.bell) ev.push(['bell',tl.bellT]); return ev; },
  idle(c){ const tl=timeline(+c.dur,c.bell); return [(tl.bellT||tl.click)+1.2, tl.outA]; },
  draw, still(c){ const tl=timeline(+c.dur,c.bell); return Math.min((tl.bellT||tl.click)+0.9, tl.outA-0.05); },
  name:c=>`${(PLAT[c.plat]||PLAT.yt).label}_${(THEMES[c.tema]||THEMES.none).label}` };
