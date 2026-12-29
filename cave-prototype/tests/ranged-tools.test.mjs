import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {Cave,WIDTH,HEIGHT,Material} from '../src/cave.ts';
import {patrol} from '../src/enemy-catalog.ts';
import {STORY_ORDER,completeStoryMap,newStorySave,readStorySave,storyChapter} from '../src/story.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';
import {openWorld} from '../src/open-world.ts';
import {ammoTypes,capacity} from '../src/upgrades.ts';

await RAPIER.init();
const right={x:1,y:0};
function room(t,gear=[],enemies=[16],wall=0,pickups=[],wallMaterial=Material.Bedrock){
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Bedrock,0,WIDTH*4);
  if(wall)for(let y=4;y<12;y++)solid[wall+y*WIDTH]=wallMaterial;
  const g=new Game(1479,{
    spawn:{x:10,y:4.81},crates:[],pickups,startingGear:gear,
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    patrols:enemies.map(x=>patrol('cactus',x,4))
  });
  t.after(()=>g.dispose());
  g.step(0);
  return g;
}
function advance(g,frames){for(let i=0;i<frames;i++)g.step(0);}

test('Story chapters never supply ranged weapons, even after losing gear or replaying a map',()=>{
  for(const id of STORY_ORDER){
    for(const gear of [[],ammoTypes]){
      const {level}=storyChapter(id,gear);
      assert.ok(!level.startingGear.some(kind=>ammoTypes.includes(kind)),id+' entry');
      assert.ok(!level.pickups.some(p=>ammoTypes.includes(p.kind)),id+' pickup');
      assert.ok(!level.patrols?.some(m=>ammoTypes.includes(m.carriedPickup?.kind)),id+' carrier');
    }
  }
});

test('Expedition keeps both weapon caches on dry, solid ground',()=>{
  const level=openWorld(1479).level;
  const {solid,width=WIDTH,water,lava}=level.layout;
  const items=level.pickups.filter(p=>ammoTypes.includes(p.kind));
  assert.deepEqual(items.map(p=>p.kind).sort(),[...ammoTypes].sort());
  for(const {kind,x,y} of items){
    const i=Math.floor(x)+Math.floor(y)*width;
    assert.ok(solid[i-width]&&!solid[i]&&!solid[i+width]&&!water[i]&&!lava[i],kind);
  }
});

test('each pickup unlocks only its own ammo, with no free reload on an empty pack',t=>{
  for(const kind of ammoTypes){
    const g=room(t,[],[18],0,[{x:10,y:4.81,kind}]);
    assert.ok(g.owned.has(kind));
    assert.equal(g.ammo[kind],kind==='bow'?10:3);
    const other=kind==='bow'?'bombs':'bow';
    assert.equal(g.ammo[other],0);
    assert.ok(!g.fireWeapon(other,right));
    assert.ok(g.fireWeapon(kind,right));
    assert.ok(!g.fireWeapon(kind,right));
    assert.equal(g.ammo[kind],kind==='bow'?9:2);
    g.ammo[kind]=0;
    advance(g,90);
    assert.ok(!g.fireWeapon(kind,right));
  }
});

test('even guaranteed ammo rolls require the matching power-up and never exceed capacity',t=>{
  for(const gear of [[],['bow'],['bombs'],ammoTypes]){
    const g=room(t,gear,[11]);
    g.rewards.random=()=>0;
    g.rewards.defeat(g,g.monster);
    assert.deepEqual(g.rewards.drops.map(d=>d.ammo),gear.slice(0,1));
    if(!gear.length)continue;
    const kind=gear[0];
    g.ammo[kind]=capacity[kind]-1;
    for(let i=0;i<60;i++)g.rewards.step(g,g.player.translation(),1/60);
    assert.equal(g.ammo[kind],capacity[kind]);
    assert.equal(g.rewards.drops.length,0);
    g.rewards.defeat(g,g.monster);
    assert.deepEqual(g.rewards.drops.map(d=>d.ammo),gear.slice(1));
  }
});

test('arrows stop at the first opponent, bombs hit groups, cover protects enemies from both',t=>{
  for(const kind of ammoTypes)for(const wall of [0,14]){
    const g=room(t,[kind],[16,17.4],wall);
    const terrain=g.cave.solid.slice();
    assert.ok(g.fireWeapon(kind,right));
    advance(g,45);
    if(kind==='bombs' && !wall)assert.equal(g.missiles.length,0,'bomb bursts on contact before the fuse expires');
    advance(g,40);
    assert.equal(g.missiles.length,0);
    const hp=g.monsters.map(m=>m.hearts);
    assert.deepEqual(hp,wall ? [2,2] : kind==='bow' ? [1,2] : [0,0],kind+' wall '+wall);
    assert.deepEqual(g.cave.solid,terrain);
  }
});

test('stone shields an enemy from the blast that breaks it, then arrows pass through',t=>{
  const g=room(t,ammoTypes,[15.5],14,[],Material.Stone);
  const tile=14+4*WIDTH;
  g.fireWeapon('bow',right);
  advance(g,30);
  assert.equal(g.cave.solid[tile],Material.Stone);
  const debris=[];
  g.onShatter=(x,y,m)=>debris.push([x,y,m]);
  g.fireWeapon('bombs',right);
  advance(g,85);
  assert.equal(g.monster.hearts,2);
  assert.equal(g.cave.solid[tile],Material.Air);
  assert.ok(debris.some(([x,y,m])=>x===14 && y===4 && m===Material.Stone));
  assert.equal(debris.length,g.cave.mined);
  g.fireWeapon('bow',right);
  advance(g,30);
  assert.equal(g.monster.hearts,1);
});

test('blasts respect protected floors, closed gates, special seams and the radius',()=>{
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  const center=10+10*WIDTH;
  for(let dy=-3;dy<=3;dy++)solid[center+1+dy*WIDTH]=Material.Bedrock;
  solid[center+2]=solid[center-3]=Material.Dirt;
  solid[center-1]=Material.Ice;
  solid[center-WIDTH]=Material.Snow;
  solid[center+WIDTH]=Material.Tungsten;
  solid[center+2*WIDTH]=Material.Granite;
  const cave=new Cave(1479,{solid,water,lava:water.slice(),reinforced:new Map([[center-WIDTH,Material.Snow]]),
    miningGear:{pickLevel:2,drillLevel:3}});
  const expected=cave.solid.slice();
  expected[center-1]=Material.Air;
  cave.blast(10.5,10.5);
  assert.deepEqual(cave.solid,expected);
});

test('a missed bomb waits for the fuse and a checkpoint clears live projectiles',t=>{
  const g=room(t,ammoTypes,[]);
  g.rememberCheckpoint();
  g.fireWeapon('bombs',right);
  advance(g,65);
  assert.equal(g.missiles.length,1);
  assert.ok(Math.abs(g.missiles[0].y-4.23)<.03);
  advance(g,12);
  assert.equal(g.blasts.length,1);
  g.fireWeapon('bow',right);
  g.respawn('fall');
  assert.equal(g.missiles.length+g.blasts.length,0);
  assert.deepEqual(g.ammo,{bow:10,bombs:3});
});

test('old Story saves retire the bow, bombs and ammo without resetting progress',()=>{
  for(const equippedTool of [...ammoTypes,'pickaxe']){
    const legacy={...newStorySave(),chapter:6,gear:['pickaxe',...ammoTypes,'shovel'],
      equippedTool,ammo:{bow:0,bombs:1},elapsedMs:2400,mapTimes:{1:1234}};
    const save=readStorySave(JSON.stringify(legacy));
    assert.deepEqual(save.gear,['pickaxe','shovel']);
    assert.equal(save.equippedTool,equippedTool==='pickaxe'?'pickaxe':null);
    assert.ok(!('ammo' in save));
    assert.equal(save.chapter,6);
    assert.equal(save.elapsedMs,2400);
    assert.deepEqual(save.mapTimes,legacy.mapTimes);
    const next=completeStoryMap(save);
    assert.deepEqual(next.gear,save.gear);
    assert.ok(!('ammo' in next));
  }
});

test('Expedition saves preserve spent ammunition including zero',t=>{
  const ammo={bow:0,bombs:1};
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  for(const kind of ammoTypes)game.owned.add(kind);
  Object.assign(game.ammo,ammo);
  const world=snapshot(game,1479,42,'bombs');
  game.ammo.bombs=2;
  const restored=resumeWorld(1479,world).game;
  t.after(()=>restored.dispose());
  assert.deepEqual(restored.ammo,ammo);
  assert.ok(restored.owned.has('bow') && restored.owned.has('bombs'));
});
