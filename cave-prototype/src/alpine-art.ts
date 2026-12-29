import * as T from 'three';
import type {AuthoredLevel} from './game.ts';
import {fallingSheet} from './fall-art.ts';
import {panel} from './woodland-art.ts';
import {geology,LIQUID_FRONT} from './art.ts';
import {CHUNK_SIZE,contour} from './contour.ts';
import {WIDTH,HEIGHT} from './generator.ts';
import {takeoffMarkers} from './desert-art.ts';
import {drains,falls,hangingDrift,hooks,meltBasin,meltGate,quarryLift,tarnValve,tarnStreams,streamRadius,watch,type AlpinePass} from './alpine-pass.ts';

const ink='#201933',gold='#ec8b28',sun='#ffe780',ice='#89efff',light='#efffff',teal='#158f9c';

function driftView(root:T.Group,terrainMaterial:T.Material){
  const {left,right,bank,bottom}=hangingDrift;
  const post=left-1;
  const timber=panel(root,post+.5,bank,.72,1,bottom-bank,22);
  const r=timber.rect;
  // A continuous upright with an iron shoe and a bolted collar at the joint.
  r(0,0,22,121,ink);r(2,0,18,121,'#7f3724');r(3,0,4,121,'#bd6030');
  r(17,0,3,121,'#57232a');
  for(let i=0;i<15;i++)r(4+i*7%14,4+i*7,1,6+i%8,i%2?'#5e2923':'#d78344');
  for(const y of [2,34,98]){
    r(0,y,22,9,ink);r(1,y+2,20,6,'#503947');r(1,y+7,20,1,'#c28760');
    for(const x of [3,16]){r(x,y+3,3,3,gold);r(x,y+5,3,1,sun);}
  }
  // Three joined timbers break loose ahead of the snow. The end braces
  // run from the upright and the cliff socket to the underside of the span.
  const length=(right-post)/3;
  const sections=[0,1,2].map(i=>{
    const {mesh,rect:b}=panel(root,post+length*(i+.5),bottom-4,1.51,length,4,22);
    const w=length*22;
    if(i!==1){
      for(let j=0;j<68;j++){
        const x=i===0 ? 9+j : w-1-j, y=4+Math.floor(j*.9);
        b(x,y,1,14,ink);b(x,y+2,1,10,'#703227');b(x,y+6,1,5,'#ad552e');b(x,y+10,1,2,'#e28d49');
      }
    }
    if(i===0){
      b(6,5,12,12,ink);b(8,7,8,8,'#5b4558');
      b(10,9,4,4,gold);b(10,12,4,1,sun);
    }
    b(0,65,w,23,ink);b(1,67,w-2,19,'#773224');b(1,71,w-2,14,'#a94e29');
    b(1,83,w-2,3,'#e18a43');b(1,68,w-2,1,'#bf642f');
    for(let j=0;j<24;j++)b(3+j*29%(w-23),71+j*5%12,5+j%14,1,j%3?'#793427':'#d4793b');
    for(const x of [4,Math.floor(w/2)-5,w-14]){
      b(x,64,10,24,ink);b(x+2,66,6,20,'#554052');b(x+2,66,1,20,'#aa7263');
      for(const y of [68,81]){b(x+3,y,4,4,ink);b(x+4,y+1,2,2,sun);}
    }
    return {mesh,x:mesh.position.x,y:mesh.position.y,tilt:[-.55,.42,-.33][i],slide:1-i};
  });
  const drift=new T.Mesh(new T.BufferGeometry(),terrainMaterial);
  root.add(drift);
  let snapshot:Uint8Array|undefined;
  return (p:AlpinePass)=>{
    timber.mesh.visible=!p.released;
    for(const {mesh,x,y,tilt,slide} of sections){
      mesh.visible=p.drop<.86;
      mesh.rotation.z=tilt*p.drop;
      mesh.position.x=x+slide*p.drop*2.5;
      mesh.position.y=y-p.driftDistance*1.35-p.drop*2;
    }
    // Rebuild only at release. The terrain shader samples the original
    // vertex positions, so moving the mesh carries every fleck with it.
    if(snapshot!==p.fallingSnow){
      snapshot=p.fallingSnow;
      drift.geometry.dispose();
      if(snapshot){
        const chunk=contour(snapshot,WIDTH,HEIGHT,left-1,bottom-1,0);
        for(let x=left-1+CHUNK_SIZE;x<right;x+=CHUNK_SIZE){
          const more=contour(snapshot,WIDTH,HEIGHT,x,bottom-1,0);
          chunk.faces.push(...more.faces);chunk.edges.push(...more.edges);
        }
        drift.geometry=geology(chunk);
      }
    }
    drift.visible=!!snapshot;
    drift.position.y=-p.driftDistance;
  };
}

// Cached by chapter. Read animation state from the active run, including after a retry.
export function alpineArt(root:T.Group,level:AuthoredLevel,terrainMaterial:T.Material){
  const id=level.alpine?.id;
  const animate:((pass:AlpinePass)=>void)[]=[];
  if(level.course)takeoffMarkers(root,level.course);
  function stripe(x:number,y:number,width:number,hidden:(p:AlpinePass)=>boolean){
    const {mesh,rect:r}=panel(root,x,y,.79,width,.5,22);
    r(0,0,width*22,11,ink);
    for(let i=0;i<7;i++)for(let u=-4;u<width*22;u+=10)r(u+i,2+i,5,1,i<3?gold:sun);
    animate.push(p=>mesh.visible=!hidden(p));
  }
  function lamp(x:number,y:number,on:(p:AlpinePass)=>boolean){
    const {mesh,rect:r}=panel(root,x,y,.83,1,1,22);
    for(let i=-9;i<=9;i++){
      const u=Math.abs(i);
      r(u,10+i,21-u*2,1,ink);
      if(u<7)r(u+4,10+i,13-u*2,1,u<4?light:ice);
    }
    animate.push(p=>mesh.material.color.set(on(p)?0x72ff9e:0xff9e43));
  }
  if(id===120 && level.key){
    // A small glint on the exposed bow marks the dig site even against snow.
    const {mesh,rect:r}=panel(root,level.key.x-.15,level.key.y+.88,.9,.5,.5,22);
    r(4,0,3,11,gold);r(0,4,11,3,gold);r(3,3,5,5,sun);
    r(5,1,1,9,light);r(1,5,9,1,light);r(4,4,3,3,light);
    animate.push(p=>{
      mesh.visible=p.keyBuried;
      mesh.scale.setScalar(Math.max(0,Math.sin(p.time*4)));
    });
  }
  if(id===130){
    watch.forEach(({x,y},i)=>{
      // Recessed timber framing leaves the path past each bell clear.
      const {rect:t}=panel(root,x,y-.15,-.55,6,4.4,22);
      for(const side of [1,-1]){
        const post=side===1?24:95;
        for(let j=0;j<28;j++){
          const u=post+6+side*j;
          t(u,53+j,1,11,ink);t(u,55+j,1,7,'#723622');t(u,60+j,1,2,'#b66a36');
        }
        t(post,0,13,91,ink);t(post+2,0,9,91,'#713025');
        t(post+3,0,3,91,'#ae5729');t(post+8,27,1,38,'#492031');
        for(const v of [3,53,79]){
          t(post-1,v,15,8,ink);t(post,v+2,13,5,'#574153');
          t(post,v+6,13,1,'#a87964');t(post+5,v+3,3,3,gold);t(post+5,v+5,3,1,sun);
        }
      }
      t(11,86,110,11,ink);t(13,88,106,7,'#773624');t(13,89,106,2,'#be6c36');
      const {rect:r}=panel(root,x,y,-.4,.4,3.8,22);
      r(1,0,7,82,ink);r(3,0,3,80,gold);r(3,71,1,8,sun);
      const flag=new T.Group();
      root.add(flag);flag.position.set(x,y+2.25,-.32);
      const {rect:f}=panel(flag,1,0,0,2,1.15,22);
      for(let j=0;j<24;j++){
        const w=30+Math.abs(12-j);
        f(0,j,w,1,ink);
        if(j>=2&&j<=21)f(0,j,w-4,1,j>=17?sun:j<6?'#af3424':'#ef5521');
      }
      animate.push(p=>flag.scale.x=(p.wind<0?-1:1)*(.65+.35*Math.min(1,Math.abs(p.wind)/10)));
      lamp(x,y+2.35,p=>p.lit.has(i));
      const {rect:b}=panel(root,x,y+1.5,-.3,1,1,22);
      b(5,5,12,15,ink);b(3,3,16,6,ink);b(7,6,8,12,gold);b(5,5,12,2,sun);b(9,0,4,4,gold);
    });
    const haze=new T.Mesh(new T.PlaneGeometry(125,75),
      new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xc2e9ff}));
    haze.position.set(50,32,1.85);root.add(haze);
    animate.push(p=>{haze.material.opacity=p.whiteout*.54;haze.visible=p.whiteout>.01;});
  }
  if(id===121){
    drains.forEach((x,i)=>stripe(x+1.5,33.42,3,p=>p.lit.has(i)));
    const {x,bottom,top,width}=meltGate;
    const {floor}=meltBasin;
    // Slide behind the rock above and below the opening. The copper
    // float is bolted to the planks at the waterline.
    // Between the opaque water and the rock face, under the underwater tint.
    const shutter=panel(root,x,bottom,LIQUID_FRONT+.02,width,top-bottom+.4,16);
    const r=shutter.rect;
    r(0,0,32,128,ink);
    for(let i=0;i<4;i++){
      const u=i*8+1;
      r(u,0,7,128,i%2?'#8a412d':'#a25131');
      r(u,1,1,126,'#d88748');r(u+6,1,1,126,'#532335');
      for(let j=0;j<7;j++){
        const v=6+j*18+(i*5+j*3)%9;
        r(u+2+(i+j)%3,v,1,8,'#70322c');
        r(u+1,v+4,1,5,'#c56b39');
      }
    }
    for(const v of [0,41,75,109]){
      r(0,v,32,7,ink);r(1,v+2,30,4,'#54516d');r(1,v+5,30,1,'#afa1ac');
      for(const u of [3,14,26]){r(u,v+2,3,2,gold);r(u,v+3,2,1,sun);}
    }
    const float=panel(root,x,floor-.45,LIQUID_FRONT+.04,2.75,.94,16);
    const f=float.rect;
    f(0,3,44,9,ink);f(2,1,40,13,ink);
    f(2,4,40,7,'#ad4525');f(4,3,36,9,'#cf6421');
    f(3,7,38,4,gold);f(5,10,34,2,sun);f(6,11,11,1,light);
    for(const u of [6,33]){
      f(u,0,5,15,ink);f(u+1,2,3,11,'#64526a');f(u+1,9,3,3,'#c4bed4');f(u+1,5,3,2,sun);
    }
    const frame=panel(root,x,top-.48,.79,3.5,1.25,16).rect;
    frame(0,3,56,14,ink);frame(2,5,52,10,'#493951');frame(2,13,52,2,'#9b93ac');
    for(const u of [4,23,42]){
      frame(u,0,10,20,ink);frame(u+2,2,6,16,'#92708a');
      frame(u+2,3,6,11,'#56415f');frame(u+3,8,4,4,gold);frame(u+3,10,4,2,sun);
    }
    const base=shutter.mesh.position.y,waterline=float.mesh.position.y;
    animate.push(p=>{
      shutter.mesh.position.y=base+p.gateRise;
      float.mesh.position.y=waterline+p.gateRise;
    });
  }
  if(id===123){
    stripe(59.5,16.75,1,p=>p.released);
    lamp(58.5,17.4,p=>p.lift.y===quarryLift.bottom);
    lamp(68.7,49,p=>p.lift.y===quarryLift.top);
    for(const x of [61,67]){
      const {rect:r}=panel(root,x,16,-.6,.45,35,22);
      r(0,0,10,770,ink);r(2,0,6,770,'#654359');r(3,0,2,770,'#c59876');
      for(let j=4;j<770;j+=22)r(2,j,6,4,gold);
    }
    const {x,bottom,width}=quarryLift;
    const pixels=Math.round(width*22);
    const {mesh,rect:r}=panel(root,x,bottom-.8,.46,width,.8,22);
    r(0,0,pixels,18,ink);r(2,4,pixels-4,10,'#794055');r(2,13,pixels-4,3,sun);
    for(let u=3;u<pixels-7;u+=14){r(u,2,8,9,ink);r(u+1,4,6,6,gold);r(u+3,6,2,3,sun);}
    animate.push(p=>mesh.position.y=p.lift.y-.4+.46/7);
  }
  if(id===124)falls.forEach(rung=>{
    const {x,bottom,top}=rung;
    const height=top-bottom+.55;
    const {mesh,rect:r}=panel(root,x,bottom,-.35,2.1,height,22);
    // A broken edge and moving glints keep the thawed falls readable against the cliffs.
    for(let v=0;v<height*22;v++){
      const edge=4+Math.round(1.6*Math.sin(v*.12)+Math.sin(v*.35));
      r(edge,v,46-edge,1,'#2074b8');r(edge,v,2,1,'#a8f4ff');
      r(edge+2,v,4,1,'#5ed8f9');
    }
    for(let k=0;k<80;k++)r(9+k*17%36,k*41%251,1+k%4,7+k*7%25,['#105682','#57d2ea','#8fe3ff',light][k%4]);
    // Meltwater curls over the actual ice shelf. Keep the glints inside
    // the lip even on the first frame after a thaw.
    const lip=panel(root,x+.25,top-.12,-.24,2.4,.74,22);
    for(let i=0;i<52;i++){
      const n=Math.min(12,Math.floor(Math.sqrt(i)*4));
      lip.rect(i,0,1,n,'#197dae');
      lip.rect(i,n-4,1,4,ice);
      lip.rect(i,n-1,1,1+i%3,light);
    }
    const glints=panel(root,x,bottom,-.28,2.1,height,22);
    const scroll=fallingSheet(glints.mesh);
    for(let k=0;k<70;k++)glints.rect(7+k*13%36,k*37%273,1+k%2,3+k%8,light);
    const {mesh:frozen,rect:f}=panel(root,x,bottom,-.18,2.1,height,22);
    for(let j=5;j<250;j+=16){
      const edge=2+j*13%6;
      f(edge,j,43-edge,7,'#16508b');f(edge+1,j+2,41-edge,5,ice);
      f(edge+2,j+6,40-edge,2,light);
      for(let k=0;k<5;k++){
        const u=edge+3+k*6,h=2+(j+k*3)%7;
        f(u,j-h+3,3,h,'#76daff');f(u,j-h+2,1,h+1,light);
      }
    }
    const foam=panel(root,x-.25,bottom-.2,-.12,2.5,.9,22);
    for(let k=0;k<32;k++){
      const u=k*13%48,h=3+Math.round(8*Math.sin(u/16))+k%5;
      foam.rect(u,0,6,h,ice);foam.rect(u,h-3,6,3,light);
    }
    animate.push(p=>{
      const remaining=p.frozenSeconds(rung);
      frozen.visible=remaining>0;
      frozen.material.color.set(remaining>3?0xffffff:0xff9a3a);
      mesh.material.color.set(frozen.visible?0xcdffff:0x96deff);
      lip.mesh.visible=glints.mesh.visible=foam.mesh.visible=!frozen.visible;
      if(!frozen.visible)scroll(p.time,7);
      foam.mesh.scale.y=.85+.16*Math.sin(p.time*18);
    });
  });
  if(id===125){
    const {left,bank}=hangingDrift;
    stripe(left-.5,bank+.8,1,p=>p.released);
    animate.push(driftView(root,terrainMaterial));
  }
  if(id===127||id===129){
    for(const stream of id===127?tarnStreams:[{x:56,bottom:30,top:38,before:-4.5,after:-4.5}]){
      const {x,bottom,top}=stream,height=top-bottom;
      for(let i=0;i<Math.max(6,Math.ceil(height));i++){
        const {mesh,rect:r}=panel(root,x,0,.7,.32,.32,22);
        r(1,1,5,5,ice);r(2,2,3,3,teal);r(1,4,2,2,light);
        animate.push(p=>{
          const speed=p.open ? stream.after : stream.before;
          mesh.visible=!!speed;
          const t=(i*.47+p.time*Math.abs(speed)/height)%1;
          mesh.position.set(x+Math.sin(i*9+p.time*2)*(streamRadius-.16),bottom+(speed>0?t:1-t)*height,.7);
        });
      }
    }
  }
  if(id===127){
    const {x,y}=tarnValve;
    const {rect:r}=panel(root,x,y-.85,.65,1.15,1.45,22);
    r(2,0,21,32,ink);r(5,2,15,28,'#665060');
    r(3,14,19,13,gold);r(6,16,13,9,ink);
    r(10,18,5,5,sun);r(11,14,3,7,sun);
    lamp(x,y+.22,p=>p.open);
  }
  if(id===129)stripe(38.5,32.15,5,p=>p.open);
  if(id===131)hooks.forEach(({x,y},i)=>{
    stripe(x,y+.12,5,p=>p.lit.has(i));
    lamp(x,y-.88,p=>p.lit.has(i));
  });
  return (pass:AlpinePass)=>{for(const update of animate)update(pass);};
}
