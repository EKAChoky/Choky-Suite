import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openApp, exportBtn, checker } from './kit-helpers.mjs';

const out=path.resolve('test-out/motion-scene');
const {browser,page,DL}=await openApp(out);
try{
  const errors=[];
  page.on('pageerror', error=>errors.push(error.message));
  const click=sel=>page.$eval(sel,el=>el.click());
  const set=(sel,v)=>page.$eval(sel,(el,value)=>{
    if(el.type==='checkbox') el.checked=Boolean(value);
    else el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  },v);
  const state=()=>page.evaluate(()=>__kit.KIT.motion.cfg());
  const select=id=>click(`[data-ms-layer="${id}"]`);
  const prop=(key,value)=>set(`[data-ms-prop="${key}"]`,value);
  const action=name=>click(`[data-ms-action="${name}"]`);
  await click('[data-tab="motion"]');
  await page.waitForSelector('.ms-left .motion-layers');
  await select('heading');
  const start=await page.$eval('.motion-selection',node=>{
    const r=node.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2];
  });
  await page.mouse.move(...start);
  await page.mouse.down();
  await page.mouse.move(start[0]+22,start[1]+15,{steps:3});
  await page.mouse.up();
  const moved=(await state()).motion.nodes.find(n=>n.id==='heading');
  assert(moved.x>7&&moved.y>9,'arrastre del encabezado');
  const handle=await page.$eval('.motion-selection button',node=>{
    const r=node.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
  });
  await page.mouse.move(...handle);await page.mouse.down();
  await page.mouse.move(handle[0]-30,handle[1]+10,{steps:3});await page.mouse.up();
  assert((await state()).motion.nodes.find(n=>n.id==='heading').w<moved.w,'redimensionar');
  await select('details');
  await prop('axis','row');
  await prop('gap',12);
  await action('add-number');
  await prop('value',8.75);
  await prop('decimals',2);
  await prop('prefix','+');
  await prop('percent',true);
  const added=(await state()).motion.nodes.at(-1);
  assert.equal(added.parent,'details');
  assert.equal(added.value,8.75);
  await action('up');
  const siblings=(await state()).motion.nodes.filter(n=>n.parent==='details');
  assert.equal(siblings[1].id,added.id);
  await action('copy');
  const duplicate=(await state()).motion.nodes.at(-1);
  assert.notEqual(duplicate.id,added.id);
  await action('delete');
  assert(!(await state()).motion.nodes.some(n=>n.id===duplicate.id));
  console.log('1. Arrastre, redimensionado, jerarquía, reordenación y duplicado');

  await select('heading');
  await prop('text','Informe visual');
  await set('[data-ms-word]',1);
  await set('[data-ms-word-color]','#fcde8b');
  assert.equal((await state()).motion.nodes.find(n=>n.id==='heading').wordColors[1],'#fcde8b');
  await select('cover');
  const png=path.join(out,'card.png');
  fs.writeFileSync(png,Buffer.from(await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=240;c.height=160;
    const x=c.getContext('2d');x.fillStyle='#ac8366';x.fillRect(0,0,240,160);
    x.fillStyle='#3a2760';x.fillRect(0,0,100,160);return c.toDataURL().split(',')[1];
  }),'base64'));
  const [chooser]=await Promise.all([page.waitForFileChooser(),page.click('[data-ms-action="pick-image"]')]);
  await chooser.accept([png]);
  await page.waitForFunction(()=>Boolean(__kit.KIT.motion.cfg().img_motion_cover));
  const firstAsset=(await state()).img_motion_cover;
  await page.evaluate(base64=>{
    const file=new File([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],'mi tarjeta.png',{type:'image/png'});
    const transfer=new DataTransfer(); transfer.items.add(file);
    document.querySelector('[data-ms-drop]').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));
  },await page.evaluate(()=>{
    const c=document.createElement('canvas'); c.width=160; c.height=120;
    const x=c.getContext('2d'); x.fillStyle='#337788'; x.fillRect(0,0,160,120); return c.toDataURL().split(',')[1];
  }));
  await page.waitForFunction(key=>Boolean(__kit.KIT.motion.cfg().img_motion_cover!==key),{},firstAsset);
  await prop('title','Tarjeta editable');
  await prop('subtitle','Fuente propia');
  await prop('border','#abcdef');
  await prop('radius',36);
  await prop('stroke',5);
  await prop('shade',60);
  await prop('top','#104055');
  await prop('bottom','#102030');
  const card=(await state()).motion.nodes.find(n=>n.id==='cover');
  assert.deepEqual([card.subtitle,card.radius,card.border,card.stroke,card.shade,card.top,card.bottom],['Fuente propia',36,'#abcdef',5,60,'#104055','#102030']);
  await set('#motion_pname','Ensayo');
  await click('#motion_psave');
  await prop('title','Cambio temporal');
  await set('#motion_psel','Ensayo');
  await click('#motion_pload');
  await page.waitForFunction(()=>__kit.KIT.motion.cfg().motion.nodes.find(n=>n.id==='cover').title==='Tarjeta editable');
  assert((await state()).img_motion_cover);
  await set('[data-page="motion"] [data-f="L_aspect"]','1:1');
  const dims=await page.$eval('#cv',node=>[node.width,node.height]);
  assert.deepEqual(dims,[720,720]);
  await set('[data-page="motion"] [data-f="L_aspect"]','16:9');
  await set('[data-page="motion"] [data-f="bgMode"]','theme');
  const pixel=()=>page.$eval('#cv',cv=>[...cv.getContext('2d').getImageData(5,5,1,1).data]);
  const first=await pixel();
  await new Promise(resolve=>setTimeout(resolve,400));
  assert.notDeepEqual(await pixel(),first,'fondo del tema dibujado con el reloj de la vista previa');
  await page.screenshot({path:path.join(out,'studio.png')});
  console.log('2. Carga desde selector y arrastre, propiedades de tarjeta, preset y vista previa 720p');

  await set('[data-page="motion"] [data-f="bgMode"]','none');
  await select('heading');
  await prop('entrance','glitch'); await prop('delay',.2); await prop('entryDuration',.8);
  await select('details');
  await prop('entrance','slide'); await prop('delay',.1);
  await select('cover');
  await prop('entrance','wobble');
  await select('metric');
  await prop('entrance','scale');
  await prop('countEnabled',true); await prop('countFrom',.5); await prop('value',6.7);
  await prop('countDuration',2); await prop('decimals',1); await prop('prefix','+');
  await prop('suffix',' millones'); await prop('percent',false);
  await click('#replay');
  await page.waitForFunction(()=>+document.querySelector('#scrub').value>0.15);
  assert.equal(await page.$eval('#replay',el=>el.textContent),'Reiniciar');
  const parity=await page.evaluate(async()=>{
    const c=__kit.KIT.motion.job('alpha').cfg, n=c.motion.nodes.find(n=>n.id==='metric');
    const cv=document.querySelector('#cv'), scrub=document.querySelector('#scrub');
    const steady=document.createElement('canvas'); steady.width=cv.width; steady.height=cv.height;
    const x=steady.getContext('2d');
    const diff=[];
    for(const t of [.1,.5,1,2.5]){
      scrub.value=t; scrub.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      elDraw(x,cv.width,cv.height,+scrub.value,c,true);
      const a=x.getImageData(0,0,cv.width,cv.height).data;
      const b=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let count=0, max=0, mean=0;
      for(let i=0;i<a.length;i++){
        const delta=Math.abs(a[i]-b[i]);mean+=delta;max=Math.max(max,delta);
        if(delta>4) count++;
      }
      diff.push({count,max,mean:mean/a.length,at:document.querySelector('#time').textContent,rgba:[...a.slice(0,4),...b.slice(0,4)]});
    }
    return {diff,values:[0,1,2].map(t=>motionValue(n,t))};
  });
  console.log('Diferencias de render',JSON.stringify(parity.diff));
  // Chromium rasteriza algunos bordes con redondeo diferente según el contexto Canvas.
  assert(parity.diff.every(d=>d.mean<.3&&d.count<15000));
  assert.deepEqual(parity.values,[.5,3.6,6.7]);
  console.log('Entrada de texto, grupo y tarjeta, reloj de contador y comparación visual con el render compartido');

  await set('[data-page="motion"] [data-x="res"]','3840');
  const c=checker();
  await click('.ms-menu:has(#motion_exp) summary');
  const [still]=await exportBtn(page,DL,'#motion_png',c,'Motion PNG 4K');
  assert(still&&!c.fails.length);
  const header=fs.readFileSync(still);
  assert.deepEqual([header.readUInt32BE(16),header.readUInt32BE(20)],[3840,2160]);
  const [obs]=await exportBtn(page,DL,'#motion_obs',c,'Motion OBS');
  assert(obs&&!c.fails.length);
  const html=fs.readFileSync(obs,'utf8');
  assert(html.includes('Tarjeta editable')&&html.includes('data:image/png;base64,'));
  assert(!html.includes('class="motion-selection"'));
  await set('[data-page="motion"] [data-x="res"]','custom');
  await set('[data-page="motion"] [data-x="cw"]','320');
  await set('[data-page="motion"] [data-x="ch"]','180');
  await set('[data-page="motion"] [data-x="fps"]','24');
  await set('[data-page="motion"] [data-x="fmt"]','mov');
  const [video]=await exportBtn(page,DL,'#motion_exp',c,'Motion MOV animado');
  assert(video&&!c.fails.length);
  assert(fs.readFileSync(video).includes(Buffer.from('moov')));
  assert.deepEqual(errors,[]);
  console.log('3. Animaciones y contador con paridad visual, MOV, PNG 4K y OBS');
}finally{ await browser.close(); }
