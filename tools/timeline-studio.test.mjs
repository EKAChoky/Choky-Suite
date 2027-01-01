// Ejecutar contra la copia Windows con WebView2 y perfil aislado.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';
import {probe} from './kit-helpers.mjs';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica la URL CDP de WebView2.');
const output=fs.mkdtempSync(path.resolve('test-out/timeline-studio-'));
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana de prueba');
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.waitForFunction(()=>window.__kit?.KIT.timeline&&window.NL_NATIVE_EXPORT_DOWNLOADS);
  await page.evaluate(directory=>{
    localStorage.setItem('chokyProjects',JSON.stringify({version:1,active:'timeline-check',channels:{},projects:{
      'timeline-check':{id:'timeline-check',name:'Proyecto sintético',directory,resources:[],export:{}}
    }}));
    localStorage.setItem('chokyTab','timeline');
    localStorage.setItem('chokySaveAs','0');
  },output);
  await page.reload();
  await page.waitForFunction(()=>document.body.dataset.tab==='timeline');
  const config=()=>page.evaluate(()=>__kit.KIT.timeline.cfg());
  const click=selector=>page.$eval(selector,el=>el.click());
  const set=(selector,value,kind='input')=>page.$eval(selector,(el,{value,kind})=>{
    if(el.type==='checkbox') el.checked=value;
    else el.value=value;
    el.dispatchEvent(new Event(kind,{bubbles:true}));
  },{value,kind});
  const opt=(key,value)=>set(`#timeline_form [data-f="${key}"]`,value);
  const field=(key,value)=>set(`#timeline_form [data-timeline-event="${key}"]`,value);
  const act=key=>click(`#timeline_form [data-timeline-action="${key}"]`);
  const tab=key=>click(`.tab[data-tab="${key}"]`);
  const choose=index=>set('#timelineEventChoice',String(index),'change');
  const exp=(key,value)=>set(`[data-page="timeline"] [data-x="${key}"]`,value);
  const waitForTab=key=>page.waitForFunction(key=>document.body.dataset.tab===key,{},key);

  assert.equal((await config()).timelineEvents.length,3);
  await act('add');
  await field('date','2000-02-29');
  await field('label','Año de prueba');
  await field('title','Evento editable');
  await field('description','Primer párrafo.\nSegundo párrafo.');
  await field('icon','flag');
  await act('copy');
  await act('up');
  assert.equal((await config()).timelineEvents[1].title,'Evento editable');
  await act('down');
  await act('remove');
  assert.equal((await config()).timelineEvents.length,4);
  await choose(1);
  await click('#editTimeline');
  const frame=await page.waitForSelector('.timeline-frame:not([hidden])');
  await frame.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal((await config()).timelineEvents[1].x,1);
  const frameBox=await frame.boundingBox();
  assert(frameBox?.width>36&&frameBox.height>24);
  await page.mouse.move(frameBox.x+frameBox.width*.35,frameBox.y+frameBox.height*.4);
  await page.mouse.down();
  await page.mouse.move(frameBox.x+frameBox.width*.35+16,frameBox.y+frameBox.height*.4+8,{steps:3});
  await page.mouse.up();
  assert((await config()).timelineEvents[1].x>1);
  const handle=await page.$('.timeline-frame span');
  const bounds=await handle.boundingBox();
  await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width/2+15,bounds.y+bounds.height/2+10,{steps:3});
  await page.mouse.up();
  assert((await config()).timelineEvents[1].size>100);
  await page.screenshot({path:path.join(output,'editor.png')});
  await click('#editTimeline');
  await page.setViewport({width:650,height:820});
  await page.waitForFunction(()=>{
    const preview=document.querySelector('#cv').getBoundingClientRect();
    return preview.width>=180&&preview.right<=innerWidth&&preview.bottom<innerHeight;
  });
  await page.setViewport(null);
  console.log('1. Edición y orden de eventos, etiqueta personalizada, icono, arrastre, tirador y teclado.');

  const geometry=await page.evaluate(()=>{
    const base=__kit.KIT.timeline.cfg();
    const events=['2000','2001','2004'].map((date,i)=>({date,title:'Evento '+i,gap:i===2?3:1}));
    const ratio=spacing=>timelinePrepare({...base,timelineEvents:events,timelineSpacing:spacing}).positions[1];
    const layouts=['horizontal','vertical','alternate'].map(timelineLayout=>{
      const g=timelineGeometry({...base,timelineLayout,timelineEvents:events},600,400);
      const [a,b]=g.entries;
      if(timelineLayout==='vertical') return g.vertical&&a.y<b.y&&a.x===b.x;
      return !g.vertical&&a.x<b.x&&a.y>g.cross&&(b.y<g.cross)===(timelineLayout==='alternate');
    });
    const c={...base,timelineEvents:events,timelineDuration:.5,timelineGap:.1,timelineDelay:.2,timelineHold:.7,
      timelineEnter:'slide',timelineExit:'wipe',timelineExitTime:.3,aDir:'r'};
    const sequential=timelinePrepare(c).timing;
    const together=timelinePrepare({...c,timelineOrder:'together'}).timing;
    const following={...c,timelineCamera:'follow'};
    const scrolling={...c,timelineCamera:'scroll'};
    const from=timelineView(following,600,400,.2), to=timelineView(following,600,400,sequential.ready);
    const canvas=new OffscreenCanvas(600,400), ctx=canvas.getContext('2d');
    const picture=t=>{ elDraw(ctx,600,400,t,{...c,bgMode:'none'},true); return ctx.getImageData(0,0,600,400).data; };
    const early=picture(.35), full=picture(sequential.ready), end=picture(sequential.end);
    const papers=Object.keys(TIMELINE_STYLES).map(timelineStyle=>{
      const cfg={...c,tema:'none',bgMode:'none',timelineStyle};
      const t=timelinePrepare(cfg).timing.ready,{entries}=timelineGeometry(cfg,600,400);
      const card=entries[0];
      elDraw(ctx,600,400,t,cfg,true);
      return [...ctx.getImageData(card.x+card.w*.93,card.y+card.h*.89,1,1).data].join(',');
    });
    return {spacing:['uniform','date','custom'].map(ratio),layouts,valid:timelineDate('2000-02-29')!==null,
      invalid:timelineDate('2001-02-29')===null,sequence:sequential.slots.map(slot=>slot.start.toFixed(1)),
      together:together.slots.map(slot=>slot.start),hold:(sequential.holdEnd-sequential.ready).toFixed(1),
      followed:to.camera>from.camera&&to.progress>from.progress,
      scrolled:timelineView(scrolling,600,400,sequential.ready).camera>0,
      anim:early.some((v,i)=>v!==full[i])&&end.every(v=>v===0),styles:new Set(papers).size};
  });
  assert(Math.abs(geometry.spacing[1]-.25)<.002);
  assert.equal(geometry.spacing[0],.5);
  assert.equal(geometry.spacing[2],.25);
  assert.deepEqual(geometry.layouts,[true,true,true]);
  assert.deepEqual(geometry.sequence,['0.2','0.8','1.4']);
  assert.deepEqual(geometry.together,[.2,.2,.2]);
  assert.deepEqual([geometry.valid,geometry.invalid,geometry.followed,geometry.scrolled,geometry.anim],[true,true,true,true,true]);
  assert.equal(geometry.hold,'0.7');
  assert.equal(geometry.styles,5);
  console.log('2. Distribuciones y espaciados, fechas válidas, cámara, dibujo progresivo, entradas, salida y pausa.');

  const png=path.join(output,'Ilustración sintética.png');
  const pixels=await page.evaluate(()=>{
    const c=new OffscreenCanvas(48,32),ctx=c.getContext('2d');
    ctx.fillStyle='#83b6e4'; ctx.fillRect(0,0,48,32);
    ctx.fillStyle='#3c4d38'; ctx.fillRect(0,19,48,13);
    return c.convertToBlob().then(async b=>Array.from(new Uint8Array(await b.arrayBuffer())));
  });
  fs.writeFileSync(png,Buffer.from(pixels));
  await tab('library');
  await (await page.$('#creativeImport [name="file"]')).uploadFile(png);
  await click('#creativeImport button');
  await page.waitForFunction(()=>document.querySelector('#creativeStatus').textContent.includes('añadido'));
  const item=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyCreativeLibrary')).items[0]);
  const asset=`[data-creative-key="${item.key}"]`;
  await set('#creativeFilters [data-creative-search]','Ilustración sintética');
  await click(`#creativeResults ${asset} [data-creative-action="favorite"]`);
  await click(`#creativeResults ${asset} [data-creative-action="destination"]`);
  const destination=await page.$eval('#creativeDestination [name="target"]',select=>
    Array.from(select.options).find(option=>option.text==='Timeline Studio · Imagen del evento seleccionado').value);
  await set('#creativeDestination [name="target"]',destination);
  await click('#creativeDestination .go');
  await waitForTab('timeline');
  await page.waitForFunction(()=>!document.querySelector('#creativeDestination').open);
  assert.equal((await config()).timelineEvents[1].image,item.asset);
  await act('iconLibrary');
  await set('#creativePickerFilters [data-creative-favorites]',true);
  await click(`#creativePickerResults ${asset} [data-creative-action="use"]`);
  await page.waitForFunction(()=>!document.querySelector('#creativePicker').open);
  assert.equal((await config()).timelineEvents[1].iconAsset,item.asset);
  await tab('library');
  const recipe='[data-creative-key="background:scene:ocarina"]';
  await set('#creativeFilters [data-creative-search]','Ocarina Escenas');
  await click(`#creativeResults ${recipe} [data-creative-action="favorite"]`);
  await set('#creativeEditor','timeline');
  await click(`#creativeResults ${recipe} [data-creative-action="use"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='timeline'&&__kit.KIT.timeline.cfg().backgroundTheme==='ocarina');
  await click('#timeline_temas [data-t="vice"]');
  await opt('timelineStyle','cinema');
  await opt('backgroundOpacity','65');
  await set('#timeline_pname','Cronología de prueba');
  await click('#timeline_psave');
  await opt('bgMode','none');
  await click('#timeline_pload');
  await page.waitForFunction(()=>__kit.KIT.timeline.cfg().bgMode==='scene');
  await page.reload();
  await waitForTab('timeline');
  await page.waitForFunction(key=>!!ASSET_IMGS[key],{},item.asset);
  const restored=await config();
  assert.deepEqual([restored.tema,restored.backgroundTheme,restored.backgroundOpacity,restored.timelineStyle],['vice','ocarina',65,'cinema']);
  assert.equal(restored.timelineEvents[1].image,item.asset);
  await tab('quick');
  assert(await page.evaluate(()=>quickCatalog().some(e=>e.type==='preset'&&e.tab==='timeline'&&e.label==='Cronología de prueba')));
  await tab('timeline');
  console.log('3. Imagen e icono favoritos, fondo animado y tema independientes, preset y recuperación del borrador.');

  const size=()=>page.evaluate(()=>__kit.KIT.timeline.dims(__kit.KIT.timeline.cfg()));
  assert.deepEqual(await size(),[1920,1080]);
  await set('#timeline_lay [data-f="L_aspect"]','9:16');
  assert.deepEqual(await size(),[1080,1920]);
  await set('#timeline_lay [data-f="L_aspect"]','1:1');
  assert.deepEqual(await size(),[1080,1080]);
  await exp('res','custom');
  await exp('cw','384'); await exp('ch','256');
  assert.deepEqual(await size(),[384,256]);
  await page.evaluate(()=>__kit.KIT.timeline.setFields({timelineDuration:.4,timelineOrder:'together',
    timelineDelay:.1,timelineHold:.6,s_timelineEvent:'pop'}));
  const render=async(profile,bg)=>{
    const before=fs.readdirSync(output);
    await exp('profile',profile);
    await opt('bgMode',bg);
    await click('#timeline_exp');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Guardado.')||
      (!document.querySelector('#modal').hidden&&document.querySelector('#mTitle').textContent==='No se pudo exportar'),{timeout:90000});
    const failure=await page.$eval('#modal',el=>!el.hidden&&el.querySelector('#mTitle').textContent==='No se pudo exportar'&&el.querySelector('#mMsg').textContent);
    assert(!failure,failure);
    const created=fs.readdirSync(output).filter(name=>!before.includes(name));
    assert.equal(created.length,1);
    return path.join(output,created[0]);
  };
  const frameData=(file,t)=>execFileSync('ffmpeg',['-v','error','-ss',String(t),'-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1']);
  const mov=await render('fidelity','none');
  assert.match(probe(mov),/codec_name=qtrle.*width=384\|height=256\|pix_fmt=argb/);
  assert.match(probe(mov),/codec_name=pcm_s16le/);
  const image=frameData(mov,.65);
  assert.equal(image[3],0);
  assert(image.some((v,i)=>i%4===3&&v===255));
  const preserved=fs.readFileSync(mov), second=await render('fidelity','none');
  assert.notEqual(second,mov);
  assert(fs.readFileSync(mov).equals(preserved));
  await exp('cw','240'); await exp('ch','384');
  const prores=await render('premiere','scene');
  assert.match(probe(prores),/codec_name=prores.*width=240\|height=384\|pix_fmt=yuva444p/);
  const a=frameData(prores,.2), b=frameData(prores,.8);
  assert(Math.abs(a[3]-166)<3);
  assert(a.subarray(0,240*16*4).some((v,i)=>v!==b[i]));
  await exp('cw','256'); await exp('ch','256');
  const mp4=await render('standard','scene');
  assert.match(probe(mp4),/codec_name=h264.*width=256\|height=256\|pix_fmt=yuv420p/);
  const resource=await page.evaluate(()=>JSON.parse(localStorage.getItem('chokyProjects')).projects['timeline-check'].resources
    .find(item=>item.tool==='timeline'&&item.snapshot.cfg.bgMode==='scene'));
  assert(resource?.files.length);
  await opt('timelineStyle','minimal');
  await tab('projects');
  await click(`[data-edit-resource="${resource.id}"]`);
  await page.waitForFunction(()=>document.body.dataset.tab==='timeline'&&__kit.KIT.timeline.cfg().timelineStyle==='cinema');
  assert.equal((await config()).timelineEvents[1].iconAsset,item.asset);
  assert.deepEqual(errors,[]);
  console.log('4. MOV con alfa y audio, ProRes con fondo animado, MP4, Descargas sin sobrescritura y proyecto editable.');
}finally{
  await browser.disconnect();
}
