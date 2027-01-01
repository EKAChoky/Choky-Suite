const STG_PRO_STYLES={
  pro_ink:{label:'Tinta orgánica',base:'#14213c',accent:'#827bff'},
  pro_burn:{label:'Quemado fílmico',base:'#381526',accent:'#ff8b42'},
  pro_geo:{label:'Máscaras geométricas',base:'#201746',accent:'#65b6ff'},
  pro_pixel:{label:'Disgregación digital',base:'#102e39',accent:'#5ef5cc'},
  pro_waves:{label:'Olas líquidas',base:'#11334b',accent:'#72d9ff'},
  pro_iris:{label:'Obturador iris',base:'#201f34',accent:'#ffca91'}
};
const stgProStyle=c=>Object.hasOwn(STG_PRO_STYLES,c.forma)?STG_PRO_STYLES[c.forma]:null;
const stgProElapsed=c=>clamp(Number(c.dur)||1.2,.5,8);
function stgProTime(c){
  const D=stgProElapsed(c), hold=clamp(Number(c.proHold)||.24,.2,Math.min(2,D-.3));
  const bias=clamp((Number(c.proCutBias)||50)/100,.35,.65);
  const target=D*clamp((Number(c.corte)||50)/100);
  const start=clamp(target-hold*bias,.15,D-hold-.15);
  return {D,hold,bias,start,end:start+hold,cut:Math.round((start+hold*bias)*1000)/1000};
}
const stgProNumber=(value,fallback,min,max)=>Number.isFinite(Number(value))?clamp(Number(value),min,max):fallback;
const stgProField=(k,label,min,max,step,unit,show=stgProStyle)=>({k,label,t:'range',min,max,step,unit,show});
const STG_PRO_FIELDS=[
  stgProField('proIntensity','Intensidad del diseño',10,160,5,' %'),
  stgProField('proScale','Escala del diseño',50,200,5,' %'),
  stgProField('proSpeed','Velocidad dentro de cada tramo',.5,2.5,.05,'×'),
  stgProField('proGlow','Brillo del borde',0,100,5,' %'),
  stgProField('proDensity','Densidad de la cuadrícula',6,32,1,'',c=>c.forma==='pro_pixel'),
  stgProField('proFacets','Número de facetas',3,13,1,'',c=>c.forma==='pro_geo'),
  stgProField('proRipples','Ondulaciones',2,10,1,'',c=>c.forma==='pro_waves'),
  stgProField('proBlades','Láminas del iris',5,12,1,'',c=>c.forma==='pro_iris'),
  {k:'proReveal',t:'select',label:'Movimiento de salida',show:c=>stgProStyle(c)&&c.forma!=='pro_iris',
    opts:[['forward','Continúa en la misma dirección'],['reverse','Regresa por donde entró']]},
  {k:'proAccent',t:'tcol',label:'Acento (vacío = del tema)',show:stgProStyle,
    autoColor:c=>c.tema&&c.tema!=='none'?stgEdge(c,true):stgProStyle(c)?.accent||'#ffffff'},
  {k:'proPreview',t:'select',label:'Resolución de vista previa',show:stgProStyle,opts:[['1','Completa'],['0.75','75 %'],['0.5','50 %']]},
  // Editados en los controles de la línea de tiempo y conservados al copiar un preset.
  {k:'proHold',show:()=>false},{k:'proCutBias',show:()=>false}
];

function stgProAxes(W,H,dir){
  if(dir==='r') return {w:W,h:H,m:[-1,0,0,1,W,0]};
  if(dir==='d') return {w:H,h:W,m:[0,1,1,0,0,0]};
  if(dir==='u') return {w:H,h:W,m:[0,-1,1,0,0,H]};
  return {w:W,h:H,m:[1,0,0,1,0,0]};
}
const stgProRect=(W,H)=>{ const path=new Path2D(); path.rect(0,0,W,H); return path; };
function stgProInverse(path,W,H){
  const inverse=stgProRect(W,H);
  inverse.addPath(path);
  return inverse;
}
function stgProTiled(path,w,h,p,density,intensity){
  const unit=Math.min(w,h)/density, cols=Math.min(44,Math.ceil(w/unit)), rows=Math.min(44,Math.ceil(h/unit));
  const cw=w/cols,ch=h/rows, gap=intensity*.29;
  for(let j=0;j<rows;j++){
    let span=-1;
    for(let i=0;i<cols;i++){
      const weight=hr(j*67+i,83), start=Math.min(.94,.63*(i+.5)/cols+gap*weight);
      const k=clamp((p-start)/Math.min(.16,1-start));
      if(k>=1){
        if(span<0) span=i;
        continue;
      }
      if(span>=0){ path.rect(span*cw,j*ch,(i-span)*cw,ch); span=-1; }
      if(!k) continue;
      const width=cw*k, height=ch*k;
      path.rect(i*cw+(cw-width)/2,j*ch+(ch-height)/2,width,height);
    }
    if(span>=0) path.rect(span*cw,j*ch,(cols-span)*cw,ch);
  }
}
function stgProIris(path,w,h,p,c,style){
  path.rect(0,0,w,h);
  const count=Math.round(stgProNumber(c.proBlades,8,5,12));
  const limit=Math.hypot(w,h)*.68, r=limit*(1-p);
  const turn=(p-.5)*1.4*style.scale;
  for(let i=0;i<count;i++){
    const a=TAU*i/count+turn, b=a+Math.PI/count;
    const tipX=w/2+r*Math.cos(a),tipY=h/2+r*Math.sin(a);
    if(i===0) path.moveTo(tipX,tipY);
    else path.lineTo(tipX,tipY);
    const inner=r*(.83-.09*style.intensity);
    path.lineTo(w/2+inner*Math.cos(b),h/2+inner*Math.sin(b));
  }
  path.closePath();
}
function stgProEdge(y,w,h,p,t,c,s){
  const f=c.forma, n=y/h, amp=Math.min(w,h)*.14*s.intensity*Math.sin(Math.PI*p);
  const travel=w*p;
  const turn=t*2.7*s.speed, scale=s.scale;
  if(f==='pro_ink'){
    const x=Math.sin(TAU*n*2.4/scale+turn*.6)+.43*Math.sin(TAU*n*7/scale-turn*.88);
    return travel+amp*x*.75;
  }
  if(f==='pro_burn'){
    const grit=(hr(Math.floor(n*73),16)-.5)*.24;
    return travel+amp*(.50*Math.sin(TAU*n*1.8/scale+turn)+.33*Math.cos(TAU*n*11+turn*.56)+grit);
  }
  if(f==='pro_geo'){
    const count=stgProNumber(c.proFacets,7,3,13);
    const fold=(n*count/scale)%1;
    return travel+amp*(1-4*Math.abs(fold-.5));
  }
  const count=stgProNumber(c.proRipples,4,2,10);
  return travel+amp*(.8*Math.sin(TAU*n*count/scale-turn)+.29*Math.sin(TAU*n*1.3+turn*.37));
}
function stgProRegion(W,H,p,t,c,s,axis){
  if(p>=1) return stgProRect(W,H);
  const path=new Path2D();
  if(p<=0) return path;
  const {w,h,m}=axis, local=new Path2D();
  if(c.forma==='pro_pixel'){
    stgProTiled(local,w,h,p,clamp(stgProNumber(c.proDensity,16,6,32)/s.scale,5,44),s.intensity);
  }else if(c.forma==='pro_iris') stgProIris(local,w,h,p,c,s);
  else{
    const bound=Math.min(w,h), steps=c.forma==='pro_geo'?144:72;
    local.moveTo(-bound,0);
    for(let i=0;i<=steps;i++){
      const y=i/steps*h;
      local.lineTo(stgProEdge(y,w,h,p,t,c,s),y);
    }
    local.lineTo(-bound,h);
    local.closePath();
  }
  path.addPath(local,new DOMMatrix(m));
  return path;
}
const stgProHex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value||'')?value:fallback;
function stgProPigment(c,alpha,style){
  const themed=c.relleno==='tema'&&c.tema&&c.tema!=='none', p=palOf(c);
  const base=themed?stgProHex(p.bg,style.base):c.relleno==='color'||c.relleno==='degradado'?stgProHex(c.col1,style.base):style.base;
  const accent=stgProHex(c.proAccent,themed?stgProHex(stgEdge(c,alpha),style.accent):stgProHex(c.colBorde,style.accent));
  return {base,accent};
}
function stgProStroke(ctx,path,accent,u,glow,border,tiled){
  if(!glow&&!border) return;
  ctx.lineCap=ctx.lineJoin='round';
  const layers=tiled?[[border+12*glow,.45+.2*glow]]:
    [[border+29*glow,.20*glow],[border+12*glow,.35*glow],[border,.9]];
  for(const [size,opacity] of layers){
    if(!size||!opacity) continue;
    ctx.lineWidth=Math.max(.6,size*u);
    ctx.strokeStyle=rgba(accent,opacity);
    ctx.stroke(path);
  }
}
function stgProTexture(ctx,axis,c,s,accent,t,p){
  const {w,h,m}=axis, size=Math.min(w,h), clock=t*s.speed*3, f=c.forma;
  ctx.save(); ctx.transform(...m);
  if(f==='pro_burn'||f==='pro_waves'){
    const lead=w*clamp(p), spread=size*(.11+.17*s.glow)*s.scale;
    const rim=ctx.createLinearGradient(lead-spread,0,lead+spread,0);
    rim.addColorStop(0,rgba(accent,0));
    rim.addColorStop(.48,rgba(accent,(.24+.38*s.glow)*s.intensity));
    rim.addColorStop(.55,rgba('#ffffff',f==='pro_burn'?.37*s.glow:.16*s.glow));
    rim.addColorStop(1,rgba(accent,0));
    ctx.fillStyle=rim; ctx.fillRect(lead-spread,0,spread*2,h);
  }
  if(f==='pro_ink'||f==='pro_burn'){
    for(let i=0;i<26;i++){
      const r=size*(.012+.106*hr(i,52)**2)*s.scale;
      const px=w*(hr(i,53)+.037*Math.sin(clock+i)), py=h*hr(i,54);
      const g=ctx.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,rgba(i%3===0?'#0c0c17':accent,.46*s.intensity));
      g.addColorStop(1,rgba(accent,0));
      ctx.fillStyle=g; ctx.fillRect(px-r,py-r,2*r,2*r);
    }
  }
  if(f==='pro_geo'||f==='pro_iris'){
    const count=f==='pro_geo'?stgProNumber(c.proFacets,7,3,13):stgProNumber(c.proBlades,8,5,12);
    const radius=Math.hypot(w,h), ox=w/2,oy=h/2;
    for(let i=0;i<count;i++){
      const a=TAU*i/count+clock*(f==='pro_iris'?.41:.12), b=a+TAU/count*.69;
      ctx.fillStyle=rgba(i%2?accent:'#060b1b',(.09+(i%3)*.034)*s.intensity);
      ctx.beginPath(); ctx.moveTo(ox,oy);
      ctx.lineTo(ox+Math.cos(a)*radius,oy+Math.sin(a)*radius);
      ctx.lineTo(ox+Math.cos(b)*radius,oy+Math.sin(b)*radius);
      ctx.closePath(); ctx.fill();
    }
  }
  if(f==='pro_pixel'||f==='pro_waves'){
    for(let i=0;i<(f==='pro_pixel'?16:36);i++){
      const x=w*(hr(i,33)+Math.sin(clock+i)*.035), y=h*hr(i,32);
      const width=size*(.012+.091*hr(i,31))*s.scale;
      ctx.fillStyle=rgba(i%3===0?'#ffffff':accent,(.1+.20*hr(i,38))*s.intensity);
      if(f==='pro_pixel') ctx.fillRect(x,y,width,Math.max(1,size*.009));
      else{
        ctx.beginPath(); ctx.ellipse(x,y,width,width*.13,-.17,0,TAU); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// La misma región normalizada alimenta el clásico, el color y la máscara.
function stgProFrame(ctx,W,H,t,c,alpha,out){
  const style=stgProStyle(c), {D,start,end}=stgProTime(c), tm=out!=='classic';
  const axis=stgProAxes(W,H,c.dir), u=Math.min(W,H)/1080;
  const s={intensity:stgProNumber(c.proIntensity,100,10,160)/100,
    scale:stgProNumber(c.proScale,100,50,200)/100,speed:stgProNumber(c.proSpeed,1,.5,2.5),
    glow:stgProNumber(c.proGlow,60,0,100)/100};
  const exit=!tm&&t>end;
  const reverse=exit&&(c.proReveal==='reverse'||c.forma==='pro_iris');
  const elapsed=clamp(t<start?t/start:exit?(t-end)/(D-end):1);
  const shifted=elapsed+.12*(s.speed-1)*Math.sin(Math.PI*elapsed);
  const phase=clamp(stgE(c,shifted));
  const p=reverse?1-phase:phase;
  const cleared=exit&&(reverse?p<=0:phase>=1), full=!exit&&phase>=1;
  const path=stgProRegion(W,H,p,t,c,s,axis);
  const active=exit&&!reverse?stgProInverse(path,W,H):path;
  const {base,accent}=stgProPigment(c,alpha,style), border=clamp(+c.borde||0,0,60);
  const tiled=c.forma==='pro_pixel';
  ctx.save();
  if(out==='matte'){
    ctx.fillStyle='#000000'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ffffff'; ctx.fill(path,'evenodd');
  }else if(tm){
    if(!full&&p>0){
      ctx.clip(stgProInverse(path,W,H),'evenodd');
      stgProStroke(ctx,path,accent,u,s.glow,border,tiled);
    }
  }else if(!cleared&&(p>0||exit)){
    if(!full&&c.sombra!==false){
      ctx.save(); ctx.fillStyle='#180f2580';
      if(tiled) ctx.translate(0,5*u);
      else{ ctx.shadowColor='#160e26b3'; ctx.shadowBlur=24*u; ctx.shadowOffsetY=7*u; }
      ctx.fill(active,'evenodd'); ctx.restore();
    }
    ctx.clip(active,'evenodd');
    ctx.fillStyle=base; ctx.fillRect(0,0,W,H);
    if(c.relleno==='tema'&&(!c.tema||c.tema==='none')){
      const fill=ctx.createLinearGradient(0,0,W,H);
      fill.addColorStop(0,rgba(accent,.34)); fill.addColorStop(1,rgba(accent,0));
      ctx.fillStyle=fill;
    }else ctx.fillStyle=stgFill(ctx,W,H,c,alpha,t);
    ctx.fillRect(0,0,W,H);
    stgProTexture(ctx,axis,c,s,accent,t,phase);
    if(!full) stgProStroke(ctx,path,accent,u,s.glow,border,tiled);
  }
  ctx.restore();
}
