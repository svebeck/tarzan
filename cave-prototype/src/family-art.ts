import * as T from 'three';
import {dressFamily} from './emberdeep.ts';
import {raiderPart,raidTroll} from './raider-sprites.ts';
import {panel} from './woodland-art.ts';
import {palette as c} from './pixel-palette.ts';
import {beat,call,reply,type Moment,type FamilyTrail} from './family-trail.ts';
import {snapPixel} from './render-scale.ts';

type Actor=Omit<ReturnType<typeof raidTroll>,'knees'>;
type Point={x:number;y:number};
type Frame=(t:number,p:Point,view:Point,width:number,origin:number)=>void;
const ease=T.MathUtils.smoothstep;
const clamp=T.MathUtils.clamp;
const sin=Math.sin;
function group(parent:T.Group,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y+z/7,z);return g;
}
function tile(parent:T.Group,x:number,y:number,z:number,w:number,h:number){
  const sheet=panel(parent,x,y,z,w/22,h/22,22);
  sheet.mesh.material.side=T.DoubleSide;
  return sheet;
}
function star(root:T.Group){
  const {mesh,rect:r}=tile(root,0,0,.94,25,25);
  for(const [w,h] of [[3,21],[21,3],[7,7]])r((25-w)/2,(25-h)/2,w,h,c.y);
  r(4,12,17,1,c.W);r(12,4,1,17,c.W);r(10,10,5,5,c.w);
  return (x:number,y:number,power:number)=>{
    mesh.visible=power>.04;mesh.scale.setScalar(power);mesh.position.set(x,y+.14,.94);
  };
}
function stone(parent:T.Group,width:number,snow=false){
  // The distant cliff extends behind the playable bank, with a chipped edge.
  const height=snow?255:105;
  const {rect:r}=tile(parent,0,-height/22,-.3,width,height);
  const tones=snow?['#26316a','#32478a','#4a67aa','#6384bf','#8fb6dd','#c2eeff']:
    ['#552338','#76313a','#993e38','#ae5239','#de7540','#ffc177'];
  for(let y=0;y<height;y+=2){
    const drop=height-y;
    const inset=Math.floor(Math.abs(9*sin(y*.073))+Math.abs(4*sin(y*.13))+drop*.06);
    for(let i=inset;i<width-inset;i+=3){
      const rock=Math.sin(i*.065-y*.042)+Math.sin(i*.14+y*.05)*.64+Math.sin(i*.37-y*.21)*.24;
      const shade=clamp(Math.floor(1.48+rock-drop/116),0,3);
      r(i,y,3,2,tones[shade]);
      if(drop<11+7*sin(.31*i))r(i,y,3,2,tones[3]);
      if(drop<6+2*sin(.16*i))r(i,y,3,2,tones[4]);
      if(drop<=2)r(i,y,3,2,tones[5]);
    }
  }
}
function moteBurst(root:T.Group,color:string,count=13){
  const bits=Array.from({length:count},(_,i)=>{
    const {mesh,rect:r}=tile(root,0,0,.56,4,3);
    r(0,0,3,2,i%2?color:c.w);r(2,1,2,2,color);
    return mesh;
  });
  return (x:number,y:number,t:number)=>{
    bits.forEach((bit,i)=>{
      const u=t-i%4*.04;
      bit.visible=u>0&&u<.72;
      bit.position.set(x+u*(1+i%6)*.67,y+u*(i%7+1)-9*u*u,.56);
      bit.rotation.z=u*i;bit.scale.setScalar(1.1-u);
    });
  };
}
function pose(a:Actor,x:number,y:number,face:number,t:number,size:number,stride=0,z=0){
  const swing=sin(t*12)*stride;
  a.group.position.set(x,y+Math.abs(swing)*.06+z/7,z);
  a.group.scale.set(face*size,size,size);
  a.group.rotation.z=0;a.head.rotation.z=.05*swing;
  a.arms[0].rotation.z=-.55*swing;a.arms[1].rotation.z=.55*swing;
  a.legs[0].rotation.z=.55*swing;a.legs[1].rotation.z=-.55*swing;
}
function wizard(root:T.Group,hat=true){
  const robe=group(root);
  raiderPart(robe,'cape',-.32,1.52,-.08);
  raiderPart(robe,'robe',0,0,.08);
  if(!hat){
    // A round bald crown peeks out once the brim lifts.
    const {rect:r}=tile(robe,.08,1.82,.1,17,11);
    for(let i=0;i<10;i++){
      const u=Math.floor(i*i*.055);
      r(u,i,17-u*2,1,c.k);
      if(i<8)r(u+2,i,13-u*2,1,i<3?c.s:c.p);
    }
    r(9,5,3,2,c.w);
  }
  raiderPart(robe,hat?'hat':'bare',.06,1.86,.13);
  const staff=group(robe,.72,1.2,.04);
  raiderPart(staff,'staff',0,0,0);raiderPart(staff,'gem',0,1.32,.01);
  return {robe,staff};
}
function pack(root:T.Group){
  return [0,1,2].map(i=>{
    const actor=raidTroll(i);root.add(actor.group);return actor;
  });
}
function tint(root:T.Group,color:number,opacity=1){
  root.traverse(node=>{
    if(!(node instanceof T.Mesh))return;
    const m=node.material=node.material.clone();
    m.color.multiply(new T.Color(color));
    if(opacity<1){m.transparent=true;m.opacity=opacity;m.alphaTest=.2;m.depthWrite=false;}
  });
}

// These are scenery, with their own poses. They never enter the enemy list or
// share the portal warp materials attached to the opening and final cast.
export function familyArt(parent:T.Group,person:(tunic:number,hair:number,size:number)=>Actor){
  function family(root:T.Group){
    const mum=person(0x9b5260,0x52382c,1.02),kid=person(0xcea74f,0x583e2c,.73);
    root.add(mum.group,kid.group);dressFamily(mum,kid);
    return {mum,kid};
  }
  function build(kind:Moment,root:T.Group):Frame{
    if(kind==='morning'||kind==='home'){
      const knock=star(root),answer=star(root);
      return (t,p)=>{
        knock(kind==='home'?18:21.74,kind==='home'?37.44:37.42,.77*call(t));
        answer(kind==='home'?p.x+.4:22.98,kind==='home'?p.y+.15:38.34,.9*reply(t));
      };
    }
    if(kind==='jar'||kind==='chart')return keepsake(root,kind);
    if(kind==='pipes')return dungeon(root);
    const {mum,kid}=family(root);
    if(kind==='sled'){
      const slope=group(root);stone(slope,700,true);
      // A runner, tow post and slatted seat silhouette against the sky.
      const sled=group(root);
      const {rect:r}=tile(sled,0,0,.63,59,15);
      r(1,0,53,4,c.N);r(4,2,50,2,c.y);
      for(const x of [9,40])r(x,4,5,5,c.B);
      r(0,7,53,8,c.k);r(2,9,49,4,c.c);
      for(let j=0;j<6;j++)r(50+j,1+j,4,3,c.g);
      const trolls=pack(root),{robe,staff}=wizard(root);
      const snow=moteBurst(root,c.h);
      tint(root,0xc3d6ff);
      return (t,p,view,width)=>{
        const travel=ease(t,.15,2.95),chase=ease(t,.9,3.58);
        const x=-2.6+17*travel,y=-.16*x;
        root.position.x=snapPixel(view.x+Math.min(width*.19,2));
        root.position.y=snapPixel(44.1+Math.min(0,(view.y-42)*.38));
        slope.rotation.z=-.16;
        sled.position.set(x,y,.1);sled.rotation.z=-.16;
        pose(mum,x-.48,y+.52,1,t,.90,0,.2);pose(kid,x+.38,y+.51,-1,t,.68,0,.3);
        mum.arms[1].rotation.z=1.48;kid.legs[0].rotation.z=-1.24*beat(t,.28);
        kid.arms[1].rotation.z=1.8+sin(t*14)*.42;
        trolls.forEach((a,i)=>{
          const u=-4.85-i*1.52+22*chase;
          pose(a,u,-.16*u,1,t+i,1.13,1,.04*i);a.group.rotation.z=-.23;
        });
        const chaseX=2.1+14*ease(t,1.36,3.8);
        robe.position.set(chaseX,-.16*chaseX-.15*beat(t,1.05),-.16);
        robe.rotation.z=.37*sin(Math.PI*ease(t,.6,1.5));staff.rotation.z=.4*sin(t*5);
        snow(x-1,y,t-.62);
      };
    }
    if(kind==='beacon'){
      stone(root,100,true);
      const guard=raidTroll(0);root.add(guard.group);
      const tin=tile(root,0,0,.75,9,9);
      tin.rect(0,0,9,9,c.N);tin.rect(1,1,7,7,c.h);tin.rect(2,2,5,2,c.a);
      const blink=star(root);
      return (t,p,view,width,origin)=>{
        root.position.x=snapPixel(clamp(origin+4,view.x-width*.53,view.x+width*.52));
        root.position.y=38.45;
        pose(mum,-1.15,0,1,t,.88);pose(kid,-.2,0,-1,t,.74,0,.22);
        kid.arms[1].rotation.z=2.23-.94*ease(t,1.07,1.38);
        tin.mesh.position.y=1.27-.62*ease(t,1.07,1.38);
        tin.mesh.position.x=-.58;tin.mesh.rotation.z=.42*sin(9*t);
        pose(guard,1.22,0,t<1.46?1:-1,t,1.24);
        guard.head.rotation.z=.25*ease(t,1.52,1.75);
        blink(-.58,1.3,1.35*call(t));
      };
    }
    if(kind==='briars'){
      const trolls=pack(root),{robe}=wizard(root);
      // A moss-covered arcade below the processional stair.
      const backing=tile(root,0,-8,-.52,311,205);
      for(let j=0;j<14;j++){
        const x=22*j,h=165+j*2;
        for(let k=0;k<8;k++){
          const w=k<3?10+k*4:21;
          backing.rect(x+(22-w)/2,h-k*5,w,5,k%2?c.q:c.G);
        }
        if(j%3===0){
          backing.rect(x,0,22,h,c.q);backing.rect(x+3,0,6,h,c.G);
          for(let k=0;k<h;k+=18)backing.rect(x,k,22,3,c.J);
        }
        for(let k=0;k<4;k++)backing.rect(x+5*k,h-6-(k*j)%14,4,10+(k*j)%14,k%2?c.j:c.f);
      }
      const stair=tile(root,0,-1,-.48,311,42);
      for(let j=0;j<14;j++){
        const h=10+j*2,u=22*j;
        stair.rect(u,3+j*2,22,10,c.q);stair.rect(u,h-1,21,3,c.G);
        stair.rect(u,h,22,2,c.f);stair.rect(u,h+2,22,1,c.F);
      }
      const vine=group(root,0,6,.63);
      const {rect:r}=tile(vine,0,-5,.01,21,112);
      for(let i=0;i<112;i++){
        const x=8+Math.round(2*sin(i*.22));
        r(x,i,5,1,c.q);r(x+1,i,2,1,c.F);
        if(i%11===1){r(x+(i%2?-6:4),i,7,5,c.j);r(x+(i%2?-5:4),i+2,6,2,c.f);}
      }
      const leaves=moteBurst(root,c.F);
      return (t,p,view,width)=>{
        root.position.x=snapPixel(view.x+Math.min(4,width*.33));root.position.y=29.65;
        const u=ease(t,.1,2.8),duck=sin(Math.PI*ease(t,.17,1.62));
        const floor=(x:number)=>.09*x+.25;
        const x=.84+4.4*u;
        pose(mum,x,floor(x)-.22*duck,-1,t,.94,.5);
        pose(kid,x+.79,floor(x+.79)-.17*duck,-1,t,.7,.4,.18);
        mum.group.rotation.z=.63*duck;mum.arms[1].rotation.z=1.28+sin(13*t)*.46;
        robe.position.set(x+2,floor(x+2),-.24);
        trolls.forEach((a,i)=>{
          const k=-2.65-i*1.48+2.42*ease(t,0,1.25)-.65*ease(t,1.25,1.58);
          pose(a,k,floor(k),1,t+i,1.36-i*.09,1-ease(t,1.25,1.54));
          a.group.rotation.z=(i===0 ? .68 : .22)*sin(Math.PI*ease(t,1.18,2.06));
        });
        vine.rotation.z=t<1.2?0:.24*sin((t-1.2)*9)*Math.exp(-(t-1.2)*2);
        leaves(0,2,t-1.22);
      };
    }
    if(kind==='bridge'){
      const trolls=pack(root),{robe}=wizard(root);
      // Anchor both ends at the neighbouring treetops, behind the active cable.
      for(const side of [-1,1]){
        const post=tile(root,side*7.35,-15,-.3,25,381).rect;
        post(0,0,25,377,c.v);post(3,0,17,377,c.b);post(4,0,5,377,c.B);
        for(let y=290;y<381;y+=14)post(1,y,23,3,c.c);
      }
      const planks=Array.from({length:17},(_,i)=>{
        const board=tile(root,0,0,.5,20,25);
        const r=board.rect;
        r(0,0,20,6,c.k);r(1,2,18,3,c.B);r(1,5,18,1,c.g);
        r(0,20,20,3,c.b);r(0,22,20,1,c.g);
        if(i%2===0){r(7,4,4,21,c.v);r(9,5,2,19,c.c);}
        return board.mesh;
      });
      const leaves=moteBurst(root,c.c);
      tint(root,0xffc797);
      return (t,p,view,width)=>{
        root.position.set(snapPixel(Math.min(view.x+width*.48,19.2+(view.x-14)*.42)),55.26,-.78);
        const sag=.42+1.57*ease(t,.2,1.08)-1.57*ease(t,1.08,1.33);
        const height=(x:number)=>-sag*Math.max(0,1-(x/7.35)**2);
        planks.forEach((m,i)=>{
          const x=(i-8)*.89;
          m.position.x=x;m.position.y=height(x)+.4;m.rotation.z=2*sag*x/54;
        });
        const u=ease(t,0,3),jump=ease(t,1.12,1.86);
        trolls.forEach((a,i)=>{
          const x=-1.24-i*1.4+7*u+(i===2?-2*jump:0);
          pose(a,x,height(x)+(i===2?5*jump:0),1,t+i,1.13,.82);
          if(i===2)a.group.rotation.z=jump*5;
        });
        leaves(-3,1.65,t-1.4);
        const x=1.32+4*u;
        pose(mum,x,height(x),t<1.28?1:-1,t,.9,.42);
        pose(kid,x-1,height(x-1),t<1.28?1:-1,t,.72,.48);
        robe.position.set(x+1.63,height(x+1.63),-.25);
      };
    }
    if(kind==='puppet'){
      // Tie the shadow show to the lantern deck and keep foliage behind the room.
      const boards=tile(root,0,-1.03,-.12,137,111).rect;
      for(let j=0;j<10;j++){
        boards(3,j*10,131,10,c.k);boards(4,j*10+1,129,9,c.b);
        boards(4,j*10+8,129,2,c.B);
      }
      for(const x of [3,125]){boards(x,0,9,100,c.v);boards(x+2,0,3,100,c.B);}
      boards(0,98,137,10,c.k);boards(1,101,135,5,c.c);boards(3,105,131,2,c.g);
      const wall=tile(root,0,0,-.08,111,63),r=wall.rect;
      r(0,0,111,63,c.k);r(3,3,105,57,c.B);r(6,5,99,53,c.c);r(8,7,95,49,c.g);
      for(let j=0;j<12;j++)r(9,8+j*4,93,4,j<4?c.g:j<8?c.y:c.w);
      const hand=group(root,-.5,1.14,.12);
      raiderPart(hand,'looseHat',0,0,0);
      const {robe}=wizard(root);
      for(const a of [hand,robe,mum.group,kid.group])tint(a,0x23122b);
      const blind=group(root,0,2.77,.77);
      const shutter=tile(blind,0,-2.62,0,108,58);
      for(let j=0;j<58;j+=7){
        shutter.rect(0,j,108,7,c.k);shutter.rect(3,j+1,102,5,c.b);shutter.rect(3,j+5,102,1,c.c);
      }
      const frame=tile(root,0,0,.81,115,66);
      for(const x of [1,107])frame.rect(x,0,7,66,c.v);
      frame.rect(0,0,115,6,c.k);frame.rect(0,4,115,2,c.c);
      return t=>{
        root.position.set(58,35,-.32);
        pose(mum,-1.47,.11,1,t,1.11);
        mum.head.rotation.z=.24*sin(t*16);mum.group.rotation.z=-.12*sin(t*14);
        pose(kid,-.49,.12,1,t,.79);
        kid.arms[1].rotation.z=2.27+.25*sin(t*14);
        hand.position.x=-.14;hand.scale.setScalar(.68);hand.rotation.z=.37*sin(t*12);
        robe.position.set(1.38,.1,.1);robe.scale.set(-.78,.78,.78);
        robe.rotation.z=.27*ease(t,1.49,1.83);
        blind.scale.y=Math.max(.001,ease(t,2,2.25));
      };
    }
    if(kind==='sneeze'){
      const troll=raidTroll(0);root.add(troll.group);
      const {robe}=wizard(root,false);
      const hat=raiderPart(root,'looseHat',0,0,.62),dust=moteBurst(root,c.g);
      stone(root,178);
      root.position.set(82.65,32,-1.5);
      return t=>{
        const flight=ease(t,.54,1.4);
        const getaway=ease(t,2.03,3.8)*11;
        // Step down off the bluff onto the far side of the nose.
        const drop=(x:number)=>-2*ease(x+getaway,3.55,5.25);
        const sneeze=sin(Math.PI*ease(t,.28,.89));
        pose(troll,-3+getaway,drop(-3),1,t,1.3,.25);
        troll.group.rotation.z=-.38*sneeze;troll.head.rotation.z=-.29*sneeze;
        pose(mum,2.8+getaway,drop(2.8),t<2.1?-1:1,t,.95,.55);
        pose(kid,1.67+getaway,drop(1.67),t<2.1?-1:1,t,.78,.55);
        kid.arms[1].rotation.z=2.42*flight;
        robe.position.set(-1.16+getaway,drop(-1.16),0);
        hat.position.set(-1.1+2.77*flight+getaway,1.86-.99*flight+1.6*sin(Math.PI*flight)+drop(1.67),.62);
        hat.rotation.z=-Math.PI*2*flight+.16*flight;
        dust(-2.2,1.48,t-.49);
      };
    }
    if(kind==='pool'){
      // Reflected sprites hang below the surface. The two halves drift apart
      // when the wizard draws his staff through the water.
      tint(root,0x95edff,.78);
      const staff=group(root,0,0,.48);raiderPart(staff,'staff',0,.12,0);
      raiderPart(staff,'gem',0,1.44,.02);
      const rings=Array.from({length:6},()=>{
        const line=tile(root,0,0,.56,56,1);line.rect(0,0,56,1,c.l);return line.mesh;
      });
      return (t,p,view,width,origin)=>{
        const split=ease(t,1.58,2.49);
        root.position.set(clamp(origin+2.6,38,41.9),25.98,.61);
        pose(mum,-.64-split,0,1,t,1.12);
        pose(kid,.54+split,0,-1,t,.92,0,.06);
        for(const actor of [mum,kid]){
          actor.group.scale.y*=-1+split;
          actor.group.visible=t<2.48;
        }
        mum.group.rotation.z=.42;mum.arms[1].rotation.z=1.27+.32*sin(t*11);
        kid.head.rotation.z=.24*sin(t*7);
        staff.visible=t>1.18&&t<2.6;
        staff.position.x=2.64-5.3*ease(t,1.18,2.58);
        staff.rotation.z=-.27;
        rings.forEach((m,i)=>{
          m.position.x=.28*sin(t*4+i);
          m.position.y=-.15-i*.24-.1*sin(t*6+i)-split*.47;
          m.scale.x=.55+split*1.1;
        });
      };
    }
    // The rival launch turns broadside while the player's raft is still in the head pool.
    const crew=pack(root),{robe,staff}=wizard(root);
    const hull=tile(root,0,-.34,.74,176,27);
    for(let i=0;i<24;i++){
      const u=Math.round((24-i)**1.05*.64);
      hull.rect(u,i,176-u*2,1,i<3?c.N:i===21?c.g:i%6?c.B:c.b);
    }
    for(let i=0;i<5;i++){
      const u=29+i*29;
      hull.rect(u,7,9,9,c.k);hull.rect(u+1,8,7,7,c.g);hull.rect(u+2,9,5,5,c.N);
    }
    const oars=[-1,1].map(side=>{
      const oar=group(root,side*1.88,.9,.93);
      const {rect:r}=tile(oar,0,-1.74,0,8,44);
      r(2,0,4,44,c.k);r(3,3,2,40,c.g);r(0,0,8,17,c.v);r(1,2,6,14,c.c);
      return oar;
    });
    const wake=moteBurst(root,c.l);
    tint(root,0xd4eaff);
    return (t,p,view,width)=>{
      const turn=Math.cos(Math.PI*2*ease(t,.21,2.24));
      const x=view.x+Math.min(width*.38,5.25)+ease(t,2.06,3.4)*12;
      root.position.set(snapPixel(x),39.14+.055*sin(t*6),-1.42);
      root.scale.setScalar(.78);
      root.rotation.z=.045*sin(t*7);
      hull.mesh.scale.x=.56+.44*Math.abs(turn);
      pose(mum,-.56*turn,.14,1,t,1,0,.35);
      pose(kid,.33*turn,.42,-1,t,.78,0,.51);
      kid.arms[1].rotation.z=2.21+.53*sin(t*16);
      crew.forEach((a,i)=>{
        const side=i===0?-1:1;
        pose(a,(i===2?-3:side*1.56)*turn,.12,side,t,1.17,.28,-.35+i*.21);
        a.arms[1].rotation.z=1.24+.52*sin(8*t+i*3.1);
        if(i<2){
          oars[i].position.x=side*1.8*turn;
          oars[i].rotation.z=side*(.81+.49*sin(8*t+i*3.1));
        }
      });
      robe.position.set(2.84*turn,.16,-.63);staff.rotation.z=-.86;
      wake(-1.7,-.15,t-.44);
    };
  }
  const cache=new Map<Moment,{root:T.Group;frame:Frame}>();
  let current:T.Group|undefined;
  return (trail:FamilyTrail|undefined,p:Point,view:Point,width:number)=>{
    if(current)current.visible=false;
    const kind=trail?.kind;
    if(!kind || !trail || trail.elapsed<0)return;
    const t=trail.elapsed;
    if(t>=4 && !['jar','pipes','chart','puppet'].includes(kind))return;
    let shot=cache.get(kind);
    if(!shot){
      const root=group(parent,0,0,-1.6);
      if(kind==='home'||kind==='morning')root.position.set(0,.15,1.06);
      const animate=build(kind,root);
      // Let distant scenery recede without abruptly cutting out a whole ridge
      // or bridge when the player pauses to watch the ending.
      const transient=['sled','beacon','briars','bridge','sneeze','boat','pool'].includes(kind);
      const layers:{material:T.Material;opacity:number}[]=[];
      if(transient)root.traverse(node=>{
        if(!(node instanceof T.Mesh))return;
        const material=node.material=node.material.clone();
        material.transparent=true;
        material.alphaTest=.01;
        layers.push({material,opacity:material.opacity});
      });
      const frame:Frame=transient ? (time,hero,camera,halfWidth,start)=>{
        animate(time,hero,camera,halfWidth,start);
        const opacity=ease(time,0,.2)*(1-ease(time,3.05,3.96));
        for(const layer of layers)layer.material.opacity=opacity*layer.opacity;
      } : animate;
      shot={root,frame};
      cache.set(kind,shot);
    }
    current=shot.root;current.visible=true;
    shot.frame(t,p,view,width,trail.origin);
  };
}

function keepsake(root:T.Group,kind:'jar'|'chart'):Frame{
  const chart=kind==='chart';
  root.position.set(chart?41:43.45,chart?25.32:30,-.27);
  const paper=tile(root,0,0,0,42,38),r=paper.rect;
  for(let y=0;y<38;y++){
    const u=y%13<3?2:0;
    r(u,y,42-u*2,1,c.b);
    if(y>1&&y<36)r(2+u,y,38-u*2,1,y<5?c.c:c.y);
    if(y>4&&y<34)r(4+u,y,34-u*2,1,c.w);
  }
  r(19,33,4,4,c.v);
  function figure(x:number,h:number,ink:string){
    r(x-2,h,6,6,ink);r(x-1,h+1,4,4,c.w);
    r(x,10,2,h-10,ink);r(x-4,14,10,2,ink);
    for(let i=0;i<4;i++){r(x-i,10-i,2,1,ink);r(x+i,10-i,2,1,ink);}
  }
  if(chart){
    const portrait=raiderPart(root,'hat',-.37,.92,.05);
    portrait.scale.setScalar(.52);
    const doodle=tile(root,-.24,.63,.1,18,8);
    for(let i=0;i<9;i++){
      const y=Math.round(3+2*sin(i*.79));
      doodle.rect(8+i,y,2,3,c.k);doodle.rect(8-i,y,2,3,c.k);
    }
    for(let i=0;i<3;i++)r(25+i*4,25,3,6,c.R);
    r(25,21,11,6,c.R);r(29,21,3,4,c.w);
    for(const x of [25,32]){r(x,13,4,4,c.v);r(x+1,9,2,4,c.v);}
  }else{
    figure(10,18,c.T);figure(20,15,c.c);figure(30,18,c.R);
    for(let i=0;i<16;i++){r(5+i,23+Math.floor(i*.5),2,2,c.b);r(35-i,23+Math.floor(i*.5),2,2,c.b);}
    const jar=tile(root,-1.28,-.85,.1,15,20).rect;
    jar(0,0,15,15,c.k);jar(1,2,13,12,c.T);jar(3,3,2,9,c.l);jar(2,14,11,6,c.q);jar(1,18,13,2,c.h);
  }
  const firefly=star(root);
  return t=>{
    if(chart){root.scale.y=.25+.75*ease(t,0,.33);return;}
    const u=ease(t,.27,2.1);
    firefly(-1.28+.85*u+.25*sin(8*t)*u,.03+1.6*u,.4*(1-u));
  };
}

function dungeon(root:T.Group):Frame{
  // The key sits on the final balcony. The grille is in the rear wall,
  // well short of the working stair gate.
  root.position.set(79.4,32.04,-.3);
  const {rect:r}=tile(root,0,0,0,66,55);
  r(0,0,66,55,c.k);r(2,2,62,51,c.m);r(4,4,58,47,c.v);r(7,7,52,41,c.k);
  const pipes=[0,1,2].map(i=>{
    const {mesh,rect:b}=tile(root,-2-i*.94,1.64,.11,22,12);
    b(0,0,22,12,c.k);b(1,2,20,8,c.B);b(2,7,18,2,c.g);
    b(0,1,4,10,c.m);b(1,7,2,3,c.h);
    return mesh;
  });
  const hands=[-1,1].map(side=>{
    const {mesh,rect:h}=tile(root,side*.54,.64,.15,18,24);
    const skin=side<0?c.p:c.y;
    h(3,3,13,12,skin);h(0,9,3,7,skin);h(6,0,7,5,side<0?c.R:c.c);
    for(let i=0;i<4;i++)h(4+i*3,14,2,[8,10,9,6][i],skin);
    return mesh;
  });
  const shadow=tile(root,0,.32,.24,41,40);
  shadow.rect(1,0,39,20,c.k);shadow.rect(9,19,23,17,c.k);shadow.rect(7,28,28,4,c.m);
  shadow.rect(17,35,7,5,c.k);shadow.rect(10,25,11,2,c.R);
  const bars=tile(root,0,0,.3,66,55);
  for(let i=8;i<65;i+=10){bars.rect(i,5,4,45,c.m);bars.rect(i,6,1,44,c.M);}
  const flash=star(root);
  return (t,p)=>{
    pipes.forEach((m,i)=>m.position.y=1.87+.18*(call(t-(2-i)*.075)+reply(t-i*.075)));
    hands.forEach((m,i)=>{
      const up=ease(t,.63+i*.18,1.3+i*.16);
      m.visible=up>.08;
      m.position.y=.7+up*.48;
      m.material.color.setHex(t>2.65?0x805762:0xffffff);
      const size=(i ? .7 : 1)*(t>2.65 ? .72 : 1);
      m.scale.set(i ? -size : size,size,1);
    });
    shadow.mesh.visible=t>2.1&&t<3.19;
    shadow.mesh.position.x=2.6-5.2*ease(t,2.1,3.19);
    flash(p.x-79.4+.55,p.y-31.97,reply(t));
  };
}
