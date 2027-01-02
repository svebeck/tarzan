import test from 'node:test';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {availableStops, canVisitRegion, chapterAction, hasZoneMap, mountainStops, regions, regionIndex, selectedChapter, worldTransition} from '../src/atlas.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {zoneMap,worldTrail,trailStates} from '../src/atlas-routes.ts';
import {FIRST_MOUNTAIN_CHAPTER, FROSTFANG_CHAPTER, LAST_CHAPTER, newStorySave, STORY_ORDER} from '../src/story.ts';

test('world map follows authored worlds, excludes the epilogue and has one stop per mountain',()=>{
  const maps=debugMaps().filter(m=>m.id!==null && m.id!==LAST_CHAPTER);
  assert.deepEqual(regions.flatMap(r=>r.chapters),STORY_ORDER.slice(0,-1));
  for(const map of maps) assert.equal(regions[regionIndex(map.id)].name,map.world,map.name);
  const mountain=regions[regionIndex(FIRST_MOUNTAIN_CHAPTER)];
  assert.equal(mountainStops.length,mountain.chapters.length);
  assert.equal(mountain.chapters[3],FROSTFANG_CHAPTER);
  assert.equal(regionIndex(LAST_CHAPTER),0);
});

test('story map only launches the current chapter or recorded clears, including backfilled saves',()=>{
  const m=regionIndex(FIRST_MOUNTAIN_CHAPTER);
  const [first,missing,third,current,future]=regions[m].chapters;
  const save={...newStorySave(),chapter:current,mapTimes:{[first]:0,[third]:1800}};
  assert.equal(selectedChapter(m,save),current);
  assert.equal(selectedChapter(m,{...save,chapter:LAST_CHAPTER}),third);
  assert.equal(selectedChapter(m,null),first);
  assert.equal(chapterAction(save,first),'Replay');
  assert.equal(chapterAction(save,missing),'Unreached');
  assert.equal(chapterAction(save,current),'Continue');
  assert.equal(chapterAction(save,future),'Unreached');
  assert.equal(chapterAction(null,0),'Start');
  assert.equal(chapterAction(null,future),'Unreached');
  assert.equal(chapterAction(null,future,true),'Play');
});

test('the Cottage launches directly while multi-level regions keep their zone map',()=>{
  assert.equal(hasZoneMap(0),false);
  assert.equal(hasZoneMap(LAST_CHAPTER),false);
  assert.equal(hasZoneMap(1),true);
  assert.equal(hasZoneMap(FIRST_MOUNTAIN_CHAPTER),true);
  assert.equal(chapterAction(newStorySave(),0),'Continue');
  assert.equal(chapterAction({...newStorySave(),chapter:1,mapTimes:{0:200}},0),'Replay');
});

test('only world changes after the cottage open the travel map',()=>{
  assert.equal(worldTransition(0,1),undefined);
  assert.equal(worldTransition(1,2),undefined);
  for(let i=1;i<regions.length-1;i++){
    assert.equal(worldTransition(regions[i].chapters.at(-1),regions[i+1].first),i);
  }
  assert.equal(worldTransition(regions.at(-1).chapters.at(-1),LAST_CHAPTER),undefined);
});

test('the hero can visit cleared regions and the current destination, including sparse saves',()=>{
  const allowed=save=>regions.filter((_,i)=>canVisitRegion(save,i)).map(r=>r.name);
  assert.deepEqual(allowed(null),['Cottage']);
  const save={...newStorySave(),chapter:FIRST_MOUNTAIN_CHAPTER,mapTimes:{0:200,1:0}};
  assert.deepEqual(allowed(save),['Cottage','Caves','Mountains']);
  assert.deepEqual(allowed({...save,mapTimes:{0:200}}),['Cottage','Mountains']);
  assert.ok(regions.every((_,i)=>canVisitRegion(null,i,true)));
});

test('map navigation skips unreached worlds and levels, even between recorded clears',()=>{
  assert.deepEqual(availableStops(null),[0]);
  const mountains=regionIndex(FIRST_MOUNTAIN_CHAPTER);
  const [first,,third,current]=regions[mountains].chapters;
  const save={...newStorySave(),chapter:current,mapTimes:{0:200,[first]:0,[third]:1800}};
  assert.deepEqual(availableStops(save),[0,mountains]);
  assert.deepEqual(availableStops(save,mountains),[0,2,3]);
  assert.deepEqual(availableStops(save,1),[]);
  // Preview also exposes the hidden Ice Flume branch just after Cracked Glacier.
  const preview=availableStops(save,mountains,true);
  assert.equal(preview.length,mountainStops.length+1);
  assert.equal(preview[regions[mountains].chapters.indexOf(122)+1],mountainStops.length);
});

test('each regional trail has one distinct reachable marker per level in Story order',()=>{
  for(const [i,region] of regions.entries()){
    if(!hasZoneMap(region.first))continue;
    const {trail,art}=zoneMap(i);
    assert.ok(art,region.name);
    assert.equal(trail.stops.length,region.chapters.length,region.name);
    assert.equal(new Set(trail.stops.map(p=>p.x+','+p.y)).size,region.chapters.length);
    const [first,second,third]=region.chapters;
    const save={...newStorySave(),chapter:third,mapTimes:{[first]:300,[second]:450}};
    assert.deepEqual(availableStops(save,i),[0,1,2]);
    assert.deepEqual(trailStates(i,save).slice(0,3),['gold','active','mist']);
  }
});

test('every multi-level world has dedicated map art and distinct targets on a small landscape screen',()=>{
  const panoramas=new Set();
  for(const [i,r] of regions.entries()){
    if(!hasZoneMap(r.first))continue;
    const {art,trail:{stops}}=zoneMap(i);
    assert.ok(existsSync(new URL(art)),r.name);
    assert.match(art,/-map\.webp$/);
    assert.ok(!panoramas.has(art),r.name);
    panoramas.add(art);
    // A 568 × 320 screen uses a scrollable 660 × 280 map. Leave room
    // around each centre to select a marker without hitting its neighbour.
    for(const [j,a] of stops.entries())for(const b of stops.slice(j+1)){
      assert.ok(Math.hypot((a.x-b.x)*6.6,(a.y-b.y)*2.8)>=26,r.name+' stop '+j);
    }
  }
});

test('all trails run through every marker at increasing distances and stay inside the art',()=>{
  const trails=regions.flatMap((r,i)=>hasZoneMap(r.first) ? [zoneMap(i).trail] : []);
  for(const route of [worldTrail,...trails]) {
    const {stops}=route;
    assert.equal(route.distances.length,stops.length);
    for(const [i,d] of route.distances.entries()) {
      const {x,y}=route.at(d);
      assert.equal(x,stops[i].x);
      assert.equal(y,stops[i].y);
    }
    for(const [i,p] of route.points.entries()) {
      assert.ok(p.x>0 && p.x<100 && p.y>0 && p.y<100);
      if(i) assert.ok(p.distance>route.points[i-1].distance);
    }
  }
});

test('paths light only for progress on that route, independently of selection in Story',()=>{
  const mountains=regionIndex(FIRST_MOUNTAIN_CHAPTER);
  const [a,b,c,d]=regions[mountains].chapters;
  const save={...newStorySave(),chapter:d,mapTimes:{0:200,1:400,[a]:0,[b]:600,[c]:500}};
  assert.deepEqual(trailStates(undefined,save),['gold','active','mist','mist','mist','mist','mist']);
  assert.deepEqual(trailStates(mountains,save).slice(0,4),['gold','gold','active','mist']);
  assert.equal(trailStates(mountains,null).every(state=>state==='mist'),true);
  assert.deepEqual(trailStates(mountains,{...save,mapTimes:{[c]:500}}).slice(0,4),['mist','gold','active','mist']);
  assert.equal(trailStates(mountains,null,5)[4],'active');
});
