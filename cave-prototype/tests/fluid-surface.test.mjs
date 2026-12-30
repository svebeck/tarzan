import assert from 'node:assert/strict';
import test from 'node:test';
import { sprayContact } from '../src/water-spray.ts';
import { fluidRibbons, fluidPatches, touchesLava, waterCrossing } from '../src/fluid-surface.ts';

function channel() {
  const width=10, height=10;
  const water=new Float32Array(width*height), stone=new Uint8Array(width*height);
  return {
    fill(x,y,amount) { water[x+y*width]=amount; },
    floor(x,top) { for(let y=0;y<top;y++) stone[x+y*width]=1; },
    rock(x,y) { stone[x+y*width]=1; },
    render(time=0,lava=false) { return fluidRibbons(water,stone,width,height,time,lava); },
    patches(time=0,lava=false) { return fluidPatches(water,stone,width,height,time,lava); },
    lavaContact(x,y,time=0) { return touchesLava(water,stone,width,height,time,{x,y}); },
  };
}

function covers(patches,x,y) {
  return patches.some(({face})=>face.every((a,i)=>{
    const b=face[(i+1)%face.length];
    return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)<=1e-8;
  }));
}

test('water and lava fill against the sides of submerged rock and bank tips', () => {
  for(const lava of [false,true]) for(const bank of [false,true]) {
    const c=channel();
    for(let x=2;x<=7;x++) {
      c.floor(x,2);
      for(let y=2;y<=6;y++) c.fill(x,y,1);
    }
    if(bank) for(let x=0;x<=3;x++) c.rock(x,4);
    c.rock(4,4);
    const patches=c.patches(0,lava);
    assert.ok(covers(patches,5.18,4.52));
    assert.ok(covers(patches,4.90,4.38));
    assert.ok(covers(patches,4.90,4.62));
    if(!bank) assert.ok(covers(patches,3.83,4.52));
    assert.equal(covers(patches,4.70,4.55),false,'the fluid is clipped to the rock face');
    assert.equal(covers(patches,5.30,7.2),false,'no fluid appears above the pool');
    if(lava) {
      assert.equal(c.lavaContact(5.18,4.52),true,'local lava contact agrees with the rendered pool');
      assert.equal(c.lavaContact(4.70,4.55),false);
    }
  }
});

test('a moving film joins across sloped floors with one shared shoreline and shallow cap', () => {
  const c=channel();
  for(let x=2;x<=6;x++) { c.floor(x,8-x); c.fill(x,8-x,.18-.02*x); }
  for(const time of [0,.5,1.3]) {
    const mesh=c.render(time);
    for(let x=3;x<=6;x++) {
      const a=mesh.find(r=>r.right.x===x).right;
      const b=mesh.find(r=>r.left.x===x).left;
      assert.deepEqual(a,b);
      assert.equal(a.bottom,8.5-x);
      assert.ok(a.top>a.bottom && a.top-a.bottom<.2);
      assert.ok(a.cap>0 && a.cap<.25);
    }
    const tip=mesh.at(-1).right;
    assert.equal(tip.cap,0);
    assert.equal(tip.bottom,tip.top);
  }
});

function shoreline(patches) {
  const intervals=patches.flatMap(p=>p.surface ? [p.surface] : []).sort((a,b)=>a[0].x-b[0].x);
  const runs=[];
  for(const [a,b] of intervals) {
    const last=runs.at(-1);
    if(last && Math.abs(last[1].x-a.x)<1e-8 && Math.abs(last[1].y-a.y)<1e-8) last[1]=b;
    else runs.push([a,b]);
  }
  return runs;
}

test('a resting waterline reaches both sloping banks at the exact fill height', () => {
  const c=channel();
  for(let x=1;x<9;x++) {
    const peak=x===2 || x===5 || x===8;
    c.floor(x,peak ? 4 : 3);
    if(!peak && x>2) c.fill(x,3,.75);
  }
  for(const time of [0,2]) {
    const runs=shoreline(c.patches(time));
    assert.deepEqual(runs.map(r=>r.map(p=>[p.x,p.y])),[
      [[2.75,3.75],[5.25,3.75]], [[5.75,3.75],[8.25,3.75]]
    ]);
  }
});

test('water in a partly filled diamond-shaped pocket follows all four walls', () => {
  const c=channel();
  for(let x=3;x<=5;x++) for(let y=2;y<=4;y++) if(x!==4 || y!==3) c.rock(x,y);
  c.fill(4,3,.75);
  const patches=c.patches();
  const [surface]=shoreline(patches);
  assert.deepEqual(surface.map(p=>[p.x,p.y]),[[4.25,3.75],[4.75,3.75]]);
  assert.ok(surface.every(p=>p.cap===1),'the pool reaches the rear wall even at partial fill');
  let area=0;
  for(const {face} of patches) for(let k=0;k<face.length;k++) {
    const a=face[k], b=face[(k+1)%face.length];
    assert.ok(Math.abs(a.x-4.5)+Math.abs(a.y-3.5)<=.5+1e-8);
    area+=(b.x-a.x)*(a.y+b.y)*.5;
  }
  assert.ok(Math.abs(area-.4375)<1e-8);
});

test('stacked wet cells have a single surface while a genuine air pocket remains open', () => {
  const c=channel();
  for(const x of [3,4]) {
    c.floor(x,2); c.fill(x,2,.75); c.fill(x,3,.1);
    c.fill(x,6,.25);
  }
  const edge=c.render().filter(r=>r.right.x===4).map(r=>r.right);
  assert.equal(edge.length,2);
  assert.ok(Math.abs(edge[0].top-2.85)<.035);
  assert.equal(edge[1].bottom,6);
});

test('thin runoff can connect to a pool but stops at a dry gap',()=>{
  const c=channel();
  c.floor(4,1);
  c.fill(4,1,1);
  c.rock(3,6);
  c.fill(3,7,.6);
  for(let y=4;y<=7;y++)c.fill(4,y,.08);
  const streams=()=>c.patches().filter(p=>p.fall);
  assert.ok(covers(streams(),4.5,6.5));
  assert.ok(!covers(streams(),4.5,3.5));
  assert.equal(sprayContact({},streams(),4.5,6.5),4.5);
  assert.equal(sprayContact({},streams(),4.5,3.5),undefined);
  assert.equal(sprayContact({},streams(),5.3,6.5),undefined);
  c.fill(4,2,.003);
  c.fill(4,3,.003);
  assert.ok(covers(streams(),4.5,3.5));
  assert.equal(sprayContact({},streams(),4.5,3.5),4.5);
  assert.equal(sprayContact({},c.patches(),4.5,1.3),undefined);
  assert.ok(c.patches().every(({surface})=>!surface || surface.every(v=>v.y<3 || v.y>=6)));
  assert.ok(c.patches(0,true).every(p=>!p.fall));
});

test('branching water at an overhang preserves the gap and emits no internal top face', () => {
  const c=channel();
  for(let y=2;y<=7;y++) c.fill(3,y,.9);
  for(const y of [2,3]) c.fill(4,y,1);
  for(const y of [6,7]) c.fill(4,y,.9);
  c.rock(4,4);
  const mesh=c.render();
  const left=mesh.filter(r=>r.right.x===4),right=mesh.filter(r=>r.left.x===4);
  assert.deepEqual(left.map(r=>r.right),right.map(r=>r.left));
  assert.equal(left[0].left.cap,0);
  assert.ok(left[0].right.top<left[1].right.bottom);
});

test('a higher pool meets the rock above a flooded passage', () => {
  for(const lava of [false,true]) {
    const c=channel();
    c.floor(3,2);
    c.floor(4,2);
    c.fill(3,2,.94);
    c.fill(3,3,1);
    for(let y=4;y<=6;y++) c.rock(3,y);
    for(let y=2;y<=5;y++) c.fill(4,y,1);

    const patches=c.patches(0,lava);
    assert.ok(covers(patches,4.05,5.75),'the pool reaches the wall above the passage');
    assert.equal(covers(patches,3.8,5.75),false,'the fluid is clipped inside the solid bank');
    assert.equal(covers(patches,4.2,6.12),false,'the pool stays below its surface');
  }
});

test('a partly filled excavation does not pull the surface down the rock wall',()=>{
  for(const bank of [3,5])for(const amount of [.1,.48,.93,1]){
    const c=channel();
    c.floor(4,2);
    c.floor(bank,2);
    c.floor(8-bank,8);
    for(let y=2;y<7;y++)c.fill(4,y,1);
    c.fill(4,7,.35);
    c.fill(bank,2,amount);
    for(let y=3;y<=7;y++)c.rock(bank,y);
    const patches=c.patches();
    const edge=bank===3 ? 4 : 5;
    assert.ok(covers(patches,edge+(4-bank)*.02,7.3),'pool stays full right up to the wall');
    assert.ok(!covers(patches,edge-(4-bank)*.02,6.5),'solid rock stays dry');
    assert.ok(!patches.some(p=>p.surface?.some(v=>v.y>3.5 && v.y<7.3)),'no lip down the wall');
  }
});

test('a full column remains continuous beside a submerged divider when the lower band is compacted', () => {
  for(const lava of [false,true]) {
    const c=channel();
    c.floor(3,2);
    c.floor(4,2);
    for(let y=2;y<=6;y++) c.fill(3,y,1);
    c.fill(4,2,.94);
    c.fill(4,3,1);
    c.rock(4,4);
    c.fill(4,5,1);
    c.fill(4,6,1);

    const patches=c.patches(0,lava);
    assert.ok(covers(patches,3.85,4.47),'the open side of the divider has no wedge');
    assert.equal(covers(patches,4.15,4.5),false,'the divider still excludes liquid');
  }
});

test('lava undercut across adjacent columns stays joined to the pool feeding it', () => {
  const c=channel();
  for(const x of [2,3,6,7]) {
    c.floor(x,5);
    c.fill(x,5,.9); c.fill(x,6,.9);
  }
  for(const x of [4,5]) for(let y=2;y<=6;y++) c.fill(x,y,.16);

  const ribbons=c.render(0,true);
  for(const x of [4,5,6]) {
    const left=ribbons.filter(r=>r.right.x===x).map(r=>r.right);
    const right=ribbons.filter(r=>r.left.x===x).map(r=>r.left);
    assert.equal(left.length,1);
    assert.deepEqual(left,right);
    assert.ok(left[0].top>6 && left[0].bottom<5);
    assert.equal(left[0].cap,0,'no pool highlight across the falling lava');
  }
});

test('a thin lava film on a slope is safe while a visible pool can touch the miner', () => {
  const c=channel();
  for(let x=1;x<9;x++) c.floor(x,x>=4 ? 4 : 3);
  for(const time of [0,.5,1.3]) {
    c.fill(3,3,.04);
    assert.equal(c.lavaContact(3.5,3.01,time),false);

    c.fill(3,3,.26);
    assert.equal(c.lavaContact(3.5,3.03,time),true);
    assert.equal(c.lavaContact(3.5,3.4,time),false);
    assert.equal(c.lavaContact(3.95,3.45,time),false,'the bevel clips the lava away here');

    c.fill(3,3,.72);
    assert.equal(c.lavaContact(3.5,3.51,time),true,'the grid seam does not split a deep pool into thin films');
    assert.equal(c.lavaContact(3.95,3.48,time),true,'rising lava reaches the same spot on the slope');
  }
});

test('a splash follows the exposed waterline when entering or leaving a sloped pool', () => {
  const c=channel();
  for(let x=3;x<=5;x++) {
    c.floor(x,7-x);
    c.fill(x,7-x,.8);
  }
  const surfaces=c.patches().flatMap(p=>p.surface ? [p.surface] : []);
  const above={x:4,y:5}, below={x:4,y:3};
  const entry=waterCrossing(surfaces,above,below);
  const exit=waterCrossing(surfaces,below,above);
  assert.ok(entry.entering);
  assert.deepEqual(exit,{...entry,entering:false});
  assert.ok(Math.abs(entry.y-4.3)<1e-6);
  assert.equal(waterCrossing(surfaces,{x:2,y:5},{x:2,y:3}),undefined);
  assert.equal(waterCrossing(surfaces,{x:3.75,y:3.5},{x:4.25,y:3.6}),undefined);
});
