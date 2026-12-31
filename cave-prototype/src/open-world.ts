import {carveCaches} from './equipment-caches.ts';
import {buildDrain} from './great-drain.ts';
import {growHighBoughs} from './high-boughs.ts';
import {divideRegions,linkEquipmentRoutes} from './expedition-regions.ts';
import {bootVault,coastalPass} from './coastal-pass.ts';
import {foundry,carveBorerGallery} from './iron-centipede.ts';
import {firstDescent} from './first-descent.ts';
import { type Patrol, type PatrolKind, patrol, bossPatrol } from './enemy-catalog.ts';
import {galleryRoosts,populateCaverns} from './cavern-life.ts';
import {carveAbyss,throneX} from './abyss.ts';
import {carveTomb} from './tomb.ts';
import {Material as M,ridge} from './generator.ts';
import {recessPools,reinforceFloor} from './cave.ts';
import type {AuthoredLevel} from './game.ts';
import type {Ladder} from './woodlands.ts';
import {carveUnderworld,carveSilkHollow,carveEchoLoft,galleryName,silkCamp} from './underworld.ts';
import {carveDepths} from './forgotten-depths.ts';
import {carveSecrets} from './secret-rooms.ts';
import {connectDepths} from './deep-passages.ts';
import {carveGearRoutes,carveCampDescent} from './gear-routes.ts';
import {carveSettlements,settlementAt} from './lost-settlements.ts';
import {classicPortals} from './relic-portals.ts';
import {carveShovelMine,carveToolRoom,shapeStarterMine,mineFire,toolCache,toolGate,mineSpider,mineRoosts} from './shovel-mine.ts';
import {carveRoyalPassage,insideVault,vault} from './royal-vault.ts';
import {carveHighPass,liftHead,summit,summitFire,oldSummit} from './high-pass.ts';
import {growMangrove,mangrove,riverCoil,carveShrine} from './river-coil.ts';
import {burialChamber,connectSunTomb,carveSunTomb,tombFire,oldSunKing} from './sun-tomb.ts';
import {growCanopy,lookout,canopyLines,forestSpin,lair} from './forest-canopy.ts';
import {depth,upperHeight,oldUpperHeight,deepName} from './world-depth.ts';
import {expandWorld,drownedCity} from './deep-world.ts';
import {deepMaterials} from './deep-materials.ts';
import {upperCamps,coveFire} from './exploration.ts';

export const regions=[
  {name:'Beach',sky:'island',start:0},
  {name:'Forest',sky:'forest',start:104},
  {name:'Desert',sky:'desert',start:239},
  {name:'Jungle',sky:'swamp',start:375},
  {name:'Mountains',sky:'snow',start:502},
] as const;
export const keep={left:253,right:387,bottom:8,top:73};
export const citadel={left:277,right:325,base:96};
// First tread, direction of ascent, number of treads.
export const towerFlights=[
  {x:288,y:99,dir:1,count:6},
  {x:290,y:107,dir:-1,count:4},
  {x:284,y:113,dir:1,count:4}
] as const;
export const drawbridge={x:citadel.left,y:citadel.base-.25,length:11};
export const worldWidth=640,worldHeight=upperHeight+depth;
export function surfaceRegion(x:number) {
  for(let i=regions.length-1;i>0;i--) if(x>=regions[i].start) return regions[i];
  return regions[0];
}
export function alpineAt(x:number,y:number) {
  return y>88+depth && surfaceRegion(x).sky==='snow';
}
export function locationAt(surface:Uint8Array,x:number,y:number) {
  if(x>=210 && x<=242 && y>=foundry.y-1 && y<foundry.y+7)return 'The Iron Gallery';
  if(x>=253 && x<349 && y>=3 && y<10)return x<283?'The Hollow Heart':'Ashen Crossing';
  if(insideVault({x,y}))return 'Royal vault';
  if(x>=389 && x<393 && y>=burialChamber.y && y<179)return 'Tomb lift';
  if(x>=361 && x<384 && y>=burialChamber.y && y<66)return 'Tomb of the Sun';
  if(y<depth+3)return settlementAt(x,y)?.name ?? deepName(x,y);
  const ground=surface[Math.max(0,Math.min(surface.length-1,Math.floor(x)))]-depth;
  y-=depth;
  if(x>=285 && x<310 && y>=39 && y<49)return 'Locksmith’s gallery';
  if(x>=290 && x<304 && y>=49 && y<66)return 'Bell shaft';
  if(x>=citadel.left && x<citadel.right && y>=keep.top && y<citadel.base) return 'Castle stairs';
  if(x>=citadel.left && x<citadel.right && y>=citadel.base && y<124) {
    if(y<104) return 'Castle gate';
    if(x<287 || x>=315) return y>=119 ? 'Battlements' : 'Royal chambers';
    return y<114 ? 'Throne room' : 'Battlements';
  }
  if(x>=143 && x<=215 && y>=131)return y>144 ? 'Sunlit crown' : 'Windfall branches';
  if(x>=146 && x<=237 && y>=109)return x<178 ? 'Crown walk' : x<210 ? 'High boughs' : 'Bristleback’s lair';
  if(x>=319 && x<384 && y>=73 && y<89){
    if(x<333)return 'Sand vault';
    return y<77 ? 'Buried passage' : 'Sun causeway';
  }
  if(x>=391 && x<417 && y>=89)return 'Mangrove crossing';
  if(x>=427 && x<443 && y>=84 && y<92)return 'Orchid crypt';
  if(x>=433 && x<457 && y>=91)return 'Serpent shrine';
  if(x>=457 && x<485 && y>=81 && y<95)return 'Root spring';
  if(x>=468 && x<485 && y>=104)return 'Glider roost';
  if(x>=538 && x<565 && y>=112)return y>=125 ? 'Eagle lookout' : 'Silver pass';
  if(x>=565 && x<594 && y>=111)return 'Mirror lake';
  if(x>=593 && x<618 && y>=summit.y+1)return 'Sky ledges';
  if(x>=593 && y>=134 && y<summit.landing.y)return y<174 ? 'Hookstone Ridge' : 'The Cloud Stair';
  if(x>=594 && x<613 && y>=119)return 'High camp';
  if(x>=613 && y>=122)return 'Bellwing summit';
  if(x<30 && y>=94)return y>=100 ? 'Crow’s nest' : 'The Silent Bell';
  if(x>=12 && x<47 && y>80 && y<93)return 'Sunken vault';
  if(x>=30 && x<68 && y>=91)return 'Smuggler’s cove';
  if(y>=ground-3) return surfaceRegion(x).name;
  if(x>=keep.left && x<keep.right && y>=keep.bottom && y<keep.top) return 'Castle dungeons';
  if(x>=106 && x<260 && y>78 && y<94) {
    if(y<85)return 'Haul road';
    if(x<150)return 'Tool room';
    if(x>=235)return 'Old quarry';
    if(x>=198 && x<219)return 'Mine spring';
    return 'Forest mine';
  }
  if(y>=50 && y<60 && x>=138 && x<187)return x<158 ? 'Silk Hollow' : 'Amber Roots';
  return galleryName(x,y);
}

// Older layouts are reconstructed only to recover player edits on load.
export type WorldVersion=1|2|3|4|5|6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44;
export const worldVersion=44;

export function openWorld(seed:number,version:WorldVersion=worldVersion) {
  const legacy=version===1,shortcuts=version>=3,mine=version>=4,canopy=version>=6,coast=version>=7,tomb=version>=8,river=version>=9,highPass=version>=10;
  const width=worldWidth,height=version>=43 ? upperHeight : oldUpperHeight,size=width*height;
  const solid=new Uint8Array(size),water=new Float32Array(size),swamp=new Float32Array(size),lava=new Float32Array(size);
  const surface=new Uint8Array(width);
  const ladders:Ladder[]=[];
  const patrols:Patrol[]=[];
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function box(x:number,y:number,w:number,h:number,m:number) {
    for(let row=y;row<y+h;row++) solid.fill(m,x+row*width,x+w+row*width);
  }
  function pool(x:number,right:number,top:number,liquid:'water'|'lava'|'mud'='water') {
    for(let i=x;i<right;i++) for(let y=top-1;y>0 && !solid[i+y*width];y--) {
      if(liquid==='mud') swamp[i+y*width]=1;
      (liquid==='lava' ? lava : water)[i+y*width]=1;
    }
  }
  // The surface profile also defines the original soil line after excavation.
  ridge([[0,86],[15,85],[26,89],[32,95],[42,95],[53,89],[65,94],[76,98],[86,98],[101,94],
    [111,97],[126,102],[133,98],[155,98],[170,106],[181,106],[194,94],[205,91],[219,98],[237,98],
    [251,103],[271,96],[292,96],[312,105],[331,93],[342,93],[352,100],[365,96],[383,99],
    [391,99],[400,90],[411,90],[419,97],[435,97],[449,88],[463,88],[470,96],[482,96],[493,92],
    [510,103],[522,113],[538,113],[552,127],[559,127],[575,112],[582,112],[600,130],[607,130],
    [619,118],[630,124],[640,124]],(x,y)=>{
      surface[x]=y;
      const sky=surfaceRegion(x).sky;
      for(let j=0;j<y;j++) {
        const d=y-j;
        const vein=Math.sin(x*.117+j*.21)+Math.cos(j*.72-x*.08)+random()*.42;
        let m:number=vein>1.92 ? M.Clay : vein< -1.65 ? M.Gravel : M.Stone;
        if(d<=6+Math.round(vein)) m=M.Dirt;
        if(sky==='snow') m=d<=3 ? (x>=556 && x<579 || x>=604 && x<618 ? M.Ice : M.Snow) : M.Stone;
        else if(sky==='desert' || sky==='island') {
          if(d<=4+Math.round(vein)) m=M.Sand;
        } else if(d===1) m=M.Grass;
        solid[x+j*width]=m;
      }
    });
  // Two branching galleries above a deep fault. Broader chambers alternate
  // with low passages and sloping approaches to the three castle entrances.
  const tiers=[66,39,13];
  const floors=tiers.map((base,tier)=>{
    const line=new Uint8Array(width);
    const points:[number,number][]=[[0,base]];
    for(let x=14;x<width-10;x+=12+Math.floor(random()*15))
      points.push([x,base+Math.round((random()-.5)*12)]);
    points.push([width,base]);
    ridge(points,(x,y)=>{
      if(x>=235 && x<=405) y=base;
      const roof=6+Math.round(2*Math.sin(.21*x+tier)+3*Math.sin(.057*x+tier)**2+random());
      line[x]=y;
      box(x,y,1,roof,M.Air);
    });
    return line;
  });
  // Sunken fortress: a long gatehouse, split cells, broken floors and crypt.
  box(keep.left,keep.bottom,keep.right-keep.left,keep.top-keep.bottom,M.Foundation);
  for(const [floor,ceiling] of [[66,72],[39,55],[13,26]]) {
    box(keep.left,floor,keep.right-keep.left,ceiling-floor,M.Air);
    for(let x=261;x<383;x+=17) {
      box(x,ceiling-2,5,2,M.Foundation);
      box(x+1,ceiling-3,3,1,M.Foundation);
      if(floor===39) box(x,46,9,1,M.Wood);
    }
  }
  for(const x of [271,305,354]) {
    box(x,20,11,15,M.Air);
    box(x+2,35,7,1,M.Air);
    box(x+3,36,5,1,M.Air);
  }
  // A stepped dais in the keep, a flooded cell and a collapsed crypt.
  box(298,69,22,3,M.Air);
  for(let i=0;i<4;i++) {
    box(299+2*i,66+i,20-4*i,1,M.Foundation);
    box(300+i,72,18-2*i,3-i,M.Air);
    box(284+i*2,39+i,16-4*i,1,M.Foundation);
    box(368+i,13+i,12-2*i,1,M.Stone);
  }
  box(337,33,7,6,M.Air);
  pool(337,344,39);
  box(319,10,14,3,M.Air);
  box(322,12,6,1,M.Wood);
  // Each shaft is two cells wide so it can be entered from either side.
  function shaft(x:number,bottom:number,top:number) {
    ladders.push({x:x+1,bottom,top});
  }
  for(const x of [80,150,426,530,600]) {
    const floor=floors[0][x];
    box(x-2,floor-1,6,1,M.Stone);
    box(x-2,floor,6,5,M.Air);
    // A landing under the marsh trail catches a missed jump across the shaft.
    shaft(x,floor,river && x===426 ? 92 : highPass ? liftHead(x,surface[x]) : surface[x]);
  }
  for(const [i,xs] of [[0,[40,125,208,262,330,373,456,565]],[1,[21,96,179,274,310,360,411,497,607]]] as const) {
    for(const x of xs) {
      const bottom=floors[i+1][x],top=version>=5 && x===179 ? 39 : floors[i][x];
      box(x-2,bottom-1,6,1,x>253 && x<387 ? M.Foundation : M.Stone);
      box(x-2,bottom,6,4,M.Air);
      shaft(x,bottom,top);
    }
  }
  // Exposed coves, a treetop crossing, a desert oasis and two marsh channels.
  if(coast){
    // Cut the bay after seeding the galleries. Both channels are swimmable.
    ridge([[25,88],[30,89],[32,91],[34,92],[42,95],[45,93],[49,89],[55,87],[60,91],[65,94]],(x,y)=>{
      if(x>=34 && x<42)return;
      surface[x]=y;
      box(x,y,1,98-y,M.Air);
      box(x,y-2,1,2,M.Sand);
    });
    // Flood beneath the pier before laying the wood over the water.
    pool(1,72,93);
    box(52,92,3,2,M.Wood);
    box(62,95,9,1,M.Wood);
    for(const x of [63,67])box(x,surface[x],1,95-surface[x],M.Wood);
    shaft(29,89,95);
    // The yard above the captain's prize catches a vertical hook.
    // Jump off to the lower spar on the right, then ride ashore.
    box(15,104,4,1,M.Wood);
    box(19,100,6,1,M.Wood);
  }else{
    pool(1,72,93);
    box(16,93,13,1,M.Wood);
    box(46,94,5,1,M.Wood);
    box(55,94,4,1,M.Wood);
  }
  if(!canopy){
    box(169,115,11,1,M.Wood);
    shaft(171,surface[171],116);
    box(220,102,9,1,M.Wood);
  }
  pool(389,420,95,'mud');
  if(!river){
    pool(435,470,94,'mud');
    for(const x of [398,405,443,451,460])box(x,96,3,1,M.Wood);
  }
  if(!highPass)pool(564,596,116);
  // A dry approach, a spring-fed moat and a causeway over the eastern oasis.
  // Grade the dunes after the seeded galleries so their layout stays stable.
  const {left,right,base}=citadel;
  ridge([[255,surface[255]],[262,base],[277,base],
    [325,base],[328,93],[333,surface[333]]],(x,y)=>{
    surface[x]=y;
    box(x,86,1,y-86,x>=left && x<right ? M.Stone : M.Sand);
    box(x,y,1,110-y,M.Air);
  });
  box(265,89,1,7,M.Foundation);
  box(266,89,11,7,M.Air);
  surface.fill(89,266,277);
  pool(266,277,93);
  // Gate, great hall and two fortified towers. All floors and
  // merlons are real blocks that can be tunneled through.
  box(left,89,right-left,7,M.Foundation);
  box(325,95,9,1,M.Wood);
  if(version>=17){
    // Leave the central floor open underneath the two grand stairs. Jump
    // from the raised gate landing to go upstairs, or walk under the arch.
    box(294,102,14,2,M.Foundation);
    box(288,114,26,2,M.Foundation);
    for(const east of [false,true]){
      const wall=(x:number,y:number,w:number,h:number)=>
        box(east ? 602-x-w : x,y,w,h,M.Foundation);
      wall(277,100,3,18);
      wall(277,100,6,2);
      wall(277,102,4,7);
      wall(277,108,10,2);
      wall(276,117,7,2);
      wall(283,117,1,1);
      wall(277,119,2,1);
      wall(281,119,2,1);
      wall(282,96,5,1);
      wall(283,97,3,1);
      // The vault, bedroom and parapet flights alternate direction.
      for(const {x,y,dir,count} of towerFlights){
        for(let i=0;i<count;i++){
          // A shallow lip preserves headroom below the first tread.
          const h=i===0 ? 1 : 2;
          wall(x+dir*i,y+i-h,1,h);
        }
      }
    }
    for(const x of [288,296,305,312])box(x,116,2,1,M.Foundation);
    box(298,104,7,1,M.Foundation);
    box(300,105,3,1,M.Foundation);
  }else{
    box(left,103,right-left,1,M.Foundation);
    box(287,114,28,2,M.Foundation);
    for(const [x,roof] of [[left,119],[315,122]]) {
      for(const side of [x,x+8]) {
        box(side,101,2,2,M.Foundation);
        box(side,109,2,roof-109,M.Foundation);
      }
      box(x,111,10,1,M.Foundation);
      box(x-1,roof-2,12,2,M.Foundation);
      for(const offset of [0,4,8]) box(x+offset,roof,2,1,M.Foundation);
      // Windows in the outer wall lead from the exterior ladders to the galleries.
      box(x===left ? x : x+8,112,2,4,M.Air);
      box(x===left ? x+8 : x,116,2,2,M.Air);
    }
    for(const x of [288,296,305,312]) box(x,116,2,1,M.Foundation);
    box(298,104,7,1,M.Foundation);
    box(300,105,3,1,M.Foundation);
    for(const x of [288,311]) box(x,112,3,2,M.Foundation);
    shaft(275,96,119);
    shaft(325,96,122);
    shaft(283,96,104);
    shaft(317,96,104);
    shaft(280,104,112);
    shaft(320,104,112);
    shaft(293,104,116);
  }
  // Descend west from the east wing to the old gatehouse. The service
  // ladder lets a player approaching the stairwell from the west step down.
  for(let i=0;i<30;i++) {
    const x=283+i,y=66+i;
    box(x,y-1,1,1,M.Foundation);
    box(x,y,1,version>=17 ? Math.min(6,98-y) : 6,M.Air);
    if(y>=73 && y<90) box(x,y+6,1,1,M.Foundation);
  }
  shaft(308,92,96);
  // The old escape chimney stops below a cracked floor. A miner can
  // break into it from the drawbridge or discover it from below.
  shaft(280,66,91);
  box(279,90,5,4,M.Air);
  box(280,94,2,2,M.Stone);
  box(277,91,2,2,M.Gravel);
  // A low culvert gives swimmers a way out beneath the lowered drawbridge.
  box(277,93,3,2,M.Air);
  box(279,93,1,1,M.Gravel);
  pool(325,352,95);
  // Natural side chambers, mineral pockets and pools below the through route.
  for(const [tier,x,w,liquid] of [[0,60,11,'water'],[0,467,13,'water'],[1,149,10,'lava'],
    [1,531,14,'water'],[2,63,12,'lava'],[2,229,7,'lava'],[2,425,9,'lava'],[2,554,10,'lava']] as const) {
    // The nest has a fixed floor at 39 even when the seeded tunnel rides high.
    const bank=Math.min(...floors[tier].slice(x-1,x+w+1));
    const y=version>=5 && x===149 ? Math.min(bank,36) : bank;
    box(x,y-4,w,9,M.Air);
    box(x-1,y-5,w+2,1,M.Obsidian);
    pool(x,x+w,y,liquid);
    if(liquid==='lava') box(x+3,y+1,w-6,1,M.Stone);
  }
  for(const x of [38,119,164,215,390,492,587]) {
    const y=floors[1][x];
    for(let u=-9;u<=9;u++) box(x+u,y+3,1,Math.round(13*Math.sqrt(1-u*u/100)),M.Air);
    box(x-3,y+8,6,1,M.Gravel);
  }
  // Carve last so neither an uphill lip nor a side ledge can block a rung.
  for(const {x,bottom,top} of ladders) box(x-1,bottom,2,top-bottom+2,M.Air);
  // A shallow prospecting shelf catches the first drop. Both stone plugs
  // can be mined from the ladder once the player has the pickaxe.
  box(149,93,12,1,M.Stone);
  box(150,92,2,1,M.Air);
  box(152,94,8,3,M.Air);
  box(152,94,2,3,M.Dirt);
  box(159,94,1,3,M.Wood);
  box(154,96,5,1,M.Wood);
  if(canopy)growCanopy(surface,box,shaft,version>=32 ? 'horn' : version>=31 ? 'cliff' : version===30 ? 'log' : 'old');
  else {
    box(187,116,19,2,M.Wood);
    shaft(185,102,118);
    box(185,102,2,18,M.Air);
    box(185,101,2,1,M.Stone);
    box(211,119,6,1,M.Wood);
  }
  // Ship, keel and a flooded ruin beneath it.
  box(6,93,23,2,M.Wood);
  box(8,91,19,2,M.Wood);
  box(11,90,13,1,M.Wood);
  box(30,81,15,7,M.Air);
  box(32,87,11,1,M.Foundation);
  box(30,81,15,6,M.Air);
  box(29,80,17,1,M.Foundation);
  box(34,87,3,9,M.Air);
  pool(30,45,87);
  shaft(34,81,95);
  for(let y=87;y<(coast?93:94);y++)for(let x=34;x<37;x++)water[x+y*width]=1;
  // A stable floor in the silk chamber provides safe places for stolen tools.
  box(147,42,31,11,M.Stone);
  box(148,39,30,10,M.Air);
  box(148,38,30,1,M.Stone);
  for(const [x,dir] of [[148,-1],[177,1]]) {
    for(let i=1;i<=9;i++) {
      const col=x+i*dir;
      if(col===179 || col===180)continue;
      const y=Math.round(39+(floors[1][col]-39)*i/9);
      box(col,y-1,1,1,M.Stone);
      box(col,y,1,7,M.Air);
    }
  }
  if(tomb){
    carveSunTomb(surface,box,shaft);
    // Remove the original oasis water inside the newly lined well.
    for(let y=92;y<95;y++)water.fill(0,331+y*width,333+y*width);
  }
  else {
    box(333,76,33,12,M.Stone);
    box(342,77,22,9,M.Air);
    box(333,77,9,1,M.Air);
    box(333,78,9,5,M.Bedrock);
    box(331,77,2,17,M.Air);
    shaft(331,77,96);
    box(331,94,2,2,M.Air);
    box(330,93,1,3,M.Foundation);box(333,93,1,3,M.Foundation);
    box(351,86,3,9,M.Sand);
    for(let x=344;x<=362;x+=6)box(x,84,2,2,M.Foundation);
  }
  // Broken stepping stones between the two marsh channels.
  if(!river)for(const x of [439,446,453,460])box(x,94,4,1,M.Foundation);
  if(!highPass){
    box(618,117,16,12,M.Air);
    box(618,115,16,2,M.Snow);
    box(625,117,9,4,M.Ice);
    box(625,121,9,1,M.Snow);
    box(619,114,15,1,M.Stone);
    box(593,139,8,1,M.Ice);
  }
  // A drill opens the approach to a physical locked door. A gallery
  // over the vault keeps the two halves of the deep fault connected.
  box(314,10,37,13,M.Bedrock);
  box(314,13,7,4,M.Air);
  box(314,13,2,4,M.Tungsten);
  box(321,13,28,8,M.Air);
  box(311,23,44,4,M.Air);
  box(310,23,2,4,M.Air);
  box(352,13,2,14,M.Air);shaft(352,13,23);
  // Hidden pockets off the main galleries.
  for(const [x,y] of [[112,39],[462,39]]) {
    const floor=floors[y===39 ? 1 : 2][x];
    box(x-1,Math.min(floor,y),3,Math.abs(floor-y)+4,M.Air);
    box(x-1,y-1,3,1,M.Stone);
  }
  // A canopy climb above the marsh. Bare wood takes the hook.
  if(!river)for(const [x,y] of [[463,99],[469,103],[465,110],[470,116],[472,122]])box(x,y,8,1,M.Wood);
  for(const camp of upperCamps) {
    if(camp===summitFire && !highPass)continue;
    if(camp===silkCamp || camp===mineFire && !mine || camp===lookout && !canopy || camp===coveFire && !coast || camp===tombFire && !tomb)continue;
    const {x,y}=camp;
    box(x-1,y-1,2,1,M.Bedrock);
    box(x-1,y,2,3,M.Air);
  }
  box(286,38,19,1,M.Foundation);
  box(286,39,19,6,M.Air);
  // Low side adits off the beach and mountain ladders let a rolling
  // player cross above the flooded gallery and descend on its far side.
  for(const [x,y] of [[82,82],[532,90]]){
    box(x,y,18,4,M.Stone);
    box(x,y+1,18,1,M.Air);
    box(x,y+2,18,2,M.Bedrock);
    const base=floors[0][x+18];
    box(x+18,base,2,y+3-base,M.Air);
    shaft(x+18,base,!legacy && x===532 ? 95 : y+1);
  }
  // Old lifts sealed with ore beside the crystal and the heart cache.
  for(const x of [112,462]){
    const top=floors[0][x];
    box(x,39,2,top-39+2,M.Air);
    box(x,53,2,2,M.Tungsten);
    if(legacy){shaft(x,39,52);shaft(x,55,top);}
    else shaft(x,39,top);
  }
  // Protect the original lower rung where the web chamber meets a
  // seeded gallery at a different height.
  box(179,39,2,Math.max(3,floors[1][179]-39+2),M.Air);
  // Submerged rooms may have a solid ceiling below the waterline.
  function fillWater(left:number,right:number,bed:number,top:number,amount=1){
    for(let y=bed;y<top;y++)water.fill(amount,left+y*width,right+y*width);
  }
  if(!legacy)carveUnderworld({box,fillWater,shaft,floors});
  if(shortcuts){
    // Behind the first mine landing. A lip just before the bolt leads
    // directly back to the shovel shaft, under the original grass.
    box(136,92,12,5,M.Bedrock);
    box(137,93,11,3,M.Air);
    box(148,93,2,1,M.Stone);
    box(148,94,2,3,M.Air);
    if(version>=16){
      // Tie the stepped doorway into the chamber shell on both sides
      // of the bolt. The two ladder columns immediately east stay mineable.
      box(147,97,3,1,M.Bedrock);
      box(148,92,2,2,M.Bedrock);
    }

    // Smugglers' tunnel under the beach. The clay seam can be mined
    // from either side. Keep the low shore sand supported above it.
    box(68,87,12,1,M.Stone);
    box(69,88,11,4,M.Air);
    box(69,92,11,1,M.Stone);
    box(74,91,5,1,M.Stone);
    box(76,88,2,3,M.Clay);
    box(75,90,1,1,M.Clay);
    box(78,88,1,1,M.Clay);

    // A service hatch by the zip line terminus. Climb out past the old
    // wooden platform with the campfire in view to the west.
    box(227,90,10,6,M.Bedrock);
    box(227,91,9,3,M.Air);
    box(231,94,4,1,M.Air);
    box(224,90,3,1,M.Stone);
    box(225,91,2,6,M.Air);
    box(225,97,2,1,M.Wood);
    shaft(225,91,98);
  }
  if(!legacy){
    for(const {from} of classicPortals)
      if(from.id!=='sky' && from.id!=='stair' && (shortcuts || !from.shortcut))box(from.x-1,from.y-depth-1,2,1,M.Bedrock);
    // Original exposed pads, only for the v2 save comparison.
    if(!shortcuts)for(const x of [136,78,232])box(x-1,97,2,1,M.Bedrock);
  }
  if(version>=5)carveSilkHollow({box,fillWater,shaft,floors});
  if(version>=26){
    // The amber seam and the old west bolt still lead out on foot.
    // Beyond the clay, let the player see the spool and socket together.
    box(160,56,8,3,M.Air);
    box(161,59,2,1,M.Air);
    box(161,55,2,1,M.Bedrock);
    box(137,97,2,1,M.Bedrock);
  }
  if(highPass){
    carveHighPass(surface,box,shaft,fillWater,version>=11,version>=43);
    box(summitFire.x-1,summitFire.y-1,2,1,M.Bedrock);
  }
  if(version>=11){
    carveRoyalPassage(box);
    shaft(286,66,71);
    // A return climb from the crypt. Cut through the existing timber
    // landing, then cross to the second ladder above the broken bell.
    shaft(293,39,58);
    shaft(299,58,66);
  }
  if(river)growMangrove(surface,box,shaft,fillWater,version>=32);
  if(mine)carveShovelMine({box,fillWater,shaft},version>=18);
  if(version>=18)shapeStarterMine(surface,box,solid,width);
  if(version>=28)carveToolRoom(box);
  if(version>=29)carveEchoLoft(box,floors[1]);
  const rollPassages=version>=30 ? firstDescent(box,floors[0][150]) : undefined;
  if(rollPassages){
    ladders.find(l=>l.x===257)!.top=90;
    for(const l of ladders){
      if(l.x===81)l.bottom=80;
      if(l.x===81 || l.x===30)l.landing=true;
    }
    ladders.splice(ladders.findIndex(l=>l.x===35),1);
    coastalPass(surface,box,fillWater,version);
    if(version>=39){
      ladders.find(l=>l.x===30)!.bottom=version>=41 ? 87 : version>=40 ? 92 : 94;
      ladders.push({x:4,bottom:91,top:95,landing:true});
    }
    shaft(116,93,96);
    ladders.push({x:121,bottom:93,top:96,landing:true});
  }
  // Seal only the outer boundary, including the sky above the cliffs.
  box(0,0,width,2,M.Bedrock);
  box(0,0,2,height,M.Bedrock);
  box(width-2,0,2,height,M.Bedrock);
  box(0,height-1,width,1,M.Bedrock);
  for(let i=0;i<size;i++) if(solid[i]) water[i]=swamp[i]=lava[i]=0;
  function enemy(kind:PatrolKind,x:number,y=surface[x],range=4,eliteId?:string) {
    patrols.push({...patrol(kind,x,y,range),x:x+.5,eliteId});
  }
  if(coast){
    enemy('crab',65,96,2);
    enemy('pirate',89,surface[89],3);
  }else{
    enemy('crab',37);enemy('pirate',72);
  }
  enemy('wolf',version>=30 ? 125 : 115);
  if(canopy)enemy('bandit',161,117,3);
  else enemy('bandit',175);
  enemy('scorpion',254);enemy('mummy',351);enemy('cactus',366);
  enemy('swordsman',version>=17 ? 295 : 289,96,3);enemy('axeman',version>=17 ? 304 : 320,96,2);
  enemy('knight',296,104,1,'west-keep');enemy('knight',308,104,2,'east-keep');
  enemy('swordsman',302,116,3);
  enemy('snake',384);
  if(river)patrols.push(...mangrove.patrols);
  else {enemy('piranha',404,92);enemy('crocodile',454,93);}
  if(highPass){
    enemy('ram',545,surface[545],2);
    enemy('gnome',578);
    enemy('spider',594,surface[594],2);
  }else{
    enemy('ram',548);enemy('gnome',584);enemy('spider',610);
  }
  enemy('swordsman',294,66);enemy('axeman',346,39);enemy('vampire',366,version>=21 ? 39 : 13);
  for(const [i,x] of [[0,65],[0,185],[0,482],[1,84],[1,217],[1,441],[2,244],[2,482],[2,600]])
    enemy(i===1 ? 'troll' : 'spider',x,floors[i][x]);
  // expandWorld raises all upper patrols, including the summoned army.
  const sunKing=version>=21 ? {...burialChamber,y:burialChamber.y-depth} : oldSunKing;
  patrols.push(
    bossPatrol('bear',version>=30 ? lair : {x:198,y:118,left:188,right:204}),
    bossPatrol('captain',{x:16,y:95,left:8,right:27,haunted:version>=34}),
    bossPatrol('pharaoh',{...sunKing,left:370,right:380,guardian:'scarab'}),
    bossPatrol('serpent',{...riverCoil,left:439,right:455,guardian:'orchid'}),
    {kind:'knight',king:true,echoKing:true,shockBounds:vault,x:throneX,y:13,left:321,right:347},
    ...(['lance','bellHammer'] as const).map((sentry,i)=>({kind:'knight' as const,blackKnight:true,sentry,x:330+10*i,y:13,left:320.8,right:347})),
  );
  if(version>=18){
    patrols.push(mineSpider);
    // The gunner watches the landward approach. Falling off the logs
    // puts you in the shark's lane below the pier.
    patrols.push({kind:'shark',x:54,y:90.5,left:49,right:58});
    enemy('gunner',98,surface[98],1);
    enemy('bear',202,92,3);
    enemy('archer',310,116,1);
    enemy('monkey',470,102,2);
    patrols.push({kind:'troll',caveTroll:true,x:558.5,y:118,left:556,right:562},
      {kind:'bat',x:569,y:125,left:564,right:574,icicle:true});
  }
  const peak=version>=43 ? summit : oldSummit;
  const level:AuthoredLevel={rollPassages,
    mangrove:river ? mangrove : undefined,
    locksmith:{x:302,y:39+depth,left:286,right:309},keyDoor:{x:318.5,y:13},
    yeti:highPass ? {...peak,bellwing:true} : {x:630,y:122,landing:{x:614,y:113}},
    webSpider:{x:163,y:39,left:151,right:174,arenaLeft:148,dropSpots:[{x:151,y:39.8},{x:174,y:39.8}]},
    surface,layout:{width,height,solid,water,lava,swamp},ladders,patrols,crates:[],
    spawn:{x:141.5,y:99},startingGear:[],
    pickups:[{kind:'shovel',x:146,y:98.8},{kind:'pickaxe',...(mine?toolCache:{x:157.5,y:94.8})},{kind:'gravityBoots',...version>=39 ? bootVault.boots : {x:41,y:version>=30 ? 86.8 : 81.8}},
      {kind:'ballBoost',x:338.5,y:77.5}],
    driftwood:coast ? [48.6,59.8].map(x=>({x,y:93.16})) : undefined,
    ziplines:coast ? [...canopyLines(version>=30),{left:22,right:65,start:104,end:99}] : canopy ? canopyLines() : [{left:177,right:224,start:119,end:105}]
  };
  if(version>=12){
    if(version>=30){
      level.pickups!.push({kind:'spin',x:version>=37 ? forestSpin.x : 200,y:forestSpin.y},
        {kind:'bow',x:172.5,y:111.82},{kind:'bombs',x:68.5,y:96.82});
      enemy('crab',74,surface[74],2);
      enemy('pirate',107,surface[107],1);
      enemy('spider',164,110,1);
      enemy('spider',151,126,1);
      enemy('wolf',193,119,1);
      enemy('bandit',202,118,2);
      enemy('thornBeetle',163,127,2);
      if(version>=39)enemy('puffer',version>=41 ? 8 : 22,89,2);
      else enemy('puffer',30,85,2);
      enemy('sunfin',49,91.7,2.6);
    }
    expandWorld(level,seed,floors,version>=14);
    if(version>=13)deepMaterials(level.layout);
    if(version>=15)carveDepths(level);
    if(version>=20){
      for(let y=68;y<71;y++)level.layout.solid.fill(M.Bedrock,319+y*width,321+y*width);
      level.machines=[
        toolGate,
        {id:'timber',control:'button',stations:[{x:132.45,y:92}],target:{x:138.5,y:98},width:11,travel:-6},
        {id:'bars',control:'lever',stations:[{x:323,y:63}],target:{x:319,y:68},width:2,travel:3}
      ];
    }
    if(version>=21)connectSunTomb(level);
    if(version>=22)carveTomb(level);
    if(version>=23)carveAbyss(level);
    if(version>=24)connectDepths(level);
    if(version>=25)carveGearRoutes(level);
    if(version>=18)level.roosts=[...galleryRoosts(level,version>=23),...mineRoosts,...(level.roosts ?? [])];
    if(version>=23)populateCaverns(level,floors);
    if(version>=27)carveSettlements(level);
    if(version>=32)carveCampDescent(level);
    if(version>=33)carveSecrets(level);
    if(version>=34)carveBorerGallery(level);
    // Mark structural tiles after all carving. The other bosses stand on
    // bedrock, including the court floor opened by the scripted breach.
    const {layout}=level;
    reinforceFloor(layout,6,29,90+depth,95+depth); // hull and deck
    reinforceFloor(layout,15,25,100+depth,105+depth); // grapple route off the ship
    reinforceFloor(layout,284,286,39+depth,40+depth); // west step in the locksmith's hall
    reinforceFloor(layout,432,457,riverCoil.y+depth-2,riverCoil.y+depth+2);
    reinforceFloor(layout,613,638,peak.landing.y+depth-2,peak.y+depth+3);
    if(version>=21)reinforceFloor(layout,361,382,burialChamber.y-2,burialChamber.y);
    // Preserve the flooded city's surfacing ledge and the floating log crossing.
    if(version>=19)recessPools(level.layout,(left,right,top)=>
      (version>=40 && left===29 && top===91+depth) ||
      (top===drownedCity.top && left<drownedCity.right && right>drownedCity.left) ||
      !!level.driftwood?.some(log=>Math.floor(log.y)===top && log.x>=left && log.x<right));
    // Powder left in the mine, with small seams on the lips of the deeper drifts.
    // Replace ordinary rock only, after the room and boss protections are final.
    if(version>=35){
      for(const [x,y] of [[171,176],[201,175],[181,162],[245,161],[130,158],[129,157],
        [194,130],[89,110],[91,111],[47,108],[440,107],[407,163],[506,162],[566,111],
        [145,107],[165,47],[333,57],[510,25],[509,24]]){
        const i=x+y*width;
        if(layout.solid[i]===M.Stone && !layout.reinforced?.has(i))layout.solid[i]=M.Blaststone;
      }
    }
    if(version>=36)divideRegions(level);
    if(version>=37){growHighBoughs(level);linkEquipmentRoutes(level);}
    if(version>=38)buildDrain(level);
    if(version>=43){
      carveShrine(level);
      reinforceFloor(layout,451,457,196,224);
      reinforceFloor(layout,592,638,depth+136,depth+224);
      carveCaches(level,version>=44);
    }
    return {surface:level.surface!,level};
  }
  return {surface,level};
}
