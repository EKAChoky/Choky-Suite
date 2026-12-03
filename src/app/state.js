const $ = id => document.getElementById(id);
const VERSION = '__VERSION__';
const DEF = {d3:'none',obsEvery:10,obsFirst:2,obsShow:true,obsDyn:false,fmt:'mov',s_in:'whoosh',s_click:'mouse',s_bell:'bell',v_in:0.6,v_click:1,v_bell:0.8,prevSnd:true,plat:'yt',name:'Choky',verified:true,cursor:true,confetti:true,shadow:true,dur:5,scale:1.3,pos:'c',bg:'alpha',bgc:'#00FF00',res:'2560',cw:2560,ch:1440,fxSize:30,fxGlow:100,fps:'60',accent:'#7B5EF8',tema:'none',hito:'1K',countdown:true,aspect:'16:9',offX:0,offY:0};
let cfg = Object.assign({}, DEF, platDefaults('yt'));
let photoURL = '';
try { const s = JSON.parse(localStorage.getItem('subBtnCfg')||'null'); if (s) Object.assign(cfg, s); photoURL = localStorage.getItem('subBtnPhoto')||''; } catch(e) {}
if (!PLAT[cfg.plat]) cfg.plat='yt'; if (!THEMES[cfg.tema]) cfg.tema='none';

function platDefaults(p){ const d = PLAT[p]; return {b1:d.b1,b2:d.b2,sub:d.sub,theme:d.theme,font:d.font,bell:d.bell}; }
function save(){ try { localStorage.setItem('subBtnCfg', JSON.stringify(cfg)); } catch(e) {} }
const esc = s => String(s??'').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const say = (id,m)=>{ const e=$(id); if(e) e.textContent=m; };
const swatchCss = T => `linear-gradient(135deg,${T.swatch.join(',')})`;
const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'');
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];

