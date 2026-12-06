const MUSICA_DEMO = { title:'Luces de medianoche', artist:'Órbita Norte', cover:'', duration:12 };
const MUSICA_MIN_SIZE = 50, MUSICA_MAX_SIZE = 160;
// El último evento se comparte entre capas de la fuente y solo vive en memoria.
let musicaTrack = null;

function musicaBox(c, W, H, size) {
  const u = Math.min(unitOf(W,H) * (+c.scale || 1) * size / 100, W/480, H/120);
  const w = 440*u, h = (c.barra !== false ? 108 : 92)*u;
  const { x, y } = place(W,H,c,w,h,24);
  return { x, y, w, h, u };
}

function musicaCover(ctx, cover, x, y, size, palette) {
  const image = cover ? emoImg(cover) : null;
  if (image?.ok === 1) {
    const { im } = image;
    const side = Math.min(im.naturalWidth, im.naturalHeight);
    ctx.drawImage(im, (im.naturalWidth-side)/2, (im.naturalHeight-side)/2, side, side, x, y, size, size);
    return;
  }
  ctx.fillStyle = palette.bg2;
  ctx.fillRect(x, y, size, size);
  ctx.textAlign = 'center';
  ctx.font = `700 ${size * 0.66}px sans-serif`;
  ctx.fillStyle = palette.acc;
  ctx.fillText('♫', x + size/2, y + size/2);
}

ELEMENTS.musica = {
  label:'Sonando ahora', tab:'stream', live:true, persistable:true, alwaysOn:true,
  hint:'Streamer.bot: manda un JSON con choky «musica», title, artist, cover (HTTP/HTTPS o data:image PNG, JPEG o WebP de hasta 512 KiB), position y duration en segundos y playing (true/false). La guía de Streamer.bot incluye el ejemplo de acción.',
  obsHint:'La tarjeta aparece al recibir la canción desde Streamer.bot. Activa «Modo demo en OBS» para ver el ejemplo sin conexión.',
  defaults:{ portada:true, barra:true, size:100, alineacion:'left', estilo:'panel', demo:false },
  fields:[
    { k:'portada', t:'check', label:'Mostrar portada' },
    { k:'barra', t:'check', label:'Mostrar barra de progreso' },
    { k:'size', t:'range', label:'Tamaño', min:MUSICA_MIN_SIZE, max:MUSICA_MAX_SIZE, step:5, unit:' %' },
    { k:'alineacion', t:'select', label:'Alineación del texto', opts:[['left','Izquierda'],['center','Centro'],['right','Derecha']] },
    { k:'estilo', t:'select', label:'Estilo', opts:[['panel','Tarjeta del tema'],['simple','Sin tarjeta']] },
    { k:'demo', t:'check', label:'Modo demo en OBS' },
  ],
  sounds:[], noSoundPanel:true, cues:()=>[],
  dur:c=>c._persist ? Infinity : MUSICA_DEMO.duration, idle:()=>[0,0], still:()=>4,
  onLive(c, ev) {
    if (ev.kind !== 'musica' || typeof ev.title !== 'string' || musicaTrack?.event === ev) return;
    musicaTrack = { event:ev, at:streamNow() };
  },
  draw(ctx, W, H, t, c, alpha) {
    kitClear(ctx, W, H, c, alpha);
    const demo = !inObs() || c.demo === true || c._bbm;
    const track = demo ? MUSICA_DEMO : musicaTrack?.event;
    if (!track || (!track.title && !track.artist) || t >= elDur(c)) return;

    const p = palOf(c);
    if (c._bbm) {
      // La capa se escala desde la tarjeta al 100 % y reserva espacio para el mayor tamaño.
      if (c._bodyOut) {
        const { x, y, w, h } = musicaBox(c,W,H,100);
        c._bodyOut.r = { x0:x, y0:y, x1:x+w, y1:y+h };
        return;
      }
      const { x, y, w, h } = musicaBox(c,W,H,MUSICA_MAX_SIZE);
      ctx.fillStyle = p.bg;
      ctx.fillRect(x,y,w,h);
      return;
    }
    const size = clamp(+c.size || 100, MUSICA_MIN_SIZE, MUSICA_MAX_SIZE);
    const { x, y, w, h, u } = musicaBox(c,W,H,size), pad = 12*u;
    const art = c.portada !== false ? 68*u : 0;
    const left = x + pad + (art ? art + pad : 0), right = x + w - pad;

    ctx.save();
    if (c.estilo !== 'simple') {
      rr(ctx,x,y,w,h,14*u);
      ctx.fillStyle = p.bg;
      ctx.fill();
      ctx.strokeStyle = p.acc;
      ctx.lineWidth = 2*u;
      ctx.stroke();
    }
    ctx.textBaseline = 'middle';
    if (art) musicaCover(ctx,track.cover,x+pad,y+pad,art,p);
    if (c.estilo === 'simple') {
      ctx.shadowColor = 'rgba(0,0,0,.85)';
      ctx.shadowBlur = 5*u;
    }
    const align = c.alineacion === 'right' || c.alineacion === 'center' ? c.alineacion : 'left';
    const tx = align === 'center' ? (left+right)/2 : align === 'right' ? right : left;
    const font = `"${c.font || 'Rajdhani'}", Inter, sans-serif`;
    ctx.textAlign = align;
    ctx.fillStyle = p.ink;
    ctx.font = `800 ${28*u}px ${font}`;
    ctx.fillText(track.title,tx,y+32*u,right-left);
    ctx.fillStyle = p.mute;
    ctx.font = `600 ${21*u}px ${font}`;
    ctx.fillText(track.artist,tx,y+61*u,right-left);
    if (c.barra !== false) {
      const elapsed = !demo && track.playing ? Math.max(0, streamNow()-musicaTrack.at) / 1000 : 0;
      const position = demo ? t % track.duration : track.position + elapsed;
      const progress = track.duration > 0 ? clamp(position / track.duration) : 0;
      ctx.shadowBlur = 0;
      ctx.fillStyle = p.bg2;
      ctx.fillRect(x+pad,y+86*u,w-2*pad,7*u);
      ctx.fillStyle = p.acc;
      if (progress > 0) ctx.fillRect(x+pad,y+86*u,(w-2*pad)*progress,7*u);
    }
    ctx.restore();
  },
  name:()=> 'SonandoAhora',
};
