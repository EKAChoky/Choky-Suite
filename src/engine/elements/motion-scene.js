// Formato editable independiente del reloj y del tamaño de salida.
const MOTION_FONTS = ['Inter','Montserrat','Poppins','Rajdhani','Roboto','Orbitron'];
const MOTION_TYPES = {text:'Texto', card:'Tarjeta de imagen', number:'Cifra', group:'Contenedor'};
const MOTION_MAX = 48;
const MOTION_ENTRANCES = ['none','fade','glitch','wobble','slide','scale','pop','elastic','bounce','blur','wipe'];
const MOTION_ENTRANCE_CONFIG = {aEase:'smooth',aDir:'u',aInt:100};
const motionTimingCache = new WeakMap();
const motionLayoutCache = new WeakMap();
const motionTextCache = new WeakMap();
const motionNumberFormats = Array.from({length:7},(_,digits)=>new Intl.NumberFormat('es',{
  minimumFractionDigits:digits, maximumFractionDigits:digits
}));

function motionNode(id,type,parent=null){
  const base={id,type,parent,x:10,y:12,w:36,h:22,entrance:'none',delay:0,entryDuration:.6};
  const typography={font:'Inter',size:42,weight:700,color:'',align:'left'};
  if(type==='group') return {...base,w:58,h:48,axis:'column',gap:16,pad:20,align:'stretch',justify:'start',fill:''};
  if(type==='card') return {...base,w:32,h:54,title:'Título de la imagen',subtitle:'Contexto breve',top:'#32264f',bottom:'#171326',border:'#a98ad6',stroke:1,radius:20,shade:85};
  if(type==='number') return {...base,...typography,size:72,value:0,countFrom:0,countDuration:1.2,countEnabled:false,decimals:0,percent:false,prefix:'',suffix:''};
  return {...base,...typography,text:'Escribe un título',wordColors:{}};
}

function motionDefault(){
  return {version:1,nodes:[
    {...motionNode('heading','text'),x:7,y:9,w:84,h:15,text:'Una historia en datos',size:58,wordColors:{3:'#d9ba89'}},
    {...motionNode('details','group'),x:7,y:31,w:46,h:54,pad:0,gap:8},
    {...motionNode('metric','number','details'),h:34,value:72.5,decimals:1,percent:true,color:'#d9ba89'},
    {...motionNode('caption','text','details'),h:42,text:'Escribe aquí el contexto de tu cifra.',size:32,weight:500},
    {...motionNode('cover','card'),x:58,y:29,w:35,h:57,title:'Imagen de portada',subtitle:'Añade una foto y su contexto'}
  ]};
}
const MOTION_DEFAULT = motionDefault();

function motionScene(c){
  return c.motion?.version===1 && Array.isArray(c.motion.nodes) ? c.motion : MOTION_DEFAULT;
}

function motionLayout(scene,width){
  const previous=motionLayoutCache.get(scene);
  if(previous?.width===width) return previous;
  const siblings=new Map(), byId=new Map(), boxes=[];
  for(const node of scene.nodes.slice(0,MOTION_MAX)){
    if(!siblings.has(node.parent)) siblings.set(node.parent,[]);
    siblings.get(node.parent).push(node);
  }
  function place(node,x,y,w,h,depth){
    if(depth>MOTION_MAX||w<=0||h<=0||byId.has(node.id)) return;
    // El marco vinculado cabe también en la celda asignada por un contenedor.
    if(node.type==='card'&&node.frameRatio>0&&(node.lockRatio||node.imageFit==='native')){
      const fw=Math.min(w,h*node.frameRatio), fh=fw/node.frameRatio;
      if(depth){ x+=(w-fw)/2; y+=(h-fh)/2; }
      w=fw; h=fh;
    }
    const box={node,x,y,w,h,depth};
    boxes.push(box);
    byId.set(node.id,box);
    const children=siblings.get(node.id);
    if(node.type!=='group'||!children?.length) return;
    const pad=Math.min(Math.max(0,node.pad),Math.min(w,h)*.45);
    const horizontal=node.axis==='row', innerW=w-2*pad, innerH=h-2*pad;
    const main=horizontal?innerW:innerH, cross=horizontal?innerH:innerW;
    let gap=Math.min(Math.max(0,node.gap),main/Math.max(2,children.length*2));
    const sizes=children.map(child=>main*(horizontal?child.w:child.h)/100);
    const sum=sizes.reduce((a,b)=>a+b,0);
    const gaps=children.length-1;
    const free=Math.max(0,main-gap*gaps);
    const ratio=sum>0?Math.min(1,free/sum):1;
    const remainder=Math.max(0,free-sum*ratio);
    const spread=node.justify==='space'&&gaps>0;
    if(spread) gap+=remainder/gaps;
    let cursor=pad+(node.justify==='center'?remainder/2:node.justify==='end'?remainder:0);
    for(let i=0;i<children.length;i++){
      const child=children[i], size=sizes[i]*ratio;
      const other=node.align==='stretch'?cross:cross*(horizontal?child.h:child.w)/100;
      const offset=pad+(node.align==='center'?(cross-other)/2:node.align==='end'?cross-other:0);
      place(child,x+(horizontal?cursor:offset),y+(horizontal?offset:cursor),
        horizontal?size:other,horizontal?other:size,depth+1);
      cursor+=size+gap;
    }
  }
  for(const node of siblings.get(null)||[]) place(node,width*node.x/100,720*node.y/100,width*node.w/100,720*node.h/100,0);
  const roots=[];
  for(const box of boxes){
    const parent=byId.get(box.node.parent);
    if(parent) (parent.children??=[]).push(box);
    else roots.push(box);
  }
  const result={width,height:720,boxes,byId,roots};
  motionLayoutCache.set(scene,result);
  return result;
}

function motionText(ctx,n,box,text,colors,baseColor){
  const {x,y,w,h}=box, size=Math.max(8,n.size), lineHeight=size*1.2;
  const font=MOTION_FONTS.includes(n.font)?n.font:'Inter';
  ctx.font=`${n.weight} ${size}px "${font}", sans-serif`;
  let plan=motionTextCache.get(n);
  if(!plan||plan.w!==w||plan.text!==text||plan.font!==ctx.font||plan.fontStatus!==(typeof document==='undefined'?'':document.fonts?.status)){
    const lines=[];
    let line=[], lineWidth=0, word=0;
    const push=()=>{ lines.push({items:line,width:lineWidth}); line=[]; lineWidth=0; };
    for(const token of String(text||'').match(/\n|[^\S\n]+|\S+/g)||[]){
      if(token==='\n'){ push(); continue; }
      const space=/^\s/.test(token);
      if(space&&!line.length) continue;
      const width=ctx.measureText(token).width;
      if(!space&&line.length&&lineWidth+width>w) push();
      line.push({text:token,width,word:space?-1:word++});
      lineWidth+=width;
    }
    push();
    plan={w,text,font:ctx.font,fontStatus:typeof document==='undefined'?'':document.fonts?.status,lines};
    motionTextCache.set(n,plan);
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.textAlign='left'; ctx.textBaseline='top';
  for(let i=0;i<plan.lines.length&&i*lineHeight<h;i++){
    const line=plan.lines[i];
    let left=x+(n.align==='center'?(w-line.width)/2:n.align==='right'?w-line.width:0);
    for(const item of line.items){
      if(item.word>=0){ ctx.fillStyle=colors?.[item.word]||baseColor; ctx.fillText(item.text,left,y+i*lineHeight); }
      left+=item.width;
    }
  }
  ctx.restore();
}

function motionMetric(ctx,n,{x,y,w,h},text,color){
  const family=MOTION_FONTS.includes(n.font)?n.font:'Inter';
  const size=Math.min(n.size,h/1.12);
  ctx.font=`${n.weight} ${size}px "${family}", sans-serif`;
  const fitted=size*Math.min(1,w/Math.max(1,ctx.measureText(text).width));
  ctx.font=`${n.weight} ${fitted}px "${family}", sans-serif`;
  ctx.fillStyle=color; ctx.textBaseline='top'; ctx.textAlign=n.align;
  ctx.fillText(text,x+(n.align==='center'?w/2:n.align==='right'?w:0),y);
}

function motionCard(ctx,n,{x,y,w,h},image,accent){
  const radius=Math.min(n.radius,w/2,h/2);
  ctx.save(); rr(ctx,x,y,w,h,radius); ctx.clip();
  const gradient=ctx.createLinearGradient(x,y,x,y+h);
  gradient.addColorStop(0,n.top);
  gradient.addColorStop(1,n.bottom);
  if(!n.clearImage){ ctx.fillStyle=gradient; ctx.fillRect(x,y,w,h); }
  if(image){
    const iw=image.naturalWidth||image.width, ih=image.naturalHeight||image.height;
    if(iw&&ih){
      const contain=n.imageFit==='contain'||n.imageFit==='native';
      const scale=(contain?Math.min:Math.max)(w/iw,h/ih)*clamp(+n.zoom||1,.1,8);
      const dx=(w-iw*scale)/2+(+n.panX||0)*w/100;
      const dy=(h-ih*scale)/2+(+n.panY||0)*h/100;
      ctx.drawImage(image,x+dx,y+dy,iw*scale,ih*scale);
    }
    const shade=ctx.createLinearGradient(x,y+h*.26,x,y+h);
    shade.addColorStop(0,rgba(n.top,0));
    shade.addColorStop(1,rgba(n.bottom,n.shade/100));
    if(!n.clearImage){ ctx.fillStyle=shade; ctx.fillRect(x,y,w,h); }
  } else {
    ctx.fillStyle=rgba(accent,.6); ctx.fillRect(x+w*.08,y+h*.14,w*.18,2);
  }
  const copy=(text,color,size,weight,y0)=>{
    ctx.fillStyle=color; ctx.textAlign='left'; ctx.textBaseline='bottom';
    const f=fitText(ctx,text,w*.84,size,weight,'"Inter", sans-serif',8);
    ctx.fillText(f.txt,x+w*.08,y0);
  };
  copy(n.title,'#ffffff',Math.min(h*.115,38),700,y+h*.83);
  copy(n.subtitle,accent,Math.min(h*.078,22),600,y+h*.94);
  ctx.restore();
  if(n.stroke>0){
    const inset=Math.min(n.stroke/2,w/4,h/4);
    rr(ctx,x+inset,y+inset,w-2*inset,h-2*inset,Math.max(0,radius-inset));
    ctx.lineWidth=n.stroke; ctx.strokeStyle=n.border; ctx.stroke();
  }
}

function motionEntrance(n){ return MOTION_ENTRANCES.includes(n.entrance)?n.entrance:'none'; }
function motionDelay(n){return clamp(+n.delay||0,0,120);}
function motionEntryDuration(n){return clamp(+n.entryDuration||.6,.1,12);}
function motionCountDuration(n){return clamp(+n.countDuration||1.2,.1,30);}
function motionHasCount(n){return n.type==='number'&&!!n.countEnabled;}
function motionSpan(n){
  return Math.max(motionEntrance(n)==='none'?0:motionEntryDuration(n),motionHasCount(n)?motionCountDuration(n):0);
}
function motionTiming(scene){
  let timing=motionTimingCache.get(scene);
  if(timing) return timing;
  let end=0, ambient=false;
  for(const n of scene.nodes){
    end=Math.max(end,motionDelay(n)+motionSpan(n));
    ambient ||= !!n.pulse;
  }
  timing={end,ambient};
  motionTimingCache.set(scene,timing);
  return timing;
}
// El reloj de contenido es independiente de los extremos de la secuencia.
function motionStinger(c,side){
  const raw=c[side]||{};
  const cfg={...TN_DEF,...ELEMENTS.stg.defaults,...raw,kind:'stg',_prof:c._prof,brand:c.brand,brand2:c.brand2};
  for(const key of ['forma','logo','tn']) cfg['img_'+key]=c['img_'+side+'_'+key]||'';
  return cfg;
}
function motionTransition(c,side){
  if(!c[side]?.enabled) return null;
  const cfg=motionStinger(c,side), length=elDur(cfg);
  return {cfg,length,cut:cfg.reverse?length-stgCut(cfg):stgCut(cfg)};
}
function motionCues(c){
  const p=motionPlan(c), cues=[];
  if(!p.intro&&!p.outro) return cues;
  for(const [side,part,offset] of [['msIn',p.intro,0],['msOut',p.outro,p.finish]]){
    if(!part) continue;
    const cut=part.cut;
    for(const [name,time] of [['in',0],['hit',cut-.05],['out',cut+.04]])
      cues.push([side+'_'+name,offset+time]);
  }
  return cues;
}
const motionPlans=new WeakMap();
function motionPlan(c){
  const cached=motionPlans.get(c);
  if(cached) return cached;
  const {end,ambient}=motionTiming(motionScene(c));
  const manual=c.motionMode==='manual'||(!c.motionMode&&c.motionDuration!=null);
  const hold=clamp(Number(c.motionHold??(manual ? .25 : 2))||0,0,60);
  const requested=clamp(+c.motionDuration||5,.1,210);
  const sceneDuration=Math.max(.1,manual?requested:0,Math.round((end+hold)*1000)/1000);
  const intro=motionTransition(c,'msIn'), outro=motionTransition(c,'msOut');
  const start=intro?.length||0, finish=start+sceneDuration;
  const duration=Math.round((finish+(outro?.length||0))*1000)/1000;
  const plan={manual,requested,hold,end,ambient,start,finish,sceneDuration,holdStart:finish-hold,duration,intro,outro};
  motionPlans.set(c,plan);
  return plan;
}
function motionAnimatedBackground(c){
  return c.bg==='tunnel'||['theme','brand','tunnel','scene','credits'].includes(c.bgMode)
    ||(c.bgMode==='image'&&(c.motionMove||ASSET_ANIM[c.img_motionBg]))
    ||(c.bgMode==='gradient'&&c.motionMove);
}
function motionPreviewTime(c,t,playing){
  if(!playing) return t;
  const p=motionPlan(c);
  if(t<p.start||t>=p.finish||motionAnimatedBackground(c)||p.ambient) return null;
  return t>=p.start+p.end?-1:null;
}
function motionValue(n,t){
  if(!motionHasCount(n)) return n.value;
  const q=clamp((t-motionDelay(n))/motionCountDuration(n));
  return lerp(Number(n.countFrom)||0,Number(n.value)||0,q);
}

function motionDrawBox(ctx,box,t,c,palette){
  const n=box.node, local=t-motionDelay(n);
  if(local<0) return;
  const effect=motionEntrance(n), phase=effect==='none'?1:clamp(local/motionEntryDuration(n));
  const paint=()=>{
    if(n.type==='group'){
      if(n.fill){ ctx.fillStyle=n.fill; rr(ctx,box.x,box.y,box.w,box.h,12); ctx.fill(); }
      for(const child of box.children||[]) motionDrawBox(ctx,child,t,c,palette);
    }else if(n.type==='card') motionCard(ctx,n,box,imgOf(c['img_motion_'+n.id]),palette.acc);
    else if(n.type==='number'){
      const format=motionNumberFormats[Math.max(0,Math.min(6,Math.trunc(n.decimals)||0))];
      const text=n.prefix+format.format(motionValue(n,t))+(n.percent?' %':'')+n.suffix;
      motionMetric(ctx,n,box,text,n.color||palette.ink);
    }else if(n.type==='text') motionText(ctx,n,box,n.text,n.wordColors,n.color||palette.ink);
  };
  if(phase>=1){
    if(!n.pulse){ paint(); return; }
    ctx.save();
    const wave=.5-.5*Math.cos(TAU*local/3);
    ctx.shadowColor=rgba(palette.acc,.15+.35*wave);
    ctx.shadowBlur=(4+10*wave)*ctx.getTransform().a;
    paint(); ctx.restore(); return;
  }
  if(phase<=0) return;
  // Coordenadas lógicas compartidas por la vista previa y cualquier resolución de salida.
  animComposite(ctx,null,1280,720,MOTION_ENTRANCE_CONFIG,effect,phase,
    {x0:box.x,y0:box.y,x1:box.x+box.w,y1:box.y+box.h},local,paint,n.type==='group');
}

function motionDraw(ctx,W,H,t,c,alpha){
  const plan=motionPlan(c);
  const entry=t<plan.start;
  const part=entry?plan.intro:t>=plan.finish?plan.outro:null;
  const local=entry?t:t-plan.finish;
  const visible=!part||(entry?local>=part.cut:local<part.cut);
  if(visible) motionContent(ctx,W,H,t,c,alpha,plan);
  else kitClear(ctx,W,H,c,alpha);
  if(part&&local>=0&&local<=part.length){
    // Las estelas anticipan la máscara. Reserva un borde limpio en ambos extremos
    // sin desplazar el corte, incluso al invertir un stinger asimétrico.
    const edge=Math.min(local,part.length-local);
    if(edge<=1/24+1e-6) return;
    ctx.save();
    ctx.globalAlpha=clamp((edge-1/24)*18);
    stgFrame(ctx,W,H,part.cfg.reverse?part.length-local:local,part.cfg,true,'classic');
    ctx.restore();
  }
}
function motionContent(ctx,W,H,t,c,alpha,plan){
  kitClear(ctx,W,H,c,alpha);
  studioBackgroundPaint(ctx,W,H,t,c,alpha);
  const scale=H/720, layout=motionLayout(motionScene(c),W/scale), palette=palOf(c);
  ctx.save(); ctx.scale(scale,scale);
  const sceneTime=Math.max(0,t-plan.start);
  for(const box of layout.roots) motionDrawBox(ctx,box,sceneTime,c,palette);
  ctx.restore();
}

const studioBackdrops=new WeakMap();
function studioSceneBackdrop(c){
  let scene=studioBackdrops.get(c);
  if(!scene){
    const type={scene:'theme',gradient:'grad',image:'image',solid:'color'}[c.bgMode];
    scene={tema:c.tema==='none'?'manada':c.tema,bg:{type,color:c.motionBg1,c1:c.motionBg1,c2:c.motionBg2,
      img:c.img_motionBg,fit:c.motionFit,gtype:c.motionGradient,angle:c.motionAngle,anim:c.motionMove,
      speed:c.motionSpeed,intensity:c.motionIntensity,capsula:c.motionCapsule,dark:c.motionDark,matte:c.backgroundMatte}};
    studioBackdrops.set(c,scene);
  }
  return scene;
}
function studioBackgroundPaint(ctx,W,H,t,c,alpha){
  const mode=c.bgMode;
  if(['theme','brand','tunnel'].includes(mode)){
    const loop=clamp(+c.motionLoop||12,2,60);
    sceneBackdrop(ctx,W,H,c,mode==='tunnel'?t:t%loop,loop,alpha);
  }else if(mode==='credits'){
    drawCreditBackground(ctx,W,H,t,c,crCols(c.tema==='none'?{...c,tema:'manada'}:c),Math.min(W,H)/100);
  }else if(['scene','gradient','image','solid'].includes(mode)){
    scBackdrop(ctx,W,H,studioSceneBackdrop(c),t);
  }else if(mode==='custom'){
    const g=ctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0,c.motionBg1); g.addColorStop(1,c.motionBg2);
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  }
}
const studioBackgroundLayers=new WeakMap();
function studioBackgroundLayer(ctx,W,H,t,c,opacity){
  if(!opacity) return;
  if(opacity===1){
    studioBackgroundPaint(ctx,W,H,t,c,true);
    return;
  }
  let buffer=studioBackgroundLayers.get(ctx.canvas);
  if(!buffer||buffer.width!==W||buffer.height!==H){
    buffer=new OffscreenCanvas(W,H);
    studioBackgroundLayers.set(ctx.canvas,buffer);
  }
  const layer=buffer.getContext('2d');
  kitClear(layer,W,H,c,true);
  studioBackgroundPaint(layer,W,H,t,c,true);
  ctx.save();
  ctx.globalAlpha*=opacity;
  ctx.drawImage(buffer,0,0);
  ctx.restore();
}
const STUDIO_THEME_BACKGROUNDS=['scene','theme','credits','tunnel'];
const STUDIO_BACKGROUNDS=[['custom','Degradado personalizado'],['gradient','Degradado en movimiento'],['solid','Color sólido'],['image','Mi imagen'],['scene','Escenas · efectos del tema'],['credits','Créditos · luces'],['theme','Intros y finales · tema'],['brand','Intros y finales · marca'],['tunnel','Túnel animado'],['none','Transparente']];
const STUDIO_BACKGROUND_DEFAULTS={motionLoop:12,motionGradient:'linear',motionMove:true,motionSpeed:1,motionIntensity:1,
  motionAngle:135,motionFit:'cover',motionDark:0,motionBg1:'#20192f',motionBg2:'#101019'};
const STUDIO_BACKGROUND_FIELDS=[
    {k:'bgMode',t:'select',label:'Fondo',opts:STUDIO_BACKGROUNDS},
    {k:'motionBg1',t:'color',label:'Color inicial',show:c=>['custom','gradient','solid'].includes(c.bgMode)},
    {k:'motionBg2',t:'color',label:'Color final',show:c=>['custom','gradient'].includes(c.bgMode)},
    {k:'motionGradient',t:'select',label:'Degradado',opts:[['linear','Lineal'],['radial','Radial']],show:c=>c.bgMode==='gradient'},
    {k:'motionAngle',t:'range',label:'Ángulo',min:1,max:360,unit:'°',show:c=>c.bgMode==='gradient'&&c.motionGradient==='linear'},
    {k:'img_motionBg',t:'image',label:'Imagen de fondo',maxPx:4096,show:c=>c.bgMode==='image',sets:'bgMode'},
    {k:'motionFit',t:'select',label:'Encaje',opts:[['cover','Llenar'],['contain','Imagen completa']],show:c=>c.bgMode==='image'},
    {k:'motionMove',t:'check',label:'Movimiento suave',show:c=>['image','gradient'].includes(c.bgMode)},
    {k:'motionSpeed',t:'range',label:'Velocidad',min:.2,max:3,step:.1,unit:'×',show:c=>c.bgMode==='scene'||(c.motionMove&&['image','gradient'].includes(c.bgMode))},
    {k:'motionIntensity',t:'range',label:'Intensidad',min:.2,max:2,step:.1,unit:'×',show:c=>c.bgMode==='scene'},
    {k:'motionCapsule',t:'check',label:'Efecto central del tema',show:c=>c.bgMode==='scene'},
    {k:'motionDark',t:'range',label:'Oscurecer',min:0,max:.9,step:.05,show:c=>['image','gradient','scene'].includes(c.bgMode)},
    {k:'motionLoop',t:'range',label:'Ciclo del fondo',min:2,max:60,unit:' s',show:c=>['theme','brand'].includes(c.bgMode)}
];
const motionDuration=c=>motionPlan(c).duration;
ELEMENTS.motionScene = {
  label:'Composición',full:true,noSoundPanel:true,sounds:[],cues:motionCues,
  defaults:{...STUDIO_BACKGROUND_DEFAULTS,bgMode:'custom',tema:'none',font:'Inter'},
  fields:STUDIO_BACKGROUND_FIELDS,
  noLayout:['posV','posH','offX','offY','scale','fxSize','fxGlow','card','font','d3','d3Int','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  opaque:c=>c.bgMode!=='none'&&!c.msIn?.enabled&&!c.msOut?.enabled,dur:motionDuration,still:c=>motionPlan(c).finish,name:()=> 'Motion_Scene',
  draw:motionDraw
};
