import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { Material, WIDTH } from '../src/cave.ts';
import { BURIED_STEPS_CHAPTER, COTTAGE_LEFT_X, COTTAGE_X, INTRO_QUIET_SECONDS, LAST_CHAPTER, STORY_ORDER, SURFACE_Y, completeStoryMap, formatMapTime, introLineAt, newStorySave, nextStoryChapter, readStorySave, storyChapter, storyPortalReady, storyResults } from '../src/story.ts';

await RAPIER.init();

const right={x:1,y:0};
function reachedPortal(game,chapter) {
  const {x,y}=game.player.translation();
  return Math.hypot(x-chapter.portal.x,y-chapter.portal.y)<.91;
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
  assert.deepEqual(readStorySave('{"chapter":2}'),{chapter:2,introSeen:true,shovelUnlocked:false,elapsedMs:0,mapTimes:{}});
  assert.deepEqual(readStorySave('{"chapter":2,"shovelUnlocked":true}'),{chapter:2,introSeen:true,shovelUnlocked:true,elapsedMs:0,mapTimes:{}});
  assert.deepEqual(storyChapter(0).level.pickups,[]);
  assert.equal(storyChapter(1).level.startingGear.includes('shovel'),false);
  assert.deepEqual(storyChapter(1).level.pickups.map(pickup=>pickup.kind),['pickaxe']);
  assert.deepEqual(storyChapter(2).level.pickups.map(pickup=>pickup.kind),['shovel']);
  assert.equal(nextStoryChapter(2),BURIED_STEPS_CHAPTER);
  let chapter=BURIED_STEPS_CHAPTER;
  for(const name of ['The Long Seam','The Drowned Grotto','The Ember Crossing','The Troll Den']) {
    chapter=nextStoryChapter(chapter);
    assert.equal(storyChapter(chapter).name,name);
  }
  assert.equal(chapter,3);
  assert.equal(nextStoryChapter(LAST_CHAPTER),undefined);
  assert.equal(readStorySave(JSON.stringify({chapter:BURIED_STEPS_CHAPTER})).chapter,BURIED_STEPS_CHAPTER);
  for(const index of STORY_ORDER) {
    const {level}=storyChapter(index,true);
    assert.ok(level.startingGear.includes('shovel'));
    assert.equal(level.pickups.some(pickup=>pickup.kind==='shovel'),false);
  }
  assert.equal(readStorySave('{"chapter":99}'),null);
  assert.equal(readStorySave('{'),null);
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
  assert.deepEqual(result.splits.map(split=>split.duration),[12500,25000,37500,50000,62500,75000,87500,100000]);
  assert.equal(result.complete,true);
  assert.equal(formatMapTime(result.total),'7:30.0');

  const partial=readStorySave('{"chapter":4,"elapsedMs":-100,"mapTimes":{"3":4200,"5":-10,"99":2000}}');
  assert.equal(partial.elapsedMs,0);
  assert.deepEqual(storyResults(partial),{splits:[{name:'The Troll Den',duration:4200}],total:4200,complete:false});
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
  const chapter=storyChapter(2),game=new Game(undefined,chapter.level);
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
  const chapter=storyChapter(BURIED_STEPS_CHAPTER),game=new Game(undefined,chapter.level);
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

test('the Troll Den hook reaches the final portal above the ledge', () => {
  const chapter=storyChapter(3),game=new Game(undefined,chapter.level);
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

test('the Long Seam can be cleared by mining and fighting the spider with the starting pickaxe', () => {
  const chapter=storyChapter(nextStoryChapter(BURIED_STEPS_CHAPTER));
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
  const chapter=storyChapter(nextStoryChapter(nextStoryChapter(BURIED_STEPS_CHAPTER)));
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
  const chapter=storyChapter(STORY_ORDER[STORY_ORDER.indexOf(3)-1]);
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
