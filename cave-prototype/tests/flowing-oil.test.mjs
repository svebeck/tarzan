import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Cave,Material as M} from '../src/cave.ts';
import {Game,STEP} from '../src/game.ts';
import {Goldshaft} from '../src/goldshaft.ts';
import {OilFire} from '../src/oil-fire.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';
import {fluidPatches} from '../src/fluid-surface.ts';
import {fallAt,fallingStreams} from '../src/water-spray.ts';

await RAPIER.init();
const width=19,height=23,size=width*height,cell=(x,y)=>x+y*width;
function room(){
  const cave=new Cave(0,{width,height,solid:new Uint8Array(size),water:new Float32Array(size),lava:new Float32Array(size)});
  cave.freeFlow=true;
  for(let i=0;i<size;i++)if(i<width || i%width===0 || i%width===width-1)cave.solid[i]=M.Bedrock;
  return cave;
}

for(const kind of ['water','lava','acid'])test(kind+' stays below a single breach until impact',()=>{
  const cave=room(),hot=kind==='lava',mass=hot?cave.lava:cave.water;
  for(let x=1;x<width-1;x++){
    cave.solid[cell(x,14)]=M.Stone;
    for(let y=15;y<18;y++){
      mass[cell(x,y)]=1;
      if(kind==='acid')cave.swamp[cell(x,y)]=1;
    }
  }
  cave.openGate(9,14,1);
  let impact=false,checks=0;
  for(let tick=0;tick<150;tick++){
    cave.flow();
    for(let x=1;x<width-1;x++)if(x!==9)assert.equal(mass[cell(x,9)],0);
    if(tick%4)continue;
    const drops=fallingStreams(fluidPatches(mass,cave.solid,width,height,0,hot,undefined,cave.swamp));
    const jets=drops.filter(d=>d.bottom<9 && d.top>9);
    assert.ok(jets.length<=1);
    if(!jets.length)continue;
    const [jet]=jets;
    assert.equal(jet.x,9.5);
    assert.equal(!!jet.hot,hot);
    if(kind==='acid')assert.ok(jet.mud>.99);
    assert.ok(fallAt({cave,machinery:{}},9.5,9));
    if(!hot)assert.equal(cave.isWaterAt(9.5,9),false);
    if(jet.landed)impact=true;
    checks++;
  }
  assert.ok(impact && checks>5);
  assert.ok(Math.abs(mass.reduce((a,b)=>a+b,0)-51)<.001);
});

test('a five-tile breach keeps its central curtain until the trailing edge passes',()=>{
  const cave=room();
  for(let x=1;x<width-1;x++){
    cave.solid[cell(x,14)]=M.Stone;
    for(let y=15;y<19;y++)cave.water[cell(x,y)]=1;
  }
  for(let x=7;x<=11;x++)cave.openGate(x,14,1);
  for(let n=0;n<3;n++)cave.flow();
  assert.ok(fallAt({cave,machinery:{}},9.5,13).top>=15);
  for(let n=3;n<8;n++)cave.flow();
  // The middle has drained faster than the edges. Its tail is still
  // falling through row 10 with genuine dry air above it.
  assert.equal(fallAt({cave,machinery:{}},9.5,13),undefined);
  for(let x=7;x<=11;x++){
    const drop=fallAt({cave,machinery:{}},x+.5,10);
    assert.ok(drop && drop.top>10 && drop.bottom<=10);
    assert.equal(cave.isWaterAt(x+.5,10),false);
  }
  for(let n=0;n<600;n++)cave.flow();
  assert.equal(fallAt({cave,machinery:{}},9.5,10),undefined);
});

test('a finite dose flows off a shelf, floats, spreads fire and burns away',()=>{
  const cave=room(),i=cell(9,7);
  cave.solid[i]=M.OilShale;
  cave.solid[i-width]=M.Stone;
  for(let x=1;x<width-1;x++){
    cave.water[cell(x,1)]=1;
    cave.water[cell(x,2)]=.6;
  }
  const oil=new OilFire(cave);
  cave.onTileBroken=()=>oil.release(i);
  for(let hit=0;hit<2;hit++)cave.dig(9,7,9.5,8.5,'pickaxe');
  assert.equal(cave.solid[i],M.Air);
  for(let n=0;n<60;n++)oil.step(STEP);
  const patches=[...oil.slicks.values()];
  assert.equal(patches.reduce((n,s)=>n+s.units,0),6);
  assert.ok(patches.some(s=>s.x<9) && patches.some(s=>s.x>10));
  assert.ok(patches.every(s=>Math.abs(s.y-2.6)<.01));
  oil.ignite(patches[0].index);
  for(let n=0;n<130;n++)oil.step(STEP);
  assert.ok(patches.every(s=>oil.burning(s.index)));
  assert.equal(oil.contact(9.5,2.1,false,false,true),true);
  assert.equal(oil.contact(9.5,.9,false,false,true),false);
  for(let n=0;n<300;n++)oil.step(STEP);
  assert.equal(oil.slicks.size,0);
});

test('concentrated Goldshaft acid preserves fire on shale until diluted',()=>{
  const c=room(),i=cell(5,1);
  c.solid[i]=M.OilShale;
  c.water[i+width]=c.swamp[i+width]=1;
  const oil=new OilFire(c,true);
  oil.contact(5.5,2,false,true);
  for(let n=0;n<45;n++)oil.step(STEP);
  assert.ok(oil.tiles.get(i).age>0);
  c.swamp[i+width]=.15;
  oil.step(STEP);
  assert.equal(oil.tiles.get(i).age,0);
});

test('Expedition preserves a mined spill across snapshot and resume',t=>{
  const {game}=resumeWorld(1479);
  t.after(()=>game.dispose());
  const c=game.cave;
  for(let hit=0;hit<2;hit++)c.dig(188,47,188.5,48.5,'pickaxe');
  const i=188+47*c.width;
  game.oil.ignite(i);
  assert.ok(game.oil.slicks.get(i).age<0);
  const loaded=resumeWorld(1479,structuredClone(snapshot(game,1479,1,'shovel'))).game;
  t.after(()=>loaded.dispose());
  assert.deepEqual(loaded.oil.save(),game.oil.save());
  assert.equal(loaded.cave.solid[i],M.Air);
});

test('burning surface oil lights a Goldshaft keg and survives moving the mine window and reloading',t=>{
  const mine=new Goldshaft(1479),game=new Game(1479,mine.level());
  t.after(()=>game.dispose());
  const keg=[...game.powder.charges.values()].find(c=>c.barrel && c.x===122.5 && c.y===158.5);
  const i=Math.floor(keg.x)+game.cave.width*Math.floor(keg.y);
  game.oil.restore([[i,3,.1]]);
  game.powder.step(STEP,game.oil,()=>assert.fail());
  assert.ok(keg.fuse>0);
  mine.moveWindow(game,128);
  const save=mine.save(game);
  const next=new Goldshaft(1479,save);
  const restored=new Game(1479,next.level(save));
  t.after(()=>restored.dispose());
  next.moveWindow(restored,0);
  assert.deepEqual(restored.oil.save(),[[i,3,.1]]);
});
