import assert from 'node:assert/strict';
import path from 'node:path';
import {openApp} from './kit-helpers.mjs';

const output=path.resolve('test-out/maps');
const {browser,page}=await openApp(output,{chokyTab:'maps'});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
  // La edición y el mapa deben funcionar con la red desactivada.
  await page.setOfflineMode(true);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='maps'&&!document.querySelector('#monitor').hidden);
  const search=async query=>{
    await page.type('#routeQuery',query);
    await page.waitForSelector('#routeUseCity:not([disabled])');
    const first=await page.$eval('#routeResults',select=>select.selectedOptions[0].text);
    await page.click('#routeUseCity');
    return first;
  };
  assert.match(await search('ciudad de mexico'),/^Ciudad de México/);
  assert.match(await search('tokyo'),/^Tokio/);
  await page.click('#routeAddStop');
  assert.match(await search('bogota'),/^Bogotá/);
  await page.click('#routeAddStop');
  await page.click('#routePlace');
  await page.keyboard.press('Enter');
  const points=()=>page.$$eval('#routePoint option',options=>options.map(option=>option.text));
  assert.deepEqual((await points()).map(label=>label.split(' · ')[0]),['Origen','Parada 1','Parada 2','Destino']);
  assert.match((await points())[2],/0\.000°, 0\.000°/);
  await page.click('#routeEarlier');
  assert.match((await points())[1],/0\.000°, 0\.000°/);
  const stage=await page.$('#cv');
  const bounds=await stage.boundingBox();
  await page.click('#routePlace');
  await page.mouse.click(bounds.x+bounds.width*.6,bounds.y+bounds.height*.45);
  assert.doesNotMatch((await points())[1],/0\.000°, 0\.000°/);
  console.log('1. Ciudades y países sin conexión, paradas en orden, colocación con teclado y puntero.');

  const rendered=await page.evaluate(()=>{
    const canvas=new OffscreenCanvas(720,360), ctx=canvas.getContext('2d',{willReadFrequently:true});
    const base={kind:'mapsRoute',points:[[-80,0,'A'],[0,0,'B'],[80,0,'C']],duration:4,
      zoom:1,lon:0,lat:0,aEase:'linear',color:'#ff0000',width:7,markers:false,names:false};
    const paint=(t,patch={})=>elDraw(ctx,720,360,t,{...base,...patch},false);
    const pixel=(x,y)=>[...ctx.getImageData(x,y,1,1).data].slice(0,3);
    const red=(x,y)=>pixel(x,y).join(',')==='255,0,0';
    paint(0);
    const clean=!red(300,180);
    const land=pixel(390,76).join(',')!==pixel(250,76).join(',');
    paint(2);
    const half=red(300,180)&&!red(400,180)&&!red(496,180);
    paint(4);
    const full=red(300,180)&&red(400,180);
    paint(1,{aEase:'inOut'});
    const eased=!red(260,180);
    paint(1);
    const linear=red(260,180);
    paint(0,{markers:true});
    const marker=red(360,180);
    paint(0,{names:true});
    const names=ctx.getImageData(371,140,30,35).data.some((value,i)=>i%4!==3&&value===255);
    paint(4,{points:[[170,0,'A'],[-170,0,'B']]});
    const wrapped=red(30,180)&&red(690,180)&&!red(360,180);
    return {clean,land,half,full,eased,linear,marker,names,wrapped};
  });
  assert.deepEqual(Object.values(rendered),Array(9).fill(true),JSON.stringify(rendered));
  console.log('2. Países dibujados, avance por longitud, curva, nombres, marcadores y antimeridiano.');

  const state=()=>page.$eval('#cv',canvas=>canvas.toDataURL());
  const initial=await state();
  await page.click('#routeZoomIn');
  await page.waitForFunction(previous=>document.querySelector('#cv').toDataURL()!==previous,{},initial);
  const zoomed=await state();
  await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width*.6,bounds.y+bounds.height*.6,{steps:4});
  await page.mouse.up();
  await page.waitForFunction(previous=>document.querySelector('#cv').toDataURL()!==previous,{},zoomed);
  await page.click('#routeReset');
  await page.waitForFunction(previous=>document.querySelector('#cv').toDataURL()===previous,{},initial);
  await page.$eval('#routeDuration',input=>{
    input.value='2.5';
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await page.click('#replay');
  await page.waitForFunction(()=>document.querySelector('#time').textContent.endsWith('/ 2.50 s')&&
    Number(document.querySelector('#scrub').value)>0);
  await page.click('#play');
  await page.setViewport({width:650,height:780});
  await page.waitForFunction(()=>{
    const canvas=document.querySelector('#cv').getBoundingClientRect();
    return canvas.width>160&&canvas.right<=innerWidth&&canvas.top>=0&&canvas.bottom<innerHeight;
  });
  await page.screenshot({path:path.join(output,'estrecha.png')});
  await page.click('[data-tab="charts"]');
  await page.click('[data-tab="maps"]');
  assert.match((await points())[0],/Ciudad de México/);
  console.log('3. Zoom, arrastre y reinicio, transporte compartido, ventana estrecha y cambio de pestaña.');

  await page.select('#routePoint','0');
  assert.match(await search('Vancouver'),/^Vancouver · British Columbia · Canadá$/);
  await page.select('#routePoint','3');
  assert.match(await search('Whistler, British Columbia, Canada'),/^Whistler · British Columbia · Canadá$/);
  await page.click('#routeManual summary');
  assert.equal(await page.$eval('#routeLatitude',input=>input.valueAsNumber),50.117222);
  assert.equal(await page.$eval('#routeLongitude',input=>input.valueAsNumber),-122.954722);
  const input=async(selector,value)=>page.$eval(selector,(node,value)=>{
    node.value=value;
    node.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  await input('#routePointName','Mirador de Whistler');
  await input('#routeLatitude','91');
  await page.click('#routeManualForm button');
  assert.equal(await page.$eval('#routeLatitude',node=>node.validity.rangeOverflow),true);
  assert.match((await points())[3],/ · Whistler$/);
  await input('#routeLatitude','50.12');
  await input('#routeLongitude','-122.96');
  await page.click('#routeManualForm button');
  assert.match((await points())[3],/ · Mirador de Whistler$/);
  await input('#routeSpeed','2');
  await input('#routeHold','1.5');
  await page.select('#routeCamera','follow');
  await page.select('#routeVehicle','car');
  await page.select('#routeStyle','dashed');
  await page.waitForFunction(()=>document.querySelector('#time').textContent.endsWith('/ 2.75 s'));
  assert.equal(await page.$eval('#scrub',range=>Number(range.max)),2.75);

  const phaseTwo=await page.evaluate(()=>{
    const w=720,h=360, canvas=new OffscreenCanvas(w,h), ctx=canvas.getContext('2d',{willReadFrequently:true});
    const base={kind:'mapsRoute',points:[[-80,0,'A'],[0,0,'B'],[80,0,'C']],duration:4,
      zoom:1,lon:0,lat:0,aEase:'linear',color:'#ff0000',width:6,markers:false,names:false};
    const paint=(t,patch={})=>elDraw(ctx,w,h,t,{...base,...patch},false);
    const crop=(x,y,width,height)=>ctx.getImageData(x,y,width,height).data;
    const stamp=()=>crop(260,145,200,70).join(',');
    const red=(x,y)=>crop(x,y,1,1).slice(0,3).join(',')==='255,0,0';
    const vehicles=['airplane','car','train','boat'].map(vehicle=>{
      paint(2,{vehicle});
      return stamp();
    });
    paint(1,{vehicle:'airplane'});
    const vehicleMoves=stamp()!==vehicles[0];
    paint(4);
    const solid=Array.from({length:160},(_,i)=>red(280+i,180)).filter(Boolean).length;
    const outside=crop(350,174,1,1).join(',');
    paint(4,{style:'dashed'});
    const dashed=Array.from({length:160},(_,i)=>red(280+i,180)).filter(Boolean).length;
    paint(4,{style:'glow'});
    const glow=outside!==crop(350,174,1,1).join(',');
    paint(1,{animateStops:true,markers:true,names:true});
    const before=crop(347,148,45,28).join(',');
    paint(2.1,{animateStops:true,markers:true,names:true});
    const arrives=red(360,180)&&before!==crop(347,148,45,28).join(',');
    const route={...base,points:[[172,10,'A'],[-174,10,'B'],[-160,14,'C']],speed:2,hold:1.5};
    const overview=routeFrame(w,h,0,{...route,camera:'overview'}).view;
    const zoomConfig={...route,camera:'zoom'};
    const zooms=routeFrame(w,h,0,zoomConfig).view.zoom<routeFrame(w,h,2,zoomConfig).view.zoom;
    const follow={...route,camera:'follow'};
    const near=routeFrame(w,h,.7,follow), held=routeFrame(w,h,3.2,follow);
    const end=routeFrame(w,h,2,follow);
    const dateline=overview.lon>180&&Math.abs(near.view.lon-near.position.lon)<1;
    const hold=elDur(route)===3.5&&held.distance===end.distance&&held.view.lon===end.view.lon;
    return {vehicles:new Set(vehicles).size===4,vehicleMoves,styles:solid===160&&dashed>0&&dashed<solid&&glow,
      arrives,zooms,dateline,hold};
  });
  assert.deepEqual(Object.values(phaseTwo),Array(7).fill(true),JSON.stringify(phaseTwo));
  assert.deepEqual(errors,[]);
  console.log('4. Vancouver y Whistler, coordenadas válidas y nombre, vehículos, estilos, llegadas, cámara y pausa final.');
}finally{
  await browser.close();
}
