import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {storyChapter,atStoryPortal} from '../src/story.ts';
import {jaws,jawGap} from '../src/river-trial.ts';

await R.init();
const jungle=debugMaps().filter(m=>m.world==='Jungle');

test('each jungle chapter has a different terrain layout',()=>{
  const layouts=new Set();
  for(const {id,name} of jungle){
    const tiles=storyChapter(id).level.layout.solid;
    const signature=Buffer.from(tiles).toString('base64');
    assert.ok(!layouts.has(signature),name);
    layouts.add(signature);
  }
  assert.equal(layouts.size,22);
});

test('no jungle portal checks which platforms, lifts or wheels were touched',()=>{
  for(const {id,name,gear} of jungle){
    const chapter=storyChapter(id,gear);
    const g=new Game(undefined,chapter.level);
    try {
      assert.equal(!!g.keyDoor,!!g.key,name);
      assert.equal(g.trailLocked,!!g.keyDoor,name);
      if(g.keyDoor) g.keyDoor.restoreOpen();
      assert.equal(g.trailLocked,false,name);
    } finally { g.dispose(); }
  }
});

// Start from spawn with campaign gear. All jumps, vine releases, attacks,
// ladder climbs and landings run through the fixed-step simulation.
for(const map of jungle.filter(m=>m.id>=140 && m.id<=155)){
  for(const gear of [map.gear,[]]) {
    const route=gear.length?'campaign gear':'local pickups only';
    test(map.name+' to the unlocked portal with '+route,t=>play(t,map,gear));
  }
}

function play(t,map,gear){
  const chapter=storyChapter(map.id,gear);
  const g=new Game(undefined,chapter.level),r=g.river;
  t.after(()=>g.dispose());
  let p=g.player.translation(),frames=0;
  const cleared=()=>atStoryPortal(chapter,p) && !g.trailLocked;
  const location=()=>JSON.stringify({p,frames,stage:r.stage,open:r.open,key:g.hasKey});
  function step(axis,vertical=0,tool=''){
    if(cleared())return;
    if(tool==='attack' && frames%15===0)g.strikeMonster({x:1,y:0},'pickaxe',false);
    if(tool==='cut' && !g.digCooldown){
      const tile=g.digTarget(axis,0,'pickaxe',true);
      if(tile)g.dig(tile.x,tile.y,'pickaxe',{x:axis,y:0},true);
    }
    if(tool==='swing' && g.jungle.held && p.x>g.jungle.held.x+1.6)g.jump();
    g.step(axis,{vertical,swim:vertical>0});
    frames++;
    p=g.player.translation();
    if(g.dead || g.respawns)assert.fail(location());
  }
  function until(done,axis,vertical=0,tool=''){
    const end=frames+1300;
    while(!done() && !cleared()){
      if(frames>=end)assert.fail(location());
      step(axis,vertical,tool);
    }
  }
  function walk(x,v=0,tool=''){
    const a=p.x<x?1:-1;
    until(()=>a*(x-p.x)<.04,a,v,tool);
  }
  function wait(k){for(let i=0;i<k;i++)step(0);}
  function jump(x,v=0,tool=''){g.jump();walk(x,v,tool);}
  function climb(y){until(()=>p.y>=y+.76,0,1);}
  switch(map.id){
    case 140:
      walk(79.9,1,'cut');jump(88);
      break;
    case 141:
      walk(15);jump(20);
      for(let i=0;i<4;i++){wait(40);jump(25+i*11);wait(48);jump(31+i*11);}
      break;
    case 142:
      walk(22,0,'cut');wait(45);
      until(()=>p.x>68,0,-1);
      assert.equal(g.hearts,3);
      break;
    case 143:
      walk(30);wait(100);walk(33);climb(26.6);wait(20);
      assert.ok(g.hasKey);
      break;
    case 144:
      for(const [i,x] of jaws.entries()){
        walk(x-3);wait(15);
        until(()=>jawGap(g.simulationTime,i)===0,0);
        until(()=>jawGap(g.simulationTime,i)===5,0);
        walk(x+4);
      }
      walk(73);jump(84,1,'swing');
      break;
    case 145:
      walk(37,0,'cut');climb(29);jump(41);wait(60);walk(62);
      break;
    case 146:
      walk(21,0,'cut');wait(90);
      if(gear.length) jump(33,1,'swing');
      else {
        jump(27);until(()=>g.grounded,0);
        jump(35);until(()=>g.grounded,0);
        assert.ok(!g.jungle.held && !g.inWater,location());
      }
      until(()=>p.y>43.7,0);
      break;
    case 147:
      walk(39.5,1);until(()=>r.open,0);wait(35);
      assert.ok(g.monsters[0].hearts && g.hasKey);
      break;
    case 148:
      walk(14);
      for(const x of [20,28,36,44,53,60,68,77,86]){
        jump(x);until(()=>g.grounded,0);
      }
      assert.ok(r.pads.at(-1).timer>0);
      break;
    case 149:
      walk(23,0,'cut');wait(70);walk(33);walk(38,-1);walk(50);
      break;
    case 150:
      walk(47,1);wait(45);
      assert.ok(g.hasKey,location());
      break;
    case 151:
      walk(37.1,0,'cut');climb(36);walk(50.6,0,'cut');wait(60);
      walk(42,0,'cut');walk(51);climb(36);walk(54);jump(65,0,'attack');wait(60);walk(70);
      break;
    case 152:
      if(gear.length) {
        walk(28);wait(15);walk(21);wait(12);walk(27);wait(12);walk(33);wait(5);
        jump(46);
      } else {
        // A plunge off the starting bank can be recovered at the spring
        // without touching a single orchid.
        walk(17);jump(45.31);
        until(()=>p.y>25.7,0,1);
        assert.ok(r.pads.every(s=>!s.timer));
      }
      until(()=>g.player.linvel().y>20,0);
      break;
    case 153:
      walk(14);g.requestStance('roll');walk(23);jump(91);walk(93);wait(65);walk(72);jump(14);
      assert.ok(g.hasKey && g.landings===2,location());
      break;
    case 154:
      walk(15);wait(10);g.crates.grab(g.player);walk(30.8);wait(12);
      g.crates.drop(g.player,1);wait(60);walk(35);jump(42);wait(260);jump(53);
      break;
    case 155: {
      const boss=g.worldBoss;
      walk(40,1,'swing');
      assert.ok(boss.dive>0);
      for(let f=0;f<1200 && boss.hearts;f++){
        if(boss.attackTime>.19 && !boss.exposed && g.grounded)g.jump();
        if(boss.exposed && !g.grapple.deployed && f%12===0)g.useGrapple({x:Math.sign(boss.x-p.x),y:0});
        step(p.x<48?1:0);
      }
      assert.equal(boss.hearts,0);
      until(()=>g.hasKey,Math.sign(g.key.x-p.x));
      break;
    }
  }
  for(let i=0;i<700 && !cleared();i++){
    const dx=chapter.portal.x-p.x;
    step(Math.abs(dx)<.22?0:Math.sign(dx),1);
  }
  assert.ok(cleared(),location());
}

test('a missed ferry comes back and swimming to the dock is also valid',t=>{
  const game=new Game(undefined,storyChapter(142).level);
  t.after(()=>game.dispose());
  const trial=game.river,raft=trial.pads[0];
  game.cave.openGate(19,26,2);
  trial.update(game,raft);
  for(let i=0;i<350;i++)trial.update(game,undefined);
  assert.equal(raft.x,70);
  for(let i=0;i<500;i++)trial.update(game,undefined);
  assert.equal(raft.x,23);
  assert.ok(!game.trailLocked);
});

test('the flower returns to the water after its rider falls off',t=>{
  const game=new Game(undefined,storyChapter(146).level);
  t.after(()=>game.dispose());
  const trial=game.river,flower=trial.pads[0];
  for(let i=0;i<120;i++)trial.update(game,flower);
  assert.ok(flower.y>34);
  for(let i=0;i<60;i++)trial.update(game,undefined);
  assert.equal(flower.y,flower.base);
});

test('losing the monkey still releases the key, but the player must collect it',t=>{
  const game=new Game(undefined,storyChapter(147).level);
  t.after(()=>game.dispose());
  assert.ok(game.river.keySuspended);
  game.monsters[0].hearts=0;
  for(let i=0;i<40;i++)game.step(0);
  assert.ok(!game.river.keySuspended);
  assert.equal(game.key.y,26.85);
  assert.ok(game.trailLocked && game.needsKey);
});

test('a broken or submerged egg returns to its nest and the scale resets',t=>{
  const game=new Game(undefined,storyChapter(154).level);
  t.after(()=>game.dispose());
  const egg=()=>game.crates.active.values().next().value;
  egg().body.setTranslation({x:32.5,y:25.4},true);
  for(let i=0;i<60;i++)game.step(0);
  assert.ok(game.river.open);
  game.crates.smash(egg());
  game.step(0);
  assert.equal(egg().body.translation().x,16);
  assert.ok(!game.river.open && !game.trailLocked);
  egg().body.setTranslation({x:40,y:22},true);
  game.step(0);
  assert.equal(egg().body.translation().x,16);
});
