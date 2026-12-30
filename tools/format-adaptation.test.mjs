import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checker, exportBtn, kitKind, kitSet, openApp } from './kit-helpers.mjs';

const out=path.resolve('test-out/format-adaptation'), checks=checker();
const {browser,page,DL}=await openApp(out);
try{
  page.on('pageerror',error=>checks.errors.push(error.message));
  const write=(selector,value)=>page.$eval(selector,(node,value)=>{
    node.value=value; node.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const copy=async(tab,ratio,label,width,height)=>{
    const panel=`[data-page=${tab}] .format-copy`;
    await page.$eval(panel,details=>{
      const outer=details.parentElement.closest('details');
      if(outer) outer.open=true;
      details.open=true;
    });
    await page.select(`${panel} [data-format-target]`,ratio);
    await write(`${panel} [data-format-name]`,label);
    if(width){ await write(`${panel} [data-format-width]`,width); await write(`${panel} [data-format-height]`,height); }
    await page.click(`${panel} [data-format-save]`);
    assert.match(await page.$eval(`${panel} [data-format-status]`,node=>node.textContent),/Copia guardada/);
  };
  const read=tab=>page.evaluate(tab=>{
    const K=__kit.KIT[tab], cfg=K.cfg();
    return {cfg,exp:K.state().exp,dims:K.dims(cfg),presets:K.presets()};
  },tab);

  await page.click('[data-tab=motion]');
  await page.click('#motion_templates summary');
  await page.select('#motion_template','result');
  await page.click('#motion_load_template');
  await kitSet(page,'motion','data-x','fps','60');
  const base=await read('motion');
  await copy('motion','9:16','Conclusión vertical');
  const saved=await read('motion');
  assert.deepEqual(saved.cfg,base.cfg);
  assert.deepEqual(saved.exp,base.exp);
  const portrait=saved.presets['Conclusión vertical'];
  const [,metric,conclusion]=portrait.cfg.motion.nodes;
  assert(metric.y+metric.h<conclusion.y);
  assert.equal(portrait.exp.fps,'60');
  await page.evaluate(()=>__kit.KIT.motion.loadPreset('Conclusión vertical'));
  assert.deepEqual((await read('motion')).dims,[1080,1920]);
  await kitSet(page,'motion','data-x','fps','24');
  await page.$eval('#motion_psave',button=>button.click());
  assert.equal((await read('motion')).presets['Conclusión vertical'].exp.fps,'24');
  await page.click('.ms-menu:has(#motion_exp) summary');
  await page.screenshot({path:path.join(out,'motion-vertical.png')});
  console.log('1. Reflujo vertical, original conservado y FPS editables de forma independiente');

  await page.click('[data-tab=carteles]');
  await kitKind(page,'carteles','cartel_noticia');
  await copy('carteles','1:1','Marco cuadrado');
  const square=(await read('carteles')).presets['Marco cuadrado'];
  assert.equal(square.cfg.aspect,'1:1');
  await copy('carteles','custom','Marco personalizado',800,1000);
  await page.evaluate(()=>__kit.KIT.carteles.loadPreset('Marco personalizado'));
  assert.deepEqual((await read('carteles')).dims,[800,1000]);
  const [png]=await exportBtn(page,DL,'#carteles_png',checks,'Marco personalizado con alfa');
  const bytes=fs.readFileSync(png);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[800,1000]);
  assert.deepEqual(checks.fails,[]);
  assert.deepEqual(checks.errors,[]);
  console.log('2. Copias cuadrada y personalizada, con salida a la dimensión solicitada');
}finally{ await browser.close(); }
