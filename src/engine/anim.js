// ---------- v4.4 (M1): BIBLIOTECA DE ANIMACIONES (todas las pestañas, videos y OBS) ----------
// Cada elemento puede cambiar su entrada y su salida por una de la biblioteca (cfg.aIn / cfg.aOut; 'own' = la suya de siempre).
// Mientras entra, el elemento se dibuja ya montado (su instante de reposo r0) y la biblioteca lo mueve; después sigue su línea de
// tiempo normal (desplazada); al salir se congela en r1 y la biblioteca lo saca. Todo va por tiempo (igual a 24, 30, 60 o 120 fps),
// con curvas suaves (nunca lineal) y una intensidad 0–200 %. Las animaciones «de texto» (máquina de escribir, palabra a palabra,
// línea a línea, cascada) son de verdad por letra/palabra/línea en Carteles; en el resto se aplican como barridos por pasos.
const ANIM_IN = [['own','La suya (de siempre)'],['theme','La del tema (temas propios)'],['slide','Deslizar'],['scale','Escalar'],['pop','Pop con rebote'],['elastic','Elástico'],['bounce','Botar'],
  ['flip','Giro 3D'],['blur','Desenfoque'],['wipe','Barrido (máscara)'],['type','Máquina de escribir'],['word','Palabra a palabra'],['line','Línea a línea'],
  ['cascade','Cascada de letras'],['glitch','Glitch'],['split','Partido en dos']];
const ANIM_EASE = [['smooth','Suave'],['snappy','Rápida y seca'],['bouncy','Con rebote'],['elastic','Elástica']];
const ANIM_DIR = [['l','Desde la izquierda'],['r','Desde la derecha'],['u','Desde abajo'],['d','Desde arriba']];
const ANIM_DEF = {aIn:'own', aOut:'own', aEase:'snappy', aInt:100, aDir:'u', aLen:0.6};
// curvas (p 0→1). bouncy/elastic pasan de 1 y vuelven (rebote); la intensidad k cambia cuánto
const easeOutBackK = (x,s)=>{ const c3=s+1; return 1+c3*((x-1)**3)+s*((x-1)**2); };
const easeOutElastic = (x,k)=>x<=0?0:x>=1?1:1+Math.pow(2,-10*x)*Math.sin((x*10-0.75)*(2*Math.PI/3))*Math.min(1.6,0.6+0.6*k);
const easeOutBounce = x=>{ const n=7.5625, d=2.75; if(x<1/d) return n*x*x; if(x<2/d) return n*(x-=1.5/d)*x+0.75; if(x<2.5/d) return n*(x-=2.25/d)*x+0.9375; return n*(x-=2.625/d)*x+0.984375; };
const ANIM_CURVE = { smooth:(p)=>1-Math.pow(1-p,3), snappy:(p)=>p>=1?1:1-Math.pow(2,-10*p)*(1-p*0.02), bouncy:(p,k)=>easeOutBackK(p,1.70158*Math.max(0.2,k)), elastic:(p,k)=>easeOutElastic(p,k) };
const animCurve = (c,p)=>(ANIM_CURVE[c.aEase]||ANIM_CURVE.snappy)(clamp(p), (c.aInt??100)/100);
// «La del tema»: la entrada que tenga el tema propio (si no tiene, la del elemento)
const animThemed = a=>c=>{ let v=c&&c[a]; if(v==='theme'){ const T=c.tema&&THEMES[c.tema]; v=(T&&T.motion)||'own'; } return v||'own'; };
const aInOf = animThemed('aIn'), aOutOf = animThemed('aOut');
const animOn = c=>!!c&&!(ELEMENTS[c.kind]&&ELEMENTS[c.kind].nativeAnim)&&(aInOf(c)!=='own'||aOutOf(c)!=='own');   // Carteles: animación propia (por letra/palabra/línea)
// instantes en reposo del elemento [r0 (ya ha entrado), r1 (aún no sale)]
function animRest(c,el,D){ if(el.restT){ const r=el.restT(c); if(r) return r; }
  if(el.bboxT){ const b=el.bboxT(c).filter(t=>t>=0&&t<D); if(b.length) return [Math.min(...b),Math.max(...b)]; }
  return [Math.min(0.9,D*0.3), Math.max(Math.min(0.9,D*0.3), D-Math.min(0.7,D*0.2))]; }
// tiempo de salida → tiempo del elemento (y la fase de la biblioteca: pin 0→1 entrando, pout 0→1 saliendo)
function animTime(c,el,t,D){ const A=clamp(+c.aLen||0.6,0.15,3), [r0,r1]=animRest(c,el,D), inOn=aInOf(c)!=='own', outOn=aOutOf(c)!=='own';
  const sh=inOn?r0-A:0; let te=inOn?Math.max(r0,t+sh):t; if(outOn) te=Math.min(te,r1); else te=Math.min(te,D);
  const pin=inOn?clamp(t/A):1, pout=outOn?clamp((t-(D-A))/A):0; return {te,pin,pout,A,sh,r0,r1}; }
// los sonidos siguen al elemento (su línea de tiempo se desplaza); los de antes del reposo se reparten en la entrada
function animCues(c,cues){ if(!animOn(c)||aInOf(c)==='own') return cues; const el=elOf(c), D=el.dur(c); if(!isFinite(D)) return cues;
  const A=clamp(+c.aLen||0.6,0.15,3), [r0]=animRest(c,el,D);
  return cues.map(q=>{ const t=+q[1]; const o=t<r0?t*A/Math.max(r0,1e-3):t-r0+A; return [q[0],Math.min(D-0.01,o),...q.slice(2)]; }); }
// cuánto puede crecer/moverse por la biblioteca (para la caja de «nunca cortado»): [escala máxima, desplazamiento en fracción del tamaño]
function animPad(c){ if(!animOn(c)) return [1,0]; const k=(c.aInt??100)/100, e=c.aEase; let s=1, d=0;
  for(const a of [aInOf(c),aOutOf(c)]){ if(!a||a==='own') continue;
    if(a==='pop'||a==='elastic'||e==='bouncy'||e==='elastic') s=Math.max(s,1+0.12+0.18*k); else if(a==='scale'||a==='blur') s=Math.max(s,1.08);
    if(a==='slide'||a==='bounce'||a==='split') d=Math.max(d,0.22*k*(e==='bouncy'||e==='elastic'?1.25:1)); if(a==='glitch') d=Math.max(d,0.06*k); }
  return [Math.min(s,1.7),Math.min(d,0.5)]; }
const ANIM_OFF = {};
function animOff(W,H,i){ const k=W+'x'+H+'_'+(i||0); return ANIM_OFF[k]||(ANIM_OFF[k]=new OffscreenCanvas(W,H)); }
// estado de la biblioteca en la fase q (0 = fuera, 1 = en reposo) para el tipo a. B = caja en el lienzo.
function animComposite(ctx,src,W,H,c,a,q,B,t,paint,group=false){
  // El compositor acepta vectores en vivo sin reservar un lienzo por capa.
  const draw=(x=0,y=0)=>{
    if(!paint){ ctx.drawImage(src,x,y); return; }
    if(!x&&!y){ paint(); return; }
    ctx.save(); ctx.translate(x,y); paint(); ctx.restore();
  };
  const alpha=paint?ctx.globalAlpha:1;
  if(q>=1){ draw(); return; } if(q<=0&&a!=='glitch') return;
  const k=(c.aInt??100)/100, e=animCurve(c,q), cx=(B.x0+B.x1)/2, cy=(B.y0+B.y1)/2, bw=Math.max(1,B.x1-B.x0), bh=Math.max(1,B.y1-B.y0), dir=c.aDir||'u';
  const dvx=dir==='l'?-1:dir==='r'?1:0, dvy=dir==='u'?1:dir==='d'?-1:0, fade=clamp(q*3);
  const put=(tx,ty,s,al,extra)=>{ ctx.save(); ctx.globalAlpha=alpha*(clamp(al)); ctx.translate(cx+tx,cy+ty); if(extra) extra(); ctx.scale(s.x??s,s.y??s); ctx.translate(-cx,-cy); draw(); ctx.restore(); };
  const clipDraw=(x0,y0,x1,y1,al,tx,ty)=>{ if(x1<=x0||y1<=y0) return; ctx.save(); ctx.globalAlpha=alpha*(clamp(al)); ctx.beginPath(); ctx.rect(x0+(tx||0),y0+(ty||0),x1-x0,y1-y0); ctx.clip(); draw(tx||0,ty||0); ctx.restore(); };
  const pad=Math.max(bw,bh)*0.04, X0=B.x0-pad, Y0=B.y0-pad, X1=B.x1+pad, Y1=B.y1+pad, PW=X1-X0, PH=Y1-Y0;
  switch(a){
    case 'fade': put(0,0,1,scEase(q)); break;
    case 'wobble': {
      const angle=Math.sin(q*TAU*1.6)*0.18*(1-q)*k;
      put(0,0,Math.max(.01,easeOutBack(q)),fade,()=>ctx.rotate(angle));
      break;
    }
    case 'slide': { const d=0.22*k*Math.max(bw*Math.abs(dvx),bh*Math.abs(dvy)); put(dvx*(1-e)*d, dvy*(1-e)*d, 1, fade); break; }
    case 'scale': put(0,0,lerp(0.55,1,e),fade); break;
    case 'pop': { const e2=c.aEase==='elastic'?easeOutElastic(q,k):easeOutBackK(q,1.70158*({smooth:0.45,snappy:0.8,bouncy:1.35}[c.aEase]??0.8)*Math.max(0.2,k)), s=Math.max(0.001,e2); put(0,0,s,clamp(q*4)); break; }   // la curva cambia el rebote
    case 'elastic': put(0,0,Math.max(0.001,easeOutElastic(q,k)),clamp(q*4)); break;
    case 'bounce': { const b=easeOutBounce(q), d=0.22*k*bh; put(0,-(1-b)*d*(dvy||1),1,clamp(q*4)); break; }
    case 'flip': { if(typeof gl3dDraw==='function'&&gl3dDraw(ctx,src,src.width,src.height,{x:B.x0,y:B.y0,w:bw,h:bh},{ry:(1-e)*Math.PI/2*(dvx<0?-1:1)*Math.min(1.2,k),rx:(1-e)*0.12,depth:10,alpha:clamp(q*2.5)})) break;   /* v4.9: perspectiva de verdad */
      const ang=(1-e)*Math.PI/2, sx=Math.max(0.002,Math.cos(ang)); put(0,0,{x:sx,y:1-0.08*Math.sin(ang)},clamp(q*2.5),()=>ctx.transform(1,0.12*Math.sin(ang)*(dvx||1),0,1,0,0)); break; }
    case 'blur': { const r=(1-e)*28*k*Math.max(W,H)/1920; ctx.save(); if(r>0.3) ctx.filter=`blur(${r.toFixed(1)}px)`; ctx.globalAlpha=alpha*(clamp(q*1.6)); ctx.translate(cx,cy); const s=lerp(1.08,1,e); ctx.scale(s,s); ctx.translate(-cx,-cy); draw(); ctx.restore(); break; }
    case 'wipe': { const w=e*(dvx?PW:PH); if(dvx>0) clipDraw(X1-w,Y0,X1,Y1,1); else if(dvx<0) clipDraw(X0,Y0,X0+w,Y1,1); else if(dvy>0) clipDraw(X0,Y1-w,X1,Y1,1); else clipDraw(X0,Y0,X1,Y0+w,1);
      if(q<1){ const lx=dvx>0?X1-w:dvx<0?X0+w:null, ly=dvy>0?Y1-w:dvy<0?Y0+w:null; ctx.save(); ctx.globalAlpha=alpha*(0.6*(1-q)); ctx.fillStyle='#FFFFFF'; const lw=Math.max(2,Math.min(W,H)*0.004);
        if(lx!==null) ctx.fillRect(lx-lw/2,Y0,lw,PH); else if(ly!==null) ctx.fillRect(X0,ly-lw/2,PW,lw); ctx.restore(); } break; }
    case 'type': { const n=Math.max(6,Math.round(14+10*k)), r=Math.floor(q*n+1e-6)/n, x=X0+PW*r; clipDraw(X0,Y0,x,Y1,1);
      if(q<1&&(Math.floor(t*4)%2===0||q<0.95)){ ctx.save(); ctx.fillStyle='#FFFFFF'; ctx.globalAlpha=alpha*(0.85); ctx.fillRect(x,cy-bh*0.32,Math.max(2,bh*0.05),bh*0.64); ctx.restore(); } break; }
    case 'word': { const n=5; for(let i=0;i<n;i++){ const qi=clamp(q*n*0.85-i*0.85+0.6), ei=animCurve(c,qi); if(qi<=0) continue; const x0=X0+PW*i/n, x1=X0+PW*(i+1)/n;
        ctx.save(); ctx.beginPath(); ctx.rect(x0,Y0,x1-x0,PH); ctx.clip(); ctx.globalAlpha=alpha*(clamp(qi*3)); ctx.translate((x0+x1)/2,cy+(1-ei)*bh*0.25*k); const s=lerp(0.7,1,ei); ctx.scale(s,s); ctx.translate(-(x0+x1)/2,-cy); draw(); ctx.restore(); } break; }
    case 'line': { const n=3; for(let i=0;i<n;i++){ const qi=clamp(q*n*0.8-i*0.8+0.4), ei=animCurve(c,qi); if(qi<=0) continue; const y0=Y0+PH*i/n, y1=Y0+PH*(i+1)/n;
        ctx.save(); ctx.beginPath(); ctx.rect(X0,y0,PW,y1-y0); ctx.clip(); ctx.globalAlpha=alpha*(clamp(qi*2.5)); draw(0,(1-ei)*(y1-y0)*0.9); ctx.restore(); } break; }
    case 'cascade': { const n=16; for(let i=0;i<n;i++){ const qi=clamp(q*1.9-i/n*0.9), ei=animCurve(c,qi); if(qi<=0) continue; const x0=X0+PW*i/n, x1=X0+PW*(i+1)/n;
        ctx.save(); ctx.beginPath(); ctx.rect(x0,Y0-bh,x1-x0,PH+2*bh); ctx.clip(); ctx.globalAlpha=alpha*(clamp(qi*2.2)); draw(0,-(1-ei)*bh*0.45*k); ctx.restore(); } break; }
    case 'glitch': { const g=1-q, seed=Math.floor(t*24);
      // Un contenedor desplaza el subárbol una vez. Cada hijo conserva su entrada.
      if(group){ put((hr(seed,80)-.5)*bw*.16*k*g,0,1,fade); break; } if(g<=0.02){ draw(); break; } const n=9, on=hr(seed,71)>0.25*g;
      for(let i=0;i<n;i++){ const y0=Y0+PH*i/n, y1=Y0+PH*(i+1)/n, off=(hr(seed,80+i)-0.5)*bw*0.16*k*g; clipDraw(X0-bw,y0,X1+bw,y1,on?clamp(q*2.2+0.2):0.25,off,0); }
      if(g>0.2){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=alpha*(0.35*g); draw(-bw*0.012*k*g,0); ctx.restore(); } break; }
    case 'split': { const d=(1-e)*bw*0.22*k; clipDraw(X0-bw,Y0,X1+bw,cy,fade,-d,0); clipDraw(X0-bw,cy,X1+bw,Y1,fade,d,0); break; }
    default: draw();
  } }
