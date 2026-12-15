import * as T from 'three';
import { Material } from './cave.ts';
import type { Chunk, Vertex } from './contour.ts';
import type { FluidPatch } from './fluid-surface.ts';

export function noise(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

type Point = [number, number, number];
class Facets {
  positions: number[] = [];
  colors: number[] = [];
  tri(a: Point, b: Point, c: Point, color: number, shade = 1) {
    this.positions.push(...a, ...b, ...c);
    const tint = new T.Color(color).multiplyScalar(shade);
    for (let i = 0; i < 3; i++) this.colors.push(tint.r, tint.g, tint.b);
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number, shade = 1) {
    this.tri(a,b,c,color,shade); this.tri(a,c,d,color,shade);
  }
  rect(x: number,y: number,w: number,h: number,z: number,color: number,shade = 1) {
    this.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],color,shade);
  }
  polygon(points:{x:number;y:number}[],z:number,color:number) {
    for(let i=1;i<points.length-1;i++){
      const a=points[0], b=points[i], c=points[i+1];
      this.tri([a.x,a.y,z],[b.x,b.y,z],[c.x,c.y,z],color);
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    return g;
  }
}
export const facetMaterial = new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide });

const strata:Record<number,number> = {
  [Material.Bedrock]:0x39464a, [Material.Stone]:0x61716d,
  [Material.Clay]:0xb77b55, [Material.Obsidian]:0x9479a3
};

export function terrainMaterial() {
  const material=facetMaterial.clone();
  // Preserve the material colors while taking the rock grain from the Unity asset.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec3 stone = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= 0.62 + 1.02 * dot(stone, vec3(0.299, 0.587, 0.114));
      #endif
    `);
  };
  new T.TextureLoader().load(new URL('./assets/rock1.jpg',import.meta.url).href, texture=>{
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    material.map=texture;
    material.needsUpdate=true;
  });
  return material;
}

export function geology(chunk:Chunk) {
  const f=new Facets(), z=.65;
  function colorAt(v:Vertex) {
    // Layering in world coordinates continues across both material and chunk seams.
    const band=Math.sin(v.y*2.7+.6*Math.sin(v.x*.55)+v.x*.2);
    return new T.Color(strata[v.material]).multiplyScalar(.76+.10*band+.07*noise(v.x,v.y));
  }
  for(const polygon of chunk.faces) {
    const colors=polygon.map(colorAt);
    for(let i=1;i<polygon.length-1;i++) for(const k of [0,i,i+1]) {
      const v=polygon[k], c=colors[k];
      f.positions.push(v.x,v.y,z);
      f.colors.push(c.r,c.g,c.b);
    }
  }
  for(const [a,b] of chunk.edges) {
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const color=strata[a.material];
    f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,-1.7],[a.x,a.y,-1.7],color,1.05+.42*dx/len);
    const ix=dy/len*.075,iy=-dx/len*.075;
    f.quad([a.x,a.y,z+.002],[b.x,b.y,z+.002],[b.x+ix,b.y+iy,z+.002],[a.x+ix,a.y+iy,z+.002],
      color,1.4+.22*dx/len);
  }
  const geometry=f.geometry();
  const uv:number[]=[];
  for(let i=0;i<f.positions.length;i+=3) {
    const [x,y,z]=[f.positions[i],f.positions[i+1],f.positions[i+2]];
    uv.push((x+z*.55)/5,(y+z*.7)/5);
  }
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return geometry;
}

export const LIQUID_FRONT=.59;
export const CAVE_BACK=-1.7;

export function liquidGeometry(patches:readonly FluidPatch[], hot=false) {
  const f = new Facets();
  const z=LIQUID_FRONT;
  for(const {face,surface,lip} of patches) {
    f.polygon(face,z,hot?0xe9602e:0x358a97);
    if(lip) f.polygon(lip,z+.002,hot?0xffc564:0x91e2d9);
    if(surface) {
      const [a,b]=surface;
      const caveDepth=z-CAVE_BACK;
      f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,z-caveDepth*b.cap],[a.x,a.y,z-caveDepth*a.cap],
        hot?0xff963e:0x55aaa9);
    }
  }
  return f.geometry();
}

export function cavern() {
  const f=new Facets();
  // Distant chambers, overlapping jagged ridges and hanging mineral columns.
  for(let layer=0;layer<3;layer++) {
    const z=-18+layer*4;
    const col=[0x476367,0x3b565a,0x30494d][layer];
    for(let i=-20;i<44;i++) {
      const x=i*2.7;
      const ridge=(j:number)=>2+layer*.45+Math.sin(j*.68+layer)*1.1+noise(j,layer)*2.1;
      f.quad([x,-22,z],[x+2.7,-22,z],[x+2.7,ridge(i+1),z],[x,ridge(i),z],col);
      if(noise(i,layer)>.67) {
        const y=ridge(i);
        f.tri([x-.8,y-.5,z+.02],[x+.15,y+2.2+noise(layer,i)*2.1,z+.02],[x+.85,y-.5,z+.02],col);
      }
    }
  }
  for(let i=-35;i<75;i++){
    const x=i*1.12, n=noise(i,83), z=-9;
    const roof=(j:number)=>16+1.6*Math.sin(j*.23)+noise(j,14)*.9;
    const y=roof(i);
    f.quad([x,y,z],[x+1.12,roof(i+1),z],[x+1.12,50,z],[x,50,z],0x283e44);
    const tip:Point=[x+.2+n*.9,y-1.1-n*n*4,z+.03];
    f.tri([x-.35,y+.5,z+.03],tip,[x+.55,y+.5,z+.03],0x304a4e);
    f.tri([x+.55,y+.5,z+.03],tip,[x+1.32,y+.65,z+.03],0x253b41);
  }
  // Old timber shoring behind the bank and a distant passage.
  for (const [x,y,w] of [[7.3,3.8,4.2],[24.6,2.1,4.9],[33.5,3.4,3.2]]) {
    const z=-3;
    f.quad([x,y,z],[x+.27,y,z],[x+.62,y+4.0,z],[x+.36,y+4.0,z],0x354447);
    f.quad([x+w-.2,y,z],[x+w+.09,y,z],[x+w-.15,y+4,z],[x+w-.42,y+4,z],0x364549);
    f.rect(x-.08,y+3.85,w+.3,.31,z+.1,0x475353);
    f.rect(x+.7,y+3.35,.035,.5,z+.2,0x323d3e);
    f.rect(x+.6,y+3.06,.22,.29,z+.3,0xd7ae72);
  }
  for(let i=0;i<100;i++){
    const x=noise(i,34)*65-12,y=3+noise(i,5)*14, size=.012+noise(i,99)*.026;
    f.rect(x,y,size,size,-6,0x91afa6,.7);
  }
  return new T.Mesh(f.geometry(),facetMaterial);
}

export function glowTexture() {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d')!;
  const g=ctx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'rgba(255,255,255,0.9)');g.addColorStop(.24,'rgba(255,255,255,0.4)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  return new T.CanvasTexture(canvas);
}
export function glow(texture:T.Texture,color:number,w:number,h:number,x:number,y:number,z:number,opacity:number) {
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.scale.set(w,h,1);sprite.position.set(x,y,z);return sprite;
}

export function miner() {
  const group=new T.Group();
  const box=new T.BoxGeometry();
  const finish={flatShading:true,roughness:.88};
  function movingPart(w:number,h:number,d:number,x:number,y:number,z:number,color:number) {
    const obj=new T.Mesh(box,new T.MeshStandardMaterial({color,...finish}));
    obj.scale.set(w,h,d);obj.position.set(x,y,z);group.add(obj);return obj;
  }
  const parts=[
    [.48,.52,.36,0,-.12,0,0xbc8949],
    [.53,.10,.39,0,-.29,.02,0x463d34],
    [.2,.41,.42,-.31,-.04,-.03,0x56625b],
    [.35,.34,.32,.035,.31,0,0xd8ad86],
    [.5,.12,.43,0,.13,0,0x9e5140],
    [.53,.22,.44,0,.56,0,0xf2bc62],
    [.66,.09,.49,.04,.45,0,0xffcf75],
    [.13,.14,.12,.235,.54,.22,0xffe6aa]
  ];
  const blockMaterial=new T.MeshStandardMaterial(finish);
  function blocks(layout:number[][]) {
    const mesh=new T.InstancedMesh(box,blockMaterial,layout.length);
    layout.forEach(([w,h,d,x,y,z,color,angle=0],i)=>{
      const matrix=new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    return mesh;
  }
  group.add(blocks(parts));
  const boots=[movingPart(.23,.41,.38,-.15,-.57,0,0x384849),movingPart(.23,.41,.38,.15,-.57,.02,0x495956)];
  const arm=new T.Group();
  arm.position.set(.19,.035,.23);
  arm.add(blocks([[.32,.16,.17,.13,0,0,0x56625b],[.15,.14,.15,.32,0,.01,0xd8ad86]]));
  const pickaxe=blocks([
    [.60,.066,.081,.43,0,.025,0x886343],
    [.108,.27,.11,.69,0,.025,0x9caea9],
    [.081,.18,.09,.665,.195,.025,0xc0cfcb,.34],
    [.073,.16,.08,.655,-.19,.025,0xb3c3bd,-.48]
  ]);
  arm.add(pickaxe);
  group.add(arm);
  return {group,boots,arm,pickaxe};
}
