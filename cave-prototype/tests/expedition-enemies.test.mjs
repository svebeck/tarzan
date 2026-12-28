import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {openWorld} from '../src/open-world.ts';
import {mineRoosts,mineGold} from '../src/shovel-mine.ts';

await RAPIER.init();

function encounter(name,x,y,check){
  test(name,()=>{
    const {game}=resumeWorld(1479);
    try{
      game.player.setTranslation({x,y},true);
      check(game,(n=1)=>{for(let i=0;i<n;i++)game.step(0);});
    }finally{game.dispose();}
  });
}

test('Expedition patrols have their own health and do not duplicate guardian rewards',()=>{
  const {game:g}=resumeWorld(1479);
  try{
    const e=g.expedition;
    const patrols=g.monsters.filter(m=>!e.bosses.has(m));
    const variants=kind=>[...new Set(patrols.filter(m=>m.kind===kind).map(m=>m.rules.hearts))].sort((a,b)=>a-b);
    assert.deepEqual(variants('spider'),[2,3,5,6]);
    assert.deepEqual(variants('bat'),[2,3,5]);
    assert.deepEqual(variants('wolf'),[3,9]);
    assert.deepEqual(variants('maggot'),[1,2,4]);
    assert.deepEqual(variants('imp'),[6]);
    assert.deepEqual(variants('snake'),[4,8]);
    assert.deepEqual(variants('mummy'),[6]);
    assert.ok(!patrols.some(m=>m.summoned && m.kind==='mummy'));
    assert.deepEqual(variants('troll'),[4,6]);
    assert.deepEqual(variants('cactus'),[4]);
    assert.deepEqual(variants('bear'),[8]);
    assert.equal(patrols.find(m=>m.kind==='spider' && m.icy).hearts,6);
    assert.equal(g.monsters.find(m=>m.boss==='bear').hearts,44);
    e.victory(g,e.bosses.get(g.monsters.find(m=>m.boss==='bear')));
    const {game:restored}=resumeWorld(1479,structuredClone(snapshot(g,1479,0,'hands')));
    try{
      assert.equal(restored.monsters.find(m=>m.boss==='bear').hearts,0);
      assert.equal(restored.monsters.find(m=>m.kind==='bear').hearts,8);
    }finally{restored.dispose();}
  }finally{g.dispose();}
});

test('only wounded veterans catch the quick second swing',()=>{
  const {game:g}=resumeWorld(1479);
  try{
    const captain=g.monsters.find(m=>m.boss==='captain');
    assert.ok(captain.ghost && !captain.arsenal);
    const recruit=g.monsters.find(m=>m.kind==='swordsman' && m.y>96);
    const veterans=['swordsman','axeman'].map(kind=>g.monsters.find(m=>m.kind===kind && m.y<96));
    for(const m of [recruit,...veterans]){
      for(const wounded of [false,true]){
        m.resetBoss();
        if(wounded)m.hearts=m.rules.hearts/2+1;
        assert.ok(m.hit(1,'pickaxe'));
        for(let i=0;i<21;i++)m.step(g.physics,1/60,g.cave);
        const parry=wounded && m!==recruit;
        assert.equal(m.guarding,parry,m.kind);
        const before=m.hearts;
        assert.ok(m.hit(1,'pickaxe'));
        assert.equal(before-m.hearts,parry?.5:1.5);
        assert.equal(m.countering,parry);
      }
    }
    assert.ok(captain.hit(1,'pickaxe') && captain.blockFlash);
    captain.resetBoss();
    assert.ok(!captain.guarding && !captain.countering);
  }finally{g.dispose();}
});

test('Stonebreaker halves the clean hits needed against a crypt axeman',()=>{
  for(const upgraded of [false,true]){
    const {game:g}=resumeWorld(1479);
    try{
      const guard=g.monsters.find(m=>m.kind==='axeman' && m.y===43);
      g.owned.add('pickaxe');
      if(upgraded)g.expedition.relics.add('hammer');
      g.player.setTranslation({x:guard.x+1.5,y:guard.y+.8},true);
      const aim={x:-1,y:0};
      let hits=0;
      for(let f=0,next=0;f<360 && guard.hearts;f++){
        if(f>=next && !guard.guarding && g.strikeMonster(aim,'pickaxe',true)){
          next=f+21;
          hits++;
        }
        g.step(g.player.translation().x-guard.x>1.4?-1:0);
      }
      assert.equal(guard.hearts,0);
      assert.equal(hits,upgraded?4:8);
      assert.equal(g.hearts,g.maxHearts);
    }finally{g.dispose();}
  }
});

test('the crossing has distinct defenders and lava crawlers have rock under them',()=>{
  for(const seed of [0,1479,27456,0xffffffff]){
    const {layout:{width,solid,lava},patrols,roosts}=openWorld(seed).level;
    const crossing=patrols.filter(m=>m.y<10 && m.x>=293 && m.x<348);
    assert.equal(crossing.filter(m=>m.kind==='imp').length,2);
    assert.equal(crossing.filter(m=>m.kind==='wolf' && m.infernal).length,2);
    assert.equal(roosts.filter(m=>m.infernal && m.roof===10).length,2);
    const bugs=patrols.filter(m=>m.kind==='maggot' && m.infernal);
    assert.ok(bugs.some(m=>m.y<30) && bugs.some(m=>m.y>100));
    for(const {x,y} of [...crossing,...bugs]){
      const i=Math.floor(x)+width*y;
      assert.ok(solid[i-width] && !solid[i] && !lava[i],`bad perch at ${x}/${y} in ${seed}`);
    }
  }
});

encounter('demonic bats wait over the lava until the player leaves the ledge',325,5.8,(g,step)=>{
  const bat=g.monsters.find(m=>m.infernal && m.kind==='bat' && m.x>310);
  step(15);
  assert.equal(bat.ceiling.phase,'rest');
  g.player.setTranslation({x:320,y:7.8},true);
  step(24);
  assert.equal(bat.ceiling.phase,'dive');
});

test('gallery ambushes hang from solid ceilings over dry gaps across seeds',()=>{
  for(const seed of [0,1,1479,27456,0xffffffff]){
    const {roosts,layout:{width,solid,water,swamp,lava}}=openWorld(seed).level;
    assert.ok(roosts.some(r=>r.kind==='bat'));
    for(const {x,roof} of roosts){
      const top=Math.floor(x)+roof*width;
      assert.ok(solid[top]);
      const mine=mineRoosts.some(r=>r.x===x && r.roof===roof);
      if(mine)assert.ok(solid[top-6*width]);
      for(let j=1;j<=(mine?5:6);j++){
        const i=top-j*width;
        assert.equal(solid[i]+water[i]+swamp[i]+lava[i],0);
      }
    }
    for(const [,x,y] of mineGold){
      const i=Math.floor(x)+y*width;
      assert.equal(solid[i]+water[i]+swamp[i]+lava[i],0);
      assert.ok(solid[i-width]);
    }
  }
});

encounter('a wounded cave bat retreats and can dive again',47,136,(g,step)=>{
  const bat=g.monsters.find(m=>m.kind==='bat' && m.x<100);
  step(29);
  assert.equal(bat.ceiling.phase,'dive');
  assert.equal(bat.hit(1,'shovel'),true);
  assert.equal(bat.hearts,1);
  assert.equal(bat.ceiling.phase,'return');
  step(60);
  assert.ok(bat.ready && bat.ceiling.folded===1);
  for(let i=0;i<180 && bat.ceiling.phase!=='dive';i++)step();
  assert.equal(bat.ceiling.phase,'dive');
});

for(const [name,x,y,cause] of [
  ['imp',325,5.8,'blade'],['demon wolf',315,4.8,'bite'],
  ['dungeon archer',346,162.8,'arrow'],['skeleton swordsman',268,162.8,'skeleton'],
  ['shore gunner',103,191.8,'cannon'],['battlement archer',307,212.8,'arrow'],
  ['jungle monkey',472,198.8,'coconut'],['valley bear',198,190,'bite'],
  ['channel shark',53,186.7,'bite'],['Mirror Lake ice bat',569,213,'icicle']
]){
  encounter(name+' can hit an exposed player',x,y,(g,step)=>{
    assert.equal(g.castle,undefined);
    for(let i=0;i<180 && g.hearts===3;i++)step();
    assert.equal(g.lastDamage,cause);
    assert.equal(g.hearts,2);
    assert.ok(!g.activeBoss);
  });
}
