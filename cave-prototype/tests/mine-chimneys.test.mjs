import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {Game} from '../src/game.ts';
import {Cave,Material as M} from '../src/cave.ts';
await RAPIER.init();

// Start on the upper cache plinth with the ordinary starter pack and shovel.
// From here, only use player controls. Both variants work in either direction.
for(const seed of [0,2,3,4])test('dig out, descend, collect both caches and fly back · seed '+seed,t=>{
  const mine=new Goldshaft(seed),level=mine.level();
  const {axis,top,bottom,from,to,side,plunge,ledges}=mine.chimneys[0];
  assert.equal(plunge,seed===0 || seed===2);
  level.spawn={x:120.5+side*(from-3),y:mine.surface-top+.81};
  const game=new Game(seed,level);
  t.after(()=>game.dispose());
  const x=()=>(game.player.translation().x-120.5)*side;
  const depth=()=>mine.surface+.8-game.player.translation().y;
  function move(goal,jet=()=>false){
    const dir=Math.sign(goal-x());
    for(let i=0;i<600 && !game.dead && dir*(goal-x())>.1;i++)
      game.step(dir*side,{jet:jet(),vertical:game.inWater?1:0});
    assert.ok(dir*(goal-x())<=.1,'stuck at '+x()+' heading to '+goal);
  }
  function rest(){
    for(let i=0;i<550 && !game.dead;i++){
      game.step(0,{vertical:game.inWater?1:0});
      if(game.grounded && game.fuel>=game.maxFuel && Math.abs(game.player.linvel().x)<.05)return;
    }
    assert.fail('could not recharge at '+depth());
  }
  rest();
  for(let i=0;i<180 && x()<from+.5;i++){
    const tile=game.digTarget(side,0,'shovel',true);
    if(tile)game.dig(tile.x,tile.y,'shovel',{x:side,y:0},true);
    game.step(side);
  }
  assert.ok(x()>from && mine.wear.shovel>0);
  if(plunge){
    move(axis-.35);
    for(let i=0;i<210 && !game.inWater;i++)game.step(0);
    assert.ok(game.inWater);
  }else{
    for(let i=0;i<=ledges.length;i++){
      move(axis+(i%2?-2.4:2.4));rest();
      assert.ok(Math.abs(depth()-(ledges[i]??bottom))<.75);
    }
  }
  move(to-3,()=>game.inWater || depth()>bottom-1 && x()<to+10 && x()>to+4);
  rest();
  assert.ok(mine.discoveries.has('grove') && mine.discoveries.has('vents'));
  move(plunge?axis-5.3:axis+(ledges.length%2?-2.4:2.4),()=>depth()>bottom-1 && x()>to+2 && x()<to+9);
  rest();
  if(plunge)move(axis,()=>true);
  for(let n=ledges.length-1;n>=-1;n--){
    const d=n<0?top:ledges[n],goal=n<0?axis-3.5:axis+(n%2?-2.7:2.7);
    for(let i=0;i<120 && depth()>d-.45;i++)game.step(0,{jet:true,vertical:1});
    move(goal,()=>depth()>d-.4);
    rest();
    assert.ok(Math.abs(depth()-d)<1);
  }
  move(from-3);rest();
  assert.equal(game.hearts,game.maxHearts);
  assert.equal(Math.round(depth()),top);
  const save=mine.save(game),fresh=new Goldshaft(seed,save,mine.cuts);
  const restored=fresh.level(save).layout;
  assert.equal(restored.solid[120+side*from+(fresh.surface-top)*w],M.Air);
});

test('both cache entrances clear the rock and the central dive ends in deep water',()=>{
  const kinds=new Set();
  for(let seed=0;seed<12;seed++)for(const offset of [64,256,448,1024]){
    const mine=new Goldshaft(seed);
    mine.offset=offset;
    const {solid,water,lava,height}=mine.level().layout;
    for(const c of mine.chimneys){
      if(mine.surface-c.bottom<8 || mine.surface-c.top>=height-6)continue;
      const tile=(t,d)=>120+c.side*t+(mine.surface-1-d)*w;
      kinds.add(c.name);
      for(const [edge,d] of [[c.from,c.top],[c.to,c.bottom]]){
        for(let t=edge-3;t<=c.axis-4;t++)for(const h of [1,2]){
          const i=tile(t,d-h);
          const seam=t===edge && !(d===c.bottom && c.stair);
          assert.equal(solid[i],seam?M.Clay:M.Air);
          assert.ok(!lava[i]);
        }
      }
      if(!c.plunge)continue;
      for(let d=c.top;d<c.bottom+5;d++)for(let u=-1;u<=1;u++){
        const i=tile(c.axis+u,d);
        assert.equal(solid[i],M.Air);
        if(d>=c.bottom)assert.ok(water[i]>.5);
      }
    }
  }
  assert.equal(kinds.size,2);
});

test('existing mines get new connections only below their explored terrain',t=>{
  const mine=new Goldshaft(0),game=new Game(0,mine.level());
  t.after(()=>game.dispose());
  const save={...mine.save(game),best:120,chimneysFrom:undefined};
  const legacy=new Goldshaft(0,save);
  const cave=new Cave(0,legacy.level(save).layout);
  assert.ok(!legacy.chimneys.some(c=>c.top<160));
  for(let offset=64;offset<=1024;offset+=64){
    legacy.shift(cave,offset);
    if(legacy.chimneys.length){
      assert.ok(legacy.chimneys.every(c=>c.top>save.best));
      return;
    }
  }
  assert.fail('no new passages');
});
