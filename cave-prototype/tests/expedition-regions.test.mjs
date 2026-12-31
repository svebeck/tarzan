import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {openWorld} from '../src/open-world.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {divides} from '../src/expedition-regions.ts';
import {Material as M} from '../src/generator.ts';
await RAPIER.init();

test('the underground ribs protect the partitions and leave the interiors mineable',()=>{
  for(const seed of [0,42,1479,27456]){
    const {game:g}=resumeWorld(seed);
    try{
      const c=g.cave,w=c.width;
      for(const {x,from,to,openings} of divides){
        for(let y=from;y<=to;y++){
          if(openings.some(([lo,hi])=>y>=lo && y<=hi))continue;
          const i=x+y*w;
          assert.equal(c.solid[i],M.Bedrock);
          assert.equal(c.water[i]+c.lava[i],0);
          for(const tool of ['drill','pickaxe','shovel'])assert.ok(!c.mineable(i,tool));
        }
      }
      for(const x of [30,130,220,410,535]){
        let count=0;
        for(let y=10;y<160;y++)for(let dx=0;dx<40;dx++)if(c.mineable(x+dx+y*w,'pickaxe'))count++;
        assert.ok(count>300);
      }
    }finally{g.dispose();}
  }
});

test('migration preserves excavations except inside the new structural ribs',()=>{
  const seed=1479,{game}=resumeWorld(seed);
  const old=structuredClone(snapshot(game,seed,10,'hands'));
  game.dispose();
  const base=openWorld(seed,35).level.layout;
  Object.assign(old,{version:35,chart:old.chart.slice(0,base.solid.length),solid:base.solid,water:base.water,swamp:base.swamp,lava:base.lava});
  const rib=98+10*640;
  const rock=base.solid.findIndex((m,i)=>m===M.Stone && i%640===64 && i>4*640 && i<20*640);
  assert.ok(rock>0);
  old.solid[rock]=old.solid[rib]=0;
  old.water[rib]=1;
  const {game:g}=resumeWorld(seed,old);
  try{
    assert.equal(g.cave.solid[rock],0);
    assert.equal(g.cave.solid[rib],M.Bedrock);
    assert.equal(g.cave.water[rib],0);
  }finally{g.dispose();}
});

test('the cliff bolt refuses a west approach and saves a shortcut from inside',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const bolt=()=>g.expedition.shortcuts.find(s=>s.id==='den').door;
  g.player.setTranslation({x:207.5,y:217.81},true);
  for(let i=0;i<60;i++)g.step(1);
  assert.ok(!bolt().unlocked && g.player.translation().x<209);
  g.player.setTranslation({x:212,y:217.81},true);
  for(let i=0;i<95;i++)g.step(-1);
  assert.ok(bolt().unlocked && g.player.translation().x<209);
  const {game:r}=resumeWorld(1479,structuredClone(snapshot(g,1479,2,'hands')));
  t.after(()=>r.dispose());
  assert.equal(r.expedition.shortcuts.find(s=>s.id==='den').door.lift,1);
});

test('the valve needs a descent against the current and the gates physically protect the cathedral',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const city=g.expedition.city,c=g.cave,w=c.width;
  function canTunnel(){
    const queue=[112+19*w],seen=new Set(queue);
    for(const i of queue){
      if(i===82+32*w)return true;
      for(const d of [1,-1,w,-w]){
        const j=i+d;
        if(!seen.has(j) && (!c.solid[j] || c.mineable(j,'drill') || c.mineable(j,'pickaxe'))){
          queue.push(j);seen.add(j);
        }
      }
    }
    return false;
  }
  assert.ok(!canTunnel());
  g.player.setTranslation({x:60,y:64.8},true);
  for(let i=0;i<180;i++)g.step(0,{vertical:-1});
  assert.ok(g.player.translation().y>54 && !city.use(g));
  g.owned.add('gravityBoots');
  for(let i=0;i<165;i++)g.step(0);
  assert.ok(city.use(g) && !city.use(g));
  const oxygen=g.oxygen;
  for(let i=0;i<320;i++)g.step(1);
  assert.ok(city.drop>.45 && city.lift===0 && city.busy && !canTunnel());
  const partial=structuredClone(snapshot(g,1479,11,'hands'));
  const {game:r}=resumeWorld(1479,partial);
  t.after(()=>r.dispose());
  assert.ok(r.expedition.city.opened && !r.cave.solid[86+31*w]);
  for(let i=0;i<580 && city.busy;i++)g.step(0);
  assert.ok(city.opened && !city.use(g) && canTunnel());
  assert.equal(g.oxygen,oxygen);
  assert.ok(!c.isWaterAt(60,40) && c.isWaterAt(80,32));
  assert.equal(city.float.y,34.5);
  assert.ok(g.monsters.filter(m=>m.fish && m.x<85 && m.y<65).every(m=>c.isWaterAt(m.x,m.y)));
  c.water[44+55*w]=.32;
  const {game:s}=resumeWorld(1479,structuredClone(snapshot(g,1479,28,'hands')));
  t.after(()=>s.dispose());
  assert.ok(s.expedition.city.opened && !s.cave.solid[62+39*w]);
  assert.equal(s.cave.water[44+55*w],c.water[44+55*w]);
});

test('an earlier Tide rune keeps the cathedral accessible after migration',t=>{
  const {game:g}=resumeWorld(1479);
  t.after(()=>g.dispose());
  const save=structuredClone(snapshot(g,1479,40,'hands'));
  Object.assign(save,{version:37,relics:['tideRune'],cityDrained:undefined});
  const old=openWorld(1479,37).level.layout;
  save.chart=save.chart.slice(0,old.solid.length);
  for(const name of ['solid','water','lava','swamp'])save[name]=old[name];
  const {game:r}=resumeWorld(1479,save);
  t.after(()=>r.dispose());
  assert.ok(r.expedition.city.opened && r.expedition.relics.has('tideRune'));
  assert.ok(!r.cave.solid[86+31*r.cave.width] && !r.cave.isWaterAt(60,40));
});
