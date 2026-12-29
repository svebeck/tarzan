import assert from 'node:assert/strict';
import test, {before,after} from 'node:test';
import {Texture,Vector3} from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import {BEAR_ROAR_AT,PatrolMonster} from '../src/patrol-monster.ts';
import {jungleEnemy} from '../src/jungle-art.ts';
import {castleEnemy} from '../src/castle-enemies.ts';
import {patrolSpiderModel,spiderWebArt} from '../src/spider-art.ts';
import {worldBossArt} from '../src/world-boss-art.ts';
import {YetiFight} from '../src/yeti.ts';
import {yetiArt} from '../src/yeti-art.ts';
import {islandEnemy} from '../src/island-enemies.ts';
import {Abyss,demonTiming} from '../src/abyss.ts';
import {echoKing} from '../src/echo-king-art.ts';
import {abyssArt} from '../src/abyss-art.ts';
import {enemyModel} from '../src/enemy-art.ts';
import {usurper} from '../src/exploration-art.ts';
import {ART_PIXELS} from '../src/render-scale.ts';

await RAPIER.init();
before(()=>{
  // Only the rig transforms are needed. Skip texture decoding and WebGL.
  globalThis.document={
    createElement:()=>({getContext:()=>({fillRect(){
      assert.ok(this.fillStyle,'sprite pixel has no palette colour');
    }})}),
    createElementNS:()=>({addEventListener(){}})
  };
});
after(()=>delete globalThis.document);

test('redrawn monsters share the hero pixel pitch in their resting pose',()=>{
  function check(name,root){
    let checked=0;
    root.updateMatrixWorld(true);
    root.traverseVisible(mesh=>{
      const source=mesh.material?.map?.image;
      if(!source || mesh.geometry?.type!=='PlaneGeometry' || !mesh.material.alphaTest)return;
      const {width,height}=mesh.geometry.parameters;
      const scale=mesh.getWorldScale(new Vector3());
      assert.ok(Math.abs(width*Math.abs(scale.x)*ART_PIXELS-source.width)<.001,name+' width');
      assert.ok(Math.abs(height*Math.abs(scale.y)*ART_PIXELS-source.height)<.001,name+' height');
      checked++;
    });
    assert.ok(checked>0,name);
  }
  const boss=new PatrolMonster('knight',{x:265,y:3,left:255,right:281,demon:true});
  const demon=abyssArt(new Texture());
  demon.update(new Abyss({monsters:[boss]}),boss,0,270,3.8);
  check('demon',demon.root.getObjectByName('abyss-demon'));
  const king=usurper();
  king.update(new PatrolMonster('knight',{x:0,y:0,left:-5,right:5,king:true}),0);
  check('king',king.group);
  const echo=echoKing();
  echo.update(new PatrolMonster('knight',{x:0,y:0,left:-5,right:5,king:true,echoKing:true}),0,false,-1,0);
  check('Echo King',echo.group);
  const yeti=yetiArt();
  const fight=new YetiFight({x:10,y:15,landing:{x:0,y:1}});
  yeti.update({boss:fight.boss,windup:1,lift:0,recovery:0,release:fight.release},1,0);
  check('yeti',yeti.group);
  for(const name of ['knight','swordsman','axeman','archer','vampire','bandit','pirate','gunner',
    'gargoyle','imp','vaultFiend','wolf','demonWolf','gnome','ram','cactus','mummy','scorpion',
    'snake','monkey','crocodile','bat','iceBat','demonBat','caveHopper','maggot','lavaMaggot',
    'jay','lavaFly','eel','piranha','shark','crab','thornBeetle','puffer','sunfin','cinderMaw','dartFrog','crystalSlime']){
    check(name,enemyModel(name).group);
  }
});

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
    assert.ok(nut(-.85).visible);
    const early=nut(-.6);
    assert.ok(early.visible && early.x<-.4 && early.y>.7);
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

test('webs leave the fangs once, clear the recoil and join the simulated ray',()=>{
  const rig=patrolSpiderModel(true),art=spiderWebArt(new Texture());
  art.bind(rig.group);
  const silk=art.root.getObjectByName('flying-silk');
  for(const facing of [-1,1])for(const inverted of [false,true]){
    const queen=new PatrolMonster('webSpider',{x:0,y:0,left:-5,right:5});
    queen.inverted=inverted;
    queen.beginAttack(facing);
    const origin=queen.center;
    const shot={origin,direction:{x:facing,y:0},snare:inverted};
    let previous=-Infinity;
    for(let i=0;i<=18;i++){
      const time=i/60,distance=time*13;
      rig.update(queen,time,(queen.rules.windup+time)/queen.attackRate);
      shot.position={x:origin.x+facing*distance,y:origin.y};
      art.update({shot},origin,false,null,time);
      const x=silk.position.x*facing;
      assert.ok(x>previous,'silk must not follow the recoiling head');
      if(!i) {
        const jaw=rig.group.getObjectByName('winding-silk').getWorldPosition(new Vector3());
        assert.ok(x>1 && silk.position.x===jaw.x && silk.position.y===jaw.y);
      }
      if(distance>=3)assert.deepEqual([silk.position.x,silk.position.y],[shot.position.x,shot.position.y]);
      previous=x;
    }
  }
});

test('a web opens at the impact point and clears on expiry or level change',()=>{
  const art=spiderWebArt(new Texture()),hit=art.root.getObjectByName('silk-impact');
  const player={x:1,y:2};
  art.burst({position:{x:4,y:3},snare:true,hitPlayer:false},1);
  const draw=time=>art.update({shot:null},player,false,null,time);
  draw(1);
  const start=hit.scale.x;
  draw(1.15);
  assert.ok(hit.visible && hit.scale.x>start);
  assert.deepEqual([hit.position.x,hit.position.y],[4,3]);
  draw(1.5);
  assert.equal(hit.visible,false);
  art.burst({position:player,snare:false,hitPlayer:true},2);
  art.bind();
  draw(2.01);
  assert.equal(hit.visible,false);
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

test('Bristleback rears and opens its jaw with the roar, then plants before the charge',()=>{
  const rig=worldBossArt('bear');
  const mask=rig.group.getObjectByName('grizzly'),jaw=rig.group.getObjectByName('bear-jaw');
  const bear=new PatrolMonster('wolf',{x:0,y:0,left:-5,right:5,boss:'bear'});
  bear.beginAttack(1);
  function pose(t){
    rig.update(bear,0,t);
    return {height:mask.position.y,gap:mask.position.y-jaw.position.y};
  }
  const rest=pose(0),start=pose(BEAR_ROAR_AT),roar=pose(.52),charge=pose(bear.rules.windup);
  assert.ok(start.height>rest.height && roar.height>rest.height+1);
  assert.ok(Math.abs(start.gap-rest.gap)<.01 && roar.gap>rest.gap+.24);
  assert.ok(charge.height<rest.height && charge.gap<roar.gap);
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
