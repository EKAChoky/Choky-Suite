
// ---------- REGISTRO DE ELEMENTOS (un "tipo" por cosa animada: botón, QR, alerta, rótulo, contador…) ----------
// Cada pestaña registra aquí sus tipos; la vista previa, las exportaciones, la Lista, OBS y los temas dinámicos los usan igual.
// ELEMENTS[kind] = {
//   label, tab,                         nombre en la interfaz y pestaña a la que pertenece
//   sounds: [[evento, 'Etiqueta', rol]], eventos de sonido (cfg['s_'+evento] = sonido, cfg['v_'+evento] = volumen).
//                                       rol = qué sonido del tema usa ('in' | 'click' | 'bell'); por defecto el propio evento
//   dur(c) → segundos,  cues(c) → [[evento, segundo]…],  draw(ctx, W, H, t, c, alpha),  still(c) → segundo para el PNG fijo,
//   name(c) → texto corto para nombres de archivo y filas de la Lista
// }
const ELEMENTS = {};
const elOf = c=>ELEMENTS[(c&&c.kind)||'sub'] || ELEMENTS.sub;
const elDur = c=>elOf(c).dur(c);
function elDraw(ctx,W,H,t,c,alpha){ return elOf(c).draw(ctx,W,H,t,c,alpha); }
const elCues = c=>elOf(c).cues(c);
