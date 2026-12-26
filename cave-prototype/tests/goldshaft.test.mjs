import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,bandHeight,mineHeight,mineWidth,counter,firstStop,liftX,stopSpacing,stopPrice} from '../src/goldshaft.ts';
import {Cave,Material as M} from '../src/cave.ts';
import {Game} from '../src/game.ts';
import {BossIntroductions} from '../src/boss-intro.ts';
import {gameplayTheme} from '../src/score.ts';

await RAPIER.init();

test('lift pads span stream boundaries without covering the dig route or hiding ore',()=>{
  for(const seed of [0,103,1479,0xffffffff]){
    const mine=new Goldshaft(seed);
    const cave=new Cave(seed,mine.level().layout);
    for(let d=firstStop;d<1500;d+=stopSpacing){
      while(mine.surface-d<64)mine.shift(cave,mine.offset+bandHeight);
      const floor=mine.surface-d;
      for(let x=114;x<=118;x++){
        if(x<117)assert.equal(cave.solid[(floor-1)*mineWidth+x],M.Bedrock);
        for(let y=floor;y<floor+4;y++){
          assert.equal(cave.solid[y*mineWidth+x],M.Air);
          assert.equal(mine.ore[y*mineWidth+x],0);
        }
      }
      assert.equal(cave.solid[floor*mineWidth+119],M.Air);
      assert.notEqual(cave.solid[(floor-1)*mineWidth+119],M.Bedrock);
    }
  }
});

test('only reached and paid stations unlock, and the surface pays the return bonus once',t=>{
  const mine=new Goldshaft(452),level=mine.level();
  level.spawn={x:liftX,y:mine.surface-firstStop+.81};
  const game=new Game(mine.seed,level);
  t.after(()=>game.dispose());
  const settle=()=>{ for(let i=0;i<30;i++)game.step(0); };
  mine.gold=stopPrice(firstStop)-1;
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
  assert.equal(mine.ride(game,firstStop+stopSpacing),false);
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
  const deep=firstStop+1000*stopSpacing;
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
    for(let x=97;x<=116;x++){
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
  travel(()=>depth()>=165,()=>{
    const p=resumed.digTarget(0,-1,'pickaxe',true);
    if(p)resumed.dig(p.x,p.y,'pickaxe',{x:0,y:-1},true);
    resumed.step(0,{vertical:-1});
  },10000);
  assert.equal(loaded.offset,bandHeight);
  // Fly out through the bore. On each second shelf move sideways to
  // recharge, then steer into the bore again.
  for(let floor=151;floor>=11;floor-=14){
    travel(()=>depth()<=floor,()=>resumed.step(0,{jet:true}));
    travel(()=>here().x>120.55,()=>resumed.step(1));
    travel(()=>resumed.grounded&&resumed.fuel===resumed.maxFuel,()=>resumed.step(0));
    travel(()=>here().x<119.7,()=>resumed.step(-1));
  }
  travel(()=>depth()===0,()=>resumed.step(0,{jet:true}));
  assert.equal(loaded.offset,0);
  assert.ok(loaded.best>=165);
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
          assert.equal(layout.solid[col+(y-1)*mineWidth],M.Bedrock);
          for(let j=0;j<4;j++)assert.equal(layout.solid[col+(y+j)*mineWidth],M.Air);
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

test('the bore bypasses sleeping guardians and a defeated guardian pays after its finale',t=>{
  const mine=new Goldshaft(1479),game=new Game(mine.seed,mine.level());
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
  assert.equal(intro.begin(game).name,'The Gilded Warden');
  boss.hearts=1;
  assert.ok(game.strikeMonster({x:toward,y:0},'shovel',true));
  assert.ok(game.bossEnding);
  assert.equal(mine.gold,0);
  for(let i=0;i<500 && game.bossEnding;i++)game.step(0);
  assert.equal(mine.gold,18);
  mine.defeated(boss);
  assert.equal(mine.gold,18);
  const save=mine.save(game);
  const restored=new Goldshaft(mine.seed,save);
  assert.ok(!restored.level(save).patrols.some(m=>m.boss==='pharaoh'));
  assert.ok(restored.level(save).patrols.some(m=>m.boss==='bear'));
});

test('streamed lairs have stable floors and recurring bosses scale without stacking upgrades on travel',t=>{
  const mine=new Goldshaft(655),game=new Game(mine.seed,mine.level());
  t.after(()=>game.dispose());
  const kinds=['pharaoh','bear','serpent'];
  const intro=new BossIntroductions();
  for(let n=0;n<10;n++){
    const d=60+n*84;
    while(mine.surface-d<64){
      mine.shift(game.cave,mine.offset+bandHeight);
      game.monsters=mine.residents(game.cave,game.monsters,bandHeight);
    }
    const fresh=new Goldshaft(mine.seed);
    fresh.offset=mine.offset;
    assert.deepEqual(game.cave.solid,fresh.level().layout.solid);
    const y=mine.surface-d;
    const boss=game.monsters.find(m=>m.boss && m.spawnPoint.y===y);
    assert.equal(boss.boss,kinds[n%3]);
    assert.equal(boss.hearts,Math.min(36,12+4*n));
    assert.equal(boss.spawnPoint.burrows,boss.boss==='serpent');
    const landmark=mine.landmark({x:120,y:y+.8});
    assert.equal(landmark.guardian.kind,boss.boss);
    assert.ok(!mine.fighting(boss,{x:120+landmark.side*5,y:y+8.8}));
    game.player.setTranslation({x:boss.x,y:y+.8},true);
    assert.equal(intro.begin(game).name,landmark.guardian.name);
    intro.advance(5);
    assert.equal(intro.begin(game),undefined);
    for(let x=Math.floor(boss.spawnPoint.left);x<=boss.spawnPoint.right;x++){
      assert.equal(game.cave.solid[(y-1)*mineWidth+x],M.Bedrock);
      assert.ok(!game.cave.canDig(x,y-1,x+.5,y+.8,'pickaxe'));
    }
    const patrol=game.monsters.find(m=>!m.boss && mine.surface-m.spawnPoint.y>400);
    if(n>=6)assert.ok(patrol.hearts>=5);
  }
});

test('returning to the lodge on death preserves gold and clears the deep window',t=>{
  const header={seed:890,best:164,offset:64,gold:12,tanks:1,hearts:3,fuel:3,position:{x:120,y:82},pickaxe:true,drill:false,legacyUntil:0};
  const mine=new Goldshaft(header.seed,header);
  const game=new Game(header.seed,mine.level(header));
  t.after(()=>game.dispose());
  game.takeDamage(3,'bite');
  const save=mine.save(game);
  assert.deepEqual(save.position,mine.home());
  assert.equal(save.offset,0);
  for(let i=0;i<500 && game.dead;i++)game.step(0);
  assert.equal(game.respawns,1);
  assert.equal(mine.offset,0);
  assert.equal(game.player.translation().x,mine.home().x);
  assert.equal(game.hearts,game.maxHearts);
  assert.equal(mine.gold,12);
  assert.ok(game.owned.has('pickaxe'));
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
    mine.excavate(x,row);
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

test('death forfeits the sample even if quitting mid-animation, but preserves tools and mined gold',t=>{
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
    for(const [d,price] of [[46,16],[88,20],[130,24]]){
      const i=initial.lastIndexOf(price);
      assert.equal(Math.abs(i%mineWidth-120),21);
      const side=Math.sign(i%mineWidth-120);
      assert.match(mine.prospect({x:120,y:mine.surface-d+.8}),side<0 ? /west/ : /east/);
      assert.equal(cave.solid[i],d===46 ? M.Tungsten : d===88 ? M.Ice : M.Obsidian);
      if(d===46)continue;
      const pool=d===88 ? cave.water : cave.lava;
      const at=(t,j)=>(mine.surface-d+j)*mineWidth+120+t*side;
      assert.equal(cave.solid[at(11,0)],M.Bedrock);
      assert.ok(pool[at(7,0)]>.4 && pool[at(7,0)]<.8);
      for(let t=6;t<(d===88 ? 19 : 17);t++){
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
  mine.excavate(x,y);
  assert.equal(mine.gold,20);
  assert.match(mine.notice,/Glacier pearl/);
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
