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

function drain(hot=false,bank=-1){
  const width=12,height=12;
  const cave=new Cave(0,{width,height,solid:new Uint8Array(144),water:new Float32Array(144),lava:new Float32Array(144)});
  const mass=hot?cave.lava:cave.water;
  const game={cave,machinery:{}};
  const cell=y=>5+y*width;
  cave.solid[cell(0)]=1;
  cave.solid[cell(8)+bank]=1;
  mass[cell(9)+bank]=.9;
  const fill=(bottom,density,acid=0)=>{
    for(let i=bottom;i<=9;i++){
      mass[cell(i)]=density;
      cave.swamp[cell(i)]=density*acid;
    }
  };
  const render=()=>fluidPatches(mass,cave.solid,width,height,0,hot,undefined,cave.swamp);
  return {game,mass,cell,fill,render};
}

test('thin spills turn at either ledge and keep the spray and shader on the same axis',()=>{
  for(const bank of [-1,1]){
    const {game,mass,cell,fill,render}=drain(false,bank);
    mass[cell(1)]=1;
    fill(2,.03);
    mass[cell(9)-bank]=.015;
    mass[cell(10)]=.02;
    const patches=render();
    const [drop]=fallingStreams(patches);
    const edge=5.5+bank*.5;
    const overhang=x=>(edge-x)*bank;
    assert.ok(drop.landed && overhang(drop.x)>drop.half && overhang(drop.x)<.3);
    const lip=patches.filter(p=>!p.drop).flatMap(p=>p.face).filter(v=>v.y>8.8);
    assert.ok(lip.some(v=>Math.abs(v.x-drop.x)<1e-6));
    assert.ok(lip.every(v=>overhang(v.x)<.3 && v.y<10));
    assert.deepEqual(fallAt(game,drop.x,7),drop);
    assert.equal(fallAt(game,edge-bank*.86,7),undefined);
    for(const cold of [false,true]){
      const mesh=liquidGeometry(patches.filter(p=>p.drop),false,false,cold);
      const data=mesh.getAttribute('waterData');
      assert.ok(data.count>0);
      for(let i=0;i<data.count;i++){
        assert.ok(data.getX(i)<0 && data.getX(i)>-.05);
        assert.ok(Math.abs(data.getZ(i)-(cold ? -drop.x : drop.x))<1e-6);
      }
      mesh.dispose();
    }
  }
});

test('the first rush over a ledge distinguishes lateral spray from a second full stream',()=>{
  const {mass,cell,fill,render}=drain();
  fill(4,.18);
  for(let row=4;row<=9;row++)mass[cell(row)+1]=row===9 ? .04 : .17;
  const drops=fallingStreams(render());
  assert.equal(drops.length,1);
  assert.ok(drops[0].x<5.5);
  for(let row=4;row<=9;row++)mass[cell(row)+1]=.18;
  assert.deepEqual(fallingStreams(render()).map(d=>d.x),[5.5,6.5]);
});

test('removing a single sand tile in Sandfall Cavern draws evenly from the deep pool',()=>{
  const {layout}=storyChapter(13).level;
  const cave=new Cave(0,layout);
  for(let n=0;n<60;n++)cave.flow();
  const level=x=>cave.waterSurfaceAt(x+.5,28.5);
  const initial=level(31);
  cave.fracture(32,25);
  for(let n=0;n<40;n++){
    cave.flow();
    const heights=[27,28,29,30,31].map(level);
    assert.ok(Math.max(...heights)-Math.min(...heights)<.1,'no single-column drawdown');
    assert.ok(Math.min(...heights)>initial-.2,'a single cut only lowers the pool slightly');
  }
  assert.ok(cave.water[32+25*WIDTH]>.99);
  assert.ok(Math.abs(initial-level(31)-1/8)<.01,'one tile of volume shared by eight surface tiles');
});

for(const freeFlow of [false,true]){
  test(`${freeFlow?'Free flow':'Story'} fills submerged cuts without a waterfall below the surface ledge`,()=>{
    const width=14,height=16,size=width*height;
    const cave=new Cave(0,{width,height,water:new Float32Array(size),solid:new Uint8Array(size),lava:new Float32Array(size)});
    cave.freeFlow=freeFlow;
    const {solid,water}=cave;
    solid.fill(1);
    for(let y=3;y<=11;y++)for(let x=2;x<=11;x++){
      if(y<11 && (x===2 || x===11))continue;
      solid[x+y*width]=0;
      water[x+y*width]=1;
    }
    const volume=()=>water.reduce((sum,n)=>sum+n,0);
    const initial=volume();
    for(const [x,y] of [[2,4],[11,4],[5,2]]){
      cave.openGate(x,y,1);
      for(let tick=0;tick<30;tick++){
        cave.flow();
        assert.ok(water[x+y*width]>0,'water enters the new pocket immediately');
        assert.ok(Math.abs(volume()-initial)<.0001);
        for(let col=3;col<=10;col++)assert.ok(cave.isWaterAt(col+.5,7.5));
        assert.equal(fallingStreams(fluidPatches(water,solid,width,height,0)).length,0);
      }
    }
  });
}

for(const freeFlow of [false,true])for(const widths of [[1],[1,1,1],[1,2,3,5,8]]){
  test(`${freeFlow?'Free flow':'Story'} drains ${widths.join('+')} tile openings without floating pools or missing lanes`,()=>{
    const width=widths.reduce((sum,n)=>sum+n+1,9),height=20,size=width*height;
    const cave=new Cave(0,{width,height,water:new Float32Array(size),solid:new Uint8Array(size),lava:new Float32Array(size)});
    cave.freeFlow=freeFlow;
    const {solid,water}=cave;
    solid.fill(1);
    for(let y=2;y<height-1;y++)for(let x=1;x<width-1;x++){
      const i=x+y*width;
      if(y!==9)solid[i]=0;
      if(y>=10 && y<13)water[i]=1;
    }
    const lanes=[];
    let start=5;
    for(const count of widths){
      for(let x=start;x<start+count;x++){
        lanes.push(x);
        cave.openGate(x,9,1);
      }
      start+=count+1;
    }
    const render=()=>fluidPatches(water,solid,width,height,0);
    for(let tick=1;tick<=160;tick++){
      cave.flow();
      if(![4,10,18,40,160].includes(tick))continue;
      const patches=render(),drops=fallingStreams(patches);
      if(tick===4){
        assert.deepEqual(drops.map(d=>Math.floor(d.x)),lanes);
        assert.ok(patches.every(p=>p.drop || p.face.every(v=>v.y>9)), 'no floating pools under the outlets');
      }
      if(tick===10)assert.ok(drops.some(d=>d.landed));
      if(tick===160)assert.equal(drops.length,0);
      for(const drop of drops){
        const col=Math.floor(drop.x);
        assert.ok(lanes.includes(col),'rock dividers block the flow');
        assert.ok(water[col+Math.floor(drop.top-.001)*width]>0,'water at the source');
        assert.ok(drop.top>drop.bottom);
      }
    }
  });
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
