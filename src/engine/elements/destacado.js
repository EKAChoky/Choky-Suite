const DESTACADO_DEMO = { user:'Mariana', message:'¡Gracias por el directo! Nos vemos en el próximo.' };
const DESTACADO_FADE = 240;
const DESTACADO_OBS_EVENT = 'choky-destacado';
const destacadoChat = [];
const destacadoVistos = new WeakSet();
let destacadoActivo = null;

function destacadoDur(c) {
  return clamp(+c.dur || 12, 1, 60);
}

function destacadoFijar(entry) {
  destacadoActivo = { entry, at:streamNow(), quitado:null };
}

function destacadoQuitar() {
  if (destacadoActivo && destacadoActivo.quitado === null) destacadoActivo.quitado = streamNow();
}

function destacadoEscucharOBS() {
  addEventListener(DESTACADO_OBS_EVENT, ({ detail }) => {
    if (detail?.quitar === true) destacadoQuitar();
    else if (detail) ELEMENTS.destacado.onLive(null, {
      kind:'destacar', user:detail.user, platform:detail.platform, message:detail.message,
    });
  });
}

function destacadoLineas(ctx,message,width) {
  return wrapLines(ctx,message,width).flatMap(line => {
    if (ctx.measureText(line).width <= width) return [line];
    const parts = [];
    let part = '';
    for (const char of line) {
      if (part && ctx.measureText(part+char).width > width) {
        parts.push(part);
        part = '';
      }
      part += char;
    }
    parts.push(part);
    return parts;
  });
}

ELEMENTS.destacado = {
  label:'Mensaje destacado', tab:'stream', live:true, chat:true, persistable:true, alwaysOn:true,
  hint:'Conecta el chat de Streamer.bot para elegir un mensaje. Conecta OBS para controlar también la fuente de navegador.',
  obsHint:'En OBS carga esta fuente y usa «Conectar OBS» en Stream. También puedes enviar un JSON desde Streamer.bot con choky «destacar», user y message.',
  defaults:{ dur:12 },
  fields:[{ k:'dur', t:'range', label:'Tiempo en pantalla', min:1, max:60, step:1, unit:' s' }],
  sounds:[], noSoundPanel:true, cues:()=>[],
  dur:c=>c._persist ? Infinity : destacadoDur(c), idle:()=>[0,0], still:()=>0.5,
  onLive(c, ev) {
    if ((ev.kind !== 'chat' && ev.kind !== 'destacar') || typeof ev.message !== 'string' || destacadoVistos.has(ev)) return;
    const message = sbText(ev.message,160,true).replace(/[\uD800-\uDBFF]$/u,'');
    if (!message) return;
    destacadoVistos.add(ev); // La misma emisión puede llegar a varias filas o capas.
    const entry = { user:sbText(ev.user,60) || 'Alguien', platform:sbText(ev.platform,12) || 'custom', message };
    if (ev.kind === 'destacar') {
      destacadoFijar(entry);
      return;
    }
    destacadoChat.unshift(entry);
    if (destacadoChat.length > 30) destacadoChat.pop();
    return entry;
  },
  draw(ctx,W,H,t,c,alpha) {
    kitClear(ctx,W,H,c,alpha);
    const u = Math.min(unitOf(W,H) * (+c.scale || 1), W/800, H/365);
    const w = 760*u, pad = 28*u, textW = w-2*pad, maxH = 336*u;
    const p = palOf(c);
    if (c._bbm) {
      const { x, y } = place(W,H,c,w,maxH,24);
      if (c._bodyOut) c._bodyOut.r = { x0:x, y0:y, x1:x+w, y1:y+maxH };
      ctx.fillStyle = p.bg;
      ctx.fillRect(x,y,w,maxH);
      return;
    }
    const live = c._live || inObs();
    const entry = live ? destacadoActivo?.entry : DESTACADO_DEMO;
    if (!entry) return;
    const now = live ? streamNow() : t*1000;
    const age = live ? now-destacadoActivo.at : now;
    const left = destacadoDur(c)*1000-age;
    const quitado = live ? destacadoActivo.quitado : null;
    const exit = quitado === null ? left : Math.min(left,DESTACADO_FADE-(now-quitado));
    const opacity = clamp(Math.min(age,exit)/DESTACADO_FADE);
    if (!opacity) return;

    const font = `"${c.font || 'Rajdhani'}", Inter, sans-serif`;
    ctx.save();
    ctx.font = `600 ${33*u}px ${font}`;
    const lines = destacadoLineas(ctx,entry.message,textW);
    const lineHeight = Math.min(41*u,244*u/lines.length);
    const h = 92*u+lines.length*lineHeight;
    const { x, y } = place(W,H,c,w,h,24);
    ctx.globalAlpha *= opacity;
    rr(ctx,x,y,w,h,20*u);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.acc;
    ctx.lineWidth = 2*u;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.acc;
    ctx.font = `800 ${31*u}px ${font}`;
    ctx.fillText(entry.user,x+pad,y+38*u,textW);
    ctx.fillStyle = p.ink;
    ctx.font = `600 ${Math.min(33*u,0.86*lineHeight)}px ${font}`;
    lines.forEach((line,i) => ctx.fillText(line,x+pad,y+69*u+(i+0.5)*lineHeight,textW));
    ctx.restore();
  },
  name:()=> 'MensajeDestacado',
};
