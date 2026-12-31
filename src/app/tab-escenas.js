
// ---------- PESTAÑAS INTROS Y ESCENAS + PANTALLAS FINALES ----------
makeKit({tab:'intros', kinds:['intro','stinger','empezando','vuelvo','findirecto','cuenta','tunel','tunelv','parallax'],
  extra:[{label:'Exportar MP4 (bucle del túnel)', show:c=>c.kind==='tunel', run:K=>tnExportMP4(K)}],   // v4.6: además del MOV / ProRes / WebM de «Exportar»
  info:c=>c.kind==='tunel'?'«Exportar» = MOV, ProRes o WebM (elige el formato abajo). «Exportar MP4 (bucle del túnel)» = MP4 normal. Para OBS: «Descargar para OBS» con «Siempre visible».':
    c.kind==='tunelv'?'Exporta con transparencia (MOV, ProRes o WebM) y pon tu clip DEBAJO en Premiere u OBS. Con pantalla verde, el hueco sale verde.':
    c.kind==='stinger'?`Fotograma de corte: ${(elDur(c)/2).toFixed(2)} s (el número va en el nombre del archivo). En OBS: Transición "Stinger", punto de transición = ese tiempo en milisegundos (${Math.round(elDur(c)/2*1000)} ms).`:
    c.kind==='parallax'?'Capa 1 · cielo al fondo → Capa 2 · montañas → Capa 3 · árbol con transparencia. Prueba De lado a lado.':
    ['empezando','vuelvo','findirecto'].includes(c.kind)?'Bucle sin cortes: el último fotograma enlaza con el primero. En OBS marca "Siempre visible"; para Premiere exporta un bucle y repítelo.':''});
makeKit({tab:'finales', kinds:['endscreen','gracias'],
  info:c=>c.kind==='endscreen'?'En YouTube Studio → Pantalla final → plantilla "2 videos y 1 suscribirse": coloca los elementos sobre los huecos (las guías azules de la vista previa no salen en el video).':''});

// v4.6: el túnel en MP4 (es opaco: no necesita transparencia). Bucle perfecto: dura exactamente el bucle
function tnExportMP4(K){ const st=K.state(), c0=K.cfg(), [W,H]=K.dims(c0), fps=+st.exp.fps;
  run(`${K.fname(c0)}_${W}x${H}_${fps}fps_fondo.mp4`, async name=>{ await K.loadAssets(); const j=K.job('alpha'), D=elDur(j.cfg);
    const blob=await renderVideo(name,[{job:j,t0:0,D}],D,'mp4',frameProg('Codificando '),{dims:[W,H],fps}); if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliver(name,blob); }); }
