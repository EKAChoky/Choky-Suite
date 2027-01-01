// Ejecutar contra una copia Windows con WebView2 y perfil aislado.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import {probe} from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de WebView2.');
const output=fs.mkdtempSync(path.resolve('test-out/cinematic-effects-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana de prueba de Choky Studio');
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.waitForFunction(()=>window.__kit?.KIT.efectos&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'cine-check',channels:{},projects:{
      'cine-check':{id:'cine-check',name:'Prueba cinematográfica',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','efectos');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='efectos');
  const config=()=>page.evaluate(()=>__kit.KIT.efectos.cfg());
  const click=selector=>page.$eval(selector,el=>el.click());
  const set=(selector,value)=>page.$eval(selector,(el,value)=>{
    if(el.type==='checkbox') el.checked=value;
    else el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const opt=(key,value)=>set(`#efectos_form [data-f="${key}"]`,value);
  const exp=(key,value)=>set(`[data-page="efectos"] [data-x="${key}"]`,value);
  const kind=async key=>{
    await click(`#efectos_kinds [data-kind="${key}"]`);
    await page.waitForFunction(k=>__kit.KIT.efectos.cfg().kind===k,{},key);
  };

  const samples=await page.evaluate(async()=>{
    const K=__kit.KIT.efectos, W=320,H=180;
    const picture=new OffscreenCanvas(W,H), ctx=picture.getContext('2d',{willReadFrequently:true});
    const sheet=new OffscreenCanvas(W*3,(H+25)*2), out=sheet.getContext('2d');
    const measure=c=>{
      const D=elDur(c);
      const render=t=>{
        elDraw(ctx,W,H,t,c,true);
        return ctx.getImageData(0,0,W,H).data;
      };
      const a=render(D*.48), b=render(D*.66);
      let visible=0,clear=0,changed=0;
      for(let i=3;i<a.length;i+=4){
        if(a[i]>7) visible++;
        if(a[i]<190) clear++;
        if(Math.abs(a[i]-b[i])>5) changed++;
      }
      return {kind:c.kind,visible,clear,changed};
    };
    const base=k=>({...kitResolve(K.cfg(k)),bg:'alpha'});
    const count=K.o.kinds.filter(k=>k==='texto3d'||k==='logo3d'||FX_KINDS.includes(k)).length;
    const entries=CINE_KINDS.map((k,i)=>{
      const c=base(k), m=measure(c);
      const x=i%3*W, y=Math.floor(i/3)*(H+25);
      out.fillStyle='#242634'; out.fillRect(x,y,W,H+25);
      out.drawImage(picture,x,y);
      out.font='14px Inter'; out.fillStyle='#fff'; out.fillText(ELEMENTS[k].label,x+8,y+H+18);
      return m;
    });
    const old=FX_KINDS.map(k=>measure(base(k))).every(row=>row.visible>0);
    return {count,old,entries,sheet:Array.from(new Uint8Array(await (await sheet.convertToBlob()).arrayBuffer()))};
  });
  assert.equal(samples.count,17);
  assert(samples.old,'los quince efectos anteriores siguen dibujando');
  for(const sample of samples.entries){
    assert(sample.visible>40&&sample.clear>100&&sample.changed>12,JSON.stringify(sample));
  }
  fs.writeFileSync(path.join(output,'efectos.png'),Buffer.from(samples.sheet));
  console.log('1. Seis efectos visibles, animados y con alfa, y quince efectos anteriores disponibles.');

  await kind('fx_anamorphic');
  await opt('seamless',true);
  assert.equal(await page.$('#efectos_form [data-f="cineIn"]'),null);
  await opt('seamless',false);
  await opt('cineIn','slide');
  await opt('cineOut','wipe');
  await opt('cineAngle','35');
  await opt('cineSpeed','1.75');
  assert.deepEqual([(await config()).cineIn,(await config()).cineOut,(await config()).cineAngle],['slide','wipe',35]);
  await kind('fx_shockwave');
  assert.equal(await page.$('#efectos_form [data-f="seamless"]'),null);
  const timing=await page.evaluate(()=>{
    const K=__kit.KIT.efectos, W=384,H=216, ctx=new OffscreenCanvas(W,H).getContext('2d',{willReadFrequently:true});
    const stamp=(c,t)=>{ elDraw(ctx,W,H,t,c,true); return ctx.getImageData(0,0,W,H).data; };
    const equal=(a,b)=>a.every((v,i)=>v===b[i]);
    const mode={cineSpeed:1.65,cineAngle:30,dur:1.7,bg:'alpha'};
    const loops=CINE_KINDS.filter(k=>k!=='fx_shockwave').map(kind=>{
      const c={...kitResolve(K.cfg(kind)),...mode,seamless:true}, D=elDur(c);
      const start=stamp(c,0), end=stamp(c,D), next=stamp(c,D/3);
      return {kind,loop:ambientLoop(c)&&equal(start,end)&&!equal(start,next)};
    });
    const c={...kitResolve(K.cfg('fx_anamorphic')),...mode,seamless:false};
    const active=stamp(c,.65), dark=stamp({...c,cineOpacity:0},.65);
    const styled=stamp({...c,fxCol:'#ff48b7',fxX:23,fxY:66,fxSize2:140,fxInt:150,cineGlow:95},.65);
    const end=stamp(c,elDur(c)), start=stamp(c,0);
    const timed=!equal(active,start)&&dark.every(v=>v===0)&&start.every(v=>v===0)&&end.every(v=>v===0);

    const big=new OffscreenCanvas(1280,720).getContext('2d',{willReadFrequently:true});
    const media=[{...kitResolve(K.cfg('fx_film_grain')),seamless:true,bg:'alpha'},
      {...kitResolve(K.cfg('fx_vhs_crt')),cineSignal:'crt',seamless:true,bg:'alpha'}];
    const benchmark=media.map(row=>{
      const moments=[];
      for(let i=0;i<25;i++){
        const begin=performance.now();
        elDraw(big,1280,720,i/24,row,true);
        big.getImageData(640,360,1,1);
        if(i) moments.push(performance.now()-begin);
      }
      return moments.sort((a,b)=>a-b)[Math.floor(moments.length*.9)];
    });
    return {loops,timed,styled:!equal(active,styled),benchmark,
      tileBytes:cineGrainTiles.reduce((total,tile)=>total+tile.width*tile.height*4,0)};
  });
  assert(timing.loops.every(row=>row.loop),JSON.stringify(timing.loops));
  assert(timing.timed&&timing.styled);
  assert(timing.benchmark.every(t=>t<55),JSON.stringify(timing.benchmark));
  assert(timing.tileBytes<=410000,timing.tileBytes);
  console.log(`2. Cinco bucles exactos, entrada/salida y controles. Grano: ${timing.tileBytes} bytes de teselas. p90 a 720p en ms: ${timing.benchmark.join(', ')}.`);

  await kind('fx_vhs_crt');
  await opt('cineSignal','crt');
  await opt('cineMode','source');
  assert.match(await page.$eval('#efectos_info',node=>node.textContent),/Elige una imagen fija/);
  const png=path.join(output,'Carta sintética.png');
  const bytes=await page.evaluate(async()=>{
    const cv=new OffscreenCanvas(120,80), ctx=cv.getContext('2d');
    ['#e40a25','#00745b','#0922cf','#efe8ba'].forEach((color,i)=>{ ctx.fillStyle=color; ctx.fillRect(i*30,0,30,80); });
    return Array.from(new Uint8Array(await (await cv.convertToBlob()).arrayBuffer()));
  });
  fs.writeFileSync(png,Buffer.from(bytes));
  const [chooser]=await Promise.all([page.waitForFileChooser(),click('#efectos_form [data-img="img_cineSource"]')]);
  await chooser.accept([png]);
  await page.waitForFunction(()=>{
    const key=__kit.KIT.efectos.cfg().img_cineSource;
    return !!key&&!!ASSET_IMGS[key];
  });
  const sourceKey=(await config()).img_cineSource;
  await set('#efectos_pname','CRT personal');
  await click('#efectos_psave');
  await opt('cineMode','overlay');
  assert.match(await page.$eval('#efectos_info',node=>node.textContent),/no deforma las pistas inferiores/);
  assert.equal(await page.evaluate(()=>__kit.KIT.efectos.job().cfg.img_cineSource),undefined);
  await click('#efectos_pload');
  await page.waitForFunction(()=>__kit.KIT.efectos.cfg().cineMode==='source');
  assert.equal((await config()).img_cineSource,sourceKey);
  await page.reload();
  await page.waitForFunction(key=>__kit.KIT.efectos.cfg().img_cineSource===key&&!!ASSET_IMGS[key],{},sourceKey);
  const composition=await page.evaluate(()=>{
    const c=__kit.KIT.efectos.job().cfg, ctx=new OffscreenCanvas(384,256).getContext('2d');
    const result=mode=>{
      elDraw(ctx,384,256,.71,{...c,cineMode:mode},true);
      const pixels=ctx.getImageData(18,40,38,126).data;
      let red=0, opaque=0;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i]>pixels[i+1]+50&&pixels[i]>pixels[i+2]+50) red++;
        if(pixels[i+3]===255) opaque++;
      }
      return {red,opaque};
    };
    return {layer:result('overlay'),source:result('source')};
  });
  assert(composition.layer.opaque===0&&composition.source.opaque>1000&&composition.source.red>1000,JSON.stringify(composition));
  console.log('3. Referencia independiente de la imagen exportada, VHS/CRT con alfa o composición fija, preset y borrador.');

  await exp('res','custom');
  await exp('cw','384'); await exp('ch','256'); await exp('fps','24');
  const render=async (key,profile,mode)=>{
    await kind(key);
    await opt('dur','1.2');
    if(mode) await opt('cineMode',mode);
    await exp('profile',profile);
    const before=fs.readdirSync(output);
    await click('#efectos_exp');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Guardado.')||
      (!document.querySelector('#modal').hidden&&document.querySelector('#mTitle').textContent==='No se pudo exportar'),{timeout:90000});
    const failure=await page.$eval('#modal',el=>!el.hidden&&el.querySelector('#mTitle').textContent==='No se pudo exportar'&&el.querySelector('#mMsg').textContent);
    assert(!failure,failure);
    const created=fs.readdirSync(output).filter(name=>!before.includes(name));
    assert.equal(created.length,1);
    return path.join(output,created[0]);
  };
  const frame=(file,t)=>execFileSync('ffmpeg',['-v','error','-ss',String(t),'-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1']);
  const mov=await render('fx_film_grain','fidelity');
  assert.match(probe(mov),/codec_name=qtrle.*width=384\|height=256\|pix_fmt=argb/);
  const mid=frame(mov,.5);
  assert(mid.some((v,i)=>i%4===3&&v>10)&&mid.some((v,i)=>i%4===3&&v<30));
  const prores=await render('fx_anamorphic','premiere');
  assert.match(probe(prores),/codec_name=prores.*width=384\|height=256\|pix_fmt=yuva444p/);
  const flared=frame(prores,.45);
  assert(flared.some((v,i)=>i%4===3&&v>80)&&flared.some((v,i)=>i%4===3&&v===0));
  const mp4=await render('fx_vhs_crt','standard','source');
  assert.match(probe(mp4),/codec_name=h264.*width=384\|height=256\|pix_fmt=yuv420p/);
  const image=frame(mp4,.5);
  let red=0;
  for(let y=40;y<166;y++) for(let x=18;x<56;x++){
    const i=(y*384+x)*4;
    if(image[i]>image[i+1]+50&&image[i]>image[i+2]+50) red++;
  }
  assert(red>1000,'la composición incorpora la imagen fija');
  const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects')).projects['cine-check'].resources);
  assert.equal(records.length,3);
  const restored=records.find(r=>r.snapshot.cfg.kind==='fx_vhs_crt');
  assert.equal(restored.snapshot.cfg.img_cineSource,sourceKey);
  assert(records.every(r=>r.files.every(file=>path.dirname(file)===output&&fs.existsSync(file))));
  await click('.tab[data-tab="projects"]');
  await click(`[data-edit-resource="${restored.id}"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='efectos'&&__kit.KIT.efectos.cfg().cineMode==='source');
  assert.equal((await config()).img_cineSource,sourceKey);
  assert.deepEqual(errors,[]);
  console.log('4. MOV y ProRes con alfa y MP4 compuesto en Descargas nativas, con restauración editable.');
}finally{
  await browser.disconnect();
}
