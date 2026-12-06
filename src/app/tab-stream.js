
// ---------- PESTAÑA STREAM ----------
const streamTimers=lifeTimers('stream');
makeKit({tab:'stream', kinds:['comandos','pausa','meta','ultimo','capsula','shoutout','pregunta','creditos','saludo','retos','top','hype','mascota_rx','emotes','eventos','jarra','subathon','chatbox','pared'],
  extra:[{label:'Créditos: ver mis datos reales en la vista previa', run:(K,c)=>crLoadReal(K,c)},
    {label:'🎤 Probar con mi micrófono (encender / apagar)', run:()=>rxMicToggle(), show:c=>c.kind==='mascota_rx'},
    {label:'Exportar con mi audio… (WAV, MP3 o MP4)', run:(K,c)=>rxExportAudio(K,c), show:c=>c.kind==='mascota_rx'},
    {label:'💬 Simular chat (emotes y emoji de ejemplo)', run:()=>{ emoSimulate(14,streamTimers.after,streamTimers.now,()=>curTab==='stream'); say('stream_st','Simulando el chat unos segundos…'); }, show:c=>c.kind==='emotes'||c.kind==='chatbox'}]});
// v4.3: Créditos → lee tu creditos-data.js (lo escribe «Créditos - Registrar») para verlo en la vista previa y en los videos
async function crLoadReal(K,c){ if(c.kind!=='creditos'){ say('stream_st','Elige primero el tipo «Créditos».'); return; }
  const use=txt=>{ const d=crParse(txt); if(!d){ say('stream_st','No entiendo ese archivo: tiene que ser el creditos-data.js que escribe «Créditos - Registrar».'); return; }
    CR_DATA=d; if(curTab==='stream') replay(); const n=Object.values(d).filter(Array.isArray).reduce((a,b)=>a+b.length,0); say('stream_st',`Datos reales cargados (${n} nombres${d.fecha?', '+d.fecha:''}). Para volver al ejemplo, recarga la app.`); };
  if(NEU){ try{ use(await Neutralino.filesystem.readFile(await expandHome(c.dataPath))); return; }catch(e){ say('stream_st','No pude leer '+c.dataPath+' ('+errTxt(e)+'). Elige el archivo a mano.'); } }
  const inp=document.createElement('input'); inp.type='file'; inp.accept='.js,text/javascript'; inp.onchange=()=>{ const f=inp.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>use(r.result); r.readAsText(f); }; inp.click(); }
