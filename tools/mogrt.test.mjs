// v4.4 M3: comprobaciones del script de After Effects (after-effects/ChokyCarteles.jsx) SIN After Effects.
// 1) Sintaxis ES3 (ExtendScript: sin let/const/flechas/plantillas). 2) Lo ejecuta contra un After Effects simulado (Proxy) en modo
// automático (como AfterFX.exe -r): 9 carteles × 4 tamaños, 60 fps, desenfoque de movimiento, regiones protegidas, controles en
// Gráficos esenciales y exportación .mogrt. 3) Cada expresión creada es JavaScript válido. 4) Evalúa las expresiones clave con datos
// de prueba: texto sin asteriscos + salto de línea al ancho máximo, palabras de acento (selector por expresión), cajas que crecen con el texto.
// Si After Effects está instalado, además lo ejecuta de verdad (AfterFX.exe -r) y comprueba los .mogrt.
// Uso: node tools/mogrt.test.mjs
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { checker } from './kit-helpers.mjs';
const C = checker(), SRC = fs.readFileSync('after-effects/ChokyCarteles.jsx', 'utf8');
C.check(!/\b(let|const)\s|=>|`/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'ExtendScript: sin let/const, funciones flecha ni plantillas `…`');
// ---------- After Effects simulado ----------
const exprs = [], egp = [], comps = [], calls = {};
function mk(p) { const t = function () {}, own = new Map();   // propiedades propias aparte (las de una función, como name, no se pueden escribir)
  return new Proxy(t, { get(o, k) { if (k === Symbol.toPrimitive) return () => p; if (k === 'toString' || k === 'valueOf') return () => p; if (own.has(k)) return own.get(k); if (k === 'expression') return ''; if (k === 'prototype' || k === 'apply' || k === 'call' || k === 'bind') return o[k]; const v = mk(p + '.' + String(k)); own.set(k, v); return v; },
    set(o, k, v) { if (k === 'expression') exprs.push({ p, e: v }); own.set(k, v); return true; },
    apply(o, th, args) { const name = p.split('.').pop(); calls[name] = (calls[name] || 0) + 1;
      if (name === 'addToMotionGraphicsTemplateAs') egp.push(args[1]); if (name === 'write' && process.env.DBG) console.log(String(args[0]).slice(0, 600));
      if (name === 'addComp') { const c = mk('comp:' + args[0]); comps.push({ name: args[0], w: args[1], h: args[2], d: args[4], fps: args[5], c }); return c; }
      return mk(p + '()'); } }); }
class Panel {} class Window { constructor() { return mk('win'); } } class MarkerValue { constructor(n) { this.n = n; calls.marker = (calls.marker || 0) + 1; } }
const app = mk('app'), ParagraphJustification = mk('PJ'), Folder = function () { return mk('folder'); }, File = function () { return mk('file'); };
const $ = { fileName: 'C:/x/ChokyCarteles.jsx', getenv: k => k === 'CHOKY_HEADLESS' ? '1' : '' };
let ran = true; try { new Function('Panel', 'Window', 'app', 'ParagraphJustification', 'MarkerValue', 'Folder', 'File', '$', SRC)(Panel, Window, app, ParagraphJustification, MarkerValue, Folder, File, $); }
catch (e) { ran = false; C.check(false, 'El script se ejecuta sin errores: ' + e.message); }
C.check(ran, 'El script se ejecuta entero en modo automático (como AfterFX.exe -r)');
C.check(comps.length === 36 && comps.every(c => c.fps === 60), `Composiciones: ${comps.length} (9 carteles × 4 tamaños), todas a 60 fps`);
const sz = [...new Set(comps.map(c => c.w + 'x' + c.h))]; C.check(['2560x1440', '1920x1080', '3840x2160', '1080x1920'].every(s => sz.includes(s)), 'Tamaños: ' + sz.join(', '));
C.check(comps.every(c => c.c.motionBlur === true), 'Desenfoque de movimiento activado en todas');
C.check((calls.marker || 0) >= 72, `Regiones protegidas de entrada y salida: ${calls.marker} marcadores`);
C.check((calls.exportAsMotionGraphicsTemplate || 0) === 36, `Exporta ${calls.exportAsMotionGraphicsTemplate} .mogrt`);
const need = ['Tema', 'Color acento', 'Borde', 'Tamaño del texto', 'Ancho máximo (px)', 'Relleno', 'Entrada', 'Velocidad', 'Posición', 'Escala', 'Inclinación', 'Titular (*acento*)', 'Título (*acento*)', 'Dato (*acento*)', 'Mostrar pegatina', 'Subrayado'];
C.check(need.every(n => egp.includes(n)), `Gráficos esenciales: ${new Set(egp).size} controles distintos (textos, colores, borde, tema, posición/escala/inclinación, relleno, ancho máximo, mostrar/ocultar, entrada, velocidad)` + (need.filter(n => !egp.includes(n)).length ? ' FALTAN ' + need.filter(n => !egp.includes(n)) : ''));
// ---------- expresiones: sintaxis ----------
const bad = exprs.filter(x => { try { new Function('thisComp', 'time', 'text', 'value', 'selectorValue', 'textIndex', 'sourceRectAtTime', 'createPath', x.e); return false; } catch (e) { x.err = e.message; return true; } });
C.check(bad.length === 0, `${exprs.length} expresiones, todas con sintaxis válida` + (bad.length ? ': ' + bad.slice(0, 3).map(b => b.p + ' → ' + b.err).join(' | ') : ''));
C.check(exprs.some(x => /sourceRectAtTime/.test(x.e)) && exprs.some(x => /textIndex/.test(x.e)) && exprs.some(x => /setFontSize/.test(x.e)), 'Usa sourceRectAtTime (tamaño automático), selector por expresión (acentos) y estilo de texto por expresión');
// ---------- expresiones: lógica ----------
const ctl = { 'Tema': 2, 'Tamaño del texto': 64, 'Ancho máximo (px)': 500, 'Mayúsculas': 0, 'Relleno': 30, 'Mostrar etiqueta': 1, 'Velocidad': 100, 'Duración entrada': 0.7, 'Intensidad': 100, 'Entrada': 1, 'Escala': 100, 'Posición': [1280, 720] };
// como After Effects: el valor de la expresión es el de su última sentencia (eval)
const run = (e, env) => new Function('thisComp', 'time', 'text', 'value', 'selectorValue', 'textIndex', 'sourceRectAtTime', 'createPath', '__e', 'return eval(__e)')(env.thisComp, env.time ?? 2, env.text, null, env.selectorValue ?? 100, env.textIndex, env.srat, (...a) => a, e);
const comp = (src, rects) => ({ duration: 5, width: 2560, height: 1440, layer: n => ({ text: { sourceText: { toString: () => src[n.replace('EDITAR ', '')] ?? '' } }, effect: k => () => ctl[k], sourceRectAtTime: () => rects[n] || { left: 0, top: 0, width: 100, height: 50 } }) });
const txtExpr = exprs.find(x => /setFontSize/.test(x.e) && /"EDITAR TEXTO"/.test(x.e) && /Mayúsculas/.test(x.e)).e; let out = null;
const text = { sourceText: { style: { setFontSize(fs) { return { setText(t) { out = { fs, t }; return t; } }; } } } };
const SRC_TXT = '*No actualices* todavía, espera al parche de la semana que viene';
run(txtExpr, { thisComp: comp({ ETIQUETA: SRC_TXT, TEXTO: SRC_TXT }, {}), text });
C.check(out && !out.t.includes('*') && out.t.includes('\r') && out.t.replace(/\r/g, ' ') === SRC_TXT.replace(/\*/g, '') && out.fs > 0, `Texto: sin asteriscos y salta de línea al ancho máximo («${out && out.t.replace(/\r/g, ' ⏎ ')}»)`);
const selExpr = exprs.find(x => /textIndex/.test(x.e)).e, chars = SRC_TXT.replace(/[*\s]/g, ''), acc = [];
for (let i = 1; i <= chars.length; i++) acc.push(run(selExpr, { thisComp: comp({ TEXTO: SRC_TXT, ETIQUETA: SRC_TXT }, {}), textIndex: i, selectorValue: 100 }));
const want = [...'Noactualices'].map(() => 100).concat([...chars.slice(12)].map(() => 0));
C.check(JSON.stringify(acc) === JSON.stringify(want), 'Acento: solo las letras entre asteriscos («No actualices») cambian de color');
const boxExpr = exprs.find(x => /\[bw,bh\];$/.test(x.e)).e, small = run(boxExpr, { thisComp: comp({}, { ETIQUETA: { left: 0, top: 0, width: 200, height: 22 }, TEXTO: { left: 0, top: 0, width: 300, height: 60 } }) }),
  big = run(boxExpr, { thisComp: comp({}, { ETIQUETA: { left: 0, top: 0, width: 200, height: 22 }, TEXTO: { left: 0, top: 0, width: 900, height: 140 } }) });
C.check(big[0] > small[0] && big[1] > small[1], `La caja crece con el texto (${small.map(Math.round)} → ${big.map(Math.round)})`);
const scl = exprs.find(x => /back\(p\)/.test(x.e) && /100\*s\*f/.test(x.e)).e, s0 = run(scl, { thisComp: comp({}, {}), time: 0.05 }), s1 = run(scl, { thisComp: comp({}, {}), time: 0.5 }), s2 = run(scl, { thisComp: comp({}, {}), time: 2 }), s3 = run(scl, { thisComp: comp({}, {}), time: 4.98 });
C.check(s0[0] < 60 && s1[0] > 100 && Math.abs(s2[0] - 100) < 0.01 && s3[0] < 20, `Entrada «Pop con rebote»: crece, se pasa (rebote ${s1[0].toFixed(0)} %), se queda al 100 % y sale (${s0[0].toFixed(0)} → ${s1[0].toFixed(0)} → ${s2[0].toFixed(0)} → ${s3[0].toFixed(0)})`);
// ---------- After Effects de verdad (si está instalado) ----------
const adobeRoots = process.platform === 'win32' ? ['C:/Program Files/Adobe'] : [];
const roots = adobeRoots.filter(fs.existsSync).flatMap(r => fs.readdirSync(r).filter(d => /After Effects/i.test(d)).map(d => path.join(r, d, 'Support Files', 'AfterFX.exe'))).filter(fs.existsSync);
if (roots.length) { try { execFileSync(roots[0], ['-r', path.resolve('after-effects/ChokyCarteles.jsx')], { env: Object.assign({}, process.env, { CHOKY_HEADLESS: '1' }), timeout: 1800000 });
    const m = fs.existsSync('after-effects/mogrt') ? fs.readdirSync('after-effects/mogrt').filter(f => f.endsWith('.mogrt')) : []; C.check(m.length === 36, `After Effects real: ${m.length} .mogrt en after-effects/mogrt`); }
  catch (e) { C.check(false, 'After Effects real: ' + e.message); } }
else console.log('  (After Effects no está instalado en este PC: no se generan los .mogrt de verdad; ver GUIA_CARTELES.md)');
process.exit(C.done('MOGRT'));
