import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { Cave, Material, VISIBLE_FLUID, WIDTH } from '../src/cave.ts';
import { FUEL_SECONDS } from '../src/upgrades.ts';
import { AMBUSH_CHAPTER, BURIED_STEPS_CHAPTER, COTTAGE_LEFT_X, COTTAGE_X, INTRO_QUIET_SECONDS, LAST_CHAPTER, STORY_ORDER, SURFACE_Y, completeStoryMap, formatMapTime, introLineAt, newStorySave, nextStoryChapter, readStorySave, storyChapter, storyChapterName, storyPortalReady, storyResults } from '../src/story.ts';

await RAPIER.init();

const right={x:1,y:0};
function chapterNamed(name,gear) {
  const index=STORY_ORDER.find(id=>storyChapterName(id)===name);
  assert.notEqual(index,undefined);
  return storyChapter(index,gear);
}
function reachedPortal(game,chapter) {
  const {x,y}=game.player.translation();
  return Math.hypot(x-chapter.portal.x,y-chapter.portal.y)<.91;
}
function advanceUntil(game,ready,limit,axis=0,input={},beforeStep) {
  for(let i=0;i<limit && !ready();i++) {
    beforeStep?.();
    game.step(axis,input);
  }
  assert.ok(ready());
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
  assert.deepEqual(storyChapter(2).level.pickups.map(pickup=>pickup.kind),['shovel']);
  assert.equal(nextStoryChapter(2),BURIED_STEPS_CHAPTER);
  let chapter=BURIED_STEPS_CHAPTER;
  for(const name of ['The Long Seam','The Old Quarry','The Drowned Grotto','The Ember Crossing',
    'Sandfall Cavern','The Troll Den','The Hanging Gallery','The Flooded Mine','The Cinder Shaft','The Split Basin',
    'The Tollworks','The Twin Sluices','The Wizard’s Lock']) {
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
    name:storyChapterName(chapter),duration:(index+1)*12500,
  })));
  assert.equal(result.complete,true);
  assert.equal(formatMapTime(result.total),'31:52.5');

  const partial=readStorySave('{"chapter":4,"elapsedMs":-100,"mapTimes":{"3":4200,"5":-10,"99":2000}}');
  assert.equal(partial.elapsedMs,0);
  assert.deepEqual(storyResults(partial),{splits:[{name:'The Troll Den',duration:4200}],total:4200,complete:false});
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

test('opening the Sluice lets the miner recover the shovel and reach its portal', () => {
  const chapter=storyChapter(2,['pickaxe']),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<145;i++) game.step(1);
    assert.equal(game.cave.cooled,0);
    for(let i=0;i<400 && !reachedPortal(game,chapter);i++) {
      digAhead(game);
      game.step(1,{swim:game.player.translation().x>19});
    }
    assert.ok(storyPortalReady(2,true,game.cave.cooled));
    assert.ok(game.owned.has('shovel'));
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
    for(let i=0;i<80 && position().x<12.5;i++) game.step(1);
    assert.ok(game.owned.has('shovel'));
    digDownTo(26.9);
    for(let i=0;i<140 && position().x<24;i++) game.step(1);
    assert.ok(position().x>=24);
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

test('the Troll Den hook reaches the portal above the ledge', () => {
  const chapter=storyChapter(3,['pickaxe','shovel']),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<125;i++) game.step(1);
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
    advanceUntil(game,()=>position().x>=20.8,180,1);
    assert.ok(game.inWater && game.owned.has('drill'));
    advanceUntil(game,()=>position().y<=21.5,170);
    advanceUntil(game,()=>position().x>=26,100,1,{drill:true,drillAim:right});
    assert.ok(game.inWater && game.cave.mined>=4);
    assert.equal(game.drillHeat,0);
    assert.ok(game.oxygen>8);
    advanceUntil(game,()=>reachedPortal(game,chapter),310,1,{swim:true});
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Cinder Shaft can be flown in two climbs with a refuel stop', () => {
  const chapter=chapterNamed('The Cinder Shaft',['pickaxe','shovel','grapple','drill']);
  const game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  try {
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
      if(!game.strikeSpider(right,'pickaxe',true)) digAhead(game);
      const distance=x-chapter.level.spawn.x;
      if(game.grounded && distance>=24.5 && distance<32.5 && y<30.7) game.jump();
      game.step(1);
    }
    assert.ok(game.cave.mined>=8);
    assert.equal(game.spider.hearts,0);
    assert.equal(game.respawns,0);
    assert.ok(reachedPortal(game,chapter));
  } finally { game.dispose(); }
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

test('the Old Quarry can be mined down to its original eastern exit', () => {
  const chapter=chapterNamed('The Old Quarry',['pickaxe','shovel']);
  const game=new Game(undefined,chapter.level);
  try {
    assert.ok(chapter.portal.x>chapter.level.spawn.x && chapter.portal.y<chapter.level.spawn.y);
    for(let i=0;i<600 && !reachedPortal(game,chapter);i++) {
      if(!game.strikeSpider(right,'pickaxe',true)) digAhead(game);
      game.step(1);
    }
    assert.ok(game.cave.mined>0);
    assert.equal(game.spider.hearts,0);
    assert.ok(reachedPortal(game,chapter));
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('Sandfall Cavern can be cleared by shoveling through submerged sand and swimming out', () => {
  const chapter=chapterNamed('Sandfall Cavern',['pickaxe','shovel']);
  const {layout}=chapter.level;
  const game=new Game(undefined,chapter.level);
  try {
    assert.ok(layout.solid.includes(Material.Sand) && layout.water.some(amount=>amount>0));
    advanceUntil(game,()=>game.player.translation().x>=34.4,260,1);
    for(let i=0;i<250 && game.cave.mined<2;i++) {
      const target=game.digTarget(0,-1,'shovel',true);
      if(target) game.dig(target.x,target.y,'shovel',{x:0,y:-1},true);
      game.step(0,{vertical:-1});
    }
    assert.equal(game.cave.mined,2);
    assert.ok(game.oxygen>7 && game.oxygen<12);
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

test('the Split Basin keeps both fluids and can be crossed from east to west with a refuel stop', () => {
  const chapter=chapterNamed('The Split Basin',['pickaxe','shovel','grapple','drill','jet']);
  const {layout}=chapter.level;
  const game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  try {
    assert.ok(layout.water.some(amount=>amount>0) && layout.lava.some(amount=>amount>0));
    assert.ok(chapter.portal.x<chapter.level.spawn.x);
    advanceUntil(game,()=>position().x<=52.2,270,-1);
    advanceUntil(game,()=>position().y>=44.5,165,0,{jet:true});
    advanceUntil(game,()=>position().x<=48,65,-1);
    advanceUntil(game,()=>game.grounded,60);
    assert.ok(game.fuel<FUEL_SECONDS*.5);
    advanceUntil(game,()=>game.fuel===FUEL_SECONDS,150);
    advanceUntil(game,()=>position().x<=33,160,-1,{jet:true});
    advanceUntil(game,()=>reachedPortal(game,chapter),150,-1);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('the Tollworks makes the miner use the crate and launch in ball form before recovering the shovel', () => {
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
    advanceUntil(game,()=>p().x<=8.7,650,-1,{vertical:-1},()=>useDigger(game,{x:-1,y:-1},'hands'));
    const crate=game.crates.target(game.player,left,'hands');
    assert.ok(crate && game.crates.grab(crate));
    advanceUntil(game,()=>p().x>=13,150,1,{vertical:-1});
    advanceUntil(game,()=>p().x>=26.32,200,1);
    for(let i=0;i<18;i++) game.step(0);
    assert.equal(game.crateGateOpen,false);
    assert.ok(game.crates.drop(game.player,1));
    advanceUntil(game,()=>game.crateGateOpen,90);
    assert.equal(game.cave.solid[tiles.x+tiles.y*WIDTH],Material.Air);
    advanceUntil(game,()=>p().x>=38,160,1);
    assert.deepEqual([...game.owned],['roll']);
    for(let i=0;i<18;i++) game.step(0);
    game.step(0,{vertical:-1});
    game.step(0);
    game.requestStance('roll');
    game.step(0,{vertical:-1});
    assert.ok(game.rolling);
    advanceUntil(game,()=>p().x>=50 && !game.grounded && game.player.linvel().y>1,150,1);
    advanceUntil(game,()=>p().x>=65 && game.grounded,150,1);
    assert.ok(game.rolling);
    game.requestStance('stand');
    advanceUntil(game,()=>game.owned.has('shovel'),160,1);
    assert.ok(!game.rolling);
    assert.deepEqual([...game.owned],['roll','shovel']);
    advanceUntil(game,()=>reachedPortal(game,chapter),250,1,{},()=>{
      useDigger(game,right,'shovel');
      useDigger(game,{x:1,y:1},'shovel');
    });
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
    advanceUntil(game,()=>p().x>=44.3,380,1,{swim:true});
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

test('the Wizard’s Lock can be cleared with three hook climbs and cuts through both obsidian seals', () => {
  const chapter=chapterNamed('The Wizard’s Lock',['shovel','roll','spin']);
  const game=new Game(undefined,chapter.level);
  const p=()=>game.player.translation(),diagonal={x:1,y:1};
  const reel={grappleReel:1},drill={drill:true,drillAim:right};
  try {
    assert.equal(game.owned.has('grapple'),false);
    advanceUntil(game,()=>p().x>=18.5,120,1);
    assert.ok(game.owned.has('grapple'));
    game.useGrapple(diagonal);
    advanceUntil(game,()=>p().x>=27.5 && p().y>=28,150,1,reel);
    assert.ok(game.grapple.attached);
    game.jump();
    advanceUntil(game,()=>p().x>=37.5,160,1);
    assert.ok(game.owned.has('drill'));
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
    advanceUntil(game,()=>reachedPortal(game,chapter),230,1,drill);
    assert.ok(game.cave.mined>=12);
    assert.equal(game.hearts,3);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});
