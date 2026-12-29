import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {WIDTH,Material as M} from '../src/generator.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {storyChapter,atStoryPortal,newStorySave} from '../src/story.ts';
import {Weather} from '../src/weather.ts';
import {SWING_TICKS} from '../src/tool-swing.ts';
import {furnace,pines,valve} from '../src/flood.ts';

await R.init();
const maps=debugMaps();
function play(t,{id},empty=false) {
  const c=storyChapter(id,empty?[]:maps.find(m=>m.id===id).gear);
  const game=new Game(undefined,c.level);
  t.after(()=>game.dispose());
  game.weather=new Weather(c,{...newStorySave(),chapter:id,weatherSeed:.412});
  let frames=0,ready=0;
  const pos=()=>game.player.translation();
  const arrived=()=>atStoryPortal(c,pos()) && !game.trailLocked;
  function step(axis,v=0) {
    if(arrived())return;
    const p=pos();
    if(game.owned.has('pickaxe') && axis && frames>=ready && game.monsters.some(e=>
      e.hearts && Math.abs(e.x-p.x)<1.9 && (e.x-p.x)*axis>0 && Math.abs(e.y-p.y+.8)<1.3)){
      const hit=game.strikeMonster({x:axis,y:0},'pickaxe',true);
      if(hit)ready=frames+SWING_TICKS;
    }
    game.weather.sync(++frames*1000/60);
    game.step(axis,{vertical:v,swim:v>0});
    assert.ok(!game.dead && !game.respawns);
  }
  function until(done,a,v=0) {
    const limit=frames+650;
    while(!done() && !arrived()) {
      if(frames>=limit)assert.fail('Stalled at '+JSON.stringify(pos()));
      step(a,v);
    }
  }
  function walk(x,v=0) {
    const a=pos().x<x?1:-1;
    until(()=>a*(x-pos().x)<.05,a,v);
  }
  function climb(y){until(()=>pos().y>=y+.86,0,1);}
  function wait(k){for(let i=0;i<k;i++)step(0);}
  function jump(x){game.jump();walk(x);}
  return {game,arrived,until,walk,climb,wait,jump,pos,step};
}

test('Furnace Stair blocks a jump past the wheel and allows a safe retry',t=>{
  const {game:g,arrived,walk,climb,until,pos,step}=play(t,furnace);
  walk(34.5);climb(31);walk(14.4);climb(44);walk(40);
  g.jump();
  for(let i=0;i<55;i++)step(1);
  assert.ok(pos().x<42 && !g.flood.released && g.trailLocked);
  walk(40);
  until(()=>g.flood.released,0,1);
  until(()=>g.flood.stopped && !g.machinery.busy,0);
  walk(55);
  assert.ok(arrived());
});

for(const empty of [false,true]) {
  const via=empty?'with local pickups':'with campaign gear';
  test('Furnace Stair climb, fight, release and exit '+via,t=>{
    const {game:g,arrived,walk,climb,until,wait}=play(t,furnace,empty);
    walk(34.5);climb(31);walk(14.4);climb(44);walk(39.6);
    assert.ok(g.monsters.every(guard=>!guard.hearts));
    assert.ok(g.hasKey && g.trailLocked && !g.flood.released);
    assert.equal(g.cave.cooled,0);
    until(()=>g.flood.released,0,1);
    assert.ok(g.trailLocked);
    until(()=>g.flood.stopped,0);
    assert.ok(g.cave.cooled>0 && g.cave.solid.includes(M.Obsidian));
    const level=g.flood.surface;
    wait(90);
    assert.equal(g.flood.surface,level);
    walk(55);
    assert.ok(arrived());
    g.respawn('fall');
    assert.ok(g.player.translation().y>level && !g.trailLocked);
  });

  test('Cloudburst Creek logs and escape '+via,t=>{
    const {game:g,arrived,walk,climb,until,wait,jump,pos}=play(t,pines,empty);
    walk(30.2);climb(30);walk(38);jump(42);wait(90);
    jump(47.5);wait(50);jump(53);
    if(empty){
      // Recover from below the timber by climbing the middle tree.
      walk(55.2);climb(44);jump(53);wait(75);
    }else{
      const before=pos().y;
      until(()=>g.flood.surface>42.5,0);
      assert.ok(g.grounded && pos().y>before+2);
      g.jump();wait(90);
    }
    assert.ok(g.hasKey && g.cave.isWaterAt(53,42));
    jump(58.5);wait(55);jump(63);wait(50);jump(68);
    walk(77.2,1);climb(49);walk(90);
    assert.ok(arrived());
  });
}

test('standing still burns the player, then resets the flood below spawn',t=>{
  const {game:g}=play(t,furnace);
  for(let i=0;i<240;i++)g.step(0);
  assert.ok(g.flood.surface>g.flood.low && !g.inLava && g.hearts===3);
  for(let i=0;i<600 && !g.respawns;i++)g.step(0);
  assert.equal(g.respawns,1);
  assert.equal(g.respawnReason,'lava');
  assert.equal(g.flood.surface,g.flood.low);
  assert.ok(g.flood.locked && !g.inLava);
  assert.equal(g.cave.lava[9+18*WIDTH],0);
  assert.equal(g.hearts,3);
});

test('the wheel requires a key and proximity, and reopening the map resets the cistern',t=>{
  const {game:g}=play(t,furnace);
  g.player.setTranslation({x:valve.x,y:valve.y+.81},true);
  g.step(0,{vertical:1});
  assert.ok(!g.flood.released);
  g.hasKey=true;
  g.player.setTranslation({x:valve.x-3,y:valve.y+.81},true);
  g.step(0,{vertical:1});
  assert.ok(!g.flood.released);
  g.player.setTranslation({x:valve.x,y:valve.y+.81},true);
  g.step(0,{vertical:1});
  assert.ok(g.flood.released);
  g.respawn('fall');
  assert.ok(!g.flood.released && g.flood.locked);
  assert.ok(g.cave.solid[45+52*WIDTH] && g.cave.water[45+53*WIDTH]);
  assert.ok(!storyChapter(furnace.id).level.flood.released);
});
