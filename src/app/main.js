if(activeProject()) projectLoadSub();
else { fill(); setPhoto(photoURL); ensureFont(); }
listPresets(); renderList(); renderCal();
assetLoadFiles().then(loadProfileImages);
try{ showTab(localStorage.getItem('chokyTab')||'sub'); }catch(e){ showTab('sub'); }

(async()=>{ if(!window.claude||!claude.use) return;
  try{ dl=await claude.use('downloads'); }catch(e){}
  try{ const d=await claude.use('desktop'); if(d&&d.install&&await d.install.state()==='available'){ const b=$('install'); b.style.display='inline-block'; b.onclick=()=>d.install.request().catch(()=>{}); } }catch(e){}
})();
