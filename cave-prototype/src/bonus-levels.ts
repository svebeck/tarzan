import { Material, WIDTH, profile, tiles } from './generator.ts';
import type { StoryChapter } from './story.ts';
import type { Upgrade } from './upgrades.ts';

function frostwell(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  // Dry banks flank a low crossing under a hanging lake. Its clay plug
  // is reachable from the central step, even with no movement upgrades.
  rect(18,13,42,29,Material.Air);
  rect(11,20,19,29,Material.Air);
  rect(41,20,49,29,Material.Air);
  profile(layout.solid,11,29,[0,1,1,2,3,3,2,2,1],Material.Air);
  profile(layout.solid,39,29,[1,2,2,3,2,2,1],Material.Air);
  profile(layout.solid,18,13,[1,0,0,0,0,1,2,3,4,5,6,6,6,6,5,4,3,2,1,0,0,0,0,1],Material.Bedrock);
  rect(23,21,37,29,Material.Bedrock);
  rect(24,22,36,37,Material.Air);
  const banks=[3,1,1,0,0,0,0,0,0,0,1,2];
  profile(layout.solid,24,22,banks,Material.Bedrock);
  banks.forEach((rise,i)=>rect(24+i,22+rise,25+i,34,1,layout.water));
  rect(28,21,32,22,Material.Clay);
  profile(layout.solid,24,37,[0,1,2,2,3,4,4,3,2,1,1,0],Material.Air);
  rect(12,19,17,20,Material.Snow);
  rect(43,19,48,20,Material.Snow);
  return {
    name:'The Frostwell',backdrop:'snow',objective:'Break the clay overhead. Swim up for the key, then cross to the wizard’s gate.',
    preferredTool:'pickaxe',portal:{x:50.5,y:20.88},
    level:{layout,spawn:{x:20.5,y:13.81},crates:[],startingGear,key:{x:14.5,y:20.85},
      pickups:startingGear.includes('pickaxe') ? [] : [{kind:'pickaxe',x:22.5,y:13.85}]}
  };
}

function iceRun(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  // Two low switchbacks. A wide catch at the bend leaves room to turn around.
  rect(9,36,23,44,Material.Air);
  rect(21,36,38,37,Material.Air);
  rect(13,35,38,36,Material.Ice);
  rect(38,30,45,41,Material.Air);
  rect(15,30,38,31,Material.Air);
  rect(12,29,44,30,Material.Ice);
  rect(7,24,16,32,Material.Air);
  rect(10,24,32,28,Material.Air);
  rect(27,28,31,29,Material.Air);
  profile(layout.solid,10,44,[0,1,1,2,2,1,0,-1,-1,-2,-2],Material.Air);
  return {name:'The Ice Flume',backdrop:'snow',objective:'Roll under the ice. Reverse at each drop.',
    portal:{x:28.5,y:24.88},level:{layout,startingGear,spawn:{x:12,y:36.81},crates:[],
      pickups:startingGear.includes('roll') ? [] : [{kind:'roll',x:16.5,y:36.85}]}};
}

function breath(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  // The deep cuts alternate with raised reefs, with breathing space above each reef.
  rect(6,26,17,35,Material.Air);
  rect(10,19,57,28,Material.Air);
  rect(10,19,57,25,1,layout.water);
  for(const x of [19,35,49]){
    rect(x,22,x+5,28,Material.Bedrock);
    rect(x,22,x+5,25,0,layout.water);
    rect(x+1,21,x+4,22,Material.Bedrock);
    rect(x+1,21,x+4,22,0,layout.water);
  }
  for(const x of [27,42]){
    rect(x,19,x+4,23,Material.Bedrock);
    rect(x,19,x+4,23,0,layout.water);
    rect(x-2,28,x+5,32,Material.Air);
    profile(layout.solid,x-1,32,[1,2,2,2,1],Material.Air);
  }
  rect(55,25,66,34,Material.Air);
  rect(57,24,65,25,Material.Grass);
  return {name:'The Breathing Roots',environment:'swamp',objective:'Dive under the roots. Catch your breath above the reefs.',
    portal:{x:62,y:25.88},level:{layout,startingGear,spawn:{x:8,y:26.81},crates:[],pickups:[],
      ladders:[{x:56.5,bottom:19,top:26}]}};
}

function belfry(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  rect(10,20,33,49,Material.Air);
  rect(10,19,33,20,Material.Grass);
  for(const [x,y,width] of [[20,23,13],[10,26,7],[20,29,13],[10,32,7],[20,35,13]]){
    rect(x,y-1,x+width,y,Material.Wood);
    rect(x===10 ? 10 : 30,y-2,x===10 ? 13 : 33,y-1,Material.Wood);
  }
  rect(26,34,30,35,Material.Bedrock);
  profile(layout.solid,10,49,[-4,-3,-2,-2,-1,-1,0,0,1,2,3,3,2,2,1,0,-1,-2,-2,-3,-4,-4,-5],Material.Wood);
  return {name:'Owlspire',environment:'forest',objective:'Climb the alternating branches to the high hollow.',
    portal:{x:28,y:35.88},level:{layout,startingGear,spawn:{x:14,y:20.81},crates:[],
      pickups:startingGear.includes('spin') ? [] : [{kind:'spin',x:16.5,y:20.85}]}};
}

function offering(startingGear:readonly Upgrade[]):StoryChapter {
  const {layout,rect}=tiles();
  rect(8,24,41,30,Material.Air);
  rect(12,30,23,35,Material.Air);
  // A single tile of support keeps the landing below the crate's break speed.
  rect(13,24,15,28,Material.Sand);
  rect(15,24,17,25,Material.Sand);
  profile(layout.solid,12,35,[-3,-2,-1,-1,0,1,1,0,-1,-2,-3],Material.Bedrock);
  profile(layout.solid,23,30,[0,1,2,2,2,1,0,0,-1],Material.Air);
  rect(19,24,22,25,Material.Bedrock);
  rect(32,24,33,30,Material.Bedrock);
  const crateHome={x:15.5,y:25.4};
  return {name:'The Lost Offering',environment:'desert',objective:'Undercut the sand. Carry the fallen crate to the plate.',
    preferredTool:'shovel',portal:{x:37.5,y:24.88},
    level:{layout,startingGear,spawn:{x:10,y:24.81},crates:[crateHome],
      pickups:startingGear.includes('shovel') ? [] : [{kind:'shovel',x:11.5,y:24.85}],
      crateGate:{crateHome,plate:{x:26.5,y:24},tiles:{x:32,y:24,height:6}}}};
}

// Map coordinates are percentages of each zone panorama. Branches are off the numbered trail.
export const bonusLevels=[
  {id:1001,name:'The Frostwell',source:13,exit:17,stop:{x:35,y:23},build:frostwell},
  {id:1002,name:'The Ice Flume',source:122,exit:129,stop:{x:61,y:41},build:iceRun},
  {id:1003,name:'The Breathing Roots',source:143,exit:150,stop:{x:54,y:53},build:breath},
  {id:1004,name:'Owlspire',source:31,exit:42,stop:{x:35,y:43},build:belfry},
  {id:1005,name:'The Lost Offering',source:182,exit:190,stop:{x:50,y:38},build:offering}
];
export const bonusFrom=(chapter:number)=>bonusLevels.find(route=>route.source===chapter);
export const bonusById=(id:number)=>bonusLevels.find(route=>route.id===id);

export function hidePortal(chapter:StoryChapter,route:typeof bonusLevels[number]){
  const {solid,water}=chapter.level.layout;
  function box(x:number,y:number,w:number,h:number,m:number){
    for(let j=y;j<y+h;j++)solid.fill(m,j*WIDTH+x,j*WIDTH+x+w);
  }
  function arch(x:number,y:number){
    box(x-3,y-1,6,1,Material.Bedrock);
    box(x-3,y,6,5,Material.Air);
    box(x-2,y+5,4,1,Material.Air);
    chapter.secretPortal={x,y:y+.88};
  }
  switch(route.source){
    case 13:
      box(39,11,4,1,Material.Bedrock);
      chapter.secretPortal={x:41,y:12.88};
      break;
    case 122:
      // Only the deep snow between the ice runs gives way. Roll back under the starting shelf.
      box(35,18,3,7,Material.Snow);
      box(24,18,11,1,Material.Air);
      arch(21,18);
      box(35,18,3,2,Material.Air);
      if(!chapter.level.startingGear.includes('roll'))chapter.level.pickups.push({kind:'roll',x:36.5,y:18.85});
      break;
    case 143:
      // A low flooded burrow behind the west bank, below the crocodile's deck.
      arch(12,12);
      box(15,12,7,3,Material.Air);
      box(18,15,4,6,Material.Air);
      box(22,19,3,2,Material.Clay);
      for(let y=12;y<21;y++)for(let x=9;x<22;x++)if(!solid[x+y*WIDTH])water[x+y*WIDTH]=1;
      chapter.level.ladders=[...chapter.level.ladders ?? [],{x:21.5,bottom:12,top:19}];
      break;
    case 31:
      // A spin jump from the lip reaches the broken branch above the wolves.
      box(20,28,6,1,Material.Wood);
      box(24,27,2,1,Material.Wood);
      // Hollow out the upper trunk, retaining a bark shell on all four sides.
      arch(43,41);
      box(40,40,6,1,Material.Wood);
      box(40,41,1,6,Material.Wood);
      box(45,41,1,6,Material.Wood);
      break;
    case 182:
      // Double back from the drain, past the west wall under the scorpion.
      arch(12,15);
      box(15,15,7,2,Material.Air);
      box(22,15,3,2,Material.Sand);
      break;
  }
}
