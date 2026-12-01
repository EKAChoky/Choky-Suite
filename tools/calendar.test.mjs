// Pruebas unitarias del calendario de festividades y de los datos de temas/sonidos.
// Ejecuta: node --test tools/calendar.test.mjs   (carga el <script id="core"> de src/index.html)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import vm from 'vm';

const html = fs.readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const core = html.split('<script id="core">')[1].split('</script>')[0];
const C = vm.runInNewContext(core + '\n;({easter,nthWeekday,ruleSpan,holidayFor,applyHoliday,CAL_DEFAULT,THEMES,SND,SHAPES,FX_BACK,FX_DECO,FX_OVER,FX_PART,SELF,synth,dnum,dfrom,safeCol})', {});
const D = (y, m, d) => new Date(y, m - 1, d);
const day = n => C.dfrom(n).join('-');
const hol = (y, m, d, cal = C.CAL_DEFAULT) => { const h = C.holidayFor(cal, D(y, m, d)); return h ? h.id : null; };

test('Domingo de Pascua (Computus) en años conocidos', () => {
  const known = { 1818: [3, 22], 1943: [4, 25], 2000: [4, 23], 2008: [3, 23], 2019: [4, 21], 2024: [3, 31], 2025: [4, 20], 2026: [4, 5], 2027: [3, 28], 2028: [4, 16], 2038: [4, 25], 2285: [3, 22] };
  for (const [y, md] of Object.entries(known)) assert.deepEqual([...C.easter(+y)], md, 'Pascua ' + y);
});

test('n-ésimo domingo (Día de la Madre EE. UU., Día del Padre) y último día', () => {
  assert.equal(C.nthWeekday(2026, 5, 0, 2), 10);
  assert.equal(C.nthWeekday(2025, 5, 0, 2), 11);
  assert.equal(C.nthWeekday(2027, 5, 0, 2), 9);
  assert.equal(C.nthWeekday(2026, 6, 0, 3), 21);
  assert.equal(C.nthWeekday(2025, 6, 0, 3), 15);
  assert.equal(C.nthWeekday(2024, 6, 0, 3), 16);
  assert.equal(C.nthWeekday(2026, 5, 1, -1), 25); // último lunes de mayo 2026
  assert.equal(C.nthWeekday(2024, 2, 4, -1), 29); // último jueves de febrero 2024 (bisiesto)
});

test('Carnaval = Pascua − 48 / − 47 (lunes y martes)', () => {
  const sp = C.ruleSpan({ t: 'pascua', o: -48, o2: -47 }, 2026);
  assert.equal(day(sp[0]), '2026-2-16'); assert.equal(day(sp[1]), '2026-2-17');
  assert.equal(new Date(sp[1] * 864e5).getUTCDay(), 2);
  assert.equal(hol(2026, 2, 14), 'valentin');       // San Valentín gana (ventana más corta) aunque esté en la ventana de Carnaval
  assert.equal(hol(2026, 2, 15), 'carnaval');       // 2 días antes
  assert.equal(hol(2026, 2, 17), 'carnaval');
  assert.equal(hol(2026, 2, 18), null);
});

test('Semana Santa: Jueves Santo → Domingo de Pascua', () => {
  assert.equal(hol(2026, 4, 1), null);
  assert.equal(hol(2026, 4, 2), 'pascua');
  assert.equal(hol(2026, 4, 5), 'pascua');
  assert.equal(hol(2026, 4, 6), null);
  assert.equal(hol(2027, 3, 25), 'pascua');
  assert.equal(hol(2027, 3, 28), 'pascua');
});

test('Ventanas que cruzan el año: Nochevieja 31 dic – 1 ene', () => {
  assert.equal(hol(2026, 12, 31), 'nochevieja');
  assert.equal(hol(2027, 1, 1), 'anonuevo');        // Año Nuevo (1 día) es más específico
  assert.equal(C.holidayFor(C.CAL_DEFAULT, D(2027, 1, 1)).tema, 'anonuevo');
  assert.equal(hol(2027, 1, 2), null);
  assert.equal(hol(2026, 12, 30), null);
  const only = [{ id: 'nv', name: 'NV', tema: 'anonuevo', rule: { t: 'fija', m: 12, d: 31, m2: 1, d2: 1 }, before: 0, after: 0, on: true }];
  assert.equal(hol(2027, 1, 1, only), 'nv');        // la ocurrencia del año anterior cubre el 1 de enero
  const winter = [{ id: 'w', name: 'W', tema: 'navidad', rule: { t: 'fija', m: 1, d: 2 }, before: 3, after: 0, on: true }];
  assert.equal(hol(2026, 12, 30, winter), 'w');     // ventana "antes" que empieza el año anterior
  assert.equal(hol(2026, 12, 29, winter), null);
});

test('Fechas por defecto y ventanas', () => {
  assert.equal(hol(2026, 12, 19), null);
  assert.equal(hol(2026, 12, 20), 'navidad');
  assert.equal(hol(2026, 12, 25), 'navidad');
  assert.equal(hol(2026, 12, 26), null);
  assert.equal(hol(2026, 10, 27), null);
  assert.equal(hol(2026, 10, 28), 'halloween');
  assert.equal(hol(2026, 10, 31), 'halloween');
  assert.equal(hol(2026, 11, 1), 'muertos');
  assert.equal(hol(2026, 11, 2), 'muertos');
  assert.equal(hol(2026, 1, 6), 'reyes');
  assert.equal(hol(2026, 8, 29), 'gamer');
  assert.equal(hol(2026, 6, 21), 'padre');
  assert.equal(hol(2026, 5, 10), 'madre');
  assert.equal(hol(2026, 3, 8), null);              // Día de la Mujer viene desactivado
  assert.equal(hol(2026, 9, 16), null);             // Independencia desactivada por defecto
  assert.equal(hol(2026, 7, 15), null);
});

test('Prioridad manual gana a la ventana más corta', () => {
  const cal = JSON.parse(JSON.stringify(C.CAL_DEFAULT));
  cal.push({ id: 'cumple', name: 'Mi cumpleaños', tema: 'hito', rule: { t: 'fija', m: 12, d: 18 }, before: 0, after: 10, on: true, prio: 0 });
  assert.equal(hol(2026, 12, 24, cal), 'navidad');  // misma prioridad: Navidad (6 días) < cumpleaños (11 días)
  cal[cal.length - 1].prio = 5;
  assert.equal(hol(2026, 12, 24, cal), 'cumple');
});

test('applyHoliday cambia tema y sonidos pero respeta archivos propios', () => {
  const c = { plat: 'tw', name: 'X', tema: 'vice', s_in: 'whoosh', s_click: 'file', s_bell: 'vc_chime' };
  const o = C.applyHoliday(c, { tema: 'navidad' });
  assert.equal(o.tema, 'navidad'); assert.equal(o.plat, 'tw'); assert.equal(o.name, 'X');
  assert.equal(o.s_click, 'file'); assert.equal(o.s_bell, 'na_bell');
  assert.equal(c.tema, 'vice'); // no modifica el original
});

test('Todos los temas y el calendario son coherentes', () => {
  const ids = Object.keys(C.THEMES);
  assert.ok(ids.length >= 26, 'hay ' + ids.length + ' temas');
  for (const id of ids) { if (id === 'none') continue; const T = C.THEMES[id];
    for (const k of ['label', 'group', 'swatch', 'card0', 'grad', 'ink', 'mute', 'flash', 'done', 'doneTxt']) assert.ok(T[k] !== undefined, `${id}.${k}`);
    for (const n of T.back || []) assert.ok(C.FX_BACK[n], `${id} back ${n}`);
    for (const n of T.deco || []) assert.ok(C.FX_DECO[n], `${id} deco ${n}`);
    for (const n of T.over || []) assert.ok(C.FX_OVER[n], `${id} over ${n}`);
    for (const sp of T.particles || []) assert.ok(sp.shape ? (sp.motion === 'self' ? C.SELF[sp.shape] : C.SHAPES[sp.shape]) : C.FX_PART[sp.type], `${id} partícula ${sp.shape || sp.type}`);
    for (const s of Object.values(T.sounds || {})) assert.ok(['whoosh', 'swoosh', 'mouse', 'bell'].includes(s) || C.SND[s], `${id} sonido ${s}`);
    const hexes = JSON.stringify(T).match(/#[0-9A-Fa-f]+/g) || []; for (const h of hexes) assert.equal(h.length, 7, `${id} color ${h}`); }
  for (const h of C.CAL_DEFAULT) assert.ok(C.THEMES[h.tema], 'tema del calendario ' + h.tema);
});

test('Cada sonido de tema se sintetiza sin silencios ni NaN', () => {
  for (const name of Object.keys(C.SND)) { const a = C.synth(name); let pk = 0; for (const v of a) { assert.ok(Number.isFinite(v), name); pk = Math.max(pk, Math.abs(v)); } assert.ok(pk > 0.5, name + ' suena'); }
});

test('Croma: los colores se alejan del verde / magenta', () => {
  assert.notEqual(C.safeCol('#2BD92B', '#00FF00'), '#2BD92B');
  assert.notEqual(C.safeCol('#FF2E88', '#FF00FF'), '#FF2E88');
  assert.equal(C.safeCol('#FF2E88', '#00FF00'), '#FF2E88');
  assert.equal(C.safeCol('#FFFFFF', '#00FF00'), '#FFFFFF');
});
