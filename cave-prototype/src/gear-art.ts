import * as T from 'three';
import { glow, HIT_FLASH_COLOR } from './art.ts';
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
  const warmGlow=new T.Color(0xff3616),overheatGlow=new T.Color(0xff100c);
  const halo=glow(texture,0xff3616,1,1,.34,0,0,0);
  halo.visible=false;
  group.add(halo);
  let lastHeat=0,lastOverheat=0;
  return {group,setHeat(heat:number,overheat:number) {
    if(heat===lastHeat && overheat===lastOverheat) return;
    lastHeat=heat;lastOverheat=overheat;
    enamel.color.lerpColors(cold,hotMetal,Math.min(1,heat*2));
    enamel.emissive.lerpColors(cold,hotLight,Math.min(1,heat*2.75));
    enamel.emissiveIntensity=.30+heat*1.45+overheat*2;
    halo.visible=heat>.015;
    halo.material.color.lerpColors(warmGlow,overheatGlow,Math.min(1,overheat*2));
    halo.material.opacity=Math.min(1,heat*.78+overheat*.54);
    const spread=.80+heat*.95+overheat*1.5;
    halo.scale.set(spread,spread*.85,1);
  }};
}

export function grappleModels() {
  const steel=new T.MeshStandardMaterial({color:0xb9c6c5,metalness:.45,roughness:.36});
  const spool=new T.MeshStandardMaterial({color:0xa27b48,roughness:.64});
  const launcher=new T.Group();
  const barrel=new T.Mesh(new T.CylinderGeometry(.09,.13,.43,8),steel);
  barrel.rotation.z=-Math.PI/2;
  barrel.position.x=.17;
  const reel=new T.Mesh(new T.CylinderGeometry(.16,.16,.17,12),spool);
  reel.rotation.x=Math.PI/2;
  launcher.add(barrel,reel);

  return {launcher,hook:grappleHook(steel)};
}

function grappleHook(material:T.Material) {
  const hook=new T.Group();
  const shank=new T.Mesh(new T.CylinderGeometry(.035,.047,.31,6),material);
  shank.rotation.z=-Math.PI/2;
  shank.position.x=-.14;
  const claw=new T.Mesh(new T.TorusGeometry(.117,.032,5,10,Math.PI*1.45),material);
  claw.rotation.z=-Math.PI*.2;
  claw.position.set(-.06,.08,0);
  hook.add(shank,claw);
  return hook;
}

export function shovelModel() {
  const group=new T.Group();
  const shaft=new T.Mesh(new T.BoxGeometry(.61,.052,.061),new T.MeshStandardMaterial({color:0xa9764d,roughness:.79}));
  shaft.position.x=.07;
  const edge=new T.Shape().moveTo(.29,-.13).lineTo(.45,-.13).quadraticCurveTo(.59,-.13,.66,0)
    .quadraticCurveTo(.59,.13,.45,.13).lineTo(.29,.13);
  edge.closePath();
  const blade=new T.Mesh(new T.ExtrudeGeometry(edge,{depth:.038,bevelEnabled:false,curveSegments:5}),
    new T.MeshStandardMaterial({color:0xa9b8b2,metalness:.26,roughness:.48}));
  blade.position.z=-.019;
  group.add(shaft,blade);
  return group;
}

export function rollingMinerModel() {
  const group=gearModel('roll');
  const materials=new Set<T.MeshBasicMaterial|T.MeshStandardMaterial>();
  for(const child of group.children) {
    if(!(child instanceof T.Mesh)) continue;
    const material=child.material;
    if(material instanceof T.MeshBasicMaterial || material instanceof T.MeshStandardMaterial) materials.add(material);
  }
  const finishes=Array.from(materials,material=>({material,color:material.color.clone(),
    emissive:material instanceof T.MeshStandardMaterial ? material.emissive.clone() : null,
    glow:material instanceof T.MeshStandardMaterial ? material.emissiveIntensity : 0}));
  let flash=0;
  return {group,setHitFlash(strength:number) {
    if(strength===flash) return;
    flash=strength;
    for(const {material,color,emissive,glow} of finishes) {
      material.color.lerpColors(color,HIT_FLASH_COLOR,flash);
      if(material instanceof T.MeshStandardMaterial && emissive) {
        material.emissive.lerpColors(emissive,HIT_FLASH_COLOR,flash);
        material.emissiveIntensity=glow*(1-flash)+flash*.85;
      }
    }
  }};
}

// Each collectible has the silhouette of the equipment it unlocks.
export function gearModel(kind: Upgrade) {
  if(kind==='drill') return drillModel().group;
  if(kind==='shovel') {
    const group=shovelModel();
    group.rotation.z=.84;
    group.position.set(-.11,-.14,0);
    return group;
  }
  if(kind==='grapple') {
    const color=upgrades.grapple.color;
    const hook=grappleHook(new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.3,metalness:.3}));
    hook.scale.setScalar(2.0);
    hook.position.set(.1,.04,.05);
    hook.rotation.z=.92;
    return hook;
  }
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
  if(kind==='pickaxe') {
    const handle=new T.MeshStandardMaterial({color:0x9b6950,roughness:.8});
    part(new T.BoxGeometry(.67,.075,.075),handle,-.035);
    part(new T.BoxGeometry(.10,.29,.095),enamel,.25);
    part(new T.BoxGeometry(.084,.17,.08),edge,.21,.19).rotation.z=.45;
    part(new T.BoxGeometry(.07,.17,.075),enamel,.20,-.19).rotation.z=-.49;
    group.rotation.z=.82;
  } else if(kind==='roll') {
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
  } else if(kind==='gravityBoots') {
    for(const [x,z] of [[-.19,-.12],[.19,.12]]) {
      part(new T.BoxGeometry(.22,.37,.22),enamel,x-.04,.04,z);
      part(new T.BoxGeometry(.32,.13,.24),dark,x+.01,-.16,z);
      part(new T.BoxGeometry(.26,.055,.25),edge,x-.04,.1,z);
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
