
// ---------- PESTAÑA REDES ----------
// El icono (círculo) aparece con rebote, se desliza a un lado y la barra crece hacia el otro con tu usuario; espera, se recoge
// y el icono se va. Crece desde el ancla (izquierda / centro / derecha) para que quede dentro de tu marco.
// Tipos: una red, secuencia de redes, barra de redes (se iluminan una a una) y rotador (un solo hueco que va cambiando).
const NET_OPTS = Object.entries(NET_TYPES).map(([k2,v])=>[k2,v.label]);
function netFor(c,type,text){ const n=((c._prof||{}).nets||[]).find(x=>x.type===type)||(c._prof?.channelId?{type,handle:c._prof.name}:null)||((typeof PROFILE_DEFAULT!=='undefined'?PROFILE_DEFAULT.nets:[]).find(x=>x.type===type))||{type,handle:NET_TYPES[type]?NET_TYPES[type].label:type};
  return Object.assign({},n,{type,handle:(text&&String(text).trim())||n.handle}); }
const netsOf = c=>(c.seq&&c.seq.length?c.seq:[]).filter(r=>r.on!==false).map(r=>netFor(c,r.type,r.text));
const spd = c=>Math.max(0.4,+c.speed||1);
// tiempos de una red: aparece (0–0.35), se abre, espera, se cierra, el icono se va
function redT(c,hold){ const s=spd(c), op=0.55/s, cl=0.45/s; return {pop:0.35, open:op, hold, close:cl, out:0.3, D:0.35+op+hold+cl+0.3}; }
// una pastilla de red completa en el instante tl (segundos dentro de su animación). k = escala, box = {x0, y, W (ancho final), anchor}
function socialFade(t,duration){
  return Number.isFinite(duration)?easeIO(clamp((duration-t)/Math.min(1,duration*.35))):1;
}
function drawPill(ctx,c,net,tl,tm,k,geo,alpha,T,ev){ const S=netStyle(net), R=geo.R, H=2*R, F=`"${c.font||'Rajdhani'}", Inter, sans-serif`, dirL=c.dir!=='r';
  if(tl<0||tl>=tm.D) return; const pop=easeOutBack(clamp(tl/tm.pop)), gone=clamp((tl-(tm.D-tm.out))/tm.out);
  const p=tl<tm.pop?0:tl<tm.pop+tm.open?easeIO((tl-tm.pop)/tm.open):tl<tm.pop+tm.open+tm.hold?1:1-easeIO(clamp((tl-tm.pop-tm.open-tm.hold)/tm.close));
  const {x0,y,W,anchor}=geo, start=anchor==='l'?x0+R:anchor==='r'?x0+W-R:x0+W/2, L=lerp(start-R,x0,p), Rr=lerp(start+R,x0+W,p), cy=y+R;
  const icx=dirL?L+R:Rr-R, isc=pop*(1-easeIO(gone)); if(isc<=0.01) return;
  ctx.save();
  if(T&&ev!==false){
    if(c.kind==='red'){
      const frame=kitG(x0,y,W,H,k,tl,[tm.pop*.6,null],c,1);
      frame.layerAlpha=socialFade(tl,tm.D);
      themeBack(ctx,T,frame);
    }else{
    const exitStart=tm.pop+tm.open+tm.hold;
    const opacity=1-easeIO(clamp((tl-exitStart)/(tm.close+tm.out)));
    themeBack(ctx,T,kitG(L,y,Rr-L,H,k,tl,[tm.pop*0.6,null],c,opacity));
    }
  }
  if(p>0.001){ ctx.save(); if(c.shadow!==false){ ctx.shadowColor='rgba(0,0,0,.4)'; ctx.shadowBlur=16*k; ctx.shadowOffsetY=5*k; }
    const rad=Math.min(R,(+c.radius>=0?+c.radius:100)/100*R); rr(ctx,L,y+H*0.1,Rr-L,H*0.8,rad*0.8); ctx.fillStyle=S.bar; ctx.fill(); ctx.restore();
    if(lum(S.bar)>0.85){ rr(ctx,L,y+H*0.1,Rr-L,H*0.8,Math.min(R,(+c.radius>=0?+c.radius:100)/100*R)*0.8); ctx.lineWidth=1.5*k; ctx.strokeStyle='rgba(0,0,0,.18)'; ctx.stroke(); }
    // texto (recortado por la barra)
    ctx.save(); rr(ctx,L,y+H*0.1,Rr-L,H*0.8,R*0.8); ctx.clip(); const tw=W-2*R-(padL(c)+padR(c))*k, tx=dirL?L+2*R+padL(c)*k:L+(padL(c)+2)*k;
    const ft=pillFit(ctx,c,net.handle,tw,R,F); ctx.font=`800 ${ft.size}px ${F}`; ctx.fillStyle=S.text; ctx.textBaseline='middle'; ctx.textAlign='left';
    ctx.globalAlpha*=clamp((p-0.45)/0.4); ctx.fillText(ft.txt,tx+(dirL?-1:1)*(1-p)*20*k,cy+1*k); ctx.restore(); }
  ctx.translate(icx,cy); ctx.scale(isc,isc); if(c.shadow!==false){ ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=12*k; ctx.shadowOffsetY=4*k; }
  ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.fillStyle='#FFFFFF'; ctx.fill(); ctx.shadowColor='transparent';
  drawNetIcon(ctx,net,0,0,R*0.88,net.icon?imgOf(net.icon):null); ctx.restore(); }
// v4.3: largo de la barra. barLen: 'dyn' (a la medida del texto), 'fixed' (barW px), 'lim' (a la medida, entre barMin y barMax px).
// Márgenes del texto padL/padR (px de 1080p), tamaño del texto txtSize (%), y si no cabe: overflow 'shrink' (encoger) o 'ellipsis' («…»).
const padL=c=>(c.padL===undefined||c.padL==='')?14:+c.padL, padR=c=>(c.padR===undefined||c.padR==='')?34:+c.padR;
const pillFs=(c,R)=>R*0.78*((+c.txtSize||100)/100);
function pillFit(ctx,c,txt,tw,R,F){ const fs=pillFs(c,R); return fitText(ctx,txt,tw,fs,800,F,c.overflow==='ellipsis'?fs*0.999:undefined); }
function pillNat(ctx,c,net,R,k){ const F=`"${c.font||'Rajdhani'}", Inter, sans-serif`; ctx.font=`800 ${pillFs(c,R)}px ${F}`; return 2*R+Math.min(ctx.measureText(net.handle).width,560*k*((+c.txtSize||100)/100))+(padL(c)+padR(c))*k; }
function barLenW(c,nat,k,minW){ const m=c.barLen; if(m==='fixed') return Math.max(minW,(+c.barW||600)*k);
  if(m==='lim'){ const lo=Math.max(minW,(+c.barMin||300)*k), hi=Math.max(lo,(+c.barMax||800)*k); return clamp(nat,lo,hi); } return nat; }
// ancho final de una pastilla (icono + texto)
function pillW(ctx,c,net,R,k){ return barLenW(c,pillNat(ctx,c,net,R,k),k,2*R+24*k); }
function pillGeo(ctx,W,H,c,w,R){ const {x,y}=place(W,H,c,w,2*R,60); return {x0:x,y,W:w,R,anchor:posH(c.pos)}; }
const REDES_COMMON = [{k:'dir',t:'select',label:'Dirección',opts:[['l','Icono a la izquierda, texto a la derecha'],['r','Icono a la derecha, texto a la izquierda']]},
  {k:'speed',t:'range',label:'Velocidad de entrada y salida',min:0.5,max:2,step:0.1,unit:'×'},{k:'radius',t:'range',label:'Redondeo de la barra',min:0,max:100,step:5,unit:' %'},
  {k:'shadow',t:'check',label:'Sombra'}];
const REDES_BAR = [{k:'h_bar',t:'h',label:'Barra y texto'},
  {k:'barLen',t:'select',label:'Largo de la barra',rerender:true,opts:[['dyn','Dinámico (cada red a la medida de su texto)'],['fixed','Fijo (el mismo largo para todas)'],['lim','Dinámico con límites (mínimo y máximo)']]},
  {k:'barW',t:'range',label:'Largo fijo',min:200,max:1400,step:10,unit:' px',show:c=>c.barLen==='fixed'},
  {k:'barMin',t:'range',label:'Largo mínimo',min:150,max:1200,step:10,unit:' px',show:c=>c.barLen==='lim'},
  {k:'barMax',t:'range',label:'Largo máximo',min:250,max:1600,step:10,unit:' px',show:c=>c.barLen==='lim'},
  {k:'padL',t:'range',label:'Margen del texto (lado del icono)',min:0,max:80,step:1,unit:' px'},{k:'padR',t:'range',label:'Margen del texto (al final)',min:0,max:120,step:1,unit:' px'},
  {k:'txtSize',t:'range',label:'Tamaño del texto',min:60,max:140,step:5,unit:' %'},
  {k:'overflow',t:'select',label:'Si un texto largo no cabe',opts:[['shrink','Encoger un poco la letra'],['ellipsis','Cortarlo con «…»']]}];
const REDES_SND = [['in','Aparece el icono','in','pop'],['open','Se abre la barra','click','swoosh'],['close','Se cierra','none','whoosh']];
const REDES_DEF = {dir:'l', speed:1, radius:100, shadow:true, pos:'bl', font:'Rajdhani', barLen:'dyn', barW:600, barMin:320, barMax:760, padL:14, padR:34, txtSize:100, overflow:'shrink'};

ELEMENTS.red = { label:'Una red', tab:'redes', hint:'Un solo usuario (por ejemplo, debajo de tu cámara).',
  defaults:Object.assign({net:'ig', text:'', hold:3.5},REDES_DEF),
  fields:[{k:'net',t:'select',label:'Red (de Mi perfil)',opts:NET_OPTS},{k:'text',t:'text',label:'Texto propio (vacío = tu usuario)'},{k:'hold',t:'range',label:'Tiempo abierta',min:1,max:20,step:0.5,unit:' s'},...REDES_COMMON,...REDES_BAR],
  sounds:REDES_SND,
  dur:c=>redT(c,+c.hold||3.5).D, cues(c){ const tm=redT(c,+c.hold||3.5); return [['in',0.02],['open',tm.pop],['close',tm.pop+tm.open+tm.hold]]; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const k=unitOf(W,H)*(+c.scale||1), R=38*k, net=netFor(c,c.net,c.text), w=pillW(ctx,c,net,R,k);
    drawPill(ctx,c,net,t,redT(c,+c.hold||3.5),k,pillGeo(ctx,W,H,c,w,R),alpha,themeFor(c,alpha)); },
  idle(c){ const tm=redT(c,+c.hold||3.5); return [tm.pop+tm.open+0.3, tm.pop+tm.open+tm.hold]; },
  still:c=>redT(c,+c.hold||3.5).pop+1.2, name:c=>'Red_'+(NET_TYPES[c.net]||{label:c.net}).label };

ELEMENTS.redes_seq = { label:'Secuencia de redes', tab:'redes', persistable:true, hint:'Tus redes una detrás de otra, en el orden de la tabla. Con "Siempre visible" en OBS se repite sin parar.',
  obsHint:'"Siempre visible" = la secuencia se repite sin parar (perfecto debajo de la cámara).',
  defaults:Object.assign({seq:[{type:'yt',text:'',on:true},{type:'tw',text:'',on:true},{type:'kick',text:'',on:true},{type:'tt',text:'',on:true},{type:'ig',text:'',on:true},{type:'discord',text:'',on:true}], sec:3, gap:0.4},REDES_DEF),
  fields:[{k:'seq',t:'rows',label:'Redes y orden',max:12,cols:[{k:'on',label:'Activa',t:'check'},{k:'type',label:'Red',t:'select',opts:NET_OPTS},{k:'text',label:'Texto propio (vacío = tu usuario)'}]},
    {k:'sec',t:'range',label:'Segundos por red (abierta)',min:1,max:15,step:0.5,unit:' s'},{k:'gap',t:'range',label:'Pausa entre redes',min:0,max:5,step:0.1,unit:' s'},...REDES_COMMON,...REDES_BAR],
  sounds:REDES_SND,
  _items(c){ const tm=redT(c,+c.sec||3), nets=netsOf(c); return {tm, nets, step:tm.D+(+c.gap||0)}; },
  dur(c){ if(c._persist) return Infinity; const {tm,nets,step}=this._items(c); return Math.max(0.5,nets.length*step-(+c.gap||0)); },
  cues(c){ const {tm,nets,step}=this._items(c), ev=[]; nets.forEach((n,i)=>{ const b=i*step; ev.push(['in',b+0.02],['open',b+tm.pop],['close',b+tm.pop+tm.open+tm.hold]); }); return ev; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const {tm,nets,step}=this._items(c); if(!nets.length) return; const k=unitOf(W,H)*(+c.scale||1), R=38*k;
    t=Math.max(0,t); const cyc=nets.length*step, tt=c._persist?t%cyc:t, i=Math.floor(tt/step); if(i<0||i>=nets.length) return; const net=nets[i], w=pillW(ctx,c,net,R,k);
    const local=tt-i*step, T=themeFor(c,alpha), geo=pillGeo(ctx,W,H,c,w,R);
    if(T){
      const span=Math.max(...nets.map(n=>pillW(ctx,c,n,R,k))), shared=pillGeo(ctx,W,H,c,span,R);
      const frame=kitG(shared.x0,shared.y,span,2*R,k,t,[tm.pop*.6,null],c,1);
      frame.layerAlpha=socialFade(t,this.dur(c));
      frame.particleFrame=local<tm.D?kitG(geo.x0,geo.y,w,2*R,k,local,[tm.pop*.6,null],c,socialFade(local,tm.D)):null;
      themeBack(ctx,T,frame);
    }
    drawPill(ctx,c,net,local,tm,k,geo,alpha,null); },
  idle:()=>[0,0], still(c){ return redT(c,+c.sec||3).pop+1.2; }, name:c=>'Redes_secuencia' };

ELEMENTS.redes_barra = { label:'Barra de redes', tab:'redes', persistable:true, hint:'Fila de iconos fija que se iluminan uno a uno mostrando tu usuario.',
  defaults:Object.assign({seq:[{type:'yt',text:'',on:true},{type:'tw',text:'',on:true},{type:'kick',text:'',on:true},{type:'tt',text:'',on:true},{type:'ig',text:'',on:true},{type:'discord',text:'',on:true}], sec:2.5, dur:20, label:true},REDES_DEF,{pos:'bc'}),
  fields:[{k:'seq',t:'rows',label:'Redes y orden',max:12,cols:[{k:'on',label:'Activa',t:'check'},{k:'type',label:'Red',t:'select',opts:NET_OPTS},{k:'text',label:'Texto propio'}]},
    {k:'sec',t:'range',label:'Segundos por red',min:1,max:10,step:0.5,unit:' s'},{k:'dur',t:'range',label:'Duración (video)',min:4,max:60,step:1,unit:' s'},{k:'label',t:'check',label:'Mostrar el usuario de la red iluminada'},{k:'breathe',t:'check',label:'Variación suave de luz en el fondo'},{k:'shadow',t:'check',label:'Sombra'},...REDES_BAR],
  sounds:[['in','Aparecen','in','pop'],['tick','Cambia de red','click','tick']],
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||20),
  cues(c){ const D=elDur(c), n=netsOf(c).length||1, s=+c.sec||2.5, ev=[['in',0.02]]; for(let t=0.9;t<Math.min(D,600)-0.6;t+=s) ev.push(['tick',t]); return ev; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const nets=netsOf(c); if(!nets.length) return; const D=elDur(c), k=unitOf(W,H)*(+c.scale||1), R=30*k, gp=16*k, w=nets.length*2*R+(nets.length-1)*gp, lab=c.label!==false?54*k:0;
    const {x,y}=place(W,H,c,w,2*R+lab,60), o=c._persist?0:kitOut(t,D), T=themeFor(c,alpha), F=`"${c.font||'Rajdhani'}", Inter, sans-serif`, act=t<0.9?-1:Math.floor((t-0.9)/(+c.sec||2.5))%nets.length;
    if(T){
      const frame=kitG(x,y,w,2*R,k,t,[.5,null],c,1);
      frame.layerAlpha=socialFade(t,D)*(c.breathe ? .92+.08*Math.cos(TAU*t/5):1);
      themeBack(ctx,T,frame);
    }
    if(act>=0&&nets.length>1){
      const phase=clamp(((t-.9)%(+c.sec||2.5))/.52);
      if(phase<1){
        ctx.save();
        ctx.globalAlpha=.65*Math.sin(Math.PI*phase)*(1-o);
        ctx.strokeStyle=T?.flash||netStyle(nets[act]).icon;
        ctx.lineWidth=(3-2*phase)*k;
        ctx.beginPath(); ctx.arc(x+R+act*(2*R+gp),y+R,R*(1.22+.36*easeIO(phase)),0,TAU); ctx.stroke();
        ctx.restore();
      }
    }
    nets.forEach((n,i)=>{ const a=easeOutBack(clamp((t-i*0.08)/0.45))*(1-o), on=i===act, cx=x+R+i*(2*R+gp), cy=y+R; if(a<=0.01) return;
      const z=a*(on?1.18+0.04*Math.sin(t*8):0.92); ctx.save(); ctx.translate(cx,cy); ctx.scale(z,z); ctx.globalAlpha=on?1:0.55;
      if(on){ ctx.shadowColor=netStyle(n).icon; ctx.shadowBlur=26*k; } else if(c.shadow!==false){ ctx.shadowColor='rgba(0,0,0,.4)'; ctx.shadowBlur=10*k; }
      ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.fillStyle='#FFFFFF'; ctx.fill(); ctx.shadowColor='transparent'; drawNetIcon(ctx,n,0,0,R*0.88,n.icon?imgOf(n.icon):null); ctx.restore(); });
    if(c.label!==false && act>=0){ const n=nets[act], S2=netStyle(n), lt=((t-0.9)%(+c.sec||2.5)), la=clamp(lt/0.25)*clamp(((+c.sec||2.5)-lt)/0.25)*(1-o); const cx=x+R+act*(2*R+gp);
      ctx.save(); ctx.globalAlpha=la; const ts=(+c.txtSize||100)/100, lp=c.padL===undefined?15:Math.round(+c.padL*15/14), rp=c.padR===undefined?15:Math.round(+c.padR*15/34);
      const maxT=(c.barLen==='fixed'?(+c.barW||600):c.barLen==='lim'?(+c.barMax||760):520)*k-(c.barLen==='fixed'||c.barLen==='lim'?(lp+rp)*k:0), fs0=22*k*ts, ft=fitText(ctx,n.handle,Math.max(40*k,maxT),fs0,800,F,c.overflow==='ellipsis'?fs0*0.999:undefined); ctx.font=`800 ${ft.size}px ${F}`;
      const tw=barLenW(c,ctx.measureText(ft.txt).width+(lp+rp)*k,k,60*k), lh=36*k*Math.max(1,ts), lx=clamp(cx-tw/2,x-40*k,x+w+40*k-tw), ctr=c.barLen==='fixed'||c.barLen==='lim';
      rr(ctx,lx,y+2*R+14*k,tw,lh,lh/2); ctx.fillStyle=S2.bar; ctx.fill(); if(lum(S2.bar)>0.85){ ctx.lineWidth=1.5*k; ctx.strokeStyle='rgba(0,0,0,.2)'; ctx.stroke(); }
      ctx.fillStyle=S2.text; ctx.textAlign=ctr?'center':'left'; ctx.textBaseline='middle'; ctx.fillText(ft.txt,ctr?lx+tw/2:lx+lp*k,y+2*R+14*k+lh/2); ctx.restore(); } },
  idle:()=>[0,0], still:c=>1.4, name:c=>'Redes_barra' };

ELEMENTS.redes_rot = { label:'Rotador', tab:'redes', persistable:true, hint:'Un solo hueco que va cambiando de red (el icono gira y el usuario sube).',
  defaults:Object.assign({seq:[{type:'yt',text:'',on:true},{type:'tw',text:'',on:true},{type:'kick',text:'',on:true},{type:'tt',text:'',on:true},{type:'ig',text:'',on:true},{type:'discord',text:'',on:true}], sec:3, dur:20},REDES_DEF),
  fields:[{k:'seq',t:'rows',label:'Redes y orden',max:12,cols:[{k:'on',label:'Activa',t:'check'},{k:'type',label:'Red',t:'select',opts:NET_OPTS},{k:'text',label:'Texto propio'}]},
    {k:'sec',t:'range',label:'Segundos por red',min:1.5,max:10,step:0.5,unit:' s'},{k:'dur',t:'range',label:'Duración (video)',min:4,max:60,step:1,unit:' s'},...REDES_COMMON,...REDES_BAR],
  sounds:[['in','Aparece','in','pop'],['tick','Cambia de red','click','tick']],
  dur:c=>c._persist?Infinity:Math.max(4,+c.dur||20),
  cues(c){ const D=elDur(c), s=+c.sec||3, ev=[['in',0.02]]; for(let t=s;t<Math.min(D,600)-0.6;t+=s) ev.push(['tick',t]); return ev; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const nets=netsOf(c); if(!nets.length) return; t=Math.max(0,t); const D=elDur(c), k=unitOf(W,H)*(+c.scale||1), R=38*k, s=+c.sec||3, F=`"${c.font||'Rajdhani'}", Inter, sans-serif`, dirL=c.dir!=='r';
    const i=Math.floor(t/s)%nets.length, n=nets[i], prev=nets[(i-1+nets.length)%nets.length], lt=t%s, sw=t<s?1:clamp(lt/0.45);
    const wCur=pillW(ctx,c,n,R,k), wPrev=pillW(ctx,c,prev,R,k), w=sw<1?lerp(wPrev,wCur,easeIO(sw)):wCur, {x,y}=place(W,H,c,w,2*R,60);   // v4.3: la barra se estira o encoge al cambiar de red
    const a=easeOutBack(clamp(t/0.45)), o=c._persist?0:kitOut(t,D), cur=sw<0.5?prev:n, S2=netStyle(cur), T=themeFor(c,alpha), op=(1-o);
    if(a<=0.01||op<=0) return; ctx.save(); ctx.globalAlpha=op; if(T) themeBack(ctx,T,kitG(x,y,w,2*R,k,lt,[0.15,null],c,op));
    ctx.translate(x+w/2,y+R); ctx.scale(a,a); ctx.translate(-x-w/2,-y-R);
    if(c.shadow!==false){ ctx.shadowColor='rgba(0,0,0,.4)'; ctx.shadowBlur=16*k; ctx.shadowOffsetY=5*k; }
    const rad=Math.min(R,(+c.radius>=0?+c.radius:100)/100*R); rr(ctx,x,y+R*0.2,w,R*1.6,rad*0.8); ctx.fillStyle=mix(netStyle(prev).bar,S2.bar,sw<1?easeIO(sw):1); ctx.fill(); ctx.shadowColor='transparent';
    ctx.save(); rr(ctx,x,y+R*0.2,w,R*1.6,rad*0.8); ctx.clip(); ctx.textBaseline='middle'; ctx.textAlign='left'; const tx=dirL?x+2*R+padL(c)*k:x+(padL(c)+2)*k;
    const e=sw<1?easeIO(sw):1, list=sw<1?[[prev,-e],[n,1-e]]:[[n,0]];   // el usuario anterior sube y sale; el nuevo entra desde abajo
    list.forEach(([nn,off])=>{ const ft=pillFit(ctx,c,nn.handle,pillW(ctx,c,nn,R,k)-2*R-(padL(c)+padR(c))*k,R,F); ctx.font=`800 ${ft.size}px ${F}`; ctx.fillStyle=netStyle(nn).text; ctx.fillText(ft.txt,tx,y+R+1*k+off*R*1.6); }); ctx.restore();
    const icx=dirL?x+R:x+w-R, flip=Math.abs(Math.cos(sw*Math.PI)); ctx.translate(icx,y+R); ctx.scale(Math.max(0.02,flip),1);
    ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.fillStyle='#FFFFFF'; ctx.fill(); drawNetIcon(ctx,cur,0,0,R*0.88,cur.icon?imgOf(cur.icon):null); ctx.restore(); },
  idle:()=>[0,0], still:c=>1.2, name:c=>'Redes_rotador' };
