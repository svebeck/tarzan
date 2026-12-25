import assert from 'node:assert/strict';
import test from 'node:test';
import {actionPose,airAction,pointingArm,tiltedAim} from '../src/action-poses.ts';
import {travelGrip} from '../src/travel-art.ts';

test('vertical and diagonal aim use the original rig without switching on stick jitter',()=>{
  for(const sign of [-1,1]){
    for(const angle of [Math.PI/2,Math.PI/4])assert.ok(tiltedAim(sign*angle));
    const edge=sign*19*Math.PI/180;
    assert.equal(tiltedAim(edge,true),true);
    assert.equal(tiltedAim(edge,false),false);
    assert.equal(tiltedAim(0,true),false);
  }
});

test('jump poses follow vertical velocity and settle over two landing frames',()=>{
  const stages=[9,1,0,-1,-9].map(airAction);
  assert.deepEqual(stages,['rise','apex','apex','apex','fall']);
  const poses=['rise','apex','fall','land','recover','stand'].map(action=>actionPose(action,true));
  assert.equal(new Set(poses.map(p=>p.far)).size,1,'the carried handle stays in the same hand');
  assert.equal(new Set(poses.slice(0,3).map(p=>p.near)).size,3);
  assert.ok(poses[0].feet[0][1]>poses[2].feet[0][1]);
  assert.deepEqual(poses.slice(3).map(p=>p.dip),[2,1,0]);
});

test('swing sleeves follow the blade through a full circle with pixel-aligned grips',()=>{
  const frames=new Set();
  for(let degree=-180;degree<=180;degree++){
    const angle=degree*Math.PI/180;
    const frame=pointingArm(angle);
    frames.add(frame);
    const {x,y}=travelGrip(Math.abs(frame));
    assert.ok(Number.isInteger(x) && Number.isInteger(y));
    const dot=(Math.sign(frame)*x*Math.cos(angle)+y*Math.sin(angle))/Math.hypot(x,y);
    assert.ok(dot>Math.cos(22*Math.PI/180),String(degree));
  }
  assert.equal(frames.size,16);
  assert.ok(travelGrip(pointingArm(0,true)).x>travelGrip(pointingArm(0)).x);
});

test('swim strokes stagger the wrists, with a separate rest pose for treading water',()=>{
  const rest=actionPose('swim',false);
  assert.notEqual(rest.far,rest.near);
  const poses=Array.from({length:21},(_,i)=>actionPose('swim',true,i/20));
  for(const hand of ['near','far']){
    const sequence=poses.map(p=>p[hand]);
    assert.ok(sequence.every(frame=>travelGrip(Math.abs(frame))));
    assert.ok(sequence.some(frame=>frame<0) && sequence.some(frame=>frame>0));
    assert.equal(sequence[0],sequence.at(-1));
  }
  assert.ok(poses.findIndex(p=>p.far<0)<poses.findIndex(p=>p.near<0));
});
