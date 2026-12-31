(function initResourceMonitor(){
  const button=document.getElementById('resourceStats'), pid=Number(window.NL_PID);
  const unavailable='CPU — · RAM — · GPU —';
  if(!window.Neutralino||!window.NL_PORT||window.NL_OS!=='Windows'||!Number.isSafeInteger(pid)||pid<=0){
    button.title='Medición disponible en la aplicación de Windows.'; button.disabled=true;
    return;
  }

  // Un muestreador por ventana. Reutiliza el árbol y los contadores lentos entre muestras.
  const query=`$ErrorActionPreference='Stop'
    $root=${pid}
    $step=0
    $prev=@{}
    $clock=[Diagnostics.Stopwatch]::StartNew()
    $last=0
    $ids=@($root)
    $partial=$false
    Write-Output '{"ready":true}'
    while ($null -ne [Console]::ReadLine()) {
      if (!(Get-Process -Id $root -ErrorAction SilentlyContinue)) { break }
      try {
        if ($step % 5 -eq 0) {
          try {
            $tree=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId -OperationTimeoutSec 3
            $ids=@($root)
            do {
              $new=@($tree | Where-Object {$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId -and $_.ProcessId -ne $PID})
              $ids+=@($new.ProcessId)
            } while ($new.Count)
            $partial=$false
          } catch { $ids=@($root); $partial=$true }
        }
        if ($step % 5 -eq 1) {
          $gpu=$null
          try { $engines=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -OperationTimeoutSec 3 | Where-Object {
            $_.Name -match '^pid_([0-9]+)_' -and $ids -contains [int]$Matches[1]
          })
          $gpu=($engines | Measure-Object UtilizationPercentage -Maximum).Maximum } catch { $gpu=$null }
        }
        $time=$clock.Elapsed.TotalSeconds
        $delta=0
        $matched=$false
        $ram=0
        $current=@{}
        foreach ($p in Get-Process -Id $ids -ErrorAction SilentlyContinue) {
          $current[$p.Id]=$p.CPU
          if ($prev.ContainsKey($p.Id)) { $matched=$true; $delta+=[math]::Max(0.0,$p.CPU-$prev[$p.Id]) }
          $ram+=$p.PrivateMemorySize64
        }
        $cpu=$null
        if ($matched -and $time -gt $last) { $cpu=[math]::Round(100*$delta/($time-$last)/[Environment]::ProcessorCount,1) }
        $prev=$current
        $last=$time
        $step++
        $memory=if ($current.Count) { [math]::Round($ram/1MB) } else { $null }
        @{cpu=$cpu;ram=$memory;gpu=$gpu;partial=$partial} | ConvertTo-Json -Compress
      } catch { $step=0; $prev=@{}; $last=0; '{}' }
    }`;
  // Un comando de arranque corto también funciona con el entorno de Explorer.
  // El script completo se entrega en claro por stdin y confirma que está listo.
  const command='powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -Command -';

  const hint=button.title+' — indica que no hay medición disponible.';
  let processId, timer, request, closed=false, refreshQueued=false, buffer='';
  function schedule(ms){
    clearTimeout(timer);
    if(!closed && !document.hidden) timer=setTimeout(sample,ms);
  }
  function terminate(id){
    if(id!==undefined) Neutralino.os.updateSpawnedProcess(id,'exit').catch(()=>{});
  }
  function finish(){
    clearTimeout(request?.deadline);
    request=undefined;
  }
  function stop(){
    clearTimeout(timer);
    finish();
    const id=processId;
    processId=undefined;
    buffer='';
    refreshQueued=false;
    terminate(id);
  }
  function retry(){
    stop();
    button.textContent=unavailable;
    button.title='Sin lectura. Pulsa para reintentar. '+hint;
    schedule(30000);
  }
  async function sendSample(active){
    try{ await Neutralino.os.updateSpawnedProcess(processId,'stdIn','sample\n'); }
    catch{ if(request===active) retry(); }
  }
  async function sample(){
    if(closed||request||document.hidden) return;
    clearTimeout(timer);
    // La llamada nativa de arranque también puede dejar una promesa pendiente.
    const active={since:performance.now(),deadline:setTimeout(retry,processId===undefined?10000:20000)};
    request=active;
    try{
      if(processId===undefined){
        button.title='Iniciando medición… '+hint;
        const child=await Neutralino.os.spawnProcess(command);
        if(request!==active){ terminate(child.id); return; }
        if(!child.pid) throw new Error('No se inició el auxiliar del monitor.');
        processId=child.id;
        clearTimeout(active.deadline);
        active.deadline=setTimeout(retry,20000);
        await Neutralino.os.updateSpawnedProcess(processId,'stdIn','& {\n'+query+'\n}\n\n');
        return;
      }
      await sendSample(active);
    }catch{ if(request===active) retry(); }
  }
  window.addEventListener('spawnedProcess',({detail})=>{
    if(processId===undefined||detail.id!==processId) return;
    if(detail.action==='exit'){ processId=undefined; retry(); return; }
    if(detail.action!=='stdOut') return;
    buffer+=detail.data;
    const lines=buffer.split('\n');
    buffer=lines.pop();
    for(const line of lines){
      if(!line.trim()||!request) continue;
      let sampleData;
      try{ sampleData=JSON.parse(line); }catch{ continue; }
      if(sampleData?.ready===true){ sendSample(request); continue; }
      if(!sampleData||typeof sampleData!=='object') continue;
      finish();
      const {cpu,ram,gpu,partial}=sampleData;
      const metric=(n,unit)=>Number.isFinite(n)?n+' '+unit:'—';
      button.textContent='CPU '+metric(cpu,'%')+' · RAM '+metric(ram,'MiB')+' · GPU '+metric(gpu,'%');
      button.title=partial?'Solo se pudo medir el proceso principal. '+hint:hint;
      schedule(refreshQueued?0:button.textContent===unavailable?15000:2000);
      refreshQueued=false;
    }
  });
  button.addEventListener('click',()=>{
    if(request&&processId===undefined&&performance.now()-request.since>=1500) stop();
    if(request) refreshQueued=true;
    else sample();
  });
  document.addEventListener('visibilitychange',()=>document.hidden?clearTimeout(timer):sample());
  window.addEventListener('pagehide',()=>{ closed=true; stop(); });
  window.addEventListener('pageshow',()=>{ if(closed){ closed=false; sample(); } });
  sample();
})();
