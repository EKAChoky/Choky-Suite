const PREDICCION_MAX_VOTANTES = 5000;
const PREDICCION_OBS_EVENT = 'choky-prediccion';
let prediccionRonda = null;
let prediccionRemota = null;

function prediccionTexto(value, max) {
  return typeof value === 'string' ? sbText(value,max,true).replace(/[\uD800-\uDBFF]$/u,'') : '';
}

function prediccionOpciones(c) {
  return Array.isArray(c.opts) ? c.opts.slice(0,4).map(o => prediccionTexto(o?.t,40)).filter(Boolean) : [];
}

function prediccionDur(c) {
  return clamp(+c.dur || 60,1,300);
}

function prediccionFase(ronda, now = streamNow(true)) {
  if (ronda?.fase === 'abierta' && now >= ronda.fin) ronda.fase = 'cerrada';
  return ronda?.fase || 'cerrada';
}

function prediccionAbrir(c) {
  const now = streamNow(true);
  if (prediccionFase(prediccionRonda,now) === 'abierta') return false;
  const opts = prediccionOpciones(c);
  if (opts.length < 2) return false;
  prediccionRonda = {
    question:prediccionTexto(c.question,160), opts,
    fase:'abierta', fin:now+prediccionDur(c)*1000, ganadora:null,
    votos:new Map(), cuentas:opts.map(() => 0),
  };
  return true;
}

function prediccionCerrar() {
  if (prediccionFase(prediccionRonda) !== 'abierta') return false;
  prediccionRonda.fase = 'cerrada';
  return true;
}

function prediccionResolver(i) {
  const ronda = prediccionRonda;
  if (!ronda || prediccionFase(ronda) !== 'cerrada' || !Number.isInteger(i) || i < 0 || i >= ronda.opts.length) return false;
  ronda.ganadora = i;
  ronda.fase = 'resuelta';
  return true;
}

function prediccionReiniciar() {
  prediccionRonda = null;
}

function prediccionResumen() {
  if (!prediccionRonda) return null;
  const { question, opts, cuentas, fin, ganadora } = prediccionRonda;
  return { question, opts:[...opts], cuentas:[...cuentas], fin, ganadora, fase:prediccionFase(prediccionRonda) };
}

function prediccionEscucharOBS() {
  addEventListener(PREDICCION_OBS_EVENT, ({ detail }) => {
    const d = detail?.ronda;
    if (d === null) { prediccionRemota = null; return; }
    if (!d || !['abierta','cerrada','resuelta'].includes(d.fase) || !Number.isFinite(d.fin)) return;
    if (!Array.isArray(d.opts) || d.opts.length < 2 || d.opts.length > 4) return;
    const opts = Array.from(d.opts, o => prediccionTexto(o,40));
    if (opts.some(o => !o) || !Array.isArray(d.cuentas) || d.cuentas.length !== opts.length) return;
    const cuentas = Array.from(d.cuentas);
    if (cuentas.some(v => !Number.isSafeInteger(v) || v < 0) || cuentas.reduce((a,b) => a+b,0) > PREDICCION_MAX_VOTANTES) return;
    const { fase, fin, ganadora } = d;
    if (fase === 'resuelta' && (!Number.isInteger(ganadora) || ganadora < 0 || ganadora >= opts.length)) return;
    prediccionRemota = { question:prediccionTexto(d.question,160), opts, cuentas, fase, fin, ganadora:fase === 'resuelta' ? ganadora : null };
  });
}

ELEMENTS.prediccion = {
  label:'Predicción', tab:'stream', live:true, chat:true, persistable:true, alwaysOn:true,
  hint:'Conecta el chat de Streamer.bot y abre la predicción para recibir votos con !1, !2, !3 o !4.',
  obsHint:'Carga la fuente y pulsa «Conectar OBS» en el panel de Predicción.',
  defaults:{ question:'¿Qué pasará en la próxima partida?', opts:[{ t:'Ganamos' },{ t:'Perdemos' }], dur:60 },
  fields:[{ k:'question', t:'text', label:'Pregunta', maxLength:160 },
    { k:'opts', t:'rows', label:'Opciones (2 a 4)', max:4, cols:[{ k:'t', label:'Opción', maxLength:40 }] },
    { k:'dur', t:'range', label:'Tiempo para votar', min:1, max:300, step:1, unit:' s' }],
  noSoundPanel:true, cues:()=>[], dur:c => c._persist ? Infinity : prediccionDur(c), idle:() => [0,0], still:() => 0.5,
  onLive(c, ev) {
    const ronda = prediccionRonda;
    if (ev.kind !== 'chat' || typeof ev.message !== 'string' || prediccionFase(ronda) !== 'abierta') return false;
    const match = /^!([1-4])$/.exec(ev.message.trim());
    const i = match ? +match[1]-1 : -1;
    if (i < 0 || i >= ronda.opts.length) return false;
    const platform = prediccionTexto(ev.platform,12).toLowerCase();
    const user = prediccionTexto(ev.user,100).toLowerCase();
    if (!user) return false;
    const key = `${platform}:${user}`;
    const prev = ronda.votos.get(key);
    if (prev === i || (prev === undefined && ronda.votos.size >= PREDICCION_MAX_VOTANTES)) return false;
    if (prev !== undefined) ronda.cuentas[prev]--;
    ronda.votos.set(key,i);
    ronda.cuentas[i]++;
    return true;
  },
  draw(ctx,W,H,t,c,alpha) {
    const obs = inObs(), live = obs || c._live;
    const ronda = obs ? prediccionRemota : c._live ? prediccionRonda : null;
    const demo = !obs && c._predictionPreview && !ronda && !c._bbm;
    const hidden = live && !ronda && !c._bbm && !demo;
    kitClear(ctx,W,H,c,alpha || hidden);
    if (hidden) return;
    const u = Math.min(unitOf(W,H)*(+c.scale || 1), W/760, H/410);
    const w = 720*u, maxH = 384*u, pad = 28*u;
    const { x, y:top } = place(W,H,c,w,maxH,24);
    const p = palOf(c);
    if (c._bbm) {
      if (c._bodyOut) c._bodyOut.r = { x0:x, y0:top, x1:x+w, y1:top+maxH };
      ctx.fillStyle = p.bg;
      ctx.fillRect(x,top,w,maxH);
      return;
    }
    const now = streamNow(true);
    const opts = ronda?.opts || prediccionOpciones(c);
    const question = ronda?.question ?? prediccionTexto(c.question,160);
    const elapsed = clamp(t,0,prediccionDur(c));
    const counts = ronda?.cuentas || (demo ? opts.map((_,i)=>1+Math.floor(elapsed*(1.7-i*0.32))) : []);
    const total = counts.reduce((a,b) => a+b,0);
    const fase = prediccionFase(ronda,now);
    const status = demo ? 'Simulación · '+Math.ceil(prediccionDur(c)-elapsed)+' s' : !ronda ? 'Vista previa' : fase === 'abierta' ? `Abierta · ${Math.ceil((ronda.fin-now)/1000)} s`
      : fase === 'resuelta' ? 'Resuelta' : 'Cerrada';
    const h = (128+64*opts.length)*u, y = top+(maxH-h)/2;
    const textW = w-2*pad, font = `"${c.font || 'Rajdhani'}", Inter, sans-serif`;

    ctx.save();
    if (!ronda && !demo) ctx.globalAlpha *= 0.55;
    rr(ctx,x,y,w,h,20*u);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.acc;
    ctx.lineWidth = 2*u;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${34*u}px ${font}`;
    ctx.fillStyle = p.ink;
    ctx.fillText(question || 'Predicción',x+pad,y+37*u,textW);
    ctx.font = `700 ${20*u}px ${font}`;
    ctx.fillStyle = p.mute;
    ctx.fillText(`${status} · ${total} ${total === 1 ? 'voto' : 'votos'}`,x+pad,y+76*u,textW);

    opts.forEach((opt,i) => {
      const win = fase === 'resuelta' && ronda.ganadora === i;
      const fraction = total ? counts[i]/total : 0;
      const rowY = y+(115+64*i)*u;
      ctx.textAlign = 'left';
      ctx.fillStyle = win ? p.acc : p.ink;
      ctx.font = `700 ${26*u}px ${font}`;
      ctx.fillText(`${win ? '★ ' : ''}!${i+1}  ${opt}`,x+pad,rowY,textW-100*u);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(fraction*100)} %`,x+w-pad,rowY,90*u);
      const barY = rowY+17*u;
      rr(ctx,x+pad,barY,textW,10*u,5*u);
      ctx.fillStyle = rgba(p.light ? '#000000' : '#FFFFFF',0.13);
      ctx.fill();
      if (fraction > 0) {
        ctx.fillStyle = win ? p.acc : rgba(p.acc,0.62);
        ctx.fillRect(x+pad,barY,textW*fraction,10*u);
      }
    });
    ctx.restore();
  },
  name:() => 'Prediccion',
};
