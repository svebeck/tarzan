import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {WIDTH,Material as M} from '../src/generator.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {STORY_ORDER,storyChapter,completeStoryMap,newStorySave,readStorySave,LAST_CHAPTER} from '../src/story.ts';
import {routes,forests,deserts,islands,swamps,castles,caves} from '../src/expedition.ts';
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
    assert.equal(maps.filter(m=>m.world===name).length,name==='Desert'?27:20,name);
  for(const {id,name} of routes.values()) {
    const {level,portal}=storyChapter(id);
    const {solid,water,lava}=level.layout;
    for(let i=0;i<solid.length;i++) if(solid[i]) assert.ok(!water[i]&&!lava[i],name);
    for(const p of [level.spawn,portal,...level.pickups,level.key].filter(Boolean)) {
      const tile=Math.floor(p.x)+Math.floor(p.y)*WIDTH;
      assert.ok(!solid[tile] && !solid[tile+WIDTH],name);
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
  for(const [id,lost] of [[swamps[0],['jet']],[27,['jet','drill']],[28,['jet','gravityBoots']]]) {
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

test('every added forest ride sags under load and reaches its lantern in order',()=>{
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

test('island keys can be collected by jumping from a nearby floating log',()=>{
  for(const id of islands.slice(0,-1)) {
    const game=play(id);
    try {
      const {x}=game.key;
      const log=game.driftwood.slice().sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
      place(game,log.x,log.y+.82);
      for(let i=0;i<5;i++) game.step(0);
      game.jump();
      for(let i=0;i<65 && !game.hasKey;i++) game.step(Math.sign(x-game.player.translation().x));
      assert.ok(game.hasKey,id+' key');
    } finally {game.dispose();}
  }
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
    for(let x=20;x<26;x++) {
      assert.equal(cave.solid[25*WIDTH+x],M.Clay);
      cave.breakTile(25*WIDTH+x);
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

test('living bosses gate exits and reset after death, defeated bosses stay down',()=>{
  for(const [ids,name] of [[forests,'bear'],[swamps,'serpent'],[deserts,'pharaoh'],[islands,'captain']]) {
    const game=play(ids.at(-1));
    try {
      const b=game.worldBoss;
      assert.equal(b.boss,name);
      game.hasKey=true;game.litCables=game.ziplines.length;
      place(game,b.x-6,b.y+.82);
      assert.equal(game.activeBoss,b);
      assert.ok(game.trailLocked);
      b.hit(1,'grapple');
      assert.ok(b.hearts<b.rules.hearts);
      game.respawn('fall');
      assert.equal(b.hearts,b.rules.hearts);
      while(b.hearts) assert.ok(b.hit(1,'grapple'));
      assert.ok(!game.trailLocked);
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
      for(let i=0;i<60;i++) game.step(0);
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

test('every new castle gate has a key on its near side',()=>{
  for(const id of castles) {
    const {upper,layout}=storyChapter(id).level;
    assert.ok(upper.map.key<upper.map.gate);
    assert.equal(layout.solid[Math.floor(upper.map.key)+Math.floor(upper.map.keyY)*WIDTH],M.Air);
  }
});
