import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {STRIKE_TICK,SWING_TICKS} from '../src/tool-swing.ts';
import {snows,routes} from '../src/expedition.ts';
import {atStoryPortal,completeStoryMap,newStorySave,readStorySave,storyChapter,storyPortalReady,SUMMIT_CHAPTER} from '../src/story.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {drains,hangingDrift,meltGate,meltBasin} from '../src/alpine-pass.ts';
import {fluidPatches} from '../src/fluid-surface.ts';
import {liquidGeometry} from '../src/art.ts';
import {WIDTH,Material} from '../src/generator.ts';

await RAPIER.init();
const maps=debugMaps().filter(m=>m.world==='Mountains');

test('both Meltwater Shelf drains show falling water along the ladder until the reservoirs empty',()=>{
  for(const x of drains) {
    const g=new Game(undefined,storyChapter(121,['pickaxe']).level);
    try {
      const c=g.cave;
      const render=()=>fluidPatches(c.water,c.solid,c.width,c.height,0);
      assert.ok(!render().some(p=>p.fall));
      c.openGate(x,33,1);
      let tick=0,previous=Infinity;
      for(const until of [36,90,120,420]){
        while(tick<until){g.step(0);tick++;}
        const falls=render().filter(p=>p.fall);
        if(tick===420){
          assert.equal(falls.length,0);
          continue;
        }
        assert.ok(falls.every(p=>!p.surface && !p.lip && p.face.every(v=>v.x>=x && v.x<=x+3)));
        for(let lane=x;lane<x+3;lane++) {
          const points=falls.flatMap(p=>p.face).filter(v=>v.x===lane+.5);
          assert.ok(Math.max(...points.map(v=>v.y))>=34 && Math.min(...points.map(v=>v.y))<28);
        }
        const density=Math.max(...falls.map(p=>p.fall));
        assert.ok(density<previous);
        previous=density;
        const water=liquidGeometry(falls,false,false,true),tint=liquidGeometry(falls,false,true,true);
        assert.ok(water.getAttribute('waterData').getX(0)<0);
        assert.equal(tint.getAttribute('position').count,0);
        water.dispose();tint.dispose();
      }
    } finally { g.dispose(); }
  }
});

test('mountain layouts and objectives are distinct and saved chapters stay in order',()=>{
  const chapters=maps.map(m=>storyChapter(m.id,m.gear));
  assert.deepEqual(snows,Array.from({length:12},(_,i)=>120+i));
  assert.ok(snows.every(id=>!routes.get(id).rooms));
  assert.equal(new Set(chapters.map(c=>Buffer.from(c.level.layout.solid).toString('base64'))).size,20);
  assert.equal(new Set(chapters.map(c=>c.objective)).size,20);
});

// Drive the real physics from spawn. Keep the tool windup and cooldown between
// strokes, including a queued strike when the miner stops holding the button.
function cross(id,gear,delay=0,offset=0,route='mine'){
  const ch=storyChapter(id,gear);
  const g=new Game(undefined,ch.level),pass=g.alpine;
  let p=g.player.translation(),frames=0,swing;
  const arrived=()=>!g.trailLocked && atStoryPortal(ch,p) && storyPortalReady(id,true,g.cave.cooled);
  function step(axis=1,v=0,action='',dx=1,dy=0){
    if(++frames>2800 || g.dead || g.respawns)
      assert.fail(`${ch.name} at ${p.x.toFixed(2)},${p.y.toFixed(2)} after ${frames} ticks (${g.lastDamage})`);
    if(!swing && !g.digCooldown && ['pickaxe','shovel'].includes(action)){
      assert.ok(g.owned.has(action));
      swing={tick:0,tool:action,d:{x:dx,y:dy},tile:action==='pickaxe'&&!dy?g.digTarget(dx,dy,action,true):null};
    }
    if(swing && ++swing.tick===STRIKE_TICK){
      const {tool,d}=swing;
      const tile=swing.tile??g.digTarget(d.x,d.y,tool,true);
      if(tile)g.dig(tile.x,tile.y,tool,d,true);
    }
    if(swing?.tick>=SWING_TICKS)swing=undefined;
    g.step(axis,{vertical:v,swim:v>0,stroke:v>0,jet:action==='jet',grappleReel:action==='reel'?1:0,
      swing:swing && {tool:swing.tool,x:swing.d.x,contactTick:swing.tick-STRIKE_TICK}});
    p=g.player.translation();
  }
  function until(done,...args){while(!done())step(...args);}
  function wait(n,v=0){for(let i=0;i<n;i++)step(0,v);}
  const run=(x,v=0)=>until(()=>p.x>=x,1,v);
  const stop=x=>{run(x-.18);wait(18);};
  function lip(x){
    until(()=>g.grounded && p.x>=x);
    g.jump();
  }
  function leap(x,dest){
    lip(x);step();
    while(!g.grounded)step(p.x<dest-.32?1:p.x>dest+.4?-1:0);
  }
  const pick='pickaxe';
  try{
    wait(delay);
    switch(id){
      case 120:
        if(route==='fly'){
          run(14);
          const bat=g.monsters[0];
          until(()=>p.y>=35,1,0,'jet');
          until(()=>g.grounded);
          assert.ok(p.x>27 && bat.ceiling.phase==='dive' && !g.lastDamage);
        }else{
          leap(16,21);
          leap(23,30);
        }
        for(const [x,y] of [[32,37],[38,44],[48,53],[54,60.5]])leap(x,y);
        wait(15);
        assert.ok(pass.keyBuried && !g.hasKey && g.trailLocked);
        until(()=>g.hasKey,0,0,'shovel',0,-1);
        wait(20);
        assert.ok(g.trailLocked && g.keysCarried===1);
        for(const [x,y] of [[62,67],[68,76],[79,86]])leap(x,y);
        until(arrived);
        assert.ok(g.keyDoor.unlocked && g.keysCarried===0);
        break;
      case 121:{
        const reverse=route==='east';
        const shafts=drains.map(x=>x+1.5);
        if(reverse){
          shafts.reverse();
          run(15);g.jump();run(19);until(()=>p.x>=27,1,0,'jet');
          run(32.4,1);lip(32.6);until(()=>p.x>=38.3,1,0,'jet');
        }
        for(const [i,x] of shafts.entries()){
          if(reverse && i)until(()=>p.x<=x+.25,-1);
          else run(x-.25);
          wait(15);
          until(()=>pass.lit.size===i+1,0,0,pick,0,-1);
          if(i)break;
          until(()=>p.y>=39.8,0,1);
          if(reverse){
            until(()=>p.x<=37.4,-1,1);
            until(()=>g.grounded,-1);
            g.jump();until(()=>p.x<=31.7,-1);
          }else{run(32.4,1);lip(32.6);run(38.3);}
        }
        until(()=>p.y<=22,0,-1);
        if(reverse){
          run(40);until(()=>!g.isHeadUnderwater(p),0,1);
          wait(60,1);until(()=>p.y<=22,0,-1);
        }
        run(58.9);
        until(()=>p.y>=24.8,0,1);
        lip(61);
        if(reverse)until(()=>p.x>=68,1,0,'jet');
        else{run(65);lip(65);}
        run(71.7);until(arrived,0);
        break;
      }
      case 122:{
        const iceTiles=()=>g.cave.solid.filter(tile=>tile===Material.Ice).length;
        const before=iceTiles();
        assert.ok(g.icicles.length && g.icicles.every(i=>
          g.cave.solid[Math.floor(i.x)+Math.floor(i.anchorY)*WIDTH]===Material.Ice));
        run(37.8+offset);g.jump();
        run(63.65);
        const crate=g.crates.target(g.player,{x:1,y:0},'hands');
        assert.ok(crate && g.crates.grab(crate));
        until(()=>p.x<=51.2-offset,-1);g.jump();
        until(()=>p.x<=25.65,-1);wait(30);
        assert.ok(g.crates.drop(g.player,-1));wait(40);
        assert.ok(g.crateOnPlate);
        assert.ok(g.icicles.every(i=>i.state==='shattered'));
        assert.equal(iceTiles(),before);
        assert.equal(g.hearts,3);
        g.jump();until(arrived,-1);
        break;
      }
      case 123:
        if(route==='ridge') {
          leap(17.25,22.4);
          leap(31.5,40);
          until(()=>g.onQuarryLift,1);
          until(()=>pass.lift.y===16,0);
          until(()=>g.hasKey,-1);
          assert.ok(!pass.released && g.trailLocked);
          until(()=>pass.lift.y===48,0,1);
          break;
        }
        while(p.x<63.5)step(1,0,g.owned.has(pick)?pick:'',1,g.digTarget(1,0,pick,true)?0:1);
        assert.ok(pass.released);
        assert.ok(g.hasKey && g.trailLocked);
        until(()=>pass.lift.y===48,0);
        break;
      case 124:
        for(const x of [23,44,70]){
          while(p.x<x){
            if(g.grounded && p.x>49 && p.x<54)g.jump();
            step();
          }
          assert.ok(pass.frozen);
          until(()=>p.x>=x+1.5,1,1,'jet');
        }
        assert.ok(!pass.frozen);
        if(gear.includes('jet'))assert.ok(g.owned.has('jet') && g.jetting);
        break;
      case 125:
        run(29.8);until(()=>pass.released,0,0,pick);wait(90);
        assert.ok(pass.open);run(51.5);until(()=>p.x>=57,1,0,'shovel');
        run(70.9+offset);g.jump();until(arrived);
        assert.ok(g.icicles.every(i=>i.state==='shattered'));
        assert.equal(g.hearts,3);
        break;
      case 126:
        if(route==='lower') {
          until(()=>g.grounded && p.x>=28 && p.y<35);
          run(50);
        } else {
          for(const [x,far] of [[22.95,29],[34.24,39],[44.8,52]])leap(x,far);
        }
        for(const [x,far] of [[64.02,70],[75,82]])leap(x,far);
        break;
      case 127:
        run(18);until(()=>g.player.linvel().x<.3,-1);
        assert.ok(g.grounded && p.y>40 && g.owned.has(pick));
        until(()=>p.y<40,0,0,pick,0,-1);
        until(()=>p.y<=23,0);run(38.7);until(()=>g.hasKey,0,1);
        assert.ok(!pass.open && g.keysCarried===1);
        until(()=>g.keyTarget()?.kind==='tarn',1);
        assert.equal(g.useKey(),'tarn');
        wait(130,1);run(60.5);until(()=>p.y>=41,0,1);
        while(!arrived()){
          if(g.grounded && g.monsters.some(m=>m.x>=p.x && m.x-p.x<(m.kind==='bear'?3.15:4.2)))g.jump();
          step(1,1);
        }
        if(!gear.length && !delay)assert.equal(g.hearts,3);
        break;
      case 128:
        run(11);step(0,-1);step(0);g.requestStance('roll');step(0,-1);
        lip(27+offset);assert.ok(g.player.linvel().x>12);
        lip(64);until(()=>p.x>88&&g.grounded);
        assert.equal(g.landings,2);g.requestStance('stand');
        break;
      case 129:
        run(56.5);until(()=>p.y<=30.8,0);until(()=>p.x<=38.5,-1);
        until(()=>pass.open,0,1,pick,0,1);until(arrived,-1,1);
        break;
      case 130:
        for(const [x,y] of [[16,25],[31,37],[39,48],[54.6,62]])leap(x,y);
        if(route==='fly'){
          // Fly over the last flag and the key. Hit the closed door, then
          // return across the gap to collect the key without ringing the bell.
          until(()=>p.y>=45,1,0,'jet');
          while(p.x<80)step(1,0,p.y<44?'jet':'');
          until(()=>g.grounded);
          until(()=>!!g.keyRequiredAt);
          for(let i=0;i<30;i++)step();
          assert.ok(!g.hasKey && g.trailLocked && p.x<g.keyDoor.x);
          until(()=>p.x<86,-1);
          until(()=>p.y>=42,-1,0,'jet');
          while(!g.hasKey)step(p.x>76.9?-1:p.x<76?1:0,0,p.x>78 && p.y<42?'jet':'');
          assert.equal(pass.lit.size,2);
        }else{
          leap(65,75);
          assert.equal(pass.lit.size,3);
          assert.ok(!g.hasKey && g.trailLocked);
          leap(78.1,81);
          g.jump();
          until(()=>g.hasKey,-1);
        }
        assert.ok(g.trailLocked && g.keysCarried===1);
        until(()=>g.grounded,0);
        until(()=>g.grounded && p.y<39);
        leap(81,88);
        run(92);
        assert.ok(g.keyDoor.unlocked && g.keysCarried===0);
        break;
      case 131:
        for(const [x,y] of [[24,28],[39,39],[56,49]]){
          stop(x);
          if(route==='fly'){
            until(()=>p.y>=y,0,0,'jet');
            run(x+6);
          }else{
            g.useGrapple({x:0,y:1});until(()=>p.y>=y,0,0,'reel');
            g.jump();run(x+6);
          }
        }
        assert.equal(pass.lit.size,route==='fly'?0:3);
        lip(73);run(79);lip(80);
        until(()=>atStoryPortal(ch,p));
        assert.ok(!g.trailLocked,'The North Face exit must accept either climb');
        break;
    }
    until(arrived);
    assert.ok(!g.dead && !g.respawns);
    return [...g.owned];
  }finally{g.dispose();}
}

test('the twelve alpine routes carry equipment through saves and on to the yeti',()=>{
  let save={...newStorySave(),chapter:120,gear:maps.find(m=>m.id===120).gear,introSeen:true};
  for(const id of snows){
    assert.equal(save.chapter,id);
    const gear=cross(id,save.gear);
    save=readStorySave(JSON.stringify(completeStoryMap({...save,gear})));
  }
  assert.equal(save.chapter,SUMMIT_CHAPTER);
  assert.ok(save.gear.includes('grapple') && save.gear.includes('jet'));
});

for(const id of snows)test(routes.get(id).name+' supplies its own route without carryover',()=>cross(id,[]));
test('only physical key doors lock alpine exits, even before optional route actions',()=>{
  for(const id of snows){
    const chapter=storyChapter(id,maps.find(m=>m.id===id).gear);
    const g=new Game(undefined,chapter.level);
    try{
      assert.equal(g.trailLocked,!!g.keyDoor,chapter.name);
    }finally{g.dispose();}
  }
});

test('Whiteout Watch blocks a jetpack detour at the door, then accepts the key without every bell',()=>{
  cross(130,maps.find(m=>m.id===130).gear,0,0,'fly');
});
test('The North Face accepts a jetpack climb without touching any grapple marks',()=>{
  const gear=maps.find(m=>m.id===131).gear;
  assert.ok(gear.includes('jet'));
  assert.doesNotMatch(storyChapter(131,[]).objective,/fly/);
  cross(131,gear,0,0,'fly');
});
test('Needle Pass lets a flyer dodge a dive and finish through the keyed door',()=>cross(120,['jet','spin','shovel'],0,0,'fly'));
for(const hover of [true,false])test(hover
  ? 'Needle Pass ice bat bites a flyer hovering at the warning position'
  : 'Needle Pass ice bat misses a flyer who keeps moving after the warning',()=>{
  const g=new Game(undefined,storyChapter(120,['jet','spin','shovel']).level);
  try{
    assert.equal(g.monsters.filter(m=>m.kind==='bat').length,3);
    const bat=g.monsters[0];
    let warnedAt;
    for(let i=0;i<320 && !g.lastDamage;i++){
      const {x,y}=g.player.translation();
      if(hover && warnedAt){
        g.step(Math.sign(warnedAt.x-x),{jet:y+g.player.linvel().y*.16<warnedAt.y});
      }else g.step(1,{jet:x>=14 && x<24});
      if(bat.ceiling.launched)warnedAt=g.player.translation();
    }
    assert.ok(warnedAt);
    assert.equal(g.lastDamage,hover ? 'bite' : null);
    if(!hover)assert.ok(g.player.translation().x>bat.x && bat.ceiling.phase==='rest');
  }finally{g.dispose();}
});
test('a jetpack detour to drain the east pool first leaves a swim back from the west',()=>{
  cross(121,['jet','pickaxe','roll'],0,0,'east');
});
test('Meltwater Shelf has a roof over the exit and no invisible portal lock',()=>{
  const chapter=storyChapter(121,['jet','drill']);
  const g=new Game(undefined,chapter.level);
  try{
    assert.ok(!g.trailLocked);
    assert.ok(storyPortalReady(121,true,g.cave.cooled));
    for(let x=meltGate.x;x<WIDTH;x++)assert.equal(g.cave.solid[x+32*WIDTH],Material.Bedrock);
    assert.ok(chapter.portal.x>meltGate.x && chapter.portal.y<32);
    assert.equal(g.monsters.filter(m=>m.kind==='spider').length,2);
    g.cave.water.fill(0);
    for(const x of drains)g.cave.openGate(x,33,1);
    for(let i=0;i<120;i++)g.step(0);
    assert.equal(g.alpine.gateRise,0,'breaking dry plugs must not move the gate');
  }finally{g.dispose();}
});
test('either pool alone leaves too little room for a ball under the floating gate',()=>{
  for(const x of drains){
    const g=new Game(undefined,storyChapter(121,['jet','roll']).level);
    try{
      g.cave.openGate(x,33,1);
      for(let i=0;i<450;i++)g.step(0);
      const gap=meltGate.bottom+g.alpine.gateRise-meltBasin.floor;
      assert.ok(gap>.25 && gap<.6);
      g.player.setTranslation({x:meltGate.x-4,y:meltBasin.floor+.82},true);
      g.requestStance('roll');
      for(let i=0;i<140;i++)g.step(1);
      assert.ok(g.rolling && !g.dead && !g.respawns);
      assert.ok(g.player.translation().x<meltGate.x-meltGate.width/2);
      g.cave.openGate(drains.find(u=>u!==x),33,1);
      for(let i=0;i<220 && g.player.translation().x<meltGate.x+2;i++)g.step(1);
      assert.ok(g.player.translation().x>=meltGate.x+2 && !g.dead && !g.respawns);
    }finally{g.dispose();}
  }
});
test('Cracked Glacier allows early and late ledge jumps with the crate and keeps its ice intact',()=>{
  for(const offset of [-.6,.6])cross(122,[],90,offset);
});
test('the Blue Quarry ridge reaches the key and returns on the lift without digging',()=>cross(123,[],0,0,'ridge'));

test('the drift rests on its timber span and lands with its excavated shape intact',()=>{
  const {left,right,bottom,top,bank,floor}=hangingDrift;
  const g=new Game(undefined,storyChapter(125).level);
  try{
    const c=g.cave,pass=g.alpine;
    const at=(x,y)=>c.solid[x+y*WIDTH];
    for(let y=bank;y<bottom;y++)assert.equal(at(left-1,y),Material.Wood);
    for(let x=left;x<right;x++){
      assert.equal(at(x,bottom-1),Material.Wood);
      assert.equal(at(x,bottom),Material.Snow);
    }
    c.openGate(left+2,top-2,2);
    g.step(0);
    assert.ok(!pass.released);
    const before=c.solid.slice();
    c.openGate(left-1,bank+2,1);
    g.step(0);
    assert.ok(pass.released && pass.fallingSnow);
    for(let x=left;x<right;x++){
      assert.equal(at(x,bottom-1),Material.Air);
      for(let y=bottom;y<top;y++){
        assert.equal(at(x,y),Material.Air);
        assert.equal(pass.fallingSnow[x+y*WIDTH],before[x+y*WIDTH]);
      }
    }
    for(let i=0;i<90;i++)g.step(0);
    assert.ok(pass.open && !pass.fallingSnow);
    assert.equal(pass.driftDistance,bottom-floor);
    for(let x=left;x<right;x++)for(let y=bottom;y<top;y++)
      assert.equal(at(x,y-pass.driftDistance),before[x+y*WIDTH]);
  }finally{g.dispose();}
});

test('the Hanging Drift snow basin gives room to jump out before the icicles drop',()=>{
  for(const offset of [-.6,.6])cross(125,[],0,offset);
});

test('Bearskin Tarn has a mineable ice lid and local currents that leave room to swim',()=>{
  const {alpine,layout}=storyChapter(127,[]).level;
  for(let x=16;x<24;x++)assert.equal(layout.solid[x+40*WIDTH],Material.Ice);
  const swim=(x,y=33)=>alpine.current({x,y},2);
  assert.ok(swim(20)<0 && swim(61)<0);
  for(const x of [18,22,58,64])assert.equal(swim(x),2);
  assert.equal(swim(20,23),2);
  alpine.open=true;
  assert.ok(swim(61)>2 && swim(42.5,24)<0);
  assert.equal(swim(64),2);
  assert.equal(swim(40,24),2);
});
test('Frozen Beacon has a lower crossing when a ridge jump is missed',()=>cross(126,[],0,0,'lower'));

test('the open ravine on Frozen Beacon causes a fall death if the jump is missed',()=>{
  const game=new Game(undefined,storyChapter(126,[]).level);
  try {
    game.player.setTranslation({x:66.25,y:35},true);
    for(let i=0;i<240&&!game.respawns;i++)game.step(0);
    assert.equal(game.respawns,1);
    assert.ok(game.player.translation().x<10);
  } finally { game.dispose(); }
});

test('skipping a bell keeps the furthest checkpoint and only the roof key opens the door',()=>{
  const g=new Game(undefined,storyChapter(130).level);
  try{
    function land(x,y){
      g.player.setTranslation({x,y:y+.82},true);
      g.player.setLinvel({x:0,y:0},true);
      for(let i=0;i<10;i++)g.step(0);
    }
    land(26,35);land(75,35);
    assert.equal(g.alpine.lit.size,2);
    assert.ok(g.trailLocked);
    land(67,17);
    assert.equal(g.respawns,0);
    for(let i=0;i<120 && !g.respawns;i++)g.step(0);
    assert.equal(g.respawns,1);
    assert.ok(Math.abs(g.player.translation().x-75)<.5);
    land(49,34);
    assert.equal(g.alpine.checkpoint.x,75);
    assert.ok(g.trailLocked && !g.hasKey);
    assert.equal(storyChapter(130).level.alpine.lit.size,0);
  }finally{g.dispose();}
});

test('missing the second launch on Knife Ridge leaves a full runway for a retry',()=>{
  const g=new Game(undefined,storyChapter(128,['spin','roll']).level);
  try{
    function reach(x){
      for(let i=0;i<400 && g.player.translation().x<x;i++)g.step(1);
      assert.ok(g.player.translation().x>=x);
    }
    reach(11);g.requestStance('roll');reach(27);g.jump();
    reach(71);
    for(let i=0;i<120 && !g.respawns;i++)g.step(1);
    assert.equal(g.respawns,1);
    assert.equal(g.landings,1);
    assert.equal(g.player.translation().x,53);
    g.requestStance('roll');reach(64);g.jump();
    for(let i=0;i<150 && g.landings<2;i++)g.step(1);
    assert.equal(g.respawns,1);
    assert.equal(g.landings,2);
    assert.ok(!g.trailLocked);
  }finally{g.dispose();}
});

test('Knife Ridge tolerates early and late launches in different gusts',()=>{
  for(const [delay,offset] of [[0,-1],[0,1],[90,0],[210,0]])cross(128,[],delay,offset);
});

test('missing the Whitecap ice jump drops through clouds before a clean retry',()=>{
  const g=new Game(undefined,storyChapter(18).level);
  try{
    const spawn=g.player.translation();
    assert.equal(g.mountainDropAt(40).kind,'cloud');
    let jumped=false,fell=false;
    for(let i=0;i<650 && !g.respawns;i++){
      const {x,y}=g.player.translation();
      if(!jumped && x>=27 && g.grounded){g.jump();jumped=true;}
      if(x>=39 && x<42 && y<0)fell=true;
      g.step(1);
    }
    assert.ok(fell);
    assert.equal(g.respawns,1);
    assert.deepEqual(g.player.translation(),spawn);
  }finally{g.dispose();}
});

test('landing against the bevel in Gale Ridge’s middle pit is fatal and resets the run',()=>{
  const g=new Game(undefined,storyChapter(19).level);
  try{
    for(let i=0;i<30;i++)g.step(0);
    // Clear the wolf and first gap, then jump early at the second lip.
    for(const x of [11.6,25.78,47.15]){
      for(let i=0;i<500 && (!g.grounded || g.player.translation().x<x);i++)g.step(1,{swim:true,stroke:true});
      g.jump();
    }
    for(let i=0;i<240&&!g.dead;i++)g.step(1,{swim:true,stroke:true});
    assert.equal(g.deathCause,'fall');
    assert.ok(g.player.translation().x>52);
    for(let i=0;i<120&&!g.respawns;i++)g.step(0);
    assert.equal(g.respawns,1);
  }finally{g.dispose();}
});
