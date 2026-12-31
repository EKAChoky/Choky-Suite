(() => {
  const webview=window.chrome?.webview;
  if (!NEU || !webview || !window.NL_CHOKY_UPDATE_SEQUENCE) return;
  const key='chokySoftwareUpdates';
  const byId=id=>document.getElementById(id);
  const dialog=byId('updateDialog');
  const channel=byId('updateChannel');
  const automatic=byId('updateAutomatic');
  const check=byId('updateCheck');
  const details=byId('updateDetails');
  const action=byId('updateAction');
  const progress=byId('updateProgress');
  const lastCheck=byId('updateLastCheck');
  const status=byId('updateCheckStatus');
  const message=byId('updateStatus');
  const installed='__VERSION__'+' · '+window.NL_CHOKY_REVISION;
  let prefs={};
  try { prefs=JSON.parse(localStorage.getItem(key))||{}; } catch {}
  let phase='idle', busy=false, checkedAutomatically=false, greeted=false;
  const send=type=>webview.postMessage('choky-update:'+type);
  const errors={
    network:'No se pudo conectar con GitHub. Comprueba tu conexión y vuelve a intentar.',
    rate:'GitHub limitó las solicitudes. Intenta de nuevo más tarde.',
    integrity:'La descarga está incompleta o no coincide con el SHA-256 publicado.',
    identity:'La identidad o la versión del instalador no coincide.',
    signature:'Windows no pudo validar la firma del instalador.',
    disk:'No se pudo guardar el instalador. Revisa el espacio y los permisos.',
    metadata:'GitHub devolvió información incompatible. Puedes revisar las publicaciones oficiales.',
    windows:'Windows no aprobó el archivo descargado. Revisa las notificaciones de seguridad.',
    launch:'Windows no pudo abrir el instalador. Puedes reintentar o usar la instalación manual.'
  };

  channel.value=prefs.channel==='stable'?'stable':'beta';
  automatic.checked=prefs.automatic!==false;
  byId('updateInstalled').textContent=byId('updateFrom').textContent=installed;

  function save(){
    prefs={...prefs,channel:channel.value,automatic:automatic.checked};
    try { localStorage.setItem(key,JSON.stringify(prefs)); } catch {}
    const last=prefs['last-'+channel.value];
    lastCheck.textContent=last?new Date(last).toLocaleString('es'):'Aún no se ha comprobado';
  }

  function setBusy(value){
    busy=value;
    check.disabled=channel.disabled=action.disabled=value;
  }

  function show(){
    if (!dialog.open) dialog.showModal();
  }

  function search(auto=false){
    if (busy||appClosing) return;
    checkedAutomatically=auto;
    phase='checking';
    details.hidden=true;
    setBusy(true);
    status.textContent='Buscando actualizaciones…';
    send(channel.value);
  }

  byId('updateManual').onclick=()=>Neutralino.os.open('https://github.com/EKAChoky/Choky-Suite/releases')
    .catch(()=>{ status.textContent='No se pudieron abrir las publicaciones oficiales.'; });
  check.onclick=()=>search();
  details.onclick=show;
  byId('updateLater').onclick=()=>dialog.close();
  automatic.onchange=save;
  channel.onchange=()=>{
    save();
    phase='idle';
    details.hidden=true;
    status.textContent='';
    dialog.close();
  };

  action.onclick=()=>{
    if (busy||appClosing) return;
    if (phase==='available'){
      phase='downloading';
      progress.hidden=false;
      progress.value=0;
      message.textContent='Descargando desde GitHub…';
      setBusy(true);
      send('download');
    } else if (phase==='downloaded'){
      if (!byId('modal').hidden){
        message.textContent='Termina o cancela la exportación antes de actualizar.';
        return;
      }
      if (!window.confirm('¿Guardaste tus cambios? Choky Studio se cerrará para instalar la actualización.')) return;
      phase='installing';
      setBusy(true);
      message.textContent='Abriendo el instalador…';
      send('install');
    }
  };

  webview.addEventListener('message',event=>{
    const data=event.data;
    if (!data?.chokyUpdate) return;
    switch(data.chokyUpdate){
      case 'hello':
        if (greeted) return;
        greeted=true;
        byId('softwareUpdates').hidden=false;
        save();
        const lastAttempt=Math.max(prefs['attempt-'+channel.value]||0,prefs['last-'+channel.value]||0);
        if (automatic.checked && Date.now()-lastAttempt>=24*60*60*1000){
          prefs['attempt-'+channel.value]=Date.now();
          save();
          search(true);
        }
        break;
      case 'current':
      case 'available':
        prefs['last-'+channel.value]=Date.now();
        save();
        setBusy(false);
        phase=data.chokyUpdate;
        if (phase==='current'){
          status.textContent='No hay una actualización compatible en este canal.';
          break;
        }
        status.textContent='Hay una actualización disponible.';
        byId('updateTo').textContent=data.version+' · '+data.revision+(data.channel==='beta'?' · BETA':'');
        byId('updateNotes').textContent=data.notes||'Sin notas publicadas.';
        progress.hidden=true;
        message.textContent='';
        action.textContent='Descargar e instalar';
        details.hidden=false;
        if ((!checkedAutomatically || !document.activeElement.matches('input,textarea,select,[contenteditable]')) &&
            !document.querySelector('dialog[open]') && byId('modal').hidden) show();
        break;
      case 'progress':
        if (phase!=='downloading') break;
        progress.value=data.percent;
        if (data.percent===100) message.textContent='Verificando el instalador…';
        break;
      case 'downloaded':
        setBusy(false);
        phase='downloaded';
        action.textContent='Instalar ahora';
        message.textContent=data.signed?'Descarga verificada. Windows validó la firma.':
          'SHA-256 verificado. El instalador no tiene firma de editor.';
        break;
      case 'launched':
        closeChoky();
        break;
      case 'error': {
        const error=errors[data.code]||'No se pudo completar la actualización. Vuelve a intentar.';
        setBusy(false);
        if (phase==='downloading'||phase==='installing'){
          phase=phase==='installing'?'downloaded':'available';
          action.textContent=phase==='downloaded'?'Reintentar instalación':'Reintentar descarga';
          message.textContent=error;
          progress.hidden=true;
          status.textContent=error;
        } else {
          phase='idle';
          status.textContent=error;
        }
        break;
      }
    }
  });
  // El puente nativo ya existe al cargar la página. La consulta corre en su propio hilo.
  setTimeout(()=>send('hello'),800);
})();
