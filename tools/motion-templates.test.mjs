import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checker, exportBtn, openApp } from './kit-helpers.mjs';

const out=path.resolve('test-out/motion-templates');
const {browser,page,DL}=await openApp(out);
try{
  const checks=checker();
  page.on('pageerror',error=>checks.errors.push(error.message));
  await page.click('[data-tab=motion]');
  const read=()=>page.evaluate(()=>__kit.KIT.motion.cfg());
  const original=await read();
  const ids=await page.$$eval('#motion_template option',options=>options.map(option=>option.value));
  assert.equal(ids.length,6);
  const layouts=[];
  for(const id of ids){
    await page.click('#motion_templates summary');
    await page.select('#motion_template',id);
    await page.click('#motion_load_template');
    const {motion}=await read();
    assert(motion.nodes.length>=3);
    assert(motion.nodes.every(n=>n.x>=0&&n.y>=0&&n.x+n.w<=100&&n.y+n.h<=100));
    layouts.push(motion.nodes.map(({type,x,y,w,h})=>[type,x,y,w,h]));
  }
  assert.equal(new Set(layouts.map(JSON.stringify)).size,6);
  assert.equal(await page.evaluate(()=>Object.keys(__kit.KIT.motion.presets()).length),6);
  const first=await page.evaluate(()=>Object.values(__kit.KIT.motion.presets())[0].cfg);
  assert.equal(first.bgMode,original.bgMode);
  console.log('1. Seis composiciones distintas y recuperación de la escena previa');

  const selected=(await read()).motion.nodes[0].id;
  await page.select('[data-ms-align]','right');
  const aligned=(await read()).motion.nodes.find(n=>n.id===selected);
  assert.equal(aligned.x+aligned.w,100);
  await page.click('#motion_undo');
  assert.notEqual((await read()).motion.nodes.find(n=>n.id===selected).x,aligned.x);
  const timing=await page.$eval('.ms-clip',button=>button.getAttribute('aria-label'));
  assert.match(timing,/inicio.*duración/);
  assert.match(await page.$eval('.ms-duration-breakdown',row=>row.textContent),/Contenido/);
  console.log('2. Alineación reversible y tiempos accesibles en la línea de pistas');

  await page.click('.ms-menu:has(#motion_exp) summary');
  const [still]=await exportBtn(page,DL,'#motion_png',checks,'Plantilla PNG editable');
  assert(fs.statSync(still).size>10000);
  assert.deepEqual(checks.fails,[]);
  assert.deepEqual(checks.errors,[]);
  console.log('3. Salida PNG mediante el exportador existente');
}finally{ await browser.close(); }
