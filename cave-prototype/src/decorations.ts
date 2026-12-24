import * as T from 'three';
import {spriteMap} from './pixel-sheet.ts';
import { CAVE_BACK, facetMaterial, LIQUID_FRONT, noise, strata } from './art.ts';
import { Material, type Cave } from './cave.ts';
import type { Edge } from './contour.ts';
import { waterCrossing, type FluidSurface } from './fluid-surface.ts';
import type { MountainSettings } from './mountain-levels.ts';

type Point = [number,number];
type Shape = {color:number; points:Point[]; depth?:number};
type GrassTuft = {x:number;y:number;z:number;width:number;height:number;phase:number};
type Drip = {x:number;y:number;floor:number;end:number;phase:number;period:number;pool:boolean};
type SwimLane = {left:number;right:number;y:number;phase:number};

function silhouettes(...shapes:Shape[]) {
  const positions:number[]=[],colors:number[]=[];
  for(const {color,points,depth=0} of shapes) {
    const tint=new T.Color(color);
    for(let i=1;i<points.length-1;i++) for(const [x,y] of [points[0],points[i],points[i+1]]) {
      positions.push(x,y,depth);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  return new T.BufferGeometry()
    .setAttribute('position',new T.Float32BufferAttribute(positions,3))
    .setAttribute('color',new T.Float32BufferAttribute(colors,3));
}

function grassGeometry() {
  const blades:Shape[]=[];
  for(const [root,tip,height,color] of [
    [-.14,-.38,.73,0x718748],[-.08,-.22,.91,0x839951],[.01,.16,1,0x9cad57],
    [.10,.34,.81,0xaabd65],[.19,.47,.59,0x82984e],
  ]) {
    blades.push({color,depth:blades.length*.025,points:[[root-.037,0],[root+.039,0],[tip*.46+.04,height*.59],
      [tip,height],[tip*.36-.037,height*.61]]});
  }
  return silhouettes(...blades);
}

// One transparent, nearest-filtered sprite per batch. Place the pivot at
// the soil line or ceiling so the same contour anchors survive excavation.
function relief(rows:string[],w:number,h:number,count:number,ceiling=false){
  const shape=new T.PlaneGeometry(w,h).translate(0,ceiling ? -h/2 : h/2,0);
  return instances(shape,count,false,new T.MeshBasicMaterial({map:spriteMap(rows),alphaTest:.5,side:T.DoubleSide}));
}

function instances(geometry:T.BufferGeometry,capacity:number,animated=false,material=facetMaterial) {
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.count=0;
  if(animated) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
  }
  return mesh;
}

const leafColors=[0xd9b15a,0xb98542,0xa9aa61,0xd18c52,0x99a55d].map(color=>new T.Color(color));
const fishColors=[0xb8dfcf,0xb6dcec,0xffd69a].map(color=>new T.Color(color));
const mineralTint=new T.Color(0x9badaa);

export class Decorations {
  readonly root=new T.Group();
  private readonly grass=instances(grassGeometry(),240,true);
  private readonly bushes=relief([
    '.............ff.F..........',
    '..........jfFFffFfj........',
    '.........fFFFfjfffjf.......',
    '........jfFffjfFFffj..f....',
    '....fj..fffjjFFfffjjfFf....',
    '...fFFfjfjfFffjjjfFFFfj....',
    '..jfFffjfFfffjFffjfffjjj...',
    '..ffjjFffjjjfFFfjJjfjFFff..',
    '.jfFffjjJjffFffjfjJjfFfffj.',
    '.fFffjJjfFFfffjjJjffjfjjjj.',
    'jfjjjJffFfjjfjJJffFfjJJfjJj',
    '.JjfjjjfjjJJjjffjjfjjjfjjJ.',
    'jfjJJfjjJjjfjJjfjjJjfjjJJj.',
    '.JJfjJjfjJJjjJJjJjJjjJJjJ..',
    '...JJJ..JJJJJJJJJJJJ..J....'
  ],1.8,1,32);
  private readonly leaves=instances(silhouettes(
    {color:0xffffff,points:[[-.12,-.025],[-.06,.051],[.033,.061],[.12,.025],[.052,-.015]]},
    {color:0xbba273,points:[[-.12,-.025],[.052,-.015],[.12,.025],[.044,-.058],[-.063,-.064]]},
  ),48,true);
  private readonly stalactites=relief([
    'dmmmMhhMMmmmd','dmMMhWMMmmmd.','.dmMhMhMmmd..','.dmMhMMmmd...',
    '.dmMhhMmmd...','..dmhMMmmd...','..dmhMMmd....','..dmhMmmd....',
    '...dMhMmd....','...dMhMmd....','...dMhmd.....','...dMhmd.....',
    '...dMhmd.....','....mMmd.....','....mMd......','....mMd......',
    '....mMd......','....mm.......','.....m.......','.....m.......'
  ],.56,1,320,true);
  private readonly mushrooms=relief([
    '....vvvv....','..vRppssRv..','.vpppRsphRv.','.vsRRRssRRv.',
    'vRpRRRrRRRbv','vbbpppppbbdv','.vvvbnnbvvv.','....vnpv....',
    '....vhpd....','....vnpdv...','...vdppdv...'
  ],.49,.45,320);
  private readonly drops=instances(new T.SphereGeometry(1,5,4),64,true,new T.MeshBasicMaterial({color:0x8fc7c8}));
  private readonly rings=instances(new T.RingGeometry(.76,1,11),64,true,
    new T.MeshBasicMaterial({color:0x90c0bb,side:T.DoubleSide,transparent:true,opacity:.46,depthWrite:false}));
  private readonly fish=instances(silhouettes(
    {color:0xe9f0e2,points:[[-.065,0],[.05,.066],[.15,.064],[.23,.024],[.228,-.028],[.11,-.059]]},
    {color:0xa7bab5,points:[[-.02,.005],[-.19,.092],[-.15,-.005],[-.18,-.084]]},
    {color:0x344e51,points:[[.153,.005],[.176,.002],[.176,.024],[.154,.025]]},
  ),72,true);
  private readonly part=new T.Object3D();
  private readonly tint=new T.Color();
  private readonly tufts:GrassTuft[]=[];
  private readonly drips:Drip[]=[];
  private readonly lanes:SwimLane[]=[];
  private surface:number|undefined;

  private readonly fishSize:number;
  constructor(fishSize=1) {
    this.fishSize=fishSize;
    this.root.add(this.grass,this.bushes,this.leaves,this.stalactites,this.mushrooms,this.drops,this.rings,this.fish);
  }

  private place(mesh:T.InstancedMesh,x:number,y:number,z:number,sx:number,sy:number,sz=1,angle=0,flip=0,tint?:T.Color) {
    if(mesh.count>=mesh.instanceMatrix.count) return;
    this.part.position.set(x,y,z);
    this.part.scale.set(sx,sy,sz);
    this.part.rotation.set(0,flip,angle);
    this.part.updateMatrix();
    if(tint) mesh.setColorAt(mesh.count,tint);
    mesh.setMatrixAt(mesh.count++,this.part.matrix);
  }

  rebuildTerrain(cave:Cave,surface?:number,mountain?:MountainSettings,customScenery=false) {
    this.surface=surface;
    this.bushes.count=this.mushrooms.count=this.stalactites.count=0;
    this.tufts.length=this.drips.length=0;
    const interior=mountain?.interior;
    if(customScenery || mountain && !interior) return;
    const supports:Edge[][]=Array.from({length:cave.width},()=>[]);
    const wantsDrips:{x:number;y:number;phase:number}[]=[];
    for(const chunk of cave.chunks.values()) for(const edge of chunk.edges) {
      const [a,b]=edge,dx=b.x-a.x;
      const x=(a.x+b.x)*.5,y=(a.y+b.y)*.5;
      if(dx===0 || x<2 || x>cave.width-2 || y<2 || y>cave.height-2) continue;
      if(interior && (x<interior.left || x>interior.right || y<interior.floor || y>interior.ceiling)) continue;
      const chance=noise(x,y+21),variation=noise(y,x+9);
      if(dx>0) {
        for(let col=Math.floor(a.x);col<=Math.floor(b.x);col++) supports[col].push(edge);
        if(surface!==undefined && a.material===Material.Grass && b.material===Material.Grass) {
          // Vary density across several tiles, then scatter each tuft along its turf edge.
          const patch=x/2.8,cell=Math.floor(patch);
          const density=T.MathUtils.lerp(noise(cell,65),noise(cell+1,65),T.MathUtils.smoothstep(patch-cell,0,1));
          const count=Math.floor(3.6*density+1.55*chance);
          for(let i=0;i<count;i++) {
            const seed=y+i*9.17;
            const t=.09+.82*noise(x,seed+31);
            const growth=noise(x,seed+58);
            const tall=T.MathUtils.smoothstep(growth,.75,1);
            this.tufts.push({x:T.MathUtils.lerp(a.x,b.x,t),y:T.MathUtils.lerp(a.y,b.y,t),z:.06+.47*noise(x,seed+14),
              width:.17+.25*noise(x,seed+39),height:.15+.27*growth+.40*tall,phase:noise(x,seed+84)*Math.PI*2});
          }
          if(chance>.76 && Math.abs(a.y-b.y)<.2) {
            const size=.40+.40*variation;
            // Root bushes in the rear of the same turf cap as the front grass blades.
            const z=CAVE_BACK+.22+variation*.36;
            const spread=noise(x,35),flip=noise(y,x+1)<.5 ? Math.PI : 0;
            this.tint.setHex(spread<.32 ? 0xb9f9ee : spread<.68 ? 0xffdcab : 0xffffff);
            this.place(this.bushes,x,y-.06,z,size*(.92+.48*spread),size,1,0,flip,this.tint);
          }
        } else if((surface===undefined || y<surface-1.6) && chance>.85 && dx>=.5 &&
            a.material!==Material.Ice && a.material!==Material.Snow && a.material!==Material.Wood && !cave.isWaterAt(x,y+.22)) {
          const size=.64+.71*variation;
          const z=.16+.25*variation;
          this.place(this.mushrooms,x,y-.025,z,size,size);
          if(variation>.46) this.place(this.mushrooms,x+dx*.29,y+(b.y-a.y)*.29-.025,z-.22,size*.58,size*.62);
        }
      } else if((surface===undefined || y<surface-.5) && chance>.79 && dx<=-.5 && a.material!==Material.Wood) {
        const col=Math.floor(x);
        if(cave.solid[col+Math.floor(y-.35)*cave.width]) continue;
        const room=cave.solid[col+Math.floor(y-.95)*cave.width] ? .24 : .96;
        const length=Math.min(room,.32+variation*.72);
        this.tint.set(strata[a.material]).lerp(mineralTint,.52);
        this.place(this.stalactites,x,y+.07,-.16+variation*.24,.66+.56*chance,length,1,0,0,this.tint);
        if(variation>.54 && length>.4) wantsDrips.push({x:x-.045,y:y+.07-length,phase:chance*14});
      }
    }
    for(const {x,y,phase} of wantsDrips) {
      let floor=0;
      for(const [a,b] of supports[Math.floor(x)]) {
        if(x<a.x || x>b.x) continue;
        const at=T.MathUtils.lerp(a.y,b.y,(x-a.x)/(b.x-a.x));
        if(at<y && at>floor) floor=at;
      }
      if(y-floor>.45) this.drips.push({x,y,floor,end:floor,phase,period:3.1+phase*.28,pool:false});
    }
    for(const mesh of [this.bushes,this.mushrooms,this.stalactites]) {
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  }

  rebuildWater(cave:Cave,surfaces:readonly FluidSurface[],allowFish=true) {
    for(const drop of this.drips) {
      const impact=waterCrossing(surfaces,drop,{x:drop.x,y:drop.floor});
      drop.end=impact?.y ?? drop.floor;
      drop.pool=!!impact;
    }
    this.lanes.length=0;
    if(!allowFish)return;
    for(let row=1;row<cave.height-1;row+=2) {
      let start=0;
      for(let x=cave.left;x<=cave.right+1;x++) {
        const i=x+row*cave.width;
        const wet=x<=cave.right && !cave.solid[i] && cave.water[i]>.68 && cave.swamp[i]<.24;
        if(wet) {
          if(!start) start=x;
          continue;
        }
        if(start) {
          for(let left=start;left+2<x;left+=4) {
            const phase=noise(left,row)*9;
            this.lanes.push({left:left+.36,right:Math.min(left+4,x)-.36,y:row+.30+phase*.023,phase});
          }
          start=0;
        }
      }
    }
  }

  animate(time:number,center:number,width:number,centerY:number,height:number,cave:Cave,density=1) {
    const {grass,leaves,drops,rings,fish}=this;
    grass.count=leaves.count=drops.count=rings.count=fish.count=0;
    const inView=(x:number,y:number)=>Math.abs(x-center)<=width+1 && Math.abs(y-centerY)<=height+1;
    for(const {x,y,z,width,height,phase} of this.tufts) {
      if(!inView(x,y)) continue;
      const bend=-.13-.19*Math.sin(time*1.92-x*.72)-.13*Math.sin(time*2.7+phase);
      this.place(grass,x,y-.025,z,width,height,1,bend);
    }
    if(this.surface!==undefined) for(let i=0;i<leaves.instanceMatrix.count*density;i++) {
      const phase=noise(i,5), sway=time*(.73+.89*phase)+i*2.29;
      const x=sway%(cave.width+5)-2;
      const y=this.surface+.5+noise(i,2)*4.3+.32*Math.sin(time*1.8+i*2.4);
      if(!inView(x,y)) continue;
      const size=.62+noise(i,6)*.65;
      this.place(leaves,x,y,-.6+phase*1.5,size,size,1,Math.sin(time*2+i)*1.3,time*(2+phase)+i,
        leafColors[i%leafColors.length]);
    }
    for(const drop of this.drips) {
      const age=(time+drop.phase)%drop.period;
      const length=drop.y-drop.end;
      const fall=Math.sqrt(length/5.5);
      if(age<=fall) {
        const y=drop.y-5.5*age*age;
        if(inView(drop.x,y)) this.place(drops,drop.x,y,.26,.028,.034+age*.068,.027);
      } else if(drop.pool && age<fall+.29 && inView(drop.x,drop.end)) {
        const radius=.035+(age-fall)*.44;
        this.place(rings,drop.x,drop.end+.025,LIQUID_FRONT+.008,radius,radius*.31);
      }
    }
    for(const lane of this.lanes) {
      const cycle=time*(.66+.042*lane.phase)+lane.phase;
      const x=T.MathUtils.lerp(lane.left,lane.right,.5+.48*Math.sin(cycle));
      const y=lane.y+Math.sin(cycle*1.9)*.105;
      if(!inView(x,y) || !cave.isWaterAt(x,y+.09) || cave.swampAt(x,y)>.4) continue;
      const scale=(.70+lane.phase*.032)*this.fishSize;
      this.place(fish,x,y,LIQUID_FRONT+.026,scale,scale,1,Math.sin(time*8+lane.phase)*.10,
        Math.cos(cycle)<0 ? Math.PI : 0,fishColors[Math.floor(lane.phase)%fishColors.length]);
    }
    for(const mesh of [grass,leaves,drops,rings,fish]) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    }
  }
}
