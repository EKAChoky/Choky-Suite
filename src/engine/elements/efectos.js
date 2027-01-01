// ---------- v4.9: EFECTOS EN UN CLIC (pestaña Efectos): efectos superpuestos con transparencia para Premiere ----------
// Todos ocupan la pantalla entera (MOV con alfa / ProRes 4444 / WebM), con color (del tema o propio), tamaño, duración e intensidad.
// Dibujados en código, originales (nada copiado). Pensados para ponerlos encima de tu video en Premiere.
const FX_COMMON = [{k:'fxCol',t:'tcol',i:0,label:'Color (vacío = el del tema)'},{k:'fxSize2',t:'range',label:'Tamaño',min:30,max:250,step:5,unit:' %'},
  {k:'fxInt',t:'range',label:'Intensidad',min:10,max:200,step:5,unit:' %'},{k:'dur',t:'range',label:'Duración',min:0.4,max:12,step:0.1,unit:' s'}];
const FX_POS = [{k:'fxX',t:'range',label:'Dónde (X)',min:0,max:100,step:1,unit:' %'},{k:'fxY',t:'range',label:'Dónde (Y)',min:0,max:100,step:1,unit:' %'}];
const fxCol = (c,alpha)=>{ if(c.fxCol) return c.fxCol; const T=themeFor(c,alpha); return (T&&T.flash)||palOf(c).acc; };
const fxCols = (c,alpha)=>{ const T=themeFor(c,alpha); return c.fxCol?[c.fxCol,'#FFFFFF']:((T&&T.outline)||[palOf(c).acc,'#FFFFFF']); };
const fxK = c=>clamp((+c.fxInt||100)/100,0.1,2), fxS = c=>clamp((+c.fxSize2||100)/100,0.3,2.5);
const fxEnv = (t,D,a,r)=>clamp(Math.min(t/Math.max(0.001,a),(D-t)/Math.max(0.001,r)));   // sube en a, baja en r al final
function fxThemeShape(c,alpha){ const T=themeFor(c,alpha), sp=T&&(T.particles||[]).find(p=>p.shape&&SHAPES[p.shape]); return sp?{f:SHAPES[sp.shape],cols:sp.colors}:null; }
const FX_LOOP={k:'seamless',t:'check',label:'Bucle continuo',hint:'Sin entrada ni salida. Repite el video en tu editor o usa el HTML individual en OBS.'};
function ambientLoop(c){
  return !!c?.seamless && (c.kind==='fx_particles'||c.kind==='fx_dust'||ELEMENTS[c.kind]?.ambientLoop===true);
}
function fxDef(key,label,hint,defaults,fields,draw,extra){ ELEMENTS[key]=Object.assign({label, tab:'efectos', full:true, hint, defaults:Object.assign({fxCol:'', fxSize2:100, fxInt:100, fxX:50, fxY:50, tema:'none'},defaults),
  fields:(fields||[]).concat(FX_COMMON), sounds:[], noSoundPanel:true, cues:()=>[], dur:c=>Math.max(0.4,+c.dur||2), idle:()=>[0,0], still:c=>Math.max(0.4,+c.dur||2)*0.35,
  noLayout:['card','posV','posH','offX','offY','scale','font','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t<0||t>D) return; ctx.save(); draw(ctx,W,H,t,c,alpha,D,unitOf(W,H)); ctx.restore(); },
  name:c=>'Efecto_'+label.split(' ')[0]}, extra||{}); }

// 1) destello blanco
fxDef('fx_flash','Destello blanco','Un fogonazo que llena la pantalla y se apaga (para golpes y cortes). En Premiere ponlo encima del corte.',{dur:0.6,fxCol:'#FFFFFF',forma:'full'},
  [{k:'forma',t:'select',label:'Forma',opts:[['full','Toda la pantalla'],['radial','Desde el centro (redondo)']]}],
  (x,W,H,t,c,alpha,D)=>{ const a=fxEnv(t,D,0.06,D*0.85)*Math.min(1,fxK(c)), col=c.fxCol||'#FFFFFF';
    if(c.forma==='radial'){ const R=Math.hypot(W,H)*0.6*fxS(c), g=x.createRadialGradient(W/2,H/2,0,W/2,H/2,R); g.addColorStop(0,rgba(col,a)); g.addColorStop(1,rgba(col,0)); x.fillStyle=g; } else x.fillStyle=rgba(col,a);
    x.fillRect(0,0,W,H); });
// 2) fuga de luz
fxDef('fx_leak','Fuga de luz','Pon una mancha cálida sobre el corte entre dos planos de atardecer. En Premiere: modo de fusión «Pantalla» o «Sobreexponer color».',{dur:3,fxCol:'#FF8A3D'},[],
  (x,W,H,t,c,alpha,D)=>{ const a=fxEnv(t,D,0.5,0.8)*0.75*Math.min(1.4,fxK(c)), cols=[c.fxCol||'#FF8A3D','#FFD27A','#FF3D7F'];
    for(let i=0;i<4;i++){ const p=t/D, cx=W*(-0.2+1.4*((p*0.8+hr(i,11))%1)), cy=H*(0.2+0.6*hr(i,12))+Math.sin(t*0.8+i)*H*0.08, R=Math.max(W,H)*(0.25+0.2*hr(i,13))*fxS(c);
      const g=x.createRadialGradient(cx,cy,0,cx,cy,R); g.addColorStop(0,rgba(cols[i%3],a)); g.addColorStop(0.5,rgba(cols[i%3],a*0.35)); g.addColorStop(1,rgba(cols[i%3],0)); x.fillStyle=g; x.fillRect(0,0,W,H); } });
// 3) glitch
fxDef('fx_glitch','Glitch (RGB y bloques)','Cortes digitales: franjas del tema o de tu color (rojo y cian por defecto), bloques y líneas de escaneo. Mejor en golpes cortos (0,3–1 s).',{dur:0.8},[{k:'fps',t:'range',label:'Cambios por segundo',min:6,max:30,step:1}],
  (x,W,H,t,c,alpha,D,u)=>{ const k=fxK(c), f=Math.floor(t*(+c.fps||15)), a=fxEnv(t,D,0.03,0.12);
    const theme=themeFor(c,alpha);
    const primary=c.fxCol||theme?.flash||'#FF2D55';
    const secondary=c.fxCol?(c.fxCol.toUpperCase()==='#FFFFFF'?'#00E5FF':'#FFFFFF'):
      (theme?.outline?.find(color=>color!==primary)||theme?.card0||'#00E5FF');
    for(let i=0;i<Math.round(10*k);i++){ const y=hr(f*13+i,21)*H, h=(0.01+0.06*hr(f*7+i,22))*H*fxS(c), dx=(hr(f*5+i,23)-0.5)*W*0.08*k;
      x.globalAlpha=a*0.55; x.fillStyle=primary; x.fillRect(dx,y,W,h*0.5); x.fillStyle=secondary; x.fillRect(-dx,y+h*0.5,W,h*0.5);
      if(hr(f+i,24)>0.6){ x.globalAlpha=a*0.85; x.fillStyle=hr(f+i,25)>0.5?'#FFFFFF':fxCol(c,alpha); x.fillRect(hr(f+i,26)*W,y,(0.04+0.12*hr(f+i,27))*W*fxS(c),h); } }
    x.globalAlpha=a*0.12*k; x.fillStyle='#000000'; for(let y=0;y<H;y+=Math.max(2,3*u)) x.fillRect(0,y,W,Math.max(1,u)); });
// 4) líneas de velocidad (anime)
fxDef('fx_speed','Líneas de velocidad (anime)','Líneas que salen del centro hacia los bordes, como en el anime (cambian 12 veces por segundo, como un dibujo animado).',{dur:2,fxCol:'#FFFFFF',dentro:35},
  [...FX_POS,{k:'dentro',t:'range',label:'Hueco en el centro',min:5,max:70,step:1,unit:' %'}],
  (x,W,H,t,c,alpha,D,u)=>{ const f=Math.floor(t*12), cx=W*(+c.fxX||50)/100, cy=H*(+c.fxY||50)/100, R=Math.hypot(W,H), r0=Math.min(W,H)*(+c.dentro||35)/100, n=Math.round(90*fxK(c)), a=fxEnv(t,D,0.12,0.2);
    x.fillStyle=c.fxCol||'#FFFFFF'; x.globalAlpha=a*0.9;
    for(let i=0;i<n;i++){ const ang=TAU*hr(f*101+i,31), w=(0.004+0.012*hr(f*3+i,32))*fxS(c), r1=r0*(0.9+0.5*hr(f+i,33)); x.beginPath(); x.moveTo(cx+Math.cos(ang)*r1,cy+Math.sin(ang)*r1);
      x.lineTo(cx+Math.cos(ang-w)*R,cy+Math.sin(ang-w)*R); x.lineTo(cx+Math.cos(ang+w)*R,cy+Math.sin(ang+w)*R); x.closePath(); x.fill(); } });
// 5) impacto (cómic)
fxDef('fx_impact','Impacto (cómic)','Explosión de cómic con estrellas y una onomatopeya («¡POW!», «¡BOOM!» o la tuya) que salta y tiembla.',{dur:1.4,texto:'¡POW!',fxX:50,fxY:45},
  [{k:'texto',t:'text',label:'Texto'},...FX_POS],
  (x,W,H,t,c,alpha,D,u)=>{ const cx=W*(+c.fxX||50)/100, cy=H*(+c.fxY||45)/100, s=fxS(c)*u, p=easeOutBack(clamp(t/0.25)), out=clamp((t-(D-0.25))/0.25), sc=p*(1-0.3*out), a=1-out, cols=fxCols(c,alpha);
    const sh=t<0.4?(hr(Math.floor(t*40),41)-0.5)*14*s:0; x.globalAlpha=a; x.translate(cx+sh,cy); x.scale(sc,sc); x.rotate(-0.08);
    const spike=(R1,R2,n,seed)=>{ x.beginPath(); for(let i=0;i<n*2;i++){ const ang=TAU*i/(n*2), r=(i%2?R2:R1)*(1+(hr(i,seed)-0.5)*0.25); x.lineTo(Math.cos(ang)*r,Math.sin(ang)*r*0.75); } x.closePath(); };
    spike(330*s,190*s,14,42); x.fillStyle='#15121D'; x.fill(); spike(300*s,175*s,14,42); x.fillStyle=cols[0]; x.fill(); spike(220*s,140*s,12,43); x.fillStyle='#FFE14D'; x.fill();
    for(let i=0;i<6;i++){ const ang=TAU*i/6+0.3, d=380*s*(0.8+0.4*p); x.save(); x.translate(Math.cos(ang)*d,Math.sin(ang)*d*0.7); x.rotate(t*3+i); x.fillStyle=i%2?'#FFFFFF':cols[1%cols.length]; star4(x,0,0,24*s); x.restore(); }
    const txt=String(c.texto||'¡POW!').slice(0,12), fs=Math.min(150*s,560*s/Math.max(3,txt.length*0.62)); x.font=`900 ${fs}px "Bangers","Luckiest Guy",Impact,sans-serif`; x.textAlign='center'; x.textBaseline='middle';
    x.lineJoin='round'; x.lineWidth=fs*0.16; x.strokeStyle='#15121D'; x.strokeText(txt,0,8*s); x.fillStyle='#FFFFFF'; x.fillText(txt,0,8*s); });
// 6) viñeta que late
fxDef('fx_vignette','Viñeta que late','Bordes oscuros que laten (a tus BPM): para momentos de tensión o de terror.',{dur:6,bpm:70,fxCol:'#000000'},[{k:'bpm',t:'range',label:'Latidos por minuto',min:40,max:180,step:1}],
  (x,W,H,t,c,alpha,D)=>{ const per=60/(+c.bpm||70), q=(t%per)/per, beat=Math.exp(-q*7)+0.6*Math.exp(-Math.abs(q-0.18)*20), a=fxEnv(t,D,0.4,0.4)*Math.min(1,0.55+0.35*beat)*Math.min(1.5,fxK(c));
    const R=Math.hypot(W,H)/2, r0=R*(0.55-0.12*beat)/fxS(c), g=x.createRadialGradient(W/2,H/2,Math.max(1,r0),W/2,H/2,R); g.addColorStop(0,rgba(c.fxCol||'#000000',0)); g.addColorStop(1,rgba(c.fxCol||'#000000',Math.min(1,a))); x.fillStyle=g; x.fillRect(0,0,W,H); });
// 7) marco de cámara / REC
const recColors=[['recDot','Indicador REC'],['recLabel','Texto REC'],['recBattery','Batería'],['recFrame','Esquinas'],['recTimer','Tiempo'],['recCross','Mira central']]
  .map(([k,label])=>({k,label,t:'tcol',autoColor:c=>k==='recDot'?'#FF2D2D':fxCol(c,true)}));
fxDef('fx_rec','Marco de cámara / REC','Esquinas de visor, punto rojo «REC» que parpadea, contador de tiempo y batería: para vlogs o efecto «grabación».',{dur:6,texto:'REC',fxCol:'#FFFFFF'},[{k:'texto',t:'text',label:'Texto'},...recColors],
  (x,W,H,t,c,alpha,D,u)=>{ const m=60*u*fxS(c), L=110*u*fxS(c), lw=Math.max(2,5*u), col=fxCol(c,alpha), a=fxEnv(t,D,0.2,0.3); x.globalAlpha=a; x.strokeStyle=c.recFrame||col; x.lineWidth=lw; x.lineCap='square';
    [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(([px,py,sx,sy])=>{ x.beginPath(); x.moveTo(px,py+sy*L); x.lineTo(px,py); x.lineTo(px+sx*L,py); x.stroke(); });
    const F=`700 ${34*u*fxS(c)}px "Share Tech Mono","Roboto Mono",monospace`; x.font=F; x.textBaseline='middle'; x.textAlign='left'; if(Math.floor(t*2)%2===0){ x.fillStyle=c.recDot||'#FF2D2D'; x.beginPath(); x.arc(m+40*u,m+50*u,13*u*fxS(c),0,TAU); x.fill(); }
    x.fillStyle=c.recLabel||col; x.fillText(String(c.texto||'REC').slice(0,10),m+66*u,m+52*u); const s=Math.floor(t), tc=`00:${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}:${String(Math.floor((t%1)*30)).padStart(2,'0')}`;
    x.fillStyle=c.recTimer||col; x.textAlign='right'; x.fillText(tc,W-m-30*u,m+52*u); x.fillStyle=x.strokeStyle=c.recBattery||col; x.strokeRect(W-m-150*u,H-m-70*u,90*u,40*u); x.fillRect(W-m-60*u,H-m-60*u,8*u,20*u); x.fillRect(W-m-145*u,H-m-65*u,60*u,30*u);
    x.strokeStyle=c.recCross||col; x.lineWidth=Math.max(1,2*u); x.beginPath(); x.moveTo(W/2-30*u,H/2); x.lineTo(W/2+30*u,H/2); x.moveTo(W/2,H/2-30*u); x.lineTo(W/2,H/2+30*u); x.stroke(); });
// 8) lluvia de partículas del tema
fxDef('fx_particles','Lluvia de partículas del tema','Las partículas del tema (corazones, estrellas, hojas…) caen girando por toda la pantalla.',{dur:5,tema:'manada'},[FX_LOOP],
  (x,W,H,t,c,alpha,D,u)=>{ const sp=fxThemeShape(c,alpha), cols=sp?sp.cols:fxCols(c,alpha), n=Math.round(60*fxK(c)), a=fxEnv(t,D,0.3,0.6);
    if(ambientLoop(c)){
      // Cada partícula reaparece fuera del encuadre tras un número entero de caídas.
      const phase=(t%D)/D;
      for(let i=0;i<n;i++){
        const cycles=Math.max(1,Math.round(D*(.12+.18*hr(i,51))));
        const p=(phase*cycles+hr(i,52))%1, age=p*D/cycles;
        const sz=u*(1.4+1.6*hr(i,55))*fxS(c), margin=Math.max(H*.08,40*sz);
        x.save();
        x.globalAlpha=easeIO(clamp(Math.min(p,1-p)*24));
        x.translate(hr(i,53)*W+Math.sin(age*1.3+i)*30*u,p*(H+2*margin)-margin);
        x.rotate(age*(hr(i,54)-.5)*4);
        if(sp) sp.f(x,sz,cols[i%cols.length],{age,u:j=>hr(i,j+60),G:{t:age,F:'Inter'}});
        else { x.fillStyle=cols[i%cols.length]; star4(x,0,0,10*sz); }
        x.restore();
      }
      return;
    }
    for(let i=0;i<n;i++){ const sp2=0.12+0.18*hr(i,51), y=((t*sp2+hr(i,52))%1.15-0.08)*H, X=hr(i,53)*W+Math.sin(t*1.3+i)*30*u; x.save(); x.globalAlpha=a; x.translate(X,y); x.rotate(t*(hr(i,54)-0.5)*4); const sz=u*(1.4+1.6*hr(i,55))*fxS(c);
      if(sp) sp.f(x,sz,cols[i%cols.length],{age:t,u:j=>hr(i,j+60),G:{t,F:'Inter'}}); else { x.fillStyle=cols[i%cols.length]; star4(x,0,0,10*sz); } x.restore(); } });
// 9) explosión de confeti
fxDef('fx_confetti','Explosión de confeti','Confeti que sale disparado desde abajo, gira y cae (con los colores del tema).',{dur:4,fxY:100},[...FX_POS],
  (x,W,H,t,c,alpha,D,u)=>{ const cols=fxCols(c,alpha).concat(['#FFE14D','#FF3D7F','#3DDCFF']), n=Math.round(160*fxK(c)), ox=W*(+c.fxX||50)/100, oy=H*(c.fxY!==undefined&&c.fxY!==''?+c.fxY:100)/100;
    for(let i=0;i<n;i++){ const ang=-Math.PI/2+(hr(i,61)-0.5)*1.9, v=(0.9+0.9*hr(i,62))*H*1.15, g=H*1.2, tt=t, px=ox+Math.cos(ang)*v*tt*0.9+Math.sin(tt*3+i)*20*u, py=oy+Math.sin(ang)*v*tt+0.5*g*tt*tt;
      if(py>H+40*u) continue; const al=clamp((D-t)/0.6); x.save(); x.globalAlpha=al; x.translate(px,py); x.rotate(tt*(4+6*hr(i,63))); x.scale(1,Math.cos(tt*(5+5*hr(i,64)))); x.fillStyle=cols[i%cols.length];
      const s=u*fxS(c)*(8+8*hr(i,65)); if(i%3) x.fillRect(-s,-s*0.45,2*s,s*0.9); else { x.beginPath(); x.arc(0,0,s*0.6,0,TAU); x.fill(); } x.restore(); } });
// 10) humo
fxDef('fx_smoke','Humo','Bocanadas de humo suave que suben y se abren (gris o del color que quieras).',{dur:5,fxCol:'#C8C4D4',fxY:85},[...FX_POS],
  (x,W,H,t,c,alpha,D,u)=>{ const col=c.fxCol||'#C8C4D4', n=Math.round(26*fxK(c)), ox=W*(+c.fxX||50)/100, oy=H*(+c.fxY||85)/100;
    for(let i=0;i<n;i++){ const t0=hr(i,71)*D*0.6, age=t-t0; if(age<0) continue; const life=2.6+2*hr(i,72), p=age/life; if(p>1) continue;
      const px=ox+(hr(i,73)-0.5)*W*0.25*fxS(c)+Math.sin(age*0.9+i)*40*u, py=oy-p*H*0.55*fxS(c), R=(60+260*p)*u*fxS(c), a=Math.sin(Math.PI*p)*0.32*Math.min(1.5,fxK(c));
      const g=x.createRadialGradient(px,py,0,px,py,R); g.addColorStop(0,rgba(col,a)); g.addColorStop(1,rgba(col,0)); x.fillStyle=g; x.fillRect(px-R,py-R,2*R,2*R); } });
// 11) polvo
fxDef('fx_dust','Polvo / motas','Superpón motas sobre un título. En OBS usa el HTML en bucle, en edición un MOV con alfa.',{dur:6,fxCol:'#FFF4D6'},[FX_LOOP],
  (x,W,H,t,c,alpha,D,u)=>{ const col=c.fxCol||'#FFF4D6', n=Math.round(120*fxK(c)), loop=ambientLoop(c), angle=TAU*(t%D)/D, a0=loop?1:fxEnv(t,D,0.5,0.6);
    for(let i=0;i<n;i++){ const px=loop?W*(hr(i,81)+.0016*D*Math.sin(angle+i)):((hr(i,81)+t*0.02*(hr(i,82)-0.5))%1+1)%1*W, py=loop?H*(hr(i,83)+.0024*D*Math.cos(angle+hr(i,84)*TAU)):((hr(i,83)-t*0.015*(0.3+hr(i,84)))%1+1)%1*H, big=hr(i,85)>0.85, R=(big?10+18*hr(i,86):1.2+2.5*hr(i,86))*u*fxS(c);
      const frequency=1+hr(i,87)*2;
      const tw=0.5+0.5*Math.sin((loop?angle*Math.max(1,Math.round(D*frequency/TAU)):t*frequency)+i), a=a0*(big?0.18:0.7)*tw; if(big){ const g=x.createRadialGradient(px,py,0,px,py,R); g.addColorStop(0,rgba(col,a)); g.addColorStop(1,rgba(col,0)); x.fillStyle=g; }
      else x.fillStyle=rgba(col,a); x.beginPath(); x.arc(px,py,R,0,TAU); x.fill(); } });
// 12) chispas
fxDef('fx_sparks','Chispas','Chispas brillantes con estela que saltan desde un punto y caen (amoladora, fuegos artificiales).',{dur:2.5,fxCol:'#FFB23D',fxY:60},[...FX_POS],
  (x,W,H,t,c,alpha,D,u)=>{ const col=c.fxCol||'#FFB23D', n=Math.round(120*fxK(c)), ox=W*(+c.fxX||50)/100, oy=H*(+c.fxY||60)/100; x.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){ const t0=hr(i,91)*Math.max(0.1,D-1), age=t-t0, life=0.6+0.8*hr(i,92); if(age<0||age>life) continue; const ang=TAU*hr(i,93), v=(300+700*hr(i,94))*u*fxS(c), g=900*u;
      const pos=s=>[ox+Math.cos(ang)*v*s, oy+Math.sin(ang)*v*s+0.5*g*s*s], [x1,y1]=pos(age), [x0,y0]=pos(Math.max(0,age-0.05)), a=1-age/life;
      x.strokeStyle=rgba('#FFFFFF',a); x.lineWidth=2.5*u; x.beginPath(); x.moveTo(x0,y0); x.lineTo(x1,y1); x.stroke(); x.strokeStyle=rgba(col,a*0.8); x.lineWidth=6*u; x.stroke(); }
    x.globalCompositeOperation='source-over'; });
// 13) círculo de enfoque
const focusRadius=(W,H,c)=>190*unitOf(W,H)*fxS(c);
fxDef('fx_focus','Círculo de enfoque','Señala un botón en un tutorial. Pulsa Editar foco y arrastra el centro o el tirador. La referencia no se exporta.',{dur:3,fxX:60,fxY:45,oscuro:65},
  [...FX_POS,{k:'oscuro',t:'range',label:'Oscuridad de fuera',min:0,max:95,step:5,unit:' %'}],
  (x,W,H,t,c,alpha,D,u)=>{ const cx=W*(c.fxX??50)/100, cy=H*(c.fxY??50)/100, e=1-Math.pow(1-clamp(t/0.6),3), r=lerp(Math.hypot(W,H),focusRadius(W,H,c),e), a=fxEnv(t,D,0.15,0.35);
    x.fillStyle=`rgba(0,0,0,${(c.oscuro??65)/100*a})`; x.beginPath(); x.rect(0,0,W,H); x.arc(cx,cy,r,0,TAU,true); x.fill('evenodd');
    x.globalAlpha=a; x.strokeStyle=fxCol(c,alpha); x.lineWidth=7*u; x.shadowColor=fxCol(c,alpha); x.shadowBlur=18*u; x.beginPath(); x.arc(cx,cy,r,0,TAU); x.stroke(); });
// 14) flechas / señales
fxDef('fx_arrows','Flechas y señales','Una flecha que apunta (y bota) a un sitio de la pantalla, o un círculo dibujado a mano, o un «¡!».',{dur:3,tipo:'flecha',fxX:65,fxY:50,desde:'izq'},
  [{k:'tipo',t:'select',label:'Señal',opts:[['flecha','Flecha'],['circulo','Círculo a mano'],['exclama','«¡!» que salta']]},{k:'desde',t:'select',label:'La flecha viene de',opts:[['izq','La izquierda'],['der','La derecha'],['arriba','Arriba'],['abajo','Abajo']]},...FX_POS],
  (x,W,H,t,c,alpha,D,u)=>{ const cx=W*(+c.fxX||50)/100, cy=H*(+c.fxY||50)/100, col=fxCol(c,alpha), s=fxS(c)*u, a=fxEnv(t,D,0.1,0.3); x.globalAlpha=a; x.lineCap='round'; x.lineJoin='round';
    if(c.tipo==='circulo'){ const p=clamp(t/0.7); x.strokeStyle=col; x.lineWidth=9*s; x.shadowColor='rgba(0,0,0,.5)'; x.shadowBlur=8*s; x.beginPath();
      for(let i=0;i<=Math.round(70*p);i++){ const ang=-0.6+TAU*1.08*i/70, r=150*s*(1+0.06*Math.sin(ang*3)); const X=cx+Math.cos(ang)*r*1.3, Y=cy+Math.sin(ang)*r; i?x.lineTo(X,Y):x.moveTo(X,Y); } x.stroke(); return; }
    if(c.tipo==='exclama'){ const b=Math.abs(Math.sin(t*5))*30*s*clamp(1-t/D+0.3); x.translate(cx,cy-b); x.font=`900 ${200*s}px "Bangers",Impact,sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=18*s; x.strokeStyle='#15121D'; x.strokeText('¡!',0,0); x.fillStyle=col; x.fillText('¡!',0,0); return; }
    const dir={izq:Math.PI,der:0,arriba:-Math.PI/2,abajo:Math.PI/2}[c.desde||'izq'], bob=Math.abs(Math.sin(t*6))*28*s, d=lerp(500*s,0,easeOutBack(clamp(t/0.5)))+bob+40*s;
    x.translate(cx+Math.cos(dir)*d,cy+Math.sin(dir)*d); x.rotate(dir+Math.PI); x.shadowColor='rgba(0,0,0,.5)'; x.shadowBlur=10*s;
    x.beginPath(); x.moveTo(0,0); x.lineTo(-70*s,-55*s); x.lineTo(-70*s,-22*s); x.lineTo(-220*s,-22*s); x.lineTo(-220*s,22*s); x.lineTo(-70*s,22*s); x.lineTo(-70*s,55*s); x.closePath();
    x.fillStyle=col; x.fill(); x.lineWidth=6*s; x.strokeStyle='#FFFFFF'; x.stroke(); });
// 15) emojis que saltan
fxDef('fx_emojis','Emojis que saltan','Emojis que aparecen de golpe, botan y se van (elige los tuyos).',{dur:3,emojis:'😂🔥👏💜😮'},[{k:'emojis',t:'text',label:'Emojis'}],
  (x,W,H,t,c,alpha,D,u)=>{ const list=(String(c.emojis||'😂').match(/\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*/gu)||['😂']), n=Math.round(14*fxK(c));
    for(let i=0;i<n;i++){ const t0=hr(i,101)*Math.max(0.1,D-1.2), age=t-t0; if(age<0||age>1.4) continue; const px=W*(0.1+0.8*hr(i,102)), py=H*(0.25+0.6*hr(i,103)), p=easeOutBack(clamp(age/0.3)), out=clamp((age-1.1)/0.3);
      const bounce=Math.abs(Math.sin(age*8))*Math.exp(-age*3)*40*u, sz=(110+60*hr(i,104))*u*fxS(c)*p*(1-out); if(sz<=1) continue;
      x.save(); x.translate(px,py-bounce); x.rotate((hr(i,105)-0.5)*0.6); x.globalAlpha=1-out; x.drawImage(emojiCv(list[i%list.length]),-sz/2,-sz/2,sz,sz); x.restore(); } });
const FX_KINDS = ['fx_flash','fx_leak','fx_glitch','fx_speed','fx_impact','fx_vignette','fx_rec','fx_particles','fx_confetti','fx_smoke','fx_dust','fx_sparks','fx_focus','fx_arrows','fx_emojis'];
