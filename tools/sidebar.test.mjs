import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

const [endpoint, phase]=process.argv.slice(2);
assert(endpoint,'Indica la URL CDP de WebView2 con un perfil aislado.');
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
try{
  const page=(await browser.pages()).find(tab=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(tab.url()));
  assert(page,'La aplicación de prueba abrió WebView2.');
  await page.waitForFunction(()=>document.body.dataset.tab);
  const click=selector=>page.$eval(selector,element=>element.click());
  const group=key=>page.$$eval(`[data-group="${key}"] .tab`,buttons=>buttons.map(button=>button.dataset.tab));
  const prefs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chokySidebar')));
  if(phase==='reopen'){
    assert.deepEqual(await page.evaluate(()=>({
      compact:document.querySelector('.app').hasAttribute('data-side-compact'),
      footer:document.querySelector('#sideCommunity').open,
      closed:document.querySelector('[data-group=channel]').open,
      width:document.querySelector('#sideResize').getAttribute('aria-valuenow'),
      mode:document.querySelector('#sidebarMode').value
    })),{compact:true,footer:false,closed:false,width:'248',mode:'custom'});
    assert.deepEqual(await group('workspace'),['projects','quick','library']);
    console.log('4. Ancho, barra compacta, categoría, pie, modo y orden restaurados al reabrir WebView2.');
  }else{
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const original='quick projects library sub qr redes alertas stream ssn rotulos carteles comentarios intros stingers efectos motion meme charts maps timeline escenas finales contador temas packs calendario ajustes'.split(' ');
    assert.deepEqual(await page.$$eval('#side .tab',buttons=>buttons.map(button=>button.dataset.tab)),original);
    for(const [width,height] of [[1280,800],[1920,1080],[1280,480],[860,1180],[550,780]]){
      await page.setViewport({width,height});
      const rects=await page.evaluate(()=>{
        const nav=document.querySelector('#sideList'), version=document.querySelector('#sideVersion');
        const footerBefore=version.getBoundingClientRect();
        nav.scrollTop=nav.scrollHeight;
        const footerAfter=version.getBoundingClientRect();
        const main=document.querySelector('main').getBoundingClientRect();
        return {fixed:footerBefore.y===footerAfter.y,scroll:nav.scrollTop,
          footer:footerAfter.bottom,main:main.right,version:version.textContent};
      });
      assert(rects.fixed&&rects.scroll>0&&rects.footer<=height&&rects.main<=width&&rects.version.includes('BETA'),JSON.stringify({width,height,...rects}));
    }
    await page.setViewport({width:1280,height:800});
    await click('[popovertarget=feedbackMenu]');
    assert(await page.$eval('#feedbackMenu',element=>element.matches(':popover-open')));
    await page.evaluate(()=>document.querySelector('#feedbackMenu').hidePopover());
    await click('#sideCommunity summary');
    assert(await page.$eval('#sideVersion',element=>element.getBoundingClientRect().width>0));
    await click('[data-group=channel] summary');
    assert(await page.$eval('[data-tab=redes]',element=>!element.getClientRects().length));
    console.log('1. Orden original y todos los accesos; pie independiente en cinco tamaños, feedback y categorías.');

    await click('[data-tab=timeline]');
    await page.waitForSelector('#timelineHelp summary',{visible:true});
    assert(!await page.$eval('#timelineHelp',element=>element.open));
    await click('#timelineHelp summary');
    assert(await page.$eval('#timelineHelp',element=>element.open&&element.textContent.includes('ProRes')));
    await click('#timelineHelp summary');
    await click('#replay');
    await page.waitForFunction(()=>Number(document.querySelector('#scrub').value)>.15);
    const preview=await page.evaluate(()=>{
      window.sidebarFixtureCanvas=document.querySelector('#cv');
      return {tab:document.body.dataset.tab,time:Number(document.querySelector('#scrub').value),
        play:document.querySelector('#play').getAttribute('aria-label')};
    });
    assert.equal(preview.play,'Pausar');
    await click('#sideToggle');
    assert.equal(await page.$eval('#side',element=>element.getBoundingClientRect().width),60);
    await click('#sideToggle');
    const handle=await page.$('#sideResize');
    const box=await handle.boundingBox();
    await page.mouse.move(box.x+2,box.y+Math.min(60,box.height/2));
    await page.mouse.down();
    await page.mouse.move(box.x+26,box.y+Math.min(60,box.height/2),{steps:3});
    await page.mouse.up();
    await page.focus('#sideResize');
    await page.keyboard.press('ArrowRight');
    assert.equal((await prefs()).width,248);
    assert(await page.evaluate(previous=>document.body.dataset.tab===previous.tab&&
      document.querySelector('#play').getAttribute('aria-label')===previous.play&&
      document.querySelector('#cv')===sidebarFixtureCanvas&&Number(document.querySelector('#scrub').value)>=previous.time,preview));
    await click('#editTimeline');
    assert(await page.$eval('.timeline-frame',element=>!element.hidden));
    console.log('2. Ayuda opcional, tirador por puntero y teclado, edición y vista previa sin reinicio.');

    await click('[data-tab=ajustes]');
    await page.select('#sidebarMode','custom');
    await page.select('#sidebarTool','projects');
    await click('#sidebarUp');
    assert.deepEqual(await group('workspace'),['projects','quick','library']);
    await page.select('#sidebarMode','original');
    assert.deepEqual(await group('workspace'),original.slice(0,3));
    await page.bringToFront();
    await page.select('#sidebarMode','adaptive');
    await click('[data-tab=projects]');
    await page.evaluate(()=>{
      window.sidebarOriginalClock=performance.now.bind(performance);
      const now=performance.now();
      performance.now=()=>now+90000;
      window.dispatchEvent(new Event('blur'));
      performance.now=sidebarOriginalClock;
    });
    assert((await prefs()).usage.projects<=60005&&(await prefs()).usage.projects>=59000,'El tiempo inactivo se excluye.');
    assert.deepEqual(await group('workspace'),original.slice(0,3),'El orden no cambia al usar herramientas.');
    await click('[data-tab=ajustes]');
    await click('#sidebarRefresh');
    assert.deepEqual(await group('workspace'),['projects','quick','library']);
    await click('#sidebarReset');
    assert.deepEqual(await group('workspace'),original.slice(0,3));
    await page.select('#sidebarMode','custom');
    await click('#sideToggle');
    assert.deepEqual(errors,[]);
    console.log('3. Orden personalizado y adaptativo, límite inactivo, actualización explícita y reset.');
  }
}finally{
  await browser.disconnect();
}
