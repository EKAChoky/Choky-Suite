// ---------- v4.8: MASCOTA REACTIVA (PNGTuber) — pestaña Stream y capa de Escenas ----------
// La mascota (tu perrita, la dibujada o cualquier imagen) reacciona a tu voz: rebote, pulso, boca («hablando»), brillo del tema,
// temblor al gritar, inclinación, saltito al empezar a hablar y partículas al gritar. En reposo respira, parpadea y (la perrita)
// saluda con la pata de vez en cuando.
// De dónde sale la voz:
//  · en OBS: obs-websocket v5 (InputVolumeMeters de tu micro) → rxFeed()
//  · en la vista previa: tu micrófono (getUserMedia) → rxFeed(); sin micro: una «voz» de ejemplo para ver los ajustes
//  · en un video: c._env = {r, v:[...]} (nivel de tu audio cada 1/r s): «Exportar con mi audio», exacto fotograma a fotograma
// Sin conexión con OBS: solo la animación de reposo (nunca da error).
var RX_LIVE = {mul:0, at:0, src:'none'};   // último nivel recibido (lineal 0..1) y de dónde
function rxFeed(mul,src){ RX_LIVE.mul=Math.max(0,Math.min(1,+mul||0)); RX_LIVE.at=Date.now(); RX_LIVE.src=src||RX_LIVE.src; }
// nivel lineal → 0..1 con la puerta de ruido (dB) y la sensibilidad
function rxNorm(c,mul){ const gate=Math.min(-5,+c.rx_gate||-45), db=mul>1e-6?20*Math.log10(mul):-120; if(db<gate) return 0;
  return clamp((db-gate)/(-gate)*((+c.rx_sens||100)/100)); }
const rxTau = (c,up)=>Math.max(0.005,(up?(+c.rx_att||40):(+c.rx_rel||180))/1000);
// «voz» de ejemplo para la vista previa sin micro: frases con sílabas, pausas y un grito de vez en cuando (repetible)
function rxDemoMul(t){ const P=7.2, q=((t%P)+P)%P, k=Math.floor(t/P); if(q>5.2) return 0.002;
  const syl=0.5+0.5*Math.sin(TAU*q*4.3+hr(k,1)*6)*Math.sin(TAU*q*1.1+1), shout=(q>3.6&&q<4.4&&k%2===0)?0.95:0;
  return Math.max(0.002, Math.min(1, (q<0.15||q>5.0?0.05:0.18+0.32*syl) + shout)); }
// envolvente suavizada de un audio (para videos): se calcula una vez por audio y ajustes (exacta y repetible)
const RX_CACHE = new Map();
function rxSmoothEnv(c){ const E=c._env, key=E.id+'|'+[c.rx_gate,c.rx_sens,c.rx_att,c.rx_rel,c.rx_grito,c.rx_dimVel].join(','); let r=RX_CACHE.get(key); if(r) return r;
  const n=E.v.length, dt=1/E.r, sm=new Float32Array(n), talk=new Float32Array(n), lit=new Float32Array(n), tl=rxLitTau(c); let s=0, ts=-1, l=0;
  for(let i=0;i<n;i++){ const x=rxNorm(c,E.v[i]), tau=rxTau(c,x>s); s+=(x-s)*(1-Math.exp(-dt/tau)); sm[i]=s; if(s>0.08&&ts<0) ts=i*dt; else if(s<0.03) ts=-1; talk[i]=ts; l+=(clamp(s*5)-l)*(1-Math.exp(-dt/tl)); lit[i]=l; }
  r={sm,talk,lit,dt}; if(RX_CACHE.size>6) RX_CACHE.clear(); RX_CACHE.set(key,r); return r; }
// estado en vivo (OBS / micro / ejemplo): se suaviza entre fotogramas
const RX_ST = {s:0, t:-1, ts:-1, idle:0, l:0};
// v4.10: «Oscurecer cuando estoy callado»: qué tan «encendida» está (0 callada → 1 hablando), con su propia velocidad
const rxLitTau = c=>Math.max(0.03,(+c.rx_dimVel||300)/1000);
// nivel en el instante t → {lvl 0..1 (con la intensidad máxima), talk (s desde que empezó a hablar, -1 = callado), shout}
function rxAt(c,t){ const mx=clamp((+c.rx_max||100)/100,0,1.5), gr=clamp((+c.rx_grito||80)/100);
  if(c._env&&c._env.v&&c._env.v.length){ const S=rxSmoothEnv(c), i=Math.max(0,Math.min(S.sm.length-1,Math.floor(t/S.dt))), s=S.sm[i], ts=S.talk[i];
    return {lvl:s*mx, raw:s, talk:ts<0?-1:t-ts, shout:s>=gr, lit:S.lit[i]}; }
  const live=typeof inObs==='function'&&inObs(), fresh=Date.now()-RX_LIVE.at<1500, mic=RX_LIVE.src==='mic'&&fresh;
  const mul=(live||mic)?(fresh?RX_LIVE.mul:0):rxDemoMul(t), x=rxNorm(c,mul);
  let dt=RX_ST.t<0?0:t-RX_ST.t; if(dt<0||dt>0.5){ dt=0; RX_ST.s=x; RX_ST.ts=-1; RX_ST.l=clamp(x*5); } RX_ST.t=t;
  RX_ST.s+=(x-RX_ST.s)*(1-Math.exp(-dt/rxTau(c,x>RX_ST.s))); const s=RX_ST.s;
  if(s>0.08&&RX_ST.ts<0) RX_ST.ts=t; else if(s<0.03) RX_ST.ts=-1; RX_ST.l+=(clamp(s*5)-RX_ST.l)*(1-Math.exp(-dt/rxLitTau(c)));
  return {lvl:s*mx, raw:s, talk:RX_ST.ts<0?-1:t-RX_ST.ts, shout:s>=gr, lit:RX_ST.l}; }
// parpadeo al azar (repetible): ~0,13 s cada 2,5–6 s
function rxBlink(t){ let a=0; for(let k=Math.max(0,Math.floor(t/4.2)-1);k<=Math.floor(t/4.2)+1;k++){ const t0=k*4.2+hr(k,7)*2.4; if(t>=t0&&t<t0+0.13) a=1; } return a; }
// la perrita saluda con la pata «de vez en cuando» (cada ~11 s, solo callada)
function rxPaw(t){ const P=11, q=(((t-2)%P)+P)%P; if(q>=1.5) return 0; const e=Math.sin(Math.PI*q/1.5); return e*(0.10+0.17*Math.sin(TAU*q*2.2)); }
const RX_STYLES = [['rx_bounce','Rebote'],['rx_pulse','Escala / pulso'],['rx_mouth','Boca (imagen «hablando»)'],['rx_glow','Brillo / aura del tema'],['rx_shake','Temblor al gritar'],['rx_tilt','Inclinación'],['rx_hop','Saltito al empezar a hablar'],['rx_parts','Partículas del tema al gritar']];
ELEMENTS.mascota_rx = { label:'Mascota reactiva (PNGTuber)', tab:'stream', persistable:true, alwaysOn:true, obsAudio:true,
  hint:'Tu mascota reacciona a tu voz. En OBS lee el nivel de tu micro con obs-websocket (Ajustes → OBS (WebSocket)). En la vista previa usa «Probar con mi micrófono» o una voz de ejemplo. Con «Exportar con mi audio» haces un video que reacciona a tu grabación.',
  obsHint:'En OBS siempre está visible (no hace falta marcar nada). En OBS: Herramientas → Ajustes del servidor WebSocket → Habilitar (puerto 4455). Si no puede conectar con OBS, se queda en reposo (respira y parpadea).',
  defaults:{rx_src:'mascota', img_rx:'', img_rx_talk:'', img_rx_blink:'', rx_input:'', rx_sens:100, rx_gate:-45, rx_att:40, rx_rel:180, rx_max:100, rx_grito:80,
    rx_bounce:true, rx_pulse:true, rx_mouth:true, rx_glow:true, rx_shake:true, rx_tilt:false, rx_hop:true, rx_parts:true, rx_frame:'none', rx_shadow:true, rx_idle:true, rx_dim:false, rx_dimAmt:45, rx_brillo:15, rx_dimVel:300, pos:'br', scale:1, dur:12},
  fields:[{k:'rx_src',t:'select',label:'Imagen',rerender:true,opts:[['mascota','Mi mascota (la de Mi perfil: tu perrita)'],['dibujada','La mascota dibujada'],['img','Otra imagen (PNG / GIF)']]},
    {k:'img_rx',t:'image',label:'Imagen (normal)',maxPx:1600,show:c=>c.rx_src==='img'},
    {k:'img_rx_talk',t:'image',label:'Imagen «hablando» (boca abierta, opcional)',maxPx:1600},
    {k:'img_rx_blink',t:'image',label:'Imagen «parpadeo» (opcional)',maxPx:1600},
    {k:'rx_input',t:'text',label:'Entrada del micro en OBS (vacío = la que parezca un micro)',list:'obsInputsDL'},
    ...RX_STYLES.map(([k,l])=>({k,t:'check',label:l})),
    {k:'rx_sens',t:'range',label:'Sensibilidad',min:20,max:300,step:5,unit:' %'},{k:'rx_gate',t:'range',label:'Umbral (puerta de ruido)',min:-80,max:-10,step:1,unit:' dB'},
    {k:'rx_att',t:'range',label:'Ataque (suavizado al subir)',min:5,max:300,step:5,unit:' ms'},{k:'rx_rel',t:'range',label:'Caída (suavizado al bajar)',min:20,max:1000,step:10,unit:' ms'},
    {k:'rx_max',t:'range',label:'Intensidad máxima',min:10,max:150,step:5,unit:' %'},{k:'rx_grito',t:'range',label:'Desde cuándo es un grito',min:40,max:100,step:1,unit:' %'},
    {k:'rx_dim',t:'check',label:'Oscurecer cuando estoy callado (y brillar al hablar)'},
    {k:'rx_dimAmt',t:'range',label:'Cuánto se oscurece callada',min:0,max:80,step:1,unit:' %',show:c=>!!c.rx_dim},{k:'rx_brillo',t:'range',label:'Cuánto brilla al hablar',min:0,max:60,step:1,unit:' %',show:c=>!!c.rx_dim},
    {k:'rx_dimVel',t:'range',label:'Velocidad del cambio',min:50,max:1500,step:10,unit:' ms',show:c=>!!c.rx_dim},
    {k:'rx_idle',t:'check',label:'En reposo: respira, parpadea (y la perrita saluda a veces)'},
    {k:'rx_frame',t:'select',label:'Marco',opts:[['none','Sin marco'],['circle','Círculo con el color del tema']]},{k:'rx_shadow',t:'check',label:'Sombra'},
    {k:'dur',t:'range',label:'Duración (videos sin audio)',min:4,max:60,step:1,unit:' s'}],
  sounds:[], noSoundPanel:true, cues:()=>[],
  dur:c=>c._persist?Infinity:(c._env&&c._env.v?Math.max(0.5,c._env.v.length/c._env.r):Math.max(4,+c.dur||12)),
  idle:()=>[0,0], still:c=>3.9, noLayout:['card','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  usesMascot:c=>c.rx_src!=='img',
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const T=themeFor(c,alpha), P=palOf(c), u=unitOf(W,H)*(+c.scale||1), S=rxAt(c,t), L=S.lvl;
    const base=c.rx_src==='img'?imgOf(c.img_rx):null, talkI=imgOf(c.img_rx_talk), blinkI=imgOf(c.img_rx_blink);
    const parts=c.rx_src==='mascota'&&mascotParts, img0=c.rx_src==='mascota'?mascotImg:base;
    const hh=380*u, ar=img0&&img0.width?Math.min(1.4,img0.width/img0.height):0.85, ww=hh*ar, fr=c.rx_frame==='circle', bw=fr?hh*1.12:ww, bh=fr?hh*1.12:hh;
    const {x,y}=place(W,H,c,bw,bh,60), cx=x+bw/2, by=y+bh;
    const op=clamp(t/0.25)*(c._persist?1:1-clamp((t-(elDur(c)-0.35))/0.35)); if(op<=0.003) return;
    const idle=c.rx_idle!==false, br=idle?Math.sin(TAU*t/3.6):0;
    // movimiento por la voz
    let dy=0, sc=1, rot=0, sx=0, sy=0;
    if(c.rx_bounce!==false) dy-=L*42*u*Math.abs(Math.sin(TAU*t*3.1));
    if(c.rx_pulse!==false) sc*=1+0.10*L;
    if(c.rx_tilt) rot+=L*0.10*Math.sin(TAU*t*1.7);
    if(c.rx_hop!==false&&S.talk>=0&&S.talk<0.35){ dy-=Math.sin(Math.PI*S.talk/0.35)*34*u; }
    if(c.rx_shake!==false&&S.shout){ const f=Math.floor(t*40); sx=(hr(f,61)-0.5)*16*u; sy=(hr(f,62)-0.5)*12*u; }
    const talking=L>0.12, blink=idle&&rxBlink(t)>0&&!talking;
    ctx.save(); ctx.globalAlpha=op;
    // aura del tema
    const acc=(T&&T.flash)||P.acc;
    if(c.rx_glow!==false&&L>0.02){ const R=hh*(0.55+0.25*L), g=ctx.createRadialGradient(cx,by-hh*0.5,R*0.2,cx,by-hh*0.5,R); g.addColorStop(0,rgba(acc,0.55*L)); g.addColorStop(1,rgba(acc,0)); ctx.fillStyle=g; ctx.fillRect(cx-R,by-hh*0.5-R,2*R,2*R); }
    ctx.translate(cx+sx,by+dy+sy); ctx.rotate(rot); ctx.scale(sc*(1-0.005*br),sc*(1+0.012*br));
    if(fr){ const R=bh/2; ctx.save(); ctx.beginPath(); ctx.arc(0,-R,R,0,TAU); if(c.rx_shadow!==false){ ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=24*u; ctx.shadowOffsetY=8*u; }
      ctx.fillStyle=rgba(P.bg||'#15121D',0.92); ctx.fill(); ctx.restore(); ctx.save(); ctx.lineWidth=7*u; const og=ctx.createLinearGradient(-R,-2*R,R,0); const ol=(T&&T.outline)||[P.acc,P.acc2||P.acc]; ol.forEach((col,i,a)=>og.addColorStop(i/Math.max(1,a.length-1),col));
      ctx.strokeStyle=og; ctx.beginPath(); ctx.arc(0,-R,R-3.5*u,0,TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0,-R,R-7*u,0,TAU); ctx.clip(); ctx.translate(0,-(bh-hh)/2); }
    else if(c.rx_shadow!==false){ ctx.save(); ctx.fillStyle='rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0,0,ww*0.38,10*u,0,0,TAU); ctx.filter=`blur(${6*u}px)`; ctx.fill(); ctx.restore(); }
    // imagen: hablando / parpadeo / normal. Sin imagen «hablando»: la boca se nota con un estirón al ritmo de la voz
    const pick=(talking&&c.rx_mouth!==false&&talkI)?talkI:(blink&&blinkI)?blinkI:null;
    if(c.rx_dim){ const f=clamp(S.lit||0), da=clamp((+c.rx_dimAmt||0)/100,0,0.8), bb=clamp((+c.rx_brillo||0)/100,0,0.6); ctx.filter=`brightness(${((1-da*(1-f))*(1+bb*f)).toFixed(3)}) saturate(${(1-0.45*(da/0.8)*(1-f)).toFixed(3)})`; }   /* v4.10 */
    if(c.rx_mouth!==false&&!talkI&&talking){ ctx.scale(1-0.02*L,1+0.05*L*Math.abs(Math.sin(TAU*t*5.3))); }
    if(pick){ const r=Math.min(hh/pick.height,hh*1.4/pick.width); ctx.drawImage(pick,-pick.width*r/2,-pick.height*r,pick.width*r,pick.height*r); }
    else if(parts){ const Pm=mascotParts, r=Math.min(hh/Pm.h,hh*1.4/Pm.w); ctx.translate(-Pm.w*r/2,-Pm.h*r); ctx.scale(r,r); ctx.drawImage(Pm.body,0,0);
      const wv=(idle&&!talking)?rxPaw(t):(talking?0.06*L:0); ctx.translate(Pm.px,Pm.py); ctx.rotate(wv); ctx.translate(-Pm.px,-Pm.py); ctx.drawImage(Pm.paw,0,0); }
    else if(c.rx_src==='img'&&base){ const r=Math.min(hh/base.height,hh*1.4/base.width); ctx.drawImage(base,-base.width*r/2,-base.height*r,base.width*r,base.height*r); }
    else if(c.rx_src==='img'){ ctx.fillStyle='rgba(255,255,255,.12)'; rr(ctx,-hh*0.4,-hh,hh*0.8,hh,24*u); ctx.fill(); ctx.fillStyle='#FFFFFF'; ctx.font=`700 ${22*u}px Inter, sans-serif`; ctx.textAlign='center'; ctx.fillText('Sube tu imagen',0,-hh/2); }
    else { const sv=[mascotImg,mascotParts]; if(c.rx_src==='dibujada'){ mascotImg=null; mascotParts=null; } try{ drawMascotRaw(ctx,0,0,hh,idle?t:0,'peek'); } finally{ mascotImg=sv[0]; mascotParts=sv[1]; } }
    ctx.restore();
    // partículas del tema al gritar
    if(c.rx_parts!==false&&S.raw>0.3){ const sp=T&&(T.particles||[]).find(p=>p.shape), cols=sp?sp.colors:((T&&T.outline)||[acc,'#FFFFFF']), shape=sp&&SHAPES[sp.shape]?SHAPES[sp.shape]:null, nP=S.shout?14:0;
      ctx.save(); ctx.globalAlpha=op;
      for(let i=0;i<nP;i++){ const p=((t*0.9+hr(i,71))%1), a=TAU*hr(i,72), d=hh*(0.35+0.55*p), px=cx+Math.cos(a)*d, py=by-hh*0.5+Math.sin(a)*d*0.8, al=Math.sin(Math.PI*p);
        ctx.save(); ctx.globalAlpha=op*al; ctx.translate(px,py); ctx.rotate(TAU*p); const sz=u*(1.6+hr(i,73));
        if(shape) shape(ctx,sz,cols[i%cols.length],{age:t,u:j=>hr(i,j+80),G:{t,F:'Inter'}}); else { ctx.fillStyle=cols[i%cols.length]; star4(ctx,0,0,9*sz); } ctx.restore(); }
      ctx.restore(); } },
  name:c=>'MascotaReactiva' };
