// ---------- efectos de fondo (detrás de la tarjeta). e = intensidad 0→1 (sube con la campana) ----------
const FX_BACK = {
  glow(ctx,T,G,e){ const {cx,cy,cardW,cardH}=G; ctx.save(); ctx.translate(cx,cy); ctx.scale(cardW/cardH*0.5,1);
    const R=cardH*1.35, g=ctx.createRadialGradient(0,0,cardH*0.25,0,0,R);
    g.addColorStop(0,rgba(T.glow[0],0.7*e*(T.glowK??1))); g.addColorStop(0.45,rgba(T.glow[1],0.3*e*(T.glowK??1))); g.addColorStop(1,rgba(T.glow[1],0));
    ctx.fillStyle=g; ctx.fillRect(-R,-R,2*R,2*R); ctx.restore(); },
  rays(ctx,T,G,e){ const {cx,cy,cardH,t}=G, n=16, L=cardH*1.75; ctx.save(); ctx.translate(cx,cy); ctx.scale(2.4,1); ctx.rotate(t*0.22);
    const g=ctx.createRadialGradient(0,0,cardH*0.3,0,0,L); g.addColorStop(0,rgba(T.flash,0.38*e)); g.addColorStop(1,rgba(T.flash,0));
    ctx.fillStyle=g; ctx.beginPath(); for(let i=0;i<n;i++){ const a=i/n*TAU, w=0.06;
      ctx.moveTo(0,0); ctx.lineTo(Math.cos(a-w)*L,Math.sin(a-w)*L); ctx.lineTo(Math.cos(a+w)*L,Math.sin(a+w)*L); ctx.closePath(); }
    ctx.fill(); ctx.restore(); },
  sun(ctx,T,G,e){ const {cx,y,cardH}=G, R=cardH*0.9, s=easeOutBack(clamp(e)), sy=y+cardH*0.6-s*cardH*0.85; if(s<=0) return;
    ctx.save(); ctx.globalAlpha*=clamp(e); ctx.beginPath(); ctx.arc(cx,sy,R,0,TAU); ctx.clip();
    const g=ctx.createLinearGradient(0,sy-R,0,sy+R); T.sun.forEach((col,i)=>g.addColorStop(i/(T.sun.length-1),col)); ctx.fillStyle=g;
    let yy=sy-R*0.25; ctx.fillRect(cx-R,sy-R,2*R,R*0.75); let band=R*0.14, gap=R*0.035;
    while(yy<sy+R){ ctx.fillRect(cx-R,yy,2*R,band); yy+=band+gap; band*=0.8; gap*=1.3; }
    ctx.restore(); },
  rings(ctx,T,G){ const {x,y,cardW,cardH,k,t,tl,op}=G;
    [tl.click,tl.bellT].forEach(t0=>{ if(t0===null||t<t0) return; for(let j=0;j<3;j++){ const a=(t-t0-j*0.13)/0.9; if(a<=0||a>=1) continue;
      const m=easeIO(a)*cardH*1.1; rr(ctx,x-m,y-m,cardW+2*m,cardH+2*m,cardH/2+m);
      ctx.globalAlpha=op*(1-a)*0.5; ctx.strokeStyle=T.flash; ctx.lineWidth=12*k; ctx.stroke();
      ctx.globalAlpha=op*(1-a); ctx.lineWidth=3*k; ctx.stroke(); } }); ctx.globalAlpha=op; },
  fog(ctx,T,G,e){ const {cx,cy,cardW,cardH,t}=G, col=(T.fx&&T.fx.fog)||'#888888';
    for(let j=0;j<6;j++){ const u1=hr(j,21), u2=hr(j,22), fx=cx+(u1-.5)*cardW*1.3+Math.sin(t*.35+u1*6)*cardH*.8, fy=cy+(u2-.5)*cardH*1.4, R=cardH*(1+u2*.9);
      const g=ctx.createRadialGradient(fx,fy,0,fx,fy,R); g.addColorStop(0,rgba(col,.3*Math.min(1,e))); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.fillRect(fx-R,fy-R,2*R,2*R); } },
  shield(ctx,T,G){ const {x,y,cardW,cardH,k,t,tl,op}=G, m=16*k, h=cardH+2*m, P=2*(cardW+2*m-h)+Math.PI*h;
    const f=easeIO(clamp((t-tl.click)/0.9)), boost=tl.bellT!==null&&t>tl.bellT?Math.exp(-(t-tl.bellT)*3):0;
    rr(ctx,x-m,y-m,cardW+2*m,h,h/2); ctx.setLineDash([f*P,P]); ctx.lineCap='round';
    ctx.globalAlpha=op*(0.3+0.4*boost); ctx.strokeStyle=T.flash; ctx.lineWidth=16*k; ctx.stroke();
    ctx.globalAlpha=op; ctx.lineWidth=3*k; ctx.stroke();
    const m2=m+12*k, h2=cardH+2*m2; rr(ctx,x-m2,y-m2,cardW+2*m2,h2,h2/2); ctx.setLineDash([10*k,7*k]); ctx.lineDashOffset=-t*40*k;
    ctx.globalAlpha=op*(0.35*f+0.5*boost); ctx.lineWidth=4*k; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=op; },
  papel(ctx,T,G){ const {x,y,cardW,cardH,k,t,tl,op}=G, cols=T.fx.papel, x0=x+cardH*0.35, x1=x+cardW-cardH*0.35, n=Math.max(5,Math.round((x1-x0)/(cardH*0.62)));
    const sag=cardH*0.1, top=y-cardH*0.66, yS=xx=>top+sag*Math.sin(Math.PI*(xx-x0)/(x1-x0));
    ctx.globalAlpha=op; ctx.strokeStyle='rgba(255,255,255,.75)'; ctx.lineWidth=1.6*k; ctx.beginPath();
    for(let i=0;i<=20;i++){ const xx=lerp(x0,x1,i/20); i?ctx.lineTo(xx,yS(xx)):ctx.moveTo(xx,yS(xx)); } ctx.stroke();
    for(let i=0;i<n;i++){ const fx=x0+(i+0.5)*(x1-x0)/n, fw=(x1-x0)/n*0.86, ap=easeOutBack(clamp((t-tl.click-0.05-i*0.04)/0.4)); if(ap<=0) continue;
      const fh=cardH*0.48*ap; ctx.save(); ctx.translate(fx,yS(fx)); ctx.rotate(Math.sin(t*2.2+i*1.3)*0.06); ctx.beginPath();
      ctx.moveTo(-fw/2,0); ctx.lineTo(fw/2,0); ctx.lineTo(fw/2,fh); const teeth=5; for(let j=teeth*2;j>=0;j--) ctx.lineTo(-fw/2+fw*j/(teeth*2), fh-(j%2?fh*0.09:0)); ctx.closePath();
      for(let r=0;r<2;r++) for(let c2=0;c2<3;c2++){ const hx=-fw/2+fw*(c2+1)/4, hy=fh*(0.3+r*0.3), d=fw*0.07; ctx.moveTo(hx,hy-d); ctx.lineTo(hx+d,hy); ctx.lineTo(hx,hy+d); ctx.lineTo(hx-d,hy); ctx.closePath(); }
      ctx.moveTo(fw*0.12,fh*0.75); ctx.arc(0,fh*0.75,fw*0.12,0,TAU);
      ctx.fillStyle=rgba(cols[i%cols.length],0.95); ctx.fill('evenodd'); ctx.restore(); } }
};

// ---------- formas de partícula (centradas en 0,0; s = escala en píxeles) ----------
function star4(ctx,x,y,r){ ctx.beginPath(); ctx.moveTo(x,y-r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.quadraticCurveTo(x,y,x,y+r); ctx.quadraticCurveTo(x,y,x-r,y); ctx.quadraticCurveTo(x,y,x,y-r); ctx.fill(); }
const poly = (ctx,pts,s)=>{ ctx.beginPath(); pts.forEach(([a,b],i)=>i?ctx.lineTo(a*s,b*s):ctx.moveTo(a*s,b*s)); ctx.closePath(); };
const SHAPES = {
  energy(ctx,s,col){ const R=14*s, g=ctx.createRadialGradient(0,0,0,0,0,R); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,rgba(col,.9)); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.fillRect(-R,-R,2*R,2*R); },
  dot(ctx,s,col){ const R=9*s, g=ctx.createRadialGradient(0,0,0,0,0,R); g.addColorStop(0,rgba(col,1)); g.addColorStop(.3,rgba(col,.7)); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.fillRect(-R,-R,2*R,2*R); },
  spark(ctx,s,col){ ctx.fillStyle=col; star4(ctx,0,0,8*s); },
  star5(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); for(let i=0;i<10;i++){ const r=i%2?4.2*s:10*s, a=-Math.PI/2+i*Math.PI/5; ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); } ctx.closePath(); ctx.fill(); },
  heart(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(0,8*s); ctx.bezierCurveTo(-14*s,-1*s,-7*s,-13*s,0,-5*s); ctx.bezierCurveTo(7*s,-13*s,14*s,-1*s,0,8*s); ctx.fill(); },
  cube(ctx,s,col){ const a=9*s, c=a*0.87;
    const face=(pts,f)=>{ ctx.beginPath(); pts.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py)); ctx.closePath(); ctx.fillStyle=f; ctx.fill(); ctx.stroke(); };
    ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=0.8*s; ctx.lineJoin='round';
    face([[0,-a],[c,-a/2],[0,0],[-c,-a/2]],mix(col,'#FFFFFF',.3)); face([[-c,-a/2],[0,0],[0,a],[-c,a/2]],col); face([[0,0],[c,-a/2],[c,a/2],[0,a]],mix(col,'#000000',.3)); },
  crumb(ctx,s,col){ ctx.fillStyle=col; ctx.fillRect(-3*s,-3*s,6*s,6*s); },
  shard(ctx,s,col){ ctx.fillStyle=col; poly(ctx,[[0,-8],[5,6],[-4,4]],s); ctx.fill(); },
  pixelstar(ctx,s,col,p){ const u=3.2*s; ctx.fillStyle=col; const sq=(i,j)=>ctx.fillRect((i-.5)*u,(j-.5)*u,u,u);
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([i,j])=>sq(i,j)); if(Math.sin(p.age*14+p.u(9)*6)>-0.2) [[2,0],[-2,0],[0,2],[0,-2]].forEach(([i,j])=>sq(i,j)); ctx.fillStyle='#FFFFFF'; sq(0,0); },
  plusone(ctx,s,col,p){ ctx.font=`800 ${34*s}px ${p.G.F}`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineWidth=6*s; ctx.lineJoin='round'; ctx.strokeStyle='rgba(10,6,38,.9)'; ctx.strokeText('+1',0,0); ctx.fillStyle=col; ctx.fillText('+1',0,0); },
  paw(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(0,3*s,6*s,5*s,0,0,TAU); ctx.fill();
    [[-6.5,-4,2.4],[-2.3,-8.2,2.6],[2.3,-8.2,2.6],[6.5,-4,2.4]].forEach(([a,b,r])=>{ ctx.beginPath(); ctx.ellipse(a*s,b*s,r*s,r*1.3*s,a*0.06,0,TAU); ctx.fill(); }); },
  snow(ctx,s,col,p){ if(p.u(9)<.45){ ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,3*s,0,TAU); ctx.fill(); return; }
    ctx.strokeStyle=col; ctx.lineWidth=1.5*s; ctx.lineCap='round'; ctx.beginPath(); for(let i=0;i<3;i++){ const a=i*Math.PI/3; ctx.moveTo(Math.cos(a)*7*s,Math.sin(a)*7*s); ctx.lineTo(-Math.cos(a)*7*s,-Math.sin(a)*7*s); } ctx.stroke(); },
  gift(ctx,s,col,p){ const w=18*s, rib=p.u(9)<.5?'#FFFFFF':'#FFD54F'; ctx.fillStyle=col; ctx.fillRect(-w/2,-w/2,w,w);
    ctx.fillStyle=mix(col,'#000000',.2); ctx.fillRect(-w/2-1.5*s,-w/2-4*s,w+3*s,5*s);
    ctx.fillStyle=rib; ctx.fillRect(-1.8*s,-w/2-4*s,3.6*s,w+4*s);
    ctx.beginPath(); ctx.ellipse(-3.8*s,-w/2-6.5*s,3.8*s,2.3*s,-.5,0,TAU); ctx.ellipse(3.8*s,-w/2-6.5*s,3.8*s,2.3*s,.5,0,TAU); ctx.fill(); },
  bubble(ctx,s,col){ ctx.strokeStyle=rgba(col,.9); ctx.lineWidth=1.3*s; ctx.beginPath(); ctx.arc(0,0,4.5*s,0,TAU); ctx.stroke(); ctx.fillStyle='rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(-1.5*s,-1.5*s,1.1*s,0,TAU); ctx.fill(); },
  crown(ctx,s,col){ const w=12*s; ctx.fillStyle=col; poly(ctx,[[-12,6],[-12,-6],[-6,0],[0,-9],[6,0],[12,-6],[12,6]],s); ctx.fill();
    ctx.fillStyle=mix(col,'#000000',.25); ctx.fillRect(-w,3*s,2*w,3*s);
    [[-12,-6],[0,-9],[12,-6]].forEach(([a,b])=>{ ctx.fillStyle=col; ctx.beginPath(); ctx.arc(a*s,b*s,1.8*s,0,TAU); ctx.fill(); });
    [[-6,'#E53935'],[0,'#42A5F5'],[6,'#E53935']].forEach(([a,c2])=>{ ctx.fillStyle=c2; ctx.beginPath(); ctx.arc(a*s,4.5*s,1.4*s,0,TAU); ctx.fill(); }); },
  confetti(ctx,s,col,p){ ctx.scale(1,Math.cos(p.age*(6+p.u(9)*6))||0.05); ctx.fillStyle=col; ctx.fillRect(-5*s,-2.5*s,10*s,5*s); },
  streamer(ctx,s,col,p){ ctx.strokeStyle=col; ctx.lineWidth=2.6*s; ctx.lineCap='round'; ctx.beginPath();
    for(let i=0;i<=12;i++){ const yy=(i-6)*3.4*s, xx=Math.sin(i*.9+p.age*8+p.u(9)*6)*4*s; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy); } ctx.stroke(); },
  flower(ctx,s,col){ ctx.fillStyle=col; for(let i=0;i<5;i++){ const a=i*TAU/5; ctx.beginPath(); ctx.arc(Math.cos(a)*5*s,Math.sin(a)*5*s,4.2*s,0,TAU); ctx.fill(); }
    ctx.fillStyle='#FFD54F'; ctx.beginPath(); ctx.arc(0,0,3.2*s,0,TAU); ctx.fill(); },
  egg(ctx,s,col){ ctx.save(); ctx.beginPath(); ctx.ellipse(0,0,8*s,10.5*s,0,0,TAU); ctx.fillStyle=col; ctx.fill(); ctx.clip();
    ctx.fillStyle='rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(-9*s,-1*s); for(let i=0;i<=6;i++) ctx.lineTo((-9+i*3)*s,(i%2?-3.5:-1)*s); ctx.lineTo(9*s,1.5*s); ctx.lineTo(-9*s,1.5*s); ctx.closePath(); ctx.fill();
    ctx.fillStyle=mix(col,'#000000',.2); [[-4,-6],[3.5,-6.5],[0,6],[-4,5],[4,5]].forEach(([a,b])=>{ ctx.beginPath(); ctx.arc(a*s,b*s,1.3*s,0,TAU); ctx.fill(); }); ctx.restore(); },
  pad(ctx,s,col){ ctx.beginPath(); ctx.moveTo(-14*s,-5*s); ctx.quadraticCurveTo(0,-9*s,14*s,-5*s); ctx.quadraticCurveTo(19*s,6*s,16*s,9*s); ctx.quadraticCurveTo(12*s,11*s,8*s,4*s);
    ctx.lineTo(-8*s,4*s); ctx.quadraticCurveTo(-12*s,11*s,-16*s,9*s); ctx.quadraticCurveTo(-19*s,6*s,-14*s,-5*s); ctx.closePath();
    ctx.fillStyle=col; ctx.fill(); ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=1.2*s; ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.8)'; ctx.fillRect(-12*s,-2.4*s,6*s,2*s); ctx.fillRect(-10*s,-4.4*s,2*s,6*s);
    [[8,-1.4,'#FF5252'],[11,-3.6,'#FFEA00'],[11,0.8,'#00E676'],[14,-1.4,'#40C4FF']].forEach(([a,b,c2])=>{ ctx.fillStyle=c2; ctx.beginPath(); ctx.arc(a*s,b*s,1.2*s,0,TAU); ctx.fill(); }); },
  bat(ctx,s,col,p){ const f=Math.sin(p.age*22+p.u(9)*6); ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(0,0,2.8*s,4.2*s,0,0,TAU); ctx.fill();
    poly(ctx,[[-2.4,-3],[-1.6,-6.5],[-0.6,-3.8]],s); ctx.fill(); poly(ctx,[[2.4,-3],[1.6,-6.5],[0.6,-3.8]],s); ctx.fill();
    [-1,1].forEach(d=>{ ctx.save(); ctx.scale(d,1); ctx.rotate(f*0.5); ctx.beginPath(); ctx.moveTo(1*s,-1*s); ctx.quadraticCurveTo(8*s,-8*s,16*s,-3*s);
      ctx.quadraticCurveTo(12*s,-1*s,12*s,2*s); ctx.quadraticCurveTo(9*s,0,7*s,3*s); ctx.quadraticCurveTo(5*s,0,2*s,2*s); ctx.closePath(); ctx.fill(); ctx.restore(); });
    ctx.fillStyle='#FFD54F'; ctx.fillRect(-1.6*s,-2*s,1*s,1*s); ctx.fillRect(0.6*s,-2*s,1*s,1*s); },
  pumpkin(ctx,s,col){ [[-6,8.5,.15],[6,8.5,.15],[0,9.5,0]].forEach(([dx,rx,dk])=>{ ctx.beginPath(); ctx.ellipse(dx*s,0,rx*s,10.5*s,0,0,TAU); ctx.fillStyle=dk?mix(col,'#000000',dk):col; ctx.fill(); });
    ctx.fillStyle='#4E7A27'; ctx.fillRect(-1.5*s,-14*s,3*s,5*s); ctx.fillStyle='#FFE082';
    poly(ctx,[[-7,-1],[-2.5,-1],[-4.7,-5.5]],s); ctx.fill(); poly(ctx,[[7,-1],[2.5,-1],[4.7,-5.5]],s); ctx.fill();
    poly(ctx,[[-8,3],[-5,6],[-2.5,4],[0,7],[2.5,4],[5,6],[8,3],[5,4.5],[2.5,3],[0,5],[-2.5,3],[-5,4.5]],s); ctx.fill(); },
  petal(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(0,0,5*s,2.6*s,0,0,TAU); ctx.fill(); },
  candle(ctx,s,col,p){ const t=p.G.t, fl=1+.15*Math.sin(t*20+p.u(9)*6)+.08*Math.sin(t*33);
    const g=ctx.createRadialGradient(0,-15*s,0,0,-15*s,18*s); g.addColorStop(0,'rgba(255,190,80,.55)'); g.addColorStop(1,'rgba(255,190,80,0)'); ctx.fillStyle=g; ctx.fillRect(-18*s,-33*s,36*s,36*s);
    ctx.fillStyle=col; ctx.fillRect(-4*s,-10*s,8*s,22*s); ctx.fillStyle='rgba(0,0,0,.15)'; ctx.fillRect(1.5*s,-10*s,2.5*s,22*s);
    ctx.strokeStyle='#3A2A1A'; ctx.lineWidth=1*s; ctx.beginPath(); ctx.moveTo(0,-10*s); ctx.lineTo(0,-12.5*s); ctx.stroke();
    ctx.save(); ctx.translate(0,-12.5*s); ctx.scale(1,fl); ctx.fillStyle='#FFB300'; ctx.beginPath(); ctx.moveTo(0,-9*s); ctx.quadraticCurveTo(4.5*s,-1*s,0,1.5*s); ctx.quadraticCurveTo(-4.5*s,-1*s,0,-9*s); ctx.fill();
    ctx.fillStyle='#FFF3C4'; ctx.beginPath(); ctx.moveTo(0,-5*s); ctx.quadraticCurveTo(2*s,-0.5*s,0,1*s); ctx.quadraticCurveTo(-2*s,-0.5*s,0,-5*s); ctx.fill(); ctx.restore(); },
  trophy(ctx,s,col){ ctx.strokeStyle=col; ctx.lineWidth=2.2*s; ctx.beginPath(); ctx.arc(-9*s,-7*s,4*s,Math.PI/2,Math.PI*1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(9*s,-7*s,4*s,-Math.PI/2,Math.PI/2); ctx.stroke();
    ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(-9*s,-12*s); ctx.lineTo(9*s,-12*s); ctx.quadraticCurveTo(9*s,2*s,0,3*s); ctx.quadraticCurveTo(-9*s,2*s,-9*s,-12*s); ctx.fill();
    ctx.fillRect(-1.6*s,3*s,3.2*s,5*s); ctx.fillStyle=mix(col,'#000000',.25); ctx.fillRect(-6*s,8*s,12*s,3.5*s);
    ctx.fillStyle='rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-4*s,-7*s,1.6*s,3.5*s,0,0,TAU); ctx.fill();
    ctx.save(); ctx.translate(1.5*s,-5*s); SHAPES.star5(ctx,0.32*s,'#FFFFFF'); ctx.restore(); },
  clover(ctx,s,col){ ctx.fillStyle=col; for(let i=0;i<3;i++){ ctx.save(); ctx.rotate(i*TAU/3); ctx.beginPath(); ctx.arc(-2.6*s,-5.6*s,3.4*s,0,TAU); ctx.arc(2.6*s,-5.6*s,3.4*s,0,TAU); ctx.fill();
    poly(ctx,[[-5.5,-4.5],[5.5,-4.5],[0,0]],s); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle=col; ctx.lineWidth=1.8*s; ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(2*s,6*s,5*s,10*s); ctx.stroke(); },
  coin(ctx,s,col,p){ ctx.scale(Math.cos(p.age*8+p.u(9)*6)||0.05,1); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,7*s,0,TAU); ctx.fill();
    ctx.strokeStyle=mix(col,'#000000',.25); ctx.lineWidth=1.2*s; ctx.beginPath(); ctx.arc(0,0,5*s,0,TAU); ctx.stroke(); },
  balloon(ctx,s,col){ ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=0.9*s; ctx.beginPath(); ctx.moveTo(0,5*s); ctx.quadraticCurveTo(3*s,12*s,0,20*s); ctx.stroke();
    ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(0,-6*s,9*s,11*s,0,0,TAU); ctx.fill(); poly(ctx,[[0,4],[-2,6.5],[2,6.5]],s); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-3.5*s,-10*s,2*s,3.5*s,-.4,0,TAU); ctx.fill(); },
  maple(ctx,s,col){ ctx.fillStyle=col; poly(ctx,[[0,-10],[1.5,-6],[4,-7],[3.3,-2.5],[8,-4.5],[7,-1],[9,0],[4.5,2.5],[5,4.5],[0.8,3.5],[0.8,9],[-0.8,9],[-0.8,3.5],[-5,4.5],[-4.5,2.5],[-9,0],[-7,-1],[-8,-4.5],[-3.3,-2.5],[-4,-7],[-1.5,-6]],s); ctx.fill(); },
  tie(ctx,s,col){ ctx.fillStyle=mix(col,'#000000',.25); poly(ctx,[[-3,-11],[3,-11],[2,-6.5],[-2,-6.5]],s); ctx.fill();
    ctx.fillStyle=col; poly(ctx,[[-2,-6.5],[2,-6.5],[4.8,8],[0,12.5],[-4.8,8]],s); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.45)'; ctx.lineWidth=1*s; ctx.beginPath(); ctx.moveTo(-3*s,-1*s); ctx.lineTo(3.5*s,3*s); ctx.moveTo(-4*s,4*s); ctx.lineTo(4*s,9*s); ctx.stroke(); }
};

// Partículas que salen de detrás de la tarjeta en el clic (wave 0) y en la campana (wave 1).
// p = {i, n, wave, age, life, u(j)→azar 0..1, wx = x del botón o campana, sp = ajustes, T, G}
function edgePoint(p,inset){ const {x,y,cardW,cardH}=p.G; let px=x+cardH*0.5+p.u(1)*(cardW-cardH); px=lerp(px,p.wx,0.35);
  const top=p.u(2)<0.62; return {x:px, y:top?y+cardH*inset:y+cardH*(1-inset), dir:top?-1:1}; }
function genPart(ctx,p){ // motor genérico: movimiento + forma
  const {x,y,cardW,cardH,k,op,t}=p.G, sp=p.sp, fin=p.life!==Infinity, q=fin?p.age/p.life:0, cols=sp.colors, col=cols[Math.floor(p.u(7)*cols.length)];
  const s=(sp.size||1)*k*(0.75+0.5*p.u(3)), fade=fin?clamp((p.life-p.age)/Math.min(0.6,p.life*0.4)):1;
  let px, py, rot=0, sc=1, a=fade;
  if(sp.motion==='burst'){ const o=edgePoint(p,0.3), d=(1-(1-clamp(q))**3)*cardH*(0.8+p.u(4)*1.4), ax=(p.u(5)-0.5)*1.8;
    px=o.x+ax*d; py=o.y+o.dir*d+(sp.gravity||0)*p.age*p.age*cardH*0.5; rot=(p.u(6)-0.5)*2+(sp.spin||0)*p.age*(p.u(8)<0.5?-1:1); }
  else if(sp.motion==='rise'){ px=lerp(x+cardH*0.5+p.u(1)*(cardW-cardH),p.wx,0.3)+Math.sin(p.age*2.4+p.u(4)*6)*cardH*0.18;
    py=y+cardH*0.4-p.age*(sp.speed||1)*cardH*(0.75+0.45*p.u(2)); sc=easeOutBack(clamp(p.age/0.35)); rot=Math.sin(p.age*2+p.u(6)*6)*0.25; }
  else if(sp.motion==='fall'){ px=x-cardH+p.u(1)*(cardW+cardH*2)+Math.sin(p.age*1.7+p.u(4)*6)*cardH*0.2;
    py=y-cardH*(0.5+1.4*p.u(2))+p.age*(sp.speed||1)*cardH*(0.5+0.4*p.u(5)); rot=(sp.spin||0)*p.age+p.u(6)*6; a=clamp(p.age/0.3)*fade; }
  else { // pop: asoma por detrás del borde de arriba (o de los extremos con where:'ends' y en la campana)
    const e=easeOutBack(clamp(p.age/0.5)), ends=sp.where==='ends'||p.wave===1; let bx, by=y+cardH*0.3, dx=0;
    if(ends){ const left=p.i%2===0; bx=left?x+cardH*0.35:x+cardW-cardH*0.35; dx=(left?-1:1)*cardH*0.32*e*(1+Math.floor(p.i/2)*0.6); }
    else bx=x+cardH*0.6+(cardW-cardH*1.2)*((p.i+0.5)/p.n+(p.u(1)-0.5)*0.1);
    px=bx+dx; py=by-e*cardH*(0.62+0.18*p.u(2)); sc=Math.max(0,e); rot=(p.u(6)-0.5)*0.5+Math.sin(t*2+p.u(4)*6)*0.06; }
  if(sc<=0||a<=0) return;
  ctx.globalAlpha=op*clamp(a); ctx.translate(px,py); ctx.rotate(rot); ctx.scale(sc,sc);
  (SHAPES[sp.shape]||SHAPES.spark)(ctx,s,col,p);
}
const SELF = {
  firework(ctx,p){ const {x,y,cardW,cardH,k,op}=p.G, cols=p.sp.colors, sz=p.sp.size||1, rise=0.35;
    const fx=x+cardH*0.6+p.u(1)*(cardW-cardH*1.2), fy=y-cardH*(0.7+0.9*p.u(2));
    if(p.age<rise){ const e=easeIO(p.age/rise), yy=lerp(y+cardH*0.3,fy,e); ctx.globalAlpha=op; ctx.strokeStyle=rgba(cols[0],0.9); ctx.lineWidth=2.4*k; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(fx,yy+18*k); ctx.lineTo(fx,yy); ctx.stroke(); return; }
    const a=p.age-rise, q=clamp(a/(p.life-rise)), col=cols[Math.floor(p.u(7)*cols.length)], n=18, R=cardH*(0.55+0.35*p.u(3))*(1-(1-q)**3);
    if(a<0.12){ const g=ctx.createRadialGradient(fx,fy,0,fx,fy,cardH*0.45); g.addColorStop(0,rgba('#FFFFFF',0.8*(1-a/0.12))); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.globalAlpha=op; ctx.fillRect(fx-cardH*0.45,fy-cardH*0.45,cardH*0.9,cardH*0.9); }
    ctx.fillStyle=col;
    for(let j=0;j<n;j++){ const ang=j/n*TAU+p.u(4), gy=a*a*cardH*0.35;
      ctx.globalAlpha=op*(1-q); ctx.beginPath(); ctx.arc(fx+Math.cos(ang)*R,fy+Math.sin(ang)*R+gy,(2.8-1.6*q)*k*sz,0,TAU); ctx.fill();
      ctx.globalAlpha=op*(1-q)*0.45; ctx.beginPath(); ctx.arc(fx+Math.cos(ang)*R*0.8,fy+Math.sin(ang)*R*0.8+gy*0.85,1.7*k*sz,0,TAU); ctx.fill(); } }
};
const FX_PART = {
  palm(ctx,p){ const {x,y,cardW,cardH,k,op,t}=p.G, sz=p.sp.size||1, cols=p.sp.colors;
    const e=easeOutBack(clamp(p.age/0.65)); if(e<=0) return;
    let bx, tilt;
    if(p.wave===0){ bx=x+cardH*0.6+(cardW-cardH*1.2)*((p.i+0.5)/p.n+(p.u(1)-0.5)*0.12); tilt=(p.u(3)-0.5)*0.35; }
    else { const left=p.i%2===0; bx=left?x+cardH*0.55:x+cardW-cardH*0.55; tilt=(left?-1:1)*(0.75+p.u(3)*0.35); }
    const Hh=cardH*(p.wave?0.95:1.05+0.45*p.u(2))*sz, by=y+cardH*0.5;
    ctx.globalAlpha=op; ctx.translate(bx,by+(1-clamp(e))*Hh*0.5); ctx.rotate(tilt+Math.sin(t*1.7+p.u(4)*6)*0.035); ctx.scale(e,e);
    const lean=(p.u(5)-0.5)*0.45*Hh, cx=lean, cy=-Hh;
    ctx.beginPath(); ctx.moveTo(-0.055*Hh,0); ctx.quadraticCurveTo(lean*0.15-0.035*Hh,-0.5*Hh,cx-0.022*Hh,cy); ctx.lineTo(cx+0.022*Hh,cy);
    ctx.quadraticCurveTo(lean*0.15+0.035*Hh,-0.5*Hh,0.055*Hh,0); ctx.closePath();
    for(let j=0;j<8;j++){ const sw=Math.sin(t*2.2+j+p.u(6)*5)*0.05, a=-Math.PI/2+(j-3.5)*0.43+sw, len=Hh*(0.38+0.1*(j%2));
      const dx=Math.cos(a), dy=Math.sin(a), droop=len*0.45*Math.abs(dx), tx=cx+dx*len, ty=cy+dy*len*0.75+droop;
      const mx=cx+dx*len*0.5, my=cy+dy*len*0.5-len*0.22, nx=-dy*len*0.13, ny=dx*len*0.13;
      ctx.moveTo(cx,cy); ctx.quadraticCurveTo(mx+nx,my+ny,tx,ty); ctx.quadraticCurveTo(mx-nx*0.3,my-ny*0.3+len*0.08,cx,cy); }
    ctx.fillStyle=cols[0]; ctx.fill(); ctx.lineJoin='round'; ctx.lineWidth=2.2*k/e; ctx.strokeStyle=cols[1]; ctx.globalAlpha=op*0.9; ctx.stroke(); },
  sparkle(ctx,p){ const {cardH,k,op}=p.G, q=p.age/p.life, o=edgePoint(p,0.3), cols=p.sp.colors, sz=p.sp.size||1;
    const d=(1-(1-q)**3)*cardH*(0.8+p.u(3)*1.3), ax=(p.u(4)-0.5)*1.6;
    const px=o.x+ax*d, py=o.y+o.dir*d, r=(6+9*p.u(5))*k*sz*(0.6+0.4*Math.sin(p.age*22+p.u(6)*6));
    ctx.globalAlpha=op*(1-q); ctx.fillStyle=cols[Math.floor(p.u(7)*cols.length)]; star4(ctx,px,py,r); },
  note(ctx,p){ const {x,y,cardW,cardH,k,op}=p.G, cols=p.sp.colors, s=1.25*k*(p.sp.size||1)*(0.8+0.5*p.u(3));
    let px=lerp(x+cardH*0.5+p.u(1)*(cardW-cardH),p.wx,0.3), py=y+cardH*0.4-p.age*cardH*(0.75+0.45*p.u(2));
    px+=Math.sin(p.age*2.4+p.u(4)*6)*cardH*0.18; const pop=easeOutBack(clamp(p.age/0.35)); if(pop<=0) return;
    const col=cols[Math.floor(p.u(5)*cols.length)];
    ctx.globalAlpha=op*clamp((p.life-p.age)/0.7);
    const gr=ctx.createRadialGradient(px,py-12*s,0,px,py-12*s,30*s); gr.addColorStop(0,rgba(col,0.45)); gr.addColorStop(1,rgba(col,0));
    ctx.fillStyle=gr; ctx.fillRect(px-30*s,py-42*s,60*s,60*s);
    ctx.translate(px,py); ctx.rotate(Math.sin(p.age*2+p.u(6)*6)*0.25); ctx.scale(pop*s,pop*s); ctx.fillStyle=col;
    const head=(hx,hy)=>{ ctx.beginPath(); ctx.ellipse(hx,hy,7,5,-0.35,0,TAU); ctx.fill(); };
    if(p.u(7)<0.4){ head(0,0); head(16,-4); ctx.fillRect(4.6,-30,2.4,30); ctx.fillRect(20.6,-34,2.4,30);
      ctx.beginPath(); ctx.moveTo(4.6,-30); ctx.lineTo(23,-34); ctx.lineTo(23,-28.5); ctx.lineTo(4.6,-24.5); ctx.closePath(); ctx.fill(); }
    else { head(0,0); ctx.fillRect(4.6,-30,2.4,30); ctx.beginPath(); ctx.moveTo(7,-30); ctx.bezierCurveTo(9,-22,17,-21,13,-11); ctx.bezierCurveTo(14,-18,10,-21,7,-22); ctx.closePath(); ctx.fill(); } },
  fairy(ctx,p){ const {cardH,k,op}=p.G, q=p.age/p.life, o=edgePoint(p,0.35), cols=p.sp.colors, sz=p.sp.size||1;
    const d=(1-(1-q)**2)*cardH*(0.6+p.u(3)*0.9);
    const px=o.x+(p.u(4)-0.5)*d*1.4+Math.sin(p.age*3.1+p.u(5)*6)*cardH*0.22, py=o.y+o.dir*d-p.age*cardH*0.25+Math.cos(p.age*2.3+p.u(6)*6)*cardH*0.1;
    const fl=0.55+0.45*Math.sin(p.age*9+p.u(7)*20), R=16*k*sz, col=cols[Math.floor(p.u(8)*cols.length)];
    ctx.globalAlpha=op*clamp((1-q)*1.5)*fl;
    const g=ctx.createRadialGradient(px,py,0,px,py,R); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.2,rgba(col,0.9)); g.addColorStop(1,rgba(col,0));
    ctx.fillStyle=g; ctx.fillRect(px-R,py-R,2*R,2*R); }
};

// ---------- decoración SOBRE la tarjeta (debajo del texto). tp = progreso del tema 0→1 ----------
const FX_DECO = {
  static(ctx,T,G,tp){ const {x,y,cardW,cardH,k,t,tl,op}=G, fr=Math.floor(t*24); let a=0.1*tp;
    [tl.click,tl.bellT].forEach(t0=>{ if(t0!==null&&t>t0&&t<t0+0.35) a=Math.max(a,0.5*(1-(t-t0)/0.35)); }); if(a<=0) return;
    rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip(); ctx.globalAlpha=op*a;
    for(let i=0;i<160;i++){ const v=Math.floor(hr(fr*7+i,31)*255); ctx.fillStyle=`rgb(${v},${v},${v})`; ctx.fillRect(x+hr(fr+i,32)*cardW, y+hr(fr-i,33)*cardH, (2+hr(i,34)*14)*k, 2*k); }
    ctx.globalAlpha=op*a*2; ctx.fillStyle='rgba(255,255,255,.5)'; ctx.fillRect(x,y+((t*0.6)%1)*cardH,cardW,3*k); },
  flicker(ctx,T,G,tp){ if(tp<=0) return; const {x,y,cardW,cardH,t,op}=G, f=hr(Math.floor(t*14),41)>0.3?1:0.15;
    rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip(); const g=ctx.createRadialGradient(x+cardW*0.3,y,0,x+cardW*0.3,y,cardW*0.6);
    g.addColorStop(0,rgba(T.flash,0.35*f*tp)); g.addColorStop(1,rgba(T.flash,0)); ctx.globalAlpha=op; ctx.fillStyle=g; ctx.fillRect(x,y,cardW,cardH); },
  hud(ctx,T,G,tp){ if(tp<=0) return; const {x,y,cardW,cardH,k,t,op}=G, m=10*k*(1+(1-tp)*3), L=26*k;
    ctx.globalAlpha=op*tp; ctx.strokeStyle=T.flash; ctx.lineWidth=2.4*k; ctx.lineCap='square';
    [[x-m,y-m,1,1],[x+cardW+m,y-m,-1,1],[x-m,y+cardH+m,1,-1],[x+cardW+m,y+cardH+m,-1,-1]].forEach(([px,py,sx,sy])=>{ ctx.beginPath(); ctx.moveTo(px,py+sy*L); ctx.lineTo(px,py); ctx.lineTo(px+sx*L,py); ctx.stroke(); });
    ctx.lineWidth=1.5*k; ctx.beginPath(); for(let i=0;i<6;i++){ const tx=x+cardW*0.5-30*k+i*12*k; ctx.moveTo(tx,y-m); ctx.lineTo(tx,y-m-(i%2?5:9)*k); } ctx.stroke();
    rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip(); ctx.globalAlpha=op*tp*0.35; ctx.fillStyle=T.flash; ctx.fillRect(x,y+((t*0.45)%1)*cardH,cardW,2*k); },
  stripes(ctx,T,G,tp){ if(tp<=0) return; const cols=T.fx.stripes, {x,y,cardW,cardH,k,op}=G, h=4.5*k;
    rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip(); ctx.globalAlpha=op; const w=cardW*easeIO(tp);
    cols.forEach((c2,i)=>{ ctx.fillStyle=c2; ctx.fillRect(x,y+cardH-(cols.length-i)*h-8*k,w,h); });
    cols.forEach((c2,i)=>{ ctx.fillStyle=c2; ctx.beginPath(); const sx=x+cardW-cardH*0.9+i*9*k; ctx.moveTo(sx,y); ctx.lineTo(sx+6*k,y); ctx.lineTo(sx-14*k,y+cardH*0.3); ctx.lineTo(sx-20*k,y+cardH*0.3); ctx.closePath(); ctx.globalAlpha=op*tp*0.8; ctx.fill(); }); },
  lights(ctx,T,G,tp){ const {x,y,cardW,cardH,k,t,op}=G, cols=T.fx.lights, n=Math.max(6,Math.round((cardW-cardH)/(36*k)));
    [y,y+cardH].forEach((ey,side)=>{ const dir=side?1:-1; ctx.globalAlpha=op; ctx.strokeStyle='#1B3A1B'; ctx.lineWidth=2*k; ctx.beginPath();
      for(let i=0;i<=n;i++){ const xx=x+cardH/2+(cardW-cardH)*i/n; i?ctx.quadraticCurveTo(xx-(cardW-cardH)/n/2,ey+dir*7*k,xx,ey):ctx.moveTo(xx,ey); } ctx.stroke();
      for(let i=0;i<n;i++){ const bx=x+cardH/2+(cardW-cardH)*(i+0.5)/n, by=ey+dir*9*k, lit=tp>(i/n)*0.85, tw=0.6+0.4*Math.sin(t*6+i*1.7+side), col=cols[(i+side)%cols.length];
        if(lit){ const g=ctx.createRadialGradient(bx,by,0,bx,by,16*k); g.addColorStop(0,rgba(col,0.65*tw)); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.fillRect(bx-16*k,by-16*k,32*k,32*k); }
        ctx.fillStyle=lit?col:'#3A3A3A'; ctx.beginPath(); ctx.ellipse(bx,by,3.6*k,5.6*k,0,0,TAU); ctx.fill(); } }); },
  scan(ctx,T,G,tp){ if(tp<=0) return; const {x,y,cardW,cardH,k,op}=G; rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip();
    ctx.globalAlpha=op*tp; ctx.fillStyle='rgba(0,0,0,.2)'; for(let yy=y;yy<y+cardH;yy+=4*k) ctx.fillRect(x,yy,cardW,1.6*k); },
  pixelgrid(ctx,T,G,tp){ if(tp<=0) return; const {x,y,cardW,cardH,k,op}=G, s=14*k; rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip(); ctx.globalAlpha=op*tp;
    for(let gx=0;gx*s<cardW;gx++) for(let gy=0;gy*s<cardH;gy++){ const v=hr(gx*13+gy,51); if(v<0.3){ ctx.fillStyle='rgba(0,0,0,.13)'; } else if(v>0.88){ ctx.fillStyle='rgba(255,255,255,.09)'; } else continue; ctx.fillRect(x+gx*s,y+gy*s,s,s); } }
};
// ---------- encima de todo ----------
const FX_OVER = {
  bignum(ctx,T,G){ const {cx,y,cardH,k,t,tl,F,c}=G; if(t<tl.click) return; const e=easeOutBack(clamp((t-tl.click-0.1)/0.5)); if(e<=0) return;
    const txt=String(c.hito||'1K').slice(0,12); ctx.translate(cx,y-cardH*0.55); ctx.scale(e,e); ctx.font=`800 ${88*k}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='middle';
    const g=ctx.createLinearGradient(0,-44*k,0,44*k); g.addColorStop(0,'#FFF3C4'); g.addColorStop(0.5,'#FFC107'); g.addColorStop(1,'#B8860B');
    ctx.lineWidth=10*k; ctx.lineJoin='round'; ctx.strokeStyle='rgba(30,20,0,.85)'; ctx.strokeText(txt,0,0); ctx.fillStyle=g; ctx.fillText(txt,0,0); },
  countdown(ctx,T,G){ const {cx,y,cardH,k,t,tl,F,c,op}=G; if(c.countdown===false) return; const a=0.5, b=tl.click-0.05; if(t<a||t>=b) return;
    const seg=(b-a)/3, i=Math.floor((t-a)/seg), lt=(t-a-i*seg)/seg; ctx.globalAlpha=op*(1-lt*lt); ctx.translate(cx,y-cardH*0.6);
    const z=0.6+easeOutBack(clamp(lt/0.4))*0.6; ctx.scale(z,z); ctx.font=`800 ${80*k}px ${F}`; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.lineWidth=9*k; ctx.lineJoin='round'; ctx.strokeStyle='rgba(0,0,0,.8)'; ctx.strokeText(String(3-i),0,0); ctx.fillStyle=T.flash; ctx.fillText(String(3-i),0,0); }
};

function themeBackRaw(ctx,T,G){
  const t=G.t, tl=G.tl; if(t<tl.click) return;
  let e=easeIO(clamp((t-tl.click)/0.5)); if(tl.bellT!==null && t>tl.bellT) e+=0.5*Math.exp(-(t-tl.bellT)*2.5);
  (T.back||[]).forEach(n=>{ if(FX_BACK[n]){ ctx.save(); FX_BACK[n](ctx,T,G,e); ctx.restore(); } });
  if(G.particleFrame===null) return;
  themeParticles(ctx,T,G.particleFrame||G);
}
function themeParticles(ctx,T,G){
  const t=G.t,tl=G.tl;
  if(t<tl.click) return;
  const waves=[[tl.click,G.bcx,0]]; if(tl.bellT!==null) waves.push([tl.bellT,G.bellX,1]);
  (T.particles||[]).forEach((sp,si)=>{ const f=sp.shape?(sp.motion==='self'?SELF[sp.shape]:genPart):FX_PART[sp.type]; if(!f) return;
    waves.forEach(([t0,wx,wave])=>{ const n=wave?(sp.bellCount??Math.max(1,Math.round(sp.count*0.7))):sp.count, life=sp.life||1.6;
      for(let i=0;i<n;i++){ const u=j=>hr(i+wave*101+si*37,j), age=t-t0-(sp.stagger||0)*i-u(9)*(sp.jitter??0.15);
        if(age<0 || age>life) continue; ctx.save(); f(ctx,{i,n,wave,age,life,u,wx,sp,T,G}); ctx.restore(); } }); });
}
function themeCard(ctx,T,G,tp,tb){
  const {x,y,cardW,cardH,k,op,t,tl}=G; if(tp<=0) return;
  ctx.save(); rr(ctx,x,y,cardW,cardH,cardH/2); ctx.clip();
  const Rmax=Math.hypot(cardW,cardH);
  const layer=(stops,cxp,p)=>{ const g=T.gradDir==='h'?ctx.createLinearGradient(x,y,x+cardW,y):ctx.createLinearGradient(x,y,x,y+cardH);
    stops.forEach(([o,col])=>g.addColorStop(o,col)); ctx.beginPath(); ctx.arc(cxp,G.cy,Math.max(0.01,p*Rmax),0,TAU); ctx.fillStyle=g; ctx.fill();
    if(p<1){ ctx.globalAlpha=op*(1-p); ctx.lineWidth=18*k; ctx.strokeStyle=T.flash; ctx.stroke(); ctx.globalAlpha=op; } };
  layer(T.grad,G.bcx,tp); if(tb>0 && T.grad2) layer(T.grad2,G.bellX,tb);
  [tl.click,tl.bellT].forEach(t0=>{ if(t0===null) return; const sp=(t-t0-0.3)/0.7; if(sp<=0||sp>=1) return;
    const sx=x-cardH+sp*(cardW+2*cardH), g=ctx.createLinearGradient(sx-90*k,0,sx+90*k,0);
    g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(0.5,'rgba(255,255,255,0.22)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.fillRect(x,y,cardW,cardH); });
  if(tl.bellT!==null && t>tl.bellT){ const fp=clamp((t-tl.bellT)/0.7); if(fp<1){ const g=ctx.createRadialGradient(G.bellX,G.cy,0,G.bellX,G.cy,cardH*(0.6+fp*3));
    g.addColorStop(0,rgba(T.flash,0.6*(1-fp))); g.addColorStop(1,rgba(T.flash,0)); ctx.fillStyle=g; ctx.fillRect(x,y,cardW,cardH); } }
  ctx.restore();
}
function themeOutline(ctx,T,G,tp){
  const {x,y,cardW,cardH,cx,cy,k,op,t,tl}=G; if(tp<=0 || !T.outline) return;
  let a=tp; if(T.neon && t-tl.click<0.45) a*=hr(Math.floor(t*24),5)>0.35?1:0.25;
  if(tl.bellT!==null && t>tl.bellT) a+=0.6*Math.exp(-(t-tl.bellT)*3);
  let g; if(T.rgb){ const an=t*1.6, dx=Math.cos(an)*cardW/2, dy=Math.sin(an)*cardH/2; g=ctx.createLinearGradient(cx-dx,cy-dy,cx+dx,cy+dy); }
  else g=ctx.createLinearGradient(x,y,x+cardW,y+cardH);
  T.outline.forEach((col,i)=>g.addColorStop(i/Math.max(1,T.outline.length-1),col));
  ctx.save(); rr(ctx,x,y,cardW,cardH,cardH/2); ctx.strokeStyle=g;
  if(T.neon){ ctx.globalAlpha=op*clamp(a*0.22); ctx.lineWidth=16*k; ctx.stroke(); ctx.globalAlpha=op*clamp(a*0.45); ctx.lineWidth=7*k; ctx.stroke(); }
  ctx.globalAlpha=op*clamp(a); ctx.lineWidth=(T.neon?3:2.4)*(T.outlineW||1)*k; ctx.stroke(); ctx.restore();
}
function themeLayer(ctx,list,fx,T,G,tp){ (list||[]).forEach(n=>{ if(fx[n]){ ctx.save(); fx[n](ctx,T,G,tp); ctx.restore(); } }); }
function shakeAmt(t,tl){ let a=0; if(t>tl.click) a=Math.max(Math.exp(-(t-tl.click)*6),0.12); if(tl.bellT!==null&&t>tl.bellT) a=Math.max(a,Math.exp(-(t-tl.bellT)*6)); return a; }


// v4.1: "Tamaño de los efectos" (c.fxSize 0–100 %) e "Intensidad del brillo/aura" (c.fxGlow 0–150 %).
// Los efectos se dibujan en una capa: los adornos grandes se encogen y la capa se apaga suavemente a una distancia de la tarjeta
// que depende del tamaño (contenidos, nunca cortados de golpe). 100 % = el aspecto grande de la v4.0. Sin fxSize = como la v4.0.
const _fxL = {};
function fxLayer(w,h){ const k=w+'x'+h; if(!_fxL[k]){ for(const q in _fxL) delete _fxL[q]; _fxL[k]=new OffscreenCanvas(Math.max(1,w),Math.max(1,h)); } return _fxL[k]; }
function themeBack(ctx,T,G){ const c=G.c||{};
  if(G.layerAlpha===undefined && c.fxSize===undefined && c.fxGlow===undefined) return themeBackRaw(ctx,T,G);
  const layerAlpha=G.layerAlpha??1;
  const size=G.layerAlpha!==undefined&&c.fxSize===undefined&&c.fxGlow===undefined?1:clamp((c.fxSize===undefined?30:+c.fxSize)/100,0,1), glow=clamp((c.fxGlow===undefined?100:+c.fxGlow)/100,0,1.5);
  if(size<=0.001||glow<=0.001) return;
  const cv=ctx.canvas, L=fxLayer(cv.width,cv.height), lx=L.getContext('2d'), M=ctx.getTransform();
  lx.setTransform(1,0,0,1,0,0); lx.globalCompositeOperation='source-over'; lx.clearRect(0,0,L.width,L.height);
  lx.setTransform(M); lx.globalAlpha=ctx.globalAlpha;
  if(size<0.999){ const s=0.45+0.55*size; lx.translate(G.cx,G.cy); lx.scale(s,s); lx.translate(-G.cx,-G.cy); }
  themeBackRaw(lx,T,G);
  if(size<0.999){ const base=Math.min(G.cardH,160*(G.k||1)), R=base*(0.25+2.6*size), rx=G.cardW/2+R, ry=G.cardH/2+R;
    lx.setTransform(M); lx.globalAlpha=1; lx.globalCompositeOperation='destination-in'; lx.translate(G.cx,G.cy); lx.scale(rx/ry,1);
    const g=lx.createRadialGradient(0,0,Math.max(1,Math.min(ry*0.6,G.cardH/2+R*0.35)),0,0,ry); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(1,'rgba(0,0,0,0)');
    lx.fillStyle=g; lx.fillRect(-1e5,-1e5,2e5,2e5); lx.globalCompositeOperation='source-over'; }
  ctx.save(); (ctx.__devSet||((...a)=>ctx.setTransform(...a)))(1,0,0,1,0,0); ctx.globalAlpha=layerAlpha*Math.min(1,glow); ctx.drawImage(L,0,0); if(glow>1){ ctx.globalAlpha=layerAlpha*(glow-1); ctx.drawImage(L,0,0); } ctx.restore(); }
