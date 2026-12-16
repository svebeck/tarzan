import * as T from 'three';
import { SPIDER_BITE_DURATION, SPIDER_BITE_WINDUP } from './spider.ts';

type SpiderPart = (
  parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry,
)=>T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;

export function spiderModel(part:SpiderPart,sphere:T.BufferGeometry,cone:T.BufferGeometry,poisonous=false) {
  const spider=new T.Group();
  const body=new T.Group();spider.add(body);
  if(poisonous) {
    part(body,0x3c334a,.38,1.08,-.09,.92,.74,.72,sphere);
    part(body,0x665473,.42,1.33,.35,.64,.34,.29,sphere).rotation.z=-.16;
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
    const eye=part(spiderHead,poisonous ? 0xb9ed57 : 0xf14c42,x,y,z,size,size*.71,.05,sphere);
    eye.material.emissive.setHex(poisonous ? 0x9fe529 : 0xe63226);eye.material.emissiveIntensity=1.25;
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

  function pose(threatTime:number,motion:number,gait=threatTime*18,collapse=0,attackTime:number|null=null) {
    const snapStart=SPIDER_BITE_WINDUP-.065;
    const snap=attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,snapStart,SPIDER_BITE_WINDUP);
    const windup=attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,0,snapStart)*(1-snap);
    const lunge=attackTime===null ? 0 : snap*(1-T.MathUtils.smoothstep(attackTime,SPIDER_BITE_WINDUP+.035,SPIDER_BITE_DURATION));
    body.position.set(.13*windup-.30*lunge,.15*windup+.08*lunge,0);
    body.rotation.z=-.23*windup+.22*lunge;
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
      } else {
        hip.set(spread*.29,.94,side*.38);
        elbow.set(spread*(.76-.24*collapse)+.15+stride*.40,1.34+.42*raise-.26*collapse,side*(.66+i%2*.15-.18*collapse));
        toe.set(spread*(1.21-.56*collapse)+.34+stride,.067+raise+.58*collapse,side*(.92+i%2*.16-.35*collapse));
      }
      joint.position.copy(elbow);
      placeLeg(upper,hip,elbow);placeLeg(lower,elbow,toe);
    }
  }
  return {group:spider,pose};
}

export function patrolSpiderModel() {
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
  },new T.IcosahedronGeometry(1,1),new T.ConeGeometry(1,1,5),true);
  const pivotHeight=.87;
  const group=new T.Group();
  model.group.position.y=-pivotHeight;
  group.add(model.group);

  const grey=new T.Color(0x55595d);
  const white=new T.Color(0xfff8ec);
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
  return {group,pose:model.pose,pivotHeight,setDamageFinish};
}
