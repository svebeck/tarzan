import test from 'node:test';
import assert from 'node:assert/strict';
import {BackgroundMix,combatGain,peakCurve} from '../src/audio-mix.ts';

test('melee stays close, distant attacks fade, boss cues remain audible',()=>{
  for(const boss of [true,false]){
    assert.equal(combatGain(3,boss),1);
    for(let i=1;i<=30;i++)assert.ok(combatGain(i,boss)<=combatGain(i-1,boss));
    assert.equal(combatGain(30,boss),boss ? .68 : 0);
  }
  assert.ok(combatGain(12,false)<.5);
});

test('peak protection preserves quiet samples and leaves headroom for stacked hits',()=>{
  const curve=peakCurve();
  for(let i=0;i<curve.length;i++){
    const x=2*i/(curve.length-1)-1;
    if(Math.abs(x)<=.75)assert.equal(curve[i],x);
    assert.ok(Math.abs(curve[i])<=.875);
    assert.ok(curve[i]===-curve[curve.length-1-i]);
    if(i)assert.ok(curve[i]>=curve[i-1]);
  }
});

test('overlapping warnings extend one dip across music and both ambience paths',()=>{
  const context={currentTime:1,createGain:()=>({
    context,connect(node){this.output=node;},
    gain:{events:[],cancelScheduledValues(t){this.events=this.events.filter(e=>e[1]<t);},
      setTargetAtTime(value,t){this.events.push([value,t]);}},
  })};
  const mix=new BackgroundMix(context,'master','dry','wet');
  const buses=[mix.music,mix.ambient,mix.submerged];
  assert.deepEqual(buses.map(bus=>bus.output),['master','dry','wet']);
  mix.duck(.5);
  context.currentTime=1.25;
  mix.duck(.1);
  for(const bus of buses)assert.deepEqual(bus.gain.events,[[.64,1],[1,1.5]]);
  mix.duck(.75);
  for(const bus of buses)assert.deepEqual(bus.gain.events,[[.64,1],[.64,1.25],[1,2]]);
  context.currentTime=1.5;
  mix.reset();
  for(const bus of buses)assert.deepEqual(bus.gain.events.at(-1),[1,1.5]);
});
