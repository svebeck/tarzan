import * as T from 'three';
import { glow } from './art.ts';

const vertexShader=/* glsl */`
  varying vec2 portalUv;

  void main() {
    portalUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader=/* glsl */`
  uniform float uTime;
  uniform float uOpen;
  uniform float uFlare;
  varying vec2 portalUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float valueNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
               mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    vec2 p = (portalUv - 0.5) * 2.5;
    float radius = length(p);
    if (radius >= 1.25) discard;

    float angle = atan(p.y, p.x + 0.00001);
    float t = uTime * mix(0.22, 1.0, uOpen);
    float twist = angle + radius * 2.8 - t * 0.35;
    vec2 spiral = vec2(cos(twist), sin(twist)) * (2.1 + 3.2 * radius);
    float mist = valueNoise(spiral + vec2(t * 0.23, -t * 0.28));

    float edge = radius + 0.022 * sin(angle * 7.0 + t * 2.1) + 0.012 * sin(angle * 13.0 - t * 3.0);
    edge += 0.024 * (mist - 0.5);
    float body = 1.0 - smoothstep(0.96, 1.02, edge);
    float rim = 1.0 - smoothstep(0.012, 0.057, abs(edge - 1.0));
    float halo = 1.0 - smoothstep(0.015, 0.20, abs(edge - 0.99));
    float marks = smoothstep(0.45, 0.98, sin(angle * 8.0 - t * 1.65 + mist));

    float phase = angle * 3.0 + radius * 11.0 + mist * 2.75 + t * 2.25;
    float ribbons = smoothstep(-0.2, 0.98, cos(phase));
    float threads = smoothstep(0.72, 0.99, sin(phase + radius * 4.0 - t * 1.2));
    float throat = smoothstep(0.10, 0.60, radius);
    float ripples = smoothstep(0.74, 0.99, sin(radius * 28.0 + t * 4.1 + mist));
    vec3 mint = vec3(0.10, 0.86, 0.69);
    vec3 violet = vec3(0.24, 0.075, 0.57);
    vec3 openColor = mix(vec3(0.003, 0.012, 0.052), violet, (ribbons * 0.66 + mist * 0.24) * throat);
    openColor += mint * (threads * 0.30 * throat + halo * 0.17 + ripples * uFlare * 0.50 * body);
    openColor = mix(openColor, vec3(0.69, 1.0, 0.91), rim * (0.50 + 0.31 * marks + 0.15 * uFlare));
    vec3 sealedColor = vec3(0.022, 0.052, 0.072) + vec3(0.11, 0.20, 0.24) * (rim + 0.20 * ribbons);
    #ifdef EMBERDEEP
      float silk = valueNoise(spiral * 3.2 + t * .6);
      float strands = pow(max(0.,cos(phase + mist * 4. + silk * 2.)), 9.);
      openColor = vec3(.067,.002,.22) + vec3(.45,.024,1.)*ribbons*mist
        + vec3(.09,.63,1.8)*threads*throat + vec3(.67,.26,1.)*(strands+rim+ripples*uFlare);
      openColor += vec3(.0,.68,1.)*pow(1.-radius*.77,4.)*(.25+strands+ribbons);
      sealedColor = openColor * vec3(.78,.68,.96);
    #endif
    #ifdef FROST
      openColor = vec3(openColor.g * .45, openColor.b * .93, openColor.b * 1.45) + rim * .65;
    #endif
    float opacity = max(body * mix(0.65, 0.94, uOpen), max(rim * 0.85, halo * (0.20 + 0.20 * uFlare)));
    gl_FragColor = vec4(mix(sealedColor, openColor, uOpen), opacity);
    #include <colorspace_fragment>
  }
`;

export function portalEffect(texture:T.Texture,emberdeep=false,frost=false) {
  const group=new T.Group();
  const uniforms={uTime:{value:0},uOpen:{value:0},uFlare:{value:0}};
  const surface=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,defines:{...emberdeep && {EMBERDEEP:1},...frost && {FROST:1}},transparent:true,depthWrite:false
  }));
  surface.scale.set(.67,1.06,1);
  const aura=glow(texture,0x63efd0,3.6,4.2,0,0,-.07,.55);
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.043),new T.MeshBasicMaterial({color:0xa6ffe4}),14);
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.frustumCulled=false;
  group.add(surface,aura,sparks);
  const matrix=new T.Matrix4();

  return {group,update(time:number,ready:boolean,flare:number) {
    uniforms.uTime.value=time;
    uniforms.uOpen.value=ready ? 1 : 0;
    uniforms.uFlare.value=ready ? flare : 0;
    aura.material.opacity=ready ? .29+.08*Math.sin(time*3)+.50*flare : .08;
    sparks.visible=ready;
    if(!ready) return;
    for(let i=0;i<sparks.count;i++) {
      const angle=i*2.399+time*(.45+i%3*.22);
      matrix.makeRotationZ(angle).setPosition(Math.cos(angle)*(.65+i%3*.14),Math.sin(angle)*(.90+i%3*.12),.18);
      sparks.setMatrixAt(i,matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  }};
}

export function portalWarp(...actors:T.Object3D[]) {
  const uniforms={uWarp:{value:0},uWarpTarget:{value:new T.Vector3()}};
  type WarpMesh=T.Mesh<T.BufferGeometry,T.Material>;
  const original=new Map<WarpMesh,{material:T.Material;culled:boolean}>();
  const materials=new WeakMap<T.Material,T.Material>();

  function warpMaterial(source:T.Material) {
    let material=materials.get(source);
    if(material) return material;
    material=source.clone();
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=`
        uniform float uWarp;
        uniform vec3 uWarpTarget;
        varying float vWarpHeight;
      `+shader.vertexShader.replace('#include <project_vertex>',/* glsl */`
        #include <project_vertex>
        vec3 portalTarget = (viewMatrix * vec4(uWarpTarget, 1.0)).xyz;
        vec3 offset = mvPosition.xyz - portalTarget;
        vWarpHeight = offset.y;
        float pull = smoothstep(0.0, 1.0, uWarp);
        float bend = sin(uWarp * 3.14159);
        float twist = -1.65 * pull + offset.y * 0.40 * bend;
        mat2 spin = mat2(cos(twist), sin(twist), -sin(twist), cos(twist));
        offset.xy = (spin * offset.xy) * mix(vec2(1.0), vec2(0.045, 0.10), pull);
        offset.x += 0.13 * sin(vWarpHeight * 19.0 - uWarp * 22.0) * bend;
        mvPosition.xyz = portalTarget + vec3(offset.xy, offset.z * (1.0 - pull));
        gl_Position = projectionMatrix * mvPosition;
      `);
      shader.fragmentShader=`
        uniform float uWarp;
        varying float vWarpHeight;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',/* glsl */`
        #include <opaque_fragment>
        float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (dither < smoothstep(0.54, 1.0, uWarp)) discard;
        float streak = smoothstep(0.22, 0.87, sin(vWarpHeight * 31.0 - uWarp * 28.0));
        vec3 energy = mix(vec3(0.32, 0.083, 0.72), vec3(0.24, 0.95, 0.81), streak);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, energy, smoothstep(0.0, 0.58, uWarp) * 0.88);
      `);
    };
    materials.set(source,material);
    return material;
  }

  function reset() {
    for(const [mesh,source] of original) {
      mesh.material=source.material;
      mesh.frustumCulled=source.culled;
    }
    original.clear();
  }

  return {reset,update(progress:number,x:number,y:number,z:number,extra?:T.Object3D) {
    if(progress<=0 || progress>=1) {reset();return;}
    uniforms.uWarp.value=progress;
    uniforms.uWarpTarget.value.set(x,y,z);
    if(original.size) return;
    const warpMesh=(object:T.Object3D)=>{
      if(!(object instanceof T.Mesh) || Array.isArray(object.material) || original.has(object)) return;
      original.set(object,{material:object.material,culled:object.frustumCulled});
      object.material=warpMaterial(object.material);
      object.frustumCulled=false;
    };
    for(const actor of actors) actor.traverse(warpMesh);
    extra?.traverse(warpMesh);
  }};
}

export function portalBlink() {
  const uniforms={uBlink:{value:1}};
  const mesh=new T.Mesh(new T.PlaneGeometry(3.2,3.2),new T.ShaderMaterial({
    uniforms,vertexShader,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    fragmentShader:/* glsl */`
      uniform float uBlink;
      varying vec2 portalUv;
      void main() {
        vec2 p = (portalUv - 0.5) * 2.0;
        float radius = length(p);
        float life = 1.0 - uBlink;
        float wave = exp(-24.0 * abs(radius - (0.12 + 0.72 * uBlink))) * life;
        float flash = exp(-3.6 * uBlink) * exp(-5.0 * radius);
        float streak = exp(-23.0 * abs(p.y)) * exp(-4.0 * abs(p.x)) * exp(-7.0 * uBlink);
        vec3 color = mix(vec3(0.47, 0.17, 0.94), vec3(0.57, 1.0, 0.89), min(1.0, flash + streak));
        gl_FragColor = vec4(color, min(1.0, wave * 0.65 + flash + streak));
        #include <colorspace_fragment>
      }
    `
  }));
  mesh.visible=false;
  mesh.scale.set(1,.82,1);
  return {mesh,update(progress:number,x:number,y:number) {
    mesh.visible=progress<1;
    if(!mesh.visible) return;
    uniforms.uBlink.value=progress;
    mesh.position.set(x,y,1.73);
  }};
}
