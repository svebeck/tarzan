import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Group,Texture} from 'three';
import {trailScenery} from '../src/trail-art.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {WIDTH,Material as M} from '../src/generator.ts';
import {Game,MAX_HEARTS,OXYGEN_SECONDS} from '../src/game.ts';
import {desertMaps,duneChapters,oilState} from '../src/desert-maps.ts';
import {newStorySave,STORY_ORDER,LAST_CHAPTER,readStorySave,completeStoryMap,nextStoryChapter,storyChapter,atStoryPortal} from '../src/story.ts';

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

test('The Grain Vault has room to dig and cross with just the local shovel and Spin Jump',t=>{
  const chapter=storyChapter(183,[]),g=new Game(undefined,chapter.level);
  t.after(()=>g.dispose());
  for(let f=0;f<1000;f++){
    const p=g.player.translation();
    if(atStoryPortal(chapter,p))break;
    if(g.grounded && p.x>=30 && p.x<31)g.jump();
    if(f%12===0)for(const y of [0,1,-.5]){
      const tile=g.digTarget(1,y,'shovel',true);
      if(tile && tile.y>=26 && g.dig(tile.x,tile.y,'shovel',{x:1,y},true))break;
    }
    if(p.x>63 && f%21===5)g.strikeMonster({x:1,y:0},'shovel',true);
    g.step(1);
  }
  assert.ok(atStoryPortal(chapter,g.player.translation()));
  assert.ok(g.cave.mined>0 && !g.owned.has('roll') && !g.respawns);
});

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
  assert.ok(g.hasKey && g.trailLocked);
  assert.equal(g.keysCarried,1);
});

test('a ladder descends into the first tomb without fall damage',t=>{
  const g=play(t,245);
  place(g,22,26.8);
  for(let i=0;i<160;i++) g.step(0,{vertical:-1});
  assert.ok(g.player.translation().y<15 && g.hearts===MAX_HEARTS);
  assert.ok(g.trailLocked && g.key.x>60);
});

test('Tomb of the Twins leads through the sand and across the oil to a real key door',t=>{
  const chapter=storyChapter(245,['pickaxe']),game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  function reach(check,limit,axis=1,input={},shovel=false) {
    for(let i=0;i<limit && !check();i++) {
      if(shovel && !game.digCooldown) {
        for(const y of [-1,0,1]) {
          const target=game.digTarget(1,y,'shovel',true);
          if(target && game.dig(target.x,target.y,'shovel',{x:1,y},true))break;
        }
      } else if(!shovel)game.strikeMonster({x:1,y:0},'pickaxe',true);
      game.step(axis,input);
    }
    assert.ok(check(),JSON.stringify(p()));
  }
  reach(()=>p().x>=22,170);
  reach(()=>p().y<15,220,0,{vertical:-1});
  assert.ok(game.trailLocked && !game.keyDoor.unlocked);
  reach(()=>p().x>=39.7,240);
  reach(()=>p().x>45,300,1,{vertical:-1},true);
  reach(()=>p().x>=46.8,100);
  const [oil]=game.desert.oil;
  reach(()=>(game.simulationTime+oil.phase)%5.5<.3,350,0);
  reach(()=>game.hasKey,440);
  assert.ok(game.trailLocked && !game.keyDoor.unlocked);
  reach(()=>atStoryPortal(chapter,p()),280);
  assert.ok(game.keyDoor.unlocked && !game.trailLocked);
  assert.equal(game.cave.solid[78+24*WIDTH],M.Bedrock);
  assert.equal(game.hearts,MAX_HEARTS);
  assert.equal(game.respawns,0);
});

test('the sand seal responds to the falling sand',t=>{
  const g=play(t,181);
  const {x,y}=g.desert.seal,gate=x+y*WIDTH;
  for(let i=0;i<180;i++)g.step(0);
  assert.ok(!g.trailLocked && !g.sealOpen && g.cave.solid[gate]===M.Bedrock);
  for(let x=22;x<24;x++)for(let y=24;y<=25;y++)g.cave.breakTile(x+y*WIDTH);
  for(let i=0;i<360 && !g.sealOpen;i++)g.step(0);
  assert.ok(!g.trailLocked && g.sealOpen && g.cave.solid[gate]===M.Air);
});

test('Buried Cistern can be cleared through the drain and guarded lower vault',t=>{
  const chapter=storyChapter(182,[]);
  const game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const p=()=>game.player.translation();
  function reach(check,limit,axis=0,input={},dig) {
    for(let i=0;i<limit && !check();i++) {
      if(dig && !game.digCooldown) {
        const target=game.digTarget(dig.x,dig.y,'shovel',true);
        if(target)game.dig(target.x,target.y,'shovel',dig,true);
      } else if(axis) {
        game.strikeMonster({x:axis,y:0},game.owned.has('pickaxe')?'pickaxe':'shovel',true);
      }
      game.step(axis,input);
    }
    assert.ok(check(),JSON.stringify(p()));
  }
  assert.deepEqual(game.monsters.map(monster=>monster.kind),['scorpion','mummy','scorpion']);
  assert.equal(game.trailLocked,false);
  reach(()=>p().x>=35.25,620,1,{swim:true});
  reach(()=>p().y<23,260);
  reach(()=>p().y<21.5,160,0,{}, {x:0,y:-1});
  reach(()=>p().x>=61.5,690,1,{swim:true});
  reach(()=>p().x>62.2,100,1);
  reach(()=>p().y<13,200,0,{vertical:-1});
  reach(()=>atStoryPortal(chapter,p()),350,1);
  assert.ok(game.monsters.every(monster=>monster.hearts===0));
  assert.equal(game.cave.solid[62+24*WIDTH],M.Bedrock);
  assert.equal(game.hearts,MAX_HEARTS);
  assert.equal(game.respawns,0);
});

test('a saved Sealed Spring checkpoint advances to Dune Passage with its gear',()=>{
  assert.ok(!maps.some(map=>map.id===188));
  assert.equal(nextStoryChapter(242),189);
  const save=readStorySave(JSON.stringify({...newStorySave(),chapter:188,elapsedMs:800,
    gear:['shovel'],equippedTool:'shovel',mapTimes:{182:3200,188:4500}}));
  assert.equal(save.chapter,189);
  assert.deepEqual(save.gear,['shovel']);
  assert.equal(save.equippedTool,'shovel');
  assert.equal(save.elapsedMs,0);
  assert.deepEqual(save.mapTimes,{182:3200});
});

test('every desert jump is reachable from rest at its checkpoint',t=>{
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
      g.requestStance('roll');
      for(let f=0;f<210 && g.landings===i;f++) {
        if(g.grounded && direction*(g.player.translation().x-takeoff)>=0) g.jump();
        g.step(direction);
      }
      assert.equal(g.landings,i+1,`course ${id}, jump ${i+1}`);
      assert.equal(g.respawns,0);
      g.requestStance('stand');
    }
    assert.equal(g.trailLocked,false);
  }
});

test('a missed jump in Dune Passage can land on a lower tier before an empty gap leads into the abyss',t=>{
  const game=play(t,189);
  for(let i=0;i<12;i++)game.step(0);
  game.requestStance('roll');
  for(let i=0;i<220 && game.landings===0;i++)game.step(1);
  assert.equal(game.landings,3);
  assert.equal(game.lastDamage,'fall');
  assert.equal(game.hearts,1);
  assert.equal(game.respawns,0);
  let lowest=game.player.translation().y;
  for(let i=0;i<230 && !game.respawns;i++) {
    game.step(1);
    lowest=Math.min(lowest,game.player.translation().y);
  }
  assert.ok(lowest<0);
  assert.equal(game.respawns,1);
  assert.equal(game.landings,3);
  assert.ok(game.player.translation().y>32);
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
