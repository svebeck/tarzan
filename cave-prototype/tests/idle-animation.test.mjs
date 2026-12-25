import assert from 'node:assert/strict';
import test from 'node:test';
import { IdleAnimation } from '../src/idle-animation.ts';
import { miner } from '../src/art.ts';

test('Emberdeep keeps the free shoulder nearest the camera in both directions and during idles', () => {
  const hero=miner(true);
  const idle=new IdleAnimation().update(3.6,true);
  for(const facing of [-1,1]) {
    hero.group.scale.x=facing;
    for(const pose of [undefined,idle,undefined]) {
      hero.poseHands(false,0,0,-1.32);
      hero.poseArms(pose);
      hero.group.updateMatrixWorld(true);
      const tool=pose ? hero.posedFront.upper : hero.arm;
      const free=pose ? hero.posedBack.upper : hero.backArm;
      assert.ok(tool.visible && free.visible);
      assert.equal(hero.backArm.visible,!pose);
      assert.equal(hero.posedBack.upper.visible,!!pose);
      const a=tool.matrixWorld.elements,b=free.matrixWorld.elements;
      assert.ok((a[12]-b[12])*facing>0);
      assert.ok(b[14]>a[14]);
    }
  }
});

test('standing through a full idle cycle plays all five gestures with the requested bubbles', () => {
  const idle=new IdleAnimation();
  const seen=[];
  let current;
  for(let n=0;n<60*31;n++) {
    const pose=idle.update(1/60,true);
    if(pose?.move!==current && pose) seen.push([pose.move,pose.speech]);
    current=pose?.move;
  }
  assert.deepEqual(seen,[['whistle','♪'],['scratch',undefined],['shrug','...'],['bored','...'],['sleep','zzz'],['whistle','♪']]);
});

test('movement interrupts an idle gesture and restarts the delay before the next one', () => {
  const idle=new IdleAnimation();
  assert.equal(idle.update(3,true),undefined);
  assert.equal(idle.update(.3,true)?.move,'whistle');
  assert.equal(idle.update(0,false),undefined);
  assert.equal(idle.update(3,true),undefined);
  assert.equal(idle.update(.3,true)?.move,'scratch');
});

test('idle poses stay on the pixel grid through entry, holds and recovery', () => {
  const idle=new IdleAnimation(),hero=miner(true),closed=new Set();
  for(let n=0;n<60*30;n++) {
    const pose=idle.update(1/60,true);
    if(!pose) continue;
    if(pose.eyesClosed)closed.add(pose.move);
    for(const key of ['headX','headY','dip','shoulderLift','toeLift'])
      assert.ok(Number.isInteger(pose[key]),pose.move+' '+key);
    hero.poseArms(pose);
    for(const {upper,forearm} of [hero.posedBack,hero.posedFront]) {
      for(const joint of [upper,forearm]) {
        const turns=joint.rotation.z/(Math.PI/2);
        assert.ok(Math.abs(turns-Math.round(turns))<1e-10,pose.move);
      }
    }
  }
  assert.ok(closed.has('sleep'));
});

test('an action after a lifted shoulder restores normal reach and continuous angles', () => {
  const hero=miner(true),idle=new IdleAnimation();
  const rest=hero.posedBack.upper.position.y;
  for(let n=0;n<60*18;n++) {
    const pose=idle.update(1/60,true);
    if(pose?.move!=='shrug' || !pose.shoulderLift)continue;
    hero.poseArms(pose);
    assert.ok(hero.posedBack.upper.position.y>rest);
    hero.poseArms(undefined,{frontArm:.43,frontElbow:.7,backArm:1.04,backElbow:.2,weight:1});
    assert.equal(hero.posedBack.upper.position.y,rest);
    assert.equal(hero.posedFront.upper.position.y,rest);
    assert.equal(hero.posedFront.upper.rotation.z,.43);
    assert.equal(hero.posedBack.forearm.rotation.z,.2);
    return;
  }
  assert.fail('missing shrug');
});
