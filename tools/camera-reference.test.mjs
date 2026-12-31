import {openApp} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
const {page,browser}=await openApp('test-out/camera-reference');
try{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.evaluate(()=>{
    window.requests=[];
    const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async opts=>{
      requests.push(opts);
      const stream=cv.captureStream(10);
      window.track=stream.getTracks()[0];
      setTimeout(()=>ctx.fillRect(0,0,100,100),80);
      if(window.delay) await new Promise(resolve=>window.allow=resolve);
      return stream;
    }});
  });
  await page.click('[data-tab=escenas]');
  const click=()=>page.$eval('#scCameraToggle',b=>b.click());
  assert.equal(await page.evaluate(()=>requests.length),0);
  await click();
  await page.waitForSelector('#scCameraPreview:not([hidden])',{timeout:4000});
  assert(await page.evaluate(()=>requests[0].audio===false&&scCameraPreview.offsetWidth>0&&!JSON.stringify(__sc.runtime()).includes('srcObject')));
  await page.click('[data-tab=quick]');
  assert(await page.evaluate(()=>track.readyState==='ended'&&!scCameraPreview.srcObject));
  await page.click('[data-tab=escenas]');
  await page.evaluate(()=>window.delay=true);
  await click();await click();
  await page.evaluate(()=>window.allow());
  assert(await page.evaluate(()=>track.readyState==='ended'&&scCameraPreview.hidden));
  assert.deepEqual(errors,[]);
  console.log('Guía local, sin audio, cierre y cancelación tardía correctos');
}finally{await browser.close()}
