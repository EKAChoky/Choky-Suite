import {openApp} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {page,browser}=await openApp('test-out/contours');
try{
  const result=await page.evaluate(()=>{
    const logo=document.createElement('canvas');
    logo.width=logo.height=300;
    const x=logo.getContext('2d');
    x.fillStyle='#ed2516';x.fillRect(10,10,140,280);
    x.fillStyle='#1486ef';x.fillRect(150,10,140,280);
    x.clearRect(100,100,100,100);
    ASSET_IMGS.test=logo;
    const c={...ELEMENTS.logo3d.defaults,kind:'logo3d',img_logo3d:'test',sombras:false,prof:60,bisel:0};
    const g=t3Geometry(c,c.kind), {position:p,normal:n}=g.attributes;
    let inside=0,wrong=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i);
      if(Math.hypot(x,y)<.4&&Math.abs(n.getZ(i))<.1){
        inside++;
        if(x*n.getX(i)+y*n.getY(i)>0)wrong++;
      }
    }
    const counts={};
    for(const letter of 'OBPA'){
      const glyph=t3Geometry({...ELEMENTS.texto3d.defaults,texto:letter},'texto3d');
      counts[letter]=glyph.parameters.shapes.reduce((sum,s)=>sum+s.holes.length,0);
    }
    const sheet=document.createElement('canvas');
    sheet.width=800;sheet.height=500;
    const out=sheet.getContext('2d');
    for(const [i,conf] of [c,c,{...ELEMENTS.texto3d.defaults,kind:'texto3d',texto:'OBPA',prof:65,bisel:50,sombras:false}].entries()){
      const a=document.createElement('canvas');a.width=i===2?800:400;a.height=250;
      const ctx=a.getContext('2d');
      elDraw(ctx,a.width,a.height,[3.2,1.6,1.6][i],{...conf,dur:4,vueltas:i===2?.25:1.25,bg:'alpha'},true);
      out.drawImage(a,i===1?400:0,i===2?250:0);
    }
    const faces=[0,400].map(offset=>[145,200,255].map(x=>Array.from(out.getImageData(offset+x,125,1,1).data)));
    const maps=T3.r?.info.memory.textures;
    t3ReleasePreview();
    return {faces,maps,released:T3.logoMap===null,inside,wrong,counts,url:sheet.toDataURL(),error:T3.err};
  });
  fs.writeFileSync('test-out/contours/check.png',Buffer.from(result.url.split(',')[1],'base64'));
  delete result.url;
  console.log(result);
  assert.deepEqual(result.counts,{O:1,B:2,P:1,A:1});
  assert(result.released);
  for(const [left,center,right] of result.faces){
    assert(left[0]>210&&left[2]<60&&right[2]>210&&right[0]<60);
    assert.equal(center[3],0);
  }
  assert(result.inside>0&&result.wrong===0);
}finally{await browser.close()}
