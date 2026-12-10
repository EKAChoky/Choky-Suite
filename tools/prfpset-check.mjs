// Comprueba la estructura y los fotogramas clave de los .prfpset generados por Choky Studio.
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const value = (body, tag) => new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(body)?.[1];
const refs = (body, tag) => [...body.matchAll(new RegExp(`<${tag}(?: Index="\\d+")? ObjectRef="(\\d+)"\\s*/>`, 'g'))].map(m => m[1]);
const ticks = /^\d+$/;
const number = /^-?\d+(?:\.\d+)?$/;
const decimal = '(-?\\d+(?:\\.\\d+)?)';
const interpolation = (`,${decimal}`).repeat(4);
const linear = `,0,2${interpolation}`;
const spatial = `,5,4${(`,${decimal}`).repeat(4)}`;
const scalarKeyframe = new RegExp(`^(\\d+),${decimal}${linear}$`);
const pointKeyframe = new RegExp(`^(\\d+),${decimal}:${decimal}${linear}${spatial}$`);
const point = {
  tag: 'PointComponentParam', classId: 'ca81d347-309b-44d2-acc7-1c572efb973c', version: '3',
  start: new RegExp(`^-?\\d+,${decimal}:${decimal},0,0${interpolation}${spatial}$`),
};
const video = { tag: 'VideoComponentParam', version: '7' };
const scalar = {
  ...video, classId: 'fe47129e-6c94-4fc0-95d5-c056a517aaf3',
  start: new RegExp(`^-?\\d+,${decimal}${linear}$`),
};
const toggle = {
  ...video, classId: 'cc12343e-f113-4d3b-ae05-b287db77d461',
  start: new RegExp(`^-?\\d+,(?:false|true)${linear}$`),
};
const menu = {
  ...video, classId: '6e02e8bb-2569-46b2-8ab1-4ab11c43e9c8',
  start: new RegExp(`^-?\\d+,[0-2]${linear}$`),
};

// Metadatos de src/app/premiere.js en el orden de Component/Params.
// Nombre, tipo, ParameterControlType y límites inferior/superior.
const parameters = new Map([
  ['AE.ADBE Motion', [
    ['Position', point, '6'],
    ['Scale', scalar, '2', '0.000000000000', '600.000000000000'],
    ['Scale Width', scalar, '2', '0.000000000000', '600.000000000000'],
    [' ', toggle, '4', 'false', 'true'],
    ['Rotation', scalar, '3', '-32768.000000000000', '32767.000000000000'],
    ['Anchor Point', point, '6'],
  ]],
  ['AE.ADBE Fast Blur', [
    ['Blurriness', scalar, '2', '0.000000000000', '32767.000000000000'],
    ['Blur Dimensions', menu, '7', '0', '2'],
    ['', toggle, '4', 'false', 'true'],
  ]],
]);
const firstFields = 'Name,Node,IsLocked,Keyframes';
const lastFields = 'UnitsString,StartKeyframe,ParameterControlType,DiscontinuousInterpolate,IsTimeVarying';
const pointFields = `${firstFields},CurrentValue,${lastFields}`;
const videoFields = `${firstFields},LowerBound,UpperBound,CurrentValue,RangeLocked,${lastFields}`;
const fieldOrder = body => [...body.matchAll(/<([\w.]+)\b[^<>]*?(?:\/>|>[\s\S]*?<\/\1>)/g)].map(m => m[1]).join(',');

function objectEntries(xml) {
  return [...xml.matchAll(/<(\w+) ObjectID="(\d+)" ClassID="([0-9a-f-]{36})" Version="(\d+)">([\s\S]*?)<\/\1>/g)]
    .map(([, tag, id, classId, version, body]) => [id, { tag, classId, version, body }]);
}

function indexFactory(xml) {
  const objects = new Map(objectEntries(xml)), presets = new Map();
  for (const { tag, body } of objects.values()) {
    if (tag !== 'FilterPreset') continue;
    const match = value(body, 'FilterMatchName');
    const component = objects.get(refs(body, 'Component')[0]);
    if (!parameters.has(match) || component?.tag !== 'VideoFilterComponent') continue;
    const params = new Map();
    for (const id of refs(component.body, 'Param')) {
      const param = objects.get(id);
      if (param) params.set(value(param.body, 'Name'), param);
    }
    presets.set(match, { component, params });
  }
  return presets;
}

export function checkPrfpset(xml, factory) {
  const errs = [], objects = new Map(), names = [];
  const factoryPresets = factory === undefined ? undefined : indexFactory(factory);
  let presets = 0, keyframes = 0;
  if (!/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<PremiereData Version="3">\s*<Tree ObjectRef="1"\/>/.test(xml)) errs.push('cabecera de Premiere incorrecta');
  if (!/<\/PremiereData>\s*$/.test(xml)) errs.push('falta </PremiereData>');
  if (/<PremiereFilterPrivateData\b/.test(xml)) errs.push('se encontraron datos privados de un efecto');

  for (const [id, object] of objectEntries(xml)) {
    if (objects.has(id)) errs.push(`ObjectID repetido: ${id}`);
    objects.set(id, object);
  }
  if ([...xml.matchAll(/\bObjectID="/g)].length !== objects.size) errs.push('ObjectID inválidos o repetidos');
  for (const [, id] of xml.matchAll(/\bObjectRef="(\d+)"/g)) {
    if (!objects.has(id)) errs.push(`ObjectRef sin objeto: ${id}`);
  }

  const visited = new Set();
  function read(id, tag) {
    const obj = objects.get(id);
    if (obj?.tag !== tag) {
      errs.push(`falta ${tag} (ObjectRef ${id})`);
      return '';
    }
    if (visited.has(id)) {
      errs.push(`${tag} repetido en el árbol (ObjectRef ${id})`);
      return '';
    }
    visited.add(id);
    return obj.body;
  }

  function checkPreset(id) {
    const item = read(id, 'TreeItem');
    names.push(value(item, 'Name'));
    const presetItem = read(refs(item, 'Data')[0], 'FilterPresetItem');
    const preset = read(refs(presetItem, 'FilterPreset')[0], 'FilterPreset');
    const match = value(preset, 'FilterMatchName'), wanted = parameters.get(match);
    const start = value(preset, 'AnchorInPoint'), end = value(preset, 'AnchorOutPoint');
    const anchorsValid = ticks.test(start) && ticks.test(end) && BigInt(start) < BigInt(end);
    if (!anchorsValid || !['0', '1', '2'].includes(value(preset, 'Type'))) errs.push(`${match}: anclajes incorrectos`);
    const componentId = refs(preset, 'Component')[0];
    const component = read(componentId, 'VideoFilterComponent');
    if (!wanted || value(component, 'MatchName') !== match) {
      errs.push(`efecto desconocido o incoherente: ${match}`);
      return;
    }
    presets++;
    if (value(component, 'VideoFilterType') !== '2' ||
        value(component, 'Intrinsic') !== String(match === 'AE.ADBE Motion')) errs.push(`${match}: tipo de componente incorrecto`);
    const factoryPreset = factoryPresets?.get(match);
    if (factoryPresets && !factoryPreset) errs.push(`${match}: efecto sin ejemplo de fábrica`);
    if (factoryPreset) {
      const expected = factoryPreset.component, actual = objects.get(componentId);
      if (['classId', 'version'].some(key => actual[key] !== expected[key]) ||
          ['VideoFilterType', 'Intrinsic'].some(tag => value(component, tag) !== value(expected.body, tag))) {
        errs.push(`${match}: componente distinto al de fábrica`);
      }
    }
    const children = new Set(refs(component, 'Child')), ids = refs(component, 'Param');
    if (ids.length !== wanted.length || ids.length !== children.size || ids.some(param => !children.has(param))) {
      errs.push(`${match}: Children y Params no coinciden`);
    }
    for (const [index, param] of ids.entries()) {
      if (index >= wanted.length) break;
      const [name, kind, control, low, high] = wanted[index];
      const isPoint = kind === point;
      const body = read(param, kind.tag);
      const label = `${match}/${name}`;
      const object = objects.get(param);
      const order = fieldOrder(body), startFrame = value(body, 'StartKeyframe');
      if (value(body, 'Name') !== name) errs.push(`${label}: parámetro inesperado`);
      if (object?.classId !== kind.classId) errs.push(`${label}: ClassID incorrecto`);
      if (object?.version !== kind.version) errs.push(`${label}: Version incorrecta`);
      if (value(body, 'LowerBound') !== low) errs.push(`${label}: LowerBound incorrecto`);
      if (value(body, 'UpperBound') !== high) errs.push(`${label}: UpperBound incorrecto`);
      if (value(body, 'ParameterControlType') !== control) errs.push(`${label}: ParameterControlType incorrecto`);
      if (value(body, 'ParameterID') !== undefined) errs.push(`${label}: ParameterID inesperado`);
      if (order !== (isPoint ? pointFields : videoFields)) errs.push(`${label}: orden de elementos incorrecto`);
      if (!kind.start.test(startFrame)) errs.push(`${label}: StartKeyframe incorrecto`);

      if (factoryPreset) {
        const expected = factoryPreset.params.get(name);
        if (!expected) errs.push(`${label}: parámetro sin ejemplo de fábrica`);
        else if (['tag', 'classId', 'version'].some(key => object?.[key] !== expected[key]) ||
          ['LowerBound', 'UpperBound', 'ParameterControlType', 'DiscontinuousInterpolate', 'ParameterID']
            .some(tag => value(body, tag) !== value(expected.body, tag)) ||
          order !== fieldOrder(expected.body) ||
          startFrame?.split(',').length !== value(expected.body, 'StartKeyframe')?.split(',').length) {
          errs.push(`${label}: parámetro distinto al de fábrica`);
        }
      }

      const frames = value(body, 'Keyframes');
      if (!frames) continue;
      if (value(body, 'IsTimeVarying') !== 'true') errs.push(`${label}: IsTimeVarying debe ser true`);
      let previous = -1n;
      for (const frame of frames.split(';').filter(Boolean)) {
        const m = (isPoint ? pointKeyframe : scalarKeyframe).exec(frame);
        if (!m) {
          errs.push(`${label}: fotograma clave mal escrito`);
          break;
        }
        keyframes++;
        const time = BigInt(m[1]);
        if (time < previous || (anchorsValid && (time < BigInt(start) || time > BigInt(end)))) {
          errs.push(`${label}: tiempo desordenado o fuera de los anclajes`);
        }
        previous = time;
        if (!isPoint && (!number.test(low) || !number.test(high) || +m[2] < +low || +m[2] > +high)) {
          errs.push(`${label}: valor fuera de los límites del parámetro`);
        }
      }
    }
  }

  function checkBin(id, isRoot = false) {
    const bin = read(id, 'BinTreeItem');
    if (isRoot) {
      if (value(bin, 'Name') !== 'Presets' || value(bin, 'HandlerEffects\\.EffectItemTree\\.PresetsBin') !== '1') {
        errs.push('falta la carpeta Presets');
      }
    }
    read(refs(bin, 'Data')[0], 'EffectBinItem');
    for (const child of refs(bin, 'Item')) {
      if (objects.get(child)?.tag === 'BinTreeItem') checkBin(child);
      else checkPreset(child);
    }
  }

  const tree = read('1', 'Tree'), root = read(refs(tree, 'RootBin')[0], 'BinTreeItem');
  const folders = refs(root, 'Item');
  if (value(root, 'Name') !== 'Root' || folders.length !== 1) errs.push('el árbol debe tener una raíz Root con una carpeta Presets');
  checkBin(folders[0], true);
  if (!presets) errs.push('el árbol no contiene presets');
  if (visited.size !== objects.size) errs.push('hay objetos fuera del árbol de presets');
  return { ok: errs.length === 0, errs: [...new Set(errs)], presets, keyframes, names };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const localFactory = ['en_US', 'es_ES']
    .map(locale => new URL(`../reference/premiere/Factory_${locale}.prfpset`, import.meta.url))
    .find(file => existsSync(file));
  const factory = localFactory && readFileSync(localFactory, 'utf8');
  const context = { window: {} };
  for (const source of ['engine/base.js', 'app/premiere.js']) {
    const file = new URL(`../src/${source}`, import.meta.url);
    runInNewContext(readFileSync(file, 'utf8'), context, { filename: source });
  }
  for (const [name, xml] of Object.entries(context.window.__prAll())) {
    const result = checkPrfpset(xml, factory);
    if (result.ok) console.log(`${name}: ${result.presets} presets, ${result.keyframes} fotogramas clave`);
    else {
      console.error(`${name}: ${result.errs.join('\n')}`);
      process.exitCode = 1;
    }
  }
}
