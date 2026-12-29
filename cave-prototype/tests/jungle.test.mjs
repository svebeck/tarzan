import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game } from '../src/game.ts';
import { RepeatWrapping } from 'three';
import { Jungle } from '../src/jungle.ts';
import { jungleArt } from '../src/jungle-art.ts';
import { Cave, Material, WIDTH, HEIGHT } from '../src/cave.ts';
import { environmentLevel } from '../src/environments.ts';
import { jungleLevels, monsoon } from '../src/jungle-levels.ts';
import { atStoryPortal, completeStoryMap, LAST_CHAPTER, newStorySave, readStorySave, STORY_ORDER, storyChapter, storyResults } from '../src/story.ts';

await RAPIER.init();

test('Thorncoil vines end at the aqueduct underside and follow changes to their supports',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  t.after(()=>delete globalThis.document);
  const {level}=storyChapter(35);
  const jungle=new Jungle(level.jungle),view=jungleArt(jungle.plan);
  const solid=level.layout.solid;
  const refresh=()=>view.update(jungle,solid,0,0,0);
  refresh();
  const ropes=view.group.children[0].children.filter(mesh=>mesh.material.map.wrapT===RepeatWrapping);
  const span=(x,y)=>ropes.find(mesh=>mesh.position.x===x && mesh.position.y===y);
  const end=mesh=>mesh.position.y+mesh.geometry.parameters.height*mesh.scale.y;
  for(const x of [80,86]){
    const vine=jungle.plan.vines.find(v=>v.x===x);
    assert.equal(vine.y,48);
    assert.equal(span(x,vine.y).visible,false);
  }
  for(const x of [82.5,85.5]){
    const rope=span(x,36);
    assert.ok(rope.visible);
    assert.equal(end(rope),48);
    assert.equal(rope.material.map.repeat.y,rope.scale.y);
  }
  assert.ok(end(span(24.5,35))>HEIGHT);
  solid[82+35*WIDTH]=0;
  refresh();
  assert.equal(span(82.5,36).visible,false);
  assert.ok(span(85.5,36).visible);
});

test('isolated swamp shafts fill gradually with muddy water and refill after drilling',()=>{
  const cave=new Cave(undefined,environmentLevel('swamp').level.layout);
  const x=16,listener={x:x+.5,y:25};
  cave.flow();
  for(let y=25;y>=23;y--) {
    assert.ok(cave.dig(x,y,x+.5,y+1.5,'shovel'));
    cave.flow(listener);
    assert.equal(cave.nearbyFlow.water>0,y<25);
  }
  const rising=cave.waterSurfaceAt(x+.5,23.05);
  assert.ok(rising>23 && rising<25);
  for(let i=0;i<30;i++) cave.flow(listener);
  assert.equal(cave.waterSurfaceAt(x+.5,23.5),25);
  assert.equal(cave.swampAt(x+.5,24.5),1);
  assert.equal(cave.nearbyFlow.water,0);
  assert.ok(cave.drillAhead(x+.5,23.5,0,-1));
  for(let i=0;i<30;i++) cave.flow(listener);
  assert.equal(cave.waterSurfaceAt(x+.5,22.5),25);
  assert.equal(cave.swampAt(x+.5,22.5),1);
  assert.equal(cave.water[x+25*WIDTH],0);
  assert.equal(cave.nearbyFlow.water,0);
});

test('each jungle basin replenishes to its own height without flooding dry rooms at spawn',()=>{
  for(const plan of jungleLevels) {
    const {layout}=environmentLevel(plan).level;
    const cave=new Cave(undefined,layout);
    cave.flow();
    assert.deepEqual(cave.water,layout.water,plan.name);
    for(const [x,surface] of [[15,plan.pools[0][2]],[94,plan.pools[1][2]]]) {
      assert.ok(cave.drillAhead(x+.5,surface+.5,0,-1));
      for(let i=0;i<30;i++) cave.flow();
      assert.equal(cave.waterSurfaceAt(x+.5,surface-.5),surface,plan.name);
      assert.equal(cave.swampAt(x+.5,surface-.5),1);
    }
    const revision=cave.waterRevision;
    cave.flow();
    assert.equal(cave.waterRevision,revision);
  }
});

test('the muddy forest creek remains a finite pool',()=>{
  const cave=new Cave(undefined,environmentLevel('forest').level.layout);
  assert.ok(cave.drillAhead(16.5,25.5,0,-1));
  for(let i=0;i<30;i++) cave.flow();
  assert.equal(cave.waterSurfaceAt(16.5,24.5),-1);
});

test('finished campaigns can play the three new jungle maps without repeating the rescue',()=>{
  const missing=jungleLevels.map(map=>map.id);
  const times=Object.fromEntries(STORY_ORDER.slice(0,-1).filter(id=>!missing.includes(id)).map(id=>[id,1000]));
  let save=readStorySave(JSON.stringify({...newStorySave(),chapter:LAST_CHAPTER,mapTimes:times,gear:['jet']}));
  for(const id of missing) {
    assert.equal(save.chapter,id);
    assert.deepEqual(save.gear,['jet']);
    save=completeStoryMap({...save,elapsedMs:800});
  }
  assert.equal(save.chapter,LAST_CHAPTER);
  assert.equal(storyResults(save).total,Object.keys(times).length*1000+2400);
  assert.equal(storyResults(save).complete,true);
});

for(const map of jungleLevels) {
  for(const inherit of [false,true]) test(map.name+(inherit ? ' with carried equipment' : ' from an empty inventory'),t=>{
    const gear=inherit ? ['jet','spin','roll','shovel','pickaxe','grapple','gravityBoots'] : [];
    const chapter=storyChapter(map.id,gear);
    const game=new Game(undefined,chapter.level);
    t.after(()=>game.dispose());
    assert.equal(game.needsKey,true);
    assert.deepEqual([...game.owned],gear);
    if(inherit) assert.deepEqual(game.pickups,[]);
    const jumps={heights:[19,47.4,71,79.8],lock:[26.8,43,54.95,81],temple:[33,74]}[map.slug];
    const caught=new Set();
    const right={x:1,y:0};
    const finished=()=>!game.trailLocked && atStoryPortal(chapter,game.player.translation());
    for(let i=0;i<1900 && !finished();i++) {
      const {x,y}=game.player.translation();
      const vine=game.jungle.held;
      if(vine) {
        caught.add(vine.x);
        if(x>vine.x+1.95) game.jump();
      }
      if(game.grounded && x>=jumps[0]) {
        game.jump();
        jumps.shift();
      }
      const vertical=map.slug==='lock' || x>37 && x<50 || x>70 && x<71 ? 0 : 1;
      let axis=x>chapter.portal.x-.12 ? 0 : 1;
      if(map.slug==='heights' && !game.hasKey && x>41 && y>31) {
        game.step(0,{vertical:-1});
        continue;
      }
      if(map.slug==='heights' && !game.hasKey && y<=31 && x>39.8)axis=-1;
      if(map.slug==='heights' && game.hasKey && x>41 && x<43 && y<33.85){
        game.step(1,{vertical:1});
        continue;
      }
      if(map.slug==='temple' && x>93 && y<50.8 && !game.rolling){
        game.step(1,{vertical:1});
        continue;
      }
      if(map.slug==='temple' && game.landings===2) {
        game.requestStance('stand');
        const axis=y<45.15 ? -1 : x<17.9 ? 1 : x>18.6 ? -1 : 0;
        game.step(axis,{vertical:axis===0 ? -1 : 0});
        continue;
      }
      if(map.slug==='temple' && y>=48){
        game.requestStance('roll');
        if(game.grounded && (game.landings===0 && x<78 || game.landings===1 && x<44))game.jump();
        game.step(-1);
        continue;
      }
      if(map.slug==='temple') {
        axis=1;
        if(x>=18 && x<46 || x>=56 && x<61.2) game.requestStance('roll');
        else game.requestStance('stand');
        if(x>71.8 && x<73 && y<40.87) axis=0;
      }
      if(game.grounded && map.walls.some(wall=>x>wall.x-1.6 && x<wall.x)) {
        const tile=game.digTarget(1,0,'pickaxe',true);
        if(tile) game.dig(tile.x,tile.y,'pickaxe',right,true);
      }
      if(i%15===0) game.strikeMonster(right,'pickaxe',true);
      game.step(axis,{vertical});
    }
    assert.ok(finished(),JSON.stringify(game.player.translation()));
    assert.equal(game.respawns,0);
    for(const pickup of map.pickups) assert.ok(game.owned.has(pickup.kind));
    if(map.slug==='heights') assert.equal(caught.size,4);
    if(map.slug==='temple') assert.equal(game.landings,2);
    if(map.slug==='lock') assert.ok(game.cave.isWaterAt(map.key.x,map.key.y));
  });
}

function swamp(t,x,y,kind) {
  const {level}=environmentLevel('swamp');
  const patrols=level.patrols.filter(enemy=>enemy.kind===kind).slice(0,1);
  const game=new Game(undefined,{...level,spawn:{x,y},patrols});
  t.after(()=>game.dispose());
  return game;
}

test('swinging stretches the vine under load and a jump releases without immediately recatching',t=>{
  const game=swamp(t,24.6,28);
  const {player,jungle}=game;
  game.step(1,{vertical:1});
  const vine=jungle.held;
  assert.ok(vine);
  for(let i=0;i<32;i++) game.step(1);
  const p=player.translation();
  assert.ok(p.x>26 && p.y>28);
  assert.ok(jungle.stretch>0 && jungle.stretch<.4);
  assert.ok(Math.abs(Math.hypot(p.x-vine.x,p.y-vine.y)-7-jungle.stretch)<.015);
  game.jump();
  game.step(1,{vertical:1});
  assert.equal(jungle.held,undefined);
  assert.ok(game.jumped && player.linvel().x>3);
  assert.ok(player.linvel().y>8);
});

test('Down drops the vine and prevents a quick accidental re-grab',t=>{
  const game=swamp(t,24.6,28);
  game.step(0,{vertical:1});
  assert.ok(game.jungle.held);
  game.step(0,{vertical:-1});
  game.step(0,{vertical:1});
  assert.equal(game.jungle.held,undefined);
  assert.ok(game.player.linvel().y<0);
});

test('a miner can land, ride, and jump off the back of a swimming crocodile',t=>{
  const game=swamp(t,59.6,26.8,'crocodile');
  for(let i=0;i<30;i++) game.step(0);
  assert.ok(game.grounded && !game.inWater);
  const offset=game.player.translation().x-game.monster.x;
  for(let i=0;i<90;i++) game.step(0);
  assert.ok(Math.abs(game.player.translation().x-game.monster.x-offset)<.01);
  assert.ok(game.player.translation().x<58);
  assert.equal(game.hearts,3);
  game.jump();
  game.step(1);
  assert.ok(game.jumped && !game.grounded);
});

for(const [kind,x,y,cause] of [
  ['crocodile',58.6,25,'bite'],['piranha',61.4,24,'bite'],['snake',37,26.8,'poison'],
  ['monkey',38,26.8,'coconut'],['thorns',42.5,26.8,'thorns']
]) test(`swamp hazard / ${kind} causes ${cause} damage`,t=>{
  const game=swamp(t,x,y,kind);
  for(let i=0;i<150 && !game.lastDamage;i++) game.step(0);
  assert.equal(game.lastDamage,cause);
  assert.equal(game.hearts,2);
  if(kind==='monkey') assert.equal(game.projectiles.coconuts.length,0);
});

test('a forward pickaxe swing clears one thorn bush, leaving the ground and next bush intact',t=>{
  const game=swamp(t,41.25,26.8);
  const right={x:1,y:0};
  for(let i=0;i<10;i++) game.step(0);
  const floor=game.cave.solid.slice();
  const target=game.thornTarget(right,true);
  assert.equal(target.x,42.5);
  assert.equal(game.strikeThorn(right,true).thorn,target.thorn);
  assert.equal(game.thornTarget(right,true),null);
  assert.equal(game.jungle.hasThorn(target.thorn,game.cave.solid),false);
  game.jungle.reset();
  for(let i=0;i<13;i++) game.step(1);
  assert.equal(game.hearts,3);
  assert.deepEqual(game.cave.solid,floor);
  for(let i=0;i<12;i++) game.step(1);
  assert.equal(game.lastDamage,'thorns');
  assert.equal(swamp(t,41.25,26.8).thornTarget(right,true).x,42.5);
});

test('mouse and keyboard can cut low thorns from the right without aiming through terrain',t=>{
  for(const keyboard of [false,true]) {
    const game=swamp(t,44.4,26.8);
    game.step(0);
    assert.equal(game.thornTarget({x:1,y:0},keyboard),null);
    assert.equal(game.thornTarget({x:-1,y:1},keyboard),null);
    assert.equal(game.thornTarget({x:0,y:-1},keyboard),null);
    const aim={x:-1,y:-.5};
    assert.equal(game.strikeThorn(aim,keyboard).x,43.5);
  }
  const game=swamp(t,41.5,26.8);
  game.owned.delete('pickaxe');
  assert.equal(game.strikeThorn({x:1,y:0}),null);
  game.owned.add('pickaxe');
  game.cave.solid[42+25*WIDTH]=Material.Air;
  assert.equal(game.thornTarget({x:1,y:0}),null);
});

test('a sidestep during the monkey wind-up dodges the same throw that hits a stationary miner',t=>{
  const still=swamp(t,38,26.8,'monkey'),dodge=swamp(t,38,26.8,'monkey');
  for(const g of [still,dodge]){
    g.step(0);
    assert.equal(g.monster.attackTime,0);
  }
  for(let i=0;i<60 && !still.projectiles.coconuts.length;i++){
    still.step(0);
    dodge.step(i>=12 && i<34 ? -1 : 0);
  }
  assert.ok(dodge.player.translation().x<36);
  assert.equal(still.projectiles.coconuts.length,1);
  assert.deepEqual(dodge.projectiles.coconuts,still.projectiles.coconuts);
  for(let i=0;i<75;i++){
    still.step(0);
    dodge.step(0);
  }
  assert.equal(still.lastDamage,'coconut');
  assert.equal(dodge.hearts,3);
  assert.equal(dodge.projectiles.coconuts.length,0);
});

test('coconuts break on terrain before reaching the player',t=>{
  const game=swamp(t,34,26.8,'monkey');
  let impact;
  for(let i=0;i<160 && !impact;i++) {
    game.step(0);
    impact=game.projectiles.impacts[0];
  }
  assert.ok(impact && impact.y>29);
  assert.equal(game.hearts,3);
});

test('each vine curtain stops movement until cut, and a fresh arrival can get the pickaxe',t=>{
  const {level}=environmentLevel('swamp',[]);
  assert.ok(level.pickups.some(p=>p.kind==='pickaxe' && p.x<20));
  for(const wall of level.jungle.walls) {
    const game=swamp(t,wall.x-1.6,26.8);
    for(let i=0;i<30;i++) game.step(1);
    assert.ok(game.player.translation().x<wall.x);
    // The miner can step over the lowest root on the bevel at the base.
    const cell=wall.x+(wall.bottom+1)*WIDTH;
    assert.equal(game.cave.solid[cell],Material.Wood);
    for(let i=0;i<65;i++) {
      const tile=game.digTarget(1,0,'pickaxe',true);
      if(tile && tile.x===wall.x) game.dig(tile.x,tile.y,'pickaxe',{x:1,y:0},true);
      game.step(1);
    }
    assert.equal(game.cave.solid[cell],Material.Air);
    assert.ok(game.player.translation().x>wall.x+1);
  }
});

for(const gear of [[],['pickaxe','gravityBoots','spin','roll','drill','grapple']]) {
  test('Monsoon Crossing via five vines and the vault '+(gear.length?'with gear':'from scratch'),t=>{
    const chapter=storyChapter(monsoon.id,gear);
    const game=new Game(undefined,chapter.level);
    t.after(()=>game.dispose());
    assert.ok(chapter.rain && game.trailLocked);
    const caught=new Set(),jumps=[18.4,62.9,73.6,86.2];
    let route='river';
    for(let i=0;i<1200;i++) {
      const p=game.player.translation(),{x,y}=p,vine=game.jungle.held;
      if(!game.trailLocked && atStoryPortal(chapter,p)) break;
      if(vine) {
        caught.add(vine.x);
        if(x>vine.x+1.95) game.jump();
      }
      if(game.grounded && x>=jumps[0]) {game.jump();jumps.shift();}
      if(route==='river' && x>56.8) route='drop';
      if(route==='drop' && y<29) route='vault';
      if(game.hasKey) route='exit';
      if(route==='vault' && x>52 && x<54.6 && !game.digCooldown) {
        const tile=game.digTarget(-1,0,'pickaxe',true);
        if(tile) game.dig(tile.x,tile.y,'pickaxe',{x:-1,y:0},true);
      }
      const axis=route==='vault' ? -1 : route==='drop' || x>94.75 ? 0 : 1;
      game.step(axis,{vertical:route==='drop'?0:1});
    }
    assert.equal(caught.size,5);
    assert.ok(game.hasKey && !game.trailLocked && atStoryPortal(chapter,game.player.translation()));
    assert.equal(game.respawns,0);
    assert.equal(game.hearts,3);
  });
}
