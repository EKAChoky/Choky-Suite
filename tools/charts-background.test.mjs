// Ejecutar contra una BETA Windows con perfil WebView2 aislado y puerto CDP.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import { probe, sleep } from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de la BETA de prueba.');
const output=fs.mkdtempSync(path.resolve('test-out/charts-background-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana de Choky Studio');
  const errors=[];
  page.on('pageerror',error=>{ errors.push(error.message); console.error(error.stack); });
  await page.waitForFunction(()=>window.__kit?.KIT?.charts&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'charts-background-test',channels:{},projects:{
      'charts-background-test':{id:'charts-background-test',name:'Prueba de fondos',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','charts');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='charts');
  const click=selector=>page.$eval(selector,node=>node.click());
  const set=(selector,value)=>page.$eval(selector,(node,value)=>{
    if(node.type==='checkbox') node.checked=value;
    else node.value=value;
    node.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const cfg=()=>page.evaluate(()=>__kit.KIT.charts.cfg());
  const motion=await page.evaluate(()=>__kit.KIT.motion.state());
  const scene='[data-creative-key="background:scene"]';
  const vice='[data-creative-key="background:scene:vice"]';
  await click('#charts_temas [data-t="vice"]');
  assert.equal((await cfg()).bgMode,'none');
  await set('#charts_form [data-f="bgMode"]','scene');
  await set('#charts_form [data-f="backgroundTheme"]','ocarina');
  await set('#charts_form [data-f="motionIntensity"]','1.4');
  await set('#charts_form [data-f="motionSpeed"]','1.5');
  const preview=await page.evaluate(()=>{
    const job=__kit.KIT.charts.job().cfg;
    const canvas=new OffscreenCanvas(384,216), ctx=canvas.getContext('2d',{willReadFrequently:true});
    const picture=(c,t)=>{ elDraw(ctx,384,216,t,c,true); return ctx.getImageData(0,0,384,216).data; };
    const a=picture(job,0), b=picture(job,1.8);
    const other=picture({...job,backgroundTheme:'vice'},0);
    const staticA=picture({...job,chartBackgroundAnimate:false},0);
    const staticB=picture({...job,chartBackgroundAnimate:false},1.8);
    const transparent=picture({...job,bgMode:'none'},1.8);
    const dimmed=picture({...job,chartBackgroundOpacity:50},1.8);
    const sample=(x,y)=>4*(y*384+x);
    const at=sample(5,5);
    return {theme:job.tema,background:job.backgroundTheme,
      moved:a.some((v,i)=>i<384*15*4&&v!==b[i]),distinct:a[at]!==other[at],
      static:staticA.slice(0,384*8*4).every((v,i)=>v===staticB[i]),transparent:transparent[at+3],dimmed:dimmed[at+3]};
  });
  assert.deepEqual(preview,{theme:'vice',background:'ocarina',moved:true,distinct:true,static:true,transparent:0,dimmed:128});
  const tunnelColors=await page.evaluate(()=>{
    const job=__kit.KIT.charts.job().cfg;
    return [tnColsOf({...job,bgMode:'tunnel'}).cols,tnColsOf({...job,tema:'ocarina'}).cols];
  });
  assert.deepEqual(...tunnelColors);
  console.log('1. Color Vice City y fondo Ocarina independientes, tiempo animado, pausa y opacidad alfa.');

  await click('.tab[data-tab="library"]');
  await set('#creativeFilters [data-creative-kind]','background');
  await set('#creativeEditor','qr');
  await click(`#creativeResults ${scene} [data-creative-action="use"]`);
  await page.waitForFunction(()=>document.getElementById('creativeStatus').textContent.includes('no admite el fondo'));
  assert.equal(await page.evaluate(()=>document.body.dataset.tab),'library');
  await set('#creativeEditor','charts');
  await click(`#creativeResults ${scene} [data-creative-action="use"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='charts');
  assert.equal((await cfg()).backgroundTheme,'ocarina');
  assert.deepEqual(await page.evaluate(()=>__kit.KIT.motion.state()),motion);
  assert.equal((await cfg()).tema,'vice');
  assert.equal((await cfg()).motionIntensity,1.4);
  console.log('2. Aplicar Escenas respeta Gráficos, conserva sus ajustes y explica un destino incompatible.');

  const png=path.join(output,'Fondo de prueba.png');
  const encoded=await page.evaluate(()=>{
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=48;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#0dade8'; ctx.fillRect(8,8,32,32);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(png,Buffer.from(encoded,'base64'));
  await click('.tab[data-tab="library"]');
  await set('#creativeImport [name="kind"]','background');
  await page.$eval('#creativeImport [name="kind"]',node=>node.dispatchEvent(new Event('change')));
  await (await page.$('#creativeImport [name="file"]')).uploadFile(png);
  await click('#creativeImport button');
  await page.waitForFunction(()=>document.getElementById('creativeStatus').textContent.includes('añadido'));
  await set('#creativeFilters [data-creative-kind]','background');
  const libraryData=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyCreativeLibrary')));
  const item=libraryData.items.find(item=>item.label==='Fondo de prueba');
  assert(item?.asset);
  const image=`[data-creative-key="${item.key}"]`;
  await click(`#creativeResults ${image} [data-creative-action="favorite"]`);
  await click(`#creativeResults ${image} [data-creative-action="destination"]`);
  const imageDestination=await page.$eval('#creativeDestination [name="target"]',select=>
    Array.from(select.options).find(option=>option.text.includes('Gráficos y estadísticas')&&option.text.endsWith('Imagen de fondo')).value);
  await set('#creativeDestination [name="target"]',imageDestination);
  await click('#creativeDestination .go');
  await page.waitForFunction(key=>document.body.dataset.tab==='charts'&&__kit.KIT.charts.cfg().img_chartBackground===key,{},item.asset);
  assert.equal((await cfg()).bgMode,'image');
  await page.waitForFunction(key=>!!ASSET_IMGS[key],{},item.asset);
  const imageAlpha=await page.evaluate(()=>{
    const crop=new OffscreenCanvas(80,80), ctx=crop.getContext('2d');
    chartDrawBackground(ctx,80,80,0,__kit.KIT.charts.job().cfg);
    return [ctx.getImageData(0,0,1,1).data[3],ctx.getImageData(40,40,1,1).data[3]];
  });
  assert.deepEqual(imageAlpha,[0,255]);
  await click('.tab[data-tab="library"]');
  await set('#creativeFilters [data-creative-search]','Vice City Escenas');
  await click(`#creativeResults ${vice} [data-creative-action="favorite"]`);
  await click('.tab[data-tab="charts"]');
  await click('[data-chart-action="background"]');
  await set('#creativePickerFilters [data-creative-favorites]',true);
  assert(await page.$('#creativePickerResults '+image));
  assert(await page.$('#creativePickerResults '+vice));
  await click(`#creativePickerResults ${vice} [data-creative-action="use"]`);
  await page.waitForFunction(()=>!document.getElementById('creativePicker').open);
  const selected=await cfg();
  assert.equal(selected.backgroundTheme,'vice');
  assert.equal(selected.bgMode,'scene');
  assert.equal(selected.img_chartBackground,item.asset);
  const old=await page.evaluate(key=>chartBackgroundMode({img_chartBackground:key}),item.asset);
  assert.equal(old,'image');
  console.log('3. Biblioteca restaura favoritos de archivo y recetas, y aplica PNG como fondo del editor elegido.');

  await click('#charts_temas [data-t="ocarina"]');
  await set('#charts_form [data-f="chartBackgroundOpacity"]','70');
  await set('#charts_pname','Fondo animado guardado');
  await click('#charts_psave');
  await set('#charts_form [data-f="bgMode"]','solid');
  await click('#charts_pload');
  await page.waitForFunction(()=>__kit.KIT.charts.cfg().bgMode==='scene');
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='charts');
  const restored=await cfg();
  assert.equal(restored.tema,'ocarina');
  assert.equal(restored.backgroundTheme,'vice');
  assert.equal(restored.chartBackgroundOpacity,70);
  assert.equal(restored.motionSpeed,1.5);
  assert.equal(restored.motionIntensity,1.4);
  const frame=(file,t)=>execFileSync('ffmpeg',['-v','error','-ss',String(t),'-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1']);
  for(const mode of ['scene','none']){
    const before=new Set(fs.readdirSync(output));
    await page.evaluate(({output,mode})=>{
      const kit=__kit.KIT.charts;
      localStorage.setItem('chokyLastDirs',JSON.stringify({mov:output}));
      Object.assign(kit.state().exp,{res:'custom',cw:384,ch:216,fps:'30',fmt:'mov',bg:'alpha'});
      kit.setFields({bgMode:mode,chartTitle:mode,chartDuration:.5,chartHold:.8,chartOrder:'together'});
      kit.exportVideo(false,true);
    },{output,mode});
    let file;
    for(let i=0;i<120;i++){
      const error=await page.evaluate(()=>{
        const get=id=>document.getElementById(id);
        return !get('modal').hidden&&get('mTitle').textContent==='No se pudo exportar'?get('mMsg').textContent:'';
      });
      assert(!error,error);
      file=fs.readdirSync(output).filter(name=>name.endsWith('.mov')&&!before.has(name)).map(name=>path.join(output,name))
        .find(candidate=>probe(candidate).includes('codec_name=qtrle'));
      if(file) break;
      await sleep(200);
    }
    assert(file,'descarga nativa de '+mode);
    assert.match(probe(file),/width=384\|height=216\|pix_fmt=argb/);
    const a=frame(file,.2), b=frame(file,1.1);
    if(mode==='scene') assert(Math.abs(a[3]-179)<=1);
    else assert.equal(a[3],0);
    if(mode==='scene') assert(a.subarray(0,384*12*4).some((value,i)=>value!==b[i]));
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Guardado.'));
  }
  const resources=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects')).projects['charts-background-test'].resources);
  assert(resources.some(resource=>resource.snapshot?.cfg.backgroundTheme==='vice'&&resource.snapshot.cfg.bgMode==='scene'));
  assert(resources.some(resource=>resource.snapshot?.cfg.bgMode==='none'));
  assert.deepEqual(errors,[]);
  console.log('4. Restauración en preset y proyecto, MOV animado con opacidad y MOV transparente sin fondo.');
}finally{
  await browser.disconnect();
}
