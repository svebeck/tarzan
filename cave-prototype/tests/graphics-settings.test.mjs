import test from 'node:test';
import assert from 'node:assert/strict';
import {readGraphicsSettings} from '../src/graphics-settings.ts';

test('fresh and older profiles show bare pickup art with camera effects enabled',()=>{
  for(const raw of [null,'null','{','{}','{"shake":"off","quality":"Ultra","particles":0}']){
    assert.deepEqual(readGraphicsSettings(raw),{shake:true,pans:true,pickupFrames:false,quality:'High',particles:'High'});
  }
});

test('camera effects and detail levels restore independently',()=>{
  const saved={shake:false,pans:true,pickupFrames:true,quality:'Medium',particles:'Low'};
  assert.deepEqual(readGraphicsSettings(JSON.stringify(saved)),saved);
  assert.deepEqual(readGraphicsSettings('{"pans":false,"particles":"Medium"}'),
    {shake:true,pans:false,pickupFrames:false,quality:'High',particles:'Medium'});
});
