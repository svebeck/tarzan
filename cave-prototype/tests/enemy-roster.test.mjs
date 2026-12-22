import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import { Scene } from 'three';
import { Game } from '../src/game.ts';
import { Material, WIDTH, HEIGHT } from '../src/cave.ts';
import { patrol, patrolBetween, bossPatrol } from '../src/enemy-catalog.ts';
import { spawnEnemies } from '../src/enemy-roster.ts';
import { enemyViews, projectileArt } from '../src/enemy-art.ts';
import { resumeWorld } from '../src/open-world-save.ts';

await RAPIER.init();

function room(t,x,plan){
  const solid=new Uint8Array(WIDTH*HEIGHT);
  solid.fill(Material.Bedrock,0,WIDTH*4);
  const game=new Game(1,{
    layout:{solid,water:new Float32Array(solid.length),lava:new Float32Array(solid.length)},
    spawn:{x,y:4.81},crates:[],pickups:[],startingGear:[],...plan
  });
  t.after(()=>game.dispose());
  assert.equal(game.castle,undefined);
  assert.equal(game.jungle,null);
  assert.equal(game.expedition,undefined);
  return game;
}

for(const [x,cause] of [[11,'arrow'],[32,'coconut'],[54,'cannon']]){
  test(cause+' works alongside other ranged enemies in a plain room',t=>{
    const game=room(t,x,{patrols:[patrol('archer',15,4),patrol('monkey',36,4),patrol('gunner',58,4)]});
    for(let i=0;i<180 && game.hearts===3;i++)game.step(0);
    assert.equal(game.lastDamage,cause);
    assert.equal(game.hearts,2);
  });
}

test('the king uses his own arena floor and walls outside the vault',t=>{
  const game=room(t,16,{patrols:[{...patrolBetween('knight',12,30,4),king:true}]});
  const king=game.king;
  assert.equal(game.activeBoss,king);
  assert.equal(king.slam.floor,4);
  assert.equal(king.slam.left,12);
  for(let i=0;i<140 && game.hearts===3;i++)game.step(0);
  assert.equal(game.lastDamage,'knight');
  assert.ok(king.slam.radius>0);
});

test('shared plans keep variants, boss identity and health local to each game',()=>{
  const plan={patrols:[
    patrol('bear',12,4,3),bossPatrol('bear',{x:40,y:4,left:30,right:48}),
    {...patrol('spider',18,4,2),icy:false}
  ],roosts:[{kind:'bat',x:10,roof:12}],wizard:{floor:4,west:55,east:61}};
  const cold=spawnEnemies(plan,()=>true),warm=spawnEnemies(plan);
  assert.deepEqual(cold.monsters.map(m=>m.bossId),[undefined,'bear',undefined,'wizard',undefined]);
  assert.equal(cold.duel.boss.x,61);
  assert.equal(cold.monsters[2].icy,false);
  assert.equal(cold.monsters.at(-1).icy,true);
  assert.equal(warm.monsters.at(-1).icy,false);
  cold.monsters[0].hit(1,'pickaxe');
  assert.equal(warm.monsters[0].hearts,3);
  assert.equal(warm.monsters[1].hearts,10);
});

test('changing rooms reuses enemy models and hides leftover actors and shots',t=>{
  // Exercise the real rigs without decoding textures or creating a WebGL context.
  globalThis.document={
    createElement:()=>({getContext:()=>({fillRect(){}})}),
    createElementNS:()=>({addEventListener(){}})
  };
  t.after(()=>delete globalThis.document);
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const scene=new Scene(),views=enemyViews(scene);
  views.bind(game.monsters);
  assert.equal(views.active.length,game.monsters.length-3); // King, wizard and yeti have separate rigs.
  for(const {monster,view} of views.active)view.update(monster,1,0);
  const actors=scene.children.length;
  views.bind([]);
  assert.ok(scene.children.every(group=>!group.visible));
  views.bind(game.monsters);
  assert.equal(scene.children.length,actors);
  const shots=projectileArt();
  game.projectiles.arrows.push({x:4,y:5,vx:13});
  game.projectiles.coconuts.push({x:6,y:7,age:0,vx:0,vy:1});
  shots.update(game.projectiles);
  const visible=[];
  shots.group.traverseVisible(mesh=>{if(mesh.isMesh)visible.push(mesh);});
  assert.deepEqual(visible.map(mesh=>[mesh.position.x,mesh.position.y]),[[4,5],[6,7]]);
  game.projectiles.reset();
  shots.update(game.projectiles);
  assert.ok(visible.every(mesh=>!mesh.visible));
});
