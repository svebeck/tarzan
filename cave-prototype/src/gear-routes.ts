import type {AuthoredLevel} from './game.ts';
import {terrainBox} from './deep-transit.ts';
import {Material as M,ridge} from './generator.ts';

// Each passage uses the same pickups, controls and terrain as the rest of
// Expedition. The gold is saved independently of the route used to reach it.
export const routeGold=[
  ['rafters',56,77,8],['siphon',447,12,10],['kiln',134,14,9],['skate',607,21,8],
  ['geode',573,12,4]
] as const;
export const siphons=[
  {x:429,bottom:12,top:53,width:4},
  {x:463,bottom:12,top:58,width:5}
];

// A trail of snowy crystal teeth down the west face of the Spires.
// The gap on the left stays open for gliders heading for the camp.
export function carveCampDescent(level:AuthoredLevel){
  const box=terrainBox(level);
  box(529,26,2,1); // clear the last crystal lip over the camp's foundations
  // Keep the original standard-tank launch from x539 to x557 clear.
  for(const [x,y,width,height] of [[545,47,14,5],[538,37,5,5],[533,31,5,3]]){
    for(let i=0;i<width;i++){
      const depth=Math.min(height,1+i,width-i);
      box(x+i,y-depth,1,depth,i<4 ? M.Crystal : M.Stone);
    }
    box(x+1,y-1,Math.min(4,width-2),1,M.Snow);
  }
}

export function carveGearRoutes(level:AuthoredLevel){
  const box=terrainBox(level);
  const {water,lava,width}=level.layout;
  const w=width!;
  const ladders=[...level.ladders!];
  level.ladders=ladders;
  function pool(x:number,y:number,n:number,h:number,liquid:Float32Array){
    box(x,y,n,h);
    for(let row=y;row<y+h;row++)liquid.fill(1,x+row*w,x+n+row*w);
  }
  function ladder(x:number,bottom:number,top:number){
    box(x-1,bottom,2,top-bottom+1);
    ladders.push({x,bottom,top,landing:true});
  }

  // The ruined belfry. Cross the flooded nave high above the eels.
  // The first and last beams take a normal cast. Longshot can reach
  // the high hoist directly from the first balcony.
  ridge([[20,84],[30,90],[42,94],[59,96],[69,92],[77,86]],(x,y)=>box(x,68,1,y-68));
  for(const [x,y] of [[29,79],[47,88],[66,86]]){
    box(x,y,1,98-y,M.Wood);
    box(x-3,y,7,2,M.Wood);
    box(x-1,y+2,3,1,M.Wood);
  }
  for(const [x,y,length,post,base] of [[20,68,4,22,64],[35,72,8,36,62],[52,77,8,53,61],[72,78,5,74,55]]){
    box(x,y-2,length,2,M.Foundation);
    box(post,base,2,y-2-base,M.Foundation);
  }
  // An arch joins the east pier to the old ruin. Swim underneath it.
  box(62,63,14,2,M.Foundation);
  box(72,61,2,2,M.Foundation);
  box(63,61,2,2,M.Foundation);
  pool(74,58,2,4,water);
  // Keep the east ladder continuous through the final landing.
  box(76,68,2,11);

  // The submerged aqueduct inspection loop. Both mouths push upwards.
  // Sink in the boots and switch them off to surface in the bell or exit.
  for(const v of siphons){
    box(v.x-1,12,v.width+2,18,M.Foundation);
    pool(v.x,12,v.width,19,water);
  }
  ridge([[429,17],[436,15],[440,18],[448,16],[454,18],[461,15],[468,17]],(x,top)=>{
    box(x,11,1,1,M.Foundation);
    pool(x,12,1,top-12,water);
  });
  // Air is trapped above the arch, with a continuous floor for the boots.
  box(443,16,9,6,M.Foundation);
  box(444,16,7,5);
  pool(443,12,9,4,water);

  // The lower kiln connects both ends of the Furnace. Two submerged
  // arches leave a sheltered middle landing to cool down and bore through.
  box(121,6,32,15,M.Stone);
  ridge([[121,18],[125,21],[130,18],[135,20],[142,18],[148,21],[153,18]],(x,top)=>{
    box(x,13,1,top-13);
    box(x,12,1,1,M.Obsidian);
  });
  for(const [left,right,rib] of [[124,132,127],[140,149,144]]){
    pool(left,7,right-left,6,lava);
    box(rib,10,2,11,M.Obsidian);
    box(rib-1,14,4,5,M.Obsidian);
  }
  box(132,13,8,1,M.Obsidian);
  box(136,14,3,7,M.Tungsten);
  // Leave the Cathedral's bedrock seal at x=120 intact. Line the
  // opposite side so the upper lava pool cannot drain into the shaft.
  box(123,23,1,3,M.Obsidian);
  ladder(122,13,26);
  ladder(151,13,26);

  // Below the Crystal Spires, a short roll tunnel leads to two jumps.
  // Misses leave a walkable trough with a climb back to each takeoff.
  ridge([[539,22],[546,21],[551,12],[560,12],[565,10],[571,11],[578,13],[591,9],[600,12],[611,20]],
    (x,y)=>{
      box(x,5,1,y-5,M.Stone);
      box(x,y,1,29-y);
    });
  for(const [x,y,n] of [[535,22,14],[549,21,6],[568,22,14],[595,21,15]]){
    box(x,y-3,n,3,M.Ice);
    box(x,y,n,7);
  }
  // Two snow steps back to camp for explorers without the roll.
  box(532,22,3,5);
  box(532,19,3,5,M.Crystal);
  box(532,24,1,1,M.Snow);
  box(538,23,9,3,M.Ice);
  box(537,23,1,3,M.Crystal);
  box(570,10,4,9,M.Crystal);
  box(570,12,4,3);
  box(568,10,2,2,M.Stone);
  box(600,12,5,6,M.Crystal);
  box(604,20,6,1,M.Snow);
  // Catch a full-speed launch on a rising snowbank beyond the cache.
  ridge([[610,21],[614,21],[619,25],[623,24],[626,22]],(x,y)=>{
    box(x,12,1,y-13,M.Stone);
    box(x,y-1,1,1,M.Snow);
  });
  ladder(552,12,21);
  ladder(578,13,22);
}
