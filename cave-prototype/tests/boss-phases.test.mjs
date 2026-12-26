import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { PatrolMonster } from '../src/patrol-monster.ts';
import { SpiderWebs } from '../src/spider-web.ts';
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
      assert.equal(bear.vx,expedition ? (direction===1 ? 8 : -12) : (direction===1 ? 10 : -14));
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

test('the Queen anchors to the roof, finishes two volleys and rests between them even under pressure',t=>{
  const world=arena(t),shape=new RAPIER.Ball(.4);
  world.createCollider(RAPIER.ColliderDesc.cuboid(5,1).setTranslation(22,13));
  world.step();
  const durations=[];
  for(const hp of [42,20]){
    const queen=new PatrolMonster('webSpider',area),webs=new SpiderWebs();
    queen.setExpeditionHealth(42);
    queen.hearts=hp;
    const shots=[],path=[],rests={rest:0,land:0};
    for(let i=0;i<1800;i++){
      queen.step(world,dt);
      webs.step(world,queen,{x:17,y:6},shape,dt,false);
      if(path.at(-1)!==webs.phase)path.push(webs.phase);
      if(webs.fired)shots.push(webs.phase);
      if(webs.phase==='climb')assert.ok(Math.abs(queen.silkTip-12)<.001);
      if(webs.phase==='roof'){
        assert.ok(queen.inverted);
        assert.ok(queen.y>9 && queen.y<12);
      }
      if(queen.restingSpider){
        assert.ok(!webs.shot && !webs.aim && !queen.inverted && !queen.countering);
        assert.ok(Math.abs(queen.y-area.y)<.001);
        if(!rests[webs.phase]++){
          const before=queen.hearts;
          assert.ok(queen.hit(1,'pickaxe'));
          assert.equal(queen.hearts,before-1.5);
        }else if(queen.ready && i%52===0)queen.hit(1,'grapple');
      }
      if(webs.phase==='ground' && rests.land)break;
    }
    assert.deepEqual(path,['ground','rest','silk','climb','roof','drop','land','ground']);
    assert.deepEqual(shots,['ground','ground','ground','roof','roof','roof']);
    assert.ok(rests.rest>=180 && rests.land>=192);
    durations.push(rests);
    queen.resetBoss();webs.clear();
    assert.ok(!queen.silkTip && !queen.nest && !queen.inverted && !webs.shot);
  }
  assert.ok(durations[1].rest<durations[0].rest && durations[1].land<durations[0].land);
});

test('Bristleback alternates charges and stationary paw slams, exposing his mask only after impact',t=>{
  const world=arena(t),bear=new PatrolMonster('wolf',{...area,boss:'bear'});
  bear.setExpeditionHealth(44);
  bear.hearts=22;
  for(const slam of [false,true,false,true]){
    const start=bear.x,dir=start>22?-1:1;
    bear.beginAttack(dir);
    assert.equal(bear.pawSlam,slam);
    const hp=bear.hearts;
    bear.hit(-dir,'pickaxe');
    assert.equal(bear.hearts,hp);
    while(bear.attackTime<bear.rules.windup+bear.rush+.22)bear.step(world,dt);
    assert.equal(bear.slamOpening,slam);
    assert.equal(bear.x===start,slam);
    bear.hit(-dir,'pickaxe');
    assert.equal(bear.hearts,hp-(slam?2:0));
    while(bear.attackTime!==null)bear.step(world,dt);
    assert.ok(!bear.pawSlam);
  }
});

test('a punish hit cannot cancel an Expedition opening into a fresh counter',t=>{
  const world=arena(t);
  for(const m of [new PatrolMonster('mummy',{...area,boss:'pharaoh'}),
    new PatrolMonster('pirate',{...area,boss:'captain'}),new PatrolMonster('wizard',area),
    new PatrolMonster('knight',{...area,king:true}),new PatrolMonster('knight',{...area,blackKnight:true})]){
    m.setExpeditionHealth(48);
    m.beginAttack(-1,false,2);
    m.hit(1,'pickaxe');
    assert.equal(m.hearts,47.5);
    for(let n=0;n<150 && !m.opening;n++)m.step(world,dt);
    assert.ok(m.opening && m.attackDuration-m.attackTime>1.5);
    m.hit(1,'pickaxe');
    assert.equal(m.hearts,46);
    for(let n=0;n<60;n++){
      m.step(world,dt);
      assert.ok(m.opening && !m.canAttack && !m.guarding && !m.countering);
    }
  }
});

test('two Yeti shots leave a full rest measured from the second impact',t=>{
  const world=arena(t),fight=new YetiFight({...area,landing:{x:10,y:0}});
  const player={translation:()=>({x:10,y:5.8})},shape=new RAPIER.Ball(.4);
  let shots=0,frames=0;
  for(let i=0;i<780 && shots<3;i++){
    fight.step(world,player,shape,dt);
    if(fight.event==='fire')shots++;
    if(fight.resting){
      assert.equal(shots,2);
      assert.ok(!fight.windup && !fight.shot);
      frames++;
    }
  }
  assert.equal(shots,3);
  assert.ok(frames>=170);
});

test('Black Gale steps back after a lunge and waits for the entire macaw dive before lowering his sabre',t=>{
  const world=arena(t),shape=new RAPIER.Ball(.35);
  const captain=new PatrolMonster('pirate',{...area,boss:'captain'});
  captain.setExpeditionHealth(48);
  captain.hearts=20;
  captain.beginAttack(1);
  const guns=captain.arsenal;
  let farthest=area.x,swoop=false,opening=0;
  for(let f=0;f<300;f++){
    captain.step(world,dt);
    guns.step(world,captain,{x:24,y:5.8},shape,dt);
    farthest=Math.max(farthest,captain.x);
    if(guns.diving)swoop=true;
    if(guns.resting){
      assert.ok(swoop && captain.opening && !captain.canAttack && !guns.shot);
      if(!opening)captain.hit(-1,'pickaxe');
      opening++;
    }else if(opening)break;
    else assert.ok(!captain.opening);
  }
  assert.ok(farthest>area.x+.6 && Math.abs(captain.x-area.x)<.1);
  assert.ok(opening>100);
  assert.equal(captain.hearts,18.5);
  captain.resetBoss();
  assert.ok(!guns.flight && !guns.holdingGround && !captain.opening);
});

test('the wizard finishes his opening before blinking away from a threshold hit',t=>{
  const world=arena(t),shape=new RAPIER.Ball(.35),duel=new WizardDuel({west:15,east:23,floor:5});
  const m=duel.boss;
  m.setExpeditionHealth(96);
  m.hearts=65;
  const tick=()=>{m.step(world,dt);duel.step(world,{x:21,y:5.8},shape,dt);};
  for(let f=0;f<140 && !m.opening;f++)tick();
  assert.ok(m.opening);
  m.hit(1,'pickaxe');
  for(let f=0;f<110;f++){
    tick();
    assert.equal(m.x,23);
    assert.ok(!duel.aim && !duel.blink && m.opening);
  }
  for(let f=0;f<100 && !duel.blink;f++)tick();
  assert.equal(m.x,15);
});
