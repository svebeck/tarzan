import * as T from 'three';
import {glow as lightSprite} from './art.ts';
import {panel} from './woodland-art.ts';
import {takeoffMarkers} from './desert-art.ts';
import {basinRig, bellX, faultBase, faultFloor, faultGap, faultLastBreak, lanternRig, quarryBraces, vaultTakeoffs, vaultTube, type CaveTrial} from './cave-trials.ts';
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

function faultPillar(root:T.Group) {
  const floor=faultFloor(faultBase),hinge=faultBase+1;
  const pivot=new T.Group();
  pivot.position.set(hinge,floor,0);
  root.add(pivot);
  // Build the pillar from individual courses. Their local X points down
  // after the fall, so the same stones can break loose on impact.
  const blocks=Array.from({length:10},(_,i)=>{
    const {mesh,rect:r}=panel(pivot,-.5,i,.74,1,1,22);
    r(0,0,22,22,ink);r(1,1,20,20,'#38243c');r(1,5,20,16,'#543650');
    r(1,20,20,1,'#a46771');r(2,7,1,13,'#784a5f');r(18,3,2,16,'#442d46');
    r(4+i*5%9,14,5,1,'#875465');r(6+i*7%8,8,4,2,'#432942');
    for(let j=0;j<7+i%4;j++){
      const x=4+i*7%10+Math.floor(j*.5)+(j%4===2?2:0);
      r(x,21-j,2,1,ink);r(x+2,21-j,1,1,'#925a60');
    }
    if(i===0 || i===9)trim(r,0,i===0?0:15,22);
    return {mesh,y:mesh.position.y};
  });
  return (trial:CaveTrial)=>{
    pivot.rotation.z=-(trial.motion**2)*Math.PI/2;
    blocks.forEach(({mesh,y},i)=>{
      const age=Math.max(0,trial.faultAge-.12-i*.034);
      mesh.visible=!trial.open || trial.faultImpact && age<1.6;
      mesh.position.x=-.5+age*(10*age-1.6-(i%3)*.65);
      mesh.position.y=y+age*(i-4)*.37;
      mesh.rotation.z=age*(i%2?1:-1)*(1+i%3*.56);
    });
  };
}

function faultCracks(root:T.Group){
  // One strip per ledge, split at the hinge because the two halves fall
  // in opposite directions. Clip both ends as the crack and rubble advance.
  const strips:{start:number;end:number;mesh:ReturnType<typeof panel>['mesh']}[]=[];
  for(let start=5;start<=faultLastBreak;){
    if(faultGap(start)){start++;continue;}
    const floor=faultFloor(start);
    let end=start+1;
    while(end<=faultLastBreak && end!==faultBase && !faultGap(end) && faultFloor(end)===floor)end++;
    const width=end-start;
    const {mesh,rect:r}=panel(root,(start+end)/2,floor-2,.82,width,2,22);
    for(let x=0;x<width*22;x++){
      const u=start*22+x;
      const y=32+Math.round(4*Math.sin(u*.27)+3*Math.sin(u*.13)+Math.sin(u*1.6));
      r(x,y,1,3,'#1b0e22');r(x,y+3,1,1,'#ca8072');
    }
    for(let i=0;i<width;i++){
      const seed=start+i;
      const depth=30+seed*7%10;
      for(let j=0;j<depth;j++){
        const x=i*22+7+seed*3%7+Math.round(3*Math.sin(j*.35+seed)+2*Math.sin(j*.64));
        r(x,42-j,3,1,'#140c1a');r(x+3,42-j,1,1,j<13?'#ed9f74':'#925a60');
      }
    }
    strips.push({start,end,mesh});
    start=end;
  }
  return (trial:CaveTrial)=>{
    for(const {start,end,mesh} of strips){
      let left=start,right=end;
      while(left<right && !trial.faultCracked(left))left++;
      mesh.visible=left<right;
      if(!mesh.visible)continue;
      while(!trial.faultCracked(right-1))right--;
      mesh.position.x=(left+right)/2;
      const map=mesh.material.map!;
      map.offset.x=(left-start)/(end-start);
      mesh.scale.x=map.repeat.x=(right-left)/(end-start);
    }
  };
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
  const columns=24,lifetime=1.65;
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
    let active=0;
    for(let column=trial.front;column>=5;column--){
      const age=trial.faultBreakAge(column);
      if(age>=lifetime)continue;
      const facesForColumn=faces[column%faces.length];
      fragments[active++].forEach((mesh,piece)=>{
        mesh.visible=true;
        const side=piece===0 ? 1 : -1;
        const spin=.85+Math.abs(column%5)*.24;
        mesh.material=facesForColumn[piece].material;
        mesh.position.set(column+.5+side*age*.64,
          faultFloor(column)-1+side*.07*age-(piece===0 ? 5.2 : 6.7)*age*age,.68);
        mesh.rotation.z=side*spin*age;
      });
      if(age<.19 && !dust.visible) {
        dust.visible=true;
        dust.position.set(column+.5,faultFloor(column)-.70-age*1.6,.76);
        dust.scale.setScalar(.9+age*2.7);
      }
    }
    for(;active<columns;active++)for(const mesh of fragments[active])mesh.visible=false;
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

export function liftingGateArt(root:T.Group,door:{x:number;bottom:number;top:number;width:number},chainDriven=false) {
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
  const wheel=chainDriven ? quarryWheel(root,door.x,door.top+.49) : motor();
  function motor(){
    const gear=center(door.x,door.top+.49,.89,.73,.73);
    gear.rect(0,3,16,10,ink);gear.rect(3,0,10,16,ink);
    gear.rect(2,5,12,6,gold);gear.rect(5,2,6,12,gold);gear.rect(6,6,4,4,shade);
    return gear.mesh;
  }
  const map=slab.material.map!;
  const doorCenter=slab.position.y;
  return (lift:number,rotation=-lift*Math.PI*4)=>{
    const remaining=1-lift;
    slab.visible=remaining>0;
    slab.scale.y=remaining;
    slab.position.y=doorCenter+size*lift/2;
    map.repeat.y=remaining;
    wheel.rotation.z=rotation;
  };
}

function lanternMechanism(root:T.Group,texture:T.Texture,stripe:(x:number,y:number,cut:(trial:CaveTrial)=>boolean)=>void) {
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
  const motor=center(prismX,receiverY,.86,3.5,1.9).rect;
  motor(0,4,77,34,ink);motor(3,6,71,29,shade);
  trim(motor,0,35,77);trim(motor,4,3,69);trim(motor,25,0,27);
  for(const x of [3,68]){
    motor(x,10,6,25,ink);motor(x+1,10,4,25,bronze);motor(x+1,10,1,25,gold);
    for(const y of [12,30])motor(x+2,y,2,2,silver);
  }
  motor(22,27,33,8,ink);
  motor(9,12,59,14,ink);
  // The brass fins heat up in sequence from the prism out to the drive.
  const coils=Array.from({length:9},(_,i)=>{
    motor(12+i*6,14,5,10,steel);motor(13+i*6,15,3,8,shade);
    const fin=center(prismX+(i-4)*6/22,receiverY-2/22,.9,5/22,10/22);
    fin.rect(0,0,5,10,'#ed5a19');fin.rect(1,1,3,8,'#ffb537');fin.rect(2,2,1,6,'#fff7c0');
    return fin.mesh;
  });
  const heat=lightSprite(texture,0xff8427,7,4,prismX,receiverY,.97,0);
  root.add(heat);
  const lamps=inputs.map((_,i)=>{
    const {mesh,rect}=center(prismX+(i-.5)*.8,receiverY+.43,.9,.42,.24);
    rect(0,0,9,5,i===0?'#ffc365':'#ff9670');rect(2,2,5,2,'#fff7d1');
    return mesh;
  });

  const radius=12/22,driveX=prismX+2,axleY=receiverY-radius;
  const drive=quarryWheel(root,driveX,axleY);
  const pulley=quarryWheel(root,door.x,axleY);
  const chain=chainRun(root,true),tether=chainRun(root);
  const liftGate=liftingGateArt(root,door);
  return (trial:CaveTrial,time:number)=>{
    const pulse=.79+.08*Math.sin(time*5);
    inputs.forEach(({feed,shaft,reflected},i)=>{
      feed.material.opacity=shaft.material.opacity=reflected.material.opacity=pulse;
      shaft.visible=reflected.visible=lamps[i].visible=trial.lights[i];
    });
    output.visible=trial.released;
    const t=trial.hoistTime,{warmStart,chainStart,liftStart}=lanternRig;
    const charge=T.MathUtils.smoothstep(t,warmStart,chainStart);
    coils.forEach((fin,i)=>fin.visible=charge>(Math.abs(i-4)+.25)/5);
    heat.material.opacity=charge*(trial.open ? .28 : pulse);
    output.material.opacity=.55+(pulse-.55)*charge;
    // Take up slack before the load moves. The top links travel left
    // towards the receiver while the hanging links travel up.
    const travel=2*T.MathUtils.smoothstep(t,chainStart,liftStart)+trial.motion*(door.top-door.bottom);
    drive.rotation.z=pulley.rotation.z=travel/radius;
    chain(driveX,receiverY,door.x-driveX,-travel);
    tether(door.x+radius,door.top+.26,axleY-door.top-.26,travel);
    liftGate(trial.motion,travel/radius);
  };
}

export function quarryWheel(root:T.Group,x:number,y:number){
  const {mesh,rect:r}=panel(root,x,y-15/22,.88,30/22,30/22,22);
  // Bronze teeth, a recessed iron rim and four spokes around the axle.
  for(let j=0;j<30;j++)for(let i=0;i<30;i++){
    const u=i-14.5,v=j-14.5,d=Math.hypot(u,v);
    const tooth=Math.cos(12*Math.atan2(v,u))>0;
    const edge=tooth?15:12;
    if(d>edge)continue;
    const lit=v>u;
    const color=d>edge-1 || d<9 && d>7 ? ink :
      d>10 ? (lit?gold:bronze) : d>8 ? (lit?light:gold) :
      Math.min(Math.abs(u),Math.abs(v))<2 ? bronze : '#342137';
    r(i,j,1,1,color);
  }
  r(10,11,10,8,ink);r(11,10,8,10,ink);
  r(12,12,6,6,bronze);r(12,14,6,4,gold);r(13,16,4,2,light);
  return mesh;
}

// Each run repeats a pair of interlocked links. Retract from either end
// without stretching the links or creating a mesh for every link.
export function chainRun(root:T.Group,horizontal=false,z=.84){
  const {mesh,rect:r}=panel(root,0,0,z,7/22,12/22,22);
  r(0,1,7,8,ink);r(1,0,5,10,ink);
  r(1,2,5,6,'#ad5931');r(2,1,3,8,gold);r(2,3,3,4,ink);
  r(1,4,1,4,light);r(2,8,3,1,light);
  r(2,7,3,5,ink);r(3,8,1,4,'#ffb857');r(3,0,1,2,'#ffb857');
  const map=mesh.material.map!;
  map.wrapT=T.RepeatWrapping;
  if(horizontal)mesh.rotation.z=-Math.PI/2;
  return (x:number,y:number,length:number,travel=0)=>{
    const pixels=Math.round(length*22);
    mesh.visible=pixels>0;
    if(!mesh.visible)return;
    mesh.scale.y=map.repeat.y=pixels/12;
    map.offset.y=-Math.round(travel*22)/12;
    mesh.position.x=x+(horizontal?pixels/44:0);
    mesh.position.y=y+(horizontal?0:pixels/44)+mesh.position.z/7;
  };
}

function basinHoist(root:T.Group){
  const {wheel,door,plug}=basinRig;
  const {mesh,rect:r}=panel(root,wheel.x,wheel.y-2,.72,4,4,22);
  // Oak buckets with iron shoes. The open spokes let the falling water
  // show through behind the paired rims.
  for(let j=0;j<88;j++)for(let i=0;i<88;i++){
    const u=i-43.5,v=j-43.5,d=Math.hypot(u,v);
    const a=Math.round(Math.atan2(v,u)*6/Math.PI)*Math.PI/6;
    const along=u*Math.cos(a)+v*Math.sin(a),side=-u*Math.sin(a)+v*Math.cos(a);
    let c='';
    if(Math.abs(side)<3 && along<35)c=Math.abs(side)>2?ink:side>0?'#d58843':'#78381f';
    if(d>27 && d<35)c=d<28.5 || d>33.5?ink:d<30?'#efaa56':d<32?'#a35029':'#673126';
    if(along>=32 && along<43 && Math.abs(side)<6){
      c=along<33 || along>42 || Math.abs(side)>5?ink:along>40?'#ffcd79':
        along>38?'#a9512a':along>37?ink:side>2?'#e08a46':'#883e24';
    }
    if(d>17 && d<21)c=d>18 && d<20?'#af6645':ink;
    if(along>28 && along<32 && Math.abs(side)<2)c=along>30?light:bronze;
    if(c)r(i,j,1,1,c);
  }
  const hub=quarryWheel(root,wheel.x,wheel.y);
  const turn=quarryWheel(root,door.x,wheel.y);
  const across=chainRun(root,true),up=chainRun(root);
  const gate=liftingGateArt(root,door,true);
  const radius=12/22;
  // A short lip guides the stream onto the downhill paddles.
  const lip=panel(root,plug.x-.48,plug.y-.28,.78,1.22,.3,22).rect;
  trim(lip,0,0,27);
  // The fluid surface renderer pools partial cells at the bottom of a
  // shaft. Draw the falling sheet between the spout and the paddles.
  const spout=panel(root,plug.x-.25,plug.y,.8,1.5,.32,22);
  spout.rect(0,0,33,5,'#16899d');spout.rect(2,4,28,2,'#36e8f7');spout.rect(5,5,11,2,'#cbffff');
  const sheet=panel(root,plug.x-.67,0,.68,.82,1,22);
  sheet.rect(0,0,18,22,'#106779');sheet.rect(1,0,14,22,'#1394a7');
  sheet.rect(2,0,3,22,'#43e4f2');sheet.rect(11,0,2,22,'#1dbfc9');
  for(let i=0;i<5;i++)sheet.rect(2+i*3,(i*7)%17,1,5,i%2?'#50f3ff':'#c3ffff');
  const stream=sheet.mesh.material.map!;
  stream.wrapT=T.RepeatWrapping;
  const spray=Array.from({length:12},(_,i)=>{
    const drop=panel(root,0,0,.92,3/22,5/22,22);
    drop.rect(0,0,3,4,'#47dbe9');drop.rect(1,2,2,3,'#e1ffff');
    return drop.mesh;
  });
  return (trial:CaveTrial)=>{
    const travel=trial.motion*(door.top-door.bottom),angle=travel/radius;
    mesh.rotation.z=hub.rotation.z=turn.rotation.z=angle;
    across(door.x,wheel.y-radius,wheel.x-door.x,travel);
    up(door.x-radius,wheel.y,door.top+.49-wheel.y,-travel);
    gate(trial.motion,angle);
    const height=Math.min(plug.y-wheel.y,trial.hoistTime*20);
    spout.mesh.visible=sheet.mesh.visible=trial.basinFlow>0;
    spout.mesh.scale.y=sheet.mesh.scale.x=Math.sqrt(trial.basinFlow);
    spout.mesh.position.y=plug.y+.8/7+.16*spout.mesh.scale.y;
    sheet.mesh.position.y=plug.y+.68/7-height/2;
    sheet.mesh.scale.y=stream.repeat.y=height;
    stream.offset.y=Math.floor(trial.hoistTime*165)/22;
    spray.forEach((drop,i)=>{
      const age=(trial.hoistTime*(2+i%3*.45)+i*.47)%1;
      drop.visible=trial.hoistTime>.1 && i<trial.basinFlow*12;
      drop.position.x=plug.x-.5+Math.sin(i*17)*age*.65;
      drop.position.y=wheel.y+1.25+age*(1.9+i%4*.34)-age*age*4.5;
    });
  };
}

function quarryHoist(root:T.Group,index:number){
  // The upper anchor reaches the far band. The lower runs just under the
  // top landing to the near band, leaving both ladder openings clear.
  const axle=index===0?46:41.25,foot=quarryBraces[index]+1.92;
  const band=index===0?30.93:22.07,radius=12/22;
  const left=19.5+radius,right=band-radius;
  const anchor=chainRun(root),span=chainRun(root,true),hanger=chainRun(root);
  const first=quarryWheel(root,left,axle),last=quarryWheel(root,right,axle);
  return (trial:CaveTrial)=>{
    const cut=trial.quarryAge-trial.braceCutAt[index];
    const reel=T.MathUtils.smoothstep(cut,0,.48);
    const takeUp=T.MathUtils.smoothstep(cut,0,.23);
    const end=trial.bridgeY+3.75;
    const wound=(axle-foot+right-left)*reel;
    const rise=Math.min(axle-foot,wound),across=wound-rise;
    anchor(19.5,foot+rise,axle-foot-rise);
    span(left+across,axle+radius,right-left-across);
    hanger(band,end+(axle-end)*takeUp,(axle-end)*(1-takeUp));
    // Let each axle stop on a whole turn so the teeth stay crisp at rest.
    first.rotation.z=-2*Math.PI*rise/(axle-foot);
    const payout=T.MathUtils.lerp(37-trial.bridgeY,1,takeUp);
    last.rotation.z=-Math.PI/2*payout-2*Math.PI*across/(right-left);
  };
}

// These are the same pixel panels as the ladders. The renderer caches them
// between visits, so all moving parts use the current run's state.
export function caveTrialArt(root:T.Group,level:AuthoredLevel,texture:T.Texture){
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
  if(kind==='quarry'){
    for(const [i,y] of quarryBraces.entries()){
      updates.push(quarryHoist(root,i));
      // A fractured stone pin clamped between two riveted collars.
      const {mesh,rect:r}=panel(root,19.5,y,.79,1,2,22);
      r(1,0,20,44,ink);
      r(3,3,16,38,'#493044');
      r(4,4,12,36,'#825349');
      r(4,4,3,36,'#bf7951');
      for(const v of [7,27]){
        r(1,v,20,10,ink);
        for(let row=0;row<8;row++)for(let u=2;u<20;u++){
          if((u-row+10)%10<5)r(u,v+1+row,1,1,row<2?gold:light);
        }
      }
      for(const [j,u] of [15,13,11,9,10,12,10,8,7,5].entries()){
        r(u,26-j,4,1,ink);r(u+4,26-j,1,1,'#ffb554');
      }
      trim(r,0,0,22);trim(r,0,37,22);
      updates.push(t=>mesh.visible=!t.lights[i]);
    }
    const pivot=new T.Group();
    root.add(pivot);
    const w=11,h=4;
    const {rect:r}=panel(pivot,w/2,0,.7,w,h,22);
    // Banded courses of stone on the falling face.
    const width=w*22,height=h*22;
    r(0,0,width,height,ink);
    for(let j=1;j<height;j+=14)for(let i=j%4===1?-15:1;i<width;i+=32){
      r(i,j,31,13,'#39243e');r(i,j+5,31,8,'#513451');
      r(i+2,j+12,27,1,'#986065');r(i+1,j+1,1,11,'#66405c');
      r(i+6,j+5,7,2,'#432942');r(i+24,j+9,4,1,'#805165');
    }
    for(const y of [0,height-8])trim(r,0,y,width);
    for(const u of [18,width-29]){
      r(u,0,11,height,ink);r(u+2,1,7,height-2,bronze);
      for(let j=0;j<height;j+=16)trim(r,u-1,j,13);
    }
    updates.push(t=>pivot.position.set(21,t.bridgeY,0));
  }
  if(kind==='fault'){
    stripe(faultBase+.5,faultFloor(faultBase),t=>t.released);
    updates.push(faultPillar(root),faultCracks(root));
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
  if(kind==='lantern') updates.push(lanternMechanism(root,texture,stripe));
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
    stripe(basinRig.plug.x+.5,basinRig.plug.y,t=>t.released);
    updates.push(basinHoist(root));
  }
  return (trial:CaveTrial,time:number)=>{for(const update of updates)update(trial,time);};
}
