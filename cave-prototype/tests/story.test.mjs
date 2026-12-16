import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { Material, WIDTH } from '../src/cave.ts';
import { COTTAGE_LEFT_X, COTTAGE_X, INTRO_QUIET_SECONDS, LAST_CHAPTER, SURFACE_Y, introLineAt, readStorySave, storyChapter, storyPortalReady } from '../src/story.ts';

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
  assert.deepEqual(readStorySave('{"chapter":2}'),{chapter:2,introSeen:true,shovelUnlocked:false});
  assert.deepEqual(readStorySave('{"chapter":2,"shovelUnlocked":true}'),{chapter:2,introSeen:true,shovelUnlocked:true});
  assert.equal(storyChapter(1).level.startingGear.includes('shovel'),false);
  assert.ok(storyChapter(1).level.pickups.some(pickup=>pickup.kind==='shovel'));
  for(let index=0;index<=LAST_CHAPTER;index++) {
    const {level}=storyChapter(index,true);
    assert.ok(level.startingGear.includes('shovel'));
    assert.equal(level.pickups.some(pickup=>pickup.kind==='shovel'),false);
  }
  assert.equal(readStorySave('{"chapter":99}'),null);
  assert.equal(readStorySave('{'),null);
});

test('the Burrow can be cleared with the pickaxe found at the start', () => {
  const chapter=storyChapter(1),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<400 && !reachedPortal(game,chapter);i++) {
      if(game.owned.has('pickaxe')) digAhead(game);
      game.step(1);
    }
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
    for(let i=0;i<280 && !game.owned.has('shovel');i++) game.step(1);
    assert.ok(game.owned.has('shovel'));
    assert.equal(game.digTarget(0,-1,'shovel',true),null);
    for(let i=0;i<45 && game.player.translation().x<COTTAGE_X+8;i++) game.step(1);
    const soil=game.digTarget(0,-1,'shovel',true);
    assert.ok(soil && game.dig(soil.x,soil.y,'shovel',{x:0,y:-1},true));
    assert.equal(game.cave.solid[soil.x+soil.y*WIDTH],Material.Air);
  } finally { game.dispose(); }
});

test('opening the Sluice floods the lava basin and lets the miner reach its portal', () => {
  const chapter=storyChapter(2),game=new Game(undefined,chapter.level);
  try {
    for(let i=0;i<145;i++) game.step(1);
    assert.equal(game.cave.cooled,0);
    for(let i=0;i<400 && !reachedPortal(game,chapter);i++) {
      digAhead(game);
      game.step(1,{swim:game.player.translation().x>19});
    }
    assert.ok(storyPortalReady(2,true,game.cave.cooled));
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
