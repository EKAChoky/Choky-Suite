import path from 'node:path';
import {openApp,kitSet,checker,exportBtn,probe} from './kit-helpers.mjs';
import assert from 'node:assert/strict';
const {page,browser,DL}=await openApp(path.resolve('test-out/legacy-nav'),{
  chokyPresets_intros:{Anterior:{kind:'stinger',cfg:{dur:1.2,dir:'r',tema:'vice'}}}
});
try{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.click('[data-tab=stingers]');
  const pro=await page.evaluate(()=>__kit.stingers.cfg());
  await page.click('#stingerLegacy');
  await page.evaluate(()=>__kit.intros.loadPreset('Anterior'));
  assert.equal(await page.evaluate(()=>__kit.intros.cfg().dir),'r');
  assert.equal(await page.$eval('#side [aria-current=page]',n=>n.dataset.tab),'stingers');
  await kitSet(page,'intros','data-x','res','1280');
  await kitSet(page,'intros','data-x','fps','30');
  const [mov]=await exportBtn(page,DL,'#intros_exp',checker(),'Legacy');
  assert.match(mov,/_cut18_/);
  assert.match(probe(mov),/qtrle.*argb/);
  await page.click('[data-tab=stingers]');
  assert.deepEqual(await page.evaluate(()=>__kit.stingers.cfg()),pro);
  await page.click('[data-tab=intros]');
  assert.equal(await page.evaluate(()=>__kit.intros.cfg().kind),'intro');
  for(const tab of ['temas','packs'])await page.click('[data-tab='+tab+']');
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
