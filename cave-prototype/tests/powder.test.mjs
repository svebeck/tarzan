import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';
import {Material as M} from '../src/cave.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';
await RAPIER.init();

function mineGame(t){
  const mine=new Goldshaft(1479),level=mine.level();
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  return game;
}

test('Expedition arrows light barrels, a second blast follows and a saved passage stays open',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const {width:w,solid}=game.cave,i=169+176*w,j=i+2;
  const keg=game.powder.charges.get(i);
  assert.ok(keg.barrel);
  assert.equal(solid[j],M.Blaststone);
  game.player.setTranslation({x:168.35,y:177.81},true);
  game.owned.add('bow');
  game.ammo.bow=1;
  assert.ok(game.fireWeapon('bow',{x:1,y:0}));
  for(let n=0;n<10;n++)game.step(0);
  assert.ok(keg.fuse>1);
  assert.ok(solid[i]);
  assert.equal(game.missiles.length,0);
  for(let n=0;n<86;n++)game.step(0);
  assert.equal(solid[i],M.Air);
  assert.equal(solid[j],M.Air);
  assert.equal(game.lastDamage,'blast');
  assert.ok(game.powder.charges.get(j).fuse>0);
  for(let n=0;n<22;n++)game.step(0);
  assert.equal(game.blasts.length,1);
  assert.equal(game.blasts[0].x,171.5);
  const loaded=resumeWorld(1479,structuredClone(snapshot(game,1479,10,'bow'))).game;
  t.after(()=>loaded.dispose());
  assert.ok(!loaded.powder.charges.has(i) && !loaded.powder.charges.has(j));
});

test('Goldshaft keeps the fuse across a window shift and records the mined floor once',t=>{
  const game=mineGame(t),mine=game.goldshaft,p=game.powder;
  const keg=[...p.charges.values()].find(c=>c.barrel && c.x===122.5 && c.y===158.5);
  const i=keg.index,initial=game.cave.solid[i];
  assert.ok(initial);
  const origin={x:keg.x-1,y:keg.y+.3},aim={x:1,y:0};
  assert.ok(!p.strike(origin,{x:-1,y:0}));
  let hisses=0;
  p.onIgnite=()=>hisses++;
  assert.equal(p.strike(origin,aim),keg);
  p.step(.55,game.oil,()=>assert.fail());
  p.strike(origin,aim);
  assert.equal(hisses,1);
  mine.moveWindow(game,64);
  assert.equal(p.charges.get(i+64*mineWidth),keg);
  assert.ok(keg.fuse<1);
  for(let n=0;n<60;n++)p.step(STEP,game.oil,c=>p.blast(c,game.oil));
  mine.moveWindow(game,0);
  assert.equal(game.cave.solid[i],M.Air);
  assert.ok(!p.charges.has(i));
  const save=mine.save(game);
  const restored=new Goldshaft(1479,save,mine.cuts);
  assert.equal(restored.level(save).layout.solid[i],M.Air);
});

test('a bomb can start a chain across exposed oil, but not through a reinforced wall',t=>{
  const game=mineGame(t),{cave,powder,oil}=game;
  const x=70,y=124,w=cave.width,i=x+y*w;
  cave.solid.fill(M.Air,i+w-3,i+w+6);
  cave.solid.fill(M.OilShale,i,i+4);
  cave.lava.fill(0,i+w,i+w+6);
  cave.water.fill(0,i+w,i+w+6);
  cave.solid[i+4]=M.Blaststone;
  cave.solid[i-1]=M.Stone;
  game.goldshaft.armour.set(i-1,M.Stone);
  oil.reindex(0);
  powder.reindex(0);
  game.missiles.push({x:x+.5,y:y+1.5,kind:'bombs',vx:0,vy:0,remaining:STEP});
  game.step(0);
  assert.equal(cave.solid[i-1],M.Stone);
  assert.equal(cave.solid[i],M.Air);
  assert.ok(oil.tiles.get(i+3).age<0);
  const c=powder.charges.get(i+4);
  assert.equal(c.fuse,0);
  for(let n=0;n<40;n++)game.step(0);
  assert.ok(c.fuse>1);
});

test('mining Blaststone starts a fuse, and protected rock stops the chain',t=>{
  const game=mineGame(t),{cave,powder}=game;
  const x=70,y=124,w=cave.width,i=x+y*w;
  for(let j=-3;j<=3;j++)cave.solid[i+1+j*w]=M.Bedrock;
  cave.solid[i]=cave.solid[i+2]=M.Blaststone;
  cave.solid[i-w]=M.Tungsten;
  cave.solid[i+w]=M.Stone;
  cave.solid[i-1]=M.Air;
  powder.reindex(0);
  assert.equal(cave.mineable(i,'shovel'),false);
  assert.ok(cave.dig(x,y,x-.5,y+.5,'pickaxe'));
  assert.ok(powder.charges.get(i).fuse>1);
  let count=0;
  for(let n=0;n<95;n++)powder.step(STEP,game.oil,c=>{count++;powder.blast(c,game.oil);});
  assert.equal(count,1);
  assert.equal(cave.solid[i+w],M.Air);
  assert.equal(cave.solid[i-w],M.Tungsten);
  assert.equal(cave.solid[i+2],M.Blaststone);
  assert.equal(powder.charges.get(i+2).fuse,0);
  cave.lava[i+2+w]=1;
  powder.step(STEP,game.oil,()=>assert.fail());
  assert.ok(powder.charges.get(i+2).fuse>1);
});
