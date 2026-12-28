import test from 'node:test';
import assert from 'node:assert/strict';
import {GateFeedback,PuzzleReveal} from '../src/puzzle-reveal.ts';
import {GameAudio} from '../src/audio.ts';
import {KeyDoor} from '../src/key-door.ts';
import RAPIER from '@dimforge/rapier2d-compat';

test('a remote result gets one round trip, shorter on repeat, with instant cuts when pans are off',()=>{
  const view=new PuzzleReveal(),player={x:22,y:31},gate={x:13,y:32};
  assert.equal(view.start('plate',gate,'crate',player,16,9),false);
  const duration=()=>{
    assert.ok(view.start('plate',gate,'crate',player,5,8));
    assert.ok(!view.start('other',gate,'result',player,5,8));
    let time=0,held=0;
    while(view.current){
      view.step();
      const pan=view.weight(true),cut=view.weight(false);
      assert.ok(pan>=0 && pan<=1);
      assert.ok(cut===0 || cut===1);
      if(pan===1)held++;
      assert.ok(++time<180);
    }
    assert.ok(held>20);
    assert.equal(view.weight(true),0);
    return time;
  };
  const first=duration();
  assert.ok(duration()<first);
  view.reset();
  assert.equal(duration(),first);
});

test('plate bounce and waves do not retrigger a reveal until the gate closes',()=>{
  const gate=new GateFeedback();
  assert.equal(gate.update(.1,false),undefined);
  assert.equal(gate.update(.2,true),'preview');
  assert.equal(gate.update(1,true),'solved');
  for(const height of [.93,.75,.9,1])assert.equal(gate.update(height,height>.8),undefined);
  gate.update(0,false);
  assert.equal(gate.update(.1,true),'preview');
  assert.equal(gate.update(2,true,3.3),undefined);
  assert.equal(gate.update(3.4,true,3.3),'solved');
  assert.equal(gate.update(3.2,true,3.3),undefined);
  assert.equal(gate.update(3.4,true,3.3),undefined);
});

test('the door confirms clearance once and never celebrates loading an open save',async t=>{
  await RAPIER.init();
  const world=new RAPIER.World({x:0,y:0});
  t.after(()=>world.free());
  const door=new KeyDoor(world,5,0);
  let cues=0;
  door.onClear=()=>{assert.equal(door.lift,1);cues++;};
  const step=key=>door.step(world,{x:4,y:.8},0,key,1/60);
  step(false);
  step(true);
  assert.equal(cues,0);
  for(let i=0;i<60;i++)step(false);
  assert.equal(cues,1);
  door.restoreClosed();
  door.restoreOpen();
  step(false);
  assert.equal(cues,1);
});

test('success outranks repeated steps and uses the submerged effects channel',()=>{
  const sounds=[];
  const audio=Object.assign(Object.create(GameAudio.prototype),{
    context:{currentTime:1},chime:(notes,wet)=>sounds.push([notes.length,wet])
  });
  audio.puzzle('progress');
  audio.puzzle('progress');
  audio.puzzle('solved',true);
  audio.puzzle('solved',true);
  audio.context.currentTime+=.25;
  audio.puzzle('progress');
  assert.deepEqual(sounds,[[2,false],[5,true]]);
  audio.context.currentTime+=1;
  audio.muted=true;
  audio.puzzle('solved');
  assert.equal(sounds.length,2);
});
