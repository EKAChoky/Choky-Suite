// QuickTime Animation (RLE 32 bits, ARGB con alfa)
function rleFrame(px,W,H,out,previous,starts,ends){
  for(let k=0;k<px.length;k++) if(px[k]<0x01000000) px[k]=0;
  let first=0, last=H, o=6;
  if(previous){
    first=H; last=0;
    for(let y=0;y<H;y++){
      const row=y*W, limit=row+W;
      let start=row, end=limit;
      while(start<limit&&px[start]===previous[start]) start++;
      while(end>start&&px[end-1]===previous[end-1]) end--;
      starts[y]=start; ends[y]=end;
      if(start<end){ first=Math.min(first,y); last=y+1; }
    }
  }
  out[4]=0; out[5]=0;
  if(first<last&&(first>0||last<H)){
    const rows=last-first;
    out.set([0,8,first>>>8,first&255,0,0,rows>>>8,rows&255,0,0],4);
    o=14;
  }
  const put=p=>{ out[o]=p>>>24; out[o+1]=p&255; out[o+2]=(p>>>8)&255; out[o+3]=(p>>>16)&255; o+=4; };
  for(let y=first;y<last;y++){
    const row=y*W;
    let i=previous?starts[y]:row;
    const end=previous?ends[y]:row+W;
    let skip=i<end?i-row:0;
    out[o++]=1+Math.min(skip,254);
    for(skip-=254;skip>0;skip-=254){ out[o++]=0; out[o++]=1+Math.min(skip,254); }
    while(i<end){ const p=px[i]; let r=1; while(i+r<end && r<128 && px[i+r]===p) r++;
      if(r>=2){ out[o++]=256-r; put(p); i+=r; }
      else { const st=i; let n=0; while(i<end && n<127 && !(i+1<end && px[i]===px[i+1])){ i++; n++; } out[o++]=n; for(let k=st;k<st+n;k++) put(px[k]); } }
    out[o++]=0xFF; }
  if(previous) out[o++]=0;
  out[0]=o>>>24; out[1]=(o>>>16)&255; out[2]=(o>>>8)&255; out[3]=o&255;
  return out.slice(0,o);
}
// sizes = tamaño de cada fotograma; parts = Blobs con los fotogramas seguidos (no hace falta tenerlos todos en memoria)
function movMetadata(W,H,fps,sizes,offs,sync,pcm,aOff){
  const u8=v=>[v&255], u16=v=>[(v>>>8)&255,v&255], u32=v=>[(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255], u64=v=>[...u32(Math.floor(v/4294967296)),...u32(v>>>0)];
  const str=t=>[...t].map(ch=>ch.charCodeAt(0)), z=n=>new Array(n).fill(0);
  const box=(t,...p)=>{ const b=p.flat(Infinity); return [...u32(b.length+8),...str(t),...b]; };
  const M=[0x10000,0,0,0,0x10000,0,0,0,0x40000000].map(u32);
  const N=sizes.length, durMs=Math.round(N/fps*1000), nA=pcm?pcm.length/4:0;
  const hdlr=(ct,st,nm)=>box('hdlr',u32(0),str(ct),str(st),u32(0),u32(0),u32(0),u8(nm.length),str(nm));
  const dinf=box('dinf',box('dref',u32(0),u32(1),box('alis',u32(1))));
  const tkhd=(id,audio)=>box('tkhd',u32(15),u32(0),u32(0),u32(id),u32(0),u32(durMs),z(8),u16(0),u16(0),u16(audio?0x100:0),u16(0),M,u32(audio?0:W*65536),u32(audio?0:H*65536));
  const mdhd=(ts,d)=>box('mdhd',u32(0),u32(0),u32(0),u32(ts),u32(d),u16(0),u16(0));
  const vEntry=box('rle ',z(6),u16(1),u16(0),u16(0),str('appl'),u32(0),u32(512),u16(W),u16(H),u32(0x480000),u32(0x480000),u32(0),u16(1),[9,...str('Animation'),...z(22)],u16(32),u16(0xFFFF));
  const vTrak=box('trak',tkhd(1,false),box('mdia',mdhd(fps,N),hdlr('mhlr','vide','VideoHandler'),
    box('minf',box('vmhd',u32(1),u16(0x40),u16(0x8000),u16(0x8000),u16(0x8000)),hdlr('dhlr','alis','DataHandler'),dinf,
      box('stbl',box('stsd',u32(0),u32(1),vEntry),box('stts',u32(0),u32(1),u32(N),u32(1)),box('stsc',u32(0),u32(1),u32(1),u32(1),u32(1)),
        box('stsz',u32(0),u32(0),u32(N),sizes.map(u32)),box('co64',u32(0),u32(N),offs.map(u64)),
        box('stss',u32(0),u32(sync.length),sync.map(u32))))));
  const tracks=[vTrak];
  if(pcm){ const aEntry=box('sowt',z(6),u16(1),u16(0),u16(0),u32(0),u16(2),u16(16),u16(0),u16(0),u32(SR*65536));
    tracks.push(box('trak',tkhd(2,true),box('mdia',mdhd(SR,nA),hdlr('mhlr','soun','SoundHandler'),
      box('minf',box('smhd',u32(0),u16(0),u16(0)),hdlr('dhlr','alis','DataHandler'),dinf,
        box('stbl',box('stsd',u32(0),u32(1),aEntry),box('stts',u32(0),u32(1),u32(nA),u32(1)),box('stsc',u32(0),u32(1),u32(1),u32(nA),u32(1)),
          box('stsz',u32(0),u32(1),u32(nA)),box('co64',u32(0),u32(1),u64(aOff))))))); }
  const moov=box('moov',box('mvhd',u32(0),u32(0),u32(0),u32(1000),u32(durMs),u32(0x10000),u16(0x100),z(10),M,z(24),u32(tracks.length+1)),tracks);
  return new Uint8Array(moov);
}
const MOV_FTYP=new Uint8Array([0,0,0,20,102,116,121,112,113,116,32,32,0x20,0x05,0x03,0,113,116,32,32]);
function movData(size, parts){
  const header=new Uint8Array([0,0,0,0,109,100,97,116]);
  new DataView(header.buffer).setUint32(0,size+header.length);
  return new Blob([header,...parts]);
}
function dims(){ return canvasDims(cfg.res, cfg.aspect, cfg.cw, cfg.ch); }
const slug=()=>(cfg.name||'boton').replace(/[^a-z0-9]+/gi,'_')+'_'+cfg.plat;
let cancel=false;
async function run(name,job,opt={}){
  if(busy) return;
  saved=null; saveTo=null; batchDir=null; fellBack=null; busy=true; cancel=false;
  $('export').disabled=$('exportQuick').disabled=$('still').disabled=$('lExport').disabled=true;
  modal('work',''); status('Preparando…'); prog(0);
  try{
    projectExportStart(name,opt);
    let ok;
    try{
      const pr=opt.folder?pickFolder(name):pick(name,opt.quick);
      ok=(NEU&&saveAsOn()&&!opt.quick)?await pr:await Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej(new Error('el programa no respondió al preparar la carpeta')),10000))]);
    }catch(e){ throw new Error('No se pudo preparar la carpeta de guardado. '+errTxt(e)); }
    if(!ok){ modal('off'); return; }
    if(!cancel){ await ensureFont(); await job(name); }
    const projectNotice=projectExportFinish();
    if(projectNotice) fellBack=[fellBack,projectNotice].filter(Boolean).join(' ');
    if(cancel){ modal('cancel', saved&&saved.count?`Se paró. Ya se habían guardado ${saved.count} archivos.`:'No se guardó nada.'); }
    else if(saved){
      if(saved.download){
        status([fellBack,'Guardado.'].filter(Boolean).join(' '));
        modal('off');
      }else{
        modal('done',saved.dir?`${saved.count} archivos (${mb(saved.size)} en total)`+(saved.path?' guardados en la carpeta:':''):(KIND[extOf(name)]||'Archivo')+' de '+mb(saved.size)+(saved.path?' guardado en:':''));
        if(fellBack) $('mMsg').textContent=fellBack+' '+$('mMsg').textContent;
      }
    }
    else modal('off');
  } catch(e){ const notice=projectExportFinish(); modal('err', [errTxt(e),notice].filter(Boolean).join(' ')); }
  finally{ projectExport=null; busy=false; $('export').disabled=$('exportQuick').disabled=$('still').disabled=$('lExport').disabled=false; prog(null); }
}

// Renderiza uno o varios botones seguidos (segs) en MOV / ZIP / MP4.
// segs = [{job:{cfg,ub}, t0, D}]; los huecos entre botones quedan transparentes (o del color de croma en MP4).
async function renderVideo(name, segs, total, fmt, onProg, o){
  if(fmt==='mov'&&NEU&&o?.streamMOV&&!o.writeMOV){
    const tempDir=await ffTempDir(), path=join(tempDir,'output.mov');
    let append=false, result;
    try{
      const done=await renderVideo(name,segs,total,fmt,onProg,{...o,writeMOV:async blob=>{
        await writeTo(path,blob,false,append);
        append=true;
      }});
      if(done&&!cancel) result={__file:path,tempDir,size:(await Neutralino.filesystem.getStats(path)).size};
      return result;
    }finally{ if(!result) await ffRemoveTemp(tempDir); }
  }
  if(fmt==='prores'||fmt==='webm'){
    return ffConvert(writeMOV=>renderVideo(name,segs,total,'mov',onProg,{...o,writeMOV}),fmt);
  }
  const [W,H]=(o&&o.dims)||dims(), fps=(o&&o.fps)||+cfg.fps, N=Math.max(1,Math.round(total*fps));
  const oc=new OffscreenCanvas(W,H), BF=o&&o.before;   // before(t): para preparar cada fotograma (p. ej. buscar el fotograma de un video de fondo)
  const segAt=t=>segs.find(s=>t>=s.t0-1e-9 && t<s.t0+s.D+1e-9);
  // v4.4: nitidez (sobremuestreo 1×/2×) y desenfoque de movimiento (muestras dentro del obturador), para todos los formatos
  const SS=(o&&o.ss!==undefined?+o.ss:+QUAL.ss)>1?2:1, MBn=QUAL.mblur&&+QUAL.shutter>0&&!(o&&o.noBlur)?clamp(Math.round(+QUAL.samples||8),2,16):0;
  const ssBuffer=SS>1?new OffscreenCanvas(W*SS,H*SS):null;
  const drawT=(c2,t,alpha)=>{ const s=segAt(t), c=s?s.job.cfg:null;
    if(!s){ c2.setTransform(1,0,0,1,0,0); c2.clearRect(0,0,W,H); if(!alpha){ const b=segs[0].job.cfg; c2.fillStyle=b.bg==='custom'?b.bgc:b.bg; c2.fillRect(0,0,W,H); } return; }
    c2.imageSmoothingEnabled=true; c2.imageSmoothingQuality='high'; ssDraw(c2,W,H,t-s.t0,c,alpha,SS,ssBuffer); };
  const MB=MBn?mbMaker(W,H):null, mbC=MBn?new OffscreenCanvas(W,H):null;
  window.__lastRV={fmt,fps,SS,MBn,mb:MB&&MB.kind,shutter:+QUAL.shutter};   /* diagnóstico para las pruebas */
  // Repartir el ciclo completo entre los cuadros reales, incluso con duración fraccionaria.
  const cycle=segs.length===1&&ambientLoop(segs[0].job.cfg);
  const frame=(c2,i,alpha)=>{ const t=cycle?i*total/N:i/fps; if(!MB) return drawT(c2,t,alpha);
    const s0=segAt(t), ts=mbTimes(cycle?t+total:t,cycle?N/total:fps,MBn,+QUAL.shutter).map(x=>cycle?(x+total)%total:Math.min(x,total-1e-6)).filter(x=>segAt(x)===s0);   // no mezcla dos elementos distintos
    if(ts.length<2) return drawT(c2,t,alpha); const mx=mbC.getContext('2d'); MB.begin(); for(const x of ts){ drawT(mx,x,alpha); MB.add(mbC,1/ts.length); } MB.end(c2); };
  const tick=()=>new Promise(r=>setTimeout(r,0)), CR=(o&&o.crop&&fmt!=='mp4')?o.crop:null, cx0=CR?CR.x:0, cy0=CR?CR.y:0, CW=CR?CR.w:W, CH=CR?CR.h:H;   // recortar al contenido
  if(projectExport&&!projectExport.files.length) projectExport.dimensions={width:CW,height:CH,fps};
  if (fmt==='mov'){
    const c2=oc.getContext('2d',{willReadFrequently:true});
    const work=new Uint8Array(CW*CH*4+CH*(Math.ceil(CW/64)+4)+16);
    const sizes=[], offsets=[], sync=[], parts=[], starts=new Uint32Array(CH), ends=new Uint32Array(CH);
    const write=o?.writeMOV||((blob)=>parts.push(blob));
    await write(new Blob([MOV_FTYP]));
    let pending=[], pendingBytes=0, offset=MOV_FTYP.length, previous=null;
    const flush=async()=>{
      if(!pending.length) return;
      const data=movData(pendingBytes,pending);
      await write(data);
      offset+=data.size; pending=[]; pendingBytes=0;
    };
    for(let i=0;i<N;i++){ if(cancel) return null; if(BF) await BF(i/fps); frame(c2,i,true);
      const key=i%fps===0;
      if(key) sync.push(i+1);
      const pixels=new Uint32Array(c2.getImageData(cx0,cy0,CW,CH).data.buffer);
      const f=rleFrame(pixels,CW,CH,work,key?null:previous,starts,ends);
      previous=pixels;
      offsets.push(offset+8+pendingBytes);
      sizes.push(f.length); pending.push(f); pendingBytes+=f.length;
      if(pendingBytes>=8*1024*1024) await flush();
      if(i%3===0){ onProg(i,N); await tick(); } }
    previous=null; await flush(); if(cancel) return null;
    status('Armando el MOV…'); const mixed=await mixAudio(segs,total,o&&o.extraAudio);
    const pcm = mixed ? new Uint8Array(await toWav(mixed).arrayBuffer(),44) : null;
    if(cancel) return null;
    if(pcm) await write(movData(pcm.length,[pcm]));
    await write(new Blob([movMetadata(CW,CH,fps,sizes,offsets,sync,pcm,offset+8)]));
    return o?.writeMOV?true:new Blob(parts,{type:'video/quicktime'});
  }
  if (fmt==='zip'){
    const c2=oc.getContext('2d'), files=[], base=name.replace(/\.zip$/i,''), cc=CR?new OffscreenCanvas(CW,CH):null;
    for(let i=0;i<N;i++){ if(cancel) return null; if(BF) await BF(i/fps); frame(c2,i,true); if(cc){ const x3=cc.getContext('2d'); x3.clearRect(0,0,CW,CH); x3.drawImage(oc,cx0,cy0,CW,CH,0,0,CW,CH); } const b=await (cc||oc).convertToBlob({type:'image/png'});
      files.push({name:`${base}_${String(i).padStart(4,'0')}.png`, blob:b, size:b.size, crc:crc32(new Uint8Array(await b.arrayBuffer()))});
      onProg(i,N); }
    const mixed=await mixAudio(segs,total,o&&o.extraAudio); if(mixed) files.push({name:`${base}_audio.wav`,data:new Uint8Array(await toWav(mixed).arrayBuffer())});
    status('Empaquetando .zip…'); return makeZip(files);
  }
  if (!('VideoEncoder' in window)) throw new Error('este navegador no puede crear MP4. Usa Chrome o Edge.');
  const c2=oc.getContext('2d'), br = W>=3840?50e6:W>=2560?30e6:16e6; let conf=null;
  const mbps=Math.ceil(W/16)*Math.ceil(H/16)*fps, lv=mbps<=983040?['avc1.640033','avc1.640034']:mbps<=2073600?['avc1.640034','avc1.64003C']:['avc1.64003C','avc1.64003D','avc1.640034'];
  for (const codec of [...lv,'avc1.4d0033','avc1.42003e']){
    const c={codec,width:W,height:H,bitrate:br,framerate:fps,avc:{format:'avc'}};
    try{ if((await VideoEncoder.isConfigSupported(c)).supported){ conf=c; break; } }catch(e){} }
  if (!conf) throw new Error('tu equipo no soporta H.264 a esta resolución; prueba 1080p.');
  const mixed=await mixAudio(segs,total,o&&o.extraAudio), aConf={codec:'mp4a.40.2',sampleRate:SR,numberOfChannels:2,bitrate:192000}; let aOK=false;
  if (mixed && 'AudioEncoder' in window){ try{ aOK=(await AudioEncoder.isConfigSupported(aConf)).supported; }catch(e){} }
  if (mixed && !aOK){
    const warning='El MP4 se exporta sin audio porque este navegador no admite AAC.';
    status(warning);
    if(!fellBack?.includes(warning)) fellBack=fellBack ? `${warning} ${fellBack}` : warning;
  }
  const mo={target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:fps},fastStart:'in-memory'};
  if (aOK) mo.audio={codec:'aac',numberOfChannels:2,sampleRate:SR};
  const muxer=new Mp4Muxer.Muxer(mo);
  let err=null; const enc=new VideoEncoder({output:(ch,meta)=>muxer.addVideoChunk(ch,meta),error:e=>{err=e;}});
  enc.configure(conf);
  for(let i=0;i<N;i++){ if(cancel){ try{enc.close();}catch(e){} return null; } if(err) throw err; if(BF) await BF(i/fps); frame(c2,i,false);
    const fr=new VideoFrame(oc,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
    enc.encode(fr,{keyFrame:i%(fps*2)===0}); fr.close();
    while(enc.encodeQueueSize>8) await new Promise(r=>setTimeout(r,4));
    if(i%5===0){ onProg(i,N); await tick(); } }
  await enc.flush();
  if (aOK){ const ae=new AudioEncoder({output:(ch,meta)=>muxer.addAudioChunk(ch,meta),error:e=>{err=e;}}); ae.configure(aConf);
    const L=mixed.getChannelData(0), R=mixed.getChannelData(1);
    for(let i=0;i<L.length;i+=1024){ const n=Math.min(1024,L.length-i), d=new Float32Array(n*2); d.set(L.subarray(i,i+n),0); d.set(R.subarray(i,i+n),n);
      const ad=new AudioData({format:'f32-planar',sampleRate:SR,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i/SR*1e6),data:d}); ae.encode(ad); ad.close(); }
    await ae.flush(); ae.close(); if(err) throw err; }
  muxer.finalize(); enc.close();
  return new Blob([muxer.target.buffer],{type:'video/mp4'});
}
const frameProg=(pre)=>(i,N)=>{ prog(i/N); status(`${pre}fotograma ${i+1} de ${N}…`); };
window.__exp={run,deliver,
  get renderVideo(){ return renderVideo; },
  set renderVideo(render){ renderVideo=render; }
};   /* diagnóstico para las pruebas */
