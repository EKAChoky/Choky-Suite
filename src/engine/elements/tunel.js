// ---------- v4.6: FONDO TÚNEL (pestaña Intros y escenas) + RELLENO PARA VERTICAL ----------
// Campos del túnel: los mismos en el panel «Fondo túnel» de todas las pestañas, en el fondo «Túnel animado» de Escenas
// y en el relleno «Túnel» de Stingers. t:'tcol' = color que, vacío, sale del tema (i = cuál; -1 = el fondo).
const TN_FIELDS = [
  {k:'tn_forma',t:'select',label:'Forma',opts:TN_FORMAS,rerender:true},
  {k:'img_tn',t:'image',label:'Tu PNG (silueta con fondo transparente)',maxPx:1024,show:c=>c.tn_forma==='png'},
  {k:'tn_ncol',t:'range',label:'Colores que se alternan',min:2,max:4,step:1,rerender:true},
  {k:'tn_c1',t:'tcol',i:0,label:'Color 1'},{k:'tn_c2',t:'tcol',i:1,label:'Color 2'},
  {k:'tn_c3',t:'tcol',i:2,label:'Color 3',show:c=>+c.tn_ncol>=3},{k:'tn_c4',t:'tcol',i:3,label:'Color 4',show:c=>+c.tn_ncol>=4},
  {k:'tn_base',t:'tcol',i:-1,label:'Fondo y huecos'},
  {k:'tn_anillos',t:'range',label:'Anillos en pantalla',min:4,max:24,step:1},
  {k:'tn_estilo',t:'select',label:'Bandas',opts:[['solid','Rellenas'],['stroke','Solo contorno (líneas)']],show:c=>c.tn_forma!=='png'},
  {k:'tn_grosor',t:'range',label:'Grosor de las bandas (100 % = sin huecos)',min:5,max:100,step:5,unit:' %'},
  {k:'tn_vel',t:'range',label:'Velocidad (anillos por segundo)',min:0,max:3,step:0.05},
  {k:'tn_dir',t:'select',label:'Dirección',opts:[['out','Hacia fuera (nacen en el centro)'],['in','Hacia dentro (se van al centro)']]},
  {k:'tn_giro',t:'range',label:'Giro lento',min:-60,max:60,step:1,unit:'°/s'},
  {k:'tn_espiral',t:'range',label:'Espiral (giro de cada anillo)',min:-30,max:30,step:1,unit:'°'},
  {k:'tn_pulso',t:'check',label:'Pulso (un golpe al ritmo)'},
  {k:'tn_pmodo',t:'select',label:'Ritmo del pulso',opts:[['bpm','BPM'],['ms','Cada X milisegundos']],show:c=>!!c.tn_pulso},
  {k:'tn_bpm',t:'range',label:'BPM',min:40,max:200,step:1,show:c=>!!c.tn_pulso&&c.tn_pmodo!=='ms'},
  {k:'tn_ms',t:'range',label:'Cada',min:150,max:3000,step:10,unit:' ms',show:c=>!!c.tn_pulso&&c.tn_pmodo==='ms'},
  {k:'tn_pfuerza',t:'range',label:'Fuerza del pulso',min:2,max:40,step:1,unit:' %',show:c=>!!c.tn_pulso},
  {k:'tn_cx',t:'range',label:'Centro X (o arrástralo en la vista previa)',min:-50,max:150,step:1,unit:' %'},
  {k:'tn_cy',t:'range',label:'Centro Y',min:-50,max:150,step:1,unit:' %'},
  {k:'tn_brillo',t:'range',label:'Brillo en los bordes y en el centro',min:0,max:100,step:5,unit:' %'},
  {k:'tn_degr',t:'check',label:'Degradado en cada banda (volumen)',show:c=>c.tn_forma!=='png'&&c.tn_estilo!=='stroke'},
  {k:'tn_prof',t:'range',label:'Profundidad (oscurece hacia el centro)',min:0,max:100,step:5,unit:' %'},
  {k:'tn_vin',t:'range',label:'Viñeta',min:0,max:90,step:5,unit:' %'},
  {k:'tn_grano',t:'range',label:'Grano suave',min:0,max:100,step:5,unit:' %'},
  {k:'tn_loop',t:'range',label:'Largo del bucle',min:2,max:30,step:1,unit:' s',rerender:true,noScene:true}];
const tnLoopOf = c=>clamp(Math.round(+c.tn_loop||8),2,30);
const TN_NOLAY = ['card','posV','posH','offX','offY','scale','fxSize','fxGlow','font','h_anim','aIn','aOut','aEase','aDir','aInt','aLen'];
ELEMENTS.tunel = { full:true, tunnel:true, label:'Fondo túnel', tab:'intros', persistable:true,
  hint:'Formas metidas unas dentro de otras que salen del centro sin parar (zoom infinito). Bucle perfecto: el último fotograma enlaza con el primero. Arrastra el centro en la vista previa.',
  obsHint:'Marca "Siempre visible": en OBS se repite sin fin.',
  defaults:{tema:'vice', pos:'c'}, fields:[], sounds:[], noSoundPanel:true,
  dur:c=>c._persist?Infinity:tnLoopOf(c), cues:()=>[], noLayout:TN_NOLAY,
  draw(ctx,W,H,t,c,alpha){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); tnDraw(ctx,W,H,t,c,tnLoopOf(c)); },
  still:c=>tnLoopOf(c)/4, name:c=>`Tunel_${(TN_FORMAS.find(f=>f[0]===c.tn_forma)||['','Forma'])[1].split(' ')[0]}_bucle${tnLoopOf(c)}s` };
// Relleno para vertical: el túnel a los lados y un hueco TRANSPARENTE 9:16 en medio (clip vertical en un video 16:9),
// o al revés para Shorts (túnel arriba y abajo, hueco 16:9 en un video 9:16). El hueco va siempre en el centro del lienzo.
function tnHole(W,H,c){ const k=clamp((+c.huecoTam||100)/100,0.5,1); if(W>=H){ const h=H*k, w=h*9/16; return {x:(W-w)/2,y:(H-h)/2,w,h}; } const w=W*k, h=w*9/16; return {x:(W-w)/2,y:(H-h)/2,w,h}; }
ELEMENTS.tunelv = { full:true, tunnel:true, label:'Relleno para vertical', tab:'intros', persistable:true,
  hint:'El túnel a los lados y un hueco transparente 9:16 en medio para poner un clip vertical en un video horizontal (o al revés, para Shorts). Exporta con transparencia (MOV, ProRes o WebM) y pon tu clip debajo.',
  defaults:{tema:'vice', pos:'c', hueco:'v', huecoTam:100, radio:0, marco:6, colMarco:'', sombraHueco:true, aspect:'16:9'},
  fields:[{k:'hueco',t:'select',label:'Hueco',opts:[['v','Clip vertical 9:16 en un video horizontal 16:9'],['h','Clip horizontal 16:9 en un Short vertical 9:16']],rerender:true},
    {k:'huecoTam',t:'range',label:'Tamaño del hueco',min:50,max:100,step:1,unit:' %'},{k:'radio',t:'range',label:'Esquinas redondeadas',min:0,max:80,step:2,unit:' px'},
    {k:'marco',t:'range',label:'Marco alrededor del hueco',min:0,max:30,step:1,unit:' px'},{k:'colMarco',t:'color',label:'Color del marco (vacío = el del tema)',show:c=>+c.marco>0},
    {k:'sombraHueco',t:'check',label:'Sombra alrededor del hueco'}],
  sounds:[], noSoundPanel:true, dur:c=>c._persist?Infinity:tnLoopOf(c), cues:()=>[], noLayout:TN_NOLAY.concat(['aspect']),
  upgrade:c=>{ c.aspect=c.hueco==='h'?'9:16':'16:9'; },
  draw(ctx,W,H,t,c,alpha){ kitClear(ctx,W,H,c,alpha); const u=Math.min(W,H)/1080, L=tnLayer(W,H,'v'), lx=L.getContext('2d'); tnDraw(lx,W,H,t,c,tnLoopOf(c));
    const b=tnHole(W,H,c), r=clamp(+c.radio||0,0,80)*u, path=()=>{ lx.beginPath(); lx.roundRect(b.x,b.y,b.w,b.h,Math.min(r,b.w/2,b.h/2)); };
    if(c.sombraHueco!==false){ lx.save(); path(); lx.shadowColor='rgba(0,0,0,.6)'; lx.shadowBlur=40*u; lx.fillStyle='#000000'; lx.fill(); lx.restore(); }
    const mw=clamp(+c.marco||0,0,30)*u; if(mw>0){ const {cols}=tnColsOf(c), T=c.tema&&c.tema!=='none'?THEMES[c.tema]:null; lx.save(); path(); lx.lineWidth=mw*2; lx.strokeStyle=c.colMarco||(T&&T.flash)||cols[0];
      lx.shadowColor=lx.strokeStyle; lx.shadowBlur=14*u; lx.stroke(); lx.restore(); }
    lx.save(); lx.globalCompositeOperation='destination-out'; path(); lx.fillStyle='#000000'; lx.fill(); lx.restore();
    ctx.drawImage(L,0,0); },
  still:c=>tnLoopOf(c)/4, name:c=>`RellenoVertical_${c.hueco==='h'?'Short_hueco16x9':'hueco9x16'}_bucle${tnLoopOf(c)}s` };
