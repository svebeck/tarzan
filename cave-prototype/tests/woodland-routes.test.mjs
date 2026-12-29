import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {storyChapter,atStoryPortal} from '../src/story.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {Game} from '../src/game.ts';

await RAPIER.init();

function run(t,id,carry){
  const gear=carry ? debugMaps().find(m=>m.id===id).gear : [];
  const chapter=storyChapter(id,gear);
  const g=new Game(undefined,chapter.level);
  t.after(()=>g.dispose());
  const p=()=>g.player.translation();
  function until(label,done,axis=0,input={},fight=false){
    for(let i=0;i<500 && !done() && !g.dead && !g.respawns;i++){
      if(fight && !g.digCooldown)g.strikeMonster({x:axis,y:0},'pickaxe',true);
      g.step(axis,input);
    }
    const {x,y}=p();
    assert.ok(done() && !g.dead && !g.respawns,label+' at '+x+','+y);
  }
  const walk=(x,dir=1)=>until('walk '+x,()=>dir*(p().x-x)>=0,dir,{},true);
  const up=y=>until('up '+y,()=>p().y>y+.87,0,{vertical:1});
  const jump=x=>{until('settle',()=>g.grounded);g.jump();until('jump '+x,()=>p().x>=x,1);};
  function finish(){
    until('portal',()=>atStoryPortal(chapter,p()),1,{},true);
    assert.ok(!g.trailLocked);
  }
  return {g,p,until,walk,up,jump,finish};
}

for(const carry of [false,true]){
  const mode=carry?'campaign gear':'local gear';
  test('Wolfroot Den from spawn with '+mode,t=>{
    const {g,p,until,walk,jump,finish}=run(t,31,carry);
    walk(44.2);
    assert.ok(g.owned.has('grapple') && !g.hasKey);
    g.useGrapple({x:0,y:1});
    until('key',()=>g.hasKey,0,{grappleReel:1});
    assert.ok(g.grapple.attached);
    g.useGrapple({x:0,y:1});
    walk(68.25);
    jump(72.5);until('first stump',()=>g.grounded);
    assert.ok(p().y>22);
    walk(75.25);
    jump(79.5);until('second stump',()=>g.grounded);
    assert.ok(p().y>21);
    walk(82.4);
    jump(86.7);
    finish();
    assert.ok(g.keyDoor.unlocked);
  });

  test('Bandit Lookout from spawn with '+mode,t=>{
    const {g,p,until,walk,up,jump,finish}=run(t,32,carry);
    walk(21);
    up(33);
    walk(41);
    assert.ok(g.owned.has('drill'));
    until('breach',()=>p().x>46,1,{drill:true,drillAim:{x:1,y:0}});
    walk(48);
    up(36);
    walk(56.5);
    if(carry){
      walk(58.5);
      until('fall to yard',()=>p().y<31);
      walk(48.5,-1);
      up(36);
      walk(56.5);
    }
    jump(60.4);
    walk(65);
    up(42);
    walk(55.45,-1);
    up(48);
    walk(61.5);
    const gate=g.machinery.devices[0];
    const gateCells=()=>Array.from({length:8},(_,i)=>g.cave.solid[88+i%2+(26+Math.floor(i/2))*g.cave.width]);
    assert.ok(gateCells().every(Boolean));
    assert.ok(!gate.used && g.machinery.use(g));
    until('gate',()=>gate.latched && !g.machinery.busy);
    assert.ok(gateCells().every(cell=>cell===0));
    until('escape',()=>!!g.zipline,1,{vertical:1});
    until('landing',()=>!g.zipline && g.grounded,1);
    finish();
  });
}

test('a missed jump in Wolfroot Den has a ladder back to each landing',t=>{
  const {g,p,walk,until}=run(t,31,true);
  walk(44);
  for(const [gap,landing,height] of [[70,73,22],[77,80,21],[84,87,22]]){
    walk(gap);
    until('enter brook',()=>g.inWater);
    until('climb out',()=>p().y>height+.87,1,{vertical:1,swim:true});
    walk(landing);
  }
});

for(const id of [40,160])test(storyChapter(id,[]).name+' allows a missed cable jump and another try from below',t=>{
  const {g,p,until,walk,up}=run(t,id,true);
  const line=g.ziplines.find(l=>l.jumpOff);
  until('first ride',()=>p().x>=32,1,{vertical:1});
  if(id===40){walk(47);up(48);}
  const signal=()=>until('jump lantern',()=>g.zipline===line && g.litSignals.has(line),1,{vertical:1});
  signal();
  until('lower crossing',()=>p().x>line.right && g.grounded,1);
  assert.ok(Math.abs(p().y-(id===40?37.9:30.9))<.2);
  if(id===40){
    walk(50.85,-1);up(43);
    walk(47.55,-1);up(48);
  }else{
    walk(44.85,-1);up(44);walk(42,-1);
  }
  until('ride again',()=>g.zipline===line,1,{vertical:1});
  assert.ok(!g.litSignals.has(line));
  signal();
  g.jump();
  until('high route',()=>g.grounded,1);
  assert.ok(p().y>line.end-2.45);
});


for(const carry of [false,true])test('Timber Lift reaches the high branch with '+(carry?'campaign':'local')+' gear',t=>{
  const {g,p,until,walk,up,finish}=run(t,164,carry);
  assert.ok(!g.owned.has('jet'));
  walk(18.6);
  assert.ok(g.crates.grab(g.crates.target(g.player,{x:1,y:0},'hands')));
  walk(34.85);
  until('stop',()=>Math.abs(g.player.linvel().x)<.1);
  assert.ok(g.crates.drop(g.player,1));
  until('basket',()=>g.grove.open);
  walk(42);
  until('lift',()=>p().y>44.8);
  walk(66);assert.ok(g.owned.has('pickaxe'));walk(76);
  assert.ok(g.owned.has('jet'));
  const health=g.hearts;
  if(carry){
    walk(80);until('catch walk',()=>g.grounded && p().y<41);
    assert.equal(g.hearts,health);
    walk(77.8,-1);up(44);walk(75,-1);walk(76);
  }
  until('cross the ravine',()=>p().x>86.6,1,{jet:true});
  until('high branch',()=>g.grounded);
  assert.ok(p().y>55);
  assert.equal(g.hearts,health);
  finish();
});

test('forest jays make a low pass and a high return without steering toward the miner',()=>{
  for(const map of debugMaps().filter(m=>m.world==='Forest')){
    const level=storyChapter(map.id,[]).level;
    if(!level.patrols?.some(m=>m.kind==='jay'))continue;
    const g=new Game(undefined,level);
    try {
      const jay=g.monsters.find(m=>m.kind==='jay');
      assert.ok(jay.contactOnly && !jay.canAttack);
      let low=Infinity,high=-Infinity;
      for(let i=0;i<248;i++){
        jay.step(g.physics,1/60,g.cave,{x:i%2?jay.area.left:jay.area.right,y:jay.area.y});
        low=Math.min(low,jay.y);high=Math.max(high,jay.y);
        assert.ok(jay.x>=jay.area.left && jay.x<=jay.area.right);
        assert.equal(g.cave.solid[Math.floor(jay.x)+g.cave.width*Math.floor(jay.y)],0,map.name);
      }
      assert.ok(high-low>3.7);
      assert.ok(Math.abs(jay.x-jay.area.x)<.1 && Math.abs(jay.y-jay.area.y)<.1,map.name);
    } finally { g.dispose(); }
  }
});

test('waiting in the low pass on the Hollow Oak launch deck costs health',t=>{
  const {g,p,until,walk}=run(t,30,true);
  walk(19);
  const health=g.hearts;
  until('launch deck',()=>p().x>21.2,1);
  until('swoop',()=>g.hearts<health);
});

for(const carry of [false,true])test('Ropewalk Ridge accepts '+(carry?'a jump over the last stretch':'a crossing with one short pause'),t=>{
  const {g,p,until,walk,jump,finish}=run(t,169,carry);
  assert.ok(p().y>39);
  walk(49);
  assert.ok(g.grounded && p().y>37 && g.grove.balance>.4);
  for(let i=0;i<24;i++)g.step(0);
  assert.equal(g.grove.balance,0);
  if(carry){
    walk(63);
    jump(69.5);
    until('land on the far deck',()=>g.grounded,1);
    assert.ok(p().y>39 && p().x>69 && g.grove.balance===0);
  }else{
    walk(71);
    assert.ok(p().y>39);
  }
  finish();
});

test('Ropewalk Ridge allows a slip, a catch and another jump to the exit',t=>{
  const {g,p,until,walk,jump,finish}=run(t,169,true);
  assert.ok(p().y>39);
  until('lose balance',()=>g.grove.slipping,1);
  assert.ok(p().x>50);
  until('catch rope',()=>!g.grove.slipping && g.grounded,0,{vertical:1});
  assert.equal(g.grove.balance,0);
  walk(63);jump(70);
  finish();
});

test('Ropewalk Ridge lets a fall lead to the exit via the recovery ladder',t=>{
  const {g,p,until,walk,up,finish}=run(t,169,true);
  assert.ok(p().y>39);
  until('lose balance',()=>g.grove.slipping,1);
  until('lower path',()=>g.grounded && p().y<30,1);
  walk(81.25);up(39);
  finish();
});

for(const route of ['valley','zipline','cable jump','jetpack'])test('Grizzly Clearing saves the '+route+' approach before Bristleback wakes',t=>{
  const {g,p,until}=run(t,171,true);
  if(route!=='valley'){
    until('ride to the last lantern',()=>g.zipline && p().x>=g.zipline.signalX,1,{vertical:1});
    if(route==='cable jump')g.jump();
    if(route==='jetpack')until('leave the cable',()=>!g.zipline,1);
  }
  until('reach camp before combat',()=>!!g.camp || !!g.activeBoss,1,{vertical:route==='zipline'?1:0,jet:route==='jetpack'});
  if(route==='zipline')assert.ok(g.grounded);
  if(route==='jetpack' || route==='cable jump')assert.ok(p().y>g.fires[0].y+3);
  assert.equal(g.campSave?.id,'clearing',JSON.stringify(p()));
  assert.equal(g.activeBoss,null);
  assert.equal(g.hearts,g.maxHearts);
  until('start fight',()=>!!g.activeBoss,1);
  assert.equal(g.activeBoss.boss,'bear');
  for(let i=0;i<2400 && !g.respawns;i++)g.step(p().x<g.worldBoss.x?1:-1);
  assert.equal(g.respawns,1);
  assert.ok(Math.abs(p().x-g.camp.x)<.1 && Math.abs(p().y-g.camp.y-.8)<.1);
  assert.equal(g.activeBoss,null);
});
