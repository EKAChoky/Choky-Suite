// El host Windows entrega esta descarga al panel de WebView2 y fija su ruta final.
const exportShelfOn=Boolean(NEU&&WIN&&window.NL_NATIVE_EXPORT_DOWNLOADS&&window.chrome?.webview);
const nativeExportType=path=>['mov','mp4','webm','wav','png','svg','zip'].includes(extOf(path));
const exportDownloadId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
function postExportDownload(message){
  window.chrome.webview.postMessage('choky-download:'+JSON.stringify(message));
}
function nativeExportDownload(path,data){
  const id=exportDownloadId(), converted=data.__file||'';
  const url=converted?location.origin+'/__choky_export/'+id:URL.createObjectURL(data.slice(0,data.size,'application/octet-stream'));
  return new Promise((resolve,reject)=>{
    const view=window.chrome.webview;
    function finish(error){
      clearTimeout(timer);
      view.removeEventListener('message',onMessage);
      if(!converted) URL.revokeObjectURL(url);
      if(error) reject(new Error(error));
      else resolve();
    }
    const timer=setTimeout(()=>finish('El panel de descargas no está disponible.'),15000);
    function onMessage(event){
      const result=event.data;
      if(result?.chokyDownload!==id) return;
      if(result.state==='started'){ clearTimeout(timer); status('Guardando…'); modal('off'); }
      if(result.state==='complete') finish();
      if(result.state==='error') finish('La descarga se interrumpió o el destino ya no está disponible.');
    }
    view.addEventListener('message',onMessage);
    postExportDownload({action:'prepare',id,path,url,converted});
  });
}
if(exportShelfOn){
  const button=$('exportResultsOpen'), tip=$('exportDownloadsTip'), tipKey='chokyExportDownloadsTipSeen';
  button.hidden=false;
  try{ tip.hidden=localStorage.getItem(tipKey)==='1'; }catch(e){}
  if(!tip.hidden) button.setAttribute('aria-describedby',tip.id);
  button.addEventListener('click',()=>{
    postExportDownload({action:'open',id:exportDownloadId()});
    tip.hidden=true;
    button.removeAttribute('aria-describedby');
    try{ localStorage.setItem(tipKey,'1'); }catch(e){}
  });
}
