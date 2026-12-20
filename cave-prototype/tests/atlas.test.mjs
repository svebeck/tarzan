import test from 'node:test';
import assert from 'node:assert/strict';
import {chapterAction, mountainStops, regions, regionIndex, selectedChapter} from '../src/atlas.ts';
import {debugMaps} from '../src/debug-maps.ts';
import {mountainTrail,worldTrail,trailStates} from '../src/atlas-routes.ts';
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

test('both trails run through every marker at increasing distances and stay inside the art',()=>{
  for(const [route,stops] of [[worldTrail,regions],[mountainTrail,mountainStops]]) {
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
  const [a,b,c,d]=regions[regionIndex(FIRST_MOUNTAIN_CHAPTER)].chapters;
  const save={...newStorySave(),chapter:d,mapTimes:{0:200,1:400,[a]:0,[b]:600,[c]:500}};
  assert.deepEqual(trailStates(false,save),['gold','active','mist','mist','mist','mist','mist']);
  assert.deepEqual(trailStates(true,save).slice(0,4),['gold','gold','active','mist']);
  assert.equal(trailStates(true,null).every(state=>state==='mist'),true);
  assert.deepEqual(trailStates(true,{...save,mapTimes:{[c]:500}}).slice(0,4),['mist','gold','active','mist']);
  assert.equal(trailStates(true,null,5)[4],'active');
});
