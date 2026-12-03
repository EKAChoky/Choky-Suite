
// ---------- ALERTA EN DIRECTO (pestaña Alertas) ----------
// Pequeña y fluida: la mascota asoma por la esquina de abajo, un bocadillo con el texto aterriza a su lado
// (color de la plataforma, partículas y sonidos del tema) y todo se recoge. En vertical es más grande y con más energía.
// cfg: {kind:'alert', tema, corner:'l'|'r', sizeH (% del ancho en horizontal), sizeV (% en vertical), offX, offY, font, card:'dark'|'light',
//       accent:'plat'|'brand', brand, showMsg, _ev:{kind, platform, user, amount, months, message}, _type:{title, text, dur, big}}
const ALERT_TYPES = {
  follow:{label:'Follow / seguidor', title:'NUEVO SEGUIDOR', text:'¡Gracias por el follow, {user}!', dur:5},
  sub:{label:'Suscripción', title:'NUEVA SUSCRIPCIÓN', text:'¡Gracias por suscribirte, {user}!', dur:6},
  resub:{label:'Resuscripción', title:'RESUSCRIPCIÓN', text:'¡{user}, {months} meses en la manada!', dur:6},
  gift:{label:'Sub de regalo', title:'SUB DE REGALO', text:'¡{user} regaló una suscripción!', dur:6},
  giftbomb:{label:'Lluvia de regalos', title:'LLUVIA DE REGALOS', text:'¡{user} regaló {amount} subs!', dur:7, big:true},
  bits:{label:'Bits', title:'BITS', text:'¡{user} envió {amount} bits!', dur:6, msg:true},
  raid:{label:'Raid', title:'¡RAID!', text:'¡{user} llega con {amount} personas!', dur:8, big:true},
  superchat:{label:'Super Chat (YouTube)', title:'SUPER CHAT', text:'¡{user} envió {amount}!', dur:7, big:true, msg:true},
  supersticker:{label:'Super Sticker (YouTube)', title:'SUPER STICKER', text:'¡Gracias por el sticker, {user}!', dur:6},
  member:{label:'Miembro (YouTube)', title:'NUEVO MIEMBRO', text:'¡Bienvenido a la membresía, {user}!', dur:6},
  giftmember:{label:'Membresías de regalo (YouTube)', title:'MEMBRESÍAS DE REGALO', text:'¡{user} regaló {amount} membresías!', dur:7, big:true},
  kicks:{label:'Kicks (Kick)', title:'KICKS', text:'¡{user} envió {amount} Kicks!', dur:6, msg:true},
  tip:{label:'Propina', title:'PROPINA', text:'¡Gracias por la propina, {user}!', dur:6, msg:true}
};
const ALERT_SAMPLE = { follow:{user:'Pepito'}, sub:{user:'Laurita'}, resub:{user:'Marcos',months:7,message:'¡Siete meses ya!'}, gift:{user:'Regalón'},
  giftbomb:{user:'Regalón',amount:10}, bits:{user:'BitsMan',amount:500,message:'¡Vamos Choky!'}, raid:{user:'AmigoStreamer',amount:42},
  superchat:{user:'Generoso',amount:'5,00 US$',message:'¡Saludos desde México!'}, supersticker:{user:'Stickerero'}, member:{user:'MiembroFiel'},
  giftmember:{user:'Padrino',amount:5}, kicks:{user:'FanKick',amount:100}, tip:{user:'Propinero',amount:'5 €'} };
const PLAT_ACC = {tw:'#9146FF', yt:'#FF0033', kick:'#53FC18', tt:'#FE2C55', ig:'#E1306C'};
const shortName = (s,n=18)=>{ s=String(s||''); return [...s].length>n ? [...s].slice(0,n-1).join('')+'…' : s; };
function alertText(tpl, ev){ return String(tpl||'').replace(/\{(user|amount|months|count|viewers)\}/g,(m,k)=>k==='user'?'\u0001':String(k==='months'?(ev.months??'?'):(ev.amount??'?')).replace(/\s+/g,' ')); }
function alertTimes(c){ const T=c._type||ALERT_TYPES.follow, D=Math.max(2.5,+T.dur||5); return {D, rise:0.45, pop:0.3, hit:0.33, big:T.big?0.75:null, out:D-0.55}; }
function drawAlert(ctx, W, H, t, c, alpha){
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H);
  if (!alpha && c.bg && c.bg!=='alpha'){ ctx.fillStyle=c.bg==='custom'?c.bgc:c.bg; ctx.fillRect(0,0,W,H); }
  const ev=c._ev||{user:'Pepito',kind:'follow'}, TY=c._type||ALERT_TYPES.follow, tm=alertTimes(c), vert=c._vert!==undefined?!!c._vert:W<=H, u=unitOf(W,H);
  const key=(!alpha&&c.bg&&c.bg!=='alpha')?(c.bg==='custom'?c.bgc:c.bg):null;
  let T=c.tema&&c.tema!=='none'&&THEMES[c.tema]?THEMES[c.tema]:null; if(T&&key&&/^#[0-9a-f]{6}$/i.test(key)) T=chromaSafe(c.tema,T,key);
  const S=W*clamp((vert?+c.sizeV||60:+c.sizeH||18)/100,0.05,1), right=c.corner==='r', F=`"${c.font||'Rajdhani'}", Inter, sans-serif`;
  const acc = c.accent==='brand' ? (c.brand||'#7B5EF8') : (PLAT_ACC[ev.platform]||c.brand||'#7B5EF8');
  const light=c.card==='light', k=S/345;                                      // k = 1 con 18 % de 1920 px
  // texto: tamaño legible; si no cabe en una línea, pasa a dos (el nombre solo se acorta si de verdad no cabe)
  const msgOn=c.showMsg!==false && TY.msg && ev.message, bw=S*0.8, pad=S*0.085, iw=bw-pad*2;
  const toks=[]; alertText(TY.text,ev).split('\u0001').forEach((p,i,a)=>{ p.split(/(\s+)/).filter(Boolean).forEach(s=>toks.push({s})); if(i<a.length-1) toks.push({s:'',name:true}); });
  let nm=shortName(ev.user||'Alguien'), fs=0, lines=null;
  const wrap=(f)=>{ ctx.font=`700 ${f}px ${F}`; const sp=ctx.measureText(' ').width, L=[[]]; let w=0;
    for(const tk of toks){ const s=tk.name?nm:tk.s, tw=ctx.measureText(s).width; if(/^\s+$/.test(s)){ if(w>0){ L[L.length-1].push({s:' ',w:sp}); w+=sp; } continue; }
      if(w+tw>iw && w>0){ const cur=L[L.length-1]; while(cur.length&&cur[cur.length-1].s===' ') w-=cur.pop().w; L.push([]); w=0; }
      L[L.length-1].push({s,w:tw,name:!!tk.name}); w+=tw; }
    return L.map(l=>{ while(l.length&&l[l.length-1].s===' ') l.pop(); return l; }); };
  const fits=L=>L.every(l=>l.reduce((a,b)=>a+b.w,0)<=iw+0.5);
  for(const f of [26,24,22]){ const L=wrap(f*S/345); if(L.length===1){ fs=f*S/345; lines=L; break; } }
  if(!lines){ for(const f of [24,22,20,19]){ const L=wrap(f*S/345); if(L.length<=2&&fits(L)){ fs=f*S/345; lines=L; break; } } }
  if(!lines){ fs=19*S/345; let L=wrap(fs); while((L.length>2||!fits(L)) && [...nm].length>4){ nm=[...nm].slice(0,[...nm].length-2).join('')+'…'; L=wrap(fs); } lines=L.slice(0,2); }
  const lh=fs*1.12, bh=S*0.1+fs*0.62+lines.length*lh+(msgOn?S*0.075:0)+S*0.03;
  // geometría: mascota abajo en la esquina, bocadillo a su lado
  const center=c.corner!=='l'&&c.corner!=='r', mh=S*0.48, m=40*u;
  // centro (v4.1, por defecto): mascota entera + bocadillo, todo centrado en el lienzo; esquinas: la mascota asoma por abajo
  const by=center?H/2+mh*0.42+(+c.offY||0)*u:H+(+c.offY||0)*u+mh*0.04, mx=(center?W/2-(bw-0.03*mh)/2:(right?W-m-mh*0.36:m+mh*0.36))+(+c.offX||0)*u;
  const bx=right?mx-mh*0.3-bw:mx+mh*0.3, bY=Math.min(by-mh*0.72-bh/2, by-bh-S*0.04);
  // tiempos
  const rise=easeOutBack(clamp(t/tm.rise)), pop=easeOutBack(clamp((t-tm.pop)/0.32)), out=easeIO(clamp((t-tm.out)/0.5));
  if (t>=tm.D) return;
  const energy=vert?1.6:1, bob=Math.sin(t*3.2)*mh*0.012*energy, bsc=pop*(1-out);
  const r=Math.min(bh/2,S*0.11), cx=bx+bw/2, cy=bY+bh/2, tl={click:tm.hit, bellT:tm.big};
  const G={x:bx,y:bY,cardW:bw,cardH:bh,cx,cy,k:k*0.8,op:1-out,t,tl,F,c,bcx:right?bx+bw:bx,bellX:cx};
  const tp=T?easeIO(clamp((t-tm.hit)/(T.sweep||0.7))):0, tb=T&&tm.big!==null?easeIO(clamp((t-tm.big)/(T.sweep||0.7))):0;
  // tema: paisaje y partículas DETRÁS de todo (mascota incluida)
  if (T && bsc>0.01){ ctx.save(); ctx.globalAlpha=1-out; themeBack(ctx,T,G); ctx.restore(); }
  // mascota
  ctx.save(); if(center) ctx.globalAlpha*=clamp(t/0.25)*(1-out); else ctx.globalAlpha*=clamp(t/0.2)*clamp(1-out*1.25);   /* v4.5: con «nada se corta» ya no se esconde tras el borde: se funde al entrar y al salir */ const mY=by+mh*(center?0.25:1)*(1-rise)+mh*(center?0.2:1.1)*out+bob; const sq=1+0.08*energy*Math.max(0,Math.sin(clamp(t/0.5)*Math.PI))*(1-out);
  ctx.translate(mx,mY); ctx.scale(right?-1/sq:1/sq, sq); drawMascot(ctx,0,0,mh,t,'peek'); ctx.restore();
  // bocadillo
  if(bsc<=0.01) return;
  const ox=right?bx+bw:bx, oy=cy; ctx.save(); ctx.translate(ox,oy); ctx.scale(bsc,bsc); if(vert&&t>tm.hit&&t<tm.hit+0.3){ const s2=1+0.05*Math.sin((t-tm.hit)/0.3*Math.PI); ctx.scale(s2,s2); } ctx.translate(-ox,-oy);
  if (t>tm.hit && t<tm.hit+0.35){ const a=(t-tm.hit)/0.35; ctx.translate((hr(Math.floor(t*60),5)-.5)*6*k*energy*(1-a),0); }
  ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=18*k; ctx.shadowOffsetY=6*k;
  rr(ctx,bx,bY,bw,bh,r); ctx.fillStyle=T?(light?(T.card0Light||'#FFFFFF'):T.card0):(light?'#FFFFFF':'#15121D'); ctx.fill(); ctx.shadowColor='transparent';
  // la cola del bocadillo apunta a la mascota
  ctx.beginPath(); const tx=right?bx+bw-2*k:bx+2*k, dir=right?1:-1, ty=bY+bh-r*0.9; ctx.moveTo(tx,ty-bh*0.18); ctx.lineTo(tx+dir*15*k,ty+bh*0.04); ctx.lineTo(tx,ty+bh*0.02); ctx.closePath(); ctx.fill();
  const Gc=Object.assign({},G,{op:1});
  if (T){ ctx.save(); rr(ctx,bx,bY,bw,bh,r); ctx.clip(); themeCard(ctx,T,Object.assign({},Gc,{cardH:Math.max(bh,r*2)}),tp,tb); ctx.restore();
    ctx.save(); rr(ctx,bx,bY,bw,bh,r); ctx.lineWidth=2.4*k; const og=ctx.createLinearGradient(bx,bY,bx+bw,bY+bh); (T.outline||[acc]).forEach((col,i,a)=>og.addColorStop(i/Math.max(1,a.length-1),col)); ctx.strokeStyle=og; ctx.globalAlpha=clamp(0.35+tp); ctx.stroke(); ctx.restore(); }
  else { ctx.save(); rr(ctx,bx,bY,bw,bh,r); ctx.clip(); ctx.fillStyle=acc; ctx.fillRect(right?bx+bw-6*k:bx,bY,6*k,bh);
    const sw=clamp((t-tm.hit)/0.6); if(sw>0&&sw<1){ const sx=bx+sw*bw*1.4-bw*0.2, g=ctx.createLinearGradient(sx-40*k,0,sx+40*k,0); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,.25)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.fillRect(bx,bY,bw,bh); }
    ctx.restore(); rr(ctx,bx,bY,bw,bh,r); ctx.lineWidth=2.2*k; ctx.strokeStyle=rgba(acc,0.9); ctx.stroke(); }
  // icono de la plataforma
  const icR=11*k, icx=right?bx+icR*1.2:bx+bw-icR*1.2;
  if (NET_TYPES[ev.platform]) drawNetIcon(ctx,{type:ev.platform},icx,bY,icR);
  // textos
  const ink=T?mix(light?'#111111':'#FFFFFF',T.ink,tp):(light?'#15121D':'#FFFFFF'), mute=T?mix(light?'#555555':'#BBBBBB',T.mute,tp):(light?'#5A5466':'#C9C2D9');
  const nameCol=T?(lum(T.flash)>0.35&&!light?T.flash:acc):(light&&lum(acc)>0.7?'#2B2B2B':acc);
  const ta=clamp((t-tm.hit-0.02)/0.25), tx0=bx+pad+(t<tm.hit+0.3?(1-easeOutBack(clamp((t-tm.hit)/0.3)))*12*k:0);
  ctx.globalAlpha=ta; ctx.textBaseline='alphabetic'; ctx.textAlign='left';
  let yy=bY+S*0.08+fs*0.5; ctx.font=`700 ${fs*0.62}px ${F}`; ctx.fillStyle=nameCol; ctx.fillText(String(TY.title||'').toUpperCase(),tx0,yy);
  if (T && tp>0 && lum(ink)>0.5){ ctx.shadowColor=`rgba(0,0,0,${0.5*tp})`; ctx.shadowBlur=5*k; ctx.shadowOffsetY=1.5*k; }
  ctx.font=`700 ${fs}px ${F}`;
  lines.forEach(l=>{ yy+=lh; let px=tx0; l.forEach(p=>{ ctx.fillStyle=p.name?nameCol:ink; ctx.fillText(p.s,px,yy); px+=p.w; }); });
  if (msgOn){ yy+=S*0.075; ctx.font=`500 ${fs*0.6}px ${F}`; ctx.fillStyle=mute; let s=String(ev.message); while(ctx.measureText(s).width>iw && s.length>4) s=s.slice(0,-2)+'…'; ctx.fillText(s,tx0,yy); }
  ctx.shadowColor='transparent'; ctx.globalAlpha=1;
  ctx.restore();
}
ELEMENTS.alert = { label:'Alerta', tab:'alertas',
  sounds:[['in','Entrada de la mascota','in'],['hit','Bocadillo','click'],['big','Golpe extra (alertas grandes)','bell']],
  dur:c=>alertTimes(c).D,
  cues(c){ const tm=alertTimes(c), ev=[['in',0.02],['hit',tm.hit]]; if(tm.big!==null) ev.push(['big',tm.big]); return ev; },
  draw:drawAlert, still:c=>1.6, idle(c){ const tm=alertTimes(c); return [tm.hit+1.0, tm.out]; },
  name:c=>`Alerta_${(c._ev&&c._ev.kind)||'follow'}` };
// Ajustes de alertas (A) + un evento → cfg lista para dibujar y sonar (la usan la app y el .html de OBS)
// A.types[tipo] = {on, title, text, dur, snd:'auto'|nombre|'file', vol}. 'auto' = sonidos del tema (o pop/chime sin tema).
const ALERT_DEF = {d3:'none', vres:'1080x1920', vw:1080, vh:1920, fxSize:30, fxGlow:100, tema:'none', corner:'c', sizeH:18, sizeV:60, offX:0, offY:0, card:'dark', accent:'plat', font:'Rajdhani', showMsg:true, dyn:false, preview:'16:9', types:{}};
function alertType(A, kind){ const base=ALERT_TYPES[kind]||ALERT_TYPES.follow; return Object.assign({on:true, snd:'auto', vol:0.8}, base, (A.types||{})[kind]||{}); }
function alertFlat(A, ev){ const kind=ALERT_TYPES[ev.kind]?ev.kind:'follow', base=ALERT_TYPES[kind], ty=alertType(A,kind), T=THEMES[A.tema]||{}, ts=T.sounds||{}, vol=+ty.vol;
  return { kind:'alert', tema:THEMES[A.tema]?A.tema:'none', corner:A.corner==='r'?'r':A.corner==='l'?'l':'c', sizeH:+A.sizeH||18, sizeV:+A.sizeV||60, offX:+A.offX||0, offY:+A.offY||0,
    fxSize:A.fxSize??30, fxGlow:A.fxGlow??100, d3:A.d3||'none', card:A.card, accent:A.accent, brand:A.brand||'#7B5EF8', font:A.font||'Rajdhani', showMsg:A.showMsg!==false, bg:'alpha',
    _ev:Object.assign({}, ev, {kind}), _type:{title:ty.title, text:ty.text, dur:+ty.dur||base.dur, big:!!base.big, msg:!!base.msg},
    s_in:ts.in||'whoosh', v_in:vol*0.45, s_hit:ty.snd==='auto'?(ts.click||'pop'):ty.snd, v_hit:vol, s_big:base.big?(ty.snd==='auto'?(ts.bell||'chime'):'none'):'none', v_big:vol*0.8,
    ...(ty.cx&&ty.cx.on&&typeof ELEMENTS!=='undefined'&&ELEMENTS.alertx?{kind:'alertx', _cx:ty.cx}:{}) }; }   // v4.3: diseño propio del evento
