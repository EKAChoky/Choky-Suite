import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checker, openPC, probe } from './kit-helpers.mjs';

const checks=checker();
const out=path.resolve('test-out/quick');
const {pg,b2,VIDEO}=await openPC(out,'Creación rápida',checks);
try{
  const click=selector=>pg.click(selector);
  const go=tab=>click(`#side [data-tab="${tab}"]`);
  const search=value=>pg.$eval('#quickSearch',(node,text)=>{
    node.value=text;
    node.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const row=(area,label,action)=>pg.evaluate((area,label,action)=>{
    const item=[...document.querySelectorAll(`#${area} .quick-row`)].find(row=>row.querySelector('strong').textContent===label);
    const button=item?.querySelector(`[data-quick-action="${action}"]`);
    if(!button||!button.getClientRects().length) throw new Error(`No se puede pulsar ${label} · ${action}`);
    button.click();
  },area,label,action);
  await go('carteles');
  await pg.keyboard.down('Control');
  await pg.keyboard.press('k');
  await pg.keyboard.up('Control');
  assert.equal(await pg.evaluate(()=>document.activeElement.id),'quickSearch');
  assert.equal(await pg.$eval('#activeProject',node=>node.selectedOptions[0].textContent),'Sin proyecto');
  await search('rotulos');
  assert.match(await pg.$eval('#quickResultCount',node=>node.textContent),/resultado/);
  await row('quickResults','Rótulos','favorite');
  await search('logo 3d');
  await row('quickResults','Logo 3D','favorite');
  await row('quickResults','Logo 3D','open');
  assert.equal(await pg.evaluate(()=>__kit.KIT.efectos.cfg().kind),'logo3d');
  await pg.evaluate(()=>{
    const K=__kit.KIT.efectos;
    localStorage.setItem('chokyPresets_efectos',JSON.stringify({'Canal audiovisual':{kind:K.cfg().kind,cfg:K.cfg()}}));
  });
  await go('quick');
  await search('canal audiovisual');
  await row('quickResults','Canal audiovisual','favorite');
  const theme=await pg.evaluate(()=>THEMES.amarillo.label);
  await pg.select('#quickCategory','theme');
  await search(theme);
  await row('quickResults',theme,'favorite');
  await pg.select('#quickThemeEditor','carteles');
  await row('quickResults',theme,'open');
  assert.equal(await pg.evaluate(()=>__kit.KIT.carteles.cfg().tema),'amarillo');
  await go('quick');
  await pg.reload();
  await pg.waitForSelector('#quickFavorites .quick-row');
  assert.equal(await pg.$$eval('#quickFavorites .quick-row',rows=>rows.length),4);
  assert.match(await pg.$eval('#quickRecent',node=>node.textContent),/Carteles/);
  console.log('1. Búsqueda, favoritos de cuatro tipos, navegación y persistencia sin proyecto');

  const sources=await pg.evaluate(folder=>{
    projectUpdate(next=>{
      next.channels.c={id:'c',name:'Canal de prueba'};
      next.projects.p={id:'p',name:'Viaje',channel:'c',directory:folder,
        export:{res:'1280',fps:'24',aspect:'9:16',profile:'fidelity'},resources:[]};
      next.projects.q={id:'q',name:'Directo',directory:folder,resources:[]};
    });
    changeProject('p');
    return [['carteles'],['motion'],['stingers'],['efectos','texto3d'],['efectos','logo3d'],['finales']].map(([tab,variant],i)=>{
      showTab(tab);
      const K=__kit.KIT[tab];
      const kind=variant||K.cfg().kind;
      const name=`Recurso ${i+1}`;
      const state=K.state();
      K.setState({...state,kind,cfgs:{...state.cfgs,[kind]:{offX:80+i,aIn:'none',aOut:'none'}}});
      K.setFields({offX:0});
      const snapshot={cfg:{...K.cfg(),offX:80+i},photo:null,snd:{}};
      projectUpdate(next=>next.projects.p.resources.unshift({id:crypto.randomUUID(),name:name+'.png',tool:tab,snapshot,
        settings:{...state.exp,format:'png'},files:[`${folder}/${name}.png`],date:new Date().toISOString()}));
      return {tab,kind,name,offset:80+i};
    });
  },VIDEO);
  await go('quick');
  assert.match(await pg.$eval('#quickChannel',node=>node.textContent),/Canal de prueba/);
  for(const source of sources){
    await row('quickResources',source.name+'.png','open');
    const restored=await pg.evaluate(tab=>__kit.KIT[tab].cfg(),source.tab);
    assert.equal(restored.kind,source.kind);
    assert.equal(restored.offX,source.offset);
    await go('quick');
  }
  await pg.select('#activeProject','q');
  assert.match(await pg.$eval('#quickResources',node=>node.textContent),/aparecerán aquí/);
  await search('recurso 1');
  await row('quickResults','Recurso 1.png','copy');
  assert.deepEqual(await pg.evaluate(()=>JSON.parse(localStorage.chokyProjects).projects.q.resources[0].files),[]);
  await search('');
  for(const [width,height] of [[860,1180],[1440,900]]){
    await pg.setViewport({width,height});
    assert(await pg.$eval('.page[data-page="quick"]',node=>node.scrollWidth<=node.clientWidth+2));
    await pg.screenshot({path:path.join(out,`quick-${width}.png`)});
  }
  console.log('2. Restauración en seis variantes, copia entre proyectos y diseño adaptable');

  await pg.select('#activeProject','p');
  const exportAgain=async()=>{
    await search('Recurso 1.png');
    await row('quickResults','Recurso 1.png','export');
    await pg.waitForFunction(()=>!document.getElementById('modal').hidden&&document.getElementById('mTitle').textContent!=='Exportando…');
    assert.equal(await pg.$eval('#mTitle',node=>node.textContent),'Guardado ✓',await pg.$eval('#mMsg',node=>node.textContent));
    const file=await pg.$eval('#mPath',node=>node.textContent);
    await click('#mClose');
    return file;
  };
  const first=await exportAgain();
  assert.equal(path.dirname(first),VIDEO);
  assert.match(first,/720x1280_24fps/);
  assert.match(probe(first),/codec_name=qtrle\|width=720\|height=1280/);
  const stamp=fs.statSync(first).mtimeMs;
  await go('quick');
  const second=await exportAgain();
  assert.notEqual(second,first);
  assert.equal(fs.statSync(first).mtimeMs,stamp);
  assert.deepEqual(checks.errors,[]);
  console.log('3. Exportación con el perfil del proyecto, ruta permanente y sufijo de versión');
}finally{ await b2.close(); }
