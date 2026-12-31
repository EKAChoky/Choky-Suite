import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openApp, kitKind } from './kit-helpers.mjs';

const out=path.resolve('test-out/creative-library');
const {browser,page}=await openApp(out);
try{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const go=tab=>page.click(`[data-tab="${tab}"]`);
  const find=async (selector,text)=>page.$eval(selector,(field,value)=>{
    field.value=value; field.dispatchEvent(new Event('input',{bubbles:true}));
  },text);
  const action=(selector,label,action)=>page.$eval(selector,(host,name,action)=>{
    const row=[...host.querySelectorAll('.creative-row')].find(row=>row.querySelector('strong').textContent===name);
    const button=row?.querySelector(`[data-creative-action="${action}"]`);
    if(!button) throw new Error(`Falta ${name}: ${action}`);
    button.click();
  },label,action);
  await go('library');
  assert.equal(await page.$$eval('#creativeFilters [data-creative-kind] option',options=>options.length),12);
  assert.equal(await page.$$eval('#creativeResults .creative-row',rows=>rows.length),18);
  await page.click('#creativeResults [data-creative-action=more]');
  assert.equal(await page.$$eval('#creativeResults .creative-row',rows=>rows.length),36);
  await page.select('#creativeFilters [data-creative-kind]','theme');
  await find('#creativeFilters [data-creative-search]','amarillo');
  await action('#creativeResults','Amarillo','favorite');
  await page.reload();
  await page.waitForSelector('#creativeFilters [data-creative-favorites]');
  await page.click('#creativeFilters [data-creative-favorites]');
  assert.equal(await page.$$eval('#creativeResults .creative-row',rows=>rows.length),1);
  await action('#creativeResults','Amarillo','use');
  assert.equal(await page.evaluate(()=>__kit.KIT.carteles.cfg().tema),'amarillo');
  console.log('1. Catálogo paginado, favoritos persistentes y tema aplicado');

  const png=path.join(out,'marca local.png');
  fs.writeFileSync(png,Buffer.from(await page.evaluate(()=>{
    const canvas=document.createElement('canvas'); canvas.width=64; canvas.height=32;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#ba843a'; ctx.fillRect(0,0,64,32);
    return canvas.toDataURL().split(',')[1];
  }),'base64'));
  await go('library');
  await page.select('#creativeImport [name=kind]','logo');
  const file=await page.$('#creativeImport [name=file]');
  await file.uploadFile(png);
  await page.click('#creativeImport button');
  await page.waitForFunction(()=>document.getElementById('creativeStatus').textContent.includes('añadido'));
  assert.equal(await page.$$eval('#creativeResults img[loading=lazy]',images=>images.length),1);
  await file.uploadFile(png);
  await page.click('#creativeImport button');
  await page.waitForFunction(()=>document.getElementById('creativeStatus').textContent.includes('ya está'));
  const [asset]=await page.evaluate(()=>JSON.parse(localStorage.chokyCreativeLibrary).items.map(item=>item.asset));
  assert(asset);

  await go('carteles');
  await kitKind(page,'carteles','cartel_noticia');
  await page.click('[data-page=carteles] [data-library-image=img_foto]');
  await action('#creativePickerResults','marca local','use');
  await page.waitForFunction(()=>!document.getElementById('creativePicker').open);
  assert.equal(await page.evaluate(()=>__kit.KIT.carteles.cfg().img_foto),asset);
  await page.click('[data-page=carteles] [data-noimg=img_foto]');
  await go('motion');
  await page.click('[data-ms-layer=cover]');
  await page.click('[data-ms-action=library-image]');
  await action('#creativePickerResults','marca local','use');
  await page.waitForFunction(()=>!document.getElementById('creativePicker').open);
  assert.equal(await page.evaluate(()=>__kit.KIT.motion.cfg().img_motion_cover),asset);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.chokyCreativeLibrary).items.length),1);
  assert.deepEqual(errors,[]);
  console.log('2. Importación local, deduplicación, protección de referencias y uso en dos editores');
  await go('library');
  for(const [width,height] of [[860,1180],[1440,900]]){
    await page.setViewport({width,height});
    assert(await page.$eval('[data-page=library]',node=>node.scrollWidth<=node.clientWidth+2));
    await page.screenshot({path:path.join(out,`library-${width}.png`)});
  }
  await action('#creativeResults','marca local','destination');
  await page.$eval('#creativeDestination select',n=>{
    n.selectedIndex=[...n.options].findIndex(o=>o.textContent.includes('Carteles')&&o.textContent.includes('Noticia'));
    if(n.selectedIndex<0) throw new Error('Falta destino Carteles');
  });
  await page.click('#creativeDestination .go');
  await page.waitForSelector('#creativeDestination:not([open])');
  assert.equal(await page.evaluate(()=>__kit.KIT.carteles.cfg().img_foto),asset);
  await go('library');
  await action('#creativeResults','marca local','manage');
  await page.waitForSelector('#creativeManage[open]');
  assert.match(await page.$eval('#creativeUses',n=>n.textContent),/Motion/);
  await page.$eval('#creativeManage [name=label]',n=>n.value='Icono nuevo');
  await page.select('#creativeManage [name=kind]','icon');
  const other=path.join(out,'otro.png');
  fs.writeFileSync(other,Buffer.from(await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]),'base64'));
  await (await page.$('#creativeManage [name=file]')).uploadFile(other);
  await page.click('#creativeManage .primary');
  await page.waitForSelector('#creativeManage:not([open])');
  const changed=await page.evaluate(()=>JSON.parse(localStorage.chokyCreativeLibrary).items[0]);
  assert.equal(changed.kind,'icon');
  assert.notEqual(changed.asset,asset);
  await action('#creativeResults','Icono nuevo','manage');
  await page.click('#creativeManage [data-remove]');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.chokyCreativeLibrary).items.length),0);
  assert.equal(await page.evaluate(()=>__kit.KIT.motion.cfg().img_motion_cover),asset);
  assert(await page.evaluate(k=>!!localStorage.getItem('subBtnAsset_'+k),asset));
  assert.deepEqual(errors,[]);
  console.log('3. Usos, cambio de categoría y nombre, reemplazo y retirada seguros');
}finally{ await browser.close(); }
