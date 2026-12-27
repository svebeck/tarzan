import {Material as M} from './generator.ts';
import type {Fault} from './mine-faults.ts';
import type {MinePools} from './mine-pools.ts';

const sites=[
  {kind:'mine',name:'Abandoned Mineshaft',hint:'The old haul road continues below the lift.',reward:'Repair kit',service:'Hoist chain'},
  {kind:'forge',name:'Dwarven Forge',hint:'Cross the furnaces to the smith’s anvil.',reward:'Tool overhaul',service:'Repairs & kits'},
  {kind:'temple',name:'Sunken Temple',hint:'There’s air above the middle arch.',reward:'Temple gold',service:'Healing spring'}
] as const;

// The first three sites teach the routes in order. Later faults can have
// an empty flank, or a ruin with a different span, drop and approach.
export function ruin(f:Fault,index:number,surface:number,pools:MinePools,roll:(stream:number)=>number){
  if(index<3 || index>7 && roll(0)<.24)return;
  const site=sites[index<=7 ? (index-3)/2 : Math.floor(roll(1)*sites.length)];
  const step=site.kind==='forge' && roll(2)<.5 ? 21 : 12;
  const landing=surface-f.d-step,side=-f.side;
  const x=(u:number)=>f.x(-f.dry-10-u);
  const width=32+Math.floor(roll(3)*10);
  // Leave two columns to surface beyond the second lintel, even in
  // the shortest temple with the deepest swim channel.
  const axis=Math.floor(width/2)+Math.floor(roll(4)*5)-2;
  const mid=site.kind==='temple' ? Math.min(axis,width-16) : axis;
  const drop=8+Math.floor(roll(5)*4);
  const cache=site.kind==='mine' ? -drop : site.kind==='forge' ? 2 : -5;
  const left=Math.min(x(-1),x(width)),right=Math.max(x(-1),x(width));
  const flow={left:left-1,right:right+1,bottom:landing-(step===21?9:17),top:landing+10,pools};
  const hoist={x:x(mid)+.5,bottom:landing-drop,top:landing+2.5};
  const station={x:x(width-3)+.5,y:landing+cache};
  return {...site,id:'ruin/'+f.d,d:f.d,x,side,step,landing,width,mid,drop,cache,flow,hoist,station};
}
export type Ruin=NonNullable<ReturnType<typeof ruin>>;

type Paint=(x:number,y:number,rock:number,gold?:number,water?:number,lava?:number)=>void;

// u points away from the dry stairs, h is the height above the landing.
// Only the little chest plinth is permanent. The room shell, bypasses
// and the tank beds all participate in ordinary digging and runoff.
export function carveRuin(r:Ruin,paint:Paint){
  const {x,landing,width:w,mid:m,drop}=r;
  function put(u:number,h:number,rock:number,gold=0,wet=0,hot=0){
    paint(x(u),landing+h,rock,gold,wet,hot);
  }
  for(let u=-4;u<=0;u++){
    put(u,-1,M.Stone);
    for(let h=0;h<4;h++)put(u,h,M.Air);
    put(u,4,M.Stone);
  }
  if(r.kind==='mine'){
    // Two galleries joined by the broken hoist. A clay collapse at the
    // far end hides a second descent directly above the tool locker.
    for(let u=1;u<=w;u++){
      const shaft=Math.abs(u-m)<=3;
      const roof=shaft ? 7 : u>=w-8 ? 4 : 5;
      for(let h=-drop-2;h<=roof+1;h++){
        const wall=u===w || h>roof || h<-drop-1;
        if(wall)put(u,h,M.Stone);
        else if(h===roof || h===-drop-1)put(u,h,shaft ? M.Wood : M.Stone);
        else if(h>=0 || shaft)put(u,h,M.Air);
        else if(h===-1 || h===-drop+5)put(u,h,u===w-4 || u===w-5 ? M.Clay : Math.abs(u-m)<=5 ? M.Wood : M.Stone);
        else if(h>-drop+5)put(u,h,u===w-4 || u===w-5 ? M.Clay : M.Stone,h===-2 && u===w-4 ? 12 : 0);
        else put(u,h,M.Air);
      }
    }
    // The lower haul road meets the next switchback behind a cave-in.
    // Cutting the soft wall from either side makes a second entrance.
    for(let u=-4;u<=2;u++){
      const floor=-9+Math.round((9-drop)*Math.max(0,u)/2);
      put(u,floor-1,M.Wood);
      for(let j=0;j<4;j++)put(u,floor+j,u===0 || u===-1 ? M.Clay : M.Air,u===0 && j===1 ? 8 : 0);
      put(u,floor+4,M.Wood);
    }
    for(let i=0;i<2;i++){
      put(m-3+i,-4,M.Wood);
      put(m+3-i,Math.max(-7,3-drop),M.Wood);
    }
    for(let i=0;i<5;i++)put(w-9+i,0,M.Gravel,i===2?10:0);
    for(let i=0;i<3;i++)put(w-8+i,1,M.Gravel);
  }else if(r.kind==='forge'){
    // Two fire pits heat the press through the masonry.
    // Crossing on the masonry piers avoids any need for heat protection.
    for(let u=1;u<=w;u++){
      const pier=Math.abs(u-m)<=3;
      const lip=u<=5 || u>=w-7;
      const roof=pier ? 9 : 6+Math.round(Math.cos(u*.6));
      const floor=u>=w-7 ? 2 : 0;
      for(let h=-7;h<=roof;h++){
        if(u===w || h===roof || h===-7)put(u,h,M.Stone);
        else if(lip || u===m || pier && h>=-3)
          put(u,h,h>=floor ? M.Air : pier && h===-1 ? M.Obsidian : M.Foundation);
        else put(u,h,M.Air,0,0,h<-2?1:h===-2?.6:0);
      }
    }
    for(const [u,y] of [[Math.floor((5+m)/2),2],[Math.ceil((m+w-7)/2),1]]){
      for(let i=-1;i<=1;i++)put(u+i,y-1,M.Obsidian);
      for(let h=-6;h<y-1;h++)put(u,h,M.Foundation);
    }
    put(w-6,1,M.Obsidian,38);
    put(w-1,3,M.Obsidian,38);
  }else{
    // Dive beneath two buried lintels. A dry dome separates the dives.
    // The clay floor in the middle can be opened into a lower crypt.
    for(let u=1;u<=w;u++){
      const bank=u<=4,altar=u>=w-6;
      const arch=Math.min(Math.abs(u-(m-6)),Math.abs(u-(m+6)));
      const roof=arch<=1 ? -drop+4 : 6-Math.max(0,4-arch);
      const drain=u===m || u===m-1;
      const floor=bank ? 0 : altar ? -5 : drain ? -drop-1 : -drop+Math.round(Math.sin(u*.75));
      for(let h=-16;h<=7;h++){
        if(u===w || h>=roof)put(u,h,h===roof || arch<=1 ? M.Foundation : M.Stone);
        else if(h>=floor)put(u,h,M.Air,0,h<-1?1:h===-1?.6:0);
        else if(u>=5 && u<w-5 && h<-drop-2 && h>-16)put(u,h,M.Air);
        else if(drain && h===-drop-2)put(u,h,M.Clay);
        else put(u,h,h===floor-1 ? M.Foundation : M.Stone);
      }
    }
    put(m-3,-16,M.Crystal,30);
    put(w-2,-6,M.Crystal,30);
  }
  put(w-3,r.cache-1,M.Bedrock);
}
