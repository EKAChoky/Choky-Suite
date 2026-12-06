function destacadoPanel() {
  const panel = document.createElement('div');
  const actions = document.createElement('div');
  actions.className = 'btnrow';
  const button = label => {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    return node;
  };
  const connect = button('Conectar chat'), connectObs = button('Conectar OBS'), remove = button('Quitar');
  const status = document.createElement('p');
  status.className = 'hint';
  status.setAttribute('role','status');
  status.textContent = 'Chat desconectado.';
  const obsStatus = document.createElement('p');
  obsStatus.className = 'hint';
  obsStatus.setAttribute('role','status');
  obsStatus.hidden = true;
  const list = document.createElement('ul');
  list.setAttribute('aria-label','Mensajes recientes del chat');
  list.style.maxHeight = '16rem';
  list.style.overflowY = 'auto';
  list.style.overflowWrap = 'anywhere';
  actions.append(connect,connectObs,remove);
  panel.append(actions,status,list,obsStatus);

  function add(entry) {
    const item = document.createElement('li');
    const pin = button('Destacar');
    const text = document.createElement('span');
    const platform = (Object.hasOwn(PLAT_NAME,entry.platform) ? PLAT_NAME[entry.platform] : entry.platform);
    text.textContent = ` ${entry.user} (${platform}) · ${entry.message}`;
    pin.addEventListener('click',() => {
      destacadoFijar(entry);
      sendObs(entry);
      replay();
    });
    item.append(pin,text);
    list.prepend(item);
    if (list.childElementCount > 30) list.lastElementChild.remove();
  }
  [...destacadoChat].reverse().forEach(add);
  remove.addEventListener('click',() => {
    destacadoQuitar();
    sendObs({ quitar:true });
  });

  let connection = null, generation = 0, enabled = false, selected = false, visible = false;
  let obs = null, obsEnabled = false, obsReady = false;
  async function sendObs(data) {
    if (!obsReady) return;
    const obsConnection = obs;
    try {
      await obsConnection.request('CallVendorRequest',{
        vendorName:'obs-browser', requestType:'emit_event',
        requestData:{ event_name:DESTACADO_OBS_EVENT, event_data:data },
      });
      if (obs === obsConnection) obsStatus.textContent = 'OBS conectado.';
    } catch {
      if (obs === obsConnection) obsStatus.textContent = 'OBS no pudo enviar el cambio a la fuente de navegador.';
    }
  }
  function syncObs() {
    obsStatus.hidden = !obsEnabled;
    if (!obsEnabled || !selected || !visible) {
      obs?.stop();
      obs = null;
      obsReady = false;
      return;
    }
    if (obs) return;
    obs = obsConnect(obsCfg,{
      onStatus(state) {
        obsReady = state === 'connected';
        obsStatus.textContent = ({
          connected:'OBS conectado.', connecting:'Conectando con OBS…',
          disconnected:'Sin conexión con OBS. Revisa el servidor WebSocket.',
          auth:'Error de autenticación de OBS. Revisa la contraseña en Ajustes.',
        })[state] || state;
      },
    });
  }
  function sync() {
    syncObs();
    if (!enabled || !selected || !visible) {
      if (connection) {
        generation++;
        connection.stop();
        connection = null;
      }
      status.textContent = 'Chat desconectado.';
      return;
    }
    if (connection) return;
    const current = ++generation;
    connection = sbConnect({ ...sbCfg, src:'native', chat:true }, {
      onStatus(state) {
        if (current === generation) status.textContent = state === 'connected' ? 'Chat conectado.' : SB_TXT[state] || state;
      },
      onEvent(event) {
        if (current !== generation) return;
        const entry = ELEMENTS.destacado.onLive(null,event);
        if (entry) add(entry);
        if (event.kind === 'destacar') replay();
      },
    });
  }
  connect.addEventListener('click',() => {
    enabled = !enabled;
    connect.textContent = enabled ? 'Desconectar chat' : 'Conectar chat';
    sync();
  });
  connectObs.addEventListener('click',() => {
    obsEnabled = !obsEnabled;
    connectObs.textContent = obsEnabled ? 'Desconectar OBS' : 'Conectar OBS';
    syncObs();
  });
  addTabLife('stream', {
    onShow() { visible = true; sync(); },
    onHide() { visible = false; sync(); },
  });
  return (form,c) => {
    selected = c.kind === 'destacado';
    if (!panel.isConnected) form.after(panel);
    panel.hidden = !selected;
    sync();
  };
}
