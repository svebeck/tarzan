import * as T from 'three';
import {chainRun,quarryWheel} from './cave-trial-art.ts';
import {panel} from './woodland-art.ts';
import {ART_PIXELS} from './render-scale.ts';
import {vaultFloor,vaultRungs,windbreakLog,watchAxes,watchAngle,watchPivot,watchReach,ropeHeight,stormPhase,type Grove} from './canopy.ts';


const ink='#24132a',bark='#783324',cedar='#c3652e',gold='#ffa833',bright='#fff3a6',moss='#90c53e';
// Plot the resting slope directly on the art grid. Only rotate during the fall.
function fallingOak(root:T.Group) {
  const log=windbreakLog,s=ART_PIXELS;
  const {mesh,rect}=panel(root,0,0,.72,8,6,s);
  const c=Math.cos(log.angle),sn=Math.sin(log.angle);
  const grain=['#291323','#451a27','#652429','#82322b','#a84627','#c9612e','#e68b40','#ffbe65'];
  const w=Math.round(log.length*s),h=Math.round(log.thickness*s);
  for(let y=0;y<6*s;y++)for(let x=0;x<8*s;x++){
    const dx=x+.5-4*s,dy=y+.5-3*s;
    const u=Math.floor(dx*c+dy*sn+w/2),v=Math.floor(h/2+dx*sn-dy*c);
    const knot=u<90 ? 49 : 119;
    const d=Math.hypot((u-knot)*.58,v-15);
    const curl=4*Math.exp(-d*d/115)*(v<15 ? 1 : -1);
    const ridge=Math.floor(v+curl+1.3*Math.sin(u*.13+v*.12)+.7*Math.sin(u*.31));
    const lip=v<2 || v>h-3;
    const tip=w-1-(v>4 ? Math.floor(v/6)%3*2 : 0);
    if(u<0 || u>tip || v<0 || v>=h)continue;
    let tone=5-Math.floor(4*v/h);
    if(ridge%7===0 || ridge%7===1)tone-=2;
    if(ridge%7===2 || Math.sin(u*.3+Math.floor(ridge/7)*4)>.65)tone++;
    if(d<6)tone=d<2 ? 1 : d<4 ? 5 : 2;
    if(v<4)tone=v===1 ? 7 : 6;
    if(u>tip-8)tone=u===tip-7 ? 1 : (v%8<2 ? 5 : 7);
    if(u<5)tone=u<3 ? 5 : 2;
    if(v===0 || v>=h-2 || u===0 || u===tip || (lip && (u<3 || u>tip-3)))tone=0;
    rect(x,y,1,1,grain[tone]);
  }
  return mesh;
}

// A brass axle sunk into the deck and a steel crescent on a banded haft.
// Draw in local pixels down from the pivot, following the collision arc.
function watchAxe(root:T.Group,x:number){
  const s=ART_PIXELS,h=Math.round(watchReach*s),z=.74;
  const {mesh,rect}=panel(root,x,watchPivot,z,60/s,h/s,s);
  mesh.geometry.translate(0,-h/(2*s),0);
  mesh.position.y=watchPivot+z/7;
  const draw=(u:number,d:number,w:number,b:number,color:string)=>rect(30+u,h-d-b,w,b,color);
  draw(-5,0,10,h-15,ink);
  draw(-3,0,6,h-15,bark);
  draw(-3,0,2,h-15,cedar);
  draw(1,0,2,h-15,'#471c29');
  for(const d of [10,33,56,74]){
    draw(-6,d,12,6,ink);draw(-5,d+1,10,3,'#894026');draw(-5,d+1,7,2,gold);draw(-4,d+1,2,2,bright);
  }
  for(let d=h-28;d<h;d++)for(let u=-29;u<29;u++){
    const a=Math.abs(u+.5),depth=h-Math.hypot(u+.5,d+.5);
    const shoulder=25-a*.59,side=28-a-depth*.65;
    if(depth<0 || depth>shoulder || side<0)continue;
    const glint=(u+d)%21<4;
    const color=depth<1.6 || side<1.5 || depth>shoulder-1.6 ? ink :
      depth<3.6 ? '#fffce1' : depth<7 ? (glint?'#ffffff':'#abecff') :
      depth<9 ? '#548ac0' : depth<11 ? '#22213b' :
      depth>shoulder-3.5 ? '#91b5dc' : glint?'#51547e':'#333657';
    draw(u,d,1,1,color);
  }
  // Forged socket with a red stone and two gold rivets.
  for(let i=-9;i<=9;i++){
    const w=10-Math.abs(i);
    draw(-w,h-20+i,w*2,1,w<=2?ink:'#522137');
    if(w>2)draw(2-w,h-20+i,2*w-4,1,i<0?bright:gold);
    if(w>5)draw(5-w,h-20+i,2*w-10,1,i<0?'#ff6430':'#b62129');
  }
  for(const u of [-12,10])draw(u,h-14,2,2,gold);
  const {rect:r}=panel(root,x,watchPivot-12/s,1,32/s,26/s,s);
  r(0,12,32,14,ink);r(2,14,28,10,bark);r(2,22,28,2,gold);
  for(const u of [3,26])r(u,16,3,3,bright);
  for(let i=-11;i<=11;i++){
    const w=Math.min(11,16-Math.abs(i));
    r(16-w,12+i,2*w,1,ink);
    if(Math.abs(i)<10)r(18-w,12+i,2*w-4,1,i>6?bright:i>0?gold:cedar);
  }
  r(10,6,12,12,ink);r(12,8,8,8,'#565074');r(12,14,8,2,'#acddff');
  return mesh;
}

// The chains wind onto drums bolted to a trestle. Both posts start in
// the foundation below the platform, so they stay put throughout the ride.
function timberLift(root:T.Group,state:Grove){
  const [lift]=state.supports;
  const s=ART_PIXELS,axle=48,base=25,h=(axle-base)*s;
  const frame=panel(root,lift.x,base,-.32,8,24,s).rect;
  for(const side of [-1,1]){
    const u=4*s+side*70;
    frame(u-8,0,16,h,ink);frame(u-6,0,12,h,bark);
    frame(u-6,0,2,h,cedar);frame(u+3,0,3,h,'#4e1f29');
    for(let v=0;v<h-10;v+=13){
      frame(u-2,v,1,7,'#542029');frame(u+1,v+4,1,9,'#a94424');
    }
    for(let i=0;i<38;i++){
      const x=u-side*i,y=h-43+i;
      frame(x-5,y,11,1,ink);frame(x-3,y,7,1,bark);frame(x-3,y,2,1,cedar);
    }
    for(const v of [3,20,28,119,218,317,416,h-49,h-15]){
      frame(u-10,v,20,8,ink);frame(u-8,v+2,16,5,'#673543');
      frame(u-8,v+5,16,2,'#b76037');
      for(const pin of [-6,3])frame(u+pin,v+3,3,2,gold);
    }
  }
  frame(2,h-9,172,22,ink);
  for(const v of [-7,2]){
    frame(4,h+v,168,8,bark);frame(4,h+v+6,168,2,cedar);
    for(let i=10;i<150;i+=26)frame(i,h+v+3,17,1,'#4d1f24');
  }
  for(const u of [18,88,158]){
    frame(u-6,h-9,12,22,ink);frame(u-4,h-7,8,18,'#694054');
    for(const v of [-5,6])frame(u-2,h+v,4,3,gold);
  }
  const deck=panel(root,lift.x,0,.7,lift.width,1.3,s);
  const w=Math.round(lift.width*s),r=deck.rect;
  r(0,0,w,22,ink);
  for(const v of [2,8,14]){
    r(2,v,w-4,5,bark);r(2,v+3,w-4,2,cedar);
    for(let i=4;i<w-15;i+=17)r(i,v+1,11,1,'#4f2027');
  }
  for(let i=1;i<w;i+=18){
    r(i,16,17,5,cedar);r(i,20,17,2,bright);r(i+2,17,2,2,ink);
  }
  const drums=[-1,1].map(side=>{
    const u=w/2+side*(w/2-10),x=lift.x+side*(w/2-10)/s;
    r(u-6,0,12,27,ink);r(u-4,2,8,23,'#644156');r(u-4,2,2,23,'#a66753');
    for(const v of [4,13,22]){
      r(u-2,v,4,3,ink);r(u-2,v+1,3,2,gold);
    }
    const radius=12/s,drum=quarryWheel(root,x-side*radius,axle);
    const chain=chainRun(root,false,.43);
    return ()=>{
      chain(x,lift.y,axle-lift.y);
      drum.rotation.z=side*lift.y/radius;
    };
  });
  const plate=panel(root,36,25.72,.69,3.4,.5,s);
  plate.rect(0,0,75,11,ink);plate.rect(2,2,71,7,bark);
  plate.rect(2,6,71,3,gold);plate.rect(3,8,69,1,bright);
  for(let i=6;i<74;i+=12)plate.rect(i,2,4,3,cedar);
  return ()=>{
    plate.mesh.position.y=(state.open?25.77:25.97)+plate.mesh.position.z/7;
    plate.mesh.material.color.setHex(state.open?0x73ffaa:0xffffff);
    deck.mesh.position.y=lift.y-.35+deck.mesh.position.z/7;
    for(const update of drums)update();
  };
}

// End grain faces the player. The bark, moss and splits turn together,
// while the light, lower shadow and submerged supports stay in place.
function mossLog(root:T.Group,log:Grove['supports'][number]){
  const s=ART_PIXELS,n=Math.round(log.width*s),radius=log.width/2;
  const seed=Math.floor(log.x);
  const post=panel(root,log.x,20,-.36,2,log.y-radius-20,s).rect;
  for(const u of [4,27]){
    post(u,0,13,170,ink);post(u+2,0,9,170,bark);post(u+3,0,2,170,cedar);
    for(let v=8;v<170;v+=32){
      post(u-2,v,17,7,ink);post(u,v+1,13,5,'#754044');
      post(u+2,v+3,4,2,gold);
    }
  }
  const wood=panel(root,log.x,0,.54,log.width,log.width,s);
  const shade=panel(root,log.x,0,.55,log.width,log.width,s);
  const grain=['#7b3225','#ad4d28','#d67934','#f3a64b','#e99640','#da7733','#be5628'];
  const phase=seed*.7;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i+.5-n/2,v=j+.5-n/2,r=Math.hypot(u,v);
    if(r>n/2)continue;
    const a=Math.atan2(v,u),noise=Math.sin(i*31+j*23+seed);
    const rim=n/2-r;
    const depth=rim+Math.sin(7*a+phase)+.6*Math.sin(15*a);
    const rings=Math.hypot(u-3*Math.cos(phase),v-2*Math.sin(phase));
    const ring=rings+1.1*Math.sin(a*3+phase)+.7*Math.sin(a*6+r*.2)+noise*.32;
    const groove=Math.sin(19*a+phase+.1*r);
    const moss=Math.sin(4*a+phase)+.45*Math.sin(13*a)+noise*.18;
    let color=grain[Math.floor(Math.max(0,ring))%7];
    if(rings<3)color='#803524';
    if(depth<9)color=depth>7?'#ffbf63':depth>5.6?'#54212a':
      groove<-.75?'#3b1b26':groove>.4?'#a04423':'#743025';
    if(moss>.35 && depth<4+moss*4)color=depth>3+moss*4?'#303329':
      depth<3?'#aece43':noise>.4?'#759728':'#476426';
    // Each split tapers inward and stops before the heartwood.
    const split=Math.abs(Math.sin(a*2.5+phase+Math.floor(r/4)*.045));
    if(r>19+8*Math.sin(a*3) && split<.024+.11*r/n && depth>3)color='#612329';
    if(rim<1.6)color=ink;
    wood.rect(i,j,1,1,color);
    if(rim>=1.6 && rim<3 && v-u>25)shade.rect(i,j,1,1,'#ffe085');
    else if(v-u<-34 && rim>1)shade.rect(i,j,1,1,v-u<-46?'#260e2377':'#46122b44');
  }
  shade.mesh.material.transparent=true;
  shade.mesh.material.alphaTest=0;
  shade.mesh.material.depthWrite=false;
  return ()=>{
    wood.mesh.position.y=log.y-radius+wood.mesh.position.z/7;
    shade.mesh.position.y=log.y-radius+shade.mesh.position.z/7;
    wood.mesh.rotation.z=log.angle;
  };
}

export function canopyArt(root:T.Group,state:Grove) {
  const updates:((t:number)=>void)[]=[];
  const sprite=(x:number,y:number,w:number,h:number,z=.62)=>panel(root,x,y,z,w,h,16);
  function stripe(x:number,y:number,w=1){
    const {mesh,rect:r}=sprite(x,y,w,1.4,1.08);
    for(const v of [3,14]) {
      r(0,v,16*w,6,ink);r(0,v+1,16*w,4,gold);
      for(let u=0;u<16*w-3;u+=6) r(u,v+2,3,2,bright);
    }
    updates.push(()=>mesh.visible=!state.open && !state.progress);
  }
  function timber(x:number,y:number,width:number) {
    const {mesh,rect:r}=sprite(x,y,width,1,.56),w=Math.round(16*width);
    r(0,2,w,12,ink);r(2,0,w-4,16,ink);r(2,3,w-4,10,bark);
    for(let i=2;i<w-3;i+=4) {
      r(i,4+(i*3%7),3,2,cedar);
      r(i,11,4,3,cedar);r(i,13,4,2,gold);
    }
    for(const i of [5,w-10]) {
      r(i,1,6,14,ink);r(i+1,2,4,12,cedar);r(i+1,9,4,3,bright);
    }
    return mesh;
  }
  function rope(x:number,y:number,n:number){
    const {mesh,rect:r}=sprite(x,y,.38,n,-.35);
    r(0,0,6,n*16,ink);r(1,0,3,n*16,cedar);
    for(let j=0;j<n*16;j+=6) r(2,j,2,3,gold);
    return mesh;
  }
  if(state.kind==='oak') {
    stripe(73.5,35,3);
  } else if(state.kind==='cage') {
    stripe(69.5,44);
    const cage=sprite(71,51,2,2,-.12);
    for(const v of [1,26]) {
      cage.rect(0,v,32,5,ink);cage.rect(1,v+2,30,2,gold);
    }
    for(const u of [2,8,15,22,28]) cage.rect(u,5,3,22,cedar);
    const cable=rope(71,51,8);
    updates.push(()=>{cage.mesh.position.y=Math.max(44.9,52-state.progress);cable.position.y=cage.mesh.position.y+4;});
  } else if(state.kind==='branch') {
    stripe(58.5,45,3);
    // A timber catch on the far tree supports the broken end below the ladder.
    const {rect:r}=panel(root,67.5,44.5,-.35,3,2,ART_PIXELS);
    for(let i=0;i<32;i++){
      r(6+i,31-i,3,9,ink);r(7+i,32-i,1,5,bark);r(7+i,36-i,1,1,cedar);
    }
    r(0,32,66,11,ink);r(2,34,62,7,bark);r(2,39,62,2,cedar);
    for(const x of [4,45,57]){
      r(x,31,6,13,ink);r(x+1,33,4,9,'#744140');r(x+2,37,2,2,gold);
    }
    const trunk=fallingOak(root);
    updates.push(()=>{
      trunk.visible=state.open;
      if(!trunk.visible)return;
      const pose=windbreakLog.pose(state.progress);
      trunk.position.x=pose.x;
      trunk.position.y=pose.y+trunk.position.z/7;
      trunk.rotation.z=pose.angle-windbreakLog.angle;
    });
  } else if(state.kind==='sluice') {
    // The marker stays on the boards while the entrance seals behind the key.
    const boards=sprite(67.5,24,1,2,.81);
    for(const v of [3,20]){
      boards.rect(0,v,16,10,ink);
      for(let j=0;j<6;j++)for(let u=0;u<16;u++)
        if((u-j+16)%8<4)boards.rect(u,v+j+2,1,1,j===5?bright:gold);
    }
    const [raft]=state.supports;
    const log=timber(raft.x,raft.y-1,raft.width);
    // Keep the log visible in its recess before the water rises.
    log.position.z=.71;
    const ladder=state.sluiceLadder!;
    const drop=vaultRungs.bottom-vaultFloor,pixels=drop*ART_PIXELS;
    const rope=panel(root,ladder.x,vaultFloor,.61,1.36,drop,ART_PIXELS);
    const texture=rope.mesh.material.map!;
    for(const u of [4,23]){
      rope.rect(u,0,3,pixels,ink);
      for(let v=0;v<pixels;v+=3)rope.rect(u+1,v,1,2,cedar);
    }
    for(let v=4;v<pixels;v+=11){
      rope.rect(2,v,26,5,ink);rope.rect(3,v+1,24,3,bark);rope.rect(3,v+3,24,1,gold);
    }
    updates.push(()=>{
      boards.mesh.visible=state.progress<2;
      log.position.y=raft.y-.5+log.position.z/7;
      const length=vaultRungs.bottom-ladder.bottom;
      rope.mesh.visible=length>0;
      rope.mesh.position.y=vaultRungs.bottom-length/2+rope.mesh.position.z/7;
      rope.mesh.scale.y=texture.repeat.y=length/drop;
    });
  } else if(state.kind==='bridge') {
    stripe(47,44,2);
    const bridge=sprite(47.35,43.25,18,1.38,.67);
    bridge.mesh.geometry.translate(-9,0,0);
    for(const v of [0,17]) {bridge.rect(0,v,288,5,ink);bridge.rect(0,v+2,288,2,gold);}
    for(let u=1;u<288;u+=12) {bridge.rect(u,1,6,19,ink);bridge.rect(u+1,3,4,16,cedar);}
    updates.push(()=>{
      bridge.mesh.visible=!!state.progress;
      bridge.mesh.rotation.z=state.progress*Math.PI/2;
    });
  } else if(state.kind==='watch') {
    for(const axe of watchAxes){
      const blade=watchAxe(root,axe.x);
      updates.push(t=>{blade.rotation.z=watchAngle(axe,t);});
    }
  } else if(state.kind==='storm'){
    const bolt=sprite(54.5,15,3,36,.75);
    for(let v=0;v<576;v+=3){
      const u=Math.round(20+Math.sin(v*.12)*7+Math.sin(v*.34)*4);
      bolt.rect(u-3,v,13,4,'#748aff');bolt.rect(u,v,6,4,'#efffff');
    }
    bolt.mesh.material.transparent=true;bolt.mesh.material.alphaTest=0;
    bolt.mesh.material.depthWrite=false;
    updates.push(t=>{
      const phase=stormPhase(t);
      bolt.mesh.visible=phase>-1.05;
      bolt.mesh.material.opacity=phase>0?.96:.18+.12*Math.sin(t*35);
    });
  } else if(state.kind==='rope') {
    const span=40;
    const cable=sprite(49,38.85,span,.32,.5);
    cable.rect(0,0,640,5,ink);cable.rect(0,2,640,2,gold);
    cable.mesh.geometry.dispose();
    cable.mesh.geometry=new T.PlaneGeometry(span,.32,48,1);
    const pos=cable.mesh.geometry.attributes.position,rest=pos.clone();
    const gauge=sprite(0,0,2,.38,1.4),bead=sprite(0,0,.32,.5,1.41);
    gauge.rect(0,0,32,6,ink);gauge.rect(2,2,28,2,'#ee6540');gauge.rect(9,2,14,2,moss);
    bead.rect(0,0,5,8,bright);
    updates.push(t=>{
      for(let i=0;i<pos.count;i++) pos.setY(i,rest.getY(i)+ropeHeight(t,49+rest.getX(i))-39);
      pos.needsUpdate=true;
      const s=state.supports[0];
      gauge.mesh.visible=bead.mesh.visible=!!(s.hearts && state.balance);
      gauge.mesh.position.set(s.x,s.y+2.2,1.4);
      bead.mesh.position.set(s.x+state.balance*.9,s.y+2.2,1.41);
    });
  } else if(state.kind==='lift'){
    updates.push(timberLift(root,state));
  } else if(state.kind==='logs'){
    for(const log of state.supports)updates.push(mossLog(root,log));
  }
  return (time:number)=>{for(const update of updates) update(time);};
}
