import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Cave, Material, WIDTH } from '../src/cave.ts';
import { Game, STEP } from '../src/game.ts';
import { Grapple } from '../src/grapple.ts';

await RAPIER.init();

test('a hook pulls on contact, reels the miner up, pays out rope and releases on the next press', () => {
  const game=new Game();
  try {
    game.owned.add('grapple');
    for(let x=34;x<=64;x++) for(let y=36;y<=49;y++)
      game.cave.change(x,y,y<40 || y>=46 ? Material.Bedrock : Material.Air);
    game.player.setTranslation({x:48.5,y:40.8},true);
    for(let i=0;i<20;i++) game.step(0);
    const floor=game.player.translation().y;
    game.useGrapple({x:0,y:1});
    assert.ok(game.grapple.deployed && !game.grapple.attached);
    const impacts=[];
    for(let i=0;i<25;i++) {
      game.step(0);
      if(game.grappleImpact) impacts.push(game.grappleImpact);
    }
    assert.deepEqual(impacts,[{point:{x:48.5,y:46},direction:{x:0,y:1}}]);
    assert.ok(game.grapple.attached);
    const pulled=game.player.translation().y;
    assert.ok(pulled>floor+1.4);
    for(let i=0;i<27;i++) game.step(0,{grappleReel:1});
    const raised=game.player.translation().y;
    assert.ok(raised>pulled+1.4);
    for(let i=0;i<45;i++) game.step(0,{grappleReel:-1});
    assert.ok(game.grapple.attached && game.player.translation().y<raised-1);
    game.useGrapple({x:0,y:1});
    assert.equal(game.grapple.deployed,false);
    assert.deepEqual(game.grapple.points,[]);
  } finally { game.dispose(); }
});

test('jumping from the rope releases the hook and keeps horizontal momentum in midair', () => {
  const game=new Game();
  try {
    game.owned.add('grapple');
    for(let x=34;x<=64;x++) for(let y=36;y<=49;y++)
      game.cave.change(x,y,y<40 || y>=46 ? Material.Bedrock : Material.Air);
    game.player.setTranslation({x:48.5,y:40.8},true);
    for(let i=0;i<20;i++) game.step(0);
    game.useGrapple({x:0,y:1});
    for(let i=0;i<28;i++) game.step(0);
    assert.ok(game.grapple.attached && !game.grounded);
    game.player.setLinvel({x:4,y:-2},true);
    const before=game.player.translation();

    game.jump();
    assert.equal(game.grapple.deployed,false);
    game.step(0);
    const velocity=game.player.linvel();
    assert.ok(game.player.translation().y>before.y);
    assert.ok(velocity.y>8.5);
    assert.ok(Math.abs(velocity.x-4)<.02);
    assert.deepEqual(game.grapple.points,[]);
  } finally { game.dispose(); }
});

test('catching the rope ends a spin jump while the miner is still airborne', () => {
  const game=new Game();
  try {
    for(let x=34;x<=64;x++) for(let y=36;y<=50;y++)
      game.cave.change(x,y,y<40 || y>=48 ? Material.Bedrock : Material.Air);
    game.player.setTranslation({x:48.5,y:40.8},true);
    game.owned.add('spin');
    game.owned.add('grapple');
    for(let i=0;i<20;i++) game.step(0);
    game.jump();
    game.step(1);
    assert.ok(game.spinning && !game.grounded);

    game.useGrapple({x:0,y:1});
    game.step(1);
    assert.ok(game.grapple.deployed && !game.grapple.attached && game.spinning);
    for(let i=0;i<30 && !game.grapple.attached;i++) game.step(1);
    assert.ok(game.grapple.attached && !game.grounded);
    assert.equal(game.spinning,false);
    assert.equal(game.player.gravityScale(),1);
    for(let i=0;i<15;i++) game.step(1);
    assert.ok(game.grapple.attached && !game.spinning);
    game.useGrapple({x:0,y:1});
    game.step(0);
    assert.ok(!game.grapple.deployed && !game.spinning);
  } finally { game.dispose(); }
});

test('the rope takes the near side of a pillar and unwraps as the miner swings back', () => {
  const cave=new Cave();
  cave.solid.fill(Material.Air);
  for(let x=3;x<23;x++) for(let y=36;y<=38;y++) cave.solid[x+y*WIDTH]=Material.Clay;
  for(let x=12;x<=14;x++) for(let y=26;y<=29;y++) cave.solid[x+y*WIDTH]=Material.Stone;
  for(const side of [-1,1]) {
    const grapple=new Grapple(cave);
    const p={x:13.5-side*4,y:24};
    grapple.toggle(p,{x:0,y:1});
    for(let i=0;i<25;i++) grapple.step(p,0,STEP);
    assert.equal(grapple.points.length,1);
    for(let i=1;i<=40;i++) grapple.step({x:p.x+side*i*.2,y:p.y},0,STEP);
    const [anchor,first,second]=grapple.points;
    assert.equal(grapple.points.length,3);
    assert.equal(anchor.x,p.x);
    assert.ok(first.y<27 && second.y<26);
    assert.ok(side*(first.x-13.5)<0 && side*(second.x-13.5)<0);
    for(let i=39;i>=0;i--) grapple.step({x:p.x+side*i*.2,y:p.y},0,STEP);
    assert.deepEqual(grapple.points,[anchor]);
  }
});

test('the hook retracts on a miss and releases if its anchor is dug away', () => {
  const cave=new Cave();
  cave.solid.fill(Material.Air);
  const grapple=new Grapple(cave), p={x:20.5,y:20};
  grapple.toggle(p,{x:1,y:0});
  for(let i=0;i<30;i++) assert.equal(grapple.step(p,0,STEP),null);
  assert.equal(grapple.deployed,false);

  for(let x=18;x<=22;x++) cave.change(x,25,Material.Clay);
  grapple.toggle(p,{x:0,y:1});
  for(let i=0;i<15;i++) grapple.step(p,0,STEP);
  assert.ok(grapple.attached);
  assert.ok(cave.dig(20,25,20.5,24.5));
  grapple.step(p,0,STEP);
  assert.equal(grapple.deployed,false);
});
