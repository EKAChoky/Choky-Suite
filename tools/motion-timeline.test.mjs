import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {openApp,exportBtn,checker} from './kit-helpers.mjs';

const {browser,page,DL}=await openApp(path.resolve('test-out/motion-timeline'));
try{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const change=(sel,v)=>page.$eval(sel,(e,value)=>{
    e.value=value;
    e.dispatchEvent(new Event('input',{bubbles:true}));
    if(e.isConnected) e.dispatchEvent(new Event('change',{bubbles:true}));
  },v);
  const drag=async(sel,from,to)=>{
    const {x,y,width}=await page.$eval(sel,e=>{
      const a=e.getBoundingClientRect(),b=e.closest('.ms-lane').getBoundingClientRect();
      return {x:a.left+a.width/2,y:a.top+a.height/2,width:b.width};
    });
    await page.mouse.move(x+from*width,y);
    await page.mouse.down();
    await page.mouse.move(x+to*width,y,{steps:4});
    await page.mouse.up();
  };
  await page.$eval('[data-tab="motion"]',e=>e.click());
  await page.waitForSelector('.ms-lane',{visible:true,timeout:4500});
  await change('[data-ms-prop="entrance"]','fade');
  await change('[data-clock="motionHold"]',1.4);
  const plan=()=>page.evaluate(()=>motionPlan(__kit.KIT.motion.job().cfg));
  assert.equal((await plan()).duration,2);
  await drag('[data-track="heading"]',0,.25);
  assert.equal((await plan()).duration,2.5);
  await drag('[data-track="heading"] i',0,.2);
  assert.equal((await plan()).duration,3);
  await change('[data-clock="motionMode"]','manual');
  await change('[data-clock="motionDuration"]',1);
  assert.equal((await plan()).duration,3);
  await change('[data-clock="motionDuration"]',5);
  await drag('.ms-axis .ms-lane',-.25,.25);
  assert(Math.abs(await page.$eval('#scrub',e=>+e.value)-3.75)<.02);
  assert.equal(await page.$eval('#play',e=>e.getAttribute('aria-label')),'Reproducir');
  console.log('1. Pistas, duración automática y manual, pausa y barrido');
  const backgrounds=await page.evaluate(()=>{
    const kit=__kit.KIT.motion, canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=180;
    const ctx=canvas.getContext('2d');
    const result=[];
    for(const bgMode of ['scene','gradient','brand','theme','tunnel','credits','image']){
      const c={...kit.job().cfg,bgMode,tema:'manada',motionDuration:45,motionLoop:3};
      if(bgMode==='image'){
        const im=document.createElement('canvas'); im.width=160; im.height=90;
        im.getContext('2d').fillRect(40,0,80,90);
        im.getContext('2d').fillStyle='red';im.getContext('2d').fillRect(0,0,40,90);
        c.img_motionBg='test-image';ASSET_IMGS[c.img_motionBg]=im;
      }
      const draw=t=>{elDraw(ctx,320,180,t,c,true);return canvas.toDataURL()};
      const a=draw(21),b=draw(22);
      result.push([bgMode,a!==b,bgMode!=='brand'||a===draw(24)]);
    }
    return result;
  });
  console.log('2. Fondos después de 21 s',backgrounds);
  assert(backgrounds.every(([,moves,loop])=>moves&&loop));
  await change('[data-page="motion"] [data-f="bgMode"]','none');
  await change('[data-clock="motionMode"]','auto');
  const parity=await page.evaluate(async()=>{
    const kit=__kit.KIT.motion,c=kit.job('alpha').cfg,cv=document.querySelector('#cv');
    const x=new OffscreenCanvas(cv.width,cv.height).getContext('2d');
    const results=[];
    for(const t of [.25,1,2,2.95]){
      const s=document.querySelector('#scrub');s.value=t;s.dispatchEvent(new Event('input'));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      elDraw(x,cv.width,cv.height,t,c,true);
      const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      const b=x.getImageData(0,0,cv.width,cv.height).data;
      let diff=0;
      for(let i=0;i<a.length;i++) diff+=Math.abs(a[i]-b[i]);
      results.push([diff/a.length,b[3],b.reduce((sum,v)=>sum+v,0)]);
    }
    return {results,w:cv.width,h:cv.height};
  });
  console.log('3. Comparación de vista previa y salida',parity);
  assert(parity.w<=1280&&parity.h<=720&&parity.results.every(([d,a])=>d<.3&&!a));
  assert(parity.results[0][2]<parity.results[1][2]&&parity.results[2][2]===parity.results[3][2]);
  for(const [k,v] of Object.entries({res:'custom',cw:320,ch:180,fps:24,fmt:'mov'}))
    await change('[data-page="motion"] [data-x="'+k+'"]',v);
  await page.$eval('.ms-menu:has(#motion_exp) summary',s=>s.click());
  const [file]=await exportBtn(page,DL,'#motion_exp',checker(),'MOV alfa');
  const mov=fs.readFileSync(file), header=mov.indexOf('mvhd');
  assert(header>0&&mov.includes(Buffer.from('rle ')));
  assert.equal(mov.readUInt32BE(header+20)/mov.readUInt32BE(header+16),3);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
