import {openApp,kitKind,sleep} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
const {browser,page}=await openApp('test-out/pred-review');
try{
  const errors=[];
  page.on('pageerror',e=>{if(!errors.length)console.log(e.message,e.stack.slice(0,500));errors.push(e.message)});
  await page.evaluate(()=>{window.labels=[]; const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;proto.fillText=function(t,...a){if(String(t).includes('voto'))labels.push(t);return fill.call(this,t,...a)}});
  await page.click('[data-tab=stream]');
  for(const prev of ['pregunta','emotes']){
    await kitKind(page,'stream',prev);
    await page.evaluate(()=>labels.length=0);
    await kitKind(page,'stream','prediccion');
    await sleep(1500);
    const values=await page.evaluate(()=>[...new Set(labels)].slice(0,6));
    console.log(prev,values,errors.length);
    assert.ok(values.length>=2 && values.every(v=>v.startsWith('Simulación')));
  }
  assert.equal(errors.length,0);
}finally{await browser.close()}
