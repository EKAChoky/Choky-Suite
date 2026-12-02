// ---------- v4.4 (M4): TEMAS PROPIOS (editor de temas, sin tocar código) ----------
// Un tema propio se guarda como datos sencillos (u) y se convierte en una entrada normal de THEMES con utBuild(u), así funciona en
// todas las pestañas, exportaciones, Lista, OBS y Temas dinámicos (el .html de OBS lleva el mismo código + tus temas + sus imágenes).
// Partículas: biblioteca (UT_PARTS) o TUS imágenes PNG (forma 'img:<clave>'). Fondos animados: los de FX_BACK (+ gradient, waves, bokeh, grid).
const UT_PARTS = { chispas:['Chispas',{shape:'spark',motion:'burst'}], confeti:['Confeti',{shape:'confetti',motion:'burst',gravity:1.1}], estrellas:['Estrellas',{shape:'star5',motion:'burst'}],
  nieve:['Nieve',{shape:'snow',motion:'fall',spin:0.6}], hojas:['Hojas',{shape:'maple',motion:'fall',spin:1.4}], corazones:['Corazones',{shape:'heart',motion:'rise'}],
  burbujas:['Burbujas',{shape:'bubble',motion:'rise'}], notas:['Notas musicales',{type:'note'}], pixeles:['Píxeles',{shape:'pixelstar',motion:'burst'}],
  rayos:['Rayos',{shape:'bolt',motion:'burst'}], humo:['Humo',{shape:'smoke',motion:'rise'}], destellos:['Destellos',{type:'sparkle'}], monedas:['Monedas',{shape:'coin',motion:'burst',gravity:1}],
  globos:['Globos',{shape:'balloon',motion:'rise'}], ninguna:['Ninguna',null] };
const UT_BACKS = [['none','Ninguno'],['gradient','Degradado que respira'],['waves','Ondas'],['bokeh','Bokeh (luces desenfocadas)'],['grid','Rejilla retro'],['rays','Rayos de luz'],['sun','Sol'],['fog','Niebla'],['rings','Anillos al golpe']];
const UT_DEF = {name:'Mi tema', card0:'#111214', c1:'#3A2A6E', c2:'#14102A', acc:'#FFD400', ink:'#FFFFFF', mute:'#D8D4E8', done:'#FFD400', doneTxt:'#111111',
  border:'solid', o1:'#FFD400', o2:'#7B5EF8', bw:4, glow:true, glowK:100, g1:'#FFD400', g2:'#7B5EF8', bg:'gradient',
  part:'chispas', pImg:'', pMotion:'auto', pCount:16, pSize:1, pSpeed:1, pc1:'#FFD400', pc2:'#FFFFFF', pc3:'#7B5EF8',
  sIn:'whoosh', sClick:'mouse', sBell:'bell', font:'Montserrat', motion:'own', borde:'solid'};
// forma de partícula con tu imagen (la imagen está en ASSET_IMGS[clave]; s = escala como el resto de SHAPES)
function utImgShape(k){ const key='img:'+k; if(SHAPES[key]) return key;
  SHAPES[key]=(ctx,s,col,p)=>{ const im=imgOf(k); if(!im||!im.width) return; const d=22*s, r=Math.min(d/im.width,d/im.height); ctx.drawImage(im,-im.width*r/2,-im.height*r/2,im.width*r,im.height*r); }; return key; }
// datos del editor → tema completo
function utBuild(u0){ const u=Object.assign({},UT_DEF,u0||{}), acc=u.acc, ps=[];
  const lib=UT_PARTS[u.part]&&UT_PARTS[u.part][1], cols=[u.pc1,u.pc2,u.pc3].filter(Boolean), cnt=clamp(+u.pCount||16,1,60), sz=clamp(+u.pSize||1,0.3,3), spd=clamp(+u.pSpeed||1,0.25,3);
  if(u.part==='imagen'&&u.pImg){ ps.push({shape:utImgShape(u.pImg),motion:u.pMotion!=='auto'?u.pMotion:'burst',count:cnt,size:sz,life:1.6/spd,speed:spd,spin:0.8,colors:cols}); }
  else if(lib){ const p=Object.assign({},lib,{count:cnt,size:sz,life:(lib.motion==='rise'||lib.motion==='fall'?2.4:1.4)/spd,speed:spd,colors:cols}); if(u.pMotion!=='auto'&&p.shape) p.motion=u.pMotion; ps.push(p); }
  return {label:u.name||'Mi tema', group:'mios', user:true, swatch:[u.card0,u.c1,acc,u.c2], card0:u.card0, grad:[[0,u.c1],[1,u.c2]], grad2:[[0,acc],[0.45,u.c1],[1,u.c2]], gradDir:'v', sweep:0.8,
    ink:u.ink, mute:u.mute, flash:acc, done:u.done||acc, doneTxt:u.doneTxt||'#111111',
    outline:u.border==='none'?undefined:[u.o1||acc,u.o2||u.c1,u.o1||acc], neon:u.border==='neon', rgb:u.border==='rgb', outlineW:u.border==='none'?undefined:clamp(+u.bw||4,1,16),
    glow:[u.g1||acc,u.g2||u.c1], glowK:clamp((+u.glowK||0)/100,0,2), sun:[acc,u.c1,u.c2], fx:{fog:u.c1},
    back:[...(u.glow?['glow']:[]),...(u.bg&&u.bg!=='none'?[u.bg]:[])], particles:ps,
    sounds:{in:u.sIn||'whoosh',click:u.sClick||'mouse',bell:u.sBell||'bell'}, font:u.font||undefined, motion:u.motion&&u.motion!=='own'?u.motion:undefined, borde:u.borde}; }
// registra (o vuelve a registrar) los temas propios en THEMES; devuelve la lista de ids
function utRegister(list){ const ids=[]; Object.keys(THEMES).filter(k=>THEMES[k]&&THEMES[k].user&&!(k in (list||{}))).forEach(k=>delete THEMES[k]);
  if(!THEME_GROUPS.some(g=>g[0]==='mios')) THEME_GROUPS.unshift(['mios','Mis temas']);
  Object.entries(list||{}).forEach(([id,u])=>{ THEMES[id]=utBuild(u); ids.push(id); }); return ids; }
// ---------- fondos animados nuevos (detrás del elemento; e = intensidad) ----------
Object.assign(FX_BACK, {
  gradient(ctx,T,G,e){ const {cx,cy,cardW,cardH,t}=G, R=Math.max(cardW,cardH)*0.75; [0,1].forEach(j=>{ const a=t*0.5+j*Math.PI, ox=Math.cos(a)*cardW*0.25, oy=Math.sin(a*1.3)*cardH*0.35;
      const col=j?((T.grad&&T.grad[0]&&T.grad[0][1])||T.flash):T.flash, g=ctx.createRadialGradient(cx+ox,cy+oy,0,cx+ox,cy+oy,R); g.addColorStop(0,rgba(col,0.42*e)); g.addColorStop(1,rgba(col,0));
      ctx.fillStyle=g; ctx.fillRect(cx+ox-R,cy+oy-R,2*R,2*R); }); },
  waves(ctx,T,G,e){ const {cx,cy,cardW,cardH,k,t}=G, W2=cardW*0.9+cardH, cols=T.glow||[T.flash,T.flash]; ctx.save(); ctx.lineCap='round';
    for(let j=0;j<3;j++){ ctx.beginPath(); for(let i=0;i<=40;i++){ const xx=cx-W2+2*W2*i/40, fall=Math.sin(Math.PI*i/40); const yy=cy+cardH*(0.15+j*0.18)+Math.sin(i*0.45+t*(1.6+j*0.4)+j)*cardH*0.22*fall; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy); }
      ctx.strokeStyle=rgba(cols[j%cols.length],(0.5-j*0.12)*e); ctx.lineWidth=(5-j)*k; ctx.stroke(); } ctx.restore(); },
  bokeh(ctx,T,G,e){ const {cx,cy,cardW,cardH,t}=G, cols=[...(T.glow||[]),T.flash].filter(Boolean);
    for(let j=0;j<12;j++){ const u1=hr(j,31), u2=hr(j,32), u3=hr(j,33), px=cx+(u1-0.5)*(cardW+cardH*1.6)+Math.sin(t*0.4+u3*6)*cardH*0.2, py=cy+(u2-0.5)*cardH*2+Math.cos(t*0.35+u1*6)*cardH*0.15, R=cardH*(0.18+0.3*u3);
      const g=ctx.createRadialGradient(px,py,0,px,py,R), col=cols[j%cols.length]; g.addColorStop(0,rgba(col,0.32*e)); g.addColorStop(0.7,rgba(col,0.18*e)); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(px,py,R,0,TAU); ctx.fill(); } },
  grid(ctx,T,G,e){ const {cx,y,cardW,cardH,k,t}=G, top=y+cardH*0.55, H2=cardH*1.1, W2=cardW*0.75+cardH, col=(T.outline&&T.outline[0])||T.flash; ctx.save();
    const g=ctx.createLinearGradient(0,top,0,top+H2); g.addColorStop(0,rgba(col,0.55*e)); g.addColorStop(1,rgba(col,0)); ctx.strokeStyle=g; ctx.lineWidth=2*k;
    for(let i=-8;i<=8;i++){ ctx.beginPath(); ctx.moveTo(cx+i*W2/8*0.35,top); ctx.lineTo(cx+i*W2/8,top+H2); ctx.stroke(); }
    for(let j=0;j<7;j++){ const f=((j+(t*0.6)%1)/7), yy=top+H2*f*f; ctx.beginPath(); ctx.moveTo(cx-W2*(0.35+0.65*f*f),yy); ctx.lineTo(cx+W2*(0.35+0.65*f*f),yy); ctx.stroke(); } ctx.restore(); } });
// formas nuevas de la biblioteca: rayo y humo
Object.assign(SHAPES, {
  bolt(ctx,s,col){ ctx.fillStyle=col; poly(ctx,[[2,-11],[-5,1],[0,1],[-2,11],[6,-2],[1,-2],[4,-11]],s); ctx.fill(); },
  smoke(ctx,s,col,p){ const a=clamp(1-(p.age||0)/2.6)*0.55, r=(6+(p.age||0)*5)*s; const g=ctx.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0,rgba(col,a)); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fill(); } });
