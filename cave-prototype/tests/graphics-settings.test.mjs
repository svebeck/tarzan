import test from 'node:test';
import assert from 'node:assert/strict';
import {readGraphicsSettings} from '../src/graphics-settings.ts';

test('a fresh or unreadable graphics profile keeps all effects enabled',()=>{
  for(const raw of [null,'null','{','{}','{"shake":"off","quality":"Ultra","particles":0}']){
    assert.deepEqual(readGraphicsSettings(raw),{shake:true,pans:true,quality:'High',particles:'High'});
  }
});

test('camera effects and detail levels restore independently',()=>{
  const saved={shake:false,pans:true,quality:'Medium',particles:'Low'};
  assert.deepEqual(readGraphicsSettings(JSON.stringify(saved)),saved);
  assert.deepEqual(readGraphicsSettings('{"pans":false,"particles":"Medium"}'),
    {shake:true,pans:false,quality:'High',particles:'Medium'});
});
