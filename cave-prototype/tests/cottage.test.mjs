import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {STEP} from '../src/game.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {dirtRelease,tremors,stomps,helpAt,morningShake,collapseAt,homeBeats,morningCamera,morningEnd,morningReply,morningWalk,shaftX,walkAt} from '../src/cottage.ts';

import {knockBeats} from '../src/heartbeat.ts';

await RAPIER.init();

test('each sequence plays once across uneven frames and pauses',()=>{
  for(const beats of [homeBeats,stomps,tremors]){
    const [start]=beats,heard=[];
    let t=0;
    for(const now of [start-.01,start,start,start+.39,start+.7,walkAt]){
      knockBeats(t,now,beats,i=>heard.push(i));
      t=now;
    }
    assert.deepEqual(heard,[0,1,2]);
  }
});

test('birds have time to flee and the child calls out before the collapse',()=>{
  assert.ok(stomps[0]+1.5<helpAt && stomps[2]<helpAt && helpAt+1<=morningReply);
  for(const pan of [true,false])assert.equal(morningCamera(helpAt+1,141.5,4,pan),142.25);
  let peak=0;
  for(const at of [...stomps,...tremors]){
    let strength=0;
    for(let i=0;i<30;i++)strength=Math.max(strength,Math.abs(morningShake(at+i/100)));
    assert.ok(strength>peak);
    peak=strength;
  }
});

test('the ground shakes and settles without exposing any tunnel during the stomps',()=>{
  for(const beat of stomps){
    const peak=Math.max(...Array.from({length:16},(_,i)=>Math.abs(morningShake(beat+i/60))));
    assert.ok(peak>.45);
  }
  assert.equal(morningShake(morningReply-.1),0);
  for(let x=120;x<=170;x+=.5)for(let d=0;d<=13;d++)
    assert.ok(dirtRelease(x,d,0)>morningReply);
});

test('the opening frames the family, the covered shaft and the shovel with or without pans',()=>{
  for(const width of [3.6,6,12,22])for(const pan of [true,false]){
    assert.ok(Math.abs(morningCamera(0,141.5,width,pan)-142.25)<.1);
    assert.ok(Math.abs(morningCamera(collapseAt,141.5,width,pan)-shaftX)<width-1.6);
    assert.equal(morningCamera(morningEnd,145.5,width,pan),146.5);
  }
});

test('three shocks strip away the near face before the hero can move',()=>{
  const [first,second,last]=tremors;
  for(const variation of [0,.5,1]){
    const hearth=dirtRelease(142.6,4,variation);
    const gallery=dirtRelease(146,3,variation);
    const shaft=dirtRelease(shaftX,1,variation);
    assert.ok(first<hearth && hearth<second);
    assert.ok(second<gallery && gallery<last);
    assert.ok(collapseAt<shaft && shaft<walkAt);
    for(let x=120;x<=170;x++)for(let d=0;d<=13;d++)
      assert.ok(dirtRelease(x,d,variation)+1.82<walkAt);
  }
  assert.equal(morningShake(stomps[0]-.01),0);
  assert.equal(morningShake(walkAt),0);
  assert.equal(morningWalk(collapseAt,141.5,false),0);
});

for(const skip of [false,true])test('Expedition '+(skip?'skip':'intro')+' collects the shovel by walking and resumes at the cottage',t=>{
  const seed=1479;
  const {game:g}=resumeWorld(seed);
  t.after(()=>g.dispose());
  assert.equal(g.owned.size,0);
  let pickups=0;
  for(let age=skip?walkAt:0;age<morningEnd;age+=STEP){
    g.step(morningWalk(age,g.player.translation().x,g.owned.has('shovel')));
    if(g.pickedUp.includes('shovel'))pickups++;
    if(skip && pickups)break;
  }
  assert.equal(pickups,1);
  assert.deepEqual([...g.owned],['shovel']);
  assert.equal(g.expedition.camp,0);
  assert.ok(g.player.translation().x<shaftX-1);
  const {game:back}=resumeWorld(seed,snapshot(g,seed,0,'shovel'));
  t.after(()=>back.dispose());
  assert.equal(back.player.translation().x,g.expedition.checkpoint.x);
  assert.ok(back.owned.has('shovel'));
});
