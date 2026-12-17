import assert from 'node:assert/strict';
import test from 'node:test';
import { OrthographicCamera, Vector3 } from 'three';
import { RenderScale, positionPixelCamera, resizePixelCamera } from '../src/render-scale.ts';

test('tilted camera pans preserve the art pixel grid across viewport sizes',()=>{
  const camera=new OrthographicCamera(-16,16,10,-10,.1,110);
  for(const aspect of [1280/720,669/557,390/844,2560/1080]) {
    const {width,height}=resizePixelCamera(camera,aspect);
    const screen=(x,y,z)=>{
      const p=new Vector3(x,y,z).project(camera);
      return [(p.x+1)*width/2,(p.y+1)*height/2];
    };
    const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
    positionPixelCamera(camera,38,33);
    const [x,y]=screen(38,33,0);
    assert.ok(width%2===0 && height%2===0);
    close(x,width/2);
    close(y,height/2);
    const [right,up]=screen(39,34,0);
    close(right-x,22);
    close(up-y,22);
    for(const z of [-12,-1.7,.65,1]) {
      positionPixelCamera(camera,38,33);
      const [a,b]=screen(37,34,z);
      positionPixelCamera(camera,38+42.41/22,33-31.42/22);
      const [c,d]=screen(37,34,z);
      close(a-c,42);
      close(d-b,31);
    }
  }
});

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
