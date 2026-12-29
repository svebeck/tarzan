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
import type { SpiderWebs,WebImpact } from './spider-web.ts';
import { glow } from './art.ts';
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
  const web=boss ? piece([
    '....h..h...',
    '.h..whhw.h.',
    '..whwwwwh..',
    '..hwwhhwwh.',
    '.hwwhwwhwwh',
    'hwwhwwwwwh.',
    '.hwwwwhwh..',
    '..hhwwwh.h.',
    '.h..whh....',
    '....h......'
  ],0,0,.03,5,5) : null;
  if(web){
    web.name='winding-silk';
    spiderHead.add(web);
    web.position.z=.06;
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
      // Keep the gathered silk between the fangs through the forward snap.
      web.visible=attackTime!==null && attackTime>0 && attackTime<windupEnd;
      const charge=T.MathUtils.smoothstep(attackTime ?? 0,0,snapStart);
      web.position.x=(9+2*lunge)/22;
      web.position.y=(-8+8*lunge)/22;
      web.scale.setScalar(.28+(paired ? 1.07 : .84)*charge);
      web.rotation.z=body.rotation.z+spiderHead.rotation.z;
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

// Three loose filaments follow the projectile. Fade their ends independently
// so a travelling web never reads as a taut grapple line.
function silkWake() {
  const count=21;
  const threads=[0,1,-1].map(side=>{
    const geometry=new T.BufferGeometry();
    const points=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
    const colors=new T.BufferAttribute(new Float32Array(count*4),4);
    for(let i=0;i<count;i++) {
      const t=i/(count-1);
      colors.setXYZW(i,1,1,1,(1-t*t)*(side ? .72 : .98));
    }
    geometry.setAttribute('position',points);
    geometry.setAttribute('color',colors);
    const line=new T.Line(geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
    line.frustumCulled=false;
    return {side,line,points};
  });
  const group=new T.Group();
  group.add(...threads.map(t=>t.line));
  return {group,update(dx:number,dy:number,length:number,tint:number,time:number) {
    group.visible=length>.08;
    if(!group.visible)return;
    for(const {side,line,points} of threads) {
      line.material.color.setHex(tint);
      const reach=length*(side===0 ? 1 : side>0 ? .81 : .66);
      for(let i=0;i<count;i++) {
        const d=reach*i/(count-1);
        const wave=Math.sin(d*5.2-time*18+side*2);
        const drift=Math.min(1,d*2)*(.115*wave+side*(.18+.08*Math.sin(d*3-time*11)));
        points.setXYZ(i,-dx*d-dy*drift,-dy*d+dx*drift,0);
      }
      points.needsUpdate=true;
    }
  }};
}

export function spiderWebArt(texture:T.Texture) {
  const root=new T.Group(),white=0xe1f6ff,tinted=0xf5b3ff;
  const silk=new T.LineBasicMaterial({color:white,transparent:true,opacity:.85,depthWrite:false});
  // Uneven anchors and sagging spans give the opened web a torn edge.
  const points:T.Vector3[]=[];
  const anchors:T.Vector3[]=[];
  const lengths=[1.06,.87,1.08,.96,.90,1.12,.84,1.03];
  const point=(i:number,r:number)=>{
    const angle=i*Math.PI/4+.09*Math.sin(i*Math.PI/2);
    return new T.Vector3(r*Math.cos(angle),r*Math.sin(angle),0);
  };
  for(let i=0;i<8;i++) {
    const a=lengths[i],b=lengths[(i+1)%8];
    anchors.push(point(i,a));
    points.push(point(i,0),anchors[i]);
    for(const radius of [.4,.68,.94]) {
      const dip=point(i+.5,radius*.79*(a+b)/2);
      points.push(point(i,radius*a),dip,dip,point(i+1,radius*b));
    }
  }
  const net=new T.BufferGeometry().setFromPoints(points);
  const slow=new T.LineSegments(net,silk);
  const stash=new T.LineSegments(net,new T.LineBasicMaterial({color:tinted,transparent:true,opacity:.76,depthWrite:false}));
  const splat=new T.LineSegments(net,silk.clone());
  splat.name='silk-impact';
  // The anchors break loose as the net catches, then fall away in strands.
  const ends=new T.BufferAttribute(new Float32Array(lengths.length*6),3).setUsage(T.DynamicDrawUsage);
  const scraps=new T.LineSegments(new T.BufferGeometry().setAttribute('position',ends),silk.clone());
  scraps.frustumCulled=false;
  const flash=glow(texture,white,2.7,2.7,0,0,1.65,0);
  const halo=glow(texture,white,1.9,1.9,0,0,1.68,0);
  const shot=spritePart([[
    '.........i.........',
    '..i.....iWi........',
    '..Wh....iWi....hi..',
    '..iWh..hWWWih.hW...',
    '...hWWh..W..hWWh...',
    '...h.Wi.hWh.iW.h...',
    '...M..WWWhWWW..M...',
    '..ih..Wh.W.hW..hi..',
    '.iWWhhW.WWW.WhhWWi.',
    'ihhhWWWWWWWWWWWhhhi',
    '...M..WhWWW.W..M...',
    '...h..WW.h.WW..h...',
    '...M..hWWWWW...M...',
    '..ih.hWi.h.iWh.hi..',
    '...hWWh..W..hWWh...',
    '..iWh.iMhWhMi.hWi..',
    '..hi....iWi....ih..',
    '........ihi........',
    '.........i.........',
  ],19,19,9.5,9.5]);
  shot.name='flying-silk';
  alignActorSprites(shot);
  const tail=silkWake();
  const drag=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3()]),
    new T.LineBasicMaterial({color:tinted,transparent:true,opacity:0,depthWrite:false}));
  drag.frustumCulled=false;
  root.add(shot,halo,tail.group,splat,scraps,flash,slow,stash,drag);
  root.visible=false;
  let draggedAt=-Infinity,burstAt=-Infinity;
  let fangs:T.Object3D|undefined;
  const mouth=new T.Vector3();
  let released:SpiderWebs['shot']=null;
  return {root,
    bind(queen?:T.Group) {
      fangs=queen?.getObjectByName('winding-silk');
      released=null;
      draggedAt=burstAt=-Infinity;
    },
    // Capture at the physics tick, since a hit can be gone by the next render.
    burst(impact:WebImpact,time:number) {
      burstAt=time;
      const {x,y}=impact.position;
      splat.position.set(x,y,1.76);
      flash.position.set(x,y,1.78);
      splat.material.color.setHex(impact.snare ? tinted : white);
      flash.material.color.copy(splat.material.color);
      scraps.position.copy(splat.position);
      scraps.material.color.copy(splat.material.color);
    },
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
      shot.visible=!!active;
      tail.group.visible=false;
      halo.visible=!!active || !!webs.aim && !!fangs?.visible;
      if(active) {
        const {x,y}=active.position;
        const tint=active.snare ? tinted : white;
        const distance=Math.hypot(x-active.origin.x,y-active.origin.y);
        // Physics starts at the body's centre. Let the silk clear the
        // animated jaws before following the ray, also when upside down.
        shot.position.set(x,y,1.79);
        if(fangs && distance<3) {
          // Sample once. The head recoils faster than the shot moves.
          if(released!==active) {
            released=active;
            fangs.getWorldPosition(mouth);
          }
          const blend=1-distance/3;
          shot.position.x+=(mouth.x-active.origin.x)*blend;
          shot.position.y+=(mouth.y-active.origin.y)*blend;
        }
        shot.material.color.setHex(tint);
        halo.position.set(shot.position.x,shot.position.y,1.74);
        halo.material.color.setHex(active.snare ? 0xdf68ff : 0x97beff);
        halo.material.opacity=.54;
        tail.group.position.set(shot.position.x,shot.position.y,1.72);
        tail.update(active.direction.x,active.direction.y,Math.min(active.snare ? 4.2 : 3.1,distance-2.1),tint,time);
      }else if(halo.visible && fangs) {
        fangs.getWorldPosition(halo.position);
        halo.material.color.setHex(0xc59cff);
        halo.material.opacity=.8*fangs.scale.x;
      }
      const age=time-burstAt;
      splat.visible=flash.visible=age<.42;
      if(splat.visible) {
        const spread=.24+.85*(1-(1-Math.min(1,age/.17))**3);
        splat.scale.set(spread,spread*.89,1);
        splat.material.opacity=1-T.MathUtils.smoothstep(age,.08,.42);
        flash.material.opacity=.67*(1-T.MathUtils.smoothstep(age,0,.19));
      }
      const t=(age-.09)/.34;
      scraps.visible=t>=0 && t<1;
      if(scraps.visible) {
        for(let i=0;i<lengths.length;i++) {
          const anchor=anchors[i];
          const distance=1+(1.1+.36*Math.sin(7*i))*t;
          const fall=1.6*t*t;
          const end=distance+.29*(1-t);
          ends.setXYZ(i*2,anchor.x*distance,anchor.y*distance-fall,0);
          ends.setXYZ(i*2+1,anchor.x*end,anchor.y*end-fall-.14*t,0);
        }
        ends.needsUpdate=true;
        scraps.material.opacity=.95*(1-t*t);
      }
      slow.visible=snared;
      if(snared) {
        slow.position.set(player.x,player.y-.29,1.62);
        slow.scale.set(.62,.54,1);
        slow.material.opacity=.77*T.MathUtils.smoothstep(age,0,.23);
      }
      stash.visible=!!stolen;
      drag.visible=!!stolen && time-draggedAt<.33;
      if(drag.visible) drag.material.opacity=.85*(1-(time-draggedAt)/.33);
      if(stolen) {
        stash.position.set(stolen.x,stolen.y,1.46);
        stash.scale.setScalar(.68);
        stash.rotation.z=.12*Math.sin(time*2.7);
      }
    }
  };
}
