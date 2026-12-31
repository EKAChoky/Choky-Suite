
// ---------- PESTAÑA CONTADOR ----------
// Mismos grupos y textos que "Contador animado": Valores, Animación, Texto, Efectos, Sonido (+ Modo MrBeast, efectos finales, icono y pista).
{
  const isT=c=>c.tipo==='time', rng=(k,label,min,max,step,unit)=>({k,t:'range',label,min,max,step:step||1,unit:unit||''});
  ELEMENTS.contador.fields = [
    {k:'_v',t:'h',label:'Valores'},
    {k:'tipo',t:'select',label:'Tipo',opts:[['time','Tiempo'],['dist','Distancia'],['num','Número']],rerender:true},
    {k:'desde',t:'text',label:'Desde'},{k:'hasta',t:'text',label:'Hasta'},
    {k:'formato',t:'select',label:'Formato',opts:[['auto','Auto (MM:SS / H:MM:SS)'],['hms','HH:MM:SS'],['ms','MM:SS'],['s','Solo segundos'],['msc','MM:SS.cc'],['hmsc','HH:MM:SS.cc'],['dhms','Días + HH:MM:SS'],['txt','1h 05m 03s']],show:isT},
    {k:'unidad',t:'select',label:'Unidad',opts:[['km','km'],['m','m'],['mi','mi'],['ft','ft'],['yd','yd'],['','(ninguna)']],show:c=>c.tipo==='dist'},
    {k:'dec',t:'number',label:'Decimales',min:0,max:4,show:c=>!isT(c)},
    {k:'sep',t:'select',label:'Separador de miles',opts:[['dot','1.000 (punto)'],['space','1 000 (espacio)'],['none','1000 (ninguno)']],show:c=>!isT(c)},
    {k:'pre',t:'text',label:'Prefijo (ej. $)'},{k:'suf',t:'text',label:'Sufijo (ej. pts)'},{k:'titulo',t:'text',label:'Título arriba'},{k:'fin',t:'text',label:'Texto al final (ej. ¡YA!)'},
    {k:'_a',t:'h',label:'Animación'},
    {k:'real',t:'check',label:'Tiempo real (05:00 tarda 5 minutos de verdad)',show:isT,rerender:true},
    {k:'dur',t:'number',label:'Duración (s)',min:0,step:0.1,show:c=>!(isT(c)&&c.real)},
    {k:'ease',t:'select',label:'Curva',opts:[['lin','Lineal'],['out','Frena al final'],['inout','Suave inicio y fin'],['in','Acelera'],['back','Rebote al final']],show:c=>!c.mrbeast},
    {k:'delay',t:'number',label:'Retraso (s)',min:0,step:0.1},{k:'loop',t:'check',label:'Repetir'},
    rng('pop','Pop al cambiar',0,30,1,' %'),{k:'blink',t:'check',label:'Parpadeo aviso'},rng('shake','Sacudida final',0,60),
    {k:'hold',t:'number',label:'Mantener al final (s, en los videos)',min:0,step:0.5},
    {k:'_m',t:'h',label:'Modo MrBeast y efectos finales'},
    {k:'finishBurst',t:'check',label:'Celebración con estelas de luz',hint:'Usa al menos un segundo de pausa final para ver la celebración.',rerender:true},
    {...rng('finishTime','Duración de la celebración',.4,3,.1,' s'),show:c=>c.finishBurst},
    {...rng('finishPower','Intensidad de luz',10,100,5,' %'),show:c=>c.finishBurst},
    {k:'finishColor',t:'tcol',label:'Color de las estelas',autoColor:c=>themeFor(c,true)?.flash||'#FFD786',show:c=>c.finishBurst},
    {k:'mrbeast',t:'check',label:'Modo MrBeast: corre y frena al final, tics que se aceleran y suben de tono, ¡TIN! con destello, golpe y sacudida',rerender:true},
    {k:'mrbConfetti',t:'check',label:'Confeti en el final MrBeast',show:c=>c.mrbeast},
    {k:'fx_glitch',t:'check',label:'Final: estallido glitch'},{k:'fx_flash',t:'check',label:'Final: destello'},{k:'fx_sweep',t:'check',label:'Final: brillo que cruza el texto'},
    {k:'fx_confetti',t:'check',label:'Final: confeti'},{k:'fx_sparks',t:'check',label:'Final: chispas'},{k:'fx_punch',t:'check',label:'Final: golpe de escala'},{k:'fx_color',t:'check',label:'Final: cambio de color',rerender:true},
    {k:'endColor',t:'color',label:'Color final',show:c=>c.fx_color},{k:'fx_wave',t:'check',label:'Final: onda de choque'},
    {k:'_p',t:'h',label:'Premium (MrBeast Pro)'},
    {k:'pro3d',t:'check',label:'3D pro: extrusión con luz, degradado y bisel (usa el color y la profundidad de «Extrusión 3D»)'},
    {k:'innerGlow',t:'check',label:'Brillo interior en los dígitos',rerender:true},{k:'igColor',t:'color',label:'Color del brillo interior',show:c=>c.innerGlow},
    {k:'sweepIdle',t:'check',label:'Brillo que recorre los dígitos (cada pocos segundos)'},
    {k:'mblur',t:'check',label:'Desenfoque de movimiento cuando los dígitos van muy rápido'},
    {k:'roll',t:'check',label:'Dígitos que ruedan (tragaperras / cuentakilómetros)'},
    {k:'camZoom',t:'check',label:'Zoom de cámara: se acerca al final y golpe al terminar'},
    {k:'_i',t:'h',label:'Icono y pista'},
    {k:'icon',t:'select',label:'Icono junto al número',opts:[['none','Ninguno'],['ball','Balón'],['target','Diana'],['flag','Bandera de meta'],['trophy','Trofeo'],['clock','Reloj'],['custom','Mi PNG']],rerender:true},
    {k:'img_icon',t:'image',label:'Tu icono (PNG)',show:c=>c.icon==='custom',maxPx:512},
    {k:'iconSide',t:'select',label:'Lado del icono',opts:[['l','Izquierda'],['r','Derecha']],show:c=>c.icon!=='none'},{k:'iconColor',t:'color',label:'Color del icono',show:c=>c.icon!=='none'&&c.icon!=='custom'},
    {k:'track',t:'check',label:'Pista de distancia (línea con un marcador del principio al final)'},
    {k:'_t',t:'h',label:'Texto'},
    {k:'fuente',t:'select',label:'Fuente',opts:CNT_FONTS.map(f=>[f,f])},{k:'fontFile',t:'fontfile',label:'Subir fuente'},
    {k:'peso',t:'select',label:'Grosor',opts:[['400','400'],['700','700'],['900','900']]},
    rng('tam','Tamaño',5,70,1,' %'),rng('esp','Espaciado',-20,60,1,' %'),rng('skew','Inclinación',-25,25,1,'°'),
    {k:'mono',t:'check',label:'Dígitos fijos (el número no baila)'},{k:'c1',t:'color',label:'Color'},{k:'gradOn',t:'check',label:'Degradado',rerender:true},{k:'c2',t:'color',label:'Color 2 del degradado',show:c=>c.gradOn},
    {k:'warnOn',t:'check',label:'Aviso final (cambia de color al final)',rerender:true},{k:'warnColor',t:'color',label:'Color del aviso',show:c=>c.warnOn},{k:'warnSec',t:'number',label:'Cuando falten (unidades)',min:0,show:c=>c.warnOn},
    {k:'_e',t:'h',label:'Efectos'},
    {k:'shOn',t:'check',label:'Sombra',rerender:true},{k:'shColor',t:'color',label:'Color de la sombra',show:c=>c.shOn},rng('shA','Opacidad',0,100,1,' %'),rng('shBlur','Desenfoque',0,80),rng('shX','Distancia X',-60,60),rng('shY','Distancia Y',-60,60),
    {k:'stOn',t:'check',label:'Contorno',rerender:true},{k:'stColor',t:'color',label:'Color del contorno',show:c=>c.stOn},rng('stW','Grosor del contorno',1,30),
    {k:'glOn',t:'check',label:'Brillo (glow)',rerender:true},{k:'glColor',t:'color',label:'Color del brillo',show:c=>c.glOn},rng('glBlur','Intensidad',5,120),{k:'glPulse',t:'check',label:'Pulso al cambiar',show:c=>c.glOn},
    {k:'exOn',t:'check',label:'Extrusión 3D',rerender:true},{k:'exColor',t:'color',label:'Color de la extrusión',show:c=>c.exOn},rng('exD','Profundidad',2,40),
    {k:'rgbOn',t:'check',label:'Glitch RGB',rerender:true},rng('rgbA','Separación',1,30),{k:'rgbJump',t:'check',label:'Salto al cambiar',show:c=>c.rgbOn},
    {k:'boxOn',t:'check',label:'Caja detrás',rerender:true},{k:'boxColor',t:'color',label:'Color de la caja',show:c=>c.boxOn},rng('boxA','Opacidad de la caja',0,100,1,' %'),rng('boxR','Esquinas',0,50,1,' %'),
    {k:'progT',t:'select',label:'Progreso',opts:[['none','Ninguno'],['bar','Barra'],['ring','Anillo']]},
    {k:'tick',t:'select',label:'Tic',opts:CNT_TICKS,rerender:true},{k:'f_tick',t:'audio',label:'Archivo tic',sets:'tick',show:c=>c.tick==='custom'},
    {k:'tickW',t:'select',label:'Tic en aviso',opts:[['same','(igual que el tic)'],...CNT_TICKS]},
    {k:'tickEvery',t:'number',label:'Sonar cada (0 = automático)',min:0,step:'any'},
    {k:'endS',t:'select',label:'Al terminar',opts:CNT_ENDS,rerender:true},{k:'f_end',t:'audio',label:'Archivo final',sets:'endS',show:c=>c.endS==='custom'},
    rng('vol','Volumen',0,100,1,' %'),
    {k:'_c',t:'h',label:'Hora real (OBS)'},
    {k:'clock',t:'check',label:'Hasta una hora: en OBS cuenta hasta la hora del PC (y en la vista previa)',rerender:true},{k:'clockAt',t:'text',label:'Hora (ej. 20:00)',show:c=>c.clock}
  ];
  ELEMENTS.contador.noSoundPanel = true;
  // v4.3: ajustes rápidos (botones arriba del formulario). CNT_PRO_OFF limpia lo que no use cada uno.
  const CNT_PRO_OFF = {finishBurst:false,pro3d:false, innerGlow:false, sweepIdle:false, mblur:false, roll:false, camZoom:false, fx_wave:false, fx_glitch:false, fx_flash:false, fx_sweep:false, fx_confetti:false,
    fx_sparks:false, fx_punch:false, fx_color:false, track:false, icon:'none', titulo:'', fin:'', pre:'', suf:'', clock:false, loop:false, delay:0, warnOn:false, mrbeast:false, gradOn:false, progT:'none'};
  const MRB_LOOK = {fuente:'Luckiest Guy', peso:'400', c1:'#FFFFFF', gradOn:true, c2:'#FFE066', stOn:true, stColor:'#111111', stW:9, exOn:true, pro3d:true, exColor:'#C0182F', exD:16,
    shOn:true, shColor:'#000000', shA:65, shBlur:26, shX:0, shY:14, glOn:true, glColor:'#FFC93C', glBlur:46, glPulse:true, innerGlow:true, igColor:'#FFF6C8', sweepIdle:true, mblur:true, roll:true,
    camZoom:true, fx_wave:true, fx_flash:true, fx_sparks:true, fx_punch:true, mrbConfetti:true, pop:10, shake:30, tam:34, esp:2, mono:true, tick:'click', tickW:'same', endS:'tin', vol:70, hold:2.5};
  const CNT_PRESETS = [
    ['★ MrBeast distancia (0 → 1000 yd)', Object.assign({},MRB_LOOK,{tipo:'dist', desde:'0', hasta:'1000', unidad:'yd', dec:0, sep:'dot', dur:6, mrbeast:true, icon:'flag', iconSide:'l', track:true, fin:'¡1.000 YARDAS!', tickEvery:10, tam:25})],
    ['★ Cuenta atrás 10 s', Object.assign({},MRB_LOOK,{tipo:'time', desde:'10', hasta:'0', formato:'s', real:true, ease:'lin', mrbeast:false, roll:true, mblur:false, warnOn:true, warnColor:'#FF3B2F', warnSec:3, blink:false,
      titulo:'EMPIEZA EN', fin:'¡YA!', tick:'tictac', tickW:'beep', endS:'tin', tam:40})],
    ['★ Contador de dinero $', Object.assign({},MRB_LOOK,{tipo:'num', desde:'0', hasta:'10000', pre:'$', dec:0, sep:'dot', dur:5, mrbeast:true, c1:'#FFFFFF', c2:'#9DFF6B', exColor:'#0E7A35', glColor:'#7CFF4F', igColor:'#E9FFD6',
      tick:'coin', endS:'tada', fin:'', icon:'none', track:false, tam:28})],
    ['★ Récord', Object.assign({},MRB_LOOK,{tipo:'num', desde:'0', hasta:'9999', dec:0, sep:'dot', dur:4.5, mrbeast:true, titulo:'NUEVO RÉCORD', fin:'¡NUEVO RÉCORD!', icon:'trophy', iconSide:'l', fx_color:true, endColor:'#FFD23F',
      exColor:'#6A1FB0', glColor:'#C79BFF', tick:'blip', endS:'tin', tam:28})]
  ];
  makeKit({tab:'contador', kinds:['contador'],
    tools:[...CNT_PRESETS.map(([label,o])=>({label, run:K=>{ K.setFields(Object.assign({},CNT_PRO_OFF,o)); replay(); }})),
      {label:'⇅ Invertir', run:K=>{ const c=K.cfg(); K.setFields({desde:c.hasta, hasta:c.desde}); replay(); }},
      {label:'⛶ Pantalla completa', run:()=>{ try{ document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen().catch(()=>{}); }catch(e){} }}],
    warn(c){ const m=[]; if(!cntValid(c,c.desde)) m.push('"Desde" no se entiende.'); if(!cntValid(c,c.hasta)) m.push('"Hasta" no se entiende.');
      if(m.length) m.push(c.tipo==='time'?'Acepta 1:30:00, 05:00, 90 (segundos), 1.5h, 2h 30m, 45m o 30s.':'Escribe un número (puede llevar decimales).');
      const D=cntPlan(c).total/1000; if(D>600) m.push(`Este contador dura ${Math.round(D/60)} min: el video será muy grande. Para el directo usa OBS ("Siempre visible") o exporta a 30 fps.`); return m.join(' '); },
    info(c){ const ts=cntTickStep(c); return `Sonar cada: ${(+c.tickEvery>0?'':'auto: ')}cada ${ts.toLocaleString('es')} · dura ${(cntPlan(c).total/1000).toFixed(1)} s (con ${CNT_HOLD(c)} s al final)` + (c.tipo==='time'?' · Teclas: Espacio iniciar/pausar, R reiniciar, F pantalla completa':''); }
  });
  addEventListener('keydown',e=>{ if(curTab!=='contador'||e.ctrlKey||e.altKey||e.metaKey) return; if(e.target.closest&&e.target.closest('input,textarea,select,button,[contenteditable]')) return;
    if(e.key==='r'||e.key==='R'){ e.preventDefault(); replay(); } else if(e.key==='f'||e.key==='F'){ e.preventDefault(); try{ document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen().catch(()=>{}); }catch(err){} } });
}
