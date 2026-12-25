import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { PatrolMonster } from '../src/patrol-monster.ts';
import { YetiFight } from '../src/yeti.ts';
import { WizardDuel } from '../src/wizard-duel.ts';

await RAPIER.init();
const area={x:22,y:5,left:0,right:48},dt=1/60;
function arena(t){
  const world=new RAPIER.World({x:0,y:-22});
  t.after(()=>world.free());
  world.createCollider(RAPIER.ColliderDesc.cuboid(24,1).setTranslation(24,4));
  world.step();
  return world;
}

test('bear gives a full warning, then keeps its committed speed through the half-health transition',t=>{
  const world=arena(t);
  for(const expedition of [false,true]){
    const bear=new PatrolMonster('wolf',{...area,boss:'bear'});
    if(expedition)bear.setExpeditionHealth(46);
    for(const direction of [1,-1]){
      bear.beginAttack(direction);
      const start=bear.x;
      assert.ok(bear.rules.windup>=1);
      while(bear.attackTime+dt<bear.rules.windup-1e-8){
        bear.step(world,dt);
        assert.equal(bear.x,start);
        assert.equal(bear.strike(),false);
      }
      bear.hearts=bear.rules.hearts/2;
      bear.step(world,dt);
      assert.equal(bear.vx,direction===1 ? 10 : -14);
      while(bear.attackTime!==null)bear.step(world,dt);
      assert.ok(Math.abs((bear.x-start)*direction-(expedition ? 12 : 14.5))<.25);
    }
  }
});

test('bear and spider chain two moves with a full windup on each and a rest after the pair',t=>{
  const world=arena(t);
  for(const m of [new PatrolMonster('wolf',{...area,boss:'bear'}),new PatrolMonster('webSpider',area)]){
    const {duration,windup}=m.rules;
    for(let i=0;i<3;i++){
      m.beginAttack(i%2?-1:1);
      m.hearts=m.rules.hearts/2;
      assert.equal(m.attackPhase,i===0?1:2);
      const recovery=m.attackDuration;
      assert.ok(i===1 ? recovery<duration : recovery===duration);
      let struck=false;
      for(let f=0;f<240 && m.attackTime!==null;f++){
        if(m.strike()){
          assert.ok(Math.abs(m.attackTime-windup)<dt);
          struck=true;
        }
        m.step(world,dt);
      }
      assert.ok(struck && m.canAttack);
    }
    m.beginAttack(-1);
    m.resetBoss();
    assert.equal(m.bossPhase,1);
    assert.equal(m.attackDuration,duration);
    assert.equal(m.attackTime,null);
  }
});

test('wounded serpent dives across a nearby swimmer and commits to the bubble location',t=>{
  const world=arena(t),m=new PatrolMonster('snake',{...area,boss:'serpent'});
  const p={x:24,y:6};
  m.step(world,dt,undefined,p);
  assert.equal(m.dive,0);
  m.hearts=4;
  m.beginAttack(1);
  for(let i=0;i<200 && !m.dive;i++)m.step(world,dt,undefined,p);
  assert.ok(m.dive>0 && m.x<p.x);
  const breach=m.x;
  for(let i=0;i<60 && m.dive;i++)m.step(world,dt,undefined,{x:18,y:6});
  assert.equal(m.x,breach);
  assert.equal(m.attackTime,0);
  assert.equal(m.facing,-1);
});

test('pharaoh lunges farther after half health',t=>{
  const world=arena(t);
  function travel(health){
    const m=new PatrolMonster('mummy',{...area,boss:'pharaoh'});
    m.hearts=health;
    m.beginAttack(1);
    for(let i=0;i<90 && m.attackTime<m.rules.windup+.05;i++)m.step(world,dt);
    return m.x-area.x;
  }
  assert.ok(travel(5)>travel(10)+.6);
});

test('the yeti finishes a committed lob, then alternates shoulder throws with lobs',t=>{
  const world=arena(t),fight=new YetiFight({...area,landing:{x:10,y:0}});
  const player={translation:()=>({x:10,y:5.8})},shape=new RAPIER.Ball(.4);
  const speeds=[];
  for(let i=0;i<600 && speeds.length<3;i++){
    fight.step(world,player,shape,dt);
    if(fight.event==='windup')fight.boss.hearts=fight.boss.rules.hearts/2;
    if(fight.event==='fire')speeds.push(Math.abs(fight.shot.velocity.x));
  }
  assert.equal(speeds.length,3);
  assert.equal(speeds[0],speeds[2]);
  assert.ok(speeds[1]>speeds[0]*1.4);
  fight.clear();
  assert.equal(fight.fastball,false);
});

test('wizard casts a single bolt before half health and a fan afterward',t=>{
  const world=arena(t),shape=new RAPIER.Ball(.4);
  for(const count of [1,3]){
    const duel=new WizardDuel({west:15,east:23,floor:5});
    if(count===3)duel.boss.hearts=duel.boss.rules.hearts/2;
    for(let i=0;i<120 && !duel.fired;i++){
      duel.boss.step(world,dt);
      duel.step(world,{x:17,y:6},shape,dt);
    }
    assert.equal(duel.bolts.length,count);
  }
});

test('a late hit cannot turn an ordinary royal slam into a heavy wave',t=>{
  const world=arena(t),king=new PatrolMonster('knight',{...area,king:true});
  for(const heavy of [false,true]){
    king.resetBoss();
    if(heavy)king.hearts=7;
    king.beginAttack(1);
    king.hearts=7;
    let hit=false;
    for(let i=0;i<80;i++){
      king.step(world,dt);
      if(king.slam.step(king,27,6,dt))hit=true;
    }
    assert.equal(king.slam.heavy,heavy);
    assert.equal(hit,heavy);
  }
});
