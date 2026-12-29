import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {WIDTH,Material as M} from '../src/generator.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {STORY_ORDER,storyChapter,completeStoryMap,newStorySave,readStorySave,SUMMIT_CHAPTER,JUNGLE_CHAPTER,LAST_CHAPTER,atStoryPortal} from '../src/story.ts';
import {valve} from '../src/flood.ts';
import {routes,forests,deserts,islands,swamps,castles,caves} from '../src/expedition.ts';
import {stormPhase,thunderDue,watchAxes,watchAngle} from '../src/canopy.ts';
import {cableY} from '../src/woodlands.ts';

await RAPIER.init();
const maps=debugMaps();
function play(id) {
  const {gear}=maps.find(m=>m.id===id);
  return new Game(undefined,storyChapter(id,gear).level);
}
function place(game,x,y) {
  game.player.setTranslation({x,y},true);
  game.player.setLinvel({x:0,y:0},true);
}

test('seven full worlds and unique saved IDs, including the original maps',()=>{
  assert.equal(new Set(STORY_ORDER).size,STORY_ORDER.length);
  assert.equal(new Set(maps.map(m=>m.name)).size,maps.length);
  for(const name of ['Caves','Mountains','Jungle','Forest','Desert','Island','Castle'])
    assert.equal(maps.filter(m=>m.world===name).length,name==='Desert'?26:name==='Jungle'?22:name==='Forest'?22:name==='Castle'?21:20,name);
  for(const {id,name} of routes.values()) {
    const {level,portal}=storyChapter(id);
    const {solid,water,lava}=level.layout;
    for(let i=0;i<solid.length;i++) if(solid[i]) assert.ok(!water[i]&&!lava[i],name);
    for(const p of [level.spawn,portal,...level.pickups,level.key].filter(Boolean)) {
      const tile=Math.floor(p.x)+Math.floor(p.y)*WIDTH;
      const buried=p===level.key && level.alpine?.keyBuried;
      assert.equal(solid[tile],buried ? M.Snow : M.Air,name);
      assert.equal(solid[tile+WIDTH],M.Air,name);
    }
    const game=play(id);
    try {
      for(let f=0;f<18;f++) game.step(0);
      assert.equal(game.hearts,3,name);
      assert.ok(Math.abs(game.player.translation().y-level.spawn.y)<.2,name);
    } finally { game.dispose(); }
  }
});

test('old completed saves play the inserted maps once without replaying the rescue',()=>{
  const mapTimes=Object.fromEntries(STORY_ORDER.filter(id=>!routes.has(id)&&id!==LAST_CHAPTER).map(id=>[id,500]));
  const old={...newStorySave(),chapter:LAST_CHAPTER,mapTimes};
  let save=readStorySave(JSON.stringify(old));
  assert.equal(save.chapter,caves[0]);
  for(const id of STORY_ORDER.filter(id=>routes.has(id))) {
    assert.equal(save.chapter,id);
    save=completeStoryMap({...save,elapsedMs:1000});
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  assert.deepEqual(readStorySave(JSON.stringify(save)),save);
  assert.equal(save.mapTimes[0],500);
});

test('equipment losses affect real progression, with recovery and consistent debug inventories',()=>{
  for(const [id,lost] of [[25,['jet']],[27,['jet','drill']],[28,['jet','gravityBoots']]]) {
    const chapter=STORY_ORDER[STORY_ORDER.indexOf(id)-1];
    const start=completeStoryMap({...newStorySave(),chapter,gear:['pickaxe','jet','drill','gravityBoots'],equippedTool:'drill'});
    assert.equal(start.chapter,id);
    assert.ok(start.gear.includes('pickaxe'));
    for(const item of lost) {
      assert.ok(!start.gear.includes(item));
      assert.ok(!maps.find(m=>m.id===id).gear.includes(item));
      assert.ok(STORY_ORDER.slice(STORY_ORDER.indexOf(id)).some(next=>storyChapter(next).level.pickups.some(p=>p.kind===item)));
    }
    assert.equal(start.equippedTool,lost.includes('drill')?'hands':'drill');
  }
});

test('the Jungle theft waits for arrival, survives a reload and only plays for a carried jet pack',()=>{
  const summit={...newStorySave(),chapter:SUMMIT_CHAPTER,gear:['pickaxe','spin','jet','grapple'],equippedTool:'pickaxe'};
  const arrival=completeStoryMap(summit);
  assert.equal(arrival.chapter,JUNGLE_CHAPTER);
  assert.equal(arrival.introSeen,false);
  assert.deepEqual(arrival.gear,['pickaxe','spin','grapple']);
  assert.equal(arrival.equippedTool,'pickaxe');
  const reload=save=>readStorySave(JSON.stringify(save));
  assert.deepEqual(reload(arrival),arrival);
  const seen={...arrival,introSeen:true};
  assert.deepEqual(reload(seen),seen);
  assert.deepEqual(completeStoryMap({...summit,gear:arrival.gear}),seen);
  assert.equal(reload({...arrival,introSeen:undefined}).introSeen,true);
  assert.deepEqual(completeStoryMap(seen).gear,arrival.gear);
});

test('the Forest jet pack returns on Timber Lift and carries through the canopy',()=>{
  const entry=maps.find(m=>m.id===164).gear;
  assert.ok(!entry.includes('jet'));
  assert.ok(storyChapter(164,entry).level.pickups.some(p=>p.kind==='jet'));
  const save=completeStoryMap({...newStorySave(),chapter:164,gear:[...entry,'jet']});
  assert.ok(readStorySave(JSON.stringify(save)).gear.includes('jet'));
  for(const id of [167,170]){
    const gear=maps.find(m=>m.id===id).gear;
    assert.ok(gear.includes('jet'));
    assert.ok(!storyChapter(id,gear).level.pickups.some(p=>p.kind==='jet'));
    assert.ok(storyChapter(id,[]).level.pickups.some(p=>p.kind==='jet'));
  }
});

for(const id of [167,170])test(storyChapter(id).name+' restarts on the launch branch after a missed cable',t=>{
  const game=play(id);
  t.after(()=>game.dispose());
  assert.equal(game.ladders.length,0);
  for(let i=0;i<320 && !game.respawns;i++)game.step(1);
  assert.equal(game.respawns,1);
  const spawn=storyChapter(id).level.spawn;
  assert.ok(Math.abs(game.player.translation().y-spawn.y)<.2);
  assert.ok(game.owned.has('jet') && game.fuel===game.maxFuel);
  for(let i=0;i<120 && !game.zipline;i++)game.step(1,{vertical:1});
  assert.ok(game.zipline);
});

test('every added forest ride sags under load and lights its lantern',()=>{
  for(const id of forests) {
    const game=play(id);
    try {
      for(const line of game.ziplines) {
        place(game,line.left,line.start-2.64);
        let sag=0;
        for(let i=0;i<180;i++) {
          game.step(1,{vertical:1});
          const {x}=game.player.translation();
          if(x>=line.right) break;
          sag=Math.max(sag,cableY({...line,bend:0},x)-cableY(line,x));
          assert.equal(cableY(line,line.left),line.start);
          assert.equal(cableY(line,line.right),line.end);
        }
        assert.ok(sag>.2);
      }
      assert.equal(game.litCables,game.ziplines.length);
    } finally {game.dispose();}
  }
});

test('rushing the Watch Platforms straight from spawn meets both axe blades',()=>{
  const game=play(163);
  try{
    let hits=0;
    for(let i=0;i<600 && game.player.translation().x<52;i++){
      const before=game.hearts;
      game.step(1);
      if(before>game.hearts){
        assert.ok(Math.abs(game.player.translation().x-watchAxes[hits].x)<4);
        hits++;
      }
    }
    assert.equal(hits,2);
  }finally{game.dispose();}
});

for(const id of [160,163,167,170]) for(const carry of [false,true]) {
  const chapter=storyChapter(id,[]);
  test(chapter.name+' reaches the exit from spawn with '+(carry?'campaign':'local')+' gear',()=>{
    const game=carry ? play(id) : new Game(undefined,storyChapter(id,[]).level);
    const position=()=>game.player.translation();
    function reach(check,limit,axis=1,input={vertical:1}) {
      for(let i=0;i<limit && !check();i++)game.step(axis,input);
      assert.ok(check(),JSON.stringify(position()));
    }
    try {
      function leap(lip,landing){
        reach(()=>game.grounded && position().x>=lip,180,1,{});
        game.jump();
        reach(()=>position().x>=landing,75,1,{});
        reach(()=>game.grounded,95,0,{});
      }
      function fly(from,to,height){
        reach(()=>position().x>=from,180,1,{});
        assert.ok(game.owned.has('jet'));
        reach(()=>game.fuel===game.maxFuel,150,0,{});
        reach(()=>position().x>=to,180,1,{jet:true});
        reach(()=>game.grounded,125,0,{});
        assert.ok(Math.abs(position().y-height-.8)<.2,JSON.stringify(position()));
      }
      if(id===163){
        const side=carry?1:-1;
        for(const axe of watchAxes){
          reach(()=>position().x>=axe.x-5.3,260,1,{});
          // Wait for either upswing, then cross on foot without taking a hit.
          reach(()=>side*watchAngle(axe,game.simulationTime)>.8 &&
            side*watchAngle(axe,game.simulationTime-1/60)<=.8,380,0,{});
          reach(()=>position().x>axe.x+5,120,1,{});
          assert.equal(game.hearts,game.maxHearts);
        }
      }
      for(const line of game.ziplines) {
        reach(()=>game.zipline===line,850);
        if(!line.jumpOff){
          reach(()=>position().x>=line.right,180);
          continue;
        }
        reach(()=>position().x>=line.signalX,220);
        assert.equal(game.zipline,line);
        game.jump();
        reach(()=>game.grounded,130,1,{});
        assert.ok(position().y>line.end-2.45,JSON.stringify(position()));
        if(id===160){
          reach(()=>position().x>60,150,1,{});
          const jay=game.monsters.find(m=>m.kind==='jay');
          reach(()=>jay.y>39 && jay.facing===1,270,0,{});
          leap(61.6,65.35);
        }
        if(id===163){
          reach(()=>position().x>81,110,1,{});
          const jay=game.monsters.find(m=>m.kind==='jay');
          reach(()=>jay.y>41 && jay.x>88 && jay.facing===-1,270,0,{});
          leap(86.7,90.4);
        }
        if(id===170){
          reach(()=>game.hasKey,90,1,{});
          fly(carry?56:57,72,49);
          reach(()=>position().x>76,150,1,{});
          const jay=game.monsters.find(m=>m.kind==='jay');
          reach(()=>jay.y>52 && jay.facing===1,270,0,{});
          leap(80.65,84.4);
        }
      }
      if(id===167) {
        fly(carry?47.8:48.6,64,34);
        fly(carry?70:69,85,49);
      }
      reach(()=>atStoryPortal(chapter,position()),280,1,{});
      assert.equal(game.trailLocked,false);
      assert.equal(game.respawns,0);
    } finally { game.dispose(); }
  });
}

test('Mossy Crossings reaches the high bank by jumping from log to log',()=>{
  const chapter=storyChapter(166,[]),game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  function landAt(x) {
    game.jump();
    for(let i=0;i<130;i++) {
      const gap=x-position().x;
      game.step(Math.abs(gap)<.7 ? 0 : Math.sign(gap));
      if(i>10 && game.grounded && Math.abs(position().x-x)<2)return;
    }
    assert.fail(`Missed the landing at ${x}`);
  }
  try {
    for(let i=0;i<120 && position().x<17.45;i++)game.step(1);
    for(const log of game.grove.supports) {
      landAt(log.x);
      for(let i=0;i<50 && position().x<log.x+1.35;i++)game.step(1);
      assert.ok(game.grounded && position().x>=log.x+1.35);
    }
    landAt(88.25);
    for(let i=0;i<200 && !atStoryPortal(chapter,position());i++) {
      game.step(1);
    }
    assert.ok(atStoryPortal(chapter,position()));
    assert.equal(game.trailLocked,false);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

for(const equipped of [false,true])test('Mossy Crossings stays runnable across all seven logs with '+(equipped?'campaign':'local')+' gear',t=>{
  const chapter=storyChapter(166,equipped?maps.find(m=>m.id===166).gear:[]);
  const game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  function runTo(x){
    for(let i=0;i<150 && p().x<x;i++)game.step(1);
    assert.ok(game.grounded && p().x>=x,'run to '+x+' at '+JSON.stringify(p()));
  }
  runTo(17.2);
  for(const log of game.grove.supports){
    game.jump();
    runTo(log.x+(equipped?1.15:.4));
    assert.ok(game.logSurfaceSpeed<0 && !game.inWater);
  }
  game.jump();
  runTo(chapter.portal.x);
  assert.ok(atStoryPortal(chapter,p()) && !game.trailLocked);
  assert.equal(game.respawns,0);
});

test('standing still on the first log slides the player into the water with a ladder back',t=>{
  const game=new Game(undefined,storyChapter(166,[]).level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  for(let i=0;i<120 && p().x<17.2;i++)game.step(1);
  game.jump();
  for(let i=0;i<120 && !game.logSurfaceSpeed;i++)game.step(1);
  const [log]=game.grove.supports,landing=p(),angle=log.angle;
  assert.ok(game.logSurfaceSpeed<0 && Math.abs(landing.x-log.x)<1);
  for(let i=0;i<95 && !game.inWater;i++)game.step(0);
  assert.ok(log.angle>angle && p().x<landing.x-1 && game.inWater);
  for(let i=0;i<200 && !game.climbing;i++)game.step(-1,{vertical:1,swim:true});
  assert.ok(game.climbing);
  for(let i=0;i<120 && p().y<26.85;i++)game.step(0,{vertical:1});
  for(let i=0;i<24;i++)game.step(-1);
  assert.ok(game.grounded && p().x<18 && !game.inWater && !game.respawns);
});

test('missing the upper launch on Pine Needle Ridge can land on the lower run and continue to the portal',t=>{
  const chapter=storyChapter(162,['roll','spin']),game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  function reach(check,axis) {
    for(let i=0;i<280 && !check();i++) game.step(axis());
    assert.ok(check(),JSON.stringify(p()));
  }
  for(let i=0;i<18;i++)game.step(0);
  game.requestStance('roll');
  reach(()=>game.landings===3,()=>-1);
  assert.ok(game.grounded && p().x>51 && p().x<64 && Math.abs(p().y-35)<1);
  assert.equal(game.lastDamage,'fall');
  assert.equal(game.hearts,1);
  game.requestStance('stand');
  reach(()=>p().x<52.6,()=>-1);
  for(let i=0;i<20;i++)game.step(0);
  game.requestStance('roll');
  reach(()=>game.grounded && p().x>=58.2,()=>1);
  game.jump();
  reach(()=>game.landings===4,()=>1);
  game.requestStance('stand');
  reach(()=>atStoryPortal(chapter,p()),()=>Math.sign(chapter.portal.x-p().x));
  assert.ok(!game.trailLocked && !game.respawns);
});

for(const upper of [false,true]) {
  test(`The Fox Trail reaches the buried portal through the ${upper ? 'wolf den' : 'low tunnel'}`,()=>{
    const gear=upper ? maps.find(m=>m.id===161).gear : [];
    const chapter=storyChapter(161,gear),game=new Game(undefined,chapter.level);
    const p=()=>game.player.translation(),ahead={x:1,y:0},down={x:0,y:-1};
    function reach(check,limit,axis=1,input={},dig,tool='shovel') {
      for(let i=0;i<limit && !check();i++) {
        if(dig && !game.digCooldown) {
          game.strikeMonster(dig,tool,true);
          const target=game.digTarget(dig.x,dig.y,tool,true);
          if(target) game.dig(target.x,target.y,tool,dig,true);
        }
        game.step(axis,input);
      }
      assert.ok(check(),JSON.stringify(p()));
    }
    try {
      const entrance=20+23*WIDTH,plug=50+16*WIDTH;
      reach(()=>p().x>20.3,220);
      assert.ok(game.grounded && p().y>24 && game.owned.has('shovel'));
      assert.equal(game.cave.solid[entrance],M.Dirt);
      reach(()=>p().y<22.5,160,0,{},down);
      assert.equal(game.cave.solid[entrance],M.Air);
      reach(()=>p().x>=42.5 && p().y<19,600);
      if(upper) {
        reach(()=>p().y>22.65,200,1,{vertical:1});
        reach(()=>p().x>=64.4,440,1,{},ahead,'pickaxe');
        assert.ok(p().y>22 && game.monsters[0].hearts===0);
        assert.equal(game.cave.solid[plug],M.Dirt);
        reach(()=>p().x>=65.3,40);
        reach(()=>p().y<17.5,200,0,{vertical:-1});
        assert.ok(game.climbing);
      } else {
        reach(()=>p().x>=66,600,1,{},ahead);
        assert.equal(game.cave.solid[plug],M.Air);
        assert.equal(game.monsters[0].hearts,2);
      }
      reach(()=>atStoryPortal(chapter,p()),400);
      assert.ok(p().y<13 && !game.trailLocked && !game.keyDoor);
      assert.equal(game.hearts,3);
      assert.equal(game.respawns,0);
    } finally { game.dispose(); }
  });
}

test('Timber Tide teaches jumping off a floating log for the first island key',()=>{
  assert.deepEqual(islands.filter(id=>storyChapter(id).level.key),[200,215]);
  const game=play(200);
  try {
    const {x}=game.key;
    const log=game.driftwood.slice().sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
    place(game,log.x,log.y+.82);
    for(let i=0;i<5;i++) game.step(0);
    game.jump();
    for(let i=0;i<65 && !game.hasKey;i++) game.step(Math.sign(x-game.player.translation().x));
    assert.ok(game.hasKey);
  } finally {game.dispose();}
});

test('gravity boots can climb from the bottom of both channels and board under cannon fire',()=>{
  const game=play(islands.at(-1));
  try {
    assert.ok(game.owned.has('gravityBoots'));
    for(const {x,bottom,top} of game.ladders) {
      place(game,x,bottom+.85);
      for(let f=0;f<200 && game.player.translation().y<top+.8;f++) game.step(0,{vertical:1});
      assert.ok(game.player.translation().y>=top+.8);
    }
  } finally {game.dispose();}
});

test('the sand clock empties into the hollow when the clay stopper is removed',()=>{
  const game=play(deserts[1]);
  try {
    const {cave}=game;
    const floor=22*WIDTH+22;
    assert.equal(cave.solid[floor],M.Air);
    for(let x=22;x<24;x++)for(let y=24;y<=25;y++){
      assert.equal(cave.solid[y*WIDTH+x],M.Clay);
      cave.breakTile(y*WIDTH+x);
    }
    for(let f=0;f<18;f++) cave.flow();
    assert.equal(cave.solid[floor],M.Sand);
  } finally {game.dispose();}
});

test('a loaded raft sinks, releases its rider on jump and resurfaces',()=>{
  const game=play(islands[0]);
  try {
    const log=game.driftwood[0];
    place(game,log.x,log.y+.82);
    for(let f=0;f<38;f++) game.step(0);
    assert.ok(log.y<log.rest-.35 && game.grounded);
    game.jump();game.step(1);
    assert.ok(game.jumped);
    for(let f=0;f<60;f++) game.step(1);
    assert.equal(log.y,log.rest);
  } finally {game.dispose();}
});

test('Story bosses reset unfinished fights and stay defeated on death',()=>{
  for(const [ids,name] of [[forests,'bear'],[swamps,'serpent'],[deserts,'pharaoh'],[islands,'captain']]) {
    const game=play(ids.at(-1));
    try {
      const b=game.worldBoss;
      assert.equal(b.boss,name);
      if(name!=='serpent') game.hasKey=true;
      place(game,b.x-6,b.y+.82);
      assert.equal(game.activeBoss,b);
      assert.ok(game.trailLocked);
      function waitForOpening() {
        if(name!=='serpent')return;
        if(!b.exposed && b.attackTime===null)b.beginAttack(-1);
        for(let i=0;i<180 && (!b.exposed || !b.ready);i++) {
          b.step(game.physics,1/60,game.cave);
          if(b.canAttack)b.beginAttack(-1);
        }
        assert.ok(b.exposed && b.ready);
      }
      if(name==='serpent'){
        b.hit(1,'grapple');
        assert.equal(b.hearts,b.rules.hearts);
      }
      waitForOpening();
      b.hit(name==='bear' ? b.facing : 1,'grapple');
      assert.ok(b.hearts<b.rules.hearts);
      game.respawn('fall');
      assert.equal(b.hearts,b.rules.hearts);
      for(let i=0;i<30 && b.hearts;i++) {
        waitForOpening();
        if(name==='bear') for(let f=0;f<25 && !b.ready;f++) game.step(0);
        assert.ok(b.hit(name==='bear' ? b.facing : 1,'grapple'));
      }
      if(name==='serpent'){
        game.step(0);
        assert.ok(game.river.open && !game.river.keySuspended);
        assert.ok(game.trailLocked && !game.keyDoor.unlocked);
      }else assert.ok(!game.trailLocked);
      game.respawn('fall');
      assert.equal(b.hearts,0);
    } finally {game.dispose();}
  }
});

test('bear and river serpent commit to a telegraphed rush and strike',()=>{
  for(const id of [forests.at(-1),swamps.at(-1)]) {
    const game=play(id);
    try {
      const b=game.worldBoss,x=b.x;
      place(game,x-6,b.y+.82);
      for(let i=0;i<22;i++) game.step(0);
      assert.ok(Math.abs(b.x-x)<.25);
      assert.equal(game.hearts,3);
      for(let i=0;i<Math.ceil(b.rules.windup*60)+14;i++) game.step(0);
      assert.ok(b.x<x-5);
      assert.equal(game.hearts,2);
    } finally {game.dispose();}
  }
});

test('the pharaoh calls an army in waves and the bow gun fires across the water',()=>{
  const tomb=play(deserts.at(-1)),ship=play(islands.at(-1));
  try {
    const army=()=>tomb.monsters.filter(m=>m.summoned && m.hearts);
    assert.equal(army().length,0);
    place(tomb,46,26.82);
    for(let i=0;i<55;i++) tomb.step(0);
    assert.equal(army().length,2);
    for(let i=0;i<225;i++) tomb.step(0);
    assert.equal(army().length,4);
    tomb.respawn('fall');
    assert.equal(army().length,0);
    assert.equal(ship.monsters.filter(m=>m.cannon).length,2);
    const gun=ship.monsters.find(m=>m.cannon);
    const log=ship.driftwood.at(-2);
    place(ship,log.x,log.y+.82);
    let fired=false;
    for(let i=0;i<80;i++) {
      ship.step(0);
      if(gun.cannon.shot?.x<54) fired=true;
    }
    assert.ok(fired);
  } finally {tomb.dispose();ship.dispose();}
});

test('desert chapters have distinct terrain and objectives and use no room templates',()=>{
  const layouts=new Set(),objectives=new Set();
  for(const id of deserts) {
    const {level,objective}=storyChapter(id);
    assert.ok(level.desert);
    assert.equal(routes.get(id).rooms,'');
    layouts.add(Buffer.from(level.layout.solid).toString('base64'));
    objectives.add(objective);
  }
  assert.equal(layouts.size,deserts.length);
  assert.equal(objectives.size,deserts.length);
  const caravan=storyChapter(180).level;
  assert.ok(caravan.key.y<caravan.spawn.y-5);
  assert.equal(caravan.layout.solid[Math.floor(caravan.ladders[0].x)+25*WIDTH],M.Sand);
});

for(const id of castles) {
  const {name,rooms,index}=routes.get(id);
  if(!rooms)continue; // The rising furnace has its own climbing route.
  test(name+' can be crossed from spawn with the campaign loadout',()=>{
    const chapter=storyChapter(id,maps.find(m=>m.id===id).gear);
    const game=new Game(undefined,chapter.level);
    function reach(label,done,vertical=0,mine=false) {
      for(let i=0;i<500 && !game.dead && !game.respawns;i++) {
        const {x,y}=game.player.translation();
        if(done(x,y))return;
        for(const enemy of game.monsters) {
          const dx=enemy.x-x;
          if(Math.abs(dx)<1.55 && Math.abs(y-enemy.y)<1.8 && !enemy.guarding && enemy.ready)
            game.strikeMonster({x:Math.sign(dx),y:0},'pickaxe',true);
        }
        if(mine)for(const dy of [0,1]) {
          const target=game.digTarget(1,dy,'pickaxe',true);
          if(target) {
            game.dig(target.x,target.y,'pickaxe',{x:1,y:dy},true);
            break;
          }
        }
        game.step(1,{vertical});
      }
      assert.fail(label+' at '+JSON.stringify(game.player.translation()));
    }
    try {
      for(let i=0;i<rooms.length;i++) {
        const x=14+i*24+(index+2*i)%3,kind=rooms[i];
        if(kind==='k'||kind==='h') {
          const rung=x+(kind==='k'?5.32:4.32);
          reach('approach ladder',px=>px>rung-.46);
          reach('climb',px=>px>rung+1.3,1);
          if(kind==='k')reach('collect key',()=>game.castle.doors[0].taken);
        } else if(kind==='l') {
          for(const lip of [x+2,x+11]) {
            reach('takeoff',px=>px>lip-.79 && game.grounded);
            game.jump();
            reach('landing',px=>px>lip+5 && game.grounded);
            assert.notEqual(game.lastDamage,'lava');
          }
        } else reach('mine wall',px=>px>x+12,0,true);
      }
      reach('exit',(x,y)=>atStoryPortal(chapter,{x,y}));
      assert.equal(game.castle.doors[0].lift,1);
    } finally { game.dispose(); }
  });
}

test('every new castle gate has a key on its near side',()=>{
  for(const id of castles) {
    const {upper,layout,flood,key}=storyChapter(id).level;
    if(flood){assert.ok(key.x<valve.x && flood.locked);continue;}
    assert.ok(upper.map.key<upper.map.gate);
    assert.equal(layout.solid[Math.floor(upper.map.key)+Math.floor(upper.map.keyY)*WIDTH],M.Air);
  }
});

test('a frontal attack cannot stop a mauling charge, and the player gets back up',()=>{
  const game=play(forests.at(-1)),bear=game.worldBoss;
  try {
    place(game,bear.x-6,bear.y+.81);
    for(let i=0;i<120 && !game.knockdown;i++) {
      game.step(0);
      assert.equal(bear.facing,-1);
      assert.ok(bear.hit(1,i%2 ? 'drill' : 'grapple'));
      assert.equal(bear.hearts,10);
    }
    assert.ok(game.knockdown && game.stunned);
    assert.equal(game.facing,1);
    assert.ok(game.player.linvel().x<-10);
    assert.equal(game.hearts,2);
    for(let i=0;i<15;i++) {game.jump();game.step(1,{jet:true});}
    assert.equal(game.knockdown,1);
    assert.ok(!game.jetting && !game.jumped);
    for(let i=0;i<55;i++) game.step(0);
    assert.equal(game.hearts,2);
    assert.ok(!game.stunned && !game.knockdown);
    for(const x of [61,62]) assert.equal(game.cave.solid[x+26*WIDTH],M.Air);
  } finally {game.dispose();}
});

test('jumping the bear exposes the rear for a pickaxe counter before it can turn',()=>{
  const game=play(forests.at(-1)),bear=game.worldBoss;
  try {
    place(game,bear.x-8,bear.y+.81);
    for(let i=0;i<Math.ceil(bear.rules.windup*60);i++) game.step(0);
    game.jump();
    for(let i=0;i<130;i++) {
      const dx=bear.x-game.player.translation().x;
      game.step(dx>0?1:dx<-1.8?-1:0);
    }
    assert.equal(game.hearts,3);
    assert.ok(game.player.translation().x>bear.x);
    assert.equal(bear.facing,-1);
    assert.ok(game.strikeMonster({x:-1,y:0},'pickaxe',true));
    assert.equal(bear.hearts,8);
  } finally {game.dispose();}
});

test('the forest race restarts on a solid runway with room to accelerate',()=>{
  const game=play(162);
  try {
    assert.equal(game.course.length,4);
    for(const leap of game.course) {
      const x=Math.floor(leap.restart),top=leap.restartY ?? leap.top;
      assert.ok(game.cave.solid[x+(top-1)*WIDTH]);
      assert.equal(game.cave.solid[x+top*WIDTH],M.Air);
      assert.ok((leap.lip-leap.restart)*leap.direction>=10);
    }
  } finally {game.dispose();}
});

test('Lightning Oak sounds one thunderclap shortly after each live strike',()=>{
  const game=play(168);
  try {
    assert.equal(game.grove.kind,'storm');
    const strikes=[],claps=[];
    for(let i=0;i<60*18;i++) {
      const before=game.simulationTime;
      game.step(0);
      const now=game.simulationTime;
      if(stormPhase(before)<=0 && stormPhase(now)>0) strikes.push(now);
      if(thunderDue(before,now)) claps.push(now);
    }
    assert.equal(strikes.length,4);
    assert.equal(claps.length,4);
    claps.forEach((time,i)=>assert.ok(time-strikes[i]>.09 && time-strikes[i]<.15));
    assert.equal(game.hearts,3);
  } finally {game.dispose();}
});
