// v4.9: COMPRUEBA un .prfpset de Choky Studio contra los presets de fábrica de Premiere (reference/premiere/Factory_en_US.prfpset,
// copiado de C:\Program Files\Adobe\Adobe Premiere Pro 2026\LocalizedPresets\en_US\Effect Presets). Mira:
//  · que sea XML bien formado y con la misma cabecera / raíz (PremiereData Version="3", Tree → RootBin → «Presets»)
//  · que cada ObjectRef apunte a un ObjectID que existe, y que los ObjectID no se repitan
//  · que cada efecto (FilterMatchName) exista en los presets de fábrica y cada parámetro tenga EXACTAMENTE la misma forma que el de
//    fábrica del mismo efecto y nombre: etiqueta, ClassID, Version, límites, tipo de control y el orden de sus elementos
//  · los fotogramas clave: sintaxis de cada tipo, tiempos en orden y dentro de AnchorIn–AnchorOut, valores dentro de los límites
export function checkPrfpset(xml, factory) {
  const errs = [], objs = new Map(), fobjs = new Map(), grab = (src, map) => { for (const m of src.matchAll(/<(\w+) ObjectID="(\d+)" ClassID="([^"]+)" Version="(\d+)">([\s\S]*?)<\/\1>/g)) map.set(m[2], { tag: m[1], cls: m[3], ver: m[4], body: m[5] }); };
  if (!/^<\?xml version="1.0" encoding="UTF-8"\?>\s*<PremiereData Version="3">\s*<Tree ObjectRef="1"\/>/.test(xml)) errs.push('cabecera distinta a la de Premiere');
  if (!/<\/PremiereData>\s*$/.test(xml)) errs.push('falta </PremiereData>');
  grab(xml, objs); grab(factory, fobjs);
  const ids = [...xml.matchAll(/ObjectID="(\d+)"/g)].map(m => m[1]); if (new Set(ids).size !== ids.length) errs.push('ObjectID repetidos');
  for (const m of xml.matchAll(/ObjectRef="(\d+)"/g)) if (!ids.includes(m[1])) errs.push('ObjectRef sin objeto: ' + m[1]);
  const val = (b, t) => (new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(b) || [])[1];
  const tags = b => [...b.matchAll(/^\t\t<(\w+)/gm)].map(m => m[1]).join(',') || [...b.matchAll(/<(\w+)[ >]/g)].map(m => m[1]).filter((t, i, a) => a.indexOf(t) === i).join(',');
  // parámetros de fábrica por efecto y nombre
  const fparams = new Map(); for (const [id, o] of fobjs) if (o.tag === 'FilterPreset') { const mn = val(o.body, 'FilterMatchName'), comp = fobjs.get((/<Component ObjectRef="(\d+)"/.exec(o.body) || [])[1]);
    if (!comp) continue; for (const pm of comp.body.matchAll(/<Param Index="\d+" ObjectRef="(\d+)"\/>/g)) { const p = fobjs.get(pm[1]); if (p) fparams.set(mn + '|' + val(p.body, 'Name'), p); } }
  const fNames = new Set([...fobjs.values()].filter(o => o.tag === 'FilterPreset').map(o => val(o.body, 'FilterMatchName')));
  let presets = 0, kfs = 0;
  const top = [...objs.values()].find(o => o.tag === 'BinTreeItem' && val(o.body, 'Name') === 'Presets');
  if (!top || !/HandlerEffects\.EffectItemTree\.PresetsBin>1</.test(top.body)) errs.push('falta la carpeta raíz «Presets» como la de fábrica');
  for (const [id, o] of objs) if (o.tag === 'FilterPreset') { presets++; const mn = val(o.body, 'FilterMatchName'), aIn = BigInt(val(o.body, 'AnchorInPoint')), aOut = BigInt(val(o.body, 'AnchorOutPoint')), type = val(o.body, 'Type');
    if (!fNames.has(mn)) errs.push(`efecto sin ejemplo de fábrica: ${mn}`);
    if (!['0', '1', '2'].includes(type)) errs.push(`${mn}: Type ${type}`); if (aOut <= aIn) errs.push(`${mn}: AnchorOut antes que AnchorIn`);
    const comp = objs.get((/<Component ObjectRef="(\d+)"/.exec(o.body) || [])[1]); if (!comp) { errs.push(mn + ': sin componente'); continue; }
    const fComp = [...fobjs.values()].find(x => x.tag === 'VideoFilterComponent' && val(x.body, 'MatchName') === mn);
    if (fComp && (comp.cls !== fComp.cls || comp.ver !== fComp.ver || val(comp.body, 'VideoFilterType') !== val(fComp.body, 'VideoFilterType') || val(comp.body, 'Intrinsic') !== val(fComp.body, 'Intrinsic'))) errs.push(mn + ': componente distinto al de fábrica');
    const pids = [...comp.body.matchAll(/<Param Index="\d+" ObjectRef="(\d+)"\/>/g)].map(m => m[1]), cids = [...comp.body.matchAll(/<Child Index="\d+" ObjectRef="(\d+)"\/>/g)].map(m => m[1]);
    if (pids.length !== cids.length || pids.some(p => !cids.includes(p))) errs.push(mn + ': Children y Params no coinciden');
    for (const pid of pids) { const p = objs.get(pid), name = val(p.body, 'Name'), f = fparams.get(mn + '|' + name); if (!f) { errs.push(`${mn}: parámetro «${name}» sin ejemplo de fábrica`); continue; }
      for (const k of ['tag', 'cls', 'ver']) if (p[k] !== f[k]) errs.push(`${mn}/${name}: ${k} ${p[k]} ≠ ${f[k]}`);
      for (const t of ['LowerBound', 'UpperBound', 'ParameterControlType', 'DiscontinuousInterpolate', 'ParameterID']) if (val(p.body, t) !== val(f.body, t)) errs.push(`${mn}/${name}: ${t} ${val(p.body, t)} ≠ ${val(f.body, t)}`);
      const order = b => [...b.matchAll(/\n[ \t]*<(\w+)/g)].map(m => m[1]).filter(t => !['Properties', 'ECP'].some(x => t.startsWith(x))).join(',');
      if (order(p.body) !== order(f.body)) errs.push(`${mn}/${name}: orden de elementos distinto (${order(p.body)} ≠ ${order(f.body)})`);
      const sk = val(p.body, 'StartKeyframe'), fsk = val(f.body, 'StartKeyframe'); if (sk.split(',').length !== fsk.split(',').length) errs.push(`${mn}/${name}: StartKeyframe con otra forma`);
      const kf = val(p.body, 'Keyframes'); if (!kf) continue; const lo = parseFloat(val(p.body, 'LowerBound')), hi = parseFloat(val(p.body, 'UpperBound')); let last = -1n;
      const pointT = p.tag === 'PointComponentParam', re = pointT ? /^(\d+),(-?[\d.]+):(-?[\d.]+),0,2,[\d.]+,[\d.]+,[\d.]+,[\d.]+,5,4,[\d.]+,[\d.]+,[\d.]+,[\d.]+$/ : f.cls === '6e02e8bb-2569-46b2-8ab1-4ab11c43e9c8' && fsk.split(',')[3] === '0' ? /^(\d+),(-?\d+),0,0,[\d.]+,[\d.]+,[\d.]+,[\d.]+$/ : /^(\d+),(-?[\d.]+),0,2,[\d.]+,[\d.]+,[\d.]+,[\d.]+$/;
      if (val(p.body, 'IsTimeVarying') !== 'true') errs.push(`${mn}/${name}: con fotogramas clave pero IsTimeVarying no es true`);
      for (const k of kf.split(';').filter(Boolean)) { kfs++; const m = re.exec(k); if (!m) { errs.push(`${mn}/${name}: fotograma clave mal escrito «${k.slice(0, 60)}»`); break; }
        const tt = BigInt(m[1]); if (tt < last) errs.push(`${mn}/${name}: tiempos desordenados`); last = tt; if (tt < aIn || tt > aOut) errs.push(`${mn}/${name}: fotograma fuera de AnchorIn–AnchorOut`);
        if (!pointT && (parseFloat(m[2]) < lo || parseFloat(m[2]) > hi)) errs.push(`${mn}/${name}: valor ${m[2]} fuera de [${lo}, ${hi}]`); } } }
  return { ok: errs.length === 0, errs: [...new Set(errs)], presets, keyframes: kfs, names: [...objs.values()].filter(o => o.tag === 'TreeItem').map(o => val(o.body, 'Name')) };
}
