import assert from 'node:assert/strict';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {openApp,checker,exportBtn,probe} from './kit-helpers.mjs';

const out=path.resolve('test-out/motion-stingers');
const {browser,page,DL}=await openApp(out);
try{
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const click=sel=>page.$eval(sel,b=>b.click());
  const set=(sel,value)=>page.$eval(sel,(b,v)=>{
    if(b.type==='checkbox') b.checked=v;
    else b.value=v;
    b.dispatchEvent(new Event('input',{bubbles:true}));
    if(b.isConnected) b.dispatchEvent(new Event('change',{bubbles:true}));
  },value);
  const prop=(name,v)=>set('[data-ms-prop="'+name+'"]',v);
  const effect=(side,key,v)=>set('[data-side="'+side+'"] [data-ms-field="'+key+'"]',v);
  const tab=name=>click('[data-tab="'+name+'"]');
  await tab('motion');
  await page.waitForSelector('.ms-center #cv',{visible:true,timeout:4000});
  if(!process.argv.includes('--export')){
    const themes=await page.$$eval('#motion_theme option',list=>list.map(e=>e.text));
    for(const theme of ['Vice City','Ocarina','Verde Consola','Terror','Arcade Retro','Navidad']) assert(themes.includes(theme));
    await set('[data-page="motion"] [data-f="bgMode"]','scene');
    await set('#motion_theme','ocarina');
    await page.waitForFunction(()=>document.querySelector('#stage').clientWidth>200,{timeout:4000});
    await page.screenshot({path:path.join(out,'editor.png')});
    const boxes=await page.evaluate(()=>['.ms-left','#stage','.ms-right','.ms-time'].map(q=>{
      const {x,y,width,height}=document.querySelector(q).getBoundingClientRect();
      return {x,y,width,height};
    }));
    const [l,p,r,t]=boxes;
    assert(l.x+l.width<=p.x&&p.x+p.width<=r.x+1&&p.y+p.height<t.y&&t.y+t.height<=1001,JSON.stringify(boxes));
    await tab('stingers');
    assert(await page.$('main>#pvTop #cv'));
    await tab('motion');
    assert.equal(await page.$eval('#motion_theme',e=>e.value),'ocarina');
    console.log('1. Editor, temas y retorno del monitor',themes.length,boxes);
    await click('.ms-left [data-ms-layer="cover"]');
    await page.evaluate(async()=>{
      const image=document.createElement('canvas');image.width=900;image.height=300;
      const x=image.getContext('2d');x.fillStyle='#ff0000';x.fillRect(300,0,300,300);
      const dt=new DataTransfer();
      dt.items.add(new File([await new Promise(r=>image.toBlob(r))],'prueba.png',{type:'image/png'}));
      const input=document.querySelector('[data-ms-image]');input.files=dt.files;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await page.waitForFunction(()=>__kit.KIT.motion.cfg().img_motion_cover,{timeout:4000});
    await prop('clearImage',true);await prop('imageFit','contain');
    await prop('imageFit','native');await prop('w',30);
    await prop('zoom',1.25);await prop('panX',12);
    await set('#motion_pname','Prueba');await click('#motion_psave');
    await prop('imageFit','cover');await click('#motion_pload');
    const card=await page.evaluate(()=>{
      const c=__kit.KIT.motion.cfg(),box=motionLayout(c.motion,1280).byId.get('cover');
      return [box.w/box.h,box.node.zoom,box.node.panX,box.node.clearImage,box.node.lockRatio,imgOf(c.img_motion_cover).width];
    });
    assert.deepEqual(card,[3,1.25,12,true,true,900]);
    console.log('2. Imagen, proporción, zoom, posición y preset',card);
  }
  if(!process.argv.includes('--editor')){
    await tab('stingers');
    await set('[data-page="stingers"] [data-f="forma"]','bars');
    await set('#stingers_pname','Barras');await click('#stingers_psave');
    await tab('motion');
    await set('[data-side="msIn"] [data-ms-preset]','pBarras');
    await page.waitForSelector('[data-side="msIn"] [data-ms-field="dur"]',{timeout:4000});
    await effect('msIn','dur',.8);await effect('msIn','relleno','color');await effect('msIn','col1','#ee2244');
    await effect('msOut','enabled',true);await effect('msOut','forma','star');
    await effect('msOut','reverse',true);await effect('msOut','dur',1.2);await effect('msOut','corte',40);
    await set('[data-clock="motionHold"]',1);
    await set('[data-page="motion"] [data-f="bgMode"]','custom');
    const samples=await page.evaluate(()=>{
      const c=__kit.KIT.motion.job('alpha').cfg,p=motionPlan(c);
      const x=new OffscreenCanvas(320,180).getContext('2d');
      function alpha(cfg,t){elDraw(x,320,180,t,cfg,true);return x.getImageData(0,0,1,1).data[3];}
      return [p.intro.cfg.forma,p.intro.cfg.col1,p.start,p.finish,p.outro.cut,p.duration,
        alpha(c,0),alpha(c,1.5),alpha({...c,bgMode:'none'},1.5),alpha(c,3),document.querySelectorAll('.ms-stinger').length];
    });
    console.log('3. Cortes, alfa, retención y duración',samples);
    assert.deepEqual(samples,['bars','#ee2244',.8,1.8,.72,3,0,255,0,0,2]);
    for(const [k,v] of Object.entries({res:'custom',cw:320,ch:180,fps:30}))
      await set('[data-page="motion"] [data-x="'+k+'"]',v);
    const [file]=await exportBtn(page,DL,'#motion_sequence',checker(),'Secuencia MOV');
    const alpha=execFileSync('ffmpeg',['-v','error','-i',file,'-vf','alphaextract','-f','rawvideo','-pix_fmt','gray','-'],{windowsHide:true,maxBuffer:8e6});
    const frame=320*180;
    assert.equal(alpha.length,90*frame);
    assert(!alpha.subarray(0,frame).some(Boolean)&&!alpha.subarray(-frame).some(Boolean));
    assert(alpha.subarray(30*frame,50*frame).every(v=>v===255));
    const streams=probe(file);console.log(streams);
    assert(/pix_fmt=argb/.test(streams)&&/nb_frames=90/.test(streams)&&/duration=3\.0/.test(streams));
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
