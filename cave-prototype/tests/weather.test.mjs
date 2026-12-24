import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,MeshBasicMaterial,OrthographicCamera,Texture} from 'three';
import {mountainWeather} from '../src/mountain-weather.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import {Game,STEP} from '../src/game.ts';
import {WIDTH,HEIGHT,Material} from '../src/generator.ts';
import {forecast,weatherKind,Weather} from '../src/weather.ts';
import {stormParticles,stormSky,sandstormSky} from '../src/storm-art.ts';
import {Lagoon} from '../src/lagoon.ts';
import {STORY_ORDER,MOUNTAIN_CHAPTERS,newStorySave,storyChapter,readStorySave,completeStoryMap} from '../src/story.ts';

await RAPIER.init();

test('only authored storms stay active, indoor maps are always dry',()=>{
  const storms=[];
  assert.equal(forecast(null,null)(25000),0);
  for(const id of STORY_ORDER) {
    const chapter=storyChapter(id);
    if(chapter.rain) storms.push(chapter.name);
    if(!chapter.rain && chapter.outdoors && chapter.environment!=='castle') continue;
    for(let i=0;i<32;i++) {
      const at=forecast(chapter,{chapter:id,weatherSeed:i/32});
      for(const ms of [0,20000,32000,1000000]) assert.equal(at(ms),chapter.rain ? 1 : 0,chapter.name);
    }
  }
  assert.deepEqual(storms.sort(),['Cloudburst Creek','Lightning Oak','Monsoon Crossing']);
});

test('rare fronts fade in and out once, snow can lighten or intensify',()=>{
  for(const chapter of [0,MOUNTAIN_CHAPTERS[0]]) {
    const map=storyChapter(chapter);
    let lighter=0,heavier=0;
    for(let i=0;i<1000;i++) {
      const at=forecast(map,{chapter,weatherSeed:i/1000});
      let last=0,changes=0;
      for(let ms=0;ms<=75000;ms+=500) {
        const value=at(ms);
        if(ms<=10000 || ms>=70000) assert.equal(value,0);
        if(!!value!==!!last) changes++;
        assert.ok(Math.abs(value-last)<.2);
        if(Math.abs(value)===1 && Math.abs(last)<1) {
          if(value<0) lighter++;
          else heavier++;
        }
        last=value;
      }
      assert.ok(changes===0 || changes===2);
      assert.equal(at(3600000),0);
    }
    assert.ok(lighter+heavier>150 && lighter+heavier<250);
    assert.ok(heavier>0);
    assert.equal(lighter>0,chapter!==0);
  }
});

test('snow gets lighter or heavier without moving existing flakes or entering caves',t=>{
  const brush={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}};
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  t.after(()=>delete globalThis.document);
  const weather=mountainWeather(new Texture());
  const camera=new OrthographicCamera(-12,12,8,-8);
  camera.position.x=30;
  const {level}=storyChapter(MOUNTAIN_CHAPTERS[0]);
  weather.activate(level.mountain,level.layout.solid);
  weather.terrainChanged(level.layout);
  const flakes=weather.root.children.find(child=>child.isInstancedMesh);
  const sample=(change,y=75,density=1)=>{
    weather.update(10,0,1,camera,y,change,density);
    return flakes.instanceMatrix.array.slice(0,flakes.count*16);
  };
  const light=sample(-1),normal=sample(0),heavy=sample(1);
  assert.ok(light.length>0 && light.length<normal.length/2);
  assert.equal(heavy.length,normal.length*2);
  const sparse=sample(1,75,.35),medium=sample(1,75,.65);
  assert.ok(sparse.length>0 && sparse.length<medium.length && medium.length<heavy.length);
  assert.deepEqual(sparse,heavy.slice(0,sparse.length));
  assert.deepEqual(normal.slice(0,light.length),light);
  assert.deepEqual(heavy.slice(0,normal.length),normal);
  assert.deepEqual(sample(0),normal);
  assert.equal(sample(1,-20).length,0);
});

test('continuing a save restores the current shower and its end time',()=>{
  const save=newStorySave(),map=storyChapter(0);
  assert.equal(readStorySave(JSON.stringify(save)).weatherSeed,undefined);
  save.elapsedMs=26000;
  for(let i=0;i<100;i++) {
    save.weatherSeed=i/100;
    const at=forecast(map,save);
    if(!at(save.elapsedMs)) continue;
    const restored=readStorySave(JSON.stringify(save));
    assert.equal(completeStoryMap(restored).weatherSeed,save.weatherSeed);
    const resumed=forecast(map,restored);
    for(let ms=restored.elapsedMs;ms<80000;ms+=200) assert.equal(resumed(ms),at(ms));
    return;
  }
  assert.fail('expected a shower');
});

test('rain, thunderstorms and sandstorms move the player with the gust, except under cover or in water',t=>{
  for(const kind of ['rain','thunderstorm','sandstorm']) {
    const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length);
    solid.fill(Material.Stone,0,20*WIDTH);
    // Flat test range, with a roof and a pool in two separate lanes.
    solid.fill(Material.Stone,40*WIDTH+31,40*WIDTH+41);
    for(let y=20;y<40;y++) water.fill(1,y*WIDTH+50,y*WIDTH+70);
    const level={layout:{solid,water,lava:new Float32Array(solid.length)},spawn:{x:14,y:20.81},
      pickups:[],crates:[],startingGear:[]};
    const map={level,outdoors:true,environment:kind==='sandstorm' ? 'desert' : 'forest',rain:kind==='thunderstorm'};
    const game=new Game(undefined,level);
    t.after(()=>game.dispose());
    game.weather=new Weather(map);
    game.weather.intensity=1;
    const drop=(x,time)=>{
      while(game.simulationTime<time-STEP) game.step(0);
      game.player.setTranslation({x,y:29},true);
      game.player.setLinvel({x:0,y:0},true);
      for(let i=0;i<20;i++) game.step(0);
      return game.player.translation().x-x;
    };
    assert.ok(drop(14,4.2)>.35,kind);
    assert.ok(game.wind>0);
    assert.ok(Math.abs(drop(36,4.6))<.01);
    assert.ok(Math.abs(drop(60,5))<.01);
    assert.ok(game.inWater);
    assert.ok(drop(14,12.95)<-.35,kind);
    assert.ok(game.wind<0);
    game.weather.intensity=0;
    assert.ok(Math.abs(drop(14,13.4))<.01);
    assert.equal(game.wind,0);
  }
});

test('snowfall modulates authored mountain wind while keeping the lulls and reversals',()=>{
  const front=new Weather(),mountain={wind:12,phase:0};
  for(const intensity of [-1,0,1]) {
    front.intensity=intensity;
    front.step(1,STEP,mountain);
    assert.equal(front.wind,0);
    front.step(4.65,STEP,mountain);
    assert.ok(Math.abs(front.wind-12*(1+.3*intensity))<.001);
    front.step(13.15,STEP,mountain);
    assert.ok(front.wind<0);
  }
});

test('all desert maps get horizontal sand gusts with shelter below the ruin roofs',()=>{
  const root=new Group(),particles=stormParticles(root),batch=root.children[0];
  const material=new MeshBasicMaterial(),update=sandstormSky(material);
  const shader={uniforms:{},fragmentShader:'#include <map_fragment>'};
  material.onBeforeCompile(shader);
  let deserts=0,shelters=0;
  for(const id of STORY_ORDER) {
    const map=storyChapter(id);
    if(map.environment!=='desert') {
      assert.notEqual(weatherKind(map),'sandstorm');
      continue;
    }
    deserts++;
    assert.equal(weatherKind(map),'sandstorm',map.name);
    const weather=new Weather(map),floor=weather.floor;
    weather.intensity=1;
    weather.step(4.65,.1);
    for(const ruin of map.level.desert?.ruins ?? []) {
      if(!ruin.enclosed) continue;
      shelters++;
      for(let x=ruin.left;x<ruin.right;x++) assert.ok(floor[x]>=ruin.y+ruin.height);
      particles(2,(ruin.left+ruin.right)/2,ruin.y,1,1,weather);
      assert.equal(batch.count,0,map.name);
    }
    particles(2,30,74,8,6,weather);
    assert.ok(batch.count>0);
    const matrix=batch.instanceMatrix.array;
    for(let i=0;i<batch.count;i++) {
      const j=i*16;
      assert.ok(matrix[j+5]<=2/22+.0001);
      assert.equal(matrix[j+4],0);
    }
    const before=matrix[12];
    weather.step(4.75,.1);
    particles(2.1,30,74,8,6,weather);
    assert.ok(Math.abs(matrix[12]-before)>.5);
    weather.intensity=0;
    particles(3,30,74,8,6,weather);
    assert.equal(batch.visible,false);
  }
  assert.ok(deserts>0 && shelters>0);
  update(2,.8);
  assert.equal(shader.uniforms.dust.value.y,.8);
  update(3,0);
  assert.equal(shader.uniforms.dust.value.y,0);
  assert.equal(shader.uniforms.skyFlash,undefined);
});

test('passing rain fades without lightning, then clears from the sky, lagoon and particle batch',()=>{
  const sky=new MeshBasicMaterial(),updateSky=stormSky(sky);
  const shader={uniforms:{},fragmentShader:'#include <map_fragment>'};
  sky.onBeforeCompile(shader);
  const sea=new Lagoon(),root=new Group(),rain=stormParticles(root);
  const weather=new Weather(storyChapter(0));
  for(const intensity of [.5,1,0]) {
    updateSky(4.23,intensity,false);
    sea.update(4.23,30,27,24,16,null,intensity);
    weather.intensity=intensity;
    rain(4.23,18,50,5,5,weather);
    assert.equal(shader.uniforms.skyMix.value,intensity);
    assert.equal(shader.uniforms.skyFlash.value,0);
    assert.equal(sea.rainMix.value,intensity);
    assert.equal(sea.monsoonLight.value,-1);
    assert.equal(root.children[0].visible,intensity>0);
  }
  updateSky(4.23,1,true);
  assert.ok(shader.uniforms.skyFlash.value>0);
});
