import type * as T from 'three';
import {panel} from './woodland-art.ts';
import {ART_PIXELS as px} from './render-scale.ts';
import {beam,binding,lashing,timberPost,type Brush} from './timber-art.ts';
import {type IslandTrial,barrelHeight,raceHeight} from './island-trial.ts';

const ink='#201126',iron='#46384e',steel='#8e7981',gold='#ec953e',light='#ffe798';
function sheave(r:Brush,x:number,y:number){
  for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
    const d=i*i+j*j;
    if(d<=81)r(x+i,y+j,1,1,d>62?ink:d>37?j>2?light:gold:d>14?iron:d>5?ink:steel);
  }
}

export function islandRigging(root:T.Group,s:IslandTrial){
  const ticks:(()=>void)[]=[];
  const paint=(x:number,y:number,w:number,h:number,z=-.44)=>panel(root,x,y,z,w,h,px);
  // Crop from the foot of the rope as the load rises. The twist keeps its pixel pitch.
  function drop(x:number,top:number,bottom:()=>number,max:number){
    const {mesh,rect:r}=paint(x,top-max,6/px,max,-.26);
    r(1,0,4,max*px,ink);
    for(let i=0;i<max*px;i+=4){r(2,i,2,3,'#9b5032');r(2,i+1,1,2,'#eeac55');}
    const map=mesh.material.map!;
    ticks.push(()=>{
      const length=Math.max(0,Math.round((top-bottom())*px)/px);
      mesh.visible=length>0;
      mesh.scale.y=map.repeat.y=length/max;
      mesh.position.y=top-length/2+mesh.position.z/7;
    });
  }
  if(s.id===201){
    const arm=paint(39,35.8,4,1,-.28).rect;
    beam(arm,0,0,88,11);binding(arm,15,2,14);
    for(const x of [31.8,40.2]){
      drop(x,36.16,()=>s.pads[0].y-.12,10);
      sheave(paint(x,35.7,1,1,-.15).rect,11,11);
    }
  }
  if(s.id===218){
    // Raised bowsprit tied into the foremast and the forward gunwale.
    const r=paint(54,27,18,14,-.6).rect;
    for(let j=0;j<310;j++){
      const y=114-Math.floor(j*.35);
      if(j<200){
        r(j+34,y,1,11,ink);r(j+34,y+2,1,7,'#99402b');r(j+34,y+8,1,2,gold);
        if(j%29<6)r(j+34,y+1,1,9,iron);
      }
      const v=124+Math.round(j*.54);
      r(j+34,v,1,4,ink);r(j+34,v+2,1,1,steel);
    }
    for(let i=0;i<155;i++){
      const top=129+Math.floor(i*.54),h=1+Math.floor(i*.78);
      r(52+i,top-h,1,h,ink);
      if(h>4)r(52+i,top-h+2,1,h-4,i%29<4?'#621c35':'#942237');
      if(h>8)r(52+i,top-h+4,1,2,gold);
    }
    sheave(r,38,120);
  }
  if(s.id===217){
    // A continuous high wire runs between the beach, salvage mast and stern.
    const wire=paint(41,24,54,17,-.72).rect;
    const foot=paint(40,12,1,13,.603).rect;
    timberPost(foot,11,0,13*px,14);
    for(let y=5;y<13*px;y+=41)binding(foot,2,y,18);
    for(const x of [1,26,52.5]){
      const u=x*px;
      timberPost(wire,u,0,366,14);
      for(const y of [26,210,335])binding(wire,u-9,y,18);
      lashing(wire,u-9,351,18);
    }
    for(let i=22;i<=52.5*px;i++){
      const v=354-Math.round(22*Math.abs(Math.sin(Math.PI*(i-22)/(25.75*px))));
      wire(i,v,1,4,ink);wire(i,v+2,1,1,i%4?'#a9673a':gold);
    }
    for(const p of s.pads)if(p.kind==='spar'){
      for(const x of [p.x-1.6,p.x+1.6]){
        const top=24+(354-Math.round(22*Math.abs(Math.sin(Math.PI*(x-15)/25.75))))/px;
        drop(x,top,()=>p.y-.24,16);
        sheave(paint(x,top-.5,1,1,-.16).rect,11,11);
      }
    }
  }
  if(s.id===207){
    // Each salvaged rib slides up its own post on the same submerged keel.
    const hull=paint(43,15,26,12,.605).rect;
    for(let j=0;j<90;j++){
      const cut=Math.floor((90-j)**2/60);
      hull(cut,j,572-2*cut,1,ink);
      hull(cut+3,j,566-2*cut,1,j%13<2?'#191a33':'#29304a');
    }
    for(let i=0;i<s.pads.length;i++){
      const rib=s.pads[i],u=(rib.x-30)*px;
      timberPost(hull,u,57,125,13);binding(hull,u-8,86,16);
      const post=paint(rib.x,17,1,22,-.17);
      timberPost(post.rect,11,0,484,12);
      for(let y=22;y<460;y+=60)binding(post.rect,3,y,16);
      const map=post.mesh.material.map!;
      ticks.push(()=>{
        const h=rib.y-17;
        post.mesh.scale.y=map.repeat.y=h/22;
        post.mesh.position.y=17+h/2+post.mesh.position.z/7;
      });
    }
    const cable=paint(31,18,6,9,.81);
    for(let i=0;i<90;i++){
      const u=22+Math.round(i*.95);
      cable.rect(u,162-i,4,5,ink);cable.rect(u+1,164-i,2,2,steel);
    }
    for(let j=0;j<39;j++){
      cable.rect(64+j,39+j,6,6,ink);cable.rect(65+j,41+j,4,2,steel);
    }
    sheave(cable.rect,105,73);
    const weight=paint(31,19,2,2,.815);
    for(let j=0;j<39;j++){
      const a=3+Math.floor(j*.23);
      weight.rect(a,j,44-2*a,1,ink);weight.rect(a+2,j,40-2*a,1,j%12<2?steel:iron);
    }
    binding(weight.rect,4,8,36);sheave(weight.rect,22,34);
    ticks.push(()=>{
      cable.mesh.visible=!s.open;
      weight.mesh.position.y=20-Math.min(6,(s.pads[0].y-25)*4);
    });
  }
  if(s.id===212){
    const frame=paint(44.5,32,6,5,-.4).rect;
    for(const u of [29,103]){
      timberPost(frame,u,14,74,10);binding(frame,u-7,65,14);
    }
    const plate=paint(44.5,35.5,3.8,.5,.89);
    const linkage=paint(42.4,32.7,1.3,3.3,-.17).rect;
    for(let i=0;i<69;i++){
      const u=4+Math.floor(i*.25);
      linkage(u,i,5,1,ink);linkage(u+1,i,3,1,i%4?steel:light);
    }
    sheave(linkage,20,62);
    const cap=paint(44.5,36,2.4,.28,.91);
    cap.rect(0,0,53,6,ink);cap.rect(2,0,49,5,gold);cap.rect(4,3,45,2,light);
    beam(plate.rect,0,0,84,11);plate.rect(3,6,78,4,gold);
    for(let i=0;i<6;i++)plate.rect(26+i*5,1,3,5,light);
    const ramp=paint(51.5,26,19,8,.73).rect;
    for(let i=0;i<19*px;i++){
      const y=Math.round((barrelHeight(42+i/px)-26.6)*px);
      ramp(i,y-9,1,10,ink);ramp(i,y-7,1,6,'#8e4835');
      ramp(i,y-2,1,2,i%23<3?iron:'#ea9b52');
    }
    const lever=paint(43,32,2,1.3,.8);
    beam(lever.rect,0,17,44,9);sheave(lever.rect,10,16);
    const gate=paint(72.5,27,1.4,8,.76);
    timberPost(gate.rect,15,0,176,27);
    for(let j=4;j<176;j+=40)binding(gate.rect,0,j,30);
    const fuse=paint(66.5,26.8,12,2,.77);
    const spark=paint(61,27,1,1,.95);
    for(let i=0;i<14;i++)spark.rect(2+i*7%18,2+i*13%18,3,3,i%2?light:gold);
    for(let u=0;u<264;u++){
      const y=20-Math.round(10*Math.sin(Math.PI*u/264));
      fuse.rect(u,y,1,4,ink);fuse.rect(u,y+1,1,2,u%6<3?gold:'#c84329');
    }
    ticks.push(()=>{
      lever.mesh.rotation.z=s.stage?-.32:0;
      cap.mesh.visible=!s.stage;
      plate.mesh.position.y=35.88-(s.stage ? .12 : 0);
      gate.mesh.visible=fuse.mesh.visible=!s.open;
      spark.mesh.visible=s.stage===2 && !s.open;
      spark.mesh.position.x=60.5+12*s.wharfFuse;
      spark.mesh.position.y=27.8-.45*Math.sin(Math.PI*s.wharfFuse);
    });
  }
  if(s.id===216){
    for(const [index,[a,b]] of [[25,44],[60,81]].entries()){
      const fuse=paint((a+b)/2,raceHeight(b)-1,b-a,7,.71);
      const spark=paint(a,0,1,1,.97);
      for(let u=0;u<(b-a)*px;u++){
        const v=Math.round((raceHeight(a+u/px)-raceHeight(b)+.45)*px);
        fuse.rect(u,v,1,3,'#ec4d25');fuse.rect(u,v+1,1,1,light);
      }
      for(let i=0;i<13;i++)spark.rect(i*7%21,i*13%21,2,2,i%2?light:gold);
      ticks.push(()=>{
        const end=Math.min(b,Math.max(a,s.barrel));
        const cut=(end-a)/(b-a);
        fuse.mesh.visible=cut>0 && !s.open;
        fuse.mesh.scale.x=fuse.mesh.material.map!.repeat.x=cut;
        fuse.mesh.position.x=(a+end)/2;
        spark.mesh.visible=!s.open && s.stage>=index && cut>0 && cut<1;
        spark.mesh.position.set(end,raceHeight(end)+.27,.97);
      });
    }
  }
  return ()=>{for(const tick of ticks)tick();};
}
