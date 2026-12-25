import assert from 'node:assert/strict';
import test, {before,after} from 'node:test';
import {Texture,Vector3} from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import {PatrolMonster} from '../src/patrol-monster.ts';
import {jungleEnemy} from '../src/jungle-art.ts';
import {castleEnemy} from '../src/castle-enemies.ts';
import {patrolSpiderModel} from '../src/spider-art.ts';
import {worldBossArt} from '../src/world-boss-art.ts';
import {YetiFight} from '../src/yeti.ts';
import {yetiArt} from '../src/yeti-art.ts';
import {islandEnemy} from '../src/island-enemies.ts';
import {Abyss,demonTiming} from '../src/abyss.ts';
import {abyssArt} from '../src/abyss-art.ts';

await RAPIER.init();
before(()=>{
  // Only the rig transforms are needed. Skip texture decoding and WebGL.
  globalThis.document={
    createElement:()=>({getContext:()=>({fillRect(){}})}),
    createElementNS:()=>({addEventListener(){}})
  };
});
after(()=>delete globalThis.document);

function attack(kind,rig,part,facing,boss) {
  const enemy=new PatrolMonster(kind,{x:0,y:0,left:-5,right:5,boss});
  enemy.beginAttack(facing);
  const mesh=rig.group.getObjectByName(part);
  return offset=>{
    rig.update(enemy,0,(enemy.rules.windup+offset)/enemy.attackRate);
    const {x,y}=mesh.getWorldPosition(new Vector3());
    return {visible:mesh.visible,x:x*facing,y};
  };
}

test('the coconut clears the head and the bow stays level until projectile release',()=>{
  for(const facing of [-1,1]) {
    const nut=attack('monkey',jungleEnemy('monkey'),'held-coconut',facing);
    const raised=nut(-.11);
    assert.ok(raised.visible && raised.x<-.4 && raised.y>.7);
    const thrown=nut(0);
    assert.ok(!thrown.visible && Math.abs(thrown.x-.58)<.04 && Math.abs(thrown.y-1.15)<.04);

    const arrow=attack('archer',castleEnemy('archer'),'nocked-arrow',facing);
    const drawn=arrow(-.02);
    assert.ok(drawn.visible && Math.abs(drawn.y-1.28)<.03);
    assert.equal(arrow(0).visible,false);
  }
});

test('the spider queen gathers silk before firing and releases it on the strike',()=>{
  const silk=attack('webSpider',patrolSpiderModel(true),'winding-silk',1);
  assert.equal(silk(-.1).visible,true);
  assert.equal(silk(0).visible,false);
});

test('the captain primes his pistol and the macaw folds its raised wing as it dives',()=>{
  const rig=islandEnemy('pirate',true);
  const captain=new PatrolMonster('pirate',{x:0,y:0,left:-5,right:5,boss:'captain'});
  const gun=rig.group.getObjectByName('pistol-prime');
  const wing=rig.group.getObjectByName('macaw-raised-wing');
  for(const facing of [-1,1]){
    captain.facing=facing;
    const arms=captain.arsenal;
    arms.action='pistol';
    arms.elapsed=.55;
    arms.flight={position:{x:0,y:4},facing,age:.5};
    rig.update(captain,0,0);
    assert.ok(gun.visible && wing.visible);
    assert.ok(gun.getWorldPosition(new Vector3()).x*facing>0);
    arms.elapsed=.7;
    arms.flight.age=.8;
    rig.update(captain,0,0);
    assert.ok(!gun.visible && !wing.visible);
  }
});

test('the demon kindles the committed claw and lifts rock only at future eruptions',()=>{
  const boss=new PatrolMonster('knight',{x:265,y:3,left:255,right:281,demon:true});
  const a=new Abyss({monsters:[boss]});
  const rig=abyssArt(new Texture());
  const charge=rig.root.getObjectByName('demon-kindling');
  const stones=rig.root.getObjectsByProperty('name','lifting-basalt');
  const pose=clock=>{a.clock=clock;rig.update(a,boss,clock,270,3.8);};
  a.round=1;
  for(const side of [-1,1]){
    boss.facing=side;
    a.aim={x:boss.x+side*5,y:3.8};
    pose(.71);
    assert.ok(charge.visible && (charge.position.x-boss.x)*side>1);
    pose(2);
    assert.ok(!charge.visible);
  }
  a.clear();
  a.round=2;
  a.marks.push(261,266,271);
  pose(demonTiming.erupt-.1);
  assert.deepEqual(stones.filter(s=>s.visible).map(s=>s.position.x),a.marks);
  pose(demonTiming.erupt+.1);
  assert.ok(stones.every(s=>!s.visible));
});

test('the bear and serpent lower their heads and drive forward in both directions',()=>{
  for(const facing of [-1,1]) {
    for(const [boss,kind,head] of [['bear','wolf','grizzly'],['serpent','snake','viper']]) {
      const pose=attack(kind,worldBossArt(boss),head,facing,boss);
      const ready=pose(-.09),strike=pose(.1);
      assert.ok(strike.x>ready.x && strike.y<ready.y,boss);
    }
  }
});

test('the yeti hands its snowball off at the physics launch point',()=>{
  const fight=new YetiFight({x:10,y:15,landing:{x:0,y:1}});
  const rig=yetiArt();
  rig.update({boss:fight.boss,windup:1,lift:0,recovery:0,release:fight.release},1,0);
  const orb=rig.group.getObjectByName('yeti-snowball');
  assert.ok(orb.visible);
  const {x,y}=orb.getWorldPosition(new Vector3());
  assert.deepEqual({x,y},fight.release);
});
