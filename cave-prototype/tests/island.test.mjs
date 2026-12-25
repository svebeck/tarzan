import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { environmentLevel } from '../src/environments.ts';
import { Game } from '../src/game.ts';
import { Material, WIDTH } from '../src/cave.ts';
import { islands } from '../src/expedition.ts';
import { storyChapter } from '../src/story.ts';
import { geology } from '../src/art.ts';

await RAPIER.init();

function onDeck(t,x=77) {
  const {level}=storyChapter(islands.at(-1),['pickaxe','grapple']);
  // Isolate the duel so the second gunner cannot hit a dodging player.
  const patrols=level.patrols.filter(enemy=>enemy.boss==='captain');
  const game=new Game(undefined,{...level,patrols,spawn:{x,y:29.81}});
  t.after(()=>game.dispose());
  return game;
}

test('Black Gale hull and stern render as timber while the deck support remains solid',t=>{
  const game=onDeck(t);
  assert.equal(game.cave.solid[70+27*WIDTH],Material.Bedrock);
  let count=0;
  for(const chunk of game.cave.chunks.values()) {
    const geometry=geology(chunk,true);
    const {position,weather,ground}=geometry.attributes;
    for(let i=0;i<position.count;i++) {
      if(position.getX(i)<54 || position.getY(i)<18) continue;
      assert.equal(ground.getW(i),0);
      assert.equal(weather.getZ(i),1);
      count++;
    }
    geometry.dispose();
  }
  assert.ok(count>0);
});

test('the captain telegraphs a pistol shot and a delayed grenade at range',t=>{
  const game=onDeck(t),arms=game.worldBoss.arsenal;
  for(let i=0;i<40;i++)game.step(0);
  assert.equal(arms.action,'pistol');
  assert.equal(arms.shot,null);
  for(let i=0;i<60&&!game.lastDamage;i++)game.step(0);
  assert.equal(game.lastDamage,'pistol');
  assert.equal(game.hearts,2);
  let peak=0,landed=0;
  for(let i=0;i<260&&!arms.explosion;i++) {
    game.step(0);
    if(arms.shot?.kind==='grenade') {
      peak=Math.max(peak,arms.shot.position.y);
      if(arms.shot.landed)landed++;
    }
  }
  assert.ok(peak>32 && landed>30);
  assert.ok(arms.explosion);
  assert.equal(game.lastDamage,'grenade');
  assert.equal(game.hearts,1);
  assert.ok(game.player.linvel().y>5);
  game.step(0);
  assert.equal(arms.explosion,null);
});

test('only pistol shots aimed in phase two call the macaw down from its perch',t=>{
  for(const early of [false,true]){
    const game=onDeck(t),boss=game.worldBoss,arms=boss.arsenal;
    if(early)boss.hearts=5;
    for(let i=0;i<40;i++)game.step(0);
    assert.equal(arms.action,'pistol');
    boss.hearts=5;
    for(let i=0;i<50 && !arms.shot;i++)game.step(0);
    assert.equal(arms.shot?.kind,'pistol');
    game.step(0);
    assert.equal(arms.callingBird,early);
  }
});

test('duck under the pistol and move clear of the grenade after its aim locks',t=>{
  const game=onDeck(t),arms=game.worldBoss.arsenal;
  for(let i=0;i<190 && arms.action!=='grenade';i++)game.step(0,{vertical:-1});
  assert.equal(game.hearts,3);
  assert.equal(arms.action,'grenade');
  for(let i=0;i<160&&!arms.explosion;i++)game.step(game.player.translation().x>73.5 ? -1 : 0);
  assert.ok(Math.abs(arms.explosion.x-77)<.25);
  assert.equal(game.hearts,3);
});

for(const duck of [false,true])test(duck ? 'duck under the diving parrot' : 'the parrot pecks once and returns harmlessly',t=>{
  const game=onDeck(t),arms=game.worldBoss.arsenal;
  for(let i=0;i<350 && !arms.flight;i++) {
    const retreat=arms.action==='grenade' && game.player.translation().x>73.5;
    game.step(retreat?-1:0,{vertical:arms.action==='pistol'||arms.shot?.kind==='pistol'?-1:0});
  }
  assert.ok(arms.callingBird);
  assert.equal(game.hearts,3);
  const target=arms.flight.target.x;
  let dives=0;
  for(let i=0;i<155 && arms.flight;i++) {
    assert.equal(arms.flight.target.x,target);
    game.step(0,{vertical:duck||arms.action==='pistol'?-1:0});
    if(arms.diving)dives++;
  }
  assert.equal(dives,1);
  assert.equal(arms.flight,null);
  assert.equal(game.hearts,duck?3:2);
  assert.equal(game.lastDamage,duck?null:'parrot');
});

test('grappling cannot cancel pistol fire and respawning clears pending attacks',t=>{
  const game=onDeck(t),boss=game.worldBoss,arms=boss.arsenal;
  for(let i=0;i<40;i++)game.step(0);
  assert.equal(arms.action,'pistol');
  boss.hit(1,'grapple');
  assert.equal(boss.hearts,boss.rules.hearts-.5);
  for(let i=0;i<40&&!arms.shot;i++)game.step(0);
  assert.equal(arms.shot.kind,'pistol');
  game.respawn('fall');
  assert.equal(arms.shot,null);
  assert.equal(arms.action,null);
  assert.equal(boss.hearts,boss.rules.hearts);
});

test('the captain still lunges with the sabre in close quarters',t=>{
  const game=onDeck(t,82.5);
  for(let i=0;i<80&&!game.lastDamage;i++)game.step(0);
  assert.equal(game.lastDamage,'sabre');
  assert.equal(game.worldBoss.arsenal.action,null);
});

function encounter(t,kind,range,wall=false) {
  const {level}=environmentLevel('island');
  const enemy=level.patrols.find(p=>p.kind===kind);
  if(wall) for(let y=26;y<30;y++) level.layout.solid[59+y*WIDTH]=Material.Stone;
  const game=new Game(undefined,{...level,patrols:[enemy],spawn:{x:enemy.x-range,y:26.81}});
  t.after(()=>game.dispose());
  return game;
}

for(const [kind,cause,range] of [['crab','pinch',1.45],['pirate','sabre',1.55],['gunner','cannon',7]]) {
  test(`${kind} telegraphs its attack, hits once and knocks the miner back`,t=>{
    const game=encounter(t,kind,range);
    for(let i=0;i<20;i++) game.step(0);
    assert.ok(game.monster.attackTime>0);
    assert.equal(game.hearts,3);
    for(let i=0;i<100 && !game.lastDamage;i++) game.step(0);
    assert.equal(game.lastDamage,cause);
    assert.ok(game.player.linvel().x<0);
    for(let i=0;i<25;i++) game.step(0);
    assert.equal(game.hearts,2);
  });

  test(`a pickaxe can interrupt the ${kind} during windup`,t=>{
    const game=encounter(t,kind,1.3);
    for(let i=0;i<10;i++) game.step(0);
    assert.ok(game.monster.attackTime>0);
    assert.ok(game.strikeMonster({x:1,y:0},'pickaxe'));
    assert.equal(game.monster.attackTime,null);
    for(let i=0;i<55;i++) game.step(0);
    assert.equal(game.hearts,3);
  });
}

test('a pirate alternates a heavy cut and a quicker, longer lunging thrust',t=>{
  const game=encounter(t,'pirate',1.55);
  const pirate=game.monster;
  game.step(0);
  const start=pirate.x,overhead=pirate.sabre;
  assert.equal(overhead.move,'overhead');
  for(let i=0;i<60 && game.hearts===3;i++) game.step(0);
  assert.equal(game.lastDamage,'sabre');
  const distance=start-pirate.x,lift=game.player.linvel().y;
  assert.ok(distance>.6);
  for(let i=0;i<100 && pirate.sabre.move!=='stab';i++) game.step(1);
  assert.equal(pirate.sabre.move,'stab');
  assert.ok(pirate.sabre.windup<overhead.windup);
  const second=pirate.x;
  for(let i=0;i<50 && game.hearts===2;i++) game.step(1);
  assert.equal(game.lastDamage,'stab');
  assert.ok(second-pirate.x>distance);
  assert.ok(game.player.linvel().y<lift);
});

test('ducking under the thrust avoids damage but the next overhead cut still connects',t=>{
  const game=encounter(t,'pirate',1.55);
  for(let i=0;i<60 && game.hearts===3;i++) game.step(0);
  assert.equal(game.hearts,2);
  const duck={vertical:-1};
  for(let i=0;i<115 && game.monster.sabre.move!=='stab';i++) game.step(1,duck);
  assert.equal(game.monster.sabre.move,'stab');
  for(let i=0;i<45;i++) game.step(1,duck);
  assert.ok(game.crouching);
  assert.equal(game.hearts,2);
  for(let i=0;i<100 && game.hearts===2;i++) game.step(1,duck);
  assert.equal(game.hearts,1);
  assert.equal(game.lastDamage,'sabre');
});

test('a rock wall intercepts a cannonball before it can hit the player',t=>{
  const game=encounter(t,'gunner',7,true);
  const {cannon}=game.monster;
  for(let i=0;i<100 && !cannon.impact;i++) game.step(0);
  assert.ok(cannon.impact?.x>=60);
  assert.equal(cannon.shot,null);
  assert.equal(game.hearts,3);
});

function sharkEncounter(t,distance) {
  const {level}=environmentLevel('island');
  const shark=level.patrols.find(p=>p.kind==='shark');
  const game=new Game(undefined,{...level,patrols:[shark],spawn:{x:shark.x-distance,y:23.7}});
  t.after(()=>game.dispose());
  return game;
}

test('a shark winds up, lunges at swimmers and deals one heart per bite',t=>{
  for(const distance of [1,2.3]) {
    const game=sharkEncounter(t,distance),shark=game.monster;
    for(let i=0;i<15;i++) game.step(0);
    assert.ok(shark.attackTime>0 && shark.attackTime<shark.rules.windup);
    assert.equal(game.hearts,3);
    const start=shark.x;
    for(let i=0;i<30 && !game.lastDamage;i++) game.step(0);
    assert.equal(game.lastDamage,'bite');
    assert.ok(game.player.linvel().x<0);
    if(distance>2) assert.ok(start-shark.x>1);
    else assert.ok(start-shark.x<.2);
    for(let i=0;i<20;i++) game.step(0);
    assert.equal(game.hearts,2);
  }
});

test('the swimmer can evade a committed bite by swimming past the shark',t=>{
  const game=sharkEncounter(t,1.3);
  game.step(0);
  const shark=game.monster;
  assert.equal(shark.attackTime,0);
  for(let i=0;i<45;i++) game.step(1);
  assert.ok(game.player.translation().x>shark.x);
  assert.equal(game.hearts,3);
});

test('a pickaxe interrupts a shark, which can be defeated and fades away',t=>{
  const game=sharkEncounter(t,1.3),shark=game.monster;
  for(let i=0;i<6;i++) game.step(0);
  assert.ok(shark.attackTime>0);
  const right={x:1,y:0};
  assert.ok(game.strikeMonster(right,'pickaxe',true));
  assert.equal(shark.hearts,1);
  assert.equal(shark.attackTime,null);
  for(let i=0;i<20;i++) game.step(0);
  assert.ok(game.strikeMonster(right,'pickaxe',true));
  assert.equal(shark.hearts,0);
  assert.ok(shark.visible);
  for(let i=0;i<100;i++) game.step(0);
  assert.equal(shark.visible,false);
  assert.equal(game.hearts,3);
});

test('the miner can land between the claws, ride a turning crab and jump off',t=>{
  const game=encounter(t,'crab',1.5);
  const crab=game.monster;
  game.step(0);
  game.jump();
  for(let i=0;i<10;i++) game.step(1);
  for(let i=0;i<90 && !game.grounded;i++) game.step(0);
  const p=game.player.translation(),offset=p.x-crab.x;
  assert.ok(game.grounded && Math.abs(offset)<.25);
  assert.ok(Math.abs(p.y-game.footOffset-crab.y-.85)<.01);
  assert.ok(Math.abs(game.footGround(p.x,p.y-game.footOffset).y-crab.y-.85)<.01);
  for(let i=0;i<150;i++) {
    game.step(0);
    assert.ok(game.grounded);
    assert.ok(Math.abs(game.player.translation().x-crab.x-offset)<.01);
  }
  assert.equal(game.hearts,3);
  assert.equal(crab.attackTime,null);
  game.jump();
  game.step(1);
  assert.ok(game.jumped && !game.grounded);
});

test('landing beside the shell still leaves the miner in pinching range',t=>{
  const game=encounter(t,'crab',0);
  game.player.setTranslation({x:game.monster.x-1.1,y:game.monster.y+2.6},true);
  for(let i=0;i<100 && !game.lastDamage;i++) game.step(0);
  assert.equal(game.lastDamage,'pinch');
});

test('the first crab can be bypassed underwater without taking damage',t=>{
  const game=new Game(undefined,environmentLevel('island').level);
  t.after(()=>game.dispose());
  for(let i=0;i<300 && game.player.translation().x<33;i++) {
    const swim=game.player.translation().x>29.3;
    game.step(1,{swim,stroke:swim});
  }
  assert.ok(game.player.translation().x>=33);
  assert.equal(game.hearts,3);
});
