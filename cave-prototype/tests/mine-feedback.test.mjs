import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {MineFeedback} from '../src/mine-feedback.ts';
import {Goldshaft,counter} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';

await RAPIER.init();

test('one depth record per descent, with a combined celebration at the hundred',()=>{
  const f=new MineFeedback();
  f.depth(0,1);
  f.depth(1,99);
  assert.equal(f.next(),undefined);
  f.returnHome(99);
  f.depth(99,100);
  assert.deepEqual(f.next(),{kind:'milestone',text:'New record · 100 m'});
  f.depth(100,101);
  assert.equal(f.next(),undefined);
  const loaded=new MineFeedback(101,f.save());
  loaded.depth(101,102);
  assert.equal(loaded.next(),undefined);
  loaded.depth(102,202);
  assert.deepEqual(loaded.next(),{kind:'milestone',text:'200 m'});
  loaded.reset(202);
  loaded.depth(202,203);
  assert.equal(loaded.next().kind,'record');
});

test('warnings interrupt, other messages wait, contract updates coalesce',()=>{
  const f=new MineFeedback(70);
  f.contract('1/3',false);
  f.contract('2/3',false);
  f.contract('2/3',false);
  f.area('Sunken Temple');
  f.post('warning','Tremor');
  assert.equal(f.next(true).text,'Tremor');
  assert.equal(f.next(true),undefined);
  f.contract('Ready',true);
  assert.equal(f.next().text,'Ready');
  assert.equal(f.next().text,'Sunken Temple');
  f.area('Sunken Temple');
  assert.equal(f.next(),undefined);
  f.post('notice','old message');
  f.reset(70);
  f.area('Sunken Temple');
  assert.equal(f.next(),undefined);
});

test('low health alerts have a cooldown, speed up at half a heart and stop on death',()=>{
  const f=new MineFeedback();
  assert.ok(f.heartbeat(0,1));
  assert.ok(!f.heartbeat(4,1));
  assert.ok(f.heartbeat(5,1));
  assert.ok(f.heartbeat(6,.5));
  assert.ok(!f.heartbeat(8,.5));
  assert.ok(f.heartbeat(9,.5));
  assert.ok(!f.heartbeat(11,0));
  assert.ok(!f.heartbeat(12,2));
  assert.ok(f.heartbeat(13,1));
});

test('gold silently flies to the HUD and first finds survive loading without hiding repair warnings',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const collected=[];
  mine.onTreasure=(_,gem)=>collected.push(gem);
  function collect(m,gem){
    const p=game.player.translation();
    m.looseOre.push({...p,vx:0,vy:0,age:.5,gold:3,depth:0,gem});
    m.stepOre(game.cave,p,STEP);
  }
  collect(mine,0);
  assert.ok(!mine.notice);
  mine.wearTool('shovel',mine.lifetime('shovel'));
  collect(mine,1);
  collect(mine,1);
  assert.match(mine.notice,/dull/);
  assert.deepEqual(collected,[0,1,1]);
  assert.match(mine.feedback.next().text,/Amethyst/);
  assert.equal(mine.feedback.next(),undefined);
  const restored=new Goldshaft(mine.seed,mine.save(game));
  collect(restored,1);
  assert.equal(restored.gold,mine.gold+3);
  assert.ok(!restored.notice);
  assert.equal(restored.feedback.next(),undefined);
});

test('new stock sparkles until visiting the corresponding stand',t=>{
  const m=new Goldshaft(1479),game=new Game(m.seed,m.level());
  t.after(()=>game.dispose());
  game.owned.add('pickaxe');
  const stall=counter.find(s=>s.stock[0].depth>0 && s.kind!=='rails' && s.kind!=='cart');
  m.follow(game,{x:100,y:m.surface+.8-stall.stock[0].depth});
  assert.ok(m.newStock.has(stall.x));
  assert.ok(new Goldshaft(m.seed,m.save(game)).newStock.has(stall.x));
  game.grounded=true;
  m.follow(game,{x:stall.x,y:m.surface+.8});
  assert.ok(!m.newStock.has(stall.x));
  assert.ok(!new Goldshaft(m.seed,m.save(game)).newStock.has(stall.x));
});
