import * as T from 'three';
import { deathFinish } from './death-art.ts';
import { BOSS_WEB_WINDUP, PATROL_SPIDER_SCALE, SPIDER_BITE_DURATION,
  SPIDER_BITE_WINDUP, SPIDER_BOSS_SCALE, type PatrolMonster } from './patrol-monster.ts';
import { gearModel } from './gear-art.ts';
import type { SpiderWebs } from './spider-web.ts';
import type { Upgrade } from './upgrades.ts';

type SpiderPart = (
  parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry,
)=>T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;

export function spiderModel(part:SpiderPart,sphere:T.BufferGeometry,cone:T.BufferGeometry,poisonous=false,boss=false) {
  const spider=new T.Group();
  const body=new T.Group();spider.add(body);
  if(poisonous) {
    part(body,boss ? 0x261c30 : 0x3c334a,.38,1.08,-.09,.92,.74,.72,sphere);
    part(body,boss ? 0x7d4957 : 0x665473,.42,1.33,.35,.64,.34,.29,sphere).rotation.z=-.16;
    if(boss) {
      for(const [x,y,z] of [[.28,1.55,.23],[.62,1.55,.27],[.84,1.31,.37]]) {
        part(body,0xc1a89e,x,y,z,.16,.27,.15,cone).rotation.z=-.46;
      }
    }
  } else {
    part(body,0x141521,.61,1.08,-.04,1.02,.66,.68,sphere);
    part(body,0x251e30,.62,1.29,.40,.73,.32,.4,sphere);
    for(const [x,y] of [[.28,1.53],[.64,1.64],[1.0,1.51]]) part(body,0x282736,x,y,.20,.16,.29,.18,cone).rotation.z=-.27;
  }
  const spiderHead=new T.Group();spiderHead.position.set(poisonous ? -.45 : -.53,.92,.07);body.add(spiderHead);
  part(spiderHead,poisonous ? 0x393346 : 0x1d1b27,0,0,0,.57,.39,.51,sphere);
  part(spiderHead,poisonous ? 0x52465a : 0x302a36,-.21,.21,.23,.39,.12,.27,sphere).rotation.z=.18;
  const eyes=poisonous
    ? [[-.43,.085,.38,.106],[-.19,.087,.50,.097],[-.5,.20,.29,.052],[-.29,.224,.438,.060],[-.08,.207,.467,.057]]
    : [[-.36,.058,.391,.085],[-.20,.087,.465,.067],[-.45,.14,.29,.040],[-.08,.156,.444,.042]];
  for(const [x,y,z,size] of eyes) {
    const eye=part(spiderHead,poisonous && !boss ? 0xb9ed57 : 0xf14c42,x,y,z,size,size*.71,.05,sphere);
    eye.material.emissive.setHex(poisonous && !boss ? 0x9fe529 : 0xe63226);eye.material.emissiveIntensity=1.25;
  }
  const fangs:T.Group[]=[];
  const tooth=new T.Shape();
  tooth.moveTo(-.12,0);
  tooth.quadraticCurveTo(-.31,-.30,-.045,-.57);
  tooth.quadraticCurveTo(-.095,-.30,.13,-.055);
  tooth.closePath();
  const curvedFang=poisonous ? new T.ExtrudeGeometry(tooth,{depth:.085,bevelEnabled:false}) : null;
  for(const side of [-1,1]) {
    const fang=new T.Group();spiderHead.add(fang);
    if(curvedFang) {
      fang.position.set(side>0 ? -.48 : -.69,side>0 ? -.14 : -.09,side*.27);
      part(fang,0x52404d,-.025,-.03,0,.21,.16,.14,sphere);
      const tip=part(fang,side>0 ? 0xffe6ba : 0xb9a68c,-.075,-.075,.07,1,1,1,curvedFang);
      tip.material.emissive.setHex(0x513a23);
      tip.material.emissiveIntensity=.33;
    } else {
      fang.position.set(-.43,-.14,side*.22);
      part(fang,0x2f2933,-.08,-.06,0,.23,.18,.18,sphere);
      part(fang,0xbfb1a5,-.17,-.18,.015,.086,.30,.10,cone).rotation.z=Math.PI+.34;
    }
    fangs.push(fang);
  }
  const legTaper=new T.CylinderGeometry(poisonous ? .069 : .055,poisonous ? .13 : .105,1,6);
  const legColors=poisonous
    ? [[0x373344,0x2c293a],[0x63536a,0x483d53]]
    : [[0x161821,0x151720],[0x23232d,0x1a1924]];
  const spiderLegs:{upper:T.Mesh;lower:T.Mesh;joint:T.Mesh;side:number;i:number}[]=[];
  for(const side of [-1,1]) for(let i=0;i<4;i++) {
    const [upperColor,lowerColor]=legColors[side>0 ? 1 : 0];
    const upper=part(spider,upperColor,0,0,0,1,1,1,legTaper);
    const lower=part(spider,lowerColor,0,0,0,.76,1,.76,legTaper);
    const joint=part(spider,poisonous ? 0x716075 : 0x39303e,0,0,0,.095,.093,.092,sphere);
    spiderLegs.push({upper,lower,joint,side,i});
  }
  const up=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1),linkDirection=new T.Vector3();
  const hip=new T.Vector3(),elbow=new T.Vector3(),toe=new T.Vector3();
  function placeLeg(mesh:T.Mesh,from:T.Vector3,to:T.Vector3) {
    mesh.position.copy(from).lerp(to,.5);
    linkDirection.subVectors(to,from);
    mesh.scale.y=linkDirection.length();
    mesh.quaternion.setFromUnitVectors(up,linkDirection.normalize());
  }

  function pose(threatTime:number,motion:number,gait=threatTime*18,collapse=0,attackTime:number|null=null,brace=0) {
    const windupEnd=boss ? BOSS_WEB_WINDUP : SPIDER_BITE_WINDUP;
    const snapStart=windupEnd-.065;
    const snap=attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,snapStart,windupEnd);
    const windup=attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,0,snapStart)*(1-snap);
    const lunge=attackTime===null ? 0 : snap*(1-T.MathUtils.smoothstep(attackTime,windupEnd+.035,
      boss ? windupEnd+.32 : SPIDER_BITE_DURATION));
    body.position.set(.13*windup-.30*lunge+.16*brace,.15*windup+.08*lunge-.17*brace,0);
    body.rotation.z=-.23*windup+.22*lunge+.12*brace;
    spiderHead.rotation.z=Math.sin(threatTime*13)*.10*motion-.12*windup+.11*lunge;
    fangs.forEach((fang,i)=>{
      if(poisonous) {
        fang.rotation.z=((i ? .045 : -.11)-windup*(i ? .73 : 1.02)+.30*lunge)*(1-collapse);
      } else {
        fang.rotation.z=(i ? -1 : 1)*(.24+.27*Math.sin(threatTime*18))*(1-collapse);
      }
    });
    for(const {upper,lower,joint,side,i} of spiderLegs) {
      const phase=gait+i*Math.PI+(side===1 ? 0 : Math.PI*.75);
      const stride=Math.cos(phase)*.36*motion,raise=Math.max(0,Math.sin(phase))*.32*motion;
      const spread=i-1.5;
      if(poisonous) {
        const fanOffset=side*.16;
        const kneeHeight=1.48+(i%3===0 ? 0 : .19);
        hip.set(-.24+spread*.18,.91,side*.37);
        elbow.set(spread*(.89-.24*collapse)+fanOffset+stride*.40,kneeHeight+.42*raise-.30*collapse,side*(.70+i%2*.16-.18*collapse));
        toe.set(spread*(1.30-.56*collapse)+fanOffset+stride,.067+raise+.58*collapse,side*(.95+i%2*.18-.35*collapse));
        hip.applyAxisAngle(zAxis,body.rotation.z).add(body.position);
        const front=Math.max(0,1-i*.62);
        elbow.x-=front*.38*lunge;
        elbow.y+=front*(.36*windup-.21*lunge);
        toe.x-=front*(.16*windup+.46*lunge);
        toe.y+=front*.64*windup;
        if(i<2) {
          // Fold the leading legs across the fangs, then open into the bite.
          elbow.x=T.MathUtils.lerp(elbow.x,-1.18-i*.16,brace);
          elbow.y+=brace*(i===0 ? .40 : -.59);
          toe.x=T.MathUtils.lerp(toe.x,-1.66,brace);
          toe.y+=brace*(i===0 ? .36 : 1.74);
        }
      } else {
        hip.set(spread*.29,.94,side*.38);
        elbow.set(spread*(.76-.24*collapse)+.15+stride*.40,1.34+.42*raise-.26*collapse,side*(.66+i%2*.15-.18*collapse));
        toe.set(spread*(1.21-.56*collapse)+.34+stride,.067+raise+.58*collapse,side*(.92+i%2*.16-.35*collapse));
      }
      joint.position.copy(elbow);
      placeLeg(upper,hip,elbow);placeLeg(lower,elbow,toe);
    }
  }
  return {group:spider,body,pose};
}

export function patrolSpiderModel(boss=false,icy=false,emberdeep=false) {
  const materials=new Map<number,T.MeshStandardMaterial>();
  const model=spiderModel((parent,color,x,y,z,w,h,d,geometry)=>{
    let material=materials.get(color);
    if(!material) {
      material=new T.MeshStandardMaterial({color,roughness:.88});
      materials.set(color,material);
    }
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  },new T.IcosahedronGeometry(1,emberdeep ? 3 : 1),new T.ConeGeometry(1,1,5),true,boss);
  if(emberdeep) {
    model.group.traverse(node=>{
      if(node instanceof T.Mesh && node.material.emissiveIntensity>1) {
        node.material.color.setHex(0xff3522);
        node.material.emissive.setHex(0xff1a09);
        node.scale.multiplyScalar(1.45);
      }
    });
  }
  const pivotHeight=.87;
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

  const grey=new T.Color(0x55595d);
  const white=new T.Color(0xfff8ec);
  if(icy) {
    const shadow=new T.Color(0x6991ad),snow=new T.Color(0xe4f6ff),hsl={h:0,s:0,l:0};
    for(const material of materials.values()) {
      const litEyes=material.emissiveIntensity>1;
      material.color.getHSL(hsl,T.SRGBColorSpace);
      material.color.lerpColors(shadow,snow,litEyes ? 1 : T.MathUtils.smoothstep(hsl.l,.05,.80));
      if(litEyes) material.emissive.setHex(0x52c9ff);
      else if(material.emissive.getHex()>0) material.emissive.setHex(0x305b83);
    }
  }
  const finishes=Array.from(materials.values(),material=>({
    material,color:material.color.clone(),emissive:material.emissive.clone(),glow:material.emissiveIntensity
  }));
  let ash=0,flash=0;
  function setDamageFinish(amount:number,hitFlash:number) {
    if(amount===ash && hitFlash===flash) return;
    ash=amount;
    flash=hitFlash;
    for(const {material,color,emissive,glow} of finishes) {
      material.color.lerpColors(color,grey,ash*.86).lerp(white,flash*.9);
      material.emissive.lerpColors(emissive,white,flash);
      material.emissiveIntensity=glow*(1-ash)*(1-flash)+flash*.85;
    }
  }
  return {group,update(spider:PatrolMonster|null,time:number,acc:number) {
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
    group.rotation.set(Math.PI*collapse,0,spider.facing*(spider.stagger*.65*(1-collapse)+.12*collapse));
    const ceiling=spider.ceiling;
    silk.visible=!!ceiling && ceiling.phase!=='fall';
    if(ceiling && silk.visible) silk.scale.y=(ceiling.home.roof-group.position.y)/size;
    pivot.rotation.z=Math.PI*(ceiling?.folded ?? 0);
    setDamageFinish(T.MathUtils.smoothstep(spider.collapse,.13,.90),spider.hitFlash);
    const attack=spider.attackTime;
    const motion=ceiling ? (ceiling.phase==='rest' ? 0 : .54) : spider.canAttack ? 1 : spider.stagger ? .15*(1-collapse) : 0;
    model.pose(time,motion,spider.stride,collapse,attack===null ? null : attack+acc*spider.attackRate,spider.guardPose);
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
  const shot=new T.Mesh(new T.IcosahedronGeometry(.15,1),new T.MeshBasicMaterial({color:white,wireframe:true}));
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
      shot.rotation.set(time*18,time*15,time*26);
      shot.scale.setScalar(active.snare ? 1.45 : 1);
      shot.material.color.setHex(active.snare ? tinted : white);
      const pos=tail.geometry.getAttribute('position');
      const length=Math.min(active.snare ? 4.2 : .8,Math.hypot(x-active.origin.x,y-active.origin.y));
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
