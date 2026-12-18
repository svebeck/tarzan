import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Group,Texture} from 'three';
import {trailScenery} from '../src/trail-art.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {WIDTH,Material as M} from '../src/generator.ts';
import {Game,MAX_HEARTS,OXYGEN_SECONDS} from '../src/game.ts';
import {desertMaps,duneChapters,oilState} from '../src/desert-maps.ts';
import {newStorySave,STORY_ORDER,LAST_CHAPTER,readStorySave,completeStoryMap,storyChapter} from '../src/story.ts';

await RAPIER.init();
const maps=debugMaps();
function play(t,id) {
  const game=new Game(undefined,storyChapter(id,maps.find(m=>m.id===id).gear).level);
  t.after(()=>game.dispose());
  return game;
}
function place(game,x,y) {
  game.player.setTranslation({x,y},true);
  game.player.setLinvel({x:0,y:0},true);
}

test('desert scenery can build and animate every map, including the oasis palms',t=>{
  const ctx={fillRect(){},clearRect(){}};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete globalThis.document);
  for(const {id} of [...duneChapters,...desertMaps]) {
    const chapter=storyChapter(id,[]);
    const scenery=trailScenery(new Group(),'desert',new Texture(),
      ()=>({fire:new Group(),light:new Group(),update(){}}),chapter);
    scenery.terrainChanged(chapter.level.layout.solid);
    for(const time of [0,3,4]) scenery.update(time,50,26,50,15,false,0);
  }
});

test('returning players visit just the new desert stops in order and keep their old times',()=>{
  const existing=STORY_ORDER.filter(id=>id!==LAST_CHAPTER && !desertMaps.some(map=>map.id===id));
  const mapTimes=Object.fromEntries(existing.map(id=>[id,875]));
  let save=readStorySave(JSON.stringify({...newStorySave(),chapter:LAST_CHAPTER,mapTimes}));
  for(const map of desertMaps) {
    assert.equal(save.chapter,map.id);
    assert.equal(STORY_ORDER[STORY_ORDER.indexOf(map.after)+1],map.id);
    save=completeStoryMap({...save,elapsedMs:500});
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  for(const id of existing) assert.equal(save.mapTimes[id],875);
  assert.deepEqual(readStorySave(JSON.stringify(save)),save);
});

test('quicksand pulls the player down, drains air and allows escape with Up or Jump',t=>{
  for(const jump of [false,true]) {
    const g=play(t,240);
    place(g,18,26.8);
    for(let i=0;i<160;i++) g.step(0);
    assert.ok(g.player.translation().y<25 && g.oxygen<OXYGEN_SECONDS && !g.inWater);
    let peak=0;
    for(let i=0;i<100;i++) {
      if(jump && i%18===0) g.jump();
      g.step(0,{vertical:jump?0:1});
      peak=Math.max(peak,g.player.translation().y);
    }
    assert.ok(peak>27);
    assert.equal(g.oxygen,OXYGEN_SECONDS);
  }
});

test('a scorpion winds up before delivering a poisonous sting',t=>{
  const g=play(t,241);
  place(g,19,26.81);
  for(let i=0;i<22;i++) g.step(0);
  assert.equal(g.hearts,MAX_HEARTS);
  assert.ok(g.monsters[0].attackTime>0);
  for(let i=0;i<55;i++) g.step(0);
  assert.equal(g.hearts,MAX_HEARTS-1);
  assert.equal(g.lastDamage,'poison');
});

test('the wind lifts a stationary rider high enough to steer onto every upper ledge',t=>{
  for(const id of [242,246]) {
    const g=play(t,id);
    assert.ok(!g.owned.has('jet'));
    for(const w of g.desert.winds) {
      place(g,w.x,w.y+.81);
      const direction=id===246 && w===g.desert.winds[1] ? -1 : 1;
      let steer=false;
      for(let f=0;f<185;f++) {
        if(g.player.translation().y>w.y+w.height-.5) steer=true;
        g.step(steer?direction:0);
        if(steer && g.grounded) break;
      }
      const p=g.player.translation();
      assert.ok(g.grounded && (p.x-w.x)*direction>3 && p.y>w.y+w.height-2,JSON.stringify({w,p}));
      assert.equal(g.hearts,MAX_HEARTS);
    }
  }
});

test('oil warns before it ignites, and bathing in a spring puts the fire out',t=>{
  const g=play(t,243),oil=g.desert.oil[0];
  place(g,20,26.82);
  while(oilState(oil,g.simulationTime)!=='sparks') g.step(0);
  assert.ok(!g.onFire);
  while(oilState(oil,g.simulationTime)!=='fire') g.step(0);
  assert.ok(g.onFire);
  for(let i=0;i<61;i++) g.step(0);
  assert.equal(g.hearts,2);
  place(g,45,24);
  g.step(0);
  assert.ok(!g.onFire && g.inWater);
});

test('the oasis heals and has a swimmable passage under the arch',t=>{
  const g=play(t,244);
  g.hearts=1;
  place(g,40,20.8);
  for(let i=0;i<170;i++) g.step(i>70?1:0);
  assert.equal(g.hearts,MAX_HEARTS);
  assert.ok(g.hasKey && !g.trailLocked);
});

test('a ladder descends into the first tomb without fall damage',t=>{
  const g=play(t,245);
  place(g,22,26.8);
  for(let i=0;i<160;i++) g.step(0,{vertical:-1});
  assert.ok(g.player.translation().y<15 && g.hearts===MAX_HEARTS);
  assert.ok(g.trailLocked && g.key.x>60);
});

test('the sand, water and lava seals require a change in the actual terrain',t=>{
  for(const [id,left,right,bottom,top] of [[181,21,25,25,26],[182,35,36,21,22],[188,33,35,26,28]]) {
    const g=play(t,id);
    const {x,y}=g.desert.seal,gate=x+y*WIDTH;
    for(let i=0;i<180;i++) g.step(0);
    assert.ok(g.trailLocked && !g.sealOpen && g.cave.solid[gate]===M.Bedrock);
    for(let u=left;u<right;u++) for(let v=bottom;v<top;v++) {
      assert.equal(g.cave.solid[u+v*WIDTH],M.Clay);
      g.cave.breakTile(u+v*WIDTH);
    }
    for(let i=0;i<360 && g.trailLocked;i++) g.step(0);
    assert.ok(!g.trailLocked && g.sealOpen && g.cave.solid[gate]===M.Air,String(id));
  }
});

test('every desert jump is reachable from rest at its checkpoint, including after a miss',t=>{
  for(const [id,count] of [[189,6],[195,4]]) {
    const g=play(t,id);
    assert.equal(g.desert.jumps.length,count);
    for(const [i,j] of g.desert.jumps.entries()) {
      const {restart,top,takeoff,direction}=j;
      assert.equal(g.landings,i);
      assert.ok(g.trailLocked);
      assert.ok(direction>0 ? j.left-j.lip>=18 : j.lip-j.right>=18);
      // Isolate each runway from the previous landing's momentum and the transfers.
      place(g,restart,top+.81);
      for(let f=0;f<12;f++) g.step(0);
      const before=g.respawns;
      for(let f=0;f<230 && g.respawns===before;f++) g.step(direction,{roll:true});
      assert.equal(g.landings,i);
      assert.equal(g.respawns,before+1);
      assert.ok(Math.abs(g.player.translation().x-restart)<.1);
      for(let f=0;f<10;f++) g.step(0);
      g.requestStance('roll');
      for(let f=0;f<210 && g.landings===i;f++) {
        if(g.grounded && direction*(g.player.translation().x-takeoff)>=0) g.jump();
        g.step(direction);
      }
      assert.equal(g.landings,i+1,`course ${id}, jump ${i+1}`);
      assert.equal(g.respawns,before+1);
      g.requestStance('stand');
    }
    assert.equal(g.trailLocked,false);
  }
});

test('lowering the offering by one tile opens the gate without breaking the box',t=>{
  const g=play(t,196);
  for(let f=0;f<80;f++) g.step(0);
  assert.ok(!g.crateGateOpen);
  const {plate}=g.crateGate;
  const sand=Math.floor(plate.x)+plate.y*WIDTH;
  assert.equal(g.cave.solid[sand],M.Sand);
  // Approach from the left so the box clears the bevel of the bank.
  for(let i=3;i>=0;i--) g.cave.breakTile(sand-i);
  for(let f=0;f<90;f++) g.step(0);
  assert.ok(g.crateOnPlate && g.crateGateOpen);
});

test('the pharaoh counters the third drill hit and resets the count on respawn',t=>{
  const g=play(t,198),boss=g.worldBoss;
  function strike() {
    for(let f=0;f<60 && !boss.ready;f++) g.step(0);
    assert.ok(boss.hit(1,'drill'));
  }
  strike();
  strike();
  const hearts=boss.hearts;
  strike();
  assert.ok(boss.countering && boss.blockFlash);
  assert.equal(boss.hearts,hearts);
  assert.equal(boss.hit(1,'drill'),false);
  boss.resetBoss();
  strike();
  boss.resetBoss();
  strike();
  strike();
  assert.equal(boss.hearts,hearts);
});
