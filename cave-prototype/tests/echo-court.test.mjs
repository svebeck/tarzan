import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {guardianTrial} from '../src/centipede-trial.ts';
import {BossIntroductions} from '../src/boss-intro.ts';

import {crownBeats,crownSeconds,shellBeats,knockBeats,resonance} from '../src/heartbeat.ts';

await RAPIER.init();

test('the crown and the shell answer in the same rhythm across pauses and dropped frames',()=>{
  assert.ok(crownBeats[2]<crownSeconds);
  for(const beats of [crownBeats,shellBeats]){
    let before=0;
    const events=[];
    for(const now of [beats[0]-.1,beats[0],beats[0],beats[2],beats[2]+1]){
      knockBeats(before,now,beats,i=>events.push(i));
      assert.equal(resonance(now-beats[0]).count,events.length);
      before=now;
    }
    assert.deepEqual(events,[0,1,2]);
  }
  assert.deepEqual(resonance(Infinity),{count:3,pulse:0});
});

for(const late of [false,true]){
  test('the Echo King separates floor strikes from '+(late?'double':'single')+' sapphire volleys',t=>{
    const {game:g}=guardianTrial(1479,'echo-king');
    t.after(()=>g.dispose());
    const m=g.king,a=g.expedition.abyss;
    const shots=new Set();
    let impacts=0;
    for(let i=0;i<420;i++){
      const time=m.attackTime;
      if(!m.echoCast && time!==null && time>.46 && time<.61 && g.grounded)g.jump();
      g.step(0,{vertical:m.echoCast?-1:0});
      if(!i){
        assert.equal(new BossIntroductions().begin(g).name,'The Echo King');
        if(late)m.hearts=m.rules.hearts/2;
      }
      if(m.slam.impact)impacts++;
      if(m.echoCast && m.attackTime!==null){
        assert.equal(m.slam.radius,-1);
        for(const shot of a.bolts)shots.add(shot);
      }
    }
    assert.equal(impacts,1);
    assert.equal(shots.size,late?4:2);
    assert.deepEqual(new Set([...shots].map(s=>Math.sign(s.vx))),new Set([-1,1]));
    assert.equal(g.hearts,3);
  });

  test('each mask sings once and the final '+(late?'low':'high')+' pulse stays committed',t=>{
    const {game:g}=guardianTrial(1479,'choir');
    t.after(()=>g.dispose());
    const a=g.expedition.abyss,m=a.demon;
    a.round=3;
    if(late)m.hearts=m.rules.hearts/2;
    const shots=new Set();
    for(let i=0;i<195;i++){
      g.step(0,{vertical:-1});
      if(!i)assert.equal(new BossIntroductions().begin(g).name,'The Choir Below');
      if(i===90)m.hearts=m.rules.hearts/3;
      for(const b of a.bolts)if(b.vx>0)shots.add(b);
    }
    assert.deepEqual([...shots].map(b=>b.y>4),[true,true,!late]);
    assert.ok(a.resting);
    a.clear();
    assert.equal(a.movement,0);
    assert.equal(a.bolts.length,0);
  });
}
