import test from 'node:test';
import assert from 'node:assert/strict';
import {padDirections} from '../src/touch-controls.ts';

test('the D-pad has a neutral centre and allows a thumb to slide across each arm',()=>{
  assert.deepEqual(padDirections(-1,.3),['KeyA']);
  assert.deepEqual(padDirections(.2,.3),[]);
  assert.deepEqual(padDirections(1,-.4),['KeyD']);
  assert.deepEqual(padDirections(-.2,-1),['KeyW']);
  assert.deepEqual(padDirections(.1,1),['KeyS']);
});

test('diagonal movement and aim survive sliding past the edge of the pad',()=>{
  assert.deepEqual(padDirections(-1,-1),['KeyA','KeyW']);
  assert.deepEqual(padDirections(1,-1),['KeyD','KeyW']);
  assert.deepEqual(padDirections(-.85,1.4),['KeyA','KeyS']);
  assert.deepEqual(padDirections(2,1.5),['KeyD','KeyS']);
  assert.deepEqual(padDirections(3,.8),['KeyD']);
});
