import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,counter,mineWidth as w,mineHeight,bandHeight} from '../src/goldshaft.ts';
import {Cave,Material as M} from '../src/cave.ts';
import {Game} from '../src/game.ts';
await RAPIER.init();

test('from the lodge, take the dry descent to the Glowcap landing and loop back through the reservoir',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  assert.deepEqual(mine.cavernLog(),[]);
  const {side,d,dry,far,outlet}=mine.faults[0];
  const pos=()=>game.player.translation(),x=()=>(pos().x-120.5)*side,depth=()=>mine.surface+.8-pos().y;
  function until(done,step=()=>game.step(0),limit=3000){
    for(let i=0;i<limit && !done() && !game.dead;i++)step();
    assert.ok(done() && !game.dead,JSON.stringify({x:x(),depth:depth(),fuel:game.fuel,hp:game.hearts}));
  }
  function move(goal,controls=()=>({})){
    const dir=Math.sign(goal-x());
    until(()=>dir*(x()-goal)>=0,()=>game.step(dir*side,controls()));
  }
  function rest(){
    until(()=>game.grounded && game.fuel>=game.maxFuel && Math.abs(game.player.linvel().x)<.02);
  }
  function dig(check,tool='pickaxe'){
    until(check,()=>{
      const p=game.digTarget(0,-1,tool,true);
      if(p)game.dig(p.x,p.y,tool,{x:0,y:-1},true);
      game.step(0,{vertical:-1});
    },10000);
  }
  function cross(goal){
    move(goal,()=>{
      const v=game.player.linvel();
      const stuck=game.grounded && Math.abs(v.x)<.25;
      const overDrop=Math.abs(x())<3.6 && depth()>d+28.6;
      const climbing=!game.grounded && v.y>0 && depth()>d+23 && Math.abs(x())>22;
      return {jet:stuck || overDrop || v.y<-9 || climbing};
    });
    rest();
  }
  function riseTo(at,h){
    until(()=>depth()<=d+h-.3,()=>game.step(0,{jet:true}),260);
    move(at,()=>({jet:depth()>d+h-.4}));
    rest();
  }
  // Earn the pick and use only the starter tank, with roaming enemies enabled.
  until(()=>pos().x>119.12,()=>game.step(1));rest();
  dig(()=>mine.gold>=6,'shovel');
  until(()=>depth()<-.35,()=>game.step(0,{jet:true}));
  until(()=>pos().x<112.4,()=>game.step(-1));rest();
  assert.ok(mine.buy(game));
  until(()=>pos().x>119.12,()=>game.step(1));rest();
  dig(()=>depth()>24.5 && game.grounded);
  const top=mine.crossingAt(25);
  move(top.side*side*(top.turn+.8));rest();
  move(-side*.65);rest();
  dig(()=>depth()>66.5 && game.grounded);
  const c=mine.crossingAt(d);
  move(c.turn+.75,()=>({vertical:x()<c.pool+5?-1:1,jet:x()>c.pool+4.8 && depth()>66}));
  rest();
  for(const u of [5.2,2,5.2,2,5.2]){move(-dry-u);rest();}
  move(-dry+1);rest();
  cross(-4);cross(4);cross(outlet-4);
  for(const u of [-1.4,1.3,-1.3,1.3]){move(outlet+u);rest();}
  move(outlet);rest();
  assert.equal(mine.depth(pos().y),116);
  assert.ok(!mine.caches.some(c=>c.id==='fold/109'));
  move(outlet+1.1);rest();
  riseTo(outlet-1.1,44);
  riseTo(outlet+1.1,40);
  riseTo(outlet-1.1,35);
  riseTo(outlet+3.4,30);
  cross(far+2);
  const lip=mine.faults[0].lip,steps=Math.ceil((30-lip)/5);
  move(far+(steps%2 ? 5.25 : 2));rest();
  for(let n=steps-1;n>=0;n--)riseTo(far+(n%2 ? 5.25 : 2),lip+Math.round(n*(30-lip)/steps));
  move(far-3);rest();
  const b=mine.branches.find(b=>b.d===d);
  assert.ok(!mine.caches.some(c=>c.id==='deep/67'));
  assert.ok(mine.discoveries.has('lake'));
  const lake=mine.cavernLog().find(entry=>entry.kind==='lake');
  assert.ok(lake?.claimed && lake.cache);
  assert.equal(lake.x,b.x(b.width-3)+.5);
  move(b.start+b.mouth-1,()=>{
    const u=x()-b.start,dive=Math.abs(u-b.mid)<5;
    return {vertical:dive?-1:1,jet:!dive && (u<=b.lake.near || u>=b.lake.far || depth()>d+5-b.lake.line)};
  });
  rest();
  assert.equal(mine.depth(pos().y),74);
});

test('a side cavern is charted from either end without giving away the cache through rock',()=>{
  const mine=new Goldshaft(1479),layout=mine.level().layout;
  const b=mine.branches[0],x=b.x(1),y=b.landing;
  const cave=new Cave(mine.seed,layout);
  mine.survey(cave,{x:x+.5,y:y+.8});
  const [entry]=mine.cavernLog();
  assert.equal(entry.name,b.name);
  assert.ok(!entry.cache && !entry.claimed);
  assert.ok(Math.abs(entry.x-x)<14);
  mine.shift(cave,512);
  assert.deepEqual(mine.cavernLog(),[entry]);
  mine.shift(cave,0);
  mine.survey(cave,{x:b.x(b.width-3)+.5,y:b.floor+b.cache+.8});
  const [seen]=mine.cavernLog();
  assert.ok(seen.cache && !seen.claimed);
  assert.equal(seen.x,b.x(b.width-3)+.5);
});

test('nine cavern rewards stack with bought tools, survive reload and only apply once per kind',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const air=game.maxOxygen,reserve=mine.reserveLimit;
  const collected=new Set();
  for(const offset of [0,192,384,576,768]){
    mine.offset=offset;
    mine.level();
    for(const chest of [...mine.caches]){
      if(!chest.cavern)continue;
      assert.ok(!collected.has(chest.id));
      collected.add(chest.id);
      const first=!mine.discoveries.has(chest.cavern),gold=mine.gold;
      mine.collect(chest);
      assert.equal(mine.notice.startsWith('Permanent'),first);
      assert.equal(mine.reserve,mine.reserveLimit);
      mine.collect(chest);
      assert.equal(mine.gold,gold+chest.gold);
    }
  }
  assert.equal(mine.discoveries.size,9);
  assert.equal(game.maxOxygen,air+3);
  assert.equal(mine.reserveLimit,reserve+2);
  assert.ok(collected.size>=18);
  assert.equal(mine.cavernLog().filter(s=>s.claimed).length,collected.size);
  mine.offset=0;
  mine.level();
  const saved=mine.save(game),loaded=new Goldshaft(mine.seed,saved);
  assert.deepEqual(loaded.discoveries,mine.discoveries);
  assert.deepEqual(loaded.cavernLog(),mine.cavernLog());
  const basic=new Goldshaft(1479);
  for(const m of [basic,loaded]){
    m.pickLevel=m.drillLevel=m.shovelLevel=1;
    m.wearTool('pickaxe',180);m.wearTool('drill',56);
    m.hasScanner=true;
    m.ore[140+100*w]=1;
  }
  assert.equal(loaded.pickRate,basic.pickRate*1.1);
  assert.equal(loaded.shovelRate,basic.shovelRate*1.15);
  assert.equal(loaded.drillHeatFactor,basic.drillHeatFactor*.85);
  assert.ok(!loaded.drillBroken && basic.drillBroken);
  assert.equal(loaded.condition('pickaxe'),10);
  const p={x:120.5,y:100.5};
  assert.equal([...basic.scannedOre(p)].length,0);
  assert.equal([...loaded.scannedOre(p)].length,1);
});

test('a steel pick can bore through the first shelf and the cut survives reloading',t=>{
  const chart=new Map([[1,new Uint8Array(bandHeight*w)]]);
  chart.get(1)[(75-bandHeight)*w+120]=M.Bedrock;
  const mine=new Goldshaft(1479,undefined,new Map(),chart),level=mine.level();
  const f=mine.faults[0],i=120+(mine.surface-76)*w;
  assert.equal(f.shelf.width,32);
  assert.equal(mine.mapped(120,75),M.Granite);
  assert.equal(mine.mapped(121,75),0);
  level.spawn={x:120.5,y:mine.surface-74+.81};
  level.startingGear.push('pickaxe');
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  assert.equal(game.cave.mineable(i,'pickaxe'),false);
  assert.equal(game.cave.mineable(i,'drill'),true);
  for(const edge of [f.shelf.left-1,f.shelf.right+1]){
    for(let k=0;k<3;k++)assert.ok(game.cave.mineable(i+edge*f.side-k*w,'pickaxe'));
  }
  function digDown(){
    const p=game.digTarget(0,-1,'pickaxe',true);
    if(p)game.dig(p.x,p.y,'pickaxe',{x:0,y:-1},true);
    game.step(0,{vertical:-1});
  }
  for(let n=0;n<100;n++)digDown();
  assert.equal(game.cave.solid[i],M.Granite);
  assert.equal(mine.depth(game.player.translation().y),75);
  mine.pickLevel=1;
  for(let n=0;n<200 && mine.depth(game.player.translation().y)<78;n++)digDown();
  assert.ok(mine.depth(game.player.translation().y)>=78);
  const save=mine.save(game);
  const again=new Goldshaft(mine.seed,save,structuredClone(mine.cuts));
  assert.equal(again.level(save).layout.solid[i],M.Air);
});

test('seeded shelves harden with depth, connect both ends and leave the next cache accessible',()=>{
  const styles=new Set(),routes=new Set(),materials=new Set(),widths=new Set();
  for(let seed=0;seed<32;seed++)for(const offset of [0,192,384,576,1536]){
    const mine=new Goldshaft(seed);
    mine.offset=offset;
    const {layout:{solid,water,lava}}=mine.level();
    for(const f of mine.faults){
      const top=mine.surface-f.d;
      if(top>=mineHeight-4 || top<52)continue;
      const {far,dry,outlet}=f;
      styles.add(f.kind);
      routes.add(f.side+'/'+Math.sign(outlet));
      const cell=(t,k)=>f.x(t)+(top-k-1)*w;
      const s=f.shelf,depth=f.d+8;
      assert.ok(!s.bedrock || depth>=600);
      const [lo,hi]=s.bedrock?[80,140]:depth<150?[25,40]:depth<240?[35,55]:depth<400?[45,70]:[60,100];
      assert.ok(s.width>=lo && s.width<=hi);
      if(depth===75)widths.add(s.width);
      assert.equal(solid[cell(0,8)],s.bedrock?M.Bedrock:depth<150?M.Granite:
        depth<240?M.Tungsten:depth<522?M.DenseObsidian:M.Starstone);
      for(let t=-dry+1;t<far;t++){
        if(f.contoured && t>=f.start && t>s.right)continue;
        let found=false;
        for(let k=t>=f.start?17:8;k<=(t>=f.mouth?17:10);k++){
          const m=solid[cell(t,k)];
          if(m===M.Stone)continue;
          materials.add(m);
          if(m===M.Bedrock)assert.ok(s.bedrock);
          found=true;
        }
        assert.equal(found,t>=s.left && t<=s.right,'seed '+seed+' depth '+depth+' column '+t);
      }
      // Check standing clearance with no excavation, even on runs with
      // no protective gear. Confine the search to the two new passages.
      const canReach=(start,finish,left,right,first,last)=>{
        const queue=[start],seen=new Set(queue);
        for(const i of queue){
          if(i===finish)return true;
          for(const j of [i-1,i+1,i-w,i+w]){
            if(seen.has(j))continue;
            const x=j%w,k=top-1-Math.floor(j/w),t=(x-120)*f.side;
            if(t<left || t>right || k<first || k>last)continue;
            if(solid[j] || solid[j+w] || water[j] || lava[j])continue;
            seen.add(j);queue.push(j);
          }
        }
        return false;
      };
      const label=seed+' at '+f.d;
      assert.ok(canReach(cell(0,5),cell(-dry,27),-dry-9,0,1,29),'dry '+label);
      assert.ok(canReach(cell(far-2,f.lip-1),cell(far,27),far-2,far+9,-6,29),'cache '+label);
      assert.ok(canReach(cell(-dry,27),cell(far,27),-dry,far,12,30),'gallery '+label);
      for(const t of [0,outlet]){
        assert.ok(canReach(cell(t,28),cell(t,t?48:41),t-2,t+2,28,48),'exit '+label);
      }
    }
  }
  assert.equal(styles.size,3);
  assert.equal(routes.size,4);
  assert.ok(widths.size>1);
  assert.deepEqual(materials,new Set([M.Granite,M.Tungsten,M.DenseObsidian,M.Starstone,M.Clay,M.Bedrock]));
});

test('pre-fault saves keep their tunnels and adopt new faults below explored ground',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const save={...mine.save(game),faultsFrom:undefined,best:116};
  const old=new Goldshaft(mine.seed,save);
  const {layout}=old.level(save);
  assert.equal(old.branches.find(b=>b.d===67).outlet,false);
  assert.equal(old.faults[0].d,151);
  const again=new Goldshaft(mine.seed,{...save,faultsFrom:old.faultsFrom,best:167});
  assert.deepEqual(again.level().layout.solid,layout.solid);
});

test('lowering on a hook keeps its grip as the mine streams past 112 m',t=>{
  const mine=new Goldshaft(1479),level=mine.level(),f=mine.faults[0];
  level.spawn={x:f.x(f.outlet+1)+.5,y:mine.surface-f.d-44+.81};
  level.startingGear.push('grapple');
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  game.step(0);
  game.useGrapple({x:0,y:1});
  for(let i=0;i<20;i++)game.step(0,{grappleReel:-1});
  assert.ok(game.grapple.attached);
  const anchor=mine.surface-game.grapple.points[0].y;
  for(let i=0;i<100;i++)game.step(0,{grappleReel:-1});
  assert.ok(mine.offset>0 && game.grounded && game.grapple.attached);
  assert.equal(mine.depth(game.player.translation().y),116);
  assert.ok(Math.abs(mine.surface-game.grapple.points[0].y-anchor)<.001);
});

test('the purchased hook catches a fall on the beam and the jet can brake the same drop',t=>{
  const mine=new Goldshaft(1479),level=mine.level(),stall=counter.find(s=>s.kind==='grapple');
  level.spawn={x:stall.x,y:mine.surface+.81};
  const buyer=new Game(mine.seed,level);
  t.after(()=>buyer.dispose());
  buyer.owned.add('pickaxe');
  mine.gold=stall.stock[0].price;
  for(let i=0;i<20;i++)buyer.step(0);
  assert.equal(mine.buy(buyer),false);
  mine.best=32;
  assert.ok(mine.buy(buyer));
  assert.equal(mine.gold,0);
  assert.equal(mine.next(buyer,stall),undefined);
  for(const tool of ['grapple','jet','none']){
    const save=mine.save(buyer),deep=new Goldshaft(mine.seed,save);
    const drop=deep.level(save),d=deep.faults[0].d+30;
    drop.spawn={x:120.5,y:deep.surface-d+.81};
    const game=new Game(mine.seed,drop);
    t.after(()=>game.dispose());
    assert.ok(game.owned.has('grapple'));
    const depth=()=>deep.depth(game.player.translation().y);
    let fired=false,caught=false;
    for(let i=0;i<240;i++){
      if(tool==='grapple' && depth()>=d+4 && !fired){
        game.useGrapple({x:0,y:1});fired=true;
      }
      caught ||= game.grapple.attached;
      game.step(0,{jet:tool==='jet' && game.player.linvel().y<-9,grappleReel:i>70?-1:0});
    }
    assert.equal(caught,tool==='grapple');
    assert.equal(game.hearts,tool==='none'?1:3,tool);
    assert.equal(depth(),d+12,tool);
    assert.ok(game.grounded);
  }
});
