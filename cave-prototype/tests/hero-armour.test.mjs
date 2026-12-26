import test from 'node:test';
import assert from 'node:assert/strict';
import {miner} from '../src/art.ts';
import {emberdeepMiner} from '../src/emberdeep.ts';
import {armourFor,baseArmour,mantleArt,furCollar,heatSuit,gravityBoot,gravityHeel,airTank,regulator,diveMask} from '../src/hero-armour.ts';
import {gravitySteps} from '../src/travel-art.ts';
import {palette} from '../src/pixel-palette.ts';

test('armour art matches the shared hero rig and palette',()=>{
  for(const [rows,w,h] of [[heatSuit.body,20,15],[heatSuit.arm,14,7],[heatSuit.boot,8,6],
    [furCollar,22,8],[gravityBoot,8,6],[gravityHeel,6,6],[airTank,8,18],[regulator,16,8],[diveMask,17,8],
    ...gravitySteps.map(rows=>[rows,10,10]),...Object.values(mantleArt).map(rows=>[rows,15,10])]){
    assert.equal(rows.length,h);
    for(const row of rows){
      assert.equal(row.length,w);
      for(const pixel of row)assert.ok(pixel==='.' || palette[pixel]);
    }
  }
});

test('active boots work in Story and scuba gear only appears while swimming',()=>{
  const game={weighted:true,swimming:false};
  const boots=armourFor(game);
  assert.deepEqual(boots,{...baseArmour,boots:true});
  game.weighted=false;
  assert.deepEqual(armourFor(game,boots),baseArmour);
  const relics=new Set(['tank']);
  game.expedition={relics};
  const shore=armourFor(game);
  assert.deepEqual(shore,baseArmour);
  assert.equal(armourFor(game,shore),shore);
  game.swimming=true;
  const dive=armourFor(game,shore);
  assert.deepEqual(dive,{...baseArmour,tank:true,face:'regulator'});
  relics.add('mask');
  const full=armourFor(game,dive);
  assert.deepEqual(full,{...baseArmour,tank:true,face:'mask'});
  game.swimming=false;
  assert.deepEqual(armourFor(game,full),baseArmour);
  game.weighted=true;
  assert.deepEqual(armourFor(game,full),boots);
  game.weighted=false;
  game.swimming=true;
  relics.delete('tank');
  assert.deepEqual(armourFor(game),{...baseArmour,face:'mask'});
  game.swimming=false;
  assert.deepEqual(armourFor(game),baseArmour);
});

test('heroes layer upgrades, reuse their sprites and return to Story in base clothes',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}})})};
  t.after(()=>delete globalThis.document);
  const avatar=miner(true),hero=emberdeepMiner(avatar);
  function look(heat,mantle,climbing=false,extra={}){
    hero.wear({...baseArmour,heat,mantle,...extra});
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
    const heavy=look(true,'charged',false,{boots:true});
    assert.notDeepEqual(heavy,both);
    const diving={boots:true,tank:true,face:'mask'};
    assert.notDeepEqual(heavy,look(true,'charged',false,diving));
    assert.notDeepEqual(look(true,'charged',true,diving),look(true,'charged',true));
    assert.deepEqual(heavy,look(true,'charged',false,{boots:true}));
    assert.deepEqual(baseClimb,look(false,'none',true));
    assert.deepEqual(base,look(false,'none'));
  }
});
