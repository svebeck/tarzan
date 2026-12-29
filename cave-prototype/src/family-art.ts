import * as T from 'three';
import {dressFamily} from './emberdeep.ts';
import {raiderPart,raidTroll} from './raider-sprites.ts';
import {panel} from './woodland-art.ts';
import {palette as c} from './pixel-palette.ts';
import {briars,ferryDock} from './river-trial.ts';
import {beat,call,ferryScene,isEscapeKind,reply,type Moment,type FamilyTrail} from './family-trail.ts';
import type {EscapeKind} from './family-escape.ts';

type Actor=Omit<ReturnType<typeof raidTroll>,'knees'>;
type Point={x:number;y:number};
type Frame=(t:number,p:Point)=>void;
const ease=T.MathUtils.smoothstep;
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
function pose(a:Actor,x:number,y:number,face:number,t:number,size:number,stride=0,z=0){
  const swing=sin(t*12)*stride;
  a.group.position.set(x,y+Math.abs(swing)*.06+z/7,z);
  a.group.scale.set(face*size,size,size);
  a.group.rotation.z=0;a.head.rotation.z=.05*swing;
  a.arms[0].rotation.z=-.55*swing;a.arms[1].rotation.z=.55*swing;
  a.legs[0].rotation.z=.55*swing;a.legs[1].rotation.z=-.55*swing;
}
function wizard(root:T.Group){
  const robe=group(root);
  raiderPart(robe,'cape',-.32,1.52,-.08);
  raiderPart(robe,'robe',0,0,.08);
  const hat=raiderPart(robe,'hat',.06,1.86,.13);
  const bare=raiderPart(robe,'bare',.06,1.86,.12);
  const staff=group(robe,.72,1.2,.04);
  raiderPart(staff,'staff',0,0,0);raiderPart(staff,'gem',0,1.32,.01);
  return {robe,staff,hat,bare};
}
function pack(root:T.Group){
  return [0,1,2].map(i=>{
    const actor=raidTroll(i);root.add(actor.group);return actor;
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
  function build(kind:Exclude<Moment,EscapeKind|'puppet'>,root:T.Group):Frame{
    if(kind==='morning'||kind==='home'){
      const knock=star(root),answer=star(root);
      return (t,p)=>{
        knock(kind==='home'?18:21.74,kind==='home'?37.44:37.42,.77*call(t));
        answer(kind==='home'?p.x+.4:22.98,kind==='home'?p.y+.15:38.34,.9*reply(t));
      };
    }
    return keepsake(root,kind);
  }
  const cache=new Map<Moment,{root:T.Group;frame:Frame}>();
  const props=new Map<EscapeKind|'puppet',ReturnType<typeof sceneProp>>();
  let current:T.Group|undefined;
  let currentProp:T.Group|undefined;
  let escape:ReturnType<typeof escapeCast>|undefined;
  function sceneProp(kind:EscapeKind|'puppet') {
    const root=group(parent);
    if(kind==='sled') {
      const {rect:r}=tile(root,0,-10/22,1.13,92,12);
      r(1,0,85,3,c.k);r(5,1,78,2,c.y);
      for(const x of [12,69])r(x,3,5,4,c.B);
      r(1,6,85,6,c.k);r(4,7,79,4,c.c);r(6,10,75,1,c.y);
      for(let j=0;j<6;j++)r(83+j,1+j,3,2,c.g);
      return {root,update(trail:FamilyTrail) {
        const sled=trail.sled;
        if(!sled){root.visible=false;return;}
        root.position.set(sled.x,sled.y,0);
        root.rotation.z=sled.angle;
      }};
    }
    if(kind==='puppet') {
      for(const x of [55.65,59.15]){
        const {rect:r}=tile(root,x,34,-.16,7,60);
        r(0,0,7,60,c.k);r(1,1,5,58,c.b);r(1,6,2,52,c.B);
        r(0,4,7,3,c.B);r(0,53,7,3,c.g);
      }
      const {rect:r}=tile(root,57.4,34.87,-.18,80,40);
      r(0,0,80,40,c.k);r(3,3,74,34,c.b);
      for(let j=0;j<7;j++){
        r(5,4+j*4,70,3,j%3===0?c.B:c.b);
        r(7,5+j*4,67,1,c.B);
      }
      r(0,0,80,3,c.v);r(0,37,80,2,c.c);
    }
    const clue=kind==='pipes' ? dungeon(root) : undefined;
    return {root,update(trail:FamilyTrail,p:Point) {clue?.(Math.max(0,trail.elapsed),p);}};
  }
  function paddle(root:T.Group) {
    const oar=group(root);
    const {rect:r}=tile(oar,0,-1.62,.02,8,42);
    r(2,1,4,41,c.k);r(3,3,2,38,c.B);r(3,14,1,26,c.E);
    r(0,1,8,11,c.k);r(1,0,6,14,c.k);r(1,2,6,9,c.B);
    r(2,1,4,12,c.c);r(2,2,1,9,c.E);r(3,14,2,2,c.y);
    const foam=tile(root,0,0,.52,20,6);
    foam.rect(0,0,17,1,c.a);foam.rect(3,1,16,1,c.l);
    foam.rect(5,2,6,1,c.w);foam.rect(2,4,2,2,c.l);foam.rect(15,3,2,1,c.w);
    return (active:boolean,x:number,y:number,phase:number)=>{
      oar.visible=active;
      foam.mesh.visible=active && Math.cos(phase)>.1;
      if(!active)return;
      oar.rotation.z=-.49*sin(phase);
      oar.position.set(x,y+.72-.17*Math.cos(phase)+.44/7,.44);
      foam.mesh.position.set(x+1.4*sin(oar.rotation.z)-.15,y-.84+.52/7,.52);
    };
  }
  function escapeCast() {
    const root=group(parent,0,0,.98);
    const {robe,staff,hat,bare}=wizard(root);
    const {mum,kid}=family(root);
    const actors=[mum,kid,...pack(root)];
    const oars=[paddle(root),paddle(root)];
    const duck=(x:number)=>briars.some(u=>x>u-1 && x<u+4);
    return {root,update(trail:FamilyTrail) {
      const time=Math.max(0,trail.elapsed);
      const party=trail.escapeActors;
      const leader=party[0];
      const ferry=trail.kind==='briars' && leader.motion==='deck';
      const rowing=ferry && time>0 && leader.x<ferryDock+2.6;
      const laugh=ferry && time>ferryScene.laugh && time<ferryScene.back;
      const stroke=time*6.8;
      oars.forEach((draw,i)=>{
        const troll=party[3+i*2];
        draw(rowing,troll.x+.24,troll.y,stroke+i*.25);
      });
      robe.visible=(leader.scale ?? 1)>.02;
      robe.position.set(leader.x,leader.y-(leader.motion==='swim'?.92:0),0);
      const size=leader.scale ?? 1;
      const height=ferry && duck(leader.x) ? .49 : leader.motion==='deck' ? .69 : 1;
      robe.scale.set(size*(leader.face??1),size*height,size);
      robe.rotation.z=leader.tilt ?? (leader.motion==='swim'?-.42:0);
      if(laugh)robe.rotation.z=-.1+.08*sin(time*21);
      staff.rotation.z=ferry ? -.28 : leader.motion==='deck' ? -.82 : .13*sin(time*11);
      const sneeze=trail.kind==='sneeze' ? Math.sin(Math.PI*ease(time,.45,1.4)) : 0;
      hat.position.set(.06+.31*sneeze,1.86+1.15*sneeze,.13);
      hat.rotation.z=-1.38*sneeze;
      bare.visible=sneeze>.23;
      actors.forEach((actor,i)=>{
        const {x,y,motion,scale=1,tilt=0,face=1}=party[i+1];
        const seated=motion==='deck',hanging=motion==='climb'||motion==='cable';
        const swimming=motion==='swim';
        const stride=motion==='walk'?.86:hanging?.8:0;
        const phase=time+i*.33;
        pose(actor,x,y-(swimming?.79:0),face,phase,scale*(i===0?1:i===1?.79:1.04),stride,.03+i*.018);
        actor.group.visible=scale>.02;
        actor.group.rotation.z=tilt+(seated ? -.16 : swimming ? -.59 : 0);
        if(seated) {
          actor.legs[0].rotation.z=-1.24;
          actor.legs[1].rotation.z=-.92;
          actor.group.position.y-=.13;
          actor.group.scale.y*=ferry && duck(x) ? .72 : .82;
        }
        if(rowing && i>1) {
          const pull=.48*sin(stroke+(i-2)*.125);
          actor.group.rotation.z+=.14*pull;
          actor.arms[0].rotation.z=1.48-pull;
          actor.arms[1].rotation.z=.74-pull;
        } else if(ferry && i===1 && time>0 && time<ferryScene.laugh){
          actor.arms[1].rotation.z=2.45+.36*sin(time*16);
        } else if(hanging || swimming || seated && i>1) {
          actor.arms[0].rotation.z=1.65+.42*sin(phase*12);
          actor.arms[1].rotation.z=1.55-.42*sin(phase*12);
        } else if(motion==='jump') {
          actor.legs[0].rotation.z=.76;
          actor.legs[1].rotation.z=-.97;
        } else if(i===1 && (trail.kind==='boat' || trail.kind==='sneeze')) {
          actor.arms[1].rotation.z=1.42+.4*sin(phase*12);
        }
        if(trail.kind==='pipes' && time<2){
          const tap=beat(time,i===0?1.66:.91);
          actor.arms[0].rotation.z+=tap*1.65;
        }
      });
    }};
  }
  return (trail:FamilyTrail|undefined,p:Point)=>{
    if(current)current.visible=false;
    if(currentProp)currentProp.visible=false;
    const kind=trail?.kind;
    if(!kind || !trail)return;
    if(kind==='sled'||kind==='puppet'||kind==='pipes'){
      let prop=props.get(kind);
      if(!prop){prop=sceneProp(kind);props.set(kind,prop);}
      currentProp=prop.root;currentProp.visible=true;
      prop.update(trail,p);
    }
    if(kind==='puppet')return;
    if(isEscapeKind(kind)){
      if(!trail.escapeActors.length)return;
      const cast=escape??=escapeCast();
      current=cast.root;current.visible=true;
      cast.update(trail);
      return;
    }
    if(trail.elapsed<0)return;
    const t=trail.elapsed;
    if(t>=4 && kind!=='jar' && kind!=='chart')return;
    let shot=cache.get(kind);
    if(!shot){
      const root=group(parent,0,0,-1.6);
      if(kind==='home'||kind==='morning')root.position.set(0,.15,1.06);
      const animate=build(kind,root);
      shot={root,frame:animate};
      cache.set(kind,shot);
    }
    current=shot.root;current.visible=true;
    shot.frame(t,p);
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
  root.position.set(81.4,27.26,-.3);
  const {rect:r}=tile(root,0,0,0,66,55);
  r(0,0,66,55,c.k);r(2,2,62,51,c.m);r(4,4,58,47,c.v);r(7,7,52,41,c.k);
  const pipes=[0,1,2].map(i=>{
    const {mesh,rect:b}=tile(root,-2-i*.94,1.64,.11,22,12);
    b(0,0,22,12,c.k);b(1,2,20,8,c.B);b(2,7,18,2,c.g);
    b(0,1,4,10,c.m);b(1,7,2,3,c.h);
    return mesh;
  });
  const bars=tile(root,0,0,.3,66,55);
  for(let i=8;i<65;i+=10){bars.rect(i,5,4,45,c.m);bars.rect(i,6,1,44,c.M);}
  const flash=star(root);
  return (t,p)=>{
    pipes.forEach((m,i)=>m.position.y=1.87+.18*(call(t-(2-i)*.075)+reply(t-i*.075)));
    flash(p.x-81.4+.55,p.y-27.19,reply(t));
  };
}
