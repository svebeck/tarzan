import test from 'node:test';
import assert from 'node:assert/strict';
import {mapEye,mapAir} from '../src/survey.ts';
import {watchingSeam,tendril} from '../src/mine-corruption-art.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';
await RAPIER.init();

function visit(t,seed,offset,x,y){
  const mine=new Goldshaft(seed);
  mine.offset=offset;
  const level=mine.level();
  level.spawn={x:x+.5,y:y+.81};
  level.startingGear.push('pickaxe');
  const game=new Game(seed,level);
  t.after(()=>game.dispose());
  return {mine,game,p:level.spawn,watch:mine.corruption};
}
function run(game,n){
  for(let i=0;i<n;i++)game.step(0);
}

test('seams use a fixed tile footprint in every pose',()=>{
  for(const rows of [...watchingSeam,tendril]){
    assert.equal(rows.length,22);
    assert.ok(rows.every(row=>row.length===22));
  }
});

test('natural seams grow more common at depth and avoid authored and reinforced terrain',()=>{
  const counts=[0,0,0];
  for(const seed of [1479,3,7,532,593,1]){
    const mine=new Goldshaft(seed);
    mine.level();
    assert.equal(mine.corruption.eyes.size,0);
    for(const offset of [448,640,896]){
      mine.offset=offset;
      const {layout}=mine.level();
      for(const [i,e] of mine.corruption.eyes){
        assert.ok(e.depth>=420);
        assert.equal(e.tier,e.depth<640?1:e.depth<840?2:3);
        assert.ok(layout.solid[i]);
        assert.ok(!mine.armour.has(i) && !mine.pools.reserved[i] && !mine.ore[i]);
        assert.equal(mine.stationAtRail(i%w,Math.floor(i/w)),false);
        if(e.depth>=offset && e.depth<offset+128)counts[e.tier-1]++;
      }
    }
  }
  assert.ok(counts[0]>0 && counts[2]>counts[0],counts.join(','));
});

test('a seam waits to open, then draws loose ore up until sheltered by a torch',t=>{
  const {mine,game,p,watch}=visit(t,1479,384,117,87);
  let wakes=0;
  watch.onWake=()=>wakes++;
  run(game,25);
  assert.ok(watch.active && !watch.awake);
  run(game,45);
  assert.equal(watch.awake.tier,1);
  assert.equal(watch.weightless,false);
  assert.equal(wakes,1);
  const drop={x:120.5,y:88.5,vx:0,vy:0,age:1,depth:471,gem:0,gold:3};
  mine.looseOre.push(drop);
  for(let i=0;i<30;i++)mine.stepOre(game.cave,p,STEP);
  assert.ok(drop.y>89 && drop.vy>0);
  assert.equal(game.torches.toggle(game),'Torch placed');
  run(game,25);
  assert.ok(watch.sheltered && !watch.awake);
  assert.ok(drop.vy<0);
  assert.equal(game.torches.toggle(game),'Torch removed');
  run(game,60);
  assert.equal(wakes,2);
});

test('an open deep eye lowers gravity only through a clear passage',t=>{
  const {game,watch,p}=visit(t,1479,640,117,91);
  run(game,65);
  assert.equal(watch.awake.tier,2);
  assert.ok(Math.abs(game.player.gravityScale()-.55)<.001);
  game.torches.toggle(game);
  game.step(0);
  assert.equal(game.player.gravityScale(),1);
  game.torches.toggle(game);
  for(const barrier of ['water','lava','solid']){
    const i=119+94*w;
    const previous=game.cave[barrier][i];
    game.cave[barrier][i]=1;
    watch.step(game,p,1);
    assert.ok(!watch.awake);
    game.cave[barrier][i]=previous;
    watch.step(game,p,1);
    assert.ok(watch.awake);
  }
});

test('watching from the deepest seams attracts Eye Spawn on a dry ledge',t=>{
  const {mine,game,watch,p}=visit(t,3,832,119,101);
  run(game,65);
  assert.ok(watch.weightless && !watch.calling);
  watch.step(game,p,3);
  assert.ok(watch.calling);
  mine.wander(game,6);
  const nearby=()=>game.monsters.filter(m=>m.spawnPoint.wanderer);
  assert.deepEqual(nearby().map(m=>m.kind),['eyeSpawn']);
  assert.ok(Math.hypot(nearby()[0].x-p.x,nearby()[0].y-p.y)>5);
  game.torches.toggle(game);
  game.step(0);
  mine.wander(game,20);
  assert.ok(!watch.calling);
  assert.equal(nearby().length,1);
});

test('pickaxe breaks a surveyed eye once and the cut survives streaming and a reload',t=>{
  const {mine,game,watch}=visit(t,532,832,116,115);
  run(game,65);
  const e=watch.awake,x=Math.floor(e.x),y=Math.floor(e.y),i=x+w*y;
  assert.equal(mine.mapped(x,e.depth),mapEye);
  for(let n=0;n<2;n++){
    assert.ok(game.dig(x,y,'pickaxe',{x:-1,y:0},true));
    if(!n)run(game,12);
  }
  assert.equal(mine.mapped(x,e.depth),mapAir);
  assert.ok(!watch.awake && !watch.eyes.has(i));
  assert.equal(mine.looseOre.filter(d=>d.gold===16).length,1);
  const keys=()=>[...watch.eyes.keys()].sort((a,b)=>a-b);
  const original=keys();
  mine.shift(game.cave,896);
  mine.shift(game.cave,832);
  assert.deepEqual(keys(),original);
  mine.shift(game.cave,0);
  assert.equal(watch.eyes.size,0);
  mine.shift(game.cave,832);
  assert.deepEqual(keys(),original);
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  loaded.level(save);
  assert.ok(!loaded.corruption.eyes.has(i));
  assert.equal(loaded.looseOre.filter(d=>d.gold===16).length,1);
  delete save.eyesFrom;
  const old=new Goldshaft(mine.seed,save,mine.cuts);
  old.level(save);
  for(const eye of old.corruption.eyes.values())assert.ok(eye.depth>save.best);
});
