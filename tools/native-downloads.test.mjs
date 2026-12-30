// Uso local con la copia de prueba abierta con un puerto CDP de WebView2.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import { probe, sleep } from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica el puerto CDP de la copia local de WebView2.');
const browser=await puppeteer.connect({browserURL:endpoint});
const output=fs.mkdtempSync(path.resolve('test-out/native-export-'));
const projectTest=process.argv.includes('--project');
const downloads=path.join(process.env.USERPROFILE,'Downloads');
const listDownloads=()=>fs.existsSync(downloads)?fs.readdirSync(downloads).filter(name=>/consejo.*\.(mov|crdownload)$/i.test(name)).sort():[];
const before=listDownloads();
try{
  const page=(await browser.pages()).find(candidate=>candidate.url().startsWith('http://localhost:')||candidate.url().startsWith('http://127.0.0.1:'));
  assert(page,'ventana local de Choky');
  await page.waitForFunction(()=>window.__kit?.KIT?.carteles&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  if(projectTest){
    await page.evaluate(directory=>{
      localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'test-native',channels:{},projects:{
        'test-native':{id:'test-native',name:'Prueba de destino permanente',directory,resources:[],export:{}}
      }}));
    },output);
    await page.reload();
    await page.waitForFunction(()=>document.getElementById('activeProject').value==='test-native');
  }
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const format of ['mov','prores']){
    await page.evaluate(({output,format})=>{
      document.querySelector('[data-tab="carteles"]').click();
      localStorage.setItem('chokyLastDirs',JSON.stringify({mov:output}));
      const kit=__kit.KIT.carteles;
      Object.assign(kit.state().exp,{res:'custom',cw:640,ch:360,fps:'30',fmt:format,bg:'alpha'});
      kit.setFields({texto:'Prueba Descargas',dur:1.5});
      kit.exportVideo(false,true);
    },{output,format});
    const codec=format==='mov'?'qtrle':'prores';
    let file;
    for(let i=0;i<150;i++){
      const modal=await page.$eval('#modal',node=>!node.hidden&&node.querySelector('#mTitle').textContent==='No se pudo exportar'?node.querySelector('#mMsg').textContent:'');
      assert(!modal,modal);
      file=fs.readdirSync(output).filter(name=>name.endsWith('.mov')).map(name=>path.join(output,name)).find(candidate=>probe(candidate).includes('codec_name='+codec));
      if(file) break;
      await sleep(200);
    }
    assert(file,'descarga en la carpeta elegida');
    assert.match(probe(file),/width=640\|height=360\|pix_fmt=(argb|yuva444p)/);
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Guardado.'),{timeout:8000});
    console.log(codec,path.basename(file),fs.statSync(file).size);
  }
  assert.deepEqual(listDownloads(),before,'sin copias de la prueba en Descargas');
  if(projectTest){
    const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects')).projects['test-native'].resources);
    assert.equal(records.length,2);
    assert(records.every(r=>r.files.every(file=>path.dirname(file)===output&&fs.existsSync(file))));
  }
  assert.equal(await page.$('#exportResults'),null,'sin panel de exportación duplicado');
  assert.deepEqual(errors,[]);
  console.log(output);
}finally{ await browser.disconnect(); }
