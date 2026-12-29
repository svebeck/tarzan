import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {fluidRibbons} from '../src/fluid-surface.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {atStoryPortal,storyChapter,storyPortalReady} from '../src/story.ts';
import {millrace,switchback} from '../src/watercourses.ts';

await RAPIER.init();
const maps=debugMaps();

// Use movement and tool inputs from spawn, including the jumps between vines.
function play(t,id,equipped) {
  const chapter=storyChapter(id,equipped ? maps.find(m=>m.id===id).gear : []);
  const game=new Game(undefined,chapter.level);
  t.after(()=>game.dispose());
  const position=()=>game.player.translation();
  function until(ready,axis,vertical=0,limit=400) {
    for(let i=0;i<limit && !ready(position());i++) game.step(axis,{vertical});
    assert.ok(ready(position()),'Stopped at '+JSON.stringify(position()));
  }
  function wait(ticks) {
    for(let i=0;i<ticks;i++) game.step(0);
  }
  function finish() {
    until(p=>atStoryPortal(chapter,p),1,0,160);
    assert.equal(game.trailLocked,false);
    assert.ok(storyPortalReady(id,true,game.cave.cooled));
    assert.equal(game.hearts,3);
  }
  assert.ok(game.trailLocked);
  return {game,until,wait,finish};
}

function openDam({game,until,wait}) {
  until(p=>p.x>14,1);
  until(p=>p.y>49.7,0,1);
  until(p=>p.x>23.4,1);
  wait(30);
  assert.ok(game.owned.has('pickaxe'));
  assert.equal(game.cave.slopeFlow(34,38.5,1),0);
  for(let i=0;i<3;i++) {
    const target=game.digTarget(1,0,'pickaxe',true);
    assert.ok(target && game.dig(target.x,target.y,'pickaxe',{x:1,y:0},true));
    wait(15);
  }
}

for(const equipped of [false,true]) {
  const condition=equipped ? 'with campaign gear' : 'from empty inventory';
  test('Millrace Leap '+condition,t=>{
    const route=play(t,millrace.id,equipped);
    const {game,until,finish}=route;
    openDam(route);
    until(p=>p.x>37.5,1);
    assert.equal(game.wheelsLit,1);
    assert.ok(game.player.linvel().x>10);
    game.jump();
    until(p=>p.x>52.5,1);
    assert.ok(game.hasKey && game.trailLocked);
    until(p=>p.x>83,1,1);
    assert.equal(game.litCables,1);
    finish();
  });

  test('Twinjaw Falls '+condition,t=>{
    const {game,until,wait,finish}=play(t,switchback.id,equipped);
    until(p=>p.x<43.5,-1);
    wait(25);
    assert.equal(game.wheelsLit,1);
    assert.ok(game.hasKey && game.trailLocked && !game.keyDoor.unlocked);
    until(p=>p.x>56.8,1);
    assert.equal(game.wheelsLit,2);
    assert.ok(game.player.linvel().x>10);
    for(const [i,x] of [63,70].entries()) {
      game.jump();
      until(p=>p.x>x,1,1);
      assert.equal(game.jungle.held,game.jungle.plan.vines[i]);
    }
    game.jump();
    until(p=>p.x>82.8,1);
    game.jump();
    finish();
  });
}

test('holding back brakes both Twinjaw slides without stepping uphill',t=>{
  for(const brake of [1,.5]){
    const {game,until,wait}=play(t,switchback.id,true);
    function descend(direction,from,to){
      until(p=>(p.x-from)*direction>=0,direction);
      const entrySpeed=direction*game.player.linvel().x;
      let p=game.player.translation();
      for(let i=0;i<100 && (to-p.x)*direction>0;i++){
        game.step(-direction*brake,{swim:brake===.5});
        const next=game.player.translation();
        assert.ok((next.x-p.x)*direction>0 && next.y<=p.y,JSON.stringify({p,next}));
        p=next;
      }
      assert.ok((p.x-to)*direction>=0);
      assert.ok(direction*game.player.linvel().x<entrySpeed);
    }
    descend(-1,59.5,53);
    until(p=>p.x<43.5,-1);
    wait(25);
    assert.ok(game.hasKey);
    descend(1,51,56.5);
    assert.equal(game.wheelsLit,2);
  }
});

test('Millrace Leap also accepts flying to the key without riding the wheel',t=>{
  const {game,until,finish}=play(t,millrace.id,true);
  assert.ok(game.owned.has('jet'));
  until(p=>p.x>37.5,1);
  game.jump();
  until(p=>p.x>40,1);
  for(let i=0;i<145 && game.player.translation().y<35;i++)game.step(0,{jet:true});
  assert.ok(game.player.translation().y>=35);
  for(let i=0;i<33;i++)game.step(1,{jet:true});
  until(()=>game.hasKey,1);
  assert.equal(game.wheelsLit,0);
  until(p=>p.x>83,1,1);
  finish();
});

test('Missing the millrace launch leaves a safe route back to the ladder',t=>{
  const route=play(t,millrace.id,false);
  const {game,until,wait}=route;
  openDam(route);
  until(p=>p.x>41,1);
  wait(60);
  assert.ok(game.inWater && game.trailLocked);
  until(p=>p.x<14.5,-1,1);
  until(p=>p.y>30,0,1);
  assert.equal(game.hearts,3);
  assert.equal(game.wheelsLit,1);
});

test('Skipping the jungle slides leaves the gate locked and the tall ladder usable',t=>{
  const {game,until}=play(t,switchback.id,true);
  until(p=>p.x>70.5,1);
  for(let i=0;i<30;i++)game.step(1);
  assert.ok(game.player.translation().x<71);
  game.jump();
  until(p=>p.x>73.3,1);
  until(p=>p.y<23,0);
  assert.ok(game.trailLocked && game.keyDoor && !game.hasKey);
  until(p=>p.y>=53.7,0,1,550);
  game.jump();
  until(p=>p.x<71,-1);
  assert.equal(game.wheelsLit,0);
  assert.equal(game.respawns,0);
});

test('Twinjaw starts on dry grass beside a shallow, replenishing pool',t=>{
  const {game,wait,until}=play(t,switchback.id,true);
  const {cave}=game;
  for(const ticks of [0,300]){
    wait(ticks);
    assert.ok(!game.inWater);
    if(ticks)assert.ok(game.grounded);
    for(let x=65;x<68;x++){
      const surface=cave.waterSurfaceAt(x,52);
      assert.ok(surface>52.3 && surface<53);
    }
  }
  until(p=>p.x<67,-1);
  assert.ok(game.inWater);
  until(p=>p.x<60,-1);
  assert.ok(game.wetSlide>0 && game.player.linvel().x<-10);
});

test('Both streams keep running without flooding the return routes',t=>{
  for(const id of [millrace.id,switchback.id]) {
    const route=play(t,id,false);
    if(id===millrace.id) openDam(route);
    const {cave}=route.game;
    const volume=()=>cave.water.reduce((total,mass)=>total+mass,0);
    for(let i=0;i<300;i++) cave.flow();
    const before=volume();
    for(let i=0;i<1200;i++) cave.flow();
    assert.ok(Math.abs(volume()-before)<.01);
    for(const {wheel} of cave.chutes) assert.ok(cave.slopeFlow(wheel.x,wheel.y,wheel.direction)>.06);
    const ribbons=fluidRibbons(cave.water,cave.solid,cave.width,cave.height,0);
    assert.ok(!ribbons.some(r=>r.fall),'the slides should have no vertical jets');
    assert.equal(route.game.wheelsLit,0);
  }
});
