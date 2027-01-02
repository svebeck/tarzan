import {finishBoss} from './finish-boss.mjs';
import {caves,snows,forests,swamps,deserts,islands,castles} from '../src/expedition.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game, STEP } from '../src/game.ts';
import {CottageChase,gustX,wizardX} from '../src/cottage-chase.ts';
import { lanternRig } from '../src/cave-trials.ts';
import { readGameMode, atStoryPortal, atSecretPortal, SANDFALL_CAVERN_CHAPTER, CASTLE_CHAPTER, emberdeepLevel, emberdeepSave, portalPackInView } from '../src/story.ts';
import { chapterAction, worldTransition } from '../src/atlas.ts';
import { KEEP } from '../src/wizard-duel.ts';
import { debugMaps } from '../src/debug-maps.ts';
import { cableY } from '../src/woodlands.ts';
import { environments, LAGOON_Y } from '../src/environments.ts';
import { Cave, HEIGHT, Material, VISIBLE_FLUID, WIDTH } from '../src/cave.ts';
import { fluidRibbons, touchesLava } from '../src/fluid-surface.ts';
import { FUEL_SECONDS } from '../src/upgrades.ts';
import { AMBUSH_CHAPTER, BURIED_STEPS_CHAPTER, COTTAGE_LEFT_X, COTTAGE_X, FIRST_MOUNTAIN_CHAPTER, INTRO_QUIET_SECONDS, LAST_CHAPTER, MOUNTAIN_CHAPTERS, STORY_ORDER, SURFACE_Y, completeStoryMap, formatMapTime, introLineAt, newStorySave, nextStoryChapter, readStorySave, storyChapter, storyChapterName, storyPortalReady, storyResults } from '../src/story.ts';
import { MOUNTAIN_INTRO_SECONDS, MOUNTAIN_SLIP_START, mountainGust, mountainInteriorShade, mountainLevel } from '../src/mountain-levels.ts';

await RAPIER.init();

test('only playable modes restore, including legacy Sandbox preferences',()=>{
  for(const mode of ['expedition','sandbox','endless'])assert.equal(readGameMode(mode),'expedition');
  assert.equal(readGameMode('goldshaft'),'goldshaft');
  assert.equal(readGameMode('story'),'story');
  assert.equal(readGameMode(null),'story');
  assert.equal(readGameMode('unknown'),'story');
});

const right={x:1,y:0};
function chapterNamed(name,gear) {
  const index=STORY_ORDER.find(id=>storyChapterName(id)===name);
  assert.notEqual(index,undefined);
  return storyChapter(index,gear);
}
function reachedPortal(game,chapter) {
  return atStoryPortal(chapter,game.player.translation());
}
function advanceUntil(game,ready,limit,axis=0,input={},beforeStep) {
  for(let i=0;i<limit && !ready();i++) {
    beforeStep?.();
    game.step(axis,input);
  }
  assert.ok(ready(),JSON.stringify(game.player.translation()));
}

function useDigger(game,direction,tool) {
  const tile=game.digTarget(direction.x,direction.y,tool,true);
  if(tile) game.dig(tile.x,tile.y,tool,direction,true);
}
function digAhead(game) {
  const crate=game.crates.target(game.player,right,'pickaxe');
  if(crate && game.crates.strike(crate,game.player)) return;
  const tile=game.digTarget(1,0,false,true);
  if(tile) game.dig(tile.x,tile.y,false,right,true);
}

test('the cottage scene, saved chapters, and portal requirements have consistent state', () => {
  assert.equal(storyChapter(0).outdoors,true);
  assert.equal(introLineAt(INTRO_QUIET_SECONDS-.01),undefined);
  assert.deepEqual([2.5,3.5,4.8].map(t=>introLineAt(INTRO_QUIET_SECONDS+t)?.text),['Help!','Dad!','Mum!']);
  assert.equal(introLineAt(INTRO_QUIET_SECONDS+6)?.speaker,'wizard');
  assert.equal(introLineAt(INTRO_QUIET_SECONDS+6)?.text,'Mohahahaha!');
  assert.equal(storyPortalReady(0,false,0),false);
  assert.equal(storyPortalReady(0,true,0),true);
  assert.equal(storyPortalReady(2,true,0),false);
  assert.equal(storyPortalReady(2,true,1),true);
  assert.equal(storyChapter(LAST_CHAPTER).portal,null);
  assert.deepEqual(storyChapter(0).level.pickups,[]);
  assert.equal(storyChapter(1).level.startingGear.includes('shovel'),false);
  assert.deepEqual(storyChapter(1).level.pickups.map(pickup=>pickup.kind),['pickaxe']);
  assert.deepEqual(storyChapter(2).level.pickups,[]);
  assert.deepEqual(storyChapter(BURIED_STEPS_CHAPTER).level.pickups.map(pickup=>pickup.kind),['shovel']);
  assert.deepEqual(storyChapter(BURIED_STEPS_CHAPTER,['shovel']).level.pickups,[]);
  assert.equal(nextStoryChapter(2),BURIED_STEPS_CHAPTER);
  let chapter=BURIED_STEPS_CHAPTER;
  for(const name of ['The Long Seam','The Old Quarry','The Drowned Grotto','The Ember Crossing',
    'Sandfall Cavern','The Troll Den','The Hanging Gallery','The Flooded Mine','The Cinder Shaft','The Split Basin',
    'The Tollworks','The Twin Sluices',...caves.map(storyChapterName),'The Wizard’s Lock','Whitecap Pass','Gale Ridge','The Frozen Divide',
    'Frostfang Hollow','The Avalanche Run','The Icicle Vault','Cloudspire Crossing',...snows.map(storyChapterName),'Frostbite Summit',
    'Jungle Swamp','Howler Heights','Blackwater Lock','Thorncoil Temple',...swamps.map(storyChapterName),'Lantern Forest','The Hollow Oak',
    'Wolfroot Den','Bandit Lookout','The Crown Relay','The Windbreak','The Root Vault','Skyhook Run',...forests.map(storyChapterName),
    'Sunken Desert',...deserts.map(storyChapterName),'Beach Island',...islands.map(storyChapterName),'The Gatehouse','The Shattered Armoury',
    'The Old Throne Room',...castles.map(storyChapterName),'The Hollow Keep']) {
    chapter=nextStoryChapter(chapter);
    assert.equal(storyChapter(chapter).name,name);
  }
  assert.equal(nextStoryChapter(chapter),LAST_CHAPTER);
  assert.equal(nextStoryChapter(LAST_CHAPTER),undefined);
  assert.equal(readStorySave(JSON.stringify({chapter:BURIED_STEPS_CHAPTER})).chapter,BURIED_STEPS_CHAPTER);
  for(const index of STORY_ORDER) {
    const {level}=storyChapter(index,['shovel']);
    assert.ok(level.startingGear.includes('shovel'));
    assert.equal(level.pickups.some(pickup=>pickup.kind==='shovel'),false);
  }
  assert.equal(readStorySave('{"chapter":99}'),null);
  assert.equal(readStorySave('{'),null);
});

test('Story migrates old checkpoints and respects explicitly empty inventories', () => {
  const legacy=readStorySave('{"chapter":2}');
  assert.deepEqual(legacy,{chapter:2,introSeen:true,gear:['pickaxe'],equippedTool:null,elapsedMs:0,mapTimes:{}});
  assert.deepEqual(readStorySave('{"chapter":2,"shovelUnlocked":true}').gear,['pickaxe','shovel']);
  const empty=readStorySave('{"chapter":2,"shovelUnlocked":true,"gear":[],"equippedTool":"pickaxe"}');
  assert.deepEqual(storyChapter(empty.chapter,empty.gear).level.startingGear,[]);
  assert.equal(empty.equippedTool,null);
  const malformed=readStorySave('{"chapter":6,"gear":["shovel","shovel","toString",2,"grapple"],"equippedTool":"grapple"}');
  assert.deepEqual(malformed.gear,['shovel','grapple']);
  assert.equal(malformed.equippedTool,'grapple');
  assert.deepEqual(readStorySave(JSON.stringify({chapter:LAST_CHAPTER})).gear,['pickaxe','grapple']);
});

test('gear and the selected tool persist after a portal and a saved checkpoint reload', () => {
  const gear=['pickaxe','shovel','roll','spin','jet','gravityBoots','drill'];
  const chapter=storyChapter(3,gear);
  const game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<42;i++) game.step(1);
    assert.ok(game.owned.has('grapple'));
    const cleared=completeStoryMap({...newStorySave(),chapter:3,gear:[...game.owned],equippedTool:'grapple'});
    const restored=readStorySave(JSON.stringify(cleared));
    const arrival=storyChapter(restored.chapter,restored.gear);
    const resumed=new Game(undefined,arrival.level);
    try {
      assert.equal(arrival.name,'The Hanging Gallery');
      assert.deepEqual([...resumed.owned],[...gear,'grapple']);
      assert.equal(restored.equippedTool,'grapple');
      assert.deepEqual(storyChapter(3,restored.gear).level.pickups,[]);
      assert.deepEqual(storyChapter(1,restored.gear).level.pickups,[]);
      assert.deepEqual(storyChapter(2,restored.gear).level.pickups,[]);
      assert.deepEqual(arrival.level.pickups,[]);
    } finally { resumed.dispose(); }
  } finally { game.dispose(); }
});

test('Story saves record one split per cleared map and sum them in route order', () => {
  let save=newStorySave();
  for(const [index,chapter] of STORY_ORDER.slice(0,-1).entries()) {
    assert.equal(save.chapter,chapter);
    assert.equal(save.elapsedMs,0);
    save.elapsedMs=(index+1)*12500;
    save=completeStoryMap(save);
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  assert.equal(completeStoryMap(save),null);
  const restored=readStorySave(JSON.stringify(save));
  assert.deepEqual(restored,save);
  const result=storyResults(restored);
  assert.deepEqual(result.splits,STORY_ORDER.slice(0,-1).map((chapter,index)=>({
    id:chapter,level:index+1,name:storyChapterName(chapter),duration:(index+1)*12500,
  })));
  assert.equal(result.complete,true);
  assert.equal(formatMapTime(result.total),'2422:30.0');

  const partial=readStorySave('{"chapter":4,"elapsedMs":-100,"mapTimes":{"3":4200,"5":-10,"99":2000}}');
  assert.equal(partial.elapsedMs,0);
  assert.deepEqual(storyResults(partial),{splits:[{id:3,level:10,name:'The Troll Den',duration:4200}],total:4200,complete:false});
});

test('the ambush follows the Split Basin and an old cleared game resumes at the new act', () => {
  const basin=STORY_ORDER.find(id=>storyChapterName(id)==='The Split Basin');
  const gear=['pickaxe','shovel','grapple','drill','jet'];
  const arrival=completeStoryMap({...newStorySave(),chapter:basin,gear,equippedTool:'drill',elapsedMs:12000});
  assert.equal(arrival.chapter,AMBUSH_CHAPTER);
  assert.equal(arrival.introSeen,false);
  assert.equal(readStorySave(JSON.stringify(arrival)).introSeen,false);
  assert.equal(storyPortalReady(arrival.chapter,arrival.introSeen,0),false);
  assert.deepEqual(storyChapter(arrival.chapter,gear,true).level.pickups.map(p=>p.kind),['roll','shovel']);
  const oldEnding=readStorySave(JSON.stringify({...arrival,chapter:LAST_CHAPTER,introSeen:true}));
  assert.deepEqual(oldEnding,arrival);
  const afterSpell={...arrival,introSeen:true,gear:[],equippedTool:'hands'};
  assert.deepEqual(readStorySave(JSON.stringify(afterSpell)),afterSpell);
  assert.equal(storyPortalReady(afterSpell.chapter,afterSpell.introSeen,0),true);
});

test('a save at the old ending resumes at the mountain slip with its recorded times', () => {
  const wizardLock=STORY_ORDER.find(id=>storyChapterName(id)==='The Wizard’s Lock');
  const gear=['pickaxe','shovel','grapple','drill'];
  const arrival=completeStoryMap({...newStorySave(),chapter:wizardLock,gear,equippedTool:'drill',elapsedMs:24000});
  assert.equal(arrival.chapter,FIRST_MOUNTAIN_CHAPTER);
  assert.equal(arrival.introSeen,false);
  assert.equal(storyPortalReady(arrival.chapter,false,0),false);
  assert.deepEqual(readStorySave(JSON.stringify({...arrival,chapter:LAST_CHAPTER,introSeen:true})),arrival);
  const afterSlip={...arrival,introSeen:true,gear:[],equippedTool:'hands'};
  assert.deepEqual(readStorySave(JSON.stringify(afterSlip)),afterSlip);
  assert.equal(storyPortalReady(afterSlip.chapter,true,0),true);
});

test('the first three mountain passes can be crossed with regular jumps and swimming', () => {
  const jumps=[[26.4,38.38,84.2],[11.6,25.78,48.76,76.4,82.64],[65.7,83.62,88.45]];
  for(const [pass,id] of MOUNTAIN_CHAPTERS.slice(0,3).entries()) {
    const chapter=storyChapter(id),game=new Game(undefined,chapter.level);
    try {
      assert.equal(chapter.outdoors,true);
      assert.equal(game.owned.size,0);
      assert.ok(game.cave.water.some(amount=>amount>0));
      if(pass<2)assert.deepEqual(game.monsters.map(m=>m.kind),pass===0 ? ['spider','spider'] : ['wolf','spider']);
      if(pass===0) {
        for(let i=0;i<Math.ceil(MOUNTAIN_INTRO_SECONDS/STEP);i++) {
          if(i===Math.ceil(MOUNTAIN_SLIP_START/STEP)) game.player.setLinvel({x:7,y:0},true);
          game.step(0);
        }
        assert.ok(game.player.translation().x>17 && game.groundMaterial===Material.Snow);
      }
      let nextJump=0,swam=false;
      advanceUntil(game,()=>reachedPortal(game,chapter),1600,1,
        {swim:true,stroke:true},()=>{
          swam ||= game.inWater;
          if(game.grounded && game.player.translation().x>=jumps[pass][nextJump]) {
            game.jump();nextJump++;
          }
        });
      assert.ok(swam);
      assert.equal(nextJump,jumps[pass].length);
      assert.equal(game.hearts,3);
      assert.equal(game.respawns,0);
      if(pass===2) assert.equal(game.monster.hearts,3);
    } finally { game.dispose(); }
  }
});

test('saves from the previous mountain ending open the first new pass with their existing times', () => {
  const saved={...newStorySave(),chapter:LAST_CHAPTER,introSeen:true,gear:['shovel'],mapTimes:{20:12800}};
  const continued=readStorySave(JSON.stringify(saved));
  assert.equal(continued.chapter,MOUNTAIN_CHAPTERS[3]);
  assert.deepEqual(continued.gear,saved.gear);
  assert.deepEqual(continued.mapTimes,saved.mapTimes);
  assert.equal(readStorySave(JSON.stringify({...saved,mapTimes:{...saved.mapTimes,21:14040}})).chapter,MOUNTAIN_CHAPTERS[4]);
  assert.equal(readStorySave(JSON.stringify({...saved,mapTimes:{...saved.mapTimes,21:14040,22:16500}})).chapter,MOUNTAIN_CHAPTERS[5]);
  assert.equal(readStorySave(JSON.stringify({...saved,mapTimes:{...saved.mapTimes,21:14040,22:16500,23:18000}})).chapter,MOUNTAIN_CHAPTERS[6]);
});

test('Frostfang Hollow can be cleared by swimming the tunnel pool, jumping its pit, and fighting the patrols', () => {
  const chapter=chapterNamed('Frostfang Hollow'),game=new Game(undefined,chapter.level);
  try {
    let sheltered=false,swam=false,jumpedPit=false;
    const ridgeHeight=game.player.translation().y;
    advanceUntil(game,()=>reachedPortal(game,chapter),1600,1,{swim:true,stroke:true},()=>{
      const {x,y}=game.player.translation();
      if(x>46 && x<58 && game.grounded) {
        assert.ok(ridgeHeight-y>=14);
        sheltered ||= !game.isSkyExposed();
      }
      swam ||= game.inWater;
      if(!jumpedPit && x>=59.66 && game.grounded) {
        game.jump();
        jumpedPit=true;
      }
      if(game.owned.has('pickaxe')) game.strikeMonster(right,'pickaxe',true);
    });
    assert.ok(sheltered);
    assert.ok(swam && jumpedPit);
    assert.deepEqual(game.monsters.map(monster=>monster.kind),['spider','troll','spider','troll']);
    assert.ok(game.monsters.every(monster=>!monster.hearts));
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('a missed jump into the Frostfang Hollow pit respawns the miner', () => {
  const chapter=chapterNamed('Frostfang Hollow'),game=new Game(undefined,chapter.level);
  try {
    game.player.setTranslation({x:58.7,y:25.81},true);
    advanceUntil(game,()=>game.respawns===1,150,1);
    assert.equal(game.respawnReason,'fall');
  } finally { game.dispose(); }
});

test('Frostfang Hollow can also be crossed on the exposed pillars', () => {
  const chapter=chapterNamed('Frostfang Hollow'),game=new Game(undefined,chapter.level);
  const lips=[15.78,25.72,31.72,41.72,47.70,57.72,63.72,73.72];
  try {
    for(const lip of lips) {
      advanceUntil(game,()=>game.grounded && game.player.translation().x>=lip,180,1);
      assert.ok(game.player.translation().y>39);
      assert.ok(game.isSkyExposed());
      game.jump();
    }
    advanceUntil(game,()=>reachedPortal(game,chapter),320,1);
    assert.deepEqual(game.monsters.map(monster=>monster.hearts),[2,3,2,3]);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('Avalanche Run requires a ball-speed jump across the final chasm', () => {
  const chapter=chapterNamed('The Avalanche Run');
  const alcove=chapter.level.mountain.interior;
  assert.equal(mountainInteriorShade(alcove,chapter.level.spawn.x),1);
  assert.ok(mountainInteriorShade(alcove,14)>0 && mountainInteriorShade(alcove,14)<1);
  assert.equal(mountainInteriorShade(alcove,16),0);
  for(const ball of [true,false]) {
    const game=new Game(undefined,chapter.level),position=()=>game.player.translation();
    try {
      assert.equal(game.isSkyExposed(),false);
      for(const lip of [24.49,39.5]) {
        advanceUntil(game,()=>position().x>=lip && game.grounded,340,1);
        game.jump();
      }
      advanceUntil(game,()=>position().x>=45.7 && game.grounded,135,1);
      assert.ok(game.owned.has('roll') && game.isSkyExposed());
      if(ball) game.requestStance('roll');
      advanceUntil(game,()=>position().x>=67.5 && game.grounded,350,1);
      if(ball) assert.ok(game.rolling && game.player.linvel().x>=15);
      game.jump();
      if(ball) {
        advanceUntil(game,()=>position().x>=91 && game.grounded,185,1);
        game.requestStance('stand');
        advanceUntil(game,()=>reachedPortal(game,chapter),85,1);
        assert.equal(game.hearts,3);
        assert.equal(game.respawns,0);
      } else {
        advanceUntil(game,()=>game.respawns===1,185,1);
        assert.equal(game.respawnReason,'hazard');
      }
    } finally { game.dispose(); }
  }
});

test('the Icicle Vault can be crossed by keeping moving and swimming the meltwater pool', () => {
  const chapter=chapterNamed('The Icicle Vault'),game=new Game(undefined,chapter.level);
  try {
    let swam=false;
    advanceUntil(game,()=>reachedPortal(game,chapter),1600,1,{swim:true,stroke:true},()=>{
      swam ||= game.inWater;
      if(game.owned.has('pickaxe')) game.strikeMonster(right,'pickaxe',true);
    });
    assert.ok(swam);
    assert.ok(game.icicles.every(icicle=>icicle.state==='shattered'));
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('Cloudspire Crossing needs the jet pack and each landing offers room to refuel', () => {
  const chapter=chapterNamed('Cloudspire Crossing'),game=new Game(undefined,chapter.level);
  const landings=[
    [12.3,25.5,45,Material.Snow],[28.3,43.5,49,Material.Ice],[47.3,60.9,44,Material.Snow],
    [63.3,77.7,51,Material.Ice],[77.65,94.1,47,Material.Snow],
  ];
  try {
    assert.equal(game.monsters.length,1);
    const spider=game.monster;
    assert.ok(spider?.kind==='spider' && spider.x>=77.5 && spider.x<=79.5);
    const directions=new Set();
    let leftmost=spider.x,rightmost=spider.x;
    for(let i=0;i<140;i++) {
      game.step(0);
      assert.ok(Math.abs(spider.y-51)<.02);
      directions.add(spider.facing);
      leftmost=Math.min(leftmost,spider.x);
      rightmost=Math.max(rightmost,spider.x);
    }
    assert.equal(directions.size,2);
    assert.ok(rightmost-leftmost>.55);
    for(let i=0;i<landings.length;i++) {
      const [launchX,landingX,top,material]=landings[i];
      const position=()=>game.player.translation();
      advanceUntil(game,()=>position().x>=launchX && game.grounded,190,1);
      assert.ok(game.owned.has('jet') && game.fuel===FUEL_SECONDS);
      if(i===0) {
        game.jump();
        advanceUntil(game,()=>game.respawns===1,150,1);
        assert.equal(game.respawnReason,'hazard');
        advanceUntil(game,()=>position().x>=launchX && game.grounded,190,1);
      }
      if(i===landings.length-1) {
        game.jump();
        game.step(1);
      }
      let jetUsed=false,landed=false;
      for(let step=0;step<260 && !landed;step++) {
        const {x,y}=position();
        const approach=x<landingX-.65;
        const jet=approach && y+game.player.linvel().y*.19<top+2;
        game.step(approach ? 1 : 0,{jet});
        jetUsed ||= game.jetting;
        landed=position().x>=landingX-1 && game.grounded;
      }
      assert.ok(landed && jetUsed,`crossing ${i+1}`);
      assert.equal(game.groundMaterial,material);
      assert.ok(game.fuel<FUEL_SECONDS);
      advanceUntil(game,()=>game.fuel===FUEL_SECONDS,150);
    }
    advanceUntil(game,()=>reachedPortal(game,chapter),90,1);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,1);
    assert.equal(spider.hearts,2);
    assert.ok(spider.x>=77.5 && spider.x<=79.5);
  } finally { game.dispose(); }
});

test('an icicle warns before falling, hits once, and can be dodged or blocked by terrain', () => {
  for(const scenario of ['hit','dodge','shield']) {
    const chapter=chapterNamed('The Icicle Vault');
    if(scenario==='shield') chapter.level.layout.solid.fill(Material.Stone,23+35*WIDTH,27+35*WIDTH);
    const game=new Game(undefined,chapter.level);
    try {
      const icicle=game.icicles[0];
      game.player.setTranslation({x:icicle.x,y:32.81},true);
      if(scenario==='shield') {
        for(let i=0;i<80;i++) game.step(0);
        assert.equal(icicle.state,'hanging');
        assert.equal(game.hearts,3);
        continue;
      }
      advanceUntil(game,()=>icicle.state==='warning',5);
      assert.equal(icicle.y,icicle.anchorY);
      assert.equal(icicle.event,'crack');
      assert.equal(game.hearts,3);
      advanceUntil(game,()=>icicle.state==='shattered',90,scenario==='dodge' ? -1 : 0);
      assert.equal(game.hearts,scenario==='hit' ? 2 : 3);
      if(scenario==='hit') {
        assert.equal(game.lastDamage,'icicle');
        for(let i=0;i<30;i++) game.step(0);
        assert.equal(game.hearts,2);
        game.player.setTranslation({x:24.5,y:-3},true);
        game.step(0);
        assert.equal(game.respawns,1);
        assert.equal(icicle.state,'hanging');
      }
    } finally { game.dispose(); }
  }
});

test('the Frozen Divide troll can be defeated with the shovel found on the summit route', () => {
  const chapter=storyChapter(MOUNTAIN_CHAPTERS[2]),game=new Game(undefined,chapter.level);
  try {
    const shovel=game.pickups.find(pickup=>pickup.kind==='shovel');
    game.player.setTranslation(shovel,true);
    game.step(0);
    assert.ok(game.owned.has('shovel'));
    game.player.setTranslation({x:88,y:46.82},true);
    game.player.setLinvel({x:0,y:0},true);
    let swing=7;
    advanceUntil(game,()=>game.monster.hearts===0,180,1,{},()=>{
      // Wait out the club guard instead of feeding the troll a counter.
      if(game.monster.guarding) return;
      if(--swing>0) return;
      game.strikeMonster(right,'shovel',true);
      swing=14;
    });
    assert.equal(game.hearts,3);
    advanceUntil(game,()=>reachedPortal(game,chapter),120,1);
  } finally { game.dispose(); }
});

test('a troll club hit takes one heart and blocks jumps until the stun wears off', () => {
  const chapter=storyChapter(MOUNTAIN_CHAPTERS[2]),game=new Game(undefined,chapter.level);
  try {
    game.player.setTranslation({x:89.1,y:46.81},true);
    game.step(0);
    assert.equal(game.monster.attackTime,0);
    assert.equal(game.hearts,3);
    advanceUntil(game,()=>game.stunned,45);
    assert.equal(game.hearts,2);
    assert.equal(game.lastDamage,'club');
    assert.ok(game.player.linvel().x<0);
    advanceUntil(game,()=>!game.stunned,45,0,{},()=>{
      game.jump();
      assert.equal(game.jumped,false);
    });
    assert.equal(game.hearts,2);
    assert.equal(game.jumped,false);
    game.jump();
    game.step(0);
    assert.equal(game.jumped,true);
  } finally { game.dispose(); }
});

test('mountain wind ebbs between gusts and pushes an airborne miner downwind', () => {
  assert.equal(mountainGust(1,18,0),0);
  assert.ok(mountainGust(4.65,18,0)>17);
  assert.ok(mountainGust(13.15,18,0)<-17);
  const {level}=mountainLevel(0);
  const exposed=new Game(undefined,level),calm=new Game(undefined,{...level,mountain:undefined});
  try {
    for(let i=0;i<Math.round(4.35/STEP);i++) { exposed.step(0);calm.step(0); }
    for(const game of [exposed,calm]) {
      game.player.setTranslation({x:12,y:49},true);
      game.player.setLinvel({x:0,y:0},true);
      for(let i=0;i<25;i++) game.step(0);
    }
    assert.ok(exposed.player.translation().x-calm.player.translation().x>.6);
    assert.ok(exposed.wind>0);
  } finally { exposed.dispose();calm.dispose(); }
});

test('a fall into Gale Ridge clouds continues out of the map before respawning', () => {
  const {level}=mountainLevel(1),game=new Game(undefined,level);
  try {
    const drop=game.mountainDropAt(28);
    assert.equal(drop.kind,'cloud');
    const spawn=game.player.translation();
    game.player.setTranslation({x:28,y:34},true);
    let lowest=34;
    advanceUntil(game,()=>game.respawns===1,180,0,{},()=>{
      const {y}=game.player.translation();
      lowest=Math.min(lowest,y);
      assert.equal(game.dead,false);
    });
    assert.ok(lowest<0);
    assert.deepEqual(game.player.translation(),spawn);
  } finally { game.dispose(); }
});

test('the rock at the bottom of a mountain gap causes a fatal landing', () => {
  const {level}=mountainLevel(1),game=new Game(undefined,level);
  try {
    const drop=game.mountainDropAt(51);
    assert.equal(drop.kind,'rock');
    game.player.setTranslation({x:51,y:37},true);
    advanceUntil(game,()=>game.dead,90);
    assert.equal(game.deathCause,'fall');
    assert.ok(game.player.translation().y>drop.bottom);
    assert.ok(game.player.translation().y<drop.bottom+2);
    advanceUntil(game,()=>game.respawns===1,60);
    assert.equal(game.respawnReason,'fall');
  } finally { game.dispose(); }
});

test('the wizard knocks the miner onto his back once, even from a standstill',()=>{
  for(const approach of ['stand','run','jump']){
    const chapter=storyChapter(0),game=new Game(undefined,chapter.level);
    const chase=new CottageChase();
    try{
      const health=game.hearts;
      let hits=0,impactX=0,landed=false,recovered=false;
      for(let i=0;i<530 && !reachedPortal(game,chapter);i++){
        const {x}=game.player.translation(),t=i*STEP;
        if(i===17 && approach==='jump')game.jump();
        if(chase.step(game,t)){
          hits++;
          impactX=x;
          assert.ok(game.player.linvel().x<0);
          assert.equal(game.combatGrace,0);
        }
        if(game.grounded && game.knockdown===1 && x<impactX-.6)landed=true;
        if(landed && !game.stunned && !game.knockdown)recovered=true;
        if(t<7.25){
          assert.ok(x<gustX(t)+.35);
          assert.ok(x<wizardX(t)-2);
        }
        game.step(approach==='stand' && t<2 ? 0 : 1);
      }
      assert.equal(hits,1,approach);
      assert.ok(landed && recovered && reachedPortal(game,chapter),approach);
      assert.equal(game.hearts,health);
    }finally{game.dispose();}
  }
});

test('the Burrow clay above a dug opening stays in place',()=>{
  const game=new Game(undefined,storyChapter(1).level);
  try{
    for(let i=0;i<230 && !game.cave.mined;i++){
      if(game.owned.has('pickaxe'))digAhead(game);
      game.step(1);
    }
    const mined=game.cave.mined;
    assert.ok(mined>0);
    for(let i=0;i<120;i++)game.step(0);
    assert.equal(game.cave.mined,mined);
    assert.equal(game.cave.solid[17+30*game.cave.width],Material.Clay);
  }finally{game.dispose();}
});

test('the Burrow can be cleared with the stolen pickaxe', () => {
  const chapter=storyChapter(1),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<400 && !reachedPortal(game,chapter);i++) {
      if(game.owned.has('pickaxe')) digAhead(game);
      game.step(1);
    }
    assert.equal(game.owned.has('shovel'),false);
    assert.ok(game.owned.has('pickaxe') && game.cave.mined>=2);
    assert.ok(game.crates.broken.length>0);
    assert.ok(reachedPortal(game,chapter));
  } finally { game.dispose(); }
});

test('the cottage has diggable layers, a foundation, and access to the left edge without a bedrock frame', () => {
  const {level}=storyChapter(0),{solid}=level.layout;
  assert.equal(solid.includes(Material.Bedrock),false);
  assert.equal(solid[COTTAGE_X+(SURFACE_Y-1)*WIDTH],Material.Foundation);
  for(let x=COTTAGE_X+2;x<=COTTAGE_X+6;x++) {
    assert.equal(solid[x+(SURFACE_Y-1)*WIDTH],Material.Foundation);
    assert.equal(solid[x+(SURFACE_Y-2)*WIDTH],Material.Foundation);
  }
  assert.equal(solid[COTTAGE_X+7+(SURFACE_Y-1)*WIDTH],Material.Sand);
  assert.equal(solid[12+(SURFACE_Y-1)*WIDTH],Material.Grass);
  assert.equal(solid[12+(SURFACE_Y-2)*WIDTH],Material.Dirt);
  assert.equal(solid[12+(SURFACE_Y-8)*WIDTH],Material.Stone);
  const game=new Game(undefined,level);
  try {
    assert.equal(game.owned.size,0);
    for(let i=0;i<195;i++) game.step(-1);
    assert.ok(game.player.translation().x>=COTTAGE_LEFT_X && game.player.translation().x<1);
    game.jump();
    for(let i=0;i<75;i++) game.step(-1);
    assert.ok(game.player.translation().x>=COTTAGE_LEFT_X);
    for(let i=0;i<290 && game.player.translation().x<COTTAGE_X+8;i++) game.step(1);
    const sand=game.digTarget(0,-1,'hands',true);
    assert.ok(sand && game.dig(sand.x,sand.y,'hands',{x:0,y:-1},true));
    assert.equal(game.cave.solid[sand.x+sand.y*WIDTH],Material.Sand);
  } finally { game.dispose(); }
});

test('completed mountain saves continue through the new environments and stay complete after the rescue',()=>{
  const previous={...newStorySave(),chapter:LAST_CHAPTER,gear:['jet','roll','pickaxe'],equippedTool:'pickaxe',
    elapsedMs:9000,mapTimes:{20:1200,21:2400,22:1500,23:890,24:5000,39:6000}};
  let save=readStorySave(JSON.stringify(previous));
  assert.equal(save.elapsedMs,0);
  assert.deepEqual(save.gear,previous.gear);
  assert.equal(save.equippedTool,'pickaxe');
  assert.deepEqual(save.mapTimes,previous.mapTimes);
  for(const name of ['swamp','forest','desert','island'].flatMap(name=>Array(name==='desert'?26:name==='swamp'?22:name==='forest'?22:20).fill(name))) {
    const map=storyChapter(save.chapter,save.gear);
    assert.equal(map.environment,name);
    assert.deepEqual(map.level.startingGear,save.gear);
    assert.equal(map.level.pickups.some(p=>save.gear.includes(p.kind)),false);
    save=completeStoryMap({...save,elapsedMs:1800});
  }
  assert.deepEqual(save.gear,[]);
  for(const reward of ['shovel','pickaxe','spin']) {
    const map=storyChapter(save.chapter,save.gear);
    assert.equal(map.environment,'castle');
    assert.deepEqual(map.level.startingGear,save.gear);
    assert.deepEqual(map.level.pickups.map(p=>p.kind),[reward]);
    save=completeStoryMap({...save,gear:[...save.gear,reward],elapsedMs:1800});
  }
  for(const id of castles) {
    assert.equal(save.chapter,id);
    save=completeStoryMap({...save,elapsedMs:1800});
  }
  assert.equal(storyChapterName(save.chapter),'The Hollow Keep');
  save=completeStoryMap({...save,elapsedMs:1800});
  assert.equal(save.chapter,LAST_CHAPTER);
  assert.deepEqual(readStorySave(JSON.stringify(save)),save);
});

test('Beach Island floods isolated holes from behind, settles at sea level and refills after drilling',()=>{
  const cave=new Cave(undefined,emberdeepLevel('island').level.layout);
  const x=16,listener={x:x+.5,y:LAGOON_Y};
  cave.flow();
  for(let y=LAGOON_Y;y>=LAGOON_Y-2;y--) {
    assert.ok(cave.dig(x,y,x+.5,y+1.5,'shovel'));
    cave.flow(listener);
    if(y===LAGOON_Y) assert.equal(cave.nearbyFlow.water,0);
    else assert.ok(cave.nearbyFlow.water>0);
  }
  const rising=cave.waterSurfaceAt(x+.5,LAGOON_Y-1.9);
  assert.ok(rising>LAGOON_Y-2 && rising<LAGOON_Y);
  for(let i=0;i<30;i++) cave.flow(listener);
  assert.equal(cave.waterSurfaceAt(x+.5,LAGOON_Y-1.9),LAGOON_Y);
  assert.equal(cave.nearbyFlow.water,0);
  const revision=cave.waterRevision;
  cave.flow();
  assert.equal(cave.waterRevision,revision);
  assert.ok(cave.drillAhead(x+.5,LAGOON_Y-1.5,0,-1));
  for(let i=0;i<30;i++) cave.flow(listener);
  assert.equal(cave.waterSurfaceAt(x+.5,LAGOON_Y-2.5),LAGOON_Y);
  for(let i=0;i<cave.water.length;i++)
    assert.equal(cave.water[i],!cave.solid[i] && i<LAGOON_Y*WIDTH ? 1 : 0);
});

test('a hole at the same depth in the desert stays dry',()=>{
  const cave=new Cave(undefined,emberdeepLevel('desert').level.layout);
  assert.ok(cave.dig(16,24,16.5,25.5,'shovel'));
  for(let i=0;i<20;i++) cave.flow();
  assert.equal(cave.water.some(Boolean),false);
});

for(const name of environments.filter(name=>name!=='castle' && name!=='forest')) test(`Emberdeep ${name} can be crossed with the starting gear`,()=>{
  const chapter=emberdeepLevel(name),save=emberdeepSave(name);
  assert.equal(chapter.environment,name);
  assert.deepEqual(chapter.level.startingGear,save.gear);
  assert.ok(storyPortalReady(save.chapter,save.introSeen,0));
  const game=new Game(undefined,chapter.level);
  try {
    const jumps={
      swamp:[19,36,50.4,55,76],
      desert:[20,27,36,45],island:[18.1,26,34,43,50,57]
    }[name];
    const controls=game.jungle ? {vertical:1} : {swim:true,stroke:true};
    advanceUntil(game,()=>reachedPortal(game,chapter),950,1,controls,()=>{
      if(game.jungle) {
        const {x}=game.player.translation();
        if(game.jungle.held && x>game.jungle.held.x+1.95) game.jump();
        if(game.grounded && game.jungle.plan.walls.some(wall=>x>wall.x-1.5 && x<wall.x))
          useDigger(game,right,'pickaxe');
      }
      if(game.grounded && game.player.translation().x>=jumps[0]) {
        game.jump();
        jumps.shift();
      }
    });
    assert.equal(game.respawns,0);
    if(name==='desert') assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('completed saves can play the forest additions without losing their ending times',()=>{
  const mapTimes=Object.fromEntries(STORY_ORDER.slice(0,-1).filter(id=>![30,31,32,40,41,42,43].includes(id)).map(id=>[id,1000]));
  let save=readStorySave(JSON.stringify({...newStorySave(),chapter:LAST_CHAPTER,mapTimes,gear:['jet','pickaxe']}));
  for(const name of ['The Hollow Oak','Wolfroot Den','Bandit Lookout','The Crown Relay','The Windbreak','The Root Vault','Skyhook Run']) {
    assert.equal(storyChapterName(save.chapter),name);
    assert.deepEqual(save.gear,['jet','pickaxe']);
    save=completeStoryMap({...save,elapsedMs:500});
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  assert.equal(storyResults(save).total,Object.keys(mapTimes).length*1000+3500);
  assert.equal(storyResults(save).complete,true);
  assert.equal(readStorySave(JSON.stringify(save)).chapter,LAST_CHAPTER);
});

test('ladders let the miner rest, descend from the rim and jump clear without reattaching',()=>{
  const chapter=chapterNamed('The Hollow Oak'),game=new Game(undefined,chapter.level);
  try {
    const [{x,bottom,top}]=chapter.level.ladders;
    game.player.setTranslation({x:x+1,y:top+.81},true);
    for(let i=0;i<35;i++) game.step(0,{vertical:-1});
    const middle=game.player.translation().y;
    assert.ok(game.climbing && middle<top && middle>bottom+1);
    for(let i=0;i<50;i++) game.step(0);
    assert.ok(Math.abs(game.player.translation().y-middle)<.01);
    game.jump();
    game.step(-1,{vertical:1});
    assert.ok(game.jumped && !game.climbing);
    for(let i=0;i<6;i++) game.step(-1,{vertical:1});
    assert.ok(!game.climbing && game.player.translation().y>middle+.4);
  } finally { game.dispose(); }
});

test('holding Up across Lantern Forest climbs consecutive ladders and crosses the first bridge',()=>{
  const game=new Game(undefined,chapterNamed('Lantern Forest').level);
  try {
    advanceUntil(game,()=>game.player.translation().x>=36,470,1,{vertical:1});
    assert.ok(game.player.translation().y>38);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('The Hollow Oak has a high route to the dig marker with a ladder back down',()=>{
  const chapter=chapterNamed('The Hollow Oak'),game=new Game(undefined,chapter.level);
  try {
    const [line]=game.ziplines;
    advanceUntil(game,()=>!!game.zipline,700,1,{vertical:1});
    assert.equal(game.zipline,line);
    advanceUntil(game,()=>game.grounded && !game.zipline,220);
    const descent=chapter.level.ladders.find(l=>l.x<line.right && l.x>line.right-4 && l.top<line.end);
    advanceUntil(game,()=>game.player.translation().x<descent.x+1,140,-1);
    advanceUntil(game,()=>game.climbing,20,0,{vertical:-1});
    advanceUntil(game,()=>game.grounded && !game.climbing,280,0,{vertical:-1});
    assert.ok(Math.abs(game.player.translation().y-descent.bottom-.81)<.6);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

for(const jump of [false,true]) test('zip line supports '+(jump ? 'jumping clear while holding Up' : 'dropping off with Down'),()=>{
  const game=new Game(undefined,chapterNamed('The Crown Relay').level);
  try {
    advanceUntil(game,()=>game.player.translation().x>19,140,1,{vertical:1});
    assert.ok(game.zipline);
    const speed=game.player.linvel().x;
    assert.ok(speed>8);
    if(jump) game.jump();
    for(let i=0;i<6;i++) {
      game.step(1,{vertical:jump ? 1 : -1});
      assert.ok(!game.zipline);
    }
    assert.equal(game.player.linvel().y>0,jump);
  } finally { game.dispose(); }
});

test('ball roll can take the low passage under the first bandit from the ladder',()=>{
  const chapter=chapterNamed('Bandit Lookout',['roll']),game=new Game(undefined,chapter.level);
  try {
    game.player.setTranslation({x:21.28,y:30.81},true);
    game.step(0,{vertical:1});
    assert.ok(game.climbing);
    game.requestStance('roll');
    advanceUntil(game,()=>game.player.translation().x>35,115,1);
    assert.ok(game.rolling && !game.climbing && game.player.translation().y<31);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

for(const [name,reward,route] of [
  ['Lantern Forest','spin',[[16],[32,'up'],[21],[38,'up'],[38],[44,'up'],[45.25],[50,'leap'],[53],[57.6,'leap'],[58],[50,'up'],[63],[54,'up'],[84,'zip'],[96.1]]],
  ['The Hollow Oak','shovel',[[43,'zip'],[41.2,'left'],[33,'descend'],[45],[26,'down'],[60],[29,'up'],[74],[55,'up'],[93,'zip'],[96.1]]],
  ['The Crown Relay','pickaxe',[[32,'zip'],[47],[48,'up'],[68,'launch'],[71,'cut'],[50,'up'],[75],[55,'up'],[94,'zip'],[96.8]]],
  ['The Windbreak','pickaxe',[[43,'zip'],[59.2,'cut'],[65,'log'],[55,'up'],[88,'zip'],[91],[43,'up'],[96.5]]],
  ['The Root Vault','pickaxe',[[36,'zip'],[41],[25,'down'],[66.4,'cut'],[49,'up'],[93,'zip'],[96.5]]]
]) for(const inherited of ['Lantern Forest','The Hollow Oak','The Windbreak','The Root Vault','The Crown Relay'].includes(name) ? [false,true] : [false]) test(name+' can be cleared from spawn '+(inherited?'with campaign gear':'without inherited gear'),()=>{
  const gear=inherited ? debugMaps().find(map=>map.name===name).gear : [];
  const chapter=chapterNamed(name,gear),game=new Game(undefined,chapter.level);
  try {
    assert.equal(game.needsKey,name!=='Lantern Forest');
    for(const [target,mode] of route) {
      let rode=false;
      if(mode==='leap'){
        advanceUntil(game,()=>game.grounded,80);
        game.jump();
        advanceUntil(game,()=>game.player.translation().x>=target,90,1);
        advanceUntil(game,()=>game.grounded,100);
        assert.ok(game.player.translation().y>44,'landed on the upper path');
        continue;
      }
      if(mode==='launch'){
        const line=game.ziplines.find(l=>l.jumpOff);
        advanceUntil(game,()=>game.zipline===line && game.player.translation().x>=line.signalX,180,1,{vertical:1});
        game.jump();
        advanceUntil(game,()=>game.grounded,120,1);
        assert.ok(game.player.translation().y>44,'landed by the key winch');
      }
      if(mode==='log') {
        advanceUntil(game,()=>game.grove.progress===1,90,inherited?1:0);
        game.step(inherited?1:0);
        for(let x=60;x<=65;x++){
          assert.equal(game.cave.solid[x+(45+Math.floor((x-60)/2))*WIDTH],Material.Air);
          if(x===60)continue; // Timber deck under the hinge.
          const top=45+(x-60.5)*3.25/5.6;
          const ground=game.footGround(x,top);
          assert.equal(ground?.material,Material.Wood,'x '+x);
          assert.ok(Math.abs(ground.y-top)<.01);
        }
      }
      if(mode==='jump') {for(let f=0;f<45;f++) game.step(0);game.jump();}
      if(mode==='up' && name==='The Root Vault' && target===49) {
        const ladder=game.grove.sluiceLadder;
        assert.equal(ladder.bottom,29);
        assert.equal(game.grove.progress,1);
        for(let i=0;i<30;i++)game.step(0,{vertical:1});
        assert.ok(!game.ladder && game.player.translation().y<26);
        advanceUntil(game,()=>game.grove.open,400,0,{},()=>{
          if(!game.digCooldown) useDigger(game,{x:1,y:0},'pickaxe');
        });
        assert.ok(game.player.translation().y>=29,'the floating log reaches the first rung');
        if(inherited){
          assert.ok(game.weighted);
          advanceUntil(game,()=>game.player.translation().x>69,100,1);
          advanceUntil(game,()=>game.grounded && game.player.translation().y<25,150);
          advanceUntil(game,()=>game.player.translation().x<=ladder.x+.1,100,-1);
          assert.equal(ladder.bottom,24,'recovery rungs reach the flooded floor');
        }
      }
      const up=mode==='up',down=mode==='down' || mode==='descend',axis=mode==='left' ? -1 : 1;
      const direction=down ? {x:0,y:-1} : {x:axis,y:0};
      advanceUntil(game,()=>{
        const {x,y}=game.player.translation();
        return down ? y<target : up ? y>target+.87 : x*axis>=target*axis;
      },650,up || down ? 0 : axis,{vertical:up || mode==='zip' ? 1 : down ? -1 : 0},()=>{
        if(game.zipline) { rode=true;return; }
        if(up || mode==='descend' || game.digCooldown || !game.owned.has('pickaxe')) return;
        if(!game.strikeMonster(direction,'pickaxe',true) && (mode==='cut' || down))
          useDigger(game,direction,'pickaxe');
      });
      if(mode==='zip') assert.ok(rode,'rode the cable to '+target);
    }
    assert.ok(game.owned.has(reward));
    if(game.keyDoor)assert.equal(game.keyDoor.unlocked,true);
    assert.equal(game.trailLocked,false);
    assert.ok(reachedPortal(game,chapter));
    assert.equal(game.respawns,0);
    assert.deepEqual(chapterNamed(name,['pickaxe',reward]).level.pickups,[]);
  } finally { game.dispose(); }
});

for(const name of ['Lantern Forest','The Hollow Oak','The Windbreak','The Root Vault','Skyhook Run']) {
  test(name+' can be boarded near the end, and dark lanterns never block the exit',()=>{
    const chapter=chapterNamed(name,['jet','spin','grapple','drill']),game=new Game(undefined,chapter.level);
    try {
      if(game.key) {
        game.player.setTranslation(game.key,true);
        game.step(0);
        assert.ok(game.hasKey);
      }
      assert.equal(game.needsKey,false);
      assert.equal(game.trailLocked,!!game.keyDoor);
      for(const line of game.ziplines) {
        const x=line.right-.25;
        game.player.setTranslation({x,y:cableY(line,x)-1.26},true);
        game.player.setLinvel({x:0,y:0},true);
        game.step(1,{vertical:1});
        assert.equal(game.zipline,line);
        advanceUntil(game,()=>!game.zipline,90,1);
        assert.equal(game.litCables,0);
      }
      game.player.setTranslation(chapter.portal,true);
      game.step(0,{jet:true});
      assert.ok(reachedPortal(game,chapter));
      if(name==='The Root Vault'){
        assert.ok(game.keyDoor.unlocked && !game.grove.open);
        assert.equal(game.trailLocked,false);
      }else assert.equal(game.trailLocked,!!game.keyDoor);
      assert.equal(game.litCables,0);
    } finally { game.dispose(); }
  });
}

for(const [name,index] of [['The Crown Relay',0],['The Root Vault',0],['Skyhook Run',1]]) {
  test(name+' catches a jumper midway along the cable',()=>{
    const game=new Game(undefined,chapterNamed(name).level);
    try {
      const line=game.ziplines[index],x=(line.left+line.right)/2;
      const hang=cableY(line,x)-1.26;
      game.player.setTranslation({x,y:hang-2.25},true);
      game.player.setLinvel({x:0,y:8},true);
      advanceUntil(game,()=>game.zipline===line,10,0,{vertical:1});
      assert.equal(game.litCables,0);
    } finally { game.dispose(); }
  });
}

test('the Hollow Oak exit opens with the key while its cable lanterns are still dark',()=>{
  const game=new Game(undefined,chapterNamed('The Hollow Oak').level);
  try {
    game.player.setTranslation({x:52,y:26},true);
    game.step(0);
    assert.ok(game.grove.open);
    assert.ok(game.trailLocked && !game.keyDoor.unlocked);
    game.player.setTranslation(game.key,true);
    game.step(0);
    assert.ok(game.hasKey);
    game.player.setTranslation({x:game.keyDoor.x-1.1,y:game.keyDoor.y+game.footOffset},true);
    game.step(0);
    assert.ok(game.keyDoor.unlocked && !game.trailLocked);
    for(const line of [...game.ziplines].reverse()) {
      const x=line.signalX-3;
      game.player.setTranslation({x,y:cableY(line,x)-1.26},true);
      game.player.setLinvel({x:0,y:0},true);
      game.step(0,{vertical:1});
      assert.equal(game.zipline,line);
      assert.ok(!game.litSignals.has(line));
      advanceUntil(game,()=>game.litSignals.has(line),120,1);
      assert.equal(game.trailLocked,false);
      game.step(0,{vertical:-1});
    }
    assert.equal(game.litCables,2);
    assert.equal(game.trailLocked,false);
  } finally { game.dispose(); }
});

for(const gear of [[],['spin','jet','grapple']]) test('Skyhook Run requires two airborne transfers '+(gear.length ? 'with spin' : 'without gear'),()=>{
  const chapter=chapterNamed('Skyhook Run',gear);
  for(const delay of [0,8,16]) {
    const game=new Game(undefined,chapter.level);
    try {
      let jumped=0,wait=0;
      const ridden=new Set();
      advanceUntil(game,()=>reachedPortal(game,chapter),670,1,{vertical:1},()=>{
        if(game.zipline) ridden.add(game.zipline);
        if(game.zipline?.transfer && game.player.translation().x>=game.zipline.signalX && wait++>=delay) {
          game.jump();
          jumped++;
          wait=0;
        }
      });
      assert.equal(jumped,2);
      assert.equal(ridden.size,3);
      assert.equal(game.trailLocked,false);
      assert.equal(game.respawns,0);
    } finally { game.dispose(); }
  }
});

test('the rider stays beneath the pulley through the Root Vault drop and lands safely',()=>{
  const game=new Game(undefined,chapterNamed('The Root Vault').level);
  try {
    const [line]=game.ziplines;
    advanceUntil(game,()=>game.player.translation().x>=line.left+3,180,1,{vertical:1});
    advanceUntil(game,()=>game.player.translation().x>=line.right,180,1,{vertical:1},()=>{
      const {x,y}=game.player.translation();
      assert.equal(game.zipline,line);
      assert.ok(Math.abs(cableY(line,x)-y-1.26)<.04);
    });
    advanceUntil(game,()=>game.grounded,60);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('missing a Skyhook transfer drops you back at the start with a fresh chain',()=>{
  const game=new Game(undefined,chapterNamed('Skyhook Run').level);
  try {
    advanceUntil(game,()=>game.litCables===1,220,1,{vertical:1});
    advanceUntil(game,()=>game.respawns===1,250,1,{vertical:1});
    assert.ok(!game.trailLocked && !game.zipline);
    assert.equal(game.litCables,0);
  } finally { game.dispose(); }
});

test('the wizard aims before firing and cannot be bypassed by flying to the gate',()=>{
  const chapter=storyChapter(CASTLE_CHAPTER,['jet']),game=new Game(undefined,chapter.level);
  try {
    const duel=game.duel;
    assert.equal(game.activeBoss,null);
    assert.ok(game.pickups.some(p=>p.kind==='pickaxe'));
    game.player.setTranslation({x:91,y:KEEP.floor+.81},true);
    advanceUntil(game,()=>duel.charge>.5,40);
    assert.equal(game.activeBoss,duel.boss);
    assert.equal(duel.bolts.length,0);
    const charge=duel.charge;
    assert.ok(duel.boss.hit(-1,'grapple'));
    assert.equal(duel.charge,charge,'a hook cannot cancel the windup');
    advanceUntil(game,()=>duel.fired,35);
    assert.equal(duel.bolts.length,1);
    advanceUntil(game,()=>game.hearts===2,70);
    assert.equal(game.lastDamage,'magic');
    assert.equal(storyPortalReady(CASTLE_CHAPTER,true,0,duel.familySafe),false);
    duel.boss.hearts=3;
    game.player.setTranslation({x:KEEP.east,y:KEEP.floor+.81},true);
    advanceUntil(game,()=>duel.bolts.length===3,150);
    game.player.setTranslation({x:KEEP.east,y:-3},true);
    game.step(0);
    assert.equal(game.respawns,1);
    assert.equal(duel.boss.hearts,duel.boss.rules.hearts);
    assert.equal(duel.bolts.length,0);
    assert.equal(game.activeBoss,null);
    assert.equal(duel.boss.x,KEEP.east);
    assert.ok(duel.boss.canAttack);
    duel.boss.hearts=4;
    game.player.setTranslation({x:KEEP.east,y:KEEP.floor+.81},true);
    game.step(0);
    assert.equal(duel.blink,1,'the first teleport is available again');
  } finally { game.dispose(); }
});

for(const inherited of [false,true])test('clear the Keep, rescue the family and follow them home with '+(inherited?'inherited gear':'empty inventory'),()=>{
  const gear=inherited ? debugMaps().find(map=>map.id===CASTLE_CHAPTER).gear : [];
  const chapter=storyChapter(CASTLE_CHAPTER,gear),game=new Game(undefined,chapter.level);
  try {
    const {duel}=game,{boss}=duel,jumps=[14.2,25.9,35,47.75];
    let blinks=0,swings=0;
    for(let i=0;i<1450 && boss.hearts;i++) {
      const {x}=game.player.translation(),dx=boss.x-x;
      if(game.grounded && x>=jumps[0]) { game.jump();jumps.shift(); }
      for(const enemy of game.monsters) {
        const distance=enemy.x-x;
        if(Math.abs(distance)>=1.6 || enemy.guarding || !enemy.ready) continue;
        const hit=game.strikeMonster({x:Math.sign(distance),y:0},'pickaxe',true);
        if(hit?.monster===boss) swings++;
        if(hit) break;
      }
      game.step(Math.abs(dx)<1.15 ? 0 : Math.sign(dx),{vertical:x>59.4 && x<68 ? -1 : 0});
      if(duel.blink===1) blinks++;
    }
    assert.equal(boss.hearts,0);
    assert.ok(game.castle.doors.every(door=>door.taken && door.lift===1));
    assert.equal(blinks,2);
    assert.equal(swings,6);
    assert.equal(duel.bolts.length,0);
    assert.equal(storyPortalReady(CASTLE_CHAPTER,true,0,duel.familySafe),false);
    const p=()=>game.player.translation();
    assert.ok(game.keyHidden && game.bossEnding);
    assert.equal(game.camp.id,'keep');
    const [wizard,court,prison]=game.castle.wards;
    assert.ok(wizard.closed && prison.closed && !court.closed);
    finishBoss(game);
    assert.ok(!wizard.closed);
    game.step(0);
    advanceUntil(game,()=>game.hasKey,120,Math.sign(game.key.x-p().x));
    advanceUntil(game,()=>p().x>=90.25,200,1);
    advanceUntil(game,()=>p().y>41.7,300,0,{vertical:1});
    advanceUntil(game,()=>duel.throne==='guards',240,-1);
    assert.equal(game.camp.id,'throne');
    assert.equal(game.king.hearts,0);
    assert.ok(court.closed && prison.closed);
    assert.equal(game.king.slam.left,prison.x);
    assert.equal(game.king.slam.right,court.x);
    const guards=game.monsters.filter(m=>m.blackKnight);
    assert.equal(guards.length,2);
    let charged=false;
    for(let i=0;i<2000 && duel.throne!=='won';i++){
      if(game.bossEnding){
        assert.equal(game.bossEnding.id,'king');
        assert.equal(game.bossEnding.destination.x,KEEP.cage);
        assert.ok(prison.closed && court.closed && !duel.rescue);
        finishBoss(game);game.step(0);continue;
      }
      if(guards.some(m=>m.charging))charged=true;
      const target=game.monsters.filter(m=>m.kind==='knight' && m.hearts)
        .sort((a,b)=>Math.abs(a.x-p().x)-Math.abs(b.x-p().x))[0];
      assert.ok(target,JSON.stringify([duel.throne,game.hearts,p(),game.respawns,game.respawnReason]));
      const dx=target.x-p().x;
      const wave=game.king.slam,gap=Math.abs(p().x-wave.origin)-wave.radius;
      if(game.grounded && wave.radius>0 && gap>0 && gap<2.6)game.jump();
      if(game.grounded && Math.abs(dx)<12 && !game.grapple.deployed && i%18===0)game.useGrapple({x:Math.sign(dx),y:0});
      game.step(Math.abs(dx)>9 ? Math.sign(dx) : 0);
    }
    assert.equal(duel.throne,'won');
    assert.ok(charged);
    assert.ok(!prison.closed && !court.closed);
    advanceUntil(game,()=>p().x<=KEEP.cage,750,-1);
    advanceUntil(game,()=>duel.familySafe,120);
    assert.ok(storyPortalReady(CASTLE_CHAPTER,true,0,duel.familySafe));
    advanceUntil(game,()=>reachedPortal(game,chapter),120,-1);
    assert.equal(game.respawns,0);
    assert.equal(nextStoryChapter(CASTLE_CHAPTER),LAST_CHAPTER);
  } finally { game.dispose(); }
});

test('Emberdeep starts the raid with a fresh save and an open path to the portal', () => {
  const save=emberdeepSave('start');
  assert.deepEqual(save,newStorySave());
  const chapter=emberdeepLevel('start'),game=new Game(undefined,chapter.level);
  try {
    assert.equal(game.owned.size,0);
    advanceUntil(game,()=>reachedPortal(game,chapter),300,1);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('Emberdeep snow starts without cave gear and can be crossed with the shovel', () => {
  const save=emberdeepSave('snow');
  assert.equal(save.chapter,MOUNTAIN_CHAPTERS[2]);
  assert.deepEqual(save.gear,[]);
  const chapter=emberdeepLevel('snow'),game=new Game(undefined,chapter.level);
  try {
    const jumps=[65.7,83.62,88.45];
    advanceUntil(game,()=>reachedPortal(game,chapter),1600,1,{swim:true,stroke:true},()=>{
      if(game.grounded && game.player.translation().x>=jumps[0]) {
        game.jump();
        jumps.shift();
      }
    });
    assert.ok(game.owned.has('shovel'));
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('Emberdeep lets the miner open the dam underfoot and cross to the portal', () => {
  const chapter=emberdeepLevel(),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<120;i++) game.step(0);
    assert.equal(game.cave.cooled,0);
    assert.ok(game.owned.has('pickaxe'));
    advanceUntil(game,()=>game.cave.cooled>0,100,0,{},()=>useDigger(game,{x:0,y:-1},'pickaxe'));
    advanceUntil(game,()=>reachedPortal(game,chapter),300,1,{swim:true},()=>{
      const {x}=game.player.translation();
      if(game.grounded && x>23 && x<28) game.jump();
    });
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('opening the Sluice reaches the portal before the shovel is introduced', () => {
  const chapter=storyChapter(2,['pickaxe']),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<145;i++) game.step(1);
    assert.equal(game.cave.cooled,0);
    for(let i=0;i<400 && !reachedPortal(game,chapter);i++) {
      digAhead(game);
      game.step(1,{swim:game.player.translation().x>19});
    }
    assert.ok(storyPortalReady(2,true,game.cave.cooled));
    assert.ok(!game.owned.has('shovel'));
    assert.ok(reachedPortal(game,chapter));
  } finally { game.dispose(); }
});

test('the Buried Steps can be cleared by opening the sand and dirt shafts with the shovel', () => {
  const chapter=storyChapter(BURIED_STEPS_CHAPTER,['pickaxe']),game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  const digDownTo=y=>{
    for(let i=0;i<140 && position().y>=y;i++) {
      const target=game.digTarget(0,-1,'shovel',true);
      if(target) game.dig(target.x,target.y,'shovel',{x:0,y:-1},true);
      game.step(0,{vertical:-1});
    }
    assert.ok(position().y<y);
  };
  try {
    assert.equal(game.cave.solid[12+26*WIDTH],Material.Air);
    for(let i=0;i<24;i++) game.step(0);
    for(let x=10;x<=15;x++) {
      for(let y=x===15 ? 29 : 26;y<32;y++)
        assert.equal(game.cave.solid[x+y*WIDTH],Material.Sand,`gap in the settled shaft at ${x},${y}`);
    }
    assert.ok(!game.owned.has('shovel'));
    advanceUntil(game,()=>game.owned.has('shovel'),45,1);
    assert.ok(position().x<10 && game.cave.mined===0);
    advanceUntil(game,()=>position().x>=12.5,65,1);
    digDownTo(26.9);
    advanceUntil(game,()=>position().x>=24,300,1,{},()=>{
      useDigger(game,right,'shovel');
      useDigger(game,{x:1,y:1},'shovel');
      if(position().x<15) useDigger(game,{x:0,y:-1},'shovel');
    });
    digDownTo(20.9);
    for(let i=0;i<100 && position().x>19.5;i++) game.step(-1);
    assert.ok(position().x<=19.5);
    digDownTo(14.9);
    for(let i=0;i<300 && !reachedPortal(game,chapter);i++) game.step(1);
    assert.ok(game.cave.mined>=6);
    assert.equal(game.respawns,0);
    assert.ok(reachedPortal(game,chapter));
  } finally { game.dispose(); }
});

test('firing straight up at the Troll Den arrows reaches the portal above the ledge', () => {
  const chapter=storyChapter(3,['pickaxe','shovel']),game=new Game(undefined,chapter.level);
  try {
    const lesson=chapter.movementLesson;
    assert.equal(lesson.ability,'grapple');
    advanceUntil(game,()=>game.player.translation().x>=lesson.cue.x,180,1);
    assert.ok(game.owned.has('grapple'));
    assert.ok(game.player.translation().y<chapter.portal.y-4);
    game.useGrapple({x:0,y:1});
    for(let i=0;i<135;i++) game.step(0,{grappleReel:1});
    assert.ok(game.grapple.attached && game.player.translation().y>chapter.portal.y);
    game.jump();
    for(let i=0;i<240 && !reachedPortal(game,chapter);i++) game.step(1);
    assert.ok(reachedPortal(game,chapter));
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Hanging Gallery can be crossed by reeling diagonally and jumping from the rope', () => {
  const index=nextStoryChapter(3);
  assert.deepEqual(storyChapter(index).level.pickups.map(pickup=>pickup.kind),['grapple']);
  const chapter=storyChapter(index,['pickaxe','shovel','grapple']),game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  try {
    advanceUntil(game,()=>position().x>=20.2,110,1);
    game.useGrapple({x:1,y:1});
    advanceUntil(game,()=>position().x>=30.25 && position().y>=33.5,160,1,{grappleReel:1});
    assert.ok(game.grapple.attached);
    game.jump();
    advanceUntil(game,()=>reachedPortal(game,chapter),300,1);
    assert.equal(game.grapple.deployed,false);
    assert.equal(game.respawns,0);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('the Flooded Mine can be drilled underwater and surfaced without overheating', () => {
  const chapter=storyChapter(nextStoryChapter(nextStoryChapter(3)),['pickaxe','shovel','grapple']);
  const game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  try {
    advanceUntil(game,()=>position().x>=21.3,180,1);
    assert.ok(game.inWater && game.owned.has('drill'));
    advanceUntil(game,()=>position().x>=24.8,140,1,{vertical:-1,drill:true,drillAim:{x:1,y:-1}});
    advanceUntil(game,()=>position().x>=31,140,1,{drill:true,drillAim:right});
    assert.ok(game.inWater && game.cave.mined>=4);
    assert.equal(game.drillHeat,0);
    assert.ok(game.oxygen>8);
    advanceUntil(game,()=>reachedPortal(game,chapter),310,1,{swim:true});
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Cinder Shaft escape starts when the pack enters view even with the portal offscreen', () => {
  const {portal,portalEscape}=chapterNamed('The Cinder Shaft');
  assert.equal(portalEscape.kind,'pack');
  // Climbing toward the ledge, first below it and then just able to see the trolls' feet.
  assert.equal(portalPackInView(portal,29,36.9,9,7),false);
  assert.equal(portalPackInView(portal,29,37.3,9,7),true);
  // A narrow viewport reaches the wizard well before it reaches the portal.
  assert.equal(portalPackInView(portal,29,46,4,7),false);
  assert.equal(portalPackInView(portal,30,46,4,7),true);
});

test('the Cinder Shaft can be flown in two climbs with a refuel stop', () => {
  const chapter=chapterNamed('The Cinder Shaft',['pickaxe','shovel','grapple','drill']);
  const game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  try {
    advanceUntil(game,()=>position().x>=chapter.level.spawn.x+4,80,1);
    assert.ok(!game.owned.has('jet'),'give the player room to spot the jet pack on the approach');
    advanceUntil(game,()=>position().x>=23.5,120,1);
    assert.ok(game.owned.has('jet'));
    advanceUntil(game,()=>position().y>=25.9,190,0,{jet:true});
    advanceUntil(game,()=>position().x>=28,75,1);
    advanceUntil(game,()=>game.grounded,60);
    assert.ok(position().y>25 && game.fuel<FUEL_SECONDS*.6);
    advanceUntil(game,()=>game.fuel===FUEL_SECONDS,120);
    advanceUntil(game,()=>position().y>=45.7,175,0,{jet:true});
    advanceUntil(game,()=>reachedPortal(game,chapter),220,1);
    assert.equal(game.respawns,0);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('the Long Seam can be cleared by mining and fighting the spider with the starting pickaxe', () => {
  const chapter=storyChapter(nextStoryChapter(BURIED_STEPS_CHAPTER),['pickaxe','shovel']);
  const game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<200;i++) game.step(1);
    assert.ok(game.player.translation().x-chapter.level.spawn.x<7.5);
    for(let i=0;i<800 && !reachedPortal(game,chapter);i++) {
      const {x,y}=game.player.translation();
      if(!game.strikeMonster(right,'pickaxe',true)) digAhead(game);
      const distance=x-chapter.level.spawn.x;
      if(game.grounded && distance>=24.5 && distance<32.5 && y<30.7) game.jump();
      game.step(1);
    }
    assert.ok(game.cave.mined>=8);
    assert.equal(game.monsters.find(m=>m.kind==='spider' && !m.roost).hearts,0);
    assert.equal(game.respawns,0);
    assert.ok(reachedPortal(game,chapter));
  } finally { game.dispose(); }
});

test('the Long Seam pocket adds one permanent heart and allows a diagonal escape to the portal',t=>{
  const id=nextStoryChapter(BURIED_STEPS_CHAPTER);
  const chapter=storyChapter(id,['pickaxe','shovel']);
  const game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const dig=direction=>()=>{
    if(!game.strikeMonster(direction,'pickaxe',true))useDigger(game,direction,'pickaxe');
  };
  advanceUntil(game,()=>game.player.translation().x>=45.3,430,1,{},dig(right));
  for(let i=0;i<24;i++)game.step(0);
  assert.equal(game.maxHearts,3);
  assert.ok(game.seamHeart);
  let claims=0;
  game.rewards.onHeal=(_point,slot,permanent)=>{
    if(permanent){assert.equal(slot,3);claims++;}
  };
  advanceUntil(game,()=>game.hasSeamHeart,380,0,{},dig({x:0,y:-1}));
  assert.equal(game.maxHearts,4);
  assert.equal(game.seamHeart,undefined);
  const save=readStorySave(JSON.stringify({...newStorySave(),chapter:id,seamHeart:game.hasSeamHeart}));
  const retry=new Game(undefined,storyChapter(id,save.gear).level);
  t.after(()=>retry.dispose());
  retry.restoreStoryHearts(save.bossHearts,save.seamHeart);
  assert.equal(retry.seamHeart,undefined);
  assert.equal(retry.maxHearts,4);
  const mineUp=dig({x:1,y:1});
  advanceUntil(game,()=>game.player.translation().y>29.7,560,1,{},()=>{
    mineUp();
    if(game.grounded)game.jump();
  });
  advanceUntil(game,()=>reachedPortal(game,chapter),490,1,{},dig(right));
  assert.equal(game.respawns,0);
  assert.equal(claims,1);
  assert.equal(completeStoryMap(save).seamHeart,true);
});

test('the Drowned Grotto can be dived and surfaced with air to spare', () => {
  const chapter=chapterNamed('The Drowned Grotto');
  const game=new Game(undefined,chapter.level);
  let remainingAir=game.oxygen;
  try {
    for(let i=0;i<540 && !reachedPortal(game,chapter);i++) {
      const {x,y}=game.player.translation();
      const distance=x-chapter.level.spawn.x;
      const across=distance>=12.2;
      const descending=distance>7.3 && y>25.4 && !across;
      game.step(descending ? 0 : 1,{swim:across});
      remainingAir=Math.min(remainingAir,game.oxygen);
    }
    assert.ok(remainingAir>6 && remainingAir<12);
    assert.equal(game.cave.mined,0);
    assert.equal(game.respawns,0);
    assert.ok(reachedPortal(game,chapter));
  } finally { game.dispose(); }
});

test('the Ember Crossing can be cleared with three regular jumps and lava stays lethal', () => {
  const chapter=chapterNamed('The Ember Crossing');
  const game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<420 && !game.respawns;i++) game.step(1);
    assert.equal(game.respawns,1);
  } finally { game.dispose(); }

  const retry=new Game(undefined,chapter.level);
  let jumps=0;
  try {
    for(let i=0;i<300 && !reachedPortal(retry,chapter);i++) {
      const {x}=retry.player.translation();
      const takeoff=[3.4,7.95,12.95][jumps];
      if(retry.grounded && x-chapter.level.spawn.x>=takeoff) {
        retry.jump();
        jumps++;
      }
      retry.step(1);
    }
    assert.equal(jumps,3);
    assert.equal(retry.respawns,0);
    assert.ok(reachedPortal(retry,chapter));
  } finally { retry.dispose(); }
});

test('the Old Quarry allows a climb back from the locked door after jumping over the lower brace', () => {
  const chapter=chapterNamed('The Old Quarry',['pickaxe','shovel']);
  const game=new Game(undefined,chapter.level);
  try {
    const pos=()=>game.player.translation();
    advanceUntil(game,()=>pos().x>=13.8,50,1);
    advanceUntil(game,()=>pos().y<=33,100,0,{vertical:-1});
    advanceUntil(game,()=>pos().x>=17.8,70,1);
    game.jump();
    advanceUntil(game,()=>pos().x>=25,140,1);
    advanceUntil(game,()=>game.keyRequiredAt===game.keyDoor,100,-1);
    for(let i=0;i<30;i++)game.step(-1);
    assert.ok(pos().x>game.keyDoor.x);
    assert.ok(!reachedPortal(game,chapter));
    assert.equal(game.keyDoor.lift,0);
    assert.deepEqual(game.trial.lights,[false,false]);
    assert.match(game.trial.hint(game.hasKey,pos().y),/ladder beside the door/);

    advanceUntil(game,()=>pos().x>=21.55,80,1);
    advanceUntil(game,()=>pos().y>=32.87,160,0,{vertical:1});
    advanceUntil(game,()=>pos().x<=16.7,140,-1,{},()=>useDigger(game,{x:-1,y:0},'pickaxe'));
    assert.deepEqual(game.trial.lights,[false,true]);
    advanceUntil(game,()=>game.trial.bridgeCaught,40);
    assert.equal(game.trial.bridgeY,36);
    assert.match(game.trial.hint(false,pos().y),/Climb up/);
    assert.ok(game.trial.keyBlocked);
    advanceUntil(game,()=>pos().y>=42.87,180,0,{vertical:1});
    advanceUntil(game,()=>game.trial.lights[0],100,1,{},()=>digAhead(game));
    advanceUntil(game,()=>game.trial.open,100);
    assert.ok(game.needsKey && !game.keyDoor.unlocked);
    advanceUntil(game,()=>pos().x<=16.8,60,-1);
    advanceUntil(game,()=>pos().y<=33,220,0,{vertical:-1});
    advanceUntil(game,()=>pos().x>=37.8,280,1);
    game.jump();
    advanceUntil(game,()=>pos().x>=43,140,1);
    assert.ok(game.hasKey);
    assert.equal(game.keyDoor.unlocked,false);
    assert.equal(game.keysCarried,1);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Old Quarry key opens a real door on the return walk from the bridge', () => {
  const chapter=chapterNamed('The Old Quarry',['pickaxe','shovel']);
  const game=new Game(undefined,chapter.level);
  try {
    assert.ok(chapter.portal.x>chapter.level.spawn.x && chapter.portal.y<chapter.level.spawn.y);
    const pos=()=>game.player.translation();
    advanceUntil(game,()=>pos().x>=12.55,40,1);
    game.jump();
    advanceUntil(game,()=>pos().x>=18.5,100,1);
    advanceUntil(game,()=>game.trial.lights[0],100,1,{},()=>digAhead(game));
    assert.ok(game.trial.keyBlocked && !game.trial.released);
    advanceUntil(game,()=>game.trial.bridgeY<37,20);
    assert.ok(game.trial.bridgeY>36);
    advanceUntil(game,()=>game.trial.bridgeCaught,20);
    assert.match(game.trial.hint(false,pos().y),/Climb down/);
    for(let x=21;x<32;x++){
      assert.equal(game.cave.solid[x+40*WIDTH],Material.Air);
      assert.equal(game.cave.solid[x+36*WIDTH],Material.Bedrock);
      assert.equal(game.cave.solid[x+31*WIDTH],Material.Air);
    }
    assert.equal(game.trial.bridgeY,36);
    assert.equal(game.trial.keyBlocked,true);
    advanceUntil(game,()=>pos().x<=16.8,60,-1);
    advanceUntil(game,()=>pos().y<=33,220,0,{vertical:-1});
    advanceUntil(game,()=>pos().x>=18.5,80,1);
    // Keep running as the last brace gives way. The bridge must land
    // before we can fall into its socket, even with no pause in input.
    advanceUntil(game,()=>game.trial.open,150,1,{},()=>digAhead(game));
    assert.equal(game.trial.bridgeY,28);
    assert.ok(pos().y>=32);
    assert.ok(game.needsKey && !game.trial.keyBlocked && !game.keyDoor.unlocked);
    for(let x=21;x<32;x++)assert.equal(game.cave.solid[x+31*WIDTH],Material.Bedrock);
    advanceUntil(game,()=>pos().x>=38,260,1);
    assert.ok(pos().y>=31);
    assert.ok(!game.hasKey && !game.keyDoor.unlocked);
    advanceUntil(game,()=>game.hasKey,70,1);
    assert.ok(pos().x<43 && pos().y>=29 && pos().y<31);
    assert.equal(game.keysCarried,1);
    assert.equal(game.keyDoor.unlocked,false);
    assert.equal(game.useKey(),undefined);
    advanceUntil(game,()=>pos().x>=44,150,1);
    advanceUntil(game,()=>game.grounded && pos().y<25,100);
    advanceUntil(game,()=>reachedPortal(game,chapter),300,-1,{},()=>{
      game.strikeMonster({x:-1,y:0},'pickaxe',true);
    });
    assert.equal(game.monster.hearts,0);
    assert.ok(reachedPortal(game,chapter));
    assert.equal(game.keyDoor.lift,1);
    assert.equal(game.keysCarried,0);
    assert.equal(game.trailLocked,false);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
    game.respawn('fall');
    assert.ok(game.trial.open && game.needsKey && game.trailLocked);
    assert.equal(game.keyDoor.lift,0);
    assert.ok(game.monster.hearts>0);
    game.player.setTranslation(game.key,true);
    game.step(0);
    assert.equal(game.keysCarried,1);
  } finally { game.dispose(); }
});

test('digging below Sandfall leads to a separate gate without changing the normal route',()=>{
  const chapter=storyChapter(SANDFALL_CAVERN_CHAPTER,['pickaxe','shovel']);
  const game=new Game(undefined,chapter.level);
  const pos=()=>game.player.translation();
  try {
    advanceUntil(game,()=>pos().x<21.5,110,-1,{facing:-1,swim:true},()=>{if(game.grounded)game.jump();});
    for(let i=0;i<20;i++)game.step(0);
    advanceUntil(game,()=>pos().y<17,1100,0,{},()=>useDigger(game,{x:0,y:-1},'pickaxe'));
    advanceUntil(game,()=>atSecretPortal(chapter,pos()),335,1);
    assert.equal(game.respawns,0);
    assert.equal(reachedPortal(game,chapter),false);
    assert.equal(atSecretPortal(chapter,chapter.portal),false);
    assert.equal(completeStoryMap({...newStorySave(),chapter:SANDFALL_CAVERN_CHAPTER}).chapter,3);
  } finally { game.dispose(); }
});

test('the Frostwell can be resumed, flooded and crossed with early gear to reach the cave finale',()=>{
  const start={...newStorySave(),chapter:SANDFALL_CAVERN_CHAPTER,introSeen:true,gear:['pickaxe','shovel'],elapsedMs:24000};
  const reload=save=>readStorySave(JSON.stringify(save));
  const bonus=reload(completeStoryMap(start,true));
  assert.equal(storyChapterName(bonus.chapter),'The Frostwell');
  assert.equal(bonus.elapsedMs,0);
  assert.deepEqual(bonus.mapTimes,{[SANDFALL_CAVERN_CHAPTER]:start.elapsedMs});
  const chapter=storyChapter(bonus.chapter,bonus.gear);
  const game=new Game(undefined,chapter.level);
  const pos=()=>game.player.translation();
  const swim=()=>{if(game.grounded)game.jump();};
  try {
    assert.equal(chapter.secretPortal,undefined);
    assert.equal(game.trailLocked,true);
    advanceUntil(game,()=>pos().x>29.3,190,1);
    for(let i=0;i<45;i++){useDigger(game,{x:0,y:1},'pickaxe');game.step(0);}
    assert.equal(game.cave.mined,1);
    for(let i=0;i<410;i++)game.step(0);
    advanceUntil(game,()=>pos().x<22,170,-1);
    advanceUntil(game,()=>pos().x<14.5,290,-1,{swim:true},swim);
    advanceUntil(game,()=>game.hasKey,80);
    advanceUntil(game,()=>pos().x>38,520,1);
    advanceUntil(game,()=>reachedPortal(game,chapter),280,1,{swim:true},swim);
    assert.equal(game.trailLocked,false);
    assert.equal(game.respawns,0);
  } finally {game.dispose();}
  const arrival=reload(completeStoryMap({...bonus,elapsedMs:18000}));
  assert.equal(storyChapterName(arrival.chapter),'The Wizard’s Lock');
  assert.equal(worldTransition(bonus.chapter,arrival.chapter),undefined);
  assert.equal(chapterAction(arrival,3),'Play');
  assert.equal(chapterAction(arrival,FIRST_MOUNTAIN_CHAPTER),'Unreached');
  assert.equal(completeStoryMap(arrival).chapter,FIRST_MOUNTAIN_CHAPTER);
  assert.equal(storyResults(arrival).total,42000);
  let end=arrival;
  while(end.chapter!==LAST_CHAPTER)end=completeStoryMap(end);
  assert.equal(reload(end).chapter,LAST_CHAPTER);
});

test('Sandfall Cavern can be cleared by shoveling through submerged sand and swimming out', () => {
  const chapter=chapterNamed('Sandfall Cavern',['pickaxe','shovel']);
  const {layout}=chapter.level;
  const game=new Game(undefined,chapter.level);
  try {
    assert.ok(layout.solid.includes(Material.Sand) && layout.water.some(amount=>amount>0));
    const position=()=>game.player.translation();
    advanceUntil(game,()=>position().x>=30.6,100,1);
    for(let i=0;i<320 && position().y>25.55;i++) {
      const {x}=position();
      game.step(x<30.4 ? 1 : x>31.3 ? -1 : 0,{vertical:-1});
    }
    assert.ok(position().y<=25.55 && game.inWater);
    assert.equal(game.cave.solid[34+29*WIDTH],Material.Stone);
    assert.equal(game.cave.solid[34+30*WIDTH],Material.Sand,'the ledge holds up the sand above the tunnel');

    for(let i=0;i<30;i++) game.step(1);
    assert.ok(position().x<32 && !reachedPortal(game,chapter),'the sand blocks the dive route');
    const underwaterColumns=new Set();
    game.cave.onTileBroken=(x,_y,material)=>{
      assert.equal(material,Material.Sand);
      if(game.inWater) underwaterColumns.add(x);
    };
    const cave=game.cave;
    let revision=-1;
    advanceUntil(game,()=>position().x>=38.95,220,1,{},()=>{
      if(revision!==cave.waterRevision){
        revision=cave.waterRevision;
        assert.ok(cave.isWaterAt(31.5,28.5),'the dive shaft stays submerged while digging');
        const ribbons=fluidRibbons(cave.water,cave.solid,cave.width,cave.height,0);
        assert.ok(!ribbons.some(r=>r.drop),'no waterfall flicker during a submerged cut');
      }
      useDigger(game,right,'shovel');
      if(!game.digCooldown) useDigger(game,{x:1,y:1},'shovel');
    });
    assert.ok(underwaterColumns.size>=5,'several columns must be dug from the water');
    advanceUntil(game,()=>reachedPortal(game,chapter),300,1,{swim:true});
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Split Basin drains shallow water from the open shaft', () => {
  const {level}=chapterNamed('The Split Basin');
  const cave=new Cave(undefined,level.layout);
  for(let i=0;i<30*112;i++) cave.flow();

  for(let x=34;x<=39;x++) {
    assert.ok(cave.water[x+35*WIDTH]<VISIBLE_FLUID,`water should drain at column ${x}`);
  }
  assert.ok(cave.cooled>0);
});

test('the Split Basin fills up to the submerged bank and rock tip', () => {
  const {level}=chapterNamed('The Split Basin');
  const cave=new Cave(undefined,level.layout);
  const time=40;
  for(let i=0;i<30*time;i++) cave.flow();
  const isLava=(x,y)=>touchesLava(cave.lava,cave.solid,WIDTH,HEIGHT,time,{x,y});

  assert.ok(isLava(24.08,22.22),'lava fills against the submerged bank');
  assert.ok(isLava(29.83,21.5),'lava meets the protruding rock');
  assert.equal(isLava(30.13,21.5),false,'the rock itself remains dry');
});

test('the Split Basin gate physically blocks a jetpack approach before draining', () => {
  const {level}=chapterNamed('The Split Basin',['jet','drill']);
  const game=new Game(undefined,{...level,spawn:{x:44.5,y:49.85}});
  try {
    advanceUntil(game,()=>game.player.translation().x<=42.5,70,-1,{jet:true});
    for(let i=0;i<12;i++)game.step(-1,{jet:true});
    const {x,y}=game.player.translation();
    assert.ok(x>42 && x<42.5 && y>49 && y<54);
    assert.ok(!game.trial.open && !game.trial.released && !game.trailLocked);
  } finally { game.dispose(); }
});

test('the Split Basin wheel needs water, not just a missing plug', () => {
  const {level}=chapterNamed('The Split Basin');
  level.layout.water.fill(0);
  const cave=new Cave(undefined,level.layout);
  cave.openGate(43,44,1);
  for(let i=0;i<320;i++){
    if(i%2===0)cave.flow();
    level.trial.step(cave,level.spawn,1/60);
  }
  assert.equal(level.trial.motion,0);
  assert.ok(!level.trial.released && !level.trial.open);
});

test('the Split Basin keeps both fluids and can be crossed from east to west with a refuel stop', () => {
  const chapter=chapterNamed('The Split Basin',['pickaxe','shovel','grapple','drill','jet']);
  const {layout}=chapter.level;
  const game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  try {
    assert.ok(layout.water.some(amount=>amount>0) && layout.lava.some(amount=>amount>0));
    assert.ok(chapter.portal.x<chapter.level.spawn.x);
    advanceUntil(game,()=>position().x<=52.2,270,-1);
    advanceUntil(game,()=>position().y>=48.2,220,0,{jet:true});
    advanceUntil(game,()=>position().x<=47.8,85,-1);
    advanceUntil(game,()=>position().y<=45.4,220);
    assert.ok(!game.trailLocked && game.inWater && game.fuel<FUEL_SECONDS*.5);
    assert.equal(game.cave.solid[41+48*WIDTH],Material.Bedrock);
    assert.equal(game.cave.solid[41+49*WIDTH],Material.Air);
    advanceUntil(game,()=>game.trial.hoistPreview,140,-1,{drill:true,drillAim:{x:-1,y:0}});
    const stop=position(),air=game.oxygen;
    advanceUntil(game,()=>game.trial.motion>.3,100);
    assert.ok(game.trial.motion<1 && !game.trial.open);
    assert.ok(game.trial.basinFlow>0);
    advanceUntil(game,()=>!game.trial.hoistPreview,200);
    assert.ok(game.trial.open);
    assert.equal(game.oxygen,air);
    assert.deepEqual(position(),stop);
    advanceUntil(game,()=>position().x>=46,60,1);
    advanceUntil(game,()=>game.grounded && game.fuel===FUEL_SECONDS,160);
    assert.ok(!game.inWater && !game.trailLocked);
    assert.equal(game.cave.solid[41+48*WIDTH],Material.Bedrock);
    advanceUntil(game,()=>position().y>=50.5,100,0,{jet:true});
    advanceUntil(game,()=>position().x<=31,210,-1,{jet:true});
    advanceUntil(game,()=>reachedPortal(game,chapter),150,-1);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Tollworks plate opens underfoot but the miner cannot outrun the closing door', () => {
  const chapter=storyChapter(AMBUSH_CHAPTER);
  const game=new Game(undefined,chapter.level);
  const {plate,tiles}=chapter.level.crateGate;
  try {
    advanceUntil(game,()=>game.crateGateOpen,150,1);
    for(let i=0;i<30;i++) {
      game.step(0);
      assert.equal(game.cratePlatePressed,true);
    }
    assert.equal(game.crateGateLift,1);
    assert.equal(game.crateOnPlate,false);
    assert.equal(game.cave.solid[tiles.x+tiles.y*WIDTH],Material.Air);
    advanceUntil(game,()=>!game.crateGateOpen,45,1);
    assert.equal(game.cratePlatePressed,false);
    assert.ok(game.player.translation().x<tiles.x-1);
    for(let i=0;i<90;i++) game.step(1);
    assert.ok(game.player.translation().x<tiles.x);
    for(let row=tiles.y;row<tiles.y+tiles.height;row++)
      assert.equal(game.cave.solid[tiles.x+row*WIDTH],Material.Bedrock);
    advanceUntil(game,()=>game.crateGateOpen,100,-1);
    assert.equal(game.cratePlatePressed,true);
    assert.ok(Math.abs(game.player.translation().x-plate.x)<1);
  } finally { game.dispose(); }
});

test('lifting or breaking a crate on the Tollworks plate releases the gate', () => {
  const chapter=storyChapter(AMBUSH_CHAPTER);
  const game=new Game(undefined,chapter.level);
  const {plate,tiles}=chapter.level.crateGate;
  try {
    const [crate]=game.crates.active.values();
    crate.body.setTranslation({x:plate.x,y:plate.y+.4},true);
    game.player.setTranslation({x:plate.x-1.1,y:plate.y+.81},true);
    advanceUntil(game,()=>game.crateGateLift===1,60);
    assert.equal(game.cratePlatePressed,true);
    assert.ok(game.crates.grab(crate));
    game.step(0);
    assert.equal(game.cratePlatePressed,false);
    advanceUntil(game,()=>!game.crateGateOpen,25);
    assert.equal(game.cave.solid[tiles.x+tiles.y*WIDTH],Material.Bedrock);
    assert.ok(game.crates.drop(game.player,1));
    advanceUntil(game,()=>game.crateGateLift===1,60);
    game.crates.smash(crate);
    advanceUntil(game,()=>!game.crateGateOpen,25);
    assert.equal(game.crates.active.size,1);
    assert.equal(game.crateOnPlate,false);
  } finally { game.dispose(); }
});

test('the Tollworks crate and ball launch lead to the shovel and the small troll behind the dirt seal', () => {
  const chapter=storyChapter(AMBUSH_CHAPTER);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation(),left={x:-1,y:0};
  const {tiles}=chapter.level.crateGate;
  try {
    assert.equal(game.owned.size,0);
    assert.equal(game.cave.solid[tiles.x+tiles.y*WIDTH],Material.Bedrock);
    game.crates.smash([...game.crates.active.values()][0]);
    game.step(0);
    assert.equal(game.crates.active.size,1);
    advanceUntil(game,()=>p().x<=11.35,80,-1);
    const lowerSand=10+32*WIDTH,upperSand=lowerSand+WIDTH;
    assert.equal(game.cave.solid[lowerSand],Material.Sand);
    assert.equal(game.cave.solid[upperSand],Material.Air);
    const digSeal=()=>useDigger(game,{x:-1,y:-1},'hands');
    advanceUntil(game,()=>game.cave.mined>0,650,0,{vertical:-1},digSeal);
    advanceUntil(game,()=>p().x<=8.7,90,-1,{vertical:-1});
    assert.equal(game.cave.mined,1);
    assert.equal(game.cave.solid[lowerSand],Material.Air);
    assert.equal(game.cave.solid[upperSand+WIDTH],Material.Stone,'the stone lintel stays intact');
    const crate=game.crates.target(game.player,left,'hands');
    assert.ok(crate && game.crates.grab(crate));
    advanceUntil(game,()=>p().x>=13,150,1,{vertical:-1});
    advanceUntil(game,()=>p().x>=chapter.level.crateGate.plate.x-1.18,200,1);
    for(let i=0;i<18;i++) game.step(0);
    assert.equal(game.crateOnPlate,false);
    assert.ok(game.crates.drop(game.player,1));
    advanceUntil(game,()=>game.crateOnPlate,90);
    assert.equal(game.cave.solid[tiles.x+tiles.y*WIDTH],Material.Air);
    game.jump(); // Clear the crate without pushing it off the plate.
    for(let i=0;i<5;i++) game.step(0);
    advanceUntil(game,()=>p().x>=chapter.movementLesson.cue.x,255,1);
    assert.ok(game.crateOnPlate);
    assert.deepEqual([...game.owned],['roll']);
    for(let i=0;i<18;i++) game.step(0);
    game.step(0,{vertical:-1});
    game.step(0);
    game.requestStance('roll');
    game.step(0,{vertical:-1});
    assert.ok(game.rolling);
    advanceUntil(game,()=>p().x>=50 && !game.grounded && game.player.linvel().y>1,150,1);
    // Ease off over the bank to land before the hollow in the shelf.
    advanceUntil(game,()=>p().x>=58,100,1);
    advanceUntil(game,()=>game.grounded,100,0);
    assert.ok(p().x>=65);
    assert.ok(game.rolling);
    game.requestStance('stand');
    advanceUntil(game,()=>game.owned.has('shovel'),160,1);
    assert.ok(!game.rolling);
    assert.deepEqual([...game.owned],['roll','shovel']);
    const troll=game.monsters.find(enemy=>enemy.caveTroll);
    assert.ok(troll?.caveTroll && troll.x>83 && troll.x<chapter.portal.x);
    assert.equal(troll.hearts,2);
    assert.equal(game.cave.solid[82+36*WIDTH],Material.Dirt);
    advanceUntil(game,()=>reachedPortal(game,chapter),300,1,{},()=>{
      game.strikeMonster(right,'shovel',true);
      useDigger(game,right,'shovel');
      useDigger(game,{x:1,y:1},'shovel');
    });
    assert.equal(troll.hearts,0);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('a miner who misses the ball launch can swim back to the Tollworks runway', () => {
  const game=new Game(undefined,storyChapter(AMBUSH_CHAPTER).level);
  const p=()=>game.player.translation();
  try {
    game.player.setTranslation({x:58,y:36},true);
    advanceUntil(game,()=>game.inWater,75);
    advanceUntil(game,()=>p().x<49 && p().y>=35,260,-1,{swim:true});
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('the Tollworks cave troll can be jumped on the way to the portal', () => {
  const chapter=storyChapter(AMBUSH_CHAPTER,['shovel']),game=new Game(undefined,chapter.level);
  const troll=game.monster;
  try {
    game.player.setTranslation({x:81.25,y:36.81},true);
    advanceUntil(game,()=>!game.cave.solid[82+36*WIDTH] && !game.cave.solid[82+37*WIDTH],80,0,{},()=>{
      useDigger(game,right,'shovel');
      useDigger(game,{x:1,y:1},'shovel');
    });
    let jumped=false;
    advanceUntil(game,()=>reachedPortal(game,chapter),160,1,{},()=>{
      const {x}=game.player.translation();
      if(!jumped && game.grounded && x>=83.25 && troll.x-x<1.6) {
        game.jump();
        jumped=true;
      }
    });
    assert.ok(jumped);
    assert.equal(troll.hearts,2);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('the Twin Sluices cools two basins and teaches a spin jump with a safe swimming retry', () => {
  const chapter=chapterNamed('The Twin Sluices',['shovel','roll']);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation();
  const digRight=()=>useDigger(game,right,'shovel');
  try {
    advanceUntil(game,()=>p().x>=19.66,240,1);
    assert.equal(game.cave.cooled,0);
    advanceUntil(game,()=>game.cave.mined>=1,75,0,{},digRight);
    advanceUntil(game,()=>game.cave.mined>=2,75,0,{vertical:-1},()=>useDigger(game,{x:1,y:-1},'shovel'));
    for(let i=0;i<300;i++) game.step(0);
    assert.equal(game.cave.solid[32+33*WIDTH],Material.Obsidian);
    assert.equal(game.cave.solid[69+27*WIDTH],Material.Air);
    for(let x=43;x<47;x++) {
      assert.equal(game.cave.solid[x+32*WIDTH],Material.Sand,'the banks hold up the sand over the lower reservoir');
      assert.equal(game.cave.solid[x+31*WIDTH],Material.Air);
    }
    // Jump over the centre fireball as the high one clears the hero.
    advanceUntil(game,()=>p().x>=27,210,1,{swim:true});
    assert.ok(game.projectiles.flames.length);
    game.jump();
    advanceUntil(game,()=>p().x>=44.3,170,1,{swim:true});
    advanceUntil(game,()=>p().y<31,230,0,{vertical:-1},()=>useDigger(game,{x:0,y:-1},'shovel'));
    advanceUntil(game,()=>p().x>=51.63,200,1);
    advanceUntil(game,()=>game.cave.cooled>12,150,0,{},digRight);
    advanceUntil(game,()=>p().x>=53.4,100,1,{swim:true},digRight);
    for(let i=0;i<400;i++) game.step(0);
    assert.equal(game.cave.solid[69+27*WIDTH],Material.Obsidian);
    advanceUntil(game,()=>p().x>=79.35,520,1,{swim:true});
    assert.deepEqual([...game.owned],['shovel','roll','spin']);
    game.jump();
    game.step(0);
    assert.equal(game.spinning,false);
    advanceUntil(game,()=>p().x>82 && game.inWater,120,1);
    advanceUntil(game,()=>p().x<79.5 && p().y>=28,260,-1,{swim:true});
    advanceUntil(game,()=>p().x<=74.5,120,-1);
    advanceUntil(game,()=>p().x>=79.35,120,1);
    game.jump();
    game.step(1);
    assert.ok(game.spinning);
    advanceUntil(game,()=>reachedPortal(game,chapter),250,1);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('Lantern Drift powers the sliding door with both lanterns, without digging in the gallery',()=>{
  const chapter=chapterNamed('Lantern Drift',['shovel','roll','spin']);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation();
  const cut=()=>useDigger(game,{x:0,y:-1},'pickaxe');
  const doorRay=()=>game.physics.castRay(new RAPIER.Ray({x:52,y:28},right),2,true);
  try {
    assert.equal(game.needsKey,false);
    game.step(0);
    assert.ok(doorRay());
    const floor=game.cave.solid[32+26*WIDTH];
    for(const [index,x] of [20,44].entries()){
      advanceUntil(game,()=>p().x>=x,290,1);
      advanceUntil(game,()=>game.trial.lights[index],100,0,{vertical:-1},cut);
      assert.ok(game.trailLocked);
      assert.equal(game.trial.hoistPreview,index===1);
      assert.ok(doorRay());
    }
    assert.ok(game.trial.released);
    const stop=p();
    advanceUntil(game,()=>game.trial.hoistTime>=lanternRig.chainStart,120,1);
    assert.equal(game.trial.motion,0);
    assert.ok(doorRay());
    advanceUntil(game,()=>game.trial.motion>.4,150,1);
    assert.ok(game.trial.motion<1 && game.trailLocked);
    advanceUntil(game,()=>game.trial.open,80,1);
    assert.ok(game.trial.hoistPreview);
    advanceUntil(game,()=>!game.trial.hoistPreview,90,1);
    assert.deepEqual(p(),stop);
    game.step(0);
    assert.equal(doorRay(),null);
    advanceUntil(game,()=>p().x>=48.1,100,1);
    advanceUntil(game,()=>p().y<=28,240,0,{vertical:-1});
    advanceUntil(game,()=>reachedPortal(game,chapter),350,1);
    assert.ok(!game.trailLocked);
    assert.equal(game.cave.solid[32+26*WIDTH],floor);
    const restart=chapterNamed('Lantern Drift',['pickaxe']);
    assert.ok(restart.level.trial.locked);
    assert.deepEqual(restart.level.trial.lights,[false,false]);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Drowned Bell replenishes air while carrying the swimmer to a permanent side passage',()=>{
  const chapter=chapterNamed('The Drowned Bell',[]);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation();
  try {
    assert.equal(game.cave.solid[34+35*WIDTH],Material.Air);
    advanceUntil(game,()=>p().x>=16,110,1);
    advanceUntil(game,()=>p().y<=17.4,330);
    const air=game.oxygen;
    advanceUntil(game,()=>p().x>=30,320,1);
    assert.ok(!game.trailLocked && !game.isHeadUnderwater());
    advanceUntil(game,()=>game.trial.released,100,1,{},()=>useDigger(game,right,'shovel'));
    advanceUntil(game,()=>game.trial.open,400);
    assert.ok(p().y>=34 && game.oxygen>air);
    assert.equal(game.cave.solid[34+35*WIDTH],Material.Air);
    advanceUntil(game,()=>p().x>=44,320,1);
    advanceUntil(game,()=>reachedPortal(game,chapter),240,1,{swim:true});
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Ember Vault lets players climb back from a missed takeoff and burns them in lava',()=>{
  const chapter=chapterNamed('The Ember Vault',[]);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation();
  try {
    advanceUntil(game,()=>p().y<30,240,1);
    game.step(0);
    assert.ok(!game.dead && game.respawns===0);
    advanceUntil(game,()=>game.ladder && p().y>31.5,160,0,{vertical:1});
    advanceUntil(game,()=>p().x<16,140,-1);
    game.requestStance('roll');
    advanceUntil(game,()=>p().x>=20,100,1);
    game.jump();
    advanceUntil(game,()=>p().x>=52,190,1);
    game.requestStance('stand');
    advanceUntil(game,()=>p().y<30,130,1);
    assert.ok(!game.dead && game.respawns===0);
    advanceUntil(game,()=>game.ladder && p().y>31.5,160,0,{vertical:1});
    advanceUntil(game,()=>p().x<44,140,-1);
    game.requestStance('roll');
    advanceUntil(game,()=>p().x>=52,120,1);
    game.jump();
    advanceUntil(game,()=>p().x>=95,240,1);
    advanceUntil(game,()=>game.grounded && p().y<11,180,-1);
    assert.ok(!game.trailLocked && game.respawns===0);
    // The upper lava pools must stay sealed above the return runway.
    assert.ok(!game.cave.lava.subarray(10*WIDTH,19*WIDTH).some(amount=>amount>0));
    advanceUntil(game,()=>game.inLava,260,-1);
    assert.ok(game.onFire && game.respawns===0);
    advanceUntil(game,()=>game.dead,120);
    assert.equal(game.deathCause,'lava');
    advanceUntil(game,()=>game.respawns===1,120);
    assert.ok(p().x>75 && p().y<11);
    game.requestStance('roll');
    advanceUntil(game,()=>p().x<=66,150,-1);
    game.jump();
    advanceUntil(game,()=>p().x<=14,300,-1);
    game.requestStance('stand');
    advanceUntil(game,()=>reachedPortal(game,chapter),60,-1);
    assert.ok(!game.trailLocked && game.respawns===1);
  } finally { game.dispose(); }
});

test('the Last Fault pillar lands on an existing shelf before it breaks outwards from the base',()=>{
  const {level}=chapterNamed('The Last Fault',['pickaxe']);
  const game=new Game(undefined,level);
  const rock=x=>game.cave.solid[x+45*WIDTH]===Material.Bedrock;
  const shelf=()=>{for(let x=5;x<28;x++)assert.ok(rock(x),`rock at ${x}`);};
  try {
    shelf();
    advanceUntil(game,()=>game.player.translation().x>=17,120,1);
    advanceUntil(game,()=>game.trial.released,100,0,{},()=>digAhead(game));
    const strike=game.player.translation();
    advanceUntil(game,()=>game.trial.motion>.5,40,1);
    assert.deepEqual(game.player.translation(),strike);
    assert.ok(!game.trial.open);
    shelf();
    advanceUntil(game,()=>game.trial.open,40);
    for(let i=0;i<45;i++)game.step(0);
    shelf();
    advanceUntil(game,()=>!rock(18),60);
    assert.ok(rock(17) && rock(19));
    advanceUntil(game,()=>!rock(20),30);
    assert.ok(!rock(16) && rock(15) && rock(21));
  } finally { game.dispose(); }
});

test('the Last Fault warns across every collapsing ledge and leaves gaps and the exit clear',()=>{
  const {level}=chapterNamed('The Last Fault',['pickaxe']);
  const cave=new Cave(undefined,level.layout),trial=level.trial;
  const warned=new Set();
  cave.openGate(18,46,1);
  for(let i=0;i<900;i++){
    trial.step(cave,level.spawn,STEP);
    for(let x=5;x<98;x++){
      if(!trial.faultCracked(x))continue;
      assert.ok(trial.open && !Number.isFinite(trial.faultBreakAge(x)));
      warned.add(x);
    }
  }
  for(let x=5;x<98;x++){
    const falls=x<=38 || x>=43 && x<=68 || x>=75 && x<=86;
    assert.equal(warned.has(x),falls,`warning at column ${x}`);
    assert.equal(trial.faultCracked(x),false);
  }
  trial.reset(cave);
  assert.equal(trial.faultCracked(45),false);
});

test('the Last Fault can be run straight from the strike through both jumps',()=>{
  const chapter=chapterNamed('The Last Fault',['roll','spin','pickaxe']);
  const game=new Game(undefined,chapter.level);
  try {
    advanceUntil(game,()=>game.player.translation().x>=17,120,1);
    advanceUntil(game,()=>game.trial.released,100,1,{},()=>digAhead(game));
    for(const x of [38,68]){
      advanceUntil(game,()=>game.player.translation().x>=x,370,1);
      game.jump();
    }
    advanceUntil(game,()=>reachedPortal(game,chapter),340,1);
    assert.ok(!game.trailLocked && game.respawns===0);
  } finally { game.dispose(); }
});

test('the Last Fault drops the player onto rocks, then restores the bridge and both gaps on retry',()=>{
  const chapter=chapterNamed('The Last Fault',['roll','spin','pickaxe']);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation();
  try {
    advanceUntil(game,()=>p().x>=17,120,1);
    advanceUntil(game,()=>game.trial.open,140,0,{},()=>digAhead(game));
    advanceUntil(game,()=>p().x>=38,250,1);
    game.jump();
    advanceUntil(game,()=>p().x>46,140,1);
    // Let the collapse overtake us and fall well below the old reset line.
    advanceUntil(game,()=>p().y<20 || game.respawns>0,300);
    assert.ok(game.trial.front>p().x && p().y<20);
    assert.ok(Number.isFinite(game.trial.faultBreakAge(46)));
    assert.equal(game.trial.faultBreakAge(40),Infinity);
    assert.ok(!game.dead && !game.grounded && game.player.linvel().y<0);
    assert.equal(game.respawns,0);
    advanceUntil(game,()=>game.dead,90);
    assert.equal(game.deathCause,'fall');
    assert.ok(game.landingSpeed>17);
    assert.ok(p().y>=5 && p().y<8);
    assert.equal(game.respawns,0);
    advanceUntil(game,()=>game.respawns===1,120);
    assert.equal(game.respawnReason,'fall');
    assert.equal(game.trial.faultBreakAge(46),Infinity);
    assert.equal(game.cave.solid[22+45*WIDTH],Material.Bedrock);
    assert.equal(game.cave.solid[40+40*WIDTH],Material.Air);
    assert.equal(game.cave.solid[71+30*WIDTH],Material.Air);
    for(const x of [38,68]){
      advanceUntil(game,()=>p().x>=x,370,1);
      game.jump();
    }
    advanceUntil(game,()=>reachedPortal(game,chapter),340,1);
    assert.ok(!game.trailLocked && game.respawns===1);
  } finally { game.dispose(); }
});

test('a checkpoint restores the drill to its carrier and removes the loose drop',()=>{
  const game=new Game(undefined,chapterNamed('The Wizard’s Lock',['shovel','roll','spin']).level);
  try{
    const spider=game.monsters.find(m=>m.carriedPickup?.kind==='drill');
    for(let i=0;i<2;i++){
      spider.hearts=1;
      assert.ok(game.damageMonster(spider,1,'shovel'));
      const drop=game.pickups.find(p=>p.kind==='drill');
      game.player.setTranslation(drop,true);
      game.step(0);
      assert.ok(game.owned.has('drill'));
      game.respawn('fall');
      assert.equal(spider.carriedPickup.kind,'drill');
      assert.equal(spider.hearts,spider.rules.hearts);
      assert.ok(!game.pickups.some(p=>p.kind==='drill'));
      assert.deepEqual([...game.owned],['shovel','roll','spin']);
    }
  }finally{game.dispose();}
});

test('the Wizard’s Lock patrol drops the drill and the final seal leads into the spider arena', () => {
  const chapter=chapterNamed('The Wizard’s Lock',['shovel','roll','spin']);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation(),diagonal={x:1,y:1};
  const reel={grappleReel:1},drill={drill:true,drillAim:right};
  try {
    const carrier=game.monsters.find(monster=>monster.carriedPickup?.kind==='drill');
    assert.ok(carrier && carrier.kind==='spider');
    assert.equal(game.pickups.some(pickup=>pickup.kind==='drill'),false);
    assert.equal(game.owned.has('grapple'),false);
    advanceUntil(game,()=>p().x>=18.5,120,1);
    assert.ok(game.owned.has('grapple'));
    game.useGrapple(diagonal);
    advanceUntil(game,()=>p().x>=27.5 && p().y>=28,150,1,reel);
    assert.ok(game.grapple.attached);
    game.jump();
    advanceUntil(game,()=>p().x>=34.25 && game.grounded,160,1);
    assert.equal(game.activeBoss,null);
    advanceUntil(game,()=>!carrier.hearts,150,1,{},()=>game.strikeMonster(right,'shovel',true));
    assert.equal(carrier.carriedPickup,undefined);
    const drops=game.pickups.filter(pickup=>pickup.kind==='drill');
    assert.equal(drops.length,1);
    assert.ok(drops[0].x<41);
    advanceUntil(game,()=>game.owned.has('drill'),100,1);
    advanceUntil(game,()=>p().x>=47,180,1,drill);
    assert.ok(game.cave.mined>=4);
    advanceUntil(game,()=>p().x>=54.4,120,1);
    game.useGrapple(diagonal);
    advanceUntil(game,()=>p().x>=61 && p().y>=33.5,180,1,reel);
    assert.ok(game.grapple.attached);
    game.jump();
    advanceUntil(game,()=>p().x>=65,90,1);
    for(let i=0;i<35;i++) game.step(0);
    game.useGrapple({x:0,y:1});
    advanceUntil(game,()=>p().y>=44.5,210,0,reel);
    assert.ok(game.grapple.attached);
    game.jump();
    for(let i=0;i<55;i++) game.step(1);
    advanceUntil(game,()=>game.grounded,60);
    const incoming=()=>game.grounded && game.webs.shot && game.webs.shot.position.x>p().x && game.webs.shot.position.x-p().x<3.6;
    advanceUntil(game,incoming,180,1,drill);
    assert.equal(game.activeBoss,game.monster);
    game.jump();
    // Dodge all three shots, then close with the drill while she rests.
    advanceUntil(game,()=>game.webs.shot.position.x<p().x,45);
    advanceUntil(game,()=>p().x>=82,60,1);
    for(let i=0;i<2;i++){
      advanceUntil(game,incoming,180);
      game.jump();
      for(let f=0;f<42;f++)game.step(0);
    }
    advanceUntil(game,()=>game.monster.restingSpider,90);
    advanceUntil(game,()=>!game.monster.hearts,330,1,drill);
    assert.ok(game.trailLocked);
    finishBoss(game);
    advanceUntil(game,()=>reachedPortal(game,chapter),130,1,drill);
    assert.ok(game.cave.mined>=12);
    assert.equal(game.monster.hearts,0);
    assert.equal(game.activeBoss,null);
    assert.equal(game.hearts,4);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('firing hooks repeatedly from the Wizard’s Lock entrance cannot interrupt the giant spider’s webs',t=>{
  const game=new Game(undefined,chapterNamed('The Wizard’s Lock',['grapple']).level);
  t.after(()=>game.dispose());
  t.mock.method(Math,'random',()=>.9); // Damage instead of stealing the hook.
  game.player.setTranslation({x:77.7,y:43.81},true);
  let hits=0,shots=0;
  for(let i=0;i<220 && game.hearts>1;i++){
    if(!game.grapple.deployed)game.useGrapple(right);
    game.step(0);
    if(game.grappleImpact?.kind==='enemy')hits++;
    if(game.webs.fired)shots++;
  }
  assert.ok(hits>=2);
  assert.equal(game.monster.hearts,6-hits*.5);
  assert.ok(shots>=2);
  assert.equal(game.hearts,1);
  assert.equal(game.lastDamage,'web');
});

test('hook spam against the obsidian still draws lethal return fire after a tool is stolen',t=>{
  t.mock.method(Math,'random',()=>.1);
  for(const end of ['left','right']){
    const level=chapterNamed('The Wizard’s Lock',['pickaxe','grapple']).level;
    const nest=level.webSpider;
    nest.x=nest[end];
    const game=new Game(undefined,level);
    t.after(()=>game.dispose());
    game.player.setTranslation({x:nest.arenaLeft+.5,y:nest.y+.81},true);
    let hooks=0,shots=0,rest=0;
    for(let i=0;i<1000 && game.hearts;i++){
      if(!game.grapple.deployed)game.useGrapple(right);
      game.step(0);
      if(game.grappleImpact?.kind==='enemy')hooks++;
      if(game.webs.fired)shots++;
      if(game.webs.phase==='rest'){
        assert.equal(shots,3);
        rest++;
      }
    }
    assert.ok(rest>=179);
    assert.ok(hooks>=4);
    assert.equal(game.stolenPickup?.kind,'pickaxe');
    assert.ok(shots>=4);
    assert.equal(game.hearts,0);
    assert.equal(game.lastDamage,'web');
  }
});

test('a dodged hook counter flies past the player to the obsidian wall',t=>{
  const level=chapterNamed('The Wizard’s Lock',['grapple']).level;
  const game=new Game(undefined,level);
  t.after(()=>game.dispose());
  game.player.setTranslation({x:80,y:43.81},true);
  game.useGrapple(right);
  advanceUntil(game,()=>game.webs.fired,30);
  assert.ok(game.webSpider.countering);
  advanceUntil(game,()=>game.webs.shot.position.x<83,45);
  game.jump();
  advanceUntil(game,()=>game.webs.impact,45);
  assert.equal(game.webs.impact.hitPlayer,false);
  assert.ok(Math.abs(game.webs.impact.position.x-level.webSpider.arenaLeft)<.01);
  assert.equal(game.hearts,3);
});

test('the giant spider health bar tracks half-heart damage and clears on respawn',()=>{
  const chapter=chapterNamed('The Wizard’s Lock',['grapple']);
  const game=new Game(undefined,chapter.level);
  try {
    assert.equal(game.activeBoss,null);
    game.player.setTranslation({x:77.7,y:43.81},true);
    assert.equal(game.activeBoss.hearts,6);
    game.useGrapple(right);
    advanceUntil(game,()=>game.grappleImpact?.kind==='enemy',30);
    assert.equal(game.activeBoss.hearts,5.5);
    assert.equal(game.activeBoss.rules.hearts,6);
    game.player.setTranslation({x:83,y:-3},true);
    game.step(0);
    assert.equal(game.activeBoss,null);
    assert.equal(game.monster.hearts,game.monster.rules.hearts);
    assert.ok(game.monster.canAttack);
  } finally { game.dispose(); }
});

test('jumping over the web and the giant spider reaches the last cave portal with no damage', () => {
  const chapter=chapterNamed('The Wizard’s Lock'),game=new Game(undefined,chapter.level);
  try {
    game.player.setTranslation({x:77.7,y:43.81},true);
    let jumps=0;
    advanceUntil(game,()=>reachedPortal(game,chapter),240,1,{},()=>{
      const p=game.player.translation(),shot=game.webs.shot;
      const incoming=jumps===0 && shot && shot.position.x-p.x<3.4;
      const atSpider=jumps===1 && game.monster.x-p.x<1.22;
      if(game.grounded && (incoming || atSpider)) { game.jump();jumps++; }
    });
    assert.equal(jumps,2);
    assert.equal(game.monster.hearts,6);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('a snaring web drops exactly one random item as a recoverable pickup and a respawn restores it', t=>{
  const chapter=chapterNamed('The Wizard’s Lock',['drill','grapple','spin']);
  const game=new Game(undefined,chapter.level);
  // Choose the snaring shot and then the second eligible item.
  const rolls=[.1,.9,.1,.9];
  t.mock.method(Math,'random',()=>rolls.shift() ?? .9);
  try {
    game.player.setTranslation({x:83,y:43.81},true);
    advanceUntil(game,()=>!!game.stolenPickup,120);
    const drop=game.stolenPickup;
    assert.equal(drop.kind,'grapple');
    assert.deepEqual([...game.owned],['drill','spin']);
    assert.equal(game.pickups.filter(p=>p.kind==='grapple').length,1);
    assert.equal(game.hearts,3);
    assert.ok(game.webbed);
    game.player.setTranslation(drop,true);
    game.step(0);
    assert.deepEqual(game.pickedUp,['grapple']);
    assert.ok(game.owned.has('grapple'));
    assert.equal(game.stolenPickup,null);

    game.player.setTranslation({x:83,y:43.81},true);
    advanceUntil(game,()=>!!game.stolenPickup,185);
    const stolenAgain=game.stolenPickup.kind;
    game.player.setTranslation({x:83,y:-3},true);
    game.step(0);
    assert.equal(game.respawns,1);
    assert.ok(game.owned.has(stolenAgain));
    assert.equal(game.stolenPickup,null);
    assert.equal(game.webs.shot,null);
  } finally { game.dispose(); }
});
