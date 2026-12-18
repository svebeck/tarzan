// Run from the Basalt Hollow project or its cave-prototype directory.
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=existsSync('cave-prototype/src/story.ts')?'cave-prototype':'.';
if(!existsSync(resolve(root,'src/debug-maps.ts'))) {
  throw new Error('Run from the Tarzan repository or cave-prototype directory.');
}
const source=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')).href);
const {debugMaps}=await source('debug-maps');
const {storyChapter,hasStoryIntro}=await source('story');
const {setbacks}=await source('expedition');
const maps=debugMaps().filter(m=>m.id!==null);
const world=process.argv.slice(2).join(' ').toLowerCase();
const selected=world?maps.filter(m=>m.world.toLowerCase()===world):maps;
if(!selected.length)throw new Error('Choose a world from '+[...new Set(maps.map(m=>m.world))].join(', '));

for(const {number,id,name,world,gear} of selected) {
  const intro=hasStoryIntro(id);
  const {objective,level,portal}=storyChapter(id,gear,intro);
  const {spawn,patrols=[],course,ziplines,ladders}=level;
  const local=storyChapter(id,[],intro).level;
  const items=l=>[...l.pickups.map(p=>p.kind),
    ...(l.patrols??[]).flatMap(p=>p.carriedPickup?[p.kind+' drops '+p.carriedPickup.kind]:[])];
  const bosses=patrols.flatMap(p=>p.boss?[p.boss]:[]);
  if(level.webSpider)bosses.push('webSpider');
  if(level.yeti)bosses.push('yeti');
  if(level.wizard)bosses.push('wizard');
  const changes=setbacks.get(id)?.items;
  const row={number,id,world,name,objective,spawn:[spawn.x,spawn.y],exit:portal&&[portal.x,portal.y],
    intro:intro||undefined,debugGear:gear,targetedLoss:changes,
    debugRewards:items(level),rewardsWithEmptyInput:items(local),
    courseJumps:course?.length||undefined,ziplines:ziplines?.length||undefined,
    ladders:ladders?.length||undefined,bosses:bosses.length?bosses:undefined};
  console.log(JSON.stringify(row));
}
