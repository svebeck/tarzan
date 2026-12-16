import assert from 'node:assert/strict';
import test from 'node:test';
import { WalkCycle } from '../src/walk-cycle.ts';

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
