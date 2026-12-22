import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {beastPart} from '../src/beast-sprites.ts';
import {raiderPart} from '../src/raider-sprites.ts';
import {captainSprites} from '../src/captain-sprites.ts';
import {pixelRig} from '../src/forest-enemies.ts';
import {palette} from '../src/pixel-palette.ts';
import {PATROL_SPIDER_SCALE} from '../src/enemy-catalog.ts';

// Record the actual pixels drawn without an image decoder or a GPU.
const colors=new Set(Object.values(palette));
before(()=>{
  globalThis.document={createElement(type){
    assert.equal(type,'canvas');
    const ink=new Map();
    const context={fillRect(x,y,w,h){
      assert.ok(colors.has(this.fillStyle));
      assert.equal(w,1);
      assert.equal(h,1);
      ink.set(x+','+y,this.fillStyle);
    }};
    return {getContext:()=>context,ink};
  }};
});
after(()=>delete globalThis.document);

test('actors draw from the palette with crisp edges and no image fetches',()=>{
  const captain=captainSprites(pixelRig());
  const group=new T.Group();
  for(const [make,names] of [
    [beastPart,'smallMask smallShell iceMask iceShell queenMask queenShell grizzly hump paw viper coil crown wraps'],
    [raiderPart.bind(null,group),'hat robe cape gem staff head vest arm boot club iceHead iceVest iceArm iceClub'],
    [captain,'head coat sleeve peg boot bird sabre pistol bomb']
  ]){
    for(const name of names.split(' ')){
      const {map}=make(name,0,0,0).material;
      assert.ok(map.image.ink.size>10,name);
      assert.equal(map.magFilter,T.NearestFilter);
      assert.equal(map.minFilter,T.NearestFilter);
      assert.equal(map.generateMipmaps,false);
    }
  }
});

test('the wizard’s detachable brim and face reassemble exactly',()=>{
  const group=new T.Group();
  const drawing=name=>raiderPart(group,name,0,0,0).material.map.image;
  const hat=drawing('looseHat'),face=drawing('bare'),all=drawing('hat');
  assert.equal(hat.width,all.width);
  assert.equal(face.width,all.width);
  assert.equal(hat.height,all.height);
  assert.equal(face.height,all.height);
  assert.ok(hat.ink.size && face.ink.size);
  assert.equal(hat.ink.size+face.ink.size,all.ink.size);
  assert.deepEqual(new Map([...hat.ink,...face.ink]),all.ink);
});

test('small cave and ice spiders preserve one art pixel per drawn texel',()=>{
  for(const name of ['smallMask','smallShell','iceMask','iceShell']){
    const mesh=beastPart(name,0,0,0);
    const {width,height}=mesh.geometry.parameters;
    const {image}=mesh.material.map;
    assert.equal(width*22*PATROL_SPIDER_SCALE,image.width);
    assert.equal(height*22*PATROL_SPIDER_SCALE,image.height);
  }
});

test('fighters reuse drawings without sharing hit flashes or recoloring siblings',()=>{
  const a=beastPart('smallMask',0,0,0),b=beastPart('smallMask',0,0,0);
  const ice=beastPart('iceMask',0,0,0);
  assert.equal(a.material.map,b.material.map);
  a.material.color.setHex(0xff0000);
  assert.equal(b.material.color.getHex(),0xffffff);
  assert.deepEqual([...a.material.map.image.ink.keys()],[...ice.material.map.image.ink.keys()]);
  assert.notDeepEqual(a.material.map.image.ink,ice.material.map.image.ink);
});
