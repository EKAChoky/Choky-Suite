import {assemble,coreOf} from './assemble.mjs';
import puppeteer from 'puppeteer';
import {exe} from './kit-helpers.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await puppeteer.launch({executablePath:exe});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:coreOf(assemble())});
  const result=await page.evaluate(()=>{
    const sheet=document.createElement('canvas');
    sheet.width=640; sheet.height=450;
    const ctx=sheet.getContext('2d');
    ctx.fillStyle='#292633';ctx.fillRect(0,0,640,450);
    const canvas=document.createElement('canvas'),x=canvas.getContext('2d',{willReadFrequently:true});
    const stats=[];
    for(const [row,kind] of ['ubicacion','noticia','inferior'].entries()){
      for(const [W,H] of [[1280,720],[720,1280]]){
        canvas.width=W;canvas.height=H;
        const c={...ELEMENTS[kind].defaults,kind,tema:'lago',pos:'c',fxSize:30,fxGlow:100,bg:'alpha'};
        for(const t of [.85,2]){
          elDraw(x,W,H,t,c,true);
          const a=x.getImageData(0,0,W,H).data;
          let left=W,right=0,top=H,bottom=0;
          for(let i=3;i<a.length;i+=4)if(a[i]>10){
            const px=(i>>2)%W,py=Math.floor((i>>2)/W);
            left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
          }
          stats.push([kind,t,Math.min(left,top,W-right-1,H-bottom-1),right-left]);
          if(W>H&&t===2)ctx.drawImage(canvas,0,H/2-200,W,300,0,row*150,640,150);
        }
      }
    }
    return {stats,url:sheet.toDataURL()};
  });
  fs.writeFileSync('test-out/mountains.png',Buffer.from(result.url.split(',')[1],'base64'));
  console.log(result.stats);
  assert(result.stats.every(([,t,margin,width])=>margin>0&&width>100));
}finally{await browser.close()}
