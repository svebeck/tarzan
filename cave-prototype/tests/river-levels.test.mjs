import test from 'node:test';
import assert from 'node:assert/strict';
import R from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {storyChapter,atStoryPortal} from '../src/story.ts';
import {WIDTH} from '../src/generator.ts';
import {scales} from '../src/temple-scales.ts';
import {sprayContact} from '../src/water-spray.ts';
import {AlpinePass,falls as iceFalls} from '../src/alpine-pass.ts';
import {mangroveCell,jungleFalls,jaws,jawGap,riverRoot,ferryDock,runeCycle} from '../src/river-trial.ts';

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

test('jungle waterfalls hit pools and leave the banks dry',()=>{
  for(const [id,falls] of Object.entries(jungleFalls)){
    const level=storyChapter(Number(id)).level;
    const {water}=level.layout;
    for(const f of falls){
      for(let x=Math.floor(f.x-f.width/2);x<f.x+f.width/2;x++)
        assert.ok(water[x+(f.pool-1)*WIDTH],`no water at ${x} in ${id}`);
      assert.equal(sprayContact(level,[],f.x,f.pool+1),f.x);
      assert.equal(sprayContact(level,[],f.x,f.top+1),undefined);
      assert.equal(sprayContact(level,[],f.x,f.pool-1),undefined);
    }
    if(id==='150')for(const x of [17,80])assert.equal(sprayContact(level,[],x,27),undefined);
  }
});

test('Flooded Idols blocks a straight walk and protects every shutter from mining',t=>{
  const g=new Game(undefined,storyChapter(150,jungle.find(m=>m.id===150).gear).level);
  t.after(()=>g.dispose());
  for(const {target:{x,y},travel} of g.machinery.devices){
    for(let i=0;i<travel;i++){
      const index=x+(y+i)*WIDTH;
      assert.ok(g.cave.solid[index]);
      assert.ok(!g.cave.mineable(index,'pickaxe'));
    }
  }
  for(let i=0;i<320;i++)g.step(1);
  assert.ok(g.player.translation().x<31 && !g.hasKey && !g.respawns);
  assert.ok(g.machinery.devices.every(d=>!d.used));
});

test('Mangrove Maze lights the cell from the first breach, independently of the key',t=>{
  const {door,floor,roof,lightTicks}=mangroveCell;
  for(const row of [floor,roof-1]){
    const g=new Game(undefined,storyChapter(151).level);
    t.after(()=>g.dispose());
    g.cave.openGate(26,26,2);
    g.step(0);
    assert.ok(!g.river.open && !g.river.clock);
    g.cave.openGate(door,row,1);
    g.step(0);
    assert.ok(g.river.open && g.river.clock===1);
    assert.equal(g.river.stage,row);
    g.cave.openGate(door,floor,roof-floor);
    for(let i=0;i<lightTicks+10;i++)g.step(0);
    assert.equal(g.river.stage,row);
    assert.equal(g.river.clock,lightTicks);
    assert.equal(g.hasKey,false);
  }
});

test('Orchid Falls carries the rider through the dip, launches once and settles',t=>{
  const g=new Game(undefined,storyChapter(152).level);
  t.after(()=>g.dispose());
  const s=g.river.pads.find(p=>p.kind==='spring');
  g.player.setTranslation({x:s.x-2,y:s.base+3},true);
  let lowest=s.base;
  for(let i=0;i<80 && !g.river.stage;i++){
    g.step(0);
    if(s.y<s.base){
      lowest=Math.min(lowest,s.y);
      assert.ok(Math.abs(g.player.translation().y-g.footOffset-s.y)<.01);
    }
  }
  assert.ok(lowest<s.base-.25);
  assert.ok(g.player.linvel().y>20 && g.player.linvel().x>0);
  for(let i=0;i<30;i++)g.step(0);
  assert.equal(g.river.stage,1);
  assert.equal(s.timer,0);
  assert.equal(s.y,s.base);
});

test('holding Up from the pool transfers the climber to the golden orchid',t=>{
  const g=new Game(undefined,storyChapter(152,jungle.find(m=>m.id===152).gear).level);
  t.after(()=>g.dispose());
  const rung=g.ladders.find(l=>l.spring);
  g.player.setTranslation({x:rung.x,y:rung.bottom+g.footOffset},true);
  for(let i=0;i<140 && !g.river.stage;i++)g.step(0,{vertical:1,swim:true});
  assert.equal(g.river.stage,1);
  assert.ok(g.player.linvel().y>20);
});

test('only running falls spray the player',()=>{
  const alpine=new AlpinePass(124),{x,top}=iceFalls[0];
  assert.equal(sprayContact({alpine},[],x,top-1),undefined);
  alpine.time=7;
  assert.equal(sprayContact({alpine},[],x,top-1),x);
  assert.equal(sprayContact({expedition:{}},[],414,72),414);
  assert.equal(sprayContact({},[],414,72),undefined);
  assert.equal(sprayContact({island:{id:202}},[],67,27),67);
  assert.equal(sprayContact({island:{id:202}},[],67,38),undefined);
});

test('walk from the bank onto the first lily, ride it down and walk back without jumping',t=>{
  const map=jungle.find(m=>m.id===141);
  for(const gear of [map.gear,[]])for(const speed of [1,.25]){
    const g=new Game(undefined,storyChapter(map.id,gear).level);
    t.after(()=>g.dispose());
    const [lily,flower]=g.river.pads;
    const foot=()=>g.player.translation().y-g.footOffset;
    for(let i=0;i<450 && g.player.translation().x<lily.x;i++){
      g.step(speed);
      assert.ok(foot()>=lily.y-.01);
    }
    assert.ok(Math.abs(g.player.translation().x-lily.x)<.2);
    for(let i=0;i<60;i++){
      g.step(0);
      assert.ok(g.grounded && Math.abs(foot()-lily.y)<.01);
    }
    assert.ok(lily.y<lily.base && flower.y>flower.base);
    for(let i=0;i<90 && g.player.translation().x>16;i++)g.step(-1);
    assert.ok(g.player.translation().x<=16 && g.grounded && foot()>25.9);
  }
});

test('Fishbone Run leaves both pools open and a swimmer can climb out on either bank',t=>{
  for(const [x,bank,height] of [[30,24,26],[30,38,29],[52,44,29],[52,62,30]]){
    const g=new Game(undefined,storyChapter(145).level);
    t.after(()=>g.dispose());
    g.player.setTranslation({x,y:29},true);
    for(let i=0;i<100 && !g.inWater;i++)g.step(0);
    assert.ok(g.inWater);
    const dir=Math.sign(bank-x);
    for(let i=0;i<600 && g.player.translation().y<height+.75;i++){
      const axis=dir*(bank-g.player.translation().x)>.75?dir:0;
      g.step(axis,{vertical:1,swim:true});
    }
    assert.ok(!g.dead && !g.respawns && g.player.translation().y>=height+.75,
      JSON.stringify({bank,at:g.player.translation()}));
  }
});

test('Coiled Roots releases a rider into open water and repeats without rebuilding terrain',t=>{
  const g=new Game(undefined,storyChapter(149).level);
  t.after(()=>g.dispose());
  const [first,second]=g.river.pads;
  for(let i=0;i<60;i++)g.step(0);
  assert.ok(g.river.pads.every(p=>!p.hearts));
  g.cave.openGate(22,27,1);
  const advance=clock=>{
    for(let i=g.river.clock;i<clock;i++)g.step(0);
    assert.equal(g.river.clock,clock);
  };
  advance(runeCycle.form);
  assert.ok(first.hearts && !second.hearts);
  for(let y=26;y<29;y++)assert.equal(g.cave.solid[22+y*g.cave.width],0);
  g.player.setTranslation({x:first.x,y:first.y+1.5},true);
  advance(runeCycle.fade-1);
  assert.ok(g.grounded && Math.abs(g.player.translation().y-g.footOffset-first.y)<.01);
  for(let x=24;x<48;x++)for(let y=25;y<39;y++)assert.equal(g.cave.solid[x+y*g.cave.width],0);
  advance(runeCycle.fade);
  assert.ok(!first.hearts && second.hearts && !g.grounded);
  advance(runeCycle.period+runeCycle.form);
  assert.ok(g.inWater && first.hearts);
  for(let i=0;i<300 && g.player.translation().x>=23.5;i++)g.step(-1,{vertical:1,swim:true});
  assert.ok(!g.dead && !g.respawns && g.player.translation().x<23.5 && g.player.translation().y>26.7);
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
      until(()=>p.x>41,0,-1);
      until(()=>p.x>=riverRoot.x-1.6,0);
      g.jump();
      until(()=>p.x>riverRoot.x+2,0);
      assert.ok(g.grounded && Math.abs(p.x-r.pads[0].x)<3.5);
      until(()=>r.pads[0].x===ferryDock,0,-1);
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
      walk(22);
      for(const rib of r.pads){
        jump(rib.x);wait(65);
        assert.ok(g.grounded && Math.abs(p.y-g.footOffset-rib.y)<.01,location());
      }
      jump(38.85);wait(65);jump(41);wait(65);
      assert.ok(g.hasKey,location());
      walk(43);g.jump();
      for(const vine of g.jungle.plan.vines)until(()=>g.jungle.held===vine,1,1,'swing');
      walk(63,1,'swing');wait(80);
      assert.ok(g.grounded && p.y>30 && !g.inWater,location());
      break;
    case 146:
      walk(21.1);wait(12);
      until(()=>{
        if(!g.digCooldown){
          const tile=g.digTarget(0,1,'pickaxe',true);
          assert.deepEqual(tile,{x:21,y:28},location());
          g.dig(tile.x,tile.y,'pickaxe',{x:0,y:1},true);
        }
        return !g.cave.solid[21+28*g.cave.width];
      },0);
      until(()=>r.stage,0);
      walk(26);until(()=>p.y>36.76,0);
      assert.equal(r.stage,2);
      jump(20);wait(60);jump(15);wait(55);
      assert.ok(g.hasKey,location());
      walk(21);jump(26);until(()=>g.grounded,0);
      until(()=>p.y>36.76,0);
      g.jump();until(()=>g.jungle.held,1,1);
      walk(39.5,1,'swing');wait(85);
      assert.ok(g.grounded && p.y>38,location());
      walk(41.5);jump(48);wait(65);
      assert.ok(g.grounded && p.y>40,location());
      jump(55);wait(60);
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
      walk(23,0,'cut');wait(30);
      for(const pad of r.pads){
        jump(pad.x);
        until(()=>g.grounded,0);
        assert.ok(pad.hearts && Math.abs(p.y-g.footOffset-pad.y)<.01,location());
      }
      jump(50);
      break;
    case 150: {
      const press=i=>{
        const m=g.machinery.devices[i];
        assert.ok(g.machinery.use(g),location());
        until(()=>!g.machinery.busy,0);
        assert.ok(m.latched,location());
      };
      walk(25);wait(65);press(0);
      walk(39.3);climb(26);walk(43.6);
      if(gear.includes('grapple')){
        const {x,y}=g.machinery.devices[1].stations[0];
        const angle=Math.atan2(y+1-p.y,x-p.x);
        g.useGrapple({x:Math.cos(angle),y:Math.sin(angle)});
        until(()=>g.machinery.busy,0);
        until(()=>!g.machinery.busy,0);
        assert.ok(g.machinery.devices[1].latched,location());
      }else{
        jump(49);wait(30);press(1);
      }
      walk(46);wait(95);walk(58.3);climb(27);
      walk(69.7);wait(120);press(2);
      walk(57);assert.ok(g.hasKey,location());
      walk(58.5);wait(145);
      assert.equal(g.oxygen,g.maxOxygen);
      walk(73.3);climb(26);
      assert.ok(g.oxygen>6,location());
      break;
    }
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
      walk(15);wait(10);
      assert.ok(g.crates.grab(g.crates.target(g.player,{x:1,y:0},'hands')));
      walk(30.8);wait(12);
      assert.ok(g.crates.drop(g.player,1));wait(60);
      assert.ok(r.open && r.pads[0].y>26,location());
      jump(35);until(()=>g.grounded,0);jump(42);wait(60);
      assert.ok(g.grounded && p.y>27 && Math.abs(p.y-g.footOffset-r.pads[0].y)<.01,location());
      until(()=>r.stage===2,0);walk(46);jump(53);
      break;
    case 155: {
      const boss=g.worldBoss;
      walk(40.15,1,'swing');
      assert.ok(r.coilSealed && boss.dive>0);
      for(let f=0;f<2400 && boss.hearts;f++){
        if(boss.attackTime>.25 && !boss.exposed && g.grounded)g.jump();
        if(boss.exposed && !g.grapple.deployed && f%12===0)g.useGrapple({x:Math.sign(boss.x-p.x),y:0});
        // Jump through the rush and turn to hook the exposed head.
        if(boss.exposed)step(Math.abs(boss.x-p.x)>4 ? Math.sign(boss.x-p.x) : 0);
        else step(!g.grounded && boss.attackTime!==null ? -boss.facing : p.x<48?1:0);
      }
      assert.equal(boss.hearts,0);
      until(()=>r.open,0);
      assert.ok(!r.coilSealed);
      until(()=>r.coilLift===1,0);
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

test('walk straight from the opened Thorn Ferry mooring onto the player raft',t=>{
  const game=new Game(undefined,storyChapter(142,['gravityBoots']).level);
  t.after(()=>game.dispose());
  game.cave.openGate(19,26,2);
  const raft=game.river.pads[0];
  for(let i=0;i<150 && game.player.translation().x<22;i++){
    game.step(1);
    assert.ok(game.player.translation().y-game.footOffset>25.9);
  }
  assert.ok(raft.x>23 && game.grounded && game.player.translation().x>=22);
});

test('staying crouched clears the hanging briars but hits the low root',t=>{
  const g=new Game(undefined,storyChapter(142).level);
  t.after(()=>g.dispose());
  g.cave.openGate(19,26,2);
  for(let i=0;i<150 && g.player.translation().x<22;i++)g.step(1);
  for(let i=0;i<450 && g.hearts===3;i++)g.step(0,{vertical:-1});
  assert.equal(g.lastDamage,'thorns');
  assert.ok(Math.abs(g.player.translation().x-riverRoot.x)<1);
  assert.ok(g.hearts<3);
});

test('a missed ferry comes back and swimming to the dock is also valid',t=>{
  const game=new Game(undefined,storyChapter(142).level);
  t.after(()=>game.dispose());
  const trial=game.river,raft=trial.pads[0];
  game.cave.openGate(19,26,2);
  trial.update(game,raft);
  for(let i=0;i<350;i++)trial.update(game,undefined);
  assert.ok(raft.x>45 && raft.x<50);
  for(let i=0;i<320;i++)trial.update(game,undefined);
  assert.equal(raft.x,ferryDock);
  for(let i=0;i<820;i++)trial.update(game,undefined);
  assert.equal(raft.x,23);
  assert.ok(!game.trailLocked);
});

test('Mossback Lagoon lets you collect the exposed key while the log is still hanging',t=>{
  const g=new Game(undefined,storyChapter(143,['grapple','spin']).level);
  t.after(()=>g.dispose());
  const log=g.river.pads[0];
  // Land on the left end from above, then approach the key without baiting a bite.
  g.player.setTranslation({x:log.x-2.5,y:log.y+2},true);
  for(let i=0;i<30;i++)g.step(0);
  assert.ok(g.grounded && !g.hasKey);
  for(let i=0;i<30 && !g.hasKey;i++)g.step(1);
  assert.ok(!g.river.open && log.y===log.base);
  assert.ok(g.hasKey && !g.keyUsed && g.trailLocked);
});

test('a fall past the last Hanging Garden platform lets the player swim back to the flower',t=>{
  for(const gear of [[],jungle.find(m=>m.id===146).gear]){
    const game=new Game(undefined,storyChapter(146,gear).level);
    t.after(()=>game.dispose());
    game.cave.openGate(21,28,1);
    game.player.setTranslation({x:52,y:38},true);
    for(let i=0;i<150 && !game.inWater;i++)game.step(0);
    assert.ok(game.inWater);
    for(let i=0;i<1000 && game.player.translation().y<26.75;i++){
      game.step(game.player.translation().x>27.7?-1:0,{vertical:1,swim:true});
    }
    const p=game.player.translation();
    assert.ok(!game.dead && !game.respawns && p.y>=26.75 && p.x<29,JSON.stringify(p));
  }
});

test('the flower returns to the water after its rider falls off',t=>{
  const game=new Game(undefined,storyChapter(146).level);
  t.after(()=>game.dispose());
  const trial=game.river,flower=trial.pads[0];
  for(let i=0;i<120;i++)trial.update(game,flower);
  assert.equal(flower.y,flower.base);
  game.cave.openGate(21,28,1);
  trial.update(game,flower);
  assert.equal(trial.stage,0,'opening the plug alone does not water the bud');
  for(let i=0;i<180;i++){
    game.cave.flow();
    trial.update(game,flower);
  }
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

test('the egg descends as far as the lift rises, holds it and can be retrieved',t=>{
  const g=new Game(undefined,storyChapter(154).level);
  t.after(()=>g.dispose());
  const egg=g.crates.active.values().next().value;
  const lift=g.river.pads[0];
  egg.body.setTranslation({x:scales.x,y:scales.top+.85},true);
  let loaded=false;
  for(let i=0;i<800;i++){
    g.step(0);
    if(!g.river.open && !loaded)continue;
    loaded=true;
    assert.ok(g.river.open);
    const fall=scales.top+.36-egg.body.translation().y;
    assert.ok(Math.abs(fall-(lift.y-lift.base))<.04);
    assert.equal(g.scales.ladder.top,lift.y);
  }
  assert.equal(g.river.stage,2);
  assert.equal(lift.y,lift.base+scales.travel);
  // A missed ride can be recovered by climbing from the pool.
  g.player.setTranslation({x:lift.x,y:scales.bed+.8},true);
  for(let i=0;i<400 && g.player.translation().y<lift.y+.8;i++)g.step(0,{vertical:1,swim:true});
  assert.ok(g.player.translation().y>=lift.y+.8);
  g.player.setTranslation({x:scales.x-1,y:scales.top-scales.travel+.8},true);
  g.step(0);
  assert.ok(g.crates.grab(g.crates.target(g.player,{x:1,y:0},'hands')));
  for(let i=0;i<350;i++)g.step(0);
  assert.ok(!g.river.open);
  assert.ok(Math.abs(lift.y-lift.base)<.001);
});

test('the River Coil seals the camp exit, reaches the gate and resets on death',t=>{
  const g=new Game(undefined,storyChapter(155,['grapple']).level);
  t.after(()=>g.dispose());
  const fire=g.fires[0],boss=g.worldBoss;
  g.player.setTranslation({x:fire.x,y:fire.y+.8},true);
  for(let i=0;i<80;i++){
    if(!g.grapple.deployed)g.useGrapple({x:1,y:0});
    g.step(0);
  }
  assert.equal(g.camp,fire);
  assert.equal(g.activeBoss,null);
  assert.equal(boss.x,boss.spawnPoint.x);
  for(let i=0;i<80 && !g.river.coilSealed;i++)g.step(1);
  assert.ok(g.river.coilSealed);
  assert.equal(g.grapple.deployed,false);
  for(let i=0;i<800 && !g.dead;i++){
    if(!g.grapple.deployed)g.useGrapple({x:1,y:0});
    g.step(-1);
    assert.ok(g.player.translation().x>=39);
    assert.ok(g.activeBoss===boss);
  }
  assert.ok(g.dead);
  for(let i=0;i<250 && g.dead;i++)g.step(0);
  assert.equal(g.respawns,1);
  assert.ok(Math.abs(g.player.translation().x-fire.x)<.1);
  assert.equal(g.river.coilSealed,false);
  assert.equal(g.river.coilLift,1);
  assert.equal(g.activeBoss,null);
  assert.equal(boss.hearts,boss.rules.hearts);
  for(let i=0;i<80 && !g.river.coilSealed;i++)g.step(1);
  assert.ok(g.river.coilSealed && g.activeBoss===boss);
});

test('a broken or submerged egg returns to its nest and the scale resets',t=>{
  const game=new Game(undefined,storyChapter(154).level);
  t.after(()=>game.dispose());
  const egg=()=>game.crates.active.values().next().value;
  egg().body.setTranslation({x:32.5,y:26.4},true);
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
