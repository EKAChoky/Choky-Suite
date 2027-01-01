// Proyección equirectangular. La cámara usa longitud y latitud en grados.
const ROUTE_MAX_ZOOM=64;
const routeLongitude=lon=>((lon+180)%360+360)%360-180;
const routeScale=(w,h)=>Math.min(w/372,h/192);
const routeTravel=c=>c.duration/(c.speed??1);
const routeDuration=c=>routeTravel(c)+(c.hold??0);
const routeProgress=(c,phase)=>c.aEase==='linear'?phase:c.aEase==='inOut'?easeIO(phase):animCurve(c,phase);

function routeView(w,h,c){
  const scale=routeScale(w,h)*c.zoom;
  const limitX=Math.max(0,180-w/(2*scale)), limitY=Math.max(0,90-h/(2*scale));
  const lon=c.wrap?c.lon:clamp(c.lon,-limitX,limitX);
  const lat=clamp(c.lat,-limitY,limitY);
  return {scale,lon,lat,zoom:c.zoom,wrap:c.wrap,x:w/2-lon*scale,y:h/2+lat*scale};
}

let routeLand;
function routeLandPath(){
  if(routeLand) return routeLand;
  routeLand=new Path2D();
  for(const polygon of ROUTE_COUNTRIES){
    for(const ring of polygon){
      const [[x,y],...rest]=ring;
      routeLand.moveTo(x,-y);
      for(const [lon,lat] of rest) routeLand.lineTo(lon,-lat);
      routeLand.closePath();
    }
  }
  return routeLand;
}

function routePlan(c){
  const points=c.points.filter(Boolean);
  if(points.length!==c.points.length) return null;
  const vertices=[{lon:points[0][0],lat:points[0][1],distance:0}];
  for(let i=1;i<points.length;i++){
    const previous=vertices[i-1];
    // Longitudes continuas para cruzar el antimeridiano por el tramo corto.
    const dx=routeLongitude(points[i][0]-points[i-1][0]);
    const lat=points[i][1];
    vertices.push({lon:previous.lon+dx,lat,distance:previous.distance+Math.hypot(dx,lat-previous.lat)});
  }
  const total=vertices.at(-1).distance, travel=routeTravel(c);
  for(const vertex of vertices){
    const fraction=total?vertex.distance/total:0;
    if(c.aEase==='linear'||fraction===0||fraction===1) vertex.arrival=travel*fraction;
    else {
      let low=0,high=1;
      for(let i=0;i<22;i++){
        const mid=(low+high)/2;
        if(routeProgress(c,mid)<fraction) low=mid;
        else high=mid;
      }
      vertex.arrival=travel*(low+high)/2;
    }
  }
  const longitudes=vertices.map(v=>v.lon), latitudes=vertices.map(v=>v.lat);
  return {vertices,total,minLon:Math.min(...longitudes),maxLon:Math.max(...longitudes),
    minLat:Math.min(...latitudes),maxLat:Math.max(...latitudes)};
}

let routePlanConfig,routePlanValue;
function routeCurrentPlan(c){
  if(routePlanConfig!==c){
    routePlanConfig=c;
    routePlanValue=routePlan(c);
  }
  return routePlanValue;
}

function routePosition(plan,distance){
  const {vertices}=plan;
  let next=vertices.findIndex((v,i)=>i>0&&v.distance>distance);
  if(next<0){
    next=vertices.length-1;
    while(next>1&&vertices[next].distance===vertices[next-1].distance) next--;
  }
  const a=vertices[next-1], b=vertices[next], length=b.distance-a.distance;
  const portion=length?clamp((distance-a.distance)/length):0;
  return {lon:lerp(a.lon,b.lon,portion),lat:lerp(a.lat,b.lat,portion),
    angle:Math.atan2(a.lat-b.lat,b.lon-a.lon)};
}

function routeFrame(w,h,t,c){
  const plan=routeCurrentPlan(c), phase=clamp(t/routeTravel(c));
  const distance=plan?routeProgress(c,phase)*plan.total:0;
  const position=plan?routePosition(plan,distance):null;
  let camera=c;
  if(plan&&c.camera&&c.camera!=='manual'){
    const lonSpan=plan.maxLon-plan.minLon, latSpan=plan.maxLat-plan.minLat;
    const centerLon=lonSpan<360?(plan.minLon+plan.maxLon)/2:0, centerLat=(plan.minLat+plan.maxLat)/2;
    const fit=Math.min(w*.82/Math.max(5,lonSpan),h*.78/Math.max(3,latSpan))/routeScale(w,h);
    const zoom=clamp(fit,1,ROUTE_MAX_ZOOM);
    const transition=easeIO(clamp(phase/.35));
    camera={lon:centerLon,lat:centerLat,zoom,wrap:true};
    if(c.camera==='zoom') camera.zoom=lerp(Math.max(1,zoom*.62),zoom,easeIO(phase));
    if(c.camera==='follow'){
      camera.lon=lerp(centerLon,position.lon,transition);
      camera.lat=lerp(centerLat,position.lat,transition);
      camera.zoom=lerp(zoom,Math.min(ROUTE_MAX_ZOOM,zoom*1.75),transition);
    }
  }
  return {view:routeView(w,h,camera),plan,distance,position};
}

function routeCopies(v,w,minLon,maxLon){
  const first=Math.ceil((-v.x/v.scale-maxLon)/360);
  const last=Math.floor(((w-v.x)/v.scale-minLon)/360);
  const offsets=[];
  for(let i=first;i<=last;i++) offsets.push(i*360);
  return offsets;
}

function routeStroke(ctx,w,v,plan,distance,c){
  if(!plan||distance<=0) return;
  const {scale,x,y}=v;
  const neon=c.style==='neon', radius=neon?clamp(c.neonRadius??16,2,48):0;
  const margin=(c.width*4+radius*3)/scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(v.wrap?0:x-180*scale,y-90*scale,v.wrap?w:360*scale,180*scale);
  ctx.clip();
  ctx.beginPath();
  for(const offset of routeCopies(v,w,plan.minLon-margin,plan.maxLon+margin)){
    const first=plan.vertices[0];
    ctx.moveTo(x+(first.lon+offset)*scale,y-first.lat*scale);
    for(let i=1;i<plan.vertices.length;i++){
      const a=plan.vertices[i-1], b=plan.vertices[i];
      const length=b.distance-a.distance;
      if(!length) continue;
      const portion=Math.min(1,(distance-a.distance)/length);
      ctx.lineTo(x+(lerp(a.lon,b.lon,portion)+offset)*scale,y-lerp(a.lat,b.lat,portion)*scale);
      if(portion<1) break;
    }
  }
  ctx.strokeStyle=c.color;
  ctx.lineWidth=c.width;
  ctx.lineJoin=ctx.lineCap='round';
  if(c.style==='dashed') ctx.setLineDash([c.width*2.5,c.width*2]);
  if(c.style==='glow'){
    ctx.globalAlpha=.23;
    ctx.lineWidth=c.width*3.5;
    ctx.stroke();
    ctx.globalAlpha=.45;
    ctx.lineWidth=c.width*2;
    ctx.stroke();
    ctx.globalAlpha=1;
    ctx.lineWidth=c.width;
  }
  if(neon){
    const intensity=clamp(c.neonIntensity??75,0,100)/100;
    if(intensity){
      ctx.strokeStyle=c.neonColor||'#ff53d8';
      ctx.filter=`blur(${radius*ctx.getTransform().a*.45}px)`;
      ctx.globalAlpha=intensity;
      ctx.lineWidth=c.width+radius*.65;
      ctx.stroke();
      ctx.filter='none';
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle=c.color;
    ctx.lineWidth=c.width;
    ctx.stroke();
    ctx.globalAlpha=.85;
    ctx.strokeStyle='#ffffff';
    ctx.lineWidth=c.width*.35;
  }
  ctx.stroke();
  ctx.restore();
}

// Siluetas originales orientadas hacia +X, con detalles propios para cada vehículo.
const ROUTE_VEHICLE_SHAPES={
  airplane:['M20 0 Q17 -4 8 -4 H2 L-6 -16 H-10 L-7 -4 H-15 L-19 -9 H-22 L-20 0 L-22 9 H-19 L-15 4 H-7 L-10 16 H-6 L2 4 H8 Q17 4 20 0Z',
    'M6 -3 Q12 0 6 3 L3 2 V-2Z'],
  car:['M-15 -6 Q-15 -9 -11 -9 H9 Q16 -9 17 -5 V5 Q16 9 9 9 H-11 Q-15 9 -15 6Z',
    'M-7 -7 H7 L10 -4 V4 L7 7 H-7 L-9 4 V-4Z M-11 -9 V-12 H-6 V-9 M5 -9 V-12 H10 V-9 M-11 9 V12 H-6 V9 M5 9 V12 H10 V9'],
  train:['M-19 -7 H-6 V7 H-19Z M-3 -9 H9 Q16 -9 19 0 Q16 9 9 9 H-3Z',
    'M6 -6 Q14 -6 16 0 Q14 6 6 6 L8 0Z M-16 -4 H-10 M-16 4 H-10 M-6 0 H-3'],
  boat:['M-16 -10 H1 Q12 -8 19 0 Q12 8 1 10 H-16 Q-20 0 -16 -10Z',
    'M-11 -6 H-1 L5 0 L-1 6 H-11Z M7 -4 L12 0 L7 4']
};
const routeVehicles=new Map();
function routeDrawVehicle(ctx,w,v,position,c){
  if(!position||!Object.hasOwn(ROUTE_VEHICLE_SHAPES,c.vehicle)) return;
  if(!routeVehicles.has(c.vehicle)){
    routeVehicles.set(c.vehicle,ROUTE_VEHICLE_SHAPES[c.vehicle].map(shape=>new Path2D(shape)));
  }
  const [body,details]=routeVehicles.get(c.vehicle);
  const {lon,lat,angle}=position, padding=24/v.scale;
  const offsets=v.wrap?routeCopies(v,w,lon-padding,lon+padding):[routeLongitude(lon)-lon];
  for(const offset of offsets){
    ctx.save();
    ctx.translate(v.x+(lon+offset)*v.scale,v.y-lat*v.scale);
    ctx.rotate(angle);
    ctx.fillStyle='#fff5e7';
    ctx.strokeStyle='#0e1e31';
    ctx.lineWidth=2;
    ctx.lineJoin='round';
    ctx.fill(body);
    ctx.stroke(body);
    ctx.fillStyle=c.color;
    ctx.fill(details);
    ctx.stroke(details);
    ctx.restore();
  }
}

function routeDrawPoints(ctx,w,h,t,c,v,plan){
  ctx.font='600 22px Inter, sans-serif';
  ctx.textBaseline='bottom';
  for(const [i,point] of c.points.entries()){
    if(!point) continue;
    const [lon,lat,name]=point, arrival=plan?.vertices[i].arrival;
    const py=v.y-lat*v.scale;
    if(py<-24||py>h+24) continue;
    const animated=c.animateStops&&arrival!==undefined;
    const age=t-arrival;
    const reveal=animated?easeIO(clamp(1+age/.23)):1;
    if(!reveal) continue;
    const padding=(name&&c.names?ctx.measureText(name).width+14:22)/v.scale;
    const offsets=v.wrap?routeCopies(v,w,lon-padding,lon+padding):[0];
    for(const offset of offsets){
      const px=v.x+(lon+offset)*v.scale;
      ctx.globalAlpha=reveal;
      if(c.markers){
        if(animated&&age>=0&&age<.5){
          ctx.beginPath();
          ctx.arc(px,py,8+16*(age/.5),0,Math.PI*2);
          ctx.strokeStyle=c.color;
          ctx.lineWidth=2;
          ctx.globalAlpha=1-age/.5;
          ctx.stroke();
          ctx.globalAlpha=reveal;
        }
        ctx.beginPath();
        ctx.arc(px,py,7,0,Math.PI*2);
        ctx.fillStyle=c.color;
        ctx.fill();
        ctx.strokeStyle='#0e1e31';
        ctx.lineWidth=2;
        ctx.stroke();
      }
      if(c.names&&name){
        const right=px+12+ctx.measureText(name).width<=w-4;
        const labelX=px+(right?12:-12), labelY=clamp(py-5+8*(1-reveal),24,h-4);
        ctx.textAlign=right?'left':'right';
        ctx.lineJoin='round';
        ctx.lineWidth=4;
        ctx.strokeStyle='#0e1e31';
        ctx.strokeText(name,labelX,labelY);
        ctx.fillStyle='#fff';
        ctx.fillText(name,labelX,labelY);
      }
    }
  }
  ctx.globalAlpha=1;
}

const routeBackdrops=new WeakMap();
function routeDraw(ctx,w,h,t,c,alpha){
  kitClear(ctx,w,h,c,alpha);
  const mode=c.bgMode??'solid';
  if(mode!=='none'){
    let background=routeBackdrops.get(c);
    if(!background){
      background={...c,bgMode:mode,motionBg1:c.motionBg1??'#0e1e31',tema:c.backgroundTheme||'manada',backgroundMatte:false};
      routeBackdrops.set(c,background);
    }
    studioBackgroundLayer(ctx,w,h,t,background,clamp(c.backgroundOpacity??100,0,100)/100);
  }
  // Las dimensiones del mapa y sus marcas escalan juntas con la misma proporción.
  const designScale=Math.min(w,h)/720;
  w/=designScale;
  h/=designScale;
  const frame=routeFrame(w,h,t,c), v=frame.view;
  ctx.save();
  ctx.scale(designScale,designScale);
  const offsets=v.wrap?routeCopies(v,w,-180,180):[0];
  for(const offset of offsets){
    ctx.save();
    ctx.translate(v.x+offset*v.scale,v.y);
    ctx.scale(v.scale,v.scale);
    ctx.fillStyle=c.landColor??'#344e58';
    ctx.strokeStyle=c.borderColor??'#759197';
    ctx.lineWidth=1/v.scale;
    ctx.globalAlpha=clamp(c.landOpacity??100,0,100)/100;
    ctx.fill(routeLandPath(),'evenodd');
    ctx.globalAlpha=1;
    ctx.stroke(routeLandPath());
    ctx.restore();
  }
  routeStroke(ctx,w,v,frame.plan,frame.distance,c);
  routeDrawVehicle(ctx,w,v,frame.position,c);
  routeDrawPoints(ctx,w,h,t,c,v,frame.plan);
  ctx.restore();
}

ELEMENTS.mapsRoute={
  label:'Recorrido animado',full:true,noSoundPanel:true,sounds:[],dur:routeDuration,still:routeDuration,
  name:()=> 'Mapa_Ruta',draw:routeDraw,cues:()=>[],
  noLayout:['posV','posH','offX','offY','scale','fxSize','fxGlow','card','font','d3','d3Int','h_anim','aIn','aOut','aEase','aDir','aInt','aLen']
};
