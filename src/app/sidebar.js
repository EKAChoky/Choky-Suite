(() => {
  const key='chokySidebar', idleLimit=60000;
  const side=$('side'), app=side.closest('.app'), resize=$('sideResize');
  const toggle=$('sideToggle'), community=$('sideCommunity'), mode=$('sidebarMode');
  const groupSelect=$('sidebarGroup'), toolSelect=$('sidebarTool');
  const up=$('sidebarUp'), down=$('sidebarDown');
  const groups=new Map([...side.querySelectorAll('.side-group')].map(details=>{
    const tools=details.querySelector('.side-tools');
    return [details.dataset.group,{details,tools,original:[...tools.children]}];
  }));
  const toolIds=new Set([...groups.values()].flatMap(group=>group.original.map(button=>button.dataset.tab)));
  const validCount=value=>Number.isSafeInteger(value)&&value>=0;
  let stored;
  try{ stored=JSON.parse(localStorage.getItem(key)); }catch{}
  const state={
    width:Number.isFinite(stored?.width)?Math.round(clamp(stored.width,188,340)):212,
    compact:stored?.compact===true,
    community:stored?.community!==false,
    closed:new Set(Array.isArray(stored?.closed)?stored.closed.filter(id=>groups.has(id)):[]),
    mode:['custom','adaptive'].includes(stored?.mode)?stored.mode:'original',
    custom:Object.create(null),
    usage:Object.create(null)
  };
  for(const [id,group] of groups){
    const ids=new Set(group.original.map(button=>button.dataset.tab));
    const custom=stored?.custom?.[id];
    if(Array.isArray(custom)) state.custom[id]=[...new Set(custom.filter(tool=>ids.has(tool)))];
  }
  for(const id of toolIds){
    if(validCount(stored?.usage?.[id])) state.usage[id]=stored.usage[id];
  }
  function save(){
    try{ localStorage.setItem(key,JSON.stringify({...state,closed:[...state.closed]})); }catch{}
  }

  function size(width){
    state.width=Math.round(clamp(width,188,340));
    app.style.setProperty('--side-width',state.width+'px');
    resize.setAttribute('aria-valuenow',state.width);
    resize.setAttribute('aria-valuetext',state.width+' píxeles');
  }
  resize.setAttribute('aria-valuemin','188');
  resize.setAttribute('aria-valuemax','340');
  size(state.width);
  let drag=null;
  resize.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    drag={pointer:event.pointerId,x:event.clientX,width:side.clientWidth+1};
    resize.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  resize.addEventListener('pointermove',event=>{
    if(drag?.pointer===event.pointerId) size(Math.min(Math.floor(innerWidth*.38),drag.width+event.clientX-drag.x));
  });
  resize.addEventListener('lostpointercapture',event=>{
    if(drag?.pointer!==event.pointerId) return;
    drag=null;
    save();
  });
  resize.addEventListener('keydown',event=>{
    const width={ArrowLeft:state.width-12,ArrowRight:state.width+12,Home:188,End:340}[event.key];
    if(!Number.isFinite(width)) return;
    event.preventDefault();
    size(width);
    save();
  });

  function showCompact(){
    const label=state.compact?'Expandir barra lateral':'Contraer barra lateral';
    app.toggleAttribute('data-side-compact',state.compact);
    toggle.textContent=state.compact?'›':'‹';
    toggle.setAttribute('aria-label',label);
    toggle.setAttribute('aria-expanded',String(!state.compact));
    toggle.title=label;
  }
  toggle.addEventListener('click',()=>{
    state.compact=!state.compact;
    showCompact();
    save();
  });
  showCompact();
  if(window.NL_APPID==='com.chokystudio.beta') $('sideVersion').append(' · BETA');
  community.open=state.community;
  community.addEventListener('toggle',()=>{
    if(!community.open&&$('feedbackMenu').matches(':popover-open')) $('feedbackMenu').hidePopover();
    if(community.open===state.community) return;
    state.community=community.open;
    save();
  });
  for(const [id,{details}] of groups){
    details.open=!state.closed.has(id);
    details.addEventListener('toggle',()=>{
      if(state.closed.has(id)===!details.open) return;
      if(details.open) state.closed.delete(id); else state.closed.add(id);
      save();
    });
  }

  function order(id,group){
    const ordered=[...group.original];
    if(state.mode==='adaptive'){
      ordered.sort((a,b)=>(state.usage[b.dataset.tab]||0)-(state.usage[a.dataset.tab]||0));
    }
    if(state.mode==='custom'&&state.custom[id]){
      const positions=new Map(state.custom[id].map((tool,index)=>[tool,index]));
      const rank=button=>positions.get(button.dataset.tab)??positions.size;
      ordered.sort((a,b)=>rank(a)-rank(b));
    }
    if(ordered.some((button,i)=>group.tools.children[i]!==button)) group.tools.append(...ordered);
  }
  function moveControls(){
    up.disabled=toolSelect.selectedIndex<=0;
    down.disabled=toolSelect.selectedIndex<0||toolSelect.selectedIndex>=toolSelect.length-1;
  }
  function showTools(selected=''){
    const group=groups.get(groupSelect.value);
    toolSelect.replaceChildren(...[...group.tools.children].map(button=>new Option(button.getAttribute('aria-label'),button.dataset.tab)));
    if(selected) toolSelect.value=selected;
    moveControls();
  }
  function move(offset){
    const id=groupSelect.value, group=groups.get(id);
    const index=toolSelect.selectedIndex, target=index+offset, selected=toolSelect.value;
    if(index<0||target<0||target>=toolSelect.length) return;
    const orderIds=[...group.tools.children].map(button=>button.dataset.tab);
    [orderIds[index],orderIds[target]]=[orderIds[target],orderIds[index]];
    state.custom[id]=orderIds;
    order(id,group);
    showTools(selected);
    save();
  }
  for(const [id,{details}] of groups) groupSelect.add(new Option(details.querySelector('summary').getAttribute('aria-label'),id));
  groupSelect.addEventListener('change',()=>showTools());
  toolSelect.addEventListener('change',moveControls);
  up.addEventListener('click',()=>move(-1));
  down.addEventListener('click',()=>move(1));

  // Accumulate focused, visible sessions lazily. The idle cutoff needs no timer.
  let session=null;
  function account(now){
    if(!session) return;
    const time=Math.max(0,Math.min(now,session.activity+idleLimit)-session.since);
    state.usage[session.tab]=Math.min(Number.MAX_SAFE_INTEGER,(state.usage[session.tab]||0)+Math.round(time));
    session.since=now;
  }
  function activeTool(){
    const tab=document.body.dataset.tab;
    if(state.mode==='adaptive'&&toolIds.has(tab)&&!document.hidden&&document.hasFocus()) return tab;
  }
  function syncUsage(){
    const tab=activeTool();
    if(tab===session?.tab) return;
    const now=performance.now();
    if(session){ account(now); save(); }
    session=tab?{tab,since:now,activity:now}:null;
  }
  function use(){
    if(state.mode!=='adaptive'||!activeTool()) return;
    syncUsage();
    const now=performance.now();
    account(now);
    session.activity=now;
  }
  function stop(){
    if(!session) return;
    account(performance.now());
    session=null;
    save();
  }
  function showMode(){
    for(const [id,group] of groups) order(id,group);
    $('sidebarCustom').hidden=state.mode!=='custom';
    $('sidebarAdaptive').hidden=state.mode!=='adaptive';
    if(state.mode==='custom') showTools(toolSelect.value);
  }
  mode.value=state.mode;
  mode.addEventListener('change',()=>{
    stop();
    state.mode=mode.value;
    showMode();
    syncUsage();
    save();
  });
  $('sidebarRefresh').addEventListener('click',()=>{
    account(performance.now());
    showMode();
    save();
  });
  $('sidebarReset').addEventListener('click',()=>{
    session=null;
    state.usage=Object.create(null);
    showMode();
    syncUsage();
    save();
  });
  addEventListener('focus',syncUsage);
  addEventListener('blur',stop);
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',syncUsage);
  for(const event of ['pointerdown','keydown','wheel']) document.addEventListener(event,use,{passive:true});
  new MutationObserver(syncUsage).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
  showMode();
})();
