
import assert from 'node:assert/strict';
import path from 'node:path';
import {openApp} from './kit-helpers.mjs';

const out=path.resolve('test-out/ssn-transparencia');
const {page,browser}=await openApp(out,{chokyTab_ssn:{layout:'broadcast',opacity:88,borderColor:'#ff2e88',animation:'rise'}});
try {
  await page.click('[data-tab=ssn]');
  const state=()=>page.evaluate(()=>{
    const shadow=document.getElementById('ssnPreview').shadowRoot;
    const get=(selector,pseudo)=>{
      const el=shadow.querySelector(selector), s=getComputedStyle(el,pseudo);
      return [s.backgroundColor,s.borderBlockEndWidth,s.borderBlockEndColor,s.opacity,s.textShadow];
    };
    return {
      root:get('#chatcontainer'), row:get('#chatcontainer>div'), front:get('#newmessage>.hl-message'),
      badge:get('#chatcontainer .icon'), pseudo:get('#chatcontainer>div','::before'),
      text:get('#chatcontainer .message'), checked:document.getElementById('ssnPreview').classList.contains('ssn-checkerboard'),
      saved:JSON.parse(localStorage.getItem('chokyTab_ssn'))
    };
  });
  assert.equal((await state()).row[1],'4px');
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.ssnCopied=value;}}});
  });
  const set=(key,value)=>page.$eval('[data-ssn='+key+']',(input,value)=>{
    if(input.type==='checkbox') input.checked=value;
    else input.value=value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  await set('checkerboard',true);
  await set('animation','none');
  await set('containerColor','#174136');
  await set('containerBorderColor','#55ffa8');
  await set('bubbleColor','#672a47');
  await set('borderWidth',3);
  await set('containerBorderWidth',4);
  const transparent='rgba(0, 0, 0, 0)';
  for(const [name,bg,border] of [['ambos',true,true],['solo-fondo',true,false],['solo-borde',false,true],['transparente',false,false]]){
    for(const key of ['opacity','containerOpacity']) await set(key,bg?60:0);
    for(const key of ['borderOpacity','containerBorderOpacity']) await set(key,border?80:0);
    const s=await state();
    assert.equal(s.root[0],bg?'rgba(23, 65, 54, 0.6)':transparent);
    assert.equal(s.row[0],bg?'rgba(103, 42, 71, 0.6)':transparent);
    assert.equal(s.root[1],border?'4px':'0px');
    assert.equal(s.row[1],border?'3px':'0px');
    assert.equal(s.badge[3],'1');
    assert.equal(s.text[3],'1');
    assert.equal(s.pseudo[0],transparent);
    assert.ok(s.checked);
    assert.deepEqual(s.front.slice(0,4),s.row.slice(0,4));
    await page.screenshot({path:path.join(out,name+'.png')});
  }
  // Las dos capas pueden tener estados opuestos.
  await set('opacity',70);
  await set('containerBorderOpacity',90);
  assert.equal((await state()).root[0],transparent);
  assert.equal((await state()).row[1],'0px');
  await page.click('#ssnTextOnly');
  await set('textShadow',true);
  await set('textShadowColor','#123456');
  await set('textShadowStrength',80);
  const pure=await state();
  assert.equal(pure.row[0],transparent);
  assert.equal(pure.root[1],'0px');
  assert.match(pure.text[4],/rgba\(18, 52, 86, 0.8\)/);
  await page.click('#ssnCopyCss');
  const exported=await page.evaluate(()=>window.ssnCopied);
  await page.$eval('#ssnBase',el=>el.value='https://example.invalid/dock.html?session=prueba');
  await page.click('#ssnCopyLink');
  const link=new URL(await page.evaluate(()=>window.ssnCopied));
  assert.equal(link.searchParams.get('session'),'prueba');
  assert.equal(decodeURIComponent(atob(link.searchParams.get('cssb64'))),exported);
  assert.doesNotMatch(exported,/checkerboard|conic-gradient/);
  assert.match(exported,/html, body \{ background: transparent/);

  const overlay=await browser.newPage();
  await overlay.setContent(`<style>body{background:black}#output{background:red}
    #output>.highlight-chat{background:linear-gradient(blue,black);border:2px solid red}
    #output>.highlight-chat::before{content:"";background:blue}
    .badge{background:gold}</style><div id="output"><div class="highlight-chat"><span class="hl-name">Luna</span><span class="badge">★</span><div class="hl-content">Hola 👋</div></div></div>`);
  await overlay.addStyleTag({content:exported});
  const layer=await overlay.evaluate(()=>[document.body,...document.querySelectorAll('#output,.highlight-chat,.badge')].map(el=>getComputedStyle(el).backgroundColor));
  assert.deepEqual(layer,[transparent,transparent,transparent,'rgb(255, 215, 0)']);
  assert.equal(await overlay.$eval('.highlight-chat',el=>getComputedStyle(el,'::before').backgroundColor),transparent);
  await overlay.close();
  await page.reload();
  await page.waitForSelector('#ssnPreview');
  await page.waitForFunction(()=>document.getElementById('ssnPreview').shadowRoot?.childElementCount);
  assert.deepEqual(await state(),pure);
  assert.equal(await page.$eval('#ssnLayout',select=>select.options.length),5);
  console.log('Cuatro combinaciones, capas independientes, enlace y CSS, persistencia y cinco estilos: OK');
} finally {
  await browser.close();
}

