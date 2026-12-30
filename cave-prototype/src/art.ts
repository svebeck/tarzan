import * as T from 'three';
import type { toolSwing } from './tool-swing.ts';
import { Material } from './cave.ts';
import { SNOW_DEPTH } from './generator.ts';
import type { Chunk, Vertex } from './contour.ts';
import { streamDensity,type FluidPatch } from './fluid-surface.ts';
import type { IdlePose } from './idle-animation.ts';
import { ART_PIXELS } from './render-scale.ts';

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
  [Material.Bedrock]:0x503047, [Material.Stone]:0x67535b,
  [Material.Clay]:0xb77b55, [Material.Obsidian]:0x33244f,
  [Material.Grass]:0x7d994d, [Material.Dirt]:0x956447, [Material.Sand]:0xc5a171,
  [Material.Snow]:0xd9e8e4, [Material.Foundation]:0x777368,
  [Material.Ice]:0x77bad1, [Material.Wood]:0xa46e40, [Material.Gravel]:0x88857d,[Material.Tungsten]:0x229899,
  [Material.Crystal]:0xa784ff,[Material.OilShale]:0x524077,[Material.Glass]:0x87edcd,
  [Material.Granite]:0xaf7875,[Material.DenseObsidian]:0x391553,[Material.Starstone]:0x97783a,[Material.Uraninite]:0x728a32,[Material.Blaststone]:0xb94230
};

export const ROCK_FRONT=.65;
export const PACKED_SNOW_FRONT=1.46;
const naturalWall=(m:number)=>m===Material.Bedrock || m===Material.Stone || m===Material.Sand ||
  m===Material.Dirt || m===Material.Clay || m===Material.Gravel;

// Materials can coexist on any map, including the Sandbox test chamber.
// Interpolate masks across contour triangles, never the material IDs themselves.
export function geology(chunk:Chunk,timberHull=false) {
  const f=new Facets(), z=ROCK_FRONT;
  // The Black Gale's reinforced hull keeps its indestructible collider.
  // Use timber for both the faces and the contour, including a cut in the deck.
  const surface=(v:Vertex):Vertex=>timberHull && v.material===Material.Bedrock && v.x>=54 && v.y>17
    ? {...v,material:Material.Wood} : v;
  const minerals:number[]=[],ground:number[]=[],weather:number[]=[],deposits:number[]=[];
  function finish(m:number,count:number,edge=0) {
    for(let i=0;i<count;i++) {
      // Signed channels pair mutually exclusive strata without growing the mesh.
      deposits.push(m===Material.Granite ? -1 : Number(m===Material.Tungsten),
        m===Material.DenseObsidian ? -1 : Number(m===Material.Crystal),
        m===Material.Starstone ? -1 : Number(m===Material.OilShale),m===Material.Uraninite ? -1 : Number(m===Material.Glass));
      // The powder veins sit in a rusty mix of clay and stone.
      minerals.push(m===Material.Blaststone ? .42 : Number(m===Material.Clay),Number(m===Material.Obsidian),edge,Number(m===Material.Sand));
      ground.push(Number(m===Material.Grass),Number(m===Material.Dirt),Number(m===Material.Foundation),Number(m===Material.Bedrock));
      weather.push(Number(m===Material.Snow),Number(m===Material.Ice),Number(m===Material.Wood),Number(m===Material.Gravel));
    }
  }
  for(const polygon of chunk.faces) {
    // Keep the entire cell in front of held tools, including the transition
    // to the rock or ice under a drift. The powder lip sits just above it.
    const front=polygon.some(v=>v.material===Material.Snow) ? PACKED_SNOW_FRONT : z;
    for(let i=1;i<polygon.length-1;i++) for(const k of [0,i,i+1]) {
      const v=surface(polygon[k]);
      f.positions.push(v.x,v.y,front);
      finish(v.material,1);
    }
  }
  for(const [left,right] of chunk.edges) {
    const a=surface(left),b=surface(right);
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const color=0xffffff;
    // Match each vertex of the two triangles to its contour endpoint.
    function edgeMasks(top:number,bottom=top) {
      finish(a.material,1,top);finish(b.material,1,top);finish(b.material,1,bottom);
      finish(a.material,1,top);finish(b.material,1,bottom);finish(a.material,1,bottom);
    }
    f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,-1.7],[a.x,a.y,-1.7],color,1.05+.42*dx/len);
    edgeMasks(dx/len);
    if(dx===0 && naturalWall(a.material) && naturalWall(b.material)) {
      // Run the terrain itself past the grid line, including where sand
      // meets rock. The material shader trims the strip in world pixels.
      const out=-Math.sign(dy)*8/ART_PIXELS;
      f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x+out,b.y,z],[a.x+out,a.y,z],color);
      edgeMasks(5,6);
    } else if(dx>0 && a.material===Material.Bedrock && b.material===Material.Bedrock) {
      // Deeper chips at the back, shallow ones at the player's feet.
      for(const depth of [z,-1.7]) {
        const lift=(depth===z ? 3 : 6)/22;
        f.quad([a.x,a.y,depth],[b.x,b.y,depth],[b.x,b.y+lift,depth],[a.x,a.y+lift,depth],color);
        edgeMasks(3,4);
      }
    } else {
      const ix=dy/len*.075,iy=-dx/len*.075;
      f.quad([a.x,a.y,z+.002],[b.x,b.y,z+.002],[b.x+ix,b.y+iy,z+.002],[a.x+ix,a.y+iy,z+.002],
        color,1.4+.22*dx/len);
      edgeMasks(dx>0 ? 2 : -1);
    }
    if(dx<0 && a.material!==Material.Wood && b.material!==Material.Wood &&
       a.material!==Material.Foundation && b.material!==Material.Foundation) {
      // The shader chips away this visual apron. Collision still follows the contour.
      const front=z-.001;
      f.quad([a.x,a.y,front],[b.x,b.y,front],[b.x,b.y-.5,front],[a.x,a.y-.5,front],color);
      edgeMasks(-2,-3);
    }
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
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(f.positions,3));
  geometry.setAttribute('deposits',new T.Int8BufferAttribute(deposits,4));
  geometry.setAttribute('minerals',new T.Float32BufferAttribute(minerals,4));
  geometry.setAttribute('ground',new T.Uint8BufferAttribute(ground,4));
  geometry.setAttribute('weather',new T.Uint8BufferAttribute(weather,4));
  return geometry;
}

export const LIQUID_FRONT=.59;
export const CAVE_BACK=-1.7;
const WATER_COLORS=[0x358a97,0x91e2d9,0x55aaa9];
const ICY_WATER_COLORS=[0x478cb1,0xc0e9f4,0x74b7d5];
const SWAMP_COLORS=[0x5b412c,0xa28b5b,0x795b36];
const MARSH_COLORS=[0x177747,0x87df84,0x44a463];
const ACID_COLORS=[0x77ba17,0xf2ff73,0xbbff23];
const LAVA_COLORS=[0xf66c2d,0xffdc81,0xffa345];
const waterToSwamp=Array.from({length:17},(_,i)=>WATER_COLORS.map((color,j)=>
  new T.Color(color).lerp(new T.Color(SWAMP_COLORS[j]),i/16).getHex()));

type WaterStyle=boolean | ((patch:FluidPatch)=>boolean);
export function liquidGeometry(patches:readonly FluidPatch[], hot=false, frontOnly=false, cold:WaterStyle=false,green:WaterStyle=false,acid=false) {
  const f = new Facets();
  const z=LIQUID_FRONT;
  const waterData:number[]=[],lavaDrop:number[]=[],streamEnd:number[]=[];
  for(const patch of patches) {
    const {face,surface,lip,mud=0,waterline,fall}=patch;
    // Only the pool should tint submerged actors.
    if(frontOnly && fall)continue;
    const icy=typeof cold==='boolean' ? cold : cold(patch);
    const marsh=typeof green==='boolean' ? green : green(patch);
    const start=f.positions.length;
    const [body,edge,top]=hot ? LAVA_COLORS : acid && mud>.3 ? ACID_COLORS : icy ? ICY_WATER_COLORS : marsh ? MARSH_COLORS :
      waterToSwamp[Math.min(16,Math.round(mud*16))];
    f.polygon(face,z,body);
    const bank=patch.bank;
    const faceEnd=f.positions.length;
    if(lip) f.polygon(lip,z+.002,edge);
    if(surface && !frontOnly) {
      const [a,b]=surface;
      const caveDepth=z-CAVE_BACK;
      f.quad([a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,z-caveDepth*b.cap],[a.x,a.y,z-caveDepth*a.cap],
        top);
    }
    for(let i=start;i<f.positions.length;i+=3) {
      if(hot){
        if(!frontOnly)lavaDrop.push(patch.drop ? Math.max(0,patch.drop.top-f.positions[i+1]) : -1);
        continue;
      }
      const level=waterline ? waterline.y+(f.positions[i]-waterline.x)*waterline.slope : 0;
      const depth=level-f.positions[i+1];
      // Signed distance to the foot in art pixels. Keep zero for pools,
      // positive for impacts and negative for a front still in flight.
      if(!frontOnly){
        const drop=patch.drop;
        const height=drop ? Math.max(0,f.positions[i+1]-drop.bottom) : 0;
        streamEnd.push(drop ? (drop.landed ? 1 : -1)*Math.min(127,1+Math.round(height*22)) : 0);
      }
      // Depth is nonnegative in pools. Use the other half of the same
      // channel for stream density without growing the water mesh.
      // On falling faces the ice flag doubles as the signed stream axis.
      if(fall && patch.drop){
        const axis=patch.drop.x;
        waterData.push(-streamDensity(fall,patch.drop,depth),mud,icy ? -axis : axis,Math.max(0,depth));
      }else{
        // Both the pool and its foreground tint need the same distance
        // to the wall. Reuse the stream travel channel on pool faces.
        const contact=bank && i<faceEnd ? Math.max(0,bank.offset+bank.dx*f.positions[i]+bank.dy*f.positions[i+1]) : 0;
        waterData.push(depth>1e-8 ? depth : 0,mud,Number(icy),contact);
      }
    }
  }
  const geometry=f.geometry();
  if(waterData.length) geometry.setAttribute('waterData',new T.Float32BufferAttribute(waterData,4));
  if(streamEnd.length) geometry.setAttribute('streamEnd',new T.Int8BufferAttribute(streamEnd,1));
  if(lavaDrop.length)geometry.setAttribute('lavaDrop',new T.Float32BufferAttribute(lavaDrop,1));
  return geometry;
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

export function lavaAnimation(emberdeep=false,quality={value:2}) {
  const material=facetMaterial.clone(),moltenTime={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.moltenTime=moltenTime;
    shader.uniforms.lavaDetail=quality;
    shader.vertexShader=`attribute float lavaDrop; varying float pour; varying vec2 lavaPoint;\n`+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      pour = lavaDrop;
      lavaPoint = vec2(position.x, position.y + position.z * 0.53);
    `);
    shader.fragmentShader=/* glsl */`
      uniform float moltenTime;
      uniform int lavaDetail;
      varying float pour;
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
      if(pour>=0.){
        // Viscous streaks stretch as they descend. Keep the standing pool slow.
        float d=floor(pour*22.)/22.;
        drift=vec2(floor(lavaPoint.x*22.)*.16,1.-sqrt(1.+d)+floor(moltenTime*18.)*.047);
      }
      float warp = lavaDetail>0 ? lavaNoise(drift * 0.27 + vec2(18.9, 7.3)) - 0.5 : 0.;
      float broad = lavaNoise(drift * vec2(0.38, 0.62) + vec2(warp, -warp) * 1.8);
      float detail = lavaDetail>0 ? lavaNoise(mat2(0.8, 0.6, -0.6, 0.8) * drift * 0.91 + vec2(4.2, 19.7)) : broad;
      float heat = smoothstep(0.39, 0.79, 0.72 * broad + 0.28 * detail);
      diffuseColor.rgb = diffuseColor.rgb * (0.82 + 0.28 * broad) + vec3(0.22, 0.17, 0.028) * heat;
      ${emberdeep ? `
      vec2 vein = drift * vec2(1.57,3.8) + vec2(detail,warp)*3.0;
      vein.y+=.36*sin(drift.x*3.4+moltenTime)+.14*cos(drift.x*7.3);
      float crust = lavaNoise(vein + (lavaDetail==2 ? lavaNoise(vein*1.7 + moltenTime*.35)*.6 : 0.));
      float flecks = lavaDetail>0 ? lavaNoise(vein*5. + crust*4.) : broad;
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

  return {mesh,rebuild(lava:Float32Array,area={width,height,left:1,right:width-2}) {
    const {width:stride,height:rows,left,right}=area;
    mesh.count=0;
    for(let y=1;y<rows-1;y+=2) for(let x=left|1;x<=right;x+=2) {
      let heat=0,centerX=0,centerY=0;
      for(let row=y;row<Math.min(y+2,rows-1);row++) for(let col=x;col<Math.min(x+2,stride-1);col++) {
        const i=col+row*stride,amount=lava[i];
        if(amount<.08) continue;
        // Light the boundary of the lava, including banks and thin falling streams.
        if(lava[i-1]>.40 && lava[i+1]>.40 && lava[i-stride]>.40 && lava[i+stride]>.40) continue;
        heat+=amount;
        centerX+=(col+.5)*amount;
        centerY+=(row+.5)*amount;
      }
      if(!heat || mesh.count>=mesh.instanceMatrix.count) continue;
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
  const legColors=emberdeep ? [0x222142,0x1e1b36,0x53281e,0x384572,0x262548,0x914825] :
    [0x495754,0x384849,0x344447,0x59655e,0x495956,0x405253];
  legColors.forEach((color,i)=>legs.setColorAt(i,new T.Color(color)));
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
  // In the pixel costumes the forward shoulder is on the far side of the
  // chest. Facing left mirrors X only, so the same depth order works both ways.
  const toolDepth=emberdeep ? -.12 : .23;
  const freeDepth=emberdeep ? .30 : -.16;
  const freeArmRest=emberdeep ? -1.97 : -1.63;
  const arm=new T.Group();
  arm.position.set(.19,.265,toolDepth);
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

  function poseToolSwing(swing?:ReturnType<typeof toolSwing>) {
    // Keep the tool in the far hand. Raise the shoulder as the blade
    // crosses the helmet and slide the grip out to the end of the handle.
    arm.position.y=.265+(swing?.lift ?? 0);
    if(swing) arm.position.x=.19-.15*swing.windup;
    grip.position.set(.32+.09*(swing?.active ?? 0),0,.01);
    grip.scale.setScalar(swing?.size ?? 1);
    trail.visible=!!swing && swing.opacity>.01 && swing.tail-swing.lead>.04;
    if(!swing || !trail.visible) return;
    const {size,lead,tail,opacity}=swing;
    trail.material.opacity=opacity;
    for(let i=0;i<=segments;i++) {
      const t=i/segments,angle=T.MathUtils.lerp(lead,tail,t);
      const radius=grip.position.x+.51*size-.04*t;
      const width=.145*(1-t)**.65;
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
  if(!emberdeep) backArm.add(blocks([[.32,.15,.16,.13,0,0,0x52605a]],clothMaterial));
  backArm.add(backHand.root);
  backHand.root.position.x=.32;
  torso.add(backArm,arm);
  function poseHands(grabbing:boolean,reach:number,closed:number,angle:number,backSwing?:number) {
    fist.visible=!grabbing;
    frontHand.root.visible=grabbing;
    backArm.visible=emberdeep || grabbing || backSwing!==undefined;
    backHand.root.visible=grabbing || !emberdeep;
    arm.position.x=.19+reach*.12;
    if(!backArm.visible) return;
    backArm.position.set(grabbing ? .13+reach*.11 : -.13,grabbing ? .29 : .265,freeDepth);
    backArm.rotation.z=backSwing ?? (grabbing ? angle+.13 : freeArmRest);
    const spread=grabbing ? .45-.73*closed : -.21;
    for(const {fingers} of [frontHand,backHand]) {
      fingers[0].rotation.z=-spread;
      fingers[1].rotation.z=spread;
    }
  }

  function jointedArm(back:boolean) {
    const upper=new T.Group(),forearm=new T.Group();
    const cloth=back ? 0x52605a : 0x56625b;
    const depth=back ? (emberdeep ? freeDepth : -.19) : toolDepth;
    upper.position.set(back ? -.14 : .19,.265,depth);
    upper.visible=false;
    upper.add(forearm);
    forearm.position.x=.21;
    if(!emberdeep) {
      upper.add(blocks([[.26,.15,.16,.105,0,0,cloth]],clothMaterial));
      forearm.add(blocks([[.14,.135,.14,.064,0,0,cloth]],clothMaterial),blocks([[.13,.14,.15,.167,0,.01,0xd8ad86]]));
    }
    torso.add(upper);
    return {upper,forearm};
  }
  const posedFront=jointedArm(false),posedBack=jointedArm(true);
  type ArmPose=Pick<IdlePose,'frontArm'|'frontElbow'|'backArm'|'backElbow'|'weight'>;
  function poseArms(idle:IdlePose|undefined,stroke?:ArmPose) {
    const pose=stroke??idle;
    arm.visible=!pose;
    posedFront.upper.visible=posedBack.upper.visible=!!pose;
    closedEye.visible=!!idle?.eyesClosed;
    whistleMouth.visible=idle?.move==='whistle' && idle.weight>.5;
    if(!pose) return;
    if(emberdeep) backArm.visible=false;
    // Idle poses already contain the in-between frames. Only action poses
    // blend joint angles continuously (swimming, swinging and tumbling).
    const lift=stroke ? 0 : (idle?.shoulderLift ?? 0)/ART_PIXELS;
    posedFront.upper.position.y=.265+(idle?.move==='shrug' ? lift : 0);
    posedBack.upper.position.y=.265+lift;
    const blend=stroke?.weight ?? 1;
    posedFront.upper.rotation.z=T.MathUtils.lerp(-1.35,pose.frontArm,blend);
    posedBack.upper.rotation.z=T.MathUtils.lerp(emberdeep ? freeArmRest : -1.65,pose.backArm,blend);
    posedFront.forearm.rotation.z=pose.frontElbow*blend;
    posedBack.forearm.rotation.z=pose.backElbow*blend;
  }

  return {group,legs,poseLeg,legHipLimit,torso,head,arm,backArm,freeArmRest,posedFront,posedBack,grip,pickaxe,poseToolSwing,poseHands,poseArms,
    setInjury,snowPatches,setSnowCover,blockMaterial,clothMaterial};
}
