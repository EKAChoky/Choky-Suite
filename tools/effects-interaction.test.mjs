import {openApp,kitKind,kitSet} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
const {page,browser}=await openApp('test-out/effects-interaction');
try{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.click('[data-tab="efectos"]');
  await kitKind(page,'efectos','fx_rec');
  const keys=['recDot','recLabel','recFrame','recBattery','recTimer','recCross'];
  const colors=['#124567','#ab32ff','#f65892','#fde702','#354416','#86b635'];
  for(const [i,key] of keys.entries())await kitSet(page,'efectos','data-f',key,colors[i]);
  const used=await page.evaluate(()=>{
    const cfg=__kit.efectos.cfg(), result=[];
    const ctx=new Proxy({},{get:()=>()=>{},set:(obj,key,v)=>{if(key.endsWith('Style'))result.push(v);return true}});
    ELEMENTS.fx_rec.draw(ctx,1280,720,1,cfg,true);
    return result;
  });
  assert(colors.every(color=>used.includes(color)));
  await page.click('[data-tcreset=recFrame]');
  assert.equal(await page.evaluate(()=>__kit.efectos.cfg().recFrame),'');
  await kitKind(page,'efectos','fx_focus');
  await page.evaluate(()=>__fx.sample());
  await page.click('#editFocus');
  const move=async(selector,dx,dy)=>{
    const box=await (await page.waitForSelector(selector,{visible:true,timeout:3000})).boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:4});await page.mouse.up();
  };
  await move('.focus-edit',40,25);
  await move('.focus-edit span',-25,0);
  const cfg=await page.evaluate(()=>__kit.efectos.cfg());
  console.log(cfg.fxX,cfg.fxY,cfg.fxSize2);
  assert(cfg.fxX>60&&cfg.fxY>45&&cfg.fxSize2>100);
  assert(await page.evaluate(()=>{
    const canvas=new OffscreenCanvas(640,360),ctx=canvas.getContext('2d');
    const c=__kit.efectos.job('alpha').cfg;
    elDraw(ctx,640,360,1,c,true);
    return !JSON.stringify(c).includes('data:image')&&ctx.getImageData(c.fxX*6.4,c.fxY*3.6,1,1).data[3]===0;
  }));
  await page.click('[data-tab=quick]');
  assert(await page.$eval('.focus-edit',n=>n.hidden));
  await page.click('[data-tab=efectos]');
  await kitKind(page,'efectos','fx_dust');
  await page.evaluate(()=>{__kit.efectos.setFields({seamless:true,dur:.5});document.getElementById('replay').click();});
  await new Promise(r=>setTimeout(r,720));
  assert(await page.evaluate(()=>document.getElementById('scrub').valueAsNumber<.5));
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
