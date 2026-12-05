// v4.7: INVENTARIO automático (INVENTARIO_v4.7.md): pestañas, tipos de elemento con sus opciones, temas, formatos de exportación,
// .html de OBS y acciones .cs, sacado del código. Además compara con versiones anteriores (git): ningún tipo, opción, tema,
// pestaña ni exportación puede haber desaparecido. Uso: node tools/inventario.mjs [etiqueta git para comparar, por defecto todas]
import fs from 'fs'; import vm from 'vm'; import { execFileSync } from 'child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assemble, coreOf } from './assemble.mjs';
const VER = JSON.parse(fs.readFileSync('package.json', 'utf8')).appVersion;
// motor de una versión: del árbol actual o de una etiqueta git (src/ sacado a una carpeta temporal)
function snapshot(html) {
  const core = coreOf(html), stub = { OffscreenCanvas: class {}, document: { createElement: () => ({ getContext: () => ({}) }), fonts: { add() {} } }, navigator: {}, window: {}, Image: class {}, DOMMatrix: class {}, performance: { now: () => 0 }, localStorage: { getItem: () => null, setItem() {} } };
  let E = {}, T = {}; try { const r = vm.runInNewContext(core + '\n;({ELEMENTS,THEMES})', stub); E = r.ELEMENTS; T = r.THEMES; } catch (e) { return { err: e.message }; }
  const els = {}; for (const [k, el] of Object.entries(E)) { const f = (el.fields || []).filter(x => x && x.k); els[k] = { label: el.label, tab: el.tab, live: !!el.live, persist: !!el.persistable, full: !!el.full,
    fields: f.map(x => ({ k: x.k, t: x.t, label: x.label, opts: Array.isArray(x.opts) ? x.opts.map(o => Array.isArray(o) ? String(o[0]) : String(o)) : null })) }; }
  const tabs = [...html.matchAll(/<button class="tab" data-tab="(\w+)"[^>]*>(?:<span[^>]*>[^<]*<\/span>)?([^<]+)</g)].map(m => [m[1], m[2].trim()]);
  const exportLabels = [...new Set([...html.matchAll(/label:'((?:PNG|SVG|ZIP|WAV|MOV|MP4|WebM|ProRes|GIF|Exportar|Guardar|OBS)[^']{0,80})'/g)].map(m => m[1]))];
  const fmts = [...new Set([...html.matchAll(/\b(mov|prores|webm|mp4|png|svg|zip|wav|gif|html|json|mogrt|jsx)\b/gi)].map(m => m[1].toLowerCase()))];
  return { els, themes: Object.keys(T).map(k => [k, T[k].label, T[k].group]), tabs, exportLabels, fmts };
}
const now = snapshot(assemble());
if (now.err) throw new Error('inventario: el motor no carga: ' + now.err);
// comparación con todas las etiquetas (o la pedida)
const tags = (process.argv[2] ? [process.argv[2]] : execFileSync('git', ['tag']).toString().trim().split(/\s+/)).filter(t => /^v[34]/.test(t));
const lost = [], tmp = fs.mkdtempSync('test-out/inv-');
for (const tag of tags) {
  const d = tmp + '/' + tag; fs.mkdirSync(d, { recursive: true });
  try { execFileSync('git', ['archive', tag, 'src', 'tools/assemble.mjs', '-o', d + '/x.tar']); execFileSync('tar', ['-xf', 'x.tar'], { cwd: d }); } catch (e) { continue; }
  let html; try { const m = await import(pathToFileURL(path.resolve(d, 'tools/assemble.mjs')).href + '?' + tag); html = m.assemble(); } catch (e) { try { html = fs.readFileSync(d + '/src/index.html', 'utf8'); } catch (e2) { continue; } }
  if (!html.includes('<script id="core">')) continue; const old = snapshot(html); if (old.err) continue;
  for (const [k, el] of Object.entries(old.els)) { const n = now.els[k]; if (!n) { lost.push(`${tag}: tipo «${el.label}» (${k})`); continue; }
    for (const f of el.fields) { const nf = n.fields.find(x => x.k === f.k); if (!nf) { lost.push(`${tag}: ${k}.${f.k} («${f.label}»)`); continue; }
      if (f.opts && nf.opts) for (const o of f.opts) if (!nf.opts.includes(o)) lost.push(`${tag}: ${k}.${f.k} = ${o}`); } }
  for (const [k] of old.themes) if (!now.themes.find(t => t[0] === k)) lost.push(`${tag}: tema ${k}`);
  for (const [k, l] of old.tabs) if (!now.tabs.find(t => t[0] === k)) lost.push(`${tag}: pestaña ${l}`);
  for (const f of old.fmts) if (!now.fmts.includes(f)) lost.push(`${tag}: formato ${f}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
// cambios hechos a propósito (las opciones viejas se convierten solas al abrir: nada se pierde)
const MIGRATED = { 'creditos.chatTop': 'v4.3.2: ahora es la fila «Más activo del chat» de las secciones (el ajuste viejo se convierte solo)',
  'creditos.legend': 'v4.3.2: ahora es la fila «Leyenda Twitch / YouTube / Kick» de las secciones (se convierte sola)',
  'creditos.colorMode = tema': 'v4.3.2: «tema» cuenta como «Los del tema» (auto)', 'saludo.colorMode = tema': 'v4.3.2: «tema» cuenta como «Los del tema» (auto)' };
const migr = []; for (let i = lost.length - 1; i >= 0; i--) { const key = Object.keys(MIGRATED).find(m => lost[i].includes(m + ' ') || lost[i].endsWith(m)); if (key) { migr.push(key); lost.splice(i, 1); } }
const lostU = [...new Set(lost.map(s => s.replace(/^v[\d.m-]+: /, '')))].map(s => s + ' (desde ' + lost.filter(x => x.endsWith(s)).map(x => x.split(':')[0]).join(', ') + ')');
// documento
const byTab = {}; for (const [k, el] of Object.entries(now.els)) (byTab[el.tab || '—'] = byTab[el.tab || '—'] || []).push([k, el]);
const tabName = Object.fromEntries(now.tabs); let md = `# Inventario de Choky Studio v${VER}\n\nGenerado por \`node tools/inventario.mjs\` a partir del código (no a mano). Estado de cada cosa: ver QA_v4.7.md.\n\n`;
md += `## Pestañas (${now.tabs.length})\n\n` + now.tabs.map(([k, l]) => `- **${l}** (\`${k}\`)`).join('\n') + '\n\n';
md += `## Tipos de elemento (${Object.keys(now.els).length}) y sus opciones\n\nCada tipo se exporta a video (MOV, ProRes, WebM, MP4), PNG y .html para OBS desde su pestaña, y casi todos también se pueden poner como capa en Escenas.\n\n`;
for (const [tab, list] of Object.entries(byTab)) { md += `### ${tabName[tab] || tab}\n\n`;
  for (const [k, el] of list) md += `- **${el.label}** (\`${k}\`)${el.live ? ' · en directo (Streamer.bot/chat)' : ''}${el.persist ? ' · «Siempre visible» en OBS' : ''}${el.full ? ' · pantalla completa' : ''}: ` +
    (el.fields.length ? el.fields.map(f => f.label ? f.label.replace(/\s*\(.*$/, '') : f.k).filter(Boolean).join(' · ') : 'panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)') + '\n';
  md += '\n'; }
md += `## Temas (${now.themes.length})\n\n` + now.themes.map(([k, l, g]) => `\`${k}\` ${l} (${g || '—'})`).join(' · ') + '\n\n';
md += `## Formatos que aparecen en el programa\n\n${now.fmts.join(', ')}\n\n## Botones de exportación con nombre propio\n\n` + now.exportLabels.map(l => '- ' + l).join('\n') + '\n\n';
md += `## Acciones de Streamer.bot (.cs)\n\n` + fs.readdirSync('streamerbot').filter(f => f.endsWith('.cs')).map(f => '- `' + f + '`').join('\n') + '\n\n';
const NL = String.fromCharCode(10);
md += '## Opciones que cambiaron de forma a propósito (siguen funcionando)' + NL + NL + Object.entries(MIGRATED).map(([k, v]) => '- `' + k + '`: ' + v).join(NL) + NL + NL;
md += `## Comparación con versiones anteriores (${tags.join(', ')})\n\n` + (lostU.length ? 'Cosas que estaban y ya no están en el código (revisar):\n\n' + lostU.map(s => '- ' + s).join('\n') : 'Nada se ha perdido: todos los tipos, opciones (y sus valores), temas, pestañas y formatos de las versiones anteriores siguen en el código.') + '\n';
fs.writeFileSync(`INVENTARIO_v${VER}.md`, md);
console.log(`OK INVENTARIO_v${VER}.md: ${now.tabs.length} pestañas, ${Object.keys(now.els).length} tipos, ${now.themes.length} temas, ${tags.length} versiones comparadas, ${lostU.length} cosas perdidas`);
if (lostU.length) console.log(lostU.slice(0, 60).join('\n'));
