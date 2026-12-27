import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';
import {traders,traderX} from '../src/mine-trade.ts';
import {railY} from '../src/mine-carts.ts';
await RAPIER.init();

function visit(t,index,seed=1479){
  const mine=new Goldshaft(seed);
  mine.offset=128+64*index;
  const level=mine.level();
  const r=mine.ruins.find(r=>r.d===151+84*index);
  level.spawn={x:r.x(0)+.5-r.side,y:r.landing+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  for(let i=0;i<5;i++)game.step(0);
  assert.equal(mine.trade.nearby(game),r);
  return {mine,game,r,market:mine.trade};
}

test('ruin merchants only sell their own stock in person and do not waste a purchase',t=>{
  for(let i=0;i<3;i++){
    const {mine,game,r,market}=visit(t,i);
    assert.ok(!market.buy(game,r,traders[r.kind].stock[0]));
    mine.gold=100;
    if(i===0){
      assert.ok(!market.buy(game,r,'soup'));
      assert.ok(market.buy(game,r,'rails'));
      assert.ok(market.buy(game,r,'cart'));
      assert.equal(mine.carts.railStock,10);
      assert.equal(mine.carts.cartStock,1);
      assert.equal(mine.gold,86);
    }else if(i===1){
      assert.ok(market.buy(game,r,'kit'));
      assert.ok(!market.buy(game,r,'kit'));
      assert.ok(market.buy(game,r,'lights'));
      assert.equal(mine.torchStock,7);
      assert.equal(mine.gold,80);
    }else{
      assert.ok(!market.buy(game,r,'soup'));
      assert.ok(!market.buy(game,r,'fuel'));
      game.hearts--;mine.reserve=0;
      assert.ok(market.buy(game,r,'soup'));
      assert.ok(market.buy(game,r,'fuel'));
      assert.equal(game.hearts,game.maxHearts);
      assert.equal(mine.reserve,mine.reserveLimit);
      assert.equal(mine.gold,85);
    }
    const before=mine.gold;
    game.player.setTranslation(mine.home(),true);
    assert.ok(!market.buy(game,r,traders[r.kind].stock[0]));
    assert.ok(!market.sign(game,r));
    assert.equal(mine.gold,before);
  }
});

test('the smith pays once for three collected drops, including after rescue and reload',t=>{
  const {mine,game,r,market}=visit(t,1);
  assert.ok(market.sign(game,r));
  assert.ok(!market.sign(game,r));
  assert.ok(!market.claim(game,r));
  const p=game.player.translation();
  const drop={x:p.x,y:p.y,vx:0,vy:0,depth:240,age:.5,gold:3,gem:0};
  mine.looseOre.push({...drop},{...drop});
  mine.stepOre(game.cave,p,STEP);
  assert.equal(market.active.progress,2);
  mine.rescue();
  const save=mine.save(game);
  assert.ok(market.cancel(game));
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  const resumed=new Game(loaded.seed,loaded.level(save));
  t.after(()=>resumed.dispose());
  const forge=loaded.ruins.find(room=>room.id===r.id);
  assert.equal(loaded.trade.active.progress,2);
  assert.equal(loaded.cavernLog()[0].name,'Bruna');
  loaded.looseOre.push({...drop});
  for(let i=0;i<5;i++)resumed.step(0);
  assert.ok(loaded.trade.ready);
  const gold=loaded.gold;
  assert.ok(loaded.trade.claim(resumed,forge));
  assert.equal(loaded.gold,gold+traders.forge.pay);
  assert.ok(!loaded.trade.claim(resumed,forge));
  assert.ok(!loaded.trade.sign(resumed,forge));
  assert.ok(new Goldshaft(loaded.seed,loaded.save(resumed)).trade.paid.has(r.id));
});

test('another trader can forward a completed job without losing their own contract',t=>{
  const {market,mine,game,r}=visit(t,0);
  const [forge]=mine.ruins.filter(room=>room.kind==='forge');
  game.player.setTranslation({x:forge.x(0)+.5,y:forge.landing+.81},true);
  for(let i=0;i<5;i++)game.step(0);
  assert.equal(market.nearby(game)?.id,forge.id);
  assert.ok(market.sign(game,market.nearby(game)));
  for(let i=0;i<3;i++)market.sample(mine);
  const landing=mine.surface-r.d-r.step;
  game.player.setTranslation({x:r.x(0)+.5,y:landing+.81},true);
  for(let i=0;i<5;i++)game.step(0);
  const broker=market.nearby(game);
  assert.equal(broker?.id,r.id);
  assert.ok(market.claim(game,broker));
  assert.equal(mine.gold,traders.forge.pay-3);
  assert.ok(market.paid.has(forge.id));
  assert.ok(market.sign(game,broker));
  assert.ok(!market.claim(game,broker));
});

test('freight loads on the lower line only, then rides back after a mid-job save',t=>{
  for(const seed of [0,1479,23,456]){
    const {mine,game,r,market}=visit(t,0,seed);
    assert.ok(market.sign(game,r));
    const cart=mine.carts.tracks.find(c=>c.id===market.active.track);
    assert.ok(cart);
    const far=r.side>0?cart.right:cart.left;
    market.step(mine,{x:far,y:cart.floor+1});
    assert.equal(market.active.progress,0);
    game.player.setTranslation({x:cart.x,y:railY(cart,cart.x)+.85},true);
    assert.ok(mine.carts.use(game));
    for(let i=0;i<300 && !market.active.progress;i++)game.step(r.side);
    assert.equal(market.active.progress,1);
    const save=mine.save(game);
    const loaded=new Goldshaft(mine.seed,save,mine.cuts);
    const resumed=new Game(loaded.seed,loaded.level(save));
    t.after(()=>resumed.dispose());
    assert.equal(loaded.trade.active.progress,1);
    assert.equal(loaded.carts.riding?.id,cart.id);
    for(let i=0;i<300 && !loaded.trade.ready;i++)resumed.step(-r.side);
    assert.ok(loaded.trade.ready);
    assert.ok(!loaded.trade.claim(resumed,r));
    loaded.carts.release();
    const room=loaded.ruins.find(site=>site.id===r.id);
    resumed.player.setTranslation({x:traderX(room,resumed.cave),y:room.landing+.81},true);
    resumed.player.setLinvel({x:0,y:0},true);
    for(let i=0;i<6;i++)resumed.step(0);
    assert.ok(loaded.trade.claim(resumed,room));
  }
});
