// v4.7: las acciones de Streamer.bot (streamerbot/*.cs) COMPILAN y no piden permisos peligrosos.
// Se compilan con el csc de .NET Framework 4 (el mismo .NET que usa Streamer.bot), con un CPH de mentira (dynamic: cualquier llamada
// de Streamer.bot compila) y un JsonConvert de mentira. Permisos: nada de archivos, procesos, registro ni red salvo lo permitido.
// Uso: node tools/cs.test.mjs
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync } from 'child_process';
import { skip } from './proc.mjs';
if (process.platform !== 'win32') skip('requiere .NET Framework en Windows');
const CSC = 'C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe', fails = [], ok = (c, m) => { console.log((c ? '  OK  ' : '  FALLO ') + m); if (!c) fails.push(m); };
if (!fs.existsSync(CSC)) skip('falta csc.exe de .NET Framework');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'chokycs-'));
fs.writeFileSync(path.join(T, '_stub.cs'), `using System; using System.Collections.Generic;
public class CPHInlineBase { public dynamic CPH = null; public Dictionary<string, object> args = new Dictionary<string, object>(); }
namespace Newtonsoft.Json { public static class JsonConvert { public static string SerializeObject(object o) { return ""; } public static T DeserializeObject<T>(string s) { return default(T); } } }`);
// red permitida: solo la API pública de Kick (para el shoutout de Kick) y el WebSocket local de Streamer.bot (WebsocketBroadcastJson)
const NET_OK = [/^https:\/\/kick\.com\/api\/v2\/channels\//];
for (const f of fs.readdirSync('streamerbot').filter(f => f.endsWith('.cs'))) {
  const src = fs.readFileSync('streamerbot/' + f, 'utf8');
  ok(/public class CPHInline\b/.test(src) && /public bool Execute\(\)/.test(src), `${f}: tiene la forma de una acción de Streamer.bot (CPHInline.Execute)`);
  fs.writeFileSync(path.join(T, f), src.replace(/public class CPHInline\b/, 'public class CPHInline : CPHInlineBase'));
  let out = ''; try { out = execFileSync(CSC, ['/nologo', '/target:library', '/r:Microsoft.CSharp.dll', '/r:System.Core.dll', '/out:' + path.join(T, f + '.dll'), path.join(T, '_stub.cs'), path.join(T, f)], { encoding: 'utf8' }); }
  catch (e) { out = String(e.stdout || '') + String(e.stderr || '') || e.message; ok(false, `${f}: no compila — ${out.split(/\r?\n/).filter(l => /error/.test(l)).slice(0, 3).join(' | ')}`); continue; }
  const warns = out.split(/\r?\n/).filter(l => /warning CS/.test(l) && !/CS0168|CS0219/.test(l));
  ok(fs.existsSync(path.join(T, f + '.dll')), `${f}: compila${warns.length ? ' (avisos: ' + warns.slice(0, 2).join(' | ') + ')' : ''}`);
  // los comandos del chat que cambian cosas: solo broadcaster y moderadores
  if (/moderadores/.test(src.split('public class')[0])) ok(/if \(!Permitido\(\)\) return false;/.test(src) && /isModerator/.test(src), `${f}: comprueba que sea el broadcaster o un moderador`);
  // permisos
  const risky = ['File.', 'Directory.', 'Process.', 'Registry', 'Environment.Exit', 'Assembly.Load', 'DllImport'].filter(k => src.includes(k));
  const urls = [...src.matchAll(/"(https?:\/\/[^"]+)"/g)].map(m => m[1]).filter(u => !NET_OK.some(r => r.test(u)));
  ok(!risky.length && !urls.length, `${f}: sin permisos peligrosos (archivos, procesos, registro)${/WebRequest/.test(src) ? ', red solo a la API pública de Kick' : ', sin red'}${risky.length || urls.length ? ' — ' + risky.concat(urls).join(', ') : ''}`);
}
fs.rmSync(T, { recursive: true, force: true });
console.log(fails.length ? `\nCS: ${fails.length} fallos` : '\nCS: TODO OK'); process.exit(fails.length ? 1 : 0);
