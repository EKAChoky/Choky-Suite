// ---------- CALENDARIO DE FESTIVIDADES (temas dinámicos, solo OBS) ----------
// Reglas (rule):
//   {t:'fija', m, d, m2?, d2?}  fecha fija; con m2/d2 es un rango (si el final cae antes del inicio, cruza de año: 31 dic → 1 ene)
//   {t:'pascua', o, o2}         días desde el Domingo de Pascua (algoritmo Computus gregoriano). Jueves Santo = −3, Carnaval = −48/−47
//   {t:'nth', m, wd, n}         n-ésimo día de la semana del mes (wd 0 = domingo; n = 1..5, −1 = el último). Ej.: Día del Padre = 3.er domingo de junio
// before/after = días extra antes/después. Si varias coinciden: gana mayor "prio"; si empatan, la ventana más corta; si no, la primera de la tabla.
const CAL_DEFAULT = [
  {id:'anonuevo',name:'Año Nuevo',tema:'anonuevo',rule:{t:'fija',m:1,d:1},before:0,after:0,on:true,prio:0},
  {id:'reyes',name:'Día de Reyes',tema:'reyes',rule:{t:'fija',m:1,d:6},before:0,after:0,on:true,prio:0},
  {id:'valentin',name:'San Valentín',tema:'sanvalentin',rule:{t:'fija',m:2,d:14},before:0,after:0,on:true,prio:0},
  {id:'carnaval',name:'Carnaval',tema:'carnaval',rule:{t:'pascua',o:-48,o2:-47},before:2,after:0,on:true,prio:0},
  {id:'mujer',name:'Día de la Mujer',tema:'mujer',rule:{t:'fija',m:3,d:8},before:0,after:0,on:false,prio:0},
  {id:'patricio',name:'San Patricio',tema:'patricio',rule:{t:'fija',m:3,d:17},before:0,after:0,on:false,prio:0},
  {id:'pascua',name:'Semana Santa / Pascua',tema:'pascua',rule:{t:'pascua',o:-3,o2:0},before:0,after:0,on:true,prio:0},
  {id:'nino',name:'Día del Niño (México)',tema:'nino',rule:{t:'fija',m:4,d:30},before:0,after:0,on:true,prio:0},
  {id:'madre',name:'Día de la Madre (México/Latam)',tema:'madre',rule:{t:'fija',m:5,d:10},before:0,after:0,on:true,prio:0},
  {id:'madre_us',name:'Día de la Madre (Canadá/EE. UU.)',tema:'madre',rule:{t:'nth',m:5,wd:0,n:2},before:0,after:0,on:false,prio:0},
  {id:'padre',name:'Día del Padre',tema:'padre',rule:{t:'nth',m:6,wd:0,n:3},before:0,after:0,on:true,prio:0},
  {id:'canada',name:'Canada Day',tema:'canada',rule:{t:'fija',m:7,d:1},before:0,after:0,on:false,prio:0},
  {id:'gamer',name:'Día del Gamer',tema:'gamer',rule:{t:'fija',m:8,d:29},before:0,after:0,on:true,prio:0},
  {id:'mexico',name:'Independencia de México',tema:'patrias',rule:{t:'fija',m:9,d:16},before:0,after:0,on:false,prio:0},
  {id:'halloween',name:'Halloween',tema:'halloween',rule:{t:'fija',m:10,d:31},before:3,after:0,on:true,prio:0},
  {id:'muertos',name:'Día de Muertos',tema:'muertos',rule:{t:'fija',m:11,d:1,m2:11,d2:2},before:0,after:0,on:true,prio:0},
  {id:'navidad',name:'Navidad',tema:'navidad',rule:{t:'fija',m:12,d:24,m2:12,d2:25},before:4,after:0,on:true,prio:0},
  {id:'nochevieja',name:'Nochevieja / Año Nuevo',tema:'anonuevo',rule:{t:'fija',m:12,d:31,m2:1,d2:1},before:0,after:0,on:true,prio:0}
];
const DAY_MS = 864e5;
const dnum = (y,m,d)=>Math.round(Date.UTC(y,m-1,d)/DAY_MS);           // nº de día (sin horario de verano)
const dfrom = n=>{ const D=new Date(n*DAY_MS); return [D.getUTCFullYear(),D.getUTCMonth()+1,D.getUTCDate()]; };
function easter(y){ // Computus (algoritmo anónimo gregoriano) → [mes, día]
  const a=y%19, b=Math.floor(y/100), c=y%100, d=Math.floor(b/4), e=b%4, f=Math.floor((b+8)/25), g=Math.floor((b-f+1)/3),
    h=(19*a+b-d-g+15)%30, i=Math.floor(c/4), k=c%4, l=(32+2*e+2*i-h-k)%7, m=Math.floor((a+11*h+22*l)/451);
  return [Math.floor((h+l-7*m+114)/31), ((h+l-7*m+114)%31)+1]; }
function nthWeekday(y,m,wd,n){ // día del mes del n-ésimo wd (n=-1: el último)
  if(n>0){ const w0=new Date(Date.UTC(y,m-1,1)).getUTCDay(); return 1+((wd-w0+7)%7)+(n-1)*7; }
  const last=new Date(Date.UTC(y,m,0)).getUTCDate(), wl=new Date(Date.UTC(y,m-1,last)).getUTCDay(); return last-((wl-wd+7)%7); }
function ruleSpan(r,y){ // [inicio, fin] en nº de día para la ocurrencia que empieza en el año y
  if(!r) return null;
  if(r.t==='fija'){ const s=dnum(y,r.m,r.d); let e=r.m2?dnum(y,r.m2,r.d2||r.d):s; if(e<s) e=dnum(y+1,r.m2,r.d2||r.d); return [s,e]; }
  if(r.t==='pascua'){ const [m,d]=easter(y), b=dnum(y,m,d), o=+r.o||0, o2=r.o2===undefined||r.o2===''?o:+r.o2; return [b+Math.min(o,o2), b+Math.max(o,o2)]; }
  if(r.t==='nth'){ const s=dnum(y,r.m,nthWeekday(y,r.m,r.wd,r.n)); return [s,s]; }
  return null; }
function holidayFor(cal,date){ // date = Date local del PC → fila del calendario o null
  const y=date.getFullYear(), today=dnum(y,date.getMonth()+1,date.getDate()); let best=null;
  (cal||[]).forEach((h,idx)=>{ if(!h||!h.on||!THEMES[h.tema]||h.tema==='none') return;
    for(const yy of [y-1,y,y+1]){ const sp=ruleSpan(h.rule,yy); if(!sp) continue; const a=sp[0]-(+h.before||0), b=sp[1]+(+h.after||0);
      if(today>=a && today<=b){ const len=b-a, pr=+h.prio||0; if(!best||pr>best.pr||(pr===best.pr&&len<best.len)) best={h,len,pr,idx}; } } });
  return best ? best.h : null; }
function applyHoliday(c,h){ // mismo botón (plataforma, foto, textos, tamaño…) con el tema de la fiesta y sus sonidos (salvo archivos propios)
  const T=THEMES[h.tema]||{}, s=T.sounds||{}, o=Object.assign({},c,{tema:h.tema});
  elOf(c).sounds.forEach(([e,,role])=>{ const r=role||e; if(o['s_'+e]!=='file' && o['s_'+e]!=='none') o['s_'+e]=s[r]||DEF_SND[r]||o['s_'+e]; }); return o; }
