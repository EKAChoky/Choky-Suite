const PARED_DEFAULTS = { columns:4, size:12, emojis:'🎉 😂 ❤️ 🔥 👏 🥰 💜 ⭐ 🙌 😎 🚀 💯' };
const PARED_MESSAGE_LIMIT = 160;
const PARED_RATE = 10;
const PARED_REACTIONS = 30;
const PARED_PULSE_MS = 700;
const PARED_SEGMENTS = new Intl.Segmenter(undefined, { granularity:'grapheme' });
// © y ® requieren el selector emoji. Los dígitos, # y * requieren una secuencia de tecla.
const PARED_PART = String.raw`(?:\p{Emoji_Modifier_Base}\uFE0F?\p{Emoji_Modifier}|[©®]\uFE0F|(?![\x00-\x7F©®])\p{Extended_Pictographic}\uFE0F?)`;
const PARED_EMOJI = new RegExp(
  String.raw`^(?:${PARED_PART}(?:\u200D${PARED_PART})*|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\u{1F3F4}[\u{E0061}-\u{E007A}]{2,7}\u{E007F})$`,
  'u'
);
const PARED_LAYOUTS = new Map();
const PARED_CHAT = [];
const PARED_SEEN = new WeakSet();

function paredEmojis(text, limit = Infinity) {
  const emojis = new Map();
  for (const {segment} of PARED_SEGMENTS.segment(text)) {
    if (!PARED_EMOJI.test(segment)) continue;
    const key = segment.replace(/\uFE0F/g, '');
    if (!emojis.has(key)) emojis.set(key, segment);
    if (emojis.size === limit) break;
  }
  return emojis;
}

function paredLayout(value) {
  const text = (typeof value === 'string' ? value : PARED_DEFAULTS.emojis).slice(0, 1024);
  if (!PARED_LAYOUTS.has(text)) {
    if (PARED_LAYOUTS.size === 8) PARED_LAYOUTS.delete(PARED_LAYOUTS.keys().next().value);
    PARED_LAYOUTS.set(text, paredEmojis(text, 64));
  }
  return PARED_LAYOUTS.get(text);
}

function paredReceive(c, ev) {
  if (ev.kind !== 'chat' || typeof ev.message !== 'string' || PARED_SEEN.has(ev)) return;
  // OBS entrega el mismo objeto a cada fila o capa.
  PARED_SEEN.add(ev);
  const emojis = paredEmojis(ev.message.slice(0, PARED_MESSAGE_LIMIT));
  if (!emojis.size) return;
  const now = streamNow();
  if (PARED_CHAT.length && now < PARED_CHAT[PARED_CHAT.length-1].at) PARED_CHAT.length = 0;
  while (PARED_CHAT.length && now - PARED_CHAT[0].at >= 1000) PARED_CHAT.shift();
  if (PARED_CHAT.length >= PARED_RATE) return;
  PARED_CHAT.push({ at:now, emojis });
}

function paredReactions(wall, now) {
  const active = new Map();
  for (let i = PARED_CHAT.length - 1; i >= 0; i--) {
    const { at, emojis } = PARED_CHAT[i];
    const age = now - at;
    if (age < 0 || age >= PARED_PULSE_MS) continue;
    for (const key of emojis.keys()) {
      if (wall.has(key) && !active.has(key)) active.set(key, age / PARED_PULSE_MS);
      if (active.size === PARED_REACTIONS) return active;
    }
  }
  return active;
}

ELEMENTS.pared = {
  label:'Pared de emojis', tab:'stream', live:true, chat:true, persistable:true, alwaysOn:true, full:true,
  hint:'Los emojis de la pared saltan y se iluminan al aparecer en el chat de Twitch, Kick o YouTube.',
  obsHint:'En OBS se queda visible y recibe los mensajes de Streamer.bot. La vista previa muestra una reacción de ejemplo.',
  defaults:PARED_DEFAULTS,
  fields:[
    { k:'columns', t:'range', label:'Columnas', min:1, max:12, step:1 },
    { k:'size', t:'range', label:'Tamaño', min:2, max:25, step:1, unit:' %' },
    { k:'emojis', t:'area', label:'Emojis de la pared (hasta 64)' },
  ],
  sounds:[], noSoundPanel:true, cues:()=>[],
  noLayout:['card','posV','posH','offX','offY','scale','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'],
  dur:c=>c._persist ? Infinity : 12, idle:()=>[0,0], still:()=>0,
  onLive:paredReceive,
  draw(ctx, W, H, t, c, alpha) {
    kitClear(ctx, W, H, c, alpha);
    const wall = paredLayout(c.emojis);
    if (!wall.size || t >= elDur(c)) return;
    const columns = Math.min(wall.size, Math.round(clamp(+c.columns || PARED_DEFAULTS.columns, 1, 12)));
    const rows = Math.ceil(wall.size / columns);
    const size = Math.min(Math.min(W,H) * clamp(+c.size || PARED_DEFAULTS.size, 2, 25) / 100,
      W / (columns * 1.6), H / (rows * 1.6));
    const cell = size * 1.6;
    const palette = palOf(c), theme = themeFor(c, alpha);
    const live = inObs() && !c._bbm;
    const active = live ? paredReactions(wall, streamNow()) : null;
    const demoIndex = Math.floor(t / 1.3) % wall.size;
    const demoAge = (t % 1.3) * 1000 / PARED_PULSE_MS;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = (theme && theme.ink) || palette.ink;
    ctx.shadowColor = (theme && theme.flash) || palette.acc;
    let i = 0;
    for (const [key, emoji] of wall) {
      const age = live ? active.get(key) : i === demoIndex ? demoAge : undefined;
      const pulse = age >= 0 && age < 1 ? Math.sin(Math.PI * age) : 0;
      const x = W / 2 + (i % columns - (columns - 1) / 2) * cell;
      const y = H / 2 + (Math.floor(i / columns) - (rows - 1) / 2) * cell;
      ctx.font = `${size * (1 + 0.28 * pulse)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      ctx.shadowBlur = size * 0.45 * pulse;
      ctx.fillText(emoji, x, y - size * 0.16 * pulse);
      i++;
    }
    ctx.restore();
  },
  name:()=>'Pared de emojis',
};
