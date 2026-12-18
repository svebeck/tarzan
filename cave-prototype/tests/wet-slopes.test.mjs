import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {WIDTH,HEIGHT,Material} from '../src/cave.ts';
import {Weather} from '../src/weather.ts';

await RAPIER.init();

function hillside(t,{direction=1,stream=false,rain=false,roof=false,flat=false}={}) {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
  for(let col=0;col<WIDTH;col++) {
    const x=direction>0 ? col : WIDTH-col-1;
    const top=col<18 ? 42 : col<30 || flat ? 34 : Math.max(25,63-col);
    for(let y=0;y<top;y++) solid[x+y*WIDTH]=Material.Stone;
    if(stream && col>=18 && col<29) for(let y=34;y<37;y++) water[x+y*WIDTH]=1;
    if(roof) solid[x+44*WIDTH]=Material.Stone;
  }
  const spawn={x:direction>0 ? 31.05 : WIDTH-31.05,y:flat ? 34.81 : 33.48};
  const level={layout:{solid,water,lava:water.slice()},spawn,pickups:[],crates:[],startingGear:[]};
  const game=new Game(undefined,level);
  t.after(()=>game.dispose());
  if(rain) game.weather=new Weather({level,outdoors:true,environment:'forest',rain:true});
  return game;
}

test('rain only makes exposed slopes slippery and the miner can still climb against it',t=>{
  for(const options of [{},{rain:true,roof:true},{rain:true,flat:true},{rain:true}]) {
    const g=hillside(t,options),x=g.player.translation().x;
    for(let i=0;i<60;i++) g.step(0);
    const slip=g.player.translation().x-x;
    if(options.rain && !options.roof && !options.flat) {
      assert.ok(slip>.4 && slip<1.3,slip);
      for(let i=0;i<24;i++) g.step(-1);
      assert.ok(g.player.translation().x<x);
    } else assert.ok(Math.abs(slip)<.05,slip);
  }
});

for(const direction of [1,-1]) {
  test('a released stream carries the miner down a ramp and stops on the flat, direction '+direction,t=>{
    const g=hillside(t,{direction,stream:true}),x=g.player.translation().x;
    let peak=0;
    for(let i=0;i<120;i++) {
      g.step(0);
      if(g.wetSlide) peak=Math.max(peak,direction*g.slideSpeed);
    }
    assert.ok(peak>7,peak);
    assert.ok((g.player.translation().x-x)*direction>7);
    assert.equal(g.wetSlide,0);
    assert.ok(Math.abs(g.player.linvel().x)<.05);
    assert.equal(g.cave.slopeFlow(x,32.6,direction),0);
  });
}

test('the miner can jump clear of a waterslide',t=>{
  const g=hillside(t,{stream:true});
  for(let i=0;i<26;i++) g.step(0);
  assert.ok(g.wetSlide>0);
  g.jump();
  g.step(0);
  assert.ok(g.jumped && g.player.linvel().y>7);
  assert.equal(g.wetSlide,0);
});
