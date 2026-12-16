import assert from 'node:assert/strict';
import test from 'node:test';
import { IdleAnimation } from '../src/idle-animation.ts';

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
