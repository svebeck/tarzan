import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Texture, Vector3 } from 'three';
import { RenderScale, positionPixelCamera, resizePixelCamera, snapActor } from '../src/render-scale.ts';
import {alignActorSprites,pixelMap} from '../src/pixel-sheet.ts';
import {pickupMarker,positionPickup} from '../src/gear-art.ts';
import {upgrades} from '../src/upgrades.ts';

test('floating pickups keep a rigid pixel footprint during bobbing, rack travel and camera pans',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>delete globalThis.document);
  const camera=new OrthographicCamera();
  const {width,height}=resizePixelCamera(camera,1280/800);
  for(const [index,kind] of Object.keys(upgrades).entries()){
    const marker=pickupMarker(kind,new Texture()),heights=new Set();
    const point=new Vector3(.43,.21,.03);
    let first;
    for(let i=0;i<90;i++){
      const x=342.5+(kind==='pickaxe' ? i/90 : 0);
      positionPickup(marker,x,251.85,i/30,index);
      heights.add(marker.position.y);
      positionPixelCamera(camera,342+i/80,251-i/100);
      const screen=marker.localToWorld(point.clone()).project(camera);
      first??=screen;
      for(const delta of [(screen.x-first.x)*width/2,(screen.y-first.y)*height/2])
        assert.ok(Math.abs(delta-Math.round(delta))<1e-8,kind);
      assert.equal(marker.quaternion.w,1,kind);
    }
    assert.ok(heights.size>1,kind+' still bobs');
  }
});

test('a moving rig translates by whole art pixels without moving any joints',()=>{
  const camera=new OrthographicCamera(-16,16,10,-10,.1,110);
  const {width,height}=resizePixelCamera(camera,1280/800);
  const rig=new Group(),hand=new Group();
  rig.add(hand);
  hand.position.set(.29,.74,.15);
  hand.rotation.z=.31;
  for(const z of [1,1.05,1.08])for(const facing of [-1,1]){
    rig.scale.set(facing*.5,.5,.5);
    rig.rotation.z=-.13;
    let start;
    for(let i=0;i<32;i++){
      rig.position.set(414.27+i/80,96.8-i/210,z);
      positionPixelCamera(camera,414+i/170,97+i/300);
      snapActor(rig);
      const p=hand.getWorldPosition(new Vector3()).project(camera);
      start??=p;
      for(const d of [(p.x-start.x)*width/2,(p.y-start.y)*height/2])
        assert.ok(Math.abs(d-Math.round(d))<1e-8);
      assert.deepEqual(hand.position.toArray(),[.29,.74,.15]);
    }
  }
});

test('native cutouts keep their texel centers registered during a lean, then restore their attachment matrix',()=>{
  const camera=new OrthographicCamera();
  const {width,height}=resizePixelCamera(camera,1);
  positionPixelCamera(camera,146,184);
  const root=new Group();
  root.position.set(146.1,184.04,1.06);
  for(const [w,h] of [[15,14],[24,21],[16,13]]){
    const map=pixelMap(new Texture({width:w,height:h}));
    const plane=new PlaneGeometry(w/22,h/22).translate(.123,.22,0);
    root.add(new Mesh(plane,new MeshBasicMaterial({map,alphaTest:.5})));
  }
  alignActorSprites(root);
  for(const facing of [1,-1])for(const angle of [-.04,.01,.055,Math.PI/2]){
    root.scale.x=facing;
    root.rotation.z=angle;
    root.updateMatrixWorld();
    for(const mesh of root.children){
      const before=mesh.matrixWorld.clone();
      mesh.onBeforeRender();
      const p=mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld).project(camera);
      const image=mesh.material.map.image;
      const swapped=angle===Math.PI/2;
      const x=p.x*width/2-(swapped ? image.height : image.width)/2;
      const y=p.y*height/2-(swapped ? image.width : image.height)/2;
      assert.ok(Math.abs(x-Math.round(x))<1e-8 && Math.abs(y-Math.round(y))<1e-8);
      mesh.onAfterRender();
      assert.deepEqual(mesh.matrixWorld,before);
    }
  }
});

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
