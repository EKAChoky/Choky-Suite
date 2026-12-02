
// ---------- Ajustes → Streamer.bot ----------
const SBKEY='chokySB', SB_DEF={host:'127.0.0.1', port:8080, endpoint:'/', password:''};
let sbCfg=Object.assign({},SB_DEF); try{ Object.assign(sbCfg, JSON.parse(localStorage.getItem(SBKEY)||'{}')); }catch(e){}
const saveSB=()=>{ try{ localStorage.setItem(SBKEY,JSON.stringify(sbCfg)); }catch(e){} };
const SB_FIELDS=[['sbHost','host'],['sbPort','port'],['sbEndpoint','endpoint'],['sbPass','password'],['sbSrc','src']];
if(!sbCfg.src) sbCfg.src='auto';
function sbFill(){ SB_FIELDS.forEach(([id,k2])=>{ $(id).value=sbCfg[k2]??''; }); }
SB_FIELDS.forEach(([id,k2])=>$(id).addEventListener(id==='sbSrc'?'change':'input',()=>{ sbCfg[k2]=id==='sbPort'?(+$(id).value||8080):$(id).value.trim(); saveSB(); }));
let sbLive=null;
const SB_TXT={connecting:'Conectando con Streamer.bot…', disconnected:'Sin conexión. ¿Está abierto Streamer.bot con el WebSocket Server activado (Enabled, puerto '+'8080)? Reintentando cada pocos segundos…'};
$('sbTest').addEventListener('click',()=>{ if(sbLive) sbLive.stop(); say('sbLast','');
  sbLive=sbConnect(sbCfg,{
    onStatus:(s,i)=>{ let m=SB_TXT[s]||s;
      if(s==='disconnected') m=m.replace('8080',sbCfg.port);
      if(s==='connected'){ const src=Object.entries(i.subs||{}).filter(([k2])=>k2!=='General').map(([k2,v])=>`${k2} (${v.length})`).join(', ');
        m=`Conectado a Streamer.bot ${i.version||''} (${i.name||'tu PC'}). Escuchando: ${src||'ningún evento'}.`+(i.old?' Ojo: es una versión antigua; usa Streamer.bot 1.0 o superior (Kick lo necesita).':''); }
      say('sbStatus',m); },
    onEvent:ev=>{ say('sbLast',`Último evento: ${(ALERT_TYPES[ev.kind]||{label:ev.kind}).label} de ${ev.user} (${(NET_TYPES[ev.platform]||{label:ev.platform}).label}). En la pestaña Alertas se ve en la vista previa.`); alertFromLive(ev); },
    onCommand:c=>say('sbLast','Comando de Choky Studio recibido: '+c.choky) });
  $('sbStop').hidden=false; });
$('sbStop').addEventListener('click',()=>{ if(sbLive){ sbLive.stop(); sbLive=null; } $('sbStop').hidden=true; say('sbStatus','Desconectado.'); });
sbFill();
