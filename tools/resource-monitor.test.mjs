import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

const endpoint=process.argv[2];
if(!endpoint) throw new Error('Indica el puerto CDP de Choky Studio Windows.');
const installed=process.argv.includes('--installed');
const requireGPU=process.env.CHOKY_REQUIRE_GPU_MONITOR==='1';
const browser=await puppeteer.connect({browserURL:endpoint,defaultViewport:null});
let hook;
try{
  const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
  assert(page,'ventana local de Choky');
  if(!installed){
    hook=await page.evaluateOnNewDocument(()=>{
      let client;
      window.monitorProbe={starts:0,writes:0,lines:0,first:0};
      Object.defineProperty(window,'Neutralino',{configurable:true,get:()=>client,set(value){
        client=value;
        const spawn=value.os.spawnProcess, update=value.os.updateSpawnedProcess;
        value.os.spawnProcess=(command,...args)=>{
          if(command.startsWith('powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -Command -')){
            if(++monitorProbe.starts===1){
              monitorProbe.first=performance.now();
              return new Promise(()=>{});
            }
          }
          return spawn(command,...args);
        };
        value.os.updateSpawnedProcess=(id,action,input)=>{
          if(action==='stdIn'&&input==='sample\n') monitorProbe.writes++;
          return update(id,action,input);
        };
      }});
      addEventListener('spawnedProcess',({detail})=>{
        if(detail.action==='stdOut'&&String(detail.data).includes('\n')) monitorProbe.lines++;
      });
    });
    await page.reload();
    await page.waitForFunction(()=>window.monitorProbe?.first&&performance.now()-monitorProbe.first>=1600,{timeout:8000,polling:100});
    assert.match(await page.$eval('#resourceStats',node=>node.textContent),/^CPU — · RAM — · GPU —$/);
    await page.$eval('#resourceStats',button=>button.click());
    await page.waitForFunction(()=>window.monitorProbe.starts===2,{timeout:4000,polling:100});
  }
  await page.waitForFunction(requireGPU=>{
    const text=document.getElementById('resourceStats')?.textContent||'';
    return /CPU \d+(?:\.\d+)? % · RAM [1-9]\d* MiB/.test(text)&&(!requireGPU||/GPU \d+(?:\.\d+)? %/.test(text));
  },{timeout:25000,polling:100},requireGPU);
  const initial=await page.$eval('#resourceStats',node=>node.textContent);
  await page.evaluate(()=>{
    const button=document.getElementById('resourceStats');
    window.globalMonitorCheck={button,updates:0,baseline:window.monitorProbe?.writes};
    new MutationObserver(()=>globalMonitorCheck.updates++).observe(button,{childList:true});
    button.click();
  });
  if(!installed){
    await page.waitForFunction(()=>monitorProbe.writes>globalMonitorCheck.baseline,{timeout:1600,polling:50});
  }
  await page.waitForFunction(()=>globalMonitorCheck.updates>0,{timeout:12000,polling:100});
  await page.evaluate(()=>{
    globalMonitorCheck.updates=0;
    for(const tab of ['quick','meme','sub']){
      document.querySelector(`[data-tab="${tab}"]`).click();
      const button=document.getElementById('resourceStats');
      if(button!==globalMonitorCheck.button||!button.getClientRects().length) throw new Error('El monitor depende de la pestaña '+tab);
    }
  });
  await page.waitForFunction(()=>globalMonitorCheck.updates>0,{timeout:12000,polling:100});
  if(!installed) assert.equal(await page.evaluate(()=>monitorProbe.starts),2,'un solo auxiliar efectivo');
  console.log('Monitor Windows',initial,'· refresco manual y cambio de pestaña verificados');
}finally{
  if(hook){
    const page=(await browser.pages()).find(p=>/^http:\/\/(localhost|127\.0\.0\.1):/.test(p.url()));
    if(page) await page.removeScriptToEvaluateOnNewDocument(hook.identifier);
  }
  await browser.disconnect();
}
