import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {centipedeTrial} from '../src/centipede-trial.ts';
import {BossIntroductions} from '../src/boss-intro.ts';
import {Material} from '../src/generator.ts';
import {Game,STEP} from '../src/game.ts';
import {openWorld} from '../src/open-world.ts';
import {snapshot,resumeWorld} from '../src/open-world-save.ts';

await RAPIER.init();

test('a cleared coast stays cleared when the new wreck and gallery appear',t=>{
  const {level}=openWorld(1479,33);
  const original=new Game(1479,level);
  t.after(()=>original.dispose());
  const save=snapshot(original,1479,80,'hands');
  save.version=33;
  save.gear=['shovel','pickaxe','roll','spin','gravityBoots','grapple'];
  save.won=['webSpider','captain'];
  const {game:g}=resumeWorld(1479,save);
  t.after(()=>g.dispose());
  assert.equal(g.expedition.sealCount,2);
  assert.ok(g.owned.has('grapple') && g.owned.has('roll'));
  assert.ok(!g.monsters.find(m=>m.ghost).hearts && !g.webSpider.hearts);
  assert.ok(g.monsters.find(m=>m.centipede).hearts);
  assert.equal(g.cave.solid[231+154*g.cave.width],Material.Air);
});

test('the Timberworks branch needs Ball Roll and leads into the borer gallery',t=>{
  for(const seed of [1479,352,3488]){
    const {level}=openWorld(seed);
    level.spawn={x:209.5,y:154.83};
    level.startingGear=['shovel','pickaxe','roll'];
    const g=new Game(seed,level);
    t.after(()=>g.dispose());
    for(let i=0;i<180;i++)g.step(1,{vertical:i<40 ? 0 : -1});
    assert.ok(g.crouching && g.player.translation().x>216 && g.player.translation().x<217.5 && !g.activeBoss);
    for(let i=0;i<100 && !g.activeBoss;i++)g.step(1,{roll:true});
    assert.equal(g.activeBoss?.bossId,'centipede');
  }
});

test('the borer breaks clay, stalls on a dug seam and leaves the supporting rock intact',t=>{
  const {game:g}=centipedeTrial(1479);
  t.after(()=>g.dispose());
  const m=g.monsters.find(m=>m.centipede),e=m.centipede,{width,solid}=g.cave;
  assert.ok(g.webs && g.webSpider && !g.webSpider.centipede);
  for(let f=0;f<25;f++)g.step(f<20 ? 1 : 0);
  const reveal=new BossIntroductions().begin(g);
  assert.equal(reveal.name,'Iron Centipede');
  assert.equal(reveal.title,'Borer of the Forgotten Kingdom');
  assert.equal(m.hit(1,'pickaxe'),true);
  assert.ok(m.blockFlash);
  assert.equal(m.hearts,m.rules.hearts);
  const target=g.digTarget(0,-1,'pickaxe',true);
  assert.equal(solid[target.x+target.y*width],Material.Clay);
  assert.ok(g.dig(target.x,target.y,'pickaxe',{x:0,y:-1},true));
  for(let f=25;f<155;f++)g.step(f>25 && f<50 ? -1 : 0);
  assert.equal(e.phase,'jam');
  assert.equal(Math.floor(e.head.x),target.x);
  assert.ok(e.head.y<e.floor+.1);
  assert.equal(solid[target.x+(target.y-1)*width],Material.Bedrock);
  assert.equal(solid[e.home-3+e.floor*width],Material.Air);
  assert.equal(g.hearts,g.maxHearts);
  assert.equal(m.damageCentersFrom(g.player.translation().x).length,3);
  for(let f=0;f<13;f++)g.step(1);
  assert.ok(g.strikeMonster({x:1,y:0},'pickaxe',true));
  assert.ok(m.hearts<m.rules.hearts);
  g.expedition.leave(g);
  assert.equal(m.hearts,m.rules.hearts);
  assert.equal(e.phase,'windup');
  assert.equal(e.head.x,e.home);
});

test('the first rush costs at most one heart and the drop commits before the dodge',t=>{
  const {game:g}=centipedeTrial(1479);
  t.after(()=>g.dispose());
  const e=g.monsters.find(m=>m.centipede).centipede;
  for(let i=0;i<600 && e.phase!=='brace';i++)g.step(0);
  assert.equal(g.hearts,g.maxHearts-1);
  assert.equal(e.phase,'brace');
  const aim=e.head.x;
  for(let i=0;i<120 && e.phase!=='recover';i++){
    g.step(1);
    assert.equal(e.head.x,aim);
  }
  assert.equal(e.phase,'recover');
  assert.ok(g.player.translation().x>aim+2);
  assert.equal(g.hearts,g.maxHearts-1);
});

test('the borer yields an optional heart after the ending and leaves the Queen’s seal intact',t=>{
  const {game:g}=centipedeTrial(1479);
  t.after(()=>g.dispose());
  const m=g.monsters.find(m=>m.centipede),e=m.centipede,seen=new Set();
  let nextSwing=0,kill,ending=false;
  for(let f=0;f<60/STEP && !g.expedition.relics.has('heart13');f++){
    const p=g.player.translation(),dx=e.head.x-p.x;
    seen.add(e.phase);
    if(e.phase==='rush' && Math.abs(dx)<2.9 && e.direction*dx<0 && g.grounded)g.jump();
    const want=e.phase==='turn' ? e.head.x-3.3*e.direction :
      e.phase==='recover' ? e.head.x-e.direction*1.35 :
      e.phase==='brace' || e.phase==='drop' ? e.head.x-e.direction*2.7 : p.x;
    const target=m.hearts ? Math.min(e.right-.7,Math.max(e.left+.7,want)) : e.home+2;
    if(e.open && f>nextSwing && m.hearts){
      const pt=e.links[e.phase==='turn'?3:1];
      if(g.strikeMonster({x:pt.x-p.x,y:pt.y-p.y},'pickaxe',true))nextSwing=f+22;
    }
    g.step(Math.abs(target-p.x)>.17 ? Math.sign(target-p.x) : 0);
    if(g.guardianChest() && !g.rewardReveal){
      assert.equal(g.maxHearts,3);
      assert.ok(g.openGuardianChest());
    }
    if(g.bossEnding){
      kill ??= f*STEP;
      ending=true;
      assert.ok(!g.expedition.available('heart13'));
      assert.equal(g.expedition.sealCount,0);
    }
  }
  assert.ok(ending && kill>=30 && kill<60);
  for(const phase of ['turn','climb','ceiling','brace','drop','recover'])assert.ok(seen.has(phase));
  assert.equal(g.respawns,0);
  assert.equal(g.expedition.sealCount,0);
  assert.ok(g.expedition.won.has('centipede') && !g.expedition.won.has('webSpider'));
  assert.equal(g.maxHearts,4);
  const {game:back}=resumeWorld(1479,snapshot(g,1479,60,'pickaxe'));
  t.after(()=>back.dispose());
  assert.ok(back.expedition.won.has('centipede'));
  assert.ok(!back.expedition.won.has('webSpider'));
  assert.equal(back.maxHearts,4);
  assert.equal(back.expedition.sealCount,0);
  assert.ok(!back.expedition.available('heart13'));
  assert.ok(g.owned.has('roll') && !g.owned.has('ballBoost'));
  for(let i=0;i<90 && g.player.translation().x>=e.left-2;i++)g.step(-1,{roll:true});
  assert.ok(g.rolling && g.player.translation().x<e.left-2);
});
