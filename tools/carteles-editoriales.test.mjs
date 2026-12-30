import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checker, exportBtn, kitKind, kitSet, openApp } from './kit-helpers.mjs';

const out=path.resolve('test-out/carteles-editoriales'), checks=checker();
const {browser,page,DL}=await openApp(out);
try{
  page.on('pageerror',error=>checks.errors.push(error.message));
  await page.click('[data-tab=carteles]');
  for(const kind of ['cartel_titular','cartel_destino','cartel_balance']){
    await kitKind(page,'carteles',kind);
    const {renders,source}=await page.evaluate(()=>{
      const c=__kit.kitResolve(__kit.KIT.carteles.cfg());
      const rendered=[[960,540],[540,960],[720,720]].map(([w,h])=>{
        const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
        const ctx=cv.getContext('2d'), t=c.dur/2;
        elDraw(ctx,w,h,t,{...c,bg:'alpha'},true);
        const data=ctx.getImageData(0,0,w,h).data;
        let opaque=0, edge=0;
        for(let y=0;y<h;y++) for(let x=0;x<w;x++){
          if(data[(y*w+x)*4+3]<125) continue;
          opaque++;
          if(!x||!y||x===w-1||y===h-1) edge++;
        }
        return {opaque,edge,png:cv.toDataURL().split(',')[1]};
      });
      return {renders:rendered,source:c.kind};
    });
    assert.equal(source,kind);
    for(const [i,render] of renders.entries()){
      assert(render.opaque>900);
      assert.equal(render.edge,0,'El diseño respeta los bordes a proporciones distintas');
      fs.writeFileSync(path.join(out,`${kind}-${i}.png`),Buffer.from(render.png,'base64'));
    }
  }
  console.log('1. Tres diseños en 16:9, 9:16 y 1:1, con bordes transparentes');

  await kitKind(page,'carteles','cartel_destino');
  const file=path.join(out,'destino.png');
  fs.writeFileSync(file,Buffer.from(await page.evaluate(()=>{
    const cv=document.createElement('canvas'); cv.width=256; cv.height=128;
    const ctx=cv.getContext('2d'); ctx.fillStyle='#ae7445'; ctx.fillRect(0,0,256,128);
    return cv.toDataURL().split(',')[1];
  }),'base64'));
  const [chooser]=await Promise.all([page.waitForFileChooser(),page.click('[data-page=carteles] [data-img=img_foto]')]);
  await chooser.accept([file]);
  await page.waitForFunction(()=>!!__kit.KIT.carteles.cfg().img_foto);
  await kitSet(page,'carteles','data-f','L_aspect','9:16');
  await kitSet(page,'carteles','data-x','res','1280');
  await kitSet(page,'carteles','data-f','texto','Cabo Dorado');
  const [exported]=await exportBtn(page,DL,'#carteles_png',checks,'Destino vertical con imagen');
  const bytes=fs.readFileSync(exported);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[720,1280]);
  assert.deepEqual(checks.fails,[]);
  assert.deepEqual(checks.errors,[]);
  console.log('2. Imagen de usuario, texto editable y exportación vertical');
}finally{ await browser.close(); }
