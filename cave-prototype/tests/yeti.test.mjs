import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Material } from '../src/cave.ts';
import { Game } from '../src/game.ts';
import { atStoryPortal, completeStoryMap, LAST_CHAPTER, newStorySave, readStorySave, STORY_ORDER,
  storyChapter, storyPortalReady, SUMMIT_CHAPTER } from '../src/story.ts';

await RAPIER.init();
const right={x:1,y:0};
const gear=['shovel','pickaxe','roll','spin','grapple','jet','drill'];

function summit(t,spawn) {
  const chapter=storyChapter(SUMMIT_CHAPTER,spawn ? gear : []);
  if(spawn) chapter.level.spawn=spawn;
  const game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const pos=()=>game.player.translation();
  function run(ticks,axis=0,input={}) {
    for(let i=0;i<ticks;i++) game.step(axis,input);
  }
  function until(done,ticks=180,axis=1,input={},before=()=>{}) {
    for(let i=0;i<ticks && !done();i++) {
      before();
      game.step(axis,input);
    }
    assert.ok(done(),String(done));
  }
  return {game,chapter,pos,run,until};
}

function fight(game,startX,attack) {
  let target=startX;
  for(let i=0;i<1500 && game.yeti.boss.hearts;i++) {
    if(game.yeti.event==='windup') {
      target=target<84 ? 86.4 : 82.4;
      game.jump();
    }
    const dx=target-game.player.translation().x;
    attack(i);
    game.step(Math.abs(dx)<.35 ? 0 : Math.sign(dx));
  }
  assert.equal(game.yeti.boss.hearts,0);
  assert.equal(game.hearts,3);
  assert.equal(game.respawns,0);
}

test('climb from an empty loadout, dodge between pillars and open the summit portal with hook hits',t=>{
  const {game,chapter,pos,run,until}=summit(t);
  const ready=()=>storyPortalReady(SUMMIT_CHAPTER,true,0,false,game.yeti.boss.hearts===0);
  assert.equal(ready(),false);
  until(()=>pos().x>=18.3,300,1,{},()=>{
    const tool=pos().x<12 ? 'shovel' : 'pickaxe';
    const ahead=game.digTarget(1,0,tool,true);
    const tile=ahead ?? game.digTarget(1,1,tool,true);
    if(tile) game.dig(tile.x,tile.y,tool,ahead ? right : {x:1,y:1},true);
  });
  game.requestStance('roll');
  until(()=>pos().x>=25.6);
  game.requestStance('stand');
  until(()=>pos().x>=32.2 && game.grounded);
  game.jump();
  until(()=>pos().x>=38);
  run(40);

  game.useGrapple({x:.4,y:1});
  until(()=>pos().y>30.1,150,0,{grappleReel:1});
  game.jump();
  until(()=>pos().x>=48);
  run(45);
  until(()=>pos().x>=54.1,110,1,{jet:true});
  until(()=>pos().x>=56.35);
  run(50);
  assert.deepEqual(game.owned,new Set(gear));
  until(()=>pos().x>=61,240,1,{drill:true,drillAim:right});
  run(57,1);
  run(90);

  // Refuel on the lower pillars before the final spin jump.
  until(()=>pos().y>40,100,1,{jet:true});
  until(()=>pos().x>71);
  run(60);
  until(()=>pos().y>46.5,120,1,{jet:true});
  until(()=>pos().x>77);
  run(45);
  game.jump();
  until(()=>pos().x>81.5);
  run(40);
  assert.equal(game.groundMaterial,Material.Ice);
  assert.equal(game.activeBoss,game.yeti.boss);
  fight(game,82.4,()=>{
    if(!game.grapple.deployed && game.grounded) game.useGrapple(right);
  });
  assert.equal(ready(),true);
  run(110);
  assert.equal(game.yeti.boss.visible,false);
  if(pos().x<84) {
    game.jump();
    until(()=>pos().x>85.8);
    run(60);
  }
  game.jump();
  until(()=>pos().x>95);
  run(45);
  assert.ok(atStoryPortal(chapter,pos()));
});

test('six scooped snowballs defeat the yeti without using a weapon',t=>{
  const {game,run}=summit(t,{x:86,y:48.81});
  run(10);
  let shots=0;
  fight(game,86.4,i=>{
    if(i%25===0 && game.scoopSnowball()) {
      assert.ok(game.throwSnowball(right));
      shots++;
    }
  });
  assert.equal(shots,6);
});

test('waiting on the ice takes a telegraphed snowball hit and knockback',t=>{
  const {game,until}=summit(t,{x:82.5,y:49.81});
  until(()=>game.yeti.event==='windup',60,0);
  until(()=>game.yeti.event==='fire',90,0);
  assert.ok(game.yeti.shot);
  until(()=>game.yeti.event==='hit',90,0);
  assert.equal(game.hearts,2);
  assert.ok(game.player.linvel().x<0);
  assert.equal(game.yeti.shot,null);
});

test('the grab overrides thrust and lands safely downhill without healing the yeti',t=>{
  const {game,until,pos}=summit(t,{x:89.3,y:48.81});
  game.yeti.boss.hit(1,'grapple');
  until(()=>game.yeti.grabbing,5,1,{jet:true});
  assert.equal(game.stunned,true);
  until(()=>game.yeti.thrown,60,1,{jet:true});
  assert.ok(pos().y>52);
  until(()=>game.grounded,125,1,{jet:true});
  assert.ok(Math.abs(pos().x-66.5)<.2);
  assert.equal(game.groundMaterial,Material.Snow);
  assert.equal(game.stunned,false);
  assert.equal(game.hearts,3);
  assert.equal(game.yeti.boss.hearts,5.5);
  assert.equal(game.respawns,0);
});

test('dying to a snowball restores the yeti to full health on respawn',t=>{
  const {game,until}=summit(t,{x:82.5,y:49.81});
  const {boss}=game.yeti;
  boss.hit(1,'grapple');
  game.hearts=1;
  until(()=>game.dead,170,0);
  assert.equal(game.deathCause,'snowball');
  until(()=>game.respawns===1,180,0);
  assert.equal(boss.hearts,boss.rules.hearts);
  assert.equal(game.yeti.shot,null);
  assert.equal(game.yeti.windup,0);
});

test('completed saves visit the new summit without replaying cleared maps',()=>{
  const mapTimes=Object.fromEntries(STORY_ORDER.filter(id=>id!==LAST_CHAPTER && id!==SUMMIT_CHAPTER).map(id=>[id,1000]));
  const save=readStorySave(JSON.stringify({...newStorySave(),chapter:LAST_CHAPTER,mapTimes}));
  assert.equal(save.chapter,SUMMIT_CHAPTER);
  const result=completeStoryMap({...save,elapsedMs:24000});
  assert.equal(result.chapter,LAST_CHAPTER);
  assert.deepEqual(result.mapTimes,{...mapTimes,[SUMMIT_CHAPTER]:24000});
});
