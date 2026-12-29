import type * as T from 'three';
import { Material, WIDTH } from './generator.ts';
import { ART_PIXELS } from './render-scale.ts';
import { binding, lashing, timberPost } from './timber-art.ts';
import { submergedPile } from './lagoon.ts';
import { LAGOON_Y } from './environments.ts';
import { panel } from './woodland-art.ts';

type Anchors={group:T.Object3D;cell:number}[];

// Only put piles beneath solid decks. The braces sit in the background so
// the swimming lane and the edges of moving platforms stay clear.
function pierSupports(root:T.Group,solid:Uint8Array,anchors:Anchors,left:number,right:number,top:number){
  const count=Math.max(2,Math.ceil((right-left-2)/6)+1);
  for(let i=0;i<count;i++){
    const x=left+Math.round((right-left-1)*i/(count-1));
    let beam=top;
    while(beam>0 && solid[x+(beam-1)*WIDTH]===Material.Wood)beam--;
    if(beam===top)continue;
    let foot=beam-1;
    while(foot>0 && !solid[x+foot*WIDTH])foot--;
    if(beam-foot<2)continue;
    const h=(beam-foot)*ART_PIXELS;
    const {mesh,rect:r}=panel(root,x+.5,foot,-.33,4,top-foot+1,ART_PIXELS);
    const cell=x+beam*WIDTH;
    anchors.push({group:mesh,cell});
    // Solid timber in front of this plane masks the overlap at the waterline.
    const depth=LAGOON_Y-foot-1;
    if(depth>0){
      const pile=submergedPile(depth);
      pile.position.set(x+.5,LAGOON_Y-depth/2,pile.position.z);
      root.add(pile);
      anchors.push({group:pile,cell});
    }
    const center=2*ART_PIXELS;
    for(const dir of [-1,1]){
      if((dir<0 && i===0)||(dir>0 && i===count-1))continue;
      for(let j=0;j<35;j++){
        const u=center+dir*j,v=h-30+Math.round(j*.88);
        r(u,v,1,10,'#251326');r(u,v+2,1,6,'#65302d');
        r(u,v+5,1,2,'#ac5935');r(u,v+7,1,1,'#e48b45');
      }
    }
    const cap=(top-foot)*ART_PIXELS+16;
    timberPost(r,center,0,cap,14);
    binding(r,center-9,h-26,18);
    lashing(r,center-9,h-11,18);
    lashing(r,center-9,cap-13,18);
    for(let v=h-69;v>9;v-=66)binding(r,center-8,v,16);
  }
}

// Ship interiors have their own frames. Detect the remaining freestanding
// piers from the original terrain so a cut can never create a new support.
export function islandPiers(root:T.Group,solid:Uint8Array,anchors:Anchors){
  for(let y=26;y<solid.length/WIDTH;y++){
    const deck=(x:number)=>solid[x+(y-1)*WIDTH]===Material.Wood && !solid[x+y*WIDTH];
    for(let x=0;x<WIDTH;){
      if(!deck(x)){x++;continue;}
      const start=x;
      while(x<WIDTH && deck(x))x++;
      if(x-start>=3)pierSupports(root,solid,anchors,start,x,y);
    }
  }
}
