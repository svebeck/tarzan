import assert from 'node:assert/strict';
import test from 'node:test';
import { fluidRibbons, fluidPatches } from '../src/fluid-surface.ts';

function channel() {
  const width=10, height=10;
  const water=new Float32Array(width*height), stone=new Uint8Array(width*height);
  return {
    fill(x,y,amount) { water[x+y*width]=amount; },
    floor(x,top) { for(let y=0;y<top;y++) stone[x+y*width]=1; },
    rock(x,y) { stone[x+y*width]=1; },
    render(time=0) { return fluidRibbons(water,stone,width,height,time); },
    patches(time=0) { return fluidPatches(water,stone,width,height,time); },
  };
}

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

test('branching water at an overhang preserves the gap and emits no internal top face', () => {
  const c=channel();
  for(let y=2;y<=7;y++) c.fill(3,y,.9);
  for(const y of [2,3,6,7]) c.fill(4,y,.9);
  c.rock(4,4);
  const mesh=c.render();
  const left=mesh.filter(r=>r.right.x===4),right=mesh.filter(r=>r.left.x===4);
  assert.deepEqual(left.map(r=>r.right),right.map(r=>r.left));
  assert.equal(left[0].left.cap,0);
  assert.ok(left[0].right.top<left[1].right.bottom);
});
