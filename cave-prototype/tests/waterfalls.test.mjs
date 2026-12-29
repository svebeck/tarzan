import test from 'node:test';
import assert from 'node:assert/strict';
import {storyChapter} from '../src/story.ts';
import {weatherFloor} from '../src/weather.ts';
import {WIDTH} from '../src/generator.ts';
import {Cave} from '../src/cave.ts';
import {fluidPatches} from '../src/fluid-surface.ts';
import {activeFalls,fallAt,fallingStreams,fallVelocity,rushLevel,streamContact} from '../src/water-spray.ts';
import {liquidGeometry} from '../src/art.ts';
import {basinSheet} from '../src/cave-trials.ts';

test('Flooded Idols keeps a flooded vault under the dry ridge between waterfalls',()=>{
  const chapter=storyChapter(150);
  const {water,swamp,solid}=chapter.level.layout;
  const rain=weatherFloor(chapter);
  for(let x=59;x<65;x++){
    assert.equal(rain[x],27);
    for(let y=16;y<19;y++){
      const i=x+y*WIDTH;
      assert.equal(water[i],solid[i] ? 0 : 1);
      assert.equal(swamp[i],water[i]);
    }
  }
  assert.equal(water[60+17*WIDTH],1);
});

function drain(hot=false){
  const width=12,height=12;
  const cave=new Cave(0,{width,height,solid:new Uint8Array(144),water:new Float32Array(144),lava:new Float32Array(144)});
  const mass=hot?cave.lava:cave.water;
  const game={cave,machinery:{}};
  const cell=y=>5+y*width;
  cave.solid[cell(0)]=1;
  cave.solid[cell(8)-1]=1;
  mass[cell(9)-1]=.9;
  const fill=(bottom,density,acid=0)=>{
    for(let i=bottom;i<=9;i++){
      mass[cell(i)]=density;
      cave.swamp[cell(i)]=density*acid;
    }
  };
  const render=()=>fluidPatches(mass,cave.solid,width,height,0,hot,undefined,cave.swamp);
  return {game,mass,cell,fill,render};
}

test('drain front, contact, landing, sound and dry frame follow the same flow',()=>{
  const {game,mass,cell,fill,render}=drain();
  mass[cell(1)]=1;
  fill(5,.16);
  const patches=render();
  const drops=fallingStreams(patches);
  assert.equal(drops.length,1);
  assert.equal(drops[0].landed,false);
  assert.equal(drops[0].bottom,5);
  assert.ok(drops[0].top>=9);
  assert.equal(fallAt(game,5.5,4.2),undefined);
  assert.equal(fallAt(game,6.45,7),undefined);
  assert.equal(streamContact({},patches,5.5,7).drop,drops[0]);
  assert.deepEqual(fallAt(game,5.5,7),drops[0]);
  assert.ok(!patches.some(p=>p.surface && p.surface[0].y>=5 && p.surface[0].y<8));
  fill(2,.16);
  const [full]=fallingStreams(render());
  assert.equal(full.landed,true);
  assert.ok(rushLevel([full],5.5,full.bottom)>rushLevel([full],5.5,full.top));
  assert.equal(rushLevel([full],30,full.bottom),0);
  assert.equal(rushLevel([full,full],5.5,5),rushLevel([full],5.5,5));
  fill(2,.03);
  const [weak]=fallingStreams(render());
  assert.ok(weak.half<full.half && weak.power<full.power);
  assert.ok(fallVelocity(3,weak,1/60)>fallVelocity(3,full,1/60));
  assert.equal(fallVelocity(-9,full,1/60),-9);
  fill(2,0);
  assert.deepEqual(fallingStreams(render()),[]);
  assert.equal(fallAt(game,5.5,6),undefined);
});

test('acid in a thin stream stays distinct from a clean pool, and vice versa',()=>{
  const {game,mass,cell,fill,render}=drain();
  mass[cell(1)]=mass[cell(2)]=1;
  fill(3,.08,1);
  assert.equal(fallAt(game,5.5,6).mud,1);
  const patches=render();
  assert.ok(patches.filter(p=>p.drop).every(p=>p.mud===1));
  const mesh=liquidGeometry(patches,false,false,false,false,true);
  const data=mesh.getAttribute('waterData');
  assert.ok(Array.from({length:data.count},(_,i)=>data.getW(i)).some(d=>d>3));
  mesh.dispose();
  fill(3,.08);
  game.cave.swamp[cell(1)]=game.cave.swamp[cell(2)]=1;
  assert.equal(fallAt(game,5.5,6).mud,0);
});

test('molten pour has its own streaks and lands above a deep pool',()=>{
  const {game,mass,cell,fill,render}=drain(true);
  mass[cell(1)]=mass[cell(2)]=1;
  fill(3,.16);
  const [drop]=fallingStreams(render());
  assert.ok(drop.hot && drop.landed && drop.bottom>3);
  assert.deepEqual(fallAt(game,5.5,5),drop);
  assert.equal(fallAt(game,5.5,1.5),undefined);
  const mesh=liquidGeometry(render(),true);
  assert.ok(mesh.getAttribute('lavaDrop').array.some(v=>v>2));
  mesh.dispose();
  fill(3,0);
  assert.deepEqual(fallingStreams(render()),[]);
});

test('frozen falls, painted backgrounds and dry wheels exert no force or sound',()=>{
  const scene={alpine:{id:124,frozenSeconds:()=>4}};
  assert.deepEqual(activeFalls(scene),[]);
  assert.deepEqual(activeFalls({river:{id:151}}),[]);
  assert.deepEqual(activeFalls({trial:{basinFlow:0}}),[]);
  scene.alpine.frozenSeconds=()=>-1;
  assert.equal(activeFalls(scene).length,3);
  const wheel={basinFlow:.25,hoistTime:.04};
  assert.equal(basinSheet(wheel).landed,false);
  wheel.hoistTime=.3;
  const [stream]=activeFalls({trial:wheel});
  assert.equal(stream.landed,true);
  assert.equal(stream.power,.5);
  const deep=activeFalls({expedition:{}});
  assert.equal(deep.length,2);
  assert.equal(fallVelocity(0,deep[0],.1),-2.6);
});
