import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w,mineHeight} from '../src/goldshaft.ts';
import {Game} from '../src/game.ts';
import {traderX,flaskAt} from '../src/mine-trade.ts';
import {Cave,Material as M} from '../src/cave.ts';
await RAPIER.init();

function visit(kind,seed=1479){
  const mine=new Goldshaft(seed);
  mine.offset=128+64*kind;
  const level=mine.level();
  const r=mine.ruins.find(r=>r.d===151+84*kind);
  const cell=(u,h)=>r.x(u)+(r.landing+h)*w;
  return {mine,level,r,cell};
}

test('ruins have a two-tile route from the dry stairs and leave both exits open',()=>{
  const plans=new Set(),sides=new Set();
  for(let seed=0;seed<12;seed++)for(const offset of [128,320,896]){
    const mine=new Goldshaft(seed);
    mine.offset=offset;
    const {layout:{solid,water,lava}}=mine.level();
    for(const r of mine.ruins){
      if(r.flow.top>=mineHeight || r.flow.bottom<0)continue;
      plans.add([r.kind,r.mid,r.drop,r.width].join('/'));
      sides.add(r.side);
      assert.ok(r.flow.left>0 && r.flow.right<w-1);
      const start=r.x(-4)+r.landing*w;
      const end=r.x(r.width-3)+(r.landing+r.cache)*w;
      const clear=i=>!solid[i] && !solid[i+w] && !lava[i] && !lava[i+w];
      assert.ok(clear(start) && clear(end));
      const bank=traderX(r,{width:w,height:mineHeight,solid,water,lava});
      assert.ok(bank!==undefined);
      if(r.kind==='temple'){
        const flask=flaskAt(r);
        assert.ok(clear(Math.floor(flask.x)+flask.y*w));
      }
      if(r.kind==='temple'){
        for(const u of [r.mid+8,r.mid+9])for(let h=0;h>-r.drop+1;h--)assert.ok(clear(r.x(u)+(r.landing+h)*w));
      }
      const seen=new Set([start]);
      for(const i of seen)for(const j of [i-w,i+w,i+1,i-1]){
        const u=(j%w-r.x(0))*r.side,h=Math.floor(j/w)-r.landing;
        if(u>=-4 && u<r.width && h>=-r.drop-1 && h<9 && clear(j))seen.add(j);
      }
      assert.ok(seen.has(end),r.name+' at '+r.d+' seed '+seed);
      assert.equal(!!water[end],r.kind==='temple');
      assert.ok(mine.caches.some(c=>c.id===r.id));
    }
  }
  assert.ok(plans.size>32 && sides.size===2);
});

// Local starts on the adjoining staircase. Use the actual player, default
// kit, flight reserve, oxygen and damage on both legs of each trip.
for(const [kind,name] of ['Abandoned Mineshaft','Dwarven Forge','Sunken Temple'].entries()){
  test(name+' · reach the cache, return, stream out and restore',t=>{
    const {mine,level,r}=visit(kind);
    const {x,mid:m,landing,side,drop}=r;
    assert.equal(r.name,name);
    assert.deepEqual(mine.cavernLog(),[]);
    level.spawn={x:x(-3)+.5,y:landing+.81};
    const game=new Game(mine.seed,level);
    t.after(()=>game.dispose());
    if(kind===1)mine.wearTool('shovel',12);
    const reveals=[];
    mine.onTreasure=(_p,_gem,_source,site)=>{if(site)reveals.push(site.id);};
    const u=()=>(game.player.translation().x-x(0)-.5)*side;
    const h=()=>game.player.translation().y-landing;
    let refilled=false,dived=false;
    for(let i=0;i<3200;i++){
      if(kind===2 && !mine.trade.active && mine.trade.nearby(game)){
        assert.ok(mine.trade.sign(game,r));
      }
      const back=mine.opened.has(r.id);
      if(back && u()<-2)break;
      let dir=back?-1:1,jet=false,vertical=0;
      if(kind===0){
        if(!back){
          if(u()>=m-.2 && h()>-drop+1.5)dir=0;
          jet=h()<-drop+4 && h()>-drop+2 && game.player.linvel().y<-4;
        }else if(u()<=m+.4 && u()>m-4 && h()<1.6){
          dir=0;jet=true;
        }
      }else if(kind===1)jet=h()<4;
      else{
        if(game.oxygen<game.maxOxygen-2)dived=true;
        if(dived && game.oxygen>game.maxOxygen-1 && Math.abs(u()-m)<5)refilled=true;
        const v=back?2*m-u():u();
        if(v>4 && v<m+9)vertical=Math.abs(v-m)<3 ? 1 : -1;
        if(v>=m+9){
          vertical=back || h()<-4 ? 1 : 0;
          jet=back && h()<1;
        }
      }
      game.step(dir*side,{vertical,jet});
    }
    assert.ok(mine.opened.has(r.id) && u()<-2,'u='+u()+' h='+h()+' '+mine.notice);
    assert.deepEqual(reveals,[r.id]);
    assert.equal(game.hearts,game.maxHearts);
    if(!kind)assert.ok(mine.repairKit);
    if(kind===1)assert.equal(mine.wear.shovel,0);
    if(kind===2){
      assert.ok(refilled && mine.gold>=90);
      assert.ok(mine.trade.ready);
    }
    const save=mine.save(game);
    const restored=new Goldshaft(mine.seed,save,mine.cuts);
    const layout=restored.level(save).layout;
    assert.ok(!restored.caches.some(c=>c.id===r.id));
    assert.ok(restored.cavernLog().some(site=>site.claimed && site.name===r.name));
    const offset=mine.offset;
    mine.shift(game.cave,offset+512);
    mine.shift(game.cave,offset);
    for(const key of ['solid','water','lava'])assert.deepEqual(game.cave[key],layout[key]);
  });
}

test('the buried haul road can be opened from the lower stair with a shovel',()=>{
  const {mine,level,r,cell}=visit(0);
  const cave=new Cave(mine.seed,level.layout);
  for(const u of [-1,0])for(const h of [-9,-8]){
    const start=r.x(u-1)+.5;
    assert.equal(cave.solid[cell(u,h)],M.Clay);
    for(let i=0;i<4;i++)cave.dig(r.x(u),r.landing+h,start,r.landing-8.2,'shovel');
    assert.equal(cave.solid[cell(u,h)],M.Air);
  }
  const packed=mine.caches.find(c=>c.id===r.id);
  mine.repairKit=true;
  const stock=mine.torchStock;
  mine.collect(packed);
  mine.collect(packed);
  assert.ok(mine.repairKit && mine.torchStock===stock+4);
});

test('the crypt stays dry until the clay drain is mined and stays flooded after reload',t=>{
  const {mine,level,r,cell}=visit(2);
  const game=new Game(mine.seed,level),{cave}=game;
  t.after(()=>game.dispose());
  const {mid,drop,landing}=r,drain=landing-drop-2;
  const flow=()=>{for(let i=0;i<220;i++)cave.flow(undefined,undefined,r.flow);};
  flow();
  assert.equal(cave.water[cell(mid,-15)],0);
  const x=r.x(mid);
  for(let i=0;i<4;i++)cave.dig(x,drain,x+.5,drain+1.8,'shovel');
  flow();
  assert.ok(cave.water[cell(mid,-15)]>.5);
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts).level(save).layout;
  assert.equal(loaded.solid[cell(mid,-drop-2)],M.Air);
  assert.equal(loaded.water[cell(mid,-15)],cave.water[cell(mid,-15)]);
});

test('old saves keep the terrain they have explored',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const save={...mine.save(game),best:250,offset:192,ruinsFrom:undefined};
  const old=new Goldshaft(mine.seed,save);
  old.level(save);
  assert.deepEqual(old.ruins.map(r=>r.kind),['temple']);
});

test('the restored hoist can be climbed, paused, descended and jumped off without fuel',t=>{
  const {mine,level,r}=visit(0);
  const {x,bottom,top}=r.hoist;
  level.spawn={x,y:bottom+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  for(let i=0;i<15;i++)game.step(0,{vertical:1});
  assert.ok(!game.climbing);
  mine.collect(r.station);
  const fuel=game.fuel;
  for(let i=0;i<45;i++)game.step(0,{vertical:1});
  assert.ok(game.climbing);
  const y=game.player.translation().y;
  for(let i=0;i<20;i++)game.step(0);
  assert.ok(Math.abs(game.player.translation().y-y)<.02);
  for(let i=0;i<20;i++)game.step(0,{vertical:-1});
  assert.ok(game.player.translation().y<y-2);
  for(let i=0;i<115;i++)game.step(0,{vertical:1});
  assert.ok(game.player.translation().y>=top);
  assert.equal(game.fuel,fuel);
  game.jump();
  for(let i=0;i<65 && !game.grounded;i++)game.step(-r.side);
  assert.ok(!game.climbing && game.grounded && game.player.translation().y>r.landing);
  assert.equal(mine.cavernLog().find(s=>s.kind==='mine').x,x);
});

test('a claimed forge works as an anvil after loading and charges the lodge prices',t=>{
  const {mine,level,r}=visit(1);
  level.spawn={x:r.station.x,y:r.station.y+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  assert.equal(mine.restored(r),false);
  mine.wearTool('shovel',4);
  for(let i=0;i<6;i++)game.step(0);
  assert.ok(mine.restored(r) && !mine.wear.shovel);
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  const resumed=new Game(mine.seed,loaded.level(save));
  t.after(()=>resumed.dispose());
  for(let i=0;i<6;i++)resumed.step(0);
  assert.equal(loaded.anvilName(resumed),'Dwarven Forge');
  loaded.wearTool('shovel',6);
  const before=loaded.gold,price=loaded.repairQuote('all').price;
  assert.ok(loaded.repair(resumed,'all'));
  assert.equal(loaded.gold,before-price);
  assert.ok(loaded.buyRepairKit(resumed) && !loaded.buyRepairKit(resumed));
  assert.equal(loaded.wear.shovel,0);
  for(let i=0;i<25;i++)resumed.step(-r.side);
  assert.ok(!loaded.atAnvil(resumed));
});

test('the temple spring gives air and life only within its submerged column',t=>{
  const {mine,level,r}=visit(2);
  level.spawn={x:r.station.x,y:r.station.y+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  assert.ok(!mine.springAt(game.cave,level.spawn));
  game.hearts=1;game.oxygen=1;
  for(let i=0;i<130;i++)game.step(0);
  assert.equal(game.hearts,game.maxHearts);
  assert.ok(game.oxygen>1 && game.inWater);
  assert.ok(!mine.springAt(game.cave,{...level.spawn,x:level.spawn.x-2*r.side}));
  const source=Math.floor(level.spawn.x)+r.station.y*w;
  game.cave.swamp[source]=game.cave.water[source];
  assert.ok(!mine.springAt(game.cave,level.spawn));
  game.cave.swamp[source]=game.cave.water[source]=0;
  assert.ok(!mine.springAt(game.cave,level.spawn));
});
