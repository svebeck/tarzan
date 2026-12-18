import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {FamilyTrail,call,reply,taps} from '../src/family-trail.ts';
import {HeroDialogue} from '../src/hero-dialogue.ts';
import {STORY_ORDER,completeStoryMap,newStorySave,readStorySave,storyChapter,storyLevelNumber} from '../src/story.ts';

await RAPIER.init();

function scene(chapter,save={...newStorySave(),chapter}){
  const trail=new FamilyTrail(save);
  const sounds=[],lines=[];
  const tick=(game={},p={},dt=.1,intro=null)=>trail.tick(game,p,dt,intro,s=>sounds.push(s),s=>lines.push(s));
  return {trail,save,sounds,lines,tick};
}

test('the eleven additions leave the original chases, ambush, court and rescue intact',()=>{
  const seen=STORY_ORDER.flatMap(id=>{
    const {kind}=scene(id).trail;
    return kind ? [[storyLevelNumber(id),kind]] : [];
  });
  assert.deepEqual(seen,[
    [1,'morning'],[25,'sled'],[35,'beacon'],[48,'briars'],[58,'jar'],
    [68,'bridge'],[81,'puppet'],[94,'sneeze'],[104,'pool'],[116,'boat'],
    [129,'chart'],[148,'pipes'],[0,'home']
  ]);
});

test('two quick calls and an answer stay in sync at home, at the mirrors and in the prison',()=>{
  const ready={alpine:{open:true},castle:{doors:[{taken:true}]}};
  for(const id of [0,4,126,231]){
    const {tick,sounds,lines,trail}=scene(id);
    for(const t of taps){
      tick(ready,{x:1},t+.06-Math.max(0,trail.elapsed),id===0?t+.06:null);
      assert.ok((t===taps[2]?reply:call)(trail.elapsed)>.99);
      if(id===4||id===231)assert.equal(trail.answering>.99,t===taps[2]);
    }
    tick(ready,{},5,id===0?6:null);
    tick(ready,{},5);
    assert.deepEqual(sounds,Array(3).fill(id===126?'hookPlink':'familyKnock'));
    assert.deepEqual(lines,id===126?['beacon']:id===231?['pipes']:[]);
  }
});

test('skip, pause and death do not start or leave a frozen signal',()=>{
  const morning=scene(0);
  morning.tick({}, {},.1,.61);
  morning.tick();
  assert.equal(morning.trail.elapsed,4);
  assert.deepEqual(morning.sounds,['familyKnock']);
  const boat=scene(202);
  boat.tick({}, {},0);
  boat.tick({dead:true});
  assert.equal(boat.trail.elapsed,-1);
  boat.tick();boat.tick({dead:true},{},2);
  assert.equal(boat.trail.elapsed,.1);
  assert.deepEqual(boat.sounds,[]);
});

test('the travelling party waits for the mooring, high deck, nose exit and first spring',()=>{
  for(const [id,before,after] of [
    [142,{x:10.5},{x:11}], [167,{x:50,y:26},{x:50,y:35}],
    [185,{x:73,y:31},{x:76.5,y:31}], [244,{x:32,y:26},{x:36,y:26}]
  ]){
    const {tick,trail}=scene(id);
    tick({inWater:true},before);
    if(id===244)tick({inWater:false},after);
    assert.equal(trail.elapsed,-1);
    tick({inWater:true},after);
    assert.equal(trail.origin,after.x);
    assert.ok(trail.elapsed>0);
  }
});

test('mirrors, firefly key, pirate chart and balcony key trigger clues in the real levels',()=>{
  for(const [id,cue] of [[126,'beacon'],[151,'jar'],[215,'chart'],[231,'pipes']]){
    const {tick,trail,lines,save}=scene(id);
    const g=new Game(undefined,storyChapter(id).level);
    try{
      function step(){
        g.step(0);
        tick(g,g.player.translation());
      }
      if(id===126)g.alpine.snowball({x:29.5,y:35});
      if(id===215)g.player.setTranslation({x:39,y:25},true);
      step();
      assert.equal(trail.elapsed,-1,cue);
      if(id===126)g.alpine.snowball({x:64.5,y:35});
      if(id===151)g.player.setTranslation(g.key,true);
      if(id===215)g.monsters[0].hearts=0;
      if(id===231){
        const door=g.castle.doors[0];
        g.player.setTranslation({x:door.key,y:door.keyY},true);
      }
      step();
      assert.equal(save.familySeen,true,cue);
      tick(g,g.player.translation(),5);
      assert.deepEqual(lines,[cue]);
      assert.equal(new Set(['hearthkeeper','wayfarer','tinkerer'].map(name=>{
        const d=new HeroDialogue();d.character=name;d.say(cue);return d.text;
      })).size,3);
    }finally{g.dispose();}
  }
});

test('Continue suppresses repeat dialogue, restores the clue after recovery and clears it on advance',()=>{
  const first=scene(215);
  first.tick({island:{open:true}},{x:39},2);
  const save=readStorySave(JSON.stringify(first.save));
  const resumed=scene(215,save);
  resumed.tick({island:{open:false}});
  assert.equal(resumed.trail.elapsed,-1);
  resumed.tick({island:{open:true}});
  assert.equal(resumed.trail.elapsed,4);
  assert.deepEqual(resumed.sounds,[]);
  assert.deepEqual(resumed.lines,[]);
  const next=completeStoryMap(save);
  assert.ok(!Object.hasOwn(next,'familySeen'));
  assert.deepEqual(readStorySave(JSON.stringify(next)),next);
});
