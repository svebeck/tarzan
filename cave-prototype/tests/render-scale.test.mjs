import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Texture, Vector3 } from 'three';
import { CameraPeek, RenderScale, poseCarry, positionPixelCamera, resizePixelCamera, snapActor } from '../src/render-scale.ts';
import {alignActorSprites,pixelMap} from '../src/pixel-sheet.ts';
import {framedPickup,pickupMarker,positionPickup} from '../src/gear-art.ts';
import {pickupPixels} from '../src/pickup-pixels.ts';
import {palette} from '../src/pixel-palette.ts';
import {treasures} from '../src/exploration.ts';

test('a held crate and both grips follow the spin pivot in either direction and reset on landing',()=>{
  const rig=new Group(),grips=new Group(),crate=new Group();
  rig.position.set(25.15,31.7,1);
  snapActor(rig);
  for(const facing of [-1,1]){
    rig.scale.x=facing;
    for(const angle of [Math.PI/2,Math.PI,4.7,0]){
      rig.rotation.z=-facing*angle;
      poseCarry(rig,grips,facing*.78,.07,angle!==0,crate);
      const center=rig.localToWorld(new Vector3(.78,.07,0));
      for(const object of [grips,crate]){
        assert.ok(Math.abs(object.position.x-center.x)<1e-8);
        assert.ok(Math.abs(object.position.y-center.y)<1e-8);
        assert.ok(object.rotation.z===rig.rotation.z);
      }
    }
  }
});

test('holding a direction peeks smoothly while short taps and double taps leave framing alone',()=>{
  const peek=new CameraPeek();
  const view=()=>peek.offset(7,20,21.5,8,50);
  for(const direction of [-1,0,-1,0,1,0]){
    peek.update(direction,.1);
    assert.ok(view()===0);
  }
  for(const fps of [30,60,120]){
    peek.reset();
    for(let i=0;i<fps;i++)peek.update(1,1/fps);
    assert.ok(Math.abs(view()-1.75)<.01);
    peek.update(-1,.05);
    assert.ok(view()>0 && view()<1.75);
    for(let i=0;i<fps;i++)peek.update(-1,1/fps);
    assert.ok(Math.abs(view()+2.66)<.01);
    for(let i=0;i<fps;i++)peek.update(0,1/fps);
    assert.ok(Math.abs(view())<.01);
  }
});

test('peek stops at map bounds and leaves the player in view on a short screen',()=>{
  const peek=new CameraPeek();
  for(let i=0;i<60;i++)peek.update(1,1/60);
  assert.equal(peek.offset(6,20,21.5,7,22),.5);
  assert.ok(peek.offset(5.75,18,22,7,50)===0);
  for(let i=0;i<60;i++)peek.update(-1,1/60);
  assert.equal(peek.offset(6,20,21.5,21,50),-.5);
  assert.ok(peek.offset(5.75,28,21,7,50)===0);
  peek.reset();
  assert.ok(peek.offset(6,20,21.5,7,50)===0);
});
import {treasurePixels} from '../src/exploration-art.ts';
import {upgrades} from '../src/upgrades.ts';

test('gear and Expedition treasures share a single frame and native-sized pixel art',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>delete globalThis.document);
  const texture=new Texture(),rim=pickupMarker('bow',texture).children[0].material.map;
  for(const [id,rows,marker] of [
    ...Object.keys(upgrades).map(kind=>[kind,pickupPixels[kind],pickupMarker(kind,texture)]),
    ...treasures.map(t=>[t.id,treasurePixels(t),framedPickup(treasurePixels(t),texture,0xffb534)])
  ]){
    const [frame,item,halo]=marker.children;
    assert.equal(frame.material.map,rim,id);
    assert.equal(frame.visible,false,id);
    for(const enabled of [true,false]){
      positionPickup(marker,10,5,0,0,enabled);
      assert.equal(frame.visible,enabled,id);
      assert.ok(item.visible && halo.visible,id);
    }
    assert.equal(item.material.map.image.width,rows[0].length,id);
    assert.equal(item.material.map.image.height,rows.length,id);
    assert.ok(rows.every(row=>row.length===rows[0].length && [...row].every(k=>k==='.' || palette[k])),id);
    assert.ok(Math.max(rows.length,rows[0].length)<=rim.image.width-6,id);
  }
});

test('only bare pickups pulse and glint, with a quiet interval and a fixed icon',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>delete globalThis.document);
  const marker=pickupMarker('bow',new Texture()),icon=marker.children[1];
  const at=(time,framed=false)=>positionPickup(marker,10,5,time,0,framed);
  at(.25,true);
  const opacity=marker.halo.material.opacity,span=marker.halo.scale.x;
  assert.equal(marker.glint.visible,false);
  at(.25);
  assert.ok(marker.halo.material.opacity>opacity && marker.halo.scale.x>span);
  assert.ok(marker.glint.visible);
  const x=marker.glint.position.x;
  at(1);
  assert.equal(marker.glint.visible,false);
  at(2.25);
  assert.ok(marker.glint.visible);
  assert.equal(marker.glint.position.x,-x);
  assert.equal(icon.position.length(),0);
  at(2.25,true);
  assert.equal(marker.halo.material.opacity,opacity);
  assert.equal(marker.halo.scale.x,span);
  assert.equal(marker.glint.visible,false);
});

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
      positionPickup(marker,x,251.85,i/30,index,i%2===0);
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
