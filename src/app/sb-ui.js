
// ---------- Ajustes → Streamer.bot ----------
const SBKEY='chokySB', SB_DEF={host:'127.0.0.1', port:8080, endpoint:'/', password:''};
let sbCfg=Object.assign({},SB_DEF); try{ Object.assign(sbCfg, JSON.parse(localStorage.getItem(SBKEY)||'{}')); }catch(e){}
const EMBED_PASS_KEY='chokyEmbedPass';
function embedPasswords(){ try{ return localStorage.getItem(EMBED_PASS_KEY)==='1'; }catch(e){ return false; } }
function secretLink(url){
  const hash=url.indexOf('#');
  const base=hash<0?url:url.slice(0,hash);
  const parts=hash<0?[]:url.slice(hash+1).split(/[&#]/).filter(p=>p&&!/^(sb|obs)pass=/.test(p));
  if(sbCfg.password) parts.push('sbpass='+encodeURIComponent(sbCfg.password));
  if(obsCfg.password) parts.push('obspass='+encodeURIComponent(obsCfg.password));
  return parts.length?base+'#'+parts.join('&'):base;
}

function fileExportURL(path){
  const encoded=path.replace(/\\/g,'/').split('/').map(encodeURIComponent).join('/')
    .replace(/^([A-Za-z])%3A(?=\/)/,'$1:');
  return encoded.startsWith('//')?'file:'+encoded:'file://'+(encoded.startsWith('/')?'':'/')+encoded;
}

onSaveModal((state,result)=>{
  const html=state==='done'&&result&&!result.dir&&/\.html$/i.test(result.path||result.name||'');
  let options=$('mSecretOptions');
  if(!options&&html){
    options=document.createElement('div');
    options.id='mSecretOptions';
    options.innerHTML='<label><input id="mEmbedPass" type="checkbox"> Incluir contraseñas dentro del .html (no lo compartas)</label>'+
      '<p class="hint">Se aplica a las próximas exportaciones. Activarlo guarda las contraseñas sin cifrar en el archivo.</p>'+
      '<button id="mCopySecrets" type="button">Copiar enlace con contraseñas</button>'+
      '<p id="mSecretStatus" class="hint" role="status"></p>';
    $('mPath').after(options);
    $('mEmbedPass').addEventListener('change',e=>{
      try{ localStorage.setItem(EMBED_PASS_KEY,e.target.checked?'1':'0'); }catch(err){ e.target.checked=embedPasswords(); }
    });
    $('mCopySecrets').addEventListener('click',()=>{
      if(saved&&saved.path) lkCopy(secretLink(fileExportURL(saved.path)),'mSecretStatus',true);
    });
  }
  if(options) options.hidden=!html;
  if(html){
    $('mEmbedPass').checked=embedPasswords();
    $('mCopySecrets').hidden=!result.path;
    $('mSecretStatus').textContent='';
  }
});

const saveSB=()=>{ try{ localStorage.setItem(SBKEY,JSON.stringify(sbCfg)); }catch(e){} };
const SB_FIELDS=[['sbHost','host'],['sbPort','port'],['sbEndpoint','endpoint'],['sbPass','password'],['sbSrc','src']];
if(!sbCfg.src) sbCfg.src='auto';
function sbFill(){ SB_FIELDS.forEach(([id,k2])=>{ $(id).value=sbCfg[k2]??''; }); }
SB_FIELDS.forEach(([id,k2])=>$(id).addEventListener(id==='sbSrc'?'change':'input',()=>{ sbCfg[k2]=id==='sbPort'?(+$(id).value||8080):$(id).value.trim(); saveSB(); }));
let sbLive=null;
const SB_TXT={connecting:'Conectando con Streamer.bot…', auth:'Error de autenticación de Streamer.bot. Revisa la contraseña del servidor WebSocket.', disconnected:'Sin conexión. ¿Está abierto Streamer.bot con el WebSocket Server activado (Enabled, puerto '+'8080)? Reintentando cada pocos segundos…'};
$('sbTest').addEventListener('click',()=>{ if(sbLive) sbLive.stop(); say('sbLast','');
  sbLive=sbConnect(sbCfg,{
    onStatus:(s,i)=>{ let m=SB_TXT[s]||s;
      if(s==='disconnected') m=m.replace('8080',sbCfg.port);
      if(s==='connected'){ const src=Object.entries(i.subs||{}).filter(([k2])=>k2!=='General').map(([k2,v])=>`${k2} (${v.length})`).join(', ');
        m=`Conectado a Streamer.bot ${i.version||''} (${i.name||'tu PC'}). Escuchando: ${src||'ningún evento'}.`+(i.old?' Ojo: es una versión antigua; usa Streamer.bot 1.0 o superior (Kick lo necesita).':''); }
      say('sbStatus',m); const info=document.querySelector('.stream-guide[open] [role=status]'); if(info) info.textContent='Editor · '+m; },
    onEvent:ev=>{
      if(ev.kind==='musica'){
        const title=ev.title ? ' · '+ev.title : '';
        say('sbLast',`Último evento: Sonando ahora${title}.`);
      }else{
        say('sbLast',`Último evento: ${(ALERT_TYPES[ev.kind]||{label:ev.kind}).label} de ${ev.user} (${(NET_TYPES[ev.platform]||{label:ev.platform}).label}). En la pestaña Alertas se ve en la vista previa.`);
      }
      alertFromLive(ev);
    },
    onCommand:c=>say('sbLast','Comando de Choky Studio recibido: '+c.choky) });
  $('sbStop').hidden=false; });
$('sbStop').addEventListener('click',()=>{ if(sbLive){ sbLive.stop(); sbLive=null; } $('sbStop').hidden=true; say('sbStatus','Desconectado.'); });
sbFill();
