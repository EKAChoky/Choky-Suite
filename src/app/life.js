// Diagnóstico del editor. Los HTML publicados para OBS ejecutan sus propios temporizadores.
const lifeFrames = new Set(), lifeIntervals = new Set(), lifeAudio = new Set();
{
  const request = window.requestAnimationFrame.bind(window);
  const cancelFrame = window.cancelAnimationFrame.bind(window);
  const interval = window.setInterval.bind(window);
  const clear = window.clearInterval.bind(window);
  const clearTimer = window.clearTimeout.bind(window);
  window.requestAnimationFrame = callback => {
    if (typeof callback !== 'function') return request(callback);
    const id = request(now => { lifeFrames.delete(id); callback(now); });
    lifeFrames.add(id);
    return id;
  };
  window.cancelAnimationFrame = id => { lifeFrames.delete(Number(id)); cancelFrame(id); };
  window.setInterval = (...args) => {
    const id = interval(...args);
    lifeIntervals.add(id);
    return id;
  };
  window.clearInterval = id => { lifeIntervals.delete(Number(id)); clear(id); };
  // El navegador comparte los identificadores de setTimeout y setInterval.
  window.clearTimeout = id => { lifeIntervals.delete(Number(id)); clearTimer(id); };
}
window.__life = {
  get raf(){ return lifeFrames.size; },
  get intervals(){ return lifeIntervals.size; },
  // Contextos de tiempo real en ejecución, incluido el del micrófono si está en uso.
  get audio(){ return [...lifeAudio].filter(context => context.state === 'running').length; }
};
function lifeTrackAudio(context){ lifeAudio.add(context); return context; }

function lifeFrame(draw){
  let id = null, active = false;
  function frame(now){
    id = null;
    if (!active) return;
    id = requestAnimationFrame(frame);
    draw(now);
  }
  return {
    onShow(){ if (!active){ active = true; id = requestAnimationFrame(frame); } },
    onHide(){ active = false; if (id !== null) cancelAnimationFrame(id); id = null; }
  };
}

function lifeInterval(tick, delay){
  let id = null;
  return {
    onShow(){ if (id === null) id = setInterval(tick, delay); },
    onHide(){ if (id !== null) clearInterval(id); id = null; }
  };
}

// Reloj de simulación y tareas diferidas. Al ocultar la pestaña se conserva el tiempo restante.
function lifeTimers(tab){
  let pausedAt = Date.now(), hiddenTime = 0;
  const tasks = new Set();
  const now = () => (pausedAt ?? Date.now()) - hiddenTime;
  function arm(task){
    task.id = setTimeout(() => { tasks.delete(task); task.run(); }, Math.max(0, task.due - now()));
  }
  addTabLife(tab, {
    onShow(){
      hiddenTime += Date.now() - pausedAt;
      pausedAt = null;
      tasks.forEach(arm);
    },
    onHide(){
      pausedAt = Date.now();
      tasks.forEach(task => clearTimeout(task.id));
    }
  });
  return {
    now,
    after(run, delay){
      const task = { run, due: now() + delay };
      tasks.add(task);
      if (pausedAt === null) arm(task);
    }
  };
}
