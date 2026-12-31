// Ejecutar contra una copia Windows con perfil WebView2 aislado y puerto CDP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer';
import { probe, sleep } from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de la BETA de prueba.');
const output=fs.mkdtempSync(path.resolve('test-out/charts-native-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana de Choky Studio');
  const errors=[];
  page.on('pageerror',error=>{ errors.push(error.message); console.error(error.stack); });
  await page.reload();
  await page.waitForFunction(()=>window.__kit?.KIT?.charts&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'charts-test',channels:{},projects:{
      'charts-test':{id:'charts-test',name:'Prueba Gráficos y estadísticas',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','charts');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='charts'&&document.getElementById('activeProject').value==='charts-test');
  const click=selector=>page.$eval(selector,node=>node.click());
  const set=(selector,value)=>page.$eval(selector,(node,value)=>{
    node.value=value;
    node.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const action=name=>click(`[data-chart-action="${name}"]`);
  const rows=()=>page.evaluate(()=>chartRows(__kit.KIT.charts.cfg()));
  const upload=async(actionName,selector,file)=>{
    const input=await page.$(selector);
    await input.evaluate(node=>{ node.click=()=>{}; });
    await action(actionName);
    await input.uploadFile(file);
    await input.evaluate(node=>{ delete node.click; });
  };
  const inputPath=path.join(output,'datos.csv');
  fs.writeFileSync(inputPath,'\uFEFFetiqueta;valor;unidad;color\r\n"Valle; norte";-12,5;km;#44ccaa\r\n"Sierra ""Alta""";42,25;km;#ffccaa\r\n<img onerror=alert(1)>;0;km;');
  await upload('csv','#chartCsvFile',inputPath);
  await page.waitForFunction(()=>document.getElementById('chartNotice').textContent==='3 datos importados.');
  assert.deepEqual((await rows()).map(({label,value})=>[label,value]),[['Valle; norte',-12.5],['Sierra "Alta"',42.25],['<img onerror=alert(1)>',0]]);
  assert.equal(await page.$('.chart-table img'),null);
  const invalid=path.join(output,'datos-invalidos.csv');
  fs.writeFileSync(invalid,'A,"1\n');
  await upload('csv','#chartCsvFile',invalid);
  await page.waitForFunction(()=>document.getElementById('chartNotice').textContent.includes('sin cerrar'));
  assert.equal((await rows()).length,3);
  await action('copy');
  await action('down');
  await action('remove');
  await action('add');
  await set('[data-chart-row="3"] [data-chart-cell="label"]','Río');
  await set('[data-chart-row="3"] [data-chart-cell="value"]','18.75');
  assert.deepEqual((await rows()).map(row=>row.value),[-12.5,42.25,0,18.75]);
  console.log('1. CSV válido e inválido, caracteres escapados, decimales, añadir, duplicar, reordenar, quitar y editar.');

  const renders=await page.evaluate(()=>{
    const c=__kit.KIT.charts.job().cfg;
    const canvas=new OffscreenCanvas(480,270), ctx=canvas.getContext('2d',{willReadFrequently:true});
    const start=performance.now(), results=[];
    for(const [type] of CHART_TYPES){
      const config={...c,chartType:type,chartEnter:'none',chartExit:'fade',chartPrecision:2,
        chartOrder:'sequence',chartStagger:.3,chartTitle:'',chartSubtitle:'',chartGrid:false,chartAxes:false};
      const T=chartTiming(config);
      const frame=t=>{
        elDraw(ctx,canvas.width,canvas.height,t,config,true);
        return ctx.getImageData(0,0,canvas.width,canvas.height).data;
      };
      const early=frame(T.start), full=frame(T.ready), held=frame(T.holdEnd), end=frame(T.end);
      results.push({type,changed:full.some((value,i)=>value!==early[i]),visible:full.some((value,i)=>i%4===3&&value>0),
        held:full.every((value,i)=>value===held[i]),exit:end.every((value,i)=>i%4!==3||value===0)});
    }
    const ranking=chartEntries({...c,chartType:'rank',chartTop:2}).map(row=>row.value);
    const comparison=chartEntries({...c,chartType:'compare'}).map(row=>row.value);
    return {results,ranking,comparison,domain:chartDomain(chartRows(c)),number:chartValue(chartFormat({...c,chartPrecision:2}),42.25,'km'),
      duration:Math.round(performance.now()-start)};
  });
  assert.equal(renders.results.length,10);
  for(const item of renders.results) assert(item.changed&&item.visible&&item.held&&item.exit,JSON.stringify(item));
  assert.deepEqual(renders.domain,[-12.5,42.25]);
  assert.deepEqual(renders.ranking,[42.25,18.75]);
  assert.deepEqual(renders.comparison,[-12.5,42.25]);
  assert.equal(renders.number,'42,25 km');
  console.log(`2. Diez tipos con animación, dominio firmado, pausa y salida alfa. 40 cuadros y lectura de píxeles en ${renders.duration} ms.`);

  await click('#editChart');
  const frame=await page.$('.chart-frame'), bounds=await frame.boundingBox();
  assert(bounds,'marco de edición visible');
  await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width/2+22,bounds.y+bounds.height/2+10,{steps:4});
  await page.mouse.up();
  assert(await page.evaluate(()=>__kit.KIT.charts.cfg().chartX>50));
  const resize=await page.$('.chart-frame span'), grip=await resize.boundingBox();
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
  await page.mouse.down();
  await page.mouse.move(grip.x+grip.width/2-20,grip.y+grip.height/2-14,{steps:4});
  await page.mouse.up();
  assert(await page.evaluate(()=>__kit.KIT.charts.cfg().chartW<86));
  await click('#editChart');
  const image=path.join(output,'icono.png');
  const icon=await page.evaluate(()=>{
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=32;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#ffaa66'; ctx.fillRect(3,3,26,26);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(image,Buffer.from(icon,'base64'));
  await click('[data-chart-select="1"]');
  await upload('icon','#chartIconFile',image);
  await page.waitForFunction(()=>chartRows(__kit.KIT.charts.cfg())[1].asset);
  const key=(await rows())[1].asset;
  await set('#charts_pname','Rutas de prueba');
  await click('#charts_psave');
  await page.waitForFunction(()=>__kit.KIT.charts.presets()['Rutas de prueba']);
  await page.reload();
  await page.waitForFunction(key=>document.body.dataset.tab==='charts'&&ASSET_IMGS[key],{timeout:10000},key);
  assert.equal((await rows())[1].asset,key);
  await click('.tab[data-tab="quick"]');
  await set('#quickSearch','Rutas de prueba');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.quick-row')).some(row=>row.textContent.includes('Rutas de prueba')));
  await click('.quick-row [data-quick-action="favorite"]');
  await click('.quick-row [data-quick-action="open"]');
  await page.waitForFunction(()=>document.body.dataset.tab==='charts');
  assert.equal((await rows())[1].asset,key);
  await click('#editChart');
  await click('#editChart');
  await page.screenshot({path:path.join(output,'editor-windows.png')});
  console.log('3. Movimiento y tamaño en el lienzo, PNG importado, borrador, preset y favorito en Creación rápida.');

  for(const format of ['mov','mp4']){
    await page.evaluate(({output,format})=>{
      localStorage.setItem('chokyLastDirs',JSON.stringify({mov:output,mp4:output}));
      const kit=__kit.KIT.charts, alpha=format==='mov';
      Object.assign(kit.state().exp,{res:'custom',cw:alpha?640:360,ch:360,fps:'30',fmt:'mov',bg:alpha?'alpha':'custom',bgc:'#18273e'});
      kit.setFields({chartType:alpha?'horizontal':'donut',chartDuration:.5,chartEnter:'none',chartExit:'none',
        chartDelay:.1,chartHold:.25,chartOrder:'together',s_chartDone:alpha?'pop':'none'});
      kit.exportVideo(false,true);
    },{output,format});
    let file;
    for(let i=0;i<150;i++){
      const error=await page.evaluate(()=>{
        const get=id=>document.getElementById(id);
        return !get('modal').hidden&&get('mTitle').textContent==='No se pudo exportar'?get('mMsg').textContent:'';
      });
      assert(!error,error);
      file=fs.readdirSync(output).filter(name=>name.endsWith('.'+format)).map(name=>path.join(output,name))
        .find(candidate=>probe(candidate).includes(format==='mov'?'codec_name=qtrle':'codec_name=h264'));
      if(file) break;
      await sleep(200);
    }
    assert(file,'descarga en el destino del proyecto');
    assert.match(probe(file),format==='mov'?/width=640\|height=360\|pix_fmt=argb/:/width=360\|height=360\|pix_fmt=yuv420p/);
    if(format==='mov'){
      assert.match(probe(file),/codec_name=pcm_s16le/);
      const pixels=execFileSync('ffmpeg',['-v','error','-ss','0.7','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1']);
      assert.equal(pixels[3],0,'el fondo del MOV tiene alfa real');
      assert(pixels.some((byte,i)=>i%4===3&&byte===255),'el gráfico llega al cuadro final');
    }
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Guardado.'),{timeout:10000});
  }
  const resources=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects')).projects['charts-test'].resources.filter(resource=>resource.tool==='charts'));
  assert.equal(resources.length,2);
  assert(resources.every(resource=>resource.files.some(f=>path.dirname(f)===output&&fs.existsSync(f))));
  assert.deepEqual(errors,[]);
  console.log('4. Descargas nativas, MOV alfa con audio PCM y MP4 cuadrado con fondo. Archivos asociados al proyecto.');
  console.log(output);
}finally{
  await browser.disconnect();
}
