
(function initResourceMonitor(){
  const button=$('resourceStats'), pid=Number(window.NL_PID);
  const unavailable='CPU — · RAM — · GPU —';
  if(!NEU||window.NL_OS!=='Windows'||!Number.isSafeInteger(pid)||pid<=0){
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
    while ($null -ne [Console]::ReadLine()) {
      if (!(Get-Process -Id $root -ErrorAction SilentlyContinue)) { break }
      try {
        if ($step % 5 -eq 0) {
          $ids=@($root)
          $tree=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId
          do {
            $new=@($tree | Where-Object {$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId -and $_.ProcessId -ne $PID})
            $ids+=@($new.ProcessId)
          } while ($new.Count)
        }
        if ($step % 5 -eq 1) {
          $gpu=$null
          try { $engines=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue | Where-Object {
            $_.Name -match '^pid_([0-9]+)_' -and $ids -contains [int]$Matches[1]
          })
          $gpu=($engines | Measure-Object UtilizationPercentage -Maximum).Maximum } catch { $gpu=$null }
        }
        $time=$clock.Elapsed.TotalSeconds
        $delta=0
        $ram=0
        $current=@{}
        foreach ($p in Get-Process -Id $ids -ErrorAction SilentlyContinue) {
          $current[$p.Id]=$p.CPU
          if ($prev.ContainsKey($p.Id)) { $delta+=[math]::Max(0.0,$p.CPU-$prev[$p.Id]) }
          $ram+=$p.PrivateMemorySize64
        }
        $cpu=$null
        if ($last -gt 0 -and $time -gt $last) { $cpu=[math]::Round(100*$delta/($time-$last)/[Environment]::ProcessorCount,1) }
        $prev=$current
        $last=$time
        $step++
        @{cpu=$cpu;ram=[math]::Round($ram/1MB);gpu=$gpu} | ConvertTo-Json -Compress
      } catch { $step=0; $prev=@{}; $last=0; '{}' }
    }`;
  const encoded=btoa(query.replace(/[\s\S]/g, '$&\0'));

  const hint=button.title+' — indica que no hay medición disponible.';
  let processId, timer, watchdog, pending=false, closed=false, buffer='';
  function schedule(ms){
    clearTimeout(timer);
    if(!closed && !document.hidden) timer=setTimeout(sample,ms);
  }
  function stop(){
    clearTimeout(timer);
    clearTimeout(watchdog);
    const id=processId;
    processId=undefined;
    buffer='';
    pending=false;
    if(id!==undefined) Neutralino.os.updateSpawnedProcess(id,'exit').catch(()=>{});
  }
  function retry(){
    stop();
    button.textContent=unavailable;
    button.title='Sin lectura. Pulsa para reintentar. '+hint;
    schedule(30000);
  }
  async function sample(){
    if(closed||pending||document.hidden) return;
    clearTimeout(timer);
    pending=true;
    try{
      if(processId===undefined){
        button.title='Iniciando medición… '+hint;
        const child=await Neutralino.os.spawnProcess('powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand '+encoded);
        processId=child.id;
        if(closed){ stop(); return; }
      }
      watchdog=setTimeout(retry,20000);
      const id=processId;
      await Neutralino.os.updateSpawnedProcess(id,'stdIn','sample\n').catch(err=>{
        if(id===processId) throw err;
      });
    }catch{ retry(); }
  }
  window.addEventListener('spawnedProcess',({detail})=>{
    if(processId===undefined||detail.id!==processId) return;
    if(detail.action==='exit'){ processId=undefined; retry(); return; }
    if(detail.action!=='stdOut') return;
    buffer+=detail.data;
    const lines=buffer.split('\n');
    buffer=lines.pop();
    for(const line of lines){
      if(!line.trim()) continue;
      clearTimeout(watchdog);
      pending=false;
      try{
        const {cpu,ram,gpu}=JSON.parse(line);
        const metric=(n,unit)=>Number.isFinite(n)?n+' '+unit:'—';
        button.textContent='CPU '+metric(cpu,'%')+' · RAM '+metric(ram,'MiB')+' · GPU '+metric(gpu,'%');
      } catch { button.textContent=unavailable; }
      button.title=hint;
      schedule(button.textContent===unavailable?15000:2000);
    }
  });
  button.addEventListener('click',sample);
  document.addEventListener('visibilitychange',()=>document.hidden?clearTimeout(timer):sample());
  window.addEventListener('pagehide',()=>{ closed=true; stop(); });
  window.addEventListener('pageshow',()=>{ if(closed){ closed=false; sample(); } });
  sample();
})();
