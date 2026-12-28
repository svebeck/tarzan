import test from 'node:test';
import assert from 'node:assert/strict';
import {HudWarnings} from '../src/hud-warnings.ts';

test('low health alerts have a cooldown, speed up at half a heart and stop on death',()=>{
  const f=new HudWarnings();
  assert.ok(f.heartbeat(0,1));
  assert.ok(!f.heartbeat(4,1));
  assert.ok(f.heartbeat(5,1));
  assert.ok(f.heartbeat(6,.5));
  assert.ok(!f.heartbeat(8,.5));
  assert.ok(f.heartbeat(9,.5));
  assert.ok(!f.heartbeat(11,0));
  assert.ok(!f.heartbeat(12,2));
  assert.ok(f.heartbeat(13,1));
});

test('air, heat and fuel alert on separate threshold crossings and never loop',()=>{
  const f=new HudWarnings();
  assert.deepEqual(f.update(0,true,false,false),{fuel:true,air:false,heat:false});
  assert.deepEqual(f.update(1,false,true,false),{fuel:false,air:true,heat:false});
  assert.deepEqual(f.update(2,true,true,true),{fuel:false,air:false,heat:true});
  assert.deepEqual(f.update(9,true,true,true),{fuel:false,air:false,heat:false});
  f.update(10,false,false,false);
  assert.deepEqual(f.update(11,true,true,true),{fuel:true,air:true,heat:true});
});
