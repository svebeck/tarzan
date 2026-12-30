import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {LightField,visibility} from '../src/light-field.ts';
import {caveLightProfile} from '../src/cave-light.ts';
import {Game} from '../src/game.ts';
import {Goldshaft,bandHeight} from '../src/goldshaft.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {camps} from '../src/exploration.ts';
import {caches} from '../src/forgotten-depths.ts';
import {Material as M} from '../src/generator.ts';

await RAPIER.init();

test('the wider cave halo transitions to an eight-tile headlamp without extending torchlight',()=>{
  for(const [depth,radius] of [[3,16.1],[27,11.27],[51,6.44]]){
    assert.ok(Math.abs(caveLightProfile(depth).radius-radius)<1e-6);
  }
  const field=new LightField();
  field.begin({width:32,height:32,solid:new Uint8Array(1024),revision:0},16,16,12,7);
  field.fire(16,16);
  field.update(16,16);
  const sample=(distance,channel)=>field.data[4*(field.width*field.height/2+field.width/2+distance*field.scale)+channel];
  assert.ok(sample(7.5,0)>0);
  assert.equal(sample(8.125,0),0);
  assert.equal(sample(6.5,1),0);
  assert.ok(sample(6,1)>0);
});

test('the first rock face catches the beam, blocks both lights and opens up after mining',()=>{
  const cave={width:32,height:32,solid:new Uint8Array(32*32),revision:0};
  const field=new LightField();
  const wall=16*32+15;
  cave.solid[wall]=M.Stone;
  const sample=(x,channel=0)=>{
    const col=Math.floor((x-field.left)*field.scale),row=Math.floor((16.5-field.bottom)*field.scale);
    return field.data[(row*field.width+col)*4+channel];
  };
  function draw(torch=true){
    field.begin(cave,16,16,12,7);
    if(torch)field.fire(14.5,16.5);
    return field.update(13.5,16.5);
  }
  assert.ok(draw());
  assert.ok(sample(15.15)>180);
  assert.equal(sample(16.5),0);
  assert.equal(sample(16.5,1),0);
  assert.equal(draw(),false,'stationary lights reuse the previous map');
  cave.solid[wall]=M.Air;
  cave.revision++;
  assert.ok(draw());
  assert.ok(sample(16.5)>160 && sample(16.5,1)>160);
  assert.ok(draw(false));
  assert.equal(sample(16.5,1),0);
  assert.ok(sample(16.5)>160);
  assert.equal(sample(22),0);
  cave.solid[wall]=M.Stone;
  for(const [x,y,dx,dy] of [[17,16.5,-4,0],[15.5,14,0,4],[15.5,19,0,-4],[14,15,3,3]]){
    assert.equal(visibility(cave,x,y,dx,dy,Math.hypot(dx,dy)),0);
  }
});

test('the lamp softly reveals nearby material but never lights a seam across a hidden tunnel',()=>{
  const cave={width:32,height:32,solid:new Uint8Array(1024),revision:0};
  const field=new LightField();
  for(let x=14;x<=24;x++)cave.solid[16*32+x]=M.Stone;
  cave.solid[16*32+16]=M.Crystal;
  function draw(){
    field.begin(cave,16,16,12,7);
    field.update(13.5,16.5);
  }
  const sample=x=>field.data[4*(Math.floor((16.5-field.bottom)*field.scale)*field.width+
    Math.floor((x-field.left)*field.scale))];
  draw();
  assert.ok(sample(14.25)>sample(16.5));
  assert.ok(sample(16.5)>60 && sample(16.5)<150);
  assert.ok(sample(18.5)>0 && sample(18.5)<sample(16.5));
  assert.equal(sample(21.5),0);
  cave.solid[16*32+17]=M.Air;
  cave.revision++;
  draw();
  assert.ok(sample(16.5)>60);
  assert.equal(sample(17.5),0);
  assert.equal(sample(18.5),0);
});

test('Goldshaft stores torches at a fixed depth through a window shift and reload',t=>{
  const mine=new Goldshaft(1479),level=mine.level();
  level.spawn={x:120.5,y:mine.surface-46+.8};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  assert.equal(game.torches.toggle(game),'Torch placed');
  const fixed=game.torches.placed[0];
  const p=game.player.translation();
  mine.shift(game.cave,bandHeight);
  game.player.setTranslation({x:p.x,y:p.y+bandHeight},true);
  const saved=mine.save(game);
  const resumed=new Goldshaft(mine.seed,saved);
  const next=new Game(mine.seed,resumed.level(saved));
  t.after(()=>next.dispose());
  assert.deepEqual(next.torches.placed,[fixed]);
  assert.equal(next.torches.toggle(next),'Torch removed');
  assert.equal(next.torches.placed.length,0);
  assert.equal(saved.torches.length,1);
});

test('Expedition saves wall torches and rejects surface or underwater placement',t=>{
  const seed=1479;
  const {game}=resumeWorld(seed);
  t.after(()=>game.dispose());
  assert.equal(game.torches.toggle(game),undefined);
  game.player.setTranslation({x:174,y:48.8},true);
  game.inWater=true;
  assert.equal(game.torches.toggle(game),'Find a dry wall');
  assert.equal(game.expedition.torchStock,6);
  game.inWater=false;
  assert.equal(game.torches.toggle(game),'Torch placed');
  const save=snapshot(game,seed,0,'hands');
  const next=resumeWorld(seed,save).game;
  t.after(()=>next.dispose());
  assert.deepEqual(next.torches.placed,game.torches.placed);
  assert.equal(next.torches.placed.length,1);
  assert.equal(next.expedition.torchStock,5);
  next.player.setTranslation({x:174,y:48.8},true);
  assert.equal(next.torches.toggle(next),'Torch removed');
  assert.equal(next.expedition.torchStock,6);
});

test('Expedition preserves empty packs on load, refills at camp, and supplies legacy saves',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const e=game.expedition;
  game.player.setTranslation({x:174,y:48.8},true);
  e.torchStock=1;
  assert.equal(game.torches.toggle(game),'Torch placed');
  game.player.setTranslation({x:180,y:48.8},true);
  assert.match(game.torches.toggle(game),/campfire/);
  assert.equal(game.torches.placed.length,1);
  e.resumeCamp(0);
  const save=snapshot(game,1479,0,'hands');
  const next=resumeWorld(1479,structuredClone(save)).game;
  t.after(()=>next.dispose());
  next.step(0);
  assert.equal(next.expedition.torchStock,0);
  const fire=camps[1];
  next.player.setTranslation({x:fire.x,y:fire.y+.8},true);
  next.step(0);
  assert.equal(next.expedition.torchStock,6);
  delete save.torchStock;
  const legacy=resumeWorld(1479,save).game;
  t.after(()=>legacy.dispose());
  assert.equal(legacy.expedition.torchStock,6);
  assert.deepEqual(legacy.torches.placed,game.torches.placed);
});

test('Expedition caches give up to two torches once, alongside the gold',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const e=game.expedition;
  e.torchStock=3;
  let gold=e.purse.coins;
  for(const [index,[,x,y,n]] of caches.slice(0,2).entries()){
    game.player.setTranslation({x,y:y+.8},true);
    e.purse.tick(game,1/60);
    e.purse.tick(game,1/60);
    gold+=n;
    assert.equal(e.purse.coins,gold);
    assert.equal(e.torchStock,index===0 ? 5 : 6);
  }
});

test('lava and glowing growths light nearby rock independently and leave no light behind',()=>{
  const cave={width:32,height:32,solid:new Uint8Array(1024),lava:new Float32Array(1024),revision:0};
  const field=new LightField();
  const sample=(x,channel)=>{
    const col=Math.floor((x-field.left)*field.scale),row=Math.floor((16.5-field.bottom)*field.scale);
    return field.data[(row*field.width+col)*4+channel];
  };
  function render(growth=true){
    field.begin(cave,16,16,12,7);
    field.molten(cave);
    if(growth)field.cool(14.5,16.5,3.5);
    return field.update(4,16);
  }
  const pool=16*32+14;
  cave.solid[pool+1]=M.Stone;
  cave.lava[pool]=.55;
  assert.ok(render());
  assert.equal(render(),false);
  for(const channel of [2,3]){
    assert.ok(sample(14.5,channel)>240);
    assert.ok(sample(15.25,channel)>140);
    assert.equal(sample(16.5,channel),0);
  }
  cave.lava[pool]=0;
  cave.lava[pool+8]=1;
  assert.ok(render());
  assert.equal(sample(14.5,3),0);
  assert.ok(sample(14.5,2)>240 && sample(22.5,3)>240);
  cave.lava[pool+8]=0;
  assert.ok(render(false));
  assert.equal(sample(14.5,2),0);
  assert.equal(sample(22.5,3),0);
});

test('scenery lights stay with their galleries through streaming and do not enter the player save',t=>{
  const seed=1479,mine=new Goldshaft(seed);
  const game=new Game(seed,mine.level());
  t.after(()=>game.dispose());
  const fixtures=game.torches.fixtures(game);
  assert.ok(fixtures.length>0);
  mine.shift(game.cave,bandHeight);
  const shifted=game.torches.fixtures(game);
  for(const {x,y} of fixtures)assert.ok(shifted.some(l=>l.x===x && l.y===y+bandHeight));
  mine.shift(game.cave,0);
  assert.deepEqual(game.torches.fixtures(game),fixtures);
  assert.deepEqual(mine.save(game).torches,[]);
  const expedition=resumeWorld(seed).game;
  t.after(()=>expedition.dispose());
  const landings=expedition.torches.fixtures(expedition);
  assert.ok(landings.length>0 && landings.length<expedition.ladders.length);
  const save=snapshot(expedition,seed,0,'hands');
  assert.deepEqual(save.torches,[]);
  const restored=resumeWorld(seed,save).game;
  t.after(()=>restored.dispose());
  assert.deepEqual(restored.torches.fixtures(restored),landings);
});
