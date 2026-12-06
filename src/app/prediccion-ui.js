function prediccionPanel() {
  const panel = document.createElement('div');
  const actions = document.createElement('div'), winners = document.createElement('div');
  actions.className = winners.className = 'btnrow';
  function button(label, action) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.addEventListener('click',action);
    return node;
  }
  function status() {
    const node = document.createElement('p');
    node.className = 'hint';
    node.setAttribute('role','status');
    return node;
  }
  const chatStatus = status(), obsStatus = status(), roundStatus = status();
  let selected = false, visible = false, getConfig, expiry;
  let chatEnabled = false, chat, chatGeneration = 0;
  let obsEnabled = false, obs, obsReady = false, obsTimer = null, sending = false, pending = false;

  const connect = button('Conectar chat',() => {
    chatEnabled = !chatEnabled;
    connect.textContent = chatEnabled ? 'Desconectar chat' : 'Conectar chat';
    sync();
  });
  const connectObs = button('Conectar OBS',() => {
    obsEnabled = !obsEnabled;
    connectObs.textContent = obsEnabled ? 'Desconectar OBS' : 'Conectar OBS';
    sync();
  });
  const open = button('Abrir',() => {
    if (prediccionRonda && prediccionFase(prediccionRonda) === 'cerrada' &&
        !window.confirm('¿Descartar la predicción cerrada sin resolver y abrir una nueva?')) return;
    if (!prediccionAbrir(getConfig())) {
      roundStatus.textContent = 'Escribe al menos dos opciones para abrir la predicción.';
      return;
    }
    change();
    replay();
  });
  const close = button('Cerrar',() => { if (prediccionCerrar()) change(); });
  const reset = button('Reiniciar',() => { prediccionReiniciar(); change(); });
  const choices = Array.from({ length:4 }, (_,i) => button('',() => { if (prediccionResolver(i)) change(); }));
  actions.append(connect,connectObs,open,close,reset);
  winners.append(...choices);
  panel.append(actions,winners,roundStatus,chatStatus,obsStatus);

  function show(ronda) {
    const abierta = ronda?.fase === 'abierta';
    open.disabled = abierta;
    close.disabled = !abierta;
    reset.disabled = !ronda;
    winners.hidden = !ronda;
    choices.forEach((node,i) => {
      const option = ronda?.opts[i];
      node.hidden = !option;
      node.disabled = !option || ronda.fase !== 'cerrada';
      node.textContent = option ? `Resolver con opción ${i+1} · ${option}` : '';
    });
    roundStatus.textContent = abierta ? 'Predicción abierta. El chat puede votar.'
      : ronda?.fase === 'resuelta' ? `Ganadora: opción ${ronda.ganadora+1}.`
      : ronda ? 'Predicción cerrada.' : 'Lista para abrir.';
  }

  function change() {
    const ronda = prediccionResumen();
    clearTimeout(expiry);
    if (ronda?.fase === 'abierta') expiry = setTimeout(change,Math.max(0,ronda.fin-streamNow(true)));
    queueObs();
    sync(ronda);
  }

  function queueObs() {
    if (!obsReady) return;
    pending = true;
    if (sending || obsTimer !== null) return;
    obsTimer = setTimeout(publish,200);
  }

  async function publish() {
    obsTimer = null;
    if (!obsReady) return;
    const current = obs;
    pending = false;
    sending = true;
    try {
      await current.request('CallVendorRequest',{
        vendorName:'obs-browser', requestType:'emit_event',
        requestData:{ event_name:PREDICCION_OBS_EVENT, event_data:{ ronda:prediccionResumen() } },
      });
      if (obs === current && obsStatus.textContent !== 'OBS conectado.') obsStatus.textContent = 'OBS conectado.';
    } catch {
      if (obs === current) obsStatus.textContent = 'OBS no pudo actualizar la predicción.';
    } finally {
      if (obs === current) {
        sending = false;
        if (pending) queueObs();
        syncConnections();
      }
    }
  }

  function sync(ronda = prediccionResumen()) {
    show(ronda);
    syncConnections();
  }

  function syncConnections() {
    const active = (selected && visible) || prediccionFase(prediccionRonda) === 'abierta';
    if (!active || !chatEnabled) {
      if (chat) { chatGeneration++; chat.stop(); chat = null; }
      if (chatStatus.textContent !== 'Chat desconectado.') chatStatus.textContent = 'Chat desconectado.';
    } else if (!chat) {
      const generation = ++chatGeneration;
      chat = sbConnect({ ...sbCfg, src:'native', chat:true },{
        onStatus(state) {
          if (generation === chatGeneration) chatStatus.textContent = state === 'connected' ? 'Chat conectado.' : SB_TXT[state] || state;
        },
        onEvent(event) {
          if (generation === chatGeneration && ELEMENTS.prediccion.onLive(null,event)) queueObs();
        },
      });
    }

    obsStatus.hidden = !obsEnabled;
    if (!obsEnabled || (!active && !sending && obsTimer === null)) {
      obs?.stop();
      obs = null;
      obsReady = sending = pending = false;
      clearTimeout(obsTimer);
      obsTimer = null;
    } else if (!obs) {
      obs = obsConnect(obsCfg,{
        onStatus(state) {
          obsReady = state === 'connected';
          obsStatus.textContent = ({ connected:'OBS conectado.', connecting:'Conectando con OBS…',
            disconnected:'Sin conexión con OBS. Revisa el servidor WebSocket.', auth:'Error de autenticación de OBS.' })[state] || state;
          if (obsReady) queueObs();
        },
      });
    }
  }

  addTabLife('stream',{
    onShow() { visible = true; sync(); },
    onHide() { visible = false; sync(); },
  });
  return (form,c,cfg) => {
    selected = c.kind === 'prediccion';
    getConfig = cfg;
    if (!panel.isConnected) form.after(panel);
    panel.hidden = !selected;
    sync();
  };
}
