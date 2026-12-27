import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {Goldshaft,mineWidth as w} from '../src/goldshaft.ts';
import {Game,STEP} from '../src/game.ts';
await RAPIER.init();

// Natural galleries in the generated 320 m strip.
function gallery(t,seed=1479,x=120,y=135){
  const mine=new Goldshaft(seed);
  mine.offset=320;
  const level=mine.level();
  level.spawn={x:x+.5,y:y+.81};
  const game=new Game(seed,level);
  t.after(()=>game.dispose());
  return {mine,game,p:level.spawn,q:mine.tremors};
}
function charge(q,depth=360){
  for(let n=0;n<24;n++)q.excavated(depth);
}
function tick({q,game,p},seconds){
  for(let n=0;n<Math.round(seconds/STEP);n++)q.step(game,p,STEP);
}
function mouth(mine,r){
  return (mine.surface-r.depth)*w+r.x;
}

test('shallow digs and idle time cannot trigger a deep tremor, real mining can',t=>{
  const site=gallery(t),{q,game,mine}=site;
  charge(q,99);
  tick(site,60);
  assert.equal(q.save().strain,0);
  assert.equal(q.rift,undefined);
  for(let x=28;x<96;x++)game.cave.drillAhead(x,142,1,0);
  assert.ok(q.save().strain>=24);
  game.step(0);
  assert.equal(q.rift?.kind,'water');
  assert.match(mine.notice,/Water/);
});

for(const [kind,seed,x,y,tiles] of [['water',1479,120,135,5],['lava',3,88,137,3],['ore',7,158,137,4]]){
  test(kind+' gives a full warning, opens once and persists across streaming and reload',t=>{
    const site=gallery(t,seed,x,y),{game,mine,q,p}=site;
    const cave=game.cave,cues=[];
    q.onCue=(_p,_kind,cue)=>cues.push(cue);
    charge(q);
    tick(site,3.4);
    assert.equal(q.rift?.kind,kind);
    const i=mouth(mine,q.rift);
    assert.ok(cave.solid[i]);
    assert.equal(cues[0],'warning');
    assert.ok(cues.includes('rattle'));
    const before=cave.mined;
    tick(site,.15);
    assert.equal(cues.at(-1),'break');
    assert.equal(cave.mined-before,tiles);
    assert.equal(cave.solid[i],0);
    assert.equal(q.rift,undefined);
    assert.equal(q.save().strain,0);
    if(kind==='ore')assert.ok(mine.looseOre.some(drop=>drop.gold>=6 && Math.floor(drop.x)===i%w));
    else{
      assert.equal(cave[kind][i],1);
      for(let n=0;n<12;n++)cave.flow(p,undefined,mine.flowAt(p));
      assert.ok(cave[kind][i]<1);
    }
    const cells=[i,i-w,i-1,i+1];
    const sample=c=>cells.map(k=>[c.solid[k],c.water[k],c.lava[k]]);
    const expected=sample(cave);
    const save=mine.save(game);
    const loaded=new Goldshaft(seed,save,mine.cuts);
    assert.deepEqual(sample(loaded.level(save).layout),expected);
    assert.deepEqual(loaded.tremors.save().spent,[4]);
    mine.shift(cave,640);
    mine.shift(cave,320);
    assert.deepEqual(sample(cave),expected);
    charge(q,430);
    assert.equal(q.save().strain,0);
    tick(site,41);
    charge(q);
    tick(site,1);
    assert.equal(q.rift,undefined);
  });
}

test('reloading a warning gives time to retreat and old saves start quiet',t=>{
  const site=gallery(t),{mine,q,game,p}=site;
  charge(q);
  tick(site,3);
  const save=JSON.parse(JSON.stringify(mine.save(game)));
  const loaded=new Goldshaft(mine.seed,save,mine.cuts);
  const resumed=new Game(loaded.seed,loaded.level(save));
  t.after(()=>resumed.dispose());
  const pending=loaded.tremors;
  tick({game:resumed,q:pending,p},2);
  assert.deepEqual(pending.rift,q.rift);
  assert.match(loaded.notice,/Water/);
  const i=mouth(loaded,pending.rift);
  pending.step(resumed,{x:p.x-20,y:p.y},STEP);
  assert.equal(pending.rift,undefined);
  assert.ok(resumed.cave.solid[i]);
  delete save.tremors;
  assert.equal(new Goldshaft(mine.seed,save).tremors.save().spent.length,0);
});

test('a protected tile or new track at the fracture cancels the entire break',t=>{
  for(const reason of ['reserved','rail','reinforced']){
    const site=gallery(t),{game,q,mine}=site;
    charge(q);
    tick(site,2);
    const i=mouth(mine,q.rift);
    if(reason==='reserved')mine.pools.reserved[i+w]=1;
    if(reason==='rail')mine.carts.tracks.push({left:i%w+1.5,gaps:[],ground:[-3],floor:Math.floor(i/w)+4});
    if(reason==='reinforced')mine.armour.set(i,game.cave.solid[i]);
    tick(site,2);
    assert.equal(q.rift,undefined);
    assert.ok(game.cave.solid[i],reason);
    assert.equal(game.cave.mined,0);
  }
});
