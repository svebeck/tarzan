import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Cave,Material as M} from '../src/cave.ts';
import {storyChapter} from '../src/story.ts';
import {openWorld} from '../src/open-world.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {mapAir} from '../src/exploration.ts';

await RAPIER.init();

function checkFloor(cave,left,right,y){
  for(let x=left;x<right;x++){
    const i=x+y*cave.width,where=`floor at ${x},${y}`;
    assert.ok(cave.solid[i],where);
    for(const tool of ['hands','shovel','pickaxe']){
      assert.equal(cave.canDig(x,y,x+.5,y+1.5,tool),false,`${tool} on ${where}`);
    }
    for(const dir of [-1,1]){
      assert.ok(!cave.drillTiles(x+.5,y+.5-dir,0,dir).includes(i),`drill at ${where}`);
    }
  }
}

test('Story boss floors survive mining while the Queen entrance and bear barricade remain breakable',()=>{
  for(const [id,...spans] of [
    [17,[77,97,42]],
    [39,[63,70,34],[70,74,38],[76,79,45],[81,84,48],[85,88,47],[90,98,47]],
    [155,[35,96,25]],
    [171,[40,97,25]],
    [198,[36,96,25]],
    [218,[54,97,28],[89,97,38]],
    [29,[70,95,26],[18,80,40]]
  ]){
    const c=new Cave(1479,storyChapter(id).level.layout);
    for(const span of spans)checkFloor(c,...span);
    if(id===17)assert.ok(c.drillTiles(72.5,43.5,1,0).includes(73+43*c.width));
    if(id===171)assert.ok(c.canDig(61,26,60.5,26.5,'pickaxe'));
    if(id===218){
      assert.equal(c.dig(80,28,80.5,29.5,'pickaxe'),false);
      c.drillAhead(80.5,29.5,0,-1);
      assert.equal(c.solid[80+28*c.width],M.Wood);
    }
  }
});

test('Expedition protects the footing of every boss without sealing the tomb exit',()=>{
  for(const seed of [0,1479,0xffffffff]){
    const c=new Cave(seed,openWorld(seed).level.layout);
    for(const span of [
      [145,178,134], // Queen
      [210,237,216], // Bristleback
      [6,29,190],[15,19,200],[19,25,196], // deck and spars
      [432,436,192],[436,438,191],[438,457,190], // River Coil
      [361,382,58], // Sun King
      [613,621,301],[621,624,312],[624,634,311],[634,638,311], // Bellwing
      [284,310,134],[284,286,135], // Wizard
      [320,350,12], // guards and King
      [253,284,2] // demon
    ])checkFloor(c,...span);
    assert.ok(c.drillTiles(381.5,59.5,1,0).includes(382+59*c.width));
  }
});

test('diagonal pickaxe bevels cannot chip a reinforced step',()=>{
  const c=new Cave(1479,openWorld(1479).level.layout);
  // Aim at the high bank, beside the air sample over the lower step.
  const hits=c.diagonalDigHits(435,192,436.5,192.5,{x:-1,y:-1});
  assert.ok(!hits.some(hit=>hit.tile===436+191*c.width));
});

test('resume repairs a mined-out deck and its map without filling unrelated tunnels',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const save=structuredClone(snapshot(game,1479,0,'hands'));
  const deck=16+190*game.cave.width,exit=382+59*game.cave.width;
  save.solid[deck]=save.solid[exit]=M.Air;
  save.chart[deck]=save.chart[exit]=mapAir;
  save.water[deck]=1;
  const {game:restored}=resumeWorld(1479,save);
  t.after(()=>restored.dispose());
  assert.equal(restored.cave.solid[deck],M.Wood);
  assert.equal(restored.cave.water[deck],0);
  assert.equal(restored.expedition.chart[deck],M.Wood);
  assert.equal(restored.cave.solid[exit],M.Air);
  assert.equal(restored.expedition.chart[exit],mapAir);
});
