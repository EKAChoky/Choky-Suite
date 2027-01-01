// Superposiciones Canvas originales. Ningún efecto lee el lienzo ni necesita texturas externas.
const CINE_TRANSITIONS=[['none','Ninguna'],['fade','Fundido'],...ANIM_IN.filter(([id])=>['slide','wipe','scale'].includes(id))];
const cineRange=(k,label,min,max,step,unit='')=>({k,label,t:'range',min,max,step,unit});
const cineSelect=(k,label,opts)=>({k,label,t:'select',opts});
const cineDuration=c=>clamp(Number(c.dur)||2,.4,12);
const cineAngle=cineRange('cineAngle','Dirección',-180,180,5,'°');
const cineGlow=cineRange('cineGlow','Brillo',0,100,5,' %');
const cineSpeed=cineRange('cineSpeed','Velocidad',.25,4,.05,'×');
const cineOpacity=cineRange('cineOpacity','Opacidad',0,100,5,' %');
const cineEntry=(id,label)=>({...cineSelect(id,label,CINE_TRANSITIONS),show:c=>!ambientLoop(c)});
const cineTime=(id,label,mode)=>({...cineRange(id,label,.05,2,.05,' s'),show:c=>!ambientLoop(c)&&c[mode]!=='none'});
const cineTransitionFields=[
  cineEntry('cineIn','Entrada'),cineTime('cineInTime','Tiempo de entrada','cineIn'),
  cineEntry('cineOut','Salida'),cineTime('cineOutTime','Tiempo de salida','cineOut'),
  {...cineSelect('aEase','Curva',ANIM_EASE),show:c=>!ambientLoop(c)&&(c.cineIn!=='none'||c.cineOut!=='none')},
  {...cineSelect('aDir','Dirección de entrada y salida',ANIM_DIR),
    show:c=>!ambientLoop(c)&&['slide','wipe'].some(id=>id===c.cineIn||id===c.cineOut)}
];
const cineWrap=n=>((n%1)+1)%1;
const cineColor=(c,alpha,fallback)=>c.fxCol||(c.tema&&c.tema!=='none'?fxCol(c,alpha):fallback);

function cineInput(c){
  const key=c.img_cineSource;
  if(c.kind!=='fx_vhs_crt'||c.cineMode!=='source'||!key) return null;
  // La composición usa una imagen fija aunque se seleccione una imagen animada.
  return (Object.hasOwn(ASSET_ANIM,key)?ASSET_ANIM[key]?.frames[0]:null)||
    (Object.hasOwn(ASSET_IMGS,key)?ASSET_IMGS[key]:null);
}

function cineDef(key,label,hint,fallback,painter,{loop=true,fields=[],defaults={}}={}){
  fxDef(key,label,hint,{
    dur:3,fxCol:'',cineOpacity:85,cineSpeed:1,cineAngle:0,cineGlow:60,
    cineIn:'fade',cineOut:'fade',cineInTime:.25,cineOutTime:.35,aEase:'smooth',...defaults
  },[],(ctx,W,H,t,c,alpha,D,u)=>{
    const seamless=ambientLoop(c);
    const time=seamless?cineWrap(t/D)*D:t;
    const speed=clamp(Number(c.cineSpeed)||1,.25,4);
    const phase=rate=>seamless?time/D*Math.max(1,Math.round(D*rate*speed)):time*rate*speed;
    const opacity=clamp((c.cineOpacity??85)/100), glow=clamp((c.cineGlow??60)/100);
    const source=cineInput(c);
    const s={W,H,u,time,D,phase,opacity,glow,source,seamless,
      x:W*clamp((c.fxX??50)/100),y:H*clamp((c.fxY??50)/100),
      angle:(c.cineAngle||0)*Math.PI/180,scale:fxS(c),intensity:fxK(c),color:cineColor(c,alpha,fallback)};
    if(source) cineSourceBand(ctx,s,0,H);
    if(!opacity) return;
    const paint=()=>{
      ctx.save();
      ctx.globalAlpha*=opacity;
      painter(ctx,c,s);
      ctx.restore();
    };
    const enter=c.cineIn==='none'?0:Math.min(D*.49,clamp(c.cineInTime??.25,.05,2));
    const exit=c.cineOut==='none'?0:Math.min(D*.49,clamp(c.cineOutTime??.35,.05,2));
    const bounds={x0:0,y0:0,x1:W,y1:H};
    if(!seamless&&enter&&t<enter) animComposite(ctx,null,W,H,c,c.cineIn,t/enter,bounds,t,paint);
    else if(!seamless&&exit&&t>D-exit) animComposite(ctx,null,W,H,c,c.cineOut,(D-t)/exit,bounds,t,paint);
    else paint();
  },{
    ambientLoop:loop,cinematic:true,nativeAnim:true,streamMOV:true,dur:cineDuration,
    resolve(c){ if(c.cineMode!=='source') delete c.img_cineSource; },
    fields:[...FX_COMMON.map(field=>field.k==='fxCol'?{...field,autoColor:c=>cineColor(c,true,fallback)}:field),
      cineOpacity,cineSpeed,...fields,...(loop?[FX_LOOP]:[]),...cineTransitionFields],
    name:()=>`Efecto_${key.slice(3)}`
  });
}

function cineEllipse(ctx,x,y,w,h,stops){
  if(w<.01||h<.01) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [at,color,a] of stops) g.addColorStop(at,rgba(color,clamp(a)));
  ctx.fillStyle=g;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

function cineFlare(ctx,c,s){
  const {W,H,x,y,angle,scale,glow,color,intensity}=s;
  const focus=Math.min(W,H)*scale;
  const travel=Math.sin(s.phase(.3)*TAU);
  const flicker=(.72+.28*Math.sin(s.phase(.72)*TAU+.6))*intensity;
  const shift=travel*focus*.19;
  const reach=Math.hypot(W,H)*.68*scale;
  ctx.translate(x,y); ctx.rotate(angle);
  cineEllipse(ctx,shift,0,reach,focus*(.018+.024*glow),[[0,color,.66*flicker],[.35,color,.31*flicker],[1,color,0]]);
  cineEllipse(ctx,shift,0,reach*.82,focus*.009,[[0,'#ffffff',.87*flicker],[.15,color,.63*flicker],[1,color,0]]);
  cineEllipse(ctx,shift,0,focus*.17,focus*.085,[[0,'#ffffff',flicker],[.22,color,.72*flicker],[1,color,0]]);
  cineEllipse(ctx,shift,0,focus*(.23+.12*glow),focus*.19,[[0,color,.33*glow*flicker],[1,color,0]]);
  for(let i=1;i<=5;i++){
    const ghost=focus*(.022+i*.007), x2=(i-3.1)*focus*.19-shift*i*.44;
    const y2=(i%2?.012:-.015)*focus, tint=i%3===0?'#ed7fc9':color;
    cineEllipse(ctx,x2,y2,ghost*1.75,ghost,[[0,tint,.04*flicker],[.63,tint,.06*flicker],[.8,tint,.18*flicker],[1,tint,0]]);
  }
}

function cineShockwave(ctx,c,s){
  const {x,y,angle,scale,glow,color,u,intensity,time,D}=s;
  const phase=clamp(time/D);
  const travel=1-Math.pow(1-phase,clamp((c.cineSpeed||1)*1.55,.4,6.2));
  const radius=Math.min(s.W,s.H)*(.022+.78*travel)*scale;
  const life=Math.pow(1-phase,.68)*intensity;
  ctx.translate(x,y); ctx.rotate(angle); ctx.scale(1,.72);
  const alpha=ctx.globalAlpha, width=Math.max(u,(1-phase)*7*u*scale);
  for(let i=0;i<3;i++){
    const r=radius*(1-i*.12), power=life/(1+i*.7);
    ctx.beginPath(); ctx.arc(0,0,r,0,TAU);
    if(glow){
      ctx.strokeStyle=color; ctx.lineWidth=width*(2+4*glow);
      ctx.globalAlpha=alpha*clamp(power*.25*glow); ctx.stroke();
    }
    ctx.lineWidth=width*(i?.65:1);
    ctx.strokeStyle=i?color:'#fbfaff';
    ctx.globalAlpha=alpha*clamp(power*.83); ctx.stroke();
  }
  ctx.globalAlpha=alpha;
  for(let i=0;i<28;i++){
    const a=TAU*hr(i,32), r=radius*(1+.13*hr(i,35)), k=(1-phase)*(.25+.65*hr(i,36));
    ctx.strokeStyle=rgba(color,clamp(k*life));
    ctx.lineWidth=1.4*u*scale;
    ctx.beginPath(); ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
    ctx.lineTo(Math.cos(a)*(r+11*u*scale),Math.sin(a)*(r+11*u*scale)); ctx.stroke();
  }
}

// Recorte centrado de origen. Las bandas toman muestras de la imagen fija, nunca del video debajo del clip en el NLE.
function cineSourceBand(ctx,{W,H,source},y,h,dx=0,stretch=0){
  const rate=Math.max(W/source.width,H/source.height);
  const w0=W/rate, h0=H/rate, x0=(source.width-w0)/2, y0=(source.height-h0)/2;
  ctx.drawImage(source,x0,y0+y/rate,w0,h/rate,dx+stretch,y,W-2*stretch,h);
}

function cineTape(ctx,c,s){
  const {W,H,u,color,phase,source,scale,intensity}=s;
  const crt=c.cineSignal==='crt', direction=c.cineReverse?-1:1;
  const roll=cineWrap(phase(.37)*direction);
  const pulse=.55+.45*Math.cos(phase(1.3)*TAU);
  const alpha=ctx.globalAlpha;
  const rows=crt?32:24, bandH=H/rows;
  if(source){
    for(let i=0;i<rows;i++){
      const center=(i+.5)/rows, delta=Math.abs(center-roll);
      const distance=Math.min(delta,1-delta);
      const tear=Math.max(0,1-distance*(crt?16:10));
      const dx=direction*W*scale*intensity*(.022*tear*Math.sin(i*1.9+phase(1.1)*TAU)+.009*Math.sin(i*.7+phase(.8)*TAU));
      ctx.globalAlpha=alpha*clamp(.72*intensity);
      cineSourceBand(ctx,s,i*bandH,bandH,dx,crt?W*.017*(2*center-1)**2:0);
    }
  }
  ctx.globalAlpha=alpha;
  const spacing=Math.max(2,H/480,3.8*u*scale);
  const screenY=roll*spacing;
  ctx.fillStyle=rgba('#0c0c17',clamp((crt?.28:.16)*intensity));
  for(let i=-1;i<=Math.ceil(H/spacing);i++) ctx.fillRect(0,screenY+i*spacing,W,Math.max(.5,spacing*.28));
  const band=H*(crt?.19:.13)*scale;
  for(const y of [(roll-1)*H,roll*H,(roll+1)*H]){
    const gradient=ctx.createLinearGradient(0,y-band/2,0,y+band/2);
    gradient.addColorStop(0,rgba(color,0));
    gradient.addColorStop(.42,rgba(color,clamp(.24*pulse*intensity)));
    gradient.addColorStop(.55,rgba(crt?'#f4fffe':'#f4a4dd',clamp(.2*intensity)));
    gradient.addColorStop(1,rgba(color,0));
    ctx.fillStyle=gradient; ctx.fillRect(0,y-band/2,W,band);
  }
  for(let i=0;i<(crt?22:56);i++){
    const depth=cineWrap(hr(i,42)+direction*roll), w=W*(.004+hr(i,43)**3*.10)*scale;
    const x=W*cineWrap(hr(i,45)+.09*Math.sin(phase(.8)*TAU+i));
    const flicker=(.5+.5*Math.sin(i+phase(.95)*TAU))**2;
    ctx.fillStyle=rgba(i%4===0?'#ffd6fa':color,clamp(.66*intensity*flicker));
    ctx.fillRect(x,depth*H,w,Math.max(.55,u*(crt?.7:1.8)));
  }
  if(crt){
    const v=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.24,W/2,H/2,Math.hypot(W,H)*.52);
    v.addColorStop(0,rgba('#101019',0)); v.addColorStop(1,rgba('#101019',clamp(.51*intensity)));
    ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
  }
}

const CINE_GRAIN_TILE=112, CINE_GRAIN_FRAMES=8;
let cineGrainTiles;
const cineGrainPatterns=new WeakMap();
function cinePatterns(ctx){
  if(!cineGrainTiles){
    cineGrainTiles=Array.from({length:CINE_GRAIN_FRAMES},(_,frame)=>{
      const cv=new OffscreenCanvas(CINE_GRAIN_TILE,CINE_GRAIN_TILE), x=cv.getContext('2d');
      const tile=x.createImageData(cv.width,cv.height), pixels=tile.data;
      let seed=frame+43891;
      for(let i=0;i<pixels.length;i+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const tone=seed&128?255:0;
        pixels[i]=pixels[i+1]=pixels[i+2]=tone;
        pixels[i+3]=(seed>>>25)*.72;
      }
      x.putImageData(tile,0,0);
      return cv;
    });
  }
  let patterns=cineGrainPatterns.get(ctx);
  if(!patterns){
    patterns=cineGrainTiles.map(tile=>ctx.createPattern(tile,'repeat'));
    cineGrainPatterns.set(ctx,patterns);
  }
  return patterns;
}

function cineFilm(ctx,c,s){
  const {W,H,u,scale,angle,phase,intensity,color}=s;
  const fraction=phase(3)*CINE_GRAIN_FRAMES, frame=Math.floor(fraction), f=fraction-frame;
  const patterns=cinePatterns(ctx), density=clamp((c.cineGrain??55)/100)*intensity;
  const alpha=ctx.globalAlpha;
  const grainSize=Math.max(.55,1.55*u*scale);
  for(const [index,weight] of [[frame,1-f],[frame+1,f]]){
    if(weight<=0) continue;
    const pattern=patterns[index%CINE_GRAIN_FRAMES];
    pattern.setTransform(new DOMMatrix().translate(
      31*Math.sin(phase(.61)*TAU),31*Math.cos(phase(.43)*TAU)).scale(grainSize));
    ctx.globalAlpha=alpha*clamp(density*weight);
    ctx.fillStyle=pattern; ctx.fillRect(0,0,W,H);
  }
  const scratches=Math.round(clamp((c.cineScratches??40)/100)*13);
  ctx.globalAlpha=alpha;
  for(let i=0;i<scratches;i++){
    const drift=Math.sin(phase(.36)*TAU+i), x=(hr(i,57)+.036*drift)*W;
    const y=H*(hr(i,58)*1.2-.1+.22*Math.cos(phase(.57)*TAU+i));
    const age=(.5+.5*Math.cos(phase(.7)*TAU+i*1.51))**3;
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle);
    ctx.lineWidth=Math.max(.65,(1+hr(i,61))*u*scale);
    ctx.strokeStyle=rgba(i%3===0?'#282322':color,clamp(age*.64*intensity));
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.quadraticCurveTo(2*u*drift,H*.17,(.5-hr(i,60))*15*u,H*(.08+.55*hr(i,62)));
    ctx.stroke(); ctx.restore();
  }
}

function cineRays(ctx,c,s){
  const {x,y,W,H,color,angle,scale,intensity,phase,glow}=s;
  const reach=Math.hypot(W,H)*.92*scale, aperture=(c.cineSpread??48)*Math.PI/180;
  ctx.translate(x,y);
  ctx.rotate(angle+.11*Math.sin(phase(.23)*TAU));
  for(let i=0;i<9;i++){
    const aim=(hr(i,72)-.5)*aperture+.09*Math.sin(phase(.41)*TAU+i);
    const power=(.55+.45*Math.cos(phase(.67)*TAU+i*.53))*intensity;
    const length=reach*(.61+.39*hr(i,73));
    const width=length*aperture*(.07+.12*hr(i,74));
    ctx.save(); ctx.rotate(aim);
    const g=ctx.createLinearGradient(0,0,length,0);
    g.addColorStop(0,rgba('#ffffff',clamp(.42*power)));
    g.addColorStop(.26,rgba(color,clamp(.29*power)));
    g.addColorStop(1,rgba(color,0));
    ctx.fillStyle=g;
    for(const [spread,softness] of [[1,.4+glow*.18],[.59,.55],[.24,.42]]){
      ctx.save(); ctx.globalAlpha*=softness;
      ctx.beginPath(); ctx.moveTo(0,0);
      ctx.quadraticCurveTo(length*.68,-width*.14*spread,length,-width*.5*spread);
      ctx.lineTo(length,width*.5*spread);
      ctx.quadraticCurveTo(length*.68,width*.14*spread,0,0);
      ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  const r=Math.min(W,H)*.14*scale;
  cineEllipse(ctx,0,0,r,r*.92,[[0,'#ffffff',.52*intensity],[.31,color,.37*intensity],[1,color,0]]);
}

function cineArcs(ctx,c,s){
  const {W,H,x,y,angle,color,phase,u,scale,glow,intensity}=s;
  const length=Math.min(W,H)*.61*scale;
  const variation=phase(1.7)*TAU, pulse=.65+.26*Math.sin(phase(3.1)*TAU)+.09*Math.cos(phase(4.4)*TAU);
  const count=Math.round(c.cineBranches??4), points=[];
  ctx.translate(x,y); ctx.rotate(angle);
  ctx.lineJoin=ctx.lineCap='round';
  const primary=new Path2D(), branches=new Path2D();
  for(let i=0;i<=22;i++){
    const p=i/22, px=length*p;
    const py=length*Math.sin(Math.PI*p)*(.059*Math.sin(variation+i*1.34)+.033*Math.cos(variation*2+i*2.7)+.037*(hr(i,69)-.5));
    points.push([px,py]);
    if(i) primary.lineTo(px,py);
    else primary.moveTo(px,py);
  }
  for(let i=0;i<count;i++){
    const index=3+Math.floor(hr(i,81)*16), [px,py]=points[index];
    const dx=length*(.06+hr(i,86)*.13), dy=length*(i%2?-1:1)*(.052+.082*hr(i,83));
    branches.moveTo(px,py);
    for(let j=1;j<=6;j++){
      const p=j/6;
      branches.lineTo(px+p*dx,py+p*dy+Math.sin(p*11+variation+i)*length*.016);
    }
    const r=length*.01*(.3+pulse);
    cineEllipse(ctx,px+dx,py+dy,r*2.7,r*2.7,[[0,color,.52*glow*pulse],[1,color,0]]);
  }
  for(const [path,strength] of [[primary,1],[branches,.56]]){
    if(glow){
      ctx.strokeStyle=rgba(color,clamp(.31*intensity*pulse*glow));
      ctx.lineWidth=u*scale*strength*(4+12*glow); ctx.stroke(path);
    }
    ctx.strokeStyle=rgba(color,clamp(.91*intensity*pulse));
    ctx.lineWidth=u*scale*strength*4.3; ctx.stroke(path);
    ctx.strokeStyle=rgba('#fcfaff',clamp(intensity*pulse));
    ctx.lineWidth=Math.max(.5,u*scale*strength*1.5); ctx.stroke(path);
  }
}

cineDef('fx_anamorphic','Destello anamórfico','Rayo óptico con núcleo y reflejos de lente. Superposición con alfa.', '#8ed4ff',cineFlare,
  {fields:[...FX_POS,cineAngle,cineGlow]});
cineDef('fx_shockwave','Onda expansiva','Pulso de luz y anillos en expansión. El alfa conserva el fondo y la onda queda encima.', '#aaddff',cineShockwave,
  {loop:false,fields:[...FX_POS,cineAngle,cineGlow],defaults:{dur:1.5,cineInTime:.10,cineOutTime:.3}});
cineDef('fx_vhs_crt','Interferencia VHS / CRT','Bandas de señal, barrido y estática. La composición procesa una imagen fija elegida en Choky.', '#78e5e1',cineTape,
  {defaults:{cineMode:'overlay',cineSignal:'vhs',cineReverse:false},fields:[
    cineSelect('cineSignal','Señal',[['vhs','VHS'],['crt','CRT']]),
    cineSelect('cineMode','Salida',[['overlay','Superposición transparente'],['source','Composición con mi imagen fija']]),
    {k:'img_cineSource',t:'image',label:'Imagen fija que se exportará',maxPx:1920,show:c=>c.cineMode==='source'},
    {k:'cineReverse',t:'check',label:'Invertir dirección del barrido'}
  ]});
cineDef('fx_film_grain','Grano de cine y rayas','Ruido monocromático y rayas animadas en una capa con alfa.', '#f1d8af',cineFilm,
  {defaults:{cineGrain:55,cineScratches:40},fields:[cineRange('cineGrain','Densidad del grano',0,100,5,' %'),
    cineRange('cineScratches','Cantidad de rayas',0,100,5,' %'),{...cineAngle,label:'Inclinación de las rayas'}]});
cineDef('fx_light_rays','Haces de luz','Conos de luz con bordes suaves. El origen y la dirección se pueden ajustar.', '#ffe0a1',cineRays,
  {defaults:{cineAngle:39,fxX:22,fxY:18,cineSpread:48},fields:[...FX_POS,cineAngle,cineGlow,cineRange('cineSpread','Apertura',10,130,2,'°')]});
cineDef('fx_electric','Arcos eléctricos','Descarga ramificada con núcleo y halo. Superposición con alfa.', '#839dff',cineArcs,
  {defaults:{fxX:23,fxY:46,cineBranches:4},fields:[...FX_POS,cineAngle,cineGlow,cineRange('cineBranches','Ramificaciones',0,8,1)]});
const CINE_KINDS=['fx_anamorphic','fx_shockwave','fx_vhs_crt','fx_film_grain','fx_light_rays','fx_electric'];
