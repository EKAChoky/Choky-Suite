// ---------- v4.9: 3D DE VERDAD PARA LOS ELEMENTOS (WebGL, sin librerías) ----------
// gl3dDraw pinta una imagen (el elemento ya dibujado) como una tarjeta en 3D con perspectiva real: giro en X/Y/Z, distancia y
// GROSOR (capas por detrás más oscuras = el canto de la tarjeta). Lo usan el «Giro 3D» de la biblioteca de animaciones y la
// opción «3D» de Diseño (inclinación con profundidad, perspectiva tipo créditos de película, giro suave). Va también en los
// .html de OBS. Sin WebGL devuelve false y el elemento se dibuja plano (nunca falla).
const GL3D = {cv:null, gl:null, prog:null, tex:null, buf:null, ok:null};
function gl3dInit(W,H){ if(GL3D.ok===false) return null;
  if(!GL3D.cv){ try{ GL3D.cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):Object.assign(document.createElement('canvas'),{width:W,height:H});
      const gl=GL3D.cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:true,preserveDrawingBuffer:true}); if(!gl) throw new Error('sin WebGL');
      const sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;uniform mat4 M;uniform vec2 S;uniform vec2 H;uniform float Z;uniform float F;varying vec2 v;'+
        'void main(){ v=a; vec4 q=M*vec4((a.x-0.5)*S.x,(a.y-0.5)*S.y,Z,1.0); float w=F/(F+q.z); vec2 s=(q.xy*w+H.xy)/H.xy-1.0; gl_Position=vec4(s.x,-s.y,0.0,1.0); }'));
      gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D T;uniform float K;uniform float A;varying vec2 v;void main(){ vec4 c=texture2D(T,v); gl_FragColor=vec4(c.rgb*K,c.a)*A; }'));
      gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error('programa');
      GL3D.gl=gl; GL3D.prog=p; GL3D.buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,GL3D.buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
      GL3D.tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,GL3D.tex); [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); GL3D.ok=true; }
    catch(e){ GL3D.ok=false; return null; } }
  if(GL3D.cv.width!==W||GL3D.cv.height!==H){ GL3D.cv.width=W; GL3D.cv.height=H; } return GL3D.gl; }
// matriz: giro X → Y → Z alrededor del centro de la tarjeta (columna, como WebGL)
function gl3dMat(rx,ry,rz){ const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
  const X=[1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,0,1], Y=[cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, 0,0,0,1], Zm=[cz,sz,0,0, -sz,cz,0,0, 0,0,1,0, 0,0,0,1];
  const mul=(a,b)=>{ const o=new Array(16).fill(0); for(let c=0;c<4;c++) for(let r=0;r<4;r++) for(let k=0;k<4;k++) o[c*4+r]+=a[k*4+r]*b[c*4+k]; return o; }; return mul(Zm,mul(Y,X)); }
// src: lienzo con el elemento (W×H, el mismo tamaño que ctx). r = rectángulo de la tarjeta {x,y,w,h} en src. o = {rx,ry,rz (rad), depth (px de grosor), dist, alpha}
function gl3dDraw(ctx,src,W,H,r,o){ const gl=gl3dInit(W,H); if(!gl) return false; o=o||{};
  gl.viewport(0,0,W,H); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(GL3D.prog);
  gl.bindTexture(gl.TEXTURE_2D,GL3D.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  const L=n=>gl.getUniformLocation(GL3D.prog,n), a=gl.getAttribLocation(GL3D.prog,'a'); gl.bindBuffer(gl.ARRAY_BUFFER,GL3D.buf); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  // la tarjeta usa SOLO su rectángulo de la textura: se pasa todo el lienzo y se coloca para que ese rectángulo quede en su sitio
  const cx=r.x+r.w/2, cy=r.y+r.h/2; gl.uniformMatrix4fv(L('M'),false,new Float32Array(gl3dMat(o.rx||0,o.ry||0,o.rz||0)));
  gl.uniform2f(L('S'),W,H); gl.uniform2f(L('H'),W/2,H/2); gl.uniform1f(L('F'),o.dist||Math.max(W,H)*1.6); gl.uniform1f(L('A'),o.alpha??1);
  // el centro de giro es el de la tarjeta: se desplaza el lienzo entero (-cx,-cy) antes y (+cx,+cy) después, con una matriz extra en el vértice
  const M=gl3dMat(o.rx||0,o.ry||0,o.rz||0), dx=W/2-cx, dy=H/2-cy;
  // M · T(dx,dy) y luego T(-dx,-dy) en pantalla: se meten en la matriz
  const T=[1,0,0,0, 0,1,0,0, 0,0,1,0, dx,dy,0,1], mul=(p,q)=>{ const out=new Array(16).fill(0); for(let c=0;c<4;c++) for(let rr=0;rr<4;rr++) for(let k=0;k<4;k++) out[c*4+rr]+=p[k*4+rr]*q[c*4+k]; return out; };
  const Ti=[1,0,0,0, 0,1,0,0, 0,0,1,0, -dx,-dy,0,1]; const MM=mul(Ti,mul(M,T)); gl.uniformMatrix4fv(L('M'),false,new Float32Array(MM));
  const n=Math.round(clamp(o.depth||0,0,80)/2); for(let i=n;i>=0;i--){ gl.uniform1f(L('Z'),i*2); gl.uniform1f(L('K'),i?0.45+0.2*(1-i/Math.max(1,n)):1); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
  ctx.save(); (ctx.__devSet||ctx.setTransform.bind(ctx))(1,0,0,1,0,0); ctx.drawImage(GL3D.cv,0,0,ctx.canvas.width,ctx.canvas.height); ctx.restore(); return true; }
// opción «3D» de Diseño (todas las pestañas del kit): ángulos en el instante t
const D3_MODES = [['none','Sin 3D'],['flip','Gira en 3D al entrar'],['tilt','Inclinación con profundidad (tarjeta con grosor)'],['persp','Perspectiva tipo créditos de película'],['spin','Giro suave en 3D'],['float','Flotando en 3D']];
function d3Angles(c,t){ const m=c.d3||'none', k=clamp((+c.d3Int||100)/100,0,2);
  if(m==='flip'){ const e=easeOutBack(clamp(t/0.8)); return {rx:(1-e)*0.25, ry:(1-e)*Math.PI*0.55+0.06*k*Math.sin(t*0.9), rz:0, depth:12*k}; }
  if(m==='tilt') return {rx:-0.12*k, ry:0.32*k+0.05*Math.sin(t*0.9), rz:0, depth:16*k};
  if(m==='persp') return {rx:0.95*Math.min(1,k), ry:0, rz:0, depth:0, full:true};
  if(m==='spin') return {rx:0.08*k*Math.sin(t*0.7), ry:0.45*k*Math.sin(t*1.1), rz:0, depth:10*k};
  if(m==='float') return {rx:0.16*k*Math.sin(t*0.8), ry:0.22*k*Math.sin(t*0.6+1), rz:0.03*k*Math.sin(t*0.5), depth:12*k};
  return null; }
