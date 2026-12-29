import type {Group} from 'three';
import {panel} from './woodland-art.ts';
import {LIQUID_FRONT} from './art.ts';
import {bloomDip,goldenBloom,type RiverTrial} from './river-trial.ts';

type Brush=ReturnType<typeof panel>['rect'];
const greens=['#101e32','#103e39','#147344','#65ae32','#cdf555'];
const amber=['#401630','#912437','#dc4820','#ff9422','#ffdc5a'];
const sun=['#53162f','#be391f','#ff8817','#ffd332','#fff598'];

// Sweep a pointed blade out from the centre. The vein and rolled rim follow
// its arc, so even the flexed poses can be painted on the same pixel grid.
function blade(r:Brush,x:number,y:number,reach:number,rise:number,bow:number,thick:number,c:string[]){
  const n=Math.abs(reach);
  for(let i=0;i<n;i++){
    const t=i/n,u=x+Math.sign(reach)*i;
    const v=Math.round(y+t*rise+4*bow*t*(1-t));
    const h=Math.round(thick*Math.pow(Math.sin(Math.PI*t),.68));
    r(u,v-h-2,1,h*2+4,c[0]);
    r(u,v-h,1,2*h+1,c[1]);
    if(h<2)continue;
    const mid=v-Math.round(h*.5);
    r(u,mid,1,v+h-mid+1,c[2]);
    r(u,v+1,1,h,c[3]);
    r(u,v+h-1,1,t>.5?2:1,c[4]);
    if(h>4 && t>.2 && t<.88)r(u,mid,1,1,c[3]);
  }
}

export function goldenOrchid(root:Group,s:RiverTrial['pads'][number]){
  const bed=goldenBloom.bed;
  const stalk=panel(root,s.x,bed,LIQUID_FRONT+.012,8,s.base-bed,22).rect;
  for(let j=0;j<(s.base-bed)*22-16;j++){
    const u=88+Math.round(6*Math.sin(j/17)),w=13+Math.max(0,12-j,j-101);
    stalk(u-w,j,2*w,1,greens[0]);
    stalk(u-w+2,j,2*w-4,1,greens[1]);
    stalk(u-w+4,j,w,1,greens[2]);
    stalk(u-w+6,j,2,1,greens[3]);
  }
  for(const d of [-1,1]){
    blade(stalk,88,14,55*d,-12,-6,6,greens);
    blade(stalk,88,39,66*d,16+d*8,9,10,greens);
    blade(stalk,88,71,84*d,19-d*4,11,12,greens);
  }

  const half=s.width*11;
  const poses=[-2,-1,0,1,2].map(flex=>{
    const {mesh,rect:r}=panel(root,s.x,s.base-2,.78,s.width,4,22);
    for(const d of [-1,1]){
      const x=half+(d<0?-1:0);
      blade(r,x,9,92*d,16+flex*3,-4,9,greens);
      blade(r,x,13,56*d,42+flex*4,3,13,amber);
      blade(r,x,14,85*d,35+flex*4,3,12,sun);
      blade(r,x,13,half*d,31+flex*4,-5,12,amber);
    }
    // A broad pollen cushion marks the landing surface.
    for(let i=-48;i<48;i++){
      const h=Math.round(16*Math.sqrt(1-(i/48)**2));
      r(half+i,28-h,1,2*h+2,sun[0]);
      r(half+i,29-h,1,2*h,sun[1]);
      r(half+i,28,1,h,sun[2]);
      r(half+i,26+h,1,3,sun[3]);
      if(h>10)r(half+i,28+h,1,1,sun[4]);
    }
    for(let i=-26;i<=26;i+=5){
      const y=31+Math.round(4*Math.sin(i*1.6));
      r(half+i,y,3,2,sun[1]);r(half+i,y+1,2,2,sun[3]);
    }
    for(let i=-33;i<=33;i+=6){
      const y=40-Math.round(i*i/200)+(i%4===1?2:0);
      r(half+i,y,4,3,sun[3]);r(half+i,y+2,3,2,'#fffada');
    }
    for(const d of [-1,1]){
      const x=half+(d<0?-1:0);
      blade(r,x,13,96*d,28+flex*4,-3,10,sun);
      blade(r,x,10,67*d,29+flex*3,-5,10,amber);
      blade(r,x,8,36*d,28+flex*2,-5,10,sun);
      blade(r,x,5,39*d,9,-3,5,greens);
    }
    for(let j=0;j<20;j++){
      const w=2+Math.round(8*Math.sin(j/20*Math.PI));
      r(half-w,9+j,w*2,1,sun[0]);
      r(half-w+1,9+j,w*2-2,1,j<9?sun[1]:sun[2]);
      r(half-w+2,9+j,w-1,1,j<9?sun[2]:sun[3]);
      if(j>=16)r(half-w+2,9+j,w*2-4,1,sun[4]);
    }
    return mesh;
  });

  // One small sprite sheet per burst frame keeps the sparks behind the rider.
  const pollen=Array.from({length:7},(_,frame)=>{
    const {rect:r,mesh}=panel(root,s.x,s.base,.82,s.width+2,4,22);
    for(let i=0;i<26;i++){
      const d=i%2?1:-1;
      const x=half+22+d*((i*23)%74+frame*(2+i%4));
      const y=3+frame*(6+i%10)-frame*frame/2+(i*7)%11;
      const k=frame<5 && i%3===0?2:1;
      r(x-k,y,2*k+1,1,'#ffb32b');r(x,y-k,1,2*k+1,'#fff589');
      r(x,y,1,1,'#ffffff');
    }
    mesh.visible=false;
    return mesh;
  });
  return ()=>{
    const age=s.timer-bloomDip.length;
    const flex=age<0 ? -Math.round(bloomDip[s.timer]/4) : age<4 ? 2 : age<8 ? 1 : age<13 ? -1 : 0;
    poses.forEach((m,i)=>{
      m.visible=i===flex+2;
      if(m.visible)m.position.y=s.y+m.position.z/7;
    });
    pollen.forEach((m,i)=>{m.visible=i===Math.floor(age/3);});
  };
}
