import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {openApp,kitSet,kitKind,exportBtn} from './kit-helpers.mjs';
const {page,browser,DL}=await openApp(path.resolve('test-out/stream-guide'));
const errors=[];
try{
  page.on('pageerror',e=>errors.push(e.message));
  await page.click('[data-tab=stream]');
  const kinds=await page.evaluate(()=>__kit.stream.o.kinds);
  assert.equal(kinds.length,22);
  for(const k of kinds){
    await kitKind(page,'stream',k);
    const guide=await page.$eval('.stream-guide',e=>{e.open=true;return e.textContent});
    assert.ok(guide.includes('Archivo local')&&!guide.includes('undefined'),k);
    if(['shoutout','retos','subathon'].includes(k)) assert.ok(guide.includes('Copiar C#'),k);
  }
  async function html(kind,fields){
    await kitKind(page,'stream',kind);
    for(const [name,value] of Object.entries(fields)) await kitSet(page,'stream','data-f',name,value);
    const [file]=await exportBtn(page,DL,'#stream_obs',{check:assert.ok},kind);
    const p=await browser.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    const source=fs.readFileSync(file,'utf8').replace('<script>const ROWS=', '<script>window.StreamerbotClient=class{constructor(o){window.receive=o.onData} connect(){}};const ROWS=');
    await p.setContent(source); await page.bringToFront();
    return p;
  }
  const cmd=await html('comandos',{chatCommand:true,command:'!ayuda'});
  assert.equal(await cmd.evaluate(()=>{receive({event:{source:'Twitch',type:'ChatMessage'},data:{userName:'Demo',message:'!ayuda'}});return window.__ultimo?.kind}),'comandos');
  const so=await html('shoutout',{randomTheme:true});
  assert.ok(await so.evaluate(()=>{receive({choky:'shoutout',user:'Test'});return window.__ultimo?.user==='Test'&&THEMES[window.__ultimo.tema]?.grad?.length>0}));
  for(const [k,m] of [['eventos','timed'],['top','always']]){
    const p=await html(k,{displayMode:m});
    assert.equal(await p.evaluate(()=>OBS.persist),m==='always');
  }
  assert.deepEqual(errors,[]);
  console.log('22 guías y 4 HTML OK');
}finally{await browser.close();}
