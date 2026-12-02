
// ---------- LIENZO Y POSICIÓN (común a todas las pestañas) ----------
// Formatos: '16:9' (horizontal), '9:16' (vertical), '1:1' (cuadrado). res = ancho del 16:9: '1920' (1080p), '2560' (1440p), '3840' (4K).
const ASPECTS = {'16:9':'Horizontal 16:9', '9:16':'Vertical 9:16', '1:1':'Cuadrado 1:1'};
function canvasDims(res, aspect, cw, ch){ if(res==='v1080') return [1080,1920]; if(res==='v1440') return [1440,2560];   // v4.1: lienzos verticales
  if(res==='custom'){ const ev=v=>Math.max(64,Math.round((+v||0)/2)*2); return [ev(cw||2560),ev(ch||1440)]; }   // Personalizado (ancho × alto)
  const L=+res||1920, S=Math.round(L*9/16);
  return aspect==='9:16' ? [S,L] : aspect==='1:1' ? [S,S] : [L,S]; }
// Unidad de diseño: 1 = un píxel de un lienzo 1080p (1920×1080 horizontal, 1080×1920 vertical, 1080×1080 cuadrado).
// En horizontal es exactamente W/1920 (igual que la v3.0), así que las tarjetas salen idénticas.
const unitOf = (W,H)=>W>H ? W/1920 : W/1080;
// pos = 2 letras: vertical t|m|b + horizontal l|c|r ('c' sola = centro; valores antiguos 'bc','bl','br','tl','tc' siguen valiendo).
const POS_V = {t:'Arriba', m:'En medio', b:'Abajo'}, POS_H = {l:'Izquierda', c:'Centro', r:'Derecha'};
const posV = p=>p&&p.length>1&&'tmb'.includes(p[0]) ? p[0] : 'm', posH = p=>p&&p.length>1&&'lcr'.includes(p[1]) ? p[1] : 'c';
const posOf = (v,h)=>(v==='m'&&h==='c') ? 'c' : v+h;
// Coloca una caja de w×h en el lienzo según el ancla, con margen y desplazamiento X/Y (px de 1080p, escalados).
function place(W,H,c,w,h,margin){ const u=unitOf(W,H), m=(margin??90)*W/(W>H?1920:1080), p=c.pos||'c'; // (90*W/1920: mismo redondeo que la v3.0)
  let x=(W-w)/2, y=(H-h)/2;
  if (p[0]==='b') y=H-h-m; if (p[0]==='t') y=m;
  if (p[1]==='l') x=m; if (p[1]==='r') x=W-w-m;
  return {x:x+(+c.offX||0)*u, y:y+(+c.offY||0)*u, u}; }
