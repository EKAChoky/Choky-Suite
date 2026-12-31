
import assert from 'node:assert/strict';
import path from 'node:path';
import {openApp} from './kit-helpers.mjs';

const before = process.argv.includes('--before');
const out = path.resolve('test-out/redes-fiesta-'+(before?'antes':'despues'));
const {browser,page} = await openApp(out);
try {
  const samples = await page.evaluate(before => {
    const fixture = document.createElement('div');
    Object.assign(fixture.style,{position:'fixed',inset:0,zIndex:9999,background:'#171322',overflow:'auto',display:'grid',gridTemplateColumns:'repeat(4,1fr)',font:'14px system-ui'});
    document.body.append(fixture);
    const samples=[];
    for(const kind of ['red','redes_seq','redes_barra','redes_rot']){
      for(const tema of ['halloween','muertos']){
        const base=__kit.redes.cfg(kind);
        for(const seconds of [2,5]){
          const c=__kit.kitResolve({...base,kind,tema,hold:seconds,sec:seconds,shadow:false,scale:2.3,bg:'alpha'});
          const own=ELEMENTS[kind];
          const draw=(time,theme,alpha)=>{
            const canvas=document.createElement('canvas'); canvas.width=640; canvas.height=240;
            own.draw(canvas.getContext('2d'),640,240,time,{...c,tema:theme},alpha);
            return canvas;
          };
          const duration=own.dur(c);
          const time=0.9+seconds-0.1;
          const central=draw(time,tema,true);
          const values=(canvas)=>canvas.getContext('2d').getImageData(0,0,640,240).data;
          const difference=(a,b)=>{ let sum=0;for(let i=3;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i]);return sum; };
          const target=values(central);
          const late=difference(target,values(draw(time,'none',true)));
          const exit=kind==='red'||kind==='redes_seq'?difference(values(draw(duration-0.01,tema,true)),values(draw(duration-0.01,'none',true))):null;
          if(kind==='redes_seq'&&!before){
            const pause=own._items(c).tm.D+.15;
            const shared=difference(values(draw(pause,'lago',true)),values(draw(pause,'none',true)));
            if(!shared) throw new Error('El paisaje se mantiene entre tarjetas');
          }
          const previewDiff=difference(target,values(draw(time,tema,false)));
          const cell=document.createElement('div');cell.textContent=kind+' · '+tema+' · '+time.toFixed(1)+' s';
          central.style.width='100%'; cell.append(central);fixture.append(cell);
          samples.push({kind,tema,seconds,duration,late,exit,previewDiff});
        }
      }
    }
    return samples;
  },before);
  await page.screenshot({path:path.join(out,'fotogramas.png'),fullPage:true});
  for(const row of samples.filter(r=>r.kind==='red'||r.kind==='redes_seq')){
    if(before) assert.equal(row.late,0,JSON.stringify(row));
    else {
      assert.ok(row.late>0,JSON.stringify(row));
      assert.ok(row.exit<row.late/10,JSON.stringify(row));
      assert.equal(row.previewDiff,0,JSON.stringify(row));
    }
  }
  console.log(samples.length,'combinaciones verificadas');
} finally { await browser.close(); }
