import { HEIGHT, Material, WIDTH } from './generator.ts';
import type { AuthoredLevel } from './game.ts';
import type { Upgrade } from './upgrades.ts';

export type GameMode = 'sandbox' | 'story';
export type StorySave = {chapter:number; introSeen:boolean; shovelUnlocked:boolean};
export type StoryChapter = {
  name:string;
  objective:string;
  portal:{x:number;y:number}|null;
  level:AuthoredLevel;
  outdoors?:boolean;
  portalEscape?:{startX:number;afterX:number};
};

export const INTRO_QUIET_SECONDS=3;
export const INTRO_SECONDS=INTRO_QUIET_SECONDS+7.6;
export const PORTAL_GLIMPSE_SECONDS=.58;
export const LAST_CHAPTER=4;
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

export function readStorySave(value:string|null):StorySave|null {
  try {
    const saved=JSON.parse(value ?? 'null');
    if(!saved || !Number.isInteger(saved.chapter) || saved.chapter<0 || saved.chapter>LAST_CHAPTER) return null;
    return {chapter:saved.chapter,introSeen:saved.chapter>0 || saved.introSeen===true,shovelUnlocked:saved.shovelUnlocked===true};
  } catch { return null; }
}

export function storyPortalReady(chapter:number,introSeen:boolean,cooled:number) {
  return chapter<LAST_CHAPTER && (chapter!==0 || introSeen) && (chapter!==2 || cooled>0);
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
    name:reunion ? 'Home Again' : 'The Cottage',
    objective:reunion ? 'Your family is safe' : 'Follow your family through the portal',
    outdoors:true,
    portal:reunion ? null : {x:32.5,y:SURFACE_Y+.88},
    level:{layout,spawn:{x:reunion ? 16.8 : 15.8,y:SURFACE_Y+.81},leftBoundary:COTTAGE_LEFT_X,
      pickups:reunion || startingGear.includes('shovel') ? [] : [{kind:'shovel',x:25.5,y:SURFACE_Y+.84}],crates:[],startingGear}
  };
}

export function storyChapter(index:number,shovelUnlocked=false):StoryChapter {
  const startingGear:Upgrade[]=shovelUnlocked ? ['shovel'] : [];
  if(index===0 || index===LAST_CHAPTER) return outside(index===LAST_CHAPTER,startingGear);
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
    const pickups:AuthoredLevel['pickups']=[{kind:'pickaxe',x:11.5,y:26.83}];
    if(!shovelUnlocked) pickups.push({kind:'shovel',x:6.7,y:26.83});
    return {
      name:'The Burrow',objective:'Take the pickaxe, break the crate, and dig through the clay seal',portal:{x:35.5,y:26.88},
      portalEscape:{startX:37.5,afterX:19.5},
      level:{layout,spawn,pickups,crates:[{x:14.5,y:26.4}],startingGear}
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
      name:'The Sluice',objective:'Open the clay sluice to cool the lava',portal:{x:35.5,y:26.88},
      level:{layout,spawn:{x:8.5,y:34.81},pickups:[],crates:[],startingGear:['pickaxe',...startingGear]}
    };
  }
  rect(23,26,41,32,Material.Bedrock);
  rect(28,36,37,38,Material.Stone);
  return {
    name:'The Troll Den',objective:'Take the hook. Aim up, fire, then hold Up to reel toward the ledge',portal:{x:34.5,y:32.88},
    level:{layout,spawn,pickups:[{kind:'grapple',x:11.5,y:26.83}],crates:[],startingGear:['pickaxe',...startingGear]}
  };
}
