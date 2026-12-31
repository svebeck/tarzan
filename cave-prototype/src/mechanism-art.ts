import * as T from 'three';
import type {Game} from './game.ts';
import {panel} from './woodland-art.ts';
import {campfire,sharedFireMap} from './fire-art.ts';
import {spritePart} from './pixel-sheet.ts';
import {chapelFall,leverStroke,liftsBars} from './mechanisms.ts';
import {treasures,arenas} from './exploration.ts';
import {grips} from './high-pass.ts';
import {depth} from './world-depth.ts';
import {gildedLid} from './desert-art.ts';
import {enhancements} from './depths-art.ts';

const ink='#201326',iron='#584052',light='#b09385',oak='#7b3826',rim='#ce7040',gold='#ffb137',glint='#fff1ab';
export function mechanismArt(scene:T.Scene,g:Game,texture:T.Texture){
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
  if(g.castle?.upper?.map.id===229){
    // Backlight the draw against hot furnace slits, even when the bow is
    // difficult to distinguish on a small screen. No collision in this layer.
    for(const archer of g.monsters.filter(m=>m.kind==='archer')){
      const x=archer.x;
      const {r}=plate(x,27,84,86,-.6);
      r(0,0,84,86,ink);r(3,0,78,83,'#66323b');r(6,0,72,80,'#281327');
      for(const u of [10,65]){
        r(u,3,9,71,iron);r(u+1,3,2,70,rim);
        for(const v of [13,60])r(u-2,v,13,5,oak);
      }
      r(20,6,44,55,'#ce4533');r(22,9,40,47,'#ff8237');r(26,13,32,33,'#ffcf68');
      for(const u of [30,51])r(u,0,3,62,'#902f2d');
      for(const side of [-1,1]){
        const {r:b,mesh}=plate(x,27,23,64,-.51);
        b(0,0,23,64,ink);b(2,1,19,61,'#522134');
        for(let i=3;i<61;i+=8){
          b(2,i,19,3,'#2d1730');b(2,i+3,19,1,'#954438');
        }
        for(const v of [6,49]){
          b(0,v,23,7,ink);b(1,v+2,21,4,iron);b(4,v+3,2,2,gold);b(17,v+3,2,2,gold);
        }
        updates.push(()=>{
          const t=archer.hearts ? archer.attackTime ?? -1 : -1;
          const release=archer.rules.windup;
          const open=T.MathUtils.smoothstep(t,0,release*.78)*(1-T.MathUtils.smoothstep(t,release+.07,release+.36));
          mesh.position.x=x+side*(11.5+Math.round(17*open))/22;
        });
      }
    }
  }
  if(g.expedition){
    // Leave the socket in place after collection. A mined support takes
    // its fixture with it. Low tunnels use a flush inlay under the ball.
    const sockets=[...g.pickups.filter(p=>p.kind!=='shovel'),...treasures.filter(t=>
      !t.id.startsWith('heart') && !('icon' in t) && !('rows' in t) && t.id!=='orchidHeart' &&
      !arenas.some(a=>a.reward===t.id))];
    for(const p of sockets){
      const y=Math.floor(p.y),cell=Math.floor(p.x)+(y-1)*g.cave.width;
      const low=!!g.cave.solid[cell+2*g.cave.width];
      const {mesh,r}=plate(p.x,y-(low?9:2)/22,36,13,.64);
      r(1,0,34,4,ink);r(3,2,30,3,iron);r(6,4,24,6,ink);
      r(8,4,20,5,'#34525a');r(9,5,18,3,'#628682');
      r(3,8,30,5,ink);r(4,9,28,3,rim);r(5,11,26,1,glint);
      for(const u of [6,26]){r(u,3,4,7,ink);r(u+1,4,2,6,gold);}
      for(let j=-4;j<=4;j++){
        const w=4-Math.abs(j);
        r(17-w,6+j,w*2+2,1,ink);
        if(w)r(18-w,6+j,w*2,1,j>=0?'#99ffdb':'#31b5b6');
      }
      updates.push(()=>{mesh.visible=!!g.cave.solid[cell];});
    }
    // Tie the hollow's low lintel into the deck with recessed timbers.
    const {r:frame}=plate(183.5,depth+118,66,46,-.22);
    for(const x of [3,35]){
      frame(x,0,9,46,ink);frame(x+1,0,7,45,'#53252a');frame(x+2,1,2,43,oak);
      for(const y of [2,17]){
        frame(x-1,y,11,4,ink);frame(x,y+1,9,2,iron);frame(x+4,y+1,2,2,rim);
      }
    }
    for(const [x,y] of grips){
      // Back the grapple beam with a braced mast planted in the launch shelf.
      // Keep the crossbeam and brass ring in front of this non-solid layer.
      const {r:post}=plate(x+.5,y+depth,66,249,-.28);
      post(26,0,14,249,ink);post(28,0,10,249,'#542837');post(29,0,5,249,'#773d36');
      post(29,0,1,249,'#ba6342');post(35,0,1,249,'#381e2b');
      for(const side of [-1,1])for(let i=0;i<24;i++){
        const u=33+side*(4+i);
        post(u,208+i,1,14,ink);post(u,211+i,1,8,'#743539');post(u,217+i,1,2,'#b06141');
      }
      for(const v of [4,62,136,208]){
        post(24,v,18,10,ink);post(25,v+2,16,6,iron);post(26,v+7,14,1,light);
        post(31,v+3,4,4,ink);post(32,v+4,2,2,rim);
      }
      // A brass chevron marks the launch spot even on a short viewport.
      const {r:mark}=plate(x+.5,y+depth-.12,22,22,-.15);
      mark(8,0,6,17,ink);mark(10,1,3,14,oak);
      mark(1,5,20,16,ink);mark(2,6,18,14,iron);mark(3,7,16,12,'#352438');
      for(let i=0;i<6;i++)for(const side of [-1,1])mark(10+side*i,15-i,2,3,i<2?glint:gold);
      const {r}=plate(x+.5,y+depth+10.55,66,33,.72);
      for(const u of [4,55]){
        r(u,10,7,23,ink);r(u+1,11,5,21,rim);r(u+2,12,2,20,gold);
        r(u+2,15,3,3,glint);r(u+2,27,3,3,glint);
      }
      r(22,9,22,10,ink);r(24,11,18,6,rim);r(24,15,18,2,gold);
      r(26,3,14,9,ink);r(28,1,10,3,ink);
      r(28,4,10,9,gold);r(30,3,6,2,gold);r(30,5,6,6,ink);
      r(28,6,2,5,glint);r(25,12,2,2,glint);r(39,12,2,2,glint);
    }
  }
  for(const beam of g.castle?.upper?.beams??[]){
    for(const x of [beam.x-1.4,beam.x+1.4]){
      let top=beam.y+1;
      while(top<g.cave.height && !g.cave.solid[Math.floor(x)+top*g.cave.width])top++;
      if(top>beam.y+1)chain(x,beam.y+1,top-beam.y-1);
    }
  }
  for(const d of g.machinery.devices){
    const {id,control,stations,target:{x,y},width:w,travel}=d;
    if(id==='sarcophagus'){
      const {r}=plate(x,y,74,68,-.32);
      for(let i=0;i<60;i++){
        const w=i<48 ? 28 : 28-Math.floor((i-48)**2/11);
        r(37-w,i,w*2,1,ink);r(39-w,i,w*2-4,1,'#254443');
        if(i%9)r(41-w,i,w*2-8,1,'#406454');
      }
      r(18,3,38,51,ink);r(22,4,30,51,'#170f21');
      r(9,0,56,5,iron);r(11,3,52,2,gold);
      const lid=plate(x,y-.18,30,60,.58);
      gildedLid(lid.r,15);
      // The heavy lid slides into the left recess in whole pixels.
      updates.push(()=>{lid.mesh.position.x=x-Math.round(d.progress*29)/22;});
      continue;
    }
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
      if(control==='bullseye'){
        // A straw archery butt on a timber stand, with the latch chain
        // running under the bridge to the compartment below.
        const {r}=plate(s.x,s.y-.12,38,43,-.12);
        for(const x of [6,25]){
          r(x,0,7,23,ink);r(x+1,1,5,21,oak);r(x+1,2,2,16,rim);
        }
        const face=plate(s.x,s.y-.12,38,43,-.08);
        for(const [radius,color] of [[17,ink],[15,oak],[14,gold],[13,'#fff0bc'],[10,'#b33028'],
          [7,'#fff0bc'],[4,'#b33028'],[2,gold]] as const){
          for(let j=-radius;j<=radius;j++){
            const l=Math.floor(Math.sqrt(radius*radius-j*j));
            face.r(18-l,24+j,2*l+1,1,color);
          }
        }
        const pin=plate(s.x,s.y+.75,29,12,.69);
        pin.r(0,4,27,4,ink);pin.r(0,5,26,2,glint);
        for(let j=0;j<4;j++)for(const d of [-1,1])pin.r(22-j,5+d*j,6,2,'#46dfc9');
        updates.push(()=>{pin.mesh.visible=d.used;face.mesh.material.color.setScalar(d.used ? .65 : 1);});
        continue;
      }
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
        const anchor=id==='bell'?39:id==='bookcase'?42:98;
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
        if(id==='bell'||id==='bookcase'){
          // A hollow brass ring matches the grappling eyes in the Watchtower.
          p(6,15,24,14,ink);p(10,11,16,22,ink);
          p(8,16,20,12,rim);p(11,13,14,18,rim);
          p(9,17,18,11,gold);p(12,14,12,16,gold);
          p(12,19,12,7,ink);p(15,17,6,11,ink);
          p(12,28,11,2,glint);p(9,22,2,5,glint);
        }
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
    if(id==='coal'||id==='bell'||id==='gallery'||id==='timber'){
      const h=id==='coal'?74:15,n=w*22;
      const {mesh,r}=plate(x,y-.54,n,h,.19);
      r(0,0,n,13,ink);r(2,2,n-4,9,oak);r(1,9,n-2,3,rim);r(2,11,n-4,1,gold);
      for(let i=6;i<n;i+=22){r(i,1,7,11,iron);r(i,7,6,2,light);r(i+2,4,2,2,gold);}
      if(id==='coal'){
        for(const i of [1,n-9]){r(i,12,8,62,ink);r(i+2,13,4,58,iron);r(i+2,15,1,55,light);}
        r(0,66,n,8,ink);r(3,68,n-6,4,rim);
        // The chain travels with the cage. Landing levers stay put for recall.
        for(const a of [2,n-10]){
          for(const b of [13,58,66]){
            r(a,b,8,7,ink);r(a+1,b+1,6,5,rim);r(a+3,b+2,2,2,glint);
          }
        }
        const u=n/2;
        for(let v=44;v<69;v+=5){
          r(u-3,v,6,7,ink);r(u-2,v+1,4,5,light);r(u-1,v+2,2,3,ink);
        }
        r(u-9,36,18,11,ink);r(u-6,33,12,17,ink);
        r(u-7,37,14,9,gold);r(u-5,35,10,13,gold);r(u-4,38,8,6,ink);
        r(u-5,45,9,2,glint);r(u-6,40,2,4,glint);
      }
      const top=id==='coal'?47:id==='bell'||id==='gallery'?39:99;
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
      if(id==='gallery'){
        const s=stations[0];
        chain(s.x,s.y+1,38.5-s.y-1);
        chain((s.x+x+w/2-.6)/2,38.5,w/2+x-.6-s.x,true);
        pulley(s.x,38.5);
      }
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
    }else if(id==='chapel'){
      const c=x+w/2,s=stations[0],top=y+12;
      chain((s.x+c)/2,top,c-s.x,true);chain(s.x,s.y+1,top-s.y-1);
      pulley(s.x,top);pulley(c,top);
      const rope=chain(c,top-5,5);
      const bell=plate(c,y+5,64,65,.4),b=bell.r;
      b(26,48,12,17,ink);b(29,52,6,11,rim);b(26,0,12,14,ink);b(28,2,8,7,gold);
      for(let j=0;j<42;j++){
        const a=12+Math.round(13*(1-Math.sqrt(j/42))+3*Math.cos(j*.15));
        b(32-a,j+11,a*2,1,ink);b(34-a,j+11,a*2-4,1,oak);
        b(35-a,j+11,a+3,1,rim);b(38-a,j+11,5,1,gold);b(39-a,j+11,2,1,glint);
      }
      for(const [v,k] of [[8,31],[17,22],[44,18],[51,15]]){
        b(32-k,v,2*k,7,ink);b(33-k,v+2,2*k-2,4,rim);b(34-k,v+5,k+2,1,glint);
      }
      const floor=plate(c,y,w*22,44,1.08),f=floor.r;
      for(let i=0;i<5;i++){
        f(i*22,0,22,44,ink);f(i*22+1,2,20,40,'#573341');
        f(i*22+2,39,19,3,light);f(i*22+3,35,13,3,'#90534c');
      }
      for(let j=0;j<43;j++)for(const dir of [-1,1])f(54+dir*Math.floor(j*.54+3*Math.sin(j*.5)),j,3,2,ink);
      const start=bell.mesh.position.y;
      updates.push(()=>{
        const fall=Math.round(chapelFall(d.progress)*22)/22;
        bell.mesh.position.y=start-fall;
        rope.scale.y=1+fall/5;rope.position.y=top-(5+fall)/2;
        floor.mesh.visible=fall<3;
      });
    }else if(id==='bookcase'){
      const s=stations[0],c=x+w/2;
      // Cross the face of the stone jamb to reach the sprocket.
      const edge=s.x+10/22;
      chain((c+edge)/2,s.y+.86,c-edge,true,1.05);
      chain(c,y+travel,s.y+1-y-travel,false,1.05);pulley(c,s.y+1,1.12);
      const n=w*22,h=travel*22;
      const shelf=plate(c,y,n,h,1.08),r=shelf.r;
      r(0,0,n,h,ink);r(2,1,n-4,h-2,oak);r(5,3,n-10,h-6,'#281328');
      const books=['#9d3039','#45716c','#aa6530','#594274'];
      for(let row=0;row<5;row++){
        const v=4+20*row;
        r(3,v-1,n-6,4,rim);r(4,v+2,n-8,1,gold);
        for(let i=0;i<6;i++){
          const a=6+5*i,t=10+(i+row*2)%6;
          r(a,v+3,4,t,books[(row+i)%4]);r(a,v+2+t,3,1,light);r(a,v+5,3,1,gold);
        }
      }
      // The pivot remains in the jamb as the shelf turns away.
      const pin=plate(x,y,7,h,1.12).r;
      pin(1,0,5,h,ink);pin(2,0,2,h,rim);
      for(const v of [3,49,101]){
        r(0,v,15,6,ink);r(1,v+1,12,4,iron);r(10,v+2,2,2,gold);
        pin(0,v-1,7,8,ink);pin(1,v,5,6,gold);pin(2,v+1,2,4,glint);
      }
      const wear=plate(c,y-.24,n,6,1.12).r;
      for(const [a,b,len] of [[3,3,14],[19,3,5],[27,3,15],[11,1,7],[24,1,12]])wear(a,b,len,1,'#b67b61');
      updates.push(()=>{
        const fraction=Math.round(Math.cos(d.progress*Math.PI/2)*n)/n;
        shelf.mesh.scale.x=fraction;shelf.mesh.position.x=x+w*fraction/2;
        shelf.mesh.visible=!d.latched;
      });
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
      }else if(id==='bowRack'){
        // Drop from the upper lever to the turning wheel beside the locker.
        chain(a.x,top,a.y-top+.56);
      }else if(control==='bullseye')chain(a.x,top,a.y-top+.7,false,.65);
      else if(control==='kick')chain(a.x,a.y+2,top-a.y-2,false,.65);
      else {
        chain(a.x,a.y,rail-a.y);
        if(rail>top)chain(u,top,rail-top,false,1.08);
      }
      chain((a.x+u)/2,rail,Math.abs(a.x-u),true,control==='bullseye' ? 1.08 : .65);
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
      if(id==='idol'||id==='cistern'||id==='bowRack'||id==='powderStore'||id==='archery'||g.castle)retract(mesh,travel,()=>d.progress);
      else updates.push(()=>{mesh.position.y=base+travel*d.progress;});
    }else{
      const n=w*22,{mesh,r}=plate(x+w/2,y,n,20,.96);
      r(0,0,n,17,ink);r(1,2,n-2,13,iron);r(1,13,n-2,3,rim);
      for(let i=5;i<n;i+=11){r(i,3,6,10,oak);r(i+1,8,4,4,gold);}
      if(d.spillFloor!==undefined){
        const s=stations[0],rail=y+.45;
        chain(s.x,s.y+1,rail-s.y-1);
        chain((s.x+x)/2,rail,x-s.x,true,1.06);
        pulley(s.x,rail,1.1);pulley(x-.5,rail,1.1);
        for(const side of [-1,1]){
          const {r:trim}=plate(x+(side>0?w:0)+side*.5,y-.1,22,25,1.08);
          trim(0,0,22,25,ink);trim(2,2,18,21,iron);
          for(const j of [3,17]){trim(0,j,22,5,oak);trim(0,j+3,22,2,rim);}
          trim(9,10,4,4,gold);
        }
      }else if(id==='chute'){
        // Repeat the sliding joint at both ladder openings.
        for(const x of [4,n-39])for(let u=0;u<24;u+=10)for(let y=0;y<13;y++){
          const offset=Math.floor((6-Math.abs(6-y))*.8);
          r(x+u+offset,y+2,9,1,ink);r(x+u+offset+1,y+2,4,1,glint);
        }
      }
      const start=mesh.position.x;
      updates.push(()=>{
        const open=d.spillFloor===undefined ? d.progress : Math.floor(d.progress*w)/w;
        mesh.position.x=start+open*w/2;
        mesh.scale.x=1-open;
        if(d.spillFloor!==undefined)mesh.material.map!.repeat.x=1-open;
      });
    }
  }
  for(const c of g.fires){
    const fire=campfire(texture,c.x,c.y);
    root.add(fire.base);
    updates.push(t=>fire.update(t,g.camp===c));
  }
  return {update(time:number){for(const update of updates)update(time);},dispose(){
    scene.remove(root);
    root.traverse(m=>{
      if(m instanceof T.Sprite)m.material.dispose();
      if(m instanceof T.Mesh){
        m.geometry.dispose();
        if(m.material.map && !sharedFireMap(m.material.map))m.material.map.dispose();
        m.material.dispose();
      }
    });
  }};
}
