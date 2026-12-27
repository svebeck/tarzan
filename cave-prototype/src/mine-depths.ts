import {Material as M} from './generator.ts';
import {lowerWalk,type Crossing} from './mine-crossings.ts';

// Local coordinates run outwards from the bend, with h=0 at the cavern
// datum. The lower walk meets the entrance at h=-rise.
// Leave the lift, inner mineral pockets and guardian shells in their own lanes.
const names={
  lake:'The Sunken Reservoir',grove:'Glowcap Forest',vents:'Pitch Kilns',
  snow:'Snowblind Hollow',keep:'The Buried Keep',sand:'The Sinking Dunes',
  acid:'Vitriol Baths',caldera:'The Molten Sea',vault:'Echo Cathedral'
};
type Kind=keyof typeof names;
export const cavernRewards:Record<Kind,string>={
  lake:'Air +3 s',grove:'Fuel reserve +2 s',vents:'Drill heat −15%',
  snow:'Pick speed +10%',keep:'Pick life +20 hits',sand:'Shovel speed +15%',
  acid:'Drill life +12 blocks',caldera:'Thermo Suit +3 s',vault:'Scanner range +8 m'
};
const cycle=Object.keys(names) as Kind[];
export const bottom=-10,top=18;
export function branch(c:Crossing,center:number,surface:number,random:(stream:number)=>number,naturalLakes=true,naturalCaverns=true){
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
  const landing=surface-c.d-lowerWalk;
  const lake=kind==='lake' && naturalLakes ? {
    line:Math.floor(random(14)*7)-3,depth:6+Math.floor(random(15)*5),
    near:7+Math.floor(random(16)*3),far:width-6-Math.floor(random(17)*3),
    lean:random(18)*2-1
  } : undefined;
  const contoured=kind==='lake' ? !!lake : naturalCaverns;
  const mid=Math.floor(width/2)+(contoured ? Math.floor(random(19)*5)-2 : 0),phase=random(12)*Math.PI*2;
  const cache=lake ? lake.line+1 : kind==='keep' ? 8 : kind==='vault' ? 9 : kind==='grove' ? 5 : kind==='snow' ? 6 : 1;
  // Keep the landing, streaming bounds and cache exit in their original lanes.
  // Shift the room, its contents and its fluid surface together.
  const maxRise=Math.min(3,9-cache);
  const rise=contoured && !lake ? Math.floor(random(20)*(maxRise+4))-3 : 0;
  const floor=landing+rise;
  const pit=kind==='sand' ? {left:Math.min(x(mid-4),x(mid+4)),right:Math.max(x(mid-4),x(mid+4))+1,y:floor} : undefined;
  const left=Math.min(x(0),x(width)),right=Math.max(x(0),x(width));
  return {d:c.d,side,kind,name:names[kind],start,width,mid,phase,x,floor,landing,rise,contoured,cache,pit,lake,outlet:false,linked:false,
    mouth:c.turn+9-start,left,right,bottom:landing+bottom,top:landing+top+1};
}
export type Branch=ReturnType<typeof branch>;
// The banks join the fixed landing to the seeded waterline. Leave a
// swimmable throat beneath the fin even when the shallows are steep.
function lakeBed(b:Branch,u:number,wave:number){
  const {near,far,line,depth,lean}=b.lake!;
  if(u<near)return Math.round((line+1)*(u-3)/(near-4));
  if(u>far)return line+1;
  const reach=u<b.mid ? b.mid-near : far-b.mid;
  const distance=Math.abs(u-b.mid);
  const bowl=Math.sqrt(1-(distance/(reach+1))**2);
  const ledge=2.3*Math.max(0,1-Math.abs(u-b.mid-lean*8)/4);
  const cut=Math.round(Math.min(Math.min(depth,line-bottom-1)*bowl+wave-ledge,1.4*(reach-distance+1)));
  return Math.max(bottom+1,line-Math.max(distance<=4 ? 5 : 1,cut));
}
// Two sloped shores and a broken bottom, sampled relative to the local
// waterline. The shoulders always sit above the liquid outside the pool.
function poolBed(u:number,left:number,right:number,depth:number,wave:number){
  const bank=Math.min(u-left,right-u);
  if(bank<0)return 1;
  const bowl=Math.sin(Math.PI*(u-left+1)/(right-left+2));
  return -Math.max(1,Math.round(Math.min(1+1.6*bank,depth*bowl+wave)));
}

function cavernBed(b:Branch,u:number,wave:number){
  const {kind,mid,width:w,phase,rise,cache}=b;
  if(u<=2)return -rise;
  if(u>=w-5)return cache;
  const a=u/w,dist=Math.abs(u-mid);
  // Blend the entrance into the chamber before the first hazard.
  if(u<6){
    const bank=kind==='keep' ? 0 : 1;
    return Math.round((bank+rise)*(u-2)/3)-rise;
  }
  switch(kind){
    case 'grove':return Math.round(4*a+wave+1.4*Math.sin(u*.24+phase));
    case 'snow':return Math.round(6*a+1.6*wave+1.3*Math.cos(.32*u-phase));
    case 'keep':return u>w-12 ? 2 : u>mid+5 ? -Math.round(1.5+wave) : 0;
    case 'vents':
      if(u<=13)return poolBed(u,8,12,4,wave);
      if(u<=mid+2)return u<=16 ? 1 : Math.max(1,Math.round(1.7+wave));
      return poolBed(u,w-14,w-8,5,wave);
    case 'sand':
      if(dist<=4)return Math.max(-4,dist-6);
      return Math.max(0,Math.round(1+wave+2.6*Math.max(0,1-Math.abs(dist-9)/4)));
    case 'acid':
      if(u===mid+3)return -3;
      if(u<=mid+2)return poolBed(u,6,mid+2,5,wave);
      return poolBed(u,mid+4,w-7,4,-wave);
    case 'caldera':return poolBed(u,6,w-6,Math.min(7,8+rise),1.3*wave+1.6*Math.sin(.28*u-phase));
    case 'vault':{
      // Descend to the geode, then stair back up to the high cache.
      const climb=Math.max(0,(u-mid)/(w-5-mid));
      return Math.round(1-6*Math.sin(Math.PI*a)*Math.min(1,(u-5)/4)+cache*climb*climb+wave);
    }
    default:return 0;
  }
}

export function ground(b:Branch,u:number){
  const {kind,phase,width,mid,cache}=b;
  const wave=Math.sin(u*.39+phase)+.55*Math.cos(u*.81-phase);
  if(b.contoured && !b.lake)return Math.max(bottom+1-b.rise,cavernBed(b,u,wave));
  if(u<4)return 0;
  if(u>=width-5)return cache;
  if(b.lake)return lakeBed(b,u,wave);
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
function lakeRoof(b:Branch,u:number){
  const {line,lean}=b.lake!;
  const left=u<b.mid;
  const span=left ? b.mid : b.width-b.mid;
  const arc=Math.sin(Math.PI*Math.abs(u-b.mid)/span);
  const crest=8+(left ? 4 : -4)*lean;
  const ripple=1.6*Math.sin(.53*u+b.phase)+Math.cos(1.16*u-b.phase);
  return line+6+crest*arc+ripple;
}
function capHeight(b:Branch,u:number){
  return b.contoured ? 7+Math.round(2*Math.sin(Math.floor(u/13)+b.phase)) : 7;
}
function cavernRoof(b:Branch,u:number,floor:number){
  const {kind,phase,mid,width:w}=b;
  const dist=Math.abs(u-mid);
  const dome=Math.max(0,1-(dist/(.5*w))**2);
  const ripple=Math.sin(u*.51+phase)+.7*Math.sin(u*1.12-phase);
  const arch=Math.abs(Math.sin(.21*u+phase));
  const ridge=Math.max(0,Math.cos(.64*u-phase))**4;
  switch(kind){
    case 'grove':return Math.max(capHeight(b,u)+4,6+7*dome+2*ripple+3*arch);
    case 'snow':return Math.max(floor+6,floor+4+4*arch+ripple,u>=w-8 ? 10 : 0);
    case 'sand':return 5+7*dome+2*ripple-3*ridge;
    case 'vents':return Math.max(u>=7 && u<=13 ? 10 : 6,6+6*arch+ripple);
    case 'acid':return Math.max(8,7+5*arch+3*dome+1.5*ripple);
    case 'caldera':return Math.max(8,7+9*dome+2*ripple-4*ridge);
    case 'vault':return Math.max(12,floor+7,6+12*dome+ripple-3*ridge);
    case 'keep':{
      const bay=Math.abs(u%7-3);
      return u<5 ? 7+u : 12+Number(u>=mid-2)*4-Math.floor(bay*bay/3);
    }
    case 'lake':return lakeRoof(b,u);
  }
}

function originalRoof(b:Branch,u:number,floor:number,wave:number){
  const arc=Math.sin(Math.PI*u/b.width);
  switch(b.kind){
    case 'keep':return 13-Math.max(0,2-Math.abs(u%9-4));
    case 'snow':return floor+4+2*Math.cos(u*.3+b.phase)+wave;
    case 'sand':return 5+6*arc*arc+wave;
    case 'vault':return 5+12*Math.sqrt(arc)+wave;
    case 'grove':return 8+5*arc+2*Math.sin(u*.32+b.phase)+wave;
    case 'vents':return 7+5*Math.abs(Math.sin(u*.2))+wave;
    default:return 5+11*arc+wave;
  }
}
export function caps(b:Branch){
  const plants=[];
  if(b.kind==='grove')for(let u=3;u<b.width-4;u++){
    if((u+Math.floor(b.phase))%5===0)continue;
    const size=u%6===0 ? 3.8 : u%3===0 ? 1.65 : .85;
    // Two violet colonies with a clean pocket in between and space to
    // climb over them. Keep the entrance, cache and timber supports clear.
    const toxic=(Math.abs(u-11)<=1 || Math.abs(u-b.width+11)<=1) && u%13!==6;
    plants.push({x:b.x(u)+.5,y:b.floor+ground(b,u),size:toxic ? 1.65 : size,toxic});
  }
  return plants;
}

// One final sample per tile, even for overhangs. This also supplies a
// deterministic baseline for saving just the changes made by fluid reactions.
export function carveBranch(b:Branch,put:(x:number,y:number,m:number,gold:number,water:number,lava:number,acid:number)=>void){
  const {width:w,kind:k,mid,phase}=b;
  for(let u=b.mouth;u<=w;u++){
    const x=b.x(u),rim=Math.min(u,w-u),floor=ground(b,u);
    const wave=Math.sin(u*.51+phase)+.7*Math.sin(u*1.12-phase);
    const ceiling=top-b.rise,base=bottom-b.rise;
    const crown=u<0 ? 0 : b.contoured ? cavernRoof(b,u,floor) : originalRoof(b,u,floor,wave);
    const roof=u<0 ? 3-b.rise : b.outlet && u===w ? b.cache+3 :
      !b.contoured && k==='keep' ? crown : Math.min(ceiling,Math.max(5,Math.round(crown),floor+4));
    // Line only the hollow itself. Follow the lower neighbour at a step
    // so the protective layer stays connected under both sloping banks.
    const lining=b.contoured && u>=0 ? Math.max(base,floor-3) : base;
    const low=u<0 ? -1-b.rise : b.contoured ? Math.max(base,Math.min(lining,ground(b,u-1)-3,ground(b,u+1)-3)) : base;
    for(let h=low;h<=Math.min(ceiling,roof+1);h++){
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
          if(h<=lining || (!b.contoured && (u===0 || u===w)) || (u===w-3 && h===b.cache-1))m=M.Bedrock;
          if(h===floor-2 && Math.abs(mid-u)<=1 && m!==M.Bedrock)gold=b.d<200 ? 10 : 16;
        }
      }else if(u>=0){
        if(b.lake){
          const {line,lean}=b.lake;
          const rise=h-line,fin=Math.abs(u-mid-lean*Math.max(0,rise)*.28);
          if(u>=b.lake.near && u<=b.lake.far && rise<=0)water=rise===0 ? .68 : 1;
          // A tapered tip keeps both underwater faces free of snagging ledges.
          if(rise>=-2 && fin<=.6+(rise+2)*.42)m=M.Stone;
        }else if(k==='lake'){
          if(floor<0 && h<=0)water=h===0 ? .68 : 1;
          // A hanging fin hides a submerged vein on the far side.
          const fin=Math.abs(u-mid);
          if(fin<=2+Math.floor(Math.max(0,h)/5) && h>=-2+Math.floor(fin*.8)){m=M.Stone;water=0;}
          if(Math.abs(Math.abs(u-mid)-7)<=1 && h===1)m=M.Wood;
        }else if(k==='grove'){
          // Rooted shelves shelter pockets of soft, valuable soil.
          const shelf=Math.abs(u%13-6);
          const cap=capHeight(b,u);
          if(rim>5 && shelf<=3 && (h===cap-Math.floor(shelf/3) ||
            b.contoured && shelf<=2 && h===cap-1))m=M.Dirt;
          if(shelf===0 && h<cap && rim>=(b.contoured ? 6 : 7))m=M.Wood;
          if(m===M.Dirt && shelf===1)gold=9;
        }else if(k==='vents'){
          if(u>=6 && floor<0 && h<=0)lava=h===0 ? .65 : 1;
          // Mine the clay stopper to drain water onto the first pool.
          if(u>=8 && u<=12 && h>=4 && h<=7){
            if(u===8 || u===12 || h===4)m=h===4 && u===10?M.Clay:M.Obsidian;
            else water=h===7?.65:1;
          }
          if(b.contoured && h>=8 && (u===8 || u===12))m=M.Obsidian;
        }else if(k==='sand' || k==='snow'){
          const drift=k==='snow' ? M.Snow:M.Sand;
          if(k==='snow'){
            // Avalanche plugs fill two low passes, with a high opening in between.
            const apron=b.contoured ? Math.max(0,3-(h-floor)) : 0;
            if(u>=5 && u<=8+apron || Math.abs(u-mid-3)<=3+apron)m=drift;
            else if(rim>=6 && h>=roof-1)m=M.Ice;
          }else{
            const dune=Math.min(Math.abs(u-8),Math.abs(u-w+9));
            if(dune<4 && h<7-dune+(b.contoured ? Math.round(wave) : 0))m=drift;
            if(b.contoured){
              if(Math.abs(u-mid)<3 && h>=roof-3+Math.abs(u-mid))m=M.Stone;
            }else if(Math.abs(u-mid)<3 && h===6)m=M.Stone;
          }
        }else if(k==='acid'){
          // A thin bank of loose gravel separates the baths from fresh
          // water. Shovel through from the clean side to drain and dilute.
          if(u>=6 && floor<0 && h<=0){
            water=h===0 ? .6 : 1;
            if(u<=mid+2)acid=water;
          }
          if(u===mid+3 && h<=2)m=M.Gravel;
          if(u>mid+3 && u<w-6 && h>=1 && h<3)water=h===1 ? 1 : .6;
          if(u===w-6 && h<3)m=M.Stone;
          if(b.contoured){
            // Glass outcrops grow up from the bed. Keep the gravel dam
            // and the small dilution pool on its far side clear.
            const stem=7*Math.round(u/7),lip=2+Math.round(Math.sin(stem+phase));
            if(stem>=7 && stem<=mid-2 && (u===stem && h<=lip || Math.abs(u-stem)===1 && h===lip))m=M.Glass;
          }else if(rim>6 && (u+1)%7<3 && h===2+Math.floor(u/7)%3)m=M.Glass;
          if(Math.abs(u-mid)<=1 && h===-3)m=M.Clay;
        }else if(k==='caldera'){
          if((!b.contoured || u>=6) && floor<0 && h<=0)lava=h===0 ? .62 : 1;
          const crest=b.contoured ? 3+Math.round(1.4*Math.sin(u*.33+phase)) : 2+Math.floor(u/9)%3;
          if(rim>=7 && (u+2)%9<3 && h<crest){m=M.Obsidian;lava=0;}
        }else if(k==='vault'){
          if(b.contoured){
            const spire=Math.abs(u%8-3),tooth=Math.abs(u%9-5);
            if(rim>5 && (spire<=1 && h<Math.min(7,floor+5+Math.round(wave)-2*spire) ||
              tooth<=2 && h>=Math.max(roof-5+2*tooth,10,ground(b,u+2)+3)))m=M.Crystal;
          }else{
            if(u%7<3 && h===Math.min(9,Math.floor(u/4)) && rim>4)m=M.Crystal;
            if(rim>5 && u%9===4 && h>roof-5)m=M.Crystal;
          }
        }else if(k==='keep'){
          // Stagger the stairs, upper galleries and vaulted cells.
          if(u>=5 && u<=13 && (b.contoured ? h<=Math.floor((u-5)/2) : h===Math.floor((u-5)/2)) ||
            u>=13 && u<=mid+2 && h===4 || u>=mid && u<w-5 && h===7 ||
            u===mid+4 && h<5 || u===w-9 && h>=8 && h<10)m=M.Foundation;
        }
      }
      if(!b.contoured && (u===0 || u===w-1 || u===w) && h<0)m=M.Bedrock;
      // Veins stay in optional rooms, away from the lift and return gallery.
      // The kilns hide ore under oil. Later seams follow stairs and a rock shelf.
      if((k==='vents' && u===mid && h===floor-2) ||
         (k==='keep' && (u===15 || u===16) && h===4) ||
         (k==='vault' && Math.abs(mid-u)<=1 && h===floor-1)){
        m=M.Uraninite;gold=32;
      }
      if(m)water=lava=acid=0;
      if(u===w && h>=b.cache && h<=b.cache+2){
        if(b.outlet)m=M.Air;
        else{
          if(b.linked)m=M.Clay;
          gold=b.d<200 ? 12 : 20;
        }
      }
      put(x,b.floor+h,m,gold,water,lava,acid);
    }
  }
}
