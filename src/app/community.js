const communityIssues='https://github.com/EKAChoky/Choky-Suite/issues/new';
const feedbackKey='chokyFeedbackFormUrl';
const feedbackLink=$('feedbackUrl');
try{ feedbackLink.value=localStorage.getItem(feedbackKey)||''; }catch(e){}
function formsUrl(value){
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port) throw new Error();
  if(url.hostname==='forms.gle'||(url.hostname==='docs.google.com'&&url.pathname.startsWith('/forms/'))) return url.href;
  throw new Error();
}
async function openCommunity(url){
  try{
    if(NEU) await Neutralino.os.open(url);
    else window.open(url,'_blank','noopener,noreferrer');
    $('feedbackMenu').hidePopover();
  }catch(e){ say('feedbackStatus','No se pudo abrir el navegador.'); }
}
$('feedbackForm').addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const value=feedbackLink.value.trim();
    localStorage.setItem(feedbackKey,value?formsUrl(value):'');
    say('feedbackStatus',value?'Enlace guardado.':'Enlace eliminado.');
  }catch(e){ say('feedbackStatus','Usa un enlace HTTPS de Google Forms.'); }
});
$('feedbackGeneral').addEventListener('click',()=>{
  try{ openCommunity(formsUrl(localStorage.getItem(feedbackKey)||'')); }
  catch(e){ $('feedbackForm').closest('details').open=true; feedbackLink.focus(); say('feedbackStatus','Configura primero el enlace del formulario.'); }
});
$('feedbackBug').addEventListener('click',()=>{
  const revision=String(window.NL_CHOKY_REVISION||'').match(/^[a-f0-9]{12}(?:-dirty)?$/)?.[0];
  const params=new URLSearchParams({title:'Error: ',body:`Versión: ${VERSION}${revision?' ('+revision+')':''}\n\nPasos para reproducir:\n\nResultado esperado:\n\nResultado observado:\n`});
  openCommunity(communityIssues+'?'+params);
});
$('feedbackFeature').addEventListener('click',()=>openCommunity(communityIssues+'?title='+encodeURIComponent('Sugerencia: ')));
$('communityCoffee').addEventListener('click',()=>openCommunity('https://buymeacoffee.com/ichokytv'));
