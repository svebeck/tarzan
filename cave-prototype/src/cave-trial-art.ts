import * as T from 'three';
import {panel} from './woodland-art.ts';
import {jumpMarkers} from './desert-art.ts';
import {bellX, faultFloor, shafts, type CaveTrial} from './cave-trials.ts';
import type {AuthoredLevel} from './game.ts';

const ink='#240f23', bronze='#8b3920', gold='#ef9027', light='#fff094', glow='#89ffec';
type Rect=ReturnType<typeof panel>['rect'];

function trim(r:Rect,x:number,y:number,width:number) {
  r(x,y,width,7,ink);
  r(x+1,y+1,width-2,5,bronze);
  r(x+1,y+4,width-2,2,gold);
  for(let i=3;i<width-3;i+=11){
    r(x+i,y+1,4,4,ink);r(x+i,y+2,3,3,gold);r(x+i,y+4,2,1,light);
  }
}

// These are the same pixel panels as the ladders. The renderer caches them
// between visits, so all moving parts use the current run's state.
export function caveTrialArt(root:T.Group,level:AuthoredLevel){
  const kind=level.trial?.kind;
  const updates:((trial:CaveTrial,time:number)=>void)[]=[];
  function stripe(x:number,y:number,cut:(t:CaveTrial)=>boolean){
    const {mesh,rect:r}=panel(root,x,y+.18,.79,1,.5,22);
    r(0,0,22,11,ink);
    for(let i=0;i<7;i++)for(let u=-2;u<19;u+=10){
      r(u+i,2+i,5,1,i<3?gold:light);
    }
    updates.push(t=>mesh.visible=!cut(t));
  }
  function chevron(x:number,y:number,angle:number,c=glow){
    const {mesh,rect:r}=panel(root,x,y-.5,.82,1,1,22);
    mesh.rotation.z=angle;
    for(let i=-9;i<=9;i++){
      const u=12-Math.abs(i);
      r(u-2,i+11,10,1,ink);r(u,i+11,6,1,c);
    }
    return mesh;
  }
  if(kind==='seam'){
    chevron(54.5,33.5,Math.PI/2,light);
    chevron(66.5,37,-Math.PI/2,light);
  }
  if(kind==='quarry' || kind==='fault'){
    const drop=kind==='quarry';
    if(drop){
      stripe(19.5,42,t=>t.lights[0]);stripe(19.5,32,t=>t.lights[1]);
      chevron(44,25,Math.PI,light);
    } else stripe(18.5,46,t=>t.released);
    const pivot=new T.Group();
    root.add(pivot);
    const w=drop?11:1,h=drop?4:10;
    const {mesh,rect:r}=panel(pivot,drop?w/2:-w/2,0,.7,w,h,22);
    // Banded courses of stone on the swinging / falling face.
    const width=w*22,height=h*22;
    r(0,0,width,height,ink);
    for(let j=1;j<height;j+=14)for(let i=j%4===1?-15:1;i<width;i+=32){
      r(i,j,31,13,'#39243e');r(i,j+5,31,8,'#513451');
      r(i+2,j+12,27,1,'#986065');r(i+1,j+1,1,11,'#66405c');
      r(i+6,j+5,7,2,'#432942');r(i+24,j+9,4,1,'#805165');
    }
    for(const y of [0,height-8])trim(r,0,y,width);
    if(drop)for(const u of [18,width-29]){
      r(u,0,11,height,ink);r(u+2,1,7,height-2,bronze);
      for(let j=0;j<height;j+=16)trim(r,u-1,j,13);
    }
    updates.push(t=>{
      mesh.visible=!t.open;
      if(drop)pivot.position.set(21,37-9*t.motion*t.motion,0);
      else {
        pivot.position.set(19,46,0);
        pivot.rotation.z=-Math.min(1,t.motion*t.motion)*Math.PI/2;
      }
    });
    if(!drop){
      for(const x of [37,67])chevron(x,faultFloor(x)+.8,Math.PI/4,light);
      // A silk fan marks the spider's roost before it drops.
      const {rect:silk}=panel(root,54.5,43,-.23,6,4,22);
      for(let y=0;y<84;y++){
        for(const slope of [-.76,-.34,0,.34,.76])silk(66+slope*y,2+y,1,1,'#baa4bb');
        if(y%20===2)for(let i=-16;i<16;i++)
          silk(66+.78*y*i/16,2+y+Math.abs((i+16)%8-4),1,1,'#927a98');
      }
      const {mesh:dust,rect:s}=panel(root,0,0,.82,3,3,22);
      for(let i=0;i<35;i++)s(i*17%62,i*i%58,2+i%4,2+i%3,['#492843','#b8643b',gold][i%3]);
      updates.push((t,time)=>{
        dust.visible=t.open && t.front>4 && t.front<86;
        dust.position.set(t.front+1,faultFloor(t.front)-.5+Math.sin(time*32)*.22,.82);
      });
    }
  }
  if(kind==='lantern'){
    const wall=panel(root,29,27,-.55,48,8,22);
    wall.rect(0,0,1056,176,'#150f25');
    wall.mesh.material.transparent=true;
    wall.mesh.material.alphaTest=.01;
    wall.mesh.material.opacity=.62;
    wall.mesh.material.depthWrite=false;
    updates.push(t=>wall.mesh.visible=!t.open);
    shafts.forEach((x,i)=>{
      stripe(x+.5,38,t=>t.lights[i]);
      const {mesh,rect:r}=panel(root,x+.5,34,.76,1,12,22);
      r(6,0,10,264,gold);r(9,0,4,264,light);
      const beam=panel(root,(x+33)/2,27,-.1,16,8,22);
      for(let j=0;j<176;j++){
        const u=176+(i?1:-1)*(j-88)*1.5;
        beam.rect(u-28,j,56,1,gold);beam.rect(u-7,j,14,1,light);
      }
      for(const part of [mesh,beam.mesh]){
        part.material.alphaTest=.01;part.material.transparent=true;part.material.depthWrite=false;
        updates.push((t,time)=>{
          part.visible=t.lights[i];
          part.material.opacity=.4+.08*Math.sin(5*time);
        });
      }
    });
    const target=chevron(32.5,27.65,-Math.PI/2,light);
    updates.push((t,time)=>{
      target.visible=t.released && !t.open;
      target.position.y=27.8+.16*Math.sin(time*5);
    });
  }
  if(kind==='bell'){
    for(let y=21;y<=36;y+=5)chevron(16,y,-Math.PI/2);
    chevron(32.5,35.6,0);
    stripe(32.5,15,t=>t.released);
    const {mesh,rect:r}=panel(root,bellX,15,.8,4,3,22);
    for(let j=0;j<22;j++){
      const edge=3+Math.round(30*(j/22)**2);
      r(edge,j+35,88-edge*2,1,ink);
      r(edge+3,j+35,82-edge*2,1,j<7?bronze:gold);
      r(edge+8,j+35,6,1,light);
    }
    for(const u of [4,78]){
      r(u,1,6,36,ink);r(u+1,1,3,34,gold);
      for(let j=1;j<35;j+=13)trim(r,u-2,j,10);
    }
    trim(r,36,57,16);trim(r,0,33,88);
    r(10,31,68,2,glow);
    for(let i=0;i<8;i++)r(12+i*9,2,6,1,glow);
    const bubbles=panel(root,bellX,15,.79,4,2,22);
    for(const x of [14,68,21,62]){
      const y=x%19;
      bubbles.rect(x,y,5,5,'#208c9a');bubbles.rect(x+1,y+3,3,2,glow);
    }
    updates.push((t,time)=>{
      mesh.position.y=t.bellY+1.6;
      bubbles.mesh.position.y=t.bellY+.55+(time%1);
    });
  }
  if(kind==='vault'){
    jumpMarkers(root,level.course);
    for(let j=0;j<=8;j++){
      const a=j*Math.PI/8;
      chevron(84+12*Math.sin(a),22.5+12*Math.cos(a),-a,light);
    }
  }
  if(kind==='basin'){
    stripe(43.5,44,t=>t.open);
    const arrow=chevron(45,45,Math.PI,light);
    updates.push(t=>arrow.rotation.z=t.open?Math.PI/2:Math.PI);
  }
  if(kind==='lock'){
    const {rect:r,mesh}=panel(root,78.5,43,.76,3,4,22);
    for(let i=0;i<66;i+=6)r(i,0,4,2,glow);
    for(let i=0;i<84;i+=8){
      r(63,i,2,5,glow);r(60,i+2,2,4,'#10c4df');
    }
    updates.push(t=>mesh.visible=t.shield);
  }
  return (trial:CaveTrial,time:number)=>{for(const update of updates)update(trial,time);};
}
