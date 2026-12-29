import {HEIGHT,WIDTH,Material as M} from './generator.ts';
import type {Cave,CaveLayout} from './cave.ts';
import type {StoryChapter} from './story.ts';
import type {Upgrade} from './upgrades.ts';
import type {ForestPlan} from './woodlands.ts';

export const pines={id:173,name:'Cloudburst Creek'};
export const furnace={id:236,name:'The Furnace Stair'};
export const valve={x:40,y:49};
const shaft={left:43,right:48,gate:52};
type Liquid='water'|'lava';

// The flood is fed through the back wall. Only the leading row needs
// updating unless the player has opened a pocket under the surface.
export class Flood {
  readonly kind:Liquid;
  readonly low:number;
  readonly high:number;
  surface:number;
  released=false;
  stopped=false;
  private revision=-1;
  private elapsed=0;

  constructor(kind:Liquid) {
    this.kind=kind;
    this.low=kind==='water'?19:15;
    this.high=kind==='water'?43:51;
    this.surface=this.low;
  }

  get checkpoint(){return this.stopped ? {x:valve.x,y:valve.y+.81} : undefined;}
  get locked(){return this.kind==='lava' && !this.stopped;}

  hint(hasKey:boolean,y:number) {
    if(this.kind==='water')return hasKey ? 'Climb the eastern watchtower above the flood.' :
      'Ride the rising logs. Jump for the key between the treetops.';
    if(this.stopped)return 'The lava has stopped. Cross the drawbridge to the portal.';
    if(this.released)return 'Water is pouring down the shaft. Stay on the landing!';
    if(hasKey)return 'Press Up at the brass wheel to release the water!';
    const lead=Math.max(0,Math.floor(y-this.surface));
    return lead<5 ? 'Lava at your heels! Climb the stairs and ladders.' :
      'Fight up the stairs. Take the key to the cistern wheel at the top.';
  }

  atValve(x:number,foot:number) {
    return this.locked && !this.released && Math.abs(x-valve.x)<1.45 && Math.abs(foot-valve.y)<.8;
  }

  turn(cave:Cave,x:number,foot:number) {
    if(!this.atValve(x,foot))return false;
    for(let i=shaft.left;i<shaft.right;i++)cave.openGate(i,shaft.gate,1);
    this.released=true;
    return true;
  }

  rise(cave:Cave,dt:number) {
    if(this.stopped)return;
    const level=this.surface;
    // A slow simmer leaves time to read the opening hint before the chase.
    const speed=this.kind==='water' ? 1.55 : this.elapsed<4 ? .19 : 1.23;
    this.elapsed+=dt;
    this.surface=Math.min(this.high,level+dt*speed);
    const changed=this.revision!==cave.revision;
    if(!changed && level===this.surface)return;
    this.revision=cave.revision;
    const fluid=cave[this.kind];
    const other=this.kind==='lava'?cave.water:cave.lava;
    for(let y=changed?0:Math.floor(level);y<this.surface;y++) {
      const amount=Math.min(1,this.surface-y);
      for(let x=0;x<WIDTH;x++) {
        const i=x+y*WIDTH;
        if(!cave.solid[i] && !other[i] && fluid[i]<amount)fluid[i]=amount;
      }
    }
    if(this.kind==='lava')cave.lavaRevision++;
    else cave.waterRevision++;
  }

  // Wait for the normal water/lava simulation to actually form obsidian.
  checkCooling(cave:Cave) {
    if(!this.released || this.stopped || !cave.cooled)return;
    this.stopped=true;
    // Relieve pressure at the landing even on a last-second release.
    if(this.surface>valve.y-1) {
      this.surface=valve.y-1;
      cave.lava.fill(0,this.surface*WIDTH);
    }
    for(let x=shaft.left;x<shaft.right;x++) {
      const tile=x+(valve.y-1)*WIDTH;
      cave.water[tile]=cave.lava[tile]=0;
      cave.closeGate(x,valve.y-1,1);
    }
    cave.waterRevision++;
    cave.lavaRevision++;
  }

  reset(cave:Cave) {
    if(this.stopped)return;
    this.surface=this.low;
    this.revision=-1;
    this.elapsed=0;
    cave[this.kind].fill(0);
    if(this.released) {
      this.released=false;
      cave.water.fill(0);
      for(let x=shaft.left;x<shaft.right;x++)cave.closeGate(x,shaft.gate,1);
      fillCistern(cave.water);
      cave.waterRevision++;
    }
    this.rise(cave,0);
  }
}

function fillCistern(water:Float32Array) {
  for(let y=shaft.gate+1;y<58;y++)water.fill(1,y*WIDTH+shaft.left,y*WIDTH+shaft.right);
}

export function floodLevel(id:number,startingGear:readonly Upgrade[]):StoryChapter {
  const solid=new Uint8Array(WIDTH*HEIGHT),water=new Float32Array(solid.length),lava=water.slice();
  const flood=new Flood(id===pines.id?'water':'lava');
  const layout:CaveLayout={solid,water,lava};
  const fill=(left:number,right:number,bottom:number,top:number,material:number=M.Bedrock)=>{
    for(let y=bottom;y<top;y++)solid.fill(material,left+y*WIDTH,right+y*WIDTH);
  };
  if(id===pines.id) {
    const forest:ForestPlan={id,slug:'canopy',surface:new Uint8Array(WIDTH).fill(16),
      trees:[],decks:[],arrows:[],lights:[],afterKey:flood.hint(true,0)};
    fill(0,WIDTH,0,16);
    fill(0,WIDTH,14,16,M.Dirt);
    fill(0,19,16,22,M.Dirt);fill(0,19,22,23,M.Grass);
    forest.surface.fill(23,0,19);
    for(const [left,right,y] of [[31,39,30],[56,60,44],[66,76,39],[78,96,49]]) {
      forest.decks.push({left,right,y,bridge:false});
      forest.lights.push([left+1,y]);
      fill(left,right,y-1,y,M.Wood);
    }
    fill(96,WIDTH,16,HEIGHT);
    const ladders=[{x:30.3,bottom:16,top:30},{x:55.31,bottom:16,top:44},{x:65.3,bottom:16,top:39},{x:77.3,bottom:16,top:49}];
    const driftwood=[22,27,42,47.5,53,63].map(x=>({x,y:flood.low+.48}));
    return {name:pines.name,environment:'forest',forest,outdoors:true,rain:true,
      objective:flood.hint(false,23),portal:{x:90.5,y:49.88},
      level:{layout,flood,startingGear,driftwood,ladders,spawn:{x:10,y:23.81},leftBoundary:5,
        crates:[],key:{x:53,y:45.75},pickups:startingGear.includes('spin')?[]:[{kind:'spin',x:14,y:23.85}]}};
  }

  // Three alternating flights, each with a flat landing before the next turn.
  fill(0,WIDTH,0,12);
  fill(0,5,12,HEIGHT);fill(59,WIDTH,12,HEIGHT);
  fill(5,16,16,18);
  for(let i=0;i<16;i++) {
    const step=Math.min(8,Math.floor(i*.68));
    fill(16+i,17+i,16+step,18+step);
    fill(28-i,29-i,29+step,31+step);
  }
  fill(32,40,24,26);
  fill(29,34,29,31);
  fill(5,13,37,39);
  fill(15,20,42,44);
  for(let i=0;i<10;i++)fill(20+i,21+i,42+Math.floor(i/2),44+Math.floor(i/2));
  fill(30,shaft.left,47,49);
  fill(shaft.right,59,12,49);
  fill(5,59,58,HEIGHT);
  // The key operates the wheel. The linked grille seals even a late spin jump.
  fill(42,43,49,53);
  fill(42,49,shaft.gate,shaft.gate+1);
  fill(42,43,53,58);fill(48,49,53,58);
  fillCistern(water);
  const ladders=[{x:34.69,bottom:26,top:31},{x:14.31,bottom:39,top:44}];
  return {name:furnace.name,environment:'castle',objective:flood.hint(false,18),
    portal:{x:55,y:49.88},level:{layout,flood,ladders,startingGear,
      machines:[{id:'cistern',control:'plate',stations:[valve],target:{x:42,y:49},width:1,travel:4}],
      spawn:{x:9.5,y:18.81},
      leftBoundary:5,crates:[],key:{x:36.5,y:49.85},
      pickups:startingGear.includes('pickaxe')?[]:[{kind:'pickaxe',x:12,y:18.85}],
      patrols:[
        {kind:'swordsman',x:31,y:26,left:29.5,right:32.8},
        {kind:'axeman',x:16.5,y:39,left:14.8,right:17.2},
        {kind:'swordsman',x:34,y:49,left:31,right:37}
      ]}};
}
