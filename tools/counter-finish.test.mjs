import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openApp,kitSet} from './kit-helpers.mjs';
const {page,browser}=await openApp('test-out/counter-finish');
try{
  await page.click('[data-tab=contador]');
  await kitSet(page,'contador','data-f','finishBurst',true);
  const checks=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=640;canvas.height=360;
    const ctx=canvas.getContext('2d');
    return ['time','dist','num'].map(tipo=>{
      const c=__kit.kitResolve({...__kit.contador.cfg(),tipo,desde:'0',hasta:'100',dur:2,real:false,hold:2,titulo:'META',bg:'alpha'});
      const frame=(t,on)=>{ELEMENTS.contador.draw(ctx,640,360,t,{...c,finishBurst:on},true);return canvas.toDataURL()};
      return {before:frame(1,false)===frame(1,true),after:frame(3.9,false)===frame(3.9,true),during:frame(2.42,false)!==frame(2.42,true),url:frame(2.42,true)};
    });
  });
  fs.writeFileSync('test-out/counter-finish/check.png',Buffer.from(checks[2].url.split(',')[1],'base64'));
  for(const {before,after,during} of checks){console.log({before,after,during});assert(before&&after&&during)}
}finally{await browser.close()}
