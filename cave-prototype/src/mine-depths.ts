import {Material as M} from './generator.ts';
import {lowerWalk,type Crossing} from './mine-crossings.ts';

// Local coordinates run outwards from the bend, with h=0 at the lower walk.
// Leave the lift, inner mineral pockets and guardian shells in their own lanes.
const names={
  lake:'The Sunken Reservoir',grove:'Glowcap Forest',vents:'Pitch Kilns',
  snow:'Snowblind Hollow',keep:'The Buried Keep',sand:'The Sinking Dunes',
  acid:'Vitriol Baths',caldera:'The Molten Sea',vault:'Echo Cathedral'
};
type Kind=keyof typeof names;
const cycle=Object.keys(names) as Kind[];
export const bottom=-10,top=18;
export function branch(c:Crossing,center:number,surface:number,random:(stream:number)=>number){
  const n=c.index-1,round=Math.floor(n/cycle.length);
  // Every cycle visits the entire set. Delay the big lava lake until the
  // player has seen the small vents. Later cycles shuffle without replacement.
  const order=cycle.slice();
  if(!round){
    if(random(0)<.5)[order[3],order[5]]=[order[5],order[3]];
  }else{
    for(let i=order.length-1;i>0;i--){
      const k=Math.floor(random(i)*(i+1));
      [order[k],order[i]]=[order[i],order[k]];
    }
    if(order[0]==='vault')[order[0],order[1]]=[order[1],order[0]];
  }
  const kind=order[n%cycle.length],side=c.side;
  const start=Math.max(36,c.turn+12),width=38+Math.floor(random(13)*12);
  const x=(u:number)=>center+side*(start+u);
  const floor=surface-c.d-lowerWalk;
  const mid=Math.floor(width/2),phase=random(12)*Math.PI*2;
  const cache=kind==='keep' ? 8 : kind==='vault' ? 9 : kind==='grove' ? 5 : kind==='snow' ? 6 : 1;
  const pit=kind==='sand' ? {left:Math.min(x(mid-4),x(mid+4)),right:Math.max(x(mid-4),x(mid+4))+1,y:floor} : undefined;
  const left=Math.min(x(0),x(width)),right=Math.max(x(0),x(width));
  return {d:c.d,side,kind,name:names[kind],start,width,mid,phase,x,floor,cache,pit,
    mouth:c.turn+9-start,left,right,bottom:floor+bottom,top:floor+top+1};
}
export type Branch=ReturnType<typeof branch>;
export function ground(b:Branch,u:number){
  const {kind,phase,width,mid,cache}=b;
  if(u<4)return 0;
  if(u>=width-5)return cache;
  const wave=Math.sin(u*.39+phase)+.55*Math.cos(u*.81-phase);
  switch(kind){
    case 'grove':return Math.round(4*u/width+1.6*wave);
    case 'vault':return Math.round(-5+wave);
    case 'snow':return Math.round(wave+6*u/width);
    case 'sand':return Math.abs(u-mid)<=4 ? -4 : Math.max(0,Math.round(1+wave));
    case 'keep':return u>width-12 ? 2 : 0;
    case 'vents':return u>=8 && u<13 || u>=width-14 && u<width-7 ? -3 : 1;
    case 'acid':return u>=6 && u<=width-7 ? -4 : 1;
    default:return u>=5 && u<width-5 ? -Math.round(3+4*Math.sin(Math.PI*u/width)+wave) : 1;
  }
}
export function caps(b:Branch){
  const plants=[];
  if(b.kind==='grove')for(let u=3;u<b.width-4;u++){
    if((u+Math.floor(b.phase))%5===0)continue;
    const size=u%6===0 ? 3.8 : u%3===0 ? 1.65 : .85;
    plants.push({x:b.x(u)+.5,y:b.floor+ground(b,u),size});
  }
  return plants;
}

// One final sample per tile, even for overhangs. This also supplies a
// deterministic baseline for saving just the changes made by fluid reactions.
export function carveBranch(b:Branch,put:(x:number,y:number,m:number,gold:number,water:number,lava:number,acid:number)=>void){
  const {width:w,kind:k,mid,phase}=b;
  for(let u=b.mouth;u<=w;u++){
    const x=b.x(u),rim=Math.min(u,w-u),floor=ground(b,u);
    const arc=Math.sin(Math.PI*Math.max(0,u)/w);
    const wave=Math.sin(u*.51+phase)+.7*Math.sin(u*1.12-phase);
    const crown=k==='snow' ? floor+4+2*Math.cos(u*.3+phase) :
      k==='sand' ? 5+6*arc*arc :
      k==='vault' ? 5+12*Math.sqrt(arc) :
      k==='grove' ? 8+5*arc+2*Math.sin(u*.32+phase) :
      k==='vents' ? 7+5*Math.abs(Math.sin(u*.2)) : 5+11*arc;
    const roof=u<0 ? 3 : k==='keep' ? 13-Math.max(0,2-Math.abs(u%9-4)) :
      Math.min(top,Math.max(5,Math.round(crown+wave),floor+4));
    const low=u<0 ? -1 : bottom;
    for(let h=low;h<=Math.min(top,roof+1);h++){
      let m:number=M.Air,gold=0,water=0,lava=0,acid=0;
      const wall=u===w || h>=roof || h<floor;
      if(wall){
        m=k==='keep'?M.Foundation:k==='snow'?M.Ice:k==='grove'?M.Dirt:
          k==='vents'||k==='caldera'?M.Obsidian:k==='sand'?M.Clay:M.Stone;
        if(h<floor && u>=0){
          if(k==='snow' && h>=floor-3 && u%9<7)m=M.Snow;
          if(k==='sand' && floor>=0 && h>=floor-4)m=M.Sand;
          if(k==='grove' && h<floor-2)m=M.Stone;
          if(k==='vents' && floor>0 && h===floor-1 && u>=14 && u<=mid+2)m=M.OilShale;
          if(k==='vents' && u===w-15 && h>=-2)m=M.Sand;
          if(h===bottom || u===0 || u===w || u===w-3 && h===b.cache-1)m=M.Bedrock;
          if(h===floor-2 && Math.abs(mid-u)<=1 && m!==M.Bedrock)gold=b.d<200 ? 10 : 16;
        }
      }else if(u>=0){
        if(k==='lake'){
          if(floor<0 && h<=0)water=h===0 ? .68 : 1;
          // A hanging fin hides a submerged vein on the far side.
          const fin=Math.abs(u-mid);
          if(fin<=2+Math.floor(Math.max(0,h)/5) && h>=-2+Math.floor(fin*.8)){m=M.Stone;water=0;}
          if(Math.abs(Math.abs(u-mid)-7)<=1 && h===1)m=M.Wood;
        }else if(k==='grove'){
          // Rooted shelves shelter pockets of soft, valuable soil.
          const shelf=Math.abs(u%13-6);
          if(rim>5 && shelf<=3 && h===7-Math.floor(shelf/3))m=M.Dirt;
          if(shelf===0 && h<7 && rim>6)m=M.Wood;
          if(m===M.Dirt && shelf===1)gold=9;
        }else if(k==='vents'){
          if(floor<0 && h<=0)lava=h===0 ? .65 : 1;
          // Mine the clay stopper to drain water onto the first pool.
          if(u>=8 && u<=12 && h>=4 && h<=7){
            if(u===8 || u===12 || h===4)m=h===4 && u===10?M.Clay:M.Obsidian;
            else water=h===7?.65:1;
          }
        }else if(k==='sand' || k==='snow'){
          const drift=k==='snow' ? M.Snow:M.Sand;
          if(k==='snow'){
            // Avalanche plugs fill two low passes, with a high opening in between.
            if(u>=5 && u<=8 || Math.abs(u-mid-3)<=3)m=drift;
            else if(rim>=6 && h>=roof-1)m=M.Ice;
          }else{
            const dune=Math.min(Math.abs(u-8),Math.abs(u-w+9));
            if(dune<4 && h<7-dune)m=drift;
            if(Math.abs(u-mid)<3 && h===6)m=M.Stone;
          }
        }else if(k==='acid'){
          // A thin bank of loose gravel separates the baths from fresh
          // water. Shovel through from the clean side to drain and dilute.
          if(floor<0 && h<=0){
            water=h===0 ? .6 : 1;
            if(u<=mid+2)acid=water;
          }
          if(u===mid+3 && h<=2)m=M.Gravel;
          if(u>mid+3 && u<w-6 && h>=1 && h<3)water=h===1 ? 1 : .6;
          if(u===w-6 && h<3)m=M.Stone;
          if(rim>6 && (u+1)%7<3 && h===2+Math.floor(u/7)%3)m=M.Glass;
          if(Math.abs(u-mid)<=1 && h===-3)m=M.Clay;
        }else if(k==='caldera'){
          if(floor<0 && h<=0)lava=h===0 ? .62 : 1;
          if(rim>=7 && (u+2)%9<3 && h<2+Math.floor(u/9)%3){m=M.Obsidian;lava=0;}
        }else if(k==='vault'){
          if(u%7<3 && h===Math.min(9,Math.floor(u/4)) && rim>4)m=M.Crystal;
          if(rim>5 && u%9===4 && h>roof-5)m=M.Crystal;
        }else if(k==='keep'){
          // Stagger the stairs, upper galleries and vaulted cells.
          if(u>=5 && u<=13 && h===Math.floor((u-5)/2) ||
            u>=13 && u<=mid+2 && h===4 || u>=mid && u<w-5 && h===7 ||
            u===mid+4 && h<5 || u===w-9 && h>=8 && h<10)m=M.Foundation;
        }
      }
      if(u>=0 && u<w && (u===0 || u===w-1) && h<0)m=M.Bedrock;
      if(u===w && h<0)m=M.Bedrock;
      if(m)water=lava=acid=0;
      if(u===w && h>=b.cache && h<=b.cache+2)gold=b.d<200 ? 12 : 20;
      put(x,b.floor+h,m,gold,water,lava,acid);
    }
  }
}
