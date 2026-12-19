import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { Material, WIDTH } from '../src/generator.ts';
import { storyChapter, atStoryPortal, newStorySave, readStorySave, completeStoryMap,
  STORY_ORDER, LAST_CHAPTER, CASTLE_CHAPTER } from '../src/story.ts';
import {courtLiftY, ENTRY, ARMOURY, LIFT, THRONE, upperMaps, spinGaps } from '../src/upper-castle.ts';
import test from 'node:test';
import assert from 'node:assert/strict';

await RAPIER.init();

test('a completed campaign visits only the missing wings and retains the original rescue time',()=>{
  const completed=STORY_ORDER.filter(id=>id!==LAST_CHAPTER && !upperMaps.some(map=>map.id===id));
  const mapTimes=Object.fromEntries(completed.map(id=>[id,12345]));
  const previous={...newStorySave(),chapter:LAST_CHAPTER,gear:['jet','grapple','drill'],mapTimes};
  let save=readStorySave(JSON.stringify(previous));
  assert.deepEqual(save.gear,[]);
  for(const wing of upperMaps) {
    assert.equal(save.chapter,wing.id);
    assert.equal(save.introSeen,wing!==THRONE);
    save=completeStoryMap({...save,gear:[...save.gear,wing.reward],introSeen:true,elapsedMs:5000});
    save=readStorySave(JSON.stringify(save));
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  assert.equal(save.mapTimes[CASTLE_CHAPTER],12345);
});

for(const map of [ENTRY,ARMOURY]) test(map.name+' cracked masonry blocks movement until mined',()=>{
  const {level}=storyChapter(map.id);
  const {x,y,w,h}=level.upper.crackedWall;
  const game=new Game(undefined,{...level,spawn:{x:x-2,y:y+.81},startingGear:[map.reward]});
  try {
    for(let i=0;i<60;i++) game.step(1);
    const p=game.player.translation();
    assert.ok(p.x<x && p.x>x-1);
    const {cave}=game;
    for(let i=0;i<w;i++) for(let j=0;j<h;j++)
      assert.equal(cave.solid[x+i+(y+j)*WIDTH],map===ENTRY ? Material.Clay : Material.Stone);
    assert.equal(cave.canDig(x,y,p.x,p.y,'hands'),false);
    assert.equal(cave.canDig(x,y,p.x,p.y,'shovel'),map===ENTRY);
    assert.equal(cave.solid[x+(y+h)*WIDTH],Material.Bedrock);
    assert.equal(cave.solid[x+(y-1)*WIDTH],Material.Bedrock);
  } finally { game.dispose(); }
});

// Use the real movement, mining and combat controls all the way from spawn.
for(const map of upperMaps) test(map.name+' can be cleared with only the intended gear',()=>{
  const chapter=storyChapter(map.id),game=new Game(undefined,chapter.level);
  const position=()=>game.player.translation();
  function reach(label,done,move=1,vertical=0,aim=null) {
    for(let i=0;i<600&&!game.dead;i++) {
      const {x,y}=position();
      if(done(x,y)) return;
      const tool=game.owned.has('pickaxe')?'pickaxe':'shovel';
      for(const enemy of game.monsters) {
        const d=enemy.x-x;
        if(Math.abs(d)<1.55 && Math.abs(y-enemy.y)<1.8 && !enemy.guarding && enemy.ready)
          game.strikeMonster({x:Math.sign(d),y:0},tool,true);
      }
      if(aim) {
        for(const direction of aim.x ? [aim,{x:1,y:1}] : [aim]) {
          const target=game.digTarget(direction.x,direction.y,tool,true);
          if(target) {
            game.dig(target.x,target.y,tool,direction,true);
            break;
          }
        }
      }
      game.step(move,{vertical});
    }
    assert.fail(label+' failed at '+JSON.stringify(position()));
  }
  const right={x:1,y:0},down={x:0,y:-1};
  const walk=(to,aim=null,vertical=0)=>reach('walk '+to,x=>x>=to,1,vertical,aim);
  const climb=(x)=>{walk(x-.45,right);reach('ladder',p=>p>x+1.3,1,1);};
  const mine=(x,y)=>{walk(x);reach('dig',(px,py)=>py<y+1,0,-1,down);};
  try {
    if(map===ENTRY) {
      mine(15.1,22);climb(26.31);walk(53,right);mine(59.1,22);climb(74.31);
    } else if(map===ARMOURY) {
      walk(14,right);mine(17.1,23);climb(22.31);climb(30.31);walk(50,right);mine(57.1,27);
      walk(60,right);walk(67,null,-1);
    } else {
      climb(26.31);
      walk(29);
      reach('turn',x=>x<27.9,-1);
      game.jump();
      reach('balcony',()=>game.owned.has('spin'),-1);
      reach('stand',()=>game.grounded,0);
      walk(24);
      game.jump();
      for(const [x,end] of spinGaps) {
        walk(x-.7);
        game.jump();
        reach('cross gallery',(px,py)=>px>end && py>34 && game.grounded);
      }
      reach('key',()=>game.castle.doors[0].taken);
      reach('drop',x=>x<65,-1);
      reach('land',(x,y)=>y<30,0);
    }
    reach('exit',(x,y)=>atStoryPortal(chapter,{x,y}));
    assert.equal(game.castle.doors[0].lift,1);
    assert.ok(game.castle.doors[0].taken);
    assert.ok(game.owned.has(map.reward));
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});

test('the stair door holds and the empty lift shaft lets the miner fall out of view',()=>{
  const game=new Game(undefined,storyChapter(THRONE.id).level);
  try {
    for(let i=0;i<760;i++) game.step(1);
    const {x}=game.player.translation();
    assert.ok(x<THRONE.gate && x>THRONE.gate-1);
    assert.equal(game.castle.doors[0].lift,0);
    let lowest=game.player.translation().y;
    for(let i=0;i<900 && !game.respawns;i++) {
      game.step(-1);
      lowest=Math.min(lowest,game.player.translation().y);
    }
    assert.ok(lowest<0);
    assert.equal(game.respawns,1);
  } finally { game.dispose(); }
});

test('the royal elevator is solid and descends below the playable shaft',()=>{
  const game=new Game(undefined,storyChapter(THRONE.id).level);
  const ray=new RAPIER.Ray({x:(LIFT.left+LIFT.right)/2,y:LIFT.y+1},{x:0,y:-1});
  try {
    for(const time of [0,4.55,5.55,null]){
      game.positionCourtLift(time);
      game.step(0);
      const hit=game.physics.castRay(ray,40,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
      assert.ok(hit && Math.abs(ray.origin.y-hit.timeOfImpact-courtLiftY(time))<.03);
    }
  } finally { game.dispose(); }
});

test('missing the first spin upgrade drops you safely on the route back to the ladder',()=>{
  const game=new Game(undefined,storyChapter(THRONE.id).level);
  try {
    let jumped=false;
    for(let i=0;i<310;i++) {
      const {x}=game.player.translation();
      if(x>=33.7 && !jumped) { game.jump(); jumped=true; }
      game.step(1,{vertical:x>25.85 && x<27.61 ? 1 : 0});
      if(jumped && game.player.translation().y<31) break;
    }
    assert.ok(jumped && !game.owned.has('spin'));
    for(let i=0;i<165;i++) game.step(-1);
    assert.ok(game.player.translation().x<27);
    assert.equal(game.hearts,3);
  } finally { game.dispose(); }
});
