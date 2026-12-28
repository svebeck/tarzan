import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Material as M} from '../src/generator.ts';
import {strikeSound,stepSound,wheelMix,caveAccent} from '../src/foley.ts';
import {foleySounds} from '../src/effect-sounds.ts';

test('ore rings through its host rock and contrasting materials have distinct strikes',()=>{
  const materials=[M.Dirt,M.Snow,M.Ice,M.Crystal,M.Wood,M.Granite,M.Stone,M.Sand,M.Tungsten];
  const hits=materials.map(m=>strikeSound('pickaxe',m,false));
  assert.equal(new Set(hits).size,hits.length);
  for(const tool of ['pickaxe','shovel']){
    for(const material of materials)assert.equal(strikeSound(tool,material,true),'oreHit');
  }
  for(const material of [M.Tungsten,M.Uraninite])assert.equal(strikeSound('pickaxe',material,false),'oreHit');
  assert.equal(strikeSound('pickaxe',M.Crystal,false),'gemTap');
  assert.equal(strikeSound('shovel',M.Dirt,false),'shovelDirt');
  assert.equal(strikeSound('pickaxe',M.Glass,false),'iceSplit');
});

test('footfalls follow the planted foot and shallow water overrides dry terrain',()=>{
  const floors=[M.Stone,M.Wood,M.Sand,M.Snow,M.Ice];
  assert.equal(new Set(floors.map(m=>stepSound(m,false))).size,floors.length);
  for(const m of floors)assert.equal(stepSound(m,true),'wetStep');
});

test('cart cadence and volume increase both ways and stay bounded on slopes',()=>{
  assert.deepEqual(wheelMix(-9),wheelMix(9));
  assert.ok(wheelMix(12).rate>wheelMix(5).rate);
  assert.ok(wheelMix(12).volume>wheelMix(5).volume);
  assert.deepEqual(wheelMix(200),wheelMix(16));
});

test('local cave sounds respect habitats and leave room for attack and tremor warnings',()=>{
  const mine={depth:()=>100,ruinAt:()=>undefined,branchAt:()=>undefined,ecosystemAt:()=>undefined,
    tremors:{},corruption:{},carts:{nearby:()=>undefined}};
  const game={goldshaft:mine,player:{translation:()=>({x:1,y:2})}};
  assert.equal(caveAccent(game,.1),'fallingRocks');
  mine.ruinAt=()=>({kind:'mine'});
  assert.equal(caveAccent(game,.1),'chain');
  mine.branchAt=()=>({kind:'grove'});
  assert.equal(caveAccent(game,.4),'sporePops');
  game.inWater=true;
  assert.equal(caveAccent(game,.2),'poolBubbles');
  game.inWater=false;
  mine.corruption.awake={};
  assert.equal(caveAccent(game,.95),'deepBreath');
  game.activeBoss={};
  assert.equal(caveAccent(game,.2),undefined);
  game.activeBoss=undefined;
  mine.tremors.rift={};
  assert.equal(caveAccent(game,.2),undefined);
  mine.tremors.rift=undefined;
  mine.depth=()=>1;
  assert.equal(caveAccent(game,.2),undefined);
});

function caveRoom(x,y){
  const width=100,height=100;
  const cave={width,height,solid:new Uint8Array(width*height),
    water:new Float32Array(width*height),lava:new Float32Array(width*height)};
  return {cave,player:{translation:()=>({x,y})}};
}

test('Story cave accents follow excavation and draining without crossing map edges',()=>{
  const game=caveRoom(1,8);
  const {water,lava,solid,width}=game.cave;
  const floor=7*width;
  solid.fill(M.Wood,floor+1,floor+4);
  assert.equal(caveAccent(game,.2),'gateCreak');
  solid.fill(M.Air);
  water.fill(1,floor+1,floor+4);
  assert.equal(caveAccent(game,.2),'poolBubbles');
  water.fill(0);
  lava.fill(1,floor+1,floor+4);
  assert.equal(caveAccent(game,.2),'steamHiss');
  lava.fill(0);
  water.fill(1,floor-3,floor);
  assert.equal(caveAccent(game,.2),'fallingRocks');
  assert.equal(caveAccent(game,.96),'deepBreath');
  game.activeBoss={};
  assert.equal(caveAccent(game,.2),undefined);
  game.activeBoss=null;
  game.bossEnding={};
  assert.equal(caveAccent(game,.2),undefined);
});

test('Expedition reserves accents for underground rooms and living glowcap patches',()=>{
  const game=caveRoom(80.5,78.5);
  const {solid,width}=game.cave;
  game.surface=new Uint8Array(width).fill(81);
  solid[80+77*width]=M.Stone;
  assert.equal(caveAccent(game,.2),undefined);
  game.surface.fill(92);
  assert.equal(caveAccent(game,.2),'sporePops');
  solid.fill(M.Air);
  assert.equal(caveAccent(game,.2),'fallingRocks');
  assert.equal(caveAccent(game,.95),'fallingRocks');
  game.surface.fill(150);
  assert.equal(caveAccent(game,.95),'deepBreath');
  game.inWater=true;
  assert.equal(caveAccent(game,.95),'poolBubbles');
});

test('foley samples are small mono WAVs with headroom and quiet seams',()=>{
  for(const [key,asset] of Object.entries(foleySounds)){
    const file=readFileSync(asset.url);
    assert.equal(file.toString('ascii',0,4),'RIFF',key);
    assert.equal(file.readUInt16LE(22),1,key);
    assert.equal(file.readUInt32LE(24),24000,key);
    assert.ok(file.length<200000,key);
    const samples=new Int16Array(file.buffer,file.byteOffset+44,(file.length-44)/2);
    let peak=0;
    for(const n of samples)peak=Math.max(peak,Math.abs(n));
    assert.ok(peak>15000 && peak<30000,key);
    assert.ok(Math.abs(samples[0]-samples.at(-1))<3000,key);
  }
});
