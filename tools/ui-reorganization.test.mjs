
import assert from 'node:assert/strict';
import path from 'node:path';
import { checker, exportBtn, kitKind, openApp } from './kit-helpers.mjs';

const C = checker();
const { browser, page, DL } = await openApp(path.resolve('test-out/ui-reorganization'), {
  chokyTab: 'stream',
  chokyTab_stream: { kind: 'pared', cfgs: {} }
});
try {
  page.on('pageerror', error => C.errors.push(error.message));
  const current = () => page.$eval('body', body => body.dataset.tab);
  const visit = id => page.click(`[data-tab="${id}"]`);
  assert.equal(await current(), 'stream');
  assert.equal(await page.$eval('#stream_category', select => select.value), '0');
  const { registered, categories } = await page.evaluate(() => {
    const options = window.__kit.KIT.stream.o;
    return { registered: [...options.kinds].sort(), categories: options.groups.flatMap(([, tools]) => tools).sort() };
  });
  assert.deepEqual(categories, registered);
  await kitKind(page, 'stream', 'chatbox');
  assert.equal(await page.$eval('#stream_kinds [aria-pressed=true]', button => button.dataset.kind), 'chatbox');

  await visit('ssn');
  assert.equal(await current(), 'ssn');
  assert.equal(await page.$eval('#ssnEditor', element => element.closest('.page').dataset.page), 'ssn');
  for (const layout of ['minimal','cards','arcade','broadcast','classic']) {
    await page.select('#ssnLayout', layout);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('chokyTab_ssn')).layout), layout);
  }
  await page.select('#ssnTheme', 'ocarina');
  await page.click('#ssnApplyTheme');
  assert.ok(await page.$eval('#ssnPreview', element => element.shadowRoot?.childElementCount > 0));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('chokyTab_ssn')).nameColor.toLowerCase() === document.querySelector('[data-ssn=nameColor]').value.toLowerCase()), true);

  await visit('stingers');
  await page.click('[data-page=stingers] button:has(+ #stingers_form)');
  assert.equal(await current(), 'intros');
  assert.equal(await page.$eval('#intros_kinds [aria-pressed=true]', button => button.dataset.kind), 'stinger');

  await visit('carteles');
  assert.equal(await page.$eval('#shared', node => node.open), false);
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('[data-page=carteles]').compareDocumentPosition(document.querySelector('#shared')) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
  await page.click('#editorLists');
  assert.equal(await page.$eval('#shared', node => node.open), true);
  await page.click('#lAddCur');
  assert.match(await page.$eval('#lrows input[data-a=name]', input => input.value), /Carteles/);
  await kitKind(page,'carteles','cartel_noticia');
  await page.evaluate(()=>document.getElementById('setArea').scrollTop=0);
  await page.click('button[title^="Pausa la vista previa"]');
  assert.ok(await page.$eval('#scrub',slider=>Math.abs(+slider.value-(+slider.max)/2)<0.02));
  const box=await page.$('.poster-frame-edit');
  const rect=await box.boundingBox();
  assert.ok(rect?.width>0);
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down();
  await page.mouse.move(rect.x+rect.width/2+36,rect.y+rect.height/2+18,{steps:4});
  await page.mouse.up();
  assert.ok(await page.evaluate(()=>__kit.carteles.cfg().offX>0));
  const handle=await page.$('.poster-frame-edit span');
  const grip=await handle.boundingBox();
  const previous=await page.evaluate(()=>__kit.carteles.cfg().marcoW);
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
  await page.mouse.down();
  await page.mouse.move(grip.x+grip.width/2-32,grip.y+grip.height/2-22,{steps:4});
  await page.mouse.up();
  assert.ok(await page.evaluate(before=>__kit.carteles.cfg().marcoW<before,previous));
  const resized=await page.evaluate(()=>__kit.carteles.cfg().marcoW);
  await page.click('[data-frame=undo]');
  assert.equal(await page.evaluate(()=>__kit.carteles.cfg().marcoW),previous);
  await page.click('[data-frame=redo]');
  assert.equal(await page.evaluate(()=>__kit.carteles.cfg().marcoW),resized);
  await page.click('[data-frame=center]');
  assert.equal(await page.evaluate(()=>__kit.carteles.cfg().offX),0);
  await box.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>__kit.carteles.cfg().offX),1);
  const centered=await box.boundingBox();
  await page.mouse.click(centered.x+centered.width/2,centered.y+centered.height/2,{count:2});
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.f),'fuenteTxt');
  await page.click('[data-frame=reset]');
  assert.equal(await page.evaluate(()=>__kit.carteles.cfg().marcoW),62);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.chokyTab_carteles).cfgs.cartel_noticia.marcoW),62);
  await page.screenshot({path:path.resolve('test-out/ui-reorganization/marco.png')});
  await page.setViewport({width:2700,height:1900});
  await page.waitForFunction(()=>document.getElementById('cv').width>1280,{timeout:5000});
  assert.ok(await page.$eval('#cv',canvas=>canvas.width<=1600&&canvas.height<=900));
  await page.setViewport({width:1300,height:1000});
  await page.waitForFunction(()=>document.getElementById('cv').width===1280,{timeout:5000});
  await visit('qr');
  assert.equal(await page.$eval('.poster-frame-edit', node => node.hidden), true);
  assert.equal(await page.$eval('#shared', node => node.open), false);
  await page.click('#editorExport');
  assert.equal(await page.$eval('#qr_exportPanel', panel => panel.open && panel.contains(document.activeElement)), true);
  await page.click('[data-page=qr] .calendar-help');
  assert.equal(await current(), 'calendario');
  assert.equal(await page.$eval('#fsCal', fieldset => fieldset.closest('.page').dataset.page), 'calendario');
  await page.click('#cSimBtn');
  assert.match(await page.$eval('#cStatus', element => element.textContent), /→/);

  await visit('qr');
  await exportBtn(page, DL, '[data-page=qr] [data-extra="1"]', C, 'QR PNG transparente');
  await exportBtn(page, DL, '[data-page=qr] [data-extra="2"]', C, 'QR SVG');
  await visit('redes');
  for (const variant of ['red','redes_seq','redes_barra','redes_rot']) {
    await kitKind(page, 'redes', variant);
    assert.equal(await page.evaluate(() => window.__kit.KIT.redes.state().kind), variant);
  }
  assert.equal(await page.$$eval('#resourceStats', monitors => monitors.length), 1);
  process.exitCode = C.done('Navegación, calendario, SSN, Redes y exportación QR');
} finally {
  await browser.close();
}

