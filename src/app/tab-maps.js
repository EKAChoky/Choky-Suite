const ROUTE_STOP_LIMIT=12;
const routeJob={cfg:{
  kind:'mapsRoute',points:[null,null],color:'#ffad52',width:5,duration:5,aEase:'linear',
  names:true,markers:true,zoom:1,lon:0,lat:0,speed:1,hold:0,
  camera:'manual',animateStops:false,style:'solid',vehicle:'none',wrap:false
},ub:{}};
let routePointIndex=0,routeDrag=null,routeSearchFrame=0;
const routeCitySources=[...ROUTE_CITIES,...ROUTE_CANADA_CITIES,...ROUTE_EXTRA_CITIES];
const routeCityIndex=[];
const routeCountryNames=new Map();
const routeSpanishNames={'Mexico City':'Ciudad de México','Bogota':'Bogotá','New York':'Nueva York',
  'London':'Londres','Rome':'Roma','Beijing':'Pekín','Tokyo':'Tokio','Lisbon':'Lisboa','Moscow':'Moscú'};
const routeCountriesEs=new Intl.DisplayNames(['es'],{type:'region'});
const routeCountriesEn=new Intl.DisplayNames(['en'],{type:'region'});
const routeConfig=()=>routeJob.cfg;
const routePointLabel=i=>i===0?'Origen':i===routeConfig().points.length-1?'Destino':`Parada ${i}`;
const routeNormalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();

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
  const point=points[routePointIndex];
  $('routeLongitude').value=point?.[0]??'';
  $('routeLatitude').value=point?.[1]??'';
  $('routePointName').value=point?.[2]??'';
}

function routeSyncDuration(showEnd=false){
  const duration=routeDuration(routeConfig());
  $('scrub').max=duration;
  tt=showEnd&&!playing?duration:Math.min(tt,duration);
  $('scrub').value=tt;
  if(playing) t0=performance.now()-tt*1000;
}

function routeSetPoints(points){
  routeUpdate({points});
  routeSyncDuration(true);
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

function routeIndexCity(i){
  const [name,region,code,lon,lat,...aliases]=routeCitySources[i];
  if(!routeCountryNames.has(code)){
    const names=/^[A-Z]{2}$/.test(code)?[routeCountriesEs.of(code),routeCountriesEn.of(code)]:['',''];
    routeCountryNames.set(code,names);
  }
  const [country,countryEn]=routeCountryNames.get(code);
  const label=Object.hasOwn(routeSpanishNames,name)?routeSpanishNames[name]:name;
  return {i,detail:[...new Set([label,region,country].filter(Boolean))].join(' · '),
    titles:[...new Set([label,name,...aliases].map(routeNormalize))],
    keywords:routeNormalize([label,name,region,country,countryEn,code,...aliases].join(' ')),
    point:[lon,lat,label]};
}

function routeFindCities(){
  cancelAnimationFrame(routeSearchFrame);
  routeSearchFrame=0;
  const query=routeNormalize($('routeQuery').value);
  const results=$('routeResults');
  const use=$('routeUseCity');
  use.disabled=true;
  if(query.length<2){
    results.replaceChildren(new Option('Escribe al menos dos caracteres',''));
    return;
  }
  results.replaceChildren(new Option('Buscando…',''));
  const words=query.split(/\s+/);
  const groups=[[],[],[]];
  let i=0;
  function scan(){
    // Cede el hilo al lienzo y al teclado, incluso durante la primera indexación.
    const deadline=performance.now()+4;
    do {
      const city=routeCityIndex[i]??(routeCityIndex[i]=routeIndexCity(i));
      i++;
      if(!words.every(word=>city.keywords.includes(word))) continue;
      const rank=city.titles.includes(query)?0:city.titles.some(title=>title.startsWith(words[0]))?1:2;
      if(groups[rank].length<25) groups[rank].push(city);
    } while(i<routeCitySources.length&&performance.now()<deadline);
    if(i<routeCitySources.length) {
      routeSearchFrame=requestAnimationFrame(scan);
      return;
    }
    routeSearchFrame=0;
    const matches=groups.flat().slice(0,25);
    results.replaceChildren(...matches.map(city=>new Option(city.detail,city.i)));
    if(!matches.length) results.add(new Option('Sin coincidencias',''));
    use.disabled=!matches.length;
  }
  routeSearchFrame=requestAnimationFrame(scan);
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
$('routeManualForm').addEventListener('submit',e=>{
  e.preventDefault();
  const lat=$('routeLatitude').valueAsNumber, lon=$('routeLongitude').valueAsNumber;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180) return;
  routeAssign([lon,lat,$('routePointName').value.trim()]);
  $('routePoint').focus();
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

for(const [id,key] of [['Color','color'],['Width','width'],['Duration','duration'],['Speed','speed'],['Hold','hold'],
  ['Ease','aEase'],['Names','names'],['Markers','markers'],['AnimateStops','animateStops'],
  ['Style','style'],['Vehicle','vehicle'],['Camera','camera']]){
  const input=$('route'+id);
  input.addEventListener('input',()=>{
    if(!input.validity.valid||(input.type==='number'&&!Number.isFinite(input.valueAsNumber))) return;
    const value=input.type==='number'?input.valueAsNumber:input.type==='checkbox'?input.checked:input.value;
    routeUpdate({[key]:value});
    if(['duration','speed','hold'].includes(key)) routeSyncDuration(true);
    if(key==='camera') routeZoomButtons(routeCurrentView().zoom);
  });
  if(input.type==='number') input.addEventListener('blur',()=>{ input.value=routeConfig()[key]; });
}

const routeCurrentView=()=>routeFrame(cv.width,cv.height,tt,routeConfig()).view;
function routeZoomButtons(zoom){
  $('routeZoomOut').disabled=zoom<=1;
  $('routeZoomIn').disabled=zoom>=ROUTE_MAX_ZOOM;
}
function routeSetCamera(patch){
  const camera={...routeCurrentView(),...patch};
  const view=routeView(cv.width,cv.height,camera);
  routeUpdate({camera:'manual',zoom:view.zoom,lon:routeLongitude(view.lon),lat:view.lat,wrap:view.wrap});
  $('routeCamera').value='manual';
  routeZoomButtons(view.zoom);
}
function routeZoom(factor){
  routeSetCamera({zoom:clamp(routeCurrentView().zoom*factor,1,ROUTE_MAX_ZOOM)});
}
$('routeZoomIn').addEventListener('click',()=>routeZoom(1.5));
$('routeZoomOut').addEventListener('click',()=>routeZoom(1/1.5));
$('routeReset').addEventListener('click',()=>routeSetCamera({zoom:1,lon:0,lat:0,wrap:false}));
$('routePlace').addEventListener('click',()=>{
  const active=!cv.classList.contains('route-placing');
  routeSetPlacement(active);
  if(active){
    if(routeConfig().camera!=='manual'){
      if(playing) $('scrub').dispatchEvent(new Event('input'));
      routeSetCamera({});
    }
    say('routeNotice','Haz clic en el mapa o pulsa Intro para colocar el punto en el centro.');
    cv.focus();
  } else say('routeNotice','Colocación cancelada.');
});
function routePlaceAt(lon,lat){
  if(Math.abs(lon)>180||Math.abs(lat)>90){
    say('routeNotice','Elige un punto dentro del mapa.');
    return;
  }
  routeAssign([Number(lon.toFixed(4)),Number(lat.toFixed(4)),$('routePointName').value.trim()]);
  $('routePoint').focus();
}
cv.addEventListener('pointerdown',e=>{
  if(curTab!=='maps'||!e.isPrimary||e.button!==0) return;
  cv.setPointerCapture(e.pointerId);
  const rect=cv.getBoundingClientRect(), view=routeCurrentView();
  routeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,rect,view,moved:false};
});
cv.addEventListener('pointermove',e=>{
  if(routeDrag?.id!==e.pointerId) return;
  const {x,y,rect,view}=routeDrag, dx=e.clientX-x,dy=e.clientY-y;
  if(!routeDrag.moved&&Math.hypot(dx,dy)<4) return;
  routeDrag.moved=true;
  routeSetCamera({zoom:view.zoom,wrap:view.wrap,lon:view.lon-dx*cv.width/(rect.width*view.scale),
    lat:view.lat+dy*cv.height/(rect.height*view.scale)});
});
cv.addEventListener('pointerup',e=>{
  if(routeDrag?.id!==e.pointerId) return;
  const {rect,view,moved}=routeDrag;
  routeDrag=null;
  if(moved||!cv.classList.contains('route-placing')) return;
  const lon=((e.clientX-rect.left)*cv.width/rect.width-view.x)/view.scale;
  routePlaceAt(view.wrap?routeLongitude(lon):lon,(view.y-(e.clientY-rect.top)*cv.height/rect.height)/view.scale);
});
cv.addEventListener('lostpointercapture',e=>{ if(routeDrag?.id===e.pointerId) routeDrag=null; });
cv.addEventListener('keydown',e=>{
  if(curTab!=='maps') return;
  const {lon,lat,scale,wrap}=routeCurrentView();
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
  if(Object.hasOwn(arrows,e.key)){
    e.preventDefault();
    const [dx,dy]=arrows[e.key], step=48/scale;
    routeSetCamera({lon:lon+dx*step,lat:lat+dy*step});
  } else if(e.key==='Enter'&&cv.classList.contains('route-placing')){
    e.preventDefault();
    routePlaceAt(wrap?routeLongitude(lon):lon,lat);
  }
});

TAB_READY.add('maps');
TAB_PREVIEW.add('maps');
TAB_HOOKS.maps=()=>setPreviewAspect('16:9');
addTabLife('maps',{
  onShow(){
    routeFindCities();
    cv.tabIndex=0;
    cv.setAttribute('aria-label','Mapa mundial interactivo');
    cv.setAttribute('aria-describedby','routeMapHelp');
  },
  onHide(){
    cancelAnimationFrame(routeSearchFrame);
    routeSearchFrame=0;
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
