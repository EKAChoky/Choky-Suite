import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {assemble,coreOf} from './assemble.mjs';

const {effect,themes}=runInNewContext(coreOf(assemble())+';({effect:ELEMENTS.fx_glitch,themes:THEMES})');
function bands(settings){
  const colors=[];
  const ctx={setTransform(){},clearRect(){},save(){},restore(){},
    fillRect(x,y,w){if(w===1280&&this.globalAlpha===.55)colors.push(this.fillStyle);}};
  effect.draw(ctx,1280,720,.32,{kind:'fx_glitch',...effect.defaults,...settings},true);
  return colors.slice(0,2);
}
test('Glitch conserva RGB sin personalizar',()=>assert.deepEqual(bands({}),['#FF2D55','#00E5FF']));
test('El tema tiñe las franjas',()=>assert.equal(bands({tema:'lago'})[0],themes.lago.flash));
test('Un color manual tiene prioridad',()=>assert.equal(bands({tema:'lago',fxCol:'#45AC52'})[0],'#45AC52'));
