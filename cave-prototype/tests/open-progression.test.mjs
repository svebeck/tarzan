import {defeatGuardian,defeatLocksmith} from './defeat-guardian.mjs';
import {finishBoss} from './finish-boss.mjs';
import {mantleFor} from '../src/hero-armour.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {arenas,camps,treasures,mapAir} from '../src/exploration.ts';
import {portals,safeLanding} from '../src/relic-portals.ts';
import {Material} from '../src/cave.ts';
import {openWorld} from '../src/open-world.ts';
import {breach,lastFire,throneX} from '../src/abyss.ts';
import {tombRunes} from '../src/tomb.ts';
import {seals} from '../src/royal-seals.ts';
import {mineFire,mineGold,mineHeart,mineSpider,mineRoosts} from '../src/shovel-mine.ts';
import {raised} from '../src/world-depth.ts';

await RAPIER.init();
function play(name,run){
  test(name,()=>{
    const {game:g}=resumeWorld(1479);
    const step=(n=1,axis=0,input={})=>{for(let i=0;i<n;i++)g.step(axis,input);};
    const place=(x,y)=>{g.player.setTranslation({x,y},true);g.player.setLinvel({x:0,y:0},true);step();};
    try{run(g,g.expedition,step,place);}finally{g.dispose();}
  });
}

test('world generation keeps finds clear and the shafts open except the mining shelf, boarded hatches and five drill plugs',()=>{
  const plugs=new Map([[113,53],[463,53],[235,27],[449,28],[574,54]]);
  for(const seed of [0,1479,0xffffffff,...Array.from({length:50},(_,i)=>i*1171)]){
    const {level}=openWorld(seed);
    const {solid,width:w,lava}=level.layout;
    for(let x=148;x<187;x++){
      assert.ok(solid[x+134*w],`seed ${seed}, missing nest floor at ${x}`);
      assert.equal(lava[x+135*w],0,`seed ${seed}, lava in the nest at ${x}`);
    }
    for(const {x,y} of [...camps,...treasures,...arenas,...level.pickups]){
      const cell=Math.floor(x)+w*Math.floor(y);
      assert.equal(solid[cell],0,`seed ${seed}, ${x} ${y}`);
      assert.ok(solid[cell-w],`no support in seed ${seed}, ${x} ${y}`);
    }
    for(const {from:{x,y}} of portals){
      for(const col of [x-1,x]){
        assert.equal(solid[col+(y-1)*w],Material.Bedrock);
        for(let row=y;row<y+3;row++){
          const i=col+row*w;
          assert.equal(solid[i]+level.layout.lava[i]+level.layout.water[i],0,'unsafe arch at '+x+' seed '+seed);
        }
      }
      assert.ok(!arenas.some(a=>Math.abs(a.x-x)<=a.rx && y>=a.y-3 && y<=a.y+a.ry));
    }
    for(const ladder of level.ladders)for(let y=ladder.bottom;y<=ladder.top;y++)
      for(let x=ladder.x-1;x<=ladder.x;x++){
        if(ladder.x===151 && (y===189 || y===174)){
          assert.equal(solid[x+w*y],Material.Stone);
          continue;
        }
        if((ladder.x===302 || ladder.x===326) && y===108 || ladder.x===294 && y===146 || (ladder.x===155 || ladder.x===226 || ladder.x===180 && ladder.top===135) && y===ladder.top-1){
          assert.equal(solid[x+w*y],Material.Wood);
          continue;
        }
        const seal=plugs.get(ladder.x)+96;
        if(y===seal || y===seal+1){
          assert.equal(solid[x+w*y],Material.Tungsten);
          continue;
        }
        assert.equal(solid[x+w*y],0,`seed ${seed}, ladder ${x} ${y}`);
      }
  }
});

test('sideways input finishes only a clear last rung, never a blocked or mid-shaft exit',()=>{
  for(const kind of ['clear','blocked','middle']){
    const seed=1479,{level}=openWorld(seed);
    if(kind==='blocked'){
      const i=184+153*level.layout.width;
      level.layout.solid.fill(Material.Bedrock,i,i+2);
    }
    level.spawn={x:185,y:150.8};
    const g=new Game(seed,level);
    try{
      const p=()=>g.player.translation();
      for(let i=0;i<30 && p().y<(kind==='middle'?151:152.59);i++)g.step(0,{vertical:1});
      assert.ok(g.climbing);
      g.step(-1);
      assert.equal(g.climbing,kind==='clear');
      for(let i=0;i<21;i++)g.step(-1);
      if(kind==='clear')assert.ok(p().y>152.7 && p().x<184);
      else assert.ok(p().y<152.5);
    }finally{g.dispose();}
  }
});

test('a late swim stroke does not detach a straight climb out of Root Spring',()=>{
  const seed=1411295839,{level}=openWorld(seed);
  level.spawn={x:481,y:184};
  const g=new Game(seed,level);
  try{
    g.step(0,{vertical:1});
    assert.ok(g.inWater && g.climbing);
    g.jump();
    for(let i=0;i<242;i++)g.step(0,{vertical:1,stroke:true});
    assert.ok(g.player.translation().y>202 && g.climbing);
    g.jump();
    g.step(-1,{vertical:1});
    assert.ok(!g.climbing);
  }finally{g.dispose();}
});

play('digging down beside the starting ladder cannot drop the player behind the camp bolt',(g,e,step)=>{
  const gate=e.shortcuts.find(s=>s.id==='camp').door;
  for(let i=0;i<140 && g.player.translation().x<148.24;i++)step(1,1);
  step(20);
  assert.ok(g.owned.has('shovel'));
  assert.equal(Math.floor(g.player.translation().x),148);
  const t=g.digTarget(0,-1,'shovel',true);
  if(t)g.dig(t.x,t.y,'shovel',{x:0,y:-1},true);
  step(100);
  assert.ok(g.player.translation().y>194);
  assert.equal(gate.unlocked,false);
  step(60,1);
  assert.ok(g.player.translation().x>gate.x && g.player.translation().y<192);
  assert.equal(gate.unlocked,false);
});

test('upgrading a dug-out camp seals the door frame but preserves other excavations',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,15).level);
  let save;
  try{
    old.cave.change(148,193,Material.Air);
    old.cave.change(152,190,Material.Air);
    save=snapshot(old,seed,0,'hands');
    save.version=15;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const {width,solid}=game.cave;
    for(const x of [148,149])for(const y of [188,189,193])
      assert.equal(solid[x+width*y],Material.Bedrock);
    assert.equal(solid[152+width*190],Material.Air);
  }finally{game.dispose();}
});

test('older expeditions keep their shovel and excavations when the rocky clearing is added',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,17).level);
  let save;
  try{
    old.owned.add('shovel');
    old.cave.change(152,190,Material.Air);
    save=snapshot(old,seed,0,'shovel');
    save.version=17;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const {width,solid}=game.cave;
    assert.ok(game.owned.has('shovel') && !game.owned.has('pickaxe'));
    for(const x of [134,156])assert.equal(solid[x+width*194],Material.Bedrock);
    assert.equal(solid[152+width*190],Material.Air);
  }finally{game.dispose();}
});

test('upgrading the ladder towers restores thick walls without refilling the dug gate shortcut',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,16).level);
  let save;
  try{
    old.cave.change(281,191,Material.Air);
    save=snapshot(old,seed,0,'hands');
    save.version=16;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const {width,solid}=game.cave;
    for(const x of [277,278,279,322,323,324])for(let y=196;y<215;y++)
      assert.equal(solid[x+width*y],Material.Foundation);
    assert.equal(solid[281+width*191],Material.Air);
    assert.equal(solid[284+width*205],Material.Foundation);
    assert.equal(solid[284+width*206],Material.Air);
  }finally{game.dispose();}
});

play('forward shovel swings reveal the journal but leave the pickaxe behind stone',(g,e,step)=>{
  step(180,1);
  assert.ok(e.chart[141+194*640]);
  assert.equal(e.chart[320+135*640],0);
  assert.ok(!e.relics.has('map'));
  for(let n=0;n<4;n++){
    const t=g.digTarget(1,0,'shovel');
    assert.ok(t);assert.ok(g.dig(t.x,t.y,'shovel'));
    step(28,1);
  }
  step(36,1);
  assert.ok(e.relics.has('map') && !g.owned.has('pickaxe'));
  assert.equal(e.chart[152+190*640],mapAir);
  assert.equal(g.hearts,3);
});

play('camp and death reset patrols while new tools and heart containers persist',(g,e,step,place)=>{
  const tool=kind=>g.pickups.find(p=>p.kind===kind);
  const spider=g.monsters.find(m=>m.kind==='spider' && m.arenaLeft===mineSpider.left);
  const bat=g.monsters.find(m=>m.kind==='bat' && m.x===mineRoosts[0].x);
  const kill=m=>{m.hearts=1;assert.ok(g.damageMonster(m,1,'shovel'));assert.equal(m.hearts,0);};
  const collect=p=>place(p.x,p.y);
  collect(tool('shovel'));
  kill(spider);
  place(mineFire.x,raised(mineFire).y+.8);
  assert.equal(spider.hearts,spider.rules.hearts);
  kill(bat);
  place(150.7,182.8);
  assert.ok(!g.owned.has('pickaxe'));
  place(138.5,182.8);
  step(12,1);
  assert.ok(g.machinery.use(g));
  while(g.machinery.busy)step();
  collect(tool('pickaxe'));
  collect(raised(mineHeart));
  for(const [,x,y] of mineGold)place(x,y+.8);
  step(15);
  assert.equal(e.purse.coins,6);
  e.purse.active='frog';e.purse.remaining=30;
  const save=()=>structuredClone(snapshot(g,1479,123,'pickaxe'));
  const check=r=>{
    assert.deepEqual([...r.owned],['shovel','pickaxe']);
    assert.equal(r.maxHearts,4);
    assert.equal(r.hearts,4);
    assert.equal(r.expedition.purse.coins,3);
    assert.equal(r.expedition.purse.lost.coins,3);
    assert.equal(r.expedition.purse.taken.size,2);
    assert.equal(r.brew,undefined);
    const restored=r.monsters[g.monsters.indexOf(bat)];
    assert.equal(restored.hearts,restored.rules.hearts);
    assert.equal(restored.ceiling.phase,'rest');
  };
  g.takeDamage(4,'bite');
  const {game:duringDeath}=resumeWorld(1479,save());
  try{check(duringDeath);}finally{duringDeath.dispose();}
  for(let i=0;i<60 && g.dead;i++)step();
  check(g);
  const {x,y}=e.purse.lost;
  place(x,y+.8);step();
  assert.equal(e.purse.coins,6);
  assert.equal(e.purse.lost,undefined);
});

play('nest passages stop crouching miners and an unclaimed Ball survives death and Continue',(g,e,step,place)=>{
  place(173,135.8);
  step(10);
  step(100,1,{vertical:-1});
  assert.ok(g.crouching && g.player.translation().x<176.3,JSON.stringify([g.crouching,g.player.translation()]));
  const [queen,arena]=[...e.bosses].find(([,a])=>a.id==='webSpider');
  queen.setSummoned(false);
  e.victory(g,arena);
  g.respawn('fall');
  const r=resumeWorld(1479,snapshot(g,1479,0,'hands')).game;
  try {
    assert.ok(!r.owned.has('roll'));
    r.player.setTranslation({x:163,y:135.8},true);
    for(let i=0;i<10;i++)r.step(0);
    assert.ok(!r.owned.has('roll'));
    assert.equal(r.openGuardianChest().item,'roll');
    assert.ok(r.owned.has('roll'));
    const after=resumeWorld(1479,snapshot(r,1479,0,'hands')).game;
    try{assert.ok(after.owned.has('roll'));}finally{after.dispose();}
  }finally{r.dispose();}
});

for(const [id,reward] of [['bear','bearskin'],['webSpider','roll']]){
  play(id+' keeps its prize in the chest through the finale and reload',(g,e,step,place)=>{
    const [boss,a]=[...e.bosses].find(([,a])=>a.id===id);
    const visible=()=>id==='bear' ? e.available('bearskin') : g.pickups.some(p=>p.kind===reward);
    const collected=()=>e.relics.has(reward) || g.owned.has(reward);
    // Keep the live boss's contact box off the pedestal.
    boss.x=a.x+3;
    place(a.x,a.y+.8);
    assert.ok(Math.abs(g.player.translation().x-a.x)<.1);
    boss.hearts=.5;
    assert.ok(g.damageMonster(boss,boss.facing,'pickaxe'));
    const pos=g.player.translation(),coins=e.purse.coins;
    assert.ok(g.bossEnding && !visible());
    step(140,1,{drill:true});
    assert.deepEqual(g.player.translation(),pos);
    assert.ok(!boss.visible && !visible() && !collected() && !e.won.has(id));
    assert.equal(e.purse.coins,coins);
    step(12);
    assert.ok(!g.bossEnding && g.rewardReveal && !visible() && !collected());
    assert.ok(!g.openGuardianChest());
    assert.ok(e.won.has(id) && e.purse.coins>coins);
    const restored=resumeWorld(1479,structuredClone(snapshot(g,1479,0,'hands'))).game;
    try{
      assert.ok(!restored.bossEnding && !restored.rewardReveal);
      restored.player.setTranslation({x:a.x,y:a.y+.8},true);
      assert.equal(restored.openGuardianChest().item,reward);
    }finally{restored.dispose();}
    step(24);
    assert.ok(!collected());
    assert.equal(g.openGuardianChest().item,reward);
    assert.ok(collected());
    assert.equal(e.bearskin,id==='bear' ? 1 : 0);
  });
}

play('Bearskin takes a hit before tonic, ignores falls, and recharges only at a camp',(g,e,step,place)=>{
  const [bear,arena]=[...e.bosses].find(([,a])=>a.id==='bear');
  bear.setSummoned(false);
  e.victory(g,arena);
  assert.equal(e.bearskin,0);
  assert.equal(mantleFor(e),'none');
  place(arena.x,arena.y+.8);
  assert.equal(e.bearskin,0);
  place(arena.x+2,arena.y+.8);
  assert.ok(g.openGuardianChest());
  assert.equal(e.bearskin,1);
  assert.equal(mantleFor(e),'charged');
  assert.ok(!g.owned.has('spin'));
  assert.equal(g.maxHearts,4);
  g.takeDamage(1,'fall');
  assert.equal(g.hearts,3);
  assert.equal(e.bearskin,1);
  e.purse.bonus=2;
  g.takeDamage(1,'bite');
  assert.equal(g.hearts,3);
  assert.equal(e.purse.bonus,2);
  assert.equal(e.bearskin,0);
  const r=resumeWorld(1479,snapshot(g,1479,0,'hands')).game;
  try{
    assert.equal(r.expedition.bearskin,0);
    assert.equal(mantleFor(r.expedition),'spent');
  }finally{r.dispose();}
  place(mineFire.x,raised(mineFire).y+.8);
  assert.equal(e.bearskin,1);
  assert.equal(mantleFor(e),'charged');
  g.respawn('fall');
  assert.equal(bear.hearts,0);
  assert.equal(e.sealCount,1);
  assert.equal(e.bearskin,1);
});

play('a fall drops gold on dry ground, another death replaces it even with zero to drop',(g,e,step,place)=>{
  const {purse}=e;
  purse.coins=7;
  place(146,194.8);step(20);
  place(170,-3);
  assert.equal(g.respawns,1);
  assert.equal(purse.coins,4);
  assert.equal(purse.lost.coins,3);
  assert.ok(Math.abs(purse.lost.x-146)<=.5 && purse.lost.y===194);
  place(143,194.8);step(20);
  g.takeDamage(3,'lava',.8);
  assert.equal(purse.coins,2);
  assert.equal(purse.lost.coins,2);
  assert.ok(Math.abs(purse.lost.x-143)<=.5);
  for(let i=0;i<180 && g.dead;i++)step();
  assert.equal(purse.coins,2);
  purse.coins=1;
  g.respawn('fall');
  assert.equal(purse.coins,1);
  assert.equal(purse.lost,undefined);
});

play('opening mine rewards and the lost pack survive Continue without paying out twice',(g,e,step,place)=>{
  step(180,1);
  for(const [,x,y] of mineGold)place(x,y+.8);
  assert.equal(e.newReward,undefined);
  place(mineHeart.x,raised(mineHeart).y);
  assert.equal(e.newReward.id,mineHeart.id);
  e.newReward=undefined;
  step();
  assert.equal(e.newReward,undefined);
  place(mineFire.x,raised(mineFire).y+.8);
  assert.equal(e.checkpoint.x,mineFire.x);
  const spider=g.monsters.find(m=>m.kind==='spider' && m.arenaLeft===mineSpider.left);
  place(spider.x,spider.y+.8);
  for(let i=0;i<800 && !g.respawns;i++)step(1,Math.sign(spider.x-g.player.translation().x));
  assert.equal(g.respawns,1);
  assert.equal(g.hearts,4);
  assert.equal(e.purse.coins,3);
  const {game:r}=resumeWorld(1479,structuredClone(snapshot(g,1479,50,'shovel')));
  try{
    assert.equal(r.hearts,4);
    assert.equal(r.expedition.newReward,undefined);
    assert.equal(r.player.translation().x,mineFire.x);
    assert.ok(!r.expedition.available(mineHeart.id));
    const pack=r.expedition.purse.lost;
    assert.deepEqual(pack,e.purse.lost);
    r.player.setTranslation({x:pack.x,y:pack.y+.8},true);
    r.step(0);
    assert.equal(r.expedition.purse.lost,undefined);
    for(const [,x,y] of mineGold){
      r.player.setTranslation({x,y:y+.8},true);
      r.step(0);
    }
    assert.equal(r.expedition.purse.coins,6);
  }finally{r.dispose();}
});

play('upper castle knights brace against a second shovel hit and counter the third',(g,e,step,place)=>{
  const knight=g.monsters.find(m=>m.kind==='knight' && m.y===200);
  g.owned.add('shovel');
  place(knight.x-1.3,knight.y+.8);
  const swing=()=>g.strikeMonster({x:1,y:0},'shovel',true);
  assert.equal(knight.hearts,12);
  assert.equal(swing()?.monster,knight);
  step(21);
  assert.ok(knight.guarding);
  assert.equal(swing()?.monster,knight);
  assert.equal(knight.hearts,10.5);
  assert.ok(knight.blockFlash && knight.countering);
  step(21);
  assert.equal(swing(),null);
  assert.equal(knight.hearts,10.5);
});

play('tool upgrades shorten fights without scaling up the enemy',(g,e,step,place)=>{
  const knight=g.monsters.find(m=>m.kind==='knight' && m.y===200);
  place(knight.x-1.3,knight.y+.8);
  for(const [weapon,relic,base,boost] of [['shovel','spade',1,2.5],['pickaxe','hammer',1.5,3],['drill','cooler',1.5,3.5]]){
    g.owned.add(weapon);
    for(const damage of [base,boost]){
      knight.resetBoss();
      assert.equal(knight.rules.hearts,12);
      assert.equal(g.strikeMonster({x:1,y:0},weapon,true)?.monster,knight);
      assert.equal(knight.hearts,knight.rules.hearts-damage);
      e.relics.add(relic);
    }
  }
  g.owned.add('grapple');
  for(const damage of [.5,1.5]){
    knight.resetBoss();
    g.useGrapple({x:1,y:0});
    step(6);
    assert.equal(knight.hearts,knight.rules.hearts-damage);
    e.relics.add('cable');
  }
});

play('Expedition health follows encounter difficulty and survives sabre stance changes',(g,e)=>{
  const hp=id=>g.monsters.find(m=>m.kind===id && !m.boss && !m.king).hearts;
  assert.ok(hp('wolf')<hp('swordsman') && hp('swordsman')<hp('axeman') && hp('axeman')<hp('knight'));
  assert.ok(g.monsters.some(m=>m.kind==='knight' && !m.king && m.y===13 && m.hearts>hp('knight')));
  const bosses=Object.fromEntries([...e.bosses].map(([m,a])=>[a.id,m]));
  const order=['webSpider','bear','captain','pharaoh','serpent','yeti','wizard','king','demon'];
  for(let i=1;i<order.length;i++)assert.ok(bosses[order[i]].hearts>bosses[order[i-1]].hearts);
  const captain=bosses.captain;
  captain.beginAttack(1,true);
  assert.equal(captain.sabre.move,'stab');
  assert.equal(captain.rules.hearts,48);
  captain.resetBoss();
  assert.equal(captain.hearts,48);
  assert.ok(g.monsters.filter(m=>m.summoned).every(m=>m.hearts===0));
});

play('the demon commits to the telegraphed side for every shot of a volley',(g,e)=>{
  const a=e.abyss,m=a.demon;
  for(const angry of [false,true]){
    m.hearts=m.rules.hearts*(angry?.5:1);
    a.round=1;
    const shots=new Set();
    for(let i=0;i<120;i++){
      const side=i<22?1:-1;
      a.fight(m,{x:m.x+side*5,y:3.8},3,1/60);
      if(i===21){
        assert.ok(a.aim.x>m.x && !a.bolts.length);
        // Taking damage once aimed cannot add another burst mid-volley.
        m.hearts=m.rules.hearts*.4;
      }
      for(const bolt of a.bolts){
        assert.ok(bolt.vx>0);
        shots.add(bolt);
      }
    }
    assert.equal(shots.size,angry?9:6);
    a.clear();
    assert.ok(!a.aim && !a.bolts.length);
  }
});

play('all ten arenas have local fights, reset on retreat and pay out once',(g,e,step,place)=>{
  e.relics.add('orchidHeart');
  assert.equal(e.bosses.size,10);
  for(const [boss,a] of e.bosses){
    place(a.x-3,a.y+.9);
    assert.equal(g.activeBoss,boss,a.id);
    boss.hearts=.5;
    place(141.5,195);
    assert.equal(g.activeBoss,undefined);
    assert.equal(boss.hearts,boss.rules.hearts);
    place(a.x-3,a.y+.9);
    boss.hearts=0;step(2);
    assert.ok(e.won.has(a.id));
    assert.ok(!g.activeBoss);
    const hp=g.maxHearts;
    if(a.id==='king'){
      assert.ok(e.abyss.busy && !e.available('crown'));
      step(530);
      assert.ok(!e.abyss.busy);
    }
    place(a.x+2,a.y+.8);
    assert.equal(g.maxHearts,hp);
    assert.ok(g.openGuardianChest(),a.id);
    assert.equal(g.maxHearts,hp+1);
    assert.ok(!g.openGuardianChest());
    if(a.id==='king')continue;
    const relic=treasures.find(t=>t.id===a.reward);
    place(relic?.x ?? a.x,relic?.y ?? a.y+.8);
    if(a.id==='bear')assert.equal(e.bearskin,1);
    else assert.ok(e.relics.has(a.reward) || g.owned.has(a.reward),a.id);
    place(141.5,195);
    assert.equal(boss.hearts,0);
  }
  assert.equal(g.maxOxygen,24);
  assert.equal(new Set(g.pickups.map(p=>p.kind)).size,g.pickups.length);
});

play('the low tomb drain blocks a standing miner and admits a ball',(g,e,step,place)=>{
  place(332,174);step(60,1);
  assert.ok(g.player.translation().x<333);
  g.owned.add('roll');g.requestStance('roll');step(25,1);
  assert.ok(g.rolling && !g.ballBoost);
  step(58,1);
  assert.ok(g.player.translation().x>342);
  assert.ok(g.owned.has('ballBoost') && g.ballBoost);
  assert.ok(!g.activeBoss,'the first boost runs outside the throne room');
});

function shovelTo(g,step,x){
  const dir=Math.sign(x-g.player.translation().x);
  for(let i=0;(x-g.player.translation().x)*dir>.05;i++){
    assert.ok(i<500,'blocked digging to '+x);
    if(i%18===6){
      for(const y of [0,.5,1,-.5]){
        const t=g.digTarget(dir,y,'shovel',true);
        if(t && g.dig(t.x,t.y,'shovel',{x:dir,y},true))break;
      }
    }
    step(1,dir);
  }
}

play('missing the boosted jump leaves a dry channel and a shovel route to the descent',(g,e,step,place)=>{
  g.owned.add('roll');
  g.owned.add('shovel');
  place(329,173.9);
  step(9);
  g.requestStance('roll');
  for(let i=0;g.player.translation().x<348.95;i++){
    assert.ok(i<200);
    step(1,1);
  }
  step(45,1);
  g.requestStance('stand');
  step(22);
  assert.equal(Math.floor(g.player.translation().y),170);
  assert.ok(!g.activeBoss && g.ballBoost);
  shovelTo(g,step,367);
  step(88,0,{vertical:1});
  assert.equal(Math.floor(g.player.translation().y),175);
  assert.equal(g.hearts,3);
  assert.equal(g.respawns,0);
  step(18,1);
  assert.ok(!g.activeBoss);
  assert.ok(g.ladders.some(l=>l.x===378 && l.top===175 && l.bottom===162));
});

play('excavating the dune reaches the causeway without Ball Roll',(g,e,step,place)=>{
  g.owned.add('pickaxe');
  g.owned.add('shovel');
  place(352.5,196.9);
  step(9);
  const guard=g.monsters.find(m=>m.kind==='mummy' && !m.boss && m.x>340 && m.x<360);
  for(let i=0;i<300 && guard.hearts;i++){
    if(i%21===1)g.strikeMonster({x:Math.sign(guard.x-g.player.translation().x),y:0},'pickaxe',true);
    step();
  }
  assert.equal(guard.hearts,0);
  for(let x=352;x>=346 && g.player.translation().y>178;x--){
    if(x<352){
      shovelTo(g,step,x);
      step(12);
    }
    for(let i=0;i<20;i++){
      const t=g.digTarget(0,-1,'shovel',true);
      step(t && g.dig(t.x,t.y,'shovel',{x:0,y:-1},true) ? 21 : 10);
    }
  }
  assert.equal(Math.floor(g.player.translation().y),173);
  assert.ok(!g.owned.has('roll') && !g.activeBoss);
  shovelTo(g,step,367);
  step(88,0,{vertical:1});
  assert.equal(Math.floor(g.player.translation().y),175);
  assert.equal(g.respawns,0);
});

play('the west ladders reach the tomb fire without gear and the roof does not wake the army',(g,e,step,place)=>{
  place(359,109.8);
  const pos=()=>g.player.translation();
  const walk=x=>{
    for(let i=0;pos().x<x-.06;i++){
      assert.ok(i<120);
      step(1,1);
    }
    step(10);
  };
  for(const [x,y] of [[359,95],[362,71]]){
    walk(x);
    step(340,0,{vertical:-1});
    assert.equal(Math.floor(pos().y),y);
  }
  walk(363);
  g.jump();walk(367);step(45);
  step(170,0,{vertical:-1});
  step(18,-1);
  assert.deepEqual(e.checkpoint,{x:365,y:59.9});
  assert.equal(g.respawns,0);
  assert.equal(g.owned.size,0);
  place(375,67.8);
  step(90);
  assert.ok(!g.activeBoss && !e.won.has('pharaoh'));
  const restored=resumeWorld(1479,structuredClone(snapshot(g,1479,100,'hands'))).game;
  try{
    assert.equal(restored.player.translation().x,365);
    assert.equal(Math.floor(restored.player.translation().y),59);
    assert.ok(!restored.activeBoss);
    for(let f=0;f<50;f++)restored.step(1);
    assert.equal(restored.activeBoss?.boss,'pharaoh');
  }finally{restored.dispose();}
});

test('a v20 save opens the new descent while retaining its camp and earned drill',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,20).level);
  let save;
  try{
    old.expedition.resumeCamp(camps.findIndex(c=>c.x===329 && c.y===173));
    old.expedition.won.add('pharaoh');
    old.owned.add('drill');
    old.cave.change(382,175,Material.Air);
    save=structuredClone({...snapshot(old,seed,110,'drill'),version:20});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.deepEqual(game.expedition.checkpoint,{x:329,y:173.9});
    assert.equal(game.cave.solid[382+175*640],Material.Air);
    assert.equal(game.cave.solid[378+174*640],Material.Air);
    assert.equal(game.cave.solid[382+59*640],Material.Tungsten);
    assert.ok(game.owned.has('drill') && game.expedition.won.has('pharaoh'));
    const king=game.monsters.find(m=>m.boss==='pharaoh');
    assert.equal(king.y,59);
    assert.equal(king.hearts,0);
  }finally{game.dispose();}
});

test('a v7 save retains the Pharaoh victory and excavations when the tomb expands',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,7).level);
  let data;
  try{
    old.cave.change(149,86,Material.Air);
    old.owned.add('drill');
    old.expedition.won.add('pharaoh');
    data=structuredClone({...snapshot(old,seed,140,'drill'),version:7});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.cave.solid[149+182*640],Material.Air);
    assert.equal(game.cave.solid[382+175*640],Material.Tungsten);
    assert.ok(game.owned.has('drill') && game.expedition.won.has('pharaoh'));
    game.player.setTranslation({x:375,y:175.9},true);
    game.step(0);
    assert.ok(!game.activeBoss);
  }finally{game.dispose();}
});

play('only a boosted ball converts speed into extra jump height, even with spin jump',(g,e,step,place)=>{
  g.owned.add('roll');g.owned.add('spin');
  function launch(){
    place(138.5,194.8);g.requestStance('roll');step(45,1);
    assert.ok(g.rolling && g.player.linvel().x>16);
    const start=g.player.translation().y;
    g.jump();step(1,1);
    assert.ok(g.jumped);
    step(24,1);
    return g.player.translation().y-start;
  }
  const ordinary=launch();
  assert.ok(ordinary>1 && ordinary<2);
  place(338.5,173.5);
  assert.ok(g.ballBoost);
  assert.ok(launch()>ordinary+1.5);
  const resumed=resumeWorld(1479,structuredClone(snapshot(g,1479,42,'hands'))).game;
  try {assert.ok(resumed.ballBoost);} finally {resumed.dispose();}
});

play('finding boost first does not grant ball form',(g,e,step,place)=>{
  g.owned.add('ballBoost');
  g.requestStance('roll');step(10,1,{roll:true});
  assert.ok(!g.rolling && !g.ballBoost);
  g.owned.add('roll');g.requestStance('roll');step();
  assert.ok(g.rolling && g.ballBoost);
});

play('from the sled bearing to the crown via the hidden stair chapel and bell shaft',(g,e,step,place)=>{
  // Return visit after the summit. Use the actual portal, with no repositioning
  // or encounter state changes once we arrive at the bearing.
  for(const id of ['pickaxe','shovel','roll','spin','jet','grapple','drill'])g.owned.add(id);
  for(const s of seals)e.won.add(s.id);
  // This return trip starts after the three underground branches.
  e.relics.add('glider').add('thermo').add('heart1').add('heart3').add('heart8').add('hammer').add('twin');
  for(const rune of tombRunes)e.relics.add(rune.id);
  place(598,195.85);step(9);
  const pos=()=>g.player.translation();
  function walk(x,input={},strike=false){
    const dir=Math.sign(x-pos().x);
    for(let i=0;i<460 && (x-pos().x)*dir>.05;i++){
      if(strike && i%21===6)g.strikeMonster({x:dir,y:0},'pickaxe',true);
      step(1,dir,input);
    }
    assert.ok(Math.abs(pos().x-x)<.15,'walk to '+x+' from '+JSON.stringify(pos()));
  }
  assert.ok(e.relics.has('runner'));
  walk(601);step(344,0,{vertical:1});
  step(15,-1);
  g.requestStance('roll');step(18,-1);
  g.requestStance('stand');step(105,0,{vertical:1});
  walk(604);step(68);
  const glide={stroke:true};
  step(122,0,{jet:true});step(85,-1,glide);step(200,0,glide);
  assert.ok(e.discovered.has('sky') && !e.discovered.has('stair'));
  assert.equal(e.usePortal(g),undefined);
  assert.ok(g.crossPortal(e.usePortal(g)));step(10);
  const bolt=e.shortcuts.find(s=>s.id==='stair').door;
  assert.equal(bolt.lift,0);
  walk(295);step(63);
  assert.equal(bolt.lift,1);
  walk(282,glide);step(40);
  walk(301,{},true);step(105,0,glide);
  assert.equal(e.checkpoint.x,288);
  walk(293);step(105,0,glide);
  assert.ok(g.grounded && pos().y>147 && pos().y<148);
  walk(304);step(154,0,glide);
  const keeper=g.activeBoss;
  assert.equal(keeper?.guardian?.kind,'locksmith');
  const phases=defeatLocksmith(g,step);
  assert.ok(phases.has('drop') && phases.has('recall'));
  assert.ok(!e.won.has('wizard') && !g.hasKey);
  finishBoss(g);
  assert.ok(e.won.has('wizard'));
  walk(302);step(22);
  assert.equal(g.keysCarried,1);
  assert.ok(!g.keyDoor.unlocked);
  walk(311);step(350,0,{vertical:-1});
  walk(304);step(20);
  assert.equal(e.checkpoint.x,304);
  // Descend the seven alternating flights. Cross both submerged throats
  // under their real ceilings, stopping on the central cooling island.
  walk(288);step(15);step(12,-1);step(450);
  assert.ok(e.tomb.opened);
  for(let i=0;i<7;i++){walk(i%2 ? 287 : 263,{},true);step(23);}
  assert.equal(e.answered.size,7);
  walk(261);assert.ok(e.relics.has('thermo'));
  walk(268);step(200,0,{vertical:-1});
  walk(272);step(90,0,{vertical:-1});
  for(const x of [284,300]){
    walk(x===300 ? 290 : 275);
    step(72,0,{vertical:-1});
    walk(x-.45);assert.ok(g.inLava && g.suitHeat>0 && !g.onFire);
    step(130,0,{vertical:1});
    walk(x+1.6,{vertical:1});step(200);
    assert.ok(!g.inLava && !g.onFire);
  }
  walk(303);step(110,0,{vertical:-1});
  walk(313.5);step(45,1,{drill:true,drillAim:{x:1,y:0}});
  walk(321);
  assert.equal(e.socketed.size,6);
  assert.equal(g.keyDoor.lift,1);
  assert.equal(g.keysCarried,0);
  const king=g.activeBoss;
  assert.ok(king.king);
  const court=[...e.abyss.guards,king];
  const sentries=new Set();
  let bitWarm=false;
  let impacts=0,flyPast=0;
  for(let i=0;i<7200 && king.hearts && !g.dead;i++){
    const distance=m=>Math.abs(m.x-pos().x);
    const nearest=court.filter(m=>m.hearts && (!m.king || !e.abyss.seated)).sort((a,b)=>distance(a)-distance(b))[0];
    const dir=Math.sign(nearest.x-pos().x),t=king.attackTime;
    const gap=Math.abs(king.slam.origin-pos().x)-king.slam.radius;
    const overhead=!king.echoCast && t!==null && t>.46 && t<.61 && distance(king)<6;
    const [lance,bell]=e.abyss.guards;
    const wave=bell.slam;
    const waveGap=Math.abs(wave.origin-pos().x)-wave.radius;
    const rush=lance.charging && distance(lance)<5.4 && lance.attackTime>.85 && lance.facing===Math.sign(pos().x-lance.x);
    if(g.grounded && wave.radius>=0 && waveGap>0 && waveGap<2.8)g.jump();
    if(g.grounded && (rush || overhead || king.slam.radius>0 && gap>0 && gap<3))g.jump();
    // Use Stonebreaker against the king and while the stock drill cools.
    const usePick=nearest.king || g.drillCoolingDown;
    if(usePick && !nearest.guarding && i%21===5)g.strikeMonster({x:dir,y:0},'pickaxe',true);
    // At the doorway, vault over the king instead of retreating out of the arena.
    if(nearest.king && !king.echoCast && t!==null && t<.1 && pos().x<326 && dir>0)flyPast=45;
    const retreat=nearest.king && !king.echoCast && t!==null && t<.79 && distance(king)<4.4 && pos().x>320;
    const axis=flyPast>0?1:retreat?-dir:distance(nearest)>1.45?dir:0;
    step(1,axis,{vertical:nearest.king && king.echoCast && t!==null && t<1.6?-1:0,jet:flyPast>20,drill:!usePick,drillAim:{x:dir,y:0}});
    if(flyPast>0)flyPast--;
    if(lance.charging && Math.abs(lance.vx)>10)sentries.add(lance);
    if(wave.impact)sentries.add(bell);
    if(e.abyss.seated){
      assert.equal(king.x,throneX);
      assert.equal(king.hearts,king.rules.hearts);
      assert.equal(king.slam.radius,-1);
    }
    bitWarm ||= g.drillHeat>0;
    if(king.slam.impact)impacts++;
  }
  assert.equal(sentries.size,2);
  assert.ok(bitWarm);
  assert.ok(impacts>=2 && e.won.has('king'));
  assert.ok(!e.relics.has('crown'));
  assert.ok(e.abyss.busy);
  step(530);
  const fly={jet:true};
  // A killing blow over the breach can already drop us into the pit.
  if(pos().y>10){walk(334,glide);step(240,0,glide);}
  // Aim the drill at the next threat while flying, then hold the
  // landing against the ground patrol until the pack refuels.
  function cross(x,input,rest){
    let landed=0;
    for(let i=0;i<480 && landed<rest;i++){
      const p=pos(),dx=x-p.x;
      const foe=g.monsters.find(m=>m.hearts && (m.infernal || m.kind==='imp' || m.kind==='vaultFiend') &&
        Math.hypot(m.x-p.x,m.center.y-p.y)<2.2);
      const moving=Math.abs(dx)>.35;
      step(1,moving?Math.sign(dx):0,{
        ...(moving && !landed ? input : {}),
        drill:!!foe,drillAim:foe && {x:foe.x-p.x,y:foe.center.y-p.y}
      });
      if(g.grounded && !moving)landed++;
    }
    assert.ok(landed>=rest,'failed crossing at '+x+' from '+JSON.stringify(pos()));
  }
  if(pos().x>339)cross(334,fly,90);
  cross(325,glide,90);
  cross(315,fly,120);
  cross(304,fly,120);
  walk(298,fly);step(52,-1,glide);walk(288);step(100);
  assert.equal(e.checkpoint.x,288);
  walk(281);
  const demon=g.activeBoss;
  assert.ok(demon.demon);
  const finalStart=g.simulationTime;
  const patterns=new Set();
  for(let i=0;i<7200 && demon.hearts && !g.dead;i++){
    const a=e.abyss,dx=demon.x-pos().x,dir=Math.sign(dx)||1,mode=a.movement;
    if(a.wave>=0 || a.bolts.length || a.marks.length)patterns.add(mode);
    const avoid=mode===2 && a.clock<1.78 && a.marks.some(x=>Math.abs(x-pos().x)<1.36);
    if(mode===0 && a.clock>1.46 && a.clock<1.62 && g.grounded)g.jump();
    if(i%20===1)g.strikeMonster({x:dir,y:0},'pickaxe',true);
    // Bait the volley on one side, then cross behind the demon.
    const axis=mode===1 && a.clock<.33 ? (pos().x>demon.x ? 1 : -1) :
      mode===0 && a.clock>.67 && a.clock<1.57 ? (a.target>268?-1:1) :
      mode===1 && a.aim && a.clock<2 && (a.aim.x-demon.x)*dx<0 ? dir :
      avoid ? (pos().x>270?-1:1) : Math.abs(dx)>1.35?dir:0;
    if(mode===3 && a.enraged && a.clock>2.46 && a.clock<2.66 && g.grounded)g.jump();
    step(1,axis,{vertical:mode===3 && a.clock<2.46?-1:0});
  }
  assert.deepEqual([...patterns],[0,1,2,3]);
  assert.ok(g.simulationTime-finalStart>=50 && g.simulationTime-finalStart<=120);
  finishBoss(g);
  assert.ok(e.won.has('demon'));
  walk(260);step(15);
  assert.ok(e.relics.has('crown') && !g.dead && !g.respawns);
  assert.equal(e.newReward?.id,'crown');
  const {game}=resumeWorld(1479,structuredClone(snapshot(g,1479,66,'pickaxe')));
  try{
    assert.ok(game.expedition.relics.has('crown'));
    assert.equal(game.expedition.newReward,undefined);
    assert.ok(!game.expedition.available('crown'));
    assert.equal(game.monsters.find(m=>m.king).hearts,0);
    assert.equal(game.expedition.abyss.demon.hearts,0);
    assert.equal(game.expedition.checkpoint.x,lastFire.x);
    assert.ok(game.expedition.shortcuts.find(s=>s.id==='stair').door.unlocked);
    assert.ok(game.expedition.linked(portals.find(p=>p.from.id==='stair')));
    assert.ok(game.keyDoor.unlocked && !game.keysCarried);
  }finally{game.dispose();}
});

play('the court cannot be skipped, and reloading during the last breath preserves the breach',(g,e,step,place)=>{
  g.owned.add('drill');
  place(throneX-1,13.8);
  step(4,0,{drill:true,drillAim:{x:1,y:0}});
  assert.equal(g.king.hearts,g.king.rules.hearts);
  place(334,13.8);
  step(8,0,{drill:true,drillAim:{x:0,y:-1}});
  assert.equal(g.cave.solid[334+12*g.cave.width],Material.Bedrock);
  for(const guard of e.abyss.guards)guard.setSummoned(false);
  g.king.hearts=0;
  step();
  const here=g.player.translation();
  step(350,1,{drill:true,drillAim:{x:0,y:-1}});
  assert.ok(Math.abs(g.player.translation().x-here.x)<.05 && g.grounded);
  assert.ok(e.abyss.busy && !e.available('crown'));
  const check=game=>{
    for(let x=breach.left;x<breach.right;x++)for(let y=10;y<=12;y++)
      assert.equal(game.cave.solid[x+y*game.cave.width],Material.Air);
  };
  assert.equal(g.cave.solid[334+12*g.cave.width],Material.Bedrock);
  const {game}=resumeWorld(1479,structuredClone(snapshot(g,1479,66,'drill')));
  try{
    check(game);
    assert.ok(!game.expedition.abyss.seated && !game.expedition.abyss.busy);
    assert.ok(!game.expedition.available('crown'));
  }finally{game.dispose();}
  step(20);check(g);
  step(250);
  assert.ok(!g.dead && g.grounded && g.player.translation().y<9);
  place(lastFire.x,lastFire.y+.8);
  place(271,3.8);
  const boss=g.activeBoss;
  boss.hit(1,'pickaxe');
  assert.ok(boss.hearts<boss.rules.hearts);
  g.hearts=1;
  for(let i=0;i<600 && !g.respawns;i++)step();
  assert.equal(g.respawns,1);
  assert.equal(g.player.translation().x,lastFire.x);
  assert.equal(boss.hearts,boss.rules.hearts);
  assert.ok(e.won.has('king') && !e.won.has('demon'));
  check(g);
});

play('drilling from adjacent tunnels cannot cut straight through rune chambers',(g,e,step,place)=>{
  g.owned.add('drill');
  for(const [x,y,dir,stop] of [[125,20,-1,120],[609,82,1,611],[217,21,1,219]]){
    place(x,y);
    step(60,dir,{drill:true,drillAim:{x:dir,y:0}});
    assert.equal(g.cave.solid[stop+y*g.cave.width],Material.Bedrock);
    assert.ok((g.player.translation().x-stop)*dir<0);
  }
  for(const rune of tombRunes)assert.ok(!e.relics.has(rune.id));
});

play('the vault walls isolate the fight and retreat clears a travelling shockwave',(g,e,step,place)=>{
  place(353,13.8);step(60);
  assert.ok(!g.activeBoss);
  place(332,13.8);
  assert.ok(e.abyss.seated);
  for(const guard of e.abyss.guards)guard.setSummoned(false);
  step(46);
  const king=g.activeBoss;
  assert.ok(king.king && king.slam.radius>0);
  king.hit(1,'grapple');
  assert.ok(king.hearts<king.rules.hearts);
  const remaining=king.hearts;
  place(318.8,13.8);
  assert.equal(g.activeBoss,king);
  assert.equal(king.hearts,remaining);
  assert.ok(!e.abyss.seated);
  place(317,13.8);
  assert.ok(!g.activeBoss && king.slam.radius<0);
  assert.equal(king.hearts,king.rules.hearts);
  place(332,13.8);
  assert.ok(e.abyss.guards.every(m=>m.hearts===m.rules.hearts));
  for(const guard of e.abyss.guards)guard.setSummoned(false);
  step(115);
  assert.ok(g.hearts<3,'a stationary player takes damage from the travelling wave');
});

play('a key alone cannot enter the vault, and each regional seal only releases its own bolt',(g,e,step,place)=>{
  place(312,13.9);step(50,1);g.owned.add('pickaxe');
  assert.equal(g.cave.solid[314+13*640],Material.Tungsten);
  assert.equal(g.dig(314,13,'pickaxe'),false);
  g.owned.add('drill');step(45,1,{drill:true,drillAim:{x:1,y:0}});step(45,1);
  assert.ok(g.keyDoor.needsKey && !g.keyDoor.unlocked);
  assert.ok(g.player.translation().x<318);
  place(298,136);g.activeBoss.hearts=0;step();
  place(302,135.8);
  assert.equal(g.keysCarried,1);
  assert.equal(g.keyDoor.unlocked,false);
  place(316,13.9);step(160,1);
  assert.ok(!g.keyDoor.unlocked && g.keysCarried===1 && g.player.translation().x<318);
  for(const {id} of seals.slice(0,5))e.victory(g,arenas.find(a=>a.id===id));
  step(140,1);
  assert.equal(e.socketed.size,5);
  assert.ok(!g.keyDoor.unlocked && g.keysCarried===1);
  assert.match(e.hint(g,g.player.translation()),/Mirror Lake/);
  const partial=resumeWorld(1479,structuredClone(snapshot(g,1479,45,'drill'))).game;
  try{
    assert.ok(partial.expedition.vaultSeen && !partial.expedition.prize);
    assert.deepEqual(partial.expedition.socketed,e.socketed);
    assert.ok(!partial.keyDoor.unlocked && partial.keysCarried===1);
  }finally{partial.dispose();}
  e.victory(g,arenas.find(a=>a.id==='yeti'));
  step(1,1);
  assert.equal(e.fitting.id,'yeti');
  step(80,1);
  assert.equal(g.keyDoor.lift,1);assert.equal(g.keysCarried,0);
  assert.ok(g.player.translation().x>319);
  const restored=resumeWorld(1479,structuredClone(snapshot(g,1479,45,'drill'))).game;
  try{
    assert.equal(restored.keyDoor.lift,1);
    assert.equal(restored.monsters.find(m=>m.guardian?.kind==='locksmith').hearts,0);
    assert.equal(restored.keysCarried,0);
    assert.equal(restored.cave.solid[314+13*640],0);
  }finally{restored.dispose();}
});

play('all six seals can be fitted before finding the key and do not consume portal relics',(g,e,step,place)=>{
  for(const s of seals)e.victory(g,arenas.find(a=>a.id===s.id));
  e.relics.add('amber');
  place(317,13.8);
  let clicks=0;
  for(let i=0;i<165;i++){
    step(1,1);
    if(e.boltClick)clicks++;
  }
  assert.equal(clicks,6);
  assert.ok(e.vaultReady && e.relics.has('amber') && !g.keyDoor.unlocked);
  assert.match(e.hint(g,g.player.translation()),/Locksmith/);
  e.victory(g,arenas.find(a=>a.id==='wizard'));
  place(302,135.8);
  assert.equal(g.keysCarried,1);
  place(317,13.8);step(32,1);
  assert.equal(g.keyDoor.lift,1);
  assert.equal(g.keysCarried,0);
});

play('an older save credits defeated guardians and preserves a previously opened vault',(g,e)=>{
  e.won.add('bear');
  const data=snapshot(g,1479,60,'hands');
  delete data.socketed;
  delete data.vaultSeen;
  for(const opened of [false,true]){
    const restored=resumeWorld(1479,structuredClone({...data,opened})).game;
    try{
      assert.equal(restored.keyDoor.unlocked,opened);
      assert.equal(restored.expedition.sealCount,1);
      assert.equal(restored.expedition.socketed.has('bear'),opened);
      assert.ok(!restored.expedition.prize);
    }finally{restored.dispose();}
  }
});

play('an early vault visit has a return climb through the bell shaft without flight',(g,e,step,place)=>{
  g.owned.add('drill');g.owned.add('pickaxe');
  g.monsters.find(m=>m.guardian?.kind==='locksmith').hearts=0;
  e.victory(g,arenas.find(a=>a.id==='wizard'));
  place(302,135.8);
  place(313.5,13.8);step(45,1,{drill:true,drillAim:{x:1,y:0}});step(120,1);
  assert.ok(e.vaultSeen && !g.keyDoor.unlocked && g.keysCarried===1);
  function walk(x){
    const dir=Math.sign(x-g.player.translation().x);
    for(let i=0;i<350 && (x-g.player.translation().x)*dir>.05;i++){
      if(i%21===5)g.strikeMonster({x:dir,y:0},'pickaxe',true);
      step(1,dir);
    }
    assert.ok(Math.abs(g.player.translation().x-x)<.15);
  }
  walk(309);step(1150,0,{vertical:1});
  walk(302);step(100,0,{vertical:1});step(57,0,{drill:true,drillAim:{x:0,y:1}});step(70,0,{vertical:1});
  walk(311);step(380,0,{vertical:1});
  walk(294);step(80,0,{vertical:1});
  step(63,0,{vertical:1,drill:true,drillAim:{x:0,y:1}});
  step(130,0,{vertical:1});
  assert.equal(g.ladder?.top,154);
  walk(300);step(130,0,{vertical:1});
  walk(288);step(12);
  assert.ok(e.checkpoint.x===288 && !g.dead && !g.respawns);
});

play('a pre-summit save keeps the mine, old victories and the fog above the old roof',(g,e)=>{
  const old=openWorld(1479,42).level.layout;
  const chart=new Uint8Array(old.solid.length);
  const cell=154+192*old.width;
  assert.ok(old.solid[cell]);
  old.solid[cell]=0;chart[cell]=mapAir;
  const {game:back}=resumeWorld(1479,{...snapshot(g,1479,0,'hands'),...old,chart,version:42,
    gear:['spin','grapple','bow'],won:['serpent','yeti'],relics:['tank']});
  try{
    assert.equal(back.cave.height,old.height+80);
    assert.ok(back.owned.has('bow') && back.expedition.won.has('yeti'));
    assert.equal(back.expedition.shrineDoor.lift,1);
    assert.equal(back.cave.solid[cell],0);
    assert.equal(back.expedition.chart[cell],mapAir);
    assert.equal(back.expedition.chart[608+306*old.width],0);
    assert.equal(back.cave.solid[610+(old.height-1)*old.width],0);
  }finally{back.dispose();}
});

for(const [id,kind,side] of [['bowRack','bow',1],['powderStore','bombs',-1]])
play(kind+' locker stays closed until its lever is pulled and stays open on reload',(g,e,step,place)=>{
  const {target,stations:[lever]}=g.machinery.devices.find(m=>m.id===id);
  const cell=target.x+target.y*g.cave.width;
  place(target.x+.5-side*1.5,target.y+.85);
  step(25,side);
  assert.ok(g.cave.solid[cell] && !g.owned.has(kind));
  if(kind==='bow'){
    const target=g.machinery.devices.find(m=>m.id==='archery').stations[0];
    assert.ok(lever.y>target.y && target.x-lever.x>=10);
    place(165,206.8);
    assert.ok(!g.machinery.use(g));
  }
  place(lever.x-side*.3,lever.y+.8);
  step(2,kind==='bow' ? -side : side);
  assert.ok(g.machinery.use(g));
  step(65);
  assert.equal(g.machinery.preview.pan,1);
  step(95);
  assert.equal(g.cave.solid[cell],0);
  if(kind==='bow')place(171.9,207.8);
  for(let i=0;i<130 && !g.owned.has(kind);i++)step(1,side);
  assert.ok(g.owned.has(kind),JSON.stringify(g.player.translation()));
  const {game:back}=resumeWorld(1479,snapshot(g,1479,0,'hands'));
  try{
    assert.ok(back.owned.has(kind) && !back.cave.solid[cell]);
    assert.ok(back.machinery.savedDevices.includes(id));
  }finally{back.dispose();}
});

play('a fresh game resumes at the last fire with fog, unclaimed prizes, fluids and permanent upgrades',(g,e,step,place)=>{
  for(const t of treasures.filter(t=>t.id.startsWith('heart') || ['map','glider','echo'].includes(t.id)))place(t.x,t.y);
  assert.equal(g.maxHearts,15);
  place(226,217.8);g.activeBoss.hearts=0;step();
  assert.ok(!g.owned.has('spin'));
  place(222,194.8);
  e.pins.push({x:177,y:194});
  const save=structuredClone(snapshot(g,1479,38,'hands'));
  const r=resumeWorld(1479,save).game;
  try{
    assert.equal(r.hearts,15);
    assert.ok(r.expedition.pendingHearts.has('bear'));
    assert.equal(r.player.translation().x,222);
    assert.deepEqual(r.expedition.chart,e.chart);
    assert.deepEqual(r.expedition.pins,e.pins);
    assert.deepEqual(r.cave.water,g.cave.water);
    assert.deepEqual(r.cave.swamp,g.cave.swamp);
    assert.deepEqual(r.cave.lava,g.cave.lava);
    assert.ok(r.expedition.relics.has('map'));
    assert.equal(r.pickups.filter(p=>p.kind==='spin').length,1);
    r.player.setTranslation({x:185.5,y:214.8},true);r.step(0);
    assert.ok(r.owned.has('spin'));
  }finally{r.dispose();}
});

play('a missed jump from Bear Ridge lands on a safe bridge with a ladder back up',(g,e,step,place)=>{
  g.monsters.find(m=>m.boss==='bear').setSummoned(false);
  place(186,214.82);
  step(40,1);
  step(46);
  const pos=()=>g.player.translation();
  assert.ok(g.grounded && pos().y>210 && pos().y<211);
  assert.equal(g.hearts,3);
  for(let f=0;f<80 && pos().x>189.1;f++)step(1,-1);
  step(90,0,{vertical:1});
  g.jump();
  step(24,-1);
  assert.ok(pos().x<188 && pos().y>214);
});

test('a v5 save retains earned Spin Jump and excavations while gaining the canopy cables',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,5).level);
  let data;
  try{
    old.cave.change(149,86,Material.Air);
    old.owned.add('spin');
    old.expedition.won.add('bear');
    data=structuredClone({...snapshot(old,seed,180,'hands'),version:5});
  }finally{old.dispose();}
  const {game,level}=resumeWorld(seed,data);
  try{
    assert.ok(game.owned.has('spin') && game.expedition.won.has('bear'));
    assert.equal(game.cave.solid[149+182*game.cave.width],Material.Air);
    assert.equal(game.cave.solid[153+222*game.cave.width],Material.Wood);
    assert.equal(level.ziplines.filter(l=>l.left>=146 && l.start>192).length,2);
    assert.ok(game.ladders.some(l=>l.x===171 && l.bottom===207));
  }finally{game.dispose();}
});

play('existing heart claims survive the move and the old bow shutter leaves a solid landing',(g,e)=>{
  const old=openWorld(1479,43).level.layout;
  const roof=173+209*old.width;
  for(let i=0;i<3;i++)old.solid[roof-i*old.width]=0;
  const {game:back}=resumeWorld(1479,{...snapshot(g,1479,0,'hands'),...old,version:43,
    machines:['bowRack'],gear:['bow'],relics:['heart1','heart10','heart2']});
  try{
    assert.equal(back.cave.solid[roof],Material.Wood);
    assert.equal(back.cave.solid[roof-old.width],0);
    assert.equal(back.maxHearts,6);
    for(const id of ['heart1','heart10','heart2'])assert.ok(!back.expedition.available(id));
  }finally{back.dispose();}
});

play('the ore lift stops beside a low passage that needs a roll in both directions',(g,e,step,place)=>{
  place(463,135.82);step(60,1);
  assert.ok(g.player.translation().x<466 && !e.relics.has('heart2'));
  g.owned.add('roll');g.requestStance('roll');step(45,1);
  assert.ok(e.relics.has('heart2'),JSON.stringify(g.player.translation()));
  step(72,-1);
  assert.ok(g.player.translation().x<466 && !g.dead);
});

play('the canopy latch needs a bow shot and stays open independently of the bow locker',(g,e,step,place)=>{
  g.owned.add('bow');g.ammo.bow=2;
  const gate=173+210*g.cave.width;
  place(172.5,213.9);step(4);
  assert.ok(!e.relics.has('heart1'));
  assert.ok(g.fireWeapon('bow',{x:1,y:0}));step(65);
  assert.ok(g.cave.solid[gate] && !g.machinery.busy);
  assert.ok(g.fireWeapon('bow',{x:-1,y:0}));step(170);
  assert.equal(g.cave.solid[gate],0);
  assert.ok(g.cave.solid[gate-3*g.cave.width]);
  const {game:back}=resumeWorld(1479,snapshot(g,1479,0,'bow'));
  try{
    assert.equal(back.cave.solid[gate],0);
    assert.ok(back.cave.solid[gate-g.cave.width]);
  }finally{back.dispose();}
  place(175.5,210.82);step(9);
  assert.ok(e.relics.has('heart1'));
});

play('the summit ledge grants a separate heart',(g,e,step,place)=>{
  g.owned.add('jet');
  place(598,316.8);step(8);
  assert.ok(e.relics.has('heart3'));
});

play('cove timber sinks under load, refloats and follows a drained lagoon',(g,e,step,place)=>{
  const log=g.driftwood[0];
  place(log.x,log.rest+1.25);
  step(40);
  assert.ok(log.y<log.rest-.18);
  place(41,191.8);
  step(120);
  assert.equal(log.y,log.rest);
  for(let y=182;y<189;y++)g.cave.water.fill(0,y*g.cave.width+40,y*g.cave.width+63);
  step(345);
  assert.ok(log.y<log.rest-2);
  assert.ok(g.cave.solid[Math.floor(log.x)+(Math.round(log.y)-1)*g.cave.width]);
});

test('a v29 Expedition keeps earned Spin, the captain shortcut and previously collected hearts',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,29).level);
  let save;
  try{
    old.owned.add('spin');
    old.expedition.won.add('bear').add('captain');
    old.expedition.relics.add('heart1');
    save=structuredClone({...snapshot(old,seed,100,'hands'),version:29});
    delete save.bearskin;
    delete save.bearskinPending;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.ok(game.owned.has('spin'));
    assert.equal(game.expedition.bearskin,1);
    assert.ok(game.expedition.shortcuts.find(s=>s.id==='sea').door.unlocked);
    assert.equal(game.maxHearts,6);
    assert.ok(!game.pickups.some(p=>p.kind==='grapple'));
  }finally{game.dispose();}
});

test('a v6 captain victory survives the rebuilt coast and restores the unclaimed hook only once',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,6).level);
  let data;
  try{
    old.expedition.won.add('captain');
    old.cave.change(149,86,Material.Air);
    data=structuredClone({...snapshot(old,seed,100,'pickaxe'),version:6});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.cave.solid[149+182*game.cave.width],Material.Air);
    assert.ok(game.ladders.some(l=>l.x===30 && l.top===191));
    assert.ok(!game.pickups.some(p=>p.kind==='grapple'));
    game.player.setTranslation({x:17,y:191.8},true);
    game.step(0);
    assert.equal(game.openGuardianChest().item,'grapple');
    assert.ok(game.owned.has('grapple') && !game.activeBoss);
    game.player.setTranslation({x:41,y:191.8},true);
    game.step(0);
    const saved=resumeWorld(seed,structuredClone(snapshot(game,seed,110,'grapple'))).game;
    try{
      assert.equal(saved.player.translation().x,41);
      assert.ok(saved.owned.has('grapple'));
      // Revisiting the mast must not award the hook twice.
      saved.player.setTranslation({x:17,y:191.8},true);
      saved.step(0);
      assert.ok(!saved.activeBoss);
      assert.ok(!saved.pickedUp.includes('grapple'));
    }finally{saved.dispose();}
  }finally{game.dispose();}
});

test('a flooded v38 coast migrates to a dry boot shelf, a full dive shaft and a reachable camp',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,38).level);
  let save;
  try{
    old.expedition.camp=camps.findIndex(c=>c.x===41 && c.y===191);
    save=structuredClone({...snapshot(old,seed,100,'hands'),version:38});
    save.water[46+185*old.cave.width]=.4;
    save.water[36+186*old.cave.width]=0;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const boots=game.pickups.find(p=>p.kind==='gravityBoots');
    assert.ok(!game.cave.isWaterAt(boots.x,boots.y));
    assert.ok(game.cave.isWaterAt(38,186));
    assert.equal(game.player.translation().x,41);
    assert.ok(!game.owned.has('gravityBoots') && !game.expedition.cove.trapped);
  }finally{game.dispose();}
});

for(const version of [39,40,41])test(`v${version} gets the lower swim and separate boots pools`,()=>{
  const seed=42,old=new Game(seed,openWorld(seed,version).level);
  let save;
  try{
    old.owned.add('gravityBoots');
    save=structuredClone({...snapshot(old,seed,100,'hands'),version});
    if(version<41)save.water[30+183*old.cave.width]=.4;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const c=game.cave;
    assert.ok(game.weighted);
    for(const x of [14,23,30])assert.equal(c.waterSurfaceAt(x,181),182);
    for(let x=19;x<=33;x++){
      assert.ok(c.isWaterAt(x,178));
      assert.equal(c.solid[x+180*c.width],Material.Bedrock);
    }
    assert.equal(game.ladders.find(l=>l.x===30).bottom,183);
  }finally{game.dispose();}
});

play('a swimmer can return from the first barrier without the boots or an air tank',(g,e,step,place)=>{
  const pos=()=>g.player.translation(),swim={vertical:1,swim:true,stroke:true};
  place(38,191);
  for(let f=0;f<150 && pos().y>=184;f++)step(1,0,{vertical:-1});
  for(let f=0;f<480 && pos().x>19.1;f++)step(1,-1);
  step(48,-1,swim);step(120,1,swim);
  assert.ok(pos().x>18 && pos().x<19 && !g.isHeadUnderwater(),JSON.stringify(pos()));
  for(let f=0;f<60 && pos().x>17.45;f++)step(1,-1);
  for(let f=0;f<100 && pos().y>=180;f++)step(1,0,{vertical:-1});
  for(let f=0;f<355 && pos().x<34.3;f++)step(1,1);
  step(60,0,swim);step(42,1,swim);step(90,0,swim);
  assert.ok(pos().x>=37 && !g.isHeadUnderwater() && g.oxygen>0,JSON.stringify(pos()));
  assert.equal(g.respawns,0);
});

play('swim strokes cannot clear either exposed wall or reach the boarding ladder',(g,e,step,place)=>{
  g.owned.add('spin');
  for(const [x,wall] of [[17,19],[22,25],[30,31]]){
    place(x,181.86);step(10);
    for(let f=0;f<200;f++){
      if(f%12===0)g.jump();
      step(1,x===30?0:1,{vertical:1,swim:true,stroke:true});
      assert.ok(!g.ladder && g.player.translation().x<wall,JSON.stringify(g.player.translation()));
    }
  }
  assert.ok(!e.shortcuts.find(s=>s.id==='sea').door.unlocked);
  assert.ok(!g.owned.has('gravityBoots') && !g.activeBoss);
  assert.equal(g.respawns,0);
});

play('the dry shelf stops Ball, while the nearby shaft bolt opens only from the beach',(g,e,step,place)=>{
  g.owned.add('roll');
  for(const boosted of [false,true]){
    if(boosted)g.owned.add('ballBoost');
    place(129,196.75);
    g.requestStance('roll');
    step(60,-1);g.jump();step(105,-1);
    assert.ok(g.player.translation().x>=116,'the run-up must end at the arch');
    g.requestStance('stand');
    place(115.6,192.85);step(6);
    g.jump();step(60,-1);
    assert.ok(g.player.translation().x>=114,'a normal jump cannot clear the shelf');
  }
  const gate=e.shortcuts.find(b=>b.id==='strand');
  place(99,177.85);step(55,-1);
  assert.ok(!gate.door.unlocked && g.player.translation().x>gate.x);
  place(94,177.85);step(64,1);
  assert.ok(gate.door.unlocked && g.player.translation().x>gate.x);
});

play('the Helmsman raises the bell before a jumpable tide, then draws a duckable sabre',(g,e,step,place)=>{
  place(26,191.84);
  const ghost=g.activeBoss.ghost;
  assert.ok(!g.activeBoss.arsenal);
  let toll=0,draw=0,cut=0;
  for(let i=0;i<660;i++){
    if(ghost.phase==='toll')toll++;
    if(ghost.phase==='draw')draw++;
    if(ghost.phase==='cut')cut++;
    if(cut && ghost.open)break;
    if(g.grounded && ghost.waves.some(w=>w.dir===1 && Math.abs(w.x-g.player.translation().x)<2.7))g.jump();
    step(1,0,{vertical:ghost.phase==='draw' || ghost.phase==='cut' ? -1 : 0});
  }
  assert.ok(toll>=70 && draw>=60 && cut>0 && ghost.open);
  assert.equal(g.hearts,3);
});

play('the sea gate survives a retreat, a death at the ship and a reload',(g,e,step,place)=>{
  g.owned.add('spin');
  place(41,191.8);step(10);
  place(30,191.8);step(28);
  assert.ok(e.shortcuts.find(s=>s.id==='sea').door.unlocked);
  place(26,191.8);step(20);
  assert.ok(e.cove.sealed && e.shortcuts.find(s=>s.id==='sea').door.lift===0);
  step(85,1);
  assert.ok(g.player.translation().x<31.5 && g.activeBoss?.boss==='captain');
  g.respawn('fall');
  assert.equal(g.player.translation().x,41);
  const r=resumeWorld(1479,structuredClone(snapshot(g,1479,30,'hands'))).game;
  try{
    assert.equal(r.expedition.shortcuts.find(s=>s.id==='sea').door.lift,1);
    for(let i=0;i<10;i++)r.step(0);
    for(let i=0;i<150 && !r.activeBoss;i++){
      const x=r.player.translation().x;
      if(r.grounded && (x>39 && x<40 || x<32 && x>31))r.jump();
      r.step(-1);
    }
    assert.equal(r.activeBoss?.boss,'captain',JSON.stringify(r.player.translation()));
  }finally{r.dispose();}
});

for(const gate of portals){
  const {from,to,relic}=gate;
  if(from.returnOnly){
    play('power '+from.name+' only from the deep arch',(g,e,step,place)=>{
      e.relics.add(relic.id);
      place(from.x,from.y+.9);step(8);
      assert.equal(e.usePortal(g),undefined);
      assert.equal(e.installed.size,0);
      assert.match(e.notice,/other side/);
      place(to.x,to.y+.9);step(8);
      e.usePortal(g);
      assert.ok(g.crossPortal(e.usePortal(g)));
      step(8);
      assert.ok(g.crossPortal(e.usePortal(g)));
    });
    continue;
  }
  play('install '+relic.label+' at '+from.name+' and travel both ways after discovery',(g,e,step,place)=>{
    const power=[];
    e.onPortalPower=linked=>power.push(linked);
    place(from.x,from.y+.9);step(8);
    assert.ok(e.discovered.has(from.id));
    e.relics.add('coral');
    assert.equal(e.usePortal(g),undefined);
    assert.equal(e.installed.size,0);
    place(relic.x,relic.y);
    assert.ok(e.relics.has(relic.id));
    place(from.x,from.y+.9);step(8);
    assert.equal(e.usePortal(g),undefined);
    assert.ok(e.installed.has(relic.id));
    assert.deepEqual(power,[!!to.shortcut]);
    assert.equal(e.findsCount,2);
    e.survey(g,to,true);
    if(to.shortcut){
      assert.ok(e.unknownReturn(gate));
      assert.equal(e.usePortal(g),gate);
      assert.ok(g.crossPortal(gate));
      assert.equal(e.unknownReturn(gate),false);
      step(8);
    }else{
      assert.equal(e.usePortal(g),undefined);
      assert.equal(g.crossPortal(gate),false);
      place(to.x,to.y+.9);step(8);
    }
    assert.ok(e.linked(gate));
    assert.deepEqual(power,to.shortcut?[true]:[false,true]);
    g.hearts=2;
    for(const end of [from,to]){
      const trip=e.usePortal(g);
      assert.equal(trip.to,end);
      assert.ok(g.crossPortal(trip));
      step(45,0,{vertical:1});
      assert.ok(g.grounded && Math.abs(g.player.translation().x-end.x)<.1);
      assert.equal(g.hearts,2);
      assert.equal(g.respawns,0);
    }
    assert.equal(e.won.size,0);
    assert.equal(g.keyDoor.unlocked,false);
    const restored=resumeWorld(1479,structuredClone(snapshot(g,1479,60,'hands'))).game;
    try{
      assert.ok(restored.expedition.linked(gate));
      assert.ok(!restored.expedition.available(relic.id));
      assert.equal(restored.expedition.discovered.size,2);
    }finally{restored.dispose();}
  });
}
for(const id of ['camp','timber','shore']){
  play('emerge behind the '+id+' barrier, reopen the old route and climb to daylight',(g,e,step,place)=>{
    const gate=portals.find(p=>p.to.id===id);
    const bolt=e.shortcuts.find(s=>s.id===id);
    if(bolt){
      place(bolt.x-bolt.inside*1.3,bolt.y+.9);
      step(26,bolt.inside);
      assert.equal(bolt.door.lift,0);
      assert.match(e.hint(g,g.player.translation()),/Bolted/);
    }
    g.owned.add('pickaxe');g.owned.add('shovel');
    place(gate.relic.x,gate.relic.y);
    place(gate.from.x,gate.from.y+.9);step(8);
    if(id!=='shore')assert.ok(!e.notice.includes(gate.to.name));
    e.usePortal(g);
    assert.ok(!e.discovered.has(id));
    if(id==='shore'){
      // Reaching the marsh by the deep route cannot skip the coastal climb.
      assert.equal(e.usePortal(g),undefined);
      place(gate.to.x,gate.to.y+.9);step(8);
      place(gate.from.x,gate.from.y+.9);step(8);
    }else{
      assert.ok(!e.notice.includes(gate.to.name));
      assert.ok(!e.hint(g,g.player.translation()).includes(gate.to.name));
    }
    assert.ok(g.crossPortal(e.usePortal(g)));
    step(15);
    const mine=(dx,dy,tool)=>{
      const t=g.digTarget(dx,dy,tool);
      assert.ok(t && g.dig(t.x,t.y,tool,{x:dx,y:dy}));
    };
    if(id==='camp'){
      step(120,1);
    }else if(id==='timber'){
      step(70,-1);step(75,0,{vertical:1});
      for(let i=0;i<6;i++){mine(0,1,'pickaxe');step(18,0,{vertical:1});}
    }else{
      step(52,1);
      for(let i=0;i<4;i++){mine(1,0,'shovel');step(23,1);}
      step(33,1);
    }
    step(185,0,{vertical:1});
    assert.ok(g.player.translation().y>194);
    assert.equal(g.respawns,0);
    if(bolt)assert.equal(bolt.door.lift,1);
    const restored=resumeWorld(1479,structuredClone(snapshot(g,1479,67,'hands'))).game;
    try{
      assert.ok(restored.expedition.linked(gate));
      if(bolt)assert.equal(restored.expedition.shortcuts.find(s=>s.id===id).door.lift,1);
      if(id==='timber')assert.equal(restored.cave.solid[225+193*640],0);
      if(id==='shore')assert.equal(restored.cave.solid[76+184*640],0);
    }finally{restored.dispose();}
  });
}

play('a pickaxe opens the forest trail through the foot of the cliff without Ball',(g,e,step,place)=>{
  g.owned.add('pickaxe');
  place(232,194.8);
  step(15);
  for(let f=0;f<450 && g.player.translation().x<240;f++){
    if(f%15===0){
      const target=g.digTarget(1,0,'pickaxe',true);
      if(target)g.dig(target.x,target.y,'pickaxe',{x:1,y:0},true);
    }
    step(1,1);
  }
  assert.ok(g.player.translation().x>=240,JSON.stringify(g.player.translation()));
  assert.ok(g.cave.mined>0 && !g.respawns);
});

test('a v31 excavation survives the new forest, shrine and Spires ledges',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,31).level);
  let save;
  try{
    save=structuredClone({...snapshot(old,seed,60,'hands'),version:31});
    const index=537+25*old.cave.width;
    assert.equal(save.solid[index],Material.Crystal);
    save.solid[index]=Material.Air;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const {width,solid}=game.cave;
    assert.equal(solid[537+25*width],Material.Air);
    assert.equal(solid[209+220*width],Material.Bedrock);
    assert.equal(solid[209+219*width],Material.Air);
    assert.ok(!game.expedition.shortcuts.find(s=>s.id==='den').door.unlocked);
    assert.equal(solid[415+206*width],Material.Foundation);
    assert.equal(solid[538+36*width],Material.Crystal);
  }finally{game.dispose();}
});

test('a v30 save gains a grounded lair above the open timber hatch and quarry portal',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,30).level);
  let save;
  try{
    save=structuredClone({...snapshot(old,seed,60,'hands'),version:30});
    save.solid[225+193*old.cave.width]=Material.Air;
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const {width,solid}=game.cave;
    for(let x=210;x<237;x++)assert.equal(solid[x+216*width],Material.Bedrock);
    for(let y=194;y<=216;y++)assert.ok([Material.Bedrock,Material.Stone].includes(solid[235+y*width]));
    assert.equal(solid[225+193*width],Material.Air);
    assert.ok(safeLanding(game,portals.find(p=>p.from.id==='quarry').from));
    for(let x=219;x<=233;x++)for(let y=194;y<=195;y++)assert.equal(solid[x+y*width],Material.Air);
  }finally{game.dispose();}
});

test('a v25 save keeps the amber shortcut and gains two unpowered Silk Spool landings',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,25).level);
  let save;
  try{
    old.expedition.relics.add('amber');
    old.expedition.installed.add('amber');
    old.expedition.discovered.add('keep').add('camp');
    save=structuredClone({...snapshot(old,seed,60,'hands'),version:25});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    const e=game.expedition;
    assert.ok(e.linked(portals.find(p=>p.from.id==='keep')));
    assert.ok(e.available('spool'));
    const arches=portals.filter(p=>p.relic.id==='spool');
    assert.equal(arches.length,2);
    for(const gate of arches){
      assert.ok(safeLanding(game,gate.from));
      assert.equal(e.linked(gate),false);
    }
  }finally{game.dispose();}
});

test('migrate a v2 surface portal to its underground return without losing edits or closing a known link',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,2).level);
  let save;
  try{
    old.cave.change(156,96,Material.Air);
    old.expedition.relics.add('amber');
    old.expedition.installed.add('amber');
    old.expedition.discovered.add('keep');old.expedition.discovered.add('camp');
    save=structuredClone({...snapshot(old,seed,10,'hands'),version:2});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,save);
  try{
    assert.equal(game.cave.solid[156+192*640],0);
    assert.ok(safeLanding(game,portals[0].from));
    assert.ok(game.expedition.linked(portals[0]));
    assert.equal(game.expedition.shortcuts[0].door.lift,1);
    assert.equal(game.expedition.shortcuts[1].door.lift,0);
  }finally{game.dispose();}
});

test('v3 worlds gain the mine and retain excavations, gear and portal shortcuts',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,3).level);
  let data;
  try{
    old.cave.change(152,94,Material.Air);
    old.owned.add('shovel');
    old.owned.add('pickaxe');
    old.expedition.shortcuts[0].door.restoreOpen();
    data=structuredClone({...snapshot(old,seed,10,'pickaxe'),version:3});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.cave.solid[152+190*640],Material.Air);
    assert.equal(game.cave.solid[211+181*640],Material.Clay);
    assert.equal(game.cave.solid[151+174*640],Material.Stone);
    assert.ok(game.owned.has('pickaxe'));
    assert.equal(game.expedition.shortcuts[0].door.lift,1);
  }finally{game.dispose();}
});

test('a v4 mine keeps its checkpoint and edits while gaining the route to Silk Hollow',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,4).level);
  let data;
  try{
    old.cave.change(149,86,Material.Air);
    old.owned.add('pickaxe');
    old.expedition.camp=8;
    data=structuredClone({...snapshot(old,seed,140,'pickaxe'),version:4});
    // The v4 save predates the new bolt.
    data.unbolted=[];
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.player.translation().x,237);
    assert.ok(game.owned.has('pickaxe'));
    assert.equal(game.cave.solid[149+182*640],Material.Air);
    assert.equal(game.cave.solid[178+152*640],Material.Air);
    assert.ok(game.ladders.some(l=>l.x===185 && l.bottom===135));
    assert.equal(game.expedition.shortcuts.find(s=>s.id==='roots').door.lift,0);
  }finally{game.dispose();}
});

play('the webbed camp survives a defeat and the root passage opens only from inside',(g,e,step,place)=>{
  g.owned.add('pickaxe');
  place(156.9,152.8);step(32,1);
  const gate=e.shortcuts.find(s=>s.id==='roots').door;
  assert.ok(gate.needsKey && !gate.unlocked && g.player.translation().x<158.5);
  place(145,147.8);
  place(160,135.8);
  const queen=g.activeBoss;
  queen.hearts=2;
  g.takeDamage(3,'web');
  for(let i=0;i<200 && !g.respawns;i++)step();
  assert.equal(g.respawns,1);
  assert.equal(g.player.translation().x,145);
  assert.equal(queen.hearts,queen.rules.hearts);
  assert.ok(g.owned.has('pickaxe'));
  place(183,152.8);step(40,-1);
  assert.ok(g.player.translation().x>=182);
  place(160,152.8);step(40,-1);
  assert.equal(gate.lift,1);
  const {game}=resumeWorld(1479,structuredClone(snapshot(g,1479,210,'pickaxe')));
  try{
    assert.equal(game.player.translation().x,145);
    assert.equal(game.expedition.shortcuts.find(s=>s.id==='roots').door.lift,1);
  }finally{game.dispose();}
});

play('older saves keep collected relics without activating unexplored portals',(g,e,step,place)=>{
  const {relic,from}=portals[0];
  place(relic.x,relic.y);
  const old=structuredClone(snapshot(g,1479,20,'hands'));
  delete old.discovered;
  delete old.installed;
  const r=resumeWorld(1479,old).game;
  try{
    assert.equal(r.expedition.discovered.size,0);
    assert.equal(r.expedition.installed.size,0);
    r.player.setTranslation({x:from.x,y:from.y+.9},true);
    for(let i=0;i<10;i++)r.step(0);
    r.expedition.usePortal(r);
    assert.ok(r.expedition.installed.has(relic.id));
    assert.equal(r.expedition.linked(portals[0]),false);
  }finally{r.dispose();}
});

play('a visited arch requires a separate press after installation and rejects a submerged destination',(g,e,step,place)=>{
  const gate=portals[0],{from,to,relic}=gate;
  place(to.x,to.y+.9);step(8);
  place(from.x,from.y+.9);step(8);
  e.relics.add(relic.id);
  assert.equal(e.usePortal(g),undefined);
  assert.equal(e.usePortal(g),gate);
  g.cave.water[to.x+to.y*g.cave.width]=1;
  assert.ok(!safeLanding(g,to));
  assert.equal(e.usePortal(g),undefined);
  assert.equal(g.crossPortal(gate),false);
  assert.equal(g.player.translation().x,from.x);
});

play('a well timed vine release carries a spin jumper onto the high fig branch',(g,e,step,place)=>{
  g.owned.add('spin');
  place(385,195.9);
  step(9);
  const pos=()=>g.player.translation();
  const launches=[391,402.7];
  for(let i=0;i<320 && pos().x<410;i++){
    const vine=g.jungle.held;
    if(g.grounded && pos().x>launches[0]){
      g.jump();
      launches.shift();
    }
    if(vine && pos().x>vine.x+1.95)g.jump();
    step(1,1,{vertical:1});
  }
  step(40);
  assert.ok(g.grounded && pos().y>205 && pos().x>=410);
  g.jump();
  for(let i=0;i<75 && pos().x<416;i++)step(1,1);
  step(50);
  assert.ok(g.grounded && pos().y>207 && !g.respawns);
});

function recoverCanopy(g,e,step){
  // Deliberately miss the high route. Recover from the water, jump
  // backwards through the fig and descend the east face on the rungs.
  const pos=()=>g.player.translation();
  function cross(x){
    const dir=Math.sign(x-pos().x);
    for(let i=0;(x-pos().x)*dir>.05;i++){
      assert.ok(i<500,'blocked en route to '+x);
      step(1,dir);
    }
  }
  g.owned.add('spin');
  cross(414);
  step(140,0,{vertical:1});
  for(const [x,y] of [[410,200],[405,202],[410,205],[416,207]]){
    g.jump();
    cross(x);
    step(75);
    assert.ok(g.grounded && Math.abs(pos().y-y-.8)<.2);
  }
  cross(419);
  step(90,0,{vertical:-1});
  cross(420.9);
  step(112,0,{vertical:-1});
  cross(422);
  assert.equal(g.hearts,3);
  assert.equal(e.checkpoint.x,422);
  assert.ok(!e.available('tank'));
}

function recoverOrchidHeart(g,e,step){
  const pos=()=>g.player.translation();
  function walk(x){
    const dir=Math.sign(x-pos().x);
    for(let i=0;i<145 && (x-pos().x)*dir>.04;i++)step(1,dir);
    step(15);
  }
  function jump(x){
    g.jump();
    const dir=Math.sign(x-pos().x);
    for(let i=0;i<150;i++){
      step(1,(x-pos().x)*dir>.2?dir:0);
      if(i>6 && g.grounded)break;
    }
    step(12);
  }
  walk(431);step(92,0,{vertical:-1});
  walk(427);step(100,0,{vertical:-1});
  walk(429);g.requestStance('roll');walk(432.8);
  g.requestStance('stand');step(14);
  jump(435);jump(439.5);
  assert.ok(!e.available('orchidHeart') && !g.activeBoss);
  assert.ok(g.machinery.use(g));step(96);
  assert.ok(e.relics.has('orchidHeart') && !g.machinery.use(g));
  jump(435);walk(433);
  g.requestStance('roll');walk(428.6);
  g.requestStance('stand');step(15);walk(427);step(120,0,{vertical:1});
  walk(431);step(105,0,{vertical:1});
  assert.ok(pos().y>193 && !g.activeBoss);
}

play('the Viper sleeps through a visit and the stone gate stays shut until victory',(g,e,step,place)=>{
  place(440,191.9);step(230,1);
  assert.ok(g.player.translation().x>455 && g.player.translation().x<456.5);
  assert.ok(!e.shrineDoor.lift && !e.available('orchidHeart') && !g.activeBoss);
  assert.equal(g.hearts,g.maxHearts);
  e.relics.add('orchidHeart');step(8);
  assert.ok(g.activeBoss?.guardian.kind==='orchid' && !e.shrineDoor.lift);
});

play('swing from the tomb exit, defeat the Orchid Viper, dive for the roost and glide to the mountains',(g,e,step,place)=>{
  const pos=()=>g.player.translation();
  function cross(x){
    const dir=Math.sign(x-pos().x);
    for(let i=0;(x-pos().x)*dir>.05;i++){
      assert.ok(i<500,'blocked en route to '+x);
      step(1,dir);
    }
  }
  g.owned.add('pickaxe');
  place(385,195.9);
  step(9);
  const launches=[391,403.6],caught=[];
  for(let i=0;i<460 && pos().x<421.95;i++){
    const vine=g.jungle.held;
    if(g.grounded && pos().x>launches[0]){
      g.jump();
      launches.shift();
    }
    if(vine && pos().x>vine.x+1.95){
      caught.push(vine.x);
      g.jump();
    }
    step(1,1,{vertical:1});
  }
  assert.deepEqual(caught,[395.5,408.5]);
  assert.ok(pos().y<192);
  recoverCanopy(g,e,step);
  g.owned.add('roll');g.owned.add('spin');
  recoverOrchidHeart(g,e,step);
  cross(429);
  g.jump();
  step(42,1);
  const phases=defeatGuardian(g,'orchid',(axis,input)=>step(1,axis,input));
  finishBoss(g);
  assert.ok(phases.has('spit') && phases.has('snap') && e.won.has('serpent'));
  assert.equal(g.maxHearts,3);
  cross(449);
  step(44);
  assert.ok(g.openGuardianChest());
  assert.equal(g.hearts,4);
  assert.ok(e.relics.has('tank') && e.shrineDoor.lift===1);
  const {game:back}=resumeWorld(1479,snapshot(g,1479,0,'pickaxe'));
  try{
    assert.equal(back.expedition.shrineDoor.lift,1);
    assert.ok(back.expedition.relics.has('orchidHeart'));
  }finally{back.dispose();}
  cross(459.5);
  step(18);
  for(let i=0;i<790 && pos().y>181.6;i++)step();
  cross(481);
  assert.ok(g.inWater && pos().y<183);
  let air=g.oxygen;
  for(let i=0;i<340 && pos().y<202.8;i++){
    step(1,0,{vertical:1,stroke:true});
    air=Math.min(air,g.oxygen);
  }
  assert.ok(air>6 && air<12,'the swim uses more than one standard air supply');
  cross(477);
  g.jump();
  for(let i=0;i<130 && pos().x>467.05;i++){
    const vine=g.jungle.held;
    if(vine && pos().x<vine.x-1.6){
      caught.push(vine.x);
      g.jump();
    }
    step(1,-1,{vertical:1});
  }
  assert.equal(caught.at(-1),472.5);
  step(124,0,{vertical:1});
  cross(479);
  step(150,0,{vertical:1});
  cross(476);
  step(20);
  assert.ok(e.relics.has('glider'));
  g.jump();
  for(let i=0;i<480;i++){
    step(1,1,{stroke:true});
    if(i>20 && g.grounded)break;
  }
  assert.ok(g.grounded && pos().x>510 && pos().y>198);
  assert.equal(g.respawns,0);
  assert.equal(g.hearts,4);
});

play('missed swings and a missed shaft jump have recovery ladders',(g,e,step,place)=>{
  place(388,195.9);
  step(9);
  const ladders=new Set();
  for(let i=0;i<600 && g.player.translation().x<421.95;i++){
    step(1,1,{vertical:1,stroke:true});
    if(g.ladder)ladders.add(g.ladder.x);
  }
  assert.deepEqual([...ladders],[399,414]);
  assert.ok(g.player.translation().x<415 && !e.checkpoint);
  recoverCanopy(g,e,step);
  for(let i=0;i<100 && g.player.translation().x<430.95;i++)step(1,1);
  step(24);
  assert.equal(Math.floor(g.player.translation().y),187);
  step(105,0,{vertical:1});
  assert.ok(g.player.translation().y>193 && !g.respawns);
});

play('gravity boots can reach both spring ladders from the bed without swimming',(g,e,step,place)=>{
  g.owned.add('gravityBoots');
  for(const [x,dir,ladder] of [[460,-1,458],[478,1,481]]){
    place(x,181);
    for(let i=0;i<100 && (ladder-g.player.translation().x)*dir>.05;i++)step(1,dir);
    step(175,0,{vertical:1});
    assert.ok(g.player.translation().y>191 && !g.respawns);
  }
});

test('a v8 jungle save keeps its camp, tank and defeated serpent when the spring opens',()=>{
  const seed=1479;
  const old=new Game(seed,openWorld(seed,8).level);
  let data;
  try{
    old.expedition.camp=6;
    old.expedition.won.add('serpent');
    old.expedition.relics.add('tank');
    old.cave.change(421,95,Material.Air);
    data=structuredClone({...snapshot(old,seed,180,'hands'),version:8});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.player.translation().x,422);
    assert.equal(game.maxOxygen,24);
    assert.equal(game.cave.solid[421+191*640],Material.Air);
    assert.ok(game.cave.isWaterAt(470,181));
    assert.equal(game.jungle.plan.vines.length,3);
    game.player.setTranslation({x:447,y:191.9},true);
    game.step(0);
    assert.ok(!game.activeBoss && game.expedition.won.has('serpent'));
  }finally{game.dispose();}
});

test('a v9 save moves an unclaimed jet pack to the new summit and preserves the old mountain camp',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,9).level);
  let data;
  try{
    old.expedition.camp=7;
    old.expedition.won.add('yeti');
    old.cave.change(534,111,Material.Air);
    data=structuredClone({...snapshot(old,seed,180,'hands'),version:9});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.player.translation().x,535);
    assert.equal(game.cave.solid[534+207*640],Material.Air);
    game.player.setTranslation({x:630,y:312.8},true);
    game.step(0);
    assert.equal(game.openGuardianChest().item,'jet');
    assert.ok(!game.activeBoss && game.owned.has('jet'));
  }finally{game.dispose();}
});

test('a v10 return to the crypt keeps the key and excavation while adding the secret chapel',()=>{
  const seed=1479,old=new Game(seed,openWorld(seed,10).level);
  let data;
  try{
    old.player.setTranslation({x:304,y:13.8},true);
    old.expedition.camp=5;
    old.expedition.won.add('wizard');
    old.expedition.relics.add('key');
    old.expedition.relics.add('runner');
    old.cave.change(315,13,Material.Air);
    data=structuredClone({...snapshot(old,seed,180,'hands'),version:10});
  }finally{old.dispose();}
  const {game}=resumeWorld(seed,data);
  try{
    assert.equal(game.player.translation().x,304);
    assert.ok(game.expedition.won.has('wizard') && game.keysCarried===1);
    assert.ok(!game.keyDoor.unlocked);
    assert.equal(game.cave.solid[315+109*640],Material.Air);
    const arch=portals.find(p=>p.from.id==='sky');
    assert.ok(safeLanding(game,arch.to) && safeLanding(game,arch.from));
    assert.ok(game.expedition.relics.has(arch.relic.id));
    assert.ok(!game.expedition.linked(arch));
  }finally{game.dispose();}
});

function hike(g,step,x){
  for(let i=0;i<460 && g.player.translation().x<x-.05;i++)step(1,1);
  assert.ok(Math.abs(g.player.translation().x-x)<.15,'walk to '+x);
}

play('the mountain tunnel leads from the glider landing through the seam and across Mirror Lake',(g,e,step,place)=>{
  e.relics.add('glider');
  g.owned.add('pickaxe');g.owned.add('drill');
  place(517.4,205.9);step(9);
  hike(g,step,526);g.jump();step(50,1);
  hike(g,step,540);
  for(let i=0;i<190 && g.player.translation().x<548;i++){
    if(i%21===6)g.strikeMonster({x:1,y:0},'pickaxe',true);
    step(1,1);
  }
  assert.equal(g.cave.solid[554+214*640],Material.Tungsten);
  const troll=g.monsters.find(m=>m.caveTroll && m.x>550);
  for(let i=0;i<520 && g.player.translation().x<559;i++){
    const x=g.player.translation().x;
    const inReach=troll.hearts && troll.x-x<1.6;
    if(inReach && i%21===6)g.strikeMonster({x:1,y:0},'pickaxe',true);
    step(1,inReach ? 0 : 1,{drill:!inReach && x<556,drillAim:{x:1,y:0}});
  }
  assert.ok(g.player.translation().x>=559 && g.player.translation().y<216);
  hike(g,step,564);
  for(let i=0;i<580 && g.player.translation().x<604;i++){
    if(i%21===6)g.strikeMonster({x:1,y:0},'pickaxe',true);
    if(i%25===1 && (g.grounded || g.inWater))g.jump();
    step(1,1,{stroke:true});
  }
  hike(g,step,606);step(45);
  assert.deepEqual(e.checkpoint,{x:606,y:226.9});
  assert.equal(g.respawns,0);
});

play('spin over the mountain seam, glide across the lake and recover a missed jump over the shaft',(g,e,step,place)=>{
  e.relics.add('glider');g.owned.add('spin');
  place(548,214.8);step(125,0,{vertical:1});
  hike(g,step,551);g.jump();step(42,1);
  hike(g,step,559);g.jump();step(319,1,{stroke:true});
  assert.ok(e.gliding && g.player.translation().x>591);
  step(174,1);
  assert.ok(g.grounded && Math.abs(g.player.translation().y-218.8)<.1);
  step(7,-1);step(90,0,{vertical:1});
  hike(g,step,606);
  assert.equal(e.checkpoint.x,606);
  assert.equal(g.respawns,0);
});

play('six hook ascents and spin jumps connect the lake camp to the Bellwing summit',(g,e,step,place)=>{
  g.owned.add('spin');g.owned.add('grapple');
  const pos=()=>g.player.translation();
  function walk(x){
    const dir=Math.sign(x-pos().x);
    for(let i=0;i<145 && (x-pos().x)*dir>.04;i++)step(1,dir);
    step(15);
    assert.ok(Math.abs(pos().x-x)<.8,'reach takeoff at '+x);
  }
  function leap(x,hook=false){
    if(hook){
      g.useGrapple({x:0,y:1});step(158,0,{grappleReel:1});
      assert.ok(g.grapple.attached,'grip above '+pos().x);
    }
    g.jump();
    const dir=Math.sign(x-pos().x);
    for(let i=0;i<150;i++){
      step(1,(x-pos().x)*dir>.2?dir:0);
      if(i>6 && g.grounded)break;
    }
    step(12);
    assert.ok(!g.activeBoss && !g.respawns);
  }
  place(606,226.9);step(12);
  hike(g,step,620);step(155,0,{vertical:1});walk(626);
  leap(620,true);walk(617);leap(612);walk(612);
  leap(607,true);walk(604);leap(601);leap(597);walk(598);
  leap(603,true);walk(606);leap(610);walk(612);leap(616);walk(615);
  leap(619,true);walk(621);leap(626);leap(630);walk(629);
  leap(625,true);walk(621);leap(617);leap(612);walk(611);
  leap(607,true);leap(603);leap(608);leap(616);walk(620);
  assert.ok(e.visited.has(camps.length-2) && e.visited.has(camps.length-1));
  step(155,0,{vertical:1});hike(g,step,622);
  assert.equal(g.activeBoss?.guardian.kind,'bellwing');
  const {game:back}=resumeWorld(1479,snapshot(g,1479,0,'grapple'));
  try{assert.deepEqual(back.expedition.checkpoint,{x:608,y:306.9});}finally{back.dispose();}
});

play('Bellwing waits for the summit and the ladder lets a fallen climber return',(g,e,step,place)=>{
  place(615,302.9);step(9);
  assert.ok(!g.activeBoss);
  hike(g,step,620);step(155,0,{vertical:1});
  hike(g,step,622);
  const boss=g.activeBoss;
  assert.equal(boss.guardian.kind,'bellwing');
  place(615,302.9);step(12);
  assert.equal(g.activeBoss,boss);
  hike(g,step,620);step(155,0,{vertical:1});
  assert.ok(g.player.translation().y>313 && g.activeBoss===boss);
});

for(const grapple of [false,true])play('beat the Bellwing with '+(grapple?'the hook':'snowballs')+' and fly to the heart',(g,e,step,place)=>{
  e.relics.add('glider');
  if(grapple){g.owned.add('spin');g.owned.add('grapple');}
  place(608,306.9);step(9);
  g.jump();step(58,1);step(48);
  hike(g,step,620);step(155,0,{vertical:1});
  hike(g,step,626);step(8);
  assert.ok(!g.pickups.some(p=>p.kind==='jet'));
  const boss=g.activeBoss,b=boss.guardian;
  const phases=new Set();
  for(let i=0;i<7200 && boss.hearts && !g.respawns;i++){
    phases.add(b.phase);
    const p=g.player.translation();
    if(g.grounded && b.shots.some(s=>s.x>p.x && s.x-p.x<2.2 && s.vx<0))g.jump();
    if(b.open && boss.ready && g.grounded){
      if(grapple){
        if(!g.grapple.deployed)g.useGrapple({x:1,y:0});
      }else if(!g.snowballs.length && g.scoopSnowball())g.throwSnowball({x:1,y:0});
    }
    const duck=b.phase==='rise'||b.phase==='swoop';
    step(1,0,{vertical:duck?-1:0});
  }
  assert.equal(boss.hearts,0);
  assert.equal(phases.size,6);
  assert.equal(g.hearts,3);
  assert.ok(!g.pickups.some(p=>p.kind==='jet'));
  finishBoss(g);
  hike(g,step,630);step(15);
  assert.equal(g.openGuardianChest().item,'jet');
  assert.ok(e.won.has('yeti') && g.owned.has('jet'));
  step(94,-1,{jet:true});step(72,-1,{stroke:true});step(145,0,{stroke:true});
  assert.ok(g.grounded && g.player.translation().y>319);
  step(61,-1,{jet:true});step(84,-1,{stroke:true});step(245,0,{stroke:true});
  assert.ok(e.relics.has('heart3') && !g.respawns);
  const {game}=resumeWorld(1479,structuredClone(snapshot(g,1479,50,'hands')));
  try{
    assert.ok(game.owned.has('jet') && game.expedition.won.has('yeti'));
    assert.equal(game.expedition.checkpoint.x,608);
    assert.ok(!game.pickups.some(p=>p.kind==='jet'));
    game.player.setTranslation({x:630,y:312.8},true);
    game.step(0);
    assert.ok(!game.activeBoss && !game.pickedUp.includes('jet'));
  }finally{game.dispose();}
});

play('gliding slows descent only while jump is held',(g,e,step,place)=>{
  place(476,219.8);
  place(500,233);step(55,0,{stroke:true});
  assert.ok(e.gliding && g.player.linvel().y> -3);
  step(20);assert.ok(!e.gliding && g.player.linvel().y< -6);
});

play('a maul through the lair camp preserves damage and does not restore the player',(g,e,step,place)=>{
  place(215.2,217.81);
  const bear=g.activeBoss;
  assert.equal(bear?.boss,'bear');
  bear.hit(bear.facing,'pickaxe');
  const hp=bear.hearts;
  for(let i=0;i<220 && !g.combatGrace;i++)step();
  assert.ok(g.combatGrace && g.lastDamage==='bite');
  step(65);
  assert.ok(g.player.translation().x<214);
  assert.equal(g.activeBoss,bear);
  assert.equal(bear.hearts,hp);
  assert.ok(g.hearts<g.maxHearts);
  place(207,217.81);
  assert.ok(!g.activeBoss);
  assert.equal(bear.hearts,bear.rules.hearts);
});
