// ---------- v4.8: MASCOTA REACTIVA en la app: OBS (WebSocket) en Ajustes, probar con el micrófono, exportar con mi audio ----------
const OBSWS_KEY = 'chokyOBSWS', OBSWS_DEF = {host:'127.0.0.1', port:4455, password:''};
let obsCfg = Object.assign({}, OBSWS_DEF); try{ Object.assign(obsCfg, JSON.parse(localStorage.getItem(OBSWS_KEY)||'{}')); }catch(e){}
const obsSave = ()=>{ try{ localStorage.setItem(OBSWS_KEY, JSON.stringify(obsCfg)); }catch(e){} };
$('obsHost').value=obsCfg.host; $('obsPort').value=obsCfg.port; $('obsPass').value=obsCfg.password;
[['obsHost','host'],['obsPort','port'],['obsPass','password']].forEach(([i,k])=>$(i).addEventListener('input',()=>{ obsCfg[k]=k==='port'?(+$(i).value||4455):$(i).value; obsSave(); }));
let obsSample = null;
// Conecta, pide las entradas y acumula tres segundos de niveles mientras Ajustes está visible.
function stopObsSample(){
  if (!obsSample) return;
  const { connection, timer, deadline } = obsSample;
  obsSample.connection=null;
  if (timer !== null){
    clearTimeout(timer);
    obsSample.timer=null;
    obsSample.remaining=Math.max(0,deadline-performance.now());
  }
  connection?.stop();
}
function startObsSample(){
  const sample=obsSample;
  if (!sample || sample.connection) return;
  const connection=obsConnect(obsCfg,{
    onLevels:ins=>ins.forEach(i=>{ sample.levels.set(i.name,Math.max(sample.levels.get(i.name)||0,i.mul)); }),
    onStatus:async (status, info)=>{
      if (status==='connected'){
        say('obsStatus','Conectado a OBS ✓ Habla un poco para probar qué entrada se mueve.');
        try{
          const list=await connection.inputs();
          if (sample.connection!==connection) return;
          $('obsInputsDL').innerHTML=list.map(x=>`<option value="${esc(x.name)}">`).join('');
          clearTimeout(sample.timer);
          sample.deadline=performance.now()+sample.remaining;
          sample.timer=setTimeout(()=>{
            const rows=list.map(({name})=>{
              const peak=sample.levels.get(name);
              return peak ? `${name} (${Math.round(20*Math.log10(peak))} dB)` : name;
            });
            say('obsInputs','Tus entradas: '+(rows.join(' · ')||'ninguna')+'. Escribe la de tu micro en la Mascota reactiva (o déjalo vacío y se elige sola).');
            stopObsSample();
            obsSample=null;
          },sample.remaining);
        }catch(e){ if(sample.connection===connection) say('obsInputs','Conectado, pero OBS no dio la lista de entradas: '+errTxt(e)); }
      }else if(status==='auth') say('obsStatus','OBS pide contraseña o la contraseña no es correcta: '+(info.error||'revísala.'));
      else if(status==='disconnected') say('obsStatus','Sin conexión con OBS: ¿está abierto y con el servidor WebSocket habilitado (puerto '+(obsCfg.port||4455)+')? Lo sigo intentando…');
    }
  });
  sample.connection=connection;
}
$('obsTest').addEventListener('click',()=>{
  stopObsSample();
  obsSample={ levels:new Map(), connection:null, remaining:3000, timer:null, deadline:0 };
  say('obsStatus','Conectando con OBS…'); say('obsInputs','');
  startObsSample();
});
addTabLife('ajustes',{onHide:stopObsSample,onShow:startObsSample});
window.__obsCfg=()=>obsCfg;   /* para las pruebas */

// Se detienen las pistas al salir. La intención de probar el micro se conserva al volver.
let rxMic=null, rxMicWanted=false, rxMicRequest=null;
function stopRxMic(){
  rxMicRequest=null;
  rxMic?.stop();
  rxMic=null;
  RX_LIVE.src='none';
}
async function startRxMic(){
  if (curTab!=='stream' || !rxMicWanted || rxMic || rxMicRequest) return;
  const request={};
  rxMicRequest=request;
  let stream;
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    if (rxMicRequest!==request) { stream.getTracks().forEach(track=>track.stop()); return; }
    const a=getAC(), src=a.createMediaStreamSource(stream), an=a.createAnalyser();
    an.fftSize=1024; src.connect(an);
    const buf=new Float32Array(an.fftSize);
    const iv=setInterval(()=>{
      an.getFloatTimeDomainData(buf);
      let peak=0;
      for (const value of buf) peak=Math.max(peak,Math.abs(value));
      rxFeed(peak,'mic');
    },33);
    rxMic={stop(){ clearInterval(iv); stream.getTracks().forEach(track=>track.stop()); src.disconnect(); }};
    resumeTabAudio();
    say('stream_st','Micrófono encendido: habla y mira cómo reacciona. Ajusta «Sensibilidad» y «Umbral». Pulsa otra vez para apagarlo.');
  }catch(e){
    stream?.getTracks().forEach(track=>track.stop());
    if (rxMicRequest===request){
      rxMicWanted=false;
      say('stream_st','No pude usar el micrófono ('+errTxt(e)+'). Revisa el permiso del micrófono en Windows.');
    }
  }finally{ if (rxMicRequest===request) rxMicRequest=null; }
}
function rxMicToggle(){
  rxMicWanted=!rxMicWanted;
  if (rxMicWanted) return startRxMic();
  stopRxMic();
  say('stream_st','Micrófono apagado: la vista previa usa una voz de ejemplo.');
}
addTabLife('stream',{onHide:stopRxMic,onShow:startRxMic});
window.__rxMic=()=>!!rxMic;

// nivel de un audio (pico cada 10 ms) → envolvente para el video
function rxEnvelope(ab){ const r=100, n=Math.ceil(ab.duration*r), per=ab.sampleRate/r, v=new Array(n).fill(0), chs=[...Array(ab.numberOfChannels).keys()].map(i=>ab.getChannelData(i));
  for(let i=0;i<n;i++){ const a=Math.floor(i*per), b=Math.min(ab.length,Math.floor((i+1)*per)); let p=0; for(const d of chs) for(let j=a;j<b;j++){ const x=Math.abs(d[j]); if(x>p) p=x; } v[i]=Math.round(p*1000)/1000; }
  return {r, v, id:'env'+Math.round(ab.duration*1000)+'_'+v.slice(0,50).join('').length+'_'+n}; }
async function rxDecode(file){ const buf=await file.arrayBuffer(); try{ return await getAC().decodeAudioData(buf.slice(0)); }
  catch(e){ throw new Error('no pude leer el audio de «'+file.name+'» (usa WAV, MP3 o un MP4 con audio)'); } }
// «Exportar con mi audio»: el video dura lo que tu audio y la mascota reacciona a él (exacto por fotograma); el audio va dentro
function rxExportAudio(K,c){ if(c.kind!=='mascota_rx'){ say('stream_st','Elige primero el tipo «Mascota reactiva».'); return; }
  const inp=document.createElement('input'); inp.type='file'; inp.accept='audio/*,video/mp4,.wav,.mp3,.mp4,.m4a'; inp.onchange=async()=>{ const f=inp.files[0]; if(!f) return; await rxExportFile(K,f); }; inp.click(); }
async function rxExportFile(K,f){ let ab; try{ ab=await rxDecode(f); }catch(e){ say('stream_st',e.message); return; }
  const st=K.state(), c0=K.cfg(), [W,H]=K.dims(c0), fps=+st.exp.fps, fmt=st.exp.fmt==='mp4'?'mp4':(st.exp.fmt||'mov'), D=ab.duration;
  if(D>20*60){ say('stream_st','Ese audio dura más de 20 minutos: córtalo en partes.'); return; }
  const base=f.name.replace(/\.[^.]+$/,'').replace(/[^\w-]+/g,'_').slice(0,40);
  run(`MascotaReactiva_${base}_${W}x${H}_${fps}fps_${fmt==='mp4'?'croma.mp4':fmtTail(fmt)}`, async name=>{ await K.loadAssets(); const j=K.job(fmt==='mp4'?st.exp.bg:'alpha');
    j.cfg=Object.assign({},j.cfg,{_env:rxEnvelope(ab)}); delete j.cfg._persist;
    const blob=await renderVideo(name,[{job:j,t0:0,D}],D,fmt,frameProg('Codificando '),{dims:[W,H],fps,extraAudio:ab});
    if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(name,blob); }); }
window.__rxExportFile=(f)=>rxExportFile(KIT.stream,f);   /* para las pruebas */
window.__rxEnvelope=rxEnvelope;
