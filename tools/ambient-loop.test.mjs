import path from 'node:path';
import {openApp,kitKind,kitSet,exportBtn,checker,fileUrl,probe,sleep} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
const {page,browser,DL}=await openApp(path.resolve('test-out/ambient-loop-export'));
const C=checker();
try{
  await page.click('[data-tab=efectos]');
  for(const kind of ['fx_particles','fx_dust']){
    await kitKind(page,'efectos',kind);
    await kitSet(page,'efectos','data-f','seamless',true);
    const stats=await page.evaluate(()=>{
      const c=__kit.efectos.job().cfg, el=ELEMENTS[c.kind], D=el.dur(c);
      const canvas=new OffscreenCanvas(640,360), x=canvas.getContext('2d',{willReadFrequently:true});
      function draw(t,seamless=true){
        el.draw(x,640,360,t,{...c,seamless},true);
        return x.getImageData(0,0,640,360).data;
      }
      const diff=(a,b)=>a.reduce((s,n,i)=>s+(i%4===3?Math.abs(n-b[i]):0),0);
      const start=draw(0), end=draw(D), prev=draw(D-1/30);
      return [diff(start,end),diff(start,prev),diff(start,draw(1/30)),draw(0,false).some(Boolean)];
    });
    console.log(kind,stats);
    assert.equal(stats[0],0);
    assert.ok(stats[1]>0&&stats[1]/stats[2]<2&&stats[1]/stats[2]>.5);
    assert.equal(stats[3],false);
  }
  await kitSet(page,'efectos','data-f','dur',1.1);
  await kitSet(page,'efectos','data-x','res','1280');
  await kitSet(page,'efectos','data-x','fps','24');
  page.on('pageerror',e=>console.log(e.message));

  const [mov]=await exportBtn(page,DL,'#efectos_exp',C,'Bucle con alfa');
  console.log(probe(mov));
  assert.match(probe(mov),/qtrle.*argb.*nb_frames=26/);
  const [file]=await exportBtn(page,DL,'#efectos_obs',C,'HTML individual');
  const obs=await browser.newPage();
  obs.on('pageerror',e=>C.errors.push(e.message));
  await obs.goto(fileUrl(file));
  await sleep(2400);
  assert(await obs.evaluate(()=>OBS.persist&&window.__plays.length===1&&document.querySelector('canvas').getContext('2d').getImageData(0,0,1280,720).data.some(Boolean)));
  assert.deepEqual([...C.errors,...C.fails],[]);
}finally{await browser.close()}
