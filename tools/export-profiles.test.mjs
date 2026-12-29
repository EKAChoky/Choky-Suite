import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checker, kitSet, openPC, probe, waitModal } from './kit-helpers.mjs';
import { ffx, fpx } from './proc.mjs';

const C=checker();
const {b2,pg,VIDEO,TMP}=await openPC(path.resolve('test-out/export-profiles'),'exportación',C);
try{
  const tab='carteles';
  const selector=key=>`[data-page="${tab}"] [data-x="${key}"]`;
  const value=key=>pg.$eval(selector(key),el=>el.value);
  const set=(key,v)=>kitSet(pg,tab,'data-x',key,v);
  const open=()=>pg.evaluate(()=>{
    document.querySelector('[data-tab="carteles"]').click();
    document.querySelector('#carteles_exportPanel').open=true;
    document.querySelector('[data-kind="cartel_noticia"]').click();
  });
  await open();
  await set('res','3840');
  await set('fps','60');
  await set('profile','premiere');
  assert.equal(await value('fmt'),'prores');
  assert.equal(await value('bg'),'alpha');
  assert.equal(await value('fps'),'60');
  assert.equal(await value('res'),'3840');
  assert((await pg.$eval('#cv',cv=>cv.width))<3840);
  await pg.reload();
  await open();
  assert.equal(await value('profile'),'premiere');
  assert.equal(await value('res'),'3840');
  await set('profile','standard');
  assert.equal(await value('bg'),'#000000');
  await set('bg','alpha');
  assert.equal(await value('profile'),'custom');
  await set('profile','fidelity');
  assert.equal(await value('fmt'),'mov');
  await set('profile','lightweight');
  assert.equal(await value('fmt'),'webm');
  await pg.select('#subVideoProfile','standard');
  assert.equal(await pg.$eval('#bg',el=>el.value),'#000000');

  const source=await pg.evaluate(async ()=>{
    const canvas=new OffscreenCanvas(2304,1296);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#00506c'; ctx.fillRect(0,0,2304,1296);
    ctx.fillStyle='#fbb329'; ctx.fillRect(0,0,1152,1296);
    const f=new File([await canvas.convertToBlob()],'detalle.png',{type:'image/png'});
    const button=document.querySelector('[data-page="carteles"] [data-img="img_foto"]');
    button.click();
    const transfer=new DataTransfer(); transfer.items.add(f);
    const input=document.querySelector('[data-page="carteles"] input[accept="image/*"]');
    input.files=transfer.files; input.dispatchEvent(new Event('change'));
    return [2304,1296];
  });
  await pg.waitForFunction(()=>!!__kit.KIT.carteles.cfg().img_foto);
  assert.deepEqual(await pg.evaluate(()=>{
    const config=__kit.KIT.carteles.cfg();
    const image=crtNewsImage(config);
    const preview=crtNewsImage({...config,_live:true});
    return [image.naturalWidth,image.naturalHeight,preview.width,preview.height];
  }),[...source,1024,576]);

  await set('profile','premiere');
  await set('res','custom');
  await set('cw','640');
  await set('ch','360');
  await set('fps','30');
  await pg.evaluate(()=>__kit.KIT.carteles.setFields({imgVideo:true,dur:2,s_in:'pop'}));
  await pg.click('#carteles_exp');
  await pg.waitForFunction(()=>document.getElementById('mMsg').textContent.includes('fotograma'));
  await pg.click('#mCancel');
  await pg.waitForFunction(()=>document.getElementById('mTitle').textContent==='Cancelado');
  await pg.click('#mClose');
  assert.deepEqual(fs.readdirSync(TMP),[]);
  assert(fs.readdirSync(VIDEO,{recursive:true,withFileTypes:true}).every(entry=>!entry.isFile()));

  const [title,target,message]=await waitModal(pg,'#carteles_exp');
  assert.equal(title,'Guardado ✓',message);
  assert.match(probe(target),/codec_name=prores\|width=640\|height=360\|pix_fmt=yuva444p/);
  assert.deepEqual(fs.readdirSync(TMP),[]);
  const alpha=ffx(['-v','error','-ss','1','-i',target,'-vf','alphaextract,format=gray','-frames:v','1','-threads','1','-f','rawvideo','-']);
  assert(alpha[0]===0&&alpha[180*640+320]>=250,'alfa transparente fuera y opaco dentro');

  await set('profile','fidelity');
  await set('cw','360');
  await set('ch','640');
  await set('fps','60');
  const [movTitle,movPath,movMessage]=await waitModal(pg,'#carteles_exp');
  assert.equal(movTitle,'Guardado ✓',movMessage);
  assert.match(probe(movPath),/codec_name=qtrle\|width=360\|height=640\|pix_fmt=argb/);
  const rate=fpx(['-v','error','-select_streams','v:0','-show_entries','stream=avg_frame_rate','-of','csv=p=0',movPath]);
  assert.equal(rate.toString().trim(),'60/1');
  assert.deepEqual(C.errors,[]);
  console.log('Perfiles, resolución independiente, persistencia, imagen original, cancelación y ProRes con alfa');
}finally{
  await b2.close();
}
