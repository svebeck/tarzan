import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, WIDTH, SHELF, SPAWN, Material } from '../src/cave.ts';
import { Game } from '../src/game.ts';

await RAPIER.init();

test('the intact dam holds; bedrock and distant clay resist digging', () => {
  const cave = new Cave();
  for (let t = 0; t < 300; t++) cave.flow();
  assert.equal(cave.cooled, 0);
  assert.equal(cave.water.reduce((a,b) => a+b, 0), 40);
  assert.equal(cave.dig(1, SHELF, 2, SHELF), false);
  assert.equal(cave.dig(14, SHELF+3, 25, SHELF), false);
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
