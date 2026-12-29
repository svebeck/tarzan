import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, HEIGHT, SHELF, Material, VISIBLE_FLUID } from '../src/cave.ts';
import { CHUNK_SIZE } from '../src/contour.ts';
import { fluidPatches } from '../src/fluid-surface.ts';
import { Game, DEATH_TICKS, MAX_HEARTS, OXYGEN_SECONDS } from '../src/game.ts';
import { mountainLevel } from '../src/mountain-levels.ts';

await RAPIER.init();

test('the intact dam holds; bedrock and distant clay resist digging', () => {
  const cave = new Cave();
  for (let t = 0; t < 300; t++) cave.flow();
  assert.equal(cave.cooled, 0);
  assert.equal(cave.water.reduce((total,amount,i)=>total+amount-cave.swamp[i],0),40);
  assert.equal(cave.dig(1, SHELF, 2, SHELF), false);
  assert.equal(cave.dig(14, SHELF+3, 25, SHELF), false);
});

test('tile breaks report their original material when the pickaxe or drill removes them', () => {
  const cave=new Cave();
  cave.solid.fill(Material.Air);
  const broken=[];
  cave.onTileBroken=(...tile)=>broken.push(tile);
  cave.solid[8+15*WIDTH]=Material.Stone;
  assert.ok(cave.dig(8,15,7.5,15.5));
  assert.deepEqual(broken,[]);
  assert.ok(cave.dig(8,15,7.5,15.5));
  cave.solid[9+15*WIDTH]=Material.Obsidian;
  assert.equal(cave.drillAhead(8.5,15.5,1,0),1);
  assert.equal(cave.drillAhead(8.5,15.5,1,0),0);
  assert.deepEqual(broken,[[8,15,Material.Stone],[9,15,Material.Obsidian]]);
});

test('water stays cached until digging or drilling opens a settled reservoir', () => {
  for(const tool of ['dig','drill']) {
    const cave=new Cave();
    for(let i=0;i<60;i++) cave.flow();
    assert.equal(cave.waterRevision,0);
    if(tool==='dig') cave.dig(14,SHELF,15,SHELF);
    else cave.drillAhead(15.55,SHELF+.5,-1,0);
    cave.flow();
    assert.equal(cave.waterRevision,1);
    assert.ok(cave.water[14+SHELF*WIDTH]>0);
  }
});

function shaft() {
  const cave=new Cave();
  const cell=(x,y)=>x+y*WIDTH;
  cave.solid.fill(Material.Bedrock);
  cave.water.fill(0);
  cave.lava.fill(0);
  cave.swamp.fill(0);
  for(let y=10;y<=16;y++) cave.solid[cell(8,y)]=Material.Air;
  cave.solid[cell(8,15)]=Material.Clay;
  for(let x=9;x<=12;x++) cave.solid[cell(x,10)]=Material.Air;
  return {cave,cell};
}

test('digging out a support drops the sand stack and preserves damage on the moving tiles', () => {
  const {cave,cell}=shaft();
  cave.solid.fill(Material.Air,10*WIDTH);
  cave.solid[cell(8,15)]=Material.Clay;
  cave.solid[cell(8,16)]=cave.solid[cell(8,17)]=Material.Sand;
  for(let i=0;i<8;i++) cave.flow();
  assert.equal(cave.solid[cell(8,16)],Material.Sand);
  assert.equal(cave.solid[cell(8,17)],Material.Sand);

  for(let i=0;i<2;i++) assert.ok(cave.dig(8,16,8.5,16.5,'pickaxe'));
  assert.ok(cave.dig(8,15,8.5,15.5,'shovel'));
  cave.flow();
  assert.equal(cave.solid[cell(8,15)],Material.Sand);
  assert.equal(cave.solid[cell(8,16)],Material.Sand);
  assert.equal(cave.solid[cell(8,14)],Material.Air);
  for(let i=0;i<16;i++) cave.flow();
  assert.equal(cave.solid[cell(8,10)],Material.Sand);
  assert.equal(cave.solid[cell(8,11)],Material.Sand);
  assert.equal(cave.solid[cell(8,12)],Material.Air);
  assert.equal(cave.mined,1);
  // Two hits before the fall and two more at the new location.
  assert.ok(cave.dig(8,10,8.5,10.5,'pickaxe'));
  assert.equal(cave.solid[cell(8,10)],Material.Sand);
  assert.ok(cave.dig(8,10,8.5,10.5,'pickaxe'));
  assert.equal(cave.solid[cell(8,10)],Material.Air);
  assert.equal(cave.mined,2);
});

test('sand hangs within two connected tiles and falls after the anchor is dug away', () => {
  const {cave,cell}=shaft();
  cave.solid.fill(Material.Air,10*WIDTH);
  cave.solid[cell(20,14)]=Material.Clay;
  for(let x=21;x<=23;x++) cave.solid[cell(x,14)]=Material.Sand;
  cave.solid[cell(26,16)]=Material.Stone;
  for(const y of [12,14,15]) cave.solid[cell(26,y)]=Material.Sand;
  for(let i=0;i<24;i++) cave.flow();

  assert.equal(cave.solid[cell(21,14)],Material.Sand);
  assert.equal(cave.solid[cell(22,14)],Material.Sand);
  assert.equal(cave.solid[cell(23,14)],Material.Air);
  assert.equal(cave.solid[cell(23,10)],Material.Sand);
  assert.equal(cave.solid[cell(26,14)],Material.Sand);
  assert.equal(cave.solid[cell(26,15)],Material.Sand);
  assert.equal(cave.solid[cell(26,12)],Material.Air);
  assert.equal(cave.solid[cell(26,10)],Material.Sand);

  assert.ok(cave.dig(20,14,19.5,14.5,'shovel'));
  for(let i=0;i<24;i++) cave.flow();
  for(const x of [21,22]) {
    assert.equal(cave.solid[cell(x,14)],Material.Air);
    assert.equal(cave.solid[cell(x,10)],Material.Sand);
  }
});

test('sand sound follows nearby moving stacks and stops once they land',()=>{
  function drop(height,x,occupied=false) {
    const {cave,cell}=shaft();
    cave.solid.fill(Material.Air,10*WIDTH);
    for(let i=0;i<height;i++) cave.solid[cell(8,11+i)]=Material.Sand;
    const listener={x,y:11};
    cave.flow(listener,()=>occupied);
    const volume=cave.nearbySand;
    cave.flow(listener);
    assert.equal(cave.nearbySand,volume);
    if(!occupied) {
      cave.flow(listener);
      assert.equal(cave.nearbySand,0);
    }
    return volume;
  }
  const single=drop(1,8.5);
  assert.ok(single>0 && drop(3,8.5)>single);
  assert.ok(drop(1,15)<single);
  assert.equal(drop(1,24),0);
  assert.equal(drop(1,8.5,true),0);
});

test('falling sand displaces water and lava without losing liquid or leaving it inside terrain', () => {
  for(const liquid of ['water','lava']) {
    const {cave,cell}=shaft(),below=cell(8,10),above=cell(8,11);
    cave.solid.fill(Material.Air,10*WIDTH);
    cave.solid[above]=Material.Sand;
    cave[liquid][below]=.75;
    if(liquid==='water') cave.swamp[below]=.25;

    cave.flow();
    assert.equal(cave.solid[below],Material.Sand);
    assert.equal(cave.solid[above],Material.Air);
    assert.equal(cave[liquid][below],0);
    assert.ok(cave[liquid][above]>0);
    assert.equal(cave.swamp[below],0);
    assert.ok(Math.abs(cave[liquid].reduce((total,amount)=>total+amount,0)-.75)<1e-6);
    assert.ok(Math.abs(cave.swamp.reduce((total,amount)=>total+amount,0)-(liquid==='water' ? .25 : 0))<1e-6);
    assert.equal(liquid==='water' ? cave.waterRevision : cave.lavaRevision,1);
  }
});

test('lava cuts through a sand bed, glazing the banks without consuming lava or crediting mining or cooling',()=>{
  for(const radius of [0,1,3]) {
    const {cave,cell}=shaft();
    cave.solid.fill(Material.Bedrock);
    for(let x=5;x<=11;x++) cave.closeGate(x,10,4,Material.Sand);
    for(let x=8-radius;x<=8+radius;x++) {
      cave.openGate(x,14,1);
      cave.lava[cell(x,14)]=1;
    }
    for(let i=0;i<6;i++) cave.flow();
    assert.equal(cave.solid[cell(8,13)],Material.Sand);
    for(let i=0;i<180;i++) cave.flow();
    const bank=Math.min(3,radius+1);
    for(let y=10;y<=13;y++) {
      assert.equal(cave.solid[cell(8,y)],Material.Air);
      for(const x of [8-bank,8+bank]) assert.equal(cave.solid[cell(x,y)],Material.Glass);
    }
    assert.ok(cave.lava[cell(8,10)]>.9);
    assert.ok(cave.lava.every((amount,i)=>!amount || !cave.solid[i]));
    assert.ok(Math.abs(cave.lava.reduce((a,b)=>a+b,0)-(2*radius+1))<.00001);
    assert.equal(cave.mined,0);
    assert.equal(cave.cooled,0);
    if(radius===0) {
      assert.equal(cave.dig(7,13,8.5,13.5,'shovel'),false);
      assert.ok(cave.dig(7,13,8.5,13.5,'pickaxe'));
      assert.equal(cave.solid[cell(7,13)],Material.Air);
      assert.ok(cave.drillAhead(8.5,13.5,1,0));
      assert.equal(cave.solid[cell(9,13)],Material.Air);
    }
  }
});

test('brief lava contact leaves sand intact, while sustained lava can drain through a one-tile throat',()=>{
  const {cave,cell}=shaft();
  cave.solid[cell(8,13)]=Material.Sand;
  cave.lava[cell(8,14)]=1;
  for(let i=0;i<5;i++) cave.flow();
  cave.lava[cell(8,14)]=0;
  for(let i=0;i<40;i++) cave.flow();
  assert.equal(cave.solid[cell(8,13)],Material.Sand);
  cave.lava[cell(8,14)]=1;
  cave.openGate(8,15,1);
  for(let i=0;i<50;i++) cave.flow();
  assert.equal(cave.solid[cell(8,13)],Material.Air);
  assert.ok(cave.lava[cell(8,12)]>0);
});

test('a long sand stack displaces water without rebuilding the chunks in its middle', () => {
  const {cave,cell}=shaft();
  cave.solid.fill(Material.Air,10*WIDTH);
  const bottom=10,top=3*CHUNK_SIZE+3;
  for(let y=bottom+1;y<=top;y++) cave.solid[cell(8,y)]=Material.Sand;
  cave.water[cell(8,bottom)]=.75;
  const versions=Array.from({length:4},(_,row)=>cave.chunks.get(row*cave.columns).version);

  cave.flow();

  assert.equal(cave.solid[cell(8,bottom)],Material.Sand);
  assert.equal(cave.solid[cell(8,top)],Material.Air);
  assert.ok(cave.water[cell(8,top)]>0);
  assert.notEqual(cave.chunks.get(0).version,versions[0]);
  assert.equal(cave.chunks.get(cave.columns).version,versions[1]);
  assert.equal(cave.chunks.get(2*cave.columns).version,versions[2]);
  assert.notEqual(cave.chunks.get(3*cave.columns).version,versions[3]);
});

test('sand waits for the miner to move clear, then settles into the terrain collider', () => {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  solid.fill(Material.Stone,0,4*WIDTH);
  solid[10+6*WIDTH]=Material.Sand;
  const game=new Game(undefined,{layout:{solid,water,lava},spawn:{x:10.5,y:4.81},pickups:[],crates:[],startingGear:[]});
  try {
    for(let i=0;i<24;i++) game.step(0);
    assert.equal(game.cave.solid[10+6*WIDTH],Material.Sand);
    assert.equal(game.cave.solid[10+5*WIDTH],Material.Air);
    for(let i=0;i<45;i++) game.step(1);
    assert.ok(game.player.translation().x>13);
    assert.equal(game.cave.solid[10+6*WIDTH],Material.Air);
    assert.equal(game.cave.solid[10+4*WIDTH],Material.Sand);
    const floor=game.footGround(10.5,5);
    assert.ok(floor?.material===Material.Sand && floor.y===5);
    assert.equal(game.hearts,MAX_HEARTS);
  } finally { game.dispose(); }
});

test('digging opens a settled pool, and lava drains and spreads more slowly than water', () => {
  function drain(liquid) {
    const {cave,cell}=shaft();
    cave[liquid][cell(8,16)]=1;
    for(let i=0;i<60;i++) cave.flow();
    assert.equal(cave[liquid][cell(8,16)],1);
    assert.equal(cave.lavaRevision,0);
    assert.ok(cave.dig(8,15,8.5,15.5));
    cave.flow();
    const revision=liquid==='lava' ? cave.lavaRevision : cave.waterRevision;
    assert.equal(revision,1);
    assert.ok(cave[liquid][cell(8,15)]>=VISIBLE_FLUID);
    if(liquid==='lava') {
      const patches=fluidPatches(cave.lava,cave.solid,WIDTH,cave.solid.length/WIDTH,0,true);
      assert.ok(patches.some(patch=>patch.face.some(point=>point.y<15.9)));
    }

    let fallStep, spreadStep;
    for(let step=2;step<=600;step++) {
      cave.flow();
      if(cave[liquid][cell(8,10)]>=.1) fallStep??=step;
      if(cave[liquid][cell(12,10)]>=VISIBLE_FLUID) spreadStep??=step;
    }
    assert.ok(fallStep && spreadStep);
    assert.ok(cave[liquid][cell(8,16)]<VISIBLE_FLUID);
    assert.ok(Math.abs(cave[liquid].reduce((a,b)=>a+b,0)-1)<1e-5);
    return {fallStep,spreadStep};
  }
  const water=drain('water'), lava=drain('lava');
  assert.ok(lava.fallStep>water.fallStep*2);
  assert.ok(lava.spreadStep-lava.fallStep>water.spreadStep-water.fallStep);
});

test('only nearby transfers report fluid motion, and the reading clears as the pool settles', () => {
  const near={x:8.5,y:15.5},far={x:25,y:15.5};
  for(const liquid of ['water','lava']) {
    const {cave,cell}=shaft();
    const other=liquid==='water' ? 'lava' : 'water';
    cave[liquid][cell(8,16)]=1;
    for(let i=0;i<60;i++) cave.flow(near);
    assert.deepEqual(cave.nearbyFlow,{water:0,lava:0});

    assert.ok(cave.dig(8,15,8.5,15.5));
    cave.flow(far);
    assert.ok(cave[liquid][cell(8,15)]>=VISIBLE_FLUID);
    assert.deepEqual(cave.nearbyFlow,{water:0,lava:0});

    cave.flow(near);
    assert.ok(cave.nearbyFlow[liquid]>0);
    assert.equal(cave.nearbyFlow[other],0);
    for(let i=0;i<600;i++) cave.flow(near);
    assert.deepEqual(cave.nearbyFlow,{water:0,lava:0});
  }
});

test('lava flowing down into water solidifies on the lava side', () => {
  const {cave,cell}=shaft();
  const lavaCell=cell(8,11), waterCell=cell(8,10);
  cave.lava[lavaCell]=cave.water[waterCell]=1;
  cave.flow();
  assert.equal(cave.cooled,1);
  assert.equal(cave.solid[lavaCell],Material.Obsidian);
  assert.equal(cave.lava[lavaCell],0);
  assert.ok(cave.water[waterCell]>0);
  assert.equal(cave.lavaRevision,1);
});

test('shallow water falls through trace lava and invalidates both fluid meshes', () => {
  const {cave,cell}=shaft();
  const upper=cell(8,15),lower=cell(8,14);
  cave.openGate(8,15,1);
  cave.water[upper]=.024;
  cave.lava[lower]=.002;

  cave.flow();

  assert.ok(cave.water[upper]<VISIBLE_FLUID);
  assert.ok(Math.abs(cave.water[lower]-.022)<1e-6);
  assert.equal(cave.lava[lower],0);
  assert.equal(cave.cooled,0);
  assert.equal(cave.waterRevision,1);
  assert.equal(cave.lavaRevision,1);
});

test('swamp drains slowly and carries its mud into fresh water', () => {
  const {cave,cell}=shaft();
  cave.openGate(8,15,1);
  const basin=cell(8,15),upper=cell(8,16);
  cave.solid[cell(8,14)]=Material.Bedrock;
  cave.water[basin]=.5;
  cave.water[upper]=cave.swamp[upper]=1;

  cave.flow();

  assert.ok(cave.swamp[upper]>.7);
  assert.ok(cave.swampAt(8.5,15.1)>.25 && cave.swampAt(8.5,15.1)<.4);
  assert.ok(Math.abs(cave.swamp[upper]+cave.swamp[basin]-1)<1e-6);
  assert.ok(Math.abs(cave.water[upper]+cave.water[basin]-1.5)<1e-6);
  const patches=fluidPatches(cave.water,cave.solid,WIDTH,HEIGHT,0,false,undefined,cave.swamp);
  assert.ok(patches.some(patch=>patch.mud>.25 && patch.mud<1));
});

test('at the reservoir, dig a channel, run, jump, and land on solidified lava', () => {
  const g = new Game();
  try {
    g.owned.add('pickaxe');
    g.player.setTranslation({x:16.45,y:SHELF+.93},true);
    for (let i=0;i<60;i++) g.step(0);
    assert.ok(g.grounded);
    for (let i=0;i<2;i++) {
      const t=g.digTarget(-1,0);
      assert.ok(t,'a reachable tile lies in the aim direction');
      assert.ok(g.dig(t.x,t.y,false,{x:-1,y:0}), 'reachable clay in the facing direction');
      for (let j=0;j<14;j++) g.step(i===0 ? -1 : 0);
    }
    for (let i=0;i<600;i++) g.step(0);
    assert.ok(g.cave.cooled>0);
    assert.equal(g.cave.solid[22+(SHELF-1)*WIDTH],Material.Obsidian);
    for (let i=0;i<120 && g.player.translation().x<20.5;i++) g.step(1);
    assert.ok(g.player.translation().x>=20.5, 'the miner can run to the basin');
    g.jump();
    let apex=0;
    for (let i=0;i<100;i++) {
      g.step(g.player.translation().x<22.38 ? 1 : 0);
      apex=Math.max(apex,g.player.translation().y);
    }
    assert.ok(apex>SHELF+2);
    assert.ok(g.grounded);
    assert.ok(g.completed);
    assert.equal(g.respawns,0);
  } finally { g.dispose(); }
});

test('lava removes one heart every quarter second and charcoal sinks faster with Gravity Boots', () => {
  for(const boots of [false,true]) {
    const g = new Game();
    try {
      g.owned.add('pickaxe');
      if(boots) g.owned.add('gravityBoots');
      g.player.setTranslation({x:16.45,y:SHELF+.93},true);
      assert.ok(g.dig(15,SHELF));
      g.player.setTranslation({x:25.5,y:SHELF+.15},true);
      for(let i=0;i<44;i++) {
        g.step(0);
        assert.equal(g.hearts,MAX_HEARTS-Math.floor((i+1)/15));
        assert.ok(g.onFire && g.player.isEnabled());
      }
      // Check the corpse in liquid before it has already settled to the floor.
      g.player.setTranslation({x:25.5,y:SHELF+.15},true);
      g.step(0);
      const contact=g.player.translation(),mined=g.cave.mined;
      assert.equal(g.deathTicks,DEATH_TICKS);
      assert.equal(g.hearts,0);
      assert.equal(g.respawns,0);
      assert.equal(g.player.isEnabled(),false);
      g.owned.add('drill');
      for(let i=1;i<DEATH_TICKS;i++) {
        g.jump();
        g.step(1,{drill:true,jet:true});
      }
      const sunk=g.player.translation();
      const depth=contact.y-sunk.y;
      assert.equal(sunk.x,contact.x);
      assert.ok(boots ? depth>.6 && depth<.8 : depth>.15 && depth<.25);
      assert.equal(g.cave.mined,mined);
      assert.equal(g.respawns,0);
      g.step(0);
      assert.equal(g.respawns,1);
      assert.equal(g.dead,false);
      assert.equal(g.hearts,MAX_HEARTS);
      assert.equal(g.respawnReason,'lava');
      assert.equal(g.player.isEnabled(),true);
      assert.ok(g.player.translation().x>30);
      assert.equal(g.cave.solid[15+SHELF*WIDTH],Material.Air);
    } finally { g.dispose(); }
  }
});

test('the miner can stand in a shallow lava residue', () => {
  const g=new Game();
  try {
    g.cave.lava.fill(0);
    g.cave.lava[25+(SHELF-2)*WIDTH]=.04;
    g.player.setTranslation({x:25.5,y:SHELF-1.19},true);
    for(let i=0;i<30;i++) g.step(0);
    assert.ok(g.grounded);
    assert.equal(g.onFire,false);
    assert.equal(g.respawns,0);
  } finally { g.dispose(); }
});

test('swim input and up direction bring the miner to the surface to refill oxygen', () => {
  for(const input of [{swim:true},{vertical:1}]) {
    const game=new Game();
    try {
      game.player.setTranslation({x:9.5,y:SHELF+1.4},true);
      for(let i=0;i<30;i++) game.step(0);
      assert.ok(game.inWater && game.oxygen<OXYGEN_SECONDS);
      const start=game.player.translation().y;
      const breath=game.oxygen;
      let highest=start;
      for(let i=0;i<100;i++){
        game.step(0,input);
        highest=Math.max(highest,game.player.translation().y);
      }
      assert.ok(highest>SHELF+4);
      assert.ok(game.oxygen>breath);
      assert.equal(game.respawns,0);
    } finally { game.dispose(); }
  }
});

test('a water jump starts one stroke, briefly increases swim speed, and repeats while held', () => {
  const solid=new Uint8Array(WIDTH*HEIGHT).fill(Material.Bedrock);
  const water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  for(let y=10;y<28;y++){
    solid.fill(Material.Air,4+y*WIDTH,31+y*WIDTH);
    water.fill(1,4+y*WIDTH,31+y*WIDTH);
  }
  const level={layout:{solid,water,lava},spawn:{x:12.5,y:13.5},pickups:[],crates:[],startingGear:[]};
  const plain=new Game(undefined,level),stroking=new Game(undefined,level);
  try {
    stroking.jump();
    for(let i=0;i<15;i++) {
      plain.step(1,{swim:true});
      stroking.step(1,{swim:true});
      assert.equal(stroking.jumped,false);
    }
    assert.equal(plain.swimStrokeProgress,null);
    assert.ok(stroking.swimStrokeProgress>.4);
    const ordinary=plain.player.linvel(),boosted=stroking.player.linvel();
    assert.ok(boosted.x-ordinary.x>.3 && boosted.x-ordinary.x<1.2);
    assert.ok(boosted.y-ordinary.y>.5 && boosted.y-ordinary.y<2);

    for(let i=0;i<16;i++) stroking.step(0);
    assert.equal(stroking.swimStrokeProgress,null);
    stroking.step(0,{stroke:true});
    assert.equal(stroking.swimStrokeProgress,0);
    for(let i=0;i<25;i++) stroking.step(0,{stroke:true});
    assert.ok(stroking.swimStrokeProgress>.9);
    stroking.step(0,{stroke:true});
    assert.equal(stroking.swimStrokeProgress,0);
  } finally { plain.dispose();stroking.dispose(); }
});

test('the miner sinks slowly at rest and Gravity Boots restore land movement underwater', () => {
  const swimmer=new Game(), boots=new Game(), dry=new Game();
  try {
    swimmer.player.setTranslation({x:9.5,y:SHELF+2.6},true);
    for(let i=0;i<36;i++) swimmer.step(0);
    const sinking=swimmer.player.linvel().y;
    assert.ok(swimmer.swimming && sinking<-.5 && sinking>-1.5);
    assert.ok(swimmer.player.translation().y>SHELF+1.6);

    boots.owned.add('gravityBoots');
    dry.cave.water.fill(0);
    dry.cave.swamp.fill(0);
    for(const game of [boots,dry]) {
      game.player.setTranslation({x:9.5,y:SHELF+.8},true);
      for(let i=0;i<20;i++) game.step(0);
      assert.ok(game.grounded && !game.swimming);
      game.jump();
      for(let i=0;i<9;i++) game.step(1);
    }
    assert.ok(boots.inWater && boots.oxygen<OXYGEN_SECONDS);
    assert.ok(boots.player.translation().y>SHELF+1.8);
    assert.deepEqual(boots.player.translation(),dry.player.translation());
    assert.deepEqual(boots.player.linvel(),dry.player.linvel());
  } finally { swimmer.dispose();boots.dispose();dry.dispose(); }
});

test('icy water chills the miner and slows land movement for two seconds after leaving', () => {
  const {level}=mountainLevel(0);
  const cold=new Game(undefined,level),dry=new Game(undefined,level);
  try {
    cold.player.setTranslation({x:57.5,y:36},true);
    cold.step(0);
    assert.ok(cold.inWater && cold.chilled);
    assert.equal(cold.chillTint,1);
    assert.equal(cold.dampness,1);
    for(const game of [cold,dry]) {
      game.player.setTranslation({x:19.5,y:36.81},true);
      game.player.setLinvel({x:0,y:0},true);
      for(let i=0;i<24;i++) game.step(1);
    }
    assert.ok(!cold.inWater && cold.chilled);
    assert.ok(cold.player.linvel().x<dry.player.linvel().x*.78);
    for(let i=24;i<119;i++) cold.step(0);
    assert.equal(cold.chilled,true);
    cold.step(0);
    assert.equal(cold.chilled,false);
    assert.equal(cold.chillTint,0);
    assert.ok(cold.dampness>0);
    for(let i=120;i<180;i++) cold.step(0);
    assert.equal(cold.dampness,0);
  } finally { cold.dispose();dry.dispose(); }
});

test('swamp stains expire after two seconds, and clear water only wets clothes', () => {
  const game=new Game();
  try {
    game.player.setTranslation({x:53.5,y:26.8},true);
    game.step(0);
    assert.ok(game.inWater && !game.chilled);
    assert.equal(game.mudStain,1);
    assert.equal(game.dampness,1);
    game.player.setTranslation({x:9.5,y:SHELF+2.6},true);
    game.player.setLinvel({x:0,y:0},true);
    for(let i=0;i<119;i++) game.step(0);
    assert.ok(game.inWater && game.mudStain>0);
    game.step(0);
    assert.equal(game.mudStain,0);
    assert.equal(game.dampness,1);
    assert.equal(game.chilled,false);
  } finally { game.dispose(); }
});

test('drowning costs one heart per second, then the body floats until the water recedes', () => {
  const game=new Game();
  try {
    game.player.setTranslation({x:9.5,y:SHELF+1.4},true);
    game.oxygen=.04;
    for(let i=0;i<3;i++) game.step(0);
    assert.equal(game.oxygen,0);
    assert.equal(game.hearts,MAX_HEARTS);
    for(let i=1;i<=180;i++) {
      game.step(0);
      assert.equal(game.hearts,MAX_HEARTS-Math.floor(i/60));
    }
    assert.equal(game.deathCause,'oxygen');
    const start=game.player.translation();
    for(let i=0;i<20;i++) game.step(1,{swim:true,stroke:true});
    const floating=game.player.translation();
    assert.ok(game.inWater);
    assert.equal(floating.x,start.x);
    assert.ok(floating.y-start.y>.22 && floating.y-start.y<.4);
    game.cave.water.fill(0);
    for(let i=20;i<DEATH_TICKS-1;i++) game.step(0);
    assert.equal(game.inWater,false);
    assert.ok(game.player.translation().y<floating.y-.25);
    game.step(0);
    assert.equal(game.respawns,1);
    assert.equal(game.respawnReason,'oxygen');
    assert.equal(game.oxygen,OXYGEN_SECONDS);
    assert.equal(game.inWater,false);
    assert.ok(game.player.translation().x>30);
  } finally { game.dispose(); }
});
test('shovels only target and cut soft ground, while pickaxes and drills cut rock',()=>{
  const cave=new Cave(), x=15, y=15, i=x+y*WIDTH;
  cave.solid.fill(Material.Air);
  const strike=tool=>cave.dig(x,y,x-.5,y+.5,tool);
  for(const material of [Material.Grass,Material.Dirt,Material.Sand,Material.Snow,Material.Clay]) {
    cave.solid[i]=material;
    assert.ok(strike('shovel'));
    assert.equal(cave.solid[i],Material.Air);
  }
  for(const material of [Material.Stone,Material.Obsidian,Material.Foundation,Material.Bedrock]) {
    cave.solid[i]=material;
    assert.deepEqual(cave.digTiles(x,y,x-.5,y+.5,'shovel'),[]);
    assert.equal(strike('shovel'),false);
    assert.equal(cave.solid[i],material);
  }
  cave.solid[i]=Material.Stone;
  assert.ok(strike('pickaxe'));
  assert.equal(cave.solid[i],Material.Stone);
  assert.ok(strike('pickaxe'));
  assert.equal(cave.solid[i],Material.Air);
  for(const material of [Material.Grass,Material.Dirt,Material.Sand,Material.Snow,Material.Clay,
    Material.Stone,Material.Obsidian,Material.Foundation]) {
    cave.solid[i]=material;
    assert.equal(cave.drillAhead(x-.55,y+.5,1,0),1);
    assert.equal(cave.solid[i],Material.Air);
  }
  cave.solid[i]=Material.Bedrock;
  assert.equal(cave.drillAhead(x-.55,y+.5,1,0),0);
});
