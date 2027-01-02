import {basinRig,caveLevel,CaveTrial} from './cave-trials.ts';
import {sealedSpringSuccessor} from './desert-maps.ts';
import {storyFires,readFire,type FireSave} from './story-fires.ts';
import {buildKeyExit} from './key-exits.ts';
import {bossNames,type BossId} from './enemy-catalog.ts';
import {expedition,routes,caves,snows,forests,swamps,deserts,islands,castles,entryGear} from './expedition.ts';
import { bonusLevels, bonusFrom, bonusById, hidePortal } from './bonus-levels.ts';
import { rateLevel, recordClear, type LevelRecord } from './story-rating.ts';
import { HEIGHT, Material, WIDTH, profile, tiles } from './generator.ts';
import {recessPools} from './cave.ts';
import {patrol} from './enemy-catalog.ts';
import type { AuthoredLevel } from './game.ts';
import { stampUnityMap, type UnityScene } from './story-unity-maps.ts';
import { isEquipment, isUpgrade, usesAmmo, type Equipment, type Pickup, type Tool, type Upgrade } from './upgrades.ts';
import { mountainLevel, MOUNTAIN_NAMES } from './mountain-levels.ts';
import { environmentLevel, trailGear, trails, type Environment } from './environments.ts';
import { woods, woodlandLevel, type ForestPlan } from './woodlands.ts';
import { jungleLevels } from './jungle-levels.ts';
import { ENTRY, THRONE, upperCastle, upperMaps } from './upper-castle.ts';

export type GameMode = 'story' | 'expedition' | 'goldshaft';

export function readGameMode(mode:string|null):GameMode {
  if(mode==='goldshaft')return mode;
  if(mode==='sandbox' || mode==='endless')return 'expedition';
  return mode==='expedition' ? mode : 'story';
}
export type StorySave = {
  bonusPoints?:number;
  records?:Partial<Record<number,LevelRecord>>;
  bossHearts?:BossId[];
  seamHeart?:boolean;
  sideTimes?:Partial<Record<number,number>>;
  discovered?:number[];
  camp?:FireSave;
  chapter:number;introSeen:boolean;gear:Upgrade[];equippedTool:Tool|null;
  weatherSeed?:number;
  familySeen?:boolean;
  frostfangIntroSeen?:true;
  elapsedMs:number;mapTimes:Partial<Record<number,number>>;
};
export type StoryChapter = {
  name:string;
  objective:string;
  portal:{x:number;y:number}|null;
  secretPortal?:{x:number;y:number};
  backdrop?:EmberScene;
  level:AuthoredLevel;
  outdoors?:boolean;
  rain?:boolean;
  environment?:Environment;
  forest?:ForestPlan;
  mountain?:number;
  preferredTool?:Equipment;
  portalEscape?:{kind:'child';startX:number;afterX:number}|{kind:'pack';family?:true};
  objectiveAfterGate?:string;
  movementLesson?:{ability:'roll'|'spin'|'grapple';startX:number;endX:number;cue:{x:number;y:number};instruction:string;after:string};
};

export const INTRO_QUIET_SECONDS=3;
export const INTRO_SECONDS=INTRO_QUIET_SECONDS+7.6;
export const PORTAL_GLIMPSE_SECONDS=.58;
export const PORTAL_GLIMPSE_WARP_FRACTION=.5;
export const PORTAL_PACK_WARP={trolls:[.76,1.05,1.34],wizard:1.76,duration:.44} as const;
export const PORTAL_PACK_SECONDS=PORTAL_PACK_WARP.wizard+PORTAL_PACK_WARP.duration;
export const PORTAL_PACK_OFFSETS={wizard:-6.46,leadTroll:-2.4,floor:-.88} as const;

// Keep a fast miner behind the captors without stopping movement. The last
// warp finishes three tiles before the portal, even on a jetpack approach.
export function familyEscapeTime(previous:number,dt:number,distance:number) {
  const progress=(11-distance)/8;
  return Math.min(PORTAL_PACK_SECONDS,Math.max(previous+dt,progress*PORTAL_PACK_SECONDS));
}

// The wizard's staff enters from the side, or the group's feet appear at the top of the shaft.
export function portalPackInView(portal:{x:number;y:number},x:number,y:number,halfWidth:number,halfHeight:number) {
  const floor=portal.y+PORTAL_PACK_OFFSETS.floor;
  return x+halfWidth>=portal.x+PORTAL_PACK_OFFSETS.wizard-1 &&
    x-halfWidth<=portal.x+PORTAL_PACK_OFFSETS.leadTroll+.85 &&
    y+halfHeight>=floor && y-halfHeight<=floor+2.8;
}
export const COTTAGE_WARP_START={spider:5.92,trolls:[6.05,6.22,6.43],wizard:6.92} as const;
export const AMBUSH_WARP_START={trolls:[3.03,3.23,3.46],wizard:3.87} as const;
export const LAST_CHAPTER=4;
export const BURIED_STEPS_CHAPTER=5;
export const LONG_SEAM_CHAPTER=6;
const DROWNED_GROTTO_CHAPTER=7;
const EMBER_CROSSING_CHAPTER=8;
const HANGING_GALLERY_CHAPTER=9;
const FLOODED_MINE_CHAPTER=10;
const CINDER_SHAFT_CHAPTER=11;
const OLD_QUARRY_CHAPTER=12;
export const SANDFALL_CAVERN_CHAPTER=13;
const SPLIT_BASIN_CHAPTER=14;
export const AMBUSH_CHAPTER=15;
export const TWIN_SLUICES_CHAPTER=16;
const WIZARDS_LOCK_CHAPTER=17;
export const AMBUSH_SPELL_SECONDS=1.65;
export const AMBUSH_LAUGH_SECONDS=2.16;
export const AMBUSH_SECONDS=4.4;
export const SUMMIT_CHAPTER=39;
export const JUNGLE_CHAPTER=25;
export const MOUNTAIN_CHAPTERS=[18,19,20,21,22,23,24,SUMMIT_CHAPTER] as const;
export const FIRST_MOUNTAIN_CHAPTER=MOUNTAIN_CHAPTERS[0];
export const FROSTFANG_CHAPTER=MOUNTAIN_CHAPTERS[3];
export const CASTLE_CHAPTER=29;
const TRAIL_CHAPTERS:Readonly<Partial<Record<number,Environment>>>={
  25:'swamp',26:'forest',27:'desert',28:'island',[CASTLE_CHAPTER]:'castle'
};
const trailOrder=[JUNGLE_CHAPTER,...jungleLevels.map(map=>map.id),...swamps,26,...woods.map(map=>map.id),...forests,
  27,...deserts,28,...islands,...upperMaps.map(m=>m.id),...castles,CASTLE_CHAPTER];
const backfill=[...caves,...snows,...trailOrder];
// Chapter numbers are saved IDs. Keep existing checkpoints when inserting a map.
export const STORY_ORDER:readonly number[]=[
  0,1,2,BURIED_STEPS_CHAPTER,LONG_SEAM_CHAPTER,OLD_QUARRY_CHAPTER,DROWNED_GROTTO_CHAPTER,EMBER_CROSSING_CHAPTER,
  SANDFALL_CAVERN_CHAPTER,3,HANGING_GALLERY_CHAPTER,FLOODED_MINE_CHAPTER,CINDER_SHAFT_CHAPTER,SPLIT_BASIN_CHAPTER,
  AMBUSH_CHAPTER,TWIN_SLUICES_CHAPTER,...caves,WIZARDS_LOCK_CHAPTER,...MOUNTAIN_CHAPTERS.slice(0,-1),...snows,SUMMIT_CHAPTER,...trailOrder,LAST_CHAPTER
];
const TIMED_CHAPTERS=STORY_ORDER.slice(0,-1);
// Optional stops have stable save IDs, but never renumber the main campaign.
const routesTaken=bonusLevels.map(route=>({...route,skips:STORY_ORDER.slice(
  STORY_ORDER.indexOf(route.source)+1,STORY_ORDER.indexOf(route.exit))}));
export function skippedByRoute(save:Pick<StorySave,'mapTimes'>,id:number) {
  return routesTaken.some(route=>save.mapTimes[route.id]!==undefined && route.skips.includes(id));
}
export function storyIndex(id:number){return STORY_ORDER.indexOf(bonusById(id)?.source ?? id);}
const CHAPTER_NAMES:Readonly<Record<number,string>>={
  0:'The Cottage',1:'The Burrow',2:'The Sluice',3:'The Troll Den',
  [LAST_CHAPTER]:'Home Again',[BURIED_STEPS_CHAPTER]:'The Buried Steps',
  [LONG_SEAM_CHAPTER]:'The Long Seam',[DROWNED_GROTTO_CHAPTER]:'The Drowned Grotto',[EMBER_CROSSING_CHAPTER]:'The Ember Crossing',
  [HANGING_GALLERY_CHAPTER]:'The Hanging Gallery',[FLOODED_MINE_CHAPTER]:'The Flooded Mine',[CINDER_SHAFT_CHAPTER]:'The Cinder Shaft',
  [OLD_QUARRY_CHAPTER]:'The Old Quarry',[SANDFALL_CAVERN_CHAPTER]:'Sandfall Cavern',[SPLIT_BASIN_CHAPTER]:'The Split Basin',
  [AMBUSH_CHAPTER]:'The Tollworks',[TWIN_SLUICES_CHAPTER]:'The Twin Sluices',[WIZARDS_LOCK_CHAPTER]:'The Wizard’s Lock',
  [MOUNTAIN_CHAPTERS[0]]:MOUNTAIN_NAMES[0],[MOUNTAIN_CHAPTERS[1]]:MOUNTAIN_NAMES[1],[MOUNTAIN_CHAPTERS[2]]:MOUNTAIN_NAMES[2],
  [MOUNTAIN_CHAPTERS[3]]:MOUNTAIN_NAMES[3],[MOUNTAIN_CHAPTERS[4]]:MOUNTAIN_NAMES[4],
  [MOUNTAIN_CHAPTERS[5]]:MOUNTAIN_NAMES[5],[MOUNTAIN_CHAPTERS[6]]:MOUNTAIN_NAMES[6],
  [SUMMIT_CHAPTER]:MOUNTAIN_NAMES[7],
};
export const SURFACE_Y=37;
export const COTTAGE_X=19;
export const COTTAGE_LEFT_X=.65;
export const STORY_STORAGE='basalt-hollow-story-v1';
export const MODE_STORAGE='basalt-hollow-mode';
const INTRO_LINES=[
  {start:2.12,end:3.14,speaker:'wife',text:'Help!'},
  {start:3.18,end:4.15,speaker:'child',text:'Dad!'},
  {start:4.32,end:5.40,speaker:'child',text:'Mum!'},
  {start:5.54,end:6.96,speaker:'wizard',text:'Mohahahaha!'}
] as const;

export type IntroLine = typeof INTRO_LINES[number];
export function introLineAt(time:number) {
  const attackTime=time-INTRO_QUIET_SECONDS;
  return INTRO_LINES.find(line=>attackTime>=line.start && attackTime<line.end);
}

export function newStorySave():StorySave {
  return {chapter:0,introSeen:false,gear:[],equippedTool:'hands',elapsedMs:0,mapTimes:{}};
}

export function storyChapterName(chapter:number) {
  const bonus=bonusById(chapter);
  if(bonus)return bonus.name;
  const extra=routes.get(chapter);
  if(extra) return extra.name;
  const wing=upperMaps.find(map=>map.id===chapter);
  if(wing) return wing.name;
  const jungle=jungleLevels.find(map=>map.id===chapter);
  if(jungle) return jungle.name;
  const forest=woods.find(map=>map.id===chapter);
  if(forest) return forest.name;
  const trail=TRAIL_CHAPTERS[chapter];
  return trail ? trails[trail].name : CHAPTER_NAMES[chapter];
}
export function storyLevelNumber(chapter:number) { return TIMED_CHAPTERS.indexOf(chapter)+1; }

export function hasStoryIntro(chapter:number) { return chapter===0 || chapter===AMBUSH_CHAPTER || chapter===FIRST_MOUNTAIN_CHAPTER || chapter===FROSTFANG_CHAPTER || chapter===JUNGLE_CHAPTER || chapter===THRONE.id; }

function savedTime(value:unknown) {
  return typeof value==='number' && value>=0 && Number.isFinite(value) ? value : undefined;
}

function legacyGear(chapter:number,shovelUnlocked:boolean):Upgrade[] {
  const gear:Upgrade[]=[];
  if(STORY_ORDER.indexOf(chapter)>STORY_ORDER.indexOf(1)) gear.push('pickaxe');
  if(shovelUnlocked) gear.push('shovel');
  if(chapter===LAST_CHAPTER) gear.push('grapple');
  return gear;
}

// Older Story saves can still carry Expedition's ranged weapons.
function isStoryUpgrade(kind:unknown):kind is Upgrade {
  return typeof kind==='string' && isUpgrade(kind) && !usesAmmo(kind);
}

export function readStorySave(value:string|null):StorySave|null {
  try {
    const saved=JSON.parse(value ?? 'null');
    if(!saved) return null;
    const resumeChapter=saved.chapter===sealedSpringSuccessor.retired ? sealedSpringSuccessor.next : saved.chapter;
    if(!STORY_ORDER.includes(resumeChapter) && !bonusById(resumeChapter))return null;
    const mapTimes:StorySave['mapTimes']={};
    const sideTimes:StorySave['mapTimes']={};
    const records:NonNullable<StorySave['records']>={};
    for(const chapter of [...TIMED_CHAPTERS,...bonusLevels.map(b=>b.id)]) {
      const side=savedTime(saved.sideTimes?.[chapter]);
      if(side!==undefined)sideTimes[chapter]=side;
      const duration=savedTime(saved.mapTimes?.[chapter]);
      if(duration!==undefined) mapTimes[chapter]=duration;
      const record=saved.records?.[chapter];
      if((duration!==undefined || side!==undefined) && savedTime(record?.ms)!==undefined &&
        Number.isSafeInteger(record.score) && record.score>=0)records[chapter]={ms:record.ms,score:record.score};
    }
    const discovered=bonusLevels.filter(b=>Array.isArray(saved.discovered) && saved.discovered.includes(b.id)).map(b=>b.id);
    // Migrate the original shared Sandfall checkpoint without moving anyone back from the Mountains.
    const frost=bonusFrom(SANDFALL_CAVERN_CHAPTER)!;
    const inWell=resumeChapter===frost.source && saved.sandfallRoute==='bonus';
    if(saved.sandfallRoute==='shortcut' && mapTimes[frost.source]!==undefined) mapTimes[frost.id]=0;
    const missing=(id:number)=>mapTimes[id]===undefined && !skippedByRoute({mapTimes},id);
    const resumesAtAmbush=mapTimes[frost.id]===undefined && saved.chapter===LAST_CHAPTER && mapTimes[SPLIT_BASIN_CHAPTER]!==undefined &&
      mapTimes[WIZARDS_LOCK_CHAPTER]===undefined;
    const resumesAtMountain=saved.chapter===LAST_CHAPTER && mapTimes[WIZARDS_LOCK_CHAPTER]!==undefined &&
      mapTimes[MOUNTAIN_CHAPTERS[2]]===undefined;
    const nextMountain=saved.chapter===LAST_CHAPTER && mapTimes[MOUNTAIN_CHAPTERS[2]]!==undefined ?
      MOUNTAIN_CHAPTERS.slice(3).find(id=>mapTimes[id]===undefined) : undefined;
    const nextTrail=saved.chapter===LAST_CHAPTER && mapTimes[MOUNTAIN_CHAPTERS[6]]!==undefined ?
      (mapTimes[CASTLE_CHAPTER]!==undefined && mapTimes[castles[castles.length-1]]===undefined ? backfill : trailOrder)
        .find(missing) : undefined;
    const chapter=inWell ? frost.id : resumesAtAmbush ? AMBUSH_CHAPTER : resumesAtMountain ? FIRST_MOUNTAIN_CHAPTER : nextMountain ?? nextTrail ?? resumeChapter;
    const savedGear:unknown[]|null=Array.isArray(saved.gear) ? saved.gear : null;
    const gear=savedGear ? Array.from(new Set(savedGear.filter(isStoryUpgrade))) : legacyGear(resumeChapter,saved.shovelUnlocked===true);
    const selected=saved.equippedTool;
    const bossHearts=Array.isArray(saved.bossHearts) ? [...new Set<BossId>(saved.bossHearts.filter((id:unknown):id is BossId=>
      typeof id==='string' && Object.hasOwn(bossNames,id)))] : [];
    const equippedTool=selected==='hands' || isEquipment(selected) && gear.includes(selected) ? selected : null;
    const resumesAtNewAct=chapter!==saved.chapter;
    const sealed=chapter===ENTRY.id && resumesAtNewAct;
    const frostfang=chapter===FROSTFANG_CHAPTER;
    const frostfangSeen=frostfang && !resumesAtNewAct && saved.frostfangIntroSeen===true;
    const camp=!resumesAtNewAct && readFire(chapter,saved.camp);
    // Only an explicit pending arrival can replay the theft. Existing Jungle
    // saves and players entering through a campaign migration keep their gear.
    const introSeen=chapter===JUNGLE_CHAPTER ? resumesAtNewAct || saved.introSeen!==false || gear.includes('jet') :
      frostfang ? frostfangSeen : !hasStoryIntro(chapter) || !resumesAtNewAct && saved.introSeen===true;
    return {chapter,...(bossHearts.length?{bossHearts}:{}),...(camp?{camp}:{}),introSeen,
      ...(Object.keys(records).length ? {records}:{}),
      ...(!resumesAtNewAct && Number.isSafeInteger(saved.bonusPoints) && saved.bonusPoints>0 ? {bonusPoints:saved.bonusPoints}:{}),
      ...(saved.seamHeart===true ? {seamHeart:true} : {}),
      ...(discovered.length ? {discovered}:{}),...(Object.keys(sideTimes).length ? {sideTimes}:{}),
      ...(Number.isFinite(saved.weatherSeed) && saved.weatherSeed>=0 && saved.weatherSeed<1 ? {weatherSeed:saved.weatherSeed} : {}),
      ...(frostfangSeen ? {frostfangIntroSeen:true as const} : {}),
      ...(!resumesAtNewAct && (!frostfang || frostfangSeen) && saved.familySeen===true ? {familySeen:true} : {}),
      gear:sealed ? [] : gear,equippedTool:sealed ? 'hands' : equippedTool,
      elapsedMs:resumesAtNewAct && !inWell ? 0 : savedTime(saved.elapsedMs) ?? 0,mapTimes};
  } catch { return null; }
}

export function nextStoryChapter(chapter:number):number|undefined {
  const bonus=bonusById(chapter);
  if(bonus)return bonus.exit;
  const index=STORY_ORDER.indexOf(chapter);
  return index<0 ? undefined : STORY_ORDER[index+1];
}

export function storyPortalReady(chapter:number,introSeen:boolean,cooled:number,familySafe=false,yetiDefeated=false) {
  return nextStoryChapter(chapter)!==undefined && (!hasStoryIntro(chapter) || introSeen) && (chapter!==2 || cooled>0)
    && (chapter!==CASTLE_CHAPTER || familySafe) && (chapter!==SUMMIT_CHAPTER || yetiDefeated);
}

export function atStoryPortal(chapter:StoryChapter,player:{x:number;y:number}) {
  const {portal}=chapter;
  if(!portal) return false;
  // The family enters first. Count the space under the far side of the arch
  // so a player who reached the back wall while waiting can follow them.
  const dx=player.x-portal.x,dy=player.y-portal.y;
  if(chapter.environment==='castle' && dx>=0 && dx<=2.05) return dy>=-.88 && dy<1.6;
  return Math.hypot(dx,dy)<.91;
}

export function atSecretPortal(chapter:StoryChapter,player:{x:number;y:number}) {
  const gate=chapter.secretPortal;
  return !!gate && Math.hypot(player.x-gate.x,player.y-gate.y)<.91;
}

export function completeStoryMap(save:StorySave,secret=false):StorySave|null {
  const branch=secret && bonusFrom(save.chapter);
  // Completed saves play only the missing trails, preserving the original rescue and times.
  const next=branch ? branch.id :
    (backfill.includes(save.chapter) || save.chapter===SUMMIT_CHAPTER) && save.mapTimes[CASTLE_CHAPTER]!==undefined ?
    backfill.find(id=>id!==save.chapter && save.mapTimes[id]===undefined && !skippedByRoute(save,id)) ?? LAST_CHAPTER :
    nextStoryChapter(save.chapter);
  if(next===undefined) return null;
  const gear=next===ENTRY.id ? [] : entryGear(next,save.gear.filter(isStoryUpgrade));
  const disarmed=next===ENTRY.id || isEquipment(save.equippedTool) && !gear.includes(save.equippedTool);
  const {familySeen:_,frostfangIntroSeen:__,camp:___,bonusPoints,...progress}=save;
  const introSeen=next===JUNGLE_CHAPTER ? !save.gear.includes('jet') : !hasStoryIntro(next);
  return {...progress,chapter:next,introSeen,elapsedMs:0,gear,
    records:recordClear(save,save.chapter,rateLevel(save.chapter,save.elapsedMs,bonusPoints)),
    equippedTool:disarmed ? 'hands' : save.equippedTool,
    mapTimes:{...save.mapTimes,[save.chapter]:save.elapsedMs}};
}

export function storyResults(save:StorySave) {
  // The clock follows the route actually played. Optional return trips live in sideTimes.
  const splits=TIMED_CHAPTERS.flatMap((id,index)=>{
    const route=bonusFrom(id);
    return [id,...(route ? [route.id] : [])].flatMap(chapter=>{
      const duration=save.mapTimes[chapter];
      return duration===undefined ? [] : [{id:chapter,level:chapter===id ? index+1 : 0,name:storyChapterName(chapter),duration}];
    });
  });
  const complete=TIMED_CHAPTERS.every(id=>save.mapTimes[id]!==undefined || skippedByRoute(save,id));
  return {splits,total:splits.reduce((sum,split)=>sum+split.duration,0),complete};
}

export function formatMapTime(ms:number) {
  const tenths=Math.floor(ms/100);
  const minutes=Math.floor(tenths/600);
  const seconds=Math.floor(tenths/10)%60;
  return `${minutes}:${String(seconds).padStart(2,'0')}.${tenths%10}`;
}

export type EmberScene='start'|'cave'|'snow'|Environment;

export function emberSceneFor(chapter:StoryChapter|null):EmberScene {
  if(chapter?.backdrop)return chapter.backdrop;
  if(chapter?.environment) return chapter.environment;
  if(chapter?.mountain!==undefined) return 'snow';
  return chapter?.outdoors ? 'start' : 'cave';
}

// Each demo starts with its own inventory and never reads a campaign checkpoint.
export function emberdeepSave(scene:EmberScene):StorySave {
  const save=newStorySave();
  if(scene==='start') return save;
  if(scene==='snow') return {...save,chapter:MOUNTAIN_CHAPTERS[2],introSeen:true};
  if(scene!=='cave') return {...save,chapter:trailOrder.find(id=>TRAIL_CHAPTERS[id]===scene)!,introSeen:true,gear:[...trailGear],equippedTool:'pickaxe'};
  return {...save,chapter:2,introSeen:true,gear:['pickaxe','shovel'],equippedTool:'pickaxe'};
}

export function emberdeepLevel(scene:EmberScene='cave'):StoryChapter {
  if(scene==='start') return storyChapter(0);
  if(scene==='snow') {
    const route=storyChapter(MOUNTAIN_CHAPTERS[2]);
    // Continue the snow bank behind the left edge of the opening shot.
    const {solid}=route.level.layout;
    for(let i=0;i<solid.length;i+=WIDTH) solid.fill(solid[i+3],i,i+3);
    route.objective='Cross the icy pools. Find the shovel and get past the summit troll.';
    return route;
  }
  if(scene!=='cave') return environmentLevel(scene);
  const {layout,rect}=tiles(Material.Stone);
  rect(6,25,35,39,Material.Air);
  rect(7,25,16,28,1,layout.water);
  rect(6,25,7,30,Material.Stone);
  rect(16,25,17,28,Material.Clay);
  rect(15,25,16,27,Material.Clay);
  rect(15,25,16,27,0,layout.water);
  rect(17,22,25,25,Material.Air);
  rect(17,22,25,25,1,layout.lava);
  rect(25,25,35,26,Material.Stone);
  rect(26,26,35,27,Material.Stone);
  rect(29,27,35,28,Material.Stone);
  rect(33,28,35,29,Material.Stone);
  rect(21,35,32,39,Material.Stone);
  rect(22,34,30,35,Material.Stone);
  rect(26,33,29,34,Material.Stone);
  return {
    name:'Emberdeep',objective:'Dig down through the clay to cool the lava',
    portal:{x:31.05,y:28.88},
    level:{layout,spawn:{x:16.5,y:28.81},crates:[],pickups:[],startingGear:['pickaxe','shovel'],
      patrols:[patrol('maggot',27.5,27),patrol('lavaFly',21.5,25.65,2.2),patrol('eel',11,25.9,3.3)],
      roosts:[{kind:'bat',x:23.5,roof:34},{kind:'spider',x:27.5,roof:33}]}
  };
}

function outside(reunion:boolean,startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles(Material.Stone);
  rect(0,SURFACE_Y,WIDTH,HEIGHT,Material.Air);
  for(let x=0;x<WIDTH;x++) {
    const soilDepth=Math.round(4+.95*Math.sin(x*.29)+.6*Math.cos(x*.51));
    rect(x,SURFACE_Y-soilDepth,x+1,SURFACE_Y-1,Material.Dirt);
  }
  rect(0,SURFACE_Y-1,WIDTH,SURFACE_Y,Material.Grass);
  rect(26,SURFACE_Y-2,30,SURFACE_Y,Material.Sand);
  rect(27,SURFACE_Y-3,29,SURFACE_Y-2,Material.Sand);
  // Extend past the far laundry post so digging the sand leaves its footing flat.
  rect(COTTAGE_X-3,SURFACE_Y-2,COTTAGE_X+7,SURFACE_Y,Material.Foundation);
  return {
    name:storyChapterName(reunion ? LAST_CHAPTER : 0),
    objective:reunion ? 'Your family is safe' : 'Follow your family through the portal',
    outdoors:true,
    portal:reunion ? null : {x:32.5,y:SURFACE_Y+.88},
    level:{layout,spawn:{x:reunion ? 16.8 : 15.8,y:SURFACE_Y+.81},leftBoundary:COTTAGE_LEFT_X,
      pickups:[],crates:[],startingGear}
  };
}

function buriedSteps(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  rect(5,32,15,39,Material.Air);
  rect(5,36,8,39,Material.Stone);
  rect(11,26,26,30,Material.Air);
  // Seal both sides of the shaft. Only the middle is beyond the walls'
  // two-tile support, so this part drops into the cavity on entry.
  rect(10,26,15,32,Material.Sand);
  rect(15,29,16,32,Material.Sand);
  rect(12,26,14,28,Material.Air);
  rect(12,32,14,34,Material.Sand);
  rect(16,29,21,31,Material.Dirt);
  rect(17,20,29,24,Material.Air);
  rect(23,25,26,26,Material.Dirt);
  rect(23,24,26,25,Material.Sand);
  rect(25,20,29,21,Material.Stone);
  rect(17,18,21,20,Material.Dirt);
  rect(17,14,44,18,Material.Air);
  rect(23,17,28,18,Material.Sand);
  rect(39,18,44,22,Material.Air);
  rect(42,20,44,22,Material.Stone);
  // The last passage cuts through a soft bank and dips under the spider.
  profile(layout.solid,21,14,[1,1,1],Material.Dirt);
  profile(layout.solid,28,14,[-1,-1,-2,-2,-2,-2,-1,-1],Material.Air);
  profile(layout.solid,35,18,[1,2,2,3],Material.Air);
  return {
    name:storyChapterName(BURIED_STEPS_CHAPTER),objective:'Use the shovel to dig down through the sand and clear the passages.',preferredTool:'shovel',
    portal:{x:40.5,y:14.88},
    level:{layout,spawn:{x:6.5,y:32.81},crates:[],
      roosts:[{kind:'spider',x:33.5,roof:18}],
      pickups:startingGear.includes('shovel') ? [] : [{kind:'shovel',x:9.5,y:32.83}],startingGear}
  };
}

function hangingGallery(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  rect(8,29,25,40,Material.Air);
  rect(22,16,34,41,Material.Air);
  rect(34,30,55,42,Material.Air);
  rect(8,37,13,40,Material.Stone);
  rect(25,39,34,41,Material.Stone);
  rect(42,38,47,42,Material.Stone);
  rect(49,39,55,42,Material.Stone);
  // Keep the grapple face and the lip of the landing clear.
  profile(layout.solid,34,30,[0,0,1,1,2,3,3,2,2,1,1],Material.Stone);
  profile(layout.solid,46,30,[-1,-2,-2,-1],Material.Air);
  rect(22,16,34,23,1,layout.lava);
  return {
    name:storyChapterName(HANGING_GALLERY_CHAPTER),objective:'Aim up and right to hook the overhang. Swing across and jump to release',
    portal:{x:51.5,y:30.88},
    level:{layout,spawn:{x:12.5,y:29.81},crates:[],startingGear,
      patrols:[patrol('maggot',52.5,30),patrol('lavaFly',28,23.7,3.2)],
      roosts:[{kind:'bat',x:37.5,roof:42},{kind:'spider',x:45.5,roof:38}],
      pickups:startingGear.includes('grapple') ? [] : [{kind:'grapple',x:16.5,y:29.83}]}
  };
}

function floodedMine(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  rect(9,24,20,31,Material.Air);
  rect(16,18,37,24,Material.Air);
  rect(26,24,29,29,Material.Air);
  rect(33,24,45,31,Material.Air);
  rect(9,28,12,31,Material.Stone);
  // A buried diagonal seam ends in the deep pool. A longer straight
  // cut through two ribs opens an air pocket between them.
  rect(20,24,32,25,Material.Bedrock);
  rect(25,23,28,28,Material.Air);
  rect(23,18,25,24,Material.Obsidian);
  rect(28,21,30,25,Material.Obsidian);
  rect(25,21,27,22,Material.Obsidian);
  rect(25,20,26,21,Material.Obsidian);
  rect(33,18,35,21,Material.Stone);
  rect(35,18,36,22,Material.Stone);
  rect(36,18,37,23,Material.Stone);
  rect(16,18,23,23,1,layout.water);
  rect(25,18,33,23,1,layout.water);
  rect(33,21,35,23,1,layout.water);
  rect(35,22,36,23,1,layout.water);
  for(let i=0;i<layout.solid.length;i++) if(layout.solid[i])layout.water[i]=0;
  rect(40,29,45,31,Material.Stone);
  return {
    name:storyChapterName(FLOODED_MINE_CHAPTER),objective:'Drill through the submerged obsidian, then swim up to the far bank',
    portal:{x:42.5,y:24.88},preferredTool:'drill',
    level:{layout,trial:new CaveTrial('mine'),spawn:{x:12.5,y:24.81},crates:[],startingGear,
      patrols:[patrol('eel',19.5,19.1,3.2)],
      pickups:startingGear.includes('drill') ? [] : [{kind:'drill',x:14.5,y:24.83}]}
  };
}

function cinderShaft(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  rect(10,12,30,27,Material.Air);
  rect(18,25,34,41,Material.Air);
  rect(19,39,44,51,Material.Air);
  rect(25,22,34,25,Material.Stone);
  rect(18,33,23,36,Material.Stone);
  rect(30,40,44,44,Material.Stone);
  rect(10,21,14,27,Material.Stone);
  rect(19,49,26,51,Material.Stone);
  rect(39,49,44,51,Material.Stone);
  rect(25,8,30,12,Material.Air);
  rect(25,8,30,11,1,layout.lava);
  profile(layout.solid,15,12,[-1,-1,-2,-1],Material.Air);
  profile(layout.solid,26,51,[-3,-2,-2,-1,0,0,-1,-2],Material.Stone);
  profile(layout.solid,37,51,[-1,-2],Material.Bedrock);
  return {
    name:storyChapterName(CINDER_SHAFT_CHAPTER),objective:'Use the jet pack to climb. Land and release Fly to refill your fuel',
    portal:{x:40.5,y:44.88},
    portalEscape:{kind:'pack'},
    level:{layout,spawn:{x:13.5,y:12.81},crates:[],startingGear,
      patrols:[patrol('maggot',26,25),patrol('lavaFly',27.5,11.6,1.8)],
      roosts:[{kind:'bat',x:35.5,roof:51}],
      pickups:startingGear.includes('jet') ? [] : [{kind:'jet',x:20.5,y:12.83}]}
  };
}

function unityTiles(scene:UnityScene,origin:{x:number;y:number},fluidCeiling=HEIGHT) {
  const {layout,rect}=tiles();
  const point=(x:number,y:number)=>({x:origin.x+x,y:origin.y+y});
  const paint=(x0:number,y0:number,x1:number,y1:number,material:number)=>{
    const left=origin.x+x0,bottom=origin.y+y0,right=origin.x+x1,top=origin.y+y1;
    rect(left,bottom,right,top,material);
    if(material!==Material.Air) {
      rect(left,bottom,right,top,0,layout.water);
      rect(left,bottom,right,top,0,layout.lava);
    }
  };
  stampUnityMap(scene,(x,y,material,fluid)=>{
    const tile=origin.x+x+(origin.y+y)*WIDTH;
    layout.solid[tile]=material;
    // Keep headroom on the banks after the original fluid pockets settle.
    if(fluid && y<fluidCeiling) layout[fluid][tile]=1;
  });
  return {layout,point,paint};
}

function sandfallCavern(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,point,paint}=unityTiles(7,{x:14,y:10});
  // Rock ledges carry the high sand banks. The bedrock under them keeps
  // the pool in place and leaves the flooded sand seam as the way through.
  paint(12,12,33,14,Material.Bedrock);
  paint(9,17,13,18,Material.Stone);
  paint(10,20,13,21,Material.Stone);
  paint(13,14,18,24,Material.Air);
  paint(18,17,26,19,Material.Bedrock);
  paint(18,19,24,20,Material.Stone);
  paint(26,18,33,22,Material.Bedrock);
  paint(27,18,32,20,Material.Air);
  paint(28,20,31,21,Material.Air);
  paint(32,14,33,19,Material.Bedrock);
  paint(18,14,25,17,Material.Sand);
  paint(25,14,32,17,Material.Air);
  paint(26,17,32,18,Material.Air);
  paint(26,14,27,15,Material.Stone);
  paint(27,14,32,16,Material.Stone);
  profile(layout.solid,14,42,[-4,-3,-3,-2,-1,-1,0,0,-1,-2,-4,-4,-3,-2,-1],Material.Stone);
  profile(layout.solid,32,42,[-1,-2,-2,-3,-4,-4,-5,-5,-4,-3,-3,-2,-1,-1],Material.Bedrock);
  layout.water.fill(0);
  for(let y=14;y<23;y++) for(let x=12;x<18;x++) {
    const p=point(x,y),tile=p.x+p.y*WIDTH;
    if(layout.solid[tile]===Material.Air) layout.water[tile]=1;
  }
  return {
    name:storyChapterName(SANDFALL_CAVERN_CHAPTER),objective:'Dive and shovel through the sand tunnel. Swim up to the portal',
    preferredTool:'shovel',portal:point(29.5,16.88),
    level:{layout,spawn:point(12.1,22.81),crates:[],startingGear,
      pickups:startingGear.includes('shovel') ? [] : [{kind:'shovel',...point(12.5,22.83)}]}
  };
}

function splitBasin(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,point,paint}=unityTiles(9,{x:12,y:4});
  // Keep the old right-to-left route across the cooling pools. Dry shelves
  // bring the deep basin into range of the hook and jet pack.
  paint(50,25,61,28,Material.Stone);
  paint(43,24,50,27,Material.Stone);
  paint(37,22,43,25,Material.Stone);
  paint(12,48,21,54,Material.Air);
  paint(12,47,18,48,Material.Stone);
  // The plug spills onto the left paddles. Keep the wheel pit open to
  // the lower spillway so the reservoir drains even with a full shaft.
  const box=(x:number,y:number,w:number,h:number,m:number)=>{
    for(let row=y;row<y+h;row++)layout.solid.fill(m,row*WIDTH+x,row*WIDTH+x+w);
  };
  box(41,35,1,21,Material.Bedrock);
  box(42,43,8,1,Material.Bedrock);
  box(42,43,1,1,Material.Air);
  box(42,30,7,5,Material.Air);
  box(42,38,5,5,Material.Air);
  box(42,37,4,1,Material.Bedrock);
  box(46,34,1,4,Material.Air);
  box(43,44,1,4,Material.Bedrock);
  box(basinRig.plug.x,basinRig.plug.y,1,1,Material.Obsidian);
  box(42,45,1,3,Material.Bedrock);
  box(49,44,1,4,Material.Bedrock);
  box(44,44,5,4,Material.Air);
  box(41,basinRig.door.bottom,1,basinRig.door.top-basinRig.door.bottom,Material.Air);
  for(let row=44;row<48;row++)layout.water.fill(1,row*WIDTH+44,row*WIDTH+49);
  box(31,54,19,HEIGHT-54,Material.Bedrock);
  box(33,45,8,5,Material.Air);
  box(32,50,9,4,Material.Air);
  profile(layout.solid,32,54,[1,2,3,3,2,1,1],Material.Air);
  profile(layout.solid,59,56,[-3,-3,-2,-2,-1,0,0,-1,-2,-4,-5,-5,-6,-6,-7],Material.Stone);
  for(let i=0;i<layout.solid.length;i++)if(layout.solid[i])layout.water[i]=layout.lava[i]=0;
  return {
    name:storyChapterName(SPLIT_BASIN_CHAPTER),objective:'Head left over the split basin. Use the dry ridges to refuel',
    portal:point(16.5,48.88),
    level:{layout,trial:new CaveTrial('basin'),spawn:point(53.5,28.81),crates:[],startingGear,
      pickups:[...(!startingGear.includes('jet') ? [{kind:'jet' as const,...point(51.5,28.83)}] : []),
        ...(!startingGear.includes('drill') ? [{kind:'drill' as const,...point(48.5,27.83)}] : [])]}
  };
}

function unityChapter(index:number,scene:3|5|6,startingGear:readonly Upgrade[]):StoryChapter {
  const origin={x:14,y:16};
  const {layout,point,paint}=unityTiles(scene,origin,scene===5 ? 12 : 10);
  const spider=scene===3 ? {...point(46.5,14),left:origin.x+43,right:origin.x+50} : undefined;
  let spawn:{x:number;y:number},portal:{x:number;y:number},objective:string;
  if(scene===3) {
    // Frame the old surface as a cave. The clay and stone seams divide its galleries.
    paint(1,16,19,19,Material.Air);
    paint(22,16,38,20,Material.Air);
    paint(41,16,56,19,Material.Air);
    paint(58,16,69,20,Material.Air);
    paint(64,14,69,16,Material.Air);
    paint(26,12,34,14,Material.Air);
    paint(12,14,14,19,Material.Clay);
    // A solid sill leaves a walkable opening after the first blast.
    paint(9,12,16,14,Material.Bedrock);
    paint(36,14,38,20,Material.Stone);
    paint(53,14,55,19,Material.Clay);
    // Mine up through the thin cap for a high passage above the patrol.
    paint(39,20,55,24,Material.Air);
    paint(40,17,43,20,Material.Stone);
    paint(40,14,42,19,Material.Air);
    paint(51,17,54,20,Material.Clay);
    paint(51,14,54,19,Material.Air);
    // The high bypass follows a rising vein between the two ladder caps.
    profile(layout.solid,56,36,[1,1,2,2,2,1,1],Material.Clay);
    profile(layout.solid,55,40,[1,2,3,4,4,4,3,2,2,1],Material.Air);
    profile(layout.solid,31,30,[-1,-1,-2,-2,-1],Material.Air);
    profile(layout.solid,75,30,[1,2,1],Material.Stone);
    profile(layout.solid,76,36,[1,2,3,2,1],Material.Air);
    spawn=point(4.5,14.81);
    portal=point(66.5,14.88);
    objective='Blast through the seams or use your pickaxe. Watch for spiders.';
  } else if(scene===5) {
    paint(-4,13,5,18,Material.Air);
    paint(-4,10,2,13,Material.Stone);
    paint(11,14,21,19,Material.Air);
    paint(13,12,15,14,Material.Air);
    paint(15,13,21,14,Material.Air);
    paint(12,2,13,11,Material.Stone);
    paint(13,2,14,12,Material.Stone);
    paint(16,10,21,13,Material.Stone);
    // A submerged arch leaves a dry pocket on both sides.
    paint(7,10,10,16,Material.Bedrock);
    paint(6,11,11,17,Material.Bedrock);
    spawn=point(-1.5,13.81);
    portal=point(18.5,13.88);
    objective='Dive under the arch, then hold Up or Jump to surface';
  } else {
    paint(-4,13,3,18,Material.Air);
    paint(-4,10,3,13,Material.Stone);
    paint(3,14,14,19,Material.Air);
    paint(13,13,21,18,Material.Air);
    paint(14,10,21,13,Material.Stone);
    // Raise two footholds out of the basin at normal jump spacing.
    paint(5,9,7,13,Material.Bedrock);
    paint(10,9,12,13,Material.Bedrock);
    spawn=point(-1.5,13.81);
    portal=point(18.5,13.88);
    objective='Jump across the rock ledges above the lava';
  }
  return {
    name:storyChapterName(index),objective,portal,
    level:{layout,spawn,pickups:[],crates:[],startingGear,spider,
      // The slanted pocket below the slime's gallery, behind the last stone rib.
      seamHeart:scene===3 ? point(31.5,2.85) : undefined,
      patrols:scene===5 ? [patrol('eel',21,21.5,4.6)] :
        scene===3 ? [patrol('crystalSlime',43,28,2.25)] : [patrol('lavaFly',26.25,28.6,1)],
      ladders:scene===3 ? [{x:54.5,bottom:30,top:36},{x:66.5,bottom:30,top:36}] : undefined,
      roosts:scene===3 ? [{kind:'bat',x:39.5,roof:36},{kind:'spider',x:74.5,roof:36}] :
        scene===5 ? [{kind:'bat',x:30.5,roof:35}] : [{kind:'bat',x:33.5,roof:34}]}
  };
}

function tollworks(startingGear:readonly Upgrade[],introPending:boolean):StoryChapter {
  const {layout,rect}=tiles();
  const crateHome={x:7.5,y:32.4};
  rect(4,32,33,39,Material.Air);
  rect(32,32,50,49,Material.Air);
  rect(4,35,12,39,Material.Stone);
  // Leave headroom for the return trip with the crate before Ball is available.
  rect(10,32,11,33,Material.Sand);
  rect(10,34,11,35,Material.Stone);
  rect(31,32,32,39,Material.Bedrock);
  // An open runway lets the ball build speed. The pool catches short launches
  // and a descending stair under the lip doubles as the way back out.
  rect(45,32,50,33,Material.Stone);
  rect(46,33,50,34,Material.Stone);
  rect(47,34,50,35,Material.Stone);
  rect(48,35,50,36,Material.Stone);
  rect(50,25,64,49,Material.Air);
  rect(50,25,64,34,1,layout.water);
  rect(50,30,53,33,Material.Bedrock);
  rect(53,30,54,32,Material.Bedrock);
  rect(54,30,55,31,Material.Bedrock);
  rect(50,33,52,34,Material.Bedrock);
  rect(50,34,51,35,Material.Bedrock);
  rect(50,30,53,33,0,layout.water);
  rect(53,30,54,32,0,layout.water);
  rect(54,30,55,31,0,layout.water);
  rect(50,33,52,34,0,layout.water);
  rect(64,36,92,49,Material.Air);
  rect(82,36,83,38,Material.Dirt);
  rect(82,38,83,49,Material.Bedrock);
  rect(86,45,92,49,Material.Stone);
  // Raised vault over the ball launch, narrowing above the far bank.
  profile(layout.solid,13,39,[-2,-1,0,0,-1,-2,-2,-1],Material.Stone);
  profile(layout.solid,24,39,[1,2,3,3,2,1],Material.Air);
  profile(layout.solid,32,49,[-6,-6,-5,-5,-4,-3,-2,-1],Material.Bedrock);
  profile(layout.solid,44,49,[1,2,2,3,4,4,5,5,5,4,3,2,2,1],Material.Air);
  profile(layout.solid,60,49,[-1,-2,-3,-4,-4,-4,-3,-2,-1],Material.Stone);
  profile(layout.solid,76,49,[-1,-2,-2,-3,-4,-4],Material.Bedrock);
  profile(layout.solid,70,36,[-1,-2,-2,-2,-1],Material.Air);
  const pickups=[{kind:'roll',x:35.5,y:32.83},{kind:'shovel',x:80.5,y:36.83}] as const;
  return {
    name:storyChapterName(AMBUSH_CHAPTER),objective:'Crouch and dig left for a crate. Carry it back to the brass plate',
    objectiveAfterGate:'Leave the crate on the plate. Jump over it and head right for Ball Roll.',
    movementLesson:{ability:'roll',startX:34,endX:65,cue:{x:43.9,y:32},
      instruction:'Stop on the runway. Double-tap Down, then hold Right up the ramp. If you fall, press Up and swim left.',
      after:'Press Up to stand. Take the shovel, dig through the dirt seal, and fight or jump past the troll.'},
    portal:{x:89.5,y:36.88},level:{layout,spawn:{x:14.5,y:32.81},startingGear,crates:[crateHome],
      pickups:pickups.filter(pickup=>introPending || !startingGear.includes(pickup.kind)),
      troll:{x:86.25,y:36,left:84.45,right:87.45,caveTroll:true},
      patrols:[patrol('eel',58.5,28,4.5)],
      roosts:[{kind:'bat',x:74.5,roof:49}],
      crateGate:{plate:{x:23.5,y:32},crateHome,tiles:{x:31,y:32,height:7}}}
  };
}

function twinSluices(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  // Follow the upper channel to the first bank. The second feed is underneath
  // the walkway, reached through the sand on the far side of the first pool.
  rect(6,34,50,42,Material.Air);
  rect(6,41,11,42,Material.Stone);
  rect(21,29,33,34,Material.Air);
  // Leave a throwing ledge on the bank, with enough water to cool the crossing.
  rect(6,34,15,37,Material.Bedrock);
  rect(15,34,20,37,1,layout.water);
  rect(20,34,21,36,Material.Clay);
  rect(20,36,21,42,Material.Bedrock);
  rect(21,29,33,34,1,layout.lava);
  rect(34,39,40,42,Material.Stone);
  profile(layout.solid,31,42,[-1,-1,-2],Material.Stone);
  profile(layout.solid,40,42,[-2,-1,-1],Material.Stone);
  rect(43,28,52,34,Material.Air);
  rect(43,32,47,34,Material.Sand);
  rect(47,32,52,34,Material.Bedrock);
  rect(43,28,52,31,1,layout.water);
  rect(52,28,53,32,Material.Clay);
  rect(53,24,70,34,Material.Air);
  rect(53,24,70,28,1,layout.lava);
  rect(70,28,96,39,Material.Air);
  rect(77,35,83,39,Material.Stone);
  rect(80,21,88,28,Material.Air);
  rect(80,21,88,24,1,layout.water);
  rect(80,24,82,26,Material.Bedrock);
  rect(82,24,83,25,Material.Bedrock);
  rect(80,26,81,27,Material.Bedrock);
  // Keep the sill of each reservoir level so both flows still reach the lava.
  profile(layout.solid,21,42,[-3,-3,-2,-1,0,0,-1,-2,-2,-1],Material.Stone);
  profile(layout.solid,54,34,[1,2,3,4,4,3,2,1],Material.Air);
  profile(layout.solid,64,34,[-1,-2,-2,-1],Material.Bedrock);
  profile(layout.solid,88,39,[1,2,3,3,3,2,1],Material.Air);
  const pickups=[{kind:'shovel',x:9.5,y:37.83},{kind:'spin',x:74.5,y:28.83}] as const;
  return {
    name:storyChapterName(TWIN_SLUICES_CHAPTER),objective:'Open the upper sluice. Below the sand, find a second reservoir to cool the lower basin',
    movementLesson:{ability:'spin',startX:73,endX:89,cue:{x:79.4,y:28},
      instruction:'Run right to the green mark, then press Jump while still moving to spin across. Swim left if you fall.',
      after:'Follow the portal to Lantern Drift.'},
    preferredTool:'shovel',portal:{x:93.5,y:28.88},
    level:{layout,spawn:{x:8.1,y:37.81},startingGear,crates:[],pickups:pickups.filter(pickup=>!startingGear.includes(pickup.kind)),
      patrols:[patrol('cinderMaw',34.5,34)],
      roosts:[{kind:'spider',x:40.5,roof:40},{kind:'bat',x:46.5,roof:42}]}
  };
}

function wizardsLock(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  // The roof is close enough to hook from the lip, but the far bank is too
  // high for a jump. The return route climbs through a separate shaft.
  rect(7,22,20,38,Material.Air);
  rect(20,15,33,38,Material.Air);
  rect(20,15,33,20,1,layout.lava);
  rect(32,26,57,38,Material.Air);
  rect(28,21,34,24,Material.Bedrock);
  rect(30,23,34,25,Material.Bedrock);
  rect(32,24,34,26,Material.Bedrock);
  rect(25,30,32,33,Material.Stone);
  rect(41,26,43,38,Material.Obsidian);
  rect(56,18,66,43,Material.Air);
  rect(56,18,66,23,1,layout.lava);
  rect(61,31,74,49,Material.Air);
  rect(60,35,64,37,Material.Stone);
  rect(61,29,67,31,Material.Bedrock);
  rect(64,46,69,49,Material.Stone);
  rect(67,41,73,43,Material.Bedrock);
  rect(73,43,97,51,Material.Air);
  const arenaLeft=77;
  rect(73,43,arenaLeft,48,Material.Obsidian);
  rect(73,48,arenaLeft,51,Material.Bedrock);
  rect(84,48,92,51,Material.Stone);
  rect(arenaLeft,41,97,43,Material.Bedrock);
  // Shape the approach without moving the carrier, the grapple lip or the boss arena floor.
  profile(layout.solid,7,38,[-5,-4,-4,-3,-2,-2,-1],Material.Stone);
  profile(layout.solid,16,38,[1,2,2,3,3,2,2,1],Material.Air);
  profile(layout.solid,33,38,[-1,-2,-3,-3,-3,-2,-1],Material.Bedrock);
  profile(layout.solid,43,38,[-3,-2,-2,-1],Material.Stone);
  profile(layout.solid,77,51,[-2,-2,-1,0,0,-1,-2],Material.Stone);
  const hasDrill=startingGear.includes('drill');
  const pickups:Pickup[]=[{kind:'grapple',x:16.5,y:22.83}];
  if(!hasDrill && !startingGear.includes('pickaxe')) {
    pickups.push({kind:'pickaxe',x:12.5,y:22.83});
  }
  return {
    name:storyChapterName(WIZARDS_LOCK_CHAPTER),objective:hasDrill ?
      'Cross the lava, cut the seals, and climb to the lock. Fight or dodge the giant spider.' :
      'Hook across. Take the spider’s drill or pick through the seals.',
    preferredTool:'grapple',portal:{x:94.5,y:43.88},
    level:{layout,spawn:{x:10.5,y:22.81},startingGear,crates:[],pickups:pickups.filter(pickup=>!startingGear.includes(pickup.kind)),
      roosts:[{kind:'bat',x:49.5,roof:38},{kind:'spider',x:70.5,roof:41}],
      patrols:[{kind:'spider',x:38.7,y:26,left:36.1,right:40.2,
        carriedPickup:{kind:'drill',x:37.5,y:26.83}},patrol('lavaFly',24,20.55,2.6)],
      webSpider:{arenaLeft,x:87.8,y:43,left:86.2,right:90.8,dropSpots:[{x:80.5,y:43.85},{x:83,y:43.85},{x:93,y:43.85}]}}
  };
}

export function storyChapter(index:number,startingGear:readonly Upgrade[]=[],introPending=false):StoryChapter {
  const gear=startingGear.filter(isStoryUpgrade);
  const bonus=bonusById(index);
  const chapter=bonus ? bonus.build(gear) : buildStoryChapter(index,gear,introPending);
  if(!bonus)chapter.level.fires=storyFires[index];
  const branch=bonusFrom(index);
  if(branch)hidePortal(chapter,branch);
  const {level,portal}=chapter;
  if(level.key && portal && !level.keyDoor && level.flood?.kind!=='lava' && level.alpine?.id!==127)
    buildKeyExit(chapter,index);
  // The Meltwater Shelf's floating gate needs the volume of both reservoirs.
  if(!level.flood && level.alpine?.id!==121)recessPools(level.layout);
  return chapter;
}

function buildStoryChapter(index:number,startingGear:readonly Upgrade[],introPending:boolean):StoryChapter {
  const extra=routes.get(index);
  if(extra) return expedition(extra,startingGear);
  const wing=upperMaps.find(map=>map.id===index);
  if(wing) return upperCastle(wing,startingGear);
  if(index===0 || index===LAST_CHAPTER) return outside(index===LAST_CHAPTER,startingGear);
  const jungle=jungleLevels.find(map=>map.id===index);
  if(jungle) {
    const chapter=environmentLevel(jungle,startingGear);
    if(jungle.slug==='temple') {
      // The temple doubles back above the first route once the player has the key.
      const level=chapter.level;
      for(const [a,b,y] of [[74,94,50],[37,58,51],[4,21,49]]) {
        for(let row=y-2;row<y;row++)level.layout.solid.fill(Material.Foundation,a+row*WIDTH,b+row*WIDTH);
      }
      level.course=[
        {direction:-1,lip:74,top:50,left:37,right:58,y:51,restart:92,takeoff:78},
        {direction:-1,lip:37,top:51,left:4,right:21,y:49,restart:55,takeoff:44}
      ];
      const {solid}=level.layout;
      // The final launch still lands on the old upper terrace. The exit
      // sits one storey down, reached by the ladder at the terrace's rim.
      for(let y=44;y<49;y++) {
        solid.fill(Material.Air,17+y*WIDTH,20+y*WIDTH);
        if(y<48) solid.fill(Material.Air,14+y*WIDTH,17+y*WIDTH);
      }
      solid.fill(Material.Bedrock,14+43*WIDTH,20+43*WIDTH);
      level.ladders=[...(level.ladders ?? []),{x:18.3,bottom:44,top:49}];
      chapter.portal={x:jungle.exit,y:44.88};
    }
    return chapter;
  }
  const forest=woods.find(map=>map.id===index);
  if(forest) return woodlandLevel(forest,startingGear);
  const trail=TRAIL_CHAPTERS[index];
  if(trail) {
    const chapter=environmentLevel(trail,startingGear);
    if(trail==='island') {
      chapter.objective='Land between the crab’s claws to ride its shell, or swim beneath the piers.';
      chapter.level.patrols=chapter.level.patrols?.filter(p=>p.kind!=='gunner');
    }
    return chapter;
  }
  const mountain=MOUNTAIN_CHAPTERS.findIndex(id=>id===index);
  if(mountain>=0) {
    const route=mountainLevel(mountain);
    route.level.startingGear=startingGear;
    route.level.pickups=route.level.pickups.filter(pickup=>!startingGear.includes(pickup.kind));
    const movementLesson:StoryChapter['movementLesson']=mountain===4 ? {
      ability:'roll',startX:44,endX:91,cue:{x:67.5,y:29},
      instruction:'Double-tap Down on the snow. Hold Right to build speed and jump at the gold markers.',
      after:'Press Up to stand and enter the portal.',
    } : undefined;
    return {...route,name:storyChapterName(index),outdoors:true,mountain,movementLesson};
  }
  if(index===AMBUSH_CHAPTER) return tollworks(startingGear,introPending);
  if(index===TWIN_SLUICES_CHAPTER) return twinSluices(startingGear);
  if(index===WIZARDS_LOCK_CHAPTER) return wizardsLock(startingGear);
  if(index===BURIED_STEPS_CHAPTER) return buriedSteps(startingGear);
  if(index===LONG_SEAM_CHAPTER) return unityChapter(index,3,startingGear);
  if(index===DROWNED_GROTTO_CHAPTER) return unityChapter(index,5,startingGear);
  if(index===EMBER_CROSSING_CHAPTER) return unityChapter(index,6,startingGear);
  if(index===OLD_QUARRY_CHAPTER) return caveLevel(index,storyChapterName(index),startingGear);
  if(index===SANDFALL_CAVERN_CHAPTER) return sandfallCavern(startingGear);
  if(index===SPLIT_BASIN_CHAPTER) return splitBasin(startingGear);
  if(index===HANGING_GALLERY_CHAPTER) return hangingGallery(startingGear);
  if(index===FLOODED_MINE_CHAPTER) return floodedMine(startingGear);
  if(index===CINDER_SHAFT_CHAPTER) return cinderShaft(startingGear);
  const {layout,rect}=tiles();
  const spawn={x:8.5,y:26.81};
  rect(5,26,41,38,Material.Air);
  // A shaped ceiling gives each chamber a silhouette above the playable route.
  rect(5,34,11,38,Material.Stone);
  rect(34,35,41,38,Material.Stone);
  if(index===1) {
    rect(17,26,19,38,Material.Clay);
    rect(5,32,14,34,Material.Stone);
    rect(25,26,29,27,Material.Stone);
    rect(24,34,30,38,Material.Stone);
    rect(25,33,28,34,Material.Stone);
    const hasPickaxe=startingGear.includes('pickaxe');
    return {
      name:storyChapterName(1),objective:hasPickaxe ? 'Break the crate and dig through the clay seal' :
        'Recover the pickaxe, break the crate, and dig through the clay seal',portal:{x:35.5,y:26.88},
      portalEscape:{kind:'child',startX:37.5,afterX:19.5},
      level:{layout,spawn,pickups:hasPickaxe ? [] : [{kind:'pickaxe',x:11.5,y:26.83}],crates:[{x:14.5,y:26.4}],startingGear,
        roosts:[{kind:'bat',x:26.5,roof:33}]}
    };
  }
  if(index===2) {
    rect(5,34,11,38,Material.Air);
    rect(5,26,19,30,Material.Stone);
    rect(5,30,11,34,Material.Bedrock);
    rect(17,30,19,34,Material.Clay);
    rect(11,30,17,34,1,layout.water);
    rect(19,22,29,26,Material.Air);
    rect(19,22,29,26,1,layout.lava);
    profile(layout.solid,6,38,[1,2,3,3,3,2,2,1],Material.Air);
    profile(layout.solid,15,38,[-1,-2,-2,-3,-3,-2,-1,-1],Material.Stone);
    profile(layout.solid,24,38,[1,2,3,3,2,1],Material.Air);
    return {
      name:storyChapterName(2),objective:'Open the clay sluice to cool the lava',portal:{x:35.5,y:26.88},
      level:{layout,spawn:{x:8.5,y:34.81},pickups:[],
        crates:[],startingGear,roosts:[{kind:'bat',x:31.5,roof:38}]}
    };
  }
  rect(23,26,41,32,Material.Bedrock);
  rect(15,38,26,39,Material.Wood);
  rect(28,36,37,38,Material.Stone);
  profile(layout.solid,13,26,[-1,-2,-2,-1],Material.Air);
  profile(layout.solid,24,32,[1,1,1],Material.Stone);
  profile(layout.solid,37,32,[1,2,2,2],Material.Bedrock);
  rect(33,35,36,37,Material.Air);
  const hasHook=startingGear.includes('grapple');
  return {
    name:storyChapterName(3),objective:'Take the grappling hook to the arrows.',portal:{x:34.5,y:32.88},
    movementLesson:{ability:'grapple',startX:5,endX:23,cue:{x:20.5,y:29.8},
      instruction:'Fire the hook straight up beneath the arrows.',
      after:'Head right to the portal.'},
    level:{layout,spawn,pickups:hasHook ? [] : [{kind:'grapple',x:11.5,y:26.83}],crates:[],startingGear,
      roosts:[{kind:'spider',x:29.5,roof:36}]}
  };
}
