import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, SHELF, Material, VISIBLE_FLUID } from '../src/cave.ts';
import { fluidPatches } from '../src/fluid-surface.ts';
import { Game, OXYGEN_SECONDS } from '../src/game.ts';

await RAPIER.init();

test('the intact dam holds; bedrock and distant clay resist digging', () => {
  const cave = new Cave();
  for (let t = 0; t < 300; t++) cave.flow();
  assert.equal(cave.cooled, 0);
  assert.equal(cave.water.reduce((a,b) => a+b, 0), 40);
  assert.equal(cave.dig(1, SHELF, 2, SHELF), false);
  assert.equal(cave.dig(14, SHELF+3, 25, SHELF), false);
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
  for(let y=10;y<=16;y++) cave.solid[cell(8,y)]=Material.Air;
  cave.solid[cell(8,15)]=Material.Clay;
  for(let x=9;x<=12;x++) cave.solid[cell(x,10)]=Material.Air;
  return {cave,cell};
}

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

test('at the reservoir, dig a channel, run, jump, and land on solidified lava', () => {
  const g = new Game();
  try {
    g.player.setTranslation({x:17.45,y:SHELF+.93},true);
    for (let i=0;i<60;i++) g.step(0);
    assert.ok(g.grounded);
    for (let i=0;i<2;i++) {
      const t=g.keyboardTarget(-1,0);
      assert.ok(g.dig(t.x,t.y), 'reachable clay in the facing direction');
      for (let j=0;j<12;j++) g.step(0);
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

test('entering lava respawns the miner and keeps excavated terrain', () => {
  const g = new Game();
  try {
    g.player.setTranslation({x:17.45,y:SHELF+.93},true);
    g.dig(15,SHELF);
    g.player.setTranslation({x:25.5,y:SHELF+.15},true);
    g.step(0);
    assert.equal(g.respawns,1);
    assert.equal(g.cave.solid[15+SHELF*WIDTH],Material.Air);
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

test('running out of oxygen returns the miner to the bank with a full breath', () => {
  const game=new Game();
  try {
    game.player.setTranslation({x:9.5,y:SHELF+1.4},true);
    game.oxygen=.04;
    for(let i=0;i<4;i++) game.step(0);
    assert.equal(game.respawns,1);
    assert.equal(game.respawnReason,'oxygen');
    assert.equal(game.oxygen,OXYGEN_SECONDS);
    assert.equal(game.inWater,false);
    assert.ok(game.player.translation().x>30);
  } finally { game.dispose(); }
});
