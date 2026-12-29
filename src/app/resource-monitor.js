
(function initResourceMonitor(){
  const button=$('resourceStats'), pid=Number(window.NL_PID);
  const unavailable='CPU — · RAM — · GPU —';
  if(!NEU||window.NL_OS!=='Windows'||!Number.isSafeInteger(pid)||pid<=0){
    button.disabled=true;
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
          $gpu=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue | Where-Object {
            $_.Name -match '^pid_([0-9]+)_' -and $ids -contains [int]$Matches[1]
          })
          $gpu=($gpu | Measure-Object UtilizationPercentage -Maximum).Maximum
        }
        $time=$clock.Elapsed.TotalSeconds
        $delta=0
        $ram=0
        $current=@{}
        foreach ($p in Get-Process -Id $ids -ErrorAction SilentlyContinue) {
          $current[$p.Id]=$p.CPU
          if ($prev.ContainsKey($p.Id)) { $delta+=[math]::Max(0,$p.CPU-$prev[$p.Id]) }
          $ram+=$p.PrivateMemorySize64
        }
        $cpu=if ($last -gt 0 -and $time -gt $last) { [math]::Round(100*$delta/($time-$last)/[Environment]::ProcessorCount,1) }
        $prev=$current
        $last=$time
        $step++
        @{cpu=$cpu;ram=[math]::Round($ram/1MB);gpu=$gpu} | ConvertTo-Json -Compress
      } catch { '{}'}
    }`;
  const encoded=btoa(query.replace(/[\s\S]/g, '$&\0'));
  let processId, timer, pending=false, buffer='';
  const reset=()=>{
    clearInterval(timer);
    button.textContent=unavailable;
    button.disabled=true;
  };
  async function sample(){
    if(pending||document.hidden) return;
    pending=true;
    try { await Neutralino.os.updateSpawnedProcess(processId,'stdIn','sample\n'); }
    catch { reset(); }
  }

  window.addEventListener('spawnedProcess',({detail})=>{
    if(detail.id!==processId) return;
    if(detail.action==='exit'){ reset(); return; }
    if(detail.action!=='stdOut') return;
    buffer+=detail.data;
    const lines=buffer.split('\n');
    buffer=lines.pop();
    for(const line of lines){
      try{
        const {cpu,ram,gpu}=JSON.parse(line);
        button.textContent=`CPU ${cpu==null?'—':cpu+' %'} · RAM ${ram==null?'—':ram+' MiB'} · GPU ${gpu==null?'—':gpu+' %'}`;
      } catch { button.textContent=unavailable; }
    }
    if(lines.length) pending=false;
  });
  async function start(){
    try{
      const child=await Neutralino.os.spawnProcess('powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand '+encoded);
      processId=child.id;
      button.addEventListener('click',sample);
      timer=setInterval(sample,2000);
      sample();
    } catch { reset(); }
  }
  window.addEventListener('ready',start,{once:true});
  window.addEventListener('pagehide',()=>{
    clearInterval(timer);
    if(processId!==undefined) Neutralino.os.updateSpawnedProcess(processId,'exit').catch(()=>{});
  });
})();

