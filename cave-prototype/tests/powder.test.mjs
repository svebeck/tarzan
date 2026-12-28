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

const east={x:1,y:0},down={x:0,y:-1};

test('a miner can relocate a barrel, light it once and save the cleared floor in Expedition',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const {powder,cave}=game,i=169+176*cave.width;
  const keg=powder.charges.get(i);
  assert.ok(powder.grab({x:168.4,y:177.8},east));
  assert.equal(powder.carried,keg);
  assert.ok(game.carrying);
  assert.equal(powder.charges.has(i),false);
  assert.ok(!powder.grab({x:168.4,y:177.8},east));
  assert.ok(powder.release({x:139.4,y:159.8},east));
  assert.ok(!game.carrying);
  for(let n=0;n<20;n++)powder.step(STEP,game.oil,()=>assert.fail());
  assert.equal(keg.y,159.5);
  assert.equal(keg.fuse,0);
  const loaded=resumeWorld(1479,structuredClone(snapshot(game,1479,10,'hands'))).game;
  t.after(()=>loaded.dispose());
  assert.ok(loaded.cave.solid[i]);
  assert.ok(!loaded.powder.charges.has(i));
  const target={x:139.4,y:159.8};
  assert.ok(loaded.powder.strike(target,east));
  assert.ok(!loaded.powder.grab(target,east),'never lift a lit barrel');
  for(let n=0;n<91;n++)loaded.step(0);
  assert.deepEqual(loaded.blasts.map(b=>b.radius),[4]);
  assert.ok(loaded.cave.solid[i],'the original floor is untouched');
});

test('Goldshaft keeps carried explosives on an express lift and saves them at their destination',t=>{
  const game=mineGame(t),mine=game.goldshaft,p=game.powder;
  const i=122+157*mineWidth;
  assert.ok(p.grab({x:121.5,y:158.8},east));
  const barrel=p.carried,deep=mine.stopDepth(6);
  mine.stations.add(deep);
  game.player.setTranslation({x:115.5,y:176.81},true);
  for(let i=0;i<32;i++)game.step(0);
  assert.ok(mine.ride(game,deep));
  assert.equal(p.carried,barrel);
  assert.ok(Math.abs(barrel.y-game.player.translation().y)<1);
  p.release(game.player.translation(),east,false);
  const save=mine.save(game);
  const restored=new Goldshaft(mine.seed,save,mine.cuts);
  const loaded=new Game(mine.seed,restored.level(save));
  t.after(()=>loaded.dispose());
  assert.ok([...loaded.powder.charges.values()].some(c=>c.index<0 && c.x===barrel.x && c.y===barrel.y));
  restored.moveWindow(loaded,0);
  assert.ok(!loaded.powder.charges.has(i),'source did not respawn');
});

test('dynamite needs a surface, switches tools safely and remains stuck through a save',t=>{
  const game=mineGame(t),{powder,goldshaft:mine,cave}=game;
  const item=[...powder.charges.values()].find(c=>c.dynamite && c.y===165.5);
  const start={x:item.x-1,y:item.y+.3};
  assert.ok(powder.grab(start,east));
  assert.ok(!powder.release(start,east),'open air does not light a fuse');
  assert.equal(item.fuse,0);
  assert.ok(powder.release(start,east,false));
  assert.ok(powder.grab(start,east));
  assert.ok(powder.release(start,down));
  assert.ok(item.stuck && item.fuse>2);
  assert.ok(cave.solid[item.stuck.x+item.stuck.y*mineWidth]);
  const save=mine.save(game),loaded=new Goldshaft(1479,save,mine.cuts);
  const resumed=new Game(1479,loaded.level(save));
  t.after(()=>resumed.dispose());
  for(let i=0;i<146;i++)resumed.step(0);
  assert.deepEqual(resumed.blasts.map(b=>b.radius),[5]);
  assert.equal(resumed.cave.solid[item.stuck.x+item.stuck.y*mineWidth],M.Air);
  assert.equal(resumed.cave.solid[Math.floor(item.x)+4+item.stuck.y*mineWidth],M.Air);
});

test('gas pools respect walls and water, warn on torch ignition and burn out permanently',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const {powder,cave}=game,gas=powder.gas;
  const cloud=gas.pockets.find(g=>g.x===153.5);
  assert.ok(cloud.cells.size>15);
  const x=Math.floor(cloud.x),y=Math.floor(cloud.y),w=cave.width;
  for(let j=y-3;j<=y+3;j++){
    cave.solid[x+2+j*w]=M.Bedrock;
    cave.water[x-2+j*w]=1;
  }
  game.player.setTranslation({x:cloud.x,y:cloud.y-.7},true);
  game.torches.placed.push({x:cloud.x,y:cloud.y});
  const fronts=[];
  const tick=()=>gas.step(STEP,game.oil,pos=>fronts.push(pos),game);
  tick();
  assert.ok(cloud.fuse>1);
  const saved=resumeWorld(1479,structuredClone(snapshot(game,1479,10,'hands'))).game;
  t.after(()=>saved.dispose());
  assert.equal(saved.powder.gas.pockets.find(g=>g.id===cloud.id).fuse,cloud.fuse);
  assert.ok([...cloud.cells].every(i=>Math.abs(i%w-x)<2));
  for(let i=0;i<55;i++)tick();
  assert.equal(fronts.length,0);
  for(let i=0;i<48;i++)tick();
  assert.equal(fronts.length,1);
  assert.ok(gas.spent.has(cloud.id));
  const loaded=resumeWorld(1479,structuredClone(snapshot(game,1479,10,'hands'))).game;
  t.after(()=>loaded.dispose());
  assert.ok(!loaded.powder.gas.pockets.some(g=>g.id===cloud.id));
});

test('a blast ignites connected Goldshaft gas with staggered secondary bursts',t=>{
  const game=mineGame(t),{powder,oil}=game;
  const cloud=powder.gas.pockets.find(g=>g.cells.size>22);
  assert.ok(cloud);
  powder.blast(cloud,oil);
  assert.ok(cloud.fuse>0);
  const events=[];
  for(let i=0;i<75;i++)powder.step(STEP,oil,(p,radius)=>events.push({t:i,radius}));
  assert.ok(events.length>=2);
  assert.equal(events[0].radius,3);
  assert.ok(events[1].t>events[0].t);
});
