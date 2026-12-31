// Proyección equirectangular. La cámara usa longitud y latitud en grados.
function routeView(w,h,c){
  const scale=Math.min(w/372,h/192)*c.zoom;
  const lon=clamp(c.lon,-Math.max(0,180-w/(2*scale)),Math.max(0,180-w/(2*scale)));
  const lat=clamp(c.lat,-Math.max(0,90-h/(2*scale)),Math.max(0,90-h/(2*scale)));
  return {scale,lon,lat,x:w/2-lon*scale,y:h/2+lat*scale};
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

function routeLegs(points){
  return points.slice(1).map(([lon,lat],i)=>{
    const [x,y]=points[i];
    // En el antimeridiano, usar el tramo corto y dibujar a ambos lados del mapa.
    const dx=(lon-x+540)%360-180, dy=lat-y;
    return {x,y,dx,dy,length:Math.hypot(dx,dy)};
  });
}

function routeDraw(ctx,w,h,t,c){
  const v=routeView(w,h,c), {scale,x,y}=v;
  ctx.save();
  ctx.fillStyle='#0e1e31';
  ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  ctx.fillStyle='#344e58';
  ctx.strokeStyle='#759197';
  ctx.lineWidth=1/scale;
  ctx.fill(routeLandPath(),'evenodd');
  ctx.stroke(routeLandPath());
  ctx.restore();

  const points=c.points.filter(Boolean);
  const phase=clamp(t/c.duration);
  const progress=c.aEase==='linear'?phase:c.aEase==='inOut'?easeIO(phase):animCurve(c,phase);
  // Esperar a tener los dos extremos. Una parada pendiente tampoco se salta.
  if(points.length===c.points.length&&progress>0){
    const legs=routeLegs(points);
    let remaining=progress*legs.reduce((sum,leg)=>sum+leg.length,0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x-180*scale,y-90*scale,360*scale,180*scale);
    ctx.clip();
    ctx.beginPath();
    for(const leg of legs){
      if(!leg.length) continue;
      const portion=Math.min(1,remaining/leg.length);
      for(const wrap of [-360,0,360]){
        const startX=x+(leg.x+wrap)*scale, startY=y-leg.y*scale;
        ctx.moveTo(startX,startY);
        ctx.lineTo(startX+leg.dx*portion*scale,startY-leg.dy*portion*scale);
      }
      remaining-=leg.length;
      if(remaining<=0) break;
    }
    ctx.strokeStyle=c.color;
    ctx.lineWidth=c.width;
    ctx.lineCap='round';
    ctx.stroke();
    ctx.restore();
  }

  ctx.font='600 22px Inter, sans-serif';
  ctx.textBaseline='bottom';
  for(const [lon,lat,name] of points){
    const px=x+lon*scale, py=y-lat*scale;
    if(c.markers){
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
      const labelX=px+(right?12:-12);
      ctx.textAlign=right?'left':'right';
      ctx.lineJoin='round';
      ctx.lineWidth=4;
      ctx.strokeStyle='#0e1e31';
      ctx.strokeText(name,labelX,py-5);
      ctx.fillStyle='#fff';
      ctx.fillText(name,labelX,py-5);
    }
  }
  ctx.restore();
}

ELEMENTS.mapsRoute={full:true,dur:c=>c.duration,draw:routeDraw,cues:()=>[]};
