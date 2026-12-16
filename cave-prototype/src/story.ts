import { HEIGHT, Material, WIDTH } from './generator.ts';
import type { AuthoredLevel } from './game.ts';
import { stampUnityMap } from './story-unity-maps.ts';
import type { Equipment, Upgrade } from './upgrades.ts';

export type GameMode = 'sandbox' | 'story';
export type StorySave = {
  chapter:number;introSeen:boolean;shovelUnlocked:boolean;
  elapsedMs:number;mapTimes:Partial<Record<number,number>>;
};
export type StoryChapter = {
  name:string;
  objective:string;
  portal:{x:number;y:number}|null;
  level:AuthoredLevel;
  outdoors?:boolean;
  preferredTool?:Equipment;
  portalEscape?:{startX:number;afterX:number};
};

export const INTRO_QUIET_SECONDS=3;
export const INTRO_SECONDS=INTRO_QUIET_SECONDS+7.6;
export const PORTAL_GLIMPSE_SECONDS=.58;
export const LAST_CHAPTER=4;
export const BURIED_STEPS_CHAPTER=5;
const LONG_SEAM_CHAPTER=6;
const DROWNED_GROTTO_CHAPTER=7;
const EMBER_CROSSING_CHAPTER=8;
// Chapter numbers are saved IDs. Keep existing checkpoints when inserting a map.
export const STORY_ORDER:readonly number[]=[
  0,1,2,BURIED_STEPS_CHAPTER,LONG_SEAM_CHAPTER,DROWNED_GROTTO_CHAPTER,EMBER_CROSSING_CHAPTER,3,LAST_CHAPTER
];
const TIMED_CHAPTERS=STORY_ORDER.slice(0,-1);
const CHAPTER_NAMES:Readonly<Record<number,string>>={
  0:'The Cottage',1:'The Burrow',2:'The Sluice',3:'The Troll Den',
  [LAST_CHAPTER]:'Home Again',[BURIED_STEPS_CHAPTER]:'The Buried Steps',
  [LONG_SEAM_CHAPTER]:'The Long Seam',[DROWNED_GROTTO_CHAPTER]:'The Drowned Grotto',[EMBER_CROSSING_CHAPTER]:'The Ember Crossing'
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
  return {chapter:0,introSeen:false,shovelUnlocked:false,elapsedMs:0,mapTimes:{}};
}

export function storyChapterName(chapter:number) { return CHAPTER_NAMES[chapter]; }

function savedTime(value:unknown) {
  return typeof value==='number' && value>=0 && Number.isFinite(value) ? value : undefined;
}

export function readStorySave(value:string|null):StorySave|null {
  try {
    const saved=JSON.parse(value ?? 'null');
    if(!saved || !STORY_ORDER.includes(saved.chapter)) return null;
    const mapTimes:StorySave['mapTimes']={};
    for(const chapter of TIMED_CHAPTERS) {
      const duration=savedTime(saved.mapTimes?.[chapter]);
      if(duration!==undefined) mapTimes[chapter]=duration;
    }
    return {chapter:saved.chapter,introSeen:saved.chapter>0 || saved.introSeen===true,shovelUnlocked:saved.shovelUnlocked===true,
      elapsedMs:savedTime(saved.elapsedMs) ?? 0,mapTimes};
  } catch { return null; }
}

export function nextStoryChapter(chapter:number):number|undefined {
  const index=STORY_ORDER.indexOf(chapter);
  return index<0 ? undefined : STORY_ORDER[index+1];
}

export function storyPortalReady(chapter:number,introSeen:boolean,cooled:number) {
  return nextStoryChapter(chapter)!==undefined && (chapter!==0 || introSeen) && (chapter!==2 || cooled>0);
}

export function completeStoryMap(save:StorySave):StorySave|null {
  const next=nextStoryChapter(save.chapter);
  if(next===undefined) return null;
  return {...save,chapter:next,introSeen:true,elapsedMs:0,mapTimes:{...save.mapTimes,[save.chapter]:save.elapsedMs}};
}

export function storyResults(save:StorySave) {
  const splits=TIMED_CHAPTERS.flatMap(chapter=>{
    const duration=save.mapTimes[chapter];
    return duration===undefined ? [] : [{name:storyChapterName(chapter),duration}];
  });
  return {splits,total:splits.reduce((sum,split)=>sum+split.duration,0),complete:splits.length===TIMED_CHAPTERS.length};
}

export function formatMapTime(ms:number) {
  const tenths=Math.floor(ms/100);
  const minutes=Math.floor(tenths/600);
  const seconds=Math.floor(tenths/10)%60;
  return `${minutes}:${String(seconds).padStart(2,'0')}.${tenths%10}`;
}

function tiles(fill:number=Material.Bedrock) {
  const solid=new Uint8Array(WIDTH*HEIGHT).fill(fill);
  const water=new Float32Array(solid.length),lava=new Float32Array(solid.length);
  function rect(x0:number,y0:number,x1:number,y1:number,value:number,array:Uint8Array|Float32Array=solid) {
    for(let y=y0;y<y1;y++) array.fill(value,x0+y*WIDTH,x1+y*WIDTH);
  }
  return {layout:{solid,water,lava},rect};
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

function buriedSteps(shovelUnlocked:boolean):StoryChapter {
  const {layout,rect}=tiles();
  rect(5,32,15,39,Material.Air);
  rect(5,36,8,39,Material.Stone);
  rect(11,26,26,30,Material.Air);
  rect(11,30,15,32,Material.Sand);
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
  return {
    name:storyChapterName(BURIED_STEPS_CHAPTER),objective:'Dig down through the sand and clear the buried passages',preferredTool:'shovel',
    portal:{x:40.5,y:14.88},
    level:{layout,spawn:{x:8.5,y:32.81},crates:[],
      pickups:shovelUnlocked ? [] : [{kind:'shovel',x:10,y:32.83}],
      startingGear:shovelUnlocked ? ['pickaxe','shovel'] : ['pickaxe']}
  };
}

function unityChapter(index:number,scene:3|5|6,startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  const origin={x:14,y:16};
  const point=(x:number,y:number)=>({x:origin.x+x,y:origin.y+y});
  const paint=(x0:number,y0:number,x1:number,y1:number,material:number)=>
    rect(origin.x+x0,origin.y+y0,origin.x+x1,origin.y+y1,material);
  const spider=scene===3 ? {...point(46.5,14),left:origin.x+43,right:origin.x+50} : undefined;
  stampUnityMap(scene,(x,y,material,fluid)=>{
    const tile=origin.x+x+(origin.y+y)*WIDTH;
    layout.solid[tile]=material;
    // Keep headroom on the banks after the original fluid pockets settle.
    if(fluid && y<(fluid==='water' ? 12 : 10)) layout[fluid][tile]=1;
  });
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
    paint(36,14,38,20,Material.Stone);
    paint(53,14,55,19,Material.Clay);
    spawn=point(4.5,14.81);
    portal=point(66.5,14.88);
    objective='Dig through the seams. Strike the spider or jump over it';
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
  for(let i=0;i<layout.solid.length;i++) if(layout.solid[i]) layout.water[i]=layout.lava[i]=0;
  return {
    name:storyChapterName(index),objective,portal,
    level:{layout,spawn,pickups:[],crates:[],startingGear:['pickaxe',...startingGear],spider}
  };
}

export function storyChapter(index:number,shovelUnlocked=false):StoryChapter {
  const startingGear:Upgrade[]=shovelUnlocked ? ['shovel'] : [];
  if(index===0 || index===LAST_CHAPTER) return outside(index===LAST_CHAPTER,startingGear);
  if(index===BURIED_STEPS_CHAPTER) return buriedSteps(shovelUnlocked);
  if(index===LONG_SEAM_CHAPTER) return unityChapter(index,3,startingGear);
  if(index===DROWNED_GROTTO_CHAPTER) return unityChapter(index,5,startingGear);
  if(index===EMBER_CROSSING_CHAPTER) return unityChapter(index,6,startingGear);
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
    return {
      name:storyChapterName(1),objective:'Recover the pickaxe, break the crate, and dig through the clay seal',portal:{x:35.5,y:26.88},
      portalEscape:{startX:37.5,afterX:19.5},
      level:{layout,spawn,pickups:[{kind:'pickaxe',x:11.5,y:26.83}],crates:[{x:14.5,y:26.4}],startingGear}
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
    return {
      name:storyChapterName(2),objective:'Open the clay sluice to cool the lava',portal:{x:35.5,y:26.88},
      level:{layout,spawn:{x:8.5,y:34.81},pickups:shovelUnlocked ? [] : [{kind:'shovel',x:31.5,y:26.83}],
        crates:[],startingGear:['pickaxe',...startingGear]}
    };
  }
  rect(23,26,41,32,Material.Bedrock);
  rect(28,36,37,38,Material.Stone);
  return {
    name:storyChapterName(3),objective:'Take the hook. Aim up, fire, then hold Up to reel toward the ledge',portal:{x:34.5,y:32.88},
    level:{layout,spawn,pickups:[{kind:'grapple',x:11.5,y:26.83}],crates:[],startingGear:['pickaxe',...startingGear]}
  };
}
