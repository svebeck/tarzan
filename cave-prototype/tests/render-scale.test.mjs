import assert from 'node:assert/strict';
import test from 'node:test';
import { RenderScale } from '../src/render-scale.ts';

test('native detail survives startup stalls, resume and brief slowdowns',()=>{
  const render=new RenderScale();
  for(const ms of [340, ...Array(45).fill(17), 0, 1000, ...Array(17).fill(34), ...Array(50).fill(17)]) {
    assert.equal(render.sample(ms),false);
  }
  assert.equal(render.pixelRatio(1280,720,1),1);
  assert.equal(render.pixelRatio(390,844,3),2);
  assert.equal(render.pixelRatio(1280,720,2),1.5);
});

test('sustained slow frames lower resolution, and recovery is gradual',()=>{
  const render=new RenderScale();
  const ratio=()=>render.pixelRatio(1280,720,1);
  for(let i=0;i<16;i++) render.sample(200);
  assert.equal(ratio(),.5);
  assert.equal(render.pixelRatio(390,844,1)*390,320);
  for(let i=0;i<60;i++) render.sample(1000/60);
  assert.equal(ratio(),.5);
  for(let i=0;i<150;i++) render.sample(1000/60);
  assert.ok(ratio()>.5 && ratio()<1);
  for(let i=0;i<900;i++) render.sample(1000/60);
  assert.equal(ratio(),1);
});
