import test from 'node:test';
import assert from 'node:assert/strict';
import {miner} from '../src/art.ts';
import {emberdeepMiner} from '../src/emberdeep.ts';
import {mantleFor,mantleArt,furCollar,heatSuit} from '../src/hero-armour.ts';
import {palette} from '../src/pixel-palette.ts';

test('armour art matches the shared hero rig and palette',()=>{
  for(const [rows,w,h] of [[heatSuit.body,20,15],[heatSuit.arm,14,7],[heatSuit.boot,8,6],
    [furCollar,22,8],...Object.values(mantleArt).map(rows=>[rows,15,10])]){
    assert.equal(rows.length,h);
    for(const row of rows){
      assert.equal(row.length,w);
      for(const pixel of row)assert.ok(pixel==='.' || palette[pixel]);
    }
  }
});

test('heroes layer the two upgrades, reuse their sprites and return to Story in base clothes',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}})})};
  t.after(()=>delete globalThis.document);
  const avatar=miner(true),hero=emberdeepMiner(avatar);
  function look(heat,mantle,climbing=false){
    hero.wear(heat,mantle);
    hero.update(0,0,0,0,false,false,0,climbing,true);
    const maps=[];
    avatar.group.traverseVisible(mesh=>{
      if(mesh.material?.map)maps.push(mesh.material.map.uuid);
    });
    return maps;
  }
  for(const id of ['hearthkeeper','wayfarer','tinkerer']){
    hero.equip(id);
    const base=look(false,'none'),baseClimb=look(false,'none',true);
    const fur=look(false,'charged'),heat=look(true,'none'),both=look(true,'charged');
    assert.notDeepEqual(base,fur);
    assert.notDeepEqual(base,heat);
    assert.notDeepEqual(both,fur);
    assert.notDeepEqual(both,heat);
    assert.notDeepEqual(both,look(true,'spent'));
    assert.deepEqual(both,look(true,'charged'));
    assert.notDeepEqual(baseClimb,look(true,'charged',true));
    assert.deepEqual(baseClimb,look(false,mantleFor(),true));
    assert.deepEqual(base,look(false,mantleFor()));
  }
});
