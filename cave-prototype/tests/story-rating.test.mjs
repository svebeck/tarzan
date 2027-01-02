import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {bonusLevels} from '../src/bonus-levels.ts';
import {STORY_ORDER,completeStoryMap,newStorySave,readStorySave,storyChapter,storyResults} from '../src/story.ts';
import {awards,levelBest,rateLevel,recordClear,starTimes,targets} from '../src/story-rating.ts';

await RAPIER.init();
const reload=save=>readStorySave(JSON.stringify(save));

test('every timed Story and bonus level has two attainable star thresholds at stopwatch precision',()=>{
  const stages=[...STORY_ORDER.slice(0,-1),...bonusLevels.map(b=>b.id)];
  assert.equal(Object.keys(targets).length,stages.length);
  for(const id of stages){
    const {two,three}=starTimes(id);
    assert.ok(two>three && three>0,String(id));
    assert.equal(rateLevel(id,three+99).stars,3);
    assert.equal(rateLevel(id,three+100).stars,2);
    assert.equal(rateLevel(id,two).stars,2);
    assert.equal(rateLevel(id,two+100,5000).stars,1);
  }
});

test('bonus points survive a save, stop at the portal, and cannot buy time stars',()=>{
  const start=reload({...newStorySave(),elapsedMs:65000,bonusPoints:awards.pickup+awards.kill});
  const next=reload(completeStoryMap(start));
  assert.deepEqual(levelBest(next,0),{ms:65000,stars:1,score:1300});
  assert.equal(next.bonusPoints,undefined);
  assert.equal(levelBest(next,1),undefined);
  assert.equal(reload({...next,bonusPoints:-50}).bonusPoints,undefined);
});

test('legacy saves earn stars and replays preserve independent bests and campaign time',()=>{
  const save=reload({...newStorySave(),chapter:1,mapTimes:{0:20000}});
  assert.deepEqual(levelBest(save,0),{ms:20000,stars:2,score:2000});
  save.records=recordClear(save,0,rateLevel(0,10000));
  save.records=recordClear(save,0,rateLevel(0,20000,1200));
  save.records=recordClear(save,0,rateLevel(0,60000));
  assert.deepEqual(levelBest(reload(save),0),{ms:10000,stars:3,score:3200});
  assert.equal(storyResults(save).total,20000);
  const branch=completeStoryMap({...save,chapter:13,elapsedMs:11000},true);
  const exit=reload(completeStoryMap({...branch,elapsedMs:21000,bonusPoints:100}));
  assert.equal(levelBest(exit,1001).score,3100);
  assert.equal(levelBest(exit,3),undefined);
});

test('score only confirmed gear, keys, collected drops and lethal hits',t=>{
  const {level}=storyChapter(1,[]);
  level.pickups=[{kind:'shovel',...level.spawn}];
  level.key={...level.spawn};
  level.patrols=[{x:level.spawn.x+5,y:level.spawn.y,kind:'maggot'}];
  const g=new Game(undefined,level);
  t.after(()=>g.dispose());
  const events=[];
  g.rewards.onScore=kind=>events.push(kind);
  for(let i=0;i<5;i++)g.step(0);
  assert.deepEqual(events,['pickup','pickup']);
  const enemy=g.monsters[0];
  enemy.hearts=1;
  assert.ok(g.damageMonster(enemy,1,'pickaxe'));
  g.damageMonster(enemy,1,'pickaxe');
  assert.deepEqual(events,['pickup','pickup','kill']);
  g.hearts=1;
  const p=g.player.translation();
  g.rewards.drops.push({...p,age:1,vy:0,bounced:true});
  g.rewards.step(g,p,1/60);
  assert.deepEqual(events,['pickup','pickup','kill','pickup']);
});
