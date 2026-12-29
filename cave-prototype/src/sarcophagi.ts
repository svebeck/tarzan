import type {Game} from './game.ts';
import type {DesertPlan} from './desert-maps.ts';
import type {Ladder} from './woodlands.ts';
import {PatrolMonster} from './patrol-monster.ts';
import {depth} from './world-depth.ts';
import {tombFire} from './sun-tomb.ts';

type Gallery=DesertPlan['ruins'][number];
type Point={x:number;y:number};
export const sunGalleries=[
  {left:318,right:333,y:77,height:11,enclosed:true,ladder:321},
  {left:333,right:350,y:77,height:9,enclosed:true},
  {left:350,right:361,y:74,height:14,enclosed:true,ladder:351},
  {left:361,right:383,y:79,height:10,enclosed:true,ladder:367}
];

export function bays(room:Gallery){return Math.max(2,Math.round((room.right-room.left)/6.7));}

// The art and the encounter must agree down to the pixel, even in uneven bays.
export function niches(room:Gallery,ladders:readonly number[]){
  const count=bays(room),span=(room.right-room.left-2)*16/count;
  const centers:number[]=[];
  if(room.enclosed && span>=64)for(let i=0;i<count;i++){
    const x=room.left+1+Math.round(span*(i+.5))/16;
    if(!ladders.some(l=>Math.abs(x-l)<2))centers.push(x);
  }
  return centers;
}
export function crossingLadders(room:Gallery,ladders:readonly Ladder[]){
  return ladders.filter(l=>l.top>room.y && l.bottom<room.y+room.height).map(l=>l.x);
}

export type Opening=Point & {age:number;released:boolean};
export const RELEASE=1.05;

export class Sarcophagi {
  private readonly pending:(Point & {room:Gallery})[]=[];
  readonly opened:Opening[]=[];
  onSound?:(site:Point,cue:'rattle'|'moan')=>void;
  random=Math.random;

  constructor(plan:DesertPlan|undefined,ladders:readonly Ladder[]){
    for(const room of plan?.ruins ?? sunGalleries){
      const rails='ladder' in room && typeof room.ladder==='number' ? [room.ladder] :
        plan ? crossingLadders(room,ladders) : [];
      for(const x of niches(room,rails)){
        if(!plan && Math.abs(x-tombFire.x)<4)continue;
        if(plan?.oil.some(o=>o.y===room.y && x>=o.left-.6 && x<=o.right+.6))continue;
        this.pending.push({x,y:room.y+(plan?0:depth),room});
      }
    }
  }

  private clear(game:Game,{x,y}:Point){
    const {solid,width,water,lava}=game.cave;
    if(game.keyDoor && !game.keyDoor.unlocked && Math.abs(game.keyDoor.x-x)<1.5 && Math.abs(game.keyDoor.y-y)<2)return false;
    for(let u=Math.floor(x-.55);u<=Math.floor(x+.55);u++){
      const i=u+y*width;
      if(!solid[i-width] || solid[i] || solid[i+width] || water[i]>.15 || lava[i])return false;
    }
    return true;
  }

  step(game:Game,p:Point,dt:number){
    for(const site of this.opened){
      if(site.released)continue;
      site.age=Math.min(RELEASE,site.age+dt);
      if(site.age<RELEASE)continue;
      // Never materialise inside a passing player, or in a flooded or excavated niche.
      if(Math.abs(p.x-site.x)<1.6 && Math.abs(p.y-site.y-1)<2)continue;
      site.released=true;
      if(!this.clear(game,site))continue;
      const {x,y}=site;
      const guard=new PatrolMonster('mummy',{x,y,left:x-4,right:x+4,summon:true});
      if(game.expedition)guard.setExpeditionHealth(guard.rules.hearts);
      guard.setSummoned(true);
      guard.facing=p.x<x?-1:1;
      game.monsters=[...game.monsters,guard];
      this.onSound?.(site,'moan');
    }
    if(!this.pending.length || game.activeBoss || this.opened.some(s=>!s.released))return;
    for(const [index,site] of this.pending.entries()){
      const {x,y,room}=site;
      if(Math.abs(p.x-x)>5.5 || Math.abs(p.y-game.footOffset-y)>1.2)continue;
      if(!this.clear(game,site))continue;
      const row=(y+1)*game.cave.width;
      let blocked=false;
      for(let u=Math.floor(Math.min(p.x,x));u<=Math.floor(Math.max(p.x,x));u++)
        if(game.cave.solid[row+u]){blocked=true;break;}
      if(blocked)continue;
      // One roll on first approach. Walking back and forth cannot farm guards.
      this.pending.splice(index,1);
      const nearby=(a:Point)=>Math.abs(a.x-x)<4 && Math.abs(a.y-y)<2;
      if(game.fires.some(nearby) || game.monsters.some(m=>m.hearts && nearby(m)) || this.random()>=.3)return;
      for(let i=this.pending.length-1;i>=0;i--)
        if(this.pending[i].room===room)this.pending.splice(i,1);
      this.opened.push({x,y,age:0,released:false});
      this.onSound?.(site,'rattle');
      return;
    }
  }
}
