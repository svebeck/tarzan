import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { SHELF, WIDTH, Material } from '../src/cave.ts';
import { FUEL_SECONDS } from '../src/upgrades.ts';

await RAPIER.init();

function moveTo(game,x,y) {
  game.player.setTranslation({x,y},true);
  game.player.setLinvel({x:0,y:0},true);
}
function ticks(game,count,axis=0,input={}) {
  for(let i=0;i<count;i++) game.step(axis,input);
}
function collect(game,kind) {
  const pickup=game.pickups.find(p=>p.kind===kind);
  moveTo(game,pickup.x,pickup.y);
  game.step(0);
  assert.ok(game.owned.has(kind));
}

test('upgrades require contact, survive lava, and reset in a fresh cave', () => {
  const game=new Game(324);
  try {
    ticks(game,25,0,{roll:true,jet:true,drill:true});
    assert.equal(game.owned.size,0);
    assert.ok(!game.rolling && !game.jetting && !game.drilling);
    for(const pickup of game.pickups) collect(game,pickup.kind);
    moveTo(game,25,SHELF+.1); game.step(0);
    assert.equal(game.respawns,1);
    assert.equal(game.owned.size,4);
    const fresh=new Game(324);
    try { assert.deepEqual(fresh.pickups,game.pickups); assert.equal(fresh.owned.size,0); }
    finally { fresh.dispose(); }
  } finally { game.dispose(); }
});

test('rolling accelerates across obsidian and launches off the ramp without jumping', () => {
  const game=new Game();
  try {
    collect(game,'roll');
    game.cave.dig(15,SHELF,15,SHELF);
    game.cave.dig(14,SHELF,14,SHELF);
    ticks(game,600);
    moveTo(game,18,SHELF+1);
    ticks(game,30);
    let topSpeed=0,flight=0;
    for(let i=0;i<100;i++){
      game.step(1,{roll:true});
      topSpeed=Math.max(topSpeed,game.player.linvel().x);
      if(game.player.translation().x>31 && !game.grounded && game.player.linvel().y>2) flight++;
    }
    assert.ok(game.rolling && topSpeed>14 && flight>15);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('directional spin extends airtime and a stationary jump stays ordinary', () => {
  function airtime(unlock,axis) {
    const game=new Game();
    try {
      if(unlock) collect(game,'spin');
      moveTo(game,17.5,SHELF+1);
      ticks(game,35);
      game.jump();game.step(axis);
      assert.equal(game.spinning,unlock && !!axis);
      let frames=0;
      while(!game.grounded && frames<160){game.step(0);frames++;}
      assert.ok(game.grounded && !game.spinning);
      return frames;
    } finally { game.dispose(); }
  }
  const ordinary=airtime(false,1);
  assert.ok(airtime(true,1)>ordinary*1.35);
  assert.ok(Math.abs(ordinary-airtime(true,0))<3);
});

test('jet fuel powers ascent, cuts thrust when empty, and refills on landing', () => {
  const game=new Game();
  try {
    collect(game,'jet');
    moveTo(game,18,SHELF+1); ticks(game,25);
    ticks(game,60,0,{jet:true});
    assert.ok(game.jetting && game.player.translation().y>SHELF+3);
    ticks(game,128,0,{jet:true});
    assert.equal(game.fuel,0); assert.equal(game.jetting,false);
    ticks(game,120,0,{jet:true});
    assert.ok(game.grounded && game.fuel===0);
    ticks(game,130);
    assert.equal(game.fuel,FUEL_SECONDS);
  } finally {game.dispose();}
});

test('the drill locks a diagonal line through solid terrain, then re-aims and stops at bedrock', () => {
  const game=new Game();
  try {
    collect(game,'drill');
    moveTo(game,18.5,SHELF+.9); ticks(game,25);
    const start=game.player.translation();
    const revision=game.cave.revision;
    game.step(-1,{drill:true,vertical:-1});
    for(let i=0;i<42;i++) game.step(1,{drill:true,vertical:1});
    const end=game.player.translation(), dx=end.x-start.x,dy=end.y-start.y;
    assert.ok(dx< -3 && Math.abs(dx-dy)<.2);
    assert.ok(end.x<16 && game.cave.revision>revision);
    game.step(0);
    assert.equal(game.drillDirection,null);
    ticks(game,240,0,{drill:true,vertical:-1});
    assert.deepEqual(game.drillDirection,{x:0,y:-1});
    assert.ok(game.player.translation().y>1.5 && game.respawns===0);
    assert.equal(game.cave.solid[Math.floor(end.x)+WIDTH],Material.Bedrock);
  } finally {game.dispose();}
});
