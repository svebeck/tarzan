import type { PatrolMonster } from './patrol-monster.ts';
import type { PatrolArea } from './enemy-catalog.ts';
import { Material as M } from './generator.ts';

export type Guardian=NonNullable<PatrolArea['warden']>;

// Local columns count outwards from the shaft, regardless of which side
// the vein opened on. Spawn is at 16, the banner at 4, the far turn at 23.
export const arenas={
  knocker:{name:'The Loading Pit',wall:26,stone:M.Wood,tint:0},
  hart:{name:'Frost Run',wall:28,stone:M.Snow,tint:2},
  wyrm:{name:'The Split Channel',wall:29,stone:M.Stone,tint:4},
  spore:{name:'Spore Grotto',wall:27,stone:M.Crystal,tint:1},
  bell:{name:'The Sunken Belfry',wall:27,stone:M.Foundation,tint:5},
  beetle:{name:'The Furnace Road',wall:28,stone:M.Obsidian,tint:3},
  toad:{name:'Lantern Pools',wall:27,stone:M.Stone,tint:4},
  moth:{name:'The Crystal Spires',wall:29,stone:M.Crystal,tint:2},
  elder:{name:'The Drowned Grove',wall:28,stone:M.Wood,tint:4}
} as const;

export function vault(style:Guardian,t:number){
  if(t<=5)return style==='knocker' ? 7 : 8;
  const edge=Math.abs(t-15);
  switch(style){
    case 'knocker':return 8-Math.floor(edge/4);
    case 'hart':return 9-Math.floor(edge/7);
    case 'wyrm':return 7+Math.round(Math.cos(t*.75));
    case 'spore':return t<23 ? 10 : 8;
    case 'bell':return 10-Math.floor(edge/5);
    case 'beetle':return 7+(t%6<3 ? 1 : 0);
    case 'toad':return 9-Math.floor(edge/6);
    case 'moth':return 11-Math.floor(edge/6);
    case 'elder':return 9-(t%7===0 ? 1 : 0);
  }
}

// Height of the walkable surface relative to the guardian's home ledge.
// Roots, projectiles and landings read the same profile as the tile builder.
export function footing(style:Guardian,t:number){
  switch(style){
    case 'knocker':return t===6 || t===22 ? 1 : t===7 || t===23 ? 2 : 0;
    case 'hart':return 0;
    case 'wyrm':return t>=7 && t<=11 || t>=17 && t<=21 ? -1 : 0;
    case 'spore':return t===8 || t===9 || t===20 || t===21 ? 1 : 0;
    case 'bell':return t===7 || t===8 || t===13 || t===14 || t===21 || t===22 ? 1 : 0;
    case 'beetle':return t===11 || t===19 ? -1 : 0;
    case 'toad':return t>=9 && t<=13 || t>=18 && t<=20 ? -1 : 0;
    case 'moth':return t===8 || t===9 ? 2 : t===19 || t===20 ? 3 : t===21 ? 1 : 0;
    case 'elder':return t===7 || t===12 || t===13 || t===20 || t===21 ? 1 : 0;
  }
}

export function arenaTile(style:Guardian,t:number,j:number){
  const top=footing(style,t);
  if(j<top-1)return M.Bedrock;
  if(j<top){
    if(style==='hart' && (t>=7 && t<=13 || t>=17 && t<=22))return M.Ice;
    if(style==='elder' && top===0)return M.Dirt;
    if(style==='knocker' && top===0)return M.Bedrock;
    return arenas[style].stone;
  }
  return M.Air;
}

export function localColumn(area:PatrolArea,x:number){
  return Math.round(16+(x-area.x)*area.arenaSide!);
}
export function arenaFloor(area:PatrolArea,x:number){
  return area.y+(area.arenaSide ? footing(area.warden!,localColumn(area,x)) : 0);
}


type Crossing={from:number;to:number;start:number;end:number;height:number;duration:number;time:number};

// Move between casts, keeping both the warning and recovery stationary.
// Heights are relative to the ledge so a mine window shift cannot split a jump.
export class ArenaTravel {
  private trip?:Crossing;
  private next=0;
  private resting=false;
  private firstHop=true;
  get destination(){return this.trip?.to;}
  get moving(){return !!this.trip;}
  get departing(){return !!this.trip && this.trip.time<=1/60;}
  get progress(){return this.trip ? this.trip.time/this.trip.duration : 0;}
  reset(){this.trip=undefined;this.next=0;this.resting=false;this.firstHop=true;}

  step(m:PatrolMonster,dt:number,finished:boolean,playerX:number){
    const area=m.spawnPoint,side=area.arenaSide!,style=area.warden!;
    if(m.arsenal?.resting)this.resting=true;
    if(!this.trip && !m.arsenal?.holdingGround && m.attackTime===null){
      const cross=(col:number,height:number,duration:number)=>{
        const to=area.x+side*(col-16);
        this.trip={from:m.x,to,start:m.y-area.y,end:arenaFloor(area,to)-area.y,height,duration,time:0};
        m.facing=Math.sign(to-m.x) || m.facing;
      };
      if(style==='toad' && this.firstHop){
        this.firstHop=false;
        cross(localColumn(area,playerX)<11 ? 14 : 22,1.58,.6);
      }else if(style==='knocker' && !m.preparingSpell && m.ready && Math.abs(playerX-m.x)>3.4){
        // Bound onto either loading dock when the player retreats up the steps.
        const target=Math.max(5,Math.min(24,localColumn(area,playerX)));
        const current=localColumn(area,m.x);
        const landing=current+Math.max(-6,Math.min(6,target-current));
        // Catch the upper tread before dropping to the far side.
        const dock=[7,23].find(t=>(t-current)*(t-landing)<0);
        cross(dock ?? landing,2.2,.86);
      }else if(style==='spore' && (this.resting || finished)){
        this.resting=false;
        cross(this.next++%2 ? 20 : 9,2,1.42);
      }else if(finished){
        switch(style){
          case 'moth':cross([8,19,12,17][this.next++%4],2.2,1.76);break;
          case 'bell':cross(this.next++%2 ? 18 : 10,0,.98);break;
          case 'toad':{
            // Land on a bank, leaving a miner-sized gap beyond the front foot.
            const banks=[7,16,22,16];
            const dest=banks[this.next++%4],player=localColumn(area,playerX);
            const safe=(col:number)=>Math.abs(player-col)>3 && Math.abs(localColumn(area,m.x)-col)>3;
            const target=safe(dest) ? dest : banks.find(safe) ?? dest;
            cross(target,3.4,Math.abs(target-localColumn(area,m.x))>10 ? 1.48 : 1.12);
            break;
          }
          case 'elder':cross(this.next++%2 ? 17 : 10,0,1.72);break;
        }
      }
    }
    const trip=this.trip;
    if(!trip)return false;
    trip.time=Math.min(trip.time+dt,trip.duration);
    const t=this.progress;
    const blink=style==='bell' || style==='elder';
    const glide=style==='moth' || style==='spore';
    const u=blink ? Number(t>=.5) : glide ? t*t*(3-2*t) : t;
    const x=trip.from+(trip.to-trip.from)*u;
    m.stride+=Math.abs(x-m.x)*8;
    m.x=x;
    m.y=area.y+trip.start+(trip.end-trip.start)*u+4*trip.height*t*(1-t);
    if(t===1){
      this.trip=undefined;
      m.facing=Math.sign(playerX-x)||m.facing;
    }
    return true;
  }
}
