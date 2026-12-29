import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,anvilX,cottageX,bandHeight,mineHeight,mineWidth,counter,firstStop,liftX,minStopGap} from '../src/goldshaft.ts';
import {Cave,Material as M} from '../src/cave.ts';
import {mapAir} from '../src/survey.ts';
import {Game,STEP} from '../src/game.ts';
import {deepHazard,hazardCount} from '../src/deep-attacks.ts';
import {pieces,spellPiece,spellContact} from '../src/guardian-attacks.ts';
import {arenaFloor} from '../src/mine-arenas.ts';
import {BossIntroductions} from '../src/boss-intro.ts';
import {gameplayTheme} from '../src/score.ts';

await RAPIER.init();

test('lift pads span stream boundaries without covering the dig route or hiding ore',()=>{
  for(const seed of [0,103,1479,0xffffffff]){
    const mine=new Goldshaft(seed);
    const cave=new Cave(seed,mine.level().layout);
    for(const d of mine.stopsBetween(0,1499)){
      while(mine.surface-d<64)mine.shift(cave,mine.offset+bandHeight);
      const floor=mine.surface-d;
      const pad=Math.floor(mine.landingX(d));
      for(let x=pad-1;x<=pad+(pad===115?3:1);x++){
        if(x<=pad+1)assert.equal(cave.solid[(floor-1)*mineWidth+x],M.Bedrock);
        for(let y=floor;y<floor+4;y++){
          assert.equal(cave.solid[y*mineWidth+x],M.Air);
          assert.equal(mine.ore[y*mineWidth+x],0);
        }
      }
      assert.equal(cave.solid[floor*mineWidth+119],M.Air);
      if(mine.crossingAt(d)?.d!==d)assert.notEqual(cave.solid[(floor-1)*mineWidth+119],M.Bedrock);
    }
  }
});

test('lift gaps grow, with safe shelves and direct lookups even far below the surface',()=>{
  const mine=new Goldshaft(452);
  let prev=0,gap=0;
  for(let i=0;i<1000;i++){
    const d=mine.stopDepth(i);
    assert.ok(d-prev>gap);
    assert.equal(d%7,4);
    assert.deepEqual([...mine.stopsBetween(d-1,d+1)],[d]);
    if(i>0)assert.equal(mine.stopPrice(d),Math.min(500,mine.stopPrice(prev)+10+4*(i-1)));
    gap=d-prev;prev=d;
  }
});

test('old lift routes keep paid and surveyed stops and extend below them on reload',t=>{
  const save={seed:728,best:151,offset:0,stations:[0,32,116],gold:4,tanks:1,
    pickaxe:true,drill:false,hearts:3,fuel:3,position:{x:liftX,y:176.81}};
  const mine=new Goldshaft(save.seed,save),game=new Game(mine.seed,mine.level(save));
  t.after(()=>game.dispose());
  assert.deepEqual([...mine.stopsBetween(0,250)],[32,74,116,158,235]);
  assert.deepEqual([...mine.stations],[0,32,116]);
  assert.equal(mine.stopPrice(74),16);
  assert.equal(mine.stopPrice(158),48);
  mine.best=2000;
  const resumed=new Goldshaft(mine.seed,mine.save(game));
  assert.deepEqual([...resumed.stopsBetween(0,3000)],[...mine.stopsBetween(0,3000)]);
});

test('only reached and paid stations unlock, and the surface pays the return bonus once',t=>{
  const mine=new Goldshaft(452),level=mine.level();
  level.spawn={x:liftX,y:mine.surface-firstStop+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const settle=()=>{ for(let i=0;i<30;i++)game.step(0); };
  mine.gold=mine.stopPrice(firstStop)-1;
  assert.equal(mine.station(game),undefined);
  settle();
  assert.equal(mine.station(game),firstStop);
  assert.equal(mine.install(game),false);
  assert.equal(mine.ride(game,0),false);
  mine.gold++;
  assert.ok(mine.install(game));
  assert.equal(mine.install(game),false);
  assert.equal(mine.gold,0);
  mine.sample=18;mine.reserve=0;
  assert.equal(mine.ride(game,firstStop+minStopGap),false);
  assert.ok(mine.ride(game,0));
  settle();
  assert.equal(mine.gold,8);
  assert.equal(mine.reserve,mine.reserveLimit);
  assert.ok(mine.ride(game,firstStop));
  settle();
  assert.equal(mine.station(game),firstStop);
  assert.equal(mine.gold,8);
  game.takeDamage(3,'bite');
  assert.equal(mine.ride(game,0),false);
  const save=mine.save(game);
  const resumed=new Goldshaft(save.seed,save);
  assert.deepEqual([...resumed.stations],[0,firstStop]);
});

test('express lift streams the destination directly and restores the original mine on return',t=>{
  const deep=firstStop+1000*minStopGap;
  const save={seed:728,best:deep,offset:0,stations:[firstStop,deep],legacyUntil:0,gold:4,tanks:1,
    pickaxe:true,drill:false,hearts:3,fuel:3,position:{x:liftX,y:176.81}};
  const mine=new Goldshaft(save.seed,save),game=new Game(save.seed,mine.level(save));
  t.after(()=>game.dispose());
  const rock=game.cave.solid.slice();
  const settle=()=>{for(let i=0;i<32;i++)game.step(0);};
  settle();
  assert.ok(mine.ride(game,deep));
  settle();
  assert.equal(mine.station(game),deep);
  assert.ok(game.monsters.length>0 && game.monsters.length<80);
  const saved=mine.save(game);
  assert.deepEqual(new Goldshaft(save.seed,saved).level(saved).layout.solid,game.cave.solid);
  assert.ok(mine.ride(game,firstStop));
  settle();
  assert.equal(mine.station(game),firstStop);
  assert.ok(mine.ride(game,0));
  settle();
  assert.equal(mine.station(game),0);
  assert.deepEqual(game.cave.solid,rock);
  assert.equal(mine.gold,4);
});

test('mines vary by seed but protect the lodge and guarantee a shovel route to the first purchase',()=>{
  let previous;
  for(const seed of [0,1479,1234567,0xffffffff]){
    const mine=new Goldshaft(seed);
    const {layout}=mine.level();
    if(previous)assert.ok(!layout.solid.every((v,i)=>previous[i]===v));
    previous=layout.solid;
    for(const {x} of [...counter,{x:anvilX}])assert.ok(Math.abs(x-cottageX)>=5.5);
    for(let x=counter[0].x-1;x<=116;x++){
      assert.equal(layout.solid[x+mineWidth*(mine.surface-1)],M.Bedrock);
      assert.equal(layout.solid[x+mineWidth*mine.surface],M.Air);
    }
    let ore=0;
    for(let i=1;i<=6;i++){
      const index=(mine.surface-i)*mineWidth+119;
      assert.equal(layout.solid[index],M.Dirt);
      ore+=mine.ore[index];
    }
    assert.equal(ore,counter.find(s=>s.kind==='pickaxe').stock[0].price);
  }
});

test('new mines shuffle discoveries and spirits without skipping a region or repeating a guardian',()=>{
  const first=new Set(),routes=new Set(),deep=new Set(),lairs=new Set();
  for(let seed=0;seed<128;seed++){
    const mine=new Goldshaft(seed);
    const shallow=[46,88,130].map(d=>mine.region(d));
    assert.deepEqual(shallow.slice(0,2).sort(),[1,2]);
    assert.equal(shallow[2],3);
    first.add(shallow[0]);
    const frontier=[214,256,298].map(d=>mine.region(d));
    routes.add(frontier.join());
    assert.deepEqual(frontier.sort(),[4,5,6]);
    let last;
    for(let i=0;i<36;i+=9){
      const pack=Array.from({length:9},(_,j)=>{
        const d=60+84*(i+j);
        return mine.landmark({x:120,y:mine.surface-d+.8}).guardian.style;
      });
      assert.notEqual(last,pack[0]);
      assert.deepEqual(pack.slice(0,3).sort(),['hart','knocker','wyrm']);
      assert.deepEqual(pack.slice(3,5).sort(),['bell','spore']);
      assert.deepEqual(pack.slice(5).sort(),['beetle','elder','moth','toad']);
      last=pack[8];
      if(i===0){lairs.add(pack[0]);deep.add(pack[3]);}
    }
  }
  assert.equal(first.size,2);
  assert.equal(routes.size,6);
  assert.equal(lairs.size,3);
  assert.equal(deep.size,2);
});

test('bands align in both directions, including after a complete eviction and beyond 32-bit depths',()=>{
  const mine=new Goldshaft(302);
  const cave=new Cave(mine.seed,mine.level().layout);
  assert.ok(cave.streamed);
  const ore=mine.ore.slice(),rock=cave.solid.slice();
  mine.shift(cave,bandHeight);
  const n=bandHeight*mineWidth;
  assert.ok(ore.subarray(0,-n).every((v,i)=>mine.ore[i+n]===v));
  assert.ok(rock.subarray(0,-n).every((v,i)=>cave.solid[i+n]===v));
  const deep=2**32+bandHeight*12;
  mine.shift(cave,deep);
  assert.equal(cave.solid.length,mineWidth*mineHeight);
  assert.equal(mine.depth(100),deep+77);
  const reference=new Goldshaft(302);
  reference.offset=deep;
  assert.deepEqual(cave.solid,reference.level().layout.solid);
  assert.deepEqual(mine.ore,reference.ore);
  mine.shift(cave,0);
  assert.deepEqual(cave.solid,rock);
  assert.deepEqual(mine.ore,ore);
});

test('earn the pickaxe, fly home and reload without respawning ore or losing the shaft',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const pos=()=>game.player.translation();
  function until(done,step){
    for(let f=0;f<1200&&!done();f++)step();
    assert.ok(done(),JSON.stringify(pos()));
  }
  until(()=>pos().x>119.12,()=>game.step(1));
  for(let i=0;i<30;i++)game.step(0);
  until(()=>mine.gold>=6,()=>{
    const p=game.digTarget(0,-1,'shovel',true);
    if(p)game.dig(p.x,p.y,'shovel',{x:0,y:-1},true);
    game.step(0,{vertical:-1});
  });
  assert.equal(mine.gold,6);
  assert.equal(mine.buy(game),false);
  until(()=>pos().y>mine.surface+1,()=>game.step(0,{jet:true}));
  until(()=>pos().x<112.4,()=>game.step(-1));
  until(()=>game.grounded,()=>game.step(0));
  assert.equal(mine.buy(game),true);
  assert.equal(mine.buy(game),false);
  assert.equal(mine.gold,0);
  const save=mine.save(game);
  const loaded=new Goldshaft(save.seed,save,structuredClone(mine.cuts));
  const resumed=new Game(save.seed,loaded.level(save));
  t.after(()=>resumed.dispose());
  assert.ok(resumed.owned.has('pickaxe'));
  assert.ok(!resumed.owned.has('drill'));
  assert.deepEqual(resumed.cave.solid,game.cave.solid);
  assert.deepEqual(loaded.ore,mine.ore);
  loaded.shift(resumed.cave,512);
  loaded.shift(resumed.cave,0);
  assert.deepEqual(resumed.cave.solid,game.cave.solid);
  assert.deepEqual(loaded.ore,mine.ore);

  const here=()=>resumed.player.translation();
  const depth=()=>loaded.depth(here().y);
  function travel(done,step,limit=1200){
    for(let i=0;i<limit&&!done();i++)step();
    assert.ok(done(),JSON.stringify({p:here(),depth:depth(),fuel:resumed.fuel}));
  }
  travel(()=>here().x>119.12,()=>resumed.step(1));
  travel(()=>depth()>=25 && resumed.grounded,()=>{
    const p=resumed.digTarget(0,-1,'pickaxe',true);
    if(p)resumed.dig(p.x,p.y,'pickaxe',{x:0,y:-1},true);
    resumed.step(0,{vertical:-1});
  },10000);
  const c=loaded.crossingAt(25),tunnel=()=>c.side*(here().x-120.5);
  const reachTurn=()=>travel(()=>tunnel()>=c.turn+.65,()=>resumed.step(c.side));
  reachTurn();
  travel(()=>depth()>=30 && resumed.grounded,()=>resumed.step(0));
  assert.equal(resumed.hearts,3);
  travel(()=>tunnel()<=0,()=>resumed.step(-c.side));
  reachTurn();
  travel(()=>depth()<=24,()=>resumed.step(0,{jet:true}));
  travel(()=>tunnel()<c.turn-2,()=>resumed.step(-c.side));
  travel(()=>resumed.grounded && resumed.fuel===resumed.maxFuel,()=>resumed.step(0));
  travel(()=>c.side*(here().x-119.5)<.3,()=>resumed.step(-c.side));
  travel(()=>depth()<=11,()=>resumed.step(0,{jet:true}));
  travel(()=>here().x>120.55,()=>resumed.step(1));
  travel(()=>resumed.grounded&&resumed.fuel===resumed.maxFuel,()=>resumed.step(0));
  travel(()=>here().x<119.7,()=>resumed.step(-1));
  travel(()=>depth()===0,()=>resumed.step(0,{jet:true}));
  assert.equal(loaded.offset,0);
  assert.ok(loaded.best>=32);
});

test('the surface counter caps tanks and leaves room above the hills for a full flight',()=>{
  const mine=new Goldshaft(142);
  const position=mine.home(),owned=new Set(['shovel','jet']);
  const game={owned,player:{translation:()=>position},grounded:true,fuel:0};
  mine.gold=130;
  position.x=109;
  assert.equal(mine.buy(game),false);
  position.x=112;
  assert.ok(mine.buy(game));
  position.x=109;
  for(const [price,depth] of [[14,15],[28,76],[42,118]]){
    mine.best=depth-1;
    assert.equal(mine.buy(game),false);
    mine.best=depth;
    const balance=mine.gold;
    assert.ok(mine.buy(game));
    assert.equal(balance-mine.gold,price);
    assert.equal(game.fuel,mine.fuelLimit);
  }
  assert.equal(mine.buy(game),false);
  assert.ok(mine.surface+7+mine.fuelLimit*8+3<mineHeight);
  position.x=106;
  assert.ok(mine.buy(game));
  assert.equal(mine.gold,0);
  assert.ok(owned.has('drill'));
});

test('seeded galleries have a clear patrol floor, a distinct ore and a richer wall deposit',()=>{
  for(const seed of [0,1479,1342411086,0xffffffff]){
    const mine=new Goldshaft(seed);
    const {layout,patrols}=mine.level();
    const seen=new Set();
    for(const enemy of patrols){
      const x=Math.floor(enemy.x),y=enemy.y,d=mine.surface-y;
      assert.ok(d>=18);
      if(enemy.boss){
        for(let col=Math.floor(enemy.left);col<=enemy.right;col++){
          const top=arenaFloor(enemy,col+.5);
          const base=col+(top-1)*mineWidth;
          assert.ok(layout.solid[base]===M.Bedrock || layout.reinforced.has(base));
          for(let j=0;j<4;j++)assert.equal(layout.solid[col+(top+j)*mineWidth],M.Air);
        }
        continue;
      }
      const zone=mine.region(d);
      seen.add(zone);
      const rock=[M.Clay,M.Crystal,M.Ice,M.Obsidian][zone];
      for(let dx=-2;dx<=2;dx++){
        assert.equal(layout.solid[x+dx+(y-1)*mineWidth],rock);
        for(let j=0;j<3;j++)assert.equal(layout.solid[x+dx+(y+j)*mineWidth],M.Air);
      }
      const side=x%48>24 ? 1 : -1;
      const wall=x+side*[6,7,9,6][zone]+y*mineWidth;
      assert.equal(layout.solid[wall],rock);
      assert.equal(mine.ore[wall],zone+2);
    }
    assert.equal(seen.size,4);
    for(let d=34;d<10000;d+=42)assert.notEqual(mine.region(d),mine.region(d+42));
  }
});

test('travelling through the mine retains nearby patrols and does not restore cleared rooms',t=>{
  const mine=new Goldshaft(340);
  const game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const first=game.monsters.find(m=>m.kind==='spider'&&Math.abs(m.x-120)<12);
  const kept=game.monsters.find(m=>m.y<100);
  const home=kept.spawnPoint.y;
  const y=kept.y;
  first.hearts=0;
  mine.defeated(first);
  let group=game.monsters;
  function shift(to){
    const dy=to-mine.offset;
    mine.shift(game.cave,to);
    group=mine.residents(game.cave,group,dy);
    const reference=new Goldshaft(mine.seed);
    reference.offset=to;
    const fresh=reference.level();
    assert.deepEqual(game.cave.solid,fresh.layout.solid);
    assert.deepEqual(mine.ore,reference.ore);
    assert.ok(group.length<80);
    assert.equal(new Set(group.map(m=>m.spawnPoint.x+'/'+m.spawnPoint.y)).size,group.length);
  }
  shift(64);
  assert.ok(group.includes(kept));
  assert.equal(kept.spawnPoint.y,home+64);
  assert.equal(kept.y,y+64);
  for(let i=2;i<=10;i++)shift(i*64);
  for(let i=9;i>=0;i--)shift(i*64);
  const save=mine.save(game);
  const restored=new Goldshaft(mine.seed,save);
  const hasSpider=m=>m.kind==='spider'&&m.x===first.x&&m.y===first.y;
  assert.ok(!group.some(hasSpider));
  assert.ok(!restored.level(save).patrols.some(hasSpider));
});

function collectOre(mine,cave,i){
  const p={x:i%mineWidth+.5,y:Math.floor(i/mineWidth)+.5};
  for(let n=0;n<18;n++)mine.stepOre(cave,p,STEP);
}

test('tungsten has a pickaxe detour and a drill can extract its bonus once',()=>{
  const mine=new Goldshaft(431);
  const cave=new Cave(mine.seed,mine.level().layout);
  mine.shift(cave,192);
  const i=cave.solid.findIndex((material,index)=>material===M.Tungsten && index%mineWidth===120 && mine.ore[index]);
  assert.ok(i>=0);
  const y=Math.floor(i/mineWidth);
  assert.ok(!cave.canDig(120,y,120.5,y+1.5,'pickaxe'));
  assert.ok(cave.solid[i+6]!==M.Tungsten && cave.solid[i-6]!==M.Tungsten);
  cave.onTileBroken=(x,y)=>mine.excavate(x,y);
  const price=mine.ore[i];
  cave.drillAhead(120.5,y+1.55,0,-1);
  assert.equal(mine.gold,0);
  collectOre(mine,cave,i);
  assert.ok(mine.gold>=price);
  assert.equal(cave.solid[i],M.Air);
  mine.shift(cave,640);
  mine.shift(cave,192);
  assert.equal(cave.solid[i],M.Air);
  assert.equal(mine.ore[i],0);
});

test('older mines keep their explored layers across saves and use the new generator below them',t=>{
  const header={seed:496,best:76,offset:0,gold:5,tanks:1,hearts:3,fuel:3,position:{x:115,y:176.8},pickaxe:true,drill:false};
  const old=new Goldshaft(header.seed,header);
  const {layout,patrols}=old.level(header);
  assert.ok(patrols.length && patrols.every(p=>old.surface-p.y>header.best));
  assert.equal(old.title(50),'Old workings');
  const game=new Game(header.seed,old.level(header));
  t.after(()=>game.dispose());
  old.best=135;
  const next=new Goldshaft(header.seed,old.save(game));
  assert.deepEqual(next.level().layout.solid,layout.solid);
  assert.deepEqual(next.ore,old.ore);
});

test('chests sit beyond rich ore, pay once and stay collected across travel and reload',t=>{
  const mine=new Goldshaft(77),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const cache=mine.caches.find(c=>Math.abs(c.x-120)<23);
  assert.ok(cache);
  const x=Math.floor(cache.x),y=cache.y,side=Math.sign(x-120);
  assert.ok(mine.ore[y*mineWidth+x-side*3]);
  assert.equal(game.cave.solid[(y-1)*mineWidth+x],M.Bedrock);
  mine.collect({x:cache.x-side*2,y:y+.8});
  assert.equal(mine.gold,0);
  mine.collect({x:cache.x,y:y+.8});
  mine.collect({x:cache.x,y:y+.8});
  assert.equal(mine.gold,cache.gold);
  assert.equal(mine.bonus,0);
  mine.shift(game.cave,512);
  mine.shift(game.cave,0);
  mine.residents(game.cave,[],0);
  assert.ok(!mine.caches.some(c=>c.id===cache.id));
  const save=mine.save(game),again=new Goldshaft(mine.seed,save);
  again.level(save);
  assert.ok(!again.caches.some(c=>c.id===cache.id));
  assert.equal(again.gold,cache.gold);
});

test('a guardian awards a core and leaves a persistent single-use chest after its finale',t=>{
  const mine=new Goldshaft(0),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const boss=game.monsters.find(m=>m.boss==='pharaoh');
  const intro=new BossIntroductions();
  assert.equal(boss.hearts,12);
  game.player.setTranslation({x:120,y:boss.y+.8},true);
  for(let n=0;n<40;n++)game.step(0);
  assert.equal(game.activeBoss,null);
  assert.equal(intro.begin(game),undefined);
  assert.equal(boss.x,boss.spawnPoint.x);
  const toward=Math.sign(boss.x-120);
  game.player.setTranslation({x:boss.x-toward*1.35,y:boss.y+.8},true);
  assert.equal(game.activeBoss,boss);
  assert.equal(gameplayTheme(game,null,boss.x,boss.y),'guardian');
  assert.equal(intro.begin(game).name,'The Knocker');
  boss.hearts=1;
  assert.ok(game.strikeMonster({x:toward,y:0},'shovel',true));
  assert.ok(game.bossEnding);
  assert.equal(mine.gold,0);
  assert.equal(mine.trophies.length,0);
  const bursts=[];
  game.rewards.onBossCoins=p=>bursts.push(p);
  for(let i=0;i<500 && game.bossEnding;i++)game.step(0);
  assert.equal(mine.gold,3);
  assert.equal(bursts.length,1);
  assert.equal(game.rewards.drops.length,4);
  assert.equal(mine.cores,1);
  assert.equal(game.maxHearts,3);
  assert.equal(game.hearts,3);
  assert.equal(mine.extraHearts,0);
  const [chest]=mine.trophies;
  assert.equal(chest.gold,15);
  assert.equal(chest.x,boss.spawnPoint.x);
  assert.equal(chest.y,boss.spawnPoint.y);
  assert.ok(!mine.openChest({x:120,y:chest.y+.8}));
  mine.defeated(boss);
  const save=mine.save(game);
  game.player.setTranslation({x:chest.x,y:chest.y+.8},true);
  while(game.rewardReveal)game.step(0);
  const claim=game.openGuardianChest();
  assert.ok(claim.heart && claim.item.id==='gloves' && claim.gold===15);
  assert.equal(mine.newFind,undefined);
  assert.equal(game.maxHearts,4);
  assert.equal(game.hearts,4);
  assert.ok(!game.openGuardianChest());
  const restored=new Goldshaft(mine.seed,save);
  assert.ok(!restored.level(save).patrols.some(m=>m.boss==='pharaoh'));
  assert.ok(restored.level(save).patrols.some(m=>m.boss==='bear'));
  assert.equal(restored.guardianHearts,0);
  assert.deepEqual(restored.trophies,[{...chest,gold:15}]);
  const edge={x:chest.x+2.3,y:chest.y-.2};
  const flights=[];
  restored.onTreasure=(p,_gem,source)=>flights.push({p,source});
  assert.ok(!restored.openChest({...edge,y:chest.y-1.2}));
  assert.ok(!restored.openChest({...edge,x:chest.x+3}));
  assert.equal(restored.equip('gloves'),false);
  const prize=restored.openChest(edge);
  assert.equal(prize.gold,15);
  assert.equal(restored.guardianHearts,1);
  assert.equal(prize.item.id,'gloves');
  assert.equal(restored.equip('gloves'),true);
  assert.equal(restored.equip('turbine'),false);
  assert.equal(restored.chestAt(edge),undefined);
  assert.equal(restored.chestAt(edge,true).gold,0);
  assert.ok(!restored.openChest(chest));
  assert.equal(restored.gold,18);
  assert.deepEqual(flights,[{p:{x:chest.x,y:chest.y+1.35},source:'chest'}]);
  const after=new Goldshaft(mine.seed,restored.save(game));
  after.level();
  assert.equal(after.trophies[0].gold,0);
  assert.equal(after.chestAt(edge,true).gold,0);
  assert.equal(after.chestAt(edge),undefined);
  assert.equal(after.cores,1);
  assert.equal(after.guardianHearts,1);
  assert.ok(!after.openChest(chest));
  const older=new Goldshaft(mine.seed,{...save,pendingHearts:undefined,gold:0});
  older.level();
  assert.equal(older.guardianHearts,1);
  assert.ok(older.openChest(edge));
  assert.equal(older.gold,18);
  assert.equal(older.guardianHearts,1);
  const legacy=new Goldshaft(mine.seed,{...save,unclaimed:undefined});
  legacy.level();
  assert.equal(legacy.trophies[0].gold,0);
  assert.ok(!legacy.openChest(chest));
});

test('streamed lairs have stable floors and recurring bosses scale without stacking upgrades on travel',t=>{
  const mine=new Goldshaft(655),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const group=new Set();
  const intro=new BossIntroductions();
  for(let n=0;n<18;n++){
    const d=60+n*84;
    while(mine.surface-d<64){
      mine.shift(game.cave,mine.offset+bandHeight);
      game.monsters=mine.residents(game.cave,game.monsters,bandHeight);
    }
    const fresh=new Goldshaft(mine.seed);
    fresh.offset=mine.offset;
    const rebuilt=fresh.level().layout;
    assert.deepEqual(game.cave.solid,rebuilt.solid);
    assert.deepEqual(game.cave.lava,rebuilt.lava);
    assert.deepEqual(game.cave.water,rebuilt.water);
    const y=mine.surface-d;
    const boss=game.monsters.find(m=>m.boss && m.spawnPoint.y===y);
    group.add(boss.spawnPoint.warden);
    if(n%9===8){
      assert.deepEqual(group,new Set(['knocker','hart','wyrm','spore','bell','beetle','toad','moth','elder']));
      group.clear();
    }
    assert.equal(boss.hearts,n<6?12+5*n:42+n-6);
    const chest=mine.chestPosition(boss);
    for(let i=-1;i<=1;i++)assert.equal(arenaFloor(boss.spawnPoint,chest.x+i),y);
    assert.equal(boss.spawnPoint.burrows,boss.boss==='serpent');
    const landmark=mine.landmark({x:120,y:y+.8});
    assert.equal(landmark.guardian.kind,boss.boss);
    assert.ok(!mine.fighting(boss,{x:120+landmark.side*5,y:y+8.8}));
    game.player.setTranslation({x:boss.x,y:y+.8},true);
    assert.equal(intro.begin(game).name,landmark.guardian.name);
    intro.advance(5);
    assert.equal(intro.begin(game),undefined);
    for(let x=Math.floor(boss.spawnPoint.left);x<=boss.spawnPoint.right;x++){
      const top=arenaFloor(boss.spawnPoint,x+.5);
      assert.ok(game.cave.solid[(top-1)*mineWidth+x]);
      for(const tool of ['pickaxe','drill'])assert.ok(!game.cave.canDig(x,top-1,x+.5,top+.8,tool));
    }
    const patrol=game.monsters.find(m=>!m.boss && mine.surface-m.spawnPoint.y>400);
    if(n>=6)assert.ok(patrol.hearts>=5);
  }
});

test('larger guardian lairs preserve old tunnels and leave headroom on both sides',t=>{
  const seed=1706281145;
  const mine=new Goldshaft(seed);
  const game=new Game(seed,mine.level());
  t.after(()=>game.dispose());
  const floor=mine.surface-60;
  const first=mine.landmark({x:120,y:floor+.8});
  assert.equal(first.guardian.style,'hart');
  const at=(d,tile,row,side)=>120+tile*side+(mine.surface-d+row)*mineWidth;
  for(let tile=4;tile<28;tile++){
    for(let j=0;j<8;j++)assert.equal(game.cave.solid[at(60,tile,j,first.side)],M.Air);
  }
  const header={...mine.save(game),best:60};
  assert.deepEqual(new Goldshaft(seed,header).level(header).layout.solid,game.cave.solid);
  delete header.largeLairsFrom;
  const resumed=new Goldshaft(seed,header);
  const layout=resumed.level(header).layout;
  assert.equal(layout.solid[at(60,24,1,first.side)],M.Bedrock);
  const next=resumed.landmark({x:120,y:mine.surface-144+.8});
  assert.equal(layout.solid[at(144,24,1,next.side)],M.Air);
});

test('a fatal hit drops gold once at an absolute depth and clears the deep window',t=>{
  const header={seed:890,best:164,offset:64,gold:12,tanks:1,hearts:3,fuel:3,position:{x:120,y:82},pickaxe:true,drill:false,legacyUntil:0};
  const mine=new Goldshaft(header.seed,header);
  const game=new Game(header.seed,mine.level(header));
  t.after(()=>game.dispose());
  game.takeDamage(3,'bite');
  const save=mine.save(game);
  assert.deepEqual(save.position,mine.home());
  assert.equal(save.offset,0);
  assert.equal(save.gold,11);
  assert.equal(save.bags.length,1);
  assert.equal(save.bags[0].gold,1);
  assert.ok(Math.abs(save.bags[0].depth-158)<5);
  for(let i=0;i<500 && game.dead;i++)game.step(0);
  assert.equal(game.respawns,1);
  assert.equal(mine.offset,0);
  assert.equal(game.player.translation().x,mine.home().x);
  assert.equal(game.hearts,game.maxHearts);
  assert.equal(mine.gold,11);
  assert.deepEqual(mine.bags,save.bags);
  assert.ok(game.owned.has('pickaxe'));
  const loaded=new Goldshaft(save.seed,save),next=new Game(save.seed,loaded.level(save));
  t.after(()=>next.dispose());
  loaded.shift(next.cave,64);
  const bag=loaded.bags[0],y=loaded.surface-bag.depth;
  assert.ok(next.cave.solid[Math.floor(bag.x)+(y-1)*mineWidth]);
  next.player.setTranslation({x:bag.x,y:y+.8},true);
  for(let i=0;i<10;i++)next.step(0);
  assert.equal(loaded.gold,12);
  assert.equal(loaded.save(next).bags.length,0);
  assert.equal(save.bags.length,1);
  assert.ok(game.monsters.some(m=>m.kind==='spider'&&m.spawnPoint.y===mine.surface-18));
});

test('only the deepest sample pays at the lodge and it cannot be sold again on reload',t=>{
  const mine=new Goldshaft(556);
  const game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const collect=d=>{
    const row=mine.surface-1-d;
    const x=mine.ore.subarray(row*mineWidth,(row+1)*mineWidth).findIndex(n=>n>0);
    assert.ok(x>=0);
    game.cave.solid[row*mineWidth+x]=M.Air;
    mine.excavate(x,row);
    collectOre(mine,game.cave,row*mineWidth+x);
  };
  collect(18);
  assert.equal(mine.bonus,8);
  collect(39);
  assert.equal(mine.bonus,14);
  collect(18);
  assert.equal(mine.bonus,14);
  collect(81);
  assert.equal(mine.bonus,22);
  collect(123);
  assert.equal(mine.bonus,32);
  mine.reserve=1.2;
  const before=mine.save(game);
  const loaded=new Goldshaft(before.seed,before,mine.cuts);
  assert.equal(loaded.bonus,32);
  assert.equal(loaded.reserve,1.2);
  loaded.visitLodge(game,loaded.home());
  assert.equal(loaded.gold,before.gold,'flying past the lodge does not pay');
  game.grounded=true;
  loaded.visitLodge(game,{...loaded.home(),x:120});
  assert.equal(loaded.bonus,32);
  loaded.visitLodge(game,loaded.home());
  loaded.visitLodge(game,loaded.home());
  assert.equal(loaded.gold,before.gold+32);
  assert.equal(loaded.reserve,loaded.reserveLimit);
  const after=loaded.save(game);
  assert.equal(after.sample,0);
  assert.equal(new Goldshaft(after.seed,after).bonus,0);
});

test('landing draws only the fuel needed and a depleted reserve cannot strand the miner',()=>{
  const mine=new Goldshaft(271);
  assert.equal(mine.refill(3,1),3);
  assert.equal(mine.reserve,4.5);
  assert.equal(mine.refill(2.5,1),3);
  assert.equal(mine.reserve,4);
  assert.equal(mine.refill(0,1),3);
  assert.equal(mine.reserve,1);
  let fuel=mine.refill(0,1);
  assert.ok(fuel>1 && fuel<1.5);
  assert.equal(mine.reserve,0);
  for(let i=0;i<240;i++)fuel=mine.refill(fuel,1/60);
  assert.equal(fuel,3);
  assert.equal(mine.reserve,0);
});

test('death forfeits the sample but preserves tools and balances below ten gold',t=>{
  const mine=new Goldshaft(258);
  const game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  mine.sample=84;mine.reserve=.5;mine.gold=7;
  game.takeDamage(3,'fall');
  const save=mine.save(game);
  assert.equal(save.sample,0);
  assert.equal(save.reserve,mine.reserveLimit);
  for(let f=0;f<500 && game.dead;f++)game.step(0);
  assert.equal(mine.lostBonus,22);
  assert.deepEqual(mine.bags,[]);
  assert.equal(mine.gold,7);
  assert.equal(mine.bonus,0);
  assert.ok(game.owned.has('jet'));
});

test('tool upgrades require discovery and payment, survive reload and improve real mining',t=>{
  const mine=new Goldshaft(163);
  const game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const pos=mine.home();
  const buyer={player:{translation:()=>pos},owned:game.owned,grounded:true};
  pos.x=112;
  mine.gold=6;
  assert.ok(mine.buy(buyer));
  mine.gold=100;
  assert.equal(mine.buy(buyer),false);
  mine.best=34;
  assert.ok(mine.buy(buyer));
  assert.equal(game.swingRate('pickaxe'),1.3);
  assert.equal(game.swingRate('shovel'),1);
  assert.equal(mine.buy(buyer),false);
  pos.x=106;
  assert.equal(mine.buy(buyer),false);
  mine.best=76;
  assert.ok(mine.buy(buyer));
  assert.equal(mine.gold,40);
  mine.best=118;pos.x=112;
  assert.equal(mine.buy(buyer),false);
  mine.gold=117;
  assert.ok(mine.buy(buyer));
  assert.equal(mine.buy(buyer),false);
  pos.x=106;
  assert.equal(mine.buy(buyer),false);
  mine.best=172;
  assert.ok(mine.buy(buyer));
  assert.equal(mine.gold,0);
  const save=mine.save(game);
  const loaded=new Goldshaft(save.seed,save);
  const restored=new Game(save.seed,loaded.level(save));
  t.after(()=>restored.dispose());
  assert.equal(loaded.pickLevel,2);
  assert.equal(loaded.cooled,true);
  assert.ok(restored.owned.has('drill'));
  assert.equal(restored.swingRate('pickaxe'),1.3);
  for(let i=0;i<6;i++)restored.step(0);
  const p=restored.player.translation();
  const x=Math.floor(p.x),y=Math.floor(p.y)-1;
  restored.cave.solid[x+y*mineWidth]=M.Stone;
  assert.ok(restored.dig(x,y,'pickaxe',{x:0,y:-1},true));
  assert.equal(restored.cave.solid[x+y*mineWidth],M.Air);
  restored.heatDrill(M.Stone);
  assert.ok(Math.abs(restored.drillHeat-.65*.76*2/3)<1e-6);
});

test('rare seams stay off the bore and sealed pools survive every split across streaming bands',()=>{
  for(const seed of [0,1479,1706281145]){
    const mine=new Goldshaft(seed);
    const cave=new Cave(seed,mine.level().layout);
    const initial=mine.ore.slice();
    for(const d of [46,88,130]){
      const zone=mine.region(d),price=[0,16,20,24][zone];
      const i=initial.indexOf(price,(mine.surface-d+2)*mineWidth);
      assert.equal(Math.abs(i%mineWidth-120),21);
      const side=Math.sign(i%mineWidth-120);
      assert.match(mine.prospect({x:120,y:mine.surface-d+.8}),side<0 ? /west/ : /east/);
      assert.equal(cave.solid[i],zone===1 ? M.Tungsten : zone===2 ? M.Ice : M.Obsidian);
      if(zone===1)continue;
      const pool=zone===2 ? cave.water : cave.lava;
      const at=(t,j)=>(mine.surface-d+j)*mineWidth+120+t*side;
      assert.equal(cave.solid[at(11,0)],M.Bedrock);
      assert.ok(pool[at(7,0)]>.4 && pool[at(7,0)]<.8);
      for(let t=6;t<(zone===2 ? 19 : 17);t++){
        assert.equal(cave.solid[at(t,-3)],M.Bedrock);
        for(const j of [-2,-1]){
          assert.equal(pool[at(t,j)],1);
          assert.equal(cave.solid[at(t,j)],M.Air);
        }
      }
    }
    for(const offset of [64,128,192,256,320,384,448,512,576,640,576,512,64,0]){
      mine.shift(cave,offset);
      const direct=new Goldshaft(seed);
      direct.offset=offset;
      const {layout}=direct.level();
      assert.deepEqual(cave.water,layout.water);
      assert.deepEqual(cave.lava,layout.lava);
      assert.deepEqual(mine.ore,direct.ore);
      for(let y=0;y<mineHeight;y++)for(const x of [119,120]){
        const i=y*mineWidth+x;
        assert.equal(cave.water[i]+cave.lava[i],0);
      }
    }
  }
});

test('protection must be earned in order, and a return trip cannot duplicate a rare deposit',t=>{
  const mine=new Goldshaft(105);
  const level=mine.level();
  level.spawn={x:103,y:mine.surface+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  for(let i=0;i<15;i++)game.step(0);
  mine.gold=48;
  mine.best=46;
  assert.equal(mine.buy(game),false);
  game.owned.add('pickaxe');
  const air=game.maxOxygen;
  assert.ok(mine.buy(game));
  assert.equal(game.maxOxygen,2*air);
  assert.equal(game.oxygen,2*air);
  assert.equal(mine.buy(game),false);
  assert.equal(game.heatProtected,false);
  mine.best=88;
  assert.ok(mine.buy(game));
  assert.equal(game.heatProtected,true);
  assert.equal(mine.gold,0);
  const i=mine.ore.indexOf(20),x=i%mineWidth,y=Math.floor(i/mineWidth);
  game.cave.solid[i]=M.Air;
  mine.excavate(x,y);
  assert.equal(mine.gold,0);
  collectOre(mine,game.cave,i);
  assert.equal(mine.gold,20);
  assert.match(mine.feedback.next().text,/Glacier pearl/);
  const save=mine.save(game);
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  const {layout}=loaded.level(save);
  assert.equal(loaded.thermo,true);
  assert.equal(loaded.scuba,true);
  assert.equal(layout.solid[i],M.Air);
  assert.equal(loaded.ore[i],0);
  loaded.excavate(x,y);
  assert.equal(loaded.gold,20);
});

test('frontier routes keep their prizes, air and return routes across streaming',()=>{
  for(const seed of [0,1479,1706281145,0xffffffff]){
    const mine=new Goldshaft(seed);
    mine.offset=192;
    const cave=new Cave(seed,mine.level().layout);
    const rooms=[...mine.frontierRooms()].filter(r=>r.d<=298);
    assert.deepEqual(rooms.map(r=>r.d),[214,256,298]);
    assert.deepEqual(rooms.map(r=>[r.zone,r.vein.value]).sort(),[[4,30],[5,38],[6,46]]);
    for(const {floor,side,zone,vein,prizeY} of rooms){
      const cell=(t,h)=>(floor+h)*mineWidth+120+side*t;
      const prize=cell(21,prizeY);
      assert.equal(mine.ore[prize],vein.value);
      assert.match(mine.prospect({x:120,y:floor+.8}),new RegExp(vein.gem));
      if(zone===4){
        for(let t=6;t<=20;t++){
          assert.equal(cave.water[cell(t,-2)],1);
          assert.equal(cave.solid[cell(t,-2)],M.Air);
        }
        assert.equal(cave.solid[cell(9,0)],M.Bedrock);
        assert.equal(cave.solid[cell(16,0)],M.Bedrock);
        assert.equal(cave.water[cell(12,0)],0);
        assert.equal(cave.solid[cell(12,1)],M.Air);
      }else if(zone===5){
        assert.equal(cave.solid[cell(9,-1)],M.Tungsten);
        for(let t=11;t<=15;t++){
          assert.equal(cave.solid[cell(t,0)],M.Bedrock);
          assert.equal(cave.solid[cell(t,-2)],M.Air);
        }
      }else{
        assert.equal(cave.solid[cell(9,1)],M.Bedrock);
        assert.equal(cave.solid[cell(12,-3)],M.Air);
        assert.equal(cave.solid[cell(16,3)],M.Bedrock);
        assert.equal(cave.solid[cell(20,5)],M.Air);
      }
      const before=mine.gold;
      cave.solid[prize]=M.Air;
      mine.excavate(prize%mineWidth,Math.floor(prize/mineWidth));
      assert.equal(mine.gold,before);
      collectOre(mine,cave,prize);
      assert.equal(mine.gold,before+vein.value);
      assert.match(mine.feedback.next().text,new RegExp(vein.gem));
      mine.shift(cave,512);
      mine.shift(cave,192);
      assert.equal(mine.ore[prize],0);
      assert.equal(cave.solid[prize],M.Air);
      assert.equal(mine.prospect({x:120,y:floor+.8}),undefined);
    }
  }
});

test('older runs retain explored pockets and guardians across the first frontier save',t=>{
  const seed=452;
  const header={seed,legacyUntil:0,pocketsFrom:0,encountersFrom:0,best:326,offset:256,
    gold:13,tanks:1,hearts:3,fuel:3,position:{x:120,y:106.8},pickaxe:true,drill:true};
  const mine=new Goldshaft(seed,header);
  assert.equal(mine.frontierFrom,370);
  assert.ok(mine.region(298)<4);
  const game=new Game(seed,mine.level(header));
  t.after(()=>game.dispose());
  assert.equal(mine.landmark({x:120,y:mine.surface-312+.8}).guardian.name,'The Knocker');
  const save=mine.save(game);
  const restored=new Goldshaft(seed,{...save,best:493});
  assert.equal(restored.frontierFrom,370);
  assert.equal(restored.region(370),4);
  assert.deepEqual(restored.level(save).layout.solid,game.cave.solid);
});

test('a migrated lake keeps its bed when the bottom row streams in on its own',()=>{
  const seed=452;
  const save={seed,best:1480,offset:1344,legacyUntil:0,pocketsFrom:0,encountersFrom:0,
    gold:0,tanks:1,hearts:3,fuel:3,position:{x:120,y:40.8},pickaxe:true,drill:true};
  const mine=new Goldshaft(seed,save);
  const cave=new Cave(seed,mine.level(save).layout);
  mine.shift(cave,save.offset+bandHeight);
  const room=[...mine.frontierRooms()].find(r=>r.d===1516);
  assert.equal(room.zone,4);
  assert.equal(room.floor-5,bandHeight-1);
  const direct=new Goldshaft(seed,{...save,offset:mine.offset});
  const {layout}=direct.level();
  for(let t=5;t<=21;t++){
    const i=(room.floor-5)*mineWidth+120+room.side*t;
    assert.equal(layout.solid[i],M.Bedrock);
    assert.equal(cave.solid[i],layout.solid[i]);
  }
});

test('the Dreamer throws twice in phase two and leaves a recovery opening',t=>{
  for(const late of [false,true]){
    const mine=new Goldshaft(1706281145);
    mine.offset=256;
    const game=new Game(mine.seed,mine.level());
    t.after(()=>game.dispose());
    const boss=game.monsters.find(m=>m.spawnPoint.warden==='spore');
    assert.equal(mine.guardian(boss).name,'The Dreamer Below');
    if(late)boss.hearts=5;
    const gun=boss.arsenal;
    const target={x:boss.x-7,y:boss.y+.8};
    let throws=0;
    for(let i=0;i<600&&!gun.resting;i++){
      gun.step(game.physics,boss,target,new RAPIER.Ball(.35),1/60);
      if(gun.fired){
        assert.equal(gun.shot.kind,'grenade');
        throws++;
      }
      assert.equal(gun.flight,null);
    }
    assert.equal(throws,late?2:1);
    assert.ok(boss.opening);
    boss.resetBoss();
    assert.equal(gun.resting,false);
  }
});

test('the Shade warns before sending floor waves and clears them on reset',t=>{
  const mine=new Goldshaft(1);
  mine.offset=320;
  const game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const boss=game.monsters.find(m=>m.spawnPoint.warden==='bell');
  assert.equal(mine.guardian(boss).name,'The Tolling Shade');
  const p={x:boss.x-Math.sign(boss.x-120)*7,y:boss.y+.8};
  game.player.setTranslation(p,true);
  for(let i=0;i<30;i++)game.step(0);
  assert.equal(game.activeBoss,boss);
  assert.ok(boss.attackTime>0 && boss.slam.radius<0);
  for(let i=0;i<120 && boss.slam.radius<0;i++)game.step(0);
  assert.ok(boss.slam.radius>=0);
  assert.equal(boss.slam.floor,boss.spawnPoint.y);
  for(let i=0;i<100 && game.hearts===3;i++)game.step(0);
  assert.equal(game.hearts,2);
  assert.ok(boss.opening);
  boss.resetBoss();
  assert.equal(boss.slam.radius,-1);
});

test('pre-expansion saves finish their five-guardian rotation and keep the new boundary on reload',t=>{
  const seed=1706281145;
  const header={seed,shuffled:true,encountersFrom:0,offset:384,best:565,gold:3,tanks:1,hearts:3,
    fuel:3,position:{x:120,y:80},pickaxe:true,drill:false};
  const mine=new Goldshaft(seed,header),game=new Game(seed,mine.level(header));
  t.after(()=>game.dispose());
  const roster=m=>Array.from({length:14},(_,i)=>m.landmark({x:120,y:m.surface-60-84*i+.8}).guardian.style);
  const old=roster(mine);
  assert.deepEqual(old.slice(5,10).sort(),['bell','hart','knocker','spore','wyrm']);
  assert.deepEqual(old.slice(10).sort(),['beetle','elder','moth','toad']);
  const loaded=new Goldshaft(seed,{...mine.save(game),best:1060});
  assert.deepEqual(roster(loaded),old);
});

for(const [style,d,offset] of [['elder',480,384],['beetle',564,512],['moth',648,576],['toad',732,640]]){
  test(style+' commits, threatens a stationary miner, then leaves a safe damage window',t=>{
    for(const late of [false,true]){
      const mine=new Goldshaft(1706281145);
      mine.offset=offset;
      const game=new Game(mine.seed,mine.level());
      t.after(()=>game.dispose());
      const boss=game.monsters.find(m=>m.boss && m.y===mine.surface-d);
      assert.equal(boss.spawnPoint.warden,style);
      if(late)boss.hearts=8;
      const x=boss.x-Math.sign(boss.x-120)*(style==='moth'?5:6);
      game.player.setTranslation({x,y:boss.y+.8},true);
      for(let i=0;i<240 && !boss.opening;i++)game.step(0);
      assert.equal(boss.attackPhase,late?2:1);
      assert.ok(game.hearts<3,'an idle miner should be hit');
      assert.ok(boss.opening);
      if(boss.caster){
        assert.equal(boss.castX,x);
        assert.equal(hazardCount(style,true),hazardCount(style,false)+(style==='toad'?1:2));
        for(let i=0;i<hazardCount(style,late);i++)assert.ok(!deepHazard(boss,style,i)?.active);
      }
      const hp=boss.hearts;
      boss.hit(-boss.facing,'pickaxe');
      assert.ok(hp-boss.hearts>=1.5);
      boss.resetBoss();
      assert.equal(boss.attackTime,null);
      assert.ok(!boss.opening);
      if(boss.caster)assert.equal(deepHazard(boss,style,0),undefined);
    }
  });
}

test('arena migration keeps the ice road out of an already explored gallery',t=>{
  const seed=1706281145;
  const header={seed,shuffled:true,largeLairsFrom:0,encountersFrom:0,offset:0,best:64,gold:3,tanks:1,
    hearts:3,fuel:3,position:{x:111.5,y:116.81},pickaxe:true,drill:false};
  const mine=new Goldshaft(seed,header),game=new Game(seed,mine.level(header));
  t.after(()=>game.dispose());
  const hart=game.monsters.find(m=>m.spawnPoint.warden==='hart');
  assert.equal(hart.spawnPoint.arenaSide,undefined);
  assert.equal(game.cave.solid[111+(mine.surface-61)*mineWidth],M.Bedrock);
  assert.ok(game.monsters.find(m=>m.spawnPoint.warden==='knocker').spawnPoint.arenaSide);
  mine.best=146;
  const saved=mine.save(game);
  assert.deepEqual(new Goldshaft(seed,saved).level(saved).layout.solid,game.cave.solid);
});

test('guardian rooms on both sides have distinct footing, pillars, water and heat',()=>{
  const sides=new Map();
  for(let seed=1;seed<=12;seed++){
    const mine=new Goldshaft(seed);
    for(let i=0;i<9;i++){
      const d=60+i*84;
      mine.offset=Math.floor((d-16)/64)*64;
      const {layout,patrols}=mine.level();
      const area=patrols.find(a=>a.y===mine.surface-d && a.warden);
      const {warden:style,arenaSide:side}=area;
      sides.set(style,(sides.get(style)??0)|(side===1 ? 1 : 2));
      const cell=(col,row)=>120+col*side+(area.y+row)*mineWidth;
      const at=(col,row)=>layout.solid[cell(col,row)];
      assert.equal(at(16,0),M.Air);
      assert.equal(at(4,0),M.Air);
      assert.equal(at(4,1),M.Air);
      if(style==='hart'){
        assert.equal(at(9,-1),M.Ice);
        assert.equal(at(15,-1),M.Snow);
      }
      if(style==='beetle')assert.ok(layout.lava[cell(11,-1)]>0 && layout.lava[cell(19,-1)]>0);
      if(style==='elder')assert.ok(layout.water[cell(9,0)]>0 && at(12,0)===M.Wood);
      if(style==='toad' || style==='wyrm')assert.ok(layout.water[cell(9,-1)]>0 && !layout.water[cell(16,-1)]);
      if(style==='moth')assert.ok(at(8,1)===M.Crystal && at(19,2)===M.Crystal);
      if(style==='bell')assert.equal(at(7,0),M.Foundation);
      if(style==='knocker')assert.equal(at(7,1),M.Wood);
      if(style==='spore')assert.equal(at(9,0),M.Crystal);
    }
  }
  assert.equal(sides.size,9);
  for(const [name,mask] of sides)assert.equal(mask,3,name);
});

test('each guardian changes position in combat and resets cleanly mid-move',t=>{
  for(let i=0;i<9;i++){
    const d=60+84*i,mine=new Goldshaft(1706281145);
    mine.offset=Math.floor((d-16)/64)*64;
    const level=mine.level();
    const area=level.patrols.find(a=>a.warden && a.y===mine.surface-d);
    const x=120.5+area.arenaSide*(area.warden==='moth'?11:9);
    level.spawn={x,y:arenaFloor(area,x)+.81};
    const game=new Game(mine.seed,level);
    t.after(()=>game.dispose());
    const boss=game.monsters.find(m=>m.spawnPoint.warden===area.warden);
    let moved=false;
    for(let frame=0;frame<590 && !game.dead;frame++){
      game.step(0);
      if(Math.abs(boss.x-area.x)>3 && (!boss.travel || boss.travel.moving)){
        moved=true;
        if(boss.travel)assert.equal(boss.canAttack,false);
        break;
      }
    }
    assert.ok(moved,area.warden);
    assert.equal(game.activeBoss,boss);
    boss.resetBoss();
    assert.equal(boss.x,area.x);
    assert.equal(boss.y,boss.spawnPoint.y);
    assert.ok(!boss.travel?.moving);
    assert.equal(boss.attackTime,null);
    assert.ok(!boss.arsenal?.shot);
  }
});

test('the starter jet can enter every lair, cross to the middle and retreat to the bore',()=>{
  for(const seed of [1706281145,1479]){
    for(let d=60;d<=732;d+=84){
      const mine=new Goldshaft(seed);
      mine.offset=Math.floor((d-16)/bandHeight)*bandHeight;
      const level=mine.level();
      const area=level.patrols.find(a=>a.y===mine.surface-d && a.warden);
      const side=area.arenaSide,shaft=mineWidth/2+.5;
      level.spawn={x:shaft+side*3.48,y:area.y+.81};
      const game=new Game(seed,level);
      try{
        const height=area.warden==='moth' ? 3.63 : area.warden==='knocker' ? 3.56 : 2.9;
        let returning=false,exited=false;
        for(let frame=0;frame<450 && !game.dead;frame++){
          const p=game.player.translation(),distance=(p.x-shaft)*side;
          if(distance>13.5){
            assert.equal(game.activeBoss?.spawnPoint.warden,area.warden);
            returning=true;
          }
          if(returning && distance<3.48 && !game.activeBoss){exited=true;break;}
          const jet=p.y<mine.surface-d+height && game.player.linvel().y<4;
          game.step(returning ? -side : side,{jet});
        }
        assert.ok(exited,area.warden+' on seed '+seed);
      }finally{game.dispose();}
    }
  }
});

test('guardians alternate committed attacks with harmless tells and recoveries',()=>{
  for(let i=0;i<9;i++){
    const d=60+84*i,mine=new Goldshaft(1706281145);
    mine.offset=Math.floor((d-16)/64)*64;
    const level=mine.level();
    const area=level.patrols.find(a=>a.warden && a.y===mine.surface-d);
    const style=area.warden;
    const x=120.5+area.arenaSide*(style==='moth'?11:9);
    level.spawn={x,y:arenaFloor(area,x)+.81};
    const game=new Game(mine.seed,level);
    try{
      const boss=game.monsters.find(m=>m.spawnPoint.warden===style);
      const attacks=new Set();
      let tell=false,live=false,recovery=false,aim;
      for(let f=0;f<1050 && !game.dead;f++){
        game.step(0);
        if(boss.arsenal?.shot)attacks.add('spore');
        if(boss.attackTime===null)continue;
        if(!boss.spell){
          attacks.add('primary');
        }else{
          attacks.add(boss.spell);
          aim??=boss.castX;
          assert.equal(boss.castX,aim,style);
          const parts=Array.from({length:pieces[style]},(_,n)=>spellPiece(boss,n)).filter(Boolean);
          if(boss.attackTime<boss.rules.windup){
            if(parts.length)tell=true;
            assert.ok(!parts.some(p=>p.live),style);
          }
          if(boss.opening){
            recovery=true;
            assert.equal(parts.length,0,style);
          }
          const threat=parts.find(p=>p.live);
          if(threat){
            assert.ok(spellContact(boss,threat,.4),style);
            live=true;
          }
        }
        if(attacks.size===2 && (style==='spore' || recovery))break;
      }
      assert.equal(attacks.size,2,style);
      if(style!=='spore')assert.ok(tell && live && recovery,style);
      boss.resetBoss();
      assert.equal(boss.spell,undefined);
      assert.equal(spellContact(boss,level.spawn,.8),0);
    }finally{game.dispose();}
  }
});

test('Lantern Maw blocks movement with its body but only the swinging lantern takes damage',t=>{
  const mine=new Goldshaft(1706281145);
  mine.offset=640;
  const level=mine.level();
  const area=level.patrols.find(a=>a.warden==='toad');
  const x=area.x-7*area.arenaSide;
  level.spawn={x,y:arenaFloor(area,x)+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const m=game.monsters.find(m=>m.caster==='toad');
  const ball=new RAPIER.Ball(.04);
  for(const facing of [-1,1]){
    m.facing=facing;
    const point=(dx,dy)=>({x:m.x+dx*facing,y:m.y+dy});
    const lamp=point(61.5/22,53.5/22);
    assert.deepEqual(m.damageCenter,lamp);
    assert.ok(m.touches(ball,lamp));
    const aim={x:-facing,y:0},from=point(4,53.5/22);
    assert.ok(m.projectileHit(ball,from,aim,2)<1);
    assert.ok(m.strikePoint(game.physics,from,aim));
    for(const [dx,dy] of [[-2.7,.6],[2.28,.6],[2.12,1.9],[-1.6,2.9],[2.42,3.54]])
      assert.ok(!m.touches(ball,point(dx,dy)));
    assert.equal(m.projectileHit(ball,point(4,1.8),aim,8),undefined);
    assert.equal(m.strikePoint(game.physics,point(-3.7,1.6),{x:facing,y:0}),null);
    assert.ok(m.mawEdge(facing,m.y+.1,m.y+1.6)>2);
  }
  m.resetBoss();
  const poses=new Set();
  for(let i=0;i<500 && !game.dead;i++){
    game.step(0);
    const lamp=m.damageCenter;
    assert.ok(m.touches(ball,lamp));
    assert.ok(!m.touches(ball,m.center));
    assert.ok(!m.touches(ball,{x:lamp.x,y:lamp.y+.6}));
    if(m.travel.moving && m.y>area.y+1)poses.add('hop');
    if(m.opening && lamp.y-m.y<2.2)poses.add('rest');
    if(m.spell && lamp.y-m.y>2.65 && !poses.has('cast')){
      poses.add('cast');
      const hp=m.hearts;
      assert.ok(m.hit(-m.facing,'pickaxe'));
      assert.ok(hp-m.hearts>=1.5 && !m.blockFlash && m.spell);
    }
  }
  assert.deepEqual(poses,new Set(['hop','rest','cast']));
});

test('Wyrm travels through a channel and Root King only changes banks underground',()=>{
  for(const [style,d,offset] of [['wyrm',228,128],['elder',480,384]]){
    const mine=new Goldshaft(1706281145);
    mine.offset=offset;
    const level=mine.level();
    const area=level.patrols.find(a=>a.warden===style);
    const x=120.5+area.arenaSide*6;
    level.spawn={x,y:arenaFloor(area,x)+.81};
    const game=new Game(mine.seed,level);
    try{
      const boss=game.monsters.find(m=>m.spawnPoint.warden===style);
      let moving=false,steps=0;
      for(let f=0;f<600;f++){
        const last=boss.x;
        game.step(0);
        const travel=style==='elder' ? boss.travel.moving : boss.dive>0;
        if(!travel && moving)break;
        if(!travel)continue;
        moving=true;
        const delta=Math.abs(boss.x-last);
        if(style==='wyrm'){
          assert.ok(delta<.5);
          if(delta>0)steps++;
        }else{
          assert.ok(boss.concealed);
          if(delta>0){
            assert.ok(boss.travel.progress>=.5 && boss.travel.progress<.52);
            steps++;
          }
        }
      }
      assert.ok(style==='wyrm' ? steps>30 : steps===1,style);
      assert.ok(!boss.dive && !boss.concealed && !boss.travel?.moving);
    }finally{game.dispose();}
  }
});

test('Emberhorn only takes weapon hits on the moving eye, from either side',t=>{
  const mine=new Goldshaft(1706281145);
  mine.offset=512;
  const game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const m=game.monsters.find(m=>m.spawnPoint.warden==='beetle');
  const tip=new RAPIER.Ball(.04);
  for(const facing of [-1,1]){
    m.resetBoss();
    m.facing=facing;
    const eye={x:m.x+facing*38/22,y:m.y+29/22};
    assert.deepEqual(m.damageCenter,eye);
    assert.ok(m.touches(tip,eye));
    assert.ok(!m.touches(tip,m.center));
    assert.ok(!m.strikePoint(game.physics,{x:m.x-2*facing,y:eye.y},{x:facing,y:0}));
    const from={x:eye.x+facing,y:eye.y},toward={x:-facing,y:0};
    assert.ok(m.strikePoint(game.physics,from,toward));
    assert.ok(m.projectileHit(tip,from,toward,1)<.5);
    assert.equal(m.projectileHit(tip,{...from,y:eye.y+1},toward,5),undefined);
    const hp=m.hearts;
    assert.ok(m.hit(-facing,'pickaxe'));
    assert.ok(m.hearts<hp && !m.blockFlash);
  }
  m.resetBoss();
  const x=m.x-6;
  game.player.setTranslation({x,y:m.y+.8},true);
  const poses=new Set();
  for(let i=0;i<520 && !game.dead;i++){
    game.step(0);
    const {x,y}=m.damageCenter;
    if(m.spell && y-m.y>1.92)poses.add('raise');
    if(m.opening && y-m.y<1.1)poses.add('rest');
    if(!m.spell && m.vx && m.attackTime>=m.rules.windup && y-m.y<1.1)poses.add('charge');
    assert.ok(m.touches(tip,{x,y}));
    assert.ok(!m.touches(tip,{x,y:y+.5}));
    assert.ok(!m.touches(tip,m.center));
  }
  assert.deepEqual(poses,new Set(['raise','rest','charge']));
});

test('the Dreamer’s glowing eye is the only damage target through casting, recovery and travel',t=>{
  const mine=new Goldshaft(1706281145);
  mine.offset=256;
  const level=mine.level();
  const area=level.patrols.find(a=>a.warden==='spore');
  const x=area.x-7*area.arenaSide;
  level.spawn={x,y:arenaFloor(area,x)+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const m=game.monsters.find(m=>m.spawnPoint.warden==='spore');
  const tip=new RAPIER.Ball(.03);
  for(const facing of [-1,1]){
    m.facing=facing;
    const eye={x:m.x+facing*20/22,y:m.y+78/22};
    assert.deepEqual(m.damageCenter,eye);
    const from={x:eye.x+facing,y:eye.y},toward={x:-facing,y:0};
    assert.ok(m.strikePoint(game.physics,from,toward));
    assert.ok(m.projectileHit(tip,from,toward,1)<.8);
    assert.equal(m.projectileHit(tip,{...from,y:m.y+2},toward,4),undefined);
    assert.equal(m.strikePoint(game.physics,{x:m.x+facing,y:m.y+1},toward),null);
  }
  m.resetBoss();
  const poses=new Set();
  for(let f=0;f<450 && !game.dead;f++){
    game.step(0);
    const eye=m.damageCenter;
    assert.ok(m.touches(tip,eye));
    assert.ok(!m.touches(tip,m.center));
    assert.ok(!m.touches(tip,{x:eye.x+.36,y:eye.y}));
    assert.ok(!m.touches(tip,{x:eye.x,y:eye.y-.3}));
    if(m.arsenal.aiming && eye.y>m.y+3.72 && !poses.has('aim')){
      poses.add('aim');
      const hp=m.hearts;
      assert.ok(m.hit(-m.facing,'pickaxe'));
      assert.ok(hp-m.hearts>=1.5 && !m.blockFlash && m.arsenal.aiming);
    }
    if(m.opening && eye.y<m.y+3.44)poses.add('rest');
    if(m.travel.moving && m.y>area.y+1)poses.add('jump');
  }
  assert.deepEqual(poses,new Set(['aim','rest','jump']));
  m.resetBoss();
  assert.equal(m.damageCenter.y,m.y+78/22);
});

test('Vesper Moth has two moving wing targets and takes a single hit from overlapping blasts',t=>{
  const mine=new Goldshaft(1706281145);
  mine.offset=576;
  const level=mine.level();
  const area=level.patrols.find(a=>a.warden==='moth');
  const x=area.x-5*area.arenaSide;
  level.spawn={x,y:arenaFloor(area,x)+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const m=game.monsters.find(a=>a.spawnPoint.warden==='moth');
  const tip=new RAPIER.Ball(.03);
  for(const facing of [-1,1]){
    m.facing=facing;
    for(const side of [-1,1]){
      const eye={x:m.x+side*43/22,y:m.y+93/22};
      const from={x:eye.x+side,y:eye.y},toward={x:-side,y:0};
      assert.deepEqual(m.damageCentersFrom(from.x)[0],eye);
      assert.ok(m.strikePoint(game.physics,from,toward));
      const hit=m.projectileHit(tip,from,toward,8);
      assert.ok(hit>.4 && hit<.5);
      assert.ok(!m.touches(tip,{x:eye.x+side*.6,y:eye.y}));
    }
    assert.equal(m.strikePoint(game.physics,m.center,{x:facing,y:0}),null);
    assert.equal(m.projectileHit(tip,m.center,{x:0,y:1},6),undefined);
  }

  m.resetBoss();
  const poses=new Set();
  for(let i=0;i<410;i++){
    game.step(0);
    const [left,right]=m.damageCentersFrom(m.x-5);
    assert.ok(left.x<m.x && right.x>m.x);
    assert.equal(left.y,right.y);
    assert.ok(m.touches(tip,left) && m.touches(tip,right));
    assert.ok(!m.touches(tip,{x:m.x,y:left.y}));
    assert.ok(!m.touches(tip,m.center));
    if(m.travel.moving)poses.add('travel');
    if(left.y-m.y>4.5 && !poses.has('raised')){
      poses.add('raised');
      const hp=m.hearts;
      assert.ok(m.hit(1,'pickaxe'));
      assert.ok(hp-m.hearts>=1.5 && !m.blockFlash);
    }
    if(m.opening && left.y-m.y<2.8 && !poses.has('folded')){
      poses.add('folded');
      const hp=m.hearts;
      game.explode({x:m.x,y:left.y});
      assert.equal(hp-m.hearts,4);
    }
  }
  assert.deepEqual(poses,new Set(['raised','folded','travel']));
});

test('Root King only takes hits on the tapered mask as he raises his head and bows',t=>{
  const mine=new Goldshaft(1706281145);
  mine.offset=384;
  const level=mine.level();
  const area=level.patrols.find(a=>a.warden==='elder');
  const x=area.x-6*area.arenaSide;
  level.spawn={x,y:arenaFloor(area,x)+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const m=game.monsters.find(a=>a.caster==='elder');
  const tip=new RAPIER.Ball(.03);
  for(const facing of [-1,1]){
    m.facing=facing;
    const mask={x:m.x+facing*4/22,y:m.y+98/22};
    assert.deepEqual(m.damageCenter,mask);
    const from={x:mask.x+facing*1.5,y:mask.y},aim={x:-facing,y:0};
    assert.ok(m.strikePoint(game.physics,from,aim));
    assert.ok(m.projectileHit(tip,from,aim,4)<1);
    assert.equal(m.projectileHit(tip,{x:from.x,y:m.center.y},aim,4),undefined);
    assert.ok(!m.touches(tip,{x:mask.x,y:mask.y+1.15}));
    assert.ok(!m.touches(tip,{x:mask.x+.63*facing,y:mask.y-.6}));
    assert.ok(m.touches(tip,{x:mask.x,y:mask.y-.7}));
  }
  m.resetBoss();
  const poses=new Set();
  for(let i=0;i<460 && !game.dead;i++){
    game.step(0);
    if(m.travel.moving){
      assert.ok(!m.hit(-m.facing,'pickaxe'));
      poses.add('burrow');
      continue;
    }
    const mask=m.damageCenter;
    assert.ok(m.touches(tip,mask));
    assert.ok(!m.touches(tip,m.center));
    if(mask.y-m.y>4.6 && !poses.has('raised')){
      const hp=m.hearts;
      assert.ok(m.hit(-m.facing,'pickaxe'));
      assert.ok(hp-m.hearts>=1.5 && !m.blockFlash);
      poses.add('raised');
    }
    if(m.opening && mask.y-m.y<4){
      assert.ok((mask.x-m.x)*m.facing>.5);
      poses.add('bow');
    }
  }
  assert.deepEqual(poses,new Set(['raised','bow','burrow']));
});

test('Cairn Hart takes hits only on the chest crystal through both attacks and recovery',t=>{
  const mine=new Goldshaft(1706281145);
  const level=mine.level();
  const area=level.patrols.find(a=>a.warden==='hart');
  const x=120.5+area.arenaSide*9;
  level.spawn={x,y:arenaFloor(area,x)+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const m=game.monsters.find(a=>a.spawnPoint.warden==='hart');
  const tip=new RAPIER.Ball(.03);
  for(const facing of [-1,1]){
    m.resetBoss();
    m.facing=facing;
    const heart={x:m.x-facing*13/22,y:m.y+58/22};
    assert.deepEqual(m.damageCenter,heart);
    for(const side of [-1,1]){
      const from={x:heart.x+side*1.25,y:heart.y},aim={x:-side,y:0};
      assert.ok(m.strikePoint(game.physics,from,aim));
      assert.ok(m.projectileHit(tip,from,aim,4)<1);
      assert.equal(m.projectileHit(tip,{...from,y:heart.y+.5},aim,4),undefined);
      assert.ok(!m.touches(tip,{x:heart.x+side*.35,y:heart.y-.3}));
    }
    assert.ok(!m.strikePoint(game.physics,{x:m.x-facing*2.6,y:heart.y},{x:facing,y:0}));
    const hp=m.hearts;
    assert.ok(m.hit(-facing,'pickaxe'));
    assert.equal(hp-m.hearts,2);
    assert.ok(!m.blockFlash);
  }
  m.resetBoss();
  const poses=new Set();
  for(let i=0;i<850 && !game.dead;i++){
    game.step(0);
    const heart=m.damageCenter;
    assert.ok(m.touches(tip,heart));
    assert.ok(!m.touches(tip,m.center));
    assert.ok(!m.touches(tip,{x:heart.x,y:heart.y+.45}));
    if(heart.y-m.y>3.5 && (heart.x-m.x)*m.facing<-.8)poses.add('rear');
    if(m.spell && heart.y-m.y<2.3)poses.add('slam');
    if(!m.spell && m.vx && m.attackTime>=m.rules.windup)poses.add('charge');
    if(m.opening && heart.y-m.y<2.6)poses.add('rest');
    if(poses.size===4)break;
  }
  assert.deepEqual(poses,new Set(['rear','slam','charge','rest']));
});

test('connected stops form a single line even when purchased out of order',t=>{
  const mine=new Goldshaft(452),level=mine.level();
  const deep=firstStop+minStopGap;
  level.spawn={x:mine.landingX(deep),y:mine.surface-deep+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  mine.gold=15;
  const settle=()=>{for(let i=0;i<30;i++)game.step(0);};
  settle();
  assert.equal(mine.install(game),false);
  assert.equal(mine.gold,15);
  mine.gold=100;
  assert.ok(mine.install(game));
  assert.equal(mine.gold,84);
  assert.equal(mine.lineDepth,deep);
  assert.ok(!mine.ride(game,firstStop));
  game.player.setTranslation({x:liftX,y:mine.surface-firstStop+.81},true);
  settle();
  assert.ok(mine.install(game));
  assert.equal(mine.lineDepth,deep);
  assert.ok(mine.ride(game,deep));
  settle();
  assert.ok(Math.abs(game.player.translation().x-liftX)>10);
  assert.equal(mine.station(game),deep);
  assert.ok(mine.ride(game,firstStop));
  assert.equal(mine.gold,100-mine.stopPrice(firstStop)-mine.stopPrice(deep));
  assert.equal(new Goldshaft(mine.seed,mine.save(game)).lineDepth,deep);
});

test('the surface market grows with the pickaxe and first stock depths, with no installation fee',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const open=()=>counter.filter(s=>mine.stall(game,{...mine.home(),x:s.x})).map(s=>s.kind);
  assert.deepEqual(open(),['pickaxe']);
  mine.gold=100;
  game.grounded=true;
  const visit=kind=>game.player.setTranslation({...mine.home(),x:counter.find(s=>s.kind===kind).x},true);
  visit('map');
  assert.ok(!mine.buy(game));
  visit('pickaxe');
  assert.ok(mine.buy(game));
  assert.deepEqual(open(),['torch','map','pickaxe']);
  for(const s of counter){
    if(!s.stock[0].depth)continue;
    mine.best=s.stock[0].depth-1;
    visit(s.kind);
    assert.ok(!mine.stall(game) && !mine.buy(game));
    mine.best++;
    assert.equal(mine.stall(game),s);
  }
  assert.equal(mine.gold,94);
});

test('hearts and late tool tiers cost more, persist on death and retain earlier benefits',t=>{
  const mine=new Goldshaft(452),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  game.grounded=true;
  mine.gold=10000;
  for(const kind of ['pickaxe','heart','jet','drill','shovel','spin']){
    const stall=counter.find(s=>s.kind===kind);
    game.player.setTranslation({...mine.home(),x:stall.x},true);
    let price=0;
    for(const item of stall.stock){
      assert.ok(item.price>price);
      const balance=mine.gold;
      mine.best=item.depth-1;
      assert.ok(!mine.buy(game));
      mine.best=item.depth;
      mine.gold=item.price-1;
      assert.ok(!mine.buy(game));
      mine.gold=balance;
      assert.ok(mine.buy(game));
      assert.equal(balance-mine.gold,item.price);
      price=item.price;
    }
    assert.ok(!mine.buy(game));
  }
  assert.equal(game.maxHearts,8);
  assert.equal(game.hearts,8);
  assert.equal(game.swingRate('pickaxe'),1.8);
  assert.equal(mine.reserveLimit,90);
  assert.equal(mine.refill(0,1),4.5);
  assert.equal(mine.emergencyRefill(mine.surface),0);
  assert.equal(mine.emergencyRefill(mine.surface-25),7.5);
  assert.equal(mine.emergency,1);
  assert.equal(mine.drillSpeed,13);
  assert.equal(mine.drillHeatFactor,.35);
  const resumed=new Goldshaft(mine.seed,mine.save(game));
  assert.equal(resumed.emergency,1);
  game.takeDamage(8,'fall');
  assert.ok(game.dead);
  const save=mine.save(game);
  assert.equal(save.hearts,8);
  const fresh=new Goldshaft(mine.seed,save);
  const restored=new Game(fresh.seed,fresh.level(save));
  t.after(()=>restored.dispose());
  assert.equal(restored.maxHearts,8);
  assert.equal(fresh.emergency,2);
  assert.equal(fresh.drillSpeed,13);
  assert.equal(fresh.gold,mine.gold);
  assert.equal(restored.swingRate('pickaxe'),1.8);
  assert.equal(restored.swingRate('shovel'),2);
  assert.equal(fresh.spinLevel,3);
  assert.ok(restored.owned.has('spin'));
  for(let i=0;i<20;i++)restored.step(0);
  restored.jump();
  restored.step(1);
  assert.ok(restored.spinning && restored.player.linvel().y>10);
});

test('only defeated guardians yield cores and armour protects against enemies until the next lodge visit',t=>{
  const mine=new Goldshaft(452),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  game.grounded=true;
  game.player.setTranslation({...mine.home(),x:103},true);
  game.owned.add('pickaxe');
  mine.gold=999;mine.best=260;
  assert.ok(mine.buy(game) && mine.buy(game));
  assert.ok(!mine.buy(game));
  const boss=game.monsters.find(m=>m.boss);
  mine.defeated(game.monsters.find(m=>!m.boss));
  assert.equal(mine.cores,0);
  mine.defeated(boss);mine.defeated(boss);
  assert.equal(mine.cores,1);
  assert.equal(new Goldshaft(mine.seed,mine.save(game)).cores,1);
  assert.ok(mine.buy(game));
  assert.equal(mine.cores,0);
  assert.equal(mine.shield,1);
  game.takeDamage(.5,'fall');
  assert.equal(mine.shield,1);
  game.takeDamage(1,'bite');
  assert.equal(game.hearts,2.5);
  const resumed=new Goldshaft(mine.seed,mine.save(game));
  assert.equal(resumed.shield,0);
  assert.equal(resumed.cores,0);
  mine.visitLodge(game,game.player.translation());
  assert.equal(mine.shield,1);
  assert.equal(game.hearts,3,'resting does not claim the unopened guardian heart');
});

test('ore pops loose, rests on rock and survives streaming and a reload before collection',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const x=119,y=mine.surface-3,i=x+y*mineWidth;
  assert.equal(mine.ore[i],2);
  game.cave.solid[i]=M.Air;
  mine.excavate(x,y);
  mine.excavate(x,y);
  assert.equal(mine.looseOre.length,1);
  assert.equal(mine.ore[i],0);
  const away={x:x+4,y:y+.5};
  mine.stepOre(game.cave,away,STEP);
  assert.ok(mine.looseOre[0].y>y+.5);
  for(let n=0;n<120;n++)mine.stepOre(game.cave,away,STEP);
  const [ore]=mine.looseOre;
  assert.ok(ore.y>y && ore.y<y+.3 && ore.vy===0);
  assert.equal(mine.gold,0);
  const height=ore.y;
  mine.shift(game.cave,512);
  mine.shift(game.cave,0);
  assert.ok(Math.abs(ore.y-height)<1e-6);
  const save=mine.save(game);
  const resumed=new Goldshaft(save.seed,save,structuredClone(mine.cuts));
  const cave=new Cave(save.seed,resumed.level(save).layout);
  assert.equal(cave.solid[i],M.Air);
  assert.equal(resumed.ore[i],0);
  const flights=[];
  resumed.onTreasure=(p,gem)=>flights.push([p.gold,gem]);
  collectOre(resumed,cave,i);
  assert.equal(resumed.gold,2);
  assert.deepEqual(flights,[[2,0]]);
  assert.equal(resumed.looseOre.length,0);
  assert.equal(save.looseOre.length,1);
  assert.equal(resumed.save(game).looseOre.length,0);
});

test('a miner cannot collect a loose gem through a wall',()=>{
  const mine=new Goldshaft(1),cave=new Cave(1,mine.level().layout);
  const x=119,y=mine.surface-3;
  cave.solid[x+y*mineWidth]=M.Air;
  mine.excavate(x,y);
  const ore=mine.looseOre[0];
  ore.x=x+.775;ore.vx=0;ore.age=.5;
  cave.solid[x+1+y*mineWidth]=M.Stone;
  mine.stepOre(cave,{x:x+2.1,y:y+.5},STEP);
  assert.equal(mine.gold,0);
  cave.solid[x+1+y*mineWidth]=M.Air;
  mine.stepOre(cave,{x:x+2.1,y:y+.5},STEP);
  assert.equal(mine.gold,2);
});

test('the lodge map is a one-time purchase after the pickaxe and survives a rescue',t=>{
  const mine=new Goldshaft(452),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const stall=counter.find(s=>s.kind==='map');
  game.player.setTranslation({...mine.home(),x:stall.x},true);
  game.grounded=true;
  mine.gold=8;
  assert.equal(mine.hasMap,false);
  assert.equal(mine.buy(game),false);
  game.owned.add('pickaxe');
  mine.gold=7;
  assert.equal(mine.buy(game),false);
  assert.equal(mine.gold,7);
  mine.gold=20;
  assert.equal(mine.buy(game),true);
  assert.equal(mine.hasMap,true);
  assert.equal(mine.gold,12);
  assert.equal(mine.buy(game),false);
  assert.equal(mine.gold,12);
  mine.pins.push({x:118,y:132});
  mine.rescue();
  const saved=mine.save(game);
  const resumed=new Goldshaft(mine.seed,saved);
  assert.ok(resumed.hasMap);
  assert.deepEqual(resumed.pins,mine.pins);
  assert.equal(resumed.next(game,stall).name,'Ore scanner');
  resumed.gold=38;
  assert.equal(resumed.buy(game),false);
  resumed.best=74;
  assert.ok(resumed.buy(game));
  assert.equal(resumed.next(game,stall),undefined);
  assert.ok(new Goldshaft(mine.seed,resumed.save(game)).hasScanner);
  assert.equal(new Goldshaft(mine.seed).hasMap,false);
});

test('only productive digs wear hand tools and dull tools can still dig a way home',t=>{
  const mine=new Goldshaft(452),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  game.owned.add('pickaxe');
  for(const tool of ['shovel','pickaxe']){
    const x=119,y=mine.surface-1;
    game.player.setTranslation({x:x+.5,y:y+1.81},true);
    game.digCooldown=0;
    const dig=()=>game.dig(x,y,tool,{x:0,y:-1},true);
    game.cave.solid[x+y*mineWidth]=M.Bedrock;
    assert.equal(dig(),false);
    assert.equal(mine.wear[tool],0);
    game.cave.solid[x+y*mineWidth]=M.Dirt;
    assert.ok(dig());
    assert.equal(mine.wear[tool],1);
    assert.equal(dig(),false);
    assert.equal(mine.wear[tool],1);
    mine.wearTool(tool,1000);
    assert.equal(game.swingRate(tool),.5);
    game.digCooldown=0;
    game.cave.solid[x+y*mineWidth]=M.Dirt;
    assert.ok(dig());
  }
});

test('the drill spends condition on blocks cut and stays stopped after cooling until repaired',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  game.owned.add('drill');
  const bore=()=>game.step(0,{drill:true,drillAim:{x:0,y:-1}});
  bore();
  assert.equal(mine.wear.drill,0);
  const p={x:119.5,y:mine.surface+.81};
  game.player.setTranslation(p,true);
  const count=game.cave.drillTiles(p.x,p.y,0,-1).length;
  assert.ok(count>0);
  bore();
  assert.equal(mine.wear.drill,count);
  mine.wearTool('drill',48-count);
  assert.equal(mine.condition('drill'),0);
  game.player.setTranslation({x:124.5,y:p.y},true);
  for(let i=0;i<240;i++)bore();
  assert.equal(game.drillHeat,0);
  assert.equal(game.drillDirection,null);
  assert.equal(game.drilling,false);
  assert.ok(game.cave.solid[124+(mine.surface-1)*mineWidth]);
  mine.gold=8;
  assert.equal(mine.repair(game,'drill'),false);
  game.player.setTranslation({x:anvilX,y:p.y},true);
  game.grounded=true;
  assert.ok(mine.repair(game,'drill'));
  game.player.setTranslation({x:124.5,y:p.y},true);
  bore();
  assert.equal(game.cave.solid[124+(mine.surface-1)*mineWidth],M.Air);
});

test('repair kits cost gold at the anvil, survive rescue and restore just one worn tool away from home',t=>{
  const mine=new Goldshaft(452),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  game.owned.add('pickaxe').add('drill');
  game.player.setTranslation({...mine.home(),x:anvilX},true);
  game.grounded=true;
  assert.equal(new Goldshaft(mine.seed,{...mine.save(game),repairKit:undefined}).repairKit,false);
  mine.gold=11;
  assert.equal(mine.buyRepairKit(game),false);
  assert.equal(mine.gold,11);
  mine.gold=30;
  assert.ok(mine.buyRepairKit(game));
  assert.equal(mine.buyRepairKit(game),false);
  assert.equal(mine.gold,18);
  assert.equal(mine.useRepairKit(game,'shovel'),false);
  mine.rescue();
  assert.ok(new Goldshaft(mine.seed,mine.save(game)).repairKit);
  game.player.setTranslation({x:120,y:mine.surface-100},true);
  mine.wearTool('shovel',20);
  mine.wearTool('pickaxe',80);
  mine.wearTool('drill',48);
  assert.ok(mine.drillBroken);
  assert.match(mine.notice,/repair kit/);
  assert.ok(mine.useRepairKit(game,'drill'));
  assert.equal(mine.drillBroken,false);
  assert.equal(mine.useRepairKit(game,'pickaxe'),false);
  assert.equal(mine.buyRepairKit(game),false);
  assert.equal(mine.gold,18);
  const restored=new Goldshaft(mine.seed,mine.save(game));
  assert.equal(restored.repairKit,false);
  assert.deepEqual(restored.wear,{shovel:20,pickaxe:80,drill:0});
  game.player.setTranslation({...mine.home(),x:anvilX},true);
  assert.ok(mine.buyRepairKit(game));
  assert.ok(mine.repair(game,'all'));
  assert.ok(mine.repairKit);
});

test('repair prices scale with wear, persist through rescue and cannot be charged twice',t=>{
  const mine=new Goldshaft(452),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  game.owned.add('pickaxe').add('drill');
  for(const tool of ['shovel','pickaxe','drill'])mine.wearTool(tool,24);
  assert.deepEqual(['shovel','pickaxe','drill'].map(t=>mine.condition(t)),[90,85,50]);
  mine.rescue();
  const save=mine.save(game);
  assert.deepEqual(new Goldshaft(mine.seed,save).wear,mine.wear);
  assert.equal(new Goldshaft(mine.seed,{...save,wear:undefined}).condition('drill'),100);
  game.player.setTranslation({...mine.home(),x:anvilX},true);
  game.grounded=true;
  mine.gold=5;
  assert.deepEqual(mine.repairQuote('all'),{price:6,tools:['shovel','pickaxe','drill'],label:'All tools'});
  assert.equal(mine.repair(game,'all'),false);
  assert.deepEqual(mine.wear,save.wear);
  assert.equal(mine.repair(game,'hands'),false);
  assert.equal(mine.gold,5);
  assert.ok(mine.repair(game,'drill'));
  assert.equal(mine.gold,1);
  assert.equal(mine.condition('drill'),100);
  assert.equal(mine.repair(game,'drill'),false);
  mine.gold++;
  assert.equal(mine.repairQuote('all').price,2);
  assert.ok(mine.repair(game,'all'));
  assert.equal(mine.repair(game,'all'),false);
  assert.equal(mine.gold,0);
  assert.deepEqual(mine.wear,{shovel:0,pickaxe:0,drill:0});
  assert.equal(save.wear.drill,24);
  mine.wearTool('pickaxe',160);
  game.player.setTranslation({...mine.home(),x:112},true);
  mine.best=34;mine.gold=20;
  assert.ok(mine.buy(game));
  assert.equal(mine.condition('pickaxe'),100);
});

test('Goldshaft charts sight lines before purchase across stream boundaries without revealing sealed rooms',()=>{
  const mine=new Goldshaft(1479),cave=new Cave(mine.seed,mine.level().layout);
  const x=120,y=mine.surface-bandHeight;
  for(let j=y-4;j<=y+4;j++)for(let i=x-4;i<=x+4;i++)
    cave.solid[i+j*mineWidth]=i===x+1 ? M.Stone : M.Air;
  const p={x:x+.5,y:y+.5};
  mine.survey(cave,p);
  assert.equal(mine.mapped(x+1,bandHeight-1),M.Stone);
  assert.equal(mine.mapped(x+2,bandHeight-1),0);
  assert.equal(mine.mapped(x,bandHeight),mapAir);
  assert.ok(mine.chartDirty.has(0) && mine.chartDirty.has(1));
  mine.chartDirty.clear();
  mine.survey(cave,p);
  assert.equal(mine.chartDirty.size,0);
  cave.solid[x+1+y*mineWidth]=M.Air;
  mine.survey(cave,p);
  assert.equal(mine.mapped(x+2,bandHeight-1),mapAir);
  mine.shift(cave,bandHeight*4);
  assert.equal(mine.mapped(x+2,bandHeight-1),mapAir);
  assert.equal(mine.mapped(x,bandHeight),mapAir);
  const legacy=new Goldshaft(mine.seed,undefined,new Map([[1,new Set([x])]]));
  assert.equal(legacy.mapped(x,bandHeight),mapAir);
  assert.equal(legacy.mapped(x+1,bandHeight),0);
});

function darkGallery(t,depth){
  const mine=new Goldshaft(1479);
  mine.offset=Math.floor(depth/bandHeight)*bandHeight;
  const level=mine.level(),floor=mine.surface-depth;
  level.spawn={x:170.5,y:floor+.81};
  level.patrols=[];
  for(let y=floor-1;y<floor+5;y++){
    for(let x=156;x<=184;x++){
      const i=x+y*mineWidth;
      level.layout.solid[i]=(y===floor-1 || y===floor+4 || x===156 || x===184)?M.Stone:M.Air;
      level.layout.water[i]=level.layout.lava[i]=0;
    }
  }
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  game.torches.fixtures=()=>[];
  return {mine,game,floor};
}

test('wall torches are reusable, sold in bundles and retained across a save',t=>{
  const {mine,game}=darkGallery(t,40);
  assert.equal(mine.torchStock,3);
  const old=game.player.translation();
  mine.torchStock=1;
  assert.equal(game.torches.toggle(game),'Torch placed');
  assert.equal(mine.torchStock,0);
  game.player.setTranslation({...old,x:old.x+6},true);
  assert.match(game.torches.toggle(game),/Out of torches/);
  game.player.setTranslation(old,true);
  assert.equal(game.torches.toggle(game),'Torch removed');
  assert.equal(mine.torchStock,1);
  const stall=counter.find(s=>s.kind==='torch');
  game.player.setTranslation({...mine.home(),x:stall.x},true);
  game.owned.add('pickaxe');
  mine.gold=10;
  game.grounded=true;
  assert.ok(mine.buy(game));
  assert.ok(mine.buy(game));
  assert.equal(mine.gold,0);
  assert.equal(new Goldshaft(mine.seed,mine.save(game)).torchStock,9);
});

test('roaming encounters accelerate with depth, avoid light and stay out of sealed pockets',t=>{
  const {mine,game,floor}=darkGallery(t,32);
  mine.wander(game,29);
  assert.equal(game.monsters.length,0);
  mine.wander(game,1);
  const visitor=game.monsters[0];
  assert.ok(visitor.spawnPoint.wanderer);
  assert.ok(Math.abs(visitor.x-170.5)>=5.5 && Math.abs(visitor.x-170.5)<=11);
  const before=mine.save(game).cleared;
  mine.defeated(visitor);
  assert.deepEqual(mine.save(game).cleared,before);
  for(let y=floor;y<floor+4;y++)
    for(const x of [166,174])game.cave.solid[x+y*mineWidth]=M.Stone;
  mine.wander(game,30);
  assert.equal(game.monsters.length,1);
  const deep=darkGallery(t,440);
  assert.equal(deep.game.torches.toggle(deep.game),'Torch placed');
  deep.mine.wander(deep.game,10);
  assert.equal(deep.game.monsters.length,0);
  assert.equal(deep.game.torches.toggle(deep.game),'Torch removed');
  deep.mine.wander(deep.game,3);
  assert.equal(deep.game.monsters.length,1);
  deep.mine.wander(deep.game,10);
  assert.equal(deep.game.monsters.length,2);
  for(let i=0;i<10;i++)deep.mine.wander(deep.game,10);
  assert.ok(deep.game.monsters.length<=4);
});

test('native deep wildlife includes three passive species and Expedition patrols',t=>{
  const kinds=new Set();
  for(let seed=0;seed<5;seed++){
    const mine=new Goldshaft(seed);
    mine.offset=384;
    const game=new Game(seed,mine.level());
    t.after(()=>game.dispose());
    for(const m of game.monsters){
      kinds.add(m.kind);
      if(['eyeSpawn','graveSnail','wispToad'].includes(m.kind)){
        assert.ok(m.contactOnly);
        assert.equal(m.canAttack,false);
      }
    }
  }
  for(const kind of ['eyeSpawn','graveSnail','wispToad','spider'])assert.ok(kinds.has(kind),kind);
});

test('a lift ride clears roaming enemies and preserves the torch at the original depth',t=>{
  const {game,mine,floor}=darkGallery(t,firstStop);
  mine.wander(game,30);
  assert.ok(game.monsters.some(m=>m.spawnPoint.wanderer));
  assert.equal(game.torches.toggle(game),'Torch placed');
  game.player.setTranslation({x:liftX,y:floor+.81},true);
  game.grounded=true;
  mine.gold=100;
  assert.ok(mine.install(game));
  assert.ok(mine.ride(game,0));
  assert.ok(!game.monsters.some(m=>m.spawnPoint.wanderer));
  assert.ok(mine.ride(game,firstStop));
  game.player.setTranslation({x:170.5,y:floor+.81},true);
  mine.wander(game,31);
  assert.ok(!game.monsters.some(m=>m.spawnPoint.wanderer));
  assert.equal(game.torches.toggle(game),'Torch removed');
  mine.wander(game,4);
  assert.ok(game.monsters.some(m=>m.spawnPoint.wanderer));
});

test('both lit ledges are protected even when the miner stands outside the light',t=>{
  const {game,mine,floor}=darkGallery(t,32);
  game.torches.placed.push({x:162,y:floor+.5},{x:179,y:floor+.5});
  assert.equal(game.torches.lightsAt(game,170.5,floor+.8),false);
  mine.wander(game,30);
  assert.equal(game.monsters.length,0);
  game.torches.placed.pop();
  mine.wander(game,4);
  assert.ok(game.monsters[0].x>170.5);
});

test('200 mines leave a two-way passage around the bedrock, including high-tier shortcuts',()=>{
  const kinds=new Set(),gates=new Set(),sides=new Set();
  for(let seed=0;seed<200;seed++){
    const mine=new Goldshaft(seed);
    const cave=new Cave(seed,mine.level().layout);
    for(const offset of [0,256,512]){
      mine.shift(cave,offset);
      for(const c of mine.crossings()){
        const y=mine.surface-c.d;
        if(y<10 || y>=mineHeight-5)continue;
        kinds.add(c.kind);sides.add(c.side);
        const tile=(t,h)=>120+c.side*t+(y+h)*mineWidth;
        const air=(t,h)=>cave.solid[tile(t,h)]===M.Air;
        for(let t=-4;t<5;t++)assert.equal(cave.solid[tile(t,-3)],M.Bedrock);
        if(c.gate){
          gates.add(c.gate.material);
          for(let h=-3;h<0;h++)assert.equal(cave.solid[tile(-c.seam,h)],c.gate.material);
        }
        for(let t=0;t<c.turn;t++){
          const submerged=c.kind===1 && t>=c.pool && t<c.pool+c.span;
          if(submerged){
            assert.ok(cave.water[tile(t,-1)] && cave.water[tile(t,-2)]);
            assert.ok(air(t,-1) && air(t,-2));
          }else{
            assert.ok(air(t,2) && (air(t,1) || air(t,3)),seed+' upper '+c.d+'/'+t);
          }
          assert.ok(air(t,-6) && air(t,-5),seed+' lower '+c.d+'/'+t);
        }
        for(let t=c.turn;t<=c.turn+2;t++)for(let h=-5;h<=2;h++)assert.ok(air(t,h));
        assert.ok(!air(c.turn+6,-8) && air(c.turn+6,-7) && air(c.turn+6,-6));
        if(c.kind===3){
          assert.ok(cave.lava[tile(c.pool,0)]>0);
          assert.ok(!air(c.pool+3,0) && !cave.lava[tile(c.pool+3,0)]);
        }
      }
    }
  }
  assert.equal(kinds.size,6);
  assert.equal(gates.size,4);
  assert.equal(sides.size,2);
});

test('both orientations of the submerged arch can be crossed and retraced without scuba',()=>{
  for(const seed of [0,2]){
    const mine=new Goldshaft(seed),c=mine.crossingAt(67),y=mine.surface-c.d;
    const level=mine.level();
    level.spawn={x:120.5+c.side*(c.pool-2),y:y+1.85};
    const game=new Game(seed,level);
    try{
      for(const dir of [1,-1]){
        let wet=false,across=false;
        for(let f=0;f<520;f++){
          const p=game.player.translation(),t=c.side*(p.x-120.5)-c.pool;
          const progress=dir===1 ? t : 6-t;
          if(progress>7){across=true;break;}
          wet ||= game.inWater;
          const out=progress>4.9,dive=progress>0 && !out;
          game.step(c.side*dir,{vertical:dive?-1:out?1:0,jet:!dive && (out || p.y-y<1.6)});
        }
        assert.ok(wet && across && !game.dead,seed+' direction '+dir);
      }
    }finally{game.dispose();}
  }
});

test('shortcut requirements update live, and a cut shortcut stays open on reload',t=>{
  const mine=new Goldshaft(2),level=mine.level(),game=new Game(2,level);
  t.after(()=>game.dispose());
  const cave=game.cave;
  for(const [d,rank] of [[67,0],[109,0],[319,2],[529,3]]){
    const offset=Math.max(0,Math.floor((d-64)/64)*64);
    mine.shift(cave,offset);
    const c=mine.crossingAt(d),x=120-c.side*c.seam,y=mine.surface-d-1,i=x+y*mineWidth;
    const pick=()=>cave.canDig(x,y,x+.5,y+1.5,'pickaxe');
    const drill=()=>cave.drillTiles(x+.5,y+1.55,0,-1).includes(i);
    assert.ok(!pick());
    if(!rank && d===67){
      mine.pickLevel=1;
      assert.ok(pick());
    }
    if(rank){
      mine.drillLevel=rank-1;
      assert.ok(!drill());
    }
    mine.drillLevel=rank;
    assert.ok(drill());
    cave.drillAhead(x+.5,y+1.55,0,-1);
    assert.equal(cave.solid[i],M.Air);
    mine.shift(cave,offset+320);
    mine.shift(cave,offset);
    assert.equal(cave.solid[i],M.Air);
    assert.equal(mine.ore[i],0);
  }
  mine.shift(cave,0);
  const saved=mine.save(game);
  const again=new Goldshaft(mine.seed,saved,structuredClone(mine.cuts));
  assert.deepEqual(again.level(saved).layout.solid,cave.solid);
});

test('old saves keep dug shafts and paid lift positions until unvisited depths',()=>{
  const saved={seed:1,best:165,offset:0,gold:0,tanks:1,pickaxe:true,drill:false,hearts:3,fuel:3,stations:[0,32,74,151],position:{x:120.5,y:11.81}};
  const cuts=new Map();
  for(let d=0;d<165;d++){
    const b=Math.floor(d/bandHeight);
    if(!cuts.has(b))cuts.set(b,new Set());
    cuts.get(b).add((d%bandHeight)*mineWidth+120);
  }
  const mine=new Goldshaft(1,saved,cuts),{layout}=mine.level(saved);
  for(let d=0;d<165;d++)assert.equal(layout.solid[(mine.surface-d-1)*mineWidth+120],M.Air);
  for(const d of saved.stations)assert.equal(mine.landingX(d),liftX);
  assert.equal(mine.crossingAt(151),undefined);
  assert.ok(mine.crossingAt(193));
});

test('a supply alcove is single-use and the scanner only reveals nearby unmined ore',t=>{
  const mine=new Goldshaft(4),game=new Game(4,mine.level());
  t.after(()=>game.dispose());
  const cache=mine.caches.find(c=>c.id==='fold/25');
  mine.reserve=0;
  mine.collect(cache);mine.collect(cache);
  assert.equal(mine.reserve,mine.reserveLimit);
  assert.equal(mine.gold,5);
  assert.equal(mine.torchStock,5);
  const saved=mine.save(game),loaded=new Goldshaft(4,saved);
  loaded.level(saved);
  assert.ok(!loaded.caches.some(c=>c.id===cache.id));
  const p={x:120.5,y:mine.surface-4};
  assert.equal([...mine.scannedOre(p)].length,0);
  mine.hasScanner=true;
  const nearby=[...mine.scannedOre(p)];
  assert.ok(nearby.length);
  assert.ok(nearby.every(v=>Math.hypot(v.x-p.x,mine.surface-v.d-p.y)<=16));
  const {x,d}=nearby[0];
  mine.excavate(Math.floor(x),Math.floor(mine.surface-d));
  assert.ok(![...mine.scannedOre(p)].some(v=>v.x===x && v.d===d));
});

test('the starter jet lasts for both banks of the lava crossing without a suit',()=>{
  for(const seed of [0,1,2,3]){
    const mine=new Goldshaft(seed),c=mine.crossingAt(151);
    const level=mine.level();
    level.spawn={x:120.5+c.side*(c.pool-1),y:mine.surface-c.d+1.85};
    const game=new Game(seed,level);
    try{
      for(const dir of [1,-1]){
        for(let i=0;i<180;i++){
          const t=c.side*(game.player.translation().x-120.5)-c.pool;
          if(dir>0?t>=6:t<=-1)break;
          game.step(c.side*dir,{jet:true});
        }
        const t=c.side*(game.player.translation().x-120.5)-c.pool;
        assert.ok(dir>0?t>=6:t<=-1,'bank '+seed+' '+t);
        assert.ok(!game.dead && game.hearts===3);
        for(let i=0;i<100;i++)game.step(0);
      }
    }finally{game.dispose();}
  }
});

test('Goldshaft bags avoid lava, water, enemies and sealed passages, and survive repeat deaths',t=>{
  const mine=new Goldshaft(43),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const {solid,water,lava}=game.cave,w=mineWidth,y=mine.surface-26;
  for(let j=y-1;j<=y+2;j++)for(let x=104;x<134;x++){
    const i=x+j*w;
    solid[i]=j===y-1 || j===y+2 || x===104 || x===119 || x===133 ? M.Stone : M.Air;
    water[i]=lava[i]=0;
  }
  game.monsters=[];
  game.player.setTranslation({x:120.5,y:y+.8},true);
  lava[y*w+120]=1;
  water[y*w+122]=1;
  mine.gold=107;
  mine.dropGold(game);
  assert.equal(mine.gold,97);
  assert.deepEqual(mine.bags,[{x:123.5,depth:26,gold:10}]);
  game.monsters=[{x:123.5,y,hearts:2}];
  mine.dropGold(game);
  assert.equal(mine.gold,88);
  assert.deepEqual(mine.bags[1],{x:126.5,depth:26,gold:9});
  mine.dropGold(game);
  assert.equal(mine.bags.length,2);
  assert.equal(mine.bags[1].gold,17);
  assert.equal(mine.gold,80);
  game.monsters=[];
  solid[(y-1)*w+123]=M.Air;
  lava[y*w+126]=1;
  mine.recoverGold(game,{x:121.5,y:y+.8});
  assert.equal(mine.gold,80);
  for(const bag of mine.bags){
    const i=Math.floor(bag.x)+w*(mine.surface-bag.depth);
    assert.ok(solid[i-w] && !water[i] && !lava[i] && !lava[i-1] && !lava[i+1]);
  }
  const recovered=[];
  mine.onTreasure=(p,gem)=>recovered.push(gem);
  for(const b of [...mine.bags])mine.recoverGold(game,{x:b.x,y:mine.surface-b.depth+.8});
  assert.equal(mine.gold,107);
  assert.deepEqual(recovered,[0,0]);
  assert.equal(mine.bags.length,0);
  assert.equal(mine.bonus,0);
  assert.ok(mine.deposited);
  for(let x=120;x<133;x++)lava[y*w+x]=1;
  mine.dropGold(game);
  assert.equal(mine.gold,107);
  assert.equal(mine.bags.length,0);
});

test('each shortcut names its tier on both approaches and updates after the full cut',()=>{
  for(const seed of [0,1,2,3]){
    const mine=new Goldshaft(seed);
    const cave=new Cave(seed,mine.level().layout);
    for(const [d,tool] of [[67,'Steel pick'],[109,'Drill'],[277,'Diamond drill'],[529,'Plasma drill']]){
      mine.shift(cave,Math.floor((d-60)/64)*64);
      const c=mine.crossingAt(d),x=120-c.seam*c.side,y=mine.surface-d;
      const hint=delta=>mine.prospect({x:x+.5,y:y+.8-delta});
      const dir=c.side>0?'east':'west';
      assert.match(hint(0),new RegExp('below.*'+tool+'.*'+dir));
      assert.match(hint(5),new RegExp('above.*'+tool+'.*'+dir));
      let h=1;
      while(cave.solid[(y-h)*mineWidth+x]===c.gate.material){
        assert.ok(hint(5).includes(tool));
        mine.excavate(x,y-h++);
      }
      assert.match(hint(0),/open below/);
      assert.match(hint(7),/open above/);
    }
  }
});
