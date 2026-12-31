// Ejecutar contra una copia Windows con perfil WebView2 aislado y puerto CDP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import { probe } from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de una copia de prueba de Choky Studio BETA.');
const output=fs.mkdtempSync(path.resolve('test-out/meme-native-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
const errors=[];
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana de Choky Studio');
  page.on('pageerror',error=>errors.push(error.message));
  await page.waitForFunction(()=>window.__kit?.KIT?.meme&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.removeItem('chokyDraft/meme-test/chokyTab_meme');
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'meme-test',channels:{},projects:{
      'meme-test':{id:'meme-test',name:'Prueba Meme Studio',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','meme');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='meme');
  const click=selector=>page.$eval(selector,node=>node.click());
  const field=(key,value)=>page.$eval(`[data-meme-field="${key}"]`,(node,value)=>{
    if(node.type==='checkbox') node.checked=value;
    else node.value=value;
    node.dispatchEvent(new Event('change',{bubbles:true}));
  },value);
  const layers=()=>page.evaluate(()=>__kit.KIT.meme.cfg().meme.layers);
  const waitLayers=count=>page.waitForFunction(count=>__kit.KIT.meme.cfg().meme.layers.length===count,{timeout:12000,polling:100},count);
  const addFiles=async(type,files)=>{
    const input=await page.$('#memeFile');
    await input.evaluate(node=>{ node.click=()=>{}; });
    await click(`[data-meme-action="${type}"]`);
    await input.uploadFile(...files);
    await input.evaluate(node=>{ delete node.click; });
  };
  const select=id=>click(`[data-meme-select="${id}"]`);
  const png=path.join(output,'rombo.png'), png2=path.join(output,'circulo.png'), wav=path.join(output,'pulso-original.wav');
  const figures=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=100;
    const c=canvas.getContext('2d');
    c.fillStyle='#e84075';
    c.beginPath(); c.moveTo(50,8); c.lineTo(90,50); c.lineTo(50,92); c.lineTo(10,50); c.closePath(); c.fill();
    const diamond=canvas.toDataURL('image/png');
    c.clearRect(0,0,100,100);
    c.fillStyle='#47e2c2'; c.beginPath(); c.arc(50,50,35,0,Math.PI*2); c.fill();
    return [diamond,canvas.toDataURL('image/png')];
  });
  [png,png2].forEach((file,i)=>fs.writeFileSync(file,Buffer.from(figures[i].split(',')[1],'base64')));
  const frames=48000, wave=Buffer.alloc(44+2*frames);
  wave.write('RIFF'); wave.writeUInt32LE(wave.length-8,4); wave.write('WAVEfmt ',8);
  wave.writeUInt32LE(16,16); wave.writeUInt16LE(1,20); wave.writeUInt16LE(1,22);
  wave.writeUInt32LE(48000,24); wave.writeUInt32LE(96000,28); wave.writeUInt16LE(2,32); wave.writeUInt16LE(16,34);
  wave.write('data',36); wave.writeUInt32LE(frames*2,40);
  for(let i=0;i<frames;i++) wave.writeInt16LE(Math.round(6000*Math.sin(i*.13)),44+i*2);
  fs.writeFileSync(wav,wave);

  await addFiles('image',[png,png2]);
  await waitLayers(2);
  await click('[data-meme-action="text"]');
  await field('text','¡En directo!');
  await field('aIn','fade');
  await field('aOut','scale');
  await field('cycle','breathe');
  await click('[data-meme-action="copy"]');
  await waitLayers(4);
  await click('[data-meme-action="undo"]');
  await waitLayers(3);
  await click('[data-meme-action="redo"]');
  await waitLayers(4);
  await click('[data-meme-action="delete"]');
  await waitLayers(3);
  const image=(await layers())[1];
  await select(image.id);
  await field('angle',25);
  const canvas=await (await page.$('#cv')).boundingBox();
  await page.mouse.move(canvas.x+canvas.width*.5,canvas.y+canvas.height*.48);
  await page.mouse.down();
  await page.mouse.move(canvas.x+canvas.width*.63,canvas.y+canvas.height*.43,{steps:4});
  await page.mouse.up();
  const moved=(await layers()).find(n=>n.id===image.id);
  assert(moved.x>60&&moved.angle===25&&moved.lock);
  await addFiles('audio',[wav]);
  await waitLayers(4);
  assert.deepEqual((await layers()).map(n=>n.type),['image','image','text','audio']);
  await page.screenshot({path:path.join(output,'editor-windows.png')});
  console.log('1. Composición por capas, arrastre, animaciones, audio y deshacer/rehacer');

  await field('offset',.2);
  await field('volume',55);
  const audio=(await layers()).at(-1);
  const clip=await (await page.$(`[data-meme-clip="${audio.id}"]`)).boundingBox();
  const ruler=await (await page.$('[data-meme-ruler]')).boundingBox();
  const at=clip.x+clip.width*.5, y=clip.y+clip.height*.5;
  await page.mouse.move(at,y);
  await page.mouse.down();
  await page.mouse.move(at+ruler.width/6,y,{steps:5});
  await page.mouse.up();
  const shifted=(await layers()).at(-1);
  assert(Math.abs(shifted.start-.5)<.08);
  assert.equal(shifted.offset,.2);
  await page.evaluate(time=>{
    const slider=document.querySelector('[data-meme-ruler]');
    slider.value=time;
    slider.dispatchEvent(new Event('input',{bubbles:true}));
    const original=AudioBufferSourceNode.prototype.start;
    window.memeScheduled=[];
    AudioBufferSourceNode.prototype.start=function(when,offset,duration){
      window.memeScheduled.push({delay:when-this.context.currentTime,offset,duration});
      return original.apply(this,arguments);
    };
  },shifted.start+.1);
  await page.click('#play');
  await page.waitForFunction(()=>window.memeScheduled.length>0);
  const scheduled=await page.evaluate(()=>window.memeScheduled[0]);
  assert(scheduled.delay<.05&&scheduled.offset>=.29&&scheduled.offset<.4&&scheduled.duration<.72);
  await page.click('#play');
  console.log('2. Arrastre de pista y reanudación desde el recorte tras mover el cabezal');

  const exportNative=async(format,trigger)=>{
    const prior=fs.readdirSync(output);
    await page.evaluate(()=>document.getElementById('status').textContent='');
    await trigger();
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Guardado.')||
      document.getElementById('mTitle').textContent==='No se pudo exportar',{timeout:30000});
    const error=await page.$eval('#mMsg',node=>node.closest('#modal').hidden?'':node.textContent);
    assert(!error,error);
    const name=fs.readdirSync(output).find(name=>!prior.includes(name)&&name.endsWith('.'+format));
    assert(name,`Descarga nativa .${format}`);
    return path.join(output,name);
  };
  await page.evaluate(()=>{
    const kit=__kit.KIT.meme;
    Object.assign(kit.state().exp,{res:'custom',cw:640,ch:360,fps:'24',fmt:'mov',bg:'alpha'});
    kit.render();
  });
  const mov=await exportNative('mov',()=>page.evaluate(()=>__kit.KIT.meme.exportVideo(false,true)));
  assert.match(probe(mov),/codec_name=qtrle\|width=640\|height=360\|pix_fmt=argb/);
  assert.match(probe(mov),/codec_name=pcm_s16le/);
  const still=await exportNative('png',()=>click('#meme_png'));
  const alpha=await page.evaluate(async base64=>{
    const blob=await (await fetch('data:image/png;base64,'+base64)).blob();
    const image=await createImageBitmap(blob);
    const canvas=new OffscreenCanvas(image.width,image.height), ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    return [ctx.getImageData(0,0,1,1).data[3],ctx.getImageData(320,173,1,1).data[3]];
  },fs.readFileSync(still).toString('base64'));
  assert.deepEqual(alpha,[0,255]);
  const audioFile=await exportNative('wav',()=>click('#meme_wav'));
  const samples=fs.readFileSync(audioFile);
  const sampleAt=time=>samples.readInt16LE(44+Math.floor(time*48000)*4);
  assert.equal(sampleAt(.2),0);
  assert.notEqual(sampleAt(shifted.start+.031),0);
  assert.equal(sampleAt(shifted.end+.05),0);
  await page.evaluate(()=>Object.assign(__kit.KIT.meme.state().exp,{bg:'#000000',cw:360,ch:360}));
  const mp4=await exportNative('mp4',()=>page.evaluate(()=>__kit.KIT.meme.exportVideo(false,true)));
  assert.match(probe(mp4),/codec_name=h264\|width=360\|height=360/);
  console.log('3. MOV ARGB con PCM, PNG con alfa, WAV recortado y MP4 cuadrado');

  const exported=fs.readFileSync(mov);
  await page.evaluate(()=>Object.assign(__kit.KIT.meme.state().exp,{bg:'alpha',cw:640,ch:360}));
  const secondMov=await exportNative('mov',()=>page.evaluate(()=>__kit.KIT.meme.exportVideo(false,true)));
  assert.notEqual(secondMov,mov);
  assert.deepEqual(fs.readFileSync(mov),exported);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='meme'&&__kit.KIT.meme.cfg().meme.layers.length===4);
  await click('[data-tab="projects"]');
  const entry=await page.evaluate(file=>JSON.parse(localStorage.getItem('chokyProjects')).projects['meme-test'].resources.find(r=>r.name===file),path.basename(mov));
  assert.equal(entry.tool,'meme');
  assert.equal(entry.snapshot.cfg.meme.layers.length,4);
  await click(`[data-edit-resource="${entry.id}"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='meme');
  assert.deepEqual(await layers(),entry.snapshot.cfg.meme.layers);
  assert.equal(await page.$eval('#exportResultsOpen',node=>node.hidden),false);
  assert.equal(await page.$eval('#monitor',node=>node.hidden),false);
  await click('#exportResultsOpen');
  assert.deepEqual(errors,[]);
  console.log('4. Historial editable, restauración tras recarga y Descargas WebView2 sin sobrescritura');
  console.log(output);
}finally{
  await browser.disconnect();
}
