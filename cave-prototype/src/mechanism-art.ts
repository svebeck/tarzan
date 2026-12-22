import * as T from 'three';
import type {Game} from './game.ts';
import {panel} from './woodland-art.ts';
import {hearth,tongues} from './exploration-art.ts';
import {spriteMap,spritePart} from './pixel-sheet.ts';

const ink='#201326',iron='#584052',light='#b09385',oak='#7b3826',rim='#ce7040',gold='#ffb137',glint='#fff1ab';
export function mechanismArt(scene:T.Scene,g:Game){
  const root=new T.Group(),updates:((time:number)=>void)[]=[];
  scene.add(root);
  function plate(x:number,y:number,w:number,h:number,z=-.26){
    const {mesh,rect:r}=panel(root,x,y,z,w/22,h/22,22);
    return {mesh,r};
  }
  function chain(x:number,y:number,length:number,horizontal=false,z=-.26){
    const n=Math.ceil(length*22);
    const {mesh,r}=plate(x,y,horizontal?n:6,horizontal?6:n,z);
    for(let i=0;i<n;i+=7){
      if(horizontal){r(i,0,9,6,ink);r(i+1,2,7,3,iron);r(i+2,4,4,1,light);}
      else{r(0,i,6,9,ink);r(1,i+1,4,7,iron);r(1,i+2,1,5,light);r(2,i+3,2,3,ink);}
    }
    return mesh;
  }
  function pulley(x:number,y:number,z=-.19){
    const {r}=plate(x,y-.5,22,22,z);
    r(4,0,14,22,ink);r(0,4,22,14,ink);
    r(2,5,18,12,oak);r(5,2,12,18,rim);r(6,5,10,12,iron);
    r(8,8,6,6,gold);r(8,12,6,2,glint);
  }
  for(const d of g.machinery.devices){
    const {id,control,stations,target:{x,y},width:w,travel}=d;
    for(const s of stations){
      if(control==='plate')continue;
      // A hanging target can be seen from the takeoff ledge.
      if(control==='button'){
        const anchor=id==='bell'?39:98;
        chain(s.x,s.y+1,anchor-s.y-1);
        pulley(s.x,anchor-.4);
      }
      const {mesh,r}=plate(s.x,s.y,36,44,-.13);
      r(5,0,26,6,ink);r(7,3,22,2,rim);
      r(10,5,16,19,ink);r(12,5,12,17,iron);r(13,6,3,13,light);
      const handle=plate(s.x,s.y,36,44,-.08);
      const p=handle.r;
      if(control==='button'){
        r(4,11,28,22,ink);r(7,8,22,28,ink);
        r(6,12,24,20,rim);r(9,10,18,24,gold);r(10,11,16,20,oak);
        p(8,15,20,14,gold);p(11,12,14,20,gold);p(11,28,13,4,glint);
        p(13,20,10,4,oak);p(16,17,4,10,oak);
      }else if(control==='lever'){
        handle.mesh.geometry.translate(0,8/22,0);
        handle.mesh.position.y-=8/22;
        for(let i=0;i<10;i++){p(16+i,14+2*i,7,4,ink);p(17+i,15+2*i,3,2,light);}
        p(20,31,15,11,ink);p(22,33,11,7,gold);p(23,38,9,2,glint);
        p(12,9,12,10,ink);p(14,11,8,6,rim);p(16,13,4,4,glint);
      }else{
        p(14,16,8,18,ink);p(16,16,4,16,light);p(4,28,28,10,ink);
        p(6,30,24,6,gold);p(7,34,22,2,glint);
      }
      updates.push(()=>{
        mesh.visible=handle.mesh.visible=id!=='rack'||d.used||g.machinery.available(g,d);
        if(control==='lever')handle.mesh.rotation.z=.84*d.progress;
        if(control==='piston')handle.mesh.position.y=mesh.position.y-.36*d.progress;
        if(control==='button')handle.mesh.visible=!d.used;
      });
    }
    if(id==='coal'||id==='bell'||id==='timber'){
      const h=id==='coal'?74:15,n=w*22;
      const {mesh,r}=plate(x,y-.54,n,h,.19);
      r(0,0,n,13,ink);r(2,2,n-4,9,oak);r(1,9,n-2,3,rim);r(2,11,n-4,1,gold);
      for(let i=6;i<n;i+=22){r(i,1,7,11,iron);r(i,7,6,2,light);r(i+2,4,2,2,gold);}
      if(id==='coal'){
        for(const i of [1,n-9]){r(i,12,8,62,ink);r(i+2,13,4,58,iron);r(i+2,15,1,55,light);}
        r(0,66,n,8,ink);r(3,68,n-6,4,rim);
      }
      const top=id==='coal'?47:id==='bell'?39:99;
      const ropes=[x-w/2+.6,x+w/2-.6].map(u=>{
        pulley(u,top-.4);
        return chain(u,Math.min(y,y+travel),top-Math.min(y,y+travel));
      });
      const base=mesh.position.y;
      updates.push(()=>{
        mesh.position.y=base+d.deck.y-y;
        for(const rope of ropes){
          const len=top-d.deck.y-(id==='coal'?2.65:0);
          rope.scale.y=len/rope.geometry.parameters.height;
          rope.position.y=top-len/2;
        }
      });
      if(id==='bell'){
        chain(44,38.5,3,true);pulley(43,38.5);
        const rope=chain(43,37,11);
        const {r:b,mesh:bell}=plate(43,34,52,55,-.31);
        b(21,0,10,54,ink);b(23,2,6,49,gold);
        for(let j=0;j<20;j++){
          const a=Math.round(23-12*Math.sqrt(j/20));
          const v=7+j*2;
          b(26-a,v,a*2,2,ink);b(28-a,v,a*2-4,2,oak);
          b(29-a,v,a+3,2,rim);b(30-a,v,6,2,gold);b(31-a,v,2,2,glint);
          b(21+a,v,2,2,rim);
        }
        b(1,6,50,10,ink);b(3,8,46,6,rim);b(3,12,46,2,gold);b(6,12,10,2,glint);
        b(13,36,26,5,oak);b(14,39,24,2,gold);b(15,46,22,3,ink);
        updates.push(()=>{
          bell.position.y=35-10*d.progress;
          const len=38.5-bell.position.y-1.1;
          rope.scale.y=len/rope.geometry.parameters.height;
          rope.position.y=38.5-len/2;
        });
      }
    }else if(id==='balance'||id==='bars'){
      const a=stations[0],u=x+w/2,top=y+travel;
      chain(a.x,a.y,top-a.y);
      chain((a.x+u)/2,top,Math.abs(a.x-u),true,.65);
      pulley(a.x,top,.72);pulley(u,top,1.12);
      if(id==='balance'){
        const {mesh,r}=plate(a.x,a.y,132,10,1.1);
        r(0,0,132,10,ink);r(2,2,128,6,oak);r(1,6,130,3,gold);r(3,8,126,1,glint);
        updates.push(()=>{mesh.position.y=a.y+.28-d.progress*.36;});
      }
      const n=w*22,h=travel*22;
      const {r,mesh}=plate(u,y,n,h,1.06);
      r(0,0,n,h,ink);
      for(let i=2;i<n-2;i+=7){r(i,0,5,h,iron);r(i,0,2,h,light);}
      for(const j of [0,h-8,h/2]){r(0,j,n,8,oak);r(0,j+6,n,2,gold);r(3,j+2,3,3,glint);}
      const base=mesh.position.y;
      updates.push(()=>{mesh.position.y=base+travel*d.progress;});
    }else{
      const n=w*22,{mesh,r}=plate(x+(id==='chute'?w/2:travel),y,n,id==='chute'?20:39,.96);
      r(0,0,n,17,ink);r(1,2,n-2,13,iron);r(1,13,n-2,3,rim);
      for(let i=5;i<n;i+=11){r(i,3,6,10,oak);r(i+1,8,4,4,gold);}
      if(id==='rack'){
        for(const i of [1,n-10]){r(i,14,9,24,ink);r(i+2,14,5,22,rim);r(i+2,31,5,3,gold);}
        chain((x+stations[0].x)/2,y+.5,x-stations[0].x,true);
      }
      const start=mesh.position.x;
      updates.push(()=>{
        mesh.position.x=start+d.progress*(id==='chute'?w/2:-travel);
        if(id==='chute')mesh.scale.x=1-d.progress;
      });
    }
  }
  if(g.fires.length){
    const frames=tongues.map(spriteMap);
    for(const c of g.fires){
      const base=spritePart([hearth,26,11,13,11]);
      base.position.set(c.x,c.y-.09,-.22);
      const fire=new T.Mesh(new T.PlaneGeometry(16/22,16/22).translate(0,8/22,0),
        new T.MeshBasicMaterial({map:frames[0],alphaTest:.5}));
      fire.position.set(0,6/22,.02);base.add(fire);root.add(base);
      updates.push(t=>{fire.material.map=frames[Math.floor(t*8)%frames.length];fire.scale.setScalar(g.camp?.id===c.id?1.55:.88);});
    }
    root.addEventListener('removed',()=>frames.forEach(f=>f.dispose()));
  }
  return {update(time:number){for(const update of updates)update(time);},dispose(){
    scene.remove(root);
    root.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}});
  }};
}
