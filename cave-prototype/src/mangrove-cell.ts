import type {Group} from 'three';
import {panel} from './woodland-art.ts';
import {palette as c} from './pixel-palette.ts';
import {mangroveCell,type RiverTrial} from './river-trial.ts';

type Brush=ReturnType<typeof panel>['rect'];

function drawing(r:Brush){
  // Dog-eared paper, nailed through the top into the central board.
  r(1,-2,42,38,c.k);
  for(let y=0;y<38;y++){
    const edge=y<4?4-y:y>35?y-35:0;
    r(edge,y,42-2*edge,1,'#a96437');
    if(y>0 && y<37)r(edge+1,y,40-2*edge,1,y<4?c.E:'#ffde9e');
  }
  r(2,1,5,3,c.E);r(3,3,3,3,c.w);
  r(19,33,5,5,c.k);r(20,35,3,2,c.M);r(20,36,2,1,c.h);
  function figure(x:number,h:number,ink:string){
    r(x-2,h,6,6,ink);r(x-1,h+1,4,4,'#ffde9e');
    r(x,10,2,h-10,ink);r(x-4,14,10,2,ink);
    for(let i=0;i<4;i++){r(x-i,10-i,2,1,ink);r(x+i,10-i,2,1,ink);}
  }
  figure(10,18,c.T);figure(20,15,c.c);figure(30,18,c.R);
  for(let i=0;i<16;i++){r(5+i,23+Math.floor(i*.5),2,2,c.b);r(35-i,23+Math.floor(i*.5),2,2,c.b);}
}

function furnishings(r:Brush){
  const dark='#271728',wood='#563034',warm='#874734';
  r(-11,-11,132,110,'#120e1c');
  for(let j=0;j<8;j++){
    const y=j*12-3;
    r(-11,y,132,11,j%2?'#452634':'#3e2330');
    r(-11,y+10,132,1,wood);
    for(let i=0;i<6;i++)r((29*i+7*j)%100,y+2+(i*3+j)%7,5+i,1,i%2?dark:wood);
  }
  for(const x of [3,33,78,101]){
    r(x-2,0,10,88,dark);r(x,0,6,88,wood);r(x+1,0,1,88,warm);
    for(const y of [10,70]){
      r(x-1,y,8,7,c.k);r(x,y+1,6,5,c.d);r(x+2,y+3,2,2,c.M);
    }
  }
  r(0,77,110,12,dark);r(0,81,110,6,wood);
  r(34,66,50,5,warm);r(34,70,50,1,c.S);
  drawing((x,y,w,h,tint)=>r(38+x,33+y,w,h,tint));

  // Two sets of scratched days, the second left unfinished.
  for(const [x,n] of [[13,4],[25,2]]){
    for(let i=0;i<n;i++)r(x+i*3,50+i%2,1,10,'#e1aa75');
    if(n===4)for(let i=0;i<12;i++)r(x-1+i,51+Math.floor(i*.55),1,2,c.E);
  }
  // An empty iron cuff hanging from a staple in the lintel.
  r(88,69,9,10,c.k);r(89,71,7,6,c.m);r(91,73,3,3,c.h);
  for(let i=0;i<6;i++){
    const x=89+i%2,y=63-i*5,w=7-2*(i%2);
    r(x,y,w,9,c.k);r(x+1,y+1,w-2,7,c.M);r(x+2,y+2,w-4,5,dark);
    r(x+1,y+4,1,3,c.h);
  }
  r(84,26,17,11,c.k);r(87,23,11,17,c.k);r(86,28,13,7,c.m);
  r(89,25,7,13,c.M);r(89,28,7,7,dark);r(85,31,2,4,c.h);
  r(94,23,6,6,dark);r(96,24,3,4,c.M);

  // The firefly jar sits on an old box beside two battered tin bowls.
  r(14,0,21,17,c.k);r(15,1,19,15,wood);r(15,13,19,3,warm);
  for(let i=0;i<14;i++)r(16+i,1+i,3,2,c.S);
  r(17,17,15,15,c.k);r(18,19,13,12,c.T);r(20,20,2,9,c.l);
  r(19,31,11,6,c.q);r(18,35,13,2,c.h);r(24,25,3,3,c.y);
  for(const [x,w] of [[38,15],[54,11]]){
    r(x+2,1,w-4,5,c.k);r(x,5,w,4,c.k);r(x+2,4,w-4,3,c.m);
    r(x+1,7,w-2,1,c.h);r(x+3,4,2,3,c.M);
  }
  // Straw pallet with an adult blanket and a smaller folded one.
  r(65,0,38,7,c.k);
  for(let i=0;i<18;i++)r(66+i*2,1,3,3+i%3,i%3?c.S:c.E);
  for(const [x,y,w,base,fold] of [[69,6,33,'#732b39','#ba5350'],[79,12,19,c.t,c.a]] as const){
    r(x,y,w,7,c.k);r(x+2,y+1,w-4,5,base);r(x+3,y+5,w-7,1,fold);
    r(x+6,y+1,3,5,fold);r(x+w-6,y+1,2,4,fold);
  }
}

export function holdingCell(root:Group,trial:RiverTrial){
  const {left,door,floor,roof,lightTicks}=mangroveCell;
  const x=(left+door)/2,w=door-left+1,h=roof-floor+1;
  // Extend behind the terrain bevels so no jungle shows through the corners.
  const wall=panel(root,x,floor-.5,-.5,w,h,22);
  furnishings((u,v,a,b,color)=>wall.rect(u+11,v+11,a,b,color));

  // Light enters at the first missing plank. Draw the shadow in front of
  // the key but behind the miner, updating only during the short reveal.
  const {mesh}=panel(root,x,floor-.5,.54,w,h,22);
  const texture=mesh.material.map!,canvas=texture.image,ctx=canvas.getContext('2d')!;
  mesh.material.transparent=true;mesh.material.depthWrite=false;mesh.material.alphaTest=0;
  let previous=-1;
  return ()=>{
    const tick=trial.clock;
    if(previous===tick)return;
    previous=tick;
    mesh.visible=tick<lightTicks;
    if(!mesh.visible)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#100d1c';
    if(tick>0){
      const sy=(roof-trial.stage)*22;
      const light=ctx.createRadialGradient(canvas.width,sy,0,canvas.width,sy,tick/lightTicks*215);
      light.addColorStop(.72,'#100d1c00');
      light.addColorStop(1,'#100d1c');
      ctx.fillStyle=light;
    }
    ctx.fillRect(0,0,canvas.width,canvas.height);
    texture.needsUpdate=true;
  };
}
