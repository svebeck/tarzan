import * as T from 'three';
import type {AuthoredLevel} from './game.ts';
import {panel} from './woodland-art.ts';
import {jumpMarkers} from './desert-art.ts';
import {drains,falls,fractures,hooks,mirrors,needles,watch,type AlpinePass} from './alpine-pass.ts';

const ink='#201933',gold='#ec8b28',sun='#ffe780',ice='#89efff',light='#efffff',teal='#158f9c';

// Cached by chapter. Read animation state from the active run, including after a retry.
export function alpineArt(root:T.Group,level:AuthoredLevel){
  const id=level.alpine?.id;
  const animate:((pass:AlpinePass)=>void)[]=[];
  if(level.course)jumpMarkers(root,level.course);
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
  if(id===120 || id===130){
    (id===120?needles:watch).forEach(({x,y},i)=>{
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
      if(id===130){
        const {rect:b}=panel(root,x,y+1.5,-.3,1,1,22);
        b(5,5,12,15,ink);b(3,3,16,6,ink);b(7,6,8,12,gold);b(5,5,12,2,sun);b(9,0,4,4,gold);
      }
    });
    if(id===130){
      const haze=new T.Mesh(new T.PlaneGeometry(125,75),
        new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xc2e9ff}));
      haze.position.set(50,32,1.85);root.add(haze);
      animate.push(p=>{haze.material.opacity=p.whiteout*.54;haze.visible=p.whiteout>.01;});
    }
  }
  if(id===121)drains.forEach((x,i)=>stripe(x+1.5,33.42,3,p=>p.lit.has(i)));
  if(id===122)fractures.forEach((x,i)=>{
    const {mesh,rect:r}=panel(root,x+2.5,30,.8,5,1,22);
    for(let k=0;k<5;k++){
      const sign=(i+k)%2?1:-1;
      const bend=7+(k*7+i*3)%9;
      const base=11+k*21;
      for(let j=0;j<20;j++){
        const a=base+sign*Math.round(Math.abs(j-bend)*.72-4+Math.sin(j*.7+k));
        r(a-1,j,4,1,light);r(a,j,j<7?1:2,1,'#213568');
        if(j>=bend && j<bend+7)r(base-sign*(j-bend+4),j,2,1,teal);
      }
    }
    animate.push(p=>{mesh.visible=!p.lit.has(i);mesh.material.color.set(p.loads[i]?0xffb05c:0xffffff);});
  });
  if(id===123){
    stripe(60.5,16.75,1,p=>p.released);
    for(const x of [61,67]){
      const {rect:r}=panel(root,x,16,-.6,.45,35,22);
      r(0,0,10,770,ink);r(2,0,6,770,'#654359');r(3,0,2,770,'#c59876');
      for(let j=4;j<770;j+=22)r(2,j,6,4,gold);
    }
    const {mesh,rect:r}=panel(root,64,15.2,.46,7,.8,22);
    r(0,0,154,18,ink);r(2,4,150,10,'#794055');r(2,13,150,3,sun);
    for(let x=3;x<150;x+=14){r(x,2,8,9,ink);r(x+1,4,6,6,gold);r(x+3,6,2,3,sun);}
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
    const glints=panel(root,x,bottom,-.28,2.1,height+1,22);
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
      glints.mesh.visible=foam.mesh.visible=!frozen.visible;
      glints.mesh.position.y=bottom+height/2+.42-(p.time*6)%1;
      foam.mesh.scale.y=.85+.16*Math.sin(p.time*18);
    });
  });
  if(id===125){
    stripe(31.5,32.8,1,p=>p.released);
    const {mesh,rect:r}=panel(root,40.5,38,.4,17,9,22);
    r(0,0,374,198,'#7599c0');r(0,36,374,162,'#abcde7');r(0,166,374,32,light);
    for(let i=0;i<200;i++)r(i*71%367,i*53%182,6,3,i%2?ice:light);
    animate.push(p=>{mesh.visible=p.released&&!p.open;mesh.position.y=42.5-15*p.drop*p.drop;});
  }
  if(id===126)mirrors.forEach((x,i)=>{
    const {rect:r}=panel(root,x+.5,34,.76,1.4,2,22);
    r(0,0,31,44,ink);r(2,2,27,40,gold);r(4,4,23,36,ink);
    for(let j=0;j<18;j++){
      r(7+j,9+j,3,9,'#285389');r(7+j,12+j,3,6,ice);r(7+j,15+j,3,2,light);
    }
    for(const u of [2,24])for(const v of [2,37]){
      r(u,v,5,5,'#803920');r(u+1,v+2,3,3,sun);
    }
    r(7,40,17,2,sun);r(2,7,1,30,sun);r(3,0,25,2,'#733825');
    lamp(x+.5,36,p=>p.lit.has(i));
    const {mesh,rect:b}=panel(root,x+.5,37,-.3,.32,4,22);
    b(0,0,7,88,teal);b(2,0,3,88,light);
    animate.push(p=>mesh.visible=p.lit.has(i));
    if(i>0)return;
    const ray=panel(root,(x+76)/2,41,-.3,76-x,.18,22);
    ray.rect(0,0,(76-x)*22,4,sun);ray.rect(0,1,(76-x)*22,2,light);
    animate.push(p=>ray.mesh.visible=p.open);
  });
  if(id===127||id===129){
    for(const x of id===127?[20,39,61]:[56]){
      const height=x===39?4:14;
      for(let i=0;i<12;i++){
        const {mesh,rect:r}=panel(root,x,0,.7,.32,.32,22);
        r(1,1,5,5,ice);r(2,2,3,3,teal);r(1,4,2,2,light);
        animate.push(p=>{
          const up=x===39||x===61&&p.open;
          const t=(i*.47+p.time*.41)%1;
          mesh.position.set(x+Math.sin(i*9+p.time*2), (id===129?29:22)+(up?t:1-t)*(id===129?8:height),.7);
        });
      }
    }
  }
  if(id===129)stripe(38.5,32.15,5,p=>p.open);
  if(id===131)hooks.forEach(({x,y},i)=>{
    stripe(x,y+.12,5,p=>p.lit.has(i));
    lamp(x,y-.88,p=>p.lit.has(i));
  });
  return (pass:AlpinePass)=>{for(const update of animate)update(pass);};
}
