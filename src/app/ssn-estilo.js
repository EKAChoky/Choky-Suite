// Funciones independientes del estado de Choky Studio. El build las incluye como script clásico.
const SSN_FONTS = Object.freeze({
  Arial: 'Arial, sans-serif', Verdana: 'Verdana, sans-serif', Tahoma: 'Tahoma, sans-serif',
  Georgia: 'Georgia, serif', 'Times New Roman': '"Times New Roman", serif',
  'Courier New': '"Courier New", monospace', 'system-ui': 'system-ui, sans-serif'
});
const SSN_ANIMATIONS = Object.freeze({
  none: '', slide: 'opacity:0;transform:translateX(-24px)', rise: 'opacity:0;transform:translateY(16px)',
  zoom: 'opacity:0;transform:scale(.88)', fade: 'opacity:0'
});
const SSN_COLORS = Object.freeze({
  textColor: '#ffffff', nameColor: '#ffd23f', bubbleColor: '#0b0812', borderColor: '#ff2e88'
});
const SSN_LAYOUTS = Object.freeze({
  classic: ['Burbujas clásicas', '', {}],
  minimal: ['Chat transparente', 'padding:.12em .4em; margin-block:.12em', {opacity:0,radius:0,shadow:false}],
  cards: ['Tarjetas apiladas', 'padding:.7em .9em; margin-block:.55em; border-inline-start-width:5px !important', {radius:8,opacity:92,shadow:true}],
  arcade: ['Arcade compacto', 'padding:.22em .45em; margin-block:.16em; border-width:2px !important', {font:'Courier New',radius:2,opacity:94,shadow:false}],
  broadcast: ['Rótulo de transmisión', 'padding:.46em .72em; margin-block:.25em; border-block-end-width:4px !important', {font:'system-ui',radius:3,opacity:88,shadow:false}]
});
const SSN_NUMBERS = Object.freeze({ size: [12, 72, 20], radius: [0, 48, 14], maxWidth: [120, 1920, 560], opacity: [0, 100, 100] });
const SSN_PLATFORMS = Object.freeze({
  twitch: ['Twitch', '#a970ff', 'Luna', '¡Ya empezó el directo!'],
  kick: ['Kick', '#53fc18', 'Nico', 'Me quedo para la siguiente partida.'],
  youtube: ['YouTube', '#ff4040', 'Mara', 'Ese final estuvo increíble.'],
  tiktok: ['TikTok', '#25f4ee', 'Álex', 'Hola desde el móvil 👋']
});

function ssnColor(value) {
  if (typeof value !== 'string') return undefined;
  if (/^#[\da-f]{6}$/i.test(value)) return value.toLowerCase();
  if (/^#[\da-f]{3}$/i.test(value)) return value.toLowerCase().replace(/[\da-f]/g, digit => digit + digit);
  const rgb = /^rgb\([ \t]*(\d{1,3})[ \t]*,[ \t]*(\d{1,3})[ \t]*,[ \t]*(\d{1,3})[ \t]*\)$/i.exec(value);
  if (!rgb) return undefined;
  const channels = rgb.slice(1).map(Number);
  if (channels.some(channel => channel > 255)) return undefined;
  return '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join('');
}

function ssnStyle(cfg = {}, palette = SSN_COLORS) {
  const style = {};
  for (const [key, fallback] of Object.entries(SSN_COLORS)) {
    style[key] = ssnColor(cfg?.[key]) ?? ssnColor(palette[key]) ?? fallback;
  }
  for (const [key, [min, max, fallback]] of Object.entries(SSN_NUMBERS)) {
    const value = cfg?.[key];
    const n = typeof value === 'string' && /^\d{1,4}$/.test(value) ? Number(value) : value;
    style[key] = Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  }
  style.layout = typeof cfg?.layout === 'string' && Object.hasOwn(SSN_LAYOUTS, cfg.layout) ? cfg.layout : 'classic';
  style.font = typeof cfg?.font === 'string' && Object.hasOwn(SSN_FONTS, cfg.font) ? cfg.font : 'Arial';
  style.animation = typeof cfg?.animation === 'string' && Object.hasOwn(SSN_ANIMATIONS, cfg.animation) ? cfg.animation : 'none';
  style.shadow = typeof cfg?.shadow === 'boolean' ? cfg.shadow : true;
  return style;
}

function ssnCss(cfg) {
  const s = ssnStyle(cfg);
  // Referencias de personalización: https://socialstream.ninja/docs/overlay-customization-guide
  // y https://socialstream.ninja/docs/name-colors. La compatibilidad con la versión de SSN del usuario no está verificada.
  // #chatcontainer encierra el chat en diseños que usan ese ID y #chatcontainer>div son sus filas. #output>.highlight-chat
  // cubre las filas del Dock público. #newmessage>.hl-message es la burbuja de la página de destacados.
  // #stage>.reaction es el contenedor de cada reacción en la página de reacciones.
  const bubbles = '#chatcontainer>div, #output>.highlight-chat:not(#newmessage), #newmessage>.hl-message, #stage>.reaction';
  // .hl-name es el autor del Dock y de destacados. .name identifica al autor en los demás diseños de chat.
  // .donation y .donation-title identifican la donación. .message, .hl-message y .hl-content muestran el texto.
  const names = '.hl-name, #chatcontainer .name, #chatcontainer .donation, #output .donation, #newmessage .donation-title';
  const messages = '#chatcontainer .message, #output .hl-message, #output .hl-content, #newmessage .hl-message';
  const animation = s.animation === 'none' ? 'none' : `choky-ssn-${s.animation} 320ms ease-out both`;
  const width = `min(100%, ${s.maxWidth}px)`;
  const type = `font-family: ${SSN_FONTS[s.font]} !important; font-size: ${s.size}px !important;`;
  // .icon con .hl-source-type (Dock) o .sourcetype (destacados) marca la fuente.
  // data-icon-name distingue Twitch, Kick, YouTube y TikTok sin cargar imágenes ni URL desde el CSS.
  const markers = Object.entries(SSN_PLATFORMS).map(([id, [, color]]) =>
    `.icon:is(.hl-source-type, .sourcetype)[data-icon-name="${id}"] { border-inline-start: 3px solid ${color} !important; }`);
  const layout = SSN_LAYOUTS[s.layout][1];
  const background = s.opacity===100?s.bubbleColor:s.bubbleColor+Math.round(s.opacity*255/100).toString(16).padStart(2,'0');
  const rules = [
    `#chatcontainer { max-width: ${width} !important; }`,
    `${bubbles} {\n  box-sizing: border-box;\n  max-width: ${width} !important;\n  padding: .4em .65em;\n  margin-block: .3em;\n  overflow-wrap: anywhere;\n  background: ${background} !important;\n  border: 1px solid ${s.borderColor} !important;\n  border-radius: ${s.radius}px !important;\n  box-shadow: ${s.shadow ? '0 3px 10px #0006' : 'none'} !important;\n  animation: ${animation} !important;\n}`,
    `${bubbles}, ${messages} { ${type} color: ${s.textColor} !important; }`,
    `${names} { ${type} color: ${s.nameColor} !important; }`,
    ...(layout ? [`${bubbles} { ${layout}; }`] : []),
    ...markers
  ];
  if (s.animation !== 'none') {
    rules.push(`@keyframes choky-ssn-${s.animation} { from { ${SSN_ANIMATIONS[s.animation]} } }`,
      `@media (prefers-reduced-motion: reduce) { ${bubbles} { animation: none !important; } }`);
  }
  return rules.join('\n');
}

function ssnUrl(base, css) {
  const invalid = 'Pega una URL http:// o https:// sin usuario ni contraseña antes del host.';
  const input = typeof base === 'string' ? base.trim() : '';
  if (/[\s\\\u0000-\u001f\u007f]/.test(input) || !/^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(input)) {
    throw new TypeError(invalid);
  }
  let url;
  try { url = new URL(input); } catch { throw new TypeError(invalid); }
  if (url.username || url.password) throw new TypeError(invalid);

  // SSN documenta Base64 sobre texto codificado como URI. Escapar ~ garantiza que la
  // salida sin relleno sea válida tanto para base64url como para atob, que usa SSN.
  const encoded = btoa(encodeURIComponent(css).replaceAll('~', '%7E')).replace(/=+$/, '');
  const aliases = ['cssb64', 'b64css', 'base64css', 'cssbase64', 'css'];
  const params = url.search.slice(1).split('&').filter(part =>
    part && !aliases.includes(new URLSearchParams(part).keys().next().value));
  url.search = [...params, `cssb64=${encoded}`].join('&');
  return url.href;
}

function ssnPreviewHtml(cfg, doc = document) {
  const node = (tag, className = '', text = '') => {
    const el = doc.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  const html = node('div');
  const chat = node('div');
  chat.id = 'chatcontainer';
  for (const [id, [label, , name, text]] of Object.entries(SSN_PLATFORMS)) {
    const row = node('div');
    const icon = node('span', 'icon hl-source-type', label);
    icon.dataset.iconName = id;
    row.append(icon, node('strong', 'name hl-name', name), node('div', 'message', text));
    chat.append(row);
  }
  const reactions = node('div');
  reactions.id = 'stage';
  const reaction = node('div', 'reaction');
  reaction.append(node('span', 'reaction-content', '❤️ × 8'));
  reactions.append(reaction);
  const featured = node('div');
  featured.id = 'newmessage';
  const source = node('span', 'icon sourcetype', 'YouTube');
  source.dataset.iconName = 'youtube';
  featured.append(source, node('strong', 'hl-name', 'Mara'), node('span', 'donation-title', '5 €'),
    node('div', 'hl-message', '¡Gracias por el directo!'));
  html.append(node('h3', '', 'Chat principal'), chat, node('h3', '', 'Reacciones'), reactions,
    node('h3', '', 'Mensaje destacado'), featured);
  return { html, css: ssnCss(cfg) };
}
