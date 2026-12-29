import * as T from 'three';
import type {Game} from './game.ts';
import {panel} from './woodland-art.ts';
import {hearth,tongues} from './exploration-art.ts';
import {spriteMap,spritePart} from './pixel-sheet.ts';
import {leverStroke,liftsBars} from './mechanisms.ts';
import {enhancements} from './depths-art.ts';

const ink='#201326',iron='#584052',light='#b09385',oak='#7b3826',rim='#ce7040',gold='#ffb137',glint='#fff1ab';
export function mechanismArt(scene:T.Scene,g:Game){
  const root=new T.Group(),updates:((time:number)=>void)[]=[];
  scene.add(root);
  function plate(x:number,y:number,w:number,h:number,z=-.26){
    const {mesh,rect:r}=panel(root,x,y,z,w/22,h/22,22);
    return {mesh,r};
  }
  function retract(mesh:ReturnType<typeof panel>['mesh'],travel:number,progress:()=>number){
    const base=mesh.position.y,h=travel*22;
    // Feed the slats into the lintel without stretching their texture.
    updates.push(()=>{
      const lift=Math.round(h*progress())/h;
      mesh.visible=lift<1;
      mesh.position.y=base+travel*lift/2;
      mesh.scale.y=mesh.material.map!.repeat.y=1-lift;
    });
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
    if(id==='toolGate'){
      const s=stations[0];
      // The brass handle slides horizontally through a fixed iron collar.
      const {r:socket}=plate(s.x+.53,s.y+.09,16,30,.76);
      socket(3,0,13,30,ink);socket(5,2,9,26,iron);socket(5,2,2,26,light);
      for(const v of [3,24]){socket(8,v,4,3,oak);socket(8,v+1,3,2,gold);}
      socket(0,8,11,14,ink);socket(2,10,7,10,rim);socket(2,17,7,3,gold);
      const shaft=plate(s.x,s.y+.63,25,6,.71);
      shaft.r(0,0,25,6,ink);shaft.r(0,1,25,4,iron);shaft.r(0,3,25,2,light);
      const grip=plate(s.x,s.y+.30,9,21,.78);
      grip.r(1,0,7,21,ink);grip.r(2,2,5,17,rim);grip.r(3,3,2,14,gold);
      for(const v of [0,15]){
        grip.r(0,v,9,6,ink);grip.r(1,v+1,7,4,gold);grip.r(2,v+3,4,2,glint);
      }
      const h=travel*22;
      const shutter=plate(x+.5,y,24,h,1.05);
      const r=shutter.r;
      r(0,0,24,h,ink);
      for(let v=0;v<h;v+=11){
        r(1,v+1,22,10,oak);r(1,v+8,22,2,rim);r(5,v+4,11,1,'#482337');
      }
      for(const v of [0,h/2-4,h-8]){
        r(0,v,24,8,ink);r(1,v+1,22,6,iron);r(1,v+6,22,1,light);
        for(const u of [4,17]){r(u,v+2,3,3,gold);r(u,v+4,2,1,glint);}
      }
      const {r:lintel}=plate(x+.5,y+travel-.16,36,12,1.11);
      lintel(0,0,36,12,ink);lintel(2,2,32,8,iron);lintel(2,8,32,2,light);
      for(const u of [5,15,25]){lintel(u,3,6,5,oak);lintel(u,5,6,3,gold);}
      retract(shutter.mesh,travel,()=>d.progress);
      updates.push(()=>{
        const stroke=Math.round(22*leverStroke*d.extension)/22;
        grip.mesh.position.x=s.x-stroke;
        shaft.mesh.position.x=s.x+.15-stroke/2;
        shaft.mesh.scale.x=(.3+stroke)*22/25;
      });
      continue;
    }
    for(const s of stations){
      if(control==='plate')continue;
      if(id==='idol'){
        // Carved mask with a protruding sun button in its mouth.
        const {r}=plate(s.x,s.y,52,80,.66);
        const shade='#10323c',stone='#166059',edge='#30916a',moss='#87bd45';
        r(4,0,44,69,ink);r(7,3,38,64,shade);r(10,6,32,55,stone);
        for(const y of [0,59,68]){
          r(0,y,52,10,ink);r(2,y+2,48,6,stone);r(3,y+6,46,2,edge);
          r(6,y+3,40,2,y===59?rim:moss);
        }
        for(const side of [0,1]){
          const u=side?32:2;
          r(u,29,18,26,ink);r(u+2,31,14,20,edge);r(u+3,32,12,16,shade);
          r(u,49,18,7,stone);r(u+1,54,16,3,moss);
          r(u+2,18,6,16,ink);r(u+3,20,4,14,rim);r(u+3,30,4,4,gold);
          for(let k=0;k<6;k++)r(u+2+k*2,53,2,6+(k*7+side*9)%10,stone);
        }
        r(20,34,12,23,shade);r(22,36,8,20,edge);r(22,49,3,7,moss);
        r(13,11,26,22,ink);r(16,8,20,28,ink);
        for(let i=0;i<8;i++){
          r(17+i,64+i,18-i*2,1,gold);
          r(17+i,63-i,18-i*2,1,rim);
        }
        const {mesh:button,r:face}=plate(s.x,s.y,52,54,.7);
        r(8,41,6,2,edge);r(38,41,6,2,edge);
        r(18,16,16,12,stone);r(21,19,10,6,shade);
        face(6,39,10,6,'#a6ffed');face(36,39,10,6,'#a6ffed');
        face(15,13,22,18,rim);face(18,10,16,24,rim);
        face(16,16,20,13,gold);face(19,13,14,19,gold);
        face(20,29,12,3,glint);face(18,24,3,5,glint);
        for(let i=-5;i<=5;i++){
          const n=5-Math.abs(i);
          face(26-n,22+i,n*2+1,1,ink);
          if(n>1)face(28-n,22+i,n*2-3,1,glint);
        }
        updates.push(t=>{
          button.visible=!d.used;
          button.material.color.setScalar(.85+.15*Math.sin(t*5));
        });
        continue;
      }
      if(control==='kick'){
        const side=Math.sign(x-s.x);
        const pad=plate(s.x+side*.08,s.y,10,44,.78);
        pad.r(0,0,10,44,ink);pad.r(1,2,8,40,rim);pad.r(3,3,4,38,gold);
        for(const y of [5,13,21,29,37])pad.r(2,y,6,2,glint);
        const badge=spritePart([enhancements.wallJump,15,12,7,6]);
        badge.position.set(s.x-side*.47,s.y+1,.82);
        badge.scale.x=-side;
        root.add(badge);
        updates.push(()=>{
          pad.mesh.position.x=s.x+side*(.08-.22*d.progress);
          badge.material.color.setScalar(d.used ? .45 : 1);
        });
        continue;
      }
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
    }else if(id==='oilDrain'){
      const station=stations[0],rail=y+3.45;
      chain(station.x,station.y+1,rail-station.y-1);
      chain((station.x+x)/2,rail,x-station.x,true);
      pulley(station.x,rail);pulley(x,rail);
      const cable=chain(x,y,rail-y);
      const grate=plate(x,y,34,14);
      grate.r(0,0,34,14,ink);
      for(let u=2;u<33;u+=6)grate.r(u,0,3,14,iron);
      grate.r(0,10,34,3,gold);
      const rest=grate.mesh.position.y,base=cable.position.y;
      updates.push(()=>{
        grate.mesh.position.y=rest+d.progress;
        cable.position.y=base+d.progress/2;
        cable.scale.y=1-d.progress/(rail-y);
      });
    }else if(liftsBars(d)){
      const a=stations[0],u=x+w/2,top=y+travel;
      const rail=id==='idol' ? Math.max(top,a.y+3.9) : id==='bars' && a.y>top ? a.y+2.5 : top;
      if(id==='idol'){
        chain(a.x,a.y+3,rail-a.y-3,false,.64);
        chain(u,top,rail-top,false,1.08);
        const {r}=plate(u,top-.12,34,10,1.1);
        r(0,0,34,10,ink);r(2,2,30,6,iron);r(2,7,30,2,gold);
        for(const x of [4,15,26])r(x,3,4,3,glint);
      }else if(control==='kick')chain(a.x,a.y+2,top-a.y-2,false,.65);
      else {
        chain(a.x,a.y,rail-a.y);
        if(rail>top)chain(u,top,rail-top,false,1.08);
      }
      chain((a.x+u)/2,rail,Math.abs(a.x-u),true,.65);
      pulley(a.x,rail,.72);pulley(u,rail,1.12);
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
      if(id==='idol')retract(mesh,travel,()=>d.progress);
      else updates.push(()=>{mesh.position.y=base+travel*d.progress;});
    }else{
      const n=w*22,{mesh,r}=plate(x+w/2,y,n,20,.96);
      r(0,0,n,17,ink);r(1,2,n-2,13,iron);r(1,13,n-2,3,rim);
      for(let i=5;i<n;i+=11){r(i,3,6,10,oak);r(i+1,8,4,4,gold);}
      if(id==='chute'){
        // Repeat the sliding joint at both ladder openings.
        for(const x of [4,n-39])for(let u=0;u<24;u+=10)for(let y=0;y<13;y++){
          const offset=Math.floor((6-Math.abs(6-y))*.8);
          r(x+u+offset,y+2,9,1,ink);r(x+u+offset+1,y+2,4,1,glint);
        }
      }
      const start=mesh.position.x;
      updates.push(()=>{
        mesh.position.x=start+d.progress*w/2;
        mesh.scale.x=1-d.progress;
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
