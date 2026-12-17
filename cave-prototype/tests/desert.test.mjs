import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { environmentLevel } from '../src/environments.ts';
import { Game } from '../src/game.ts';

await RAPIER.init();

function encounter(t,kind,range) {
  const {level}=environmentLevel('desert');
  const enemy=level.patrols.find(p=>p.kind===kind);
  const game=new Game(undefined,{...level,patrols:[enemy],spawn:{x:enemy.x-range,y:enemy.y+.81}});
  t.after(()=>game.dispose());
  return game;
}

for(const kind of ['cactus','mummy']) {
  test(`the ${kind} winds up and strikes once with knockback`,t=>{
    const game=encounter(t,kind,kind==='cactus' ? 1.15 : 1.95);
    const enemy=game.monster,start=enemy.x;
    for(let i=0;i<16;i++) game.step(0);
    assert.ok(enemy.attackTime>0);
    assert.equal(game.hearts,3);
    for(let i=0;i<60 && !game.lastDamage;i++) game.step(0);
    assert.equal(game.lastDamage,kind);
    assert.ok(game.player.linvel().x<0);
    if(kind==='mummy') assert.ok(start-enemy.x>.6);
    else assert.equal(enemy.x,start);
    for(let i=0;i<25;i++) game.step(0);
    assert.equal(game.hearts,2);
  });

  test(`a pickaxe interrupts the ${kind} before impact`,t=>{
    const game=encounter(t,kind,1.15);
    for(let i=0;i<12;i++) game.step(0);
    assert.ok(game.monster.attackTime>0);
    assert.ok(game.strikeMonster({x:1,y:0},'pickaxe'));
    assert.equal(game.monster.attackTime,null);
    assert.equal(game.monster.hearts,1);
    for(let i=0;i<55;i++) game.step(0);
    assert.equal(game.hearts,3);
  });
}

test('mummies patrol while living cacti stay rooted in the dunes',t=>{
  const game=new Game(undefined,environmentLevel('desert').level);
  t.after(()=>game.dispose());
  const start=game.monsters.map(m=>m.x);
  for(let i=0;i<60;i++) game.step(0);
  game.monsters.forEach((monster,i)=>{
    if(monster.kind==='mummy') assert.ok(Math.abs(start[i]-monster.x)>1);
    if(monster.kind==='cactus') assert.equal(monster.x,start[i]);
  });
});
