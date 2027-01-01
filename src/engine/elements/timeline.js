const TIMELINE_LIMIT=20;
const TIMELINE_STYLES={
  documentary:{label:'Documental',paper:'#202b30',ink:'#f8efe0',muted:'#d6c8b6',accent:'#efbd72',font:'Inter',radius:.04,weight:700,rule:'top'},
  gaming:{label:'Gaming',paper:'#171632',ink:'#f3fbff',muted:'#bfcbf7',accent:'#76f9d5',font:'Rajdhani',radius:.03,weight:800,rule:'frame'},
  editorial:{label:'Editorial',paper:'#f3e7d7',ink:'#201c27',muted:'#654746',accent:'#a63b42',font:'Roboto',radius:0,weight:700,rule:'side'},
  minimal:{label:'Minimalista',paper:'#21252e',ink:'#f3f6ff',muted:'#c5cce0',accent:'#d4dcf9',font:'Inter',radius:.08,weight:500,rule:'none'},
  cinema:{label:'Cinematográfico',paper:'#231a22',ink:'#fff1de',muted:'#d9bdb3',accent:'#f59c76',font:'Montserrat',radius:.05,weight:800,rule:'bottom'}
};
const TIMELINE_ANIMATIONS=[['none','Ninguna'],['fade','Fundido'],...ANIM_IN.filter(([id])=>['slide','scale','wipe','pop','blur'].includes(id))];
const TIMELINE_ICONS=[['none','Sin icono'],['star','Estrella'],['flag','Bandera'],['diamond','Diamante']];
const TIMELINE_SAMPLE=[
  {date:'1998',title:'Primer boceto',description:'Un dibujo inicia la historia de una estación imaginaria.',demo:1,icon:'star'},
  {date:'2001-08-15',title:'El observatorio',description:'La estación abre sus puertas en lo alto de la sierra.',demo:2,icon:'flag'},
  {date:'2008',label:'Primera señal',title:'Más allá del horizonte',description:'El equipo completa su primera observación.',demo:3,icon:'diamond'}
];
const timelineNumber=(value,fallback,min,max)=>Number.isFinite(Number(value))?clamp(Number(value),min,max):fallback;
const timelineText=(value,max)=>String(value??'').slice(0,max);
const timelineColor=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value||'')?value:fallback;
const timelineAsset=value=>typeof value==='string'&&/^[a-z0-9]{1,40}$/.test(value)?value:'';
const timelineImage=key=>Object.hasOwn(ASSET_IMGS,key)||Object.hasOwn(ASSET_ANIM,key)?imgOf(key):null;

function timelineEvents(c){
  return (Array.isArray(c.timelineEvents)?c.timelineEvents:TIMELINE_SAMPLE).slice(0,TIMELINE_LIMIT).map(e=>({
    date:timelineText(e?.date,45),label:timelineText(e?.label,45),title:timelineText(e?.title,80),
    description:timelineText(e?.description,320),image:timelineAsset(e?.image),iconAsset:timelineAsset(e?.iconAsset),
    icon:TIMELINE_ICONS.some(([k])=>k===e?.icon)?e.icon:'none',demo:timelineNumber(e?.demo,0,0,3),
    gap:timelineNumber(e?.gap,1,.1,10),delay:timelineNumber(e?.delay,0,0,10),
    duration:timelineNumber(e?.duration,0,0,12),x:timelineNumber(e?.x,0,-70,70),
    y:timelineNumber(e?.y,0,-70,70),size:timelineNumber(e?.size,100,50,180)
  }));
}

function timelineDate(value){
  const match=/^(\d{4})(?:-(\d{2})-(\d{2}))?$/.exec(value.trim());
  if(!match) return null;
  const y=+match[1], m=match[2]?+match[2]-1:0, day=match[3]?+match[3]:1;
  const date=new Date(0);
  date.setUTCFullYear(y,m,day);
  return date.getUTCFullYear()===y&&date.getUTCMonth()===m&&date.getUTCDate()===day?date.getTime():null;
}

function timelinePositions(events,spacing){
  if(!events.length) return [];
  const dates=events.map(e=>timelineDate(e.date));
  const gaps=events.slice(1).map((e,i)=>{
    if(spacing==='custom') return e.gap;
    if(spacing==='date') return dates[i]===null||dates[i+1]===null?null:Math.abs(dates[i+1]-dates[i]);
    return 1;
  });
  const known=gaps.filter(gap=>gap>0);
  const typical=known.length?known.reduce((a,b)=>a+b,0)/known.length:1;
  const weights=gaps.map(gap=>gap??typical);
  const total=weights.reduce((a,b)=>a+b,0);
  let position=0;
  return [0,...weights.map(gap=>position+=total?gap/total:1/Math.max(1,weights.length))];
}

function timelineTiming(c,events){
  const delay=timelineNumber(c.timelineDelay,.15,0,12), gap=timelineNumber(c.timelineGap,.22,0,8);
  const duration=timelineNumber(c.timelineDuration,.75,.15,12);
  let next=delay;
  const slots=events.map(e=>{
    const span=e.duration?Math.max(.15,e.duration):duration;
    const start=(c.timelineOrder==='together'?delay:next)+e.delay;
    next=start+span+gap;
    return {start,span};
  });
  const ready=Math.max(.1,delay,...slots.map(({start,span})=>start+span));
  const holdEnd=ready+timelineNumber(c.timelineHold,1.1,.05,24);
  const exit=c.timelineExit==='none'?0:timelineNumber(c.timelineExitTime,.55,.15,4);
  return {slots,delay,ready,holdEnd,exit,end:holdEnd+exit};
}

const timelinePrepared=new WeakMap();
function timelinePrepare(c){
  let state=timelinePrepared.get(c);
  if(state) return state;
  const events=timelineEvents(c);
  const style=Object.hasOwn(TIMELINE_STYLES,c.timelineStyle)?TIMELINE_STYLES[c.timelineStyle]:TIMELINE_STYLES.documentary;
  const palette=c.tema&&c.tema!=='none'?palOf(c):null;
  const font=c.timelineFont==='style'?palette?.T?.font||style.font:c.timelineFont||style.font;
  state={events,style,font,timing:timelineTiming(c,events),positions:timelinePositions(events,c.timelineSpacing),
    ink:timelineColor(c.timelineInk,palette?.ink||style.ink),muted:palette?.mute||style.muted,
    paper:timelineColor(c.timelinePaper,palette?.bg||style.paper),
    line:timelineColor(c.timelineLine,palette?.acc||style.accent),
    marker:timelineColor(c.timelineMarker,palette?.acc2||style.accent),
    background:{...c,tema:c.backgroundTheme||'manada',backgroundMatte:false}};
  timelinePrepared.set(c,state);
  return state;
}

function timelineGeometry(c,W,H,state=timelinePrepare(c)){
  if(state.geometry?.W===W&&state.geometry.H===H) return state.geometry;
  const vertical=c.timelineLayout==='vertical', alternating=c.timelineLayout==='alternate';
  const axis=vertical?H:W, tracking=c.timelineCamera!=='overview', count=state.events.length;
  const extent=axis*(tracking?Math.max(1,.58+(count-1)*.32):1);
  const inset=axis*(vertical?.17:.20);
  const entries=state.events.map((event,i)=>{
    const position=count===1?axis*.5:inset+state.positions[i]*(extent-2*inset);
    const lane=alternating&&i%2===1?-1:1;
    const step=alternating?2:1;
    const neighbors=[i-step,i+step].filter(n=>n>=0&&n<count);
    const separation=neighbors.length?Math.min(...neighbors.map(n=>
      Math.abs(state.positions[n]-state.positions[i])*(extent-2*inset))):axis;
    const along=tracking?axis*.28:clamp(separation*.9,axis*.082,axis*.28);
    const cardW=(vertical?W*.65:along)*event.size/100;
    const cardH=(vertical?Math.min(H*.26,along):H*(alternating?.37:.42))*event.size/100;
    const x=vertical?W*.29:position-cardW/2;
    const y=vertical?position-cardH/2:lane<0?H*.45-cardH:H*(alternating?.55:.47);
    return {event,position,x:x+event.x*W/100,y:y+event.y*H/100,w:cardW,h:cardH};
  });
  return state.geometry={W,H,axis,extent,vertical,entries,cross:vertical?W*.22:H*(alternating?.5:.41)};
}

function timelineView(c,W,H,t){
  const state=timelinePrepare(c), geometry=timelineGeometry(c,W,H,state);
  const {axis,extent,entries}=geometry,{timing}=state;
  const edited=c._live?c._timelineEditIndex:undefined;
  const first=entries[0]?.position??0,last=entries.at(-1)?.position??0;
  const ratio=clamp((t-timing.delay)/Math.max(.05,timing.ready-timing.delay));
  let progress=lerp(first,last,easeIO(ratio));
  if(c.timelineOrder!=='together'&&entries.length>1){
    const stamps=timing.slots.map(slot=>slot.start+Math.min(.2,slot.span*.5));
    const next=stamps.findIndex(stamp=>stamp>t);
    progress=next===0?first:next<0?last:lerp(entries[next-1].position,entries[next].position,
      easeIO(clamp((t-stamps[next-1])/(stamps[next]-stamps[next-1]))));
  }
  let camera=0;
  if(edited!==undefined&&entries[edited]){
    camera=c.timelineCamera==='overview'?0:clamp(entries[edited].position-axis*.5,0,extent-axis);
  }else if(c.timelineCamera==='scroll') camera=(extent-axis)*easeIO(ratio);
  else if(c.timelineCamera==='follow') camera=clamp(progress-axis*.5,0,extent-axis);
  return {state,...geometry,camera,progress:edited!==undefined||!c.timelineDrawLine?last:progress,edited};
}

// Ilustraciones geométricas originales para el ejemplo ficticio.
function timelineIllustration(ctx,x,y,w,h,index,color){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w,h);
  ctx.fillStyle=['','#30243f','#283a46','#4a2d3a'][index]||'#30243f';
  ctx.fillRect(0,0,1,1);
  ctx.fillStyle=color; ctx.globalAlpha*=.68;
  ctx.beginPath();
  ctx.ellipse(.72,.3,.105,.175,0,0,TAU);
  ctx.fill();
  ctx.globalAlpha*=.72;
  ctx.beginPath();
  ctx.moveTo(0,1); ctx.lineTo(.27,.29); ctx.lineTo(.51,.81); ctx.lineTo(.7,.55); ctx.lineTo(1,.9); ctx.lineTo(1,1);
  ctx.fill();
  ctx.restore();
}

function timelineIcon(ctx,event,x,y,size,color){
  const image=timelineImage(event.iconAsset);
  if(image){
    const s=size/Math.max(image.width,image.height);
    ctx.drawImage(image,x-image.width*s/2,y-image.height*s/2,image.width*s,image.height*s);
    return;
  }
  if(event.icon==='none') return;
  ctx.save();
  ctx.translate(x,y); ctx.scale(size,size);
  ctx.beginPath();
  ctx.fillStyle=color;
  if(event.icon==='flag'){
    ctx.rect(-.38,-.43,.12,.86); ctx.rect(-.16,-.43,.59,.42);
  }else{
    const star=event.icon==='star', n=star?8:4;
    for(let i=0;i<n;i++){
      const angle=i*TAU/n-Math.PI/2, radius=star&&i%2?.18:.46;
      ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
    }
    ctx.closePath();
  }
  ctx.fill(); ctx.restore();
}

function timelineCard(ctx,entry,s,c){
  const {x,y,w,h,event}=entry, {style,ink,muted,paper}=s;
  const unit=Math.min(w,h)*timelineNumber(c.timelineTextSize,100,65,145)/100;
  const pad=Math.min(w,h)*.07, radius=Math.min(w,h)*style.radius;
  const image=timelineImage(event.image), media=image||event.demo;
  const imageHeight=media?h*.28:0;
  const thickness=Math.max(.75,Math.min(w,h)*.023);
  rr(ctx,x,y,w,h,radius);
  ctx.save();
  const shadow=timelineNumber(c.timelineShadow,32,0,100);
  ctx.shadowBlur=shadow*.42*ctx.getTransform().a;
  ctx.shadowOffsetY=shadow*.10*ctx.getTransform().d;
  ctx.shadowColor='#080613b8';
  ctx.fillStyle=paper;
  ctx.fill();
  ctx.restore();
  rr(ctx,x,y,w,h,radius); ctx.clip();
  if(media){
    ctx.save();
    ctx.beginPath(); ctx.rect(x,y,w,imageHeight); ctx.clip();
    if(image){
      const scale=Math.max(w/image.width,imageHeight/image.height);
      ctx.drawImage(image,x+(w-image.width*scale)/2,y+(imageHeight-image.height*scale)/2,image.width*scale,image.height*scale);
    }else timelineIllustration(ctx,x,y,w,imageHeight,event.demo,s.marker);
    ctx.restore();
  }
  ctx.fillStyle=s.line;
  if(style.rule==='top') ctx.fillRect(x,y,w,thickness);
  if(style.rule==='bottom') ctx.fillRect(x,y+h-thickness,w,thickness);
  if(style.rule==='side') ctx.fillRect(x,y,thickness,h);
  if(style.rule==='frame'){ ctx.lineWidth=thickness*2; ctx.strokeStyle=s.line; ctx.strokeRect(x,y,w,h); }
  const start=y+pad+imageHeight, inner=w-2*pad;
  const hasIcon=event.icon!=='none'||event.iconAsset, iconSize=unit*.16;
  const labelSize=Math.max(5,unit*.105), titleSize=Math.max(6,unit*.153), bodySize=Math.max(5,unit*.103);
  ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.font=`700 ${labelSize}px "${s.font}", sans-serif`; ctx.fillStyle=muted;
  ctx.fillText(event.label||event.date,x+pad,start,Math.max(1,inner-(hasIcon?iconSize+pad:0)));
  if(hasIcon) timelineIcon(ctx,event,x+w-pad-iconSize/2,start+iconSize/2,iconSize,s.marker);
  let top=start+labelSize*1.35;
  ctx.font=`${style.weight} ${titleSize}px "${s.font}", sans-serif`; ctx.fillStyle=ink;
  const reserve=event.description?bodySize*1.2+pad*.4:0;
  const titleLines=clamp(Math.floor((y+h-pad-top-reserve)/(titleSize*1.08)),1,2);
  for(const line of wrapLines(ctx,event.title,inner,titleLines)){
    ctx.fillText(line,x+pad,top,inner); top+=titleSize*1.08;
  }
  top+=pad*.4;
  ctx.font=`500 ${bodySize}px "${s.font}", sans-serif`; ctx.fillStyle=muted;
  const lines=Math.floor((y+h-pad-top)/(bodySize*1.2));
  if(lines>0) for(const line of wrapLines(ctx,event.description,inner,lines)){
    ctx.fillText(line,x+pad,top,inner); top+=bodySize*1.2;
  }
}

function timelineDraw(ctx,W,H,t,c,alpha){
  kitClear(ctx,W,H,c,alpha);
  const {state:s,entries,vertical,cross,camera,progress,edited}=timelineView(c,W,H,t);
  if(c.bgMode!=='none') studioBackgroundLayer(ctx,W,H,t,s.background,timelineNumber(c.backgroundOpacity,100,0,100)/100);
  if(!entries.length) return;
  const unit=Math.min(W,H)/720, {timing}=s;
  const point=p=>vertical?[cross,p]:[p,cross];
  const lineWidth=timelineNumber(c.timelineLineWidth,4,1,20)*unit;
  const ending=edited===undefined&&timing.exit&&t>timing.holdEnd;
  const paint=()=>{
    ctx.save();
    ctx.translate(vertical?0:-camera,vertical?-camera:0);
    ctx.lineWidth=lineWidth; ctx.lineCap='round'; ctx.strokeStyle=s.line;
    if(c.timelineLineStyle==='dash') ctx.setLineDash([lineWidth*3,lineWidth*2]);
    if(c.timelineLineStyle==='dot') ctx.setLineDash([lineWidth*.2,lineWidth*2.5]);
    ctx.beginPath(); ctx.moveTo(...point(entries[0].position)); ctx.lineTo(...point(progress)); ctx.stroke();
    ctx.setLineDash([]);
    for(const [i,entry] of entries.entries()){
      const {start,span}=timing.slots[i];
      const phase=edited!==undefined?1:clamp((t-start)/span);
      if(!phase) continue;
      const {x,y,w,h}=entry;
      const px=x-(vertical?0:camera), py=y-(vertical?camera:0);
      const [mx,my]=point(entry.position);
      const margin=24*unit;
      ctx.save();
      ctx.globalAlpha*=phase;
      // El conector sigue al centro de la tarjeta aunque el usuario la mueva.
      ctx.beginPath(); ctx.moveTo(mx,my);
      ctx.lineTo(clamp(mx,x,x+w),clamp(my,y,y+h));
      ctx.lineWidth=Math.max(unit,lineWidth*.45); ctx.stroke();
      const r=timelineNumber(c.timelineMarkerSize,9,3,28)*unit;
      ctx.fillStyle=s.marker; ctx.strokeStyle=s.marker;
      ctx.shadowColor=s.marker; ctx.shadowBlur=timelineNumber(c.timelineGlow,30,0,100)*.29*unit*ctx.getTransform().a;
      ctx.beginPath();
      if(c.timelineMarkerShape==='square') ctx.rect(mx-r,my-r,r*2,r*2);
      else if(c.timelineMarkerShape==='diamond'){
        ctx.moveTo(mx,my-r*1.35); ctx.lineTo(mx+r*1.35,my); ctx.lineTo(mx,my+r*1.35); ctx.lineTo(mx-r*1.35,my); ctx.closePath();
      }else ctx.arc(mx,my,r,0,TAU);
      if(c.timelineMarkerShape==='ring') ctx.stroke();
      else ctx.fill();
      ctx.restore();
      if(px+w<-margin||px>W+margin||py+h<-margin||py>H+margin) continue;
      ctx.save();
      const card=()=>timelineCard(ctx,entry,s,c);
      if(c.timelineEnter==='none'||phase===1) card();
      else animComposite(ctx,null,W,H,c,c.timelineEnter,phase,{x0:x,y0:y,x1:x+w,y1:y+h},t,card);
      ctx.restore();
    }
    ctx.restore();
  };
  if(ending) animComposite(ctx,null,W,H,c,c.timelineExit,clamp((timing.end-t)/timing.exit),{x0:0,y0:0,x1:W,y1:H},t,paint);
  else paint();
}

ELEMENTS.timelineStudio={
  label:'Línea de tiempo',full:true,nativeAnim:true,
  defaults:{...STUDIO_BACKGROUND_DEFAULTS,timelineEvents:TIMELINE_SAMPLE,timelineLayout:'alternate',timelineSpacing:'uniform',
    timelineCamera:'overview',timelineStyle:'documentary',timelineFont:'style',timelineTextSize:100,timelineLineStyle:'solid',
    timelineLineWidth:4,timelineMarkerShape:'circle',timelineMarkerSize:9,timelineShadow:32,timelineGlow:30,timelineDrawLine:true,
    timelineOrder:'sequence',timelineDuration:.75,timelineDelay:.15,timelineGap:.22,timelineHold:1.1,
    timelineEnter:'fade',timelineExit:'none',timelineExitTime:.55,aEase:'smooth',s_timelineEvent:'none',
    bgMode:'solid',motionBg1:'#101820',backgroundTheme:'manada',backgroundOpacity:100},
  noLayout:['posV','posH','offX','offY','scale','fxSize','fxGlow','card','font','d3','d3Int','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  sounds:[['timelineEvent','Aparición de evento','in','pop']],
  dur:c=>timelinePrepare(c).timing.end,
  still:c=>timelinePrepare(c).timing.ready,
  cues:c=>[...new Set(timelinePrepare(c).timing.slots.map(slot=>slot.start))].map(t=>['timelineEvent',t]),
  name:()=> 'Linea_de_tiempo',
  draw:timelineDraw,
  assetRefs(c,refs){
    for(const e of timelineEvents(c)) for(const key of [e.image,e.iconAsset]) if(key) refs.add(key);
  }
};
