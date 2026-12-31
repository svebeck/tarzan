import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier2d-compat';
import {openWorld} from '../src/open-world.ts';
import {resumeWorld,snapshot} from '../src/open-world-save.ts';
import {bolts} from '../src/relic-portals.ts';
import {floor,center,span,tombRunes} from '../src/tomb.ts';
import {Material} from '../src/generator.ts';

await RAPIER.init();
const seed=1479;
const save=g=>structuredClone(snapshot(g,seed,10,'hands'));
function place(g,x,y){
  g.player.setTranslation({x,y},true);
  g.player.setLinvel({x:0,y:0},true);
  for(let i=0;i<5;i++)g.step(0);
}
function walk(g,target){
  const dir=Math.sign(target-g.player.translation().x);
  for(let i=0;i<700 && (target-g.player.translation().x)*dir>.08;i++)g.step(dir);
  assert.ok(Math.abs(g.player.translation().x-target)<.2);
}

test('the split floor supports both crossings and remembers partial and complete offerings',()=>{
  let {game:g}=resumeWorld(seed);
  try{
    for(const rune of tombRunes.slice(0,2))place(g,rune.x,rune.y);
    place(g,289,109.8);
    walk(g,276);
    assert.ok(g.player.translation().y>109);
    walk(g,289);
    assert.equal(g.expedition.tomb.fitted.size,2);
    assert.match(g.expedition.tomb.hint(g),/Frozen Observatory/);
    const partial=save(g);
    g.dispose();
    g=resumeWorld(seed,partial).game;
    assert.equal(g.expedition.tomb.fitted.size,2);
    assert.ok(!g.expedition.tomb.opened);
    place(g,626.5,81.8);
    place(g,287,109.8);
    const tomb=g.expedition.tomb;
    assert.deepEqual(tomb.order,[2]);
    for(let i=0;i<165;i++)g.step(0);
    assert.ok(tomb.travel>0 && tomb.travel<span);
    const during=save(g);
    g.dispose();
    g=resumeWorld(seed,during).game;
    assert.ok(g.expedition.tomb.opened);
    place(g,289,109.8);
    walk(g,272);
    assert.ok(g.player.translation().y<106);
  }finally{g.dispose();}
});

test('a v21 player who reached the old suit keeps access to the stairs',()=>{
  const {game:old}=resumeWorld(seed);
  const data=save(old);
  old.dispose();
  Object.assign(data,openWorld(seed,21).level.layout,{version:21});
  data.chart=data.chart.slice(0,data.solid.length);
  delete data.tombSockets;
  for(const past of [false,true]){
    data.relics=past?['thermo']:[];
    const {game}=resumeWorld(seed,data);
    try{
      assert.equal(game.expedition.tomb.opened,past);
      assert.equal(game.expedition.tomb.fitted.size,past?3:0);
      assert.equal(game.cave.solid[center+108*game.cave.width],Material.Air);
    }finally{game.dispose();}
  }
});

test('drilling around the vault or the return lift cannot skip the three runes',()=>{
  // Overestimate the player by allowing tunnelling through every material
  // except bedrock. Keep the four inside bolts shut.
  const {solid,width:w}=openWorld(seed).level.layout;
  for(const b of bolts)if(['foundry','bellFoundry','prison','return'].includes(b.id))
    for(let j=0;j<3;j++)solid[Math.floor(b.x)+(b.y+j)*w]=Material.Bedrock;
  solid.fill(Material.Bedrock,center-span+(floor-1)*w,center+span+(floor-1)*w);
  const queue=[center+floor*w],seen=new Set(queue);
  for(const p of queue)for(const d of [1,-1,w,-w]){
    const next=p+d;
    if(!seen.has(next) && solid[next]!==Material.Bedrock){
      seen.add(next);queue.push(next);
    }
  }
  for(const {x,y} of tombRunes)assert.ok(seen.has(Math.floor(x)+Math.floor(y)*w));
  assert.ok(!seen.has(282+100*w));
  assert.ok(!seen.has(310+14*w));
});
