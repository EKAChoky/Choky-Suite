const FORMAT_RESOLUTIONS=['1280','1920','2560','3840'];
function formatCopyHTML(){
  const options=Object.entries(ASPECTS).map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('');
  return `<details class="editor-section format-copy"><summary>Adaptar a otro formato</summary>
    <label>Formato de la copia<select data-format-target>${options}<option value="custom">Personalizado</option></select></label>
    <div class="row" data-format-custom hidden>
      <label>Ancho (px)<input data-format-width type="number" min="64" max="7680" step="2" value="1920"></label>
      <label>Alto (px)<input data-format-height type="number" min="64" max="7680" step="2" value="1080"></label>
    </div>
    <label>Nombre de la copia<input data-format-name type="text" maxlength="100"></label>
    <button type="button" data-format-save>Guardar copia como preset</button>
    <p class="status" data-format-status role="status"></p>
  </details>`;
}
function formatCopy(K,panel){
  const current=K.cfg(), exp={...K.state().exp}, from=K.dims(current);
  const target=panel.querySelector('[data-format-target]').value;
  let aspect=target, label=target;
  if(target==='custom'){
    const width=panel.querySelector('[data-format-width]'), height=panel.querySelector('[data-format-height]');
    if(!width.value||!height.value||!width.validity.valid||!height.validity.valid)
      throw new Error('Usa dimensiones pares entre 64 y 7680 píxeles.');
    Object.assign(exp,{res:'custom',cw:+width.value,ch:+height.value});
    aspect=exp.cw===exp.ch?'1:1':exp.cw<exp.ch?'9:16':'16:9';
    label=`${exp.cw} × ${exp.ch}`;
  }else if(!FORMAT_RESOLUTIONS.includes(exp.res)){
    const edge=Math.max(...from);
    exp.res=FORMAT_RESOLUTIONS.reduce((best,value)=>Math.abs(value-edge)<Math.abs(best-edge)?value:best);
  }
  const to=canvasDims(exp.res,aspect,exp.cw,exp.ch);
  const name=panel.querySelector('[data-format-name]').value.trim()||`${ELEMENTS[current.kind].label} · ${label}`;
  return K.savePresetCopy(name,{...current,...K.o.adaptFormat(current,from,to),aspect},exp);
}

function formatPoster(c,from,to){
  const [w,h]=from, [W,H]=to, ratio=unitOf(w,h)/unitOf(W,H);
  const fields={offX:Math.round(c.offX*W/w*ratio),offY:Math.round(c.offY*H/h*ratio)};
  if(c.kind==='cartel_noticia'){
    const aspect=w*c.marcoW/(h*c.marcoH);
    const height=c.marcoW*W/(aspect*H);
    fields.marcoW=Math.round(clamp(c.marcoW*Math.min(1,80/height),20,90));
    fields.marcoH=Math.round(clamp(fields.marcoW*W/(aspect*H),20,80));
  }
  return fields;
}

function formatMotionStack(roots){
  const bands=[];
  for(const node of [...roots].sort((a,b)=>a.y-b.y||a.x-b.x)){
    const band=bands.at(-1);
    if(band&&node.y<band.end){
      band.nodes.push(node); band.end=Math.max(band.end,node.y+node.h);
    }else bands.push({start:node.y,end:node.y+node.h,nodes:[node]});
  }
  let reflow=false;
  const rows=bands.flatMap(band=>{
    const columns=[...band.nodes].sort((a,b)=>a.x-b.x);
    const split=columns.length>1&&columns.every((n,i)=>!i||columns[i-1].x+columns[i-1].w<=n.x);
    if(!split) return [band];
    reflow=true;
    return columns.map(n=>({start:n.y,end:n.y+n.h,nodes:[n],wide:true}));
  });
  if(!reflow) return;
  const gap=Math.min(3,28/Math.max(1,rows.length-1));
  const scale=Math.min(1,(90-gap*(rows.length-1))/rows.reduce((sum,row)=>sum+row.end-row.start,0));
  let y=5;
  for(const row of rows){
    for(const n of row.nodes){
      n.y=y+(n.y-row.start)*scale; n.h*=scale;
      if(row.wide){ n.w=Math.max(n.w,76); n.x=(100-n.w)/2; }
    }
    y+=(row.end-row.start)*scale+gap;
  }
}
function formatMotionText(scene,width){
  const ctx=document.createElement('canvas').getContext('2d');
  for(const {node:n,w,h} of motionLayout(scene,width).boxes){
    if(n.type!=='text'||!n.text) continue;
    const font=MOTION_FONTS.includes(n.font)?n.font:'Inter';
    const tokens=n.text.match(/\n|[^\S\n]+|\S+/g)||[];
    const fits=size=>{
      ctx.font=`${n.weight} ${size}px "${font}", sans-serif`;
      let lines=1, lineWidth=0;
      for(const token of tokens){
        if(token==='\n'){ lines++; lineWidth=0; continue; }
        const space=/^\s/.test(token), measured=ctx.measureText(token).width;
        if(space&&!lineWidth) continue;
        if(!space&&measured>w) return false;
        if(!space&&lineWidth&&lineWidth+measured>w){ lines++; lineWidth=0; }
        lineWidth+=measured;
      }
      return lines*size*1.2<=h+.5;
    };
    const max=Math.max(8,Math.floor(n.size||8));
    if(fits(max)) continue;
    let min=8, upper=max;
    while(min<upper){
      const mid=Math.ceil((min+upper)/2);
      if(fits(mid)) min=mid; else upper=mid-1;
    }
    n.size=min;
  }
}
function formatMotion(c,from,to){
  const scene=cloneJ(motionScene(c)), roots=scene.nodes.filter(n=>!n.parent);
  const previous=from[0]/from[1], next=to[0]/to[1];
  if(next<previous*.8) formatMotionStack(roots);
  const round=value=>Math.round(value*100)/100;
  for(const n of roots){
    n.w=round(clamp(n.w,3,90)); n.h=round(clamp(n.h,3,90));
    n.x=round(clamp(n.x,5,95-n.w)); n.y=round(clamp(n.y,5,95-n.h));
  }
  formatMotionText(scene,720*next);
  return {motion:scene};
}
