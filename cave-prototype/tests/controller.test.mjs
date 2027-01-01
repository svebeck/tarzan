import test from 'node:test';
import assert from 'node:assert/strict';
import { Controller,Pad } from '../src/controller.ts';

function sample(keys=[],axes=[0,0,0,0],index=0) {
  const buttons=Array.from({length:17},(_,i)=>({pressed:keys.includes(i),value:Number(keys.includes(i))}));
  return {buttons,axes,connected:true,mapping:'standard',index};
}

test('standard gamepad can run, aim behind, jump, thrust and attack together',()=>{
  const pad=new Controller();
  assert.equal(pad.sample([null,sample([0,6,7],[.9,0,-.8,-.6],1)],10),true);
  assert.equal(pad.x,1);
  assert.equal(pad.y,0);
  assert.deepEqual(pad.aim,{x:-.8,y:.6});
  assert.equal(pad.pressed,Pad.jump|Pad.use|Pad.jet|Pad.right);
  assert.equal(pad.sample([null,sample([0,6,7],[.9,0,-.8,-.6],1)],30),false);
  assert.equal(pad.pressed,0);
  assert.equal(pad.held,Pad.jump|Pad.use|Pad.jet|Pad.right);
});

test('safe transitions preserve a held stick, suppress actions and honour release',()=>{
  const pad=new Controller();
  pad.sample([sample([0,7],[1,-1,0,0])],10);
  pad.clearForTransition(true);
  pad.sample([sample([0,7],[1,-1,0,0])],20);
  assert.equal(pad.held,Pad.right);
  assert.equal(pad.pressed,0);
  pad.sample([sample([])],30);
  assert.equal(pad.held,0);
  pad.sample([sample([14])],40);
  pad.clearForTransition();
  pad.sample([sample([14])],50);
  assert.equal(pad.held,0);
});

test('stick drift and nonstandard devices leave desktop controls alone',()=>{
  const pad=new Controller();
  assert.equal(pad.sample([{...sample([0]),mapping:''},sample([],[.12,.13,-.09,.12],1)],10),false);
  assert.equal(pad.held,0);
  assert.equal(pad.aim,undefined);
  pad.sample([sample([],[-.65,.66,.82,.22])],20);
  assert.equal(pad.x,-1);
  assert.equal(pad.y,-1);
  assert.ok(Math.abs(Math.hypot(pad.aim.x,pad.aim.y)-1)<1e-6);
  pad.sample([sample([],[.04,.04,.05,.05])],40);
  assert.equal(pad.aim,undefined);
  assert.equal(pad.held,0);
});

test('menu repeat never creates extra down taps and direction changes register immediately',()=>{
  const pad=new Controller();
  const down=sample([13]);
  for(const [now,nav] of [[0,Pad.down],[120,0],[340,Pad.down],[400,0],[450,Pad.down]]) {
    pad.sample([down],now);
    assert.equal(pad.nav,nav);
    assert.equal(pad.pressed,now===0 ? Pad.down : 0);
  }
  pad.sample([sample([12])],460);
  assert.equal(pad.nav,Pad.up);
  assert.equal(pad.y,1);
  pad.sample([down],480);
  assert.equal(pad.pressed,Pad.down);
});

test('confirming, skipping, changing tools and resuming require a fresh action',()=>{
  const pad=new Controller();
  pad.sample([sample([0,7,15])],0);
  pad.consume();
  pad.sample([sample([0,7,15])],500);
  assert.equal(pad.held|pad.pressed|pad.nav,0);
  pad.sample([sample()],501);
  pad.sample([sample([0,7,15])],510);
  pad.consume(Pad.use);
  assert.equal(pad.held,Pad.jump|Pad.right);
  pad.sample([sample([7,15])],520);
  assert.equal(pad.held,Pad.right);
  pad.sample([sample([15])],530);
  pad.sample([sample([7,15])],540);
  assert.equal(pad.pressed,Pad.use);
});

test('analogue triggers have separate press and release thresholds',()=>{
  const pad=new Controller();
  const input=sample();
  for(const [value,held] of [[.14,false],[.4,true],[.25,true],[.15,false],[.22,false]]) {
    input.buttons[7].value=value;
    pad.sample([input],10);
    assert.equal(!!(pad.held&Pad.use),held);
  }
});

test('disconnect clears sticks and buttons and allows a different controller to take over',()=>{
  const pad=new Controller();
  pad.sample([sample([7],[1,0,0,1])],0);
  pad.sample([null],10);
  assert.ok(pad.disconnected);
  assert.equal(pad.held|pad.pressed|pad.nav,0);
  assert.equal(pad.aim,undefined);
  pad.sample([null,sample([1,2,3,4,5,9],undefined,1)],20);
  assert.equal(pad.disconnected,false);
  assert.equal(pad.pressed,Pad.crouch|Pad.roll|Pad.hints|Pad.previous|Pad.next|Pad.menu);
  assert.equal(pad.y,-1);
});
