import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, Material, SHELF, WIDTH } from '../src/cave.ts';
import { Crates } from '../src/crates.ts';
import { Game } from '../src/game.ts';

await RAPIER.init();

test('hands dig only sand and snow, use a short reach, and take twelve slow strokes',()=>{
  const game=new Game();
  try {
    const x=33,y=SHELF+1,i=x+y*WIDTH;
    const p={x:x-.45,y:y+.5};
    game.player.setTranslation(p,true);
    game.cave.solid[i]=Material.Sand;
    game.cave.solid[i+WIDTH]=Material.Stone;
    assert.ok(game.dig(x,y,true));
    assert.ok(game.digCooldown>=.65);
    assert.equal(game.dig(x,y,true),false);
    assert.equal(game.cave.solid[i],Material.Sand);
    assert.equal(game.cave.canDig(x,y,p.x-1,p.y,true),false);
    assert.equal(game.cave.dig(x,y+1,p.x,p.y,true),false);
    for(let n=0;n<10;n++) assert.ok(game.cave.dig(x,y,p.x,p.y,true));
    assert.equal(game.cave.solid[i],Material.Sand);
    assert.ok(game.cave.dig(x,y,p.x,p.y,true));
    assert.equal(game.cave.solid[i],Material.Air);
    game.cave.solid[i]=Material.Snow;
    assert.ok(game.cave.canDig(x,y,p.x,p.y,true));
    for(const material of [Material.Grass,Material.Dirt,Material.Clay,Material.Stone,Material.Obsidian,Material.Foundation]) {
      game.cave.solid[i]=material;
      assert.equal(game.cave.dig(x,y,p.x,p.y,true),false);
    }
  } finally { game.dispose(); }
});

test('hands grab a nearby crate and drop it with the miner’s momentum',()=>{
  const game=new Game();
  try {
    for(let i=0;i<25;i++) game.step(0);
    const crate=game.crates.target(game.player,{x:-1,y:0},'hands');
    assert.ok(crate,'a crate is available beside the starting ledge');
    assert.ok(game.crates.grab(crate));
    assert.equal(crate.body.isEnabled(),false);
    assert.equal(crate.collider.isEnabled(),false);
    game.player.setLinvel({x:-6,y:3},true);
    const p=game.player.translation();
    assert.ok(game.crates.drop(game.player,-1));
    assert.equal(game.crates.carried,null);
    assert.equal(crate.body.isEnabled(),true);
    assert.equal(crate.collider.isEnabled(),true);
    const released=crate.body.translation(),speed=crate.body.linvel();
    assert.ok(Math.hypot(released.x-p.x,released.y-p.y)<1.25);
    assert.ok(speed.x<-6 && speed.y>3);
  } finally { game.dispose(); }
});

test('a pickaxe strike only targets and breaks a crate within one tile',()=>{
  const game=new Game();
  try {
    for(let i=0;i<25;i++) game.step(0);
    const direction={x:-1,y:0};
    const crate=game.crates.target(game.player,direction,'pickaxe');
    assert.ok(crate);
    const handle=crate.collider.handle;
    const near=game.player.translation();
    game.player.setTranslation({x:near.x+1,y:near.y},true);
    assert.equal(game.crates.target(game.player,direction,'pickaxe'),null);
    assert.equal(game.crates.strike(crate,game.player),false);
    game.player.setTranslation(near,true);
    assert.ok(game.crates.strike(crate,game.player));
    assert.equal(game.crates.active.has(handle),false);
    assert.equal(game.crates.broken.length,1);
  } finally { game.dispose(); }
});

test('a miner carrying a crate climbs a half-tile lip with headroom',()=>{
  function traverse(rise,ceiling) {
    const game=new Game();
    try {
      assert.ok(game.crates.grab(game.crates.active.values().next().value));
      const terrain=[];
      game.physics.forEachCollider(collider=>{if(!collider.parent()) terrain.push(collider);});
      for(const collider of terrain) game.physics.removeCollider(collider,true);
      const points=[[6,42],[13,42],[15,40+rise],[15,40],[19,40],[21,42],[25,42]];
      const indices=points.slice(1).flatMap((_,i)=>[i,i+1]);
      game.physics.createCollider(RAPIER.ColliderDesc.polyline(Float32Array.from(points.flat()),Uint32Array.from(indices)).setFriction(0));
      if(ceiling) game.physics.createCollider(RAPIER.ColliderDesc.cuboid(3,.25).setTranslation(15,42.06));
      game.player.setTranslation({x:16.5,y:40.8},true);
      for(let i=0;i<20;i++) game.step(0);
      for(let i=0;i<65;i++) game.step(-1);
      assert.ok(game.crates.carried);
      return game.player.translation();
    } finally { game.dispose(); }
  }
  const climbed=traverse(.5,false);
  assert.ok(climbed.x<13 && climbed.y>42);
  assert.ok(traverse(.5,true).x>15);
  assert.ok(traverse(1,false).x>15);
});

test('a miner carrying a crate can walk out of either side of the starting cave’s deep valley',()=>{
  for(const [x,axis,crest] of [[53.10,-1,51.35],[53.90,1,55.55]]) {
    const game=new Game(1479);
    try {
      game.owned.add('jet');
      game.player.setTranslation({x,y:15.804},true);
      assert.ok(game.crates.grab(game.crates.active.values().next().value));
      for(let i=0;i<8;i++) game.step(0);
      for(let i=0;i<55;i++){
        game.step(axis);
        const p=game.player.translation();
        if((p.x-crest)*axis>=0) break;
      }
      const p=game.player.translation();
      assert.ok((p.x-crest)*axis>=0 && p.y>16.6);
      assert.ok(game.crates.carried);
    } finally { game.dispose(); }
  }
});

test('a running release can shatter a crate against a wall',()=>{
  const world=new RAPIER.World({x:0,y:-25});
  const crates=new Crates(world,new Cave(),[]);
  try {
    world.createCollider(RAPIER.ColliderDesc.cuboid(.1,2).setTranslation(30.3,SHELF+3.5));
    const player=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(32.5,SHELF+3.5));
    world.createCollider(RAPIER.ColliderDesc.capsule(.48,.32),player);
    const crate=crates.active.values().next().value;
    const handle=crate.collider.handle;
    crates.step(player);
    assert.ok(crates.grab(crate));
    player.setLinvel({x:-6.2,y:0},true);
    assert.ok(crates.drop(player,-1));
    for(let i=0;i<15 && crates.active.has(handle);i++) crates.step(player);
    assert.equal(crates.active.has(handle),false);
  } finally { crates.dispose();world.free(); }
});

test('crates survive a gentle drop or fast slide and break on a hard landing',()=>{
  const world=new RAPIER.World({x:0,y:-25});
  const floor=SHELF+1;
  const crates=new Crates(world,new Cave(),[]);
  try {
    world.createCollider(RAPIER.ColliderDesc.cuboid(100,.25).setTranslation(50,floor-.25));
    const player=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(3,floor+1));
    world.createCollider(RAPIER.ColliderDesc.capsule(.48,.32),player);
    const crate=crates.active.values().next().value;
    const handle=crate.collider.handle;
    crate.body.setTranslation({x:25,y:floor+.7},true);
    crate.body.setLinvel({x:18,y:0},true);
    for(let i=0;i<40;i++) crates.step(player);
    assert.ok(crates.active.has(handle));
    assert.ok(crate.body.translation().y<floor+.5);
    crate.body.setTranslation({x:25,y:floor+3},true);
    crate.body.setLinvel({x:0,y:-15},true);
    for(let i=0;i<40 && crates.active.has(handle);i++) crates.step(player);
    assert.equal(crates.active.has(handle),false);
    assert.ok(crates.broken.length>0);
  } finally { crates.dispose();world.free(); }
});

test('a crate dropped into lava ignites and burns away without shattering',()=>{
  const game=new Game();
  try {
    const crate=game.crates.active.values().next().value;
    const handle=crate.collider.handle;
    assert.ok(game.crates.grab(crate));
    game.player.setTranslation({x:26.3,y:SHELF+1.25},true);
    assert.ok(game.crates.drop(game.player,-1));
    game.player.setTranslation({x:32.5,y:SHELF+2.15},true);

    for(let i=0;i<35 && !crate.burnRemaining;i++) game.step(0);
    assert.ok(game.crates.active.has(handle) && crate.burnRemaining>0);
    assert.equal(crate.collider.isEnabled(),false);
    assert.equal(game.crates.grab(crate),false);
    assert.ok(game.crates.hasBurningCrate);
    assert.equal(game.crates.broken.length,0);

    const initialBurn=crate.burnRemaining;
    for(let i=0;i<20;i++) game.step(0);
    assert.ok(game.crates.active.has(handle) && crate.burnRemaining<initialBurn);
    for(let i=0;i<45;i++) game.step(0);
    assert.equal(game.crates.active.has(handle),false);
    assert.equal(game.crates.hasBurningCrate,false);
    assert.equal(game.crates.broken.length,0);
  } finally { game.dispose(); }
});
