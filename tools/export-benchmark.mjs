// node build.mjs && node tools/run.mjs tools/export-benchmark.mjs [before|after]
// Para la base, APP_HTML debe apuntar al HTML compilado de la revisión anterior.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { openApp, sleep, probe } from './kit-helpers.mjs';
import { ffx } from './proc.mjs';

const label = process.argv[2] || 'after';
const cases = ['cartel_consejo','cartel_noticia','motionScene'];
const only = process.argv[3];
assert(/^(before|after)$/.test(label) && (!only || cases.includes(only)));
const out = path.resolve('test-out/export-' + label + (only ? '-' + only : ''));
const { browser, page, DL } = await openApp(out);
const processInfo = await browser.target().createCDPSession();
const peak = { rss: 0 };
let sampling = true;
const monitor = (async () => {
  while (sampling && process.platform === 'win32') {
    const { processInfo: processes } = await processInfo.send('SystemInfo.getProcessInfo');
    const ids = processes.map(p => p.id).join(',');
    const command = `(Get-Process -Id ${ids} -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum`;
    const { stdout } = await promisify(execFile)('powershell.exe', ['-NoProfile','-Command',command], { windowsHide:true });
    peak.rss = Math.max(peak.rss, Number(stdout.trim()) || 0);
    await sleep(250);
  }
})().catch(error => console.warn('Muestreo de Chromium:', error.message));

async function convert(fmt, source, target) {
  const args = await page.evaluate((fmt, source, target) => __q.ffArgs(fmt, source, target), fmt, source, target);
  args[args.indexOf('error')] = 'info';
  const start = performance.now();
  const log = await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-benchmark', ...args], { windowsHide:true });
    let stderr = '';
    ff.stderr.on('data', chunk => stderr += chunk);
    ff.on('error', reject);
    ff.on('close', code => code === 0 ? resolve(stderr) : reject(new Error(stderr)));
  });
  return { seconds:(performance.now()-start)/1000, rss: +(log.match(/maxrss=(\d+)KiB/)?.[1]||0)*1024 };
}

const results = [];
try {
  for (const kind of only ? [only] : cases) {
    let source;
    for (const format of ['mov','mp4','prores','webm']) {
      const name = kind + '-' + format + (format==='prores' ? '.mov' : '.' + format);
      const target = path.join(DL,name);
      peak.rss = 0;
      let timing;
      if (format==='mov'||format==='mp4') {
        const start = performance.now();
        await page.evaluate(async (kind, format, name) => {
          const kit=__kit.KIT[kind==='motionScene'?'motion':'carteles'];
          const c = __kitResolve({...kit.cfg(kind),kind,tema:'none',font:'Inter',
            texto:'Rutas de montaña: cinco miradores, un bosque y el paseo junto al río',
            dur:2.5, bg:format==='mp4'?'#141a24':'alpha',aIn:'slide',aOut:'fade'});
          for (const [channel] of ELEMENTS[kind].sounds||[]) c['s_'+channel]='none';
          if (kind==='cartel_noticia') {
            const image = new OffscreenCanvas(1024,576), ctx=image.getContext('2d');
            const gradient=ctx.createLinearGradient(0,0,1024,576);
            gradient.addColorStop(0,'#325380'); gradient.addColorStop(1,'#ecd088');
            ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,576);
            for(let i=0;i<576;i+=2){
              ctx.fillStyle=i%4?'#632f7250':'#20597660';
              ctx.fillRect(0,i,1024,1);
            }
            ASSET_IMGS.benchmark=image;
            Object.assign(c,{img_foto:'benchmark',imgVideo:true,fuenteTxt:'Ruta de montaña · día 2'});
          }
          if(kind==='motionScene'){
            c.bgMode='none';
            c.motion=motionDefault();
            Object.assign(c.motion.nodes[0],{entrance:'fade',entryDuration:.6});
            Object.assign(c.motion.nodes[2],{countEnabled:true,countDuration:1.4});
          }
          await document.fonts.load('700 42px Inter');
          const video=await __q.renderVideo(name,[{job:{cfg:c,ub:{}},t0:0,D:2}],2,format,()=>{},
            {dims:[3840,2160],fps:30});
          const link=document.createElement('a');
          link.href=URL.createObjectURL(video); link.download=name; link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),10000);
        }, kind, format, name);
        for(let i=0; !fs.existsSync(target) && i<300; i++) await sleep(100);
        timing = { seconds:(performance.now()-start)/1000, rss:peak.rss };
        if(format==='mov') source=target;
      } else {
        timing = await convert(format,source,target);
      }
      const info = probe(target);
      assert.match(info,/width=3840\|height=2160/);
      assert.match(info,/duration=2\.0/);
      const data = {kind,format,bytes:fs.statSync(target).size,...timing,info};
      results.push(data);
      console.log(JSON.stringify(data));
      const decoder = format==='webm'?['-c:v','libvpx-vp9']:[];
      ffx(['-v','error',...decoder,'-ss','1.3','-i',target,'-frames:v','1','-vf','format=rgba','-threads','1',path.join(out,name+'.png')]);
    }
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
} finally {
  sampling = false;
  await monitor;
  await browser.close();
}
