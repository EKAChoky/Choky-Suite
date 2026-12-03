// ---------- v4.9: PRESETS DE EFECTOS PARA PREMIERE (.prfpset) ----------
// Formato copiado de los presets de fábrica de Premiere Pro 2026 (Factory Presets.prfpset): misma estructura de objetos, mismos
// ClassID, versiones, límites y tipos de control. Solo se usan los efectos que tienen ejemplo de fábrica (así Premiere los entiende
// seguro): Movimiento (AE.ADBE Motion: escala, posición, rotación), Desenfoque rápido (AE.ADBE Fast Blur) y Convolución
// (PR.ADBE Convolution Kernel New: el «Offset» da el destello). Las curvas suaves se hacen con fotogramas clave lineales muy
// seguidos (30 por segundo), que es el único tipo de interpolación que aparece en los ejemplos de Adobe.
// Tiempo de Premiere: 254 016 000 000 «ticks» por segundo.
const PR_TICKS = 254016000000, PR_IN = 914456685542400, PR_Z = '0.000000000000000000000000', PR_S = '0.166667000000000010000000', PR_START = '-91445760000000000';
const prT = t=>String(PR_IN+Math.round(t*PR_TICKS));
const prF = v=>(+v).toFixed(12);
const prP = ([x,y])=>(+x).toFixed(24)+':'+(+y).toFixed(24);
// fotogramas clave: escalar (código 2 = lineal), punto (+ datos espaciales 5,4) y entero (como su StartKeyframe)
const prKS = kf=>kf.map(([t,v])=>`${prT(t)},${prF(v)},0,2,${PR_Z},${PR_S},${PR_Z},${PR_S};`).join('');
const prKP = kf=>kf.map(([t,p])=>`${prT(t)},${prP(p)},0,2,${PR_Z},${PR_S},${PR_Z},${PR_S},5,4,${PR_Z},${PR_Z},${PR_Z},${PR_Z};`).join('');
const prKI = kf=>kf.map(([t,v])=>`${prT(t)},${Math.round(v)},0,0,${PR_Z},${PR_Z},${PR_Z},${PR_Z};`).join('');
const prEsc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// curva → fotogramas clave muestreados (30 por segundo + los extremos)
function prSample(t0,t1,f,fps){ const out=[], n=Math.max(1,Math.round((t1-t0)*(fps||30))); for(let i=0;i<=n;i++){ const t=t0+(t1-t0)*i/n; out.push([+t.toFixed(5),f(i/n)]); } return out; }
const prEaseOut = p=>1-Math.pow(1-p,3), prEaseIO = p=>p<0.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
// ---- generador de objetos ----
function prBuilder(){ let id=0; const objs=[]; const next=()=>++id;
  const param=(o)=>{ const i=next(); objs.push({i,x:o(i)}); return i; };
  return {objs, next, add:(fn)=>{ const i=next(); objs.push({i,x:fn(i)}); return i; }, reserve:()=>next(), put:(i,x)=>objs.push({i,x})}; }
// parámetros (mismo texto que los de fábrica)
const PRX = {
  vparam:(i,cls,name,props,kf,lo,hi,cur,start,ctl,disc,tv,pid)=>`\t<VideoComponentParam ObjectID="${i}" ClassID="${cls}" Version="${pid!==undefined?8:7}">\n\t\t<Name>${prEsc(name)}</Name>\n\t\t<Node Version="1">\n${props?`\t\t\t<Properties Version="1">\n\t\t\t\t<${props}>false</${props}>\n\t\t\t</Properties>\n`:''}\t\t</Node>\n\t\t<IsLocked>false</IsLocked>\n\t\t<Keyframes>${kf||''}</Keyframes>\n\t\t<LowerBound>${lo}</LowerBound>\n\t\t<UpperBound>${hi}</UpperBound>\n\t\t<CurrentValue>${cur}</CurrentValue>\n${pid!==undefined?`\t\t<ParameterID>${pid}</ParameterID>\n`:''}\t\t<RangeLocked>false</RangeLocked>\n\t\t<UnitsString></UnitsString>\n\t\t<StartKeyframe>${PR_START},${start}</StartKeyframe>\n\t\t<ParameterControlType>${ctl}</ParameterControlType>\n\t\t<DiscontinuousInterpolate>${disc?'true':'false'}</DiscontinuousInterpolate>\n\t\t<IsTimeVarying>${kf?'true':tv?'true':'false'}</IsTimeVarying>\n\t</VideoComponentParam>`,
  pparam:(i,name,kf,start)=>`\t<PointComponentParam ObjectID="${i}" ClassID="ca81d347-309b-44d2-acc7-1c572efb973c" Version="3">\n\t\t<Name>${name}</Name>\n\t\t<Node Version="1">\n\t\t</Node>\n\t\t<IsLocked>false</IsLocked>\n\t\t<Keyframes>${kf||''}</Keyframes>\n\t\t<CurrentValue>0,0</CurrentValue>\n\t\t<UnitsString></UnitsString>\n\t\t<StartKeyframe>${PR_START},${prP(start)},0,0,${PR_Z},${PR_Z},${PR_Z},${PR_Z},5,4,${PR_Z},${PR_Z},${PR_Z},${PR_Z}</StartKeyframe>\n\t\t<ParameterControlType>6</ParameterControlType>\n\t\t<DiscontinuousInterpolate>false</DiscontinuousInterpolate>\n\t\t<IsTimeVarying>${kf?'true':'false'}</IsTimeVarying>\n\t</PointComponentParam>` };
const PR_SC = (v)=>`${prF(v)},0,2,${PR_Z},${PR_S},${PR_Z},${PR_S}`;
// efecto → [params en orden de Children, orden de Params, displayName, matchName, filterType, privateData]
function prMotion(B,o){ const a=B.reserve(), p=B.reserve(), u=B.reserve(), r=B.reserve(), s=B.reserve(), w=B.reserve();
  B.put(a,PRX.pparam(a,'Anchor Point','',[0.5,0.5])); B.put(p,PRX.pparam(p,'Position',o.pos?prKP(o.pos):'',[0.5,0.5]));
  B.put(u,PRX.vparam(u,'cc12343e-f113-4d3b-ae05-b287db77d461',' ','', '', 'false','true','false','true,0,2,'+PR_Z+','+PR_S+','+PR_Z+','+PR_S,4,false,false));
  B.put(r,PRX.vparam(r,'fe47129e-6c94-4fc0-95d5-c056a517aaf3','Rotation','ECP.Angle.Expanded',o.rot?prKS(o.rot):'','-32768.000000000000','32767.000000000000',prF(0),PR_SC(0),3,false,false));
  B.put(s,PRX.vparam(s,'fe47129e-6c94-4fc0-95d5-c056a517aaf3','Scale','ECP.Slider.Expanded',o.scale?prKS(o.scale):'','0.000000000000','600.000000000000',prF(0),PR_SC(100),2,false,false));
  B.put(w,PRX.vparam(w,'fe47129e-6c94-4fc0-95d5-c056a517aaf3','Scale Width','ECP.Slider.Expanded','','0.000000000000','600.000000000000',prF(0),PR_SC(100),2,false,false));
  return {children:[a,p,u,r,s,w], params:[p,s,w,u,r,a], display:'Motion', match:'AE.ADBE Motion', intrinsic:true, vft:2}; }
function prFastBlur(B,o){ const b=B.reserve(), d=B.reserve(), e=B.reserve();
  B.put(b,PRX.vparam(b,'fe47129e-6c94-4fc0-95d5-c056a517aaf3','Blurriness','ECP.Slider.Expanded',o.blur?prKS(o.blur):'','0.000000000000','32767.000000000000',prF(0),PR_SC(0),2,false,false));
  B.put(d,PRX.vparam(d,'6e02e8bb-2569-46b2-8ab1-4ab11c43e9c8','Blur Dimensions','','','0','2',String(o.dim||0),`${o.dim||0},0,2,${PR_Z},${PR_S},${PR_Z},${PR_S}`,7,true,false));
  B.put(e,PRX.vparam(e,'cc12343e-f113-4d3b-ae05-b287db77d461','','','','false','true','false','false,0,2,'+PR_Z+','+PR_S+','+PR_Z+','+PR_S,4,false,false));
  return {children:[b,d,e], params:[b,d,e], display:'Fast Blur', match:'AE.ADBE Fast Blur', intrinsic:false, vft:2}; }
function prConv(B,o){ const ids=[]; const names=['M11','M12','M13','M21','M22','M23','M31','M32','M33','Offset','Scale'], vals=[0,0,0,0,1,0,0,0,0,0,1];
  names.forEach((n,k)=>{ const i=B.reserve(); ids.push(i); const off=n==='Offset', lo=n.startsWith('M')?'-30':'-32768', hi=n.startsWith('M')?'30':'32767';
    B.put(i,PRX.vparam(i,'6e02e8bb-2569-46b2-8ab1-4ab11c43e9c8',n,'ECP.Slider.Expanded',off&&o.offset?prKI(o.offset):'',lo,hi,'0',`${vals[k]},0,0,${PR_Z},${PR_Z},${PR_Z},${PR_Z}`,1,false,false,-1)); });
  const pa=B.reserve(); B.put(pa,PRX.vparam(pa,'cc12343e-f113-4d3b-ae05-b287db77d461','Process Alpha','','','false','true','true',`true,0,0,${PR_Z},${PR_Z},${PR_Z},${PR_Z}`,4,false,false,-1)); ids.push(pa);
  return {children:ids, params:ids, display:'Convolution Kernel', match:'PR.ADBE Convolution Kernel New', intrinsic:false, vft:1, priv:'<PremiereFilterPrivateData Encoding="base64" Checksum="3036248760">AAABAAAAAQACAAEAAAABAAAAAAAGAAEAAAA=</PremiereFilterPrivateData>'}; }
// un preset: TreeItem → FilterPresetItem → FilterPreset → VideoFilterComponent → parámetros
function prPreset(B,P){ const ti=B.reserve(), fi=B.reserve(), fp=B.reserve(), vc=B.reserve(), D=P.dur, E=(P.fx==='blur'?prFastBlur:P.fx==='conv'?prConv:prMotion)(B,P);
  B.put(ti,`\t<TreeItem ObjectID="${ti}" ClassID="025f59ac-1f29-42c0-9897-ada1059bd547" Version="3">\n\t\t<TreeItemBase Version="4">\n\t\t\t<Data ObjectRef="${fi}"/>\n\t\t\t<Name>${prEsc(P.name)}</Name>\n\t\t\t<Node Version="1">\n\t\t\t</Node>\n\t\t\t<Locked>false</Locked>\n\t\t</TreeItemBase>\n\t</TreeItem>`);
  B.put(fi,`\t<FilterPresetItem ObjectID="${fi}" ClassID="e56c9ba0-91cb-4f21-9174-c1b52448c6c9" Version="1">\n\t\t<EffectItem Version="1">\n\t\t\t<EffectFlavor>5</EffectFlavor>\n\t\t\t<EffectIsShorcut>false</EffectIsShorcut>\n\t\t</EffectItem>\n\t\t<FilterPreset ObjectRef="${fp}"/>\n\t</FilterPresetItem>`);
  B.put(fp,`\t<FilterPreset ObjectID="${fp}" ClassID="ee52a7d2-069e-47f7-aa30-e3e3286b65a3" Version="2">\n\t\t<Node Version="1">\n\t\t</Node>\n\t\t<Type>${P.anchor==='out'?2:P.anchor==='none'?0:1}</Type>\n\t\t<Speed>1.000000000000000000000000</Speed>\n\t\t<Component ObjectRef="${vc}"/>\n\t\t<MediaType>228cda18-3625-4d2d-951e-348879e4ed93</MediaType>\n\t\t<FilterMatchName>${E.match}</FilterMatchName>\n\t\t<AnchorOutPoint>${prT(D)}</AnchorOutPoint>\n\t\t<Description>${prEsc(P.desc||P.name)}</Description>\n\t\t<AnchorInPoint>${PR_IN}</AnchorInPoint>\n\t</FilterPreset>`);
  B.put(vc,`\t<VideoFilterComponent ObjectID="${vc}" ClassID="d10da199-beea-4dd1-b941-ed3a78766d50" Version="7">\n\t\t<Component Version="3">\n\t\t\t<ID>0</ID>\n\t\t\t<Node Version="1">\n\t\t\t\t<Children Version="1">\n${E.children.map((c,k)=>`\t\t\t\t\t<Child Index="${k}" ObjectRef="${c}"/>`).join('\n')}\n\t\t\t\t</Children>\n\t\t\t\t<Properties Version="1">\n\t\t\t\t\t<ECP.Filter.Expanded>true</ECP.Filter.Expanded>\n\t\t\t\t</Properties>\n\t\t\t</Node>\n\t\t\t<Bypass>false</Bypass>\n\t\t\t<Params Version="1">\n${E.params.map((c,k)=>`\t\t\t\t<Param Index="${k}" ObjectRef="${c}"/>`).join('\n')}\n\t\t\t</Params>\n\t\t\t<Intrinsic>${E.intrinsic}</Intrinsic>\n\t\t\t<DisplayName>${E.display}</DisplayName>\n\t\t</Component>\n\t\t<MatchName>${E.match}</MatchName>\n\t\t<SequenceID>1</SequenceID>\n${E.priv?'\t\t'+E.priv+'\n':''}\t\t<VideoFilterType>${E.vft}</VideoFilterType>\n\t</VideoFilterComponent>`);
  return ti; }
function prBin(B,name,items,props){ const bi=B.reserve(), eb=B.reserve();
  B.put(bi,`\t<BinTreeItem ObjectID="${bi}" ClassID="5e0f46fa-384f-4c09-bc53-0b8e2b7005b5" Version="4">\n\t\t<Items Version="1">\n${items.map((c,k)=>`\t\t\t<Item Index="${k}" ObjectRef="${c}"/>`).join('\n')}\n\t\t</Items>\n\t\t<Sorted>false</Sorted>\n\t\t<Expanded>true</Expanded>\n\t\t<TreeItemBase Version="4">\n\t\t\t<Data ObjectRef="${eb}"/>\n\t\t\t<Name>${prEsc(name)}</Name>\n\t\t\t<Node Version="1">\n${props?`\t\t\t\t<Properties Version="1">\n\t\t\t\t\t<${props}>1</${props}>\n\t\t\t\t</Properties>\n`:''}\t\t\t</Node>\n\t\t\t<Locked>false</Locked>\n\t\t</TreeItemBase>\n\t</BinTreeItem>`);
  B.put(eb,`\t<EffectBinItem ObjectID="${eb}" ClassID="5f513d71-0018-4405-a10b-bf5597f99960" Version="1">\n\t\t<Flavor>1</Flavor>\n\t</EffectBinItem>`); return bi; }
// archivo completo: Root → Presets → carpetas → presets (como el de fábrica)
function prFile(tree){ const B=prBuilder(); B.reserve(); const root=B.reserve();
  const build=node=>node.items?prBin(B,node.name,node.items.map(build)):prPreset(B,node);
  const presets=prBin(B,'Presets',tree.map(build),'HandlerEffects.EffectItemTree.PresetsBin');
  B.put(root,`\t<BinTreeItem ObjectID="${root}" ClassID="5e0f46fa-384f-4c09-bc53-0b8e2b7005b5" Version="4">\n\t\t<Items Version="1">\n\t\t\t<Item Index="0" ObjectRef="${presets}"/>\n\t\t</Items>\n\t\t<Sorted>false</Sorted>\n\t\t<Expanded>false</Expanded>\n\t\t<TreeItemBase Version="4">\n\t\t\t<Name>Root</Name>\n\t\t\t<Node Version="1">\n\t\t\t</Node>\n\t\t\t<Locked>false</Locked>\n\t\t</TreeItemBase>\n\t</BinTreeItem>`);
  B.put(1,`\t<Tree ObjectID="1" ClassID="177f2841-dd5b-43bd-9d9a-79e231bd47dd" Version="1">\n\t\t<Node Version="1">\n\t\t</Node>\n\t\t<RootBin ObjectRef="${root}"/>\n\t</Tree>`);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<PremiereData Version="3">\n\t<Tree ObjectRef="1"/>\n'+B.objs.sort((a,b)=>a.i-b.i).map(o=>o.x).join('\n')+'\n</PremiereData>\n'; }
// ---- los presets ----
function prShake(amp,dur,scaleUp,seed){ const pos=[], n=Math.round(dur*30); for(let i=0;i<=n;i++){ const t=i/30, dec=1-i/n*0.85; pos.push([+t.toFixed(5),i===n?[0.5,0.5]:[0.5+(hr(i,seed)-0.5)*2*amp*dec,0.5+(hr(i,seed+1)-0.5)*2*amp*dec]]); }
  return {pos, scale:[[0,100],[0.06,scaleUp],[Math.max(0.1,dur-0.1),scaleUp],[dur,100]]}; }
function prPresetsClip(){ const punch=n=>({fx:'motion',name:`Zoom de golpe ${n}%`,desc:`Zoom de golpe al ${n} % en 0,12 s (Choky Studio)`,dur:0.4,scale:prSample(0,0.12,p=>100+(n-100)*prEaseOut(p)).concat([[0.4,n]])});
  const sh=(name,amp,dur,sc,seed)=>Object.assign({fx:'motion',name,desc:name+' (Choky Studio)',dur},prShake(amp,dur,sc,seed));
  const bounce=[[0,100],[0.1,124],[0.22,93],[0.34,106],[0.46,98],[0.6,100]];
  return [
    {name:'Zooms', items:[punch(110),punch(120),punch(140),{fx:'motion',name:'Zoom lento (4 s)',desc:'Acercamiento lento del 100 al 112 % (Choky Studio)',dur:4,scale:prSample(0,4,p=>100+12*prEaseIO(p),8)},
      {fx:'motion',name:'Congelado con zoom',desc:'Para un fotograma congelado: zoom rápido al 130 % con un pequeño giro (Choky Studio)',dur:0.5,scale:prSample(0,0.25,p=>100+30*prEaseOut(p)).concat([[0.5,130]]),rot:prSample(0,0.25,p=>-3*prEaseOut(p)).concat([[0.5,-3]])}]},
    {name:'Sacudidas', items:[sh('Sacudida suave',0.004,0.5,103,401),sh('Sacudida fuerte',0.012,0.8,106,411),sh('Terremoto',0.03,1.6,112,421)]},
    {name:'Golpes', items:[{fx:'motion',name:'Golpe + flash (1 de 2: golpe)',desc:'Golpe de escala 100→118→108 %. Ponle también «Golpe + flash (2 de 2: flash)» (Choky Studio)',dur:0.4,scale:prSample(0,0.08,p=>100+18*prEaseOut(p)).concat(prSample(0.1,0.4,p=>118-10*prEaseOut(p)))},
      {fx:'conv',name:'Golpe + flash (2 de 2: flash)',desc:'Destello blanco (Convolución: Offset 0→200→0) (Choky Studio)',dur:0.4,offset:[[0,0],[0.04,200],[0.12,140],[0.4,0]]},
      {fx:'motion',name:'Rebote de escala',desc:'Rebote 100→124→93→106→98→100 % (Choky Studio)',dur:0.6,scale:bounce},
      {fx:'motion',name:'Inclinación dramática',desc:'Gira −6° y acerca al 112 % (Choky Studio)',dur:0.5,rot:prSample(0,0.45,p=>-6*prEaseOut(p)).concat([[0.5,-6]]),scale:prSample(0,0.45,p=>100+12*prEaseOut(p)).concat([[0.5,112]])}]},
    {name:'Entradas y salidas', items:[{fx:'blur',name:'Entrada con desenfoque de movimiento',desc:'Desenfoque horizontal 80→0 al entrar (Choky Studio)',dur:0.35,dim:1,blur:prSample(0,0.35,p=>80*(1-prEaseOut(p)))},
      {fx:'blur',name:'Salida con desenfoque de movimiento',desc:'Desenfoque horizontal 0→80 al salir (Choky Studio)',anchor:'out',dur:0.35,dim:1,blur:prSample(0,0.35,p=>80*Math.pow(p,3))},
      {fx:'motion',name:'Entrada deslizando',desc:'Entra deslizando desde la derecha (Choky Studio)',dur:0.35,pos:prSample(0,0.35,p=>[0.5+0.6*(1-prEaseOut(p)),0.5])},
      {fx:'motion',name:'Salida deslizando',desc:'Sale deslizando hacia la izquierda (Choky Studio)',anchor:'out',dur:0.35,pos:prSample(0,0.35,p=>[0.5-0.6*Math.pow(p,3),0.5])}]}]; }
// para una CAPA DE AJUSTE: solo efectos que Premiere aplica a lo de debajo (Movimiento NO funciona en una capa de ajuste)
function prPresetsAdj(){ return [{name:'Capa de ajuste', items:[
  {fx:'conv',name:'Flash (capa de ajuste)',desc:'Destello blanco sobre todo lo de debajo (Choky Studio)',dur:0.4,offset:[[0,0],[0.04,200],[0.12,140],[0.4,0]]},
  {fx:'blur',name:'Golpe de desenfoque (capa de ajuste)',desc:'Desenfoque 0→40→0 en 0,4 s (Choky Studio)',dur:0.4,blur:prSample(0,0.4,p=>40*Math.sin(Math.PI*p))},
  {fx:'blur',name:'Entrada con desenfoque (capa de ajuste)',desc:'Desenfoque 60→0 (Choky Studio)',dur:0.4,blur:prSample(0,0.4,p=>60*(1-prEaseOut(p)))},
  {fx:'blur',name:'Salida con desenfoque (capa de ajuste)',desc:'Desenfoque 0→60 al salir (Choky Studio)',anchor:'out',dur:0.4,blur:prSample(0,0.4,p=>60*p*p)},
  {fx:'blur',name:'Desenfoque de movimiento horizontal (capa de ajuste)',desc:'Barrido horizontal 0→70→0 (Choky Studio)',dur:0.3,dim:1,blur:prSample(0,0.3,p=>70*Math.sin(Math.PI*p))}]}]; }
function prAll(){ return {clips:prFile([{name:'Choky Studio · Efectos', items:prPresetsClip()}]), adj:prFile([{name:'Choky Studio · Capa de ajuste', items:prPresetsAdj()}]),
  test:prFile([{name:'Choky Studio · PRUEBA', items:[{fx:'motion',name:'Prueba: zoom de golpe 120%',desc:'Si ves este preset, la importación funciona (Choky Studio)',dur:0.4,scale:[[0,100],[0.12,120],[0.4,120]]}]}])}; }
window.__prAll=prAll;   /* para las pruebas */
