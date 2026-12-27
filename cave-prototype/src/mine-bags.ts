import type {Cave} from './cave.ts';
import type {Game} from './game.ts';

export const bagPixels=[
  '....kkk..kkk....',
  '...kgyckkygck...',
  '...kByggggBbk...',
  '....kBcccBbk....',
  '.....kyyyykkk...',
  '....kggcggBBgk..',
  '...kyggcccBbkk..',
  '..kygcyyyyccbk..',
  '.kygcywwygycBbk.',
  '.kgcByygygycBbk.',
  'kygcBygggBycBbvk',
  'kgcBBygcgByBBbvk',
  'kcBBbByggyBbbvvk',
  'kBBbbbBBBBbbvvvk',
  '.kbbvvvvvvvvvvk.',
  '..kkkkkkkkkkkk..'
];

// Store the depth of the supporting floor, independent of the loaded strip.
export type GoldBag={x:number;depth:number;gold:number};

export function safeFooting(cave:Cave,x:number,y:number){
  const {width:w,height,solid,water,lava}=cave;
  if(x<1 || x>=w-1 || y<1 || y+1>=height)return false;
  const i=Math.floor(x)+y*w;
  return !!solid[i-w] && !solid[i] && !solid[i+w] && water[i]<.1 && water[i+w]<.1 &&
    !lava[i] && !lava[i+w] && !lava[i-1] && !lava[i+1];
}

// Flood through connected spaces tall enough for the miner. A geometric
// nearest-floor search can strand the bag on the other side of a stone wall.
export function bagSite(game:Game,origin:{x:number;y:number}){
  const {cave,monsters}=game,mine=game.goldshaft!;
  const {solid,width:w,height}=cave;
  const start=Math.floor(origin.x)+Math.max(1,Math.min(height-2,Math.floor(origin.y)))*w;
  const seen=new Set([start]),queue=[start];
  const threats=monsters.filter(m=>m.hearts>0);
  for(let n=0;n<queue.length;n++){
    const i=queue[n],x=i%w+.5,y=Math.floor(i/w);
    const pit=mine.branchAt({x,y})?.pit;
    if(!(pit && x>=pit.left && x<pit.right && y<pit.y) && safeFooting(cave,x,y) && !threats.some(m=>
      Math.hypot(m.x-x,m.y-y)<2.5 || m.boss && mine.fighting(m,{x,y:y+.8}))){
      return {x,depth:mine.surface-y};
    }
    if(Math.hypot(x-origin.x,y-origin.y)>32)continue;
    for(const j of [i+w,i-1,i+1,i-w]){
      if(j<w || j>=solid.length-w || seen.has(j) || solid[j] || solid[j+w])continue;
      seen.add(j);
      queue.push(j);
    }
  }
}
