// ---------- v4.8: MASCOTA REACTIVA en la app: OBS (WebSocket) en Ajustes, probar con el micrófono, exportar con mi audio ----------
const OBSWS_KEY = 'chokyOBSWS', OBSWS_DEF = {host:'127.0.0.1', port:4455, password:''};
let obsCfg = Object.assign({}, OBSWS_DEF); try{ Object.assign(obsCfg, JSON.parse(localStorage.getItem(OBSWS_KEY)||'{}')); }catch(e){}
const obsSave = ()=>{ try{ localStorage.setItem(OBSWS_KEY, JSON.stringify(obsCfg)); }catch(e){} };
$('obsHost').value=obsCfg.host; $('obsPort').value=obsCfg.port; $('obsPass').value=obsCfg.password;
[['obsHost','host'],['obsPort','port'],['obsPass','password']].forEach(([i,k])=>$(i).addEventListener('input',()=>{ obsCfg[k]=k==='port'?(+$(i).value||4455):$(i).value; obsSave(); }));
let obsTry = null;
// conecta, pide la lista de entradas (para elegir el micro) y escucha 3 s los niveles: así se ve cuál se mueve al hablar
$('obsTest').addEventListener('click',()=>{ if(obsTry){ obsTry.stop(); obsTry=null; } say('obsStatus','Conectando con OBS…'); say('obsInputs','');
  const lv={}; let done=false;
  obsTry=obsConnect(obsCfg,{ onLevels:ins=>ins.forEach(i=>{ lv[i.name]=Math.max(lv[i.name]||0,i.mul); }),
    onStatus:async (s,i)=>{ if(s==='connected'){ say('obsStatus','Conectado a OBS ✓ Habla un poco: en 3 s te digo qué entrada se mueve.');
        try{ const list=await obsTry.inputs(); $('obsInputsDL').innerHTML=list.map(x=>`<option value="${esc(x.name)}">`).join('');
          setTimeout(()=>{ if(done) return; done=true; const rows=list.map(x=>{ const m=lv[x.name]||0, db=m>0?Math.round(20*Math.log10(m)):null; return `${x.name}${db!==null?` (${db} dB)`:''}`; });
            say('obsInputs','Tus entradas: '+(rows.join(' · ')||'ninguna')+'. Escribe la de tu micro en la Mascota reactiva (o déjalo vacío y se elige sola).'); if(obsTry){ obsTry.stop(); obsTry=null; } },3000); }
        catch(e){ say('obsInputs','Conectado, pero OBS no dio la lista de entradas: '+errTxt(e)); } }
      else if(s==='auth') say('obsStatus','OBS pide contraseña o la contraseña no es correcta: '+(i.error||'revísala.'));
      else if(s==='disconnected'&&!done) say('obsStatus','Sin conexión con OBS: ¿está abierto y con el servidor WebSocket habilitado (puerto '+(obsCfg.port||4455)+')? Lo sigo intentando…'); } }); });
window.__obsCfg=()=>obsCfg;   /* para las pruebas */

// micrófono en la vista previa (para ajustar la sensibilidad y el umbral en vivo)
let rxMic = null;
async function rxMicToggle(){ if(rxMic){ rxMic.stop(); rxMic=null; RX_LIVE.src='none'; say('stream_st','Micrófono apagado: la vista previa usa una voz de ejemplo.'); return; }
  try{ const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}), a=getAC(); await a.resume();
    const src=a.createMediaStreamSource(st), an=a.createAnalyser(); an.fftSize=1024; src.connect(an); const buf=new Float32Array(an.fftSize);
    const iv=setInterval(()=>{ an.getFloatTimeDomainData(buf); let p=0; for(let i=0;i<buf.length;i++){ const v=Math.abs(buf[i]); if(v>p) p=v; } rxFeed(p,'mic'); },33);
    rxMic={stop(){ clearInterval(iv); st.getTracks().forEach(t=>t.stop()); try{ src.disconnect(); }catch(e){} }};
    say('stream_st','Micrófono encendido: habla y mira cómo reacciona. Ajusta «Sensibilidad» y «Umbral». Pulsa otra vez para apagarlo.'); }
  catch(e){ say('stream_st','No pude usar el micrófono ('+errTxt(e)+'). Revisa el permiso del micrófono en Windows.'); } }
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
    if(cancel||!blob) return; await deliver(name,blob); }); }
window.__rxExportFile=(f)=>rxExportFile(KIT.stream,f);   /* para las pruebas */
window.__rxEnvelope=rxEnvelope;
