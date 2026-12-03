
// ---------- PESTAÑA QR ----------
function qrCenterURL(c){ if(c.center==='upload') return assetGet(c.img_center)||'';
  if(c.center==='photo') return photoURL||'';
  if(c.center==='mascot'){ if(mascotSrc()==='propia') return assetGet(profile.mascot); const cv2=document.createElement('canvas'); cv2.width=cv2.height=256; const x=cv2.getContext('2d');
    x.fillStyle=qrColors(c).bg; x.fillRect(0,0,256,256); if(mascotImg){ x.translate(128,236); drawMascot(x,0,0,212,0.5,'head'); } else { x.translate(128,250); drawMascot(x,0,0,240,0.5,'head'); } return cv2.toDataURL('image/png'); }
  return ''; }
makeKit({tab:'qr', kinds:['qr'],
  warn(c){ const cols=qrColors(c), m=[];
    if(cols.ratio<4.5) m.push(`Poco contraste (${cols.ratio.toFixed(1)}:1): algunos celulares no lo leerán. Usa colores más oscuros sobre el fondo claro.`);
    if(c.invert) m.push('Invertido: no todos los celulares leen QR claros sobre oscuro. Pruébalo con tu celular antes de usarlo.');
    if(c.center!=='none' && c.centerSize==='l') m.push('Imagen grande: sigue siendo legible (corrección H), pero la mediana es más segura.');
    return m.join(' '); },
  extra:[
    {label:'PNG del QR (2048 px, fondo blanco)', run:(K,c)=>run(`${K.fname(c)}_2048.png`, async n=>{ const oc=new OffscreenCanvas(2048,2048); qrStill(oc.getContext('2d'),2048,c,false); await deliver(n, await oc.convertToBlob({type:'image/png'})); })},
    {label:'PNG del QR (transparente)', run:(K,c)=>run(`${K.fname(c)}_2048_transparente.png`, async n=>{ const oc=new OffscreenCanvas(2048,2048); qrStill(oc.getContext('2d'),2048,c,true); await deliver(n, await oc.convertToBlob({type:'image/png'})); })},
    {label:'SVG del QR', run:(K,c)=>run(`${K.fname(c)}.svg`, async n=>{ await deliver(n, new Blob([qrSVG(c,qrCenterURL(c))],{type:'image/svg+xml'})); })}
  ]});
