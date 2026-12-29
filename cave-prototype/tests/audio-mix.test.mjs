import test from 'node:test';
import assert from 'node:assert/strict';
import {BackgroundMix,combatGain,DemolitionMix,peakCurve} from '../src/audio-mix.ts';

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

test('a simultaneous demolition selects the closest blast, even across several physics ticks',()=>{
  for(const order of [1,-1]){
    const mix=new DemolitionMix();
    const events=[[5,.1],[4,.8],[2.5,.8],[3,.25]];
    if(order<0)events.reverse();
    for(const [radius,gain] of events){
      mix.ignite(.75,false);
      mix.blast(radius,gain);
    }
    assert.deepEqual(mix.flush(0),{kind:'blast',radius:4,gain:.8,secondary:false});
    assert.equal(mix.flush(.01),undefined);
  }
});

test('gas fronts and neighbours share the first boom and leave room for the next independent explosion',()=>{
  const mix=new DemolitionMix();
  for(let i=0;i<20;i++)mix.ignite(.7,true);
  mix.ignite(.2,false);
  assert.deepEqual(mix.flush(0),{kind:'fuse',gain:.7,submerged:true});
  mix.ignite(.55,false);
  assert.equal(mix.flush(.1),undefined);
  mix.blast(3,1);
  assert.equal(mix.flush(1).secondary,false);
  mix.blast(3,1);
  assert.equal(mix.flush(1.16),undefined);
  mix.ignite(1,false);
  assert.equal(mix.flush(1.17),undefined);
  mix.blast(3,1);
  const echo=mix.flush(1.32);
  assert.ok(echo.secondary && echo.gain>0 && echo.gain<.5);
  mix.blast(5,1);
  assert.equal(mix.flush(1.34),undefined);
  mix.blast(4,.9);
  assert.deepEqual(mix.flush(2.4),{kind:'blast',radius:4,gain:.9,secondary:false});
});
