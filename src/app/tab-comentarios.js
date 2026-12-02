// ---------- v4.3: PESTAÑA COMENTARIOS (tu Generador de comentarios, ahora animado) ----------
// PNG transparente (con «Recortar al contenido» sale del tamaño del comentario + su sombra), MOV con alfa, MP4, OBS, presets y Lista.
makeKit({tab:'comentarios', kinds:['comentario'],
  tools:[{label:'Copiar imagen (PNG)', run:async K=>{ try{ const c=Object.assign(kitResolve(Object.assign(K.cfg(),{_photo:photo})),{bg:'alpha',_idle:false}); await K.loadAssets();
      const [W,H]=canvasDims('1920',c.aspect||'16:9'), cv=new OffscreenCanvas(W,H), x=cv.getContext('2d'), t=elOf(c).still(c); elDraw(x,W,H,t,c,true);
      const r=cropRect(c,W,H)||{x:0,y:0,w:W,h:H}, o=new OffscreenCanvas(r.w,r.h); o.getContext('2d').drawImage(cv,-r.x,-r.y);
      const b=await o.convertToBlob({type:'image/png'}); await navigator.clipboard.write([new ClipboardItem({'image/png':b})]); say('comentarios_st','Imagen copiada: pégala en OBS, Premiere o donde quieras.'); }
    catch(e){ say('comentarios_st','No se pudo copiar la imagen ('+errTxt(e)+'). Usa «PNG fijo».'); } }}]});
