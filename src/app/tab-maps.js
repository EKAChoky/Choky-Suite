const ROUTE_STOP_LIMIT=12;
const routeJob={cfg:{
  kind:'mapsRoute',points:[null,null],color:'#ffad52',width:5,duration:5,aEase:'linear',
  names:true,markers:true,zoom:1,lon:0,lat:0
},ub:{}};
let routePointIndex=0,routeDrag=null,routeCityIndex;
const routeConfig=()=>routeJob.cfg;
const routePointLabel=i=>i===0?'Origen':i===routeConfig().points.length-1?'Destino':`Parada ${i}`;
const routeNormalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();

function routeUpdate(patch){
  routeJob.cfg={...routeConfig(),...patch};
  // El transporte comparte el lienzo. Invalida el último cuadro pausado.
  motionPreviewPaint=null;
}

function routeSetPlacement(active){
  $('routePlace').setAttribute('aria-pressed',String(active));
  $('routePlace').textContent=active?'Cancelar colocación':'Colocar en el mapa';
  cv.classList.toggle('route-placing',active);
}

function routeRefreshPoints(){
  const {points}=routeConfig(), last=points.length-1;
  $('routePoint').replaceChildren(...points.map((point,i)=>{
    const detail=point?(point[2]||`${point[1].toFixed(3)}°, ${point[0].toFixed(3)}°`):'Sin asignar';
    return new Option(`${routePointLabel(i)} · ${detail}`,i,false,i===routePointIndex);
  }));
  $('routeAddStop').disabled=points.length>=ROUTE_STOP_LIMIT+2;
  $('routeRemovePoint').disabled=!points[routePointIndex]&&(routePointIndex===0||routePointIndex===last);
  $('routeOrder').hidden=routePointIndex===0||routePointIndex===last;
  $('routeEarlier').disabled=routePointIndex<=1;
  $('routeLater').disabled=routePointIndex>=last-1;
}

function routeSetPoints(points){
  routeUpdate({points});
  if(!playing) tt=$('scrub').value=routeConfig().duration;
  routeRefreshPoints();
  say('routeNotice',points.every(Boolean)?'Ruta lista. Pulsa Probar para iniciar la animación.':
    'Asigna el origen, el destino y cada parada añadida.');
}

function routeAssign(point){
  const points=[...routeConfig().points];
  points[routePointIndex]=point;
  // Avanza al siguiente punto sin asignar para agilizar la entrada de la ruta.
  const next=points.indexOf(null,routePointIndex+1);
  if(next>=0) routePointIndex=next;
  routeSetPlacement(false);
  routeSetPoints(points);
}

function routeFindCities(){
  const query=routeNormalize($('routeQuery').value);
  const results=$('routeResults');
  if(query.length<2){
    results.replaceChildren(new Option('Escribe al menos dos caracteres',''));
    $('routeUseCity').disabled=true;
    return;
  }
  if(!routeCityIndex){
    const countries=new Intl.DisplayNames(['es'],{type:'region'});
    const spanishNames={'Mexico City':'Ciudad de México','Bogota':'Bogotá','New York':'Nueva York','London':'Londres',
      'Rome':'Roma','Beijing':'Pekín','Tokyo':'Tokio','Lisbon':'Lisboa','Moscow':'Moscú'};
    routeCityIndex=ROUTE_CITIES.map(([name,region,code,lon,lat,...aliases],i)=>{
      const label=Object.hasOwn(spanishNames,name)?spanishNames[name]:name;
      const country=/^[A-Z]{2}$/.test(code)?countries.of(code):'';
      return {i,detail:[label,region,country].filter(Boolean).join(' · '),
        title:routeNormalize(label),keywords:routeNormalize([label,name,region,country,...aliases].join(' ')),
        point:[lon,lat,label]};
    });
  }
  const words=query.split(/\s+/);
  const matches=routeCityIndex.filter(city=>words.every(word=>city.keywords.includes(word)));
  const rank=city=>city.title===query?0:city.title.startsWith(query)?1:2;
  matches.sort((a,b)=>rank(a)-rank(b));
  results.replaceChildren(...matches.slice(0,25).map(city=>new Option(city.detail,city.i)));
  if(!matches.length) results.add(new Option('Sin coincidencias',''));
  $('routeUseCity').disabled=!matches.length;
}

$('routeQuery').addEventListener('input',routeFindCities);
$('routeCityForm').addEventListener('submit',e=>{
  e.preventDefault();
  const id=$('routeResults').value;
  if(id==='') return;
  routeAssign(routeCityIndex[+id].point);
  $('routeQuery').value='';
  routeFindCities();
  $('routeQuery').focus();
});
$('routePoint').addEventListener('change',e=>{
  routePointIndex=+e.target.value;
  routeRefreshPoints();
});
$('routeAddStop').addEventListener('click',()=>{
  const points=[...routeConfig().points];
  routePointIndex=points.length-1;
  points.splice(routePointIndex,0,null);
  routeSetPoints(points);
  $('routeQuery').focus();
});
$('routeRemovePoint').addEventListener('click',()=>{
  const points=[...routeConfig().points];
  if(routePointIndex===0||routePointIndex===points.length-1) points[routePointIndex]=null;
  else points.splice(routePointIndex,1);
  routeSetPoints(points);
  $('routePoint').focus();
});
for(const [id,delta] of [['routeEarlier',-1],['routeLater',1]]){
  $(id).addEventListener('click',()=>{
    const points=[...routeConfig().points], target=routePointIndex+delta;
    [points[target],points[routePointIndex]]=[points[routePointIndex],points[target]];
    routePointIndex=target;
    routeSetPoints(points);
    if($(id).disabled) $('routePoint').focus();
  });
}

for(const [id,key] of [['Color','color'],['Width','width'],['Duration','duration'],
  ['Ease','aEase'],['Names','names'],['Markers','markers']]){
  const input=$('route'+id);
  input.addEventListener('input',()=>{
    if(!input.validity.valid||(input.type==='number'&&!Number.isFinite(input.valueAsNumber))) return;
    const value=input.type==='number'?input.valueAsNumber:input.type==='checkbox'?input.checked:input.value;
    routeUpdate({[key]:value});
    if(key==='duration'){
      $('scrub').max=value;
      if(!playing) tt=$('scrub').value=value;
    }
  });
  if(input.type==='number') input.addEventListener('blur',()=>{ input.value=routeConfig()[key]; });
}

function routeSetCamera(patch){
  const camera={...routeConfig(),...patch};
  const view=routeView(cv.width,cv.height,camera);
  routeUpdate({zoom:camera.zoom,lon:view.lon,lat:view.lat});
  $('routeZoomOut').disabled=camera.zoom<=1;
  $('routeZoomIn').disabled=camera.zoom>=12;
}
function routeZoom(factor){
  routeSetCamera({zoom:clamp(routeConfig().zoom*factor,1,12)});
}
$('routeZoomIn').addEventListener('click',()=>routeZoom(1.5));
$('routeZoomOut').addEventListener('click',()=>routeZoom(1/1.5));
$('routeReset').addEventListener('click',()=>routeSetCamera({zoom:1,lon:0,lat:0}));
$('routePlace').addEventListener('click',()=>{
  const active=!cv.classList.contains('route-placing');
  routeSetPlacement(active);
  if(active){
    say('routeNotice','Haz clic en el mapa o pulsa Intro para colocar el punto en el centro.');
    cv.focus();
  } else say('routeNotice','Colocación cancelada.');
});
function routePlaceAt(lon,lat){
  if(Math.abs(lon)>180||Math.abs(lat)>90){
    say('routeNotice','Elige un punto dentro del mapa.');
    return;
  }
  routeAssign([Number(lon.toFixed(4)),Number(lat.toFixed(4)),'']);
  $('routePoint').focus();
}
cv.addEventListener('pointerdown',e=>{
  if(curTab!=='maps'||!e.isPrimary||e.button!==0) return;
  cv.setPointerCapture(e.pointerId);
  const rect=cv.getBoundingClientRect(), view=routeView(cv.width,cv.height,routeConfig());
  routeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,rect,view,moved:false};
});
cv.addEventListener('pointermove',e=>{
  if(routeDrag?.id!==e.pointerId) return;
  const {x,y,rect,view}=routeDrag, dx=e.clientX-x,dy=e.clientY-y;
  if(!routeDrag.moved&&Math.hypot(dx,dy)<4) return;
  routeDrag.moved=true;
  routeSetCamera({lon:view.lon-dx*cv.width/(rect.width*view.scale),
    lat:view.lat+dy*cv.height/(rect.height*view.scale)});
});
cv.addEventListener('pointerup',e=>{
  if(routeDrag?.id!==e.pointerId) return;
  const {rect,view,moved}=routeDrag;
  routeDrag=null;
  if(moved||!cv.classList.contains('route-placing')) return;
  routePlaceAt(((e.clientX-rect.left)*cv.width/rect.width-view.x)/view.scale,
    (view.y-(e.clientY-rect.top)*cv.height/rect.height)/view.scale);
});
cv.addEventListener('lostpointercapture',e=>{ if(routeDrag?.id===e.pointerId) routeDrag=null; });
cv.addEventListener('keydown',e=>{
  if(curTab!=='maps') return;
  const {lon,lat,scale}=routeView(cv.width,cv.height,routeConfig());
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
  if(Object.hasOwn(arrows,e.key)){
    e.preventDefault();
    const [dx,dy]=arrows[e.key], step=48/scale;
    routeSetCamera({lon:lon+dx*step,lat:lat+dy*step});
  } else if(e.key==='Enter'&&cv.classList.contains('route-placing')){
    e.preventDefault();
    routePlaceAt(lon,lat);
  }
});

TAB_READY.add('maps');
TAB_PREVIEW.add('maps');
TAB_HOOKS.maps=()=>setPreviewAspect('16:9');
addTabLife('maps',{
  onShow(){
    cv.tabIndex=0;
    cv.setAttribute('aria-label','Mapa mundial interactivo');
    cv.setAttribute('aria-describedby','routeMapHelp');
  },
  onHide(){
    routeDrag=null;
    routeSetPlacement(false);
    cv.removeAttribute('tabindex');
    cv.removeAttribute('aria-label');
    cv.removeAttribute('aria-describedby');
  }
});
routeRefreshPoints();
routeFindCities();
routeSetCamera({});
