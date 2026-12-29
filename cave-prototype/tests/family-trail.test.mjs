import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {FamilyTrail,call,reply,taps} from '../src/family-trail.ts';
import {HeroDialogue} from '../src/hero-dialogue.ts';
import {FROSTFANG_CHAPTER,PORTAL_PACK_OFFSETS,PORTAL_PACK_SECONDS,STORY_ORDER,completeStoryMap,familyEscapeTime,newStorySave,portalPackInView,readStorySave,storyChapter,storyLevelNumber} from '../src/story.ts';
import {frostfangIntroSeconds,sledArrival,sledLaunch,sledRest} from '../src/story-sled.ts';
import {WIDTH,Material} from '../src/generator.ts';

await RAPIER.init();

function scene(chapter,save={...newStorySave(),chapter}){
  const trail=new FamilyTrail(save);
  const sounds=[],lines=[];
  const tick=(game={},p={},dt=.1,intro=null,view)=>trail.tick(game,p,dt,intro,s=>sounds.push(s),s=>lines.push(s),view);
  return {trail,save,sounds,lines,tick};
}

test('incidental scenes leave the portal chases, ambush, court and rescue intact',()=>{
  const seen=STORY_ORDER.flatMap(id=>{
    const {kind}=scene(id).trail;
    return kind ? [[storyLevelNumber(id),kind]] : [];
  });
  assert.deepEqual(seen,[
    [1,'morning'],[25,'sled'],[48,'briars'],[58,'jar'],
    [68,'bridge'],[81,'puppet'],[94,'sneeze'],[103,'pool'],[115,'boat'],
    [128,'chart'],[147,'pipes'],[0,'home']
  ]);
});

test('two quick calls and an answer stay in sync at the cottage',()=>{
  for(const id of [0,4]){
    const {tick,sounds,lines,trail}=scene(id);
    for(const t of taps){
      tick({}, {x:1},t+.06-Math.max(0,trail.elapsed),id===0?t+.06:null);
      assert.ok((t===taps[2]?reply:call)(trail.elapsed)>.99);
      if(id===4)assert.equal(trail.answering>.99,t===taps[2]);
    }
    tick({}, {},5,id===0?6:null);
    tick({}, {},5);
    assert.deepEqual(sounds,Array(3).fill('familyKnock'));
    assert.deepEqual(lines,[]);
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
  assert.equal(boat.trail.elapsed,-1);
  assert.deepEqual(boat.sounds,[]);
});

test('the Crown Relay party walks the real bridge, climbs and rides the cable out of view',()=>{
  const {tick,trail,save}=scene(40);
  const game=new Game(undefined,storyChapter(40).level);
  const motions=new Set(),view={x:41,y:44,halfWidth:14,halfHeight:9};
  try {
    game.step(0);
    tick(game,undefined,1/60,null,{...view,x:13});
    assert.equal(trail.elapsed,-1);
    assert.ok(trail.escapeActors.every(a=>a.y===43));
    for(let i=0;i<720&&!save.familySeen;i++) {
      game.step(0);
      tick(game,undefined,1/60,null,view);
      for(const actor of trail.escapeActors)motions.add(actor.motion);
    }
    assert.ok(motions.has('walk') && motions.has('climb') && motions.has('cable'));
    assert.equal(save.familySeen,true);
    assert.equal(trail.escapeActors.length,0);
    assert.equal(game.cave.solid[41+42*WIDTH],Material.Wood);
  } finally { game.dispose(); }
});

test('Thorn Ferry launches on sight, calls once and clears the escape raft beyond the camera',t=>{
  const {tick,trail,sounds,save}=scene(142);
  const g=new Game(undefined,storyChapter(142).level);
  t.after(()=>g.dispose());
  const [ours,theirs]=g.river.pads;
  const view={x:18,y:27,halfWidth:8,halfHeight:7};
  const frame=()=>tick(g,view,1/60,null,view);
  frame();
  assert.equal(trail.elapsed,-1);
  const start=theirs.x;
  assert.ok(start>ours.x+ours.width);
  view.x=21;
  frame();
  assert.ok(trail.watchingRaft);
  const lines=new Set();
  for(let i=0;i<850&&!save.familySeen;i++){
    frame();
    if(trail.raftLine)lines.add(trail.raftLine.text);
    for(const actor of trail.escapeActors)if(actor.motion==='deck'){
      assert.ok(Math.abs(actor.x-theirs.x)<theirs.width/2);
      assert.equal(actor.y,theirs.y);
    }
    if(i===90)assert.ok(theirs.x>start && trail.watchingRaft);
  }
  assert.deepEqual([...lines],['Dad! Help!','Ha ha ha!']);
  assert.deepEqual(sounds,['childCry','wizardLaugh']);
  assert.ok(save.familySeen && !trail.watchingRaft);
  assert.equal(ours.x,23);
  assert.equal(g.river.stage,0);
  assert.ok(theirs.x-theirs.width/2>view.x+view.halfWidth);
  assert.equal(theirs.hearts,0);
  assert.ok(ours.hearts);
  const resumed=scene(142,readStorySave(JSON.stringify(save)));
  const restored=new Game(undefined,storyChapter(142).level);
  t.after(()=>restored.dispose());
  resumed.tick(restored,view,1/60,null,view);
  assert.equal(restored.river.escapeRaft.hearts,0);
  assert.equal(resumed.trail.escapeActors.length,0);
  assert.ok(!resumed.trail.watchingRaft);
});

test('the rival skiff sails and remains moored while the player still has a separate raft',()=>{
  const {tick,trail,save}=scene(202);
  const game=new Game(undefined,storyChapter(202).level);
  const island=game.island,playerRaft=island.pads[0],skiff=island.escapeRaft;
  const untouched={x:playerRaft.x,y:playerRaft.y};
  const view={x:37,y:39,halfWidth:14,halfHeight:9};
  try {
    tick(game,undefined,1/60,null,view);
    assert.ok(island.escapeSailing && trail.escapeActors.every(a=>a.y===skiff.y));
    assert.ok(!save.familySeen);
    let splash=false;
    for(let i=0;i<1000&&!save.familySeen;i++) {
      game.step(0);
      splash||=island.escapeSplash;
      tick(game,undefined,1/60,null,view);
    }
    assert.ok(splash && island.escapeMoored && save.familySeen);
    assert.equal(trail.escapeActors.length,0);
    assert.ok(skiff.hearts>0 && skiff.x>73 && skiff.y<26);
    assert.deepEqual({x:playerRaft.x,y:playerRaft.y},untouched);
    assert.equal(island.open,false);
    game.player.setTranslation({x:skiff.x,y:skiff.y+game.footOffset+.1},true);
    for(let i=0;i<18;i++)game.step(0);
    assert.ok(game.grounded && Math.abs(game.player.translation().y-game.footOffset-skiff.y)<.13);
    const resumed=scene(202,readStorySave(JSON.stringify(save)));
    const resumedGame=new Game(undefined,storyChapter(202).level);
    try {
      resumed.tick(resumedGame,undefined,1/60,null,view);
      assert.equal(resumedGame.island.escapeRaft.x,skiff.x);
      assert.equal(resumed.trail.escapeActors.length,0);
    } finally { resumedGame.dispose(); }
  } finally { game.dispose(); }
});

test('Frostfang departure starts with the scripted intro even if the player camera is elsewhere',()=>{
  const {tick,trail,save}=scene(FROSTFANG_CHAPTER);
  const game=new Game(undefined,storyChapter(FROSTFANG_CHAPTER).level);
  const view={x:7,y:40,halfWidth:8,halfHeight:5};
  const terrain=game.cave.solid.slice();
  try {
    game.step(0);
    game.storySled.playIntro(game.physics,0);
    tick(game,undefined,1/60,0,view);
    assert.equal(trail.elapsed,0);
    assert.equal(trail.escapeActors.length,6);
    assert.ok(trail.escapeActors.every(a=>a.motion==='deck' && a.x>view.x+view.halfWidth));
    const observed=new Set();
    for(let i=1;i<720&&!save.familySeen;i++){
      const time=i/60;
      game.step(0);
      if(time<frostfangIntroSeconds)game.storySled.playIntro(game.physics,time);
      tick(game,undefined,1/60,time<frostfangIntroSeconds?time:null,view);
      if(time<sledLaunch)assert.equal(game.storySled.x,17.8);
      if(time<sledArrival && time>=sledLaunch+.45)assert.ok(game.storySled.x>17.8 && game.storySled.y<35.12);
      for(const actor of trail.escapeActors)observed.add(actor.motion);
    }
    for(const motion of ['deck','jump','swim','walk'])assert.ok(observed.has(motion),motion);
    assert.equal(save.familySeen,true);
    assert.deepEqual(game.cave.solid,terrain);
    const sled=game.storySled;
    assert.ok(sled.parked && sled.hearts>0 && sled.x===sledRest);
    for(const monster of game.monsters)monster.hearts=0;
    game.player.setTranslation({x:sled.x,y:sled.y+game.footOffset+.1},true);
    game.player.setLinvel({x:0,y:0},true);
    for(let i=0;i<18;i++)game.step(0);
    assert.ok(game.grounded && Math.abs(game.player.translation().y-game.footOffset-sled.y)<.06);
  } finally { game.dispose(); }
});

test('Frostfang replays the new intro for older saves and parks the sled for completed ones',()=>{
  const old={...newStorySave(),chapter:FROSTFANG_CHAPTER,introSeen:true,familySeen:true,gear:['pickaxe'],equippedTool:'pickaxe'};
  const fresh=readStorySave(JSON.stringify(old));
  assert.equal(fresh.introSeen,false);
  assert.equal(fresh.familySeen,undefined);
  assert.deepEqual(fresh.gear,['pickaxe']);
  const resumed=scene(FROSTFANG_CHAPTER,readStorySave(JSON.stringify({...old,frostfangIntroSeen:true})));
  const game=new Game(undefined,storyChapter(FROSTFANG_CHAPTER).level);
  try {
    assert.equal(resumed.save.introSeen,true);
    resumed.tick(game,undefined,1/60,null,{x:6,y:40,halfWidth:8,halfHeight:5});
    assert.equal(resumed.trail.escapeActors.length,0);
    assert.equal(game.storySled.x,sledRest);
    assert.ok(!Object.hasOwn(completeStoryMap(resumed.save),'frostfangIntroSeen'));
  } finally { game.dispose(); }
});

test('Night Watch uses the portal escape on the upper deck and stages no encounter at the lookout',()=>{
  const chapter=storyChapter(167);
  assert.deepEqual(chapter.portalEscape,{kind:'pack',family:true});
  const {tick,trail}=scene(167);
  const game=new Game(undefined,chapter.level);
  try {
    const {portal}=chapter;
    assert.equal(portalPackInView(portal,55,34,14,9),false);
    assert.equal(portalPackInView(portal,85,46,5,5),true);
    const floor=portal.y+PORTAL_PACK_OFFSETS.floor;
    for(let x=portal.x+PORTAL_PACK_OFFSETS.wizard;x<portal.x;x+=.5){
      assert.equal(game.cave.solid[Math.floor(x)+(Math.round(floor)-1)*WIDTH],Material.Wood);
    }
    tick(game,{x:55,y:34},2,null,{x:55,y:34,halfWidth:14,halfHeight:9});
    assert.equal(trail.escapeActors.length,0);
  } finally { game.dispose(); }
});

test('the Sphinx escape holds the shot until the last troll vanishes and never replays',t=>{
  for(const halfWidth of [3.5,14]){
    const g=new Game(undefined,storyChapter(185).level);
    t.after(()=>g.dispose());
    const {tick,trail,save,sounds}=scene(185);
    const p={x:78,y:halfWidth<4?33:31};
    const view={x:76,y:31,halfWidth,halfHeight:6};
    tick(g,{x:72,y:31},1/60,null,view);
    assert.equal(trail.escapeActors.length,0);
    tick(g,p,1/60,null,view);
    assert.ok(trail.watchingSphinx);
    assert.equal(trail.escapeActors.length,6);
    let warped=0;
    for(let i=0;i<120 && trail.watchingSphinx;i++){
      for(const actor of trail.escapeActors)assert.ok(actor.x>p.x+2);
      if(trail.escapeActors.length)warped=trail.escapeActors.filter(a=>a.finished).length;
      tick(g,p,1/60,null,view);
    }
    assert.equal(warped,6);
    assert.equal(trail.watchingSphinx,false);
    assert.equal(save.familySeen,true);
    assert.equal(sounds.filter(s=>s==='portalWarp').length,1);
    tick(g,p,1/60,null,view);
    assert.equal(trail.escapeActors.length,0);
  }
});

test('the oasis party is seen on the far bank and leaves the player and pool alone',()=>{
  const {tick,trail,save,sounds}=scene(244);
  const game=new Game(undefined,storyChapter(244).level);
  const view={x:58,y:25,halfWidth:8,halfHeight:6};
  try {
    game.player.setTranslation({x:58.3,y:25.5},true);
    const player=game.player.translation();
    const hearts=game.hearts;
    tick(game,player,1/60,null,{...view,x:52});
    assert.equal(trail.elapsed,-1);
    tick(game,player,1/60,null,view);
    assert.ok(trail.elapsed>=0);
    assert.ok(trail.escapeActors.every(actor=>actor.x>64));
    for(let i=0;i<420&&!save.familySeen;i++)tick(game,player,1/60,null,view);
    assert.equal(save.familySeen,true);
    assert.equal(trail.escapeActors.length,0);
    assert.deepEqual(game.player.translation(),player);
    assert.equal(game.hearts,hearts);
    assert.deepEqual(sounds,[]);
  } finally { game.dispose(); }
});

test('Frozen Beacon stages a single portal escape on solid ice ahead of a fast flyer',()=>{
  const {portal,portalEscape,level}=storyChapter(126);
  assert.deepEqual(portalEscape,{kind:'pack',family:true});
  assert.equal(scene(126).trail.kind,undefined);
  const floor=Math.round(portal.y+PORTAL_PACK_OFFSETS.floor);
  for(let x=Math.floor(portal.x+PORTAL_PACK_OFFSETS.wizard);x<=portal.x;x++){
    assert.equal(level.layout.solid[x+(floor-1)*WIDTH],Material.Ice);
    assert.equal(level.layout.solid[x+floor*WIDTH],Material.Air);
  }
  assert.ok(portalPackInView(portal,77,39,9,6));
  let t=0;
  for(let distance=15;distance>=3;distance-=.25)t=familyEscapeTime(t,1/60,distance);
  assert.equal(t,PORTAL_PACK_SECONDS);
  assert.equal(familyEscapeTime(t,1/60,20),t);
});

for(const [id,x,y,motions,cue,signal] of [
  [142,23,26,['deck']],
  [185,80,31,['walk']],
  [244,58,25,['swim','jump','walk']],
  [231,79,27,['walk'],'pipes','familyKnock'],
]) test(storyChapter(id).name+' party follows the level route and leaves the supports in place',()=>{
  const {tick,trail,save,lines,sounds}=scene(id);
  const game=new Game(undefined,storyChapter(id).level);
  const view={x,y,halfWidth:14,halfHeight:9};
  const observed=new Set();
  const before=game.cave.solid.slice();
  try {
    game.step(0);
    tick(game,{x,y},1/60,null,{...view,x:0});
    assert.equal(trail.elapsed,-1);
    if(id===142)game.river.stage=1;
    if(id===231)game.castle.doors[0].taken=true;
    for(let i=0;i<1000&&!save.familySeen;i++) {
      game.step(0);
      const camera=i>810 ? {...view,x:5} : view;
      tick(game,{x,y},1/60,null,camera);
      for(const actor of trail.escapeActors)observed.add(actor.motion);
    }
    for(const motion of motions)assert.ok(observed.has(motion),motion);
    assert.equal(save.familySeen,true);
    assert.equal(trail.escapeActors.length,0);
    assert.deepEqual(game.cave.solid,before);
    if(id===142)assert.ok(game.river.pads[0].hearts>0 && !game.river.open);
    assert.deepEqual(lines,cue?[cue]:[]);
    if(signal)assert.equal(sounds.filter(sound=>sound===signal).length,3);
  } finally { game.dispose(); }
});

test('the firefly key and pirate chart trigger their clues in the real levels',()=>{
  for(const [id,cue] of [[151,'jar'],[215,'chart']]){
    const {tick,trail,lines,save}=scene(id);
    const g=new Game(undefined,storyChapter(id).level);
    try{
      function step(){
        g.step(0);
        tick(g,g.player.translation());
      }
      if(id===215)g.player.setTranslation({x:39,y:25},true);
      step();
      assert.equal(trail.elapsed,-1,cue);
      if(id===151)g.player.setTranslation(g.key,true);
      if(id===215)g.monsters[0].hearts=0;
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
