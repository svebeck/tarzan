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
    float opacity = max(body * mix(0.65, 0.94, uOpen), max(rim * 0.85, halo * (0.20 + 0.20 * uFlare)));
    gl_FragColor = vec4(mix(sealedColor, openColor, uOpen), opacity);
    #include <colorspace_fragment>
  }
`;

export function portalEffect(texture:T.Texture) {
  const group=new T.Group();
  const uniforms={uTime:{value:0},uOpen:{value:0},uFlare:{value:0}};
  const surface=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false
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
