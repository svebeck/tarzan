import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { debugMaps, debugStart } from '../src/debug-maps.ts';
import { LAST_CHAPTER, STORY_ORDER, hasStoryIntro, storyChapter, storyChapterName } from '../src/story.ts';

await RAPIER.init();
const maps=debugMaps();
const named=name=>maps.find(m=>m.name===name);

test('debug starts cover the campaign in display order, the epilogue and Sandbox',()=>{
  assert.deepEqual(maps.map(m=>m.id),[...STORY_ORDER,null]);
  assert.equal(debugStart(named('Sandbox')),null);
  for(const [index,id] of STORY_ORDER.entries()) {
    const map=maps[index], save=debugStart(map);
    assert.equal(map.name,storyChapterName(id));
    assert.equal(map.number,id===LAST_CHAPTER ? 'End' : String(index+1).padStart(2,'0'));
    assert.equal(save.chapter,id);
    assert.equal(save.introSeen,!hasStoryIntro(id));
    const chapter=storyChapter(id,save.gear,!save.introSeen);
    const game=new Game(undefined,chapter.level);
    try {
      game.step(0);
      assert.ok(!game.dead,map.name);
    } finally { game.dispose(); }
  }
});

test('debug inventories respect earlier rewards, the drill carrier and story gear losses',()=>{
  assert.deepEqual(named('The Sluice').gear,['pickaxe']);
  assert.deepEqual(named('The Buried Steps').gear,['pickaxe']);
  assert.deepEqual(named('The Long Seam').gear,['pickaxe','shovel']);
  assert.ok(named('The Tollworks').gear.includes('jet'));
  assert.deepEqual(named('The Twin Sluices').gear,['roll','shovel']);
  assert.ok(!named('The Wizard’s Lock').gear.includes('drill'));
  assert.ok(named('Whitecap Pass').gear.includes('drill'));
  assert.deepEqual(named('Gale Ridge').gear,[]);
  assert.deepEqual(named('The Gatehouse').gear,[]);
  assert.deepEqual(named('The Shattered Armoury').gear,['shovel']);
  assert.deepEqual(named('The Old Throne Room').gear,['shovel','pickaxe']);
  assert.deepEqual(named('The Hollow Keep').gear,['shovel','pickaxe','spin']);
});

test('restarting a debug map discards its inventory changes and split times',()=>{
  const map=named('The Shattered Armoury');
  const first=debugStart(map);
  first.gear.push('pickaxe');
  first.mapTimes[map.id]=1234;
  first.elapsedMs=500;
  const restart=debugStart(map);
  assert.deepEqual(restart.gear,['shovel']);
  assert.deepEqual(restart.mapTimes,{});
  assert.equal(restart.elapsedMs,0);
});
