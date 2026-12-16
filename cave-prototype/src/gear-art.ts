import * as T from 'three';
import { glow } from './art.ts';
import { upgrades, type Upgrade } from './upgrades.ts';

function drillModel() {
  const group=new T.Group();
  const color=upgrades.drill.color;
  const enamel=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.3,metalness:.3});
  const dark=new T.MeshStandardMaterial({color:0x293d43,roughness:.5});
  function part(geometry:T.BufferGeometry,material:T.Material,x:number) {
    const mesh=new T.Mesh(geometry,material);
    mesh.position.x=x;
    mesh.rotation.z=-Math.PI/2;
    group.add(mesh);
  }
  part(new T.CylinderGeometry(.19,.21,.23,8),dark,-.31);
  const base=-.22,length=.86,radius=.32;
  part(new T.ConeGeometry(radius,length,3),enamel,base+length/2);
  for(const offset of [.15,.34,.52]) {
    const width=.042;
    const heel=radius*(1-offset/length)+.008;
    const tip=heel-radius*width/length;
    part(new T.CylinderGeometry(tip,heel,width,3,1,true),dark,base+offset+width/2);
  }
  return {group,enamel};
}

export function heatedDrillModel(texture:T.Texture) {
  const {group,enamel}=drillModel();
  const cold=new T.Color(upgrades.drill.color),hotMetal=new T.Color(0xc92d17),hotLight=new T.Color(0xff2409);
  const halo=glow(texture,0xff3616,1,1,.34,0,0,0);
  halo.visible=false;
  group.add(halo);
  let lastHeat=0;
  return {group,setHeat(heat:number) {
    if(heat===lastHeat) return;
    lastHeat=heat;
    enamel.color.lerpColors(cold,hotMetal,Math.min(1,heat*2));
    enamel.emissive.lerpColors(cold,hotLight,Math.min(1,heat*2.75));
    enamel.emissiveIntensity=.30+heat*1.45;
    halo.visible=heat>.015;
    halo.material.opacity=heat*.78;
    const spread=.80+heat*.95;
    halo.scale.set(spread,spread*.85,1);
  }};
}

// Each collectible has the silhouette of the equipment it unlocks.
export function gearModel(kind: Upgrade) {
  if(kind==='drill') return drillModel().group;
  const group = new T.Group();
  const color = upgrades[kind].color;
  const enamel = new T.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:.3, metalness:.3 });
  const dark = new T.MeshStandardMaterial({ color:0x293d43, roughness:.5 });
  const edge = new T.MeshBasicMaterial({ color });
  function part(geometry:T.BufferGeometry, material:T.Material, x=0, y=0, z=0) {
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  if(kind==='roll') {
    part(new T.IcosahedronGeometry(.42,1),dark);
    part(new T.TorusGeometry(.36,.065,6,24),enamel,0,0,.2);
    part(new T.BoxGeometry(.53,.095,.075),edge,0,0,.39).rotation.z=.62;
  } else if(kind==='spin') {
    for(let i=0;i<3;i++) {
      const a=i*Math.PI*2/3;
      part(new T.TorusGeometry(.31,.065,5,14,1.52),enamel).rotation.z=a;
      part(new T.ConeGeometry(.15,.26,4),edge,.31*Math.cos(a+1.52),.31*Math.sin(a+1.52),.02).rotation.z=a+1.52;
    }
    part(new T.OctahedronGeometry(.13),edge);
  } else if(kind==='jet') {
    part(new T.BoxGeometry(.38,.4,.19),dark);
    for(const x of [-.21,.21]) {
      part(new T.CapsuleGeometry(.145,.36,3,8),enamel,x,.02);
      part(new T.CylinderGeometry(.11,.16,.14,8),dark,x,-.32);
    }
  }
  return group;
}

export function pickupMarker(kind:Upgrade, texture:T.Texture) {
  const group=new T.Group();
  const ring=new T.Mesh(new T.TorusGeometry(.62,.022,6,36),
    new T.MeshBasicMaterial({color:upgrades[kind].color}));
  group.add(ring,gearModel(kind),glow(texture,new T.Color(upgrades[kind].color).getHex(),
    2.4,2.4,0,0,-.12,.46));
  return group;
}
