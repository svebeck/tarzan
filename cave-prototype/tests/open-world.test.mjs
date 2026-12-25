import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game,STEP} from '../src/game.ts';
import {Cave,Material} from '../src/cave.ts';
import {CHUNK_SIZE} from '../src/contour.ts';
import {fluidRibbons} from '../src/fluid-surface.ts';
import {openWorld,locationAt,regions,keep} from '../src/open-world.ts';
import {camps} from '../src/exploration.ts';
import {postFoot} from '../src/woodlands.ts';
import {mineRoosts,mineSpider,mineHeart} from '../src/shovel-mine.ts';

await RAPIER.init();

test('the forest zipline post follows both sides of the dune down to the excavated floor',()=>{
  const {level}=openWorld(1479);
  const {width,solid}=level.layout;
  const {right:x,end:y}=level.ziplines.find(line=>line.right===247);
  const footing=()=>postFoot(solid,width,x,y);
  assert.equal(footing(),198);
  solid[x+197*width]=Material.Air;
  assert.equal(footing(),197);
  for(let row=194;row<197;row++)solid.fill(Material.Air,x-1+row*width,x+1+row*width);
  assert.equal(footing(),194);
  solid[x-1+195*width]=Material.Wood;
  assert.equal(footing(),196);
});

test('after clearing the mine, starter plugs, Echo shaft and Furnace entrance, all ladders and castle galleries connect to the surface',()=>{
  for(const seed of [0,1479,27456,0xffffffff]) {
    const {level,surface}=openWorld(seed);
    const {width,solid,water,lava}=level.layout;
    for(const x of [150,151]){
      assert.equal(solid[x+189*width],Material.Stone);
      solid[x+189*width]=Material.Air;
      assert.equal(solid[x+174*width],Material.Stone);
      solid[x+174*width]=Material.Air;
    }
    for(const x of [293,294]){
      assert.equal(solid[x+146*width],Material.Wood);
      solid[x+146*width]=Material.Air;
    }
    for(const x of [301,302,325,326]){
      assert.equal(solid[x+108*width],Material.Wood);
      solid[x+108*width]=Material.Air;
    }
    for(const x of [225,226]){
      assert.equal(solid[x+193*width],Material.Wood);
      solid[x+193*width]=Material.Air;
    }
    for(const hatch of level.ladders.filter(l=>l.x===155 || l.x===180 && l.top===135)){
      for(const x of [hatch.x-1,hatch.x])solid[x+(hatch.top-1)*width]=Material.Air;
    }
    // The new mine ladders are deliberately separated by soft seams.
    const soft=[Material.Dirt,Material.Clay,Material.Gravel,Material.Sand];
    for(let y=175;y<=193;y++)for(let x=107;x<260;x++){
      const i=x+y*width;
      if(soft.includes(solid[i]))solid[i]=Material.Air;
    }
    // The west burial passage is deliberately packed with loose sand.
    for(let x=324;x<329;x++)for(let y=178;y<180;y++){
      assert.equal(solid[x+y*width],Material.Sand);
      solid[x+y*width]=Material.Air;
    }
    // The west kiln ladder sits between the first two drill seams. Open
    // only the entrance, keeping the other seams and lower barrier intact.
    for(let x=117;x<119;x++)for(let y=26;y<28;y++){
      assert.equal(solid[x+y*width],Material.Tungsten);
      solid[x+y*width]=Material.Air;
    }
    // The lower Echo ladder is enclosed until a drill opens the shaft.
    for(let x=112;x<=113;x++)for(let y=149;y<=150;y++){
      assert.equal(solid[x+y*width],Material.Tungsten);
      solid[x+y*width]=Material.Air;
    }
    const visited=new Uint8Array(solid.length);
    const start=Math.floor(level.spawn.x)+Math.floor(level.spawn.y)*width;
    const todo=[start];
    visited[start]=1;
    while(todo.length) {
      const i=todo.pop();
      for(const j of [i-1,i+1,i-width,i+width]) {
        if(!visited[j] && !solid[j]) {visited[j]=1;todo.push(j);}
      }
    }
    function check(x,y) {
      assert.ok(visited[x+y*width],`unreachable at ${x},${y} in seed ${seed}`);
    }
    for(const {start,name} of regions) {
      const x=name==='Jungle' ? 422 : start+20;
      check(x,surface[x]+1);
      assert.equal(locationAt(surface,x,surface[x]+1),name);
    }
    for(const {x,bottom,top} of level.ladders) {
      for(let y=bottom;y<=top;y++) {
        // A drill plug can be approached from both directions.
        if(solid[x+y*width]===Material.Tungsten)continue;
        check(x-1,y);check(x,y);
      }
    }
    for(const y of [109,135,162]) {
      for(const x of [keep.left-2,keep.left+2,keep.right-2,keep.right+2]) check(x,y);
      assert.equal(locationAt(surface,keep.left+2,y),'Castle dungeons');
    }
    assert.ok(!solid.some((s,i)=>s && (water[i] || lava[i])));
  }
});

test('shovelling every soft cell still leaves only the mine route out of camp',()=>{
  for(const seed of [0,1479,27456,0xffffffff]){
    const {layout:{width,solid},spawn,pickups}=openWorld(seed).level;
    const soft=[Material.Air,Material.Grass,Material.Dirt,Material.Sand,Material.Snow,Material.Clay,Material.Gravel];
    const cell=({x,y})=>Math.floor(x)+width*Math.floor(y);
    // Overestimate reach: allow diagonal cuts and free movement up to
    // five tiles above the clearing. A normal jump rises just over three.
    const seen=new Set([cell(spawn)]);
    for(const i of seen)for(const d of [1,-1,width,-width,width-1,width+1,-width-1,-width+1]){
      const j=i+d;
      if(j>=199*width || seen.has(j) || !soft.includes(solid[j]))continue;
      const x=j%width;
      assert.ok(j>=175*width && x>=107 && x<259,`escape in seed ${seed} at ${x},${Math.floor(j/width)}`);
      if(j>=195*width)assert.ok(x>=135 && x<156);
      seen.add(j);
    }
    assert.ok(seen.has(cell({x:139,y:182})));
    assert.ok(!seen.has(cell(pickups.find(p=>p.kind==='pickaxe'))),'stone and door seal the tool room');
  }
});

test('the opening bluffs stop running jumps with the shovel on either side',()=>{
  for(const dir of [-1,1]){
    const game=new Game(1479,openWorld(1479).level);
    try{
      for(let f=0;f<50;f++)game.step(1);
      assert.ok(game.owned.has('shovel'));
      for(let f=0;f<320;f++){
        const {x}=game.player.translation();
        if(game.grounded && (dir>0 ? x>148 : x<139))game.jump();
        if(dir>0 ? x>155 : x<136){
          const t=game.digTarget(dir,0,'shovel',true);
          if(t)game.dig(t.x,t.y,'shovel',{x:dir,y:0},true);
        }
        game.step(dir);
        assert.ok(x>134 && x<156);
      }
      assert.ok(Math.abs(game.player.translation().x-(dir>0 ? 156 : 135))<1);
    }finally{game.dispose();}
  }
});

test('Expedition seeds have dry encounters across all three cave routes and the deep chambers',()=>{
  for(const seed of [1,128,1479,1731,2342]){
    const {level}=openWorld(seed);
    const {solid,width,water,lava,swamp}=level.layout;
    for(const y of [162,135,109]){
      const tier=level.patrols.filter(p=>Math.abs(p.y-y)<=6);
      for(const [left,right] of [[0,145],[145,287],[387,502],[502,640]]){
        assert.ok(tier.some(p=>p.x>=left && p.x<right),`empty gallery at ${left}/${y} in ${seed}`);
      }
    }
    const guards=level.patrols.filter(p=>p.caveTroll && p.y<180 || p.icy && p.kind==='spider');
    assert.ok(guards.some(p=>p.y<95) && guards.some(p=>p.y>150));
    for(const p of guards){
      assert.ok(!camps.some(c=>Math.abs(c.x-p.x)<6 && Math.abs(c.y-p.y)<5));
      for(let x=Math.floor(p.left);x<=Math.floor(p.right);x++){
        const i=p.y*width+x;
        assert.ok(solid[i-width] && !solid[i] && !solid[i+width] && !water[i] && !lava[i] && !swamp[i]);
      }
    }
    assert.ok(level.roosts.some(r=>r.roof<96 && r.kind==='bat'));
    for(const {roof,x} of level.roosts){
      const i=roof*width+Math.floor(x);
      assert.ok(solid[i] && !solid[i-width] && !water[i-width] && !lava[i-width]);
    }
  }
});

function fromMine(visit){
  const {level,surface}=openWorld(1479);
  const game=new Game(1479,level);
  try {
    let ticks=0,sandFell=false;
    // Resting at a fire renews the ambush, so track the actor across rests.
    const ambushes=mineRoosts.map(r=>game.monsters.find(m=>m.ceiling?.home.x===r.x && m.ceiling.home.roof===r.roof));
    const seen=new Set(),fought=new Set();
    function step(axis,input) {
      assert.ok(++ticks<25000,`route timed out at ${JSON.stringify(game.player.translation())}`);
      game.step(axis,input);
      for(const m of ambushes)if(m.ceiling?.phase==='dive' || m.ceiling?.phase==='lower')seen.add(m);
      if(game.cave.nearbySand>0)sandFell=true;
      assert.ok(!game.dead);
      return game.player.translation();
    }
    function place() {
      const {x,y}=game.player.translation();
      return locationAt(surface,x,y);
    }
    assert.equal(place(),'Forest');
    const advance=(n,axis=0,input)=>{for(let i=0;i<n;i++)step(axis,input);};
    assert.equal(game.owned.size,0);
    advance(180,1);
    assert.deepEqual([...game.owned],['shovel']);
    assert.equal(game.dig(151,189,'pickaxe'),false);
    const hopper=game.monsters.find(m=>m.kind==='spider' && m.arenaLeft===mineSpider.left);
    // Traverse the cuttings with normal collision, targeting and cooldowns.
    function digAcross(target,tool='shovel',jumps=[],swimLeft=0,swimRight=0){
      const dir=Math.sign(target-game.player.translation().x);
      for(let f=0;;f++){
        const {x,y}=game.player.translation();
        if((target-x)*dir<=.04)break;
        assert.ok(f<3800,`stuck at ${x} heading for ${target}`);
        if(game.grounded && jumps.some(a=>(x-a)*dir>=0 && (x-a)*dir<.7))game.jump();
        const foe=game.monsters.find(m=>m.hearts && (m.kind==='spider'||m.kind==='bat'||m.kind==='caveHopper') &&
          Math.abs(m.x-x)<1.55 && Math.abs(m.center.y-y)<1.2);
        if(foe){
          if(f%21===6){
            const hit=game.strikeMonster({x:foe.x-x,y:foe.center.y-y},tool,true);
            if(hit && !hit.monster.ceiling)fought.add(hit.monster);
          }
          step(0);
          continue;
        }
        if(f%18===7){
          for(const dy of tool==='shovel'?[0,.5,1,-.5]:[0]){
            const t=game.digTarget(dir,dy,tool,true);
            if(t && game.dig(t.x,t.y,tool,{x:dir,y:dy},true))break;
          }
        }
        step(dir,{swim:x>swimLeft && x<swimRight});
      }
    }
    digAcross(179.8);
    assert.ok(game.expedition.relics.has('map'));
    assert.ok(!game.owned.has('pickaxe'));
    advance(64,0,{vertical:-1});
    digAcross(154.1);
    advance(64,0,{vertical:-1});
    digAcross(256.9,'shovel',[],214,218);
    assert.ok(sandFell);
    assert.equal(hopper.hearts,0);
    assert.ok(game.expedition.relics.has(mineHeart.id));
    assert.equal(game.hearts,4);
    assert.equal(game.expedition.purse.coins,3);
    advance(126,0,{vertical:-1});
    digAcross(109.2,'shovel',[227.5,222.5],218,230);
    assert.ok(!game.owned.has('pickaxe'));
    assert.equal(seen.size,3);
    assert.ok([...fought].filter(m=>m.kind==='spider').length>=4,'both legs of the mine should have reachable ground spiders');
    assert.ok([...fought].some(m=>m.kind==='caveHopper'));
    assert.equal(game.expedition.purse.coins,6);
    assert.equal(game.cave.solid[151+174*game.cave.width],Material.Stone);
    advance(105,0,{vertical:1});
    digAcross(137.9);
    assert.ok(game.machinery.use(game),'pull the exposed handle');
    while(game.machinery.busy)step(0);
    digAcross(136.4);
    advance(15);
    for(let i=0;i<150 && game.player.translation().y>176;i++){
      if(i%18===0){
        const t=game.digTarget(0,-1,'shovel',true);
        if(t)game.dig(t.x,t.y,'shovel',{x:0,y:-1},true);
      }
      step(0);
    }
    assert.ok(game.player.translation().y<176,'drop to haul road');
    digAcross(151);
    for(let i=0;i<120 && game.player.translation().y<182.5;i++)step(0,{vertical:1});
    assert.ok(game.climbing);
    game.jump();
    advance(73,-1);
    assert.ok(game.owned.has('pickaxe'));
    assert.ok(ticks*STEP>=120 && ticks*STEP<=180,`mine took ${ticks*STEP}s`);
    while(game.player.translation().x<150.95)step(1);
    visit(game,step,advance,place);
  } finally { game.dispose(); }
}

function exitMine(game,advance){
  const climb=n=>advance(n,0,{vertical:1});
  advance(14);
  climb(144);
  for(let i=0;i<4;i++){
    const t=game.digTarget(0,1,'pickaxe',true);
    assert.ok(game.dig(t.x,t.y,'pickaxe',{x:0,y:1},true));
    climb(21);
  }
  climb(100);
}

function breakOut(game,step,dir){
  for(let f=0;f<500;f++){
    const {x}=game.player.translation();
    if(dir>0 ? x>161 : x<128)return;
    if((dir>0 ? x>155 : x<136) && f%18===7){
      const t=game.digTarget(dir,0,'pickaxe',true);
      if(t)game.dig(t.x,t.y,'pickaxe',{x:dir,y:0},true);
    }
    step(dir);
  }
  assert.fail('blocked at '+JSON.stringify(game.player.translation()));
}

test('cross both sinking logs, board the Black Gale, beat the captain and hook up to the return cable',()=>{
  fromMine((game,step,advance,place)=>{
    exitMine(game,advance);
    breakOut(game,step,-1);
    const pos=()=>game.player.translation();
    const logs=new Set();
    function west(to,jumps){
      for(let f=0;pos().x>to+.05;f++){
        assert.ok(f<1500,`stuck heading to ${to}`);
        if(game.grounded && jumps.some(x=>pos().x<=x && pos().x>x-.5))game.jump();
        const foe=game.monsters.find(m=>Math.abs(m.y-pos().y)<1.8 && !m.fish && !m.boss && m.hearts && pos().x>m.x && pos().x-m.x<1.6);
        if(foe && f%21===6)game.strikeMonster({x:-1,y:0},'pickaxe',true);
        step(foe ? 0 : -1);
        for(const log of game.driftwood)if(log.load>0)logs.add(log);
      }
    }
    west(68,[82.2]);
    west(40,[59.2,52.8,48.2]);
    assert.equal(logs.size,2);
    for(const log of logs)assert.equal(game.cave.waterSurfaceAt(log.x,187),189);
    assert.deepEqual(game.expedition.checkpoint,{x:41,y:191.9});
    west(30,[37.4]);
    advance(90,0,{vertical:1});
    assert.equal(game.ladder?.x,30);
    assert.ok(!game.activeBoss,'the captain waits until the player boards');
    assert.ok(!game.owned.has('grapple'));
    const captain=game.monsters.find(m=>m.boss==='captain');
    const boarding=game.simulationTime;
    let sawGuard=false;
    for(let f=0;f<3600 && captain.hearts;f++){
      const dx=captain.x-pos().x;
      if(captain.guarding)sawGuard=true;
      else if(f%21===6)game.strikeMonster({x:Math.sign(dx),y:0},'pickaxe',true);
      step(Math.abs(dx)>1.6 ? Math.sign(dx) : 0);
    }
    assert.ok(sawGuard && game.expedition.won.has('captain'));
    assert.ok(game.simulationTime-boarding>=30);
    while(Math.abs(pos().x-17)>.05)step(Math.sign(17-pos().x));
    advance(10);
    assert.ok(game.owned.has('grapple'));
    game.useGrapple({x:0,y:1});
    advance(120,0,{grappleReel:1});
    assert.ok(game.grapple.attached && pos().y>198);
    game.jump();
    for(let f=0;f<80 && pos().x<21.85;f++)step(1);
    assert.equal(place(),'Crow’s nest');
    advance(7,0,{vertical:1});
    assert.ok(game.zipline);
    for(let f=0;f<360 && game.zipline;f++)step(0,{vertical:1});
    advance(28);
    assert.ok(!game.zipline && game.grounded && pos().x>=65 && pos().x<71);
    assert.equal(game.respawns,0);
  });
});

test('climb the canopy from the mine, dodge the bear, earn Spin Jump and ride to the dunes',()=>{
  fromMine((game,step,advance,place)=>{
    const pos=()=>game.player.translation();
    const climb=n=>advance(n,0,{vertical:1});
    function cross(target,jumps=[],cut=false){
      for(let f=0;pos().x<target-.05;f++){
        assert.ok(f<400,`stuck heading to ${target}`);
        if(game.grounded && jumps.some(x=>pos().x>=x && pos().x<x+.6))game.jump();
        if(cut && f%18===6){
          const t=game.digTarget(1,0,'pickaxe',true);
          if(t)game.dig(t.x,t.y,'pickaxe',{x:1,y:0},true);
        }
        step(1);
      }
    }
    function ride(){
      climb(10);
      assert.ok(game.zipline);
      for(let f=0;f<230 && game.zipline;f++)climb(1);
      advance(25);
      assert.ok(!game.zipline && game.grounded);
    }
    exitMine(game,advance);
    breakOut(game,step,1);
    cross(162);
    climb(135);
    cross(171,[166.1]);
    climb(100);
    const bandit=game.monsters.find(m=>m.kind==='bandit');
    while(pos().x>150.05){
      if(bandit.hearts && pos().x-bandit.x<1.6){
        game.strikeMonster({x:-1,y:0},'pickaxe',true);
        advance(21);
      }else step(-1);
    }
    assert.equal(bandit.hearts,0);
    climb(140);
    assert.equal(place(),'Crown walk');
    cross(164,[157.2],true);
    ride();
    const e=game.expedition;
    assert.deepEqual(e.checkpoint,{x:180,y:214.9});
    const bear=game.activeBoss;
    assert.equal(bear?.boss,'bear');
    assert.ok(!game.owned.has('spin'));
    let lastJump=-300,dodges=0;
    for(let f=0;f<3600 && bear.hearts;f++){
      const dx=bear.x-pos().x,d=Math.abs(dx),front=dx*bear.facing<0;
      // Jump earlier when the bear turns around at close range.
      const launch=bear.rules.windup;
      if(front && bear.attackTime>launch-(d<4?.27:.04) && bear.attackTime<launch+bear.rush && d<8 && game.grounded && f-lastJump>55){
        game.jump();
        lastJump=f;
        dodges++;
      }
      if(!front && f%21===6)game.strikeMonster({x:Math.sign(dx),y:0},'pickaxe',true);
      step(front && d>7.5 || !front && d>1.7 || f-lastJump<16 ? Math.sign(dx) : 0);
    }
    assert.ok(dodges>=2 && e.won.has('bear'));
    for(let f=0;f<120 && pos().x>196.1;f++)step(-1);
    cross(196);
    advance(15);
    assert.ok(game.owned.has('spin'));
    cross(224,[204.85,215.95]);
    assert.ok(e.relics.has('heart1'));
    ride();
    assert.equal(place(),'Desert');
    assert.equal(game.hearts,5);
  });
});

test('walk from the forest, defeat the Spider Queen, roll back through the roots and reach the Sun King via the castle without warping',()=>{
  fromMine((game,step,advance,place)=>{
    advance(16);
    advance(105,0,{vertical:-1});
    for(let i=0;i<4;i++){
      const target=game.digTarget(0,-1,'pickaxe',true);
      assert.equal(target?.y,174);
      assert.ok(game.dig(target.x,target.y,'pickaxe',{x:0,y:-1},true));
      advance(21,0,{vertical:-1});
    }
    advance(190,0,{vertical:-1});
    assert.equal(place(),'Caves');
    // Side trip from the first mine gallery, without a warp or granted gear.
    function walkTo(target,mine=false){
      const dir=Math.sign(target-game.player.translation().x);
      for(let f=0;(target-game.player.translation().x)*dir>.06;f++){
        assert.ok(f<240,`stuck heading to ${target}`);
        if(mine && f%18===7){
          const t=game.digTarget(dir,0,'pickaxe',true);
          if(t)game.dig(t.x,t.y,'pickaxe',{x:dir,y:0},true);
        }
        step(dir);
      }
    }
    const e=game.expedition;
    walkTo(154.94);advance(20);
    for(let i=0;i<6;i++){
      const target=game.digTarget(0,-1,'pickaxe',true);
      assert.equal(game.cave.solid[target.x+target.y*game.cave.width],Material.Wood);
      assert.ok(game.dig(target.x,target.y,'pickaxe',{x:0,y:-1},true));
      advance(19,0,{vertical:-1});
    }
    advance(249,0,{vertical:-1});
    assert.equal(place(),'Silk Hollow');
    walkTo(141,true);
    advance(95,0,{vertical:-1});
    walkTo(149);
    assert.deepEqual(e.checkpoint,{x:145,y:147.9});
    advance(203,0,{vertical:-1});
    const queen=game.activeBoss;
    assert.equal(queen?.kind,'webSpider');
    for(let f=0;f<3600 && queen.hearts;f++){
      const dx=queen.x-game.player.translation().x;
      // Either tool can finish the fight if the Queen steals the other.
      if(!queen.guarding && f%21===6)game.strikeMonster({x:Math.sign(dx),y:0},game.owned.has('pickaxe')?'pickaxe':'shovel',true);
      step(Math.abs(dx)>1.9 ? Math.sign(dx) : 0);
    }
    assert.ok(e.won.has('webSpider'));
    walkTo(163);
    assert.ok(game.owned.has('roll') && game.owned.has('pickaxe') && !game.ballBoost);
    walkTo(185);
    advance(280,0,{vertical:1});
    walkTo(183);
    advance(10);
    game.requestStance('roll');
    walkTo(171);
    assert.ok(game.rolling && e.relics.has('amber'));
    advance(22);
    game.requestStance('stand');
    advance(12);
    walkTo(155,true);
    assert.equal(e.shortcuts.find(s=>s.id==='roots').door.lift,1);
    advance(160,0,{vertical:1});
    assert.equal(place(),'Caves');
    // Fight through the timberworks and castle approach.
    for(let i=0;game.player.translation().x<286;i++) {
      if(i%21===6)game.strikeMonster({x:1,y:0},'pickaxe',true);
      const {x}=game.player.translation();
      if(game.grounded && (x>178 && x<186 || x>206.2 && x<208 || x>260.5 && x<261.9)) game.jump();
      step(1);
    }
    assert.equal(place(),'Castle dungeons');
    assert.ok(game.player.translation().y>162);
    function ascendStairs(){
      walkTo(287);
      advance(84,0,{vertical:1});
      assert.ok(game.climbing && game.player.translation().y>167);
      while(step(1).x<314) {}
    }
    ascendStairs();
    assert.equal(place(),'Castle gate');
    while(step(-1).x>282) {}
    assert.equal(place(),'Castle dungeons');
    assert.equal(game.hearts,4);

    // Leave the underground gallery and enter the well just east of the drawbridge.
    ascendStairs();
    const pos=()=>game.player.translation();
    for(let i=0;pos().x<331.95;i++){
      if(i%21===6)game.strikeMonster({x:1,y:0},'pickaxe',true);
      step(1);
    }
    advance(177,0,{vertical:-1});
    for(let i=0;pos().x>321.05;i++){
      assert.ok(i<500,'sand passage');
      if(i%18===6){
        for(const y of [0,.5,1,-.5]){
          const t=game.digTarget(-1,y,'shovel',true);
          if(t && game.dig(t.x,t.y,'shovel',{x:-1,y},true))break;
        }
      }
      step(-1);
    }
    advance(82,0,{vertical:-1});
    walkTo(329);
    advance(16);
    assert.deepEqual(e.checkpoint,{x:329,y:173.9});
    game.requestStance('roll');
    walkTo(348);
    assert.ok(game.ballBoost && !game.activeBoss);
    game.jump();
    advance(55,1);
    assert.ok(pos().x>361 && pos().y>=175,'land across the gap');
    advance(10);
    game.requestStance('stand');
    advance(12);
    assert.ok(!game.activeBoss);
    for(const [x,y] of [[378,162],[374,135],[361,109]]){
      walkTo(x);advance(10);
      for(let f=0;pos().y>y+1;f++){
        assert.ok(f<420,JSON.stringify(pos()));
        step(0,{vertical:-1});
      }
      advance(10);
      if(y===135){
        const guard=game.monsters.find(m=>m.kind==='vampire' && m.x>350 && m.x<380);
        for(let i=0;i<420 && guard.hearts;i++){
          const d=guard.x-pos().x;
          if(i%21===5)game.strikeMonster({x:Math.sign(d),y:0},'pickaxe',true);
          step(Math.abs(d)<1.55?0:Math.sign(d));
        }
      }
    }
    walkTo(366.45);advance(3);
    advance(4,0,{vertical:1});
    assert.ok(game.zipline);
    for(let i=0;i<240 && game.zipline;i++)step(0,{vertical:1});
    advance(15);
    assert.ok(pos().x>385 && pos().y>86 && !game.zipline);
    walkTo(387);advance(12);
    advance(201,0,{vertical:-1});
    assert.equal(Math.floor(pos().y),71);
    for(const x of [380,372]){
      walkTo(x===380?386:377.9);game.jump();walkTo(x);advance(44);
      assert.equal(Math.floor(pos().y),71);
    }
    walkTo(367);advance(10);
    advance(170,0,{vertical:-1});
    walkTo(365);advance(12);
    assert.deepEqual(e.checkpoint,{x:365,y:59.9});
    assert.equal(place(),'Tomb of the Sun');
    walkTo(369);
    const king=game.activeBoss;
    assert.equal(king?.boss,'pharaoh');
    assert.ok(!game.owned.has('drill'));
    const summoned=new Set();
    for(let i=0;i<4200 && king.hearts;i++){
      const army=game.monsters.filter(m=>m.summoned && m.hearts);
      for(const m of army)summoned.add(m);
      if(king.hearts>king.rules.hearts*.75)assert.ok(summoned.size<=1);
      const foes=[king,...army].sort((a,b)=>Math.abs(a.x-pos().x)-Math.abs(b.x-pos().x));
      const nearest=foes[0];
      const dx=nearest.x-pos().x;
      const aim={x:Math.sign(dx),y:0};
      if(i%21===6 && !game.monsterTarget(aim,'pickaxe',true)?.monster.guarding)game.strikeMonster(aim,'pickaxe',true);
      if(game.grounded && foes.some(m=>m.attackTime>.32 && m.attackTime<.56 && Math.abs(m.x-pos().x)<3))game.jump();
      step(Math.abs(dx)>1.65 ? Math.sign(dx) : 0);
    }
    assert.equal(summoned.size,game.monsters.filter(m=>m.summoned).length);
    assert.ok(summoned.size>1 && e.won.has('pharaoh'));
    walkTo(375);
    advance(10);
    assert.ok(game.owned.has('drill'));
    walkTo(380);
    assert.equal(game.cave.solid[382+59*game.cave.width],Material.Tungsten);
    for(let f=0;pos().x<384;f++){
      assert.ok(f<600,JSON.stringify(pos()));
      step(1,{drill:true,drillAim:{x:1,y:0}});
    }
    walkTo(391);
    advance(570);
    assert.equal(Math.floor(pos().y),175);
    const snake=game.monsters.find(m=>m.kind==='snake');
    for(let i=0;pos().x>385.05 || snake.hearts && snake.y<178;i++){
      assert.ok(i<500,JSON.stringify([pos(),snake.x,snake.y,snake.hearts]));
      const dx=snake.x-pos().x;
      const fighting=snake.hearts>0 && snake.y<178 && Math.abs(dx)<1.9;
      if(fighting && i%21===5)game.strikeMonster({x:Math.sign(dx),y:-.4},'pickaxe',true);
      step(fighting ? 0 : Math.sign(385-pos().x));
    }
    walkTo(385);
    advance(266,0,{vertical:1});
    assert.equal(place(),'Jungle');
  });
});

test('streamed terrain keeps a bounded working set and rebuilds edited ground on return',()=>{
  const {level}=openWorld(1479);
  const cave=new Cave(1479,level.layout);
  cave.focus(level.spawn);
  const cell=141+193*cave.width;
  const id=Math.floor(141/CHUNK_SIZE)+Math.floor(193/CHUNK_SIZE)*Math.ceil((cave.width-1)/CHUNK_SIZE);
  const original=cave.chunks.get(id);
  assert.equal(cave.solid[cell],Material.Grass);
  assert.ok(cave.dig(141,193,141.5,194.8,'shovel'));
  assert.equal(cave.solid[cell],Material.Air);
  const edited=cave.chunks.get(id);
  assert.notDeepEqual(edited.edges,original.edges);
  cave.focus({x:152,y:194});
  assert.equal(cave.chunks.get(id),edited);
  for(let x=3;x<cave.width;x+=CHUNK_SIZE) {
    cave.focus({x,y:141});
    assert.ok(cave.chunks.size<=25);
    assert.ok(cave.right-cave.left+1<=5*CHUNK_SIZE);
    assert.ok(!cave.chunks.has(id));
  }
  cave.focus(level.spawn);
  assert.equal(cave.solid[cell],Material.Air);
  assert.deepEqual(cave.chunks.get(id).edges,edited.edges);
  assert.equal(level.layout.solid[cell],Material.Grass);
});

test('flooded tunnel ribbons stop safely at both edges of the active window',()=>{
  const width=140,height=8;
  const solid=new Uint8Array(width*height).fill(Material.Stone);
  const water=new Float32Array(solid.length);
  solid.fill(Material.Air,width*2,width*4);
  water.fill(1,width*2,width*4);
  const ribbons=fluidRibbons(water,solid,width,height,0,false,undefined,undefined,{left:32,right:111});
  assert.ok(ribbons.length>0);
  assert.ok(ribbons.every(r=>r.left.x>=31 && r.right.x<=113));
});

test('a remote lava death reloads the forest colliders before the player resumes',()=>{
  const {level}=openWorld(1479);
  const game=new Game(1479,level);
  try {
    const {lava,width}=game.cave;
    const i=lava.findIndex((amount,j)=>amount && j%width===279);
    assert.ok(i>=0);
    game.player.setTranslation({x:279.5,y:Math.floor(i/width)+.9},true);
    for(let n=0;n<240 && !game.respawns;n++) game.step(0);
    assert.equal(game.respawns,1);
    assert.equal(game.respawnReason,'lava');
    assert.ok(game.cave.left<level.spawn.x && game.cave.right>level.spawn.x);
    for(let n=0;n<40;n++) game.step(0);
    assert.ok(game.grounded);
    assert.ok(Math.abs(game.player.translation().y-level.spawn.y)<.5);
  } finally { game.dispose(); }
});

test('liquid outside the active strip waits, then resumes without loss',()=>{
  const {level}=openWorld(1479);
  const cave=new Cave(1479,level.layout);
  const i=601+241*cave.width;
  cave.water[i]=1;
  cave.focus(level.spawn);
  cave.flow();
  assert.equal(cave.water[i],1);
  cave.focus({x:600,y:234});
  const total=()=>cave.water.reduce((a,b)=>a+b,0);
  const before=total();
  for(let n=0;n<7;n++) cave.flow();
  assert.equal(cave.water[i],0);
  assert.ok(Math.abs(total()-before)<.001);
});
function fromForestToBridge(visit) {
  const {level,surface}=openWorld(1479);
  // Return visit after the regional encounters.
  level.startingGear=['jet','spin','drill'];
  const game=new Game(1479,level);
  let ticks=0,sandFell=false;
  function step(axis,input) {
    assert.ok(++ticks<2200,'castle route timed out');
    game.step(axis,input);
    assert.ok(!game.dead);
    return game.player.translation();
  }
  const position=()=>game.player.translation();
  const place=()=>locationAt(surface,position().x,position().y);
  try {
    assert.ok(game.bridgeAngle< -1.5);
    let lowering=false;
    while(position().x<275.6) {
      const {x}=position();
      if(game.grounded && (x>147 && x<149 || x>170 && x<172 || x>195 && x<197 || x>249 && x<253)) game.jump();
      step(1,{jet:x>149 && x<159 || x>170 && x<179 || x>185 && x<187 || x>196 && x<199 || x>249 && x<254});
      if(game.bridgeAngle> -1.4 && game.bridgeAngle<-.1) lowering=true;
      if(x>267 && x<275) {
        assert.ok(game.grounded && position().y>192);
        assert.equal(game.bridgeAngle,0);
      }
    }
    assert.ok(lowering);
    assert.equal(game.hearts,3);
    visit(game,step,position,place);
  } finally { game.dispose(); }
}

test('cross the moving drawbridge and get past the first black knight to the throne',()=>{
  fromForestToBridge((game,step,position,place)=>{
    while(step(1).x<285.2) {}
    assert.equal(place(),'Castle gate');
    game.jump();
    while(position().x<301.1) {
      const {x}=position();
      if(game.grounded && x>293 && x<294) game.jump();
      step(1,{jet:x>294 && x<297});
    }
    for(let i=0;i<65;i++) step(0);
    assert.ok(game.grounded && position().y>202);
    assert.equal(place(),'Throne room');
    assert.equal(game.monsters.filter(m=>m.kind==='knight' && m.y>196 && m.hearts).length,2);
  });
});

test('switch back through the royal chambers to reach the battlements with ordinary jumps',()=>{
  fromForestToBridge((game,step,position,place)=>{
    while(step(1).x<285.2) {}
    game.jump();
    while(step(1).x<293.5) {}
    for(let i=0;i<12;i++) step(0);
    game.jump();
    while(step(-1).x>282) {}
    for(let i=0;i<10;i++) step(0);
    assert.equal(place(),'Royal chambers');
    assert.ok(game.grounded && position().y>206);
    game.jump();
    while(step(1).x<291) {}
    for(let i=0;i<40;i++) step(0);
    assert.equal(place(),'Battlements');
    assert.ok(game.grounded && position().y>212);
  });
});

test('drilling through the cracked gate floor exposes a climbable shortcut to the dungeons',()=>{
  fromForestToBridge((game,step,position,place)=>{
    while(step(1).x<280.7) {}
    const tile=281+191*game.cave.width;
    assert.equal(game.cave.solid[tile],Material.Stone);
    for(let i=0;i<24;i++) step(0,{drill:true,drillAim:{x:0,y:-1}});
    assert.equal(game.cave.solid[tile],Material.Air);
    for(let i=0;i<340;i++) step(0,{vertical:-1});
    assert.ok(position().y<163);
    assert.equal(place(),'Castle dungeons');
    assert.equal(game.hearts,3);
  });
});
