import type {BossIntro} from './boss-intro.ts';
import {SPIDER_PIVOT} from './enemy-catalog.ts';
import {beastPart} from './beast-sprites.ts';
import {alignActorSprites,spritePart} from './pixel-sheet.ts';
import {pixelRig} from './forest-enemies.ts';
import * as T from 'three';
import { deathFinish } from './death-art.ts';
import { BOSS_WEB_WINDUP, PATROL_SPIDER_SCALE, SPIDER_BITE_DURATION,
  SPIDER_BITE_WINDUP, SPIDER_BOSS_SCALE, type PatrolMonster } from './patrol-monster.ts';
import { gearModel } from './gear-art.ts';
import type { SpiderWebs } from './spider-web.ts';
import type { Upgrade } from './upgrades.ts';

// The same joint layout drives the ambush, small spiders and web boss.
// Keep sprite resolution tied to their size in the final game camera.
export function spiderModel(size:'intro'|'small'|'ice'|'queen'='intro') {
  const boss=size==='queen',icy=size==='ice';
  const {group:spider,body,piece,materials}=pixelRig(icy ?
    {k:'#131c3b',d:'#365694',m:'#74bef3',h:'#e8ffff',w:'#ffffff'} :
    {k:'#100b1b',d:'#32183a',m:'#68367b',h:'#ba7bc6',w:'#fcdffc'});
  const [shell,mask]=({
    queen:['queenShell','queenMask'],ice:['iceShell','iceMask'],
    small:['smallShell','smallMask'],intro:['shell','mask']
  } as const)[size];
  const abdomen=beastPart(shell,11,24,-.07);
  const spiderHead=beastPart(mask,-12,21,.42);
  // The face sits in front of the walking legs. Only the raised guard
  // passes across it. Keep the eye cluster legible at half size.
  abdomen.scale.x=spiderHead.scale.x=-1;
  body.add(abdomen,spiderHead);
  materials.push(abdomen.material,spiderHead.material);
  const web=boss ? piece(['...hhh..','..hhwwh.','.hwwhhwh','hwhwwwhh','hwwhhwhh','.hhwwhh.','..hhh...'],0,0,.03,4,3) : null;
  if(web){
    web.name='winding-silk';
    spiderHead.add(web);
    web.position.set(6/22,-7/22,.03);
  }
  const legs:{upper:T.Mesh;lower:T.Mesh;side:number;i:number}[]=[];
  // Clone the two textured segments. Each leg retains its own animated
  // endpoints while sharing the same pair of materials and geometries.
  const thigh=piece(['.kkk.','kmhhk','kmmmk',...Array(9).fill('kdmmk'),'kddmk','.kkk.'],0,0,0,2.5,0);
  const shin=piece(['.kkk.','kmhhk','kmmmk',...Array(5).fill('kdmmk'),...Array(6).fill('kdmk.'),...Array(6).fill('.kmk.'),'.kkk.','.kk..'],0,0,0,2.5,0);
  body.remove(thigh,shin);
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const upper=thigh.clone(),lower=shin.clone();
    if(size==='small'||icy){
      upper.scale.x=1.13;
      lower.scale.x=1.58;
    }
    spider.add(upper,lower);
    legs.push({upper,lower,side,i});
  }
  const hip=new T.Vector2(),elbow=new T.Vector2(),toe=new T.Vector2(),origin=new T.Vector2();
  function placeLeg(mesh:T.Mesh,from:T.Vector2,to:T.Vector2,length:number,z:number){
    const dx=to.x-from.x,dy=to.y-from.y;
    mesh.position.set(from.x,from.y,z);
    mesh.scale.y=(Math.hypot(dx,dy)+.05)*22/length;
    mesh.rotation.z=Math.atan2(dx,-dy);
  }

  function pose(threatTime:number,motion:number,gait=threatTime*18,collapse=0,attackTime:number|null=null,brace=0,paired=false) {
    const windupEnd=boss ? BOSS_WEB_WINDUP : SPIDER_BITE_WINDUP;
    const snapStart=windupEnd-.065;
    const snap=attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,snapStart,windupEnd);
    const windup=attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,0,snapStart)*(1-snap);
    const lunge=attackTime===null ? 0 : snap*(1-T.MathUtils.smoothstep(attackTime,windupEnd+.035,
      boss ? windupEnd+.32 : SPIDER_BITE_DURATION));
    body.position.set(.13*windup-.30*lunge+.16*brace,.15*windup+.08*lunge-.17*brace,0);
    body.rotation.z=-.23*windup+.22*lunge+.12*brace;
    spiderHead.rotation.z=Math.sin(threatTime*13)*.10*motion-.12*windup+.11*lunge;
    if(web){
      web.visible=windup>.04;
      web.scale.setScalar(.3+(paired ? 1.35 : .94)*windup);
      web.rotation.z=threatTime*7;
    }
    const breathing=Math.sin(threatTime*4.3)*(1-collapse);
    abdomen.rotation.z=.06*breathing+.22*windup-.09*lunge;
    abdomen.position.y=(24+.6*breathing+2.7*windup)/22;
    spiderHead.position.x=(-12-2*windup-2.6*lunge)/22;
    spiderHead.position.y=(21+.44*breathing+2*windup-2*lunge)/22;
    for(const {upper,lower,side,i} of legs) {
      const phase=gait*.66+i*Math.PI+(side===1 ? 0 : Math.PI*.75);
      const stride=Math.cos(phase)*.36*motion,raise=Math.max(0,Math.sin(phase))*.32*motion;
      const spread=i-1.5;
      const fanOffset=side*.16;
      const kneeHeight=1.48+(i%3===0 ? 0 : .19);
      hip.set(-.24+spread*.18,.91).rotateAround(origin,body.rotation.z);
      hip.x+=body.position.x;hip.y+=body.position.y;
      elbow.set(spread*(.89-.24*collapse)+fanOffset+stride*.40,kneeHeight+.42*raise-.30*collapse);
      toe.set(spread*(1.30-.56*collapse)+fanOffset+stride,.067+raise+.58*collapse);
      const front=Math.max(0,1-i*.62);
      elbow.x-=front*.38*lunge;
      elbow.y+=front*(.36*windup-.21*lunge);
      toe.x-=front*(.16*windup+.46*lunge);
      toe.y+=front*(paired ? 1.16 : .64)*windup;
      if(i<2) {
        elbow.x=T.MathUtils.lerp(elbow.x,-1.18-i*.16,brace);
        elbow.y+=brace*(i===0 ? .40 : -.59);
        toe.x=T.MathUtils.lerp(toe.x,-1.66,brace);
        toe.y+=brace*(i===0 ? .36 : 1.74);
      }
      const z=side*.29+i*.01+(i<2&&side>0 ? brace*.25 : 0);
      // Keep the carapace marking visible between the two rear legs.
      placeLeg(upper,hip,elbow,14,i>=2 ? -.16+i*.01 : z);
      placeLeg(lower,elbow,toe,22,z+.004);
    }
  }
  return {group:spider,body,pose,materials};
}

export function patrolSpiderModel(boss=false,icy=false) {
  const model=spiderModel(boss?'queen':icy?'ice':'small');
  const pivotHeight=SPIDER_PIVOT;
  const group=new T.Group();
  const cargo=new Map<Upgrade,T.Group>();
  const pivot=new T.Group();
  // Keep the silk one rendered pixel wide even as the camera moves.
  const silk=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,1,0)]),
    new T.LineBasicMaterial({color:0xd9e6fb,transparent:true,opacity:.84,depthWrite:false}));
  silk.position.z=-.35;
  model.group.position.y=-pivotHeight;
  pivot.add(model.group);
  group.add(pivot,silk);
  const finish=deathFinish(group);

  const white=new T.Color(0xffffff),hit=new T.Color(0xffddb5);
  return {group,update(spider:PatrolMonster|null,time:number,acc:number,intro?:BossIntro) {
    group.visible=!!spider?.visible;
    if(!spider?.visible) return;
    const carried=spider.carriedPickup?.kind;
    if(carried && !cargo.has(carried)) {
      const item=gearModel(carried);
      item.position.set(.56,1.66,.35);
      item.rotation.z=.24;
      item.scale.setScalar(1.7);
      model.body.add(item);
      cargo.set(carried,item);
    }
    for(const [kind,item] of cargo) item.visible=kind===carried;
    const collapse=T.MathUtils.smoothstep(spider.collapse,.04,1);
    const size=boss ? SPIDER_BOSS_SCALE : PATROL_SPIDER_SCALE;
    const lift=.12*Math.sin(collapse*Math.PI);
    group.position.set(spider.x,spider.y+size*(pivotHeight+lift-.08*collapse),1.05);
    group.scale.set(-spider.facing*size,size,size);
    // A hit on a hanging Queen shouldn't swing the silk off its anchor.
    const recoil=boss ? 0 : spider.stagger*.65*(1-collapse);
    group.rotation.set(Math.PI*collapse,0,spider.facing*(recoil+.12*collapse));
    const ceiling=spider.ceiling;
    silk.visible=!!spider.silkTip && !!spider.hearts || !!ceiling && ceiling.phase!=='fall';
    if(ceiling && silk.visible) silk.scale.y=(ceiling.home.roof-group.position.y)/size;
    if(spider.silkTip)silk.scale.y=Math.max(0,(spider.silkTip-group.position.y)/size);
    if(intro){
      const high=Math.max(0,intro.roof-spider.y-2.2);
      group.position.y+=high*(1-intro.landing);
      silk.visible=intro.progress<.57;
      silk.scale.y=Math.max(0,intro.roof-group.position.y)/size;
      silk.material.opacity=.91*(1-T.MathUtils.smoothstep(intro.progress,.46,.57));
    }else silk.material.opacity=.84;
    pivot.rotation.z=Math.PI*(ceiling?.folded ?? 0);
    // Flip vertically so the eyes continue facing the locked target.
    pivot.scale.y=spider.inverted && spider.hearts ? -1 : 1;
    const tired=spider.restingSpider && spider.hearts>0;
    const light=boss ? (spider.inverted ? 2.45 : 1.48) : icy ? 1.24 : 1.14;
    const flash=spider.hitFlash;
    for(const material of model.materials)
      material.color.lerpColors(white,hit,flash).multiplyScalar(light+flash*6);
    const attack=spider.attackTime;
    const motion=spider.nest ? (spider.nest==='climb' ? .92 : 0) : ceiling ? (ceiling.phase==='rest' ? 0 : .54) : spider.canAttack || spider.retreating ? 1 : spider.stagger ? .15*(1-collapse) : 0;
    model.pose(time,intro ? .7 : motion,intro ? intro.progress*26 : spider.stride,collapse,attack===null ? null : attack+acc*spider.attackRate,
      spider.guardPose,spider.attackDuration<spider.rules.duration);
    if(tired)model.body.position.y-=.24;
    finish.enemy(spider);
  }};
}

export function spiderWebArt() {
  const root=new T.Group(),white=0xf0f0ee,tinted=0xe6b8ff;
  const silk=new T.LineBasicMaterial({color:white,transparent:true,opacity:.85,depthWrite:false});
  const points:T.Vector3[]=[];
  const point=(i:number,r:number)=>new T.Vector3(r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),0);
  for(let i=0;i<8;i++) {
    points.push(point(i,0),point(i,1));
    for(const radius of [.37,.66,.92]) {
      const dip=point(i+.5,radius*.92);
      points.push(point(i,radius),dip,dip,point(i+1,radius));
    }
  }
  const net=new T.BufferGeometry().setFromPoints(points);
  const slow=new T.LineSegments(net,silk);
  const stash=new T.LineSegments(net,new T.LineBasicMaterial({color:tinted,transparent:true,opacity:.76,depthWrite:false}));
  const shot=spritePart([[
    '.....kkk.....',
    '.kk.khWhk.kk.',
    '.kWWWhWhWWMk.',
    '..Wk.WWW.kW..',
    '.kW.WiWih.Wk.',
    'khhWiWWWihhMk',
    'kWWWWWWWWWhhk',
    'khhWiWWWihhMk',
    '.kW.hiWih.hk.',
    '..hk.hhh.kh..',
    '.kMhhhWhhhMk.',
    '.kk.kMhMk.kk.',
    '.....kkk.....',
  ],13,13,6.5,6.5]);
  alignActorSprites(shot);
  const tail=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),silk.clone());
  const drag=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3()]),
    new T.LineBasicMaterial({color:tinted,transparent:true,opacity:0,depthWrite:false}));
  tail.frustumCulled=false;
  drag.frustumCulled=false;
  root.add(shot,tail,slow,stash,drag);
  root.visible=false;
  let draggedAt=-Infinity;
  return {root,
    steal(from:{x:number;y:number},to:{x:number;y:number},time:number) {
      draggedAt=time;
      const positions=drag.geometry.getAttribute('position');
      positions.setXYZ(0,from.x,from.y,1.44);
      positions.setXYZ(1,(from.x+to.x)/2,(from.y+to.y)/2+.44,1.44);
      positions.setXYZ(2,to.x,to.y,1.44);
      positions.needsUpdate=true;
    },
    update(webs:SpiderWebs|null,player:{x:number;y:number},snared:boolean,stolen:{x:number;y:number}|null,time:number) {
    root.visible=!!webs;
    if(!webs) return;
    const active=webs.shot;
    shot.visible=tail.visible=!!active;
    if(active) {
      const {x,y}=active.position;
      shot.position.set(x,y,1.36);
      shot.material.color.setHex(active.snare ? tinted : white);
      const pos=tail.geometry.getAttribute('position');
      const length=Math.min(active.snare ? 4.2 : 2,Math.hypot(x-active.origin.x,y-active.origin.y));
      pos.setXYZ(0,x,y,1.36);
      pos.setXYZ(1,x-active.direction.x*length,y-active.direction.y*length,1.36);
      pos.needsUpdate=true;
    }
    slow.visible=snared;
    if(snared) {
      slow.position.set(player.x,player.y-.12,1.42);
      slow.rotation.z=-.22;
      slow.scale.set(.55,.65,1);
    }
    stash.visible=!!stolen;
    drag.visible=!!stolen && time-draggedAt<.33;
    if(drag.visible) drag.material.opacity=.85*(1-(time-draggedAt)/.33);
    if(stolen) {
      stash.position.set(stolen.x,stolen.y,1.46);
      stash.scale.setScalar(.68);
      stash.rotation.z=.12*Math.sin(time*2.7);
    }
  }};
}
