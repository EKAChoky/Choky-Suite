const MOTION_TEMPLATES={
  gaming:{label:'Análisis de juego',theme:'consola',colors:['#101d18','#07110e'],hold:3.5,nodes:[
    ['text','Etiqueta',7,8,44,8,{text:'ANÁLISIS DE JUEGO',size:25,color:'#86e4a1',entrance:'fade'}],
    ['text','Titular',7,20,44,23,{text:'¿Vale la pena volver?',size:66,delay:.15,entrance:'slide'}],
    ['number','Puntuación',7,48,42,22,{value:8.6,decimals:1,suffix:' / 10',size:66,color:'#86e4a1',countEnabled:true,delay:.35}],
    ['text','Veredicto',7,75,43,16,{text:'Un gran combate con espacio para mejorar.',size:30,delay:.65,entrance:'fade'}],
    ['card','Captura del juego',55,13,38,74,{title:'Momento clave',subtitle:'Añade una captura del juego',top:'#204131',bottom:'#10231b',delay:.2,entrance:'wipe'}]
  ]},
  news:{label:'Noticia y contexto',theme:'amarillo',colors:['#27242c','#15151c'],hold:4,nodes:[
    ['text','Sección',8,9,78,8,{text:'ACTUALIDAD  /  EN CONTEXTO',size:25,color:'#ffd166',entrance:'fade'}],
    ['text','Titular',8,22,84,29,{text:'Qué cambia a partir de esta semana',size:67,delay:.15,entrance:'wipe'}],
    ['text','Contexto',8,56,68,18,{text:'Una decisión, dos efectos y la fecha que conviene recordar.',size:37,delay:.45,entrance:'fade'}],
    ['text','Fuente',8,84,82,8,{text:'FUENTE · COMUNICADO OFICIAL',size:21,color:'#ffd166',delay:.7,entrance:'fade'}]
  ]},
  travel:{label:'Destino en ruta',theme:'none',colors:['#0d3138','#0b1c2e'],hold:4,nodes:[
    ['card','Foto del destino',7,12,47,77,{title:'Costa del Pacífico',subtitle:'Sustituye por tu foto de viaje',top:'#24686a',bottom:'#102b39',entrance:'fade'}],
    ['text','Ruta',60,19,33,9,{text:'PARADA  02',size:26,color:'#7fdfd2',delay:.18,entrance:'fade'}],
    ['text','Destino',60,32,33,26,{text:'Un día junto al mar',size:56,delay:.3,entrance:'slide'}],
    ['text','Consejo',60,65,33,20,{text:'Llega temprano. El sendero abre al amanecer.',size:31,delay:.55,entrance:'fade'}]
  ]},
  lesson:{label:'Lección en tres pasos',theme:'none',colors:['#27214b','#15132b'],hold:4,nodes:[
    ['text','Pregunta',7,10,85,21,{text:'Cómo leer una gráfica',size:65,entrance:'slide'}],
    ['text','Paso 1',8,38,84,12,{text:'01   Identifica qué mide cada eje.',size:37,color:'#e2d9ff',delay:.3,entrance:'wipe'}],
    ['text','Paso 2',8,55,84,12,{text:'02   Compara valores con la misma unidad.',size:37,color:'#e2d9ff',delay:.7,entrance:'wipe'}],
    ['text','Paso 3',8,72,84,12,{text:'03   Lee la escala antes de concluir.',size:37,color:'#f2bd9b',delay:1.1,entrance:'wipe'}]
  ]},
  comparison:{label:'Comparación de productos',theme:'none',colors:['#30232e','#151824'],hold:4.2,nodes:[
    ['text','Pregunta',7,7,86,15,{text:'¿Qué opción te conviene?',size:54,entrance:'fade'}],
    ['card','Opción A',7,27,41,62,{title:'Opción A',subtitle:'Ligera y fácil de transportar',top:'#365a6d',bottom:'#132635',delay:.18,entrance:'slide'}],
    ['card','Opción B',52,27,41,62,{title:'Opción B',subtitle:'Mayor capacidad para jornadas largas',top:'#704563',bottom:'#36223b',delay:.4,entrance:'slide'}]
  ]},
  result:{label:'Cifra y conclusión',theme:'none',colors:['#292024','#151518'],hold:4,nodes:[
    ['text','Indicador',8,12,84,11,{text:'RESULTADO  /  TIEMPO DE EDICIÓN',size:27,color:'#ffc394',entrance:'fade'}],
    ['number','Resultado',8,28,50,34,{value:32,suffix:' %',prefix:'−',size:102,color:'#ffb081',countEnabled:true,countDuration:1.1,delay:.25}],
    ['text','Conclusión',59,33,33,29,{text:'Menos tiempo para llegar al primer corte.',size:48,delay:.7,entrance:'fade'}],
    ['text','Base de comparación',8,76,82,12,{text:'Comparación de dos flujos de trabajo sobre el mismo material.',size:28,delay:1,entrance:'fade'}]
  ]}
};

function motionTemplateFields(template){
  const nodes=template.nodes.map(([type,label,x,y,w,h,fields])=>({
    ...motionNode(motionNewId(),type),label,x,y,w,h,...fields
  }));
  return {motion:{version:1,nodes},bgMode:'custom',motionBg1:template.colors[0],motionBg2:template.colors[1],
    tema:THEMES[template.theme]?template.theme:'none',motionMode:'auto',motionHold:template.hold};
}
