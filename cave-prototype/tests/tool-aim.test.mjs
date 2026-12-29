import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { SHELF } from '../src/cave.ts';
import { activeAim, aimPreference, toolAim } from '../src/tool-aim.ts';

await RAPIER.init();

test('new and invalid settings use Auto, while existing manual choices survive', () => {
  for(const saved of [null,'','invalid','auto']) assert.equal(aimPreference(saved),'auto');
  for(const saved of ['keyboard','mouse']) assert.equal(aimPreference(saved),saved);
});

test('Auto aims the first strike from its input and manual modes stay fixed', () => {
  const pointer={x:-1,y:0};
  for(const setting of ['auto','keyboard','mouse']) {
    for(const source of ['mouse','keyboard','mouse']) {
      const aim=toolAim(activeAim(setting,source),0,1,1,false,pointer);
      const followsCursor=setting==='mouse' || (setting==='auto' && source==='mouse');
      assert.deepEqual(aim.direction,followsCursor ? pointer : {x:0,y:1});
      assert.equal(aim.keyboard,!followsCursor);
    }
  }
});

test('mouse mode uses the pointer even while moving, crouching or aiming upward with the keys', () => {
  const pointer={x:-.6,y:.8};
  for(const horizontal of [-1,0,1]) for(const vertical of [-1,0,1]) {
    assert.deepEqual(toolAim('mouse',horizontal,vertical,1,true,pointer),{direction:pointer,keyboard:false});
  }
});

test('mouse mode faces the direction of movement before the first pointer aim on a map', () => {
  const game=new Game();
  try {
    for(const axis of [-1,1]) {
      const {direction}=toolAim('mouse',axis,0,game.facing,false);
      game.step(axis,{facing:direction.x});
      assert.equal(game.facing,axis);
      assert.deepEqual(toolAim('mouse',0,0,game.facing,false).direction,{x:axis,y:0});
    }
  } finally { game.dispose(); }
});

test('Alt and mouse backpedaling slow ground travel equally in either direction', () => {
  for(const axis of [-1,1]) {
    const game=new Game();
    try {
      // Start at opposite ends so both runs stay on the flat shelf.
      game.player.setTranslation({x:axis<0 ? 21 : 17.5,y:SHELF+.8},true);
      for(let i=0;i<20;i++) game.step(0);
      function walk(facing) {
        for(let i=0;i<10;i++) game.step(axis,{facing});
        assert.ok(game.grounded);
        return axis*game.player.linvel().x;
      }
      const forward=walk(axis);
      assert.ok(forward>6);
      for(const mode of ['keyboard','mouse']) {
        const aim=toolAim(mode,axis,0,axis,mode==='keyboard',{x:-axis,y:0});
        assert.ok(Math.abs(walk(aim.direction.x)-forward*.88)<.01);
      }
      assert.equal(walk(axis),forward);
    } finally { game.dispose(); }
  }
});

test('keyboard mode ignores the pointer and Alt reverses aim without reversing movement', () => {
  const game=new Game();
  try {
    game.player.setTranslation({x:17.5,y:SHELF+.8},true);
    for(let i=0;i<20;i++) game.step(0);
    const start=game.player.translation().x;
    const pointer={x:.6,y:.8};
    assert.deepEqual(toolAim('keyboard',1,0,-1,false,pointer),{direction:{x:1,y:0},keyboard:true});
    const backpedal=toolAim('keyboard',1,0,1,true,pointer);
    assert.deepEqual(backpedal,{direction:{x:-1,y:0},keyboard:true});
    const diagonal=toolAim('keyboard',-1,1,-1,true,pointer).direction;
    assert.ok(diagonal.x>0 && diagonal.y>0);
    for(let i=0;i<16;i++) game.step(1,{facing:backpedal.direction.x});
    assert.ok(game.player.translation().x>start+.5);
    assert.equal(game.facing,-1);
  } finally { game.dispose(); }
});
