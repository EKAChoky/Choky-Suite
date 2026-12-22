// ---------- v4.10: ENLACES EN VIVO PARA OBS (opción secundaria: el .html descargado sigue siendo lo principal) ----------
// Cada escena / preset / elemento publicado vive en una carpeta fija («Enlaces OBS/escena-inicio/…») con:
//   index.html   → la página que pones en OBS (no cambia nunca): enseña content.html y mira cada segundo version.txt;
//                  si cambia, carga la nueva DEBAJO y la cambia cuando ya está lista (sin parpadeo, sin recargar OBS).
//   content.html → la escena de verdad (el mismo .html de siempre). Los contadores (Meta, Top, Jarra, Subathon…) viven en el
//                  almacenamiento de la fuente con un id fijo: al cambiar de versión NO se pierden.
//   pre/…webm    → (modo ligero) las partes pesadas que no son en vivo, ya renderizadas en bucle.
// Se pueden usar de dos formas: como ARCHIVO LOCAL (funciona aunque Choky Studio esté cerrado: siempre la última versión) o
// como enlace http://127.0.0.1:52750/escena/inicio/ (un servidor local que sigue sirviendo si cierras la app).
const LK_KEY='chokyLinks', LK_REG='chokyLinkReg';
const LK_SERVERS='chokyLinkServers';
let lkCfg = Object.assign({port:52750, dir:'', server:true, keep:true, startup:false, light:false}, (()=>{ try{ return JSON.parse(localStorage.getItem(LK_KEY)||'{}'); }catch(e){ return {}; } })());
const lkSave = ()=>{ try{ localStorage.setItem(LK_KEY,JSON.stringify(lkCfg)); }catch(e){} };
const lkReg = ()=>{ try{ return JSON.parse(localStorage.getItem(LK_REG)||'{}')||{}; }catch(e){ return {}; } };
const lkRegSet = r=>{ try{ localStorage.setItem(LK_REG,JSON.stringify(r)); }catch(e){} };
const lkSlug = s=>plain(String(s||'escena')).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'escena';
async function lkDir(){ return lkCfg.dir||join(await getDir(),'Enlaces OBS'); }
function lkServerPort(){ const p=Number(lkCfg.port); return Number.isInteger(p)&&p>=1024&&p<=65535?p:52750; }
const lkUrl = (kind,slug)=>`http://127.0.0.1:${lkServerPort()}/${kind}/${slug}/`;
// la página fija que va en OBS
function lkLoader(title,ver){ return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)} · Choky Studio (enlace en vivo)</title>
<style>html,body{margin:0;background:transparent;overflow:hidden}iframe{position:fixed;inset:0;width:100vw;height:100vh;border:0;background:transparent}</style></head><body>
<script>
// Choky Studio · enlace en vivo: no lo edites. Mira version.txt cada segundo y cambia a la versión nueva sin dejar la pantalla vacía.
let ver=${JSON.stringify(String(ver))}, cur=null, loading=false;
${consumeHashSecrets.toString()}
const secrets=new Map();
function frameHash(hash){
  for(const [key,value] of secrets) hash+=(hash?'&':'#')+key+'='+encodeURIComponent(value);
  return hash;
}
function show(v){
  const url=new URL('content.html?v='+encodeURIComponent(v)+frameHash(consumeHashSecrets(secrets)),location.href);
  const f=document.createElement('iframe'); f.allow='autoplay'; f.style.opacity='0'; loading=true;
  f.onload=()=>{
    if(f.contentDocument?.URL==='about:blank') return;
    f.onload=null; f.style.opacity='1'; const old=cur; cur=f; loading=false; window.__ver=v; if(old) setTimeout(()=>old.remove(),250);
  };
  document.body.appendChild(f);
  f.contentWindow.location.replace(url.href);
}
show(ver);
setInterval(async()=>{ if(loading) return; try{ const r=await fetch('version.txt?_='+Date.now(),{cache:'no-store'}); if(!r.ok) return; const v=(await r.text()).trim(); if(v&&v!==ver){ ver=v; show(v); } }catch(e){ /* sin conexión: se queda la última versión */ } },1000);
addEventListener('hashchange',()=>{
  const incoming=location.hash, hash=consumeHashSecrets(secrets);
  if(cur) try{ cur.contentWindow.location.hash=incoming===hash?hash:frameHash(hash); }catch(e){}
});
<\/script></body></html>`; }
// el servidor (Windows PowerShell, sin instalar nada): sirve la carpeta de los enlaces en 127.0.0.1
const LK_PS = String.raw`param([int]$Port=52750,[string]$Root='.')
$ErrorActionPreference='SilentlyContinue'
$rootFull=[IO.Path]::GetFullPath($Root).TrimEnd([char]'\',[char]'/') + [IO.Path]::DirectorySeparatorChar
$tokenFile=Join-Path $rootFull '.choky-stop.token'
try {
  if(-not [IO.File]::Exists($tokenFile)){
    $tmpToken=$tokenFile+'.'+[Guid]::NewGuid().ToString('N')
    $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
    try {
      $bytes=New-Object byte[] 32
      $rng.GetBytes($bytes)
      [IO.File]::Open($tmpToken,[IO.FileMode]::CreateNew).Dispose()
      if([Environment]::OSVersion.Platform -eq [PlatformID]::Win32NT){
        $owner=[Security.Principal.WindowsIdentity]::GetCurrent().User
        $acl=[Security.AccessControl.FileSecurity]::new()
        $acl.SetAccessRuleProtection($true,$false)
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($owner,'FullControl','Allow'))
        try { Set-Acl -LiteralPath $tmpToken -AclObject $acl -ErrorAction Stop }
        catch { Write-Warning 'No se pudieron restringir los permisos del archivo de parada.'; throw }
      } else {
        chmod 600 -- $tmpToken
        if($LASTEXITCODE -ne 0){ exit 1 }
      }
      [IO.File]::WriteAllText($tmpToken,[BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant())
      try { [IO.File]::Move($tmpToken,$tokenFile) }
      catch { if(-not [IO.File]::Exists($tokenFile)){ throw } }
    } finally {
      $rng.Dispose()
      [IO.File]::Delete($tmpToken)
    }
  }
  if([IO.File]::GetAttributes($tokenFile) -band [IO.FileAttributes]::ReparsePoint){ exit 1 }
  $Token=[IO.File]::ReadAllText($tokenFile).Trim()
  if($Token -cnotmatch '^[0-9a-f]{64}$'){ exit 1 }
} catch { exit 1 }
$l=New-Object System.Net.HttpListener
$l.Prefixes.Add("http://127.0.0.1:$Port/")
$l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch { exit 1 }
$types=@{'.html'='text/html; charset=utf-8';'.txt'='text/plain; charset=utf-8';'.json'='application/json';'.webm'='video/webm';'.png'='image/png';'.js'='text/javascript'}
while($l.IsListening){
  try { $c=$l.GetContext() } catch { break }
  $r=$c.Response; $r.Headers.Add('Cache-Control','no-store')
  $hostHeader=$c.Request.Headers['Host']
  if($hostHeader -ne "127.0.0.1:$Port" -and $hostHeader -ne "localhost:$Port"){ $r.StatusCode=403; $r.Close(); continue }
  if(-not [Net.IPAddress]::IsLoopback($c.Request.RemoteEndPoint.Address)){ $r.StatusCode=403; $r.Close(); continue }
  $method=$c.Request.HttpMethod
  # RawUrl conserva los segmentos que Uri.AbsolutePath puede haber normalizado.
  $p=[Uri]::UnescapeDataString(($c.Request.RawUrl -split '[?]',2)[0]).Replace('\','/')
  if($method -cne 'GET' -and $method -cne 'HEAD' -and -not ($method -ceq 'POST' -and $p -eq '/__stop')){ $r.StatusCode=405; $r.Headers.Add('Allow','GET, HEAD'); $r.Close(); continue }
  if(-not $p.StartsWith('/') -or $p.Contains(':') -or $p.Contains([char]0) -or
    ($p -split '/' | Where-Object { $_ -eq '..' -or $_.StartsWith('.') })){
    $r.StatusCode=404; $r.Close(); continue
  }
  if($p -eq '/__ping'){
    $r.Headers.Add('Access-Control-Allow-Origin','*')
    $b=[Text.Encoding]::UTF8.GetBytes('choky ver=2'); $r.ContentLength64=$b.Length
    try { if($method -eq 'GET'){ $r.OutputStream.Write($b,0,$b.Length) } } catch {}
    $r.Close(); continue
  }
  if($p -eq '/__stop'){
    if($method -cne 'POST' -or $c.Request.ContentLength64 -ne 64){ $r.StatusCode=403; $r.Close(); continue }
    $body=''
    try {
      $reader=[IO.StreamReader]::new($c.Request.InputStream,[Text.Encoding]::ASCII,$false)
      try { $body=$reader.ReadToEnd() } finally { $reader.Dispose() }
    } catch {}
    if($body -cne $Token){ $r.StatusCode=403; $r.Close(); continue }
    $r.Close(); $l.Stop(); break
  }
  $m=[regex]::Match($p,'^/([a-z0-9]+)/([a-z0-9-]+)(/.*)?$')
  if($m.Success){ $rest=$m.Groups[3].Value; if($rest -eq ''){ $r.StatusCode=301; $r.Headers.Add('Location',$p+'/'); $r.Close(); continue }
    if($rest -eq '/'){ $rest='/index.html' }; $rel=$m.Groups[1].Value+'-'+$m.Groups[2].Value+$rest }
  elseif($p -eq '/'){ $rel='index.html' } else { $rel=$p.TrimStart('/') }
  try { $full=[IO.Path]::GetFullPath([IO.Path]::Combine($rootFull,$rel)) }
  catch { $r.StatusCode=404; $r.Close(); continue }
  if(-not $full.StartsWith($rootFull,[StringComparison]::OrdinalIgnoreCase)){ $r.StatusCode=404; $r.Close(); continue }
  $ext=[IO.Path]::GetExtension($full)
  if(-not $types.ContainsKey($ext) -or -not [IO.File]::Exists($full)){ $r.StatusCode=404; $r.Close(); continue }
  $r.ContentType=$types[$ext]
  try {
    if($method -eq 'HEAD'){ $r.ContentLength64=(Get-Item -LiteralPath $full -Force).Length }
    else { $b=[IO.File]::ReadAllBytes($full); $r.ContentLength64=$b.Length; $r.OutputStream.Write($b,0,$b.Length) }
  } catch {}
  $r.Close() }`;
// Servidor Linux. --token indica el archivo privado, para que el secreto no aparezca en la línea de comandos.
const LK_PY = String.raw`import argparse
import errno
import hmac
import os
import re
import secrets
import shutil
import stat
import tempfile
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from socketserver import TCPServer
from urllib.parse import unquote


MIME = {
    ".html": "text/html; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".json": "application/json",
    ".webm": "video/webm",
    ".png": "image/png",
    ".js": "text/javascript",
}


def check_token_file(token_file):
    info = os.fstat(token_file.fileno())
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o600:
        raise ValueError("El archivo de parada debe ser privado")


def read_token(path):
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    with os.fdopen(os.open(path, flags), "rb") as token_file:
        check_token_file(token_file)
        raw = token_file.read(129)
    token = raw.strip()
    if len(raw) > 128 or not re.fullmatch(b"[0-9a-f]{64}", token):
        raise ValueError("Archivo de parada inválido")
    return token


def load_token(path):
    try:
        return read_token(path)
    except FileNotFoundError:
        pass
    token = secrets.token_hex(32).encode("ascii")
    with tempfile.NamedTemporaryFile(dir=path.parent) as pending:
        check_token_file(pending)
        pending.write(token)
        pending.flush()
        try:
            os.link(pending.name, path)
        except FileExistsError:
            pass
        except OSError as error:
            if error.errno not in (errno.EPERM, errno.EOPNOTSUPP, errno.ENOSYS):
                raise
            # Algunos sistemas de archivos no permiten enlaces duros.
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
            try:
                fd = os.open(path, flags, 0o600)
            except FileExistsError:
                pass
            else:
                with os.fdopen(fd, "wb") as token_file:
                    check_token_file(token_file)
                    token_file.write(token)
    return read_token(path)


class LoopbackHTTPServer(HTTPServer):
    def server_bind(self):
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address


class Handler(BaseHTTPRequestHandler):
    timeout = 2

    def log_message(self, _format, *_args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def respond(self, status, length=0, headers=()):
        self.send_response(status)
        self.send_header("Content-Length", str(length))
        for name, value in headers:
            self.send_header(name, value)
        self.end_headers()

    def parse_request(self):
        if not super().parse_request():
            return False
        hosts = self.headers.get_all("Host", [])
        port = self.server.server_port
        if (len(hosts) != 1 or hosts[0].lower() not in (f"127.0.0.1:{port}", f"localhost:{port}")
                or not self.client_address[0].startswith("127.")):
            self.respond(403)
            return False
        # La línea original conserva los segmentos y las barras previos al procesamiento HTTP.
        raw_path = self.requestline.split()[1].split("?", 1)[0]
        self.route = unquote(raw_path).replace("\\", "/")
        endpoint = self.route.lower()
        if self.command not in ("GET", "HEAD") and (self.command, endpoint) != ("POST", "/__stop"):
            self.respond(405, headers=(("Allow", "GET, HEAD"),))
            return False
        if (not self.route.startswith("/") or ":" in self.route or "\0" in self.route
                or any(part.startswith(".") for part in self.route.split("/"))):
            self.respond(404)
            return False
        return True

    def do_POST(self):
        lengths = self.headers.get_all("Content-Length", [])
        if (len(lengths) != 1 or lengths[0].lstrip("0") != "64"
                or "Transfer-Encoding" in self.headers):
            self.respond(403)
            return
        if not hmac.compare_digest(self.rfile.read(64), self.server.stop_token):
            self.respond(403)
            return
        self.server.stopping = True
        self.respond(200)

    def do_GET(self):
        endpoint = self.route.lower()
        if endpoint == "/__stop":
            self.respond(403)
            return
        if endpoint == "/__ping":
            body = b"choky ver=2"
            self.respond(200, len(body), (("Access-Control-Allow-Origin", "*"),))
            if self.command == "GET":
                self.wfile.write(body)
            return

        match = re.fullmatch(r"/([a-z0-9]+)/([a-z0-9-]+)(/.*)?", self.route)
        if match:
            kind, slug, rest = match.groups()
            if rest is None:
                self.respond(301, headers=(("Location", self.route + "/"),))
                return
            relative = f"{kind}-{slug}" + ("/index.html" if rest == "/" else rest)
        else:
            relative = "index.html" if self.route == "/" else self.route.lstrip("/")

        root = self.server.root
        file = root / relative
        mime = MIME.get(file.suffix.lower())
        try:
            if not mime or file.resolve(strict=True) != file or not file.is_file():
                self.respond(404)
                return
            stream = file.open("rb")
        except (OSError, RuntimeError, ValueError):
            self.respond(404)
            return
        with stream:
            self.respond(200, os.fstat(stream.fileno()).st_size, (("Content-Type", mime),))
            if self.command == "GET":
                shutil.copyfileobj(stream, self.wfile)

    do_HEAD = do_GET


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--token", type=Path, required=True, help="archivo privado del token de parada")
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("puerto fuera de rango")
    root = args.root.resolve(strict=True)
    if not root.is_dir():
        parser.error("la raíz debe ser un directorio")
    token = load_token(args.token)
    with LoopbackHTTPServer(("127.0.0.1", args.port), Handler) as server:
        server.root = root
        server.stop_token = token
        server.stopping = False
        while not server.stopping:
            server.handle_request()


if __name__ == "__main__":
    main()
`;

const lkShellQuote = s => "'" + s.replaceAll("'", "'\\''") + "'";
async function lkProtocol(port){
  try {
    const r=await fetch(`http://127.0.0.1:${port}/__ping`,{signal:AbortSignal.timeout(900),cache:'no-store'});
    if(!r.ok) return 0;
    const body=await r.text();
    if(body==='choky ver=2') return 2;
    if(body==='choky') return 1;
  } catch(e){}
  return 0;
}
async function lkPing(port=lkServerPort()){ return await lkProtocol(port)===2; }
async function lkRequestStop(port,token){
  try {
    await fetch(`http://127.0.0.1:${port}/__stop`,{method:token?'POST':'GET',body:token,mode:'no-cors',cache:'no-store',signal:AbortSignal.timeout(2000)});
    return true;
  } catch(e){}
  return false;
}
async function lkReadStopToken(dir){
  try {
    const token=(await Neutralino.filesystem.readFile(join(dir,'.choky-stop.token'))).trim();
    if(/^[0-9a-f]{64}$/.test(token)) return token;
  } catch(e){}
}
const lkServers=(()=>{
  try {
    const entries=JSON.parse(localStorage.getItem(LK_SERVERS)||'[]');
    return new Map(entries.filter(entry=>{
      if(!Array.isArray(entry)) return false;
      const [port,dir]=entry;
      return Number.isInteger(port)&&port>=1024&&port<=65535&&typeof dir==='string'&&!!dir;
    }));
  } catch(e){ return new Map(); }
})();
function lkSaveServers(){
  try{ localStorage.setItem(LK_SERVERS,JSON.stringify([...lkServers])); }catch(e){}
}
let lkStarting;
function lkStartServer(){
  if(appClosing) return Promise.resolve('cerrando');
  if(!lkStarting) lkStarting=lkLaunchServer().finally(()=>{ lkStarting=null; });
  return lkStarting;
}
async function lkLaunchServer(){
  if(!NEU) return 'solo en el programa de PC';
  const port=lkServerPort();
  let dir;
  try{ dir=await lkDir(); }catch(e){ return 'no pude abrir la carpeta de enlaces'; }
  const protocol=await lkProtocol(port);
  if(protocol===2){
    if(!lkServers.has(port)&&await lkReadStopToken(dir)){
      lkServers.set(port,dir);
      lkSaveServers();
    }
    return 'ya está en marcha';
  }
  if(protocol===1){
    await lkRequestStop(port);
    let current=1;
    for(let i=0;i<8&&current===1;i++){
      await new Promise(r=>setTimeout(r,250));
      current=await lkProtocol(port);
    }
    if(current===1) return 'no pude parar el servidor anterior';
    if(current===2) return 'ya está en marcha';
  }
  try {
    await Neutralino.filesystem.createDirectory(dir).catch(()=>{});
    if(window.NL_OS==='Linux'){
      const root=dir.startsWith('/')?dir:'./'+dir;
      const server=join(root,'chokyserver.py'), tokenFile=join(root,'.choky-stop.token');
      await Neutralino.filesystem.writeFile(server,LK_PY);
      await Neutralino.os.execCommand(`setsid -f python3 -I ${lkShellQuote(server)} --port ${port} --root ${lkShellQuote(root)} --token ${lkShellQuote(tokenFile)} </dev/null >/dev/null 2>&1`,{background:true});
    } else {
      await Neutralino.filesystem.writeFile(join(dir,'chokyserver.ps1'),LK_PS);
      // wscript hereda la carpeta de trabajo y recibe solo el puerto.
      await Neutralino.filesystem.writeFile(join(dir,'chokyserver.vbs'),`If WScript.Arguments.Count <> 1 Then WScript.Quit 1
port = WScript.Arguments(0)
Set re = New RegExp
re.Pattern = "^[0-9]{4,5}$"
If Not re.Test(port) Then WScript.Quit 1
CreateObject("WScript.Shell").Run "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File chokyserver.ps1 -Port " & port & " -Root .", 0, False
`);
      await Neutralino.os.execCommand(`wscript //B //Nologo chokyserver.vbs ${port}`,{cwd:dir,background:true});
    }
    lkServers.set(port,dir);
    lkSaveServers();
  } catch(e){ return 'no pude arrancar el servidor'; }
  for(let i=0;i<12;i++){
    await new Promise(r=>setTimeout(r,400));
    if(await lkPing(port)) return 'en marcha';
  }
  if(!await lkReadStopToken(dir)) return 'no se pudo preparar el archivo de parada (revisa los permisos de la carpeta)';
  return 'no responde (¿otro programa usa el puerto '+port+'?)';
}
async function lkStopServer(){
  if(!NEU) return;
  await lkStarting;
  const servers=lkServers.size?[...lkServers]:[[lkServerPort(),null]];
  await Promise.all(servers.map(async([port,savedDir])=>{
    if(!await lkPing(port)) return;
    const dir=savedDir||await lkDir();
    const token=await lkReadStopToken(dir);
    if(token&&await lkRequestStop(port,token)&&!await lkPing(port)){
      lkServers.delete(port);
      lkSaveServers();
    }
  }));
}
// publica (o actualiza) un enlace. html = el .html de siempre; pre = {id: Blob} partes pre-renderizadas
async function lkPublish(kind,slug,name,html,ref,thumb,pre){ if(!NEU) throw new Error('los enlaces en vivo son del programa de PC (en el navegador usa «Descargar para OBS»)');
  const root=await lkDir(), d=join(root,kind+'-'+slug); await Neutralino.filesystem.createDirectory(root).catch(()=>{}); await Neutralino.filesystem.createDirectory(d).catch(()=>{});
  const ver=String(Date.now()); await writeTo(join(d,'content.html'),new Blob([html],{type:'text/html'}),false);
  const index=join(d,'index.html');
  // Actualiza una vez el cargador publicado antes de la limpieza de credenciales.
  if(!await exists(index)||(await Neutralino.filesystem.readFile(index)).includes("f.src='content.html?v='+encodeURIComponent(v)+location.hash"))
    await writeTo(index,new Blob([lkLoader(name,ver)],{type:'text/html'}),false);
  await Neutralino.filesystem.writeFile(join(d,'version.txt'),ver);   /* el último: así la página solo cambia cuando todo está escrito */
  const r=lkReg(), key=kind+'/'+slug; r[key]=Object.assign(r[key]||{},{kind,slug,name,ref,ver,thumb:thumb||(r[key]||{}).thumb||'',path:index,url:lkUrl(kind,slug)}); lkRegSet(r); lkList(); return r[key]; }
// ---- Escenas: publicar como enlace (+ pre-render en modo ligero) ----
const LK_HEAVY = new Set(['intro','gracias','endscreen','parallax','tunel','tunelv','stinger','fx_leak','fx_particles','fx_dust','fx_smoke','fx_vignette','fx_speed','fx_glitch','fx_confetti','fx_sparks']);
const lkPreOK = (S,L)=>{ if(L.vis===false||L.type!=='el'||!L._c||L.pre==='no') return false; const el=elOf(L._c), m=(L.beh||{}).mode||'fixed'; if(el.live||el.obsAudio||!['fixed','loop'].includes(m)) return false;
  return L.pre==='si'||LK_HEAVY.has(L._c.kind); };
const lkPreHash = (S,x)=>hashStr(JSON.stringify([x==='__bg'?S.bg:(S.layers.find(L=>L.id===x)||{}).c,x==='__bg'?null:seBox(S.layers.find(L=>L.id===x)||{box:{}}),S.W,S.H,+S.loopL||12,S.tema]));
async function lkPrerender(S,onProg){ if(!NEU) return {}; const W=S.W, H=S.H, root=await lkDir(), d=join(join(root,'escena-'+lkSlug(S.name)),'pre'); await Neutralino.filesystem.createDirectory(join(root,'escena-'+lkSlug(S.name))).catch(()=>{}); await Neutralino.filesystem.createDirectory(d).catch(()=>{});
  const parts=[]; const b=S.bg||{}; if(b.type&&b.type!=='none'&&b.type!=='video'&&b.type!=='color') parts.push('__bg'); S.layers.forEach(L=>{ sePrep(L); if(lkPreOK(S,L)) parts.push(L.id); });
  const out={}, stats={rendered:0, reused:0};
  for(let i=0;i<parts.length;i++){ if(cancel) break; const id=parts[i], h=lkPreHash(S,id), fname=`${id}_${h}.webm`, path=join(d,fname);
    if(await exists(path)){ out[id]='pre/'+fname; stats.reused++; continue; }   /* solo se vuelve a hacer lo que cambió */
    const S1=JSON.parse(seJSON(S)); S1.guides=[]; if(id==='__bg'){ S1.layers=[]; } else { S1.bg={type:'none'}; S1.layers=S1.layers.filter(L=>L.id===id); S1.layers.forEach(L=>{ L.beh={mode:'fixed'}; L.anim={in:'none',out:'none',d:0.45}; }); }
    const {job,D}=seVideoJob(S1,{vmode:'loop',vert:false,fps:60}); job.cfg=Object.assign({},job.cfg); (job.cfg._cues||[]).length=0;
    const L0=S.layers.find(L=>L.id===id), b0=L0?seBox(L0):null, dims=id==='__bg'?[W,H]:[W,H];
    let blob=await renderVideo(fname,[{job,t0:0,D}],D,'webm',(a,n)=>{ if(onProg) onProg(i,parts.length,a,n); },{dims,fps:60,noBlur:true});
    if(!blob) continue; if(blob.__file) await moveFFFile(blob,path); else await writeTo(path,blob,false); out[id]='pre/'+fname; stats.rendered++; }
  window.__lkPreStats=stats; return out; }
// las capas pre-renderizadas en un .html: cada una ocupa la escena entera (se renderizan a pantalla completa) → se cambian por «pantallas»
function lkPreScene(S,pre){ const S2=JSON.parse(seJSON(S)); S2.layers.forEach(L=>{ if(pre[L.id]){ L.box={x:0,y:0,w:S.W,h:S.H,rot:0}; L.bx=undefined; L.tf={}; L.anim={in:'none',out:'none',d:0.45}; } }); return S2; }
async function lkPublishScene(S){ await seLoadAll(S); let pre={};
  if(lkCfg.light){ status('Pre-renderizando las partes pesadas (solo lo que cambió)…'); pre=await lkPrerender(S,(i,n,a,b)=>{ prog((i+a/Math.max(1,b))/Math.max(1,n)); status(`Pre-renderizando ${i+1} de ${n} · fotograma ${a+1} de ${b}…`); }); }
  const S2=Object.keys(pre).length?lkPreScene(S,pre):S; if(S2!==S){ S2.layers.forEach(L=>{ const o=S.layers.find(x=>x.id===L.id); if(o){ L._c=o._c; L._items=o._items; L._img=o._img; } }); }
  const html=sceneObsHTML(S2,{pre}); const tc=document.createElement('canvas'); tc.width=192; tc.height=108; try{ sceneDraw(tc.getContext('2d'),192,108,S,6,{alpha:true,allVisible:true}); }catch(e){}
  return lkPublish('escena',lkSlug(S.name),S.name,html,{scene:S.id},tc.toDataURL('image/jpeg',0.7)); }
// al guardar una escena con enlace, se actualiza sola (con calma: 1,5 s después del último cambio)
let lkTimer=null; const lkQueue=new Set();
function lkAfterSave(S){ if(!NEU||!S) return; const r=lkReg(), key='escena/'+lkSlug(S.name); if(!r[key]) return; lkQueue.add(S.id); clearTimeout(lkTimer);
  lkTimer=setTimeout(async()=>{ for(const id of [...lkQueue]){ lkQueue.delete(id); const s=scStore.scenes[id]; if(!s) continue; try{ await (lkCfg.light?lkPublishLight(s):lkPublishScene(s)); }catch(e){ say('lkStatus','No se pudo actualizar el enlace de «'+s.name+'»: '+errTxt(e)); } } },1500); }
async function lkPublishLight(S){ return lkPublishScene(S); }
const seSave0 = seSave;
seSave = function(){ seSave0(); try{ if(SC.S) lkAfterSave(SC.S); }catch(e){} }; window.__sc.save=seSave;
// ---- elementos de las pestañas (Stream, Redes…): publicar el elemento como enlace; se actualiza solo al cambiar ----
function lkKitOptions(K, sn){
  const {exp}=K.state(), E=elOf(sn.cfg);
  return {id:'kit_'+K.o.tab+'_'+sn.cfg.kind,mode:'order',every:+exp.obsEvery||0,first:+exp.obsFirst||0,
    once:false,onShow:!!exp.obsShow,dyn:!!exp.obsDyn,persist:!!(E.persistable&&(exp.persist||E.alwaysOn)),live:!!E.live};
}
function lkKitSharedHash(){
  // El HTML también incorpora datos globales editados en Ajustes y Temas.
  return hashStr(JSON.stringify([profSnap(), mascotSrc(), profile.mascot, mascotShapeNow(), userThemes, FIT_MARGIN,
    sbCfg.host, sbCfg.port, sbCfg.endpoint, sbCfg.src, obsCfg.host, obsCfg.port]));
}
function lkKitHash(sn, options, sharedHash){
  return hashStr(JSON.stringify([sn, options, sharedHash, shapeFor(sn.photo), options.dyn ? cal : null]));
}
async function lkPublishKit(K, sn=K.snapshot(), options=lkKitOptions(K,sn), h=lkKitHash(sn,options,lkKitSharedHash())){
  const E=elOf(sn.cfg), tab=K.o.tab, kind=sn.cfg.kind;
  const html=obsHTML(obsRows([sn]),options);
  let thumb;
  if (curTab===tab && K.state().kind===kind){
    const tc=document.createElement('canvas'); tc.width=192; tc.height=108;
    try{ elDraw(tc.getContext('2d'),192,108,E.still?E.still(sn.cfg):1,sn.cfg,true); thumb=tc.toDataURL('image/jpeg',0.7); }catch(e){}
  }
  return lkPublish(tab,lkSlug(kind),E.label,html,{tab,kind,h},thumb);
}
// Los enlaces publicados se actualizan desde cualquier pestaña. Solo se dibuja la miniatura visible.
if (NEU){
  let updating=false;
  setInterval(async()=>{
    if (busy || updating) return;
    const entries=Object.values(lkReg());
    if (!entries.length) return;
    let sharedHash;
    updating=true;
    try{
      for (const entry of entries){
        if (busy) break;
        const ref=entry?.ref;
        const K=ref?.tab && KIT[ref.tab];
        if (!K?.o?.kinds.includes(ref.kind)) continue;
        try{
          sharedHash ??= lkKitSharedHash();
          const sn=K.snapshot(ref.kind), options=lkKitOptions(K,sn), h=lkKitHash(sn,options,sharedHash);
          if (h!==ref.h){
            sharedHash=undefined;
            await lkPublishKit(K,sn,options,h);
          }
        }catch(e){}
      }
    }finally{
      updating=false;
    }
  },2000);
}
// ---- panel «Enlaces en vivo» (Ajustes) y «Mis enlaces de OBS» ----
function lkCopy(txt,who,secret=false){ (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject())
  .then(()=>say(who||'lkStatus',secret?'Enlace con contraseñas copiado.':'Copiado: '+txt))
  .catch(()=>say(who||'lkStatus',secret?'No se pudo copiar el enlace con contraseñas.':'Cópialo a mano: '+txt)); }
function lkList(){ const box=$('lkList'); if(!box) return; const r=Object.values(lkReg()); box.innerHTML=r.length?r.map(v=>`<div class="lkrow"><img src="${esc(v.thumb||'')}" alt="" width="96" height="54"><div><b>${esc(v.name)}</b><br><code>${esc(v.url)}</code><br><small class="hint">${esc(v.path)}</small></div>
  <div class="btnrow"><button data-lkc="${esc(v.url)}">Copiar enlace para OBS</button><button data-lksecret="${esc(v.url)}">Copiar enlace con contraseñas</button><button data-lkc="${esc(v.url)}#test">#test</button><button data-lkc="${esc(v.url)}#vertical">#vertical</button><button data-lkc="${esc(v.path)}">Copiar archivo local</button><button data-lkdel="${esc(v.kind+'/'+v.slug)}">Quitar de la lista</button></div></div>`).join(''):'<p class="hint">Todavía no hay enlaces. En Escenas: «Publicar como enlace en vivo»; en Stream y las demás pestañas: «Enlace en vivo para OBS».</p>'; }
function lkFill(){ if(!$('lkPort')) return; $('lkPort').value=lkServerPort(); $('lkDir').value=lkCfg.dir; $('lkServer').checked=!!lkCfg.server; $('lkKeep').checked=!!lkCfg.keep; $('lkStartup').checked=!!lkCfg.startup; $('lkLight').checked=!!lkCfg.light; lkList(); }
async function lkStartupLinux(on){
  try {
    const home=await Neutralino.os.getEnv('HOME');
    if(!home) throw new Error('No se encontró la carpeta personal');
    const config=join(home,'.config'), autostart=join(config,'autostart');
    const file=join(autostart,'chokystudio-enlaces.desktop');
    if(!on){
      await Neutralino.filesystem.remove(file).catch(()=>{});
      say('lkStatus','Ya no se abre con Linux.');
      return;
    }
    const cwd=window.NL_CWD||window.NL_PATH||'';
    let exe=window.NL_ARGS?.[0];
    if(!exe||!cwd||/[\r\n]/.test(exe+cwd)) throw new Error('No se encontró la ruta de Choky Studio');
    if(exe.includes('/')&&!exe.startsWith('/')) exe=join(cwd,exe.replace(/^\.\//,''));
    if(exe.startsWith('/usr/lib/chokystudio/')) exe='/usr/bin/chokystudio';
    // Primero se escapa el argumento Exec y después el valor de la entrada de escritorio.
    const escapeValue=s=>s.replaceAll('\\','\\\\');
    const exec=escapeValue(exe.replace(/["\\$`]/g,'\\$&').replaceAll('%','%%'));
    await Neutralino.filesystem.createDirectory(config).catch(()=>{});
    await Neutralino.filesystem.createDirectory(autostart).catch(()=>{});
    await Neutralino.filesystem.writeFile(file,`[Desktop Entry]\nType=Application\nName=Choky Studio\nExec="${exec}"\nPath=${escapeValue(cwd)}\nTerminal=false\n`);
    say('lkStatus','Se abrirá al iniciar sesión en Linux.');
  } catch(e){ say('lkStatus','No pude cambiar el inicio con Linux: '+errTxt(e)); }
}
async function lkStartup(on){ if(!NEU) return; if(window.NL_OS==='Linux') return lkStartupLinux(on); try{ const app=await Neutralino.os.getEnv('APPDATA'), f=join(app,'Microsoft\\Windows\\Start Menu\\Programs\\Startup\\' + (window.NL_APPID==='com.chokystudio.beta' ? 'ChokyStudioBeta.vbs' : 'ChokyStudio.vbs')), exe=(window.NL_ARGS&&NL_ARGS[0])||'';
    if(on&&exe){ await Neutralino.filesystem.writeFile(f,`CreateObject("WScript.Shell").Run """${exe}""", 7, False\r\n`); say('lkStatus','Se abrirá con Windows, minimizado.'); }
    else { await Neutralino.filesystem.remove(f).catch(()=>{}); say('lkStatus','Ya no se abre con Windows.'); } }catch(e){ say('lkStatus','No pude cambiar el inicio con Windows: '+errTxt(e)); } }
document.addEventListener('click',async e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.lkc){ lkCopy(b.dataset.lkc); return; }
  if(b.dataset.lksecret){ lkCopy(secretLink(b.dataset.lksecret),'lkStatus',true); return; }
  if(b.dataset.lkdel){ const r=lkReg(); delete r[b.dataset.lkdel]; lkRegSet(r); lkList(); return; }
  if(b.id==='lkTestSrv'){ say('lkStatus','Arrancando…'); say('lkStatus','Servidor: '+await lkStartServer()); return; }
  if(b.id==='scLink'){ if(!NEU){ say('scSt','Los enlaces en vivo son del programa de PC. En el navegador usa «Descargar la escena para OBS».'); return; }
    run(`Enlace en vivo · ${SC.S.name}`, async ()=>{ const v=await lkPublishScene(SC.S); if(lkCfg.server) await lkStartServer(); saved={dir:true,path:v.path,size:0,count:1}; say('scSt',`Enlace listo: ${v.url} (o el archivo ${v.path}). Al cambiar la escena, OBS se actualiza solo.`); lkCopy(v.url,'scSt'); }); return; }
  if(b.dataset.kitlink!==undefined){ const K=KIT[b.dataset.kitlink]; if(!K) return; if(!NEU){ say(b.dataset.kitlink+'_st','Los enlaces en vivo son del programa de PC. En el navegador usa «Descargar para OBS».'); return; }
    run(`Enlace en vivo · ${K.o.tab}`, async ()=>{ await K.loadAssets(); const v=await lkPublishKit(K); if(lkCfg.server) await lkStartServer(); saved={dir:true,path:v.path,size:0,count:1}; say(b.dataset.kitlink+'_st',`Enlace listo: ${v.url}. Al cambiar los ajustes, OBS se actualiza solo.`); lkCopy(v.url,b.dataset.kitlink+'_st'); }); return; } });
document.addEventListener('change',e=>{ const t=e.target; if(!t.id||!/^lk/.test(t.id)) return;
  if(t.id==='lkPort'){ lkCfg.port=clamp(Math.round(+t.value||52750),1024,65535); t.value=lkCfg.port; }
  if(t.id==='lkDir') lkCfg.dir=t.value.trim(); if(t.id==='lkServer') lkCfg.server=t.checked; if(t.id==='lkKeep') lkCfg.keep=t.checked; if(t.id==='lkLight') lkCfg.light=t.checked;
  if(t.id==='lkStartup'){ lkCfg.startup=t.checked; lkStartup(t.checked); } lkSave(); });
/* v4.10: «Modo ligero» escondido (el pre-render funciona pero en las pruebas no bajó el tiempo por fotograma: ver PENDIENTES.md) */
lkCfg.light=false;
let lkStartupTimer;
appBeforeExit=async()=>{
  clearTimeout(lkStartupTimer);
  if(!lkCfg.keep) await lkStopServer();
};
lkFill();
// Al abrir el programa se arranca el servidor si está activado y hay enlaces.
if(NEU){
  lkStartupTimer=setTimeout(()=>{ if(lkCfg.server&&Object.keys(lkReg()).length) lkStartServer().then(s=>say('lkStatus','Servidor de enlaces: '+s)); },2500);
}
window.__lk={cfg:()=>lkCfg, reg:lkReg, loader:lkLoader, ps:LK_PS, publish:lkPublish, publishScene:lkPublishScene, prerender:lkPrerender, slug:lkSlug, preOK:lkPreOK, publishKit:lkPublishKit, start:lkStartServer, stop:lkStopServer, ping:lkPing, afterSave:lkAfterSave};
