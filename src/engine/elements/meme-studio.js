const MEME_MAX_TIME=60, MEME_MIN_CLIP=.05;
const MEME_TRANSITIONS=['none',...MOTION_ENTRANCES.filter(id=>id!=='none')];
const MEME_CONTINUOUS=[['none','Ninguna'],['breathe','Respirar'],['pulse','Pulso']];
const memeDefaults={layers:[],duration:0,background:'none',color:'#181520',backgroundAsset:''};
const memeScene=c=>c.meme||memeDefaults;
const memeDuration=c=>{
  const scene=memeScene(c);
  return clamp(scene.duration|| (scene.layers.length?Math.max(...scene.layers.map(n=>n.end)):3),MEME_MIN_CLIP,MEME_MAX_TIME);
};
const memeVisible=(n,t)=>!n.hidden&&t>=n.start&&t<n.end;
const memeEndFrame=(t,d)=>Math.min(t,Math.max(0,d-1e-6));
const memeBox=(n,W,H)=>{
  const unit=Math.min(W,H)/100;
  return {x:n.x*W/100,y:n.y*H/100,w:n.w*unit,h:n.h*unit,unit};
};
function memeDrawLayer(ctx,n,t,W,H,image){
  const {x,y,w,h,unit}=memeBox(n,W,H), local=t-n.start, left=n.end-t;
  const entry=n.aIn==='none'?0:n.inTime, exit=n.aOut==='none'?0:n.outTime;
  const factor=Math.min(1,(n.end-n.start)/(entry+exit||1));
  const entering=entry>0&&local<entry*factor;
  const phase=entering?local/(entry*factor):exit>0?Math.min(1,left/(exit*factor)):1;
  const effect=entering?n.aIn:n.aOut;
  const wave=Math.sin(local*TAU/Math.max(.1,n.cycleTime)), strength=n.aInt/100;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(n.angle*Math.PI/180);
  const scale=n.cycle==='breathe'?1+.012*strength*wave:n.cycle==='pulse'?1+.055*strength*wave:1;
  ctx.scale(scale,scale);
  const paint=()=>{
    if(n.type==='image'){
      if(image) ctx.drawImage(image,-w/2,-h/2,w,h);
      return;
    }
    const font=MOTION_FONTS.includes(n.font)?n.font:'Inter';
    const lines=n.text.split('\n').slice(0,8);
    const size=Math.min(n.size*unit,h/(lines.length*1.15));
    ctx.font=`${n.weight} ${size}px "${font}", sans-serif`;
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.lineJoin='round';
    ctx.lineWidth=Math.max(.01,n.outline*unit*2);
    ctx.strokeStyle=n.stroke;
    ctx.fillStyle=n.color;
    for(const [index,line] of lines.entries()){
      const y=(index-(lines.length-1)/2)*size*1.15;
      if(n.shadow>0){
        ctx.shadowColor=n.shadowColor;
        ctx.shadowBlur=n.shadow*unit;
        ctx.shadowOffsetY=n.shadow*unit/2;
      }
      if(n.outline>0){
        ctx.strokeText(line,0,y,w);
        ctx.shadowColor='transparent';
      }
      ctx.fillText(line,0,y,w);
    }
  };
  if(phase<1) animComposite(ctx,null,W,H,n,effect,phase,{x0:-w/2,y0:-h/2,x1:w/2,y1:h/2},local,paint);
  else paint();
  ctx.restore();
}
function memeDraw(ctx,W,H,t,c,alpha){
  kitClear(ctx,W,H,c,alpha);
  const scene=memeScene(c), media=c._memeMedia;
  if(!alpha&&c.bg==='alpha'&&!c._live){
    ctx.fillStyle='#000000';
    ctx.fillRect(0,0,W,H);
  }
  if(scene.background==='solid'){
    ctx.fillStyle=scene.color;
    ctx.fillRect(0,0,W,H);
  }else if(scene.background==='image'){
    const im=media?.get(scene.backgroundAsset);
    if(im){
      const s=Math.max(W/im.width,H/im.height), w=im.width*s, h=im.height*s;
      ctx.drawImage(im,(W-w)/2,(H-h)/2,w,h);
    }
  }
  t=memeEndFrame(t,memeDuration(c));
  for(const n of scene.layers){
    if(n.type!=='audio'&&memeVisible(n,t)) memeDrawLayer(ctx,n,t,W,H,media?.get(n.asset));
  }
}
ELEMENTS.memeStudio={
  label:'Composición',full:true,nativeAnim:true,noSoundPanel:true,sounds:[],
  defaults:{meme:memeDefaults,font:'Inter'},
  noLayout:['posV','posH','offX','offY','scale','fxSize','fxGlow','card','font','d3','d3Int','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  dur:memeDuration,
  still:c=>memeDuration(c)/2,
  name:()=> 'Meme_Studio',
  draw:memeDraw,
  assetRefs(c,refs){
    const scene=memeScene(c);
    if(scene.backgroundAsset) refs.add(scene.backgroundAsset);
    for(const n of scene.layers) if(n.asset) refs.add(n.asset);
  }
};
