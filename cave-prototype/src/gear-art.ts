import * as T from 'three';
import {spritePart} from './pixel-sheet.ts';
import {ART_PIXELS,snapActor} from './render-scale.ts';
import { CHILLED_COLOR, glow, HIT_FLASH_COLOR, MUD_STAIN_COLOR } from './art.ts';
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

// Rotate the brass plates under a fixed light. Baking the poses on the same
// pixel grid keeps the outline perfectly still even at low rolling speeds.
const BALL_SIZE=21, BALL_FRAMES=48;
let ballAtlas:T.DataTexture|undefined;

function ballTexture() {
  const brass=[0x46152a,0x842e1a,0xc35719,0xf58d16,0xffcb37,0xffef91,0xfffce0];
  const steel=[0x100b1b,0x241733,0x413150,0x796079,0xcfada5];
  const width=BALL_SIZE*(BALL_FRAMES+1),data=new Uint8Array(width*BALL_SIZE*4);
  const mid=(BALL_SIZE-1)/2;
  for(let y=-mid;y<=mid;y++) for(let x=-mid;x<=mid;x++) {
    const r=Math.hypot(x,y);
    if(r>10.35) continue;
    const light=(y-x*.72)/12;
    const shine=Math.hypot(x+5,y-6)<1.9;
    for(let frame=0;frame<=BALL_FRAMES;frame++) {
      const angle=Math.atan2(y,x)+frame*2*Math.PI/BALL_FRAMES;
      // Three swept seams, each with a recessed steel lip and a rivet.
      const turn=angle*3/(2*Math.PI)+(r-5)*.064;
      const t=turn-Math.floor(turn);
      let color=steel[0];
      if(frame===BALL_FRAMES) color=0xffffff; // damage flash silhouette
      else if(r<3.5) {
        const facet=Math.abs(x)+Math.abs(y);
        color=facet>3 ? 0x064161 : facet===3 ? 0x0096b8 :
          facet<2 || x===-1 && y===1 ? 0xfafff4 : 0x55ffef;
      } else if(r<4.6) color=light<0 ? brass[3] : brass[1];
      else if(r>=5.6 && r<9.5) {
        let shade=Math.round(3+2*light);
        if(r>8.6 || t>.88) shade-=2;
        if(r<6.4 || t<.24) shade++;
        color=brass[T.MathUtils.clamp(shade,0,6)];
        if(t<.15) color=steel[light>0 ? 2 : 1];
        if(t<.065) color=steel[0];
        const rivet=Math.hypot((t-.36)*15,r-7.5);
        if(rivet<1.38) color=steel[light>0 ? 1 : 0];
        // A single lit stud makes a full revolution easy to follow.
        if(rivet<.87) color=Math.cos(angle)>.5 ? 0x55ffef : steel[light>0 ? 4 : 3];
        if(shine && t>.15) color=brass[6];
      }
      const i=((y+mid)*width+frame*BALL_SIZE+x+mid)*4;
      data[i]=color>>16;data[i+1]=color>>8;data[i+2]=color;data[i+3]=255;
    }
  }
  const map=new T.DataTexture(data,width,BALL_SIZE);
  map.colorSpace=T.SRGBColorSpace;
  map.repeat.x=1/(BALL_FRAMES+1);
  map.needsUpdate=true;
  return map;
}

function ballShell(size=.89) {
  const group=new T.Group();
  // Share the sheet, but keep the pickup independent of the player's frame.
  const map=(ballAtlas??=ballTexture()).clone();
  const material=new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide});
  const shell=new T.Mesh(new T.PlaneGeometry(size,size),material);
  group.add(shell);
  return {group,material,map};
}

export function rollingMinerModel(texture:T.Texture) {
  const {group,material,map}=ballShell();
  const flare=glow(texture,0x32ffed,.64,.64,0,0,.03,.35);
  group.add(flare);
  let turns=0;
  return {group,update(radians:number,speed:number,flash:number,chill:number,mud:number) {
    turns=T.MathUtils.euclideanModulo(turns+radians/(2*Math.PI),1);
    const frame=flash>.5 ? BALL_FRAMES : Math.round(turns*BALL_FRAMES)%BALL_FRAMES;
    map.offset.x=frame*map.repeat.x;
    material.color.setHex(0xffffff).lerp(CHILLED_COLOR,chill*.74).lerp(MUD_STAIN_COLOR,mud*.78).lerp(HIT_FLASH_COLOR,flash);
    const boost=T.MathUtils.smoothstep(Math.abs(speed),6,16);
    flare.scale.setScalar(.64+.95*boost);
    flare.material.opacity=.32+.5*boost;
  }};
}

// A rising gold shell with a blue exhaust plume, shared with the HUD.
export const ballBoostPixels=[
  '.....kkkk.....','...kkwyygkk...','..kwygccccgk..','.kwgckkWWkgck.',
  '.kyckkWWWkcck.','.kgckWWWWWWkk.','.kcckkkWWkkck.','..kBckkWWkBk..',
  '..kaBggyygBak.','.klakkggkkaLk.','.kakklWWlk.ak.',
  '.kk.kLllLk..k.','....ktlltk....','.....kaak.....','......kk......'
] as const;

// Each collectible has the silhouette of the equipment it unlocks.
export function gearModel(kind: Upgrade) {
  if(kind==='roll') return ballShell().group;
  if(kind==='ballBoost') {
    const group=new T.Group();
    group.add(spritePart([ballBoostPixels,14,15,7,7.5]));
    return group;
  }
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

// Mirror one quadrant to keep the one-pixel rim continuous at both sizes.
function pickupRim(quarter:string[]) {
  const top=quarter.map(row=>row+[...row].reverse().join(''));
  return [...top,...top.slice().reverse()];
}
const rim=pickupRim([
  '..........WWWW','........WW....','......WW......','.....W........',
  '....W.........','...W..........','..W...........','..W...........',
  '.W............','.W............','W.............','W.............',
  'W.............','W.............'
]);
const boostRim=pickupRim([
  '......WWW','....WW...','...W.....','..W......','.W.......',
  '.W.......','W........','W........','W........'
]);

export function pickupMarker(kind:Upgrade, texture:T.Texture) {
  const group=new T.Group();
  const rows=kind==='ballBoost' ? boostRim : rim, size=rows.length;
  const ring=spritePart([rows,size,size,size/2,size/2]);
  ring.material.color.set(upgrades[kind].color);
  // Display the full atlas frame. Odd-sized images center on a pixel.
  const item=kind==='roll' ? ballShell(BALL_SIZE/ART_PIXELS).group : gearModel(kind);
  if(kind==='roll')item.position.set(.5/ART_PIXELS,.5/ART_PIXELS,0);
  if(kind==='ballBoost')item.position.y=.5/ART_PIXELS;
  if(kind==='drill')item.position.x=-2/ART_PIXELS;
  group.add(ring,item,glow(texture,new T.Color(upgrades[kind].color).getHex(),
    2.4,2.4,0,0,-.12,.46));
  return group;
}

// Keep the icon and rim rigid together. A yaw oscillation resamples the
// artwork even when the sprite frame and the camera are both stationary.
export function positionPickup(marker:T.Group,x:number,y:number,time:number,index:number) {
  marker.position.set(x,y+.09*Math.sin(time*2.7+index),1);
  snapActor(marker);
}

export function lostGearEffect() {
  const group=new T.Group();
  group.visible=false;
  const models=new Map<Upgrade,T.Group>();
  const pieces:{model:T.Group;vx:number;vy:number;spin:number;depth:number}[]=[];
  const origin=new T.Vector2();

  return {
    group,
    start(point:{x:number;y:number},owned:Iterable<Upgrade>) {
      for(const model of models.values()) model.visible=false;
      pieces.length=0;
      origin.set(point.x,point.y+.18);
      const gear=[...owned];
      for(const [i,kind] of gear.entries()) {
        let model=models.get(kind);
        if(!model) {
          model=new T.Group();
          model.add(gearModel(kind));
          models.set(kind,model);
          group.add(model);
        }
        model.visible=true;
        const angle=Math.PI/5+2*Math.PI*i/gear.length;
        const speed=4.5+(i%3)*.65;
        pieces.push({model,vx:Math.cos(angle)*speed+.55,vy:Math.sin(angle)*speed+1.5,
          spin:(i%2 ? -1 : 1)*(3.1+(i%3)*1.5),depth:(i%4)*.17});
      }
    },
    update(age:number|null) {
      group.visible=age!==null && age>=0 && age<1.46 && pieces.length>0;
      if(age===null || !group.visible) return;
      const fallBehind=T.MathUtils.smoothstep(age,.67,1.35);
      const size=(.82+.19*T.MathUtils.smoothstep(age,0,.24))*(1-.88*T.MathUtils.smoothstep(age,.88,1.46));
      for(const {model,vx,vy,spin,depth} of pieces) {
        model.position.set(origin.x+vx*age,origin.y+vy*age-4.9*age*age,1.45+depth-fallBehind*3.2);
        model.rotation.set(age*spin*.25,age*spin*.38,age*spin);
        model.scale.setScalar(size);
      }
    },
    clear() { pieces.length=0;group.visible=false; },
  };
}
