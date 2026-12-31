// ---------- v4.9: 3D DE VERDAD con three.js (incluido en el programa, sin internet): TEXTO 3D y LOGO 3D ----------
// El contorno de la letra o del logo se saca dibujándolo grande y siguiendo su borde con «marching squares» con precisión de
// subpíxel (sirve con CUALQUIER fuente de la app o instalada, y con tu PNG/SVG), y se extruye con bisel (ExtrudeGeometry).
// Materiales: metal, plástico, neón, cromo y vidrio; luces con sombras; reflejos (entorno «RoomEnvironment»); cámara que gira,
// se acerca u orbita. Se dibuja al tamaño exacto del video (4K incluido) con antialias (MSAA) y fondo transparente.
// Sin three.js (no debería pasar) se dibuja el texto plano con un aviso, nunca falla.
const T3 = {r:null, cv:null, env:null, key:null, floor:null, geo:new Map(), err:''};
// contornos (con agujeros) de lo que pinta paint(x,w,h) en un lienzo w×h: [{outer:[[x,y]…], holes:[[…]]}] en píxeles
function t3Contours(paint,w,h){ const cv=new OffscreenCanvas(w+2,h+2), x=cv.getContext('2d',{willReadFrequently:true}); x.translate(1,1); paint(x,w,h);
  const W=w+2, H=h+2, A=x.getImageData(0,0,W,H).data, a=(i,j)=>A[(j*W+i)*4+3]/255, T=0.5, pts=new Map(), adj=new Map();
  const pt=(k,X,Y)=>{ if(!pts.has(k)) pts.set(k,[X,Y]); return k; }, link=(p,q)=>{ (adj.get(p)||adj.set(p,[]).get(p)).push(q); (adj.get(q)||adj.set(q,[]).get(q)).push(p); };
  const lerpT=(v0,v1)=>v1===v0?0.5:clamp((T-v0)/(v1-v0),0,1);
  for(let j=0;j<H-1;j++) for(let i=0;i<W-1;i++){ const tl=a(i,j), tr=a(i+1,j), br=a(i+1,j+1), bl=a(i,j+1), c=(tl>T?8:0)|(tr>T?4:0)|(br>T?2:0)|(bl>T?1:0); if(c===0||c===15) continue;
    const top=()=>pt('h'+i+','+j,i+lerpT(tl,tr),j), bot=()=>pt('h'+i+','+(j+1),i+lerpT(bl,br),j+1), lef=()=>pt('v'+i+','+j,i,j+lerpT(tl,bl)), rig=()=>pt('v'+(i+1)+','+j,i+1,j+lerpT(tr,br));
    switch(c){ case 1: case 14: link(lef(),bot()); break; case 2: case 13: link(bot(),rig()); break; case 3: case 12: link(lef(),rig()); break; case 4: case 11: link(top(),rig()); break;
      case 6: case 9: link(top(),bot()); break; case 7: case 8: link(lef(),top()); break;
      case 5: link(lef(),top()); link(bot(),rig()); break; case 10: link(top(),rig()); link(lef(),bot()); break; } }
  const seen=new Set(), loops=[];
  for(const s of adj.keys()){ if(seen.has(s)) continue; const L=[]; let p=s, prev=null; while(p&&!seen.has(p)){ seen.add(p); L.push(pts.get(p)); const nb=(adj.get(p)||[]).filter(q=>q!==prev&&!seen.has(q)); prev=p; p=nb[0]; } if(L.length>5) loops.push(L.map(([X,Y])=>[X-1,Y-1])); }
  const area=L=>{ let s=0; for(let i=0;i<L.length;i++){ const [x1,y1]=L[i], [x2,y2]=L[(i+1)%L.length]; s+=x1*y2-x2*y1; } return s/2; };
  const inside=(p,L)=>{ let c=false; for(let i=0,k=L.length-1;i<L.length;k=i++){ const [xi,yi]=L[i], [xk,yk]=L[k]; if((yi>p[1])!==(yk>p[1])&&p[0]<(xk-xi)*(p[1]-yi)/(yk-yi)+xi) c=!c; } return c; };
  // simplificación (Douglas-Peucker) para no tener miles de vértices
  const dp=(L,eps)=>{ if(L.length<8) return L; const keep=new Uint8Array(L.length); keep[0]=keep[L.length-1]=1; const st=[[0,L.length-1]];
    while(st.length){ const [s,e]=st.pop(); let md=0, mi=-1; const [ax,ay]=L[s], [bx,by]=L[e], dx=bx-ax, dy=by-ay, dd=Math.hypot(dx,dy)||1;
      for(let i=s+1;i<e;i++){ const d=Math.abs(dy*L[i][0]-dx*L[i][1]+bx*ay-by*ax)/dd; if(d>md){ md=d; mi=i; } } if(md>eps&&mi>0){ keep[mi]=1; st.push([s,mi],[mi,e]); } } return L.filter((_,i)=>keep[i]); };
  const ls=loops.map(L=>dp(L,0.35)).filter(L=>L.length>=3&&Math.abs(area(L))>4).map(L=>({L,A:Math.abs(area(L))})).sort((p,q)=>q.A-p.A);
  const out=[]; ls.forEach(o=>{ const cont=ls.filter(q=>q!==o&&q.A>o.A&&inside(o.L[0],q.L)); o.depth=cont.length; o.parent=cont.sort((p,q)=>p.A-q.A)[0]; });
  ls.forEach(o=>{ if(o.depth%2===0){ o.shape={outer:o.L,holes:[]}; out.push(o.shape); } }); ls.forEach(o=>{ if(o.depth%2===1&&o.parent&&o.parent.shape) o.parent.shape.holes.push(o.L); });
  return out; }
function t3Geometry(c,kind){ const key=kind+'|'+(kind==='texto3d'?[c.texto,c.font,c.peso]:[c.img_logo3d]).join('|')+'|'+[c.prof,c.bisel].join(','); if(T3.geo.has(key)) return T3.geo.get(key);
  let paint, w, h; const res=420;
  if(kind==='texto3d'){ const txt=String(c.texto||'CHOKY').slice(0,24), F=`${c.peso||900} ${res}px "${c.font||'Rajdhani'}", Inter, sans-serif`, m=new OffscreenCanvas(8,8).getContext('2d'); m.font=F; const tw=Math.ceil(m.measureText(txt).width);
    w=Math.max(8,tw+res*0.3); h=Math.round(res*1.35); paint=(x)=>{ x.font=F; x.fillStyle='#000'; x.textBaseline='middle'; x.textAlign='center'; x.fillText(txt,w/2,h/2); }; }
  else { const im=imgOf(c.img_logo3d); if(!im) return null; const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, s=Math.min(900/iw,900/ih); w=Math.round(iw*s); h=Math.round(ih*s); paint=(x)=>x.drawImage(im,0,0,w,h); }
  const cs=t3Contours(paint,Math.round(w),Math.round(h)); if(!cs.length) return null;
  const S=1/h, toV=([x,y])=>new THREE.Vector2((x-w/2)*S*1.35,-(y-h/2)*S*1.35);
  // El trazador recorre los bucles en ambos sentidos. Las paredes interiores
  // necesitan el sentido opuesto al exterior después de invertir el eje Y.
  const contour=(points,clockwise)=>{
    const path=points.map(toV);
    return THREE.ShapeUtils.isClockWise(path)===clockwise?path:path.reverse();
  };
  const shapes=cs.map(o=>{
    const shape=new THREE.Shape(contour(o.outer,true));
    for(const hole of o.holes) shape.holes.push(new THREE.Path(contour(hole,false)));
    return shape;
  });
  const depth=clamp(+c.prof||30,2,120)/100*0.5, bev=clamp(+(c.bisel??40),0,100)/100;
  const g=new THREE.ExtrudeGeometry(shapes,{depth, bevelEnabled:bev>0, bevelThickness:0.04*bev, bevelSize:0.022*bev, bevelSegments:4, curveSegments:2, steps:1});
  if(kind==='logo3d'){
    // Coordenadas de la imagen antes del centrado, incluido su margen transparente.
    const {position,uv}=g.attributes;
    for(let i=0;i<position.count;i++){
      uv.setXY(i,.5+position.getX(i)*h/(1.35*w),.5+position.getY(i)/1.35);
    }
  }
  g.computeBoundingBox(); const bb=g.boundingBox; g.translate(-(bb.min.x+bb.max.x)/2,-(bb.min.y+bb.max.y)/2,-(bb.min.z+bb.max.z)/2); g.computeVertexNormals(); g.computeBoundingSphere();
  if(T3.geo.size>12){ const k=T3.geo.keys().next().value; T3.geo.get(k)&&T3.geo.get(k).dispose(); T3.geo.delete(k); } T3.geo.set(key,g); return g; }
function t3Mats(c,P,T){ const base=new THREE.Color(c.col3d||(T&&T.flash)||P.acc), side=base.clone().multiplyScalar(0.55), m=c.mat||'metal';
  if(m==='plastico') return [new THREE.MeshPhysicalMaterial({color:base,roughness:0.35,metalness:0,clearcoat:1,clearcoatRoughness:0.15}),new THREE.MeshPhysicalMaterial({color:side,roughness:0.5,clearcoat:0.6})];
  if(m==='neon') return [new THREE.MeshStandardMaterial({color:0xffffff,emissive:base,emissiveIntensity:2.2,roughness:0.4}),new THREE.MeshStandardMaterial({color:side,emissive:base,emissiveIntensity:0.6,roughness:0.6})];
  if(m==='cromo') return [new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:0.06}),new THREE.MeshStandardMaterial({color:base,metalness:1,roughness:0.12})];
  if(m==='vidrio') return [new THREE.MeshPhysicalMaterial({color:base,roughness:0.06,metalness:0,transmission:0.92,thickness:0.4,ior:1.45,transparent:true,opacity:0.95}),new THREE.MeshPhysicalMaterial({color:base,roughness:0.1,transmission:0.8,thickness:0.6,transparent:true,opacity:0.9})];
  return [new THREE.MeshStandardMaterial({color:base,metalness:0.85,roughness:0.28}),new THREE.MeshStandardMaterial({color:side,metalness:0.9,roughness:0.35})]; }
function t3Renderer(W,H){ if(typeof THREE==='undefined'){ T3.err='three.js no está cargado'; return null; }
  if(!T3.r){ try{ T3.cv=new OffscreenCanvas(W,H); T3.r=new THREE.WebGLRenderer({canvas:T3.cv,antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
      T3.r.setClearColor(0x000000,0); T3.r.shadowMap.enabled=true; T3.r.shadowMap.type=THREE.PCFSoftShadowMap; T3.r.toneMapping=THREE.ACESFilmicToneMapping; T3.r.outputColorSpace=THREE.SRGBColorSpace;
      const pm=new THREE.PMREMGenerator(T3.r), room=new THREE.RoomEnvironment();
      try{ T3.env=pm.fromScene(room,0.04).texture; }
      finally{ pm.dispose(); room.dispose(); } }
    catch(e){ T3.err=String(e.message||e); T3.r=null; return null; } }
  if(T3.cv.width!==W||T3.cv.height!==H) T3.r.setSize(W,H,false);
  return T3.r;
}
function t3KeyLight(){
  if(T3.key) return T3.key;
  const key=T3.key=new THREE.DirectionalLight(0xffffff,2.2);
  key.position.set(2.5,3.5,4);
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:0.5,far:20});
  key.shadow.bias=-0.0004;
  key.shadow.radius=4;
  return key;
}
function t3LogoTexture(image){
  if(T3.logoSource===image&&T3.logoMap) return T3.logoMap;
  T3.logoMap?.dispose();
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  const ratio=Math.min(1,1536/Math.max(w,h));
  let source=image;
  if(ratio<1){
    source=new OffscreenCanvas(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)));
    source.getContext('2d').drawImage(image,0,0,source.width,source.height);
  }
  T3.logoSource=image;
  T3.logoMap=new THREE.CanvasTexture(source);
  T3.logoMap.colorSpace=THREE.SRGBColorSpace;
  return T3.logoMap;
}
function t3ReleasePreview(){
  T3.logoMap?.dispose();
  T3.logoSource=T3.logoMap=null;
  for(const geometry of T3.geo.values()) geometry.dispose();
  T3.geo.clear();
  if(T3.key){
    T3.key.shadow.dispose();
    T3.key.shadow.map=T3.key.shadow.mapPass=null;
  }
  if(T3.floor){
    T3.floor.geometry.dispose();
    T3.floor.material.dispose();
    T3.floor=null;
  }
  T3.r?.renderLists.dispose();
  T3.r?.setSize(1,1,false);
}
// fotograma del 3D: escena nueva cada vez (barata) con la geometría en caché
function t3Draw(ctx,W,H,t,c,alpha,kind){ kitClear(ctx,W,H,c,alpha); const D=elDur(c); if(t<0||t>D+1e-6) return;
  const T=themeFor(c,alpha), P=palOf(c), R=t3Renderer(W,H), g=R&&t3Geometry(c,kind);
  if(!R||!g){ ctx.save(); ctx.fillStyle=P.ink||'#FFFFFF'; ctx.font=`900 ${Math.min(W,H)*0.12}px "${c.font||'Rajdhani'}", sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(kind==='logo3d'&&!c.img_logo3d?'Sube tu logo (PNG)':String(c.texto||'CHOKY'),W/2,H/2); if(!R){ ctx.font=`600 ${Math.min(W,H)*0.025}px Inter`; ctx.fillText('3D no disponible: '+T3.err,W/2,H*0.62); } ctx.restore(); return; }
  const scene=new THREE.Scene(); scene.environment=T3.env; const mats=t3Mats(c,P,T);
  const artwork=kind==='logo3d'&&c.originalColors!==false;
  if(artwork){
    mats[0].dispose();
    mats[0]=new THREE.MeshBasicMaterial({map:t3LogoTexture(imgOf(c.img_logo3d)),toneMapped:false,transparent:true,alphaTest:.01});
  }
  const mesh=new THREE.Mesh(g,mats); mesh.castShadow=true; scene.add(mesh);
  const amb=new THREE.HemisphereLight(0xffffff,0x332244,0.5), key=t3KeyLight(), rim=new THREE.DirectionalLight(new THREE.Color((T&&T.outline&&T.outline[0])||P.acc),1.4);
  key.castShadow=c.sombras!==false;
  rim.position.set(-3,1,-2.5); scene.add(amb,key,rim);
  if(c.sombras!==false){ const fl=T3.floor??=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.ShadowMaterial({opacity:0.35})); fl.rotation.x=-Math.PI/2; g.computeBoundingBox(); fl.position.y=g.boundingBox.min.y*1.05-0.02; fl.receiveShadow=true; scene.add(fl); }
  const bs=g.boundingSphere.radius, fov=32, cam=new THREE.PerspectiveCamera(fov,W/H,0.05,100), fit=bs/Math.sin(THREE.MathUtils.degToRad(fov/2))*Math.max(1,(H/W)*1.6)*1.06/clamp(+c.escala3d||100,40,160)*100;
  const e=easeOutBack(clamp(t/0.7)), mv=c.mov3d||'giro', q=t/Math.max(0.1,D);
  mesh.scale.setScalar(Math.max(0.001,e)); let az=0, el=0.12, dist=fit;
  if(mv==='giro'){ mesh.rotation.y=TAU*q*(+c.vueltas||1)+(1-e)*-1.2; }
  else if(mv==='acerca'){ dist=fit*lerp(1.6,1,easeIO(clamp(q*1.4))); mesh.rotation.y=0.25*Math.sin(t*0.8); }
  else if(mv==='orbita'){ az=0.7*Math.sin(TAU*q); el=0.12+0.18*Math.sin(TAU*q*0.5); }
  else { mesh.rotation.y=0.18*Math.sin(t*0.9); mesh.rotation.x=0.05*Math.sin(t*0.7); mesh.position.y=0.04*Math.sin(t*1.3); }
  // Invertir el cuerpo completo al pasar de canto mantiene alineados dibujo y huecos.
  if(artwork&&c.readableBack!==false&&Math.cos(mesh.rotation.y-az)<0) mesh.scale.x*=-1;
  cam.position.set(Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,Math.cos(az)*Math.cos(el)*dist); cam.lookAt(0,0,0);
  try{ R.render(scene,cam); }
  finally{
    mats.forEach(m=>m.dispose());
    // No retener la escena anterior mediante los objetos que se reutilizan.
    scene.remove(key);
    if(T3.floor) scene.remove(T3.floor);
  }
  const out=clamp((t-(D-0.3))/0.3); ctx.save(); (ctx.__devSet||ctx.setTransform.bind(ctx))(1,0,0,1,0,0); ctx.globalAlpha=1-out;
  if(c.mat==='neon'){ ctx.filter=`blur(${Math.round(Math.min(W,H)*0.012)}px)`; ctx.globalCompositeOperation='lighter'; ctx.drawImage(T3.cv,0,0,ctx.canvas.width,ctx.canvas.height); ctx.filter='none'; ctx.globalCompositeOperation='source-over'; }
  ctx.drawImage(T3.cv,0,0,ctx.canvas.width,ctx.canvas.height); ctx.restore(); window.__t3ok=true; }
const T3_FIELDS = [{k:'mat',t:'select',label:'Material',opts:[['metal','Metal'],['plastico','Plástico brillante'],['neon','Neón'],['cromo','Cromo (espejo)'],['vidrio','Vidrio']]},
  {k:'col3d',t:'color',label:'Color (vacío = el del tema)'},{k:'prof',t:'range',label:'Profundidad',min:2,max:120,step:2,unit:' %'},{k:'bisel',t:'range',label:'Bisel',min:0,max:100,step:5,unit:' %'},
  {k:'mov3d',t:'select',label:'Cámara',opts:[['giro','Giro'],['acerca','Acercamiento'],['orbita','Órbita'],['quieto','Quieto (flota)']]},{k:'vueltas',t:'range',label:'Vueltas (giro)',min:0.25,max:3,step:0.25,show:c=>(c.mov3d||'giro')==='giro'},
  {k:'sombras',t:'check',label:'Sombras'},{k:'escala3d',t:'range',label:'Tamaño',min:40,max:160,step:5,unit:' %'},{k:'dur',t:'range',label:'Duración',min:1,max:20,step:0.5,unit:' s'}];
const T3_BASE = {full:true, tab:'efectos', sounds:[['in','Entrada','in','whoosh']], cues:()=>[['in',0.02]], dur:c=>Math.max(1,+c.dur||4), idle:()=>[0,0], still:c=>Math.max(1,+c.dur||4)*0.4,
  noLayout:['card','posV','posH','offX','offY','scale','h_anim','aIn','aOut','aEase','aDir','aInt','aLen','d3','d3Int'], obsHead:()=>{ const s=typeof document!=='undefined'&&document.getElementById('three'); return s?'<script>'+s.textContent+'<\/script>':''; }};
ELEMENTS.texto3d = Object.assign({label:'Texto 3D', hint:'Texto en 3D de verdad (three.js): extruido con bisel, metal, plástico, neón, cromo o vidrio, con luces, sombras y reflejos. Usa las fuentes de la app.',
  defaults:{texto:'CHOKY', peso:900, mat:'metal', col3d:'', prof:30, bisel:40, mov3d:'giro', vueltas:1, sombras:true, escala3d:100, dur:4, font:'Rajdhani', tema:'manada'},
  fields:[{k:'texto',t:'text',label:'Texto'},{k:'peso',t:'select',label:'Grosor de la letra',opts:[[700,'Negrita'],[800,'Extra'],[900,'Máximo']]},...T3_FIELDS],
  draw(ctx,W,H,t,c,alpha){ t3Draw(ctx,W,H,t,c,alpha,'texto3d'); }, name:c=>'Texto3D_'+String(c.texto||'').replace(/[^\w]+/g,'').slice(0,16)}, T3_BASE);
ELEMENTS.logo3d = Object.assign({label:'Logo 3D', hint:'Tu logo (PNG o SVG con fondo transparente) extruido en 3D, con los mismos materiales, luces y cámara que el Texto 3D.',
  defaults:{img_logo3d:'',originalColors:true,readableBack:true, mat:'cromo', col3d:'', prof:24, bisel:50, mov3d:'giro', vueltas:1, sombras:true, escala3d:100, dur:4, tema:'manada'},
  fields:[{k:'img_logo3d',t:'image',label:'Tu logo (PNG / SVG transparente)',maxPx:1200},{k:'originalColors',t:'check',label:'Colores originales en las caras',hint:'El material y el color 3D se aplican a los bordes.'},{k:'readableBack',t:'check',label:'Reverso legible',show:c=>c.originalColors!==false},...T3_FIELDS],
  draw(ctx,W,H,t,c,alpha){ t3Draw(ctx,W,H,t,c,alpha,'logo3d'); }, name:c=>'Logo3D'}, T3_BASE);

// ======================= FONDO CON PARALLAX (capas a distintas profundidades) =======================
// Intros y Escenas: varias capas (las del tema o tus imágenes) a distinta distancia; la cámara se mueve y las cercanas se desplazan
// más que las lejanas (proyección en perspectiva de verdad). Bucle sin saltos. Ligero: va en OBS.
ELEMENTS.parallax = { label:'Fondo con parallax', tab:'intros', full:true, persistable:true,
  hint:'Fondo en capas a distintas profundidades: al moverse la cámara, lo cercano se desplaza más que lo lejano (sensación de 3D). Con las capas del tema o con tus imágenes (de la más lejana a la más cercana). Bucle sin saltos.',
  obsHint:'Marca «Siempre visible».', defaults:{px_mov:'lado', px_vel:100, img_p1:'', img_p2:'', img_p3:'', img_p4:'', tema:'manada', loopLen:12, dur:12},
  fields:[{k:'px_mov',t:'select',label:'Cámara',opts:[['lado','De lado a lado'],['acerca','Se acerca y se aleja'],['circulo','En círculo']]},{k:'px_vel',t:'range',label:'Cuánto se mueve',min:20,max:250,step:5,unit:' %'},
    {k:'img_p1',t:'image',label:'Capa 1 (la más lejana: cielo, fondo)',maxPx:2560},{k:'img_p2',t:'image',label:'Capa 2',maxPx:2560},{k:'img_p3',t:'image',label:'Capa 3',maxPx:2560},{k:'img_p4',t:'image',label:'Capa 4 (la más cercana)',maxPx:2560},
    {k:'loopLen',t:'range',label:'Largo del bucle',min:4,max:30,step:1,unit:' s'}],
  sounds:[], noSoundPanel:true, cues:()=>[], dur:c=>c._persist?Infinity:Math.max(4,+c.loopLen||12), idle:()=>[0,0], still:c=>2,
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const L=Math.max(4,+c.loopLen||12), q=TAU*(((t%L)+L)%L)/L, k=clamp((+c.px_vel||100)/100,0.2,2.5), f=1, u=unitOf(W,H);
    const cam={x:0,y:0,z:0}; if(c.px_mov==='acerca'){ cam.z=0.25*k*(0.5-0.5*Math.cos(q)); cam.x=0.03*k*Math.sin(q); } else if(c.px_mov==='circulo'){ cam.x=0.07*k*Math.cos(q); cam.y=0.045*k*Math.sin(q); } else { cam.x=0.08*k*Math.sin(q); cam.y=0.015*k*Math.sin(2*q); }
    const imgs=[c.img_p1,c.img_p2,c.img_p3,c.img_p4].map(imgOf).filter(Boolean), T=themeFor(c,alpha), P=palOf(c), depths=imgs.length?imgs.map((_,i)=>3.2-i*0.65):[3.2,2.4,1.7,1.15];
    const proj=z=>{ const s=f/(z-cam.z), ex=cam.x*s*W, ey=cam.y*s*W; return {s, ox:-ex, oy:-ey}; };
    // margen: cada capa se agranda lo justo para que nunca se vea el borde con el movimiento máximo
    const marg=z=>{ const zz=Math.max(0.3,z-0.25*k); return 1+2*(0.1*k)*f/zz+0.06; };
    depths.forEach((z,i)=>{ const p=proj(z), s=p.s/(f/z)*marg(z); ctx.save(); ctx.translate(W/2+p.ox,H/2+p.oy); ctx.scale(s,s); ctx.translate(-W/2,-H/2);
      if(imgs.length){ const im=imgs[i], iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, r=Math.max(W/iw,H/ih); ctx.drawImage(im,(W-iw*r)/2,(H-ih*r)/2,iw*r,ih*r); }
      else pxThemeLayer(ctx,W,H,i,T,P,u,q); ctx.restore(); }); },
  name:c=>'FondoParallax' };
// capas del tema (sin imágenes): degradado lejano, colinas/formas, partículas medias y destellos cercanos
function pxThemeLayer(x,W,H,i,T,P,u,q){   /* q = fase del bucle (0…2π): todo se repite exacto */ const ol=(T&&T.outline)||[P.acc,P.acc2||P.acc], g0=(T&&(T.grad2||T.grad))||[[0,'#1a0f2e'],[1,'#3b1f6e']];
  if(i===0){ const g=x.createLinearGradient(0,0,0,H); g0.forEach(([o,col])=>g.addColorStop(o,col)); x.fillStyle=g; x.fillRect(0,0,W,H); return; }
  if(i===1||i===2){ x.fillStyle=rgba(mix(ol[0],'#000000',i===1?0.55:0.35),1); x.beginPath(); x.moveTo(0,H); for(let X=0;X<=W;X+=W/40){ const y=H*(i===1?0.62:0.78)+Math.sin(X/W*TAU*(i+1)+i)*H*0.06+Math.sin(X/W*TAU*5.3+i*2)*H*0.02; x.lineTo(X,y); } x.lineTo(W,H); x.closePath(); x.fill(); return; }
  const sp=T&&(T.particles||[]).find(p=>p.shape&&SHAPES[p.shape]); for(let j=0;j<18;j++){ const X=hr(j,201)*W, Y=hr(j,202)*H*0.85, sz=u*(1.6+2*hr(j,203));
    x.save(); x.translate(X,Y); x.rotate(hr(j,204)*TAU); x.globalAlpha=0.55+0.45*Math.sin(q*3+j); if(sp) SHAPES[sp.shape](x,sz,sp.colors[j%sp.colors.length],{age:0,u:k=>hr(j,k+210),G:{t:0,F:'Inter'}}); else { x.fillStyle=ol[j%ol.length]; star4(x,0,0,9*sz); } x.restore(); } }
