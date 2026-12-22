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
    assert.deepEqual(variants('spider'),[2,3,4,5]);
    assert.deepEqual(variants('bat'),[2,3]);
    assert.deepEqual(variants('snake'),[4,6]);
    assert.deepEqual(variants('mummy'),[2,5]);
    assert.deepEqual(variants('troll'),[4,6]);
    assert.deepEqual(variants('cactus'),[4]);
    assert.deepEqual(variants('bear'),[8]);
    assert.equal(patrols.find(m=>m.kind==='spider' && m.icy).hearts,5);
    assert.equal(g.monsters.find(m=>m.boss==='bear').hearts,12);
    e.victory(g,e.bosses.get(g.monsters.find(m=>m.boss==='bear')));
    const {game:restored}=resumeWorld(1479,structuredClone(snapshot(g,1479,0,'hands')));
    try{
      assert.equal(restored.monsters.find(m=>m.boss==='bear').hearts,0);
      assert.equal(restored.monsters.find(m=>m.kind==='bear').hearts,8);
    }finally{restored.dispose();}
  }finally{g.dispose();}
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
