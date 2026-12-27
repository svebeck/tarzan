import test from 'node:test';
import assert from 'node:assert/strict';
import { hintParts, pickupHint } from '../src/control-hints.ts';

const icons=(text,input='keyboard')=>hintParts(text,input).filter(part=>typeof part!=='string');

test('tool pickups show only the active input, including a held drill button',()=>{
  for(const tool of ['pickaxe','shovel','grapple','drill']) {
    const touchKey={pickaxe:'Dig',shovel:'Dig',grapple:'Hook',drill:'Drill'}[tool];
    for(const [input,button] of Object.entries({
      keyboard:{key:'E'},mouse:{mouse:'left'},pad:{key:'RT'},touch:{key:touchKey}
    })) {
      const text=pickupHint(tool,input);
      assert.deepEqual(icons(text,input),[button]);
      if(tool==='drill') assert.match(text,/^Hold /);
    }
  }
});

test('ball boost uses the current jump binding and the base roll teaches only morphing',()=>{
  for(const [input,key] of Object.entries({keyboard:'Space',mouse:'Space',pad:'A',touch:'Jump'})) {
    assert.deepEqual(icons(pickupHint('ballBoost',input),input),[{key}]);
    assert.doesNotMatch(pickupHint('roll',input),/launch|boost/i);
  }
});

test('mouse buttons and keyboard shortcuts are rendered as icons',()=>{
  assert.deepEqual(hintParts('Hold F or the right mouse button to fly.','mouse'),
    ['Hold ',{key:'F'},' or ',{mouse:'right'},' to fly.']);
  assert.deepEqual(icons('Left click / Right click'),[{mouse:'left'},{mouse:'right'}]);
  assert.deepEqual(icons('Reset current level (Ctrl+R)'),[{key:'Ctrl'},{key:'R'}]);
});

test('directions and actions follow the active controls without styling ordinary verbs',()=>{
  const prompt='Double-tap Down, then hold Right and press Jump.';
  assert.deepEqual(icons(prompt),[{key:'S',arrow:'↓'},{key:'D',arrow:'→'},{key:'Space'}]);
  assert.deepEqual(icons(prompt,'pad'),[{key:'X'},{key:'→'},{key:'A'}]);
  assert.deepEqual(icons(prompt,'touch'),[{key:'↓'},{key:'→'},{key:'Jump'}]);
  assert.deepEqual(icons('Press RT and hold Up. Press A to jump off.','pad'),[{key:'RT'},{key:'↑'},{key:'A'}]);
  assert.deepEqual(icons('A spider! Jump over it. Fly up the ice face and turn right.'),[]);
});

test('only mouse aim offers right click for jet thrust',()=>{
  const text='Hold F or Fly to cross the gaps.';
  assert.deepEqual(icons(text,'mouse'),[{mouse:'right'}]);
  for(const input of ['mouse','keyboard','touch','pad']) {
    assert.deepEqual(icons(pickupHint('jet',input),input),icons(text,input));
    assert.deepEqual(icons('Jet Pack (F or Fly)',input),icons(text,input));
  }
  assert.deepEqual(icons(text),[{key:'F'}]);
  assert.deepEqual(icons(text,'touch'),[{key:'Fly'}]);
  assert.deepEqual(icons(text,'pad'),[{key:'LT'}]);
});

test('gamepad prompts distinguish aiming, crouching and directional input',()=>{
  assert.deepEqual(icons('Aim with the right stick and press RT to throw.','pad'),
    [{key:'right stick'},{key:'RT'}]);
  assert.deepEqual(icons('Hold Down to duck under the blades.','pad'),[{key:'B'}]);
  assert.deepEqual(icons('Hold Down to dive and Up to surface.','pad'),[{key:'↓'},{key:'↑'}]);
  assert.deepEqual(icons('Hold Right and Up. Press X to roll.','pad'),[{key:'→'},{key:'↑'},{key:'X'}]);
  assert.deepEqual(icons('Jet Pack (F or Fly)','pad'),[{key:'LT'}]);
  assert.deepEqual(icons('Right stick to scroll','keyboard'),[]);
});
