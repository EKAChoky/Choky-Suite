// ---------- v4.3: más elementos del directo (pestaña Stream) ----------
// Créditos (tu rollo de fin de directo con los datos de «Créditos - Registrar»), Saludo (primer «hola» de cada persona),
// Contador de retos / muertes, Top del directo y Barra de hype. Todos funcionan en OBS con Streamer.bot y tienen datos de
// ejemplo en la vista previa. Lo que deben recordar (contadores, top, hype) va en LIVE, que el .html guarda en el navegador de OBS.
const S2_PLAT = {tw:{n:'TWITCH',c:'#9146FF'}, yt:{n:'YOUTUBE',c:'#FF2A2A'}, kick:{n:'KICK',c:'#53FC18'}, kk:{n:'KICK',c:'#53FC18'}};
// «día de directo»: cambia a las 6:00 (como tus acciones de Streamer.bot)
const streamDay = d=>{ const x=new Date((d||new Date()).getTime()-6*3600e3); return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate(); };
const s2Num = v=>{ const m=/[\d.,]+/.exec(String(v??'')); if(!m) return 0; let s=m[0]; if(/,\d{1,2}$/.test(s)) s=s.replace(/\./g,'').replace(',','.'); else s=s.replace(/[.,](?=\d{3}\b)/g,'').replace(',','.'); return parseFloat(s)||0; };
const s2Now = c=>(c&&c._nowMs)||Date.now();
const S2_FONTS = ['Orbitron','Rajdhani','Inter','Roboto','Montserrat','Poppins'].map(f=>[f,f]);   // las que van siempre dentro del .html de OBS

// ======================= CRÉDITOS =======================
// Port en canvas de D:\ChokyStream\creditos\creditos.html (reference/creditos): mismo orden, textos, tamaños (en vmin), colores y velocidad
// (7,5 % de la pantalla por segundo), cierre centrado y «revelar» (a los 5 s se desvanece). Datos: window.CREDITOS (creditos-data.js).
const CR_SECS = [['raids','Gracias por la raid'],['subs','Suscriptores y miembros'],['regalos','Regalaron subs'],['apoyos','Bits, Super Chats y Kicks'],['seguidores','Nuevos en la manada'],['canjes','Usaron sus puntos'],['chat','La manada en el chat']];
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
function crCols(c){ if(c.colorMode==='tema'&&c.tema&&c.tema!=='none'&&THEMES[c.tema]){ const P=palOf(Object.assign({},c,{card:'dark'})); return {mor:P.acc2,azu:P.acc,txt:P.ink,mut:P.mute,bg:(THEMES[c.tema].grad||[[0,'#07060c']])[0][1]}; }
  return {mor:c.cMor||'#6B3FA0', azu:c.cAzu||'#7B5EF8', txt:c.cTxt||'#f3f0ff', mut:c.cMut||'#b9b0d6', bg:'#07060c'}; }
const CR_CACHE={};
// maqueta del rollo: lista de «trozos» con su y y su función de dibujo; altura total
function crLayout(ctx,W,H,c){ const D=crData(c), key=JSON.stringify([W,H,c.secs,c.size,c.gap,c.fT,c.fB,c.eyebrow,c.title,c.endTitle,c.endSub,c.legend,c.chatTop,c.who,c.colorMode,c.tema,c.cMor,c.cAzu,c.cTxt,c.cMut,c.bgMode,D]);
  if(CR_CACHE[key]) return CR_CACHE[key];
  const vert=H>W, u=Math.min(W,H)/100*(vert?1.6:1)*((+c.size||100)/100), gp=(+c.gap||100)/100, rw=Math.min(W*0.92,H*1.5), FT=`"${c.fT||'Orbitron'}", sans-serif`, FB=`"${c.fB||'Rajdhani'}", "Segoe UI", sans-serif`, C=crCols(c), trans=c.bgMode==='trans';
  const ops=[]; let y=0;
  const font=(w,s,f)=>`${w} ${s}px ${f}`;
  const meas=(f,s,ls)=>{ ctx.font=f; if('letterSpacing' in ctx) ctx.letterSpacing=(ls||0)+'px'; const w=ctx.measureText(s).width; if('letterSpacing' in ctx) ctx.letterSpacing='0px'; return w; };
  const T=(f,s,col,x,yy,ls,glow,olw)=>({f,s,col,x,y:yy,ls:ls||0,glow,olw});
  const pl=p=>({tw:'#9146ff',yt:'#ff2a2a',kk:'#53fc18',kick:'#53fc18'})[p];
  // una fila: puntito de la plataforma + nombre + «· extra»; devuelve {w, h, parts}
  const nom=(o,big)=>{ const fs=(big?4.4:3.6)*u, fN=font(big?700:600,fs,FB), fx=font(500,2.8*u,FB), d=1.6*u, g=1.2*u;
    const nw=meas(fN,o.n), xw=o.x?meas(fx,'· '+o.x):0, w=(pl(o.p)?d+g:0)+nw+(o.x?g+xw:0);
    return {w,h:fs*1.25,draw:(x0,yc,out)=>{ let x=x0; if(pl(o.p)){ out.push({dot:pl(o.p),x:x+d/2,y:yc,r:d/2}); x+=d+g; } out.push(T(fN,o.n,C.txt,x,yc,0,null,trans)); x+=nw; if(o.x){ x+=g; out.push(T(fx,'· '+o.x,C.mut,x,yc,0,null,trans)); } }}; };
  const push=(h,fn)=>{ ops.push({y,h,fn}); y+=h; };
  // cabecera
  if(c.who&&c.who!=='none'){ const s=18*u; push(s+2*u,(out,yy)=>out.push({who:c.who,x:W/2,y:yy+s,s})); }
  { const fs=3*u, f=font(600,fs,FB); push(fs*1.5,(out,yy)=>out.push(Object.assign(T(f,String(c.eyebrow||'').toUpperCase(),C.azu,W/2,yy+fs*0.75,0.35*fs,null,trans),{center:true}))); }
  { const fs=9*u, f=font(800,fs,FT), lines=String(c.title||'').split('\n'); y+=1.5*u;
    lines.forEach(l=>push(fs*1.05,(out,yy)=>out.push(Object.assign(T(f,l,C.txt,W/2,yy+fs*0.525,0,C.azu,trans),{center:true,big:true})))); y+=1.5*u; }
  { const fs=3*u, f=font(500,fs,FB), fe=D.fecha||new Date().toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'}); push(fs*1.5,(out,yy)=>out.push(Object.assign(T(f,fe,C.mut,W/2,yy+fs*0.75,0,null,trans),{center:true}))); }
  if(c.legend!==false){ const fs=2.6*u, f=font(600,fs,FB), it=[['tw','Twitch'],['yt','YouTube'],['kk','Kick']], d=1.6*u, g=1*u, gap=4*u, ws=it.map(([,n])=>d+g+meas(f,n)), tot=ws.reduce((a,b)=>a+b,0)+gap*2; y+=2*u;
    push(fs*1.4,(out,yy)=>{ let x=W/2-tot/2; it.forEach(([p,n],i)=>{ out.push({dot:pl(p),x:x+d/2,y:yy+fs*0.7,r:d/2}); out.push(T(f,n,C.mut,x+d+g,yy+fs*0.7,0,null,trans)); x+=ws[i]+gap; }); }); }
  y+=10*u*gp;
  // secciones (en tu orden)
  const secs=(c.secs&&c.secs.length?c.secs:CR_SECS.map(([k,t])=>({on:true,key:k,title:t}))).filter(s=>s.on!==false&&CR_SECS.some(([k])=>k===s.key));
  let any=false;
  const head=(title)=>{ const fs=3.6*u, f=font(600,fs,FT); push(fs*1.2+0.6*u,(out,yy)=>out.push(Object.assign(T(f,title,C.azu,W/2,yy+fs*0.6,0.06*fs,C.azu,trans),{center:true})));
    push(0.4*u+3*u,(out,yy)=>out.push({line:true,x:W/2,y:yy+0.2*u,w:14*u,h:0.4*u})); };
  secs.forEach(s=>{ const k=s.key, title=s.title||(CR_SECS.find(x=>x[0]===k)||[])[1]||k;
    if(k==='chat'){ const ch=(D.chat||[]).slice().sort((a,b)=>(b.c||0)-(a.c||0)); if(!ch.length) return; any=true; head(title);
      let rest=ch; if(c.chatTop!==false){ const [t1,...r]=ch; rest=r; const n=nom({n:t1.n,p:t1.p,x:t1.c?t1.c+' mensajes':''},true), sfs=2.4*u, sf=font(600,sfs,FB), bw=Math.max(n.w,meas(sf,'MÁS ACTIVO DEL CHAT',0.25*sfs))+8*u, bh=3.2*u+sfs*1.3+n.h;
        push(bh+4*u,(out,yy)=>{ out.push({box:true,x:W/2-bw/2,y:yy,w:bw,h:bh,r:2*u}); out.push(Object.assign(T(sf,'MÁS ACTIVO DEL CHAT',C.azu,W/2,yy+1.6*u+sfs*0.65,0.25*sfs,null,trans),{center:true})); n.draw(W/2-n.w/2,yy+1.6*u+sfs*1.3+n.h/2,out); }); }
      rows(rest.map(o=>nom({n:o.n,p:o.p},false)),false); y+=9*u*gp; return; }
    const a=D[k]||[]; if(!a.length) return; any=true; head(title);
    rows(a.map(o=>nom(o,true)),a.some(o=>o.x)); y+=9*u*gp; });
  function rows(ns,col){ const gx=5*u, gy=1.6*u;
    if(col){ ns.forEach(n=>push(n.h+1.2*u,(out,yy)=>n.draw(W/2-n.w/2,yy+n.h/2,out))); return; }
    let line=[], lw=0; const flush=()=>{ if(!line.length) return; const L=line, tw=lw, h=Math.max(...L.map(n=>n.h)); push(h+gy,(out,yy)=>{ let x=W/2-tw/2; L.forEach(n=>{ n.draw(x,yy+h/2,out); x+=n.w+gx; }); }); line=[]; lw=0; };
    ns.forEach(n=>{ const add=(line.length?gx:0)+n.w; if(lw+add>rw&&line.length) flush(); lw+=(line.length?gx:0)+n.w; line.push(n); }); flush(); }
  if(!any){ head('Gracias a todos los que estuvieron hoy'); y+=9*u*gp; }
  // cierre: una pantalla entera con el texto centrado
  { const fs=7*u, f=font(800,fs,FT), lines=String(c.endTitle||'').split('\n'), ps=3.4*u, pf=font(600,ps,FB), blockH=lines.length*fs*1.05+2*u+ps*1.2, y0=y;
    ops.push({y:y0,h:H,fn:(out,yy)=>{ let q=yy+H/2-blockH/2; lines.forEach(l=>{ out.push(Object.assign(T(f,l,C.txt,W/2,q+fs*0.525,0,C.azu,trans),{center:true,big:true})); q+=fs*1.05; }); q+=2*u;
      out.push(Object.assign(T(pf,c.endSub||'',C.mut,W/2,q+ps*0.6,0,null,trans),{center:true})); }}); y+=H; }
  const L={ops,total:y,u,C}; const ks=Object.keys(CR_CACHE); if(ks.length>6) delete CR_CACHE[ks[0]]; return CR_CACHE[key]=L; }
const crSpeed = (c,H)=>H*0.075*Math.max(0.2,+c.vel||1);
function crTimes(c,W,H){ let L; try{ L=crLayout(crMeasureCtx(),W,H,c); }catch(e){ return {roll:20,D:30}; } const roll=0.6+L.total/crSpeed(c,H); return {roll, D:roll+(c.reveal?6.6:(+c.hold||4))}; }
let CR_MCTX=null; const crMeasureCtx=()=>CR_MCTX||(CR_MCTX=new OffscreenCanvas(8,8).getContext('2d'));
function drawCreditos(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha);
  const L=crLayout(crMeasureCtx(),W,H,c), C=L.C, u=L.u, sp=crSpeed(c,H), scroll=Math.max(0,Math.min(L.total,(t-0.6)*sp)), y0=H-scroll, roll=0.6+L.total/sp;
  const fade=c.reveal?1-clamp((t-roll-5)/1.6):1; if(fade<=0) return;
  const mode=c.bgMode||'dark';
  ctx.save(); ctx.globalAlpha=fade;
  if(mode==='dark'){ ctx.fillStyle=C.bg; ctx.fillRect(0,0,W,H); [[0.15,0.10,0.6,0.5,rgba(C.mor,0.45)],[0.9,0.95,0.5,0.45,rgba(C.azu,0.35)]].forEach(([px,py,rx,ry,col])=>{ const R=Math.max(W*rx,H*ry), g=ctx.createRadialGradient(W*px,H*py,0,W*px,H*py,R); g.addColorStop(0,col); g.addColorStop(0.7,rgba(C.azu,0)); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }); }
  else if(mode==='theme'&&typeof sceneBg==='function'){ sceneBg(ctx,W,H,Object.assign({},c,{bgMode:'theme'}),(t%12+12)%12,12,true); }
  ctx.restore();
  const out=[]; L.ops.forEach(op=>{ const yy=y0+op.y; if(yy>H+20||yy+op.h<-20) return; op.fn(out,yy); });
  ctx.save(); ctx.globalAlpha=fade; ctx.textBaseline='middle';
  out.forEach(o=>{
    if(o.dot){ ctx.save(); ctx.shadowColor=o.dot; ctx.shadowBlur=u; if(mode==='trans'){ ctx.beginPath(); ctx.arc(o.x,o.y,o.r+0.2*u,0,TAU); ctx.fillStyle='#07040f'; ctx.fill(); } ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,TAU); ctx.fillStyle=o.dot; ctx.fill(); ctx.restore(); return; }
    if(o.line){ const g=ctx.createLinearGradient(o.x-o.w/2,0,o.x+o.w/2,0); g.addColorStop(0,rgba(C.mor,0)); g.addColorStop(0.25,C.mor); g.addColorStop(0.5,C.azu); g.addColorStop(0.75,C.mor); g.addColorStop(1,rgba(C.mor,0)); rr(ctx,o.x-o.w/2,o.y-o.h/2,o.w,o.h,o.h/2); ctx.fillStyle=g; ctx.fill(); return; }
    if(o.box){ rr(ctx,o.x,o.y,o.w,o.h,o.r); ctx.fillStyle=mode==='trans'?'rgba(7,4,15,.6)':rgba(C.mor,0.18); ctx.fill(); ctx.lineWidth=Math.max(2,0.2*u); ctx.strokeStyle=rgba(C.azu,0.6); ctx.stroke(); return; }
    if(o.who){ ctx.save(); const s=o.s; if(o.who==='mascot') drawMascot(ctx,o.x,o.y,s,t,'peek'); else if(c._photo){ ctx.beginPath(); ctx.arc(o.x,o.y-s/2,s/2,0,TAU); ctx.clip(); const im=c._photo, r=Math.max(s/im.width,s/im.height); ctx.drawImage(im,o.x-im.width*r/2,o.y-s/2-im.height*r/2,im.width*r,im.height*r); } ctx.restore(); return; }
    ctx.font=o.f; if('letterSpacing' in ctx) ctx.letterSpacing=o.ls+'px'; ctx.textAlign=o.center?'center':'left'; const x=o.x+(o.center&&o.ls?o.ls/2:0);
    if(o.olw){ ctx.save(); ctx.lineJoin='round'; ctx.lineWidth=(o.big?0.6:0.44)*u; ctx.strokeStyle='#07040f'; ctx.shadowColor='rgba(0,0,0,.85)'; ctx.shadowBlur=1.2*u; ctx.shadowOffsetY=0.5*u; ctx.strokeText(o.s,x,o.y); ctx.restore(); }
    if(o.glow){ ctx.save(); ctx.shadowColor=rgba(o.glow,0.7); ctx.shadowBlur=(o.big?3:2)*u; ctx.fillStyle=o.col; ctx.fillText(o.s,x,o.y); ctx.restore(); } else { ctx.fillStyle=o.col; ctx.fillText(o.s,x,o.y); }
    if('letterSpacing' in ctx) ctx.letterSpacing='0px'; });
  ctx.restore();
  if(mode==='dark'||mode==='theme'){ ctx.save(); ctx.globalAlpha=fade; const fh=H*0.14, base=mode==='dark'?C.bg:'#07060c';
    let g=ctx.createLinearGradient(0,0,0,fh); g.addColorStop(0,base); g.addColorStop(1,rgba(base,0)); ctx.fillStyle=g; ctx.fillRect(0,0,W,fh);
    g=ctx.createLinearGradient(0,H-fh,0,H); g.addColorStop(0,rgba(base,0)); g.addColorStop(1,base); ctx.fillStyle=g; ctx.fillRect(0,H-fh,W,fh); ctx.restore(); } }
ELEMENTS.creditos = { label:'Créditos', tab:'stream', live:true, autoplay:true, full:true, opaque:c=>c.bgMode!=='trans',
  hint:'Tus créditos de fin de directo: el mismo rollo de siempre (raids, subs, regalos, apoyos, nuevos, canjes y el chat), con los datos que va guardando tu acción «Créditos - Registrar» de Streamer.bot.',
  obsHint:'Guarda el .html en D:\\ChokyStream\\creditos (junto a creditos-data.js). En OBS: fuente de Navegador → Archivo local → este .html, y marca «Actualizar el navegador cuando la escena se active». Empieza solo al cargar.',
  defaults:{eyebrow:'Créditos del directo', title:'GRACIAS,\nMANADA', endTitle:'¡NOS VEMOS\nEN EL PRÓXIMO!', endSub:'@iChokyTV · Twitch · YouTube · Kick',
    secs:CR_SECS.map(([k,t])=>({on:true,key:k,title:t})), chatTop:true, legend:true, who:'none', bgMode:'dark', colorMode:'mine', cMor:'#6B3FA0', cAzu:'#7B5EF8', cTxt:'#f3f0ff', cMut:'#b9b0d6',
    fT:'Orbitron', fB:'Rajdhani', size:100, gap:100, vel:1, reveal:true, hold:4, dataPath:'D:\\ChokyStream\\creditos\\creditos-data.js', tema:'none', pos:'c'},
  fields:[{k:'_t',t:'h',label:'Textos'},{k:'eyebrow',t:'text',label:'Texto pequeño de arriba'},{k:'title',t:'area',label:'Título (una línea por renglón)'},{k:'endTitle',t:'area',label:'Cierre (una línea por renglón)'},{k:'endSub',t:'text',label:'Debajo del cierre'},
    {k:'secs',t:'rows',label:'Secciones (en este orden; desmarca las que no quieras)',max:7,cols:[{k:'on',label:'Sí',t:'check'},{k:'key',label:'Sección',t:'select',opts:CR_SECS.map(([k,t])=>[k,t])},{k:'title',label:'Título'}]},
    {k:'chatTop',t:'check',label:'Destacar «Más activo del chat»'},{k:'legend',t:'check',label:'Leyenda Twitch / YouTube / Kick'},
    {k:'who',t:'select',label:'Imagen arriba',opts:[['none','Ninguna (como siempre)'],['mascot','Mi mascota'],['photo','Mi foto']]},
    {k:'_a',t:'h',label:'Aspecto'},{k:'bgMode',t:'select',label:'Fondo',opts:[['dark','Oscuro con luces (como siempre)'],['trans','Transparente con contorno (encima de tu escena)'],['theme','Animado del tema']]},
    {k:'colorMode',t:'select',label:'Colores',rerender:true,opts:[['mine','Los míos'],['tema','Los del tema']]},
    {k:'cMor',t:'color',label:'Color 1 (morado)',show:c=>c.colorMode!=='tema'},{k:'cAzu',t:'color',label:'Color 2 (títulos)',show:c=>c.colorMode!=='tema'},{k:'cTxt',t:'color',label:'Color de los nombres',show:c=>c.colorMode!=='tema'},{k:'cMut',t:'color',label:'Color secundario',show:c=>c.colorMode!=='tema'},
    {k:'fT',t:'select',label:'Fuente de los títulos',opts:S2_FONTS},{k:'fB',t:'select',label:'Fuente de los nombres',opts:S2_FONTS},
    {k:'size',t:'range',label:'Tamaño',min:50,max:200,step:5,unit:' %'},{k:'gap',t:'range',label:'Espacio entre secciones',min:40,max:250,step:10,unit:' %'},
    {k:'vel',t:'range',label:'Velocidad',min:0.3,max:3,step:0.1,unit:'×'},{k:'reveal',t:'check',label:'Al terminar, esperar 5 s y desvanecerse (deja ver la escena)'},{k:'hold',t:'range',label:'Sin desvanecer: segundos quieto al final (vídeos)',min:0,max:30,step:1,unit:' s',show:c=>!c.reveal},
    {k:'_d',t:'h',label:'Datos'},{k:'dataPath',t:'text',label:'Archivo de datos (lo escribe «Créditos - Registrar»)'}],
  sounds:[['in','Empieza','in','whoosh'],['end','Llega el cierre','bell','chime']],
  // en OBS el rollo dura lo que mida en esa pantalla (no se corta nunca); en la app / vídeos, según el formato (16:9 o 9:16)
  dur(c){ if(c._live&&typeof inObs==='function'&&inObs()) return Infinity; const [W,H]=c.aspect==='9:16'?[1080,1920]:[1920,1080]; return crTimes(c,W,H).D; },
  cues(c){ const [W,H]=c.aspect==='9:16'?[1080,1920]:[1920,1080], tm=crTimes(c,W,H); return [['in',0.3],['end',Math.max(0.5,tm.roll-0.4)]]; },
  usesPhoto:c=>c.who==='photo', noLayout:['card','posV','posH','offX','offY','font'],
  draw(ctx,W,H,t,c,alpha){ drawCreditos(ctx,W,H,t,c,alpha); }, still:c=>3, idle:()=>[0,0], name:c=>'Creditos',
  obsHead(c){ const p=String(c.dataPath||'').trim(), u=p?'file:///'+p.replace(/\\/g,'/').replace(/^\/+/,'').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/,'$1:'):'';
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
ELEMENTS.saludo = { label:'Saludo', tab:'stream', live:true, chat:true,
  hint:'El primer «hola» de cada persona en el directo sale en pantalla. Usa tu acción «Ciri - Saludos» de Streamer.bot (o lo detecta solo con los mensajes del chat).',
  obsHint:'Una sola fuente de Navegador con este .html. Si tu overlay viejo (03_Alertas) también está en la escena, los saludos saldrán dos veces: usa uno de los dos.',
  sample:{kind:'saludo', user:'ElPibeRetro', platform:'tw', message:'¡holaaa Choky!'},
  defaults:{src:'ciri', maxOn:3, on_tw:true, on_yt:true, on_kick:true, bots:SAL_BOTS, cooldown:2, showMsg:true, line2:'¡ha llegado a saludar a la manada!', prefix:'dice:', icon:'hand',
    user:'ElPibeRetro', platform:'tw', message:'¡holaaa Choky!', dur:6.5, colorMode:'mine', c1:'#6B3FA0', c2:'#7B5EF8', font:'Orbitron', pos:'tl', offY:90, scale:1.5},
  fields:[{k:'src',t:'select',label:'De dónde salen',opts:[['ciri','Mi acción «Ciri - Saludos» de Streamer.bot'],['detect','Detectarlo aquí con el chat (sin acción)'],['both','Las dos (sin repetir a nadie)']]},
    {k:'on_tw',t:'check',label:'Twitch'},{k:'on_yt',t:'check',label:'YouTube'},{k:'on_kick',t:'check',label:'Kick'},
    {k:'bots',t:'area',label:'Ignorar (bots y cuentas, separadas por comas)'},{k:'cooldown',t:'range',label:'Espera mínima entre saludos',min:0,max:30,step:1,unit:' s'},{k:'maxOn',t:'range',label:'Máximo a la vez',min:1,max:3,step:1},
    {k:'showMsg',t:'check',label:'Enseñar lo que escribió'},{k:'prefix',t:'text',label:'Antes del mensaje'},{k:'line2',t:'text',label:'Si no se enseña el mensaje'},
    {k:'icon',t:'select',label:'Icono',opts:[['hand','Mano que saluda'],['mascot','Mi mascota'],['none','Ninguno']]},
    {k:'colorMode',t:'select',label:'Colores',rerender:true,opts:[['mine','Los míos'],['tema','Los del tema']]},{k:'c1',t:'color',label:'Color 1',show:c=>c.colorMode!=='tema'},{k:'c2',t:'color',label:'Color 2',show:c=>c.colorMode!=='tema'},
    {k:'user',t:'text',label:'Nombre (vista previa y vídeos)'},{k:'platform',t:'select',label:'Plataforma (vista previa)',opts:[['tw','Twitch'],['yt','YouTube'],['kick','Kick']]},{k:'message',t:'text',label:'Mensaje (vista previa)'},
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
    const key=p+':'+u; if(L.sal.seen.includes(key)) return; const now=Date.now(); if(now-(L.sal.last||0)<(+c.cooldown||0)*1000*0.999&&L.sal.last) { L.sal.skip=(L.sal.skip||0)+1; return; }
    L.sal.seen.push(key); if(L.sal.seen.length>3000) L.sal.seen.splice(0,1000); L.sal.last=now; ev._sal=true; if(salStack(c)){ ev._salQ=true; SAL_RT.q.push(ev); } },
  trigger:(c,ev)=>{ if(ev._sal!==true) return false; if(!salStack(c)) return true; if(SAL_RT.started) return false; SAL_RT.started=true; return true; }, bboxT:c=>[1.0,1.6,2.4,Math.max(1.1,elDur(c)-0.6)],
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const max=salMax(c), ev0=c._ev||{user:c.user,platform:c.platform,message:c.message};
    if(c._bbm||max<2) return this.one(ctx,W,H,t,c,alpha,ev0,0);
    if(salStack(c)){ const R=SAL_RT, now=Date.now(), D=salDur(c); R.started=true;
      if(c._ev&&!c._ev._salQ&&!R.seen.has(c._ev)){ R.seen.add(c._ev); R.q.push(c._ev); }    // #test
      R.act=R.act.filter(a=>now-a.t0<D*1000); while(R.act.length<max&&R.q.length) R.act.push({ev:R.q.shift(),t0:now,slot:R.act.length});
      R.act.forEach((a,i)=>{ a.slot+=(i-a.slot)*0.18; if(Math.abs(i-a.slot)<0.01) a.slot=i; this.one(ctx,W,H,(now-a.t0)/1000,c,alpha,a.ev,a.slot); }); return; }
    if(c._live){ [ev0,{user:'Mariana G',platform:'yt',message:'buenaaas'},{user:'kenzo_mx',platform:'kick',message:'holi'}].slice(0,max).forEach((e,i)=>this.one(ctx,W,H,t-i*0.8,c,alpha,e,i)); return; }
    this.one(ctx,W,H,t,c,alpha,ev0,0); },
  one(ctx,W,H,t,c,alpha,ev,slot){ const D=salDur(c); if(t>=D||t<0) return;
    const u=unitOf(W,H)*(+c.scale||1)*(H>W?1.3:1), F=`"${c.font||'Orbitron'}", Inter, sans-serif`, FB=`"Rajdhani", Inter, sans-serif`, pl=S2_PLAT[ev.platform]||S2_PLAT.tw, P=palOf(c);
    const c1=c.colorMode==='tema'&&P.T?P.acc2:(c.c1||'#6B3FA0'), c2=c.colorMode==='tema'&&P.T?P.acc:(c.c2||'#7B5EF8');
    const name=shortName(ev.user||'Alguien',22), line=c.showMsg!==false&&ev.message?((c.prefix?c.prefix+' ':'')+String(ev.message).slice(0,60)):(c.line2||'');
    ctx.font=`900 ${30*u}px ${F}`; const nw=ctx.measureText(name).width; ctx.font=`900 ${12*u}px ${F}`; const tw=ctx.measureText(pl.n).width+14*u; ctx.font=`700 ${22*u}px ${FB}`; const lw=Math.min(560*u,ctx.measureText(line).width);
    const ic=c.icon==='none'?0:58*u, w=12*u+ic+(ic?14*u:12*u)+Math.max(Math.min(560*u,nw)+8*u+tw,lw)+26*u, h=78*u, {x,y:y0}=place(W,H,c,w,h,60), y=y0+(slot||0)*(h+14*u);
    const pin=clamp(t/0.9), drop=easeOutBack(pin), out=clamp((t-(D-0.45))/0.45), vert=H>W;
    let dx=0, dy=(1-drop)*-(y+h+60*u), rot=(1-easeIO(pin))*-0.052, op=clamp(pin/0.6);
    if(out>0){ if(vert){ dy=-40*u*easeIO(out); op*=1-out; } else { dx=-(x+w)*1.2*easeIO(out); op*=1-out; } }
    const T=themeFor(c,alpha); if(T&&op>0.02){ ctx.save(); ctx.globalAlpha=op*(1-out); themeBack(ctx,T,kitG(x+dx,y+dy,w,h,u,t,[0.6,null],c,1)); ctx.restore(); }
    ctx.save(); ctx.globalAlpha=op; ctx.translate(x+dx+w/2,y+dy+h/2); ctx.rotate(rot); ctx.translate(-w/2,-h/2);
    ctx.save(); ctx.shadowColor=rgba(c2,0.7); ctx.shadowBlur=40*u; ctx.shadowOffsetY=0; rr(ctx,0,0,w,h,h/2); const g=ctx.createLinearGradient(0,0,w,h*0.4); g.addColorStop(0,rgba(c1,0.96)); g.addColorStop(1,rgba(c2,0.96)); ctx.fillStyle=g; ctx.fill(); ctx.restore();
    ctx.save(); ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=34*u; ctx.shadowOffsetY=16*u; rr(ctx,0,0,w,h,h/2); ctx.fillStyle='rgba(0,0,0,0.001)'; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx,0,0,w,h,h/2); ctx.clip(); ctx.fillStyle=pl.c; ctx.fillRect(0,0,8*u,h); ctx.lineWidth=6*u; ctx.strokeStyle='rgba(255,255,255,.2)'; rr(ctx,0,0,w,h,h/2); ctx.stroke(); ctx.restore();
    let tx=12*u+8*u;
    if(ic){ const cx2=tx+ic/2, cy2=h/2; ctx.beginPath(); ctx.arc(cx2,cy2,ic/2,0,TAU); ctx.fillStyle='#FFFFFF'; ctx.fill();
      if(c.icon==='mascot'){ ctx.save(); ctx.beginPath(); ctx.arc(cx2,cy2,ic/2,0,TAU); ctx.clip(); drawMascot(ctx,cx2,cy2+ic*0.55,ic*0.95,t,'peek'); ctx.restore(); }
      else { const wv=t>0.7&&t<3.7?Math.sin((t-0.7)/1*TAU)*[22,-12,18,-6][Math.floor(((t-0.7)%1)*4)]/22:0; ctx.save(); ctx.translate(cx2+ic*0.08,cy2+ic*0.12); ctx.rotate(wv*0.38); ctx.font=`${ic*0.58}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('👋',-ic*0.08,-ic*0.12); ctx.restore(); }
      tx+=ic+14*u; }
    ctx.textAlign='left'; ctx.textBaseline='alphabetic'; const nf=fitText(ctx,name,560*u,30*u,900,F); ctx.font=`900 ${nf.size}px ${F}`; ctx.fillStyle='#FFFFFF'; ctx.shadowColor='rgba(40,14,80,.6)'; ctx.shadowOffsetY=3*u; ctx.fillText(nf.txt,tx,h*0.5); ctx.shadowColor='transparent';
    const nW=ctx.measureText(nf.txt).width; ctx.font=`900 ${12*u}px ${F}`; rr(ctx,tx+nW+8*u,h*0.5-17*u,tw,18*u,6*u); ctx.fillStyle='#12081f'; ctx.fill(); ctx.fillStyle=pl.c; ctx.fillText(pl.n,tx+nW+15*u,h*0.5-3.5*u);
    ctx.font=`700 ${22*u}px ${FB}`; ctx.fillStyle='#E9E2FF'; ctx.fillText(fitText(ctx,line,560*u,22*u,700,FB).txt,tx,h*0.5+26*u);
    // chispas al aterrizar
    if(t>0.65&&t<1.9){ for(let i=0;i<8;i++){ const q=clamp((t-0.65-hr(i,31)*0.3)/0.9); if(q<=0||q>=1) continue; const sx=w*(0.1+0.85*hr(i,32)), sy=h*hr(i,33)+(-10-hr(i,34)*40)*u*q;
      ctx.save(); ctx.globalAlpha=op*Math.sin(Math.PI*q); ctx.fillStyle='#FFE7A3'; ctx.shadowColor='#FFC93C'; ctx.shadowBlur=10*u; ctx.beginPath(); ctx.arc(sx+(hr(i,35)-0.5)*80*u*q,sy,5*u*(1.3-q),0,TAU); ctx.fill(); ctx.restore(); } }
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
    {k:'c1',t:'color',label:'Color 1',show:c=>c.colorMode!=='tema'},{k:'c2',t:'color',label:'Color 2',show:c=>c.colorMode!=='tema'},{k:'dur',t:'range',label:'Duración (vídeos)',min:3,max:30,step:1,unit:' s'}],
  sounds:[['in','Aparece','in','whoosh'],['hit','Sube el número','click','pop']],
  dur:c=>c._persist?Infinity:Math.max(3,+c.dur||8), cues:c=>[['in',0.02],['hit',1.2]],
  onLive(c,ev,L){ if(ev.kind!=='reto'&&ev.kind!=='contador') return; const lab=String(ev.label||ev.message||'MUERTES').toUpperCase();
    if(!c.anyLabel&&lab!==String(c.label||'MUERTES').toUpperCase()) return; L.retos=L.retos||{}; const key=String(c.label||'MUERTES').toUpperCase(), prev=L.retos[key]?L.retos[key].v:(+c.value||0);
    let v=ev.value!==undefined?+ev.value:ev.amount!==undefined?+ev.amount:prev+1; if(ev.delta!==undefined) v=prev+(+ev.delta||0); v=Math.max(0,Math.round(v)||0);
    L.retos[key]={v, prev, at:Date.now(), label:c.anyLabel?lab:key}; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t>=D) return;
    const key=String(c.label||'MUERTES').toUpperCase(), live=(LIVE.retos||{})[key], inO=typeof inObs==='function'&&inObs();
    let v=+c.value||0, prev=v, sinceHit=999; if(live&&inO){ v=live.v; prev=live.prev; sinceHit=(Date.now()-live.at)/1000; } else if(!inO){ prev=v; v=v+(t>=1.2?1:0); sinceHit=t-1.2; }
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
function topAdd(L,cat,user,n){ const day=streamDay(); if(!L.top||L.top.day!==day) L.top={day,chat:{},subs:{},apoyos:{},raids:{}}; const t=L.top[cat]; if(!t||!user) return; t[user]=(t[user]||0)+n; L.top.at=Date.now(); }
ELEMENTS.top = { label:'Top del directo', tab:'stream', live:true, chat:true, persistable:true,
  hint:'Mini clasificación que se actualiza sola: quién escribe más en el chat, quién regala más subs, quién apoya más (bits, Kicks, Super Chats) y los raids. Empieza de cero en cada directo.',
  obsHint:'Marca «Siempre visible». Se reinicia solo cada día a las 6:00 (o con la acción que mande {"choky":"top-reset"}).',
  defaults:{title:'TOP DEL DIRECTO', cats:'chat,subs,apoyos', n:3, page:6, pos:'tr', dur:12},
  fields:[{k:'title',t:'text',label:'Título'},{k:'cats',t:'select',label:'Qué mostrar',opts:[['chat,subs,apoyos','Mensajes, subs y apoyos (van cambiando)'],['chat,subs,apoyos,raids','Todo (va cambiando)'],['chat','Solo mensajes'],['subs','Solo subs'],['apoyos','Solo apoyos'],['raids','Solo raids']]},
    {k:'n',t:'range',label:'Cuántos por lista',min:1,max:5,step:1},{k:'page',t:'range',label:'Segundos por lista',min:3,max:20,step:1,unit:' s'},{k:'dur',t:'range',label:'Duración (vídeos)',min:4,max:60,step:1,unit:' s'}],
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
    {k:'chatW',t:'range',label:'Puntos por mensaje del chat',min:0,max:10,step:0.5},{k:'mult',t:'range',label:'Fuerza de los eventos',min:20,max:300,step:10,unit:' %'},{k:'dur',t:'range',label:'Duración (vídeos)',min:4,max:60,step:1,unit:' s'}],
  sounds:[['in','Aparece','in','whoosh'],['win','Llega arriba','bell','chime']], dur:c=>c._persist?Infinity:Math.max(4,+c.dur||12), cues:c=>[['in',0.02],['win',Math.min(elDur(c)-0.5,6.4)]],
  onLive(c,ev,L){ const now=Date.now(); let w=ev.kind==='chat'?(+c.chatW||0):(HYPE_W[ev.kind]||0)*(+c.mult||100)/100;
    if(ev.kind==='bits') w=Math.min(40,s2Num(ev.amount)/25)*(+c.mult||100)/100; if(ev.kind==='kicks') w=Math.min(40,s2Num(ev.amount)/10)*(+c.mult||100)/100; if(!w) return;
    let v=hypeNow(L,c,now)+w; if(v>=100&&!(L.hypeMax&&now-L.hypeMax<6000)){ L.hypeMax=now; v=100; } L.hype={v:Math.min(100,v),at:now}; },
  draw(ctx,W,H,t,c,alpha){ const inO=typeof inObs==='function'&&inObs(), now=Date.now();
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
