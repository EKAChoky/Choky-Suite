// ---------- PESTAÑA CARTELES (v4.4 M2): llamadas de texto animadas para los videos ----------
// Exportar: MOV/ProRes/WebM con alfa, MP4 croma, PNG, OBS, Lista y presets (los pone el kit). Extra: «Exportar serie numerada»
// (Pasos 1–10, Capítulos 1–7…): escribes los textos una vez (uno por línea) y sale un archivo numerado por línea.
function crtSerie(K){ const st=K.state(), c0=K.cfg(), kind=st.kind;
  const lines=String(c0.serie||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!lines.length){ say('carteles_st','Escribe los textos de la serie (uno por línea) en «Serie» de Paso / Lista o de Capítulo.'); return; }
  const [W,H]=K.dims(c0), fps=+st.exp.fps, fmt=st.exp.bg!=='alpha'?'mp4':st.exp.fmt, ext=fmtExt(fmt), n0=Math.max(1,+c0.num||1);
  const tag=kind==='cartel_capitulo'?'Capitulo':kind==='cartel_paso'?(c0.modo==='lista'?'Punto':'Paso'):'Cartel';
  run(`${tag}s_${lines.length}`, async ()=>{ await K.loadAssets();
    for(let i=0;i<lines.length;i++){ if(cancel) return; const num=kind==='cartel_capitulo'?i+1:n0+i;
      const one=kitResolve(Object.assign({},c0,{kind,num,total:lines.length,texto:lines[i],bg:fmt==='mp4'?st.exp.bg:'alpha',bgc:st.exp.bgc})); await ensureFont([one.font]);
      const D=elDur(one), fname=`${String(i+1).padStart(2,'0')}_${tag}_${num}_${plain(crtPlain(lines[i])).slice(0,40)||'texto'}.${ext}`.replace(/__+/g,'_');
      let blob=fmt==='png'?null:await renderVideo(fname,[{job:{cfg:one,ub:{}},t0:0,D}],D,fmt,(f,N)=>{ prog((i+f/N)/lines.length); status(`${tag} ${i+1} de ${lines.length} · fotograma ${f+1} de ${N}…`); },{dims:[W,H],fps});
      if(cancel||!blob){ if(blob?.__file) await ffRemoveTemp(blob.tempDir); return; } await deliverInto(fname,blob); blob=null; await new Promise(r=>setTimeout(r,30)); }
    await deliverInto('LEEME.txt', new Blob([`Serie de ${lines.length} carteles (${ELEMENTS[kind].label}) · ${W}×${H} · ${fps} fps · ${fmt.toUpperCase()}\nCreado con Choky Studio v${VERSION}\n\n`+lines.map((l,i)=>`${String(i+1).padStart(2,'0')}: ${crtPlain(l)}`).join('\n')],{type:'text/plain'})); },{folder:true}); }
makeKit({tab:'carteles', kinds:CRT_KINDS_LIST, defaults:Object.fromEntries(CRT_KINDS_LIST.map(k=>[k,{tema:'amarillo'}])),
  warn:c=>crtWarn(c),
  info:c=>'Escribe *entre asteriscos* las palabras que van en color de acento. Sale centrado (lo colocas en Premiere); la caja crece con el texto y salta de línea al llegar al ancho máximo. Nunca se corta.',
  extra:[{label:'Exportar serie numerada (un archivo por línea)', run:K=>crtSerie(K)}]});
