import type {AuthoredLevel} from './game.ts';
import {patrol, type PatrolKind} from './enemy-catalog.ts';
import {camps,treasures} from './exploration.ts';
import {depth} from './world-depth.ts';

// Choose real overhangs in the finished galleries, clear of ladders and pools.
export function galleryRoosts(level:AuthoredLevel,expanded:boolean){
  const {solid,water,lava,swamp}=level.layout;
  const worldWidth=level.layout.width!;
  const roosts:NonNullable<AuthoredLevel['roosts']>[number][]=[];
  function hang(kind:'bat'|'spider',left:number,right:number,base:number){
    for(let x=left;x<=right;x++)for(let roof=base+5;roof<=base+14;roof++){
      const top=x+roof*worldWidth;
      if(!solid[top] || !solid[top-1] || !solid[top+1])continue;
      let y=roof-1;
      while(y>=base-5 && !solid[x+y*worldWidth])y--;
      if(y<base-5 || roof-y<7 || roof-y>15)continue;
      if(level.ladders!.some(l=>Math.abs(l.x-x)<3 && l.bottom<roof && l.top>y))continue;
      let dry=true;
      for(let j=y+1;j<roof;j++){
        const i=x+j*worldWidth;
        if(water[i] || swamp?.[i] || lava[i] || j>=roof-2 && (solid[i+1] || solid[i-1]))dry=false;
      }
      if(!dry)continue;
      roosts.push({kind,x:x+.5,roof});
      return;
    }
  }
  hang('bat',46,59,depth+39);
  hang('spider',108,139,depth+66);
  hang('bat',416,429,depth+39);
  hang('bat',539,562,depth+39);
  if(expanded){
    // Leave the ladder mouths open. Bats dive across longer runs,
    // spiders descend onto the dry approaches to the flooded chambers.
    hang('bat',37,49,depth+66);
    hang('bat',234,246,depth+66);
    hang('spider',429,443,depth+66);
    hang('bat',532,546,depth+66);
    hang('bat',590,601,depth+66);
    hang('spider',8,20,depth+39);
    hang('bat',188,201,depth+39);
    hang('spider',237,247,depth+39);
    hang('bat',466,476,depth+39);
    hang('bat',598,610,depth+39);
    hang('bat',39,57,depth+13);
    hang('spider',92,107,depth+13);
    hang('bat',145,154,depth+13);
    hang('bat',214,226,depth+13);
    hang('bat',425,437,depth+13);
    hang('bat',537,549,depth+13);
    hang('spider',580,588,depth+13);

    // Low overhangs on the way into the workshop, shaft and furnace.
    hang('bat',100,104,58);
    hang('spider',195,201,61);
    hang('bat',364,369,83);
    hang('bat',389,393,47);
    hang('bat',119,122,26);
  }
  return roosts;
}

// Each room has an intended encounter. Fit it to the finished terrain so
// a different ridge seed can't put a guard inside a wall or over a shaft.
export function populateCaverns(level:AuthoredLevel,floors:Uint8Array[]){
  const {solid,water,lava,swamp}=level.layout;
  const width=level.layout.width!;
  const patrols=[...level.patrols!];
  const rest=[...camps,...treasures,...level.pickups!];
  function guard(kind:PatrolKind,anchor:number,floor:number|Uint8Array,spread=0){
    for(let d=0;d<=spread;d++)for(const x of d ? [anchor-d,anchor+d] : [anchor]){
      const y=typeof floor==='number'?floor:floor[x]+depth;
      if(rest.some(p=>Math.abs(p.x-x)<7 && Math.abs(p.y-y)<5) ||
        patrols.some(p=>Math.abs(p.x-x)<10 && Math.abs(p.y-y)<6) ||
        level.roosts!.some(r=>Math.abs(r.x-x)<8 && r.roof>y && r.roof<=y+14) ||
        level.ladders!.some(l=>Math.abs(l.x-x)<3 && l.bottom<=y+2 && l.top>=y))continue;
      function clear(column:number){
        const i=column+y*width;
        return solid[i-width] && !solid[i] && !solid[i+width] && !water[i] && !lava[i] && !swamp?.[i];
      }
      if(!clear(x-1) || !clear(x) || !clear(x+1))continue;
      const radius=clear(x-2) && clear(x+2) ? 1.8 : 1;
      const enemy=patrol(kind,x+.5,y,radius);
      if(kind==='troll')enemy.caveTroll=true;
      if(kind==='spider' && x>=502)enemy.icy=true;
      patrols.push(enemy);
      return;
    }
  }

  // The early shovel loop has narrow cuttings. Keep the swim and
  // ladder mouths safe and let spiders patrol the dry stretches.
  guard('spider',162,182);
  guard('spider',207,175);
  // A low clay wall separates the hopper from the last spider.
  patrols.push(patrol('caveHopper',200,176,1.45));
  guard('spider',123,177);

  const [upper,middle,lower]=floors;
  // Coral grotto, roots, timberworks and the eastward galleries.
  guard('maggot',19,upper,8);
  guard('spider',95,upper,8);
  guard('caveHopper',137,upper,6);
  guard('caveHopper',161,upper,4);
  guard('caveHopper',200,upper,5);
  guard('bandit',216,upper,7);
  guard('swordsman',268,upper,6);
  guard('axeman',327,upper,7);
  guard('archer',341,upper,4);
  guard('swordsman',358,upper,8);
  guard('archer',377,upper,5);
  guard('snake',406,upper,9);
  guard('spider',458,upper,9);
  guard('troll',511,upper,8);
  guard('spider',565,upper,9);
  guard('spider',619,upper,9);

  // The flooded halls have dry walks overhead. Keep Silk Hollow and
  // the wizard's dais clear of extra attackers.
  guard('spider',31,middle,8);
  guard('caveHopper',101,middle,7);
  guard('spider',127,middle,6);
  guard('swordsman',246,middle,4);
  guard('swordsman',263,middle,6);
  guard('snake',488,middle,8);
  guard('spider',521,middle,7);
  guard('troll',583,middle,8);
  guard('spider',624,middle,9);

  // Under the ore ramps, away from the long jump and landing lanes.
  guard('maggot',18,lower,8);
  guard('troll',78,lower,9);
  guard('spider',124,lower,8);
  guard('caveHopper',146,lower,6);
  guard('troll',164,lower,8);
  guard('maggot',194,lower,4);
  guard('swordsman',342,lower,5);
  guard('spider',409,lower,8);
  guard('maggot',521,lower,9);
  guard('spider',563,lower,8);
  guard('troll',630,lower,6);

  // The deeper rooms have fixed ledges. Space out the spiral guards
  // across alternate flights, leaving the inside turns free.
  guard('spider',172,65);
  guard('axeman',285,89);
  guard('archer',264,79);
  guard('swordsman',264,59);
  guard('swordsman',285,49);
  guard('archer',330,97);
  guard('swordsman',342,89);
  guard('axeman',334,43);
  guard('spider',378,86);
  guard('maggot',359,45);
  guard('spider',379,35);
  guard('snake',423,66);
  guard('spider',467,66,5);
  guard('spider',510,94);
  guard('spider',536,71);
  guard('spider',616,81);
  guard('maggot',626,44);
  // Crawl around the little stone islands over the seeded lava pans.
  // Read the finished banks because each pan takes the lowest lip.
  for(const x of [68,429,559]){
    for(let y=depth+20;y>=depth+6;y--){
      if(!lava[x+y*width])continue;
      if(solid[x+(y+2)*width] && !solid[x+(y+3)*width])
        patrols.push({...patrol('maggot',x+.5,y+3),infernal:true});
      break;
    }
  }
  // Furnace lip and the west end of the molten lake.
  for(const [x,y] of [[128.5,27],[154.5,23]])
    patrols.push({...patrol('maggot',x,y),infernal:true});
  // West battlement, crypt roof and the east lip of the dungeon landing.
  patrols.push(patrol('gargoyle',289,213),patrol('gargoyle',315,109),patrol('gargoyle',298.5,79));
  level.patrols=patrols;
}
