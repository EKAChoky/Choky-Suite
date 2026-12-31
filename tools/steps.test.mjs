import {openApp,kitKind,kitSet} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {page,browser}=await openApp('test-out/steps');
try{
  await page.click('[data-tab=carteles]');
  await kitKind(page,'carteles','cartel_paso');
  await kitSet(page,'carteles','data-f','composition','reveal');
  const result=await page.evaluate(()=>{
    const c=__kit.carteles.job('alpha').cfg;
    const a=document.createElement('canvas'),x=a.getContext('2d',{willReadFrequently:true});
    function draw(modo,composition,t){
      const portrait=modo==='lista';
      a.width=portrait?360:640;a.height=portrait?640:360;
      elDraw(x,a.width,a.height,t,{...c,modo,composition,stepDelay:1,dur:6},true);
      return x.getImageData(0,0,a.width,a.height).data.reduce((n,b,i)=>n+(i%4===3&&b>100?1:0),0);
    }
    return ['paso','lista'].map(mode=>({
      one:draw(mode,'single',2),start:draw(mode,'reveal',.9),mid:draw(mode,'reveal',1.6),
      end:draw(mode,'reveal',3),all:draw(mode,'together',3),url:a.toDataURL()
    }));
  });
  for(const [i,{url,...m}] of result.entries()){
    fs.writeFileSync('test-out/steps/'+i+'.png',Buffer.from(url.split(',')[1],'base64'));
    console.log(m);assert(m.one>0&&m.start<m.mid&&m.mid<m.end&&m.all===m.end);
  }
}finally{await browser.close()}
