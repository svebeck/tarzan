import { patrol, type PatrolKind } from './enemy-catalog.ts';
import type {AuthoredLevel} from './game.ts';
import {Material as M,ridge} from './generator.ts';
import {depth,raised,deepBolts,deepCamps} from './world-depth.ts';
import {seaCurrent} from './coastal-pass.ts';
import {siphons} from './gear-routes.ts';

// Entries are the continuous upwellings, not whole pools. Keep the visual
// bubble curtains and the force in exactly the same columns.
export const vents=[
  seaCurrent,
  {x:38,bottom:29,top:51,width:5},{x:58,bottom:28,top:55,width:4},
  ...siphons
];
export const falls=[{x:413,top:82,bottom:55},{x:451,top:94,bottom:55}];
export const drownedCity={left:4,right:94,top:65};
export const roots=[[107,76],[117,81],[129,86],[141,82],[153,87],[165,91]];
export const spires=[[514,12,10],[535,22,10],[554,34,8],[573,47,9],[555,59,7],
  [534,71,7],[552,85,6],[572,78,8],[592,94,10],[611,64,9],[623,44,7]];
export const stairs=Array.from({length:7},(_,i)=>({y:109-i*10,dir:i%2 ? 1 : -1}));

export function expandWorld(level:AuthoredLevel,seed:number,floors:Uint8Array[],natural:boolean){
  // Leave the previous generator intact for the three-way save migration.
  const old=level.layout,width=old.width!,height=old.height!+depth,size=width*height;
  const solid=new Uint8Array(size),water=new Float32Array(size),lava=new Float32Array(size),swamp=new Float32Array(size);
  const offset=depth*width;
  solid.set(old.solid,offset);water.set(old.water,offset);lava.set(old.lava,offset);swamp.set(old.swamp!,offset);
  level.layout={width,height,solid,water,lava,swamp};
  level.surface=level.surface!.map(y=>y+depth);
  level.spawn=raised(level.spawn);
  level.pickups=level.pickups.map(raised);
  level.driftwood=level.driftwood?.map(raised);
  level.ziplines=level.ziplines?.map(l=>({...l,start:l.start+depth,end:l.end+depth}));
  const nest=level.webSpider!,peak=level.yeti!,marsh=level.mangrove!;
  level.webSpider={...raised(nest),dropSpots:nest.dropSpots.map(raised)};
  level.yeti={...raised(peak),landing:raised(peak.landing)};
  level.mangrove={...marsh,vines:marsh.vines.map(raised),patrols:marsh.patrols.map(raised)};
  // The actual vault and its guards stay on the bottom of the world.
  const enemies=level.patrols!.map(p=>p.kind==='knight' && p.y===13 ? p : raised(p));
  level.patrols=enemies;
  const ladders=level.ladders!.map(l=>({...l,top:l.top+depth,bottom:l.bottom+depth}));
  level.ladders=ladders;
  function box(x:number,y:number,w:number,h:number,m:number=M.Air){
    for(let j=y;j<y+h;j++){
      const i=x+j*width;
      solid.fill(m,i,i+w);
      water.fill(0,i,i+w);lava.fill(0,i,i+w);swamp.fill(0,i,i+w);
    }
  }
  function ladder(x:number,y:number,top:number,landing=false){
    box(x,y,2,top-y+2);ladders.push({x:x+1,bottom:y,top,landing});
  }
  function tunnel(points:[number,number][],clearance:number){
    ridge(points,(x,y)=>box(x,y,1,clearance+Math.round(1+Math.cos(x*.55))));
  }
  function cavern(x:number,y:number,rx:number,ry:number){
    for(let u=-rx+1;u<rx;u++){
      const r=Math.sqrt(1-u*u/(rx*rx));
      const h=Math.round(ry*r);
      const shift=Math.round(1.7*Math.sin(u*.32)+1.4*Math.cos(u*.81));
      const ledge=natural ? Math.round(r*(2*Math.sin((x+u)*.23)+1.4*Math.cos(u*.49+y))) : 0;
      const arch=natural ? Math.round(r*(2.5*Math.sin(u*.35+x)+Math.cos(u*.16+y))) : 0;
      box(x+u,y-h+shift+ledge,1,2*h+Math.round(2*Math.cos(u*.42))+arch-ledge);
    }
  }
  // Profiles run along the face of a bank, from either floor to roof
  // or west to east. Paint before adding rungs, water and landmarks.
  function bed(bottom:number,points:[number,number][],material:number=M.Stone){
    ridge(points,(x,y)=>box(x,bottom,1,y-bottom,material));
  }
  function recess(edge:number,side:number,points:[number,number][]){
    ridge(points,(y,w)=>box(side<0 ? edge-w : edge,y,w,1));
  }
  function fill(left:number,right:number,base:number,top:number,liquid=water){
    for(let y=base;y<top;y++)for(let x=left;x<right;x++){
      const i=x+y*width;
      if(!solid[i])liquid[i]=1;
    }
  }
  function post(x:number,y:number,w:number,h:number,m:number=M.Foundation){
    box(x,y,w,h,m);box(x-1,y+h-2,w+2,2,m);
  }
  function guard(kind:PatrolKind,x:number,y:number,r:number){
    enemies.push(patrol(kind,x,y,r));
  }
  for(let y=0;y<depth+2;y++)for(let x=0;x<width;x++){
    const vein=Math.sin(x*.24+y*.19+seed%9)+Math.cos(y*.44-x*.12);
    solid[x+y*width]=vein>1.82 ? M.Gravel : vein< -1.87 ? M.Clay : M.Stone;
  }
  // Interrupt the old parallel galleries with tall rooms, rock folds
  // and diagonal passages. Preserve authored ore lifts and boss arenas.
  for(const [x,y,w,h] of [[11,141,8,17],[99,145,10,19],[198,150,9,17],
    [402,121,10,15],[487,148,19,21],[620,137,15,28]]){
    cavern(x,y,w,h);
    box(x-6,y-3,6,1,M.Wood);box(x+2,y+5,6,1,M.Wood);
  }
  guard('maggot',103,151,0);
  // A timber span carries the route back from the spider’s nest.
  box(194,163,10,1,M.Wood);
  guard('crystalSlime',198,164,3);
  for(const [x,tier,dy] of [[86,0,-8],
    [380,1,9],[477,1,9],[540,0,8],[582,0,-8],[619,2,-9]]){
    const row=floors[tier],a=row[x-6]+depth,b=row[x+6]+depth;
    const c=Math.round((a+b)/2)+dy;
    box(x-4,Math.min(a,b)-1,9,14,M.Stone);
    tunnel([[x-12,row[x-12]+depth],[x,c],[x+12,row[x+12]+depth]],5);
  }
  // Clear a second tile above the sand pocket. A tall miner needs the
  // headroom when stepping up from the left-facing bevel.
  box(192,178,6,1);
  box(192,179,6,1,M.Wood);
  // Drowned City. Dive from the ruined belfry or enter the upper levels
  // from the east bank. The broken nave has three trapped air pockets.
  cavern(49,56,44,37);
  if(natural){
    // Scour a pair of bays into the walls around the submerged ruins.
    recess(14,-1,[[39,2],[44,6],[47,6],[52,10],[57,8],[60,5],[64,3]]);
    recess(85,1,[[45,0],[49,6],[55,7],[59,5],[61,9],[66,4],[69,0]]);
  }
  ladder(17,68,depth+floors[2][17]);
  box(13,66,13,2,M.Foundation);
  box(21,51,3,14,M.Foundation);box(11,49,13,2,M.Foundation);
  for(const [x,y,h] of [[27,20,14],[47,20,26],[69,18,18],[74,30,25],[34,49,13],[60,54,10]]){
    post(x,y,4,h);box(x+1,y+3,2,4);
  }
  box(24,33,20,1,M.Foundation);box(24,34,12,4);
  box(22,39,14,2,M.Foundation);box(27,39,3,4);
  box(44,59,11,2,M.Foundation);box(55,36,11,2,M.Foundation);
  box(9,65,66,5);
  box(76,70,19,12);box(78,75,18,3,M.Stone);
  ladder(76,60,78);ladder(93,78,depth+floors[2][93]);
  fill(drownedCity.left,drownedCity.right,14,drownedCity.top);
  // Air under closed caps, with the opening beneath the waterline.
  for(const [x,y] of [[23,34],[45,48],[63,41]]){
    box(x,y,8,4,M.Foundation);box(x+1,y,6,3);
  }
  guard('piranha',52,54,5);guard('piranha',40,42,3);
  guard('eel',14,60,5);
  guard('eel',50,56,4.5);

  // Hollow Roots. Overlapping vaults reveal the same suspended cabins
  // from the canopy and from the stream on the floor.
  cavern(138,72,41,33);cavern(159,64,19,28);
  tunnel([[90,78],[97,78],[107,70]],5);
  box(100,67,13,2,M.Wood);
  for(const [x,y] of roots){
    box(x-2,y,5,2,M.Wood);
    box(x, y+2,1,Math.max(1,102-y),M.Wood);
  }
  for(const [x,y,w] of [[115,66,7],[127,73,6],[141,69,7],[153,75,6],[164,79,10],[126,51,9],[140,55,7]]){
    box(x,y-1,w,1,M.Wood);
  }
  guard('maggot',129,51,0);
  if(natural){
    // Deep scour pools under the roots, separated by exposed mud banks.
    // Backfill the old ellipses below the stream to leave no hollow dam.
    box(98,39,78,9);
    bed(34,[[98,45],[104,43],[109,43],[113,46],[117,42],[122,40],[125,41],
      [131,46],[134,47],[138,44],[144,43],[148,44],[153,40],[157,39],
      [161,42],[165,46],[171,48],[176,48]]);
    bed(42,[[107,44],[110,48],[112,48],[116,43]]);
  }else{
    box(98,43,78,5);box(99,41,73,2,M.Stone);
    fill(100,171,43,46);box(108,43,5,5,M.Stone);
  }
  ladder(104,43,69);ladder(168,48,79);
  if(natural)fill(100,171,39,46);
  box(162,46,16,2,M.Stone);
  ladder(157,75,108);box(140,108,19,4);
  ladder(136,Math.min(108,depth+floors[2][136]),115);
  box(135,108,7,5);
  // The return ladder surfaces under the gallery floor. Keep the
  // through route above the hatch and the approach underneath distinct.
  box(141,111,20,2,M.Wood);box(159,105,2,6,M.Wood);
  box(141,113,20,3);
  guard('bandit',144,69,2);
  // Copper Run. A high ball-only inlet, descending ramp, launch lip
  // and return road. A failed jump lands in the lower switchback.
  ladder(182,48,depth+floors[2][182]);box(173,48,12,6);
  box(180,46,6,2,M.Stone);box(180,86,16,7,M.Bedrock);
  box(181,88,15,1);box(181,86,3,7);box(184,88,5,5);
  cavern(232,73,17,17);
  ridge([[195,88],[200,85],[220,85]],(x,y)=>{
    box(x,y-4,1,4,M.Stone);box(x,y,1,11);
  });
  box(220,63,29,34);
  if(natural){
    // Retain the launch tangent and the arc above it. Cut back the
    // ceiling into two high lobes and taper the lip below the jump.
    ridge([[196,96],[203,100],[208,98],[214,97],[220,101],[227,103],
      [230,101],[234,102],[242,98],[247,97],[249,94]],(x,y)=>box(x,96,1,y-96));
    recess(220,-1,[[68,7],[71,5],[75,8],[79,4],[82,3],[85,0]]);
    recess(249,1,[[68,0],[73,3],[78,2],[81,4],[84,1],[88,3],[95,0]]);
  }
  box(238,83,11,2,M.Wood);
  tunnel([[182,48],[197,48],[211,59],[221,62],[240,62],[244,58]],5);
  box(217,61,33,2,M.Gravel);
  tunnel([[204,54],[211,47],[223,35],[233,35],[239,38],[258,38]],5);
  if(natural){
    // Close the dead seam left under the catch pool by the old tunnel.
    bed(56,[[219,63],[222,64],[225,63],[230,65],[234,63],[239,63],[244,64],[249,68]],M.Gravel);
  }else box(220,63,29,6);
  box(216,63,4,5,M.Stone);
  box(249,63,2,6,M.Stone);
  if(!natural)fill(220,249,63,68);
  ladder(220,63,68);
  box(215,68,6,6);
  tunnel([[206,54],[212,60],[216,64]],5);
  if(natural){
    fill(220,249,63,68);
    bed(63,[[215,63],[217,67],[218,68],[220,66]]);
  }
  ladder(193,48,82);
  tunnel([[193,82],[189,82],[184,82]],4);
  if(natural){
    recess(182,-1,[[54,0],[60,4],[63,3],[72,6],[78,2],[82,0]]);
    recess(184,1,[[53,0],[57,2],[64,1],[69,4],[72,3],[75,0]]);
    recess(193,-1,[[51,0],[54,2],[59,4],[62,1],[68,2],[71,0]]);
    recess(195,1,[[54,0],[60,2],[65,6],[70,4],[72,5],[80,0]]);
  }

  guard('spider',230,35,3);

  // The western caldera is visible from Copper Run before finding the suit.
  // Follow the submerged seam past the second chimney to reach the crucible.
  cavern(201,21,48,15);
  box(155,12,92,10);
  box(169,17,4,12,M.Obsidian);box(167,27,8,2,M.Obsidian);
  box(183,10,6,10,M.Bedrock);
  box(198,16,5,21,M.Obsidian);
  box(207,11,7,9,M.Bedrock);
  box(218,15,4,15,M.Obsidian);
  box(232,10,5,11,M.Obsidian);
  if(natural){
    // Fractured volcanic chimneys. Preserve the submerged routes
    // underneath and the dry islands where the suit can cool.
    bed(26,[[166,26],[170,32],[172,30],[175,26]],M.Obsidian);
    bed(23,[[194,23],[198,30],[202,32],[205,23]],M.Obsidian);
    // Bevel the submerged tips without narrowing the dive channels.
    recess(198,1,[[16,2],[18,1],[20,0]]);
    recess(222,-1,[[15,2],[18,0]]);
    recess(173,-1,[[17,2],[19,0]]);
    bed(10,[[180,10],[183,16],[185,18],[189,13],[192,10]],M.Obsidian);
    bed(11,[[205,11],[208,15],[211,16],[214,15],[216,11]],M.Obsidian);
    bed(21,[[215,21],[218,24],[221,32],[225,21]],M.Obsidian);
    bed(11,[[231,11],[233,18],[234,23],[236,20],[239,11]],M.Obsidian);
  }
  box(239,16,11,8);
  box(152,6,3,17,M.Stone);box(247,9,4,13,M.Stone);
  fill(155,247,4,20,lava);
  guard('lavaFly',176,21.8,2.1);
  guard('lavaFly',192,21.8,1.8);
  // Leave the eastern dive line at x=230 clear of both the fly and the overhang.
  guard('lavaFly',227.1,21.8,1.2);
  ladder(239,21,38);
  box(238,20,5,1,M.Bedrock);
  box(160,19,6,1,M.Bedrock);box(160,20,6,5);

  // Former vault is now an empty guardroom. The spiral winds around
  // a masonry column, with alternating open landings on either side.
  box(313,109,38,8);box(313,108,38,1,M.Foundation);
  box(255,34,47,73,M.Foundation);
  box(261,38,28,76);
  for(const {y,dir} of stairs){
    for(let i=0;i<20;i++){
      const x=dir>0 ? 265+i : 284-i;
      box(x,y-1-Math.floor(i*7/20),1,1,M.Foundation);
    }
    const landing=dir>0 ? 285 : 261;
    box(landing,y-12,4,2,M.Foundation);
  }
  box(254,109,12,5);
  box(285,107,14,2,M.Foundation);box(285,109,14,6);
  box(285,79,16,5);box(285,78,16,1,M.Foundation);
  box(291,83,8,2,M.Foundation);
  box(297,99,10,5);box(297,98,10,1,M.Foundation);
  for(const x of [261,281,258])box(x,x===261 ? 89 : x===281 ? 57 : 68,5,4);
  guard('swordsman',289,79,2);
  // A sealed return shaft exits through a single inside bolt. Cover the
  // shaft all the way up so mining from the old crypt cannot skip the lake.
  box(301,8,15,99,M.Bedrock);
  box(297,98,13,1,M.Bedrock);
  box(298,99,12,3);
  // Once the boards are mined, keep the camp approach walkable.
  // A step off the upper ladder must not drop through the lower shaft.
  ladder(299,79,99,true);
  ladder(301,99,109,true);
  box(301,108,2,1,M.Wood);
  box(303,108,7,1,M.Foundation);
  // Molten Abyss. The last two submerged siphons are roofed with
  // basalt. Standing on a dry island cools the suit between dives.
  box(251,5,101,28,M.Bedrock);
  box(252,38,36,4);box(252,36,14,2,M.Foundation);
  box(247,37,8,1,M.Stone);
  box(266,25,24,14);box(263,24,13,2,M.Obsidian);
  box(263,25,8,11);ladder(267,26,38);
  box(263,38,3,1,M.Foundation);
  box(262,38,1,1,M.Foundation);
  box(261,24,15,2,M.Obsidian);
  box(266,36,1,2,M.Foundation);
  box(274,12,28,13);
  box(271,12,5,14);
  box(269,11,6,2,M.Obsidian);
  box(273,12,28,1,M.Obsidian);
  box(269,13,5,13);
  box(269,25,2,1,M.Obsidian);
  box(274,13,11,8);
  box(277,18,6,16,M.Bedrock);
  box(291,17,6,17,M.Bedrock);
  box(284,12,5,8,M.Bedrock);
  box(284,21,5,5);
  box(300,12,2,8,M.Bedrock);
  box(300,21,8,5);box(302,13,10,10);
  ladder(302,13,21);
  fill(274,300,13,20,lava);
  box(270,13,4,7,M.Bedrock);
  box(274,12,26,1,M.Bedrock);
  ladder(271,20,26);
  // Fully enclosed vault, with a drill seam on the approach and the
  // original six physical sockets. No ID or progression flag at the lake.
  box(310,10,41,14,M.Bedrock);
  ladder(308,13,99);
  box(310,13,11,4);box(314,13,2,4,M.Tungsten);
  box(321,13,28,8);
  // Bottomless Shaft. A split high entrance leads to a long staggered
  // drop. Small catches and grapple spars provide a way back.
  cavern(377,67,22,55);cavern(365,35,12,27);
  if(natural){
    box(361,7,23,13);
    bed(5,[[360,18],[362,10],[366,8],[371,11],[373,11],[378,7],[381,9],[384,17],[386,20]]);
    fill(361,384,7,17);
  }else{
    box(361,10,23,10);box(360,8,26,2,M.Stone);
    fill(361,384,10,17);
  }
  for(const [x,y,w] of [[357,95,11],[375,86,8],[385,71,10],[368,59,9],[355,45,10],
    [375,35,9],[361,25,9],[385,41,12],[383,100,8],[370,110,5]]){
    box(x,y-2,w,2,M.Wood);
    box(x,y,w,5);
  }
  ladder(361,10,25);ladder(386,71,86);
  if(natural)fill(361,363,10,17);
  guard('eel',369,13,6);
  box(379,47,5,1,M.Wood);box(365,82,5,1,M.Wood);
  // A missed grapple ends in the plunge pool. The old haulway winds
  // back above the royal vault, even if the miner has no way to fly.
  box(354,20,7,2,M.Stone);box(354,22,7,5);
  ladder(354,22,36);
  tunnel([[328,43],[337,43],[344,36],[355,36]],5);
  ladder(328,43,58);
  tunnel([[328,58],[333,58],[346,71],[349,71]],6);
  ladder(346,71,89);
  tunnel([[325,97],[331,97],[339,89],[347,89]],5);
  ladder(325,97,109);
  box(325,108,2,1,M.Wood);
  tunnel([[343,109],[352,109],[362,102],[370,102]],6);
  // Carry the dry passage over the waterline before it joins the
  // aqueduct. Without a high bank the lake drains into the shaft.
  box(390,35,13,39,M.Stone);
  if(natural){
    recess(390,1,[[47,0],[50,3],[55,4],[60,1],[65,6],[68,5],[73,0]]);
    recess(397,-1,[[46,0],[51,2],[54,1],[57,0]]);
  }
  tunnel([[390,41],[395,41],[398,44]],6);
  ladder(397,44,57);
  tunnel([[397,57],[403,58],[414,56]],5);
  box(385,39,13,2,M.Stone);
  // Sunken Aqueduct: broken arches above a lower current, with a dry
  // bypass overhead and flooded inspection passages beneath the piers.
  cavern(449,65,48,36);cavern(460,47,35,30);
  box(404,51,89,13);
  if(natural){
    // Join the lower basin to the nave between the piers. Keep the
    // ladder feet on separate ridges above the winding submerged trench.
    box(416,31,65,11);
    bed(16,[[412,38],[416,31],[418,31],[423,26],[429,24],[435,28],
      [440,26],[446,31],[448,31],[455,25],[458,26],[465,21],[470,23],
      [476,29],[479,31],[481,31],[485,28]]);
  }else{
    box(416,31,65,11);box(416,29,65,2,M.Stone);
  }
  for(const x of [421,438,455,472]){
    box(x,36,4,30,M.Foundation);
    for(let i=1;i<=5;i++)box(x-i,58+i,4+i*2,1,M.Foundation);
    box(x-4,64,12,2,M.Foundation);
  }
  box(407,53,6,3,M.Stone);
  box(436,64,10,2,M.Foundation);
  box(448,61,3,5);
  box(475,64,17,2,M.Foundation);box(473,66,21,6);
  box(474,69,3,28,M.Foundation);
  box(472,72,7,2,M.Foundation);box(471,92,9,3,M.Foundation);
  box(426,75,7,1,M.Wood);box(446,81,12,1,M.Wood);
  ladder(416,31,66);ladder(446,31,66);ladder(479,31,66);
  ladder(488,66,depth+floors[2][488]);
  for(const {x,top,bottom} of falls){
    box(x,bottom,2,top-bottom+1);
    box(x-1,top+1,4,6,M.Foundation);
  }
  fill(400,500,17,55);
  guard('eel',431,49,5);
  guard('eel',465,45,5);
  guard('piranha',452,43,3);guard('snake',442,66,2);
  // Crystal Spires. The refuelling route switches direction twice and
  // the eastern wall hides a landing accessible from the tallest needle.
  cavern(553,61,55,48);cavern(606,56,30,45);
  tunnel([[486,66],[496,66],[507,57],[514,51]],6);
  if(natural){
    // A serrated basin under the needles, with a low route between
    // the cliff and the first landing. Keep each refuelling crest clear.
    ridge([[502,27],[509,21],[515,16],[526,18],[531,15],[539,12],[547,18],[555,12],
      [563,10],[567,16],[570,14],[576,19],[584,13],[590,17],[598,10],[608,16],
      [614,12],[622,18],[630,26]],(x,y)=>{
      box(x,y,1,27-y);
      box(x,4,1,y-4,M.Stone);
    });
  }else box(503,16,128,7);
  for(const [x,top,w] of spires){
    const base=Math.max(6,top-17);
    for(let i=0;i<w;i++){
      const cut=natural ? Math.floor(Math.abs(i-w*(.5+.22*Math.sin(x)))*1.75) : Math.floor(Math.abs(i-w/2)*.75);
      box(x+i,base+cut,1,top-base-cut,M.Stone);
      box(x+i,top-3,1,3,i%4===0 ? M.Snow : M.Ice);
    }
    box(x,top,w,6);
    if(natural && top>30){
      // Unequal shoulders follow each crystal's tilt.
      const side=x%2 ? 1 : -1;
      const edge=side>0 ? x+w : x;
      ridge([[top-10,0],[top-6,2+x%3],[top-4,2],[top,0]],(y,n)=>
        box(side>0 ? edge : edge-n,y,n,1,y>=top-5 ? M.Ice : M.Stone));
    }
  }
  box(504,24,36,2,M.Stone);box(507,26,34,7);
  ladder(514,12,26);ladder(521,26,51);
  box(505,49,16,2,M.Ice);
  box(601,104,11,6);box(601,102,12,2,M.Ice);
  ladder(601,94,104);ladder(610,104,depth+floors[2][610]+5);
  box(599,107,7,2,M.Ice);box(599,104,2,3,M.Ice);
  box(599,109,8,3);
  guard('spider',577,78,2);
  // The vaults can intersect the undersides of two seeded lava pans.
  // Preserve their basins, including the banks, above the new ceilings.
  for(const [x,w] of [[425,9],[554,10]]){
    const bank=depth+Math.min(...floors[2].slice(x-1,x+w+1));
    box(x-1,bank-5,w+2,1,M.Obsidian);
    box(x-1,bank-4,1,4,M.Stone);
    box(x+w,bank-4,1,4,M.Stone);
    box(x,bank-4,w,4);
    fill(x,x+w,bank-4,bank,lava);
  }
  // Every door occupies the whole cross-section. Permanent rock at
  // the hinges keeps the frame grounded even after excavating nearby.
  box(250,44,3,2,M.Stone);
  for(const {x,y} of deepBolts){
    const col=Math.floor(x);
    box(col-1,y-2,3,2,M.Bedrock);box(col-1,y+3,3,3,M.Bedrock);
    box(col-2,y,5,3);
  }
  for(const {x,y} of deepCamps){
    box(x-1,y-1,2,1,M.Bedrock);box(x-1,y,2,3);
  }
  if(natural){
    // Break the ice sheet into drifts. Leave the openings beside both
    // ladders and the diver's air pocket underneath intact.
    bed(136,[[521,136],[524,138],[527,136],[532,136],
      [538,139],[540,139],[544,136],[547,137],[551,136]],M.Snow);
    bed(127,[[515,127],[519,128],[522,127],[526,127],[527,128],[532,128],
      [536,127],[541,128],[545,127],[548,127]],M.Ice);
    // Aprons of broken rock below the natural ledges, outside of the
    // speed lanes and the flat floor needed for the spider's attacks.
    bed(26,[[524,26],[527,28],[530,26],[533,26],[535,27],[537,26]]);
    bed(51,[[506,51],[509,53],[513,51],[516,51],[518,52],[520,51]],M.Ice);
    bed(48,[[177,48],[179,49],[181,48]]);
    // The upper galleries move with the seed. Fit a drift only to a
    // continuous dry shelf, clear of the rungs and the miner's head.
    function drift(tier:number,points:[number,number][],material:number=M.Stone){
      const base=depth+floors[tier][points[0][0]];
      for(let x=points[0][0];x<points[points.length-1][0];x++){
        const k=x+base*width;
        if(solid[k-width]!==M.Stone || ladders.some(l=>l.x-1<=x && x<=l.x && l.bottom<=base && l.top>=base))return;
        for(let i=k;i<=k+4*width;i+=width)if(solid[i] || water[i] || lava[i])return;
      }
      ridge(points,(x,h)=>box(x,base,1,h,material));
    }
    drift(2,[[27,0],[32,2],[36,1],[39,0]],M.Gravel);
    drift(2,[[469,0],[473,1],[475,2],[478,0]],M.Gravel);
    drift(1,[[225,0],[227,2],[229,1],[231,0]],M.Gravel);
    drift(1,[[237,0],[240,1],[245,0],[247,1],[250,0]]);
    drift(0,[[129,0],[133,2],[137,1],[140,0],[143,1],[147,0]]);
    drift(0,[[516,0],[519,2],[522,1],[525,2],[528,0]],M.Snow);
    weatherFaces(solid,water,lava,width,seed);
  }
  box(0,0,width,3,M.Bedrock);box(0,0,2,depth+2,M.Bedrock);box(width-2,0,2,depth+2,M.Bedrock);
}

// Scallop long, exposed faces in the actual collision grid. Never cut
// through a thin wall, into a reservoir or around an ore plug.
function weatherFaces(solid:Uint8Array,water:Float32Array,lava:Float32Array,w:number,seed:number){
  for(const outward of [-w,1,-1]){
    // Measure against the uncut face so a deep notch doesn't interrupt
    // the taper on the next row or create another eligible face.
    const before=solid.slice(0,180*w);
    const rock=(i:number)=>before[i]===M.Stone || before[i]===M.Gravel || before[i]===M.Clay;
    const along=outward===-w ? 1 : w;
    const face=(i:number)=>rock(i) && !before[i+outward] && !water[i+outward] && !lava[i+outward];
    for(let i=8*w;i<173*w;i++){
      if(!face(i) || face(i-along))continue;
      const x=i%w,y=Math.floor(i/w);
      if(x<8 || x>w-8 || x>=250 && x<325)continue;
      let n=1;
      while(i+n*along<174*w && face(i+n*along))n++;
      if(n<9)continue;
      const phase=(x*3+y*7+seed)%29;
      for(let j=2;j<n-2;j++){
        const height=Math.min(j-1,n-j-2,Math.round(1.7+1.25*Math.sin(j*.55+phase)+.85*Math.cos(j*.31)));
        for(let d=0;d<height;d++){
          const k=i+j*along-d*outward;
          if(!rock(k-outward) || !rock(k-2*outward) ||
             !rock(k-outward-along) || !rock(k-outward+along))break;
          solid[k]=M.Air;
        }
      }
    }
  }
}
