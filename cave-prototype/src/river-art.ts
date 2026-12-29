import * as T from 'three';
import {LIQUID_FRONT,noise} from './art.ts';
import {stormFlash} from './storm-art.ts';
import {fallingSheet} from './fall-art.ts';
import {panel} from './woodland-art.ts';
import {templeJaw} from './temple-jaw.ts';
import {liftingGateArt} from './cave-trial-art.ts';
import {templeScaleArt} from './temple-scale-art.ts';
import {goldenOrchid} from './golden-orchid.ts';
import {holdingCell} from './mangrove-cell.ts';
import {type RiverTrial,coilGate,jungleFalls,gardenBloomTicks,jaws,briars,briarTip,runeCycle,riverRoot} from './river-trial.ts';

type Brush=ReturnType<typeof panel>['rect'];
const ink='#20182c',bronze='#99441f',gold='#ffad25',shine='#fff3a1';
const moss='#125047',leaf='#419343',lime='#b5e840',jade='#48ffcd';

function gem(r:Brush,x:number,y:number,n:number,tint:string) {
  for(let i=-n;i<=n;i++) {
    const w=n-Math.abs(i);
    r(x-w,y+i,2*w+1,1,ink);
    if(w>0)r(x-w+1,y+i,2*w-1,1,i<0?bronze:tint);
  }
  r(x-1,y+1,2,2,shine);
}

// The exposed joint is the landing surface. The rest curves behind the water
// so swimmers can pass in front of the skeleton.
function fossilRib(root:T.Group,p:RiverTrial['pads'][number],bend:number) {
  const scale=22,bed=18,h=Math.round((p.y-bed)*scale),w=Math.round(p.width*scale);
  const {rect:r}=panel(root,p.x,bed,LIQUID_FRONT+.012,p.width+4,p.y-bed,scale);
  const left=2*scale,mid=left+w/2;
  const shade='#563747',umber='#905953',sand='#cc916b',bone='#f0c98b',light='#fff1bc';
  for(let y=0;y<h-12;y++){
    const t=y/(h-12),curve=1-t;
    const center=mid+Math.round(bend*curve*(156*t-36));
    const radius=11+Math.round(9*curve**3+12*t**9);
    const u=center-radius;
    r(u,y,2*radius,1,ink);
    r(u+2,y,2*radius-4,1,shade);
    r(u+3,y,2*radius-8,1,umber);
    r(u+4,y,radius,1,sand);
    r(u+5,y,6,1,bone);
    if(t>.75)r(u+6,y,2,1,light);
    if(y%23<13)r(center+2,y,2,1,umber);
  }
  // Rounded knuckles with a worn central groove and chipped enamel.
  for(let v=0;v<21;v++){
    const inset=Math.round(12*(1-v/20)**3)+Math.max(0,v-17);
    const x=left+inset,n=w-2*inset,y=h-21+v;
    r(x,y,n,1,ink);
    if(v===0)continue;
    r(x+2,y,n-4,1,v<4?shade:v<8?umber:v<13?sand:v<18?bone:light);
    r(x+n-7,y,5,1,v<9?shade:v<17?umber:sand);
    const seam=mid+bend*(5+Math.floor(v/5));
    r(seam,y,3,1,v<7?shade:v<15?umber:sand);
    r(seam-2,y,2,1,v<10?sand:light);
  }
  for(const [dx,dy] of [[-18,8],[-14,10],[14,12],[-4,13],[17,9]]){
    r(mid+dx*bend,h-dy,3,2,umber);r(mid+dx*bend,h-dy-1,3,1,bone);
  }
  for(let i=0;i<11;i++)r(mid-bend*(11+Math.floor(i/3)-(i>5?4:0)),h-1-i,2,1,shade);
  for(const dx of [-26,-21,-17,22]){
    const x=mid+dx*bend,y=h-(dx===-21?15:9);
    r(x,y,5,h-y,moss);r(x,y+3,4,h-y-4,leaf);r(x,y+5,2,3,lime);
  }
}

export function stoneEgg() {
  const {mesh,rect:r}=panel(new T.Group(),0,0,0,1,1,20);
  for(let i=0;i<20;i++) {
    const w=Math.round((10-i*.12)*Math.sqrt(1-((i-9)/10)**2));
    r(10-w,i,2*w,1,ink);
    r(11-w,i,2*w-2,1,i===4||i===14?gold:'#386059');
    if(w>=5)r(12-w,i,2*w-7,1,i===4||i===14?shine:'#91b086');
  }
  gem(r,10,9,5,jade);r(5,12,2,3,shine);
  return mesh;
}

function deck(r:Brush,w:number,kind:RiverTrial['pads'][number]['kind'],last:boolean) {
  const lily=kind==='lily',flower=kind==='flower';
  if(lily||flower||kind==='orchid') {
    const colors=lily?[moss,leaf,lime]:flower?['#795698','#ffbed3','#fffadd']:['#941855','#ff488c','#ffbeac'];
    r(4,6,w-8,6,ink);r(8,4,w-16,3,moss);
    for(let i=0;i<w-9;i+=7) {
      const v=6+Math.round(Math.cos(i*.23)*2);
      r(i+2,v-2,8,4,moss);r(i+3,v,7,2,leaf);
      r(i+3,v+1,4,1,lime);
    }
    // Layer overlapping petals with raised tips above the landing line.
    for(let i=0;i<w-5;i+=9) {
      const tip=Math.round((i-w/2)*.10);
      for(let j=0;j<10;j++) {
        const u=Math.round(i+tip*j/10),radius=j<6?j+1:10-j;
        r(u+4-radius,j+5,2*radius+1,2,ink);
        r(u+5-radius,j+5,2*radius-1,2,colors[j<4?0:j<8?1:2]);
        if(j>2 && j<8)r(u+3,j+5,2,1,colors[2]);
      }
    }
    r(1,12,w-2,1,colors[2]);
    gem(r,w/2,8,5,lily?jade:gold);
    return;
  }
  const boat=kind==='raft'||kind==='log';
  const rim=last?gold:boat?'#e79a46':'#97bc85';
  r(0,4,w,9,ink);r(3,2,w-6,3,ink);
  for(let i=1;i<w-3;i+=13) {
    const len=Math.min(12,w-i-1);
    r(i,4,len,8,boat?'#783932':'#304050');
    r(i,8,len,3,boat?'#bb6430':'#587879');
    r(i,11,len,2,rim);r(i+1,6,4,1,ink);
  }
  for(const u of [4,w-9]) {
    r(u-1,2,7,11,ink);r(u,3,5,10,bronze);r(u,6,3,7,rim);r(u,11,4,2,shine);
  }
  if(kind==='slab')for(const x of [w/4,3*w/4]) {
    r(x,5,4,4,ink);r(x+1,9,6,3,ink);
    for(let j=0;j<3;j++)r(x+1+2*j,10,1,2,shine);
  }
  if(!boat)gem(r,w/2,7,5,rim);
}

export function jungleLandmarks(root:T.Group,id:number) {
  if(id===25) {
    const {rect:r}=panel(root,14.4,29.8,.72,2,12,16);
    for(let i=0;i<190;i++) {
      const u=15+3*Math.sin(i/11);
      r(u-2,i,6,1,ink);r(u,i,3,1,leaf);
      if(i%11===2) {
        const d=i%2?1:-1;
        for(let j=0;j<7;j++){
          r(u+d*j,i-j,4,7-j,moss);
          r(u+d*j,i+3-j,3,4-Math.floor(j/2),lime);
        }
      }
    }
  }
  if(id===156) {
    const {mesh,rect:r}=panel(root,51.5,28,-.35,9,3,16);
    r(0,0,144,48,'#a2f9ff');
    mesh.material.transparent=true;mesh.material.depthWrite=false;
    mesh.material.alphaTest=0;
    return (t:number)=>{mesh.material.opacity=stormFlash(t)*.66;};
  }
  if(id!==34)return;
  const motes=Array.from({length:14},()=>{
    const {mesh,rect:r}=panel(root,0,0,.7,.25,.25,16);
    r(0,1,4,2,'#61dbff');r(1,0,2,4,'#61dbff');
    r(1,1,2,2,moss);r(0,2,2,1,'#ffffff');
    return mesh;
  });
  return (t:number)=>motes.forEach((m,i)=>{
    const phase=(i*.382+t*.35)%1;
    const x=73+Math.sin(i+3*phase)*.64;
    const y=21.25+3.7*phase;
    m.position.set(x,y,.7);m.scale.setScalar(.38+.6*Math.sin(phase*Math.PI));
  });
}

// A matching jewel on the binding and each landing ties the spell to the cut.
function runeJewel(r:Brush,x:number,y:number,warning=false){
  gem(r,x,y,8,gold);
  gem(r,x,y,6,warning?gold:jade);
  r(x-1,y-3,3,7,warning?shine:'#cdffff');
  r(x-2,y,5,1,'#ffffff');
}

function runePlatform(root:T.Group,p:RiverTrial['pads'][number]){
  const width=Math.round(p.width*22),mid=width/2;
  const decks=[false,true].map(warning=>{
    const {mesh,rect:r}=panel(root,p.x,p.y-1,.78,p.width,1,22);
    const edge=warning?gold:jade,light=warning?shine:'#e5ffff';
    // Shallow stepped wings taper into the central pendant.
    for(let i=0;i<mid;i++){
      const depth=Math.min(9,Math.floor(i/2)+3,6+Math.floor((mid-i)/7));
      for(const x of [i,width-1-i]){
        r(x,22-depth,1,depth,ink);
        r(x,24-depth,1,depth-3,'#49377e');
        r(x,23-depth,1,1,i%12<8?bronze:gold);
        r(x,19,1,2,edge);
        if(i%13<3)r(x,18,1,1,light);
      }
    }
    r(1,21,width-2,1,light);
    for(const dir of [-1,1]){
      for(let j=0;j<13;j++){
        const x=mid+dir*(j+5),y=11+Math.floor(j/3);
        r(x,y-1,1,4,ink);r(x,y,1,2,j<6?gold:shine);
      }
      gem(r,mid+dir*27,15,3,edge);
    }
    runeJewel(r,mid,12,warning);
    return mesh;
  });
  const {mesh,rect:r}=panel(root,p.x,p.y-1.5,.82,p.width+1,3,22);
  const texture=mesh.material.map!,ctx=texture.image.getContext('2d')!;
  mesh.material.transparent=true;
  mesh.material.depthWrite=false;
  mesh.material.alphaTest=0;
  let last=-1;
  return ()=>{
    const age=p.timer,warning=age>=runeCycle.warn;
    decks[0].visible=!!p.hearts && !warning;
    decks[1].visible=!!p.hearts && warning;
    mesh.visible=age>0 && age<runeCycle.end;
    const frame=Math.floor(age/3);
    if(!mesh.visible || frame===last)return;
    last=frame;
    ctx.clearRect(0,0,width+22,66);
    // Gather sparks into the edge, then scatter them as soon as support ends.
    const spread=age<runeCycle.form ? 1-age/runeCycle.form :
      Math.max(0,(age-runeCycle.fade)/(runeCycle.end-runeCycle.fade));
    const tint=warning?gold:jade;
    ctx.globalAlpha=1-spread;
    for(let j=1;j<=6;j++)r(11-j,32-j,width+2*j,2*j,tint+'16');
    for(let i=0;i<(!p.hearts?34:warning?17:8);i++){
      const t=(frame+i*i*3+i*7)%17,x=11+(i*37)%width;
      const y=32+(p.hearts ? t : (i%2?1:-1)*spread*(12+i*11%20));
      r(x-1,y-1,3,3,tint+'88');
      if(t<4){
        r(x-2,y,5,1,tint);r(x,y-3,1,7,tint);
      }
      r(x,y,1,1,'#ffffff');
    }
    texture.needsUpdate=true;
  };
}

function gardenFlower(root:T.Group,trial:RiverTrial){
  const [flower]=trial.pads;
  const plug=panel(root,21.5,28,.89,1,1,22);
  plug.rect(0,3,22,13,ink);
  for(let y=0;y<8;y++)for(let x=0;x<22;x++){
    if((x-y+12)%12<6)plug.rect(x,y+5,1,1,y>5?shine:gold);
  }
  // The runner dips into the spill at the bank and curls round the stem.
  const runner=panel(root,24,24.5,.63,5,1.5,22).rect;
  for(let u=11;u<110;u++){
    const v=25+Math.round(3*Math.sin(u/13))-Math.min(11,Math.max(0,u-51));
    runner(u,v-3,1,7,ink);runner(u,v-2,1,5,leaf);runner(u,v+1,1,1,lime);
    if(u%18===0){runner(u,v+2,9,4,moss);runner(u+3,v+5,8,2,leaf);}
  }
  // Reveal rows of stalk from the riverbed up, keeping the leaves at native scale.
  const stalk=panel(root,flower.x,19,LIQUID_FRONT+.014,3,17,22);
  for(let y=0;y<17*22;y++){
    const u=31+4*Math.sin(y/17);
    stalk.rect(u-7,y,15,1,ink);stalk.rect(u-5,y,11,1,moss);
    stalk.rect(u-3,y,5,1,leaf);stalk.rect(u-2,y,1,1,lime);
    if(y%36===8){
      const side=y%72===8?1:-1;
      for(let i=0;i<21;i++){
        const v=y+Math.round(i*.7),h=Math.min(i+1,21-i,6);
        stalk.rect(u+side*(4+i),v-h,1,2*h+1,moss);
        stalk.rect(u+side*(4+i),v,1,h,leaf);
        stalk.rect(u+side*(4+i),v+h-1,1,1,lime);
      }
    }
  }
  const petals=Array.from({length:6},(_,frame)=>{
    const {rect:r,mesh}=panel(root,flower.x,flower.base-1,.78,flower.width,2,22);
    // Flat green leaves support the player even while the bud is closed.
    for(let i=0;i<55;i++){
      const v=5+Math.round(i*i/220);
      for(const u of [54-i,55+i]){
        r(u,v,1,22-v,ink);r(u,v+2,1,20-v,moss);
        r(u,Math.floor((v+22)/2),1,3,leaf);r(u,21,1,1,lime);
      }
    }
    for(const dir of [-1,1])for(let petal=3;petal>=0;petal--){
      const reach=(petal+1)*(2+frame*2);
      const height=26-frame*2-petal;
      for(let y=0;y<height;y++){
        const t=y/height,w=Math.round(1+8*Math.sin(t*Math.PI));
        const x=55+dir*Math.round(reach*t+3*petal*(1-t));
        r(x-w,12+y,2*w+1,1,ink);
        r(x-w+1,12+y,2*w-1,1,t<.32?'#9c4379':t<.68?'#ff9da7':'#fff7cd');
        if(t>.36 && w>=4)r(x-2,12+y,3,1,'#fffada');
      }
    }
    if(frame>2)gem(r,55,21,5,gold);
    return mesh;
  });
  return ()=>{
    plug.mesh.visible=!trial.open;
    const length=flower.y-19;
    stalk.mesh.scale.y=length/17;
    stalk.mesh.material.map!.repeat.y=length/17;
    stalk.mesh.position.y=19+length/2+stalk.mesh.position.z/7;
    const frame=Math.round(trial.clock*(petals.length-1)/gardenBloomTicks);
    petals.forEach((mesh,i)=>{mesh.visible=i===frame;mesh.position.y=flower.y+mesh.position.z/7;});
  };
}

export function riverArt(root:T.Group,trial:RiverTrial) {
  const {id,pads}=trial;
  const ticks:((t:number)=>void)[]=[];
  const image=(x:number,y:number,w:number,h:number,z=.78)=>panel(root,x,y,z,w,h,16);
  function rope(x:number,y:number,length:number) {
    const {mesh,rect:r}=image(x,y,.32,length,-.2);
    r(0,0,5,length*16,ink);r(1,0,3,length*16,bronze);
    for(let i=0;i<length*16;i+=4)r(1,i,2,2,gold);
    return mesh;
  }
  for(const {x,pool,top,width:w} of jungleFalls[id] ?? []){
    const y=pool-.35,h=top-y;
    // Behind the bank, including the rearmost bushes and reeds.
    const {mesh,rect:r}=panel(root,x,y,-1.56,w,h,22);
    const width=w*22;
    for(let i=0;i<width;i+=2) {
      const ripple=Math.sin(i*.19)+Math.sin(i*.53)+.65*Math.cos(i*.07);
      const edge=Math.min(i,width-i-2);
      if(edge>=5)r(i,0,2,Math.round(h*22),ripple<-.3?'#126064':ripple<.8?'#148582':'#13b390');
      // Stagger the streaks so no horizontal seams scroll through the curtain.
      for(let v=-Math.floor(noise(i,x)*57);v<h*22;){
        const length=6+Math.floor(noise(i,v)*42);
        const glint=noise(v,i);
        r(i,v,2,length,glint<.73?'#26d2b7':jade);
        if(glint>.65)r(i,v,1,Math.floor(length*.65),'#a5fff4');
        v+=length+4+Math.floor(noise(i+1,v)*31);
      }
    }
    mesh.material.transparent=true;
    mesh.material.opacity=.72;
    mesh.material.depthWrite=false;
    const scroll=fallingSheet(mesh);
    // A recessed, moss-covered spillway extends up into the temple wall.
    // The highest cascade already enters from beyond the top of the map.
    if(top<62){
      const rim=panel(root,x,top-.32,-1.62,w+1,63-top,22).rect;
      for(let j=0;j<(63-top)*22;j+=11){
        const inset=Math.floor(noise(x,j)*5);
        rim(inset,j,width+22-inset*2,11,'#143340');
        for(let i=inset+2;i<width+19-inset;i+=16){
          const n=Math.min(15,width+19-inset-i);
          rim(i,j+1,n,9,noise(i,j)<.5?'#235456':'#1c494a');
          rim(i,j+8,n,2,moss);
          if(noise(j,i)>.55)rim(i,j+9,n,2,leaf);
        }
      }
      rim(8,0,width+6,21,'#102634');
      rim(10,16,width+2,3,moss);
      rim(12,3,width-2,10,'#127d81');
      rim(12,6,width-2,4,'#28b9a2');
      for(let i=12;i<width+7;i+=3){
        rim(i,6,3,1+Math.floor(noise(i,x)*3),jade);
        if(noise(i,top)>.65)rim(i,13,2,7,leaf);
      }
    }
    // Broken curls and spray mark the impact just above the pool surface.
    const foam=Array.from({length:4},(_,frame)=>{
      const {mesh,rect:r}=panel(root,x,y,-.92,w+1,1.25,22);
      for(let u=0;u<w*22+12;u+=2){
        const edge=Math.min(u,w*22+12-u);
        const wave=Math.sin(u*.32+frame*Math.PI/2)+Math.cos(u*.57-frame*Math.PI/2);
        const height=Math.round(9+Math.min(1,edge/13)*(6+wave*2+3*noise(u,frame)));
        r(5+u,0,2,height,'#178784');
        r(5+u,height-5,2,4,jade);
        r(5+u,height-2,2,2,'#d7ffff');
        if(noise(u,3)>.81){
          const step=(frame+Math.floor(noise(u,5)*4))%4;
          r(5+u+(u<w*11?-step:step),height+2+step*2,2,2,step%2?jade:'#e1ffff');
        }
      }
      return mesh;
    });
    ticks.push(t=>{
      scroll(t,8);
      const frame=Math.floor(t*9)%foam.length;
      foam.forEach((m,i)=>{m.visible=i===frame;});
    });
  }
  for(const [i,p] of pads.entries()) {
    if(p.kind==='pan'){
      ticks.push(templeScaleArt(root,p));
      continue;
    }
    if(p.kind==='spring'){
      ticks.push(goldenOrchid(root,p));
      continue;
    }
    if(p.kind==='rune'){
      ticks.push(runePlatform(root,p));
      continue;
    }
    if(p.kind==='bloom'){
      ticks.push(gardenFlower(root,trial));
      continue;
    }
    if(p.kind==='rib'){
      fossilRib(root,p,i===0?1:-1);
      continue;
    }
    const {mesh,rect:r}=image(p.x,p.y-.8,p.width,1);
    if(id===141) {
      const stem=image(p.x,19,1,16,-.1);
      for(let j=0;j<256;j++) {
        const u=6+4*Math.sin(j/21);
        stem.rect(u,j,5,1,moss);stem.rect(u+1,j,2,1,leaf);
        if(j%29===5)stem.rect(u+2,j,6,3,lime);
      }
      ticks.push(t=>{
        stem.mesh.scale.y=(p.y-19-.3)/16;
        stem.mesh.position.y=(p.y+19-.3)/2;
        stem.mesh.position.x=p.x+.09*Math.sin(t*2+i);
      });
    }
    deck(r,Math.round(p.width*16),p.kind,i===pads.length-1);
    ticks.push(t=>{
      if(p.kind==='raft')mesh.visible=!!p.hearts;
      const folding=p.timer>0 && p.hearts>0;
      mesh.position.x=p.x;
      mesh.position.y=p.y-.3+.78/7;
      mesh.scale.x=p.hearts?1:.28;
      mesh.rotation.z=folding?.035*Math.sin(t*46):0;
      mesh.material.color.setHex(folding?0xff906a:p.hearts?0xffffff:0x487578);
    });
  }
  if(id===142) {
    // A red-spined root arches out of the near water, in front of the passing deck.
    const {rect:r}=image(riverRoot.x,riverRoot.tip-2.25,2,2.25,1.32);
    for(let j=0;j<27;j++){
      const u=11+Math.round(4*Math.sin(j*.22));
      r(u,j,10,1,ink);r(u+1,j,8,1,moss);r(u+2,j,3,1,leaf);
      if(j%8<3)r(u+2,j,2,1,lime);
    }
    for(const [u,v] of [[6,17],[10,21],[14,23],[18,21],[21,17]]){
      r(u-3,v-3,7,5,ink);r(u-2,v-2,5,3,'#93202c');
      for(let j=0;j<12;j++){
        const w=Math.floor((11-j)/3);
        r(u-w,v+j,2*w+1,1,ink);
        if(w)r(u-w+1,v+j,2*w-1,1,j>=6?shine:'#ff493d');
      }
    }
    r(1,5,28,2,moss);r(3,6,9,1,jade);r(17,5,11,1,jade);
    r(0,3,8,1,leaf);r(21,3,10,1,leaf);
    for(const x of briars) {
      const {rect:r}=image(x+1.5,briarTip,3,1.3);
      r(0,12,48,7,ink);r(0,15,48,3,'#93202c');
      for(let i=4;i<48;i+=8)for(let k=0;k<5;k++) {
        r(i-k,k*3,2*k+1,4,ink);r(i-k+1,k*3+1,k*2,3,k<2?shine:'#ff493d');
      }
    }
  }
  if(id===143||id===147) {
    const log=id===143,x=log?33:40,y=log?33:29;
    const chains=[rope(x-(log?3:1),y,14),rope(x+(log?3:1),y,14)];
    if(!log) {
      const {mesh,rect:r}=image(x,y,2.5,2,.88);
      for(const u of [2,10,19,28,36]){r(u-1,0,4,30,ink);r(u,0,2,30,bronze);}
      for(const v of [0,26]){r(0,v,40,6,ink);r(1,v+2,38,3,gold);r(2,v+4,36,1,shine);}
      gem(r,20,27,4,'#ff4538');chains.push(mesh);
    }
    ticks.push(()=>{for(const m of chains)m.visible=!trial.open;});
  }
  if(id===144)jaws.forEach((x,i)=>ticks.push(templeJaw(root,x,i)));

  if(id===149){
    const binding=panel(root,22.5,26.7,.88,1,1,22);
    runeJewel(binding.rect,11,11);
    ticks.push(()=>{binding.mesh.visible=!trial.stage;});
  }
  if(trial.airVent){
    const {x,y,width,height}=trial.airVent;
    const {rect:r}=panel(root,x,y,.68,width,.36,22);
    r(0,0,width*22,7,ink);r(1,2,width*22-2,4,bronze);
    for(let i=3;i<width*22-2;i+=6)r(i,3,3,3,jade);
    const bubbles=panel(root,x,y+.25,.71,width,height-.25,22);
    const map=bubbles.mesh.material.map!;
    for(let i=0;i<20;i++){
      const u=Math.floor(noise(i,14)*(width*22-6)),v=i*17%55;
      const n=2+i%4;
      bubbles.rect(u,v+1,n+1,n-1,'#52dce7');
      bubbles.rect(u+1,v,n-1,n+1,'#52dce7');
      if(n>2)bubbles.rect(u+1,v+1,n-1,n-1,'#136770');
      bubbles.rect(u+1,v+n-1,2,1,'#ffffff');
    }
    map.wrapT=T.RepeatWrapping;
    ticks.push(t=>{map.offset.y=-t*.73;});
  }
  if(id===151) {
    ticks.push(holdingCell(root,trial));
    for(const [x,y] of [[25,28],[33,28],[36,32],[37,37],[43,37],[48,37],[51,34],[49,31],[46.3,30],[58,37],[64,37],[65,33],[68,28]]) {
      const {mesh,rect:r}=image(x,y,.75,.75,.85);
      r(2,2,7,7,leaf);r(3,3,5,5,lime);r(4,4,3,3,shine);
      ticks.push(t=>{mesh.position.y=y+.25*Math.sin(t*3+x);mesh.scale.setScalar(.78+.27*Math.sin(t*5-x));});
    }
  }
  if(id===155) {
    const shutter=liftingGateArt(root,{x:coilGate.x+.5,bottom:coilGate.floor,
      top:coilGate.floor+coilGate.height,width:1.04},true);
    ticks.push(()=>shutter(trial.coilLift));
    // A flooded trench below the boss path gives the breach bubbles a source.
    const {rect:r}=image(66,24.5,52,1.45,.94);
    for(let i=0;i<832;i+=2) {
      const bed=Math.round(7+3*Math.sin(i*.19)+3*Math.cos(i*.049)+2*Math.sin(i*.71));
      r(i,bed,2,20-bed,'#072e37');r(i,bed,2,3,'#164458');
      r(i,bed-1,2,1,'#476165');
      r(i,17+Math.sin(i/15),2,3,moss);
      if(Math.cos(i*.51)>.3)r(i,18+Math.sin(i/15),2,1,'#208473');
      if(i%34===0)r(i,18+Math.sin(i/15),5,1,jade);
    }
  }
  return (time:number)=>{for(const tick of ticks)tick(time);};
}
