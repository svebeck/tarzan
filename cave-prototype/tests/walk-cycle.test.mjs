import assert from 'node:assert/strict';
import test from 'node:test';
import { WalkCycle } from '../src/walk-cycle.ts';
import { bootFrame, travelGrip } from '../src/travel-art.ts';

test('running extends the stride with a short flight phase and planted contacts in either direction',()=>{
  for(const direction of [-1,1]) {
    const cycle=new WalkCycle();
    cycle.update(0,direction*6.2,.1,0,0);
    let flight=0,contacts=0,peak=0;
    for(let i=1;i<=182;i++) {
      const before=[cycle.foot(0),cycle.foot(1)];
      cycle.update(direction*i*.01,direction*6.2,.01/6.2,0,0);
      const feet=[cycle.foot(0),cycle.foot(1)];
      if(feet.every(f=>!f.planted)) flight++;
      for(const [leg,foot] of feet.entries()) {
        peak=Math.max(peak,foot.lift);
        if(foot.planted && before[leg].planted) {
          assert.ok(Math.abs(foot.x+direction*.01-before[leg].x)<1e-8);
          contacts++;
        }
      }
    }
    assert.ok(peak>.25 && flight>20 && flight<35 && contacts>145);
  }
});

test('free hands counter-swing and carried tools stay within a pixel of their resting grip',()=>{
  for(const speed of [2.4,6.2,-6.2]) {
    const cycle=new WalkCycle();
    const poses=new Set();
    for(let i=0;i<120;i++) {
      cycle.update(i*speed/60,speed,1/60,0,0,.9);
      const free=cycle.travelPose(Math.sign(speed),false,0);
      assert.equal(free.near,-free.far);
      assert.ok(Object.values(free).every(Number.isInteger));
      assert.ok(travelGrip(Math.abs(free.near)));
      poses.add(free.near);
      const carried=cycle.travelPose(Math.sign(speed),true,0);
      const {x,y}=travelGrip(carried.far);
      assert.ok(x>=7 && x<=8 && y>=-3 && y<=-2);
      assert.equal(carried.near,free.near);
    }
    assert.equal(poses.size,Math.abs(speed)>5 ? 7 : 5);
  }
  assert.deepEqual([-.78,-.32,0,.32,.78].map(bootFrame),[0,1,2,3,4]);
});

test('a planted sole holds its world position while the other foot steps forward', () => {
  for(const direction of [-1,1]) for(const slope of [0,1]) {
    const cycle=new WalkCycle();
    cycle.update(0,direction*4,.1,0,slope);
    let previous=[cycle.foot(0),cycle.foot(1)];
    const swung=[false,false];
    let heldContacts=0;
    let bobPeak=0;
    let armMin=0,armMax=0;
    for(let i=1;i<=180;i++) {
      const dx=direction*.02;
      cycle.update(dx*i,direction*4,1/60,0,slope);
      bobPeak=Math.max(bobPeak,cycle.torsoBob);
      armMin=Math.min(armMin,cycle.armSwing);
      armMax=Math.max(armMax,cycle.armSwing);
      const current=[cycle.foot(0),cycle.foot(1)];
      assert.ok(current.some(foot=>foot.lift<1e-8));
      for(let leg=0;leg<2;leg++) {
        if(current[leg].lift>.1) swung[leg]=true;
        if(current[leg].lift<1e-8 && previous[leg].lift<1e-8) {
          assert.ok(Math.abs(current[leg].x+dx-previous[leg].x)<1e-8);
          heldContacts++;
        }
      }
      previous=current;
    }
    assert.ok(swung.every(Boolean));
    assert.ok(heldContacts>100);
    assert.ok(bobPeak>.045 && bobPeak<=.051);
    assert.ok(armMin<-.95 && armMax>.95);
  }
});

test('slower arm cycles continue across stride boundaries while feet and torso keep their cadence', () => {
  const normal=new WalkCycle();
  const slower=new WalkCycle();
  for(let i=0;i<=80;i++) {
    const x=i*.016;
    normal.update(x,4,.1,0,0);
    slower.update(x,4,.1,0,0,.9);
    assert.deepEqual(slower.foot(0),normal.foot(0));
    assert.deepEqual(slower.foot(1),normal.foot(1));
    assert.equal(slower.torsoBob,normal.torsoBob);
  }
  assert.ok(Math.abs(normal.armSwing-1)<1e-8);
  assert.ok(Math.abs(slower.armSwing-Math.cos(2*Math.PI*.9))<1e-8);
  const before=slower.armSwing;
  slower.update(1.28,-4,.1,0,0,.9);
  assert.ok(Math.abs(slower.armSwing-before)<1e-8);
});
