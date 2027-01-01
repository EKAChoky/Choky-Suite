// Pruebas con el candidato Windows abierto en un perfil WebView2 aislado.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import {probe} from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de la BETA de prueba.');
const output=fs.mkdtempSync(path.resolve('test-out/maps-phase3-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana nativa de Choky Studio');
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.waitForFunction(()=>window.__kit?.KIT.maps&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'maps-check',channels:{},projects:{
      'maps-check':{id:'maps-check',name:'Rutas de prueba',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','maps');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='maps');
  const click=selector=>page.$eval(selector,node=>node.click());
  const set=(selector,value)=>page.$eval(selector,(node,value)=>{
    if(node.type==='checkbox') node.checked=value;
    else node.value=value;
    node.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const config=()=>page.evaluate(()=>__kit.KIT.maps.cfg());
  const tab=id=>click(`[data-tab="${id}"].tab`);
  const exportField=(key,value)=>set(`[data-page="maps"] [data-x="${key}"]`,value);
  const points=[[-123.1216,49.2827,'Vancouver'],[-123.16,49.7,'Parada propia'],[-122.954722,50.117222,'Whistler']];
  await page.evaluate(points=>__kit.KIT.maps.setFields({points}),points);
  await set('#routeCamera','follow');
  await set('#routeVehicle','car');
  await set('#routeAnimateStops',true);
  await set('#routeDuration','0.8');
  await set('#routeHold','0.6');
  await set('#routeStyle','neon');
  assert.equal(await page.$eval('#routeNeonControls',node=>node.hidden),false);
  await set('#routeNeonColor','#ff00bf');
  await set('#routeNeonRadius','25');
  await set('#routeNeonIntensity','85');
  await set('#routePreviewScale','0.5');
  const sizes=()=>page.evaluate(()=>{
    const kit=__kit.KIT.maps, canvas=document.querySelector('#cv');
    return [[canvas.width,canvas.height],kit.dims(kit.cfg())];
  });
  assert.deepEqual(await sizes(),[[640,360],[1920,1080]]);
  await set('#maps_lay [data-f="L_aspect"]','9:16');
  assert.deepEqual(await sizes(),[[360,640],[1080,1920]]);
  await set('#maps_lay [data-f="L_aspect"]','1:1');
  assert.deepEqual(await sizes(),[[360,360],[1080,1080]]);
  await exportField('res','custom');
  await exportField('cw','384');
  await exportField('ch','256');
  assert.deepEqual(await sizes(),[[540,360],[384,256]]);
  const glow=await page.evaluate(()=>{
    const c={...__kit.KIT.maps.job().cfg,bgMode:'none',camera:'manual',zoom:1,vehicle:'none',
      points:[[-60,0,'A'],[60,0,'B']],markers:false,names:false,neonColor:'#ff00bf'};
    const canvas=new OffscreenCanvas(640,360), ctx=canvas.getContext('2d',{willReadFrequently:true});
    const halo=patch=>{
      elDraw(ctx,640,360,.8,{...c,...patch},true);
      return [...ctx.getImageData(290,155,50,22).data];
    };
    const absent=halo({neonIntensity:0}), narrow=halo({neonRadius:3}), wide=halo({}), blue=halo({neonColor:'#0088ff'});
    return {glow:absent.some((v,i)=>v!==wide[i]),radius:narrow.some((v,i)=>v!==wide[i]),color:blue.some((v,i)=>v!==wide[i])};
  });
  assert.deepEqual(glow,{glow:true,radius:true,color:true});
  console.log('1. Cuatro composiciones, resolución de vista previa independiente y halo neón configurable.');

  const recipe='[data-creative-key="background:scene:vice"]';
  const png=path.join(output,'Fondo sintético.png');
  const pngData=await page.evaluate(()=>{
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=16;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#226699';
    ctx.fillRect(0,0,16,16);
    return canvas.toDataURL().split(',')[1];
  });
  fs.writeFileSync(png,Buffer.from(pngData,'base64'));
  await tab('library');
  await set('#creativeImport [name="kind"]','background');
  await page.$eval('#creativeImport [name="kind"]',el=>el.dispatchEvent(new Event('change')));
  await (await page.$('#creativeImport [name="file"]')).uploadFile(png);
  await click('#creativeImport button');
  await page.waitForFunction(()=>document.getElementById('creativeStatus').textContent.includes('añadido'));
  const background=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyCreativeLibrary')).items[0]);
  const imported=`[data-creative-key="${background.key}"]`;
  await set('#creativeFilters [data-creative-kind]','background');
  await click(`#creativeResults ${imported} [data-creative-action="favorite"]`);
  await set('#creativeFilters [data-creative-search]','Vice City Escenas');
  await click(`#creativeResults ${recipe} [data-creative-action="favorite"]`);
  await set('#creativeEditor','maps');
  await click(`#creativeResults ${recipe} [data-creative-action="use"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='maps'&&__kit.KIT.maps.cfg().backgroundTheme==='vice');
  await click('#routeBackground summary');
  await click('#routeBackgroundLibrary');
  await set('#creativePickerFilters [data-creative-favorites]',true);
  assert(await page.$('#creativePickerResults '+recipe));
  await click(`#creativePickerResults ${imported} [data-creative-action="use"]`);
  await page.waitForFunction(key=>!document.querySelector('#creativePicker').open&&
    __kit.KIT.maps.cfg().bgMode==='image'&&!!ASSET_IMGS[key],{},background.asset);
  await click('#routeBackgroundLibrary');
  await set('#creativePickerFilters [data-creative-favorites]',true);
  await click(`#creativePickerResults ${recipe} [data-creative-action="use"]`);
  await page.waitForFunction(()=>!document.querySelector('#creativePicker').open);
  await set('#maps_form [data-f="landColor"]','#735fab');
  await set('#maps_form [data-f="backgroundOpacity"]','60');
  await exportField('profile','premiere');
  await set('#maps_pname','Vancouver nocturno');
  await click('#maps_psave');
  await set('#routeStyle','solid');
  await set('#maps_form [data-f="bgMode"]','none');
  await exportField('cw','320');
  await click('#maps_pload');
  await page.waitForFunction(()=>document.querySelector('#routeStyle').value==='neon');
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='maps'&&document.querySelector('#routeStyle').value==='neon');
  const restored=await config();
  assert.deepEqual(restored.points,points);
  assert.equal(restored.landColor,'#735fab');
  assert.equal(restored.backgroundTheme,'vice');
  assert.equal(restored.bgMode,'scene');
  assert.equal(restored.img_motionBg,background.asset);
  assert.equal(restored.backgroundOpacity,60);
  assert.equal(restored.neonIntensity,85);
  assert.deepEqual(await sizes(),[[540,360],[384,256]]);
  await tab('quick');
  assert(await page.evaluate(()=>quickCatalog().some(entry=>entry.type==='preset'&&entry.tab==='maps'&&entry.label==='Vancouver nocturno')));
  await tab('maps');
  console.log('2. Fondo favorito de Biblioteca, estilo cartográfico independiente, preset en Creación rápida y borrador restaurable.');

  // La cámara puede encuadrar solo tierra. Aísla el alfa del fondo y del recorrido.
  await set('#maps_form [data-f="landOpacity"]','0');
  const completed=async (profile,mode)=>{
    await exportField('profile',profile);
    await set('#maps_form [data-f="bgMode"]',mode);
    const before=fs.readdirSync(output);
    await click('#maps_exp');
    await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Guardado.')||
      (!document.getElementById('modal').hidden&&document.getElementById('mTitle').textContent==='No se pudo exportar'),{timeout:90000});
    const failure=await page.$eval('#modal',node=>!node.hidden&&node.querySelector('#mTitle').textContent==='No se pudo exportar'&&
      node.querySelector('#mMsg').textContent);
    assert(!failure,failure);
    const newFiles=fs.readdirSync(output).filter(name=>!before.includes(name));
    assert.equal(newFiles.length,1,JSON.stringify(newFiles));
    return path.join(output,newFiles[0]);
  };
  const frame=(file,t)=>execFileSync('ffmpeg',['-v','error','-ss',String(t),'-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1']);
  const mov=await completed('fidelity','none');
  assert.match(probe(mov),/codec_name=qtrle.*width=384\|height=256\|pix_fmt=argb/);
  const clean=frame(mov,.4);
  assert.equal(clean[3],0);
  assert(clean.some((v,i)=>i%4===3&&v===255),'recorrido visible sobre canal alfa');
  const expected=await page.evaluate(()=>{
    const canvas=new OffscreenCanvas(384,256), ctx=canvas.getContext('2d');
    elDraw(ctx,384,256,.4,__kit.KIT.maps.job().cfg,true);
    return [ctx.getImageData(192,128,1,1).data[3],ctx.getImageData(4,4,1,1).data[3]];
  });
  assert.deepEqual([clean[(128*384+192)*4+3],clean[(4*384+4)*4+3]],expected);
  assert.match(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',mov],{encoding:'utf8'}),/^1\.400/);
  const original=fs.readFileSync(mov);
  const repeat=await completed('fidelity','none');
  assert.notEqual(repeat,mov);
  assert(fs.readFileSync(mov).equals(original),'la segunda descarga conserva el primer archivo');
  console.log('3. MOV transparente, fotograma compartido con la vista previa, pausa final y nombres distintos en Descargas nativas.');

  const prores=await completed('premiere','scene');
  assert.match(probe(prores),/codec_name=prores.*width=384\|height=256\|pix_fmt=yuva444p/);
  const earlier=frame(prores,.2), later=frame(prores,1.1);
  assert(Math.abs(earlier[3]-153)<=2,'opacidad de fondo conservada en ProRes');
  assert(earlier.subarray(0,384*16*4).some((value,i)=>value!==later[i]),'fondo animado por tiempo');
  const mp4=await completed('standard','scene');
  assert.match(probe(mp4),/codec_name=h264.*width=384\|height=256\|pix_fmt=yuv420p/);
  assert.equal(frame(mp4,.2)[3],255);
  const resource=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects'))
    .projects['maps-check'].resources.find(item=>item.tool==='maps'&&item.snapshot.cfg.bgMode==='scene'));
  assert(resource?.files.length);
  await set('#routeStyle','solid');
  await tab('projects');
  await click(`[data-edit-resource="${resource.id}"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='maps'&&document.querySelector('#routeStyle').value==='neon');
  assert.deepEqual((await config()).points,points);
  assert.deepEqual(errors,[]);
  console.log('4. ProRes 4444 y MP4 con fondo animado, restauración editable desde Mis proyectos.');
}finally{
  await browser.disconnect();
}
