// ---------- v4.3: PESTAÑA COMENTARIOS (port de tu «Generador de comentarios», reference/generador-comentarios) ----------
// Mismo dibujo que el original (YouTube, TikTok, Instagram y X; oscuro / claro; ancho, ajustar al texto, sombra, like marcado,
// verificado, foto de perfil) + animación: el comentario entra (pop, deslizar, fundido), los likes cuentan hacia arriba y el like se marca.
const COM_P={
  yt:{font:'Roboto',time:'hace 2 horas',bgD:'#0f0f0f',bgL:'#ffffff',inkD:'#f1f1f1',inkL:'#0f0f0f',mutD:'#aaaaaa',mutL:'#606060',av:40},
  tt:{font:'Inter',time:'2h',bgD:'#121212',bgL:'#ffffff',inkD:'#ffffff',inkL:'#161823',mutD:'#a8a8ad',mutL:'#8a8b91',av:40},
  ig:{font:'Inter',time:'2 h',bgD:'#000000',bgL:'#ffffff',inkD:'#f5f5f5',inkL:'#0c1014',mutD:'#a8a8a8',mutL:'#737373',av:34},
  x:{font:'Inter',time:'2h',bgD:'#000000',bgL:'#ffffff',inkD:'#e7e9ea',inkL:'#0f1419',mutD:'#71767b',mutL:'#536471',av:40}};
const COM_IC={
  up:'M9 21h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.58 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2zM9 9l4.34-4.34L12 10h9v2l-3 7H9V9zM1 9h4v12H1z',
  upF:'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  heart:'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.56 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  heartF:'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  bubble:'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z',
  rt:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  bars:'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z',
  check:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.4 14.2L6.4 12l1.4-1.4 2.8 2.8 5.6-5.6 1.4 1.4-7 7z'
}
const COM_PATHS={};
function comIcon(c,d,x,y,size,color,flip,pop){ c.save(); c.translate(x,y); if(pop&&pop!==1){ c.translate(size/2,size/2); c.scale(pop,pop); c.translate(-size/2,-size/2); }
  if(flip){ c.translate(size,size); c.rotate(Math.PI); } c.scale(size/24,size/24); c.fillStyle=color; c.fill(COM_PATHS[d]||(COM_PATHS[d]=new Path2D(d))); c.restore(); }
function comHue(s){ let h=0; for(const ch of String(s)) h=(h*31+ch.codePointAt(0))%360; return h; }
function comWrap(c,text,maxW){ const out=[];
  for(const para of String(text).split('\n')){ if(!para.trim()){ out.push(''); continue; } const words=para.split(/(\s+)/); let line='';
    for(const w of words){ const t=line+w;
      if(c.measureText(t).width<=maxW||!line.trim()){ if(c.measureText(t).width>maxW){ let part=line; for(const ch of Array.from(w)){ if(c.measureText(part+ch).width>maxW&&part){ out.push(part); part=ch; } else part+=ch; } line=part; } else line=t; }
      else { out.push(line.trimEnd()); line=w.trimStart(); } }
    out.push(line.trimEnd()); }
  return out; }
function comAvatar(c,x,y,s,name,img){ c.save(); c.beginPath(); c.arc(x+s/2,y+s/2,s/2,0,TAU); c.clip();
  if(img){ const r=Math.max(s/img.width,s/img.height), w=img.width*r, h=img.height*r; c.drawImage(img,x+(s-w)/2,y+(s-h)/2,w,h); }
  else { const h=comHue(name||'?'); c.fillStyle=`hsl(${h} 55% 45%)`; c.fillRect(x,y,s,s); c.fillStyle='#fff'; c.font=`600 ${s*.45}px Inter,sans-serif`; c.textAlign='center'; c.textBaseline='middle';
    c.fillText(Array.from((name||'?').replace(/^@/,''))[0].toUpperCase(),x+s/2,y+s/2+1); c.textAlign='left'; }
  c.restore(); }
function comRR(c,x,y,w,h,r){ c.beginPath(); if(c.roundRect) c.roundRect(x,y,w,h,r); else c.rect(x,y,w,h); }
// likes: «1,2 K» → {v:1.2, dec:1, comma:true, suf:' K'}; para contar hacia arriba con el mismo formato
function comLikesParse(s){ const m=/^\s*([\d.,]+)\s*(.*)$/.exec(String(s||'')); if(!m) return null; const raw=m[1], comma=/,\d+$/.test(raw)&&!/\.\d{3}/.test(raw);
  const num=comma?parseFloat(raw.replace(/\./g,'').replace(',','.')):parseFloat(raw.replace(/,(?=\d{3}\b)/g,'').replace(/\.(?=\d{3}\b)/g,'')); if(isNaN(num)) return null;
  const dec=(/[.,](\d+)$/.exec(raw)&&!/[.,]\d{3}$/.test(raw))?/[.,](\d+)$/.exec(raw)[1].length:0; return {v:num,dec,comma,suf:(m[2]?(/^\s/.test(String(s).slice(String(s).indexOf(m[2])-1))?' ':'')+m[2]:'')}; }
function comLikesAt(s,q){ const p=comLikesParse(s); if(!p) return s; const v=p.v*q; let t=v.toFixed(p.dec); if(p.comma) t=t.replace('.',',');
  const th=/\d([.,])\d{3}(?![\d])/.exec(String(s)); if(th&&!p.dec){ t=t.replace(/\B(?=(\d{3})+(?!\d))/g,th[1]); }   // 12.400 → 6.200 (mismo separador de miles)
  return t+p.suf; }
// maqueta (idéntica al original): medidas + función que dibuja
function comLayout(c,o,plat,img){ const p=COM_P[plat]||COM_P.yt, dark=o.theme!=='light', ink=dark?p.inkD:p.inkL, mut=dark?p.mutD:p.mutL, F=p.font;
  const pad=plat==='ig'?16:18, av=p.av, gap=12, rightCol=(plat==='tt'||plat==='ig')?34:0;
  let nameTxt=String(o.name||'').trim()||'Usuario'; if(plat==='yt'&&!nameTxt.startsWith('@')) nameTxt='@'+nameTxt.replace(/\s+/g,'');
  const handle='@'+(String(o.name||'').trim()||'usuario').replace(/^@/,'').replace(/\s+/g,'').toLowerCase();
  const S={ yt:{nf:`500 13px ${F}`,tf:`400 14px ${F}`,lh:20,bf:`500 12px ${F}`}, tt:{nf:`600 13px ${F}`,tf:`400 15px ${F}`,lh:21,bf:`600 12px ${F}`},
    ig:{nf:`600 13px ${F}`,tf:`400 14px ${F}`,lh:19,bf:`600 12px ${F}`}, x:{nf:`700 15px ${F}`,tf:`400 15px ${F}`,lh:20,bf:`400 13px ${F}`} }[plat];
  const maxInner=o.width-pad*2-av-gap-rightCol; c.font=S.tf; const lines=comWrap(c,o.text||' ',maxInner); const textW=Math.max(...lines.map(l=>c.measureText(l).width));
  c.font=S.nf; const nW=c.measureText(nameTxt).width; c.font=`400 12px ${F}`;
  let headW=nW+8+c.measureText(o.time).width+(o.verified?18:0); if(plat==='x'){ c.font=`400 15px ${F}`; headW=nW+(o.verified?22:6)+c.measureText(`${handle} · ${o.time}`).width; }
  const minActions={yt:170,tt:150,ig:150,x:300}[plat], inner=o.fit?Math.min(maxInner,Math.max(textW,headW,minActions)):maxInner;
  const W=Math.ceil(pad*2+av+gap+inner+rightCol), headH=plat==='x'?22:20, bodyTop=pad+headH+2, bodyH=lines.length*S.lh, footH=plat==='x'?34:30;
  const H=Math.ceil(Math.max(bodyTop+bodyH+footH+pad-6,pad*2+av));
  const draw=(c,ox,oy,likes,liked,pop)=>{ const tx=ox+pad+av+gap; comAvatar(c,ox+pad,oy+pad,av,o.name,img); c.textBaseline='alphabetic'; c.textAlign='left';
    let hx=tx, hy=oy+pad+15; c.font=S.nf; c.fillStyle=plat==='tt'?mut:ink; c.fillText(nameTxt,hx,hy); hx+=nW; const blue='#1d9bf0';
    if(o.verified){ comIcon(c,COM_IC.check,hx+4,hy-(plat==='x'?15:12),plat==='x'?17:13,plat==='x'?blue:mut); hx+=plat==='x'?22:18; } else hx+=plat==='x'?6:0;
    if(plat==='x'){ c.font=`400 15px ${F}`; c.fillStyle=mut; c.fillText(`${handle} · ${o.time}`,hx,hy); } else if(plat!=='tt'){ c.font=`400 12px ${F}`; c.fillStyle=mut; c.fillText(o.time,hx+(o.verified?0:8),hy); }
    c.font=S.tf; c.fillStyle=ink; lines.forEach((l,i)=>c.fillText(l,tx,oy+bodyTop+(i+1)*S.lh-5));
    const fy=oy+bodyTop+bodyH+6; c.font=S.bf; c.fillStyle=mut;
    if(plat==='yt'){ comIcon(c,liked?COM_IC.upF:COM_IC.up,tx-2,fy+2,18,ink,false,pop); c.font=`400 12px ${F}`; c.fillStyle=mut; c.fillText(likes,tx+22,fy+16); const lw=c.measureText(likes).width;
      comIcon(c,COM_IC.up,tx+34+lw,fy+2,18,ink,true); c.font=`500 12px ${F}`; c.fillStyle=ink; c.fillText('Responder',tx+70+lw,fy+16); }
    else if(plat==='tt'){ c.font=`400 12px ${F}`; c.fillStyle=mut; c.fillText(o.time,tx,fy+15); const tw=c.measureText(o.time).width; c.font=S.bf; c.fillText('Responder',tx+tw+18,fy+15);
      const rx=ox+W-pad-rightCol/2; comIcon(c,liked?COM_IC.heartF:COM_IC.heart,rx-10,oy+pad+16,20,liked?'#fe2c55':mut,false,pop); c.font=`400 12px ${F}`; c.fillStyle=mut; c.textAlign='center'; c.fillText(likes,rx,oy+pad+52); c.textAlign='left'; }
    else if(plat==='ig'){ c.font=S.bf; c.fillStyle=mut; const lk=likes?`${likes} Me gusta`:''; c.fillText(lk,tx,fy+15); c.fillText('Responder',tx+(lk?c.measureText(lk).width+16:0),fy+15);
      comIcon(c,liked?COM_IC.heartF:COM_IC.heart,ox+W-pad-20,oy+pad+12,14,liked?'#ff3040':mut,false,pop); }
    else { const col=inner/4, items=[[COM_IC.bubble,'12'],[COM_IC.rt,'48'],[liked?COM_IC.heartF:COM_IC.heart,likes],[COM_IC.bars,'25 K']];
      items.forEach(([d,n],i)=>{ const x=tx+i*col, lc=i===2&&liked?'#f91880':mut; comIcon(c,d,x,fy+6,18,lc,false,i===2?pop:1); c.font=`400 13px ${F}`; c.fillStyle=lc; c.fillText(n,x+24,fy+20); }); } };
  return {W,H,draw,bg:dark?p.bgD:p.bgL,dark}; }
const COM_K = c=>1.8*(+c.scale||1);
function comTimes(c){ const D=Math.max(2,+c.dur||6); return {inD:c.anim==='none'?0.01:0.45, D, outT:D-0.4}; }
let COM_MCTX=null;
function drawComentario(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const tm=comTimes(c); if(t>=tm.D) return;
  const plat=COM_P[c.plat]?c.plat:'yt', o={name:c.name,text:c.text,time:c.time||COM_P[plat].time,theme:c.theme,width:clamp(+c.width||520,300,760),fit:c.fit!==false,verified:!!c.verified};
  const img=c.img_avatar?imgOf(c.img_avatar):null, L=comLayout(ctx,o,plat,img), m=c.shadow!==false?28:0, u=unitOf(W,H)*COM_K(c), bw=(L.W+2*m)*u, bh=(L.H+2*m)*u, {x,y}=place(W,H,c,bw,bh,40);
  const pi=clamp(t/tm.inD), po=c._persist?0:clamp((t-tm.outT)/0.4); let sc=1, dx=0, dy=0, a=1;
  if(c.anim==='pop'||!c.anim){ sc=easeOutBack(pi); a=clamp(pi*3); } else if(c.anim==='slide-l'){ dx=-(x+bw)*(1-easeOutBack(pi)); } else if(c.anim==='slide-r'){ dx=(W-x)*(1-easeOutBack(pi)); }
  else if(c.anim==='slide-b'){ dy=(H-y)*(1-easeOutBack(pi)); } else if(c.anim==='fade'){ a=easeIO(pi); dy=(1-easeIO(pi))*20*u; }
  if(po>0){ a*=1-po; sc*=1-0.1*easeIO(po); }
  // likes que suben y like que se marca
  const lq=c.likesAnim!==false?easeIO(clamp((t-0.55)/1.4)):1, likes=c.likesAnim!==false?comLikesAt(c.likes,lq):(c.likes||''), lt=1.3, likeOn=c.liked||(c.likeHit&&t>=lt);
  const pop=c.likeHit&&t>=lt&&t<lt+0.45?1+0.6*Math.sin(Math.PI*clamp((t-lt)/0.45)):1;
  const T=themeFor(c,alpha); if(T&&a>0.02){ ctx.save(); ctx.globalAlpha=a; themeBack(ctx,T,kitG(x+dx+m*u,y+dy+m*u,L.W*u,L.H*u,u*0.8,t,[0.4,c.likeHit?lt:null],c,1)); ctx.restore(); }
  ctx.save(); ctx.globalAlpha=a; ctx.translate(x+dx+bw/2,y+dy+bh/2); ctx.scale(sc*u,sc*u); ctx.translate(-(L.W+2*m)/2,-(L.H+2*m)/2);
  ctx.save(); if(c.shadow!==false){ ctx.shadowColor=L.dark?'rgba(0,0,0,.55)':'rgba(0,0,0,.28)'; ctx.shadowBlur=24*u*sc; ctx.shadowOffsetY=8*u*sc; }
  comRR(ctx,m,m,L.W,L.H,16); ctx.fillStyle=L.bg; ctx.fill(); ctx.restore();
  if(L.dark){ comRR(ctx,m+.5,m+.5,L.W-1,L.H-1,16); ctx.strokeStyle='rgba(255,255,255,.08)'; ctx.lineWidth=1; ctx.stroke(); }
  L.draw(ctx,m,m,likes,likeOn,pop); ctx.restore(); }
ELEMENTS.comentario = { label:'Comentario', tab:'comentarios', persistable:true,
  hint:'Comentario de YouTube, TikTok, Instagram o X para tus videos (como tu Generador de comentarios). PNG transparente, MOV con alfa, OBS o la Lista.',
  defaults:{plat:'yt', name:'ElGamerDeLaEsquina', text:'Choky, ¿cuándo sale el video de GTA VI? Ya vi todos los de tu canal y quiero más 🔥', time:'', likes:'1,2 K',
    theme:'dark', width:520, fit:true, liked:false, verified:false, shadow:true, img_avatar:'', anim:'pop', likesAnim:true, likeHit:true, dur:6, tema:'none'},
  fields:[{k:'plat',t:'select',label:'Red social',opts:[['yt','YouTube'],['tt','TikTok'],['ig','Instagram'],['x','X']],rerender:true},
    {k:'name',t:'text',label:'Nombre de quien comenta'},{k:'text',t:'area',label:'Comentario'},{k:'time',t:'text',label:'Tiempo (vacío = el típico de la red)'},{k:'likes',t:'text',label:'Likes (ej. 1,2 K)'},
    {k:'theme',t:'select',label:'Aspecto',opts:[['dark','Oscuro'],['light','Claro']]},{k:'width',t:'range',label:'Ancho máximo de la burbuja',min:300,max:760,step:10,unit:' px'},
    {k:'img_avatar',t:'image',label:'Foto de perfil (opcional)',maxPx:256},
    {k:'shadow',t:'check',label:'Sombra'},{k:'fit',t:'check',label:'Ajustar ancho al texto'},{k:'liked',t:'check',label:'Like marcado desde el principio'},{k:'verified',t:'check',label:'Verificado'},
    {k:'_a',t:'h',label:'Animación'},{k:'anim',t:'select',label:'Entrada',opts:[['pop','Pop'],['slide-l','Desde la izquierda'],['slide-r','Desde la derecha'],['slide-b','Desde abajo'],['fade','Fundido'],['none','Sin animación']]},
    {k:'likesAnim',t:'check',label:'Los likes cuentan hacia arriba'},{k:'likeHit',t:'check',label:'El like se marca con un pequeño salto'},{k:'dur',t:'range',label:'Duración',min:2,max:30,step:0.5,unit:' s'}],
  sounds:[['in','Aparece','in','pop'],['like','Like','click','tick']],
  dur:c=>c._persist?Infinity:Math.max(2,+c.dur||6), cues:c=>[['in',0.02],...(c.likeHit?[['like',1.3]]:[])],
  bboxT:c=>[1.2,2,Math.max(1.3,(+c.dur||6)-0.6)],
  draw:drawComentario, still:c=>Math.min(2.5,Math.max(0.5,(+c.dur||6)-0.6)), idle:c=>[2.2,Math.max(2.3,(+c.dur||6)-0.5)],
  name:c=>`comentario-${c.plat||'yt'}-${String(c.name||'usuario').replace(/[^\w-]+/g,'').slice(0,30)||'usuario'}` };
