
// ---------- PESTAÑA STREAM ----------
const streamTimers=lifeTimers('stream');
const renderDestacado = destacadoPanel(), renderPrediccion = prediccionPanel();
const streamKit = makeKit({tab:'stream', groups:[
    ['Interacción',['comandos','shoutout','pregunta','prediccion','emotes','chatbox','pared','destacado']],
    ['Metas y progreso',['meta','retos','hype','subathon']],
    ['Eventos y apoyo',['ultimo','creditos','eventos','jarra','top']],
    ['Entretenimiento',['saludo','mascota_rx','musica']],
    ['Información en pantalla',['pausa','capsula']]
  ], kinds:['comandos','pausa','meta','ultimo','capsula','shoutout','pregunta','prediccion','creditos','saludo','retos','top','hype','mascota_rx','emotes','eventos','jarra','subathon','chatbox','pared','musica','destacado'],
  renderContent(form,c,cfg) { renderDestacado(form,c); renderPrediccion(form,c,cfg); },
  extra:[{label:'Créditos: ver mis datos reales en la vista previa', run:(K,c)=>crLoadReal(K,c), preview:true, show:c=>c.kind==='creditos'},
    {label:'🎤 Probar con mi micrófono (encender / apagar)', run:()=>rxMicToggle(), preview:true, show:c=>c.kind==='mascota_rx'},
    {label:'Exportar con mi audio… (WAV, MP3 o MP4)', run:(K,c)=>rxExportAudio(K,c), show:c=>c.kind==='mascota_rx'},
    {label:'💬 Simular chat (emotes y emoji de ejemplo)', preview:true, run:()=>{ emoSimulate(14,streamTimers.after,streamTimers.now,()=>curTab==='stream'); say('stream_st','Simulando el chat unos segundos…'); }, show:c=>c.kind==='emotes'||c.kind==='chatbox'}]});
// v4.3: Créditos → lee tu creditos-data.js (lo escribe «Créditos - Registrar») para verlo en la vista previa y en los videos
async function crLoadReal(K,c){ if(c.kind!=='creditos'){ say('stream_st','Elige primero el tipo «Créditos».'); return; }
  const use=txt=>{ const d=crParse(txt); if(!d){ say('stream_st','No entiendo ese archivo: tiene que ser el creditos-data.js que escribe «Créditos - Registrar».'); return; }
    CR_DATA=d; if(curTab==='stream') replay(); const n=Object.values(d).filter(Array.isArray).reduce((a,b)=>a+b.length,0); say('stream_st',`Datos reales cargados (${n} nombres${d.fecha?', '+d.fecha:''}). Para volver al ejemplo, recarga la app.`); };
  if(NEU){ try{ use(await Neutralino.filesystem.readFile(await expandHome(c.dataPath))); return; }catch(e){ say('stream_st','No pude leer '+c.dataPath+' ('+errTxt(e)+'). Elige el archivo a mano.'); } }
  const inp=document.createElement('input'); inp.type='file'; inp.accept='.js,text/javascript'; inp.onchange=()=>{ const f=inp.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>use(r.result); r.readAsText(f); }; inp.click(); }

// Editor de CSS para SSN. Solo el estilo sigue el almacenamiento de los kits.
function initSsnEditor() {
  const key = 'chokyTab_ssn';
  const themePalette = (id=streamKit.cfg().tema) => {
    const theme = (id !== 'none' && THEMES[id]) || THEMES.vice;
    return { textColor: theme.ink, nameColor: theme.flash, bubbleColor: theme.card0, borderColor: theme.outline?.[0] || theme.flash };
  };
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  let style = ssnStyle(saved, themePalette());
  document.querySelector('[data-page="ssn"]').prepend($('ssnEditorTemplate').content.cloneNode(true));
  const editor = $('ssnEditor');
  const themeSelect = $('ssnTheme');
  const refreshThemes = () => {
    const value = themeSelect.value;
    themeSelect.innerHTML = THEME_GROUPS.map(([group,label])=>
      `<optgroup label="${esc(label)}">${Object.entries(THEMES).filter(([,theme])=>theme.group===group)
        .map(([id,theme])=>`<option value="${esc(id)}">${esc(theme.label)}</option>`).join('')}</optgroup>`).join('');
    themeSelect.value = THEMES[value] && value!=='none' ? value : 'vice';
    preview();
  };
  TAB_HOOKS.ssn = refreshThemes;
  const layoutSelect = $('ssnLayout');
  for (const [id,[label]] of Object.entries(SSN_LAYOUTS)) layoutSelect.add(new Option(label,id));
  const fields = [...editor.querySelectorAll('[data-ssn]')];
  const fonts = editor.querySelector('[data-ssn="font"]');
  for (const font of Object.keys(SSN_FONTS)) fonts.add(new Option(font, font));
  for (const input of fields) {
    const limits = SSN_NUMBERS[input.dataset.ssn];
    if (limits) [input.min, input.max] = limits;
  }

  const host = $('ssnPreview');
  const shadow = host.attachShadow({ mode: 'open' });
  let exportSheet;
  if (typeof CSSStyleSheet === 'function' && CSSStyleSheet.prototype.replaceSync && 'adoptedStyleSheets' in shadow) {
    const layout = new CSSStyleSheet();
    layout.replaceSync(`h3 { margin: .75em 0 .35em; font: 700 15px system-ui; }
      h3:first-child { margin-top: 0; }
      span.icon { display: inline-block; vertical-align: middle; padding: 0 .4em;
        margin-inline-end: .55em; border-radius: 4px; background: var(--panel); color: var(--ink); font: 600 12px system-ui; }
      #newmessage .donation-title { margin-inline-start: .55em; }`);
    exportSheet = new CSSStyleSheet();
    shadow.adoptedStyleSheets = [layout, exportSheet];
  } else {
    $('ssnPreviewUnavailable').hidden = false;
    $('ssnReplay').hidden = true;
  }

  const fill = () => {
    host.classList.toggle('ssn-checkerboard',style.checkerboard);
    for (const input of fields) {
      const name = input.dataset.ssn;
      if (input.type === 'checkbox') input.checked = style[name];
      else input.value = style[name];
      const output = editor.querySelector(`[data-ssn-value="${name}"]`);
      if (output) output.textContent = `${style[name]}${' '+(input.dataset.ssnUnit||'px')}`;
    }
  };
  const preview = () => {
    if (!exportSheet || !editor.open) return;
    const { html, css } = ssnPreviewHtml(style);
    exportSheet.replaceSync(css);
    shadow.replaceChildren(html);
  };
  const apply = values => {
    style = ssnStyle(values);
    fill();
    if (editor.open) exportSheet?.replaceSync(ssnCss(style));
    try { localStorage.setItem(key, JSON.stringify(style)); }
    catch { say('ssnStatus', 'No se pudo guardar el estilo de Social Stream Ninja.'); }
  };

  editor.addEventListener('input', ({ target }) => {
    const name = target.dataset.ssn;
    if (name==='layout' && Object.hasOwn(SSN_LAYOUTS,target.value)) {
      apply({ ...style, ...SSN_LAYOUTS[target.value][2], borderWidth:SSN_LAYOUTS[target.value][2].borderWidth??1, layout:target.value });
      preview();
      return;
    }
    if (Object.hasOwn(style, name)) apply({ ...style, [name]: target.type === 'checkbox' ? target.checked : target.value });
  });
  editor.addEventListener('toggle', preview);
  $('ssnReplay').addEventListener('click', preview);
  $('ssnTextOnly').addEventListener('click',()=>apply({...style,...SSN_TEXT_ONLY}));
  $('ssnApplyTheme').addEventListener('click', () => apply({ ...style, ...themePalette(themeSelect.value) }));
  $('ssnPalette').addEventListener('click', () => apply({ ...style, ...themePalette() }));

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const active = document.activeElement;
      const field = document.createElement('textarea');
      field.value = text;
      field.className = 'ssn-copy';
      field.readOnly = true;
      editor.append(field);
      try {
        field.select();
        if (!document.execCommand('copy')) throw new Error();
      } catch {
        say('ssnStatus', `No se pudo copiar ${label}.`);
        return;
      } finally {
        field.remove();
        active?.focus();
      }
    }
    say('ssnStatus', `Se copió ${label}.`);
  }
  $('ssnCopyCss').addEventListener('click', () => copy(ssnCss(style), 'el CSS'));
  $('ssnCopyLink').addEventListener('click', () => {
    // Se usa bajo demanda y no se guarda ni se vuelca en mensajes de estado.
    let link;
    try { link = ssnUrl($('ssnBase').value, ssnCss(style)); }
    catch (error) { say('ssnStatus', error.message); return; }
    copy(link, 'el enlace para OBS');
  });
  fill();
}
initSsnEditor();
