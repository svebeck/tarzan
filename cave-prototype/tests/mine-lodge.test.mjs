import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,anvilX,boardX,cottageX} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';
await RAPIER.init();

function start(t,seed=1479,save){
  const mine=new Goldshaft(seed,save);
  const game=new Game(seed,mine.level(save));
  t.after(()=>game.dispose());
  for(let n=0;n<10;n++)game.step(0);
  return {mine,game,board:mine.lodge};
}

function walk(game,x){
  const direction=game.player.translation().x<x?1:-1;
  for(let n=0;n<800 && direction*(x-game.player.translation().x)>.45;n++)game.step(direction);
  for(let n=0;n<30;n++)game.step(0);
  assert.ok(Math.abs(game.player.translation().x-x)<1);
}

function ore(game,count,depth){
  const p=game.player.translation(),mine=game.goldshaft;
  for(let n=0;n<count;n++)mine.looseOre.push({...p,vx:0,vy:0,age:1,depth,gold:3,gem:0});
  mine.stepOre(game.cave,p,STEP);
}

function guardians(mine,total){
  for(let n=0;n<total;n++){
    const {x,floor,guardian,side}=mine.lair(n);
    mine.defeated({boss:true,spawnPoint:{x:x+.5,y:floor,warden:guardian.style,arenaSide:side}});
  }
}

test('return bonus rewards full trips and stays bounded even at extreme depths',t=>{
  const {game,mine,board}=start(t);
  walk(game,boardX);
  assert.ok(board.accept(game));
  walk(game,anvilX);
  ore(game,1,6000);
  assert.equal(mine.bonus,96);
  ore(game,1,649);
  assert.equal(mine.bonus,96);
  ore(game,2,650);
  assert.equal(mine.bonus,120);
  const save=mine.save(game);
  const reloaded=new Goldshaft(mine.seed,save);
  assert.equal(reloaded.bonus,120);
  reloaded.rescue();
  assert.equal(reloaded.lostBonus,120);
  assert.equal(reloaded.lodge.deepOre,0);
  assert.equal(reloaded.lodge.progress,4);
  ore(game,20,60000);
  assert.equal(mine.bonus,192);
  assert.equal(board.ready,true);
  const before=mine.gold;
  game.step(0);
  assert.equal(mine.gold,before+192);
  assert.equal(board.orders,0);
  assert.equal(board.claim(game),false);
  assert.equal(board.deepOre,0);
  assert.equal(mine.bonus,0);
  walk(game,boardX);
  assert.ok(board.claim(game));
  assert.ok(!board.claim(game));
  assert.equal(board.orders,1);
  assert.equal(mine.gold,before+204);
});

test('each mine gets a seeded rotation with a mineral alternative at every depth',()=>{
  const paths=new Set();
  for(let seed=0;seed<8;seed++){
    const mine=new Goldshaft(seed),board=mine.lodge;
    const game={goldshaft:mine,grounded:true,player:{translation:()=>({...mine.home(),x:boardX})}};
    const routes=[];
    for(let i=0;i<101;i++){
      assert.ok(board.accept(game));
      const target=board.target;
      assert.equal(target,50+84*i);
      routes.push(board.route);
      if(i<2)assert.notEqual(board.route,'contract');
      board.credit(board.route,target-1);
      assert.equal(board.progress,0);
      if(i%2)board.credit(board.route,target);
      else for(let j=0;j<board.quota;j++)board.credit('ore',target);
      assert.ok(board.ready);
      const before=mine.gold;
      assert.ok(board.claim(game));
      assert.equal(mine.gold-before,Math.min(100,12+i*4));
      assert.equal(board.claim(game),false);
    }
    for(let i=2;i<routes.length;i+=3)assert.equal(new Set(routes.slice(i,i+3)).size,3);
    paths.add(routes.join('/'));
  }
  assert.ok(paths.size>1);
});

test('newly opened caches and guardian chests give their matching order credit once',t=>{
  const {mine,game,board}=start(t);
  walk(game,boardX);
  assert.ok(board.accept(game));
  const cache=mine.caches.find(c=>mine.surface-c.y>=50);
  guardians(mine,1);
  const chest=mine.trophies[0];
  const claim=()=>{
    if(board.route==='guardian')mine.openChest(chest);
    else mine.collect(cache);
  };
  claim();
  assert.equal(board.ready,true);
  const save=mine.save(game);
  const resumed=start(t,mine.seed,save);
  assert.equal(resumed.board.ready,true);
  assert.equal(resumed.mine.gold,save.gold);
  assert.ok(resumed.board.claim(resumed.game));
  assert.equal(resumed.board.orders,1);
  assert.equal(resumed.mine.gold,save.gold+12);
  assert.equal(resumed.board.progress,0);
  assert.ok(!resumed.mine.openChest(chest) || board.route==='cache');
  assert.equal(resumed.board.progress,0);
});

test('workshop protects armour, requires surface and charges each rank once',t=>{
  const {mine,game,board}=start(t);
  walk(game,anvilX);
  guardians(mine,6);
  mine.best=650;
  mine.gold=1000;
  assert.equal(mine.spareCores,0);
  assert.ok(!board.buy('bits',game));
  assert.ok(!board.buy('sell',game));
  guardians(mine,11);
  assert.equal(mine.gold,1015,'five new victories pay three coins each');
  mine.gold=1000;
  assert.equal(mine.spareCores,5);
  game.player.setTranslation({x:120,y:mine.surface-6},true);
  assert.ok(!board.buy('bits',game));
  game.player.setTranslation(mine.home(),true);
  assert.ok(!board.buy('bits',game));
  walk(game,anvilX);
  assert.ok(board.buy('bits',game));
  assert.ok(!board.buy('bits',game));
  assert.equal(mine.gold,900);
  mine.wearTool('drill',59);
  assert.ok(!mine.drillBroken);
  mine.wearTool('drill');
  assert.ok(mine.drillBroken);
  assert.ok(board.buy('tank',game));
  assert.equal(mine.reserve,13.5);
  assert.ok(board.buy('coil',game));
  assert.equal(mine.oreReach,1.65);
  assert.ok(board.buy('sell',game));
  assert.equal(mine.gold,800);
  assert.equal(mine.cores,7);
  mine.protection=5;
  assert.equal(mine.cores,1);
  const save=mine.save(game);
  const resumed=start(t,mine.seed,save);
  assert.equal(resumed.mine.spareCores,1);
  assert.equal(resumed.mine.cores,1);
  assert.equal(resumed.mine.reserveLimit,13.5);
  assert.deepEqual(resumed.board.ranks,{bits:1,tank:1,coil:1});
  assert.ok(resumed.board.buy('sell',resumed.game));
  assert.ok(!resumed.board.buy('sell',resumed.game));
  assert.equal(resumed.mine.gold,900);
});

test('workshop limits and personal bests survive saves without carrying gear or gold into a fresh mine',t=>{
  const {mine,game,board}=start(t);
  walk(game,anvilX);
  mine.best=1530;
  guardians(mine,12);
  for(const price of [100,175,275,400,550]){
    mine.gold=price-1;
    assert.ok(!board.buy('tank',game));
    mine.gold++;
    assert.ok(board.buy('tank',game));
    assert.equal(mine.gold,0);
  }
  assert.equal(mine.reserveLimit,49.5);
  mine.gold=5000;
  assert.ok(!board.buy('tank',game));
  walk(game,boardX);
  assert.ok(board.accept(game));
  board.credit(board.route,100);
  assert.ok(board.claim(game));
  const fresh=new Goldshaft(765);
  fresh.lodge.previous=board.records(mine);
  assert.equal(fresh.lodge.orders,0);
  assert.equal(fresh.reserveLimit,4.5);
  assert.equal(fresh.gold,0);
  const save=mine.save(game);
  delete save.lodge;
  const legacy=new Goldshaft(mine.seed,save);
  assert.equal(legacy.lodge.records(legacy).depth,1530);
  assert.equal(legacy.lodge.orders,0);
  assert.equal(legacy.spareCores,6);
  assert.equal(fresh.lodge.records(fresh).orders,1);
});

test('walking through the settlement in either direction keeps surface interactions distinct',t=>{
  const {game,mine,board}=start(t);
  for(const [x,site] of [[anvilX,'smith'],[boardX,'board'],[cottageX-1,'cottage'],[boardX,'board'],[anvilX,'smith']]){
    walk(game,x);
    assert.equal(mine.surfaceSite(game),site);
    assert.equal(mine.atAnvil(game),site==='smith');
    assert.ok(!mine.stall(game));
  }
  board.credit('ore',100);
  assert.equal(board.progress,0);
  assert.equal(board.accept(game),false);
  walk(game,boardX);
  assert.ok(board.accept(game));
  board.tracked=false;
  board.credit('ore',100);
  const saved=mine.save(game);
  const resumed=start(t,mine.seed,saved);
  assert.equal(resumed.board.tracked,false);
  assert.equal(resumed.board.active,true);
  assert.equal(resumed.board.progress,1);
  delete saved.lodge.active;
  delete saved.lodge.tracked;
  const migrated=new Goldshaft(mine.seed,saved);
  assert.equal(migrated.lodge.active,true);
  assert.equal(migrated.lodge.tracked,true);
});
