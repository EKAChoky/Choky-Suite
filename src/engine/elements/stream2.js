// ---------- v4.3: más elementos del directo (pestaña Stream) ----------
// Créditos (tu rollo de fin de directo con los datos de «Créditos - Registrar»), Saludo (primer «hola» de cada persona),
// Contador de retos / muertes, Top del directo y Barra de hype. Todos funcionan en OBS con Streamer.bot y tienen datos de
// ejemplo en la vista previa. Lo que deben recordar (contadores, top, hype) va en LIVE, que el .html guarda en el navegador de OBS.
const S2_PLAT = {tw:{n:'TWITCH',c:'#9146FF'}, yt:{n:'YOUTUBE',c:'#FF2A2A'}, kick:{n:'KICK',c:'#53FC18'}, kk:{n:'KICK',c:'#53FC18'}};
// «día de directo»: cambia a las 6:00 (como tus acciones de Streamer.bot)
const streamDay = d=>{ const x=new Date((d||new Date(streamNow())).getTime()-6*3600e3); return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate(); };
const s2Num = v=>{ const m=/[\d.,]+/.exec(String(v??'')); if(!m) return 0; let s=m[0]; if(/,\d{1,2}$/.test(s)) s=s.replace(/\./g,'').replace(',','.'); else s=s.replace(/[.,](?=\d{3}\b)/g,'').replace(',','.'); return parseFloat(s)||0; };
const s2Now = c=>(c&&c._nowMs)||streamNow();
const S2_FONTS = ['Orbitron','Rajdhani','Inter','Roboto','Montserrat','Poppins'].map(f=>[f,f]);   // las que van siempre dentro del .html de OBS

// ======================= CRÉDITOS =======================
// Port en canvas de D:\ChokyStream\creditos\creditos.html (reference/creditos): mismo orden, textos, tamaños (en vmin), colores y velocidad
// (7,5 % de la pantalla por segundo), cierre centrado y «revelar» (a los 5 s se desvanece). Datos: window.CREDITOS (creditos-data.js).
// v4.3.2: cada sección (también Título, Leyenda, «Más activo» y Cierre) va en su fila: «Rodar» (con su velocidad) o «Aparecer y desaparecer»
// (estilo película, con transición, tiempos y páginas de N nombres). Las secciones seguidas que ruedan forman un solo rollo continuo.
// Con un tema elegido (o el de «Temas dinámicos») toma sus colores, estilo de títulos, fuente, partículas y marco. Sin tema = tu rollo de siempre.
const CR_SECS = [['raids','Gracias por la raid'],['subs','Suscriptores y miembros'],['regalos','Regalaron subs'],['apoyos','Bits, Super Chats y Kicks'],['seguidores','Nuevos en la manada'],['canjes','Usaron sus puntos'],['chat','La manada en el chat']];
const CR_ALL = [['title','Título (arriba)'],['legend','Leyenda Twitch / YouTube / Kick'],...CR_SECS.slice(0,6),['top','Más activo del chat'],['chat','La manada en el chat'],['cierre','Cierre']];
const CR_TR = [['auto','La del tema (sin tema: fundido)'],['fade','Fundido'],['zoom','Fundido + zoom'],['slide','Sube'],['blur','Desenfoque'],['type','Letra a letra']];
const CR_TTR = {vice:'zoom',ocarina:'fade',consola:'type',bloques:'slide',terror:'blur',espartano:'zoom',raiders:'slide',arcade:'type',gamer:'type',halloween:'blur',muertos:'fade',navidad:'fade',anonuevo:'zoom',hito:'zoom'};
const crLab = k=>(CR_ALL.find(x=>x[0]===k)||[])[1]||k;
const crRowDef = (k,t)=>({on:true,key:k,title:t===undefined?crLab(k):t,mode:'roll',vel:0,tr:'auto',tin:0.8,hold:4,tout:0.8,per:8,pos:'c',size:100});
// filas de secciones; las de la v4.3 (solo 7 secciones + «Leyenda» y «Destacar más activo» sueltos) se convierten solas
function crRows(c){ const rows=Array.isArray(c.secs)&&c.secs.length?c.secs:null; if(!rows) return CR_ALL.map(([k])=>crRowDef(k));
  let r=rows; if(!rows.some(o=>o.key==='title')){ r=[crRowDef('title'),Object.assign(crRowDef('legend'),{on:c.legend!==false})];
    rows.forEach(o=>{ if(o.key==='chat') r.push(Object.assign(crRowDef('top'),{on:c.chatTop!==false&&o.on!==false})); r.push(o); });
    if(!r.some(o=>o.key==='top')) r.push(Object.assign(crRowDef('top'),{on:false})); r.push(crRowDef('cierre')); }
  return r.map(o=>Object.assign(crRowDef(o.key),o)); }
const CR_DEMO = {fecha:'24 de noviembre de 2026',raids:[{n:'LaCuevaDelGamer',p:'tw',x:'32 espectadores'}],subs:[{n:'ManadaFiel_88',p:'tw',x:'3 meses'},{n:'Andrea Ruiz',p:'yt',x:'miembro'},{n:'kenzo_mx',p:'kk',x:''}],
  regalos:[{n:'DonPixel',p:'tw',x:'5 subs regaladas'}],apoyos:[{n:'Luis Toledo',p:'yt',x:'Super Chat $5.00'},{n:'nocturno_gg',p:'tw',x:'500 bits'}],
  seguidores:[{n:'pato_lucas',p:'tw'},{n:'Mariana G',p:'yt'},{n:'xDarkBrother',p:'kk'},{n:'sofii.plays',p:'tw'},{n:'ElPibeRetro',p:'yt'}],canjes:[{n:'kenzo_mx',p:'kk',x:'Tarjeta roja'},{n:'pato_lucas',p:'tw',x:'Flashbang'}],
  chat:[{n:'pato_lucas',p:'tw',c:84},{n:'Mariana G',p:'yt',c:41},{n:'kenzo_mx',p:'kk',c:37},{n:'ManadaFiel_88',p:'tw',c:22},{n:'Luis Toledo',p:'yt',c:15},{n:'xDarkBrother',p:'kk',c:9},{n:'sofii.plays',p:'tw',c:6},{n:'nocturno_gg',p:'tw',c:4},{n:'Andrea Ruiz',p:'yt',c:3}]};
var CR_DATA = null;   // la app pone aquí tus datos reales si los cargas para la vista previa
// lee el texto de creditos-data.js («window.CREDITOS={…};») sin ejecutarlo: pone comillas a las claves y lo lee como JSON
function crParse(txt){ const s=String(txt||''), i=s.indexOf('{'), j=s.lastIndexOf('}'); if(i<0||j<i) return null; const src=s.slice(i,j+1); let out='', inS=false, q='';
  for(let p=0;p<src.length;p++){ const ch=src[p];
    if(inS){ out+=ch; if(ch==='\\'){ out+=src[++p]||''; continue; } if(ch===q) inS=false; continue; }
    if(ch==='"'||ch==="'"){ inS=true; q=ch; out+='"'; if(ch==="'"){ let t=''; p++; while(p<src.length&&src[p]!=="'"){ if(src[p]==='\\'){ t+=src[p]+src[p+1]; p+=2; continue; } t+=src[p]==='"'?'\\"':src[p]; p++; } out+=t+'"'; inS=false; } continue; }
    const m=/^[A-Za-z_$][\w$]*(?=\s*:)/.exec(src.slice(p)); if(m&&/[{,\s]/.test(out.trim().slice(-1)||'{')){ out+='"'+m[0]+'"'; p+=m[0].length-1; continue; }
    out+=ch; }
  try{ return JSON.parse(out); }catch(e){ return null; } }
function crData(c){ if(c._crData) return c._crData; if(typeof inObs==='function'&&inObs()) return (typeof window!=='undefined'&&window.CREDITOS)||{}; return CR_DATA||CR_DEMO; }
const crThemed = c=>c.colorMode!=='mine'&&c.tema&&c.tema!=='none'&&!!THEMES[c.tema];
function crCols(c){ const T=crThemed(c)?THEMES[c.tema]:null;
  if(T){ const P=palOf(Object.assign({},c,{card:'dark'})), gl=T.glow||[P.acc,P.acc2]; return {T,mor:P.acc2,azu:P.acc,txt:P.ink,mut:P.mute,bg:T.card0||'#07060c',gl:[gl[1]||gl[0],gl[0]],fT:c.fTheme!==false&&T.font?T.font:(c.fT||'Orbitron')}; }
  const mor=c.cMor||'#6B3FA0', azu=c.cAzu||'#7B5EF8'; return {T:null,mor,azu,txt:c.cTxt||'#f3f0ff',mut:c.cMut||'#b9b0d6',bg:'#07060c',gl:[mor,azu],fT:c.fT||'Orbitron'}; }
const crHStyle = (c,T)=>c.hStyle&&c.hStyle!=='auto'?c.hStyle:(T?(T.neon?'neon':['espartano','raiders','arcade','bloques'].includes(c.tema)?'box':'pill'):'line');
const crTrans = (tr,c)=>tr&&tr!=='auto'?tr:(crThemed(c)?CR_TTR[c.tema]||'zoom':'fade');
const crPos = s=>s==='t'||s==='b'?s:'c';
// maqueta: «trozos» (uno por sección, o uno por página en «Aparecer») con sus operaciones de dibujo {y,h,fn}
function crBuild(ctx,W,H,c){ const D=crData(c), vert=H>W, u=Math.min(W,H)/100*(vert?1.6:1)*((+c.size||100)/100), gp=(+c.gap||100)/100, rw=Math.min(W*0.92,H*1.5);
  const C=crCols(c), T=C.T, trans=c.bgMode==='trans', FT=`"${C.fT}", sans-serif`, FB=`"${c.fB||'Rajdhani'}", "Segoe UI", sans-serif`;
  const sT=(+c.sTitle||100)/100, sH=(+c.sHead||100)/100, sN=(+c.sNames||100)/100, LS=(+c.ls||0)/100, LH=(+c.lh||100)/100, al=['left','right'].includes(c.align)?c.align:'center', xL=W/2-rw/2, xR=W/2+rw/2;
  const ax=w=>al==='left'?xL:al==='right'?xR-w:W/2-w/2, tx=al==='left'?xL:al==='right'?xR:W/2, hs=crHStyle(c,T);
  const font=(w,s,f)=>`${w} ${s}px ${f}`;
  const meas=(f,s,ls)=>{ ctx.font=f; if('letterSpacing' in ctx) ctx.letterSpacing=(ls||0)+'px'; const w=ctx.measureText(s).width; if('letterSpacing' in ctx) ctx.letterSpacing='0px'; return w; };
  const Tx=(f,s,col,x,yy,ls,glow,olw,ex)=>Object.assign({f,s,col,x,y:yy,ls:ls||0,glow,olw},ex||{});
  const pl=p=>({tw:'#9146ff',yt:'#ff2a2a',kk:'#53fc18',kick:'#53fc18'})[p];
  const mk=()=>{ const B={ops:[],y:0}; B.push=(h,fn)=>{ B.ops.push({y:B.y,h,fn}); B.y+=h; }; B.gap=g=>{ B.y+=g; }; return B; };
  // una fila: puntito de la plataforma + nombre + «· extra»; si no cabe en maxW, se hace más pequeña (nunca se corta)
  const nom=(o,big,k,maxW)=>{ const fs=(big?4.4:3.6)*u*sN*k, fN=font(big?700:600,fs,FB), fx=font(500,2.8*u*sN*k,FB), d=1.6*u*k, g=1.2*u*k, ls=LS*fs;
    const nw=meas(fN,o.n,ls), xw=o.x?meas(fx,'· '+o.x,ls*0.7):0, w=(pl(o.p)?d+g:0)+nw+(o.x?g+xw:0);
    if(maxW&&w>maxW&&k>0.2) return nom(o,big,k*maxW/w*0.995,maxW);
    return {w,h:fs*1.25*LH,draw:(x0,yc,out)=>{ let x=x0; if(pl(o.p)){ out.push({dot:pl(o.p),x:x+d/2,y:yc,r:d/2}); x+=d+g; } out.push(Tx(fN,o.n,C.txt,x,yc,ls,null,trans)); x+=nw; if(o.x){ x+=g; out.push(Tx(fx,'· '+o.x,C.mut,x,yc,ls*0.7,null,trans)); } }}; };
  // título de sección: línea (como siempre), píldora, neón o caja
  const head=(B,title,k)=>{ let fs=3.6*u*sH*k; const ls0=0.06+LS; let w=meas(font(600,fs,FT),title,ls0*fs); if(w>rw*0.9){ fs*=rw*0.9/w; w=rw*0.9; } const f=font(600,fs,FT), ls=ls0*fs;
    if(hs==='pill'||hs==='box'){ const bw=w+fs*2.4, bh=fs*1.9; B.push(bh+2.6*u,(out,yy)=>{ const bx=ax(bw); out.push({deco:hs,x:bx,y:yy,w:bw,h:bh}); out.push(Tx(f,title,hs==='pill'?C.txt:C.azu,bx+bw/2,yy+bh/2,ls,hs==='box'?C.azu:null,trans,{al:'center'})); }); return; }
    if(hs==='neon'){ B.push(fs*1.3+0.8*u,(out,yy)=>out.push(Tx(f,title,C.txt,tx,yy+fs*0.65,ls,C.azu,trans,{al,strong:true})));
      B.push(0.3*u+3*u,(out,yy)=>out.push({line:true,neon:true,x:al==='left'?xL+Math.min(w,30*u)/2:al==='right'?xR-Math.min(w,30*u)/2:W/2,y:yy+0.2*u,w:Math.max(14*u,Math.min(w,30*u)),h:0.3*u})); return; }
    B.push(fs*1.2+0.6*u,(out,yy)=>out.push(Tx(f,title,C.azu,tx,yy+fs*0.6,ls,C.azu,trans,{al})));
    B.push(0.4*u+3*u,(out,yy)=>out.push({line:true,x:al==='left'?xL+7*u:al==='right'?xR-7*u:W/2,y:yy+0.2*u,w:14*u,h:0.4*u})); };
  // nombres: en líneas que se reparten (como siempre), uno por línea (si llevan «· extra») o en 1–3 columnas
  const rowsOf=(B,items,col,k)=>{ const gx=5*u, gy=1.6*u*LH, nc=Math.max(0,Math.min(3,Math.round(+c.cols||0)));
    if(nc>=1){ const cw=rw/nc, ns=items.map(it=>nom(it.o,it.big,k,cw*0.94)); for(let i=0;i<ns.length;i+=nc){ const L=ns.slice(i,i+nc), h=Math.max(...L.map(n=>n.h));
        B.push(h+(col?1.2*u:gy),(out,yy)=>L.forEach((n,j)=>{ const x0=(nc===1?ax(cw):xL)+j*cw, x=al==='left'?x0:al==='right'?x0+cw-n.w:x0+cw/2-n.w/2; n.draw(x,yy+h/2,out); })); } return; }
    const ns=items.map(it=>nom(it.o,it.big,k,rw));
    if(col){ ns.forEach(n=>B.push(n.h+1.2*u,(out,yy)=>n.draw(ax(n.w),yy+n.h/2,out))); return; }
    let line=[], lw=0; const flush=()=>{ if(!line.length) return; const L=line, tw=lw, h=Math.max(...L.map(n=>n.h)); B.push(h+gy,(out,yy)=>{ let x=ax(tw); L.forEach(n=>{ n.draw(x,yy+h/2,out); x+=n.w+gx; }); }); line=[]; lw=0; };
    ns.forEach(n=>{ const add=(line.length?gx:0)+n.w; if(lw+add>rw&&line.length) flush(); lw+=(line.length?gx:0)+n.w; line.push(n); }); flush(); };
  const pTitle=(B,k)=>{ if(c.who&&c.who!=='none'){ const s=18*u*k; B.push(s+2*u,(out,yy)=>out.push({who:c.who,x:al==='left'?xL+s/2:al==='right'?xR-s/2:W/2,y:yy+s,s})); }
    { const fs=3*u*sT*k, f=font(600,fs,FB); B.push(fs*1.5,(out,yy)=>out.push(Tx(f,String(c.eyebrow||'').toUpperCase(),C.azu,tx,yy+fs*0.75,(0.35+LS)*fs,null,trans,{al}))); }
    { const lines=String(c.title||'').split('\n'); let fs=9*u*sT*k; const mw=Math.max(1,...lines.map(l=>meas(font(800,fs,FT),l,LS*fs))); if(mw>rw) fs*=rw/mw; const f=font(800,fs,FT); B.gap(1.5*u);
      lines.forEach(l=>B.push(fs*1.05,(out,yy)=>out.push(Tx(f,l,C.txt,tx,yy+fs*0.525,LS*fs,C.azu,trans,{al,big:true})))); B.gap(1.5*u); }
    { const fs=3*u*sT*k, f=font(500,fs,FB), fe=D.fecha||new Date().toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'}); B.push(fs*1.5,(out,yy)=>out.push(Tx(f,fe,C.mut,tx,yy+fs*0.75,0,null,trans,{al}))); } };
  const pLegend=(B,k)=>{ const fs=2.6*u*k, f=font(600,fs,FB), it=[['tw','Twitch'],['yt','YouTube'],['kk','Kick']], d=1.6*u*k, g=1*u*k, gap=4*u*k, ws=it.map(([,n])=>d+g+meas(f,n)), tot=ws.reduce((a,b)=>a+b,0)+gap*2; B.gap(2*u);
    B.push(fs*1.4,(out,yy)=>{ let x=ax(tot); it.forEach(([p,n],i)=>{ out.push({dot:pl(p),x:x+d/2,y:yy+fs*0.7,r:d/2}); out.push(Tx(f,n,C.mut,x+d+g,yy+fs*0.7,0,null,trans)); x+=ws[i]+gap; }); }); };
  const pTop=(B,row,t1,k,chatHead)=>{ if(chatHead) head(B,chatHead,k); const n=nom({n:t1.n,p:t1.p,x:t1.c?t1.c+' mensajes':''},true,k,rw*0.85), sfs=2.4*u*k, sf=font(600,sfs,FB), lab=String(row.title||crLab('top')).toUpperCase(),
      bw=Math.max(n.w,meas(sf,lab,0.25*sfs))+8*u*k, bh=3.2*u*k+sfs*1.3+n.h;
    B.push(bh+4*u,(out,yy)=>{ const bx=ax(bw); out.push({box:true,x:bx,y:yy,w:bw,h:bh,r:2*u}); out.push(Tx(sf,lab,C.azu,bx+bw/2,yy+1.6*u*k+sfs*0.65,0.25*sfs,null,trans,{al:'center'})); n.draw(bx+bw/2-n.w/2,yy+1.6*u*k+sfs*1.3+n.h/2,out); }); };
  const pEnd=(B,k,full)=>{ const lines=String(c.endTitle||'').split('\n'); let fs=7*u*k; const mw=Math.max(1,...lines.map(l=>meas(font(800,fs,FT),l))); if(mw>rw) fs*=rw/mw;
    const f=font(800,fs,FT), ps=3.4*u*k, pf=font(600,ps,FB), blockH=lines.length*fs*1.05+2*u+ps*1.2;
    const fn=(out,q)=>{ lines.forEach(l=>{ out.push(Tx(f,l,C.txt,tx,q+fs*0.525,0,C.azu,trans,{al,big:true})); q+=fs*1.05; }); q+=2*u; out.push(Tx(pf,c.endSub||'',C.mut,tx,q+ps*0.6,0,null,trans,{al})); };
    if(full) B.push(H,(out,yy)=>fn(out,yy+H/2-blockH/2)); else B.push(blockH,fn); };
  // secciones en tu orden
  const rows=crRows(c).filter(r=>r.on!==false&&CR_ALL.some(([k])=>k===r.key)), chat=(D.chat||[]).slice().sort((a,b)=>(b.c||0)-(a.c||0)), topOn=rows.some(r=>r.key==='top')&&chat.length>0;
  const anyData=rows.some(r=>r.key==='chat'||r.key==='top'?chat.length>0:CR_SECS.some(([k])=>k===r.key)&&(D[r.key]||[]).length>0);
  const pieces=[], add=(row,build,gap)=>{ const B=mk(); build(B); if(B.ops.length) pieces.push({row,mode:row.mode==='show'?'show':'roll',ops:B.ops,h:B.y,gap}); };
  rows.forEach((row,ri)=>{ const k=Math.max(0.3,(+row.size||100)/100), show=row.mode==='show', next=rows[ri+1], prev=rows[ri-1], per=Math.max(1,Math.round(+row.per||8));
    const paged=(items,fn)=>{ if(!show){ add(row,B=>fn(B,items),9*u*gp); return; } for(let i=0;i<items.length;i+=per){ const it=items.slice(i,i+per); add(row,B=>fn(B,it),0); } };
    if(row.key==='title') add(row,B=>pTitle(B,k),!show&&next&&next.key==='legend'&&next.mode!=='show'?0:10*u*gp);
    else if(row.key==='legend') add(row,B=>pLegend(B,k),10*u*gp);
    else if(row.key==='cierre'){ if(!anyData) add(Object.assign({},row,{key:'gracias'}),B=>head(B,'Gracias a todos los que estuvieron hoy',k),9*u*gp); add(row,B=>pEnd(B,k,!show),0); }
    else if(row.key==='top'){ if(!chat.length) return; const merge=!show&&next&&next.key==='chat'&&next.mode!=='show'; add(row,B=>pTop(B,row,chat[0],k,merge?(next.title||crLab('chat')):null),merge?0:9*u*gp); }
    else if(row.key==='chat'){ const rest=topOn?chat.slice(1):chat; if(!rest.length) return; const merged=!show&&prev&&prev.key==='top'&&prev.mode!=='show', items=rest.map(o=>({o:{n:o.n,p:o.p},big:false}));
      if(merged) add(row,B=>rowsOf(B,items,false,k),9*u*gp); else paged(items,(B,it)=>{ head(B,row.title||crLab('chat'),k); rowsOf(B,it,false,k); }); }
    else { const a=D[row.key]||[]; if(!a.length) return; const col=a.some(o=>o.x); paged(a.map(o=>({o,big:true})),(B,it)=>{ head(B,row.title||crLab(row.key),k); rowsOf(B,it,col,k); }); } });
  if(!anyData&&!rows.some(r=>r.key==='cierre')){ const B=mk(); head(B,'Gracias a todos los que estuvieron hoy',1); pieces.push({row:crRowDef('gracias'),mode:'roll',ops:B.ops,h:B.y,gap:9*u*gp}); }
  return {pieces,u,C,rw}; }
// línea de tiempo: rollos (velocidad por sección, se lee la de la sección que pasa por el centro) y páginas que aparecen
const CR_CACHE={}, CR_DID=(typeof WeakMap!=='undefined')?new WeakMap():null; let CR_DN=0;
const CR_KEYS=['secs','legend','chatTop','size','gap','fT','fB','fTheme','eyebrow','title','endTitle','endSub','who','colorMode','tema','cMor','cAzu','cTxt','cMut','bgMode','sTitle','sHead','sNames','ls','lh','cols','align','vel','hStyle'];
function crRunPrep(s,H){ s.oEnd=s.final?s.total:s.total+H; const spAt=o=>{ const f=o-H/2, S=s.secs; for(const x of S) if(f<x.b) return x.sp; return S[S.length-1].sp; };
  const bp=[0]; s.secs.slice(0,-1).forEach(x=>{ const o=x.b+H/2; if(o>bp[bp.length-1]&&o<s.oEnd) bp.push(o); }); bp.push(s.oEnd);
  s.segs=[]; let tt=0; for(let i=0;i<bp.length-1;i++){ const o0=bp[i], o1=bp[i+1]; if(o1<=o0) continue; const sp=spAt((o0+o1)/2); s.segs.push({o0,o1,t0:tt,sp}); tt+=(o1-o0)/sp; } s.dur=tt; }
const crTimeAt=(s,o)=>{ for(const g of s.segs) if(o<=g.o1) return g.t0+Math.max(0,o-g.o0)/g.sp; return s.dur; };
const crOffAt=(s,t)=>{ for(const g of s.segs){ const d=(g.o1-g.o0)/g.sp; if(t<=g.t0+d) return g.o0+Math.max(0,t-g.t0)*g.sp; } return s.oEnd; };
function crPlan(c,W,H){ const D=crData(c); let did=0; if(CR_DID&&D&&typeof D==='object'){ did=CR_DID.get(D); if(!did){ did=++CR_DN; CR_DID.set(D,did); } }
  const key=JSON.stringify([W,H,did,CR_KEYS.map(k=>c[k])]); if(CR_CACHE[key]) return CR_CACHE[key];
  const B=crBuild(crMeasureCtx(),W,H,c), gv=Math.max(0.2,+c.vel||1), base=H*0.075*gv, segs=[]; let run=null;
  const sec=(v,d)=>v===undefined||v===''||!isFinite(+v)?d:+v;
  B.pieces.forEach(p=>{ if(p.mode==='roll'){ if(!run){ run={type:'roll',ops:[],secs:[],total:0}; segs.push(run); } const a=run.total; p.ops.forEach(o=>run.ops.push({y:a+o.y,h:o.h,fn:o.fn})); run.total+=p.h+p.gap;
      const v=+p.row.vel||0; run.secs.push({a,b:run.total,sp:v>0?v*H/1080*gv:base}); return; }
    run=null; const r=p.row; let chars=0; const tmp=[]; p.ops.forEach(o=>o.fn(tmp,o.y)); tmp.forEach(o=>{ if(typeof o.s==='string') chars+=o.s.length; });
    segs.push({type:'show',ops:p.ops,h:p.h,chars,tin:Math.max(0.05,sec(r.tin,0.8))/gv,hold:Math.max(0.2,+r.hold>0?+r.hold:4)/gv,tout:Math.max(0.05,sec(r.tout,0.8))/gv,pos:crPos(r.pos),tr:crTrans(r.tr,c)}); });
  let t=0.6; segs.forEach((s,i)=>{ const next=segs[i+1]; s.final=!next; s.t0=t;
    if(s.type==='roll'){ crRunPrep(s,H); t=s.final?s.t0+s.dur:s.t0+crTimeAt(s,Math.min(s.oEnd,s.total+H*0.88)); }
    else t=s.final?s.t0+s.tin:next.type==='roll'?s.t0+s.tin+s.hold:s.t0+s.tin+s.hold+s.tout+0.15; });
  const P={segs,end:t,u:B.u,C:B.C}; const ks=Object.keys(CR_CACHE); if(ks.length>6) delete CR_CACHE[ks[0]]; return CR_CACHE[key]=P; }
function crTimes(c,W,H){ let P; try{ P=crPlan(c,W,H); }catch(e){ return {roll:20,D:30}; } const fl=Math.max(0.3,+c.fadeLen||1.6); return {roll:P.end, D:P.end+(c.reveal?5+fl:(+c.hold||4))}; }
let CR_MCTX=null; const crMeasureCtx=()=>CR_MCTX||(CR_MCTX=new OffscreenCanvas(8,8).getContext('2d'));
// partículas del tema que flotan detrás del texto (periódicas: nunca se acaban)
function crParts(ctx,W,H,t,T,u,amt,F){ const lit=cs=>{ const L=(cs||[]).filter(x=>lum(x)>0.22); return L.length?L:[T.flash||'#FFFFFF']; }; const sp=(T.particles||[]).filter(p=>p.type!=='palm').map(p=>({shape:p.shape&&p.motion!=='self'&&p.shape!=='plusone'?p.shape:({sparkle:'spark',fairy:'dot',note:'star5',palm:'spark'})[p.type]||'spark',
    mo:p.motion==='fall'?1:-1,colors:lit(p.colors),size:Math.min(1.4,p.size||1)*(p.life===Infinity?0.6:1)})); if(!sp.length) return;
  const n=Math.round(26*amt), m=6*u;
  for(let i=0;i<n;i++){ const s=sp[i%sp.length], speed=H*(0.035+0.05*hr(i,702)), per=(H+2*m)/speed, ph=((t/per+hr(i,703))%1+1)%1, col=s.colors[Math.floor(hr(i,704)*s.colors.length)];
    const x=W*hr(i,701)+Math.sin(t*0.7+i*1.3)*W*0.015, y=s.mo>0?-m+ph*(H+2*m):H+m-ph*(H+2*m), sc=u*0.2*(0.7+0.6*hr(i,705))*s.size, edge=Math.min(1,ph*6,(1-ph)*6);
    ctx.save(); ctx.globalAlpha*=0.55*edge; ctx.translate(x,y); ctx.rotate(hr(i,706)*6+t*0.4*(hr(i,707)-0.5));
    try{ (SHAPES[s.shape]||SHAPES.spark)(ctx,sc,col,{G:{t,F,k:sc,x:0,y:0,cardW:1,cardH:1,op:1},u:j=>hr(i,j+710),age:t,life:Infinity,i,sp:{colors:s.colors}}); }catch(e){}
    ctx.restore(); } }
// dibuja la lista de primitivas (texto, puntitos, líneas, cajas, imagen). budget = letras visibles (transición «letra a letra»)
function crPrims(ctx,out,C,u,mode,t,c,budget){ ctx.textBaseline='middle'; let left=budget===undefined?Infinity:budget;
  out.forEach(o=>{ if(left<=0) return;
    if(o.dot){ ctx.save(); ctx.shadowColor=o.dot; ctx.shadowBlur=u; if(mode==='trans'){ ctx.beginPath(); ctx.arc(o.x,o.y,o.r+0.2*u,0,TAU); ctx.fillStyle='#07040f'; ctx.fill(); } ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,TAU); ctx.fillStyle=o.dot; ctx.fill(); ctx.restore(); return; }
    if(o.line){ const g=ctx.createLinearGradient(o.x-o.w/2,0,o.x+o.w/2,0); if(C.T){ const oc=(C.T.outline||[C.azu]).filter(x=>lum(x)>0.15); const L=oc.length?oc:[C.azu]; g.addColorStop(0,rgba(L[0],0)); L.forEach((col,i)=>g.addColorStop(0.2+0.6*i/Math.max(1,L.length-1),col)); g.addColorStop(1,rgba(L[L.length-1],0)); }
      else { g.addColorStop(0,rgba(C.mor,0)); g.addColorStop(0.25,C.mor); g.addColorStop(0.5,C.azu); g.addColorStop(0.75,C.mor); g.addColorStop(1,rgba(C.mor,0)); }
      ctx.save(); if(o.neon){ ctx.shadowColor=C.azu; ctx.shadowBlur=1.6*u; } rr(ctx,o.x-o.w/2,o.y-o.h/2,o.w,o.h,o.h/2); ctx.fillStyle=g; ctx.fill(); ctx.restore(); return; }
    if(o.deco){ ctx.save(); if(o.deco==='pill'){ rr(ctx,o.x,o.y,o.w,o.h,o.h/2); ctx.fillStyle=mode==='trans'?'rgba(7,4,15,.6)':rgba(C.mor,0.32); ctx.fill(); ctx.lineWidth=Math.max(2,0.22*u); ctx.strokeStyle=rgba(C.azu,0.85); ctx.shadowColor=C.azu; ctx.shadowBlur=u; ctx.stroke(); }
      else { const L=Math.min(o.h*0.45,3*u); ctx.fillStyle=mode==='trans'?'rgba(7,4,15,.55)':rgba(C.mor,0.16); ctx.fillRect(o.x,o.y,o.w,o.h); ctx.strokeStyle=C.azu; ctx.lineWidth=Math.max(2,0.3*u); ctx.lineCap='square';
        [[o.x,o.y,1,1],[o.x+o.w,o.y,-1,1],[o.x,o.y+o.h,1,-1],[o.x+o.w,o.y+o.h,-1,-1]].forEach(([px,py,sx,sy])=>{ ctx.beginPath(); ctx.moveTo(px,py+sy*L); ctx.lineTo(px,py); ctx.lineTo(px+sx*L,py); ctx.stroke(); }); }
      ctx.restore(); return; }
    if(o.box){ rr(ctx,o.x,o.y,o.w,o.h,o.r); ctx.fillStyle=mode==='trans'?'rgba(7,4,15,.6)':rgba(C.mor,0.18); ctx.fill(); ctx.lineWidth=Math.max(2,0.2*u); ctx.strokeStyle=rgba(C.azu,0.6); ctx.stroke(); return; }
    if(o.who){ ctx.save(); const s=o.s, fr=c.whoFrame==='ring'||(c.whoFrame!=='none'&&C.T), oc=C.T&&C.T.outline?C.T.outline:[C.mor,C.azu], cy=o.y-s/2, R=s*0.56;
      const ring=()=>{ const g=ctx.createLinearGradient(o.x-R,cy-R,o.x+R,cy+R); oc.forEach((col,i)=>g.addColorStop(i/Math.max(1,oc.length-1),col)); ctx.save(); ctx.beginPath(); ctx.arc(o.x,cy,R,0,TAU); ctx.lineWidth=0.7*u; ctx.strokeStyle=g; ctx.shadowColor=C.azu; ctx.shadowBlur=2*u; ctx.stroke(); ctx.restore(); };
      if(fr&&o.who==='mascot'){ ctx.save(); ctx.beginPath(); ctx.arc(o.x,cy,R,0,TAU); ctx.fillStyle=rgba(C.mor,0.35); ctx.fill(); ctx.restore(); ring(); }
      if(o.who==='mascot') drawMascot(ctx,o.x,o.y,s,t,'peek'); else if(c._photo){ ctx.save(); ctx.beginPath(); ctx.arc(o.x,cy,s/2,0,TAU); ctx.clip(); const im=c._photo, r=Math.max(s/im.width,s/im.height); ctx.drawImage(im,o.x-im.width*r/2,cy-im.height*r/2,im.width*r,im.height*r); ctx.restore(); if(fr) ring(); }
      ctx.restore(); left-=1; return; }
    let s=o.s; if(left!==Infinity){ if(s.length>left) s=s.slice(0,left); left-=o.s.length; }
    ctx.font=o.f; if('letterSpacing' in ctx) ctx.letterSpacing=o.ls+'px'; const al=o.al||(o.center?'center':'left'); ctx.textAlign=al; const x=o.x+(o.ls?(al==='center'?o.ls/2:al==='right'?o.ls:0):0);
    if(o.olw){ ctx.save(); ctx.lineJoin='round'; ctx.lineWidth=(o.big?0.6:0.44)*u; ctx.strokeStyle='#07040f'; ctx.shadowColor='rgba(0,0,0,.85)'; ctx.shadowBlur=1.2*u; ctx.shadowOffsetY=0.5*u; ctx.strokeText(s,x,o.y); ctx.restore(); }
    if(o.glow){ ctx.save(); ctx.shadowColor=rgba(o.glow,o.strong?0.95:0.7); ctx.shadowBlur=(o.strong?3.2:o.big?3:2)*u; ctx.fillStyle=o.col; ctx.fillText(s,x,o.y); if(o.strong){ ctx.shadowBlur=1*u; ctx.fillText(s,x,o.y); } ctx.restore(); } else { ctx.fillStyle=o.col; ctx.fillText(s,x,o.y); }
    if('letterSpacing' in ctx) ctx.letterSpacing='0px'; }); }
function drawCreditBackground(ctx,W,H,t,c,C,u,mode='dark'){
  if(mode==='dark'){ ctx.fillStyle=C.bg; ctx.fillRect(0,0,W,H); [[0.15,0.10,0.6,0.5,rgba(C.gl[0],0.45)],[0.9,0.95,0.5,0.45,rgba(C.gl[1],0.35)]].forEach(([px,py,rx,ry,col])=>{ const R=Math.max(W*rx,H*ry), g=ctx.createRadialGradient(W*px,H*py,0,W*px,H*py,R); g.addColorStop(0,col); g.addColorStop(0.7,rgba(C.gl[1],0)); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }); }
  else if(mode==='theme'&&typeof sceneBg==='function'){ sceneBg(ctx,W,H,Object.assign({},c,{bgMode:'theme'}),(t%12+12)%12,12,true); }
  if(C.T&&(c.parts===undefined?1:+c.parts/100)>0) crParts(ctx,W,H,t,C.T,u,c.parts===undefined?1:+c.parts/100,`"${C.fT}", sans-serif`);
}
function drawCreditos(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha);
  const L=crPlan(c,W,H), C=L.C, u=L.u, fl=Math.max(0.3,+c.fadeLen||1.6), fade=c.reveal?1-clamp((t-L.end-5)/fl):1; if(fade<=0) return;
  const mode=c.bgMode||'dark';
  ctx.save(); ctx.globalAlpha=fade;
  drawCreditBackground(ctx,W,H,t,c,C,u,mode);
  ctx.restore();
  L.segs.forEach(s=>{ const p=t-s.t0; if(p<0) return;
    if(s.type==='roll'){ if(!s.final&&p>=s.dur) return; const y0=H-crOffAt(s,p), out=[]; s.ops.forEach(op=>{ const yy=y0+op.y; if(yy>H+20||yy+op.h<-20) return; op.fn(out,yy); });
      ctx.save(); ctx.globalAlpha=fade; crPrims(ctx,out,C,u,mode,t,c); ctx.restore(); return; }
    if(!s.final&&p>s.tin+s.hold+s.tout) return;
    const kin=easeIO(clamp(p/s.tin)), ko=s.final?0:clamp((p-s.tin-s.hold)/s.tout), sf=Math.min(1,H*0.84/Math.max(1,s.h)), hh=s.h*sf, top=s.pos==='t'?H*0.16:s.pos==='b'?H*0.84-hh:H/2-hh/2;
    let a=kin*(1-ko), z=1, dy=0, blur=0, budget; const tr=s.tr;
    if(tr==='zoom'){ z=(0.86+0.14*easeOutBack(clamp(p/s.tin)))*(1+0.06*ko); } else if(tr==='slide'){ dy=(1-kin)*6*u-ko*6*u; } else if(tr==='blur'){ blur=(1-kin+ko)*1.6*u; }
    else if(tr==='type'){ a=clamp(p/0.12)*(1-ko); budget=Math.floor(clamp(p/s.tin)*s.chars)+(p>=s.tin?1e9:0); }
    if(a<=0.001) return; const out=[]; s.ops.forEach(op=>op.fn(out,op.y));
    ctx.save(); ctx.globalAlpha=fade*a; if(blur>0.3&&'filter' in ctx) ctx.filter=`blur(${blur.toFixed(1)}px)`;
    ctx.translate(W/2,top+hh/2+dy); ctx.scale(sf*z,sf*z); ctx.translate(-W/2,-s.h/2); crPrims(ctx,out,C,u,mode,t,c,budget); ctx.restore(); });
  if(mode==='dark'||mode==='theme'){ ctx.save(); ctx.globalAlpha=fade; const fh=H*0.14, base=mode==='dark'?C.bg:'#07060c';
    let g=ctx.createLinearGradient(0,0,0,fh); g.addColorStop(0,base); g.addColorStop(1,rgba(base,0)); ctx.fillStyle=g; ctx.fillRect(0,0,W,fh);
    g=ctx.createLinearGradient(0,H-fh,0,H); g.addColorStop(0,rgba(base,0)); g.addColorStop(1,base); ctx.fillStyle=g; ctx.fillRect(0,H-fh,W,fh); ctx.restore(); } }
const CR_FONTS = [...S2_FONTS];
const CR_LINUX = typeof window!=='undefined' && window.NL_OS==='Linux';
const CR_DIR = CR_LINUX ? '~/ChokyStream/creditos' : 'D:\\ChokyStream\\creditos';
ELEMENTS.creditos = { label:'Créditos', tab:'stream', live:true, autoplay:true, full:true, opaque:c=>c.bgMode!=='trans',
  hint:'Tus créditos de fin de directo con los datos que va guardando tu acción «Créditos - Registrar» de Streamer.bot. Cada sección puede rodar (como siempre) o aparecer y desaparecer (estilo película), y con un tema elegido se viste entero con él.',
  obsHint:`Guarda el .html en ${CR_DIR} (junto a creditos-data.js). En OBS: fuente de Navegador → Archivo local → este .html, y marca «Actualizar el navegador cuando la escena se active». Empieza solo al cargar.`,
  defaults:{eyebrow:'Créditos del directo', title:'GRACIAS,\nMANADA', endTitle:'¡NOS VEMOS\nEN EL PRÓXIMO!', endSub:'@iChokyTV · Twitch · YouTube · Kick',
    secs:CR_ALL.map(([k])=>crRowDef(k)), chatTop:true, legend:true, who:'none', whoFrame:'auto', bgMode:'dark', colorMode:'auto', cMor:'#6B3FA0', cAzu:'#7B5EF8', cTxt:'#f3f0ff', cMut:'#b9b0d6',
    fT:'Orbitron', fB:'Rajdhani', fTheme:true, hStyle:'auto', parts:100, size:100, sTitle:100, sHead:100, sNames:100, gap:100, ls:0, lh:100, cols:'auto', align:'center',
    vel:1, reveal:true, fadeLen:1.6, hold:4, dataPath:CR_DIR+(CR_LINUX?'/':'\\')+'creditos-data.js', tema:'none', pos:'c'},
  upgrade(c){ c.secs=crRows(c); },
  fields:[{k:'_t',t:'h',label:'Textos'},{k:'eyebrow',t:'text',label:'Texto pequeño de arriba'},{k:'title',t:'area',label:'Título (una línea por renglón)'},{k:'endTitle',t:'area',label:'Cierre (una línea por renglón)'},{k:'endSub',t:'text',label:'Debajo del cierre'},
    {k:'secs',t:'rows',label:'Secciones en este orden (↑ ↓ para moverlas; desmarca las que no quieras). Modo «Rodar» = de abajo arriba; «Aparecer y desaparecer» = estilo película, con su transición y tiempos (las listas largas salen en páginas). Título, Leyenda y Cierre usan los textos de arriba.',max:14,
      cols:[{k:'on',label:'Sí',t:'check'},{k:'key',label:'Sección',t:'select',opts:CR_ALL},{k:'title',label:'Título'},{k:'mode',label:'Modo',t:'select',opts:[['roll','Rodar'],['show','Aparecer y desaparecer']]},
        {k:'vel',label:'Rodar: px/s (0 = normal)',t:'number'},{k:'tr',label:'Transición',t:'select',opts:CR_TR},{k:'tin',label:'Entrada (s)',t:'number'},{k:'hold',label:'Quieto (s)',t:'number'},{k:'tout',label:'Salida (s)',t:'number'},
        {k:'per',label:'Nombres por página',t:'number'},{k:'pos',label:'Dónde aparece',t:'select',opts:[['c','Centro'],['t','Arriba'],['b','Abajo']]},{k:'size',label:'Tamaño %',t:'number'}]},
    {k:'who',t:'select',label:'Imagen arriba',opts:[['none','Ninguna (como siempre)'],['mascot','Mi mascota'],['photo','Mi foto']]},
    {k:'whoFrame',t:'select',label:'Marco de la imagen',opts:[['auto','El del tema (sin tema: ninguno)'],['ring','Aro de color'],['none','Ninguno']],show:c=>c.who&&c.who!=='none'},
    {k:'_r',t:'h',label:'Ritmo y texto'},{k:'vel',t:'range',label:'Velocidad general (también acorta los tiempos de «Aparecer»)',min:0.3,max:3,step:0.1,unit:'×'},{k:'gap',t:'range',label:'Espacio entre secciones',min:40,max:250,step:10,unit:' %'},
    {k:'sTitle',t:'range',label:'Tamaño del título',min:50,max:200,step:5,unit:' %'},{k:'sHead',t:'range',label:'Tamaño de los títulos de sección',min:50,max:200,step:5,unit:' %'},{k:'sNames',t:'range',label:'Tamaño de los nombres',min:50,max:200,step:5,unit:' %'},
    {k:'ls',t:'range',label:'Espacio entre letras',min:0,max:40,step:1,unit:' %'},{k:'lh',t:'range',label:'Altura de línea',min:70,max:200,step:5,unit:' %'},
    {k:'cols',t:'select',label:'Columnas de nombres',opts:[['auto','Automático (como siempre)'],['1','1 columna'],['2','2 columnas'],['3','3 columnas']]},
    {k:'align',t:'select',label:'Alineación',opts:[['center','Centrado'],['left','A la izquierda'],['right','A la derecha']]},
    {k:'reveal',t:'check',label:'Al terminar, esperar 5 s y desvanecerse (deja ver la escena)'},{k:'fadeLen',t:'range',label:'Duración del desvanecido final',min:0.5,max:10,step:0.1,unit:' s',show:c=>c.reveal},
    {k:'hold',t:'range',label:'Sin desvanecer: segundos quieto al final (videos)',min:0,max:30,step:1,unit:' s',show:c=>!c.reveal},
    {k:'_a',t:'h',label:'Aspecto'},{k:'bgMode',t:'select',label:'Fondo',opts:[['dark','Oscuro con luces (como siempre; con tema, sus colores)'],['trans','Transparente con contorno (encima de tu escena)'],['theme','Animado del tema']]},
    {k:'colorMode',t:'select',label:'Colores',rerender:true,opts:[['auto','Los del tema (con «Ninguno», los míos)'],['mine','Siempre los míos']]},
    {k:'cMor',t:'color',label:'Color 1 (morado, sin tema)'},{k:'cAzu',t:'color',label:'Color 2 (títulos, sin tema)'},{k:'cTxt',t:'color',label:'Color de los nombres (sin tema)'},{k:'cMut',t:'color',label:'Color secundario (sin tema)'},
    {k:'hStyle',t:'select',label:'Títulos de sección',opts:[['auto','Los del tema (sin tema: línea, como siempre)'],['line','Línea debajo'],['pill','Píldora'],['neon','Neón'],['box','Caja con esquinas']]},
    {k:'fT',t:'select',label:'Fuente de los títulos',opts:CR_FONTS},{k:'fTheme',t:'check',label:'Con tema, usar su fuente en los títulos (si tiene)'},{k:'fB',t:'select',label:'Fuente de los nombres',opts:CR_FONTS},
    {k:'parts',t:'range',label:'Partículas del tema de fondo',min:0,max:200,step:10,unit:' %'},{k:'size',t:'range',label:'Tamaño general',min:50,max:200,step:5,unit:' %'},
    {k:'_d',t:'h',label:'Datos'},{k:'dataPath',t:'text',label:'Archivo de datos (lo escribe «Créditos - Registrar»)'}],
  sounds:[['in','Empieza','in','whoosh'],['end','Llega el cierre','bell','chime']],
  // en OBS el rollo dura lo que mida en esa pantalla (no se corta nunca); en la app / videos, según el formato (16:9 o 9:16)
  dur(c){ if(c._live&&typeof inObs==='function'&&inObs()) return Infinity; const [W,H]=c.aspect==='9:16'?[1080,1920]:[1920,1080]; return crTimes(c,W,H).D; },
  cues(c){ const [W,H]=c.aspect==='9:16'?[1080,1920]:[1920,1080], tm=crTimes(c,W,H);
    /* v4.5 (QA): «Empieza» suena cuando entra el primer texto (antes a 0,3 s, con la pantalla aún vacía) */
    let tin=0.3; try{ const P=crPlan(c,W,H), s0=P.segs[0]; if(s0) tin=s0.type==='roll'&&s0.ops.length?s0.t0+crTimeAt(s0,Math.min(...s0.ops.map(o=>o.y))+H*0.04)-0.1:s0.t0; }catch(e){}
    return [['in',clamp(tin,0.02,Math.max(0.3,tm.roll-1))],['end',Math.max(0.5,tm.roll-0.4)]]; },
  usesPhoto:c=>c.who==='photo', noLayout:['card','posV','posH','offX','offY','font'],
  draw(ctx,W,H,t,c,alpha){ drawCreditos(ctx,W,H,t,c,alpha); }, still:c=>3, idle:()=>[0,0], name:c=>'Creditos',
  obsHead(c){ const p=String(c.dataPath||'').trim();
    // OBS carga el archivo contiguo cuando la ruta usa ~, que no es una ruta de archivo absoluta.
    const u=p&&!(CR_LINUX&&p.startsWith('~/'))?'file:///'+p.replace(/\\/g,'/').replace(/^\/+/,'').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/,'$1:'):'';
    return '<script src="creditos-data.js"><\/script>'+(u?'<script src="'+u+'"><\/script>':''); } };

// ======================= SALUDO =======================
// Como tu «Ciri - Saludos»: el primer «hola» de cada persona en el directo sale en pantalla (cae desde arriba, mano que saluda, chispas).
// Origen: tu acción «Ciri - Saludos» (recomendado) o detectarlo aquí con los mensajes del chat (mismas palabras, bots fuera, 1 vez por directo).
const SAL_WORDS = ['hola','holaa','holaaa','holi','holis','ola','olaa','buenas','wenas','weenas','buenos dias','buenas tardes','buenas noches','saludos','saludo','que tal','q tal','que onda','q onda','klk','que lo que',
  'como estas','como estan','como andas','como va','hey','hello','hi','hii','hallo','bienvenido','llegue','presente','ey','epa','eyy','buenass','good morning','good evening'];
const SAL_BOTS = 'streamelements, nightbot, streamlabs, moobot, fossabot, botrix, botrixoficial, kickbot, sery_bot, wizebot, soundalerts';
function salIsGreeting(msg){ let n=String(msg||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''), o=' ', last=' ', rep=0;
  for(const ch0 of n){ const ch=/\p{L}/u.test(ch0)?ch0:' '; if(ch===last){ rep++; if(rep>=2) continue; } else rep=0; if(ch===' '&&last===' ') continue; o+=ch; last=ch; }
  const t=o.trimEnd()+' '; return SAL_WORDS.some(w=>t.includes(' '+w+' ')); }
// v4.3.1: en el .html de OBS salen hasta 3 saludos a la vez, uno debajo de otro (como tu overlay viejo). El resto espera su turno.
const SAL_RT = {q:[], act:[], started:false, seen:(typeof WeakSet!=='undefined'?new WeakSet():{has:()=>false,add(){}})};
const salMax = c=>Math.max(1,Math.min(3,Math.round(+c.maxOn||3)));
const salDur = c=>Math.max(3,+c.dur||6.5);
const salStack = c=>typeof OBS!=='undefined'&&salMax(c)>1;
// v4.3.2: temas completos. «Los del tema» (por defecto) = con un tema elegido (o el de «Temas dinámicos») manda el tema; con «Ninguno», tu Saludo de siempre.
const salThemed = c=>c.colorMode!=='mine'&&c.tema&&c.tema!=='none'&&!!THEMES[c.tema];
const SAL_TMOT = {vice:'slide',ocarina:'rise',consola:'glitch',bloques:'drop',terror:'glitch',espartano:'slide',raiders:'slide',arcade:'glitch',manada:'pop',hito:'pop',navidad:'drop',anonuevo:'pop',reyes:'pop',
  sanvalentin:'rise',mujer:'pop',patricio:'pop',carnaval:'pop',pascua:'pop',nino:'rise',madre:'rise',padre:'slide',canada:'drop',gamer:'glitch',patrias:'pop',halloween:'rise',muertos:'drop'};
const salMotion = c=>c.motion&&c.motion!=='auto'?c.motion:(c.tema&&c.tema!=='none'?SAL_TMOT[c.tema]||'pop':'drop');
const salSparkCols = T=>{ const p=(T.particles||[]).find(x=>x.colors&&x.colors.length); return p?p.colors:[T.flash||'#FFE7A3']; };
ELEMENTS.saludo = { label:'Saludo', tab:'stream', live:true, chat:true,
  hint:'El primer «hola» de cada persona en el directo sale en pantalla. Usa tu acción «Ciri - Saludos» de Streamer.bot (o lo detecta solo con los mensajes del chat).',
  obsHint:'Una sola fuente de Navegador con este .html. Si tu overlay viejo (03_Alertas) también está en la escena, los saludos saldrán dos veces: usa uno de los dos.',
  sample:{kind:'saludo', user:'ElPibeRetro', platform:'tw', message:'¡holaaa Choky!'},
  defaults:{src:'ciri', maxOn:3, motion:'auto', parts:true, on_tw:true, on_yt:true, on_kick:true, bots:SAL_BOTS, cooldown:2, showMsg:true, line2:'¡ha llegado a saludar a la manada!', prefix:'dice:', icon:'mascot',
    user:'ElPibeRetro', platform:'tw', message:'¡holaaa Choky!', dur:6.5, colorMode:'auto', c1:'#6B3FA0', c2:'#7B5EF8', font:'Orbitron', pos:'tl', offY:90, scale:1.5},
  fields:[{k:'src',t:'select',label:'De dónde salen',opts:[['ciri','Mi acción «Ciri - Saludos» de Streamer.bot'],['detect','Detectarlo aquí con el chat (sin acción)'],['both','Las dos (sin repetir a nadie)']]},
    {k:'on_tw',t:'check',label:'Twitch'},{k:'on_yt',t:'check',label:'YouTube'},{k:'on_kick',t:'check',label:'Kick'},
    {k:'bots',t:'area',label:'Ignorar (bots y cuentas, separadas por comas)'},{k:'cooldown',t:'range',label:'Espera mínima entre saludos',min:0,max:30,step:1,unit:' s'},{k:'maxOn',t:'range',label:'Máximo a la vez',min:1,max:3,step:1},
    {k:'showMsg',t:'check',label:'Enseñar lo que escribió'},{k:'prefix',t:'text',label:'Antes del mensaje'},{k:'line2',t:'text',label:'Si no se enseña el mensaje'},
    {k:'icon',t:'select',label:'Icono',opts:[['hand','Mano que saluda'],['mascot','Mi mascota'],['none','Ninguno']]},
    {k:'colorMode',t:'select',label:'Colores',rerender:true,opts:[['auto','Los del tema (con «Ninguno», los míos)'],['mine','Siempre los míos (el tema solo pone efectos)']]},{k:'c1',t:'color',label:'Color 1 (sin tema)'},{k:'c2',t:'color',label:'Color 2 (sin tema)'},
    {k:'motion',t:'select',label:'Entrada y salida',opts:[['auto','La del tema (sin tema: cae, como siempre)'],['drop','Cae desde arriba'],['rise','Sube desde abajo'],['pop','Aparece con rebote'],['slide','Se desliza de lado'],['glitch','Glitch']]},
    {k:'parts',t:'check',label:'Partículas y brillo del tema'},
    {k:'user',t:'text',label:'Nombre (vista previa y videos)'},{k:'platform',t:'select',label:'Plataforma (vista previa)',opts:[['tw','Twitch'],['yt','YouTube'],['kick','Kick']]},{k:'message',t:'text',label:'Mensaje (vista previa)'},
    {k:'dur',t:'range',label:'Tiempo en pantalla',min:3,max:15,step:0.5,unit:' s'}],
  sounds:[['in','Cae','in','whoosh'],['hit','Aterriza','click','pop']],
  dur:c=>salStack(c)?Infinity:salDur(c), cues:()=>[['in',0.02],['hit',0.55]], idle:()=>[0,0],
  // filtro de cada mensaje: solo una vez por persona y directo, plataforma activa, sin bots, sin comandos, con espera mínima
  onLive(c,ev,L){ if(ev.kind!=='saludo'&&ev.kind!=='chat') return; ev._sal=false;
    const src=c.src||'ciri'; if(ev.kind==='saludo'&&src==='detect') return; if(ev.kind==='chat'&&src==='ciri') return;
    const p=ev.platform==='kk'?'kick':ev.platform; if(c['on_'+p]===false) return;
    const u=String(ev.user||'').trim().toLowerCase(); if(!u) return; if(String(c.bots||'').toLowerCase().split(/[\s,;]+/).filter(Boolean).includes(u)) return;
    if(ev.kind==='chat'){ const m=String(ev.message||''); if(m.startsWith('!')||!salIsGreeting(m)) return; }
    const day=streamDay(); if(!L.sal||L.sal.day!==day) L.sal={day,seen:[],last:0};
    const key=p+':'+u; if(L.sal.seen.includes(key)) return; const now=streamNow(); if(now-(L.sal.last||0)<(+c.cooldown||0)*1000*0.999&&L.sal.last) { L.sal.skip=(L.sal.skip||0)+1; return; }
    L.sal.seen.push(key); if(L.sal.seen.length>3000) L.sal.seen.splice(0,1000); L.sal.last=now; ev._sal=true; if(salStack(c)){ ev._salQ=true; SAL_RT.q.push(ev); } },
  trigger:(c,ev)=>{ if(ev._sal!==true) return false; if(!salStack(c)) return true; if(SAL_RT.started) return false; SAL_RT.started=true; return true; }, bboxT:c=>[1.0,1.6,2.4,Math.max(1.1,elDur(c)-0.6)],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const max=salMax(c), ev0=c._ev||{user:c.user,platform:c.platform,message:c.message};
    if(max<2) return this.one(ctx,W,H,t,c,alpha,ev0,0);
    /* v4.5.1: al medir «nada se corta» se dibujan TODOS los huecos de la pila (antes solo uno) */
    if(c._bbm){ for(let i=0;i<max;i++) this.one(ctx,W,H,t,c,alpha,ev0,i); return; }
    if(salStack(c)){ const R=SAL_RT, now=streamNow(), D=salDur(c); R.started=true;
      if(c._ev&&!c._ev._salQ&&!R.seen.has(c._ev)){ R.seen.add(c._ev); R.q.push(c._ev); }    // #test
      R.act=R.act.filter(a=>now-a.t0<D*1000); while(R.act.length<max&&R.q.length){ R.act.push({ev:R.q.shift(),t0:now,slot:R.act.length}); if((R.n=(R.n||0)+1)>1&&c._cue) c._cue(); }
      R.act.forEach((a,i)=>{ a.slot+=(i-a.slot)*0.18; if(Math.abs(i-a.slot)<0.01) a.slot=i; });
      ['back','front'].forEach(ph=>R.act.forEach(a=>this.one(ctx,W,H,(now-a.t0)/1000,c,alpha,a.ev,a.slot,ph))); return; }   // efectos de todos detrás, luego las píldoras
    if(c._live){ const L=[ev0,{user:'Mariana G',platform:'yt',message:'buenaaas'},{user:'kenzo_mx',platform:'kick',message:'holi'}].slice(0,max); ['back','front'].forEach(ph=>L.forEach((e,i)=>this.one(ctx,W,H,t-i*0.8,c,alpha,e,i,ph))); return; }
    this.one(ctx,W,H,t,c,alpha,ev0,0); },
  one(ctx,W,H,t,c,alpha,ev,slot,phase){ const D=salDur(c); if(t>=D||t<0) return;
    const u=unitOf(W,H)*(+c.scale||1)*(H>W?1.3:1), F=`"${c.font||'Orbitron'}", Inter, sans-serif`, FB=`"Rajdhani", Inter, sans-serif`, pl=S2_PLAT[ev.platform]||S2_PLAT.tw, P=palOf(c);
    const T=themeFor(c,alpha), TT=salThemed(c)?T:null;   // TT = el tema manda en todo (colores, borde, decoración); sin tema = tu Saludo de siempre
    const c1=TT?P.acc2:(c.c1||'#6B3FA0'), c2=TT?P.acc:(c.c2||'#7B5EF8');
    const name=shortName(ev.user||'Alguien',22), line=c.showMsg!==false&&ev.message?((c.prefix?c.prefix+' ':'')+String(ev.message).slice(0,60)):(c.line2||'');
    ctx.font=`900 ${30*u}px ${F}`; const nw=ctx.measureText(name).width; ctx.font=`900 ${12*u}px ${F}`; const tw=ctx.measureText(pl.n).width+14*u; ctx.font=`700 ${22*u}px ${FB}`; const lw=Math.min(560*u,ctx.measureText(line).width);
    const ic=c.icon==='none'?0:58*u, w=12*u+ic+(ic?14*u:12*u)+Math.max(Math.min(560*u,nw)+8*u+tw,lw)+26*u, h=78*u, {x,y:y0}=place(W,H,c,w,h,60), y=y0+(posV(c.pos)==='b'?-1:1)*(slot||0)*(h+14*u);
    const mo=salMotion(c), pin=clamp(t/0.9), drop=easeOutBack(pin), out=clamp((t-(D-0.45))/0.45), vert=H>W, fromR=x+w/2>W/2;
    let dx=0, dy=0, rot=0, op=clamp(pin/0.6), sc=1, skew=0;
    if(mo==='drop'){ dy=(1-drop)*-(y+h+60*u); rot=(1-easeIO(pin))*-0.052; }
    else if(mo==='rise'){ dy=(1-easeOutBack(clamp(t/0.8)))*160*u; op=clamp(t/0.4); }
    else if(mo==='pop'){ sc=Math.max(0.01,easeOutBack(clamp(t/0.55))); op=clamp(t/0.25); }
    else if(mo==='slide'){ dx=(1-easeOutBack(clamp(t/0.75)))*(fromR?W-x+40*u:-(x+w+40*u)); op=clamp(t/0.3); }
    else if(mo==='glitch'){ const g=1-clamp(t/0.55); dx=g>0?(hr(Math.floor(t*30),61)-0.5)*70*u*g:0; skew=g>0?(hr(Math.floor(t*30),62)-0.5)*0.5*g:0; op=g>0?(hr(Math.floor(t*24),63)>0.3*g?1:0.2):1; }
    if(out>0){ const e=easeIO(out);
      if(mo==='pop'){ sc*=1-0.6*e; op*=1-out; } else if(mo==='rise'){ dy-=40*u*e; op*=1-out; } else if(mo==='slide'){ dx+=(fromR?1:-1)*(fromR?W-x:x+w)*1.2*e; op*=1-out; }
      else if(mo==='glitch'){ dx+=(hr(Math.floor(t*30),64)-0.5)*60*u*out; op*=(1-out)*(hr(Math.floor(t*24),65)>0.4*out?1:0.2); }
      else if(vert){ dy=-40*u*e; op*=1-out; } else { dx=-(x+w)*1.2*e; op*=1-out; } }
    if(TT&&TT.shake&&t>0.55&&t<0.95){ const k2=1-(t-0.55)/0.4; dx+=(hr(Math.floor(t*40),66)-0.5)*TT.shake*u*k2; dy+=(hr(Math.floor(t*40),67)-0.5)*TT.shake*u*k2; }
    if(phase!=='front'&&T&&c.parts!==false&&op>0.02){ ctx.save(); ctx.globalAlpha=op*(1-out); themeBack(ctx,T,kitG(x+dx,y+dy,w,h,u,t,[0.6,null],c,1)); ctx.restore(); }
    if(phase==='back') return;
    ctx.save(); ctx.globalAlpha=op; ctx.translate(x+dx+w/2,y+dy+h/2); ctx.rotate(rot); if(skew) ctx.transform(1,0,skew,1,0,0); ctx.scale(sc,sc); ctx.translate(-w/2,-h/2);
    let tx=12*u+8*u; const icx=tx+ic/2;
    if(TT){ // píldora del tema: oscura al caer, el color del tema la barre al aterrizar (desde el icono), borde y decoración del tema
      const G=Object.assign(kitG(0,0,w,h,u,t,[0.6,null],c,1),{bcx:ic?icx:w*0.15}), tp=easeIO(clamp((t-0.55)/(TT.sweep||0.7)));
      ctx.save(); ctx.shadowColor=rgba((TT.glow||[c2])[0],0.65); ctx.shadowBlur=40*u; rr(ctx,0,0,w,h,h/2); ctx.fillStyle=TT.card0||'#111'; ctx.fill(); ctx.restore();
      ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=34*u; ctx.shadowOffsetY=16*u; rr(ctx,0,0,w,h,h/2); ctx.fillStyle='rgba(0,0,0,0.001)'; ctx.fill(); ctx.restore();
      themeCard(ctx,TT,G,tp,0);
      ctx.save(); rr(ctx,0,0,w,h,h/2); ctx.clip(); ctx.fillStyle=pl.c; ctx.fillRect(0,0,8*u,h); ctx.restore();
      themeLayer(ctx,TT.deco||[],FX_DECO,TT,G,tp); themeOutline(ctx,TT,G,Math.max(0.35,tp)); }
    else {
      ctx.save(); ctx.shadowColor=rgba(c2,0.7); ctx.shadowBlur=40*u; ctx.shadowOffsetY=0; rr(ctx,0,0,w,h,h/2); const g=ctx.createLinearGradient(0,0,w,h*0.4); g.addColorStop(0,rgba(c1,0.96)); g.addColorStop(1,rgba(c2,0.96)); ctx.fillStyle=g; ctx.fill(); ctx.restore();
      ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=34*u; ctx.shadowOffsetY=16*u; rr(ctx,0,0,w,h,h/2); ctx.fillStyle='rgba(0,0,0,0.001)'; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx,0,0,w,h,h/2); ctx.clip(); ctx.fillStyle=pl.c; ctx.fillRect(0,0,8*u,h); ctx.lineWidth=6*u; ctx.strokeStyle='rgba(255,255,255,.2)'; rr(ctx,0,0,w,h,h/2); ctx.stroke(); ctx.restore(); }
    const ink=TT?TT.ink:'#FFFFFF', mute=TT?TT.mute:'#E9E2FF', spark=TT?salSparkCols(TT):['#FFE7A3'], sglow=TT?(TT.glow||['#FFC93C'])[0]:'#FFC93C';
    if(ic){ const cx2=icx, cy2=h/2; ctx.beginPath(); ctx.arc(cx2,cy2,ic/2,0,TAU); ctx.fillStyle=TT?(lum(TT.flash)>0.6?TT.flash:'#FFFFFF'):'#FFFFFF'; ctx.fill();
      if(TT){ ctx.save(); ctx.lineWidth=3*u; const og=ctx.createLinearGradient(cx2-ic/2,cy2-ic/2,cx2+ic/2,cy2+ic/2); (TT.outline||[TT.flash]).forEach((col,i,a)=>og.addColorStop(i/Math.max(1,a.length-1),col)); ctx.strokeStyle=og; ctx.stroke(); ctx.restore(); }
      if(c.icon==='mascot'){ ctx.save(); ctx.beginPath(); ctx.arc(cx2,cy2,ic/2,0,TAU); ctx.clip(); if(mascotParts) drawMascot(ctx,cx2,cy2+ic*0.62,ic*1.2,t,'peek'); else drawMascot(ctx,cx2,cy2+ic*0.55,ic*0.95,t,'peek');   /* v4.7: la perrita más cerca (se le ve la cara y la pata) */ ctx.restore(); }
      else { const wv=t>0.7&&t<3.7?Math.sin((t-0.7)/1*TAU)*[22,-12,18,-6][Math.floor(((t-0.7)%1)*4)]/22:0; ctx.save(); ctx.translate(cx2+ic*0.08,cy2+ic*0.12); ctx.rotate(wv*0.38); ctx.font=`${ic*0.58}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('👋',-ic*0.08,-ic*0.12); ctx.restore(); }
      tx+=ic+14*u; }
    ctx.textAlign='left'; ctx.textBaseline='alphabetic'; const nf=fitText(ctx,name,560*u,30*u,900,F); ctx.font=`900 ${nf.size}px ${F}`; ctx.fillStyle=ink; ctx.shadowColor=TT?rgba(TT.card0||'#000000',0.7):'rgba(40,14,80,.6)'; ctx.shadowOffsetY=3*u; ctx.fillText(nf.txt,tx,h*0.5); ctx.shadowColor='transparent';
    const nW=ctx.measureText(nf.txt).width; ctx.font=`900 ${12*u}px ${F}`; rr(ctx,tx+nW+8*u,h*0.5-17*u,tw,18*u,6*u); ctx.fillStyle=TT?(TT.card0||'#12081f'):'#12081f'; ctx.fill();
    if(TT){ ctx.save(); ctx.lineWidth=1.2*u; ctx.strokeStyle=rgba(TT.flash,0.7); ctx.stroke(); ctx.restore(); } ctx.fillStyle=pl.c; ctx.fillText(pl.n,tx+nW+15*u,h*0.5-3.5*u);
    ctx.font=`700 ${22*u}px ${FB}`; ctx.fillStyle=mute; ctx.fillText(fitText(ctx,line,560*u,22*u,700,FB).txt,tx,h*0.5+26*u);
    // chispas al aterrizar (con tema: sus colores)
    if(t>0.65&&t<1.9){ for(let i=0;i<8;i++){ const q=clamp((t-0.65-hr(i,31)*0.3)/0.9); if(q<=0||q>=1) continue; const sx=w*(0.1+0.85*hr(i,32)), sy=h*hr(i,33)+(-10-hr(i,34)*40)*u*q;
      ctx.save(); ctx.globalAlpha=op*Math.sin(Math.PI*q); ctx.fillStyle=spark[i%spark.length]; ctx.shadowColor=sglow; ctx.shadowBlur=10*u; ctx.beginPath(); ctx.arc(sx+(hr(i,35)-0.5)*80*u*q,sy,5*u*(1.3-q),0,TAU); ctx.fill(); ctx.restore(); } }
    ctx.restore(); },
  still:c=>2, name:c=>'Saludo' };

// ======================= CONTADOR DE RETOS / MUERTES =======================
// Siempre visible: icono + nombre + número. Cambia con !muerte / !reto (acción choky_retos.cs) o tus botones «Ciri - Contador +1/-1/Reset».
// El número se guarda (en OBS y en Streamer.bot): sigue igual en el próximo directo.
const RETO_ICONS = [['skull','Calavera'],['rage','Enfado'],['star','Estrella'],['trophy','Trofeo'],['number','#'],['none','Ninguno']];
function retoIcon(ctx,kind,x,y,s,col){ ctx.save(); ctx.translate(x,y);
  if(kind==='skull'){ ctx.fillStyle='#F4F1EA'; ctx.beginPath(); ctx.arc(0,-s*0.12,s*0.62,Math.PI*0.95,Math.PI*0.05,false); ctx.lineTo(s*0.42,s*0.38); ctx.lineTo(-s*0.42,s*0.38); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#14101C'; [[-0.24,-0.1],[0.24,-0.1]].forEach(([a,b])=>{ ctx.beginPath(); ctx.ellipse(a*s,b*s,s*0.16,s*0.19,0,0,TAU); ctx.fill(); }); ctx.beginPath(); ctx.moveTo(0,s*0.08); ctx.lineTo(-s*0.07,s*0.2); ctx.lineTo(s*0.07,s*0.2); ctx.fill();
    ctx.fillRect(-s*0.2,s*0.34,s*0.06,s*0.12); ctx.fillRect(-s*0.03,s*0.34,s*0.06,s*0.12); ctx.fillRect(s*0.14,s*0.34,s*0.06,s*0.12); }
  else if(kind==='rage'){ ctx.fillStyle='#FF5A3C'; ctx.beginPath(); ctx.arc(0,0,s*0.6,0,TAU); ctx.fill(); ctx.strokeStyle='#2A0B08'; ctx.lineWidth=s*0.09; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-s*0.34,-s*0.24); ctx.lineTo(-s*0.1,-s*0.12); ctx.moveTo(s*0.34,-s*0.24); ctx.lineTo(s*0.1,-s*0.12); ctx.moveTo(-s*0.22,s*0.3); ctx.quadraticCurveTo(0,s*0.12,s*0.22,s*0.3); ctx.stroke(); }
  else if(kind==='star'){ ctx.fillStyle=col; ctx.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?s*0.28:s*0.62; ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); } ctx.closePath(); ctx.fill(); }
  else if(kind==='trophy'){ ctx.scale(s/12,s/12); SHAPES.trophy(ctx,1,col); }
  else if(kind==='number'){ ctx.fillStyle=col; ctx.font=`900 ${s}px "Orbitron", sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('#',0,s*0.05); }
  ctx.restore(); }
ELEMENTS.retos = { label:'Contador de retos', tab:'stream', live:true, persistable:true,
  hint:'Contador de muertes, retos, fails… siempre en pantalla. Se cambia con !muerte / !reto (acción choky_retos.cs, solo tú y tus mods) o con tus botones «Ciri - Contador» del Stream Deck. El número se guarda para el próximo directo.',
  obsHint:'Marca «Siempre visible». El nombre tiene que ser el mismo que usa la acción (MUERTES o RETOS, o el «ciriText» de tus botones).',
  defaults:{label:'MUERTES', value:0, icon:'skull', anyLabel:false, numColor:'#FFC93C', colorMode:'mine', c1:'#6B3FA0', c2:'#7B5EF8', font:'Orbitron', pos:'bl', dur:8, scale:1.3},
  fields:[{k:'label',t:'text',label:'Nombre (MUERTES, RETOS, FAILS…)'},{k:'value',t:'number',label:'Número para empezar (y en la vista previa)',min:0},
    {k:'anyLabel',t:'check',label:'Hacer caso a cualquier contador (no solo a este nombre)'},{k:'icon',t:'select',label:'Icono',opts:RETO_ICONS},
    {k:'numColor',t:'color',label:'Color del número'},{k:'colorMode',t:'select',label:'Colores del fondo',rerender:true,opts:[['mine','Los míos'],['tema','Los del tema']]},
    {k:'c1',t:'color',label:'Color 1',show:c=>c.colorMode!=='tema'},{k:'c2',t:'color',label:'Color 2',show:c=>c.colorMode!=='tema'},{k:'dur',t:'range',label:'Duración (videos)',min:3,max:30,step:1,unit:' s'}],
  sounds:[['in','Aparece','in','whoosh'],['hit','Sube el número','click','pop']],
  dur:c=>c._persist?Infinity:Math.max(3,+c.dur||8), cues:c=>[['in',0.02],['hit',1.2]],
  onLive(c,ev,L){ if(ev.kind!=='reto'&&ev.kind!=='contador') return; const lab=String(ev.label||ev.message||'MUERTES').toUpperCase();
    if(!c.anyLabel&&lab!==String(c.label||'MUERTES').toUpperCase()) return; L.retos=L.retos||{}; const key=String(c.label||'MUERTES').toUpperCase(), prev=L.retos[key]?L.retos[key].v:(+c.value||0);
    let v=ev.value!==undefined?+ev.value:ev.amount!==undefined?+ev.amount:prev+1; if(ev.delta!==undefined) v=prev+(+ev.delta||0); v=Math.max(0,Math.round(v)||0);
    L.retos[key]={v, prev, at:streamNow(), label:c.anyLabel?lab:key}; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return;
    const key=String(c.label||'MUERTES').toUpperCase(), live=(LIVE.retos||{})[key], inO=typeof inObs==='function'&&inObs();
    let v=+c.value||0, prev=v, sinceHit=999; if(live&&inO){ v=live.v; prev=live.prev; sinceHit=(streamNow()-live.at)/1000; } else if(!inO){ prev=v; v=v+(t>=1.2?1:0); sinceHit=t-1.2; }
    const lab=(live&&inO&&live.label)||key, u=unitOf(W,H)*(+c.scale||1)*(H>W?1.3:1), F=`"${c.font||'Orbitron'}", Inter, sans-serif`, P=palOf(c), T=themeFor(c,alpha);
    const c1=c.colorMode==='tema'&&P.T?P.acc2:(c.c1||'#6B3FA0'), c2=c.colorMode==='tema'&&P.T?P.acc:(c.c2||'#7B5EF8');
    ctx.font=`900 ${22*u}px ${F}`; const lw=ctx.measureText(lab).width+3*u*lab.length; ctx.font=`900 ${48*u}px ${F}`; const nw=Math.max(84*u,ctx.measureText(String(v)).width+24*u);
    const ic=c.icon==='none'?0:44*u, w=20*u+(ic?ic+14*u:0)+lw+14*u+nw+14*u, h=78*u, {x,y}=place(W,H,c,w,h,40);
    const a=kitIn(t,0.5), o=c._persist?0:kitOut(t,D), hit=sinceHit>=0&&sinceHit<0.6, shake=hit&&v>prev?Math.sin(sinceHit*60)*6*u*(1-sinceHit/0.6):0;
    if(T&&sinceHit>=0&&sinceHit<1.6){ ctx.save(); ctx.globalAlpha=1-o; themeBack(ctx,T,kitG(x,y,w,h,u,Math.max(0,sinceHit),[0,null],c,1)); ctx.restore(); }
    ctx.save(); ctx.globalAlpha=clamp(t/0.2)*(1-o); ctx.translate(x+w/2+shake,y+h/2+(1-a)*h*1.6); ctx.translate(-w/2,-h/2);
    ctx.save(); ctx.shadowColor=hit&&v>prev?'#FF2E4D':rgba(c2,0.7); ctx.shadowBlur=(hit?60:40)*u; rr(ctx,0,0,w,h,18*u); const g=ctx.createLinearGradient(0,0,w,h*0.4); g.addColorStop(0,rgba(c1,0.96)); g.addColorStop(1,rgba(c2,0.96)); ctx.fillStyle=g; ctx.fill(); ctx.restore();
    if(hit&&v>prev){ rr(ctx,0,0,w,h,18*u); ctx.lineWidth=4*u; ctx.strokeStyle=rgba('#FF2E4D',1-sinceHit/0.6); ctx.stroke(); }
    let tx=20*u; if(ic){ retoIcon(ctx,c.icon,tx+ic/2,h/2,ic*0.8,c.numColor||'#FFC93C'); tx+=ic+14*u; }
    ctx.fillStyle='#FFFFFF'; ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.font=`900 ${22*u}px ${F}`; if('letterSpacing' in ctx) ctx.letterSpacing=(3*u)+'px'; ctx.fillText(lab,tx,h/2+1*u); if('letterSpacing' in ctx) ctx.letterSpacing='0px'; tx+=lw+14*u;
    rr(ctx,tx,10*u,nw,h-20*u,12*u); ctx.fillStyle='#12081f'; ctx.fill();
    const pop=sinceHit>=0&&sinceHit<0.5?lerp(1.8,1,easeOutBack(sinceHit/0.5)):1; ctx.save(); ctx.translate(tx+nw/2,h/2+2*u); ctx.scale(pop,pop); ctx.font=`900 ${48*u}px ${F}`; ctx.textAlign='center';
    ctx.shadowColor=c.numColor||'#FF9D00'; ctx.shadowBlur=14*u; ctx.fillStyle=pop>1.05?'#FFFFFF':(c.numColor||'#FFC93C'); ctx.fillText(String(v),0,0); ctx.restore();
    ctx.restore(); },
  still:c=>0.9, idle:()=>[0,0], name:c=>'Contador_'+String(c.label||'retos').replace(/[^a-z0-9]+/gi,'') };

// ======================= TOP DEL DIRECTO =======================
// Mini clasificación en vivo: más mensajes, subs (y regalos), apoyos (bits, Kicks, Super Chats) y raids. Se reinicia en cada directo (6:00).
const TOP_CATS = [['chat','Más mensajes','msg'],['subs','Subs y regalos',''],['apoyos','Más apoyo',''],['raids','Raids','pers.']];
const TOP_DEMO = {chat:{pato_lucas:84,'Mariana G':41,kenzo_mx:37,ManadaFiel_88:22},subs:{DonPixel:5,ManadaFiel_88:1,'Andrea Ruiz':1},apoyos:{nocturno_gg:500,FanKick:100,'Luis Toledo':5},raids:{LaCuevaDelGamer:32}};
function topAdd(L,cat,user,n){ const day=streamDay(); if(!L.top||L.top.day!==day) L.top={day,chat:{},subs:{},apoyos:{},raids:{}}; const t=L.top[cat]; if(!t||!user) return; t[user]=(t[user]||0)+n; L.top.at=streamNow(); }
ELEMENTS.top = { label:'Top del directo', tab:'stream', live:true, chat:true, persistable:true,
  hint:'Mini clasificación que se actualiza sola: quién escribe más en el chat, quién regala más subs, quién apoya más (bits, Kicks, Super Chats) y los raids. Empieza de cero en cada directo.',
  obsHint:'En modo programado configura Primera vez y Repetir cada en OBS. Mantén la fuente cargada para acumular datos.',
  defaults:{title:'TOP DEL DIRECTO', cats:'chat,subs,apoyos', n:3, page:6, pos:'tr', dur:12},
  fields:[{k:'displayMode',t:'select',label:'Visibilidad en OBS',opts:[['','Original'],['always','Continua'],['timed','Programada por intervalos']]},{k:'title',t:'text',label:'Título'},{k:'cats',t:'select',label:'Qué mostrar',opts:[['chat,subs,apoyos','Mensajes, subs y apoyos (van cambiando)'],['chat,subs,apoyos,raids','Todo (va cambiando)'],['chat','Solo mensajes'],['subs','Solo subs'],['apoyos','Solo apoyos'],['raids','Solo raids']]},
    {k:'n',t:'range',label:'Cuántos por lista',min:1,max:5,step:1},{k:'page',t:'range',label:'Segundos por lista',min:3,max:20,step:1,unit:' s'},{k:'dur',t:'range',label:'Duración del video o aparición',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Aparece','in','whoosh']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), cues:()=>[['in',0.02]],
  onLive(c,ev,L){ const n=s2Num(ev.amount), u=ev.user;
    if(ev.kind==='top-reset'){ L.top={day:streamDay(),chat:{},subs:{},apoyos:{},raids:{}}; return; }
    if(ev.kind==='chat') topAdd(L,'chat',u,1);
    else if(['sub','resub','member'].includes(ev.kind)) topAdd(L,'subs',u,1); else if(['gift','giftbomb','giftmember'].includes(ev.kind)) topAdd(L,'subs',u,Math.max(1,n));
    else if(['bits','kicks','superchat','supersticker','tip'].includes(ev.kind)) topAdd(L,'apoyos',u,Math.max(1,n));
    else if(ev.kind==='raid') topAdd(L,'raids',u,Math.max(1,n)); },
  draw(ctx,W,H,t,c,alpha){ const cats=String(c.cats||'chat').split(',').filter(k=>TOP_CATS.some(x=>x[0]===k)), inO=typeof inObs==='function'&&inObs(), data=inO?(LIVE.top&&LIVE.top.day===streamDay()?LIVE.top:{}):TOP_DEMO;
    const N=Math.max(1,Math.min(5,+c.n||3)), pg=Math.max(3,+c.page||6), ci=Math.floor(Math.max(0,t)/pg)%cats.length, cat=TOP_CATS.find(x=>x[0]===cats[ci]), lt=Math.max(0,t)%pg;
    const list=Object.entries(data[cat[0]]||{}).sort((a,b)=>b[1]-a[1]).slice(0,N);
    const f=streamFrame(ctx,W,H,t,c,alpha,380,96+N*44,[0.35]); if(!f) return; const {k,x,y,w,F,P}=f;
    const sw=cats.length>1?clamp(lt/0.35)*clamp((pg-lt)/0.35):1;
    ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.font=`900 ${16*k}px ${F}`; ctx.fillStyle=P.acc; ctx.fillText(fitText(ctx,String(c.title||'').toUpperCase(),w-40*k,16*k,900,F).txt,x+22*k,y+28*k);
    ctx.save(); ctx.globalAlpha*=sw; ctx.font=`800 ${22*k}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(cat[1],x+22*k,y+58*k);
    if(!list.length){ ctx.font=`600 ${18*k}px ${F}`; ctx.fillStyle=P.mute; ctx.fillText('Aún nadie… ¡sé el primero!',x+22*k,y+100*k); }
    const medal=['#FFD54F','#CFD8DC','#D7A06A','#9E9AB0','#9E9AB0'];
    list.forEach(([name,v],i)=>{ const ry=y+92*k+i*44*k, a=easeOutBack(clamp((lt-0.15-i*0.08)/0.35)); ctx.save(); ctx.globalAlpha*=clamp(a); ctx.translate((1-a)*24*k,0);
      ctx.beginPath(); ctx.arc(x+36*k,ry,15*k,0,TAU); ctx.fillStyle=medal[i]; ctx.fill(); ctx.fillStyle='#15121D'; ctx.font=`900 ${16*k}px ${F}`; ctx.textAlign='center'; ctx.fillText(String(i+1),x+36*k,ry+1*k);
      ctx.textAlign='left'; const vv=Math.round(v).toLocaleString('es')+(cat[2]?' '+cat[2]:''); ctx.font=`800 ${19*k}px ${F}`; const vw=ctx.measureText(vv).width;
      ctx.fillStyle=P.ink; ctx.fillText(fitText(ctx,name,w-90*k-vw,19*k,800,F).txt,x+62*k,ry+1*k); ctx.textAlign='right'; ctx.fillStyle=P.acc; ctx.fillText(vv,x+w-22*k,ry+1*k); ctx.restore(); });
    ctx.restore(); f.done(); },
  still:c=>2, idle:()=>[0,0], name:c=>'TopDelDirecto' };

// ======================= BARRA DE HYPE =======================
// Se llena con la actividad del chat y los eventos, se enfría con el tiempo y celebra al llegar arriba (efectos del tema).
const HYPE_W = {chat:2, follow:6, sub:14, resub:14, member:14, gift:12, giftbomb:25, giftmember:25, raid:30, bits:0, kicks:0, superchat:18, supersticker:10, tip:16};
function hypeNow(L,c,now){ const h=L.hype; if(!h) return 0; const dt=Math.max(0,(now-h.at)/1000); return Math.max(0,h.v-dt*(+c.cool||1.5)); }
ELEMENTS.hype = { label:'Barra de hype', tab:'stream', live:true, chat:true, persistable:true,
  hint:'Barra que se llena con los mensajes del chat y los eventos (follows, subs, bits, raids…), se va enfriando sola y celebra con los efectos del tema al llegar al 100 %.',
  obsHint:'Marca «Siempre visible». Funciona con Streamer.bot (mensajes del chat y eventos de Twitch, YouTube y Kick).',
  defaults:{title:'HYPE', top:'¡HYPE MÁXIMO!', cool:1.5, chatW:2, mult:100, demo:true, pos:'tc', dur:12},
  fields:[{k:'title',t:'text',label:'Título'},{k:'top',t:'text',label:'Texto al llegar arriba'},{k:'cool',t:'range',label:'Se enfría (puntos por segundo)',min:0.2,max:6,step:0.1},
    {k:'chatW',t:'range',label:'Puntos por mensaje del chat',min:0,max:10,step:0.5},{k:'mult',t:'range',label:'Fuerza de los eventos',min:20,max:300,step:10,unit:' %'},{k:'dur',t:'range',label:'Duración (videos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Aparece','in','whoosh'],['win','Llega arriba','bell','chime']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), cues:c=>[['in',0.02],['win',Math.min(elDur(c)-0.5,6.4)]],
  onLive(c,ev,L){ const now=streamNow(); let w=ev.kind==='chat'?(+c.chatW||0):(HYPE_W[ev.kind]||0)*(+c.mult||100)/100;
    if(ev.kind==='bits') w=Math.min(40,s2Num(ev.amount)/25)*(+c.mult||100)/100; if(ev.kind==='kicks') w=Math.min(40,s2Num(ev.amount)/10)*(+c.mult||100)/100; if(!w) return;
    let v=hypeNow(L,c,now)+w; if(v>=100&&!(L.hypeMax&&now-L.hypeMax<6000)){ L.hypeMax=now; v=100; } L.hype={v:Math.min(100,v),at:now}; },
  draw(ctx,W,H,t,c,alpha){ const inO=typeof inObs==='function'&&inObs(), now=streamNow();
    let v, since=99; if(inO){ v=hypeNow(LIVE,c,now); if(LIVE.hypeMax) since=(now-LIVE.hypeMax)/1000; }
    else { v=t<6.4?Math.min(100,8+t*14.5+Math.sin(t*5)*3):Math.max(55,100-(t-6.4)*6); since=t>=6.4?t-6.4:99; }
    const f=streamFrame(ctx,W,H,t,c,alpha,620,104,[0.35,since<99?Math.max(0,t-since):null]); if(!f) return; const {k,x,y,w,h,F,P,T}=f;
    const lvl=clamp(v/100), cele=since<4, bx=x+24*k, by=y+56*k, bw=w-48*k, bh=26*k, hot=lvl>0.75;
    ctx.textBaseline='alphabetic'; ctx.textAlign='left'; ctx.font=`900 ${24*k}px ${F}`; ctx.fillStyle=cele?P.acc:P.ink; ctx.fillText(fitText(ctx,cele?c.top:c.title,bw*0.7,24*k,900,F).txt,bx,y+40*k);
    ctx.textAlign='right'; ctx.font=`800 ${22*k}px ${F}`; ctx.fillStyle=P.ink; ctx.fillText(Math.round(lvl*100)+' %',bx+bw,y+40*k);
    rr(ctx,bx,by,bw,bh,bh/2); ctx.fillStyle=rgba(P.light?'#000000':'#FFFFFF',0.12); ctx.fill();
    if(lvl>0){ ctx.save(); rr(ctx,bx,by,Math.max(bh,bw*lvl),bh,bh/2); ctx.clip(); const g=ctx.createLinearGradient(bx,0,bx+bw,0); g.addColorStop(0,'#FFD54F'); g.addColorStop(0.55,'#FF8A00'); g.addColorStop(1,'#FF2E4D'); ctx.fillStyle=g; ctx.fillRect(bx,by,bw,bh);
      const sx=bx+((t*0.8)%1.4-0.2)*bw, sg=ctx.createLinearGradient(sx-50*k,0,sx+50*k,0); sg.addColorStop(0,'rgba(255,255,255,0)'); sg.addColorStop(.5,'rgba(255,255,255,.4)'); sg.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=sg; ctx.fillRect(bx,by,bw,bh); ctx.restore();
      // llamitas en la punta: más grandes cuanto más caliente
      const nfl=hot?10:4; for(let i=0;i<nfl;i++){ const q=((t*1.6+hr(i,61))%1), fx=bx+bw*lvl-6*k-hr(i,62)*30*k, fy=by+bh*0.4-q*(hot?44:22)*k; ctx.save(); ctx.globalAlpha=f.op*(1-q)*0.9; ctx.fillStyle=q<0.4?'#FFE082':'#FF6D00';
        ctx.beginPath(); ctx.ellipse(fx,fy,(5+hr(i,63)*5)*k*(1-q*0.5),(8+hr(i,64)*8)*k*(1-q*0.4),0,0,TAU); ctx.fill(); ctx.restore(); } }
    if(cele){ const q=clamp(since/1.6); for(let i=0;i<30;i++){ const a2=clamp((since-hr(i,71)*0.4)/1.4); if(a2<=0||a2>=1) continue; const ang=-Math.PI/2+(hr(i,72)-0.5)*2.6, d=easeIO(a2)*(60+hr(i,73)*140)*k;
      ctx.save(); ctx.globalAlpha=f.op*(1-a2); ctx.translate(bx+bw*lvl+Math.cos(ang)*d,by+Math.sin(ang)*d+a2*a2*50*k); ctx.rotate(a2*8+i); SHAPES.confetti(ctx,k,[P.acc,'#FFD54F','#FFFFFF','#40C4FF'][i%4],{age:a2*2,u:j=>hr(i,j+80)}); ctx.restore(); }
      if(q<0.35){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=f.op*(1-q/0.35)*0.6; rr(ctx,bx,by,bw,bh,bh/2); ctx.fillStyle='#FFFFFF'; ctx.fill(); ctx.restore(); } }
    f.done(); },
  still:c=>3, idle:()=>[0,0], name:c=>'BarraDeHype' };
