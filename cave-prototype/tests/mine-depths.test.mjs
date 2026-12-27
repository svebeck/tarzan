import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w,counter} from '../src/goldshaft.ts';
import {ground} from '../src/mine-depths.ts';
import {armourFor} from '../src/hero-armour.ts';
import {Cave,Material as M} from '../src/cave.ts';
import {Game} from '../src/game.ts';
import {mapAcid,mapQuicksand,mapGlowcap,mapSpore} from '../src/survey.ts';
await RAPIER.init();

test('natural pools start off the shaft and are more common at depth',()=>{
  const counts=[0,0],fluids=new Set();
  for(let seed=0;seed<16;seed++)for(const offset of [0,768]){
    const mine=new Goldshaft(seed);
    mine.offset=offset;
    const {solid,water,lava,swamp}=mine.level().layout;
    for(let i=0;i<water.length;i++){
      if(!(water[i] || lava[i]) || mine.pools.protectedCells[i])continue;
      const d=mine.surface-1-Math.floor(i/w);
      assert.ok(!solid[i] && Math.abs(i%w-w/2)>32 && d>=34);
      assert.ok(!lava[i] || d>=120 && !water[i]);
      assert.ok(!swamp[i] || d>=280 && swamp[i]<=water[i]);
      fluids.add(swamp[i] ? 'acid' : lava[i] ? 'lava' : 'water');
      if(!solid[i+w] && !water[i+w] && !lava[i+w])assert.ok(water[i]+lava[i]<1);
      // Compare the same 128 rows of terrain at both depths.
      if(d-offset>=34 && d-offset<162)counts[Number(offset>0)]++;
    }
  }
  assert.equal(fluids.size,3);
  assert.ok(counts[0]>0 && counts[1]>2*counts[0]);
});

test('natural water spreads into an adjoining hollow before the miner makes any cuts',t=>{
  const mine=new Goldshaft(0),level=mine.level(),i=153+73*w;
  level.spawn={x:153.5,y:73.81};
  level.patrols=[];
  const game=new Game(mine.seed,level),{cave}=game;
  t.after(()=>game.dispose());
  assert.ok(cave.water[i]>0 && cave.water[i-1]===0);
  for(let n=0;n<6;n++)game.step(0);
  assert.ok(cave.water[i-1]>0);
  const save=mine.save(game);
  const restored=new Goldshaft(mine.seed,save).level(save).layout;
  assert.deepEqual(restored.water,cave.water);
});

test('breaching a small pocket moves water into the cut and survives a round trip and reload',t=>{
  const mine=new Goldshaft(10),level=mine.level(),x=179,y=118,i=x+y*w;
  level.spawn={x:x+.5,y:y+.81};
  level.patrols=[];
  const game=new Game(mine.seed,level),{cave}=game;
  t.after(()=>game.dispose());
  const initial=cave.water[i];
  assert.ok(initial>0 && cave.solid[i-w]);
  for(let n=0;n<10;n++)game.step(0);
  assert.equal(mine.save(game).pools.edits.length,0);
  cave.drillAhead(x+.5,y+.81,0,-1);
  for(let n=0;n<40;n++)game.step(0);
  assert.ok(cave.water[i]<initial && cave.water[i-w]>0);
  const saved=mine.save(game),water=cave.water.slice();
  mine.shift(cave,512);
  mine.shift(cave,0);
  assert.deepEqual(cave.water,water);
  const restored=new Goldshaft(mine.seed,saved,mine.cuts).level(saved).layout;
  assert.deepEqual(restored.water,water);
  assert.equal(restored.solid[i-w],M.Air);
  const old={...saved,pools:undefined,best:110};
  const legacy=new Goldshaft(mine.seed,old,mine.cuts).level(old).layout;
  assert.equal(legacy.water[i],0);
});

function chamber(t,index,u=2,h=0){
  const mine=new Goldshaft(1479),d=25+index*42;
  mine.offset=Math.floor((d-16)/64)*64;
  const level=mine.level();
  const b=mine.branches.find(b=>b.d===d);
  level.spawn={x:b.x(u)+.5,y:(u<=2 ? b.landing : b.floor)+h+.81};
  level.patrols=[];
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const tile=(u,h)=>b.x(u)+(b.floor+h)*w;
  return {mine,game,b,cave:game.cave,tile};
}

test('deep chambers meet the lower cache, have a dry treasure ledge and stream identically in either direction',()=>{
  for(const seed of [0,1479,841,0xffffffff]){
    const mine=new Goldshaft(seed),cave=new Cave(seed,mine.level().layout);
    const visited=new Map();
    for(const offset of [64,128,192,256,320,384,448,512,576,640,704,768,832,896,832,640,192,0]){
      mine.shift(cave,offset);
      const direct=new Goldshaft(seed);
      direct.offset=offset;
      const {layout}=direct.level();
      for(const field of ['solid','water','lava','swamp'])assert.deepEqual(cave[field],layout[field],field+' at '+offset);
      for(const b of mine.branches){
        if(b.bottom<1 || b.top>256)continue;
        visited.set(b.d,b.kind);
        for(let u=b.mouth-1;u<=2;u++){
          const i=b.x(u)+b.landing*w;
          assert.ok(cave.solid[i-w] && !cave.solid[i] && !cave.solid[i+w] && !cave.water[i] && !cave.lava[i]);
        }
        const i=b.x(b.width-3)+(b.floor+b.cache)*w;
        assert.equal(cave.solid[i-w],M.Bedrock);
        assert.ok(!cave.solid[i] && !cave.water[i] && !cave.lava[i] && !cave.solid[i+w],b.kind+":"+b.width+" "+b.d+" "+[cave.solid[i],cave.solid[i+w],cave.water[i],cave.lava[i]]);
      }
    }
    for(const start of [1,10])assert.equal(new Set(Array.from({length:9},(_,i)=>visited.get(25+42*(start+i)))).size,9);
  }
});

test('new cavern profiles vary by seed and retain a two-cell route from the landing to dry supplies',()=>{
  const heights=new Map(),blocked=[];
  for(let seed=0;seed<32;seed++)for(const offset of [64,256,448]){
    const mine=new Goldshaft(seed);
    mine.offset=offset;
    const {layout:{solid,water,lava}}=mine.level();
    for(const b of mine.branches){
      if(b.lake || b.bottom<1 || b.top>256)continue;
      if(!heights.has(b.kind))heights.set(b.kind,new Set());
      heights.get(b.kind).add(b.rise);
      const start=b.x(0)+b.landing*w,end=b.x(b.width-3)+(b.floor+b.cache)*w;
      assert.equal(solid[end-w],M.Bedrock);
      assert.ok(!solid[start] && !water[start] && !lava[start] && !water[end] && !lava[end]);
      // Allow the shovel through avalanche plugs and dunes. Stay inside
      // this room without swimming in acid, crossing lava or mining stone.
      const open=i=>!water[i] && !lava[i] &&
        (!solid[i] || b.kind==='snow' && solid[i]===M.Snow || b.kind==='sand' && solid[i]===M.Sand);
      const queue=[start],seen=new Set(queue);
      for(const i of queue){
        if(i===end)break;
        for(const j of [i-1,i+1,i-w,i+w]){
          const x=j%w,y=Math.floor(j/w);
          if(seen.has(j) || x<b.left || x>b.right || y<=b.bottom || y>=b.top-1 || !open(j) || !open(j+w))continue;
          seen.add(j);queue.push(j);
        }
      }
      if(!seen.has(end))blocked.push([seed,b.kind,b.d]);
    }
  }
  assert.deepEqual(blocked,[]);
  assert.equal(heights.size,8);
  for(const [kind,h] of heights)assert.ok(h.size>=3,kind);
});

test('reach all eight side caches with the starter jet, digging the drifts and refuelling on basalt',t=>{
  for(let n=2;n<=9;n++){
    const {mine,game,b}=chamber(t,n,0);
    const waiting=()=>mine.caches.some(c=>c.id==='deep/'+b.d);
    assert.ok(waiting());
    let refuelled=false;
    for(let frame=0;frame<900 && waiting() && !game.dead;frame++){
      const p=game.player.translation(),u=(p.x-b.x(0)-.5)*b.side;
      if(b.kind==='caldera' && u>=25.4 && !refuelled){
        if(!game.grounded || game.fuel<game.maxFuel){game.step(0);continue;}
        refuelled=true;
      }
      if((b.kind==='snow' || b.kind==='sand') && u<b.width-6){
        const dy=[0,1,-1][Math.floor(frame/6)%3];
        const tile=game.digTarget(b.side,dy,'shovel',true);
        if(tile)game.dig(tile.x,tile.y,'shovel',{x:b.side,y:dy},true);
      }
      // Flight heights along the seed 1479 route, relative to each room.
      const height={
        grove:u<23?11.2:9.5,vents:u<13?2.45:5,snow:u<12?3.5:6.6,
        keep:u<18?6.6:u<34?9:11.2,sand:u<13?4.6:6,acid:6.25,
        caldera:5.7,vault:u<28?6:9.1
      }[b.kind];
      const landing=u>b.width-(b.kind==='vault'?3.5:5.7);
      const jet=!landing && p.y+.16*game.player.linvel().y<b.floor+height;
      game.step(u<b.width-3 ? b.side : 0,{jet});
    }
    assert.ok(!waiting() && !game.dead,b.name);
  }
});

test('a pre-contour save keeps surveyed chambers and starts using new shapes below them',t=>{
  const {mine,game}=chamber(t,2);
  const save={...mine.save(game),best:110,cavernsFrom:undefined};
  const older=new Goldshaft(mine.seed,save);
  older.offset=64;
  older.level(save);
  const old=older.branches.find(b=>b.d===109);
  assert.ok(!old.contoured && old.floor===old.landing);
  assert.ok(older.branches.find(b=>b.d===151).contoured);
  assert.ok(older.branches.find(b=>b.d===67).lake);
});

test('new reservoirs have sloping banks, level water and a curved lining under a clear dive',()=>{
  const depths=new Set();
  for(let seed=0;seed<64;seed++){
    const mine=new Goldshaft(seed),{solid,water}=mine.level().layout;
    const b=mine.branches[0],{near,far,line}=b.lake;
    const tile=(u,h)=>b.x(u)+(b.floor+h)*w;
    const lining=new Set();
    let deepest=0;
    for(let u=near;u<=far;u++){
      let h=line;
      while(h>=-10 && solid[tile(u,h)])h--;
      if(Math.abs(u-b.mid)>2)assert.equal(h,line);
      const start=h;
      while(water[tile(u,h)])h--;
      assert.ok(solid[tile(u,h)] && start>h);
      if(Math.abs(u-b.mid)<=2)assert.ok(start-h>=3);
      if(u===near || u===far)assert.equal(start-h,2);
      deepest=Math.max(deepest,line-h);
      while(h>=-10 && solid[tile(u,h)]!==M.Bedrock)h--;
      assert.ok(h>=-10);
      lining.add(h);
    }
    assert.ok(lining.size>=3);
    depths.add(deepest);
  }
  assert.ok(depths.size>=4);
});

test('older mines keep explored reservoirs while new saves retain the seeded lake and water edits',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const b=mine.branches[0],i=b.x(b.lake.near)+(b.floor+b.lake.line)*w;
  game.cave.water[i]=.25;
  const save={...mine.save(game),best:108};
  const again=new Goldshaft(mine.seed,save);
  assert.equal(again.level(save).layout.water[i],.25);
  assert.deepEqual(again.branches[0].lake,b.lake);
  const old=new Goldshaft(mine.seed,{...save,reservoirsFrom:undefined,basins:[]});
  const {layout}=old.level();
  assert.equal(old.branches[0].lake,undefined);
  assert.equal(layout.solid[b.x(b.mid)+(b.floor-10)*w],M.Bedrock);
});

test('swim under the reservoir fin, collect the supplies and return to the lower walk from either direction',t=>{
  const sides=new Set(),lines=new Set();
  for(let seed=0;seed<40 && lines.size<7;seed++){
    const mine=new Goldshaft(seed),level=mine.level();
    const b=mine.branches[0];
    if(lines.has(b.lake.line))continue;
    lines.add(b.lake.line);
    sides.add(b.side);
    level.spawn={x:b.x(b.mouth-3)+.5,y:b.floor+.81};
    const game=new Game(seed,level);
    t.after(()=>game.dispose());
    for(const dir of [1,-1]){
      let wet=false,across=false;
      for(let f=0;f<1700;f++){
        const p=game.player.translation(),u=(p.x-b.x(0)-.5)*b.side;
        if(dir>0 ? u>=b.width-3 : u<b.mouth-1){
          for(let n=0;n<60;n++)game.step(0);
          across=true;break;
        }
        const dive=Math.abs(u-b.mid)<5;
        const climb=u>=1 && u<b.lake.near && p.y<b.floor+Math.max(2,b.lake.line+2.7);
        wet ||= game.inWater;
        game.step(b.side*dir,{vertical:dive?-1:1,jet:!dive && (climb || u>=b.lake.near && p.y<b.floor+b.lake.line+2.7)});
      }
      assert.ok(wet && across && !game.dead,seed+' direction '+dir+' '+JSON.stringify(game.player.translation()));
      assert.ok(!mine.caches.some(c=>c.id==='deep/67'));
    }
  }
  assert.equal(sides.size,2);
  assert.equal(lines.size,7);
});

test('a shovel releases the hanging cistern, cools the vents and leaves obsidian after eviction and reload',t=>{
  const {mine,game,cave,b,tile}=chamber(t,3);
  assert.equal(b.kind,'vents');
  const x=b.x(10),y=b.floor+4;
  assert.ok(cave.dig(x,y,x+.5,y-.4,'shovel'));
  for(let n=0;n<150;n++)game.step(0);
  assert.ok(cave.cooled>0);
  assert.equal(cave.solid[tile(10,0)],M.Obsidian);
  assert.equal(cave.solid[tile(b.width-15,-1)],M.Glass);
  const old=mine.offset,save=mine.save(game);
  mine.shift(cave,old+320);
  mine.shift(cave,old);
  assert.equal(cave.solid[tile(10,0)],M.Obsidian);
  const fresh=new Goldshaft(mine.seed,save,mine.cuts).level(save).layout;
  assert.equal(fresh.solid[tile(10,4)],M.Air);
  assert.equal(fresh.solid[tile(10,0)],M.Obsidian);
  assert.equal(fresh.lava[tile(10,0)],0);
  assert.equal(fresh.solid[tile(b.width-15,-1)],M.Glass);
});

test('vitriol erodes clay and hurts on contact, diluted water is safe',t=>{
  const {game,mine,b,cave,tile}=chamber(t,7);
  assert.equal(b.kind,'acid');
  assert.equal(cave.solid[tile(b.mid,-3)],M.Clay);
  const p={x:b.x(9)+.5,y:b.floor+.1};
  game.player.setTranslation(p,true);
  for(let n=0;n<15;n++)game.step(0);
  assert.equal(game.hearts,2);
  assert.equal(game.lastDamage,'poison');
  assert.equal(cave.solid[tile(b.mid,-3)],M.Air);
  mine.survey(cave,p);
  assert.equal(mine.mapped(b.x(9),mine.surface-b.floor-1),mapAcid);
  for(let i=0;i<cave.swamp.length;i++)cave.swamp[i]*=.1;
  for(let n=0;n<120;n++)game.step(0);
  assert.equal(game.hearts,2);
});

test('drifts take one shovel stroke and quicksand lets a buried miner climb out',t=>{
  for(const index of [4,6]){
    const {mine,game,cave,b,tile}=chamber(t,index);
    const x=b.x(5),y=b.floor+3;
    assert.equal(cave.solid[tile(5,3)],index===4?M.Snow:M.Sand);
    assert.ok(cave.dig(x,y,x-b.side*.4,y+.5,'shovel'));
    assert.equal(cave.solid[tile(5,3)],M.Air);
    if(!b.pit)continue;
    const p={x:b.x(b.mid)+.5,y:b.floor+.8};
    game.player.setTranslation(p,true);
    for(let n=0;n<180;n++)game.step(0);
    assert.ok(game.player.translation().y<b.floor-1 && game.oxygen<game.maxOxygen);
    assert.equal(mine.mapped(b.x(b.mid),mine.surface-b.floor),mapQuicksand);
    let peak=0;
    for(let n=0;n<110;n++){game.step(0,{vertical:1});peak=Math.max(peak,game.player.translation().y);}
    assert.ok(peak>b.floor+1);
  }
});

test('oil is indexed on arrival and remains spent after returning from the surface',t=>{
  const {mine,game,b,cave,tile}=chamber(t,3);
  const at=tile(15,0),offset=mine.offset;
  assert.ok(game.oil.tiles.has(at));
  game.oil.contact(b.x(15)+.5,b.floor+1,false,true);
  for(let n=0;n<310;n++)game.step(0);
  assert.equal(cave.solid[at],M.Stone);
  mine.shift(cave,0);
  mine.shift(cave,offset);
  assert.equal(cave.solid[at],M.Stone);
});

test('glowcaps are surveyed only while rooted, and old saves start branching below explored terrain',t=>{
  const {mine,game,cave}=chamber(t,2);
  const {x,y}=mine.growths[0],d=mine.surface-y-1;
  mine.survey(cave,{x,y:y+.5});
  assert.equal(mine.mapped(Math.floor(x),d),mapGlowcap);
  const save={...mine.save(game),branchesFrom:undefined,best:215};
  const old=new Goldshaft(mine.seed,save);
  old.offset=192;
  old.level();
  assert.ok(old.branches.length && old.branches.every(r=>r.d>230));
});

test('the Geiger counter warns at range, then exposure hurts until the ore is mined',t=>{
  const {mine,game,b,cave,tile}=chamber(t,5,15,5);
  const air=mine.exposure;
  assert.equal(cave.solid[tile(15,4)],M.Uraninite);
  const x=b.x(15)+.5,y=b.floor+5.8;
  air.step(cave,[],x-8*b.side,y,y+.4,1);
  assert.ok(air.signal>0 && !air.hot && !air.dose);
  for(let f=0;f<180;f++)game.step(0);
  assert.ok(air.hot && air.dose>.5);
  assert.equal(game.hearts,3);
  const snapshot=mine.save(game);
  assert.equal(new Goldshaft(mine.seed,snapshot).exposure.dose,air.dose);
  for(let f=0;f<100;f++)game.step(0);
  assert.equal(game.lastDamage,'radiation');
  assert.equal(game.hearts,2);
  cave.blast(x,b.floor+5.3);
  assert.equal(mine.looseOre.filter(d=>d.gold===32).length,2);
  game.step(0);
  assert.equal(air.signal,0);
  const save=mine.save(game),fresh=new Goldshaft(mine.seed,save,mine.cuts);
  assert.equal(fresh.level(save).layout.solid[tile(15,4)],M.Air);
  assert.equal(fresh.ore[tile(15,4)],0);
});

test('toxic caps cause cave sickness, fresh air cures it and digging the roots clears the cloud',t=>{
  const {game,mine,b,cave}=chamber(t,2,11);
  const air=mine.exposure;
  for(let f=0;f<190;f++)game.step(0);
  assert.ok(air.cloud && !air.sick && air.spores>.6);
  assert.equal(mine.mapped(b.x(11),mine.surface-b.floor-1),mapSpore);
  for(let f=0;f<65;f++)game.step(0);
  assert.equal(game.lastDamage,'sickness');
  assert.ok(air.sick);
  assert.equal(game.hearts,2);
  const save=mine.save(game);
  assert.ok(new Goldshaft(mine.seed,save).exposure.sick);
  for(const u of [11,12]){
    const root=b.floor+ground(b,u);
    assert.ok(cave.dig(b.x(u),root-1,b.x(u)+.5,root+.8,'shovel'));
  }
  for(let f=0;f<310;f++)game.step(0);
  assert.equal(game.hearts,2);
  assert.ok(!air.cloud && !air.sick && !air.spores);
});

test('the lodge sells permanent independent protection and the gear works on return',t=>{
  for(const [kind,room,u,h] of [['radSuit',5,15,5],['filter',2,11,0]]){
    const mine=new Goldshaft(1479),stall=counter.find(s=>s.kind===kind);
    const level=mine.level();
    level.spawn={x:stall.x,y:mine.surface+.81};
    const g=new Game(mine.seed,level);
    t.after(()=>g.dispose());
    for(let i=0;i<15;i++)g.step(0);
    g.owned.add('pickaxe');
    mine.gold=stall.stock[0].price;
    assert.ok(!mine.buy(g));
    mine.best=stall.stock[0].depth;
    assert.ok(mine.buy(g));
    assert.equal(mine.gold,0);
    assert.equal(mine.next(g,stall),undefined);
    const saved=mine.save(g);
    const {mine:deep,game}=chamber(t,room,u,h);
    deep.exposure.restore(saved.exposure);
    for(let f=0;f<370;f++)game.step(0);
    assert.equal(game.hearts,3);
    assert.equal(game.heatProtected,false);
    assert.equal(armourFor(game).face,kind==='radSuit'?'mask':'regulator');
    const {signal,cloud,suit,filter}=deep.exposure;
    assert.ok(kind==='radSuit' ? signal && suit && !filter : cloud && filter && !suit);
    deep.rescue();
    assert.ok(!deep.exposure.signal && !deep.exposure.cloud);
    assert.equal(deep.exposure.suit,suit);
    assert.equal(deep.exposure.filter,filter);
  }
});
