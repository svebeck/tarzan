import * as T from 'three';
import { Material } from './cave.ts';
import { SNOW_DEPTH } from './generator.ts';
import type { Chunk, Vertex } from './contour.ts';
import type { FluidPatch } from './fluid-surface.ts';
import type { IdlePose } from './idle-animation.ts';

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
export const HIT_FLASH_COLOR = new T.Color(0xfff3e5);
export const CHILLED_COLOR = new T.Color(0x527eff);
export const MUD_STAIN_COLOR = new T.Color(0x906944);

export const strata:Record<number,number> = {
  [Material.Bedrock]:0x39464a, [Material.Stone]:0x61716d,
  [Material.Clay]:0xb77b55, [Material.Obsidian]:0x9479a3,
  [Material.Grass]:0x7d994d, [Material.Dirt]:0x956447, [Material.Sand]:0xc5a171,
  [Material.Snow]:0xd9e8e4, [Material.Foundation]:0x777368,
  [Material.Ice]:0x77bad1, [Material.Wood]:0xa46e40, [Material.Gravel]:0x88857d
};

export function terrainMaterial() {
  const material=facetMaterial.clone();
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`attribute vec4 terrainFinish;
      varying vec4 vTerrainFinish;
      varying vec3 vTerrainPoint;
    `+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vTerrainFinish = terrainFinish;
      vTerrainPoint = position;
    `);
    shader.fragmentShader=`varying vec4 vTerrainFinish;
      varying vec3 vTerrainPoint;
    `+shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec3 stone = texture2D(map, vMapUv).rgb;
        float grain = dot(stone, vec3(0.299, 0.587, 0.114));
        float rock = 0.62 + 1.02 * grain;
        float shade = rock + vTerrainFinish.x * (0.96 + 0.12 * grain - rock);
        if (vTerrainFinish.y > 0.0) {
          float ice = 0.94 + 0.14 * grain + 0.22 * pow(0.5 + 0.5 * sin(vTerrainPoint.y * 11.0 + vTerrainPoint.x * 2.4), 12.0);
          shade += vTerrainFinish.y * (ice - rock);
        }
        if (vTerrainFinish.z > 0.0) {
          vec2 timber = vec2(vTerrainPoint.x + vTerrainPoint.z, vTerrainPoint.y);
          float plank = timber.y * 3.0;
          float joint = min(fract(plank), fract(timber.x * 0.62 + floor(plank) * 0.5));
          float wood = (0.86 + 0.23 * grain + 0.09 * sin(timber.y * 83.0 + sin(timber.x * 3.0))) *
            mix(0.46, 1.0, smoothstep(0.0, 0.065, joint));
          shade += vTerrainFinish.z * (wood - rock);
        }
        if (vTerrainFinish.w > 0.0) {
          float gravel = 0.48 + 1.33 * dot(texture2D(map, vMapUv * 4.0).rgb, vec3(0.299, 0.587, 0.114));
          shade += vTerrainFinish.w * (gravel - rock);
        }
        diffuseColor.rgb *= shade;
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

export function geology(chunk:Chunk,emberdeep=false) {
  const f=new Facets(), z=.65;
  const finishes:number[]=[];
  function finish(material:number,count:number,edge=0) {
    if(emberdeep) {
      // Reuse the mask channels for the surface materials in each demo.
      const top=material===Material.Clay || material===Material.Grass || material===Material.Snow;
      const layer=material===Material.Obsidian || material===Material.Dirt || material===Material.Ice;
      const base=material===Material.Foundation || material===Material.Wood ? 1 : material===Material.Sand ? -1 : 0;
      for(let i=0;i<count;i++) finishes.push(Number(top),Number(layer),edge,base);
      return;
    }
    for(let i=0;i<count;i++) finishes.push(Number(material===Material.Snow),Number(material===Material.Ice),
      Number(material===Material.Wood),Number(material===Material.Gravel));
  }
  function colorAt(v:Vertex) {
    // Layering in world coordinates continues across both material and chunk seams.
    const band=Math.sin(v.y*2.7+.6*Math.sin(v.x*.55)+v.x*.2);
    return new T.Color(emberdeep ? 0xffffff : strata[v.material]).multiplyScalar(.76+.10*band+.07*noise(v.x,v.y));
  }
  for(const polygon of chunk.faces) {
    const colors=polygon.map(colorAt);
    for(let i=1;i<polygon.length-1;i++) for(const k of [0,i,i+1]) {
      const v=polygon[k], c=colors[k];
      f.positions.push(v.x,v.y,z);
      f.colors.push(c.r,c.g,c.b);
      finish(v.material,1);
    }
  }
  for(const [a,b] of chunk.edges) {
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const color=emberdeep ? 0xffffff : strata[a.material];
    f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,-1.7],[a.x,a.y,-1.7],color,1.05+.42*dx/len);
    const ix=dy/len*.075,iy=-dx/len*.075;
    f.quad([a.x,a.y,z+.002],[b.x,b.y,z+.002],[b.x+ix,b.y+iy,z+.002],[a.x+ix,a.y+iy,z+.002],
      color,1.4+.22*dx/len);
    finish(a.material,6,dx/len);
    finish(a.material,6,dx>0 ? 2 : -1);
    if(dx>0 && (a.material===Material.Snow || b.material===Material.Snow)) {
      // Extend the front of the drift into the packed snow so it masks the boots at the seam.
      const front=1.48, lift=.12, overlap=.22;
      const depth=(v:Vertex)=>v.material===Material.Snow ? SNOW_DEPTH*(.82+.18*noise(v.x,v.y)) : 0;
      const ha=depth(a),hb=depth(b);
      f.quad([a.x,a.y+lift-(ha>0 ? overlap : 0),front],[b.x,b.y+lift-(hb>0 ? overlap : 0),front],
        [b.x,b.y+lift+hb,front],[a.x,a.y+lift+ha,front],0xc6dadd);
      f.quad([a.x,a.y+lift+ha*.78,front+.001],[b.x,b.y+lift+hb*.78,front+.001],
        [b.x,b.y+lift+hb,front+.001],[a.x,a.y+lift+ha,front+.001],0xe1edea);
      finish(Material.Snow,12);
    }
  }
  const geometry=f.geometry();
  geometry.setAttribute('terrainFinish',new T.Float32BufferAttribute(finishes,4));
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
const WATER_COLORS=[0x358a97,0x91e2d9,0x55aaa9];
const ICY_WATER_COLORS=[0x478cb1,0xc0e9f4,0x74b7d5];
const SWAMP_COLORS=[0x5b412c,0xa28b5b,0x795b36];
const LAVA_COLORS=[0xf66c2d,0xffdc81,0xffa345];
const waterToSwamp=Array.from({length:17},(_,i)=>WATER_COLORS.map((color,j)=>
  new T.Color(color).lerp(new T.Color(SWAMP_COLORS[j]),i/16).getHex()));

export function liquidGeometry(patches:readonly FluidPatch[], hot=false, frontOnly=false, icy=false) {
  const f = new Facets();
  const z=LIQUID_FRONT;
  for(const {face,surface,lip,mud=0} of patches) {
    const [body,edge,top]=hot ? LAVA_COLORS : icy ? ICY_WATER_COLORS : waterToSwamp[Math.min(16,Math.round(mud*16))];
    f.polygon(face,z,body);
    if(lip) f.polygon(lip,z+.002,edge);
    if(surface && !frontOnly) {
      const [a,b]=surface;
      const caveDepth=z-CAVE_BACK;
      f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,z-caveDepth*b.cap],[a.x,a.y,z-caveDepth*a.cap],
        top);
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

export function lavaAnimation(emberdeep=false) {
  const material=facetMaterial.clone(),moltenTime={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.moltenTime=moltenTime;
    shader.vertexShader=`varying vec2 lavaPoint;\n`+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      lavaPoint = vec2(position.x, position.y + position.z * 0.53);
    `);
    shader.fragmentShader=/* glsl */`
      uniform float moltenTime;
      varying vec2 lavaPoint;

      float lavaHash(vec2 tile) {
        vec3 p = fract(vec3(tile.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float lavaNoise(vec2 point) {
        vec2 cell = floor(point);
        vec2 blend = smoothstep(0.0, 1.0, fract(point));
        float bottom = mix(lavaHash(cell), lavaHash(cell + vec2(1.0, 0.0)), blend.x);
        float top = mix(lavaHash(cell + vec2(0.0, 1.0)), lavaHash(cell + vec2(1.0, 1.0)), blend.x);
        return mix(bottom, top, blend.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      // Sample in cave coordinates so the heat crosses the seams between fluid patches.
      vec2 drift = lavaPoint - vec2(0.14, 0.075) * moltenTime;
      float warp = lavaNoise(drift * 0.27 + vec2(18.9, 7.3)) - 0.5;
      float broad = lavaNoise(drift * vec2(0.38, 0.62) + vec2(warp, -warp) * 1.8);
      float detail = lavaNoise(mat2(0.8, 0.6, -0.6, 0.8) * drift * 0.91 + vec2(4.2, 19.7));
      float heat = smoothstep(0.39, 0.79, 0.72 * broad + 0.28 * detail);
      diffuseColor.rgb = diffuseColor.rgb * (0.82 + 0.28 * broad) + vec3(0.22, 0.17, 0.028) * heat;
      ${emberdeep ? `
      vec2 vein = drift * vec2(1.57,3.8) + vec2(detail,warp)*3.0;
      vein.y+=.36*sin(drift.x*3.4+moltenTime)+.14*cos(drift.x*7.3);
      float crust = lavaNoise(vein + lavaNoise(vein*1.7 + moltenTime*.35)*.6);
      float flecks = lavaNoise(vein*5. + crust*4.);
      float h = abs(crust-.51)+.15*(flecks-.5);
      vec3 magma = h<.021 ? vec3(1.,.86,.13) : h<.065 ? vec3(1.,.33,.012) :
        h<.13 ? vec3(1.,.055,.002) : h<.23 ? vec3(.68,.009,.006) : vec3(.3,.002,.018);
      diffuseColor.rgb = vColor.g>.28 ? mix(vec3(1.,.27,.005),vec3(1.,.94,.29),step(.46,flecks)) : magma;
      ` : ''}
    `);
  };
  return {material,update(time:number) {moltenTime.value=time;}};
}

export function lavaGlow(texture:T.Texture,width:number,height:number) {
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.21,depthWrite:false,blending:T.AdditiveBlending
  }),Math.ceil(width/2)*Math.ceil(height/2));
  mesh.count=0;
  mesh.frustumCulled=false;
  // Keep molten rock luminous through the cave's darkness overlay.
  mesh.renderOrder=9;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const matrix=new T.Matrix4(),amber=new T.Color(0xff751e),tint=new T.Color();

  return {mesh,rebuild(lava:Float32Array) {
    mesh.count=0;
    for(let y=1;y<height-1;y+=2) for(let x=1;x<width-1;x+=2) {
      let heat=0,centerX=0,centerY=0;
      for(let row=y;row<Math.min(y+2,height-1);row++) for(let col=x;col<Math.min(x+2,width-1);col++) {
        const i=col+row*width,amount=lava[i];
        if(amount<.08) continue;
        // Light the boundary of the lava, including banks and thin falling streams.
        if(lava[i-1]>.40 && lava[i+1]>.40 && lava[i-width]>.40 && lava[i+width]>.40) continue;
        heat+=amount;
        centerX+=(col+.5)*amount;
        centerY+=(row+.5)*amount;
      }
      if(!heat) continue;
      const strength=Math.min(1,heat/.95);
      const radius=(2.65+3.1*Math.sqrt(strength))*(.89+.22*noise(x,y));
      const offsetX=(noise(x+13,y)-.5)*.8,offsetY=(noise(x,y+21)-.5)*.65;
      matrix.makeScale(radius*1.28,radius,1).setPosition(centerX/heat+offsetX,centerY/heat+.18+offsetY,.85);
      mesh.setMatrixAt(mesh.count,matrix);
      mesh.setColorAt(mesh.count++,tint.copy(amber).multiplyScalar(.18+.82*strength));
    }
    mesh.visible=mesh.count>0;
    if(mesh.visible) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }};
}

export function idleSpeechBubble() {
  const textures=new Map<string,T.CanvasTexture>();
  const material=new T.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
  const sprite=new T.Sprite(material);
  sprite.renderOrder=12;
  sprite.visible=false;
  return {sprite,show(speech:string|undefined,weight=0) {
    sprite.visible=!!speech && weight>.05;
    if(!speech || !sprite.visible) return;
    let texture=textures.get(speech);
    if(!texture) {
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d')!;
      const font=`700 ${speech==='♪' ? 63 : 50}px system-ui, sans-serif`;
      ctx.font=font;
      canvas.width=Math.max(176,Math.ceil(ctx.measureText(speech).width)+54);canvas.height=112;
      const center=canvas.width/2;
      ctx.fillStyle='#fff';
      ctx.shadowColor='#17232b99';ctx.shadowBlur=6;
      ctx.beginPath();ctx.roundRect(11,7,canvas.width-22,79,31);ctx.fill();
      ctx.shadowBlur=0;
      ctx.beginPath();ctx.moveTo(center-23,80);ctx.lineTo(center-5,103);ctx.lineTo(center+16,80);ctx.fill();
      ctx.fillStyle='#263743';
      ctx.font=font;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(speech,center,speech==='...' ? 43 : 47);
      texture=new T.CanvasTexture(canvas);
      texture.colorSpace=T.SRGBColorSpace;
      textures.set(speech,texture);
    }
    if(material.map!==texture) {
      material.map=texture;
      material.needsUpdate=true;
    }
    material.opacity=weight;
    const size=.92+.13*weight;
    sprite.scale.set(size*texture.image.width/176,size*112/176,1);
  }};
}

export function crateGeometry(half:number) {
  const f=new Facets(), h=half, z=.27;
  const a:Point=[-h,-h,z], b:Point=[h,-h,z], c:Point=[h,h,z], d:Point=[-h,h,z];
  const e:Point=[-h,-h,-z], g:Point=[h,-h,-z], j:Point=[h,h,-z], k:Point=[-h,h,-z];
  f.quad(a,b,c,d,0x815337);
  f.quad(d,c,j,k,0xaf8055);
  f.quad(a,d,k,e,0x795238);
  f.quad(b,g,j,c,0x91603b);
  f.quad(e,g,b,a,0x67452e);
  f.quad(e,k,j,g,0x775137);
  const front=z+.002, rim=.075;
  for(let i=0;i<3;i++) {
    const row=(2*h-2*rim)/3;
    f.rect(-h+rim,-h+rim+i*row,h*2-rim*2,row-.018,front,[0xb88550,0x996c45,0xa67946][i]);
  }
  f.rect(-h,-h,2*h,rim,front,0xd3a068);
  f.rect(-h,h-rim,2*h,rim,front,0xe3b37a);
  for(const x of [-h,h-rim]) f.rect(x,-h+rim,rim,2*(h-rim),front,0xc58c57);
  const inner=h-rim;
  f.quad([-inner,-inner,front+.002],[-inner+.086,-inner,front+.002],
    [inner,inner,front+.002],[inner-.086,inner,front+.002],0xe0aa72);
  return f.geometry();
}

export function miner(emberdeep=false) {
  const group=new T.Group();
  const box=new T.BoxGeometry();
  const finish={flatShading:true,roughness:.88};
  const blockMaterial=new T.MeshStandardMaterial(finish);
  const clothMaterial=new T.MeshStandardMaterial(finish);
  function blocks(layout:number[][],material=blockMaterial) {
    const mesh=new T.InstancedMesh(box,material,layout.length);
    layout.forEach(([w,h,d,x,y,z,color,angle=0],i)=>{
      const matrix=new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    return mesh;
  }
  const torso=new T.Group();
  torso.position.y=-.23;
  if(!emberdeep) torso.add(blocks([
    [.48,.52,.36,0,.11,0,0xbc8949],
    [.53,.10,.39,0,-.06,.02,0x463d34],
    [.2,.41,.42,-.31,.19,-.03,0x56625b],
    [.5,.12,.43,0,.36,0,0x9e5140]
  ],clothMaterial));
  group.add(torso);
  const head=new T.Group();
  head.position.y=.43;
  if(!emberdeep) head.add(blocks([
    [.35,.34,.32,.035,.11,0,0xd8ad86],
    [.53,.22,.44,0,.36,0,0xf2bc62],
    [.66,.09,.49,.04,.25,0,0xffcf75],
    [.13,.14,.12,.235,.34,.22,0xffe6aa]
  ]));
  const closedEye=blocks([[.10,.023,.02,.128,.145,.165,0x64503d,-.06]]);
  const whistleMouth=blocks([[.036,.054,.024,.185,.049,.166,0x74523e]]);
  closedEye.visible=whistleMouth.visible=false;
  if(!emberdeep) head.add(closedEye,whistleMouth);
  torso.add(head);
  const snowMaterial=new T.MeshStandardMaterial({color:0xe9f5ff,emissive:0x91b3c9,emissiveIntensity:.13,...finish});
  const snowShape=new T.IcosahedronGeometry(1,1);
  function snowPatch(parent:T.Group,x:number,y:number,z:number,clumps:number[][]) {
    const patch=new T.InstancedMesh(snowShape,snowMaterial,clumps.length);
    const matrix=new T.Matrix4(),scale=new T.Vector3();
    clumps.forEach(([dx,dy,dz,sx,sy,sz],i)=>{
      matrix.makeRotationZ((i%3-1)*.16).scale(scale.set(sx,sy,sz)).setPosition(dx,dy,dz);
      patch.setMatrixAt(i,matrix);
    });
    patch.position.set(x,y,z);
    patch.visible=false;
    parent.add(patch);
    return patch;
  }
  const snowPatches=[
    snowPatch(head,-.015,.468,0,[
      [-.13,.011,.04,.13,.061,.17],[.039,.016,.02,.15,.076,.18],
      [.15,.005,.075,.103,.056,.125],[-.062,-.002,.155,.145,.045,.080],
    ]),
    snowPatch(torso,.215,.365,.202,[
      [.016,.004,.014,.112,.053,.108],[-.049,.005,.061,.085,.046,.069],
    ]),
    snowPatch(torso,-.253,.392,-.075,[
      [-.032,.006,.010,.115,.056,.104],[.052,0,.051,.080,.037,.081],
    ]),
  ];
  function setSnowCover(amount:number) {
    for(let i=0;i<snowPatches.length;i++) {
      const patch=snowPatches[i],depth=T.MathUtils.smoothstep(amount,i===0 ? 0 : .10,i===0 ? .88 : 1);
      patch.visible=depth>.025;
      if(patch.visible) patch.scale.set(.74+.26*depth,depth,.82+.18*depth);
    }
  }
  const legs=new T.InstancedMesh(box,clothMaterial,6);
  legs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  legs.boundingSphere=new T.Sphere(new T.Vector3(0,-.5,0),.85);
  const legColors=emberdeep ? [0x205065,0x214158,0x70381c,0x2d6871,0x224957,0x914825] :
    [0x495754,0x384849,0x344447,0x59655e,0x495956,0x405253];
  legColors.forEach((color,i)=>legs.setColorAt(i,new T.Color(color)));
  let wearingBoots=false;
  function setGravityBoots(worn:boolean) {
    if(worn===wearingBoots) return;
    wearingBoots=worn;
    legs.setColorAt(2,new T.Color(worn ? 0x5173a1 : legColors[2]));
    legs.setColorAt(5,new T.Color(worn ? 0x789dd4 : legColors[5]));
    legs.instanceColor!.needsUpdate=true;
  }
  group.add(legs);
  const legMatrix=new T.Matrix4(),legScale=new T.Vector3();
  const thighLength=.24,shinLength=.22,bootHeight=.13;
  function ankleOffset(angle:number) {
    const sin=Math.sin(angle),cos=Math.cos(angle);
    return {x:-.048*cos-.09*sin,y:-.048*sin+.09*cos};
  }
  function legHipLimit(i:number,hipOffset:number,x:number,y:number,angle:number) {
    const ankle=ankleOffset(angle);
    const dx=x+ankle.x-(i ? .14 : -.14)-hipOffset;
    const reach=thighLength+shinLength;
    return y+ankle.y+Math.sqrt(Math.max(0,reach*reach-dx*dx));
  }
  function legPart(slot:number,w:number,h:number,d:number,x:number,y:number,z:number,angle:number) {
    legMatrix.makeRotationZ(angle).scale(legScale.set(w,h,d)).setPosition(x,y,z);
    legs.setMatrixAt(slot,legMatrix);
  }
  function poseLeg(i:number,hipOffset:number,hipY:number,x:number,y:number,bootAngle:number,grounded=false) {
    const side=i ? .14 : -.14,z=i ? .075 : -.075;
    const hipX=side+hipOffset;
    const ankle=ankleOffset(bootAngle);
    const dx=x+ankle.x-hipX,dy=y+ankle.y-hipY;
    const distance=Math.hypot(dx,dy);
    // Give the planted leg a little extra reach while the torso settles.
    const stretch=grounded ? T.MathUtils.clamp(distance/(thighLength+shinLength),1,1.14) : 1;
    const thigh=thighLength*stretch,shin=shinLength*stretch;
    const reach=T.MathUtils.clamp(distance,thigh-shin+.001,thigh+shin);
    const ux=distance>.001 ? dx/distance : 0,uy=distance>.001 ? dy/distance : -1;
    // Solve the two links from hip and ankle, with the knee pointing forward.
    const along=(thigh**2-shin**2+reach**2)/(2*reach);
    const bend=Math.sqrt(Math.max(0,thigh**2-along**2));
    const kneeX=hipX+ux*along-uy*bend,kneeY=hipY+uy*along+ux*bend;
    const ankleX=hipX+ux*reach,ankleY=hipY+uy*reach;
    const slot=i*3;
    legPart(slot,.20,thigh+.025,.30,(hipX+kneeX)/2,(hipY+kneeY)/2,z,
      Math.atan2(kneeX-hipX,hipY-kneeY));
    legPart(slot+1,.18,shin+.025,.31,(kneeX+ankleX)/2,(kneeY+ankleY)/2,z,
      Math.atan2(ankleX-kneeX,kneeY-ankleY));
    legPart(slot+2,.26,bootHeight,.36,
      ankleX-ankle.x-Math.sin(bootAngle)*bootHeight/2,ankleY-ankle.y+Math.cos(bootAngle)*bootHeight/2,z,bootAngle);
  }
  const clean=new T.Color(0xffffff),charcoal=new T.Color(0x454249),ember=new T.Color(0xff541c);
  const poisoned=new T.Color(0x67ed38),poisonGlow=new T.Color(0x51b80d);
  const chillGlow=new T.Color(0x579cff);
  let tinted=false;
  function setInjury(soot:number,heat:number,poison:number,flash:number,chill:number,mud:number,damp:number) {
    const affected=soot>0 || heat>0 || poison>0 || flash>0 || chill>0 || mud>0 || damp>0;
    if(!tinted && !affected) return;
    tinted=affected;
    blockMaterial.color.lerpColors(clean,CHILLED_COLOR,chill).lerp(MUD_STAIN_COLOR,mud*.76)
      .lerp(poisoned,poison).lerp(charcoal,soot);
    const coldLight=chill*(1-poison)*(1-soot);
    blockMaterial.emissive.copy(poison>0 ? poisonGlow : ember).lerp(chillGlow,coldLight).lerp(HIT_FLASH_COLOR,flash);
    blockMaterial.emissiveIntensity=((poison>0 ? poison*.40 : heat*.36)+coldLight*.18)*(1-flash)+flash*.96;
    clothMaterial.color.copy(blockMaterial.color).multiplyScalar(1-.36*damp);
    clothMaterial.roughness=finish.roughness-.35*damp;
    clothMaterial.emissive.copy(blockMaterial.emissive);
    clothMaterial.emissiveIntensity=blockMaterial.emissiveIntensity;
  }
  const arm=new T.Group();
  arm.position.set(.19,.265,.23);
  const sleeve=blocks([[.32,.16,.17,.13,0,0,emberdeep ? 0x327889 : 0x56625b]],clothMaterial);
  const fist=blocks([[.15,.14,.15,.32,0,.01,0xd8ad86]]);
  if(!emberdeep) arm.add(sleeve,fist);
  const grip=new T.Group();
  grip.position.set(.32,0,.01);
  arm.add(grip);
  const pickaxe=blocks([
    [.60,.066,.081,.11,0,.015,0x886343],
    [.108,.27,.11,.37,0,.015,0x9caea9],
    [.081,.18,.09,.345,.195,.015,0xc0cfcb,.34],
    [.073,.16,.08,.335,-.19,.015,0xb3c3bd,-.48]
  ]);
  if(!emberdeep) grip.add(pickaxe);

  const segments=12,trailGeometry=new T.BufferGeometry();
  const trailPositions=new T.BufferAttribute(new Float32Array((segments+1)*6),3).setUsage(T.DynamicDrawUsage);
  const trailColors:number[]=[],trailIndices:number[]=[];
  for(let i=0;i<=segments;i++) {
    const fade=(1-i/segments)**1.5;
    trailColors.push(fade,fade,fade,fade,fade,fade);
    if(i<segments) {
      const a=i*2;
      trailIndices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
  }
  trailGeometry.setAttribute('position',trailPositions);
  trailGeometry.setAttribute('color',new T.Float32BufferAttribute(trailColors,3));
  trailGeometry.setIndex(trailIndices);
  const trail=new T.Mesh(trailGeometry,new T.MeshBasicMaterial({
    color:0xcae8f3,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }));
  trail.frustumCulled=false;
  trail.visible=false;
  arm.add(trail);

  function posePickaxe(size:number,lead:number,tail:number,opacity:number) {
    pickaxe.scale.setScalar(size);
    trail.visible=pickaxe.visible && opacity>.01 && tail-lead>.04;
    if(!trail.visible) return;
    trail.material.opacity=opacity;
    for(let i=0;i<=segments;i++) {
      const t=i/segments,angle=T.MathUtils.lerp(lead,tail,t);
      const radius=.32+.39*size-.04*t;
      const width=.115*(1-t)**.65;
      const x=Math.cos(angle),y=Math.sin(angle);
      trailPositions.setXYZ(i*2,x*(radius+width*.5),y*(radius+width*.5),.11);
      trailPositions.setXYZ(i*2+1,x*(radius-width*.5),y*(radius-width*.5),.11);
    }
    trailPositions.needsUpdate=true;
  }
  function grabHand() {
    const root=new T.Group();
    root.add(blocks([[.13,.14,.16,.035,0,0,0xd8ad86]]));
    const fingers=[-.055,.055].map(y=>{
      const joint=new T.Group();
      joint.position.set(.087,y,0);
      joint.add(blocks([[.12,.042,.12,.048,0,0,0xe6bf9a]]));
      root.add(joint);
      return joint;
    });
    return {root,fingers};
  }
  const frontHand=grabHand(),backHand=grabHand();
  grip.add(frontHand.root);
  const backArm=new T.Group();
  backArm.add(blocks([[.32,.15,.16,.13,0,0,0x52605a]],clothMaterial),backHand.root);
  backHand.root.position.x=.32;
  torso.add(backArm,arm);
  function poseHands(grabbing:boolean,reach:number,closed:number,angle:number,backSwing?:number) {
    fist.visible=!grabbing;
    frontHand.root.visible=grabbing;
    backArm.visible=grabbing || backSwing!==undefined;
    arm.position.x=.19+reach*.12;
    if(!backArm.visible) return;
    backArm.position.set(grabbing ? .13+reach*.11 : -.13,grabbing ? .29 : .265,-.16);
    backArm.rotation.z=backSwing ?? angle+.13;
    const spread=grabbing ? .45-.73*closed : -.21;
    for(const {fingers} of [frontHand,backHand]) {
      fingers[0].rotation.z=-spread;
      fingers[1].rotation.z=spread;
    }
  }

  function jointedArm(back:boolean) {
    const upper=new T.Group(),forearm=new T.Group();
    const cloth=back ? 0x52605a : 0x56625b;
    upper.position.set(back ? -.14 : .19,.265,back ? -.19 : .23);
    upper.visible=false;
    upper.add(blocks([[.26,.15,.16,.105,0,0,cloth]],clothMaterial),forearm);
    forearm.position.x=.21;
    forearm.add(blocks([[.14,.135,.14,.064,0,0,cloth]],clothMaterial),blocks([[.13,.14,.15,.167,0,.01,0xd8ad86]]));
    torso.add(upper);
    return {upper,forearm};
  }
  const posedFront=jointedArm(false),posedBack=jointedArm(true);
  type ArmPose=Pick<IdlePose,'frontArm'|'frontElbow'|'backArm'|'backElbow'|'weight'>;
  function poseArms(idle:IdlePose|undefined,stroke?:ArmPose) {
    const pose=stroke??idle;
    arm.visible=!pose;
    posedFront.upper.visible=posedBack.upper.visible=!!pose;
    closedEye.visible=idle?.move==='sleep' && idle.weight>.55;
    whistleMouth.visible=idle?.move==='whistle' && idle.weight>.5;
    if(!pose) return;
    posedFront.upper.rotation.z=T.MathUtils.lerp(-1.35,pose.frontArm,pose.weight);
    posedBack.upper.rotation.z=T.MathUtils.lerp(-1.65,pose.backArm,pose.weight);
    posedFront.forearm.rotation.z=pose.frontElbow*pose.weight;
    posedBack.forearm.rotation.z=pose.backElbow*pose.weight;
  }

  return {group,legs,poseLeg,legHipLimit,torso,head,arm,grip,pickaxe,posePickaxe,poseHands,poseArms,
    setInjury,setGravityBoots,snowPatches,setSnowCover,blockMaterial,clothMaterial};
}
