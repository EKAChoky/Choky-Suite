
// ---------- PESTAÑAS INTROS Y ESCENAS + PANTALLAS FINALES ----------
makeKit({tab:'intros', kinds:['intro','stinger','empezando','vuelvo','findirecto','cuenta'],
  info:c=>c.kind==='stinger'?`Fotograma de corte: ${(elDur(c)/2).toFixed(2)} s (el número va en el nombre del archivo). En OBS: Transición "Stinger", punto de transición = ese tiempo en milisegundos (${Math.round(elDur(c)/2*1000)} ms).`:
    ['empezando','vuelvo','findirecto'].includes(c.kind)?'Bucle sin cortes: el último fotograma enlaza con el primero. En OBS marca "Siempre visible"; para Premiere exporta un bucle y repítelo.':''});
makeKit({tab:'finales', kinds:['endscreen','gracias'],
  info:c=>c.kind==='endscreen'?'En YouTube Studio → Pantalla final → plantilla "2 vídeos y 1 suscribirse": coloca los elementos sobre los huecos (las guías azules de la vista previa no salen en el vídeo).':''});
