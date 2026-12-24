import * as T from 'three';
import type { PatrolMonster } from './patrol-monster.ts';

// Three soft pulses during combat recovery. Leave the silhouette visible
// even at the dimmest point so jumps and landings remain readable.
export function recoveryOpacity(remaining:number){
  if(remaining<=0)return 1;
  return 1-.66*Math.sin(remaining*3*Math.PI)**2;
}

// Accelerate into the ground, then settle once without changing body size.
export function fallPose(progress:number) {
  const t=Math.min(1,progress/.82);
  return t*t*(1.55-.55*t)-.06*Math.sin(Math.PI*Math.max(0,(progress-.82)/.18));
}

// The rig's origin is at the feet. Rotate about the hips instead, letting
// the shoulder take the weight as the body rolls onto its back.
export function topple(root:T.Group,enemy:PatrolMonster,hip:number,shoulder:number) {
  const fall=fallPose(enemy.collapse);
  const angle=fall*Math.PI*.5;
  root.rotation.z=enemy.facing*angle;
  root.position.x+=enemy.facing*(hip*Math.sin(angle)-hip*.55*fall);
  root.position.y+=shoulder*Math.sin(angle);
}

// Tint the final shaded pixel, including textured sprites, emissive eyes and
// vertex-coloured clothing. Keep the original cutout test before the fade.
// Only the dying actor gets these materials, even on rigs sharing a palette.
export function deathFinish(root:T.Object3D) {
  const grey={value:0},fade={value:0};
  type Surface=T.MeshBasicMaterial|T.MeshStandardMaterial;
  const copies=new WeakMap<Surface,Surface>();
  const original=new Map<T.Mesh,Surface>();

  function fading(source:Surface) {
    let copy=copies.get(source);
    if(copy) return copy;
    copy=source.clone();
    copy.color=source.color;
    copy.transparent=true;
    copy.forceSinglePass=true;
    copy.onBeforeCompile=shader=>{
      shader.uniforms.deathGrey=grey;
      shader.uniforms.deathFade=fade;
      shader.fragmentShader='uniform float deathGrey, deathFade;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',/* glsl */`
          #include <opaque_fragment>
          float lightness=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.012+.46*lightness),deathGrey);
          gl_FragColor.a*=1.0-deathFade;
        `);
    };
    copies.set(source,copy);
    return copy;
  }

  function reset() {
    for(const [mesh,source] of original) mesh.material=source;
    original.clear();
  }
  function update(amount:number,opacityLoss:number) {
    if(!amount && !opacityLoss) {
      if(original.size) reset();
      return;
    }
    grey.value=amount;
    fade.value=opacityLoss;
    if(!original.size) root.traverseVisible(mesh=>{
      if(!(mesh instanceof T.Mesh)) return;
      const source=mesh.material;
      if(!(source instanceof T.MeshBasicMaterial || source instanceof T.MeshStandardMaterial)) return;
      original.set(mesh,source);
      mesh.material=fading(source);
    });
    for(const [mesh,source] of original) {
      const copy=mesh.material;
      if(source instanceof T.MeshStandardMaterial && copy instanceof T.MeshStandardMaterial) {
        copy.emissive.copy(source.emissive);
        copy.emissiveIntensity=source.emissiveIntensity;
      }
    }
  }
  return {reset,update,enemy(enemy:PatrolMonster) {
    update(T.MathUtils.smoothstep(enemy.collapse,.08,.72),enemy.fade);
  }};
}
