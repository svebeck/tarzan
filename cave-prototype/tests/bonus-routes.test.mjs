import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { debugMaps } from '../src/debug-maps.ts';
import { bonusLevels, bonusFrom, bonusById } from '../src/bonus-levels.ts';
import { atSecretPortal, atStoryPortal, completeStoryMap, storyChapter, newStorySave,
  readStorySave, storyResults, STORY_ORDER, LAST_CHAPTER } from '../src/story.ts';
import { availableStops, chapterAction, regionIndex, zoneChapters, zoneBonus } from '../src/atlas.ts';

await RAPIER.init();
const maps=debugMaps();
const reload=save=>readStorySave(JSON.stringify(save));

test('all shortcuts chain in one timed run, reveal map branches and preserve the skipped stages',()=>{
  let save=newStorySave(),count=0,branches=0;
  while(save.chapter!==LAST_CHAPTER){
    const id=save.chapter,region=regionIndex(id),route=bonusFrom(id);
    assert.ok(++count<STORY_ORDER.length);
    if(route){
      assert.equal(zoneBonus(region,save),undefined);
      assert.equal(chapterAction(save,route.id),'Unreached');
      const skip=STORY_ORDER.indexOf(route.exit)-STORY_ORDER.indexOf(id)-1;
      if(id!==13)assert.ok(skip>=3 && skip<=10);
    }
    save=reload(completeStoryMap({...save,elapsedMs:1000},!!route));
    if(route){
      branches++;
      assert.equal(save.chapter,route.id);
      assert.equal(zoneBonus(region,save),route);
      const ids=zoneChapters(region,save);
      const choices=availableStops(save,region).map(i=>ids[i]);
      assert.equal(choices.at(-1),route.id);
      assert.equal(chapterAction(save,route.id),'Continue');
      assert.equal(chapterAction(save,route.exit),'Unreached');
    }
    const played=bonusById(id);
    if(played){
      assert.equal(save.chapter,played.exit);
      assert.equal(regionIndex(save.chapter),region);
      assert.equal(chapterAction(save,id),'Replay');
      const skipped=STORY_ORDER[STORY_ORDER.indexOf(played.source)+1];
      assert.equal(chapterAction(save,skipped),'Play');
      assert.equal(save.mapTimes[skipped],undefined);
      save=reload({...save,sideTimes:{...save.sideTimes,[skipped]:7000}});
      assert.equal(chapterAction(save,skipped),'Replay');
    }
  }
  assert.equal(branches,bonusLevels.length);
  const results=storyResults(save);
  assert.equal(results.complete,true);
  assert.equal(results.total,count*1000);
  assert.equal(results.splits.filter(s=>!s.level).length,branches);
  assert.equal(reload(save).chapter,LAST_CHAPTER);
});

function play(id,route){
  const gear=maps.find(m=>m.id===(bonusById(id)?.source ?? id)).gear;
  const chapter=storyChapter(id,gear);
  const g=new Game(undefined,chapter.level);
  const pos=()=>g.player.translation();
  const arrived=()=>bonusById(id) ? atStoryPortal(chapter,pos()) : atSecretPortal(chapter,pos());
  function run(frames,axis,until=()=>false,action){
    for(let i=0;i<frames && !until(pos()) && !arrived();i++){
      if(action==='jump' && g.grounded)g.jump();
      if(action==='strike')g.strikeMonster({x:axis,y:0},'pickaxe',true);
      if(action?.tool){
        const {x,y,tool}=action;
        const tile=g.digTarget(x,y,tool,true);
        if(tile)g.dig(tile.x,tile.y,tool,{x,y},true);
      }
      g.step(axis,{facing:axis||1,swim:action==='up'||action==='jump',vertical:action==='down'?-1:action==='up'?1:0});
    }
  }
  const right=(x,a)=>run(500,1,p=>p.x>x,a),left=x=>run(500,-1,p=>p.x<x);
  const wait=n=>run(n,0);
  function jump(x){g.jump();if(x>pos().x)right(x);else left(x);wait(36);}
  try{
    wait(5);
    route({g,right,left,wait,jump,run});
    assert.ok(arrived(),chapter.name+JSON.stringify(pos()));
    if(bonusById(id))assert.equal(g.trailLocked,false);
    assert.equal(g.respawns,0);
  }finally{g.dispose();}
}

const dig=(x,y,tool='shovel')=>({x,y,tool});
test('Cracked Glacier: excavate the trough, roll under the shelf and reverse twice in the flume',()=>{
  play(122,({g,right,left,wait,run})=>{
    right(36);wait(22);run(330,0,undefined,dig(0,-1));g.requestStance('roll');left(19);
  });
  play(1002,({g,right,left,wait})=>{
    g.requestStance('roll');right(40);wait(45);left(13);wait(50);right(29);
  });
});
test('Mossback Lagoon: tunnel back underwater and use weighted jumps at the reefs',()=>{
  play(143,({right,run})=>{
    right(30);run(170,0,undefined,'down');run(300,-1,undefined,dig(-1,0));
  });
  play(1003,({right,run})=>{
    right(25);right(32,'jump');right(40);right(46,'jump');right(56.1);run(79,0,undefined,'up');right(62);
  });
});
test('Wolfroot Den: jump above the wolves, cut into the trunk and scale Owlspire',()=>{
  play(31,({right,jump,run})=>{
    right(15.7);jump(21);jump(26);right(38.1);jump(39.1);run(120,1,undefined,dig(1,0,'pickaxe'));
  });
  play(1004,({right,left,jump})=>{
    right(18);jump(22);
    for(const x of [22,23]){left(20.3);jump(15);right(16.7);jump(x);}
    right(28);
  });
});
test('Buried Cistern: reverse below the drain and carry the unburied offering over the step',()=>{
  play(182,({right,run})=>{
    right(34.85,'strike');run(110,0,undefined,'down');run(170,0,undefined,dig(0,-1));run(450,-1,undefined,dig(-1,0));
  });
  play(1005,({g,right,jump,run,wait})=>{
    run(400,1,p=>p.x>14.1,dig(1,0));run(120,0,undefined,dig(1,0));
    run(40,0,undefined,dig(0,-1));wait(60);
    const crate=g.crates.target(g.player,{x:1,y:0},'hands');
    assert.ok(crate && g.crates.grab(crate));
    jump(23);right(25.15);wait(55);
    assert.ok(g.crates.drop(g.player,1));wait(50);
    assert.ok(g.crateOnPlate);jump(29);right(38);
  });
});
