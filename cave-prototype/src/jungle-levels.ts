import { Material as M, WIDTH } from './generator.ts';
import type { PatrolArea } from './patrol-monster.ts';
import type { Ladder } from './woodlands.ts';
import type { Pickup, Upgrade } from './upgrades.ts';

type Point={x:number;y:number};
type Patrol=PatrolArea & {kind:'monkey'|'piranha'|'shark'|'snake'|'crocodile'};
export type JunglePlan={
  id:number;slug:string;name:string;objective:string;
  ground:[end:number,top:number,material:number][];
  pools:[left:number,right:number,surface:number][];
  // Where the water table starts climbing under the ridge between pools.
  riseFrom?:number;
  // Rooms are cut before filling the pools. The original ground stays as the back wall.
  rooms?:[left:number,right:number,bottom:number,top:number][];
  vines:(Point & {length:number;ceiling?:boolean})[];
  walls:{x:number;bottom:number;top:number}[];
  thorns:Point[];
  patrols:readonly Patrol[];
  pickups:Pickup[];
  ladders?:Ladder[];
  arrows?:Point[];
  key?:Point;
  exit:number;
  hints:[fromX:number,hint:string][];
  afterKey?:string;
  props:{reeds:number[][];fern:number[][];obelisk:number[][]};
};

// Use the same banks for the reflected surface and the underground supply.
export function swampBanks({pools:[first,second],riseFrom}:JunglePlan) {
  return {from:riseFrom ?? first[1],to:second?.[0] ?? first[1]+1,
    lower:first[2],upper:(second ?? first)[2]};
}

export function swampWaterline(plan:JunglePlan) {
  const {from,to,lower,upper}=swampBanks(plan);
  return Uint8Array.from({length:WIDTH},(_,x)=>{
    const t=Math.max(0,Math.min(1,(x+.5-from)/(to-from)));
    return Math.round(lower+(upper-lower)*t*t*(3-2*t));
  });
}

const gear=(kind:Upgrade,x:number,y=26):Pickup=>({kind,x,y:y+.85});
const monkey=(x:number,y:number):Patrol=>({kind:'monkey',x,y,left:x-1.5,right:x+1.5});
const snake=(left:number,right:number,y:number):Patrol=>({kind:'snake',x:(left+right)/2,y,left,right});
const fish=(left:number,right:number,surface:number):Patrol=>({kind:'piranha',x:(left+right)/2,y:surface-1.2,left,right});
const croc=(left:number,right:number,surface:number):Patrol=>({kind:'crocodile',x:(left+right)/2,y:surface-.5,left,right});
const ladder=(edge:number,bottom:number,top:number):Ladder=>({x:edge-.69,bottom,top});
const vine=(x:number,y:number,bottom:number)=>({x,y,length:y-bottom});

export const swamp:JunglePlan={
  id:25,slug:'swamp',name:'Jungle Swamp',objective:'Jump and hold Up to grab a vine. Swing left or right, then jump off.',
  ground:[[12,27,M.Grass],[20,26,M.Grass],[21,25,M.Dirt],[22,24,M.Dirt],[30,21,M.Clay],
    [31,24,M.Dirt],[32,25,M.Dirt],[51,26,M.Grass],[56,27,M.Grass],[57,25,M.Dirt],
    [58,24,M.Dirt],[69,21,M.Clay],[70,24,M.Dirt],[71,25,M.Dirt],[77,26,M.Grass],[WIDTH,27,M.Grass]],
  pools:[[20,32,25],[56,71,25]],
  exit:85.5,pickups:[gear('spin',17.5),gear('pickaxe',18.9)],
  hints:[[31,'Dodge the coconuts. Use your pickaxe to clear red thorns and tangled vines.'],
    [49,'Swing across or jump on the crocodiles’ backs. Avoid their jaws!'],
    [70,'Cut through the last vines and jump the thorns.']],
  props:{
    reeds:[[11,27,1.45],[19.4,26],[32.5,26,1.3],[45,26],[55.5,27,1.5],[71.5,26]],
    fern:[[9,27],[13,26,1.2],[18.8,26,.75],[35,26],[48.6,26],[54,27],[75,26],[88,27,1.5]],
    obelisk:[[12.5,26,.75],[49,26,.52],[79.6,27,.68]]
  },
  vines:[{x:24.6,y:35,length:8.6},{x:60.5,y:36,length:9.5},{x:66.5,y:37.5,length:11.2}],
  walls:[{x:47,bottom:26,top:35},{x:74,bottom:26,top:40}],
  thorns:[{x:42,y:26},{x:43,y:26},{x:52,y:27},{x:78,y:27},{x:79,y:27}],
  patrols:[
    {kind:'shark',x:64,y:22,left:60,right:67},
    {kind:'monkey',x:34,y:30,left:32.5,right:35.5},
    {kind:'snake',x:38,y:26,left:36.4,right:41},
    {kind:'monkey',x:54,y:31,left:52.5,right:55.5},
    {kind:'crocodile',x:60,y:24.5,left:57.3,right:63},
    {kind:'piranha',x:62,y:23.8,left:58,right:64},
    {kind:'piranha',x:67,y:23.8,left:64,right:69},
    {kind:'crocodile',x:67,y:24.5,left:64,right:69},
    {kind:'snake',x:72,y:26,left:71.2,right:73.5}
  ]
};

export const jungleLevels:JunglePlan[]=[
  {
    id:33,slug:'heights',name:'Howler Heights',
    objective:'Chain the vines above the crocodiles. Find the brass key inside the first ridge.',
    ground:[[20,26,M.Grass],[21,25,M.Dirt],[22,24,M.Dirt],[32,21,M.Clay],[33,22,M.Clay],
      [34,23,M.Clay],[35,24,M.Clay],[37,25,M.Stone],[52,33,M.Grass],[53,29,M.Stone],
      [64,24,M.Clay],[65,25,M.Clay],[66,26,M.Clay],[67,27,M.Clay],[68,28,M.Clay],[70,29,M.Stone],[WIDTH,37,M.Grass]],
    rooms:[[37,42,29,32],[41,43,29,33]],
    pools:[[20,35,25],[53,68,29]],
    vines:[vine(24.6,35,26.4),vine(32.4,39,26),vine(56.7,42,30),vine(64.5,46,30)],
    walls:[{x:46,bottom:33,top:44}],
    thorns:[{x:72,y:37},{x:73,y:37},{x:81,y:37}],
    patrols:[fish(22,28,25),croc(23,28,25),croc(30,34,25),monkey(30,32),
      monkey(44,37),snake(47.5,51.3,33),fish(54,61,29),croc(55,61,29),fish(62,67,29),
      croc(63,66.8,29),monkey(62,37),snake(75,79,37),monkey(82,41)],
    ladders:[ladder(37,25,33),ladder(43,29,33),ladder(70,29,37)],
    key:{x:39.6,y:29.9},exit:88.5,
    pickups:[gear('grapple',13),gear('spin',15),gear('pickaxe',17.6)],
    hints:[[21,'Hold Up for the next vine. If you fall, hook the hanging logs or climb the ladder on the far bank.'],
      [36,'Look inside the ridge. Climb down through the gap if you missed the key.']],
    afterKey:'Cut the vines. Swing to the upper bank or reel up with the hook. Jump the thorns.',
    props:{reeds:[[19,26],[36,25],[52.6,29],[69,29]],fern:[[9,26],[38,33],[51,33],[71,37],[82,37],[91,37]],
      obelisk:[[12,26,.8],[42,33,.8],[84,37,.9]]}
  },
  {
    id:34,slug:'lock',name:'Blackwater Lock',
    objective:'Ride the crocodiles or take the gravity boots to run along the muddy riverbed.',
    ground:[[20,26,M.Grass],[21,25,M.Dirt],[22,24,M.Dirt],[23,23,M.Clay],[24,22,M.Clay],
      [28,21,M.Clay],[31,23,M.Foundation],[37,21,M.Clay],[38,22,M.Clay],[39,23,M.Clay],[40,24,M.Dirt],[41,25,M.Dirt],
      [51,26,M.Grass],[52,25,M.Dirt],[53,24,M.Dirt],[54,23,M.Dirt],[55,22,M.Clay],
      [56,21,M.Clay],[58,23,M.Foundation],[62,21,M.Clay],[71,31,M.Foundation],[76,21,M.Clay],[77,22,M.Clay],[78,23,M.Dirt],
      [79,24,M.Dirt],[80,25,M.Dirt],[WIDTH,26,M.Grass]],
    pools:[[20,41,25],[51,80,25]],
    rooms:[[62,71,21,24],[65,69,24,26],[69,71,25,26]],
    vines:[vine(29.5,35,26.1),vine(56.5,35,26.2)],
    walls:[{x:62,bottom:21,top:24}],
    thorns:[{x:44,y:26},{x:45,y:26},{x:82,y:26},{x:83,y:26}],
    patrols:[croc(22,27,25),fish(24,30,25),croc(28,33,25),fish(32,38,25),croc(34,39,25),
      monkey(36,30),snake(46.4,50,26),fish(54,60,25),croc(56,60,25),monkey(65,35),
      fish(72,77,25),croc(72,77,25),snake(84.5,88,26)],
    key:{x:67.5,y:21.9},exit:91.5,arrows:[{x:50,y:26}],
    pickups:[gear('gravityBoots',13),gear('pickaxe',16.5)],
    hints:[[20,'Jump the sunken pillars or cross on the crocodiles. Watch out for piranhas.'],
      [39,'Go down at the arrow. Cut the underwater roots and find the key beneath the lock.'],
      [62,'The key is underwater inside the stone arch. Enter from either side.']],
    afterKey:'Keep right through the arch. Jump up the submerged steps and clear the thorns.',
    props:{reeds:[[19,26],[40.6,25],[51.5,25],[79.6,25]],fern:[[10,26],[43,26],[64,31],[80.6,26],[89,26]],
      obelisk:[[17.8,26,.7],[48,26,.68],[63,31],[70,31],[94,26,.7]]}
  },
  {
    id:35,slug:'temple',name:'Thorncoil Temple',
    objective:'Double-tap Down to roll under the thorns. Jump at the water’s edge to launch across the moat.',
    ground:[[20,26,M.Grass],[29,31,M.Foundation],[34,26,M.Grass],[35,25,M.Dirt],[36,24,M.Dirt],
      [41,21,M.Clay],[42,22,M.Clay],[43,23,M.Clay],[44,24,M.Clay],[46,25,M.Stone],
      [58,30,M.Grass],[75,40,M.Foundation],
      [76,32,M.Stone],[84,27,M.Clay],[85,28,M.Clay],[86,29,M.Clay],[87,30,M.Clay],[88,31,M.Clay],
      [90,32,M.Stone],[WIDTH,35,M.Grass]],
    // Keep the key chamber dry. The water rises under the exit shaft.
    pools:[[34,44,25],[76,88,32]],riseFrom:67,
    rooms:[[20,29,26,27],[58,61,30,31],[61,70,30,35],[69,73,30,40]],
    vines:[vine(38.5,35,26.3),vine(80,48,33.2),vine(86,49,33)],
    walls:[{x:63,bottom:30,top:35}],
    thorns:[{x:21,y:31},{x:22,y:31},{x:25,y:31},{x:26,y:31},{x:50,y:30},{x:51,y:30},
      {x:59,y:40},{x:60,y:40},{x:62,y:40},{x:63,y:40},{x:91,y:35},{x:92,y:35}],
    patrols:[croc(36,40,25),fish(36,43,25),croc(40,43,25),monkey(26,35),
      snake(52,55,30),monkey(56,34),monkey(61,44),snake(65,68.6,30),monkey(74,44),
      croc(77,81,32),fish(78,83,32),{kind:'shark',x:81,y:28.2,left:77.4,right:82.6},
      fish(83,87,32),croc(83,87,32),monkey(84,36)],
    ladders:[ladder(46,25,30),ladder(73,30,40),ladder(90,32,35),ladder(95,35,50)],
    key:{x:66.5,y:30.9},exit:9,
    pickups:[gear('spin',12),gear('pickaxe',14.5),gear('roll',16.5)],
    hints:[[35,'Roll under the temple door. Press Up to stand in the chamber.'],
      [61,'Stand up and hack through the roots. The snake guards the brass key.']],
    afterKey:'Climb the shaft and swing right. Take the last ladder to the high aqueduct.',
    props:{reeds:[[33.5,26],[45,25],[76,32],[89,32]],fern:[[9,26],[30,26],[48.6,30],[64,40],[74,40],[94.5,35]],
      obelisk:[[11,26,.6],[47,30,.65],[57,30,.7],[67,40],[97.8,35,.68]]}
  }
];

export const monsoon:JunglePlan={
  id:156,slug:'monsoon',name:'Monsoon Crossing',
  objective:'Chain three vines across the flooded river. Find the brass key inside the ruins.',
  ground:[[19,26,M.Grass],[20,25,M.Dirt],[21,23,M.Clay],[38,20,M.Clay],
    [39,22,M.Clay],[40,23,M.Dirt],[41,24,M.Dirt],[43,25,M.Stone],
    [46,32,M.Grass],[60,32,M.Foundation],[64,32,M.Grass],
    [65,30,M.Stone],[71,24,M.Clay],[74,30,M.Stone],[82,24,M.Clay],
    [83,26,M.Clay],[84,28,M.Dirt],[86,30,M.Stone],[WIDTH,34,M.Grass]],
  pools:[[19,41,25],[64,86,30]],riseFrom:60,
  // Swing over the vault, then double back under the stone roof for its key.
  rooms:[[47,59,28,31],[56,59,31,32]],
  walls:[{x:52,bottom:28,top:31}],
  ladders:[ladder(43,25,32),ladder(59,28,32),ladder(71,24,30),ladder(86,30,34)],
  arrows:[{x:55.5,y:32}],
  vines:[vine(23.6,36,26.4),vine(31.3,38,26),vine(38.4,39,26.4),
    vine(67.8,43,31.1),vine(78.9,42,30.8)],
  thorns:[],
  patrols:[croc(21,27,25),fish(27,34,25),croc(33,38,25),monkey(48,36),
    fish(65,70,30),croc(75,81,30),snake(87,91,34)],
  pickups:[gear('spin',13),gear('pickaxe',16)],
  key:{x:48.6,y:28.85},exit:95,
  hints:[[39,'Drop down by the arrow. Cut left through the roots under the temple.']],
  afterKey:'Climb back out. Use the stone islet to reach the last vine.',
  props:{reeds:[[18.6,26],[42,25],[63.5,32],[72,30],[84.8,30]],
    fern:[[9,26],[17,26],[46,32],[60.4,32],[86.6,34],[97,34]],
    obelisk:[[12,26,.68],[44,32],[54,32,.6],[61.8,32],[93,34,.78]]}
};
