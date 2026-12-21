import * as T from 'three';
import {panel} from './woodland-art.ts';
import {takeoffMarkers} from './desert-art.ts';
import {bellX, faultFloor, lanternRig, vaultTakeoffs, vaultTube, type CaveTrial} from './cave-trials.ts';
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

function faultRubble(root:T.Group) {
  const width=1,height=2,size=22;
  const tones=['#201725','#322438','#48334d','#634965','#997182'];
  // Each pair shares a jagged split and initially fills one column of the bridge.
  const faces=Array.from({length:3},(_,variant)=>Array.from({length:2},(_,piece)=>{
    const {mesh,rect}=panel(root,0,0,0,width,height,size);
    root.remove(mesh);
    for(let x=0;x<size;x++) {
      const u=variant%2===0 ? x : size-1-x;
      const split=12+Math.floor(u*.73)+[0,2,1,-1,0][Math.floor(u/3)%5]+variant;
      const bottom=x<3 ? 5-x : x>17 ? x-17 : variant;
      const top=2*size-(x<4 ? 4-x : x>17 ? x-17 : 1);
      for(let y=piece===0 ? split : bottom;y<(piece===0 ? top : split);y++) {
        const band=(y+Math.floor(u*.87)+(Math.floor(x/4)+variant)%3)%15;
        const edge=y===bottom || x===0 || x===size-1;
        const rim=piece===0 && y===top-1;
        const seam=piece===0 ? y===split : y===split-1;
        const tone=edge ? 0 : rim ? 4 : seam ? 3 : band<3 ? 2 : band<6 ? 3 : band>12 ? 0 : 1;
        rect(x,y,1,1,tones[tone]);
      }
    }
    return mesh;
  }));
  const columns=16,lifetime=1.65;
  const fragments=Array.from({length:columns},()=>faces[0].map(face=>{
    const mesh=face.clone();
    mesh.visible=false;
    root.add(mesh);
    return mesh;
  }));
  const {mesh:dust,rect:dot}=panel(root,0,0,.7,1.3,1.2,size);
  for(let i=0;i<13;i++)dot(i*17%27,i*i%24,1+i%2,1+i%2,tones[1+i%3]);
  return (trial:CaveTrial)=>{
    dust.visible=false;
    for(let i=0;i<columns;i++){
      const column=trial.front-i;
      const age=trial.faultBreakAge(column);
      const facesForColumn=faces[Math.abs(column)%faces.length];
      fragments[i].forEach((mesh,piece)=>{
        mesh.visible=age<lifetime;
        if(!mesh.visible)return;
        const side=piece===0 ? 1 : -1;
        const spin=.85+Math.abs(column%5)*.24;
        mesh.material=facesForColumn[piece].material;
        mesh.position.set(column+.5+side*age*.64,
          faultFloor(column)-1+side*.07*age-(piece===0 ? 5.2 : 6.7)*age*age,.68);
        mesh.rotation.z=side*spin*age;
      });
      if(i<2 && age<.19 && !dust.visible) {
        dust.visible=true;
        dust.position.set(column+.5,faultFloor(column)-.70-age*1.6,.76);
        dust.scale.setScalar(.9+age*2.7);
      }
    }
  };
}

function rollTube(root:T.Group) {
  const {x,y,radius}=vaultTube;
  const outer=radius+1.35,inner=radius-1.42,scale=22,mouth=1.1;
  const {rect}=panel(root,x+(outer-mouth)/2,y-outer+.04,-.28,outer+mouth,outer*2,scale);
  const center=outer*scale,entry=mouth*scale;
  for(let row=0;row<center*2;row++){
    const offset=(row-center)/scale;
    const edge=(r:number)=>entry+scale*Math.sqrt(Math.max(0,r*r-offset*offset));
    const left=Math.abs(offset)>=inner ? 0 : edge(inner);
    const right=edge(outer);
    if(right<=left)continue;
    rect(left,row,right-left,1,'#291c2c');
    const rim=Math.max(left,edge(outer-.24));
    const shoulder=Math.max(left,edge(outer-.66));
    rect(left+3,row,Math.max(0,shoulder-left-3),1,'#4d394a');
    rect(shoulder,row,rim-shoulder,1,'#765257');
    rect(rim,row,right-rim,1,'#b17b62');
    if(Math.abs(offset)<inner-.14) {
      rect(left,row,4,1,'#a6725b');
      const ledge=Math.min(shoulder,edge(inner+.24));
      rect(left+4,row,Math.max(0,ledge-left-4),1,'#322634');
    }
  }
  // Riveted segments describe the bend and lead into the two square mouths.
  for(let section=0;section<=12;section++){
    const angle=Math.PI*section/12;
    for(let r=inner+.16;r<outer-.17;r+=.04) {
      rect(entry+Math.sin(angle)*r*scale,center+Math.cos(angle)*r*scale,2,2,ink);
    }
    for(const r of [inner+.46,outer-.56]){
      const u=entry+Math.sin(angle)*r*scale,v=center+Math.cos(angle)*r*scale;
      rect(u-2,v-2,5,5,ink);rect(u-1,v,3,2,'#d7a07a');
    }
  }
  for(const openingY of [y+radius,y-radius]){
    const {rect:r}=panel(root,x-mouth,openingY-1.45,.62,.48,2.9,22);
    r(0,0,10,64,ink);
    r(2,1,6,62,'#794c48');
    r(2,2,2,60,'#d29668');
    trim(r,0,0,10);trim(r,0,57,10);
  }
}

export function liftingGateArt(root:T.Group,door:{x:number;bottom:number;top:number;width:number}) {
  const steel='#636d84', silver='#bacbd7', shade='#364455';
  const center=(x:number,y:number,z:number,w:number,h:number)=>panel(root,x,y-h/2-z/7,z,w,h,22);
  const size=door.top-door.bottom;
  const {mesh:slab,rect:face}=center(door.x,door.bottom+size/2,.84,door.width,size);
  const width=Math.round(door.width*22);
  face(0,0,width,size*22,ink);
  face(2,1,width-4,size*22-2,shade);
  face(3,4,3,size*22-7,steel);
  for(let j=5;j<size*22;j+=19){
    face(1,j,width-2,5,bronze);face(2,j+4,width-4,2,gold);
    face(4,j+1,2,2,silver);face(width-6,j+1,2,2,silver);
  }
  trim(face,0,0,width);
  for(const x of [door.x-door.width/2-.095,door.x+door.width/2+.095]){
    const rail=center(x,door.bottom+size/2,.77,.24,size).rect;
    rail(0,0,5,size*22,ink);rail(1,0,3,size*22,steel);
  }
  const housing=center(door.x,door.top+.45,.86,1.5,1).rect;
  housing(4,2,25,19,ink);housing(8,5,17,13,bronze);
  trim(housing,0,0,33);
  const wheel=center(door.x,door.top+.49,.89,.73,.73);
  wheel.rect(0,3,16,10,ink);wheel.rect(3,0,10,16,ink);
  wheel.rect(2,5,12,6,gold);wheel.rect(5,2,6,12,gold);wheel.rect(6,6,4,4,shade);
  const map=slab.material.map!;
  const doorCenter=slab.position.y;
  return (lift:number)=>{
    const remaining=1-lift;
    slab.visible=remaining>0;
    slab.scale.y=remaining;
    slab.position.y=doorCenter+size*lift/2;
    map.repeat.y=remaining;
    wheel.mesh.rotation.z=-lift*Math.PI*4;
  };
}

function lanternMechanism(root:T.Group,stripe:(x:number,y:number,cut:(trial:CaveTrial)=>boolean)=>void) {
  const {shafts,sourceY,shutterY,mirrorY,prismX,receiverY,door}=lanternRig;
  const steel='#636d84', silver='#bacbd7', shade='#364455';
  const center=(x:number,y:number,z:number,w:number,h:number)=>panel(root,x,y-h/2-z/7,z,w,h,22);
  function pedestal(x:number) {
    const height=mirrorY-.59-door.bottom;
    const stand=center(x,door.bottom+height/2,.67,.71,height).rect;
    stand(4,3,8,height*22,ink);stand(5,5,6,height*22,shade);
    stand(5,7,2,height*22-9,steel);
    trim(stand,0,0,16);
  }
  const beam=(x:number,y:number,toX:number,toY:number,color:string)=>{
    const w=Math.hypot(toX-x,toY-y),h=5/22;
    const {mesh,rect}=center((x+toX)/2,(y+toY)/2,.39,w,h);
    rect(0,0,w*22,5,color);
    rect(0,2,w*22,1,'#fff7d1');
    mesh.rotation.z=Math.atan2(toY-y,toX-x);
    mesh.material.transparent=true;
    mesh.material.depthWrite=false;
    return mesh;
  };
  const inputs=shafts.map((tileX,i)=>{
    const x=tileX+.5,color=i===0?'#ffc365':'#ff9670';
    const stop=shutterY+1.16;
    const feed=beam(x,sourceY,x,stop,color);
    const shaft=beam(x,stop,x,mirrorY,color);
    const reflected=beam(x,mirrorY,prismX,mirrorY,color);
    stripe(x,shutterY+.55,t=>t.lights[i]);
    const suspension=center(x,44.7,.67,.27,2.7).rect;
    suspension(0,0,6,59,ink);
    for(let j=1;j<59;j+=7) {
      suspension(1,j,4,5,bronze);suspension(2,j+2,2,2,gold);
    }
    const emitter=center(x,sourceY,.72,1.5,1.3).rect;
    emitter(12,21,9,7,ink);
    trim(emitter,0,17,33);
    emitter(4,4,25,14,ink);emitter(7,6,19,11,bronze);
    emitter(10,4,13,9,color);emitter(13,5,7,6,'#fff7d1');
    const mirror=center(x,mirrorY,.71,1.4,1.3).rect;
    pedestal(x);
    mirror(5,0,20,5,ink);mirror(12,4,7,9,bronze);
    // A diagonal silver face backed by a dark frame, tilted toward the prism.
    for(let j=0;j<20;j++){
      const u=i===0?20-j:j;
      mirror(3+u,3+j,8,2,ink);
      mirror(5+u,4+j,4,1,j<9?steel:silver);
      mirror(8+u,4+j,1,1,'#e1e9d8');
    }
    return {feed,shaft,reflected};
  });
  const output=beam(prismX,mirrorY,prismX,receiverY,'#7df3db');
  pedestal(prismX);
  const prism=center(prismX,mirrorY,.74,1.65,1.6).rect;
  prism(5,1,26,6,ink);prism(14,7,8,7,bronze);
  for(let j=0;j<24;j++){
    const half=12-Math.abs(j-12);
    prism(18-half-2,8+j,half*2+4,1,ink);
    if(half>1){
      prism(18-half,8+j,half*2,1,j>11?'#62c6cd':'#34829e');
      prism(18-half+1,8+j,half-1,1,j>11?'#c5fbde':'#5fb0bf');
    }
  }
  const motor=center(prismX,receiverY,.76,2.4,1.35).rect;
  motor(0,3,53,24,ink);motor(3,5,47,19,shade);
  trim(motor,1,21,51);trim(motor,11,0,31);
  motor(10,9,33,10,ink);motor(18,10,17,3,steel);
  const lamps=inputs.map((_,i)=>{
    const {mesh,rect}=center(prismX+(i-.5)*.8,receiverY+.06,.8,.42,.24);
    rect(0,0,9,5,i===0?'#ffc365':'#ff9670');rect(2,2,5,2,'#fff7d1');
    return mesh;
  });

  // The drive chain runs from the receiver to the pulley over the door.
  const length=door.x-prismX, chain=center(prismX+length/2,receiverY,.69,length,.32).rect;
  chain(0,0,length*22,7,ink);
  for(let u=0;u<length*22;u+=10) {
    chain(u,1,8,5,bronze);chain(u+2,2,4,3,ink);chain(u+5,3,5,1,gold);
  }
  const drop=receiverY-door.top;
  const tether=center(door.x,door.top+drop/2,.72,.32,drop+.25).rect;
  tether(0,0,7,(drop+.25)*22,ink);
  for(let j=1;j<drop*22+5;j+=7) {
    tether(1,j,5,5,bronze);tether(3,j+2,2,3,gold);
  }
  const liftGate=liftingGateArt(root,door);
  return (trial:CaveTrial,time:number)=>{
    const pulse=.79+.08*Math.sin(time*5);
    inputs.forEach(({feed,shaft,reflected},i)=>{
      feed.material.opacity=shaft.material.opacity=reflected.material.opacity=pulse;
      shaft.visible=reflected.visible=lamps[i].visible=trial.lights[i];
    });
    output.visible=trial.released;
    output.material.opacity=pulse;
    liftGate(trial.motion);
  };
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
      updates.push(faultRubble(root));
    }
  }
  if(kind==='lantern') updates.push(lanternMechanism(root,stripe));
  if(kind==='bell'){
    const dive=chevron(16,36,-Math.PI/2);
    updates.push(t=>dive.visible=!t.released);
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
    takeoffMarkers(root,vaultTakeoffs);
    rollTube(root);
  }
  if(kind==='basin'){
    stripe(43.5,44,t=>t.open);
    const arrow=chevron(45,45,Math.PI,light);
    updates.push(t=>arrow.visible=!t.open);
  }
  return (trial:CaveTrial,time:number)=>{for(const update of updates)update(trial,time);};
}
