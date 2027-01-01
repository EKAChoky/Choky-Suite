// Ejecutar con una copia Windows de WebView2 y un perfil aislado.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import {probe} from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de WebView2.');
const output=fs.mkdtempSync(path.resolve('test-out/pro-stingers-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana de prueba de Choky Studio');
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.waitForFunction(()=>window.__kit?.KIT.stingers&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'stinger-check',channels:{},projects:{
      'stinger-check':{id:'stinger-check',name:'Prueba de transiciones',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','stingers');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='stingers');
  const config=()=>page.evaluate(()=>__kit.KIT.stingers.cfg());
  const click=selector=>page.$eval(selector,el=>el.click());
  const set=(selector,value,type='input')=>page.$eval(selector,(el,{value,type})=>{
    if(el.type==='checkbox') el.checked=value;
    else el.value=value;
    el.dispatchEvent(new Event(type,{bubbles:true}));
  },{value,type});
  const option=(key,value)=>set(`#stingers_form [data-f="${key}"]`,value);
  const exp=(key,value)=>set(`[data-page="stingers"] [data-x="${key}"]`,value);
  const timeField=(key,value)=>set(`#stg_time_${key}`,String(value),'change');
  const tab=key=>click(`.tab[data-tab="${key}"]`);
  const waitTab=key=>page.waitForFunction(key=>document.body.dataset.tab===key,{},key);

  const coverage=await page.evaluate(async()=>{
    const K=__kit.KIT.stingers, styles=Object.keys(STG_PRO_STYLES), results=[];
    const sheet=new OffscreenCanvas(960,410), sx=sheet.getContext('2d');
    const base={...kitResolve(K.cfg()),bg:'alpha',tema:'none',logo:'none',particulas:false,sombra:false};
    for(const [w,h] of [[320,180],[180,320],[240,240]]){
      const canvas=new OffscreenCanvas(w,h), x=canvas.getContext('2d',{willReadFrequently:true});
      const measure=(c,t,matte=false)=>{
        elDraw(x,w,h,t,{...c,stgOut:matte?'matte':'classic'},true);
        const d=x.getImageData(0,0,w,h).data;
        let opaque=0, visible=0, white=0;
        for(let i=0;i<d.length;i+=4){
          if(d[i+3]) visible++;
          if(d[i+3]===255) opaque++;
          if(d[i]>=254&&d[i+1]>=254&&d[i+2]>=254) white++;
        }
        return {opaque,visible,white};
      };
      for(const [i,forma] of styles.entries()){
        const c={...base,forma,dir:['l','r','d','u'][i%4],proHold:.2,proCutBias:i%2?35:65,
          dur:1.25,corte:47.2,proScale:i%2?1.7*100:65,proIntensity:125,proSpeed:i%2?2.2:.7};
        const {start,end,D,cut}=stgProTime(c);
        const cover=measure(c,cut).opaque;
        const first=measure(c,0).visible,last=measure(c,D).visible;
        const matte=measure(c,cut,true).white;
        const hasPartial=interval=>interval.some(t=>{
          const m=measure(c,t);
          return m.visible>0&&m.opaque<w*h;
        });
        const between=(a,b)=>[.25,.5,.75].map(p=>a+(b-a)*p);
        const entry=hasPartial(between(0,start)), exit=hasPartial(between(end,D));
        const samples=[];
        for(const actualTime of [Math.floor(cut*24)/24,Math.ceil(cut*24)/24])
          samples.push(...mbTimes(actualTime,24,4,360));
        const shaded=samples.every(t=>measure(c,t).opaque===w*h);
        if(w===320){
          measure(c,start*.62);
          const cx=i%3*320,cy=Math.floor(i/3)*205;
          sx.fillStyle='#191e27'; sx.fillRect(cx,cy,w,h+25);
          sx.drawImage(canvas,cx,cy);
          sx.fillStyle='#ffffff'; sx.font='14px Inter'; sx.fillText(STG_PRO_STYLES[forma].label,cx+8,cy+198);
        }
        results.push({forma,w,h,complete:cover===w*h&&matte===w*h&&shaded,limits:!first&&!last,entry,exit});
      }
    }
    const legacy=STG_FORMAS.filter(([id])=>!Object.hasOwn(STG_PRO_STYLES,id)).length;
    const sheetBytes=Array.from(new Uint8Array(await (await sheet.convertToBlob()).arrayBuffer()));
    const big=new OffscreenCanvas(1280,720).getContext('2d',{willReadFrequently:true});
    const c={...base,forma:'pro_pixel',proDensity:32,proIntensity:150};
    const times=[];
    for(let i=1;i<=24;i++){
      const then=performance.now();
      elDraw(big,1280,720,i*elDur(c)/25,c,true);
      big.getImageData(640,360,1,1);
      times.push(performance.now()-then);
    }
    return {results,legacy,sheetBytes,p90:times.sort((a,b)=>a-b)[21]};
  });
  assert.equal(coverage.legacy,18);
  assert.equal(coverage.results.length,18);
  assert.deepEqual(coverage.results.filter(r=>!r.complete||!r.limits||!r.entry||!r.exit),[]);
  assert(coverage.p90<55,`p90 a 720p: ${coverage.p90} ms`);
  fs.writeFileSync(path.join(output,'estilos.png'),Buffer.from(coverage.sheetBytes));
  console.log(`1. Cobertura 100 % de los seis estilos, en tres lienzos, también en máscara y muestras de obturador a 24 fps. p90 a 720p: ${coverage.p90} ms.`);

  await option('forma','pro_iris');
  await timeField('in',.37); await timeField('hold',.28); await timeField('out',.46); await timeField('bias',60);
  await exp('fps','24');
  const timing=await page.evaluate(()=>stgProTime(__kit.KIT.stingers.cfg()));
  assert.deepEqual([timing.start.toFixed(3),timing.hold.toFixed(3),(timing.D-timing.end).toFixed(3),timing.cut],
    ['0.370','0.280','0.460',.538]);
  assert.match(await page.$eval('#stingers_cutReadout',el=>el.textContent),/538 ms.*13 a 24 fps/);
  await click('#stingers_showCut');
  await page.waitForFunction(()=>document.getElementById('play').getAttribute('aria-label')==='Reproducir'&&
    document.getElementById('cv').getContext('2d').getImageData(0,0,1,1).data[3]===255);
  assert.match(await page.$eval('#time',el=>el.textContent),/^0\.54 \/ 1\.11 s$/);
  await option('relleno','degradado');
  await option('col1','#143a60'); await option('col2','#913c6b'); await option('proAccent','#f2d18a');
  await option('proPreview','0.5');
  await set('#stingers_lay [data-f="L_aspect"]','9:16');
  const size=()=>page.evaluate(()=>{
    const K=__kit.KIT.stingers, cv=document.getElementById('cv');
    return {preview:[cv.width,cv.height],export:K.dims(K.cfg())};
  });
  assert.deepEqual(await size(),{preview:[360,640],export:[1440,2560]});
  await option('vista','lado');
  const side=await size();
  assert(Math.abs(side.preview[0]/side.preview[1]-1.125)<.004);
  assert.deepEqual(side.export,[1440,2560]);
  await option('vista','clasico');

  const logo=path.join(output,'Marca sintética.png');
  const png=await page.evaluate(async()=>{
    const cv=new OffscreenCanvas(64,64), x=cv.getContext('2d');
    x.fillStyle='#fffaf3'; x.beginPath(); x.arc(32,32,22,0,Math.PI*2); x.fill();
    return Array.from(new Uint8Array(await (await cv.convertToBlob()).arrayBuffer()));
  });
  fs.writeFileSync(logo,Buffer.from(png));
  await option('logo','img');
  const [chooser]=await Promise.all([page.waitForFileChooser(),click('#stingers_form [data-img="img_logo"]')]);
  await chooser.accept([logo]);
  await page.waitForFunction(()=>!!ASSET_IMGS[__kit.KIT.stingers.cfg().img_logo]);
  const logoKey=(await config()).img_logo;
  await page.evaluate(()=>__kit.KIT.stingers.setFields({s_in:'none',s_hit:'pop',s_out:'none',v_hit:.6}));
  await set('#stingers_pname','Iris con marca');
  await click('#stingers_psave');
  await option('forma','pro_waves');
  await click('#stingers_pload');
  await page.waitForFunction(()=>__kit.KIT.stingers.cfg().forma==='pro_iris');
  await click('#stingerLegacy');
  await page.waitForFunction(()=>document.body.dataset.tab==='intros'&&__kit.KIT.intros.state().kind==='stinger');
  await tab('stingers');
  await page.reload();
  await waitTab('stingers');
  await page.waitForFunction(key=>!!ASSET_IMGS[key],{},logoKey);
  const restored=await config();
  assert.deepEqual([restored.forma,restored.img_logo,restored.col1,restored.col2,restored.proAccent,restored.s_hit,restored.aspect],
    ['pro_iris',logoKey,'#143a60','#913c6b','#f2d18a','pop','9:16']);
  assert.equal(await page.evaluate(()=>stgCut(__kit.KIT.stingers.cfg())),.538);
  console.log('2. Reloj y corte exacto en la vista previa, formato independiente, logo, audio, preset y navegación Legacy.');

  const oneDownload=async selector=>{
    const before=fs.readdirSync(output);
    await click(selector);
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Guardado.')||
      (!document.querySelector('#modal').hidden&&document.querySelector('#mTitle').textContent==='No se pudo exportar'),{timeout:90000});
    const failure=await page.$eval('#modal',el=>!el.hidden&&el.querySelector('#mTitle').textContent==='No se pudo exportar'&&el.querySelector('#mMsg').textContent);
    assert(!failure,failure);
    const created=fs.readdirSync(output).filter(name=>!before.includes(name));
    assert.equal(created.length,1);
    return path.join(output,created[0]);
  };
  const decode=(file,frame,extra=[])=>execFileSync('ffmpeg',[
    '-v','error',...extra,'-i',file,'-vf',`select=eq(n\\,${frame})`,
    '-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'
  ]);
  const alpha=(buffer,value)=>buffer.some((v,i)=>i%4===3&&v===value);
  await exp('res','custom'); await exp('cw','216'); await exp('ch','384');
  await exp('profile','fidelity');
  const mov=await oneDownload('#stingers_exp');
  assert.match(path.basename(mov),/_corte538ms_f13_216x384_24fps/);
  assert.match(probe(mov),/codec_name=qtrle.*width=216\|height=384\|pix_fmt=argb/);
  assert.match(probe(mov),/codec_name=pcm_s16le/);
  assert(alpha(decode(mov,0),0));
  for(const n of [12,13,14]){
    const d=decode(mov,n);
    assert.equal(d.length,216*384*4);
    assert(d.every((v,i)=>i%4!==3||v===255),`MOV opaco en fotograma ${n}`);
  }
  const clip=decode(mov,13);
  const light=(256*216+108)*4;
  const row=(190*216+105)*4;
  assert(Math.max(clip[light],clip[row])>170,'el logo se dibuja en el estínger clásico');
  await option('forma','pro_pixel');
  await exp('cw','256'); await exp('ch','256'); await exp('profile','lightweight');
  const matte=await oneDownload('[data-page="stingers"] [data-extra="0"]');
  assert.match(path.basename(matte),/TrackMatte_corte538ms_f13_512x256_24fps/);
  assert.match(probe(matte),/codec_name=vp9.*width=512\|height=256/);
  const mask=decode(matte,13,['-c:v','libvpx-vp9']);
  assert.equal(mask.length,512*256*4);
  let bad=0;
  for(let y=0;y<256;y++) for(let x=256;x<512;x++){
    const i=(y*512+x)*4;
    if(Math.min(mask[i],mask[i+1],mask[i+2])<245||mask[i+3]!==255) bad++;
  }
  assert.equal(bad,0,'máscara Track Matte blanca en todo el lado derecho');
  console.log('3. MOV alfa vertical con sonido y cobertura en tres cuadros del corte. WebM Track Matte cuadrado con máscara completa.');

  await option('forma','pro_burn');
  await exp('cw','384'); await exp('ch','216'); await exp('profile','premiere');
  const before=fs.readdirSync(output);
  await click('[data-page="stingers"] [data-extra="1"]');
  await page.waitForFunction(()=>!document.querySelector('#modal').hidden&&
    /Guardado|No se pudo exportar/.test(document.querySelector('#mTitle').textContent),{timeout:90000});
  const summary=await page.$eval('#mTitle',el=>el.textContent);
  assert.match(summary,/Guardado/);
  await click('#mClose');
  const created=fs.readdirSync(output).filter(name=>!before.includes(name));
  assert.equal(created.length,1);
  const folder=path.join(output,created[0]), files=fs.readdirSync(folder);
  assert.equal(files.length,4);
  assert.match(fs.readFileSync(path.join(folder,'LEEME.txt'),'utf8'),/corte en 538 ms \(fotograma 13\)/);
  const prores=path.join(folder,files.find(name=>name.startsWith('01_')));
  assert.match(probe(prores),/codec_name=prores.*width=384\|height=216\|pix_fmt=yuva444p/);
  const decoded=decode(prores,13);
  assert(decoded.length===384*216*4&&decoded.every((v,i)=>i%4!==3||v===255));
  assert.match(probe(path.join(folder,files.find(name=>name.startsWith('03_')))),/codec_name=h264/);
  const project=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects')).projects['stinger-check']);
  const editable=project.resources.find(r=>r.snapshot.cfg.forma==='pro_burn');
  assert(editable?.files.length>=3);
  await option('forma','circle');
  await tab('projects');
  await click(`[data-edit-resource="${editable.id}"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='stingers'&&__kit.KIT.stingers.cfg().forma==='pro_burn');
  assert.equal((await config()).img_logo,logoKey);
  assert.equal(await page.evaluate(()=>stgCut(__kit.KIT.stingers.cfg())),.538);
  assert.deepEqual(errors,[]);
  console.log('4. Paquete Premiere con ProRes alfa horizontal, máscara MP4, corte decodificado y recuperación editable.');
}finally{
  await browser.disconnect();
}
