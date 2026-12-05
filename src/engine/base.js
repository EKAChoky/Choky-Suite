var photo = null; const SR = 48000, TAU = Math.PI*2;
const PLAT = {
  yt:{label:'YouTube',btn:'#FF0033',txt:'#FFFFFF',b1:'SUSCRIBIRSE',b2:'SUSCRITO',sub:'@iChokyTV · 1.4 K suscriptores',theme:'dark',font:'Roboto',bell:true,badge:'#AAAAAA'},
  ig:{label:'Instagram',btn:'#0095F6',txt:'#FFFFFF',b1:'Seguir',b2:'Siguiendo',sub:'@ichokytv_clips',theme:'light',font:'Inter',bell:false,ring:true,badge:'#0095F6'},
  tt:{label:'TikTok',btn:'#FE2C55',txt:'#FFFFFF',b1:'Seguir',b2:'Siguiendo',sub:'@ichokytv',theme:'dark',font:'Inter',bell:false,badge:'#20D5EC'},
  tw:{label:'Twitch',btn:'#9146FF',txt:'#FFFFFF',b1:'Seguir',b2:'Siguiendo',sub:'twitch.tv/ichokytv',theme:'dark',font:'Inter',bell:true,heart:true,badge:'#9146FF'},
  kick:{label:'Kick',btn:'#53FC18',txt:'#000000',b1:'Seguir',b2:'Siguiendo',sub:'kick.com/ichokytv',theme:'dark',font:'Inter',bell:false,badge:'#53FC18'},
  custom:{label:'Mi marca',btn:null,txt:'#FFFFFF',b1:'ÚNETE A LA MANADA',b2:'YA ERES DE LA MANADA',sub:'@iChokyTV',theme:'dark',font:'Rajdhani',bell:true,badge:'#7B5EF8'}
};
const DEF_SND = {in:'whoosh',click:'mouse',bell:'bell'};
// ---------- utilidades ----------
const esc = s => String(s??'').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const clamp = (v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp = (a,b,s)=>a+(b-a)*s;
const easeIO = x=>x<.5?4*x*x*x:1-((-2*x+2)**3)/2;
const easeOutBack = x=>{const c1=1.70158,c3=c1+1;return 1+c3*((x-1)**3)+c1*((x-1)**2);};
const hex = h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix = (a,b,s)=>{const A=hex(a),B=hex(b);return `rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],s))).join(',')})`;};
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
const rgba = (h,a)=>{const [r,g,b]=hex(h);return `rgba(${r},${g},${b},${clamp(a)})`;};
const hr = (i,j)=>{const h=Math.sin(i*127.1+j*311.7+7.3)*43758.5453;return h-Math.floor(h);}; // azar fijo (mismo resultado en vista previa y exportación)
const lum = h=>{const [r,g,b]=hex(h);return (0.299*r+0.587*g+0.114*b)/255;};

const hashSecrets=new Map();
// También se copia al cargador de enlaces en vivo, con su propia caché.
function consumeHashSecrets(cache){
  if(typeof location==='undefined') return '';
  const hash=location.hash, found=new Map();
  let clean='', removed=false;
  for(const [,sep,part] of hash.matchAll(/([&#])([^&#]+)/g)){
    const secret=/^(sbpass|obspass)=(.*)$/.exec(part);
    if(!secret){ clean+=(clean?sep:'#')+part; continue; }
    const [,key,value]=secret;
    removed=true;
    if(!found.has(key)) try{ found.set(key,decodeURIComponent(value)); }catch(e){}
  }
  if(!removed) return hash;
  for(const [key,value] of found) cache.set(key,value);
  try{ history.replaceState(history.state,'',location.href.split('#')[0]+clean); }catch(e){}
  return clean;
}

function hashSecret(key){
  consumeHashSecrets(hashSecrets);
  return hashSecrets.get(key)||'';
}

function hashCommands(){
  const commands=[];
  for(const part of consumeHashSecrets(hashSecrets).slice(1).split(/[&#]/)){
    try{ commands.push(...decodeURIComponent(part).split(/[&,;#]/).filter(Boolean)); }catch(e){}
  }
  return commands;
}

function showOverlayAuth(service,status){
  if(status!=='auth'&&status!=='connected') return;
  let notices=document.getElementById('chokyOverlayAuth');
  if(!notices){
    if(status==='connected') return;
    notices=document.createElement('div');
    notices.id='chokyOverlayAuth';
    notices.setAttribute('role','status');
    notices.style.cssText='position:fixed;bottom:8px;left:8px;right:8px;color:#fff;background:#222;padding:8px;font:14px sans-serif';
    document.body.append(notices);
  }
  const id='chokyAuth'+service;
  let notice=document.getElementById(id);
  if(status==='auth'&&!notice){
    notice=document.createElement('div');
    notice.id=id;
    notice.textContent=service+': error de autenticación. Revisa la contraseña del enlace de OBS.';
    notices.append(notice);
  }else if(status==='connected'&&notice){
    notice.remove();
    if(!notices.childElementCount) notices.remove();
  }
}

