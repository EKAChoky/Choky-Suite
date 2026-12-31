const chartPage=document.querySelector('[data-page="charts"]');
const chartSelect=(k,label,opts)=>({k,label,t:'select',opts});
const chartNumber=(k,label,min,max,step)=>({k,label,t:'number',min,max,step});
const chartCheck=(k,label)=>({k,label,t:'check'});
const chartPrimaryFields=[
  chartSelect('chartType','Tipo de gráfico',CHART_TYPES),
  {k:'chartTitle',t:'text',label:'Título',maxLength:100},
  {k:'chartSubtitle',t:'text',label:'Subtítulo',maxLength:100}
];
const chartStyleFields=[
  chartSelect('chartStyle','Estilo',Object.entries(CHART_STYLES).map(([id,s])=>[id,s.label])),
  chartSelect('chartFont','Tipografía',[['style','Del estilo o del tema'],...KIT_FONTS.map(name=>[name,name])]),
  {k:'chartAccent',t:'tcol',label:'Color del gráfico',autoColor:c=>chartPalette(c)[0]},
  {k:'chartInk',t:'tcol',label:'Color de texto',autoColor:c=>chartPrepare(c).ink},
  chartNumber('chartGap','Espaciado (%)',5,85,1),
  chartNumber('chartOutline','Contorno (%)',0,35,1),
  chartNumber('chartShadow','Sombra (%)',0,100,5),
  chartCheck('chartAxes','Ejes'),chartCheck('chartGrid','Cuadrícula'),
  chartCheck('chartLegend','Leyenda circular'),chartCheck('chartValues','Etiquetas de valores'),
  chartCheck('chartPanel','Fondo del gráfico'),
  {k:'chartPanelColor',t:'color',label:'Color del fondo del gráfico',show:c=>c.chartPanel}
];
const chartProceduralBackground=c=>[...STUDIO_THEME_BACKGROUNDS,'brand'].includes(c.bgMode);
const chartBackgroundFields=[
  ...STUDIO_BACKGROUND_FIELDS.map(field=>{
    if(field.k==='bgMode') return {...field,opts:[
      ['none','Transparente'],['solid','Color sólido'],['gradient','Degradado'],['image','Mi imagen'],
      ...STUDIO_BACKGROUNDS.filter(([id])=>[...STUDIO_THEME_BACKGROUNDS,'brand','custom'].includes(id))
    ]};
    if(field.k==='img_motionBg') return {...field,k:'img_chartBackground',maxPx:3840,library:false};
    if(field.k==='motionSpeed') return {...field,show:c=>
      (c.chartBackgroundAnimate&&['scene','theme','brand','credits'].includes(c.bgMode))||
      (c.motionMove&&['image','gradient'].includes(c.bgMode))};
    return field;
  }),
  {...chartSelect('backgroundTheme','Tema del fondo',[]),show:c=>STUDIO_THEME_BACKGROUNDS.includes(c.bgMode)},
  {...chartCheck('chartBackgroundAnimate','Animar fondo'),show:chartProceduralBackground},
  {k:'chartBackgroundOpacity',t:'range',label:'Opacidad del fondo',min:0,max:100,unit:' %',show:c=>c.bgMode!=='none'}
];
const chartPositionFields=[
  chartNumber('chartX','Centro X (%)',0,100,.1),chartNumber('chartY','Centro Y (%)',0,100,.1),
  chartNumber('chartW','Ancho (%)',15,100,.1),chartNumber('chartH','Alto (%)',15,100,.1)
];
const chartFormatFields=[
  chartNumber('chartPrecision','Decimales',0,6,1),
  chartSelect('chartLocale','Formato numérico',[['es','1.234,50'],['en','1,234.50']]),
  chartCheck('chartGrouping','Separar millares')
];
const chartTopField=chartNumber('chartTop','Puestos visibles',1,CHART_LIMIT,1);
const chartMotionFields=[
  chartSelect('chartOrder','Orden',[['sequence','Secuencial'],['together','Simultáneo']]),
  chartNumber('chartDuration','Animación de datos (s)',.05,15,.05),
  chartNumber('chartDelay','Demora inicial (s)',0,10,.05),
  {...chartNumber('chartStagger','Demora entre datos (s)',0,1,.01),show:c=>c.chartOrder==='sequence'},
  chartSelect('aEase','Curva',[['linear','Lineal'],...ANIM_EASE]),
  chartNumber('chartHold','Pausa final (s)',0,15,.05),
  chartSelect('chartEnter','Entrada',CHART_TRANSITIONS),
  {...chartNumber('chartEnterTime','Duración de entrada (s)',.05,3,.05),show:c=>c.chartEnter!=='none'},
  chartSelect('chartExit','Salida',CHART_TRANSITIONS),
  {...chartNumber('chartExitTime','Duración de salida (s)',.05,3,.05),show:c=>c.chartExit!=='none'}
];
ELEMENTS.chartsStudio.fields=[...chartPrimaryFields,...chartStyleFields,...chartBackgroundFields,...chartPositionFields,...chartFormatFields,chartTopField,...chartMotionFields];

let chartSelection=0,chartPending,chartFrameDrag,chartSections=new Set();
const chartCsvFile=document.createElement('input'),chartIconFile=document.createElement('input');
chartCsvFile.type=chartIconFile.type='file';
chartCsvFile.id='chartCsvFile'; chartIconFile.id='chartIconFile';
chartCsvFile.accept='.csv,.tsv,text/csv,text/tab-separated-values';
chartIconFile.accept='image/*';
chartCsvFile.hidden=chartIconFile.hidden=true;
const chartButton=(action,label,disabled=false)=>`<button type="button" data-chart-action="${action}"${disabled?' disabled':''}>${label}</button>`;
const chartNotice=message=>say('chartNotice',message);
const chartScope=()=>projectEditorKey('chokyTab_charts');
const chartSavedRows=()=>chartsKit.state().cfgs.chartsStudio?.chartRows;
const chartSnapshot=()=>({scope:chartScope(),rows:chartSavedRows(),state:chartsKit.state()});
const chartSnapshotCurrent=token=>curTab==='charts'&&chartScope()===token.scope&&chartsKit.state()===token.state;
const chartCanApply=token=>!busy&&chartSnapshotCurrent(token)&&chartSavedRows()===token.rows;
const chartMediaKeys=c=>new Set(chartEntries(c).map(row=>row.asset).filter(Boolean));
async function chartLoadMedia(c){
  for(const key of chartMediaKeys(c)){
    if(!ASSET_IMGS[key]&&assetGet(key)){
      try{ ASSET_IMGS[key]=await loadImg(assetGet(key)); }catch(error){}
    }
  }
  await ensureFont([chartPrepare(c).font]);
}
function chartCheckMedia(c){
  const keys=chartMediaKeys(c);
  if(chartBackgroundMode(c)==='image'&&c.img_chartBackground) keys.add(c.img_chartBackground);
  for(const key of keys) if(!ASSET_IMGS[key]) throw new Error('Falta una imagen del gráfico. Vuelve a añadirla antes de exportar.');
}
const chartsKit=makeKit({
  tab:'charts',kinds:['chartsStudio'],compactThemes:true,videoOnly:true,previewLimit:true,exp:{res:'1920',fps:'30'},
  renderContent:chartEditor,loadMedia:chartLoadMedia,checkMedia:chartCheckMedia,warn:chartWarning,
  attachMedia:c=>{ if(chartFrameDrag?.next&&chartSnapshotCurrent(chartFrameDrag.token)) Object.assign(c,chartFrameDrag.next); }
});
chartPage.append(chartCsvFile,chartIconFile);
function chartEditor(host,c,getConfig,fieldHTML){
  const rows=chartRows(c);
  const palette=chartPalette(c);
  ensureFont([chartPrepare(c).font]);
  chartSelection=rows.length?clamp(chartSelection,0,rows.length-1):-1;
  const fields=list=>list.filter(f=>!f.show||f.show(c)).map(f=>fieldHTML(f,c)).join('');
  const panel=(id,label,content)=>`<details class="editor-section chart-options" data-chart-section="${id}"${chartSections.has(id)?' open':''}><summary>${label}</summary><div class="chart-fields">${content}</div></details>`;
  const type=c.chartType;
  const backgrounds=chartBackgroundFields.map(field=>field.k==='backgroundTheme'?{...field,
    opts:Object.entries(THEMES).filter(([id])=>id!=='none').map(([id,theme])=>[id,theme.label||id])}:field);
  const style=chartStyleFields.filter(f=>{
    if(f.k==='chartLegend') return ['pie','donut'].includes(type);
    if(['chartAxes','chartGrid'].includes(f.k)) return ['horizontal','vertical','compare','rank','line'].includes(type);
    return f.k!=='chartValues'||type!=='number';
  });
  const data=rows.map((row,i)=>{
    const selected=i===chartSelection, label=esc(row.label||'Dato '+(i+1));
    const auto=chartColor(c.chartAccent)||palette[i%palette.length];
    return `<tr data-chart-row="${i}"${selected?' class="chart-selected"':''}>
      <td><button type="button" class="mini" data-chart-select="${i}" aria-pressed="${selected}" aria-label="Seleccionar ${label}">${i+1}</button></td>
      <td><input type="text" data-chart-cell="label" aria-label="Etiqueta ${i+1}" value="${esc(row.label)}" maxlength="80"></td>
      <td><input data-chart-cell="value" aria-label="Valor ${i+1}" value="${row.value}" type="number" step="any" min="-${CHART_MAX_VALUE}" max="${CHART_MAX_VALUE}"></td>
      <td><input type="text" data-chart-cell="unit" aria-label="Unidad ${i+1}" value="${esc(row.unit)}" maxlength="16"></td>
      <td><input data-chart-cell="color" aria-label="Color ${i+1}" value="${row.color||auto}" type="color"></td>
    </tr>`;
  }).join('');
  host.innerHTML=`<div class="chart-content">
    <div class="chart-fields chart-main-fields">${fields(chartPrimaryFields)}${type==='rank'?fields([chartTopField]):''}</div>
    <div class="chart-table-scroll"><table class="chart-table"><thead><tr>
      <th scope="col" aria-label="Fila">#</th><th scope="col">Etiqueta</th><th scope="col">Valor</th><th scope="col">Unidad</th><th scope="col">Color</th>
    </tr></thead><tbody>${data}</tbody></table></div>
    <div class="motion-tools chart-actions">
      ${chartButton('add','Añadir dato',rows.length>=CHART_LIMIT)}${chartButton('csv','Reemplazar con CSV')}
      ${chartButton('copy','Duplicar',chartSelection<0||rows.length>=CHART_LIMIT)}
      ${chartButton('up','Subir',chartSelection<=0)}${chartButton('down','Bajar',chartSelection<0||chartSelection>=rows.length-1)}
      ${chartButton('remove','Quitar',chartSelection<0)}
      <details class="context-help"><summary aria-label="Formato del archivo CSV">?</summary><p>CSV en UTF-8. Incluye etiqueta y valor, con unidad y color hexadecimal opcionales. Puedes separar las columnas con coma, punto y coma o tabulador. Hasta ${CHART_LIMIT} datos.</p></details>
    </div>
    ${panel('row','Imagen y color del dato seleccionado',`<div class="motion-tools chart-actions">${chartButton('icon','Importar imagen',chartSelection<0)}
      ${chartButton('library','Biblioteca',chartSelection<0)}${chartButton('clearIcon','Quitar imagen',!rows[chartSelection]?.asset)}
      ${chartButton('clearColor','Restablecer color',!rows[chartSelection]?.color)}</div>`)}
    ${panel('format','Formato de números',fields(chartFormatFields))}
    ${panel('style','Estilo',fields(style))}
    ${panel('background','Fondo del lienzo',`<div class="motion-tools chart-actions">${chartButton('background','Biblioteca de fondos')}</div>${fields(backgrounds)}`)}
    ${panel('position','Posición y tamaño',fields(chartPositionFields))}
    ${panel('motion','Movimiento',fields(chartMotionFields))}
    <p id="chartNotice" class="status" role="status"></p></div>`;
  for(const section of host.querySelectorAll('[data-chart-section]')) section.addEventListener('toggle',()=>{
    if(section.open) chartSections.add(section.dataset.chartSection);
    else chartSections.delete(section.dataset.chartSection);
  });
}
function chartCommitRows(rows,render=true){
  chartsKit.setFields({chartRows:rows},render);
  if(!render){
    say('charts_warn',chartWarning(chartsKit.cfg()));
    const clear=chartPage.querySelector('[data-chart-action="clearColor"]');
    if(clear) clear.disabled=!rows[chartSelection]?.color;
  }
}
chartPage.addEventListener('input',event=>{
  const cell=event.target.dataset.chartCell;
  if(!cell||busy||event.target.validity.badInput) return;
  const i=Number(event.target.closest('tr').dataset.chartRow), rows=chartRows(chartsKit.cfg());
  if(!rows[i]) return;
  const value=event.target.value;
  rows[i][cell]=cell==='value'?chartNum(value,0,-CHART_MAX_VALUE,CHART_MAX_VALUE):value;
  chartCommitRows(rows,false);
});
chartPage.addEventListener('change',event=>{
  const cell=event.target.dataset.chartCell;
  if(cell==='value'&&!event.target.validity.badInput&&!busy){
    event.target.value=chartNum(event.target.value,0,-CHART_MAX_VALUE,CHART_MAX_VALUE);
  }
  if(event.target.dataset.f==='chartType') chartLoadMedia(chartsKit.cfg());
});
function chartParseCSV(input){
  const text=input.replace(/^\uFEFF/,'');
  // Contar separadores en el primer registro lógico. Una coma decimal no desplaza a tabuladores o punto y coma.
  let quotes=false, delimiter=',', hasSemicolon=false;
  for(const char of text.trimStart()){
    if(char==='"') quotes=!quotes;
    if(quotes) continue;
    if(char==='\t'){ delimiter='\t'; break; }
    if(char===';') hasSemicolon=true;
    if(char==='\r'||char==='\n') break;
  }
  if(delimiter!== '\t'&&hasSemicolon) delimiter=';';
  const records=[];
  let cells=[], value='', state='open';
  const cell=()=>{ cells.push(value.trim()); value=''; state='open'; };
  const row=()=>{
    cell();
    if(cells.some(Boolean)) records.push(cells);
    cells=[];
    if(records.length>CHART_LIMIT+1) throw new Error('El CSV admite hasta '+CHART_LIMIT+' datos.');
  };
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(state==='quoted'){
      if(ch!=='"') value+=ch;
      else if(text[i+1]==='"'){ value+='"'; i++; }
      else state='closed';
    }else if(ch===delimiter) cell();
    else if(ch==='\n'||ch==='\r'){
      if(ch==='\r'&&text[i+1]==='\n') i++;
      row();
    }else if(ch==='"'&&state==='open'&&!value.trim()){ value=''; state='quoted'; }
    else if(state==='open'&&ch!=='"') value+=ch;
    else if(state!=='closed'||ch.trim()) throw new Error('Hay comillas fuera de lugar en el CSV.');
  }
  if(state==='quoted') throw new Error('Hay un campo del CSV sin cerrar.');
  row();
  if(/^(etiqueta|label|nombre|name|categoría|category)$/i.test(records[0]?.[0])&&/^(valor|value)$/i.test(records[0]?.[1])) records.shift();
  if(!records.length||records.length>CHART_LIMIT) throw new Error('El CSV debe incluir entre 1 y '+CHART_LIMIT+' datos.');
  return records.map(([label,number,unit,color,...extra],i)=>{
    const numeric=number?.replace(',','.');
    if(!label||!numeric||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(numeric)||
      !Number.isFinite(+numeric)||Math.abs(+numeric)>CHART_MAX_VALUE||extra.length||(color&&!chartColor(color)))
      throw new Error('Revisa el dato '+(i+1)+'. Columnas: etiqueta, valor, unidad y color hexadecimal opcionales.');
    return {label:chartText(label,80),value:+numeric,unit:chartText(unit,16),color:chartColor(color),asset:''};
  });
}
function chartSetRowImage(index,key){
  const rows=chartRows(chartsKit.cfg());
  if(!rows[index]) throw new Error('Selecciona un dato para añadir la imagen.');
  rows[index].asset=key;
  chartCommitRows(rows);
}
async function chartUseLibrary(item,index=chartSelection,token=chartSnapshot()){
  const url=assetGet(item.asset);
  if(!url) throw new Error('La imagen ya no está disponible en la Biblioteca.');
  const image=await loadImg(url);
  if(!image||image.width*image.height>16e6) throw new Error('Usa una imagen válida de hasta 16 megapíxeles.');
  if(!chartCanApply(token)) throw new Error('El gráfico cambió. Vuelve a elegir la imagen.');
  chartSetRowImage(index,assetPut(shrinkPNG(image,384)));
  await chartsKit.loadAssets();
}
chartPage.addEventListener('click',event=>{
  const select=event.target.closest('[data-chart-select]'),button=event.target.closest('[data-chart-action]');
  if(busy||(!select&&!button)) return;
  if(select){
    chartSelection=Number(select.dataset.chartSelect);
    chartsKit.render();
    chartPage.querySelector(`[data-chart-select="${chartSelection}"]`).focus();
    return;
  }
  const rows=chartRows(chartsKit.cfg()), index=chartSelection, action=button.dataset.chartAction;
  if(action==='csv'||action==='icon'){
    chartPending={...chartSnapshot(),index};
    (action==='csv'?chartCsvFile:chartIconFile).click();
    return;
  }
  if(action==='library'){
    const token=chartSnapshot();
    openCreativePicker('Imagen para el dato',CREATIVE_IMAGES,item=>chartUseLibrary(item,index,token));
    return;
  }
  if(action==='background'){
    const token=chartSnapshot();
    openCreativePicker('Fondo del lienzo',CREATIVE_IMAGES,async item=>{
      if(busy||!chartSnapshotCurrent(token)) throw new Error('El editor cambió. Vuelve a elegir el fondo.');
      chartsKit.setFields(creativeBackgroundPatch(chartsKit,item));
      await chartsKit.loadAssets();
      if(chartSnapshotCurrent(token)) replay();
    },item=>!!(item.asset||item.backdrop));
    return;
  }
  if(action==='add'){
    rows.push({label:'Dato '+(rows.length+1),value:0,unit:rows.at(-1)?.unit||'',color:'',asset:''});
    chartSelection=rows.length-1;
  }else if(!rows[index]) return;
  else if(action==='copy'){ rows.splice(index+1,0,{...rows[index]}); chartSelection++; }
  else if(action==='remove') rows.splice(index,1);
  else if(action==='clearIcon') rows[index].asset='';
  else if(action==='clearColor') rows[index].color='';
  else{
    const next=index+(action==='up'?-1:1);
    if(!rows[next]) return;
    [rows[index],rows[next]]=[rows[next],rows[index]];
    chartSelection=next;
  }
  chartCommitRows(rows);
  const next=chartPage.querySelector(`[data-chart-action="${action}"]:not(:disabled)`)||chartPage.querySelector(`[data-chart-select="${chartSelection}"]`);
  next?.focus();
  if(action==='remove'||action==='clearIcon') assetGC();
});
for(const input of [chartCsvFile,chartIconFile]) input.addEventListener('change',async()=>{
  const file=input.files[0], token=chartPending;
  input.value='';
  if(!file||!token) return;
  try{
    if(input===chartCsvFile){
      if(file.size>128000) throw new Error('El CSV puede ocupar hasta 128 KB.');
      const rows=chartParseCSV(await file.text());
      if(!chartCanApply(token)) throw new Error('El gráfico cambió. Vuelve a elegir el CSV.');
      chartSelection=0;
      chartCommitRows(rows);
      chartNotice(rows.length+' datos importados.');
      assetGC();
    }else{
      if(file.size>12e6) throw new Error('La imagen puede ocupar hasta 12 MB.');
      const image=await readImage(file);
      if(image.width*image.height>16e6) throw new Error('La imagen puede tener hasta 16 megapíxeles.');
      if(!chartCanApply(token)) throw new Error('El gráfico cambió. Vuelve a elegir la imagen.');
      chartSetRowImage(token.index,assetPut(shrinkPNG(image,384)));
      await chartsKit.loadAssets();
    }
  }catch(error){ if(curTab==='charts') chartNotice(errTxt(error)); }
});

const chartCanvas=$('cv'), chartStage=$('stage'), chartEdit=document.createElement('button'), chartFrame=document.createElement('div');
chartEdit.id='editChart';
chartEdit.textContent='Mover y redimensionar';
chartFrame.className='poster-frame-edit chart-frame';
chartFrame.tabIndex=0;
chartFrame.setAttribute('aria-label','Mover con las flechas. Usa más y menos para cambiar el tamaño.');
chartFrame.innerHTML='<span title="Arrastra para cambiar el tamaño"></span>';
chartEdit.hidden=chartFrame.hidden=true;
$('replay').after(chartEdit);
chartStage.append(chartFrame);
let chartEditing=false;
function chartSyncFrame(){
  if(playing||pv||chartStage.matches(':fullscreen')) chartEditing=false;
  chartEdit.setAttribute('aria-pressed',String(chartEditing));
  chartFrame.hidden=!chartEditing;
  if(!chartEditing) return;
  const config=chartsKit.job().cfg, canvas=chartCanvas.getBoundingClientRect(), stage=chartStage.getBoundingClientRect();
  const box=chartBox(config,canvas.width,canvas.height);
  Object.assign(chartFrame.style,{left:canvas.left-stage.left+box.x+'px',top:canvas.top-stage.top+box.y+'px',width:box.w+'px',height:box.h+'px'});
}
chartEdit.onclick=()=>{
  if(busy||pv) return;
  chartEditing=!chartEditing;
  if(chartEditing){
    const timing=chartTiming(chartsKit.cfg()), scrub=$('scrub');
    scrub.max=timing.end;
    scrub.value=timing.ready;
    scrub.dispatchEvent(new Event('input'));
    tt=timing.ready;
  }
  chartSyncFrame();
  if(chartEditing) chartFrame.focus({preventScroll:true});
};
chartFrame.onpointerdown=event=>{
  if(event.button!==0||busy||chartFrameDrag) return;
  const config=chartsKit.cfg(), rect=chartCanvas.getBoundingClientRect();
  chartFrameDrag={pointer:event.pointerId,token:chartSnapshot(),config,rect,x:event.clientX,y:event.clientY,resize:event.target!==chartFrame};
  chartFrame.setPointerCapture(event.pointerId);
};
function chartTransform(c,dx,dy,resize){
  const round=(value,min,max)=>clamp(Math.round(value*10)/10,min,max);
  if(!resize) return {chartX:round(c.chartX+dx,0,100),chartY:round(c.chartY+dy,0,100)};
  const chartW=round(c.chartW+dx,15,100), chartH=round(c.chartH+dy,15,100);
  return {chartW,chartH,chartX:round(c.chartX+(chartW-c.chartW)/2,0,100),chartY:round(c.chartY+(chartH-c.chartH)/2,0,100)};
}
chartFrame.onpointermove=event=>{
  const drag=chartFrameDrag;
  if(!drag||drag.pointer!==event.pointerId||!chartEditing||!chartCanApply(drag.token)) return;
  drag.next=chartTransform(drag.config,100*(event.clientX-drag.x)/drag.rect.width,100*(event.clientY-drag.y)/drag.rect.height,drag.resize);
  chartsKit.dirty=true;
  chartSyncFrame();
};
function chartFinishDrag(event){
  const drag=chartFrameDrag;
  if(!drag||drag.pointer!==event.pointerId) return;
  chartFrameDrag=null;
  chartsKit.dirty=true;
  if(event.type==='pointerup'&&chartEditing&&drag.next&&chartCanApply(drag.token)) chartsKit.setFields(drag.next);
  chartSyncFrame();
}
for(const type of ['pointerup','pointercancel','lostpointercapture']) chartFrame.addEventListener(type,chartFinishDrag);
chartFrame.onkeydown=event=>{
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const resize=event.key==='+'?1:event.key==='-'?-1:0;
  if(busy||(!move[event.key]&&!resize)) return;
  event.preventDefault();
  const [x,y]=move[event.key]||[resize,resize];
  chartsKit.setFields(chartTransform(chartsKit.cfg(),x,y,!!resize));
  chartSyncFrame();
};
addTabLife('charts',{
  onShow(){ chartEdit.hidden=false; chartSyncFrame(); },
  onHide(){ chartEditing=false; chartFrameDrag=null; chartsKit.dirty=true; chartEdit.hidden=chartFrame.hidden=true; }
});
addTabLife('charts',lifeFrame(()=>{ if(chartEditing) chartSyncFrame(); }));
