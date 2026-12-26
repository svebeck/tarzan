import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import {recoveryOpacity} from '../src/death-art.ts';
import { Game, DEATH_TICKS, MAX_HEARTS } from '../src/game.ts';
import { HEIGHT, WIDTH, Material } from '../src/cave.ts';

await RAPIER.init();

test('the blink tracks the full combat grace period, including after the initial flinch',t=>{
  const game=new Game(undefined,arena());
  t.after(()=>game.dispose());
  assert.equal(recoveryOpacity(game.combatGrace),1);
  game.knockBack('bite',1);
  assert.equal(game.combatGrace,1);
  ticks(game,11);
  assert.ok(recoveryOpacity(game.combatGrace)<.4);
  ticks(game,11);
  assert.equal(game.hurtTicks,0);
  assert.equal(recoveryOpacity(game.combatGrace),1);
  ticks(game,33);
  assert.ok(recoveryOpacity(game.combatGrace)<.4);
  ticks(game,11);
  assert.equal(game.combatGrace,0);
  assert.equal(recoveryOpacity(game.combatGrace),1);
});

function arena(spider) {
  const solid=new Uint8Array(WIDTH*HEIGHT);
  const water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  solid.fill(Material.Bedrock,0,WIDTH*4);
  return {layout:{solid,water,lava},spawn:{x:10,y:4.81},pickups:[],crates:[],startingGear:['pickaxe'],spider};
}

function ticks(game,count,axis=0,input={}) {
  for(let i=0;i<count;i++) game.step(axis,input);
}

function moveTo(game,x,y,vy=0) {
  game.player.setTranslation({x,y},true);
  game.player.setLinvel({x:0,y:vy},true);
}

const patrol={x:14,y:4,left:13,right:16};

test('a gnome rises from snow and waits 1.5 seconds before throwing at the miner',()=>{
  const level=arena();
  level.layout.solid.fill(Material.Snow,3*WIDTH,4*WIDTH);
  const game=new Game(undefined,{...level,patrols:[{kind:'gnome',...patrol}]});
  try {
    assert.ok(game.monster.concealed);
    game.step(0);
    assert.equal(game.monster.attackTime,0);
    ticks(game,89);
    assert.equal(game.monster.concealed,false);
    assert.equal(game.snowballs.length,0);
    game.step(0);
    assert.equal(game.snowballs.length,1);
    ticks(game,40);
    assert.equal(game.lastDamage,'snowball');
    assert.equal(game.hearts,2);
    assert.equal(game.hurtDirection,-1);
    ticks(game,14);
    assert.ok(game.monster.concealed);
  }finally{game.dispose();}
});

test('an ice bat pauses with its shard, drops it once and resumes flight',()=>{
  const game=new Game(undefined,{...arena(),patrols:[{kind:'bat',x:10,y:10,left:9,right:13,icicle:true}]});
  try {
    const ice=game.icicles[0];
    ticks(game,3);
    assert.equal(ice.state,'warning');
    assert.equal(ice.x,game.monster.x);
    ticks(game,30);
    assert.equal(ice.state,'falling');
    ticks(game,40);
    assert.equal(game.lastDamage,'icicle');
    assert.equal(ice.state,'shattered');
    assert.notEqual(game.monster.x,ice.x);
  }finally{game.dispose();}
});

test('a ram braces before charging and cannot reverse when jumped over',()=>{
  for(const dodge of [false,true]){
    const game=new Game(undefined,{...arena(),patrols:[{kind:'ram',x:15,y:4,left:7,right:18}]});
    try {
      game.step(0);
      const ram=game.monster,x=ram.x;
      ticks(game,49);
      assert.equal(ram.x,x);
      assert.equal(ram.facing,-1);
      if(dodge)game.jump();
      ticks(game,48,dodge ? 1 : 0);
      assert.ok(ram.x<10);
      assert.equal(ram.facing,-1);
      assert.equal(game.hearts,dodge ? 3 : 2);
      if(!dodge)assert.equal(game.lastDamage,'ram');
    }finally{game.dispose();}
  }
});

test('a swing steps toward the aim on the ground, without air boosts or vertical drift',()=>{
  const game=new Game(undefined,{...arena(),startingGear:['pickaxe','shovel']});
  function swing(tool,x) {
    const start=game.player.translation().x;
    for(let t=-6;t<7;t++) game.step(0,{swing:{tool,x,contactTick:t,blocked:false}});
    return game.player.translation().x-start;
  }
  try {
    ticks(game,5);
    const pick=swing('pickaxe',1),shovel=-swing('shovel',-1);
    assert.ok(pick>shovel && shovel>.1 && pick<.3);
    assert.equal(swing('pickaxe',0),0);
    game.jump();
    game.step(0);
    assert.equal(swing('pickaxe',1),0);
  } finally { game.dispose(); }
});

function guardEncounter(kind) {
  const area={...patrol,left:8,right:18,dropSpots:[]};
  const game=new Game(undefined,{...arena(),patrols:[{kind,...area}]});
  game.step(0);
  moveTo(game,game.monster.x-1.10,4.81);
  assert.ok(game.strikeMonster({x:1,y:0},'pickaxe',true));
  ticks(game,27);
  assert.ok(game.monster.guarding);
  return game;
}

test('a frontal block absorbs half a heart and commits to one advancing counter',()=>{
  for(const kind of ['swordsman','troll']) {
    const game=guardEncounter(kind),enemy=game.monster;
    try {
      const {x,hearts}=enemy;
      const direction={x:1,y:0};
      game.onMonsterHit=()=>assert.fail('blocks should only play the metallic cue');
      assert.ok(game.strikeMonster(direction,'pickaxe',true));
      assert.equal(enemy.hearts,hearts-.5);
      assert.ok(enemy.countering && enemy.blockFlash>0 && !enemy.guarding);
      assert.equal(game.strikeMonster(direction,'pickaxe',true),null);
      ticks(game,7);
      assert.equal(game.hearts,3,'there is time to jump');
      ticks(game,18);
      assert.ok(enemy.x<x-.4);
      assert.equal(game.hearts,2);
      assert.equal(game.lastDamage,kind==='troll' ? 'club' : 'skeleton');
      ticks(game,25);
      assert.equal(game.hearts,2);
    } finally { game.dispose(); }
  }
});

test('the miner can jump a counter, wait out the guard or flank it',()=>{
  for(const tactic of ['jump','wait','flank']) {
    const game=guardEncounter('swordsman'),enemy=game.monster;
    try {
      if(tactic==='wait') ticks(game,23);
      const flank=tactic==='flank';
      if(flank) moveTo(game,enemy.x+1,4.81);
      game.owned.add('shovel');
      assert.ok(game.strikeMonster({x:flank ? -1 : 1,y:0},'shovel',true));
      if(tactic==='jump') {
        game.jump();
        ticks(game,26);
        assert.equal(enemy.hearts,.5);
        assert.equal(game.hearts,3);
      } else {
        assert.equal(enemy.hearts,0);
        assert.equal(enemy.countering,false);
      }
    } finally { game.dispose(); }
  }
});

test('giant spider webs reach the far edge of hook range but respect solid cover',t=>{
  t.mock.method(Math,'random',()=>.9);
  for(const range of [15,22]){
    const level=arena(),x=level.spawn.x+range+1;
    level.startingGear=['grapple'];
    level.webSpider={x,y:4,left:x,right:x,arenaLeft:9,dropSpots:[]};
    for(let row=4;row<8;row++)level.layout.solid[18+row*WIDTH]=Material.Bedrock;
    const game=new Game(undefined,level);
    t.after(()=>game.dispose());
    if(range===22){
      game.grapple.range=range;
      game.monster.setExpeditionHealth(12);
    }
    ticks(game,130);
    assert.equal(game.webs.aim,null);
    assert.equal(game.hearts,3);
    game.cave.openGate(18,4,4);
    game.useGrapple({x:1,y:0});
    ticks(game,150);
    assert.ok(game.monster.hearts<game.monster.rules.hearts);
    assert.equal(game.hearts,2);
    assert.equal(game.lastDamage,'web');
  }
});

test('the Queen finishes a cast through melee pressure without adding a counter',t=>{
  const game=new Game(undefined,{...arena(),webSpider:{...patrol,left:8,right:18,dropSpots:[]}});
  t.after(()=>game.dispose());
  game.step(0);
  moveTo(game,game.monster.x-1.10,4.81);
  let shots=0;
  for(let i=0;i<55;i++){
    if(i===0 || i===23)assert.ok(game.strikeMonster({x:1,y:0},'pickaxe',true));
    game.step(0);
    if(game.webs.fired)shots++;
    assert.ok(!game.monster.countering && !game.monster.guarding);
  }
  assert.equal(shots,1);
  assert.equal(game.monster.hearts,4);
});

test('a flying hook hurts only the nearest enemy once and returns without pulling the player',()=>{
  const game=new Game(undefined,{...arena(),startingGear:['grapple'],patrols:[
    {kind:'spider',x:17,y:4,left:16,right:19},{kind:'spider',...patrol},
  ]});
  try {
    const [far,near]=game.monsters;
    const hits=[];
    game.onMonsterHit=(monster,weapon)=>hits.push([monster,weapon]);
    game.step(0);
    game.useGrapple({x:1,y:0});
    game.step(0);
    assert.equal(near.hearts,2);
    for(let i=0;i<20 && !game.grappleImpact;i++) game.step(0);
    assert.equal(game.grappleImpact?.kind,'enemy');
    assert.ok(near.hitFlash>0 && near.stagger>0);
    const x=near.x;
    assert.ok(game.grapple.deployed && !game.grapple.attached);
    ticks(game,12);
    assert.ok(near.x>x);
    assert.equal(game.grapple.deployed,false);
    assert.equal(near.hearts,1.5);
    assert.equal(far.hearts,2);
    assert.deepEqual(hits,[[near,'grapple']]);
    assert.ok(Math.abs(game.player.translation().x-10)<.01);
  } finally { game.dispose(); }
});

test('a hook attaches to a wall before it can hit an enemy behind it',()=>{
  const level=arena(patrol);
  level.startingGear=['grapple'];
  for(let y=4;y<8;y++) level.layout.solid[12+y*WIDTH]=Material.Stone;
  const game=new Game(undefined,level);
  try {
    game.step(0);
    game.useGrapple({x:1,y:0});
    for(let i=0;i<20 && !game.grappleImpact;i++) game.step(0);
    assert.equal(game.grappleImpact?.kind,'attach');
    assert.ok(game.grapple.attached);
    assert.equal(game.monster.hearts,2);
  } finally { game.dispose(); }
});

test('Hands can gather snowballs and thrown snow hits a monster only on a clear flight path', () => {
  for(const blocked of [false,true]) {
    const level=arena({...patrol,carriedPickup:{kind:'drill',x:14,y:4.82}});
    level.layout.solid.fill(Material.Snow,3*WIDTH,4*WIDTH);
    if(blocked) for(let y=4;y<8;y++) level.layout.solid[12+y*WIDTH]=Material.Bedrock;
    const game=new Game(undefined,level);
    try {
      game.step(0);
      assert.equal(game.groundMaterial,Material.Snow);
      assert.equal(game.scoopSnowball(),true);
      assert.equal(game.scoopSnowball(),false);
      assert.equal(game.throwSnowball({x:1,y:0}),true);
      assert.equal(game.holdingSnowball,false);
      assert.equal(game.throwSnowball({x:1,y:0}),false);
      for(let i=0;i<45 && game.snowballs.length;i++) game.step(0);
      assert.equal(game.snowballs.length,0);
      assert.equal(game.monster.hearts,blocked ? 2 : 1);
      assert.equal(game.snowballImpacts[0]?.monster,blocked ? undefined : game.monster);
      assert.equal(game.cave.mined,0);
      if(!blocked) {
        assert.ok(game.monster.stagger>0);
        assert.ok(game.scoopSnowball() && game.throwSnowball({x:1,y:0}));
        for(let i=0;i<45 && game.snowballs.length;i++) game.step(0);
        assert.equal(game.monster.hearts,0);
        assert.equal(game.pickups.filter(pickup=>pickup.kind==='drill').length,1);
      }
    } finally { game.dispose(); }
  }
});

test('the spider turns inside its patrol area and a normal jump clears it', () => {
  const game=new Game(undefined,arena(patrol));
  try {
    const spider=game.monster;
    for(let i=0;i<100;i++) {
      const {x}=game.player.translation();
      if(game.grounded && x>=11.4 && x<12) game.jump();
      game.step(1);
      assert.ok(spider.x>=patrol.left && spider.x<=patrol.right);
    }
    assert.ok(game.player.translation().x>patrol.right);
    assert.equal(game.hearts,MAX_HEARTS);
    assert.equal(spider.facing,1);
    assert.equal(spider.hearts,2);
  } finally { game.dispose(); }
});

test('a swing can hit the nearest spider legs while the body is out of reach, with terrain blocking strikes', () => {
  const level=arena(patrol);
  const game=new Game(undefined,level);
  const right={x:1,y:0};
  try {
    game.step(0);
    const {x}=game.monster;
    moveTo(game,x-2.1,4.81);
    assert.equal(game.monsterTarget(right,'pickaxe'),null);
    moveTo(game,x-1.85,4.81);
    assert.equal(game.monsterTarget({x:-1,y:0},'pickaxe'),null);
    const keyboard=game.monsterTarget(right,'pickaxe',true);
    const mouse=game.monsterTarget(right,'pickaxe');
    assert.ok(keyboard?.x<x-.5 && mouse?.x<x-.5);
    assert.deepEqual(game.strikeMonster(right,'pickaxe'),mouse);
    assert.equal(game.monster.hearts,1);
  } finally { game.dispose(); }

  for(let y=4;y<8;y++) level.layout.solid[13+y*WIDTH]=Material.Bedrock;
  const blocked=new Game(undefined,level);
  try {
    blocked.step(0);
    moveTo(blocked,blocked.monster.x-1.85,4.81);
    assert.equal(blocked.strikeMonster(right,'pickaxe',true),null);
    assert.equal(blocked.monster.hearts,2);
  } finally { blocked.dispose(); }
});

test('a defeated spider drops, stays on the ground, and then fades away', () => {
  const game=new Game(undefined,arena(patrol));
  const spider=game.monster,right={x:1,y:0};
  try {
    game.step(0);
    const before=spider.x;
    moveTo(game,before-1.10,4.81);
    assert.equal(game.strikeMonster({x:-1,y:0},'pickaxe',true),null);
    assert.ok(game.strikeMonster(right,'pickaxe',true));
    assert.equal(spider.hearts,1);
    assert.equal(game.strikeMonster(right,'pickaxe',true),null);
    ticks(game,21);
    assert.ok(spider.x>before+.25);
    moveTo(game,spider.x-1.10,4.81);
    assert.ok(game.strikeMonster(right,'pickaxe',true));
    assert.equal(spider.ready,false);
    assert.equal(spider.hitFlash,1);
    ticks(game,10);
    assert.ok(spider.y>patrol.y);
    assert.equal(spider.defeat,0);
    ticks(game,10);
    assert.ok(Math.abs(spider.y-patrol.y)<.001);
    assert.equal(spider.visible,true);
    assert.ok(spider.defeat>0 && spider.fade===0);
    ticks(game,10);
    assert.ok(spider.fade>0 && spider.fade<1 && spider.visible);
    ticks(game,14);
    assert.equal(spider.visible,false);
    assert.equal(game.hearts,MAX_HEARTS);
  } finally { game.dispose(); }
});

test('shovel, pickaxe, and drill hits flash the spider and push it back by different amounts', () => {
  let previousDistance=0;
  const right={x:1,y:0};
  for(const tool of ['shovel','pickaxe','drill']) {
    const game=new Game(undefined,{...arena(patrol),startingGear:[tool]});
    const spider=game.monster;
    const hits=[];
    game.onMonsterHit=(target,weapon)=>hits.push([target,weapon]);
    try {
      game.step(0);
      assert.equal(game.strikeMonster(right,tool,true),null);
      const startX=spider.x;
      moveTo(game,startX-1.10,4.81);
      assert.equal(spider.hitFlash,0);
      if(tool==='drill') game.step(0,{drill:true,drillAim:right});
      else assert.ok(game.strikeMonster(right,tool,true));
      assert.equal(spider.hearts,1);
      assert.ok(spider.hitFlash>.8);
      ticks(game,10);
      assert.deepEqual(hits,[[spider,tool]]);
      const distance=spider.x-startX;
      assert.ok(distance>previousDistance);
      previousDistance=distance;
      assert.equal(spider.hitFlash,0);
      assert.equal(spider.ready,false);
    } finally { game.dispose(); }
  }
});

test('spider bites wind up, take one heart per attack, and kill by poison at zero', () => {
  const game=new Game(undefined,arena(patrol));
  try {
    for(let hit=1;hit<=3;hit++) {
      moveTo(game,game.monster.x-.5,4.81);
      game.step(0);
      assert.equal(game.monster.attackTime,0);
      assert.equal(game.monster.facing,-1);
      ticks(game,12);
      assert.equal(game.hearts,MAX_HEARTS-hit+1);
      ticks(game,3);
      assert.equal(game.hearts,MAX_HEARTS-hit);
      assert.equal(game.lastDamage,'poison');
      assert.equal(game.hurtDirection,-1);
      if(hit===3) break;
      assert.ok(game.player.linvel().x<0);
      moveTo(game,game.monster.x-.5,4.81);
      game.step(0);
      assert.equal(game.hearts,MAX_HEARTS-hit);
      moveTo(game,10,4.81);
      ticks(game,66);
    }
    assert.equal(game.deathCause,'poison');
    const contact=game.player.translation();
    assert.ok(game.player.isEnabled());
    ticks(game,22);
    const fallen=game.player.translation();
    assert.ok(fallen.y<contact.y-.35 && fallen.y>4.25);
    assert.ok(fallen.x<contact.x-.3);
    ticks(game,DEATH_TICKS-22);
    assert.equal(game.respawnReason,'poison');
    assert.equal(game.hearts,MAX_HEARTS);
  } finally { game.dispose(); }
});

test('the spider commits to its bite direction and the miner can jump clear or interrupt it', () => {
  for(const escape of ['jump','strike']) {
    const game=new Game(undefined,arena({...patrol,left:8}));
    try {
      game.step(0);
      moveTo(game,game.monster.x+.55,4.81);
      ticks(game,7);
      assert.ok(game.monster.attackTime>0);
      assert.equal(game.monster.facing,1);
      if(escape==='jump') {
        game.jump();
        ticks(game,14,1);
      } else {
        assert.ok(game.strikeMonster({x:-1,y:0},'pickaxe',true));
        assert.equal(game.monster.attackTime,null);
        ticks(game,14,1);
      }
      assert.equal(game.hearts,MAX_HEARTS);
    } finally { game.dispose(); }
  }
});

function poolArena() {
  const level=arena();
  const {solid,water,lava}=level.layout;
  for(let y=4;y<9;y++) for(const x of [6,12,19,25]) solid[x+y*WIDTH]=Material.Bedrock;
  for(let y=4;y<7;y++) lava.fill(1,7+y*WIDTH,12+y*WIDTH);
  for(let y=4;y<8;y++) water.fill(1,20+y*WIDTH,25+y*WIDTH);
  return level;
}

test('a fatal burn after leaving lava lets the body land before fading and respawning',()=>{
  const game=new Game(undefined,poolArena());
  try {
    ticks(game,15);
    moveTo(game,30,4.81);
    ticks(game,119);
    assert.equal(game.hearts,1);
    moveTo(game,30,12);
    game.step(0);
    assert.equal(game.deathCause,'lava');
    assert.ok(!game.inLava);
    ticks(game,DEATH_TICKS);
    assert.ok(game.dead && game.player.translation().y>5);
    for(let i=0;i<60 && game.dead;i++) game.step(0);
    assert.equal(game.respawns,1);
  } finally { game.dispose(); }
});

test('fire follows the miner onto dry ground and water or fast falling puts it out', () => {
  for(const escape of ['water','fall']) {
    const game=new Game(undefined,poolArena());
    try {
      ticks(game,15);
      assert.ok(game.onFire);
      assert.equal(game.hearts,2);
      moveTo(game,30,4.81);
      ticks(game,59);
      assert.ok(game.onFire && !game.inLava);
      assert.equal(game.hearts,2);
      game.step(0);
      assert.equal(game.hearts,1);
      if(escape==='water') {
        moveTo(game,22,6);
        game.step(0);
      } else {
        moveTo(game,30,28);
        game.step(0);
        game.player.setLinvel({x:0,y:-19},true);
        ticks(game,12);
      }
      assert.equal(game.onFire,false,escape);
      assert.equal(game.hearts,1);
    } finally { game.dispose(); }
  }
});

test('cleansing removes fire and poison immediately without changing the current hearts', () => {
  const game=new Game(undefined,{...poolArena(),spider:{x:33,y:4,left:30,right:35}});
  try {
    ticks(game,15);
    moveTo(game,game.monster.x-.5,4.81);
    ticks(game,16);
    assert.ok(game.onFire && !game.inLava);
    assert.equal(game.lastDamage,'poison');
    assert.ok(game.hurtTicks>0);
    assert.equal(game.hearts,1);

    game.cleanseStatusEffects();
    assert.equal(game.onFire,false);
    assert.equal(game.lastDamage,null);
    assert.equal(game.hurtTicks,0);
    moveTo(game,27,4.81);
    ticks(game,65);
    assert.equal(game.hearts,1);
    assert.equal(game.respawns,0);
  } finally { game.dispose(); }
});

test('hard landings scale from one heart to lethal and deep water cushions a fall', () => {
  for(const [x,height,hearts] of [[30,4,3],[30,8,2],[30,14,1],[30,25,0],[22,25,3]]) {
    const game=new Game(undefined,poolArena());
    try {
      moveTo(game,x,4.81+height);
      for(let i=0;i<105 && !game.dead;i++) game.step(0);
      assert.equal(game.hearts,hearts);
      assert.equal(game.deathCause,hearts===0 ? 'fall' : null);
    } finally { game.dispose(); }
  }
});
