import type {Game} from './game.ts';
import {cableY} from './woodlands.ts';

export type EscapeActor={
  x:number;y:number;motion:'walk'|'climb'|'cable'|'deck'|'jump'|'idle'|'swim';
  scale?:number;tilt?:number;finished?:boolean;face?:number;
};
export type EscapeView={x:number;y:number;halfWidth:number;halfHeight:number};
export const escapeKinds=['bridge','boat','sled','briars','sneeze','pool','pipes'] as const;
export type EscapeKind=typeof escapeKinds[number];

const range=(t:number)=>Math.max(0,Math.min(1,t));
const offsets=[2.6,.6,1.55,-.75,-1.55,-2.35];

export function bridgePosition(game:Game,seconds:number,index:number):EscapeActor {
  const ladder=game.ladders.find(ladder=>ladder.bottom===43 && ladder.top===48)!;
  const cable=game.ziplines[1];
  const x=43.9-index*1.12;
  let t=Math.max(0,seconds-.18-index*.15);
  const walk=(ladder.x-x)/5.2;
  const stumble=index===5 ? Math.sin(Math.PI*range((t-.3)/.55))*.7 : 0;
  if(t<walk) return {x:x+t*5.2,y:ladder.bottom,motion:t>0?'walk':'idle',tilt:stumble};
  t-=walk;
  const climb=(ladder.top-ladder.bottom)/4.6;
  if(t<climb) return {x:ladder.x,y:ladder.bottom+t*4.6,motion:'climb'};
  t-=climb;
  const deck=(cable.left-ladder.x)/5.2;
  if(t<deck){
    const along=ladder.x+t*5.2;
    return {x:along,y:ladder.top,motion:along<48.25?'climb':'walk'};
  }
  t-=deck;
  const launch=cable.signalX!;
  const ride=(launch-cable.left)/7.6;
  if(t<ride) {
    const along=cable.left+t*7.6;
    const lift=range(t/.24);
    const from=ladder.top+(44-ladder.top)*t/ride;
    return {x:along,y:from+(cableY(cable,along)-2.5-from)*lift,motion:'cable'};
  }
  t-=ride;
  // Show the player where to leave the line and land beside the winch.
  const touchdown=66.5,flight=.82;
  if(t<flight){
    const u=t/flight;
    return {x:launch+(touchdown-launch)*u,y:44+(cableY(cable,launch)-2.5-44)*(1-u)+9*u*(1-u),motion:'jump'};
  }
  const end=73.15-index*.82,along=touchdown+(t-flight)*4.3;
  return {x:Math.min(along,end),y:44,motion:along<end?'walk':'idle',finished:along>=end};
}

export function boatPosition(game:Game,ashore:number,index:number):EscapeActor {
  const island=game.island!,raft=island.escapeRaft!;
  const offset=offsets[index];
  const onDeck=raft.y+offset*Math.sin(island.escapeTilt);
  const t=ashore-index*.32;
  if(!island.escapeMoored || t<=0) return {x:raft.x+offset,y:onDeck,motion:'deck',tilt:island.escapeTilt};
  const bow=raft.x+2.7;
  const walk=(2.7-offset)/5.5;
  if(t<walk) return {x:raft.x+offset+t*5.5,y:onDeck,motion:'walk'};
  const jump=range((t-walk)/1.08);
  if(jump<1) return {x:bow+(83-bow)*jump,
    y:onDeck+(27-onDeck)*jump+2.25*Math.sin(Math.PI*jump),motion:'jump'};
  const shore=t-walk-1.08;
  const x=Math.min(92,83+shore*5.5);
  const warp=range((shore-(92-83)/5.5)/.43);
  return {x,y:27+warp*.45,motion:'walk',scale:1-warp,finished:warp===1};
}

export function escapeInView(actor:EscapeActor,view:EscapeView) {
  return Math.abs(actor.x-view.x)<view.halfWidth+1.3 &&
    actor.y<view.y+view.halfHeight+.35 && actor.y+2.4>view.y-view.halfHeight;
}

export const sphinxScene={portal:92.5,floor:30,pan:.34,back:1.5,end:1.83};

type Waypoint=readonly [x:number,y:number,seconds:number,motion?:EscapeActor['motion']];

function route(t:number,path:readonly Waypoint[],portal=false,warpSeconds=.45):EscapeActor {
  const first=path[0];
  if(t<0)return {x:first[0],y:first[1],motion:'idle',face:Math.sign(path[1][0]-first[0])||1};
  for(let i=0;i<path.length-1;i++){
    const [x,y,duration,motion='walk']=path[i],[toX,toY]=path[i+1];
    if(t<duration){
      const progress=t/duration;
      const rise=motion==='jump' ? Math.sin(Math.PI*progress)*1.3 : 0;
      return {x:x+(toX-x)*progress,y:y+(toY-y)*progress+rise,motion,face:Math.sign(toX-x)||1};
    }
    t-=duration;
  }
  const [x,y]=path[path.length-1];
  const warp=portal ? range(t/warpSeconds) : 1;
  return {x,y:y+(portal ? warp*.45 : 0),motion:'idle',face:Math.sign(x-path[path.length-2][0])||1,
    scale:portal ? 1-warp : 1,finished:warp===1};
}

export function terrainEscape(kind:Exclude<EscapeKind,'bridge'|'boat'>,game:Game,time:number,ashore:number,i:number):EscapeActor {
  const stagger=time-i*.29;
  switch(kind) {
    case 'sled': {
      const sled=game.storySled!;
      const x=offsets[i]*.7;
      const y=sled.y+x*Math.sin(sled.angle);
      if(!sled.parked || ashore<i*.23)return {x:sled.x+x,y,motion:'deck',tilt:sled.angle};
      return route(ashore-i*.23,[
        [sled.x+x,y,.54,'jump'],[31.1,25,.75,'swim'],[34,24.6,2.1,'swim'],
        [44.8,24.6,.62,'jump'],[47,25,1.5],[53.6+(5-i)*.8,25,0],
      ]);
    }
    case 'briars': {
      const raft=game.river!.escapeRaft!;
      const x=offsets[i];
      if(ashore<i*.26 || !ashore)return {x:raft.x+x,y:raft.y,motion:'deck',face:i===2 || i===0 ? -1 : 1};
      return route(ashore-i*.26,[
        [raft.x+x,raft.y,.95,'jump'],[74.2,26,1.4],[81,26,0],
      ],true);
    }
    case 'sneeze': {
      const {portal,floor}=sphinxScene;
      const gap=4.2+i*1.14;
      const actor=route(time-.28-i*.025,[[portal-gap,floor,gap/11.5],[portal,floor,0]],true,.22);
      if(i===3)actor.tilt=-.33*Math.sin(Math.PI*range((time-.12)/.35));
      return actor;
    }
    case 'pool': {
      const x=69.6-i*.94;
      // The party is already ashore. They clear the oil and slip into the next spring.
      return route(stagger-.12,[
        [x,26,(73.3-x)/7.4],[73.3,26,1.15,'jump'],[82.1,26,.34],
        [84,25.5,.82,'swim'],[88-i*.34,24,0],
      ]);
    }
    case 'pipes': {
      const x=79.8+i*.85;
      return route(stagger-2.05,[[x,27,(x-65)/5.5],[64-i*.8,27,0]]);
    }
  }
}
