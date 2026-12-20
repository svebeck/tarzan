import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {atStoryPortal,storyChapter} from '../src/story.ts';

await RAPIER.init();

test('all 33 keyed exits have a physical door on their approach',()=>{
  const exits=debugMaps().filter(map=>map.id!==null)
    .map(map=>storyChapter(map.id,map.gear)).filter(chapter=>chapter.level.keyDoor);
  assert.equal(exits.length,33);
  for(const chapter of exits) {
    const {layout,keyDoor}=chapter.level, direction=Math.sign(chapter.portal.x-keyDoor.x);
    const spawn={x:keyDoor.x-direction*1.35,y:keyDoor.y+.81};
    // Isolate each authored entrance from the rest of that level's puzzle.
    const game=new Game(undefined,{layout,spawn,keyDoor,pickups:[],crates:[],startingGear:[]});
    try {
      for(let i=0;i<30;i++)game.step(direction);
      assert.equal(game.keyRequiredAt,game.keyDoor,chapter.name);
      assert.ok(direction*(game.player.translation().x-keyDoor.x)<0,chapter.name);
      assert.ok(!atStoryPortal(chapter,game.player.translation()),chapter.name);
      game.hasKey=true;
      for(let i=0;i<90&&!atStoryPortal(chapter,game.player.translation());i++)game.step(direction);
      assert.ok(game.keyDoor.unlocked && !game.keyRequiredAt,chapter.name);
      assert.equal(game.keysCarried,0,chapter.name);
      assert.ok(atStoryPortal(chapter,game.player.translation()),chapter.name);
    } finally { game.dispose(); }
  }
});
