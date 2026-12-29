import type {Group} from 'three';
import {panel} from './woodland-art.ts';
import {chainRun,quarryWheel} from './cave-trial-art.ts';
import {scales} from './temple-scales.ts';
import type {RiverTrial} from './river-trial.ts';

type Brush=ReturnType<typeof panel>['rect'];
const ink='#201525',bronze='#863c22',copper='#cc6726',gold='#ffb431',shine='#fff3aa';
const dark='#173338',stone='#285351',rim='#598273',jade='#72ffcc';

function band(r:Brush,x:number,y:number,w:number){
  r(x,y,w,7,ink);r(x+1,y+1,w-2,5,bronze);r(x+1,y+3,w-2,3,copper);
  r(x+1,y+4,w-2,2,gold);r(x+2,y+5,w-4,1,shine);
  for(let i=8;i<w-3;i+=13){r(x+i,y+2,3,3,ink);r(x+i,y+3,2,2,gold);}
}

function basket(root:Group,x:number,width:number,loaded:boolean){
  const n=Math.round(22*width),mid=n/2;
  const {mesh,rect:r}=panel(root,x,0,.79,width,4,22);
  // A low triangular bridle transfers the load at both corners to one hook.
  for(const d of [-1,1]){
    const end=mid-6,len=Math.max(50,end);
    for(let i=0;i<=len;i++){
      const u=mid+d*Math.round(i/len*end),v=68-Math.round(i/len*49);
      r(u-2,v-2,5,5,ink);r(u-1,v-1,3,3,bronze);
    }
    for(let i=0;i<=len;i++){
      const u=mid+d*Math.round(i/len*end),v=68-Math.round(i/len*49);
      r(u-1,v,2,1,i%6<4?gold:copper);
    }
  }
  for(const u of [mid,6,n-6]){
    const v=u===mid?68:18;
    r(u-6,v-4,12,8,ink);r(u-4,v-6,8,12,ink);
    r(u-4,v-3,8,6,copper);r(u-3,v-4,6,8,gold);
    r(u-3,v+2,5,2,shine);r(u-2,v-2,4,4,ink);
  }
  r(2,5,n-4,12,ink);r(5,6,n-10,9,stone);r(7,6,n-14,4,dark);
  band(r,0,10,n);
  for(const u of [4,n-13]){
    r(u,4,9,14,ink);r(u+1,5,7,12,bronze);
    r(u+2,8,4,9,gold);r(u+2,14,4,3,shine);
  }
  for(let j=-8;j<=8;j++){
    const w=9-Math.abs(j);
    r(mid-w,9+j,w*2,1,ink);
    if(w>1)r(mid-w+1,9+j,w*2-2,1,j>=0?gold:bronze);
    if(w>3)r(mid-w+3,9+j,w*2-6,1,loaded?jade:dark);
  }
  return (y:number)=>{mesh.position.y=y+(44-17)/22+mesh.position.z/7;};
}

export function templeScaleArt(root:Group,lift:RiverTrial['pads'][number]){
  const {x,width,top,travel,bed,axle}=scales;
  // Stone lining behind the counterweight, open all the way to its lower stop.
  const back=panel(root,x,top-travel-1,.61,width,travel+1,22).rect;
  back(0,0,width*22,(travel+1)*22,'#100f20');
  for(let j=0;j<(travel+1)*22;j+=11){
    for(let u=(j%22?-15:0);u<width*22;u+=31)back(u,j,30,10,'#202133');
    for(const u of [1,width*22-7]){
      back(u,j,6,11,dark);back(u+2,j,2,11,rim);back(u,j,6,2,stone);
    }
  }
  const escape=panel(root,x+width/2-.69,top-travel,.63,1.36,travel,22).rect;
  for(let j=0;j<travel*22;j+=11){
    for(const u of [3,22]){
      escape(u,j,5,11,ink);escape(u+1,j,3,11,bronze);escape(u+1,j,1,11,copper);
    }
    escape(1,j+1,28,5,ink);escape(2,j+2,26,3,bronze);escape(2,j+4,26,1,gold);
  }
  for(const [u,y] of [[29,39],[50.75,43]]){
    const h=(axle-y)*22,r=panel(root,u,y,-.4,1.5,h/22,22).rect;
    r(1,0,31,h,ink);
    for(let j=0;j<h-10;j+=11){
      r(3,j+1,27,10,dark);r(5,j+4,21,7,stone);r(4,j+10,25,1,rim);
    }
    band(r,0,0,33);band(r,0,h-14,33);
  }
  const beam=panel(root,40,axle-.55,-.3,24,1,22).rect;
  beam(0,0,528,22,ink);
  for(let i=2;i<527;i+=22){
    beam(i,2,20,18,dark);beam(i,10,20,10,stone);beam(i,17,20,2,rim);
  }
  band(beam,0,0,528);
  const radius=12/22,left=x+radius,right=lift.x-radius;
  const wheelA=quarryWheel(root,left,axle),wheelB=quarryWheel(root,right,axle);
  const down=chainRun(root),over=chainRun(root,true),up=chainRun(root);
  const tray=basket(root,x,width,true),deck=basket(root,lift.x,lift.width,false);
  // Rungs are drawn out of the riverbed by the platform, leaving a way
  // back onto the raised deck for players who missed it.
  const ladder=panel(root,lift.x,bed,.63,1.36,lift.base+travel-bed,22);
  const r=ladder.rect;
  for(let j=0;j<(lift.base+travel-bed)*22;j+=11){
    for(const u of [3,22]){
      r(u,j,5,11,ink);r(u+1,j,3,11,bronze);r(u+1,j,1,11,gold);
    }
    r(1,j+1,28,5,ink);r(2,j+2,26,3,copper);r(2,j+4,26,1,shine);
  }
  return ()=>{
    const drop=lift.y-lift.base;
    tray(top-drop);deck(lift.y);
    const hookA=top-drop+51/22,hookB=lift.y+51/22;
    down(x,hookA,axle-hookA);
    over(left,axle+radius,right-left,-drop);
    up(lift.x,hookB,axle-hookB);
    wheelA.rotation.z=wheelB.rotation.z=drop/radius;
    const h=lift.y-bed-.5;
    ladder.mesh.position.y=bed+h/2+ladder.mesh.position.z/7;
    const map=ladder.mesh.material.map!;
    ladder.mesh.scale.y=map.repeat.y=h/(lift.base+travel-bed);
    map.offset.y=1-map.repeat.y;
  };
}
