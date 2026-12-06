// ---------- v4.8: OBS WEBSOCKET v5 (para la Mascota reactiva) ----------
// Se conecta a OBS (Herramientas → Ajustes del servidor WebSocket; 127.0.0.1:4455), se identifica (con contraseña si la hay),
// se suscribe a InputVolumeMeters (el nivel de cada entrada de audio, ~20 veces por segundo) y se reconecta siempre (1–5 s),
// como los elementos de Streamer.bot. Va dentro de los .html de OBS: no usa nada de la app.
// h = {onLevels(inputs: [{name, mul}]), onStatus(estado, info)}  ·  mul = nivel lineal 0..1 (el pico de los canales)
function obsSha256B64(str){ const bytes=new TextEncoder().encode(str), K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,
  0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19], l=bytes.length, n=((l+9+63)>>6)<<6, m=new Uint8Array(n); m.set(bytes); m[l]=0x80;
  const dv=new DataView(m.buffer); dv.setUint32(n-4,(l*8)>>>0); dv.setUint32(n-8,Math.floor(l/0x20000000)); const w=new Uint32Array(64), R=(x,s)=>(x>>>s)|(x<<(32-s));
  for(let o=0;o<n;o+=64){ for(let i=0;i<16;i++) w[i]=dv.getUint32(o+i*4); for(let i=16;i<64;i++){ const s0=R(w[i-15],7)^R(w[i-15],18)^(w[i-15]>>>3), s1=R(w[i-2],17)^R(w[i-2],19)^(w[i-2]>>>10); w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0; }
    let [a,b,c,d,e,f,g,h]=H; for(let i=0;i<64;i++){ const t1=(h+(R(e,6)^R(e,11)^R(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0, t2=((R(a,2)^R(a,13)^R(a,22))+((a&b)^(a&c)^(b&c)))>>>0; h=g; g=f; f=e; e=(d+t1)>>>0; d=c; c=b; b=a; a=(t1+t2)>>>0; }
    H[0]=(H[0]+a)>>>0; H[1]=(H[1]+b)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0; H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0; }
  let s=''; for(const x of H) for(let i=3;i>=0;i--) s+=String.fromCharCode((x>>>(i*8))&255); return btoa(s); }
const OBS_SUB_VOLUME = 1<<16;   /* EventSubscription.InputVolumeMeters (no va en «All») */
function obsConnect(o, h){ o=o||{}; let ws=null, tries=0, timer=null, stopped=false, reqN=0; const pend={};
  const status=(s,i)=>{ try{ h.onStatus&&h.onStatus(s,i||{}); }catch(e){} };
  const sched=()=>{ if(stopped||timer) return; const d=Math.min(5000,1000+tries*1000); tries++; timer=setTimeout(()=>{ timer=null; go(); },d); };
  const send=(op,d)=>{ try{ ws&&ws.readyState===1&&ws.send(JSON.stringify({op,d})); }catch(e){} };
  function request(type,data){ return new Promise((res,rej)=>{ const id='r'+(++reqN); const deadline=setTimeout(()=>{ delete pend[id]; rej(new Error('OBS no respondió')); },5000); pend[id]={res,rej,deadline}; send(6,{requestType:type,requestId:id,requestData:data||{}}); }); }
  function go(){ if(stopped) return; status('connecting');
    try{ ws=new WebSocket('ws://'+(o.host||'127.0.0.1')+':'+(+o.port||4455)); }catch(e){ status('disconnected',{error:String(e.message||e)}); sched(); return; }
    ws.onmessage=e=>{ if(stopped) return; let m; try{ m=JSON.parse(e.data); }catch(err){ return; } const d=m.d||{};
      if(m.op===0){ const id={rpcVersion:1,eventSubscriptions:h.onLevels?OBS_SUB_VOLUME:0};
        if(d.authentication){ const password=o.password||hashSecret('obspass');
          if(!password){ status('auth',{error:'OBS pide contraseña: escríbela en Ajustes → OBS (WebSocket)'}); }
          id.authentication=obsSha256B64(obsSha256B64(password+d.authentication.salt)+d.authentication.challenge); }
        send(1,id); }
      else if(m.op===2){ tries=0; status('connected',{version:d.negotiatedRpcVersion}); }
      else if(m.op===5&&d.eventType==='InputVolumeMeters'){ const ins=(d.eventData&&d.eventData.inputs)||[];
        try{ h.onLevels&&h.onLevels(ins.map(i=>({name:String(i.inputName||''), mul:Math.max(0,...(i.inputLevelsMul||[]).map(ch=>+(ch&&ch[1])||0))}))); }catch(err){} }
      else if(m.op===7){ const p=pend[d.requestId]; if(p){ clearTimeout(p.deadline); delete pend[d.requestId]; if(d.requestStatus&&d.requestStatus.result) p.res(d.responseData||{}); else p.rej(new Error((d.requestStatus&&d.requestStatus.comment)||'error de OBS')); } } };
    ws.onclose=e=>{ if(stopped) return; status(e.code===4009?'auth':'disconnected',{code:e.code, error:e.code===4009?'contraseña incorrecta':''}); ws=null; sched(); };
    ws.onerror=()=>{}; }
  go();
  return { stop(){ stopped=true; clearTimeout(timer);
      for(const [id,p] of Object.entries(pend)){ clearTimeout(p.deadline); delete pend[id]; p.rej(new Error('Conexión a OBS cerrada')); }
      try{ ws&&ws.close(); }catch(e){} }, request,
    async inputs(){ const r=await request('GetInputList'); return (r.inputs||[]).map(i=>({name:i.inputName, kind:i.inputKind||i.unversionedInputKind||''})); } };
}
// elige la entrada del micro: la que tenga ese nombre; si no hay nombre, la que parezca un micro (mic, aux, shure…); si no, la más fuerte
function obsPickInput(ins,name){ if(!ins.length) return null; const n=String(name||'').trim().toLowerCase();
  if(n){ const e=ins.find(i=>i.name.toLowerCase()===n)||ins.find(i=>i.name.toLowerCase().includes(n)); return e||null; }
  return ins.find(i=>/mic|aux|shure|micr|voz|voice|rode|yeti|blue|elgato|wave/i.test(i.name))||ins.reduce((a,b)=>b.mul>a.mul?b:a); }
