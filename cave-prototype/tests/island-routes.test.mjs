import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {IslandTrial,winches} from '../src/island-trial.ts';
import {Game} from '../src/game.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {storyChapter,atStoryPortal} from '../src/story.ts';

await RAPIER.init();
const maps=debugMaps().filter(m=>m.world==='Island');

test('each island has its own terrain, objective and saved chapter',()=>{
  const chapters=maps.map(m=>storyChapter(m.id,m.gear));
  assert.equal(new Set(chapters.map(c=>Buffer.from(c.level.layout.solid).toString('base64'))).size,20);
  assert.equal(new Set(chapters.map(c=>c.objective)).size,20);
  assert.equal(new Set(maps.map(m=>m.id)).size,20);
});

test('Broadside Bay winches work independently and latch once per barricade',()=>{
  const trial=new IslandTrial(214);
  let x=winches[1];
  const player={translation:()=>({x,y:27.8})};
  const latches=[];
  function tick(){
    trial.update({player},null,1,1/60);
    if(trial.barricadeLatchedX!==undefined)latches.push(trial.barricadeLatchedX);
  }
  for(const i of [1,0]){
    x=winches[i];
    assert.equal(trial.barricadeAngle(i),0);
    for(let n=0;n<8;n++)tick();
    assert.ok(trial.barricadeAngle(i)>0 && trial.barricadeAngle(i)<Math.PI/2);
    for(let n=0;n<32;n++)tick();
    assert.equal(trial.barricadeAngle(i),Math.PI/2);
    assert.equal(trial.locked,false);
  }
  assert.deepEqual(latches,[39,19]);
});

test('Broadside Bay blocks incoming shots but keeps shots already past the hinge',()=>{
  function cross(raiseAt){
    const trial=new IslandTrial(214);
    const player={translation:()=>({x:winches[0],y:27.8})};
    let impacts=0,hit=false;
    for(let frame=1;frame<=96;frame++){
      if(trial.update({player},null,frame>=raiseAt?1:0,1/60)==='cannon')hit=true;
      if(trial.barricadeImpactX!==undefined)impacts++;
    }
    return {impacts,hit,visible:trial.broadsideBalls[0]!==undefined};
  }
  assert.deepEqual(cross(1),{impacts:1,hit:false,visible:false});
  // The winch catches a shot on the very tick the shutter starts moving.
  assert.deepEqual(cross(78),{impacts:1,hit:false,visible:false});
  assert.deepEqual(cross(81),{impacts:0,hit:true,visible:true});
});

// Drive the same physics as the game, from the actual spawn. No teleports,
// inventory grants, forced switches, enemy removal or terrain edits.
function play(t,id,{alternate=false,edge,running=false,gear=maps.find(m=>m.id===id).gear}={}) {
  const chapter=storyChapter(id,gear);
  const g=new Game(undefined,chapter.level);
  t.after(()=>g.dispose());
  const s=g.island,b=g.worldBoss;
  let {x,y}=g.player.translation(),frames=0;
  const reached=()=>!g.trailLocked && atStoryPortal(chapter,{x,y});
  function step(axis=1,vertical=0,jump=false,action='') {
    if(jump)g.jump();
    if(action==='hook' && !g.grapple.deployed && frames%16===0)
      g.useGrapple({x:b.x<x?-1:1,y:0});
    if(action==='dig' && !g.digCooldown) {
      const tool=id===204?'shovel':'pickaxe';
      const dir=id===204?{x:0,y:1}:{x:1,y:0};
      const p=g.digTarget(dir.x,dir.y,tool,false);
      if(p)g.dig(p.x,p.y,tool,dir,false);
    }
    g.step(axis,{vertical,swim:vertical>0,jet:action==='jet',grappleReel:action==='pull'?1:0});
    ({x,y}=g.player.translation());
    if(++frames>2300 || g.dead || g.respawns)
      assert.fail(`${chapter.name} at ${x.toFixed(2)},${y.toFixed(2)} after ${frames} ticks, damage ${g.lastDamage}`);
  }
  function until(check,...input) {while(!check())step(...input);}
  function walk(u,v=0) {until(()=>x>=u,1,v);}
  function wait(n) {for(let i=0;i<n;i++)step(0);}
  function jump() {step(1,0,true);}
  function climb(h,a=0) {until(()=>y>=h+.86,a,1);}

  switch(id) {
    case 28: {
      const launches=[18,26,34,42,49,57];
      while(x<58) {
        const takeoff=g.grounded && x>launches[0];
        if(takeoff)launches.shift();
        step(1,1,takeoff);
      }
      break;
    }
    case 200:
      walk(12.6);jump();walk(30);walk(46,1);climb(26,1);
      assert.ok(g.hasKey);
      break;
    case 201:
      if(alternate){
        while(x<53)step(1,1,g.grounded);
        if(edge)break;
        while(!reached())step(Math.abs(x-chapter.portal.x)<.2?0:Math.sign(chapter.portal.x-x),0,g.grounded);
        break;
      }
      walk(21.3);until(()=>s.stage,0);until(()=>g.grounded,0);
      jump();walk(29.35);jump();walk(35);until(()=>g.grounded,0);
      for(const u of [39.6,48.4,55.8]) {walk(u);jump();}
      break;
    case 202:
      if(alternate){until(reached,1,1);break;}
      walk(17.45);until(()=>s.plunge==='rapids',0,-1);
      let fastest=0;
      while(s.plunge!=='beached') {
        const height=s.pads[0].y;
        step(0);
        fastest=Math.max(fastest,60*(height-s.pads[0].y));
        assert.ok(g.grounded && Math.abs(y-g.footOffset-s.pads[0].y)<.02);
      }
      assert.ok(fastest>20 && s.open && g.hearts===3);
      jump();
      assert.equal(s.stage,1);
      break;
    case 203:
      walk(22);until(()=>s.shieldBroken,0);
      assert.ok(!s.open && s.locked,'the first impact only shatters the shield');
      until(()=>s.open,0);walk(28);jump();walk(58);
      assert.equal(g.cave.waterSurfaceAt(46,25),-1);
      break;
    case 204:
      walk(17);walk(32,-1);walk(40.25);until(()=>s.open,0,1,false,'dig');climb(41);
      break;
    case 205:
      if(!alternate){walk(20);until(()=>s.stage,0,0,false,'dig');}
      walk(25);walk(32,-1);walk(58.7);climb(26,1);
      break;
    case 206:case 216:
      g.requestStance('roll');
      for(const leap of g.course) {walk(leap.takeoff);jump();until(()=>g.grounded);}
      assert.equal(g.landings,2);
      break;
    case 207:
      walk(27.1);until(()=>s.open,0,0,false,'dig');wait(260);walk(29.5);
      for(const u of [33,37,41,45,49,53,58]) {jump();walk(u-.6);until(()=>g.grounded,0);}
      break;
    case 208:
      for(const [i,p] of s.pads.entries()) {
        const a=i===1?-1:1;
        until(()=>(x-p.x)*a>-.38,a);
        if(alternate && i===0)step(0,1,true);
        until(()=>y>p.base+7.5,0,1);
        step(i===2 ? 1 : -a,0,true);
      }
      break;
    case 209:
      if(alternate){until(reached,1,1);break;}
      walk(27);climb(28,1);walk(46,1);climb(29,1);walk(49,1);
      wait(230);walk(54);until(()=>s.open,0);jump();
      break;
    case 210:
      if(alternate){
        walk(71,1);climb(26);
        assert.ok(g.owned.has('spin'));
        walk(73);jump();walk(76);until(()=>g.grounded,running?1:0);jump();
        break;
      }
      walk(17.65);climb(31);until(()=>s.pads[0].x>=38,0,1);
      jump();until(()=>s.open);until(()=>s.pads[2].x>68,0);walk(s.pads[2].x+3);jump();
      break;
    case 211:
      for(const u of [21,29,37,46]) {walk(u);jump();}
      walk(58);
      assert.ok(g.cave.solid[62+18*g.cave.width]);
      assert.ok(s.current({x:58,y:19},true,0,1/60,0,0).vx<0);
      until(()=>s.open,0,1);
      until(()=>s.gateLift>.35,0,1);
      assert.ok(!g.cave.solid[62+18*g.cave.width] && g.cave.solid[62+25*g.cave.width]);
      climb(31,1);
      assert.equal(s.gateLift,1);
      assert.ok(s.current({x:58,y:19},true,0,1/60,0,0).vx>0);
      assert.ok(g.owned.has('gravityBoots') && s.bootsOff);
      break;
    case 212:
      walk(40);
      assert.ok(g.owned.has('spin'));
      if(alternate){
        walk(44);until(()=>s.discarded,0);
        assert.equal(s.stage,0);
        jump();until(()=>s.stage,0);
        assert.ok(!s.open && !s.diverted);
      }else{
        jump();walk(44);until(()=>s.stage,0);
      }
      until(()=>s.wharfFuse>0,0);
      assert.ok(!g.monsters.find(m=>m.kind==='gunner').visible);
      assert.ok(!g.cave.solid[61+31*g.cave.width] && g.cave.solid[72+27*g.cave.width]);
      until(()=>s.open,0);
      assert.ok(!g.cave.solid[72+27*g.cave.width]);
      walk(48);jump();walk(66.9);climb(27,1);
      break;
    case 213:
      for(const u of [22,35,48]) {walk(u);jump();}
      walk(59);until(()=>y>37.5,0);
      assert.ok(s.bootsOff && s.open && !g.ladder);
      break;
    case 214:
      if(alternate){while(x<64)step(1,0,g.grounded);break;}
      walk(17,1);walk(22,1);jump();walk(37,1);walk(44,1);jump();
      break;
    case 215:
      walk(49.4);climb(24);until(()=>x<44,-1);
      if(alternate){
        climb(38);jump();until(()=>g.keyRequiredAt);
        assert.ok(g.keyHidden && g.trailLocked && !g.hasKey && x<g.keyDoor.x);
        until(()=>x<43.7,-1);until(()=>y<25,0,-1);
      }
      while(g.monsters[0].hearts) {
        if(!g.grapple.deployed && frames%16===0)g.useGrapple({x:-1,y:0});
        step(x>42?-1:0);
      }
      assert.ok(!g.hasKey);
      until(()=>!g.keyHidden,0);
      assert.ok(g.trailLocked && !g.hasKey);
      until(()=>g.hasKey,-1);walk(43);climb(38);jump();
      break;
    case 217:
      if(alternate){
        walk(67.26);until(()=>y>=34,0,1);step(1,1);
        g.useGrapple({x:0,y:1});until(()=>y>37,0,0,false,'pull');jump();
        assert.equal(s.ridden.size,0);
        break;
      }
      walk(14);
      for(let i=0;i<7;i++) {jump();walk(18.8+7*i);until(()=>g.grounded,0);}
      walk(60);climb(34,1);
      assert.equal(s.ridden.size,7);
      g.useGrapple({x:-.16,y:.99});
      until(()=>s.open,0,0,false,'pull');until(()=>y>37,0,0,false,'pull');jump();
      break;
    case 218:
      while(x<57)step(1,g.inWater||g.ladder||y<25.9?1:0,g.grounded);
      while(b.hearts) {
        const arms=b.arsenal;
        let a=x<68?1:0,j=false,v=0;
        if(x>=66) {
          if(arms.action==='pistol'||arms.shot?.kind==='pistol'||arms.flight)v=-1;
          if(arms.shot?.kind==='grenade'&&arms.shot.age>1.17&&g.grounded){j=true;a=1;}
          if(x>70&&g.grounded&&v>=0)a=-1;
        }
        step(a,v,j,'hook');
      }
      walk(90);until(()=>x<87,-1);until(()=>y>40,0,0,false,'jet');
      break;
    default:assert.fail('Missing island route for '+id);
  }
  if(edge){
    walk(chapter.portal.x-4.5);jump();walk(edge+1.6);
    until(()=>g.inWater,0);
    assert.ok(!reached());
    until(()=>x<edge+.7,-1,1);
    climb(chapter.portal.y-.88);
  }
  while(!reached())step(Math.abs(x-chapter.portal.x)<.22?0:Math.sign(chapter.portal.x-x));
  if(alternate && id!==212 && id!==215 && id!==217)assert.equal(s.open,false);
  if(id===215)assert.ok(g.keyDoor.unlocked && !g.monsters[0].hearts);
}
for(const {id,name} of maps)test('Reach the portal with story gear · '+name,t=>play(t,id));

test('The Flotilla · collect Spin Jump and keep running between jumps on the recovery jetty',t=>
  play(t,210,{alternate:true,running:true,gear:[]}));

test('The Broken Wharf · collect Spin Jump locally to reach the diverter',t=>play(t,212,{gear:[]}));

for(const [id,edge] of [[201,61],[203,77],[214,74]])
  test('Recover after jumping over the portal · '+maps.find(m=>m.id===id).name,
    t=>play(t,id,{alternate:id!==203,edge}));

for(const [id,route] of [
  [201,'jump past the cargo net'],[202,'swim past the raft'],[205,'dive without bait'],
  [208,'jump early onto the first ladder'],[209,'swim past the ferry'],[210,'swim past the sails'],
  [212,'miss the first keg and divert the next one'],
  [214,'dodge volleys without cover'],[215,'return from the locked door for the pirate key'],
  [217,'hook the lantern from the last ladder without riding a spar']
])test('Alternate Island route · '+route,t=>play(t,id,{alternate:true}));

test('missing the second switch leaves the player on the deck and returning rearms the keg',t=>{
  const g=new Game(undefined,storyChapter(216,['roll']).level);
  t.after(()=>g.dispose());
  g.requestStance('roll');
  for(let i=0;i<550 && !g.island.missedSwitch;i++) {
    if(g.grounded && !g.landings && g.player.translation().x>=19)g.jump();
    g.step(g.landings && g.player.translation().x>49?0:1);
    if(g.landings)g.requestStance('stand');
  }
  assert.ok(g.island.missedSwitch && g.grounded);
  assert.equal(g.respawns,0);
  assert.equal(g.landings,1);
  assert.ok(g.player.translation().x>49 && g.player.translation().x<60);
  for(let i=0;i<320;i++)g.step(0);
  assert.ok(g.island.missedSwitch);
  for(let i=0;i<160 && g.island.missedSwitch;i++)g.step(-1);
  assert.equal(g.island.barrel,39);
  g.requestStance('roll');
  for(let i=0;i<280 && !g.island.open;i++) {
    if(g.grounded && g.landings===1 && g.player.translation().x>=55)g.jump();
    g.step(g.landings===2 ? 0 : 1);
  }
  assert.equal(g.landings,2);
  assert.ok(g.island.open && !g.respawns);
});

test('the raft also fits under the fork if the rider stays near the center',t=>{
  const g=new Game(undefined,storyChapter(202).level);
  t.after(()=>g.dispose());
  for(let i=0;i<1500 && !g.island.open;i++) {
    const dock=g.player.translation().x<16.58;
    g.step(dock ? 1 : 0,{vertical:dock ? 0 : -1});
  }
  assert.equal(g.island.stage,0);
  assert.ok(g.island.open && !g.respawns);
});

test('Raft Channel returns an abandoned raft and allows jumping clear of the waterfall',t=>{
  const chapter=storyChapter(202,maps.find(m=>m.id===202).gear);
  const g=new Game(undefined,chapter.level),s=g.island,boat=s.pads[0];
  t.after(()=>g.dispose());
  const dock=boat.x;
  assert.ok(Math.abs(g.player.translation().y-g.footOffset-boat.y)<.04);
  for(let i=0;i<80;i++)g.step(1);
  assert.ok(g.inWater && !s.open);
  for(let i=0;i<90;i++)g.step(0);
  assert.equal(boat.x,dock);
  // Climb out, board again, and bail out once the raft has tipped.
  for(let i=0;i<240 && g.player.translation().y<40.85;i++)
    g.step(g.player.translation().x>16.2?-1:0,{vertical:1});
  assert.ok(g.player.translation().y>40.8);
  for(let i=0;i<1200 && s.plunge!=='fall';i++)
    g.step(g.player.translation().x<17.15?1:0,{vertical:g.player.translation().x<17.15?0:-1});
  assert.equal(s.plunge,'fall');
  for(let i=0;i<20;i++)g.step(0);
  g.jump();g.step(0);
  assert.ok(g.jumped && !g.grounded);
  // Jump straight up so the raft carries on without us.
  for(let i=0;i<120 && !g.inWater;i++)g.step(0);
  assert.ok(g.inWater);
  for(let i=0;i<550 && !atStoryPortal(chapter,g.player.translation());i++) {
    g.step(1,{vertical:1});
  }
  assert.ok(s.open && !g.respawns && atStoryPortal(chapter,g.player.translation()));
});

test('Powder Beach still opens if the gunner is killed before firing',t=>{
  const g=new Game(undefined,storyChapter(203,['pickaxe']).level);
  t.after(()=>g.dispose());
  g.monsters[0].hearts=0;
  for(let i=0;i<300 && !g.island.open;i++) {
    g.step(g.player.translation().x<22 ? 1 : 0);
    const target=g.digTarget(1,0,'pickaxe');
    if(target)g.dig(target.x,target.y,'pickaxe',{x:1,y:0});
  }
  assert.ok(g.island.open);
});
