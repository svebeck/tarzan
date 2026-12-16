import * as T from 'three';

type SpiderPart = (
  parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry,
)=>T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;

export function spiderModel(part:SpiderPart,sphere:T.BufferGeometry,cone:T.BufferGeometry,poisonous=false) {
  const spider=new T.Group();
  part(spider,0x141521,.61,1.08,-.04,1.02,.66,.68,sphere);
  part(spider,0x251e30,.62,1.29,.40,.73,.32,.4,sphere);
  for(const [x,y] of [[.28,1.53],[.64,1.64],[1.0,1.51]]) part(spider,0x282736,x,y,.20,.16,.29,.18,cone).rotation.z=-.27;
  const spiderHead=new T.Group();spiderHead.position.set(-.53,.92,.07);spider.add(spiderHead);
  part(spiderHead,0x1d1b27,0,0,0,.57,.39,.51,sphere);
  part(spiderHead,0x302a36,-.21,.21,.23,.39,.12,.27,sphere).rotation.z=.18;
  for(const [x,y,z,size] of [[-.36,.058,.391,.085],[-.20,.087,.465,.067],[-.45,.14,.29,.040],[-.08,.156,.444,.042]]) {
    const eye=part(spiderHead,poisonous ? 0xb9ed57 : 0xf14c42,x,y,z,size,size*.71,.05,sphere);
    eye.material.emissive.setHex(poisonous ? 0x9fe529 : 0xe63226);eye.material.emissiveIntensity=1.25;
  }
  const fangs:T.Group[]=[];
  for(const side of [-1,1]) {
    const fang=new T.Group();fang.position.set(-.43,-.14,side*.22);spiderHead.add(fang);
    part(fang,0x2f2933,-.08,-.06,0,.23,.18,.18,sphere);
    part(fang,0xbfb1a5,-.17,-.18,.015,.086,.30,.10,cone).rotation.z=Math.PI+.34;
    fangs.push(fang);
  }
  const legTaper=new T.CylinderGeometry(.055,.105,1,6);
  const spiderLegs:{upper:T.Mesh;lower:T.Mesh;joint:T.Mesh;side:number;i:number}[]=[];
  for(const side of [-1,1]) for(let i=0;i<4;i++) {
    const upper=part(spider,side>0 ? 0x23232d : 0x161821,0,0,0,1,1,1,legTaper);
    const lower=part(spider,side>0 ? 0x1a1924 : 0x151720,0,0,0,.76,1,.76,legTaper);
    const joint=part(spider,0x39303e,0,0,0,.095,.093,.092,sphere);
    spiderLegs.push({upper,lower,joint,side,i});
  }
  const up=new T.Vector3(0,1,0),linkDirection=new T.Vector3();
  const hip=new T.Vector3(),elbow=new T.Vector3(),toe=new T.Vector3();
  function placeLeg(mesh:T.Mesh,from:T.Vector3,to:T.Vector3) {
    mesh.position.copy(from).lerp(to,.5);
    linkDirection.subVectors(to,from);
    mesh.scale.y=linkDirection.length();
    mesh.quaternion.setFromUnitVectors(up,linkDirection.normalize());
  }

  function pose(threatTime:number,motion:number,gait=threatTime*18,collapse=0) {
    spiderHead.rotation.z=Math.sin(threatTime*13)*.10*motion;
    fangs.forEach((fang,i)=>fang.rotation.z=(i ? -1 : 1)*(.24+.27*Math.sin(threatTime*18))*(1-collapse));
    for(const {upper,lower,joint,side,i} of spiderLegs) {
      const phase=gait+i*Math.PI+(side===1 ? 0 : Math.PI*.75);
      const stride=Math.cos(phase)*.36*motion,raise=Math.max(0,Math.sin(phase))*.32*motion;
      const spread=i-1.5;
      hip.set(spread*.29,.94,side*.38);
      elbow.set(spread*(.76-.24*collapse)+.15+stride*.40,1.34+.42*raise-.26*collapse,side*(.66+i%2*.15-.18*collapse));
      toe.set(spread*(1.21-.56*collapse)+.34+stride,.067+raise+.58*collapse,side*(.92+i%2*.16-.35*collapse));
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

  const grey=new T.Color(0x90979b);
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
