import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game} from '../src/game.ts';
import {Goldshaft} from '../src/goldshaft.ts';
import {caches} from '../src/forgotten-depths.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {WIDTH} from '../src/generator.ts';
import {completeStoryMap,newStorySave,readStorySave,storyChapter,STORY_ORDER} from '../src/story.ts';
import {arenas,bossChests} from '../src/exploration.ts';
import {GuardianReveal} from '../src/guardian-reveal.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';

await RAPIER.init();

test('every playable Story map has a supported heart clear of hazards and pickups',()=>{
  const maps=debugMaps();
  for(const id of STORY_ORDER.slice(1,-1)){
    const map=maps.find(m=>m.id===id);
    for(const gear of [[],map.gear]){
      const {level,name}=storyChapter(id,gear);
      const {healing:h,layout:{solid,lava}}=level;
      assert.ok(h,name);
      const i=Math.floor(h.x)+WIDTH*Math.floor(h.y);
      assert.ok(solid[i-WIDTH] && !solid[i] && !solid[i+WIDTH] && !lava[i],name);
      for(const p of level.pickups)assert.ok(Math.hypot(p.x-h.x,p.y-h.y)>1,name);
    }
  }
});

test('a map heart waits at full health and heals one heart once',t=>{
  const {level}=storyChapter(1);
  const g=new Game(undefined,level);
  t.after(()=>g.dispose());
  for(let i=0;i<800;i++)g.step(0);
  assert.equal(g.rewards.drops.length,1);
  g.player.setTranslation(level.healing,true);
  for(let i=0;i<20;i++)g.step(0);
  assert.equal(g.rewards.drops.length,1);
  g.hearts=1.5;
  for(let i=0;i<20;i++)g.step(0);
  assert.equal(g.hearts,2.5);
  assert.equal(g.rewards.drops.length,0);
});

test('a Story boss gives a single permanent heart after its ending, even across a rematch and reload',t=>{
  const make=()=>{
    const g=new Game(undefined,storyChapter(17,['pickaxe']).level);
    t.after(()=>g.dispose());
    return g;
  };
  const defeat=g=>{
    const boss=g.webSpider;
    boss.hearts=1;
    g.damageMonster(boss,1,'pickaxe');
    assert.ok(g.bossEnding);
    for(let i=0;i<300 && g.bossEnding;i++)g.step(0);
    assert.ok(!g.bossEnding);
  };
  const g=make();
  let flights=0;
  g.rewards.onHeal=(_p,slot,permanent)=>{assert.ok(permanent && slot===3);flights++};
  defeat(g);
  assert.equal(flights,1);
  assert.equal(g.hearts,4);
  assert.equal(g.rewards.drops.filter(d=>d.vx && !d.full).length,4);
  const save=readStorySave(JSON.stringify({...newStorySave(),chapter:17,bossHearts:[...g.storyBossHearts,'webSpider','bad']}));
  assert.deepEqual(completeStoryMap(save).bossHearts,['webSpider']);
  const rematch=make();
  rematch.restoreBossHearts(save.bossHearts);
  defeat(rematch);
  assert.equal(rematch.maxHearts,4);
});

test('hidden caches also release a healing heart for an injured explorer or miner',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const [,x,y]=caches[0];
  const flights=[];
  g.rewards.onChestGold=(p,source)=>flights.push({p,source});
  g.hearts=2;
  for(let i=0;i<2;i++)g.expedition.purse.tick(g,1/60);
  g.player.setTranslation({x,y:y+.8},true);
  for(let i=0;i<2;i++)g.expedition.purse.tick(g,1/60);
  assert.equal(g.rewards.drops.filter(d=>d.full).length,1);
  assert.deepEqual(flights,[{p:{x,y:y+.5},source:'cache'}]);
  const mine=new Goldshaft(1479);
  const miner=new Game(mine.seed,mine.level());
  t.after(()=>miner.dispose());
  const site=mine.caches[0];
  mine.onTreasure=(p,_gem,source)=>flights.push({p,source});
  miner.hearts=2;
  miner.player.setTranslation({x:site.x,y:site.y+.8},true);
  miner.step(0);
  assert.equal(miner.rewards.drops.filter(d=>d.full).length,1);
  for(let i=0;i<55;i++)miner.step(0);
  assert.equal(miner.hearts,3);
  assert.equal(flights.length,2);
  assert.deepEqual(flights[1],{p:{x:site.x,y:site.y+mine.offset+.5},source:'cache'});
});

test('guardian reveals present each reward once in order and skip missing rewards',()=>{
  for(const item of ['roll',{id:'gloves'},undefined])for(const heart of [true,false]){
    const scene=new GuardianReveal({item,heart,x:1,y:2,gold:5});
    const seen=[];
    for(let i=0;i<80;i++){
      const beat=scene.advance(.043);
      if(beat.item)seen.push(beat.item);
      if(beat.heart)seen.push('heart');
      if(beat.gold)seen.push('gold');
    }
    assert.deepEqual(seen,[item,heart && 'heart','gold'].filter(Boolean));
  }
});

test('Expedition saves both the ability and permanent heart until the chest is opened',t=>{
  const seed=1479;
  const {game:g}=resumeWorld(seed);
  t.after(()=>g.dispose());
  const e=g.expedition;
  for(const c of bossChests){
    for(const x of [c.x-1,c.x]){
      const i=x+c.y*g.cave.width;
      assert.ok(g.cave.solid[i-g.cave.width] && !g.cave.solid[i],c.id);
    }
  }
  const a=arenas.find(a=>a.id==='webSpider');
  const chest=bossChests.find(c=>c.id===a.id);
  const flights=[];
  const record=(p,source)=>flights.push({p,source});
  g.rewards.onChestGold=record;
  e.victory(g,a);
  assert.ok(!g.pickups.some(p=>p.kind==='roll'));
  assert.equal(g.maxHearts,3);
  const coins=e.purse.coins;
  const approach=game=>{
    const p={x:chest.x,y:chest.y+.8};
    game.player.setTranslation(p,true);
    game.expedition.update(game,p,0,1/60);
  };
  assert.ok(!g.openGuardianChest());
  approach(g);
  assert.equal(g.guardianChest(),chest);
  assert.equal(e.purse.coins,coins);
  assert.equal(g.maxHearts,3);
  const closed=snapshot(g,seed,0,'hands');
  const {game:back}=resumeWorld(seed,closed);
  t.after(()=>back.dispose());
  back.rewards.onChestGold=record;
  assert.equal(back.maxHearts,3);
  approach(back);
  assert.ok(!back.owned.has('roll'));
  const claim=back.openGuardianChest();
  assert.equal(claim.item,'roll');
  assert.ok(claim.heart && back.owned.has('roll'));
  assert.equal(back.hearts,4);
  assert.equal(back.maxHearts,4);
  assert.ok(!back.openGuardianChest());
  assert.equal(back.expedition.purse.coins,coins+5);
  const {game:r}=resumeWorld(seed,snapshot(back,seed,0,'hands'));
  t.after(()=>r.dispose());
  assert.equal(r.maxHearts,4);
  assert.ok(r.owned.has('roll') && !r.pickups.some(p=>p.kind==='roll'));
  assert.ok(r.expedition.looted.has(a.id));
  r.rewards.onChestGold=record;
  approach(r);
  assert.ok(!r.openGuardianChest());
  assert.equal(r.expedition.purse.coins,coins+5);
  assert.deepEqual(flights,[{p:{x:chest.x,y:chest.y+.9},source:'chest'}]);
  const {game:old}=resumeWorld(seed,{...closed,looted:[a.id],pendingHearts:undefined});
  t.after(()=>old.dispose());
  assert.equal(old.pickups.filter(p=>p.kind==='roll').length,1);
  const {game:legacy}=resumeWorld(seed,{...closed,pendingHearts:undefined,gear:['roll']});
  t.after(()=>legacy.dispose());
  assert.equal(legacy.maxHearts,4);
  approach(legacy);
  const coinsOnly=legacy.openGuardianChest();
  assert.ok(coinsOnly && !coinsOnly.item && !coinsOnly.heart);
  assert.equal(legacy.maxHearts,4);
  assert.equal(legacy.expedition.purse.coins,coins+5);
});
