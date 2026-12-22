import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { environmentLevel } from '../src/environments.ts';
import { gates, keyHeight, hatches } from '../src/castle.ts';
import { KEEP } from '../src/wizard-duel.ts';

await RAPIER.init();

function hall(t,x,kind) {
  const {level}=environmentLevel('castle');
  const patrols=level.patrols.filter(enemy=>enemy.kind===kind);
  const game=new Game(undefined,{...level,patrols,spawn:{x,y:KEEP.floor+.81}});
  t.after(()=>game.dispose());
  function run(frames,axis=0,vertical=0) {
    for(let i=0;i<frames;i++) game.step(axis,{vertical});
  }
  function move(x,y=KEEP.floor+.81) {
    game.player.setTranslation({x,y},true);
    game.player.setLinvel({x:0,y:0},true);
  }
  return {game,run,move};
}

test('each gate requires its own key and opens on approach, then saves a checkpoint',t=>{
  const {game,move,run}=hall(t,22.5);
  for(const [i,gate] of gates.entries()) {
    const door=game.castle.doors[i];
    move(gate.x-1.6);
    run(35,1);
    assert.ok(game.player.translation().x<gate.x);
    assert.equal(door.lift,0);
    assert.equal(game.keyRequiredAt,door);
    move(gate.key,keyHeight);
    run(1);
    assert.ok(door.taken);
    assert.equal(game.keysCarried,1);
    assert.equal(door.lift,0);
    if(i===0) {
      move(gates[1].x-1.6);
      run(1);
      assert.equal(game.keyRequiredAt,game.castle.doors[1]);
      assert.equal(game.keysCarried,1);
    }
    const approach=i===0 ? 1 : -1;
    move(gate.x-1.6*approach);
    run(1,approach);
    assert.equal(door.unlocked,true);
    assert.ok(door.lift>0 && door.lift<1);
    assert.equal(game.keyRequiredAt,undefined);
    assert.equal(game.keysCarried,0);
    run(47,approach);
    assert.equal(door.lift,1);
    assert.ok((game.player.translation().x-gate.x)*approach>0);
    move(30,-3);
    run(1);
    assert.ok(Math.abs(game.player.translation().x-gate.x-.9)<.02);
  }
});

test('the iron maiden warns before snapping and a jump clears it',t=>{
  const {game,run}=hall(t,gates[0].key);
  run(10);
  assert.equal(game.hearts,3);
  run(12);
  assert.equal(game.lastDamage,'maiden');
  const leap=hall(t,gates[0].key-3);
  leap.run(4);
  leap.game.jump();
  leap.run(55,1);
  assert.equal(leap.game.hearts,3);
  assert.ok(leap.game.castle.doors[0].taken);
});

test('both trapdoors give way underfoot and expose functioning spikes',t=>{
  for(const [i,left] of hatches.entries()) {
    const {game,run}=hall(t,left+1.5);
    run(6);
    assert.equal(game.castle.panels[i].open,0);
    assert.ok(game.grounded);
    run(37);
    assert.equal(game.castle.panels[i].open,1);
    assert.equal(game.lastDamage,'spikes');
    assert.ok(game.player.translation().y<KEEP.floor);
  }
});

test('crouch-walking under both swinging axes clears their entire arc',t=>{
  for(const delay of [0,11,22,33]) {
    const {game,run}=hall(t,59.5);
    run(5+delay);
    run(165,1,-1);
    assert.ok(game.player.translation().x>67.5);
    assert.equal(game.hearts,3);
  }
  const standing=hall(t,59.5);
  standing.run(96,1);
  assert.equal(standing.game.lastDamage,'pendulum');
});

test('arrows can be ducked, hit a standing player and stop at the locked door',t=>{
  for(const vertical of [0,-1]) {
    const {game,run}=hall(t,30.8,'archer');
    run(56,0,vertical);
    assert.equal(game.projectiles.arrows.length,1);
    run(60,0,vertical);
    assert.equal(game.lastDamage,vertical ? null : 'arrow');
    assert.equal(game.projectiles.arrows.length,0);
  }
});

test('the sword strikes before the axe and a vampire heals only after a bite',t=>{
  for(const [kind,x] of [['swordsman',11.1],['axeman',56.5],['vampire',43.1]]) {
    const {game,run}=hall(t,x,kind);
    if(kind==='vampire') game.monster.hearts=1;
    run(29);
    assert.equal(game.hearts,kind==='swordsman' ? 2 : 3);
    if(kind==='vampire') assert.equal(game.monster.hearts,1);
    run(21);
    assert.equal(game.lastDamage,kind==='vampire' ? 'vampire' : 'skeleton');
    if(kind==='vampire') assert.equal(game.monster.hearts,2);
  }
});
