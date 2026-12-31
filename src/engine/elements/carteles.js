// ---------- v4.4 (M2): CARTELES — llamadas de texto animadas para los videos de YouTube ----------
// 9 tipos (Consejo, Capítulo, Dato grande, Noticia/Foco, Palabra clave, Paso/Lista, Antes/Después, Cita, Subtítulo destacado).
// Reglas: centrados por defecto (se colocan en Premiere); TAMAÑO DINÁMICO (la caja/banda/marco crece con el texto, salta de línea
// al llegar al ancho máximo y nunca se corta: si una palabra no cabe, baja el tamaño); *asteriscos* = palabras en color de acento
// (los asteriscos no se ven); bordes (ninguno, fino, grueso, doble, discontinuo, neón, solo esquinas, caja con sombra desplazada),
// redondeado o recto, sombra, inclinación, colores propios o del TEMA (por defecto «Amarillo»). Animaciones de la biblioteca (M1):
// las de texto (máquina de escribir, palabra a palabra, línea a línea, cascada) van de verdad por letra/palabra/línea.
const CRT_FONTS = ['Montserrat','Anton','Bebas Neue','Archivo Black','Oswald','Poppins','Inter','Rajdhani','Bangers','Luckiest Guy','Titan One','Russo One','Barlow Condensed','Teko'];
const CRT_BORDERS = [['none','Sin borde'],['solid','Fino'],['thick','Grueso'],['double','Doble'],['dashed','Discontinuo'],['neon','Neón (brillo)'],['brackets','Solo esquinas'],['offset','Caja con sombra desplazada']];
// entrada «la suya» de cada tipo
const CRT_MOT = {cartel_consejo:'slide', cartel_capitulo:'wipe', cartel_dato:'pop', cartel_noticia:'scale', cartel_palabra:'pop', cartel_paso:'slide', cartel_antes:'split', cartel_cita:'word', cartel_sub:'word'};
const CRT_TEXTMODES = {type:1, word:1, line:1, cascade:1};
const crtF = c=>`"${(c.fuenteLibre||'').trim()||c.fuente||'Montserrat'}", Montserrat, Inter, sans-serif`;
const crtLum = h=>{ const [r,g,b]=hex(h).map(v=>{ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); }); return 0.2126*r+0.7152*g+0.0722*b; };
const crtContrast = (a,b)=>{ try{ const x=crtLum(a), y=crtLum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }catch(e){ return 21; } };
// colores: del tema (por defecto) o los tuyos
function crtPal(c){ const T=c.colores!=='mios'&&c.tema&&c.tema!=='none'&&THEMES[c.tema]?THEMES[c.tema]:null;
  if(!T) return {box:c.cBox||'#141519', txt:c.cText||'#FFFFFF', acc:c.cAcc||'#FFD400', bor:c.cBorder||c.cAcc||'#FFD400', dark:c.cDark||'#111111', mute:'#BFC3CC'};
  const acc=lum(T.flash||'#FFD400')>0.35?T.flash:(T.done&&lum(T.done)>0.35?T.done:(T.flash||'#FFD400')), box=T.card0||'#141519';
  return {box, txt:T.ink||'#FFFFFF', acc, bor:acc, dark:lum(box)<0.3?box:'#111111', mute:T.mute||'#BFC3CC', T}; }
// ---------- texto enriquecido: *acento* y saltos de línea ----------
function crtRich(s){ const paras=[]; let acc=false;
  for(const para of String(s??'').split(/\r?\n/)){ const words=[]; for(const raw of para.split(/ +/)){ if(!raw) continue; const segs=[]; let cur='';
      for(const ch of raw){ if(ch==='*'){ if(cur){ segs.push({t:cur,acc}); cur=''; } acc=!acc; continue; } cur+=ch; } if(cur) segs.push({t:cur,acc}); if(segs.length) words.push({segs}); }
    paras.push(words); }
  return paras; }
const crtPlain = s=>String(s??'').replace(/\*/g,'');
// mide y parte en líneas con el ancho máximo; si una palabra sola no cabe, baja el tamaño (nunca se corta)
function crtLayout(x,text,size,maxW,c,o={}){ const up=o.upper??c.mayus, paras=crtRich(up?String(text??'').toUpperCase():text), weight=o.weight||c.peso||900, F=o.font||crtF(c), ls=(o.ls??(+c.espLetras||0))/100;
  let sz=size, out=null;
  for(let it=0;it<14;it++){ x.font=`${weight} ${sz}px ${F}`; try{ x.letterSpacing=(ls*sz).toFixed(2)+'px'; }catch(e){}
    const spW=x.measureText(' ').width+ls*sz, lines=[]; let longest=0;
    for(const words of paras){ let line={words:[],w:0}; if(!words.length){ lines.push(line); continue; }
      for(const w of words){ w.segs.forEach(sg=>{ sg.w=x.measureText(sg.t).width; }); w.w=w.segs.reduce((a,sg)=>a+sg.w,0); longest=Math.max(longest,w.w);
        const add=(line.words.length?spW:0)+w.w; if(line.words.length&&line.w+add>maxW){ lines.push(line); line={words:[],w:0}; }
        w.x=line.words.length?line.w+spW:0; line.w=w.x+w.w; line.words.push(w); }
      lines.push(line); }
    out={lines, size:sz, lh:sz*(+c.interlinea||1.08), w:Math.max(1,...lines.map(l=>l.w)), font:`${weight} ${sz}px ${F}`, ls:ls*sz, spW};
    out.h=out.lh*lines.length; if(longest<=maxW+0.5||sz<size*0.35) break; sz*=Math.max(0.6,maxW/longest*0.98); }
  return out; }
// dibuja el texto en (x0,y0) arriba-izquierda de la caja de texto; al: 'l'|'c'|'r'; R = revelado {mode,q,curve}
function crtText(x,L,x0,y0,al,cols,R,c){ x.save(); x.font=L.font; if(c&&c._lowC&&c.legible!==false){ x.shadowColor='rgba(0,0,0,.8)'; x.shadowBlur=L.size*0.12; x.shadowOffsetY=L.size*0.04; } try{ x.letterSpacing=L.ls.toFixed(2)+'px'; }catch(e){} x.textBaseline='alphabetic'; x.textAlign='left';
  const N=L.lines.reduce((a,l)=>a+l.words.reduce((b,w)=>b+w.segs.reduce((d,sg)=>d+[...sg.t].length,0),0),0), NW=L.lines.reduce((a,l)=>a+l.words.length,0), NL=L.lines.length;
  const mode=R&&R.q<1?R.mode:'all', q=R?R.q:1, cur=R&&R.curve||(p=>p), st=(i,n,d)=>{ const s0=n>1?(i/(n-1))*(1-d):0; return clamp((q-s0)/d); };
  const base=L.size*0.8; let ci=0, wi=0, last=null; const typed=mode==='type'?Math.floor(q*N+1e-6):N;
  L.lines.forEach((ln,li)=>{ const lx=al==='c'?x0+(L.w-ln.w)/2:al==='r'?x0+L.w-ln.w:x0, ly=y0+li*L.lh+(L.lh-L.size)/2+base;
    const lq=mode==='line'?cur(st(li,NL,0.55)):1; if(mode==='line'&&lq<=0){ ln.words.forEach(w=>{ ci+=w.segs.reduce((d,sg)=>d+[...sg.t].length,0); wi++; }); return; }
    ln.words.forEach(w=>{ const wq=mode==='word'?st(wi,NW,0.45):1, we=cur(wq); wi++;
      if(mode==='word'&&wq<=0){ ci+=w.segs.reduce((d,sg)=>d+[...sg.t].length,0); return; }
      x.save(); if(mode==='word'){ const cx=lx+w.x+w.w/2, cy=ly-L.size*0.35, s=lerp(0.55,1,we); x.globalAlpha*=clamp(wq*2.5); x.translate(cx,cy+(1-we)*L.size*0.35); x.scale(s,s); x.translate(-cx,-cy); }
      if(mode==='line'){ x.globalAlpha*=clamp(st(li,NL,0.55)*2.2); x.translate(0,(1-lq)*L.lh*0.7); }
      let px=lx+w.x; for(const sg of w.segs){ const col=sg.acc?cols.acc:cols.txt;
        if(mode==='type'||mode==='cascade'){ for(const ch of sg.t){ const cw=x.measureText(ch).width; if(mode==='type'&&ci>=typed){ ci++; px+=cw; continue; }
            x.save(); if(mode==='cascade'){ const k=st(ci,N,0.3), e=cur(k); x.globalAlpha*=clamp(k*3); x.translate(0,-(1-e)*L.size*0.9); }
            if(cols.under) cols.under(x,ch,px,ly,sg.acc); x.fillStyle=col; x.fillText(ch,px,ly); x.restore(); last=[px+cw,ly]; ci++; px+=cw; } }
        else { if(cols.under) cols.under(x,sg.t,px,ly,sg.acc,sg.w); x.fillStyle=col; x.fillText(sg.t,px,ly); ci+=[...sg.t].length; px+=sg.w+(sg===w.segs[w.segs.length-1]?0:0); last=[px,ly]; } }
      x.restore(); }); });
  if(mode==='type'&&q<1&&last&&typed<N){ x.fillStyle=cols.acc; x.fillRect(last[0]+L.size*0.04,last[1]-L.size*0.78,Math.max(2,L.size*0.07),L.size*0.9); }   // cursor
  x.restore(); }
// caja con el estilo de borde elegido (dentro del rectángulo: nada sobresale más allá de lo medido salvo neón y sombras, que «nunca cortado» ya mide)
function crtFrame(x,X,Y,w,h,o){ const r=Math.max(0,Math.min(o.r||0,h/2,w/2)), bw=Math.max(0,o.bw||0), path=(dx=0,dy=0,ins=0)=>{ x.beginPath(); const rr2=Math.max(0,r-ins); if(rr2>0&&x.roundRect) x.roundRect(X+ins+dx,Y+ins+dy,w-2*ins,h-2*ins,rr2); else x.rect(X+ins+dx,Y+ins+dy,w-2*ins,h-2*ins); };
  x.save();
  if(o.style==='offset'&&bw>0){ x.fillStyle=o.stroke; path(bw*1.8,bw*1.8); x.fill(); }
  if(o.fill){ if(o.shadow){ x.save(); x.shadowColor='rgba(0,0,0,.55)'; x.shadowBlur=(o.u||1)*26; x.shadowOffsetY=(o.u||1)*10; x.fillStyle=o.fill; path(); x.fill(); x.restore(); } else { x.fillStyle=o.fill; path(); x.fill(); } }
  if(bw>0&&o.stroke){ x.strokeStyle=o.stroke; x.lineJoin='round';
    switch(o.style){
      case 'solid': x.lineWidth=bw; path(0,0,bw/2); x.stroke(); break;
      case 'thick': x.lineWidth=bw*2.2; path(0,0,bw*1.1); x.stroke(); break;
      case 'double': x.lineWidth=bw*0.6; path(0,0,bw*0.3); x.stroke(); path(0,0,bw*1.7); x.stroke(); break;
      case 'dashed': x.lineWidth=bw; x.setLineDash([bw*3.2,bw*2.2]); path(0,0,bw/2); x.stroke(); x.setLineDash([]); break;
      case 'neon': x.lineWidth=bw; x.shadowColor=o.stroke; x.shadowBlur=bw*5; path(0,0,bw/2); x.stroke(); x.stroke(); x.shadowBlur=0; x.lineWidth=bw*0.35; x.strokeStyle='rgba(255,255,255,.85)'; path(0,0,bw/2); x.stroke(); break;
      case 'brackets': { const L=Math.min(w,h)*0.24, i=bw*0.7; x.lineWidth=bw*1.4; x.lineCap='square'; x.beginPath();
        x.moveTo(X+i,Y+i+L); x.lineTo(X+i,Y+i); x.lineTo(X+i+L,Y+i); x.moveTo(X+w-i-L,Y+i); x.lineTo(X+w-i,Y+i); x.lineTo(X+w-i,Y+i+L);
        x.moveTo(X+w-i,Y+h-i-L); x.lineTo(X+w-i,Y+h-i); x.lineTo(X+w-i-L,Y+h-i); x.moveTo(X+i+L,Y+h-i); x.lineTo(X+i,Y+h-i); x.lineTo(X+i,Y+h-i-L); x.stroke(); break; }
      case 'offset': x.lineWidth=bw*0.6; path(0,0,bw*0.3); x.stroke(); break; } }
  x.restore(); }
// opciones comunes de una caja (estilo de borde, grosor, radio, sombra) con valores del tipo
const crtBoxO = (c,P,u,over)=>Object.assign({fill:rgba(P.box,clamp((c.opac??94)/100)), stroke:P.bor, bw:(+c.bw||0)*u, r:(+c.radio||0)*u, style:c.borde||'none', shadow:c.sombra!==false, u}, over||{});
const crtTilt = (x,cx,cy,deg)=>{ if(deg){ x.translate(cx,cy); x.rotate(deg*Math.PI/180); x.translate(-cx,-cy); } };
// texto con sombra de lectura (cuando no hay caja detrás o hay poco contraste)
function crtTextSh(x,c,u,on){ if(on&&c.legible!==false){ x.shadowColor='rgba(0,0,0,.75)'; x.shadowBlur=u*14; x.shadowOffsetY=u*4; } }
// ---------- cada tipo: dibuja el cartel en reposo con el texto revelado según R; devuelve su caja en el lienzo ----------
function crtNewsFrame(x,W,H,c,u){
  const fw=W*(+c.marcoW||62)/100, fh=H*(+c.marcoH||58)/100, bw=(+c.bw||8)*u, size=(+c.tam||40)*u, pad=(+c.pad||16)*u;
  const LC=crtLayout(x,c.fuenteTxt,size*0.8,fw,c,{upper:true,weight:800,ls:6}), hasC=!!crtPlain(c.fuenteTxt).trim(), ch=hasC?LC.h+pad*1.2:0, gh=fh+(hasC?ch+bw*1.5:0), {x:X,y:Y}=place(W,H,c,fw,gh,60);
  return {fw,fh,bw,size,pad,LC,hasC,ch,gh,X,Y};
}
let crtPreviewSource=null, crtPreviewImage=null;
function crtNewsImage(c){
  const image=imgOf(c.img_foto);
  const side=Math.max(image?.width||0,image?.height||0);
  if(!c._live||side<=1024||ASSET_ANIM[c.img_foto]) return image;
  if(image!==crtPreviewSource){
    const ratio=1024/side;
    const preview=new OffscreenCanvas(Math.max(1,Math.round(image.width*ratio)),Math.max(1,Math.round(image.height*ratio)));
    const ctx=preview.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,preview.width,preview.height);
    crtPreviewSource=image; crtPreviewImage=preview;
  }
  return crtPreviewImage;
}
const CRT_KINDS = {
  cartel_consejo(x,W,H,t,c,P,R,u){ const size=(+c.tam||64)*u, pad=(+c.pad||30)*u, maxW=W*(+c.maxW||55)/100, barW=size*0.17, gap=pad*0.75;
    const L=crtLayout(x,c.texto,size,maxW,c), LB=crtLayout(x,c.etiqueta,size*0.42,maxW,c,{upper:true,weight:800,ls:12});
    const hasLab=!!crtPlain(c.etiqueta).trim(), inner=Math.max(L.w,hasLab?LB.w:0), w=pad+barW+gap+inner+pad, h=pad+(hasLab?LB.h+size*0.18:0)+L.h+pad, {x:X,y:Y}=place(W,H,c,w,h,60);
    x.save(); crtTilt(x,X+w/2,Y+h/2,+c.inclina||0); const ce=R.cont;
    if(ce<1){ x.globalAlpha*=clamp(ce*2); x.translate(X,Y+h/2); x.scale(lerp(0.92,1,ce),1); x.translate(-X,-(Y+h/2)); }
    crtFrame(x,X,Y,w,h,crtBoxO(c,P,u)); x.fillStyle=P.acc; const bh=(h-pad*1.3)*clamp(ce*1.4); rr(x,X+pad,Y+h/2-bh/2,barW,bh,barW/2); x.fill();
    const tx=X+pad+barW+gap; let ty=Y+pad; if(hasLab){ crtText(x,LB,tx,ty,'l',{txt:P.acc,acc:P.acc},R.lab,c); ty+=LB.h+size*0.18; }
    crtText(x,L,tx,ty,'l',{txt:P.txt,acc:P.acc},R,c); x.restore(); return {x0:X,y0:Y,x1:X+w,y1:Y+h}; },
  cartel_capitulo(x,W,H,t,c,P,R,u){ const size=(+c.tam||64)*u, pad=(+c.pad||34)*u, maxW=W*(+c.maxW||70)/100, ink=c.colores==='mios'?(c.cDark||'#111111'):P.dark;
    const lab=String(c.etiqueta||'').replace(/\{n\}/g,c.num??'').replace(/\{t\}/g,c.total??''), LB=crtLayout(x,lab,size*0.42,maxW,c,{upper:true,weight:800,ls:10}), L=crtLayout(x,c.texto,size*1.3,maxW,c,{upper:c.mayus!==false});
    const hasLab=!!lab.trim(), ul=c.linea!==false, inner=Math.max(L.w,hasLab?LB.w:0), w=Math.max(inner+pad*3.2,W*(+c.anchoMin||0)/100), h=pad*1.1+(hasLab?LB.h+size*0.1:0)+L.h+(ul?size*0.42:0)+pad*1.1, {x:X,y:Y}=place(W,H,c,w,h,60);
    x.save(); crtTilt(x,X+w/2,Y+h/2,c.inclina??-3); const ce=R.cont;
    if(ce<1){ x.beginPath(); x.rect(X-w,Y-h,w*ce*1.02+w,h*3); x.clip(); }
    crtFrame(x,X,Y,w,h,crtBoxO(c,P,u,{fill:P.acc,stroke:ink,shadow:c.sombra!==false}));
    let ty=Y+pad*1.1; const tx=X+(w-inner)/2; if(hasLab){ crtText(x,LB,tx,ty,'l',{txt:ink,acc:ink},R.lab,c); ty+=LB.h+size*0.1; }
    crtText(x,L,tx,ty,'l',{txt:ink,acc:c.colores==='mios'?(c.cAcc2||'#FFFFFF'):'#FFFFFF'},R,c); ty+=L.h;
    if(ul){ const p=clamp(R.line), lw=size*0.075, yy=ty+size*0.2; x.save(); x.strokeStyle=ink; x.lineWidth=lw; x.setLineDash([size*0.28,size*0.16]); x.lineCap='butt'; x.beginPath(); x.moveTo(tx,yy); x.lineTo(tx+L.w*p,yy); x.stroke(); x.restore(); }
    x.restore(); return {x0:X,y0:Y,x1:X+w,y1:Y+h}; },
  cartel_dato(x,W,H,t,c,P,R,u){ const size=(+c.tam||64)*u, pad=(+c.pad||26)*u, maxW=W*(+c.maxW||60)/100;
    const L1=crtLayout(x,c.texto,size*1.7,maxW,c,{upper:c.mayus!==false}), L2=crtLayout(x,c.texto2,size*0.46,maxW*0.85,c,{upper:c.mayus!==false,weight:800});
    const has2=!!crtPlain(c.texto2).trim(), w1=L1.w+pad*2.2, h1=L1.h+pad*1.4, w2=L2.w+pad*1.6, h2=L2.h+pad*1.1, sx2=w1*0.12, gw=Math.max(w1,sx2+w2), gh=h1+(has2?h2*0.82:0), {x:X,y:Y}=place(W,H,c,gw,gh,60);
    const o=crtBoxO(c,P,u,{fill:rgba(P.dark,clamp((c.opac??96)/100)),stroke:P.acc,style:c.borde||'solid',bw:(+c.bw||7)*u});
    const pop=(e,cx,cy)=>{ if(e<1){ const s=Math.max(0.01,e); x.globalAlpha*=clamp(e*3); x.translate(cx,cy); x.scale(s,s); x.translate(-cx,-cy); } };
    const b1x=X+(gw-Math.max(w1,sx2+w2))/2, b1y=Y; x.save(); crtTilt(x,b1x+w1/2,b1y+h1/2,c.inclina??-4); pop(R.cont,b1x+w1/2,b1y+h1/2); crtFrame(x,b1x,b1y,w1,h1,o); crtText(x,L1,b1x+(w1-L1.w)/2,b1y+(h1-L1.h)/2,'c',{txt:P.acc,acc:P.txt},R,c); x.restore();
    if(has2){ const b2x=b1x+sx2, b2y=b1y+h1*0.9; x.save(); crtTilt(x,b2x+w2/2,b2y+h2/2,c.inclina2??2); pop(R.cont2,b2x+w2/2,b2y+h2/2); crtFrame(x,b2x,b2y,w2,h2,Object.assign({},o,{bw:o.bw*0.75})); crtText(x,L2,b2x+(w2-L2.w)/2,b2y+(h2-L2.h)/2,'c',{txt:P.txt,acc:P.acc},R.two,c); x.restore(); }
    return {x0:X,y0:Y,x1:X+gw,y1:Y+gh}; },
  cartel_noticia(x,W,H,t,c,P,R,u){
    const {fw,fh,bw,size,pad,LC,hasC,ch,gh,X,Y}=crtNewsFrame(x,W,H,c,u), ce=R.cont;
    // oscurecer alrededor (deja el hueco)
    if(c.oscurecer){ x.save(); x.fillStyle=`rgba(0,0,0,${clamp((+c.dim||55)/100)*ce})`; x.beginPath(); x.rect(0,0,W,H); x.rect(X+fw,Y,-fw,fh); x.fill('evenodd'); x.restore(); }
    x.save(); if(ce<1){ const s=lerp(0.9,1,ce); x.globalAlpha*=clamp(ce*2); x.translate(X+fw/2,Y+fh/2); x.scale(s,s); x.translate(-X-fw/2,-Y-fh/2); }
    // imagen: en la vista previa (y en el video solo si lo marcas); si no, el hueco queda transparente para tu clip en Premiere
    const im=crtNewsImage(c), inPrev=!!c._live;
    if(im&&(inPrev||c.imgVideo)){ x.save(); x.beginPath(); x.rect(X,Y,fw,fh); x.clip(); const r=Math.max(fw/im.width,fh/im.height); x.drawImage(im,X+fw/2-im.width*r/2,Y+fh/2-im.height*r/2,im.width*r,im.height*r); x.restore(); }
    else if(inPrev){ x.save(); x.beginPath(); x.rect(X,Y,fw,fh); x.clip(); x.strokeStyle='rgba(255,255,255,.08)'; x.lineWidth=u*14; for(let k=-fh;k<fw;k+=u*48){ x.beginPath(); x.moveTo(X+k,Y+fh); x.lineTo(X+k+fh,Y); x.stroke(); }
      x.fillStyle='rgba(255,255,255,.35)'; x.font=`800 ${size*0.7}px ${crtF(c)}`; x.textAlign='center'; x.textBaseline='middle'; x.fillText('TU IMAGEN / CLIP AQUÍ (hueco transparente)',X+fw/2,Y+fh/2); x.restore(); }
    crtFrame(x,X-bw,Y-bw,fw+2*bw,fh+2*bw,{stroke:P.acc,bw,r:(+c.radio||6)*u,style:c.borde&&c.borde!=='none'?c.borde:'solid',shadow:false,u});
    if(hasC){ const cy=Y+fh+bw*1.5; crtFrame(x,X-bw,cy,LC.w+pad*2,ch,{fill:rgba(P.dark,0.92),r:(+c.radio||6)*u*0.6,style:'none',shadow:false,u}); crtText(x,LC,X-bw+pad,cy+(ch-LC.h)/2,'l',{txt:P.acc,acc:P.txt},R.lab,c); }
    // esquinas que señalan una zona dentro del marco
    if(c.corchetes){ const zx=X+fw*(+c.zx||55)/100, zy=Y+fh*(+c.zy||30)/100, zw=fw*(+c.zw||30)/100, zh=fh*(+c.zh||32)/100, pz=clamp((R.q-0.2)/0.6), puls=1+0.025*Math.sin(t*5);
      x.save(); x.globalAlpha*=pz; x.translate(zx+zw/2,zy+zh/2); x.scale(puls*lerp(1.25,1,easeOutBack(pz)),puls*lerp(1.25,1,easeOutBack(pz))); x.translate(-zx-zw/2,-zy-zh/2);
      crtFrame(x,zx,zy,zw,zh,{stroke:P.acc,bw:bw*0.9,style:'brackets',u}); x.restore(); }
    // pegatina inclinada
    if(c.pegatina&&crtPlain(c.pegTxt).trim()){ const LS=crtLayout(x,c.pegTxt,size*0.95,fw*0.6,c,{upper:true,weight:900}), sw=LS.w+pad*2.4, sh=LS.h+pad*1.4, sxx=X+fw-sw*0.85, syy=Y+fh-sh*0.6, ps=clamp((R.q-0.35)/0.5), e=easeOutBack(ps);
      if(ps>0){ x.save(); crtTilt(x,sxx+sw/2,syy+sh/2,c.pegIncl??-6); x.globalAlpha*=clamp(ps*3); x.translate(sxx+sw/2,syy+sh/2); x.scale(Math.max(0.01,e),Math.max(0.01,e)); x.translate(-sxx-sw/2,-syy-sh/2);
        crtFrame(x,sxx,syy,sw,sh,{fill:P.acc,stroke:P.dark,bw:bw*0.7,r:(+c.radio||6)*u,style:'offset',shadow:c.sombra!==false,u}); crtText(x,LS,sxx+(sw-LS.w)/2,syy+(sh-LS.h)/2,'c',{txt:P.dark,acc:P.dark},null,c); x.restore(); } }
    x.restore(); return {x0:X-bw,y0:Y-bw,x1:X+fw+bw,y1:Y+gh}; },
  cartel_palabra(x,W,H,t,c,P,R,u){ const size=(+c.tam||80)*u, pad=(+c.pad||26)*u, L=crtLayout(x,c.texto,size,W*(+c.maxW||50)/100,c,{upper:c.mayus!==false}), w=L.w+pad*2.2, h=L.h+pad*1.3, {x:X,y:Y}=place(W,H,c,w,h,60);
    x.save(); crtTilt(x,X+w/2,Y+h/2,c.inclina??-6); crtFrame(x,X,Y,w,h,crtBoxO(c,P,u,{fill:P.acc,stroke:P.dark,style:c.borde||'offset',bw:(+c.bw||8)*u})); crtText(x,L,X+(w-L.w)/2,Y+(h-L.h)/2,'c',{txt:P.dark,acc:c.colores==='mios'?(c.cAcc2||'#FFFFFF'):'#FFFFFF'},R,c); x.restore();
    return {x0:X,y0:Y,x1:X+w,y1:Y+h}; },
  cartel_paso(x,W,H,t,c,P,R,u,measure=false){
    if(c.composition==='together'||c.composition==='reveal'){
      const lines=String(c.serie||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(lines.length) return crtSteps(x,W,H,t,c,P,R,u,lines);
    }
    const size=(+c.tam||58)*u, pad=(+c.pad||26)*u, maxW=W*(+c.maxW||55)/100, lista=c.modo==='lista', n=String(c.num??1);
    if(lista){ const LN=crtLayout(x,'#'+n,size*1.15,maxW,c,{upper:false}), L=crtLayout(x,c.texto,size,maxW,c), dash=size*0.9, w=pad+LN.w+dash+L.w+pad, h=Math.max(LN.h,L.h)+pad*1.4, {x:X,y:Y}=place(W,H,c,w,h,60);
      if(measure) return {X,Y,w,h};
      x.save(); crtTilt(x,X+w/2,Y+h/2,+c.inclina||0); if(R.cont<1){ x.globalAlpha*=clamp(R.cont*2); x.translate(X,Y); x.scale(lerp(0.9,1,R.cont),1); x.translate(-X,-Y); }
      crtFrame(x,X,Y,w,h,crtBoxO(c,P,u)); crtText(x,LN,X+pad,Y+(h-LN.h)/2,'l',{txt:P.acc,acc:P.acc},R.lab,c);
      x.save(); x.strokeStyle=P.acc; x.lineWidth=size*0.07; x.lineCap='round'; const dy=Y+h/2; x.beginPath(); x.moveTo(X+pad+LN.w+dash*0.2,dy); x.lineTo(X+pad+LN.w+dash*0.2+dash*0.55*clamp(R.cont*1.5),dy); x.stroke(); x.restore();
      crtText(x,L,X+pad+LN.w+dash,Y+(h-L.h)/2,'l',{txt:P.txt,acc:P.acc},R,c); x.restore(); return {x0:X,y0:Y,x1:X+w,y1:Y+h}; }
    const LB=crtLayout(x,`${c.prefijo||'PASO'} ${n}`,size*0.42,maxW,c,{upper:true,weight:800,ls:12}), L=crtLayout(x,c.texto,size,maxW,c), LN=crtLayout(x,n,size*1.5,W,c,{upper:false});
    const bh=Math.max(LB.h+size*0.15+L.h+pad*2, LN.h+pad*1.2), bs=Math.max(bh,LN.w+pad*1.6), w=bs+pad*0.6+pad+Math.max(LB.w,L.w)+pad, {x:X,y:Y}=place(W,H,c,w,bh,60);
    if(measure) return {X,Y,w,h:bh};
    x.save(); crtTilt(x,X+w/2,Y+bh/2,+c.inclina||0); const ce=R.cont;
    x.save(); if(ce<1){ const s=Math.max(0.01,easeOutBack(clamp(ce*1.2))); x.translate(X+bs/2,Y+bh/2); x.scale(s,s); x.translate(-X-bs/2,-Y-bh/2); }
    crtFrame(x,X,Y,bs,bh,{fill:P.acc,stroke:P.dark,bw:(+c.bw||0)*u,r:(+c.radio||14)*u,style:c.borde||'none',shadow:c.sombra!==false,u}); crtText(x,LN,X+(bs-LN.w)/2,Y+(bh-LN.h)/2,'c',{txt:P.dark,acc:P.dark},null,c); x.restore();
    const bx=X+bs+pad*0.6, bw2=w-bs-pad*0.6; x.save(); if(ce<1){ x.globalAlpha*=clamp(ce*1.6-0.2); x.translate(bx,0); x.scale(lerp(0.85,1,ce),1); x.translate(-bx,0); }
    crtFrame(x,bx,Y,bw2,bh,crtBoxO(c,P,u)); crtText(x,LB,bx+pad,Y+pad,'l',{txt:P.acc,acc:P.acc},R.lab,c); crtText(x,L,bx+pad,Y+pad+LB.h+size*0.15,'l',{txt:P.txt,acc:P.acc},R,c); x.restore();
    x.restore(); return {x0:X,y0:Y,x1:X+w,y1:Y+bh}; },
  cartel_antes(x,W,H,t,c,P,R,u){ const size=(+c.tam||50)*u, pad=(+c.pad||26)*u, vert=H>W, maxW=vert?W*0.8:W*(+c.maxW||36)/100;
    const LA=crtLayout(x,c.etiqueta1||'ANTES',size*0.44,maxW,c,{upper:true,weight:800,ls:12}), LB=crtLayout(x,c.etiqueta2||'DESPUÉS',size*0.44,maxW,c,{upper:true,weight:800,ls:12});
    const TA=crtLayout(x,c.texto1,size,maxW,c), TB=crtLayout(x,c.texto2,size,maxW,c), gap=size*1.4;
    const wA=Math.max(LA.w,TA.w)+pad*2, wB=Math.max(LB.w,TB.w)+pad*2, hh=Math.max(LA.h+TA.h,LB.h+TB.h)+size*0.15+pad*2, w=vert?Math.max(wA,wB):wA+gap+wB, h=vert?hh*2+gap:hh, {x:X,y:Y}=place(W,H,c,w,h,60);
    const box=(bx,by,bw2,LL,TT,on,qq,Rt)=>{ x.save(); if(qq<1){ x.globalAlpha*=clamp(qq*2); x.translate(bx+bw2/2,by+hh/2); const s=lerp(0.85,1,qq); x.scale(s,s); x.translate(-bx-bw2/2,-by-hh/2); }
      crtFrame(x,bx,by,bw2,hh,crtBoxO(c,P,u,{stroke:on?P.acc:rgba(P.mute,0.6),style:on?(c.borde&&c.borde!=='none'?c.borde:'solid'):'solid',bw:(+c.bw||5)*u*(on?1:0.6)}));
      crtText(x,LL,bx+pad,by+pad,'l',{txt:on?P.acc:P.mute,acc:P.acc},Rt,c); crtText(x,TT,bx+pad,by+pad+LL.h+size*0.15,'l',{txt:on?P.txt:mix(P.txt,P.box,0.25),acc:P.acc},Rt,c); x.restore(); };
    const aX=X+(vert?(w-wA)/2:0), aY=Y, bX=vert?X+(w-wB)/2:X+wA+gap, bY=vert?Y+hh+gap:Y;
    box(aX,aY,wA,LA,TA,false,R.cont,R.one); box(bX,bY,wB,LB,TB,true,R.cont2,R);
    const ap=clamp(R.cont*1.4-0.3); if(ap>0){ x.save(); x.globalAlpha*=ap; x.strokeStyle=P.acc; x.lineWidth=size*0.14; x.lineCap='round'; x.lineJoin='round'; x.beginPath();
      if(vert){ const cx=X+w/2, cy=Y+hh+gap/2; x.moveTo(cx-size*0.35,cy-size*0.18); x.lineTo(cx,cy+size*0.18); x.lineTo(cx+size*0.35,cy-size*0.18); }
      else { const cx=X+wA+gap/2, cy=Y+hh/2; x.moveTo(cx-size*0.18,cy-size*0.38); x.lineTo(cx+size*0.18,cy); x.lineTo(cx-size*0.18,cy+size*0.38); } x.stroke(); x.restore(); }
    return {x0:X,y0:Y,x1:X+w,y1:Y+h}; },
  cartel_cita(x,W,H,t,c,P,R,u){ const size=(+c.tam||52)*u, pad=(+c.pad||34)*u, maxW=W*(+c.maxW||55)/100, L=crtLayout(x,c.texto,size,maxW,c,{weight:c.peso||800}), LA=crtLayout(x,c.autor,size*0.5,maxW,c,{weight:700,upper:false});
    const hasA=!!crtPlain(c.autor).trim(), q=size*1.6, w=pad*2+Math.max(L.w,hasA?LA.w:0)+q*0.35, h=pad*1.3+q*0.35+L.h+(hasA?LA.h+size*0.35:0)+pad, {x:X,y:Y}=place(W,H,c,w,h,60);
    x.save(); crtTilt(x,X+w/2,Y+h/2,+c.inclina||0); if(R.cont<1){ x.globalAlpha*=clamp(R.cont*2); x.translate(X+w/2,Y+h/2); const s=lerp(0.94,1,R.cont); x.scale(s,s); x.translate(-X-w/2,-Y-h/2); }
    crtFrame(x,X,Y,w,h,crtBoxO(c,P,u)); x.fillStyle=P.acc; x.font=`900 ${q}px Georgia, "Times New Roman", serif`; x.textBaseline='top'; x.textAlign='left'; x.fillText('“',X+pad*0.6,Y+pad*0.2);
    const tx=X+pad+q*0.35, ty=Y+pad*1.3+q*0.3; crtText(x,L,tx,ty,'l',{txt:P.txt,acc:P.acc},R,c);
    if(hasA){ x.save(); x.fillStyle=P.acc; x.fillRect(tx,ty+L.h+size*0.22,size*0.6,size*0.06); x.restore(); crtText(x,LA,tx+size*0.8,ty+L.h+size*0.05,'l',{txt:P.mute,acc:P.acc},R.lab,c); }
    x.restore(); return {x0:X,y0:Y,x1:X+w,y1:Y+h}; },
  cartel_sub(x,W,H,t,c,P,R,u){ const size=(+c.tam||70)*u, pad=size*0.22, maxW=W*(+c.maxW||80)/100, L=crtLayout(x,c.texto,size,maxW,c,{upper:c.mayus}), w=L.w+pad*2, h=L.h+pad*1.2, {x:X,y:Y}=place(W,H,c,w,h,60);
    x.save(); crtTilt(x,X+w/2,Y+h/2,+c.inclina||0);
    if(c.placa) crtFrame(x,X,Y,w,h,{fill:rgba(P.box,clamp((c.opac??70)/100)),r:(+c.radio||14)*u,style:'none',shadow:false,u});
    const hi=(x2,txt,px,ly,acc,ww)=>{ if(!acc) return; const tw=ww??x2.measureText(txt).width; x2.save(); x2.shadowColor='transparent'; x2.fillStyle=P.acc; rr(x2,px-size*0.08,ly-size*0.82,tw+size*0.16,size*1.0,size*0.12); x2.fill(); x2.restore(); };
    x.save(); crtTextSh(x,c,u,!c.placa); if(c.contorno!==false){ /* contorno oscuro para leer sobre cualquier video */ }
    crtText(x,L,X+pad,Y+pad*0.6,'c',{txt:P.txt,acc:c.colores==='mios'?(c.cDark||'#111111'):P.dark,under:hi},R,c); x.restore();
    x.restore(); return {x0:X,y0:Y,x1:X+w,y1:Y+h}; }
};
// ---------- tiempos y animación ----------
const crtA = c=>clamp(+c.aLen||0.6,0.15,3);
const crtDur = c=>Math.max(1.2,+c.dur||4);
const crtMode = (c,out)=>{ const i=aInOf(c), o=aOutOf(c), a=out?(o!=='own'?o:(i!=='own'?i:CRT_MOT[c.kind])):(i!=='own'?i:CRT_MOT[c.kind]); return a||'pop'; };
// fases: q = 0→1 al entrar (1→0 al salir); los textos de «máquina de escribir» necesitan tiempo para leerse
function crtPhase(c,t){ const D=crtDur(c), A=crtA(c), mi=crtMode(c,false), mo=crtMode(c,true), Ai=CRT_TEXTMODES[mi]?Math.min(D*0.45,Math.max(A,A*1.8)):A, Ao=CRT_TEXTMODES[mo]?Math.min(D*0.3,A):A;
  if(t<Ai) return {mode:mi,q:clamp(t/Ai),A:Ai,out:false}; if(t>D-Ao) return {mode:mo,q:clamp((D-t)/Ao),A:Ao,out:true}; return {mode:mi,q:1,A:Ai,out:false}; }
function crtSteps(x,W,H,t,c,P,R,u,lines){
  const gap=20*u;
  const rows=lines.map((texto,i)=>{
    const row={...c,composition:'single',num:(+c.num||0)+i,texto,inclina:0};
    return {row,...CRT_KINDS.cartel_paso(x,W,H,t,row,P,R,u,true)};
  });
  const width=rows.reduce((w,r)=>Math.max(w,r.w),0);
  const height=rows.reduce((h,r)=>h+r.h+gap,-gap);
  const scale=Math.min(1,W*.88/width,H*.84/height);
  const w=width*scale,h=height*scale,{x:X,y:Y}=place(W,H,c,w,h,60);
  const interval=c.composition==='reveal'?Math.min(+c.stepDelay||.6,crtDur(c)*.58/Math.max(1,rows.length-1)):0;
  x.save();
  crtTilt(x,X+w/2,Y+h/2,+c.inclina||0);
  x.translate(X,Y); x.scale(scale,scale);
  for(const [i,r] of rows.entries()){
    const entry=i&&interval?easeIO(clamp((t-interval*i)/Math.min(.3,interval))):1;
    if(entry>0){
      x.save();
      x.globalAlpha*=entry;
      x.translate(-r.X,-r.Y+(1-entry)*gap);
      CRT_KINDS.cartel_paso(x,W,H,t,r.row,P,R,u);
      x.restore();
    }
    x.translate(0,r.h+gap);
  }
  x.restore();
  return {x0:X,y0:Y,x1:X+w,y1:Y+h};
}
function crtDraw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const D=crtDur(c); if(t<0||t>D+1e-6) return; const u=unitOf(W,H)*(+c.scale||1), P=crtPal(c), fn=CRT_KINDS[c.kind]||CRT_KINDS.cartel_consejo;
  const ph=crtPhase(c,t), cur=p=>animCurve(c,p), txtMode=CRT_TEXTMODES[ph.mode];
  c._lowC=c.kind!=='cartel_sub'&&crtContrast(P.txt,P.box)<3.5;   // ayuda de lectura: sombra en el texto si hay poco contraste
  // revelado: cont = la caja/banda (rápida), q = el texto; lab = la etiqueta (antes del texto); line = subrayado del capítulo (después)
  const q=ph.q, R=txtMode&&q<1?{mode:ph.mode,q:clamp((q-0.18)/0.82),curve:cur}:{mode:'all',q:1};
  R.cont=txtMode&&q<1?cur(clamp(q/0.35)):1; R.cont2=txtMode&&q<1?cur(clamp((q-0.25)/0.4)):1; R.lab=txtMode&&q<1?{mode:ph.mode,q:clamp(q/0.5),curve:cur}:null; R.two=txtMode&&q<1?{mode:ph.mode,q:clamp((q-0.45)/0.55),curve:cur}:null; R.one=R.lab;
  R.line=ph.out?(txtMode?q:1):clamp((t-ph.A*0.6)/0.7); R.q=ph.out?q:Math.min(1,t/Math.max(0.3,ph.A*1.6));
  if(txtMode||q>=1){ ctx.save(); fn(ctx,W,H,t,c,P,R,u); ctx.restore(); return; }
  // animaciones de bloque (deslizar, escalar, pop, elástico, botar, giro 3D, desenfoque, barrido, glitch, partido): el cartel entero
  const o=animOff(W,H,2), ox=o.getContext('2d'); ox.setTransform(1,0,0,1,0,0); ox.clearRect(0,0,W,H); const B=fn(ox,W,H,t,c,P,{mode:'all',q:1,cont:1,cont2:1,lab:null,two:null,one:null,line:R.line,q2:1,qq:R.q},u)||{x0:0,y0:0,x1:W,y1:H};
  animComposite(ctx,o,W,H,Object.assign({},c,{aDir:c.aDir||(ph.mode==='slide'?'l':'u')}),ph.mode,q,B,t); }
// todos los tipos comparten el resto de la definición
const CRT_COMMON_F = [{k:'h_txt',t:'h',label:'Texto'}];
const crtStyleF = (o={})=>[{k:'h_est',t:'h',label:'Estilo'},
  {k:'colores',t:'select',label:'Colores',rerender:true,opts:[['tema','Los del tema (por defecto «Amarillo»)'],['mios','Los míos']]},
  {k:'cBox',t:'color',label:'Caja',show:c=>c.colores==='mios'},{k:'cText',t:'color',label:'Texto',show:c=>c.colores==='mios'},{k:'cAcc',t:'color',label:'Acento (*palabras*)',show:c=>c.colores==='mios'},
  {k:'cBorder',t:'color',label:'Borde',show:c=>c.colores==='mios'},{k:'cDark',t:'color',label:'Texto sobre el acento',show:c=>c.colores==='mios'},
  ...(o.noBorder?[]:[{k:'borde',t:'select',label:'Borde',opts:CRT_BORDERS},{k:'bw',t:'range',label:'Grosor del borde',min:0,max:30,step:1,unit:' px'}]),
  {k:'radio',t:'range',label:'Esquinas (0 = rectas)',min:0,max:60,step:1,unit:' px'},{k:'opac',t:'range',label:'Opacidad de la caja',min:0,max:100,step:1,unit:' %'},
  {k:'sombra',t:'check',label:'Sombra'},{k:'inclina',t:'range',label:'Inclinación',min:-15,max:15,step:0.5,unit:'°'},
  {k:'h_tip',t:'h',label:'Letra y tamaño'},{k:'fuente',t:'select',label:'Fuente (incluida)',opts:CRT_FONTS.map(f=>[f,f])},{k:'fuenteLibre',t:'text',label:'…u otra fuente instalada (nombre exacto)'},
  {k:'peso',t:'select',label:'Grosor de la letra',opts:[['900','Black (900)'],['800','ExtraBold (800)'],['700','Bold (700)']]},{k:'tam',t:'range',label:'Tamaño del texto',min:16,max:200,step:1,unit:' px'},
  {k:'maxW',t:'range',label:'Ancho máximo (salta de línea)',min:15,max:95,step:1,unit:' %'},{k:'pad',t:'range',label:'Relleno',min:4,max:90,step:1,unit:' px'},
  {k:'espLetras',t:'range',label:'Espacio entre letras',min:-5,max:30,step:1,unit:' %'},{k:'interlinea',t:'range',label:'Altura de línea',min:0.8,max:1.6,step:0.02},
  ...(o.noUpper?[]:[{k:'mayus',t:'check',label:'Todo en mayúsculas'}]),
  {k:'legible',t:'check',label:'Ayuda de lectura (sombra/placa si hay poco contraste)'},
  {k:'h_t',t:'h',label:'Tiempo'},{k:'dur',t:'range',label:'Tiempo en pantalla',min:1.5,max:15,step:0.5,unit:' s'},{k:'reposo',t:'check',label:'Movimiento suave mientras está quieto'}];
const CRT_DEF = {colores:'tema', cBox:'#141519', cText:'#FFFFFF', cAcc:'#FFD400', cBorder:'#FFD400', cDark:'#111111', borde:'none', bw:6, radio:14, opac:94, sombra:true, inclina:0,
  fuente:'Montserrat', fuenteLibre:'', peso:'900', tam:64, maxW:55, pad:30, espLetras:0, interlinea:1.08, mayus:false, legible:true, dur:4, reposo:false, tema:'amarillo', aIn:'own', aOut:'own', aEase:'snappy', aLen:0.6};
function crtEl(kind,label,hint,fields,defs,extra){ ELEMENTS[kind]=Object.assign({label, tab:'carteles', hint, nativeAnim:true, noLayout:['font','card','fxSize','fxGlow'],
  obsHint:'Para OBS: el cartel sale centrado; muévelo y escálalo en OBS. «Siempre visible» lo deja fijo.', persistable:false,
  defaults:Object.assign({},CRT_DEF,defs), fields:[...CRT_COMMON_F,...fields],
  sounds:[['in','Entrada','in','whoosh'],['out','Salida','click','swoosh']],
  dur:c=>crtDur(c), cues:c=>[['in',0.02],['out',Math.max(0.05,crtDur(c)-crtA(c))]], draw:crtDraw, still:c=>Math.max(0.1,crtDur(c)-crtA(c)-0.15),
  idle:c=>c.reposo?[crtPhase(c,0).A+0.2,crtDur(c)-crtA(c)-0.1]:[0,0], bboxT:null,
  resolve(c){ c.font=(c.fuenteLibre||'').trim()||c.fuente||'Montserrat'; },
  name:c=>`Cartel_${label.replace(/[^a-z0-9áéíóúñ]+/gi,'')}_${crtPlain(c.texto||c.texto1||c.etiqueta||'').slice(0,24)}` }, extra||{}); }
crtEl('cartel_consejo','Consejo','Caja oscura con barra de acento a la izquierda, etiqueta pequeña («MI CONSEJO») y titular grande. *Palabras entre asteriscos* = color de acento.',
  [{k:'etiqueta',t:'text',label:'Etiqueta'},{k:'texto',t:'area',label:'Titular (*acento*)',rows:3},...crtStyleF()],{etiqueta:'MI CONSEJO',texto:'*No actualices* todavía',maxW:50,tam:78});
crtEl('cartel_capitulo','Capítulo','Banda ancha inclinada (−3°) con «PARTE 2 DE 7», un título enorme y un subrayado discontinuo que se dibuja. {n} y {t} = número y total.',
  [{k:'etiqueta',t:'text',label:'Etiqueta ({n} = número, {t} = total)'},{k:'num',t:'number',label:'Número',min:0,max:999},{k:'total',t:'number',label:'Total',min:0,max:999},{k:'texto',t:'area',label:'Título (*acento*)',rows:2},
   {k:'linea',t:'check',label:'Subrayado discontinuo que se dibuja'},{k:'anchoMin',t:'range',label:'Ancho mínimo de la banda',min:0,max:95,step:1,unit:' %'},
   {k:'serie',t:'area',label:'Serie (un título por línea) para «Exportar serie numerada»',rows:4},...crtStyleF()],
  {etiqueta:'PARTE {n} DE {t}',num:2,total:7,texto:'LO QUE ARREGLA',linea:true,anchoMin:0,mayus:true,inclina:-3,maxW:75,radio:4,serie:'Introducción\nLo que rompe\nLo que arregla'});
crtEl('cartel_dato','Dato grande','Caja negra inclinada con borde de acento y un dato enorme («8 AÑOS») + una caja más pequeña debajo con el contexto.',
  [{k:'texto',t:'area',label:'Dato (*acento*)',rows:2},{k:'texto2',t:'area',label:'Texto de abajo (*acento*)',rows:2},{k:'inclina2',t:'range',label:'Inclinación de la caja pequeña',min:-15,max:15,step:0.5,unit:'°'},...crtStyleF()],
  {texto:'8 AÑOS',texto2:'ROCKSTAR NO QUIERE ESPERAR TANTO',inclina:-4,inclina2:2,borde:'solid',bw:7,radio:6,mayus:true,opac:96,maxW:60});
crtEl('cartel_noticia','Noticia / Foco','Marco de acento alrededor de tu imagen o clip, con la fuente debajo («OUTPUT LAG · 30/11/2026»), esquinas que señalan una zona, pegatina inclinada y oscurecer alrededor. En el video el hueco queda TRANSPARENTE para tu clip.',
  [{k:'fuenteTxt',t:'text',label:'Fuente / pie (*acento*)'},{k:'img_foto',t:'image',label:'Imagen (solo vista previa)'},{k:'imgVideo',t:'check',label:'Meter la imagen también en el video (si no, hueco transparente)'},
   {k:'marcoW',t:'range',label:'Ancho del marco',min:20,max:90,step:1,unit:' %'},{k:'marcoH',t:'range',label:'Alto del marco',min:20,max:85,step:1,unit:' %'},
   {k:'corchetes',t:'check',label:'Esquinas que señalan una zona',rerender:true},{k:'zx',t:'range',label:'Zona: X',min:0,max:90,step:1,unit:' %',show:c=>c.corchetes},{k:'zy',t:'range',label:'Zona: Y',min:0,max:90,step:1,unit:' %',show:c=>c.corchetes},
   {k:'zw',t:'range',label:'Zona: ancho',min:5,max:100,step:1,unit:' %',show:c=>c.corchetes},{k:'zh',t:'range',label:'Zona: alto',min:5,max:100,step:1,unit:' %',show:c=>c.corchetes},
   {k:'pegatina',t:'check',label:'Pegatina inclinada',rerender:true},{k:'pegTxt',t:'text',label:'Texto de la pegatina',show:c=>c.pegatina},{k:'pegIncl',t:'range',label:'Inclinación de la pegatina',min:-20,max:20,step:0.5,unit:'°',show:c=>c.pegatina},
   {k:'oscurecer',t:'check',label:'Oscurecer alrededor del marco (pantalla completa)',rerender:true},{k:'dim',t:'range',label:'Oscuridad',min:10,max:90,step:1,unit:' %',show:c=>c.oscurecer},...crtStyleF({noUpper:true})],
  {fuenteTxt:'OUTPUT LAG · 30/11/2026',imgVideo:false,marcoW:62,marcoH:58,corchetes:true,zx:55,zy:28,zw:32,zh:34,pegatina:true,pegTxt:'= AMPLIAR EL JUEGO',pegIncl:-6,oscurecer:false,dim:55,borde:'solid',bw:8,radio:6,tam:46,pad:16},
  {fullIf:c=>!!c.oscurecer, usesPhoto:()=>false});
crtEl('cartel_palabra','Palabra clave','Pegatina inclinada con una palabra o frase corta («¡OJO!»).',
  [{k:'texto',t:'area',label:'Palabra (*acento*)',rows:2},...crtStyleF()],{texto:'¡OJO!',tam:90,inclina:-6,borde:'offset',bw:8,radio:10,mayus:true,maxW:50});
crtEl('cartel_paso','Paso / Lista','Escribe una línea por paso en Serie. Exportar video los reúne según la composición. Exportar serie numerada crea archivos separados.',
  [{k:'composition',t:'select',label:'Composición',opts:[['single','Un paso'],['together','Todos juntos'],['reveal','Aparecen uno a uno']]},
   {k:'stepDelay',t:'range',label:'Intervalo máximo',min:.1,max:3,step:.1,unit:' s',show:c=>c.composition==='reveal',hint:'Se ajusta a la duración para que aparezcan todos.'},
   {k:'modo',t:'select',label:'Formato',rerender:true,opts:[['paso','PASO 1 + número grande'],['lista','#3 — texto (lista)']]},{k:'prefijo',t:'text',label:'Palabra antes del número',show:c=>c.modo!=='lista'},
   {k:'num',t:'number',label:'Número inicial',min:0,max:999},{k:'texto',t:'area',label:'Texto (*acento*)',rows:3,show:c=>!c.composition||c.composition==='single'},{k:'serie',t:'area',label:'Serie (un texto por línea) para «Exportar serie numerada»',rows:4},...crtStyleF()],
  {composition:'single',stepDelay:.6,modo:'paso',prefijo:'PASO',num:1,texto:'Abre los *ajustes* del juego',tam:64,serie:'Abre los ajustes\nBaja la calidad de sombras\nReinicia el juego'});
crtEl('cartel_antes','Antes / Después','Dos cajas: la de «antes» apagada y la de «después» con el acento, con una flecha entre medias (en vertical, una encima de otra).',
  [{k:'etiqueta1',t:'text',label:'Etiqueta 1'},{k:'texto1',t:'area',label:'Antes (*acento*)',rows:2},{k:'etiqueta2',t:'text',label:'Etiqueta 2'},{k:'texto2',t:'area',label:'Después (*acento*)',rows:2},...crtStyleF()],
  {etiqueta1:'ANTES',texto1:'45 FPS y tirones',etiqueta2:'DESPUÉS',texto2:'*90 FPS* estables',tam:58,maxW:36,borde:'solid',bw:5});
crtEl('cartel_cita','Cita','Comillas grandes de acento, la frase y el autor debajo.',
  [{k:'texto',t:'area',label:'Cita (*acento*)',rows:3},{k:'autor',t:'text',label:'Autor'},...crtStyleF({noUpper:true})],{texto:'Esto *no es* un parche,\nes otro juego',autor:'— Choky',tam:60,peso:'800'});
crtEl('cartel_sub','Subtítulo destacado','Subtítulo grande (sin caja) con las *palabras clave* resaltadas en el color de acento. Sombra de lectura automática; placa opcional.',
  [{k:'texto',t:'area',label:'Subtítulo (*acento*)',rows:3},{k:'placa',t:'check',label:'Placa oscura detrás'},...crtStyleF({noBorder:true})],{texto:'Esto *lo cambia todo*',tam:72,maxW:80,placa:false,opac:70,mayus:true,sombra:false});
// Los diseños editoriales usan las mismas cajas, fuentes y animaciones que los demás carteles.
function crtEditorialFit(x,W,H,c,w,h,draw){
  const factor=Math.min(1,W*.92/w,H*.86/h), bw=w*factor, bh=h*factor;
  const {x:X,y:Y}=place(W,H,c,bw,bh,60);
  x.save(); crtTilt(x,X+bw/2,Y+bh/2,+c.inclina||0); x.translate(X,Y); x.scale(factor,factor);
  draw();
  x.restore();
  return {x0:X,y0:Y,x1:X+bw,y1:Y+bh};
}
function crtEditorialPhoto(x,image,X,Y,w,h,c,u){
  if(!image) return;
  const radius=Math.min((+c.radio||0)*u,w/2,h/2);
  x.save(); x.beginPath(); x.roundRect(X,Y,w,h,radius); x.clip();
  const scale=c.fotoAjuste==='contain'?Math.min(w/image.width,h/image.height):Math.max(w/image.width,h/image.height);
  const bw=image.width*scale,bh=image.height*scale,focus=(c.fotoFoco??50)/100;
  x.drawImage(image,X+(w-bw)*(c.fotoAjuste==='contain'?.5:focus),Y+(h-bh)/2,bw,bh);
  x.restore();
}
function crtEditorialText(x,c,size,w,lead=.45){
  const label=crtLayout(x,c.etiqueta,size*lead,w,c,{upper:true,weight:800,ls:8});
  const title=crtLayout(x,c.texto,size,w,c,{weight:c.peso||900});
  const note=crtPlain(c.fuenteTxt).trim()?crtLayout(x,c.fuenteTxt,size*.48,w,c,{upper:false,weight:700}):null;
  return {label,title,note};
}
CRT_KINDS.cartel_titular=(x,W,H,t,c,P,R,u)=>{
  const w=W*(+c.maxW||76)/100, pad=Math.min((+c.pad||30)*u,w*.11,H*.09), size=(+c.tam||72)*u;
  const photo=crtNewsImage(c), horizontal=photo&&W>=H*1.2, photoW=horizontal?w*.31:w-2*pad;
  const textW=Math.max(1,w-2*pad-(horizontal?photoW+pad:0));
  const {label,title,note}=crtEditorialText(x,c,size,textW-pad*.65);
  const tag=label.h+pad*.55, textH=tag+title.h+pad+(note?note.h+pad*.6:0);
  const photoH=photo?Math.min(H*.32,photoW*.58):0;
  const h=pad*2+(horizontal?Math.max(textH,photoH):textH+(photoH?photoH+pad:0));
  return crtEditorialFit(x,W,H,c,w,h,()=>{
    crtFrame(x,0,0,w,h,crtBoxO(c,P,u));
    x.fillStyle=P.acc; x.fillRect(0,0,pad*.23,h);
    x.save(); x.globalAlpha*=R.cont; x.fillRect(pad,pad,label.w+pad*.65,tag); x.restore();
    crtText(x,label,pad*1.3,pad+pad*.27,'l',{txt:P.dark,acc:P.dark},R.lab,c);
    const y=pad+tag+pad*.6;
    crtText(x,title,pad,y,'l',P,R,c);
    if(note) crtText(x,note,pad,y+title.h+pad*.68,'l',{txt:P.mute,acc:P.acc},R.two,c);
    if(photo){
      x.save(); x.globalAlpha*=R.cont2;
      crtEditorialPhoto(x,photo,horizontal?w-pad-photoW:pad,horizontal?(h-photoH)/2:h-pad-photoH,photoW,photoH,c,u);
      x.restore();
    }
  });
};
CRT_KINDS.cartel_destino=(x,W,H,t,c,P,R,u)=>{
  const w=W*(+c.maxW||65)/100, pad=Math.min((+c.pad||30)*u,w*.11,H*.09), size=(+c.tam||68)*u;
  const photo=crtNewsImage(c), photoH=photo?Math.min(H*.44,w*(W>=H?.43:.56)):0;
  const {label,title,note}=crtEditorialText(x,c,size,w-2*pad,.39);
  const rule=pad*.12, h=photoH+pad*2+label.h+title.h+pad*.95+(note?note.h+pad*.55:0);
  return crtEditorialFit(x,W,H,c,w,h,()=>{
    crtFrame(x,0,0,w,h,crtBoxO(c,P,u));
    if(photo){
      x.save(); x.globalAlpha*=R.cont;
      crtEditorialPhoto(x,photo,pad*.45,pad*.45,w-pad*.9,photoH-pad*.45,c,u); x.restore();
    }
    const y=photoH+pad;
    x.fillStyle=P.acc; x.fillRect(pad,y,w*.13,rule);
    crtText(x,label,pad,y+pad*.45,'l',{txt:P.acc,acc:P.acc},R.lab,c);
    crtText(x,title,pad,y+pad*.95+label.h,'l',P,R,c);
    if(note) crtText(x,note,pad,y+pad*1.5+label.h+title.h,'l',{txt:P.mute,acc:P.acc},R.two,c);
  });
};
CRT_KINDS.cartel_balance=(x,W,H,t,c,P,R,u)=>{
  const w=W*(+c.maxW||79)/100, pad=Math.min((+c.pad||30)*u,w*.1,H*.09), size=(+c.tam||54)*u, stack=H>W*1.12;
  const gap=pad*.65, column=stack?w:(w-gap)/2, textW=Math.max(1,column-2*pad);
  const heading=crtLayout(x,c.texto,size*.85,w,c);
  const labels=[c.etiqueta1,c.etiqueta2].map(s=>crtLayout(x,s,size*.48,textW,c,{upper:true,weight:800,ls:6}));
  const bodies=[c.texto1,c.texto2].map(s=>crtLayout(x,s,size*.8,textW,c,{upper:false,weight:700}));
  const tops=labels.map((label,i)=>pad*2.65+label.h+bodies[i].h);
  const top=heading.h+pad*.65, height=Math.max(...tops), h=top+(stack?tops[0]+gap+tops[1]:height);
  return crtEditorialFit(x,W,H,c,w,h,()=>{
    crtText(x,heading,0,0,'l',{txt:P.txt,acc:P.acc},R.lab,c);
    for(let i=0;i<2;i++){
      const bx=stack?0:i*(column+gap), by=top+(stack&&i?tops[0]+gap:0), bh=stack?tops[i]:height;
      const color=i?P.mute:P.acc;
      x.save(); x.globalAlpha*=i?R.cont2:R.cont;
      crtFrame(x,bx,by,column,bh,crtBoxO(c,P,u,{stroke:color}));
      x.fillStyle=color; x.fillRect(bx+pad,by+pad,pad*.6,pad*.1);
      crtText(x,labels[i],bx+pad,by+pad*1.35,'l',{txt:color,acc:P.acc},R.lab,c);
      crtText(x,bodies[i],bx+pad,by+pad*1.65+labels[i].h,'l',P,i?R:R.one,c);
      x.restore();
    }
  });
};
const crtEditorialFields=label=>[
  {k:'etiqueta',t:'text',label:'Etiqueta'},
  {k:'texto',t:'area',label,rows:3},
  {k:'fuenteTxt',t:'text',label:'Pie o fuente'},
  {k:'img_foto',t:'image',label:'Imagen opcional'},
  {k:'fotoAjuste',t:'select',label:'Encuadre',opts:[['cover','Llenar marco'],['contain','Imagen completa']],show:c=>!!c.img_foto},
  {k:'fotoFoco',t:'range',label:'Foco horizontal',min:0,max:100,step:1,unit:' %',show:c=>!!c.img_foto&&c.fotoAjuste!=='contain'},
  ...crtStyleF()
];
Object.assign(CRT_MOT,{cartel_titular:'wipe',cartel_destino:'fade',cartel_balance:'slide'});
crtEl('cartel_titular','Titular editorial','Etiqueta, titular y fuente con imagen opcional. La fotografía baja debajo del texto en vertical.',
  crtEditorialFields('Titular (*acento*)'),{etiqueta:'ACTUALIDAD',texto:'La nueva medida entra en vigor el lunes',fuenteTxt:'FUENTE · COMUNICADO OFICIAL',
    tam:72,maxW:76,dur:5,fotoAjuste:'cover',fotoFoco:50,colores:'mios',cAcc:'#ff6473',cBox:'#191822',borde:'solid',bw:2});
crtEl('cartel_destino','Destino','Tarjeta de viaje con espacio para una fotografía, nombre del lugar y un dato práctico.',
  crtEditorialFields('Destino (*acento*)'),{etiqueta:'RUTA DEL PACÍFICO',texto:'Mirador *Punta del Sol*',fuenteTxt:'Llegada recomendada · 07:30',
    tam:68,maxW:65,dur:5,fotoAjuste:'cover',fotoFoco:50,colores:'mios',cAcc:'#7cdfc6',cBox:'#14272d',radio:20});
crtEl('cartel_balance','Pros y contras','Dos tarjetas equilibradas que se apilan en vertical y conservan sus textos editables.',
  [{k:'texto',t:'text',label:'Tema de la comparación'},{k:'etiqueta1',t:'text',label:'Etiqueta a favor'},
   {k:'texto1',t:'area',label:'A favor (*acento*)',rows:3},{k:'etiqueta2',t:'text',label:'Etiqueta en contra'},
   {k:'texto2',t:'area',label:'En contra (*acento*)',rows:3},...crtStyleF()],
  {texto:'Balance de la prueba',etiqueta1:'A FAVOR',texto1:'*Rápido* de configurar\nBuen manejo del color',
    etiqueta2:'EN CONTRA',texto2:'Requiere una carpeta dedicada\nMás espacio de disco',tam:56,maxW:79,dur:6,borde:'solid',bw:3});
const CRT_KINDS_LIST = Object.keys(CRT_KINDS);
// avisos de lectura: contraste y tiempo para leer (< 3 s)
function crtWarn(c){ const P=crtPal(c), m=[], wds=crtPlain([c.texto,c.texto1,c.texto2,c.etiqueta].filter(Boolean).join(' ')).split(/\s+/).filter(Boolean).length, read=0.6+wds/3.3, D=crtDur(c)-2*crtA(c);
  const pairs=c.kind==='cartel_sub'?(c.placa?[[P.txt,P.box]]:[]):c.kind==='cartel_palabra'?[[P.dark,P.acc]]:c.kind==='cartel_capitulo'?[[P.dark,P.acc]]:[[P.txt,P.box],[P.acc,P.box]];
  const bad=pairs.map(([a,b])=>crtContrast(a,b)).filter(r=>r<3.5); if(bad.length) m.push(`Poco contraste (${bad[0].toFixed(1)}:1): se leerá mal. Cambia los colores o deja marcada la ayuda de lectura.`);
  if(read>D+0.2) m.push(`Con ${wds} palabras hacen falta unos ${read.toFixed(1)} s para leerlo y está quieto ${Math.max(0,D).toFixed(1)} s: súbele el tiempo en pantalla o acórtalo.`);
  if(c.kind==='cartel_noticia'&&!c.oscurecer&&!c.imgVideo) m.push('En el video el interior del marco es transparente: pon tu clip debajo en Premiere.');
  return m.join(' '); }
