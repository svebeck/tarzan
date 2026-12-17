import assert from 'node:assert/strict';
import test from 'node:test';
import { STRIKE_TICK, SWING_TICKS, toolSwing } from '../src/tool-swing.ts';

test('tool swings clear the helmet, strike on cue and recover at every aim angle',()=>{
  for(let i=-8;i<=8;i++) {
    const aim=i*Math.PI/16;
    const pose=t=>toolSwing(t,aim,aim,false);
    const hit=pose(STRIKE_TICK);
    assert.equal(hit.angle,aim);
    assert.ok(hit.tail-hit.lead>1.7 && hit.opacity>.7);
    const frames=Array.from({length:SWING_TICKS*4+1},(_,n)=>pose(n/4));
    const raised=Math.max(...frames.map(p=>p.angle));
    const finish=Math.min(...frames.map(p=>p.angle));
    assert.ok(raised>Math.PI/2 && raised-finish>Math.PI*.9);
    assert.ok(frames.some(p=>Math.sin(p.angle)>.94 && p.lift>.18 && p.opacity>.1));
    const rest=frames.at(-1);
    assert.equal(rest.angle,aim);
    assert.equal(rest.active,0);
    assert.equal(rest.opacity,0);
    assert.equal(rest.size,1);
  }
});

test('a blocked tool recoils from contact without swinging through the guard',()=>{
  const aim=.5;
  for(let tick=STRIKE_TICK;tick<SWING_TICKS;tick+=.25) {
    const pose=toolSwing(tick,aim,aim,true);
    assert.ok(pose.angle>=aim);
    assert.ok(Math.abs(pose.angle+pose.lead-aim)<1e-6);
  }
});
