const CHART_TYPES=[
  ['horizontal','Barras horizontales'],['vertical','Barras verticales'],['compare','Comparativa'],
  ['line','Línea'],['pie','Circular'],['donut','Anillo'],['percent','Indicador porcentual'],
  ['progress','Barras de progreso'],['number','Cifras animadas'],['rank','Ranking']
];
const CHART_STYLES={
  documentary:{label:'Documental',ink:'#f5ecd9',muted:'#c7bba6',colors:['#dbad67','#9ac3ab','#e2c995','#a8b9cd','#d99076'],radius:.06,weight:700,font:'Inter'},
  gaming:{label:'Competición',ink:'#f3fbff',muted:'#9fb8c9',colors:['#79f1da','#a9a3ff','#dcf77b','#f898cf','#82c2ff'],radius:.19,weight:800,font:'Rajdhani'},
  editorial:{label:'Editorial',ink:'#fcf7ef',muted:'#cbc3bd',colors:['#f29581','#91c7da','#efd074','#b8add9','#b9c888'],radius:0,weight:700,font:'Roboto'},
  minimal:{label:'Minimalista',ink:'#ffffff',muted:'#c3cbd5',colors:['#e7eef9','#97bdff','#e7bcfe','#a6e0cc','#ffda9d'],radius:.08,weight:500,font:'Inter'},
  cinema:{label:'Cinematográfico',ink:'#f9efdf',muted:'#c6b69e',colors:['#ffc283','#d98b65','#97b6d5','#d1b0df','#aeb893'],radius:.12,weight:800,font:'Montserrat'}
};
const CHART_LIMIT=20, CHART_MAX_VALUE=1e12;
const CHART_TRANSITIONS=[['none','Ninguna'],['fade','Fundido'],...ANIM_IN.filter(([id])=>['slide','scale','wipe','pop'].includes(id))];
const CHART_LAYOUT={chartX:50,chartY:50,chartW:86,chartH:80};
const CHART_DEFAULT_ROWS=[
  {label:'Costa',value:64,unit:'km',color:'',asset:''},
  {label:'Valle',value:42,unit:'km',color:'',asset:''},
  {label:'Sierra',value:86,unit:'km',color:'',asset:''}
];
const chartText=(value,max)=>String(value??'').trim().slice(0,max);
const chartNum=(value,fallback,min,max)=>Number.isFinite(Number(value))?clamp(Number(value),min,max):fallback;
const chartColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:'';
function chartRows(c){
  return (Array.isArray(c.chartRows)?c.chartRows:CHART_DEFAULT_ROWS).slice(0,CHART_LIMIT).map(row=>({
    label:chartText(row?.label,80),value:chartNum(row?.value,0,-CHART_MAX_VALUE,CHART_MAX_VALUE),
    unit:chartText(row?.unit,16),color:chartColor(row?.color),asset:chartText(row?.asset,150)
  }));
}
function chartEntries(c){
  const rows=chartRows(c).map((row,i)=>({...row,i}));
  if(c.chartType==='rank') return rows.sort((a,b)=>b.value-a.value).slice(0,Math.round(chartNum(c.chartTop,5,1,CHART_LIMIT)));
  if(c.chartType==='compare') return rows.slice(0,2);
  return rows;
}
function chartBox(c,W,H){
  const w=chartNum(c.chartW,86,15,100)*W/100,h=chartNum(c.chartH,80,15,100)*H/100;
  return {x:chartNum(c.chartX,50,0,100)*W/100-w/2,y:chartNum(c.chartY,50,0,100)*H/100-h/2,w,h};
}
function chartTiming(c,count=chartEntries(c).length){
  const delay=chartNum(c.chartDelay,.15,0,10), growth=chartNum(c.chartDuration,1.7,.05,15);
  const stagger=c.chartOrder==='sequence'?chartNum(c.chartStagger,.12,0,1):0;
  const enter=chartNum(c.chartEnterTime,.35,.05,3), leave=chartNum(c.chartExitTime,.35,.05,3);
  const start=c.chartEnter==='none'?delay:Math.max(enter,delay);
  const ready=start+growth+Math.max(0,count-1)*stagger;
  // Reserva un cuadro completo incluso cuando la pausa solicitada es cero.
  const holdEnd=ready+Math.max(.075,chartNum(c.chartHold,1.5,0,15));
  return {enter,leave,start,growth,stagger,ready,holdEnd,end:holdEnd+(c.chartExit==='none'?0:leave)};
}
function chartFormat(c){
  const digits=Math.round(chartNum(c.chartPrecision,0,0,6));
  return new Intl.NumberFormat(c.chartLocale==='en'?'en-US':'es-ES',{
    useGrouping:c.chartGrouping!==false,minimumFractionDigits:digits,maximumFractionDigits:digits
  });
}
const chartValue=(format,value,unit)=>format.format(value===0?0:value)+(unit?(unit==='%'?'':' ')+unit:'');
const chartDomain=rows=>[Math.min(0,...rows.map(n=>n.value)),Math.max(0,...rows.map(n=>n.value))];
function chartWarning(c){
  const rows=chartEntries(c);
  if(!rows.length) return 'Añade un dato para dibujar el gráfico.';
  if(['percent','progress'].includes(c.chartType)&&rows.some(row=>row.value<0||row.value>100))
    return 'Los porcentajes se muestran entre 0 y 100.';
  if(['pie','donut'].includes(c.chartType)&&rows.some(row=>row.value<0))
    return 'Los valores negativos no ocupan un sector.';
  if(['horizontal','vertical','compare','line','pie','donut','rank'].includes(c.chartType)&&new Set(rows.map(row=>row.unit)).size>1)
    return 'Las magnitudes solo son comparables si tienen la misma unidad.';
  return '';
}
const chartPrepared=new WeakMap();
function chartPalette(c,style=CHART_STYLES[c.chartStyle]||CHART_STYLES.documentary,theme=c.tema&&c.tema!=='none'?palOf(c):null){
  return theme?.T?[theme.acc,theme.acc2,...style.colors]:style.colors;
}
function chartPrepare(c){
  if(chartPrepared.has(c)) return chartPrepared.get(c);
  const rows=chartEntries(c), format=chartFormat(c), timing=chartTiming(c,rows.length);
  const style=CHART_STYLES[c.chartStyle]||CHART_STYLES.documentary, theme=c.tema&&c.tema!=='none'?palOf(c):null;
  const palette=chartPalette(c,style,theme);
  const prepared={rows,format,timing,style,
    font:c.chartFont==='style'?theme?.T?.font||style.font:c.chartFont||style.font,
    muted:theme?.mute||style.muted,ink:chartColor(c.chartInk)||theme?.ink||style.ink,
    colors:rows.map(row=>row.color||chartColor(c.chartAccent)||palette[row.i%palette.length]),
    domain:chartDomain(rows)};
  chartPrepared.set(c,prepared);
  return prepared;
}
function chartLabel(ctx,s,text,x,y,size,width,align='left',color=s.ink,weight=s.style.weight){
  if(!text||width<=0||size<=0) return;
  ctx.save();
  ctx.font=`${weight} ${size}px "${s.font}", sans-serif`;
  ctx.textBaseline='middle';
  ctx.textAlign=align;
  if(s.shadow>0){
    ctx.shadowColor='#000000c0'; ctx.shadowBlur=s.shadow; ctx.shadowOffsetY=s.shadow/3;
  }
  if(s.outline>0){
    ctx.strokeStyle='#171721'; ctx.lineWidth=s.outline; ctx.lineJoin='round'; ctx.strokeText(text,x,y,width);
    ctx.shadowColor='transparent';
  }
  ctx.fillStyle=color; ctx.fillText(text,x,y,width);
  ctx.restore();
}
function chartIcon(ctx,row,x,y,size){
  const image=imgOf(row.asset);
  if(!image||size<=0) return 0;
  const scale=size/Math.max(image.width,image.height);
  const w=image.width*scale,h=image.height*scale;
  ctx.drawImage(image,x+(size-w)/2,y-h/2,w,h);
  return size*1.25;
}
function chartRect(ctx,x,y,w,h,color,radius=0){
  if(w<=0||h<=0) return;
  rr(ctx,x,y,w,h,Math.min(radius,w/2,h/2));
  ctx.fillStyle=color; ctx.fill();
}
function chartRule(ctx,x0,y0,x1,y1,color,width){
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.lineWidth=width; ctx.strokeStyle=color; ctx.stroke();
}
function chartAxis(ctx,s,box,vertical){
  const {x,y,w,h}=box, [lo,hi]=s.domain, span=hi-lo||1;
  for(let i=0;i<=(hi===lo?0:4);i++){
    if(!s.grid&&!s.axes) break;
    const q=i/4, value=chartValue(s.format,lo+q*(hi-lo),'');
    if(vertical){
      const py=y+h-q*h;
      if(s.grid) chartRule(ctx,x,py,x+w,py,s.gridColor,s.unit*.055);
      if(s.axes) chartLabel(ctx,s,value,x-s.unit*.4,py,s.unit*.58,s.unit*2.65,'right',s.muted,500);
    }else{
      const px=x+q*w;
      if(s.grid) chartRule(ctx,px,y,px,y+h,s.gridColor,s.unit*.055);
      if(s.axes) chartLabel(ctx,s,value,px,y+h+s.unit*.57,s.unit*.57,w*.22,'center',s.muted,500);
    }
  }
  if(!s.axes) return;
  const zero=(0-lo)/span;
  if(vertical) chartRule(ctx,x,y+h*(1-zero),x+w,y+h*(1-zero),s.muted,s.unit*.075);
  else chartRule(ctx,x+w*zero,y,x+w*zero,y+h,s.muted,s.unit*.075);
}
function chartBars(ctx,s,b,vertical=false){
  const {x,y,w,h}=b, [lo,hi]=s.domain, count=s.rows.length, span=hi-lo||1;
  const percent=s.type==='progress', left=vertical?(s.axes?s.unit*3.15:s.unit*.45):w*.29;
  const right=vertical?s.unit*.45:s.values?w*.18:s.unit*.45;
  const bottom=vertical?s.unit*1.46:s.axes&&!percent?s.unit*1.25:0;
  const top=vertical&&s.values?s.unit*.8:0;
  const area={x:x+left,y:y+top,w:Math.max(1,w-left-right),h:Math.max(1,h-bottom-top)};
  const zero=percent?0:(0-lo)/span, step=(vertical?area.w:area.h)/count, thickness=step*(1-s.gap);
  if(!percent) chartAxis(ctx,s,area,vertical);
  s.rows.forEach((row,i)=>{
    const q=s.progress[i], value=(percent?clamp(row.value,0,100):row.value)*q;
    const end=percent?value/100:(value-lo)/span, l=Math.min(zero,end), delta=Math.abs(end-zero);
    const size=Math.min(s.unit,step*.53), r=thickness*s.style.radius, col=s.colors[i];
    if(vertical){
      const px=area.x+(i+.5)*step, z=area.y+area.h*(1-end);
      chartRect(ctx,px-thickness/2,area.y+area.h*(1-l-delta),thickness,delta*area.h,col,r);
      const iconSize=Math.min(size,step*.2);
      const dx=chartIcon(ctx,row,px-step*.45,y+h-s.unit*.53,iconSize);
      chartLabel(ctx,s,row.label,px+dx/2,y+h-s.unit*.53,size,step*.9-dx,'center');
      if(s.values) chartLabel(ctx,s,chartValue(s.format,value,row.unit),px,z+(row.value<0?1:-1)*size*.6,size*.79,step*.95,'center',s.ink,700);
    }else{
      const py=area.y+(i+.5)*step;
      if(percent) chartRect(ctx,area.x,py-thickness/2,area.w,thickness,s.gridColor,r);
      chartRect(ctx,area.x+l*area.w,py-thickness/2,delta*area.w,thickness,col,r);
      const rank=s.type==='rank'?String(i+1).padStart(2,'0')+'  ':'';
      const dx=chartIcon(ctx,row,x,py,size);
      chartLabel(ctx,s,rank+row.label,x+dx,py,size,left-s.unit*.5-dx);
      if(s.values) chartLabel(ctx,s,chartValue(s.format,value,percent?'%':row.unit),x+w,py,size,right-s.unit*.25,'right');
    }
  });
}
function chartLine(ctx,s,b){
  const {x,y,w,h}=b, [lo,hi]=s.domain, n=s.rows.length;
  const pad=s.axes?s.unit*3.1:s.unit*.65;
  const area={x:x+pad,y:y+s.unit*.75,w:Math.max(1,w-2*pad),h:Math.max(1,h-s.unit*2.25)};
  const step=area.w/Math.max(1,n-1);
  const points=s.rows.map((row,i)=>[area.x+(n===1?area.w/2:i*step),area.y+area.h*(1-(row.value-lo)/(hi-lo||1))]);
  chartAxis(ctx,s,area,true);
  ctx.lineCap='round';
  for(let i=1;i<n;i++){
    const q=s.lineProgress(i,n), a=points[i-1], p=points[i];
    if(q>0) chartRule(ctx,a[0],a[1],lerp(a[0],p[0],q),lerp(a[1],p[1],q),s.colors[i],s.unit*.19);
  }
  points.forEach(([px,py],i)=>{
    const q=i?s.lineProgress(i,n):s.progress[0];
    const row=s.rows[i], labelW=Math.min(step*.9,pad*2);
    const dx=chartIcon(ctx,row,px-labelW/2,y+h-s.unit*.56,Math.min(s.unit*.65,labelW*.22));
    chartLabel(ctx,s,row.label,px+dx/2,y+h-s.unit*.56,s.unit*.8,labelW-dx,'center',s.muted);
    if(q<=0||(i&&q<1)) return;
    ctx.beginPath(); ctx.arc(px,py,s.unit*.21,0,TAU); ctx.fillStyle=s.colors[i]; ctx.fill();
    if(s.values) chartLabel(ctx,s,chartValue(s.format,row.value,row.unit),px,py-s.unit*.54,s.unit*.68,labelW,'center');
  });
}
function chartRing(ctx,x,y,r,inner,angle,length,color){
  if(length<=0) return;
  ctx.beginPath();
  ctx.arc(x,y,r,angle,angle+length);
  if(inner>0) ctx.arc(x,y,inner,angle+length,angle,true);
  else ctx.lineTo(x,y);
  ctx.closePath(); ctx.fillStyle=color; ctx.fill();
}
function chartPie(ctx,s,b){
  const {x,y,w,h}=b, side=s.legend&&w/h>=1.12, count=s.rows.length;
  const legendCols=side?1:Math.min(3,Math.max(1,Math.floor(w/(s.unit*6))));
  const legendRows=Math.ceil(count/legendCols);
  const legendSize=Math.min(s.unit*.88,(side?h*.88:h*.37)/legendRows);
  const chartW=side?w*.58:w, chartH=s.legend&&!side?h-legendRows*legendSize:h;
  const radius=Math.min(chartW,chartH)*.45, cx=x+chartW/2, cy=y+chartH/2;
  const inner=s.type==='donut'?radius*.65:0;
  const total=s.rows.reduce((sum,row)=>sum+Math.max(0,row.value),0);
  let angle=-Math.PI/2;
  s.rows.forEach((row,i)=>{
    const share=total?Math.max(0,row.value)/total:0, length=share*TAU;
    chartRing(ctx,cx,cy,radius,inner,angle,length*s.progress[i],s.colors[i]);
    if(s.values&&share>=.065&&s.progress[i]>=1){
      const a=angle+length/2, r=radius*(inner ? .82 : .68);
      const label=chartValue(s.format,100*share,'%');
      ctx.save();
      ctx.strokeStyle='#191820'; ctx.fillStyle='#ffffff';
      ctx.font=`800 ${s.unit*.76}px "${s.font}", sans-serif`;
      ctx.lineWidth=s.unit*.14; ctx.lineJoin='round'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.strokeText(label,cx+r*Math.cos(a),cy+r*Math.sin(a),radius*.52);
      ctx.fillText(label,cx+r*Math.cos(a),cy+r*Math.sin(a),radius*.52);
      ctx.restore();
    }
    angle+=length;
    if(!s.legend) return;
    const colW=(side?w-chartW:w)/legendCols;
    const lx=x+(side?chartW:0)+(i%legendCols)*colW;
    const ly=y+(side?(h-legendRows*legendSize)/2:chartH)+(Math.floor(i/legendCols)+.5)*legendSize;
    chartRect(ctx,lx,ly-legendSize*.16,legendSize*.32,legendSize*.32,s.colors[i],legendSize*.08);
    const dx=chartIcon(ctx,row,lx+legendSize*.5,ly,legendSize*.58);
    const value=s.values?'  '+chartValue(s.format,row.value*s.progress[i],row.unit):'';
    chartLabel(ctx,s,row.label+value,lx+legendSize*.5+dx,ly,legendSize*.68,colW-legendSize*.68-dx);
  });
  if(!total) chartRing(ctx,cx,cy,radius,inner,-Math.PI/2,TAU,s.gridColor);
}
function chartCards(ctx,s,b){
  const {x,y,w,h}=b, count=s.rows.length;
  const columnAspect=count<=2 ? .9 : .55;
  const cols=Math.min(count,Math.max(1,Math.floor(w/(h*columnAspect))));
  const rows=Math.ceil(count/cols);
  const stepX=w/cols,stepY=h/rows;
  s.rows.forEach((row,i)=>{
    const px=x+(i%cols+.5)*stepX, py=y+(Math.floor(i/cols)+.5)*stepY;
    const q=s.progress[i], col=s.colors[i], size=Math.min(stepY*.28,stepX*.28);
    const width=stepX*(1-s.gap*.42), percent=s.type==='percent';
    const value=(percent?clamp(row.value,0,100):row.value)*q;
    const labelSize=Math.min(size*.42,s.unit*1.04), labelY=py+stepY*.36;
    if(percent){
      const r=Math.min(width,stepY)*.42, centerY=py-stepY*.08;
      chartRing(ctx,px,centerY,r,r*.86,-Math.PI/2,TAU,s.gridColor);
      chartRing(ctx,px,centerY,r,r*.86,-Math.PI/2,TAU*value/100,col);
      if(s.values) chartLabel(ctx,s,chartValue(s.format,value,'%'),px,centerY,size*.74,r*1.45,'center');
    }else{
      chartRule(ctx,px-width*.42,py+stepY*.15,px+width*.42,py+stepY*.15,col,s.unit*.14);
      chartLabel(ctx,s,chartValue(s.format,value,row.unit),px,py-stepY*.065,size,width,'center',col,800);
    }
    const dx=chartIcon(ctx,row,px-width/2,labelY,labelSize);
    chartLabel(ctx,s,row.label,px+dx/2,labelY,labelSize,width-dx,'center',s.muted);
  });
}
const chartBackgroundMode=c=>c.bgMode||(c.img_chartBackground?'image':'none');
const chartBackdropConfigs=new WeakMap(),chartBackdropLayers=new WeakMap();
function chartDrawBackground(ctx,W,H,t,c){
  const mode=chartBackgroundMode(c);
  if(mode==='none'||(mode==='image'&&!c.img_chartBackground)) return;
  const opacity=chartNum(c.chartBackgroundOpacity??100,100,0,100)/100;
  if(!opacity) return;
  let background=chartBackdropConfigs.get(c);
  if(!background){
    background={...c,bgMode:mode,tema:Object.hasOwn(THEMES,c.backgroundTheme)?c.backgroundTheme:'manada',
      img_motionBg:c.img_chartBackground,backgroundMatte:false};
    chartBackdropConfigs.set(c,background);
  }
  const time=c.chartBackgroundAnimate===false?0:['theme','brand','credits'].includes(mode)?t*background.motionSpeed:t;
  if(opacity===1){
    studioBackgroundPaint(ctx,W,H,time,background,true);
    return;
  }
  let buffer=chartBackdropLayers.get(ctx.canvas);
  if(!buffer||buffer.width!==W||buffer.height!==H){
    buffer=new OffscreenCanvas(W,H);
    chartBackdropLayers.set(ctx.canvas,buffer);
  }
  const layer=buffer.getContext('2d');
  kitClear(layer,W,H,background,true);
  studioBackgroundPaint(layer,W,H,time,background,true);
  ctx.save();
  ctx.globalAlpha*=opacity;
  ctx.drawImage(buffer,0,0);
  ctx.restore();
}
function chartDraw(ctx,W,H,t,c,alpha){
  kitClear(ctx,W,H,c,alpha);
  if(!alpha&&c.bg==='alpha'&&!c._live) chartRect(ctx,0,0,W,H,'#000000');
  chartDrawBackground(ctx,W,H,t,c);
  const data=chartPrepare(c), {rows,timing,style}=data, box=chartBox(c,W,H);
  const unit=Math.min(box.w,box.h)/23;
  const {x,y,w,h}=box;
  const ease=p=>c.aEase==='linear'?clamp(p):clamp(animCurve(c,p));
  const phase=i=>t>=timing.ready?1:ease((t-timing.start-i*timing.stagger)/timing.growth);
  const s={...data,unit,type:c.chartType,progress:rows.map((_,i)=>phase(i)),
    lineProgress:(i,n)=>timing.stagger?phase(i):clamp(phase(0)*(n-1)-i+1),
    axes:c.chartAxes,grid:c.chartGrid,legend:c.chartLegend,values:c.chartValues,
    gridColor:data.muted+'38',gap:chartNum(c.chartGap,38,5,85)/100,
    outline:unit*chartNum(c.chartOutline,0,0,35)/100,shadow:unit*chartNum(c.chartShadow,10,0,100)/100};
  const paint=()=>{
    const title=chartText(c.chartTitle,100), subtitle=chartText(c.chartSubtitle,100);
    const inset=c.chartPanel?unit*.8:0;
    if(c.chartPanel) chartRect(ctx,x,y,w,h,chartColor(c.chartPanelColor)||'#161923',unit*style.radius*6);
    const left=x+inset,right=w-2*inset, header=(title?unit*2.17:0)+(subtitle?unit*1.08:0);
    if(title) chartLabel(ctx,s,title,left,y+inset+unit*.76,unit*1.66,right,'left',s.ink,800);
    if(subtitle) chartLabel(ctx,s,subtitle,left,y+inset+(title?unit*2.28:unit*.45),unit*.75,right,'left',s.muted,500);
    if(header) chartRule(ctx,left,y+inset+header-unit*.12,left+right,y+inset+header-unit*.12,s.gridColor,unit*.07);
    if(!rows.length) return;
    const inner={x:left,y:y+inset+header+unit*.35,w:right,h:h-2*inset-header-unit*.4};
    if(s.type==='compare'&&rows.length===2&&rows[0].unit===rows[1].unit&&s.values){
      const delta=rows[1].value*s.progress[1]-rows[0].value*s.progress[0];
      inner.h-=unit*1.2;
      chartLabel(ctx,s,'Δ  '+(delta>0?'+':'')+chartValue(s.format,delta,rows[0].unit),x+w-inset,y+h-inset-unit*.4,unit*.83,right,'right',s.muted);
    }
    if(s.type==='line') chartLine(ctx,s,inner);
    else if(['pie','donut'].includes(s.type)) chartPie(ctx,s,inner);
    else if(['number','percent'].includes(s.type)) chartCards(ctx,s,inner);
    else chartBars(ctx,s,inner,s.type==='vertical');
  };
  const bounds={x0:x,y0:y,x1:x+w,y1:y+h};
  ctx.save();
  if(c.chartEnter!=='none'&&t<timing.enter) animComposite(ctx,null,W,H,c,c.chartEnter,t/timing.enter,bounds,t,paint);
  else if(c.chartExit!=='none'&&t>timing.holdEnd) animComposite(ctx,null,W,H,c,c.chartExit,clamp((timing.end-t)/timing.leave),bounds,t,paint);
  else paint();
  ctx.restore();
}
ELEMENTS.chartsStudio={
  label:'Gráficos y estadísticas',full:true,nativeAnim:true,
  defaults:{...STUDIO_BACKGROUND_DEFAULTS,motionMove:false,motionCapsule:true,backgroundTheme:'manada',chartBackgroundOpacity:100,
    chartBackgroundAnimate:true,chartRows:CHART_DEFAULT_ROWS,chartType:'horizontal',chartTitle:'Distancias por ruta',chartSubtitle:'',
    chartStyle:'documentary',chartFont:'style',chartTop:5,chartPrecision:0,chartLocale:'es',chartGrouping:true,
    chartAccent:'',chartInk:'',chartPanel:false,chartPanelColor:'#161923',chartAxes:true,chartGrid:true,chartLegend:true,
    chartValues:true,chartGap:38,chartOutline:0,chartShadow:10,...CHART_LAYOUT,
    chartOrder:'sequence',chartDuration:1.7,chartDelay:.15,chartStagger:.12,chartHold:1.5,
    chartEnter:'fade',chartExit:'none',chartEnterTime:.35,chartExitTime:.35,aEase:'smooth',s_chartDone:'none'},
  noLayout:['posV','posH','offX','offY','scale','fxSize','fxGlow','card','font','d3','d3Int','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  sounds:[['chartDone','Cierre de los datos','end','chime']],
  dur:c=>chartTiming(c).end,
  cues:c=>[['chartDone',Math.max(.01,chartTiming(c).ready-.001)]],
  still:c=>chartTiming(c).ready,
  name:()=> 'Graficos_y_estadisticas',
  upgrade:c=>{
    c.bgMode=chartBackgroundMode(c);
    if(!Object.hasOwn(THEMES,c.backgroundTheme)) c.backgroundTheme='manada';
  },
  draw:chartDraw,
  assetRefs(c,refs){ for(const row of chartRows(c)) if(row.asset) refs.add(row.asset); }
};
