import { FIRST_MOUNTAIN_CHAPTER, LAST_CHAPTER, STORY_ORDER, type StorySave } from './story.ts';
import { ENTRY } from './upper-castle.ts';

// Landmarks are percentages of each panorama. Chapter IDs are persistent save IDs.
export const regions=[
  {name:'Cottage',first:0,x:10,y:58},
  {name:'Caves',first:1,x:12,y:86},
  {name:'Mountains',first:FIRST_MOUNTAIN_CHAPTER,x:27,y:40},
  {name:'Jungle',first:25,x:55,y:44},
  {name:'Forest',first:26,x:78,y:42},
  {name:'Desert',first:27,x:56,y:72},
  {name:'Island',first:28,x:81,y:77},
  {name:'Castle',first:ENTRY.id,x:91,y:22}
].map((region,index,all)=>({
  ...region,chapters:STORY_ORDER.slice(STORY_ORDER.indexOf(region.first),
    STORY_ORDER.indexOf(all[index+1]?.first ?? LAST_CHAPTER))
}));

export const mountainStops=[
  [22,30],[12,38],[18,50],[31,49],[36,56],
  [42,67],[51,74],[61,69],[68,57],[76,43],
  [85,54],[90,69],[94,45],[90,29],[75,30],
  [65,18],[57,23],[50,27],[42.5,33],[52,14]
].map(([x,y])=>({x,y}));

export function regionIndex(id:number) {
  return id===LAST_CHAPTER ? 0 : regions.findIndex(r=>r.chapters.includes(id));
}

export function hasZoneMap(chapter:number) {
  return regions[regionIndex(chapter)].chapters.length>1;
}

export function chapterAction(save:StorySave|null,id:number,preview=false) {
  if(preview) return 'Play';
  if(!save && id===0) return 'Start';
  if(save?.chapter===id) return 'Continue';
  if(save?.mapTimes[id]!==undefined) return 'Replay';
  return 'Unreached';
}

// A region may contain replayable chapters even if an older save missed some.
export function canVisitRegion(save:StorySave|null,region:number,preview=false) {
  return regions[region].chapters.some(id=>chapterAction(save,id,preview)!=='Unreached');
}

export function availableStops(save:StorySave|null,region?:number,preview=false) {
  if(region===undefined) return regions.flatMap((_,i)=>canVisitRegion(save,i,preview) ? [i] : []);
  return regions[region].chapters.flatMap((id,i)=>chapterAction(save,id,preview)==='Unreached' ? [] : [i]);
}

export function worldTransition(from:number,to:number) {
  // Keep the chase from the cottage into The Burrow uninterrupted.
  if(from===0 || to===LAST_CHAPTER || regionIndex(from)===regionIndex(to)) return;
  return regionIndex(from);
}

export function selectedChapter(region:number,save:StorySave|null) {
  const ids=regions[region].chapters;
  if(save && ids.includes(save.chapter)) return save.chapter;
  return ids.filter(id=>save?.mapTimes[id]!==undefined).at(-1) ?? ids[0];
}
