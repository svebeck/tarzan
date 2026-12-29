import { type PatrolKind, patrol } from './enemy-catalog.ts';
import type {AuthoredLevel} from './game.ts';
import {Material as M} from './generator.ts';
import {buildTransit} from './deep-transit.ts';
import {mineGold} from './shovel-mine.ts';
import {routeGold} from './gear-routes.ts';
import {settlementGold} from './lost-settlements.ts';
import {secretGold} from './secret-rooms.ts';
import type {StockId} from './mora.ts';

export const chambers=[
  {name:'King’s Descent',entry:[263,99],id:'wallJump',x:263,y:99.8,label:'Wall Jump · Jump again against a wall to kick away. Alternate walls to climb.'},
  {name:'Buried Workshop',entry:[197,69],id:'spade',x:215,y:74.8,label:'Gravedigger · Faster, stronger swings stun foes'},
  {name:'Bell Foundry',entry:[264,49],id:'hammer',x:230,y:48.8,label:'Stonebreaker · Double damage and one-hit mining on stone'},
  {name:'Spider Nursery',entry:[154,92],id:'cable',x:112,y:91.8,label:'Longshot · 22 m reach and harder hits'},
  {name:'Frozen Observatory',entry:[612,64],id:'twin',x:631,y:86.8,label:'Twin Tank · 4.5 seconds of thrust'},
  {name:'The Furnace',entry:[113,48],id:'cooler',x:149,y:26.8,label:'Frostbite · 35% less heat and harder hits'},
  {name:'Sunken Cathedral',entry:[83,32],id:'mask',x:116,y:19.8,label:'Deepbreather · Six extra seconds of air'},
  {name:'Forgotten Prison',entry:[312,63],id:'heart6',x:324,y:74.8,label:'Heart container'},
  {name:'Crystal Sanctuary',entry:[556,85],id:'heart7',x:512,y:100.8,label:'Heart container'}
] as const;
// Keep the trade radius clear of the Up action on ladders and arches.
type Stall={x:number;y:number;line:string;items:[StockId]|[StockId,StockId]|[StockId,StockId,StockId]};
export const stalls:Stall[]=[
  {x:173,y:65,items:['lens','soup','frog'],line:'Still got all your fingers? Excellent.'},
  {x:318,y:63,items:['quench','ghost','soup'],line:'Side effects? Such an ugly expression.'},
  {x:518,y:12,items:['bellows','storm','frog'],line:'The last fellow wanted to fly. Haven’t seen him since.'},
  {x:143.5,y:147,items:['lens','frog','mad'],line:'My lens finds gold. I charge for the irony.'},
  {x:325,y:173,items:['pocket','frog','ghost'],line:'The dead don’t mind if you take their gold.'},
  {x:608,y:226,items:['pocket','mad','gold'],line:'Cold hands? Have something that bites back.'},
  {x:307.5,y:109,items:['quench','bellows','gold'],line:'The king owes me a fortune. Cash up front.'}
];
// Stable cache IDs are independent of array order and of camp/portal IDs.
export const caches=[
  ...mineGold,
  // Returning for the lower timber walk pays the difference between
  // buying the Lens early and affording the Pocket at the oasis.
  ['catch-net',192.5,210,3],
  // The far landings of the three optional high-speed runs.
  ['ore-cart',235.5,116,7],['mill-loft',439,117,8],['ice-flume',595,195,9],
  ['belfry',11,86,6],['hut',171,65,4],['loft',203,69,5],['forge',252,48,8],
  ['silk',129,90,7],['frost',617,75,9],['coals',136,26,8],['apse',103,19,6],
  ['jail',322,68,5],['prism',519,100,9],['landing',483,66,4],['roots',160,48,5],
  ...routeGold,...settlementGold,...secretGold,
  ['nest',172.5,240,5],['well',81,21,6]
] as const;

export function carveDepths(level:AuthoredLevel) {
  const {box,track}=buildTransit(level);
  const patrols=[...level.patrols!],ladders=[...level.ladders!];
  level.patrols=patrols;level.ladders=ladders;
  function ledge(x:number,y:number,n:number,m:number=M.Stone){
    box(x,y-1,n,1,m);box(x,y,n,4);
  }
  function guard(kind:PatrolKind,x:number,y:number,r:number){
    patrols.push(patrol(kind,x,y,r));
  }
  function rung(x:number,bottom:number,top:number){
    box(x-1,bottom,2,top-bottom+3);
    ladders.push({x,bottom,top,landing:true});
  }
  function arch(x:number,y:number,n:number,h:number){
    for(let i=0;i<n;i++)box(x+i,y,1,h+Math.floor(1.7*Math.sin(i*.42)+Math.sin(i*.81)));
  }
  function pool(x:number,y:number,n:number,h:number,hot=false){
    box(x,y,n,h);
    const {width,water,lava}=level.layout;
    for(let j=y;j<y+h;j++){
      const i=x+j*width!;
      (hot?lava:water).fill(1,i,i+n);
    }
  }
  // The belfry's chain car stops at a broken gallery above the flood.
  ledge(8,86,8,M.Foundation);guard('swordsman',12,86,2);
  ledge(169,65,7,M.Wood);
  ledge(158,48,6,M.Wood);
  ledge(481,66,3,M.Foundation);
  // Workshop. Hollow out the soft seam below a loose sand hopper, then
  // climb through the fallen material to the tool rack on the upper floor.
  arch(196,69,22,9);ledge(196,69,22,M.Wood);
  box(200,69,2,5,M.Dirt);
  box(205,73,9,2,M.Wood);box(206,75,3,4,M.Sand);box(209,75,1,5,M.Wood);
  box(196,80,22,1,M.Stone);
  box(205,69,1,5,M.Dirt);box(209,69,2,3,M.Sand);
  ledge(212,74,6,M.Wood);rung(212,69,74);
  box(208,69,2,3,M.Sand);
  guard('spider',215,69,1);
  // Foundry. Jump between two counterweights across the bell casting pit.
  arch(227,48,39,7);ledge(227,48,10,M.Foundation);
  ledge(250,48,16,M.Foundation);
  box(236,40,15,2,M.Obsidian);box(236,42,1,6,M.Obsidian);box(250,42,1,6,M.Obsidian);
  box(237,45,13,5);pool(237,42,13,3,true);
  track(239,[46,49],'press',1,3.8);track(246,[45.5,49.5],'press',1,4);
  ledge(242,48,2,M.Foundation);guard('axeman',257,48,3);guard('swordsman',233,48,2);
  guard('lavaFly',239.5,45.55,1.65);
  // The nursery sits above the existing timber grapple route. Missed
  // swings drop onto the branches or the water below.
  arch(109,89,48,10);
  ledge(109,91,9,M.Wood);ledge(126,90,7,M.Wood);ledge(144,92,13,M.Wood);
  box(118,98,6,2,M.Wood);box(136,99,6,2,M.Wood);
  guard('spider',114,91,2);guard('spider',130,90,2);
  guard('maggot',147,92,0);
  // Observatory. Three small frost shelves between staggered overhangs.
  arch(612,64,24,27);ledge(611,64,9,M.Ice);
  ledge(627,69,6,M.Ice);ledge(614,75,7,M.Ice);
  ledge(625,81,4,M.Ice);ledge(629,86,6,M.Ice);
  box(611,79,11,2,M.Stone);box(625,73,10,2,M.Stone);
  guard('spider',630,69,2);
  // Furnace. A dry service shaft below the root island. Short tungsten
  // plugs break up the bore, with a safe cooling shelf before the last vent.
  box(108,24,6,24,M.Stone);rung(113,26,48);
  arch(112,26,41,8);ledge(108,26,45,M.Obsidian);
  box(112,26,2,25);ledge(108,48,4,M.Wood);box(114,39,1,7,M.Stone);
  for(const x of [117,132,145])box(x,26,2,9,M.Tungsten);
  for(const x of [123,138]){
    box(x-1,22,6,4,M.Obsidian);pool(x,23,4,3,true);
  }
  box(127,26,2,1,M.OilShale);
  guard('lavaFly',140,26.1,1.45);
  guard('cinderMaw',143.5,26,0);
  // Cathedral. A submerged S-bend with an air pocket in a sealed dome.
  box(86,15,22,20,M.Stone);box(108,15,13,10,M.Stone);
  pool(81,30,17,4);pool(94,19,4,11);pool(98,19,21,5);
  box(99,24,8,4,M.Foundation);box(100,24,6,3);
  box(106,19,3,3,M.Foundation);box(111,21,2,3,M.Foundation);
  box(98,18,21,1,M.Foundation);guard('piranha',89,32,4);
  // Prison. The shaft remains completely enclosed from the upper crypt.
  box(311,62,16,18,M.Bedrock);
  ledge(311,63,15,M.Foundation);box(320,63,2,3,M.Stone);
  ledge(312,68,14,M.Foundation);ledge(312,74,14,M.Foundation);
  rung(324,63,68);rung(313,68,74);box(319,68,2,3,M.Wood);
  guard('swordsman',317,68,1);guard('axeman',321,74,2);
  // The sanctuary's raised ice runway rolls left. A failed launch
  // lands on a lower recovery ledge, with a climb back to the start.
  arch(508,94,41,12);
  ledge(508,100,12,M.Ice);
  track(521.5,[94,100],'crumble',0,3);
  ledge(508,94,44,M.Stone);
  for(let x=533;x<551;x++)box(x,94,1,6+Math.max(0,Math.floor((x-538)/5)),M.Ice);
  ledge(549,102,2,M.Ice);
  rung(532,94,100);rung(551,85,102);
}
