import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {firstFold,foldGap} from '../src/mine-crossings.ts';
import {Game,STEP} from '../src/game.ts';
import {equipment,artifacts} from '../src/mine-loadout.ts';
import {mineEquipment} from '../src/mine-equipment.ts';

await RAPIER.init();

function prepared(t){
  const base=new Goldshaft(1479),original=new Game(base.seed,base.level());
  const save=base.save(original);
  original.dispose();
  delete save.loadout;
  save.cleared=equipment.map((_,i)=>{
    const room=base.lair(i);
    return room.x+'/'+room.d;
  });
  save.opened=Array.from({length:9},(_,i)=>'deep/'+(firstFold+(i+1)*foldGap));
  const mine=new Goldshaft(base.seed,save),game=new Game(base.seed,mine.level(save));
  t.after(()=>game.dispose());
  return {mine,game};
}

test('Gear starts hidden and only shows acquired tools and finds',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  assert.equal(mine.hasEquipment(game),false);
  game.owned.add('pickaxe');
  assert.equal(mine.hasEquipment(game),true);
  mine.wear.pickaxe=40;
  const items=mineEquipment(game);
  assert.deepEqual(items.map(item=>item.icon),['pickaxe','shovel','jet']);
  assert.equal(items[0].condition,75);
  mine.wear.pickaxe=160;
  assert.match(mineEquipment(game)[0].text,/anvil/);
});

test('equipment details reflect current bonuses without changing the loadout',t=>{
  const {game,mine}=prepared(t);
  const stats=icon=>Object.fromEntries(mineEquipment(game).find(item=>item.icon===icon).stats);
  assert.equal(mineEquipment(game).filter(entry=>entry.find).length,8);
  assert.equal(stats('jet').Flight,'3 s');
  mine.equip('gloves');
  mine.equip('pearl');
  // The prepared save also has the permanent 15% sand cavern bonus.
  assert.equal(stats('shovel')['Swing speed'],'144%');
  mine.equip('turbine');
  assert.equal(stats('jet').Flight,'4 s');
  assert.equal(stats('shovel')['Swing speed'],'115%');
  assert.deepEqual(mine.loadout,{equipment:'turbine',artifact:'pearl'});
});

test('a first reservoir cache adds the Pearl alongside its existing rewards',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const cache=mine.caches.find(c=>c.cavern==='lake');
  assert.ok(cache);
  assert.equal(mine.equip('pearl'),false);
  assert.equal(mine.hasLoadout,false);
  mine.collect(cache);
  assert.equal(mine.hasEquipment(game),true);
  assert.deepEqual(mineEquipment(game).filter(item=>item.find).map(item=>item.icon),['pearl']);
  assert.equal(mine.hasLoadout,true);
  assert.equal(mine.newFind.id,'pearl');
  assert.match(mine.notice,/Permanent .*Air/);
  assert.equal(mine.gold,cache.gold);
  assert.deepEqual(mine.loadout,{});
  assert.equal(mine.equip('pearl'),true);
  assert.equal(mine.equip('magnet'),false);
  assert.equal(mine.loadout.artifact,'pearl');
  const save=mine.save(game);
  save.loadout={equipment:'plate',artifact:'prism'};
  assert.ok(new Goldshaft(mine.seed,save).hasLoadout);
  assert.deepEqual(new Goldshaft(mine.seed,save).loadout,{});
});

test('legacy chests unlock both columns and selected items persist independently',t=>{
  const {mine,game}=prepared(t);
  for(const item of [...equipment,...artifacts])assert.ok(mine.owns(item),item.id);
  assert.deepEqual(mine.loadout,{});
  mine.equip('chuck');
  mine.equip('prism');
  mine.equip('gloves');
  mine.rescue();
  const save=mine.save(game);
  mine.equip('gloves');
  assert.equal(mine.loadout.equipment,undefined);
  assert.equal(mine.loadout.artifact,'prism');
  const restored=new Goldshaft(mine.seed,JSON.parse(JSON.stringify(save)));
  assert.deepEqual(restored.loadout,{equipment:'gloves',artifact:'prism'});
  assert.equal(restored.newFind,undefined);
});

test('equipment changes swing rate, heat, fuel and recoil only while worn',t=>{
  const {mine,game}=prepared(t);
  const shovel=game.swingRate('shovel'),pick=game.swingRate('pickaxe'),heat=mine.drillHeatFactor;
  mine.equip('gloves');
  assert.equal(game.swingRate('shovel'),shovel*1.25);
  assert.equal(game.swingRate('pickaxe'),pick*1.25);
  mine.equip('chuck');
  assert.equal(game.swingRate('pickaxe'),pick);
  assert.equal(mine.drillHeatFactor,heat*.65);
  mine.equip('turbine');
  assert.equal(mine.drillHeatFactor,heat);
  game.player.setTranslation({x:120.5,y:mine.surface+6},true);
  const before=game.fuel;
  game.step(0,{jet:true});
  assert.ok(Math.abs(before-game.fuel-STEP*.75)<1e-6);
  game.knockBack('bite',1);
  const velocity=game.player.linvel();
  mine.equip('plate');
  game.knockBack('bite',1);
  assert.equal(game.player.linvel().x,velocity.x/2);
  assert.equal(game.player.linvel().y,velocity.y/2);
});

test('the Pearl halves underwater oxygen cost and swapping to the Prism restores it',t=>{
  const {mine,game}=prepared(t);
  const cost=()=>{
    game.oxygen=10;
    game.updateHazards(game.player.translation(),{x:0,y:0},true,null,0);
    return 10-game.oxygen;
  };
  mine.equip('pearl');
  assert.ok(Math.abs(cost()-STEP*.5)<1e-6);
  mine.equip('prism');
  assert.ok(Math.abs(cost()-STEP)<1e-6);
});

test('Lodestone cannot reach through rock and the Penny pays once per collected drop',t=>{
  const {mine,game}=prepared(t);
  const y=mine.surface+4,wall=121+y*w;
  const drop={x:120.5,y:y+.5,vx:0,vy:0,age:.5,gold:3,depth:20,gem:0};
  const p={x:123,y:drop.y};
  mine.looseOre.push({...drop});
  mine.stepOre(game.cave,p,STEP);
  assert.equal(mine.gold,0);
  mine.equip('magnet');
  game.cave.solid[wall]=1;
  mine.stepOre(game.cave,p,STEP);
  assert.equal(mine.gold,0);
  game.cave.solid[wall]=0;
  mine.stepOre(game.cave,p,STEP);
  assert.equal(mine.gold,3);
  mine.equip('coin');
  mine.looseOre.push({...drop});
  mine.stepOre(game.cave,p,STEP);
  assert.equal(mine.gold,3);
  mine.stepOre(game.cave,drop,STEP);
  mine.stepOre(game.cave,drop,STEP);
  assert.equal(mine.gold,7);
});
